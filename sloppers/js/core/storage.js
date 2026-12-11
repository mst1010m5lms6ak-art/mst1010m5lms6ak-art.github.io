(function (G) {
  'use strict';

  const DB_NAME = 'astra_pixel_rpg_db';
  const STORE_NAME = 'slots';
  const LS_KEYS = ['astra_save_slot_a', 'astra_save_slot_b'];
  let nextSlot = 0;

  function openDb() {
    return new Promise(function (resolve) {
      if (typeof indexedDB === 'undefined') { resolve(null); return; }
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
  }

  function idbPut(key, val) {
    return openDb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).put(val, key);
          tx.oncomplete = function () { db.close(); resolve(true); };
          tx.onerror = function () { db.close(); resolve(false); };
        } catch (_) {
          try { db.close(); } catch (_2) {}
          resolve(false);
        }
      });
    });
  }

  function idbGet(key) {
    return openDb().then(function (db) {
      if (!db) return null;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readonly');
          const req = tx.objectStore(STORE_NAME).get(key);
          req.onsuccess = function () { db.close(); resolve(typeof req.result === 'string' ? req.result : null); };
          req.onerror = function () { db.close(); resolve(null); };
        } catch (_) {
          try { db.close(); } catch (_2) {}
          resolve(null);
        }
      });
    });
  }

  function idbClear() {
    return openDb().then(function (db) {
      if (!db) return false;
      return new Promise(function (resolve) {
        try {
          const tx = db.transaction(STORE_NAME, 'readwrite');
          tx.objectStore(STORE_NAME).clear();
          tx.oncomplete = function () { db.close(); resolve(true); };
          tx.onerror = function () { db.close(); resolve(false); };
        } catch (_) {
          try { db.close(); } catch (_2) {}
          resolve(false);
        }
      });
    });
  }

  function lsSet(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch (_) {
      return false;
    }
  }

  function lsGet(key) {
    try {
      return window.localStorage.getItem(key);
    } catch (_) {
      return null;
    }
  }

  function lsRemove(key) {
    try { window.localStorage.removeItem(key); } catch (_) {}
  }

  function save(stateObj) {
    const signed = G.Security.signEnvelope(stateObj);
    const slotKey = LS_KEYS[nextSlot];
    nextSlot = (nextSlot + 1) % LS_KEYS.length;
    lsSet(slotKey, signed);
    return idbPut(slotKey, signed).then(function () { return true; });
  }

  function load() {
    const candidates = [];
    for (let i = 0; i < LS_KEYS.length; i++) {
      const s = lsGet(LS_KEYS[i]);
      if (s) candidates.push(s);
    }
    return Promise.all([idbGet(LS_KEYS[0]), idbGet(LS_KEYS[1])]).then(function (idbVals) {
      for (let i = 0; i < idbVals.length; i++) {
        if (idbVals[i]) candidates.push(idbVals[i]);
      }
      let best = null;
      let rejectedCount = 0;
      for (let i = 0; i < candidates.length; i++) {
        const res = G.Security.verifyEnvelope(candidates[i]);
        if (res.ok) {
          if (!best || res.ts > best.ts) best = res;
        } else {
          rejectedCount++;
        }
      }
      return {
        payload: best ? best.payload : null,
        tamperedDetected: !best && rejectedCount > 0
      };
    });
  }

  function clearAll() {
    for (let i = 0; i < LS_KEYS.length; i++) lsRemove(LS_KEYS[i]);
    return idbClear();
  }

  function exportCode(stateObj) {
    return G.Security.signEnvelope(stateObj);
  }

  function importCode(raw) {
    return G.Security.verifyEnvelope(raw);
  }

  G.Storage = { save, load, clearAll, exportCode, importCode };
})(window.G = window.G || {});
