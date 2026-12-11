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
      dispHp: cfg.maxHp,
      delayHp: cfg.maxHp,
      atk: cfg.atk,
      mag: cfg.mag,
      def: cfg.def,
      mdef: cfg.mdef,
      spd: cfg.spd,
      bp: Math.min(C.MAX_BP, 1 + (passives.startBp || 0)),
      atb: side === 'ally' ? (28 + idx * 5) : (12 + idx * 6),
      readySeq: 0,
      turnCount: 0,
      breakMax: cfg.breakMax || 0,
      breakVal: cfg.breakMax || 0,
      dispBreak: cfg.breakMax || 0,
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

  function summarizeTargets(list, allLabel) {
    if (!list || list.length === 0) return '';
    if (list.length === 1) return list[0].name;
    if (allLabel && list.length >= 4) return allLabel;
    return list[0].name + '他' + (list.length - 1) + '体';
  }

  function setActionBanner(info) {
    if (!cur) return;
    cur.banner = info;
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
    setActionBanner({
      actorName: 'WAVE ' + (waveIdx + 1) + '/' + cur.encounter.waves.length,
      actorElem: null,
      skillName: waveDef.length === 1 && waveDef[0].isBoss ? '強敵出現：' + waveDef[0].name : '敵群と遭遇！',
      detail: summarizeTargets(cur.enemies, '敵全体') + ' が立ちはだかる',
      isS3: false,
      side: 'system'
    });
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

  // style: 'dmg' | 'crit' | 'weak' | 'heal' | 'brk' | 'status'
  function spawnPopup(x, y, text, style, subTag) {
    if (!cur) return;
    cur.popups.push({
      x: x,
      y: y,
      text: String(text),
      style: style || 'dmg',
      subTag: subTag || '',
      t: 0,
      maxT: style === 'brk' ? 1.05 : 0.90
    });
  }

  function spawnVfx(key, x, y, dur, extra) {
    if (!cur || !G.State.get().settings.vfxOn) return;
    cur.vfxList.push({
      key: key,
      x: x,
      y: y,
      t: 0,
      dur: dur || 0.44,
      progress: 0,
      isS3: !!(extra && extra.isS3),
      elem: (extra && extra.elem) || 'neutral',
      scope: (extra && extra.scope) || 'single'
    });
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
      readySeqCounter: 0,
      vfxList: [],
      popups: [],
      banner: null,
      autoRepeatActive: !!st.sortiePrefs.autoRepeat,
      repeatCount: (hooks && hooks.repeatCount) || 1,
      result: null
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
      spawnPopup(actor.x, actor.y - 40, '+' + h, 'heal');
    }
    if (st.poison > 0) {
      const d = Math.max(15, Math.round(actor.maxHp * 0.07));
      actor.hp = Math.max(1, actor.hp - d);
      spawnPopup(actor.x, actor.y - 44, '-' + d, 'status', '毒');
    }
    if (st.burn > 0) {
      const d = Math.max(15, Math.round(actor.maxHp * 0.06));
      actor.hp = Math.max(1, actor.hp - d);
      spawnPopup(actor.x, actor.y - 44, '-' + d, 'weak', '火傷');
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

  function buildOutcomeDetail(act) {
    const parts = [];
    if (act.totalDmgDealt > 0) {
      const foeLabel = summarizeTargets(act.foes, act.actor.side === 'ally' ? '敵全体' : '味方全体');
      let seg = foeLabel + 'へ ' + act.totalDmgDealt + ' ダメージ';
      if (act.hadCrit) seg += ' [会心]';
      if (act.hadWeak) seg += ' [弱点]';
      parts.push(seg);
    }
    if (act.totalHealed > 0) {
      const frLabel = summarizeTargets(act.healTargets, act.actor.side === 'ally' ? '味方全体' : '敵全体');
      parts.push(frLabel + 'を +' + act.totalHealed + ' 回復');
    }
    if (act.brokenNames.length > 0) parts.push(act.brokenNames[0] + ' BREAK!');
    if (act.defeatedNames.length > 0) {
      parts.push(act.defeatedNames.length === 1 ? act.defeatedNames[0] + ' 撃破!' : act.defeatedNames.length + '体 撃破!');
    }
    if (act.effectsApplied.length > 0) parts.push(act.effectsApplied.slice(0, 2).join('・'));
    return parts.join(' ／ ');
  }

  function beginUnitTurn(actor) {
    actor.atb = 0;
    actor.readySeq = 0;
    actor.turnCount++;
    const regenBp = (actor.passives && actor.passives.bpRegen && actor.turnCount % 3 === 0) ? actor.passives.bpRegen : 0;
    actor.bp = Math.min(C.MAX_BP, actor.bp + 1 + regenBp);
    tickStartOfTurnStatuses(actor);

    if (actor.statuses.stun > 0) {
      actor.statuses.stun--;
      spawnPopup(actor.x, actor.y - 44, '気絶', 'status');
      setActionBanner({
        actorName: actor.name,
        actorElem: actor.element,
        skillName: '行動不能',
        detail: '気絶のためこの行動はスキップされた',
        isS3: false,
        side: actor.side
      });
      if (onUpdateCb) onUpdateCb(true);
      return;
    }

    const myTeam = actor.side === 'ally' ? cur.allies : cur.enemies;
    const oppTeam = actor.side === 'ally' ? cur.enemies : cur.allies;
    const plan = G.BattleAI.chooseAction(actor, myTeam, oppTeam, cur.encounter.wbRule);
    if (!plan) return;

    actor.bp = Math.max(0, actor.bp - plan.skill.bp);
    const isS3 = !!plan.skill.vfx;
    const stepX = actor.side === 'ally' ? Math.max(172, actor.homeX - 42) : Math.min(204, actor.homeX + 38);

    cur.phase = 'acting';
    cur.action = {
      actor: actor,
      skill: plan.skill,
      foes: plan.foes,
      friends: plan.friends,
      healTargets: [],
      isS3: isS3,
      stage: 'step_in',
      t: 0,
      hitsDone: 0,
      totalHits: Math.max(1, plan.skill.hits || 1),
      nextHitAt: 0.08,
      vfxFired: false,
      stepX: stepX,
      hitDamages: Object.create(null),
      totalDmgDealt: 0,
      totalHealed: 0,
      hadCrit: false,
      hadWeak: false,
      brokenNames: [],
      defeatedNames: [],
      effectsApplied: []
    };

    for (let i = 0; i < plan.foes.length; i++) {
      const f = plan.foes[i];
      if (!f.alive || plan.skill.power <= 0) continue;
      cur.action.hitDamages[f.uid] = G.Calc.computeDamage(actor, f, plan.skill, cur.encounter.wbRule);
    }

    const targetPreview = plan.foes.length > 0
      ? summarizeTargets(plan.foes, actor.side === 'ally' ? '敵全体' : '味方全体') + 'へ攻撃！'
      : summarizeTargets(plan.friends, actor.side === 'ally' ? '味方全体' : '敵全体') + 'を支援！';

    setActionBanner({
      actorName: actor.name,
      actorElem: actor.element,
      skillName: plan.skill.name,
      detail: targetPreview,
      isS3: isS3,
      side: actor.side
    });
    if (onUpdateCb) onUpdateCb(true);
  }

  function triggerSkillVfx(act) {
    const sk = act.skill;
    const actor = act.actor;
    const foeCenter = G.Renderer.getFieldCenter(actor.side === 'ally' ? 'enemy' : 'ally');
    const allyCenter = G.Renderer.getFieldCenter(actor.side === 'ally' ? 'ally' : 'enemy');

    if (sk.vfx) {
      G.Audio.playSe('skill3');
      const meta = (G.ATLAS_META.s3_chars.effects[sk.vfx] || G.ATLAS_META.s3_bosses.effects[sk.vfx]);
      const isAllScope = meta && meta.scope === 'all';
      const elem = sk.elem || actor.element || 'neutral';
      if (isAllScope) {
        const c = (sk.target === 'all_ally') ? allyCenter : foeCenter;
        spawnVfx(sk.vfx, c.x, c.y, 0.94, { isS3: true, elem: elem, scope: 'all' });
        if (sk.target === 'all_ally_and_enemy') {
          spawnVfx('vfx_all_buff', allyCenter.x, allyCenter.y, 0.68, { isS3: false, elem: elem, scope: 'all' });
        }
      } else {
        const list = act.foes.length > 0 ? act.foes : act.friends;
        for (let i = 0; i < list.length; i++) {
          spawnVfx(sk.vfx, list[i].x, list[i].y - 24, 0.86, { isS3: true, elem: elem, scope: 'single' });
        }
      }
      return;
    }

    if (sk.power > 0) {
      G.Audio.playSe(sk.dmgType === 'magic' ? 'magic' : 'slash');
      const vKey = 'vfx_atk_' + (sk.elem || actor.element || 'neutral');
      if (sk.target === 'all' || sk.target === 'all_ally_and_enemy') {
        if (sk.debuff) spawnVfx('vfx_all_debuff', foeCenter.x, foeCenter.y, 0.46);
        for (let i = 0; i < act.foes.length; i++) {
          spawnVfx(vKey, act.foes[i].x, act.foes[i].y - 22, 0.42);
        }
      } else {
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

    if (sk.power > 0) {
      for (let i = 0; i < act.foes.length; i++) {
        const f = act.foes[i];
        if (!f.alive) continue;
        const dmgInfo = act.hitDamages[f.uid];
        if (!dmgInfo) continue;

        const sliceDmg = Math.max(4, Math.round(dmgInfo.total / act.totalHits));
        f.hp = Math.max(0, f.hp - sliceDmg);
        act.totalDmgDealt += sliceDmg;
        if (dmgInfo.isCrit) act.hadCrit = true;
        if (dmgInfo.elMult > 1.1) act.hadWeak = true;

        const sparkKey = sk.dmgType === 'magic' ? 'vfx_hit_magic' : 'vfx_hit_slash';
        const jx = (hitIndex % 2 === 0 ? -14 : 14) + (i * 3);
        const jy = -26 - hitIndex * 6;
        if (hitIndex > 0) {
          G.Audio.playSe(sk.dmgType === 'magic' ? 'magic' : 'slash');
          spawnVfx(sparkKey, f.x + jx, f.y + jy, 0.24);
        }

        const pStyle = dmgInfo.isCrit ? 'crit' : (dmgInfo.elMult > 1.1 ? 'weak' : 'dmg');
        const subTag = dmgInfo.isCrit ? 'CRIT!' : (dmgInfo.elMult > 1.1 ? 'WEAK' : '');
        spawnPopup(f.x + jx, f.y - 42 - hitIndex * 16, String(sliceDmg), pStyle, subTag);

        if (f.side === 'enemy' && f.breakMax > 0 && f.broken === 0) {
          let brk = (sk.breakPow || 16) / act.totalHits;
          if (dmgInfo.elMult > 1.1) brk *= 1.45;
          if (actor.passives && actor.passives.breakUp) brk *= (1 + actor.passives.breakUp);
          f.breakVal = Math.max(0, f.breakVal - brk);
          if (f.breakVal <= 0) {
            f.broken = 2;
            f.atb = Math.max(0, f.atb - 45);
            f.readySeq = 0;
            G.Audio.playSe('break');
            spawnPopup(f.x, f.y - 58, 'BREAK!', 'brk');
            act.brokenNames.push(f.name);
          }
        }

        if (isLastHit && f.hp > 0) {
          if (sk.debuff) {
            f.statuses[sk.debuff] = 3;
            spawnVfx('vfx_debuff', f.x, f.y - 20, 0.36);
            const dName = C.STATUS_DEFS[sk.debuff] ? C.STATUS_DEFS[sk.debuff].name : '';
            if (dName && act.effectsApplied.indexOf(dName) < 0) act.effectsApplied.push(dName);
          }
          if (sk.ailment && Math.random() < (f.isBoss ? 0.32 : 0.60)) {
            f.statuses[sk.ailment] = sk.ailment === 'stun' ? 1 : 3;
            const aName = C.STATUS_DEFS[sk.ailment] ? C.STATUS_DEFS[sk.ailment].name : '';
            if (aName) {
              spawnPopup(f.x, f.y - 54, aName, 'status');
              if (act.effectsApplied.indexOf(aName) < 0) act.effectsApplied.push(aName);
            }
          }
        }

        if (f.hp <= 0) {
          f.alive = false;
          f.atb = 0;
          f.readySeq = 0;
          act.defeatedNames.push(f.name);
        }
      }

      if (isLastHit && act.totalHits >= 2 && act.foes.length > 0) {
        const lead = act.foes[0];
        spawnPopup(lead.x, lead.y - 62, act.totalHits + 'xHIT!', 'brk');
      }
    }

    if (isLastHit) {
      if (sk.heal > 0) {
        let targets = act.friends;
        if (targets.length === 0) {
          const team = actor.side === 'ally' ? cur.allies : cur.enemies;
          const alive = team.filter(function (u) { return u.alive; }).sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
          targets = alive.slice(0, 1);
        }
        act.healTargets = targets;
        for (let i = 0; i < targets.length; i++) {
          const fr = targets[i];
          if (!fr.alive) continue;
          const amt = G.Calc.computeHeal(actor, fr, sk);
          fr.hp = Math.min(fr.maxHp, fr.hp + amt);
          act.totalHealed += amt;
          spawnPopup(fr.x, fr.y - 38, '+' + amt, 'heal');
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
        const bName = C.STATUS_DEFS[sk.buff] ? C.STATUS_DEFS[sk.buff].name : '';
        if (bName && act.effectsApplied.indexOf(bName) < 0) act.effectsApplied.push(bName);
      }
    }

    // Real-time rich upper-half action summary update!
    const detail = buildOutcomeDetail(act);
    if (detail) {
      setActionBanner({
        actorName: actor.name,
        actorElem: actor.element,
        skillName: sk.name,
        detail: detail,
        isS3: act.isS3,
        side: actor.side
      });
    }
    if (onUpdateCb) onUpdateCb(true);
  }

  function finishBattle(victory) {
    cur.phase = 'ended';
    if (victory) {
      G.Audio.playSe('victory');
      cur.result = G.Content.grantVictoryRewards(cur.encounter, cur.partyIds);
      setActionBanner({
        actorName: '勝利！',
        actorElem: null,
        skillName: cur.encounter.title,
        detail: cur.autoRepeatActive ? '自動周回：次の戦闘へ進みます…' : '報酬を獲得した！',
        isS3: false,
        side: 'system'
      });
      if (cur.autoRepeatActive) {
        cur.phaseTimer = 1.05;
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
      setActionBanner({
        actorName: '敗北…',
        actorElem: null,
        skillName: cur.encounter.title,
        detail: '編成・装備を見直して再挑戦しよう',
        isS3: false,
        side: 'enemy'
      });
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

  // Smoothly charge ATB for all living non-acting units (keeps gauges flowing EVEN during attacks!)
  function advanceAtbGauges(dt, excludeActor) {
    const all = cur.allies.concat(cur.enemies);
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (!u.alive || u === excludeActor) continue;
      if (u.atb >= 100) {
        if (!u.readySeq) u.readySeq = ++cur.readySeqCounter;
        continue;
      }
      let rate = u.spd * 0.42;
      if (u.statuses.spd_up > 0) rate *= 1.25;
      if (u.statuses.freeze > 0) rate *= 0.65;
      if (u.broken > 0) rate *= 0.55;
      u.atb = Math.min(100, u.atb + rate * dt);
      if (u.atb >= 100 && !u.readySeq) {
        u.readySeq = ++cur.readySeqCounter;
      }
    }
  }

  // Strictly pick ONE unit at a time (ZERO simultaneous attacks!) in fair ready queue order
  function pickNextReadyUnit() {
    const all = cur.allies.concat(cur.enemies);
    let best = null;
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      if (!u.alive || u.atb < 100) continue;
      if (!best) {
        best = u;
      } else if (u.readySeq && best.readySeq && u.readySeq !== best.readySeq) {
        if (u.readySeq < best.readySeq) best = u;
      } else if (u.spd > best.spd) {
        best = u;
      }
    }
    return best;
  }

  // Silky-smooth visual interpolation for HP, Delay-HP, and BREAK gauges every frame
  function smoothUnitDisplays(rawDt) {
    const all = cur.allies.concat(cur.enemies);
    const kFast = Math.min(1, rawDt * 18);
    const kDelay = Math.min(1, rawDt * 4.5);
    for (let i = 0; i < all.length; i++) {
      const u = all[i];
      u.dispHp += (u.hp - u.dispHp) * kFast;
      if (Math.abs(u.hp - u.dispHp) < 0.5) u.dispHp = u.hp;
      if (u.delayHp < u.hp) {
        u.delayHp = u.hp;
      } else {
        u.delayHp += (u.hp - u.delayHp) * kDelay;
        if (Math.abs(u.hp - u.delayHp) < 0.5) u.delayHp = u.hp;
      }
      u.dispBreak += (u.breakVal - u.dispBreak) * kFast;
      if (Math.abs(u.breakVal - u.dispBreak) < 0.3) u.dispBreak = u.breakVal;
    }
  }

  function getAnimFrameCount(unit, animName) {
    if (!G.ATLAS_META) return 4;
    if (unit.side === 'ally' || unit.useCharAtlas) {
      const sp = G.ATLAS_META.chars && G.ATLAS_META.chars.sprites[unit.sprite];
      const arr = sp && sp.anims && (sp.anims[animName] || sp.anims.idle);
      return arr ? arr.length : 4;
    }
    const sp = G.ATLAS_META.enemies && G.ATLAS_META.enemies.sprites[unit.sprite];
    const key = animName === 'skill3' ? 'attack' : animName;
    const arr = sp && sp.anims && (sp.anims[key] || sp.anims.idle);
    return arr ? arr.length : 4;
  }

  function step(rawDt) {
    if (!cur || !cur.running) return;
    // Battle speed multiplier removed: always crisp 1x pace
    const dt = rawDt;

    smoothUnitDisplays(rawDt);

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

      // Keep ATB charging continuously for all waiting units during attack animations!
      advanceAtbGauges(dt, actor);

      if (act.stage === 'step_in') {
        const p = Math.min(1, act.t / 0.16);
        actor.anim = actor.side === 'ally' || actor.useCharAtlas ? 'move' : 'idle';
        actor.x = actor.homeX + (act.stepX - actor.homeX) * p;
        if (p >= 1) {
          act.t = 0;
          actor.animFrame = 0;
          if (act.isS3 && G.State.get().settings.vfxOn) {
            act.stage = 's3_charge';
            actor.anim = 'skill3';
            G.Audio.playSe('summon_step');
          } else {
            act.stage = 'strike';
            actor.anim = act.isS3 ? 'skill3' : 'attack';
            if (!act.vfxFired) {
              act.vfxFired = true;
              triggerSkillVfx(act);
            }
          }
        }
      } else if (act.stage === 's3_charge') {
        const chargeDur = 0.46;
        const fc = getAnimFrameCount(actor, 'skill3');
        actor.animFrame = Math.min(fc - 1, Math.floor((act.t / chargeDur) * Math.min(2, fc)));
        if (act.t >= chargeDur) {
          act.stage = 'strike';
          act.t = 0;
          actor.anim = 'skill3';
          actor.animFrame = 0;
          if (!act.vfxFired) {
            act.vfxFired = true;
            triggerSkillVfx(act);
          }
        }
      } else if (act.stage === 'strike') {
        const strikeDur = act.isS3
          ? Math.max(0.78, 0.36 + act.totalHits * 0.115)
          : Math.max(0.38, 0.18 + act.totalHits * 0.11);
        const fc = getAnimFrameCount(actor, actor.anim);
        actor.animFrame = Math.min(fc - 1, Math.floor((act.t / strikeDur) * fc));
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
          if (!checkWaveOrBattleEnd()) {
            const nextUnit = pickNextReadyUnit();
            if (nextUnit) {
              beginUnitTurn(nextUnit);
            } else if (onUpdateCb) {
              onUpdateCb(true);
            }
          }
        }
      }
      return;
    }

    if (cur.phase === 'atb') {
      advanceAtbGauges(dt, null);
      const ready = pickNextReadyUnit();
      if (ready) {
        beginUnitTurn(ready);
      }
    }
  }

  function predictTurnOrder(count) {
    if (!cur) return [];
    const list = cur.allies.concat(cur.enemies).filter(function (u) { return u.alive; });
    const acting = cur.action && cur.action.actor && cur.action.actor.alive ? cur.action.actor : null;
    const sim = list.map(function (u) {
      let spd = u.spd;
      if (u.statuses.spd_up > 0) spd *= 1.25;
      if (u.statuses.freeze > 0) spd *= 0.65;
      if (u.broken > 0) spd *= 0.55;
      return {
        unit: u,
        atb: u === acting ? 0 : u.atb,
        readySeq: u === acting ? 0 : (u.readySeq || 0),
        spd: Math.max(20, spd)
      };
    });
    const out = [];
    if (acting) out.push(acting);

    const maxOut = count || 8;
    while (out.length < maxOut && sim.length > 0) {
      // First drain any already-full units in exact readySeq order
      let readyPick = null;
      for (let i = 0; i < sim.length; i++) {
        if (sim[i].atb >= 100) {
          if (!readyPick || (sim[i].readySeq && readyPick.readySeq && sim[i].readySeq < readyPick.readySeq) || (!readyPick.readySeq && sim[i].spd > readyPick.spd)) {
            readyPick = sim[i];
          }
        }
      }
      if (readyPick) {
        readyPick.atb = 0;
        readyPick.readySeq = 0;
        out.push(readyPick.unit);
        continue;
      }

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
      best.readySeq = 0;
      out.push(best.unit);
    }
    return out;
  }

  function getView() {
    if (!cur) return null;
    const st = G.State.get();
    const act = cur.action;
    let s3Showcase = null;
    if (act && act.isS3 && (act.stage === 's3_charge' || act.stage === 'strike')) {
      const dur = act.stage === 's3_charge' ? 0.46 : Math.max(0.78, 0.36 + act.totalHits * 0.115);
      s3Showcase = {
        stage: act.stage,
        progress: Math.max(0, Math.min(1, act.t / dur)),
        actor: act.actor,
        skillName: act.skill.name,
        elem: act.skill.elem || act.actor.element || 'neutral',
        side: act.actor.side
      };
    }
    return {
      running: cur.running,
      encounter: cur.encounter,
      allies: cur.allies,
      enemies: cur.enemies,
      waveIdx: cur.waveIdx,
      waveTotal: cur.encounter.waves.length,
      phase: cur.phase,
      actingUid: act ? act.actor.uid : null,
      activeSkillBanner: cur.banner,
      vfxList: cur.vfxList,
      popups: cur.popups,
      s3Showcase: s3Showcase,
      autoRepeatActive: cur.autoRepeatActive,
      repeatCount: cur.repeatCount,
      vfxEnabled: st.settings.vfxOn,
      speedMult: 1,
      turnOrder: predictTurnOrder(9)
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
