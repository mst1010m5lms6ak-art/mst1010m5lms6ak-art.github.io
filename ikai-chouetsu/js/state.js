/* ============================================================================
   state.js — Runtime Game State, Stat Derivation, Equipment, Sell & Exchange
   - Clean reactive listener pattern (no DOM full resets unless requested)
   - Strict save debounce + immediate save on critical state transitions
   - Zero stat boosts from Codex completion!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  let data = null;
  let saveTimer = 0;
  const listeners = new Set();

  // Ephemeral UI inspection/navigation state (never persisted)
  const ui = {
    tab: 'battle',          // 'battle' | 'party' | 'equip' | 'exchange' | 'codex' | 'other'
    subTab: {
      battle: 'stage',      // 'stage' | 'log'
      party: 'member',      // 'member' | 'synergy' | 'preset'
      equip: 'list',        // 'list' | 'autosell'
      exchange: 'medal',    // 'medal' | 'coin'
      codex: 'char',        // 'char' | 'enemy' | 'equip' | 'synergy' | 'status'
      other: 'help',        // 'help' | 'settings' | 'history'
    },
    activePartySlot: 0,
    selectedCharId: 'suzune',
    selectedEquipUid: null,
    selectedEquipCharId: 'suzune',
    selectedEquipSlot: 'weapon',
    codexSelectedId: 'suzune',
    preview: null,          // { kind: 'char'|'enemy'|'equip'|'synergy'|'status', id }
    filters: {
      party: { attr: 'all', race: 'all', cls: 'all', dmgKind: 'all', target3: 'all', bike: 'all' },
      equip: { cat: 'all', slot: 'all', setId: 'all', lock: 'all', eq: 'all' },
      codexChar: { attr: 'all', race: 'all', cls: 'all' },
      codexEnemy: { attr: 'all' },
      codexEquip: { cat: 'all', slot: 'all', setId: 'all' },
    },
    autoLoop: false,
    stopAfterWave: false,
    loopStats: { runs: 0, medals: 0, drops: 0, sold: 0, copper: 0, silver: 0, gold: 0 },
  };

  function init() {
    const loaded = IKAI.storage.loadRecord();
    data = loaded.data;
    IKAI.storage.saveRecord(data);
    return loaded.notice;
  }

  function get() { return data; }
  function subscribe(fn) { listeners.add(fn); return () => listeners.delete(fn); }
  function notify(reason) {
    listeners.forEach((fn) => { try { fn(reason); } catch (e) { console.error(e); } });
  }

  function scheduleSave(immediate) {
    if (immediate) {
      clearTimeout(saveTimer);
      saveTimer = 0;
      IKAI.storage.saveRecord(data);
      return;
    }
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      saveTimer = 0;
      IKAI.storage.saveRecord(data);
    }, 250);
  }

  function replaceAll(newRecord) {
    data = newRecord;
    scheduleSave(true);
    notify('full');
  }

  /* ---------- Progress & Unlock Helpers ---------- */
  function isStageCleared(areaId, stageNum) {
    return data.clearedStages.includes(`${areaId}-${stageNum}`);
  }

  function isAreaUnlocked(areaId) {
    if (areaId <= 1) return true;
    return isStageCleared(areaId - 1, 10);
  }

  function isStageUnlocked(areaId, stageNum) {
    if (areaId === 1 && stageNum === 1) return true;
    if (stageNum === 1) return isStageCleared(areaId - 1, 10);
    return isStageCleared(areaId, stageNum - 1);
  }

  function isAreaCleared(areaId) {
    return isStageCleared(areaId, 10);
  }

  function markStageCleared(areaId, stageNum, isAuto) {
    const key = `${areaId}-${stageNum}`;
    if (!data.clearedStages.includes(key)) data.clearedStages.push(key);
    data.stats.totalClears += 1;
    if (isAuto) data.stats.autoClears += 1;
    scheduleSave(false);
  }

  function recordCodex(kind, id) {
    const arr = data.codex[kind];
    if (arr && !arr.includes(id)) {
      arr.push(id);
      scheduleSave(false);
    }
  }

  /* ---------- Equipment & Set Calculation ---------- */
  function getEquippedUidSet() {
    const set = new Set();
    const keys = Object.keys(data.equipped);
    for (let i = 0; i < keys.length; i++) {
      const row = data.equipped[keys[i]];
      if (!row) continue;
      if (row.weapon) set.add(row.weapon);
      if (row.mainArmor) set.add(row.mainArmor);
      if (row.subArmor) set.add(row.subArmor);
      if (row.accessory) set.add(row.accessory);
    }
    return set;
  }

  function findEquipOwner(uid) {
    const keys = Object.keys(data.equipped);
    for (let i = 0; i < keys.length; i++) {
      const cid = keys[i];
      const row = data.equipped[cid];
      if (!row) continue;
      for (const sl of ['weapon', 'mainArmor', 'subArmor', 'accessory']) {
        if (row[sl] === uid) return { charId: cid, slot: sl };
      }
    }
    return null;
  }

  function getItemByUid(uid) {
    if (!uid) return null;
    for (let i = 0; i < data.inventory.length; i++) {
      if (data.inventory[i].uid === uid) return data.inventory[i];
    }
    return null;
  }

  function getCharSetBonuses(charId) {
    const row = data.equipped[charId];
    const counts = Object.create(null);
    if (row) {
      for (const sl of ['weapon', 'mainArmor', 'subArmor', 'accessory']) {
        const it = getItemByUid(row[sl]);
        if (!it) continue;
        const def = IKAI.EQUIP_MAP[it.defId];
        if (def) counts[def.setId] = (counts[def.setId] || 0) + 1;
      }
    }
    const active = [];
    const bonus = {
      hpPct: 0, atkPct: 0, matkPct: 0, defPct: 0, mdefPct: 0,
      spdFlat: 0, crit: 0, dmgPct: 0, healPct: 0, buildupPct: 0,
      statusResFlat: 0, defPen: 0, breakFlat: 0, bonusVsDebuffed: 0,
      bonusVsBroken: 0, startAdvance: 0, startBarrier: 0,
      selfRegenPct: 0, skill3Advance: 0, waveCtReduce: 0,
    };
    const addFields = (obj) => {
      const ks = Object.keys(obj);
      for (let i = 0; i < ks.length; i++) {
        const k = ks[i];
        if (k !== 'label' && typeof obj[k] === 'number') bonus[k] += obj[k];
      }
    };
    for (let i = 0; i < IKAI.SETS.length; i++) {
      const s = IKAI.SETS[i];
      const cnt = counts[s.id] || 0;
      if (cnt >= 2) { active.push({ set: s, pieces: 2, label: s.p2.label }); addFields(s.p2); }
      if (cnt >= 4) { active.push({ set: s, pieces: 4, label: s.p4.label }); addFields(s.p4); }
    }
    return { counts, active, bonus };
  }

  // Compute full combat-ready stats for a character (base + 4 equips + set bonuses + party synergies)
  function computeCharStats(charId, partyIds) {
    const def = IKAI.CHAR_MAP[charId];
    if (!def) return null;
    const flat = { hp: def.stats.hp, atk: def.stats.atk, matk: def.stats.matk, def: def.stats.def, mdef: def.stats.mdef, spd: def.stats.spd, crit: def.stats.crit };
    const row = data.equipped[charId];
    if (row) {
      for (const sl of ['weapon', 'mainArmor', 'subArmor', 'accessory']) {
        const it = getItemByUid(row[sl]);
        if (!it) continue;
        const eq = IKAI.EQUIP_MAP[it.defId];
        if (!eq) continue;
        const st = eq.stats;
        if (st.hp) flat.hp += st.hp;
        if (st.atk) flat.atk += st.atk;
        if (st.matk) flat.matk += st.matk;
        if (st.def) flat.def += st.def;
        if (st.mdef) flat.mdef += st.mdef;
        if (st.spd) flat.spd += st.spd;
        if (st.crit) flat.crit += st.crit;
      }
    }
    const sb = getCharSetBonuses(charId);
    const syn = IKAI.evaluateSynergies(partyIds || data.party);
    const b = sb.bonus;
    const y = syn.total;

    return {
      hp: Math.round(flat.hp * (1 + b.hpPct + y.hpPct)),
      atk: Math.round(flat.atk * (1 + b.atkPct + y.atkPct)),
      matk: Math.round(flat.matk * (1 + b.matkPct + y.matkPct)),
      def: Math.round(flat.def * (1 + b.defPct + y.defPct)),
      mdef: Math.round(flat.mdef * (1 + b.mdefPct + y.mdefPct)),
      spd: Math.max(40, Math.min(360, Math.round(flat.spd + b.spdFlat + y.spdFlat))),
      crit: Math.min(100, Math.round(flat.crit + b.crit + y.crit)),
      critDmg: 1.50 + y.critDmg,
      mods: {
        dmgPct: b.dmgPct + y.dmgPct,
        skillDmgPct: y.skillDmgPct,
        healPct: b.healPct + y.healPct,
        buildupPct: b.buildupPct + y.buildupPct,
        statusResFlat: b.statusResFlat + y.statusResFlat,
        defPen: b.defPen + y.defPen,
        breakFlat: b.breakFlat + y.breakFlat,
        bonusVsDebuffed: b.bonusVsDebuffed,
        bonusVsBroken: b.bonusVsBroken + y.bonusVsBroken,
        startAdvance: Math.min(0.6, b.startAdvance + y.startAdvance),
        startBarrier: b.startBarrier + y.startBarrier,
        selfRegenPct: b.selfRegenPct,
        skill3Advance: b.skill3Advance,
        waveHealPct: y.waveHealPct,
        waveCtReduce: b.waveCtReduce + y.waveCtReduce,
        breakFollowup: y.breakFollowup,
      },
      activeSets: sb.active,
      activeSynergies: syn.active,
    };
  }

  function addEquipOrAutoSell(defId, allowAutoSell) {
    const def = IKAI.EQUIP_MAP[defId];
    if (!def) return null;
    recordCodex('equips', defId);

    const rule = allowAutoSell && data.autoSell[def.setId] && data.autoSell[def.setId][def.slot];
    const isFull = data.inventory.length >= IKAI.CONST.MAX_INVENTORY;
    if (rule || isFull) {
      const coin = IKAI.rollSellCoins(def);
      data.currencies[coin.type] = Math.min(9999999, data.currencies[coin.type] + coin.amount);
      data.stats.totalSold += 1;
      scheduleSave(false);
      return { sold: true, reason: rule ? 'auto' : 'full', def, coin };
    }
    const uid = `e${data.nextUid++}`;
    const item = { uid, defId, locked: false };
    data.inventory.push(item);
    scheduleSave(false);
    return { sold: false, item, def };
  }

  function equipItem(charId, uid) {
    if (!IKAI.CHAR_MAP[charId]) return false;
    const item = getItemByUid(uid);
    if (!item) return false;
    const def = IKAI.EQUIP_MAP[item.defId];
    if (!def) return false;
    const prevOwner = findEquipOwner(uid);
    if (prevOwner) data.equipped[prevOwner.charId][prevOwner.slot] = null;
    data.equipped[charId][def.slot] = uid;
    scheduleSave(true);
    notify('equip');
    return true;
  }

  function unequipSlot(charId, slot) {
    if (!data.equipped[charId]) return false;
    data.equipped[charId][slot] = null;
    scheduleSave(true);
    notify('equip');
    return true;
  }

  // One-tap batch equip all available items of a series onto charId (never steals from other equipped chars)
  function equipSetBatch(charId, setId) {
    if (!IKAI.CHAR_MAP[charId] || !IKAI.SET_MAP[setId]) return { count: 0, total: 0 };
    const eqSet = getEquippedUidSet();
    const row = data.equipped[charId];
    const slots = ['weapon', 'mainArmor', 'subArmor', 'accessory'];
    let changed = 0;
    let totalNow = 0;
    for (let i = 0; i < slots.length; i++) {
      const sl = slots[i];
      const curItem = getItemByUid(row[sl]);
      const curDef = curItem ? IKAI.EQUIP_MAP[curItem.defId] : null;
      if (curDef && curDef.setId === setId) { totalNow++; continue; }
      const free = data.inventory.find((it) => {
        if (eqSet.has(it.uid)) return false;
        const d = IKAI.EQUIP_MAP[it.defId];
        return d && d.setId === setId && d.slot === sl;
      });
      if (free) {
        if (row[sl]) eqSet.delete(row[sl]);
        row[sl] = free.uid;
        eqSet.add(free.uid);
        changed++;
        totalNow++;
      }
    }
    if (changed > 0) {
      scheduleSave(true);
      notify('equip');
    }
    return { count: changed, total: totalNow };
  }

  // Batch coin conversion helper (converts maximum possible or specified times)
  function convertCoinBulk(fromType, toType, cost, maxTimes) {
    const avail = Math.floor((data.currencies[fromType] || 0) / cost);
    const times = maxTimes ? Math.min(avail, maxTimes) : avail;
    if (times <= 0) {
      return { ok: false, msg: `${IKAI.CONST.CURRENCIES[fromType].name}が不足しています。` };
    }
    data.currencies[fromType] -= times * cost;
    data.currencies[toType] = Math.min(9999999, data.currencies[toType] + times);
    scheduleSave(true);
    notify('exchange');
    return { ok: true, times, msg: `${IKAI.CONST.CURRENCIES[toType].name} ×${times} に両替しました。` };
  }

  function toggleLock(uid) {
    const item = getItemByUid(uid);
    if (!item) return false;
    item.locked = !item.locked;
    scheduleSave(false);
    notify('equip');
    return item.locked;
  }

  function sellItems(uids) {
    const eqSet = getEquippedUidSet();
    const target = new Set(uids);
    const coins = { copper: 0, silver: 0, gold: 0 };
    let count = 0;
    const kept = [];
    for (let i = 0; i < data.inventory.length; i++) {
      const it = data.inventory[i];
      if (target.has(it.uid) && !it.locked && !eqSet.has(it.uid)) {
        const def = IKAI.EQUIP_MAP[it.defId];
        const rolled = IKAI.rollSellCoins(def);
        coins[rolled.type] += rolled.amount;
        count += 1;
      } else {
        kept.push(it);
      }
    }
    if (count === 0) return { count: 0, coins };
    data.inventory = kept;
    data.currencies.copper = Math.min(9999999, data.currencies.copper + coins.copper);
    data.currencies.silver = Math.min(9999999, data.currencies.silver + coins.silver);
    data.currencies.gold   = Math.min(9999999, data.currencies.gold + coins.gold);
    data.stats.totalSold += count;
    if (ui.selectedEquipUid && !getItemByUid(ui.selectedEquipUid)) ui.selectedEquipUid = null;
    scheduleSave(true);
    notify('equip');
    return { count, coins };
  }

  /* ---------- Party & Preset Actions ---------- */
  function setPartySlot(slotIdx, charId) {
    if (slotIdx < 0 || slotIdx > 3) return false;
    if (charId === null) {
      const aliveCount = data.party.filter(Boolean).length;
      if (aliveCount <= 1 && data.party[slotIdx] !== null) return false;
      data.party[slotIdx] = null;
      scheduleSave(true);
      notify('party');
      return true;
    }
    if (!data.ownedChars.includes(charId)) return false;
    const existIdx = data.party.indexOf(charId);
    if (existIdx !== -1 && existIdx !== slotIdx) {
      // Swap smoothly!
      const tmp = data.party[slotIdx];
      data.party[slotIdx] = charId;
      data.party[existIdx] = tmp;
    } else {
      data.party[slotIdx] = charId;
    }
    scheduleSave(true);
    notify('party');
    return true;
  }

  function savePreset(idx, customName) {
    if (idx < 0 || idx >= IKAI.CONST.MAX_PRESETS) return false;
    const prevName = data.presets[idx] ? data.presets[idx].name : `編成${idx + 1}`;
    const name = IKAI.sec.sanitizeLabel(customName !== undefined ? customName : prevName, 12, `編成${idx + 1}`);
    const eqSnap = Object.create(null);
    for (let i = 0; i < 4; i++) {
      const cid = data.party[i];
      if (!cid) continue;
      eqSnap[cid] = { ...data.equipped[cid] };
    }
    data.presets[idx] = { name, party: data.party.slice(), equipped: eqSnap };
    scheduleSave(true);
    notify('preset');
    return true;
  }

  function loadPreset(idx) {
    const pr = data.presets[idx];
    if (!pr) return false;
    const valid = pr.party.map((cid) => (cid && data.ownedChars.includes(cid) ? cid : null));
    if (valid.filter(Boolean).length === 0) return false;
    data.party = valid;
    const usedUids = new Set();
    // Clear conflicting owners of preset items first, then equip if still in inventory
    for (let i = 0; i < 4; i++) {
      const cid = valid[i];
      if (!cid || !pr.equipped || !IKAI.sec.hasOwn(pr.equipped, cid)) continue;
      const snap = pr.equipped[cid];
      for (const sl of ['weapon', 'mainArmor', 'subArmor', 'accessory']) {
        const uid = snap[sl];
        if (uid && getItemByUid(uid) && !usedUids.has(uid)) {
          const own = findEquipOwner(uid);
          if (own) data.equipped[own.charId][own.slot] = null;
          data.equipped[cid][sl] = uid;
          usedUids.add(uid);
        } else {
          data.equipped[cid][sl] = null;
        }
      }
    }
    scheduleSave(true);
    notify('party');
    return true;
  }

  function renamePreset(idx, newName) {
    if (!data.presets[idx]) return false;
    data.presets[idx].name = IKAI.sec.sanitizeLabel(newName, 12, `編成${idx + 1}`);
    scheduleSave(true);
    notify('preset');
    return true;
  }

  /* ---------- Exchange Actions (ZERO Gacha — 100% deterministic!) ---------- */
  function buyBikeChar(charId) {
    const def = IKAI.CHAR_MAP[charId];
    if (!def || !def.isBike) return { ok: false, msg: '対象が見つかりません。' };
    if (data.ownedChars.includes(charId)) return { ok: false, msg: 'すでに加入済みです。' };
    if (data.currencies.medal < def.medalCost) return { ok: false, msg: '異界メダルが不足しています。' };
    data.currencies.medal -= def.medalCost;
    data.ownedChars.push(charId);
    recordCodex('chars', charId);
    scheduleSave(true);
    notify('exchange');
    return { ok: true, msg: `${def.name} が仲間に加わりました。` };
  }

  function buyMedalEquip(defId) {
    const def = IKAI.EQUIP_MAP[defId];
    if (!def) return { ok: false, msg: '対象が見つかりません。' };
    const set = IKAI.SET_MAP[def.setId];
    if (!set || set.source !== 'medal') return { ok: false, msg: '交換対象外です。' };
    if (data.inventory.length >= IKAI.CONST.MAX_INVENTORY) return { ok: false, msg: '装備の所持枠がいっぱいです。' };
    if (data.currencies.medal < set.medalCost) return { ok: false, msg: '異界メダルが不足しています。' };
    data.currencies.medal -= set.medalCost;
    addEquipOrAutoSell(defId, false);
    scheduleSave(true);
    notify('exchange');
    return { ok: true, msg: `${def.name} を交換しました。` };
  }

  function buyCoinEquip(defId) {
    const def = IKAI.EQUIP_MAP[defId];
    if (!def) return { ok: false, msg: '対象が見つかりません。' };
    const set = IKAI.SET_MAP[def.setId];
    if (!set || set.source !== 'area') return { ok: false, msg: '交換対象外です。' };
    if (!isAreaUnlocked(set.areaId)) return { ok: false, msg: `エリア${set.areaId}の解放後に交換できます。` };
    if (data.inventory.length >= IKAI.CONST.MAX_INVENTORY) return { ok: false, msg: '装備の所持枠がいっぱいです。' };
    if (data.currencies[set.coinType] < set.coinCost) {
      return { ok: false, msg: `${IKAI.CONST.CURRENCIES[set.coinType].name}が不足しています。` };
    }
    data.currencies[set.coinType] -= set.coinCost;
    addEquipOrAutoSell(defId, false);
    scheduleSave(true);
    notify('exchange');
    return { ok: true, msg: `${def.name} を交換しました。` };
  }

  function convertCoin(fromType, toType, cost) {
    if (data.currencies[fromType] < cost) {
      return { ok: false, msg: `${IKAI.CONST.CURRENCIES[fromType].name}が不足しています。` };
    }
    data.currencies[fromType] -= cost;
    data.currencies[toType] = Math.min(9999999, data.currencies[toType] + 1);
    scheduleSave(true);
    notify('exchange');
    return { ok: true, msg: `${IKAI.CONST.CURRENCIES[toType].name} ×1 に両替しました。` };
  }

  function addHistory(entry) {
    data.history.unshift(entry);
    if (data.history.length > 20) data.history.length = 20;
    scheduleSave(false);
  }

  IKAI.state = {
    ui,
    init,
    get,
    subscribe,
    notify,
    scheduleSave,
    replaceAll,
    isStageCleared,
    isAreaUnlocked,
    isStageUnlocked,
    isAreaCleared,
    markStageCleared,
    recordCodex,
    getEquippedUidSet,
    findEquipOwner,
    getItemByUid,
    getCharSetBonuses,
    computeCharStats,
    addEquipOrAutoSell,
    equipItem,
    unequipSlot,
    equipSetBatch,
    toggleLock,
    sellItems,
    setPartySlot,
    savePreset,
    loadPreset,
    renamePreset,
    buyBikeChar,
    buyMedalEquip,
    buyCoinEquip,
    convertCoin,
    convertCoinBulk,
    addHistory,
  };
})();
