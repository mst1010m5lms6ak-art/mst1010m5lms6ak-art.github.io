/* 異界超越 — Full-Auto Turn-Based Battle Engine (NO simultaneous attacks!)
 * AV = 10000/SPD, pure CT skills (1 < 2 < 3), BREAK +40% delay & 1.5x dmg,
 * Boss solo spawn + multi-phase + Hard CC diminishing returns (100->50->25->0%, +2 shield dmg when immune),
 * Auto-loop snapshot isolation (edits apply next battle!), auto-loop-only 異界メダル! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var C = IKAI.CONST;
  var F = IKAI.FORMULAS;

  var BOSS_DR_TABLE = [1.0, 0.50, 0.25, 0.0];

  var battle = {
    stage: null,
    lastStage: null,
    mode: 'normal',
    waveIdx: 0,
    totalWaves: 1,
    phase: 'march_idle', // 'march_idle' | 'walk' | 'ready' | 'action' | 'wave_clear' | 'team_swap' | 'result'
    phaseTimer: 0,
    logH: 268,
    scrollX: 0,
    moving: true,
    elapsedSec: 0,
    rev: 0,
    allies: [],
    foes: [],
    activeUnit: null,
    activeSkill: null,
    activeTargets: [],
    activeStep: 'idle', // 'windup' | 'strike' | 'recover'
    activeTimer: 0,
    hitIdx: 0,
    hitTotal: 1,
    hitstopTimer: 0,
    bannerText: '',
    bannerTimer: 0,
    actionBanner: null, // { actorName, actorSide, skillName, targetText, el, isUlt, dmgType }
    vfx: [],
    ultFxList: [],
    smears: [],
    rings: [],
    popups: [],
    particles: [],
    log: [],
    result: null,
    turnCount: 0,
    assaultScore: 0,
    assaultBossTurns: 0,
    assaultAllUnits: [],  // single 12-hero Total Assault party for DPS/MVP view
    autoLoopSnapshot: false,
    counters: [], // queued single-unit counter attacks (executed sequentially, NEVER simultaneous!)
    cutinActive: false,
    cutinTimerId: 0,
    session: { runs: 0, wins: 0, gold: 0, medal: 0, kept: 0, sold: 0, soldShards: 0 },
    onHudEvent: null
  };

  var EL_SPARK = {
    fire:    ['#ff8a38', '#ffe278'],
    water:   ['#48d4ff', '#c2f4ff'],
    wind:    ['#4ceea0', '#c8ffe2'],
    light:   ['#ffd84d', '#fff8c4'],
    dark:    ['#b864ff', '#ecc8ff'],
    neutral: ['#c8d4e8', '#f0f5ff']
  };

  function isBikeDef(def) {
    if (!def) return false;
    return Boolean(def.isBike || def.bike || (IKAI.ASSETS && IKAI.ASSETS.isBikeHero && IKAI.ASSETS.isBikeHero(def.id)));
  }

  function isCarDef(def) {
    if (!def) return false;
    return Boolean(def.isCar || (IKAI.ASSETS && IKAI.ASSETS.isCarHero && IKAI.ASSETS.isCarHero(def.id)));
  }

  function spawnExhaust(u, count, vxBase) {
    var pair = EL_SPARK[u.el] || EL_SPARK.neutral;
    var offX = u.isCar ? 32 : 24;
    for (var i = 0; i < count; i++) {
      spawnParticle(u.x - offX, u.y - 4, vxBase - Math.random() * 30, -6 - Math.random() * 14, Math.random() < 0.45 ? pair[0] : pair[1], 2, 0.28);
    }
  }

  function makeUnit(cfg) {
    var u = {
      uid: cfg.uid,
      id: cfg.id,
      name: cfg.name,
      shortName: cfg.shortName || cfg.name,
      title: cfg.title || '',
      kind: cfg.kind, // 'hero' | 'enemy' | 'boss'
      side: cfg.side, // 'ally' | 'foe'
      slot: cfg.slot,
      pos: cfg.pos || 'front',
      hate: cfg.hate || 25,
      isBike: Boolean(cfg.isBike),
      isCar: Boolean(cfg.isCar),
      isBoss: Boolean(cfg.isBoss),
      el: cfg.el,
      race: cfg.race,
      cls: cfg.cls,
      stars: cfg.stars || 1,
      maxHp: cfg.hp,
      hp: cfg.hp,
      dispHp: cfg.hp,
      trailHp: cfg.hp,
      shieldBar: 0, // buff barrier HP
      atk: cfg.atk,
      mag: cfg.mag,
      def: cfg.def,
      mdef: cfg.mdef,
      spd: cfg.spd,
      crit: cfg.crit,
      critDmg: cfg.critDmg || 1.5,
      brk: cfg.brk || 1,
      maxBreak: cfg.maxBreak || 0,
      curBreak: cfg.maxBreak || 0,
      dispBreak: cfg.maxBreak || 0,
      broken: false,
      bossPhases: cfg.bossPhases || 1,
      curPhase: 1,
      ccDrStage: 0,
      ccDrResetTurns: 0,
      rampStacks: 0,
      actsDone: 0,
      assaultEsc: 1.0,
      res: cfg.res || {},
      mods: cfg.mods || {},
      abEff: cfg.abEff || null,
      skills: cfg.skills || [],
      cds: [0, 0, 0],
      statuses: [], // { id, dur }
      av: 0,
      alive: true,
      // Visual state (no screen shake — hit-flash, momentum knockback, tilt, pop & silky AV gauge!)
      x: 0, y: 0, baseX: 0, baseY: 0,
      anim: 'idle', // 'idle' | 'walk' | 'atk' | 'hurt'
      animT: Math.random() * 4,
      hurtT: 0,
      flashT: 0,
      flashCol: '#fff8e0',
      knockX: 0,
      tilt: 0,
      scalePop: 0,
      lunge: 0,
      dispAvRatio: 0,
      teamNo: cfg.teamNo || 1,
      popSeq: 0,
      // Battle contribution stats for real-time DPS / MVP breakdown
      dmgDealt: 0,
      dmgTaken: 0,
      healDone: 0,
      breakDone: 0
    };
    u.hasStatus = function (sid) {
      for (var i = 0; i < u.statuses.length; i++) if (u.statuses[i].id === sid && u.statuses[i].dur > 0) return true;
      return false;
    };
    u.countNegative = function () {
      var c = 0;
      for (var i = 0; i < u.statuses.length; i++) {
        var sd = C.STATUSES[u.statuses[i].id];
        if (sd && sd.kind !== 'buff') c++;
      }
      return c;
    };
    u.countPositive = function () {
      var c = 0;
      for (var i = 0; i < u.statuses.length; i++) {
        var sd = C.STATUSES[u.statuses[i].id];
        if (sd && sd.kind === 'buff') c++;
      }
      return c;
    };
    return u;
  }

  function pushLog(msg, cls) {
    battle.log.unshift({ msg: msg, cls: cls || '' });
    if (battle.log.length > 36) battle.log.length = 36;
  }

  function spawnPopup(u, text, color, scale, dy, anchor) {
    if (battle.popups.length > 36) battle.popups.shift();
    var px, py;
    if (anchor) {
      px = anchor.x;
      py = anchor.y + (dy || -10);
    } else if (dy) {
      px = u.x;
      py = u.y - (u.isBoss ? 56 : 36) + dy;
    } else {
      // Wide 3-lane diagonal stagger so multi-hit digits + CRIT! labels NEVER touch!
      var seq = (u.popSeq || 0) % 4;
      u.popSeq = (u.popSeq || 0) + 1;
      var oxTbl = [-18, 18, -2, 20];
      var oyTbl = [0, -14, -28, -40];
      px = u.x + oxTbl[seq];
      py = u.y - (u.isBoss ? 56 : 36) + oyTbl[seq];
    }
    var pop = {
      x: px,
      y: py,
      vy: -30,
      text: String(text),
      color: color || '#ffffff',
      scale: scale || 2,
      life: 0.86,
      maxLife: 0.86
    };
    battle.popups.push(pop);
    return pop;
  }

  function spawnVfx(key, x, y, scale) {
    if (battle.vfx.length > 20) battle.vfx.shift();
    battle.vfx.push({
      row: IKAI.ASSETS.VFX_ROW[key] !== undefined ? IKAI.ASSETS.VFX_ROW[key] : 0,
      x: x, y: y,
      scale: scale || 1.6,
      t: 0, dur: 0.36
    });
  }

  function spawnParticle(x, y, vx, vy, color, size, life) {
    if (battle.particles.length >= 64) battle.particles.shift();
    battle.particles.push({ x: x, y: y, vx: vx, vy: vy, color: color, size: size || 3, life: life || 0.4, maxLife: life || 0.4 });
  }

  function spawnSmear(x, y, angle, len, colA, colB, dur) {
    if (battle.smears.length >= 16) battle.smears.shift();
    battle.smears.push({ x: x, y: y, angle: angle, len: len || 34, colA: colA || '#fff9e6', colB: colB || '#ffd257', t: 0, dur: dur || 0.14 });
  }

  function spawnRing(x, y, r0, r1, color, dur, width) {
    if (battle.rings.length >= 12) battle.rings.shift();
    battle.rings.push({ x: x, y: y, r0: r0 || 6, r1: r1 || 34, color: color || '#ffe066', t: 0, dur: dur || 0.28, width: width || 2.5 });
  }

  function triggerHitstop(sec) {
    if (sec > battle.hitstopTimer) battle.hitstopTimer = Math.min(0.11, sec);
  }

  function applyHitImpact(target, dir, isHeavy, flashColor) {
    target.hurtT = isHeavy ? 0.22 : 0.14;
    target.flashT = isHeavy ? 0.10 : 0.06;
    target.flashCol = flashColor || '#fff7de';
    var kb = target.isBoss ? (isHeavy ? 4.5 : 2.5) : (isHeavy ? 11 : 6.5);
    target.knockX = dir * kb;
    target.tilt = dir * (target.isBoss ? (isHeavy ? 0.036 : 0.02) : (isHeavy ? 0.19 : 0.11));
  }

  function addStatus(target, statusId, dur, chance, attacker) {
    if (!target.alive) return { applied: false };
    var sd = C.STATUSES[statusId];
    if (!sd) return { applied: false };
    if (sd.kind === 'buff') {
      upsertStatus(target, statusId, dur);
      return { applied: true };
    }
    var hitBonus = attacker && attacker.mods ? (attacker.mods.statusHit || 0) : 0;
    var resBonus = (target.mods ? (target.mods.statusRes || 0) : 0) + (target.hasStatus('resUp') ? 0.40 : 0);

    var isCC = (sd.kind === 'cc');
    var finalChance = (chance || 1) + hitBonus - resBonus;

    // Boss Hard CC Diminishing Returns (100% -> 50% -> 25% -> 0%, resets after 2 boss turns)
    if (target.isBoss && sd.hard) {
      var dr = BOSS_DR_TABLE[Math.min(3, target.ccDrStage)];
      if (dr <= 0) {
        // EVEN WHEN IMMUNE: CC hits still chip +2 BREAK shield, delay AV by 8%, & grant Assault CC score!
        chipBreak(target, 2, attacker);
        target.av += F.baseAV(F.getEffSpd(target)) * 0.08;
        if (battle.mode === 'assault' && battle.stage.assaultId === 'as_cc') {
          battle.assaultScore += 420;
        }
        spawnPopup(target, 'CC+2BRK', '#9be8ff', 1, -12);
        return { applied: false, immuneChip: true };
      }
      finalChance *= dr;
    }

    if (Math.random() > Math.max(0.05, Math.min(0.98, finalChance))) {
      return { applied: false };
    }
    var oldSpd = F.getEffSpd(target);
    upsertStatus(target, statusId, dur);
    var newSpd = F.getEffSpd(target);
    if (oldSpd !== newSpd && target.av > 0) target.av = target.av * (oldSpd / newSpd);

    if (target.isBoss && sd.hard) {
      target.ccDrStage = Math.min(3, target.ccDrStage + 1);
      target.ccDrResetTurns = 2;
    }
    // Rou passive: applying any negative status chips +1 BREAK!
    if (attacker && attacker.abEff && attacker.abEff.statusBreakAdd) {
      chipBreak(target, attacker.abEff.statusBreakAdd, attacker);
    }
    if (isCC) {
      IKAI.AUDIO.play('cc');
      if (battle.mode === 'assault' && battle.stage.assaultId === 'as_cc') {
        battle.assaultScore += sd.hard ? 850 : 520;
      }
    }
    return { applied: true, name: sd.name };
  }

  function upsertStatus(u, id, dur) {
    for (var i = 0; i < u.statuses.length; i++) {
      if (u.statuses[i].id === id) {
        u.statuses[i].dur = Math.max(u.statuses[i].dur, dur);
        return;
      }
    }
    u.statuses.push({ id: id, dur: dur });
  }

  function removeStatus(u, id) {
    u.statuses = u.statuses.filter(function (x) { return x.id !== id; });
  }

  function cleanseNegative(u, maxCount) {
    var removed = 0;
    var keep = [];
    for (var i = 0; i < u.statuses.length; i++) {
      var sd = C.STATUSES[u.statuses[i].id];
      if (sd && sd.kind !== 'buff' && removed < maxCount) removed++;
      else keep.push(u.statuses[i]);
    }
    u.statuses = keep;
    return removed;
  }

  function dispelPositive(u, maxCount) {
    var removed = 0;
    var keep = [];
    for (var i = 0; i < u.statuses.length; i++) {
      var sd = C.STATUSES[u.statuses[i].id];
      if (sd && sd.kind === 'buff' && removed < maxCount) removed++;
      else keep.push(u.statuses[i]);
    }
    u.statuses = keep;
    return removed;
  }

  function hasAliveHero(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].alive && list[i].id === id) return true;
    return false;
  }

  function chipBreak(target, amount, attacker) {
    if (!target.alive || target.maxBreak <= 0 || target.broken || amount <= 0) return;
    target.curBreak = Math.max(0, target.curBreak - amount);
    if (target.curBreak === 0) {
      target.broken = true;
      if (attacker) attacker.breakDone = (attacker.breakDone || 0) + 1;
      var oldSpd = F.getEffSpd(target);
      target.av += F.baseAV(oldSpd) * 0.40; // One-time +40% BaseAV delay!
      IKAI.AUDIO.play('break');
      spawnVfx('break', target.x, target.y - (target.isBoss ? 38 : 18), target.isBoss ? 2.4 : 1.7);
      spawnRing(target.x, target.y - (target.isBoss ? 38 : 18), 8, target.isBoss ? 64 : 38, '#ffe04d', 0.34, 3.2);
      spawnPopup(target, 'BREAK!', '#ffe04d', 2, -24);
      triggerHitstop(0.085);
      applyHitImpact(target, target.side === 'foe' ? 1 : -1, true, '#fff29e');
      for (var bp = 0; bp < 10; bp++) {
        var ang = (Math.PI * 2 * bp) / 10;
        spawnParticle(target.x, target.y - (target.isBoss ? 36 : 18), Math.cos(ang) * 78, Math.sin(ang) * 56 - 12, bp % 2 ? '#ffe066' : '#fff8e0', 3, 0.38);
      }
      pushLog(target.shortName + ' BREAK！行動遅延', 'txt-gold');
      if (battle.mode === 'assault') {
        battle.assaultScore += (battle.stage.assaultId === 'as_cc' ? 1600 : 900);
      }
      // Yakumo passive: breaking grants party spdUp!
      if (attacker && attacker.abEff && attacker.abEff.onBreakPartyBuff) {
        var mates = attacker.side === 'ally' ? battle.allies : battle.foes;
        for (var i = 0; i < mates.length; i++) {
          if (mates[i].alive) upsertStatus(mates[i], attacker.abEff.onBreakPartyBuff, 2);
        }
      }
    }
  }

  // Snapshot a team of hero IDs cleanly so editing party/equip during battle NEVER mutates active units!
  function snapshotTeam(heroIds, teamNo) {
    var st = IKAI.STATE.get();
    var ids = (heroIds || []).filter(function (id) { return Boolean(id && IKAI.DATA_HEROES.MAP[id] && st.heroes[id]); });
    var defs = ids.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var list = [];
    var tNo = teamNo || 1;
    for (var i = 0; i < ids.length; i++) {
      var id = ids[i];
      var def = IKAI.DATA_HEROES.MAP[id];
      var cs = F.calcHeroStats(st, id, i, syns);
      var u = makeUnit({
        uid: 'ally_t' + tNo + '_' + i + '_' + id,
        id: id, name: def.name, shortName: def.name, title: def.title || '',
        kind: 'hero', side: 'ally', slot: i, pos: cs.pos, hate: cs.hate,
        teamNo: tNo,
        isBike: isBikeDef(def), isCar: isCarDef(def), isBoss: false,
        el: def.el, race: def.race, cls: def.cls, stars: cs.stars,
        hp: cs.hp, atk: cs.atk, mag: cs.mag, def: cs.def, mdef: cs.mdef,
        spd: cs.spd, crit: cs.crit, critDmg: cs.critDmg, brk: cs.brk,
        maxBreak: 0, res: cs.res, mods: cs.mods,
        abEff: def.ability && def.ability.eff,
        skills: def.skills
      });
      if (cs.mods.startShieldPct > 0) u.shieldBar = Math.round(u.maxHp * cs.mods.startShieldPct);
      if (u.abEff && u.abEff.startBuff) upsertStatus(u, u.abEff.startBuff, 2);
      var bAv = F.baseAV(F.getEffSpd(u));
      var av = bAv;
      if (cs.mods.startAvCut > 0) av *= Math.max(0.50, 1 - cs.mods.startAvCut);
      u.av = av;
      u.dispAvRatio = Math.max(0, Math.min(1, 1 - av / Math.max(1, bAv)));
      list.push(u);
    }
    return list;
  }

  function snapshotAllies() {
    var st = IKAI.STATE.get();
    return snapshotTeam(st.party, 1);
  }

  function spawnWave(waveIdx) {
    battle.waveIdx = waveIdx;
    battle.foes = [];
    battle.counters = [];
    var st = battle.stage;
    var gState = IKAI.STATE.get();

    if (st.mode === 'arena') {
      var match = st.arenaMatch;
      var defs = match.members.map(function (m) { return IKAI.DATA_HEROES.MAP[m.id]; }).filter(Boolean);
      var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
      for (var i = 0; i < match.members.length; i++) {
        var mm = match.members[i];
        var hDef = IKAI.DATA_HEROES.MAP[mm.id];
        var cs = F.calcHeroStats(null, mm.id, i, syns, { stars: mm.stars, equip: mm.equip || {}, tree: mm.tree || [] });
        var sc = match.scale;
        var fu = makeUnit({
          uid: 'foe_' + i + '_' + mm.id,
          id: mm.id, name: hDef.name, shortName: hDef.name, title: hDef.title || '',
          kind: 'hero', side: 'foe', slot: i, pos: cs.pos, hate: cs.hate,
          isBike: isBikeDef(hDef), isCar: isCarDef(hDef), isBoss: false,
          el: hDef.el, race: hDef.race, cls: hDef.cls, stars: mm.stars,
          hp: Math.round(cs.hp * sc * 1.05), atk: Math.round(cs.atk * sc * 0.92),
          mag: Math.round(cs.mag * sc * 0.92), def: Math.round(cs.def * sc * 0.92),
          mdef: Math.round(cs.mdef * sc * 0.92), spd: cs.spd,
          crit: cs.crit, critDmg: cs.critDmg, brk: 0, maxBreak: 6,
          res: cs.res, mods: cs.mods, abEff: hDef.ability && hDef.ability.eff, skills: hDef.skills
        });
        fu.av = F.baseAV(F.getEffSpd(fu)) * (1.02 + i * 0.03);
        battle.foes.push(fu);
      }
    } else {
      var w = st.waves[waveIdx];
      for (var k = 0; k < w.foes.length; k++) {
        var fid = w.foes[k];
        var fDef = w.isBossWave ? IKAI.DATA_BOSSES.MAP[fid] : IKAI.DATA_ENEMIES.MAP[fid];
        if (!fDef) continue;
        gState.codex.foes[fid] = 1; // Record encounter in Codex (zero stat bonus!)
        var fs = F.calcFoeStats(fDef, st.stars, st.scaleMult, st.mode, st.assaultId);
        var u = makeUnit({
          uid: 'foe_' + waveIdx + '_' + k + '_' + fid,
          id: fid, name: fDef.name, shortName: fDef.shortName || fDef.name, title: fDef.title || '',
          kind: fDef.isBoss ? 'boss' : 'enemy', side: 'foe', slot: k,
          pos: k === 0 ? 'front' : 'back', hate: k === 0 ? 40 : 30,
          isBoss: Boolean(fDef.isBoss),
          el: fDef.el, race: fDef.race, cls: fDef.cls, stars: st.stars,
          hp: fs.hp, atk: fs.atk, mag: fs.mag, def: fs.def, mdef: fs.mdef,
          spd: fs.spd, crit: fs.crit, critDmg: fs.critDmg, brk: 0,
          maxBreak: fs.shield, bossPhases: st.bossPhasesOverride || fDef.phases || 1,
          res: fs.res, skills: fDef.skills
        });
        u.av = F.baseAV(F.getEffSpd(u)) * (1.05 + k * 0.06);
        battle.foes.push(u);
      }
      if (w.isBossWave && battle.foes[0]) {
        IKAI.AUDIO.play('bossWarn');
        showStageBanner('BOSS出現 — ' + battle.foes[0].name);
        pushLog('【BOSS】' + battle.foes[0].shortName + ' 出現！', 'txt-warn');
      }
    }

    // Wave-start ally passive (e.g. Sakura speed blessing)
    for (var a = 0; a < battle.allies.length; a++) {
      var al = battle.allies[a];
      if (!al.alive) continue;
      if (al.abEff && al.abEff.wavePartyBuff) {
        for (var a2 = 0; a2 < battle.allies.length; a2++) {
          if (battle.allies[a2].alive) upsertStatus(battle.allies[a2], al.abEff.wavePartyBuff, 1);
        }
      }
    }
    assignPositions();
    // Foes enter from right while allies march across scrolling parallax field!
    for (var f = 0; f < battle.foes.length; f++) battle.foes[f].x = 460 + f * 36;
  }

  // v3.4 Zero-overlap paved-road layout & dedicated 12-unit wide-depth Total Assault formation!
  // Slim foot HUD extends only 9px below yTop; tallest lower sprite rises <=54px above yBot -> gapY >= 68px guarantees ZERO bar/head overlap while ALL units run squarely on the paved road!
  function assignPositions() {
    var lh = Math.max(216, battle.logH || 268);
    var isAssault = (battle.mode === 'assault');
    var roadTop = Math.floor(lh * (isAssault ? 0.37 : 0.52));
    var gh = lh - roadTop;
    // Paved road inner bounds (matching ground_tiles_atlas.png upper ~12% & lower ~13% grass/curb borders!)
    var laneTop = roadTop + Math.ceil(gh * 0.14);
    var laneBot = Math.min(lh - 12, roadTop + Math.floor(gh * 0.85));
    var minGap = 68;
    var yBot = Math.max(laneTop + minGap, laneBot - 2);
    if (yBot > lh - 11) yBot = lh - 11;
    var availSpan = Math.max(minGap, yBot - (laneTop + 4));
    var idealGap = Math.max(minGap, Math.min(82, Math.round(availSpan * 0.78)));
    var yTop = yBot - idealGap;
    if (yTop < laneTop + 3) {
      yTop = laneTop + 3;
      yBot = Math.min(lh - 11, Math.max(yBot, yTop + minGap));
    }
    if (yBot - yTop < 66) {
      yTop = Math.max(roadTop + 10, yBot - 66);
    }

    var n = battle.allies.length;
    if (isAssault && n > 4) {
      // Total Assault Wide-Depth 2.5D Arena (12-unit staggered 3x4 formation with perspective convergence & 0.88/0.94/1.00 depthScale!)
      var clsOrder = {
        knight: 7, warrior: 6, assassin: 5, mechanic: 4, archer: 3, wizard: 2, priest: 1
      };
      var ordered = battle.allies.slice().sort(function (a, b) {
        var pa = clsOrder[a.cls] || 3;
        var pb = clsOrder[b.cls] || 3;
        if (pa !== pb) return pb - pa; // frontline placed in rightmost columns
        var va = (a.isCar ? 2 : (a.isBike ? 1 : 0));
        var vb = (b.isCar ? 2 : (b.isBike ? 1 : 0));
        if (va !== vb) return vb - va;
        return a.uid < b.uid ? -1 : 1;
      });
      var rowCnt = n <= 6 ? 2 : 3;
      var colCnt = Math.ceil(n / rowCnt); // 3 cols for 5..9, 4 cols for 10..12
      var depthScales = rowCnt === 3 ? [0.88, 0.94, 1.00] : [0.92, 1.00];
      // Generous vertical depth on the elevated arena floor (horizon 0.34h, arenaTop 0.37h)
      var yMin = Math.max(roadTop + 26, Math.round(lh * 0.49));
      var yMax = Math.min(lh - 8, Math.round(lh * 0.955));
      var rowYs = [];
      for (var ri = 0; ri < rowCnt; ri++) {
        // Subtle perspective spacing: slightly tighter in back, wider in foreground
        var rf = rowCnt === 1 ? 0.5 : Math.pow(ri / (rowCnt - 1), 1.08);
        rowYs.push(Math.round(yMin + (yMax - yMin) * rf));
      }
      // Spread wide vehicles (car/bike) across rows within each column so they never stack/clip in the narrow back row
      var rowAssign = new Array(ordered.length);
      var hasAnyVeh = ordered.some(function (u) { return u.isCar || u.isBike; });
      if (hasAnyVeh && rowCnt >= 2) {
        var vehWeight = [];
        var lastVehCol = [];
        for (var vr = 0; vr < rowCnt; vr++) { vehWeight.push(0); lastVehCol.push(-9); }
        for (var cc = 0; cc < colCnt; cc++) {
          var cStart = cc * rowCnt;
          var cEnd = Math.min(ordered.length, cStart + rowCnt);
          var cLen = cEnd - cStart;
          var usedRows = {};
          var idxs = [];
          for (var ci = cStart; ci < cEnd; ci++) idxs.push(ci);
          idxs.sort(function (ia, ib) {
            var wa = ordered[ia].isCar ? 2 : (ordered[ia].isBike ? 1.5 : 0);
            var wb = ordered[ib].isCar ? 2 : (ordered[ib].isBike ? 1.5 : 0);
            return wb !== wa ? wb - wa : ia - ib;
          });
          for (var ki = 0; ki < idxs.length; ki++) {
            var ui = idxs[ki];
            var uu = ordered[ui];
            var wv = uu.isCar ? 2 : (uu.isBike ? 1.5 : 0);
            var bestR = 0, bestScore = 1e9;
            for (var rr = 0; rr < cLen; rr++) {
              if (usedRows[rr]) continue;
              var sc = wv > 0
                ? (vehWeight[rr] * 10 + (lastVehCol[rr] === cc - 1 ? 8 : 0) + (rr === 0 ? 1 : (rowCnt === 3 && rr === 1 ? 0.3 : 0)))
                : rr;
              if (sc < bestScore) { bestScore = sc; bestR = rr; }
            }
            usedRows[bestR] = true;
            rowAssign[ui] = bestR;
            if (wv > 0) { vehWeight[bestR] += wv; lastVehCol[bestR] = cc; }
          }
        }
      } else {
        for (var ri0 = 0; ri0 < ordered.length; ri0++) rowAssign[ri0] = ri0 % rowCnt;
      }
      // Assign column-by-column from right (frontline) to left (backline) with 1-point perspective X spread
      for (var oi = 0; oi < ordered.length; oi++) {
        var uo = ordered[oi];
        var colFromFront = Math.floor(oi / rowCnt);
        var rIdx = rowAssign[oi];
        var inThisCol = Math.min(rowCnt, n - colFromFront * rowCnt);
        var py, ds;
        if (inThisCol === 1) {
          py = Math.round((yMin + yMax) * 0.5);
          ds = 0.94;
        } else if (inThisCol === 2 && rowCnt === 3) {
          py = Math.round(yMin + (yMax - yMin) * (rIdx === 0 ? 0.22 : 0.78));
          ds = rIdx === 0 ? 0.90 : 0.98;
        } else {
          py = rowYs[rIdx];
          ds = depthScales[rIdx] || 1.0;
        }
        // Perspective X bounds: far row slightly narrower/inward, front row wider
        var rowSpread = rowCnt === 3 ? (rIdx === 0 ? 12 : (rIdx === 1 ? 5 : 0)) : (rIdx === 0 ? 8 : 0);
        var xLeft = (colCnt >= 4 ? 26 : 40) + rowSpread;
        var xRight = (colCnt >= 4 ? 210 : 200) - Math.round(rowSpread * 0.8);
        var colStep = colCnt > 1 ? (xRight - xLeft) / (colCnt - 1) : 0;
        var stagX = rowCnt === 3 ? (rIdx === 1 ? 14 : (rIdx === 2 ? 4 : -6)) : (rIdx === 1 ? 10 : -6);
        var px = xRight - colFromFront * colStep + stagX;
        var halfPad = Math.round((uo.isCar ? 33 : (uo.isBike ? 27 : 18)) * ds);
        px = Math.max(halfPad, Math.min(224, px));
        uo.baseX = Math.round(px);
        uo.baseY = Math.round(py);
        uo.depthScale = ds;
      }
      // Subtle horizontal separation within the same row when wide cars/bikes sit side by side
      for (var pass = 0; pass < 6; pass++) {
        for (var i1 = 0; i1 < ordered.length; i1++) {
          for (var i2 = i1 + 1; i2 < ordered.length; i2++) {
            var u1 = ordered[i1], u2 = ordered[i2];
            if (Math.abs(u1.baseY - u2.baseY) > 18) continue;
            var needX = ((u1.isCar ? 33 : u1.isBike ? 27 : 20) * u1.depthScale + (u2.isCar ? 33 : u2.isBike ? 27 : 20) * u2.depthScale);
            var dx = u1.baseX - u2.baseX;
            if (Math.abs(dx) < needX) {
              var push = Math.min(6, (needX - Math.abs(dx)) * 0.35);
              var sgn = dx >= 0 ? 1 : -1;
              var p1 = Math.round((u1.isCar ? 29 : (u1.isBike ? 23 : 16)) * u1.depthScale);
              var p2 = Math.round((u2.isCar ? 29 : (u2.isBike ? 23 : 16)) * u2.depthScale);
              u1.baseX = Math.round(Math.max(p1, Math.min(228, u1.baseX + sgn * push)));
              u2.baseX = Math.round(Math.max(p2, Math.min(228, u2.baseX - sgn * push)));
            }
          }
        }
      }
    } else {
      var aTop = isAssault ? Math.round(lh * 0.57) : yTop;
      var aBot = isAssault ? Math.round(lh * 0.89) : yBot;
      var slots4 = [
        [124, aTop], [142, aBot], [46, aTop], [64, aBot]
      ];
      if (n === 1) slots4 = [[104, Math.round((aTop + aBot) * 0.5)]];
      else if (n === 2) slots4 = [[116, aTop], [126, aBot]];
      else if (n === 3) slots4 = [[130, aTop], [134, aBot], [52, Math.round((aTop + aBot) * 0.5)]];

      for (var i = 0; i < n; i++) {
        var al = battle.allies[i];
        var pt = slots4[i % slots4.length].slice();
        al.baseX = pt[0];
        al.baseY = pt[1];
        al.depthScale = isAssault ? (pt[1] <= aTop + 2 ? 0.91 : (pt[1] >= aBot - 2 ? 1.0 : 0.95)) : 1.0;
      }
      if (n === 4) {
        var v0 = battle.allies[0].isBike || battle.allies[0].isCar;
        var v2 = battle.allies[2].isBike || battle.allies[2].isCar;
        if (v0 || v2) {
          battle.allies[2].baseX = v2 ? 44 : 34;
          battle.allies[0].baseX = v0 ? 138 : 144;
        }
        var v1 = battle.allies[1].isBike || battle.allies[1].isCar;
        var v3 = battle.allies[3].isBike || battle.allies[3].isCar;
        if (v1 || v3) {
          battle.allies[3].baseX = v3 ? 50 : 40;
          battle.allies[1].baseX = v1 ? 148 : 154;
        }
      }
    }
    for (var ai = 0; ai < n; ai++) {
      var u = battle.allies[ai];
      if (u.x === 0) u.x = u.baseX;
      u.y = u.baseY;
    }

    var fn = battle.foes.length;
    if (fn === 1 && battle.foes[0].isBoss) {
      battle.foes[0].baseX = isAssault ? 316 : 298;
      battle.foes[0].baseY = isAssault ? Math.round(lh * 0.80) : Math.min(laneBot - 3, Math.round(yBot - 10));
      battle.foes[0].y = battle.foes[0].baseY;
      battle.foes[0].depthScale = 1.0;
    } else if (fn === 4) {
      var f4 = [[244, yTop], [236, yBot], [322, yTop], [314, yBot]];
      if (battle.foes[0].isBike || battle.foes[0].isCar || battle.foes[2].isBike || battle.foes[2].isCar) { f4[0][0] = 236; f4[2][0] = 330; }
      if (battle.foes[1].isBike || battle.foes[1].isCar || battle.foes[3].isBike || battle.foes[3].isCar) { f4[1][0] = 232; f4[3][0] = 328; }
      for (var k4 = 0; k4 < 4; k4++) {
        battle.foes[k4].baseX = f4[k4][0];
        battle.foes[k4].baseY = f4[k4][1];
        battle.foes[k4].y = f4[k4][1];
        battle.foes[k4].depthScale = 1.0;
      }
    } else if (fn === 2) {
      var f2 = [[262, yTop], [306, yBot]];
      for (var k2 = 0; k2 < 2; k2++) {
        battle.foes[k2].baseX = f2[k2][0];
        battle.foes[k2].baseY = f2[k2][1];
        battle.foes[k2].y = f2[k2][1];
        battle.foes[k2].depthScale = 1.0;
      }
    } else if (fn === 1) {
      battle.foes[0].baseX = 286;
      battle.foes[0].baseY = Math.round((yTop + yBot) * 0.54);
      battle.foes[0].y = battle.foes[0].baseY;
      battle.foes[0].depthScale = 1.0;
    } else {
      var f3 = [[244, yTop], [286, yBot], [328, yTop]];
      for (var k = 0; k < fn; k++) {
        battle.foes[k].baseX = f3[k % 3][0];
        battle.foes[k].baseY = f3[k % 3][1];
        battle.foes[k].y = f3[k % 3][1];
        battle.foes[k].depthScale = 1.0;
      }
    }
  }

  function setStageHeight(h) {
    var nh = Math.max(220, Math.round(h || 268));
    if (Math.abs(nh - battle.logH) < 2) return;
    battle.logH = nh;
    assignPositions();
    if (battle.phase !== 'walk') {
      for (var i = 0; i < battle.allies.length; i++) battle.allies[i].x = battle.allies[i].baseX;
      for (var j = 0; j < battle.foes.length; j++) battle.foes[j].x = battle.foes[j].baseX;
    }
  }

  function clearCutin() {
    if (battle.cutinTimerId) {
      root.clearTimeout(battle.cutinTimerId);
      battle.cutinTimerId = 0;
    }
    battle.cutinActive = false;
    var box = document.getElementById('cutin-banner');
    if (box) box.classList.remove('is-show');
  }

  function showStageBanner(text) {
    battle.bannerText = text;
    battle.bannerTimer = 2.0;
    var el = document.getElementById('stage-toast-watch');
    if (el) {
      el.textContent = text;
      el.classList.add('is-show');
    }
  }

  function hideStageBanner() {
    var el = document.getElementById('stage-toast-watch');
    if (el) el.classList.remove('is-show');
  }

  function showCutin(unit, skill) {
    var mode = IKAI.STATE.get().settings.cutinMode;
    if (mode === 'off') return;
    if (mode === 'boss' && !(battle.stage && battle.stage.isBossStage)) return;
    var box = document.getElementById('cutin-banner');
    var actEl = document.getElementById('cutin-actor');
    var skEl = document.getElementById('cutin-skill');
    var badgeEl = document.getElementById('cutin-badge');
    var subEl = document.getElementById('cutin-sub');
    var pCvs = document.getElementById('cutin-portrait');
    if (!box || !actEl || !skEl || !pCvs) return;
    if (badgeEl) badgeEl.textContent = unit.side === 'foe' ? (unit.isBoss ? 'BOSS強撃' : '強撃') : '奥義';
    actEl.textContent = unit.name;
    skEl.textContent = skill.name;
    if (subEl) {
      var elName = C.EL_MAP[unit.el] ? C.EL_MAP[unit.el].name + '属性' : '';
      subEl.textContent = unit.title || elName;
    }
    box.classList.remove('el-fire', 'el-water', 'el-wind', 'el-light', 'el-dark', 'el-neutral', 'is-boss-stage');
    if (unit.el) box.classList.add('el-' + unit.el);
    box.classList.toggle('is-boss', unit.side === 'foe');
    var fr = unit.kind === 'hero' ? 9 : 2;
    var rect = IKAI.ASSETS.getSpriteRect(unit.kind, unit.id, fr);
    var bnd = IKAI.ASSETS.getSpriteBounds(unit.kind, unit.id, fr);
    var pctx = pCvs.getContext('2d');
    var cw = pCvs.width || 128, ch = pCvs.height || 128;
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, cw, ch);
    if (rect && rect.img) {
      var pad = Math.round(cw * 0.88);
      var sc = Math.min(pad / Math.max(1, bnd.w), pad / Math.max(1, bnd.h));
      var dw = Math.round(bnd.w * sc), dh = Math.round(bnd.h * sc);
      pctx.drawImage(rect.img, rect.sx + bnd.x, rect.sy + bnd.y, bnd.w, bnd.h, Math.round((cw - dw) / 2), Math.round((ch - dh) / 2), dw, dh);
    }
    clearCutin();
    battle.cutinActive = true;
    box.classList.add('is-show');
    IKAI.AUDIO.play('cutin');
    var showMs = Math.round(540 / Math.max(1, IKAI.STATE.get().settings.speed * 0.72));
    battle.cutinTimerId = root.setTimeout(function () {
      battle.cutinTimerId = 0;
      box.classList.remove('is-show');
      battle.cutinActive = false;
    }, showMs);
  }

  // Continuous peaceful march when at boot or after a non-auto battle finishes / retreats!
  function startIdleMarch(stageHint) {
    clearCutin();
    var st = IKAI.STATE.get();
    var refStage = stageHint || battle.stage || IKAI.DATA_WORLD.STAGE_MAP[st.progress.lastFarmStageId] || IKAI.DATA_WORLD.NORMAL_STAGES[0];
    battle.stage = refStage;
    battle.mode = 'idle';
    battle.phase = 'march_idle';
    battle.phaseTimer = 0;
    battle.moving = true;
    battle.foes = [];
    battle.activeUnit = null;
    battle.activeSkill = null;
    battle.activeTargets = [];
    battle.actionBanner = null;
    battle.vfx = [];
    battle.ultFxList = [];
    battle.smears = [];
    battle.rings = [];
    battle.popups = [];
    battle.counters = [];
    battle.turnCount = 0;
    battle.hitstopTimer = 0;
    battle.autoLoopSnapshot = false;
    battle.allies = snapshotAllies();
    for (var i = 0; i < battle.allies.length; i++) {
      battle.allies[i].anim = 'walk';
      battle.allies[i].dispAvRatio = 0;
    }
    assignPositions();
    for (var j = 0; j < battle.allies.length; j++) battle.allies[j].x = battle.allies[j].baseX;
    var hdr = document.getElementById('hdr-stage-title');
    if (hdr) hdr.textContent = '行軍中 — ' + (refStage ? refStage.shortName : '異界の街道');
    battle.rev += 1;
    IKAI.STATE.emit('battleState');
    if (battle.onHudEvent) battle.onHudEvent('idle');
  }

  function syncIdleAllies() {
    if (battle.phase !== 'march_idle') return;
    battle.allies = snapshotAllies();
    for (var i = 0; i < battle.allies.length; i++) battle.allies[i].anim = 'walk';
    assignPositions();
    for (var j = 0; j < battle.allies.length; j++) battle.allies[j].x = battle.allies[j].baseX;
    battle.rev += 1;
  }

  function startStage(stageObj) {
    clearCutin();
    hideStageBanner();
    var st = IKAI.STATE.get();
    battle.stage = stageObj;
    battle.lastStage = stageObj;
    battle.mode = stageObj.mode;
    battle.totalWaves = stageObj.mode === 'arena' ? 1 : stageObj.waves.length;
    battle.phase = 'walk';
    battle.phaseTimer = 1.00;
    battle.moving = true;
    battle.elapsedSec = 0;
    battle.hitstopTimer = 0;
    battle.activeUnit = null;
    battle.activeSkill = null;
    battle.activeTargets = [];
    battle.actionBanner = null;
    battle.vfx = [];
    battle.ultFxList = [];
    battle.smears = [];
    battle.rings = [];
    battle.popups = [];
    battle.counters = [];
    battle.result = null;
    battle.turnCount = 0;
    battle.assaultScore = 0;
    battle.assaultBossTurns = 0;
    battle.assaultAllUnits = [];
    battle.autoLoopSnapshot = Boolean(st.settings.autoLoop && (stageObj.mode === 'normal' || stageObj.mode === 'event' || stageObj.mode === 'raid'));

    if (stageObj.mode === 'assault') {
      // Total Assault: single 12-hero party (all unique members evaluated together for unified synergies!)
      var aIds = IKAI.STATE.getAssaultTeamIds();
      if (!aIds.length) aIds = st.party.slice();
      var aUnits = snapshotTeam(aIds, 1);
      battle.assaultAllUnits = aUnits;
      battle.allies = aUnits.slice();
    } else {
      battle.allies = snapshotAllies();
    }

    for (var ai = 0; ai < battle.allies.length; ai++) battle.allies[ai].anim = 'walk';
    battle.log = [];
    pushLog('出撃：' + stageObj.shortName, 'txt-gold');
    if (stageObj.mode === 'assault') {
      pushLog('総力戦・全 ' + battle.allies.length + ' 人一斉出撃！', 'txt-gold');
    }
    spawnWave(0);
    var hdr = document.getElementById('hdr-stage-title');
    if (hdr) hdr.textContent = stageObj.name;
    battle.rev += 1;
    IKAI.STATE.emit('battleState');
    if (battle.onHudEvent) battle.onHudEvent('start');
  }

  function retreat() {
    if (battle.phase === 'march_idle') return false;
    var prev = battle.stage;
    pushLog('── 部隊を撤退させた ──', 'txt-sub');
    showStageBanner('撤退しました — 街道を行軍中');
    startIdleMarch(prev);
    return true;
  }

  function startArena(matchObj) {
    var stObj = {
      id: 'arena_match',
      mode: 'arena',
      name: '闘技場：' + matchObj.title,
      shortName: '闘技場',
      theme: 'arena',
      stars: matchObj.stars,
      isBossStage: false,
      arenaMatch: matchObj,
      waves: [{ foes: [], isBossWave: false }]
    };
    startStage(stObj);
  }

  function aliveOf(arr) {
    return arr.filter(function (u) { return u.alive; });
  }

  // Deterministic turn-order preview with cumulative remaining AV for accurate multi-lap pills!
  function getTurnOrderEntries(limit) {
    var pool = aliveOf(battle.allies).concat(aliveOf(battle.foes));
    if (!pool.length) return [];
    var sim = pool.map(function (u) { return { u: u, av: u.av, spd: F.getEffSpd(u) }; });
    var elapsed = 0;
    var out = [];
    for (var i = 0; i < (limit || 8); i++) {
      sim.sort(function (a, b) {
        if (Math.abs(a.av - b.av) > 0.01) return a.av - b.av;
        if (a.spd !== b.spd) return b.spd - a.spd;
        if (a.u.side !== b.u.side) return a.u.side === 'ally' ? -1 : 1;
        return a.u.slot - b.u.slot;
      });
      var top = sim[0];
      var wait = Math.max(0, top.av);
      elapsed += wait;
      out.push({ u: top.u, av: elapsed, rawAv: top.av });
      for (var j = 0; j < sim.length; j++) sim[j].av -= wait;
      top.av = F.baseAV(top.spd);
    }
    return out;
  }

  // Smart full-auto skill picker (pure CT: s1=0, s2=2-3, s3=4-5; strength 1 < 2 < 3)
  function chooseSkill(u) {
    var silenced = u.hasStatus('silence');
    var mates = aliveOf(u.side === 'ally' ? battle.allies : battle.foes);
    var lowAlly = null, minRatio = 1, negTotal = 0;
    for (var i = 0; i < mates.length; i++) {
      var r = mates[i].hp / mates[i].maxHp;
      if (r < minRatio) { minRatio = r; lowAlly = mates[i]; }
      negTotal += mates[i].countNegative();
    }
    if (!silenced) {
      for (var si = u.skills.length - 1; si >= 1; si--) {
        if (u.cds[si] > 0) continue;
        var sk = u.skills[si];
        if (sk.dmgType === 'heal') {
          if (sk.scope === 'allyAll' && (minRatio < 0.78 || negTotal >= 2)) return { sk: sk, idx: si };
          if (sk.scope === 'allySingle' && (minRatio < 0.72 || (lowAlly && lowAlly.countNegative() >= 1))) return { sk: sk, idx: si };
          continue;
        }
        if (sk.dmgType === 'buff') {
          if (sk.scope === 'self' && u.hasStatus('taunt') && u.hasStatus('defUp')) continue;
          return { sk: sk, idx: si };
        }
        return { sk: sk, idx: si };
      }
    }
    return { sk: u.skills[0], idx: 0 };
  }

  function pickTargets(actor, skill) {
    var allies = aliveOf(actor.side === 'ally' ? battle.allies : battle.foes);
    var enemies = aliveOf(actor.side === 'ally' ? battle.foes : battle.allies);
    if (skill.scope === 'self') return [actor];
    if (skill.scope === 'allyAll') return allies;
    if (skill.scope === 'allySingle') {
      var best = allies[0], low = 2;
      for (var i = 0; i < allies.length; i++) {
        var r = allies[i].hp / allies[i].maxHp;
        if (r < low) { low = r; best = allies[i]; }
      }
      return best ? [best] : [];
    }
    if (!enemies.length) return [];
    if (skill.scope === 'all') return enemies;
    // Respect taunt for single/range enemy targeting!
    var taunters = enemies.filter(function (e) { return e.hasStatus('taunt'); });
    var primary;
    if (taunters.length) {
      primary = taunters[0];
    } else if (actor.side === 'foe') {
      // Weighted by formation slot hate!
      var sumH = 0;
      for (var h = 0; h < enemies.length; h++) sumH += enemies[h].hate;
      var roll = Math.random() * sumH;
      primary = enemies[0];
      for (var h2 = 0; h2 < enemies.length; h2++) {
        roll -= enemies[h2].hate;
        if (roll <= 0) { primary = enemies[h2]; break; }
      }
    } else {
      // Allies focus boss or broken target or lowest HP ratio target smartly
      primary = enemies[0];
      for (var e = 0; e < enemies.length; e++) {
        if (enemies[e].broken && !primary.broken) primary = enemies[e];
        else if (enemies[e].hp < primary.hp && enemies[e].broken === primary.broken) primary = enemies[e];
      }
    }
    if (skill.scope === 'range') {
      var out = [primary];
      for (var r2 = 0; r2 < enemies.length && out.length < 2; r2++) {
        if (enemies[r2] !== primary) out.push(enemies[r2]);
      }
      return out;
    }
    return [primary];
  }

  function applyStartOfTurnTicks(u) {
    if (!u.alive) return true;
    // Recovery from BREAK at start of broken unit's turn!
    if (u.broken) {
      u.broken = false;
      u.curBreak = u.maxBreak;
      spawnPopup(u, 'RECOVER', '#a8d4ff', 1, -18);
    }
    // Boss CC DR countdown
    if (u.isBoss && u.ccDrStage > 0) {
      u.ccDrResetTurns -= 1;
      if (u.ccDrResetTurns <= 0) u.ccDrStage = 0;
    }
    // Assault escalation per boss turn (brisk climax even for ☆7 endgame squads!)
    if (u.isBoss && battle.mode === 'assault') {
      battle.assaultBossTurns += 1;
      var t = battle.assaultBossTurns;
      u.assaultEsc = 1 + 0.20 * t + (t >= 7 ? 0.55 * (t - 6) : 0) + (t >= 11 ? 1.85 * (t - 10) : 0);
    }
    // Ramp ability (Mizuchi)
    if (u.abEff && u.abEff.rampMagPct) {
      u.rampStacks = Math.min(u.abEff.rampMax || 5, u.rampStacks + 1);
    }
    // Koharu passive turn heal lowest ally
    if (u.abEff && u.abEff.turnHealLowestPct) {
      var mates = aliveOf(u.side === 'ally' ? battle.allies : battle.foes);
      var low = mates[0];
      for (var m = 1; m < mates.length; m++) if (mates[m].hp / mates[m].maxHp < low.hp / low.maxHp) low = mates[m];
      if (low && low.hp < low.maxHp) healUnit(low, Math.round(low.maxHp * u.abEff.turnHealLowestPct), u, true);
    }
    // Self-regen from 4-piece set bonus
    if (u.mods && u.mods.selfRegenPct > 0 && u.hp < u.maxHp) {
      healUnit(u, Math.round(u.maxHp * u.mods.selfRegenPct), u, true);
    }
    // Regen status
    if (u.hasStatus('regen') && u.hp < u.maxHp) {
      healUnit(u, Math.round(u.maxHp * 0.08), u, true);
    }
    // DoT ticks (burn / frost / bleed / poison) — capped reasonably vs raid/assault bosses
    var dots = [
      { id: 'burn',   pct: 0.055, col: '#ff8a50' },
      { id: 'frost',  pct: 0.045, col: '#7be8ff' },
      { id: 'bleed',  pct: 0.060, col: '#ff6078' },
      { id: 'poison', pct: 0.055, col: '#cf82ff' }
    ];
    for (var d = 0; d < dots.length; d++) {
      if (!u.hasStatus(dots[d].id)) continue;
      var raw = Math.round(u.maxHp * dots[d].pct);
      if (u.isBoss) raw = Math.min(raw, battle.mode === 'assault' ? 1400 : Math.max(80, Math.round(u.maxHp * 0.018)));
      dealRawDamage(u, raw, dots[d].col, false, null);
      if (!u.alive) return false;
    }
    // Reduce skill cooldowns at start of unit's turn
    for (var c = 1; c < u.cds.length; c++) if (u.cds[c] > 0) u.cds[c] -= 1;

    // Hard CC skip checks
    if (u.hasStatus('stun') || u.hasStatus('freeze') || u.hasStatus('sleep')) {
      var lbl = u.hasStatus('stun') ? 'STUN!' : u.hasStatus('freeze') ? 'FREEZE!' : 'SLEEP';
      spawnPopup(u, lbl, '#ffe078', 1, -14);
      pushLog(u.shortName + ' は行動できない！', 'txt-dim');
      tickStatusDurations(u);
      return false;
    }
    return true;
  }

  function tickStatusDurations(u) {
    var oldSpd = F.getEffSpd(u);
    var next = [];
    for (var i = 0; i < u.statuses.length; i++) {
      var s = u.statuses[i];
      s.dur -= 1;
      if (s.dur > 0) next.push(s);
    }
    u.statuses = next;
    var newSpd = F.getEffSpd(u);
    if (oldSpd !== newSpd && u.av > 0) u.av = u.av * (oldSpd / newSpd);
  }

  function healUnit(target, amount, healer, silent) {
    if (!target.alive || !Number.isFinite(amount) || amount <= 0) return 0;
    var mul = 1 + (healer && healer.mods ? (healer.mods.healPct || 0) : 0);
    if (target.hasStatus('poison')) mul *= 0.72;
    if (battle.mode === 'assault' && target.side === 'ally') {
      var red = Math.min(0.80, 0.05 * Math.floor(battle.assaultBossTurns / 2));
      mul *= (1 - red);
    }
    var raw = amount * mul;
    var val = Number.isFinite(raw) ? Math.max(1, Math.round(raw)) : 1;
    var beforeHp = Number.isFinite(target.hp) ? target.hp : 0;
    target.hp = Math.min(target.maxHp, beforeHp + val);
    if (healer) healer.healDone = (healer.healDone || 0) + Math.max(0, target.hp - beforeHp);
    if (!silent) {
      spawnPopup(target, '+' + val, '#7ef5a8', 2);
      spawnVfx('heal', target.x, target.y - 16, 1.35);
    } else {
      spawnPopup(target, '+' + val, '#6be09a', 1, -8);
    }
    return val;
  }

  function dealRawDamage(target, dmg, color, isCrit, attacker, tag) {
    if (!target.alive) return;
    var safeDmg = Number.isFinite(dmg) ? Math.max(1, Math.round(dmg)) : 1;
    if (attacker) attacker.dmgDealt = (attacker.dmgDealt || 0) + safeDmg;
    target.dmgTaken = (target.dmgTaken || 0) + safeDmg;
    // Assault boss takes huge score without dying!
    if (target.isBoss && battle.mode === 'assault') {
      battle.assaultScore += safeDmg;
      target.hurtT = 0.16;
      var asPop = spawnPopup(target, String(safeDmg), isCrit ? '#ffe866' : (color || '#fff8eb'), 2);
      if (isCrit) spawnPopup(target, 'CRIT!', '#ffd24d', 1, -10, asPop);
      else if (tag) spawnPopup(target, tag, tag === 'WEAK' ? '#ff9966' : '#9bb4d4', 1, -10, asPop);
      return;
    }
    var rem = safeDmg;
    if (target.shieldBar > 0) {
      var absorbed = Math.min(target.shieldBar, rem);
      target.shieldBar = Math.max(0, target.shieldBar - absorbed);
      rem -= absorbed;
    }
    target.hp = (Number.isFinite(target.hp) ? target.hp : target.maxHp) - rem;
    target.hurtT = 0.18;
    // Wake from sleep on damage
    if (rem > 0 && target.hasStatus('sleep')) removeStatus(target, 'sleep');

    // Guts survival
    if (target.hp <= 0 && target.hasStatus('guts')) {
      target.hp = 1;
      removeStatus(target, 'guts');
      spawnPopup(target, 'GUTS!', '#fff08a', 2, -20);
      pushLog(target.shortName + ' は不屈で踏みとどまった！', 'txt-gold');
    }

    // Multi-phase boss threshold check (66% / 33%)
    if (target.isBoss && target.alive && target.bossPhases > 1 && target.hp > 0) {
      var ratio = target.hp / target.maxHp;
      var nextPh = target.curPhase;
      if (target.bossPhases === 2 && ratio <= 0.50 && target.curPhase < 2) nextPh = 2;
      if (target.bossPhases === 3 && ratio <= 0.66 && target.curPhase < 2) nextPh = 2;
      if (target.bossPhases === 3 && ratio <= 0.33 && target.curPhase < 3) nextPh = 3;
      if (nextPh > target.curPhase) {
        target.curPhase = nextPh;
        target.atk = Math.round(target.atk * 1.12);
        target.mag = Math.round(target.mag * 1.12);
        target.broken = false;
        target.curBreak = target.maxBreak;
        upsertStatus(target, 'atkUp', 2);
        showStageBanner(target.shortName + ' — 第' + nextPh + '段階へ移行！');
        IKAI.AUDIO.play('bossWarn');
        spawnRing(target.x, target.y - 40, 10, 78, '#ff6e54', 0.42, 3.5);
        target.scalePop = 0.14;
        target.flashT = 0.14;
        target.flashCol = '#ff986e';
        triggerHitstop(0.08);
        pushLog(target.shortName + ' の気迫が跳ね上がった！（第' + nextPh + '段階）', 'txt-bad');
      }
    }

    var dmgPop = spawnPopup(target, String(safeDmg), isCrit ? '#ffe45c' : (color || '#fff8eb'), isCrit ? 2 : 1.7);
    if (isCrit) spawnPopup(target, 'CRIT!', '#ffd24d', 1, -10, dmgPop);
    else if (tag) spawnPopup(target, tag, tag === 'WEAK' ? '#ff9966' : '#9bb4d4', 1, -10, dmgPop);

    if (target.hp <= 0) {
      target.hp = 0;
      target.alive = false;
      target.statuses = [];
      pushLog(target.shortName + ' を撃破！', target.side === 'foe' ? 'txt-ok' : 'txt-bad');
      if (attacker && attacker.alive && attacker.abEff && attacker.abEff.killHealPct) {
        healUnit(attacker, Math.round(attacker.maxHp * attacker.abEff.killHealPct), attacker, true);
      }
    }
  }

  function startNextTurn() {
    if (checkWaveOrBattleEnd()) return;

    // Queued counter-attack executes alone before advancing AV (strictly NO simultaneous attacks!)
    if (battle.counters.length > 0) {
      var ctr = battle.counters.shift();
      if (ctr.actor.alive && ctr.target.alive && !ctr.actor.hasStatus('stun') && !ctr.actor.hasStatus('freeze')) {
        beginAction(ctr.actor, ctr.actor.skills[0], 0, [ctr.target], true, ctr.stunCh);
        return;
      }
    }

    // Turn safety cap prevents infinite stalemate since manual retreat was removed
    battle.turnCount += 1;
    var maxTurns = (IKAI.CONFIG && IKAI.CONFIG.MAX_BATTLE_TURNS) || 240;
    if (battle.mode !== 'assault' && battle.turnCount > maxTurns) {
      pushLog('規定行動に達し帰還した', 'txt-warn');
      finishBattle(false);
      return;
    }
    if (battle.mode === 'assault' && battle.turnCount > 320) {
      pushLog('規定行動に達し総力戦決着！', 'txt-gold');
      finishBattle(true);
      return;
    }

    var pool = aliveOf(battle.allies).concat(aliveOf(battle.foes));
    pool.sort(function (a, b) {
      if (Math.abs(a.av - b.av) > 0.01) return a.av - b.av;
      var sa = F.getEffSpd(a), sb = F.getEffSpd(b);
      if (sa !== sb) return sb - sa;
      if (a.side !== b.side) return a.side === 'ally' ? -1 : 1;
      return a.slot - b.slot;
    });
    var actor = pool[0];
    var dt = Math.max(0, actor.av);
    if (dt > 0) {
      for (var i = 0; i < pool.length; i++) pool[i].av -= dt;
    }
    actor.av = F.baseAV(F.getEffSpd(actor)); // Reset actor AV cleanly!
    actor.actsDone = (actor.actsDone || 0) + 1;
    if (actor.abEff && actor.abEff.evenTurnAtkUp && (actor.actsDone % 2 === 0)) {
      upsertStatus(actor, 'atkUp', 2);
    }

    var canAct = applyStartOfTurnTicks(actor);
    if (checkWaveOrBattleEnd()) return;
    if (!canAct) {
      battle.phase = 'ready';
      battle.phaseTimer = 0.28;
      return;
    }

    var pick = chooseSkill(actor);
    var targets = pickTargets(actor, pick.sk);
    if (!targets.length) {
      tickStatusDurations(actor);
      battle.phase = 'ready';
      battle.phaseTimer = 0.16;
      return;
    }
    beginAction(actor, pick.sk, pick.idx, targets, false, 0);
  }

  function beginAction(actor, skill, skillIdx, targets, isCounter, counterStun) {
    battle.phase = 'action';
    battle.activeUnit = actor;
    battle.activeSkill = skill;
    battle.activeSkillIdx = skillIdx;
    battle.activeTargets = targets;
    battle.activeIsCounter = isCounter;
    battle.activeCounterStun = counterStun || 0;
    battle.activeStep = 'windup';
    var willCutin = !isCounter && (skillIdx === 2 || skill.isUlt);
    var cMode = IKAI.STATE.get().settings.cutinMode;
    var cutinPlays = willCutin && (cMode === 'always' || (cMode === 'boss' && battle.stage && battle.stage.isBossStage));
    battle.activeTimer = cutinPlays ? 0.56 : ((skillIdx === 2 && !isCounter) ? 0.30 : 0.18);
    battle.hitIdx = 0;
    battle.hitTotal = Math.max(1, skill.hits || 1);
    battle.activeTotalDmg = 0;
    for (var ti = 0; ti < targets.length; ti++) targets[ti].popSeq = 0;
    actor.anim = 'atk';

    var tText = skill.scope === 'all' ? '敵全体'
      : skill.scope === 'allyAll' ? '味方全体'
      : skill.scope === 'self' ? '自身'
      : skill.scope === 'range' ? (targets[0].shortName + (targets.length > 1 ? ' 他' : ''))
      : targets[0].shortName;

    battle.actionBanner = {
      actorName: actor.shortName,
      actorSide: actor.side,
      skillName: (isCounter ? '【反撃】' : '') + skill.name,
      dmgType: skill.dmgType,
      targetText: tText,
      el: actor.el,
      isUlt: skillIdx === 2 && !isCounter
    };

    if (!isCounter && skillIdx >= 1) {
      var ctVal = skill.ct;
      if (skillIdx === 1 && actor.mods && actor.mods.s2CtRed) ctVal = Math.max(1, ctVal - actor.mods.s2CtRed);
      actor.cds[skillIdx] = ctVal + 1;
    }
    if (!isCounter && (skillIdx === 2 || skill.isUlt)) {
      showCutin(actor, skill);
    }
    if (actor.isBike || actor.isCar) IKAI.AUDIO.play((!isCounter && skillIdx === 2) ? 'bikeUlt' : 'bike');
  }

  function playHitSe(actor, sk, isCrit) {
    if (isCrit) { IKAI.AUDIO.play('crit'); return; }
    if (sk.dmgType === 'mag') {
      IKAI.AUDIO.play('hit_' + (actor.el || 'neutral'));
      return;
    }
    if (actor.cls === 'warrior' || actor.cls === 'assassin') IKAI.AUDIO.play('hitSlash');
    else if (actor.cls === 'archer') IKAI.AUDIO.play('hitPierce');
    else if (actor.cls === 'knight' || actor.cls === 'mechanic') IKAI.AUDIO.play('hitBlunt');
    else IKAI.AUDIO.play('hitPhys');
  }

  function executeHit() {
    var actor = battle.activeUnit;
    var sk = battle.activeSkill;
    var targets = battle.activeTargets;
    var isLast = (battle.hitIdx === battle.hitTotal - 1);
    var isFirstHit = (battle.hitIdx === 0);
    var allySide = actor.side === 'ally' ? battle.allies : battle.foes;
    var foeSide = actor.side === 'ally' ? battle.foes : battle.allies;
    var hasKaito = hasAliveHero(foeSide, 'kaito');
    var hasLumina = hasAliveHero(allySide, 'lumina');

    // Trigger per-hero bespoke Skill 3 visual effect scaled to live target count & EVERY hit of multi-hit skills!
    if (!battle.activeIsCounter && (battle.activeSkillIdx === 2 || sk.isUlt) && targets.length > 0) {
      if (isFirstHit) IKAI.AUDIO.play('ult');
      var uScope = sk.scope || 'single';
      var uDmgType = sk.dmgType || 'phys';
      var hTotal = Math.max(1, battle.hitTotal || 1);
      var hIdx = battle.hitIdx || 0;
      var liveSnap = [];
      for (var ui = 0; ui < targets.length; ui++) {
        var tu = targets[ui];
        if (tu && tu.alive) {
          liveSnap.push({ x: tu.x, y: tu.y, isBoss: Boolean(tu.isBoss), isBig: Boolean(tu.isBig), alive: true, depthScale: tu.depthScale || 1 });
        }
      }
      if (!liveSnap.length) {
        for (var ui2 = 0; ui2 < targets.length; ui2++) {
          var tu2 = targets[ui2];
          if (tu2) liveSnap.push({ x: tu2.x, y: tu2.y, isBoss: Boolean(tu2.isBoss), isBig: Boolean(tu2.isBig), alive: false, depthScale: tu2.depthScale || 1 });
        }
      }
      var isMulti = hTotal > 1;
      var baseDur = (uScope === 'all' || uScope === 'allyAll') ? 0.84 : (uScope === 'range' ? 0.74 : 0.70);
      var uDur = isMulti ? (isLast ? baseDur * 0.86 : Math.max(0.36, baseDur * 0.56)) : baseDur;
      if (battle.ultFxList.length >= 8) battle.ultFxList.shift();
      battle.ultFxList.push({
        id: actor.id,
        kind: actor.kind,
        side: actor.side,
        el: actor.el,
        scope: uScope,
        dmgType: uDmgType,
        hitIdx: hIdx,
        hitTotal: hTotal,
        isFirstHit: isFirstHit,
        isLastHit: isLast,
        isAssault: battle.mode === 'assault',
        ax: actor.x,
        ay: actor.y,
        tx: liveSnap[0].x,
        ty: liveSnap[0].y,
        targets: liveSnap,
        t: 0,
        dur: uDur
      });
    }

    if (sk.dmgType === 'heal' || sk.dmgType === 'buff') {
      IKAI.AUDIO.play(sk.dmgType === 'heal' ? 'heal' : 'buff');
      for (var i = 0; i < targets.length; i++) {
        var t = targets[i];
        if (!t.alive) continue;
        if (sk.dmgType === 'heal') {
          healUnit(t, Math.round(actor.mag * sk.mult), actor, false);
          if (sk.cleanse) cleanseNegative(t, sk.cleanse);
          if (actor.abEff && actor.abEff.healShieldPct) t.shieldBar += Math.round(t.maxHp * actor.abEff.healShieldPct);
          if (actor.mods && actor.mods.healAddRegen && battle.activeSkillIdx >= 1) upsertStatus(t, 'regen', 2);
        }
        if (sk.shieldHpPct) {
          var sh = Math.round(t.maxHp * sk.shieldHpPct);
          t.shieldBar = Math.max(t.shieldBar, sh);
          spawnPopup(t, 'SHIELD', '#7be8ff', 1, -14);
          if (actor.abEff && actor.abEff.shieldGivesCrit) upsertStatus(t, 'critUp', 2);
        }
        for (var fx = 0; fx < sk.fx.length; fx++) {
          var ef = sk.fx[fx];
          if (ef.target === 'self') upsertStatus(actor, ef.id, ef.dur);
          else upsertStatus(t, ef.id, ef.dur);
        }
      }
      pushLog(actor.shortName + '「' + sk.name + '」→' + battle.actionBanner.targetText, 'txt-ok');
      return;
    }

    // Offensive skill hit
    var playedSe = false;
    var advancedOnCrit = false;
    var hitDmg = 0;
    for (var j = 0; j < targets.length; j++) {
      var tg = targets[j];
      if (!tg.alive) continue;
      // Evade check
      if (tg.hasStatus('evade') && Math.random() < 0.45) {
        spawnPopup(tg, 'MISS', '#b5e8ff', 1);
        continue;
      }
      var res = F.computeDamage(actor, tg, sk, { isS3: battle.activeSkillIdx === 2, hasYunoAura: false, hasKaitoAura: hasKaito, hasLuminaAura: hasLumina });
      hitDmg += res.dmg;
      var tag = res.elM > 1.05 ? 'WEAK' : (res.elM < 0.95 ? 'RESIST' : '');
      var col = sk.dmgType === 'mag' ? '#d4e4ff' : '#fff5e0';
      if (!playedSe) {
        playHitSe(actor, sk, res.isCrit);
        playedSe = true;
      }
      spawnVfx(sk.vfx || actor.el, tg.x + (Math.random() - 0.5) * 14, tg.y - (tg.isBoss ? 36 : 18), tg.isBoss ? 2.1 : 1.45);
      var hitDir = actor.side === 'ally' ? 1 : -1;
      var isHeavy = Boolean(res.isCrit || battle.activeSkillIdx === 2 || sk.isUlt);
      applyHitImpact(tg, hitDir, isHeavy, res.isCrit ? '#fff2a6' : (sk.dmgType === 'mag' ? '#d4e8ff' : '#fff8eb'));
      triggerHitstop(battle.activeSkillIdx === 2 ? 0.062 : (res.isCrit ? 0.048 : 0.024));
      var elCol = (C.EL_MAP[actor.el] && C.EL_MAP[actor.el].color) || '#ffe078';
      spawnSmear(tg.x, tg.y - (tg.isBoss ? 36 : 18), (hitDir > 0 ? -0.58 : 0.58) + (Math.random() - 0.5) * 0.65, tg.isBoss ? 54 : 34, '#fffaf0', isHeavy ? '#ffd65c' : elCol, isHeavy ? 0.17 : 0.12);
      if (isHeavy) {
        spawnRing(tg.x, tg.y - (tg.isBoss ? 36 : 18), 5, tg.isBoss ? 44 : 26, res.isCrit ? '#ffe466' : elCol, 0.22, 2.0);
        for (var hp = 0; hp < 4; hp++) {
          spawnParticle(tg.x, tg.y - (tg.isBoss ? 34 : 18), hitDir * (35 + Math.random() * 55), -20 - Math.random() * 45, hp % 2 ? '#fff8e0' : elCol, 2.5, 0.28);
        }
      }
      if (actor.isBike || actor.isCar) {
        var bPair = EL_SPARK[actor.el] || EL_SPARK.fire;
        for (var sp = 0; sp < 5; sp++) {
          spawnParticle(tg.x, tg.y - 10, (Math.random() - 0.5) * 90, -25 - Math.random() * 55, sp % 2 ? bPair[0] : bPair[1], 3, 0.35);
        }
      }
      dealRawDamage(tg, res.dmg, col, res.isCrit, actor, battle.hitIdx === 0 ? tag : '');
      if (sk.drain && res.dmg > 0 && actor.alive) healUnit(actor, Math.round(res.dmg * sk.drain), actor, true);
      if (res.isCrit && actor.abEff && actor.abEff.critDelay && tg.alive) {
        tg.av += F.baseAV(F.getEffSpd(tg)) * actor.abEff.critDelay;
      }
      if (res.isCrit && !advancedOnCrit && actor.alive && actor.abEff && actor.abEff.critAdvance) {
        actor.av = Math.max(0, actor.av - F.baseAV(F.getEffSpd(actor)) * actor.abEff.critAdvance);
        advancedOnCrit = true;
      }

      if (isLast && tg.alive) {
        // BREAK shield chip
        if (actor.side === 'ally' && tg.maxBreak > 0) {
          var brkVal = (sk.brk || 1) + Math.floor((actor.brk || 0) * 0.4);
          if (battle.activeSkillIdx === 1 && actor.mods && actor.mods.s2BrkAdd) brkVal += actor.mods.s2BrkAdd;
          if (actor.abEff && actor.abEff.bonusVs && tg.hasStatus(actor.abEff.bonusVs) && actor.abEff.brkBonus) brkVal += actor.abEff.brkBonus;
          if (res.elM > 1.05) brkVal += 1;
          chipBreak(tg, brkVal, actor);
        }
        if (sk.dispel) dispelPositive(tg, sk.dispel);
        if (sk.delay) tg.av += F.baseAV(F.getEffSpd(tg)) * sk.delay;
        for (var fi = 0; fi < sk.fx.length; fi++) {
          var ef2 = sk.fx[fi];
          if (ef2.target === 'self' || ef2.target === 'all') continue;
          addStatus(tg, ef2.id, ef2.dur, ef2.ch, actor);
        }
        if (battle.activeCounterStun > 0) addStatus(tg, 'stun', 1, battle.activeCounterStun, actor);

        // On-hit defensive passives
        if (tg.abEff && tg.abEff.hitShieldPct && Math.random() < 0.30) {
          tg.shieldBar = Math.max(tg.shieldBar, Math.round(tg.maxHp * tg.abEff.hitShieldPct));
        }
        if (tg.abEff && tg.abEff.hitWeaken && Math.random() < tg.abEff.hitWeaken) addStatus(actor, 'weaken', 2, 1, tg);
        if (tg.abEff && tg.abEff.counterFrost && Math.random() < tg.abEff.counterFrost) addStatus(actor, 'frost', 2, 1, tg);
        if (tg.abEff && tg.abEff.hitHealPct) healUnit(tg, Math.round(tg.maxHp * tg.abEff.hitHealPct), tg, true);
        // Queue counter-attack sequentially (only on non-counter hits!)
        if (!battle.activeIsCounter && actor.alive) {
          var wantsCounter = tg.hasStatus('counter') ||
            (tg.abEff && tg.abEff.tauntCounter && tg.hasStatus('taunt')) ||
            (tg.abEff && tg.abEff.counterChance && Math.random() < tg.abEff.counterChance);
          if (wantsCounter && battle.counters.length < 2) {
            battle.counters.push({ actor: tg, target: actor, stunCh: (tg.abEff && tg.abEff.counterStun) || 0 });
          }
        }
      }
    }

    battle.activeTotalDmg = (battle.activeTotalDmg || 0) + hitDmg;
    // Apply self/allyAll secondary effects on last hit
    if (isLast && actor.alive) {
      var mates = aliveOf(actor.side === 'ally' ? battle.allies : battle.foes);
      for (var f3 = 0; f3 < sk.fx.length; f3++) {
        var e3 = sk.fx[f3];
        if (e3.target === 'self') upsertStatus(actor, e3.id, e3.dur);
        else if (e3.target === 'all') for (var m = 0; m < mates.length; m++) upsertStatus(mates[m], e3.id, e3.dur);
      }
      if (sk.selfBuff) upsertStatus(actor, sk.selfBuff, 2);
      if (sk.shieldHpPct) for (var m2 = 0; m2 < mates.length; m2++) mates[m2].shieldBar = Math.max(mates[m2].shieldBar, Math.round(mates[m2].maxHp * sk.shieldHpPct));
      if (!battle.activeIsCounter && battle.activeSkillIdx === 2 && actor.abEff && actor.abEff.s3PartyHealPct) {
        for (var mh = 0; mh < mates.length; mh++) healUnit(mates[mh], Math.round(mates[mh].maxHp * actor.abEff.s3PartyHealPct), actor, true);
      }
      if (sk.partyCtRed || (battle.activeSkillIdx === 2 && actor.abEff && actor.abEff.s3PartyCtRed)) {
        var red = sk.partyCtRed || actor.abEff.s3PartyCtRed;
        for (var m3 = 0; m3 < mates.length; m3++) {
          if (mates[m3] === actor) continue;
          mates[m3].cds[1] = Math.max(0, mates[m3].cds[1] - red);
          mates[m3].cds[2] = Math.max(0, mates[m3].cds[2] - red);
        }
        spawnPopup(actor, 'CT-1!', '#fff099', 1, -20);
      }
      // Akari passive: ally hit accelerates her AV!
      if (actor.side === 'foe') {
        for (var a = 0; a < battle.allies.length; a++) {
          var al = battle.allies[a];
          if (al.alive && al.abEff && al.abEff.allyHitAvCut && al.av > 0 && Math.random() < 0.35) {
            al.av *= (1 - al.abEff.allyHitAvCut);
          }
        }
      }
      pushLog((battle.activeIsCounter ? '反撃 ' : '') + actor.shortName + '→' + battle.actionBanner.targetText + ' ' + (battle.activeTotalDmg || 0) + ' [' + sk.name + ']', actor.side === 'ally' ? '' : 'txt-sub');
    }
  }

  function checkWaveOrBattleEnd() {
    var alliesAlive = aliveOf(battle.allies).length;
    var foesAlive = aliveOf(battle.foes).length;
    if (alliesAlive === 0) {
      finishBattle(false);
      return true;
    }
    if (foesAlive === 0) {
      if (battle.waveIdx + 1 < battle.totalWaves) {
        battle.phase = 'wave_clear';
        battle.phaseTimer = 0.55;
        battle.actionBanner = null;
        return true;
      }
      finishBattle(true);
      return true;
    }
    return false;
  }

  function finishBattle(won) {
    clearCutin();
    battle.phase = 'result';
    battle.actionBanner = null;
    battle.activeUnit = null;
    battle.hitstopTimer = 0;
    var st = battle.stage;
    var g = IKAI.STATE.get();
    var summary = { won: won, gold: 0, extras: [], drops: [], soldCount: 0, soldGold: 0, soldShards: 0, unlockedHero: null, medal: 0 };

    if (st.mode === 'assault') {
      // Total Assault always awards score-based currency when party falls!
      var score = battle.assaultScore;
      var asDef = IKAI.DATA_WORLD.ASSAULTS.filter(function (x) { return x.id === st.assaultId; })[0];
      var curGain = Math.max(8, Math.round(Math.sqrt(score) * 0.45));
      var gGain = Math.max(200, Math.round(score * 0.06));
      g.currencies.assault += curGain;
      g.currencies.gold += gGain;
      summary.gold = gGain;
      summary.extras.push('得点 ' + score.toLocaleString('ja-JP'));
      summary.extras.push('戦功章 +' + curGain);
      if (score > (g.progress.assaultBest[st.assaultId] || 0)) {
        g.progress.assaultBest[st.assaultId] = score;
        summary.extras.push('自己新記録！');
      }
      if (asDef) {
        var claimed = g.progress.assaultClaimed[st.assaultId] || [];
        for (var mi = 0; mi < asDef.milestones.length; mi++) {
          var ms = asDef.milestones[mi];
          if (score >= ms.score && claimed.indexOf(mi) < 0) {
            claimed.push(mi);
            g.currencies.assault += ms.cur;
            g.currencies.gold += ms.gold;
            g.currencies.core += ms.core;
            summary.extras.push('初回達成(' + ms.score.toLocaleString('ja-JP') + ') 戦功章+' + ms.cur + (ms.core ? ' 星核+' + ms.core : ''));
          }
        }
        g.progress.assaultClaimed[st.assaultId] = claimed;
      }
      IKAI.AUDIO.play('win');
      showStageBanner('総力戦終了 — 得点 ' + score.toLocaleString('ja-JP') + ' / 戦功章 +' + curGain);
    } else if (won) {
      IKAI.AUDIO.play('win');
      g.stats.battlesWon += 1;
      var isFirst = !g.progress.clearedStages[st.id];

      if (st.mode === 'normal' || st.mode === 'event') {
        g.progress.clearedStages[st.id] = 1;
        g.progress.lastFarmStageId = st.id;
        g.currencies.gold += st.gold;
        summary.gold += st.gold;
        if (st.eventCur && st.eventCurId && g.currencies[st.eventCurId] !== undefined) {
          g.currencies[st.eventCurId] += st.eventCur;
          summary.extras.push((st.eventCurName || '素材') + ' +' + st.eventCur);
        }
        // Equipment drop (ALWAYS ☆! Balanced density so 600-slot bag stays comfortable during long loops)
        var eqRolls = st.isBossStage ? (1 + (Math.random() < 0.55 ? 1 : 0)) : (Math.random() < 0.72 ? 1 : 0);
        var slots = ['weapon', 'armor', 'acc1', 'acc2'];
        for (var r = 0; r < eqRolls; r++) {
          var sl = slots[Math.floor(Math.random() * 4)];
          var eqId = st.setId.replace('set_', 'eq_') + '_' + sl;
          var dr = IKAI.STATE.addEquipDrop(eqId, IKAI.STATE.rollDropQuality(st.stars), true);
          if (dr.kept) summary.drops.push(dr.def.name + '[' + C.QUALITIES[dr.quality].name + ']');
          else { summary.soldCount++; summary.soldGold += dr.soldGold; summary.soldShards += (dr.soldShards || 0); }
        }
        // Shard drop
        if (st.shardPool && st.shardPool.length && (st.isBossStage || Math.random() < 0.48)) {
          var sid = st.shardPool[Math.floor(Math.random() * st.shardPool.length)];
          var sq = st.isBossStage ? 2 : 1;
          IKAI.STATE.addShards(sid, sq);
          summary.extras.push(IKAI.DATA_HEROES.MAP[sid].name + 'の欠片 +' + sq);
        }
        if (isFirst && st.mode === 'normal') {
          g.currencies.gold += st.firstGold;
          summary.gold += st.firstGold;
          if (st.firstHero) {
            if (IKAI.STATE.grantHero(st.firstHero)) {
              summary.unlockedHero = IKAI.DATA_HEROES.MAP[st.firstHero].name;
              summary.extras.push('仲間加入：' + summary.unlockedHero + '！');
            }
          }
        }
        // AUTO-LOOP CLEAR EXCLUSIVE: 異界メダル!
        if (battle.autoLoopSnapshot && st.medalAuto) {
          g.currencies.medal += st.medalAuto;
          g.stats.autoLoopClears += 1;
          summary.medal = st.medalAuto;
          summary.extras.push('異界メダル +' + st.medalAuto);
        }
      } else if (st.mode === 'tower') {
        var curMax = g.progress.towers[st.towerId] || 0;
        if (st.floor > curMax) {
          g.progress.towers[st.towerId] = st.floor;
          g.currencies.tower += st.firstTowerCur;
          g.currencies.gold += st.firstGold;
          summary.gold += st.firstGold;
          summary.extras.push('初回 塔の証 +' + st.firstTowerCur);
          if (st.firstCore > 0) {
            g.currencies.core += st.firstCore;
            summary.extras.push('星核 +' + st.firstCore);
          }
        } else {
          g.currencies.gold += st.gold;
          summary.gold += st.gold;
        }
      } else if (st.mode === 'raid') {
        g.stats.raidWins += 1;
        g.currencies.raid += st.raidCur;
        g.currencies.gold += st.gold;
        summary.gold += st.gold;
        summary.extras.push('討伐の印 +' + st.raidCur);
        // Finite Raid Lv.1..Lv.10 progression (NO first-clear bonus!)
        if (IKAI.STATE.unlockNextRaidLv) {
          var prevMax = IKAI.STATE.getRaidMaxLv(st.raidId);
          var newMax = IKAI.STATE.unlockNextRaidLv(st.raidId, st.raidLv || st.tier || 1);
          if (newMax > prevMax) summary.extras.push('Lv.' + newMax + ' 解放！');
        }
        var rRolls = st.eqRolls || 1;
        var rSlots = ['weapon', 'armor', 'acc1', 'acc2'];
        for (var rr = 0; rr < rRolls; rr++) {
          var rSl = rSlots[Math.floor(Math.random() * 4)];
          var rDr = IKAI.STATE.addEquipDrop(st.setId.replace('set_', 'eq_') + '_' + rSl, Math.min(4, IKAI.STATE.rollDropQuality(st.stars) + (Math.random() < 0.25 ? 1 : 0)), true);
          if (rDr.kept) summary.drops.push(rDr.def.name + '[' + C.QUALITIES[rDr.quality].name + ']');
          else { summary.soldCount++; summary.soldGold += rDr.soldGold; summary.soldShards += (rDr.soldShards || 0); }
        }
        if (battle.autoLoopSnapshot && st.medalAuto) {
          g.currencies.medal += st.medalAuto;
          g.stats.autoLoopClears += 1;
          summary.medal = st.medalAuto;
          summary.extras.push('異界メダル +' + st.medalAuto);
        }
      } else if (st.mode === 'arena') {
        g.stats.arenaWins += 1;
        var m = st.arenaMatch;
        g.currencies.arena += m.arenaCur;
        g.currencies.gold += m.gold;
        summary.gold += m.gold;
        summary.extras.push('闘技の勲章 +' + m.arenaCur);
        // Clear matched challenger so next Arena visit starts with online-style search!
        IKAI.STATE.clearArenaMatch();
      }

      var bMsg = '勝利！ 金+' + summary.gold + (summary.medal ? ' 枚+' + summary.medal : '');
      if (summary.unlockedHero) bMsg = '制覇！ ' + summary.unlockedHero + ' が加入！';
      showStageBanner(bMsg);
      pushLog('勝利 金+' + summary.gold + (summary.drops.length ? ' 装備' + summary.drops.length : '') + (summary.soldShards ? ' 欠片+' + summary.soldShards : ''), 'txt-gold');
    } else {
      if (st.mode === 'arena') IKAI.STATE.clearArenaMatch();
      IKAI.AUDIO.play('lose');
      showStageBanner('敗北 — 編成や装備を整えて再挑戦');
      pushLog('敗北 — 態勢を立て直して再挑戦', 'txt-bad');
    }

    battle.session.runs += 1;
    if (won || st.mode === 'assault') {
      if (won) battle.session.wins += 1;
      battle.session.gold += summary.gold + summary.soldGold;
      battle.session.medal += summary.medal;
      battle.session.kept += summary.drops.length;
      battle.session.sold += summary.soldCount;
      battle.session.soldShards = (battle.session.soldShards || 0) + (summary.soldShards || 0);
    }
    battle.result = summary;
    var willContinue = (st.mode === 'tower' && won && g.settings.towerAutoClimb && st.floor < 100) ||
      (won && g.settings.autoLoop && (st.mode === 'normal' || st.mode === 'event' || st.mode === 'raid'));
    battle.phaseTimer = willContinue ? 1.05 : 1.75;
    battle.rev += 1;
    IKAI.STATE.save();
    IKAI.STATE.emit('battleEnd');
    if (battle.onHudEvent) battle.onHudEvent('result', summary);
  }

  function step(rawDt) {
    if (!battle.stage) return;
    var spdMul = IKAI.STATE.get().settings.speed || 1;
    var dt = Math.min(0.05, rawDt) * spdMul;

    if (battle.bannerTimer > 0) {
      battle.bannerTimer -= rawDt;
      if (battle.bannerTimer <= 0) hideStageBanner();
    }

    // Hitstop: brief crisp impact freeze on contact without shaking the screen!
    if (battle.hitstopTimer > 0) {
      battle.hitstopTimer = Math.max(0, battle.hitstopTimer - rawDt * Math.min(1.6, 0.7 + spdMul * 0.3));
      var hsU = battle.allies.concat(battle.foes);
      for (var hi = 0; hi < hsU.length; hi++) {
        if (hsU[hi].flashT > 0) hsU[hi].flashT = Math.max(0, hsU[hi].flashT - rawDt * 0.45);
      }
      return;
    }

    // Track active combat duration for live DPS calculation
    var inCombat = (battle.phase === 'ready' || battle.phase === 'action');
    if (inCombat) {
      battle.elapsedSec += dt;
    }

    // Idle march outside battle ALWAYS stays 1x; all in-battle movement & combat follow battle speed (x1/x2/x3)!
    var isIdleMarch = (battle.phase === 'march_idle');
    var animSpd = isIdleMarch ? 1.0 : Math.min(2.6, spdMul * 0.78 + 0.22);
    var allU = battle.allies.concat(battle.foes);
    for (var i = 0; i < allU.length; i++) {
      var u = allU[i];
      u.animT += rawDt * (u.anim === 'walk' ? 8.8 : 5.5) * animSpd;
      if (u.hurtT > 0) u.hurtT = Math.max(0, u.hurtT - rawDt);
      if (u.flashT > 0) u.flashT = Math.max(0, u.flashT - rawDt);
      u.dispHp += (u.hp - u.dispHp) * Math.min(1, rawDt * 14);
      if (u.trailHp > u.dispHp) u.trailHp += (u.dispHp - u.trailHp) * Math.min(1, rawDt * 3.8);
      else u.trailHp = u.dispHp;
      u.dispBreak += (u.curBreak - u.dispBreak) * Math.min(1, rawDt * 14);
      u.lunge += (0 - u.lunge) * Math.min(1, rawDt * 12);
      u.knockX += (0 - u.knockX) * Math.min(1, rawDt * 15);
      u.tilt += (0 - u.tilt) * Math.min(1, rawDt * 14);
      u.scalePop += (0 - u.scalePop) * Math.min(1, rawDt * 14);
      if (battle.phase === 'march_idle') {
        u.dispAvRatio += (0 - u.dispAvRatio) * Math.min(1, rawDt * 8);
      } else if (u.alive) {
        var bAv = F.baseAV(F.getEffSpd(u));
        var visAv = Math.max(0, u.av);
        var targetR = (battle.activeUnit === u) ? 1 : Math.max(0, Math.min(1, 1 - (visAv / Math.max(1, bAv))));
        u.dispAvRatio += (targetR - u.dispAvRatio) * Math.min(1, rawDt * 13);
      } else {
        u.dispAvRatio = 0;
      }
    }

    // Update bespoke Skill 3 effects (supports multi-hit simultaneous/layered bursts), VFX, smears, rings, popups, particles
    var uStep = rawDt * Math.min(1.9, 0.74 + spdMul * 0.32);
    for (var ufi = battle.ultFxList.length - 1; ufi >= 0; ufi--) {
      battle.ultFxList[ufi].t += uStep;
      if (battle.ultFxList[ufi].t >= battle.ultFxList[ufi].dur) battle.ultFxList.splice(ufi, 1);
    }
    for (var v = battle.vfx.length - 1; v >= 0; v--) {
      battle.vfx[v].t += dt;
      if (battle.vfx[v].t >= battle.vfx[v].dur) battle.vfx.splice(v, 1);
    }
    for (var sm = battle.smears.length - 1; sm >= 0; sm--) {
      battle.smears[sm].t += rawDt * Math.min(1.6, 0.75 + spdMul * 0.25);
      if (battle.smears[sm].t >= battle.smears[sm].dur) battle.smears.splice(sm, 1);
    }
    for (var rg = battle.rings.length - 1; rg >= 0; rg--) {
      battle.rings[rg].t += rawDt * Math.min(1.6, 0.75 + spdMul * 0.25);
      if (battle.rings[rg].t >= battle.rings[rg].dur) battle.rings.splice(rg, 1);
    }
    for (var p = battle.popups.length - 1; p >= 0; p--) {
      var pp = battle.popups[p];
      pp.life -= rawDt * Math.min(1.6, 0.7 + spdMul * 0.3);
      pp.y += pp.vy * rawDt;
      pp.vy *= 0.90;
      if (pp.life <= 0) battle.popups.splice(p, 1);
    }
    for (var pt = battle.particles.length - 1; pt >= 0; pt--) {
      var pr = battle.particles[pt];
      pr.life -= rawDt;
      pr.x += pr.vx * rawDt;
      pr.y += pr.vy * rawDt;
      if (pr.life <= 0) battle.particles.splice(pt, 1);
    }

    // Main Battle State Machine: march_idle stays calm 1x; in-battle movement scales with battle speed (dt)!
    var idleDt = Math.min(0.05, rawDt);
    if (battle.phase === 'march_idle') {
      battle.moving = true;
      battle.scrollX += 46 * idleDt;
      for (var mi = 0; mi < battle.allies.length; mi++) {
        var mal = battle.allies[mi];
        mal.anim = 'walk';
        mal.x = mal.baseX;
        if ((mal.isBike || mal.isCar) && Math.random() < 0.30) {
          spawnExhaust(mal, 1, -46);
        }
      }
      return;
    }

    if (battle.phase === 'walk') {
      battle.moving = true;
      battle.scrollX += 84 * dt;
      for (var a = 0; a < battle.allies.length; a++) {
        var al = battle.allies[a];
        if (!al.alive) continue;
        al.anim = 'walk';
        if ((al.isBike || al.isCar) && Math.random() < 0.42) {
          spawnExhaust(al, 1, -56 * spdMul);
        }
      }
      var prog = 1 - Math.max(0, battle.phaseTimer / 1.00);
      for (var f = 0; f < battle.foes.length; f++) {
        var fo = battle.foes[f];
        fo.x = fo.baseX + Math.round((1 - prog) * 165);
      }
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) {
        battle.moving = false;
        for (var a2 = 0; a2 < battle.allies.length; a2++) battle.allies[a2].anim = 'idle';
        for (var f2 = 0; f2 < battle.foes.length; f2++) battle.foes[f2].x = battle.foes[f2].baseX;
        battle.phase = 'ready';
        battle.phaseTimer = 0.14;
      }
    } else if (battle.phase === 'ready') {
      battle.moving = false;
      // Continuously advance AV gauges even during brief transition (no simultaneous attacks!)
      // Scale rate gently & preserve deep negative queue order so 12-unit Assault NEVER starves slower allies or BOSS!
      var rScale = battle.allies.length > 4 ? (4 / battle.allies.length) : 1;
      var rTick = dt * 36 * rScale;
      for (var ri = 0; ri < allU.length; ri++) {
        if (allU[ri].alive) allU[ri].av = Math.max(-2400, allU[ri].av - rTick);
      }
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) startNextTurn();
    } else if (battle.phase === 'action') {
      battle.moving = false;
      // Advance other units' AV gauges smoothly WHILE someone is attacking (strictly sequential execution!)
      var aScale = battle.allies.length > 4 ? (4 / battle.allies.length) : 1;
      var aTick = dt * 34 * aScale;
      for (var ai2 = 0; ai2 < allU.length; ai2++) {
        var ou = allU[ai2];
        if (ou.alive && ou !== battle.activeUnit) {
          ou.av = Math.max(-2400, ou.av - aTick);
        }
      }
      battle.activeTimer -= dt;
      var act = battle.activeUnit;
      if (!act) { battle.phase = 'ready'; return; }
      if (battle.activeStep === 'windup') {
        act.lunge = (act.side === 'ally' ? 1 : -1) * ((act.isBike || act.isCar ? 22 : 13) + ((battle.mode === 'assault' && act.side === 'ally' && battle.allies.length > 4) ? Math.max(0, Math.round((185 - act.baseX) * 0.22)) : 0));
        if (battle.activeTimer <= 0) {
          battle.activeStep = 'strike';
          act.scalePop = 0.08;
          executeHit();
          battle.hitIdx += 1;
          battle.activeTimer = battle.hitIdx < battle.hitTotal ? 0.14 : 0.22;
        }
      } else if (battle.activeStep === 'strike') {
        if (battle.activeTimer <= 0) {
          if (battle.hitIdx < battle.hitTotal) {
            act.lunge = (act.side === 'ally' ? 1 : -1) * ((act.isBike || act.isCar ? 25 : 16) + ((battle.mode === 'assault' && act.side === 'ally' && battle.allies.length > 4) ? Math.max(0, Math.round((185 - act.baseX) * 0.28)) : 0));
            act.scalePop = 0.08;
            executeHit();
            battle.hitIdx += 1;
            battle.activeTimer = battle.hitIdx < battle.hitTotal ? 0.14 : 0.22;
          } else {
            battle.activeStep = 'recover';
            act.anim = 'idle';
            battle.activeTimer = 0.14;
          }
        }
      } else {
        if (battle.activeTimer <= 0) {
          if (!battle.activeIsCounter && act.alive) tickStatusDurations(act);
          battle.activeUnit = null;
          battle.actionBanner = null;
          if (!checkWaveOrBattleEnd()) {
            battle.phase = 'ready';
            battle.phaseTimer = 0.12;
          }
        }
      }
    } else if (battle.phase === 'wave_clear') {
      battle.moving = true;
      battle.scrollX += 64 * dt;
      for (var wa = 0; wa < battle.allies.length; wa++) {
        if (battle.allies[wa].alive) battle.allies[wa].anim = 'walk';
      }
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) {
        spawnWave(battle.waveIdx + 1);
        battle.phase = 'walk';
        battle.phaseTimer = 1.00;
        battle.moving = true;
      }
    } else if (battle.phase === 'result') {
      // Victory march scales with battle speed during active battle wrap-up (march_idle remains calm 1x!)
      var gs = IKAI.STATE.get();
      var st = battle.stage;
      var won = Boolean(battle.result && battle.result.won);
      var willContinue = won && (
        (st.mode === 'tower' && gs.settings.towerAutoClimb && st.floor < 100) ||
        (gs.settings.autoLoop && (st.mode === 'normal' || st.mode === 'event' || st.mode === 'raid'))
      );
      var resDt = willContinue ? dt : idleDt;
      if (won) {
        battle.moving = true;
        battle.scrollX += 44 * resDt;
        for (var ra = 0; ra < battle.allies.length; ra++) {
          if (battle.allies[ra].alive) battle.allies[ra].anim = 'walk';
        }
      } else {
        battle.moving = false;
      }
      battle.phaseTimer -= resDt;
      if (battle.phaseTimer <= 0) {
        if (st.mode === 'tower' && won && gs.settings.towerAutoClimb && st.floor < 100) {
          startStage(IKAI.DATA_WORLD.buildTowerStage(st.towerId, st.floor + 1));
        } else if (won && gs.settings.autoLoop && (st.mode === 'normal' || st.mode === 'event' || st.mode === 'raid')) {
          startStage(st);
        } else {
          // Stay in the SAME location's seamless march (never abruptly warp to 1-1!) and unlock stage selection
          startIdleMarch(st);
        }
      }
    }
  }

  function isBattleLocked() {
    return Boolean(battle.stage && battle.phase !== 'march_idle');
  }

  function isInAutoLoopBattle() {
    return Boolean(battle.stage && battle.autoLoopSnapshot && battle.phase !== 'result' && battle.phase !== 'march_idle');
  }

  IKAI.ENGINE = {
    battle: battle,
    startIdleMarch: startIdleMarch,
    setIdleStage: function (stageObj) {
      if (battle.phase !== 'march_idle' || !stageObj) return;
      if (battle.stage && battle.stage.id === stageObj.id) return;
      battle.stage = stageObj;
      var hdr = document.getElementById('hdr-stage-title');
      if (hdr && !(document.body && document.body.classList.contains('is-upper-info'))) {
        hdr.textContent = '行軍中 — ' + (stageObj.shortName || '異界の街道');
      }
      battle.rev += 1;
    },
    syncIdleAllies: syncIdleAllies,
    startStage: startStage,
    startArena: startArena,
    retreat: retreat,
    setStageHeight: setStageHeight,
    step: step,
    getTurnOrderEntries: getTurnOrderEntries,
    isBattleLocked: isBattleLocked,
    isInAutoLoopBattle: isInAutoLoopBattle,
    resetSession: function () {
      battle.session.runs = 0;
      battle.session.wins = 0;
      battle.session.gold = 0;
      battle.session.medal = 0;
      battle.session.kept = 0;
      battle.session.sold = 0;
      battle.session.soldShards = 0;
    },
    restartCurrent: function () {
      var target = battle.lastStage || battle.stage;
      if (!target) return;
      if (target.mode === 'arena') return; // Arena uses online-style search flow
      startStage(target);
    }
  };
})(window);
