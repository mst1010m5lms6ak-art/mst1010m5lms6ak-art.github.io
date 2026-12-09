'use strict';

window.SLOPPERS = window.SLOPPERS || {};

(function (G) {
  const SAVE_VERSION = 1;
  const MAX_IMPORT_BYTES = 262144;
  const INTEGRITY_SALT = 'SLOPPERS_V1_IRON_BRASS_SIG::';
  const LS_PRIMARY = 'sloppers_save_slotA_v1';
  const LS_BACKUP = 'sloppers_save_slotB_v1';
  const IDB_NAME = 'sloppers_store_v1';
  const IDB_STORE = 'saves';

  // =========================================================================
  // PURE-JS FIPS 180-2 SHA-256 (Works identically on file://, HTTP, PWA, iOS!)
  // =========================================================================
  const SHA_K = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') return new TextEncoder().encode(str);
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function sha256Hex(str) {
    const msg = utf8Bytes(str);
    const bitLenHi = Math.floor(msg.length / 0x20000000);
    const bitLenLo = (msg.length << 3) >>> 0;
    const paddedLen = (((msg.length + 9 + 63) >> 6) << 6);
    const buf = new Uint8Array(paddedLen);
    buf.set(msg);
    buf[msg.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(paddedLen - 8, bitLenHi, false);
    dv.setUint32(paddedLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < paddedLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const t1 = (h + S1 + ch + SHA_K[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((n) => n.toString(16).padStart(8, '0')).join('');
  }

  // =========================================================================
  // PROTOTYPE POLLUTION & SCHEMA DEFENSE
  // =========================================================================
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

  function sanitizePlain(val, depth) {
    if (depth > 10) return null;
    if (val === null || val === undefined) return null;
    const t = typeof val;
    if (t === 'boolean' || t === 'string') return val;
    if (t === 'number') return Number.isFinite(val) ? val : 0;
    if (Array.isArray(val)) {
      const arr = [];
      const len = Math.min(val.length, 600);
      for (let i = 0; i < len; i++) arr.push(sanitizePlain(val[i], depth + 1));
      return arr;
    }
    if (t === 'object') {
      const obj = Object.create(null);
      const keys = Object.keys(val);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (FORBIDDEN_KEYS.has(k)) continue;
        obj[k] = sanitizePlain(val[k], depth + 1);
      }
      return obj;
    }
    return null;
  }

  function safeParseJson(str) {
    if (typeof str !== 'string' || str.length === 0 || str.length > MAX_IMPORT_BYTES) return null;
    try {
      const raw = JSON.parse(str);
      return sanitizePlain(raw, 0);
    } catch (_) {
      return null;
    }
  }

  function clampInt(v, min, max, fallback) {
    const n = typeof v === 'number' && Number.isFinite(v) ? Math.round(v) : fallback;
    return Math.max(min, Math.min(max, n));
  }

  function clampNum(v, min, max, fallback) {
    const n = typeof v === 'number' && Number.isFinite(v) ? v : fallback;
    return Math.max(min, Math.min(max, n));
  }

  function makeUid() {
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const a = new Uint32Array(2);
      crypto.getRandomValues(a);
      return a[0].toString(36) + a[1].toString(36);
    }
    return Math.floor(Math.random() * 1e9).toString(36) + Date.now().toString(36);
  }

  // =========================================================================
  // DEFAULT SAVE & STRICT VALIDATOR
  // =========================================================================
  function createDefaultSave() {
    const U = G.UNITS;
    const heroes = {};
    for (const h of U.HEROES) {
      heroes[h.id] = {
        stats: { ...h.baseStats },
        equips: { weapon: null, mainArmor: null, subArmor: null, accessory: null }
      };
    }

    // Starter Area 1 N gear so player immediately experiences sets & swapping cleanly
    const inv = [
      { uid: 'eq_init_1', tplId: 'eq_a1_w', quality: 'N', locked: false },
      { uid: 'eq_init_2', tplId: 'eq_a1_m', quality: 'N', locked: false },
      { uid: 'eq_init_3', tplId: 'eq_a1_s', quality: 'N', locked: false },
      { uid: 'eq_init_4', tplId: 'eq_a1_a', quality: 'N', locked: false }
    ];
    heroes.cedric.equips.mainArmor = 'eq_init_2';
    heroes.cedric.equips.subArmor = 'eq_init_3';
    heroes.aria.equips.weapon = 'eq_init_1';
    heroes.haruka.equips.accessory = 'eq_init_4';

    const defaultParty = ['cedric', 'aria', 'shizuku', 'haruka'];
    const presets = [];
    for (let i = 0; i < G.CONFIG.PRESET_COUNT; i++) {
      if (i === 0) {
        const eqSnap = {};
        for (const hid of defaultParty) eqSnap[hid] = { ...heroes[hid].equips };
        presets.push({ name: '初期バランス隊', party: [...defaultParty], equips: eqSnap });
      } else {
        presets.push({ name: `編成 ${i + 1}`, party: null, equips: null });
      }
    }

    return {
      version: SAVE_VERSION,
      uid: makeUid(),
      nextEquipSeq: 10,
      otherworldMedals: 0,
      equipMedals: 0,
      party: defaultParty,
      heroes,
      inventory: inv,
      clearedStages: {},
      selectedArea: 1,
      selectedStageId: '1-1',
      presets,
      autoSell: {
        enabled: false,
        maxQuality: 'N',
        protectUR: true,
        protectEquipped: true,
        protectLocked: true
      },
      settings: {
        bgmVol: 0.55,
        seVol: 0.72,
        bgmMute: false,
        seMute: false,
        battleSpeed: 1,
        cutInMode: 'on',
        autoRepeatDefault: false
      },
      encyclopedia: {
        heroes: U.HEROES.map((h) => h.id),
        enemies: [],
        equips: ['eq_a1_w', 'eq_a1_m', 'eq_a1_s', 'eq_a1_a'],
        synergies: [],
        statuses: []
      }
    };
  }

  function validateAndRepairSave(raw) {
    const base = createDefaultSave();
    if (!raw || typeof raw !== 'object') return base;
    const C = G.CONFIG;
    const U = G.UNITS;
    const W = G.WORLD;

    base.uid = typeof raw.uid === 'string' && raw.uid.length <= 40 ? raw.uid : base.uid;
    base.nextEquipSeq = clampInt(raw.nextEquipSeq, 10, 99999999, 10);
    base.otherworldMedals = clampInt(raw.otherworldMedals, 0, 9999999, 0);
    base.equipMedals = clampInt(raw.equipMedals, 0, 9999999, 0);
    base.selectedArea = clampInt(raw.selectedArea, 1, 6, 1);
    base.selectedStageId = typeof raw.selectedStageId === 'string' && W.STAGE_MAP.has(raw.selectedStageId)
      ? raw.selectedStageId : '1-1';

    // Validate inventory (max 400 pieces)
    const inv = [];
    const seenUid = new Set();
    if (Array.isArray(raw.inventory)) {
      for (let i = 0; i < Math.min(raw.inventory.length, 400); i++) {
        const it = raw.inventory[i];
        if (!it || typeof it !== 'object') continue;
        if (typeof it.uid !== 'string' || !it.uid || seenUid.has(it.uid)) continue;
        if (typeof it.tplId !== 'string' || !W.EQUIP_TPL_MAP.has(it.tplId)) continue;
        if (typeof it.quality !== 'string' || !C.QUALITY_MAP.has(it.quality)) continue;
        seenUid.add(it.uid);
        inv.push({ uid: it.uid.slice(0, 32), tplId: it.tplId, quality: it.quality, locked: Boolean(it.locked) });
      }
    }
    base.inventory = inv;
    const invMap = new Map(inv.map((it) => [it.uid, it]));
    const assignedEquips = new Set();

    // Validate heroes & stats & equips
    for (const h of U.HEROES) {
      const rh = raw.heroes && raw.heroes[h.id];
      const target = base.heroes[h.id];
      target.equips = { weapon: null, mainArmor: null, subArmor: null, accessory: null };
      if (rh && rh.stats) {
        for (const k of C.STAT_KEYS) {
          const minV = h.baseStats[k];
          const maxV = k === 'hp' ? 9999 : 999;
          target.stats[k] = clampInt(rh.stats[k], minV, maxV, minV);
        }
      }
      if (rh && rh.equips) {
        for (const slot of C.EQUIP_SLOTS) {
          const eUid = rh.equips[slot.id];
          if (typeof eUid === 'string' && invMap.has(eUid) && !assignedEquips.has(eUid)) {
            const tpl = W.EQUIP_TPL_MAP.get(invMap.get(eUid).tplId);
            if (tpl && tpl.slot === slot.id) {
              target.equips[slot.id] = eUid;
              assignedEquips.add(eUid);
            }
          }
        }
      }
    }

    // Validate 4 unique party members
    const party = [];
    if (Array.isArray(raw.party)) {
      for (const hid of raw.party) {
        if (typeof hid === 'string' && U.HERO_MAP.has(hid) && !party.includes(hid)) {
          party.push(hid);
          if (party.length === C.PARTY_SIZE) break;
        }
      }
    }
    for (const h of U.HEROES) {
      if (party.length >= C.PARTY_SIZE) break;
      if (!party.includes(h.id)) party.push(h.id);
    }
    base.party = party;

    // Validate clearedStages
    const cleared = {};
    if (raw.clearedStages && typeof raw.clearedStages === 'object') {
      for (const st of W.STAGES) {
        if (raw.clearedStages[st.id]) cleared[st.id] = clampInt(raw.clearedStages[st.id], 1, 999999, 1);
      }
    }
    base.clearedStages = cleared;

    // Validate presets (6 slots)
    if (Array.isArray(raw.presets)) {
      for (let i = 0; i < C.PRESET_COUNT; i++) {
        const rp = raw.presets[i];
        if (!rp || typeof rp !== 'object') continue;
        const name = typeof rp.name === 'string' && rp.name.trim() ? rp.name.trim().slice(0, 14) : `編成 ${i + 1}`;
        let pList = null;
        if (Array.isArray(rp.party) && rp.party.length === C.PARTY_SIZE) {
          const validP = rp.party.filter((hid, idx, arr) => U.HERO_MAP.has(hid) && arr.indexOf(hid) === idx);
          if (validP.length === C.PARTY_SIZE) pList = validP;
        }
        let eqSnap = null;
        if (pList && rp.equips && typeof rp.equips === 'object') {
          eqSnap = {};
          for (const hid of pList) {
            eqSnap[hid] = { weapon: null, mainArmor: null, subArmor: null, accessory: null };
            const src = rp.equips[hid];
            if (src && typeof src === 'object') {
              for (const slot of C.EQUIP_SLOTS) {
                const uid = src[slot.id];
                if (typeof uid === 'string' && invMap.has(uid)) eqSnap[hid][slot.id] = uid;
              }
            }
          }
        }
        base.presets[i] = { name, party: pList, equips: eqSnap };
      }
    }

    // Validate autoSell
    if (raw.autoSell && typeof raw.autoSell === 'object') {
      base.autoSell.enabled = Boolean(raw.autoSell.enabled);
      const mq = raw.autoSell.maxQuality;
      base.autoSell.maxQuality = (mq === 'N' || mq === 'R' || mq === 'SR' || mq === 'SSR') ? mq : 'N';
      base.autoSell.protectUR = true;
      base.autoSell.protectEquipped = true;
      base.autoSell.protectLocked = true;
    }

    // Validate settings
    if (raw.settings && typeof raw.settings === 'object') {
      base.settings.bgmVol = clampNum(raw.settings.bgmVol, 0, 1, 0.55);
      base.settings.seVol = clampNum(raw.settings.seVol, 0, 1, 0.72);
      base.settings.bgmMute = Boolean(raw.settings.bgmMute);
      base.settings.seMute = Boolean(raw.settings.seMute);
      base.settings.battleSpeed = [1, 2, 3].includes(raw.settings.battleSpeed) ? raw.settings.battleSpeed : 1;
      base.settings.cutInMode = raw.settings.cutInMode === 'off' ? 'off' : 'on';
      base.settings.autoRepeatDefault = Boolean(raw.settings.autoRepeatDefault);
    }

    // Validate encyclopedia
    if (raw.encyclopedia && typeof raw.encyclopedia === 'object') {
      const uniq = (arr, validSet) => {
        if (!Array.isArray(arr)) return [];
        const s = new Set();
        for (const v of arr) if (typeof v === 'string' && validSet.has(v)) s.add(v);
        return Array.from(s);
      };
      base.encyclopedia.heroes = U.HEROES.map((h) => h.id);
      base.encyclopedia.enemies = uniq(raw.encyclopedia.enemies, new Set(U.ENEMIES.map((e) => e.id)));
      base.encyclopedia.equips = uniq(raw.encyclopedia.equips, new Set(W.EQUIP_TEMPLATES.map((t) => t.id)));
      base.encyclopedia.synergies = uniq(raw.encyclopedia.synergies, new Set(U.SYNERGIES.map((s) => s.id)));
      base.encyclopedia.statuses = uniq(raw.encyclopedia.statuses, new Set(C.STATUS_DEFS.map((s) => s.id)));
    }

    return base;
  }

  // =========================================================================
  // SIGNED ENVELOPE + DUAL-SLOT INDEXEDDB & LOCALSTORAGE PERSISTENCE
  // =========================================================================
  function wrapEnvelope(saveObj) {
    const payloadStr = JSON.stringify(saveObj);
    const sig = sha256Hex(INTEGRITY_SALT + payloadStr);
    return JSON.stringify({ v: SAVE_VERSION, ts: Date.now(), sig, payload: saveObj });
  }

  function unwrapEnvelope(jsonStr) {
    const env = safeParseJson(jsonStr);
    if (!env || typeof env !== 'object' || !env.payload || typeof env.sig !== 'string') return null;
    const expected = sha256Hex(INTEGRITY_SALT + JSON.stringify(env.payload));
    if (env.sig !== expected) return null;
    return validateAndRepairSave(env.payload);
  }

  let idbHandle = null;
  function openIdb() {
    if (idbHandle) return Promise.resolve(idbHandle);
    if (typeof indexedDB === 'undefined') return Promise.resolve(null);
    return new Promise((resolve) => {
      try {
        const req = indexedDB.open(IDB_NAME, 1);
        req.onupgradeneeded = () => {
          const db = req.result;
          if (!db.objectStoreNames.contains(IDB_STORE)) db.createObjectStore(IDB_STORE);
        };
        req.onsuccess = () => { idbHandle = req.result; resolve(idbHandle); };
        req.onerror = () => resolve(null);
      } catch (_) {
        resolve(null);
      }
    });
  }

  function idbPut(key, val) {
    return openIdb().then((db) => {
      if (!db) return;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readwrite');
          tx.objectStore(IDB_STORE).put(val, key);
          tx.oncomplete = () => resolve();
          tx.onerror = () => resolve();
        } catch (_) { resolve(); }
      });
    });
  }

  function idbGet(key) {
    return openIdb().then((db) => {
      if (!db) return null;
      return new Promise((resolve) => {
        try {
          const tx = db.transaction(IDB_STORE, 'readonly');
          const req = tx.objectStore(IDB_STORE).get(key);
          req.onsuccess = () => resolve(req.result || null);
          req.onerror = () => resolve(null);
        } catch (_) { resolve(null); }
      });
    });
  }

  let writeToggle = 0;
  function saveGame(saveObj) {
    const wrapped = wrapEnvelope(saveObj);
    const primaryKey = (writeToggle++ % 2 === 0) ? LS_PRIMARY : LS_BACKUP;
    const backupKey = primaryKey === LS_PRIMARY ? LS_BACKUP : LS_PRIMARY;
    try {
      localStorage.setItem(primaryKey, wrapped);
      localStorage.setItem(backupKey, wrapped);
    } catch (_) { /* private mode fallback to IDB */ }
    idbPut('primary', wrapped);
    return wrapped;
  }

  async function loadGame() {
    const candidates = [];
    try {
      const a = localStorage.getItem(LS_PRIMARY);
      const b = localStorage.getItem(LS_BACKUP);
      if (a) candidates.push(a);
      if (b && b !== a) candidates.push(b);
    } catch (_) { /* ignore */ }
    const idbVal = await idbGet('primary');
    if (typeof idbVal === 'string') candidates.unshift(idbVal);

    let bestSave = null;
    let bestTs = -1;
    for (const str of candidates) {
      const env = safeParseJson(str);
      if (!env || typeof env.sig !== 'string' || !env.payload) continue;
      const expected = sha256Hex(INTEGRITY_SALT + JSON.stringify(env.payload));
      if (env.sig === expected) {
        const ts = typeof env.ts === 'number' ? env.ts : 0;
        if (ts > bestTs) {
          bestTs = ts;
          bestSave = validateAndRepairSave(env.payload);
        }
      }
    }
    if (bestSave) return bestSave;
    const fresh = createDefaultSave();
    saveGame(fresh);
    return fresh;
  }

  function exportSaveString(saveObj) {
    return wrapEnvelope(saveObj);
  }

  function importSaveString(str) {
    if (typeof str !== 'string') return { ok: false, reason: 'データが入力されていません。' };
    const trimmed = str.trim();
    if (!trimmed || trimmed.length > MAX_IMPORT_BYTES) {
      return { ok: false, reason: 'データ形式またはサイズが不正です。' };
    }
    const parsed = unwrapEnvelope(trimmed);
    if (!parsed) return { ok: false, reason: '改ざんまたは破損のため復元できませんでした。' };
    saveGame(parsed);
    return { ok: true, save: parsed };
  }

  function resetSave() {
    const fresh = createDefaultSave();
    saveGame(fresh);
    return fresh;
  }

  G.SECURITY = Object.freeze({
    sha256Hex,
    sanitizePlain,
    createDefaultSave,
    validateAndRepairSave,
    saveGame,
    loadGame,
    exportSaveString,
    importSaveString,
    resetSave
  });
})(window.SLOPPERS);
