'use strict';

import {
  LEVEL_CAP,
  AWAKEN_CAP,
  SKILL_LV_CAP,
  SQUAD_COUNT,
  SQUAD_SIZE,
  SKILL_BOOK_SLOTS,
  SKILL_BOOK_INVENTORY_CAP,
  expForNextLevel,
  awakenGoldCost,
  skillEnhanceGoldCost
} from '../data/constants.js';
import { ADVENTURERS, ADVENTURER_BY_ID } from '../data/adventurers.js';
import { EQUIPMENT, EQUIPMENT_BY_ID } from '../data/equipment.js';
import { DUNGEONS, DUNGEON_BY_ID } from '../data/dungeons.js';
import { BOOK_ARCHETYPE_BY_ID, REFINE_INPUT, refineTargetOf, refineGoldCost } from '../data/materials.js';
import { GOALS, goalProgress } from '../data/goals.js';
import { computeAdventurerStats, scoreBookForAdv } from '../engine/stats.js';
import { createExpeditionRun, advanceExpeditionTo, withdrawExpedition } from '../engine/combat.js';
import { personalName } from '../data/labels.js';
import { createInitialState, persistState, clearSavedState } from '../engine/storage.js';

const RUN_SAVE_INTERVAL_MS = 15_000;

export function createStore(initialState, initialIntegrity) {
  let state = initialState;
  let integrityStatus = initialIntegrity || '正常に保存しています';
  let saveTimer = null;
  let saveFailed = false;
  let lastRunSaveAt = 0;

  // Ephemeral UI selection state (never persisted in save)
  const ui = {
    tab: 'dispatch', // dispatch | party | roster | equip | archive | settings
    squadIdx: 0,
    dungeonId: 'd01',
    // Party sub-state
    partySlotIdx: 0,
    partyActionMode: 'slots', // slots | pickMember | pickEquip
    partyEquipSlot: 'weapon',
    // Roster sub-state
    rosterSub: 'list', // list | grow | loadout | books
    rosterAdvId: 'berta',
    rosterDetailMode: 'grow', // grow | books | pickBook | pickEquip
    rosterBookSlotIdx: 0,
    rosterEquipSlot: 'weapon',
    selectedBookUid: null,
    bookFilter: 'all', // all | free
    bookSort: 'new', // new | kind
    // Equip sub-state
    equipSub: 'craft', // craft | owned | mats
    equipSlotFilter: 'weapon', // weapon | armor | accessory
    equipSort: 'tier', // tier | craftable
    selectedEquipId: null, // chosen by suggestRecipe() when the tab is first opened
    // Archive sub-state
    archiveSub: 'enemies', // enemies | equips | books | stats | goals
    selectedArchiveId: 'e01_1',
    // What each squad's last claim brought back; shown until the player moves on
    claimReports: [null, null, null, null]
  };

  const listeners = new Set();

  function emit(kind = 'full') {
    for (const fn of listeners) fn(kind);
  }

  function saveNow() {
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    persistState(state).then((ok) => {
      integrityStatus = ok ? '正常に保存しています' : '保存できませんでした。端末の空き容量を確認してください';
      saveFailed = !ok;
    });
  }

  /* The first request sets the deadline and later ones ride along, so a busy screen cannot keep pushing it back */
  function scheduleSave(immediate = false) {
    if (immediate) saveNow();
    else if (!saveTimer) saveTimer = setTimeout(saveNow, 350);
  }

  /* A run replays identically from its last saved step, so while squads are out one save now and then is enough */
  function saveRunProgress(nowMs) {
    if (nowMs - lastRunSaveAt < RUN_SAVE_INTERVAL_MS) return;
    lastRunSaveAt = nowMs;
    scheduleSave();
  }

  function isDungeonUnlocked(dungeonId) {
    const d = DUNGEON_BY_ID.get(dungeonId);
    if (!d) return false;
    if (!d.unlockBy) return true;
    return (state.clearedDungeons[d.unlockBy] || 0) > 0;
  }

  /* Where this squad was last sent, or the deepest open dungeon if it has never left */
  function getSquadDungeonId(squadIdx) {
    const last = state.lastDungeons[squadIdx] || (state.runs[squadIdx] && state.runs[squadIdx].dungeonId);
    if (last && isDungeonUnlocked(last)) return last;
    const open = DUNGEONS.filter((d) => !d.side && isDungeonUnlocked(d.id));
    return open[open.length - 1].id;
  }

  function isAdventurerUnlocked(advId) {
    const def = ADVENTURER_BY_ID.get(advId);
    if (!def) return false;
    if (def.starter) return true;
    if (!def.unlockDungeon) return true;
    return (state.clearedDungeons[def.unlockDungeon] || 0) > 0;
  }

  function isEquipRecipeUnlocked(equip) {
    if (!equip.unlockDungeon) return true;
    if ((state.clearedDungeons[equip.unlockDungeon] || 0) > 0) return true;
    for (const matId of Object.keys(equip.mats || {})) {
      if ((state.materials[matId] || 0) > 0) return true;
    }
    return false;
  }

  function getSquadIndexOfAdventurer(advId) {
    for (let s = 0; s < SQUAD_COUNT; s += 1) {
      if (state.squads[s].includes(advId)) return s;
    }
    return -1;
  }

  function isAdventurerDispatched(advId) {
    const s = getSquadIndexOfAdventurer(advId);
    if (s < 0) return false;
    return state.runs[s] !== null;
  }

  function getAdventurerBusyLabel(advId) {
    const s = getSquadIndexOfAdventurer(advId);
    if (s < 0 || !state.runs[s]) return '';
    return state.runs[s].status === 'ready' ? '受取待ち' : '派遣中';
  }

  function isSquadLocked(squadIdx) {
    return state.runs[squadIdx] !== null;
  }

  function getEquipUsageCount(equipId) {
    let count = 0;
    for (const adv of Object.values(state.adventurers)) {
      if (adv.equip.weapon === equipId) count += 1;
      if (adv.equip.armor === equipId) count += 1;
      if (adv.equip.accessory === equipId) count += 1;
    }
    return count;
  }

  function getEquipFreeCount(equipId) {
    return Math.max(0, (state.equipmentOwned[equipId] || 0) - getEquipUsageCount(equipId));
  }

  function getBookHolder(uid) {
    for (const adv of Object.values(state.adventurers)) {
      if (adv.bookUids.includes(uid)) return adv.id;
    }
    return null;
  }

  function hasCraftMaterials(equipId) {
    const eq = EQUIPMENT_BY_ID.get(equipId);
    return Boolean(eq) && Object.entries(eq.mats).every(([matId, need]) => (state.materials[matId] || 0) >= need);
  }

  function canCraftEquip(equipId) {
    const eq = EQUIPMENT_BY_ID.get(equipId);
    if (!eq || !isEquipRecipeUnlocked(eq)) return false;
    return state.gold >= eq.cost && hasCraftMaterials(equipId);
  }

  /* What to show first in a slot: the strongest piece that can be made now, or else the strongest known */
  function suggestRecipe(slot) {
    const known = EQUIPMENT.filter((e) => e.slot === slot && isEquipRecipeUnlocked(e));
    const ready = known.filter((e) => canCraftEquip(e.id));
    return (ready.length > 0 ? ready : known).reduce((best, e) => (e.tier > best.tier ? e : best)).id;
  }

  function hasReadyReturn() {
    return state.runs.some((r) => r && r.status === 'ready');
  }

  /* ==================== ACTIONS ==================== */
  function clearClaimReports() {
    ui.claimReports = [null, null, null, null];
  }

  function setTab(tab) {
    ui.tab = tab;
    clearClaimReports();
    if (tab === 'party') ui.partyActionMode = 'slots';
    if (tab === 'equip' && !ui.selectedEquipId) {
      ui.selectedEquipId = suggestRecipe(ui.equipSlotFilter);
    }
    if (tab === 'roster' && !state.adventurers[ui.rosterAdvId]) {
      ui.rosterAdvId = 'berta';
    }
    emit('full');
  }

  function selectSquad(idx) {
    if (idx < 0 || idx >= SQUAD_COUNT) return;
    if (idx !== ui.squadIdx) {
      ui.claimReports[ui.squadIdx] = null;
      ui.dungeonId = getSquadDungeonId(idx);
    }
    ui.squadIdx = idx;
    ui.partyActionMode = 'slots';
    emit('full');
  }

  function selectDungeon(dungeonId) {
    if (!isDungeonUnlocked(dungeonId)) return;
    ui.dungeonId = dungeonId;
    ui.claimReports[ui.squadIdx] = null;
    emit('full');
  }

  /* Starts the run without saving or drawing, so several squads can leave in one go */
  function startRun(squadIdx, dungeonId) {
    if (isSquadLocked(squadIdx)) return false;
    if (!isDungeonUnlocked(dungeonId)) return false;
    const members = state.squads[squadIdx].filter(Boolean);
    if (members.length === 0) return false;

    const run = createExpeditionRun(squadIdx, dungeonId, state.squads[squadIdx], state, Date.now());
    if (!run) return false;
    state.runs[squadIdx] = run;
    state.lastDungeons[squadIdx] = dungeonId;
    state.stats.totalDispatches += 1;
    return true;
  }

  function dispatchSquad(squadIdx, dungeonId) {
    if (!startRun(squadIdx, dungeonId)) return false;
    ui.dungeonId = dungeonId;
    ui.claimReports[squadIdx] = null;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function withdrawSquad(squadIdx) {
    if (!withdrawExpedition(state.runs[squadIdx])) return false;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function grantExpToAdventurer(advState, expGain) {
    if (!advState || advState.level >= LEVEL_CAP) return 0;
    advState.exp += expGain;
    let gainedLevels = 0;
    while (advState.level < LEVEL_CAP) {
      const need = expForNextLevel(advState.level);
      if (advState.exp < need) break;
      advState.exp -= need;
      advState.level += 1;
      gainedLevels += 1;
    }
    if (advState.level >= LEVEL_CAP) advState.exp = 0;
    return gainedLevels;
  }

  function describeLevelUps(ups, partySize) {
    if (ups.length === 0) return '上昇なし';
    const [first] = ups;
    const allSame = ups.length === partySize && ups.every((u) => u.before === first.before && u.after === first.after);
    if (allSame) return `${partySize > 1 ? '全員' : first.name} ${first.before}→${first.after}`;
    return ups.map((u) => `${u.name}${u.after}`).join(' ');
  }

  /* Pays out every goal reached so far. Returns the ones that are new. */
  function settleGoals() {
    const reached = GOALS.filter((g) => !state.goals[g.id] && goalProgress(g, state) >= g.need);
    for (const g of reached) {
      state.goals[g.id] = true;
      state.gold = Math.min(999_999_999, state.gold + g.gold);
    }
    return reached;
  }

  /* Moves a returned squad's haul into the save and records what changed. No saving or drawing here. */
  function settleRun(squadIdx) {
    const run = state.runs[squadIdx];
    if (!run || run.status !== 'ready') return null;
    let firstClear = false;
    let overflowBooks = 0;

    const dungeon = DUNGEON_BY_ID.get(run.dungeonId);
    const dungeonId = run.dungeonId;

    // Gold & materials
    state.gold = Math.min(999_999_999, state.gold + run.loot.gold);
    for (const [matId, qty] of Object.entries(run.loot.materials)) {
      state.materials[matId] = Math.min(99999, (state.materials[matId] || 0) + qty);
    }

    // Kills
    for (const [enemyId, cnt] of Object.entries(run.kills)) {
      state.kills[enemyId] = Math.min(9_999_999, (state.kills[enemyId] || 0) + cnt);
    }

    state.stats.eliteKills = Math.min(9_999_999, state.stats.eliteKills + (run.eliteKills || 0));

    // First clear bonus
    if (run.result === 'clear' && dungeon) {
      const wasFirst = !(state.clearedDungeons[dungeonId] > 0);
      state.clearedDungeons[dungeonId] = (state.clearedDungeons[dungeonId] || 0) + 1;
      state.stats.totalClears += 1;
      if (wasFirst) {
        firstClear = true;
        state.gold = Math.min(999_999_999, state.gold + dungeon.firstClearGold);
      }
    }

    // Skill books (respect 200 cap; excess converts cleanly to gold!)
    for (const book of run.loot.books) {
      state.stats.totalBooksObtained += 1;
      if (state.books.length < SKILL_BOOK_INVENTORY_CAP) {
        book.uid = `bk_${Date.now().toString(36)}_${state.bookSeq++}`;
        state.books.unshift(book);
      } else {
        overflowBooks += 1;
        const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
        state.gold = Math.min(999_999_999, state.gold + (arch ? arch.sellGold : 500));
      }
    }

    // EXP to participating members
    const levelUps = [];
    for (const m of run.party) {
      const adv = state.adventurers[m.id];
      if (!adv) continue;
      const before = adv.level;
      if (grantExpToAdventurer(adv, run.loot.exp) > 0) {
        levelUps.push({ name: personalName(m.name), before, after: adv.level });
      }
    }

    state.runs[squadIdx] = null;

    const rows = [];
    if (firstClear) {
      const next = DUNGEONS.filter((d) => d.unlockBy === dungeonId);
      const hires = ADVENTURERS.filter((a) => a.unlockDungeon === dungeonId && !state.adventurers[a.id]);
      for (const d of next) rows.push({ label: '解放', tone: 'boss', text: d.side ? `寄り道「${d.name}」` : d.name });
      if (hires.length > 0) {
        rows.push({ label: '雇用', tone: 'crit', text: `${hires.map((a) => personalName(a.name)).join('・')}を雇えます` });
      }
    }
    const goals = settleGoals();
    if (goals.length > 0) {
      const bonus = goals.reduce((sum, g) => sum + g.gold, 0);
      const more = goals.length > 1 ? `ほか${goals.length - 1}件` : '';
      rows.push({ label: '目標', tone: 'crit', text: `「${goals[0].name}」${more} +${bonus.toLocaleString()}G` });
    }
    rows.push({ label: 'Lv', tone: 'heal', text: describeLevelUps(levelUps, run.party.length) });
    if (overflowBooks > 0) {
      rows.push({ label: '書', tone: 'dmg', text: `所持上限のため${overflowBooks}冊を換金` });
    }
    const gold = run.loot.gold + (firstClear ? dungeon.firstClearGold : 0);
    ui.claimReports[squadIdx] = {
      dungeonId,
      summary: `+${gold.toLocaleString()}G  EXP+${run.loot.exp.toLocaleString()}`,
      rows
    };
    return ui.claimReports[squadIdx];
  }

  function claimSquad(squadIdx, autoRedispatch = false) {
    const report = settleRun(squadIdx);
    if (!report) return false;
    ui.dungeonId = report.dungeonId;
    if (autoRedispatch) startRun(squadIdx, report.dungeonId);
    scheduleSave(true);
    emit('full');
    return true;
  }

  function claimAllReady(autoRedispatch = false) {
    let any = false;
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const report = settleRun(i);
      if (!report) continue;
      if (autoRedispatch) startRun(i, report.dungeonId);
      any = true;
    }
    if (!any) return false;
    ui.dungeonId = getSquadDungeonId(ui.squadIdx);
    scheduleSave(true);
    emit('full');
    return true;
  }

  function hireAdventurer(advId) {
    if (state.adventurers[advId]) return false;
    const def = ADVENTURER_BY_ID.get(advId);
    if (!def || !isAdventurerUnlocked(advId)) return false;
    if (state.gold < def.hireCost) return false;

    state.gold -= def.hireCost;
    state.adventurers[advId] = {
      id: advId,
      level: 1,
      exp: 0,
      awaken: 0,
      skillLv: 1,
      equip: { weapon: null, armor: null, accessory: null },
      bookUids: [null, null, null],
      disabledSkills: Object.create(null)
    };
    ui.rosterAdvId = advId;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function awakenAdventurer(advId) {
    const adv = state.adventurers[advId];
    if (!adv || adv.awaken >= AWAKEN_CAP || isAdventurerDispatched(advId)) return false;
    const cost = awakenGoldCost(adv.awaken);
    if (state.gold < cost) return false;
    state.gold -= cost;
    adv.awaken += 1;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function enhanceUniqueSkill(advId) {
    const adv = state.adventurers[advId];
    if (!adv || adv.skillLv >= SKILL_LV_CAP || isAdventurerDispatched(advId)) return false;
    const cost = skillEnhanceGoldCost(adv.skillLv);
    if (state.gold < cost) return false;
    state.gold -= cost;
    adv.skillLv += 1;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function toggleSkillEnabled(advId, skillKey) {
    const adv = state.adventurers[advId];
    if (!adv || isAdventurerDispatched(advId)) return false;
    if (adv.disabledSkills[skillKey]) {
      delete adv.disabledSkills[skillKey];
    } else {
      adv.disabledSkills[skillKey] = true;
    }
    scheduleSave();
    emit('full');
    return true;
  }

  function assignSquadSlot(squadIdx, slotIdx, advId) {
    if (isSquadLocked(squadIdx)) return false;
    if (slotIdx < 0 || slotIdx >= SQUAD_SIZE) return false;

    if (advId === null) {
      state.squads[squadIdx][slotIdx] = null;
      scheduleSave();
      emit('full');
      return true;
    }

    if (!state.adventurers[advId] || isAdventurerDispatched(advId)) return false;
    const displaced = state.squads[squadIdx][slotIdx];
    const wasEmpty = displaced === null;
    const from = getSquadIndexOfAdventurer(advId);
    if (from >= 0) {
      // Trade places: whoever stood here takes the slot the newcomer leaves
      state.squads[from][state.squads[from].indexOf(advId)] = displaced === advId ? null : displaced;
    }
    state.squads[squadIdx][slotIdx] = advId;
    // Filling an empty squad: move straight on to the next empty slot instead of closing the list
    const nextEmpty = state.squads[squadIdx].indexOf(null);
    const canContinue = ADVENTURERS.some((a) => state.adventurers[a.id] && getSquadIndexOfAdventurer(a.id) < 0);
    if (wasEmpty && nextEmpty >= 0 && canContinue) {
      ui.partySlotIdx = nextEmpty;
    } else {
      ui.partyActionMode = 'slots';
    }
    scheduleSave();
    emit('full');
    return true;
  }

  function craftEquipment(equipId) {
    if (!canCraftEquip(equipId)) return false;
    const eq = EQUIPMENT_BY_ID.get(equipId);
    state.gold -= eq.cost;
    for (const [matId, need] of Object.entries(eq.mats)) {
      state.materials[matId] = Math.max(0, (state.materials[matId] || 0) - need);
    }
    state.equipmentOwned[equipId] = (state.equipmentOwned[equipId] || 0) + 1;
    state.stats.totalCrafts += 1;
    scheduleSave(true);
    emit('full');
    return true;
  }

  function setAdventurerEquip(advId, slot, equipId) {
    const adv = state.adventurers[advId];
    if (!adv || isAdventurerDispatched(advId)) return false;
    if (equipId === null) {
      adv.equip[slot] = null;
      scheduleSave();
      emit('full');
      return true;
    }
    const eq = EQUIPMENT_BY_ID.get(equipId);
    if (!eq || eq.slot !== slot) return false;
    if (adv.equip[slot] === equipId) return true;
    if (getEquipFreeCount(equipId) <= 0) return false;
    adv.equip[slot] = equipId;
    scheduleSave();
    emit('full');
    return true;
  }

  function autoEquipSquad(squadIdx) {
    if (isSquadLocked(squadIdx)) return false;
    const members = state.squads[squadIdx].filter(Boolean);
    if (members.length === 0) return false;

    // First unequip current squad members so pool is recalculated cleanly among them
    for (const id of members) {
      const adv = state.adventurers[id];
      if (!adv) continue;
      adv.equip.weapon = null;
      adv.equip.armor = null;
      adv.equip.accessory = null;
    }

    for (const slot of ['weapon', 'armor', 'accessory']) {
      for (const id of members) {
        const adv = state.adventurers[id];
        if (!adv) continue;
        let bestId = null;
        let bestScore = 0;
        for (const eq of EQUIPMENT) {
          if (eq.slot !== slot) continue;
          if (getEquipFreeCount(eq.id) <= 0) continue;
          const sc = computeAdventurerStats({ ...adv, equip: { ...adv.equip, [slot]: eq.id } }, state).power;
          if (sc > bestScore) {
            bestScore = sc;
            bestId = eq.id;
          }
        }
        if (bestId) adv.equip[slot] = bestId;
      }
    }

    scheduleSave();
    emit('full');
    return true;
  }

  /* Fills this adventurer's three slots with the best of the books nobody else is using */
  function autoAssignBooks(advId) {
    const adv = state.adventurers[advId];
    if (!adv || isAdventurerDispatched(advId)) return false;
    const pool = state.books
      .filter((b) => {
        const holder = getBookHolder(b.uid);
        return !holder || holder === advId;
      })
      .map((b) => ({ uid: b.uid, score: scoreBookForAdv(b, adv, state) }))
      .sort((a, b) => b.score - a.score);
    if (pool.length === 0) return false;
    for (let i = 0; i < SKILL_BOOK_SLOTS; i += 1) adv.bookUids[i] = pool[i] ? pool[i].uid : null;
    ui.selectedBookUid = null;
    scheduleSave();
    emit('full');
    return true;
  }

  /* What one tap on 精錬 would do right now; ten batches at once when there is plenty */
  function getRefinePlan(matId) {
    const target = refineTargetOf(matId);
    if (!target || !isDungeonUnlocked(target.dungeonId)) return { target, batches: 0, reason: '未解放' };
    const have = state.materials[matId] || 0;
    const cost = refineGoldCost(target);
    const affordable = Math.min(Math.floor(have / REFINE_INPUT), Math.floor(state.gold / cost));
    const batches = affordable >= 10 ? 10 : Math.min(1, affordable);
    const reason = have < REFINE_INPUT ? '素材不足' : (state.gold < cost ? '資金不足' : '');
    return { target, batches, cost, reason };
  }

  function refineMaterial(matId) {
    const { target, batches, cost } = getRefinePlan(matId);
    if (batches === 0) return false;
    state.materials[matId] -= REFINE_INPUT * batches;
    state.gold -= cost * batches;
    state.materials[target.id] = Math.min(99999, (state.materials[target.id] || 0) + batches);
    state.stats.totalRefines += batches;
    scheduleSave();
    emit('full');
    return true;
  }

  function assignSkillBook(advId, slotIdx, uid) {
    const adv = state.adventurers[advId];
    if (!adv || isAdventurerDispatched(advId)) return false;
    if (slotIdx < 0 || slotIdx >= SKILL_BOOK_SLOTS) return false;

    if (uid === null) {
      adv.bookUids[slotIdx] = null;
      scheduleSave();
      emit('full');
      return true;
    }

    const exists = state.books.some((b) => b.uid === uid);
    if (!exists) return false;
    const holder = getBookHolder(uid);
    if (holder && holder !== advId) return false;

    // Remove from another slot on same adventurer if moving
    const oldIdx = adv.bookUids.indexOf(uid);
    if (oldIdx >= 0) adv.bookUids[oldIdx] = null;
    adv.bookUids[slotIdx] = uid;
    ui.rosterDetailMode = 'books';
    scheduleSave();
    emit('full');
    return true;
  }

  function toggleBookLock(uid) {
    const book = state.books.find((b) => b.uid === uid);
    if (!book) return false;
    book.locked = !book.locked;
    scheduleSave();
    emit('full');
    return true;
  }

  function sellBook(uid) {
    const idx = state.books.findIndex((b) => b.uid === uid);
    if (idx < 0) return false;
    const book = state.books[idx];
    if (book.locked || getBookHolder(uid)) return false;
    const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
    state.gold = Math.min(999_999_999, state.gold + (arch ? arch.sellGold : 400));
    state.books.splice(idx, 1);
    if (ui.selectedBookUid === uid) ui.selectedBookUid = null;
    scheduleSave();
    emit('full');
    return true;
  }

  function sellAllUnlockedFreeBooks() {
    let sold = 0;
    let earned = 0;
    const kept = [];
    for (const book of state.books) {
      if (book.locked || getBookHolder(book.uid)) {
        kept.push(book);
      } else {
        const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
        earned += arch ? arch.sellGold : 400;
        sold += 1;
      }
    }
    if (sold === 0) return 0;
    state.books = kept;
    state.gold = Math.min(999_999_999, state.gold + earned);
    if (ui.selectedBookUid && !kept.some((b) => b.uid === ui.selectedBookUid)) {
      ui.selectedBookUid = null;
    }
    scheduleSave(true);
    emit('full');
    return sold;
  }

  function toggleSetting(key) {
    if (key === 'fontLarge') state.settings.fontLarge = !state.settings.fontLarge;
    if (key === 'reduceMotion') state.settings.reduceMotion = !state.settings.reduceMotion;
    scheduleSave();
    emit('full');
  }

  function resetAllData() {
    clearSavedState();
    state = createInitialState();
    integrityStatus = '最初の状態に戻しました';
    ui.tab = 'dispatch';
    ui.squadIdx = 0;
    ui.dungeonId = 'd01';
    ui.rosterAdvId = 'berta';
    ui.selectedBookUid = null;
    clearClaimReports();
    scheduleSave(true);
    emit('full');
  }

  function tickRuns(nowMs) {
    let anyChanged = false;
    let anyStatusChanged = false;
    let anyActive = false;

    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const run = state.runs[i];
      if (!run || run.status !== 'running') continue;
      anyActive = true;
      const beforeStatus = run.status;
      const changed = advanceExpeditionTo(run, nowMs);
      if (changed) anyChanged = true;
      if (run.status !== beforeStatus) anyStatusChanged = true;
    }

    if (anyStatusChanged) {
      scheduleSave(true);
      emit('status');
    } else if (anyChanged) {
      saveRunProgress(nowMs);
      emit('tick');
    }

    return anyActive;
  }

  ui.dungeonId = getSquadDungeonId(ui.squadIdx);

  return {
    getState: () => state,
    getUi: () => ui,
    getIntegrity: () => integrityStatus,
    hasSaveFailed: () => saveFailed,
    saveNow,
    subscribe: (fn) => {
      listeners.add(fn);
      return () => listeners.delete(fn);
    },
    // Queries
    isDungeonUnlocked,
    isAdventurerUnlocked,
    isEquipRecipeUnlocked,
    getSquadIndexOfAdventurer,
    isAdventurerDispatched,
    getAdventurerBusyLabel,
    isSquadLocked,
    getEquipUsageCount,
    getEquipFreeCount,
    getBookHolder,
    canCraftEquip,
    hasCraftMaterials,
    suggestRecipe,
    hasReadyReturn,
    getRefinePlan,
    // Mutations
    setTab,
    selectSquad,
    selectDungeon,
    dispatchSquad,
    withdrawSquad,
    claimSquad,
    claimAllReady,
    hireAdventurer,
    awakenAdventurer,
    enhanceUniqueSkill,
    toggleSkillEnabled,
    assignSquadSlot,
    craftEquipment,
    setAdventurerEquip,
    autoEquipSquad,
    assignSkillBook,
    autoAssignBooks,
    refineMaterial,
    toggleBookLock,
    sellBook,
    sellAllUnlockedFreeBooks,
    toggleSetting,
    resetAllData,
    tickRuns,
    emit
  };
}
