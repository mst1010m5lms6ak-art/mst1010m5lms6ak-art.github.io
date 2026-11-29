// 6つの戦線（通常10領域×6ステージ・塔Ⅰ〜Ⅲ・レイド・闘技場50〜150昇格・出撃制限訓練場＋木人・総力戦）
import { ENEMIES } from './enemies.js';
import { CHARACTER_MAP } from './characters.js';
import { EQUIP_TEMPLATES, EQUIP_SETS } from './equipment.js';
import { sortCharacters } from '../core/sort.js';

const NORMAL_ENEMIES = ENEMIES.filter((e) => !e.isBoss);
const BOSS_ENEMIES = ENEMIES.filter((e) => e.isBoss);
const STANDARD_EQUIP_IDS = EQUIP_TEMPLATES.filter((e) => e.source === 'standard').map((e) => e.id);

// 決定的擬似乱数（毎回同じステージ・階で同じ構成になる再現性）
function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ===== 0. 通常エリア（全10領域 × 各6ステージ：1〜5は4WAVE、6は5WAVE目ボス単独・標準装備ドロップ） =====
export const NORMAL_AREAS = [
  {
    idx: 0, roman: 'Ⅰ', name: '領域Ⅰ 灰燼の辺境', short: '領域Ⅰ', themeEl: 'fire',
    baseScale: 0.68, focusSetId: 'crimson_oath',
    enemyPool: ['e_ash_knight', 'e_ember_drake', 'e_gale_wolf', 'e_clock_drone'],
    bossId: 'b_crimson_wyrm',
    stageNames: ['焼け野の検問', '灰霧の街道', '赤鉄の廃炉', '溶岩橋の前哨', '焦熱の砦門', '紅蓮古竜の巣']
  },
  {
    idx: 1, roman: 'Ⅱ', name: '領域Ⅱ 霧鏡の湖畔', short: '領域Ⅱ', themeEl: 'water',
    baseScale: 0.88, focusSetId: 'saint_grace',
    enemyPool: ['e_ice_ogre', 'e_tide_spirit', 'e_aqua_hound', 'e_sylvan_imp'],
    bossId: 'b_abyss_kraken',
    stageNames: ['浅瀬の霧橋', '鏡水の桟橋', '氷柱の洞窟', '沈める祈祷堂', '凍湖の防波堤', '深海覇王の淵']
  },
  {
    idx: 2, roman: 'Ⅲ', name: '領域Ⅲ 翠嵐の断崖', short: '領域Ⅲ', themeEl: 'wind',
    baseScale: 1.12, focusSetId: 'gale_stride',
    enemyPool: ['e_gale_archer', 'e_sylvan_imp', 'e_gale_wolf', 'e_silver_stag'],
    bossId: 'b_tempest_queen',
    stageNames: ['風切りの尾根', '翠霧の樹海', '断崖の吊り橋', '烈風の監視塔', '天蓋への階段', '嵐妃の空中庭園']
  },
  {
    idx: 3, roman: 'Ⅳ', name: '領域Ⅳ 鉄鎖の旧砦', short: '領域Ⅳ', themeEl: 'none',
    baseScale: 1.38, focusSetId: 'aegis_wall',
    enemyPool: ['e_iron_sentry', 'e_clock_drone', 'e_ash_knight', 'e_prism_golem'],
    bossId: 'b_omega_titan',
    stageNames: ['外周鉄門', '歯車動力区', '旧砲台回廊', '自律格納庫', '中央制御隔壁', '機神零号の格納炉']
  },
  {
    idx: 4, roman: 'Ⅴ', name: '領域Ⅴ 白亜の聖堂', short: '領域Ⅴ', themeEl: 'light',
    baseScale: 1.68, focusSetId: 'saint_grace',
    enemyPool: ['e_sun_warden', 'e_prism_golem', 'e_silver_stag', 'e_tide_spirit'],
    bossId: 'b_solar_archon',
    stageNames: ['巡礼の石段', '白光の中庭', '聖歌の回廊', '光輪の礼拝堂', '審判の大門', '太陽審判官の祭壇']
  },
  {
    idx: 5, roman: 'Ⅵ', name: '領域Ⅵ 常夜の禁書庫', short: '領域Ⅵ', themeEl: 'dark',
    baseScale: 2.02, focusSetId: 'crimson_oath',
    enemyPool: ['e_shadow_mage', 'e_abyss_imp', 'e_void_serpent', 'e_aqua_hound'],
    bossId: 'b_eclipse_lord',
    stageNames: ['黒曜の閲覧室', '封書の大書架', '呪詛の地下階', '常夜の螺旋塔', '蝕みの玉座前', '蝕王ノクターンの間']
  },
  {
    idx: 6, roman: 'Ⅶ', name: '領域Ⅶ 雲海の獣域', short: '領域Ⅶ', themeEl: 'wind',
    baseScale: 2.42, focusSetId: 'gale_stride',
    enemyPool: ['e_gale_wolf', 'e_gale_archer', 'e_silver_stag', 'e_ember_drake'],
    bossId: 'b_behemoth_king',
    stageNames: ['雲霧の登攀路', '風牙の狩場', '白銀の獣道', '蒼天の岩棚', '金羽の嵐壁', '覇獣王の頂']
  },
  {
    idx: 7, roman: 'Ⅷ', name: '領域Ⅷ 熔鉄の深坑', short: '領域Ⅷ', themeEl: 'fire',
    baseScale: 2.90, focusSetId: 'aegis_wall',
    enemyPool: ['e_ember_drake', 'e_ash_knight', 'e_iron_sentry', 'e_void_serpent'],
    bossId: 'b_crimson_wyrm',
    stageNames: ['赤熱の縦坑', '熔鉄の運搬路', '業火の精錬炉', '黒煙の鋼橋', '古竜の火口壁', '紅蓮古竜・真核']
  },
  {
    idx: 8, roman: 'Ⅸ', name: '領域Ⅸ 凍海の遺跡', short: '領域Ⅸ', themeEl: 'water',
    baseScale: 3.45, focusSetId: 'saint_grace',
    enemyPool: ['e_ice_ogre', 'e_aqua_hound', 'e_prism_golem', 'e_shadow_mage'],
    bossId: 'b_abyss_kraken',
    stageNames: ['流氷の外壁', '蒼氷の回廊', '極寒の観測室', '凍てつく聖泉', '深海神殿の門', '深海覇王・真淵']
  },
  {
    idx: 9, roman: 'Ⅹ', name: '領域Ⅹ 鏡界の王都', short: '領域Ⅹ', themeEl: 'none',
    baseScale: 4.10, focusSetId: 'crimson_oath',
    enemyPool: ['e_sun_warden', 'e_shadow_mage', 'e_iron_sentry', 'e_void_serpent', 'e_gale_archer'],
    bossId: 'b_mirror_emperor',
    stageNames: ['鏡面の大通り', '星環の凱旋門', '白黒の近衛区', '万華鏡の庭園', '玉座前大広間', '鏡界皇帝の玉座']
  }
];

export const NORMAL_STAGES_PER_AREA = 6;
export const TOTAL_NORMAL_STAGES = NORMAL_AREAS.length * NORMAL_STAGES_PER_AREA;

export function getNormalGlobalIndex(areaIdx, stageNum) {
  return areaIdx * NORMAL_STAGES_PER_AREA + (stageNum - 1); // 0..59
}

export function buildNormalEncounter(areaIdx, stageNum) {
  const area = NORMAL_AREAS[Math.max(0, Math.min(NORMAL_AREAS.length - 1, areaIdx))];
  const st = Math.max(1, Math.min(NORMAL_STAGES_PER_AREA, stageNum));
  const isBossStage = st === NORMAL_STAGES_PER_AREA;
  const globalIdx = getNormalGlobalIndex(area.idx, st);
  const rng = seeded(7703 + area.idx * 521 + st * 97);

  const stageScale = area.baseScale * (1 + (st - 1) * 0.055);
  const pickEnemy = () => area.enemyPool[Math.floor(rng() * area.enemyPool.length)];

  // 基本4WAVE（ステージ6は5WAVE目にボス単独）
  const waves = [];
  for (let w = 0; w < 4; w++) {
    const count = w === 0 ? 2 : w === 1 ? 3 : w === 2 ? 3 : (st >= 3 ? 4 : 3);
    const wScale = stageScale * (0.82 + w * 0.075);
    waves.push(Array.from({ length: count }, (_, idx) => ({
      id: pickEnemy(),
      slot: idx,
      scale: wScale
    })));
  }

  if (isBossStage) {
    // 6ステージ目の5WAVE目はボス単独1体
    waves.push([
      { id: area.bossId, slot: 1, scale: stageScale * 1.22 }
    ]);
  }

  // エリア推奨セット装備を高確率で含む標準ドロッププール（通常エリアへ集約）
  const focusDrops = EQUIP_TEMPLATES
    .filter((e) => e.source === 'standard' && e.setId === area.focusSetId)
    .map((e) => e.id);
  const weightedDrops = [...focusDrops, ...focusDrops, ...STANDARD_EQUIP_IDS];

  return {
    mode: 'normal',
    areaIdx: area.idx,
    stageNum: st,
    globalIdx,
    isBossStage,
    title: `${area.idx + 1}-${st} ${area.stageNames[st - 1]}`,
    subtitle: isBossStage ? '5WAVE（最終波ボス単独）' : '4WAVE（通常進軍）',
    focusSetName: EQUIP_SETS[area.focusSetId]?.name || '標準武具',
    waves,
    qualityBoost: Math.min(4.2, 1.0 + area.idx * 0.28 + (isBossStage ? 0.55 : 0)),
    rewards: {
      gold: Math.round(135 * stageScale * (isBossStage ? 1.45 : 1.0)),
      firstClearGems: isBossStage ? 150 : 60,
      forgeDust: Math.round(8 + area.idx * 4 + (isBossStage ? 10 : 0)),
      equipDropChance: isBossStage ? 1.0 : 0.72,
      equipPool: 'standard',
      specificDrops: weightedDrops
    }
  };
}

// ===== 1. 塔（100F完結 × Ⅰ/Ⅱ/Ⅲ・装備ドロップは通常エリアへ移行） =====
export const TOWERS = [
  {
    id: 'tower_1', roman: 'Ⅰ', name: '塔Ⅰ 紅蓮の尖塔', maxFloor: 100, basePower: 1.0,
    themeElement: 'fire', bossPool: ['b_crimson_wyrm', 'b_behemoth_king', 'b_solar_archon'],
    unlockReq: null,
    milestones: {
      15: { type: 'char', id: 'alma', label: 'SR アルマ加入' },
      30: { type: 'pet', id: 'p_mini_wyrm', label: 'SRペット コリュウ' },
      50: { type: 'char', id: 'drake', label: 'SSR ドレイク加入' },
      75: { type: 'pet', id: 'p_solar_phoenix', label: 'URペット スザク' },
      100: { type: 'char', id: 'yggdo', label: 'SSR ユグド加入' }
    }
  },
  {
    id: 'tower_2', roman: 'Ⅱ', name: '塔Ⅱ 蒼氷の書架', maxFloor: 100, basePower: 2.35,
    themeElement: 'water', bossPool: ['b_abyss_kraken', 'b_tempest_queen', 'b_omega_titan'],
    unlockReq: { tower: 'tower_1', floor: 50, label: '塔Ⅰ 50F踏破で解放' },
    milestones: {
      25: { type: 'shards', id: 'drake', qty: 30, label: 'ドレイクの欠片×30' },
      50: { type: 'char', id: 'solana', label: 'UR ソラナ加入' },
      75: { type: 'shards', id: 'yggdo', qty: 35, label: 'ユグドの欠片×35' },
      100: { type: 'shards', id: 'solana', qty: 50, label: 'ソラナの欠片×50' }
    }
  },
  {
    id: 'tower_3', roman: 'Ⅲ', name: '塔Ⅲ 星骸の玉座', maxFloor: 100, basePower: 4.5,
    themeElement: 'dark', bossPool: ['b_eclipse_lord', 'b_omega_titan', 'b_mirror_emperor'],
    unlockReq: { tower: 'tower_2', floor: 50, label: '塔Ⅱ 50F踏破で解放' },
    milestones: {
      25: { type: 'shards', id: 'solana', qty: 30, label: 'ソラナの欠片×30' },
      50: { type: 'keys', qty: 12, label: '扉の鍵×12' },
      100: { type: 'gems', qty: 3000, label: '星晶×3,000＋制覇の証' }
    }
  }
];

export function buildTowerEncounter(towerId, floor) {
  const tower = TOWERS.find((t) => t.id === towerId) || TOWERS[0];
  const f = Math.max(1, Math.min(tower.maxFloor, floor));
  const rng = seeded((tower.roman.charCodeAt(0) * 997) + f * 37);
  const scale = tower.basePower * (0.86 + (f - 1) * 0.062 + Math.pow(f / 45, 2) * 0.58);
  const isMajorBoss = f % 10 === 0;
  const isMidBoss = !isMajorBoss && f % 5 === 0;

  const pickNormal = () => NORMAL_ENEMIES[Math.floor(rng() * NORMAL_ENEMIES.length)].id;
  const bossId = tower.bossPool[Math.floor((f / 10) % tower.bossPool.length)] || BOSS_ENEMIES[0].id;

  const wave1Count = f <= 3 ? 2 : 3;
  const wave2Count = f <= 5 ? 3 : 4;
  const waves = [
    Array.from({ length: wave1Count }, (_, idx) => ({ id: pickNormal(), slot: idx, scale: scale * 0.86 })),
    Array.from({ length: wave2Count }, (_, idx) => ({ id: pickNormal(), slot: idx, scale: scale * 0.96 }))
  ];
  if (isMajorBoss) {
    waves.push([
      { id: bossId, slot: 1, scale: scale * 1.15 },
      { id: pickNormal(), slot: 0, scale: scale * 0.92 },
      { id: pickNormal(), slot: 2, scale: scale * 0.92 }
    ]);
  } else if (isMidBoss) {
    waves.push([
      { id: pickNormal(), slot: 0, scale: scale * 1.05 },
      { id: pickNormal(), slot: 1, scale: scale * 1.18 },
      { id: pickNormal(), slot: 2, scale: scale * 1.05 },
      { id: pickNormal(), slot: 4, scale: scale * 1.02 }
    ]);
  } else {
    waves.push(Array.from({ length: f <= 2 ? 2 : 3 }, (_, idx) => ({ id: pickNormal(), slot: idx, scale: scale * 1.04 })));
  }

  return {
    mode: 'tower',
    title: `塔${tower.roman}・${f}F`,
    subtitle: isMajorBoss ? '階層守護ボス戦' : isMidBoss ? '精鋭戦列' : '尖塔進軍',
    towerId: tower.id,
    floor: f,
    waves,
    qualityBoost: 1.0,
    rewards: {
      gold: Math.round(170 * scale),
      gems: isMajorBoss ? 200 : isMidBoss ? 90 : 40,
      engraveMat: Math.round(5 + f * 0.28),
      forgeDust: Math.round(12 + f * 0.5),
      doorKey: isMajorBoss ? 2 : (isMidBoss ? 1 : 0)
    }
  };
}

// ===== 2. レイド（巨大ボス4体 × 難易度Ⅰ〜Ⅴ・レイド限定装備ドロップ） =====
export const RAIDS = [
  { id: 'raid_wyrm', name: '紅蓮古竜レイド', bossId: 'b_crimson_wyrm', escort: ['e_ember_drake', 'e_ash_knight'], dropEq: ['eq_raid_wyrmblade', 'eq_raid_solarcoat'], desc: '古竜牙の大剣・太陽審判の衣が狙える炎竜決戦。' },
  { id: 'raid_kraken', name: '深海覇王レイド', bossId: 'b_abyss_kraken', escort: ['e_ice_ogre', 'e_tide_spirit'], dropEq: ['eq_raid_krakenspear', 'eq_raid_omegaplate'], desc: '深海覇王の槍・機神零式装甲が狙える氷海決戦。' },
  { id: 'raid_omega', name: '機神零号レイド', bossId: 'b_omega_titan', escort: ['e_iron_sentry', 'e_clock_drone'], dropEq: ['eq_raid_omegaplate', 'eq_raid_garudafeather'], desc: '堅牢なブレイク戦。機神零式装甲と金羽をドロップ。' },
  { id: 'raid_eclipse', name: '蝕王ノクターン戦', bossId: 'b_eclipse_lord', escort: ['e_shadow_mage', 'e_void_serpent'], dropEq: ['eq_raid_eclipseorb', 'eq_raid_wyrmblade'], desc: '深淵巨神セットの核・黒蝕の星核を狙う闇王決戦。' }
];

export const RAID_TIERS = [
  { tier: 1, label: 'Ⅰ', scale: 1.05, qBoost: 1.3, gold: 320, raidCoin: 25 },
  { tier: 2, label: 'Ⅱ', scale: 1.65, qBoost: 1.9, gold: 560, raidCoin: 45 },
  { tier: 3, label: 'Ⅲ', scale: 2.45, qBoost: 2.6, gold: 900, raidCoin: 75 },
  { tier: 4, label: 'Ⅳ', scale: 3.55, qBoost: 3.6, gold: 1400, raidCoin: 120 },
  { tier: 5, label: 'Ⅴ', scale: 5.00, qBoost: 5.0, gold: 2200, raidCoin: 185 }
];

export function buildRaidEncounter(raidId, tierIdx = 0) {
  const raid = RAIDS.find((r) => r.id === raidId) || RAIDS[0];
  const tier = RAID_TIERS[Math.max(0, Math.min(RAID_TIERS.length - 1, tierIdx))];
  const waves = [
    [
      { id: raid.escort[0], slot: 0, scale: tier.scale * 0.85 },
      { id: raid.escort[1], slot: 1, scale: tier.scale * 0.90 },
      { id: raid.escort[0], slot: 2, scale: tier.scale * 0.85 }
    ],
    [
      { id: raid.bossId, slot: 1, scale: tier.scale * 1.30 },
      { id: raid.escort[1], slot: 4, scale: tier.scale * 0.95 }
    ]
  ];
  return {
    mode: 'raid',
    title: `${raid.name} ${tier.label}`,
    subtitle: 'レイド限定装備ドロップ',
    raidId: raid.id,
    tier: tier.tier,
    waves,
    qualityBoost: tier.qBoost,
    rewards: {
      gold: tier.gold,
      gems: 50 + tier.tier * 25,
      crestMat: 5 + tier.tier * 3,
      equipDropChance: 1.0,
      equipPool: 'raid',
      specificDrops: raid.dropEq
    }
  };
}

// ===== 3. 闘技場（1,000,000位スタート・勝利ごとに50〜150位ずつ地道に昇格するPvE試練隊） =====
export const ARENA_MILESTONES = [
  { rank: 999500, type: 'char', id: 'crow', label: '999,500位: SR クロウ加入' },
  { rank: 998500, type: 'pet', id: 'p_lumen_wisp', label: '998,500位: SRペット ルミナス' },
  { rank: 995000, type: 'char', id: 'leon', label: '995,000位: SR レオン加入' },
  { rank: 985000, type: 'pet', id: 'p_valkyrie_doll', label: '985,000位: SSRペット ミネルヴァ' },
  { rank: 950000, type: 'char', id: 'shion', label: '950,000位: SSR シオン加入' },
  { rank: 800000, type: 'char', id: 'asuka', label: '800,000位: UR アスカ加入' },
  { rank: 1, type: 'gems', qty: 3000, label: '1位制覇: 星晶×3,000＋神工覇王剣' }
];

export const ARENA_SHOP = [
  { id: 'shop_crow', type: 'charOrShard', targetId: 'crow', qty: 15, cost: 80, label: 'クロウ解放/欠片×15' },
  { id: 'shop_leon', type: 'charOrShard', targetId: 'leon', qty: 15, cost: 100, label: 'レオン解放/欠片×15' },
  { id: 'shop_shion', type: 'charOrShard', targetId: 'shion', qty: 15, cost: 160, label: 'シオン解放/欠片×15' },
  { id: 'shop_asuka', type: 'charOrShard', targetId: 'asuka', qty: 15, cost: 240, label: 'アスカ解放/欠片×15' },
  { id: 'shop_eq_gladius', type: 'equip', targetId: 'eq_arena_gladius', cost: 140, label: '覇王の決闘剣(品質抽選)' },
  { id: 'shop_eq_aegis', type: 'equip', targetId: 'eq_arena_aegis', cost: 140, label: '覇道の銀鱗鎧(品質抽選)' },
  { id: 'shop_eq_crown', type: 'equip', targetId: 'eq_arena_crown', cost: 140, label: '覇者の月桂冠(品質抽選)' },
  { id: 'shop_eq_medal', type: 'equip', targetId: 'eq_arena_medal', cost: 180, label: '覇道戦士の勲章(品質抽選)' }
];

const ARENA_SQUAD_TITLES = [
  '新鋭試練隊', '鉄鎖連隊', '蒼嵐の先鋒', '黒衣の狙撃班', '紅蓮突撃団',
  '白銀騎士団', '星環の監視隊', '機工防衛隊', '古竜の眷属隊', '覇道頂点衛兵'
];

export function getArenaOpponents(currentRank) {
  // 勝利ごとに50〜150位ずつ地道に昇格する3段階の試練隊
  const tiers = [
    { key: 'safe', label: '堅実戦', minGain: 50, maxGain: 75, powerBias: 0.92 },
    { key: 'mid', label: '好敵手', minGain: 85, maxGain: 115, powerBias: 1.03 },
    { key: 'bold', label: '格上戦', minGain: 125, maxGain: 150, powerBias: 1.15 }
  ];
  return tiers.map((t, i) => {
    const rng = seeded(currentRank * 31 + i * 137 + 19);
    const rawGain = t.minGain + Math.floor(rng() * (t.maxGain - t.minGain + 1)); // 必ず50..150
    const targetRank = currentRank <= 1 ? 1 : Math.max(1, currentRank - rawGain);
    const actualGain = Math.max(0, currentRank - targetRank);

    // 順位が上がるほど段階的に手強くなるなだらかな成長曲線
    const climbed = 1000000 - targetRank;
    const progress = Math.min(1, Math.pow(climbed / 1000000, 0.55));
    const scale = (0.72 + progress * 4.2 + Math.min(0.6, climbed / 50000)) * t.powerBias;
    const titleIdx = Math.min(ARENA_SQUAD_TITLES.length - 1, Math.floor(progress * ARENA_SQUAD_TITLES.length));
    const count = climbed < 1500 ? 3 : climbed < 25000 ? 4 : 5;
    const members = Array.from({ length: count }, (_, idx) => {
      const useBoss = targetRank <= 50000 && idx === 1;
      const pool = useBoss ? BOSS_ENEMIES : NORMAL_ENEMIES;
      return { id: pool[Math.floor(rng() * pool.length)].id, slot: idx, scale: scale * (useBoss ? 0.95 : 1.0) };
    });
    return {
      key: t.key,
      tierIdx: i,
      label: t.label,
      squadName: ARENA_SQUAD_TITLES[titleIdx],
      targetRank,
      gain: actualGain,
      scale,
      members,
      medalReward: Math.round(32 + progress * 115 + i * 16)
    };
  });
}

export function buildArenaEncounter(opponent) {
  return {
    mode: 'arena',
    tierIdx: opponent.tierIdx ?? 1,
    title: `闘技場 ${opponent.targetRank.toLocaleString('en-US')}位戦`,
    subtitle: opponent.gain > 0 ? `${opponent.squadName}（勝利で+${opponent.gain}位）` : `${opponent.squadName}（王座防衛戦）`,
    targetRank: opponent.targetRank,
    rankGain: opponent.gain,
    waves: [opponent.members],
    qualityBoost: 1.2 + Math.min(2.8, ((1000000 - opponent.targetRank) / 1000000) * 3.0),
    rewards: {
      gold: Math.round(230 * opponent.scale),
      gems: 35,
      arenaMedal: opponent.medalReward,
      equipDropChance: 0.60,
      equipPool: 'arena'
    }
  };
}

// ===== 4. 特殊訓練場（出撃制限系6試練＋DPS測定木人・標準装備ドロップ廃止で育成素材特化） =====
export const TRAINING_COURSES = [
  {
    id: 'tr_engrave', name: '刻印試練・少鋭突破',
    ruleTag: '出撃3体以下', ruleDesc: '編成は3体以下で出撃すること',
    rewardLabel: '刻印石×24', scale: 0.95, rewardKey: 'engraveMat', qty: 24,
    enemies: ['e_ash_knight', 'e_ember_drake', 'e_gale_wolf'],
    check: (slots) => {
      const active = slots.filter(Boolean);
      return active.length <= 3 ? { ok: true } : { ok: false, reason: `現在${active.length}体編成中（3体以下にしてください）` };
    }
  },
  {
    id: 'tr_crest', name: '紋章試練・精鋭選抜',
    ruleTag: 'SR以下限定', ruleDesc: 'N・R・SRの仲間のみで編成すること',
    rewardLabel: '紋章片×22', scale: 1.12, rewardKey: 'crestMat', qty: 22,
    enemies: ['e_ice_ogre', 'e_aqua_hound', 'e_sun_warden'],
    check: (slots) => {
      const bad = slots.filter((id) => id && ['SSR', 'UR'].includes(CHARACTER_MAP[id]?.rarity));
      return bad.length === 0 ? { ok: true } : { ok: false, reason: `SSR/URの仲間（${CHARACTER_MAP[bad[0]].name}等）を外してください` };
    }
  },
  {
    id: 'tr_vein', name: '聖脈試練・癒術封印',
    ruleTag: 'ヒーラー不可', ruleDesc: 'ヒーラーロールを編成に含めないこと',
    rewardLabel: '聖脈露×20', scale: 1.32, rewardKey: 'veinMat', qty: 20,
    enemies: ['e_sylvan_imp', 'e_prism_golem', 'e_silver_stag'],
    check: (slots) => {
      const bad = slots.filter((id) => id && CHARACTER_MAP[id]?.role === 'healer');
      return bad.length === 0 ? { ok: true } : { ok: false, reason: `ヒーラー（${CHARACTER_MAP[bad[0]].name}）を外してください` };
    }
  },
  {
    id: 'tr_tattoo', name: '刺青試練・前線突撃',
    ruleTag: '前衛のみ配置', ruleDesc: '後衛枠を空にして前衛のみで出撃すること',
    rewardLabel: '朱墨×16・愛用素材×10', scale: 1.52, rewardKey: 'tattooMat', qty: 16,
    enemies: ['e_shadow_mage', 'e_abyss_imp', 'e_void_serpent'],
    check: (slots) => {
      const back = [slots[3], slots[4], slots[5]].filter(Boolean);
      const front = [slots[0], slots[1], slots[2]].filter(Boolean);
      if (front.length === 0) return { ok: false, reason: '前衛枠に1体以上配置してください' };
      return back.length === 0 ? { ok: true } : { ok: false, reason: `後衛に${back.length}体配置中（後衛を空にしてください）` };
    }
  },
  {
    id: 'tr_door', name: '扉鍵試練・三象共鳴',
    ruleTag: '炎・水・風のみ', ruleDesc: '炎・水・風属性の仲間のみで編成すること',
    rewardLabel: '扉の鍵×4・星晶×40', scale: 1.78, rewardKey: 'doorKey', qty: 4,
    enemies: ['e_iron_sentry', 'e_clock_drone', 'b_omega_titan'],
    check: (slots) => {
      const allowed = new Set(['fire', 'water', 'wind']);
      const bad = slots.filter((id) => id && !allowed.has(CHARACTER_MAP[id]?.element));
      return bad.length === 0 ? { ok: true } : { ok: false, reason: `炎/水/風以外の仲間（${CHARACTER_MAP[bad[0]].name}等）を外してください` };
    }
  },
  {
    id: 'tr_keepsake', name: '愛用試練・異種混成',
    ruleTag: '種族重複不可', ruleDesc: '同じ種族の仲間を2体以上入れないこと',
    rewardLabel: '愛用素材×18・星鉄×55', scale: 1.60, rewardKey: 'keepsakeMat', qty: 18,
    enemies: ['e_ash_knight', 'e_shadow_mage', 'e_silver_stag'],
    check: (slots) => {
      const seen = new Set();
      for (const id of slots) {
        if (!id) continue;
        const race = CHARACTER_MAP[id]?.race;
        if (seen.has(race)) return { ok: false, reason: '同一種族が重複しています（各種族1体まで）' };
        seen.add(race);
      }
      return { ok: true };
    }
  },
  {
    id: 'tr_dummy', name: 'DPS測定木人',
    ruleTag: '制限なし', ruleDesc: '30秒間で部隊の火力・内訳を自由に計測',
    rewardLabel: '30秒火力検証', scale: 1.0, isDummy: true,
    enemies: ['e_iron_sentry'],
    check: () => ({ ok: true })
  }
];

export function validateTrainingParty(courseId, slots) {
  const c = TRAINING_COURSES.find((t) => t.id === courseId) || TRAINING_COURSES[0];
  const active = (slots || []).filter(Boolean);
  if (active.length === 0) return { ok: false, reason: '出撃する仲間を1体以上編成してください' };
  return c.check ? c.check(slots) : { ok: true };
}

export function buildAutoTrainingParty(courseId, state) {
  const owned = sortCharacters(Object.keys(state.roster).map((id) => CHARACTER_MAP[id]));
  let pool = [...owned];
  let maxCount = 6;
  let frontOnly = false;

  if (courseId === 'tr_engrave') {
    maxCount = 3;
  } else if (courseId === 'tr_crest') {
    pool = pool.filter((c) => !['SSR', 'UR'].includes(c.rarity));
  } else if (courseId === 'tr_vein') {
    pool = pool.filter((c) => c.role !== 'healer');
  } else if (courseId === 'tr_tattoo') {
    maxCount = 3;
    frontOnly = true;
  } else if (courseId === 'tr_door') {
    pool = pool.filter((c) => ['fire', 'water', 'wind'].includes(c.element));
  } else if (courseId === 'tr_keepsake') {
    const usedRaces = new Set();
    pool = pool.filter((c) => {
      if (usedRaces.has(c.race)) return false;
      usedRaces.add(c.race);
      return true;
    });
  }

  const picked = pool.slice(0, maxCount).map((c) => c.id);
  if (picked.length === 0) return null;
  picked.sort((a, b) => (CHARACTER_MAP[a].role === 'tank' ? 0 : 1) - (CHARACTER_MAP[b].role === 'tank' ? 0 : 1));
  const slots = [null, null, null, null, null, null];
  picked.forEach((id, i) => {
    slots[frontOnly ? i : i] = id;
  });
  return slots;
}

export function buildTrainingEncounter(courseId) {
  const c = TRAINING_COURSES.find((t) => t.id === courseId) || TRAINING_COURSES[0];
  if (c.isDummy) {
    return {
      mode: 'training',
      isDummy: true,
      courseId: c.id,
      title: 'DPS測定木人（30秒）',
      subtitle: '編成・火力検証',
      waves: [[{ id: 'e_iron_sentry', slot: 1, scale: 1.0, isDummy: true }]],
      qualityBoost: 1.0,
      rewards: { gold: 80, gems: 10 }
    };
  }
  const waves = [
    [
      { id: c.enemies[0], slot: 0, scale: c.scale * 0.85 },
      { id: c.enemies[1], slot: 1, scale: c.scale * 0.90 },
      { id: c.enemies[0], slot: 2, scale: c.scale * 0.85 }
    ],
    [
      { id: c.enemies[1], slot: 0, scale: c.scale * 1.02 },
      { id: c.enemies[2], slot: 1, scale: c.scale * 1.10 },
      { id: c.enemies[1], slot: 2, scale: c.scale * 1.02 }
    ]
  ];
  const rewards = {
    gold: Math.round(320 * c.scale),
    gems: c.id === 'tr_door' ? 40 : 25,
    forgeDust: c.id === 'tr_keepsake' ? 55 : 22,
    [c.rewardKey]: c.qty
  };
  if (c.id === 'tr_tattoo') rewards.keepsakeMat = 10;
  return {
    mode: 'training',
    courseId: c.id,
    title: c.name,
    subtitle: `制限:${c.ruleTag}`,
    waves,
    qualityBoost: 1.0,
    rewards
  };
}

// ===== 5. 総力戦（複数部隊リレー戦・総力戦限定キャラ＆証交換） =====
export const ASSAULT_OPERATIONS = [
  {
    id: 'assault_1', name: '総力戦Ⅰ・紅黒戦線', squadCount: 2, scale: 1.35,
    desc: '2部隊連続出撃！先鋒軍と紅蓮古竜を突破せよ。',
    firstClearReward: { type: 'char', id: 'gilgas', label: '初回制圧: SSR ギルガス加入' },
    tokenReward: 95,
    phases: [
      { title: '第1戦線・先遣軍', bossId: 'b_behemoth_king', escorts: ['e_gale_archer', 'e_ash_knight'] },
      { title: '第2戦線・紅蓮本陣', bossId: 'b_crimson_wyrm', escorts: ['e_ember_drake', 'e_sun_warden'] }
    ]
  },
  {
    id: 'assault_2', name: '総力戦Ⅱ・機神要塞', squadCount: 3, scale: 2.35,
    desc: '3部隊総動員！海魔・機神・審判神の三連決戦。',
    firstClearReward: { type: 'char', id: 'agist', label: '初回制圧: SSR アギスト加入' },
    tokenReward: 165,
    phases: [
      { title: '第1戦線・氷海防壁', bossId: 'b_abyss_kraken', escorts: ['e_ice_ogre', 'e_tide_spirit'] },
      { title: '第2戦線・機動要塞', bossId: 'b_omega_titan', escorts: ['e_iron_sentry', 'e_clock_drone'] },
      { title: '第3戦線・白昼神域', bossId: 'b_solar_archon', escorts: ['e_sun_warden', 'e_prism_golem'] }
    ]
  },
  {
    id: 'assault_3', name: '総力戦Ⅲ・鏡界皇帝軍', squadCount: 3, scale: 3.70,
    desc: '最高難度3部隊リレー！蝕王と鏡界皇帝を撃破せよ。',
    firstClearReward: { type: 'char', id: 'cain', label: '初回制圧: UR カイン加入' },
    tokenReward: 260,
    phases: [
      { title: '第1戦線・嵐妃の翼', bossId: 'b_tempest_queen', escorts: ['e_gale_wolf', 'e_sylvan_imp'] },
      { title: '第2戦線・黒蝕の深淵', bossId: 'b_eclipse_lord', escorts: ['e_shadow_mage', 'e_void_serpent'] },
      { title: '第3戦線・鏡界玉座', bossId: 'b_mirror_emperor', escorts: ['e_iron_sentry', 'e_abyss_imp'] }
    ]
  }
];

export const ASSAULT_SHOP = [
  { id: 'as_gilgas', type: 'charOrShard', targetId: 'gilgas', qty: 20, cost: 120, label: 'ギルガス解放/欠片×20' },
  { id: 'as_agist', type: 'charOrShard', targetId: 'agist', qty: 20, cost: 140, label: 'アギスト解放/欠片×20' },
  { id: 'as_cain', type: 'charOrShard', targetId: 'cain', qty: 20, cost: 220, label: 'カイン解放/欠片×20' },
  { id: 'as_valka', type: 'charOrShard', targetId: 'valka', qty: 20, cost: 240, label: 'ヴァルカ解放/欠片×20' },
  { id: 'as_pet_aegis', type: 'pet', targetId: 'p_aegis_core', cost: 160, label: 'SSRペット イージス球' },
  { id: 'as_pet_abyss', type: 'pet', targetId: 'p_eclipse_dragon', cost: 280, label: 'URペット アビスワーム' }
];

export function buildAssaultEncounter(opId, phaseIdx = 0) {
  const op = ASSAULT_OPERATIONS.find((o) => o.id === opId) || ASSAULT_OPERATIONS[0];
  const ph = op.phases[Math.max(0, Math.min(op.phases.length - 1, phaseIdx))];
  const phScale = op.scale * (0.92 + phaseIdx * 0.14);
  const waves = [
    [
      { id: ph.escorts[0], slot: 0, scale: phScale * 0.88 },
      { id: ph.escorts[1], slot: 1, scale: phScale * 0.92 },
      { id: ph.escorts[0], slot: 2, scale: phScale * 0.88 }
    ],
    [
      { id: ph.bossId, slot: 1, scale: phScale * 1.24 },
      { id: ph.escorts[1], slot: 4, scale: phScale * 0.96 }
    ]
  ];
  return {
    mode: 'assault',
    opId: op.id,
    phaseIdx,
    totalPhases: op.phases.length,
    title: `${op.name} (${phaseIdx + 1}/${op.phases.length})`,
    subtitle: ph.title,
    waves,
    qualityBoost: 2.2 + phaseIdx * 0.8,
    rewards: {
      gold: Math.round(460 * phScale),
      gems: 75 + phaseIdx * 40,
      assaultToken: Math.round(op.tokenReward / op.phases.length),
      doorKey: 1,
      veinMat: 10,
      equipDropChance: 0.90,
      equipPool: 'raid'
    }
  };
}
