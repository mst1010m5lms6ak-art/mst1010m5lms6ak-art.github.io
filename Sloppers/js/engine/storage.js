'use strict';

import {
  safeJsonParse,
  signPayload,
  verifyPayload,
  clampInt,
  safeId
} from '../security.js';
import {
  STAT_CAPS,
  AILMENTS,
  LEVEL_CAP,
  AWAKEN_CAP,
  SKILL_LV_CAP,
  SQUAD_COUNT,
  SQUAD_SIZE,
  SKILL_BOOK_SLOTS,
  SKILL_BOOK_INVENTORY_CAP
} from '../data/constants.js';
import { ADVENTURERS, ADVENTURER_BY_ID } from '../data/adventurers.js';
import { EQUIPMENT_BY_ID } from '../data/equipment.js';
import { MATERIAL_BY_ID, BOOK_ARCHETYPE_BY_ID } from '../data/materials.js';
import { DUNGEON_BY_ID, ENEMY_BY_ID } from '../data/dungeons.js';
import { ACTIVE_BY_ID, PASSIVE_BY_ID } from '../data/skills.js';
import { GOAL_BY_ID } from '../data/goals.js';
import { resolveUniqueSkill } from './stats.js';
import { buildEnemyUnit, haulBonusOf } from './combat.js';

const SAVE_VERSION = 1;
const PRIMARY_KEY = 'sloppers_save_primary_v1';
const BACKUP_KEY = 'sloppers_save_backup_v1';

export function createInitialState() {
  const adventurers = Object.create(null);
  for (const adv of ADVENTURERS) {
    if (!adv.starter) continue;
    adventurers[adv.id] = {
      id: adv.id,
      level: 1,
      exp: 0,
      awaken: 0,
      skillLv: 1,
      equip: { weapon: null, armor: null, accessory: null },
      bookUids: [null, null, null],
      disabledSkills: Object.create(null)
    };
  }

  return {
    version: SAVE_VERSION,
    gold: 600,
    materials: Object.create(null),
    equipmentOwned: Object.create(null),
    books: [],
    bookSeq: 1,
    adventurers,
    squads: [
      ['berta', 'tatsumi', 'michiru', 'otto'],
      [null, null, null, null],
      [null, null, null, null],
      [null, null, null, null]
    ],
    runs: [null, null, null, null],
    lastDungeons: [null, null, null, null],
    clearedDungeons: Object.create(null),
    kills: Object.create(null),
    stats: {
      totalDispatches: 0,
      totalClears: 0,
      totalCrafts: 0,
      totalBooksObtained: 0,
      totalRefines: 0,
      eliteKills: 0
    },
    goals: Object.create(null),
    settings: {
      fontLarge: false,
      reduceMotion: false
    },
    lastSavedAt: Date.now()
  };
}

function sanitizeBook(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const uid = safeId(raw.uid, 48);
  const archetypeId = safeId(raw.archetypeId, 24);
  if (!uid || !archetypeId || !BOOK_ARCHETYPE_BY_ID.has(archetypeId)) return null;
  if (!Array.isArray(raw.slots) || raw.slots.length !== 10) return null;

  const arch = BOOK_ARCHETYPE_BY_ID.get(archetypeId);
  const slots = [];
  for (let i = 0; i < 10; i += 1) {
    const s = raw.slots[i];
    if (!s || typeof s !== 'object') return null;
    const expectedType = i % 2 === 0 ? 'passive' : 'active';
    const id = safeId(s.id, 36);
    if (!id) return null;
    if (expectedType === 'passive' && !PASSIVE_BY_ID.has(id)) return null;
    if (expectedType === 'active' && !ACTIVE_BY_ID.has(id)) return null;
    if (i === 9 && id !== arch.finalSkillId) return null;
    slots.push({ type: expectedType, id });
  }

  return {
    uid,
    archetypeId,
    locked: Boolean(raw.locked),
    slots,
    obtainedAt: clampInt(raw.obtainedAt, 0, 9_999_999_999_999, Date.now())
  };
}

/* Only plain finite numbers under plain keys survive, each inside a sane range */
function cleanNumberMap(raw, max, min = 0) {
  const out = Object.create(null);
  if (!raw || typeof raw !== 'object') return out;
  for (const k of Object.keys(raw).slice(0, 60)) {
    const v = raw[k];
    if (safeId(k, 36) && typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(min, Math.min(max, v));
  }
  return out;
}

function cleanAilmentTurns(raw) {
  const out = {};
  for (const k of Object.keys(AILMENTS)) out[k] = clampInt(raw ? raw[k] : 0, 0, 9, 0);
  return out;
}

function restoreCombatState(unit, raw) {
  unit.hp = clampInt(raw.hp, 0, unit.maxHp, unit.maxHp);
  unit.sp = clampInt(raw.sp, 0, unit.maxSp, unit.maxSp);
  unit.ailments = cleanAilmentTurns(raw.ailments);
  unit.ailImmunity = cleanAilmentTurns(raw.ailImmunity);
  unit.tauntTurns = clampInt(raw.tauntTurns, 0, 9, 0);
  unit.buffs = (Array.isArray(raw.buffs) ? raw.buffs.slice(0, 16) : [])
    .filter((b) => b && typeof b === 'object' && Object.hasOwn(STAT_CAPS, b.stat))
    .map((b) => ({ stat: b.stat, pct: clampInt(b.pct, -90, 200, 0), turns: clampInt(b.turns, 1, 9, 1) }));
  return unit;
}

/* Skills are looked up again from the master data; the save only says which ones and at what level */
function sanitizeAlly(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const def = ADVENTURER_BY_ID.get(safeId(raw.id, 24));
  if (!def || !raw.stats || typeof raw.stats !== 'object') return null;

  const stats = {};
  for (const k of ['hp', 'sp', 'atk', 'def', 'int', 'res', 'spd', 'crt', 'crtd']) {
    stats[k] = clampInt(raw.stats[k], k === 'crt' ? 0 : 1, STAT_CAPS[k], 1);
  }
  const activeSkills = [];
  for (const s of (Array.isArray(raw.activeSkills) ? raw.activeSkills.slice(0, 20) : [])) {
    if (!s || typeof s !== 'object') continue;
    if (s.isUnique) {
      const savedMult = s.data && typeof s.data.mult === 'number' ? s.data.mult : 0;
      let lv = clampInt(s.skillLv, 1, SKILL_LV_CAP, 0);
      if (lv === 0) {
        lv = 1;
        while (lv < SKILL_LV_CAP && resolveUniqueSkill(def, lv).mult < savedMult) lv += 1;
      }
      activeSkills.push({ key: def.uniqueSkill.id, isUnique: true, skillLv: lv, data: resolveUniqueSkill(def, lv), enabled: Boolean(s.enabled) });
      continue;
    }
    const skillId = safeId(s.skillId, 36);
    const data = skillId ? ACTIVE_BY_ID.get(skillId) : null;
    if (data) activeSkills.push({ key: `${skillId}_${activeSkills.length}`, skillId, isUnique: false, data, enabled: Boolean(s.enabled) });
  }

  return restoreCombatState({
    id: def.id,
    name: def.name,
    element: def.element,
    isAlly: true,
    isBoss: false,
    slotIndex: clampInt(raw.slotIndex, 0, SQUAD_SIZE - 1, index),
    maxHp: stats.hp,
    maxSp: stats.sp,
    stats,
    effects: cleanNumberMap(raw.effects, 9999, -80),
    activeSkills,
    gutsUsed: Boolean(raw.gutsUsed)
  }, raw);
}

function sanitizeEnemy(raw, index) {
  if (!raw || typeof raw !== 'object') return null;
  const tpl = ENEMY_BY_ID.get(safeId(raw.templateId, 24));
  if (!tpl) return null;
  const unit = buildEnemyUnit(tpl, tpl.isBoss, index, Boolean(raw.isElite) && !tpl.isBoss);
  if (typeof raw.name === 'string' && /^[A-D]$/.test(raw.name.slice(tpl.name.length))) unit.name = `${tpl.name}${raw.name.slice(-1)}`;
  return restoreCombatState(unit, raw);
}

const LOG_TONES = new Set(['info', 'crit', 'dmg', 'heal', 'loot', 'boss', 'ail']);

function sanitizeLogs(raw) {
  if (!Array.isArray(raw)) return [];
  return raw.slice(0, 24)
    .filter((l) => l && typeof l === 'object' && typeof l.text === 'string')
    .map((l) => ({
      id: clampInt(l.id, 0, 9_999_999, 0),
      t: typeof l.t === 'string' ? l.t.slice(0, 8) : '',
      tone: LOG_TONES.has(l.tone) ? l.tone : 'info',
      text: l.text.slice(0, 60)
    }));
}

function sanitizeRun(raw) {
  if (!raw || typeof raw !== 'object') return null;
  const squadIndex = clampInt(raw.squadIndex, 0, SQUAD_COUNT - 1, -1);
  const dungeonId = safeId(raw.dungeonId, 16);
  if (squadIndex < 0 || !dungeonId || !DUNGEON_BY_ID.has(dungeonId)) return null;
  if (raw.status !== 'running' && raw.status !== 'ready') return null;
  if (!Array.isArray(raw.party) || raw.party.length === 0 || raw.party.length > SQUAD_SIZE) return null;
  const party = raw.party.map(sanitizeAlly);
  if (party.some((u) => !u)) return null;
  const enemies = (Array.isArray(raw.enemies) ? raw.enemies.slice(0, 4) : []).map(sanitizeEnemy).filter(Boolean);
  const now = Date.now();
  const startedAt = clampInt(raw.startedAt, 0, 9_999_999_999_999, now);

  // Sanitize embedded loot books & materials
  const lootMats = Object.create(null);
  if (raw.loot && raw.loot.materials && typeof raw.loot.materials === 'object') {
    for (const k of Object.keys(raw.loot.materials)) {
      if (MATERIAL_BY_ID.has(k)) {
        lootMats[k] = clampInt(raw.loot.materials[k], 0, 999, 0);
      }
    }
  }
  const lootBooks = [];
  if (raw.loot && Array.isArray(raw.loot.books)) {
    for (const b of raw.loot.books.slice(0, 60)) {
      const sb = sanitizeBook(b);
      if (sb) lootBooks.push(sb);
    }
  }

  const cleanKills = Object.create(null);
  if (raw.kills && typeof raw.kills === 'object') {
    for (const k of Object.keys(raw.kills)) {
      if (ENEMY_BY_ID.has(k)) cleanKills[k] = clampInt(raw.kills[k], 0, 999, 0);
    }
  }

  const tally = Object.create(null);
  if (raw.tally && typeof raw.tally === 'object') {
    for (const u of party) {
      const t = raw.tally[u.id];
      if (!t || typeof t !== 'object') continue;
      tally[u.id] = {};
      for (const k of ['dealt', 'healed', 'taken', 'kills']) tally[u.id][k] = clampInt(t[k], 0, 9_999_999_999, 0);
    }
  }

  return {
    squadIndex,
    dungeonId,
    status: raw.status,
    result: ['clear', 'defeat', 'withdraw'].includes(raw.result) ? raw.result : (raw.status === 'ready' ? 'defeat' : null),
    startedAt,
    lastSimAt: clampInt(raw.lastSimAt, 0, 9_999_999_999_999, startedAt),
    nextStepAt: clampInt(raw.nextStepAt, 0, 9_999_999_999_999, now),
    targetDurationSec: DUNGEON_BY_ID.get(dungeonId).durationSec,
    bossSpawned: Boolean(raw.bossSpawned),
    inBattle: Boolean(raw.inBattle) && enemies.length > 0,
    isBossFight: Boolean(raw.isBossFight),
    roundNumber: clampInt(raw.roundNumber, 0, 999_999, 0),
    roundQueue: (Array.isArray(raw.roundQueue) ? raw.roundQueue.slice(0, 8) : [])
      .map((q) => ({ isAlly: Boolean(q && q.isAlly), id: safeId(q ? q.id : null, 48) }))
      .filter((q) => q.id),
    party,
    enemies,
    eliteKills: clampInt(raw.eliteKills, 0, 999, 0),
    tally,
    haul: haulBonusOf(party),
    logSeq: clampInt(raw.logSeq, 0, 9_999_999, 0),
    bookDropSeq: clampInt(raw.bookDropSeq, 0, 9_999_999, 0),
    rngState: clampInt(raw.rngState, 0, 0xffffffff, now >>> 0),
    progress: clampInt(raw.progress, 0, 100, 0),
    elapsedSec: clampInt(Math.floor(raw.elapsedSec || 0), 0, 9_999_999, 0),
    loot: {
      gold: clampInt(raw.loot ? raw.loot.gold : 0, 0, 9_999_999, 0),
      exp: clampInt(raw.loot ? raw.loot.exp : 0, 0, 9_999_999, 0),
      materials: lootMats,
      books: lootBooks
    },
    kills: cleanKills,
    logs: sanitizeLogs(raw.logs)
  };
}

export function sanitizeState(input) {
  const base = createInitialState();
  if (!input || typeof input !== 'object') return base;

  base.gold = clampInt(input.gold, 0, 999_999_999, base.gold);
  base.bookSeq = clampInt(input.bookSeq, 1, 999_999_999, 1);

  if (input.materials && typeof input.materials === 'object') {
    for (const k of Object.keys(input.materials)) {
      if (MATERIAL_BY_ID.has(k)) {
        const qty = clampInt(input.materials[k], 0, 99999, 0);
        if (qty > 0) base.materials[k] = qty;
      }
    }
  }

  if (input.equipmentOwned && typeof input.equipmentOwned === 'object') {
    for (const k of Object.keys(input.equipmentOwned)) {
      if (EQUIPMENT_BY_ID.has(k)) {
        const qty = clampInt(input.equipmentOwned[k], 0, 999, 0);
        if (qty > 0) base.equipmentOwned[k] = qty;
      }
    }
  }

  const validBookUids = new Set();
  if (Array.isArray(input.books)) {
    for (const b of input.books.slice(0, SKILL_BOOK_INVENTORY_CAP)) {
      const sb = sanitizeBook(b);
      if (sb && !validBookUids.has(sb.uid)) {
        validBookUids.add(sb.uid);
        base.books.push(sb);
      }
    }
  }

  // Adventurers (ensure starters always exist + validate equipment & book ownership uniqueness)
  const usedBooks = new Set();
  const usedEquipCounts = Object.create(null);
  if (input.adventurers && typeof input.adventurers === 'object') {
    for (const advDef of ADVENTURERS) {
      const rawAdv = input.adventurers[advDef.id];
      if (!rawAdv && !advDef.starter) continue;
      const src = rawAdv && typeof rawAdv === 'object' ? rawAdv : {};
      const equip = { weapon: null, armor: null, accessory: null };
      if (src.equip && typeof src.equip === 'object') {
        for (const slot of ['weapon', 'armor', 'accessory']) {
          const eid = safeId(src.equip[slot], 36);
          const eDef = eid ? EQUIPMENT_BY_ID.get(eid) : null;
          if (eDef && eDef.slot === slot) {
            const owned = base.equipmentOwned[eid] || 0;
            const used = usedEquipCounts[eid] || 0;
            if (used < owned) {
              equip[slot] = eid;
              usedEquipCounts[eid] = used + 1;
            }
          }
        }
      }

      const bookUids = [null, null, null];
      if (Array.isArray(src.bookUids)) {
        for (let i = 0; i < SKILL_BOOK_SLOTS; i += 1) {
          const uid = safeId(src.bookUids[i], 48);
          if (uid && validBookUids.has(uid) && !usedBooks.has(uid)) {
            bookUids[i] = uid;
            usedBooks.add(uid);
          }
        }
      }

      const disabledSkills = Object.create(null);
      if (src.disabledSkills && typeof src.disabledSkills === 'object') {
        for (const k of Object.keys(src.disabledSkills)) {
          const sk = safeId(k, 40);
          if (sk && src.disabledSkills[k] === true) disabledSkills[sk] = true;
        }
      }

      base.adventurers[advDef.id] = {
        id: advDef.id,
        level: clampInt(src.level, 1, LEVEL_CAP, 1),
        exp: clampInt(src.exp, 0, 9_999_999, 0),
        awaken: clampInt(src.awaken, 0, AWAKEN_CAP, 0),
        skillLv: clampInt(src.skillLv, 1, SKILL_LV_CAP, 1),
        equip,
        bookUids,
        disabledSkills
      };
    }
  }

  // Squads (prevent duplicate adventurer across squads)
  const assignedAdvs = new Set();
  if (Array.isArray(input.squads)) {
    const newSquads = [];
    for (let s = 0; s < SQUAD_COUNT; s += 1) {
      const row = Array.isArray(input.squads[s]) ? input.squads[s] : [];
      const cleanRow = [];
      for (let m = 0; m < SQUAD_SIZE; m += 1) {
        const id = safeId(row[m], 24);
        if (id && base.adventurers[id] && !assignedAdvs.has(id)) {
          assignedAdvs.add(id);
          cleanRow.push(id);
        } else {
          cleanRow.push(null);
        }
      }
      newSquads.push(cleanRow);
    }
    base.squads = newSquads;
  }

  if (Array.isArray(input.runs)) {
    for (let s = 0; s < SQUAD_COUNT; s += 1) {
      const run = sanitizeRun(input.runs[s]);
      base.runs[s] = run && run.squadIndex === s ? run : null;
    }
  }

  if (Array.isArray(input.lastDungeons)) {
    for (let s = 0; s < SQUAD_COUNT; s += 1) {
      const id = safeId(input.lastDungeons[s], 16);
      if (id && DUNGEON_BY_ID.has(id)) base.lastDungeons[s] = id;
    }
  }

  if (input.clearedDungeons && typeof input.clearedDungeons === 'object') {
    for (const k of Object.keys(input.clearedDungeons)) {
      if (DUNGEON_BY_ID.has(k)) {
        const cnt = clampInt(input.clearedDungeons[k], 0, 999_999, 0);
        if (cnt > 0) base.clearedDungeons[k] = cnt;
      }
    }
  }

  if (input.kills && typeof input.kills === 'object') {
    for (const k of Object.keys(input.kills)) {
      if (ENEMY_BY_ID.has(k)) {
        const cnt = clampInt(input.kills[k], 0, 9_999_999, 0);
        if (cnt > 0) base.kills[k] = cnt;
      }
    }
  }

  if (input.stats && typeof input.stats === 'object') {
    base.stats.totalDispatches = clampInt(input.stats.totalDispatches, 0, 9_999_999, 0);
    base.stats.totalClears = clampInt(input.stats.totalClears, 0, 9_999_999, 0);
    base.stats.totalCrafts = clampInt(input.stats.totalCrafts, 0, 9_999_999, 0);
    base.stats.totalBooksObtained = clampInt(input.stats.totalBooksObtained, 0, 9_999_999, 0);
    base.stats.totalRefines = clampInt(input.stats.totalRefines, 0, 9_999_999, 0);
    base.stats.eliteKills = clampInt(input.stats.eliteKills, 0, 9_999_999, 0);
  }

  if (input.goals && typeof input.goals === 'object') {
    for (const k of Object.keys(input.goals)) {
      if (GOAL_BY_ID.has(k) && input.goals[k] === true) base.goals[k] = true;
    }
  }

  if (input.settings && typeof input.settings === 'object') {
    base.settings.fontLarge = Boolean(input.settings.fontLarge);
    base.settings.reduceMotion = Boolean(input.settings.reduceMotion);
  }

  base.lastSavedAt = clampInt(input.lastSavedAt, 0, 9_999_999_999_999, Date.now());
  return base;
}

// A damaged main slot must never be copied over the good spare
let primaryIsSound = false;
let writeQueue = Promise.resolve();

async function readAndVerifySlot(storageKey) {
  try {
    const raw = localStorage.getItem(storageKey);
    if (!raw) return { status: 'empty', data: null };
    const env = safeJsonParse(raw);
    if (!env || typeof env.payload !== 'string' || typeof env.sig !== 'string') {
      return { status: 'corrupt', data: null };
    }
    const valid = await verifyPayload(env.payload, env.sig);
    if (!valid) {
      return { status: 'tampered', data: null };
    }
    const parsed = safeJsonParse(env.payload);
    if (!parsed || parsed.v !== SAVE_VERSION || !parsed.data) {
      return { status: 'corrupt', data: null };
    }
    return { status: 'ok', data: sanitizeState(parsed.data) };
  } catch {
    return { status: 'error', data: null };
  }
}

export async function loadSavedState() {
  const primary = await readAndVerifySlot(PRIMARY_KEY);
  primaryIsSound = primary.status === 'ok';
  if (primaryIsSound) {
    return { state: primary.data, integrity: '正常に読み込みました' };
  }
  const backup = await readAndVerifySlot(BACKUP_KEY);
  if (backup.status === 'ok') {
    return { state: backup.data, integrity: '控えの記録から復旧しました' };
  }
  if (primary.status === 'empty' && backup.status === 'empty') {
    return { state: createInitialState(), integrity: '新しい記録を始めました' };
  }
  return { state: createInitialState(), integrity: '記録が壊れていたため最初から始めました' };
}

/* Writes go out one after another, so an older save can never land on top of a newer one */
export function persistState(state) {
  const job = writeQueue.then(() => writeState(state));
  writeQueue = job.catch(() => false);
  return job;
}

async function writeState(state) {
  try {
    state.lastSavedAt = Date.now();
    const payload = JSON.stringify({ v: SAVE_VERSION, data: state });
    const sig = await signPayload(payload);
    const envelope = JSON.stringify({ payload, sig });
    const prevPrimary = localStorage.getItem(PRIMARY_KEY);
    if (prevPrimary && primaryIsSound) {
      localStorage.setItem(BACKUP_KEY, prevPrimary);
    }
    localStorage.setItem(PRIMARY_KEY, envelope);
    primaryIsSound = true;
    return true;
  } catch {
    return false;
  }
}

export function clearSavedState() {
  try {
    localStorage.removeItem(PRIMARY_KEY);
    localStorage.removeItem(BACKUP_KEY);
  } catch {
    // ignore storage errors
  }
}
