'use strict';

import {
  ELEMENTS,
  SQUAD_COUNT,
  SQUAD_SIZE,
  SKILL_BOOK_SLOTS,
  AWAKEN_CAP,
  SKILL_LV_CAP,
  SKILL_KINDS,
  SKILL_SCOPES,
  awakenGoldCost,
  skillEnhanceGoldCost,
  formatTimeSec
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

const NAV_TABS = Object.freeze([
  { id: 'dispatch', label: '派遣' },
  { id: 'party',    label: '編成' },
  { id: 'roster',   label: '冒険者' },
  { id: 'equip',    label: '装備' },
  { id: 'archive',  label: '図鑑' },
  { id: 'settings', label: '設定' }
]);

function makeElBadge(elId) {
  const info = ELEMENTS[elId] || ELEMENTS.none;
  return el('span', `badge-el ${info.cls}`, info.label);
}

function getSquadShortStatus(state, idx) {
  const run = state.runs[idx];
  if (run) {
    if (run.status === 'ready') return { text: '帰還完了', ready: true };
    if (run.inBattle && run.isBossFight) return { text: 'BOSS戦', ready: false };
    return { text: `進行 ${run.progress}%`, ready: false };
  }
  const cnt = state.squads[idx].filter(Boolean).length;
  return { text: cnt > 0 ? `待機(${cnt}名)` : '未編成', ready: false };
}

function runTimeText(run) {
  const left = run.targetDurationSec - run.elapsedSec;
  return left >= 0 ? `目安残り ${formatTimeSec(left)}` : `目安を ${formatTimeSec(-left)} 超過`;
}

function tallyText(run, id) {
  const t = run.tally[id] || { dealt: 0, healed: 0, taken: 0, kills: 0 };
  return [shortNumber(t.dealt), shortNumber(t.healed), shortNumber(t.taken), String(t.kills)];
}

function equipLine(adv) {
  const nameOf = (slot) => (adv.equip[slot] ? EQUIPMENT_BY_ID.get(adv.equip[slot]).name : 'なし');
  return `武:${nameOf('weapon')} / 防:${nameOf('armor')} / 装:${nameOf('accessory')}`;
}

function runLootText(run) {
  const mats = Object.values(run.loot.materials).reduce((a, b) => a + b, 0);
  return `+${run.loot.gold.toLocaleString()}G ・ EXP+${run.loot.exp.toLocaleString()} ・ 素材${mats} ・ 書${run.loot.books.length}`;
}

export function createLowerView(bodyEl, navEl, store) {
  let squadBtnRefs = null;
  let navDotRef = null;
  let runRefs = null;

  /* ==================== BOTTOM 6-TAB NAV ==================== */
  function renderNav() {
    navEl.replaceChildren();
    const activeTab = store.getUi().tab;
    const anyReady = store.hasReadyReturn();

    for (const t of NAV_TABS) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `nav-btn${activeTab === t.id ? ' is-active' : ''}`;
      b.setAttribute('aria-current', activeTab === t.id ? 'page' : 'false');
      b.appendChild(createNavIcon(t.id));
      b.appendChild(el('span', '', t.label));
      if (t.id === 'dispatch') {
        const dot = el('span', 'nav-dot');
        dot.hidden = !anyReady;
        navDotRef = dot;
        b.appendChild(dot);
      }
      b.addEventListener('click', () => store.setTab(t.id));
      navEl.appendChild(b);
    }
  }

  /* ==================== 4-SQUAD SELECTOR STRIP ==================== */
  function buildSquadStrip() {
    const state = store.getState();
    const ui = store.getUi();
    const strip = el('div', 'squad-strip');
    const refs = [];

    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const info = getSquadShortStatus(state, i);
      const b = document.createElement('button');
      b.type = 'button';
      b.className = `squad-btn${ui.squadIdx === i ? ' is-active' : ''}${info.ready ? ' is-ready' : ''}`;
      const nameSpan = el('span', 'squad-btn-name', `第${i + 1}部隊`);
      const stateSpan = el('span', 'squad-btn-state num', info.text);
      const dot = el('span', 'squad-dot');
      dot.hidden = !info.ready;
      b.append(nameSpan, stateSpan, dot);
      b.addEventListener('click', () => store.selectSquad(i));
      strip.appendChild(b);
      refs.push({ btn: b, stateSpan, dot });
    }

    squadBtnRefs = refs;
    return strip;
  }

  function updateTally(run) {
    for (const { id, cells } of runRefs.tally) {
      tallyText(run, id).forEach((text, i) => {
        if (cells[i].textContent !== text) cells[i].textContent = text;
      });
    }
  }

  /* Who did what on this trip */
  function buildTallyRow(run) {
    const box = el('div', 'list-row is-static tally');
    box.append(...['', '与ダメージ', '回復', '被ダメージ', '撃破'].map((t) => el('span', 'tally-head', t)));
    const refs = run.party.map((u) => {
      const cells = tallyText(run, u.id).map((t) => el('span', 'tally-num num', t));
      box.append(el('span', 'tally-name truncate', personalName(u.name)), ...cells);
      return { id: u.id, cells };
    });
    return { box, refs };
  }

  /* The clock moves between combat steps too */
  function tickClock() {
    if (!runRefs) return;
    const run = store.getState().runs[store.getUi().squadIdx];
    if (!run || run.status !== 'running') return;
    const text = runTimeText(run);
    if (runRefs.time.textContent !== text) runRefs.time.textContent = text;
  }

  /* Lightweight tick update: updates squad-strip badges & nav dot WITHOUT touching lists */
  function updateTick() {
    const state = store.getState();
    if (navDotRef) navDotRef.hidden = !store.hasReadyReturn();
    if (runRefs) {
      const run = state.runs[store.getUi().squadIdx];
      if (run && run.status === 'running') {
        runRefs.time.textContent = runTimeText(run);
        runRefs.loot.textContent = runLootText(run);
        runRefs.withdraw.hidden = !isRunOvertime(run);
        updateTally(run);
      }
    }
    if (!squadBtnRefs) return;
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const info = getSquadShortStatus(state, i);
      const ref = squadBtnRefs[i];
      ref.stateSpan.textContent = info.text;
      ref.dot.hidden = !info.ready;
      ref.btn.classList.toggle('is-ready', info.ready);
    }
  }

  /* ==================== TAB 1: DISPATCH ==================== */
  function renderDispatch() {
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const run = state.runs[sqIdx];
    const members = state.squads[sqIdx].filter(Boolean);

    bodyEl.appendChild(buildSquadStrip());

    const headRow = el('div', 'bar-1row');
    headRow.appendChild(
      el('div', 'bar-1row-title truncate', run ? `第${sqIdx + 1}部隊の派遣状況` : `第${sqIdx + 1}部隊の派遣先`)
    );
    const readyCount = state.runs.filter((r) => r && r.status === 'ready').length;
    if (readyCount >= 2) {
      const bulk = el('div', 'row-actions');
      bulk.append(
        btn('btn btn-compact btn-sub', `全受取(${readyCount})`, () => store.claimAllReady(false)),
        btn('btn btn-compact btn-lacquer', `全再派遣(${readyCount})`, () => store.claimAllReady(true))
      );
      headRow.appendChild(bulk);
    } else {
      headRow.appendChild(el('div', 'bar-1row-meta num', `${state.gold.toLocaleString()} G`));
    }
    bodyEl.appendChild(headRow);

    // Sticky Claim / Re-dispatch Banner OUTSIDE scrollable list so it NEVER scrolls out of sight
    if (run && run.status === 'ready') {
      const outcome = { clear: '踏破完了', withdraw: '引き上げて帰還' }[run.result] || '全滅して帰還';
      const banner = el('div', 'list-row is-ready sticky-banner');
      const info = el('div', 'row-info');
      info.append(
        el('div', 'row-title truncate', outcome),
        el('div', 'row-sub num truncate', `+${run.loot.gold.toLocaleString()}G EXP+${run.loot.exp.toLocaleString()}`)
      );
      const acts = el('div', 'row-actions');
      acts.append(
        btn('btn btn-compact btn-sub', '受取', () => store.claimSquad(sqIdx, false), { stopPropagation: true }),
        btn('btn btn-compact btn-lacquer', '再派遣', () => store.claimSquad(sqIdx, true), { stopPropagation: true })
      );
      banner.append(info, acts);
      bodyEl.appendChild(banner);
    }

    const list = el('div', 'list-scroll');

    if (run) {
      if (run.status === 'running') {
        list.append(...buildRunningRows(sqIdx, run));
      } else {
        const hint = el('div', 'list-row is-static');
        const hi = el('div', 'row-info');
        hi.append(
          el('div', 'row-title', '受取：行き先を選び直す'),
          el('div', 'row-sub', '再派遣：受け取って同じ場所へすぐ出発')
        );
        hint.appendChild(hi);
        list.append(hint, buildTallyRow(run).box);
      }
      list.append(...buildOtherSquadRows(state, sqIdx));
      bodyEl.appendChild(list);
      bindScrollMemory(list, `dispatch_out_${sqIdx}`);
      return;
    }

    if (members.length === 0) {
      const row = el('div', 'list-row is-ready');
      const info = el('div', 'row-info');
      info.append(
        el('div', 'row-title', `第${sqIdx + 1}部隊にメンバーがいません`),
        el('div', 'row-sub', '編成タブで1〜4名を配置すると派遣できます')
      );
      row.appendChild(info);
      row.appendChild(btn('btn btn-patina', '編成へ', () => store.setTab('party'), { stopPropagation: true }));
      list.appendChild(row);
    }

    let selectedRow = null;
    for (const d of DUNGEONS) {
      const unlocked = store.isDungeonUnlocked(d.id);
      const cleared = state.clearedDungeons[d.id] || 0;
      const isSelected = ui.dungeonId === d.id;
      const canDispatchHere = unlocked && members.length > 0;

      const row = el('div', `list-row${isSelected ? ' is-selected' : ''}${!unlocked ? ' is-disabled' : ''}`);
      if (isSelected) selectedRow = row;
      row.addEventListener('click', () => store.selectDungeon(d.id));

      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      rh.append(
        el('span', 'row-title truncate', dungeonLabel(d))
      );
      const sub = el('div', 'row-sub truncate', unlocked ? `Lv.${d.recLv} ・ 弱点:${d.weaknessHint}${d.bonus ? ` ・ ${d.bonus.label}` : ''} ・ ` : `${DUNGEON_BY_ID.get(d.unlockBy).order}. ${DUNGEON_BY_ID.get(d.unlockBy).name}の踏破で解放`);
      if (unlocked) {
        sub.appendChild(cleared > 0
          ? el('span', '', `踏破${cleared}回`)
          : el('span', 'is-new', `初回+${d.firstClearGold.toLocaleString()}G`));
      }
      info.append(rh, sub);
      row.appendChild(info);

      if (unlocked) {
        row.appendChild(btn(
          isSelected ? 'btn btn-lacquer' : 'btn btn-sub',
          isSelected ? '派遣する' : '選択',
          () => {
            if (isSelected) store.dispatchSquad(sqIdx, d.id);
            else store.selectDungeon(d.id);
          },
          { stopPropagation: true, disabled: isSelected && !canDispatchHere }
        ));
      } else {
        row.appendChild(btn('btn btn-sub', '未解放', null, { disabled: true }));
      }
      list.appendChild(row);
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, `dispatch_dungeons_${sqIdx}`, selectedRow);
  }

  /* While a squad is out: what it has gathered so far, and a way back from a stalemate */
  function buildRunningRows(sqIdx, run) {
    const rows = [];
    const d = DUNGEON_BY_ID.get(run.dungeonId);

    const row = el('div', 'list-row is-static is-selected');
    const info = el('div', 'row-info');
    const time = el('div', 'row-sub num', runTimeText(run));
    info.append(el('div', 'row-title truncate', `派遣中：${d ? d.name : ''}`), time);
    const withdraw = btn('btn btn-danger-outline', '引き上げる', () => {
      showConfirm(
        `第${sqIdx + 1}部隊の引き上げ`,
        '戦闘を切り上げて帰還します。ここまでに得た資金・EXP・素材・スキル書は持ち帰りますが、踏破にはなりません。',
        '引き上げる',
        () => store.withdrawSquad(sqIdx)
      );
    });
    withdraw.hidden = !isRunOvertime(run);
    row.append(info, withdraw);
    rows.push(row);

    const lootRow = el('div', 'list-row is-static');
    const lootInfo = el('div', 'row-info');
    const loot = el('div', 'row-sub num truncate', runLootText(run));
    lootInfo.append(el('div', 'row-title', 'ここまでの獲得分'), loot);
    lootRow.appendChild(lootInfo);
    rows.push(lootRow);
    const tally = buildTallyRow(run);
    rows.push(tally.box);
    runRefs = { time, loot, withdraw, tally: tally.refs };
    return rows;
  }

  /* Other squads that are waiting for the player */
  function buildOtherSquadRows(state, sqIdx) {
    const rows = [];
    for (let i = 0; i < SQUAD_COUNT; i += 1) {
      const other = state.runs[i];
      const size = state.squads[i].filter(Boolean).length;
      const isBack = Boolean(other && other.status === 'ready');
      if (i === sqIdx || (other && !isBack) || size === 0) continue;
      const dest = isBack ? DUNGEON_BY_ID.get(other.dungeonId) : null;
      const r = el('div', `list-row${isBack ? ' is-ready' : ''}`);
      const ri = el('div', 'row-info');
      ri.append(
        el('div', 'row-title', isBack ? `第${i + 1}部隊が帰還しています` : `第${i + 1}部隊は待機中`),
        el('div', 'row-sub truncate', isBack ? (dest ? dest.name : '') : `${size}名で出発できます`)
      );
      r.append(ri, btn(isBack ? 'btn btn-lacquer' : 'btn btn-sub', isBack ? '受取へ' : '派遣先へ', () => store.selectSquad(i), { stopPropagation: true }));
      r.addEventListener('click', () => store.selectSquad(i));
      rows.push(r);
    }
    return rows;
  }

  /* Shared by the party tab and the adventurer tab. Every row shows what changes against the current gear. */
  function renderEquipPicker({ adv, slot, busy, onSlot, onBack, memoryKey }) {
    const state = store.getState();
    const seg = el('div', 'seg-bar');
    for (const [sKey, sLabel] of [['weapon', '武器'], ['armor', '防具'], ['accessory', '装飾']]) {
      seg.appendChild(btn(`seg-btn${slot === sKey ? ' is-active' : ''}`, sLabel, () => onSlot(sKey)));
    }
    seg.appendChild(btn('seg-btn seg-fixed', '戻る', onBack));
    bodyEl.appendChild(seg);

    const list = el('div', 'list-scroll');
    const curEqId = adv.equip[slot];
    const curDef = curEqId ? EQUIPMENT_BY_ID.get(curEqId) : null;
    if (curDef) {
      const curRow = el('div', 'list-row is-static is-selected');
      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      rh.append(makeElBadge(curDef.element), el('span', 'row-title truncate', curDef.name));
      info.append(rh, el('div', 'row-sub', '装備中（下の数値はこの装備との差）'));
      curRow.append(info, btn('btn btn-sub', '外す', () => store.setAdventurerEquip(adv.id, slot, null), { disabled: busy }));
      list.appendChild(curRow);
    }

    const now = computeAdventurerStats(adv, state);
    const choices = EQUIPMENT
      .filter((e) => e.slot === slot && e.id !== curEqId && (state.equipmentOwned[e.id] || 0) > 0)
      .map((eq) => {
        const next = computeAdventurerStats({ ...adv, equip: { ...adv.equip, [slot]: eq.id } }, state);
        return { eq, gain: next.power - now.power, diffs: statDiffs(now, next) };
      })
      .sort((a, b) => b.gain - a.gain);

    if (choices.length === 0) {
      list.appendChild(el('div', 'empty-state', curDef
        ? 'この部位の装備はほかに持っていません。装備タブで製造できます。'
        : 'この部位の装備を持っていません。装備タブで製造できます。'));
    }
    for (const { eq, gain, diffs } of choices) {
      const free = store.getEquipFreeCount(eq.id);
      const canPut = !busy && free > 0;
      const equip = () => store.setAdventurerEquip(adv.id, slot, eq.id);
      const row = el('div', `list-row${canPut ? '' : ' is-disabled'}`);
      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      rh.append(makeElBadge(eq.element), el('span', 'row-title truncate', eq.name));
      const sub = el('div', 'row-sub num truncate');
      sub.append(
        el('span', gain >= 0 ? 'is-up' : 'is-down', `戦力${gain >= 0 ? '+' : ''}${gain.toLocaleString()}`),
        el('span', '', ` ${diffs.slice(0, 2).join(' ')}`)
      );
      info.append(rh, sub);
      row.append(info, btn('btn btn-patina', free > 0 ? '装備' : '使用中', equip, { disabled: !canPut, stopPropagation: true }));
      if (canPut) row.addEventListener('click', equip);
      list.appendChild(row);
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, memoryKey);
  }

  /* ==================== TAB 2: PARTY ==================== */
  function renderParty() {
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const locked = store.isSquadLocked(sqIdx);

    bodyEl.appendChild(buildSquadStrip());

    if (ui.partyActionMode === 'pickMember') {
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title', `第${sqIdx + 1}部隊 ${ui.partySlotIdx + 1}枠のメンバー選択`),
        btn('btn btn-compact btn-sub', '戻る', () => {
          ui.partyActionMode = 'slots';
          store.emit('full');
        })
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      const clearRow = el('div', 'list-row');
      clearRow.append(
        el('div', 'row-info', ''),
        btn('btn btn-sub', '外す', () => store.assignSquadSlot(sqIdx, ui.partySlotIdx, null), { stopPropagation: true })
      );
      clearRow.firstChild.append(
        el('div', 'row-title', 'この枠を空にする'),
        el('div', 'row-sub', '1〜3名編成のままでも派遣できます')
      );
      clearRow.addEventListener('click', () => store.assignSquadSlot(sqIdx, ui.partySlotIdx, null));
      list.appendChild(clearRow);

      // Unassigned adventurers first, otherwise the usual order
      const candidates = ADVENTURERS.filter((d) => state.adventurers[d.id]);
      candidates.sort((a, b) => Number(store.getSquadIndexOfAdventurer(a.id) >= 0) - Number(store.getSquadIndexOfAdventurer(b.id) >= 0));
      for (const def of candidates) {
        const adv = state.adventurers[def.id];
        const curSq = store.getSquadIndexOfAdventurer(def.id);
        const busy = store.isAdventurerDispatched(def.id);
        const calc = computeAdventurerStats(adv, state);
        const row = el('div', `list-row${busy ? ' is-disabled' : ''}`);
        const info = el('div', 'row-info');
        const rh = el('div', 'row-head');
        rh.append(makeElBadge(def.element), el('span', 'row-title truncate', `${def.name} Lv.${adv.level}`));
        const locTxt = curSq >= 0 ? `第${curSq + 1}部隊${busy ? `(${store.getAdventurerBusyLabel(def.id)})` : ''}` : '待機';
        info.append(rh, el('div', 'row-sub num', `戦力 ${calc.power.toLocaleString()} ・ ${locTxt}`));
        row.append(
          info,
          btn(
            'btn btn-patina',
            busy ? '配置不可' : (curSq >= 0 ? '入れ替え' : '配置'),
            () => store.assignSquadSlot(sqIdx, ui.partySlotIdx, def.id),
            { disabled: busy, stopPropagation: true }
          )
        );
        if (!busy) row.addEventListener('click', () => store.assignSquadSlot(sqIdx, ui.partySlotIdx, def.id));
        list.appendChild(row);
      }

      bodyEl.appendChild(list);
      bindScrollMemory(list, 'party_pick_member');
      return;
    }

    if (ui.partyActionMode === 'pickEquip') {
      const advId = state.squads[sqIdx][ui.partySlotIdx];
      const adv = advId ? state.adventurers[advId] : null;
      if (!adv || locked) {
        ui.partyActionMode = 'slots';
      } else {
        renderEquipPicker({
          adv,
          slot: ui.partyEquipSlot,
          busy: false,
          onSlot: (s) => {
            ui.partyEquipSlot = s;
            store.emit('full');
          },
          onBack: () => {
            ui.partyActionMode = 'slots';
            store.emit('full');
          },
          memoryKey: `party_equip_${ui.partyEquipSlot}`
        });
        return;
      }
    }

    // Default: 4 formation slots
    const run = state.runs[sqIdx];
    const isReady = Boolean(run && run.status === 'ready');
    const head = el('div', 'bar-1row');
    if (isReady) {
      head.append(
        el('div', 'bar-1row-title', `第${sqIdx + 1}部隊（帰還完了・受取待ち）`),
        btn('btn btn-compact btn-lacquer', '受取へ', () => store.setTab('dispatch'))
      );
    } else {
      head.append(
        el('div', 'bar-1row-title', `第${sqIdx + 1}部隊 編成`),
        btn(
          'btn btn-compact btn-patina',
          locked ? '派遣中' : 'おまかせ装備',
          () => store.autoEquipSquad(sqIdx),
          { disabled: locked || state.squads[sqIdx].filter(Boolean).length === 0 }
        )
      );
    }
    bodyEl.appendChild(head);

    const list = el('div', 'list-scroll');
    for (let i = 0; i < SQUAD_SIZE; i += 1) {
      const advId = state.squads[sqIdx][i];
      const adv = advId ? state.adventurers[advId] : null;
      const def = advId ? ADVENTURER_BY_ID.get(advId) : null;
      const row = el('div', `list-row${ui.partySlotIdx === i ? ' is-selected' : ''}`);
      row.addEventListener('click', () => {
        ui.partySlotIdx = i;
        store.emit('full');
      });

      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      if (adv && def) {
        rh.append(makeElBadge(def.element), el('span', 'row-title truncate', `${i + 1}. ${def.name} Lv.${adv.level}`));
        info.append(rh, el('div', 'row-sub truncate', equipLine(adv)));
      } else {
        rh.append(el('span', 'row-title', `${i + 1}. 空き枠`));
        info.append(rh, el('div', 'row-sub', 'メンバーを配置できます'));
      }

      const acts = el('div', 'row-actions');
      acts.appendChild(
        btn('btn btn-compact btn-sub', 'メンバー', () => {
          ui.partySlotIdx = i;
          ui.partyActionMode = 'pickMember';
          store.emit('full');
        }, { disabled: locked, stopPropagation: true })
      );
      if (adv) {
        acts.appendChild(
          btn('btn btn-compact btn-blue', '装備', () => {
            ui.partySlotIdx = i;
            ui.partyActionMode = 'pickEquip';
            store.emit('full');
          }, { disabled: locked, stopPropagation: true })
        );
      }

      row.append(info, acts);
      list.appendChild(row);
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, 'party_slots');
  }

  /* ==================== TAB 3: ROSTER (Adventurers, Growth, Books, Skill ON/OFF) ==================== */
  function renderRoster() {
    const state = store.getState();
    const ui = store.getUi();

    const seg = el('div', 'seg-bar');
    const subTabs = [
      ['list', '一覧'],
      ['grow', '育成'],
      ['loadout', '書・技'],
      ['books', `所持書(${state.books.length})`]
    ];
    for (const [k, label] of subTabs) {
      seg.appendChild(
        btn(`seg-btn${ui.rosterSub === k ? ' is-active' : ''}`, label, () => {
          ui.rosterSub = k;
          ui.rosterDetailMode = 'grow';
          if (k === 'books') {
            if (!ui.selectedBookUid && state.books.length > 0) ui.selectedBookUid = state.books[0].uid;
          } else {
            ui.selectedBookUid = null;
          }
          store.emit('full');
        })
      );
    }
    bodyEl.appendChild(seg);

    // Sub 1: All adventurers (hired + unlockable + locked)
    if (ui.rosterSub === 'list') {
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title', `雇用済 ${Object.keys(state.adventurers).length} / ${ADVENTURERS.length}名`),
        el('div', 'bar-1row-meta num', `${state.gold.toLocaleString()} G`)
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      // Whoever can be hired right now comes first, the ones still locked come last
      const rank = (d) => (state.adventurers[d.id] ? 1 : (store.isAdventurerUnlocked(d.id) ? 0 : 2));
      for (const def of ADVENTURERS.slice().sort((a, b) => rank(a) - rank(b))) {
        const adv = state.adventurers[def.id];
        const unlocked = store.isAdventurerUnlocked(def.id);
        const isSel = ui.rosterAdvId === def.id;
        const row = el('div', `list-row${isSel ? ' is-selected' : ''}${!adv && !unlocked ? ' is-disabled' : ''}`);
        row.addEventListener('click', () => {
          ui.rosterAdvId = def.id;
          ui.selectedBookUid = null;
          store.emit('full');
        });

        const info = el('div', 'row-info');
        const rh = el('div', 'row-head');
        rh.append(makeElBadge(def.element), el('span', 'row-title truncate', def.name));

        if (adv) {
          const sq = store.getSquadIndexOfAdventurer(def.id);
          const sqStr = sq >= 0 ? `第${sq + 1}部隊` : '待機';
          info.append(rh, el('div', 'row-sub num', `Lv.${adv.level} ・ 覚醒${adv.awaken} ・ 技Lv.${adv.skillLv} ・ ${sqStr}`));
          row.append(
            info,
            btn('btn btn-compact btn-patina', '育成', () => {
              ui.rosterAdvId = def.id;
              ui.rosterSub = 'grow';
              store.emit('full');
            }, { stopPropagation: true })
          );
        } else if (unlocked) {
          const canPay = state.gold >= def.hireCost;
          info.append(rh, el('div', 'row-sub truncate', `${def.hireCost.toLocaleString()}G ・ ${def.title}`));
          row.append(
            info,
            btn('btn btn-compact btn-lacquer', '雇用する', () => store.hireAdventurer(def.id), { disabled: !canPay, stopPropagation: true })
          );
        } else {
          const dng = DUNGEON_BY_ID.get(def.unlockDungeon);
          info.append(rh, el('div', 'row-sub truncate', `解放：${dng ? dungeonLabel(dng) : ''}`));
          row.append(info, btn('btn btn-compact btn-sub', '未解放', null, { disabled: true }));
        }
        list.appendChild(row);
      }
      bodyEl.appendChild(list);
      bindScrollMemory(list, 'roster_list');
      return;
    }

    // Sub 4: Owned Skill Books inventory (lock / sell / bulk sell)
    if (ui.rosterSub === 'books') {
      const sellableCount = state.books.filter((b) => !b.locked && !store.getBookHolder(b.uid)).length;
      const head = el('div', 'bar-1row');
      head.append(
        btn(`btn btn-compact ${ui.bookFilter === 'free' ? 'btn-on' : 'btn-sub'}`, ui.bookFilter === 'free' ? '空きのみ' : 'すべて', () => {
          ui.bookFilter = ui.bookFilter === 'free' ? 'all' : 'free';
          store.emit('full');
        }),
        btn('btn btn-compact btn-sub', ui.bookSort === 'new' ? '新しい順' : '種類順', () => {
          ui.bookSort = ui.bookSort === 'new' ? 'kind' : 'new';
          store.emit('full');
        }),
        btn(
          'btn btn-compact btn-danger-outline btn-grow',
          `未保護を一括売却(${sellableCount})`,
          () => {
            if (sellableCount === 0) return;
            showConfirm(
              '未保護スキル書の一括売却',
              `未装備かつ保護していないスキル書 ${sellableCount} 冊をすべて売却して資金にします。よろしいですか？`,
              '売却する',
              () => store.sellAllUnlockedFreeBooks()
            );
          },
          { disabled: sellableCount === 0 }
        )
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      const filtered = state.books.filter((b) => ui.bookFilter === 'all' || !store.getBookHolder(b.uid));
      if (ui.bookSort === 'kind') {
        filtered.sort((a, b) => (a.archetypeId < b.archetypeId ? 1 : (a.archetypeId > b.archetypeId ? -1 : 0)));
      }
      if (filtered.length === 0) {
        list.appendChild(el('div', 'empty-state', state.books.length > 0 ? '空いているスキル書はありません。すべて装着中です。' : 'スキル書はまだありません。派遣先で拾えます。'));
      }
      for (const b of filtered) {
        const arch = BOOK_ARCHETYPE_BY_ID.get(b.archetypeId);
        const holderId = store.getBookHolder(b.uid);
        const holderName = holderId ? ADVENTURER_BY_ID.get(holderId)?.name : null;
        const isSel = ui.selectedBookUid === b.uid;

        const row = el('div', `list-row${isSel ? ' is-selected' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedBookUid = b.uid;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        info.append(
          el('div', 'row-title truncate', `${b.locked ? '【保護】' : ''}${arch ? arch.name : 'スキル書'}`),
          el('div', 'row-sub truncate', `${holderName ? `${personalName(holderName)}が装着中 ・ ` : ''}${bookPassiveLine(b, PASSIVE_BY_ID)}`)
        );
        const acts = el('div', 'row-actions');
        acts.append(
          btn(`btn btn-compact ${b.locked ? 'btn-on' : 'btn-sub'}`, b.locked ? '保護中' : '保護', () => store.toggleBookLock(b.uid), { stopPropagation: true }),
          btn('btn btn-compact btn-sub', '売却', () => store.sellBook(b.uid), { disabled: b.locked || Boolean(holderId), stopPropagation: true })
        );
        row.append(info, acts);
        list.appendChild(row);
      }
      bodyEl.appendChild(list);
      bindScrollMemory(list, 'roster_books');
      return;
    }

    // Check if selected adventurer is hired; if not, show clear prompt & hire CTA instead of silently switching
    const selectedDef = ADVENTURER_BY_ID.get(ui.rosterAdvId) || ADVENTURER_BY_ID.get('berta');
    const adv = state.adventurers[selectedDef.id];
    if (!adv) {
      const unlocked = store.isAdventurerUnlocked(selectedDef.id);
      const dng = DUNGEON_BY_ID.get(selectedDef.unlockDungeon);
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title truncate', `${selectedDef.name}（未雇用）`),
        btn('btn btn-compact btn-sub', '一覧へ', () => {
          ui.rosterSub = 'list';
          store.emit('full');
        })
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      const card = el('div', 'list-row');
      const info = el('div', 'row-info');
      info.append(
        el('div', 'row-title', unlocked ? '雇用すると育成・装備・スキル書の装着ができます' : 'この冒険者はまだ解放されていません'),
        el('div', 'row-sub', unlocked ? `雇用費 ${selectedDef.hireCost.toLocaleString()}G（所持 ${state.gold.toLocaleString()}G）` : `解放条件：${dng ? dng.name : ''}の踏破`)
      );
      card.appendChild(info);
      if (unlocked) {
        card.appendChild(
          btn('btn btn-lacquer', '雇用する', () => store.hireAdventurer(selectedDef.id), {
            disabled: state.gold < selectedDef.hireCost,
            stopPropagation: true
          })
        );
      }
      list.appendChild(card);
      bodyEl.appendChild(list);
      return;
    }

    const def = selectedDef;
    const busy = store.isAdventurerDispatched(adv.id);
    const busyLabel = store.getAdventurerBusyLabel(adv.id);

    // Direct Equipment Picker right inside Adventurer Tab!
    if (ui.rosterSub === 'grow' && ui.rosterDetailMode === 'pickEquip') {
      renderEquipPicker({
        adv,
        slot: ui.rosterEquipSlot,
        busy,
        onSlot: (s) => {
          ui.rosterEquipSlot = s;
          store.emit('full');
        },
        onBack: () => {
          ui.rosterDetailMode = 'grow';
          store.emit('full');
        },
        memoryKey: `roster_equip_${ui.rosterEquipSlot}`
      });
      return;
    }

    // Sub 2: 育成 (Awaken 0-5 & Unique Skill Lv.1-10 + Direct Equip shortcut)
    if (ui.rosterSub === 'grow') {
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title truncate num', `${busyLabel ? `${busyLabel} ・ ` : ''}所持 ${state.gold.toLocaleString()} G`),
        buildAdventurerSwitch(adv.id)
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');

      // Direct Equipment Shortcut row
      const eqRow = el('div', 'list-row');
      const eqInfo = el('div', 'row-info');
      eqInfo.append(
        el('div', 'row-title', '装備変更（武器・防具・装飾）'),
        el('div', 'row-sub truncate', equipLine(adv))
      );
      eqRow.append(
        eqInfo,
        btn('btn btn-blue', '装備変更', () => {
          ui.rosterDetailMode = 'pickEquip';
          store.emit('full');
        }, { disabled: busy, stopPropagation: true })
      );
      list.appendChild(eqRow);

      // Awaken row
      const awCost = awakenGoldCost(adv.awaken);
      const awMax = adv.awaken >= AWAKEN_CAP;
      const awRow = el('div', 'list-row');
      const awInfo = el('div', 'row-info');
      awInfo.append(
        el('div', 'row-title num', `覚醒段階：${adv.awaken} / ${AWAKEN_CAP}`),
        el('div', 'row-sub num truncate', awMax ? '最大まで覚醒しています' : `${awCost.toLocaleString()}G ・ 全能力+7%・固有P強化`)
      );
      awRow.append(
        awInfo,
        btn('btn btn-lacquer', awMax ? 'MAX' : '覚醒する', () => store.awakenAdventurer(adv.id), {
          disabled: awMax || busy || state.gold < awCost,
          stopPropagation: true
        })
      );
      list.appendChild(awRow);

      // Unique skill enhance row with concrete before -> after multiplier preview!
      const skCost = skillEnhanceGoldCost(adv.skillLv);
      const skMax = adv.skillLv >= SKILL_LV_CAP;
      const figure = (lv) => {
        const sk = resolveUniqueSkill(def, lv);
        if (sk.kind !== 'buff') return `${sk.mult}%`;
        return [sk.buff, sk.buff2].filter(Boolean).map((b) => `+${b.pct}%`).join('/');
      };
      const gain = `${figure(adv.skillLv)} → ${figure(Math.min(SKILL_LV_CAP, adv.skillLv + 1))}`;
      const skRow = el('div', 'list-row');
      const skInfo = el('div', 'row-info');
      skInfo.append(
        el('div', 'row-title num', `固有技強化：Lv.${adv.skillLv} / ${SKILL_LV_CAP}`),
        el('div', 'row-sub num truncate', skMax ? `${figure(SKILL_LV_CAP)}（最大）` : `${skCost.toLocaleString()}G ・ ${gain}`)
      );
      skRow.append(
        skInfo,
        btn('btn btn-patina', skMax ? 'MAX' : '強化する', () => store.enhanceUniqueSkill(adv.id), {
          disabled: skMax || busy || state.gold < skCost,
          stopPropagation: true
        })
      );
      list.appendChild(skRow);

      bodyEl.appendChild(list);
      bindScrollMemory(list, 'roster_grow');
      return;
    }

    // Sub 3: 書・技 (3 Skill Book Slots + Active Skill ON/OFF)
    if (ui.rosterDetailMode === 'pickBook') {
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title', `${def.name} 書枠${ui.rosterBookSlotIdx + 1}を選択`),
        btn('btn btn-compact btn-sub', '戻る', () => {
          ui.rosterDetailMode = 'books';
          ui.selectedBookUid = null;
          store.emit('full');
        })
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      const curUid = adv.bookUids[ui.rosterBookSlotIdx];
      if (curUid) {
        const rmRow = el('div', 'list-row is-selected');
        const ri = el('div', 'row-info');
        ri.append(el('div', 'row-title', '現在装着中のスキル書を外す'), el('div', 'row-sub', 'レベル判定のため付け替え自由'));
        rmRow.append(ri, btn('btn btn-compact btn-sub', '外す', () => {
          store.assignSkillBook(adv.id, ui.rosterBookSlotIdx, null);
          ui.rosterDetailMode = 'books';
          ui.selectedBookUid = null;
        }, { stopPropagation: true }));
        list.appendChild(rmRow);
      }

      const freeBooks = state.books.filter((b) => {
        const h = store.getBookHolder(b.uid);
        return !h || h === adv.id;
      }).map((b) => ({ b, fit: scoreBookForAdv(b, adv, state) })).sort((x, y) => y.fit - x.fit);
      if (freeBooks.length === 0) {
        list.appendChild(el('div', 'empty-state', '空いているスキル書がありません。派遣先で拾えます。'));
      }
      for (const { b, fit } of freeBooks) {
        const arch = BOOK_ARCHETYPE_BY_ID.get(b.archetypeId);
        const isSel = ui.selectedBookUid === b.uid;
        const alreadyOn = adv.bookUids.includes(b.uid);
        const row = el('div', `list-row${isSel ? ' is-selected' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedBookUid = b.uid;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        info.append(
          el('div', 'row-title truncate', arch ? arch.name : 'スキル書'),
          el('div', 'row-sub truncate', `${alreadyOn ? '装着中 ・ ' : ''}相性${fit.toLocaleString()} ・ ${bookPassiveLine(b, PASSIVE_BY_ID)}`)
        );
        row.append(
          info,
          btn('btn btn-compact btn-patina', '装着', () => {
            ui.selectedBookUid = null;
            store.assignSkillBook(adv.id, ui.rosterBookSlotIdx, b.uid);
          }, { disabled: busy, stopPropagation: true })
        );
        list.appendChild(row);
      }
      bodyEl.appendChild(list);
      bindScrollMemory(list, 'roster_pick_book');
      return;
    }

    const head = el('div', 'bar-1row');
    const hasFreeBook = state.books.some((b) => !store.getBookHolder(b.uid));
    const headActs = buildAdventurerSwitch(adv.id);
    headActs.prepend(btn('btn btn-compact btn-patina', 'おまかせ書', () => store.autoAssignBooks(adv.id), { disabled: busy || !hasFreeBook }));
    head.append(el('div', 'bar-1row-title truncate', busyLabel || personalName(def.name)), headActs);
    bodyEl.appendChild(head);

    const list = el('div', 'list-scroll');
    for (let i = 0; i < SKILL_BOOK_SLOTS; i += 1) {
      const uid = adv.bookUids[i];
      const book = uid ? state.books.find((b) => b.uid === uid) : null;
      const arch = book ? BOOK_ARCHETYPE_BY_ID.get(book.archetypeId) : null;
      const isInspecting = Boolean(uid && ui.selectedBookUid === uid);
      const row = el('div', `list-row${isInspecting ? ' is-selected' : ''}`);
      row.addEventListener('click', () => {
        if (!uid) {
          ui.selectedBookUid = null;
        } else {
          ui.selectedBookUid = isInspecting ? null : uid;
        }
        store.emit('full');
      });
      const info = el('div', 'row-info');
      info.append(
        el('div', 'row-title truncate', `スキル書${i + 1}：${arch ? arch.name : '未装着'}`),
        el('div', 'row-sub truncate', book ? (isInspecting ? '中身を表示中（もう一度押すと戻る）' : bookPassiveLine(book, PASSIVE_BY_ID)) : '空き枠')
      );
      row.append(
        info,
        btn('btn btn-compact btn-blue', book ? '変更' : '装着', () => {
          ui.rosterBookSlotIdx = i;
          ui.rosterDetailMode = 'pickBook';
          ui.selectedBookUid = uid || (state.books[0]?.uid || null);
          store.emit('full');
        }, { disabled: busy, stopPropagation: true })
      );
      list.appendChild(row);
    }

    // Active skill ON/OFF toggles (unique + all Lv-unlocked book actives)
    const calc = computeAdventurerStats(adv, state);
    const seenToggle = new Set();
    for (const sk of calc.activeSkills) {
      const toggleKey = sk.isUnique ? sk.data.id : sk.skillId;
      if (seenToggle.has(toggleKey)) continue;
      seenToggle.add(toggleKey);

      const isOn = !adv.disabledSkills[toggleKey];
      const k = SKILL_KINDS[sk.data.kind] || SKILL_KINDS.phys;
      const sc = SKILL_SCOPES[sk.data.scope] || SKILL_SCOPES.single;
      const row = el('div', 'list-row');
      row.addEventListener('click', () => {
        if (ui.selectedBookUid) {
          ui.selectedBookUid = null;
          store.emit('full');
        }
      });
      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      rh.append(makeElBadge(sk.data.element || 'none'), el('span', 'row-title truncate', sk.data.name));
      info.append(
        rh,
        el('div', 'row-sub num truncate', `${k.label}・${sc.label}${sk.data.kind === 'buff' ? '' : ` ${sk.data.mult}%`} ・ SP${sk.data.sp} ・ ${sk.sourceName}`)
      );
      row.append(
        info,
        btn(`btn btn-compact ${isOn ? 'btn-on' : 'btn-off'}`, isOn ? '使用 ON' : '使用 OFF', () => {
          store.toggleSkillEnabled(adv.id, toggleKey);
        }, { disabled: busy, stopPropagation: true })
      );
      list.appendChild(row);
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, `roster_loadout_${adv.id}`);
  }

  function buildAdventurerSwitch(advId) {
    const ui = store.getUi();
    const ids = ADVENTURERS.filter((d) => store.getState().adventurers[d.id]).map((d) => d.id);
    const at = ids.indexOf(advId);
    const go = (step) => () => {
      ui.rosterAdvId = ids[(at + step + ids.length) % ids.length];
      ui.selectedBookUid = null;
      store.emit('full');
    };
    const wrap = el('div', 'row-actions');
    wrap.append(
      btn('btn btn-compact btn-sub btn-mini', '前へ', go(-1), { ariaLabel: '前の冒険者' }),
      btn('btn btn-compact btn-sub btn-mini', '次へ', go(1), { ariaLabel: '次の冒険者' })
    );
    return wrap;
  }

  /* ==================== TAB 4: EQUIPMENT CRAFTING & MATERIALS ==================== */
  function renderEquip() {
    const state = store.getState();
    const ui = store.getUi();

    const seg = el('div', 'seg-bar');
    for (const [k, label] of [['weapon', '武器'], ['armor', '防具'], ['accessory', '装飾'], ['mats', '素材']]) {
      seg.appendChild(
        btn(`seg-btn${ui.equipSlotFilter === k ? ' is-active' : ''}`, label, () => {
          ui.equipSlotFilter = k;
          if (k === 'mats') {
            ui.selectedEquipId = MATERIALS[0].id;
          } else {
            const first = EQUIPMENT.find((e) => e.slot === k);
            if (first) ui.selectedEquipId = first.id;
          }
          store.emit('full');
        })
      );
    }
    bodyEl.appendChild(seg);

    if (ui.equipSlotFilter === 'mats') {
      const head = el('div', 'bar-1row');
      head.append(
        el('div', 'bar-1row-title', `所持素材（${MATERIALS.length}種）`),
        el('div', 'bar-1row-meta num', `${state.gold.toLocaleString()} G`)
      );
      bodyEl.appendChild(head);

      const list = el('div', 'list-scroll');
      for (const m of MATERIALS.slice().sort((a, b) => a.tier - b.tier)) {
        const qty = state.materials[m.id] || 0;
        const dng = DUNGEON_BY_ID.get(m.dungeonId);
        const row = el('div', `list-row${ui.selectedEquipId === m.id ? ' is-selected' : ''}${qty === 0 ? ' is-disabled' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedEquipId = m.id;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        info.append(
          el('div', 'row-title truncate', m.name),
          el('div', 'row-sub truncate', `${dng ? dungeonLabel(dng) : ''}`)
        );
        const plan = store.getRefinePlan(m.id);
        row.append(info, el('div', 'bar-1row-meta num', `×${qty}`));
        if (plan.target) {
          row.appendChild(btn('btn btn-compact btn-patina', plan.reason || (plan.batches === 10 ? '精錬×10' : '精錬'), () => {
            ui.selectedEquipId = m.id;
            store.refineMaterial(m.id);
          }, { disabled: plan.batches === 0, stopPropagation: true }));
        } else {
          row.appendChild(btn('btn btn-compact btn-sub', '最上位', null, { disabled: true }));
        }
        list.appendChild(row);
      }
      bodyEl.appendChild(list);
      bindScrollMemory(list, 'equip_mats');
      return;
    }

    const head = el('div', 'bar-1row');
    head.append(
      el('div', 'bar-1row-title num', `所持 ${state.gold.toLocaleString()} G`),
      btn('btn btn-compact btn-sub', ui.equipSort === 'tier' ? '強さ順' : '製造可優先', () => {
        ui.equipSort = ui.equipSort === 'tier' ? 'craftable' : 'tier';
        store.emit('full');
      })
    );
    bodyEl.appendChild(head);

    let items = EQUIPMENT.filter((e) => e.slot === ui.equipSlotFilter && store.isEquipRecipeUnlocked(e));
    if (ui.equipSort === 'craftable') {
      items = items.slice().sort((a, b) => {
        const ca = store.canCraftEquip(a.id) ? 1 : 0;
        const cb = store.canCraftEquip(b.id) ? 1 : 0;
        return cb !== ca ? cb - ca : b.tier - a.tier;
      });
    } else {
      items = items.slice().sort((a, b) => b.tier - a.tier);
    }

    const list = el('div', 'list-scroll');
    for (const eq of items) {
      const canCraft = store.canCraftEquip(eq.id);
      const owned = state.equipmentOwned[eq.id] || 0;
      const free = store.getEquipFreeCount(eq.id);
      const isSel = ui.selectedEquipId === eq.id;

      const row = el('div', `list-row${isSel ? ' is-selected' : ''}`);
      row.addEventListener('click', () => {
        ui.selectedEquipId = eq.id;
        store.emit('full');
      });

      const info = el('div', 'row-info');
      const rh = el('div', 'row-head');
      rh.append(makeElBadge(eq.element), el('span', 'row-title truncate', eq.name));
      info.append(
        rh,
        el('div', 'row-sub num', `T${eq.tier} ・ ${eq.cost.toLocaleString()}G ・ 所持${owned}(空${free})${eq.passive ? ' ・ 固有P' : ''}`)
      );

      row.append(
        info,
        btn(
          canCraft ? 'btn btn-compact btn-lacquer' : 'btn btn-compact btn-sub',
          canCraft ? '製造する' : (store.hasCraftMaterials(eq.id) ? '資金不足' : '素材不足'),
          () => {
            ui.selectedEquipId = eq.id;
            store.craftEquipment(eq.id);
          },
          { disabled: !canCraft, stopPropagation: true }
        )
      );
      list.appendChild(row);
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, `equip_${ui.equipSlotFilter}`);
  }

  /* ==================== TAB 5: ARCHIVE ==================== */
  function renderArchive() {
    const state = store.getState();
    const ui = store.getUi();

    const seg = el('div', 'seg-bar');
    for (const [k, label] of [['enemies', '敵・ボス'], ['equips', '装備'], ['books', '大技'], ['goals', '目標'], ['stats', '戦績']]) {
      seg.appendChild(
        btn(`seg-btn${ui.archiveSub === k ? ' is-active' : ''}`, label, () => {
          ui.archiveSub = k;
          if (k === 'enemies') ui.selectedArchiveId = DUNGEONS[0].normals[0].id;
          if (k === 'equips') ui.selectedArchiveId = EQUIPMENT[0].id;
          if (k === 'books') ui.selectedArchiveId = BOOK_ARCHETYPES[0].id;
          if (k === 'goals') ui.selectedArchiveId = (GOALS.find((g) => !state.goals[g.id]) || GOALS[0]).id;
          store.emit('full');
        })
      );
    }
    bodyEl.appendChild(seg);

    const list = el('div', 'list-scroll');

    if (ui.archiveSub === 'stats') {
      for (const d of DUNGEONS) {
        const cleared = state.clearedDungeons[d.id] || 0;
        const unlocked = store.isDungeonUnlocked(d.id);
        const row = el('div', `list-row${!unlocked ? ' is-disabled' : ''}`);
        const info = el('div', 'row-info');
        info.append(
          el('div', 'row-title truncate', dungeonLabel(d)),
          el('div', 'row-sub num', `推奨Lv.${d.recLv} ・ 弱点:${d.weaknessHint}`)
        );
        row.append(info, el('span', 'bar-1row-meta num', cleared > 0 ? `踏破 ${cleared}` : (unlocked ? '未踏破' : '未解放')));
        list.appendChild(row);
      }
    } else if (ui.archiveSub === 'goals') {
      // Open goals first, closest to done at the top; finished ones sink to the bottom
      const rows = GOALS.map((g) => ({ g, done: Boolean(state.goals[g.id]), now: goalProgress(g, state) }));
      rows.sort((a, b) => Number(a.done) - Number(b.done) || (a.done ? 0 : b.now / b.g.need - a.now / a.g.need));
      for (const { g, done, now } of rows) {
        const row = el('div', `list-row${ui.selectedArchiveId === g.id ? ' is-selected' : ''}${done ? ' is-disabled' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedArchiveId = g.id;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        info.append(el('div', 'row-title truncate', g.name), el('div', 'row-sub truncate', g.text));
        const status = done ? '達成済' : (now >= g.need ? '次の受取で達成' : `${now.toLocaleString()}/${g.need.toLocaleString()}`);
        row.append(info, el('span', 'bar-1row-meta num', status));
        list.appendChild(row);
      }
    } else if (ui.archiveSub === 'equips') {
      const slotOrder = ['weapon', 'armor', 'accessory'];
      const sorted = EQUIPMENT.slice().sort((a, b) => slotOrder.indexOf(a.slot) - slotOrder.indexOf(b.slot) || a.tier - b.tier);
      for (const eq of sorted) {
        const owned = state.equipmentOwned[eq.id] || 0;
        const row = el('div', `list-row${ui.selectedArchiveId === eq.id ? ' is-selected' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedArchiveId = eq.id;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        const rh = el('div', 'row-head');
        rh.append(makeElBadge(eq.element), el('span', 'row-title truncate', eq.name));
        info.append(rh, el('div', 'row-sub num', `Tier ${eq.tier} ・ 所持 ${owned}`));
        row.appendChild(info);
        list.appendChild(row);
      }
    } else if (ui.archiveSub === 'books') {
      for (const arch of BOOK_ARCHETYPES) {
        const fin = ACTIVE_BY_ID.get(arch.finalSkillId);
        const row = el('div', `list-row${ui.selectedArchiveId === arch.id ? ' is-selected' : ''}`);
        row.addEventListener('click', () => {
          ui.selectedArchiveId = arch.id;
          store.emit('full');
        });
        const info = el('div', 'row-info');
        info.append(
          el('div', 'row-title truncate', arch.name),
          el('div', 'row-sub truncate', `大技：${fin ? fin.name : ''}`)
        );
        row.appendChild(info);
        list.appendChild(row);
      }
    } else {
      for (const d of DUNGEONS) {
        const entries = [...d.normals.map((n) => ({ ...n, isBoss: false })), { ...d.boss, isBoss: true }];
        for (const en of entries) {
          const kills = state.kills[en.id] || 0;
          const row = el('div', `list-row${ui.selectedArchiveId === en.id ? ' is-selected' : ''}`);
          row.addEventListener('click', () => {
            ui.selectedArchiveId = en.id;
            store.emit('full');
          });
          const info = el('div', 'row-info');
          const rh = el('div', 'row-head');
          rh.append(makeElBadge(en.element), el('span', 'row-title truncate', `${en.isBoss ? 'BOSS ' : ''}${en.name}`));
          info.append(rh, el('div', 'row-sub num', `${kills > 0 ? `撃破 ${kills}` : '未撃破'} ・ ${dungeonLabel(d)}`));
          row.appendChild(info);
          list.appendChild(row);
        }
      }
    }

    bodyEl.appendChild(list);
    bindScrollMemory(list, `archive_${ui.archiveSub}`);
  }

  /* ==================== TAB 6: SETTINGS ==================== */
  function renderSettings() {
    const state = store.getState();

    const head = el('div', 'bar-1row');
    head.appendChild(el('div', 'bar-1row-title', '表示とデータの設定'));
    bodyEl.appendChild(head);

    const list = el('div', 'list-scroll');

    const fontRow = el('div', 'list-row');
    const fi = el('div', 'row-info');
    fi.append(
      el('div', 'row-title', '文字サイズ'),
      el('div', 'row-sub', state.settings.fontLarge ? '現在：大きめ表示' : '現在：標準表示')
    );
    fontRow.append(fi, btn('btn btn-patina', state.settings.fontLarge ? '標準に戻す' : '大きくする', () => store.toggleSetting('fontLarge')));
    list.appendChild(fontRow);

    const motRow = el('div', 'list-row');
    const mi = el('div', 'row-info');
    mi.append(
      el('div', 'row-title', '画面の動き'),
      el('div', 'row-sub', state.settings.reduceMotion ? '現在：控えめ' : '現在：標準')
    );
    motRow.append(mi, btn('btn btn-sub', state.settings.reduceMotion ? '標準にする' : '控えめにする', () => store.toggleSetting('reduceMotion')));
    list.appendChild(motRow);

    const resetRow = el('div', 'list-row');
    const ri = el('div', 'row-info');
    ri.append(
      el('div', 'row-title', 'セーブデータの初期化'),
      el('div', 'row-sub', 'すべての進行状況・装備・スキル書を最初に戻します')
    );
    resetRow.append(
      ri,
      btn('btn btn-danger-outline', '初期化する', () => {
        showConfirm(
          'セーブデータの初期化',
          '現在の冒険者・装備・スキル書・進行状況をすべて消去し、最初からやり直します。この操作は取り消せません。',
          '初期化する',
          () => store.resetAllData()
        );
      })
    );
    list.appendChild(resetRow);

    bodyEl.appendChild(list);
    bindScrollMemory(list, 'settings_list');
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

    const tab = store.getUi().tab;
    if (tab === 'dispatch') renderDispatch();
    else if (tab === 'party') renderParty();
    else if (tab === 'roster') renderRoster();
    else if (tab === 'equip') renderEquip();
    else if (tab === 'archive') renderArchive();
    else renderSettings();
  }

  return { render, tickClock };
}
