// Pre-Battle Damage Forecast Engine (v2 Overhaul: Doctrine-aware, Tactical Verdict without spoiling 100% outcomes)
import { getElementMultiplier } from '../config/constants.js';
import { PET_MAP } from '../data/pets.js';
import { BattleEngine, buildAllyUnitSnapshot } from './engine.js';

export function computeBattleForecast(state, partyIds, petId, wavesSnap, enemyPetId = null, mode = 'normal') {
  const validIds = (partyIds || []).filter(Boolean);
  if (validIds.length === 0 || !wavesSnap || wavesSnap.length === 0) {
    return null;
  }

  const partySnap = validIds.map((id) => buildAllyUnitSnapshot(state, id, validIds, petId)).filter(Boolean);
  const petSnap = petId ? PET_MAP[petId] || null : null;
  const enemyPetSnap = enemyPetId ? PET_MAP[enemyPetId] || null : null;

  const allEnemies = wavesSnap.flat();
  let advScore = 0;
  for (const a of partySnap) {
    for (const e of allEnemies) {
      const m = getElementMultiplier(a.element, e.element);
      if (m > 1) advScore += 1;
      else if (m < 1) advScore -= 1;
    }
  }
  const avgAdv = advScore / Math.max(1, partySnap.length * allEnemies.length);
  const elemLabel = avgAdv > 0.14 ? '有利' : avgAdv < -0.14 ? '不利' : '互角';

  const runs = 5;
  let wins = 0;
  let survSum = 0;
  let hpRemainSum = 0;
  let durSum = 0;
  let teamDmgSum = 0;
  const unitAcc = partySnap.map((u) => ({ id: u.id, name: u.name, element: u.element, dmg: 0, taken: 0, heal: 0 }));

  for (let i = 0; i < runs; i++) {
    const sim = new BattleEngine({
      seed: 10007 + i * 7919,
      title: '予測',
      mode,
      doctrine: state.doctrine || 'balanced',
      partySnap,
      petSnap,
      enemyPetSnap,
      wavesSnap,
      maxTimeSec: mode === 'totalWar' ? 45 : 75
    });
    const res = sim.runToCompletion(0.05);
    if (res.status === 'victory') wins += 1;
    survSum += res.survivingAllies / Math.max(1, partySnap.length);
    const aliveHpRatio = sim.allies.reduce((s, u) => s + (u.alive ? u.hp / u.maxHp : 0), 0) / Math.max(1, partySnap.length);
    hpRemainSum += aliveHpRatio;
    durSum += res.duration;
    teamDmgSum += res.totalTeamDmg;
    res.meters.forEach((m, idx) => {
      if (unitAcc[idx]) {
        unitAcc[idx].dmg += m.totalDmg;
        unitAcc[idx].taken += m.takenDmg;
        unitAcc[idx].heal += m.healing + m.shieldGiven;
      }
    });
  }

  const avgSurv = survSum / runs;
  const avgHp = hpRemainSum / runs;
  const avgDur = durSum / runs;
  let verdict = '危険';
  let verdictTone = 'danger';
  if (wins === runs && avgSurv >= 0.95 && avgHp >= 0.70 && avgDur <= 34) {
    verdict = '優勢';
    verdictTone = 'good';
  } else if (wins >= 4) {
    verdict = '拮抗';
    verdictTone = 'mid';
  } else if (wins >= 1) {
    verdict = '激戦';
    verdictTone = 'warn';
  }

  return {
    verdict,
    verdictTone,
    estDuration: Number((durSum / runs).toFixed(1)),
    estTeamDmg: Math.round(teamDmgSum / runs),
    elemLabel,
    units: unitAcc.map((u) => ({
      id: u.id,
      name: u.name,
      element: u.element,
      estDmg: Math.round(u.dmg / runs),
      estTaken: Math.round(u.taken / runs),
      estSupport: Math.round(u.heal / runs)
    }))
  };
}
