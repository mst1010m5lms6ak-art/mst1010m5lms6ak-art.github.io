/* ============================================================================
   storage.js — Hardened Save Persistence ("異界記録")
   - Dual-slot generational backup (primary + backup)
   - Strict schema versioning, type checks, finite clamping, prototype-safe parsing
   - SHA-256 integrity tag verified synchronously via pure JS (works under file:// too!)
   - Multi-stage import/export pipeline — NEVER overwrites existing data on failure!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const SCHEMA_VERSION = 1;
  const KEY_MAIN = 'ikai_chouetsu_record_v1_main';
  const KEY_BAK  = 'ikai_chouetsu_record_v1_bak';
  const TAG_SALT = 'IKAI-CHOUETSU::RECORD::V1::INTEGRITY';
  const CODE_PREFIX = 'IKAI1:';

  function computeIntegrityTag(payloadStr) {
    return IKAI.sec.sha256HexSync(TAG_SALT + '|' + payloadStr);
  }

  function makeDefaultRecord() {
    const equipped = Object.create(null);
    for (let i = 0; i < IKAI.CHARS.length; i++) {
      equipped[IKAI.CHARS[i].id] = { weapon: null, mainArmor: null, subArmor: null, accessory: null };
    }
    const autoSell = Object.create(null);
    for (let i = 0; i < IKAI.SETS.length; i++) {
      autoSell[IKAI.SETS[i].id] = { weapon: false, mainArmor: false, subArmor: false, accessory: false };
    }
    const presets = [];
    for (let i = 0; i < IKAI.CONST.MAX_PRESETS; i++) presets.push(null);

    return {
      schemaVersion: SCHEMA_VERSION,
      ownedChars: ['suzune', 'lina', 'garou', 'baldo'],
      party: ['baldo', 'suzune', 'garou', 'lina'], // Front -> Back balanced starter formation!
      currencies: { medal: 0, copper: 0, silver: 0, gold: 0 },
      selectedArea: 1,
      selectedStage: 1,
      clearedStages: [], // e.g. ['1-1','1-2']
      inventory: [],     // { uid, defId, locked }
      nextUid: 1,
      equipped,
      autoSell,
      presets,
      codex: {
        chars: ['suzune', 'lina', 'garou', 'baldo'],
        enemies: [],
        equips: [],
      },
      settings: {
        bgmVol: 35,
        seVol: 60,
        muted: false,
        speed: 1,           // 1 | 2 | 3
        cutinMode: 'always',// 'always' | 'first' | 'off'
        lightMode: false,
        showDamage: true,
        stopOnDefeat: true,
      },
      history: [],          // recent battle logs (max 20)
      stats: { totalClears: 0, autoClears: 0, totalSold: 0 },
    };
  }

  function validateAndNormalize(raw) {
    const sec = IKAI.sec;
    const def = makeDefaultRecord();
    if (!raw || typeof raw !== 'object') return { ok: false, error: 'NOT_OBJECT' };

    const ver = sec.clampInt(raw.schemaVersion, 0, 999, -1);
    if (ver !== SCHEMA_VERSION) return { ok: false, error: 'UNSUPPORTED_VERSION' };

    // ownedChars (always keep 4 starters)
    const ownedSet = new Set(['suzune', 'lina', 'garou', 'baldo']);
    if (Array.isArray(raw.ownedChars)) {
      for (let i = 0; i < raw.ownedChars.length; i++) {
        const cid = raw.ownedChars[i];
        if (typeof cid === 'string' && IKAI.CHAR_MAP[cid]) ownedSet.add(cid);
      }
    }
    def.ownedChars = Array.from(ownedSet);

    // party (4 unique owned char ids or null; at least 1 alive member)
    const party = [null, null, null, null];
    const usedParty = new Set();
    if (Array.isArray(raw.party)) {
      for (let i = 0; i < 4; i++) {
        const cid = raw.party[i];
        if (typeof cid === 'string' && ownedSet.has(cid) && !usedParty.has(cid)) {
          party[i] = cid;
          usedParty.add(cid);
        }
      }
    }
    if (usedParty.size === 0) {
      party[0] = 'baldo'; party[1] = 'suzune'; party[2] = 'garou'; party[3] = 'lina';
    }
    def.party = party;

    // currencies
    if (raw.currencies && typeof raw.currencies === 'object') {
      def.currencies.medal  = sec.clampInt(raw.currencies.medal,  0, 9999999, 0);
      def.currencies.copper = sec.clampInt(raw.currencies.copper, 0, 9999999, 0);
      def.currencies.silver = sec.clampInt(raw.currencies.silver, 0, 9999999, 0);
      def.currencies.gold   = sec.clampInt(raw.currencies.gold,   0, 9999999, 0);
    }

    // stage progress
    def.selectedArea = sec.clampInt(raw.selectedArea, 1, 6, 1);
    def.selectedStage = sec.clampInt(raw.selectedStage, 1, 10, 1);
    const clearedSet = new Set();
    if (Array.isArray(raw.clearedStages)) {
      for (let i = 0; i < raw.clearedStages.length; i++) {
        const k = raw.clearedStages[i];
        if (typeof k === 'string' && /^[1-6]-(?:[1-9]|10)$/.test(k)) clearedSet.add(k);
      }
    }
    def.clearedStages = Array.from(clearedSet);

    // inventory (capped at MAX_INVENTORY)
    const inv = [];
    const uidMap = new Map();
    let maxNum = 0;
    if (Array.isArray(raw.inventory)) {
      for (let i = 0; i < raw.inventory.length && inv.length < IKAI.CONST.MAX_INVENTORY; i++) {
        const it = raw.inventory[i];
        if (!it || typeof it !== 'object') continue;
        if (typeof it.defId !== 'string' || !IKAI.EQUIP_MAP[it.defId]) continue;
        const uid = typeof it.uid === 'string' && /^e[0-9]{1,9}$/.test(it.uid) ? it.uid : `e${maxNum + 1}`;
        if (uidMap.has(uid)) continue;
        const n = parseInt(uid.slice(1), 10);
        if (Number.isFinite(n) && n > maxNum) maxNum = n;
        const cleanItem = { uid, defId: it.defId, locked: Boolean(it.locked) };
        inv.push(cleanItem);
        uidMap.set(uid, cleanItem);
      }
    }
    def.inventory = inv;
    def.nextUid = Math.max(maxNum + 1, sec.clampInt(raw.nextUid, 1, 999999999, maxNum + 1));

    // equipped (ensure each uid is equipped at most once & matches slot!)
    const usedUids = new Set();
    const slots = ['weapon', 'mainArmor', 'subArmor', 'accessory'];
    if (raw.equipped && typeof raw.equipped === 'object') {
      for (let i = 0; i < IKAI.CHARS.length; i++) {
        const cid = IKAI.CHARS[i].id;
        const row = sec.hasOwn(raw.equipped, cid) ? raw.equipped[cid] : null;
        if (!row || typeof row !== 'object') continue;
        for (let s = 0; s < slots.length; s++) {
          const sl = slots[s];
          const uid = sec.hasOwn(row, sl) ? row[sl] : null;
          if (typeof uid === 'string' && uidMap.has(uid) && !usedUids.has(uid)) {
            const eqDef = IKAI.EQUIP_MAP[uidMap.get(uid).defId];
            if (eqDef && eqDef.slot === sl) {
              def.equipped[cid][sl] = uid;
              usedUids.add(uid);
            }
          }
        }
      }
    }

    // autoSell matrix (series x slot)
    if (raw.autoSell && typeof raw.autoSell === 'object') {
      for (let i = 0; i < IKAI.SETS.length; i++) {
        const sid = IKAI.SETS[i].id;
        const row = sec.hasOwn(raw.autoSell, sid) ? raw.autoSell[sid] : null;
        if (!row || typeof row !== 'object') continue;
        for (let s = 0; s < slots.length; s++) {
          def.autoSell[sid][slots[s]] = Boolean(row[slots[s]]);
        }
      }
    }

    // presets (max 8)
    if (Array.isArray(raw.presets)) {
      for (let i = 0; i < IKAI.CONST.MAX_PRESETS; i++) {
        const pr = raw.presets[i];
        if (!pr || typeof pr !== 'object') continue;
        const name = sec.sanitizeLabel(pr.name, 12, `編成${i + 1}`);
        const pArr = [null, null, null, null];
        const pSeen = new Set();
        if (Array.isArray(pr.party)) {
          for (let j = 0; j < 4; j++) {
            const cid = pr.party[j];
            if (typeof cid === 'string' && ownedSet.has(cid) && !pSeen.has(cid)) {
              pArr[j] = cid; pSeen.add(cid);
            }
          }
        }
        const eqSnap = Object.create(null);
        if (pr.equipped && typeof pr.equipped === 'object') {
          for (const cid of pSeen) {
            const sr = sec.hasOwn(pr.equipped, cid) ? pr.equipped[cid] : null;
            if (!sr || typeof sr !== 'object') continue;
            eqSnap[cid] = {
              weapon: typeof sr.weapon === 'string' && uidMap.has(sr.weapon) ? sr.weapon : null,
              mainArmor: typeof sr.mainArmor === 'string' && uidMap.has(sr.mainArmor) ? sr.mainArmor : null,
              subArmor: typeof sr.subArmor === 'string' && uidMap.has(sr.subArmor) ? sr.subArmor : null,
              accessory: typeof sr.accessory === 'string' && uidMap.has(sr.accessory) ? sr.accessory : null,
            };
          }
        }
        if (pSeen.size > 0) def.presets[i] = { name, party: pArr, equipped: eqSnap };
      }
    }

    // codex discovered ids (pure record — ZERO stat bonus!)
    const cChars = new Set(def.ownedChars);
    const cEnemies = new Set();
    const cEquips = new Set();
    if (raw.codex && typeof raw.codex === 'object') {
      if (Array.isArray(raw.codex.chars)) raw.codex.chars.forEach((x) => { if (typeof x === 'string' && IKAI.CHAR_MAP[x]) cChars.add(x); });
      if (Array.isArray(raw.codex.enemies)) raw.codex.enemies.forEach((x) => { if (typeof x === 'string' && IKAI.ENEMY_MAP[x]) cEnemies.add(x); });
      if (Array.isArray(raw.codex.equips)) raw.codex.equips.forEach((x) => { if (typeof x === 'string' && IKAI.EQUIP_MAP[x]) cEquips.add(x); });
    }
    inv.forEach((x) => cEquips.add(x.defId));
    def.codex = { chars: Array.from(cChars), enemies: Array.from(cEnemies), equips: Array.from(cEquips) };

    // settings
    if (raw.settings && typeof raw.settings === 'object') {
      def.settings.bgmVol = sec.clampInt(raw.settings.bgmVol, 0, 100, 35);
      def.settings.seVol  = sec.clampInt(raw.settings.seVol,  0, 100, 60);
      def.settings.muted  = Boolean(raw.settings.muted);
      const sp = sec.clampInt(raw.settings.speed, 1, 3, 1);
      def.settings.speed = (sp === 1 || sp === 2 || sp === 3) ? sp : 1;
      def.settings.cutinMode = ['always', 'first', 'off'].includes(raw.settings.cutinMode) ? raw.settings.cutinMode : 'always';
      def.settings.lightMode = Boolean(raw.settings.lightMode);
      def.settings.showDamage = raw.settings.showDamage !== false;
      def.settings.stopOnDefeat = raw.settings.stopOnDefeat !== false;
    }

    // recent battle history (max 20)
    if (Array.isArray(raw.history)) {
      for (let i = 0; i < raw.history.length && def.history.length < 20; i++) {
        const h = raw.history[i];
        if (!h || typeof h !== 'object') continue;
        def.history.push({
          stage: sec.sanitizeLabel(h.stage, 12, '1-1'),
          win: Boolean(h.win),
          auto: Boolean(h.auto),
          wave: sec.sanitizeLabel(h.wave, 8, '1/3'),
          medal: sec.clampInt(h.medal, 0, 9999, 0),
          drops: sec.clampInt(h.drops, 0, 99, 0),
          sold: sec.clampInt(h.sold, 0, 99, 0),
          note: sec.sanitizeLabel(h.note, 48, ''),
        });
      }
    }

    if (raw.stats && typeof raw.stats === 'object') {
      def.stats.totalClears = sec.clampInt(raw.stats.totalClears, 0, 99999999, 0);
      def.stats.autoClears  = sec.clampInt(raw.stats.autoClears,  0, 99999999, 0);
      def.stats.totalSold   = sec.clampInt(raw.stats.totalSold,   0, 99999999, 0);
    }

    return { ok: true, data: def };
  }

  function serializeEnvelope(record) {
    const payloadStr = JSON.stringify(record);
    const sig = computeIntegrityTag(payloadStr);
    return JSON.stringify({ v: SCHEMA_VERSION, sig, p: payloadStr });
  }

  function parseAndVerifyEnvelope(rawStr) {
    const parsed = IKAI.sec.safeJsonParse(rawStr);
    if (!parsed.ok) return { ok: false, error: parsed.error };
    const env = parsed.value;
    if (!env || typeof env !== 'object' || typeof env.sig !== 'string' || typeof env.p !== 'string') {
      return { ok: false, error: 'BAD_ENVELOPE' };
    }
    const expected = computeIntegrityTag(env.p);
    if (!IKAI.sec.timingSafeEqual(env.sig, expected)) {
      return { ok: false, error: 'INTEGRITY_MISMATCH' };
    }
    const inner = IKAI.sec.safeJsonParse(env.p);
    if (!inner.ok) return { ok: false, error: inner.error };
    return validateAndNormalize(inner.value);
  }

  function safeGetItem(key) {
    try { return window.localStorage.getItem(key); } catch { return null; }
  }
  function safeSetItem(key, val) {
    try { window.localStorage.setItem(key, val); return true; } catch { return false; }
  }
  function safeRemoveItem(key) {
    try { window.localStorage.removeItem(key); } catch {}
  }

  function loadRecord() {
    const mainRaw = safeGetItem(KEY_MAIN);
    if (mainRaw) {
      const m = parseAndVerifyEnvelope(mainRaw);
      if (m.ok) return { data: m.data, notice: null };
    }
    const bakRaw = safeGetItem(KEY_BAK);
    if (bakRaw) {
      const b = parseAndVerifyEnvelope(bakRaw);
      if (b.ok) {
        // Restore primary from verified backup
        safeSetItem(KEY_MAIN, bakRaw);
        return { data: b.data, notice: '異界記録の整合異常を検知したため、控えの記録から復元しました。' };
      }
    }
    const hadAny = Boolean(mainRaw || bakRaw);
    const fresh = makeDefaultRecord();
    return {
      data: fresh,
      notice: hadAny ? '保存された異界記録を読み込めなかったため、新しい記録で開始しました。' : null,
    };
  }

  function saveRecord(record) {
    try {
      const envStr = serializeEnvelope(record);
      // Verify newly serialized envelope before touching backup or primary!
      const check = parseAndVerifyEnvelope(envStr);
      if (!check.ok) return false;
      const prevMain = safeGetItem(KEY_MAIN);
      if (prevMain && parseAndVerifyEnvelope(prevMain).ok) {
        safeSetItem(KEY_BAK, prevMain);
      }
      return safeSetItem(KEY_MAIN, envStr);
    } catch {
      return false;
    }
  }

  function exportCode(record) {
    const envStr = serializeEnvelope(record);
    const bytes = new TextEncoder().encode(envStr);
    let bin = '';
    for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return CODE_PREFIX + btoa(bin);
  }

  function importCode(codeStr) {
    if (typeof codeStr !== 'string') return { ok: false, error: '形式が正しくありません。' };
    const trimmed = codeStr.trim();
    if (!trimmed.startsWith(CODE_PREFIX)) return { ok: false, error: '記録コードの先頭識別子が一致しません。' };
    if (trimmed.length > IKAI.sec.MAX_IMPORT_BYTES * 1.5) return { ok: false, error: '記録コードのサイズが大きすぎます。' };
    let envStr = '';
    try {
      const bin = atob(trimmed.slice(CODE_PREFIX.length));
      if (bin.length > IKAI.sec.MAX_IMPORT_BYTES) return { ok: false, error: '展開後のサイズ上限を超えています。' };
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      envStr = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    } catch {
      return { ok: false, error: '記録コードの復号に失敗しました。' };
    }
    const res = parseAndVerifyEnvelope(envStr);
    if (!res.ok) {
      if (res.error === 'INTEGRITY_MISMATCH') return { ok: false, error: '記録コードが破損または改変されています。' };
      return { ok: false, error: '記録コードの検証に失敗しました。' };
    }
    return { ok: true, data: res.data };
  }

  function resetStorage() {
    safeRemoveItem(KEY_MAIN);
    safeRemoveItem(KEY_BAK);
    const fresh = makeDefaultRecord();
    saveRecord(fresh);
    return fresh;
  }

  IKAI.storage = Object.freeze({
    SCHEMA_VERSION,
    makeDefaultRecord,
    loadRecord,
    saveRecord,
    exportCode,
    importCode,
    resetStorage,
  });
})();
