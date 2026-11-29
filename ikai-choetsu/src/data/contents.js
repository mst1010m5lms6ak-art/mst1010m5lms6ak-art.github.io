// やり込み5コンテンツ（塔100F制×3章・レイド・闘技場1000000位〜1位PvE・特殊訓練場+DPS木人・総力戦3部隊リレー）
import { ENEMIES } from './enemies.js';

const NORMAL_ENEMIES = ENEMIES.filter((e) => !e.isBoss);
const BOSS_ENEMIES = ENEMIES.filter((e) => e.isBoss);

// 決定的擬似乱数（毎回同じ階で同じ構成になる再現性）
function seeded(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (Math.imul(1664525, s) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ===== 1. 塔（100F完結 × Ⅰ/Ⅱ/Ⅲ… 無限階層ではない） =====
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
    title: `${tower.roman}・${f}F`,
    subtitle: isMajorBoss ? '階層守護ボス戦' : isMidBoss ? '精鋭戦列' : '尖塔進軍',
    towerId: tower.id,
    floor: f,
    waves,
    qualityBoost: Math.min(3.5, 1 + f * 0.02 + (tower.basePower - 1) * 0.5),
    rewards: {
      gold: Math.round(140 * scale),
      gems: isMajorBoss ? 180 : isMidBoss ? 80 : 35,
      engraveMat: Math.round(4 + f * 0.25),
      equipDropChance: isMajorBoss ? 1.0 : isMidBoss ? 0.85 : 0.45,
      equipPool: 'standard'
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

// ===== 3. 闘技場（1,000,000位からスタート・完全PvE試練隊・闘技場限定キャラ＆装備） =====
export const ARENA_MILESTONES = [
  { rank: 500000, type: 'char', id: 'crow', label: '500,000位: SR クロウ加入' },
  { rank: 300000, type: 'pet', id: 'p_lumen_wisp', label: '300,000位: SRペット ルミナス' },
  { rank: 100000, type: 'char', id: 'leon', label: '100,000位: SR レオン加入' },
  { rank: 50000, type: 'pet', id: 'p_valkyrie_doll', label: '50,000位: SSRペット ミネルヴァ' },
  { rank: 10000, type: 'char', id: 'shion', label: '10,000位: SSR シオン加入' },
  { rank: 1000, type: 'char', id: 'asuka', label: '1,000位: UR アスカ加入' },
  { rank: 1, type: 'gems', qty: 3000, label: '1位制覇: 星晶×3,000＋神工覇王剣' }
];

export const ARENA_SHOP = [
  { id: 'shop_crow', type: 'shard', targetId: 'crow', qty: 15, cost: 80, label: 'クロウの欠片×15' },
  { id: 'shop_leon', type: 'shard', targetId: 'leon', qty: 15, cost: 100, label: 'レオンの欠片×15' },
  { id: 'shop_shion', type: 'shard', targetId: 'shion', qty: 15, cost: 160, label: 'シオンの欠片×15' },
  { id: 'shop_asuka', type: 'shard', targetId: 'asuka', qty: 15, cost: 240, label: 'アスカの欠片×15' },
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
  // 3段階の挑戦先（堅実・好敵手・格上大躍進）を生成
  const tiers = [
    { key: 'safe', label: '堅実挑戦', jumpFrac: 0.22, powerBias: 0.94 },
    { key: 'mid', label: '好敵手戦', jumpFrac: 0.42, powerBias: 1.05 },
    { key: 'bold', label: '格上躍進', jumpFrac: 0.65, powerBias: 1.18 }
  ];
  return tiers.map((t, i) => {
    let targetRank;
    if (currentRank <= 1) {
      targetRank = 1;
    } else if (currentRank <= 10) {
      targetRank = Math.max(1, currentRank - (i + 1));
    } else if (currentRank <= 100) {
      targetRank = Math.max(1, currentRank - Math.max(2, Math.round(currentRank * (0.14 + i * 0.14))));
    } else {
      targetRank = Math.max(1, Math.round(currentRank * (1 - t.jumpFrac)));
    }
    const progress = 1 - Math.log10(Math.max(1, targetRank)) / 6; // 0 (1,000,000) -> 1 (1位)
    const scale = (0.72 + Math.pow(progress, 1.55) * 4.4) * t.powerBias;
    const rng = seeded(targetRank * 19 + i * 101);
    const titleIdx = Math.min(ARENA_SQUAD_TITLES.length - 1, Math.floor(progress * ARENA_SQUAD_TITLES.length));
    const count = progress < 0.2 ? 3 : progress < 0.5 ? 4 : 5;
    const members = Array.from({ length: count }, (_, idx) => {
      const useBoss = targetRank <= 1000 && idx === 1;
      const pool = useBoss ? BOSS_ENEMIES : NORMAL_ENEMIES;
      return { id: pool[Math.floor(rng() * pool.length)].id, slot: idx, scale: scale * (useBoss ? 0.95 : 1.0) };
    });
    return {
      key: t.key,
      label: t.label,
      squadName: ARENA_SQUAD_TITLES[titleIdx],
      targetRank,
      scale,
      members,
      medalReward: Math.round(30 + progress * 120 + i * 15)
    };
  });
}

export function buildArenaEncounter(opponent) {
  return {
    mode: 'arena',
    title: `闘技場 ${opponent.targetRank.toLocaleString('en-US')}位戦`,
    subtitle: opponent.squadName,
    targetRank: opponent.targetRank,
    waves: [opponent.members],
    qualityBoost: 1.2 + (1 - Math.log10(Math.max(1, opponent.targetRank)) / 6) * 2.8,
    rewards: {
      gold: Math.round(240 * opponent.scale),
      gems: 45,
      arenaMedal: opponent.medalReward,
      equipDropChance: 0.65,
      equipPool: 'arena'
    }
  };
}

// ===== 4. 特殊訓練場（5育成素材コース＋DPS測定木人） =====
export const TRAINING_COURSES = [
  { id: 'tr_engrave', name: '刻印の試練', rewardLabel: '刻印石', scale: 0.98, rewardKey: 'engraveMat', qty: 18, enemies: ['e_ash_knight', 'e_ember_drake', 'e_gale_wolf'] },
  { id: 'tr_crest', name: '紋章の試練', rewardLabel: '紋章片', scale: 1.22, rewardKey: 'crestMat', qty: 16, enemies: ['e_ice_ogre', 'e_aqua_hound', 'e_sun_warden'] },
  { id: 'tr_vein', name: '聖脈の試練', rewardLabel: '聖脈露', scale: 1.48, rewardKey: 'veinMat', qty: 14, enemies: ['e_sylvan_imp', 'e_prism_golem', 'e_silver_stag'] },
  { id: 'tr_tattoo', name: '刺青の試練', rewardLabel: '朱墨・愛用素材', scale: 1.72, rewardKey: 'tattooMat', qty: 12, enemies: ['e_shadow_mage', 'e_abyss_imp', 'e_void_serpent'] },
  { id: 'tr_door', name: '扉と欠片の試練', rewardLabel: '扉の鍵・星晶', scale: 2.08, rewardKey: 'doorKey', qty: 3, enemies: ['e_iron_sentry', 'e_clock_drone', 'b_omega_titan'] },
  { id: 'tr_dummy', name: 'DPS測定木人', rewardLabel: '30秒火力検証', scale: 1.0, isDummy: true, enemies: ['e_iron_sentry'] }
];

export function buildTrainingEncounter(courseId) {
  const c = TRAINING_COURSES.find((t) => t.id === courseId) || TRAINING_COURSES[0];
  if (c.isDummy) {
    return {
      mode: 'training',
      isDummy: true,
      courseId: c.id,
      title: 'DPS測定木人（30秒）',
      subtitle: '編成・ビルド火力比較',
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
  return {
    mode: 'training',
    courseId: c.id,
    title: c.name,
    subtitle: c.rewardLabel,
    waves,
    qualityBoost: 1.15,
    rewards: {
      gold: Math.round(280 * c.scale),
      gems: 25,
      [c.rewardKey]: c.qty,
      keepsakeMat: c.id === 'tr_tattoo' ? 12 : 4,
      equipDropChance: 0.40,
      equipPool: 'standard'
    }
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
