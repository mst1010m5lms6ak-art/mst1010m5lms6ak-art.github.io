/* 異界超越 — 状態管理・能力合算・シナジー・プリセット(5人8枠+9人6枠)・自動/一括売却・遠征報酬 */
'use strict';

window.IC = window.IC || {};

window.IC.State = (function () {
  const INITIAL_CHARS = ['c_renato', 'c_akane', 'c_finn', 'c_hilda', 'c_noa'];
  const PRESET_5_COUNT = 8;
  const PRESET_9_COUNT = 6;

  let data = null;
  let dirtySaveTimer = null;

  function makeEmptyPreset(idx, isNine) {
    return {
      name: (isNine ? '総力編成 ' : '編成 ') + (idx + 1),
      saved: false,
      formId: isNine ? 'f9_std' : 'f_bal',
      cells: new Array(9).fill(null),
      equipMap: {} // charId -> { weapon: uid|null, armor: uid|null, acc: uid|null }
    };
  }

  function createFresh() {
    const now = Date.now();
    // 初期装備を少し持たせて最初の1戦から装備・セット効果の楽しさを体感できる設計
    const initBag = [
      { uid: 1, defId: 'eq_iron_w',   quality: 0, locked: false, fav: false },
      { uid: 2, defId: 'eq_iron_a',   quality: 0, locked: false, fav: false },
      { uid: 3, defId: 'eq_fang_w',   quality: 0, locked: false, fav: false },
      { uid: 4, defId: 'eq_grove_w',  quality: 0, locked: false, fav: false },
      { uid: 5, defId: 'eq_halo_w',   quality: 0, locked: false, fav: false },
      { uid: 6, defId: 'eq_steam_w',  quality: 0, locked: false, fav: false }
    ];
    const eqAssign = {
      c_renato: { weapon: 1, armor: 2, acc: null },
      c_akane:  { weapon: 3, armor: null, acc: null },
      c_finn:   { weapon: 4, armor: null, acc: null },
      c_hilda:  { weapon: 5, armor: null, acc: null },
      c_noa:    { weapon: 6, armor: null, acc: null }
    };
    const p5Cells = [null, null, null, null, null, null, null, null, null];
    // 白鉄標準陣(f_bal): slots 2(前上), 8(前下), 4(中), 0(後上), 6(後下)
    p5Cells[2] = 'c_renato';
    p5Cells[8] = 'c_akane';
    p5Cells[4] = 'c_noa';
    p5Cells[0] = 'c_finn';
    p5Cells[6] = 'c_hilda';

    const p9Cells = ['c_finn', 'c_noa', 'c_renato', 'c_hilda', null, 'c_akane', null, null, null];

    const presets5 = Array.from({ length: PRESET_5_COUNT }, (_, i) => makeEmptyPreset(i, false));
    presets5[0] = {
      name: '基本編成',
      saved: true,
      formId: 'f_bal',
      cells: p5Cells.slice(),
      equipMap: cloneEquipMap(eqAssign)
    };
    const presets9 = Array.from({ length: PRESET_9_COUNT }, (_, i) => makeEmptyPreset(i, true));
    presets9[0] = {
      name: '総力基本',
      saved: true,
      formId: 'f9_std',
      cells: p9Cells.slice(),
      equipMap: cloneEquipMap(eqAssign)
    };

    return {
      version: 1,
      introSeen: false,
      cur: { gold: 450, iron: 6, arena: 0, tower: 0, raid: 0, total: 0 },
      ownedChars: INITIAL_CHARS.slice(),
      favChars: [],
      bag: initBag,
      nextUid: 7,
      equipAssign: eqAssign,
      ownedForms5: ['f_bal', 'f_spear', 'f_wall'],
      ownedForms9: ['f9_std'],
      ownedRelics: [],
      party5: { formId: 'f_bal', cells: p5Cells },
      party9: { formId: 'f9_std', cells: p9Cells },
      presets5,
      presets9,
      clearedStory: [],
      clearedArena: [],
      clearedTower: [],
      clearedRaid: [],
      totalBest: { ta_1: 0, ta_2: 0, ta_3: 0 },
      claimedTotalMs: [],
      claimedCodexMs: [],
      seenEnemies: [],
      seenEquip: ['eq_iron_w', 'eq_iron_a', 'eq_fang_w', 'eq_grove_w', 'eq_halo_w', 'eq_steam_w'],
      autoSell: {
        enabled: false,
        maxQuality: 0,      // 0=普通以下, 1=上質以下, 2=名品以下, 3=逸品以下（※極は絶対自動売却しない！）
        onlyIfBetterOwned: false,
        keepUnique: true
      },
      expedition: {
        active: false,
        stageId: null,
        members: [],
        startedAt: now,
        lastClaimAt: now
      },
      clock: {
        lastWall: now,
        maxSeenWall: now
      },
      stats: {
        battles: 0,
        wins: 0,
        losses: 0,
        kiwamiFound: 0,
        equipSold: 0,
        goldEarned: 0
      },
      settings: {
        speed: 2, // 1 | 2 | 3 | 4
        seVol: 0.65,
        bgmVol: 0.35,
        muted: false,
        lightFx: false,
        showDmgNum: true
      }
    };
  }

  function cloneEquipMap(src) {
    const out = {};
    if (!src || typeof src !== 'object') return out;
    const keys = Object.keys(src);
    for (let i = 0; i < keys.length; i++) {
      const cid = keys[i];
      const row = src[cid];
      if (!row || typeof row !== 'object') continue;
      out[cid] = {
        weapon: Number.isInteger(row.weapon) ? row.weapon : null,
        armor: Number.isInteger(row.armor) ? row.armor : null,
        acc: Number.isInteger(row.acc) ? row.acc : null
      };
    }
    return out;
  }

  // 厳格スキーマ検証＋サニタイズ（インポート・起動読込共通）
  function sanitizeAndHydrate(raw) {
    const Sec = window.IC.Security;
    const Ch = window.IC.Characters;
    const En = window.IC.Enemies;
    const Eq = window.IC.Equipment;
    const St = window.IC.Stages;
    const C = window.IC.Const;
    const fresh = createFresh();
    if (!raw || typeof raw !== 'object') return fresh;

    const d = fresh;
    d.introSeen = Boolean(raw.introSeen);

    if (raw.cur && typeof raw.cur === 'object') {
      C.CURRENCIES.forEach((c) => {
        d.cur[c.id] = Sec.clampInt(raw.cur[c.id], 0, 99999999, d.cur[c.id]);
      });
    }

    if (Array.isArray(raw.ownedChars)) {
      const set = new Set(INITIAL_CHARS);
      raw.ownedChars.forEach((id) => { if (typeof id === 'string' && Ch.MAP.has(id)) set.add(id); });
      d.ownedChars = Array.from(set);
    }
    if (Array.isArray(raw.favChars)) {
      const owned = new Set(d.ownedChars);
      d.favChars = Array.from(new Set(raw.favChars.filter((id) => typeof id === 'string' && owned.has(id))));
    }

    const usedUids = new Set();
    let maxUid = 0;
    if (Array.isArray(raw.bag)) {
      d.bag = [];
      for (let i = 0; i < raw.bag.length && d.bag.length < C.MAX_EQUIP_BAG; i++) {
        const it = raw.bag[i];
        if (!it || typeof it !== 'object') continue;
        if (typeof it.defId !== 'string' || !Eq.MAP.has(it.defId)) continue;
        const uid = Sec.clampInt(it.uid, 1, 999999999, 0);
        if (!uid || usedUids.has(uid)) continue;
        usedUids.add(uid);
        if (uid > maxUid) maxUid = uid;
        d.bag.push({
          uid,
          defId: it.defId,
          quality: Sec.clampInt(it.quality, 0, 4, 0),
          locked: Boolean(it.locked),
          fav: Boolean(it.fav)
        });
      }
      d.nextUid = Math.max(maxUid + 1, Sec.clampInt(raw.nextUid, 1, 999999999, maxUid + 1));
    } else {
      d.bag.forEach((it) => usedUids.add(it.uid));
    }

    // 装備割当（同一uidの重複装着を厳格防止！）
    if (raw.equipAssign && typeof raw.equipAssign === 'object') {
      const assign = {};
      const taken = new Set();
      const bagMap = new Map(d.bag.map((b) => [b.uid, b]));
      d.ownedChars.forEach((cid) => {
        const row = raw.equipAssign[cid];
        const cleanRow = { weapon: null, armor: null, acc: null };
        if (row && typeof row === 'object') {
          ['weapon', 'armor', 'acc'].forEach((sl) => {
            const u = row[sl];
            if (Number.isInteger(u) && bagMap.has(u) && !taken.has(u)) {
              const def = Eq.MAP.get(bagMap.get(u).defId);
              if (def && def.slot === sl) {
                cleanRow[sl] = u;
                taken.add(u);
              }
            }
          });
        }
        assign[cid] = cleanRow;
      });
      d.equipAssign = assign;
    }

    if (Array.isArray(raw.ownedForms5)) {
      const s = new Set(['f_bal', 'f_spear', 'f_wall']);
      raw.ownedForms5.forEach((id) => { if (typeof id === 'string' && St.FORM5_MAP.has(id)) s.add(id); });
      d.ownedForms5 = Array.from(s);
    }
    if (Array.isArray(raw.ownedForms9)) {
      const s = new Set(['f9_std']);
      raw.ownedForms9.forEach((id) => { if (typeof id === 'string' && St.FORM9_MAP.has(id)) s.add(id); });
      d.ownedForms9 = Array.from(s);
    }
    if (Array.isArray(raw.ownedRelics)) {
      d.ownedRelics = Array.from(new Set(raw.ownedRelics.filter((id) => typeof id === 'string' && Eq.RELIC_MAP.has(id))));
    }

    const ownedSet = new Set(d.ownedChars);
    function cleanParty(src, isNine) {
      const fMap = isNine ? St.FORM9_MAP : St.FORM5_MAP;
      const ownedF = new Set(isNine ? d.ownedForms9 : d.ownedForms5);
      const defF = isNine ? 'f9_std' : 'f_bal';
      const fid = (src && typeof src.formId === 'string' && fMap.has(src.formId) && ownedF.has(src.formId)) ? src.formId : defF;
      const form = fMap.get(fid);
      const validCells = new Set(form.slots.map((s) => s.cell));
      const cells = new Array(9).fill(null);
      const used = new Set();
      if (src && Array.isArray(src.cells)) {
        for (let i = 0; i < 9; i++) {
          const cid = src.cells[i];
          if (validCells.has(i) && typeof cid === 'string' && ownedSet.has(cid) && !used.has(cid)) {
            cells[i] = cid;
            used.add(cid);
          }
        }
      }
      if (used.size === 0) {
        form.slots.forEach((sl, idx) => {
          if (d.ownedChars[idx]) cells[sl.cell] = d.ownedChars[idx];
        });
      }
      return { formId: fid, cells };
    }
    if (raw.party5) d.party5 = cleanParty(raw.party5, false);
    if (raw.party9) d.party9 = cleanParty(raw.party9, true);

    function cleanPresets(src, count, isNine) {
      const arr = [];
      for (let i = 0; i < count; i++) {
        const p = Array.isArray(src) ? src[i] : null;
        if (p && typeof p === 'object' && p.saved) {
          const cp = cleanParty(p, isNine);
          const em = {};
          if (p.equipMap && typeof p.equipMap === 'object') {
            Object.keys(p.equipMap).forEach((cid) => {
              if (!ownedSet.has(cid)) return;
              const r = p.equipMap[cid];
              if (!r || typeof r !== 'object') return;
              em[cid] = {
                weapon: Number.isInteger(r.weapon) && usedUids.has(r.weapon) ? r.weapon : null,
                armor: Number.isInteger(r.armor) && usedUids.has(r.armor) ? r.armor : null,
                acc: Number.isInteger(r.acc) && usedUids.has(r.acc) ? r.acc : null
              };
            });
          }
          arr.push({
            name: Sec.cleanText(p.name, 14) || ((isNine ? '総力編成 ' : '編成 ') + (i + 1)),
            saved: true,
            formId: cp.formId,
            cells: cp.cells,
            equipMap: em
          });
        } else {
          arr.push(makeEmptyPreset(i, isNine));
        }
      }
      return arr;
    }
    if (Array.isArray(raw.presets5)) d.presets5 = cleanPresets(raw.presets5, PRESET_5_COUNT, false);
    if (Array.isArray(raw.presets9)) d.presets9 = cleanPresets(raw.presets9, PRESET_9_COUNT, true);

    const filterIds = (arr, validSet) => Array.isArray(arr) ? Array.from(new Set(arr.filter((x) => typeof x === 'string' && validSet.has(x)))) : [];
    const arenaIds = new Set(St.ARENA_MATCHES.map((m) => m.id));
    const towerIds = new Set(St.TOWER_FLOORS.map((m) => m.id));
    const raidIds  = new Set(St.RAID_STAGES.map((m) => m.id));
    const tMsIds   = new Set(St.TOTAL_MILESTONES.map((m) => m.id));
    const cMsIds   = new Set(St.CODEX_REWARDS.map((m) => m.id));

    d.clearedStory = filterIds(raw.clearedStory, St.STORY_STAGE_MAP);
    d.clearedArena = filterIds(raw.clearedArena, arenaIds);
    d.clearedTower = filterIds(raw.clearedTower, towerIds);
    d.clearedRaid  = filterIds(raw.clearedRaid, raidIds);
    d.claimedTotalMs = filterIds(raw.claimedTotalMs, tMsIds);
    d.claimedCodexMs = filterIds(raw.claimedCodexMs, cMsIds);
    d.seenEnemies = filterIds(raw.seenEnemies, En.MAP);
    const seenEq = new Set(filterIds(raw.seenEquip, Eq.MAP));
    d.bag.forEach((b) => seenEq.add(b.defId));
    d.seenEquip = Array.from(seenEq);

    if (raw.totalBest && typeof raw.totalBest === 'object') {
      ['ta_1', 'ta_2', 'ta_3'].forEach((k) => {
        d.totalBest[k] = Sec.clampInt(raw.totalBest[k], 0, 9999999, 0);
      });
    }

    if (raw.autoSell && typeof raw.autoSell === 'object') {
      d.autoSell.enabled = Boolean(raw.autoSell.enabled);
      // 最高品質「極(4)」は絶対に自動売却対象にしない（最大3=逸品以下まで）
      d.autoSell.maxQuality = Sec.clampInt(raw.autoSell.maxQuality, 0, 3, 0);
      d.autoSell.onlyIfBetterOwned = Boolean(raw.autoSell.onlyIfBetterOwned);
      d.autoSell.keepUnique = raw.autoSell.keepUnique !== false;
    }

    const now = Date.now();
    if (raw.clock && typeof raw.clock === 'object') {
      const lw = Number(raw.clock.lastWall);
      const mw = Number(raw.clock.maxSeenWall);
      d.clock.lastWall = Number.isFinite(lw) && lw > 0 ? lw : now;
      d.clock.maxSeenWall = Number.isFinite(mw) && mw > 0 ? Math.max(mw, d.clock.lastWall) : now;
    }
    if (now > d.clock.maxSeenWall) {
      d.clock.maxSeenWall = now;
    }
    d.clock.lastWall = now;

    if (raw.expedition && typeof raw.expedition === 'object') {
      const sid = typeof raw.expedition.stageId === 'string' && d.clearedStory.includes(raw.expedition.stageId)
        ? raw.expedition.stageId : null;
      const mems = Array.isArray(raw.expedition.members)
        ? Array.from(new Set(raw.expedition.members.filter((id) => typeof id === 'string' && ownedSet.has(id)))).slice(0, 5)
        : [];
      d.expedition = {
        active: Boolean(raw.expedition.active && sid && mems.length > 0),
        stageId: sid,
        members: mems,
        startedAt: Number.isFinite(Number(raw.expedition.startedAt)) ? Number(raw.expedition.startedAt) : now,
        lastClaimAt: Number.isFinite(Number(raw.expedition.lastClaimAt)) ? Number(raw.expedition.lastClaimAt) : now
      };
    }

    if (raw.stats && typeof raw.stats === 'object') {
      ['battles', 'wins', 'losses', 'kiwamiFound', 'equipSold', 'goldEarned'].forEach((k) => {
        d.stats[k] = Sec.clampInt(raw.stats[k], 0, 999999999, 0);
      });
    }

    if (raw.settings && typeof raw.settings === 'object') {
      const sp = Sec.clampInt(raw.settings.speed, 1, 4, 2);
      d.settings.speed = sp;
      d.settings.seVol = Math.max(0, Math.min(1, Number(raw.settings.seVol ?? 0.65) || 0));
      d.settings.bgmVol = Math.max(0, Math.min(1, Number(raw.settings.bgmVol ?? 0.35) || 0));
      d.settings.muted = Boolean(raw.settings.muted);
      d.settings.lightFx = Boolean(raw.settings.lightFx);
      d.settings.showDmgNum = raw.settings.showDmgNum !== false;
    }

    return d;
  }

  function init() {
    const res = window.IC.Storage.load();
    if (res.found) {
      data = sanitizeAndHydrate(res.data);
      return { hasSave: true, recovered: Boolean(res.recovered), corrupted: false };
    }
    data = createFresh();
    return { hasSave: false, recovered: false, corrupted: Boolean(res.corrupted) };
  }

  function get() { return data; }

  function saveNow() {
    if (!data) return { ok: false };
    const now = Date.now();
    if (now > data.clock.maxSeenWall) data.clock.maxSeenWall = now;
    data.clock.lastWall = now;
    return window.IC.Storage.save(data);
  }

  function scheduleSave() {
    if (dirtySaveTimer) window.clearTimeout(dirtySaveTimer);
    dirtySaveTimer = window.setTimeout(function () {
      dirtySaveTimer = null;
      saveNow();
    }, 180);
  }

  function resetNewGame() {
    window.IC.Storage.clearAll();
    data = createFresh();
    saveNow();
  }

  function importRaw(text) {
    const r = window.IC.Storage.importRecordText(text);
    if (!r.ok) return r;
    data = sanitizeAndHydrate(r.data);
    saveNow();
    return { ok: true };
  }

  function restoreBackup() {
    const r = window.IC.Storage.loadBackupOnly();
    if (!r.ok) return r;
    data = sanitizeAndHydrate(r.data);
    saveNow();
    return { ok: true };
  }

  // --- 参照ヘルパー ---
  function getEquipByUid(uid) {
    if (!uid) return null;
    for (let i = 0; i < data.bag.length; i++) {
      if (data.bag[i].uid === uid) return data.bag[i];
    }
    return null;
  }

  function getEquipOwner(uid) {
    if (!uid) return null;
    const keys = Object.keys(data.equipAssign);
    for (let i = 0; i < keys.length; i++) {
      const r = data.equipAssign[keys[i]];
      if (r && (r.weapon === uid || r.armor === uid || r.acc === uid)) return keys[i];
    }
    return null;
  }

  function getPresetProtectedUids() {
    const set = new Set();
    const scan = (list) => {
      for (let i = 0; i < list.length; i++) {
        const p = list[i];
        if (!p || !p.saved || !p.equipMap) continue;
        const ks = Object.keys(p.equipMap);
        for (let j = 0; j < ks.length; j++) {
          const r = p.equipMap[ks[j]];
          if (!r) continue;
          if (r.weapon) set.add(r.weapon);
          if (r.armor) set.add(r.armor);
          if (r.acc) set.add(r.acc);
        }
      }
    };
    scan(data.presets5);
    scan(data.presets9);
    return set;
  }

  function ensureAssignRow(charId) {
    if (!data.equipAssign[charId]) {
      data.equipAssign[charId] = { weapon: null, armor: null, acc: null };
    }
    return data.equipAssign[charId];
  }

  function equipItem(charId, uid) {
    const it = getEquipByUid(uid);
    if (!it) return false;
    const def = window.IC.Equipment.get(it.defId);
    if (!def) return false;
    const prevOwner = getEquipOwner(uid);
    const targetRow = ensureAssignRow(charId);
    const prevUid = targetRow[def.slot];
    if (prevOwner && prevOwner !== charId) {
      data.equipAssign[prevOwner][def.slot] = prevUid || null; // 自動スワップで快適！
    }
    targetRow[def.slot] = uid;
    scheduleSave();
    return true;
  }

  function unequipSlot(charId, slot) {
    const row = data.equipAssign[charId];
    if (!row || !row[slot]) return false;
    row[slot] = null;
    scheduleSave();
    return true;
  }

  function autoEquipChar(charId) {
    const ch = window.IC.Characters.get(charId);
    if (!ch) return 0;
    const isMag = ch.skills[0].dmgType === 'mag' || ch.cls === 'wizard' || ch.cls === 'priest';
    const isTank = ch.cls === 'knight';
    let changed = 0;
    ['weapon', 'armor', 'acc'].forEach((sl) => {
      let best = null;
      let bestScore = -1;
      for (let i = 0; i < data.bag.length; i++) {
        const it = data.bag[i];
        const def = window.IC.Equipment.get(it.defId);
        if (!def || def.slot !== sl) continue;
        const owner = getEquipOwner(it.uid);
        if (owner && owner !== charId) continue;
        const st = window.IC.Equipment.calcStats(def, it.quality);
        let sc = (st.hp || 0) * 0.25 + (st.def || 0) * 1.1 + (st.mdef || 0) * 1.1 + (st.spd || 0) * 2.2 + (st.crit || 0) * 3.0;
        if (isTank) sc += (st.hp || 0) * 0.55 + (st.def || 0) * 2.5 + (st.mdef || 0) * 2.0;
        else if (isMag) sc += (st.matk || 0) * 3.2;
        else sc += (st.atk || 0) * 3.2;
        if (def.affinity === ch.affinity) sc += 25;
        if (sc > bestScore) { bestScore = sc; best = it; }
      }
      if (best) {
        const row = ensureAssignRow(charId);
        if (row[sl] !== best.uid) { row[sl] = best.uid; changed++; }
      }
    });
    if (changed > 0) scheduleSave();
    return changed;
  }

  function toggleEquipLock(uid) {
    const it = getEquipByUid(uid);
    if (!it) return false;
    it.locked = !it.locked;
    scheduleSave();
    return it.locked;
  }

  function toggleEquipFav(uid) {
    const it = getEquipByUid(uid);
    if (!it) return false;
    it.fav = !it.fav;
    scheduleSave();
    return it.fav;
  }

  function toggleCharFav(charId) {
    const idx = data.favChars.indexOf(charId);
    if (idx >= 0) data.favChars.splice(idx, 1);
    else data.favChars.push(charId);
    scheduleSave();
    return idx < 0;
  }

  function getSellBonusMult() {
    let m = 1;
    data.ownedRelics.forEach((rid) => {
      const r = window.IC.Equipment.RELIC_MAP.get(rid);
      if (r && r.eff.sellPct) m += r.eff.sellPct;
    });
    return m;
  }

  function getEquipSellValue(item) {
    const q = window.IC.Const.QUALITIES[item.quality] || window.IC.Const.QUALITIES[0];
    const def = window.IC.Equipment.get(item.defId);
    const tierFactor = def ? (1 + (def.dropOrder - 1) * 0.08) : 1;
    const gold = Math.round(q.sellGold * tierFactor * getSellBonusMult());
    const iron = q.sellIron + (def && def.isUnique ? 2 : 0);
    return { gold, iron };
  }

  function shouldAutoSell(defId, quality) {
    const as = data.autoSell;
    if (!as.enabled) return false;
    if (quality >= 4) return false; // 最高品質「極」は絶対に自動売却しない！
    const def = window.IC.Equipment.get(defId);
    if (def && def.isUnique && as.keepUnique) return false;
    if (quality > as.maxQuality) return false;
    if (as.onlyIfBetterOwned) {
      let hasBetter = false;
      for (let i = 0; i < data.bag.length; i++) {
        if (data.bag[i].defId === defId && data.bag[i].quality >= quality) {
          hasBetter = true; break;
        }
      }
      if (!hasBetter) return false;
    }
    return true;
  }

  function addEquipDrop(defId, quality, allowAutoSell) {
    const def = window.IC.Equipment.get(defId);
    if (!def) return null;
    if (!data.seenEquip.includes(defId)) data.seenEquip.push(defId);
    if (quality === 4) data.stats.kiwamiFound++;

    if (allowAutoSell && shouldAutoSell(defId, quality)) {
      const val = getEquipSellValue({ defId, quality });
      data.cur.gold += val.gold;
      data.cur.iron += val.iron;
      data.stats.equipSold++;
      data.stats.goldEarned += val.gold;
      return { autoSold: true, defId, quality, gold: val.gold, iron: val.iron };
    }
    if (data.bag.length >= window.IC.Const.MAX_EQUIP_BAG) {
      // 所持枠満杯時は自動で換金して消失を防ぐ
      const val = getEquipSellValue({ defId, quality });
      data.cur.gold += val.gold;
      data.cur.iron += val.iron;
      data.stats.equipSold++;
      data.stats.goldEarned += val.gold;
      return { autoSold: true, bagFull: true, defId, quality, gold: val.gold, iron: val.iron };
    }
    const inst = { uid: data.nextUid++, defId, quality, locked: quality === 4, fav: false };
    data.bag.push(inst);
    return { autoSold: false, item: inst, defId, quality };
  }

  function getSellableItems(criteria) {
    const presetUids = getPresetProtectedUids();
    const maxQ = criteria.maxQuality ?? 1;
    const slot = criteria.slot || 'all';
    const setId = criteria.setId || 'all';
    const onlyDup = Boolean(criteria.onlyDup);
    const keepUnique = criteria.keepUnique !== false;

    // 重複判定：同defIdの最高品質カウント
    const bestByDef = new Map();
    data.bag.forEach((it) => {
      const prev = bestByDef.get(it.defId) ?? -1;
      if (it.quality > prev) bestByDef.set(it.defId, it.quality);
    });

    const out = [];
    for (let i = 0; i < data.bag.length; i++) {
      const it = data.bag[i];
      if (it.locked || it.fav) continue;
      if (getEquipOwner(it.uid)) continue;
      if (presetUids.has(it.uid)) continue;
      if (it.quality > maxQ) continue;
      const def = window.IC.Equipment.get(it.defId);
      if (!def) continue;
      if (keepUnique && def.isUnique) continue;
      if (slot !== 'all' && def.slot !== slot) continue;
      if (setId !== 'all') {
        if (setId === 'unique' && !def.isUnique) continue;
        if (setId !== 'unique' && def.setId !== setId) continue;
      }
      if (onlyDup && it.quality >= (bestByDef.get(it.defId) ?? -1)) continue;
      out.push(it);
    }
    return out;
  }

  function sellItemsByUids(uids) {
    const uidSet = new Set(uids);
    const presetUids = getPresetProtectedUids();
    let totalGold = 0, totalIron = 0, count = 0;
    const kept = [];
    for (let i = 0; i < data.bag.length; i++) {
      const it = data.bag[i];
      if (uidSet.has(it.uid) && !it.locked && !it.fav && !getEquipOwner(it.uid) && !presetUids.has(it.uid)) {
        const v = getEquipSellValue(it);
        totalGold += v.gold;
        totalIron += v.iron;
        count++;
      } else {
        kept.push(it);
      }
    }
    data.bag = kept;
    data.cur.gold += totalGold;
    data.cur.iron += totalIron;
    data.stats.equipSold += count;
    data.stats.goldEarned += totalGold;
    if (count > 0) scheduleSave();
    return { count, gold: totalGold, iron: totalIron };
  }

  function unlockChar(charId) {
    if (!window.IC.Characters.MAP.has(charId)) return false;
    if (data.ownedChars.includes(charId)) return false;
    data.ownedChars.push(charId);
    ensureAssignRow(charId);
    scheduleSave();
    return true;
  }

  // --- プリセット操作（5人8枠 / 9人6枠） ---
  function savePreset(isNine, idx, customName) {
    const list = isNine ? data.presets9 : data.presets5;
    if (idx < 0 || idx >= list.length) return false;
    const p = isNine ? data.party9 : data.party5;
    const em = {};
    p.cells.forEach((cid) => {
      if (!cid) return;
      const r = data.equipAssign[cid] || { weapon: null, armor: null, acc: null };
      em[cid] = { weapon: r.weapon || null, armor: r.armor || null, acc: r.acc || null };
    });
    const clean = window.IC.Security.cleanText(customName || list[idx].name, 14);
    list[idx] = {
      name: clean || ((isNine ? '総力編成 ' : '編成 ') + (idx + 1)),
      saved: true,
      formId: p.formId,
      cells: p.cells.slice(),
      equipMap: em
    };
    scheduleSave();
    return true;
  }

  function loadPreset(isNine, idx) {
    const list = isNine ? data.presets9 : data.presets5;
    const pr = list[idx];
    if (!pr || !pr.saved) return { ok: false };
    const target = isNine ? data.party9 : data.party5;
    target.formId = pr.formId;
    target.cells = pr.cells.slice();
    // 装備自動付替（他キャラが着けていてもスワップ回収）
    let swapped = 0;
    const ks = Object.keys(pr.equipMap || {});
    for (let i = 0; i < ks.length; i++) {
      const cid = ks[i];
      const want = pr.equipMap[cid];
      if (!want) continue;
      ['weapon', 'armor', 'acc'].forEach((sl) => {
        const uid = want[sl];
        if (uid && getEquipByUid(uid)) {
          const curOwner = getEquipOwner(uid);
          if (curOwner && curOwner !== cid) {
            data.equipAssign[curOwner][sl] = null;
            swapped++;
          }
          ensureAssignRow(cid)[sl] = uid;
        }
      });
    }
    scheduleSave();
    return { ok: true, swapped };
  }

  function renamePreset(isNine, idx, newName) {
    const list = isNine ? data.presets9 : data.presets5;
    if (!list[idx]) return false;
    const clean = window.IC.Security.cleanText(newName, 14);
    if (!clean) return false;
    list[idx].name = clean;
    scheduleSave();
    return true;
  }

  function copyPreset(isNine, fromIdx, toIdx) {
    const list = isNine ? data.presets9 : data.presets5;
    if (!list[fromIdx] || !list[fromIdx].saved || !list[toIdx] || fromIdx === toIdx) return false;
    const src = list[fromIdx];
    list[toIdx] = {
      name: (src.name + '複').slice(0, 14),
      saved: true,
      formId: src.formId,
      cells: src.cells.slice(),
      equipMap: cloneEquipMap(src.equipMap)
    };
    scheduleSave();
    return true;
  }

  // --- 編成シナジー計算 ---
  function calcSynergies(charIds) {
    const Ch = window.IC.Characters;
    const C = window.IC.Const;
    const elCnt = new Map(), rcCnt = new Map(), clCnt = new Map();
    charIds.forEach((cid) => {
      const c = Ch.get(cid);
      if (!c) return;
      elCnt.set(c.elem, (elCnt.get(c.elem) || 0) + 1);
      rcCnt.set(c.race, (rcCnt.get(c.race) || 0) + 1);
      clCnt.set(c.cls, (clCnt.get(c.cls) || 0) + 1);
    });

    const active = [];
    const bonus = { hpPct: 0, atkPct: 0, matkPct: 0, defPct: 0, mdefPct: 0, spdPct: 0, crit: 0, healPct: 0, ccAcc: 0, dr: 0 };

    // 混成ボーナス（世界観混在を活かす！）
    if (elCnt.size >= 5) {
      const val = elCnt.size >= 6 ? 0.14 : 0.10;
      bonus.atkPct += val; bonus.matkPct += val; bonus.hpPct += val;
      active.push({ label: '多属性共鳴(' + elCnt.size + ')', desc: 'HP/物攻/魔攻+' + Math.round(val * 100) + '%' });
    }
    if (rcCnt.size >= 5) {
      const val = rcCnt.size >= 7 ? 0.14 : 0.09;
      bonus.defPct += val; bonus.mdefPct += val; bonus.spdPct += 0.06;
      active.push({ label: '異界連合(' + rcCnt.size + '種)', desc: '物防/魔防+' + Math.round(val * 100) + '% 速+6%' });
    }

    elCnt.forEach((cnt, eid) => {
      if (cnt < 2) return;
      const en = C.ELEM_MAP.get(eid).name;
      const step = cnt >= 5 ? 3 : cnt >= 3 ? 2 : 1;
      const pct = step === 3 ? 0.18 : step === 2 ? 0.11 : 0.06;
      if (eid === 'fire')  { bonus.atkPct += pct; active.push({ label: en + '共鳴×' + cnt, desc: '物攻+' + Math.round(pct * 100) + '%' }); }
      if (eid === 'water') { bonus.mdefPct += pct; bonus.healPct += pct * 0.8; active.push({ label: en + '共鳴×' + cnt, desc: '魔防+' + Math.round(pct * 100) + '% 癒+' + Math.round(pct * 80) + '%' }); }
      if (eid === 'wind')  { bonus.spdPct += pct * 0.7; bonus.crit += step * 3; active.push({ label: en + '共鳴×' + cnt, desc: '速+' + Math.round(pct * 70) + '% 会+' + (step * 3) + '%' }); }
      if (eid === 'light') { bonus.hpPct += pct; bonus.dr += step * 0.03; active.push({ label: en + '共鳴×' + cnt, desc: 'HP+' + Math.round(pct * 100) + '% 被-' + (step * 3) + '%' }); }
      if (eid === 'dark')  { bonus.matkPct += pct; bonus.ccAcc += step * 6; active.push({ label: en + '共鳴×' + cnt, desc: '魔攻+' + Math.round(pct * 100) + '% CC+' + (step * 6) + '%' }); }
      if (eid === 'null')  { bonus.defPct += pct; bonus.atkPct += pct * 0.5; active.push({ label: en + '共鳴×' + cnt, desc: '物防+' + Math.round(pct * 100) + '% 物攻+' + Math.round(pct * 50) + '%' }); }
    });

    rcCnt.forEach((cnt, rid) => {
      if (cnt < 2) return;
      const rn = C.RACE_MAP.get(rid).name;
      const p = cnt >= 4 ? 0.14 : cnt >= 3 ? 0.09 : 0.05;
      bonus.hpPct += p;
      active.push({ label: rn + 'の絆×' + cnt, desc: 'HP+' + Math.round(p * 100) + '%' });
    });

    clCnt.forEach((cnt, cid) => {
      if (cnt < 2) return;
      const cn = C.CLASS_MAP.get(cid).name;
      const p = cnt >= 3 ? 0.10 : 0.05;
      if (cid === 'knight')   { bonus.defPct += p; active.push({ label: cn + '陣×' + cnt, desc: '物防+' + Math.round(p * 100) + '%' }); }
      if (cid === 'warrior')  { bonus.atkPct += p; active.push({ label: cn + '陣×' + cnt, desc: '物攻+' + Math.round(p * 100) + '%' }); }
      if (cid === 'assassin') { bonus.crit += cnt >= 3 ? 10 : 5; active.push({ label: cn + '陣×' + cnt, desc: '会心+' + (cnt >= 3 ? 10 : 5) + '%' }); }
      if (cid === 'archer')   { bonus.spdPct += p * 0.8; active.push({ label: cn + '陣×' + cnt, desc: '速度+' + Math.round(p * 80) + '%' }); }
      if (cid === 'mech')     { bonus.defPct += p * 0.6; bonus.atkPct += p * 0.6; active.push({ label: cn + '陣×' + cnt, desc: '攻防+' + Math.round(p * 60) + '%' }); }
      if (cid === 'wizard')   { bonus.matkPct += p; active.push({ label: cn + '陣×' + cnt, desc: '魔攻+' + Math.round(p * 100) + '%' }); }
      if (cid === 'priest')   { bonus.healPct += p * 1.4; active.push({ label: cn + '陣×' + cnt, desc: '回復+' + Math.round(p * 140) + '%' }); }
    });

    return { active, bonus };
  }

  // キャラの実効能力値計算（装備＋品質＋セット効果＋遺物＋任意で陣形マス＋シナジー＋仮装備比較）
  function computeCharBuild(charId, opts) {
    opts = opts || {};
    const ch = window.IC.Characters.get(charId);
    const Eq = window.IC.Equipment;
    if (!ch) return null;

    const assign = Object.assign({ weapon: null, armor: null, acc: null }, data.equipAssign[charId] || {});
    if (opts.overrideSlot && 'overrideItem' in opts) {
      assign[opts.overrideSlot] = opts.overrideItem ? opts.overrideItem.uid : null;
    }

    const base = ch.stats;
    let flatHp = base.hp, flatAtk = base.atk, flatMatk = base.matk;
    let flatDef = base.def, flatMdef = base.mdef, flatSpd = base.spd, crit = base.crit;

    const setCounts = new Map();
    const eqPassives = [];
    const equipAffinities = new Set();
    const worn = { weapon: null, armor: null, acc: null };

    ['weapon', 'armor', 'acc'].forEach((sl) => {
      let inst = null;
      if (opts.overrideSlot === sl && 'overrideItem' in opts) {
        inst = opts.overrideItem;
      } else if (assign[sl]) {
        inst = getEquipByUid(assign[sl]);
      }
      if (!inst) return;
      const def = Eq.get(inst.defId);
      if (!def) return;
      worn[sl] = { inst, def };
      const st = Eq.calcStats(def, inst.quality);
      flatHp += st.hp || 0;
      flatAtk += st.atk || 0;
      flatMatk += st.matk || 0;
      flatDef += st.def || 0;
      flatMdef += st.mdef || 0;
      flatSpd += st.spd || 0;
      crit += st.crit || 0;
      if (def.setId) setCounts.set(def.setId, (setCounts.get(def.setId) || 0) + 1);
      if (def.passive) eqPassives.push(def.passive);
      if (def.affinity) equipAffinities.add(def.affinity);
    });

    const pct = {
      hpPct: 0, atkPct: 0, matkPct: 0, defPct: 0, mdefPct: 0, spdPct: 0,
      healPct: 0, ccAcc: 0, ccRes: ch.elem === 'null' ? 10 : 0, dr: 0,
      evade: ch.ability.type === 'evade_cd' ? ch.ability.val : 0,
      pierce: ch.ability.type === 'innate_pierce' ? ch.ability.val : 0,
      critDmg: ch.ability.type === 'crit_dmg' ? ch.ability.val : 0,
      lifesteal: ch.ability.type === 'lifesteal' ? ch.ability.val : 0,
      breakDmg: ch.ability.type === 'break_bonus' ? ch.ability.val : 0,
      aoeDmg: ch.ability.type === 'aoe_boost' ? ch.ability.val : 0,
      vsCcDmg: ch.ability.type === 'vs_any_cc' ? ch.ability.val : 0,
      s1Dmg: 0, allDmg: 0, earlyDmg: 0, hotElemDmg: 0,
      firstTurnDr: 0, firstTurnDmg: 0, regenPct: 0,
      startShieldDef: 0, startShieldHp: 0, healShield: 0,
      every3tCd: 0, breakAdd: 0, counterChance: 0, counterMult: 0
    };

    const addEff = (e) => {
      if (!e) return;
      if (e.crit) crit += e.crit;
      Object.keys(e).forEach((k) => {
        if (k === 'crit') return;
        if (k in pct) pct[k] += e[k];
      });
    };

    // セット効果（2点 / 3点）
    const activeSets = [];
    setCounts.forEach((cnt, sid) => {
      const s = Eq.getSet(sid);
      if (!s || cnt < 2) return;
      addEff(s.b2);
      activeSets.push({ set: s, count: cnt, tier: cnt >= 3 ? 3 : 2 });
      if (cnt >= 3) addEff(s.b3);
    });

    // 固有単体名品パッシブ
    eqPassives.forEach((pv) => {
      if (pv.type === 'allStats') {
        pct.hpPct += pv.val; pct.atkPct += pv.val; pct.matkPct += pv.val;
        pct.defPct += pv.val; pct.mdefPct += pv.val; pct.spdPct += pv.val;
      } else if (pv.type in pct) {
        pct[pv.type] += pv.val;
      }
    });

    // 遺物（恒久加護）
    data.ownedRelics.forEach((rid) => {
      const r = Eq.RELIC_MAP.get(rid);
      if (r) addEff(r.eff);
    });

    // 陣形ボーナス
    if (opts.formEff) addEff(opts.formEff);
    // シナジーボーナス
    if (opts.synBonus) addEff(opts.synBonus);

    const final = {
      hp: Math.round(flatHp * (1 + pct.hpPct)),
      atk: Math.round(flatAtk * (1 + pct.atkPct)),
      matk: Math.round(flatMatk * (1 + pct.matkPct)),
      def: Math.round(flatDef * (1 + pct.defPct)),
      mdef: Math.round(flatMdef * (1 + pct.mdefPct)),
      spd: Math.round(flatSpd * (1 + pct.spdPct)),
      crit: Math.min(95, Math.max(0, Math.round(crit)))
    };

    const power = Math.round(
      final.hp * 0.42 +
      Math.max(final.atk, final.matk) * 2.8 +
      Math.min(final.atk, final.matk) * 0.4 +
      (final.def + final.mdef) * 1.6 +
      final.spd * 2.2 +
      final.crit * 8 +
      activeSets.length * 90
    );

    const hasModeAffinity = opts.mode
      ? (ch.affinity === opts.mode || equipAffinities.has(opts.mode))
      : false;

    return { ch, worn, stats: final, mods: pct, activeSets, power, equipAffinities, hasModeAffinity };
  }

  function calcPartyPower(isNine, mode) {
    const p = isNine ? data.party9 : data.party5;
    const form = isNine ? window.IC.Stages.FORM9_MAP.get(p.formId) : window.IC.Stages.FORM5_MAP.get(p.formId);
    const ids = p.cells.filter(Boolean);
    const syn = calcSynergies(ids);
    const slotMap = new Map((form ? form.slots : []).map((s) => [s.cell, s.eff]));
    let total = 0;
    for (let i = 0; i < 9; i++) {
      if (!p.cells[i]) continue;
      const b = computeCharBuild(p.cells[i], { formEff: slotMap.get(i), synBonus: syn.bonus, mode });
      if (b) total += b.power;
    }
    return { total, count: ids.length, syn };
  }

  // --- 遠征報酬（オフライン補助・上限12時間・非放置・時計改ざん検証） ---
  function getExpeditionPreview() {
    const exp = data.expedition;
    const C = window.IC.Const;
    if (!exp.active || !exp.stageId || !exp.members.length) {
      return { active: false, elapsedMs: 0, ready: false, gold: 0, iron: 0, dropRolls: 0, anomaly: false };
    }
    const now = Date.now();
    const check = window.IC.Security.safeElapsedMs(now, exp.lastClaimAt, data.clock.maxSeenWall, C.EXPEDITION_CAP_MS);
    const st = window.IC.Stages.STORY_STAGE_MAP.get(exp.stageId);
    if (!st) return { active: false, elapsedMs: 0, ready: false, gold: 0, iron: 0, dropRolls: 0, anomaly: false };

    const mins = Math.floor(check.elapsed / 60000);
    const memMult = 0.6 + exp.members.length * 0.14; // 1人0.74x〜5人1.30x
    let relMult = 1;
    data.ownedRelics.forEach((rid) => {
      const r = window.IC.Equipment.RELIC_MAP.get(rid);
      if (r && r.eff.expedPct) relMult += r.eff.expedPct;
    });
    // 控えめな補助効率（周回より低く、放置ゲー化させない）
    const gold = Math.floor((st.gold * 0.045) * mins * memMult * relMult);
    const iron = Math.floor((st.iron * 0.032) * mins * memMult * relMult);
    const dropRolls = Math.min(8, Math.floor(mins / 75)); // 75分ごとに1抽選、最大8個(12h)
    return {
      active: true,
      stage: st,
      elapsedMs: check.elapsed,
      mins,
      ready: check.elapsed >= C.EXPEDITION_MIN_MS && !check.anomaly,
      capped: check.elapsed >= C.EXPEDITION_CAP_MS,
      gold,
      iron,
      dropRolls,
      anomaly: check.anomaly,
      anomalyReason: check.reason || null
    };
  }

  function startExpedition(stageId, members) {
    if (!data.clearedStory.includes(stageId)) return false;
    const clean = members.filter((id) => data.ownedChars.includes(id)).slice(0, 5);
    if (!clean.length) return false;
    const now = Date.now();
    if (now > data.clock.maxSeenWall) data.clock.maxSeenWall = now;
    data.expedition = { active: true, stageId, members: clean, startedAt: now, lastClaimAt: now };
    saveNow();
    return true;
  }

  function stopExpedition() {
    data.expedition.active = false;
    data.expedition.members = [];
    saveNow();
  }

  function claimExpedition() {
    const pv = getExpeditionPreview();
    if (!pv.active || !pv.ready) return { ok: false, pv };
    data.cur.gold += pv.gold;
    data.cur.iron += pv.iron;
    data.stats.goldEarned += pv.gold;

    const drops = [];
    let soldGold = 0, soldIron = 0, soldCount = 0, kiwami = 0;
    const pool = pv.stage.drops || ['eq_iron_w'];
    for (let i = 0; i < pv.dropRolls; i++) {
      const defId = pool[Math.floor(Math.random() * pool.length)];
      const q = window.IC.Const.rollQuality(pv.stage.tier);
      const res = addEquipDrop(defId, q, true);
      if (res) {
        if (q === 4) kiwami++;
        if (res.autoSold) { soldGold += res.gold; soldIron += res.iron; soldCount++; }
        else drops.push(res);
      }
    }
    const now = Date.now();
    if (now > data.clock.maxSeenWall) data.clock.maxSeenWall = now;
    data.expedition.lastClaimAt = now;
    saveNow();
    return { ok: true, gold: pv.gold, iron: pv.iron, drops, soldCount, soldGold, soldIron, kiwami, mins: pv.mins };
  }

  // --- 図鑑進捗＆総力戦合計 ---
  function getCodexCounts() {
    const cOwned = data.ownedChars.length;
    const cMax = window.IC.Characters.LIST.length;
    const eSeen = data.seenEnemies.length;
    const eMax = window.IC.Enemies.LIST.length;
    const qSeen = data.seenEquip.length;
    const qMax = window.IC.Equipment.LIST.length;
    return {
      cOwned, cMax, eSeen, eMax, qSeen, qMax,
      total: cOwned + eSeen + qSeen,
      max: cMax + eMax + qMax
    };
  }

  function getTotalAssaultSum() {
    return (data.totalBest.ta_1 || 0) + (data.totalBest.ta_2 || 0) + (data.totalBest.ta_3 || 0);
  }

  function hasClaimableBadges() {
    const exp = getExpeditionPreview();
    const cSum = getCodexCounts().total;
    const codexReady = window.IC.Stages.CODEX_REWARDS.some((m) => cSum >= m.count && !data.claimedCodexMs.includes(m.id));
    const tSum = getTotalAssaultSum();
    const totalReady = window.IC.Stages.TOTAL_MILESTONES.some((m) => tSum >= m.score && !data.claimedTotalMs.includes(m.id));
    return { expedReady: exp.ready, codexReady, totalReady };
  }

  return Object.freeze({
    init, get, saveNow, scheduleSave, resetNewGame, importRaw, restoreBackup,
    getEquipByUid, getEquipOwner, getPresetProtectedUids,
    equipItem, unequipSlot, autoEquipChar, toggleEquipLock, toggleEquipFav, toggleCharFav,
    getEquipSellValue, addEquipDrop, getSellableItems, sellItemsByUids,
    unlockChar, savePreset, loadPreset, renamePreset, copyPreset,
    calcSynergies, computeCharBuild, calcPartyPower,
    getExpeditionPreview, startExpedition, stopExpedition, claimExpedition,
    getCodexCounts, getTotalAssaultSum, hasClaimableBadges,
    PRESET_5_COUNT, PRESET_9_COUNT
  });
})();
