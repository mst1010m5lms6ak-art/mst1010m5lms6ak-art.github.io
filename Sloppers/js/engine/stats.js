'use strict';

import {
  STAT_CAPS,
  LEVEL_CAP,
  BOOK_UNLOCK_LEVELS,
  uniqueSkillMultiplier,
  uniqueBuffPct
} from '../data/constants.js';
import {
  POOL_ACTIVES,
  POOL_PASSIVES,
  ACTIVE_BY_ID,
  PASSIVE_BY_ID
} from '../data/skills.js';
import { ADVENTURER_BY_ID } from '../data/adventurers.js';
import { EQUIPMENT_BY_ID } from '../data/equipment.js';
import { BOOK_ARCHETYPES, BOOK_ARCHETYPE_BY_ID } from '../data/materials.js';
import { clampInt } from '../security.js';

function lerpStat(base, max, level) {
  const t = Math.max(0, Math.min(1, (level - 1) / (LEVEL_CAP - 1)));
  // Gentle quadratic blend so early growth feels snappy and Lv.80-100 climbs strongly
  const curve = 0.65 * t + 0.35 * t * t;
  return Math.round(base + (max - base) * curve);
}

function addPassiveEffect(acc, eff, scale = 1) {
  if (!eff) return;
  for (const key of Object.keys(eff)) {
    const val = eff[key];
    if (typeof val === 'number' && Number.isFinite(val)) {
      acc[key] = (acc[key] || 0) + val * scale;
    }
  }
}

export function getBookSlotsResolved(book, advLevel = LEVEL_CAP) {
  if (!book || !Array.isArray(book.slots)) return [];
  const out = [];
  for (let i = 0; i < 10; i += 1) {
    const reqLv = BOOK_UNLOCK_LEVELS[i];
    const slot = book.slots[i];
    if (!slot) continue;
    const unlocked = advLevel >= reqLv;
    if (slot.type === 'passive') {
      const data = PASSIVE_BY_ID.get(slot.id);
      if (data) {
        out.push({ index: i, reqLv, unlocked, isFinal: false, type: 'passive', data });
      }
    } else {
      const data = ACTIVE_BY_ID.get(slot.id);
      if (data) {
        out.push({ index: i, reqLv, unlocked, isFinal: i === 9, type: 'active', data });
      }
    }
  }
  return out;
}

export function resolveUniqueSkill(def, skillLv) {
  const base = def.uniqueSkill;
  if (base.kind !== 'buff') return { ...base, mult: uniqueSkillMultiplier(base.mult, skillLv) };
  const grow = (b) => (b ? { ...b, pct: uniqueBuffPct(b.pct, skillLv) } : undefined);
  const out = { ...base, buff: grow(base.buff) };
  if (base.buff2) out.buff2 = grow(base.buff2);
  return out;
}

export function computeAdventurerStats(advState, state) {
  const def = ADVENTURER_BY_ID.get(advState.id);
  if (!def) return null;

  const lv = clampInt(advState.level, 1, LEVEL_CAP, 1);
  const awaken = clampInt(advState.awaken, 0, 5, 0);
  const awakenStatMult = 1 + awaken * 0.07; // up to +35%
  const awakenPassiveScale = 1 + awaken * 0.12; // up to +60% unique passive potency

  const raw = {
    hp: Math.round(lerpStat(def.base.hp, def.max.hp, lv) * awakenStatMult),
    sp: Math.round(lerpStat(def.base.sp, def.max.sp, lv) * awakenStatMult),
    atk: Math.round(lerpStat(def.base.atk, def.max.atk, lv) * awakenStatMult),
    def: Math.round(lerpStat(def.base.def, def.max.def, lv) * awakenStatMult),
    int: Math.round(lerpStat(def.base.int, def.max.int, lv) * awakenStatMult),
    res: Math.round(lerpStat(def.base.res, def.max.res, lv) * awakenStatMult),
    spd: Math.round(lerpStat(def.base.spd, def.max.spd, lv) * awakenStatMult),
    crt: Math.round(lerpStat(def.base.crt, def.max.crt, lv) + awaken * 1.5),
    crtd: STAT_CAPS.baseCrtd + awaken * 6
  };

  const effects = Object.create(null);
  addPassiveEffect(effects, def.uniquePassive.effect, awakenPassiveScale);

  // Equipped weapon, armor, accessory
  const eqSlots = ['weapon', 'armor', 'accessory'];
  for (const s of eqSlots) {
    const eqId = advState.equip[s];
    if (!eqId) continue;
    const eq = EQUIPMENT_BY_ID.get(eqId);
    if (!eq) continue;
    if (eq.stats) {
      for (const k of Object.keys(eq.stats)) {
        if (typeof raw[k] === 'number') raw[k] += eq.stats[k];
      }
    }
    if (eq.passive && eq.passive.effect) {
      addPassiveEffect(effects, eq.passive.effect, 1);
    }
  }

  // 3 Skill Books (level-gated Lv.10-100!)
  const booksById = new Map((state.books || []).map((b) => [b.uid, b]));
  const activeSkills = [];

  // Unique Active Skill (always index 0)
  const skillLv = clampInt(advState.skillLv, 1, 10, 1);
  activeSkills.push({
    key: def.uniqueSkill.id,
    isUnique: true,
    skillLv,
    sourceName: '固有',
    data: resolveUniqueSkill(def, skillLv),
    enabled: !advState.disabledSkills[def.uniqueSkill.id]
  });

  const seenActiveKey = new Set([def.uniqueSkill.id]);
  for (let slotIdx = 0; slotIdx < 3; slotIdx += 1) {
    const uid = advState.bookUids[slotIdx];
    if (!uid) continue;
    const book = booksById.get(uid);
    if (!book) continue;
    const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
    const resolved = getBookSlotsResolved(book, lv);
    for (const node of resolved) {
      if (!node.unlocked) continue;
      if (node.type === 'passive') {
        addPassiveEffect(effects, node.data.effect, 1);
      } else if (node.type === 'active') {
        const key = `${book.uid}:${node.index}:${node.data.id}`;
        if (!seenActiveKey.has(key)) {
          seenActiveKey.add(key);
          activeSkills.push({
            key,
            skillId: node.data.id,
            isUnique: false,
            isFinal: node.isFinal,
            sourceName: arch ? arch.name : 'スキル書',
            data: node.data,
            enabled: !advState.disabledSkills[node.data.id]
          });
        }
      }
    }
  }

  // Apply flat & percentage passive bonuses
  const apply = (val, flatKey, pctKey, cap) => {
    const withFlat = val + (effects[flatKey] || 0);
    const withPct = Math.round(withFlat * (1 + (effects[pctKey] || 0) / 100));
    return clampInt(withPct, 1, cap, 1);
  };

  const finalStats = {
    hp:   apply(raw.hp,  'hpFlat',  'hpPct',  STAT_CAPS.hp),
    sp:   apply(raw.sp,  'spFlat',  'spPct',  STAT_CAPS.sp),
    atk:  apply(raw.atk, 'atkFlat', 'atkPct', STAT_CAPS.atk),
    def:  apply(raw.def, 'defFlat', 'defPct', STAT_CAPS.def),
    int:  apply(raw.int, 'intFlat', 'intPct', STAT_CAPS.int),
    res:  apply(raw.res, 'resFlat', 'resPct', STAT_CAPS.res),
    spd:  apply(raw.spd, 'spdFlat', 'spdPct', STAT_CAPS.spd),
    crt:  clampInt(Math.round(raw.crt + (effects.crtFlat || 0)), 0, STAT_CAPS.crt, 0),
    crtd: clampInt(Math.round(raw.crtd + (effects.crtdFlat || 0)), STAT_CAPS.baseCrtd, STAT_CAPS.crtd, STAT_CAPS.baseCrtd)
  };

  const power = estimatePower(def, finalStats, effects);

  return {
    def,
    stats: finalStats,
    effects,
    activeSkills,
    power
  };
}

/* One comparable number for a build. Passives count too, so "+24% physical damage" is not read as worthless. */
function estimatePower(def, st, eff) {
  const e = (key) => (eff[key] || 0) / 100;
  const isMag = st.int > st.atk;
  const isHealer = def.uniqueSkill.kind === 'heal';
  const elKey = { fire: 'elFirePct', water: 'elWaterPct', wind: 'elWindPct', light: 'elLightPct', dark: 'elDarkPct' }[def.element];
  const dealt = 1 + e(isMag ? 'magDmgPct' : 'physDmgPct') + (elKey ? e(elKey) * 0.6 : 0) + e('bossDmgPct') * 0.5 +
    (isHealer ? e('healPct') * 0.7 : 0) + e('ailChancePct') * 0.08 + e('drainPct') * 0.6;
  const guard = 1 + e('dmgReducePct') * 1.2 + e('hpRegenPct') * 2.2 + e('ailResistPct') * 0.12 + (eff.guts >= 1 ? 0.08 : 0);
  const spWorth = 1 + e('spCostPct') * -0.6;
  return Math.round(
    (Math.max(st.atk, st.int) * 1.15 + st.crt * 14 + (st.crtd - 150) * 4) * dealt +
    (st.hp * 0.28 + (st.def + st.res) * 0.55) * guard +
    (st.sp * 0.45 + (eff.spRegenFlat || 0) * 9 + (eff.killSpFlat || 0) * 4) * spWorth +
    st.spd * 0.55
  );
}

/* How much a book helps this adventurer: what it adds now, plus part of what it will add at Lv.100 */
export function scoreBookForAdv(book, advState, state) {
  const def = ADVENTURER_BY_ID.get(advState.id);
  const uids = new Array(advState.bookUids.length).fill(null);
  const at = (level, withBook) => {
    const bookUids = uids.slice();
    if (withBook) bookUids[0] = book.uid;
    return computeAdventurerStats({ ...advState, level, bookUids }, { books: [book] }).power;
  };
  const isMag = def.max.int > def.max.atk;
  let actives = 0;
  for (const node of getBookSlotsResolved(book, advState.level)) {
    if (node.type !== 'active') continue;
    const sk = node.data;
    const fits = sk.kind === 'buff' || (sk.kind === 'phys' ? !isMag : isMag);
    const worth = sk.kind === 'buff' ? 120 : sk.mult;
    actives += (fits ? worth : 0) * (node.unlocked ? 1 : 0.3);
  }
  const now = at(advState.level, true) - at(advState.level, false);
  const later = at(LEVEL_CAP, true) - at(LEVEL_CAP, false);
  const scale = 0.3 + 0.7 * (advState.level / LEVEL_CAP);
  return Math.round(now + later * 0.3 + actives * 0.8 * scale);
}

/* Roll a newly dropped Skill Book:
   - 10 slots total (Lv.10..100)
   - Odd slots (Lv.10,30,50,70,90): 5 distinct random Passives
   - Even slots (Lv.20,40,60,80): 4 distinct random Actives
   - Slot 10 (Lv.100): FIXED signature final skill of archetype */
function pickDistinct(pool, count, rng) {
  const copy = pool.slice();
  const picked = [];
  for (let i = 0; i < count && copy.length > 0; i += 1) {
    const idx = Math.floor(rng() * copy.length);
    picked.push(copy.splice(idx, 1)[0]);
  }
  return picked;
}

export function createDroppedSkillBook(dungeonId, seqNum, rng = Math.random) {
  const candidates = BOOK_ARCHETYPES.filter((b) => b.dungeonId === dungeonId);
  const arch = candidates.length > 0
    ? candidates[Math.floor(rng() * candidates.length)]
    : BOOK_ARCHETYPES[0];

  const passives = pickDistinct(POOL_PASSIVES, 5, rng);
  const actives = pickDistinct(POOL_ACTIVES, 4, rng);

  const slots = [
    { type: 'passive', id: passives[0].id }, // Lv.10
    { type: 'active',  id: actives[0].id },  // Lv.20
    { type: 'passive', id: passives[1].id }, // Lv.30
    { type: 'active',  id: actives[1].id },  // Lv.40
    { type: 'passive', id: passives[2].id }, // Lv.50
    { type: 'active',  id: actives[2].id },  // Lv.60
    { type: 'passive', id: passives[3].id }, // Lv.70
    { type: 'active',  id: actives[3].id },  // Lv.80
    { type: 'passive', id: passives[4].id }, // Lv.90
    { type: 'active',  id: arch.finalSkillId } // Lv.100 (Fixed!)
  ];

  return {
    uid: `bk_${Date.now().toString(36)}_${seqNum}`,
    archetypeId: arch.id,
    locked: false,
    slots,
    obtainedAt: Date.now()
  };
}
