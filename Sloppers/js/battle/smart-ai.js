window.Sloppers.define("battle/smart-ai", function (get) {
  "use strict";

  const C = get("data/constants");
  const stFx = get("battle/status-effects");
  const dmgCalc = get("battle/damage-calc");

  // 後から容易に調整できるデータ駆動のAI重み係数（敵味方共通）
  const WEIGHTS = {
    revivePriority: 260,
    criticalHealPriority: 190,
    moderateHealPriority: 95,
    overhealPenalty: -180,
    cleansePerAilment: 38,
    tauntNeeded: 110,
    tauntDuplicatePenalty: -120,
    buffNewWeight: 52,
    buffDuplicatePenalty: -65,
    killBonus: 72,
    overkillBigSkillPenalty: -85,
    breakTriggerBonus: 120,
    brokenTargetBigSkillBonus: 95,
    elementAdvBonus: 36,
    elementDisadvPenalty: -22,
    debuffedTargetBonus: 18,
    splashPerExtraTarget: 48,
    bossLastWaveHoldBonus: -45
  };

  function getSplashIndices(centerIdx, sideList) {
    const out = [];
    if (sideList[centerIdx] && sideList[centerIdx].alive) out.push(centerIdx);
    if (centerIdx - 1 >= 0 && sideList[centerIdx - 1] && sideList[centerIdx - 1].alive) out.push(centerIdx - 1);
    if (centerIdx + 1 < sideList.length && sideList[centerIdx + 1] && sideList[centerIdx + 1].alive) out.push(centerIdx + 1);
    return out;
  }

  function decideAction(actor, allies, enemies, battleCtx) {
    const aliveEnemies = [];
    const tauntEnemies = [];
    for (let i = 0; i < enemies.length; i++) {
      if (enemies[i].alive) {
        aliveEnemies.push(i);
        if (enemies[i].tauntTurns > 0) tauntEnemies.push(i);
      }
    }
    const aliveAllies = [];
    const deadAllies = [];
    for (let i = 0; i < allies.length; i++) {
      if (allies[i].alive) aliveAllies.push(i);
      else deadAllies.push(i);
    }

    const isSilenced = actor.ailments.silence > 0;
    const isFinalWave = !battleCtx || battleCtx.wave >= battleCtx.maxWaves;

    let bestDecision = { skillIdx: 0, targetIdx: aliveEnemies[0] || 0, score: -999999 };

    // 確殺見積もり用にスキル1の最大与ダメを先読み
    const s1 = actor.skills[0];

    for (let si = 0; si < actor.skills.length; si++) {
      if (si > 0 && isSilenced) continue;
      if ((actor.cts[si] || 0) > 0) continue;
      const sk = actor.skills[si];
      if (!sk) continue;

      // 回復・蘇生・味方支援スキル評価
      if (sk.dmgType === "heal" || sk.target === "self" || sk.target === "ally" || sk.target === "allies") {
        let score = 15 + si * 8;

        if (sk.revive && deadAllies.length > 0) {
          score += WEIGHTS.revivePriority;
        }

        if (sk.target === "ally") {
          let bestAllyIdx = aliveAllies[0] || 0;
          let bestAllyScore = -999;
          for (let a = 0; a < aliveAllies.length; a++) {
            const idx = aliveAllies[a];
            const al = allies[idx];
            const ratio = al.hp / Math.max(1, al.maxHp);
            let s = 0;
            if (ratio < 0.45) s += WEIGHTS.criticalHealPriority + (1 - ratio) * 80;
            else if (ratio < 0.72) s += WEIGHTS.moderateHealPriority;
            else s += WEIGHTS.overhealPenalty;
            if (sk.cleanse) s += stFx.countAilments(al) * WEIGHTS.cleansePerAilment;
            if (s > bestAllyScore) {
              bestAllyScore = s;
              bestAllyIdx = idx;
            }
          }
          score += bestAllyScore;
          if (score > bestDecision.score) {
            bestDecision = { skillIdx: si, targetIdx: bestAllyIdx, score: score };
          }
          continue;
        }

        if (sk.dmgType === "heal" && sk.target === "allies") {
          let lowCount = 0;
          let midCount = 0;
          let ailTotal = 0;
          for (let a = 0; a < aliveAllies.length; a++) {
            const al = allies[aliveAllies[a]];
            const r = al.hp / Math.max(1, al.maxHp);
            if (r < 0.5) lowCount++;
            else if (r < 0.78) midCount++;
            ailTotal += stFx.countAilments(al);
          }
          if (lowCount > 0) score += WEIGHTS.criticalHealPriority + lowCount * 42;
          else if (midCount >= 2) score += WEIGHTS.moderateHealPriority + midCount * 22;
          else if (!(sk.revive && deadAllies.length > 0)) score += WEIGHTS.overhealPenalty;
          if (sk.cleanse) score += ailTotal * WEIGHTS.cleansePerAilment;
        }

        if (sk.taunt) {
          if (actor.tauntTurns <= 0) score += WEIGHTS.tauntNeeded;
          else score += WEIGHTS.tauntDuplicatePenalty;
        }
        if (sk.shieldPct) {
          const needShield = allies.some(function (al) { return al.alive && al.shield <= 0; });
          score += needShield ? 62 : -25;
        }
        if (sk.buffs) {
          for (let bi = 0; bi < sk.buffs.length; bi++) {
            const b = sk.buffs[bi];
            let freshCnt = 0;
            const checkList = sk.target === "self" ? [actor] : aliveAllies.map(function (idx) { return allies[idx]; });
            for (let ci = 0; ci < checkList.length; ci++) {
              if (!checkList[ci].buffs[b.stat] || checkList[ci].buffs[b.stat].pct < b.pct) freshCnt++;
            }
            score += freshCnt > 0 ? WEIGHTS.buffNewWeight * (freshCnt / Math.max(1, checkList.length)) : WEIGHTS.buffDuplicatePenalty;
          }
        }

        if (score > bestDecision.score) {
          bestDecision = { skillIdx: si, targetIdx: actor.slotIdx, score: score };
        }
        continue;
      }

      // 攻撃スキル評価（挑発中ターゲットがある場合は優先対象を限定）
      const candTargets = (sk.target === "all" || tauntEnemies.length === 0) ? aliveEnemies : tauntEnemies;
      const evalTargets = sk.target === "all" ? [aliveEnemies[0] || 0] : candTargets;

      for (let ti = 0; ti < evalTargets.length; ti++) {
        const tIdx = evalTargets[ti];
        const hitIndices = sk.target === "all"
          ? aliveEnemies
          : (sk.target === "splash" ? getSplashIndices(tIdx, enemies) : [tIdx]);

        let score = 40 + si * 24;
        let expectedKills = 0;
        let s1CanKillAll = true;
        let triggersBreak = false;
        let hitsBroken = false;

        for (let hi = 0; hi < hitIndices.length; hi++) {
          const def = enemies[hitIndices[hi]];
          const est = dmgCalc.computeAttack(actor, def, sk, si, actor.skillLvs[si], { expectedOnly: true, guaranteedHit: true, noCrit: true });
          const estS1 = dmgCalc.computeAttack(actor, def, s1, 0, actor.skillLvs[0], { expectedOnly: true, guaranteedHit: true, noCrit: true });
          if (estS1.damage < def.hp) s1CanKillAll = false;
          if (est.damage >= def.hp) expectedKills++;

          if (def.hasBreak && !def.isBroken && est.breakDmg >= def.breakGauge) triggersBreak = true;
          if (def.isBroken) hitsBroken = true;

          const elM = C.elementMultiplier(actor.element, def.element);
          if (elM > 1) score += WEIGHTS.elementAdvBonus;
          else if (elM < 1) score += WEIGHTS.elementDisadvPenalty;
          if (def.debuffs.def || def.debuffs.res) score += WEIGHTS.debuffedTargetBonus;

          // 低HP仕留め優先（ただし大技無駄撃ちは別項で減点）
          const hpRate = def.hp / Math.max(1, def.maxHp);
          score += (1 - hpRate) * 26;
          if (def.isBoss) score += 16;
        }

        if (hitIndices.length > 1) {
          score += (hitIndices.length - 1) * WEIGHTS.splashPerExtraTarget;
        }
        if (expectedKills > 0) score += expectedKills * WEIGHTS.killBonus;
        // スキル1で確殺できる雑魚残りに対して大技温存
        if (si >= 1 && s1CanKillAll && hitIndices.length <= 1) {
          score += WEIGHTS.overkillBigSkillPenalty * (si === 2 ? 1.5 : 1.0);
        }
        // 最終WAVE直前（WAVE3等）で敵残り1体ならスキル3温存傾向
        if (!isFinalWave && si === 2 && aliveEnemies.length === 1 && enemies[aliveEnemies[0]].hp < enemies[aliveEnemies[0]].maxHp * 0.35) {
          score += WEIGHTS.bossLastWaveHoldBonus;
        }
        if (triggersBreak) score += WEIGHTS.breakTriggerBonus;
        if (hitsBroken && si === 2) score += WEIGHTS.brokenTargetBigSkillBonus;
        if (sk.ailment && !enemies[tIdx].ailments[sk.ailment.id]) score += 22;
        if (sk.debuffs) score += 18;

        if (score > bestDecision.score) {
          bestDecision = { skillIdx: si, targetIdx: tIdx, score: score };
        }
      }
    }

    return bestDecision;
  }

  return {
    WEIGHTS: WEIGHTS,
    getSplashIndices: getSplashIndices,
    decideAction: decideAction
  };
});
