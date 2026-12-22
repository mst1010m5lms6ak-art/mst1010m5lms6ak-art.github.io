'use strict';

import { ELEMENTS, SKILL_KINDS, SKILL_SCOPES } from '../data/constants.js';
import { el } from '../dom.js';

/* Building blocks shared by both halves of the screen */

/* An element is one coloured character, never a tile */
export function elementMark(elId) {
  const info = ELEMENTS[elId] || ELEMENTS.none;
  return el('span', `el-mark ${info.cls}`, info.label);
}

/* Facts side by side, told apart by space alone. Falsy entries are skipped. */
export function facts(className, parts) {
  const line = el('div', `facts ${className}`.trim());
  for (const part of parts) {
    if (part) line.appendChild(part instanceof Node ? part : el('span', '', part));
  }
  return line;
}

const ELEMENT_BY_LABEL = new Map(Object.values(ELEMENTS).map((e) => [e.label, e]));

/* 「弱点 炎 光」: the hint text from the dungeon data, each element in its own colour */
export function weaknessMarks(hint) {
  const wrap = el('span', '', '弱点');
  for (const label of hint.split('・')) {
    const info = ELEMENT_BY_LABEL.get(label);
    wrap.append(' ', el('span', info ? `el-mark ${info.cls}` : '', label));
  }
  return wrap;
}

/* Element, kind, reach, strength and cost of one skill */
export function skillFacts(skill, extra = null) {
  const kind = SKILL_KINDS[skill.kind] || SKILL_KINDS.phys;
  const scope = SKILL_SCOPES[skill.scope] || SKILL_SCOPES.single;
  return facts('skill-facts num', [
    elementMark(skill.element || 'none'),
    kind.label,
    scope.label,
    skill.kind === 'buff' ? null : `${skill.kind === 'heal' ? '回復' : '倍率'}${skill.mult}%`,
    skill.sp > 0 ? el('span', 'is-sp', `SP${skill.sp}`) : null,
    extra
  ]);
}

/* Name and one line about it on the left, the single most useful figure on the right */
export function screenHead(title = '', sub = '', fig = '', figNote = '', figCls = '') {
  const root = el('div', 'head');
  const main = el('div', 'head-main');
  const titleEl = el('div', 'head-title truncate', title);
  const subEl = sub instanceof Node ? sub : el('div', 'facts', sub);
  subEl.classList.add('head-sub');
  main.append(titleEl, subEl);
  const side = el('div', 'head-side');
  const figEl = el('div');
  const noteEl = el('div', 'head-sub num', figNote);
  side.append(figEl, noteEl);
  root.append(main, side);
  setFigure(figEl, fig, figCls);
  return { root, title: titleEl, sub: subEl, fig: figEl, note: noteEl };
}

/* Figures are set large, words at reading size; both sit on the same line height */
export function setFigure(node, text, cls = '') {
  const isWord = !/^(Lv\.)?[\d,.%/+×G万 ]+$/.test(String(text));
  const className = `head-fig num${isWord ? ' is-word' : ''}${cls ? ` ${cls}` : ''}`;
  if (node.className !== className) node.className = className;
  if (node.textContent !== String(text)) node.textContent = String(text);
}

/* One entry of the upper half: a short label in the left column, everything else lined up beside it */
export function entry(label, content, className = '') {
  const row = el('div', `entry ${className}`.trim());
  const body = el('div', 'entry-body');
  for (const c of [].concat(content)) {
    if (c) body.appendChild(c instanceof Node ? c : el('div', 'entry-text', c));
  }
  row.append(el('div', 'entry-label num', label), body);
  return row;
}

/* cells: [label, value, class] */
export function statTable(cells) {
  const table = el('div', 'stat-table');
  for (const [label, value, cls = ''] of cells) {
    const cell = el('div', 'stat');
    cell.append(el('span', 'stat-k', label), el('span', `stat-v num ${cls}`.trim(), value));
    table.appendChild(cell);
  }
  return table;
}

export function combatStats(stats) {
  return statTable([
    ['HP', stats.hp], ['ATK', stats.atk], ['INT', stats.int],
    ['SP', stats.sp], ['DEF', stats.def], ['RES', stats.res],
    ['SPD', stats.spd], ['CRT', `${stats.crt}%`], ['CRT.D', `${stats.crtd}%`]
  ]);
}
