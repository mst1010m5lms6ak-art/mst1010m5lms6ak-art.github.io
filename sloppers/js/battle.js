(function (SL) {
  'use strict';

  // 1x-Speed Snappy ATB Battle Engine
  // - 1 unit acts at a time (NO simultaneous attacks, NO 2x speed, NO battle skip)
  // - Supports 4-hero & 8-hero World Boss simultaneous battles
  // - 3-stack buff/debuff with exact numerical % + multiplicative cross-type stacking
  // - 10 status ailments, BREAK system, multi-hit combos, hit-stop, WAVE infinite scroll
  // - Per-battle non-persistent contribution stats + defeat tip advisor

  var active = null;
  var repeatSession = null;

  function createRepeatSession(stage, partyIds) {
    return {
      stageId: stage.id,
      partyIds: partyIds.slice(),
      totalRuns: 0,
      wins: 0,
      losses: 0,
      gold: 0,
      currencies: {}, // key -> { key, label, amt }
      equips: [],
      autoSoldCount: 0,
      autoSoldGold: 0,
      autoSoldMedals: 0,
      growthMap: {},  // heroId -> { heroId, name, stats: { HP:0.. } }
      rankUps: [],    // { heroId, heroName, skillName, oldRank, newRank }
      newlyUnlocked: []
    };
  }

  function accumulateSession(res) {
    if (!repeatSession) return;
    repeatSession.totalRuns += 1;
    if (res.won) repeatSession.wins += 1; else repeatSession.losses += 1;
    if (res.drops) {
      repeatSession.gold += (res.drops.gold || 0);
      repeatSession.autoSoldCount += (res.drops.autoSoldCount || 0);
      repeatSession.autoSoldGold += (res.drops.autoSoldGold || 0);
      repeatSession.autoSoldMedals += (res.drops.autoSoldMedals || 0);
      (res.drops.currencies || []).forEach(function (c) {
        if (!repeatSession.currencies[c.key]) repeatSession.currencies[c.key] = { key: c.key, label: c.label, amt: 0 };
        repeatSession.currencies[c.key].amt += c.amt;
      });
      (res.drops.equips || []).forEach(function (ed) { repeatSession.equips.push(ed); });
    }
    (res.growthLogs || []).forEach(function (g) {
      if (!repeatSession.growthMap[g.heroId]) repeatSession.growthMap[g.heroId] = { heroId: g.heroId, name: g.name, stats: {} };
      g.gains.forEach(function (x) {
        repeatSession.growthMap[g.heroId].stats[x.stat] = (repeatSession.growthMap[g.heroId].stats[x.stat] || 0) + x.val;
      });
    });
    (res.rankUps || []).forEach(function (ru) {
      var prev = repeatSession.rankUps.find(function (x) { return x.heroName === ru.heroName && x.skillName === ru.skillName; });
      if (prev) prev.newRank = Math.max(prev.newRank, ru.newRank);
      else repeatSession.rankUps.push({ heroId: ru.heroId, heroName: ru.heroName, skillName: ru.skillName, oldRank: ru.oldRank, newRank: ru.newRank });
    });
    (res.newlyUnlocked || []).forEach(function (lbl) {
      if (repeatSession.newlyUnlocked.indexOf(lbl) < 0) repeatSession.newlyUnlocked.push(lbl);
    });
  }

  function buildRepeatSummary() {
    if (!repeatSession || repeatSession.totalRuns < 2) return null;
    var growthLogs = Object.keys(repeatSession.growthMap).map(function (hid) {
      var g = repeatSession.growthMap[hid];
      var gains = SL.DataCore.GROW_KEYS.filter(function (k) { return g.stats[k] > 0; }).map(function (k) { return { stat: k, val: g.stats[k] }; });
      return { heroId: hid, name: g.name, gains: gains };
    }).filter(function (g) { return g.gains.length > 0; });

    var equipsSorted = repeatSession.equips.slice().sort(SL.DataCore.sortEquipDefs);
    var curList = Object.keys(repeatSession.currencies).map(function (k) { return repeatSession.currencies[k]; });
    return {
      totalRuns: repeatSession.totalRuns,
      wins: repeatSession.wins,
      losses: repeatSession.losses,
      gold: repeatSession.gold,
      currencies: curList,
      equips: equipsSorted,
      autoSoldCount: repeatSession.autoSoldCount,
      autoSoldGold: repeatSession.autoSoldGold,
      autoSoldMedals: repeatSession.autoSoldMedals,
      growthLogs: growthLogs,
      rankUps: repeatSession.rankUps.slice(),
      newlyUnlocked: repeatSession.newlyUnlocked.slice()
    };
  }

  function makeCombatant(side, slotIdx, def, build, x, y, scaleStats) {
    var s = build ? build.stats : scaleStats;
    var mods = build ? build.mods : {
      hpPct:0, atkPct:0, defPct:0, intPct:0, resPct:0, spdPct:0, allStatPct:0,
      critAdd:0, avdAdd:0, healPct:0, breakPct:0, breakDmg:0, statusAdd:0,
      multiDmg:0, defIgnore:0, resIgnore:0, dmgCut:0, drain:0, counter:0,
      startAtb:0, startShield:0, startInvuln:0, waveHeal:0, regenTick:0,
      critAtb:0, burnKiller:0, freezeKiller:0, bleedKiller:0, ailmentKiller:0,
      reviveOnce:0, lowHpHeal:0, ailmentHeal:0, startBuff:null,
      allyDmgCut:0, allyCrit:0, allyBreak:0, allyInt:0, allyRes:0, allySpd:0, allyAllStat:0
    };
    var hState = build ? build.hState : null;
    var skills = def.skills.map(function (sk, idx) {
      return Object.assign({}, sk, {
        rank: hState ? (hState.skillRanks[idx] || 1) : 1,
        trained: hState ? !!(hState.trained && hState.trained[idx]) : false
      });
    });

    var u = {
      uid: side + '_' + slotIdx + '_' + def.id,
      side: side,
      slotIdx: slotIdx,
      id: def.id,
      category: def.category,
      spriteIdx: def.spriteIdx,
      name: def.name,
      rarity: def.rarity,
      element: def.element,
      race: def.race,
      job: def.job,
      def: def,
      maxHp: Math.max(10, s.HP),
      hp: Math.max(10, s.HP),
      dispHp: Math.max(10, s.HP),
      trailHp: Math.max(10, s.HP),
      trailDelay: 0,
      baseStats: Object.assign({}, s),
      mods: mods,
      skills: skills,
      cts: skills.map(function () { return 0; }),
      usedSkills: [false, false, false],
      atb: Math.min(85, (mods.startAtb || 0) + Math.random() * 18),
      dispAtb: 0,
      breakMax: side === 'foe' ? (def.category === 'boss' ? (def.breakMax || 12) : 4) : 0,
      breakVal: side === 'foe' ? (def.category === 'boss' ? (def.breakMax || 12) : 4) : 0,
      dispBreak: side === 'foe' ? (def.category === 'boss' ? (def.breakMax || 12) : 4) : 0,
      broken: 0,
      buffs: {},     // key -> { st: 1..3, dur: turns }
      ailments: {},  // id -> { dur: turns }
      alive: true,
      revived: false,
      x: x, y: y, baseX: x, baseY: y,
      anim: 'idle', animTime: Math.random() * 1.2,
      flashTimer: 0, flashColor: '#ffffff',
      knockX: 0, koDissolve: 0,
      // Non-persistent 1-battle contribution counters
      contrib: { dmg: 0, heal: 0, brk: 0 }
    };

    u.dispAtb = u.atb;
    // Apply start-of-battle passives/sets
    if (mods.startBuff) addBuff(u, mods.startBuff.k, mods.startBuff.st, mods.startBuff.dur);
    if (mods.startShield) addBuff(u, 'shield', mods.startShield, 3);
    if (mods.startInvuln) addBuff(u, 'invuln', 1, 1);
    if (u.mods.startBuff && u.mods.startBuff.k === 'invuln' && u.job === 'ナイト') u.ailments.taunt = { dur: 2 };
    return u;
  }

  function addBuff(u, key, stacks, dur) {
    var def = SL.DataCore.BUFF_DEFS[key];
    if (!def) return;
    var cur = u.buffs[key];
    if (!cur) {
      u.buffs[key] = { st: Math.min(3, Math.max(1, stacks || 1)), dur: dur || 2 };
    } else {
      cur.st = Math.min(3, cur.st + Math.max(1, stacks || 1));
      cur.dur = Math.max(cur.dur, dur || 2);
    }
  }

  function getBuffPct(u, key) {
    var b = u.buffs[key];
    if (!b) return 0;
    var def = SL.DataCore.BUFF_DEFS[key];
    return Math.min(def.max, b.st * def.step);
  }

  function effStat(u, stat) {
    var v = u.baseStats[stat];
    if (stat === 'ATK') v *= (1 + getBuffPct(u, 'atkUp') / 100) * (1 - getBuffPct(u, 'atkDown') / 100);
    else if (stat === 'DEF') v *= (1 + getBuffPct(u, 'defUp') / 100) * (1 - getBuffPct(u, 'defDown') / 100);
    else if (stat === 'INT') v *= (1 + getBuffPct(u, 'intUp') / 100) * (1 - getBuffPct(u, 'intDown') / 100);
    else if (stat === 'RES') v *= (1 + getBuffPct(u, 'resUp') / 100) * (1 - getBuffPct(u, 'resDown') / 100);
    else if (stat === 'SPD') {
      v *= (1 + getBuffPct(u, 'spdUp') / 100) * (1 - getBuffPct(u, 'spdDown') / 100);
      if (u.ailments.paralyze) v *= 0.70;
    }
    else if (stat === 'CRIT') return Math.min(95, v + getBuffPct(u, 'critUp'));
    else if (stat === 'AVD') return Math.min(65, v + getBuffPct(u, 'avdUp'));
    return Math.max(1, Math.round(v));
  }

  function heroSlotsLayout(count) {
    if (count <= 4) {
      // 4-hero staggered tactical formation on right side (facing left, baseH=360!)
      return [
        { x: 268, y: 226 },
        { x: 322, y: 244 },
        { x: 276, y: 266 },
        { x: 332, y: 284 }
      ];
    }
    // 8-hero World Boss simultaneous 2-column staggered formation (Front 4 + Back 4)
    return [
      { x: 244, y: 218 }, { x: 254, y: 238 }, { x: 246, y: 260 }, { x: 258, y: 282 },
      { x: 306, y: 224 }, { x: 318, y: 244 }, { x: 308, y: 266 }, { x: 324, y: 286 }
    ];
  }

  function foeSlotsLayout(foeDefs) {
    var hasBoss = foeDefs.some(function (d) { return d.category === 'boss'; });
    if (hasBoss) {
      var out = [];
      var subIdx = 0;
      var subPos = [{ x: 152, y: 226 }, { x: 158, y: 264 }, { x: 142, y: 284 }];
      for (var i = 0; i < foeDefs.length; i++) {
        if (foeDefs[i].category === 'boss') out.push({ x: 86, y: 274 });
        else out.push(subPos[subIdx++ % subPos.length]);
      }
      return out;
    }
    return [
      { x: 118, y: 228 },
      { x: 66,  y: 246 },
      { x: 124, y: 268 },
      { x: 72,  y: 286 }
    ];
  }

  function spawnWave(b, waveIdx) {
    var wSpec = b.stage.waves[waveIdx];
    b.waveIdx = waveIdx;
    b.foes = [];

    if (wSpec.isArenaWave && b.stage.arenaMembers) {
      var aPos = [{ x: 116, y: 226 }, { x: 64, y: 244 }, { x: 108, y: 266 }, { x: 56, y: 284 }];
      var rivalDefs = b.stage.arenaMembers.map(function (m) { return SL.Units.HERO_BY_ID[m.heroId]; });
      var rSyn = SL.DataCore.evalSynergies(rivalDefs);
      b.stage.arenaMembers.forEach(function (am, idx) {
        var build = SL.State.computeUnitBuild(am.heroId, { arenaMember: am, synergyTotals: rSyn.totals });
        var c = makeCombatant('foe', idx, build.def, build, aPos[idx].x, aPos[idx].y, null);
        c.breakMax = 6;
        c.breakVal = 6;
        c.isArenaHero = true;
        b.foes.push(c);
      });
      rebuildWaveCaches(b);
      return;
    }

    var defs = wSpec.foes.map(function (id) {
      return SL.Units.BOSS_BY_ID[id] || SL.Units.ENEMY_BY_ID[id];
    }).filter(Boolean);
    var pos = foeSlotsLayout(defs);
    var st = SL.State.get();

    defs.forEach(function (def, idx) {
      st.seenFoes[def.id] = true;
      var isBoss = def.category === 'boss';
      var hp = Math.round(b.stage.foeHp * (isBoss ? (b.stage.bossHpMul || 2.5) : 1.0));
      var baseS = b.stage.foeStat || 24;
      var m = SL.DataCore.RARITY_META[def.rarity].baseMul;
      var scaleStats = {
        HP: hp,
        ATK: Math.round(baseS * m * (def.job === 'ウィザード' || def.job === 'プリースト' ? 0.65 : 1.05)),
        DEF: Math.round(baseS * m * (def.job === 'ナイト' ? 1.15 : 0.85)),
        INT: Math.round(baseS * m * (def.job === 'ウィザード' || def.job === 'プリースト' ? 1.08 : 0.72)),
        RES: Math.round(baseS * m * (def.job === 'プリースト' ? 1.12 : 0.85)),
        SPD: Math.round((16 + baseS * 0.42) * (isBoss ? 1.08 : 0.96)),
        CRIT: isBoss ? 14 : 8,
        AVD: isBoss ? 6 : 4
      };
      var c = makeCombatant('foe', idx, def, null, pos[idx].x, pos[idx].y, scaleStats);
      if (isBoss) {
        // Boss Skill 3 starts with initial CT so players read the ATB warning & counter with BREAK/buffs!
        if (c.cts.length >= 3) c.cts[2] = (b.stage.mode === 'wb' ? 2 : 1);
      }
      if (isBoss && def.abilities) {
        def.abilities.forEach(function (a) {
          if (a.kind === 'startBuff') addBuff(c, a.val.k, a.val.st, a.val.dur);
          else if (c.mods[a.kind] !== undefined) c.mods[a.kind] += a.val;
        });
        if (c.mods.defPct) c.baseStats.DEF = Math.round(c.baseStats.DEF * (1 + c.mods.defPct / 100));
        if (c.mods.resPct) c.baseStats.RES = Math.round(c.baseStats.RES * (1 + c.mods.resPct / 100));
        if (c.mods.atkPct) c.baseStats.ATK = Math.round(c.baseStats.ATK * (1 + c.mods.atkPct / 100));
        if (c.mods.intPct) c.baseStats.INT = Math.round(c.baseStats.INT * (1 + c.mods.intPct / 100));
      }
      b.foes.push(c);
    });
    rebuildWaveCaches(b);
  }

  function rebuildWaveCaches(b) {
    if (!b) return;
    b.sortedUnits = b.allies.concat(b.foes).sort(function (a, c) { return a.y - c.y; });
    b.timelineDirty = true;
  }

  function unitAnchor(u, isActing) {
    var isBoss = u.category === 'boss';
    var lunge = isActing ? (u.side === 'ally' ? -9 : 9) : 0;
    return {
      x: u.x + lunge,
      centerY: u.y - (isBoss ? 61 : 25),
      mouthY: u.y - (isBoss ? 74 : 29),
      footY: u.y
    };
  }

  function spawnUniqueUlt(actor, sk, targets, hitSpan) {
    var orig = unitAnchor(actor, true);
    var isAllyAoe = (sk.target === 'ally_all');
    var isEnemyAoe = (sk.target === 'all');
    var isFullFormation = isAllyAoe || isEnemyAoe;
    var dur = Math.max(0.76, (hitSpan || 0.38) + 0.38);

    if (isFullFormation) {
      // STRICT: Always lock to full 4-unit formation zone regardless of alive count (1..8)!
      var targetSide = isAllyAoe ? actor.side : (actor.side === 'ally' ? 'foe' : 'ally');
      var z = (targetSide === 'ally') ? SL.UltVfx.ALLY_ZONE : SL.UltVfx.FOE_ZONE;
      spawnVfx({
        kind: 'unique_ult',
        unitId: actor.id,
        isAoe: true,
        side: actor.side,
        x: z.cx,
        y: z.cy,
        footY: z.footY,
        rx: z.rx,
        ry: z.ry,
        fromX: orig.x,
        fromY: orig.mouthY,
        age: 0,
        dur: dur
      });
      return;
    }

    // Single or Range: strictly centered on exact visual sprite centers of hit targets!
    var aliveT = (targets || []).filter(function (u) { return u && u.alive; });
    if (!aliveT.length && targets && targets.length) aliveT = [targets[0]];
    var sx = 0, sy = 0, maxFoot = 0;
    for (var i = 0; i < aliveT.length; i++) {
      var a = unitAnchor(aliveT[i], false);
      sx += a.x;
      sy += a.centerY;
      if (a.footY > maxFoot) maxFoot = a.footY;
    }
    var cnt = Math.max(1, aliveT.length);
    var isRange = (sk.target === 'range');
    spawnVfx({
      kind: 'unique_ult',
      unitId: actor.id,
      isAoe: false,
      side: actor.side,
      x: Math.round(sx / cnt),
      y: Math.round(sy / cnt),
      footY: maxFoot || (actor.y),
      rx: isRange ? 58 : 42,
      ry: isRange ? 40 : 30,
      fromX: orig.x,
      fromY: orig.mouthY,
      age: 0,
      dur: dur
    });
  }

  function start(stage, partyIds, callbacks) {
    if (!callbacks || !callbacks.repeatCount || callbacks.repeatCount <= 1) {
      repeatSession = createRepeatSession(stage, partyIds);
    }
    var heroDefs = partyIds.map(function (id) { return SL.Units.HERO_BY_ID[id]; }).filter(Boolean);
    var syn = SL.DataCore.evalSynergies(heroDefs);
    var hPos = heroSlotsLayout(partyIds.length);
    var allies = [];

    // Aggregate ally-wide aura passives from unlocked abilities
    var aura = { dmgCut:0, crit:0, brk:0, intP:0, resP:0, spdP:0, allP:0 };
    var builds = partyIds.map(function (hid) {
      var bd = SL.State.computeUnitBuild(hid, { synergyTotals: syn.totals });
      aura.dmgCut += bd.mods.allyDmgCut;
      aura.crit += bd.mods.allyCrit;
      aura.brk += bd.mods.allyBreak;
      aura.intP += bd.mods.allyInt;
      aura.resP += bd.mods.allyRes;
      aura.spdP += bd.mods.allySpd;
      aura.allP += bd.mods.allyAllStat;
      return bd;
    });

    builds.forEach(function (bd, idx) {
      bd.stats.HP  = Math.round(bd.stats.HP  * (1 + aura.allP / 100));
      bd.stats.ATK = Math.round(bd.stats.ATK * (1 + aura.allP / 100));
      bd.stats.DEF = Math.round(bd.stats.DEF * (1 + aura.allP / 100));
      bd.stats.INT = Math.round(bd.stats.INT * (1 + (aura.intP + aura.allP) / 100));
      bd.stats.RES = Math.round(bd.stats.RES * (1 + (aura.resP + aura.allP) / 100));
      bd.stats.SPD = Math.round(bd.stats.SPD * (1 + (aura.spdP + aura.allP) / 100));
      bd.stats.CRIT = Math.min(95, bd.stats.CRIT + aura.crit);
      bd.mods.dmgCut += aura.dmgCut;
      bd.mods.breakPct += aura.brk;
      allies.push(makeCombatant('ally', idx, bd.def, bd, hPos[idx].x, hPos[idx].y, null));
    });

    active = {
      stage: stage,
      partyIds: partyIds.slice(),
      synergies: syn.active,
      allies: allies,
      foes: [],
      waveIdx: 0,
      waveCount: stage.waves.length,
      phase: 'atb',      // 'atb' | 'action' | 'wave_scroll' | 'auto_banner' | 'ended'
      paused: false,
      hitStop: 0,
      scrollX: 0,
      scrollLayers: [0, 0, 0, 0], // Independent 4-layer parallax offsets -> ZERO seam/wrap warp!
      scrollTimer: 0,
      autoTimer: 0,
      action: null,      // current executing single-unit action
      banner: null,      // { actor, skill, timer }
      logs: [],          // recent action descriptions ("誰が・どの技で・誰に・何をした")
      vfxQueue: [],      // consumed by SL.Renderer
      fctQueue: [],      // floating combat texts
      callbacks: callbacks || {},
      result: null,
      repeatCount: (callbacks && callbacks.repeatCount) || 1,
      defeatReasons: { burn:0, freeze:0, silence:0, poison:0, highDmg:0 },
      sortedUnits: [],
      timelineCache: [],
      timelineDirty: true,
      timelineTimer: 0
    };

    spawnWave(active, 0);
    pushLog('戦闘開始：' + stage.name + '（WAVE 1/' + active.waveCount + '）');
    SL.Audio.playBgm(stage.mode === 'arena' ? 'arena' : stage.mode === 'wb' ? 'wb' : (stage.mode === 'raid' || stage.waves[0].isBossWave) ? 'boss' : 'battle');
    return active;
  }

  function pushLog(msg, kind) {
    if (!active) return;
    active.logs.unshift({ msg: msg, kind: kind || 'info', t: Date.now() });
    if (active.logs.length > 32) active.logs.length = 32;
  }

  // Natural target-anchored Floating Combat Text (NO artificial overlap spread, NO total-damage summary!)
  function spawnFct(u, text, color, kind, offsetIdx, subLabel) {
    if (!active) return;
    var jx = (Math.random() - 0.5) * 10;
    var jy = (Math.random() - 0.5) * 8;
    var kindLiftY = (kind === 'break' ? 18 : (kind === 'status' || kind === 'buff' || kind === 'debuff' || kind === 'tag') ? 12 : 0);
    active.fctQueue.push({
      x: u.x + jx,
      y: u.y - (u.category === 'boss' ? 84 : 40) - kindLiftY + jy,
      text: text,
      color: color,
      kind: kind || 'dmg',
      subLabel: subLabel || '',
      age: 0,
      dur: kind === 'crit' || kind === 'break' ? 0.86 : 0.74
    });
  }

  function spawnVfx(v) {
    if (!active) return;
    active.vfxQueue.push(v);
  }

  function applyDamage(actor, target, sk, hitIdx, totalHits) {
    if (!target.alive) return { dmg: 0, missed: false };

    // Invulnerability check
    if (target.buffs.invuln) {
      spawnFct(target, '無敵', '#f5d268', 'tag', hitIdx);
      return { dmg: 0, missed: false };
    }

    // Accuracy / Evasion check
    var avd = effStat(target, 'AVD') + (actor.ailments.blind ? 28 : 0);
    if (Math.random() * 100 < Math.min(60, avd)) {
      spawnFct(target, '回避', '#9db8d4', 'tag', hitIdx);
      return { dmg: 0, missed: true };
    }

    var isMag = sk.type === 'mag';
    var off = effStat(actor, isMag ? 'INT' : 'ATK');
    var defStat = effStat(target, isMag ? 'RES' : 'DEF');
    var ignore = isMag ? (actor.mods.resIgnore || 0) : (actor.mods.defIgnore || 0);
    defStat = Math.max(1, defStat * (1 - ignore / 100));

    // Skill Rank multiplier (Rank 1..99: subtle +0.35% per rank -> +34% at Rank 99!)
    var rankMul = 1 + ((sk.rank || 1) - 1) * 0.0035;
    var pow = sk.pow * rankMul;
    if (sk.trained && sk.train && sk.train.kind === 'powUp') pow += sk.train.val;

    // Elemental Matchup
    var elemMul = SL.DataCore.elemMatchup(actor.element, target.element);
    var raw = (off * 2.35 - defStat * 0.72);
    if (raw < off * 0.45) raw = off * 0.45;
    var dmg = raw * pow / Math.max(1, totalHits) * elemMul;

    // World Boss Special Modifiers
    if (active.stage.wbMod && actor.side === 'ally') {
      var wm = active.stage.wbMod;
      if (isMag) dmg *= wm.magMul; else dmg *= wm.physMul;
      if (sk.target === 'range' || sk.target === 'all') dmg *= wm.aoeMul;
    }

    // Multi-hit / Ailment / BREAK modifiers
    if (totalHits >= 2 && actor.mods.multiDmg) dmg *= (1 + actor.mods.multiDmg / 100);
    if (target.ailments.burn && actor.mods.burnKiller) dmg *= (1 + actor.mods.burnKiller / 100);
    if (target.ailments.freeze && actor.mods.freezeKiller) dmg *= (1 + actor.mods.freezeKiller / 100);
    if (target.ailments.bleed && actor.mods.bleedKiller) dmg *= (1 + actor.mods.bleedKiller / 100);
    if (Object.keys(target.ailments).length > 0 && actor.mods.ailmentKiller) dmg *= (1 + actor.mods.ailmentKiller / 100);
    if (target.ailments.burn) dmg *= 1.12;
    if (target.ailments.sleep) { dmg *= 1.25; delete target.ailments.sleep; }
    if (target.ailments.freeze && actor.element === '炎') { dmg *= 1.30; delete target.ailments.freeze; }

    if (target.broken > 0) {
      dmg *= 1.50 * (1 + (actor.mods.breakDmg || 0) / 100);
    }

    // Critical check
    var critRate = effStat(actor, 'CRIT');
    var forceCrit = sk.trained && sk.train && sk.train.kind === 'critGuarantee';
    var isCrit = forceCrit || (Math.random() * 100 < critRate);
    if (isCrit) dmg *= 1.45;

    // Target damage reduction & shield
    var cut = Math.min(60, (target.mods.dmgCut || 0) + getBuffPct(target, 'dmgCut') + Math.round(getBuffPct(target, 'shield') * 0.6));
    dmg *= (1 - cut / 100);
    dmg = Math.max(1, Math.round(dmg * (0.95 + Math.random() * 0.10)));

    target.hp = Math.max(0, target.hp - dmg);
    target.trailDelay = 0.20;
    target.flashTimer = 0.12;
    target.flashColor = isCrit ? '#ffe878' : '#ffffff';
    target.knockX = (target.side === 'foe' ? -4 : 4);
    actor.contrib.dmg += dmg;
    if (target.side === 'ally' && dmg > target.maxHp * 0.35) active.defeatReasons.highDmg++;

    // Drain
    var drainPct = (actor.mods.drain || 0) + (sk.trained && sk.train && sk.train.kind === 'drain' ? sk.train.val : 0);
    if (drainPct > 0 && actor.alive) {
      var dr = Math.max(1, Math.round(dmg * drainPct / 100));
      actor.hp = Math.min(actor.maxHp, actor.hp + dr);
      actor.contrib.heal += dr;
    }

    // Hit FCT & SE (Crisp high-contrast typography without total-damage clutter!)
    var dmgKind = isCrit ? 'crit' : elemMul > 1.05 ? 'weak' : elemMul < 0.95 ? 'resist' : 'dmg';
    var dmgCol = isCrit ? '#ffe458' : elemMul > 1.05 ? '#ff9c48' : elemMul < 0.95 ? '#96aec8' : '#ffffff';
    var subLbl = isCrit ? 'CRIT' : elemMul > 1.05 ? 'WEAK' : '';
    var dmgStr = SL.Fmt ? SL.Fmt.compact(dmg) : String(dmg);
    spawnFct(target, dmgStr, dmgCol, dmgKind, hitIdx, subLbl);
    SL.Audio.playSe(isCrit ? 'crit' : SL.DataCore.ELEMENT_META[actor.element].se, { combo: hitIdx });

    // BREAK reduction (on last hit or distributed)
    if (target.side === 'foe' && target.alive && target.breakMax > 0 && target.broken === 0 && hitIdx === totalHits - 1) {
      var brkDmg = (sk.brk || 1) + (sk.trained && sk.train && sk.train.kind === 'brk' ? sk.train.val : 0);
      if (elemMul > 1.0) brkDmg = Math.ceil(brkDmg * 1.6);
      if (totalHits >= 3) brkDmg += 1;
      brkDmg = Math.max(1, Math.round(brkDmg * (1 + (actor.mods.breakPct || 0) / 100)));
      target.breakVal = Math.max(0, target.breakVal - brkDmg);
      if (target.breakVal === 0) {
        target.broken = 2;
        target.atb = Math.max(0, target.atb - 35);
        actor.contrib.brk += 1;
        spawnFct(target, 'BREAK!', '#64f0ff', 'break', 0);
        var bAnch = unitAnchor(target, false);
        spawnVfx({ kind: 'break_shatter', x: bAnch.x, y: bAnch.centerY, scale: target.category === 'boss' ? 1.55 : 1.05, age: 0, dur: 0.52 });
        spawnVfx({ sheet: 'common', row: 9, x: bAnch.x, y: bAnch.centerY, scale: target.category === 'boss' ? 1.9 : 1.25, age: 0, dur: 0.44 });
        SL.Audio.playSe('break');
        active.hitStop = 0.06;
        active.timelineDirty = true;
        pushLog(actor.name + ' が ' + target.name + ' をBREAKさせた！', 'break');
      }
    }

    if (target.hp <= 0 && target.alive) handleKO(target);
    return { dmg: dmg, isCrit: isCrit, elemMul: elemMul, missed: false };
  }

  function handleKO(u) {
    // Check ally revive-once passive (e.g. Towane)
    if (u.side === 'ally') {
      var reviver = active.allies.find(function (a) { return a.alive && a.mods.reviveOnce && !a.revived; });
      if (reviver) {
        reviver.revived = true;
        u.hp = Math.max(1, Math.round(u.maxHp * reviver.mods.reviveOnce / 100));
        spawnFct(u, '蘇生!', '#76f2a8', 'heal', 0);
        spawnVfx({ sheet: 'common', row: 8, x: u.x, y: u.y - 20, scale: 1.15, age: 0, dur: 0.4 });
        SL.Audio.playSe('heal');
        pushLog(reviver.name + ' の加護で ' + u.name + ' が蘇生！', 'heal');
        return;
      }
    }
    u.alive = false;
    u.atb = 0;
    u.koDissolve = 0.01; // Pixel dissolve animation (ZERO death sprite!)
    if (active) active.timelineDirty = true;
  }

  function tryApplyAilment(actor, target, ailSpec, extraRate) {
    if (!target.alive || !ailSpec) return;
    var rankBonus = ((actor.skills[active.action ? active.action.skillIdx : 0].rank || 1) - 1) * 0.0015;
    var rate = ailSpec.rate + (extraRate || 0) + (actor.mods.statusAdd || 0) / 100 + rankBonus;
    if (target.category === 'boss') rate *= 0.65;
    if (Math.random() < rate) {
      var stDef = SL.DataCore.STATUS_BY_ID[ailSpec.id];
      if (!stDef) return;
      target.ailments[ailSpec.id] = { dur: stDef.dur };
      if (ailSpec.id === 'stun') target.atb = Math.max(0, target.atb - 20);
      spawnFct(target, stDef.name, stDef.color, 'status', 1);
      if (target.side === 'ally' && active.defeatReasons[ailSpec.id] !== undefined) active.defeatReasons[ailSpec.id]++;
      if (actor.mods.ailmentHeal) {
        var team = actor.side === 'ally' ? active.allies : active.foes;
        team.forEach(function (a) {
          if (a.alive) {
            var h = Math.round(a.maxHp * actor.mods.ailmentHeal / 100);
            a.hp = Math.min(a.maxHp, a.hp + h);
            actor.contrib.heal += h;
          }
        });
      }
    }
  }

  function applyHeal(actor, targets, pow, cleanseCnt, isGrandUlt) {
    var intVal = effStat(actor, 'INT');
    var healMul = (1 + (actor.mods.healPct || 0) / 100);
    if (isGrandUlt && (!SL.UltVfx || !SL.UltVfx.hasUnit(actor.id))) {
      var z = actor.side === 'ally' ? SL.UltVfx.ALLY_ZONE : SL.UltVfx.FOE_ZONE;
      spawnVfx({ kind: 'grand_sanctuary', color: (actor.def.ultVfx && actor.def.ultVfx.color) || '#62f2a8', x: z.cx, y: z.cy, footY: z.footY, age: 0, dur: 0.76 });
    }
    targets.forEach(function (t) {
      if (!t.alive) return;
      var amt = Math.round((intVal * 2.2 + t.maxHp * 0.16) * pow * healMul);
      if (t.ailments.bleed) amt = Math.round(amt * 0.65);
      t.hp = Math.min(t.maxHp, t.hp + amt);
      actor.contrib.heal += amt;
      spawnFct(t, '+' + (SL.Fmt ? SL.Fmt.compact(amt) : amt), '#68f2a2', 'heal', 0);
      if (!isGrandUlt) {
        var ta = unitAnchor(t, false);
        spawnVfx({ kind: 'heal_aura', x: ta.x, y: ta.centerY, age: 0, dur: 0.48 });
        spawnVfx({ sheet: 'common', row: 8, x: ta.x, y: ta.centerY, scale: 1.08, age: 0, dur: 0.44 });
      }
      if (cleanseCnt) {
        var keys = Object.keys(t.ailments);
        for (var c = 0; c < Math.min(cleanseCnt, keys.length); c++) delete t.ailments[keys[c]];
      }
    });
    SL.Audio.playSe('heal');
  }

  function beginAction(actor) {
    // Decrement CTs & handle start-of-turn passives/statuses
    for (var c = 0; c < actor.cts.length; c++) if (actor.cts[c] > 0) actor.cts[c]--;
    if (actor.mods.regenTick && actor.alive) {
      var rAmt = Math.max(1, Math.round(actor.maxHp * actor.mods.regenTick / 100));
      actor.hp = Math.min(actor.maxHp, actor.hp + rAmt);
    }
    if (actor.mods.lowHpHeal && actor.hp / actor.maxHp <= 0.38) {
      var lh = Math.max(1, Math.round(actor.maxHp * actor.mods.lowHpHeal / 100));
      actor.hp = Math.min(actor.maxHp, actor.hp + lh);
      spawnFct(actor, '+' + lh, '#68ec9c', 'heal', 0);
    }
    if (actor.buffs.regen && actor.alive) {
      var rg = Math.max(1, Math.round(actor.maxHp * getBuffPct(actor, 'regen') / 100));
      actor.hp = Math.min(actor.maxHp, actor.hp + rg);
      spawnFct(actor, '+' + rg, '#68ec9c', 'heal', 0);
    }

    // BREAK / Freeze / Sleep / Stun / Paralyze skip checks
    if (actor.broken > 0) {
      actor.broken -= 1;
      if (actor.broken === 0) actor.breakVal = actor.breakMax;
      spawnFct(actor, 'BREAK中', '#64e6ff', 'tag', 0);
      endUnitTurn(actor);
      return;
    }
    if (actor.ailments.freeze || actor.ailments.sleep || actor.ailments.stun) {
      var tag = actor.ailments.freeze ? '凍結' : actor.ailments.sleep ? '睡眠' : '気絶';
      spawnFct(actor, tag, '#9ec8f2', 'status', 0);
      endUnitTurn(actor);
      return;
    }
    if (actor.ailments.paralyze && Math.random() < 0.25) {
      spawnFct(actor, '麻痺!', '#e8c438', 'status', 0);
      endUnitTurn(actor);
      return;
    }

    var allies = actor.side === 'ally' ? active.allies : active.foes;
    var foes = actor.side === 'ally' ? active.foes : active.allies;
    var choice = SL.AI.decideAction(actor, allies, foes);
    if (!choice) { endUnitTurn(actor); return; }

    var sk = actor.skills[choice.skillIdx];
    actor.usedSkills[choice.skillIdx] = true;
    actor.cts[choice.skillIdx] = sk.ct || 0;

    // Resolve targets list
    var targets = [];
    if (sk.target === 'self') targets = [actor];
    else if (sk.target === 'ally_one') targets = [choice.target];
    else if (sk.target === 'ally_all') targets = allies.filter(function (u) { return u.alive; });
    else if (sk.target === 'all') targets = foes.filter(function (u) { return u.alive; });
    else if (sk.target === 'range') {
      var aliveF = foes.filter(function (u) { return u.alive; });
      targets = aliveF.slice(0, Math.min(3, aliveF.length));
      if (targets.indexOf(choice.target) < 0 && choice.target.alive) targets[0] = choice.target;
    } else {
      targets = [choice.target];
    }

    var hits = (sk.hits || 1) + (sk.trained && sk.train && sk.train.kind === 'hitsAdd' ? sk.train.val : 0);
    var isUlt = (choice.skillIdx === 2);
    var totalDur = isUlt ? 0.72 : (choice.skillIdx === 1 ? 0.46 : 0.34);
    var hitStart = isUlt ? 0.18 : 0.10;
    var hitSpan = isUlt ? 0.38 : 0.20;

    actor.anim = (isUlt && (actor.category === 'hero' || actor.category === 'boss')) ? 'ultimate' : 'attack';
    actor.animTime = 0;

    active.phase = 'action';
    active.banner = { actor: actor, skill: sk, isUlt: isUlt, timer: totalDur + 0.15 };
    active.action = {
      actor: actor,
      skillIdx: choice.skillIdx,
      sk: sk,
      targets: targets,
      hits: hits,
      hitsDone: 0,
      hitStart: hitStart,
      hitSpan: hitSpan,
      dur: totalDur,
      elapsed: 0,
      cumulDmg: 0,
      isUlt: isUlt,
      hadCrit: false,
      resolvedPost: false
    };

    if (isUlt) {
      var uSe = (SL.UltVfx && SL.UltVfx.getAudioKind) ? SL.UltVfx.getAudioKind(actor.id) : 'ult';
      SL.Audio.playSe(uSe);
    }
    active.timelineDirty = true;
  }

  function fireHit(act) {
    var actor = act.actor;
    var sk = act.sk;
    var hi = act.hitsDone;
    var isFirst = (hi === 0);
    var isLast = (hi === act.hits - 1);
    var actorAnch = unitAnchor(actor, true);
    var hasUniqueUlt = !!(act.isUlt && SL.UltVfx && SL.UltVfx.hasUnit(actor.id));

    if (sk.type === 'heal') {
      if (isFirst) {
        var rankMul = 1 + ((sk.rank || 1) - 1) * 0.003;
        var cleanse = (sk.cleanse || 0) + (sk.trained && sk.train && sk.train.kind === 'cleanse' ? sk.train.val : 0);
        var isGrandHeal = !!(act.isUlt && sk.target === 'ally_all');
        if (act.isUlt) {
          spawnVfx({ kind: 'ult_cast', color: (actor.def.ultVfx && actor.def.ultVfx.color) || '#62f2a8', x: actorAnch.x, y: actorAnch.footY, isBoss: actor.category === 'boss', age: 0, dur: 0.54 });
          if (hasUniqueUlt) spawnUniqueUlt(actor, sk, act.targets, act.hitSpan);
        }
        applyHeal(actor, act.targets, sk.pow * rankMul, cleanse, isGrandHeal);
        if (sk.buff) act.targets.forEach(function (t) { if (t.alive) addBuff(t, sk.buff.k, sk.buff.st, sk.buff.dur); });
        if (sk.buff2) act.targets.forEach(function (t) { if (t.alive) addBuff(t, sk.buff2.k, sk.buff2.st, sk.buff2.dur); });
        if (sk.trained && sk.train && sk.train.kind === 'buffExtra') {
          act.targets.forEach(function (t) { if (t.alive) addBuff(t, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur); });
        }
        if (sk.trained && sk.train && sk.train.kind === 'atbAll') {
          act.targets.forEach(function (t) { if (t.alive) t.atb = Math.min(99, t.atb + sk.train.val); });
        }
        pushLog(actor.name + ' の「' + sk.name + '」で味方を回復！', 'heal');
      }
      return;
    }

    if (sk.type === 'buff') {
      if (isFirst) {
        var isGrandBuff = !!(act.isUlt && sk.target === 'ally_all');
        if (act.isUlt && hasUniqueUlt) {
          spawnVfx({ kind: 'ult_cast', color: (actor.def.ultVfx && actor.def.ultVfx.color) || '#f6d260', x: actorAnch.x, y: actorAnch.footY, isBoss: actor.category === 'boss', age: 0, dur: 0.54 });
          spawnUniqueUlt(actor, sk, act.targets, act.hitSpan);
        } else if (isGrandBuff) {
          var gz = actor.side === 'ally' ? SL.UltVfx.ALLY_ZONE : SL.UltVfx.FOE_ZONE;
          spawnVfx({ kind: 'grand_sanctuary', color: '#f6d260', x: gz.cx, y: gz.cy, footY: gz.footY, age: 0, dur: 0.72 });
        }
        act.targets.forEach(function (t) {
          if (!t.alive) return;
          if (sk.buff) addBuff(t, sk.buff.k, sk.buff.st, sk.buff.dur);
          if (sk.buff2) addBuff(t, sk.buff2.k, sk.buff2.st, sk.buff2.dur);
          if (sk.trained && sk.train && sk.train.kind === 'buffExtra') addBuff(t, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur);
          if (sk.trained && sk.train && sk.train.kind === 'cleanse') {
            var ks = Object.keys(t.ailments);
            if (ks.length) delete t.ailments[ks[0]];
          }
          if (!isGrandBuff) {
            var tb = unitAnchor(t, false);
            spawnVfx({ kind: 'buff_aura', color: '#f6d260', x: tb.x, y: tb.centerY, age: 0, dur: 0.46 });
            spawnVfx({ sheet: 'common', row: 6, x: tb.x, y: tb.centerY, scale: 1.12, age: 0, dur: 0.44 });
          }
          if (sk.buff) spawnFct(t, SL.DataCore.BUFF_DEFS[sk.buff.k].label, '#f8dc68', 'buff', 0);
        });
        if (sk.ailmentSelf) {
          actor.ailments[sk.ailmentSelf] = { dur: 2 };
          spawnFct(actor, SL.DataCore.STATUS_BY_ID[sk.ailmentSelf].name, '#eb7a3a', 'buff', 1);
        }
        if (sk.trained && sk.train) {
          if (sk.train.kind === 'allyBuff') {
            (actor.side === 'ally' ? active.allies : active.foes).forEach(function (a) {
              if (a.alive) addBuff(a, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur);
            });
          } else if (sk.train.kind === 'buffSelf') {
            addBuff(actor, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur);
          } else if (sk.train.kind === 'atbBoost') {
            actor.atb = Math.min(99, actor.atb + sk.train.val);
          } else if (sk.train.kind === 'atbAll') {
            (actor.side === 'ally' ? active.allies : active.foes).forEach(function (a) { if (a.alive) a.atb = Math.min(99, a.atb + sk.train.val); });
          } else if (sk.train.kind === 'healAll') {
            (actor.side === 'ally' ? active.allies : active.foes).forEach(function (a) {
              if (a.alive) {
                var h = Math.round(a.maxHp * sk.train.val / 100);
                a.hp = Math.min(a.maxHp, a.hp + h);
                spawnFct(a, '+' + (SL.Fmt ? SL.Fmt.compact(h) : h), '#68f2a2', 'heal', 0);
              }
            });
          }
        }
        SL.Audio.playSe('buff');
        pushLog(actor.name + ' が「' + sk.name + '」を発動！', 'buff');
      }
      return;
    }

    // Offensive Hit:
    // - ALL 90 Skill-3 units (H01..H60 + B01..B30) render their 100% unique choreography via SL.UltVfx!
    // - All 'all' / 'ally_all' skills lock strictly to full 4-unit formation zone regardless of alive count!
    // - Skill 1..2 use exact sprite-center coordinates (0px drift on bosses & lunging units!).
    var elemMeta = SL.DataCore.ELEMENT_META[actor.element];
    var elemRow = elemMeta.vfxRow;
    var uv = act.isUlt ? actor.def.ultVfx : null;
    var scopeScale = sk.target === 'all' ? 1.32 : sk.target === 'range' ? 1.16 : 1.04;

    if (act.isUlt && isFirst) {
      spawnVfx({ kind: 'ult_cast', color: (uv && uv.color) || elemMeta.color, x: actorAnch.x, y: actorAnch.footY, isBoss: actor.category === 'boss', age: 0, dur: 0.54 });
      if (hasUniqueUlt) {
        spawnUniqueUlt(actor, sk, act.targets, act.hitSpan);
      }
    }

    act.targets.forEach(function (t, ti) {
      if (!t.alive) return;
      var tAnch = unitAnchor(t, false);
      var ox = (hi % 3 - 1) * 6;
      var oy = (hi % 2 === 0 ? -4 : 4);
      if (hasUniqueUlt) {
        // Unique Skill-3 art carries the full signature visual; add crisp hit sparks at exact visual center!
        spawnVfx({ kind: 'impact_burst', color: (uv && uv.color) || elemMeta.color, x: tAnch.x + ox, y: tAnch.centerY + oy, maxR: t.category === 'boss' ? 32 : 20, age: 0, dur: 0.24 });
        spawnVfx({ kind: 'sparks', color: (uv && uv.color) || '#ffe87c', x: tAnch.x + ox, y: tAnch.centerY + oy, count: 6, seed: hi * 17 + ti * 11, age: 0, dur: 0.30 });
      } else {
        if (isFirst) {
          spawnVfx({ kind: 'beam_trail', color: elemMeta.color, x: tAnch.x, y: tAnch.centerY, fromX: actorAnch.x, fromY: actorAnch.centerY, age: 0, dur: 0.22 });
          spawnVfx({ kind: 'ground_ring', color: elemMeta.color, x: tAnch.x, y: tAnch.footY, maxR: t.category === 'boss' ? 42 : 24, age: 0, dur: 0.34 });
        }
        spawnVfx({ sheet: 'common', row: elemRow, x: tAnch.x + ox, y: tAnch.centerY + oy, scale: scopeScale * (t.category === 'boss' ? 1.42 : 1.06), age: 0, dur: 0.32 });
        spawnVfx({ kind: 'impact_burst', color: elemMeta.color, x: tAnch.x + ox, y: tAnch.centerY + oy, maxR: t.category === 'boss' ? 32 : 20, age: 0, dur: 0.22 });
        spawnVfx({ kind: 'sparks', color: elemMeta.color, x: tAnch.x + ox, y: tAnch.centerY + oy, count: 6, seed: hi * 9 + ti * 5, age: 0, dur: 0.28 });
      }
      var res = applyDamage(actor, t, sk, hi, act.hits);
      act.cumulDmg += res.dmg;
      if (res.isCrit) act.hadCrit = true;

      // Apply ailments/debuffs on final hit
      if (isLast && t.alive) {
        var extraR = (sk.trained && sk.train && sk.train.kind === 'ailmentRate') ? sk.train.val : 0;
        if (sk.ailment) tryApplyAilment(actor, t, sk.ailment, extraR);
        if (sk.trained && sk.train && sk.train.kind === 'ailmentAdd') tryApplyAilment(actor, t, sk.train.ailment, 0);
        if (sk.debuff && Math.random() < (sk.trained && sk.train && sk.train.kind === 'debuffBonus' ? 1.0 : (sk.debuff.rate || 0.75))) {
          addBuff(t, sk.debuff.k, sk.debuff.st, sk.debuff.dur);
          spawnVfx({ kind: 'debuff_aura', x: tAnch.x, y: tAnch.centerY, age: 0, dur: 0.38 });
          spawnVfx({ sheet: 'common', row: 7, x: tAnch.x, y: tAnch.centerY, scale: 0.96, age: 0, dur: 0.34 });
          spawnFct(t, SL.DataCore.BUFF_DEFS[sk.debuff.k].label, '#b49cf6', 'debuff', 2);
          SL.Audio.playSe('debuff');
        }
        if (sk.debuff2 && Math.random() < (sk.debuff2.rate || 0.75)) {
          addBuff(t, sk.debuff2.k, sk.debuff2.st, sk.debuff2.dur);
        }
        if (sk.trained && sk.train && sk.train.kind === 'debuffAdd' && Math.random() < (sk.train.debuff.rate || 0.8)) {
          addBuff(t, sk.train.debuff.k, sk.train.debuff.st, sk.train.debuff.dur);
          spawnFct(t, SL.DataCore.BUFF_DEFS[sk.train.debuff.k].label, '#b49cf6', 'debuff', 2);
        }
      }
    });

    // Crisp 3-4 frame Hit-stop on heavy/crit/ult final hit (NO screen shake!)
    if (isLast && act.isUlt) active.hitStop = 0.055;
    else if (isLast && act.hadCrit) active.hitStop = 0.032;

    // Post-action secondary effects (NO cumulative total damage FCT!)
    if (isLast) {
      if (act.hadCrit && actor.mods.critAtb) actor.atb = Math.min(99, actor.atb + actor.mods.critAtb);
      if (sk.buffSelf) addBuff(actor, sk.buffSelf.k, sk.buffSelf.st, sk.buffSelf.dur);
      if (sk.buffSelf2) addBuff(actor, sk.buffSelf2.k, sk.buffSelf2.st, sk.buffSelf2.dur);
      if (sk.buffAll) (actor.side === 'ally' ? active.allies : active.foes).forEach(function (a) { if (a.alive) addBuff(a, sk.buffAll.k, sk.buffAll.st, sk.buffAll.dur); });
      if (sk.healParty) applyHeal(actor, (actor.side === 'ally' ? active.allies : active.foes).filter(function (a) { return a.alive; }), sk.healParty, 1);

      // Training bonus secondary triggers
      if (sk.trained && sk.train) {
        var team = actor.side === 'ally' ? active.allies : active.foes;
        if (sk.train.kind === 'buffSelf') addBuff(actor, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur);
        else if (sk.train.kind === 'allyBuff') team.forEach(function (a) { if (a.alive) addBuff(a, sk.train.buff.k, sk.train.buff.st, sk.train.buff.dur); });
        else if (sk.train.kind === 'atbBoost') actor.atb = Math.min(99, actor.atb + sk.train.val);
        else if (sk.train.kind === 'healSelf') {
          var hs = Math.round(actor.maxHp * sk.train.val / 100);
          actor.hp = Math.min(actor.maxHp, actor.hp + hs);
          spawnFct(actor, '+' + hs, '#68ec9c', 'heal', 0);
        } else if (sk.train.kind === 'healLowest') {
          var low = team.filter(function (a) { return a.alive; }).sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); })[0];
          if (low) {
            var hl = Math.round(low.maxHp * sk.train.val / 100);
            low.hp = Math.min(low.maxHp, low.hp + hl);
            spawnFct(low, '+' + hl, '#68ec9c', 'heal', 0);
          }
        } else if (sk.train.kind === 'healAll') {
          team.forEach(function (a) { if (a.alive) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * sk.train.val / 100)); });
        }
      }

      var tgtLabel = act.targets.length > 1 ? (act.targets[0].name + '他' + (act.targets.length - 1) + '体') : act.targets[0].name;
      pushLog(actor.name + ' の「' + sk.name + '」→ ' + tgtLabel + ' に計' + act.cumulDmg + 'ダメ' + (act.hits > 1 ? '(' + act.hits + '連撃)' : ''), act.isUlt ? 'ult' : 'atk');

      // Counter-attack trigger on primary target
      var pri = act.targets[0];
      if (pri && pri.alive && pri.mods.counter && actor.alive && Math.random() < 0.35) {
        var cDmg = Math.max(1, Math.round(effStat(pri, 'ATK') * 1.15 * pri.mods.counter));
        actor.hp = Math.max(0, actor.hp - cDmg);
        actor.flashTimer = 0.10;
        spawnFct(actor, '反撃 ' + cDmg, '#ffa858', 'dmg', 0);
        if (actor.hp <= 0) handleKO(actor);
      }
    }
  }

  function endUnitTurn(u) {
    // End-of-turn DoTs (poison / burn / bleed)
    if (u.alive) {
      if (u.ailments.poison) {
        var pd = Math.max(1, Math.round(u.maxHp * 0.07));
        u.hp = Math.max(0, u.hp - pd);
        spawnFct(u, '毒 -' + pd, '#c878f4', 'status', 0);
      }
      if (u.ailments.burn && u.hp > 0) {
        var bd = Math.max(1, Math.round(u.maxHp * 0.06));
        u.hp = Math.max(0, u.hp - bd);
        spawnFct(u, '火傷 -' + bd, '#f48642', 'status', 1);
      }
      if (u.ailments.bleed && u.hp > 0) {
        var bl = Math.max(1, Math.round(u.maxHp * 0.05));
        u.hp = Math.max(0, u.hp - bl);
        spawnFct(u, '出血 -' + bl, '#e25c6c', 'status', 2);
      }
      if (u.hp <= 0) handleKO(u);
    }

    // Tick durations
    Object.keys(u.buffs).forEach(function (k) {
      u.buffs[k].dur -= 1;
      if (u.buffs[k].dur <= 0) delete u.buffs[k];
    });
    Object.keys(u.ailments).forEach(function (k) {
      u.ailments[k].dur -= 1;
      if (u.ailments[k].dur <= 0) delete u.ailments[k];
    });

    u.atb = 0;
    u.anim = 'idle';
    active.action = null;

    // Check victory / defeat / next wave
    var anyAlly = active.allies.some(function (a) { return a.alive; });
    var anyFoe = active.foes.some(function (f) { return f.alive; });

    if (!anyAlly) {
      finishBattle(false);
    } else if (!anyFoe) {
      if (active.waveIdx + 1 < active.waveCount) {
        // Trigger infinite rightward scroll WAVE transition!
        active.phase = 'wave_scroll';
        active.scrollTimer = 0;
        active.allies.forEach(function (a) {
          if (a.alive) {
            a.anim = 'walk';
            if (a.mods.waveHeal) {
              var wh = Math.round(a.maxHp * a.mods.waveHeal / 100);
              a.hp = Math.min(a.maxHp, a.hp + wh);
              spawnFct(a, '+' + wh, '#68ec9c', 'heal', 0);
            }
          }
        });
        pushLog('WAVE ' + (active.waveIdx + 1) + ' 突破！ 次の群れへ進軍…', 'wave');
      } else {
        finishBattle(true);
      }
    } else {
      active.phase = 'atb';
    }
  }

  function buildDefeatTip() {
    var r = active.defeatReasons;
    if (r.burn >= 2) return '対策ヒント：火傷ダメージが大きい。異常解除できるプリーストや水属性編成が有効。';
    if (r.freeze >= 2) return '対策ヒント：凍結で動きを止められた。炎属性攻撃や状態異常解除役を組み込もう。';
    if (r.silence >= 2) return '対策ヒント：沈黙で主力技を封じられた。異常解除役か物理技1の強いキャラが有効。';
    if (r.poison >= 2) return '対策ヒント：毒の継続ダメージが蓄積。回復＆異常解除役を編成すると安定する。';
    if (active.stage.mode === 'wb') return '対策ヒント：ワールドボスの有利条件（物理/魔法/範囲全体）に合わせた8人編成で挑もう。';
    return '対策ヒント：一つ前のステージを周回してランダム成長＆装備セットを整えると突破しやすい。';
  }

  function finishBattle(won) {
    var st = SL.State.get();
    var stage = active.stage;
    var growthLogs = [];
    var rankUps = [];
    var newlyUnlocked = [];
    var drops = { gold: 0, currencies: [], equips: [], autoSoldCount: 0, autoSoldGold: 0, autoSoldMedals: 0 };

    if (won) {
      var isFirst = !st.cleared[stage.id];
      if (stage.mode !== 'arena') st.cleared[stage.id] = true;
      newlyUnlocked = SL.World.getNewlyUnlockedLabels(stage.id, isFirst);

      // 1. Random Stat Growth ONLY in Main & Event (Disabled in Arena / Raid / WB / Training!)
      var allowGrowth = SL.World.isGrowthStage(stage);
      active.allies.forEach(function (a) {
        var hs = st.heroes[a.id];
        if (!hs) return;
        if (allowGrowth) {
          var gList = [];
          // HP (+1..5)
          var curHP = a.def.base.HP + hs.grow.HP;
          var gapHP = stage.capHP - curHP;
          if (gapHP > 0) {
            var ratioHP = Math.min(1, gapHP / Math.max(40, stage.capHP * 0.45));
            var probHP = 0.24 * (0.14 + 0.86 * Math.pow(ratioHP, 1.35));
            if (Math.random() < probHP) {
              var gainHP = Math.min(gapHP, 1 + Math.floor(Math.random() * 5));
              hs.grow.HP += gainHP;
              gList.push({ stat: 'HP', val: gainHP });
            }
          }
          // ATK, DEF, INT, RES, SPD (+1 each, low probability, rarer near cap)
          ['ATK', 'DEF', 'INT', 'RES', 'SPD'].forEach(function (k) {
            var cur = a.def.base[k] + hs.grow[k];
            var gap = stage.capStat - cur;
            if (gap > 0) {
              var ratio = Math.min(1, gap / Math.max(10, stage.capStat * 0.45));
              var prob = 0.16 * (0.14 + 0.86 * Math.pow(ratio, 1.4));
              if (Math.random() < prob) {
                hs.grow[k] += 1;
                gList.push({ stat: k, val: 1 });
              }
            }
          });
          if (gList.length) {
            growthLogs.push({ heroId: a.id, name: a.name, gains: gList });
            SL.Audio.playSe('growth');
          }
        }

        // 2. Low-probability Skill Rank Up (1..99, harder at higher ranks)
        for (var si = 0; si < 3; si++) {
          if (!a.usedSkills[si]) continue;
          var curRk = hs.skillRanks[si] || 1;
          if (curRk < SL.State.MAX_SKILL_RANK) {
            var rkProb = 0.08 * Math.pow(1 - (curRk - 1) / 105, 1.8) + 0.006;
            if (Math.random() < rkProb) {
              hs.skillRanks[si] = curRk + 1;
              rankUps.push({ heroId: a.id, heroName: a.name, skillName: a.def.skills[si].name, oldRank: curRk, newRank: curRk + 1 });
            }
          }
        }
      });

      // 3. Currencies & Drops
      var gold = Math.round((stage.goldMin || 100) * (0.9 + Math.random() * 0.25));
      st.currencies.gold += gold;
      drops.gold = gold;

      function giveCur(key, label, amt) {
        if (!amt) return;
        st.currencies[key] = (st.currencies[key] || 0) + amt;
        drops.currencies.push({ key: key, label: label, amt: amt });
      }
      if (stage.riftMedal) giveCur('riftMedal', '異界メダル', stage.riftMedal);
      if (stage.eventCur) giveCur(stage.eventCur, SL.World.EVENT_AREAS[stage.eventIdx].curName, stage.eventCurAmt);
      if (stage.arenaCoin) giveCur('arenaCoin', '闘技場メダル', stage.arenaCoin);
      if (stage.raidCrest) giveCur('raidCrest', 'レイド勲章', stage.raidCrest);
      if (stage.wbCore) giveCur('wbCore', '星界核', stage.wbCore);
      if (stage.tomeKey) {
        var ax = SL.World.TRAIN_AXES.find(function (x) { return x.tomeKey === stage.tomeKey; });
        giveCur(stage.tomeKey, ax ? ax.tomeName : '鍛錬の書', stage.tomeAmt);
      }
      if (stage.awakenDrop && Math.random() < 0.75) giveCur('awakenCrystal', '覚醒結晶', stage.awakenDrop);

      // Summon Stones: probabilistic 1..3 per clear + first clear bonus!
      var stones = 0;
      if (Math.random() < (stage.stoneChance || 0.48)) stones += 1 + Math.floor(Math.random() * 3);
      if (isFirst && stage.firstStone) stones += stage.firstStone;
      if (stones > 0) giveCur('summonStone', '召喚石', stones);

      // Equipment Drops (1..2 items)
      if (stage.dropSetId && stage.dropRars && stage.dropRars.length) {
        var dropCnt = (Math.random() < 0.35 || stage.mode === 'raid' || stage.mode === 'wb') ? 2 : 1;
        for (var di = 0; di < dropCnt; di++) {
          var rar = stage.dropRars[Math.floor(Math.random() * stage.dropRars.length)];
          var slotIdx = Math.floor(Math.random() * 4);
          var defId = stage.dropSetId + '_' + rar + '_' + slotIdx;
          if (!SL.World.EQUIP_DEF_BY_ID[defId]) {
            var alt = SL.World.getEquipDefsBySet(stage.dropSetId);
            if (alt.length) defId = alt[Math.floor(Math.random() * alt.length)].id;
          }
          var eqRes = SL.State.addDroppedEquip(defId);
          if (eqRes) {
            if (eqRes.autoSold) {
              drops.autoSoldCount += 1;
              drops.autoSoldGold += eqRes.gold;
              drops.autoSoldMedals += eqRes.medal;
            } else {
              drops.equips.push(eqRes.def);
            }
          }
        }
      }

      SL.State.scheduleSave();
      SL.Audio.playSe('victory');
    } else {
      SL.Audio.playSe('defeat');
    }

    active.result = {
      won: won,
      stage: stage,
      growthLogs: growthLogs,
      rankUps: rankUps,
      newlyUnlocked: newlyUnlocked,
      drops: drops,
      defeatTip: won ? '' : buildDefeatTip(),
      repeatCount: active.repeatCount,
      repeatSummary: null
    };
    accumulateSession(active.result);

    // Auto-repeat check: if won AND autoRepeat is still ON AND not Arena -> brief banner then auto-restart!
    // If user turned OFF autoRepeat during battle (or lost) -> attach repeatSummary if >=2 runs & show Result!
    if (won && st.autoRepeat && stage.mode !== 'arena') {
      active.phase = 'auto_banner';
      active.autoTimer = 0.72;
      if (active.callbacks.onUpdate) active.callbacks.onUpdate();
    } else {
      active.result.repeatSummary = buildRepeatSummary();
      active.phase = 'ended';
      if (won) SL.Audio.playBgm('victory');
      if (active.callbacks.onEnd) active.callbacks.onEnd(active.result);
    }
  }

  // Predict upcoming 8 turns with Enemy Skill-3 warning flag (cached for thermal efficiency!)
  function getTimeline(limit) {
    if (!active) return [];
    var lim = limit || 8;
    if (!active.timelineDirty && active.timelineCache && active.timelineCache.length) {
      return active.timelineCache;
    }
    var sim = [];
    var aList = active.allies, fList = active.foes;
    for (var ai = 0; ai < aList.length; ai++) {
      var au = aList[ai];
      if (!au.alive) continue;
      sim.push({ u: au, atb: au.atb, spd: Math.max(6, effStat(au, 'SPD')), warnUlt: false });
    }
    for (var fi = 0; fi < fList.length; fi++) {
      var fu = fList[fi];
      if (!fu.alive) continue;
      sim.push({
        u: fu,
        atb: fu.atb,
        spd: Math.max(6, effStat(fu, 'SPD')),
        warnUlt: (fu.skills.length >= 3 && fu.cts[2] === 0 && !fu.ailments.silence)
      });
    }
    var list = [];
    for (var n = 0; n < lim && sim.length; n++) {
      var minT = 9999, pick = null;
      for (var i = 0; i < sim.length; i++) {
        var rem = Math.max(0, 100 - sim[i].atb) / sim[i].spd;
        if (rem < minT) { minT = rem; pick = sim[i]; }
      }
      if (!pick) break;
      for (var j = 0; j < sim.length; j++) sim[j].atb += sim[j].spd * minT;
      list.push({ unit: pick.u, warnUlt: pick.warnUlt });
      pick.atb = 0;
    }
    active.timelineCache = list;
    active.timelineDirty = false;
    active.timelineTimer = 0;
    return list;
  }

  function updateUnitVisual(u, dt) {
    u.animTime += dt;
    if (u.flashTimer > 0) u.flashTimer = Math.max(0, u.flashTimer - dt);
    if (Math.abs(u.knockX) > 0.1) u.knockX *= 0.80; else u.knockX = 0;
    if (!u.alive && u.koDissolve > 0 && u.koDissolve < 1) u.koDissolve = Math.min(1, u.koDissolve + dt * 3.4);

    // Smooth 60fps HP fill + Delayed White/Gold Damage Trail Bar!
    u.dispHp += (u.hp - u.dispHp) * Math.min(1, dt * 16);
    if (Math.abs(u.hp - u.dispHp) < 0.5) u.dispHp = u.hp;
    if (u.trailHp > u.hp) {
      if (u.trailDelay > 0) {
        u.trailDelay = Math.max(0, u.trailDelay - dt);
      } else {
        var drainRate = Math.max(u.maxHp * 0.45, (u.trailHp - u.hp) * 4.8);
        u.trailHp = Math.max(u.hp, u.trailHp - drainRate * dt);
      }
    } else {
      u.trailHp = u.hp;
      u.trailDelay = 0;
    }

    // Smooth 60fps ATB & BREAK bar interpolation
    if (u.atb < u.dispAtb - 30) {
      u.dispAtb += (u.atb - u.dispAtb) * Math.min(1, dt * 22);
    } else {
      u.dispAtb += (u.atb - u.dispAtb) * Math.min(1, dt * 15);
    }
    if (Math.abs(u.atb - u.dispAtb) < 0.2) u.dispAtb = u.atb;
    u.dispBreak += (u.breakVal - u.dispBreak) * Math.min(1, dt * 14);
    if (Math.abs(u.breakVal - u.dispBreak) < 0.05) u.dispBreak = u.breakVal;
  }

  function tick(dt) {
    if (!active || active.paused || active.phase === 'ended') return;
    dt = Math.min(0.05, dt);

    // Zero-allocation iteration over allies & foes (thermal friendly!)
    var aArr = active.allies, fArr = active.foes;
    for (var i = 0; i < aArr.length; i++) updateUnitVisual(aArr[i], dt);
    for (var j = 0; j < fArr.length; j++) updateUnitVisual(fArr[j], dt);

    // Hit-stop micro-freeze (weight without screen shake!)
    if (active.hitStop > 0) {
      active.hitStop = Math.max(0, active.hitStop - dt);
      return;
    }

    if (active.banner) {
      active.banner.timer -= dt;
      if (active.banner.timer <= 0) active.banner = null;
    }

    if (active.phase === 'wave_scroll') {
      active.scrollTimer += dt;
      // Independent 4-layer rightward infinite parallax ONLY while party is walking! (ZERO warp!)
      var dx = dt * 170;
      active.scrollX += dx;
      var speeds = [0.06, 0.28, 0.58, 1.00];
      for (var li = 0; li < 4; li++) {
        active.scrollLayers[li] = (active.scrollLayers[li] + dx * speeds[li]) % 384;
      }
      if (active.scrollTimer >= 0.72) {
        spawnWave(active, active.waveIdx + 1);
        for (var ai2 = 0; ai2 < aArr.length; ai2++) {
          if (aArr[ai2].alive) { aArr[ai2].anim = 'idle'; aArr[ai2].atb = Math.min(90, aArr[ai2].atb + 18); }
        }
        active.phase = 'atb';
        pushLog('WAVE ' + (active.waveIdx + 1) + '/' + active.waveCount + ' 遭遇！', 'wave');
        if (active.callbacks.onUpdate) active.callbacks.onUpdate();
      }
      return;
    }

    if (active.phase === 'auto_banner') {
      active.autoTimer -= dt;
      if (active.autoTimer <= 0) {
        if (SL.State.get().autoRepeat) {
          var nextCount = active.repeatCount + 1;
          var stg = active.stage, pIds = active.partyIds, cbs = active.callbacks;
          cbs.repeatCount = nextCount;
          start(stg, pIds, cbs);
          if (cbs.onAutoRestart) cbs.onAutoRestart(nextCount);
        } else {
          if (active.result) active.result.repeatSummary = buildRepeatSummary();
          active.phase = 'ended';
          if (active.result && active.result.won) SL.Audio.playBgm('victory');
          if (active.callbacks.onEnd) active.callbacks.onEnd(active.result);
        }
      }
      return;
    }

    if (active.phase === 'action' && active.action) {
      var act = active.action;
      act.elapsed += dt;
      // Fire staggered multi-hits
      while (act.hitsDone < act.hits) {
        var trig = act.hitStart + (act.hits === 1 ? 0 : (act.hitsDone / (act.hits - 1)) * act.hitSpan);
        if (act.elapsed >= trig) {
          fireHit(act);
          act.hitsDone++;
          if (active.callbacks.onUpdate) active.callbacks.onUpdate();
        } else {
          break;
        }
      }
      if (act.elapsed >= act.dur) {
        endUnitTurn(act.actor);
        active.timelineDirty = true;
        if (active.callbacks.onUpdate) active.callbacks.onUpdate();
      }
      return;
    }

    if (active.phase === 'atb') {
      // Advance ATB smoothly at brisk 1x speed until 1 unit hits 100
      var ready = null;
      for (var k1 = 0; k1 < aArr.length; k1++) {
        var ca = aArr[k1];
        if (!ca.alive) continue;
        ca.atb += (34 + effStat(ca, 'SPD') * 1.65) * dt;
        if (ca.atb >= 100 && (!ready || ca.atb > ready.atb)) ready = ca;
      }
      for (var k2 = 0; k2 < fArr.length; k2++) {
        var cf = fArr[k2];
        if (!cf.alive) continue;
        cf.atb += (34 + effStat(cf, 'SPD') * 1.65) * dt;
        if (cf.atb >= 100 && (!ready || cf.atb > ready.atb)) ready = cf;
      }
      active.timelineTimer += dt;
      if (active.timelineTimer >= 0.12) active.timelineDirty = true;
      if (ready) {
        beginAction(ready);
        if (active.callbacks.onUpdate) active.callbacks.onUpdate();
      }
    }
  }

  SL.Battle = {
    start: start,
    tick: tick,
    get: function () { return active; },
    stop: function () { active = null; repeatSession = null; },
    togglePause: function () {
      if (active) {
        active.paused = !active.paused;
        if (SL.Renderer && SL.Renderer.requestFrame) SL.Renderer.requestFrame();
        return active.paused;
      }
      return false;
    },
    abortToMenu: function () {
      if (SL.State && SL.State.get()) SL.State.get().autoRepeat = false;
      active = null;
      repeatSession = null;
    },
    getTimeline: getTimeline,
    getBuffPct: getBuffPct,
    effStat: effStat,
    unitAnchor: unitAnchor
  };
})(window.SL = window.SL || {});
