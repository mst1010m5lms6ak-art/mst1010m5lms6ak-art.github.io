// 60fps Deterministic Real-Time ATB/CT Auto-Battle Engine
// Supports: Multiple Waves, Solo Boss Final Wave (WAVE+1), Real-Time Unit States, Fixed-Width Log,
// Detailed DPS Meter, Unique Abilities, Passives, Crests, Tattoos, Set 3-Piece Effects, Pet Skills, and Exact Replay!

import {
  BALANCE,
  getElementMultiplier,
  STATUS_META,
  RARITY_META
} from '../config/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { ENEMY_MAP } from '../data/enemies.js';
import { PET_MAP } from '../data/pets.js';
import { EQUIP_SETS } from '../data/equipment.js';
import { computeCharacterBuild, evaluateSynergies } from '../core/state.js';
import { createRng } from '../core/rng.js';
import { chooseBestAction } from './ai.js';

function clone(obj) {
  return JSON.parse(JSON.stringify(obj));
}

function fmtShortNum(n) {
  const v = Math.round(Math.abs(n));
  if (v >= 100000000) return `${(v / 100000000).toFixed(2)}億`;
  if (v >= 10000) return `${(v / 10000).toFixed(1)}万`;
  return v.toLocaleString('ja-JP');
}

export function buildAllyUnitSnapshot(state, charId, partyIds, petId) {
  const b = computeCharacterBuild(state, charId, partyIds, petId);
  if (!b) return null;
  return {
    id: b.def.id,
    name: b.def.name,
    rarity: b.def.rarity,
    element: b.def.element,
    race: b.def.race,
    role: b.def.role,
    isEnemy: false,
    isBoss: false,
    stats: b.stats,
    mods: b.mods,
    skills: b.def.skills,
    unique: b.def.unique,
    gate: b.prog.gate,
    synergies: b.activeSynergies.map((s) => ({ id: s.id, tier: s.tier }))
  };
}

export function buildEnemyUnitSnapshot(enemyId, scale, isBossOverride = false) {
  const def = ENEMY_MAP[enemyId];
  if (!def) return null;
  const s = Math.max(0.4, scale || 1);
  return {
    id: def.id,
    name: def.name,
    element: def.element,
    race: def.race,
    role: def.role,
    isEnemy: true,
    isBoss: Boolean(def.isBoss || isBossOverride),
    stats: {
      hp: Math.round(def.base.hp * s),
      atk: Math.round(def.base.atk * Math.pow(s, 0.96)),
      def: Math.round(def.base.def * Math.pow(s, 0.86)),
      spd: Math.round(def.base.spd * (0.94 + Math.min(0.24, s * 0.04))),
      crit: def.base.crit || 10,
      critDmg: 1.48,
      effHit: def.base.effHit || 12,
      effRes: def.base.effRes || 12
    },
    mods: {},
    skills: def.skills.map((sk, idx) => ({ ...sk, slot: idx + 1 })),
    unique: null,
    gate: 0,
    synergies: []
  };
}

// Build Arena Opponent Party Snapshot (Uses real Character skills & Pet!)
export function buildArenaOpponentWave(opp) {
  const units = opp.chars.map((cid) => {
    const def = CHARACTER_MAP[cid];
    const rar = RARITY_META[def.rarity];
    const s = opp.statScale || 1;
    const setDef = EQUIP_SETS[opp.equipSetId];
    return {
      id: def.id,
      name: def.name,
      rarity: def.rarity,
      element: def.element,
      race: def.race,
      role: def.role,
      isEnemy: true,
      isBoss: false,
      stats: {
        hp: Math.round(def.base.hp * rar.statMult * s * 1.05),
        atk: Math.round(def.base.atk * rar.statMult * s * 0.96),
        def: Math.round(def.base.def * rar.statMult * s * 0.98),
        spd: Math.round(def.base.spd * (0.96 + Math.min(0.14, s * 0.04))),
        crit: def.base.crit,
        critDmg: def.base.critDmg,
        effHit: def.base.effHit,
        effRes: def.base.effRes
      },
      mods: { setEffects: setDef ? [setDef.bonus3] : [] },
      skills: def.skills,
      unique: def.unique,
      gate: Math.min(7, Math.floor(s * 2)),
      synergies: (opp.synergies || []).map((sy) => ({ id: sy.id, tier: sy.tier }))
    };
  });
  return units;
}

export function buildStageWavesSnapshot(stage) {
  const waves = [];
  for (const waveIds of stage.waves || []) {
    const list = waveIds.map((eid) => buildEnemyUnitSnapshot(eid, stage.scale, false)).filter(Boolean);
    if (list.length > 0) waves.push(list);
  }
  // Boss stage strictly adds +1 final wave with 1 solo Boss!
  if (stage.isBoss && stage.bossId) {
    const boss = buildEnemyUnitSnapshot(stage.bossId, stage.scale, true);
    if (boss) waves.push([boss]);
  }
  return waves;
}

function hydrateUnit(snap, uid, carryHp = null) {
  const maxHp = snap.stats.hp;
  const startHp = carryHp !== null ? Math.max(1, Math.min(maxHp, carryHp)) : maxHp;
  return {
    uid,
    id: snap.id,
    name: snap.name,
    rarity: snap.rarity || null,
    element: snap.element,
    race: snap.race,
    role: snap.role,
    isEnemy: snap.isEnemy,
    isBoss: snap.isBoss,
    maxHp,
    hp: startHp,
    shield: 0,
    atk: snap.stats.atk,
    def: snap.stats.def,
    spd: snap.stats.spd,
    crit: snap.stats.crit,
    critDmg: snap.stats.critDmg,
    effHit: snap.stats.effHit,
    effRes: snap.stats.effRes,
    mods: clone(snap.mods || {}),
    skills: snap.skills || [],
    unique: snap.unique || null,
    gate: snap.gate || 0,
    synergies: snap.synergies || [],
    alive: startHp > 0,
    atb: 0,
    cooldowns: { 1: 0, 2: 0, 3: 0 },
    statuses: [], // [{ id, turns }]
    stateText: '待機',
    actionFlash: 0,
    hitFlash: 0,
    // Combat counters for unique abilities & passives
    turnsTaken: 0,
    hitsTaken: 0,
    killStacks: 0,
    powerStacks: 0,
    defStacks: 0,
    teamAtkStacks: 0,
    undyingUsed: false,
    crisisHealUsed: false,
    reviveUsed: false,
    lastLunarTick: 0,
    dps: {
      totalDmg: 0,
      bySkill: { 1: 0, 2: 0, 3: 0, extra: 0 },
      takenDmg: 0,
      healing: 0,
      shieldGiven: 0,
      ccCount: 0,
      hits: 0,
      crits: 0,
      kills: 0
    }
  };
}

export class BattleEngine {
  constructor(config) {
    // config: { seed, title, mode, partySnap, petSnap, wavesSnap, enemyPetSnap, maxTimeSec, bossCarryHp }
    this.seed = config.seed >>> 0;
    this.rng = createRng(this.seed);
    this.title = config.title || '戦闘';
    this.mode = config.mode || 'normal';
    this.doctrine = config.doctrine || 'balanced';
    this.maxTimeSec = config.maxTimeSec || 95;
    this.partySnap = clone(config.partySnap);
    this.petSnap = config.petSnap ? clone(config.petSnap) : null;
    this.enemyPetSnap = config.enemyPetSnap ? clone(config.enemyPetSnap) : null;
    this.wavesSnap = clone(config.wavesSnap);
    this.bossCarryHp = config.bossCarryHp ?? null;

    this.elapsed = 0;
    this.waveIndex = 0;
    this.totalWaves = this.wavesSnap.length;
    this.status = 'running'; // 'running' | 'victory' | 'defeat'
    this.actionLock = 0;
    this.waveLock = 0.25;
    this.actingUid = null;
    this.actingEntity = null;
    this.actionQueue = []; // Strict single-actor FIFO queue preventing simultaneous attacks
    this.petAtb = 0;
    this.enemyPetAtb = 0;
    this.logs = [];
    this.pendingEvents = [];
    this.logVersion = 0;
    this.statsVersion = 0;
    this.waveVersion = 0;

    this.allies = this.partySnap.map((s, i) => hydrateUnit(s, `a_${i}`));
    this.enemies = [];
    this.spawnWave(0, true);
  }

  emit(ev) {
    this.pendingEvents.push(ev);
  }

  consumeEvents() {
    if (this.pendingEvents.length === 0) return [];
    const out = this.pendingEvents;
    this.pendingEvents = [];
    return out;
  }

  pushLog(actorName, isEnemy, actionText, valueText = '', kind = 'dmg') {
    this.logs.push({
      timeSec: this.elapsed,
      actorName,
      isEnemy,
      actionText,
      valueText,
      kind
    });
    if (this.logs.length > 240) this.logs.shift();
    this.logVersion += 1;
  }

  hasStatus(unit, id) {
    return Array.isArray(unit && unit.statuses) && unit.statuses.some((s) => s.id === id && s.turns > 0);
  }

  hasPassive(unit, key) {
    return Array.isArray(unit && unit.skills) && unit.skills.some((s) => s.kind === 'passive' && s.passiveKey === key);
  }

  hasSynergy(units, synId) {
    return units.some((u) => u.synergies && u.synergies.some((s) => s.id === synId));
  }

  getSynergyTier(units, synId) {
    for (const u of units) {
      const f = (u.synergies || []).find((s) => s.id === synId);
      if (f) return f.tier || 1;
    }
    return 0;
  }

  addStatus(target, id, turns, source = null, force = false) {
    if (!target.alive || !STATUS_META[id]) return false;
    const meta = STATUS_META[id];
    if (meta.kind !== 'buff' && !force) {
      const hitChance = Math.max(0.25, Math.min(0.95, 0.72 + ((source ? source.effHit : 10) - target.effRes) * 0.008));
      if (this.rng() > hitChance) {
        if (source && source.unique && source.unique.id === 'uq_tetora') {
          source.effHit += source.mods.uniqueAwaken ? 50 : 35;
          if (source.mods.uniqueAwaken) source.atb = Math.min(100, source.atb + 25);
        }
        return false;
      }
    }
    const existing = target.statuses.find((s) => s.id === id);
    if (existing) {
      existing.turns = Math.max(existing.turns, turns);
    } else {
      target.statuses.push({ id, turns, sourceUid: source ? source.uid : null });
    }
    if (source && meta.kind === 'cc') {
      source.dps.ccCount += 1;
      if (source.unique && source.unique.id === 'uq_tina') {
        target.atb = Math.max(0, target.atb - (source.mods.uniqueAwaken ? 35 : 25));
        if (source.mods.uniqueAwaken) source.atb = Math.min(100, source.atb + 15);
      }
      if (source.unique && source.unique.id === 'uq_tetora' && source.mods.uniqueAwaken) {
        this.addStatus(target, 'defDown', 2, source, true);
      }
      if (source.unique && source.unique.id === 'uq_zefi' && source.mods.uniqueAwaken) {
        const team = source.isEnemy ? this.enemies : this.allies;
        team.forEach((u) => { if (u.alive) u.atb = Math.min(100, u.atb + 8); });
      }
    }
    this.updateUnitStateText(target);
    this.statsVersion += 1;
    return true;
  }

  addShield(target, amount, source = null) {
    if (!target.alive || amount <= 0) return;
    const val = Math.round(amount * (1 + ((source && source.mods.healPower) || 0)));
    target.shield = Math.min(target.maxHp * 0.85, target.shield + val);
    if (source) source.dps.shieldGiven += val;
    this.updateUnitStateText(target);
    this.statsVersion += 1;
  }

  applyHeal(target, amount, source = null) {
    if (!target.alive || amount <= 0) return 0;
    let mult = 1 + ((source && source.mods.healPower) || 0);
    if (this.hasStatus(target, 'healBlock')) mult *= 0.40;
    if (target.mods.healReceivedPenalty) mult *= (1 - target.mods.healReceivedPenalty);
    if (source && source.mods.activeCrest && source.mods.activeCrest.trigger === 'highHpMastery' && source.hp / source.maxHp >= 0.8) {
      mult *= 1.15;
    }
    const raw = Math.max(1, Math.round(amount * mult));
    const before = target.hp;
    target.hp = Math.min(target.maxHp, target.hp + raw);
    const healed = target.hp - before;
    const over = raw - healed;
    if (source) source.dps.healing += healed;

    // Seria unique: excess heal -> shield
    if (over > 0 && source && source.unique && source.unique.id === 'uq_seria') {
      const ratio = source.mods.uniqueAwaken ? 0.85 : 0.50;
      this.addShield(target, over * ratio, source);
      if (source.mods.uniqueAwaken) this.addStatus(target, 'defUp', 1, source, true);
    }
    // Serafu unique: heal reduces ally CD
    if (healed > 0 && source && source.unique && source.unique.id === 'uq_serafu') {
      const team = source.isEnemy ? this.enemies : this.allies;
      const alive = team.filter((u) => u.alive);
      if (source.mods.uniqueAwaken) {
        alive.forEach((u) => {
          u.cooldowns[2] = Math.max(0, (u.cooldowns[2] || 0) - 1);
          u.cooldowns[3] = Math.max(0, (u.cooldowns[3] || 0) - 1);
          this.addStatus(u, 'regen', 2, source, true);
        });
      } else {
        const top = alive.sort((a, b) => b.atk - a.atk)[0];
        if (top) {
          top.cooldowns[2] = Math.max(0, (top.cooldowns[2] || 0) - 1);
          top.cooldowns[3] = Math.max(0, (top.cooldowns[3] || 0) - 1);
        }
      }
    }
    // Aria unique: grant regen/atkUp
    if (healed > 0 && source && source.unique && source.unique.id === 'uq_aria') {
      this.addStatus(target, 'regen', source.mods.uniqueAwaken ? 2 : 1, source, true);
      if (source.mods.uniqueAwaken) this.addStatus(target, 'atkUp', 1, source, true);
    }
    if (healed > 0) this.statsVersion += 1;
    return healed;
  }

  cleanseUnit(target, count, source = null) {
    let removed = 0;
    for (let i = target.statuses.length - 1; i >= 0 && removed < count; i--) {
      const meta = STATUS_META[target.statuses[i].id];
      if (meta && meta.kind !== 'buff') {
        target.statuses.splice(i, 1);
        removed += 1;
      }
    }
    if (removed > 0 && source && source.unique && source.unique.id === 'uq_rapisu') {
      this.addStatus(target, 'atkUp', 2, source, true);
      if (source.mods.uniqueAwaken) {
        this.addStatus(target, 'spdUp', 2, source, true);
        this.applyHeal(target, target.maxHp * 0.10, source);
      }
    }
    this.updateUnitStateText(target);
    if (removed > 0) this.statsVersion += 1;
    return removed;
  }

  isUnitQueued(uid) {
    return this.actionQueue.some((q) => q.type === 'unit' && q.uid === uid);
  }

  updateUnitStateText(u) {
    if (!u.alive) { u.stateText = '戦闘不能'; return; }
    if (this.actingUid === u.uid) return;
    if (this.hasStatus(u, 'stun')) { u.stateText = '気絶中'; return; }
    if (this.hasStatus(u, 'freeze')) { u.stateText = '凍結中'; return; }
    if (this.isUnitQueued(u.uid)) { u.stateText = '行動待機'; return; }
    if (this.hasStatus(u, 'silence')) { u.stateText = '沈黙中'; return; }
    if (this.hasStatus(u, 'taunt')) { u.stateText = '挑発中'; return; }
    if (u.shield > 0) { u.stateText = '防壁'; return; }
    u.stateText = u.atb >= 78 ? '準備' : '待機';
  }

  spawnWave(idx, isInitial = false) {
    this.waveIndex = idx;
    this.waveVersion += 1;
    this.actionQueue = [];
    this.actingUid = null;
    this.actingEntity = null;
    this.actionLock = 0;
    const raw = this.wavesSnap[idx] || [];
    this.enemies = raw.map((s, i) => {
      const carry = (this.bossCarryHp !== null && s.isBoss) ? this.bossCarryHp : null;
      return hydrateUnit(s, `e_${idx}_${i}`, carry);
    });

    const isBossWave = this.enemies.length === 1 && this.enemies[0].isBoss;
    this.pushLog('領域', false, `WAVE ${idx + 1}/${this.totalWaves}`, isBossWave ? '首領出現' : `敵${this.enemies.length}体`, 'sys');
    this.emit({ type: isBossWave ? 'bossWave' : 'wave', wave: idx + 1 });

    // Apply wave-start effects to allies
    for (let ai = 0; ai < this.allies.length; ai++) {
      const u = this.allies[ai];
      if (!u.alive) continue;
      if (isInitial) {
        u.atb = Math.min(82, (u.mods.startAtb || 0) + (this.allies.length - ai) * 2.5 + this.rng() * 8);
        if (u.mods.activeCrest) {
          if (u.mods.activeCrest.trigger === 'battleStartAtkUp') this.addStatus(u, 'atkUp', 2, u, true);
          if (u.mods.activeCrest.trigger === 'battleStartShield') this.addShield(u, u.maxHp * 0.18, u);
        }
        if ((u.mods.setEffects || []).some((e) => e.startDoubleBuff)) {
          this.addStatus(u, 'atkUp', 2, u, true);
          this.addStatus(u, 'defUp', 2, u, true);
        }
        if (this.hasSynergy(this.allies, 'syn_god')) {
          this.addStatus(u, 'atkUp', 2, u, true);
        }
      } else {
        u.atb = Math.min(78, u.atb * 0.55 + 14);
      }
      if (u.mods.waveShieldPct) {
        this.addShield(u, u.maxHp * u.mods.waveShieldPct, u);
      }
      if (this.hasPassive(u, 'rapisu_auto_shield')) {
        const low = this.allies.filter((a) => a.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
        if (low) this.addShield(low, low.maxHp * 0.22, u);
      }
      if (this.hasPassive(u, 'kurou_opener_silence')) {
        const fastest = this.enemies.filter((e) => e.alive).sort((a, b) => b.spd - a.spd)[0];
        if (fastest && this.rng() < 0.85) this.addStatus(fastest, 'silence', 2, u);
      }
      this.updateUnitStateText(u);
    }

    for (let ei = 0; ei < this.enemies.length; ei++) {
      const e = this.enemies[ei];
      e.atb = Math.min(52, ei * 3 + this.rng() * 12);
      this.updateUnitStateText(e);
    }
    this.statsVersion += 1;
  }

  getEffectiveSpeed(u) {
    let spd = u.spd;
    if (this.hasStatus(u, 'spdUp')) spd *= 1.22;
    if (this.hasStatus(u, 'spdDown')) spd *= 0.75;
    if (u.unique && u.unique.id === 'uq_noa') {
      const foes = u.isEnemy ? this.allies : this.enemies;
      const debCnt = foes.filter((f) => f.alive).reduce((sum, f) => sum + f.statuses.filter((s) => STATUS_META[s.id].kind !== 'buff').length, 0);
      spd += Math.min(u.mods.uniqueAwaken ? 32 : 24, debCnt * (u.mods.uniqueAwaken ? 4 : 3));
    }
    return Math.max(35, spd);
  }

  dealDamage(actor, target, skill, multOverride = null, skillSlotTag = null) {
    if (!target.alive) return 0;
    const team = actor.isEnemy ? this.enemies : this.allies;
    const foes = actor.isEnemy ? this.allies : this.enemies;

    // Begarusu passive: intercept 35% of single-target damage on an ally
    let interceptUnit = null;
    if (skill.scope === 'single' && !target.isEnemy) {
      interceptUnit = foes.find((a) => a.alive && a !== target && this.hasPassive(a, 'begarusu_ally_intercept'));
    }

    let atk = actor.atk;
    if (this.hasStatus(actor, 'atkUp')) atk *= 1.25;
    if (this.hasStatus(actor, 'atkDown')) atk *= 0.75;
    if (actor.killStacks) atk *= (1 + actor.killStacks * (actor.mods.uniqueAwaken ? 0.18 : 0.12));
    if (actor.teamAtkStacks) atk *= (1 + actor.teamAtkStacks * 0.04);
    if (actor.unique && actor.unique.id === 'uq_ryuka' && actor.turnsTaken % 2 === 1) {
      atk *= actor.mods.uniqueAwaken ? 1.32 : 1.20;
    }
    if (actor.unique && actor.unique.id === 'uq_aruma' && actor.hp / actor.maxHp >= (actor.mods.uniqueAwaken ? 0.60 : 0.70)) {
      atk *= actor.mods.uniqueAwaken ? 1.25 : 1.15;
    }
    if (actor.unique && actor.unique.id === 'uq_kaguya') {
      atk *= (1 + actor.powerStacks * (actor.mods.uniqueAwaken ? 0.12 : 0.08));
    }

    let def = target.def;
    if (this.hasStatus(target, 'defUp')) def *= 1.30;
    if (this.hasStatus(target, 'defDown')) def *= 0.70;
    if (target.defStacks) def *= (1 + target.defStacks * 0.04);
    if (target.unique && target.unique.id === 'uq_garudo' && target.shield > 0) {
      def *= target.mods.uniqueAwaken ? 1.40 : 1.25;
    }
    if (target.unique && target.unique.id === 'uq_baruto') {
      const lost = 1 - target.hp / target.maxHp;
      def *= (1 + lost * (target.mods.uniqueAwaken ? 0.60 : 0.40));
    }
    if (target.unique && target.unique.id === 'uq_ryuka' && target.turnsTaken % 2 === 0) {
      def *= target.mods.uniqueAwaken ? 1.45 : 1.30;
    }

    let pen = (actor.mods.defPen || 0) + (skill.ignoreDef || 0);
    if (actor.unique && actor.unique.id === 'uq_aruma' && actor.hp / actor.maxHp >= 0.7) pen += actor.mods.uniqueAwaken ? 0.32 : 0.22;
    if (actor.unique && actor.unique.id === 'uq_varu' && actor.mods.uniqueAwaken && actor.powerStacks >= 6) pen += 0.20;
    pen = Math.min(0.80, pen);

    const effDef = def * (1 - pen);
    const mitigation = 260 / (260 + effDef);

    let mult = multOverride !== null ? multOverride : (skill.mult || 1);
    if (skill.slot <= 2 && actor.mods.skill12Bonus) mult *= (1 + actor.mods.skill12Bonus);
    if (skill.slot === 3 && actor.mods.skill3Bonus) mult *= (1 + actor.mods.skill3Bonus);
    if (actor.mods.skillMultBonus) mult *= (1 + actor.mods.skillMultBonus);
    if (skill.scope === 'single') mult *= (1 + (actor.mods.singleSkillBonus || 0) - (actor.mods.singleSkillPenalty || 0));
    if (skill.scope === 'range' || skill.scope === 'all') mult *= (1 + (actor.mods.aoeSkillBonus || 0) - (actor.mods.aoeSkillPenalty || 0));
    if ((actor.mods.setEffects || []).some((e) => e.skill23Bonus) && skill.slot >= 2) mult *= 1.20;

    // Solaris unique: speed advantage skill bonus
    const solaris = team.find((u) => u.alive && u.unique && u.unique.id === 'uq_sorarisu');
    if (solaris) {
      const avgEnemySpd = foes.filter((f) => f.alive).reduce((s, f) => s + f.spd, 0) / Math.max(1, foes.filter((f) => f.alive).length);
      if (actor.spd > avgEnemySpd) mult *= solaris.mods.uniqueAwaken ? 1.30 : 1.18;
    }

    let baseRaw = skill.scaleDef
      ? atk * Math.max(0.4, mult - skill.scaleDef) + actor.def * skill.scaleDef
      : atk * mult;

    // Elemental advantage
    let elem = getElementMultiplier(actor.element, target.element);
    if (elem > 1 && actor.mods.elemAdvBonus) elem += actor.mods.elemAdvBonus;

    // Conditional damage multipliers
    let dmgMod = 1 + (actor.mods.dmgMult || 0);
    if (actor.mods.lowHpDmgBonus && actor.hp / actor.maxHp < 0.5) dmgMod += actor.mods.lowHpDmgBonus;
    if (actor.mods.executeBonus && target.hp / target.maxHp <= 0.4) dmgMod += actor.mods.executeBonus;
    if (actor.mods.bossDmgBonus && target.isBoss) dmgMod += actor.mods.bossDmgBonus;
    if (skill.bonusVsStatus && this.hasStatus(target, skill.bonusVsStatus)) dmgMod += skill.bonusMult || 0.35;
    if (skill.bonusPerDebuff) {
      const dc = target.statuses.filter((s) => STATUS_META[s.id].kind !== 'buff').length;
      dmgMod += dc * skill.bonusPerDebuff;
    }
    const targetDebuffs = target.statuses.filter((s) => STATUS_META[s.id].kind !== 'buff').length;
    if (targetDebuffs > 0) {
      if (actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'bonusVsDebuffed') dmgMod += 0.18;
      if ((actor.mods.setEffects || []).some((e) => e.vsDebuffDmg)) dmgMod += 0.20;
      if ((actor.mods.setEffects || []).some((e) => e.perDebuffDmg)) dmgMod += Math.min(0.32, targetDebuffs * 0.08);
      if (this.hasSynergy(team, 'syn_dark')) dmgMod += this.getSynergyTier(team, 'syn_dark') === 2 ? 0.26 : 0.12;
      if (this.hasSynergy(team, 'syn_lockdown')) dmgMod += 0.16;
    }
    if (this.hasStatus(target, 'burn')) {
      if ((actor.mods.setEffects || []).some((e) => e.vsBurnDmg)) dmgMod += 0.15;
      if (this.getSynergyTier(team, 'syn_fire') === 2) dmgMod += 0.20;
    }
    if (actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'highHpMastery' && actor.hp / actor.maxHp >= 0.8) dmgMod += 0.20;
    if (actor.unique && actor.unique.id === 'uq_varu') dmgMod += actor.powerStacks * (actor.mods.uniqueAwaken ? 0.11 : 0.09);

    // Mikoto unique: team >=4 buffs
    const mikoto = team.find((u) => u.alive && u.unique && u.unique.id === 'uq_mikoto');
    if (mikoto) {
      const totalBuffs = team.filter((u) => u.alive).reduce((s, u) => s + u.statuses.filter((st) => STATUS_META[st.id].kind === 'buff').length, 0);
      if (totalBuffs >= 4) dmgMod += mikoto.mods.uniqueAwaken ? 0.26 : 0.16;
    }
    // Shion unique: CC'd target bonus
    const shion = team.find((u) => u.alive && u.unique && u.unique.id === 'uq_shion');
    if (shion && (this.hasStatus(target, 'stun') || this.hasStatus(target, 'silence') || this.hasStatus(target, 'freeze'))) {
      dmgMod += shion.mods.uniqueAwaken ? 0.24 : 0.14;
      if (shion.mods.uniqueAwaken) shion.atb = Math.min(100, shion.atb + 8);
    }

    // Target incoming modifiers
    let takenMod = 1 + (target.mods.dmgTakenMult || 0) - (target.mods.dmgReduce || 0);
    if (this.hasStatus(target, 'guard')) takenMod -= 0.28;
    if (this.hasStatus(target, 'fragile')) takenMod += 0.22;
    if (this.hasStatus(target, 'freeze')) takenMod += 0.15;
    if (target.unique && target.unique.id === 'uq_kurou' && (this.hasStatus(actor, 'stun') || this.hasStatus(actor, 'silence'))) {
      takenMod -= target.mods.uniqueAwaken ? 0.40 : 0.30;
    }
    // Oruka unique: reduce AoE dmg while taunting
    if (skill.scope !== 'single') {
      const oruka = foes.find((u) => u.alive && u.unique && u.unique.id === 'uq_oruka' && this.hasStatus(u, 'taunt'));
      if (oruka) takenMod -= oruka.mods.uniqueAwaken ? 0.35 : 0.22;
    }
    takenMod = Math.max(0.25, takenMod);

    // Crit roll
    let critRate = actor.mods.noCrit ? 0 : actor.crit;
    if (this.hasStatus(actor, 'critUp')) critRate += 25;
    if (actor.unique && actor.unique.id === 'uq_hakuro' && actor.spd > target.spd) critRate += actor.mods.uniqueAwaken ? 28 : 18;
    if (targetDebuffs > 0 && team.some((u) => u.alive && u.unique && u.unique.id === 'uq_zeno')) {
      const zeno = team.find((u) => u.alive && u.unique && u.unique.id === 'uq_zeno');
      critRate += zeno.mods.uniqueAwaken ? 24 : 15;
    }
    const isCrit = !actor.mods.noCrit && this.rng() * 100 < critRate;
    const critMult = isCrit ? actor.critDmg : 1.0;

    const variance = 0.94 + this.rng() * 0.12;
    let finalDmg = Math.max(12, Math.round(baseRaw * mitigation * elem * Math.max(0.3, dmgMod) * takenMod * critMult * variance));

    // Apply Begarusu intercept
    if (interceptUnit) {
      const split = Math.round(finalDmg * 0.35);
      finalDmg -= split;
      this.applyHpDamage(interceptUnit, split, actor);
      this.onUnitDamaged(interceptUnit, actor, split, true);
    }

    this.applyHpDamage(target, finalDmg, actor);

    // Record DPS stats
    actor.dps.totalDmg += finalDmg;
    const tag = skillSlotTag || (skill.slot >= 1 && skill.slot <= 3 ? skill.slot : 'extra');
    actor.dps.bySkill[tag] = (actor.dps.bySkill[tag] || 0) + finalDmg;
    actor.dps.hits += 1;
    if (isCrit) actor.dps.crits += 1;

    // Lifesteal + Auru vamp aura
    let ls = actor.mods.lifesteal || 0;
    if (targetDebuffs > 0 && team.some((u) => u.alive && this.hasPassive(u, 'auru_vamp_aura'))) ls += 0.08;
    if (ls > 0) this.applyHeal(actor, finalDmg * ls, actor);

    // Crit triggers (Crest surge, Wind 4 synergy, Kain follow-up, Raid Flame 3pc)
    if (isCrit) {
      if (actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'critAtbBoost') actor.atb = Math.min(100, actor.atb + 14);
      if (this.getSynergyTier(team, 'syn_wind') === 2) actor.atb = Math.min(100, actor.atb + 8);
      if (skillSlotTag !== 'extra' && target.alive && actor.unique && actor.unique.id === 'uq_kain') {
        const ch = actor.mods.uniqueAwaken ? 0.60 : 0.35;
        if (this.rng() < ch) {
          this.dealDamage(actor, target, { name: '紅刃追撃', scope: 'single', mult: actor.mods.uniqueAwaken ? 0.90 : 0.65 }, null, 'extra');
          if (actor.mods.uniqueAwaken) this.addStatus(actor, 'critUp', 1, actor, true);
        }
      }
      if (skillSlotTag !== 'extra' && target.alive && (actor.mods.setEffects || []).some((e) => e.critFollowUp)) {
        this.dealDamage(actor, target, { name: '災竜追撃', scope: 'single', mult: 0.35 }, null, 'extra');
      }
    }

    // On-hit status triggers (Crest hex, Fire synergy, Ember 3pc, Noa spread)
    if (target.alive && skillSlotTag !== 'extra') {
      if (actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'hitDefDown' && this.rng() < 0.30) {
        this.addStatus(target, 'defDown', 2, actor);
      }
      if (actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'skillBurn' && skill.slot >= 2) {
        this.addStatus(target, 'burn', 2, actor);
      }
      if (((actor.mods.setEffects || []).some((e) => e.hitBurnChance) && this.rng() < 0.20) || (this.hasSynergy(team, 'syn_fire') && this.rng() < 0.15)) {
        this.addStatus(target, 'burn', 2, actor);
      }
      if (this.hasPassive(actor, 'noa_spread') && targetDebuffs > 0) {
        const other = foes.find((f) => f.alive && f !== target);
        if (other) this.addStatus(other, 'poison', 2, actor);
      }
    }

    // DoT detonation (Kaguya S3 / Tower Flame Boss)
    if (skill.detonateDot && target.alive) {
      const dots = target.statuses.filter((s) => s.id === 'burn' || s.id === 'poison');
      if (dots.length > 0) {
        const burst = Math.round(target.maxHp * 0.085 * dots.length);
        this.applyHpDamage(target, burst, actor);
        actor.dps.totalDmg += burst;
        actor.dps.bySkill.extra += burst;
        if (actor.unique && actor.unique.id === 'uq_kaguya') {
          actor.powerStacks = Math.min(actor.mods.uniqueAwaken ? 6 : 5, actor.powerStacks + 1);
        }
      }
    }

    this.onUnitDamaged(target, actor, finalDmg, skillSlotTag === 'extra');
    this.emit({ type: isCrit ? 'crit' : 'hit', targetUid: target.uid, element: actor.element, amount: finalDmg });
    return { dmg: finalDmg, isCrit };
  }

  applyHpDamage(target, amount, attacker) {
    if (!target.alive) return;
    let rem = Math.max(0, Math.round(amount));
    target.dps.takenDmg += rem;
    target.hitFlash = 0.20;

    const hadShield = target.shield > 0;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, rem);
      target.shield -= absorbed;
      rem -= absorbed;
      if (hadShield && target.shield <= 0) {
        // Iris unique: shield broken -> ATB boost
        const team = target.isEnemy ? this.enemies : this.allies;
        const iris = team.find((u) => u.alive && u.unique && u.unique.id === 'uq_irisu');
        if (iris) {
          target.atb = Math.min(100, target.atb + (iris.mods.uniqueAwaken ? 22 : 14));
          if (iris.mods.uniqueAwaken) this.applyHeal(target, target.maxHp * 0.08, iris);
        }
      }
    }

    if (rem > 0 || hadShield) this.statsVersion += 1;
    target.hp -= rem;
    if (target.hp <= 0) {
      // Zorugu unique: undying once
      if (target.unique && target.unique.id === 'uq_zorugu' && !target.undyingUsed) {
        target.undyingUsed = true;
        target.hp = Math.max(1, target.mods.uniqueAwaken ? Math.round(target.maxHp * 0.25) : 1);
        this.addShield(target, target.maxHp * (target.mods.uniqueAwaken ? 0.40 : 0.30), target);
        if (target.mods.uniqueAwaken) this.addStatus(target, 'counter', 2, target, true);
        this.pushLog(target.name, target.isEnemy, '不沈の巨体', 'HP1耐え', 'sys');
        return;
      }

      // Serafu passive: revive ally once
      const team = target.isEnemy ? this.enemies : this.allies;
      const serafu = team.find((u) => u.alive && this.hasPassive(u, 'serafu_revive_once') && !u.reviveUsed);
      if (serafu) {
        serafu.reviveUsed = true;
        target.hp = Math.round(target.maxHp * 0.55);
        this.addShield(target, target.maxHp * 0.20, serafu);
        this.pushLog(serafu.name, serafu.isEnemy, '不滅の翼', `${target.name}蘇生`, 'heal');
        this.emit({ type: 'heal', targetUid: target.uid });
        return;
      }

      target.hp = 0;
      target.alive = false;
      target.statuses = [];
      target.shield = 0;
      this.updateUnitStateText(target);
      this.emit({ type: 'death', targetUid: target.uid });

      if (attacker) {
        attacker.dps.kills += 1;
        if (attacker.unique && attacker.unique.id === 'uq_ren') {
          attacker.killStacks = Math.min(attacker.mods.uniqueAwaken ? 4 : 3, attacker.killStacks + 1);
          attacker.atb = Math.min(100, attacker.atb + (attacker.mods.uniqueAwaken ? 35 : 20));
          if (attacker.mods.uniqueAwaken) this.applyHeal(attacker, attacker.maxHp * 0.15, attacker);
        }
        if (attacker.mods.activeCrest && attacker.mods.activeCrest.trigger === 'killTeamAtb') {
          const atkTeam = attacker.isEnemy ? this.enemies : this.allies;
          atkTeam.forEach((u) => { if (u.alive) u.atb = Math.min(100, u.atb + 12); });
        }
      }
    }
  }

  onUnitDamaged(target, attacker, dmg, isExtraHit) {
    if (!target.alive) return;
    target.hitsTaken += 1;
    const team = target.isEnemy ? this.enemies : this.allies;

    // Crest crisis heal
    if (target.mods.activeCrest && target.mods.activeCrest.trigger === 'crisisHeal' && !target.crisisHealUsed && target.hp / target.maxHp < 0.45) {
      target.crisisHealUsed = true;
      this.applyHeal(target, target.maxHp * 0.25, target);
    }
    // Crest fortress stack on ally hit
    for (const mate of team) {
      if (mate.alive && mate.mods.activeCrest && mate.mods.activeCrest.trigger === 'allyHitDefStack') {
        mate.defStacks = Math.min(5, mate.defStacks + 1);
      }
      if (mate.alive && mate.unique && mate.unique.id === 'uq_auru' && target.hp / target.maxHp < 0.50) {
        mate.atb = Math.min(100, mate.atb + (mate.mods.uniqueAwaken ? 35 : 20));
      }
    }
    // Garudo unique: shield ATB gain
    if (target.unique && target.unique.id === 'uq_garudo' && target.shield > 0) {
      target.atb = Math.min(100, target.atb + (target.mods.uniqueAwaken ? 10 : 6));
    }
    // Begarusu unique: team atk stack on hit
    if (target.unique && target.unique.id === 'uq_begarusu') {
      team.forEach((u) => { if (u.alive) u.teamAtkStacks = Math.min(8, u.teamAtkStacks + 1); });
    }
    // Zorugu passive: shield on hit
    if (this.hasPassive(target, 'zorugu_shield_drain')) {
      this.addShield(target, target.maxHp * 0.05, target);
    }
    // Baruto passive: burn attacker when taunting
    if (this.hasPassive(target, 'baruto_burn_retaliate') && this.hasStatus(target, 'taunt') && attacker && attacker.alive) {
      this.addStatus(attacker, 'burn', 2, target, true);
    }
    // Raid Ice 3pc: slow attacker
    if ((target.mods.setEffects || []).some((e) => e.hitSlowAttacker) && attacker && attacker.alive) {
      this.addStatus(attacker, 'spdDown', 1, target);
    }
    // Generic thorns
    if (target.mods.thornsDefRatio && attacker && attacker.alive && !isExtraHit) {
      const refl = Math.max(8, Math.round(target.def * target.mods.thornsDefRatio));
      this.applyHpDamage(attacker, refl, target);
      target.dps.totalDmg += refl;
      target.dps.bySkill.extra += refl;
    }
    // Oruka passive: every 3 hits AoE counter
    if (this.hasPassive(target, 'oruka_wave_counter') && target.hitsTaken % 3 === 0 && !isExtraHit) {
      const foes = target.isEnemy ? this.allies : this.enemies;
      for (const f of foes.filter((x) => x.alive)) {
        this.dealDamage(target, f, { name: '渦潮反鱗', scope: 'all', mult: 1.40, scaleDef: 1.40 }, null, 'extra');
      }
      this.applyHeal(target, target.maxHp * 0.12, target);
      this.pushLog(target.name, target.isEnemy, '渦潮反鱗', '全体反撃', 'dmg');
    }
    // Counterattack (Status / Crest revenge / Arena Duel 3pc)
    if (!isExtraHit && attacker && attacker.alive) {
      const doCounter =
        this.hasStatus(target, 'counter') ||
        (target.mods.activeCrest && target.mods.activeCrest.trigger === 'hitCounter' && this.rng() < 0.35) ||
        ((target.mods.setEffects || []).some((e) => e.counterChance) && this.rng() < 0.30);
      if (doCounter) {
        this.dealDamage(target, attacker, { name: '反撃', scope: 'single', mult: 0.72 }, null, 'extra');
        if (target.unique && target.unique.id === 'uq_eruza') {
          const low = team.filter((u) => u.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
          if (low) this.applyHeal(low, low.maxHp * 0.06, target);
        }
        if (target.unique && target.unique.id === 'uq_doreiku') {
          this.addShield(target, target.maxHp * (target.mods.uniqueAwaken ? 0.12 : 0.08), target);
          this.addStatus(attacker, 'burn', 2, target);
        }
      }
    }
  }

  executeUnitTurn(actor) {
    const team = actor.isEnemy ? this.enemies : this.allies;
    const foes = actor.isEnemy ? this.allies : this.enemies;
    actor.turnsTaken += 1;
    actor.atb = 0;
    this.actingUid = actor.uid;
    this.actingEntity = {
      type: 'unit',
      key: actor.uid,
      uid: actor.uid,
      name: actor.name,
      isEnemy: actor.isEnemy,
      isBoss: actor.isBoss,
      isPet: false,
      element: actor.element
    };
    actor.actionFlash = 0.24;
    this.emit({ type: 'act', actorUid: actor.uid });
    this.statsVersion += 1;

    // Tick start-of-turn DoTs & Regen
    const furei = foes.find((f) => f.alive && f.unique && f.unique.id === 'uq_furei');
    const dotAmp = furei ? (furei.mods.uniqueAwaken ? 1.60 : 1.35) : 1.0;

    if (this.hasStatus(actor, 'burn')) {
      const d = Math.round(actor.maxHp * 0.07 * dotAmp);
      this.applyHpDamage(actor, d, furei || null);
      this.pushLog(actor.name, actor.isEnemy, '火傷', `-${fmtShortNum(d)}`, 'dmg');
    }
    if (actor.alive && this.hasStatus(actor, 'poison')) {
      const d = Math.round(actor.maxHp * 0.06 * dotAmp);
      this.applyHpDamage(actor, d, furei || null);
      this.pushLog(actor.name, actor.isEnemy, '毒', `-${fmtShortNum(d)}`, 'dmg');
    }
    if (actor.alive && this.hasStatus(actor, 'regen')) {
      const h = this.applyHeal(actor, actor.maxHp * 0.10, actor);
      if (h > 0) this.pushLog(actor.name, actor.isEnemy, '再生', `+${fmtShortNum(h)}`, 'heal');
    }
    if (actor.alive && ((actor.mods.setEffects || []).some((e) => e.turnHealPct) || this.getSynergyTier(team, 'syn_light') === 2)) {
      this.applyHeal(actor, actor.maxHp * 0.06, actor);
    }

    // Crest frost: slow random enemy on turn start
    if (actor.alive && actor.mods.activeCrest && actor.mods.activeCrest.trigger === 'turnSlowEnemy') {
      const aliveFoes = foes.filter((f) => f.alive);
      if (aliveFoes.length) this.addStatus(aliveFoes[Math.floor(this.rng() * aliveFoes.length)], 'spdDown', 1, actor);
    }

    if (!actor.alive) {
      this.actingUid = null;
      this.actingEntity = null;
      this.statsVersion += 1;
      return;
    }

    // Check CC (Stun / Freeze)
    if (this.hasStatus(actor, 'stun') || this.hasStatus(actor, 'freeze')) {
      const label = this.hasStatus(actor, 'stun') ? '気絶' : '凍結';
      actor.stateText = `${label}で不可`;
      this.pushLog(actor.name, actor.isEnemy, `${label}中`, '行動不能', 'cc');
      this.tickStatusesAndCd(actor, foes);
      this.actionLock = Math.max(0.18, BALANCE.ACTION_LOCK_SEC * 0.62);
      this.statsVersion += 1;
      return;
    }

    // Select best skill & target via Utility AI (respecting Tactical Doctrine)
    const decision = chooseBestAction(actor, team, foes, this.rng, this.doctrine);
    if (!decision) {
      this.tickStatusesAndCd(actor, foes);
      return;
    }

    const { skill, target } = decision;
    actor.stateText = skill.name;
    if (skill.cd > 0) actor.cooldowns[skill.slot] = skill.cd + 1;

    // Emit dramatic spear-tipped Cut-In Banner for Signature Skill 3 or Boss Skill 2!
    if (skill.slot === 3 || (actor.isBoss && skill.slot === 2)) {
      this.emit({
        type: 'cutin',
        actorUid: actor.uid,
        actorName: actor.name,
        skillName: skill.name,
        isEnemy: actor.isEnemy,
        element: actor.element
      });
    }

    // Varu unique: power stack per cast
    if (actor.unique && actor.unique.id === 'uq_varu') {
      actor.powerStacks = Math.min(actor.mods.uniqueAwaken ? 6 : 4, actor.powerStacks + 1);
    }

    if (skill.kind === 'heal') {
      const targets = skill.scope === 'allyAll' ? team.filter((u) => u.alive) : [target];
      let totalHeal = 0;
      for (const t of targets) {
        totalHeal += this.applyHeal(t, t.maxHp * skill.mult, actor);
        if (skill.cleanse) this.cleanseUnit(t, skill.cleanse, actor);
        if (skill.status) this.addStatus(t, skill.status, skill.statusTurn || 2, actor, true);
        if (skill.atbGain) t.atb = Math.min(100, t.atb + skill.atbGain);
      }
      this.pushLog(actor.name, actor.isEnemy, skill.name, `+${fmtShortNum(totalHeal)}`, 'heal');
      this.emit({ type: 'heal', actorUid: actor.uid, amount: totalHeal });
    } else if (skill.kind === 'shield' || skill.kind === 'buff') {
      const targets = skill.scope === 'self' ? [actor] : team.filter((u) => u.alive);
      for (const t of targets) {
        if (skill.kind === 'shield' && skill.mult > 0) this.addShield(t, t.maxHp * skill.mult, actor);
        if (skill.cleanse) this.cleanseUnit(t, skill.cleanse, actor);
        if (skill.status) this.addStatus(t, skill.status, skill.statusTurn || 2, actor, true);
        if (skill.extraStatus) this.addStatus(t, skill.extraStatus, skill.statusTurn || 2, actor, true);
        if (skill.atbGain) t.atb = Math.min(100, t.atb + skill.atbGain);
      }
      if (skill.selfStatus) this.addStatus(actor, skill.selfStatus, skill.statusTurn || 2, actor, true);
      // Mirei unique: ATB gain on buffing allies
      if (actor.unique && actor.unique.id === 'uq_mirei') {
        actor.atb = Math.min(100, actor.atb + (actor.mods.uniqueAwaken ? 22 : 15));
      }
      this.pushLog(actor.name, actor.isEnemy, skill.name, skill.kind === 'shield' ? '防壁展開' : '強化付与', 'sys');
      this.emit({ type: 'buff', actorUid: actor.uid });
    } else {
      // Attack skill
      const aliveFoes = foes.filter((f) => f.alive);
      let targets = [target];
      if (skill.scope === 'range') {
        targets = [target, ...aliveFoes.filter((f) => f !== target).slice(0, 1)];
      } else if (skill.scope === 'all') {
        targets = aliveFoes;
      }

      if (skill.selfStatus) this.addStatus(actor, skill.selfStatus, skill.selfStatusTurn || 2, actor, true);

      let totalSum = 0;
      let anyCrit = false;
      for (const t of targets) {
        if (!t.alive) continue;
        const res = this.dealDamage(actor, t, skill);
        totalSum += res.dmg || 0;
        if (res.isCrit) anyCrit = true;

        if (t.alive && skill.status && this.rng() < (skill.statusChance || 1)) {
          this.addStatus(t, skill.status, skill.statusTurn || 2, actor);
        }
        if (t.alive && skill.extraStatus && this.rng() < (skill.statusChance || 1)) {
          this.addStatus(t, skill.extraStatus, skill.statusTurn || 2, actor);
        }
        if (t.alive && skill.atbDrain) {
          t.atb = Math.max(0, t.atb - skill.atbDrain);
        }
      }

      // Aruma passive: double strike every 2 turns
      if (this.hasPassive(actor, 'aruma_double_strike') && actor.turnsTaken % 2 === 0 && target.alive) {
        const res2 = this.dealDamage(actor, target, skill, (skill.mult || 1) * 0.70, 'extra');
        totalSum += res2.dmg || 0;
      }

      // Rekusu passive: Skill 1 calls highest-ATK ally to assist
      if (this.hasPassive(actor, 'rekusu_assist_call') && skill.slot === 1 && target.alive) {
        const partner = team.filter((u) => u.alive && u !== actor).sort((a, b) => b.atk - a.atk)[0];
        if (partner) {
          this.dealDamage(partner, target, { name: '連携追撃', scope: 'single', mult: 0.80 }, null, 'extra');
          team.forEach((u) => { if (u.alive) u.crit = Math.min(100, u.crit + (actor.mods.uniqueAwaken ? 8 : 5)); });
        }
      }

      // Magika unique: AoE boosts ally ATB
      if (actor.unique && actor.unique.id === 'uq_magika' && (skill.scope === 'range' || skill.scope === 'all')) {
        const others = team.filter((u) => u.alive && u !== actor);
        if (actor.mods.uniqueAwaken) {
          others.forEach((u) => { u.atb = Math.min(100, u.atb + 10); });
        } else if (others.length) {
          others[0].atb = Math.min(100, others[0].atb + 12);
        }
      }

      this.pushLog(actor.name, actor.isEnemy, skill.name, fmtShortNum(totalSum), anyCrit ? 'crit' : 'dmg');
    }

    // End-of-action passives & generic triggers
    if (this.hasPassive(actor, 'meru_turn_heal')) {
      const low = team.filter((u) => u.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (low) this.applyHeal(low, low.maxHp * 0.08, actor);
    }
    if (this.hasPassive(actor, 'rapisu_auto_shield') && actor.turnsTaken % 3 === 0) {
      const low = team.filter((u) => u.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (low) this.addShield(low, low.maxHp * 0.22, actor);
    }
    if (actor.mods.castAtbGain) actor.atb = Math.min(100, actor.atb + actor.mods.castAtbGain);
    if (actor.mods.selfCleanseChance && this.rng() < actor.mods.selfCleanseChance) {
      this.cleanseUnit(actor, 1, actor);
    }

    this.tickStatusesAndCd(actor, foes);
    this.actionLock = BALANCE.ACTION_LOCK_SEC;
    this.statsVersion += 1;
  }

  tickStatusesAndCd(actor, foes) {
    // Decrement cooldowns
    for (const slot of [2, 3]) {
      if (actor.cooldowns[slot] > 0) actor.cooldowns[slot] -= 1;
    }
    // Decrement statuses & trigger Nero unique when enemy debuff expires
    const nero = foes.find((f) => f.alive && f.unique && f.unique.id === 'uq_nero');
    for (let i = actor.statuses.length - 1; i >= 0; i--) {
      actor.statuses[i].turns -= 1;
      if (actor.statuses[i].turns <= 0) {
        const expId = actor.statuses[i].id;
        actor.statuses.splice(i, 1);
        if (nero && STATUS_META[expId] && STATUS_META[expId].kind !== 'buff' && actor.alive) {
          const pop = Math.round(nero.atk * (nero.mods.uniqueAwaken ? 1.45 : 0.90));
          this.applyHpDamage(actor, pop, nero);
          nero.dps.totalDmg += pop;
          nero.dps.bySkill.extra += pop;
        }
      }
    }
  }

  triggerPetAction(petDef, team, foes, isEnemy) {
    const aliveTeam = team.filter((u) => u.alive);
    const aliveFoes = foes.filter((u) => u.alive);
    if (!aliveTeam.length || !aliveFoes.length) return;
    const sk = petDef.skill;
    const avgAtk = aliveTeam.reduce((s, u) => s + u.atk, 0) / aliveTeam.length;
    const proxy = {
      uid: isEnemy ? 'epet' : 'apet',
      name: petDef.name,
      element: petDef.element,
      hp: 1000,
      maxHp: 1000,
      alive: true,
      atk: avgAtk,
      def: 150,
      spd: 110,
      crit: 15,
      critDmg: 1.5,
      effHit: 24,
      effRes: 20,
      isEnemy,
      statuses: [],
      skills: [],
      synergies: [],
      mods: {},
      dps: { totalDmg: 0, bySkill: { 1: 0, 2: 0, 3: 0, extra: 0 }, takenDmg: 0, healing: 0, shieldGiven: 0, ccCount: 0, hits: 0, crits: 0, kills: 0 }
    };

    if (sk.kind === 'heal') {
      let tot = 0;
      for (const a of aliveTeam) {
        tot += this.applyHeal(a, a.maxHp * sk.mult, proxy);
        if (sk.status) this.addStatus(a, sk.status, sk.statusTurn || 2, proxy, true);
      }
      this.pushLog(petDef.name, isEnemy, sk.name, `+${fmtShortNum(tot)}`, 'heal');
      this.emit({ type: 'heal' });
    } else if (sk.kind === 'shield' || sk.kind === 'buff' || sk.kind === 'atb') {
      for (const a of aliveTeam) {
        if (sk.kind === 'shield') this.addShield(a, a.maxHp * sk.mult, proxy);
        if (sk.kind === 'atb') a.atb = Math.min(100, a.atb + Math.round(sk.mult * 100));
        if (sk.status) this.addStatus(a, sk.status, sk.statusTurn || 2, proxy, true);
      }
      this.pushLog(petDef.name, isEnemy, sk.name, 'ペット支援', 'sys');
      this.emit({ type: 'buff' });
    } else {
      const targets = sk.scope === 'all' ? aliveFoes : sk.scope === 'range' ? aliveFoes.slice(0, 2) : [aliveFoes[0]];
      let sum = 0;
      for (const t of targets) {
        const r = this.dealDamage(proxy, t, sk, sk.mult, 'extra');
        sum += r.dmg || 0;
        if (t.alive && sk.status) this.addStatus(t, sk.status, sk.statusTurn || 2, proxy);
      }
      this.pushLog(petDef.name, isEnemy, sk.name, fmtShortNum(sum), 'dmg');
    }
  }

  pruneActionQueue() {
    if (this.actionQueue.length === 0) return;
    const unitMap = new Map([...this.allies, ...this.enemies].map((u) => [u.uid, u]));
    this.actionQueue = this.actionQueue.filter((item) => {
      if (item.type === 'unit') {
        const u = unitMap.get(item.uid);
        return Boolean(u && u.alive && u.atb >= BALANCE.BATTLE_ATB_MAX);
      }
      if (item.type === 'pet') {
        const team = item.isEnemy ? this.enemies : this.allies;
        const foes = item.isEnemy ? this.allies : this.enemies;
        return team.some((u) => u.alive) && foes.some((u) => u.alive);
      }
      return false;
    });
  }

  // Real-time Action Order Projection (Exact match with actingEntity -> actionQueue -> ETA sorted units)
  getActionOrder(limit = 5) {
    const out = [];
    const seen = new Set();

    if (this.actingEntity) {
      out.push({ ...this.actingEntity, state: 'acting' });
      seen.add(this.actingEntity.key);
    }

    const unitMap = new Map([...this.allies, ...this.enemies].map((u) => [u.uid, u]));
    for (const q of this.actionQueue) {
      if (out.length >= limit) break;
      if (q.type === 'unit') {
        const u = unitMap.get(q.uid);
        if (!u || !u.alive || seen.has(u.uid)) continue;
        seen.add(u.uid);
        out.push({
          key: u.uid,
          uid: u.uid,
          name: u.name,
          isEnemy: u.isEnemy,
          isBoss: u.isBoss,
          isPet: false,
          element: u.element,
          state: 'queued'
        });
      } else if (q.type === 'pet') {
        const pDef = q.isEnemy ? this.enemyPetSnap : this.petSnap;
        const pKey = q.isEnemy ? 'epet' : 'apet';
        if (!pDef || seen.has(pKey)) continue;
        seen.add(pKey);
        out.push({
          key: pKey,
          uid: pKey,
          name: pDef.name,
          isEnemy: q.isEnemy,
          isBoss: false,
          isPet: true,
          element: pDef.element,
          state: 'queued'
        });
      }
    }

    if (out.length < limit) {
      const candidates = [];
      for (const u of [...this.allies, ...this.enemies]) {
        if (!u.alive || seen.has(u.uid)) continue;
        const rate = Math.max(1, this.getEffectiveSpeed(u) * BALANCE.ATB_SPEED_FACTOR);
        const eta = Math.max(0, (BALANCE.BATTLE_ATB_MAX - u.atb) / rate);
        candidates.push({
          eta,
          spd: u.spd,
          isEnemy: u.isEnemy,
          entry: {
            key: u.uid,
            uid: u.uid,
            name: u.name,
            isEnemy: u.isEnemy,
            isBoss: u.isBoss,
            isPet: false,
            element: u.element,
            state: 'upcoming'
          }
        });
      }
      if (this.petSnap && !seen.has('apet') && this.allies.some((u) => u.alive)) {
        candidates.push({
          eta: Math.max(0, (100 - this.petAtb) / 15.5),
          spd: 90,
          isEnemy: false,
          entry: {
            key: 'apet',
            uid: 'apet',
            name: this.petSnap.name,
            isEnemy: false,
            isBoss: false,
            isPet: true,
            element: this.petSnap.element,
            state: 'upcoming'
          }
        });
      }
      if (this.enemyPetSnap && !seen.has('epet') && this.enemies.some((u) => u.alive)) {
        candidates.push({
          eta: Math.max(0, (100 - this.enemyPetAtb) / 14.5),
          spd: 88,
          isEnemy: true,
          entry: {
            key: 'epet',
            uid: 'epet',
            name: this.enemyPetSnap.name,
            isEnemy: true,
            isBoss: false,
            isPet: true,
            element: this.enemyPetSnap.element,
            state: 'upcoming'
          }
        });
      }

      candidates.sort((a, b) => (a.eta - b.eta) || (b.spd - a.spd) || (a.isEnemy ? 1 : -1));
      for (const c of candidates) {
        if (out.length >= limit) break;
        out.push(c.entry);
      }
    }

    return out;
  }

  step(rawDt) {
    if (this.status !== 'running') return;
    const dt = Math.min(0.05, Math.max(0, rawDt));
    this.elapsed += dt;

    // Visual flash decay
    for (const u of [...this.allies, ...this.enemies]) {
      if (u.actionFlash > 0) u.actionFlash = Math.max(0, u.actionFlash - dt);
      if (u.hitFlash > 0) u.hitFlash = Math.max(0, u.hitFlash - dt);
    }

    // Lunaria periodic lunar stack
    for (const u of [...this.allies, ...this.enemies]) {
      if (u.alive && u.unique && u.unique.id === 'uq_runaria') {
        const interval = u.mods.uniqueAwaken ? 8 : 10;
        if (this.elapsed - u.lastLunarTick >= interval) {
          u.lastLunarTick = this.elapsed;
          const cap = u.mods.uniqueAwaken ? 5 : 4;
          if (u.powerStacks < cap) {
            u.powerStacks += 1;
            u.critDmg += u.mods.uniqueAwaken ? 0.25 : 0.18;
            u.spd += 4;
          }
        }
      }
    }

    if (this.waveLock > 0) {
      this.waveLock -= dt;
      return;
    }

    // Check battle end / wave transition immediately when a side falls
    const aliveAllies = this.allies.filter((u) => u.alive);
    const aliveEnemies = this.enemies.filter((u) => u.alive);

    if (aliveAllies.length === 0) {
      this.status = 'defeat';
      this.actingUid = null;
      this.actingEntity = null;
      this.actionQueue = [];
      this.pushLog('結果', false, '部隊全滅', '敗北', 'sys');
      this.emit({ type: 'defeat' });
      this.statsVersion += 1;
      return;
    }
    if (aliveEnemies.length === 0) {
      if (this.waveIndex + 1 < this.totalWaves) {
        this.spawnWave(this.waveIndex + 1, false);
        this.waveLock = BALANCE.WAVE_TRANSITION_SEC;
        return;
      }
      this.status = 'victory';
      this.actingUid = null;
      this.actingEntity = null;
      this.actionQueue = [];
      this.pushLog('結果', false, '全波制圧', '勝利', 'sys');
      this.emit({ type: 'victory' });
      this.statsVersion += 1;
      return;
    }
    if (this.elapsed >= this.maxTimeSec) {
      this.status = this.mode === 'totalWar' ? 'victory' : 'defeat';
      this.actingUid = null;
      this.actingEntity = null;
      this.actionQueue = [];
      this.pushLog('結果', false, '制限時間到達', this.status === 'victory' ? '集計へ' : '時間切れ', 'sys');
      this.emit({ type: this.status });
      this.statsVersion += 1;
      return;
    }

    // ALWAYS advance all living ATB & Pet gauges continuously at 60fps — EVEN DURING ATTACKS!
    this.pruneActionQueue();
    const allUnits = [...aliveAllies, ...aliveEnemies];
    const queuedUnitUids = new Set(this.actionQueue.filter((q) => q.type === 'unit').map((q) => q.uid));
    const newlyReady = [];

    for (const u of allUnits) {
      if (queuedUnitUids.has(u.uid)) {
        u.atb = BALANCE.BATTLE_ATB_MAX;
        continue;
      }
      u.atb += this.getEffectiveSpeed(u) * BALANCE.ATB_SPEED_FACTOR * dt;
      if (u.atb >= BALANCE.BATTLE_ATB_MAX && this.actingUid !== u.uid) {
        newlyReady.push(u);
      }
    }

    if (newlyReady.length > 0) {
      newlyReady.sort((a, b) => (b.atb - a.atb) || (b.spd - a.spd) || (a.isEnemy ? 1 : -1));
      for (const u of newlyReady) {
        u.atb = BALANCE.BATTLE_ATB_MAX;
        this.actionQueue.push({ type: 'unit', uid: u.uid });
      }
      this.statsVersion += 1;
    }

    // Advance Pets continuously into the same single-actor queue (zero overlap!)
    const allyPetQueued = this.actionQueue.some((q) => q.type === 'pet' && !q.isEnemy);
    if (this.petSnap) {
      if (!allyPetQueued) {
        this.petAtb += 15.5 * dt;
        if (this.petAtb >= 100 && !(this.actingEntity && this.actingEntity.key === 'apet')) {
          this.petAtb = 100;
          this.actionQueue.push({ type: 'pet', isEnemy: false });
          this.statsVersion += 1;
        }
      }
    }
    const enemyPetQueued = this.actionQueue.some((q) => q.type === 'pet' && q.isEnemy);
    if (this.enemyPetSnap) {
      if (!enemyPetQueued) {
        this.enemyPetAtb += 14.5 * dt;
        if (this.enemyPetAtb >= 100 && !(this.actingEntity && this.actingEntity.key === 'epet')) {
          this.enemyPetAtb = 100;
          this.actionQueue.push({ type: 'pet', isEnemy: true });
          this.statsVersion += 1;
        }
      }
    }

    for (const u of allUnits) {
      this.updateUnitStateText(u);
    }

    // Single-actor cadence gate: keeps attacks strictly sequential while gauges above stay fluid!
    if (this.actionLock > 0) {
      this.actionLock -= dt;
      if (this.actionLock <= 0) {
        this.actionLock = 0;
        const prevUid = this.actingUid;
        this.actingUid = null;
        this.actingEntity = null;
        if (prevUid) {
          const prev = allUnits.find((u) => u.uid === prevUid);
          if (prev) this.updateUnitStateText(prev);
        }
        this.statsVersion += 1;
      }
      return;
    }

    // Pop strictly ONE ready entry from the queue (guarantees zero simultaneous attacks!)
    this.pruneActionQueue();
    if (this.actionQueue.length > 0) {
      const next = this.actionQueue.shift();
      if (next.type === 'unit') {
        const actor = allUnits.find((u) => u.uid === next.uid);
        if (actor && actor.alive) {
          this.executeUnitTurn(actor);
        }
      } else if (next.type === 'pet') {
        if (!next.isEnemy && this.petSnap) {
          this.petAtb = 0;
          this.actingUid = null;
          this.actingEntity = { type: 'pet', key: 'apet', uid: 'apet', name: this.petSnap.name, isEnemy: false, isBoss: false, isPet: true, element: this.petSnap.element };
          this.triggerPetAction(this.petSnap, this.allies, this.enemies, false);
          this.actionLock = 0.24;
          this.statsVersion += 1;
        } else if (next.isEnemy && this.enemyPetSnap) {
          this.enemyPetAtb = 0;
          this.actingUid = null;
          this.actingEntity = { type: 'pet', key: 'epet', uid: 'epet', name: this.enemyPetSnap.name, isEnemy: true, isBoss: false, isPet: true, element: this.enemyPetSnap.element };
          this.triggerPetAction(this.enemyPetSnap, this.enemies, this.allies, true);
          this.actionLock = 0.24;
          this.statsVersion += 1;
        }
      }
    }
  }

  // Fast headless runner for Forecast & instant verification
  runToCompletion(dtStep = 0.05) {
    let safety = 0;
    while (this.status === 'running' && safety < 6000) {
      this.step(dtStep);
      safety += 1;
    }
    return this.getSummary();
  }

  getSummary() {
    const duration = Math.max(0.5, this.elapsed);
    const totalTeamDmg = this.allies.reduce((s, u) => s + u.dps.totalDmg, 0);
    const totalBossRemaining = this.enemies.reduce((s, e) => s + (e.alive ? e.hp : 0), 0);
    const meters = this.allies.map((u) => ({
      id: u.id,
      name: u.name,
      element: u.element,
      role: u.role,
      alive: u.alive,
      totalDmg: u.dps.totalDmg,
      dps: Math.round(u.dps.totalDmg / duration),
      share: totalTeamDmg > 0 ? Math.round((u.dps.totalDmg / totalTeamDmg) * 100) : 0,
      bySkill: { ...u.dps.bySkill },
      takenDmg: u.dps.takenDmg,
      healing: u.dps.healing,
      shieldGiven: u.dps.shieldGiven,
      ccCount: u.dps.ccCount,
      critRate: u.dps.hits > 0 ? Math.round((u.dps.crits / u.dps.hits) * 100) : 0
    }));
    return {
      status: this.status,
      duration: Number(duration.toFixed(1)),
      totalTeamDmg,
      totalBossRemaining,
      survivingAllies: this.allies.filter((u) => u.alive).length,
      meters
    };
  }

  makeReplayRecord() {
    return {
      title: this.title,
      mode: this.mode,
      doctrine: this.doctrine,
      seed: this.seed,
      maxTimeSec: this.maxTimeSec,
      partySnap: this.partySnap,
      petSnap: this.petSnap,
      enemyPetSnap: this.enemyPetSnap,
      wavesSnap: this.wavesSnap,
      bossCarryHp: this.bossCarryHp,
      summary: this.getSummary(),
      savedAt: Date.now()
    };
  }
}
