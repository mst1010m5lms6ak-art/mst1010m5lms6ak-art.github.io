// Strict multi-key sorting rules + Kana-normalized search & filter utilities
import {
  RARITY_INDEX,
  ELEMENT_INDEX,
  RACE_INDEX,
  ROLE_INDEX,
  EQUIP_KIND_INDEX
} from '../config/constants.js';
import { EQUIP_TEMPLATE_MAP } from '../data/equipment.js';

const JA_COLLATOR = new Intl.Collator('ja', { sensitivity: 'base' });

export function compareGojuon(a, b) {
  return JA_COLLATOR.compare(String(a || ''), String(b || ''));
}

// Convert Hiragana to Katakana & lowercase for seamless Japanese search
export function normalizeSearch(str) {
  return String(str || '')
    .trim()
    .toLowerCase()
    .replace(/[\u3041-\u3096]/g, (ch) => String.fromCharCode(ch.charCodeAt(0) + 0x60));
}

// 1. Characters: Rarity -> Element -> Race -> Role -> Gojuon
export function compareCharacters(a, b) {
  return (
    (RARITY_INDEX[a.rarity] - RARITY_INDEX[b.rarity]) ||
    (ELEMENT_INDEX[a.element] - ELEMENT_INDEX[b.element]) ||
    (RACE_INDEX[a.race] - RACE_INDEX[b.race]) ||
    (ROLE_INDEX[a.role] - ROLE_INDEX[b.role]) ||
    compareGojuon(a.name, b.name)
  );
}

// 2. Enemies: Element -> Race -> Role -> Normal/Boss (normal first, boss after) -> Gojuon
export function compareEnemies(a, b) {
  return (
    (ELEMENT_INDEX[a.element] - ELEMENT_INDEX[b.element]) ||
    (RACE_INDEX[a.race] - RACE_INDEX[b.race]) ||
    (ROLE_INDEX[a.role] - ROLE_INDEX[b.role]) ||
    ((a.isBoss ? 1 : 0) - (b.isBoss ? 1 : 0)) ||
    compareGojuon(a.name, b.name)
  );
}

// 3. Pets: Rarity -> Element -> Race -> Gojuon
export function comparePets(a, b) {
  return (
    (RARITY_INDEX[a.rarity] - RARITY_INDEX[b.rarity]) ||
    (ELEMENT_INDEX[a.element] - ELEMENT_INDEX[b.element]) ||
    (RACE_INDEX[a.race] - RACE_INDEX[b.race]) ||
    compareGojuon(a.name, b.name)
  );
}

// 4. Equipment Templates / Instances: Kind -> Drop Area Earliest First -> Quality High First -> Gojuon
export function compareEquipTemplates(a, b) {
  return (
    (EQUIP_KIND_INDEX[a.kind] - EQUIP_KIND_INDEX[b.kind]) ||
    ((a.dropAreaOrder || 999) - (b.dropAreaOrder || 999)) ||
    compareGojuon(a.name, b.name)
  );
}

export function compareEquipInstances(a, b) {
  const ta = EQUIP_TEMPLATE_MAP[a.templateId];
  const tb = EQUIP_TEMPLATE_MAP[b.templateId];
  if (!ta || !tb) return 0;
  return (
    (EQUIP_KIND_INDEX[ta.kind] - EQUIP_KIND_INDEX[tb.kind]) ||
    ((ta.dropAreaOrder || 999) - (tb.dropAreaOrder || 999)) ||
    ((b.quality || 0) - (a.quality || 0)) ||
    compareGojuon(ta.name, tb.name)
  );
}

export function filterList(items, filters, query, nameGetter) {
  const q = normalizeSearch(query);
  return items.filter((item) => {
    if (q) {
      const target = normalizeSearch(nameGetter ? nameGetter(item) : item.name);
      if (!target.includes(q)) return false;
    }
    if (filters.rarity && filters.rarity !== 'all' && item.rarity !== filters.rarity) return false;
    if (filters.element && filters.element !== 'all' && item.element !== filters.element) return false;
    if (filters.race && filters.race !== 'all' && item.race !== filters.race) return false;
    if (filters.role && filters.role !== 'all' && item.role !== filters.role) return false;
    if (filters.acquire && filters.acquire !== 'all' && item.acquire !== filters.acquire) return false;
    if (filters.boss && filters.boss !== 'all') {
      if (filters.boss === 'boss' && !item.isBoss) return false;
      if (filters.boss === 'normal' && item.isBoss) return false;
    }
    if (filters.kind && filters.kind !== 'all') {
      const k = item.kind || (EQUIP_TEMPLATE_MAP[item.templateId] && EQUIP_TEMPLATE_MAP[item.templateId].kind);
      if (k !== filters.kind) return false;
    }
    if (filters.quality !== undefined && filters.quality !== 'all') {
      if (item.quality !== Number(filters.quality)) return false;
    }
    if (filters.setId && filters.setId !== 'all') {
      const sid = item.setId || (EQUIP_TEMPLATE_MAP[item.templateId] && EQUIP_TEMPLATE_MAP[item.templateId].setId);
      if (sid !== filters.setId) return false;
    }
    return true;
  });
}
