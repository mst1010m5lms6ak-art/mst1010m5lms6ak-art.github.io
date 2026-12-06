/* 異界超越 — Dual-slot atomic persistence (IndexedDB + localStorage fallback, SHA-256 rollback, future-schema guard) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var CFG = IKAI.CONFIG;
  var SEC = IKAI.SEC;

  var dbPromise = null;
  var currentRev = 0;
  var nextSlot = 'A';
  var futureProtected = false;

  function openIDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(function (resolve) {
      try {
        if (!root.indexedDB) { resolve(null); return; }
        var req = root.indexedDB.open(CFG.SAVE_DB_NAME, 1);
        req.onupgradeneeded = function (e) {
          var db = e.target.result;
          if (!db.objectStoreNames.contains(CFG.SAVE_STORE)) {
            db.createObjectStore(CFG.SAVE_STORE);
          }
        };
        req.onsuccess = function (e) { resolve(e.target.result); };
        req.onerror = function () { resolve(null); };
        req.onblocked = function () { resolve(null); };
      } catch (err) {
        resolve(null);
      }
    });
    return dbPromise;
  }

  function idbGet(key) {
    return openIDB().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(CFG.SAVE_STORE, 'readonly');
          var req = tx.objectStore(CFG.SAVE_STORE).get(key);
          req.onsuccess = function () { resolve(typeof req.result === 'string' ? req.result : null); };
          req.onerror = function () { resolve(null); };
        } catch (e) {
          resolve(null);
        }
      });
    });
  }

  function idbPut(key, val) {
    return openIDB().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(CFG.SAVE_STORE, 'readwrite');
          tx.objectStore(CFG.SAVE_STORE).put(val, key);
          tx.oncomplete = function () { resolve(true); };
          tx.onerror = function () { resolve(false); };
        } catch (e) {
          resolve(false);
        }
      });
    });
  }

  function idbClear() {
    return openIDB().then(function (db) {
      if (!db) return;
      return new Promise(function (resolve) {
        try {
          var tx = db.transaction(CFG.SAVE_STORE, 'readwrite');
          tx.objectStore(CFG.SAVE_STORE).clear();
          tx.oncomplete = function () { resolve(); };
          tx.onerror = function () { resolve(); };
        } catch (e) { resolve(); }
      });
    });
  }

  function lsGet(key) {
    try { return root.localStorage ? root.localStorage.getItem(key) : null; } catch (e) { return null; }
  }

  function lsPut(key, val) {
    try { if (root.localStorage) { root.localStorage.setItem(key, val); return true; } } catch (e) {}
    return false;
  }

  function lsDel(key) {
    try { if (root.localStorage) root.localStorage.removeItem(key); } catch (e) {}
  }

  function requestPersist() {
    try {
      if (navigator.storage && typeof navigator.storage.persist === 'function') {
        navigator.storage.persist().catch(function () {});
      }
    } catch (e) {}
  }

  function loadBest() {
    requestPersist();
    return Promise.all([
      idbGet('slotA'),
      idbGet('slotB'),
      Promise.resolve(lsGet(CFG.LS_KEY_A)),
      Promise.resolve(lsGet(CFG.LS_KEY_B))
    ]).then(function (raws) {
      var names = ['A', 'B', 'A', 'B'];
      var valid = [];
      var sawFuture = false;
      var sawCorrupt = false;
      for (var i = 0; i < raws.length; i++) {
        if (!raws[i]) continue;
        var res = SEC.openEnvelope(raws[i]);
        if (res.ok) {
          valid.push({ slot: names[i], rev: res.revision, data: res.data, ts: res.ts });
        } else if (res.reason === 'FUTURE_SCHEMA') {
          sawFuture = true;
        } else {
          sawCorrupt = true;
        }
      }
      if (sawFuture && valid.length === 0) {
        futureProtected = true;
        return { status: 'FUTURE_PROTECTED', data: null };
      }
      if (valid.length === 0) {
        currentRev = 0;
        nextSlot = 'A';
        return { status: sawCorrupt ? 'CORRUPT_EMPTY' : 'FRESH', data: null };
      }
      valid.sort(function (a, b) { return b.rev - a.rev; });
      var best = valid[0];
      currentRev = best.rev;
      nextSlot = best.slot === 'A' ? 'B' : 'A';
      return { status: sawCorrupt ? 'ROLLBACK_OK' : 'OK', data: best.data, rev: best.rev };
    });
  }

  function saveAtomic(payload) {
    if (futureProtected) return Promise.resolve(false);
    currentRev += 1;
    var slot = nextSlot;
    nextSlot = slot === 'A' ? 'B' : 'A';
    var raw = SEC.sealEnvelope(CFG.SCHEMA_VERSION, currentRev, payload);
    var lsKey = slot === 'A' ? CFG.LS_KEY_A : CFG.LS_KEY_B;
    var idbKey = slot === 'A' ? 'slotA' : 'slotB';
    lsPut(lsKey, raw);
    return idbPut(idbKey, raw);
  }

  function saveSync(payload) {
    if (futureProtected) return;
    currentRev += 1;
    var slot = nextSlot;
    nextSlot = slot === 'A' ? 'B' : 'A';
    var raw = SEC.sealEnvelope(CFG.SCHEMA_VERSION, currentRev, payload);
    lsPut(slot === 'A' ? CFG.LS_KEY_A : CFG.LS_KEY_B, raw);
  }

  function exportRecord(payload) {
    return SEC.sealEnvelope(CFG.SCHEMA_VERSION, currentRev + 1, payload);
  }

  function wipeAll() {
    futureProtected = false;
    currentRev = 0;
    nextSlot = 'A';
    lsDel(CFG.LS_KEY_A);
    lsDel(CFG.LS_KEY_B);
    return idbClear();
  }

  IKAI.STORAGE = Object.freeze({
    loadBest: loadBest,
    saveAtomic: saveAtomic,
    saveSync: saveSync,
    exportRecord: exportRecord,
    wipeAll: wipeAll,
    isFutureProtected: function () { return futureProtected; }
  });
})(window);
