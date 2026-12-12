'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let battle = null;
  let onUpdateCb = null;
  let onFinishCb = null;

  function makeCombatant(side, slotIdx, unitDef, stats, meta) {
    const isBoss = unitDef.role === 'boss';
    return {
      uid: side + '_' + slotIdx + '_' + unitDef.id,
      id: unitDef.id,
      name: unitDef.name,
      side, // 'hero' | 'enemy'
      slotIdx,
      role: unitDef.role || (side === 'hero' ? 'hero' : 'enemy'),
      isBoss,
      race: unitDef.race,
      element: unitDef.element,
      class: unitDef.class,
      mount: unitDef.mount || null,
      rarity: unitDef.rarity,
      maxHp: stats.hp,
      hp: stats.hp,
      shield: 0,
      patk: stats.patk,
      matk: stats.matk,
      pdef: stats.pdef,
      mdef: stats.mdef,
      spd: Math.max(40, stats.spd),
      luck: stats.luck,
      pct: stats.pct || {},
      skills: unitDef.skills,
      abilities: unitDef.abilities || [],
      mastery: meta.mastery || [0, 0, 0],
      cts: [0, 0, 0],
      atb: Math.min(85, 10 + (stats.pct && stats.pct.startAtb ? stats.pct.startAtb : 0) + Math.random() * 12),
      brkMax: isBoss ? (unitDef.brkMax || 160) : (side === 'enemy' ? (unitDef.brkMax || 65) : 0),
      brk: isBoss ? (unitDef.brkMax || 160) : (side === 'enemy' ? (unitDef.brkMax || 65) : 0),
      brokenTurns: 0,
      buffs: {},    // { atkUp: turns, ... }
      statuses: {}, // { burn: turns, ... }
      // Visual state (strictly NO hit sprite & NO death sprite!)
      x: 0, y: 0, baseX: 0, baseY: 0,
      clip: 'idle',
      clipTime: Math.random() * 600,
      alpha: 1,
      dissolved: false
    };
  }

  function layoutPositions(heroes, enemies, isWB) {
    // 264x240 portrait-matched crisp pixel battle stage (ZERO edge clipping!):
    // Enemies on LEFT (facing right), Heroes on RIGHT (facing left -> walk left -> ground scrolls right!)
    if (isWB) {
      // Front 4 + Back 4 neatly framed inside x=166..234 so ALL 8 heroes are 100% visible!
      const frontSlots = [[170, 152], [174, 168], [178, 184], [182, 200]];
      const backSlots  = [[212, 150], [218, 166], [224, 182], [230, 198]];
      heroes.forEach((h, i) => {
        const pos = i < 4 ? frontSlots[i] : backSlots[i - 4];
        h.baseX = h.x = pos[0];
        h.baseY = h.y = pos[1];
      });
    } else {
      const hSlots = [[190, 156], [218, 170], [194, 186], [222, 200]];
      heroes.forEach((h, i) => {
        const pos = hSlots[i % hSlots.length];
        h.baseX = h.x = pos[0];
        h.baseY = h.y = pos[1];
      });
    }

    const hasBoss = enemies.some((e) => e.isBoss);
    if (hasBoss) {
      const bPos = [78, 196];
      const addPos = [[40, 162], [116, 202], [44, 198]];
      let ai = 0;
      enemies.forEach((e) => {
        const pos = e.isBoss ? bPos : addPos[ai++ % addPos.length];
        e.baseX = e.x = pos[0];
        e.baseY = e.y = pos[1];
      });
    } else {
      const eSlots = [[78, 156], [46, 170], [82, 186], [50, 200]];
      enemies.forEach((e, i) => {
        const pos = eSlots[i % eSlots.length];
        e.baseX = e.x = pos[0];
        e.baseY = e.y = pos[1];
      });
    }
  }

  function buildWaveEnemies(stageInfo, waveIdx) {
    const waveIds = stageInfo.waves[waveIdx] || stageInfo.waves[0];
    const scale = stageInfo.scale || 1;
    const list = [];

    waveIds.forEach((eid, idx) => {
      G.State.markSeen(eid);
      let def = stageInfo.arenaHeroEnemies ? G.Roster.HERO_MAP[eid] : G.Roster.ENEMY_MAP[eid];
      if (!def) def = G.Roster.ENEMIES[0];
      const isBoss = def.role === 'boss';
      const hpScale = stageInfo.isWorldBoss ? scale * 4.2 : isBoss ? scale * 1.35 : scale;
      const stats = {
        hp: Math.round(def.base.hp * hpScale),
        patk: Math.round(def.base.patk * scale * 0.92),
        matk: Math.round(def.base.matk * scale * 0.92),
        pdef: Math.round(def.base.pdef * scale * 0.85),
        mdef: Math.round(def.base.mdef * scale * 0.85),
        spd: Math.round(def.base.spd * (0.94 + Math.min(0.25, scale * 0.06))),
        luck: Math.round(def.base.luck * 0.9),
        pct: {}
      };
      // Apply boss abilities to their stats
      (def.abilities || []).forEach((a) => {
        if (a.kind === 'hpPct') stats.hp = Math.round(stats.hp * (1 + a.val));
        if (a.kind === 'patkPct') stats.patk = Math.round(stats.patk * (1 + a.val));
        if (a.kind === 'matkPct') stats.matk = Math.round(stats.matk * (1 + a.val));
        if (a.kind === 'pdefPct') stats.pdef = Math.round(stats.pdef * (1 + a.val));
        if (a.kind === 'mdefPct') stats.mdef = Math.round(stats.mdef * (1 + a.val));
        if (a.kind === 'spdPct') stats.spd = Math.round(stats.spd * (1 + a.val));
        if (a.kind === 'turnRegen') stats.pct.turnRegen = (stats.pct.turnRegen || 0) + a.val;
        if (a.kind === 'healBonus') stats.pct.healBonus = (stats.pct.healBonus || 0) + a.val;
      });
      const enemyObj = makeCombatant('enemy', idx, def, stats, { mastery: [0, 0, 0] });
      if (stageInfo.arenaHeroEnemies) {
        enemyObj.role = 'enemy';
        enemyObj.arenaHeroMirror = true; // Flip left-facing hero sprite to face right!
        enemyObj.brkMax = 90;
        enemyObj.brk = 90;
      }
      list.push(enemyObj);
    });
    return list;
  }

  function start(stageInfo, sessionCarry) {
    const st = G.State.get();
    const heroIds = stageInfo.isWorldBoss
      ? st.wbParty.filter(Boolean)
      : st.party.filter(Boolean);
    const synergies = G.State.getActiveSynergies(heroIds);

    // Collect team-wide ability auras
    const teamAura = { atk: 0, def: 0, spd: 0 };
    heroIds.forEach((hid) => {
      const def = G.Roster.HERO_MAP[hid];
      if (!def) return;
      def.abilities.forEach((a) => {
        if (a.kind === 'teamAtkPct') teamAura.atk += a.val;
        if (a.kind === 'teamDefPct') teamAura.def += a.val;
        if (a.kind === 'teamSpdPct') teamAura.spd += a.val;
      });
    });

    const heroes = heroIds.map((hid, idx) => {
      const def = G.Roster.HERO_MAP[hid];
      const hState = st.heroes[hid];
      const trainMatch = stageInfo.mode === 'train' && (
        (stageInfo.trainKind === 'element' && def.element === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'race' && def.race === stageInfo.trainValue) ||
        (stageInfo.trainKind === 'class' && def.class === stageInfo.trainValue)
      );
      const stats = G.State.computeHeroStats(hid, synergies, trainMatch);
      stats.patk = Math.round(stats.patk * (1 + teamAura.atk));
      stats.matk = Math.round(stats.matk * (1 + teamAura.atk));
      stats.pdef = Math.round(stats.pdef * (1 + teamAura.def));
      stats.mdef = Math.round(stats.mdef * (1 + teamAura.def));
      stats.spd  = Math.round(stats.spd  * (1 + teamAura.spd));
      return makeCombatant('hero', idx, def, stats, { mastery: hState ? hState.mastery : [0, 0, 0] });
    });

    const enemies = buildWaveEnemies(stageInfo, 0);
    layoutPositions(heroes, enemies, !!stageInfo.isWorldBoss);

    const session = sessionCarry || {
      runs: 0,
      gold: 0,
      gems: 0,
      shards: 0,
      tokens: 0,
      drops: [],
      autoSoldCount: 0,
      autoSoldGold: 0,
      growth: {},
      wbBestDmg: 0
    };

    battle = {
      stage: stageInfo,
      heroes,
      enemies,
      synergies,
      waveIdx: 0,
      waveTotal: stageInfo.waves.length,
      phase: 'march', // 'march' | 'combat' | 'action' | 'wave_clear' | 'ended'
      phaseTimer: 900,
      scrollX: 0,
      moving: true,
      actionQueue: [],
      activeAction: null,
      logs: [`${stageInfo.name} へ出撃！`, `WAVE 1 / ${stageInfo.waves.length}`],
      skillBanner: null,
      speed: st.settings.battleSpeed || 1,
      autoRepeat: !!st.prep.autoRepeat,
      wbActionsLeft: stageInfo.maxActions || 0,
      wbTotalDamage: 0,
      wbPage: 0, // 0 = Front 4, 1 = Back 4 display toggle in bottom deck
      session,
      outcome: null
    };

    // Heroes start walking in 'march'
    heroes.forEach((h) => { h.clip = 'move'; h.clipTime = Math.random() * 200; });
    G.Guard.setTheme(stageInfo.theme);
    G.Audio.setBgm(stageInfo.isBossStage || stageInfo.isWorldBoss ? 'boss' : 'battle');
    if (onUpdateCb) onUpdateCb(battle);
    return battle;
  }

  function pushLog(msg) {
    if (!battle) return;
    battle.logs.push(msg);
    if (battle.logs.length > 2) battle.logs.shift();
  }

  function setSpeed(sp) {
    if (![1, 2, 3].includes(sp)) return;
    G.State.get().settings.battleSpeed = sp;
    G.State.scheduleSave();
    if (battle) battle.speed = sp;
  }

  function toggleAutoRepeatOff() {
    if (!battle) return;
    battle.autoRepeat = false;
    G.State.get().prep.autoRepeat = false;
    G.State.scheduleSave();
    pushLog('自動周回を解除：この戦闘終了後に結果画面へ移行します');
    if (onUpdateCb) onUpdateCb(battle);
  }

  function setWbPage(p) {
    if (!battle) return;
    battle.wbPage = p ? 1 : 0;
    if (onUpdateCb) onUpdateCb(battle);
  }

  function retreat() {
    if (!battle || battle.phase === 'ended') return;
    battle.autoRepeat = false;
    finalizeBattle('retreat');
  }

  function getEffStat(u, key) {
    let v = u[key];
    if (key === 'patk' || key === 'matk') {
      if (u.buffs.atkUp > 0) v *= 1.25;
      if (u.buffs.atkDown > 0) v *= 0.78;
    } else if (key === 'pdef' || key === 'mdef') {
      if (u.buffs.defUp > 0) v *= 1.28;
      if (u.buffs.defDown > 0) v *= 0.75;
    } else if (key === 'spd') {
      if (u.buffs.spdUp > 0) v *= 1.24;
      if (u.buffs.spdDown > 0) v *= 0.78;
      if (u.statuses.freeze > 0) v *= 0.65;
    }
    return Math.max(1, v);
  }

  // Predict next 8 turns for the top-zone pixel portrait action order bar
  function getActionOrder(limit) {
    if (!battle) return [];
    const n = limit || 8;
    const living = battle.heroes.concat(battle.enemies).filter((u) => u.hp > 0);
    if (!living.length) return [];

    const out = [];
    if (battle.activeAction && battle.activeAction.actor.hp > 0) {
      out.push({ u: battle.activeAction.actor, isNow: true });
    }
    for (let i = 0; i < battle.actionQueue.length && out.length < n; i++) {
      const q = battle.actionQueue[i];
      if (q.hp > 0) out.push({ u: q, isNow: false });
    }

    const sim = living.map((u) => ({
      u,
      atb: battle.activeAction && battle.activeAction.actor === u ? 0 : u.atb,
      spd: getEffStat(u, 'spd')
    }));

    let guard = 0;
    while (out.length < n && guard++ < 40) {
      let minDt = 99999;
      for (let i = 0; i < sim.length; i++) {
        const rem = Math.max(0, 100 - sim[i].atb);
        const dt = rem / Math.max(10, sim[i].spd);
        if (dt < minDt) minDt = dt;
      }
      let bestIdx = 0;
      for (let i = 0; i < sim.length; i++) {
        sim[i].atb += sim[i].spd * minDt;
        if (sim[i].atb > sim[bestIdx].atb || (sim[i].atb === sim[bestIdx].atb && sim[i].u.side === 'hero' && sim[bestIdx].u.side !== 'hero')) {
          bestIdx = i;
        }
      }
      out.push({ u: sim[bestIdx].u, isNow: false });
      sim[bestIdx].atb = 0;
    }
    return out;
  }

  function applyEndOfTurnTicks(u) {
    if (u.hp <= 0) return;
    // Regen buff or ability
    const regenPct = (u.buffs.regen > 0 ? 0.10 : 0) + (u.pct.turnRegen || 0);
    if (regenPct > 0 && u.hp < u.maxHp) {
      const amt = Math.max(1, Math.round(u.maxHp * regenPct * (u.statuses.bleed > 0 ? 0.6 : 1)));
      u.hp = Math.min(u.maxHp, u.hp + amt);
      G.Renderer.spawnPop(u.x, u.y - 34, '+' + amt, '#5cf096');
    }
    // Burn / Bleed DoT
    if (u.statuses.burn > 0) {
      const dmg = Math.max(1, Math.round(u.maxHp * 0.06));
      u.hp = Math.max(1, u.hp - dmg);
      G.Renderer.spawnPop(u.x, u.y - 28, '-' + dmg + ' 火傷', '#ff7848');
    }
    if (u.statuses.bleed > 0) {
      const dmg = Math.max(1, Math.round(u.maxHp * 0.05));
      u.hp = Math.max(1, u.hp - dmg);
      G.Renderer.spawnPop(u.x, u.y - 22, '-' + dmg + ' 裂傷', '#eb4c68');
    }
    // Decrement buff & status durations
    Object.keys(u.buffs).forEach((k) => {
      u.buffs[k]--;
      if (u.buffs[k] <= 0) delete u.buffs[k];
    });
    Object.keys(u.statuses).forEach((k) => {
      u.statuses[k]--;
      if (u.statuses[k] <= 0) delete u.statuses[k];
    });
  }

  function executeSingleHit(act, hitIndex) {
    const actor = act.actor;
    const sk = act.skill;
    const masteryBonus = 1 + (actor.mastery[act.skillIdx] || 0) * 0.025;
    const elIdx = G.Const.ELEMENT_IDX[actor.element] || 0;

    if (sk.dmgType === '回復' || sk.dmgType === '支援') {
      const healBonus = 1 + (actor.pct.healBonus || 0);
      const isHeal = sk.dmgType === '回復' || sk.healRatio > 0;
      const isTeamWide = act.targets.length > 2;
      G.Audio.playSe(isHeal ? 'heal' : 'buff');

      act.targets.forEach((t, ti) => {
        if (t.hp <= 0) return;
        if (sk.healRatio > 0) {
          const bleedMult = t.statuses.bleed > 0 ? 0.6 : 1.0;
          const baseHeal = t.maxHp * sk.healRatio + getEffStat(actor, 'matk') * 0.65;
          const amt = Math.max(1, Math.round(baseHeal * healBonus * masteryBonus * bleedMult));
          t.hp = Math.min(t.maxHp, t.hp + amt);
          if (!isTeamWide || ti < 4) G.Renderer.spawnVfx(act.skillIdx === 2 ? 's3_' + actor.id : 'heal', t.x, t.y - 22);
          if (!isTeamWide || ti % 2 === 0) G.Renderer.spawnPop(t.x, t.y - 36, '+' + amt, '#60f298');
        } else {
          if (!isTeamWide || ti < 4) G.Renderer.spawnVfx(act.skillIdx === 2 ? 's3_' + actor.id : 'buff', t.x, t.y - 22);
        }
        if (sk.shieldRatio > 0) {
          const sh = Math.round(t.maxHp * sk.shieldRatio * masteryBonus);
          t.shield = Math.max(t.shield, sh);
          if (!isTeamWide) G.Renderer.spawnPop(t.x, t.y - 24, '障壁', '#78e8ff');
        }
        if (sk.buff) {
          t.buffs[sk.buff] = 3;
          if (!isTeamWide) G.Renderer.spawnPop(t.x, t.y - 44, G.Const.BUFF_DEFS[sk.buff].name, '#ffe278');
        }
        if (sk.cleanse) {
          t.statuses = {};
          if (!isTeamWide) G.Renderer.spawnPop(t.x, t.y - 48, '浄化', '#d8fff4');
        }
        if (sk.atbGain > 0) {
          t.atb = Math.min(99, t.atb + sk.atbGain);
        }
      });

      // Clean single summary banner pop for team-wide buffs/shields (zero stacked clutter on 8-unit WB!)
      if (isTeamWide) {
        const parts = [];
        if (sk.buff) parts.push(G.Const.BUFF_DEFS[sk.buff].name);
        if (sk.shieldRatio > 0) parts.push('障壁');
        if (sk.cleanse) parts.push('浄化');
        if (parts.length) {
          const cx = actor.side === 'hero' ? 198 : 74;
          G.Renderer.spawnPop(cx, 118, parts.join('・'), '#ffe278');
        }
      }
      return;
    }

    // Offensive Hit (Multi-hit stepped + Combo counter + Micro-Hitstop!)
    const hitCount = Math.max(1, sk.hits || 1);
    const atkStat = sk.dmgType === '魔法' ? getEffStat(actor, 'matk') : getEffStat(actor, 'patk');
    const isLastHit = hitIndex === hitCount - 1;
    G.Audio.playSe('hit_' + elIdx, hitIndex);
    if (hitCount >= 2 && actor.side === 'hero') {
      G.Renderer.setCombo(hitIndex + 1, G.Const.ELEMENT_COLORS[elIdx]);
    }
    if (act.skillIdx === 2 && hitIndex === 0) {
      G.Renderer.triggerHitstop(45);
    }

    act.targets.forEach((tgt) => {
      if (tgt.hp <= 0) return;
      const defStat = sk.dmgType === '魔法' ? getEffStat(tgt, 'mdef') : getEffStat(tgt, 'pdef');
      const ef = G.Const.elementFactor(actor.element, tgt.element);

      // Core damage equation (crisp, responsive numbers)
      let dmg = (atkStat * 1.95 - defStat * 0.58);
      if (dmg < atkStat * 0.35) dmg = atkStat * 0.35;
      dmg *= (sk.power / hitCount) * masteryBonus * ef.mult;

      // Conditional ability multipliers
      if (ef.weak && actor.pct.weakBonus) dmg *= (1 + actor.pct.weakBonus);
      if (Object.keys(tgt.statuses).length > 0 && actor.pct.statusDmg) dmg *= (1 + actor.pct.statusDmg);
      if (tgt.brokenTurns > 0) dmg *= (1.50 + (actor.pct.breakDmg || 0));
      if (tgt.statuses.shock > 0) dmg *= 1.22;
      if (actor.statuses.blind > 0) dmg *= 0.75;

      // Crit roll
      const critChance = Math.min(0.75, 0.08 + getEffStat(actor, 'luck') * 0.0014 + (actor.buffs.critUp > 0 ? 0.25 : 0) - (actor.statuses.blind > 0 ? 0.20 : 0));
      const isCrit = Math.random() < critChance;
      if (isCrit) dmg *= (1.42 + (actor.pct.critDmg || 0));

      // Gentle +/- 5% variance
      dmg = Math.max(1, Math.round(dmg * (0.95 + Math.random() * 0.10)));

      // Shield absorption
      if (tgt.shield > 0) {
        const abs = Math.min(tgt.shield, dmg);
        tgt.shield -= abs;
        dmg -= abs;
      }

      tgt.hp = Math.max(0, tgt.hp - dmg);
      if (actor.side === 'hero' && battle.stage.isWorldBoss) {
        battle.wbTotalDamage += dmg;
      }

      // Spawn pxforge VFX (Unique Skill3 VFX on Skill 3 first hit, Element VFX on all hits!)
      const vx = tgt.x + (hitIndex % 2 === 0 ? -4 : 4) * (hitIndex > 0 ? 1 : 0);
      const vy = tgt.y - (tgt.isBoss ? 52 : 24) + ((hitIndex % 3) - 1) * 6;
      if (act.skillIdx === 2 && hitIndex === 0 && G.VFX_META['s3_' + actor.id]) {
        G.Renderer.spawnVfx('s3_' + actor.id, tgt.x, tgt.y - (tgt.isBoss ? 54 : 24), tgt.isBoss ? 1.35 : 1.05);
      } else {
        G.Renderer.spawnVfx('el_' + elIdx, vx, vy, tgt.isBoss ? 1.15 : 0.92);
      }

      const popCol = isCrit ? '#ffe458' : ef.weak ? '#ff944c' : ef.resist ? '#98b4cc' : '#ffffff';
      const label = (isCrit ? '会心 ' : '') + dmg + (ef.weak ? '!' : '');
      G.Renderer.spawnPop(vx, vy - 12 - hitIndex * 5, label, popCol);

      // BREAK gauge reduction (on enemies)
      if (tgt.side === 'enemy' && tgt.hp > 0 && tgt.brkMax > 0 && tgt.brokenTurns <= 0 && sk.brk > 0) {
        const brkDeal = (sk.brk / hitCount) * (ef.weak ? 1.6 : 1.0) * (1 + (actor.pct.breakMult || 0)) * (tgt.statuses.shock > 0 ? 1.25 : 1.0);
        tgt.brk = Math.max(0, tgt.brk - brkDeal);
        if (tgt.brk <= 0) {
          tgt.brokenTurns = 2;
          tgt.atb = 0;
          G.Audio.playSe('break');
          G.Renderer.triggerHitstop(55);
          G.Renderer.spawnVfx('break', tgt.x, tgt.y - (tgt.isBoss ? 52 : 24), tgt.isBoss ? 1.4 : 1.0);
          G.Renderer.spawnPop(tgt.x, tgt.y - (tgt.isBoss ? 78 : 42), 'BREAK!', '#ffd448');
          pushLog(`${tgt.name} をBREAK！被ダメージ1.5倍！`);
        }
      }

      // Debuff & Status on final hit
      if (isLastHit && tgt.hp > 0) {
        if (sk.debuff) {
          tgt.buffs[sk.debuff] = 3;
          G.Renderer.spawnVfx('debuff', tgt.x, tgt.y - 20, 0.85);
          G.Renderer.spawnPop(tgt.x, tgt.y - 34, G.Const.BUFF_DEFS[sk.debuff].name, '#ff7898');
        }
        if (sk.status && Math.random() < (sk.statusChance || 0.45)) {
          tgt.statuses[sk.status] = 3;
          G.Renderer.spawnPop(tgt.x, tgt.y - 42, G.Const.STATUS_DEFS[sk.status].name, '#e09cff');
        }
      }

      // Defeat dissolve (ZERO death sprite — crisp pixel sparkle dissolve!)
      if (tgt.hp <= 0 && !tgt.dissolved) {
        tgt.dissolved = true;
        tgt.atb = 0;
        G.Renderer.spawnDissolve(tgt.x, tgt.y - (tgt.isBoss ? 48 : 24), tgt.isBoss ? 22 : 12, G.Const.ELEMENT_COLORS[G.Const.ELEMENT_IDX[tgt.element] || 5]);
      }
    });
  }

  function startNextQueuedAction() {
    while (battle.actionQueue.length > 0) {
      const actor = battle.actionQueue.shift();
      if (actor.hp <= 0) continue;

      // Skip turn if BROKEN (recovers BREAK bar after stun expires)
      if (actor.brokenTurns > 0) {
        actor.brokenTurns--;
        actor.atb = 0;
        if (actor.brokenTurns <= 0) {
          actor.brk = actor.brkMax;
          pushLog(`${actor.name} がBREAKから復帰した`);
        } else {
          G.Renderer.spawnPop(actor.x, actor.y - 38, 'BREAK中', '#ffca58');
        }
        applyEndOfTurnTicks(actor);
        continue;
      }

      const allies = actor.side === 'hero' ? battle.heroes : battle.enemies;
      const foes   = actor.side === 'hero' ? battle.enemies : battle.heroes;
      const decision = G.AI.chooseAction(actor, allies, foes);
      if (!decision) return false;

      // Decrement CTs on all other skills, set CT on used skill (mastery >= 5 reduces CT by 1!)
      for (let i = 0; i < actor.cts.length; i++) {
        if (actor.cts[i] > 0) actor.cts[i]--;
      }
      if (decision.skill.ct > 0) {
        const mRed = (actor.mastery[decision.skillIdx] || 0) >= 5 ? 1 : 0;
        actor.cts[decision.skillIdx] = Math.max(1, decision.skill.ct - mRed);
      }

      // Record skill mastery for heroes
      if (actor.side === 'hero') {
        const rankedUp = G.State.recordSkillUse(actor.id, decision.skillIdx);
        if (rankedUp) {
          G.Renderer.spawnPop(actor.x, actor.y - 48, '技熟練UP!', '#7cf7e4');
        }
      }

      const clipName = decision.skillIdx === 2 && G.UNITS_META[actor.id] && G.UNITS_META[actor.id].clips.skill3 ? 'skill3' : 'attack';
      actor.clip = clipName;
      actor.clipTime = 0;
      actor.atb = 0;

      const uMeta = G.UNITS_META[actor.id];
      const cMeta = uMeta && uMeta.clips[clipName];
      const totalMs = cMeta ? cMeta.count * cMeta.ms : 760;
      const contactMs = cMeta && cMeta.contact !== null ? cMeta.contact * cMeta.ms : Math.round(totalMs * 0.45);
      const hits = Math.max(1, decision.skill.hits || 1);

      if (decision.skillIdx === 2) {
        G.Audio.playSe('skill3');
        battle.skillBanner = { name: decision.skill.name, actor: actor.name, side: actor.side, el: actor.element, timer: totalMs };
      } else {
        battle.skillBanner = null;
      }

      pushLog(`${actor.name} の「${decision.skill.name}」！`);
      battle.activeAction = {
        actor,
        skillIdx: decision.skillIdx,
        skill: decision.skill,
        targets: decision.targets,
        elapsed: 0,
        totalMs: Math.max(totalMs, contactMs + hits * 95 + 180),
        contactMs,
        hitsTotal: hits,
        hitsFired: 0,
        hitGapMs: 95
      };
      battle.phase = 'action';
      if (onUpdateCb) onUpdateCb(battle);
      return true;
    }
    return false;
  }

  function finalizeBattle(outcome) {
    battle.phase = 'ended';
    battle.outcome = outcome;
    battle.moving = false;
    battle.activeAction = null;
    battle.skillBanner = null;

    const st = G.State.get();
    const s = battle.stage;
    const heroIds = battle.heroes.map((h) => h.id);
    const isWin = outcome === 'victory' || (s.isWorldBoss && outcome === 'score_end');

    let runGold = 0, runGems = 0, runShards = 0, runTokens = 0, firstClearBonus = 0;
    let dropInfo = { drops: [], soldList: [], autoSoldGold: 0 };
    let growthList = [];

    if (isWin) {
      G.Audio.playSe('victory');
      const wbRatio = s.isWorldBoss
        ? Math.max(0.35, Math.min(1.5, battle.wbTotalDamage / Math.max(1, battle.enemies[0].maxHp) + (outcome === 'victory' ? 0.5 : 0)))
        : 1.0;

      runGold = Math.round((s.goldReward || 150) * wbRatio);
      runGems = Math.round((s.gemReward || 15) * wbRatio);
      runShards = s.shardReward || (s.isBossStage ? 2 : 0);
      runTokens = s.tokenReward || 0;

      if (outcome === 'victory' && G.State.markCleared(s.key)) {
        firstClearBonus = s.firstClearGems || 80;
        runGems += firstClearBonus;
      }

      st.gold += runGold;
      st.gems += runGems;
      st.shards += runShards;
      if (runTokens > 0 && s.eventId) {
        st.eventTokens[s.eventId] = (st.eventTokens[s.eventId] || 0) + runTokens;
      }

      dropInfo = G.State.rollStageDrops(s, true);
      growthList = G.State.applyPostBattleGrowth(heroIds, s.growthCap || 200, s);

      // Accumulate into session summary
      const ses = battle.session;
      ses.runs++;
      ses.gold += runGold;
      ses.gems += runGems;
      ses.shards += runShards;
      ses.tokens += runTokens;
      ses.autoSoldCount += dropInfo.soldList.length;
      ses.autoSoldGold += dropInfo.autoSoldGold;
      ses.drops = ses.drops.concat(dropInfo.drops).slice(-40);
      if (battle.wbTotalDamage > ses.wbBestDmg) ses.wbBestDmg = battle.wbTotalDamage;
      growthList.forEach((gr) => {
        if (!ses.growth[gr.id]) ses.growth[gr.id] = { id: gr.id, name: gr.name, gains: {} };
        Object.keys(gr.gains).forEach((k) => {
          ses.growth[gr.id].gains[k] = (ses.growth[gr.id].gains[k] || 0) + gr.gains[k];
        });
      });

      G.State.scheduleSave();

      // Seamless Auto-Repeat if still enabled!
      if (battle.autoRepeat) {
        battle.repeatCountdown = 680;
        pushLog(`勝利！自動周回(${ses.runs}周目完了) 次の戦闘へ進みます…`);
        if (onUpdateCb) onUpdateCb(battle);
        return;
      }
    }

    const resultPayload = {
      outcome,
      isWin,
      stage: s,
      firstClearBonus,
      wbTotalDamage: battle.wbTotalDamage,
      session: battle.session
    };
    if (onFinishCb) onFinishCb(resultPayload);
  }

  function step(dtMs) {
    if (!battle) return;
    const dt = dtMs * battle.speed;

    // Auto-repeat next run transition
    if (battle.phase === 'ended' && battle.repeatCountdown > 0) {
      battle.repeatCountdown -= dtMs;
      if (battle.repeatCountdown <= 0) {
        start(battle.stage, battle.session);
      }
      return;
    }
    if (battle.phase === 'ended') return;

    // Advance sprite clip clocks for all alive units
    const allUnits = battle.heroes.concat(battle.enemies);
    for (let i = 0; i < allUnits.length; i++) {
      const u = allUnits[i];
      if (u.hp <= 0) continue;
      u.clipTime += dt;
    }

    // 1. MARCH PHASE: Heroes walk left, seamless parallax field scrolls RIGHT strictly while moving!
    if (battle.phase === 'march') {
      battle.moving = true;
      // Match H01-H12 3px per 92ms walk stride (~32.6 px/sec) so feet NEVER slide!
      battle.scrollX += (3 / 92) * dt;
      battle.phaseTimer -= dt;
      if (battle.phaseTimer <= 0) {
        battle.moving = false;
        battle.phase = 'combat';
        battle.heroes.forEach((h) => { if (h.hp > 0) { h.clip = 'idle'; h.clipTime = 0; } });
        if (onUpdateCb) onUpdateCb(battle);
      }
      return;
    }

    // 2. ACTION PHASE: Strictly ONE unit acts at a time (NO simultaneous attacks!)
    if (battle.phase === 'action' && battle.activeAction) {
      const act = battle.activeAction;
      act.elapsed += dt;

      // Subtle step-forward lunge toward left (heroes) or right (enemies) — zero screen shake!
      const dir = act.actor.side === 'hero' ? -1 : 1;
      const lunge = act.elapsed < act.contactMs
        ? Math.min(1, act.elapsed / Math.max(1, act.contactMs)) * 12
        : Math.max(0, 1 - (act.elapsed - act.contactMs) / Math.max(1, act.totalMs - act.contactMs)) * 12;
      act.actor.x = Math.round(act.actor.baseX + dir * lunge);

      // Fire stepped multi-hits starting at clip contact frame
      while (act.hitsFired < act.hitsTotal && act.elapsed >= act.contactMs + act.hitsFired * act.hitGapMs) {
        executeSingleHit(act, act.hitsFired);
        act.hitsFired++;
      }

      if (battle.skillBanner) {
        battle.skillBanner.timer -= dt;
        if (battle.skillBanner.timer <= 0) battle.skillBanner = null;
      }

      if (act.elapsed >= act.totalMs) {
        act.actor.x = act.actor.baseX;
        act.actor.clip = 'idle';
        act.actor.clipTime = 0;
        applyEndOfTurnTicks(act.actor);

        if (battle.stage.isWorldBoss && act.actor.side === 'hero') {
          battle.wbActionsLeft = Math.max(0, battle.wbActionsLeft - 1);
        }

        battle.activeAction = null;

        // Check wave clear / defeat / WB action cap
        const heroesAlive = battle.heroes.some((h) => h.hp > 0);
        const enemiesAlive = battle.enemies.some((e) => e.hp > 0);

        if (!heroesAlive) {
          finalizeBattle('defeat');
          return;
        }
        if (!enemiesAlive) {
          if (battle.waveIdx + 1 < battle.waveTotal) {
            battle.waveIdx++;
            battle.actionQueue = [];
            battle.enemies = buildWaveEnemies(battle.stage, battle.waveIdx);
            layoutPositions(battle.heroes, battle.enemies, !!battle.stage.isWorldBoss);
            battle.heroes.forEach((h) => {
              if (h.hp > 0) {
                h.clip = 'move';
                h.clipTime = 0;
                h.hp = Math.min(h.maxHp, h.hp + Math.round(h.maxHp * 0.12)); // Gentle wave recovery
              }
            });
            battle.phase = 'march';
            battle.phaseTimer = 920;
            battle.moving = true;
            pushLog(`WAVE ${battle.waveIdx + 1} / ${battle.waveTotal} へ進軍！`);
            if (onUpdateCb) onUpdateCb(battle);
            return;
          } else {
            finalizeBattle('victory');
            return;
          }
        }
        if (battle.stage.isWorldBoss && battle.wbActionsLeft <= 0) {
          finalizeBattle('score_end');
          return;
        }

        // Pull next queued actor OR resume ATB charging
        if (!startNextQueuedAction()) {
          battle.phase = 'combat';
          if (onUpdateCb) onUpdateCb(battle);
        }
      }
      return;
    }

    // 3. COMBAT ATB TICK PHASE (No active action -> advance ATB until someone hits 100%)
    if (battle.phase === 'combat') {
      const ready = [];
      for (let i = 0; i < allUnits.length; i++) {
        const u = allUnits[i];
        if (u.hp <= 0) continue;
        u.atb += (getEffStat(u, 'spd') * 0.052) * (dt / 16.67);
        if (u.atb >= 100) {
          u.atb = 100;
          ready.push(u);
        }
      }
      if (ready.length > 0) {
        ready.sort((a, b) => {
          const sd = getEffStat(b, 'spd') - getEffStat(a, 'spd');
          if (sd !== 0) return sd;
          return (a.side === 'hero' ? 0 : 1) - (b.side === 'hero' ? 0 : 1);
        });
        for (let i = 0; i < ready.length; i++) {
          if (!battle.actionQueue.includes(ready[i])) battle.actionQueue.push(ready[i]);
        }
        startNextQueuedAction();
      }
    }
  }

  function get() { return battle; }
  function clear() { battle = null; }
  function setCallbacks(onUpdate, onFinish) { onUpdateCb = onUpdate; onFinishCb = onFinish; }

  G.Battle = {
    start,
    step,
    get,
    clear,
    setCallbacks,
    setSpeed,
    toggleAutoRepeatOff,
    setWbPage,
    retreat,
    getActionOrder
  };
})(window.GAME);
