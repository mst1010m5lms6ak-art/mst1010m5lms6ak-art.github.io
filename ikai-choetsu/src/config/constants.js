// ゲーム全体バランス・定義定数（後から一言で調整できるよう一元管理）

export const APP_VERSION = '1.1.0';
export const SAVE_VERSION = 1;

// レアリティ定義（高→低順：ソート基準）
export const RARITIES = [
  { id: 'UR', label: 'UR', order: 0, color: '#f2b84b', bg: '#2f220e', statMul: 1.48, maxLvBase: 60, shardDup: 40, unlockShards: 80 },
  { id: 'SSR', label: 'SSR', order: 1, color: '#e65b73', bg: '#2b131a', statMul: 1.32, maxLvBase: 55, shardDup: 30, unlockShards: 60 },
  { id: 'SR', label: 'SR', order: 2, color: '#9c78f5', bg: '#1e1633', statMul: 1.18, maxLvBase: 50, shardDup: 20, unlockShards: 40 },
  { id: 'R', label: 'R', order: 3, color: '#4ea7f0', bg: '#112233', statMul: 1.06, maxLvBase: 45, shardDup: 15, unlockShards: 25 },
  { id: 'N', label: 'N', order: 4, color: '#9ba3b0', bg: '#1b1f27', statMul: 1.00, maxLvBase: 40, shardDup: 10, unlockShards: 15 }
];

export const RARITY_MAP = Object.freeze(Object.fromEntries(RARITIES.map((r) => [r.id, r])));

// 6属性定義（炎→水→風→光→闇→無の厳密順）
export const ELEMENTS = [
  { id: 'fire', label: '炎', short: '炎', order: 0, color: '#ff6442', dim: '#4d1e15' },
  { id: 'water', label: '水', short: '水', order: 1, color: '#3ea8ff', dim: '#14304a' },
  { id: 'wind', label: '風', short: '風', order: 2, color: '#4cd68c', dim: '#143b27' },
  { id: 'light', label: '光', short: '光', order: 3, color: '#f5ce56', dim: '#453814' },
  { id: 'dark', label: '闇', short: '闇', order: 4, color: '#b474ff', dim: '#2e1a4a' },
  { id: 'none', label: '無', short: '無', order: 5, color: '#b8c0cc', dim: '#2a2e36' }
];

export const ELEMENT_MAP = Object.freeze(Object.fromEntries(ELEMENTS.map((e) => [e.id, e])));

// 属性相性倍率（炎＞風＞水＞炎、光⇔闇相互弱点、無は安定1.05）
export const ELEMENT_MATCHUP = Object.freeze({
  fire:  { fire: 1.00, water: 0.80, wind: 1.30, light: 1.00, dark: 1.00, none: 1.00 },
  water: { fire: 1.30, water: 1.00, wind: 0.80, light: 1.00, dark: 1.00, none: 1.00 },
  wind:  { fire: 0.80, water: 1.30, wind: 1.00, light: 1.00, dark: 1.00, none: 1.00 },
  light: { fire: 1.00, water: 1.00, wind: 1.00, light: 0.90, dark: 1.25, none: 1.00 },
  dark:  { fire: 1.00, water: 1.00, wind: 1.00, light: 1.25, dark: 0.90, none: 1.00 },
  none:  { fire: 1.05, water: 1.05, wind: 1.05, light: 1.05, dark: 1.05, none: 1.05 }
});

export function getElementMultiplier(atkEl, defEl) {
  return (ELEMENT_MATCHUP[atkEl] && ELEMENT_MATCHUP[atkEl][defEl]) || 1.0;
}

// 7種族定義（人間→竜→神→魔物→妖精→獣→機械の厳密順）
export const RACES = [
  { id: 'human', label: '人間', short: '人', order: 0 },
  { id: 'dragon', label: '竜', short: '竜', order: 1 },
  { id: 'god', label: '神', short: '神', order: 2 },
  { id: 'demon', label: '魔物', short: '魔', order: 3 },
  { id: 'fairy', label: '妖精', short: '妖', order: 4 },
  { id: 'beast', label: '獣', short: '獣', order: 5 },
  { id: 'machine', label: '機械', short: '機', order: 6 }
];

export const RACE_MAP = Object.freeze(Object.fromEntries(RACES.map((r) => [r.id, r])));

// 6ロール定義（タンク→ディーラー→バッファー→デバッファー→CC→ヒーラーの厳密順）
export const ROLES = [
  { id: 'tank', label: 'タンク', short: '盾', order: 0, color: '#6ea8dc' },
  { id: 'dealer', label: 'ディーラー', short: '剣', order: 1, color: '#e85d52' },
  { id: 'buffer', label: 'バッファー', short: '鼓', order: 2, color: '#e5b94c' },
  { id: 'debuffer', label: 'デバッファー', short: '呪', order: 3, color: '#b474ff' },
  { id: 'cc', label: 'CC', short: '縛', order: 4, color: '#58c9b9' },
  { id: 'healer', label: 'ヒーラー', short: '癒', order: 5, color: '#5bd47a' }
];

export const ROLE_MAP = Object.freeze(Object.fromEntries(ROLES.map((r) => [r.id, r])));

// キャラ入手経路（全5種）
export const OBTAIN_SOURCES = Object.freeze({
  starter: { id: 'starter', label: '初期加入', short: '初期' },
  summon: { id: 'summon', label: '星環召喚限定', short: '召喚' },
  tower: { id: 'tower', label: '塔踏破報酬', short: '塔報酬' },
  assault: { id: 'assault', label: '総力戦報酬', short: '総力戦' },
  arena: { id: 'arena', label: '闘技場限定', short: '闘技場' }
});

// 技の対象範囲表示
export const TARGET_SCOPES = Object.freeze({
  single: { id: 'single', label: '単体', color: '#e07a5f' },
  row: { id: 'row', label: '範囲(列)', color: '#d4af68' },
  area: { id: 'area', label: '範囲(3体)', color: '#d4af68' },
  all: { id: 'all', label: '全体', color: '#e04f47' },
  ally_single: { id: 'ally_single', label: '味方単体', color: '#5bd47a' },
  ally_row: { id: 'ally_row', label: '味方範囲', color: '#58c9b9' },
  ally_all: { id: 'ally_all', label: '味方全体', color: '#4cd68c' },
  self: { id: 'self', label: '自身', color: '#8ea8d8' }
});

// 装備品質（高品質ほど低確率）
export const EQUIP_QUALITIES = [
  { id: 'common', label: '並', order: 4, weight: 50, mul: 1.00, color: '#9ba3b0', salvage: 10, sellGold: 60 },
  { id: 'fine', label: '良', order: 3, weight: 29, mul: 1.18, color: '#53b87a', salvage: 24, sellGold: 140 },
  { id: 'superior', label: '優', order: 2, weight: 14, mul: 1.38, color: '#4ea7f0', salvage: 55, sellGold: 320 },
  { id: 'master', label: '極', order: 1, weight: 5.5, mul: 1.64, color: '#b474ff', salvage: 130, sellGold: 720 },
  { id: 'mythic', label: '神工', order: 0, weight: 1.5, mul: 1.98, color: '#f2b84b', salvage: 320, sellGold: 1600 }
];

export const QUALITY_MAP = Object.freeze(Object.fromEntries(EQUIP_QUALITIES.map((q) => [q.id, q])));

// 自動売却モード（ドロップ時即売却・神工は誤売却防止のため常に保護）
export const AUTO_SELL_MODES = [
  { id: 'off', label: 'OFF', maxOrder: 99 },
  { id: 'common', label: '並のみ', maxOrder: 4 },
  { id: 'fine', label: '良以下', maxOrder: 3 },
  { id: 'superior', label: '優以下', maxOrder: 2 },
  { id: 'master', label: '極以下', maxOrder: 1 }
];
export const AUTO_SELL_MAP = Object.freeze(Object.fromEntries(AUTO_SELL_MODES.map((m) => [m.id, m])));

// 装備スロット3部位
export const EQUIP_SLOTS = [
  { id: 'weapon', label: '武器' },
  { id: 'armor', label: '防具' },
  { id: 'accessory', label: '装飾' }
];

// 状態異常・バフ・リアルタイム状態表示
export const STATUS_DEFS = Object.freeze({
  taunt: { id: 'taunt', label: '挑発', type: 'buff', color: '#6ea8dc' },
  atkUp: { id: 'atkUp', label: '攻↑', type: 'buff', color: '#ff8a5b' },
  defUp: { id: 'defUp', label: '防↑', type: 'buff', color: '#6ea8dc' },
  spdUp: { id: 'spdUp', label: '速↑', type: 'buff', color: '#4cd68c' },
  regen: { id: 'regen', label: '再生', type: 'buff', color: '#5bd47a' },
  critUp: { id: 'critUp', label: '会↑', type: 'buff', color: '#f5ce56' },
  counter: { id: 'counter', label: '反撃', type: 'buff', color: '#d4af68' },
  atkDown: { id: 'atkDown', label: '攻↓', type: 'debuff', color: '#b474ff' },
  defDown: { id: 'defDown', label: '防↓', type: 'debuff', color: '#c464d9' },
  burn: { id: 'burn', label: '燃焼', type: 'debuff', color: '#ff6442' },
  poison: { id: 'poison', label: '猛毒', type: 'debuff', color: '#8dc94d' },
  stun: { id: 'stun', label: '気絶', type: 'cc', color: '#f5ce56' },
  freeze: { id: 'freeze', label: '凍結', type: 'cc', color: '#58c9ff' },
  silence: { id: 'silence', label: '沈黙', type: 'cc', color: '#9c78f5' },
  blind: { id: 'blind', label: '暗闇', type: 'cc', color: '#8f96a3' },
  broken: { id: 'broken', label: '崩壊', type: 'cc', color: '#ff4f47' }
});

// 戦闘定数（旧3倍速を標準速度として固定・同時攻撃防止排他ロック搭載）
export const BATTLE_CONFIG = Object.freeze({
  MAX_DT: 0.05,
  DEFAULT_TIME_SCALE: 3,
  ACTION_LOCK_SEC: 0.145,
  REACTION_LOCK_SEC: 0.095,
  ATB_MAX: 1000,
  ATB_BASE_RATE: 118,
  ATB_SPD_SCALE: 1.08,
  ATB_SPD_CAP: 420,
  LOG_LINES: 4,
  LOG_MAX_UNITS: 26,
  PARTY_SIZE: 6,
  GRID_COLS: 3,
  GRID_ROWS: 2,
  WAVE_TRANSITION_SEC: 0.72,
  MAX_BATTLE_SEC: 180,
  DUMMY_BATTLE_SEC: 30,
  SUMMON_COST_1: 150,
  SUMMON_COST_10: 1400,
  SUMMON_PITY_UR: 40,
  ARENA_START_RANK: 1000000
});

// 召喚排出確率（合計100）
export const SUMMON_RATES = Object.freeze([
  { rarity: 'UR', weight: 3.5 },
  { rarity: 'SSR', weight: 11.5 },
  { rarity: 'SR', weight: 28.0 },
  { rarity: 'R', weight: 34.0 },
  { rarity: 'N', weight: 23.0 }
]);

// 扉の解放上限（扉Ⅰ〜扉Ⅴの5段階）
export const MAX_DOOR_STAGE = 5;
export const DOOR_ROMANS = Object.freeze(['未開放', '扉Ⅰ', '扉Ⅱ', '扉Ⅲ', '扉Ⅳ', '扉Ⅴ']);
export const DOOR_SHARD_COSTS = Object.freeze([15, 25, 40, 60, 90]);
export const DOOR_KEY_COSTS = Object.freeze([1, 2, 3, 5, 8]);

export function formatDoorStage(stage) {
  const n = Math.max(0, Math.min(MAX_DOOR_STAGE, Math.floor(Number(stage) || 0)));
  return DOOR_ROMANS[n] || '未開放';
}

// 大きな数値も枠からはみ出さない統一フォーマッタ
export function formatNum(val) {
  const n = Math.floor(Number(val) || 0);
  const abs = Math.abs(n);
  const sign = n < 0 ? '-' : '';
  if (abs >= 1e8) return `${sign}${(abs / 1e8).toFixed(2).replace(/\.00$/, '')}億`;
  if (abs >= 1e5) return `${sign}${(abs / 1e4).toFixed(1).replace(/\.0$/, '')}万`;
  return `${sign}${abs.toLocaleString('en-US')}`;
}

export function formatRank(rank) {
  const n = Math.max(1, Math.floor(Number(rank) || BATTLE_CONFIG.ARENA_START_RANK));
  return `${n.toLocaleString('en-US')}位`;
}

export function clamp(v, min, max) {
  return Math.max(min, Math.min(max, v));
}
