'use strict';

import { deepFreeze } from '../security.js';

export const STAT_CAPS = deepFreeze({
  hp: 9999,
  sp: 9999,
  atk: 9999,
  def: 9999,
  int: 9999,
  res: 9999,
  spd: 9999,
  crt: 90,
  crtd: 9999,
  baseCrtd: 150
});

export const LEVEL_CAP = 100;
export const AWAKEN_CAP = 5;
export const SKILL_LV_CAP = 10;
export const SQUAD_COUNT = 4;
export const SQUAD_SIZE = 4;
export const SKILL_BOOK_SLOTS = 3;
export const SKILL_BOOK_INVENTORY_CAP = 200;

export const BOOK_UNLOCK_LEVELS = deepFreeze([10, 20, 30, 40, 50, 60, 70, 80, 90, 100]);

export const FORMATION_HATE = deepFreeze([40, 28, 18, 14]);
export const FORMATION_LABELS = deepFreeze(['前衛・よく狙われる', '中衛・やや狙われる', '後衛・狙われにくい', '最後衛・最も安全']);

export const ELEMENTS = deepFreeze({
  fire:  { id: 'fire',  label: '炎', cls: 'el-fire' },
  water: { id: 'water', label: '水', cls: 'el-water' },
  wind:  { id: 'wind',  label: '風', cls: 'el-wind' },
  light: { id: 'light', label: '光', cls: 'el-light' },
  dark:  { id: 'dark',  label: '闇', cls: 'el-dark' },
  none:  { id: 'none',  label: '無', cls: 'el-none' }
});

/* Fire > Wind > Water > Fire, Light <-> Dark mutual weakness, None neutral */
export function getElementMultiplier(atkEl, defEl) {
  if (atkEl === 'none' || defEl === 'none') return 1.0;
  if (atkEl === 'fire' && defEl === 'wind') return 1.5;
  if (atkEl === 'wind' && defEl === 'water') return 1.5;
  if (atkEl === 'water' && defEl === 'fire') return 1.5;
  if (atkEl === 'fire' && defEl === 'water') return 0.75;
  if (atkEl === 'water' && defEl === 'wind') return 0.75;
  if (atkEl === 'wind' && defEl === 'fire') return 0.75;
  if ((atkEl === 'light' && defEl === 'dark') || (atkEl === 'dark' && defEl === 'light')) return 1.5;
  return 1.0;
}

export const AILMENTS = deepFreeze({
  poison:  { id: 'poison',  label: '毒',   turns: 3, desc: '行動終了時に最大HPの7%ダメージ' },
  burn:    { id: 'burn',    label: '火傷', turns: 3, desc: 'ATK-15%＋行動終了時に最大HPの5%ダメージ' },
  shock:   { id: 'shock',   label: '感電', turns: 2, desc: 'SPD-25%＋被ダメージ+15%' },
  blind:   { id: 'blind',   label: '暗闇', turns: 2, desc: '攻撃命中率-30%' },
  silence: { id: 'silence', label: '沈黙', turns: 2, desc: 'アクティブスキル使用不可（通常攻撃のみ）' },
  bleed:   { id: 'bleed',   label: '出血', turns: 3, desc: '行動するたびに最大HPの6%ダメージ' }
});

export const SKILL_KINDS = deepFreeze({
  phys: { id: 'phys', label: '物理', cls: 'tag-phys' },
  mag:  { id: 'mag',  label: '魔法', cls: 'tag-mag' },
  heal: { id: 'heal', label: '回復', cls: 'tag-heal' },
  buff: { id: 'buff', label: '補助', cls: 'tag-buff' }
});

export const SKILL_SCOPES = deepFreeze({
  single: { id: 'single', label: '単体', count: 1 },
  area2:  { id: 'area2',  label: '範囲(2体)', count: 2 },
  area3:  { id: 'area3',  label: '範囲(3体)', count: 3 },
  all:    { id: 'all',    label: '全体', count: 4 },
  self:   { id: 'self',   label: '自身', count: 1 }
});

export const EQUIP_SLOTS = deepFreeze({
  weapon:    { id: 'weapon',    label: '武器' },
  armor:     { id: 'armor',     label: '防具' },
  accessory: { id: 'accessory', label: '装飾' }
});

export function expForNextLevel(level) {
  if (level >= LEVEL_CAP) return 0;
  return Math.floor(70 + level * level * 14 + level * 42);
}

export function awakenGoldCost(currentAwaken) {
  const table = [2400, 7500, 18000, 42000, 95000];
  return table[currentAwaken] || 0;
}

export function skillEnhanceGoldCost(currentLv) {
  return Math.floor(800 * Math.pow(1.48, currentLv - 1));
}

export function uniqueSkillMultiplier(baseMult, skillLv) {
  return Math.round(baseMult * (1 + (skillLv - 1) * 0.12));
}

/* Buffs have no damage multiplier to raise, so a support skill grows by strengthening the buff itself */
export function uniqueBuffPct(basePct, skillLv) {
  return Math.round(basePct * (1 + (skillLv - 1) * 0.06));
}

export function formatTimeSec(sec) {
  const s = Math.max(0, Math.floor(sec));
  const mm = String(Math.floor(s / 60)).padStart(2, '0');
  const ss = String(s % 60).padStart(2, '0');
  return `${mm}:${ss}`;
}
