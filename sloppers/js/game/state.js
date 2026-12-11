(function (G) {
  'use strict';

  const C = G.CONST;
  let state = null;
  let saveTimer = 0;

  const THEME_COLORS = {
    academy: '#0c1322', cyber: '#070d18', frost: '#091626', dock: '#0c1118',
    orbital: '#060b16', temple: '#16141e', arena: '#16100c', raid: '#12090e'
  };

  function makeCharEntry(id) {
    return {
      id: id,
      lv: 1,
      exp: 0,
      awaken: 0,
      grow: { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 },
      gear: { weapon: null, main_armor: null, sub_armor: null, accessory: null }
    };
  }

  function makeGearItem(uid, tplId, rarity) {
    return {
      uid: uid,
      tplId: tplId,
      rarity: C.RARITY_MAP[rarity] ? rarity : 'R',
      lv: 0,
      locked: false,
      options: [null, null, null, null] // 4 Option slots prepared cleanly (unimplemented)
    };
  }

  function createFreshState() {
    const owned = Object.create(null);
    const discoveredChars = Object.create(null);
    for (let i = 0; i < G.CHARACTERS.length; i++) {
      const ch = G.CHARACTERS[i];
      if (ch.starter) {
        owned[ch.id] = makeCharEntry(ch.id);
        discoveredChars[ch.id] = true;
      }
    }

    const gearBag = [
      makeGearItem('g_1', 'eq_a1_weapon', 'SR'),
      makeGearItem('g_2', 'eq_a1_main',   'R'),
      makeGearItem('g_3', 'eq_a1_sub',    'R'),
      makeGearItem('g_4', 'eq_a1_acc',    'SR')
    ];
    owned.rev.gear.weapon = 'g_1';
    owned.aegis7.gear.main_armor = 'g_2';
    owned.aegis7.gear.sub_armor = 'g_3';
    owned.lumina.gear.accessory = 'g_4';

    const discoveredGear = Object.create(null);
    discoveredGear.eq_a1_weapon = true;
    discoveredGear.eq_a1_main = true;
    discoveredGear.eq_a1_sub = true;
    discoveredGear.eq_a1_acc = true;

    return {
      gold: 2400,
      gems: 1500,
      mats: 36,
      shards: 12,
      eventTokens: { ev_magitech: 0, ev_cyberrun: 0, ev_starlight: 0 },
      nextGearUid: 5,
      ownedChars: owned,
      party4: ['rev', 'aegis7', 'zephyra', 'sera'],
      party8: ['rev', 'aegis7', 'zephyra', 'lumina', 'fen', 'sera'],
      gearBag: gearBag,
      progress: {
        mainCleared: 0,       // 0..60 (Area 1 clear = 10, Area 2 = 20, Area 3 = 30, Area 4 = 40)
        arenaRank: 11,        // 11 = unranked, clears down to 1
        raidCleared: { fire: 0, water: 0, wind: 0, light: 0, dark: 0, neutral: 0 },
        eventCleared: { ev_magitech: 0, ev_cyberrun: 0, ev_starlight: 0 },
        wbCleared: { wb_physical: false, wb_magical: false, wb_aoe: false }
      },
      codex: {
        chars: discoveredChars,
        enemies: Object.create(null),
        gear: discoveredGear
      },
      sortiePrefs: {
        autoRepeat: false,
        autoSell: false,
        autoSellMaxRarity: 'R',
        autoSellOnlyNormal: true,
        activeEventId: 'ev_magitech',
        selectedArea: 1,
        selectedStage: 1
      },
      settings: {
        bgmVol: 45,
        seVol: 65,
        vfxOn: true
      },
      activeTheme: 'academy'
    };
  }

  function hydrateState(raw) {
    const fresh = createFreshState();
    if (!raw || typeof raw !== 'object') return fresh;
    const S = G.Security;

    fresh.gold = S.clampInt(raw.gold, 0, 99999999, fresh.gold);
    fresh.gems = S.clampInt(raw.gems, 0, 9999999, fresh.gems);
    fresh.mats = S.clampInt(raw.mats, 0, 999999, fresh.mats);
    fresh.shards = S.clampInt(raw.shards, 0, 999999, fresh.shards);
    fresh.nextGearUid = S.clampInt(raw.nextGearUid, 1, 99999999, 100);

    if (raw.eventTokens && typeof raw.eventTokens === 'object') {
      ['ev_magitech', 'ev_cyberrun', 'ev_starlight'].forEach(function (k) {
        fresh.eventTokens[k] = S.clampInt(raw.eventTokens[k], 0, 999999, 0);
      });
    }

    // Owned chars
    if (raw.ownedChars && typeof raw.ownedChars === 'object') {
      const nextOwned = Object.create(null);
      const ids = Object.keys(raw.ownedChars);
      for (let i = 0; i < ids.length; i++) {
        const id = ids[i];
        if (!G.CHAR_MAP[id]) continue;
        const src = raw.ownedChars[id];
        const entry = makeCharEntry(id);
        entry.lv = S.clampInt(src.lv, 1, C.MAX_LV, 1);
        entry.exp = S.clampInt(src.exp, 0, 99999999, 0);
        entry.awaken = S.clampInt(src.awaken, 0, C.MAX_AWAKEN, 0);
        if (src.grow && typeof src.grow === 'object') {
          ['hp', 'atk', 'mag', 'def', 'mdef', 'spd'].forEach(function (k) {
            entry.grow[k] = S.clampInt(src.grow[k], 0, 9999, 0);
          });
        }
        if (src.gear && typeof src.gear === 'object') {
          ['weapon', 'main_armor', 'sub_armor', 'accessory'].forEach(function (sl) {
            entry.gear[sl] = typeof src.gear[sl] === 'string' ? src.gear[sl] : null;
          });
        }
        nextOwned[id] = entry;
      }
      // Guarantee all 6 starters exist
      for (let i = 0; i < G.CHARACTERS.length; i++) {
        const ch = G.CHARACTERS[i];
        if (ch.starter && !nextOwned[ch.id]) nextOwned[ch.id] = makeCharEntry(ch.id);
      }
      fresh.ownedChars = nextOwned;
    }

    // Gear bag
    if (Array.isArray(raw.gearBag)) {
      const bag = [];
      const seenUid = Object.create(null);
      for (let i = 0; i < raw.gearBag.length && bag.length < 240; i++) {
        const g = raw.gearBag[i];
        if (!g || typeof g.uid !== 'string' || seenUid[g.uid]) continue;
        if (!G.GEAR_TEMPLATE_MAP[g.tplId]) continue;
        seenUid[g.uid] = true;
        const item = makeGearItem(g.uid, g.tplId, g.rarity);
        item.lv = S.clampInt(g.lv, 0, 15, 0);
        item.locked = !!g.locked;
        bag.push(item);
      }
      fresh.gearBag = bag;
      // Clean dangling gear refs on characters
      const cIds = Object.keys(fresh.ownedChars);
      for (let i = 0; i < cIds.length; i++) {
        const ge = fresh.ownedChars[cIds[i]].gear;
        ['weapon', 'main_armor', 'sub_armor', 'accessory'].forEach(function (sl) {
          if (ge[sl] && !seenUid[ge[sl]]) ge[sl] = null;
        });
      }
    }

    // Parties
    if (Array.isArray(raw.party4)) {
      const p4 = [];
      for (let i = 0; i < raw.party4.length && p4.length < 4; i++) {
        const id = raw.party4[i];
        if (fresh.ownedChars[id] && p4.indexOf(id) < 0) p4.push(id);
      }
      if (p4.length > 0) fresh.party4 = p4;
    }
    if (Array.isArray(raw.party8)) {
      const p8 = [];
      for (let i = 0; i < raw.party8.length && p8.length < 8; i++) {
        const id = raw.party8[i];
        if (fresh.ownedChars[id] && p8.indexOf(id) < 0) p8.push(id);
      }
      if (p8.length > 0) fresh.party8 = p8;
    }

    // Progress
    if (raw.progress && typeof raw.progress === 'object') {
      fresh.progress.mainCleared = S.clampInt(raw.progress.mainCleared, 0, 60, 0);
      fresh.progress.arenaRank = S.clampInt(raw.progress.arenaRank, 1, 11, 11);
      if (raw.progress.raidCleared) {
        C.ELEMENTS.forEach(function (el) {
          fresh.progress.raidCleared[el.id] = S.clampInt(raw.progress.raidCleared[el.id], 0, 10, 0);
        });
      }
      if (raw.progress.eventCleared) {
        ['ev_magitech', 'ev_cyberrun', 'ev_starlight'].forEach(function (k) {
          fresh.progress.eventCleared[k] = S.clampInt(raw.progress.eventCleared[k], 0, 5, 0);
        });
      }
      if (raw.progress.wbCleared) {
        ['wb_physical', 'wb_magical', 'wb_aoe'].forEach(function (k) {
          fresh.progress.wbCleared[k] = !!raw.progress.wbCleared[k];
        });
      }
    }

    // Codex
    if (raw.codex && typeof raw.codex === 'object') {
      if (raw.codex.chars) {
        Object.keys(raw.codex.chars).forEach(function (k) { if (G.CHAR_MAP[k]) fresh.codex.chars[k] = true; });
      }
      if (raw.codex.enemies) {
        Object.keys(raw.codex.enemies).forEach(function (k) { if (G.ENEMY_MAP[k]) fresh.codex.enemies[k] = true; });
      }
      if (raw.codex.gear) {
        Object.keys(raw.codex.gear).forEach(function (k) { if (G.GEAR_TEMPLATE_MAP[k]) fresh.codex.gear[k] = true; });
      }
    }
    Object.keys(fresh.ownedChars).forEach(function (k) { fresh.codex.chars[k] = true; });

    // Sortie prefs
    if (raw.sortiePrefs && typeof raw.sortiePrefs === 'object') {
      fresh.sortiePrefs.autoRepeat = !!raw.sortiePrefs.autoRepeat;
      fresh.sortiePrefs.autoSell = !!raw.sortiePrefs.autoSell;
      if (C.RARITY_MAP[raw.sortiePrefs.autoSellMaxRarity]) {
        fresh.sortiePrefs.autoSellMaxRarity = raw.sortiePrefs.autoSellMaxRarity;
      }
      fresh.sortiePrefs.autoSellOnlyNormal = raw.sortiePrefs.autoSellOnlyNormal !== false;
      if (raw.sortiePrefs.activeEventId) fresh.sortiePrefs.activeEventId = String(raw.sortiePrefs.activeEventId);
      fresh.sortiePrefs.selectedArea = S.clampInt(raw.sortiePrefs.selectedArea, 1, 6, 1);
      fresh.sortiePrefs.selectedStage = S.clampInt(raw.sortiePrefs.selectedStage, 1, 10, 1);
    }

    // Settings (battleSpeed deprecated and ignored for backward save compatibility)
    if (raw.settings && typeof raw.settings === 'object') {
      fresh.settings.bgmVol = S.clampInt(raw.settings.bgmVol, 0, 100, 45);
      fresh.settings.seVol = S.clampInt(raw.settings.seVol, 0, 100, 65);
      fresh.settings.vfxOn = raw.settings.vfxOn !== false;
    }

    if (C.WORLD_THEMES[raw.activeTheme]) fresh.activeTheme = raw.activeTheme;
    return fresh;
  }

  function scheduleSave() {
    if (!state) return;
    if (saveTimer) window.clearTimeout(saveTimer);
    saveTimer = window.setTimeout(function () {
      saveTimer = 0;
      G.Storage.save(state);
    }, 280);
  }

  function saveNow() {
    if (!state) return Promise.resolve(false);
    if (saveTimer) { window.clearTimeout(saveTimer); saveTimer = 0; }
    return G.Storage.save(state);
  }

  function setTheme(themeId) {
    const id = C.WORLD_THEMES[themeId] ? themeId : 'academy';
    if (state) state.activeTheme = id;
    document.documentElement.setAttribute('data-theme', id);
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme && THEME_COLORS[id]) metaTheme.setAttribute('content', THEME_COLORS[id]);
    if (G.Renderer) G.Renderer.setBgByTheme(id);
  }

  // ===========================================================================
  // STRICT FIXED SORTERS (Exact Master Prompt Rules!)
  // ===========================================================================
  function sortCharacters(list) {
    return list.slice().sort(function (a, b) {
      const ca = typeof a === 'string' ? G.CHAR_MAP[a] : a;
      const cb = typeof b === 'string' ? G.CHAR_MAP[b] : b;
      if (!ca || !cb) return 0;
      let d = C.RARITY_MAP[ca.rarity].order - C.RARITY_MAP[cb.rarity].order;
      if (d !== 0) return d;
      d = C.ELEMENT_MAP[ca.element].order - C.ELEMENT_MAP[cb.element].order;
      if (d !== 0) return d;
      d = C.RACE_MAP[ca.race].order - C.RACE_MAP[cb.race].order;
      if (d !== 0) return d;
      d = C.CLASS_MAP[ca.cls].order - C.CLASS_MAP[cb.cls].order;
      if (d !== 0) return d;
      return ca.id.localeCompare(cb.id);
    });
  }

  function sortEnemies(list) {
    return list.slice().sort(function (a, b) {
      let d = (a.isBoss ? 1 : 0) - (b.isBoss ? 1 : 0);
      if (d !== 0) return d;
      d = C.RARITY_MAP[a.rarity].order - C.RARITY_MAP[b.rarity].order;
      if (d !== 0) return d;
      d = C.ELEMENT_MAP[a.element].order - C.ELEMENT_MAP[b.element].order;
      if (d !== 0) return d;
      d = C.RACE_MAP[a.race].order - C.RACE_MAP[b.race].order;
      if (d !== 0) return d;
      d = C.CLASS_MAP[a.cls].order - C.CLASS_MAP[b.cls].order;
      if (d !== 0) return d;
      return a.id.localeCompare(b.id);
    });
  }

  function sortEquipment(list) {
    return list.slice().sort(function (a, b) {
      const ta = G.GEAR_TEMPLATE_MAP[a.tplId];
      const tb = G.GEAR_TEMPLATE_MAP[b.tplId];
      if (!ta || !tb) return 0;
      let d = C.GEAR_TIER_MAP[ta.tier].order - C.GEAR_TIER_MAP[tb.tier].order;
      if (d !== 0) return d;
      d = C.RARITY_MAP[a.rarity].order - C.RARITY_MAP[b.rarity].order;
      if (d !== 0) return d;
      d = C.GEAR_SLOT_MAP[ta.slot].order - C.GEAR_SLOT_MAP[tb.slot].order;
      if (d !== 0) return d;
      d = ta.dropAreaOrder - tb.dropAreaOrder;
      if (d !== 0) return d;
      return (b.lv || 0) - (a.lv || 0);
    });
  }

  // ===========================================================================
  // GAMEPLAY MUTATION HELPERS (Party/Equip locked during battle!)
  // ===========================================================================
  function isBattleLocked() {
    return !!(G.Battle && G.Battle.isRunning());
  }

  function getActiveParty(isWb) {
    return isWb ? state.party8.slice() : state.party4.slice();
  }

  function togglePartyMember(charId, isWb) {
    if (isBattleLocked() || !state.ownedChars[charId]) return false;
    const arr = isWb ? state.party8 : state.party4;
    const maxLen = isWb ? 8 : 4;
    const idx = arr.indexOf(charId);
    if (idx >= 0) {
      if (arr.length <= 1) return false; // Always keep at least 1 unit
      arr.splice(idx, 1);
    } else {
      if (arr.length >= maxLen) return false;
      arr.push(charId);
    }
    scheduleSave();
    return true;
  }

  function findGearByUid(uid) {
    for (let i = 0; i < state.gearBag.length; i++) {
      if (state.gearBag[i].uid === uid) return state.gearBag[i];
    }
    return null;
  }

  function getGearOwner(uid) {
    const ids = Object.keys(state.ownedChars);
    for (let i = 0; i < ids.length; i++) {
      const ge = state.ownedChars[ids[i]].gear;
      if (ge.weapon === uid || ge.main_armor === uid || ge.sub_armor === uid || ge.accessory === uid) {
        return ids[i];
      }
    }
    return null;
  }

  function equipGear(charId, gearUid) {
    if (isBattleLocked()) return false;
    const ch = state.ownedChars[charId];
    const item = findGearByUid(gearUid);
    if (!ch || !item) return false;
    const tpl = G.GEAR_TEMPLATE_MAP[item.tplId];
    if (!tpl) return false;

    const prevOwner = getGearOwner(gearUid);
    if (prevOwner && prevOwner !== charId) {
      state.ownedChars[prevOwner].gear[tpl.slot] = null;
    }
    if (ch.gear[tpl.slot] === gearUid) {
      ch.gear[tpl.slot] = null;
    } else {
      ch.gear[tpl.slot] = gearUid;
    }
    scheduleSave();
    return true;
  }

  function autoEquipBest(charId) {
    if (isBattleLocked()) return 0;
    const ch = state.ownedChars[charId];
    const def = G.CHAR_MAP[charId];
    if (!ch || !def) return 0;
    const isMag = def.cls === 'wizard' || def.cls === 'priest';
    let changed = 0;

    ['weapon', 'main_armor', 'sub_armor', 'accessory'].forEach(function (slotId) {
      let bestUid = ch.gear[slotId];
      let bestScore = -1;
      for (let i = 0; i < state.gearBag.length; i++) {
        const g = state.gearBag[i];
        const tpl = G.GEAR_TEMPLATE_MAP[g.tplId];
        if (!tpl || tpl.slot !== slotId) continue;
        const owner = getGearOwner(g.uid);
        if (owner && owner !== charId) continue;
        const gs = G.Calc.getGearStats(g);
        const score = gs.hp * 0.22 + gs.def * 1.4 + gs.mdef * 1.4 + gs.spd * 2.2 +
          (isMag ? (gs.mag * 2.8 + gs.atk * 0.4) : (gs.atk * 2.8 + gs.mag * 0.4));
        if (score > bestScore) {
          bestScore = score;
          bestUid = g.uid;
        }
      }
      if (bestUid && ch.gear[slotId] !== bestUid) {
        ch.gear[slotId] = bestUid;
        changed++;
      }
    });
    if (changed > 0) scheduleSave();
    return changed;
  }

  function toggleGearLock(gearUid) {
    const item = findGearByUid(gearUid);
    if (!item) return false;
    item.locked = !item.locked;
    scheduleSave();
    return true;
  }

  function enhanceGear(gearUid) {
    if (isBattleLocked()) return { ok: false, msg: '戦闘中は強化できません' };
    const item = findGearByUid(gearUid);
    if (!item) return { ok: false, msg: '装備が見つかりません' };
    if (item.lv >= 15) return { ok: false, msg: '最大強化(+15)に到達済み' };
    const goldCost = 140 + item.lv * 120;
    const matCost = 2 + Math.floor(item.lv / 2);
    if (state.gold < goldCost || state.mats < matCost) {
      return { ok: false, msg: '金貨または強化精鉱が不足しています' };
    }
    state.gold -= goldCost;
    state.mats -= matCost;
    item.lv += 1;
    scheduleSave();
    return { ok: true, lv: item.lv };
  }

  function awakenChar(charId) {
    if (isBattleLocked()) return { ok: false, msg: '戦闘中は覚醒できません' };
    const ch = state.ownedChars[charId];
    if (!ch) return { ok: false, msg: '未所持のキャラです' };
    if (ch.awaken >= C.MAX_AWAKEN) return { ok: false, msg: '最大覚醒(10段階)に到達済み' };
    const shardCost = 5 + ch.awaken * 3;
    const goldCost = 300 + ch.awaken * 260;
    if (state.shards < shardCost || state.gold < goldCost) {
      return { ok: false, msg: '覚醒結晶または金貨が不足しています' };
    }
    state.shards -= shardCost;
    state.gold -= goldCost;
    ch.awaken += 1;
    scheduleSave();
    return { ok: true, awaken: ch.awaken };
  }

  function expNeededForLv(lv) {
    // Steep mastery-style EXP curve (Level is a mastery milestone; stats come from post-battle growth, gear & awakening!)
    const n = Math.max(1, lv | 0);
    return Math.floor(320 + n * 240 + Math.pow(n, 2.65) * 26);
  }

  function addExpToChar(charId, amount) {
    const ch = state.ownedChars[charId];
    if (!ch || ch.lv >= C.MAX_LV) return 0;
    let gainedLv = 0;
    ch.exp += Math.max(0, Math.floor(amount));
    while (ch.lv < C.MAX_LV) {
      const need = expNeededForLv(ch.lv);
      if (ch.exp >= need) {
        ch.exp -= need;
        ch.lv += 1;
        gainedLv++;
      } else {
        break;
      }
    }
    if (ch.lv >= C.MAX_LV) ch.exp = 0;
    return gainedLv;
  }

  function shouldAutoSell(tplId, rarity) {
    const prefs = state.sortiePrefs;
    if (!prefs.autoSell) return false;
    const tpl = G.GEAR_TEMPLATE_MAP[tplId];
    if (!tpl) return false;
    if (prefs.autoSellOnlyNormal && tpl.tier !== 'normal') return false;
    const maxOrder = C.RARITY_MAP[prefs.autoSellMaxRarity].order;
    const curOrder = C.RARITY_MAP[rarity].order;
    return curOrder >= maxOrder; // Higher order index = lower rarity
  }

  function addLootGear(tplId, rarity, allowAutoSell) {
    const tpl = G.GEAR_TEMPLATE_MAP[tplId];
    if (!tpl) return null;
    state.codex.gear[tplId] = true;
    const rDef = C.RARITY_MAP[rarity] || C.RARITY_MAP.R;

    if (allowAutoSell && shouldAutoSell(tplId, rarity)) {
      state.gold += rDef.sell;
      return { sold: true, gold: rDef.sell, tpl: tpl, rarity: rarity };
    }
    if (state.gearBag.length >= 220) {
      state.gold += rDef.sell;
      return { sold: true, gold: rDef.sell, tpl: tpl, rarity: rarity, bagFull: true };
    }
    const uid = 'g_' + (state.nextGearUid++);
    const item = makeGearItem(uid, tplId, rarity);
    state.gearBag.push(item);
    return { sold: false, item: item, tpl: tpl, rarity: rarity };
  }

  function sellSingleGear(uid) {
    if (isBattleLocked()) return { ok: false, msg: '戦闘中は売却できません' };
    const idx = state.gearBag.findIndex(function (g) { return g.uid === uid; });
    if (idx < 0) return { ok: false, msg: '装備が見つかりません' };
    const g = state.gearBag[idx];
    if (g.locked) return { ok: false, msg: 'ロック中の装備は売却できません' };
    if (getGearOwner(uid)) return { ok: false, msg: '装備中のため売却できません' };
    const price = C.RARITY_MAP[g.rarity].sell + g.lv * 45;
    state.gearBag.splice(idx, 1);
    state.gold += price;
    scheduleSave();
    return { ok: true, gold: price };
  }

  function bulkSellGear(maxRarity, onlyNormal) {
    if (isBattleLocked()) return { count: 0, gold: 0 };
    const maxOrder = C.RARITY_MAP[maxRarity].order;
    let count = 0;
    let gold = 0;
    const kept = [];
    for (let i = 0; i < state.gearBag.length; i++) {
      const g = state.gearBag[i];
      const tpl = G.GEAR_TEMPLATE_MAP[g.tplId];
      const equipped = !!getGearOwner(g.uid);
      const tierOk = !onlyNormal || (tpl && tpl.tier === 'normal');
      const rarOk = C.RARITY_MAP[g.rarity].order >= maxOrder;
      if (!g.locked && !equipped && tierOk && rarOk) {
        count++;
        gold += C.RARITY_MAP[g.rarity].sell + g.lv * 45;
      } else {
        kept.push(g);
      }
    }
    if (count > 0) {
      state.gearBag = kept;
      state.gold += gold;
      scheduleSave();
    }
    return { count: count, gold: gold };
  }

  function unlockOrDupeChar(charId) {
    const chDef = G.CHAR_MAP[charId];
    if (!chDef) return null;
    state.codex.chars[charId] = true;
    if (!state.ownedChars[charId]) {
      state.ownedChars[charId] = makeCharEntry(charId);
      // Auto-fill WB 8-char bench if below 8!
      if (state.party8.length < 8 && state.party8.indexOf(charId) < 0) {
        state.party8.push(charId);
      }
      return { charId: charId, isNew: true, shards: 0 };
    }
    const bonusShards = Math.max(3, 12 - C.RARITY_MAP[chDef.rarity].order);
    state.shards += bonusShards;
    state.mats += 4;
    return { charId: charId, isNew: false, shards: bonusShards };
  }

  function markEnemyDiscovered(enemyId) {
    if (G.ENEMY_MAP[enemyId]) state.codex.enemies[enemyId] = true;
  }

  function resetAll() {
    state = createFreshState();
    setTheme(state.activeTheme);
    G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
    return G.Storage.clearAll().then(function () { return saveNow(); });
  }

  function init() {
    return G.Storage.load().then(function (res) {
      state = res.payload ? hydrateState(res.payload) : createFreshState();
      setTheme(state.activeTheme);
      G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
      return { tamperedDetected: res.tamperedDetected };
    });
  }

  function importPayload(payload) {
    state = hydrateState(payload);
    setTheme(state.activeTheme);
    G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
    return saveNow();
  }

  G.State = {
    init,
    get: function () { return state; },
    scheduleSave,
    saveNow,
    setTheme,
    sortCharacters,
    sortEnemies,
    sortEquipment,
    isBattleLocked,
    getActiveParty,
    togglePartyMember,
    findGearByUid,
    getGearOwner,
    equipGear,
    autoEquipBest,
    toggleGearLock,
    enhanceGear,
    awakenChar,
    expNeededForLv,
    addExpToChar,
    addLootGear,
    sellSingleGear,
    bulkSellGear,
    unlockOrDupeChar,
    markEnemyDiscovered,
    resetAll,
    importPayload
  };
})(window.G = window.G || {});
