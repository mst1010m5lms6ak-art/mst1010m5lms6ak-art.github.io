// 召喚・欠片解放・育成5系統・装備品質抽選/自動最適化/一括分解・報酬支給ロジック
import {
  RARITY_MAP, EQUIP_QUALITIES, QUALITY_MAP, AUTO_SELL_MAP, SUMMON_RATES,
  BATTLE_CONFIG, MAX_DOOR_STAGE, DOOR_ROMANS, DOOR_SHARD_COSTS, DOOR_KEY_COSTS
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { PETS, PET_MAP } from '../data/pets.js';
import { EQUIP_TEMPLATES, EQUIP_TEMPLATE_MAP } from '../data/equipment.js';
import {
  ENGRAVING_MAP, CREST_MAP, SACRED_VEIN_MAP, TATTOO_MAP, GENERIC_ABILITY_MAP,
  MAX_ENGRAVING_LV, MAX_CREST_LV
} from '../data/growth.js';
import {
  TOWERS, ARENA_MILESTONES, ARENA_SHOP, ASSAULT_OPERATIONS, ASSAULT_SHOP,
  TOTAL_NORMAL_STAGES
} from '../data/contents.js';
import {
  createDefaultCharState, getCharMaxLv, computeEquipStats, getEquippedByMap, saveState
} from '../core/state.js';

const SUMMON_POOL_BY_RARITY = {};
for (const c of CHARACTERS) {
  if (c.obtain !== 'summon') continue;
  if (!SUMMON_POOL_BY_RARITY[c.rarity]) SUMMON_POOL_BY_RARITY[c.rarity] = [];
  SUMMON_POOL_BY_RARITY[c.rarity].push(c);
}

const SUMMONABLE_PETS = PETS.filter((p) => p.obtain === 'summon');

function weightedPick(items, weightFn) {
  const total = items.reduce((s, it) => s + weightFn(it), 0);
  let r = Math.random() * total;
  for (const it of items) {
    r -= weightFn(it);
    if (r <= 0) return it;
  }
  return items[items.length - 1];
}

// ===== 品質抽選（高品質ほど明確に低確率） =====
export function rollEquipQuality(qualityBoost = 1.0) {
  const boost = Math.max(1, qualityBoost);
  const picked = weightedPick(EQUIP_QUALITIES, (q) => {
    if (q.id === 'common') return Math.max(14, q.weight / Math.sqrt(boost));
    if (q.id === 'fine') return q.weight;
    if (q.id === 'superior') return q.weight * (1 + (boost - 1) * 0.45);
    if (q.id === 'master') return q.weight * (1 + (boost - 1) * 0.80);
    return q.weight * (1 + (boost - 1) * 1.10); // mythic は常に最希少
  });
  return picked.id;
}

export function grantEquipment(state, templateId, qualityBoost = 1.0, forcedQuality = null, opts = {}) {
  const tpl = EQUIP_TEMPLATE_MAP[templateId];
  if (!tpl) return null;
  const quality = forcedQuality && QUALITY_MAP[forcedQuality] ? forcedQuality : rollEquipQuality(qualityBoost);
  const qDef = QUALITY_MAP[quality];

  // 自動売却対象であっても図鑑の発見履歴は確実に記録する
  if (state.progress && state.progress.discoveredEquip) {
    state.progress.discoveredEquip[templateId] = true;
  }

  // 自動売却判定（ドロップ獲得時のみ・神工および確定報酬は常に保護）
  if (opts.allowAutoSell && !forcedQuality && quality !== 'mythic') {
    const modeDef = AUTO_SELL_MAP[state.settings?.autoSellMode || 'off'];
    if (modeDef && qDef && qDef.order >= modeDef.maxOrder) {
      const sellGold = qDef.sellGold || 60;
      const salvage = qDef.salvage || 10;
      state.currencies.gold += sellGold;
      state.currencies.forgeDust += salvage;
      return { autoSold: true, templateId, quality, sellGold, salvage };
    }
  }

  if (state.equipment.length >= 220) {
    // 空き確保のため未ロック並装備を自動売却
    const idx = state.equipment.findIndex((e) => !e.locked && e.quality === 'common' && !getEquippedByMap(state)[e.uid]);
    if (idx >= 0) {
      state.equipment.splice(idx, 1);
      state.currencies.gold += QUALITY_MAP.common.sellGold;
      state.currencies.forgeDust += QUALITY_MAP.common.salvage;
    }
  }
  const item = {
    uid: `eq_${state.nextEquipSeq++}`,
    templateId,
    quality,
    lv: 1,
    locked: quality === 'mythic' || quality === 'master'
  };
  state.equipment.push(item);
  return item;
}

export function grantCharacterOrShards(state, charId, bonusShards = 0) {
  const def = CHARACTER_MAP[charId];
  if (!def) return null;
  const rar = RARITY_MAP[def.rarity];
  if (!state.roster[charId]) {
    state.roster[charId] = createDefaultCharState(charId);
    if (bonusShards > 0) state.shards[charId] = (state.shards[charId] || 0) + bonusShards;
    return { isNew: true, char: def, shardsGained: bonusShards };
  }
  const gain = rar.shardDup + bonusShards;
  state.shards[charId] = (state.shards[charId] || 0) + gain;
  return { isNew: false, char: def, shardsGained: gain };
}

export function grantPet(state, petId) {
  const pet = PET_MAP[petId];
  if (!pet) return null;
  if (!state.ownedPets.includes(petId)) {
    state.ownedPets.push(petId);
    return { isNew: true, pet };
  }
  state.currencies.gems += 120;
  return { isNew: false, pet, altGems: 120 };
}

// ===== 星環召喚（1回 / 10連・天井40回でUR確定・重複は欠片変換） =====
export function performSummon(state, count = 1) {
  const cost = count === 10 ? BATTLE_CONFIG.SUMMON_COST_10 : BATTLE_CONFIG.SUMMON_COST_1;
  if (state.currencies.gems < cost) return { ok: false, message: '星晶が不足しています' };
  state.currencies.gems -= cost;

  const results = [];
  let bonusPet = null;

  for (let i = 0; i < count; i++) {
    state.progress.summonCount += 1;
    state.progress.summonPity += 1;

    let rarity;
    if (state.progress.summonPity >= BATTLE_CONFIG.SUMMON_PITY_UR) {
      rarity = 'UR';
      state.progress.summonPity = 0;
    } else if (count === 10 && i === 9 && !results.some((r) => ['SR', 'SSR', 'UR'].includes(r.char.rarity))) {
      rarity = 'SR';
    } else {
      rarity = weightedPick(SUMMON_RATES, (r) => r.weight).rarity;
      if (rarity === 'UR') state.progress.summonPity = 0;
    }

    const pool = SUMMON_POOL_BY_RARITY[rarity] || SUMMON_POOL_BY_RARITY.SR;
    const picked = pool[Math.floor(Math.random() * pool.length)];
    const res = grantCharacterOrShards(state, picked.id);
    results.push({ ...res, upgraded: rarity === 'UR' || rarity === 'SSR' });
  }

  // 10連時または低確率で召喚ペットのおまけ同行判定
  if (Math.random() < (count === 10 ? 0.35 : 0.06)) {
    const unowned = SUMMONABLE_PETS.filter((p) => !state.ownedPets.includes(p.id));
    if (unowned.length > 0) {
      const p = unowned[Math.floor(Math.random() * unowned.length)];
      state.ownedPets.push(p.id);
      bonusPet = p;
    }
  }

  saveState(state);
  return { ok: true, results, bonusPet };
}

// ===== 欠片からのキャラ解放 =====
export function unlockCharacterByShards(state, charId) {
  if (state.roster[charId]) return { ok: false, message: '既に加入済みです' };
  const def = CHARACTER_MAP[charId];
  if (!def) return { ok: false, message: '不明なキャラです' };
  const need = RARITY_MAP[def.rarity].unlockShards;
  const have = state.shards[charId] || 0;
  if (have < need) return { ok: false, message: `欠片が不足しています(${have}/${need})` };
  state.shards[charId] = have - need;
  state.roster[charId] = createDefaultCharState(charId);
  saveState(state);
  return { ok: true, message: `${def.name}を欠片から解放しました` };
}

// ===== レベルアップ（+1 / +5 / MAX） =====
export function levelUpCharacter(state, charId, steps = 1) {
  const cs = state.roster[charId];
  if (!cs) return { ok: false, message: '未所持キャラです' };
  const maxLv = getCharMaxLv(charId, cs.door);
  if (cs.lv >= maxLv) return { ok: false, message: '現在の上限Lvです（扉開放で拡張）' };

  let gained = 0;
  let spent = 0;
  const limit = steps === 'max' ? maxLv - cs.lv : Math.min(steps, maxLv - cs.lv);
  for (let i = 0; i < limit; i++) {
    const cost = Math.round(65 + cs.lv * 28 + Math.pow(cs.lv, 1.45) * 4);
    if (state.currencies.gold < cost) break;
    state.currencies.gold -= cost;
    cs.lv += 1;
    gained += 1;
    spent += cost;
  }
  if (gained === 0) return { ok: false, message: '金貨が不足しています' };
  saveState(state);
  return { ok: true, gained, spent, message: `Lv.${cs.lv}へ強化 (+${gained})` };
}

// ===== やり込み育成1：刻印 =====
export function setCharEngraving(state, charId, engravingId) {
  const cs = state.roster[charId];
  if (!cs || !ENGRAVING_MAP[engravingId]) return { ok: false };
  cs.engravingId = engravingId;
  saveState(state);
  return { ok: true, message: `${ENGRAVING_MAP[engravingId].name}へ切替` };
}

export function upgradeCharEngraving(state, charId) {
  const cs = state.roster[charId];
  if (!cs) return { ok: false };
  if (cs.engravingLv >= MAX_ENGRAVING_LV) return { ok: false, message: '刻印Lv最大です' };
  const matCost = 4 + cs.engravingLv * 3;
  const goldCost = 140 + cs.engravingLv * 90;
  if (state.currencies.engraveMat < matCost) return { ok: false, message: `刻印石が不足(${matCost}必要)` };
  if (state.currencies.gold < goldCost) return { ok: false, message: '金貨が不足しています' };
  state.currencies.engraveMat -= matCost;
  state.currencies.gold -= goldCost;
  cs.engravingLv += 1;
  saveState(state);
  return { ok: true, message: `刻印Lv.${cs.engravingLv}へ強化` };
}

// ===== やり込み育成2：紋章 =====
export function setCharCrest(state, charId, slotIdx, crestId) {
  const cs = state.roster[charId];
  if (!cs || !CREST_MAP[crestId] || (slotIdx !== 0 && slotIdx !== 1)) return { ok: false };
  cs.crests[slotIdx].id = crestId;
  saveState(state);
  return { ok: true, message: `紋章枠${slotIdx + 1}を変更` };
}

export function upgradeCharCrest(state, charId, slotIdx) {
  const cs = state.roster[charId];
  const slot = cs?.crests?.[slotIdx];
  if (!slot) return { ok: false };
  if (slot.lv >= MAX_CREST_LV) return { ok: false, message: '紋章Lv最大です' };
  const matCost = 5 + slot.lv * 4;
  if (state.currencies.crestMat < matCost) return { ok: false, message: `紋章片が不足(${matCost}必要)` };
  state.currencies.crestMat -= matCost;
  slot.lv += 1;
  saveState(state);
  return { ok: true, message: `紋章枠${slotIdx + 1} Lv.${slot.lv}へ強化` };
}

// ===== やり込み育成3：聖脈（分岐ツリー＆無料リセット） =====
export function unlockSacredVein(state, charId, veinId) {
  const cs = state.roster[charId];
  const node = SACRED_VEIN_MAP[veinId];
  if (!cs || !node) return { ok: false };
  if (cs.veins.includes(veinId)) return { ok: false, message: '解放済みです' };
  if (node.req && !cs.veins.includes(node.req)) return { ok: false, message: '前提ノードを先に解放してください' };
  const cost = node.cost * 3;
  if (state.currencies.veinMat < cost) return { ok: false, message: `聖脈露が不足(${cost}必要)` };
  state.currencies.veinMat -= cost;
  cs.veins.push(veinId);
  saveState(state);
  return { ok: true, message: `聖脈「${node.name}」を開通` };
}

export function resetSacredVeins(state, charId) {
  const cs = state.roster[charId];
  if (!cs || cs.veins.length === 0) return { ok: false, message: 'リセット対象がありません' };
  let refund = 0;
  for (const vid of cs.veins) {
    const node = SACRED_VEIN_MAP[vid];
    if (node) refund += node.cost * 3;
  }
  cs.veins = [];
  state.currencies.veinMat += refund;
  saveState(state);
  return { ok: true, message: `聖脈を無料リセット（聖脈露+${refund}返還）` };
}

// ===== やり込み育成4：刺青 =====
export function setCharTattoo(state, charId, tattooId) {
  const cs = state.roster[charId];
  const tat = TATTOO_MAP[tattooId];
  if (!cs || !tat) return { ok: false };
  if (cs.tattooId === tattooId) return { ok: false, message: '現在の刺青です' };
  const cost = tattooId === 'tat_none' ? 0 : 4;
  if (state.currencies.tattooMat < cost) return { ok: false, message: `朱墨が不足(${cost}必要)` };
  state.currencies.tattooMat -= cost;
  cs.tattooId = tattooId;
  saveState(state);
  return { ok: true, message: `刺青「${tat.name}」を刻んだ` };
}

// ===== やり込み育成5：扉（扉Ⅰ〜扉Ⅴ） =====
export function openNextDoor(state, charId) {
  const cs = state.roster[charId];
  if (!cs) return { ok: false };
  if (cs.door >= MAX_DOOR_STAGE) return { ok: false, message: '扉Ⅴまで全開放済みです' };
  const shardCost = DOOR_SHARD_COSTS[cs.door];
  const keyCost = DOOR_KEY_COSTS[cs.door];
  const haveShards = state.shards[charId] || 0;
  if (haveShards < shardCost) return { ok: false, message: `欠片が不足(${haveShards}/${shardCost})` };
  if (state.currencies.doorKey < keyCost) return { ok: false, message: `扉の鍵が不足(${state.currencies.doorKey}/${keyCost})` };
  state.shards[charId] = haveShards - shardCost;
  state.currencies.doorKey -= keyCost;
  cs.door += 1;
  if (cs.door >= 2) cs.keepsakeUnlocked = true;
  saveState(state);
  return { ok: true, message: `${DOOR_ROMANS[cs.door]}を開放！` };
}

// ===== 愛用品強化 & 汎用アビリティ切替 =====
export function upgradeKeepsake(state, charId) {
  const cs = state.roster[charId];
  if (!cs) return { ok: false };
  if (!cs.keepsakeUnlocked) return { ok: false, message: '扉Ⅱ開放で愛用品が解放されます' };
  if (cs.keepsakeLv >= 10) return { ok: false, message: '愛用品Lv最大です' };
  const matCost = 3 + cs.keepsakeLv * 2;
  if (state.currencies.keepsakeMat < matCost) return { ok: false, message: `愛用素材が不足(${matCost}必要)` };
  state.currencies.keepsakeMat -= matCost;
  cs.keepsakeLv += 1;
  saveState(state);
  return { ok: true, message: `愛用品 Lv.${cs.keepsakeLv}へ強化` };
}

export function setGenericAbility(state, charId, slotIdx, abilityId) {
  const cs = state.roster[charId];
  if (!cs || !GENERIC_ABILITY_MAP[abilityId]) return { ok: false };
  if (slotIdx === 1 && cs.door < 3) return { ok: false, message: '扉Ⅲ開放で2枠目が解放されます' };
  const other = slotIdx === 0 ? 1 : 0;
  if (cs.genericAbilities[other] === abilityId) return { ok: false, message: '同一アビリティは重複不可' };
  cs.genericAbilities[slotIdx] = abilityId;
  saveState(state);
  return { ok: true, message: `汎用「${GENERIC_ABILITY_MAP[abilityId].name}」を装着` };
}

// ===== 装備操作（装着・解除・強化・ロック・品質一括分解・最適装備） =====
export function equipItemToChar(state, charId, eqUid) {
  const cs = state.roster[charId];
  const item = state.equipment.find((e) => e.uid === eqUid);
  if (!cs || !item) return { ok: false };
  const tpl = EQUIP_TEMPLATE_MAP[item.templateId];
  if (!tpl) return { ok: false };
  // 他キャラが装備中なら付け替え
  const owners = getEquippedByMap(state);
  const prevOwner = owners[eqUid];
  if (prevOwner && prevOwner !== charId) {
    state.roster[prevOwner].equip[tpl.slot] = null;
  }
  cs.equip[tpl.slot] = eqUid;
  saveState(state);
  return { ok: true, message: `${tpl.name}を装備` };
}

export function unequipSlot(state, charId, slot) {
  const cs = state.roster[charId];
  if (!cs || !cs.equip[slot]) return { ok: false };
  cs.equip[slot] = null;
  saveState(state);
  return { ok: true, message: '装備を解除しました' };
}

export function enhanceEquipment(state, eqUid) {
  const item = state.equipment.find((e) => e.uid === eqUid);
  if (!item) return { ok: false };
  if (item.lv >= 15) return { ok: false, message: '最大強化(+15)です' };
  const dustCost = 10 + item.lv * 8;
  const goldCost = 120 + item.lv * 80;
  if (state.currencies.forgeDust < dustCost) return { ok: false, message: `星鉄が不足(${dustCost}必要)` };
  if (state.currencies.gold < goldCost) return { ok: false, message: '金貨が不足しています' };
  state.currencies.forgeDust -= dustCost;
  state.currencies.gold -= goldCost;
  item.lv += 1;
  saveState(state);
  return { ok: true, message: `装備 +${item.lv} へ強化` };
}

export function toggleEquipLock(state, eqUid) {
  const item = state.equipment.find((e) => e.uid === eqUid);
  if (!item) return { ok: false };
  item.locked = !item.locked;
  saveState(state);
  return { ok: true, message: item.locked ? '装備を保護ロック' : 'ロックを解除' };
}

export function bulkSalvageEquipment(state, maxQualityOrder = 3) {
  // order: 4=並, 3=良, 2=優 ... 指定order以上(低品質)の未装備＆未ロックを一括売却（金貨＋星鉄）
  const owners = getEquippedByMap(state);
  let count = 0;
  let dust = 0;
  let gold = 0;
  state.equipment = state.equipment.filter((eq) => {
    const q = QUALITY_MAP[eq.quality];
    if (!eq.locked && !owners[eq.uid] && q && q.order >= maxQualityOrder) {
      count += 1;
      dust += q.salvage + (eq.lv - 1) * 5;
      gold += (q.sellGold || 60) + (eq.lv - 1) * 35;
      return false;
    }
    return true;
  });
  if (count === 0) return { ok: false, message: '売却対象の未装備品がありません' };
  state.currencies.forgeDust += dust;
  state.currencies.gold += gold;
  saveState(state);
  return { ok: true, message: `${count}個売却 → 金貨+${gold}/星鉄+${dust}` };
}

export function autoOptimizeCharEquipment(state, charId) {
  const cs = state.roster[charId];
  const def = CHARACTER_MAP[charId];
  if (!cs || !def) return { ok: false };
  const owners = getEquippedByMap(state);
  let changed = 0;
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const candidates = state.equipment.filter((e) => {
      const tpl = EQUIP_TEMPLATE_MAP[e.templateId];
      if (!tpl || tpl.slot !== slot) return false;
      const owner = owners[e.uid];
      return !owner || owner === charId;
    });
    if (candidates.length === 0) continue;
    const scoreOf = (eq) => {
      const st = computeEquipStats(eq);
      if (def.role === 'tank') return st.def * 3.2 + st.hp * 0.45 + st.atk;
      if (def.role === 'healer') return st.hp * 0.4 + st.atk * 2.2 + st.spd * 2.5;
      if (def.role === 'buffer' || def.role === 'cc') return st.spd * 3.8 + st.atk * 1.8 + st.hp * 0.25;
      return st.atk * 3.2 + st.crit * 8 + st.spd * 1.6;
    };
    candidates.sort((a, b) => scoreOf(b) - scoreOf(a));
    if (cs.equip[slot] !== candidates[0].uid) {
      cs.equip[slot] = candidates[0].uid;
      changed += 1;
    }
  }
  saveState(state);
  return { ok: true, message: changed > 0 ? '最適装備を自動装着しました' : 'すでに最適装備です' };
}

// ===== 戦闘勝利報酬適用（通常エリア・塔・レイド・闘技場・訓練場・総力戦） =====
export function applyBattleRewards(state, encounter, summary) {
  const r = encounter.rewards || {};
  const lootLog = [];

  if (r.gold) { state.currencies.gold += r.gold; lootLog.push(`金貨+${r.gold}`); }
  if (r.gems) { state.currencies.gems += r.gems; lootLog.push(`星晶+${r.gems}`); }
  if (r.forgeDust) { state.currencies.forgeDust += r.forgeDust; lootLog.push(`星鉄+${r.forgeDust}`); }
  if (r.arenaMedal) { state.currencies.arenaMedal += r.arenaMedal; lootLog.push(`闘技勲章+${r.arenaMedal}`); }
  if (r.assaultToken) { state.currencies.assaultToken += r.assaultToken; lootLog.push(`総力戦証+${r.assaultToken}`); }
  if (r.engraveMat) { state.currencies.engraveMat += r.engraveMat; lootLog.push(`刻印石+${r.engraveMat}`); }
  if (r.crestMat) { state.currencies.crestMat += r.crestMat; lootLog.push(`紋章片+${r.crestMat}`); }
  if (r.veinMat) { state.currencies.veinMat += r.veinMat; lootLog.push(`聖脈露+${r.veinMat}`); }
  if (r.tattooMat) { state.currencies.tattooMat += r.tattooMat; lootLog.push(`朱墨+${r.tattooMat}`); }
  if (r.doorKey) { state.currencies.doorKey += r.doorKey; lootLog.push(`扉の鍵+${r.doorKey}`); }
  if (r.keepsakeMat) { state.currencies.keepsakeMat += r.keepsakeMat; lootLog.push(`愛用素材+${r.keepsakeMat}`); }

  // 通常エリア進行＆初回クリアボーナス
  if (encounter.mode === 'normal') {
    const stageKey = `${encounter.areaIdx + 1}-${encounter.stageNum}`;
    const nextCleared = Math.min(TOTAL_NORMAL_STAGES, (encounter.globalIdx ?? 0) + 1);
    if (nextCleared > (state.progress.normalCleared || 0)) {
      state.progress.normalCleared = nextCleared;
    }
    if (!state.progress.normalFirstCleared) state.progress.normalFirstCleared = {};
    if (!state.progress.normalFirstCleared[stageKey]) {
      state.progress.normalFirstCleared[stageKey] = true;
      if (r.firstClearGems) {
        state.currencies.gems += r.firstClearGems;
        lootLog.push(`初回星晶+${r.firstClearGems}`);
      }
    }
  }

  // 装備ドロップ＆品質抽選（自動売却対応）
  if (r.equipDropChance && Math.random() <= r.equipDropChance) {
    let pool = r.specificDrops;
    if (!pool || pool.length === 0) {
      pool = EQUIP_TEMPLATES.filter((e) => e.source === (r.equipPool || 'standard')).map((e) => e.id);
    }
    const tplId = pool[Math.floor(Math.random() * pool.length)];
    const dropped = grantEquipment(state, tplId, encounter.qualityBoost || 1.0, null, { allowAutoSell: true });
    if (dropped) {
      const tpl = EQUIP_TEMPLATE_MAP[dropped.templateId];
      const ql = QUALITY_MAP[dropped.quality].label;
      if (dropped.autoSold) {
        lootLog.push(`自動売却[${ql}]${tpl.name}(金+${dropped.sellGold}/鉄+${dropped.salvage})`);
      } else {
        lootLog.push(`装備[${ql}]${tpl.name}`);
      }
    }
  }

  // 塔の進行＆マイルストーン
  if (encounter.mode === 'tower') {
    const prev = state.progress.tower[encounter.towerId] || 0;
    if (encounter.floor > prev) {
      state.progress.tower[encounter.towerId] = encounter.floor;
      const tower = TOWERS.find((t) => t.id === encounter.towerId);
      const ms = tower?.milestones?.[encounter.floor];
      const key = `${encounter.towerId}_${encounter.floor}`;
      if (ms && !state.progress.towerClaimed[key]) {
        state.progress.towerClaimed[key] = true;
        if (ms.type === 'char') {
          grantCharacterOrShards(state, ms.id);
          lootLog.push(`★${ms.label}`);
        } else if (ms.type === 'pet') {
          grantPet(state, ms.id);
          lootLog.push(`★${ms.label}`);
        } else if (ms.type === 'shards') {
          state.shards[ms.id] = (state.shards[ms.id] || 0) + ms.qty;
          lootLog.push(`★${ms.label}`);
        } else if (ms.type === 'keys') {
          state.currencies.doorKey += ms.qty;
          lootLog.push(`★${ms.label}`);
        } else if (ms.type === 'gems') {
          state.currencies.gems += ms.qty;
          lootLog.push(`★${ms.label}`);
        }
      }
    }
  }

  // レイド討伐記録
  if (encounter.mode === 'raid') {
    const cur = state.progress.raidClears[encounter.raidId] || 0;
    if (encounter.tier > cur) state.progress.raidClears[encounter.raidId] = encounter.tier;
  }

  // 闘技場順位更新＆マイルストーン報酬
  if (encounter.mode === 'arena' && encounter.targetRank) {
    if (encounter.targetRank < state.progress.arenaRank) {
      state.progress.arenaRank = encounter.targetRank;
      if (encounter.targetRank < state.progress.arenaBestRank) {
        state.progress.arenaBestRank = encounter.targetRank;
      }
      lootLog.push(`順位昇格→${encounter.targetRank.toLocaleString('en-US')}位!`);
    }
    for (const ms of ARENA_MILESTONES) {
      const k = `rank_${ms.rank}`;
      if (state.progress.arenaBestRank <= ms.rank && !state.progress.arenaClaimed[k]) {
        state.progress.arenaClaimed[k] = true;
        if (ms.type === 'char') { grantCharacterOrShards(state, ms.id); lootLog.push(`★${ms.label}`); }
        else if (ms.type === 'pet') { grantPet(state, ms.id); lootLog.push(`★${ms.label}`); }
        else if (ms.type === 'gems') {
          state.currencies.gems += ms.qty;
          grantEquipment(state, 'eq_arena_gladius', 5, 'mythic');
          lootLog.push(`★${ms.label}`);
        }
      }
    }
  }

  // 総力戦 最終フェーズ制圧報酬
  if (encounter.mode === 'assault' && encounter.phaseIdx === encounter.totalPhases - 1) {
    const op = ASSAULT_OPERATIONS.find((o) => o.id === encounter.opId);
    if (op && !state.progress.assaultClears[op.id]) {
      state.progress.assaultClears[op.id] = true;
      const fc = op.firstClearReward;
      if (fc?.type === 'char') {
        grantCharacterOrShards(state, fc.id);
        lootLog.push(`★${fc.label}`);
      }
    }
  }

  // DPS木人計測記録
  if (encounter.isDummy && summary) {
    const prevDps = state.progress.lastDummyDps || 0;
    const dps = Math.round(summary.totalAllyDps || 0);
    state.progress.lastDummyDps = dps;
    if (dps > state.progress.bestDummyDps) state.progress.bestDummyDps = dps;
    lootLog.push(`計測DPS: ${dps.toLocaleString('en-US')}/s (前回比 ${prevDps ? `${dps >= prevDps ? '+' : ''}${Math.round((dps - prevDps) / prevDps * 100)}%` : '初回'})`);
  }

  saveState(state);
  return lootLog;
}

// ===== 闘技場ショップ / 総力戦ショップ交換 =====
export function purchaseArenaShop(state, itemId) {
  const item = ARENA_SHOP.find((i) => i.id === itemId);
  if (!item) return { ok: false };
  if (state.currencies.arenaMedal < item.cost) return { ok: false, message: '闘技勲章が不足しています' };
  state.currencies.arenaMedal -= item.cost;
  if (item.type === 'charOrShard') {
    const res = grantCharacterOrShards(state, item.targetId, item.qty);
    saveState(state);
    return { ok: true, message: res.isNew ? `${res.char.name}が加入！` : `${res.char.name}の欠片+${res.shardsGained}` };
  }
  if (item.type === 'shard') {
    state.shards[item.targetId] = (state.shards[item.targetId] || 0) + item.qty;
    saveState(state);
    return { ok: true, message: `${item.label}を獲得` };
  }
  // ショップ交換品は自動売却対象外
  const eq = grantEquipment(state, item.targetId, 2.2, null, { allowAutoSell: false });
  saveState(state);
  return { ok: true, message: `[${QUALITY_MAP[eq.quality].label}]${EQUIP_TEMPLATE_MAP[eq.templateId].name}を獲得` };
}

export function purchaseAssaultShop(state, itemId) {
  const item = ASSAULT_SHOP.find((i) => i.id === itemId);
  if (!item) return { ok: false };
  if (state.currencies.assaultToken < item.cost) return { ok: false, message: '総力戦証が不足しています' };
  state.currencies.assaultToken -= item.cost;
  if (item.type === 'pet') {
    const r = grantPet(state, item.targetId);
    saveState(state);
    return { ok: true, message: r.isNew ? `ペット「${r.pet.name}」加入！` : `所持済みのため星晶+120` };
  }
  const res = grantCharacterOrShards(state, item.targetId, item.qty);
  saveState(state);
  return { ok: true, message: res.isNew ? `${res.char.name}が加入！` : `${res.char.name}の欠片+${res.shardsGained}` };
}
