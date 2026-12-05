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
    mode: 'normal',
    waveIdx: 0,
    totalWaves: 1,
    phase: 'walk', // 'walk' | 'ready' | 'action' | 'wave_clear' | 'result'
    phaseTimer: 0,
    scrollX: 0,
    moving: true,
    allies: [],
    foes: [],
    activeUnit: null,
    activeSkill: null,
    activeTargets: [],
    activeStep: 'idle', // 'windup' | 'strike' | 'recover'
    activeTimer: 0,
    hitIdx: 0,
    hitTotal: 1,
    bannerText: '',
    bannerTimer: 0,
    actionBanner: null, // { actorName, actorSide, skillName, targetText, el, isUlt }
    vfx: [],
    popups: [],
    particles: [],
    log: [],
    result: null,
    assaultScore: 0,
    assaultBossTurns: 0,
    autoLoopSnapshot: false,
    shakeTimer: 0,
    shakeAmp: 0,
    counters: [], // queued single-unit counter attacks (executed sequentially, NEVER simultaneous!)
    cutinActive: false,
    session: { runs: 0, wins: 0, gold: 0, medal: 0, kept: 0, sold: 0 },
    onHudEvent: null
  };

  function makeUnit(cfg) {
    var u = {
      uid: cfg.uid,
      id: cfg.id,
      name: cfg.name,
      shortName: cfg.shortName || cfg.name,
      kind: cfg.kind, // 'hero' | 'enemy' | 'boss'
      side: cfg.side, // 'ally' | 'foe'
      slot: cfg.slot,
      pos: cfg.pos || 'front',
      hate: cfg.hate || 25,
      isBike: Boolean(cfg.isBike),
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
      assaultEsc: 1.0,
      res: cfg.res || {},
      mods: cfg.mods || {},
      abEff: cfg.abEff || null,
      skills: cfg.skills || [],
      cds: [0, 0, 0],
      statuses: [], // { id, dur }
      av: 0,
      alive: true,
      // Visual state
      x: 0, y: 0, baseX: 0, baseY: 0,
      anim: 'idle', // 'idle' | 'walk' | 'atk' | 'hurt'
      animT: Math.random() * 4,
      hurtT: 0,
      lunge: 0,
      popSeq: 0,
      // Lightweight battle contribution stats for MVP display in status drawer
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
    if (battle.particles.length >= 60) battle.particles.shift();
    battle.particles.push({ x: x, y: y, vx: vx, vy: vy, color: color, size: size || 3, life: life || 0.4, maxLife: life || 0.4 });
  }

  function triggerShake(amp, dur) {
    battle.shakeAmp = Math.max(battle.shakeAmp, amp);
    battle.shakeTimer = Math.max(battle.shakeTimer, dur);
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
    // Subaru party aura
    if (target.side === 'ally' && hasAliveHero(battle.allies, 'subaru')) resBonus += 0.12;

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
      spawnVfx('break', target.x, target.y - 16, target.isBoss ? 2.5 : 1.7);
      spawnPopup(target, 'BREAK!', '#ffe04d', 2, -24);
      triggerShake(4, 0.22);
      pushLog(target.shortName + ' が BREAK！行動遅延＆被ダメ150%！', 'txt-gold');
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

  // Snapshot allies cleanly so editing party/equip during auto-loop NEVER mutates current battle!
  function snapshotAllies() {
    var st = IKAI.STATE.get();
    var defs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var list = [];
    for (var i = 0; i < st.party.length; i++) {
      var id = st.party[i];
      var def = IKAI.DATA_HEROES.MAP[id];
      var cs = F.calcHeroStats(st, id, i, st.formation, syns);
      var u = makeUnit({
        uid: 'ally_' + i + '_' + id,
        id: id, name: def.name, shortName: def.name,
        kind: 'hero', side: 'ally', slot: i, pos: cs.pos, hate: cs.hate,
        isBike: def.isBike, isBoss: false,
        el: def.el, race: def.race, cls: def.cls, stars: cs.stars,
        hp: cs.hp, atk: cs.atk, mag: cs.mag, def: cs.def, mdef: cs.mdef,
        spd: cs.spd, crit: cs.crit, critDmg: cs.critDmg, brk: cs.brk,
        maxBreak: 0, res: cs.res, mods: cs.mods,
        abEff: def.ability && def.ability.eff,
        skills: def.skills
      });
      if (cs.mods.startShieldPct > 0) u.shieldBar = Math.round(u.maxHp * cs.mods.startShieldPct);
      if (u.abEff && u.abEff.startBuff) upsertStatus(u, u.abEff.startBuff, 2);
      var av = F.baseAV(F.getEffSpd(u));
      if (cs.mods.startAvCut > 0) av *= Math.max(0.50, 1 - cs.mods.startAvCut);
      u.av = av;
      list.push(u);
    }
    return list;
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
        var cs = F.calcHeroStats(null, mm.id, i, match.formation, syns, { stars: mm.stars, equip: {}, tree: [] });
        var sc = match.scale;
        var fu = makeUnit({
          uid: 'foe_' + i + '_' + mm.id,
          id: mm.id, name: hDef.name, shortName: hDef.name,
          kind: 'hero', side: 'foe', slot: i, pos: cs.pos, hate: cs.hate,
          isBike: hDef.isBike, isBoss: false,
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
        var fs = F.calcFoeStats(fDef, st.stars, st.scaleMult);
        var u = makeUnit({
          uid: 'foe_' + waveIdx + '_' + k + '_' + fid,
          id: fid, name: fDef.name, shortName: fDef.shortName || fDef.name,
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
        showStageBanner('頭目出現 — ' + battle.foes[0].name);
        pushLog('【頭目出現】' + battle.foes[0].name + ' が立ち塞がった！', 'txt-warn');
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

  function assignPositions() {
    // Staggered diagonal 2-column formation (48px vertical separation -> ZERO HP/status overlap with heads or Renji's bike!)
    var fronts = [[124, 146], [146, 198], [108, 172], [136, 168]];
    var backs  = [[44, 142],  [68, 196],  [38, 170],  [78, 164]];
    var fi = 0, bi = 0;
    for (var i = 0; i < battle.allies.length; i++) {
      var al = battle.allies[i];
      var pt = (al.pos === 'front') ? fronts[fi++ % fronts.length] : backs[bi++ % backs.length];
      al.baseX = pt[0]; al.baseY = pt[1];
      if (al.x === 0) al.x = pt[0];
      al.y = pt[1];
    }
    if (battle.foes.length === 1 && battle.foes[0].isBoss) {
      battle.foes[0].baseX = 286;
      battle.foes[0].baseY = 192;
      battle.foes[0].y = 192;
    } else if (battle.foes.length === 4) {
      var f4 = [[242, 146], [264, 198], [316, 142], [336, 196]];
      for (var k4 = 0; k4 < 4; k4++) {
        battle.foes[k4].baseX = f4[k4][0];
        battle.foes[k4].baseY = f4[k4][1];
        battle.foes[k4].y = f4[k4][1];
      }
    } else {
      var f3 = battle.foes.length === 2
        ? [[256, 152], [308, 196]]
        : [[242, 148], [284, 198], [326, 152]];
      for (var k = 0; k < battle.foes.length; k++) {
        battle.foes[k].baseX = f3[k][0];
        battle.foes[k].baseY = f3[k][1];
        battle.foes[k].y = f3[k][1];
      }
    }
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
    var pCvs = document.getElementById('cutin-portrait');
    if (!box || !actEl || !skEl || !pCvs) return;
    actEl.textContent = unit.name + '　奥義発動';
    skEl.textContent = skill.name;
    box.classList.toggle('is-boss', unit.side === 'foe');
    var hasBossRow = battle.foes.length === 1 && battle.foes[0].isBoss && battle.foes[0].alive;
    box.classList.toggle('is-boss-stage', hasBossRow);
    var rect = IKAI.ASSETS.getSpriteRect(unit.kind, unit.id, unit.kind === 'hero' ? 9 : 2);
    var pctx = pCvs.getContext('2d');
    pctx.imageSmoothingEnabled = false;
    pctx.clearRect(0, 0, pCvs.width, pCvs.height);
    if (rect && rect.img) {
      var sc = Math.min(88 / rect.sw, 88 / rect.sh);
      var dw = Math.round(rect.sw * sc), dh = Math.round(rect.sh * sc);
      pctx.drawImage(rect.img, rect.sx, rect.sy, rect.sw, rect.sh, Math.floor((96 - dw) / 2), Math.floor((96 - dh) / 2), dw, dh);
    }
    battle.cutinActive = true;
    box.classList.add('is-show');
    IKAI.AUDIO.play('cutin');
    var showMs = Math.round(520 / Math.max(1, IKAI.STATE.get().settings.speed * 0.72));
    root.setTimeout(function () {
      box.classList.remove('is-show');
      battle.cutinActive = false;
    }, showMs);
  }

  function startStage(stageObj) {
    var st = IKAI.STATE.get();
    var appliedPending = IKAI.STATE.consumePendingPartyUpdate();
    battle.stage = stageObj;
    battle.mode = stageObj.mode;
    battle.totalWaves = stageObj.mode === 'arena' ? 1 : stageObj.waves.length;
    battle.phase = 'walk';
    battle.phaseTimer = 1.05;
    battle.moving = true;
    battle.activeUnit = null;
    battle.activeSkill = null;
    battle.activeTargets = [];
    battle.actionBanner = null;
    battle.vfx = [];
    battle.popups = [];
    battle.result = null;
    battle.assaultScore = 0;
    battle.assaultBossTurns = 0;
    battle.autoLoopSnapshot = Boolean(st.settings.autoLoop && (stageObj.mode === 'normal' || stageObj.mode === 'event' || stageObj.mode === 'raid'));
    battle.allies = snapshotAllies();
    battle.log = [];
    pushLog('── ' + stageObj.name + ' へ出撃 ──', 'txt-gold');
    if (appliedPending && IKAI.SHELL && IKAI.SHELL.toast) {
      IKAI.SHELL.toast('編成・装備の変更をこの戦闘から反映しました');
    }
    spawnWave(0);
    var hdr = document.getElementById('hdr-stage-title');
    if (hdr) hdr.textContent = stageObj.name;
    if (battle.onHudEvent) battle.onHudEvent('start');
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

  // Deterministic turn-order preview (next N actors based on AV!)
  function getTurnOrder(limit) {
    var pool = aliveOf(battle.allies).concat(aliveOf(battle.foes));
    if (!pool.length) return [];
    var sim = pool.map(function (u) { return { u: u, av: u.av, spd: F.getEffSpd(u) }; });
    var out = [];
    for (var i = 0; i < (limit || 8); i++) {
      sim.sort(function (a, b) {
        if (Math.abs(a.av - b.av) > 0.01) return a.av - b.av;
        if (a.spd !== b.spd) return b.spd - a.spd;
        if (a.u.side !== b.u.side) return a.u.side === 'ally' ? -1 : 1;
        return a.u.slot - b.u.slot;
      });
      var top = sim[0];
      out.push(top.u);
      var dt = Math.max(0, top.av);
      for (var j = 0; j < sim.length; j++) sim[j].av -= dt;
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
        triggerShake(5, 0.25);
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
    for (var i = 0; i < pool.length; i++) pool[i].av = Math.max(0, pool[i].av - dt);
    actor.av = F.baseAV(F.getEffSpd(actor)); // Reset AV with NO carry-over!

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
    if (actor.isBike) IKAI.AUDIO.play('bike');
  }

  function executeHit() {
    var actor = battle.activeUnit;
    var sk = battle.activeSkill;
    var targets = battle.activeTargets;
    var isLast = (battle.hitIdx === battle.hitTotal - 1);
    var hasYuno = hasAliveHero(battle.allies, 'yuno');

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
      pushLog(actor.shortName + ' の ' + sk.name + ' → ' + battle.actionBanner.targetText, 'txt-ok');
      return;
    }

    // Offensive skill hit
    var playedSe = false;
    var totalDmg = 0;
    for (var j = 0; j < targets.length; j++) {
      var tg = targets[j];
      if (!tg.alive) continue;
      // Evade check
      if (tg.hasStatus('evade') && Math.random() < 0.45) {
        spawnPopup(tg, 'MISS', '#b5e8ff', 1);
        continue;
      }
      var res = F.computeDamage(actor, tg, sk, { isS3: battle.activeSkillIdx === 2, hasYunoAura: hasYuno });
      totalDmg += res.dmg;
      var tag = res.elM > 1.05 ? 'WEAK' : (res.elM < 0.95 ? 'RESIST' : '');
      var col = sk.dmgType === 'mag' ? '#d4e4ff' : '#fff5e0';
      if (!playedSe) {
        IKAI.AUDIO.play(res.isCrit ? 'crit' : (sk.dmgType === 'mag' ? 'hitMag' : 'hitPhys'));
        playedSe = true;
      }
      spawnVfx(sk.vfx || actor.el, tg.x + (Math.random() - 0.5) * 14, tg.y - (tg.isBoss ? 28 : 16), tg.isBoss ? 2.0 : 1.45);
      if (res.isCrit || battle.activeSkillIdx === 2) triggerShake(res.isCrit ? 3 : 2, 0.10);
      if (actor.isBike) {
        for (var sp = 0; sp < 5; sp++) {
          spawnParticle(tg.x, tg.y - 10, (Math.random() - 0.5) * 90, -25 - Math.random() * 55, sp % 2 ? '#ff9838' : '#ffe878', 3, 0.35);
        }
      }
      dealRawDamage(tg, res.dmg, col, res.isCrit, actor, battle.hitIdx === 0 ? tag : '');
      if (sk.drain && res.dmg > 0 && actor.alive) healUnit(actor, Math.round(res.dmg * sk.drain), actor, true);
      if (res.isCrit && actor.abEff && actor.abEff.critDelay && tg.alive) {
        tg.av += F.baseAV(F.getEffSpd(tg)) * actor.abEff.critDelay;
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
          if (al.alive && al.abEff && al.abEff.allyHitAvCut && Math.random() < 0.35) {
            al.av *= (1 - al.abEff.allyHitAvCut);
          }
        }
      }
      pushLog((battle.activeIsCounter ? '【反撃】' : '') + actor.shortName + ' の ' + sk.name + ' → ' + battle.actionBanner.targetText + ' (' + totalDmg + ')', actor.side === 'ally' ? '' : 'txt-sub');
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
    battle.phase = 'result';
    battle.actionBanner = null;
    battle.activeUnit = null;
    var st = battle.stage;
    var g = IKAI.STATE.get();
    var summary = { won: won, gold: 0, extras: [], drops: [], soldCount: 0, soldGold: 0, unlockedHero: null, medal: 0 };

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
        if (st.eventCur) {
          g.currencies.event += st.eventCur;
          summary.extras.push('祝祭の札 +' + st.eventCur);
        }
        // Equipment drop (ALWAYS ☆! Balanced density so 600-slot bag stays comfortable during long loops)
        var eqRolls = st.isBossStage ? (1 + (Math.random() < 0.55 ? 1 : 0)) : (Math.random() < 0.72 ? 1 : 0);
        var slots = ['weapon', 'armor', 'acc1', 'acc2'];
        for (var r = 0; r < eqRolls; r++) {
          var sl = slots[Math.floor(Math.random() * 4)];
          var eqId = st.setId.replace('set_', 'eq_') + '_' + sl;
          var dr = IKAI.STATE.addEquipDrop(eqId, IKAI.STATE.rollDropQuality(st.stars), true);
          if (dr.kept) summary.drops.push(dr.def.name + '[' + C.QUALITIES[dr.quality].name + ']');
          else { summary.soldCount++; summary.soldGold += dr.soldGold; }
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
        var rSl = ['weapon', 'armor', 'acc1', 'acc2'][Math.floor(Math.random() * 4)];
        var rDr = IKAI.STATE.addEquipDrop(st.setId.replace('set_', 'eq_') + '_' + rSl, Math.min(4, IKAI.STATE.rollDropQuality(st.stars) + (Math.random() < 0.25 ? 1 : 0)), true);
        if (rDr.kept) summary.drops.push(rDr.def.name + '[' + C.QUALITIES[rDr.quality].name + ']');
        else { summary.soldCount++; summary.soldGold += rDr.soldGold; }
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
        // Generate fresh random challenger after match! (NO win-streak bonus!)
        IKAI.STATE.rerollArenaMatch();
      }

      var bMsg = '勝利！ 金貨+' + summary.gold + (summary.medal ? ' / 異界メダル+' + summary.medal : '');
      if (summary.unlockedHero) bMsg = '初回制覇！ ' + summary.unlockedHero + ' が加入！';
      showStageBanner(bMsg);
      pushLog('【勝利】' + bMsg + (summary.drops.length ? ' / 装備: ' + summary.drops.join('・') : '') + (summary.soldCount ? ' / 自動売却 ' + summary.soldCount + '点(+' + summary.soldGold + ')' : ''), 'txt-gold');
    } else {
      IKAI.AUDIO.play('lose');
      showStageBanner('敗北… 編成・装備・陣形を整えよう');
      pushLog('【敗北】態勢を立て直して再挑戦しよう。', 'txt-bad');
    }

    battle.session.runs += 1;
    if (won || st.mode === 'assault') {
      if (won) battle.session.wins += 1;
      battle.session.gold += summary.gold + summary.soldGold;
      battle.session.medal += summary.medal;
      battle.session.kept += summary.drops.length;
      battle.session.sold += summary.soldCount;
    }
    battle.result = summary;
    battle.phaseTimer = (won && (battle.autoLoopSnapshot || (st.mode === 'tower' && g.settings.towerAutoClimb && st.floor < 100))) ? 1.15 : 2.1;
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
    if (battle.shakeTimer > 0) battle.shakeTimer = Math.max(0, battle.shakeTimer - rawDt);

    // Smooth visual HP & delayed white trail & BREAK gauge interpolation (always silky 60fps!)
    var allU = battle.allies.concat(battle.foes);
    for (var i = 0; i < allU.length; i++) {
      var u = allU[i];
      u.animT += rawDt * (u.anim === 'walk' ? 9.5 : 5.5) * Math.min(2, spdMul * 0.75 + 0.25);
      if (u.hurtT > 0) u.hurtT = Math.max(0, u.hurtT - rawDt);
      u.dispHp += (u.hp - u.dispHp) * Math.min(1, rawDt * 14);
      if (u.trailHp > u.dispHp) u.trailHp += (u.dispHp - u.trailHp) * Math.min(1, rawDt * 3.8);
      else u.trailHp = u.dispHp;
      u.dispBreak += (u.curBreak - u.dispBreak) * Math.min(1, rawDt * 14);
      u.lunge += (0 - u.lunge) * Math.min(1, rawDt * 12);
    }

    // Update VFX, popups, particles
    for (var v = battle.vfx.length - 1; v >= 0; v--) {
      battle.vfx[v].t += dt;
      if (battle.vfx[v].t >= battle.vfx[v].dur) battle.vfx.splice(v, 1);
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

    // Main Battle State Machine
    if (battle.phase === 'walk') {
      // Seamless horizontal scroll while marching; STOPS once foes engage!
      battle.moving = true;
      battle.scrollX += 84 * dt;
      for (var a = 0; a < battle.allies.length; a++) {
        var al = battle.allies[a];
        if (!al.alive) continue;
        al.anim = 'walk';
        if (al.isBike && Math.random() < 0.45) {
          spawnParticle(al.baseX - 24, al.baseY - 4, -55 - Math.random() * 35, -8 - Math.random() * 14, Math.random() < 0.4 ? '#ff9632' : '#cfd6e0', 2, 0.28);
        }
      }
      var prog = 1 - Math.max(0, battle.phaseTimer / 1.05);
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
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) startNextTurn();
    } else if (battle.phase === 'action') {
      battle.moving = false;
      battle.activeTimer -= dt;
      var act = battle.activeUnit;
      if (!act) { battle.phase = 'ready'; return; }
      if (battle.activeStep === 'windup') {
        act.lunge = (act.side === 'ally' ? 1 : -1) * (act.isBike ? 22 : 12);
        if (battle.activeTimer <= 0) {
          battle.activeStep = 'strike';
          executeHit();
          battle.hitIdx += 1;
          battle.activeTimer = battle.hitIdx < battle.hitTotal ? 0.14 : 0.22;
        }
      } else if (battle.activeStep === 'strike') {
        if (battle.activeTimer <= 0) {
          if (battle.hitIdx < battle.hitTotal) {
            act.lunge = (act.side === 'ally' ? 1 : -1) * (act.isBike ? 26 : 16);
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
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) {
        spawnWave(battle.waveIdx + 1);
        battle.phase = 'walk';
        battle.phaseTimer = 1.05;
        battle.moving = true;
      }
    } else if (battle.phase === 'result') {
      battle.moving = false;
      battle.phaseTimer -= rawDt;
      if (battle.phaseTimer <= 0) {
        var gs = IKAI.STATE.get();
        var st = battle.stage;
        if (st.mode === 'tower' && battle.result && battle.result.won && gs.settings.towerAutoClimb && st.floor < 100) {
          startStage(IKAI.DATA_WORLD.buildTowerStage(st.towerId, st.floor + 1));
        } else if (gs.settings.autoLoop && (st.mode === 'normal' || st.mode === 'event' || st.mode === 'raid')) {
          startStage(st);
        } else if (st.mode === 'arena' || st.mode === 'assault' || st.mode === 'tower') {
          // Return smoothly to farming last cleared stage (or 1-1) so battle stage never goes dead!
          var back = IKAI.DATA_WORLD.STAGE_MAP[gs.progress.lastFarmStageId] || IKAI.DATA_WORLD.NORMAL_STAGES[0];
          startStage(back);
        } else {
          // Non-autoLoop finished normal/event/raid: stay in gentle restart if player restarts manually; march idle
          battle.phaseTimer = 999999;
        }
      }
    }
  }

  function isInAutoLoopBattle() {
    return Boolean(battle.stage && battle.autoLoopSnapshot && battle.phase !== 'result');
  }

  IKAI.ENGINE = {
    battle: battle,
    startStage: startStage,
    startArena: startArena,
    step: step,
    getTurnOrder: getTurnOrder,
    isInAutoLoopBattle: isInAutoLoopBattle,
    resetSession: function () {
      battle.session.runs = 0;
      battle.session.wins = 0;
      battle.session.gold = 0;
      battle.session.medal = 0;
      battle.session.kept = 0;
      battle.session.sold = 0;
    },
    restartCurrent: function () {
      if (battle.stage) {
        if (battle.stage.mode === 'arena') startArena(IKAI.STATE.getArenaMatch());
        else startStage(battle.stage);
      }
    }
  };
})(window);
