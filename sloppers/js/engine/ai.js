'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Smart Full-Auto Tactical AI for BOTH Allies and Enemies/Bosses!
  // Zero manual AI configuration needed (AI行動設定禁止) — intelligent right out of the box.
  function chooseAction(actor, allies, enemies) {
    const liveAllies = allies.filter((u) => u.hp > 0);
    const liveEnemies = enemies.filter((u) => u.hp > 0);
    if (!liveEnemies.length) return null;

    const sealed = (actor.statuses.seal || 0) > 0;
    const readySkills = [];
    for (let i = 0; i < actor.skills.length; i++) {
      if (i > 0 && sealed) continue;
      if ((actor.cts[i] || 0) <= 0) readySkills.push({ idx: i, sk: actor.skills[i] });
    }
    if (!readySkills.length) readySkills.push({ idx: 0, sk: actor.skills[0] });

    // Analyze team health & ailments
    const hurtAllies = liveAllies.filter((a) => a.hp / a.maxHp < 0.68).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    const criticalAllies = liveAllies.filter((a) => a.hp / a.maxHp < 0.45);
    const ailedAllies = liveAllies.filter((a) => Object.keys(a.statuses).length > 0);

    // 1. Emergency / Smart Healing & Cleansing Priority
    const healSkills = readySkills.filter((x) => x.sk.dmgType === '回復');
    if (healSkills.length && (hurtAllies.length > 0 || ailedAllies.length >= 2)) {
      // Pick strongest needed heal (prefer AoE heal when 2+ allies hurt or critical)
      healSkills.sort((a, b) => {
        const aScore = (a.sk.scope === '味方全体' && hurtAllies.length >= 2 ? 35 : 0) + (a.sk.cleanse && ailedAllies.length ? 20 : 0) + a.sk.healRatio * 40 + a.idx * 5;
        const bScore = (b.sk.scope === '味方全体' && hurtAllies.length >= 2 ? 35 : 0) + (b.sk.cleanse && ailedAllies.length ? 20 : 0) + b.sk.healRatio * 40 + b.idx * 5;
        return bScore - aScore;
      });
      const chosen = healSkills[0];
      const targets = chosen.sk.scope === '味方全体'
        ? liveAllies
        : [hurtAllies[0] || ailedAllies[0] || liveAllies[0]];
      return { skillIdx: chosen.idx, skill: chosen.sk, targets };
    }

    // 2. Smart Support / Buff / Shield Refresh Priority
    const supSkills = readySkills.filter((x) => x.sk.dmgType === '支援');
    if (supSkills.length) {
      for (let i = 0; i < supSkills.length; i++) {
        const s = supSkills[i];
        const buffId = s.sk.buff;
        const needBuff = buffId && liveAllies.filter((a) => !(a.buffs[buffId] > 0)).length >= Math.ceil(liveAllies.length * 0.5);
        const needShield = s.sk.shieldRatio > 0 && liveAllies.filter((a) => a.shield <= 0).length >= Math.ceil(liveAllies.length * 0.5);
        if (needBuff || needShield || (s.sk.atbGain > 0 && criticalAllies.length === 0)) {
          return { skillIdx: s.idx, skill: s.sk, targets: liveAllies };
        }
      }
    }

    // 3. Tactical Offensive Skill Selection (Skill 3 > Skill 2 > Skill 1 with smart situation scoring)
    const atkSkills = readySkills.filter((x) => x.sk.dmgType === '物理' || x.sk.dmgType === '魔法');
    const pool = atkSkills.length ? atkSkills : [readySkills[0]];

    let bestChoice = null;
    let bestScore = -9999;

    for (let i = 0; i < pool.length; i++) {
      const { idx, sk } = pool[i];
      const targets = selectOffensiveTargets(actor, sk, liveEnemies);
      let score = sk.power * 45 + idx * 18;

      // AoE / Range multi-target value
      if (sk.scope === '全体') score += (targets.length - 1) * 26;
      else if (sk.scope === '範囲') score += (targets.length - 1) * 20;

      // Check elemental advantage, BREAK opportunity, lethal execution, debuff value
      for (let t = 0; t < targets.length; t++) {
        const tgt = targets[t];
        const ef = G.Const.elementFactor(actor.element, tgt.element);
        if (ef.weak) score += 18;
        if (tgt.brokenTurns > 0) score += (idx === 2 ? 36 : 16); // Burst BROKEN boss with Skill 3!
        else if (tgt.brkMax > 0 && sk.brk > 0) {
          const estBrk = sk.brk * (ef.weak ? 1.6 : 1.0);
          if (estBrk >= tgt.brk) score += 28; // Can trigger BREAK right now!
        }
        if (sk.debuff && !(tgt.buffs[sk.debuff] > 0)) score += 12;
        if (sk.status && !(tgt.statuses[sk.status] > 0)) score += 10;
        if (tgt.hp / tgt.maxHp < 0.25 && idx < 2) score += 10; // Finish weak foe without wasting ult if low
      }

      if (score > bestScore) {
        bestScore = score;
        bestChoice = { skillIdx: idx, skill: sk, targets };
      }
    }

    return bestChoice || { skillIdx: 0, skill: actor.skills[0], targets: [liveEnemies[0]] };
  }

  function selectOffensiveTargets(actor, sk, liveEnemies) {
    if (sk.scope === '全体') return liveEnemies.slice();

    // Score each candidate enemy target
    const scored = liveEnemies.map((tgt) => {
      let s = 0;
      const ef = G.Const.elementFactor(actor.element, tgt.element);
      if (ef.weak) s += 26;
      if (ef.resist) s -= 14;
      if (tgt.brokenTurns > 0) s += 30;
      if (tgt.isBoss) s += 14;
      // Threat priority: enemy healers / mages
      if (tgt.class === 'プリースト') s += 16;
      // Low HP finish priority
      if (tgt.hp / tgt.maxHp < 0.35) s += 18;
      // Slight tie-breaker for lower defense against actor's damage type
      const defVal = sk.dmgType === '魔法' ? tgt.mdef : tgt.pdef;
      s += Math.max(0, 20 - defVal * 0.05);
      return { tgt, s };
    });
    scored.sort((a, b) => b.s - a.s);

    if (sk.scope === '範囲') {
      return scored.slice(0, Math.min(2, scored.length)).map((x) => x.tgt);
    }
    return [scored[0].tgt];
  }

  G.AI = {
    chooseAction
  };
})(window.GAME);
