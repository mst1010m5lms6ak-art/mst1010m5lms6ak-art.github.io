(function (G) {
  'use strict';

  const C = G.CONST;

  function living(list) {
    const out = [];
    for (let i = 0; i < list.length; i++) if (list[i].alive) out.push(list[i]);
    return out;
  }

  function pickTargets(actor, skill, allies, enemies) {
    const aliveAllies = living(allies);
    const aliveEnemies = living(enemies);

    if (skill.target === 'all_ally') return { foes: [], friends: aliveAllies };
    if (skill.target === 'all_ally_and_enemy') return { foes: aliveEnemies, friends: aliveAllies };
    if (skill.target === 'ally_area') {
      const sorted = aliveAllies.slice().sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); });
      return { foes: [], friends: sorted.slice(0, 2) };
    }
    if (skill.target === 'all') return { foes: aliveEnemies, friends: [] };

    // Sort enemies by tactical priority: elemental weakness > near BREAK > low HP
    const scored = aliveEnemies.slice().sort(function (a, b) {
      const ea = C.elemMult(actor.element, a.element);
      const eb = C.elemMult(actor.element, b.element);
      if (eb !== ea) return eb - ea;
      const ba = a.broken > 0 ? 1 : 0;
      const bb = b.broken > 0 ? 1 : 0;
      if (bb !== ba) return bb - ba;
      return (a.hp / a.maxHp) - (b.hp / b.maxHp);
    });

    if (skill.target === 'area3') return { foes: scored.slice(0, 3), friends: [] };
    if (skill.target === 'area2') return { foes: scored.slice(0, 2), friends: [] };
    return { foes: scored.slice(0, 1), friends: [] };
  }

  function chooseAction(actor, myTeam, oppTeam, wbRule) {
    const aliveAllies = living(myTeam);
    const aliveEnemies = living(oppTeam);
    const skills = actor.skills;
    if (!skills || skills.length === 0) return null;

    let minAllyHp = 1;
    let injuredCount = 0;
    for (let i = 0; i < aliveAllies.length; i++) {
      const r = aliveAllies[i].hp / Math.max(1, aliveAllies[i].maxHp);
      if (r < minAllyHp) minAllyHp = r;
      if (r < 0.72) injuredCount++;
    }

    let bestSkill = skills[0];
    let bestScore = -9999;

    for (let i = 0; i < skills.length; i++) {
      const sk = skills[i];
      if (sk.bp > actor.bp) continue;

      let score = 10 + i * 18; // Naturally favors stronger skills (1 < 2 < 3) when affordable!

      // Healing / Support intelligence
      if (sk.heal > 0 && sk.power === 0) {
        if (minAllyHp < 0.58 || injuredCount >= 2) {
          score += 140 + (1 - minAllyHp) * 120 + sk.heal * 60;
        } else if (minAllyHp < 0.80 && sk.buff) {
          score += 36;
        } else {
          score -= 80; // Don't waste pure heal at full HP!
        }
      } else {
        // Offensive evaluation
        const foeCount = aliveEnemies.length;
        const targetFactor = sk.target === 'all' || sk.target === 'all_ally_and_enemy'
          ? Math.min(4, foeCount) * 0.82
          : sk.target === 'area3' ? Math.min(3, foeCount) * 0.88
          : sk.target === 'area2' ? Math.min(2, foeCount) * 0.94
          : 1.0;

        score += sk.power * 48 * targetFactor;
        if (sk.target === 'all_ally_and_enemy' && minAllyHp < 0.75) score += 55;
        if (sk.buff && !actor.statuses[sk.buff]) score += 16;
        if (sk.debuff) score += 14;
        if (sk.ailment) score += 12;

        // World Boss rule awareness
        if (actor.side === 'ally' && wbRule) {
          if (wbRule === 'physical' && sk.dmgType === 'phys') score += 28;
          if (wbRule === 'magical' && sk.dmgType === 'magic') score += 28;
          if (wbRule === 'aoe' && (sk.target !== 'single')) score += 32;
        }

        // Save BP slightly if basic attack suffices against a near-dead single mob and Skill 3 is almost ready
        const s3 = skills[2];
        if (i === 1 && s3 && s3.bp > actor.bp && s3.bp <= actor.bp + 1 && foeCount === 1 && aliveEnemies[0].hp < aliveEnemies[0].maxHp * 0.25) {
          score -= 35;
        }
      }

      if (score > bestScore) {
        bestScore = score;
        bestSkill = sk;
      }
    }

    const picked = pickTargets(actor, bestSkill, aliveAllies, aliveEnemies);
    return { skill: bestSkill, foes: picked.foes, friends: picked.friends };
  }

  G.BattleAI = { chooseAction, pickTargets };
})(window.G = window.G || {});
