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

// Past this many rounds both sides hit harder and harder, so two teams that out-heal each other still finish
const LONG_FIGHT_ROUND = 45;

const ELITE_CHANCE = 0.09;
const HAUL_BONUS_CAP = 100;

// Fights run until they are decided. One call only bounds its own work; the next tick picks up the rest.
const MAX_STEPS_PER_CALL = 4000;

/* Mulberry32 with its whole state kept on the run: the same trip plays out the same way
   whether it is watched live, caught up in one go or resumed from a save */
function makeRng(run) {
  return () => {
    run.rngState = (run.rngState + 0x6d2b79f5) >>> 0;
    const a = run.rngState;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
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
export const LOG_LINE_EM = 23;

export function textEm(text) {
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

function tryInflictAilment(actor, target, ailId, baseChance, rng) {
  if (!ailId || !AILMENTS[ailId] || target.hp <= 0) return false;
  if (target.ailments[ailId] > 0) return false; // no refreshing: it has to run out and leave its immunity turn
  if (target.ailImmunity[ailId] > 0) return false;
  const resist = (target.effects && target.effects.ailResistPct) ? target.effects.ailResistPct : 0;
  const bossResist = target.isBoss ? 30 : 0;
  const boost = 1 + ((actor.effects && actor.effects.ailChancePct) || 0) / 100;
  const chance = Math.max(0.05, baseChance * boost * Math.max(0.15, 1 - (resist + bossResist) / 100));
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
  // A plain attack is always on the table: it beats repeating a buff that is still running
  let best = null;
  let bestScore = 68 * Math.max(...livingEnemies.map((e) => getElementMultiplier(normalAtk.element, e.element)));

  for (const entry of usable) {
    const s = entry.data;
    if (s.kind === 'heal') continue;

    let score = 0;
    if (s.kind === 'buff') {
      const alreadyTaunt = s.tauntTurns && actor.tauntTurns > 0;
      const alreadyBuffed = s.buff && actor.buffs.some((b) => b.stat === s.buff.stat && b.pct >= s.buff.pct && b.turns > 1);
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

/* Go for whoever takes extra damage from this skill, then whoever is closest to falling */
function pickEnemyTarget(living, skill, rng) {
  let best = null;
  let bestKey = -Infinity;
  for (const e of living) {
    const key = getElementMultiplier(skill.element, e.element) * 2 - e.hp / e.maxHp + rng() * 0.35;
    if (key > bestKey) {
      bestKey = key;
      best = e;
    }
  }
  return best;
}

function longFightMult(run) {
  return 1 + Math.max(0, run.roundNumber - LONG_FIGHT_ROUND) * 0.04;
}

function calculateDamage(actor, target, skill, rng, pace = 1) {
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
  const dmg = Math.max(1, Math.round(rawBase * multRatio * elMult * mod * defMod * critMult * variance * pace));

  return { dmg, isCrit, elMult };
}

const ELITE_SCALE = Object.freeze({ hp: 2.8, atk: 1.22, int: 1.22, def: 1.08, res: 1.08, spd: 1.12 });

export function buildEnemyUnit(template, isBoss, slotIndex, isElite = false) {
  const s = { ...template.stats };
  if (isElite) {
    for (const key of Object.keys(ELITE_SCALE)) s[key] = Math.round(s[key] * ELITE_SCALE[key]);
  }
  return {
    id: `${template.id}_${slotIndex}`,
    templateId: template.id,
    name: template.name,
    element: template.element,
    isAlly: false,
    isBoss,
    isElite,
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

function startBattle(run, enemies, isBossFight) {
  run.enemies = enemies;
  run.inBattle = true;
  run.isBossFight = isBossFight;
  run.roundQueue = [];
  run.roundNumber = 0;
}

function spawnNormalEncounter(run, dungeon, rng) {
  if (rng() < ELITE_CHANCE) {
    const tpl = dungeon.normals[Math.floor(rng() * dungeon.normals.length)];
    startBattle(run, [buildEnemyUnit(tpl, false, 0, true)], false);
    pushLog(run, 'boss', `強個体：${tpl.name}`);
    return;
  }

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
  startBattle(run, enemies, false);
  const listLabel = count === 1 ? enemies[0].name : `${enemies[0].name} 他${count - 1}体`;
  pushLog(run, 'info', `遭遇：${listLabel}`);
}

function spawnBossEncounter(run, dungeon) {
  const bossUnit = buildEnemyUnit(dungeon.boss, true, 0);
  startBattle(run, [bossUnit], true);
  run.bossSpawned = true;
  pushLog(run, 'boss', `ボス「${bossUnit.name}」出現`);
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
  if (run.roundNumber === LONG_FIGHT_ROUND + 1) pushLog(run, 'boss', '長期戦：互いの攻撃が激しくなる');
}

/* Every way an enemy can fall goes through here, so damage over time counts as a kill as well */
function creditKill(run, enemy) {
  run.kills[enemy.templateId] = (run.kills[enemy.templateId] || 0) + 1;
  if (enemy.isElite) run.eliteKills += 1;
}

function tallyOf(run, unit) {
  if (!run.tally[unit.id]) run.tally[unit.id] = { dealt: 0, healed: 0, taken: 0, kills: 0 };
  return run.tally[unit.id];
}

/* Once per run, an adventurer with this passive is left standing at 1 HP */
function holdOn(run, unit) {
  if (unit.hp > 0 || !unit.isAlly || unit.gutsUsed || !(unit.effects.guts >= 1)) return false;
  unit.hp = 1;
  unit.gutsUsed = true;
  pushLog(run, 'crit', `${shortName(unit)} 踏みとどまった`);
  return true;
}

function sufferDot(run, unit, label, ratio) {
  const dmg = Math.max(1, Math.round(unit.maxHp * ratio));
  unit.hp = Math.max(0, unit.hp - dmg);
  pushLog(run, 'ail', `${shortName(unit)} ${label} -${dmg}`);
  if (unit.isAlly) tallyOf(run, unit).taken += dmg;
  if (unit.hp > 0 || holdOn(run, unit)) return;
  if (!unit.isAlly) creditKill(run, unit);
  pushLog(run, 'dmg', `${shortName(unit)} ${unit.isAlly ? '戦闘不能' : 'は力尽きた'}`);
}

function applyEndOfTurnEffects(unit, run) {
  if (unit.hp <= 0) return;

  // Bleed triggered on acting was handled; Poison & Burn at turn end
  if (unit.ailments.poison > 0) sufferDot(run, unit, '毒', 0.07);
  if (unit.hp > 0 && unit.ailments.burn > 0) sufferDot(run, unit, '火傷', 0.05);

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
    sufferDot(run, actor, '出血', 0.06);
    if (actor.hp <= 0) {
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
        const before = t.hp;
        t.hp = Math.min(t.maxHp, t.hp + baseHeal);
        tallyOf(run, actor).healed += t.hp - before;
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
      const primary = pickEnemyTarget(livingEnemies, skill, rng);
      const targets = selectTargets(run.enemies, skill.scope, primary, rng);
      let totalDmg = 0;
      let anyCrit = false;
      let anyWeak = false;
      let defeated = 0;
      let landedAil = null;

      for (const t of targets) {
        if (actor.ailments.blind > 0 && rng() < 0.3) continue;
        const { dmg, isCrit, elMult } = calculateDamage(actor, t, skill, rng, longFightMult(run));
        tallyOf(run, actor).dealt += Math.min(dmg, t.hp);
        t.hp = Math.max(0, t.hp - dmg);
        totalDmg += dmg;
        if (isCrit) anyCrit = true;
        if (elMult > 1.0) anyWeak = true;
        if (t.hp <= 0) {
          defeated += 1;
          creditKill(run, t);
          tallyOf(run, actor).kills += 1;
        } else {
          if (skill.debuff) addBuff(t, skill.debuff);
          if (skill.ailment && tryInflictAilment(actor, t, skill.ailment, skill.ailmentChance || 0.3, rng)) {
            landedAil = AILMENTS[skill.ailment].label;
          }
        }
      }
      if (totalDmg > 0 && actor.effects.drainPct > 0) {
        const drained = Math.min(Math.round(totalDmg * actor.effects.drainPct / 100), Math.round(actor.maxHp * 0.15), actor.maxHp - actor.hp);
        actor.hp += drained;
        tallyOf(run, actor).healed += drained;
      }
      if (defeated > 0 && actor.effects.killSpFlat > 0) {
        actor.sp = Math.min(actor.maxSp, actor.sp + Math.round(actor.effects.killSpFlat * defeated));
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
    const felled = [];

    for (const t of targets) {
      if (actor.ailments.blind > 0 && rng() < 0.3) continue;
      const { dmg } = calculateDamage(actor, t, skill, rng, longFightMult(run));
      t.hp = Math.max(0, t.hp - dmg);
      totalDmg += dmg;
      tallyOf(run, t).taken += dmg;
      if (t.hp <= 0) {
        felled.push(t);
      } else if (skill.ailment && tryInflictAilment(actor, t, skill.ailment, skill.ailmentChance || 0.3, rng)) {
        landedAil = AILMENTS[skill.ailment].label;
      }
    }

    if (totalDmg === 0) {
      pushLog(run, 'info', `${shortName(actor)}の攻撃を回避`);
    } else {
      const koNames = felled.filter((t) => !t.effects.guts || t.gutsUsed).map(shortName);
      const koText = koNames.length === 0 ? '' : `${koNames.length === 1 ? koNames[0] : `${koNames.length}名`}倒れる`;
      const hit = targets.length === 1 ? `${shortName(targets[0])}に${totalDmg}` : `${targets.length}名に計${totalDmg}`;
      pushLog(run, 'dmg', fitLine(`${shortName(actor)}[${skill.name}] ${hit}`, [koText, landedAil]));
      for (const t of felled) holdOn(run, t);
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

/* Gold and EXP pass through here: route bonus first, then what the party's own passives add */
function addGold(run, dungeon, amount) {
  const route = dungeon.bonus && dungeon.bonus.key === 'gold' ? dungeon.bonus.mult : 1;
  const got = Math.round(amount * route * (1 + run.haul.gold / 100));
  run.loot.gold += got;
  return got;
}

function addExp(run, dungeon, amount) {
  const route = dungeon.bonus && dungeon.bonus.key === 'exp' ? dungeon.bonus.mult : 1;
  const got = Math.round(amount * route * (1 + run.haul.exp / 100));
  run.loot.exp += got;
  return got;
}

function routeMult(dungeon, key) {
  return dungeon.bonus && dungeon.bonus.key === key ? dungeon.bonus.mult : 1;
}

function dropBook(run, dungeon, rng, chance) {
  if (rng() >= Math.min(1, chance * routeMult(dungeon, 'book'))) return;
  const book = createDroppedSkillBook(dungeon.id, ++run.bookDropSeq, rng);
  run.loot.books.push(book);
  const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
  pushLog(run, 'loot', `書「${arch ? arch.name : '記録書'}」を入手`);
}

function findMaterial(run, dungeon, rng, qty) {
  const matId = dungeon.mats[Math.floor(rng() * dungeon.mats.length)];
  const total = Math.round(qty * routeMult(dungeon, 'mat'));
  addMaterialLoot(run, matId, total);
  const m = MATERIAL_BY_ID.get(matId);
  pushLog(run, 'loot', `${m ? m.name : '素材'}×${total} を入手`);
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
  const wasElite = run.enemies.some((e) => e.isElite);
  const enemyCount = wasElite ? 4 : run.enemies.length;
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
    const bossGold = addGold(run, dungeon, dungeon.goldBase * (0.48 + rng() * 0.14));
    const bossExp = addExp(run, dungeon, dungeon.expBase * 0.52);

    // Guaranteed materials + high chance Skill Book drop from Boss!
    for (const matId of dungeon.mats) {
      addMaterialLoot(run, matId, Math.round((1 + (rng() < 0.55 ? 1 : 0)) * routeMult(dungeon, 'mat')));
    }
    dropBook(run, dungeon, rng, 0.85);

    run.progress = 100;
    run.status = 'ready';
    run.result = 'clear';
    pushLog(run, 'heal', `踏破完了 +${bossGold}G EXP+${bossExp}`);
  } else {
    const g = addGold(run, dungeon, dungeon.goldBase * (0.12 + enemyCount * 0.035) * (0.85 + rng() * 0.3) * (wasElite ? 1.6 : 1));
    const e = addExp(run, dungeon, dungeon.expBase * (0.14 + enemyCount * 0.03) * (wasElite ? 1.4 : 1));
    pushLog(run, 'loot', `勝利 +${g}G EXP+${e}`);
    if (wasElite) {
      findMaterial(run, dungeon, rng, 2);
      dropBook(run, dungeon, rng, 1);
    } else {
      if (rng() < 0.65) findMaterial(run, dungeon, rng, 1);
      dropBook(run, dungeon, rng, 0.2);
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

  // Random non-WAVE road event: a fight, something found, a hazard or a locked box
  const spot = dungeon.spots[Math.floor(rng() * dungeon.spots.length)];
  const roll = rng();
  if (roll < 0.58) {
    spawnNormalEncounter(run, dungeon, rng);
  } else if (roll < 0.76) {
    pushLog(run, 'info', `${spot}を探った`);
    findMaterial(run, dungeon, rng, rng() < 0.35 ? 2 : 1);
  } else if (roll < 0.87) {
    pushLog(run, 'info', `${spot}を探った`);
    const g = addGold(run, dungeon, dungeon.goldBase * (0.1 + rng() * 0.1));
    pushLog(run, 'loot', `${g}G を見つけた`);
    dropBook(run, dungeon, rng, 0.16);
  } else if (roll < 0.94) {
    springTrap(run, dungeon);
  } else {
    openLockedBox(run, dungeon, spot, rng);
  }
}

/* Hazards wear the party down but never finish anyone off */
function springTrap(run, dungeon) {
  for (const u of run.party) {
    if (u.hp <= 0) continue;
    const dmg = Math.min(u.hp - 1, Math.round(u.maxHp * 0.07));
    u.hp -= dmg;
    tallyOf(run, u).taken += dmg;
  }
  pushLog(run, 'dmg', `${dungeon.trap} 全員HP-7%`);
}

/* The quickest hands in the party work the lock */
function openLockedBox(run, dungeon, spot, rng) {
  const opener = run.party.filter((u) => u.hp > 0).sort((a, b) => b.stats.spd - a.stats.spd)[0];
  pushLog(run, 'info', `${spot}に鍵のかかった箱`);
  if (rng() < 0.7) {
    pushLog(run, 'crit', `${shortName(opener)}が鍵を開けた`);
    findMaterial(run, dungeon, rng, 3);
    dropBook(run, dungeon, rng, 0.45);
  } else {
    pushLog(run, 'info', `${shortName(opener)}でも開かなかった`);
  }
}

/* Gold / EXP passives add up across the party and are fixed at departure */
export function haulBonusOf(party) {
  const sum = (key) => Math.min(HAUL_BONUS_CAP, Math.round(party.reduce((acc, u) => acc + (u.effects[key] || 0), 0)));
  return { gold: sum('goldPct'), exp: sum('expPct') };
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
      tauntTurns: 0,
      gutsUsed: false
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
    eliteKills: 0,
    tally: Object.create(null),
    haul: haulBonusOf(party),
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

  // The device clock was turned back while the squad was out: carry on from now instead of waiting to catch up
  if (run.nextStepAt - nowMs > 60_000) {
    const shift = run.nextStepAt - nowMs - 1000;
    run.nextStepAt -= shift;
    run.startedAt -= shift;
  }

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
