(function (SL) {
  'use strict';

  var MAX_EQUIPS = 1000;
  var MAX_SKILL_RANK = 99;
  var AWAKEN_COST = [0, 5, 10, 18, 30]; //☆1->2, 2->3, 3->4, 4->5 (uniform across rarities)

  var state = null;
  var uidCounter = 1;

  function nextUid(prefix) {
    uidCounter += 1;
    return (prefix || 'eq') + '_' + Date.now().toString(36) + '_' + uidCounter;
  }

  function makeHeroState(id) {
    return {
      id: id,
      awaken: 1,
      grow: { HP: 0, ATK: 0, DEF: 0, INT: 0, RES: 0, SPD: 0 },
      skillRanks: [1, 1, 1],
      trained: [false, false, false],
      equips: { '武器': null, '主防具': null, '副防具': null, '装飾品': null },
      shards: 0,
      fav: false
    };
  }

  function createEquipInstance(defId) {
    return {
      uid: nextUid('eq'),
      defId: defId,
      locked: false,
      equippedBy: null,
      randomOpts: [null, null, null, null] // 4 reserved potential slots
    };
  }

  function createInitialState() {
    var heroes = {};
    var equips = [];
    SL.Units.STARTER_HERO_IDS.forEach(function (hid) {
      heroes[hid] = makeHeroState(hid);
    });
    // Give 4 starter N weapons/armors so players feel equipment & 2-set right away
    var starterGear = ['gen_road_N_0', 'gen_road_N_1', 'gen_road_N_2', 'gen_road_N_3'];
    SL.Units.STARTER_HERO_IDS.forEach(function (hid, idx) {
      var inst = createEquipInstance(starterGear[idx % 4]);
      var def = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      inst.equippedBy = hid;
      heroes[hid].equips[def.slot] = inst.uid;
      equips.push(inst);
    });

    return {
      ver: 1,
      currencies: {
        gold: 500,
        equipMedal: 0,
        riftMedal: 0,
        summonStone: 50, // Initial 10-pull ready!
        awakenCrystal: 12,
        arenaCoin: 0,
        raidCrest: 0,
        wbCore: 0,
        tome_rarity: 0,
        tome_element: 0,
        tome_race: 0,
        tome_job: 0,
        ev1: 0, ev2: 0, ev3: 0, ev4: 0, ev5: 0, ev6: 0
      },
      heroes: heroes,
      equips: equips,
      presets4: [
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice()
      ],
      activePreset4: 0,
      presets8: [
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice(),
        SL.Units.STARTER_HERO_IDS.slice()
      ],
      activePreset8: 0,
      contentMemory: {}, // Auto-remembers valid last squad for Raid / WB / Training
      cleared: {},       // stageId -> true (for unlock & first-clear stone bonus)
      seenFoes: {},      // foeId -> true (Codex discovery)
      seenEquips: { gen_road_N_0:true, gen_road_N_1:true, gen_road_N_2:true, gen_road_N_3:true },
      lastStageId: 'main_1_1',
      autoRepeat: false,
      autoSell: 'off',   // 'off' | 'N' | 'R' | 'SR' | 'SSR' (ONLY configured on pre-battle sortie screen)
      autoProtectHigh: true, // Auto-lock LR / MR equipment on acquisition!
      summonPity: 0,
      evPickupIdx: 0,
      settings: { bgm: 45, se: 60 }
    };
  }

  function validateAndHydrate(raw) {
    var base = createInitialState();
    if (!raw || typeof raw !== 'object') return base;
    var C = SL.Sec;

    if (raw.currencies && typeof raw.currencies === 'object') {
      Object.keys(base.currencies).forEach(function (k) {
        base.currencies[k] = C.clampInt(raw.currencies[k], 0, 999999999999, base.currencies[k]);
      });
    }

    // Heroes
    var validHeroes = {};
    if (raw.heroes && typeof raw.heroes === 'object') {
      Object.keys(raw.heroes).forEach(function (hid) {
        if (!SL.Units.HERO_BY_ID[hid]) return;
        var rh = raw.heroes[hid];
        var h = makeHeroState(hid);
        h.awaken = C.clampInt(rh.awaken, 1, 5, 1);
        h.shards = C.clampInt(rh.shards, 0, 999999, 0);
        h.fav = !!rh.fav;
        if (rh.grow && typeof rh.grow === 'object') {
          SL.DataCore.GROW_KEYS.forEach(function (gk) {
            h.grow[gk] = C.clampInt(rh.grow[gk], 0, gk === 'HP' ? 5000 : 999, 0);
          });
        }
        if (Array.isArray(rh.skillRanks)) {
          for (var i = 0; i < 3; i++) h.skillRanks[i] = C.clampInt(rh.skillRanks[i], 1, MAX_SKILL_RANK, 1);
        }
        if (Array.isArray(rh.trained)) {
          for (var j = 0; j < 3; j++) h.trained[j] = !!rh.trained[j];
        }
        validHeroes[hid] = h;
      });
    }
    SL.Units.STARTER_HERO_IDS.forEach(function (sid) {
      if (!validHeroes[sid]) validHeroes[sid] = makeHeroState(sid);
    });
    base.heroes = validHeroes;

    // Equips
    var validEquips = [];
    var eqByUid = {};
    if (Array.isArray(raw.equips)) {
      for (var ei = 0; ei < Math.min(MAX_EQUIPS, raw.equips.length); ei++) {
        var re = raw.equips[ei];
        if (!re || !SL.World.EQUIP_DEF_BY_ID[re.defId]) continue;
        var uid = (typeof re.uid === 'string' && re.uid.length > 0 && !eqByUid[re.uid]) ? re.uid : nextUid('eq');
        var inst = {
          uid: uid,
          defId: re.defId,
          locked: !!re.locked,
          equippedBy: (re.equippedBy && validHeroes[re.equippedBy]) ? re.equippedBy : null,
          randomOpts: [null, null, null, null]
        };
        if (inst.equippedBy) {
          var slot = SL.World.EQUIP_DEF_BY_ID[re.defId].slot;
          if (!validHeroes[inst.equippedBy].equips[slot]) {
            validHeroes[inst.equippedBy].equips[slot] = uid;
          } else {
            inst.equippedBy = null;
          }
        }
        eqByUid[uid] = inst;
        validEquips.push(inst);
      }
    }
    base.equips = validEquips;

    // Presets
    function cleanParty(arr, maxLen) {
      var out = [];
      if (Array.isArray(arr)) {
        for (var p = 0; p < arr.length && out.length < maxLen; p++) {
          if (validHeroes[arr[p]] && out.indexOf(arr[p]) < 0) out.push(arr[p]);
        }
      }
      if (!out.length) out = Object.keys(validHeroes).slice(0, Math.min(4, Object.keys(validHeroes).length));
      return out;
    }
    if (Array.isArray(raw.presets4)) {
      for (var p4 = 0; p4 < 5; p4++) base.presets4[p4] = cleanParty(raw.presets4[p4], 4);
    }
    base.activePreset4 = C.clampInt(raw.activePreset4, 0, 4, 0);
    if (Array.isArray(raw.presets8)) {
      for (var p8 = 0; p8 < 3; p8++) base.presets8[p8] = cleanParty(raw.presets8[p8], 8);
    }
    base.activePreset8 = C.clampInt(raw.activePreset8, 0, 2, 0);

    if (raw.contentMemory && typeof raw.contentMemory === 'object') {
      Object.keys(raw.contentMemory).forEach(function (mk) {
        base.contentMemory[mk] = cleanParty(raw.contentMemory[mk], mk.indexOf('wb') === 0 ? 8 : 4);
      });
    }

    if (raw.cleared && typeof raw.cleared === 'object') {
      Object.keys(raw.cleared).forEach(function (k) { if (SL.World.STAGES_BY_ID[k]) base.cleared[k] = true; });
    }
    if (raw.seenFoes && typeof raw.seenFoes === 'object') {
      Object.keys(raw.seenFoes).forEach(function (k) {
        if (SL.Units.ENEMY_BY_ID[k] || SL.Units.BOSS_BY_ID[k]) base.seenFoes[k] = true;
      });
    }
    if (raw.seenEquips && typeof raw.seenEquips === 'object') {
      Object.keys(raw.seenEquips).forEach(function (k) {
        if (SL.World.EQUIP_DEF_BY_ID[k]) base.seenEquips[k] = true;
      });
    }
    if (raw.lastStageId && SL.World.STAGES_BY_ID[raw.lastStageId]) base.lastStageId = raw.lastStageId;
    base.autoRepeat = !!raw.autoRepeat;
    var validSell = { off:1, N:1, R:1, SR:1, SSR:1 };
    base.autoSell = validSell[raw.autoSell] ? raw.autoSell : 'off';
    base.autoProtectHigh = (raw.autoProtectHigh === undefined) ? true : !!raw.autoProtectHigh;
    base.summonPity = C.clampInt(raw.summonPity, 0, 100, 0);
    base.evPickupIdx = C.clampInt(raw.evPickupIdx, 0, 5, 0);
    if (raw.settings && typeof raw.settings === 'object') {
      base.settings.bgm = C.clampInt(raw.settings.bgm, 0, 100, 45);
      base.settings.se = C.clampInt(raw.settings.se, 0, 100, 60);
    }
    return base;
  }

  var saveTimer = null;
  function scheduleSave() {
    if (!state) return;
    if (saveTimer) clearTimeout(saveTimer);
    saveTimer = setTimeout(function () {
      saveTimer = null;
      SL.Storage.save(state);
    }, 250);
  }
  function saveNow() {
    if (!state) return Promise.resolve();
    if (saveTimer) { clearTimeout(saveTimer); saveTimer = null; }
    return SL.Storage.save(state);
  }

  function getEquipByUid(uid) {
    if (!uid || !state) return null;
    for (var i = 0; i < state.equips.length; i++) if (state.equips[i].uid === uid) return state.equips[i];
    return null;
  }

  // Compute full stats + set bonuses + passive flags for a hero (or Arena rival member!)
  function computeUnitBuild(heroId, opts) {
    opts = opts || {};
    var def = SL.Units.HERO_BY_ID[heroId];
    var hState = opts.arenaMember || (state && state.heroes[heroId]) || makeHeroState(heroId);
    var awakenMul = 1 + (hState.awaken >= 5 ? 0.09 : hState.awaken >= 4 ? 0.06 : hState.awaken >= 2 ? 0.03 : 0);

    var stats = {
      HP:   Math.round((def.base.HP + (hState.grow.HP || 0)) * awakenMul),
      ATK:  Math.round((def.base.ATK + (hState.grow.ATK || 0)) * awakenMul),
      DEF:  Math.round((def.base.DEF + (hState.grow.DEF || 0)) * awakenMul),
      INT:  Math.round((def.base.INT + (hState.grow.INT || 0)) * awakenMul),
      RES:  Math.round((def.base.RES + (hState.grow.RES || 0)) * awakenMul),
      SPD:  Math.round((def.base.SPD + (hState.grow.SPD || 0)) * awakenMul),
      CRIT: def.base.CRIT,
      AVD:  def.base.AVD
    };

    var setCounts = {};
    var eqDefs = {};
    SL.DataCore.EQUIP_SLOTS.forEach(function (slot) {
      var eqDef = null;
      if (opts.overrideSlot === slot) {
        eqDef = opts.overrideDef || null;
      } else if (opts.arenaMember) {
        var amEq = hState.equips && hState.equips[slot];
        if (amEq) eqDef = SL.World.EQUIP_DEF_BY_ID[amEq.defId];
      } else {
        var uid = hState.equips && hState.equips[slot];
        var inst = getEquipByUid(uid);
        if (inst) eqDef = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      }
      if (eqDef) {
        eqDefs[slot] = eqDef;
        setCounts[eqDef.setId] = (setCounts[eqDef.setId] || 0) + 1;
        Object.keys(eqDef.stats).forEach(function (sk) { stats[sk] += eqDef.stats[sk]; });
      }
    });

    var activeSets = [];
    var mods = {
      hpPct:0, atkPct:0, defPct:0, intPct:0, resPct:0, spdPct:0, allStatPct:0,
      critAdd:0, avdAdd:0, healPct:0, breakPct:0, breakDmg:0, statusAdd:0,
      multiDmg:0, defIgnore:0, resIgnore:0, dmgCut:0, drain:0, counter:0,
      startAtb:0, startShield:0, startInvuln:0, waveHeal:0, regenTick:0,
      critAtb:0, burnKiller:0, freezeKiller:0, bleedKiller:0, ailmentKiller:0,
      reviveOnce:0, lowHpHeal:0, ailmentHeal:0, startBuff:null,
      allyDmgCut:0, allyCrit:0, allyBreak:0, allyInt:0, allyRes:0, allySpd:0, allyAllStat:0
    };

    function applyBonus(b) {
      if (!b) return;
      Object.keys(b).forEach(function (k) {
        if (k === 'text') return;
        if (k === 'burnBonus') mods.burnKiller += b[k];
        else if (k === 'startBuff') mods.startBuff = b[k];
        else if (mods[k] !== undefined) mods[k] += b[k];
      });
    }

    Object.keys(setCounts).forEach(function (setId) {
      var cnt = setCounts[setId];
      var sm = SL.World.EQUIP_SETS[setId];
      if (!sm) return;
      if (cnt >= 2) { activeSets.push({ setId:setId, name:sm.name, tier:2, text:sm.b2.text }); applyBonus(sm.b2); }
      if (cnt >= 4) { activeSets.push({ setId:setId, name:sm.name, tier:4, text:sm.b4.text }); applyBonus(sm.b4); }
    });

    // Unlocked abilities (☆1 -> ab0, ☆3 -> ab1, ☆5 -> ab2)
    var unlockedAbils = [];
    if (def.abilities[0]) unlockedAbils.push(def.abilities[0]);
    if (hState.awaken >= 3 && def.abilities[1]) unlockedAbils.push(def.abilities[1]);
    if (hState.awaken >= 5 && def.abilities[2]) unlockedAbils.push(def.abilities[2]);

    unlockedAbils.forEach(function (a) {
      if (a.kind === 'startBuff') mods.startBuff = a.val;
      else if (mods[a.kind] !== undefined) mods[a.kind] += a.val;
    });

    if (opts.synergyTotals) applyBonus(opts.synergyTotals);

    var allP = mods.allStatPct;
    stats.HP  = Math.round(stats.HP  * (1 + (mods.hpPct + allP) / 100));
    stats.ATK = Math.round(stats.ATK * (1 + (mods.atkPct + allP) / 100));
    stats.DEF = Math.round(stats.DEF * (1 + (mods.defPct + allP) / 100));
    stats.INT = Math.round(stats.INT * (1 + (mods.intPct + allP) / 100));
    stats.RES = Math.round(stats.RES * (1 + (mods.resPct + allP) / 100));
    stats.SPD = Math.round(stats.SPD * (1 + (mods.spdPct + allP) / 100));
    stats.CRIT = Math.min(95, stats.CRIT + mods.critAdd);
    stats.AVD  = Math.min(60, stats.AVD + mods.avdAdd);

    var power = Math.round(stats.HP * 0.28 + stats.ATK * 2.2 + stats.DEF * 1.6 + stats.INT * 2.2 + stats.RES * 1.6 + stats.SPD * 2.0 + stats.CRIT * 3 + stats.AVD * 3);
    return { def: def, hState: hState, stats: stats, eqDefs: eqDefs, activeSets: activeSets, mods: mods, unlockedAbils: unlockedAbils, power: power };
  }

  function getPartyPower(partyIds) {
    var defs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var syn = SL.DataCore.evalSynergies(defs);
    var sum = 0;
    partyIds.forEach(function (id) {
      if (state.heroes[id]) sum += computeUnitBuild(id, { synergyTotals: syn.totals }).power;
    });
    return sum;
  }

  // Growth Potential Indicator (Main & Event only; Arena/Raid/WB/Train return hyphen "-")
  function calcGrowthPotential(partyIds, stage) {
    if (!stage || !SL.World.isGrowthStage(stage)) return { label: '-', cls: 'gp-cap', pct: 0 };
    if (!partyIds || !partyIds.length) return { label: '-', cls: 'gp-cap', pct: 0 };
    var sumRatio = 0;
    var cnt = 0;
    partyIds.forEach(function (hid) {
      var hs = state.heroes[hid];
      var def = SL.Units.HERO_BY_ID[hid];
      if (!hs || !def) return;
      var curHP = def.base.HP + hs.grow.HP;
      var gapHP = Math.max(0, stage.capHP - curHP) / Math.max(1, stage.capHP);
      var gapSt = 0;
      ['ATK','DEF','INT','RES','SPD'].forEach(function (k) {
        var cur = def.base[k] + hs.grow[k];
        gapSt += Math.max(0, stage.capStat - cur) / Math.max(1, stage.capStat);
      });
      sumRatio += (gapHP + gapSt / 5) * 0.5;
      cnt++;
    });
    if (!cnt) return { label: '—', cls: 'gp-none', pct: 0 };
    var avg = sumRatio / cnt;
    if (avg <= 0.005) return { label: '上限', cls: 'gp-cap', pct: 0 };
    if (avg < 0.14) return { label: '低', cls: 'gp-low', pct: Math.round(avg * 100) };
    if (avg < 0.34) return { label: '中', cls: 'gp-mid', pct: Math.round(avg * 100) };
    return { label: '高', cls: 'gp-high', pct: Math.round(avg * 100) };
  }

  // Party condition check for Training Ground & WB
  function getPartyForStage(stage) {
    if (!stage) return state.presets4[state.activePreset4].slice();
    if (stage.mode === 'wb') {
      var mem8 = state.contentMemory[stage.id];
      if (mem8 && mem8.length) return mem8.slice();
      return state.presets8[state.activePreset8].slice();
    }
    if (stage.mode === 'raid') {
      var memR = state.contentMemory['raid_' + stage.elem];
      if (memR && memR.length) return memR.slice();
      return state.presets4[state.activePreset4].slice();
    }
    if (stage.mode === 'train') {
      var memKey = 'train_' + stage.trainAxis + '_' + stage.trainVal;
      var memT = state.contentMemory[memKey];
      var validMem = (memT || []).filter(function (hid) {
        var d = SL.Units.HERO_BY_ID[hid];
        return state.heroes[hid] && d && d[stage.trainAxis] === stage.trainVal;
      });
      if (validMem.length) return validMem;
      // Auto-select eligible owned heroes up to 4 as default suggestion
      var eligible = Object.keys(state.heroes).map(function (id) { return SL.Units.HERO_BY_ID[id]; })
        .filter(function (d) { return d && d[stage.trainAxis] === stage.trainVal; })
        .sort(SL.DataCore.sortHeroes)
        .slice(0, 4).map(function (d) { return d.id; });
      return eligible;
    }
    return state.presets4[state.activePreset4].slice();
  }

  function rememberPartyForStage(stage, partyIds) {
    if (!stage || !partyIds || !partyIds.length) return;
    if (stage.mode === 'wb') state.contentMemory[stage.id] = partyIds.slice(0, 8);
    else if (stage.mode === 'raid') state.contentMemory['raid_' + stage.elem] = partyIds.slice(0, 4);
    else if (stage.mode === 'train') state.contentMemory['train_' + stage.trainAxis + '_' + stage.trainVal] = partyIds.slice(0, 4);
    scheduleSave();
  }

  function validatePartyForStage(stage, partyIds) {
    if (!partyIds || !partyIds.length) return { ok: false, msg: '編成が空です' };
    if (stage.mode === 'train') {
      for (var i = 0; i < partyIds.length; i++) {
        var d = SL.Units.HERO_BY_ID[partyIds[i]];
        if (!d || d[stage.trainAxis] !== stage.trainVal) {
          return { ok: false, msg: '条件「' + stage.trainVal + '」のみ出撃可能' };
        }
      }
    }
    return { ok: true, msg: '出撃可能' };
  }

  // Equipment Actions
  function equipItem(heroId, uid) {
    var hs = state.heroes[heroId];
    var inst = getEquipByUid(uid);
    if (!hs || !inst) return false;
    var def = SL.World.EQUIP_DEF_BY_ID[inst.defId];
    if (!def) return false;
    // Unequip previous owner if any
    if (inst.equippedBy && state.heroes[inst.equippedBy]) {
      state.heroes[inst.equippedBy].equips[def.slot] = null;
    }
    // Unequip current item in target slot
    var prevUid = hs.equips[def.slot];
    if (prevUid) {
      var prev = getEquipByUid(prevUid);
      if (prev) prev.equippedBy = null;
    }
    hs.equips[def.slot] = inst.uid;
    inst.equippedBy = heroId;
    scheduleSave();
    return true;
  }

  function unequipSlot(heroId, slot) {
    var hs = state.heroes[heroId];
    if (!hs || !hs.equips[slot]) return false;
    var inst = getEquipByUid(hs.equips[slot]);
    if (inst) inst.equippedBy = null;
    hs.equips[slot] = null;
    scheduleSave();
    return true;
  }

  function toggleLockEquip(uid) {
    var inst = getEquipByUid(uid);
    if (!inst) return false;
    inst.locked = !inst.locked;
    scheduleSave();
    return inst.locked;
  }

  function bulkSellEquips(uids) {
    var sold = 0, gold = 0, medals = 0;
    var map = {};
    uids.forEach(function (u) { map[u] = 1; });
    state.equips = state.equips.filter(function (inst) {
      if (!map[inst.uid] || inst.locked || inst.equippedBy) return true;
      var def = SL.World.EQUIP_DEF_BY_ID[inst.defId];
      var rm = SL.DataCore.RARITY_META[def ? def.rarity : 'N'];
      gold += rm.sellGold;
      medals += rm.sellMedal;
      sold++;
      return false;
    });
    if (sold > 0) {
      state.currencies.gold += gold;
      state.currencies.equipMedal += medals;
      scheduleSave();
    }
    return { sold: sold, gold: gold, medals: medals };
  }

  function shouldAutoSell(def) {
    if (!def || state.autoSell === 'off' || def.rarity === 'MR') return false;
    var threshIdx = SL.DataCore.RARITY_IDX[state.autoSell]; // MR=0 .. N=6
    var eqIdx = SL.DataCore.RARITY_IDX[def.rarity];
    return eqIdx >= threshIdx;
  }

  function addDroppedEquip(defId) {
    var def = SL.World.EQUIP_DEF_BY_ID[defId];
    if (!def) return null;
    state.seenEquips[defId] = true;
    if (shouldAutoSell(def) || state.equips.length >= MAX_EQUIPS) {
      var rm = SL.DataCore.RARITY_META[def.rarity];
      state.currencies.gold += rm.sellGold;
      state.currencies.equipMedal += rm.sellMedal;
      return { def: def, autoSold: true, gold: rm.sellGold, medal: rm.sellMedal };
    }
    var inst = createEquipInstance(defId);
    if (state.autoProtectHigh && (def.rarity === 'LR' || def.rarity === 'MR')) inst.locked = true;
    state.equips.push(inst);
    return { def: def, inst: inst, autoSold: false };
  }

  // Awakening ☆1 -> ☆5
  function getAwakenCost(heroId) {
    var hs = state.heroes[heroId];
    if (!hs || hs.awaken >= 5) return null;
    return AWAKEN_COST[hs.awaken];
  }

  function doAwaken(heroId) {
    var hs = state.heroes[heroId];
    if (!hs || hs.awaken >= 5) return { ok: false };
    var cost = AWAKEN_COST[hs.awaken];
    if (state.currencies.awakenCrystal < cost) return { ok: false, reason: 'crystal' };
    state.currencies.awakenCrystal -= cost;
    hs.awaken += 1;
    var def = SL.Units.HERO_BY_ID[heroId];
    var unlocked = hs.awaken === 3 ? def.abilities[1] : hs.awaken === 5 ? def.abilities[2] : null;
    scheduleSave();
    return { ok: true, newAwaken: hs.awaken, unlocked: unlocked };
  }

  // Training Tome Skill Enhancements (4 tome types!)
  function getTrainSkillCost(skillIdx) {
    if (skillIdx === 0) return { tome_element: 4, tome_job: 4 };
    if (skillIdx === 1) return { tome_race: 4, tome_rarity: 4 };
    return { tome_rarity: 5, tome_element: 5, tome_race: 5, tome_job: 5 };
  }

  function doTrainSkill(heroId, skillIdx) {
    var hs = state.heroes[heroId];
    if (!hs || skillIdx < 0 || skillIdx > 2 || hs.trained[skillIdx]) return { ok: false };
    var cost = getTrainSkillCost(skillIdx);
    var ks = Object.keys(cost);
    for (var i = 0; i < ks.length; i++) {
      if ((state.currencies[ks[i]] || 0) < cost[ks[i]]) return { ok: false, reason: 'tome' };
    }
    for (var j = 0; j < ks.length; j++) state.currencies[ks[j]] -= cost[ks[j]];
    hs.trained[skillIdx] = true;
    scheduleSave();
    return { ok: true };
  }

  // Exchange purchase (supports equip, currency & event-exclusive hero recruitment!)
  function buyExchangeItem(item, curKey, qty) {
    qty = SL.Sec.clampInt(qty, 1, 99, 1);
    var totalCost = item.cost * qty;
    if ((state.currencies[curKey] || 0) < totalCost) return { ok: false, msg: '通貨が不足しています' };
    if (item.kind === 'equip' && state.equips.length + qty > MAX_EQUIPS) {
      return { ok: false, msg: '装備所持上限(1000)に達しています' };
    }
    state.currencies[curKey] -= totalCost;
    var recruited = false;
    var shardsAdded = 0;
    if (item.kind === 'hero') {
      var hDef = SL.Units.HERO_BY_ID[item.heroId];
      if (!hDef) return { ok: false, msg: '対象キャラが見つかりません' };
      var rIdx = SL.DataCore.RARITY_IDX[hDef.rarity];
      var perDup = [40, 30, 20, 15, 10, 6, 4][rIdx] || 10;
      for (var hi = 0; hi < qty; hi++) {
        if (!state.heroes[item.heroId]) {
          state.heroes[item.heroId] = makeHeroState(item.heroId);
          recruited = true;
        } else {
          state.heroes[item.heroId].shards += perDup;
          shardsAdded += perDup;
        }
      }
    } else if (item.kind === 'equip') {
      var ed = SL.World.EQUIP_DEF_BY_ID[item.defId];
      for (var i = 0; i < qty; i++) {
        var eInst = createEquipInstance(item.defId);
        if (state.autoProtectHigh && ed && (ed.rarity === 'LR' || ed.rarity === 'MR')) eInst.locked = true;
        state.equips.push(eInst);
        state.seenEquips[item.defId] = true;
      }
    } else if (item.kind === 'currency') {
      state.currencies[item.giveKey] = (state.currencies[item.giveKey] || 0) + item.giveAmt * qty;
    }
    scheduleSave();
    return { ok: true, recruited: recruited, shardsAdded: shardsAdded };
  }

  // Summon (1x = 5 stones, 10x = 50 stones; Normal & Event 6-theme switchable pickup; excludes event-exchange bike heroes!)
  function rollOneSummon(mode, evIdx, guaranteeHigh) {
    state.summonPity += 1;
    var evArea = (mode === 'event') ? (SL.World.EVENT_AREAS[evIdx || 0] || SL.World.EVENT_AREAS[0]) : null;
    var pickupMap = {};
    if (evArea) evArea.pickupIds.forEach(function (id) { pickupMap[id] = 1; });

    // Pity at 50 guarantees unowned UR+ (or UR+ if all owned)
    var forceHigh = state.summonPity >= 50;
    if (forceHigh) state.summonPity = 0;

    var pool = SL.Units.HEROES.filter(function (h) {
      if (h.exchangeOnly) return false;
      if (forceHigh) return SL.DataCore.RARITY_IDX[h.rarity] <= 2; // MR/LR/UR
      if (guaranteeHigh) return SL.DataCore.RARITY_IDX[h.rarity] <= 4; // SR+
      return true;
    });

    if (forceHigh) {
      var unowned = pool.filter(function (h) { return !state.heroes[h.id]; });
      if (unowned.length) pool = unowned;
    }

    var totalW = 0;
    var weights = pool.map(function (h) {
      var w = SL.DataCore.RARITY_META[h.rarity].summonW;
      if (pickupMap[h.id]) w *= 3.0;
      totalW += w;
      return w;
    });

    var r = Math.random() * totalW;
    var chosen = pool[pool.length - 1];
    for (var i = 0; i < pool.length; i++) {
      r -= weights[i];
      if (r <= 0) { chosen = pool[i]; break; }
    }

    var isNew = !state.heroes[chosen.id];
    var shardsGain = 0;
    if (isNew) {
      state.heroes[chosen.id] = makeHeroState(chosen.id);
    } else {
      var rIdx = SL.DataCore.RARITY_IDX[chosen.rarity];
      shardsGain = [40, 30, 20, 15, 10, 6, 4][rIdx] || 5;
      state.heroes[chosen.id].shards += shardsGain;
    }
    var promoted = (!isNew || SL.DataCore.RARITY_IDX[chosen.rarity] <= 3) && (SL.DataCore.RARITY_IDX[chosen.rarity] <= 3 && Math.random() < 0.35);
    return { hero: chosen, isNew: isNew, shards: shardsGain, promoted: promoted };
  }

  function doSummon(mode, count, evIdx) {
    var cost = count === 10 ? 50 : 5;
    if (state.currencies.summonStone < cost) return { ok: false, msg: '召喚石が不足しています' };
    state.currencies.summonStone -= cost;
    var results = [];
    for (var i = 0; i < count; i++) {
      results.push(rollOneSummon(mode, evIdx, count === 10 && i === 9));
    }
    scheduleSave();
    return { ok: true, results: results };
  }

  function getSortedOwnedHeroes() {
    return Object.keys(state.heroes).map(function (id) { return SL.Units.HERO_BY_ID[id]; })
      .filter(Boolean).sort(SL.DataCore.sortHeroes);
  }

  function getSortedEquips() {
    return state.equips.slice().sort(function (a, b) {
      var da = SL.World.EQUIP_DEF_BY_ID[a.defId];
      var db = SL.World.EQUIP_DEF_BY_ID[b.defId];
      return SL.DataCore.sortEquipDefs(da, db);
    });
  }

  function getHomeHints() {
    if (!state) return { canAwaken: false, canSummon: false };
    var p = state.presets4[state.activePreset4] || [];
    var canAwaken = false;
    for (var i = 0; i < p.length; i++) {
      var c = getAwakenCost(p[i]);
      if (c !== null && state.currencies.awakenCrystal >= c) { canAwaken = true; break; }
    }
    return { canAwaken: canAwaken, canSummon: state.currencies.summonStone >= 5 };
  }

  SL.State = {
    MAX_EQUIPS: MAX_EQUIPS,
    MAX_SKILL_RANK: MAX_SKILL_RANK,
    get: function () { return state; },
    init: function () {
      return SL.Storage.load().then(function (res) {
        state = validateAndHydrate(res.data);
        SL.Audio.setVolume(state.settings.bgm, state.settings.se);
        return res.status;
      });
    },
    reset: function () {
      return SL.Storage.wipe().then(function () {
        state = createInitialState();
        SL.Audio.setVolume(state.settings.bgm, state.settings.se);
        return saveNow();
      });
    },
    importFromCode: function (code) {
      var res = SL.Storage.importCode(code);
      if (!res.ok) return res;
      state = validateAndHydrate(res.data);
      SL.Audio.setVolume(state.settings.bgm, state.settings.se);
      saveNow();
      return { ok: true };
    },
    exportToCode: function () { return SL.Storage.exportCode(state); },
    saveNow: saveNow,
    scheduleSave: scheduleSave,
    getEquipByUid: getEquipByUid,
    computeUnitBuild: computeUnitBuild,
    getPartyPower: getPartyPower,
    calcGrowthPotential: calcGrowthPotential,
    getPartyForStage: getPartyForStage,
    rememberPartyForStage: rememberPartyForStage,
    validatePartyForStage: validatePartyForStage,
    equipItem: equipItem,
    unequipSlot: unequipSlot,
    toggleLockEquip: toggleLockEquip,
    bulkSellEquips: bulkSellEquips,
    addDroppedEquip: addDroppedEquip,
    getAwakenCost: getAwakenCost,
    doAwaken: doAwaken,
    getTrainSkillCost: getTrainSkillCost,
    doTrainSkill: doTrainSkill,
    buyExchangeItem: buyExchangeItem,
    doSummon: doSummon,
    getSortedOwnedHeroes: getSortedOwnedHeroes,
    getSortedEquips: getSortedEquips,
    getHomeHints: getHomeHints
  };
})(window.SL = window.SL || {});
