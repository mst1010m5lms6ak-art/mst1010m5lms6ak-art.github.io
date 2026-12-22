'use strict';

import {
  EQUIP_SLOTS,
  SQUAD_COUNT,
  SQUAD_SIZE,
  SKILL_BOOK_SLOTS,
  AWAKEN_CAP,
  SKILL_LV_CAP,
  SKILL_KINDS,
  SKILL_SCOPES,
  awakenGoldCost,
  skillEnhanceGoldCost
} from '../data/constants.js';
import { ADVENTURERS, ADVENTURER_BY_ID } from '../data/adventurers.js';
import { EQUIPMENT, EQUIPMENT_BY_ID } from '../data/equipment.js';
import { DUNGEONS, DUNGEON_BY_ID, dungeonLabel } from '../data/dungeons.js';
import { GOALS, goalProgress } from '../data/goals.js';
import { MATERIALS, BOOK_ARCHETYPES, BOOK_ARCHETYPE_BY_ID } from '../data/materials.js';
import { ACTIVE_BY_ID, PASSIVE_BY_ID } from '../data/skills.js';
import { personalName, statDiffs, bookPassiveLine, shortNumber } from '../data/labels.js';
import { computeAdventurerStats, scoreBookForAdv, resolveUniqueSkill } from '../engine/stats.js';
import { isRunOvertime } from '../engine/combat.js';
import { el, btn, createNavIcon, bindScrollMemory, rememberScroll, showConfirm } from '../dom.js';
import { elementMark, facts, weaknessMarks } from './parts.js';

const NAV_TABS = Object.freeze([
  { id: 'dispatch', label: '派遣' },
  { id: 'party',    label: '編成' },
  { id: 'roster',   label: '冒険者' },
  { id: 'equip',    label: '装備' },
  { id: 'archive',  label: '図鑑' },
  { id: 'settings', label: '設定' }
]);

const SLOT_TABS = Object.values(EQUIP_SLOTS).map((s) => [s.id, s.label]);

// The two ways to close a trip are spelled out until the player has done it a few times
const HINT_UNTIL_DISPATCHES = 5;

function squadStatus(state, idx) {
  const run = state.runs[idx];
  if (run) {
    if (run.status === 'ready') return { text: '帰還', ready: true };
    if (run.inBattle && run.isBossFight) return { text: 'ボス戦', ready: false };
    return { text: `${run.progress}%`, ready: false };
  }
  const cnt = state.squads[idx].filter(Boolean).length;
  return { text: cnt > 0 ? `待機 ${cnt}名` : '未編成', ready: false };
}

function tallyText(run, id) {
  const t = run.tally[id] || { dealt: 0, healed: 0, taken: 0, kills: 0 };
  return [shortNumber(t.dealt), shortNumber(t.healed), shortNumber(t.taken), String(t.kills)];
}

function runLootText(run) {
  const mats = Object.values(run.loot.materials).reduce((a, b) => a + b, 0);
  return `+${run.loot.gold.toLocaleString()}G  EXP+${run.loot.exp.toLocaleString()}  素材${mats}  書${run.loot.books.length}`;
}

/* Equipment a member still lacks matters more in a list than the names of what they wear */
function gearFacts(adv) {
  const missing = Object.values(EQUIP_SLOTS).filter((s) => !adv.equip[s.id]).map((s) => s.label);
  return missing.length > 0 ? el('span', 'is-new', `${missing.join('・')}なし`) : null;
}

/* children: strings become the title and the lines under it */
function rowInfo(title, ...lines) {
  const info = el('div', 'row-info');
  const titleEl = el('div', 'row-title truncate');
  titleEl.append(...[].concat(title));
  info.appendChild(titleEl);
  for (const line of lines) {
    if (line) info.appendChild(line instanceof Node ? line : el('div', 'row-sub num truncate', line));
  }
  return info;
}

const subFacts = (...parts) => facts('row-sub num', parts);

/* For text that is only useful when it can be read to the end. Always two lines tall, so rows stay even. */
const subWrapped = (...parts) => facts('row-sub is-wrapped num', parts);

const roundGold = (n) => (n >= 10_000 ? `${(n / 10_000).toLocaleString()}万G` : `${n.toLocaleString()}G`);

function rowEnd(content, className = '') {
  const box = el('div', `row-end num ${className}`.trim());
  if (content) box.append(content);
  return box;
}

export function createLowerView(bodyEl, navEl, store) {
  let squadBtnRefs = null;
  let navDotRef = null;
  let runRefs = null;

  /* ==================== SHARED PIECES ==================== */
  function renderNav() {
    navEl.replaceChildren();
    const activeTab = store.getUi().tab;
    for (const t of NAV_TABS) {
      const b = btn(`nav-btn${activeTab === t.id ? ' is-active' : ''}`, '', () => store.setTab(t.id));
      b.setAttribute('aria-current', activeTab === t.id ? 'page' : 'false');
      b.append(createNavIcon(t.id), el('span', '', t.label));
      if (t.id === 'dispatch') {
        navDotRef = el('span', 'dot');
        navDotRef.hidden = !store.hasReadyReturn();
        b.appendChild(navDotRef);
      }
      navEl.appendChild(b);
    }
  }

  function addSquadStrip() {
    const state = store.getState();
    const strip = el('div', 'strip');
    squadBtnRefs = [];
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const info = squadStatus(state, i);
      const b = btn(`strip-btn is-squad${store.getUi().squadIdx === i ? ' is-active' : ''}${info.ready ? ' is-ready' : ''}`, '', () => store.selectSquad(i));
      const stateSpan = el('span', 'squad-state num', info.text);
      const dot = el('span', 'dot');
      dot.hidden = !info.ready;
      b.append(el('span', '', `第${i + 1}部隊`), stateSpan, dot);
      strip.appendChild(b);
      squadBtnRefs.push({ btn: b, stateSpan, dot });
    }
    bodyEl.appendChild(strip);
  }

  function addTabs(tabs, activeKey, onPick) {
    const strip = el('div', 'strip');
    for (const [key, label] of tabs) {
      strip.appendChild(btn(`strip-btn${activeKey === key ? ' is-active' : ''}`, label, () => onPick(key)));
    }
    bodyEl.appendChild(strip);
  }

  function addHead(title, ...rest) {
    const head = el('div', 'list-head');
    head.append(el('div', 'list-head-title truncate num', title), ...rest);
    bodyEl.appendChild(head);
  }

  const goldText = () => el('div', 'gold num', `${store.getState().gold.toLocaleString()}G`);

  function makeRow({ selected = false, locked = false, ready = false, onTap = null }, ...children) {
    const row = el('div', `list-row${selected ? ' is-selected' : ''}${locked ? ' is-locked' : ''}${ready ? ' is-ready' : ''}${onTap ? '' : ' is-static'}`);
    row.append(...children.filter(Boolean));
    if (onTap) row.addEventListener('click', onTap);
    return row;
  }

  const rowBtn = (cls, label, onClick, disabled = false) =>
    btn(`btn${cls ? ` ${cls}` : ''}`, label, onClick, { disabled, stopPropagation: true });

  /* An empty list says what to do and takes the player there */
  function emptyRow(title, line, label, tab) {
    return makeRow({}, rowInfo(title, line), rowBtn('', label, () => store.setTab(tab)));
  }

  function change(patch) {
    Object.assign(store.getUi(), patch);
    store.emit('full');
  }

  function addList(rows, memoryKey, focusRow = null) {
    const list = el('div', 'list-scroll');
    list.append(...rows.filter(Boolean));
    bodyEl.appendChild(list);
    bindScrollMemory(list, memoryKey, focusRow);
  }

  /* ==================== LIGHT UPDATES ==================== */
  function updateTally(run) {
    for (const { id, cells } of runRefs.tally) {
      tallyText(run, id).forEach((text, i) => {
        if (cells[i].textContent !== text) cells[i].textContent = text;
      });
    }
  }

  /* Updates the squad strip, the dots and the running figures without touching any list */
  function updateTick() {
    const state = store.getState();
    if (navDotRef) navDotRef.hidden = !store.hasReadyReturn();
    if (runRefs) {
      const run = state.runs[store.getUi().squadIdx];
      if (run && run.status === 'running') {
        runRefs.loot.textContent = runLootText(run);
        runRefs.withdraw.hidden = !isRunOvertime(run);
        updateTally(run);
      }
    }
    if (!squadBtnRefs) return;
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const info = squadStatus(state, i);
      const ref = squadBtnRefs[i];
      if (ref.stateSpan.textContent !== info.text) ref.stateSpan.textContent = info.text;
      ref.dot.hidden = !info.ready;
      ref.btn.classList.toggle('is-ready', info.ready);
    }
  }

  /* ==================== TAB 1: DISPATCH ==================== */
  function renderDispatch() {
    const state = store.getState();
    const sqIdx = store.getUi().squadIdx;
    const run = state.runs[sqIdx];

    addSquadStrip();

    const readyCount = state.runs.filter((r) => r && r.status === 'ready').length;
    const headTitle = run ? (run.status === 'ready' ? '戦利品' : '道中の記録') : '行き先';
    if (readyCount >= 2) {
      addHead(
        headTitle,
        btn('btn btn-narrow', `全受取(${readyCount})`, () => store.claimAllReady(false)),
        btn('btn btn-narrow btn-lacquer', `全再派遣(${readyCount})`, () => store.claimAllReady(true))
      );
    } else {
      addHead(headTitle, goldText());
    }

    if (!run) {
      renderDestinations(state, sqIdx);
      return;
    }

    if (run.status === 'ready') {
      // Outside the scrolling list, so it can never scroll out of sight
      const outcome = { clear: '踏破完了', withdraw: '引き上げて帰還' }[run.result] || '全滅して帰還';
      const acts = el('div', 'row-actions');
      acts.append(
        rowBtn('btn-narrow', '受取', () => store.claimSquad(sqIdx, false)),
        rowBtn('btn-narrow btn-lacquer', '再派遣', () => store.claimSquad(sqIdx, true))
      );
      const banner = makeRow({ ready: true }, rowInfo(outcome, `+${run.loot.gold.toLocaleString()}G  EXP+${run.loot.exp.toLocaleString()}`), acts);
      bodyEl.appendChild(banner);
      addList([
        buildTally(run).box,
        state.stats.totalDispatches <= HINT_UNTIL_DISPATCHES
          ? el('div', 'note', '「受取」のあとは行き先を選び直せます。「再派遣」は受け取って同じ場所へ出発します。')
          : null,
        ...buildOtherSquadRows(state, sqIdx)
      ], `dispatch_out_${sqIdx}`);
      return;
    }

    const withdraw = rowBtn('btn-danger', '引き上げる', () => {
      showConfirm(
        `第${sqIdx + 1}部隊の引き上げ`,
        '戦闘を切り上げて帰還します。ここまでに得た資金・EXP・素材・スキル書は持ち帰りますが、踏破にはなりません。',
        '引き上げる',
        () => store.withdrawSquad(sqIdx)
      );
    });
    withdraw.hidden = !isRunOvertime(run);
    const loot = el('div', 'row-sub num truncate', runLootText(run));
    const tally = buildTally(run);
    runRefs = { loot, withdraw, tally: tally.refs };
    addList([
      makeRow({}, rowInfo('ここまでの獲得分', loot), withdraw),
      tally.box,
      ...buildOtherSquadRows(state, sqIdx)
    ], `dispatch_out_${sqIdx}`);
  }

  function renderDestinations(state, sqIdx) {
    const { dungeonId } = store.getUi();
    const hasMembers = state.squads[sqIdx].some(Boolean);
    const rows = [];
    if (!hasMembers) {
      rows.push(makeRow({ ready: true }, rowInfo('メンバーがいません', '1名から派遣できます'), rowBtn('btn-patina', '編成へ', () => store.setTab('party'))));
    }

    let selectedRow = null;
    for (const d of DUNGEONS) {
      const no = el('span', 'row-no num', `${d.side ? '寄' : ''}${d.order}`);
      if (!store.isDungeonUnlocked(d.id)) {
        rows.push(makeRow({ locked: true }, no, rowInfo(d.name, `${dungeonLabel(DUNGEON_BY_ID.get(d.unlockBy))}の踏破で解放`)));
        continue;
      }
      const cleared = state.clearedDungeons[d.id] || 0;
      const isSelected = dungeonId === d.id;
      let end = cleared > 0 ? `踏破 ${cleared}回` : el('span', 'is-new', `初回 +${roundGold(d.firstClearGold)}`);
      if (isSelected) end = rowBtn('btn-lacquer', '派遣する', () => store.dispatchSquad(sqIdx, d.id), !hasMembers);
      const row = makeRow(
        { selected: isSelected, onTap: () => store.selectDungeon(d.id) },
        no,
        rowInfo(d.name, subFacts(`Lv.${d.recLv}`, weaknessMarks(d.weaknessHint), d.bonus && el('span', 'is-new', d.bonus.label))),
        rowEnd(end)
      );
      if (isSelected) selectedRow = row;
      rows.push(row);
    }
    addList(rows, `dispatch_dungeons_${sqIdx}`, selectedRow);
  }

  /* Who did what on this trip */
  function buildTally(run) {
    const box = el('div', 'tally');
    box.append(...['', '与ダメージ', '回復', '被ダメージ', '撃破'].map((t) => el('span', 'tally-head', t)));
    const refs = run.party.map((u) => {
      const cells = tallyText(run, u.id).map((t) => el('span', 'tally-num num', t));
      box.append(el('span', 'truncate', personalName(u.name)), ...cells);
      return { id: u.id, cells };
    });
    return { box, refs };
  }

  /* Other squads that are waiting for the player */
  function buildOtherSquadRows(state, sqIdx) {
    const rows = [];
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const other = state.runs[i];
      const size = state.squads[i].filter(Boolean).length;
      const isBack = Boolean(other && other.status === 'ready');
      if (i === sqIdx || (other && !isBack) || size === 0) continue;
      const go = () => store.selectSquad(i);
      rows.push(makeRow(
        { ready: isBack, onTap: go },
        rowInfo(isBack ? `第${i + 1}部隊が帰還しています` : `第${i + 1}部隊は待機中`, isBack ? DUNGEON_BY_ID.get(other.dungeonId).name : `${size}名`),
        rowBtn('', isBack ? '受取へ' : '行き先へ', go)
      ));
    }
    return rows;
  }

  /* Shared by the party tab and the adventurer tab. Every row shows what changes against the current gear. */
  function renderEquipPicker({ adv, slot, busy, onSlot, onBack, memoryKey }) {
    const state = store.getState();
    addTabs(SLOT_TABS, slot, onSlot);
    const curDef = EQUIPMENT_BY_ID.get(adv.equip[slot]);
    addHead(`${personalName(ADVENTURER_BY_ID.get(adv.id).name)}の${EQUIP_SLOTS[slot].label}`, btn('btn btn-narrow', '戻る', onBack));

    const rows = [];
    if (curDef) {
      rows.push(makeRow(
        { selected: true },
        rowInfo([elementMark(curDef.element), curDef.name], '装備中。下の数値はこれとの差'),
        rowBtn('', '外す', () => store.setAdventurerEquip(adv.id, slot, null), busy)
      ));
    }

    const now = computeAdventurerStats(adv, state);
    const choices = EQUIPMENT
      .filter((e) => e.slot === slot && e !== curDef && (state.equipmentOwned[e.id] || 0) > 0)
      .map((eq) => {
        const next = computeAdventurerStats({ ...adv, equip: { ...adv.equip, [slot]: eq.id } }, state);
        return { eq, gain: next.power - now.power, diffs: statDiffs(now, next) };
      })
      .sort((a, b) => b.gain - a.gain);

    if (choices.length === 0) {
      rows.push(emptyRow(curDef ? '替えの装備がありません' : 'まだ持っていません', '装備タブで製造できます', '製造へ', 'equip'));
    }
    for (const { eq, gain, diffs } of choices) {
      const free = store.getEquipFreeCount(eq.id) > 0;
      const canPut = !busy && free;
      const equip = () => store.setAdventurerEquip(adv.id, slot, eq.id);
      rows.push(makeRow(
        { locked: !canPut, onTap: canPut ? equip : null },
        rowInfo([elementMark(eq.element), eq.name], subFacts(
          el('span', gain >= 0 ? 'is-up' : 'is-down', `戦力${gain >= 0 ? '+' : ''}${gain.toLocaleString()}`),
          ...diffs.slice(0, 2)
        )),
        rowBtn('btn-soft', free ? '装備' : '使用中', equip, !canPut)
      ));
    }
    addList(rows, memoryKey);
  }

  /* ==================== TAB 2: PARTY ==================== */
  function renderParty() {
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const locked = store.isSquadLocked(sqIdx);

    if (ui.partyActionMode === 'pickEquip') {
      const adv = state.adventurers[state.squads[sqIdx][ui.partySlotIdx]];
      if (adv && !locked) {
        renderEquipPicker({
          adv,
          slot: ui.partyEquipSlot,
          busy: false,
          onSlot: (s) => change({ partyEquipSlot: s }),
          onBack: () => change({ partyActionMode: 'slots' }),
          memoryKey: `party_equip_${ui.partyEquipSlot}`
        });
        return;
      }
      ui.partyActionMode = 'slots';
    }

    addSquadStrip();
    if (ui.partyActionMode === 'pickMember') {
      renderMemberPicker(state, sqIdx, ui.partySlotIdx);
      return;
    }

    const run = state.runs[sqIdx];
    if (run && run.status === 'ready') {
      addHead('受取が済むと編成できます', btn('btn btn-lacquer', '受取へ', () => store.setTab('dispatch')));
    } else {
      addHead(
        locked ? '派遣中は編成できません' : '隊列',
        btn('btn btn-patina', 'おまかせ装備', () => store.autoEquipSquad(sqIdx), { disabled: locked || !state.squads[sqIdx].some(Boolean) })
      );
    }

    const rows = [];
    for (let i = 0; i < SQUAD_SIZE; i += 1) {
      const adv = state.adventurers[state.squads[sqIdx][i]];
      const def = adv && ADVENTURER_BY_ID.get(adv.id);
      const acts = el('div', 'row-actions');
      acts.appendChild(rowBtn('btn-narrow', adv ? '交代' : '配置', () => change({ partySlotIdx: i, partyActionMode: 'pickMember' }), locked));
      if (adv) acts.appendChild(rowBtn('btn-narrow btn-blue', '装備', () => change({ partySlotIdx: i, partyActionMode: 'pickEquip' }), locked));
      rows.push(makeRow(
        { selected: ui.partySlotIdx === i, onTap: () => change({ partySlotIdx: i }) },
        el('span', 'row-no num', i + 1),
        adv
          ? rowInfo([elementMark(def.element), def.name], subFacts(`Lv.${adv.level}`, `戦力 ${computeAdventurerStats(adv, state).power.toLocaleString()}`, gearFacts(adv)))
          : rowInfo('空き'),
        acts
      ));
    }
    addList(rows, 'party_slots');
  }

  function renderMemberPicker(state, sqIdx, slotIdx) {
    addHead(`${slotIdx + 1}番目に置く人`, btn('btn btn-narrow', '戻る', () => change({ partyActionMode: 'slots' })));

    const rows = [];
    if (state.squads[sqIdx][slotIdx]) {
      const clear = () => store.assignSquadSlot(sqIdx, slotIdx, null);
      rows.push(makeRow({ onTap: clear }, rowInfo('空きにする'), rowBtn('', '外す', clear)));
    }

    // Unassigned adventurers first, otherwise the usual order
    const inSquad = (d) => Number(store.getSquadIndexOfAdventurer(d.id) >= 0);
    const candidates = ADVENTURERS.filter((d) => state.adventurers[d.id]).sort((a, b) => inSquad(a) - inSquad(b));
    for (const def of candidates) {
      const adv = state.adventurers[def.id];
      const curSq = store.getSquadIndexOfAdventurer(def.id);
      const busy = store.isAdventurerDispatched(def.id);
      const put = () => store.assignSquadSlot(sqIdx, slotIdx, def.id);
      rows.push(makeRow(
        { locked: busy, onTap: busy ? null : put },
        rowInfo([elementMark(def.element), def.name], subFacts(
          `Lv.${adv.level}`,
          `戦力 ${computeAdventurerStats(adv, state).power.toLocaleString()}`,
          curSq >= 0 ? `第${curSq + 1}部隊` : '待機'
        )),
        rowBtn('btn-soft', busy ? store.getAdventurerBusyLabel(def.id) : (curSq >= 0 ? '入れ替え' : '配置'), put, busy)
      ));
    }
    addList(rows, 'party_pick_member');
  }

  /* ==================== TAB 3: ADVENTURERS ==================== */
  function renderRoster() {
    const state = store.getState();
    const ui = store.getUi();

    addTabs([['list', '一覧'], ['grow', '育成'], ['loadout', '書と技'], ['books', `本棚 ${state.books.length}`]], ui.rosterSub, (k) => {
      let bookUid = null;
      if (k === 'books') bookUid = ui.selectedBookUid || (state.books[0] ? state.books[0].uid : null);
      change({ rosterSub: k, rosterDetailMode: 'grow', selectedBookUid: bookUid });
    });

    if (ui.rosterSub === 'list') renderRosterList(state, ui);
    else if (ui.rosterSub === 'books') renderBookshelf(state, ui);
    else {
      const def = ADVENTURER_BY_ID.get(ui.rosterAdvId) || ADVENTURERS[0];
      const adv = state.adventurers[def.id];
      if (!adv) renderNotHired(state, def);
      else if (ui.rosterSub === 'grow' && ui.rosterDetailMode === 'pickEquip') renderRosterEquip(ui, adv);
      else if (ui.rosterSub === 'grow') renderGrowth(state, def, adv);
      else if (ui.rosterDetailMode === 'pickBook') renderBookPicker(state, ui, adv);
      else renderLoadout(state, ui, def, adv);
    }
  }

  function renderRosterList(state, ui) {
    addHead(`${Object.keys(state.adventurers).length}/${ADVENTURERS.length}名`, goldText());
    // Whoever can be hired right now comes first, the ones still locked come last
    const rank = (d) => (state.adventurers[d.id] ? 1 : (store.isAdventurerUnlocked(d.id) ? 0 : 2));
    const rows = ADVENTURERS.slice().sort((a, b) => rank(a) - rank(b)).map((def) => {
      const adv = state.adventurers[def.id];
      const unlocked = store.isAdventurerUnlocked(def.id);
      const title = [elementMark(def.element), def.name];
      const opts = {
        selected: ui.rosterAdvId === def.id,
        locked: !adv && !unlocked,
        onTap: () => change({ rosterAdvId: def.id, selectedBookUid: null })
      };
      if (adv) {
        const sq = store.getSquadIndexOfAdventurer(def.id);
        return makeRow(
          opts,
          rowInfo(title, subFacts(`Lv.${adv.level}`, `覚醒${adv.awaken}`, `技${adv.skillLv}`, sq >= 0 ? `第${sq + 1}部隊` : '待機')),
          rowBtn('btn-soft', '育成', () => change({ rosterAdvId: def.id, rosterSub: 'grow', rosterDetailMode: 'grow', selectedBookUid: null }))
        );
      }
      if (unlocked) {
        return makeRow(
          opts,
          rowInfo(title, subFacts(`${def.hireCost.toLocaleString()}G`, def.title)),
          rowBtn('btn-lacquer', '雇用する', () => store.hireAdventurer(def.id), state.gold < def.hireCost)
        );
      }
      return makeRow(opts, rowInfo(title, `${dungeonLabel(DUNGEON_BY_ID.get(def.unlockDungeon))}の踏破で解放`));
    });
    addList(rows, 'roster_list');
  }

  function renderBookshelf(state, ui) {
    const sellable = state.books.filter((b) => !b.locked && !store.getBookHolder(b.uid)).length;
    const head = el('div', 'list-head');
    head.append(
      btn('btn btn-narrow', ui.bookFilter === 'free' ? '空きのみ' : 'すべて', () => change({ bookFilter: ui.bookFilter === 'free' ? 'all' : 'free' })),
      btn('btn btn-narrow', ui.bookSort === 'new' ? '新しい順' : '種類順', () => change({ bookSort: ui.bookSort === 'new' ? 'kind' : 'new' })),
      btn('btn btn-danger btn-grow', `未保護を一括売却(${sellable})`, () => {
        showConfirm(
          `スキル書${sellable}冊の売却`,
          '誰も装着しておらず、保護もしていない書をすべて売ります。売った書は戻りません。',
          '売却する',
          () => store.sellAllUnlockedFreeBooks()
        );
      }, { disabled: sellable === 0 })
    );
    bodyEl.appendChild(head);

    const shown = state.books.filter((b) => ui.bookFilter === 'all' || !store.getBookHolder(b.uid));
    if (ui.bookSort === 'kind') {
      shown.sort((a, b) => (a.archetypeId < b.archetypeId ? 1 : (a.archetypeId > b.archetypeId ? -1 : 0)));
    }
    const rows = shown.map((b) => {
      const holder = ADVENTURER_BY_ID.get(store.getBookHolder(b.uid));
      const acts = el('div', 'row-actions');
      acts.append(
        rowBtn(`btn-narrow${b.locked ? ' btn-soft' : ''}`, b.locked ? '保護中' : '保護', () => store.toggleBookLock(b.uid)),
        rowBtn('btn-narrow', '売却', () => store.sellBook(b.uid), b.locked || Boolean(holder))
      );
      return makeRow(
        { selected: ui.selectedBookUid === b.uid, onTap: () => change({ selectedBookUid: b.uid }) },
        rowInfo(BOOK_ARCHETYPE_BY_ID.get(b.archetypeId).name, subWrapped(holder && el('span', 'is-new', personalName(holder.name)), bookPassiveLine(b, PASSIVE_BY_ID))),
        acts
      );
    });
    if (rows.length === 0) {
      rows.push(state.books.length > 0
        ? makeRow({}, rowInfo('空いている書はありません', 'すべて誰かが装着しています'))
        : emptyRow('スキル書がありません', '派遣先で拾えます', '派遣へ', 'dispatch'));
    }
    addList(rows, 'roster_books');
  }

  function renderNotHired(state, def) {
    const unlocked = store.isAdventurerUnlocked(def.id);
    addHead(def.name, btn('btn btn-narrow', '一覧へ', () => change({ rosterSub: 'list' })));
    addList([unlocked
      ? makeRow({}, rowInfo('まだ雇っていません', `雇用費 ${def.hireCost.toLocaleString()}G（所持 ${state.gold.toLocaleString()}G）`),
        rowBtn('btn-lacquer', '雇用する', () => store.hireAdventurer(def.id), state.gold < def.hireCost))
      : makeRow({}, rowInfo('まだ雇えません', `${dungeonLabel(DUNGEON_BY_ID.get(def.unlockDungeon))}の踏破で解放`))
    ], 'roster_not_hired');
  }

  function renderRosterEquip(ui, adv) {
    // The sub-tabs above are replaced by the slot tabs
    bodyEl.replaceChildren();
    renderEquipPicker({
      adv,
      slot: ui.rosterEquipSlot,
      busy: store.isAdventurerDispatched(adv.id),
      onSlot: (s) => change({ rosterEquipSlot: s }),
      onBack: () => change({ rosterDetailMode: 'grow' }),
      memoryKey: `roster_equip_${ui.rosterEquipSlot}`
    });
  }

  function buildAdventurerSwitch(advId) {
    const ids = ADVENTURERS.filter((d) => store.getState().adventurers[d.id]).map((d) => d.id);
    const at = ids.indexOf(advId);
    const go = (step) => () => change({ rosterAdvId: ids[(at + step + ids.length) % ids.length], selectedBookUid: null });
    return [
      btn('btn btn-narrow', '前へ', go(-1), { ariaLabel: '前の冒険者' }),
      btn('btn btn-narrow', '次へ', go(1), { ariaLabel: '次の冒険者' })
    ];
  }

  function renderGrowth(state, def, adv) {
    const busy = store.isAdventurerDispatched(adv.id);
    addHead(busy ? `${store.getAdventurerBusyLabel(adv.id)}は育成できません` : `所持 ${state.gold.toLocaleString()}G`, ...buildAdventurerSwitch(adv.id));

    const worn = Object.values(EQUIP_SLOTS).map((s) => EQUIPMENT_BY_ID.get(adv.equip[s.id])).filter(Boolean).map((e) => e.name);
    const awMax = adv.awaken >= AWAKEN_CAP;
    const awCost = awakenGoldCost(adv.awaken);
    const skMax = adv.skillLv >= SKILL_LV_CAP;
    const skCost = skillEnhanceGoldCost(adv.skillLv);
    const figure = (lv) => {
      const sk = resolveUniqueSkill(def, lv);
      if (sk.kind !== 'buff') return `${sk.mult}%`;
      return [sk.buff, sk.buff2].filter(Boolean).map((b) => `+${b.pct}%`).join('/');
    };
    const price = (cost) => el('span', state.gold < cost ? 'is-short' : '', `${cost.toLocaleString()}G`);

    addList([
      makeRow({}, rowInfo('装備', subWrapped(gearFacts(adv), ...worn)),
        rowBtn('btn-blue', '装備変更', () => change({ rosterDetailMode: 'pickEquip' }), busy)),
      makeRow({}, rowInfo(`覚醒 ${adv.awaken}/${AWAKEN_CAP}`, awMax ? '全能力+35%、固有パッシブ最大' : subFacts(price(awCost), '全能力+7%', '固有パッシブ強化')),
        rowBtn('btn-lacquer', awMax ? '最大' : '覚醒する', () => store.awakenAdventurer(adv.id), awMax || busy || state.gold < awCost)),
      makeRow({}, rowInfo(`固有技 Lv.${adv.skillLv}/${SKILL_LV_CAP}`, skMax ? figure(SKILL_LV_CAP) : subFacts(price(skCost), `${figure(adv.skillLv)} → ${figure(adv.skillLv + 1)}`)),
        rowBtn('btn-patina', skMax ? '最大' : '強化する', () => store.enhanceUniqueSkill(adv.id), skMax || busy || state.gold < skCost))
    ], 'roster_grow');
  }

  function renderBookPicker(state, ui, adv) {
    const busy = store.isAdventurerDispatched(adv.id);
    const slotIdx = ui.rosterBookSlotIdx;
    const back = { rosterDetailMode: 'books', selectedBookUid: null };
    addHead(`${personalName(ADVENTURER_BY_ID.get(adv.id).name)}の${slotIdx + 1}冊目`, btn('btn btn-narrow', '戻る', () => change(back)));

    const rows = [];
    if (adv.bookUids[slotIdx]) {
      rows.push(makeRow({}, rowInfo('空きにする'), rowBtn('', '外す', () => {
        Object.assign(ui, back);
        store.assignSkillBook(adv.id, slotIdx, null);
      }, busy)));
    }

    const choices = state.books
      .filter((b) => {
        const h = store.getBookHolder(b.uid);
        return !h || h === adv.id;
      })
      .map((b) => ({ b, fit: scoreBookForAdv(b, adv, state) }))
      .sort((x, y) => y.fit - x.fit);
    for (const { b, fit } of choices) {
      const worn = adv.bookUids.includes(b.uid);
      rows.push(makeRow(
        { selected: ui.selectedBookUid === b.uid, onTap: () => change({ selectedBookUid: b.uid }) },
        rowInfo(BOOK_ARCHETYPE_BY_ID.get(b.archetypeId).name, subWrapped(worn && el('span', 'is-new', '装着中'), `相性${fit.toLocaleString()}`, bookPassiveLine(b, PASSIVE_BY_ID))),
        rowBtn('btn-soft', '装着', () => {
          ui.selectedBookUid = null;
          store.assignSkillBook(adv.id, slotIdx, b.uid);
        }, busy)
      ));
    }
    if (choices.length === 0) rows.push(emptyRow('空いている書がありません', '派遣先で拾えます', '派遣へ', 'dispatch'));
    addList(rows, 'roster_pick_book');
  }

  function renderLoadout(state, ui, def, adv) {
    const busy = store.isAdventurerDispatched(adv.id);
    const hasFreeBook = state.books.some((b) => !store.getBookHolder(b.uid));
    addHead(
      busy ? store.getAdventurerBusyLabel(adv.id) : personalName(def.name),
      btn('btn btn-patina', 'おまかせ書', () => store.autoAssignBooks(adv.id), { disabled: busy || !hasFreeBook }),
      ...buildAdventurerSwitch(adv.id)
    );

    const rows = [];
    for (let i = 0; i < SKILL_BOOK_SLOTS; i += 1) {
      const uid = adv.bookUids[i];
      const book = uid ? state.books.find((b) => b.uid === uid) : null;
      const isOpen = Boolean(uid) && ui.selectedBookUid === uid;
      rows.push(makeRow(
        { selected: isOpen, onTap: () => change({ selectedBookUid: isOpen ? null : uid }) },
        el('span', 'row-no num', `書${i + 1}`),
        rowInfo(book ? BOOK_ARCHETYPE_BY_ID.get(book.archetypeId).name : '空き', book && subWrapped(bookPassiveLine(book, PASSIVE_BY_ID))),
        rowBtn('btn-blue', book ? '変更' : '装着', () => change({
          rosterBookSlotIdx: i,
          rosterDetailMode: 'pickBook',
          selectedBookUid: uid || (state.books[0] ? state.books[0].uid : null)
        }), busy)
      ));
    }

    // Use or skip: the unique skill and every book skill this level can use
    const seen = new Set();
    for (const sk of computeAdventurerStats(adv, state).activeSkills) {
      const key = sk.isUnique ? sk.data.id : sk.skillId;
      if (seen.has(key)) continue;
      seen.add(key);
      const isOn = !adv.disabledSkills[key];
      const { kind, scope, mult, sp, element, name } = sk.data;
      rows.push(makeRow(
        { onTap: () => ui.selectedBookUid && change({ selectedBookUid: null }) },
        el('span', 'row-no', '技'),
        rowInfo([elementMark(element || 'none'), name], subFacts(
          (SKILL_KINDS[kind] || SKILL_KINDS.phys).label,
          (SKILL_SCOPES[scope] || SKILL_SCOPES.single).label,
          kind === 'buff' ? null : `${mult}%`,
          el('span', 'is-sp', `SP${sp}`)
        )),
        rowBtn(isOn ? 'btn-soft' : 'btn-off', isOn ? '使用 ON' : '使用 OFF', () => store.toggleSkillEnabled(adv.id, key), busy)
      ));
    }
    addList(rows, `roster_loadout_${adv.id}`);
  }

  /* ==================== TAB 4: EQUIPMENT ==================== */
  const recipes = (slot) => EQUIPMENT
    .filter((e) => e.slot === slot && store.isEquipRecipeUnlocked(e))
    .sort((a, b) => b.tier - a.tier);

  function renderEquip() {
    const state = store.getState();
    const ui = store.getUi();

    addTabs([...SLOT_TABS, ['mats', '素材']], ui.equipSlotFilter, (k) => {
      change({ equipSlotFilter: k, selectedEquipId: k === 'mats' ? MATERIALS[0].id : store.suggestRecipe(k) });
    });
    if (ui.equipSlotFilter === 'mats') {
      renderMaterials(state, ui);
      return;
    }

    addHead(
      `所持 ${state.gold.toLocaleString()}G`,
      btn('btn', ui.equipSort === 'tier' ? '強さ順' : '製造可が先', () => change({ equipSort: ui.equipSort === 'tier' ? 'craftable' : 'tier' }))
    );

    const items = recipes(ui.equipSlotFilter);
    if (ui.equipSort === 'craftable') items.sort((a, b) => Number(store.canCraftEquip(b.id)) - Number(store.canCraftEquip(a.id)));

    let selectedRow = null;
    const rows = items.map((eq) => {
      const canCraft = store.canCraftEquip(eq.id);
      const isSel = ui.selectedEquipId === eq.id;
      const lack = store.hasCraftMaterials(eq.id) ? '資金不足' : '素材不足';
      let end = canCraft ? el('span', 'is-up', '製造可') : lack;
      if (isSel) end = rowBtn('btn-lacquer', canCraft ? '製造する' : lack, () => store.craftEquipment(eq.id), !canCraft);
      const row = makeRow(
        { selected: isSel, onTap: () => change({ selectedEquipId: eq.id }) },
        el('span', 'row-no num', eq.tier),
        rowInfo([elementMark(eq.element), eq.name], subFacts(`${eq.cost.toLocaleString()}G`, `所持${state.equipmentOwned[eq.id] || 0}`, `空き${store.getEquipFreeCount(eq.id)}`)),
        rowEnd(end)
      );
      if (isSel) selectedRow = row;
      return row;
    });
    addList(rows, `equip_${ui.equipSlotFilter}`, selectedRow);
  }

  function renderMaterials(state, ui) {
    addHead(`${MATERIALS.length}種`, goldText());
    const rows = MATERIALS.slice().sort((a, b) => a.tier - b.tier).map((m) => {
      const qty = state.materials[m.id] || 0;
      const plan = store.getRefinePlan(m.id);
      const isSel = ui.selectedEquipId === m.id;
      let end = plan.target ? (plan.batches > 0 ? el('span', 'is-up', '精錬可') : '') : '最上位';
      if (isSel && plan.target) {
        end = rowBtn('btn-patina', plan.reason || (plan.batches === 10 ? '精錬×10' : '精錬する'), () => store.refineMaterial(m.id), plan.batches === 0);
      }
      return makeRow(
        { selected: isSel, locked: qty === 0, onTap: () => change({ selectedEquipId: m.id }) },
        el('span', 'row-no num', m.tier),
        rowInfo(m.name, DUNGEON_BY_ID.get(m.dungeonId).name),
        el('span', `row-qty num${qty === 0 ? ' is-zero' : ''}`, qty.toLocaleString()),
        rowEnd(end)
      );
    });
    addList(rows, 'equip_mats');
  }

  /* ==================== TAB 5: ARCHIVE ==================== */
  function renderArchive() {
    const state = store.getState();
    const ui = store.getUi();
    const sub = ui.archiveSub;

    addTabs([['enemies', '敵'], ['equips', '装備'], ['books', '大技'], ['goals', '目標'], ['stats', '戦績']], sub, (k) => {
      const first = {
        enemies: DUNGEONS[0].normals[0],
        equips: EQUIPMENT[0],
        books: BOOK_ARCHETYPES[0],
        goals: GOALS.find((g) => !state.goals[g.id]) || GOALS[0]
      }[k];
      change({ archiveSub: k, selectedArchiveId: first ? first.id : ui.selectedArchiveId });
    });

    const pick = (id) => ({ selected: ui.selectedArchiveId === id, onTap: () => change({ selectedArchiveId: id }) });
    let rows;
    if (sub === 'stats') {
      rows = DUNGEONS.map((d) => {
        const cleared = state.clearedDungeons[d.id] || 0;
        const unlocked = store.isDungeonUnlocked(d.id);
        return makeRow(
          { locked: !unlocked },
          el('span', 'row-no num', `${d.side ? '寄' : ''}${d.order}`),
          rowInfo(d.name, subFacts(`Lv.${d.recLv}`, weaknessMarks(d.weaknessHint))),
          rowEnd(cleared > 0 ? `踏破 ${cleared.toLocaleString()}回` : (unlocked ? '未踏破' : '未解放'))
        );
      });
    } else if (sub === 'goals') {
      // Open goals first, closest to done at the top; finished ones sink to the bottom
      rows = GOALS
        .map((g) => ({ g, done: Boolean(state.goals[g.id]), now: goalProgress(g, state) }))
        .sort((a, b) => Number(a.done) - Number(b.done) || (a.done ? 0 : b.now / b.g.need - a.now / a.g.need))
        .map(({ g, done, now }) => {
          let status = `${now.toLocaleString()}/${g.need.toLocaleString()}`;
          if (done) status = '達成済み';
          else if (now >= g.need) status = el('span', 'is-up', '次の受取で達成');
          return makeRow({ ...pick(g.id), locked: done }, rowInfo(g.name, g.text), rowEnd(status, 'is-wide'));
        });
    } else if (sub === 'equips') {
      rows = SLOT_TABS.flatMap(([slot]) => EQUIPMENT.filter((e) => e.slot === slot).sort((a, b) => a.tier - b.tier)).map((eq) => makeRow(
        pick(eq.id),
        el('span', 'row-no num', eq.tier),
        rowInfo([elementMark(eq.element), eq.name], subFacts(EQUIP_SLOTS[eq.slot].label, eq.passive && eq.passive.name)),
        rowEnd(`所持${state.equipmentOwned[eq.id] || 0}`)
      ));
    } else if (sub === 'books') {
      rows = BOOK_ARCHETYPES.map((arch) => {
        const fin = ACTIVE_BY_ID.get(arch.finalSkillId);
        return makeRow(pick(arch.id), rowInfo([elementMark(fin.element || 'none'), fin.name], arch.name));
      });
    } else {
      rows = DUNGEONS.flatMap((d) => [...d.normals, d.boss].map((en) => {
        const kills = state.kills[en.id] || 0;
        return makeRow(
          pick(en.id),
          rowInfo([elementMark(en.element), en.name], subFacts(en === d.boss && el('span', 'is-down', 'ボス'), dungeonLabel(d))),
          rowEnd(kills > 0 ? `撃破 ${kills.toLocaleString()}` : '未撃破')
        );
      }));
    }
    addList(rows, `archive_${sub}`);
  }

  /* ==================== TAB 6: SETTINGS ==================== */
  function renderSettings() {
    const { fontLarge, reduceMotion } = store.getState().settings;
    addHead('表示と記録');
    addList([
      makeRow({}, rowInfo('文字サイズ', fontLarge ? '大' : '標準'),
        rowBtn('', fontLarge ? '標準にする' : '大きくする', () => store.toggleSetting('fontLarge'))),
      makeRow({}, rowInfo('画面の動き', reduceMotion ? '控えめ' : '標準'),
        rowBtn('', reduceMotion ? '標準にする' : '控えめにする', () => store.toggleSetting('reduceMotion'))),
      makeRow({}, rowInfo('最初からやり直す', 'これまでの記録をすべて消します'),
        rowBtn('btn-danger', '初期化する', () => {
          showConfirm(
            '記録の初期化',
            '冒険者・装備・スキル書・踏破の記録をすべて消し、最初からやり直します。元には戻せません。',
            '初期化する',
            () => store.resetAllData()
          );
        }))
    ], 'settings_list');
  }

  function render(kind = 'full') {
    // A squad coming home only redraws the screens that show squads; elsewhere the dots are enough
    const watching = ['dispatch', 'party'].includes(store.getUi().tab);
    if (kind === 'tick' || (kind === 'status' && !watching)) {
      updateTick();
      return;
    }

    squadBtnRefs = null;
    runRefs = null;
    rememberScroll();
    bodyEl.replaceChildren();
    renderNav();

    const draw = {
      dispatch: renderDispatch,
      party: renderParty,
      roster: renderRoster,
      equip: renderEquip,
      archive: renderArchive
    }[store.getUi().tab] || renderSettings;
    draw();
  }

  return { render };
}
