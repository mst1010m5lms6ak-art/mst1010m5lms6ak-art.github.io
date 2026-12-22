'use strict';

import {
  ELEMENTS,
  getElementMultiplier,
  SKILL_KINDS,
  SKILL_SCOPES,
  AILMENTS,
  FORMATION_LABELS,
  LEVEL_CAP,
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
import { createForecaster, forecastLabel } from '../engine/forecast.js';
import { el, setBarScale } from '../dom.js';

function createElementBadge(elId) {
  const info = ELEMENTS[elId] || ELEMENTS.none;
  return el('span', `badge-el ${info.cls}`, info.label);
}

function createSkillBadges(skill) {
  const wrap = el('div', 'badge-row');
  const k = SKILL_KINDS[skill.kind] || SKILL_KINDS.phys;
  const sc = SKILL_SCOPES[skill.scope] || SKILL_SCOPES.single;
  wrap.appendChild(createElementBadge(skill.element || 'none'));
  wrap.appendChild(el('span', `badge-tag ${k.cls}`, k.label));
  wrap.appendChild(el('span', 'badge-tag tag-scope', sc.label));
  if (skill.kind !== 'buff') {
    const multLabel = skill.kind === 'heal' ? `回復 ${skill.mult}%` : `倍率 ${skill.mult}%`;
    wrap.appendChild(el('span', 'badge-mult num', multLabel));
  }
  if (typeof skill.sp === 'number' && skill.sp > 0) {
    const spEl = el('span', 'num', `SP ${skill.sp}`);
    spEl.classList.add('badge-tag', 'tag-mag');
    wrap.appendChild(spEl);
  }
  return wrap;
}

/* A support skill's strength is its buff, so spell the current figures out */
function buffFigures(skill) {
  const names = { atk: 'ATK', int: 'INT', def: 'DEF', res: 'RES', spd: 'SPD', crt: 'CRT' };
  return [skill.buff, skill.buff2].filter(Boolean).map((b) => `${names[b.stat]}+${b.pct}%`).join('・');
}

function createStatCell(label, valText, stateCls = '') {
  const cell = el('div', 'stat-cell');
  cell.appendChild(el('span', 'stat-k', label));
  cell.appendChild(el('span', `stat-v num ${stateCls}`.trim(), valText));
  return cell;
}

function formatEquipStatsMap(stats) {
  const keys = [
    ['hp', 'HP'], ['sp', 'SP'], ['spd', 'SPD'],
    ['atk', 'ATK'], ['def', 'DEF'], ['crt', 'CRT'],
    ['int', 'INT'], ['res', 'RES'], ['crtd', 'CRT.D']
  ];
  return keys.map(([k, label]) => {
    const v = (stats && stats[k]) ? stats[k] : 0;
    const suffix = (k === 'crt' || k === 'crtd') ? '%' : '';
    return {
      label,
      text: v > 0 ? `+${v}${suffix}` : `+0${suffix}`,
      cls: v > 0 ? 'is-up' : 'is-zero'
    };
  });
}

const BUFF_MARKS = Object.freeze({ atk: '攻', int: '魔', def: '防', res: '抗', spd: '速', crt: '会' });

/* At most two short marks fit between the HP and SP figures: ailments first, then buffs in force */
function conditionText(unit) {
  const marks = Object.keys(unit.ailments).filter((k) => unit.ailments[k] > 0).map((k) => AILMENTS[k].label);
  if (unit.tauntTurns > 0) marks.push('挑発');
  for (const b of unit.buffs) {
    if (BUFF_MARKS[b.stat]) marks.push(`${BUFF_MARKS[b.stat]}${b.pct > 0 ? '↑' : '↓'}`);
  }
  return marks.slice(0, 2).join(' ');
}

const RESULT_LABEL = Object.freeze({ clear: '踏破完了', withdraw: '引き上げ', defeat: '全滅' });

// How long the claim result stays on screen after a squad is sent straight back out
const REPORT_VISIBLE_SEC = 20;

export function createUpperView(container, store) {
  const forecaster = createForecaster(() => {
    if (modeKey === 'dispatch' && dispatchRefs) showForecast();
  });

  // Persistent Dispatch Monitor refs for 60fps zero-reflow bar interpolation
  let modeKey = '';
  let dispatchRefs = null;
  let lastLogSeq = -1;
  let lastRunIdentity = '';
  let shownProgress = -1;
  let fittedRows = -1; // measured log height in rows; -1 asks for a fresh measurement

  // Smoothly interpolated display ratios (60fps GPU scaleX only)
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

  function mountDispatchMonitor() {
    container.replaceChildren();

    const topBar = el('div', 'top-bar');
    const topLeft = el('div', 'top-bar-left');
    const topSub = el('div', 'top-sub truncate');
    const topTitle = el('div', 'top-title truncate');
    topLeft.append(topSub, topTitle);
    const topRight = el('div', 'top-bar-right');
    const topStatus = el('div', 'top-status num');
    const topTime = el('div', 'top-time num');
    topRight.append(topStatus, topTime);
    topBar.append(topLeft, topRight);

    const progTrack = el('div', 'bar-track');
    const progFill = el('div', 'bar-fill bar-patina');
    progTrack.appendChild(progFill);

    const enemyStrip = el('div', 'enemy-strip');
    const enemyHead = el('div', 'enemy-head');
    const enemyIdent = el('div', 'enemy-ident');
    const enemyElem = el('span', 'badge-el el-none', '無');
    const enemyName = el('span', 'truncate');
    enemyIdent.append(enemyElem, enemyName);
    const enemyCount = el('span', 'enemy-count num');
    enemyHead.append(enemyIdent, enemyCount);
    const enemySubRow = el('div', 'enemy-sub-row');
    const enemySubLeft = el('span', 'truncate');
    const enemyHpText = el('span', 'enemy-hp-text num');
    enemySubRow.append(enemySubLeft, enemyHpText);
    const enemyBars = el('div', 'enemy-bars');
    const enemyBarRefs = [];
    for (let i = 0; i < 4; i += 1) {
      const track = el('div', 'bar-track');
      const fill = el('div', 'bar-fill bar-lacquer');
      track.appendChild(fill);
      enemyBars.appendChild(track);
      enemyBarRefs.push({ track, fill });
    }
    enemyStrip.append(enemyHead, enemySubRow, enemyBars);

    const lootSummaryBox = el('div', 'loot-summary-box');
    lootSummaryBox.hidden = true;
    const lootHead = el('div', 'loot-summary-head');
    const lootTitle = el('span');
    const lootGExp = el('span', 'num');
    lootHead.append(lootTitle, lootGExp);
    const lootMatsLine = el('div', 'loot-summary-line');
    const lootBooksLine = el('div', 'loot-summary-line');
    const lootExtraLine = el('div', 'loot-summary-line');
    lootExtraLine.hidden = true;
    lootSummaryBox.append(lootHead, lootMatsLine, lootBooksLine, lootExtraLine);

    const partyGrid = el('div', 'party-grid-4');
    const unitRefs = [];
    for (let i = 0; i < 4; i += 1) {
      const card = el('div', 'unit-card');
      const head = el('div', 'unit-head');
      const nameWrap = el('div', 'unit-name-wrap');
      const nameEl = el('span', 'truncate');
      nameWrap.appendChild(nameEl);
      const badgeEl = el('span', 'badge-el el-none', '無');
      head.append(nameWrap, badgeEl);

      const bars = el('div', 'unit-bars');
      const hpTrack = el('div', 'bar-track bar-thin');
      const hpFill = el('div', 'bar-fill bar-patina');
      hpTrack.appendChild(hpFill);
      const spTrack = el('div', 'bar-track bar-thin');
      const spFill = el('div', 'bar-fill bar-blue');
      spTrack.appendChild(spFill);
      bars.append(hpTrack, spTrack);

      const nums = el('div', 'unit-nums num');
      const hpTxt = el('span');
      const ailTxt = el('span', 'unit-ails');
      const spTxt = el('span');
      nums.append(hpTxt, ailTxt, spTxt);

      card.append(head, bars, nums);
      partyGrid.appendChild(card);
      unitRefs.push({ card, nameEl, badgeEl, hpFill, spFill, hpTxt, spTxt, ailTxt });
    }

    const logBox = el('div', 'log-box');

    container.append(topBar, progTrack, enemyStrip, partyGrid, lootSummaryBox, logBox);

    dispatchRefs = {
      topSub, topTitle, topStatus, topTime,
      progFill,
      enemyElem, enemyName, enemyCount, enemySubLeft, enemyHpText, enemyBarRefs,
      lootSummaryBox, lootTitle, lootGExp, lootMatsLine, lootBooksLine, lootExtraLine,
      unitRefs,
      logBox
    };
    lastLogSeq = -1;
    lastRunIdentity = '';
  }

  /* Label + text rows in the log box. The last row may wrap into whatever height is left. */
  function renderInfoRows(logBox, rows, wrapLast) {
    logBox.replaceChildren();
    const maxRows = calcVisibleLogRows(logBox);
    rows.slice(0, maxRows).forEach((item, i, shown) => {
      const row = el('div', `log-row tone-${item.tone || 'info'}`);
      const msg = el('span', 'log-msg', item.text);
      row.append(el('span', 'log-time num', item.label), msg);
      if (wrapLast && i === shown.length - 1 && shown.length === rows.length) {
        row.classList.add('is-wrap');
        msg.style.webkitLineClamp = String(maxRows - i);
      }
      logBox.appendChild(row);
    });
  }

  function setLootBoxVisible(visible) {
    if (dispatchRefs.lootSummaryBox.hidden === !visible) return;
    dispatchRefs.lootSummaryBox.hidden = !visible;
    fittedRows = -1;
    lastLogSeq = -1; // the log box changed height, so refit its rows
  }

  /* One bar per enemy, sharing the width of the strip */
  function setEnemyBars(ratios) {
    dispatchRefs.enemyBarRefs.forEach(({ track }, i) => {
      track.hidden = i >= ratios.length;
      anim.targetEnemyHp[i] = i < ratios.length ? ratios[i] : 0;
    });
  }

  function showForecast() {
    const state = store.getState();
    const ui = store.getUi();
    if (state.runs[ui.squadIdx]) return;
    const status = dispatchRefs.topStatus;
    if (!state.squads[ui.squadIdx].some(Boolean)) {
      status.className = 'top-status num';
      status.textContent = 'メンバー未配置';
      return;
    }
    const f = forecastLabel(forecaster.get(ui.squadIdx, ui.dungeonId, state));
    status.className = `top-status num${f.cls}`;
    status.textContent = f.text;
  }

  /* The clock runs between combat steps too, so it never appears stuck */
  function tickClock() {
    if (modeKey !== 'dispatch' || !dispatchRefs) return;
    const run = store.getState().runs[store.getUi().squadIdx];
    if (!run || run.status !== 'running') return;
    const text = runClockText(run);
    if (dispatchRefs.topTime.textContent !== text) dispatchRefs.topTime.textContent = text;
  }

  function runClockText(run) {
    const rem = run.targetDurationSec - run.elapsedSec;
    return rem >= 0 && !run.isBossFight ? `目安残 ${formatTimeSec(rem)}` : `経過 ${formatTimeSec(run.elapsedSec)}`;
  }

  /* Whole rows only: with no room for even one, the box is hidden rather than showing half a line */
  function calcVisibleLogRows(logBox) {
    if (fittedRows >= 0) return fittedRows;
    logBox.hidden = false;
    const rowGap = 3;
    const padding = 10;
    const rowH = (document.body.classList.contains('font-large') ? 20 : 18) + rowGap;
    const rows = Math.max(0, Math.floor((logBox.clientHeight - padding + rowGap) / rowH));
    logBox.hidden = rows === 0;
    fittedRows = rows;
    return rows;
  }

  window.addEventListener(
    'resize',
    () => {
      if (modeKey === 'dispatch' && dispatchRefs) {
        lastLogSeq = -1;
        lastRunIdentity = '';
        fittedRows = -1;
        syncDispatchMonitor(true);
      }
    },
    { passive: true }
  );

  function syncDispatchMonitor(snapBars = false) {
    if (!dispatchRefs) mountDispatchMonitor();
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const run = state.runs[sqIdx];
    const r = dispatchRefs;

    const report = ui.claimReports[sqIdx];
    const runId = run ? `${sqIdx}:${run.startedAt}:${run.status}` : `idle:${sqIdx}:${ui.dungeonId}:${report ? 'report' : ''}`;
    const switched = runId !== lastRunIdentity;
    if (switched) {
      fittedRows = -1;
      lastRunIdentity = runId;
      snapBars = true;
      lastLogSeq = -1;
    }

    if (run) {
      const dungeon = DUNGEON_BY_ID.get(run.dungeonId);
      r.topSub.textContent = `第${sqIdx + 1}部隊 / ${dungeon ? dungeon.area : ''}`;
      r.topTitle.textContent = dungeon ? dungeon.name : '';

      const isReady = run.status === 'ready';
      const isBoss = run.inBattle && run.isBossFight;
      r.topStatus.className = `top-status num${isReady ? ' is-ready' : (isBoss ? ' is-boss' : '')}`;
      if (isReady) {
        r.topStatus.textContent = RESULT_LABEL[run.result] || '帰還';
        r.topTime.textContent = `所要 ${formatTimeSec(run.elapsedSec)}`;
      } else if (isBoss) {
        r.topStatus.textContent = 'BOSS交戦中';
        r.topTime.textContent = runClockText(run);
      } else {
        r.topStatus.textContent = `探索 ${run.progress}%`;
        r.topTime.textContent = runClockText(run);
      }

      // Smooth continuous progress between discrete steps
      const liveProg = isReady
        ? (run.result === 'clear' ? 1 : run.progress / 100)
        : Math.min(0.98, Math.max(run.progress / 100, (run.elapsedSec / run.targetDurationSec) * 0.94));
      anim.targetProgress = liveProg;

      // Enemy strip + Return Loot Summary
      if (!isReady) {
        const showReport = Boolean(report) && run.elapsedSec < REPORT_VISIBLE_SEC;
        setLootBoxVisible(showReport);
        if (showReport) {
          const news = report.rows.filter((x) => x.label !== 'Lv').map((x) => `${x.label}：${x.text}`);
          r.lootTitle.textContent = '受取結果';
          r.lootGExp.textContent = report.summary;
          r.lootMatsLine.textContent = `レベル：${report.rows.find((x) => x.label === 'Lv').text}`;
          r.lootBooksLine.textContent = news[0] || '';
          r.lootBooksLine.hidden = news.length < 1;
          r.lootExtraLine.textContent = news.slice(1).join(' / ');
          r.lootExtraLine.hidden = news.length < 2;
        }
      }

      if (run.inBattle && run.enemies.length > 0) {
        const living = run.enemies.filter((e) => e.hp > 0);
        const lead = living[0] || run.enemies[0];
        const elInfo = ELEMENTS[lead.element] || ELEMENTS.none;
        r.enemyElem.className = `badge-el ${elInfo.cls}`;
        r.enemyElem.textContent = elInfo.label;
        r.enemyName.textContent = lead.isBoss ? `BOSS ${lead.name}` : lead.name;
        r.enemyCount.textContent = living.length > 1 ? `他${living.length - 1}体` : (lead.isBoss ? '単独ボス' : (lead.isElite ? '強個体' : ''));
        const sumHp = run.enemies.reduce((acc, e) => acc + e.hp, 0);
        const sumMax = run.enemies.reduce((acc, e) => acc + e.maxHp, 0);
        r.enemySubLeft.textContent = run.isBossFight ? `最奥決戦 ${Math.max(1, run.roundNumber)}巡目` : `交戦中 ${Math.max(1, run.roundNumber)}巡目`;
        r.enemyHpText.textContent = `HP ${sumHp.toLocaleString()} / ${sumMax.toLocaleString()}`;
        setEnemyBars(run.enemies.map((e) => (e.maxHp > 0 ? e.hp / e.maxHp : 0)));
      } else if (isReady) {
        r.enemyElem.className = 'badge-el el-none';
        r.enemyElem.textContent = '済';
        r.enemyName.textContent = run.result === 'clear' ? `討伐済：${dungeon ? dungeon.boss.name : ''}` : 'ここまでの獲得分を持ち帰りました';
        r.enemyCount.textContent = run.result === 'clear' ? '踏破' : '帰還';
        const isFirstClear = run.result === 'clear' && dungeon && !(state.clearedDungeons[run.dungeonId] > 0);
        r.enemySubLeft.textContent = isFirstClear ? `初回踏破ボーナス +${dungeon.firstClearGold.toLocaleString()}G` : '下エリアのボタンから受取できます';
        r.enemyHpText.textContent = `撃破 ${Object.values(run.kills).reduce((a, b) => a + b, 0)}体`;
        setEnemyBars([0]);

        // Populate Return Loot Summary box
        setLootBoxVisible(true);
        r.lootBooksLine.hidden = false;
        r.lootTitle.textContent = '持ち帰った戦利品';
        r.lootGExp.textContent = `+${run.loot.gold.toLocaleString()}G / EXP+${run.loot.exp.toLocaleString()}`;
        const matEntries = Object.entries(run.loot.materials).map(([id, q]) => `${MATERIAL_BY_ID.get(id)?.name || id}×${q}`);
        r.lootMatsLine.textContent = `素材：${matEntries.length > 0 ? matEntries.join('・') : 'なし'}`;
        // A dungeon drops two kinds of books at most, so each kind gets a line of its own.
        const bookCounts = new Map();
        for (const b of run.loot.books) bookCounts.set(b.archetypeId, (bookCounts.get(b.archetypeId) || 0) + 1);
        const bookLines = [...bookCounts].map(([id, n]) => `書：${BOOK_ARCHETYPE_BY_ID.get(id)?.name || 'スキル書'}×${n}`);
        r.lootBooksLine.textContent = bookLines[0] || '書：なし';
        r.lootExtraLine.hidden = bookLines.length < 2;
        r.lootExtraLine.textContent = bookLines[1] || '';
      } else {
        r.enemyElem.className = 'badge-el el-none';
        r.enemyElem.textContent = '道';
        r.enemyName.textContent = '探索中';
        r.enemyCount.textContent = '';
        const matTotal = Object.values(run.loot.materials).reduce((a, b) => a + b, 0);
        r.enemySubLeft.textContent = '次の部屋へ移動しています';
        r.enemyHpText.textContent = `${run.loot.gold.toLocaleString()}G・素材${matTotal}・書${run.loot.books.length}`;
        setEnemyBars([0]);
      }

      // 4 party slots
      for (let i = 0; i < 4; i += 1) {
        const u = run.party.find((p) => p.slotIndex === i);
        const ref = r.unitRefs[i];
        if (!u) {
          ref.card.className = 'unit-card is-empty';
          ref.nameEl.textContent = `${i + 1}. 空き枠`;
          ref.badgeEl.className = 'badge-el el-none';
          ref.badgeEl.textContent = '-';
          ref.hpTxt.textContent = 'HP --';
          ref.spTxt.textContent = 'SP --';
          ref.ailTxt.textContent = '';
          anim.targetUnitHp[i] = 0;
          anim.targetUnitSp[i] = 0;
        } else {
          ref.card.className = `unit-card${u.hp <= 0 ? ' is-ko' : ''}`;
          ref.nameEl.textContent = u.name;
          const ei = ELEMENTS[u.element] || ELEMENTS.none;
          ref.badgeEl.className = `badge-el ${ei.cls}`;
          ref.badgeEl.textContent = ei.label;
          ref.hpTxt.textContent = `HP ${u.hp}`;
          ref.spTxt.textContent = `SP ${u.sp}`;
          ref.ailTxt.textContent = isReady ? '' : conditionText(u);
          anim.targetUnitHp[i] = u.maxHp > 0 ? u.hp / u.maxHp : 0;
          anim.targetUnitSp[i] = u.maxSp > 0 ? u.sp / u.maxSp : 0;
        }
      }

      // Logs — only update DOM when logSeq advances or view switched; strictly fit measured height
      if (run.logSeq !== lastLogSeq || switched) {
        lastLogSeq = run.logSeq;
        r.logBox.replaceChildren();
        const maxRows = calcVisibleLogRows(r.logBox);
        const visibleLogs = run.logs.slice(0, maxRows);
        for (const item of visibleLogs) {
          const row = el('div', `log-row tone-${item.tone || 'info'}`);
          row.appendChild(el('span', 'log-time num', item.t));
          row.appendChild(el('span', 'log-msg', item.text));
          r.logBox.appendChild(row);
        }
      }
    } else {
      // Idle squad preview of selected dungeon
      setLootBoxVisible(false);
      const dungeon = DUNGEON_BY_ID.get(ui.dungeonId) || DUNGEON_BY_ID.get('d01');
      const members = state.squads[sqIdx];
      r.topSub.textContent = `第${sqIdx + 1}部隊 待機中 / ${dungeon.area}`;
      r.topTitle.textContent = dungeon.name;
      showForecast();
      r.topTime.textContent = `目安 ${formatTimeSec(dungeon.durationSec)}`;
      anim.targetProgress = 0;

      const bossEl = ELEMENTS[dungeon.boss.element] || ELEMENTS.none;
      r.enemyElem.className = `badge-el ${bossEl.cls}`;
      r.enemyElem.textContent = bossEl.label;
      r.enemyName.textContent = `BOSS ${dungeon.boss.name}`;
      r.enemyCount.textContent = `推奨Lv.${dungeon.recLv}`;
      const isUncleared = !(state.clearedDungeons[dungeon.id] > 0);
      r.enemySubLeft.textContent = isUncleared ? `初回踏破 +${dungeon.firstClearGold.toLocaleString()}G` : `踏破 ${state.clearedDungeons[dungeon.id]}回`;
      r.enemyHpText.textContent = `弱点 ${dungeon.weaknessHint}`;
      setEnemyBars([1]);

      for (let i = 0; i < 4; i += 1) {
        const advId = members[i];
        const ref = r.unitRefs[i];
        if (!advId || !state.adventurers[advId]) {
          ref.card.className = 'unit-card is-empty';
          ref.nameEl.textContent = `${i + 1}. 空き枠`;
          ref.badgeEl.className = 'badge-el el-none';
          ref.badgeEl.textContent = '-';
          ref.hpTxt.textContent = 'HP --';
          ref.spTxt.textContent = 'SP --';
          ref.ailTxt.textContent = '';
          anim.targetUnitHp[i] = 0;
          anim.targetUnitSp[i] = 0;
        } else {
          const calc = computeAdventurerStats(state.adventurers[advId], state);
          ref.card.className = 'unit-card';
          ref.nameEl.textContent = calc.def.name;
          const ei = ELEMENTS[calc.def.element] || ELEMENTS.none;
          ref.badgeEl.className = `badge-el ${ei.cls}`;
          ref.badgeEl.textContent = ei.label;
          ref.hpTxt.textContent = `HP ${calc.stats.hp}`;
          ref.spTxt.textContent = `SP ${calc.stats.sp}`;
          ref.ailTxt.textContent = `Lv.${state.adventurers[advId].level}`;
          anim.targetUnitHp[i] = 1;
          anim.targetUnitSp[i] = 1;
        }
      }

      if (switched) {
        if (report) {
          renderInfoRows(r.logBox, [...report.rows, { label: '受取', tone: 'loot', text: report.summary }], false);
        } else {
          const matNames = dungeon.mats.map((id) => MATERIAL_BY_ID.get(id)?.name || '').filter(Boolean).join('・');
          const bookNames = dungeon.books.map((id) => BOOK_ARCHETYPE_BY_ID.get(id)?.name || '').filter(Boolean).join('/');
          const trait = dungeon.bonus ? [{ label: '特色', tone: 'heal', text: dungeon.bonus.label }] : [];
          renderInfoRows(r.logBox, [
            ...trait,
            { label: '素材', tone: 'loot', text: matNames },
            { label: '書', tone: 'crit', text: bookNames },
            { label: '場所', tone: 'info', text: dungeon.desc }
          ], true);
        }
      }
    }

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

  function applyBarTransforms() {
    if (!dispatchRefs) return;
    setBarScale(dispatchRefs.progFill, anim.progress);
    for (let i = 0; i < 4; i += 1) {
      setBarScale(dispatchRefs.enemyBarRefs[i].fill, anim.enemyHp[i]);
      setBarScale(dispatchRefs.unitRefs[i].hpFill, anim.unitHp[i]);
      setBarScale(dispatchRefs.unitRefs[i].spFill, anim.unitSp[i]);
    }
  }

  /* 60fps compositor animation tick: returns true while still interpolating */
  function animateFrame(dtMs) {
    if (modeKey !== 'dispatch' || !dispatchRefs) return false;
    const state = store.getState();
    const reduce = state.settings.reduceMotion;
    const alpha = reduce ? 1 : Math.min(1, dtMs / 110);
    let moving = false;

    const step = (cur, tgt) => {
      const diff = tgt - cur;
      if (Math.abs(diff) < 0.0015) return tgt;
      moving = true;
      return cur + diff * alpha;
    };

    // Also smoothly advance live progress bar ratio while running
    const run = state.runs[store.getUi().squadIdx];
    if (run && run.status === 'running') {
      const liveRatio = Math.min(0.98, Math.max(run.progress / 100, (run.elapsedSec / run.targetDurationSec) * 0.94));
      anim.targetProgress = liveRatio;
    }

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

  /* ==================== PARTY PREVIEW ==================== */
  function renderPartyUpper() {
    container.replaceChildren();
    const state = store.getState();
    const ui = store.getUi();
    const sqIdx = ui.squadIdx;
    const members = state.squads[sqIdx];
    const run = state.runs[sqIdx];
    const isReady = Boolean(run && run.status === 'ready');
    const isRunning = Boolean(run && run.status === 'running');

    let totalPower = 0;
    const calcs = members.map((id) => {
      if (!id || !state.adventurers[id]) return null;
      const c = computeAdventurerStats(state.adventurers[id], state);
      if (c) totalPower += c.power;
      return c;
    });

    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub truncate', '隊列（1枠ほど狙われやすい）'),
      el('div', 'top-title', `第${sqIdx + 1}部隊（${members.filter(Boolean).length} / 4名）`)
    );
    const right = el('div', 'top-bar-right');
    const statusTxt = isReady ? '受取待ち' : (isRunning ? '派遣中' : `戦力 ${totalPower.toLocaleString()}`);
    right.append(
      el('div', `top-status num${isReady || isRunning ? ' is-boss' : ''}`, statusTxt),
      el('div', 'top-time', isReady || isRunning ? '編成は帰還・受取後' : '1〜4名で派遣可')
    );
    topBar.append(left, right);

    const grid = el('div', 'party-grid-4');
    for (let i = 0; i < 4; i += 1) {
      const c = calcs[i];
      const advId = members[i];
      const card = el('div', `unit-card${!c ? ' is-empty' : ''}`);
      const head = el('div', 'unit-head');
      const nw = el('div', 'unit-name-wrap');
      nw.appendChild(el('span', 'truncate', c ? `${i + 1}. ${c.def.name}` : `${i + 1}. 空き枠`));
      head.append(nw, createElementBadge(c ? c.def.element : 'none'));

      const sub = el('div', 'unit-nums num');
      if (c) {
        const adv = state.adventurers[advId];
        const eqMark = `武${adv.equip.weapon ? '●' : '○'} 防${adv.equip.armor ? '●' : '○'} 装${adv.equip.accessory ? '●' : '○'}`;
        sub.append(el('span', '', `Lv.${adv.level} 覚${adv.awaken}`), el('span', '', eqMark));
        card.append(head, sub);
      } else {
        sub.append(el('span', '', FORMATION_LABELS[i]));
        card.append(head, sub);
      }
      grid.appendChild(card);
    }

    const activeSlotAdvId = members[ui.partySlotIdx];
    const panel = el('div', 'upper-panel');
    if (activeSlotAdvId && state.adventurers[activeSlotAdvId]) {
      const adv = state.adventurers[activeSlotAdvId];
      const c = computeAdventurerStats(adv, state);
      const head = el('div', 'info-block-head');
      head.append(
        el('span', 'truncate', `${c.def.name}（${FORMATION_LABELS[ui.partySlotIdx]}）`),
        el('span', 'num', `戦力 ${c.power.toLocaleString()}`)
      );
      const sg = el('div', 'stat-grid-3');
      sg.append(
        createStatCell('HP', c.stats.hp),
        createStatCell('SP', c.stats.sp),
        createStatCell('SPD', c.stats.spd),
        createStatCell('ATK', c.stats.atk),
        createStatCell('DEF', c.stats.def),
        createStatCell('CRT', `${c.stats.crt}%`),
        createStatCell('INT', c.stats.int),
        createStatCell('RES', c.stats.res),
        createStatCell('CRT.D', `${c.stats.crtd}%`)
      );
      const accName = adv.equip.accessory ? EQUIPMENT_BY_ID.get(adv.equip.accessory)?.name : 'なし';
      const wName = adv.equip.weapon ? EQUIPMENT_BY_ID.get(adv.equip.weapon)?.name : 'なし';
      const aName = adv.equip.armor ? EQUIPMENT_BY_ID.get(adv.equip.armor)?.name : 'なし';
      panel.append(head, sg, el('div', 'info-desc truncate', `武：${wName} / 防：${aName} / 装：${accName}`));
    } else {
      panel.append(
        el('div', 'info-block-head', `${ui.partySlotIdx + 1}枠は未配置です`),
        el('div', 'flavor-note', '下エリアからメンバー配置・装備変更・おまかせ装備を操作できます。前衛（1枠）ほど敵の単体攻撃を引き受けます。')
      );
    }

    container.append(topBar, grid, panel);
  }

  /* ==================== ROSTER / SKILL BOOK PREVIEW ==================== */
  function renderBookInspectUpper(book, advLevel = LEVEL_CAP) {
    container.replaceChildren();
    const arch = BOOK_ARCHETYPE_BY_ID.get(book.archetypeId);
    const finalSkill = arch ? ACTIVE_BY_ID.get(arch.finalSkillId) : null;
    const holderId = store.getBookHolder(book.uid);
    const holderName = holderId ? (ADVENTURER_BY_ID.get(holderId)?.name || '') : 'なし';

    const nodes = getBookSlotsResolved(book, advLevel);
    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub truncate', `スキル書 / 装着：${holderName}${book.locked ? '（保護中）' : ''}`),
      el('div', 'top-title truncate', arch ? arch.name : 'スキル書')
    );
    const right = el('div', 'top-bar-right');
    right.append(
      el('div', 'top-status num', `${nodes.filter((n) => n.unlocked).length} / 10 習得`),
      el('div', 'top-time num', `売却 ${(arch ? arch.sellGold : 400).toLocaleString()}G`)
    );
    topBar.append(left, right);

    const panel = el('div', 'upper-panel');
    const grid = el('div', 'book-nodes-grid');
    for (const n of nodes) {
      const item = el('div', `book-node${!n.unlocked ? ' is-locked' : ''}${n.isFinal ? ' is-final' : ''}`);
      item.appendChild(el('span', 'book-lv num', String(n.reqLv)));
      if (n.type === 'passive') {
        item.append(el('span', 'badge-el el-passive', '常'), el('span', 'truncate', passiveShort(n.data)));
      } else {
        item.append(createElementBadge(n.data.element), el('span', 'truncate', activeShort(n.data)));
      }
      grid.appendChild(item);
    }
    panel.appendChild(grid);

    if (finalSkill) {
      const fin = el('div', 'info-block');
      const fh = el('div', 'info-block-stack');
      fh.append(el('div', 'skill-name-line', `Lv.100固定大技：${finalSkill.name}`), createSkillBadges(finalSkill));
      fin.append(fh, el('div', 'info-desc', finalSkill.desc));
      panel.appendChild(fin);
    }

    container.append(topBar, panel);
  }

  function renderRosterUpper() {
    const state = store.getState();
    const ui = store.getUi();

    // Show 10-slot skill book detail when selected in 所持書 OR 書・技 (loadout / pickBook)
    if ((ui.rosterSub === 'books' || ui.rosterSub === 'loadout' || ui.rosterDetailMode === 'pickBook') && ui.selectedBookUid) {
      const book = state.books.find((b) => b.uid === ui.selectedBookUid);
      if (book) {
        const adv = state.adventurers[ui.rosterAdvId];
        renderBookInspectUpper(book, adv ? adv.level : LEVEL_CAP);
        return;
      }
    }

    container.replaceChildren();
    const advId = ui.rosterAdvId || 'berta';
    const def = ADVENTURER_BY_ID.get(advId);
    if (!def) return;
    const owned = state.adventurers[advId];
    const previewState = owned || {
      id: def.id, level: 1, exp: 0, awaken: 0, skillLv: 1,
      equip: { weapon: null, armor: null, accessory: null },
      bookUids: [null, null, null], disabledSkills: {}
    };
    const calc = computeAdventurerStats(previewState, state);

    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub truncate', `${def.title}${owned ? ` / 覚醒 ${owned.awaken}/5` : ' / 未雇用'}`),
      el('div', 'top-title truncate', def.name)
    );
    const right = el('div', 'top-bar-right');
    const badgeWrap = el('div', 'badge-row');
    badgeWrap.append(
      createElementBadge(def.element),
      el('span', 'top-status num', owned ? `Lv.${owned.level}` : `${def.hireCost.toLocaleString()}G`)
    );
    const expNeed = owned ? expForNextLevel(owned.level) : 0;
    const expStr = owned
      ? (owned.level >= LEVEL_CAP ? 'MAX' : `EXP ${owned.exp}/${expNeed}`)
      : (store.isAdventurerUnlocked(def.id) ? '雇用可能' : '未解放');
    right.append(badgeWrap, el('div', 'top-time num', expStr));
    topBar.append(left, right);

    const panel = el('div', 'upper-panel');
    const sg = el('div', 'stat-grid-3');
    sg.append(
      createStatCell('HP', calc.stats.hp),
      createStatCell('SP', calc.stats.sp),
      createStatCell('SPD', calc.stats.spd),
      createStatCell('ATK', calc.stats.atk),
      createStatCell('DEF', calc.stats.def),
      createStatCell('CRT', `${calc.stats.crt}%`),
      createStatCell('INT', calc.stats.int),
      createStatCell('RES', calc.stats.res),
      createStatCell('CRT.D', `${calc.stats.crtd}%`)
    );

    const uqSkill = calc.activeSkills[0].data;
    const skBlock = el('div', 'info-block');
    const skStack = el('div', 'info-block-stack');
    skStack.append(el('div', 'skill-name-line', `固有技Lv.${previewState.skillLv}：${uqSkill.name}`), createSkillBadges(uqSkill));
    skBlock.append(skStack, el('div', 'info-desc', uqSkill.kind === 'buff' ? `${buffFigures(uqSkill)}。${uqSkill.desc}` : uqSkill.desc));

    const pasBlock = el('div', 'info-block');
    const pasHead = el('div', 'info-block-head');
    pasHead.append(el('span', 'truncate', `固有パッシブ：${def.uniquePassive.name}`), el('span', 'badge-tag tag-buff', '常時'));
    pasBlock.append(pasHead, el('div', 'info-desc', def.uniquePassive.desc));

    const flavor = el('div', 'flavor-note', def.flavor);
    panel.append(sg, skBlock, pasBlock, flavor);
    container.append(topBar, panel);
  }

  /* ==================== EQUIPMENT PREVIEW ==================== */
  function renderEquipUpper() {
    container.replaceChildren();
    const state = store.getState();
    const ui = store.getUi();

    if (ui.equipSlotFilter === 'mats') {
      const mat = MATERIAL_BY_ID.get(ui.selectedEquipId) || MATERIAL_BY_ID.get('m01_a');
      const dng = mat ? DUNGEON_BY_ID.get(mat.dungeonId) : null;
      const topBar = el('div', 'top-bar');
      const left = el('div', 'top-bar-left');
      left.append(
        el('div', 'top-sub', '素材詳細'),
        el('div', 'top-title truncate', mat.name)
      );
      const right = el('div', 'top-bar-right');
      right.append(
        el('div', 'top-status num', `所持 ${state.materials[mat.id] || 0}`),
        el('div', 'top-time num', `Tier ${mat.tier}`)
      );
      topBar.append(left, right);

      const panel = el('div', 'upper-panel');
      const info = el('div', 'info-block');
      info.append(
        el('div', 'info-block-head', `主な入手先：${dng ? dng.name : '不明'}`),
        el('div', 'info-desc', '探索・戦闘・鍵のかかった箱・ボス討伐で手に入ります。')
      );
      panel.appendChild(info);
      const plan = store.getRefinePlan(mat.id);
      if (plan.target) {
        const refine = el('div', 'info-block');
        const line = plan.cost
          ? `${REFINE_INPUT}個と${plan.cost.toLocaleString()}Gで「${plan.target.name}」1個になります。`
          : `${DUNGEON_BY_ID.get(plan.target.dungeonId).name}が解放されると精錬できます。`;
        refine.append(el('div', 'info-block-head', '精錬'), el('div', 'info-desc', line));
        panel.appendChild(refine);
      }
      const uses = EQUIPMENT.filter((e) => e.mats[mat.id]);
      const useBlock = el('div', 'info-block');
      useBlock.append(
        el('div', 'info-block-head', `使い道（${uses.length}種）`),
        ...uses.map((e) => el('div', 'info-desc truncate', `${e.name} ×${e.mats[mat.id]}（所持${state.equipmentOwned[e.id] || 0}）`))
      );
      panel.append(useBlock, el('div', 'flavor-note', mat.desc));
      container.append(topBar, panel);
      return;
    }

    const eq = EQUIPMENT_BY_ID.get(ui.selectedEquipId) || EQUIPMENT_BY_ID.get('w01_crowbar');
    const owned = state.equipmentOwned[eq.id] || 0;
    const free = store.getEquipFreeCount(eq.id);
    const slotLabel = eq.slot === 'weapon' ? '武器' : (eq.slot === 'armor' ? '防具' : '装飾');

    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub', `装備製造詳細 / ${slotLabel}・Tier ${eq.tier}`),
      el('div', 'top-title truncate', eq.name)
    );
    const right = el('div', 'top-bar-right');
    const rw = el('div', 'badge-row');
    rw.append(createElementBadge(eq.element), el('span', 'top-status num', `${eq.cost.toLocaleString()}G`));
    right.append(rw, el('div', 'top-time num', `所持 ${owned}（空き ${free}）`));
    topBar.append(left, right);

    const panel = el('div', 'upper-panel');
    const sg = el('div', 'stat-grid-3');
    for (const item of formatEquipStatsMap(eq.stats)) {
      sg.appendChild(createStatCell(item.label, item.text, item.cls));
    }
    panel.appendChild(sg);

    if (eq.passive) {
      const pb = el('div', 'info-block');
      const ph = el('div', 'info-block-head');
      ph.append(el('span', 'truncate', `${slotLabel}固有パッシブ：${eq.passive.name}`), el('span', 'badge-tag tag-buff', '固有'));
      pb.append(ph, el('div', 'info-desc', eq.passive.desc));
      panel.appendChild(pb);
    }

    const matBlock = el('div', 'info-block');
    const matLine = el('div', 'info-desc num');
    Object.entries(eq.mats).forEach(([mId, need], i) => {
      const m = MATERIAL_BY_ID.get(mId);
      const have = state.materials[mId] || 0;
      if (i > 0) matLine.append(' ・ ');
      matLine.appendChild(el('span', have < need ? 'is-short' : '', `${m ? m.name : mId} ${have}/${need}`));
    });
    matBlock.append(el('div', 'info-block-head', '必要素材（所持/必要）'), matLine);
    panel.appendChild(matBlock);
    panel.appendChild(el('div', 'flavor-note', eq.flavor));
    container.append(topBar, panel);
  }

  function renderGoalUpper(goal, state) {
    const done = Boolean(state.goals[goal.id]);
    const now = goalProgress(goal, state);
    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub num', `目標 / 達成 ${GOALS.filter((g) => state.goals[g.id]).length}/${GOALS.length}`),
      el('div', 'top-title truncate', goal.name)
    );
    const right = el('div', 'top-bar-right');
    right.append(
      el('div', 'top-status num', done ? '達成済' : `${now.toLocaleString()} / ${goal.need.toLocaleString()}`),
      el('div', 'top-time num', `報酬 ${goal.gold.toLocaleString()}G`)
    );
    topBar.append(left, right);

    const track = el('div', 'bar-track');
    const fill = el('div', 'bar-fill bar-patina');
    track.appendChild(fill);
    setBarScale(fill, done ? 1 : now / goal.need);

    const panel = el('div', 'upper-panel');
    const blk = el('div', 'info-block');
    blk.append(el('div', 'info-block-head', '内容'), el('div', 'info-desc', goal.text));
    panel.append(blk, el('div', 'flavor-note', '達成した目標の報酬は、次に部隊の戦利品を受け取るときに一緒に入ります。期限はありません。'));
    container.append(topBar, track, panel);
  }

  /* ==================== ARCHIVE PREVIEW ==================== */
  function renderArchiveUpper() {
    container.replaceChildren();
    const state = store.getState();
    const ui = store.getUi();

    if (ui.archiveSub === 'goals') {
      renderGoalUpper(GOAL_BY_ID.get(ui.selectedArchiveId) || GOALS[0], state);
      return;
    }

    if (ui.archiveSub === 'stats') {
      const topBar = el('div', 'top-bar');
      const left = el('div', 'top-bar-left');
      left.append(el('div', 'top-sub', 'これまでの記録'), el('div', 'top-title', '派遣・踏破統計'));
      topBar.append(left, el('div', 'top-status num', `${Object.keys(state.clearedDungeons).length} / ${DUNGEONS.length}か所`));

      const panel = el('div', 'upper-panel');
      const sg = el('div', 'stat-grid-3');
      const totalKills = Object.values(state.kills).reduce((a, b) => a + b, 0);
      const seenEnemies = Object.keys(state.kills).length;
      const craftedKinds = Object.keys(state.equipmentOwned).length;
      sg.append(
        createStatCell('総派遣', state.stats.totalDispatches),
        createStatCell('総踏破', state.stats.totalClears),
        createStatCell('所持G', shortNumber(state.gold)),
        createStatCell('撃破数', shortNumber(totalKills)),
        createStatCell('敵図鑑', `${seenEnemies}/${ENEMY_BY_ID.size}`),
        createStatCell('装備種', `${craftedKinds}/${EQUIPMENT.length}`),
        createStatCell('製造回数', state.stats.totalCrafts),
        createStatCell('書獲得', state.stats.totalBooksObtained),
        createStatCell('雇用数', `${Object.keys(state.adventurers).length}/${ADVENTURERS.length}`)
      );
      const extra = el('div', 'stat-grid-3');
      extra.append(
        createStatCell('強個体', state.stats.eliteKills.toLocaleString()),
        createStatCell('精錬', state.stats.totalRefines.toLocaleString()),
        createStatCell('目標', `${GOALS.filter((g) => state.goals[g.id]).length}/${GOALS.length}`)
      );
      panel.append(sg, extra, el('div', 'flavor-note', '下の一覧は行き先ごとの踏破回数です。弱点はボスのものを先頭に書いています。'));
      container.append(topBar, panel);
      return;
    }

    if (ui.archiveSub === 'equips') {
      const eq = EQUIPMENT_BY_ID.get(ui.selectedArchiveId) || EQUIPMENT_BY_ID.get('w01_crowbar');
      const prev = ui.selectedEquipId;
      const prevF = ui.equipSlotFilter;
      ui.selectedEquipId = eq.id;
      ui.equipSlotFilter = eq.slot;
      renderEquipUpper();
      ui.selectedEquipId = prev;
      ui.equipSlotFilter = prevF;
      return;
    }

    if (ui.archiveSub === 'books') {
      const arch = BOOK_ARCHETYPE_BY_ID.get(ui.selectedArchiveId) || BOOK_ARCHETYPE_BY_ID.get('bk_01');
      const fin = ACTIVE_BY_ID.get(arch.finalSkillId);
      const dng = DUNGEON_BY_ID.get(arch.dungeonId);
      const topBar = el('div', 'top-bar');
      const left = el('div', 'top-bar-left');
      left.append(
        el('div', 'top-sub truncate', `大技 / ${dng ? dungeonLabel(dng) : ''}`),
        el('div', 'top-title truncate', arch.name)
      );
      topBar.append(left, el('div', 'top-status num', 'Lv.100固定技'));
      const panel = el('div', 'upper-panel');
      if (fin) {
        const blk = el('div', 'info-block');
        const st = el('div', 'info-block-stack');
        st.append(el('div', 'skill-name-line', fin.name), createSkillBadges(fin));
        blk.append(st, el('div', 'info-desc', fin.desc));
        panel.appendChild(blk);
      }
      panel.appendChild(el('div', 'flavor-note', 'Lv.10〜Lv.90の9枠（パッシブ5＋アクティブ4）はドロップのたびにランダム抽選されます。'));
      container.append(topBar, panel);
      return;
    }

    // Enemies & Bosses
    const enemy = ENEMY_BY_ID.get(ui.selectedArchiveId) || ENEMY_BY_ID.get('e01_1');
    const kills = state.kills[enemy.id] || 0;
    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(
      el('div', 'top-sub truncate', `${enemy.isBoss ? '単独BOSS' : '通常敵'} / ${enemy.dungeonName}`),
      el('div', 'top-title truncate', enemy.name)
    );
    const right = el('div', 'top-bar-right');
    const br = el('div', 'badge-row');
    br.append(createElementBadge(enemy.element), el('span', 'top-status num', `撃破 ${kills}`));
    right.append(br);
    topBar.append(left, right);

    const panel = el('div', 'upper-panel');
    const sg = el('div', 'stat-grid-3');
    sg.append(
      createStatCell('HP', enemy.stats.hp.toLocaleString()),
      createStatCell('ATK', enemy.stats.atk.toLocaleString()),
      createStatCell('DEF', enemy.stats.def.toLocaleString()),
      createStatCell('INT', enemy.stats.int.toLocaleString()),
      createStatCell('RES', enemy.stats.res.toLocaleString()),
      createStatCell('SPD', enemy.stats.spd.toLocaleString())
    );
    panel.appendChild(sg);

    const weak = Object.values(ELEMENTS).filter((e) => getElementMultiplier(e.id, enemy.element) > 1);
    const resist = Object.values(ELEMENTS).filter((e) => getElementMultiplier(e.id, enemy.element) < 1);
    const affinity = el('div', 'affinity-row');
    affinity.append(el('span', 'stat-k', '弱点'), ...(weak.length ? weak.map((e) => createElementBadge(e.id)) : [el('span', '', 'なし')]));
    affinity.append(el('span', 'stat-k', '耐性'), ...(resist.length ? resist.map((e) => createElementBadge(e.id)) : [el('span', '', 'なし')]));
    panel.appendChild(affinity);

    const skills = enemy.skills || [];
    const compact = skills.length > 2; // three skills only fit with their effects written as tags
    for (const sk of skills) {
      const blk = el('div', 'info-block');
      const st = el('div', 'info-block-stack');
      const badges = createSkillBadges(sk);
      if (compact && sk.ailment) {
        badges.appendChild(el('span', 'badge-tag tag-ail', `${AILMENTS[sk.ailment].label}${Math.round(sk.ailmentChance * 100)}%`));
      }
      st.append(el('div', 'skill-name-line', sk.name), badges);
      blk.appendChild(st);
      if (!compact && sk.ailment && AILMENTS[sk.ailment]) {
        const ail = AILMENTS[sk.ailment];
        blk.appendChild(el('div', 'info-desc', `${Math.round(sk.ailmentChance * 100)}%で${ail.label}（${ail.turns}ターン）：${ail.desc}`));
      }
      panel.appendChild(blk);
    }

    const flavor = el('div', 'flavor-note', enemy.flavor);
    panel.appendChild(flavor);
    container.append(topBar, panel);
    if (panel.scrollHeight > panel.clientHeight) flavor.hidden = true;
  }

  /* ==================== SETTINGS PREVIEW ==================== */
  function renderSettingsUpper() {
    container.replaceChildren();
    const state = store.getState();

    const topBar = el('div', 'top-bar');
    const left = el('div', 'top-bar-left');
    left.append(el('div', 'top-sub', '記録と表示の状態'), el('div', 'top-title', '設定と記録'));
    topBar.append(left, el('div', `top-status${store.hasSaveFailed() ? ' is-boss' : ''}`, store.hasSaveFailed() ? '保存できていません' : '自動保存中'));

    const panel = el('div', 'upper-panel');
    const sg = el('div', 'stat-grid-3');
    sg.append(
      createStatCell('文字サイズ', state.settings.fontLarge ? '大' : '標準'),
      createStatCell('画面の動き', state.settings.reduceMotion ? '控えめ' : '標準'),
      createStatCell('所持書', `${state.books.length}/${SKILL_BOOK_INVENTORY_CAP}`)
    );

    const blk = el('div', 'info-block');
    const hd = el('div', 'info-block-head');
    hd.append(el('span', '', '記録の状態'), el('span', `badge-tag ${store.hasSaveFailed() ? 'tag-phys' : 'tag-heal'}`, store.hasSaveFailed() ? '要確認' : '保存済'));
    blk.append(hd, el('div', 'info-desc', store.getIntegrity()));

    panel.append(
      sg,
      blk,
      el('div', 'flavor-note', '進み具合は自動で残ります。控えも1つ取ってあり、片方が壊れても続きから遊べます。')
    );
    container.append(topBar, panel);
  }

  /* ==================== PUBLIC RENDER API ==================== */
  function render(kind = 'full') {
    const tab = store.getUi().tab;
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
    dispatchRefs = null;
    if (tab === 'party') renderPartyUpper();
    else if (tab === 'roster') renderRosterUpper();
    else if (tab === 'equip') renderEquipUpper();
    else if (tab === 'archive') renderArchiveUpper();
    else renderSettingsUpper();
  }

  return { render, animateFrame, tickClock };
}
