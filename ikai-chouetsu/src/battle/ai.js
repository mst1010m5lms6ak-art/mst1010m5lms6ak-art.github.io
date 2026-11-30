// Context-Aware Full-Auto Utility AI (Scores every ready skill x valid target pair)
import { getElementMultiplier, STATUS_META } from '../config/constants.js';

function hasStatus(unit, id) {
  return unit.statuses.some((s) => s.id === id && s.turns > 0);
}

function countDebuffs(unit) {
  return unit.statuses.filter((s) => STATUS_META[s.id] && STATUS_META[s.id].kind !== 'buff').length;
}

function isCCd(unit) {
  return hasStatus(unit, 'stun') || hasStatus(unit, 'freeze');
}

function estimateRawDamage(actor, target, skill) {
  const atk = actor.atk * (hasStatus(actor, 'atkUp') ? 1.25 : 1) * (hasStatus(actor, 'atkDown') ? 0.75 : 1);
  const def = target.def * (hasStatus(target, 'defUp') ? 1.30 : 1) * (hasStatus(target, 'defDown') ? 0.70 : 1);
  const pen = Math.min(0.75, (actor.mods.defPen || 0) + (skill.ignoreDef || 0));
  const effDef = def * (1 - pen);
  const base = skill.scaleDef ? atk * Math.max(0.4, skill.mult - skill.scaleDef) + actor.def * skill.scaleDef : atk * (skill.mult || 1);
  const mitigation = 260 / (260 + effDef);
  const elem = getElementMultiplier(actor.element, target.element);
  let bonus = 1;
  if (skill.bonusVsStatus && hasStatus(target, skill.bonusVsStatus)) bonus += skill.bonusMult || 0.3;
  if (skill.bonusPerDebuff) bonus += countDebuffs(target) * skill.bonusPerDebuff;
  return base * mitigation * elem * bonus;
}

export function chooseBestAction(actor, allies, enemies, rng, doctrine = 'balanced') {
  const aliveAllies = allies.filter((u) => u.alive);
  const aliveEnemies = enemies.filter((u) => u.alive);
  if (aliveEnemies.length === 0) return null;

  const doc = actor.isEnemy ? 'balanced' : doctrine;
  const healBias = doc === 'guard' ? 1.42 : doc === 'assault' ? 0.68 : 1.0;
  const dmgBias = doc === 'assault' ? 1.32 : doc === 'guard' ? 0.85 : 1.0;
  const ccBias = doc === 'control' ? 1.55 : doc === 'assault' ? 0.80 : 1.0;
  const defBias = doc === 'guard' ? 1.45 : doc === 'assault' ? 0.75 : 1.0;

  const silenced = hasStatus(actor, 'silence');
  const activeSkills = actor.skills.filter((s) => {
    if (s.kind === 'passive') return false;
    if (silenced && s.slot > 1) return false;
    const cd = actor.cooldowns[s.slot] || 0;
    return cd <= 0;
  });

  if (activeSkills.length === 0) {
    return { skill: actor.skills[0], target: aliveEnemies[0] };
  }

  // Respect enemy taunt for single-target hostile skills
  const taunters = aliveEnemies.filter((e) => hasStatus(e, 'taunt'));
  const hostileSinglePool = taunters.length > 0 ? taunters : aliveEnemies;

  const skill1 = activeSkills.find((s) => s.slot === 1) || activeSkills[0];
  let best = null;
  let bestScore = -1e9;

  for (const sk of activeSkills) {
    if (sk.kind === 'heal') {
      const injured = aliveAllies.filter((a) => a.hp / a.maxHp < 0.88);
      const critical = aliveAllies.filter((a) => a.hp / a.maxHp < 0.50);
      const debuffed = aliveAllies.filter((a) => countDebuffs(a) > 0);

      if (sk.scope === 'ally') {
        for (const ally of aliveAllies) {
          const missing = 1 - ally.hp / ally.maxHp;
          if (missing < (doc === 'guard' ? 0.08 : 0.14) && !(sk.cleanse && countDebuffs(ally) > 0)) continue;
          let score = missing * 220 * healBias;
          if (ally.hp / ally.maxHp < (doc === 'guard' ? 0.58 : 0.45)) score += 160 * healBias;
          if (ally.hp / ally.maxHp < 0.25) score += 140;
          if (sk.cleanse && countDebuffs(ally) > 0) score += 65 * countDebuffs(ally) * healBias;
          if (hasStatus(ally, 'healBlock')) score *= 0.45;
          if (score > bestScore) { bestScore = score; best = { skill: sk, target: ally }; }
        }
      } else {
        if (injured.length === 0 && !(sk.cleanse && debuffed.length > 0)) continue;
        const avgMissing = aliveAllies.reduce((s, a) => s + (1 - a.hp / a.maxHp), 0) / aliveAllies.length;
        let score = (avgMissing * 260 + injured.length * 36 + critical.length * 115) * healBias;
        if (sk.cleanse) score += debuffed.length * 48 * healBias;
        if (score > bestScore) { bestScore = score; best = { skill: sk, target: aliveAllies[0] }; }
      }
      continue;
    }

    if (sk.kind === 'shield' || sk.kind === 'buff') {
      const targets = sk.scope === 'self' ? [actor] : aliveAllies;
      let score = 40;
      if (sk.status) {
        const lacking = targets.filter((t) => !hasStatus(t, sk.status)).length;
        if (lacking === 0 && !sk.atbGain && sk.kind === 'buff') score = -60;
        else score += lacking * (sk.status === 'taunt' ? 145 * defBias : 58 * (sk.status === 'atkUp' || sk.status === 'critUp' ? dmgBias : defBias));
      }
      if (sk.extraStatus) {
        const lacking2 = targets.filter((t) => !hasStatus(t, sk.extraStatus)).length;
        score += lacking2 * 45;
      }
      if (sk.kind === 'shield') {
        const unshielded = targets.filter((t) => t.shield < t.maxHp * 0.08).length;
        score += (unshielded * 48 + (aliveEnemies.some((e) => e.isBoss) ? 35 : 0)) * defBias;
      }
      if (sk.atbGain) score += targets.length * 18;
      if (sk.cleanse) score += targets.filter((t) => countDebuffs(t) > 0).length * 45;
      // Avoid overwriting self taunt when already active
      if (sk.scope === 'self' && sk.status === 'taunt' && hasStatus(actor, 'taunt')) score -= 180;

      if (score > bestScore) { bestScore = score; best = { skill: sk, target: targets[0] }; }
      continue;
    }

    // Damage / Debuff / CC skills
    const candidateTargets = sk.scope === 'single' ? hostileSinglePool : [hostileSinglePool[0]];
    for (const mainTarget of candidateTargets) {
      let hitTargets = [mainTarget];
      if (sk.scope === 'range') {
        hitTargets = [mainTarget, ...aliveEnemies.filter((e) => e !== mainTarget).slice(0, 1)];
      } else if (sk.scope === 'all') {
        hitTargets = aliveEnemies;
      }

      let score = 0;
      let totalEst = 0;
      let kills = 0;

      for (const t of hitTargets) {
        const est = estimateRawDamage(actor, t, sk);
        totalEst += est;
        const pct = Math.min(1.15, est / Math.max(1, t.hp));
        score += (pct * 85 + (est / Math.max(1, actor.atk)) * 32) * dmgBias;
        if (est >= t.hp) kills += 1;

        // Elemental advantage bonus
        const elem = getElementMultiplier(actor.element, t.element);
        if (elem > 1) score += 22;
        else if (elem < 1) score -= 14;

        // Threat focus (Healers, Bosses, high ATB enemies)
        if (t.role === 'healer') score += 16;
        if (t.isBoss) score += 20;
        if (t.atb > 75) score += 12;

        // Status / CC value (avoid redundant stacking on already CC'd or nearly dead targets)
        if (sk.status) {
          const stMeta = STATUS_META[sk.status];
          const already = hasStatus(t, sk.status);
          const hpRatio = t.hp / t.maxHp;
          if (!already && hpRatio > 0.16) {
            const chance = sk.statusChance || 0.7;
            if (stMeta && stMeta.kind === 'cc') {
              score += (isCCd(t) ? -35 : (t.isBoss ? 75 : 95)) * chance * ccBias;
            } else if (stMeta && stMeta.kind === 'debuff') {
              score += (t.isBoss ? 72 : 44) * chance * ccBias;
            }
          } else if (already) {
            score -= 18;
          }
        }

        // Detonate DoT synergy check
        if (sk.detonateDot && (hasStatus(t, 'burn') || hasStatus(t, 'poison'))) {
          score += 95;
        }
      }

      // Self-buff attached to attack (e.g., Tank AoE + Taunt)
      if (sk.selfStatus) {
        if (!hasStatus(actor, sk.selfStatus)) score += sk.selfStatus === 'taunt' ? 120 : 50;
        else score -= 40;
      }

      // Smart Overkill & AoE Conservation:
      // If Skill 3 is single-target nuke and Skill 1 can already kill this lone weak mob, save Skill 3!
      if (sk.slot === 3 && sk.scope === 'single' && !mainTarget.isBoss && aliveEnemies.length > 0) {
        const s1Est = estimateRawDamage(actor, mainTarget, skill1);
        if (s1Est >= mainTarget.hp * 1.05 && totalEst > mainTarget.hp * 1.9) {
          score -= 130;
        }
      }
      // Prefer Skill 2/3 slightly when enemies are healthy and ready
      if (sk.slot === 2 && hitTargets.length >= 2) score += 28;
      if (sk.slot === 3 && (aliveEnemies.length >= 2 || mainTarget.isBoss)) score += 36;
      if (kills > 0) score += kills * 34;

      // Tiny deterministic tie-breaker
      score += rng() * 2;

      if (score > bestScore) {
        bestScore = score;
        best = { skill: sk, target: mainTarget };
      }
    }
  }

  return best || { skill: activeSkills[0], target: hostileSinglePool[0] };
}
