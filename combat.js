'use strict';

import {
  getElementMultiplier,
  AILMENTS,
  FORMATION_HATE,
  STAT_CAPS,
  formatTimeSec
} from '../data/constants.js';
import { DUNGEON_BY_ID } from '../data/dungeons.js';
import { MATERIAL_BY_ID, BOOK_ARCHETYPE_BY_ID } from '../data/materials.js';
import { personalName } from '../data/labels.js';
import { computeAdventurerStats, createDroppedSkillBook } from './stats.js';
import { clampInt } from '../security.js';

const MAX_LOG_LINES = 24;

// Fights run until they are decided. One call only bounds its own work; the next tick picks up the rest.
const MAX_STEPS_PER_CALL = 4000;

function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function makeRng(run) {
  const rng = mulberry32(run.rngState);
  return () => {
    const val = rng();
    run.rngState = (Math.imul(run.rngState, 1664525) + 1013904223) >>> 0;
    return val;
  };
}

/* Allies by personal name. Enemies keep a short tail of their name plus the A-D letter that tells twins apart. */
function shortName(unit) {
  if (unit.isAlly) return personalName(unit.name);
  const [, base, letter] = /^(.*?)([A-D]?)$/.exec(unit.name);
  const tail = base.split('の').pop();
  const short = tail.length >= 2 && tail.length <= 6 ? tail : base.slice(0, 5).replace(/・$/, '');
  return short + letter;
}

function compactTag(skill) {
  const kMap = { phys: '物', mag: '魔', heal: '回', buff: '補' };
  const sMap = { single: '単', area2: '範2', area3: '範3', all: '全', self: '自' };
  return `${kMap[skill.kind] || '物'}${sMap[skill.scope] || '単'}`;
}

// Widest line that fits every supported phone, large text included, in full-width characters
const LOG_LINE_EM = 23;

function textEm(text) {
  let em = 0;
  for (const ch of text) em += ch.charCodeAt(0) < 0x100 ? 0.6 : 1;
  return em;
}

/* Joins the essential text with extras listed most important first, leaving out the ones that would be cut off */
function fitLine(essential, extras) {
  let line = essential;
  for (const extra of extras) {
    if (extra && textEm(`${line} ${extra}`) <= LOG_LINE_EM) line += ` ${extra}`;
  }
  return line;
}

function pushLog(run, tone, text) {
  const t = formatTimeSec(run.elapsedSec);
  run.logs.unshift({ id: ++run.logSeq, t, tone, text });
  if (run.logs.length > MAX_LOG_LINES) {
    run.logs.length = MAX_LOG_LINES;
  }
}

function getEffectiveStat(unit, statKey) {
  let base = unit.stats[statKey] || 0;
  let pct = 0;
  for (const b of unit.buffs) {
    if (b.stat === statKey) pct += b.pct;
  }
  if (statKey === 'atk' && unit.ailments.burn > 0) pct -= 15;
  if (statKey === 'spd' && unit.ailments.shock > 0) pct -= 25;
  if (statKey === 'crt') {
    return clampInt(Math.round(base + pct), 0, STAT_CAPS.crt, 0);
  }
  const cap = STAT_CAPS[statKey] || 9999;
  return clampInt(Math.round(base * Math.max(0.35, 1 + pct / 100)), 1, cap, 1);
}

function addBuff(unit, buffSpec) {
  if (!buffSpec) return;
  const existing = unit.buffs.find((b) => b.stat === buffSpec.stat && Math.sign(b.pct) === Math.sign(buffSpec.pct));
  if (existing) {
    existing.pct = Math.abs(buffSpec.pct) > Math.abs(existing.pct) ? buffSpec.pct : existing.pct;
    existing.turns = Math.max(existing.turns, buffSpec.turns);
  } else {
    unit.buffs.push({ stat: buffSpec.stat, pct: buffSpec.pct, turns: buffSpec.turns });
  }
}

function tryInflictAilment(target, ailId, baseChance, rng) {
  if (!ailId || !AILMENTS[ailId] || target.hp <= 0) return false;
  if (target.ailImmunity[ailId] > 0) return false;
  const resist = (target.effects && target.effects.ailResistPct) ? target.effects.ailResistPct : 0;
  const bossResist = target.isBoss ? 30 : 0;
  const chance = Math.max(0.05, baseChance * Math.max(0.15, 1 - (resist + bossResist) / 100));
  if (rng() < chance) {
    target.ailments[ailId] = AILMENTS[ailId].turns;
    return true;
  }
  return false;
}

function pickAllyByFormationHate(allies, rng) {
  const living = allies.filter((u) => u.hp > 0);
  if (living.length === 0) return null;
  let total = 0;
  const weights = living.map((u) => {
    const base = FORMATION_HATE[u.slotIndex] || 14;
    const w = base + (u.tauntTurns > 0 ? 180 : 0);
    total += w;
    return w;
  });
  let r = rng() * total;
  for (let i = 0; i < living.length; i += 1) {
    r -= weights[i];
    if (r <= 0) return living[i];
  }
  return living[living.length - 1];
}

function selectTargets(pool, scope, primaryTarget, rng) {
  const living = pool.filter((u) => u.hp > 0);
  if (living.length === 0) return [];
  if (scope === 'all') return living;

  const target = (primaryTarget && primaryTarget.hp > 0)
    ? primaryTarget
    : living[Math.floor(rng() * living.length)];
  if (scope === 'single') return [target];

  const desired = scope === 'area3' ? 3 : 2;
  if (living.length <= desired) return living;

  const idx = living.indexOf(target);
  const picked = [target];
  let offset = 1;
  while (picked.length < desired && offset < living.length) {
    if (idx + offset < living.length && picked.length < desired) picked.push(living[idx + offset]);
    if (idx - offset >= 0 && picked.length < desired) picked.push(living[idx - offset]);
    offset += 1;
  }
  return picked;
}

function getSpCost(actor, skill) {
  const base = skill.sp || 0;
  if (base <= 0) return 0;
  const pct = (actor.effects && actor.effects.spCostPct) ? actor.effects.spCostPct : 0;
  return Math.max(1, Math.round(base * Math.max(0.4, 1 + pct / 100)));
}

function chooseAdventurerAction(actor, allies, enemies, rng) {
  const normalAtk = {
    name: '通常攻撃',
    kind: actor.stats.int > actor.stats.atk * 1.15 ? 'mag' : 'phys',
    scope: 'single',
    element: actor.element,
    mult: 100,
    sp: 0,
    isNormal: true
  };

  if (actor.ailments.silence > 0) return { skill: normalAtk, spCost: 0 };

  const usable = actor.activeSkills.filter((entry) => {
    if (!entry.enabled) return false;
    return actor.sp >= getSpCost(actor, entry.data);
  });

  if (usable.length === 0) return { skill: normalAtk, spCost: 0 };

  const livingAllies = allies.filter((a) => a.hp > 0);
  const livingEnemies = enemies.filter((e) => e.hp > 0);
  const lowestAllyRatio = Math.min(...livingAllies.map((a) => a.hp / a.maxHp));
  const hurtCount = livingAllies.filter((a) => a.hp / a.maxHp < 0.72).length;
  const hasAilment = livingAllies.some((a) => Object.values(a.ailments).some((t) => t > 0));

  // 1. Heal priority if party needs recovery
  if (lowestAllyRatio < 0.65 || (hasAilment && lowestAllyRatio < 0.85)) {
    const heals = usable.filter((u) => u.data.kind === 'heal');
    if (heals.length > 0) {
      heals.sort((a, b) => {
        const aScore = (hurtCount >= 2 && a.data.scope !== 'single' ? 40 : 0) + (hasAilment && a.data.cleanse ? 30 : 0) + a.data.mult;
        const bScore = (hurtCount >= 2 && b.data.scope !== 'single' ? 40 : 0) + (hasAilment && b.data.cleanse ? 30 : 0) + b.data.mult;
        return bScore - aScore;
      });
      return { skill: heals[0].data, spCost: getSpCost(actor, heals[0].data) };
    }
  }

  // 2. Score offensive & buff skills
  let best = null;
  let bestScore = -1;

  for (const entry of usable) {
    const s = entry.data;
    if (s.kind === 'heal') continue;

    let score = 0;
    if (s.kind === 'buff') {
      const alreadyTaunt = s.tauntTurns && actor.tauntTurns > 0;
      const alreadyBuffed = s.buff && actor.buffs.some((b) => b.stat === s.buff.stat && b.pct > 0 && b.turns > 1);
      score = (alreadyTaunt || alreadyBuffed) ? 15 : 155;
    } else {
      const targetCount = s.scope === 'all'
        ? livingEnemies.length
        : (s.scope === 'area3' ? Math.min(3, livingEnemies.length) : (s.scope === 'area2' ? Math.min(2, livingEnemies.length) : 1));
      const statMatch = (s.kind === 'phys' ? actor.stats.atk : actor.stats.int) / Math.max(1, Math.max(actor.stats.atk, actor.stats.int));
      const bestElMult = Math.max(...livingEnemies.map((e) => getElementMultiplier(s.element, e.element)));
      score = s.mult * (0.68 + 0.32 * targetCount) * statMatch * bestElMult;
      if (livingEnemies.length === 1 && s.scope === 'single') score *= 1.18;
      if (livingEnemies.length >= 2 && s.scope !== 'single') score *= 1.15;
    }
    score += rng() * 14;
    if (score > bestScore) {
      bestScore = score;
      best = s;
    }
  }

  if (!best) return { skill: normalAtk, spCost: 0 };
  return { skill: best, spCost: getSpCost(actor, best) };
}

function calculateDamage(actor, target, skill, rng) {
  const isPhys = skill.kind === 'phys';
  const off = isPhys ? getEffectiveStat(actor, 'atk') : getEffectiveStat(actor, 'int');
  const def = isPhys ? getEffectiveStat(target, 'def') : getEffectiveStat(target, 'res');

  // Smooth RPG formula resilient across Lv.1 to Lv.100 / 9999 cap
  const rawBase = Math.max(off * 0.24, off * 1.18 - def * 0.56);
  const multRatio = (skill.mult || 100) / 100;
  const elMult = getElementMultiplier(skill.element, target.element);

  let mod = 1.0;
  const eff = actor.effects || {};
  if (isPhys && eff.physDmgPct) mod += eff.physDmgPct / 100;
  if (!isPhys && eff.magDmgPct) mod += eff.magDmgPct / 100;
  if (target.isBoss && eff.bossDmgPct) mod += eff.bossDmgPct / 100;
  const elKeyMap = { fire: 'elFirePct', water: 'elWaterPct', wind: 'elWindPct', light: 'elLightPct', dark: 'elDarkPct' };
  const ek = elKeyMap[skill.element];
  if (ek && eff[ek]) mod += eff[ek] / 100;

  let defMod = 1.0;
  const teff = target.effects || {};
  if (teff.dmgReducePct) defMod -= teff.dmgReducePct / 100;
  if (target.isAlly && target.slotIndex === 0 && teff.frontlineReducePct) defMod -= teff.frontlineReducePct / 100;
  if (target.ailments.shock > 0) defMod += 0.15;
  defMod = Math.max(0.28, defMod);

  const crtChance = clampInt(getEffectiveStat(actor, 'crt') + (skill.critBonus || 0), 0, STAT_CAPS.crt, 0);
  const isCrit = rng() * 100 < crtChance;
  const critMult = isCrit ? (actor.stats.crtd || 150) / 100 : 1.0;

  const variance = 0.93 + rng() * 0.14;
  const dmg = Math.max(1, Math.round(rawBase * multRatio * elMult * mod * defMod * critMult * variance));

  return { dmg, isCrit, elMult };
}

function buildEnemyUnit(template, isBoss, slotIndex) {
  const s = template.stats;
  return {
    id: `${template.id}_${slotIndex}`,
    templateId: template.id,
    name: template.name,
    element: template.element,
    isAlly: false,
    isBoss,
    slotIndex,
    hp: s.hp,
    maxHp: s.hp,
    sp: 999,
    maxSp: 999,
    stats: {
      hp: s.hp, sp: 999,
      atk: s.atk, def: s.def, int: s.int, res: s.res, spd: s.spd,
      crt: s.crt || 8, crtd: isBoss ? 165 : 150
    },
    skills: template.skills || [],
    effects: {},
    buffs: [],
    ailments: { poison: 0, burn: 0, shock: 0, blind: 0, silence: 0, bleed: 0 },
    ailImmunity: { poison: 0, burn: 0, shock: 0, blind: 0, silence: 0, bleed: 0 },
    tauntTurns: 0
  };
}

function spawnNormalEncounter(run, dungeon, rng) {
  // 1 to 4 normal enemies!
  const roll = rng();
  const count = roll < 0.16 ? 1 : (roll < 0.5 ? 2 : (roll < 0.82 ? 3 : 4));
  const enemies = [];
  const nameCounts = Object.create(null);
  for (let i = 0; i < count; i += 1) {
    const tpl = dungeon.normals[Math.floor(rng() * dungeon.normals.length)];
    const u = buildEnemyUnit(tpl, false, i);
    nameCounts[tpl.id] = (nameCounts[tpl.id] || 0) + 1;
    enemies.push(u);
  }
  // Label duplicates cleanly (A/B/C/D)
  const suffixMap = Object.create(null);
  const letters = ['A', 'B', 'C', 'D'];
  for (const e of enemies) {
    if (nameCounts[e.templateId] > 1) {
      const idx = suffixMap[e.templateId] || 0;
      e.name = `${e.name}${letters[idx]}`;
      suffixMap[e.templateId] = idx + 1;
    }
  }
  run.enemies = enemies;
  run.inBattle = true;
  run.isBossFight = false;
  run.roundQueue = [];
  run.roundNumber = 0;

  const listLabel = count === 1 ? enemies[0].name : `${enemies[0].name} 他${count - 1}体`;
  pushLog(run, 'info', `遭遇：${listLabel}`);
}

function spawnBossEncounter(run, dungeon) {
  const bossUnit = buildEnemyUnit(dungeon.boss, true, 0);
  run.enemies = [bossUnit];
  run.inBattle = true;
  run.isBossFight = true;
  run.bossSpawned = true;
  run.roundQueue = [];
  run.roundNumber = 0;
  pushLog(run, 'boss', `BOSS「${bossUnit.name}」出現`);
}

function buildRoundOrder(run, rng) {
  const combatants = [
    ...run.party.filter((u) => u.hp > 0),
    ...run.enemies.filter((u) => u.hp > 0)
  ];
  // Assign tie-breaker random roll every round so equal SPD (incl. 9999 caps) is purely random!
  const withKey = combatants.map((u) => ({
    u,
    spd: getEffectiveStat(u, 'spd'),
    tie: rng()
  }));
  withKey.sort((a, b) => (b.spd !== a.spd ? b.spd - a.spd : b.tie - a.tie));
  run.roundQueue = withKey.map((x) => ({ isAlly: x.u.isAlly, id: x.u.id }));
  run.roundNumber += 1;
}

function applyEndOfTurnEffects(unit, run) {
  if (unit.hp <= 0) return;

  // Bleed triggered on acting was handled; Poison & Burn at turn end
  if (unit.ailments.poison > 0) {
    const dmg = Math.max(1, Math.round(unit.maxHp * 0.07));
    unit.hp = Math.max(0, unit.hp - dmg);
    pushLog(run, 'ail', `${shortName(unit)} 毒 -${dmg}`);
  }
  if (unit.hp > 0 && unit.ailments.burn > 0) {
    const dmg = Math.max(1, Math.round(unit.maxHp * 0.05));
    unit.hp = Math.max(0, unit.hp - dmg);
    pushLog(run, 'ail', `${shortName(unit)} 火傷 -${dmg}`);
  }

  // Natural HP/SP regeneration ONLY via passives!
  if (unit.hp > 0 && unit.isAlly && unit.effects) {
    if (unit.effects.hpRegenPct > 0 && unit.hp < unit.maxHp) {
      const rec = Math.max(1, Math.round(unit.maxHp * (unit.effects.hpRegenPct / 100)));
      unit.hp = Math.min(unit.maxHp, unit.hp + rec);
    }
    if (unit.effects.spRegenFlat > 0 && unit.sp < unit.maxSp) {
      const recSp = Math.max(1, Math.round(unit.effects.spRegenFlat));
      unit.sp = Math.min(unit.maxSp, unit.sp + recSp);
    }
  }

  // Decrement ailments & grant 1-turn immunity on expiry (prevents unfair lock)
  for (const k of Object.keys(unit.ailImmunity)) {
    if (unit.ailImmunity[k] > 0) unit.ailImmunity[k] -= 1;
  }
  for (const k of Object.keys(unit.ailments)) {
    if (unit.ailments[k] > 0) {
      unit.ailments[k] -= 1;
      if (unit.ailments[k] === 0) unit.ailImmunity[k] = 1;
    }
  }

  // Decrement buffs & taunt
  if (unit.tauntTurns > 0) unit.tauntTurns -= 1;
  unit.buffs = unit.buffs.filter((b) => {
    b.turns -= 1;
    return b.turns > 0;
  });
}

function executeOneCombatAction(run, dungeon, rng) {
  // Check battle end first
  const livingParty = run.party.filter((u) => u.hp > 0);
  const livingEnemies = run.enemies.filter((u) => u.hp > 0);
  if (livingParty.length === 0 || livingEnemies.length === 0) {
    concludeBattle(run, dungeon, rng);
    return;
  }

  if (run.roundQueue.length === 0) {
    buildRoundOrder(run, rng);
  }

  let actor = null;
  while (run.roundQueue.length > 0 && !actor) {
    const next = run.roundQueue.shift();
    const list = next.isAlly ? run.party : run.enemies;
    const found = list.find((u) => u.id === next.id && u.hp > 0);
    if (found) actor = found;
  }

  if (!actor) return;

  // Bleed damage on action
  if (actor.ailments.bleed > 0) {
    const bDmg = Math.max(1, Math.round(actor.maxHp * 0.06));
    actor.hp = Math.max(0, actor.hp - bDmg);
    pushLog(run, 'ail', `${shortName(actor)} 出血 -${bDmg}`);
    if (actor.hp <= 0) {
      pushLog(run, 'dmg', `${shortName(actor)} 戦闘不能`);
      concludeBattleIfEnded(run, dungeon, rng);
      return;
    }
  }

  if (actor.isAlly) {
    const { skill, spCost } = chooseAdventurerAction(actor, run.party, run.enemies, rng);
    actor.sp = Math.max(0, actor.sp - spCost);

    const tag = compactTag(skill);
    const actorLabel = shortName(actor);

    if (skill.kind === 'heal') {
      const livingAllies = run.party.filter((u) => u.hp > 0).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      const targets = selectTargets(livingAllies, skill.scope, livingAllies[0], rng);
      const healMod = 1 + ((actor.effects && actor.effects.healPct) ? actor.effects.healPct / 100 : 0);
      const baseHeal = Math.max(25, Math.round(getEffectiveStat(actor, 'int') * (skill.mult / 100) * healMod * 0.72));
      for (const t of targets) {
        t.hp = Math.min(t.maxHp, t.hp + baseHeal);
        if (skill.cleanse) {
          for (const k of Object.keys(t.ailments)) t.ailments[k] = 0;
        }
        if (skill.buff) addBuff(t, skill.buff);
      }
      const targetStr = targets.length === 1 ? shortName(targets[0]) : `${targets.length}名`;
      pushLog(run, 'heal', fitLine(`${actorLabel}[${skill.name}] +${baseHeal}`, [targetStr, skill.cleanse ? '異常解除' : '', tag]));
    } else if (skill.kind === 'buff') {
      const targets = skill.scope === 'self' ? [actor] : run.party.filter((u) => u.hp > 0);
      for (const t of targets) {
        if (skill.buff) addBuff(t, skill.buff);
        if (skill.buff2) addBuff(t, skill.buff2);
      }
      if (skill.tauntTurns) actor.tauntTurns = Math.max(actor.tauntTurns, skill.tauntTurns);
      pushLog(run, 'heal', fitLine(`${actorLabel}[${skill.name}]`, [skill.tauntTurns ? '挑発' : '味方を強化', tag]));
    } else {
      // Attack skill
      const primary = livingEnemies[Math.floor(rng() * livingEnemies.length)];
      const targets = selectTargets(run.enemies, skill.scope, primary, rng);
      let totalDmg = 0;
      let anyCrit = false;
      let anyWeak = false;
      let defeated = 0;
      let landedAil = null;

      for (const t of targets) {
        if (actor.ailments.blind > 0 && rng() < 0.3) continue;
        const { dmg, isCrit, elMult } = calculateDamage(actor, t, skill, rng);
        t.hp = Math.max(0, t.hp - dmg);
        totalDmg += dmg;
        if (isCrit) anyCrit = true;
        if (elMult > 1.0) anyWeak = true;
        if (t.hp <= 0) {
          defeated += 1;
          run.kills[t.templateId] = (run.kills[t.templateId] || 0) + 1;
        } else {
          if (skill.debuff) addBuff(t, skill.debuff);
          if (skill.ailment && tryInflictAilment(t, skill.ailment, skill.ailmentChance || 0.3, rng)) {
            landedAil = AILMENTS[skill.ailment].label;
          }
        }
      }
      if (skill.buff) addBuff(actor, skill.buff);
      if (skill.tauntTurns) actor.tauntTurns = Math.max(actor.tauntTurns, skill.tauntTurns);

      if (totalDmg === 0) {
        pushLog(run, 'info', `${actorLabel}[${skill.name}] 暗闇でミス`);
      } else {
        pushLog(run, anyCrit ? 'crit' : 'info', fitLine(
          `${actorLabel}[${skill.name}] ${targets.length === 1 ? '' : '計'}${totalDmg}`,
          [defeated > 0 ? `${defeated}撃破` : '', anyWeak ? '弱点' : '', landedAil, anyCrit ? '会心' : '', tag]
        ));
      }
    }
  } else {
    // Enemy action
    const useSkill = actor.skills.length > 0 && rng() < (actor.isBoss ? 0.65 : 0.42) && actor.ailments.silence === 0;
    const skill = useSkill
      ? actor.skills[Math.floor(rng() * actor.skills.length)]
      : { name: '通常攻撃', kind: actor.stats.int > actor.stats.atk * 1.15 ? 'mag' : 'phys', scope: 'single', element: actor.element, mult: 100 };

    const primary = pickAllyByFormationHate(run.party, rng);
    const targets = selectTargets(run.party, skill.scope, primary, rng);
    let totalDmg = 0;
    let landedAil = null;
    let koNames = [];

    for (const t of targets) {
      if (actor.ailments.blind > 0 && rng() < 0.3) continue;
      const { dmg } = calculateDamage(actor, t, skill, rng);
      t.hp = Math.max(0, t.hp - dmg);
      totalDmg += dmg;
      if (t.hp <= 0) {
        koNames.push(shortName(t));
      } else if (skill.ailment && tryInflictAilment(t, skill.ailment, skill.ailmentChance || 0.3, rng)) {
        landedAil = AILMENTS[skill.ailment].label;
      }
    }

    if (totalDmg === 0) {
      pushLog(run, 'info', `${shortName(actor)}の攻撃を回避`);
    } else {
      const koText = koNames.length === 0 ? '' : `${koNames.length === 1 ? koNames[0] : `${koNames.length}名`}倒れる`;
      const hit = targets.length === 1 ? `${shortName(targets[0])}に${totalDmg}` : `${targets.length}名に計${totalDmg}`;
      pushLog(run, 'dmg', fitLine(`${shortName(actor)}[${skill.name}] ${hit}`, [koText, landedAil]));
    }
  }

  applyEndOfTurnEffects(actor, run);
  concludeBattleIfEnded(run, dungeon, rng);
}

function concludeBattleIfEnded(run, dungeon, rng) {
  const livingParty = run.party.filter((u) => u.hp > 0);
  const livingEnemies = run.enemies.filter((u) => u.hp > 0);
  if (livingParty.length === 0 || livingEnemies.length === 0) {
    concludeBattle(run, dungeon, rng);
  }
}

function addMaterialLoot(run, matId, qty) {
  run.loot.materials[matId] = (run.loot.materials[matId] || 0) + qty;
}

function concludeBattle(run, dungeon, rng) {
  const livingParty = run.party.filter((u) => u.hp > 0);
  if (livingParty.length === 0) {
    run.inBattle = false;
    run.status = 'ready';
    run.result = 'defeat';
    run.enemies = [];
    pushLog(run, 'boss', '全滅：途中までの獲得分を持ち帰ります');
    return;
  }

  // Victory!
  const wasBoss = run.isBossFight;
  const enemyCount = run.enemies.length;
  run.inBattle = false;
  run.enemies = [];
  run.roundQueue = [];

  // Post-battle recovery ONLY for adventurers with postHpPct / postSpFlat passives
  for (const u of livingParty) {
    if (u.effects && u.effects.postHpPct > 0) {
      const rec = Math.max(1, Math.round(u.maxHp * (u.effects.postHpPct / 100)));
      u.hp = Math.min(u.maxHp, u.hp + rec);
    }
    if (u.effects && u.effects.postSpFlat > 0) {
      u.sp = Math.min(u.maxSp, u.sp + Math.round(u.effects.postSpFlat));
    }
    // Clear temporary buffs after combat (keep HP/SP across run)
    u.buffs = [];
    u.tauntTurns = 0;
  }

  if (wasBoss) {
    const bossGold = Math.round(dungeon.goldBase * (0.48 + rng() * 0.14));
    const bossExp = Math.round(dungeon.expBase * 0.52);
    run.loot.gold += bossGold;
    run.loot.exp += bossExp;

    // Guaranteed materials + high chance Skill Book drop from Boss!
    for (const matId of dungeon.mats) {
      addMaterialLoot(run, matId, 1 + (rng() < 0.55 ? 1 : 0));
    }
    if (rng() < 0.85) {
      const book = createDroppedSkillBook(dungeon.id, ++run.bookDropSeq, rng);
      run.loot.books.push(book);
      const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
      pushLog(run, 'loot', `スキル書「${arch ? arch.name : '記録書'}」を入手`);
    }

    run.progress = 100;
    run.status = 'ready';
    run.result = 'clear';
    pushLog(run, 'heal', `BOSS撃破・踏破完了! +${bossGold}G EXP+${bossExp}`);
  } else {
    const g = Math.round(dungeon.goldBase * (0.12 + enemyCount * 0.035) * (0.85 + rng() * 0.3));
    const e = Math.round(dungeon.expBase * (0.14 + enemyCount * 0.03));
    run.loot.gold += g;
    run.loot.exp += e;

    const matId = dungeon.mats[Math.floor(rng() * dungeon.mats.length)];
    pushLog(run, 'loot', `勝利 +${g}G EXP+${e}`);
    if (rng() < 0.65) {
      addMaterialLoot(run, matId, 1);
      const m = MATERIAL_BY_ID.get(matId);
      if (m) pushLog(run, 'loot', `${m.name}×1 を入手`);
    }
    if (rng() < 0.22) {
      const book = createDroppedSkillBook(dungeon.id, ++run.bookDropSeq, rng);
      run.loot.books.push(book);
      const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
      pushLog(run, 'loot', `スキル書「${arch ? arch.name : '記録書'}」を入手`);
    }
  }
}

function executeExplorationBeat(run, dungeon, rng) {
  // Progress climbs smoothly over the run's 90-120s target duration
  const timeRatio = Math.min(1, run.elapsedSec / run.targetDurationSec);
  const targetProgress = Math.min(84, Math.round(timeRatio * 96));
  run.progress = Math.max(run.progress + 3, targetProgress);

  // Trigger standalone Boss ONCE when reaching ~82% progress (or near target time)
  if (!run.bossSpawned && (run.progress >= 82 || run.elapsedSec >= run.targetDurationSec * 0.78)) {
    run.progress = 84;
    spawnBossEncounter(run, dungeon);
    return;
  }

  // Random non-WAVE road event: normal encounter / material gather / gold stash
  const roll = rng();
  if (roll < 0.56) {
    spawnNormalEncounter(run, dungeon, rng);
  } else if (roll < 0.84) {
    const matId = dungeon.mats[Math.floor(rng() * dungeon.mats.length)];
    const qty = rng() < 0.35 ? 2 : 1;
    addMaterialLoot(run, matId, qty);
    const m = MATERIAL_BY_ID.get(matId);
    pushLog(run, 'loot', `探索発見：${m ? m.name : '素材'}×${qty} を回収`);
  } else {
    const g = Math.round(dungeon.goldBase * (0.1 + rng() * 0.1));
    run.loot.gold += g;
    pushLog(run, 'loot', `探索発見：放置金庫から ${g}G を回収`);
    if (rng() < 0.16) {
      const book = createDroppedSkillBook(dungeon.id, ++run.bookDropSeq, rng);
      run.loot.books.push(book);
      const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
      pushLog(run, 'loot', `スキル書「${arch ? arch.name : '記録書'}」を入手`);
    }
  }
}

export function createExpeditionRun(squadIndex, dungeonId, memberIds, state, nowMs) {
  const dungeon = DUNGEON_BY_ID.get(dungeonId);
  if (!dungeon) return null;

  const party = [];
  for (let i = 0; i < memberIds.length; i += 1) {
    const id = memberIds[i];
    if (!id) continue;
    const advState = state.adventurers[id];
    if (!advState) continue;
    const calc = computeAdventurerStats(advState, state);
    if (!calc) continue;
    party.push({
      id: advState.id,
      name: calc.def.name,
      element: calc.def.element,
      isAlly: true,
      isBoss: false,
      slotIndex: i,
      hp: calc.stats.hp,
      maxHp: calc.stats.hp,
      sp: calc.stats.sp,
      maxSp: calc.stats.sp,
      stats: { ...calc.stats },
      effects: { ...calc.effects },
      activeSkills: calc.activeSkills.map((a) => ({ ...a })),
      buffs: [],
      ailments: { poison: 0, burn: 0, shock: 0, blind: 0, silence: 0, bleed: 0 },
      ailImmunity: { poison: 0, burn: 0, shock: 0, blind: 0, silence: 0, bleed: 0 },
      tauntTurns: 0
    });
  }

  if (party.length === 0) return null;

  const seed = ((nowMs & 0xffffffff) ^ ((squadIndex + 1) * 2654435761)) >>> 0;
  const run = {
    squadIndex,
    dungeonId,
    status: 'running', // 'running' | 'ready'
    result: null,      // 'clear' | 'defeat'
    startedAt: nowMs,
    lastSimAt: nowMs,
    nextStepAt: nowMs + 1400,
    elapsedSec: 0,
    targetDurationSec: dungeon.durationSec, // 94-120s (1.5-2 min)
    progress: 0,
    bossSpawned: false,
    inBattle: false,
    isBossFight: false,
    roundNumber: 0,
    roundQueue: [],
    party,
    enemies: [],
    loot: { gold: 0, exp: 0, materials: Object.create(null), books: [] },
    kills: Object.create(null),
    logs: [],
    logSeq: 0,
    bookDropSeq: Math.floor(Math.random() * 10000),
    rngState: seed
  };

  pushLog(run, 'info', `「${dungeon.name}」へ出発`);
  return run;
}

export function isRunOvertime(run) {
  return Boolean(run && run.status === 'running' && run.elapsedSec > run.targetDurationSec);
}

/* Player calls the squad back from a stalemate: everything gathered so far is kept, the boss is not cleared. */
export function withdrawExpedition(run) {
  if (!isRunOvertime(run)) return false;
  run.inBattle = false;
  run.enemies = [];
  run.roundQueue = [];
  run.status = 'ready';
  run.result = 'withdraw';
  pushLog(run, 'boss', '引き上げ：途中までの獲得分を持ち帰ります');
  return true;
}

/* Advances a running expedition strictly up to real wall-clock nowMs.
   Safe both for live 60fps ticking AND catch-up after tab/app resume. */
export function advanceExpeditionTo(run, nowMs) {
  if (!run || run.status !== 'running') return false;
  const dungeon = DUNGEON_BY_ID.get(run.dungeonId);
  if (!dungeon) return false;

  let changed = false;
  let guard = 0;
  const rng = makeRng(run);

  while (run.status === 'running' && run.nextStepAt <= nowMs && guard < MAX_STEPS_PER_CALL) {
    guard += 1;
    run.lastSimAt = run.nextStepAt;
    run.elapsedSec = Math.max(0, (run.lastSimAt - run.startedAt) / 1000);

    if (run.inBattle) {
      executeOneCombatAction(run, dungeon, rng);
      // Pace combat cleanly: ~0.95s per action so logs are readable and runs sit at 90-120s
      run.nextStepAt += run.isBossFight ? 1050 : 920;
    } else {
      executeExplorationBeat(run, dungeon, rng);
      // Travel beat interval: ~4.2s between road events so full expedition lands around 95-115s
      run.nextStepAt += 4200;
    }
    changed = true;
  }

  // Continuously update smooth elapsedSec / visual road progress while traveling
  if (run.status === 'running') {
    const liveElapsed = Math.max(0, (nowMs - run.startedAt) / 1000);
    if (liveElapsed > run.elapsedSec) {
      run.elapsedSec = liveElapsed;
    }
  }

  return changed;
}
