/* ============================================================================
   battle.js — Full-Auto Sequential CTB Battle Engine (ZERO simultaneous attacks!)
   - Action Value timeline: AV = 10000 / SPD_eff with distance-preserving rescaling
   - Attenuated division damage: SkillMult * ATK^2 / (ATK + DEF)
   - BREAK toughness system with escalating recovery resistance (max 2.0x)
   - Deterministic buildup-gauge CC & status effects (never useless on BOSS, never stunlock!)
   - Infinite parallax scroll between WAVEs, FULL STOP during active engagement!
   - Unlimited Auto-Loop; "異界メダル" granted ONLY on Auto-Loop stage clear!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const MAX_LOGS = 50;

  const bt = {
    phase: 'idle', // 'idle' | 'moving' | 'boss_intro' | 'turn_select' | 'cutin' | 'windup' | 'strike' | 'recover' | 'wave_clear' | 'stage_win' | 'stage_lose'
    phaseTimer: 0,
    stage: null,
    waveIdx: 0,
    scrollX: 0,
    scrolling: false,
    allies: [],
    enemies: [],
    activeUnit: null,
    activeSkill: null,
    activeTargets: [],
    skillBanner: null, // { actor, skillName, multLabel, attr, t }
    bossBanner: null,  // { name, areaName, t }
    resultBanner: null,// { win, text, sub, t }
    cutinSeen: new Set(),
    counterQueue: [],  // Sequential elastic-counter reactions (NEVER simultaneous!)
    logs: [],
    animClock: 0,
    lastClearSummary: null,
    runStats: Object.create(null), // charId -> { id, name, attr, dmg, heal, breaks, kills }
    lastStats: null,               // { stage, win, mvpId, rows: [...] }
    previewAnim: null,             // Codex Skill-3 live preview playback state
    onUiChange: null,
  };
  let dustAccum = 0;

  function ensureStat(u) {
    if (!u || u.side !== 'ally') return null;
    let s = bt.runStats[u.id];
    if (!s) {
      s = { id: u.id, name: u.name, attr: u.attr, dmg: 0, heal: 0, breaks: 0, kills: 0 };
      bt.runStats[u.id] = s;
    }
    return s;
  }

  function finalizeRunStats(win) {
    const rows = bt.allies.map((a) => {
      const s = bt.runStats[a.id];
      return s ? { ...s } : { id: a.id, name: a.name, attr: a.attr, dmg: 0, heal: 0, breaks: 0, kills: 0 };
    });
    let mvpId = null;
    let bestScore = -1;
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      const score = r.dmg + r.heal * 1.15 + r.breaks * 320 + r.kills * 180;
      if (score > bestScore) { bestScore = score; mvpId = r.id; }
    }
    return {
      stage: bt.stage ? bt.stage.label : '',
      win: Boolean(win),
      mvpId,
      rows,
    };
  }

  function resetSessionState() {
    bt.logs = [];
    bt.lastClearSummary = null;
    bt.lastStats = null;
    bt.runStats = Object.create(null);
    bt.resultBanner = null;
    bt.bossBanner = null;
    bt.skillBanner = null;
    bt.previewAnim = null;
    IKAI.vfx.clearAll();
  }

  function emitLog(text, kind) {
    bt.logs.unshift({ text, kind: kind || 'normal', id: Math.random().toString(36).slice(2, 8) });
    if (bt.logs.length > MAX_LOGS) bt.logs.length = MAX_LOGS;
    if (bt.onUiChange) bt.onUiChange('log');
  }

  function speedMult() {
    const s = IKAI.state.get();
    return s ? (s.settings.speed || 1) : 1;
  }

  function makeAllyUnit(charId, slotIdx, partyIds) {
    const def = IKAI.CHAR_MAP[charId];
    const st = IKAI.state.computeCharStats(charId, partyIds);
    const maxHp = st.hp;
    const baseBarrier = st.mods.startBarrier > 0 ? Math.round(maxHp * st.mods.startBarrier) : 0;
    const u = {
      uid: `a_${slotIdx}_${charId}`,
      side: 'ally',
      slotIdx,
      id: charId,
      name: def.name,
      attr: def.attr,
      race: def.race,
      cls: def.cls,
      isBike: def.isBike,
      isBoss: false,
      def,
      maxHp,
      hp: maxHp,
      dispHp: maxHp,
      trailHp: maxHp,
      barrier: baseBarrier,
      atk: st.atk,
      matk: st.matk,
      defStat: st.def,
      mdefStat: st.mdef,
      baseSpd: st.spd,
      crit: st.crit,
      critDmg: st.critDmg,
      res: { ...def.res },
      statusRes: { ...def.statusRes },
      mods: st.mods,
      cts: [0, 0, 1], // Skill 3 starts 1 turn away for crisp exciting pacing!
      statuses: Object.create(null), // id -> { turns, srcAtk? }
      buildup: Object.create(null),  // id -> number
      procCount: Object.create(null),// id -> number
      av: IKAI.CONST.AV_BASE / Math.max(40, st.spd),
      x: 0, y: 0, homeX: 0, homeY: 0,
      offX: 0, offY: 0,
      pose: 'idle',
      hitFlash: 0,
      recoilX: 0,
      alive: true,
      deathAlpha: 1,
    };
    if (st.mods.startAdvance > 0) {
      u.av = Math.max(0, u.av * (1 - st.mods.startAdvance));
    }
    if (baseBarrier > 0) u.statuses.barrier = { turns: 3 };
    return u;
  }

  function makeEnemyUnit(spawn, idx, total) {
    const def = IKAI.ENEMY_MAP[spawn.id];
    const maxHp = Math.max(40, Math.round(def.base.hp * spawn.hpScale));
    const tough0 = Math.max(3, def.base.tough + (spawn.toughAdd || 0));
    const isBoss = def.tier === 'boss';
    const spd = Math.max(40, Math.min(340, Math.round(def.base.spd + (spawn.spdAdd || 0))));
    const u = {
      uid: `e_${bt.waveIdx}_${idx}_${def.id}`,
      side: 'enemy',
      slotIdx: idx,
      totalInWave: total,
      id: def.id,
      name: def.name,
      attr: def.attr,
      race: def.race,
      cls: def.cls,
      isBike: false,
      isBoss,
      def,
      maxHp,
      hp: maxHp,
      dispHp: maxHp,
      trailHp: maxHp,
      barrier: 0,
      atk: Math.round(def.base.atk * spawn.atkScale),
      matk: Math.round(def.base.matk * spawn.atkScale),
      defStat: Math.round(def.base.def * spawn.defScale),
      mdefStat: Math.round(def.base.mdef * spawn.defScale),
      baseSpd: spd,
      crit: isBoss ? 10 : 5,
      critDmg: 1.35,
      res: { ...def.res },
      statusRes: { ...def.statusRes },
      toughBase: tough0,
      toughMax: tough0,
      tough: tough0,
      dispTough: tough0,
      broken: false,
      breakCount: 0,
      phase2Triggered: false, // BOSS 50% HP midpoint escalation flag
      delayUsed: 0, // Boss anti-infinite-delay cycle cap
      charging: null, // skill def if telegraphing charged big move
      hitShield: def.trait === 'hitShield' ? 2 : 0,
      hitsTakenCounter: 0,
      cts: isBoss ? [0, 1, 2] : [0, 2],
      statuses: Object.create(null),
      buildup: Object.create(null),
      procCount: Object.create(null),
      av: (IKAI.CONST.AV_BASE / spd) * (0.85 + idx * 0.14),
      x: 0, y: 0, homeX: 0, homeY: 0,
      offX: 0, offY: 0,
      pose: 'idle',
      hitFlash: 0,
      recoilX: 0,
      alive: true,
      deathAlpha: 1,
    };
    IKAI.state.recordCodex('enemies', def.id);
    return u;
  }

  function effSpd(u) {
    let pct = 1;
    if (u.statuses.spdUp) pct += 0.25;
    if (u.statuses.spdDown) pct -= 0.22;
    if (u.statuses.paralyze) pct -= 0.20;
    return Math.max(40, Math.min(360, u.baseSpd * Math.max(0.35, pct)));
  }

  function rescaleAV(u, oldSpd) {
    const newSpd = effSpd(u);
    if (oldSpd > 0 && newSpd > 0 && oldSpd !== newSpd) {
      u.av = u.av * (oldSpd / newSpd);
    }
  }

  function applyStatus(u, id, turns, srcAtk) {
    if (!u.alive) return;
    const oldSpd = effSpd(u);
    const prev = u.statuses[id];
    const nextTurns = prev ? Math.max(prev.turns, turns) : turns;
    u.statuses[id] = { turns: nextTurns, srcAtk: srcAtk || (prev ? prev.srcAtk : 0) };
    rescaleAV(u, oldSpd);
  }

  function removeStatus(u, id) {
    if (!u.statuses[id]) return;
    const oldSpd = effSpd(u);
    delete u.statuses[id];
    rescaleAV(u, oldSpd);
  }

  function getBuildupThreshold(u, statusId) {
    const base = u.isBoss ? 170 : 100;
    const n = u.procCount[statusId] || 0;
    return Math.round(base * (1 + 0.5 * n));
  }

  function addBuildup(attacker, target, statusId, rawAmount) {
    if (!target.alive || rawAmount <= 0) return;
    const sDef = IKAI.CONST.STATUS_MAP[statusId];
    if (!sDef) return;
    const hitBonus = attacker && attacker.mods ? (1 + attacker.mods.buildupPct) : 1;
    const breakBonus = target.broken ? 1.25 : 1.0;
    const tRes = (target.statusRes[statusId] || 0) + (target.mods ? target.mods.statusResFlat : 0);
    const resMult = Math.max(0.15, 1 - tRes);
    const gain = rawAmount * hitBonus * breakBonus * resMult;
    const next = (target.buildup[statusId] || 0) + gain;
    const thresh = getBuildupThreshold(target, statusId);
    if (next >= thresh) {
      target.buildup[statusId] = 0;
      target.procCount[statusId] = (target.procCount[statusId] || 0) + 1;
      if (sDef.isHardCC && target.isBoss) {
        // BOSS rule: NEVER useless, NEVER stunlock! Applies +45% AV delay & interrupts charge!
        delayUnitAV(target, 0.45);
        if (target.charging) {
          target.charging = null;
          emitLog(`${target.name} の大技の構えを${sDef.name}で中断！`, 'break');
          IKAI.vfx.spawnPopup(target.x, target.y - 68, '中断！', '#ffe27a', 13, sDef.name);
        } else {
          emitLog(`${target.name} に${sDef.name}！（行動遅延）`, 'break');
          IKAI.vfx.spawnPopup(target.x, target.y - 64, `${sDef.name} 遅延`, sDef.color, 11);
        }
      } else {
        const dur = sDef.isHardCC ? 1 : (sDef.cat === 'CC' ? 2 : 3);
        const srcAtk = attacker ? Math.max(attacker.atk, attacker.matk) : 0;
        applyStatus(target, statusId, dur, srcAtk);
        if (sDef.isHardCC && target.charging) {
          target.charging = null;
          emitLog(`${target.name} の構えを${sDef.name}で中断！`, 'break');
        } else {
          emitLog(`${target.name} が ${sDef.name} になった。`);
        }
        IKAI.vfx.spawnPopup(target.x, target.y - (target.isBoss ? 60 : 32), sDef.name, sDef.color, 11);
      }
    } else {
      target.buildup[statusId] = next;
    }
  }

  function delayUnitAV(u, ratio) {
    if (!u.alive || ratio <= 0) return;
    const cycle = IKAI.CONST.AV_BASE / effSpd(u);
    let add = cycle * ratio;
    if (u.isBoss) {
      const remain = Math.max(0, cycle - u.delayUsed);
      add = Math.min(add, remain);
      u.delayUsed += add;
    }
    u.av += add;
  }

  function advanceUnitAV(u, ratio) {
    if (!u.alive || ratio <= 0) return;
    const cycle = IKAI.CONST.AV_BASE / effSpd(u);
    u.av = Math.max(0, u.av - cycle * ratio);
  }

  function computeDamage(attacker, target, skill, hitIdx) {
    const isPhys = skill.dmgType === 'phys';
    let atkRaw = isPhys ? attacker.atk : attacker.matk;
    if (skill.defScale) atkRaw += attacker.defStat * skill.defScale;
    let atkMod = 1;
    if (attacker.statuses.atkUp) atkMod += 0.25;
    if (attacker.statuses.atkDown) atkMod -= 0.22;
    const atkEff = Math.max(1, atkRaw * Math.max(0.4, atkMod));

    const defRaw = isPhys ? target.defStat : target.mdefStat;
    let defMod = 1;
    if (target.statuses.defUp) defMod += 0.30;
    if (target.statuses.defDown) defMod -= 0.28;
    const pen = Math.min(0.75, (skill.defPen || 0) + (attacker.mods ? attacker.mods.defPen : 0));
    const defEff = Math.max(1, defRaw * Math.max(0.35, defMod) * (1 - pen));

    // Attenuated division formula: prevents 0-damage walls & runaway one-shots!
    const baseDmg = skill.mult * ((atkEff * atkEff) / (atkEff + defEff));

    const aff = IKAI.CONST.getAffinity(attacker.attr, target.attr);
    const resRaw = (target.res[attacker.attr] || 0) - (target.statuses.resDown ? 0.20 : 0);
    const resMult = Math.max(0.40, Math.min(1.60, 1 - resRaw));

    let brkMult = 1.0;
    if (target.side === 'enemy') {
      brkMult = target.broken
        ? IKAI.CONST.BREAK_MULT_BROKEN
        : (target.isBoss ? IKAI.CONST.BREAK_MULT_BOSS : IKAI.CONST.BREAK_MULT_NORMAL);
    }

    let dmgUp = attacker.mods ? attacker.mods.dmgPct : 0;
    if (skill.tier >= 2 && attacker.mods) dmgUp += attacker.mods.skillDmgPct;
    if (skill.bonusVsStatus && target.statuses[skill.bonusVsStatus]) dmgUp += (skill.bonusMult - 1);
    if (target.broken) {
      if (skill.bonusVsBroken) dmgUp += (skill.bonusVsBroken - 1);
      if (attacker.mods) dmgUp += attacker.mods.bonusVsBroken;
    }
    if (isPhys && target.statuses.freeze) dmgUp += 0.20;
    const debCount = countNegativeStatuses(target);
    if (debCount > 0) {
      if (skill.bonusPerDebuff) dmgUp += debCount * skill.bonusPerDebuff;
      if (attacker.mods) dmgUp += attacker.mods.bonusVsDebuffed;
    }

    let critRate = attacker.crit + (attacker.statuses.critUp ? 25 : 0);
    const isCrit = Math.random() * 100 < critRate;
    const critMult = isCrit ? ((attacker.critDmg || 1.5) + (attacker.statuses.critUp ? 0.15 : 0)) : 1.0;

    // Blind miss check (per hit)
    if (attacker.statuses.blind && Math.random() < 0.30) {
      return { missed: true, dmg: 0, isCrit: false, affTag: 'neutral' };
    }

    // Fire slime hit-shield reduction (peels 1 layer per hit -> multi-hit shines implicitly!)
    let shieldMult = 1.0;
    let peeled = false;
    if (target.hitShield > 0) {
      shieldMult = 0.58;
      target.hitShield--;
      peeled = true;
    }

    const jitter = 0.96 + Math.random() * 0.08;
    const finalDmg = Math.max(1, Math.floor(baseDmg * aff.mult * resMult * brkMult * (1 + dmgUp) * critMult * shieldMult * jitter));
    return { missed: false, dmg: finalDmg, isCrit, affTag: aff.tag, peeled, hitIdx };
  }

  function countNegativeStatuses(u) {
    let n = 0;
    const ks = Object.keys(u.statuses);
    for (let i = 0; i < ks.length; i++) {
      const d = IKAI.CONST.STATUS_MAP[ks[i]];
      if (d && (d.cat === 'CC' || d.cat === '異常' || d.cat === '弱体')) n++;
    }
    return n;
  }

  function layoutUnits(w, h) {
    // Generous vertical lane gap so front-row HP bars NEVER overlap back-row characters/bikes!
    const laneTop = Math.floor(h * 0.68);
    const laneBot = Math.floor(h * 0.91);
    const aCount = bt.allies.length;
    const minLeft = bt.allies.some((a) => a.isBike) ? 44 : 30;
    const rawXs = aCount <= 1 ? [w * 0.28]
      : aCount === 2 ? [w * 0.34, Math.max(minLeft, w * 0.17)]
      : aCount === 3 ? [w * 0.37, w * 0.25, Math.max(minLeft, w * 0.13)]
      : [w * 0.39, w * 0.29, Math.max(minLeft + 18, w * 0.19), Math.max(minLeft, w * 0.115)];
    const allyYs = [laneBot, laneTop, laneBot - 3, laneTop - 3];
    for (let i = 0; i < aCount; i++) {
      const u = bt.allies[i];
      u.homeX = rawXs[i] | 0;
      u.homeY = allyYs[i % allyYs.length] | 0;
      u.x = u.homeX + u.offX + u.recoilX;
      u.y = u.homeY + u.offY;
    }

    // Enemies on RIGHT (BOSS stands proud & solo at w * 0.76!)
    const eCount = bt.enemies.length;
    if (eCount === 1 && bt.enemies[0].isBoss) {
      const b = bt.enemies[0];
      b.homeX = (w * 0.76) | 0;
      b.homeY = (h * 0.87) | 0;
      b.x = b.homeX + b.offX + b.recoilX;
      b.y = b.homeY + b.offY;
    } else {
      const ex = eCount <= 1 ? [w * 0.75]
        : eCount === 2 ? [w * 0.65, w * 0.84]
        : eCount === 3 ? [w * 0.61, w * 0.75, w * 0.88]
        : [w * 0.58, w * 0.69, w * 0.80, w * 0.90];
      const ey = [laneBot - 2, laneTop + 2, laneBot - 6, laneTop - 2];
      for (let i = 0; i < eCount; i++) {
        const u = bt.enemies[i];
        u.homeX = ex[i] | 0;
        u.homeY = ey[i % ey.length] | 0;
        u.x = u.homeX + u.offX + u.recoilX;
        u.y = u.homeY + u.offY;
      }
    }
  }

  /* ---------- Start / Stop Stage & Auto-Loop ---------- */
  function startStage(areaId, stageNum, isAutoLoop) {
    const rec = IKAI.state.get();
    const partyIds = rec.party.filter(Boolean);
    if (partyIds.length === 0) return false;

    rec.selectedArea = areaId;
    rec.selectedStage = stageNum;
    IKAI.state.ui.autoLoop = Boolean(isAutoLoop);
    IKAI.state.ui.stopAfterWave = false;
    if (isAutoLoop && bt.phase === 'idle') {
      IKAI.state.ui.loopStats = { runs: 0, medals: 0, drops: 0, sold: 0, copper: 0, silver: 0, gold: 0 };
    }

    bt.stage = IKAI.getStageConfig(areaId, stageNum);
    bt.waveIdx = 0;
    bt.cutinSeen.clear();
    bt.counterQueue = [];
    bt.activeUnit = null;
    bt.activeSkill = null;
    bt.activeTargets = [];
    bt.skillBanner = null;
    bt.bossBanner = null;
    bt.resultBanner = null;
    bt.previewAnim = null;
    bt.runStats = Object.create(null);
    IKAI.vfx.clearAll();
    IKAI.vfx.setEnvKind(bt.stage.area.particle);
    IKAI.audio.setBgmMood(bt.stage.area.bgmMood);

    bt.allies = partyIds.map((cid, i) => makeAllyUnit(cid, i, partyIds));
    bt.allies.forEach((a) => ensureStat(a));
    bt.enemies = [];

    emitLog(`${bt.stage.fullName} へ出撃${isAutoLoop ? '（自動周回）' : ''}`, 'skill3');
    beginWaveMove(0);
    IKAI.state.scheduleSave(false);
    if (bt.onUiChange) bt.onUiChange('state');
    return true;
  }

  function startPreviewIdle() {
    // Immediate live stage on launch (NO title screen!)
    const rec = IKAI.state.get();
    bt.stage = IKAI.getStageConfig(rec.selectedArea, rec.selectedStage);
    bt.waveIdx = 0;
    bt.phase = 'idle';
    bt.scrolling = true; // Gentle live walking/riding showcase while picking a stage!
    const partyIds = rec.party.filter(Boolean);
    bt.allies = partyIds.map((cid, i) => makeAllyUnit(cid, i, partyIds));
    bt.enemies = [];
    bt.activeUnit = null;
    bt.activeSkill = null;
    bt.activeTargets = [];
    bt.skillBanner = null;
    bt.bossBanner = null;
    bt.resultBanner = null;
    bt.previewAnim = null;
    IKAI.vfx.setEnvKind(bt.stage.area.particle);
    IKAI.audio.setBgmMood(bt.stage.area.bgmMood);
  }

  // Codex non-mutating Skill-3 live preview playback (cut-in + dedicated vfx_*.png!)
  function previewSkill3(charId, targetCount) {
    if (isEngaged() || IKAI.state.ui.autoLoop) return false;
    const def = IKAI.CHAR_MAP[charId];
    if (!def) return false;
    const sk = def.skills[2];
    const w = bt.stageWidth || 375;
    const h = bt.stageHeight || 300;
    const cnt = sk.target === 'single' ? 1
      : (sk.target === 'area' ? Math.max(1, Math.min(3, targetCount || 2)) : 3);
    const makeDummyAlly = (d, x, y, idx) => ({
      uid: `pv_a_${idx}`, side: 'ally', slotIdx: idx, id: d.id, name: d.name,
      attr: d.attr, isBike: d.isBike, isBoss: false, def: d,
      maxHp: 1000, hp: 1000, dispHp: 1000, trailHp: 1000, barrier: 0,
      statuses: Object.create(null), buildup: Object.create(null),
      x, y, homeX: x, homeY: y, offX: 0, offY: 0, recoilX: 0,
      pose: 'skill3', hitFlash: 0, alive: true, deathAlpha: 1,
    });
    const dummySlimeDef = IKAI.ENEMY_MAP.slime_none;
    const exs = cnt === 1 ? [w * 0.74] : cnt === 2 ? [w * 0.65, w * 0.83] : [w * 0.59, w * 0.74, w * 0.88];
    const eys = [Math.floor(h * 0.85), Math.floor(h * 0.71), Math.floor(h * 0.83)];
    const caster = makeDummyAlly(def, Math.max(def.isBike ? 56 : 44, Math.floor(w * 0.25)), Math.floor(h * 0.82), 0);
    const allies = [caster];
    if (sk.target === 'allyAll') {
      allies.push(makeDummyAlly(IKAI.CHAR_MAP.baldo, Math.floor(w * 0.38), Math.floor(h * 0.89), 1));
      allies.push(makeDummyAlly(IKAI.CHAR_MAP.suzune, Math.floor(w * 0.18), Math.floor(h * 0.70), 2));
    }
    const enemies = exs.map((ex, i) => ({
      uid: `pv_e_${i}`, side: 'enemy', slotIdx: i, id: dummySlimeDef.id, name: dummySlimeDef.name,
      attr: dummySlimeDef.attr, isBike: false, isBoss: false, def: dummySlimeDef,
      maxHp: 1000, hp: 1000, dispHp: 1000, trailHp: 1000, barrier: 0,
      tough: 5, toughMax: 5, dispTough: 5, broken: false, hitShield: 0, charging: null,
      statuses: Object.create(null), buildup: Object.create(null),
      x: ex | 0, y: eys[i], homeX: ex | 0, homeY: eys[i], offX: 0, offY: 0, recoilX: 0,
      pose: 'idle', hitFlash: 0, alive: true, deathAlpha: 1,
    }));

    IKAI.vfx.clearAll();
    const patLabel = sk.target === 'area' ? `（対象${cnt}体パターン）` : '';
    bt.previewAnim = {
      charDef: def,
      allies,
      enemies,
      targets: sk.target === 'allyAll' ? allies : enemies,
      stage: 'cutin',
      timer: 0,
      label: `技3再生：${def.name}「${sk.name}」${patLabel}`,
    };
    IKAI.audio.playSe('cutin');
    IKAI.vfx.startCutin(def, sk.name, 1, () => {
      if (!bt.previewAnim || bt.previewAnim.charDef.id !== def.id) return;
      bt.previewAnim.stage = 'vfx';
      bt.previewAnim.timer = 0;
      caster.offX = 18;
      caster.x = caster.homeX + 18;
      const center = sk.target === 'allyAll'
        ? { x: w * 0.27, y: h * 0.80 }
        : { x: w * 0.74, y: h * 0.80 };
      IKAI.vfx.playSkill3Vfx(def, bt.previewAnim.targets, { x: caster.x, y: caster.y }, center);
      IKAI.audio.playSe(sk.dmgType === 'heal' ? 'heal' : 'skill3');
      if (sk.dmgType !== 'heal') {
        bt.previewAnim.enemies.forEach((e) => { e.hitFlash = 3; e.recoilX = 6; });
      }
    });
    if (IKAI.ui) IKAI.ui.updateStageOverlay();
    return true;
  }

  function stopPreviewSkill3() {
    if (!bt.previewAnim) return;
    bt.previewAnim = null;
    IKAI.vfx.clearAll();
    if (IKAI.ui) IKAI.ui.updateStageOverlay();
  }

  function refreshIdleParty() {
    if (bt.phase !== 'idle') return;
    const rec = IKAI.state.get();
    bt.stage = IKAI.getStageConfig(rec.selectedArea, rec.selectedStage);
    const partyIds = rec.party.filter(Boolean);
    bt.allies = partyIds.map((cid, i) => makeAllyUnit(cid, i, partyIds));
    IKAI.vfx.setEnvKind(bt.stage.area.particle);
    IKAI.audio.setBgmMood(bt.stage.area.bgmMood);
  }

  function requestStopLoop() {
    if (!IKAI.state.ui.autoLoop) return;
    IKAI.state.ui.stopAfterWave = true;
    emitLog('現在の周回クリア後に自動周回を停止します。', 'warn');
    if (bt.onUiChange) bt.onUiChange('state');
  }

  function retreat() {
    IKAI.state.ui.autoLoop = false;
    IKAI.state.ui.stopAfterWave = false;
    IKAI.vfx.clearAll();
    emitLog('戦場から撤退しました。', 'warn');
    startPreviewIdle();
    if (bt.onUiChange) bt.onUiChange('state');
  }

  function beginWaveMove(wIdx) {
    bt.waveIdx = wIdx;
    const wCfg = bt.stage.waves[wIdx];
    bt.enemies = wCfg.enemies.map((sp, i) => makeEnemyUnit(sp, i, wCfg.enemies.length));
    // Slide enemies in from the right edge during the scroll phase!
    bt.enemies.forEach((e) => { e.offX = 240; e.pose = 'idle'; });
    bt.allies.forEach((a) => {
      if (!a.alive) return;
      a.pose = 'walk';
      // Between-wave synergy/set hooks (wave > 0)
      if (wIdx > 0) {
        if (a.mods.waveHealPct > 0) {
          const heal = Math.round(a.maxHp * a.mods.waveHealPct);
          a.hp = Math.min(a.maxHp, a.hp + heal);
        }
        if (a.mods.waveCtReduce > 0) {
          a.cts[1] = Math.max(0, a.cts[1] - a.mods.waveCtReduce);
          a.cts[2] = Math.max(0, a.cts[2] - a.mods.waveCtReduce);
        }
      }
    });
    bt.scrolling = true;
    bt.phase = 'moving';
    bt.phaseTimer = 0;
    bt.resultBanner = null;
    if (bt.onUiChange) bt.onUiChange('wave');
  }

  /* ---------- Transparent Auto-Battle AI ---------- */
  function chooseAction(unit) {
    const allies = unit.side === 'ally' ? bt.allies.filter((u) => u.alive) : bt.enemies.filter((u) => u.alive);
    const foes   = unit.side === 'ally' ? bt.enemies.filter((u) => u.alive) : bt.allies.filter((u) => u.alive);
    if (foes.length === 0) return null;

    // If enemy already charged a big skill, unleash it now!
    if (unit.charging) {
      const sk = unit.charging;
      unit.charging = null;
      return { skill: sk, targets: pickTargets(unit, sk, allies, foes), isChargingStep: false };
    }

    const silenced = Boolean(unit.statuses.silence);
    const skills = unit.def.skills;
    let chosen = skills[0];

    if (!silenced) {
      if (unit.side === 'ally') {
        // Smart, readable priority: Priest saves heals for actual injury/ailments!
        const minHpRatio = Math.min(...allies.map((a) => a.hp / a.maxHp));
        const anyAil = allies.some((a) => countNegativeStatuses(a) > 0);
        for (let i = skills.length - 1; i >= 1; i--) {
          if (unit.cts[i] > 0) continue;
          const sk = skills[i];
          if (sk.dmgType === 'heal') {
            if (i === 2 && (minHpRatio <= 0.66 || (anyAil && minHpRatio <= 0.82))) { chosen = sk; break; }
            if (i === 1 && (minHpRatio <= 0.80 || anyAil)) { chosen = sk; break; }
            continue;
          }
          chosen = sk;
          break;
        }
      } else {
        // Enemy AI (2 skills normal, 3 skills BOSS)
        for (let i = skills.length - 1; i >= 1; i--) {
          if (unit.cts[i] > 0) continue;
          const sk = skills[i];
          if (sk.dmgType === 'heal') {
            const injured = allies.some((a) => a.hp / a.maxHp < 0.85);
            if (!injured) continue;
          }
          if (sk.requiresCharge) {
            return { skill: sk, targets: [], isChargingStep: true };
          }
          chosen = sk;
          break;
        }
      }
    }

    return { skill: chosen, targets: pickTargets(unit, chosen, allies, foes), isChargingStep: false };
  }

  function pickTargets(unit, skill, allies, foes) {
    if (skill.target === 'allyAll') return allies.slice();
    if (skill.target === 'allySingle') {
      return [allies.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0]];
    }
    if (skill.target === 'self') return [unit];
    if (skill.target === 'all') return foes.slice();

    // Taunt attracts single-target attacks!
    const taunters = foes.filter((f) => f.statuses.taunt);
    let primary = null;
    if (skill.target === 'single' && taunters.length > 0) {
      primary = taunters[0];
    } else if (unit.side === 'ally') {
      // Prioritize charging enemy > weak-affinity enemy > broken > lowest HP
      primary = foes.slice().sort((a, b) => {
        if (Boolean(b.charging) !== Boolean(a.charging)) return b.charging ? 1 : -1;
        const wa = IKAI.CONST.getAffinity(unit.attr, a.attr).mult;
        const wb = IKAI.CONST.getAffinity(unit.attr, b.attr).mult;
        if (wb !== wa) return wb - wa;
        if (Boolean(b.broken) !== Boolean(a.broken)) return b.broken ? 1 : -1;
        return a.hp - b.hp;
      })[0];
    } else {
      primary = taunters.length > 0 ? taunters[0] : foes[Math.floor(Math.random() * foes.length)];
    }

    if (skill.target === 'single') return [primary];
    // Area target: primary + adjacent surviving foes up to areaCount!
    const maxN = skill.areaCount || 2;
    const sorted = foes.slice().sort((a, b) => Math.abs(a.slotIdx - primary.slotIdx) - Math.abs(b.slotIdx - primary.slotIdx));
    return sorted.slice(0, Math.min(maxN, sorted.length));
  }

  /* ---------- Compute Upcoming 8-Step CTB Action Timeline ---------- */
  function getTimeline(count) {
    const alive = [...bt.allies, ...bt.enemies].filter((u) => u.alive);
    if (alive.length === 0) return [];
    const sim = alive.map((u) => ({ u, av: u.av, step: IKAI.CONST.AV_BASE / effSpd(u) }));
    const out = [];
    const n = count || 8;
    for (let k = 0; k < n; k++) {
      sim.sort((a, b) => {
        if (Math.abs(a.av - b.av) > 0.01) return a.av - b.av;
        if (b.u.baseSpd !== a.u.baseSpd) return b.u.baseSpd - a.u.baseSpd;
        if (a.u.side !== b.u.side) return a.u.side === 'ally' ? -1 : 1;
        return a.u.slotIdx - b.u.slotIdx;
      });
      const top = sim[0];
      const dt = top.av;
      for (let i = 0; i < sim.length; i++) sim[i].av = Math.max(0, sim[i].av - dt);
      out.push({ unit: top.u, av: Math.round(top.u.av), isFirst: k === 0 });
      top.av = top.step;
    }
    return out;
  }

  function advanceToNextTurn() {
    // Handle any queued sequential elastic counter BEFORE advancing CTB (zero simultaneous attacks!)
    while (bt.counterQueue.length > 0) {
      const c = bt.counterQueue.shift();
      if (c.actor.alive && c.target.alive) {
        bt.activeUnit = c.actor;
        bt.activeSkill = { tier: 1, name: '弾性反発', dmgType: 'phys', target: 'single', mult: 0.58, hits: 1, ct: 0, multLabel: '反撃 物理 58%' };
        bt.activeTargets = [c.target];
        bt.skillBanner = { actor: c.actor.name, skillName: '弾性反発', multLabel: '反撃 物理 58%', attr: c.actor.attr, isCounter: true };
        c.actor.pose = 'windup';
        bt.phase = 'windup';
        bt.phaseTimer = 0;
        return;
      }
    }

    const aliveA = bt.allies.filter((u) => u.alive);
    const aliveE = bt.enemies.filter((u) => u.alive);
    if (aliveA.length === 0) { onStageDefeat(); return; }
    if (aliveE.length === 0) { onWaveCleared(); return; }

    const all = [...aliveA, ...aliveE];
    all.sort((a, b) => {
      if (Math.abs(a.av - b.av) > 0.01) return a.av - b.av;
      if (b.baseSpd !== a.baseSpd) return b.baseSpd - a.baseSpd;
      if (a.side !== b.side) return a.side === 'ally' ? -1 : 1;
      return a.slotIdx - b.slotIdx;
    });

    const actor = all[0];
    const stepAV = actor.av;
    for (let i = 0; i < all.length; i++) all[i].av = Math.max(0, all[i].av - stepAV);
    // Reset actor AV for next turn
    actor.av = IKAI.CONST.AV_BASE / effSpd(actor);
    if (actor.isBoss) actor.delayUsed = 0;

    // Recover from BREAK at the start of enemy's turn (with escalating toughness!)
    if (actor.side === 'enemy' && actor.broken) {
      actor.broken = false;
      actor.breakCount += 1;
      actor.toughMax = Math.floor(actor.toughBase * Math.min(2.0, 1 + 0.25 * actor.breakCount));
      actor.tough = actor.toughMax;
      emitLog(`${actor.name} が BREAK から復帰（靭性 ${actor.toughMax}）`);
    }

    // Start-of-turn Regen & Set self-regen
    if (actor.alive && actor.statuses.regen) {
      const hMult = actor.statuses.healBlock ? 0.45 : 1.0;
      const heal = Math.max(1, Math.round(actor.maxHp * 0.08 * hMult));
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      IKAI.vfx.spawnPopup(actor.x, actor.y - 34, `+${heal}`, '#7ef0b4', 11, '再生');
    }
    if (actor.alive && actor.mods && actor.mods.selfRegenPct > 0) {
      const hMult = actor.statuses.healBlock ? 0.45 : 1.0;
      const heal = Math.max(1, Math.round(actor.maxHp * actor.mods.selfRegenPct * hMult));
      actor.hp = Math.min(actor.maxHp, actor.hp + heal);
      if (heal > 0) IKAI.vfx.spawnPopup(actor.x, actor.y - 42, `+${heal}`, '#8ce8b8', 10);
    }

    // Start-of-turn DoT ticks (DEF-ignoring)
    for (const [dotId, ratio, bossRatio, col, lbl] of [
      ['burn', 0.05, 0.025, '#f07b3a', '炎上'],
      ['poison', 0.055, 0.028, '#ad6ee0', '浸食'],
    ]) {
      if (actor.alive && actor.statuses[dotId]) {
        const dmg = Math.max(1, Math.round(actor.maxHp * (actor.isBoss ? bossRatio : ratio)));
        applyDamageRaw(actor, dmg);
        IKAI.vfx.spawnPopup(actor.x, actor.y - (actor.isBoss ? 56 : 28), `${dmg}`, col, 11, lbl);
        emitLog(`${actor.name} に${lbl} ${dmg}`);
      }
    }
    if (actor.alive && actor.statuses.bleed) {
      const src = actor.statuses.bleed.srcAtk || 80;
      const dmg = Math.max(1, Math.round(src * 0.42));
      applyDamageRaw(actor, dmg);
      IKAI.vfx.spawnPopup(actor.x, actor.y - (actor.isBoss ? 52 : 24), `${dmg}`, '#e86878', 11, '裂傷');
      emitLog(`${actor.name} に裂傷 ${dmg}`);
    }

    if (!actor.alive) {
      bt.phase = 'recover';
      bt.phaseTimer = 0;
      return;
    }

    // Tick cooldowns (decrement ready timers before action choice)
    for (let i = 1; i < actor.cts.length; i++) {
      if (actor.cts[i] > 0) actor.cts[i]--;
    }

    // Hard CC skip (non-boss enemies & allies)
    if (actor.statuses.stun || actor.statuses.freeze) {
      const ccName = actor.statuses.stun ? 'スタン' : '凍結';
      IKAI.vfx.spawnPopup(actor.x, actor.y - 34, `${ccName} 行動不能`, '#f5d461', 11);
      emitLog(`${actor.name} は${ccName}で動けない！`);
      endOfTurnTick(actor);
      bt.activeUnit = actor;
      bt.activeSkill = null;
      bt.activeTargets = [];
      bt.phase = 'recover';
      bt.phaseTimer = 0;
      return;
    }

    // Paralyze 25% micro-delay flinch
    if (actor.statuses.paralyze && Math.random() < 0.25) {
      IKAI.vfx.spawnPopup(actor.x, actor.y - 34, '麻痺で怯んだ', '#f5e169', 11);
      emitLog(`${actor.name} は麻痺で体勢を崩した！`);
      delayUnitAV(actor, 0.20);
      endOfTurnTick(actor);
      bt.activeUnit = actor;
      bt.activeSkill = null;
      bt.activeTargets = [];
      bt.phase = 'recover';
      bt.phaseTimer = 0;
      return;
    }

    const plan = chooseAction(actor);
    if (!plan) { bt.phase = 'recover'; bt.phaseTimer = 0; return; }

    bt.activeUnit = actor;

    // Enemy charging telegraph turn
    if (plan.isChargingStep) {
      actor.charging = plan.skill;
      actor.pose = 'windup';
      bt.activeSkill = null;
      bt.activeTargets = [];
      bt.skillBanner = { actor: actor.name, skillName: `${plan.skill.name} の構え！`, multLabel: '次行動で発動（スタン/凍結/BREAKで中断）', attr: actor.attr };
      IKAI.vfx.spawnPopup(actor.x, actor.y - (actor.isBoss ? 68 : 34), '大技構え！', '#ffbf66', 12);
      emitLog(`${actor.name} が「${plan.skill.name}」の構えに入った！`, 'warn');
      endOfTurnTick(actor);
      bt.phase = 'recover';
      bt.phaseTimer = -0.18;
      return;
    }

    bt.activeSkill = plan.skill;
    bt.activeTargets = plan.targets;
    const skIdx = actor.def.skills.indexOf(plan.skill);
    if (skIdx >= 1) actor.cts[skIdx] = plan.skill.ct + 1;

    bt.skillBanner = {
      actor: actor.name,
      skillName: plan.skill.name,
      multLabel: plan.skill.multLabel,
      attr: actor.attr,
      tier: plan.skill.tier,
    };

    // Trigger Skill-3 kinetic cut-in for playable allies according to user setting!
    const cutMode = IKAI.state.get().settings.cutinMode;
    const wantCutin = actor.side === 'ally' && plan.skill.tier === 3
      && (cutMode === 'always' || (cutMode === 'first' && !bt.cutinSeen.has(actor.id)));

    if (wantCutin) {
      bt.cutinSeen.add(actor.id);
      actor.pose = 'skill3';
      bt.phase = 'cutin';
      bt.phaseTimer = 0;
      IKAI.audio.playSe('cutin');
      IKAI.vfx.startCutin(actor.def, plan.skill.name, speedMult(), () => {
        if (bt.phase === 'cutin') {
          actor.pose = 'windup';
          bt.phase = 'windup';
          bt.phaseTimer = 0;
        }
      });
    } else {
      actor.pose = 'windup';
      bt.phase = 'windup';
      bt.phaseTimer = 0;
    }
  }

  function applyDamageRaw(target, amount, attacker) {
    let rem = amount;
    if (target.barrier > 0) {
      const abs = Math.min(target.barrier, rem);
      target.barrier -= abs;
      rem -= abs;
      if (target.barrier <= 0) removeStatus(target, 'barrier');
    }
    const prevHp = target.hp;
    let nextHp = Math.max(0, target.hp - rem);

    // BOSS HP 50% Midpoint Phase Shift ("高密度化") — prevents instant burst-skipping!
    let triggeredPhase2 = false;
    const halfHp = Math.floor(target.maxHp * 0.50);
    if (target.isBoss && target.alive && !target.phase2Triggered && prevHp > halfHp && nextHp <= halfHp) {
      nextHp = Math.max(1, halfHp);
      target.phase2Triggered = true;
      triggeredPhase2 = true;
    }

    target.hp = nextHp;
    target.hitFlash = 2; // Strictly single-sprite 2-frame contrast flash (ZERO full-screen flash!)
    target.recoilX = target.side === 'enemy' ? 6 : -6;

    if (triggeredPhase2) {
      const barAmt = Math.round(target.maxHp * 0.14);
      target.barrier = Math.max(target.barrier, barAmt);
      applyStatus(target, 'barrier', 3);
      applyStatus(target, 'atkUp', 2);
      target.broken = false;
      target.breakCount = Math.min(4, target.breakCount + 1);
      target.toughMax = Math.round(target.toughBase * Math.min(2.0, 1 + target.breakCount * 0.25));
      target.tough = target.toughMax;
      IKAI.vfx.playBreakBurst(target.x, target.y - 30);
      IKAI.vfx.spawnPopup(target.x, target.y - 78, '高密度化!', '#ff9978', 15, '障壁・靭性再生');
      IKAI.audio.playSe('boss');
      emitLog(`BOSS「${target.name}」がHP半減で高密度化！（障壁・靭性再生・攻撃上昇）`, 'warn');
    }

    if (target.hp <= 0 && target.alive) {
      target.alive = false;
      target.charging = null;
      if (attacker && attacker.side === 'ally') {
        const st = ensureStat(attacker);
        if (st) st.kills += 1;
      }
      emitLog(`${target.name} を撃破！`, target.side === 'enemy' ? 'break' : 'warn');
    }
    return prevHp - nextHp;
  }

  function executeStrike() {
    const actor = bt.activeUnit;
    const skill = bt.activeSkill;
    const targets = bt.activeTargets.filter((t) => t.alive);
    if (!actor || !skill) return;

    const isCounter = Boolean(bt.skillBanner && bt.skillBanner.isCounter);
    actor.pose = (actor.side === 'ally' && skill.tier === 3) ? 'skill3' : 'attack';
    actor.offX = actor.side === 'ally' ? 22 : -18;

    // Self & Ally-wide utility effects
    if (skill.selfBuff) {
      applyStatus(actor, skill.selfBuff.id, skill.selfBuff.turns);
      IKAI.vfx.spawnPopup(actor.x, actor.y - 38, IKAI.CONST.STATUS_MAP[skill.selfBuff.id].name, '#f2ca68', 10);
    }
    if (skill.advanceSelfAV) {
      advanceUnitAV(actor, skill.advanceSelfAV);
    }

    // Play dedicated Asset-Studio Skill-3 VFX!
    if (actor.side === 'ally' && skill.tier === 3) {
      const teamCenter = skill.target === 'allyAll'
        ? { x: bt.stageWidth * 0.24, y: bt.stageHeight * 0.80 }
        : { x: bt.stageWidth * 0.74, y: bt.stageHeight * 0.80 };
      IKAI.vfx.playSkill3Vfx(actor.def, targets, { x: actor.x, y: actor.y }, teamCenter);
      IKAI.vfx.triggerHitstop(14); // 14 frames @ 60fps for dramatic Skill-3 weight without shake!
      IKAI.audio.playSe(skill.dmgType === 'heal' ? 'heal' : 'skill3');
      emitLog(`${actor.name} の技3「${skill.name}」！`, 'skill3');
    } else if (skill.dmgType === 'heal') {
      IKAI.audio.playSe('heal');
    } else {
      IKAI.vfx.triggerHitstop(skill.tier === 2 ? 7 : 3);
    }

    // --- HEAL SKILLS ---
    if (skill.dmgType === 'heal') {
      const healBonus = actor.mods ? (1 + actor.mods.healPct) : 1.0;
      const baseAmt = Math.round(actor.matk * skill.mult * 1.85 * healBonus);
      const aStat = ensureStat(actor);
      for (let i = 0; i < targets.length; i++) {
        const t = targets[i];
        const hb = t.statuses.healBlock ? 0.45 : 1.0;
        const amt = Math.max(1, Math.round(baseAmt * hb));
        const healed = Math.min(t.maxHp - t.hp, amt);
        t.hp = Math.min(t.maxHp, t.hp + amt);
        if (aStat) aStat.heal += Math.max(healed, Math.round(amt * 0.25));
        if (skill.cleanse) {
          let rem = skill.cleanse;
          for (const sid of Object.keys(t.statuses)) {
            if (rem <= 0) break;
            const sd = IKAI.CONST.STATUS_MAP[sid];
            if (sd && (sd.cat === 'CC' || sd.cat === '異常' || sd.cat === '弱体')) {
              removeStatus(t, sid); rem--;
            }
          }
        }
        if (skill.barrierRatio) {
          const bAmt = Math.round(t.maxHp * skill.barrierRatio);
          t.barrier = Math.max(t.barrier, bAmt);
          applyStatus(t, 'barrier', 3);
        }
        if (skill.allyBuff) applyStatus(t, skill.allyBuff.id, skill.allyBuff.turns);
        if (skill.tier < 3) IKAI.vfx.playNormalHit(t.x, t.y - 16, actor.attr, skill.tier, true);
        IKAI.vfx.spawnPopup(t.x, t.y - 34, `+${amt}`, '#7ef0b4', 13, skill.cleanse ? '浄化' : '');
      }
      emitLog(`${actor.name}「${skill.name}」で回復（基準 +${baseAmt}）`, 'heal');
    } else {
      // --- OFFENSIVE SKILLS ---
      let anyCrit = false;
      let totalDmg = 0;
      for (let ti = 0; ti < targets.length; ti++) {
        const t = targets[ti];
        if (!t.alive) continue;
        let tSum = 0;
        let tCrit = false;
        let tAff = 'neutral';
        let missedAll = true;
        const hits = skill.hits || 1;
        for (let h = 0; h < hits; h++) {
          if (!t.alive) break;
          const r = computeDamage(actor, t, skill, h);
          if (r.missed) continue;
          missedAll = false;
          tSum += r.dmg;
          totalDmg += r.dmg;
          if (r.isCrit) { tCrit = true; anyCrit = true; }
          tAff = r.affTag;
          applyDamageRaw(t, r.dmg, actor);
          if (actor.side === 'ally') {
            const aStat = ensureStat(actor);
            if (aStat) aStat.dmg += r.dmg;
          }
          // No-attribute slime elastic counter tracker (queued sequentially!)
          if (t.alive && t.side === 'enemy' && t.def.trait === 'elasticCounter' && !t.broken) {
            t.hitsTakenCounter++;
            if (t.hitsTakenCounter >= 3) {
              t.hitsTakenCounter = 0;
              bt.counterQueue.push({ actor: t, target: actor });
            }
          }
        }

        if (missedAll) {
          IKAI.vfx.spawnPopup(t.x, t.y - 28, 'MISS', '#9aa5ba', 11);
          continue;
        }

        if (skill.tier < 3 || actor.side === 'enemy') {
          IKAI.vfx.playNormalHit(t.x, t.y - (t.isBoss ? 28 : 14), actor.attr, skill.tier, false);
        }

        const popCol = tCrit ? '#ffe169' : (tAff === 'weak' ? '#ff9f66' : (tAff === 'resist' ? '#8ea0b8' : '#f5f2e8'));
        const subLbl = [tAff === 'weak' ? '弱点' : (tAff === 'resist' ? '耐性' : ''), tCrit ? '会心' : '', hits > 1 ? `${hits}連撃` : ''].filter(Boolean).join(' ');
        IKAI.vfx.spawnPopup(t.x, t.y - (t.isBoss ? 54 : 26), `${tSum}`, popCol, tCrit ? 15 : 13, subLbl);

        // Toughness / BREAK damage (player attacks vs enemy!)
        if (t.alive && actor.side === 'ally' && !t.broken) {
          const baseBrk = (skill.brk || 1) + (actor.mods ? actor.mods.breakFlat : 0);
          const isWeak = tAff === 'weak' || t.attr === 'none';
          const eff = isWeak ? 1.0 : (skill.pierceBreak ? 0.85 : 0.45);
          const resMul = t.statuses.resDown ? 1.25 : 1.0;
          const shred = Math.max(1, Math.round(baseBrk * eff * resMul));
          t.tough = Math.max(0, t.tough - shred);
          if (t.tough === 0) {
            t.broken = true;
            t.charging = null;
            delayUnitAV(t, 0.25);
            const bStat = ensureStat(actor);
            if (bStat) bStat.breaks += 1;
            IKAI.vfx.playBreakBurst(t.x, t.y - (t.isBoss ? 28 : 14));
            IKAI.vfx.spawnPopup(t.x, t.y - (t.isBoss ? 76 : 42), 'BREAK!', '#ffe070', 16, '被ダメ1.6倍');
            IKAI.audio.playSe('break');
            emitLog(`${t.name} を BREAK！（行動遅延・被ダメ上昇）`, 'break');
            // Synergy behavioral bonus: 四界交錯 BREAK follow-up hit!
            if (actor.mods && actor.mods.breakFollowup && t.alive) {
              const fuDmg = Math.max(1, Math.round(Math.max(actor.atk, actor.matk) * 0.72));
              applyDamageRaw(t, fuDmg, actor);
              if (bStat) bStat.dmg += fuDmg;
              IKAI.vfx.spawnPopup(t.x + 12, t.y - 34, `+${fuDmg}`, '#f5e6bc', 11, '追撃');
            }
          }
        }

        // Dispel enemy buffs
        if (t.alive && skill.dispel) {
          let rem = skill.dispel;
          for (const sid of Object.keys(t.statuses)) {
            if (rem <= 0) break;
            const sd = IKAI.CONST.STATUS_MAP[sid];
            if (sd && sd.cat === '強化' && sid !== 'barrier') {
              removeStatus(t, sid); rem--;
            }
          }
        }
        // Refresh fire slime hit shield
        if (skill.refreshHitShield && actor.alive) {
          actor.hitShield = Math.max(actor.hitShield, skill.refreshHitShield);
        }
        // Apply guaranteed debuff
        if (t.alive && skill.debuff) {
          applyStatus(t, skill.debuff.id, skill.debuff.turns);
        }
        // Add CC / DoT buildup
        if (t.alive && skill.buildup) {
          for (const [sid, amt] of Object.entries(skill.buildup)) {
            addBuildup(actor, t, sid, amt);
          }
        }
      }

      if (skill.tier < 3 || actor.side === 'enemy') {
        IKAI.audio.playSe(anyCrit ? 'crit' : (skill.dmgType === 'mag' ? 'mag' : 'hit'));
      }

      // Bonus ally utilities attached to attack skills (Lina S1 heal, Baldo barrier, Milly CT-1, etc.)
      const liveAllies = (actor.side === 'ally' ? bt.allies : bt.enemies).filter((u) => u.alive);
      if (skill.healLowest && liveAllies.length > 0) {
        const low = liveAllies.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
        const hb = low.statuses.healBlock ? 0.45 : 1.0;
        const hAmt = Math.max(1, Math.round(actor.matk * skill.healLowest * 1.65 * (1 + (actor.mods ? actor.mods.healPct : 0)) * hb));
        const actual = Math.min(low.maxHp - low.hp, hAmt);
        low.hp = Math.min(low.maxHp, low.hp + hAmt);
        if (actor.side === 'ally') {
          const hStat = ensureStat(actor);
          if (hStat) hStat.heal += Math.max(actual, Math.round(hAmt * 0.2));
        }
        IKAI.vfx.spawnPopup(low.x, low.y - 34, `+${hAmt}`, '#7ef0b4', 11);
      }
      if (skill.barrierRatio) {
        liveAllies.forEach((a) => {
          const bAmt = Math.round(a.maxHp * skill.barrierRatio);
          a.barrier = Math.max(a.barrier, bAmt);
          applyStatus(a, 'barrier', 3);
        });
      }
      if (skill.allyBuff) {
        liveAllies.forEach((a) => applyStatus(a, skill.allyBuff.id, skill.allyBuff.turns));
      }
      if (skill.allyAdvanceAV) {
        liveAllies.forEach((a) => advanceUnitAV(a, skill.allyAdvanceAV));
      }
      if (skill.reduceAllyCT) {
        liveAllies.forEach((a) => {
          if (a === actor) return;
          for (let k = 1; k < a.cts.length; k++) a.cts[k] = Math.max(0, a.cts[k] - skill.reduceAllyCT);
        });
      }

      // Set 4-piece bonus: 疾走機輪 Skill-3 self advance!
      if (actor.side === 'ally' && skill.tier === 3 && actor.mods && actor.mods.skill3Advance > 0) {
        advanceUnitAV(actor, actor.mods.skill3Advance);
      }

      if (skill.tier < 3 || actor.side === 'enemy') {
        const tDesc = targets.length === 1 ? targets[0].name : `${targets.length}体`;
        emitLog(`${actor.name}「${skill.name}」→ ${tDesc}（計 ${totalDmg}）`);
      }
    }

    if (!isCounter) endOfTurnTick(actor);
  }

  function endOfTurnTick(u) {
    // Decrement status durations
    const oldSpd = effSpd(u);
    for (const sid of Object.keys(u.statuses)) {
      if (sid === 'barrier' && u.barrier <= 0) { delete u.statuses[sid]; continue; }
      u.statuses[sid].turns -= 1;
      if (u.statuses[sid].turns <= 0) {
        delete u.statuses[sid];
        if (sid === 'barrier') u.barrier = 0;
      }
    }
    rescaleAV(u, oldSpd);
    // Natural decay of un-triggered buildup gauges (x 0.85 per action)
    for (const bid of Object.keys(u.buildup)) {
      u.buildup[bid] = Math.floor(u.buildup[bid] * 0.85);
      if (u.buildup[bid] <= 0) delete u.buildup[bid];
    }
  }

  function onWaveCleared() {
    bt.activeUnit = null;
    bt.activeSkill = null;
    bt.activeTargets = [];
    bt.skillBanner = null;
    if (bt.waveIdx + 1 < bt.stage.totalWaves) {
      bt.phase = 'wave_clear';
      bt.phaseTimer = 0;
      emitLog(`WAVE ${bt.waveIdx + 1}/${bt.stage.totalWaves} 突破！`);
    } else {
      onStageVictory();
    }
  }

  function onStageVictory() {
    const isAuto = IKAI.state.ui.autoLoop;
    const rec = IKAI.state.get();
    IKAI.state.markStageCleared(bt.stage.areaId, bt.stage.stageNum, isAuto);

    // STRICT RULE: 異界メダル ONLY awarded when cleared in Auto-Loop!
    let medalGain = 0;
    if (isAuto) {
      medalGain = bt.stage.medalReward;
      rec.currencies.medal = Math.min(9999999, rec.currencies.medal + medalGain);
    }

    // Roll equipment drops + Auto-Sell (series x slot)
    let keptDrops = 0, autoSold = 0;
    const dropNames = [];
    const coins = { copper: 0, silver: 0, gold: 0 };
    for (let i = 0; i < bt.stage.dropCount; i++) {
      if (Math.random() <= bt.stage.dropChance && bt.stage.setEquips.length > 0) {
        const pick = bt.stage.setEquips[Math.floor(Math.random() * bt.stage.setEquips.length)];
        const res = IKAI.state.addEquipOrAutoSell(pick.id, true);
        if (res) {
          if (res.sold) {
            autoSold++;
            coins[res.coin.type] += res.coin.amount;
          } else {
            keptDrops++;
            dropNames.push(res.def.name);
          }
        }
      }
    }

    if (isAuto) {
      const ls = IKAI.state.ui.loopStats;
      ls.runs++; ls.medals += medalGain; ls.drops += keptDrops; ls.sold += autoSold;
      ls.copper += coins.copper; ls.silver += coins.silver; ls.gold += coins.gold;
    }

    const parts = [];
    if (medalGain > 0) parts.push(`異界メダル+${medalGain}`);
    if (keptDrops > 0) parts.push(`装備: ${dropNames.join(' / ')}`);
    if (autoSold > 0) {
      const cs = [];
      if (coins.copper) cs.push(`銅${coins.copper}`);
      if (coins.silver) cs.push(`銀${coins.silver}`);
      if (coins.gold) cs.push(`金${coins.gold}`);
      parts.push(`自動売却${autoSold}件(${cs.join(' ')})`);
    }
    const sub = parts.length > 0 ? parts.join(' ／ ') : '獲得品なし';

    bt.lastStats = finalizeRunStats(true);
    bt.lastClearSummary = {
      win: true, stage: bt.stage.label, areaId: bt.stage.areaId, stageNum: bt.stage.stageNum,
      auto: isAuto, medalGain, keptDrops, autoSold, coins, sub,
    };
    IKAI.state.addHistory({
      stage: bt.stage.label, win: true, auto: isAuto,
      wave: `${bt.stage.totalWaves}/${bt.stage.totalWaves}`,
      medal: medalGain, drops: keptDrops, sold: autoSold, note: sub.slice(0, 46),
    });

    emitLog(`${bt.stage.label} 踏破！ ${sub}`, 'drop');
    IKAI.audio.playSe('win');
    IKAI.state.scheduleSave(true);

    bt.resultBanner = { win: true, text: 'STAGE CLEAR', sub };
    bt.phase = 'stage_win';
    bt.phaseTimer = 0;
    if (bt.onUiChange) bt.onUiChange('state');
  }

  function onStageDefeat() {
    const isAuto = IKAI.state.ui.autoLoop;
    const stopOnDef = IKAI.state.get().settings.stopOnDefeat;
    emitLog(`${bt.stage.label} WAVE ${bt.waveIdx + 1}/${bt.stage.totalWaves} で敗北。`, 'warn');
    IKAI.audio.playSe('lose');
    IKAI.state.addHistory({
      stage: bt.stage.label, win: false, auto: isAuto,
      wave: `${bt.waveIdx + 1}/${bt.stage.totalWaves}`,
      medal: 0, drops: 0, sold: 0, note: '全滅（編成や装備の見直し推奨）',
    });
    if (isAuto && stopOnDef) {
      IKAI.state.ui.autoLoop = false;
      IKAI.state.ui.stopAfterWave = false;
      emitLog('敗北したため自動周回を停止しました。', 'warn');
    }
    bt.lastStats = finalizeRunStats(false);
    bt.lastClearSummary = {
      win: false, stage: bt.stage.label, areaId: bt.stage.areaId, stageNum: bt.stage.stageNum,
      auto: isAuto, medalGain: 0, keptDrops: 0, autoSold: 0,
      coins: { copper: 0, silver: 0, gold: 0 },
      sub: `WAVE ${bt.waveIdx + 1}/${bt.stage.totalWaves} で敗北`,
    };
    bt.resultBanner = { win: false, text: 'DEFEAT', sub: '編成・属性相性・装備セットを見直しましょう' };
    bt.phase = 'stage_lose';
    bt.phaseTimer = 0;
    IKAI.state.scheduleSave(true);
    if (bt.onUiChange) bt.onUiChange('state');
  }

  /* ---------- Fixed-Step 60fps Update ---------- */
  bt.stageWidth = 375;
  bt.stageHeight = 300;

  function update(dt, stageW, stageH) {
    bt.stageWidth = stageW;
    bt.stageHeight = stageH;
    const sp = speedMult();
    bt.animClock += dt * (bt.phase === 'idle' ? 1 : (0.85 + sp * 0.35));

    // Smoothly interpolate HP / trail / BREAK gauges & recoil at 60fps (silky gauges!)
    const lerpRate = Math.min(1, dt * 11);
    const trailRate = Math.min(1, dt * 3.4);
    const allUnits = [...bt.allies, ...bt.enemies];
    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      u.dispHp += (u.hp - u.dispHp) * lerpRate;
      if (u.trailHp > u.hp) u.trailHp += (u.hp - u.trailHp) * trailRate;
      else u.trailHp = u.hp;
      if (u.side === 'enemy') {
        u.dispTough += (u.tough - u.dispTough) * lerpRate;
      }
      if (u.hitFlash > 0) u.hitFlash--;
      u.recoilX *= Math.pow(0.06, dt);
      if (Math.abs(u.recoilX) < 0.1) u.recoilX = 0;
      if (!u.alive && u.deathAlpha > 0) u.deathAlpha = Math.max(0, u.deathAlpha - dt * 2.8);
    }

    IKAI.vfx.update(dt, bt.scrolling);

    // Pause combat actors during hitstop (VFX & gauges already updated above!)
    if (IKAI.vfx.consumeHitstop()) {
      layoutUnits(stageW, stageH);
      return;
    }

    // Codex Skill-3 preview playback update (zero save / battle state mutation!)
    if (bt.previewAnim) {
      const pa = bt.previewAnim;
      for (const e of pa.enemies) {
        if (e.hitFlash > 0) e.hitFlash--;
        e.recoilX *= Math.pow(0.06, dt);
        e.x = e.homeX + e.recoilX;
      }
      if (pa.stage === 'vfx') {
        pa.timer += dt;
        if (pa.timer >= 1.15) {
          stopPreviewSkill3();
        }
      }
      return;
    }

    // Parallax scrolling ONLY when idle preview or moving between WAVEs — FULL STOP during engagement!
    if (bt.scrolling) {
      const hasBike = bt.allies.some((a) => a.alive && a.isBike);
      const baseSpeed = bt.phase === 'idle' ? 46 : (hasBike ? 155 : 112) * (0.7 + sp * 0.35);
      bt.scrollX += baseSpeed * dt;
      dustAccum += dt;
      const dustInterval = bt.phase === 'idle' ? 0.24 : 0.09;
      if (dustAccum >= dustInterval) {
        dustAccum = 0;
        for (let i = 0; i < bt.allies.length; i++) {
          const a = bt.allies[i];
          if (a.alive && (a.isBike || bt.phase === 'moving')) {
            IKAI.vfx.spawnTravelDust(a.x, a.y, a.isBike);
          }
        }
      }
    }

    if (bt.phase === 'idle') {
      bt.allies.forEach((a) => { a.pose = 'walk'; a.offX = 0; });
      layoutUnits(stageW, stageH);
      return;
    }

    if (bt.phase === 'cutin') {
      layoutUnits(stageW, stageH);
      return;
    }

    bt.phaseTimer += dt * sp;

    if (bt.phase === 'moving') {
      const dur = 1.05;
      const p = Math.min(1, bt.phaseTimer / dur);
      const ease = 1 - Math.pow(1 - p, 3);
      bt.enemies.forEach((e) => { e.offX = Math.round((1 - ease) * (stageW * 0.52)); });
      if (p >= 1) {
        // FULL STOP for active combat!
        bt.scrolling = false;
        bt.allies.forEach((a) => { if (a.alive) a.pose = 'idle'; });
        bt.enemies.forEach((e) => { e.offX = 0; });
        const wCfg = bt.stage.waves[bt.waveIdx];
        if (wCfg.isBossWave) {
          bt.bossBanner = { name: 'でかスライム', areaName: bt.stage.fullName };
          IKAI.audio.playSe('boss');
          emitLog(`BOSS「でかスライム」が立ち塞がった！`, 'warn');
          bt.phase = 'boss_intro';
          bt.phaseTimer = 0;
        } else {
          bt.phase = 'turn_select';
          bt.phaseTimer = 0;
        }
      }
    } else if (bt.phase === 'boss_intro') {
      if (bt.phaseTimer >= 1.15) {
        bt.bossBanner = null;
        bt.phase = 'turn_select';
        bt.phaseTimer = 0;
      }
    } else if (bt.phase === 'turn_select') {
      if (bt.phaseTimer >= 0.14) advanceToNextTurn();
    } else if (bt.phase === 'windup') {
      // Clear anticipation so player sees WHO targets WHOM with WHAT skill!
      if (bt.phaseTimer >= 0.34) {
        executeStrike();
        bt.phase = 'strike';
        bt.phaseTimer = 0;
      }
    } else if (bt.phase === 'strike') {
      const holdDur = (bt.activeSkill && bt.activeSkill.tier === 3) ? 0.56 : 0.34;
      if (bt.phaseTimer >= holdDur) {
        if (bt.activeUnit && bt.activeUnit.alive) {
          bt.activeUnit.pose = 'idle';
          bt.activeUnit.offX = 0;
        }
        bt.phase = 'recover';
        bt.phaseTimer = 0;
      }
    } else if (bt.phase === 'recover') {
      if (bt.activeUnit) bt.activeUnit.offX *= 0.72;
      if (bt.phaseTimer >= 0.24) {
        if (bt.activeUnit) { bt.activeUnit.offX = 0; if (bt.activeUnit.alive) bt.activeUnit.pose = 'idle'; }
        bt.activeSkill = null;
        bt.activeTargets = [];
        bt.skillBanner = null;
        bt.phase = 'turn_select';
        bt.phaseTimer = 0;
      }
    } else if (bt.phase === 'wave_clear') {
      if (bt.phaseTimer >= 0.45) beginWaveMove(bt.waveIdx + 1);
    } else if (bt.phase === 'stage_win') {
      if (bt.phaseTimer >= (IKAI.state.ui.autoLoop ? 1.15 : 1.75)) {
        if (IKAI.state.ui.autoLoop && !IKAI.state.ui.stopAfterWave) {
          startStage(bt.stage.areaId, bt.stage.stageNum, true);
        } else {
          const wasStopped = IKAI.state.ui.stopAfterWave;
          IKAI.state.ui.autoLoop = false;
          IKAI.state.ui.stopAfterWave = false;
          if (wasStopped) emitLog('自動周回を停止しました。', 'drop');
          startPreviewIdle();
          if (bt.onUiChange) bt.onUiChange('state');
        }
      }
    } else if (bt.phase === 'stage_lose') {
      if (bt.phaseTimer >= 1.90) {
        if (IKAI.state.ui.autoLoop) {
          startStage(bt.stage.areaId, bt.stage.stageNum, true);
        } else {
          startPreviewIdle();
          if (bt.onUiChange) bt.onUiChange('state');
        }
      }
    }

    layoutUnits(stageW, stageH);
  }

  function isEngaged() {
    return bt.phase !== 'idle';
  }

  IKAI.battle = {
    state: bt,
    startStage,
    startPreviewIdle,
    refreshIdleParty,
    resetSessionState,
    previewSkill3,
    stopPreviewSkill3,
    requestStopLoop,
    retreat,
    update,
    getTimeline,
    isEngaged,
    effSpd,
    getBuildupThreshold,
    emitLog,
  };
})();
