(function (G) {
  'use strict';

  const C = G.CONST;
  let cur = null;
  let onUpdateCb = null;
  let onEndCb = null;

  function makeUnit(side, idx, cfg, slot) {
    const passives = cfg.passives || { startBp: 0, elemUp: 0, multiUp: 0, dmgCut: 0, breakUp: 0, critUp: 0.1, breakDmg: 0, healUp: 0, bpRegen: 0 };
    return {
      uid: side + '_' + idx + '_' + cfg.defId,
      side: side,
      defId: cfg.defId,
      name: cfg.name,
      sprite: cfg.sprite,
      useCharAtlas: !!cfg.useCharAtlas,
      isBoss: !!cfg.isBoss,
      element: cfg.element,
      race: cfg.race,
      cls: cfg.cls,
      maxHp: cfg.maxHp,
      hp: cfg.maxHp,
      atk: cfg.atk,
      mag: cfg.mag,
      def: cfg.def,
      mdef: cfg.mdef,
      spd: cfg.spd,
      bp: Math.min(C.MAX_BP, 1 + (passives.startBp || 0)),
      atb: side === 'ally' ? (28 + idx * 5) : (12 + idx * 6),
      turnCount: 0,
      breakMax: cfg.breakMax || 0,
      breakVal: cfg.breakMax || 0,
      broken: 0,
      alive: true,
      skills: cfg.skills || [],
      abilities: cfg.abilities || [],
      passives: passives,
      statuses: {
        atk_up: 0, def_up: 0, spd_up: 0, regen: 0,
        atk_down: 0, def_down: 0, poison: 0, burn: 0, freeze: 0, stun: 0
      },
      homeX: slot.x,
      homeY: slot.y,
      x: slot.x,
      y: slot.y,
      anim: 'idle',
      animFrame: 0
    };
  }

  function extractEnemyPassives(abilities) {
    const p = { startBp: 0, elemUp: 0, multiUp: 0, dmgCut: 0, breakUp: 0, critUp: 0.10, breakDmg: 0, healUp: 0, bpRegen: 0 };
    if (!abilities) return p;
    for (let i = 0; i < abilities.length; i++) {
      const ab = abilities[i];
      if (ab.type === 'dmg_cut') p.dmgCut += ab.val;
      else if (ab.type === 'elem_up') p.elemUp += ab.val;
      else if (ab.type === 'multi_up') p.multiUp += ab.val;
      else if (ab.type === 'crit_up') p.critUp += ab.val;
      else if (ab.type === 'heal_up') p.healUp += ab.val;
      else if (ab.type === 'bp_regen') p.bpRegen += ab.val;
    }
    return p;
  }

  function spawnWave(waveIdx) {
    cur.waveIdx = waveIdx;
    const waveDef = cur.encounter.waves[waveIdx] || [];
    const slotSet = G.Renderer.getEnemySlots(waveDef.length);
    cur.enemies = [];
    for (let i = 0; i < waveDef.length; i++) {
      const e = waveDef[i];
      if (!e.useCharAtlas) G.State.markEnemyDiscovered(e.defId);
      const u = makeUnit('enemy', i, Object.assign({}, e, { passives: extractEnemyPassives(e.abilities) }), slotSet[i]);
      cur.enemies.push(u);
    }
    cur.phase = 'wave_scroll';
    cur.phaseTimer = 0.65;
    for (let i = 0; i < cur.allies.length; i++) {
      if (cur.allies[i].alive) {
        cur.allies[i].anim = 'move';
        cur.allies[i].x = cur.allies[i].homeX;
        cur.allies[i].y = cur.allies[i].homeY;
      }
    }
    pushLog('WAVE ' + (waveIdx + 1) + '/' + cur.encounter.waves.length + ' 開始！', '');
  }

  function resyncUnitPositions() {
    if (!cur) return;
    const aSlots = G.Renderer.getAllySlots(cur.allies.length);
    for (let i = 0; i < cur.allies.length && i < aSlots.length; i++) {
      cur.allies[i].homeX = aSlots[i].x;
      cur.allies[i].homeY = aSlots[i].y;
      if (!cur.action || cur.action.actor !== cur.allies[i]) {
        cur.allies[i].x = aSlots[i].x;
        cur.allies[i].y = aSlots[i].y;
      }
    }
    const eSlots = G.Renderer.getEnemySlots(cur.enemies.length);
    for (let i = 0; i < cur.enemies.length && i < eSlots.length; i++) {
      cur.enemies[i].homeX = eSlots[i].x;
      cur.enemies[i].homeY = eSlots[i].y;
      if (!cur.action || cur.action.actor !== cur.enemies[i]) {
        cur.enemies[i].x = eSlots[i].x;
        cur.enemies[i].y = eSlots[i].y;
      }
    }
  }

  function pushLog(text, kind) {
    if (!cur) return;
    cur.logs.unshift({ text: text, kind: kind || '' });
    if (cur.logs.length > 24) cur.logs.length = 24;
  }

  function spawnPopup(x, y, text, accent) {
    if (!cur) return;
    cur.popups.push({ x: x, y: y, text: text, t: 0, maxT: 0.85, accent: accent || '#ffffff' });
  }

  function spawnVfx(key, x, y, dur) {
    if (!cur || !G.State.get().settings.vfxOn) return;
    cur.vfxList.push({ key: key, x: x, y: y, t: 0, dur: dur || 0.44, progress: 0 });
  }

  function start(encounterReq, hooks) {
    onUpdateCb = hooks && hooks.onUpdate ? hooks.onUpdate : null;
    onEndCb = hooks && hooks.onEnd ? hooks.onEnd : null;

    const encounter = G.Content.buildEncounter(encounterReq);
    const st = G.State.get();
    const partyIds = G.State.getActiveParty(encounter.isWb);
    const allySlots = G.Renderer.getAllySlots(encounter.isWb ? 8 : 4);

    const allies = [];
    for (let i = 0; i < partyIds.length && i < allySlots.length; i++) {
      const cid = partyIds[i];
      const def = G.CHAR_MAP[cid];
      const stats = G.Calc.computeCharStats(cid, partyIds);
      if (!def || !stats) continue;
      allies.push(makeUnit('ally', i, {
        defId: def.id,
        name: def.name,
        sprite: def.sprite,
        useCharAtlas: true,
        isBoss: false,
        element: def.element,
        race: def.race,
        cls: def.cls,
        maxHp: stats.hp,
        atk: stats.atk,
        mag: stats.mag,
        def: stats.def,
        mdef: stats.mdef,
        spd: stats.spd,
        breakMax: 0,
        skills: def.skills,
        abilities: def.abilities,
        passives: stats.passives
      }, allySlots[i]));
    }

    cur = {
      running: true,
      encounter: encounter,
      partyIds: partyIds,
      allies: allies,
      enemies: [],
      waveIdx: 0,
      phase: 'wave_scroll', // 'wave_scroll' | 'atb' | 'acting' | 'ended'
      phaseTimer: 0.6,
      action: null,
      vfxList: [],
      popups: [],
      logs: [],
      autoRepeatActive: !!st.sortiePrefs.autoRepeat,
      repeatCount: (hooks && hooks.repeatCount) || 1,
      result: null,
      uiSyncTimer: 0
    };

    G.State.setTheme(encounter.theme);
    G.Renderer.setMode('battle');
    G.Loop.setHighFps(true);
    const isBossFight = encounter.mode === 'raid' || encounter.mode === 'wb' || (encounter.mode === 'main' && encounter.stage === 10);
    G.Audio.setTrack(isBossFight ? 'boss' : 'battle');
    spawnWave(0);
    if (onUpdateCb) onUpdateCb(true);
  }

  function stopToMenu() {
    if (!cur) return;
    cur.running = false;
    cur = null;
    G.Loop.setHighFps(false);
    G.Audio.setTrack('home');
  }

  function setAutoRepeat(flag) {
    if (!cur) return;
    cur.autoRepeatActive = !!flag;
    // CRITICAL RACE FIX: If battle already finished Wave 4 and was waiting to repeat, immediately transition to Result!
    if (!cur.autoRepeatActive && cur.phase === 'ended' && cur.result) {
      const res = cur.result;
      const enc = cur.encounter;
      const rep = cur.repeatCount;
      cur.running = false;
      G.Loop.setHighFps(false);
      if (onEndCb) onEndCb(res, enc, rep);
      return;
    }
    if (onUpdateCb) onUpdateCb(true);
  }

  function tickStartOfTurnStatuses(actor) {
    const st = actor.statuses;
    if (st.regen > 0) {
      const h = Math.max(20, Math.round(actor.maxHp * 0.12));
      actor.hp = Math.min(actor.maxHp, actor.hp + h);
      spawnPopup(actor.x, actor.y - 38, '+' + h, '#52f09a');
    }
    if (st.poison > 0) {
      const d = Math.max(15, Math.round(actor.maxHp * 0.07));
      actor.hp = Math.max(1, actor.hp - d);
      spawnPopup(actor.x, actor.y - 42, '-' + d + ' 毒', '#c678ff');
    }
    if (st.burn > 0) {
      const d = Math.max(15, Math.round(actor.maxHp * 0.06));
      actor.hp = Math.max(1, actor.hp - d);
      spawnPopup(actor.x, actor.y - 42, '-' + d + ' 火傷', '#ff8040');
    }
    const keys = Object.keys(st);
    for (let i = 0; i < keys.length; i++) {
      if (keys[i] !== 'stun' && st[keys[i]] > 0) st[keys[i]]--;
    }
    if (actor.broken > 0) {
      actor.broken--;
      if (actor.broken === 0 && actor.breakMax > 0) {
        actor.breakVal = actor.breakMax;
      }
    }
  }

  function beginUnitTurn(actor) {
    actor.atb = 0;
    actor.turnCount++;
    const regenBp = (actor.passives && actor.passives.bpRegen && actor.turnCount % 3 === 0) ? actor.passives.bpRegen : 0;
    actor.bp = Math.min(C.MAX_BP, actor.bp + 1 + regenBp);
    tickStartOfTurnStatuses(actor);

    if (actor.statuses.stun > 0) {
      actor.statuses.stun--;
      pushLog(actor.name + 'は気絶で動けない！', '');
      spawnPopup(actor.x, actor.y - 40, '気絶', '#ffe066');
      return;
    }

    const myTeam = actor.side === 'ally' ? cur.allies : cur.enemies;
    const oppTeam = actor.side === 'ally' ? cur.enemies : cur.allies;
    const plan = G.BattleAI.chooseAction(actor, myTeam, oppTeam, cur.encounter.wbRule);
    if (!plan) return;

    actor.bp = Math.max(0, actor.bp - plan.skill.bp);
    const isS3 = !!plan.skill.vfx;

    // Determine lunge target position (1 unit acts at a time!)
    const stepX = actor.side === 'ally' ? Math.max(172, actor.homeX - 42) : Math.min(204, actor.homeX + 38);

    cur.phase = 'acting';
    cur.action = {
      actor: actor,
      skill: plan.skill,
      foes: plan.foes,
      friends: plan.friends,
      isS3: isS3,
      stage: 'step_in',
      t: 0,
      hitsDone: 0,
      totalHits: Math.max(1, plan.skill.hits || 1),
      nextHitAt: 0.08,
      vfxFired: false,
      stepX: stepX,
      hitDamages: Object.create(null)
    };

    // Precompute per-target total damage so multi-hit splits cleanly
    for (let i = 0; i < plan.foes.length; i++) {
      const f = plan.foes[i];
      if (!f.alive || plan.skill.power <= 0) continue;
      cur.action.hitDamages[f.uid] = G.Calc.computeDamage(actor, f, plan.skill, cur.encounter.wbRule);
    }

    pushLog(actor.name + 'の「' + plan.skill.name + '」！', isS3 ? 'is-skill3' : (plan.skill.heal > 0 && plan.skill.power === 0 ? 'is-heal' : ''));
    if (onUpdateCb) onUpdateCb(true);
  }

  function triggerSkillVfx(act) {
    const sk = act.skill;
    const actor = act.actor;
    const foeCenter = G.Renderer.getFieldCenter(actor.side === 'ally' ? 'enemy' : 'ally');
    const allyCenter = G.Renderer.getFieldCenter(actor.side === 'ally' ? 'ally' : 'enemy');

    // 1. Unique Skill 3 VFX (Every Character & Every Skill-3 Boss!)
    if (sk.vfx) {
      G.Audio.playSe('skill3');
      const meta = (G.ATLAS_META.s3_chars.effects[sk.vfx] || G.ATLAS_META.s3_bosses.effects[sk.vfx]);
      const isAllScope = meta && meta.scope === 'all';
      if (isAllScope) {
        // Unified fixed-position full-field VFX (NEVER changes by enemy count!)
        const c = (sk.target === 'all_ally') ? allyCenter : foeCenter;
        spawnVfx(sk.vfx, c.x, c.y, 0.56);
        if (sk.target === 'all_ally_and_enemy') {
          spawnVfx('vfx_all_buff', allyCenter.x, allyCenter.y, 0.50);
        }
      } else {
        // Single / Area Skill 3: placed dynamically on each target!
        const list = act.foes.length > 0 ? act.foes : act.friends;
        for (let i = 0; i < list.length; i++) {
          spawnVfx(sk.vfx, list[i].x, list[i].y - 22, 0.52);
        }
      }
      return;
    }

    // 2. Generic Attack / Heal / Buff / Debuff VFX
    if (sk.power > 0) {
      G.Audio.playSe(sk.dmgType === 'magic' ? 'magic' : 'slash');
      const vKey = 'vfx_atk_' + (sk.elem || actor.element || 'neutral');
      if (sk.target === 'all' || sk.target === 'all_ally_and_enemy') {
        // Full-field generic: unified overlay + elem accents on targets
        if (sk.debuff) spawnVfx('vfx_all_debuff', foeCenter.x, foeCenter.y, 0.46);
        for (let i = 0; i < act.foes.length; i++) {
          spawnVfx(vKey, act.foes[i].x, act.foes[i].y - 22, 0.42);
        }
      } else {
        // Single & Area: 1 generic VFX dynamically placed on EACH target!
        for (let i = 0; i < act.foes.length; i++) {
          spawnVfx(vKey, act.foes[i].x, act.foes[i].y - 22, 0.42);
        }
      }
    }

    if (sk.heal > 0) {
      G.Audio.playSe('heal');
      if (sk.target === 'all_ally') {
        spawnVfx('vfx_all_buff', allyCenter.x, allyCenter.y, 0.48);
      } else {
        for (let i = 0; i < act.friends.length; i++) {
          spawnVfx('vfx_heal', act.friends[i].x, act.friends[i].y - 22, 0.44);
        }
      }
    } else if (sk.buff && act.friends.length > 0) {
      G.Audio.playSe('buff');
      if (sk.target === 'all_ally') {
        spawnVfx('vfx_all_buff', allyCenter.x, allyCenter.y, 0.46);
      } else {
        for (let i = 0; i < act.friends.length; i++) {
          spawnVfx('vfx_buff', act.friends[i].x, act.friends[i].y - 22, 0.42);
        }
      }
    }
  }

  function applyHitTick(act, hitIndex) {
    const sk = act.skill;
    const actor = act.actor;
    const isLastHit = hitIndex === act.totalHits - 1;

    // Damage hits
    if (sk.power > 0) {
      for (let i = 0; i < act.foes.length; i++) {
        const f = act.foes[i];
        if (!f.alive) continue;
        const dmgInfo = act.hitDamages[f.uid];
        if (!dmgInfo) continue;

        const sliceDmg = Math.max(4, Math.round(dmgInfo.total / act.totalHits));
        f.hp = Math.max(0, f.hp - sliceDmg);

        // Multi-hit spark + cleanly staggered damage popup (ZERO overlapping digits!)
        const sparkKey = sk.dmgType === 'magic' ? 'vfx_hit_magic' : 'vfx_hit_slash';
        const jx = (hitIndex % 2 === 0 ? -16 : 16) + (i * 4);
        const jy = -26 - hitIndex * 6;
        if (hitIndex > 0) {
          G.Audio.playSe(sk.dmgType === 'magic' ? 'magic' : 'slash');
          spawnVfx(sparkKey, f.x + jx, f.y + jy, 0.24);
        }

        const label = (dmgInfo.isCrit ? '!' : '') + sliceDmg + (dmgInfo.elMult > 1.1 ? ' WEAK' : '');
        const bCol = dmgInfo.isCrit ? '#ffe458' : (dmgInfo.elMult > 1.1 ? '#ff8844' : '#ffffff');
        spawnPopup(f.x + jx, f.y - 40 - hitIndex * 18, label, bCol);

        // Break gauge damage
        if (f.side === 'enemy' && f.breakMax > 0 && f.broken === 0) {
          let brk = (sk.breakPow || 16) / act.totalHits;
          if (dmgInfo.elMult > 1.1) brk *= 1.45;
          if (actor.passives && actor.passives.breakUp) brk *= (1 + actor.passives.breakUp);
          f.breakVal = Math.max(0, f.breakVal - brk);
          if (f.breakVal <= 0) {
            f.broken = 2;
            f.atb = Math.max(0, f.atb - 45);
            G.Audio.playSe('break');
            spawnPopup(f.x, f.y - 54, 'BREAK!', '#64f4ff');
            pushLog(f.name + 'をBREAK！被ダメージ1.5倍！', 'is-break');
          }
        }

        // Apply debuffs / ailments on final hit
        if (isLastHit && f.hp > 0) {
          if (sk.debuff) {
            f.statuses[sk.debuff] = 3;
            spawnVfx('vfx_debuff', f.x, f.y - 20, 0.36);
          }
          if (sk.ailment && Math.random() < (f.isBoss ? 0.32 : 0.60)) {
            f.statuses[sk.ailment] = sk.ailment === 'stun' ? 1 : 3;
            spawnPopup(f.x, f.y - 50, C.STATUS_DEFS[sk.ailment].name, '#ff98c8');
          }
        }

        if (f.hp <= 0) {
          f.alive = false;
          // ZERO hit/death sprites — defeated unit vanishes cleanly!
        }
      }

      if (isLastHit && act.totalHits >= 2 && act.foes.length > 0) {
        const lead = act.foes[0];
        spawnPopup(lead.x, lead.y - 58, act.totalHits + ' HIT!', '#64f4ff');
      }
    }

    // Heals & Buffs (once on final hit)
    if (isLastHit) {
      if (sk.heal > 0) {
        let targets = act.friends;
        if (targets.length === 0) {
          const team = actor.side === 'ally' ? cur.allies : cur.enemies;
          const alive = team.filter(function (u) { return u.alive; }).sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
          targets = alive.slice(0, 1);
        }
        for (let i = 0; i < targets.length; i++) {
          const fr = targets[i];
          if (!fr.alive) continue;
          const amt = G.Calc.computeHeal(actor, fr, sk);
          fr.hp = Math.min(fr.maxHp, fr.hp + amt);
          spawnPopup(fr.x, fr.y - 36, '+' + amt, '#52f09a');
        }
      }
      if (sk.buff) {
        const bTargets = act.friends.length > 0 ? act.friends : [actor];
        for (let i = 0; i < bTargets.length; i++) {
          if (!bTargets[i].alive) continue;
          bTargets[i].statuses[sk.buff] = 3;
        }
        if (act.friends.length === 0 && actor.alive) {
          spawnVfx('vfx_buff', actor.x, actor.y - 22, 0.36);
        }
      }
    }
  }

  function finishBattle(victory) {
    cur.phase = 'ended';
    if (victory) {
      G.Audio.playSe('victory');
      cur.result = G.Content.grantVictoryRewards(cur.encounter, cur.partyIds);
      pushLog('勝利！報酬を獲得した！', 'is-heal');
      // If Auto-Repeat is still ON, auto-restart cleanly after brief pause!
      if (cur.autoRepeatActive) {
        cur.phaseTimer = 1.1;
      } else {
        cur.running = false;
        G.Loop.setHighFps(false);
        if (onEndCb) onEndCb(cur.result, cur.encounter, cur.repeatCount);
      }
    } else {
      G.Audio.playSe('defeat');
      cur.result = { victory: false };
      cur.autoRepeatActive = false;
      cur.running = false;
      G.Loop.setHighFps(false);
      pushLog('全滅してしまった…編成や装備を見直そう。', '');
      if (onEndCb) onEndCb(cur.result, cur.encounter, cur.repeatCount);
    }
    if (onUpdateCb) onUpdateCb(true);
  }

  function checkWaveOrBattleEnd() {
    const anyAlly = cur.allies.some(function (u) { return u.alive; });
    if (!anyAlly) { finishBattle(false); return true; }
    const anyEnemy = cur.enemies.some(function (u) { return u.alive; });
    if (!anyEnemy) {
      if (cur.waveIdx + 1 < cur.encounter.waves.length) {
        // Recover slight HP between WAVEs for crisp grinding feel
        for (let i = 0; i < cur.allies.length; i++) {
          const a = cur.allies[i];
          if (a.alive) a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.10));
        }
        spawnWave(cur.waveIdx + 1);
      } else {
        finishBattle(true);
      }
      return true;
    }
    return false;
  }

  function step(rawDt) {
    if (!cur || !cur.running) return;
    const speedMult = G.State.get().settings.battleSpeed || 1;
    const dt = rawDt * speedMult;

    // Update VFX & Popups
    for (let i = cur.vfxList.length - 1; i >= 0; i--) {
      const v = cur.vfxList[i];
      v.t += dt;
      v.progress = Math.min(1, v.t / v.dur);
      if (v.t >= v.dur) cur.vfxList.splice(i, 1);
    }
    for (let i = cur.popups.length - 1; i >= 0; i--) {
      const p = cur.popups[i];
      p.t += dt;
      if (p.t >= p.maxT) cur.popups.splice(i, 1);
    }

    if (cur.phase === 'ended') {
      if (cur.autoRepeatActive) {
        cur.phaseTimer -= rawDt;
        if (cur.phaseTimer <= 0) {
          const nextReq = cur.encounter.req;
          const nextCount = cur.repeatCount + 1;
          start(nextReq, { onUpdate: onUpdateCb, onEnd: onEndCb, repeatCount: nextCount });
        }
      }
      return;
    }

    if (cur.phase === 'wave_scroll') {
      cur.phaseTimer -= dt;
      if (cur.phaseTimer <= 0) {
        cur.phase = 'atb';
        for (let i = 0; i < cur.allies.length; i++) {
          if (cur.allies[i].alive) cur.allies[i].anim = 'idle';
        }
        if (onUpdateCb) onUpdateCb(true);
      }
      return;
    }

    if (cur.phase === 'acting' && cur.action) {
      const act = cur.action;
      const actor = act.actor;
      act.t += dt;

      if (act.stage === 'step_in') {
        const p = Math.min(1, act.t / 0.16);
        actor.anim = actor.side === 'ally' || actor.useCharAtlas ? 'move' : 'idle';
        actor.x = actor.homeX + (act.stepX - actor.homeX) * p;
        if (p >= 1) {
          act.stage = 'strike';
          act.t = 0;
          actor.anim = act.isS3 ? 'skill3' : 'attack';
          actor.animFrame = 0;
          if (!act.vfxFired) {
            act.vfxFired = true;
            triggerSkillVfx(act);
          }
        }
      } else if (act.stage === 'strike') {
        const strikeDur = Math.max(0.38, 0.18 + act.totalHits * 0.11);
        actor.animFrame = Math.min(3, Math.floor((act.t / strikeDur) * 4));
        while (act.hitsDone < act.totalHits && act.t >= act.nextHitAt) {
          applyHitTick(act, act.hitsDone);
          act.hitsDone++;
          act.nextHitAt += 0.105;
        }
        if (act.t >= strikeDur && act.hitsDone >= act.totalHits) {
          act.stage = 'step_back';
          act.t = 0;
        }
      } else if (act.stage === 'step_back') {
        const p = Math.min(1, act.t / 0.14);
        actor.anim = actor.side === 'ally' || actor.useCharAtlas ? 'move' : 'idle';
        actor.x = act.stepX + (actor.homeX - act.stepX) * p;
        if (p >= 1) {
          actor.x = actor.homeX;
          actor.anim = 'idle';
          cur.action = null;
          cur.phase = 'atb';
          if (!checkWaveOrBattleEnd() && onUpdateCb) onUpdateCb(true);
        }
      }
      return;
    }

    // ATB Charge Phase — Strictly picks 1 ready unit at a time (ZERO simultaneous attacks!)
    if (cur.phase === 'atb') {
      const all = cur.allies.concat(cur.enemies);
      let ready = null;
      for (let i = 0; i < all.length; i++) {
        const u = all[i];
        if (!u.alive) continue;
        let rate = u.spd * 0.42;
        if (u.statuses.spd_up > 0) rate *= 1.25;
        if (u.statuses.freeze > 0) rate *= 0.65;
        if (u.broken > 0) rate *= 0.55;
        u.atb += rate * dt;
        if (u.atb >= 100 && (!ready || u.atb > ready.atb)) {
          ready = u;
        }
      }
      if (ready) {
        beginUnitTurn(ready);
      } else {
        cur.uiSyncTimer += rawDt;
        if (cur.uiSyncTimer >= 0.14) {
          cur.uiSyncTimer = 0;
          if (onUpdateCb) onUpdateCb(false);
        }
      }
    }
  }

  function predictTurnOrder(count) {
    if (!cur) return [];
    const list = cur.allies.concat(cur.enemies).filter(function (u) { return u.alive; });
    const sim = list.map(function (u) {
      let spd = u.spd;
      if (u.statuses.spd_up > 0) spd *= 1.25;
      if (u.statuses.freeze > 0) spd *= 0.65;
      if (u.broken > 0) spd *= 0.55;
      return { unit: u, atb: u.atb, spd: Math.max(20, spd) };
    });
    const out = [];
    if (cur.action && cur.action.actor && cur.action.actor.alive) {
      out.push(cur.action.actor);
    }
    while (out.length < (count || 6) && sim.length > 0) {
      let best = null;
      let minTime = 99999;
      for (let i = 0; i < sim.length; i++) {
        const rem = Math.max(0, 100 - sim[i].atb);
        const t = rem / (sim[i].spd * 0.42);
        if (t < minTime) { minTime = t; best = sim[i]; }
      }
      if (!best) break;
      for (let i = 0; i < sim.length; i++) sim[i].atb += sim[i].spd * 0.42 * minTime;
      best.atb = 0;
      out.push(best.unit);
    }
    return out;
  }

  function getView() {
    if (!cur) return null;
    const st = G.State.get();
    return {
      running: cur.running,
      encounter: cur.encounter,
      allies: cur.allies,
      enemies: cur.enemies,
      waveIdx: cur.waveIdx,
      waveTotal: cur.encounter.waves.length,
      phase: cur.phase,
      actingUid: cur.action ? cur.action.actor.uid : null,
      activeSkillBanner: cur.action ? {
        actorName: cur.action.actor.name,
        skillName: cur.action.skill.name,
        isS3: cur.action.isS3,
        side: cur.action.actor.side
      } : null,
      vfxList: cur.vfxList,
      popups: cur.popups,
      logs: cur.logs,
      autoRepeatActive: cur.autoRepeatActive,
      repeatCount: cur.repeatCount,
      vfxEnabled: st.settings.vfxOn,
      speedMult: st.settings.battleSpeed || 1,
      turnOrder: predictTurnOrder(5)
    };
  }

  G.Battle = {
    start,
    stopToMenu,
    setAutoRepeat,
    resyncUnitPositions,
    step,
    isRunning: function () { return !!(cur && cur.running); },
    getView
  };
})(window.G = window.G || {});
