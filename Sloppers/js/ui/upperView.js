'use strict';

import {
  ELEMENTS,
  getElementMultiplier,
  AILMENTS,
  EQUIP_SLOTS,
  FORMATION_HATE,
  LEVEL_CAP,
  AWAKEN_CAP,
  SKILL_LV_CAP,
  SKILL_BOOK_INVENTORY_CAP,
  expForNextLevel,
  formatTimeSec
} from '../data/constants.js';
import { ADVENTURERS, ADVENTURER_BY_ID } from '../data/adventurers.js';
import { EQUIPMENT, EQUIPMENT_BY_ID } from '../data/equipment.js';
import { DUNGEONS, DUNGEON_BY_ID, ENEMY_BY_ID, dungeonLabel } from '../data/dungeons.js';
import { GOALS, GOAL_BY_ID, goalProgress } from '../data/goals.js';
import { MATERIAL_BY_ID, BOOK_ARCHETYPE_BY_ID, REFINE_INPUT } from '../data/materials.js';
import { ACTIVE_BY_ID } from '../data/skills.js';
import { passiveShort, activeShort, shortNumber } from '../data/labels.js';
import { computeAdventurerStats, getBookSlotsResolved } from '../engine/stats.js';
import { LOG_LINE_EM, textEm } from '../engine/combat.js';
import { createForecaster, forecastFigure } from '../engine/forecast.js';
import { el, setBarScale } from '../dom.js';
import {
  elementMark, facts, weaknessMarks, skillFacts, screenHead, setFigure, entry, statTable, combatStats
} from './parts.js';

/* A support skill's strength is its buff, so spell the current figures out */
function buffFigures(skill) {
  const names = { atk: 'ATK', int: 'INT', def: 'DEF', res: 'RES', spd: 'SPD', crt: 'CRT' };
  return [skill.buff, skill.buff2].filter(Boolean).map((b) => `${names[b.stat]}+${b.pct}%`).join('・');
}

const BUFF_MARKS = Object.freeze({ atk: '攻', int: '魔', def: '防', res: '抗', spd: '速', crt: '会' });

/* At most two short marks fit at the end of a row: ailments first, then buffs in force */
function conditionText(unit) {
  if (unit.hp <= 0) return '倒れた';
  const marks = Object.keys(unit.ailments).filter((k) => unit.ailments[k] > 0).map((k) => AILMENTS[k].label);
  if (unit.tauntTurns > 0) marks.push('挑発');
  for (const b of unit.buffs) {
    if (BUFF_MARKS[b.stat]) marks.push(`${BUFF_MARKS[b.stat]}${b.pct > 0 ? '↑' : '↓'}`);
  }
  return marks.slice(0, 2).join(' ');
}

/* Joins items into as few lines as fit beside the label column */
function packLines(items) {
  const lines = [];
  for (const item of items) {
    const joined = lines.length > 0 ? `${lines[lines.length - 1]}・${item}` : '';
    if (joined && textEm(joined) <= LOG_LINE_EM) lines[lines.length - 1] = joined;
    else lines.push(item);
  }
  return lines;
}

const labelled = (label, tone, lines) => lines.map((text, i) => ({ label: i === 0 ? label : '', tone, text }));

const RESULT = Object.freeze({
  clear: { text: '踏破完了', cls: 'is-good' },
  withdraw: { text: '引き上げ', cls: 'is-mid' },
  defeat: { text: '全滅', cls: 'is-alert' }
});

// How long the claim result stays on screen after a squad is sent straight back out
const REPORT_VISIBLE_SEC = 20;

export function createUpperView(container, tripFill, store) {
  const forecaster = createForecaster(() => {
    if (modeKey === 'dispatch' && refs) showForecast();
  });

  let modeKey = '';
  let refs = null;
  let lastLogSeq = -1;
  let lastRunIdentity = '';
  let shownProgress = -1;
  let fittedRows = -1; // measured log height in rows; -1 asks for a fresh measurement
  let haulKey = '';

  // Smoothly interpolated display ratios (scaleX only)
  const anim = {
    progress: 0,
    targetProgress: 0,
    enemyHp: [0, 0, 0, 0],
    targetEnemyHp: [0, 0, 0, 0],
    unitHp: [0, 0, 0, 0],
    targetUnitHp: [0, 0, 0, 0],
    unitSp: [0, 0, 0, 0],
    targetUnitSp: [0, 0, 0, 0]
  };

  function makeBar(cls) {
    const track = el('div', 'bar-track');
    const fill = el('div', `bar-fill ${cls}`);
    track.appendChild(fill);
    return { track, fill };
  }

  function mountDispatchMonitor() {
    const head = screenHead();
    head.fig.setAttribute('aria-live', 'off');

    const foe = el('div', 'foe');
    const foeLine = el('div', 'foe-line');
    const foeMark = el('span');
    const foeName = el('span', 'foe-name truncate');
    const foeNote = el('span', 'foe-note num');
    const foeSide = el('span', 'foe-side num');
    foeLine.append(foeMark, foeName, foeNote, foeSide);
    const foeBars = el('div', 'foe-under foe-bars');
    const foeBarRefs = [];
    for (let i = 0; i < 4; i += 1) {
      const bar = makeBar('bar-lacquer');
      foeBars.appendChild(bar.track);
      foeBarRefs.push(bar);
    }
    const foeText = el('div', 'foe-under facts num');
    foe.append(foeLine, foeBars, foeText);

    const crew = el('div', 'crew');
    const units = [];
    for (let i = 0; i < 4; i += 1) {
      const row = el('div', 'crew-row');
      const mark = el('span');
      const name = el('span', 'crew-name truncate');
      const gauge = (label, cls) => {
        const box = el('div', 'crew-gauge num');
        const line = el('div', 'crew-gauge-line');
        const value = el('span');
        line.append(el('span', '', label), value);
        const bar = makeBar(cls);
        box.append(line, bar.track);
        return { box, value, fill: bar.fill };
      };
      const hp = gauge('HP', 'bar-patina');
      const sp = gauge('SP', 'bar-blue');
      const note = el('span', 'crew-note num');
      row.append(mark, name, note, hp.box, sp.box);
      crew.appendChild(row);
      units.push({ row, mark, name, hpFill: hp.fill, hpTxt: hp.value, spFill: sp.fill, spTxt: sp.value, note });
    }

    const haulBox = el('div', 'haul-box');
    haulBox.hidden = true;
    const logBox = el('div', 'log-box');

    container.replaceChildren(head.root, foe, crew, haulBox, logBox);
    refs = { head, foeMark, foeName, foeNote, foeSide, foeBars, foeBarRefs, foeText, units, haulBox, logBox };
    lastLogSeq = -1;
    lastRunIdentity = '';
    haulKey = '';
  }

  function setMark(node, elId) {
    const info = ELEMENTS[elId];
    node.className = info ? `el-mark ${info.cls}` : 'el-mark el-none';
    node.textContent = info ? info.label : '';
  }

  function setFacts(node, parts) {
    const fresh = facts('', parts);
    node.replaceChildren(...fresh.childNodes);
  }

  function logRow({ label, tone, text }) {
    const row = el('div', `log-row tone-${tone || 'info'}`);
    row.append(el('span', 'log-time num', label), el('span', 'log-msg', text));
    return row;
  }

  /* Label + text rows in the log box. The last row may wrap into whatever height is left. */
  function renderInfoRows(rows, wrapLast) {
    const { logBox } = refs;
    logBox.classList.remove('is-live');
    const maxRows = calcVisibleLogRows();
    const shown = rows.slice(0, maxRows).map(logRow);
    if (wrapLast && shown.length > 0 && shown.length === rows.length) {
      const last = shown[shown.length - 1];
      last.classList.add('is-wrap');
      last.lastChild.style.webkitLineClamp = String(maxRows - shown.length + 1);
    }
    logBox.replaceChildren(...shown);
  }

  /* What a trip brought back, above the log. null hides it. */
  function setHaul(rows) {
    const key = rows ? rows.map((r) => r.label + r.text).join('|') : '';
    if (key === haulKey) return;
    haulKey = key;
    refs.haulBox.hidden = !rows;
    refs.haulBox.replaceChildren(...(rows || []).map(logRow));
    fittedRows = -1;
    lastLogSeq = -1; // the log box changed height, so refit its rows
  }

  /* One bar per enemy sharing the width, or a line of text in the same place */
  function setFoeUnder(ratios, text = null) {
    refs.foeBars.hidden = !ratios;
    refs.foeText.hidden = Boolean(ratios);
    if (text) setFacts(refs.foeText, text);
    refs.foeBarRefs.forEach(({ track }, i) => {
      const used = Boolean(ratios) && i < ratios.length;
      track.hidden = !used;
      anim.targetEnemyHp[i] = used ? ratios[i] : 0;
    });
  }

  function showForecast() {
    const state = store.getState();
    const ui = store.getUi();
    if (state.runs[ui.squadIdx]) return;
    if (!state.squads[ui.squadIdx].some(Boolean)) {
      setFigure(refs.head.fig, '未編成');
      refs.head.note.textContent = '';
      return;
    }
    const f = forecastFigure(forecaster.get(ui.squadIdx, ui.dungeonId, state));
    setFigure(refs.head.fig, f.text, f.cls);
    refs.head.note.textContent = '踏破見込み';
  }

  /* The clock runs between combat steps too, so it never appears stuck */
  function tickClock() {
    if (modeKey !== 'dispatch' || !refs) return;
    const run = store.getState().runs[store.getUi().squadIdx];
    if (!run || run.status !== 'running') return;
    const text = runClockText(run);
    if (refs.head.note.textContent !== text) refs.head.note.textContent = text;
  }

  function runClockText(run) {
    const rem = run.targetDurationSec - run.elapsedSec;
    return rem >= 0 && !run.isBossFight ? `目安残 ${formatTimeSec(rem)}` : `経過 ${formatTimeSec(run.elapsedSec)}`;
  }

  /* Whole rows only: with no room for even one, the box is hidden rather than showing half a line */
  function calcVisibleLogRows() {
    if (fittedRows >= 0) return fittedRows;
    const { logBox } = refs;
    logBox.hidden = false;
    const rowH = parseFloat(getComputedStyle(document.body).getPropertyValue('--line')) || 21;
    fittedRows = Math.max(0, Math.floor(logBox.clientHeight / rowH));
    logBox.hidden = fittedRows === 0;
    return fittedRows;
  }

  window.addEventListener(
    'resize',
    () => {
      if (modeKey === 'dispatch' && refs) {
        lastLogSeq = -1;
        lastRunIdentity = '';
        fittedRows = -1;
        syncDispatchMonitor(true);
      } else if (modeKey) {
        render('full');
      }
    },
    { passive: true }
  );

  function showUnit(i, unit) {
    const ref = refs.units[i];
    ref.row.className = `crew-row${unit ? (unit.hp <= 0 ? ' is-down-unit' : '') : ' is-empty'}`;
    setMark(ref.mark, unit ? unit.element : '');
    ref.name.textContent = unit ? unit.name : '空き';
    ref.hpTxt.textContent = unit ? unit.hp : '';
    ref.spTxt.textContent = unit ? unit.sp : '';
    ref.note.textContent = unit ? unit.note : '';
    ref.note.classList.toggle('is-plain', Boolean(unit && unit.plain));
    anim.targetUnitHp[i] = unit && unit.maxHp > 0 ? unit.hp / unit.maxHp : 0;
    anim.targetUnitSp[i] = unit && unit.maxSp > 0 ? unit.sp / unit.maxSp : 0;
  }

  function liveRatio(run) {
    return Math.min(0.98, Math.max(run.progress / 100, (run.elapsedSec / run.targetDurationSec) * 0.94));
  }

  function syncDispatchMonitor(snapBars = false) {
    if (!refs) mountDispatchMonitor();
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const run = state.runs[sqIdx];
    const report = ui.claimReports[sqIdx];

    const runId = run ? `${sqIdx}:${run.startedAt}:${run.status}` : `idle:${sqIdx}:${ui.dungeonId}:${report ? 'report' : ''}`;
    const switched = runId !== lastRunIdentity;
    if (switched) {
      fittedRows = -1;
      lastRunIdentity = runId;
      snapBars = true;
      lastLogSeq = -1;
    }

    if (run) showRun(run, sqIdx, state, report, switched);
    else showIdle(sqIdx, ui, state, report, switched);

    if (snapBars) {
      anim.progress = anim.targetProgress;
      for (let i = 0; i < 4; i += 1) {
        anim.enemyHp[i] = anim.targetEnemyHp[i];
        anim.unitHp[i] = anim.targetUnitHp[i];
        anim.unitSp[i] = anim.targetUnitSp[i];
      }
      applyBarTransforms();
    }
  }

  function showRun(run, sqIdx, state, report, switched) {
    const r = refs;
    const dungeon = DUNGEON_BY_ID.get(run.dungeonId);
    const isReady = run.status === 'ready';

    r.head.title.textContent = dungeon.name;
    if (switched) setFacts(r.head.sub, [`第${sqIdx + 1}部隊`, dungeon.area]);

    if (isReady) {
      const result = RESULT[run.result] || RESULT.defeat;
      setFigure(r.head.fig, result.text, result.cls);
      r.head.note.textContent = `所要 ${formatTimeSec(run.elapsedSec)}`;
    } else {
      if (run.inBattle && run.isBossFight) setFigure(r.head.fig, 'ボス戦', 'is-alert');
      else setFigure(r.head.fig, `${run.progress}%`);
      r.head.note.textContent = runClockText(run);
    }

    anim.targetProgress = isReady ? (run.result === 'clear' ? 1 : run.progress / 100) : liveRatio(run);

    if (isReady) {
      const isClear = run.result === 'clear';
      setMark(r.foeMark, isClear ? dungeon.boss.element : '');
      r.foeName.textContent = isClear ? dungeon.boss.name : '踏破ならず';
      r.foeNote.textContent = isClear ? '討伐' : '';
      r.foeSide.textContent = `撃破 ${Object.values(run.kills).reduce((a, b) => a + b, 0)}体`;
      const isFirstClear = isClear && !(state.clearedDungeons[run.dungeonId] > 0);
      setFoeUnder(null, [
        isFirstClear ? el('span', 'is-new', `初回踏破 +${dungeon.firstClearGold.toLocaleString()}G`) : null,
        isClear ? null : '途中までの獲得分は持ち帰っています'
      ]);

      const mats = Object.entries(run.loot.materials).map(([id, q]) => `${MATERIAL_BY_ID.get(id)?.name || id}×${q}`);
      const bookCounts = new Map();
      for (const b of run.loot.books) bookCounts.set(b.archetypeId, (bookCounts.get(b.archetypeId) || 0) + 1);
      const books = [...bookCounts].map(([id, n]) => `${BOOK_ARCHETYPE_BY_ID.get(id)?.name || 'スキル書'}×${n}`);
      setHaul([
        { label: '獲得', tone: 'plain', text: `+${run.loot.gold.toLocaleString()}G  EXP+${run.loot.exp.toLocaleString()}` },
        ...labelled('素材', 'plain', mats.length > 0 ? packLines(mats) : ['なし']),
        ...labelled('書', 'plain', books.length > 0 ? books : ['なし'])
      ]);
    } else {
      const showReport = Boolean(report) && run.elapsedSec < REPORT_VISIBLE_SEC;
      setHaul(showReport ? [{ label: '受取', tone: 'plain', text: report.summary }, ...report.rows].slice(0, 4) : null);

      if (run.inBattle && run.enemies.length > 0) {
        const living = run.enemies.filter((e) => e.hp > 0);
        const lead = living[0] || run.enemies[0];
        setMark(r.foeMark, lead.element);
        r.foeName.textContent = lead.name;
        r.foeNote.textContent = living.length > 1 ? `他${living.length - 1}体` : (lead.isElite ? '強個体' : '');
        const sumHp = run.enemies.reduce((acc, e) => acc + e.hp, 0);
        r.foeSide.textContent = `${Math.max(1, run.roundNumber)}巡目  HP ${sumHp.toLocaleString()}`;
        setFoeUnder(run.enemies.map((e) => (e.maxHp > 0 ? e.hp / e.maxHp : 0)));
      } else {
        const matTotal = Object.values(run.loot.materials).reduce((a, b) => a + b, 0);
        setMark(r.foeMark, '');
        r.foeName.textContent = '次の部屋へ移動中';
        r.foeNote.textContent = '';
        r.foeSide.textContent = '';
        setFoeUnder(null, [`${run.loot.gold.toLocaleString()}G`, `素材${matTotal}`, `書${run.loot.books.length}`]);
      }
    }

    for (let i = 0; i < 4; i += 1) {
      const u = run.party.find((p) => p.slotIndex === i);
      showUnit(i, u ? {
        element: u.element, name: u.name, hp: u.hp, maxHp: u.maxHp, sp: u.sp, maxSp: u.maxSp,
        note: isReady && u.hp > 0 ? '' : conditionText(u)
      } : null);
    }

    // Touch the log only when it has grown or the view switched; show whole rows only
    if (run.logSeq !== lastLogSeq || switched) {
      const seenUpTo = lastLogSeq < 0 ? run.logSeq : lastLogSeq;
      lastLogSeq = run.logSeq;
      r.logBox.classList.toggle('is-live', !isReady);
      r.logBox.replaceChildren(...run.logs.slice(0, calcVisibleLogRows()).map((item) => {
        const row = logRow({ label: item.t, tone: item.tone, text: item.text });
        if (item.id > seenUpTo) row.classList.add('is-fresh');
        return row;
      }));
    }
  }

  function showIdle(sqIdx, ui, state, report, switched) {
    const r = refs;
    setHaul(null);
    const dungeon = DUNGEON_BY_ID.get(ui.dungeonId) || DUNGEONS[0];
    const cleared = state.clearedDungeons[dungeon.id] || 0;

    r.head.title.textContent = dungeon.name;
    setFacts(r.head.sub, [`第${sqIdx + 1}部隊`, dungeon.area, `目安 ${formatTimeSec(dungeon.durationSec)}`]);
    showForecast();
    anim.targetProgress = 0;

    setMark(r.foeMark, dungeon.boss.element);
    r.foeName.textContent = dungeon.boss.name;
    r.foeNote.textContent = 'ボス';
    r.foeSide.textContent = `推奨Lv.${dungeon.recLv}`;
    setFoeUnder(null, [
      weaknessMarks(dungeon.weaknessHint),
      cleared > 0 ? `踏破 ${cleared}回` : el('span', 'is-new', `初回踏破 +${dungeon.firstClearGold.toLocaleString()}G`)
    ]);

    for (let i = 0; i < 4; i += 1) {
      const adv = state.adventurers[state.squads[sqIdx][i]];
      if (!adv) {
        showUnit(i, null);
        continue;
      }
      const calc = computeAdventurerStats(adv, state);
      const { hp, sp } = calc.stats;
      showUnit(i, { element: calc.def.element, name: calc.def.name, hp, maxHp: hp, sp, maxSp: sp, note: `Lv.${adv.level}`, plain: true });
    }

    if (!switched && fittedRows >= 0) return;
    if (report) {
      renderInfoRows([{ label: '受取', tone: 'plain', text: report.summary }, ...report.rows], false);
      return;
    }
    const names = (ids, map) => ids.map((id) => map.get(id)?.name || '').filter(Boolean);
    renderInfoRows([
      ...(dungeon.bonus ? [{ label: '特色', tone: 'crit', text: dungeon.bonus.label }] : []),
      ...labelled('敵', 'plain', packLines(dungeon.normals.map((n) => n.name))),
      ...labelled('素材', 'plain', packLines(names(dungeon.mats, MATERIAL_BY_ID))),
      ...labelled('書', 'plain', packLines(names(dungeon.books, BOOK_ARCHETYPE_BY_ID))),
      { label: '場所', tone: 'info', text: dungeon.desc }
    ], true);
  }

  function applyBarTransforms() {
    if (!refs) return;
    setBarScale(tripFill, anim.progress);
    for (let i = 0; i < 4; i += 1) {
      setBarScale(refs.foeBarRefs[i].fill, anim.enemyHp[i]);
      setBarScale(refs.units[i].hpFill, anim.unitHp[i]);
      setBarScale(refs.units[i].spFill, anim.unitSp[i]);
    }
  }

  /* Compositor-only animation tick: returns true while still interpolating */
  function animateFrame(dtMs) {
    if (modeKey !== 'dispatch' || !refs) return false;
    const state = store.getState();
    const alpha = state.settings.reduceMotion ? 1 : Math.min(1, dtMs / 110);
    let moving = false;

    const step = (cur, tgt) => {
      const diff = tgt - cur;
      if (Math.abs(diff) < 0.0015) return tgt;
      moving = true;
      return cur + diff * alpha;
    };

    const run = state.runs[store.getUi().squadIdx];
    if (run && run.status === 'running') anim.targetProgress = liveRatio(run);

    anim.progress = step(anim.progress, anim.targetProgress);
    for (let i = 0; i < 4; i += 1) {
      anim.enemyHp[i] = step(anim.enemyHp[i], anim.targetEnemyHp[i]);
      anim.unitHp[i] = step(anim.unitHp[i], anim.targetUnitHp[i]);
      anim.unitSp[i] = step(anim.unitSp[i], anim.targetUnitSp[i]);
    }

    if (moving || anim.progress !== shownProgress) {
      shownProgress = anim.progress;
      applyBarTransforms();
    }
    return moving;
  }

  /* Head plus any number of blocks. Colour text (is-spare) goes first when the screen is too short. */
  function show(head, ...blocks) {
    const body = el('div', 'entries');
    body.append(...blocks.filter(Boolean));
    container.replaceChildren(head.root, body);
    for (const spare of [...body.querySelectorAll('.is-spare')].reverse()) {
      if (body.scrollHeight <= body.clientHeight) break;
      spare.hidden = true;
    }
  }

  const quiet = (text) => el('div', 'entry-text is-quiet', text);
  const nameLine = (text) => el('div', 'entry-name', text);

  /* ==================== PARTY ==================== */
  function renderPartyUpper() {
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const members = state.squads[sqIdx];
    const run = state.runs[sqIdx];

    const calcs = members.map((id) => (state.adventurers[id] ? computeAdventurerStats(state.adventurers[id], state) : null));
    const power = calcs.reduce((sum, c) => sum + (c ? c.power : 0), 0);
    const hateTotal = calcs.reduce((sum, c, i) => sum + (c ? FORMATION_HATE[i] : 0), 0);

    const head = screenHead(
      `第${sqIdx + 1}部隊`,
      facts('', [`${calcs.filter(Boolean).length}名`, run ? (run.status === 'ready' ? '受取待ち' : '派遣中') : '待機中']),
      power.toLocaleString(),
      '戦力'
    );

    const crew = el('div', 'crew');
    calcs.forEach((c, i) => {
      const row = el('div', `crew-row is-lineup num${c ? '' : ' is-empty'}${ui.partySlotIdx === i ? ' is-selected' : ''}`);
      const adv = c && state.adventurers[members[i]];
      row.append(
        el('span', 'crew-cell', i + 1),
        c ? elementMark(c.def.element) : el('span'),
        el('span', 'crew-name truncate', c ? c.def.name : '空き'),
        el('span', 'crew-cell', c ? `Lv.${adv.level}` : ''),
        el('span', 'crew-cell', c ? `覚醒${adv.awaken}` : ''),
        el('span', 'crew-cell', c ? `狙われ率${Math.round((FORMATION_HATE[i] / hateTotal) * 100)}%` : '')
      );
      crew.appendChild(row);
    });

    const picked = calcs[ui.partySlotIdx];
    if (!picked) {
      show(head, crew, entry('隊列', '1番目ほど敵に狙われやすい並びです。打たれ強い人を前に置くと、後ろの3人が倒れにくくなります。'));
      return;
    }
    const adv = state.adventurers[members[ui.partySlotIdx]];
    show(
      head, crew, combatStats(picked.stats),
      equipEntries(adv)
    );
  }

  function equipEntries(adv) {
    const box = el('div');
    for (const slot of Object.values(EQUIP_SLOTS)) {
      const eq = EQUIPMENT_BY_ID.get(adv.equip[slot.id]);
      box.appendChild(entry(slot.label, eq ? facts('entry-text', [elementMark(eq.element), eq.name]) : quiet('なし')));
    }
    return box;
  }

  /* ==================== ADVENTURER / SKILL BOOK ==================== */
  function renderBookUpper(book, advLevel) {
    const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
    const finalSkill = ACTIVE_BY_ID.get(arch.finalSkillId);
    const holder = ADVENTURER_BY_ID.get(store.getBookHolder(book.uid));
    const steps = getBookSlotsResolved(book, advLevel);

    const head = screenHead(
      arch.name,
      facts('num', [holder ? `${holder.name}が装着中` : '空き', `売値 ${arch.sellGold.toLocaleString()}G`, book.locked ? el('span', 'is-new', '保護中') : null]),
      `${steps.filter((n) => n.unlocked).length}/10`,
      '使える段'
    );

    const grid = el('div', 'book-grid');
    for (const n of steps) {
      const item = el('div', `book-step${n.unlocked ? '' : ' is-locked'}`);
      const isPassive = n.type === 'passive';
      item.append(
        el('span', 'book-lv num', n.reqLv),
        isPassive ? el('span', 'book-kind', '常') : elementMark(n.data.element),
        el('span', 'truncate', isPassive ? passiveShort(n.data) : activeShort(n.data))
      );
      grid.appendChild(item);
    }

    show(head, grid, entry('大技', [nameLine(finalSkill.name), skillFacts(finalSkill), quiet(finalSkill.desc)]));
  }

  function renderRosterUpper() {
    const state = store.getState();
    const ui = store.getUi();

    if (ui.rosterSub !== 'list' && ui.selectedBookUid) {
      const book = state.books.find((b) => b.uid === ui.selectedBookUid);
      if (book) {
        // The inventory is judged on its own; inside an adventurer's screens, by that adventurer's level
        const adv = ui.rosterSub === 'books' ? null : state.adventurers[ui.rosterAdvId];
        renderBookUpper(book, adv ? adv.level : LEVEL_CAP);
        return;
      }
    }

    const def = ADVENTURER_BY_ID.get(ui.rosterAdvId) || ADVENTURERS[0];
    const owned = state.adventurers[def.id];
    const shown = owned || {
      id: def.id, level: 1, exp: 0, awaken: 0, skillLv: 1,
      equip: { weapon: null, armor: null, accessory: null },
      bookUids: [null, null, null], disabledSkills: {}
    };
    const calc = computeAdventurerStats(shown, state);
    const skill = calc.activeSkills[0].data;

    const head = owned
      ? screenHead(
        def.name,
        facts('num', [elementMark(def.element), def.title, `覚醒${owned.awaken}/${AWAKEN_CAP}`]),
        `Lv.${owned.level}`,
        owned.level >= LEVEL_CAP ? '最大' : `次まで ${(expForNextLevel(owned.level) - owned.exp).toLocaleString()}`
      )
      : screenHead(
        def.name,
        facts('num', [elementMark(def.element), def.title]),
        `${def.hireCost.toLocaleString()}G`,
        store.isAdventurerUnlocked(def.id) ? '雇用費' : '雇用費（未解放）'
      );

    show(
      head,
      combatStats(calc.stats),
      entry('固有技', [
        nameLine(`${skill.name}  Lv.${shown.skillLv}/${SKILL_LV_CAP}`),
        skillFacts(skill),
        quiet(skill.kind === 'buff' ? `${buffFigures(skill)}。${skill.desc}` : skill.desc)
      ]),
      entry('常時', [nameLine(def.uniquePassive.name), quiet(def.uniquePassive.desc)]),
      entry('人物', quiet(def.flavor), 'is-spare')
    );
  }

  /* ==================== EQUIPMENT ==================== */
  function renderMaterialUpper() {
    const state = store.getState();
    const mat = MATERIAL_BY_ID.get(store.getUi().selectedEquipId) || MATERIAL_BY_ID.get('m01_a');
    const head = screenHead(
      mat.name,
      facts('num', ['素材', `等級${mat.tier}`]),
      (state.materials[mat.id] || 0).toLocaleString(),
      '所持'
    );
    const plan = store.getRefinePlan(mat.id);
    let refine = null;
    if (plan.target) {
      refine = entry('精錬', plan.cost
        ? `${REFINE_INPUT}個と${plan.cost.toLocaleString()}Gで「${plan.target.name}」1個`
        : `${DUNGEON_BY_ID.get(plan.target.dungeonId).name}が解放されると行えます`);
    }
    const uses = EQUIPMENT.filter((e) => e.mats[mat.id]);
    show(
      head,
      entry('入手先', dungeonLabel(DUNGEON_BY_ID.get(mat.dungeonId))),
      refine,
      entry('使い道', uses.map((e) => facts('entry-text num', [`${e.name} ×${e.mats[mat.id]}`, el('span', 'is-zero', `所持${state.equipmentOwned[e.id] || 0}`)]))),
      entry('由来', quiet(mat.desc), 'is-spare')
    );
  }

  function renderEquipUpper(equipId) {
    const state = store.getState();
    const eq = EQUIPMENT_BY_ID.get(equipId) || EQUIPMENT[0];
    const head = screenHead(
      eq.name,
      facts('num', [elementMark(eq.element), EQUIP_SLOTS[eq.slot].label, `等級${eq.tier}`, `所持${state.equipmentOwned[eq.id] || 0}`, `空き${store.getEquipFreeCount(eq.id)}`]),
      `${eq.cost.toLocaleString()}G`,
      '製造費'
    );
    const gain = (key, unit = '') => (eq.stats[key] > 0 ? [`+${eq.stats[key]}${unit}`] : ['0', 'is-zero']);
    const stats = statTable([
      ['HP', ...gain('hp')], ['ATK', ...gain('atk')], ['INT', ...gain('int')],
      ['SP', ...gain('sp')], ['DEF', ...gain('def')], ['RES', ...gain('res')],
      ['SPD', ...gain('spd')], ['CRT', ...gain('crt', '%')], ['CRT.D', ...gain('crtd', '%')]
    ]);
    const mats = Object.entries(eq.mats).map(([id, need]) => {
      const have = state.materials[id] || 0;
      return facts('entry-text num', [MATERIAL_BY_ID.get(id).name, el('span', have < need ? 'is-short' : 'is-up', `${have}/${need}`)]);
    });
    show(
      head, stats,
      eq.passive ? entry('常時', [nameLine(eq.passive.name), quiet(eq.passive.desc)]) : null,
      entry('材料', mats),
      entry('由来', quiet(eq.flavor), 'is-spare')
    );
  }

  /* ==================== ARCHIVE ==================== */
  function renderGoalUpper(goal, state) {
    const done = Boolean(state.goals[goal.id]);
    const now = goalProgress(goal, state);
    const head = screenHead(
      goal.name,
      facts('num', ['目標', `${GOALS.filter((g) => state.goals[g.id]).length}/${GOALS.length}件達成`]),
      done ? '達成済み' : `${shortNumber(now)}/${shortNumber(goal.need)}`,
      done ? '' : '進み',
      done ? 'is-good' : ''
    );
    show(
      head,
      entry('条件', goal.text),
      entry('報酬', `${goal.gold.toLocaleString()}G`),
      entry('受取', quiet('達成したあと、次に戦利品を受け取るときに資金へ加わります。期限はありません。'))
    );
    setBarScale(tripFill, done ? 1 : now / goal.need);
  }

  function renderStatsUpper(state) {
    const sum = (map) => Object.values(map).reduce((a, b) => a + b, 0);
    const head = screenHead(
      'これまでの戦績',
      facts('num', [`派遣 ${state.stats.totalDispatches.toLocaleString()}回`, `踏破 ${state.stats.totalClears.toLocaleString()}回`]),
      `${Object.keys(state.clearedDungeons).length}/${DUNGEONS.length}`,
      '踏破した場所'
    );
    show(
      head,
      statTable([
        ['撃破', shortNumber(sum(state.kills))], ['強個体', shortNumber(state.stats.eliteKills)], ['敵の種類', `${Object.keys(state.kills).length}/${ENEMY_BY_ID.size}`],
        ['製造', shortNumber(state.stats.totalCrafts)], ['精錬', shortNumber(state.stats.totalRefines)], ['装備の種類', `${Object.keys(state.equipmentOwned).length}/${EQUIPMENT.length}`],
        ['拾った書', shortNumber(state.stats.totalBooksObtained)], ['雇用', `${Object.keys(state.adventurers).length}/${ADVENTURERS.length}`], ['目標', `${GOALS.filter((g) => state.goals[g.id]).length}/${GOALS.length}`]
      ]),
      entry('資金', `${state.gold.toLocaleString()}G`)
    );
  }

  function renderBigSkillUpper(arch) {
    const fin = ACTIVE_BY_ID.get(arch.finalSkillId);
    show(
      screenHead(fin.name, facts('', ['大技', arch.name]), 'Lv.100', '習得'),
      entry('効果', [skillFacts(fin), el('div', 'entry-text', fin.desc)]),
      entry('入手先', dungeonLabel(DUNGEON_BY_ID.get(arch.dungeonId))),
      entry('各段', quiet('Lv.10〜90の9段は、同じ題の書でも拾うたびに中身が変わります。'))
    );
  }

  function renderEnemyUpper(enemy, state) {
    const head = screenHead(
      enemy.name,
      facts('', [elementMark(enemy.element), enemy.isBoss ? 'ボス' : null, enemy.dungeonName]),
      (state.kills[enemy.id] || 0).toLocaleString(),
      '撃破'
    );
    const st = enemy.stats;
    const marks = (test) => {
      const hits = Object.values(ELEMENTS).filter((e) => test(getElementMultiplier(e.id, enemy.element)));
      return hits.length > 0 ? hits.map((e) => elementMark(e.id)) : ['なし'];
    };
    const affinity = facts('entry-text', [
      ...marks((m) => m > 1),
      el('span', 'is-zero', '耐性'),
      ...marks((m) => m < 1)
    ]);
    const skills = (enemy.skills || []).map((sk) => {
      const ail = sk.ailment ? AILMENTS[sk.ailment] : null;
      const chance = ail ? `${Math.round(sk.ailmentChance * 100)}%で${ail.label}` : null;
      return entry('技', [nameLine(sk.name), skillFacts(sk, chance && el('span', 'is-new', chance)), ail ? el('div', 'entry-text is-quiet is-spare', `${ail.label}は${ail.turns}ターン、${ail.desc}`) : null]);
    });
    show(
      head,
      statTable([
        ['HP', st.hp.toLocaleString()], ['ATK', st.atk.toLocaleString()], ['INT', st.int.toLocaleString()],
        ['SPD', st.spd.toLocaleString()], ['DEF', st.def.toLocaleString()], ['RES', st.res.toLocaleString()]
      ]),
      entry('弱点', affinity),
      ...skills,
      entry('正体', quiet(enemy.flavor), 'is-spare')
    );
  }

  function renderArchiveUpper() {
    const state = store.getState();
    const { archiveSub, selectedArchiveId: id } = store.getUi();
    if (archiveSub === 'goals') renderGoalUpper(GOAL_BY_ID.get(id) || GOALS[0], state);
    else if (archiveSub === 'stats') renderStatsUpper(state);
    else if (archiveSub === 'equips') renderEquipUpper(id);
    else if (archiveSub === 'books') renderBigSkillUpper(BOOK_ARCHETYPE_BY_ID.get(id) || BOOK_ARCHETYPE_BY_ID.get('bk_01'));
    else renderEnemyUpper(ENEMY_BY_ID.get(id) || ENEMY_BY_ID.get('e01_1'), state);
  }

  /* ==================== SETTINGS ==================== */
  function renderSettingsUpper() {
    const state = store.getState();
    const failed = store.hasSaveFailed();
    show(
      screenHead('設定', '', failed ? '保存できていません' : '保存済み', '', failed ? 'is-alert' : 'is-good'),
      entry('記録', [el('div', 'entry-text', store.getIntegrity()), quiet('進み具合は自動で残ります。控えも1つ取ってあり、片方が壊れても続きから遊べます。')]),
      entry('文字', state.settings.fontLarge ? '大' : '標準'),
      entry('動き', state.settings.reduceMotion ? '控えめ' : '標準'),
      entry('本棚', `${state.books.length}冊（${SKILL_BOOK_INVENTORY_CAP}冊まで）`)
    );
  }

  /* ==================== PUBLIC RENDER API ==================== */
  function render(kind = 'full') {
    const { tab, equipSlotFilter, selectedEquipId } = store.getUi();
    if (tab === 'dispatch') {
      if (modeKey !== 'dispatch') {
        modeKey = 'dispatch';
        mountDispatchMonitor();
      }
      if (kind === 'full') fittedRows = -1;
      syncDispatchMonitor(kind !== 'tick');
      return;
    }

    forecaster.cancel();
    if (kind === 'tick' || (kind === 'status' && tab !== 'party')) return; // Other tabs don't rebuild on background combat ticks

    modeKey = tab;
    refs = null;
    setBarScale(tripFill, 0);
    if (tab === 'party') renderPartyUpper();
    else if (tab === 'roster') renderRosterUpper();
    else if (tab === 'equip' && equipSlotFilter === 'mats') renderMaterialUpper();
    else if (tab === 'equip') renderEquipUpper(selectedEquipId);
    else if (tab === 'archive') renderArchiveUpper();
    else renderSettingsUpper();
  }

  return { render, animateFrame, tickClock };
}
