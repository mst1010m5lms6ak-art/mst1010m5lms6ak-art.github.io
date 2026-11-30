// Central Game State, Build Stat Calculator, Synergy Engine, Arena Generator, Auto-Sell, Summon, Craft & Exchange
import {
  BALANCE,
  RARITY_META,
  QUALITIES,
  EQUIP_KINDS,
  ELEMENTS,
  RACES
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { PETS, PET_MAP } from '../data/pets.js';
import { EQUIP_SETS, EQUIPMENT_TEMPLATES, EQUIP_TEMPLATE_MAP } from '../data/equipment.js';
import {
  GENERIC_ABILITIES,
  ENGRAVINGS,
  CRESTS,
  SACRED_VEINS,
  TATTOOS,
  GATES,
  SYNERGIES
} from '../data/progression.js';
import { NORMAL_CHAPTERS, RAIDS, TOTAL_WAR_REWARDS } from '../data/stages.js';
import { createRng, makeRandomSeed } from './rng.js';
import { saveGameState, loadGameState, clearGameState } from './storage.js';
import { sound } from './audio.js';

const ENGRAVING_MAP = Object.fromEntries(ENGRAVINGS.map((e) => [e.id, e]));
const CREST_MAP = Object.fromEntries(CRESTS.map((c) => [c.id, c]));
const TATTOO_MAP = Object.fromEntries(TATTOOS.map((t) => [t.id, t]));
const GENERIC_MAP = Object.fromEntries(GENERIC_ABILITIES.map((g) => [g.id, g]));
const ALL_VEIN_NODES = Object.fromEntries(
  SACRED_VEINS.branches.flatMap((b) => b.nodes.map((n) => [n.id, n]))
);

export function createInitialState() {
  const ownedChars = {};
  const initialChars = CHARACTERS.filter((c) => c.acquire === 'initial');
  for (const c of initialChars) {
    ownedChars[c.id] = makeCharProgress();
  }

  const starterEquips = [
    { uid: 'eq_init_1', templateId: 'eq_set_ember_w', quality: 1 },
    { uid: 'eq_init_2', templateId: 'eq_set_ember_a', quality: 1 },
    { uid: 'eq_init_3', templateId: 'eq_set_tide_a', quality: 1 },
    { uid: 'eq_init_4', templateId: 'eq_set_gale_c', quality: 1 }
  ];
  ownedChars.ch_ren.equip.weapon = 'eq_init_1';
  ownedChars.ch_ren.equip.armor = 'eq_init_2';
  ownedChars.ch_garudo.equip.armor = 'eq_init_3';
  ownedChars.ch_mirei.equip.accessory = 'eq_init_4';

  const st = {
    version: 1,
    tutorialDone: false,
    rank: 1,
    rankExp: 0,
    nextEquipUid: 100,
    resources: {
      gold: 600,
      summonMat: 20, // Allows trying Summon early while still farming確定 drops
      veinMat: 6,
      gateStone: 4,
      arenaMedal: 0,
      raidMats: { raid_ignis: 0, raid_glacier: 0, raid_gale: 0, raid_abyss: 0 }
    },
    shards: {},
    ownedChars,
    ownedPets: { pet_moko: { obtained: true, dupCount: 0 } },
    unlockedEngravings: ENGRAVINGS.filter((e) => e.unlockedDefault).map((e) => e.id),
    unlockedCrests: CRESTS.filter((c) => c.unlockedDefault).map((c) => c.id),
    inventory: starterEquips,
    party: ['ch_ren', 'ch_garudo', 'ch_seria', 'ch_mirei'],
    partyPet: 'pet_moko',
    arenaRegParty: ['ch_ren', 'ch_garudo', 'ch_seria', 'ch_mirei'],
    arenaRegPet: 'pet_moko',
    arenaOpponents: [],
    totalWarTeams: [
      { chars: ['ch_ren', 'ch_garudo', 'ch_seria', 'ch_mirei'], pet: 'pet_moko' },
      { chars: ['ch_noa', null, null, null], pet: null },
      { chars: [null, null, null, null], pet: null }
    ],
    progress: {
      clearedNormal: [],
      towerCleared: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
      raidMaxLv: { raid_ignis: 1, raid_glacier: 1, raid_gale: 1, raid_abyss: 1 },
      clearedTraining: [],
      totalWarBestScore: 0,
      totalWarClaimed: [],
      seenEnemies: [],
      seenEquips: starterEquips.map((e) => e.templateId)
    },
    summonPity: { char: 0, pet: 0 },
    autoSell: {
      enabled: false,
      maxQuality: 0, // Sell up to 粗悪 (0) by default when enabled
      protectRaid: true,
      protectArena: true
    },
    doctrine: 'balanced',
    settings: {
      seVolume: 0.75,
      seMuted: false
    },
    replays: {} // { [mode]: { title, seed, partySnap, enemiesSnap, stageMeta, resultSummary, savedAt } }
  };

  st.arenaOpponents = generateArenaOpponents(st);
  return st;
}

export function makeCharProgress() {
  return {
    gate: 0, // 0..7 (扉Ⅰ〜Ⅶ)
    relicUnlocked: false,
    equip: { weapon: null, armor: null, accessory: null },
    genericAbilities: ['ga_swift'], // 1 slot base; +1 at Gate III, +1 at Gate VI
    engravings: ['eng_atk1', null, null], // 3 slots
    crest: 'cr_dawn',
    veins: [], // unlocked node IDs
    tattoo: 'tat_none'
  };
}

export function getRankExpNeeded(rank) {
  return BALANCE.RANK_EXP_BASE + (rank - 1) * BALANCE.RANK_EXP_STEP;
}

export function getMaxAutoRuns(rank) {
  return BALANCE.MAX_AUTO_RUNS_BASE + Math.floor((rank - 1) / 3) * 5;
}

export function getGenericSlotCount(gate) {
  let slots = 1;
  if (gate >= 3) slots += 1;
  if (gate >= 6) slots += 1;
  return slots;
}

// Compute active Synergies for a party of character IDs
export function evaluateSynergies(charIds) {
  const valid = charIds.filter(Boolean).map((id) => CHARACTER_MAP[id]).filter(Boolean);
  const elCount = {};
  const raceCount = {};
  const roleSet = new Set();
  for (const c of valid) {
    elCount[c.element] = (elCount[c.element] || 0) + 1;
    raceCount[c.race] = (raceCount[c.race] || 0) + 1;
    roleSet.add(c.role);
  }
  const active = [];
  for (const syn of SYNERGIES) {
    if (syn.kind === 'element') {
      const cnt = elCount[syn.key] || 0;
      if (cnt >= syn.req) {
        active.push({ ...syn, tier: cnt >= 4 ? 2 : 1, count: cnt });
      }
    } else if (syn.kind === 'mixedElement') {
      if (valid.length === 4 && Object.keys(elCount).length === 4) {
        active.push({ ...syn, tier: 1, count: 4 });
      }
    } else if (syn.kind === 'race') {
      const cnt = raceCount[syn.key] || 0;
      if (cnt >= syn.req) {
        active.push({ ...syn, tier: 1, count: cnt });
      }
    } else if (syn.kind === 'roleCombo') {
      if (syn.roles.every((r) => roleSet.has(r))) {
        active.push({ ...syn, tier: 1, count: syn.roles.length });
      }
    }
  }
  return active;
}

// Compute full effective stats & combat modifiers for a character in a given party + pet context
export function computeCharacterBuild(state, charId, partyIds = null, petId = null) {
  const def = CHARACTER_MAP[charId];
  if (!def) return null;
  const prog = state.ownedChars[charId] || makeCharProgress();
  const rar = RARITY_META[def.rarity];

  let hpFlat = 0, atkFlat = 0, defFlat = 0, spdFlat = 0;
  let hpPct = 0, atkPct = 0, defPct = 0, spdPct = 0;
  let crit = def.base.crit;
  let critDmg = def.base.critDmg;
  let effHit = def.base.effHit;
  let effRes = def.base.effRes;

  const mods = {
    defPen: 0,
    healPower: 0,
    lifesteal: 0,
    dmgMult: 0,
    dmgReduce: 0,
    dmgTakenMult: 0,
    startAtb: 0,
    waveShieldPct: 0,
    lowHpDmgBonus: 0,
    elemAdvBonus: 0,
    castAtbGain: 0,
    executeBonus: 0,
    selfCleanseChance: 0,
    thornsDefRatio: 0,
    bossDmgBonus: 0,
    skill12Bonus: 0,
    skill3Bonus: 0,
    skillMultBonus: 0,
    singleSkillBonus: 0,
    singleSkillPenalty: 0,
    aoeSkillBonus: 0,
    aoeSkillPenalty: 0,
    healReceivedPenalty: 0,
    noCrit: false,
    uniqueAwaken: false,
    setEffects: [],
    activeCrest: prog.crest ? CREST_MAP[prog.crest] : null
  };

  function applyBag(bag, mult = 1) {
    if (!bag) return;
    if (bag.hp) hpFlat += bag.hp * mult;
    if (bag.atk) atkFlat += bag.atk * mult;
    if (bag.def) defFlat += bag.def * mult;
    if (bag.spd) spdFlat += bag.spd * mult;
    if (bag.spdFlat) spdFlat += bag.spdFlat * mult;
    if (bag.hpPct) hpPct += bag.hpPct * mult;
    if (bag.atkPct) atkPct += bag.atkPct * mult;
    if (bag.defPct) defPct += bag.defPct * mult;
    if (bag.spdPct) spdPct += bag.spdPct * mult;
    if (bag.allPct) {
      hpPct += bag.allPct * mult;
      atkPct += bag.allPct * mult;
      defPct += bag.allPct * mult;
    }
    if (bag.crit) crit += bag.crit * mult;
    if (bag.critDmg) critDmg += bag.critDmg * mult;
    if (bag.effHit) effHit += bag.effHit * mult;
    if (bag.effRes) effRes += bag.effRes * mult;
    for (const k of [
      'defPen', 'healPower', 'lifesteal', 'dmgMult', 'dmgReduce', 'dmgTakenMult',
      'startAtb', 'waveShieldPct', 'lowHpDmgBonus', 'elemAdvBonus', 'castAtbGain',
      'executeBonus', 'selfCleanseChance', 'thornsDefRatio', 'bossDmgBonus',
      'skill12Bonus', 'skill3Bonus', 'skillMultBonus', 'singleSkillBonus',
      'singleSkillPenalty', 'aoeSkillBonus', 'aoeSkillPenalty', 'healReceivedPenalty'
    ]) {
      if (bag[k]) mods[k] += bag[k] * mult;
    }
    if (bag.noCrit) mods.noCrit = true;
    if (bag.uniqueAwaken) mods.uniqueAwaken = true;
  }

  // 1. Player RANK global bonus
  const rankBonus = (Math.max(1, state.rank) - 1) * BALANCE.RANK_STAT_PER_LEVEL;
  hpPct += rankBonus;
  atkPct += rankBonus;
  defPct += rankBonus;

  // 2. Seven Gates (扉Ⅰ〜Ⅶ)
  let relicBoost = 1;
  for (let g = 1; g <= prog.gate; g++) {
    const gDef = GATES[g - 1];
    if (!gDef) continue;
    applyBag(gDef.bonus, 1);
    if (gDef.bonus.relicBoost) relicBoost += gDef.bonus.relicBoost;
  }

  // 3. Relic (愛用品)
  if (prog.relicUnlocked && def.relic && def.relic.stat) {
    applyBag(def.relic.stat, relicBoost);
  }

  // 4. Equipment & Quality & Set Effects
  const setCounts = {};
  const equippedInstances = {};
  for (const kind of EQUIP_KINDS) {
    const uid = prog.equip[kind];
    if (!uid) continue;
    const inst = state.inventory.find((x) => x.uid === uid);
    if (!inst) continue;
    const tmpl = EQUIP_TEMPLATE_MAP[inst.templateId];
    if (!tmpl) continue;
    equippedInstances[kind] = { inst, tmpl };
    const qMult = (QUALITIES[inst.quality] || QUALITIES[1]).mult;
    applyBag(tmpl.stats, qMult);
    setCounts[tmpl.setId] = (setCounts[tmpl.setId] || 0) + 1;
  }

  const activeSets = [];
  for (const [setId, cnt] of Object.entries(setCounts)) {
    const sDef = EQUIP_SETS[setId];
    if (!sDef) continue;
    if (cnt >= 2) {
      applyBag(sDef.bonus2, 1);
      activeSets.push({ setId, name: sDef.name, pieces: cnt, bonus2: true, bonus3: cnt >= 3 });
    }
    if (cnt >= 3) {
      applyBag(sDef.bonus3, 1);
      mods.setEffects.push(sDef.bonus3);
    }
  }

  // 5. Generic Abilities
  const maxSlots = getGenericSlotCount(prog.gate);
  for (const gid of (prog.genericAbilities || []).slice(0, maxSlots)) {
    const gDef = GENERIC_MAP[gid];
    if (gDef) applyBag(gDef.effect, 1);
  }

  // 6. Engravings (刻印)
  for (const eid of prog.engravings || []) {
    if (!eid) continue;
    const eDef = ENGRAVING_MAP[eid];
    if (eDef) applyBag({ [eDef.stat]: eDef.val }, 1);
  }

  // 7. Sacred Veins (聖脈)
  for (const nid of prog.veins || []) {
    const nDef = ALL_VEIN_NODES[nid];
    if (nDef) applyBag(nDef.stat, 1);
  }

  // 8. Tattoo (刺青)
  if (prog.tattoo && TATTOO_MAP[prog.tattoo]) {
    applyBag(TATTOO_MAP[prog.tattoo].mod, 1);
  }

  // 9. Pet Aura
  const petDef = petId ? PET_MAP[petId] : null;
  if (petDef && petDef.aura) {
    applyBag(petDef.aura, 1);
  }

  // 10. Party Synergies
  const activeSynergies = partyIds ? evaluateSynergies(partyIds) : [];
  for (const syn of activeSynergies) {
    if (syn.id === 'syn_fire' && def.element === 'fire') atkPct += syn.tier === 2 ? 0.28 : 0.14;
    if (syn.id === 'syn_water' && def.element === 'water') {
      defPct += syn.tier === 2 ? 0.30 : 0.16;
      mods.healPower += 0.15;
      if (syn.tier === 2) mods.waveShieldPct += 0.18;
    }
    if (syn.id === 'syn_wind' && def.element === 'wind') {
      spdPct += syn.tier === 2 ? 0.20 : 0.10;
      mods.startAtb += 12;
    }
    if (syn.id === 'syn_light') {
      effRes += 18;
      hpPct += syn.tier === 2 ? 0.22 : 0.10;
    }
    if (syn.id === 'syn_dark') {
      effHit += 18;
      if (syn.tier === 2) mods.lifesteal += 0.06;
    }
    if (syn.id === 'syn_none' && def.element === 'none') {
      const b = syn.tier === 2 ? 0.24 : 0.12;
      hpPct += b; atkPct += b; defPct += b;
      mods.defPen += 0.10;
      if (syn.tier === 2) mods.dmgReduce += 0.12;
    }
    if (syn.id === 'syn_prism') {
      hpPct += 0.12; atkPct += 0.12; defPct += 0.12; spdFlat += 6;
    }
    if (syn.id === 'syn_human') { crit += 8; mods.skillMultBonus += 0.08; }
    if (syn.id === 'syn_dragon' && def.race === 'dragon') { hpPct += 0.16; atkPct += 0.14; }
    if (syn.id === 'syn_monster' && def.race === 'monster') { mods.lifesteal += 0.08; effHit += 15; }
    if (syn.id === 'syn_fairy' && def.race === 'fairy') { spdFlat += 8; mods.healPower += 0.18; }
    if (syn.id === 'syn_beast' && def.race === 'beast') { critDmg += 0.25; mods.startAtb += 15; }
    if (syn.id === 'syn_machine' && def.race === 'machine') { defPct += 0.18; mods.waveShieldPct += 0.15; }
    if (syn.id === 'syn_fortress') { mods.dmgReduce += 0.10; mods.healPower += 0.12; }
    if (syn.id === 'syn_blitz') { atkPct += 0.10; spdFlat += 6; }
    if (syn.id === 'syn_trinity') { hpPct += 0.08; atkPct += 0.08; defPct += 0.08; }
    if (syn.id === 'syn_tactician') { crit += 10; mods.defPen += 0.12; }
  }

  const finalHp = Math.max(200, Math.round((def.base.hp * rar.statMult + hpFlat) * Math.max(0.4, 1 + hpPct)));
  const finalAtk = Math.max(60, Math.round((def.base.atk * rar.statMult + atkFlat) * Math.max(0.4, 1 + atkPct)));
  const finalDef = Math.max(40, Math.round((def.base.def * rar.statMult + defFlat) * Math.max(0.35, 1 + defPct)));
  const finalSpd = Math.max(60, Math.round((def.base.spd + spdFlat) * Math.max(0.5, 1 + spdPct)));
  const finalCrit = mods.noCrit ? 0 : Math.max(0, Math.min(100, Math.round(crit)));
  const finalCritDmg = Math.max(1.2, Number(critDmg.toFixed(2)));
  const finalEffHit = Math.max(0, Math.round(effHit));
  const finalEffRes = Math.max(0, Math.round(effRes));

  // Combat Power calculation (reflects stats, rarity, gate, relic, sets, crest, veins)
  const rawPower =
    finalHp * 0.45 +
    finalAtk * 4.2 +
    finalDef * 3.1 +
    finalSpd * 7.5 +
    finalCrit * 12 +
    (finalCritDmg - 1) * 320 +
    (finalEffHit + finalEffRes) * 5 +
    prog.gate * 220 +
    (prog.relicUnlocked ? 260 : 0) +
    activeSets.length * 180;
  const power = Math.round(rawPower * rar.powerWeight);

  return {
    def,
    prog,
    stats: {
      hp: finalHp,
      atk: finalAtk,
      def: finalDef,
      spd: finalSpd,
      crit: finalCrit,
      critDmg: finalCritDmg,
      effHit: finalEffHit,
      effRes: finalEffRes
    },
    mods,
    activeSets,
    activeSynergies,
    equippedInstances,
    power
  };
}

export function computePartyPower(state, partyIds, petId) {
  const valid = (partyIds || []).filter(Boolean);
  let sum = 0;
  for (const id of valid) {
    const b = computeCharacterBuild(state, id, valid, petId);
    if (b) sum += b.power;
  }
  if (petId && PET_MAP[petId]) {
    const pr = RARITY_META[PET_MAP[petId].rarity];
    sum += Math.round(420 * pr.powerWeight);
  }
  const syns = evaluateSynergies(valid);
  sum += syns.length * 260;
  return sum;
}

// Roll Equipment Quality (higher quality = strictly lower probability)
export function rollEquipmentQuality(rng, bonusLuck = 0) {
  const r = rng();
  // Slight luck shift for high raid LV / boss drops while preserving strict rarity order
  let acc = 0;
  const weights = QUALITIES.map((q, idx) => {
    const boost = idx >= 3 ? 1 + bonusLuck * (idx - 2) * 0.28 : Math.max(0.45, 1 - bonusLuck * 0.14);
    return q.rate * boost;
  });
  const total = weights.reduce((a, b) => a + b, 0);
  for (let i = 0; i < QUALITIES.length; i++) {
    acc += weights[i] / total;
    if (r <= acc) return i;
  }
  return 0;
}

export function describeAutoSellRule(autoSell) {
  if (!autoSell.enabled) return '自動売却：停止中（ドロップ装備はすべて所持枠へ保管）';
  const qName = (QUALITIES[autoSell.maxQuality] || QUALITIES[0]).label;
  const keeps = [];
  if (autoSell.protectRaid) keeps.push('レイド装備');
  if (autoSell.protectArena) keeps.push('闘技場装備');
  const keepText = keeps.length ? `（${keeps.join('・')}は保護）` : '（保護なし）';
  return `品質「${qName}」以下を自動売却${keepText}`;
}

export function shouldAutoSell(state, equipInstance) {
  const cfg = state.autoSell;
  if (!cfg || !cfg.enabled) return false;
  const tmpl = EQUIP_TEMPLATE_MAP[equipInstance.templateId];
  if (!tmpl) return false;
  if (cfg.protectRaid && tmpl.source === 'raid') return false;
  if (cfg.protectArena && tmpl.source === 'arena') return false;
  return equipInstance.quality <= cfg.maxQuality;
}

export function getEquippedUidSet(state) {
  const set = new Set();
  for (const p of Object.values(state.ownedChars)) {
    if (p.equip.weapon) set.add(p.equip.weapon);
    if (p.equip.armor) set.add(p.equip.armor);
    if (p.equip.accessory) set.add(p.equip.accessory);
  }
  return set;
}

// Generate 3 PvE Arena Opponent Teams scaled dynamically from the player's Registered Arena Party Power!
export function generateArenaOpponents(state, seed = makeRandomSeed()) {
  const rng = createRng(seed);
  const regPower = Math.max(3200, computePartyPower(state, state.arenaRegParty, state.arenaRegPet));
  const tiers = [
    { id: 'tier_low', tierName: '堅実隊', powerMult: 0.84, medalBase: 26, scaleAdj: 0.86 },
    { id: 'tier_mid', tierName: '拮抗隊', powerMult: 1.00, medalBase: 40, scaleAdj: 1.00 },
    { id: 'tier_high', tierName: '強敵隊', powerMult: 1.22, medalBase: 62, scaleAdj: 1.18 }
  ];

  const pool = [...CHARACTERS];
  const petPool = [...PETS];
  const setIds = Object.keys(EQUIP_SETS);
  const teamNames = ['紅蓮先遣隊', '蒼盾守備団', '翠嵐遊撃班', '白光近衛隊', '深淵討伐組', '白鋼戦術班', '星辰の旅団', '真鍮義勇隊'];

  return tiers.map((t, idx) => {
    const picked = [];
    const used = new Set();
    while (picked.length < 4) {
      const c = pool[Math.floor(rng() * pool.length)];
      if (!used.has(c.id)) {
        used.add(c.id);
        picked.push(c.id);
      }
    }
    const pet = petPool[Math.floor(rng() * petPool.length)].id;
    const equipSetId = setIds[Math.floor(rng() * setIds.length)];
    const targetPower = Math.round(regPower * t.powerMult * (0.97 + rng() * 0.06));
    const powerRatio = Math.max(0.65, targetPower / 6500);
    const medalReward = Math.round(t.medalBase * (1 + Math.min(2.5, regPower / 18000)));
    const goldReward = Math.round(140 * t.powerMult * (1 + regPower / 15000));
    const squadName = teamNames[(idx * 3 + Math.floor(rng() * 3)) % teamNames.length];
    const synergies = evaluateSynergies(picked);

    return {
      id: `${t.id}_${seed}_${idx}`,
      tierName: t.tierName,
      squadName,
      chars: picked,
      petId: pet,
      equipSetId,
      power: targetPower,
      statScale: Number((powerRatio * t.scaleAdj).toFixed(3)),
      medalReward,
      goldReward,
      summonDrop: idx === 2 ? 4 : idx === 1 ? 3 : 2,
      synergies
    };
  });
}

// Check Special Training deployment restrictions
export function checkTrainingRule(training, charIds) {
  const chars = charIds.filter(Boolean).map((id) => CHARACTER_MAP[id]).filter(Boolean);
  if (chars.length === 0) return { ok: false, reason: '1体以上編成してください' };
  switch (training.ruleType) {
    case 'minElement': {
      const cnt = chars.filter((c) => c.element === training.ruleVal).length;
      return cnt >= training.ruleCount ? { ok: true } : { ok: false, reason: `${training.desc}（現在${cnt}体）` };
    }
    case 'onlyRarities': {
      const bad = chars.find((c) => !training.ruleVal.includes(c.rarity));
      return !bad ? { ok: true } : { ok: false, reason: `${bad.name}(${bad.rarity})は対象外です` };
    }
    case 'banRole': {
      const bad = chars.find((c) => c.role === training.ruleVal);
      return !bad ? { ok: true } : { ok: false, reason: `${bad.name}のロールは出撃不可です` };
    }
    case 'minRace': {
      const cnt = chars.filter((c) => c.race === training.ruleVal).length;
      return cnt >= training.ruleCount ? { ok: true } : { ok: false, reason: `${training.desc}（現在${cnt}体）` };
    }
    case 'allDiffElements': {
      const set = new Set(chars.map((c) => c.element));
      return set.size === chars.length ? { ok: true } : { ok: false, reason: '属性が重複しています' };
    }
    case 'anyRole': {
      const ok = chars.some((c) => training.ruleVal.includes(c.role));
      return ok ? { ok: true } : { ok: false, reason: training.desc };
    }
    case 'maxCount': {
      return chars.length <= training.ruleVal ? { ok: true } : { ok: false, reason: `${training.ruleVal}体以下で出撃してください（現在${chars.length}体）` };
    }
    case 'banRace': {
      const bad = chars.find((c) => c.race === training.ruleVal);
      return !bad ? { ok: true } : { ok: false, reason: `${bad.name}の種族は出撃不可です` };
    }
    case 'minDiffRaces': {
      const set = new Set(chars.map((c) => c.race));
      return set.size >= training.ruleVal ? { ok: true } : { ok: false, reason: `${training.ruleVal}種族以上必要（現在${set.size}種族）` };
    }
    default:
      return { ok: true };
  }
}

// Live Store Controller
class GameStore {
  constructor() {
    this.state = createInitialState();
    this.listeners = new Set();
    this.inBattle = false;
    this.saveTimer = null;
  }

  async init() {
    const res = await loadGameState();
    if (res.data) {
      this.state = this.migrateState(res.data);
    } else {
      this.state = createInitialState();
    }
    sound.setConfig(this.state.settings.seVolume, this.state.settings.seMuted);
    return res.recovered;
  }

  migrateState(loaded) {
    const base = createInitialState();
    const merged = {
      ...base,
      ...loaded,
      resources: { ...base.resources, ...(loaded.resources || {}), raidMats: { ...base.resources.raidMats, ...((loaded.resources && loaded.resources.raidMats) || {}) } },
      progress: {
        ...base.progress,
        ...(loaded.progress || {}),
        towerCleared: { ...base.progress.towerCleared, ...((loaded.progress && loaded.progress.towerCleared) || {}) },
        raidMaxLv: { ...base.progress.raidMaxLv, ...((loaded.progress && loaded.progress.raidMaxLv) || {}) }
      },
      summonPity: { ...base.summonPity, ...(loaded.summonPity || {}) },
      autoSell: { ...base.autoSell, ...(loaded.autoSell || {}) },
      settings: { ...base.settings, ...(loaded.settings || {}) }
    };
    const presets = [0.25, 0.5, 0.75, 1.0];
    if (!presets.some((p) => Math.abs((merged.settings.seVolume || 0.75) - p) < 0.02)) {
      merged.settings.seVolume = 0.75;
    }
    if (!Array.isArray(merged.arenaOpponents) || merged.arenaOpponents.length !== 3) {
      merged.arenaOpponents = generateArenaOpponents(merged);
    }
    return merged;
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  notify() {
    for (const fn of this.listeners) fn(this.state);
  }

  scheduleSave() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    this.saveTimer = setTimeout(() => {
      saveGameState(this.state).catch(() => {});
    }, 180);
  }

  async saveNow() {
    if (this.saveTimer) clearTimeout(this.saveTimer);
    await saveGameState(this.state);
  }

  async resetAll() {
    await clearGameState();
    this.state = createInitialState();
    sound.setConfig(this.state.settings.seVolume, this.state.settings.seMuted);
    await this.saveNow();
    this.notify();
  }

  addRankExp(exp) {
    let leveled = 0;
    this.state.rankExp += Math.max(0, Math.round(exp));
    while (this.state.rankExp >= getRankExpNeeded(this.state.rank)) {
      this.state.rankExp -= getRankExpNeeded(this.state.rank);
      this.state.rank += 1;
      leveled += 1;
      // Rank-up gift: small summon shards + vein essence
      this.state.resources.summonMat += 3;
      this.state.resources.veinMat += 2;
    }
    return leveled;
  }

  grantCharacter(charId) {
    const def = CHARACTER_MAP[charId];
    if (!def) return { isNew: false, shards: 0 };
    if (!this.state.ownedChars[charId]) {
      this.state.ownedChars[charId] = makeCharProgress();
      return { isNew: true, shards: 0 };
    }
    const dupShards = RARITY_META[def.rarity].shardDup;
    this.state.shards[charId] = (this.state.shards[charId] || 0) + dupShards;
    return { isNew: false, shards: dupShards };
  }

  grantPet(petId) {
    const def = PET_MAP[petId];
    if (!def) return { isNew: false, goldBonus: 0 };
    if (!this.state.ownedPets[petId]) {
      this.state.ownedPets[petId] = { obtained: true, dupCount: 0 };
      return { isNew: true, goldBonus: 0 };
    }
    this.state.ownedPets[petId].dupCount += 1;
    const goldBonus = RARITY_META[def.rarity].shardDup * 35;
    this.state.resources.gold += goldBonus;
    this.state.resources.veinMat += 2;
    return { isNew: false, goldBonus };
  }

  grantEquipment(templateId, quality, allowAutoSell = true) {
    const tmpl = EQUIP_TEMPLATE_MAP[templateId];
    if (!tmpl) return null;
    if (!this.state.progress.seenEquips.includes(templateId)) {
      this.state.progress.seenEquips.push(templateId);
    }
    const inst = {
      uid: `eq_${this.state.nextEquipUid++}`,
      templateId,
      quality
    };
    if (allowAutoSell && shouldAutoSell(this.state, inst)) {
      const gold = QUALITIES[quality].sellGold;
      this.state.resources.gold += gold;
      return { autoSold: true, gold, inst, tmpl };
    }
    if (this.state.inventory.length >= BALANCE.MAX_INVENTORY) {
      const gold = QUALITIES[quality].sellGold;
      this.state.resources.gold += gold;
      return { autoSold: true, bagFull: true, gold, inst, tmpl };
    }
    this.state.inventory.push(inst);
    return { autoSold: false, gold: 0, inst, tmpl };
  }

  // Perform Summon (kind: 'char' | 'pet', count: 1 | 10)
  performSummon(kind, count) {
    const cost = count === 10 ? BALANCE.SUMMON_COST_10 : BALANCE.SUMMON_COST_1;
    if (this.state.resources.summonMat < cost) {
      return { ok: false, reason: '召喚素材が不足しています' };
    }
    this.state.resources.summonMat -= cost;
    const pool = kind === 'char'
      ? CHARACTERS.filter((c) => c.acquire === 'summon')
      : PETS.filter((p) => p.acquire === 'summon');

    const byRar = { UR: [], SSR: [], SR: [], R: [], N: [] };
    for (const item of pool) byRar[item.rarity].push(item);

    const results = [];
    for (let i = 0; i < count; i++) {
      this.state.summonPity[kind] += 1;
      let rarity = 'N';
      if (this.state.summonPity[kind] >= BALANCE.PITY_UR_COUNT && byRar.UR.length > 0) {
        rarity = 'UR';
      } else {
        const r = Math.random();
        let acc = 0;
        for (const rar of ['UR', 'SSR', 'SR', 'R', 'N']) {
          acc += RARITY_META[rar].summonRate;
          if (r <= acc) { rarity = rar; break; }
        }
      }
      // 10-pull guarantee: 10th pull at least SR
      if (count === 10 && i === 9 && (rarity === 'N' || rarity === 'R')) {
        rarity = 'SR';
      }
      // Fallback if pool for rarity empty
      while (byRar[rarity].length === 0) {
        const idx = ['UR', 'SSR', 'SR', 'R', 'N'].indexOf(rarity);
        rarity = ['UR', 'SSR', 'SR', 'R', 'N'][Math.min(4, idx + 1)];
      }
      if (rarity === 'UR') this.state.summonPity[kind] = 0;
      const picked = byRar[rarity][Math.floor(Math.random() * byRar[rarity].length)];
      if (kind === 'char') {
        const gr = this.grantCharacter(picked.id);
        results.push({ kind: 'char', item: picked, isNew: gr.isNew, shards: gr.shards });
      } else {
        const gr = this.grantPet(picked.id);
        results.push({ kind: 'pet', item: picked, isNew: gr.isNew, goldBonus: gr.goldBonus });
      }
    }
    this.scheduleSave();
    this.notify();
    return { ok: true, results };
  }

  // Craft Raid-Exclusive Equipment
  craftRaidEquip(templateId) {
    const tmpl = EQUIP_TEMPLATE_MAP[templateId];
    if (!tmpl || tmpl.source !== 'raid') return { ok: false, reason: '対象外の設計図です' };
    const matHave = this.state.resources.raidMats[tmpl.raidId] || 0;
    if (matHave < tmpl.craftCost) return { ok: false, reason: 'レイド素材が不足しています' };
    const goldCost = 220;
    if (this.state.resources.gold < goldCost) return { ok: false, reason: '金貨が不足しています' };

    this.state.resources.raidMats[tmpl.raidId] -= tmpl.craftCost;
    this.state.resources.gold -= goldCost;
    const rng = createRng(makeRandomSeed());
    const maxLv = this.state.progress.raidMaxLv[tmpl.raidId] || 1;
    const quality = rollEquipmentQuality(rng, Math.min(0.65, 0.15 + maxLv * 0.05));
    const granted = this.grantEquipment(templateId, quality, false);
    this.scheduleSave();
    this.notify();
    return { ok: true, granted };
  }

  // Exchange Arena Medals for Exclusive Characters, Shards, Pet, or Equipment
  exchangeArena(type, targetId) {
    if (type === 'char') {
      const c = CHARACTER_MAP[targetId];
      if (!c || c.acquire !== 'arena') return { ok: false, reason: '交換対象外です' };
      const owned = Boolean(this.state.ownedChars[targetId]);
      const cost = owned ? Math.round(c.arenaCost * 0.4) : c.arenaCost;
      if (this.state.resources.arenaMedal < cost) return { ok: false, reason: '闘技場メダルが不足しています' };
      this.state.resources.arenaMedal -= cost;
      const res = this.grantCharacter(targetId);
      this.scheduleSave();
      this.notify();
      return { ok: true, res, name: c.name };
    }
    if (type === 'pet') {
      const p = PET_MAP[targetId];
      if (!p || p.acquire !== 'arena') return { ok: false, reason: '交換対象外です' };
      if (this.state.resources.arenaMedal < p.arenaCost) return { ok: false, reason: '闘技場メダルが不足しています' };
      this.state.resources.arenaMedal -= p.arenaCost;
      const res = this.grantPet(targetId);
      this.scheduleSave();
      this.notify();
      return { ok: true, res, name: p.name };
    }
    if (type === 'equip') {
      const tmpl = EQUIP_TEMPLATE_MAP[targetId];
      if (!tmpl || tmpl.source !== 'arena') return { ok: false, reason: '交換対象外です' };
      if (this.state.resources.arenaMedal < tmpl.arenaCost) return { ok: false, reason: '闘技場メダルが不足しています' };
      this.state.resources.arenaMedal -= tmpl.arenaCost;
      const rng = createRng(makeRandomSeed());
      const quality = rollEquipmentQuality(rng, 0.38);
      const granted = this.grantEquipment(targetId, quality, false);
      this.scheduleSave();
      this.notify();
      return { ok: true, granted, name: tmpl.name };
    }
    return { ok: false, reason: '不明な交換種別' };
  }

  // Bulk Sell Equipment (strictly excludes equipped items!)
  previewBulkSell(maxQuality, kindFilter = 'all', excludeSpecial = true) {
    const equipped = getEquippedUidSet(this.state);
    const targets = this.state.inventory.filter((inst) => {
      if (equipped.has(inst.uid)) return false;
      if (inst.quality > maxQuality) return false;
      const tmpl = EQUIP_TEMPLATE_MAP[inst.templateId];
      if (!tmpl) return false;
      if (kindFilter !== 'all' && tmpl.kind !== kindFilter) return false;
      if (excludeSpecial && tmpl.source !== 'drop') return false;
      return true;
    });
    const totalGold = targets.reduce((sum, inst) => sum + QUALITIES[inst.quality].sellGold, 0);
    return { count: targets.length, totalGold, uids: new Set(targets.map((x) => x.uid)) };
  }

  executeBulkSell(maxQuality, kindFilter = 'all', excludeSpecial = true) {
    const pv = this.previewBulkSell(maxQuality, kindFilter, excludeSpecial);
    if (pv.count === 0) return pv;
    this.state.inventory = this.state.inventory.filter((inst) => !pv.uids.has(inst.uid));
    this.state.resources.gold += pv.totalGold;
    this.scheduleSave();
    this.notify();
    return pv;
  }

  // Record Enemy Encounters for Codex
  markSeenEnemies(enemyIds) {
    for (const id of enemyIds) {
      if (id && !this.state.progress.seenEnemies.includes(id)) {
        this.state.progress.seenEnemies.push(id);
      }
    }
  }

  // Claim Total War score milestones automatically on score update
  claimTotalWarRewards() {
    const newlyClaimed = [];
    for (const m of TOTAL_WAR_REWARDS) {
      if (this.state.progress.totalWarBestScore >= m.score && !this.state.progress.totalWarClaimed.includes(m.id)) {
        this.state.progress.totalWarClaimed.push(m.id);
        const r = m.reward;
        if (r.summonMat) this.state.resources.summonMat += r.summonMat;
        if (r.gold) this.state.resources.gold += r.gold;
        if (r.gateStone) this.state.resources.gateStone += r.gateStone;
        if (r.veinMat) this.state.resources.veinMat += r.veinMat;
        if (r.charId) this.grantCharacter(r.charId);
        if (r.petId) this.grantPet(r.petId);
        newlyClaimed.push(m);
      }
    }
    return newlyClaimed;
  }
}

export const store = new GameStore();
export { ENGRAVING_MAP, CREST_MAP, TATTOO_MAP, GENERIC_MAP, ALL_VEIN_NODES };
