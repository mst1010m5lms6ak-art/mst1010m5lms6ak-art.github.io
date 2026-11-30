// Core game constants, ordering definitions, elemental matrix, and balance parameters

export const RARITIES = ['UR', 'SSR', 'SR', 'R', 'N'];
export const RARITY_INDEX = Object.fromEntries(RARITIES.map((r, i) => [r, i]));

export const RARITY_META = {
  UR: { label: 'UR', name: '極稀', statMult: 1.32, powerWeight: 1.25, shardDup: 25, summonRate: 0.03 },
  SSR: { label: 'SSR', name: '超稀', statMult: 1.20, powerWeight: 1.15, shardDup: 15, summonRate: 0.09 },
  SR: { label: 'SR', name: '希少', statMult: 1.10, powerWeight: 1.07, shardDup: 10, summonRate: 0.22 },
  R: { label: 'R', name: '上等', statMult: 1.02, powerWeight: 1.00, shardDup: 6, summonRate: 0.34 },
  N: { label: 'N', name: '一般', statMult: 0.95, powerWeight: 0.94, shardDup: 4, summonRate: 0.32 }
};

export const ELEMENTS = ['fire', 'water', 'wind', 'light', 'dark', 'none'];
export const ELEMENT_INDEX = Object.fromEntries(ELEMENTS.map((e, i) => [e, i]));

export const ELEMENT_META = {
  fire: { id: 'fire', label: '炎', color: '#d95541' },
  water: { id: 'water', label: '水', color: '#4b8fd4' },
  wind: { id: 'wind', label: '風', color: '#48a678' },
  light: { id: 'light', label: '光', color: '#e0bd58' },
  dark: { id: 'dark', label: '闇', color: '#996fd6' },
  none: { id: 'none', label: '無', color: '#aeb4bc' }
};

// Elemental advantage: fire > wind > water > fire, light <-> dark mutual weakness, none neutral
export function getElementMultiplier(atkEl, defEl) {
  if (atkEl === 'none' || defEl === 'none') return 1.0;
  if (
    (atkEl === 'fire' && defEl === 'wind') ||
    (atkEl === 'wind' && defEl === 'water') ||
    (atkEl === 'water' && defEl === 'fire')
  ) return 1.25;
  if (
    (atkEl === 'fire' && defEl === 'water') ||
    (atkEl === 'water' && defEl === 'wind') ||
    (atkEl === 'wind' && defEl === 'fire')
  ) return 0.80;
  if ((atkEl === 'light' && defEl === 'dark') || (atkEl === 'dark' && defEl === 'light')) {
    return 1.25;
  }
  return 1.0;
}

export const RACES = ['human', 'dragon', 'god', 'monster', 'fairy', 'beast', 'machine'];
export const RACE_INDEX = Object.fromEntries(RACES.map((r, i) => [r, i]));

export const RACE_META = {
  human: { id: 'human', label: '人間' },
  dragon: { id: 'dragon', label: '竜' },
  god: { id: 'god', label: '神' },
  monster: { id: 'monster', label: '魔物' },
  fairy: { id: 'fairy', label: '妖精' },
  beast: { id: 'beast', label: '獣' },
  machine: { id: 'machine', label: '機械' }
};

export const ROLES = ['tank', 'dealer', 'buffer', 'debuffer', 'cc', 'healer'];
export const ROLE_INDEX = Object.fromEntries(ROLES.map((r, i) => [r, i]));

export const ROLE_META = {
  tank: { id: 'tank', label: 'タンク', short: '盾' },
  dealer: { id: 'dealer', label: 'ディーラー', short: '攻' },
  buffer: { id: 'buffer', label: 'バッファー', short: '援' },
  debuffer: { id: 'debuffer', label: 'デバッファー', short: '弱' },
  cc: { id: 'cc', label: 'CC', short: '制' },
  healer: { id: 'healer', label: 'ヒーラー', short: '癒' }
};

export const EQUIP_KINDS = ['weapon', 'armor', 'accessory'];
export const EQUIP_KIND_INDEX = Object.fromEntries(EQUIP_KINDS.map((k, i) => [k, i]));
export const EQUIP_KIND_META = {
  weapon: { id: 'weapon', label: '武器' },
  armor: { id: 'armor', label: '防具' },
  accessory: { id: 'accessory', label: '装飾' }
};

// 6 Equipment Quality tiers: higher quality is strictly rarer
export const QUALITIES = [
  { id: 0, label: '粗悪', mult: 0.85, rate: 0.34, sellGold: 30 },
  { id: 1, label: '普通', mult: 1.00, rate: 0.31, sellGold: 60 },
  { id: 2, label: '上質', mult: 1.15, rate: 0.19, sellGold: 120 },
  { id: 3, label: '名品', mult: 1.32, rate: 0.10, sellGold: 260 },
  { id: 4, label: '逸品', mult: 1.52, rate: 0.045, sellGold: 550 },
  { id: 5, label: '神話', mult: 1.78, rate: 0.015, sellGold: 1200 }
];

export const SCOPE_META = {
  single: { label: '単体', cls: 'tag-scope-single' },
  range: { label: '範囲', cls: 'tag-scope-range' },
  all: { label: '全体', cls: 'tag-scope-all' },
  ally: { label: '味方単体', cls: 'tag-scope-ally' },
  allyAll: { label: '味方全体', cls: 'tag-scope-ally' },
  self: { label: '自身', cls: 'tag-scope-self' },
  passive: { label: '常時', cls: 'tag-scope-passive' }
};

export const ACQUIRE_META = {
  initial: { label: '初期加入' },
  summon: { label: '召喚限定' },
  tower: { label: '塔制覇報酬' },
  totalWar: { label: '総力戦報酬' },
  arena: { label: '闘技場交換' }
};

export const STATUS_META = {
  atkUp: { id: 'atkUp', label: '攻↑', kind: 'buff', desc: '攻撃力+25%' },
  defUp: { id: 'defUp', label: '防↑', kind: 'buff', desc: '防御力+30%' },
  spdUp: { id: 'spdUp', label: '速↑', kind: 'buff', desc: '行動速度+22%' },
  critUp: { id: 'critUp', label: '会↑', kind: 'buff', desc: '会心率+25%' },
  regen: { id: 'regen', label: '再生', kind: 'buff', desc: '行動時に最大HP10%回復' },
  taunt: { id: 'taunt', label: '挑発', kind: 'buff', desc: '敵の単体攻撃を引き付ける' },
  guard: { id: 'guard', label: '軽減', kind: 'buff', desc: '被ダメージ-28%' },
  counter: { id: 'counter', label: '反撃', kind: 'buff', desc: '被弾時に攻撃力70%で反撃' },
  atkDown: { id: 'atkDown', label: '攻↓', kind: 'debuff', desc: '攻撃力-25%' },
  defDown: { id: 'defDown', label: '防↓', kind: 'debuff', desc: '防御力-30%' },
  spdDown: { id: 'spdDown', label: '速↓', kind: 'debuff', desc: '行動速度-25%' },
  burn: { id: 'burn', label: '火傷', kind: 'debuff', desc: '行動時に最大HP7%の継続炎ダメージ' },
  poison: { id: 'poison', label: '毒', kind: 'debuff', desc: '行動時に最大HP6%の継続毒ダメージ' },
  fragile: { id: 'fragile', label: '脆弱', kind: 'debuff', desc: '被ダメージ+22%' },
  healBlock: { id: 'healBlock', label: '治阻', kind: 'debuff', desc: '回復量-60%' },
  stun: { id: 'stun', label: '気絶', kind: 'cc', desc: '行動不能（1行動分）' },
  freeze: { id: 'freeze', label: '凍結', kind: 'cc', desc: '行動不能・被ダメ+15%' },
  silence: { id: 'silence', label: '沈黙', kind: 'cc', desc: '技2・技3が使用不可' }
};

export const BALANCE = {
  PARTY_SIZE: 4,
  SUMMON_COST_1: 10,
  SUMMON_COST_10: 100,
  PITY_UR_COUNT: 50,
  BATTLE_ATB_MAX: 100,
  ATB_SPEED_FACTOR: 0.34, // Continuous ATB during attacks + 3-4W battles: crisp 18-35s normal / 30-55s boss tempo
  ACTION_LOCK_SEC: 0.30,  // Single-actor cadence preventing simultaneous attacks while gauges keep advancing
  WAVE_TRANSITION_SEC: 0.38,
  RANK_EXP_BASE: 60,
  RANK_EXP_STEP: 32,
  RANK_STAT_PER_LEVEL: 0.015, // +1.5% all stats per Player RANK above 1
  MAX_AUTO_RUNS_BASE: 10,
  MAX_INVENTORY: 300
};

export const TACTICAL_DOCTRINES = [
  { id: 'balanced', label: '均衡指揮', desc: '攻守・回復・妨害を状況に応じ最適配分する標準方針。' },
  { id: 'assault', label: '猛攻優先', desc: '火力技と攻撃強化を最優先し、短期決戦と高DPSを狙う。' },
  { id: 'guard', label: '堅守優先', desc: '早めの回復・防壁・挑発維持を優先し、強敵の猛攻を耐え切る。' },
  { id: 'control', label: '制圧優先', desc: '気絶・凍結・沈黙・防御↓の維持を優先し、敵の行動を封殺する。' }
];

export const TABS = [
  { id: 'battle', label: '戦闘' },
  { id: 'roster', label: 'キャラ' },
  { id: 'summon', label: '召喚' },
  { id: 'codex', label: '図鑑' },
  { id: 'settings', label: '設定' }
];
