'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let state = null;
  let saveTimer = null;

  function makeEmptyHero(id) {
    return {
      id,
      growth: { hp: 0, patk: 0, matk: 0, pdef: 0, mdef: 0, spd: 0, luck: 0 },
      awaken: 0,
      mastery: [0, 0, 0],
      gear: { weapon: null, armor: null, sub: null, acc: null }
    };
  }

  function createFreshState() {
    const starterIds = ['H02', 'H01', 'H22', 'H03', 'H08'];
    const heroes = {};
    starterIds.forEach((id) => { heroes[id] = makeEmptyHero(id); });

    // Starter Area 1 gear pieces so player can immediately test equipping & sets
    const inv = [
      G.GearData.createGearInstance('set_a1_weapon', 'R', 'g_init_1'),
      G.GearData.createGearInstance('set_a1_armor', 'R', 'g_init_2'),
      G.GearData.createGearInstance('set_a1_sub', 'N', 'g_init_3'),
      G.GearData.createGearInstance('set_a1_acc', 'R', 'g_init_4'),
      G.GearData.createGearInstance('set_a1_weapon', 'SR', 'g_init_5'),
      G.GearData.createGearInstance('set_a1_armor', 'N', 'g_init_6')
    ];
    heroes.H02.gear.weapon = 'g_init_1';
    heroes.H02.gear.armor = 'g_init_2';
    heroes.H01.gear.weapon = 'g_init_5';

    return {
      gold: 2500,
      gems: 1500,
      shards: 10,
      pity: 0,
      eventTokens: { ev1: 0, ev2: 0, ev3: 0 },
      heroes,
      party: ['H02', 'H01', 'H22', 'H03'],
      wbParty: ['H02', 'H01', 'H22', 'H03', 'H08', null, null, null],
      inventory: inv,
      cleared: {},
      seenUnits: { H02: 1, H01: 1, H22: 1, H03: 1, H08: 1 },
      settings: { bgmVol: 0.35, seVol: 0.55, battleSpeed: 1 },
      prep: {
        autoRepeat: false,
        autoSell: { N: false, R: false, SR: false, SSR: false, UR: false, LR: false, MR: false }
      },
      lastQuest: { mode: 'main', areaId: 1, stageNo: 1, eventId: 'ev1', arenaId: 'ar1', raidEl: 0, raidLv: 1, wbId: 'wb1', trainId: 'tr_el_0', trainTier: 1 }
    };
  }

  function sanitizeAndClamp(raw) {
    const C = G.CryptoSave;
    const fresh = createFreshState();
    if (!raw || typeof raw !== 'object') return fresh;
    const s = C.sanitizeObject(raw);

    const out = {
      gold: C.clampInt(s.gold, 0, 999999999, fresh.gold),
      gems: C.clampInt(s.gems, 0, 99999999, fresh.gems),
      shards: C.clampInt(s.shards, 0, 999999, fresh.shards),
      pity: C.clampInt(s.pity, 0, 99999, 0),
      eventTokens: {
        ev1: C.clampInt(s.eventTokens && s.eventTokens.ev1, 0, 999999, 0),
        ev2: C.clampInt(s.eventTokens && s.eventTokens.ev2, 0, 999999, 0),
        ev3: C.clampInt(s.eventTokens && s.eventTokens.ev3, 0, 999999, 0)
      },
      heroes: {},
      party: [],
      wbParty: [],
      inventory: [],
      cleared: {},
      seenUnits: {},
      settings: {
        bgmVol: C.clampNum(s.settings && s.settings.bgmVol, 0, 1, 0.35),
        seVol: C.clampNum(s.settings && s.settings.seVol, 0, 1, 0.55),
        battleSpeed: [1, 2, 3].includes(s.settings && s.settings.battleSpeed) ? s.settings.battleSpeed : 1
      },
      prep: {
        autoRepeat: !!(s.prep && s.prep.autoRepeat),
        autoSell: {}
      },
      lastQuest: Object.assign({}, fresh.lastQuest, s.lastQuest || {})
    };

    G.Const.RARITIES.forEach((r) => {
      out.prep.autoSell[r] = !!(s.prep && s.prep.autoSell && s.prep.autoSell[r]);
    });

    // Validate inventory
    const validGearUids = {};
    if (Array.isArray(s.inventory)) {
      for (let i = 0; i < Math.min(s.inventory.length, 300); i++) {
        const it = s.inventory[i];
        if (!it || !G.GearData.TEMPLATE_MAP[it.templateId]) continue;
        const rebuilt = G.GearData.createGearInstance(it.templateId, it.rarity, String(it.uid || ('g_' + i)));
        if (!rebuilt) continue;
        rebuilt.locked = !!it.locked;
        out.inventory.push(rebuilt);
        validGearUids[rebuilt.uid] = rebuilt;
      }
    }

    // Validate heroes
    if (s.heroes && typeof s.heroes === 'object') {
      const hKeys = Object.keys(s.heroes);
      for (let i = 0; i < hKeys.length; i++) {
        const hid = hKeys[i];
        if (!G.Roster.HERO_MAP[hid]) continue;
        const src = s.heroes[hid];
        const h = makeEmptyHero(hid);
        if (src && src.growth) {
          h.growth.hp = C.clampInt(src.growth.hp, 0, 4000, 0);
          h.growth.patk = C.clampInt(src.growth.patk, 0, 900, 0);
          h.growth.matk = C.clampInt(src.growth.matk, 0, 900, 0);
          h.growth.pdef = C.clampInt(src.growth.pdef, 0, 900, 0);
          h.growth.mdef = C.clampInt(src.growth.mdef, 0, 900, 0);
          h.growth.spd = C.clampInt(src.growth.spd, 0, 400, 0);
          h.growth.luck = C.clampInt(src.growth.luck, 0, 400, 0);
        }
        h.awaken = C.clampInt(src && src.awaken, 0, 5, 0);
        if (src && Array.isArray(src.mastery)) {
          h.mastery = [0, 1, 2].map((idx) => C.clampInt(src.mastery[idx], 0, 10, 0));
        }
        if (src && src.gear) {
          G.Const.GEAR_SLOT_KEYS.forEach((sk) => {
            const uid = src.gear[sk];
            if (uid && validGearUids[uid] && validGearUids[uid].slotKey === sk) {
              h.gear[sk] = uid;
            }
          });
        }
        out.heroes[hid] = h;
      }
    }
    if (Object.keys(out.heroes).length === 0) return fresh;

    const ownedIds = Object.keys(out.heroes);
    // Validate 4-hero party
    const used = {};
    if (Array.isArray(s.party)) {
      for (let i = 0; i < 4; i++) {
        const hid = s.party[i];
        if (hid && out.heroes[hid] && !used[hid]) { out.party.push(hid); used[hid] = 1; }
      }
    }
    while (out.party.length < Math.min(4, ownedIds.length)) {
      const next = ownedIds.find((id) => !used[id]);
      if (!next) break;
      out.party.push(next); used[next] = 1;
    }

    // Validate 8-hero World Boss party
    const wbUsed = {};
    out.wbParty = new Array(8).fill(null);
    if (Array.isArray(s.wbParty)) {
      for (let i = 0; i < 8; i++) {
        const hid = s.wbParty[i];
        if (hid && out.heroes[hid] && !wbUsed[hid]) { out.wbParty[i] = hid; wbUsed[hid] = 1; }
      }
    }
    for (let i = 0; i < 8; i++) {
      if (!out.wbParty[i]) {
        const next = ownedIds.find((id) => !wbUsed[id]);
        if (next) { out.wbParty[i] = next; wbUsed[next] = 1; }
      }
    }

    if (s.cleared && typeof s.cleared === 'object') {
      Object.keys(s.cleared).forEach((k) => { if (s.cleared[k]) out.cleared[k] = 1; });
    }
    if (s.seenUnits && typeof s.seenUnits === 'object') {
      Object.keys(s.seenUnits).forEach((k) => { if (s.seenUnits[k]) out.seenUnits[k] = 1; });
    }
    ownedIds.forEach((id) => { out.seenUnits[id] = 1; });

    return out;
  }

  function scheduleSave() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => {
      if (state) G.CryptoSave.save(state);
    }, 280);
  }

  async function init() {
    const loaded = await G.CryptoSave.load();
    state = sanitizeAndClamp(loaded);
    G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
    return state;
  }

  function get() { return state; }

  function getGearByUid(uid) {
    if (!uid || !state) return null;
    return state.inventory.find((g) => g.uid === uid) || null;
  }

  function getEquippedOwner(gearUid) {
    if (!state) return null;
    const ids = Object.keys(state.heroes);
    for (let i = 0; i < ids.length; i++) {
      const h = state.heroes[ids[i]];
      for (const sk of G.Const.GEAR_SLOT_KEYS) {
        if (h.gear[sk] === gearUid) return ids[i];
      }
    }
    return null;
  }

  // Active Synergies for any hero ID array
  function getActiveSynergies(heroIds) {
    const defs = heroIds.filter(Boolean).map((id) => G.Roster.HERO_MAP[id]).filter(Boolean);
    return G.Const.SYNERGIES.filter((syn) => syn.check(defs));
  }

  // Compute complete hero combat stats (NO character level, NO gear enhancement!)
  function computeHeroStats(heroId, synergies, trainBonus) {
    const def = G.Roster.HERO_MAP[heroId];
    const h = state.heroes[heroId] || makeEmptyHero(heroId);
    const rarMult = G.Const.RARITY_MULT[def.rarity] || 1;
    const awkMult = 1 + h.awaken * 0.10; // Awaken 0..5 => +0%..+50%

    // Base + Growth * Awaken
    let hp   = Math.round((def.base.hp * rarMult + h.growth.hp * 2.4) * awkMult);
    let patk = Math.round((def.base.patk * rarMult + h.growth.patk * 0.65) * awkMult);
    let matk = Math.round((def.base.matk * rarMult + h.growth.matk * 0.65) * awkMult);
    let pdef = Math.round((def.base.pdef * rarMult + h.growth.pdef * 0.55) * awkMult);
    let mdef = Math.round((def.base.mdef * rarMult + h.growth.mdef * 0.55) * awkMult);
    let spd  = Math.round((def.base.spd + h.growth.spd * 0.25) * (1 + h.awaken * 0.03));
    let luck = Math.round((def.base.luck + h.growth.luck * 0.35) * (1 + h.awaken * 0.04));

    // Flat stats from equipped gear + count set pieces
    const setCounts = {};
    G.Const.GEAR_SLOT_KEYS.forEach((sk) => {
      const g = getGearByUid(h.gear[sk]);
      if (!g) return;
      setCounts[g.setId] = (setCounts[g.setId] || 0) + 1;
      hp   += g.stats.hp || 0;
      patk += g.stats.patk || 0;
      matk += g.stats.matk || 0;
      pdef += g.stats.pdef || 0;
      mdef += g.stats.mdef || 0;
      spd  += g.stats.spd || 0;
      luck += g.stats.luck || 0;
    });

    // Collect percentage bonuses (abilities + gear sets + synergies + training bonus)
    const pct = { hp: 0, patk: 0, matk: 0, pdef: 0, mdef: 0, spd: 0, luck: 0, startAtb: 0, breakMult: 0, healBonus: 0, critDmg: 0, weakBonus: 0, statusDmg: 0, breakDmg: 0, turnRegen: 0 };

    // Own abilities
    def.abilities.forEach((a) => {
      if (a.kind === 'hpPct') pct.hp += a.val;
      if (a.kind === 'patkPct') { pct.patk += a.val; if (def.class === 'メカニック') pct.matk += a.val; }
      if (a.kind === 'matkPct') pct.matk += a.val;
      if (a.kind === 'pdefPct') pct.pdef += a.val;
      if (a.kind === 'mdefPct') pct.mdef += a.val;
      if (a.kind === 'spdPct') pct.spd += a.val;
      if (a.kind === 'luckPct') pct.luck += a.val;
      if (a.kind === 'startAtb') pct.startAtb += a.val;
      if (a.kind === 'breakBonus') pct.breakMult += a.val;
      if (a.kind === 'healBonus') pct.healBonus += a.val;
      if (a.kind === 'critDmg') pct.critDmg += a.val;
      if (a.kind === 'weakBonus') pct.weakBonus += a.val;
      if (a.kind === 'statusDmg') pct.statusDmg += a.val;
      if (a.kind === 'breakDmg') pct.breakDmg += a.val;
      if (a.kind === 'turnRegen') pct.turnRegen += a.val;
    });

    // Gear Set Bonuses (2pc & 4pc)
    const activeSets = [];
    Object.keys(setCounts).forEach((sid) => {
      const cnt = setCounts[sid];
      const sd = G.GearData.SET_MAP[sid];
      if (!sd) return;
      if (cnt >= 2) {
        activeSets.push({ name: sd.name, count: 2, desc: sd.set2.desc });
        Object.keys(sd.set2).forEach((k) => { if (k !== 'desc' && pct[k] !== undefined) pct[k] += sd.set2[k]; });
      }
      if (cnt >= 4) {
        activeSets.push({ name: sd.name, count: 4, desc: sd.set4.desc });
        Object.keys(sd.set4).forEach((k) => { if (k !== 'desc' && pct[k] !== undefined) pct[k] += sd.set4[k]; });
      }
    });

    // Party Synergies
    if (Array.isArray(synergies)) {
      synergies.forEach((syn) => {
        Object.keys(syn.bonus).forEach((k) => {
          if (pct[k] !== undefined) pct[k] += syn.bonus[k];
        });
      });
    }

    // Training Ground 特効 (+45% when hero matches element/race/class!)
    if (trainBonus) {
      pct.hp += 0.30; pct.patk += 0.45; pct.matk += 0.45; pct.pdef += 0.35; pct.mdef += 0.35; pct.spd += 0.25;
    }

    return {
      hp: Math.round(hp * (1 + pct.hp)),
      patk: Math.round(patk * (1 + pct.patk)),
      matk: Math.round(matk * (1 + pct.matk)),
      pdef: Math.round(pdef * (1 + pct.pdef)),
      mdef: Math.round(mdef * (1 + pct.mdef)),
      spd: Math.round(spd * (1 + pct.spd)),
      luck: Math.round(luck * (1 + pct.luck)),
      pct,
      activeSets
    };
  }

  // Awakening (0 -> 5) using shards & gold
  const AWAKEN_SHARD_COST = [6, 10, 16, 24, 36];
  const AWAKEN_GOLD_COST  = [600, 1400, 2800, 5200, 9000];

  function canAwaken(heroId) {
    const h = state.heroes[heroId];
    if (!h || h.awaken >= 5) return { ok: false, reason: '最大覚醒済み' };
    const sc = AWAKEN_SHARD_COST[h.awaken];
    const gc = AWAKEN_GOLD_COST[h.awaken];
    if (state.shards < sc) return { ok: false, shardCost: sc, goldCost: gc, reason: '覚醒の結晶不足' };
    if (state.gold < gc) return { ok: false, shardCost: sc, goldCost: gc, reason: '金貨不足' };
    return { ok: true, shardCost: sc, goldCost: gc };
  }

  function doAwaken(heroId) {
    const chk = canAwaken(heroId);
    if (!chk.ok) return chk;
    state.shards -= chk.shardCost;
    state.gold -= chk.goldCost;
    state.heroes[heroId].awaken++;
    scheduleSave();
    return { ok: true, awaken: state.heroes[heroId].awaken };
  }

  // Post-battle Romancing SaGa RS style Stat Growth (toward stage growthCap, NO Lv!)
  function applyPostBattleGrowth(heroIds, growthCap, stageInfo) {
    const reports = [];
    const statKeys = ['hp', 'patk', 'matk', 'pdef', 'mdef', 'spd', 'luck'];
    const capMap = {
      hp: growthCap,
      patk: Math.round(growthCap * 0.42),
      matk: Math.round(growthCap * 0.42),
      pdef: Math.round(growthCap * 0.36),
      mdef: Math.round(growthCap * 0.36),
      spd: Math.round(growthCap * 0.22),
      luck: Math.round(growthCap * 0.24)
    };

    heroIds.forEach((hid) => {
      const h = state.heroes[hid];
      const def = G.Roster.HERO_MAP[hid];
      if (!h || !def) return;
      const isTrainMatch = stageInfo && stageInfo.mode === 'train' && (
        (stageInfo.trainKind === 'element' && def.element === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'race' && def.race === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'class' && def.class === stageInfo.trainValue)
      );
      const mult = isTrainMatch ? 2.2 : 1.0;
      const gains = {};
      let anyGain = false;

      statKeys.forEach((k) => {
        const cur = h.growth[k];
        const cap = capMap[k];
        if (cur >= cap) return;
        const gapRatio = (cap - cur) / Math.max(1, cap);
        const chance = Math.min(0.92, (0.28 + gapRatio * 0.58) * (isTrainMatch ? 1.35 : 1.0));
        if (Math.random() < chance) {
          const baseInc = k === 'hp' ? (6 + Math.floor(Math.random() * 10)) : (2 + Math.floor(Math.random() * 4));
          const inc = Math.min(cap - cur, Math.max(1, Math.round(baseInc * mult)));
          h.growth[k] += inc;
          gains[k] = inc;
          anyGain = true;
        }
      });

      if (anyGain) {
        reports.push({ id: hid, name: def.name, gains, boosted: isTrainMatch });
      }
    });
    scheduleSave();
    return reports;
  }

  // Skill mastery increase on skill execution (up to 10; gives power & CT bonus!)
  function recordSkillUse(heroId, skillIdx) {
    const h = state.heroes[heroId];
    if (!h || skillIdx < 0 || skillIdx > 2) return false;
    if (h.mastery[skillIdx] >= 10) return false;
    // Fast, satisfying mastery curve: 18% chance per use to rank up mastery
    if (Math.random() < 0.18) {
      h.mastery[skillIdx]++;
      scheduleSave();
      return true;
    }
    return false;
  }

  // Drop gear with Auto-Sell check (autoSell configured ONLY on Prep Screen!)
  function rollStageDrops(stageInfo, useAutoSell) {
    const drops = [];
    const soldList = [];
    let autoSoldGold = 0;
    const dropCount = stageInfo.isWorldBoss ? 3 : stageInfo.isBossStage ? 2 : (Math.random() < 0.65 ? 2 : 1);
    const pool = stageInfo.dropRarities || ['N', 'R', 'SR'];

    for (let i = 0; i < dropCount; i++) {
      // Weighted rarity selection favoring lower-to-mid of stage's pool with exciting top-end chase
      const weights = pool.map((_, idx) => Math.max(1, Math.pow(pool.length - idx, 1.55)));
      const sumW = weights.reduce((a, b) => a + b, 0);
      let roll = Math.random() * sumW;
      let rarity = pool[0];
      for (let j = 0; j < pool.length; j++) {
        roll -= weights[j];
        if (roll <= 0) { rarity = pool[j]; break; }
      }
      const slotKey = G.Const.GEAR_SLOT_KEYS[Math.floor(Math.random() * 4)];
      const tplId = stageInfo.setId + '_' + slotKey;
      const item = G.GearData.createGearInstance(tplId, rarity);
      if (!item) continue;

      if (useAutoSell && state.prep.autoSell[item.rarity]) {
        const gVal = G.Const.GEAR_SELL_GOLD[item.rarity] || 60;
        state.gold += gVal;
        autoSoldGold += gVal;
        soldList.push(item);
      } else if (state.inventory.length < 260) {
        state.inventory.push(item);
        drops.push(item);
      } else {
        const gVal = G.Const.GEAR_SELL_GOLD[item.rarity] || 60;
        state.gold += gVal;
        autoSoldGold += gVal;
        soldList.push(item);
      }
    }
    scheduleSave();
    return { drops, soldList, autoSoldGold };
  }

  function equipGear(heroId, gearUid) {
    const h = state.heroes[heroId];
    const g = getGearByUid(gearUid);
    if (!h || !g) return false;
    // Unequip from previous owner if equipped elsewhere
    const prevOwner = getEquippedOwner(gearUid);
    if (prevOwner && prevOwner !== heroId) {
      state.heroes[prevOwner].gear[g.slotKey] = null;
    }
    if (h.gear[g.slotKey] === gearUid) {
      h.gear[g.slotKey] = null; // Toggle off on re-equip
    } else {
      h.gear[g.slotKey] = gearUid;
    }
    scheduleSave();
    return true;
  }

  // Role-aware Smart Auto-Equip (respects class stat priorities + set bonus synergy, never steals from other heroes!)
  function autoEquipHero(heroId) {
    const h = state.heroes[heroId];
    const def = G.Roster.HERO_MAP[heroId];
    if (!h || !def) return 0;

    const wMap = {
      'ナイト':     { hp: 0.75, patk: 0.9, matk: 0.2, pdef: 2.3, mdef: 1.9, spd: 0.8, luck: 0.4 },
      'ウォリアー': { hp: 0.40, patk: 2.5, matk: 0.2, pdef: 0.8, mdef: 0.6, spd: 1.4, luck: 1.2 },
      'アサシン':   { hp: 0.25, patk: 2.4, matk: 0.2, pdef: 0.4, mdef: 0.4, spd: 2.1, luck: 1.8 },
      'アーチャー': { hp: 0.25, patk: 2.4, matk: 0.2, pdef: 0.4, mdef: 0.5, spd: 1.9, luck: 1.8 },
      'メカニック': { hp: 0.45, patk: 1.6, matk: 1.6, pdef: 0.8, mdef: 0.8, spd: 1.7, luck: 1.1 },
      'ウィザード': { hp: 0.30, patk: 0.1, matk: 2.6, pdef: 0.4, mdef: 1.2, spd: 1.6, luck: 1.3 },
      'プリースト': { hp: 0.60, patk: 0.1, matk: 2.2, pdef: 0.9, mdef: 1.8, spd: 1.5, luck: 0.7 }
    };
    const w = wMap[def.class] || wMap['ウォリアー'];

    const scoreGear = (g, preferredSetId) => {
      let sc = 0;
      const st = g.stats || {};
      sc += (st.hp || 0) * w.hp + (st.patk || 0) * w.patk + (st.matk || 0) * w.matk;
      sc += (st.pdef || 0) * w.pdef + (st.mdef || 0) * w.mdef + (st.spd || 0) * w.spd + (st.luck || 0) * w.luck;
      if (preferredSetId && g.setId === preferredSetId) sc *= 1.14;
      return sc;
    };

    // Only consider gear unequipped OR already equipped by this hero
    const availBySlot = {};
    G.Const.GEAR_SLOT_KEYS.forEach((sk) => {
      availBySlot[sk] = state.inventory.filter((g) => {
        if (g.slotKey !== sk) return false;
        const owner = getEquippedOwner(g.uid);
        return !owner || owner === heroId;
      });
    });

    // Pick best weapon first to seed set affinity, then optimize all 4 slots
    let changed = 0;
    const weapCand = availBySlot.weapon.slice().sort((a, b) => scoreGear(b, null) - scoreGear(a, null));
    const prefSet = weapCand.length ? weapCand[0].setId : null;

    G.Const.GEAR_SLOT_KEYS.forEach((sk) => {
      const list = availBySlot[sk].slice().sort((a, b) => scoreGear(b, prefSet) - scoreGear(a, prefSet));
      if (list.length && h.gear[sk] !== list[0].uid) {
        h.gear[sk] = list[0].uid;
        changed++;
      }
    });
    if (changed > 0) scheduleSave();
    return changed;
  }

  function toggleGearLock(gearUid) {
    const g = getGearByUid(gearUid);
    if (!g) return false;
    g.locked = !g.locked;
    scheduleSave();
    return g.locked;
  }

  function sellSingleGear(gearUid) {
    const g = getGearByUid(gearUid);
    if (!g || g.locked || getEquippedOwner(gearUid)) return { ok: false };
    const val = G.Const.GEAR_SELL_GOLD[g.rarity] || 60;
    state.inventory = state.inventory.filter((x) => x.uid !== gearUid);
    state.gold += val;
    scheduleSave();
    return { ok: true, gold: val };
  }

  function bulkSellGear(rarityFilterMap, categoryFilter) {
    let count = 0, gold = 0;
    const kept = [];
    for (let i = 0; i < state.inventory.length; i++) {
      const g = state.inventory[i];
      const matchRar = !!rarityFilterMap[g.rarity];
      const matchCat = !categoryFilter || categoryFilter === 'ALL' || g.category === categoryFilter;
      if (matchRar && matchCat && !g.locked && !getEquippedOwner(g.uid)) {
        count++;
        gold += G.Const.GEAR_SELL_GOLD[g.rarity] || 60;
      } else {
        kept.push(g);
      }
    }
    state.inventory = kept;
    state.gold += gold;
    scheduleSave();
    return { count, gold };
  }

  // Summon Engine (Standard or Element Focus Banner, 1x or 10x, Pity + Shard Conversion)
  const DUP_SHARDS = { N: 2, R: 4, SR: 8, SSR: 14, UR: 22, LR: 32, MR: 45 };

  function doSummon(bannerKey, count) {
    const cost = count * 100;
    if (state.gems < cost) return { ok: false, reason: '星片が足りません' };
    state.gems -= cost;
    const results = [];
    const elFocus = bannerKey.startsWith('el_') ? G.Const.ELEMENTS[parseInt(bannerKey.slice(3), 10)] : null;

    for (let i = 0; i < count; i++) {
      // 10th pull in 10x guarantees SR or higher!
      const rates = (count === 10 && i === 9)
        ? G.Const.SUMMON_RATES.filter((r) => G.Const.RARITY_IDX[r.rarity] >= 2)
        : G.Const.SUMMON_RATES;
      const totW = rates.reduce((a, b) => a + b.w, 0);
      let roll = Math.random() * totW;
      let rar = rates[0].rarity;
      for (let j = 0; j < rates.length; j++) {
        roll -= rates[j].w;
        if (roll <= 0) { rar = rates[j].rarity; break; }
      }

      // Pool of heroes in this rarity (or nearest if focus element filter)
      const candidates = G.Roster.HEROES.filter((h) => h.rarity === rar);
      const weighted = candidates.map((h) => ({ h, w: (elFocus && h.element === elFocus) ? 3.5 : 1 }));
      const wSum = weighted.reduce((a, b) => a + b.w, 0);
      let hr = Math.random() * wSum;
      let picked = candidates[0];
      for (let j = 0; j < weighted.length; j++) {
        hr -= weighted[j].w;
        if (hr <= 0) { picked = weighted[j].h; break; }
      }

      state.pity++;
      state.seenUnits[picked.id] = 1;
      const isNew = !state.heroes[picked.id];
      let shardsGained = 0;
      if (isNew) {
        state.heroes[picked.id] = makeEmptyHero(picked.id);
        // Auto-fill open wbParty slot if available
        const emptyWb = state.wbParty.indexOf(null);
        if (emptyWb >= 0) state.wbParty[emptyWb] = picked.id;
      } else {
        shardsGained = DUP_SHARDS[picked.rarity] || 4;
        state.shards += shardsGained;
      }
      results.push({ hero: picked, isNew, shardsGained });
    }

    scheduleSave();
    return { ok: true, results };
  }

  function exchangePity(heroId) {
    if (state.pity < 50) return { ok: false, reason: '天井交換には50回分の召喚記録が必要です' };
    const picked = G.Roster.HERO_MAP[heroId];
    if (!picked) return { ok: false, reason: '対象が見つかりません' };
    state.pity -= 50;
    state.seenUnits[picked.id] = 1;
    const isNew = !state.heroes[picked.id];
    let shardsGained = 0;
    if (isNew) {
      state.heroes[picked.id] = makeEmptyHero(picked.id);
      const emptyWb = state.wbParty.indexOf(null);
      if (emptyWb >= 0) state.wbParty[emptyWb] = picked.id;
    } else {
      shardsGained = DUP_SHARDS[picked.rarity] || 10;
      state.shards += shardsGained;
    }
    scheduleSave();
    return { ok: true, hero: picked, isNew, shardsGained };
  }

  function exchangeEventReward(evId, rewardType) {
    const cur = state.eventTokens[evId] || 0;
    if (rewardType === 'gems') {
      if (cur < 80) return { ok: false, reason: 'イベント通貨が不足しています' };
      state.eventTokens[evId] -= 80;
      state.gems += 200;
      scheduleSave();
      return { ok: true, msg: '星片×200 を交換しました' };
    }
    if (rewardType === 'shards') {
      if (cur < 100) return { ok: false, reason: 'イベント通貨が不足しています' };
      state.eventTokens[evId] -= 100;
      state.shards += 12;
      scheduleSave();
      return { ok: true, msg: '覚醒の結晶×12 を交換しました' };
    }
    if (rewardType === 'gear') {
      if (cur < 140) return { ok: false, reason: 'イベント通貨が不足しています' };
      if (state.inventory.length >= 260) return { ok: false, reason: '装備所持上限です' };
      const ev = G.Stages.EVENT_AREAS.find((e) => e.id === evId);
      const slotKey = G.Const.GEAR_SLOT_KEYS[Math.floor(Math.random() * 4)];
      const rarPool = ['SSR', 'UR', 'LR', 'MR'];
      const rar = rarPool[Math.floor(Math.random() * rarPool.length)];
      const item = G.GearData.createGearInstance(ev.setId + '_' + slotKey, rar);
      state.eventTokens[evId] -= 140;
      state.inventory.push(item);
      scheduleSave();
      return { ok: true, msg: `[${item.rarity}] ${item.name} を入手しました` };
    }
    return { ok: false, reason: '交換不可' };
  }

  function markSeen(unitId) {
    if (state && unitId) state.seenUnits[unitId] = 1;
  }

  function markCleared(stageKey) {
    const isFirst = !state.cleared[stageKey];
    state.cleared[stageKey] = 1;
    scheduleSave();
    return isFirst;
  }

  async function replaceState(newRaw) {
    state = sanitizeAndClamp(newRaw);
    G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
    await G.CryptoSave.save(state);
    return state;
  }

  async function resetState() {
    await G.CryptoSave.clearAll();
    state = createFreshState();
    G.Audio.setVolumes(state.settings.bgmVol, state.settings.seVol);
    await G.CryptoSave.save(state);
    return state;
  }

  G.State = {
    init,
    get,
    scheduleSave,
    getGearByUid,
    getEquippedOwner,
    getActiveSynergies,
    computeHeroStats,
    canAwaken,
    doAwaken,
    applyPostBattleGrowth,
    recordSkillUse,
    rollStageDrops,
    equipGear,
    autoEquipHero,
    toggleGearLock,
    sellSingleGear,
    bulkSellGear,
    doSummon,
    exchangePity,
    exchangeEventReward,
    markSeen,
    markCleared,
    replaceState,
    resetState,
    AWAKEN_SHARD_COST,
    AWAKEN_GOLD_COST
  };
})(window.GAME);
