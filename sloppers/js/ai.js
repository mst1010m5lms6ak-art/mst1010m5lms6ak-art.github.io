(function (SL) {
  'use strict';

  // Smart Tactical Full-Auto AI (for BOTH Allies & Enemies — ZERO manual AI config!)
  function decideAction(actor, allies, foes) {
    var livingAllies = allies.filter(function (u) { return u.alive; });
    var livingFoes = foes.filter(function (u) { return u.alive; });
    if (!livingFoes.length) return null;

    var silenced = !!actor.ailments.silence;
    var available = [];
    for (var i = 0; i < actor.skills.length; i++) {
      if (i > 0 && (silenced || actor.cts[i] > 0)) continue;
      available.push(i);
    }
    if (!available.length) available.push(0);

    // Check taunting foe for single-target forcing
    var taunter = null;
    for (var tf = 0; tf < livingFoes.length; tf++) {
      if (livingFoes[tf].ailments.taunt) { taunter = livingFoes[tf]; break; }
    }

    var lowestAlly = livingAllies.slice().sort(function (a, b) { return (a.hp / a.maxHp) - (b.hp / b.maxHp); })[0];
    var woundedCount = livingAllies.filter(function (u) { return (u.hp / u.maxHp) < 0.72; }).length;
    var afflictedCount = livingAllies.filter(function (u) { return Object.keys(u.ailments).length > 0; }).length;
    var anyBrokenFoe = livingFoes.some(function (f) { return f.broken > 0; });

    var bestScore = -9999;
    var bestChoice = { skillIdx: 0, target: taunter || livingFoes[0] };

    for (var ai = 0; ai < available.length; ai++) {
      var sIdx = available[ai];
      var sk = actor.skills[sIdx];
      var score = sIdx * 12; // Base preference for stronger skills when ready

      if (sk.type === 'heal') {
        var hpRatio = lowestAlly ? (lowestAlly.hp / lowestAlly.maxHp) : 1;
        if (hpRatio < 0.45) score += 160 + sIdx * 25;
        else if (hpRatio < 0.70 || woundedCount >= 2) score += 95 + sIdx * 15;
        else if (sk.cleanse && afflictedCount >= 1) score += 85;
        else if (sk.buff && !actor.buffs[sk.buff.k]) score += 45;
        else score -= 60; // Don't waste big heals at full HP!
        if (score > bestScore) { bestScore = score; bestChoice = { skillIdx: sIdx, target: lowestAlly || actor }; }
        continue;
      }

      if (sk.type === 'buff') {
        var already = sk.buff && actor.buffs[sk.buff.k];
        if (sk.ailmentSelf === 'taunt' && !actor.ailments.taunt) score += 95;
        else if (!already) score += 78;
        else score -= 45;
        if (score > bestScore) { bestScore = score; bestChoice = { skillIdx: sIdx, target: actor }; }
        continue;
      }

      // Offensive Skill (phys or mag)
      if (sk.target === 'all' || sk.target === 'range') {
        var tgtCount = sk.target === 'all' ? livingFoes.length : Math.min(3, livingFoes.length);
        score += sk.pow * 36 * (1 + (tgtCount - 1) * 0.45);
        if (anyBrokenFoe && sIdx === 2) score += 55;
        if (sk.healParty && lowestAlly && (lowestAlly.hp / lowestAlly.maxHp) < 0.65) score += 75;
        // Prefer targeting a weak or broken primary foe
        var prim = taunter || livingFoes.slice().sort(function (a, b) {
          var wa = SL.DataCore.elemMatchup(actor.element, a.element) + (a.broken > 0 ? 0.6 : 0);
          var wb = SL.DataCore.elemMatchup(actor.element, b.element) + (b.broken > 0 ? 0.6 : 0);
          return wb - wa;
        })[0];
        if (score > bestScore) { bestScore = score; bestChoice = { skillIdx: sIdx, target: prim }; }
      } else {
        // Single target: evaluate each eligible target
        var cands = taunter ? [taunter] : livingFoes;
        for (var ci = 0; ci < cands.length; ci++) {
          var foe = cands[ci];
          var sc = score + sk.pow * 42;
          var elemMul = SL.DataCore.elemMatchup(actor.element, foe.element);
          if (elemMul > 1.0) sc += 26;
          else if (elemMul < 1.0) sc -= 14;
          if (foe.broken > 0) sc += (sIdx === 2 ? 70 : 32); // Dump Skill 3 on BREAKed foes!
          if (foe.breakMax > 0 && foe.breakVal > 0 && foe.breakVal <= (sk.brk || 1) * (elemMul > 1 ? 2 : 1)) {
            sc += 44; // Finish BREAK!
          }
          if (foe.hp / foe.maxHp < 0.25) sc += 22; // Finish low-HP foe
          if (sk.ailment && !foe.ailments[sk.ailment.id]) sc += 16;
          if (sc > bestScore) { bestScore = sc; bestChoice = { skillIdx: sIdx, target: foe }; }
        }
      }
    }
    return bestChoice;
  }

  SL.AI = {
    decideAction: decideAction
  };
})(window.SL = window.SL || {});
