window.Sloppers.define("battle/battle-engine", function (get) {
  "use strict";

  const C = get("data/constants");
  const roster = get("data/roster-index");
  const enemiesData = get("data/enemies");
  const growth = get("data/growth-tables");
  const wbData = get("data/stages-worldboss");
  const stFx = get("battle/status-effects");
  const dmgCalc = get("battle/damage-calc");
  const ai = get("battle/smart-ai");
  const rng = get("core/rng");

  function buildAllyUnit(saveState, charId, slotIdx, synBonus) {
    const def = roster.BY_ID[charId];
    const cs = saveState.chars[charId];
    const stats = growth.computeCharStats(saveState, charId);
    const sb = synBonus || {};
    const maxHp = Math.round(stats.hp * (1 + (sb.hpPct || 0) / 100));
    const unit = {
      uid: "a_" + slotIdx + "_" + charId,
      side: "ally",
      slotIdx: slotIdx,
      charId: charId,
      name: def.name,
      rarity: def.rarity,
      element: def.element,
      race: def.race,
      cls: def.cls,
      isBoss: false,
      hasBreak: false,
      breakMax: 0,
      breakGauge: 0,
      isBroken: false,
      breakStunTurns: 0,
      hp: maxHp,
      maxHp: maxHp,
      atk: Math.round(stats.atk * (1 + (sb.atkPct || 0) / 100)),
      def: Math.round(stats.def * (1 + (sb.defPct || 0) / 100)),
      int: Math.round(stats.int * (1 + (sb.intPct || 0) / 100)),
      res: Math.round(stats.res * (1 + (sb.resPct || 0) / 100)),
      spd: Math.round(stats.spd * (1 + (sb.spdPct || 0) / 100)),
      crit: Math.min(100, stats.crit + (sb.crit || 0)),
      cdmg: stats.cdmg + (sb.cdmg || 0),
      acc: stats.acc + (sb.acc || 0),
      eva: stats.eva + (sb.eva || 0),
      breakEff: stats.breakEff + (sb.breakEff || 0),
      skill3Dmg: stats.skill3Dmg,
      refineSkillBonus: stats.refineSkillBonus,
      cores: stats.cores || [],
      skills: def.skills,
      skillLvs: cs && cs.skills ? cs.skills.slice() : [1, 1, 1],
      cts: [0, 0, 0],
      atb: 0,
      alive: true,
      shield: 0,
      tauntTurns: 0,
      regenTurns: 0,
      dealtTotal: 0,
      healedTotal: 0,
      gutsLeft: dmgCalc.getCoreSum({ cores: stats.cores }, "guts"),
      buffs: Object.create(null),
      debuffs: Object.create(null),
      ailments: Object.create(null)
    };

    const startShield = dmgCalc.getCoreSum(unit, "startShield");
    if (startShield > 0) unit.shield = Math.round(unit.maxHp * startShield / 100);
    const startAtb = dmgCalc.getCoreSum(unit, "startAtb");
    if (startAtb > 0) unit.atb = Math.min(85, startAtb);

    return unit;
  }

  function buildEnemyUnit(enemyId, slotIdx, scale, options) {
    const opts = options || {};
    const def = enemiesData.BY_ID[enemyId];
    const sc = Math.max(0.25, scale || 1);
    const hpMult = opts.isWorldBoss ? 999999999999 : Math.round(def.base.hp * sc * (def.isBoss ? 1.55 : 1.0));
    return {
      uid: "e_" + slotIdx + "_" + enemyId + "_" + (opts.wave || 1),
      side: "enemy",
      slotIdx: slotIdx,
      enemyId: enemyId,
      name: def.name,
      rarity: def.isBoss ? "UR" : "SR",
      element: def.element,
      race: def.race,
      cls: def.isBoss ? "warrior" : "knight",
      isBoss: Boolean(def.isBoss),
      isWorldBoss: Boolean(opts.isWorldBoss),
      hasBreak: !opts.noBreak,
      breakMax: def.breakMax || 100,
      breakGauge: def.breakMax || 100,
      isBroken: false,
      breakStunTurns: 0,
      hp: hpMult,
      maxHp: hpMult,
      dotRefHp: opts.isWorldBoss ? Math.round(def.base.hp * sc * 2.2) : hpMult,
      atk: Math.round(def.base.atk * sc),
      def: Math.round(def.base.def * sc * 0.9),
      int: Math.round(def.base.int * sc),
      res: Math.round(def.base.res * sc * 0.9),
      spd: Math.round(def.base.spd * (1 + Math.min(0.45, Math.log10(Math.max(1, sc)) * 0.16))),
      crit: def.isBoss ? 14 : 8,
      cdmg: 150,
      acc: 100,
      eva: 8,
      breakEff: 0,
      skill3Dmg: 0,
      refineSkillBonus: 0,
      cores: [],
      skills: def.skills,
      skillLvs: [1, 1, 1],
      cts: [0, 1, 2],
      atb: rng.rangeFloat(0, 18),
      alive: true,
      shield: 0,
      tauntTurns: 0,
      regenTurns: 0,
      gutsLeft: 0,
      buffs: Object.create(null),
      debuffs: Object.create(null),
      ailments: Object.create(null)
    };
  }

  function buildArenaEnemyUnit(charId, slotIdx, enemyLv) {
    const def = roster.BY_ID[charId];
    const fakeState = {
      chars: {},
      classMastery: { knight: 0, warrior: 0, assassin: 0, archer: 0, mechanic: 0, wizard: 0, priest: 0 },
      equips: [],
      cores: []
    };
    const starEst = Math.min(7, 1 + Math.floor(enemyLv / 25));
    const awakeEst = Math.min(10, Math.floor(enemyLv / 18));
    fakeState.chars[charId] = {
      owned: true, lv: enemyLv, capTier: Math.min(5, Math.floor(enemyLv / 20)),
      transcend: Math.max(0, Math.floor((enemyLv - 100) / 5)),
      star: starEst, awake: awakeEst, skills: [Math.min(10, 1 + Math.floor(enemyLv / 15)), Math.min(10, 1 + Math.floor(enemyLv / 15)), Math.min(10, 1 + Math.floor(enemyLv / 15))],
      board: [], equipIds: {}
    };
    const u = buildAllyUnit(fakeState, charId, slotIdx, {});
    u.side = "enemy";
    u.uid = "ae_" + slotIdx + "_" + charId;
    // 闘技場はBREAKなし（Round 2 確定）
    u.hasBreak = false;
    u.breakMax = 0;
    u.breakGauge = 0;
    u.cts = [0, 1, 2];
    u.atb = rng.rangeFloat(0, 15);
    return u;
  }

  // 次8手先タイムライン算出（ATB/SPD・凍結・行動遅延をリアルタイム反映）
  function predictTimeline(allies, enemies, count) {
    const units = [];
    for (let i = 0; i < allies.length; i++) if (allies[i].alive) units.push(allies[i]);
    for (let i = 0; i < enemies.length; i++) if (enemies[i].alive) units.push(enemies[i]);
    if (units.length === 0) return [];

    const sim = units.map(function (u) {
      return {
        uid: u.uid,
        name: u.name,
        side: u.side,
        isBoss: Boolean(u.isBoss),
        slotIdx: u.slotIdx || 0,
        element: u.element,
        atb: u.atb,
        spd: Math.max(20, u.spd * stFx.getStatModifier(u, "spd"))
      };
    });

    const queue = [];
    const targetLen = count || 8;
    for (let step = 0; step < targetLen; step++) {
      let minT = Infinity;
      let pick = 0;
      for (let i = 0; i < sim.length; i++) {
        const rem = Math.max(0, 100 - sim[i].atb);
        const t = rem / sim[i].spd;
        if (t < minT) {
          minT = t;
          pick = i;
        }
      }
      for (let i = 0; i < sim.length; i++) {
        sim[i].atb += sim[i].spd * minT;
      }
      queue.push({
        uid: sim[pick].uid,
        name: sim[pick].name,
        side: sim[pick].side,
        isBoss: sim[pick].isBoss,
        slotIdx: sim[pick].slotIdx,
        element: sim[pick].element
      });
      sim[pick].atb = 0;
    }
    return queue;
  }

  function createBattle(config) {
    const saveState = config.saveState;
    const stage = config.stage;
    const diff = config.difficulty || { id: "normal", scale: 1.0, rewardMult: 1.0, dropCharRate: 0.004, equipTier: 0 };
    const partyIds = config.partyIds.filter(Boolean);
    const syn = roster.evaluateSynergies(partyIds);

    const allies = partyIds.map(function (cid, idx) {
      return buildAllyUnit(saveState, cid, idx, syn.bonus);
    });

    const isWB = stage.mode === "wb";
    const isArena = stage.mode === "arena";
    const maxWaves = isArena ? 1 : (stage.waves ? stage.waves.length : 1);

    const state = {
      mode: stage.mode,
      stage: stage,
      difficulty: diff,
      isWB: isWB,
      isArena: isArena,
      wave: 1,
      maxWaves: maxWaves,
      allies: allies,
      enemies: [],
      wbPhase: 1,
      wbBossActions: 0,
      wbScore: 0,
      elapsedSec: 0,
      finished: false,
      victory: false,
      actionCooldown: 0.22,
      seenEnemyIds: [],
      synergies: syn.active
    };

    function spawnWave(waveNo) {
      state.wave = waveNo;
      if (isArena) {
        state.enemies = stage.memberIds.map(function (cid, idx) {
          return buildArenaEnemyUnit(cid, idx, stage.enemyLv);
        });
      } else {
        const list = stage.waves[waveNo - 1] || [];
        const sc = (stage.baseScale || 1) * (diff.scale || 1);
        state.enemies = list.map(function (eid, idx) {
          if (state.seenEnemyIds.indexOf(eid) === -1) state.seenEnemyIds.push(eid);
          return buildEnemyUnit(eid, idx, sc, { isWorldBoss: isWB, noBreak: isArena, wave: waveNo });
        });
      }
      // WAVE跨ぎ：連戦継戦コア回復＆ATB微整理（CTは引き継ぎ！）
      if (waveNo > 1) {
        for (let i = 0; i < state.allies.length; i++) {
          const al = state.allies[i];
          if (!al.alive) continue;
          const wh = dmgCalc.getCoreSum(al, "waveHeal");
          if (wh > 0) al.hp = Math.min(al.maxHp, al.hp + Math.round(al.maxHp * wh / 100));
        }
      }
    }

    spawnWave(1);

    function applyDamage(target, amount, eventsOut) {
      if (!target.alive || amount <= 0) return 0;
      let rem = amount;
      if (target.shield > 0) {
        const absorbed = Math.min(target.shield, rem);
        target.shield -= absorbed;
        rem -= absorbed;
      }
      if (target.isWorldBoss) {
        state.wbScore += amount;
        return amount;
      }
      target.hp -= rem;
      if (target.hp <= 0) {
        if (target.gutsLeft > 0) {
          target.gutsLeft--;
          target.hp = 1;
          eventsOut.push({ type: "guts", target: target });
        } else {
          target.hp = 0;
          target.alive = false;
          target.atb = 0;
          eventsOut.push({ type: "ko", target: target });
        }
      }
      return amount;
    }

    function executeAction(actor, eventsOut) {
      const ownSide = actor.side === "ally" ? state.allies : state.enemies;
      const oppSide = actor.side === "ally" ? state.enemies : state.allies;

      // 行動開始時：毎行動再生コア・感電反動・スタン/BREAK不能チェック
      const turnRegen = dmgCalc.getCoreSum(actor, "turnRegen");
      if (turnRegen > 0 && actor.alive) {
        const h = Math.round(actor.maxHp * turnRegen / 100);
        actor.hp = Math.min(actor.maxHp, actor.hp + h);
        eventsOut.push({ type: "heal", target: actor, amount: h });
      }
      if (actor.ailments.shock > 0 && actor.alive) {
        const refHp = actor.dotRefHp || actor.maxHp;
        const sd = Math.max(1, Math.round(refHp * 0.04));
        applyDamage(actor, sd, eventsOut);
        eventsOut.push({ type: "dot", target: actor, amount: sd, label: "感電" });
        if (!actor.alive) return 0.28;
      }

      if (actor.isBroken || actor.ailments.stun > 0) {
        eventsOut.push({ type: "skip", actor: actor, label: actor.isBroken ? "BREAK行動不能" : "スタン" });
        const endEv = stFx.tickEndOfTurn(actor);
        for (let i = 0; i < endEv.length; i++) {
          if (endEv[i].type === "dot") applyDamage(actor, endEv[i].amount, eventsOut);
        }
        return 0.28;
      }

      const decision = ai.decideAction(actor, ownSide, oppSide, { wave: state.wave, maxWaves: state.maxWaves });
      const sk = actor.skills[decision.skillIdx] || actor.skills[0];
      const skLv = actor.skillLvs[decision.skillIdx] || 1;

      eventsOut.push({
        type: "skill",
        actor: actor,
        skill: sk,
        skillIdx: decision.skillIdx
      });

      // CT更新（行動毎に他スキルCT-1、使用スキルにCT設定）
      for (let i = 0; i < actor.cts.length; i++) {
        if (actor.cts[i] > 0) actor.cts[i]--;
      }
      if (sk.ct > 0) actor.cts[decision.skillIdx] = sk.ct;

      // 回復・支援系
      if (sk.dmgType === "heal" || sk.target === "self" || sk.target === "ally" || sk.target === "allies") {
        let targets = [];
        if (sk.target === "self") targets = [actor];
        else if (sk.target === "ally") targets = [ownSide[decision.targetIdx] || actor];
        else targets = ownSide.slice();

        for (let ti = 0; ti < targets.length; ti++) {
          const t = targets[ti];
          if (!t.alive) {
            if (sk.revive) {
              t.alive = true;
              t.hp = Math.max(1, Math.round(t.maxHp * sk.revive));
              t.atb = 20;
              eventsOut.push({ type: "revive", target: t, amount: t.hp });
            }
            continue;
          }
          if (sk.dmgType === "heal" && sk.mult > 0) {
            const hAmt = dmgCalc.computeHeal(actor, t, sk, skLv);
            t.hp = Math.min(t.maxHp, t.hp + hAmt);
            actor.healedTotal = (actor.healedTotal || 0) + hAmt;
            eventsOut.push({ type: "heal", target: t, amount: hAmt });
          }
          if (sk.shieldPct) {
            const sh = Math.round(t.maxHp * sk.shieldPct / 100);
            t.shield = Math.max(t.shield, sh);
            eventsOut.push({ type: "buff", target: t, label: "シールド" });
          }
          if (sk.cleanse) {
            const rem = stFx.cleanseAilments(t, sk.cleanse);
            if (rem > 0) eventsOut.push({ type: "buff", target: t, label: "異常解除" });
          }
          if (sk.regen) t.regenTurns = Math.max(t.regenTurns, sk.regen);
          if (sk.taunt && t === actor) actor.tauntTurns = Math.max(actor.tauntTurns, sk.taunt);
          if (sk.buffs) {
            for (let bi = 0; bi < sk.buffs.length; bi++) {
              const b = sk.buffs[bi];
              stFx.applyBuff(t, b.stat, Math.round(b.pct * (1 + (skLv - 1) * 0.03)), b.turns);
            }
            eventsOut.push({ type: "buff", target: t, label: "強化" });
          }
        }
      } else {
        // 攻撃系
        let hitIndices = [];
        if (sk.target === "all") {
          for (let i = 0; i < oppSide.length; i++) if (oppSide[i].alive) hitIndices.push(i);
        } else if (sk.target === "splash") {
          hitIndices = ai.getSplashIndices(decision.targetIdx, oppSide);
        } else {
          if (oppSide[decision.targetIdx] && oppSide[decision.targetIdx].alive) hitIndices = [decision.targetIdx];
          else {
            for (let i = 0; i < oppSide.length; i++) if (oppSide[i].alive) { hitIndices = [i]; break; }
          }
        }

        let totalDealt = 0;
        let gotKill = false;
        let gotCrit = false;

        for (let hi = 0; hi < hitIndices.length; hi++) {
          const def = oppSide[hitIndices[hi]];
          if (!def || !def.alive) continue;
          const res = dmgCalc.computeAttack(actor, def, sk, decision.skillIdx, skLv, {});
          if (res.missed) {
            eventsOut.push({ type: "miss", attacker: actor, target: def });
            continue;
          }
          if (res.crit) gotCrit = true;
          const wasAlive = def.alive;
          const dealt = applyDamage(def, res.damage, eventsOut);
          totalDealt += dealt;
          actor.dealtTotal = (actor.dealtTotal || 0) + dealt;

          eventsOut.push({
            type: "hit",
            attacker: actor,
            target: def,
            dmgType: sk.dmgType,
            damage: dealt,
            crit: res.crit,
            elMult: res.elMult
          });

          if (wasAlive && !def.alive) gotKill = true;

          // BREAK処理
          if (def.alive && def.hasBreak && !def.isBroken && res.breakDmg > 0) {
            def.breakGauge = Math.max(0, def.breakGauge - res.breakDmg);
            if (def.breakGauge <= 0) {
              def.isBroken = true;
              def.breakStunTurns = 1;
              def.atb = 0;
              // ボス大技CTを遅延中断
              if (def.isBoss && def.cts.length >= 3) def.cts[2] = Math.max(def.cts[2], 2);
              eventsOut.push({ type: "break", attacker: actor, target: def });
              // 砕破加速コア
              const bCt = dmgCalc.getCoreSum(actor, "breakCt");
              if (bCt > 0) {
                for (let ci = 1; ci < actor.cts.length; ci++) actor.cts[ci] = Math.max(0, actor.cts[ci] - bCt);
              }
            }
          }

          if (def.alive && sk.debuffs) {
            for (let di = 0; di < sk.debuffs.length; di++) {
              const d = sk.debuffs[di];
              stFx.applyDebuff(def, d.stat, Math.round(d.pct * (1 + (skLv - 1) * 0.03)), d.turns);
            }
            eventsOut.push({ type: "debuff", target: def });
          }
          if (def.alive && sk.ailment) {
            if (dmgCalc.tryApplyAilment(actor, def, sk.ailment)) {
              eventsOut.push({ type: "ailment", target: def, id: sk.ailment.id });
            }
          }

          // 反撃回路コア
          if (def.alive && actor.alive) {
            const ctr = dmgCalc.getCoreSum(def, "counter");
            if (ctr > 0 && rng.next() * 100 < ctr) {
              const cRes = dmgCalc.computeAttack(def, actor, def.skills[0], 0, def.skillLvs[0], {});
              if (!cRes.missed) {
                const cDmg = applyDamage(actor, Math.round(cRes.damage * 0.7), eventsOut);
                eventsOut.push({ type: "hit", attacker: def, target: actor, dmgType: def.skills[0].dmgType, damage: cDmg, crit: cRes.crit, elMult: cRes.elMult, counter: true });
              }
            }
          }
        }

        // 自己バフ付与付き攻撃スキル
        if (sk.buffs && actor.alive) {
          for (let bi = 0; bi < sk.buffs.length; bi++) {
            const b = sk.buffs[bi];
            stFx.applyBuff(actor, b.stat, b.pct, b.turns);
          }
        }

        // 吸血コア・撃破加速・会心駆動・出血反動
        if (totalDealt > 0 && actor.alive) {
          const ls = dmgCalc.getCoreSum(actor, "lifesteal");
          if (ls > 0) {
            const lh = Math.max(1, Math.round(totalDealt * ls / 100));
            actor.hp = Math.min(actor.maxHp, actor.hp + lh);
            eventsOut.push({ type: "heal", target: actor, amount: lh });
          }
          if (actor.ailments.bleed > 0) {
            const refHp = actor.dotRefHp || actor.maxHp;
            const bd = Math.max(1, Math.round(refHp * 0.05));
            applyDamage(actor, bd, eventsOut);
            eventsOut.push({ type: "dot", target: actor, amount: bd, label: "出血" });
          }
        }
        if (gotKill && actor.alive) {
          const ka = dmgCalc.getCoreSum(actor, "killAtb");
          if (ka > 0) actor.atb = Math.min(95, actor.atb + ka);
        }
        if (gotCrit && actor.alive) {
          const ca = dmgCalc.getCoreSum(actor, "critAtb");
          if (ca > 0) actor.atb = Math.min(95, actor.atb + ca);
        }
      }

      // ワールドボス：10行動ごとにフェーズ進行＆段階強化（ターン制限なし）
      if (state.isWB && actor.side === "enemy" && actor.isWorldBoss) {
        state.wbBossActions++;
        const newPhase = 1 + Math.floor(state.wbBossActions / 10);
        if (newPhase > state.wbPhase) {
          state.wbPhase = newPhase;
          actor.atk = Math.round(actor.atk * 1.24);
          actor.int = Math.round(actor.int * 1.24);
          actor.spd = Math.round(actor.spd * 1.07);
          actor.breakMax = Math.round(actor.breakMax * 1.15);
          eventsOut.push({ type: "wb_phase", phase: state.wbPhase });
        }
      }

      // 行動終了時DoT・ターン減少
      const endEv = stFx.tickEndOfTurn(actor);
      for (let i = 0; i < endEv.length; i++) {
        if (endEv[i].type === "dot") {
          applyDamage(actor, endEv[i].amount, eventsOut);
          eventsOut.push({ type: "dot", target: actor, amount: endEv[i].amount, label: endEv[i].label });
        } else if (endEv[i].type === "heal") {
          eventsOut.push({ type: "heal", target: actor, amount: endEv[i].amount });
        }
      }

      // キビキビ強弱リズム（S1:0.34s / S2:0.44s / S3:0.58s / BREAK余韻:0.62s）
      const baseCd = decision.skillIdx === 2 ? 0.58 : (decision.skillIdx === 1 ? 0.44 : 0.34);
      const broke = eventsOut.some(function (ev) { return ev.type === "break"; });
      return broke ? Math.max(baseCd, 0.62) : baseCd;
    }

    function step(dt) {
      const events = [];
      if (state.finished) return events;
      state.elapsedSec += dt;

      if (state.actionCooldown > 0) {
        state.actionCooldown -= dt;
        return events;
      }

      // 勝敗・WAVE進行判定
      const alliesAlive = state.allies.some(function (u) { return u.alive; });
      const enemiesAlive = state.enemies.some(function (u) { return u.alive; });

      if (!alliesAlive) {
        state.finished = true;
        state.victory = state.isWB; // WBは全滅時に現在スコア確定で報酬獲得
        events.push({ type: "finish", victory: state.victory, wbScore: state.wbScore });
        return events;
      }

      if (!enemiesAlive && !state.isWB) {
        if (state.wave < state.maxWaves) {
          spawnWave(state.wave + 1);
          state.actionCooldown = 0.25;
          events.push({ type: "wave", wave: state.wave, maxWaves: state.maxWaves });
          return events;
        }
        state.finished = true;
        state.victory = true;
        events.push({ type: "finish", victory: true });
        return events;
      }

      // リアルタイムATBゲージ高速充填（空白待ちを最大0.20秒へ圧縮しつつ60fps滑らか動作）
      const allUnits = state.allies.concat(state.enemies);
      let minTimeToReady = Infinity;
      for (let i = 0; i < allUnits.length; i++) {
        const u = allUnits[i];
        if (!u.alive) continue;
        const effSpd = Math.max(20, u.spd * stFx.getStatModifier(u, "spd"));
        const rem = Math.max(0, 100 - u.atb);
        const tNeed = rem / effSpd;
        if (tNeed < minTimeToReady) minTimeToReady = tNeed;
      }
      // 次の行動者が0.18秒以内で到達するよう進行倍率を動的圧縮（ぬるぬる維持＆無音空白ゼロ）
      const dynRate = minTimeToReady > 0.18 ? (minTimeToReady / 0.18) : 1.35;
      const fillRate = Math.max(1.35, Math.min(8.5, dynRate));

      let readyUnit = null;
      let bestOverflow = -1;
      for (let i = 0; i < allUnits.length; i++) {
        const u = allUnits[i];
        if (!u.alive) continue;
        const effSpd = Math.max(20, u.spd * stFx.getStatModifier(u, "spd"));
        u.atb += effSpd * fillRate * dt;
        if (u.atb >= 100 && u.atb > bestOverflow) {
          bestOverflow = u.atb;
          readyUnit = u;
        }
      }

      if (readyUnit) {
        readyUnit.atb = 0;
        state.actionCooldown = executeAction(readyUnit, events);
      }

      return events;
    }

    function getSummary() {
      let hpSum = 0;
      let maxHpSum = 0;
      let aliveCnt = 0;
      for (let i = 0; i < state.allies.length; i++) {
        hpSum += state.allies[i].hp;
        maxHpSum += state.allies[i].maxHp;
        if (state.allies[i].alive) aliveCnt++;
      }
      return {
        victory: state.victory,
        elapsedSec: state.elapsedSec,
        avgHpRatio: maxHpSum > 0 ? hpSum / maxHpSum : 0,
        aliveCnt: aliveCnt,
        totalAllies: state.allies.length,
        wbScore: state.wbScore,
        wbPhase: state.wbPhase,
        wbGrade: state.isWB ? wbData.evaluateGrade(state.wbScore) : null,
        seenEnemyIds: state.seenEnemyIds.slice(),
        contributions: state.allies.map(function (a) {
          return { name: a.name, element: a.element, rarity: a.rarity, dealt: a.dealtTotal || 0, healed: a.healedTotal || 0 };
        })
      };
    }

    return {
      state: state,
      step: step,
      predictTimeline: function () { return predictTimeline(state.allies, state.enemies, 8); },
      retreatFinish: function () {
        state.finished = true;
        state.victory = state.isWB && state.wbScore > 0;
        return getSummary();
      },
      getSummary: getSummary
    };
  }

  return {
    createBattle: createBattle
  };
});
