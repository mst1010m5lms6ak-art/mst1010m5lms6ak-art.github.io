'use strict';

// =========================================================================
// ハクスラ遺物（アーティファクト）定義・生成・強化・セット効果
// 名前は簡潔でカッコよく省略なし（最大7〜8文字）
// =========================================================================

export const RELIC_SLOTS = [
  { id: 'weapon', name: '武装', mainStat: 'atk' },
  { id: 'charm', name: '護符', mainStat: 'hp' },
  { id: 'core', name: '中核', mainStat: 'def' }
];

export const RELIC_RARITIES = [
  { tier: 1, name: '白', color: '#cbd5e1', mult: 1.0, subs: 1, dust: 12 },
  { tier: 2, name: '蒼', color: '#38bdf8', mult: 1.35, subs: 2, dust: 28 },
  { tier: 3, name: '紫', color: '#c084fc', mult: 1.8, subs: 2, dust: 64 },
  { tier: 4, name: '金', color: '#f5c451', mult: 2.45, subs: 3, dust: 145 },
  { tier: 5, name: '虹', color: '#ff5ea8', mult: 3.3, subs: 4, dust: 320 }
];

export const RELIC_SETS = [
  { id: 'set_cyber', name: '電脳組', aspect: 'cyber', bonus2: '速度+12%・会心+8%', stats: { spdPct: 12, critRate: 8 } },
  { id: 'set_spirit', name: '朱符組', aspect: 'spirit', bonus2: '反撃+18%・HP+14%', stats: { counterChance: 0.18, hpPct: 14 } },
  { id: 'set_arcane', name: '紅呪組', aspect: 'arcane', bonus2: '攻撃+18%・吸血+8%', stats: { atkPct: 18, lifesteal: 0.08 } },
  { id: 'set_astral', name: '星環組', aspect: 'astral', bonus2: '臨界+20%・防御+16%', stats: { ultGainPct: 20, defPct: 16 } }
];

const BASE_NAMES = {
  weapon: ['量子ブレード', '朱塗りの霊刀', '紅月の魔杖', '星律の細剣', '電磁パイク', '虚白の短剣'],
  charm: ['電子お守り', '千本鳥居符', '銀鐘のロザリオ', '星図ペンダント', '過負荷タリスマン', '夜霧の護符'],
  core: ['演算コア', '霊力勾玉', '血晶プリズム', '時空クロノ核', '万象リング', '星蝕ジェム']
};

const SUB_POOL = [
  { key: 'atkPct', label: '攻撃%', min: 4, max: 11 },
  { key: 'hpPct', label: 'HP%', min: 5, max: 13 },
  { key: 'defPct', label: '防御%', min: 4, max: 11 },
  { key: 'spd', label: '速度', min: 3, max: 10 },
  { key: 'critRate', label: '会心%', min: 3, max: 9 },
  { key: 'critDmg', label: '会心倍%', min: 6, max: 16 },
  { key: 'ultGain', label: '臨界%', min: 5, max: 14 },
  { key: 'lifesteal', label: '吸血%', min: 2, max: 6 }
];

let relicSeq = 1;

export function generateRelic(layer = 1, forcedMinTier = 1) {
  const roll = Math.random() * 100 + layer * 4.5;
  let tier = 1;
  if (roll > 118) tier = 5;
  else if (roll > 94) tier = 4;
  else if (roll > 68) tier = 3;
  else if (roll > 38) tier = 2;
  tier = Math.max(tier, forcedMinTier);

  const rar = RELIC_RARITIES[tier - 1];
  const slotObj = RELIC_SLOTS[Math.floor(Math.random() * RELIC_SLOTS.length)];
  const setObj = RELIC_SETS[Math.floor(Math.random() * RELIC_SETS.length)];
  const names = BASE_NAMES[slotObj.id];
  const name = names[Math.floor(Math.random() * names.length)];

  const scale = 1 + (layer - 1) * 0.28;
  const mainBase = slotObj.mainStat === 'hp' ? 75 : slotObj.mainStat === 'atk' ? 14 : 9;
  const mainVal = Math.round(mainBase * rar.mult * scale * (0.9 + Math.random() * 0.22));

  const pool = SUB_POOL.slice();
  const subs = [];
  for (let i = 0; i < rar.subs; i++) {
    const idx = Math.floor(Math.random() * pool.length);
    const pick = pool.splice(idx, 1)[0];
    const raw = pick.min + Math.random() * (pick.max - pick.min);
    const val = Math.max(1, Math.round(raw * (0.85 + tier * 0.16)));
    subs.push({ key: pick.key, label: pick.label, val });
  }

  return {
    id: `rel_${Date.now().toString(36)}_${(relicSeq++).toString(36)}_${Math.floor(Math.random() * 999)}`,
    name,
    slot: slotObj.id,
    tier,
    setId: setObj.id,
    lv: 1,
    mainStat: slotObj.mainStat,
    mainVal,
    subs,
    locked: tier >= 4,
    equippedBy: null
  };
}

export function getRelicMainValue(relic) {
  return Math.round(relic.mainVal * (1 + (relic.lv - 1) * 0.22));
}

export function getRelicUpgradeCost(relic) {
  return Math.round(25 * relic.tier * Math.pow(1.42, relic.lv - 1));
}

export function getRelicDustValue(relic) {
  const rar = RELIC_RARITIES[Math.max(0, Math.min(4, relic.tier - 1))];
  return Math.round(rar.dust * (1 + (relic.lv - 1) * 0.35));
}

export function getRelicSlotName(slotId) {
  const found = RELIC_SLOTS.find((s) => s.id === slotId);
  return found ? found.name : '武装';
}

export function getRelicSet(setId) {
  return RELIC_SETS.find((s) => s.id === setId) || RELIC_SETS[0];
}
