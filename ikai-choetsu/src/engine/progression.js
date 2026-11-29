// キャラ戦力計算（基礎/補正分離）・5本柱育成・戦歴適応・属性/種族/宿縁/結界陣シナジー・試練/枷検証
import { CHARACTER_MAP } from '../config/characters.js';
import {
  PET_MAP, GENERIC_ABILITY_MAP, CREST_SET_MAP, TATTOO_MAP, UNIQUE_EQUIP_MAP,
} from '../config/items.js';
import {
  BONDS, ELEMENT_MAP, FORMATION_MAP, RACE_MAP, RARITY_MAP, SHACKLES,
} from '../config/constants.js';

export function getSoulRank(exp) {
  const e = Math.max(0, Number(exp) || 0);
  // 0..10ランク
  const thresholds = [0, 80, 200, 380, 620, 950, 1400, 2000, 2800, 3800, 5200];
  let rank = 0;
  for (let i = 1; i < thresholds.length; i++) {
    if (e >= thresholds[i]) rank = i;
  }
  const next = thresholds[Math.min(rank + 1, thresholds.length - 1)];
  const prev = thresholds[rank];
  const progress = rank >= 10 ? 1 : Math.max(0, Math.min(1, (e - prev) / Math.max(1, next - prev)));
  return { rank, exp: e, next, progress };
}

/**
 * 行動履歴に応じた「戦歴適応」自動成長ボーナスと次Lv進捗率を算出
 */
export function computeBattleAdaptation(history = {}) {
  const calcTier = (val, steps) => {
    let lv = 0;
    for (let i = 0; i < steps.length; i++) {
      if (val >= steps[i]) lv = i + 1;
    }
    const prev = lv === 0 ? 0 : steps[lv - 1];
    const next = lv >= steps.length ? steps[steps.length - 1] : steps[lv];
    const ratio = lv >= steps.length ? 1 : Math.max(0, Math.min(1, (val - prev) / Math.max(1, next - prev)));
    return { lv, val, next, ratio };
  };

  const dmg = calcTier(history.damage || 0, [3000, 12000, 35000, 90000, 220000, 500000, 1200000, 2800000]);
  const tank = calcTier(history.taken || 0, [1500, 6000, 18000, 48000, 120000, 280000, 650000, 1500000]);
  const heal = calcTier(history.healed || 0, [1200, 5000, 15000, 40000, 100000, 240000, 550000, 1200000]);
  const cc = calcTier(history.ccCount || 0, [4, 12, 26, 48, 80, 130, 200, 300]);

  return {
    dmgTier: dmg.lv, tankTier: tank.lv, healTier: heal.lv, ccTier: cc.lv,
    progress: { dmg, tank, heal, cc },
    atkPct: dmg.lv * 0.02,
    pen: dmg.lv * 0.015,
    hpPct: tank.lv * 0.025,
    defPct: tank.lv * 0.025,
    healPct: heal.lv * 0.025,
    shieldPct: heal.lv * 0.02,
    acc: cc.lv * 0.025,
    spdPct: cc.lv * 0.012,
  };
}

/**
 * 紋章4枠のセット共鳴を集計
 */
export function evaluateCrestSets(crestIds, inventoryCrests) {
  const counts = {};
  for (const cid of crestIds || []) {
    if (!cid) continue;
    const item = inventoryCrests.find((x) => x.uid === cid);
    if (!item) continue;
    counts[item.setId] = (counts[item.setId] || 0) + 1;
  }
  const active = [];
  for (const [setId, count] of Object.entries(counts)) {
    const def = CREST_SET_MAP[setId];
    if (!def) continue;
    if (count >= 2) {
      active.push({ setId, name: def.name, color: def.color, count, tier: count >= 4 ? 4 : 2, def });
    }
  }
  return active;
}

/**
 * キャラ1体の詳細ステータスを「基礎値（base）」と「補正値（bonus）」に完全分離して算出
 */
export function computeCharacterStats(state, charId) {
  const def = CHARACTER_MAP[charId];
  const owned = state.roster[charId];
  if (!def || !owned) return null;

  const lv = owned.level || 1;
  const aw = owned.awaken || 0;
  const awMult = 1 + aw * 0.09;
  const soul = getSoulRank(owned.soulExp || 0);
  const soulMult = 1 + soul.rank * 0.025;

  // 基礎値（レベル・覚醒・魂環）
  const base = {
    hp: Math.round((def.base.hp + def.growth.hp * (lv - 1)) * awMult * soulMult),
    atk: Math.round((def.base.atk + def.growth.atk * (lv - 1)) * awMult * soulMult),
    def: Math.round((def.base.def + def.growth.def * (lv - 1)) * awMult * soulMult),
    spd: Math.round((def.base.spd + def.growth.spd * (lv - 1)) * (1 + aw * 0.015)),
    crit: def.base.crit,
    critDmg: def.base.critDmg,
    pen: def.base.pen,
    acc: def.base.acc,
    res: def.base.res,
  };

  // 補正値集計
  const flat = { hp: 0, atk: 0, def: 0, spd: 0, crit: 0, critDmg: 0, pen: 0, acc: 0, res: 0 };
  const pct = { hp: 0, atk: 0, def: 0, spd: 0 };
  const combatMods = {
    dmgPct: 0, takenAdd: 0, dmgCut: 0, drain: 0, healPct: 0, shieldPct: 0,
    cdRate: 0, cdCut: 0, ultRate: 0, ultDmgPct: 0, dotPct: 0,
    debuffDurAdd: 0, ccDurBonus: 0, startAtb: 0, startUlt: 0, startShield: 0,
    evadeAdd: 0, thornsDef: 0, hitUlt: 0, executeBonus: 0, executeCrit: 0,
    petBoost: 0, petDouble: false, cheatDeath: 0, elemMastery: 0,
    basicPenalty: 0, directPenalty: 0, healTakenPenalty: 0, coverTeam: 0,
    vsBreakCast: 0, breakAdd: 0, regenPct: 0, openingBurst: null,
    uniqueKeys: [],
    crestSet4: [],
    starMods: {},
    petDef: null,
    belovedUnlocked: Boolean(owned.belovedUnlocked),
    belovedLv: owned.belovedLevel || 0,
    soulRank: soul.rank,
  };

  const applyStatObj = (obj, scale = 1) => {
    if (!obj) return;
    if (obj.hp) flat.hp += obj.hp * scale;
    if (obj.atk) flat.atk += obj.atk * scale;
    if (obj.def) flat.def += obj.def * scale;
    if (obj.spd) flat.spd += obj.spd * scale;
    if (obj.crit) flat.crit += obj.crit * scale;
    if (obj.critDmg) flat.critDmg += obj.critDmg * scale;
    if (obj.pen) flat.pen += obj.pen * scale;
    if (obj.acc) flat.acc += obj.acc * scale;
    if (obj.res) flat.res += obj.res * scale;
    if (obj.hpPct) pct.hp += obj.hpPct * scale;
    if (obj.atkPct) pct.atk += obj.atkPct * scale;
    if (obj.defPct) pct.def += obj.defPct * scale;
    if (obj.spdPct) pct.spd += obj.spdPct * scale;
    if (obj.drain) combatMods.drain += obj.drain * scale;
    if (obj.dmgPct) combatMods.dmgPct += obj.dmgPct * scale;
    if (obj.takenAdd) combatMods.takenAdd += obj.takenAdd * scale;
    if (obj.dmgCut) combatMods.dmgCut += obj.dmgCut * scale;
    if (obj.healPct) combatMods.healPct += obj.healPct * scale;
    if (obj.shieldPct) combatMods.shieldPct += obj.shieldPct * scale;
    if (obj.cdRate) combatMods.cdRate += obj.cdRate * scale;
    if (obj.cdCut) combatMods.cdCut += obj.cdCut * scale;
    if (obj.ultRate) combatMods.ultRate += obj.ultRate * scale;
    if (obj.ultDmgPct) combatMods.ultDmgPct += obj.ultDmgPct * scale;
    if (obj.dotPct) combatMods.dotPct += obj.dotPct * scale;
    if (obj.debuffDurAdd) combatMods.debuffDurAdd += obj.debuffDurAdd * scale;
    if (obj.ccDurBonus) combatMods.ccDurBonus += obj.ccDurBonus * scale;
    if (obj.startAtb) combatMods.startAtb += obj.startAtb * scale;
    if (obj.startUlt) combatMods.startUlt += obj.startUlt * scale;
    if (obj.startShield) combatMods.startShield += obj.startShield * scale;
    if (obj.evadeAdd) combatMods.evadeAdd += obj.evadeAdd * scale;
    if (obj.thornsDef) combatMods.thornsDef += obj.thornsDef * scale;
    if (obj.hitUlt) combatMods.hitUlt += obj.hitUlt * scale;
    if (obj.executeBonus) combatMods.executeBonus += obj.executeBonus * scale;
    if (obj.executeCrit) combatMods.executeCrit += obj.executeCrit * scale;
    if (obj.petBoost) combatMods.petBoost += obj.petBoost * scale;
    if (obj.petDouble) combatMods.petDouble = true;
    if (obj.cheatDeath) combatMods.cheatDeath = Math.max(combatMods.cheatDeath, obj.cheatDeath);
    if (obj.elemMastery) combatMods.elemMastery += obj.elemMastery * scale;
    if (obj.basicPenalty) combatMods.basicPenalty += obj.basicPenalty * scale;
    if (obj.directPenalty) combatMods.directPenalty += obj.directPenalty * scale;
    if (obj.healTakenPenalty) combatMods.healTakenPenalty += obj.healTakenPenalty * scale;
    if (obj.coverTeam) combatMods.coverTeam += obj.coverTeam * scale;
    if (obj.vsBreakCast) combatMods.vsBreakCast += obj.vsBreakCast * scale;
    if (obj.breakAdd) combatMods.breakAdd += obj.breakAdd * scale;
    if (obj.regenPct) combatMods.regenPct += obj.regenPct * scale;
    if (obj.openingBurst) combatMods.openingBurst = obj.openingBurst;
  };

  // 1. 戦歴適応（行動履歴による自然成長）
  const adapt = computeBattleAdaptation(owned.history);
  applyStatObj(adapt);

  // 2. 汎用アビリティ（2枠）
  for (const gaId of owned.genericAbilities || []) {
    if (!gaId) continue;
    const ga = GENERIC_ABILITY_MAP[gaId];
    if (ga) applyStatObj(ga.mod);
  }

  // 3. 刺青（1枠：ハイリスク・ハイリターン）
  if (owned.tattooId && TATTOO_MAP[owned.tattooId]) {
    applyStatObj(TATTOO_MAP[owned.tattooId].mod);
  }

  // 4. 星脈（3段二択分岐）
  const picks = owned.starVeinPicks || ['a', 'a', 'a'];
  def.starVeins.forEach((tierObj, idx) => {
    const choice = picks[idx] === 'b' ? tierObj.b : tierObj.a;
    if (choice && choice.mod) {
      applyStatObj(choice.mod);
      Object.assign(combatMods.starMods, choice.mod);
    }
  });

  // 5. 専用愛用品
  if (owned.belovedUnlocked && def.beloved) {
    const bScale = 1 + (owned.belovedLevel || 0) * 0.14;
    applyStatObj(def.beloved.stat, bScale);
  }

  // 6. 装備（武器・防具・装飾）
  for (const slot of ['weapon', 'armor', 'accessory']) {
    const uid = owned.equips?.[slot];
    if (!uid) continue;
    const eq = state.inventory.equips.find((x) => x.uid === uid);
    if (!eq) continue;
    const lvScale = 1 + (eq.level || 0) * 0.08;
    applyStatObj(eq.mainStats, lvScale);
    if (eq.prefixBonus) applyStatObj(eq.prefixBonus, 1);
    for (const sub of eq.subStats || []) {
      applyStatObj({ [sub.key]: sub.val }, 1 + (eq.level || 0) * 0.03);
    }
    if (eq.uniqueId && UNIQUE_EQUIP_MAP[eq.uniqueId]) {
      combatMods.uniqueKeys.push(UNIQUE_EQUIP_MAP[eq.uniqueId].uniqueKey);
    }
  }

  // 7. ペット（装備枠）
  const petId = owned.equips?.pet;
  if (petId && PET_MAP[petId]) {
    const petDef = PET_MAP[petId];
    combatMods.petDef = petDef;
    const petScale = (1 + (combatMods.petBoost || 0) * 0.78) * (combatMods.petDouble ? 2 : 1);
    applyStatObj(petDef.stats, petScale);
  }

  // 8. 刻印（3枠）
  for (const eid of owned.engravings || []) {
    if (!eid) continue;
    const eng = state.inventory.engravings.find((x) => x.uid === eid);
    if (!eng) continue;
    const eScale = 1 + (eng.level || 0) * 0.1;
    applyStatObj({ [eng.mainKey]: eng.mainVal }, eScale);
    for (const sub of eng.subStats || []) {
      applyStatObj({ [sub.key]: sub.val }, 1);
    }
  }

  // 9. 紋章（4枠＋2/4セット共鳴）
  for (const cid of owned.crests || []) {
    if (!cid) continue;
    const cr = state.inventory.crests.find((x) => x.uid === cid);
    if (!cr) continue;
    const cScale = 1 + (cr.level || 0) * 0.08;
    applyStatObj({ [cr.mainKey]: cr.mainVal }, cScale);
    for (const sub of cr.subStats || []) {
      applyStatObj({ [sub.key]: sub.val }, 1);
    }
  }
  const activeCrests = evaluateCrestSets(owned.crests, state.inventory.crests);
  for (const ac of activeCrests) {
    applyStatObj(ac.def.mod2);
    if (ac.tier >= 4) {
      applyStatObj(ac.def.mod4);
      combatMods.crestSet4.push(ac.setId);
    }
  }

  // 最終ステータス算出（基礎＋補正を明確分離）
  const bonus = {
    hp: Math.round(flat.hp + base.hp * pct.hp),
    atk: Math.round(flat.atk + base.atk * pct.atk),
    def: Math.round(flat.def + base.def * pct.def),
    spd: Math.round(flat.spd + base.spd * pct.spd),
    crit: Number(flat.crit.toFixed(3)),
    critDmg: Number(flat.critDmg.toFixed(3)),
    pen: Number(flat.pen.toFixed(3)),
    acc: Number(flat.acc.toFixed(3)),
    res: Number(flat.res.toFixed(3)),
  };

  const total = {
    hp: Math.max(200, base.hp + bonus.hp),
    atk: Math.max(40, base.atk + bonus.atk),
    def: Math.max(20, base.def + bonus.def),
    spd: Math.max(45, base.spd + bonus.spd),
    crit: Math.max(0.02, Math.min(1.0, base.crit + bonus.crit)),
    critDmg: Math.max(1.2, base.critDmg + bonus.critDmg),
    pen: Math.max(0, Math.min(0.85, base.pen + bonus.pen)),
    acc: Math.max(0, Math.min(1.5, base.acc + bonus.acc)),
    res: Math.max(0, Math.min(0.85, base.res + bonus.res)),
  };

  const power = Math.round(
    total.hp * 0.42 +
    total.atk * 4.4 +
    total.def * 2.9 +
    total.spd * 7.2 +
    total.crit * 900 +
    (total.critDmg - 1.5) * 650 +
    total.pen * 1100 +
    total.acc * 500 +
    total.res * 500 +
    (owned.belovedUnlocked ? 420 : 0) +
    combatMods.uniqueKeys.length * 360 +
    (combatMods.petDef ? 320 : 0)
  );

  return {
    def, owned, base, bonus, total, power, soul, adapt, activeCrests, combatMods,
  };
}

/**
 * パーティ全体の属性・種族・宿縁・結界陣シナジーと総合戦力を算出
 */
export function evaluatePartySynergies(state) {
  const slots = state.party.slots || [null, null, null, null];
  const memberIds = slots.filter((id) => id && state.roster[id]);
  const members = memberIds.map((id) => computeCharacterStats(state, id)).filter(Boolean);

  const elemCounts = {};
  const raceCounts = {};
  for (const m of members) {
    elemCounts[m.def.element] = (elemCounts[m.def.element] || 0) + 1;
    raceCounts[m.def.race] = (raceCounts[m.def.race] || 0) + 1;
  }

  const elemSynergies = [];
  const distinctElems = Object.keys(elemCounts).length;
  for (const [elId, count] of Object.entries(elemCounts)) {
    if (count >= 2) {
      const elDef = ELEMENT_MAP[elId];
      const bonusPct = count === 2 ? 8 : count === 3 ? 15 : 24;
      elemSynergies.push({
        id: `el_${elId}`,
        name: `${elDef.name}共鳴(${count})`,
        desc: `${elDef.name}属性味方の攻撃・HP+${bonusPct}%`,
        element: elId,
        count,
        bonusPct: bonusPct / 100,
      });
    }
  }
  if (distinctElems >= 4) {
    elemSynergies.push({
      id: 'el_rainbow',
      name: '四元調和(4)',
      desc: '4属性混成：味方全員の与ダメ+12%・速度+8%',
      rainbow: true,
      bonusPct: 0.12,
    });
  }

  const raceSynergies = [];
  const distinctRaces = Object.keys(raceCounts).length;
  for (const [rId, count] of Object.entries(raceCounts)) {
    if (count >= 2) {
      const rDef = RACE_MAP[rId];
      const desc = count >= 4 ? rDef.synergy4 : count === 3 ? rDef.synergy3 : rDef.synergy2;
      raceSynergies.push({
        id: `rc_${rId}`,
        name: `${rDef.name}共鳴(${count})`,
        desc,
        race: rId,
        count,
      });
    }
  }
  if (distinctRaces >= 4) {
    raceSynergies.push({
      id: 'rc_diverse',
      name: '万象交差(4)',
      desc: '4種族混成：全員の会心率+10%・被ダメ-8%',
      diverse: true,
    });
  }

  // 宿縁シナジー（10種）
  const activeBonds = [];
  for (const bond of BONDS) {
    const matched = bond.members.filter((id) => memberIds.includes(id));
    if (matched.length >= bond.minCount) {
      activeBonds.push({ ...bond, matchedCount: matched.length });
    }
  }

  const formation = FORMATION_MAP[state.party.formationId] || FORMATION_MAP.balanced;
  const rawPower = members.reduce((sum, m) => sum + m.power, 0);
  const synMult = 1 + elemSynergies.length * 0.04 + raceSynergies.length * 0.04 + activeBonds.length * 0.06;
  const totalPower = Math.round(rawPower * synMult);

  return {
    slots,
    memberIds,
    members,
    formation,
    elemSynergies,
    raceSynergies,
    activeBonds,
    distinctElems,
    totalPower,
  };
}

/**
 * 制約試練および枷の出撃条件をチェック
 */
export function validateBattleRules(state, rule = null, activeShackles = []) {
  const slots = state.party.slots.filter((id) => id && state.roster[id]);
  if (slots.length === 0) {
    return { ok: false, reason: 'パーティにキャラを1人以上編成してください' };
  }
  const defs = slots.map((id) => CHARACTER_MAP[id]);

  // 枷チェック（精鋭の枷＝3人以下）
  for (const shId of activeShackles || []) {
    const sh = SHACKLES.find((s) => s.id === shId);
    if (sh?.mod?.maxUnits && slots.length > sh.mod.maxUnits) {
      return { ok: false, reason: `「${sh.name}」有効中は${sh.mod.maxUnits}人以下で編成してください` };
    }
  }

  if (!rule) return { ok: true };
  if (rule.maxUnits && slots.length > rule.maxUnits) {
    return { ok: false, reason: `この試練は${rule.maxUnits}人以下で編成する必要があります` };
  }
  if (rule.onlyElement && defs.some((d) => d.element !== rule.onlyElement)) {
    const name = ELEMENT_MAP[rule.onlyElement]?.name || '';
    return { ok: false, reason: `${name}属性のみで編成してください` };
  }
  if (rule.onlyElements && defs.some((d) => !rule.onlyElements.includes(d.element))) {
    return { ok: false, reason: '指定された属性のみで編成してください' };
  }
  if (rule.onlyRaces && defs.some((d) => !rule.onlyRaces.includes(d.race))) {
    return { ok: false, reason: '指定された種族のみで編成してください' };
  }
  if (rule.banRole && defs.some((d) => d.role === rule.banRole)) {
    return { ok: false, reason: '禁止ロールのキャラを編成から外してください' };
  }
  return { ok: true };
}
