'use strict';

import {
  STAT_CAPS,
  LEVEL_CAP,
  BOOK_UNLOCK_LEVELS,
  uniqueSkillMultiplier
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
  const uqMult = uniqueSkillMultiplier(def.uniqueSkill.mult, clampInt(advState.skillLv, 1, 10, 1));
  activeSkills.push({
    key: def.uniqueSkill.id,
    isUnique: true,
    sourceName: '固有',
    data: { ...def.uniqueSkill, mult: uqMult },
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

  const power = Math.round(
    finalStats.hp * 0.28 +
    finalStats.sp * 0.45 +
    Math.max(finalStats.atk, finalStats.int) * 1.15 +
    (finalStats.def + finalStats.res) * 0.55 +
    finalStats.spd * 0.55 +
    finalStats.crt * 14 +
    (finalStats.crtd - 150) * 4
  );

  return {
    def,
    stats: finalStats,
    effects,
    activeSkills,
    power
  };
}

export function scoreEquipmentForAdv(advId, equip) {
  const def = ADVENTURER_BY_ID.get(advId);
  if (!def || !equip || !equip.stats) return 0;
  const s = equip.stats;
  const isMag = def.max.int > def.max.atk;
  const isTank = def.max.def > def.max.atk && def.max.def > def.max.int;
  let score = 0;
  score += (s.hp || 0) * (isTank ? 0.55 : 0.25);
  score += (s.sp || 0) * (isMag ? 0.7 : 0.3);
  score += (s.atk || 0) * (isMag ? 0.1 : 1.45);
  score += (s.int || 0) * (isMag ? 1.45 : 0.1);
  score += (s.def || 0) * (isTank ? 1.3 : 0.55);
  score += (s.res || 0) * (isTank ? 1.1 : 0.55);
  score += (s.spd || 0) * 0.7;
  score += (s.crt || 0) * 20;
  score += (s.crtd || 0) * 6;
  if (equip.element === def.element && equip.element !== 'none') score += 160;
  if (equip.passive) score += 220;
  return score;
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
