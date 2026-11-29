// 厳格な並び順規約（キャラ・敵・ペット）
import { RARITY_MAP, ELEMENT_MAP, RACE_MAP, ROLE_MAP } from '../config/constants.js';

const jaCollator = new Intl.Collator('ja', { sensitivity: 'base' });

function cmpNum(a, b) {
  return (a ?? 999) - (b ?? 999);
}

/**
 * キャラ並び順：
 * レアリティ順 → 属性順 → 種族順 → ロール順 → 五十音順
 */
export function compareCharacters(a, b) {
  let d = cmpNum(RARITY_MAP[a.rarity]?.order, RARITY_MAP[b.rarity]?.order);
  if (d !== 0) return d;
  d = cmpNum(ELEMENT_MAP[a.element]?.order, ELEMENT_MAP[b.element]?.order);
  if (d !== 0) return d;
  d = cmpNum(RACE_MAP[a.race]?.order, RACE_MAP[b.race]?.order);
  if (d !== 0) return d;
  d = cmpNum(ROLE_MAP[a.role]?.order, ROLE_MAP[b.role]?.order);
  if (d !== 0) return d;
  return jaCollator.compare(a.name, b.name);
}

/**
 * 敵並び順：
 * 属性順 → 種族順 → ロール順 → 通常→ボス順 → 五十音順
 */
export function compareEnemies(a, b) {
  let d = cmpNum(ELEMENT_MAP[a.element]?.order, ELEMENT_MAP[b.element]?.order);
  if (d !== 0) return d;
  d = cmpNum(RACE_MAP[a.race]?.order, RACE_MAP[b.race]?.order);
  if (d !== 0) return d;
  d = cmpNum(ROLE_MAP[a.role]?.order, ROLE_MAP[b.role]?.order);
  if (d !== 0) return d;
  const aBoss = a.isBoss ? 1 : 0;
  const bBoss = b.isBoss ? 1 : 0;
  if (aBoss !== bBoss) return aBoss - bBoss;
  return jaCollator.compare(a.name, b.name);
}

/**
 * ペット並び順：
 * レアリティ順 → 属性順 → 種族順 → 五十音順
 */
export function comparePets(a, b) {
  let d = cmpNum(RARITY_MAP[a.rarity]?.order, RARITY_MAP[b.rarity]?.order);
  if (d !== 0) return d;
  d = cmpNum(ELEMENT_MAP[a.element]?.order, ELEMENT_MAP[b.element]?.order);
  if (d !== 0) return d;
  d = cmpNum(RACE_MAP[a.race]?.order, RACE_MAP[b.race]?.order);
  if (d !== 0) return d;
  return jaCollator.compare(a.name, b.name);
}

export function sortCharacters(list) {
  return [...list].sort(compareCharacters);
}

export function sortEnemies(list) {
  return [...list].sort(compareEnemies);
}

export function sortPets(list) {
  return [...list].sort(comparePets);
}
