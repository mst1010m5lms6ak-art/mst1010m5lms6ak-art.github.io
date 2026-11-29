// ゲーム状態管理・初回スタート構築・召喚/スカウト・ハクスラドロップ・工房・自動分解・オフライン探索・マイルストーン
import { CHARACTERS, CHARACTER_MAP } from '../config/characters.js';
import {
  EQUIP_BASE_TYPES, EQUIP_PREFIXES, SUBSTAT_POOL, UNIQUE_EQUIPS, UNIQUE_EQUIP_MAP,
  PETS, PET_MAP, GENERIC_ABILITIES, ENGRAVE_TYPES, CREST_SETS, TATTOOS,
} from '../config/items.js';
import {
  GAME_LIMITS, RARITIES, RARITY_MAP, compareCharacters,
} from '../config/constants.js';
import { ENEMIES, OVERLORDS, REALMS, TRIALS } from '../config/enemies.js';
import { clampInt } from '../security/sanitize.js';
import { SecureStorageAdapter } from '../security/cryptoStorage.js';
import { computeCharacterStats } from './progression.js';

let uidSeq = Date.now() % 1000000;
function nextUid(prefix) {
  uidSeq += 1;
  return `${prefix}_${uidSeq.toString(36)}_${Math.floor(Math.random() * 1296).toString(36)}`;
}

function randItem(arr) {
  return arr[Math.floor(Math.random() * arr.length)];
}

function randRange(min, max, isPct) {
  const v = min + Math.random() * (max - min);
  return isPct ? Number(v.toFixed(3)) : Math.round(v);
}

export function createOwnedChar(charId) {
  return {
    id: charId,
    level: 1,
    exp: 0,
    awaken: 0,
    shards: 0,
    ai: 'standard',
    equips: { weapon: null, armor: null, accessory: null, pet: null },
    belovedUnlocked: false,
    belovedLevel: 0,
    genericAbilities: [null, null],
    engravings: [null, null, null],
    crests: [null, null, null, null],
    tattooId: null,
    starVeinPicks: ['a', 'a', 'a'],
    soulExp: 0,
    history: { damage: 0, taken: 0, healed: 0, ccCount: 0, battles: 0 },
  };
}

export function rollRarity(tier = 1, boostPct = 0) {
  const r = Math.random() * 100;
  const b = boostPct * 0.25;
  const mythCut = Math.min(28, Math.max(0, (tier - 2) * 3.5 + b * 0.45));
  const epicCut = mythCut + Math.min(35, Math.max(4, tier * 5.2 + b * 0.6));
  const rareCut = epicCut + Math.min(36, 18 + tier * 3.5);
  const goodCut = rareCut + 30;
  if (r < mythCut) return 'myth';
  if (r < epicCut) return 'epic';
  if (r < rareCut) return 'rare';
  if (r < goodCut) return 'good';
  return 'common';
}

export function generateEquipment(tier = 1, forcedSlot = null, forcedRarity = null, boostPct = 0) {
  const slot = forcedSlot || randItem(['weapon', 'armor', 'accessory']);
  const rarity = forcedRarity || rollRarity(tier, boostPct);
  const rDef = RARITY_MAP[rarity] || RARITY_MAP.common;
  const baseDef = randItem(EQUIP_BASE_TYPES[slot]);
  const prefix = rarity === 'common' && Math.random() < 0.5 ? null : randItem(EQUIP_PREFIXES);

  const scale = rDef.mult * (1 + (tier - 1) * 0.16);
  const mainStats = {};
  for (const [k, v] of Object.entries(baseDef.base)) {
    mainStats[k] = v < 1 ? Number((v * (0.9 + rDef.mult * 0.35)).toFixed(3)) : Math.round(v * scale);
  }

  const subStats = [];
  const used = new Set();
  for (let i = 0; i < rDef.opCount; i++) {
    let pick = randItem(SUBSTAT_POOL);
    let tries = 0;
    while (used.has(pick.key) && tries < 8) {
      pick = randItem(SUBSTAT_POOL);
      tries++;
    }
    used.add(pick.key);
    const val = randRange(
      pick.min * (0.85 + tier * 0.12),
      pick.max * (0.9 + rDef.mult * 0.35 + tier * 0.12),
      pick.isPct
    );
    subStats.push({ key: pick.key, val });
  }

  return {
    uid: nextUid('eq'),
    slot,
    rarity,
    name: `${prefix ? prefix.name : ''}${baseDef.name}`,
    level: 0,
    locked: rarity === 'myth' || rarity === 'epic',
    mainStats,
    prefixBonus: prefix ? { ...prefix.bonus } : null,
    subStats,
    uniqueId: null,
  };
}

export function generateUniqueEquip(uniqueId) {
  const def = UNIQUE_EQUIP_MAP[uniqueId] || randItem(UNIQUE_EQUIPS);
  const subStats = [];
  const used = new Set();
  for (let i = 0; i < 3; i++) {
    let pick = randItem(SUBSTAT_POOL);
    let tries = 0;
    while (used.has(pick.key) && tries < 10) { pick = randItem(SUBSTAT_POOL); tries++; }
    used.add(pick.key);
    subStats.push({ key: pick.key, val: randRange(pick.min * 1.4, pick.max * 1.9, pick.isPct) });
  }
  return {
    uid: nextUid('uq'),
    slot: def.slot,
    rarity: def.rarity,
    name: def.name,
    level: 0,
    locked: true,
    mainStats: { ...def.stats },
    prefixBonus: null,
    subStats,
    uniqueId: def.id,
  };
}

export function generateEngraving(tier = 1, forcedRarity = null, boostPct = 0) {
  const type = randItem(ENGRAVE_TYPES);
  const rarity = forcedRarity || rollRarity(tier, boostPct);
  const rDef = RARITY_MAP[rarity];
  const isPct = type.mainBase < 1;
  const mainVal = isPct
    ? Number((type.mainBase * (0.85 + rDef.mult * 0.4)).toFixed(3))
    : Math.round(type.mainBase * rDef.mult * (1 + (tier - 1) * 0.15));
  const subStats = [];
  const used = new Set([type.mainKey]);
  for (let i = 0; i < Math.min(3, rDef.opCount); i++) {
    let pick = randItem(SUBSTAT_POOL);
    let tries = 0;
    while (used.has(pick.key) && tries < 10) { pick = randItem(SUBSTAT_POOL); tries++; }
    used.add(pick.key);
    subStats.push({ key: pick.key, val: randRange(pick.min * 0.75, pick.max * (0.85 + rDef.mult * 0.3), pick.isPct) });
  }
  return {
    uid: nextUid('eng'),
    typeId: type.id,
    name: type.name,
    rarity,
    level: 0,
    locked: rarity === 'myth',
    mainKey: type.mainKey,
    mainVal,
    subStats,
  };
}

export function generateCrest(tier = 1, forcedSetId = null, forcedRarity = null, boostPct = 0) {
  const setDef = forcedSetId ? CREST_SETS.find((c) => c.id === forcedSetId) || randItem(CREST_SETS) : randItem(CREST_SETS);
  const rarity = forcedRarity || rollRarity(tier, boostPct);
  const rDef = RARITY_MAP[rarity];
  const mainPool = [
    { key: 'atk', val: 28 }, { key: 'hp', val: 165 }, { key: 'def', val: 24 },
    { key: 'spd', val: 7 }, { key: 'crit', val: 0.05 }, { key: 'pen', val: 0.06 },
  ];
  const mp = randItem(mainPool);
  const mainVal = mp.val < 1
    ? Number((mp.val * (0.85 + rDef.mult * 0.38)).toFixed(3))
    : Math.round(mp.val * rDef.mult * (1 + (tier - 1) * 0.15));
  const subStats = [];
  const used = new Set([mp.key]);
  for (let i = 0; i < Math.min(2, rDef.opCount); i++) {
    let pick = randItem(SUBSTAT_POOL);
    let tries = 0;
    while (used.has(pick.key) && tries < 10) { pick = randItem(SUBSTAT_POOL); tries++; }
    used.add(pick.key);
    subStats.push({ key: pick.key, val: randRange(pick.min * 0.7, pick.max * (0.8 + rDef.mult * 0.3), pick.isPct) });
  }
  return {
    uid: nextUid('cr'),
    setId: setDef.id,
    name: setDef.name,
    rarity,
    level: 0,
    locked: rarity === 'myth',
    mainKey: mp.key,
    mainVal,
    subStats,
  };
}

export function createInitialState() {
  const now = Date.now();
  const starterIds = ['cain', 'gard', 'sylph', 'celes'];
  const roster = {};
  for (const id of starterIds) {
    roster[id] = createOwnedChar(id);
  }
  // 初期からサンプル装備・刻印・紋章・ペット・刺青・汎用アビを持たせ最初の1分で全機能を楽しめる設計
  const initEquips = [
    generateEquipment(1, 'weapon', 'rare'),
    generateEquipment(1, 'armor', 'rare'),
    generateEquipment(1, 'accessory', 'good'),
    generateEquipment(1, 'weapon', 'good'),
  ];
  const initEngs = [
    generateEngraving(1, 'rare'),
    generateEngraving(1, 'good'),
    generateEngraving(1, 'good'),
  ];
  const initCrests = [
    generateCrest(1, 'crest_inferno', 'rare'),
    generateCrest(1, 'crest_inferno', 'good'),
    generateCrest(1, 'crest_mecha', 'good'),
    generateCrest(1, 'crest_mecha', 'good'),
  ];

  // 初期メンバーへサンプル装着
  roster.cain.equips.weapon = initEquips[0].uid;
  roster.cain.equips.pet = 'pet_ember_fox';
  roster.cain.genericAbilities[0] = 'ga_keen';
  roster.cain.engravings[0] = initEngs[0].uid;
  roster.cain.crests[0] = initCrests[0].uid;
  roster.cain.crests[1] = initCrests[1].uid;

  roster.gard.equips.armor = initEquips[1].uid;
  roster.gard.genericAbilities[0] = 'ga_fortress';
  roster.gard.crests[0] = initCrests[2].uid;
  roster.gard.crests[1] = initCrests[3].uid;

  roster.sylph.equips.accessory = initEquips[2].uid;
  roster.sylph.genericAbilities[0] = 'ga_haste';

  roster.celes.equips.pet = 'pet_dew_spirit';
  roster.celes.genericAbilities[0] = 'ga_vanguard';

  const starterPets = ['pet_ember_fox', 'pet_dew_spirit'];
  const starterAbilities = ['ga_vanguard', 'ga_pierce', 'ga_fortress', 'ga_keen', 'ga_haste', 'ga_hexer'];
  const starterTattoos = ['tat_blood_snake', 'tat_silent_chain', 'tat_iron_oath'];

  return {
    version: 1,
    createdAt: now,
    lastSavedAt: now,
    lastOfflineClaimAt: now,
    currencies: {
      crystal: 1200,      // 初回10連(900)＋余裕あり
      gold: 3500,         // 強化・再鍛造用
      expPool: 1800,      // キャラ経験値プール
      seals: 12,          // 確定スカウト1人分(10)＋余裕
      dust: 160,          // 鍛造・再鍛造の星屑
      overlordCore: 3,    // 愛用品解放・昇華核
      summonPoints: 0,    // 召喚交換ポイント
      pityCount: 0,       // 天井カウント(50)
    },
    roster,
    party: {
      slots: ['gard', 'cain', 'sylph', 'celes'], // 0,1=前衛 / 2,3=後衛
      formationId: 'balanced',
    },
    presets: [
      { name: '均衡標準', slots: ['gard', 'cain', 'sylph', 'celes'], formationId: 'balanced' },
      { name: '周回速攻', slots: ['gard', 'cain', 'sylph', 'celes'], formationId: 'gale_assault' },
      { name: '覇者対抗', slots: ['gard', 'cain', 'sylph', 'celes'], formationId: 'iron_wedge' },
      { name: '編成四', slots: ['gard', 'cain', 'sylph', 'celes'], formationId: 'astral_ring' },
      { name: '編成五', slots: ['gard', 'cain', 'sylph', 'celes'], formationId: 'sanctuary' },
    ],
    inventory: {
      equips: initEquips,
      engravings: initEngs,
      crests: initCrests,
      pets: starterPets,
      abilities: starterAbilities,
      tattoos: starterTattoos,
    },
    progress: {
      clearedStages: [],
      clearedOverlords: {}, // { ov_valga: ['normal'] }
      clearedTrials: [],
      fivePillarsCleared: false,
      totalBattles: 0,
      totalWins: 0,
      simRecords: {}, // { sim_single: { dps, totalDmg, breaks } }
    },
    codex: {
      seenChars: [...starterIds],
      seenEnemies: [],
      seenPets: [...starterPets],
      seenUniques: [],
      seenBeloved: [],
      claimedMilestones: [],
    },
    settings: {
      speed: 1,
      autoRepeat: false,
      autoRepeatTarget: 10,
      autoScrapMaxRarity: 'none', // 'none' | 'common' | 'good' | 'rare'
      powerSave: false,
      handedness: 'right', // 'right' | 'left'
      muted: false,
      volume: 0.35,
      pickupElement: 'all',
      activeShackles: [],
    },
    ui: {
      selectedStageId: '1-1',
      selectedMode: 'realm', // 'realm' | 'overlord' | 'trial' | 'pillars' | 'sim'
      selectedOverlordId: 'ov_valga',
      selectedOverlordTier: 'normal',
      selectedTrialId: 'tr_fire',
      selectedSimId: 'sim_single',
      selectedCharId: 'cain',
    },
  };
}

/**
 * 読み込んだセーブデータを厳密スキーマ検証・サニタイズして安全復元
 */
export function sanitizeLoadedState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;

  const s = base;
  s.createdAt = clampInt(raw.createdAt, 0, Date.now() + 86400000, base.createdAt);
  s.lastSavedAt = clampInt(raw.lastSavedAt, 0, Date.now() + 86400000, Date.now());
  s.lastOfflineClaimAt = clampInt(raw.lastOfflineClaimAt, 0, Date.now(), Date.now());

  if (raw.currencies && typeof raw.currencies === 'object') {
    s.currencies.crystal = clampInt(raw.currencies.crystal, 0, 99999999, 1200);
    s.currencies.gold = clampInt(raw.currencies.gold, 0, 999999999, 3500);
    s.currencies.expPool = clampInt(raw.currencies.expPool, 0, 999999999, 1800);
    s.currencies.seals = clampInt(raw.currencies.seals, 0, 99999, 12);
    s.currencies.dust = clampInt(raw.currencies.dust, 0, 9999999, 160);
    s.currencies.overlordCore = clampInt(raw.currencies.overlordCore, 0, 99999, 3);
    s.currencies.summonPoints = clampInt(raw.currencies.summonPoints, 0, 99999, 0);
    s.currencies.pityCount = clampInt(raw.currencies.pityCount, 0, GAME_LIMITS.PITY_COUNT, 0);
  }

  if (raw.roster && typeof raw.roster === 'object') {
    const cleanRoster = {};
    for (const [id, val] of Object.entries(raw.roster)) {
      if (!CHARACTER_MAP[id] || !val || typeof val !== 'object') continue;
      const c = createOwnedChar(id);
      c.level = clampInt(val.level, 1, GAME_LIMITS.MAX_LEVEL, 1);
      c.exp = clampInt(val.exp, 0, 9999999, 0);
      c.awaken = clampInt(val.awaken, 0, GAME_LIMITS.MAX_AWAKEN, 0);
      c.shards = clampInt(val.shards, 0, 9999, 0);
      c.ai = typeof val.ai === 'string' ? val.ai : 'standard';
      c.equips = {
        weapon: typeof val.equips?.weapon === 'string' ? val.equips.weapon : null,
        armor: typeof val.equips?.armor === 'string' ? val.equips.armor : null,
        accessory: typeof val.equips?.accessory === 'string' ? val.equips.accessory : null,
        pet: typeof val.equips?.pet === 'string' && PET_MAP[val.equips.pet] ? val.equips.pet : null,
      };
      c.belovedUnlocked = Boolean(val.belovedUnlocked);
      c.belovedLevel = clampInt(val.belovedLevel, 0, GAME_LIMITS.MAX_RELIC_LEVEL, 0);
      c.genericAbilities = Array.isArray(val.genericAbilities)
        ? [val.genericAbilities[0] || null, val.genericAbilities[1] || null]
        : [null, null];
      c.engravings = Array.isArray(val.engravings)
        ? [val.engravings[0] || null, val.engravings[1] || null, val.engravings[2] || null]
        : [null, null, null];
      c.crests = Array.isArray(val.crests)
        ? [val.crests[0] || null, val.crests[1] || null, val.crests[2] || null, val.crests[3] || null]
        : [null, null, null, null];
      c.tattooId = typeof val.tattooId === 'string' ? val.tattooId : null;
      c.starVeinPicks = Array.isArray(val.starVeinPicks) && val.starVeinPicks.length === 3
        ? val.starVeinPicks.map((p) => (p === 'b' ? 'b' : 'a'))
        : ['a', 'a', 'a'];
      c.soulExp = clampInt(val.soulExp, 0, 9999999, 0);
      c.history = {
        damage: clampInt(val.history?.damage, 0, 999999999, 0),
        taken: clampInt(val.history?.taken, 0, 999999999, 0),
        healed: clampInt(val.history?.healed, 0, 999999999, 0),
        ccCount: clampInt(val.history?.ccCount, 0, 9999999, 0),
        battles: clampInt(val.history?.battles, 0, 9999999, 0),
      };
      cleanRoster[id] = c;
    }
    if (Object.keys(cleanRoster).length > 0) s.roster = cleanRoster;
  }

  if (raw.party && Array.isArray(raw.party.slots)) {
    s.party.slots = [0, 1, 2, 3].map((i) => {
      const id = raw.party.slots[i];
      return id && s.roster[id] ? id : null;
    });
    if (!s.party.slots.some(Boolean)) {
      s.party.slots[0] = Object.keys(s.roster)[0];
    }
    s.party.formationId = typeof raw.party.formationId === 'string' ? raw.party.formationId : 'balanced';
  }

  if (Array.isArray(raw.presets) && raw.presets.length === 5) {
    s.presets = raw.presets.map((p, idx) => ({
      name: typeof p?.name === 'string' ? p.name.slice(0, 10) : `編成${idx + 1}`,
      slots: Array.isArray(p?.slots) ? [0, 1, 2, 3].map((i) => (p.slots[i] && s.roster[p.slots[i]] ? p.slots[i] : null)) : [...s.party.slots],
      formationId: typeof p?.formationId === 'string' ? p.formationId : 'balanced',
    }));
  }

  if (raw.inventory && typeof raw.inventory === 'object') {
    if (Array.isArray(raw.inventory.equips)) s.inventory.equips = raw.inventory.equips.slice(0, GAME_LIMITS.MAX_INVENTORY_EQUIP);
    if (Array.isArray(raw.inventory.engravings)) s.inventory.engravings = raw.inventory.engravings.slice(0, GAME_LIMITS.MAX_INVENTORY_ENGRAVE);
    if (Array.isArray(raw.inventory.crests)) s.inventory.crests = raw.inventory.crests.slice(0, GAME_LIMITS.MAX_INVENTORY_CREST);
    if (Array.isArray(raw.inventory.pets)) s.inventory.pets = [...new Set(raw.inventory.pets.filter((id) => PET_MAP[id]))];
    if (Array.isArray(raw.inventory.abilities)) s.inventory.abilities = [...new Set(raw.inventory.abilities)];
    if (Array.isArray(raw.inventory.tattoos)) s.inventory.tattoos = [...new Set(raw.inventory.tattoos)];
  }

  if (raw.progress && typeof raw.progress === 'object') {
    if (Array.isArray(raw.progress.clearedStages)) s.progress.clearedStages = [...new Set(raw.progress.clearedStages)];
    if (raw.progress.clearedOverlords && typeof raw.progress.clearedOverlords === 'object') s.progress.clearedOverlords = raw.progress.clearedOverlords;
    if (Array.isArray(raw.progress.clearedTrials)) s.progress.clearedTrials = [...new Set(raw.progress.clearedTrials)];
    s.progress.fivePillarsCleared = Boolean(raw.progress.fivePillarsCleared);
    s.progress.totalBattles = clampInt(raw.progress.totalBattles, 0, 9999999, 0);
    s.progress.totalWins = clampInt(raw.progress.totalWins, 0, 9999999, 0);
    if (raw.progress.simRecords && typeof raw.progress.simRecords === 'object') s.progress.simRecords = raw.progress.simRecords;
  }

  if (raw.codex && typeof raw.codex === 'object') {
    for (const k of ['seenChars', 'seenEnemies', 'seenPets', 'seenUniques', 'seenBeloved', 'claimedMilestones']) {
      if (Array.isArray(raw.codex[k])) s.codex[k] = [...new Set(raw.codex[k])];
    }
  }

  if (raw.settings && typeof raw.settings === 'object') {
    s.settings.speed = [1, 2, 4].includes(raw.settings.speed) ? raw.settings.speed : 1;
    s.settings.autoRepeat = Boolean(raw.settings.autoRepeat);
    s.settings.autoRepeatTarget = clampInt(raw.settings.autoRepeatTarget, 1, 99, 10);
    s.settings.autoScrapMaxRarity = ['none', 'common', 'good', 'rare'].includes(raw.settings.autoScrapMaxRarity) ? raw.settings.autoScrapMaxRarity : 'none';
    s.settings.powerSave = Boolean(raw.settings.powerSave);
    s.settings.handedness = raw.settings.handedness === 'left' ? 'left' : 'right';
    s.settings.muted = Boolean(raw.settings.muted);
    s.settings.volume = Number.isFinite(raw.settings.volume) ? Math.max(0, Math.min(1, raw.settings.volume)) : 0.35;
    s.settings.pickupElement = typeof raw.settings.pickupElement === 'string' ? raw.settings.pickupElement : 'all';
    s.settings.activeShackles = Array.isArray(raw.settings.activeShackles) ? [...new Set(raw.settings.activeShackles)] : [];
  }

  if (raw.ui && typeof raw.ui === 'object') {
    if (typeof raw.ui.selectedStageId === 'string') s.ui.selectedStageId = raw.ui.selectedStageId;
    if (typeof raw.ui.selectedMode === 'string') s.ui.selectedMode = raw.ui.selectedMode;
    if (typeof raw.ui.selectedOverlordId === 'string') s.ui.selectedOverlordId = raw.ui.selectedOverlordId;
    if (typeof raw.ui.selectedOverlordTier === 'string') s.ui.selectedOverlordTier = raw.ui.selectedOverlordTier;
    if (typeof raw.ui.selectedTrialId === 'string') s.ui.selectedTrialId = raw.ui.selectedTrialId;
    if (typeof raw.ui.selectedSimId === 'string') s.ui.selectedSimId = raw.ui.selectedSimId;
    if (raw.ui.selectedCharId && s.roster[raw.ui.selectedCharId]) s.ui.selectedCharId = raw.ui.selectedCharId;
  }

  return s;
}

// 収集マイルストーン定義（図鑑やり込み目標）
export const CODEX_MILESTONES = [
  { id: 'ms_char_8', label: '仲間8体収集', check: (s) => Object.keys(s.roster).length >= 8, reward: { crystal: 400, seals: 5 } },
  { id: 'ms_char_16', label: '仲間16体収集', check: (s) => Object.keys(s.roster).length >= 16, reward: { crystal: 700, seals: 8 } },
  { id: 'ms_char_24', label: '全24体完全収集', check: (s) => Object.keys(s.roster).length >= 24, reward: { crystal: 1500, overlordCore: 10 } },
  { id: 'ms_pet_6', label: 'ペット6種収集', check: (s) => s.inventory.pets.length >= 6, reward: { crystal: 400, dust: 250 } },
  { id: 'ms_pet_12', label: '全12ペット完全収集', check: (s) => s.inventory.pets.length >= 12, reward: { crystal: 1000, overlordCore: 6 } },
  { id: 'ms_uq_4', label: 'ユニーク装備4種発見', check: (s) => s.codex.seenUniques.length >= 4, reward: { crystal: 500, dust: 300 } },
  { id: 'ms_uq_10', label: 'ユニーク装備10種発見', check: (s) => s.codex.seenUniques.length >= 10, reward: { crystal: 1200, overlordCore: 8 } },
  { id: 'ms_stage_15', label: '本編15ステージ踏破', check: (s) => s.progress.clearedStages.length >= 15, reward: { crystal: 600, seals: 6 } },
  { id: 'ms_stage_30', label: '全6領域30戦踏破', check: (s) => s.progress.clearedStages.length >= 30, reward: { crystal: 1400, seals: 10 } },
  { id: 'ms_trial_6', label: '制約試練6種制覇', check: (s) => s.progress.clearedTrials.length >= 6, reward: { crystal: 800, overlordCore: 5 } },
  { id: 'ms_ov_8', label: '覇者8体全員撃破', check: (s) => Object.keys(s.progress.clearedOverlords).length >= 8, reward: { crystal: 1200, overlordCore: 8 } },
  { id: 'ms_pillars', label: '五柱の儀 制覇', check: (s) => s.progress.fivePillarsCleared, reward: { crystal: 1500, seals: 10 } },
];

/**
 * 状態変更と自動暗号化保存を統括するストア
 */
export class GameStore {
  constructor() {
    this.state = createInitialState();
    this.listeners = new Set();
    this.saveTimer = null;
    this.tamperWarning = false;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(reason = 'update') {
    for (const fn of this.listeners) {
      fn(this.state, reason);
    }
  }

  scheduleSave() {
    this.state.lastSavedAt = Date.now();
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      this.saveNow();
    }, 350);
  }

  async saveNow() {
    this.state.lastSavedAt = Date.now();
    try {
      await SecureStorageAdapter.saveState(this.state);
    } catch {
      // ignore
    }
  }

  async init() {
    await SecureStorageAdapter.requestPersistence();
    const { data, tamperDetected } = await SecureStorageAdapter.loadState();
    this.tamperWarning = tamperDetected;
    if (data) {
      this.state = sanitizeLoadedState(data);
    } else {
      this.state = createInitialState();
      await this.saveNow();
    }
    this.emit('init');
    return { loaded: Boolean(data), tamperDetected };
  }

  /**
   * 全キャラ一覧を必須ルール（属性→種族→ロール→五十音）の4段ソートで返す
   */
  getSortedRosterDefs(onlyOwned = false) {
    const list = onlyOwned
      ? CHARACTERS.filter((c) => Boolean(this.state.roster[c.id]))
      : [...CHARACTERS];
    return [...list].sort(compareCharacters);
  }

  getEquippedOwner(kind, uidOrId) {
    for (const c of Object.values(this.state.roster)) {
      if (kind === 'equip') {
        if (c.equips.weapon === uidOrId || c.equips.armor === uidOrId || c.equips.accessory === uidOrId) return c.id;
      } else if (kind === 'pet') {
        if (c.equips.pet === uidOrId) return c.id;
      } else if (kind === 'engrave') {
        if (c.engravings.includes(uidOrId)) return c.id;
      } else if (kind === 'crest') {
        if (c.crests.includes(uidOrId)) return c.id;
      }
    }
    return null;
  }

  // --- 編成操作（D&D・タップ両対応） ---
  assignPartySlot(slotIdx, charId) {
    if (slotIdx < 0 || slotIdx > 3) return false;
    if (charId && !this.state.roster[charId]) return false;
    const slots = this.state.party.slots;
    if (!charId) {
      // 最低1人はパーティに残す
      const others = slots.filter((id, i) => i !== slotIdx && Boolean(id));
      if (others.length === 0) return false;
      slots[slotIdx] = null;
    } else {
      const existingIdx = slots.indexOf(charId);
      if (existingIdx !== -1 && existingIdx !== slotIdx) {
        // 既に編成中ならスワップ
        const prev = slots[slotIdx];
        slots[slotIdx] = charId;
        slots[existingIdx] = prev;
      } else {
        slots[slotIdx] = charId;
      }
    }
    this.scheduleSave();
    this.emit('party');
    return true;
  }

  setFormation(formationId) {
    this.state.party.formationId = formationId;
    this.scheduleSave();
    this.emit('party');
  }

  setCharAI(charId, aiId) {
    if (!this.state.roster[charId]) return;
    this.state.roster[charId].ai = aiId;
    this.scheduleSave();
    this.emit('char');
  }

  savePreset(idx, customName = null) {
    if (idx < 0 || idx >= GAME_LIMITS.MAX_PRESETS) return;
    this.state.presets[idx].slots = [...this.state.party.slots];
    this.state.presets[idx].formationId = this.state.party.formationId;
    if (typeof customName === 'string' && customName.trim().length > 0) {
      this.state.presets[idx].name = customName.trim().slice(0, 10);
    }
    this.scheduleSave();
    this.emit('party');
  }

  renamePreset(idx, customName) {
    if (idx < 0 || idx >= GAME_LIMITS.MAX_PRESETS) return;
    if (typeof customName === 'string' && customName.trim().length > 0) {
      this.state.presets[idx].name = customName.trim().slice(0, 10);
      this.scheduleSave();
      this.emit('party');
    }
  }

  getLevelUpCost(charId) {
    const owned = this.state.roster[charId];
    if (!owned || owned.level >= GAME_LIMITS.MAX_LEVEL) return null;
    return {
      exp: Math.round(90 + owned.level * 58 + owned.level * owned.level * 3.2),
      gold: Math.round(60 + owned.level * 32),
    };
  }

  getAwakenCost(charId) {
    const owned = this.state.roster[charId];
    if (!owned || owned.awaken >= GAME_LIMITS.MAX_AWAKEN) return null;
    return { shards: 1 + owned.awaken, gold: 450 * (owned.awaken + 1) };
  }

  getBelovedCost(charId) {
    const owned = this.state.roster[charId];
    if (!owned) return null;
    if (!owned.belovedUnlocked) return { core: 2, gold: 900, dust: 0, unlock: true };
    if (owned.belovedLevel >= GAME_LIMITS.MAX_RELIC_LEVEL) return null;
    return { core: 1 + Math.floor(owned.belovedLevel / 3), gold: 0, dust: 50 + owned.belovedLevel * 35, unlock: false };
  }

  getScoutCost(charId) {
    const def = CHARACTER_MAP[charId];
    const isFive = def?.grade === 5;
    return { seals: isFive ? 12 : 8, points: isFive ? 35 : 20 };
  }

  async resetAllData() {
    await SecureStorageAdapter.clearAll();
    this.state = createInitialState();
    await this.saveNow();
    this.emit('reset');
  }

  getClaimableMilestoneCount() {
    return CODEX_MILESTONES.filter((m) => m.check(this.state) && !this.state.codex.claimedMilestones.includes(m.id)).length;
  }

  loadPreset(idx) {
    const p = this.state.presets[idx];
    if (!p) return;
    const valid = p.slots.map((id) => (id && this.state.roster[id] ? id : null));
    if (!valid.some(Boolean)) return;
    this.state.party.slots = valid;
    this.state.party.formationId = p.formationId;
    this.scheduleSave();
    this.emit('party');
  }

  // --- キャラ育成（Lv・覚醒・愛用品・星脈・装備・ペット・汎用アビ・刻印・紋章・刺青） ---
  levelUpChar(charId, levels = 1) {
    const owned = this.state.roster[charId];
    if (!owned || owned.level >= GAME_LIMITS.MAX_LEVEL) return { ok: false, msg: '最大レベル到達済み' };
    let gained = 0;
    for (let i = 0; i < levels; i++) {
      if (owned.level >= GAME_LIMITS.MAX_LEVEL) break;
      const expNeed = Math.round(90 + owned.level * 58 + owned.level * owned.level * 3.2);
      const goldNeed = Math.round(60 + owned.level * 32);
      if (this.state.currencies.expPool < expNeed || this.state.currencies.gold < goldNeed) break;
      this.state.currencies.expPool -= expNeed;
      this.state.currencies.gold -= goldNeed;
      owned.level += 1;
      gained += 1;
    }
    if (gained === 0) return { ok: false, msg: '経験値または資金が不足しています' };
    this.scheduleSave();
    this.emit('char');
    return { ok: true, gained };
  }

  awakenChar(charId) {
    const owned = this.state.roster[charId];
    if (!owned || owned.awaken >= GAME_LIMITS.MAX_AWAKEN) return { ok: false, msg: '覚醒上限に到達済み' };
    const needShards = 1 + owned.awaken;
    const needGold = 450 * (owned.awaken + 1);
    if (owned.shards < needShards) return { ok: false, msg: `魂片が${needShards}個必要（所持:${owned.shards}）` };
    if (this.state.currencies.gold < needGold) return { ok: false, msg: `資金が${needGold}必要` };
    owned.shards -= needShards;
    this.state.currencies.gold -= needGold;
    owned.awaken += 1;
    this.scheduleSave();
    this.emit('char');
    return { ok: true };
  }

  unlockOrUpgradeBeloved(charId) {
    const owned = this.state.roster[charId];
    if (!owned) return { ok: false, msg: '対象なし' };
    if (!owned.belovedUnlocked) {
      const needCore = 2;
      const needGold = 900;
      if (this.state.currencies.overlordCore < needCore || this.state.currencies.gold < needGold) {
        return { ok: false, msg: `解放には覇者核${needCore}・資金${needGold}が必要` };
      }
      this.state.currencies.overlordCore -= needCore;
      this.state.currencies.gold -= needGold;
      owned.belovedUnlocked = true;
      owned.belovedLevel = 1;
      if (!this.state.codex.seenBeloved.includes(charId)) this.state.codex.seenBeloved.push(charId);
      this.scheduleSave();
      this.emit('char');
      return { ok: true, unlocked: true };
    }
    if (owned.belovedLevel >= GAME_LIMITS.MAX_RELIC_LEVEL) return { ok: false, msg: '愛用品は最大昇華済み' };
    const needCore = 1 + Math.floor(owned.belovedLevel / 3);
    const needDust = 50 + owned.belovedLevel * 35;
    if (this.state.currencies.overlordCore < needCore || this.state.currencies.dust < needDust) {
      return { ok: false, msg: `昇華には覇者核${needCore}・星屑${needDust}が必要` };
    }
    this.state.currencies.overlordCore -= needCore;
    this.state.currencies.dust -= needDust;
    owned.belovedLevel += 1;
    this.scheduleSave();
    this.emit('char');
    return { ok: true, level: owned.belovedLevel };
  }

  setStarVein(charId, tierIdx, pick) {
    const owned = this.state.roster[charId];
    if (!owned || tierIdx < 0 || tierIdx > 2) return;
    owned.starVeinPicks[tierIdx] = pick === 'b' ? 'b' : 'a';
    this.scheduleSave();
    this.emit('char');
  }

  equipItem(charId, slot, uidOrId) {
    const owned = this.state.roster[charId];
    if (!owned) return;
    if (slot === 'pet') {
      if (uidOrId) {
        const prevOwner = this.getEquippedOwner('pet', uidOrId);
        if (prevOwner && prevOwner !== charId) this.state.roster[prevOwner].equips.pet = null;
      }
      owned.equips.pet = uidOrId || null;
    } else {
      if (uidOrId) {
        const prevOwner = this.getEquippedOwner('equip', uidOrId);
        if (prevOwner && prevOwner !== charId) {
          for (const sl of ['weapon', 'armor', 'accessory']) {
            if (this.state.roster[prevOwner].equips[sl] === uidOrId) this.state.roster[prevOwner].equips[sl] = null;
          }
        }
      }
      owned.equips[slot] = uidOrId || null;
    }
    this.scheduleSave();
    this.emit('char');
  }

  setGenericAbility(charId, slotIdx, abilityId) {
    const owned = this.state.roster[charId];
    if (!owned || slotIdx < 0 || slotIdx > 1) return;
    const other = slotIdx === 0 ? 1 : 0;
    if (abilityId && owned.genericAbilities[other] === abilityId) {
      owned.genericAbilities[other] = null;
    }
    owned.genericAbilities[slotIdx] = abilityId || null;
    this.scheduleSave();
    this.emit('char');
  }

  setEngraving(charId, slotIdx, uid) {
    const owned = this.state.roster[charId];
    if (!owned || slotIdx < 0 || slotIdx > 2) return;
    if (uid) {
      const prevOwner = this.getEquippedOwner('engrave', uid);
      if (prevOwner) {
        const arr = this.state.roster[prevOwner].engravings;
        const idx = arr.indexOf(uid);
        if (idx !== -1) arr[idx] = null;
      }
    }
    owned.engravings[slotIdx] = uid || null;
    this.scheduleSave();
    this.emit('char');
  }

  setCrest(charId, slotIdx, uid) {
    const owned = this.state.roster[charId];
    if (!owned || slotIdx < 0 || slotIdx > 3) return;
    if (uid) {
      const prevOwner = this.getEquippedOwner('crest', uid);
      if (prevOwner) {
        const arr = this.state.roster[prevOwner].crests;
        const idx = arr.indexOf(uid);
        if (idx !== -1) arr[idx] = null;
      }
    }
    owned.crests[slotIdx] = uid || null;
    this.scheduleSave();
    this.emit('char');
  }

  setTattoo(charId, tattooId) {
    const owned = this.state.roster[charId];
    if (!owned) return;
    owned.tattooId = tattooId || null;
    this.scheduleSave();
    this.emit('char');
  }

  /**
   * 便利機能：おすすめ装備＆ペット一括装着（未装着品から戦力上昇最大のものを選定）
   */
  autoEquipBest(charId) {
    const owned = this.state.roster[charId];
    if (!owned) return;
    for (const slot of ['weapon', 'armor', 'accessory']) {
      const candidates = this.state.inventory.equips.filter((eq) => {
        if (eq.slot !== slot) return false;
        const owner = this.getEquippedOwner('equip', eq.uid);
        return !owner || owner === charId;
      });
      let bestUid = owned.equips[slot];
      let bestPow = computeCharacterStats(this.state, charId).power;
      for (const eq of candidates) {
        owned.equips[slot] = eq.uid;
        const p = computeCharacterStats(this.state, charId).power;
        if (p > bestPow) {
          bestPow = p;
          bestUid = eq.uid;
        }
      }
      owned.equips[slot] = bestUid;
    }
    // ペット
    const petCandidates = this.state.inventory.pets.filter((pid) => {
      const owner = this.getEquippedOwner('pet', pid);
      return !owner || owner === charId;
    });
    let bestPet = owned.equips.pet;
    let bestPow = computeCharacterStats(this.state, charId).power;
    for (const pid of petCandidates) {
      owned.equips.pet = pid;
      const p = computeCharacterStats(this.state, charId).power;
      if (p > bestPow) {
        bestPow = p;
        bestPet = pid;
      }
    }
    owned.equips.pet = bestPet;
    this.scheduleSave();
    this.emit('char');
  }

  // --- 工房：強化・再鍛造・ロック・一括分解 ---
  upgradeInventoryItem(kind, uid) {
    const list = kind === 'equip' ? this.state.inventory.equips : kind === 'engrave' ? this.state.inventory.engravings : this.state.inventory.crests;
    const item = list.find((x) => x.uid === uid);
    if (!item || item.level >= GAME_LIMITS.MAX_EQUIP_LEVEL) return { ok: false, msg: '最大強化済み' };
    const goldCost = 140 + item.level * 95;
    const dustCost = 12 + item.level * 8;
    if (this.state.currencies.gold < goldCost || this.state.currencies.dust < dustCost) {
      return { ok: false, msg: `資金${goldCost}・星屑${dustCost}が必要` };
    }
    this.state.currencies.gold -= goldCost;
    this.state.currencies.dust -= dustCost;
    item.level += 1;
    this.scheduleSave();
    this.emit('forge');
    return { ok: true, level: item.level };
  }

  reforgeInventoryItem(kind, uid) {
    const list = kind === 'equip' ? this.state.inventory.equips : kind === 'engrave' ? this.state.inventory.engravings : this.state.inventory.crests;
    const item = list.find((x) => x.uid === uid);
    if (!item) return { ok: false, msg: '対象なし' };
    const dustCost = 35;
    const goldCost = 220;
    if (this.state.currencies.dust < dustCost || this.state.currencies.gold < goldCost) {
      return { ok: false, msg: `再鍛造には資金${goldCost}・星屑${dustCost}が必要` };
    }
    this.state.currencies.dust -= dustCost;
    this.state.currencies.gold -= goldCost;
    const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.rare;
    const count = item.subStats.length || rDef.opCount;
    const nextSubs = [];
    const used = new Set();
    for (let i = 0; i < count; i++) {
      let pick = randItem(SUBSTAT_POOL);
      let tries = 0;
      while (used.has(pick.key) && tries < 8) {
        pick = randItem(SUBSTAT_POOL);
        tries++;
      }
      used.add(pick.key);
      nextSubs.push({
        key: pick.key,
        val: randRange(pick.min * 1.05, pick.max * (1.05 + rDef.mult * 0.42), pick.isPct),
      });
    }
    item.subStats = nextSubs;
    this.scheduleSave();
    this.emit('forge');
    return { ok: true };
  }

  toggleLockItem(kind, uid) {
    const list = kind === 'equip' ? this.state.inventory.equips : kind === 'engrave' ? this.state.inventory.engravings : this.state.inventory.crests;
    const item = list.find((x) => x.uid === uid);
    if (!item) return;
    item.locked = !item.locked;
    this.scheduleSave();
    this.emit('forge');
  }

  scrapItemsByRarity(kind, maxRarity) {
    const order = ['common', 'good', 'rare', 'epic', 'myth'];
    const maxIdx = order.indexOf(maxRarity);
    if (maxIdx < 0) return { count: 0, dust: 0, gold: 0 };
    const key = kind === 'equip' ? 'equips' : kind === 'engrave' ? 'engravings' : 'crests';
    const ownerKind = kind === 'equip' ? 'equip' : kind === 'engrave' ? 'engrave' : 'crest';
    const kept = [];
    let count = 0;
    let dust = 0;
    let gold = 0;
    for (const item of this.state.inventory[key]) {
      const rIdx = order.indexOf(item.rarity);
      const isEquipped = Boolean(this.getEquippedOwner(ownerKind, item.uid));
      if (!item.locked && !item.uniqueId && !isEquipped && rIdx <= maxIdx) {
        const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.common;
        count += 1;
        dust += rDef.scrap;
        gold += rDef.scrap * 8;
      } else {
        kept.push(item);
      }
    }
    this.state.inventory[key] = kept;
    this.state.currencies.dust += dust;
    this.state.currencies.gold += gold;
    this.scheduleSave();
    this.emit('forge');
    return { count, dust, gold };
  }

  // --- 無料結晶召喚 ＆ 任意確定スカウト ---
  addCharacterOrShard(charId) {
    if (!CHARACTER_MAP[charId]) return { isNew: false, charId };
    if (!this.state.codex.seenChars.includes(charId)) this.state.codex.seenChars.push(charId);
    if (!this.state.roster[charId]) {
      this.state.roster[charId] = createOwnedChar(charId);
      return { isNew: true, charId };
    }
    this.state.roster[charId].shards += 1;
    this.state.currencies.dust += 25;
    return { isNew: false, charId, shards: this.state.roster[charId].shards };
  }

  performSummon(count = 1) {
    const cost = count === 10 ? GAME_LIMITS.SUMMON_TEN_COST : GAME_LIMITS.SUMMON_SINGLE_COST * count;
    if (this.state.currencies.crystal < cost) {
      return { ok: false, msg: `星晶が${cost}必要です` };
    }
    this.state.currencies.crystal -= cost;
    const pickupElem = this.state.settings.pickupElement || 'all';
    const fivePool = CHARACTERS.filter((c) => c.grade === 5);
    const fourPool = CHARACTERS.filter((c) => c.grade === 4);
    const pickupFive = pickupElem === 'all' ? fivePool : fivePool.filter((c) => c.element === pickupElem);
    const pickupFour = pickupElem === 'all' ? fourPool : fourPool.filter((c) => c.element === pickupElem);

    const results = [];
    for (let i = 0; i < count; i++) {
      this.state.currencies.pityCount += 1;
      this.state.currencies.summonPoints += 1;
      const isPity = this.state.currencies.pityCount >= GAME_LIMITS.PITY_COUNT;
      const roll = Math.random();
      let hitFive = isPity || roll < 0.14;
      if (count === 10 && i === 9 && !results.some((r) => r.grade === 5)) {
        if (Math.random() < 0.35) hitFive = true;
      }

      let charDef;
      if (hitFive) {
        this.state.currencies.pityCount = 0;
        const pool = (pickupFive.length > 0 && Math.random() < 0.65) ? pickupFive : fivePool;
        charDef = randItem(pool);
      } else {
        const pool = (pickupFour.length > 0 && Math.random() < 0.55) ? pickupFour : fourPool;
        charDef = randItem(pool);
      }
      const res = this.addCharacterOrShard(charDef.id);
      // 副産物で希少ペットを12%で発見
      let bonusPet = null;
      if (Math.random() < 0.12) {
        const unownedPets = PETS.filter((p) => !this.state.inventory.pets.includes(p.id));
        if (unownedPets.length > 0) {
          const pet = randItem(unownedPets);
          this.state.inventory.pets.push(pet.id);
          if (!this.state.codex.seenPets.includes(pet.id)) this.state.codex.seenPets.push(pet.id);
          bonusPet = pet;
        }
      }
      results.push({ ...res, grade: charDef.grade, name: charDef.name, element: charDef.element, race: charDef.race, role: charDef.role, bonusPet });
    }
    this.scheduleSave();
    this.emit('summon');
    return { ok: true, results };
  }

  scoutCharacterDirect(charId, usePoints = false) {
    if (!CHARACTER_MAP[charId]) return { ok: false, msg: '対象が存在しません' };
    const cost = this.getScoutCost(charId);
    if (usePoints) {
      if (this.state.currencies.summonPoints < cost.points) return { ok: false, msg: `召喚Ptが${cost.points}必要です` };
      this.state.currencies.summonPoints -= cost.points;
    } else {
      if (this.state.currencies.seals < cost.seals) return { ok: false, msg: `契約印が${cost.seals}必要です` };
      this.state.currencies.seals -= cost.seals;
    }
    const res = this.addCharacterOrShard(charId);
    this.scheduleSave();
    this.emit('summon');
    return { ok: true, ...res };
  }

  // --- 戦闘報酬付与（自動分解フィルター連動＋初クリア＋覇者/試練/五柱解放） ---
  applyBattleVictory(context, summary) {
    this.state.progress.totalBattles += 1;
    this.state.progress.totalWins += 1;

    // 戦歴適応＆魂環経験値加算
    for (const unit of summary.allies || []) {
      const owned = this.state.roster[unit.charId];
      if (!owned) continue;
      owned.soulExp += context.mode === 'overlord' ? 45 : context.mode === 'pillars' ? 85 : 22;
      owned.history.damage += Math.round(unit.totalDamage || 0);
      owned.history.taken += Math.round(unit.totalTaken || 0);
      owned.history.healed += Math.round(unit.totalHealed || 0);
      owned.history.ccCount += Math.round(unit.ccApplied || 0);
      owned.history.battles += 1;
    }

    // 図鑑へ敵を記録
    for (const eid of context.enemyIds || []) {
      if (ENEMIES[eid] && !this.state.codex.seenEnemies.includes(eid)) {
        this.state.codex.seenEnemies.push(eid);
      }
    }

    const shackleBoostPct = context.shackleRewardPct || 0;
    const mult = 1 + shackleBoostPct / 100;
    const lootLog = { crystal: 0, gold: 0, exp: 0, seals: 0, core: 0, dust: 0, drops: [], autoScrapped: 0, unlocks: [] };

    const addLootItem = (kind, item) => {
      const order = ['common', 'good', 'rare', 'epic', 'myth'];
      const autoMax = order.indexOf(this.state.settings.autoScrapMaxRarity);
      const rIdx = order.indexOf(item.rarity);
      if (!item.uniqueId && autoMax >= 0 && rIdx <= autoMax) {
        const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.common;
        this.state.currencies.dust += rDef.scrap;
        this.state.currencies.gold += rDef.scrap * 6;
        lootLog.dust += rDef.scrap;
        lootLog.autoScrapped += 1;
        return;
      }
      const key = kind === 'equip' ? 'equips' : kind === 'engrave' ? 'engravings' : 'crests';
      const cap = kind === 'equip' ? GAME_LIMITS.MAX_INVENTORY_EQUIP : GAME_LIMITS.MAX_INVENTORY_ENGRAVE;
      if (this.state.inventory[key].length >= cap) {
        const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.common;
        this.state.currencies.dust += rDef.scrap;
        lootLog.dust += rDef.scrap;
        lootLog.autoScrapped += 1;
        return;
      }
      this.state.inventory[key].push(item);
      if (item.uniqueId && !this.state.codex.seenUniques.includes(item.uniqueId)) {
        this.state.codex.seenUniques.push(item.uniqueId);
      }
      lootLog.drops.push({ kind, name: item.name, rarity: item.rarity, isUnique: Boolean(item.uniqueId) });
    };

    const grantUnlock = (abilityId, tattooId) => {
      if (abilityId && !this.state.inventory.abilities.includes(abilityId)) {
        this.state.inventory.abilities.push(abilityId);
        const def = GENERIC_ABILITIES.find((a) => a.id === abilityId);
        if (def) lootLog.unlocks.push(`汎用アビ「${def.name}」解放`);
      }
      if (tattooId && !this.state.inventory.tattoos.includes(tattooId)) {
        this.state.inventory.tattoos.push(tattooId);
        const def = TATTOOS.find((t) => t.id === tattooId);
        if (def) lootLog.unlocks.push(`刺青「${def.name}」解放`);
      }
    };

    if (context.mode === 'realm') {
      const stage = context.stage;
      const isFirst = !this.state.progress.clearedStages.includes(stage.id);
      if (isFirst) this.state.progress.clearedStages.push(stage.id);
      const r = stage.reward;
      lootLog.crystal = Math.round((isFirst ? r.crystal : Math.round(r.crystal * 0.28)) * mult);
      lootLog.gold = Math.round(r.gold * mult);
      lootLog.exp = Math.round(r.exp * mult);
      if (isFirst && stage.firstSeal) lootLog.seals += stage.firstSeal;
      if (stage.isBoss) lootLog.core += isFirst ? 2 : 1;
      grantUnlock(stage.unlockAbility, stage.unlockTattoo);

      addLootItem('equip', generateEquipment(r.dropTier, null, null, shackleBoostPct));
      if (Math.random() < 0.65) addLootItem('engrave', generateEngraving(r.dropTier, null, shackleBoostPct));
      if (Math.random() < 0.55) addLootItem('crest', generateCrest(r.dropTier, null, null, shackleBoostPct));
      if (r.uniqueChance && Math.random() < r.uniqueChance * mult) {
        addLootItem('equip', generateUniqueEquip(null));
      }
    } else if (context.mode === 'overlord') {
      const ov = context.overlord;
      const tier = context.tier;
      const prevTiers = this.state.progress.clearedOverlords[ov.id] || [];
      const isFirstTier = !prevTiers.includes(tier.id);
      if (isFirstTier) {
        this.state.progress.clearedOverlords[ov.id] = [...prevTiers, tier.id];
      }
      lootLog.crystal = Math.round((isFirstTier ? 320 : 90) * tier.rewardMult * mult);
      lootLog.gold = Math.round(1800 * tier.rewardMult * mult);
      lootLog.exp = Math.round(1400 * tier.rewardMult * mult);
      lootLog.core = Math.round((isFirstTier ? 3 : 1) * tier.rewardMult);
      lootLog.seals = isFirstTier ? 4 : 0;
      grantUnlock(ov.unlockAbility, ov.unlockTattoo);

      addLootItem('crest', generateCrest(4, ov.dropCrest, tier.id === 'extreme' ? 'myth' : null, shackleBoostPct));
      addLootItem('engrave', generateEngraving(4, null, shackleBoostPct + 20));
      if (Math.random() < tier.uniqueChance * mult) {
        addLootItem('equip', generateUniqueEquip(randItem(ov.dropUniques)));
      }
      // 覇者勝利で未所持ペット18%ドロップ
      const unownedPets = PETS.filter((p) => !this.state.inventory.pets.includes(p.id));
      if (unownedPets.length > 0 && Math.random() < 0.18 * mult) {
        const pet = randItem(unownedPets);
        this.state.inventory.pets.push(pet.id);
        if (!this.state.codex.seenPets.includes(pet.id)) this.state.codex.seenPets.push(pet.id);
        lootLog.unlocks.push(`ペット「${pet.name}」獲得`);
      }
    } else if (context.mode === 'trial') {
      const tr = context.trial;
      const isFirst = !this.state.progress.clearedTrials.includes(tr.id);
      if (isFirst) this.state.progress.clearedTrials.push(tr.id);
      lootLog.crystal = isFirst ? tr.reward.crystal : 80;
      lootLog.seals = isFirst ? tr.reward.seals : 0;
      lootLog.gold = 1200;
      lootLog.exp = 1000;
      lootLog.core = isFirst ? 2 : 0;
      grantUnlock(tr.reward.unlockAbility, tr.reward.unlockTattoo);
      addLootItem('equip', generateUniqueEquip(null));
    } else if (context.mode === 'pillars') {
      const isFirst = !this.state.progress.fivePillarsCleared;
      this.state.progress.fivePillarsCleared = true;
      const r = context.pillars.reward;
      lootLog.crystal = isFirst ? r.crystal : 260;
      lootLog.seals = isFirst ? r.seals : 2;
      lootLog.gold = r.gold;
      lootLog.exp = 3500;
      lootLog.core = isFirst ? 6 : 3;
      grantUnlock(r.unlockAbility, r.unlockTattoo);
      addLootItem('equip', generateUniqueEquip(null));
      addLootItem('crest', generateCrest(6, null, 'myth', 30));
      addLootItem('engrave', generateEngraving(6, 'myth', 30));
    } else if (context.mode === 'sim') {
      const simId = context.sim.id;
      const prev = this.state.progress.simRecords[simId] || null;
      const current = {
        dps: Math.round(summary.teamDps || 0),
        totalDmg: Math.round(summary.teamTotalDamage || 0),
        breaks: summary.totalBreaks || 0,
      };
      lootLog.simPrev = prev;
      lootLog.simCurrent = current;
      if (!prev || current.dps > prev.dps) {
        this.state.progress.simRecords[simId] = current;
        lootLog.simRecordBroken = true;
      }
    }

    this.state.currencies.crystal += lootLog.crystal;
    this.state.currencies.gold += lootLog.gold;
    this.state.currencies.expPool += lootLog.exp;
    this.state.currencies.seals += lootLog.seals;
    this.state.currencies.overlordCore += lootLog.core;

    this.scheduleSave();
    this.emit('reward');
    return lootLog;
  }

  recordBattleDefeat(context) {
    this.state.progress.totalBattles += 1;
    for (const eid of context.enemyIds || []) {
      if (ENEMIES[eid] && !this.state.codex.seenEnemies.includes(eid)) {
        this.state.codex.seenEnemies.push(eid);
      }
    }
    this.scheduleSave();
  }

  // --- オフライン探索報酬（日課義務なし・好きな時に回収） ---
  getOfflineExplorationPreview() {
    const elapsedSec = Math.min(
      GAME_LIMITS.OFFLINE_MAX_SECONDS,
      Math.max(0, Math.floor((Date.now() - (this.state.lastOfflineClaimAt || Date.now())) / 1000))
    );
    const clearedCount = Math.max(1, this.state.progress.clearedStages.length);
    const mins = Math.floor(elapsedSec / 60);
    return {
      elapsedSec,
      mins,
      gold: Math.round(mins * (14 + clearedCount * 3.2)),
      exp: Math.round(mins * (12 + clearedCount * 2.8)),
      dust: Math.round(mins * (1.2 + clearedCount * 0.25)),
      crystal: Math.floor(mins / 10) * (5 + Math.floor(clearedCount / 4)),
      itemRolls: Math.min(5, Math.floor(mins / 20)),
    };
  }

  claimOfflineExploration() {
    const p = this.getOfflineExplorationPreview();
    if (p.mins < 1) return { ok: false, msg: '1分以上の経過で探索収穫を回収できます' };
    this.state.lastOfflineClaimAt = Date.now();
    this.state.currencies.gold += p.gold;
    this.state.currencies.expPool += p.exp;
    this.state.currencies.dust += p.dust;
    this.state.currencies.crystal += p.crystal;
    const tier = Math.min(6, 1 + Math.floor(this.state.progress.clearedStages.length / 5));
    const items = [];
    for (let i = 0; i < p.itemRolls; i++) {
      if (this.state.inventory.equips.length < GAME_LIMITS.MAX_INVENTORY_EQUIP) {
        const eq = generateEquipment(tier);
        this.state.inventory.equips.push(eq);
        items.push(eq.name);
      }
    }
    this.scheduleSave();
    this.emit('forge');
    return { ok: true, ...p, items };
  }

  claimMilestone(msId) {
    const ms = CODEX_MILESTONES.find((m) => m.id === msId);
    if (!ms || this.state.codex.claimedMilestones.includes(msId)) return { ok: false };
    if (!ms.check(this.state)) return { ok: false };
    this.state.codex.claimedMilestones.push(msId);
    if (ms.reward.crystal) this.state.currencies.crystal += ms.reward.crystal;
    if (ms.reward.seals) this.state.currencies.seals += ms.reward.seals;
    if (ms.reward.dust) this.state.currencies.dust += ms.reward.dust;
    if (ms.reward.overlordCore) this.state.currencies.overlordCore += ms.reward.overlordCore;
    this.scheduleSave();
    this.emit('codex');
    return { ok: true, reward: ms.reward };
  }
}

export const gameStore = new GameStore();
