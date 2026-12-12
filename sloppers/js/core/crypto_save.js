'use strict';

window.GAME = window.GAME || {};

(function (G) {
  const DB_NAME = 'sloppers_vault_v1';
  const STORE_NAME = 'slots';
  const LS_A = 'sloppers_save_slot_a';
  const LS_B = 'sloppers_save_slot_b';
  const SIG_PEPPER = 'SLPRS#2026!FIPS180-2$SALT99';
  const FORBIDDEN_KEYS = { '__proto__': 1, 'constructor': 1, 'prototype': 1 };

  // Pure JS FIPS 180-2 SHA-256 (works identically on file://, http:, https:, and WKWebView)
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8Bytes(str) {
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        const c2 = str.charCodeAt(++i);
        c = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function rotr(x, n) {
    return (x >>> n) | (x << (32 - n));
  }

  function sha256Hex(str) {
    const msg = utf8Bytes(String(str));
    const bitLen = msg.length * 8;
    const totalLen = ((msg.length + 9 + 63) >> 6) << 6;
    const buf = new Uint8Array(totalLen);
    buf.set(msg);
    buf[msg.length] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(totalLen - 8, Math.floor(bitLen / 4294967296), false);
    view.setUint32(totalLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < totalLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
        const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }

    const hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    let hex = '';
    for (let i = 0; i < 8; i++) hex += hs[i].toString(16).padStart(8, '0');
    return hex;
  }

  // Recursive Prototype Pollution Sanitizer
  function sanitizeObject(val, depth) {
    const d = depth || 0;
    if (d > 14 || val === null || val === undefined) return val;
    if (typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      const arr = [];
      for (let i = 0; i < val.length; i++) arr.push(sanitizeObject(val[i], d + 1));
      return arr;
    }
    const clean = Object.create(null);
    const out = {};
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_KEYS[k]) continue;
      clean[k] = sanitizeObject(val[k], d + 1);
      out[k] = clean[k];
    }
    return out;
  }

  function clampInt(n, minV, maxV, fallback) {
    const v = Number(n);
    if (!Number.isFinite(v)) return fallback;
    return Math.max(minV, Math.min(maxV, Math.floor(v)));
  }

  function clampNum(n, minV, maxV, fallback) {
    const v = Number(n);
    if (!Number.isFinite(v)) return fallback;
    return Math.max(minV, Math.min(maxV, v));
  }

  function signPayload(payloadObj, slot) {
    const clean = sanitizeObject(payloadObj);
    const bodyStr = JSON.stringify(clean);
    const ts = Date.now();
    const sig = sha256Hex(SIG_PEPPER + '|' + slot + '|' + ts + '|' + bodyStr);
    return JSON.stringify({ v: 1, slot, ts, sig, payload: clean });
  }

  function verifyEnvelope(rawStr) {
    if (typeof rawStr !== 'string' || rawStr.length < 20 || rawStr.length > 2000000) return null;
    try {
      const parsed = JSON.parse(rawStr);
      const env = sanitizeObject(parsed);
      if (!env || env.v !== 1 || typeof env.sig !== 'string' || !env.payload) return null;
      const bodyStr = JSON.stringify(env.payload);
      const expected = sha256Hex(SIG_PEPPER + '|' + env.slot + '|' + env.ts + '|' + bodyStr);
      if (expected !== env.sig) return null;
      return { ts: clampInt(env.ts, 0, 9999999999999, 0), payload: env.payload };
    } catch (_) {
      return null;
    }
  }

  // IndexedDB wrapper (gracefully no-ops if unavailable)
  function openDB() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) db.createObjectStore(STORE_NAME);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbPut(key, val) {
    const db = await openDB();
    if (!db) return;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(val, key);
        tx.oncomplete = () => { db.close(); resolve(); };
        tx.onerror = () => { db.close(); resolve(); };
      } catch (_) {
        db.close();
        resolve();
      }
    });
  }

  async function idbGet(key) {
    const db = await openDB();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = () => { const r = req.result || null; db.close(); resolve(r); };
        req.onerror = () => { db.close(); resolve(null); };
      } catch (_) {
        db.close();
        resolve(null);
      }
    });
  }

  let writeToggle = 0;

  async function save(payloadObj) {
    const slot = (writeToggle++ % 2 === 0) ? 'A' : 'B';
    const raw = signPayload(payloadObj, slot);
    const lsKey = slot === 'A' ? LS_A : LS_B;
    try { localStorage.setItem(lsKey, raw); } catch (_) {}
    await idbPut(lsKey, raw);
    return true;
  }

  async function load() {
    const candidates = [];
    for (const key of [LS_A, LS_B]) {
      try {
        const s = localStorage.getItem(key);
        const v = verifyEnvelope(s);
        if (v) candidates.push(v);
      } catch (_) {}
      const idbVal = await idbGet(key);
      const v2 = verifyEnvelope(idbVal);
      if (v2) candidates.push(v2);
    }
    if (!candidates.length) return null;
    candidates.sort((a, b) => b.ts - a.ts);
    return candidates[0].payload;
  }

  async function clearAll() {
    try { localStorage.removeItem(LS_A); localStorage.removeItem(LS_B); } catch (_) {}
    await idbPut(LS_A, '');
    await idbPut(LS_B, '');
  }

  function exportCode(payloadObj) {
    return signPayload(payloadObj, 'EXPORT');
  }

  function importCode(rawStr) {
    const v = verifyEnvelope((rawStr || '').trim());
    return v ? v.payload : null;
  }

  G.CryptoSave = {
    sha256Hex,
    sanitizeObject,
    clampInt,
    clampNum,
    save,
    load,
    clearAll,
    exportCode,
    importCode
  };
})(window.GAME);
