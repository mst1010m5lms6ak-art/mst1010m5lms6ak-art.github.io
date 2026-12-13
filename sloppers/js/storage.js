(function (SL) {
  'use strict';

  var DB_NAME = 'slp_vault_v1';
  var STORE_NAME = 'slots';
  var LS_A = 'slp_save_slot_a_v1';
  var LS_B = 'slp_save_slot_b_v1';
  var PEPPER = 'SL-V1-8f3c92b4a1e7d50c6b394f82e1d0a7c3';
  var SCHEMA_VER = 1;

  function signPayload(jsonStr, seq) {
    return SL.Sec.sha256(PEPPER + '|' + SCHEMA_VER + '|' + seq + '|' + jsonStr);
  }

  function packEnvelope(dataObj, seq) {
    var clean = SL.Sec.sanitizeObject(dataObj);
    var body = JSON.stringify(clean);
    var sig = signPayload(body, seq);
    return JSON.stringify({ v: SCHEMA_VER, seq: seq, ts: Date.now(), sig: sig, body: body });
  }

  function unpackEnvelope(rawStr) {
    if (!rawStr || typeof rawStr !== 'string') return { ok: false, reason: 'empty' };
    try {
      var env = SL.Sec.sanitizeObject(JSON.parse(rawStr));
      if (!env || env.v !== SCHEMA_VER || typeof env.body !== 'string' || typeof env.sig !== 'string') {
        return { ok: false, reason: 'format' };
      }
      var seq = SL.Sec.clampInt(env.seq, 0, 2000000000, -1);
      if (seq < 0) return { ok: false, reason: 'seq' };
      var expected = signPayload(env.body, seq);
      if (expected !== env.sig) return { ok: false, reason: 'tamper' };
      var parsed = SL.Sec.sanitizeObject(JSON.parse(env.body));
      if (!parsed || typeof parsed !== 'object') return { ok: false, reason: 'body' };
      return { ok: true, seq: seq, ts: SL.Sec.clampInt(env.ts, 0, 9999999999999, 0), data: parsed };
    } catch (e) {
      return { ok: false, reason: 'parse' };
    }
  }

  // IndexedDB wrapper (gracefully skips if unavailable on restricted file://)
  function openIdb() {
    return new Promise(function (resolve) {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      try {
        var req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          var db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (e) {
        resolve(null);
      }
    });
  }

  function idbGet(key) {
    return openIdb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readonly');
          var req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = function () { resolve(req.result || null); db.close(); };
          req.onerror = function () { resolve(null); db.close(); };
        } catch (e) { resolve(null); try { db.close(); } catch (e2) {} }
      });
    });
  }

  function idbSet(key, val) {
    return openIdb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(val, key);
          tx.oncomplete = function () { resolve(true); db.close(); };
          tx.onerror = function () { resolve(false); db.close(); };
        } catch (e) { resolve(false); try { db.close(); } catch (e2) {} }
      });
    });
  }

  function idbClear() {
    return openIdb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () { resolve(true); db.close(); };
          tx.onerror = function () { resolve(false); db.close(); };
        } catch (e) { resolve(false); try { db.close(); } catch (e2) {} }
      });
    });
  }

  function lsGet(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, v); return true; } catch (e) { return false; } }
  function lsDel(k) { try { localStorage.removeItem(k); } catch (e) {} }

  var currentSeq = 0;

  function load() {
    return Promise.all([idbGet('slot_a'), idbGet('slot_b')]).then(function (idbVals) {
      var rawList = [idbVals[0], idbVals[1], lsGet(LS_A), lsGet(LS_B)];
      var best = null;
      var hadRaw = false;
      var tamperDetected = false;
      for (var i = 0; i < rawList.length; i++) {
        if (!rawList[i]) continue;
        hadRaw = true;
        var res = unpackEnvelope(rawList[i]);
        if (res.ok) {
          if (!best || res.seq > best.seq) best = res;
        } else if (res.reason === 'tamper') {
          tamperDetected = true;
        }
      }
      if (best) {
        currentSeq = best.seq;
        return { status: tamperDetected ? 'recovered' : 'ok', data: best.data };
      }
      if (hadRaw && tamperDetected) {
        return { status: 'tampered', data: null };
      }
      return { status: 'empty', data: null };
    });
  }

  function save(dataObj) {
    currentSeq += 1;
    var env = packEnvelope(dataObj, currentSeq);
    var slotKey = (currentSeq % 2 === 1) ? 'slot_a' : 'slot_b';
    var lsKey = (currentSeq % 2 === 1) ? LS_A : LS_B;
    // Write active slot + mirror into secondary slot on first save
    lsSet(lsKey, env);
    if (currentSeq === 1) lsSet(LS_B, env);
    return idbSet(slotKey, env).then(function () {
      if (currentSeq === 1) return idbSet('slot_b', env);
      return true;
    });
  }

  function exportCode(dataObj) {
    var env = packEnvelope(dataObj, currentSeq + 1);
    try {
      var bytes = new TextEncoder().encode(env);
      var bin = '';
      for (var i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
      return btoa(bin);
    } catch (e) {
      return env;
    }
  }

  function importCode(codeStr) {
    if (!codeStr || typeof codeStr !== 'string') return { ok: false, reason: 'empty' };
    var trimmed = codeStr.trim();
    var raw = trimmed;
    if (trimmed.charAt(0) !== '{') {
      try {
        var bin = atob(trimmed);
        var bytes = new Uint8Array(bin.length);
        for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        raw = new TextDecoder().decode(bytes);
      } catch (e) {
        return { ok: false, reason: 'decode' };
      }
    }
    var res = unpackEnvelope(raw);
    if (!res.ok) return res;
    currentSeq = Math.max(currentSeq, res.seq);
    return { ok: true, data: res.data };
  }

  function wipe() {
    currentSeq = 0;
    lsDel(LS_A);
    lsDel(LS_B);
    return idbClear();
  }

  SL.Storage = {
    load: load,
    save: save,
    exportCode: exportCode,
    importCode: importCode,
    wipe: wipe
  };
})(window.SL = window.SL || {});
