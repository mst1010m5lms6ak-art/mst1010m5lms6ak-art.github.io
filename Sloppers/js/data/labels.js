'use strict';

import { ELEMENTS, SKILL_KINDS } from './constants.js';

const STAT_LABELS = Object.freeze({
  hp: 'HP', sp: 'SP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', crt: 'CRT', crtd: 'CRT.D'
});

const SCOPE_SHORT = Object.freeze({ single: '単体', area2: '2体', area3: '3体', all: '全体', self: '自身' });

/* Effect key -> compact label. Every key used by the passive pool must appear here. */
const EFFECT_SHORT = Object.freeze({
  hpRegenPct: (v) => `毎ターンHP+${v}%`,
  spRegenFlat: (v) => `毎ターンSP+${v}`,
  postHpPct: (v) => `勝利時HP${v}%`,
  postSpFlat: (v) => `SP${v}`,
  spCostPct: (v) => `消費SP${v}%`,
  physDmgPct: (v) => `物理ダメ+${v}%`,
  magDmgPct: (v) => `魔法ダメ+${v}%`,
  healPct: (v) => `回復量+${v}%`,
  bossDmgPct: (v) => `対ボス+${v}%`,
  elFirePct: (v) => `炎ダメ+${v}%`,
  elWaterPct: (v) => `水ダメ+${v}%`,
  elWindPct: (v) => `風ダメ+${v}%`,
  elLightPct: (v) => `光ダメ+${v}%`,
  elDarkPct: (v) => `闇ダメ+${v}%`,
  ailResistPct: (v) => `耐性${v}`,
  dmgReducePct: (v) => `被ダメ-${v}%`,
  drainPct: (v) => `与ダメ${v}%吸収`,
  guts: () => '1度だけ耐える',
  ailChancePct: (v) => `異常付与+${v}%`,
  killSpFlat: (v) => `撃破時SP+${v}`,
  goldPct: (v) => `獲得資金+${v}%`,
  expPct: (v) => `獲得EXP+${v}%`
});

export function passiveShort(passive) {
  const eff = passive.effect || {};
  if (eff.defFlat && eff.defFlat === eff.resFlat) return `DEF・RES+${eff.defFlat}`;
  const parts = [];
  for (const [key, val] of Object.entries(eff)) {
    if (EFFECT_SHORT[key]) {
      parts.push(EFFECT_SHORT[key](val));
      continue;
    }
    const m = /^([a-z]+)(Pct|Flat)$/.exec(key);
    if (!m || !STAT_LABELS[m[1]]) return passive.desc;
    const unit = m[2] === 'Pct' || m[1] === 'crt' || m[1] === 'crtd' ? '%' : '';
    parts.push(`${STAT_LABELS[m[1]]}+${val}${unit}`);
  }
  return parts.join(' ');
}

export function activeShort(skill) {
  if (skill.kind === 'buff') {
    const target = skill.scope === 'self' ? '自' : '全';
    const stats = [skill.buff, skill.buff2].filter(Boolean);
    const names = stats.map((b) => STAT_LABELS[b.stat]).join('/');
    const same = stats.every((b) => b.pct === stats[0].pct);
    return same && stats.length > 0 ? `${target}${names}+${stats[0].pct}%` : `${target}${names}上昇`;
  }
  const kind = (SKILL_KINDS[skill.kind] || SKILL_KINDS.phys).label;
  return `${kind}${SCOPE_SHORT[skill.scope] || ''}${skill.mult}%`;
}

/* What a book's five passives do, for telling same-titled books apart in a list */
export function bookPassiveLine(book, passiveById) {
  return book.slots
    .filter((s) => s.type === 'passive')
    .map((s) => passiveShort(passiveById.get(s.id)))
    .join('・');
}

/* 「修理屋タツミ」→「タツミ」: the personal name is always the trailing katakana run */
export function personalName(fullName) {
  const m = /[ァ-ヶー]+$/.exec(fullName || '');
  return m ? m[0] : (fullName || '');
}

/* 1,234,567 → 123万: totals only need to be comparable at a glance */
export function shortNumber(n) {
  return n >= 1_000_000 ? `${Math.floor(n / 10_000).toLocaleString()}万` : n.toLocaleString();
}

export function elementInfo(elId) {
  return ELEMENTS[elId] || ELEMENTS.none;
}

/* Signed stat changes between two computeAdventurerStats() results, largest relative change first */
export function statDiffs(before, after) {
  const out = [];
  for (const key of Object.keys(STAT_LABELS)) {
    const d = after.stats[key] - before.stats[key];
    if (d === 0) continue;
    const unit = key === 'crt' || key === 'crtd' ? '%' : '';
    out.push({
      weight: Math.abs(d) / Math.max(1, before.stats[key]),
      text: `${STAT_LABELS[key]}${d > 0 ? '+' : ''}${d.toLocaleString()}${unit}`
    });
  }
  return out.sort((a, b) => b.weight - a.weight).map((x) => x.text);
}
