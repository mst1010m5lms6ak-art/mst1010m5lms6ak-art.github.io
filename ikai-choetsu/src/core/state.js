// ゲーム状態管理・戦力計算・シナジー判定・改ざん検知セーブ/ロード
import {
  RARITY_MAP, QUALITY_MAP, AUTO_SELL_MAP, BATTLE_CONFIG, MAX_DOOR_STAGE, clamp
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { PET_MAP } from '../data/pets.js';
import { EQUIP_TEMPLATE_MAP, EQUIP_SETS } from '../data/equipment.js';
import {
  GENERIC_ABILITY_MAP, FORMATION_MAP, SYNERGIES,
  ENGRAVING_MAP, CREST_MAP, SACRED_VEIN_MAP, TATTOO_MAP, DOORS,
  MAX_ENGRAVING_LV, MAX_CREST_LV
} from '../data/growth.js';
import {
  signSavePayload, verifySavePayload, safeClonePlain,
  encodeExportCode, decodeExportCode
} from '../security/integrity.js';

const SAVE_KEY = 'ikai_save_primary_v1';
const SAVE_BAK_KEY = 'ikai_save_backup_v1';

export function createDefaultCharState(charId) {
  return {
    id: charId,
    lv: 1,
    door: 0,
    engravingId: 'eng_fury',
    engravingLv: 1,
    crests: [
      { id: 'cr_atk', lv: 1 },
      { id: 'cr_def', lv: 1 }
    ],
    veins: [],
    tattooId: 'tat_none',
    genericAbilities: ['ga_power', null],
    keepsakeUnlocked: false,
    keepsakeLv: 1,
    equip: { weapon: null, armor: null, accessory: null },
    battles: 0
  };
}

export function createInitialState() {
  const starters = ['kagura', 'setsuna', 'galdo', 'lilith', 'sylph'];
  const roster = {};
  for (const id of starters) {
    const c = createDefaultCharState(id);
    if (id === 'galdo') { c.engravingId = 'eng_bastion'; c.genericAbilities[0] = 'ga_iron'; }
    if (id === 'setsuna') { c.engravingId = 'eng_grace'; c.genericAbilities[0] = 'ga_mender'; }
    if (id === 'sylph') { c.engravingId = 'eng_tempest'; c.genericAbilities[0] = 'ga_swift'; }
    if (id === 'lilith') { c.engravingId = 'eng_hex'; c.genericAbilities[0] = 'ga_focus'; }
    roster[id] = c;
  }

  // 初期装備を3点用意してすぐ装備とセットの楽しさを体験可能に
  const initialEquip = [
    { uid: 'eq_init_1', templateId: 'eq_crimson_blade', quality: 'fine', lv: 1, locked: false },
    { uid: 'eq_init_2', templateId: 'eq_aegis_plate', quality: 'fine', lv: 1, locked: false },
    { uid: 'eq_init_3', templateId: 'eq_saint_staff', quality: 'common', lv: 1, locked: false }
  ];
  roster.kagura.equip.weapon = 'eq_init_1';
  roster.galdo.equip.armor = 'eq_init_2';
  roster.setsuna.equip.weapon = 'eq_init_3';

  const starterParty = ['galdo', 'kagura', 'lilith', 'setsuna', 'sylph', null];

  return {
    version: 1,
    createdAt: Date.now(),
    currencies: {
      gold: 1800,
      gems: 1650, // 初回から10連召喚を1回試せる設計
      arenaMedal: 0,
      assaultToken: 0,
      engraveMat: 24,
      crestMat: 16,
      veinMat: 14,
      tattooMat: 10,
      doorKey: 3,
      keepsakeMat: 10,
      forgeDust: 80
    },
    roster,
    shards: {},
    ownedPets: ['p_ember_fox'],
    equipment: initialEquip,
    nextEquipSeq: 4,
    party: {
      slots: [...starterParty],
      formationId: 'square',
      petId: 'p_ember_fox'
    },
    presets: [
      { name: '主力編成', slots: [...starterParty], formationId: 'square', petId: 'p_ember_fox' },
      { name: '速攻編成', slots: [...starterParty], formationId: 'wedge', petId: 'p_ember_fox' },
      { name: '耐久編成', slots: [...starterParty], formationId: 'lunar', petId: 'p_ember_fox' },
      { name: '総力第2', slots: [null, null, null, null, null, null], formationId: 'crane', petId: 'p_ember_fox' },
      { name: '総力第3', slots: [null, null, null, null, null, null], formationId: 'star', petId: 'p_ember_fox' }
    ],
    assaultSquads: [
      [...starterParty],
      [...starterParty],
      [...starterParty]
    ],
    progress: {
      normalCleared: 0,
      normalFirstCleared: {},
      tower: { tower_1: 0, tower_2: 0, tower_3: 0 },
      towerClaimed: {},
      arenaRank: BATTLE_CONFIG.ARENA_START_RANK,
      arenaBestRank: BATTLE_CONFIG.ARENA_START_RANK,
      arenaClaimed: {},
      raidClears: {},
      assaultClears: {},
      discoveredEnemies: {},
      discoveredEquip: { eq_crimson_blade: true, eq_aegis_plate: true, eq_saint_staff: true },
      totalBattles: 0,
      totalWins: 0,
      dummyRuns: 0,
      summonCount: 0,
      summonPity: 0,
      lastDummyDps: 0,
      bestDummyDps: 0
    },
    tutorialDone: false,
    settings: {
      seEnabled: true,
      seVolume: 0.65,
      autoRepeatNormal: false,
      autoAdvanceTower: false,
      autoRepeatTraining: false,
      autoSellMode: 'off',
      reduceParticles: false,
      safeAreaPreview: false
    }
  };
}

// セーブデータのスキーマ検証と安全クランプ（改ざん/破損耐性）
export function sanitizeLoadedState(raw) {
  const base = createInitialState();
  if (!raw || typeof raw !== 'object') return base;
  const src = safeClonePlain(raw);

  // 通貨の非負整数化と上限クランプ
  for (const key of Object.keys(base.currencies)) {
    const v = Number(src.currencies?.[key]);
    if (Number.isFinite(v)) base.currencies[key] = clamp(Math.floor(v), 0, 999999999);
  }

  // キャラデータ復元＆厳格クランプ
  if (src.roster && typeof src.roster === 'object') {
    const cleanRoster = {};
    for (const [cid, c] of Object.entries(src.roster)) {
      if (!CHARACTER_MAP[cid] || !c || typeof c !== 'object') continue;
      const def = createDefaultCharState(cid);
      const door = clamp(Math.floor(Number(c.door) || 0), 0, MAX_DOOR_STAGE);
      const maxLv = getCharMaxLv(cid, door);
      def.lv = clamp(Math.floor(Number(c.lv) || 1), 1, maxLv);
      def.door = door;
      def.engravingId = ENGRAVING_MAP[c.engravingId] ? c.engravingId : 'eng_fury';
      def.engravingLv = clamp(Math.floor(Number(c.engravingLv) || 1), 1, MAX_ENGRAVING_LV);
      def.crests = [0, 1].map((idx) => {
        const cr = c.crests?.[idx];
        return {
          id: CREST_MAP[cr?.id] ? cr.id : (idx === 0 ? 'cr_atk' : 'cr_def'),
          lv: clamp(Math.floor(Number(cr?.lv) || 1), 1, MAX_CREST_LV)
        };
      });
      def.veins = Array.isArray(c.veins) ? [...new Set(c.veins.filter((v) => SACRED_VEIN_MAP[v]))] : [];
      def.tattooId = TATTOO_MAP[c.tattooId] ? c.tattooId : 'tat_none';
      def.genericAbilities = [0, 1].map((idx) => {
        const ga = c.genericAbilities?.[idx];
        return GENERIC_ABILITY_MAP[ga] ? ga : (idx === 0 ? 'ga_power' : null);
      });
      def.keepsakeUnlocked = Boolean(c.keepsakeUnlocked) && door >= 2;
      def.keepsakeLv = clamp(Math.floor(Number(c.keepsakeLv) || 1), 1, 10);
      def.equip = {
        weapon: typeof c.equip?.weapon === 'string' ? c.equip.weapon : null,
        armor: typeof c.equip?.armor === 'string' ? c.equip.armor : null,
        accessory: typeof c.equip?.accessory === 'string' ? c.equip.accessory : null
      };
      def.battles = clamp(Math.floor(Number(c.battles) || 0), 0, 999999);
      cleanRoster[cid] = def;
    }
    if (Object.keys(cleanRoster).length > 0) base.roster = cleanRoster;
  }

  // 欠片
  if (src.shards && typeof src.shards === 'object') {
    for (const [cid, qty] of Object.entries(src.shards)) {
      if (CHARACTER_MAP[cid]) base.shards[cid] = clamp(Math.floor(Number(qty) || 0), 0, 99999);
    }
  }

  // ペット
  if (Array.isArray(src.ownedPets)) {
    const valid = [...new Set(src.ownedPets.filter((pid) => PET_MAP[pid]))];
    if (valid.length > 0) base.ownedPets = valid;
  }

  // 装備インベントリ
  if (Array.isArray(src.equipment)) {
    const validEq = [];
    const seen = new Set();
    for (const eq of src.equipment) {
      if (!eq || typeof eq !== 'object') continue;
      if (typeof eq.uid !== 'string' || seen.has(eq.uid)) continue;
      if (!EQUIP_TEMPLATE_MAP[eq.templateId] || !QUALITY_MAP[eq.quality]) continue;
      seen.add(eq.uid);
      validEq.push({
        uid: eq.uid.slice(0, 32),
        templateId: eq.templateId,
        quality: eq.quality,
        lv: clamp(Math.floor(Number(eq.lv) || 1), 1, 15),
        locked: Boolean(eq.locked)
      });
      if (validEq.length >= 240) break;
    }
    base.equipment = validEq;
    // 存在しない装備参照を掃除
    for (const c of Object.values(base.roster)) {
      for (const sl of ['weapon', 'armor', 'accessory']) {
        if (c.equip[sl] && !seen.has(c.equip[sl])) c.equip[sl] = null;
      }
    }
  }
  base.nextEquipSeq = Math.max(base.equipment.length + 1, Math.floor(Number(src.nextEquipSeq) || 10));

  // パーティ検証
  const cleanSlots = (arr) => {
    const used = new Set();
    return Array.from({ length: BATTLE_CONFIG.PARTY_SIZE }, (_, i) => {
      const id = arr?.[i];
      if (id && base.roster[id] && !used.has(id)) {
        used.add(id);
        return id;
      }
      return null;
    });
  };
  if (src.party) {
    const slots = cleanSlots(src.party.slots);
    if (slots.some(Boolean)) base.party.slots = slots;
    if (FORMATION_MAP[src.party.formationId]) base.party.formationId = src.party.formationId;
    if (base.ownedPets.includes(src.party.petId)) base.party.petId = src.party.petId;
  }

  if (Array.isArray(src.presets) && src.presets.length === 5) {
    base.presets = src.presets.map((p, idx) => ({
      name: typeof p?.name === 'string' && p.name.trim() ? p.name.trim().slice(0, 8) : base.presets[idx].name,
      slots: cleanSlots(p?.slots),
      formationId: FORMATION_MAP[p?.formationId] ? p.formationId : 'square',
      petId: base.ownedPets.includes(p?.petId) ? p.petId : base.ownedPets[0]
    }));
  }

  if (Array.isArray(src.assaultSquads) && src.assaultSquads.length === 3) {
    base.assaultSquads = src.assaultSquads.map((sq) => cleanSlots(sq));
  }

  // 進行状況
  if (src.progress && typeof src.progress === 'object') {
    const pr = src.progress;
    base.progress.normalCleared = clamp(Math.floor(Number(pr.normalCleared) || 0), 0, 60);
    base.progress.normalFirstCleared = (pr.normalFirstCleared && typeof pr.normalFirstCleared === 'object') ? pr.normalFirstCleared : {};
    for (const tid of ['tower_1', 'tower_2', 'tower_3']) {
      base.progress.tower[tid] = clamp(Math.floor(Number(pr.tower?.[tid]) || 0), 0, 100);
    }
    base.progress.towerClaimed = (pr.towerClaimed && typeof pr.towerClaimed === 'object') ? pr.towerClaimed : {};
    base.progress.arenaRank = clamp(Math.floor(Number(pr.arenaRank) || BATTLE_CONFIG.ARENA_START_RANK), 1, BATTLE_CONFIG.ARENA_START_RANK);
    base.progress.arenaBestRank = clamp(Math.floor(Number(pr.arenaBestRank) || base.progress.arenaRank), 1, base.progress.arenaRank);
    base.progress.arenaClaimed = (pr.arenaClaimed && typeof pr.arenaClaimed === 'object') ? pr.arenaClaimed : {};
    base.progress.raidClears = (pr.raidClears && typeof pr.raidClears === 'object') ? pr.raidClears : {};
    base.progress.assaultClears = (pr.assaultClears && typeof pr.assaultClears === 'object') ? pr.assaultClears : {};
    base.progress.discoveredEnemies = (pr.discoveredEnemies && typeof pr.discoveredEnemies === 'object') ? pr.discoveredEnemies : {};
    const discEq = (pr.discoveredEquip && typeof pr.discoveredEquip === 'object') ? { ...pr.discoveredEquip } : {};
    for (const eq of base.equipment) discEq[eq.templateId] = true;
    base.progress.discoveredEquip = discEq;
    base.progress.totalBattles = clamp(Math.floor(Number(pr.totalBattles) || 0), 0, 9999999);
    base.progress.totalWins = clamp(Math.floor(Number(pr.totalWins) || 0), 0, 9999999);
    base.progress.dummyRuns = clamp(Math.floor(Number(pr.dummyRuns) || 0), 0, 9999999);
    base.progress.summonCount = clamp(Math.floor(Number(pr.summonCount) || 0), 0, 999999);
    base.progress.summonPity = clamp(Math.floor(Number(pr.summonPity) || 0), 0, BATTLE_CONFIG.SUMMON_PITY_UR);
    base.progress.lastDummyDps = Math.max(0, Math.floor(Number(pr.lastDummyDps) || 0));
    base.progress.bestDummyDps = Math.max(0, Math.floor(Number(pr.bestDummyDps) || 0));
  }

  base.tutorialDone = Boolean(src.tutorialDone);
  if (src.settings && typeof src.settings === 'object') {
    base.settings.seEnabled = src.settings.seEnabled !== false;
    base.settings.seVolume = clamp(Number(src.settings.seVolume ?? 0.65), 0, 1);
    base.settings.autoRepeatNormal = Boolean(src.settings.autoRepeatNormal);
    base.settings.autoAdvanceTower = Boolean(src.settings.autoAdvanceTower);
    base.settings.autoRepeatTraining = Boolean(src.settings.autoRepeatTraining);
    base.settings.autoSellMode = AUTO_SELL_MAP[src.settings.autoSellMode] ? src.settings.autoSellMode : 'off';
    base.settings.reduceParticles = Boolean(src.settings.reduceParticles);
    base.settings.safeAreaPreview = Boolean(src.settings.safeAreaPreview);
  }

  return base;
}

export function loadState() {
  let integrityNotice = null;
  try {
    const primary = localStorage.getItem(SAVE_KEY);
    if (primary) {
      const res = verifySavePayload(primary);
      if (res.ok) return { state: sanitizeLoadedState(res.data), integrityNotice: null };
      // 主セーブが改ざんまたは破損していた場合、バックアップから安全復元
      const bak = localStorage.getItem(SAVE_BAK_KEY);
      if (bak) {
        const bres = verifySavePayload(bak);
        if (bres.ok) {
          integrityNotice = '記録の不整合を検知したため、控え記録から復元しました。';
          return { state: sanitizeLoadedState(bres.data), integrityNotice };
        }
      }
      integrityNotice = 'セーブ整合性異常を検知したため初期状態で保護起動しました。';
      return { state: createInitialState(), integrityNotice };
    }
  } catch {
    // Private mode / storage blocked fallback
  }
  return { state: createInitialState(), integrityNotice };
}

export function saveState(state) {
  try {
    const prev = localStorage.getItem(SAVE_KEY);
    const signed = signSavePayload(state);
    if (prev) localStorage.setItem(SAVE_BAK_KEY, prev);
    localStorage.setItem(SAVE_KEY, signed);
    return true;
  } catch {
    return false;
  }
}

export function exportSignedState(state) {
  return encodeExportCode(state);
}

export function importSignedState(code) {
  const res = decodeExportCode(code);
  if (!res.ok) return { ok: false, reason: res.reason };
  const clean = sanitizeLoadedState(res.data);
  saveState(clean);
  return { ok: true, state: clean };
}

export function resetAllSaveData() {
  const fresh = createInitialState();
  try {
    localStorage.removeItem(SAVE_KEY);
    localStorage.removeItem(SAVE_BAK_KEY);
  } catch { /* noop */ }
  saveState(fresh);
  return fresh;
}

// ===== キャラ上限Lv・装備実数値・シナジー・戦闘ステータス算出 =====
export function getCharMaxLv(charId, doorStage) {
  const def = CHARACTER_MAP[charId];
  const base = RARITY_MAP[def?.rarity]?.maxLvBase || 40;
  return base + doorStage * 10;
}

export function computeEquipStats(eqItem) {
  const tpl = EQUIP_TEMPLATE_MAP[eqItem.templateId];
  const qual = QUALITY_MAP[eqItem.quality] || QUALITY_MAP.common;
  if (!tpl) return { hp: 0, atk: 0, def: 0, spd: 0, crit: 0 };
  const lvMul = 1 + (eqItem.lv - 1) * 0.11;
  const totalMul = qual.mul * lvMul;
  return {
    hp: Math.round((tpl.base.hp || 0) * totalMul),
    atk: Math.round((tpl.base.atk || 0) * totalMul),
    def: Math.round((tpl.base.def || 0) * totalMul),
    spd: Math.round((tpl.base.spd || 0) * totalMul),
    crit: Math.round((tpl.base.crit || 0) * (1 + (qual.mul - 1) * 0.55) * (1 + (eqItem.lv - 1) * 0.04))
  };
}

export function getEquippedByMap(state) {
  const map = {};
  for (const [cid, cs] of Object.entries(state.roster)) {
    for (const sl of ['weapon', 'armor', 'accessory']) {
      if (cs.equip[sl]) map[cs.equip[sl]] = cid;
    }
  }
  return map;
}

export function evaluateSynergies(slotIds) {
  const members = slotIds.filter(Boolean).map((id) => CHARACTER_MAP[id]).filter(Boolean);
  const elCounts = {};
  const raceCounts = {};
  const roleSet = new Set();
  for (const m of members) {
    elCounts[m.element] = (elCounts[m.element] || 0) + 1;
    raceCounts[m.race] = (raceCounts[m.race] || 0) + 1;
    roleSet.add(m.role);
  }
  const active = [];
  const near = [];
  for (const syn of SYNERGIES) {
    let cur = 0;
    const req = syn.cond.count;
    if (syn.cond.type === 'element') cur = elCounts[syn.cond.key] || 0;
    else if (syn.cond.type === 'race') cur = raceCounts[syn.cond.key] || 0;
    else if (syn.cond.type === 'distinctElements') cur = Object.keys(elCounts).length;
    else if (syn.cond.type === 'distinctRoles') cur = roleSet.size;
    if (cur >= req) active.push(syn);
    else if (cur === req - 1 && members.length > 0) near.push({ syn, cur, req });
  }
  return { active, near };
}

function mergeMod(acc, mod) {
  if (!mod) return;
  for (const [k, v] of Object.entries(mod)) {
    if (typeof v === 'number') acc[k] = (acc[k] || 0) + v;
    else if (typeof v === 'boolean' && v) acc[k] = true;
  }
}

export function computeCharacterStats(state, charId, context = null) {
  const def = CHARACTER_MAP[charId];
  const cs = state.roster[charId] || createDefaultCharState(charId);
  const rar = RARITY_MAP[def.rarity];

  const lvScale = 1 + (cs.lv - 1) * 0.068;
  const flat = {
    hp: def.stats.hp * rar.statMul * lvScale,
    atk: def.stats.atk * rar.statMul * lvScale,
    def: def.stats.def * rar.statMul * lvScale,
    spd: def.stats.spd + (cs.lv - 1) * 0.45,
    crit: def.stats.crit
  };

  const mod = {
    hpPct: 0, atkPct: 0, defPct: 0, spdPct: 0,
    critFlat: 0, critDmg: 0.50,
    dmgReduce: 0, dmgTakenMul: 1.0, allDmg: 0,
    fireDmg: 0, waterDmg: 0, windDmg: 0, lightDmg: 0, darkDmg: 0,
    bossDmg: 0, penBonus: 0, accBonus: 0, resBonus: 0,
    healBonus: 0, breakBonus: 0, startAtb: 0, startShieldPct: 0,
    lifeSteal: 0, skillMulAdd: 0, selfHealPct: 0
  };

  // 1. 扉（第1〜第5の扉）
  for (let i = 0; i < cs.door; i++) {
    const d = DOORS[i];
    if (!d) continue;
    mod.hpPct += d.allStatPct;
    mod.atkPct += d.allStatPct;
    mod.defPct += d.allStatPct;
    mod.spdPct += d.allStatPct * 0.35;
    if (d.skillMulAdd) mod.skillMulAdd += d.skillMulAdd;
    if (d.startAtb) mod.startAtb += d.startAtb;
  }

  // 2. 固有アビリティ
  mergeMod(mod, def.uniqueAbility);

  // 3. 汎用アビリティ（扉3で2枠目開放）
  const gaSlots = cs.door >= 3 ? 2 : 1;
  for (let i = 0; i < gaSlots; i++) {
    const ga = GENERIC_ABILITY_MAP[cs.genericAbilities?.[i]];
    if (ga) mergeMod(mod, ga.mod);
  }

  // 4. 刻印
  const eng = ENGRAVING_MAP[cs.engravingId];
  if (eng) {
    for (const [k, v] of Object.entries(eng.perLv)) mod[k] = (mod[k] || 0) + v * cs.engravingLv;
  }

  // 5. 紋章 (2枠)
  for (const cr of cs.crests || []) {
    const cdef = CREST_MAP[cr.id];
    if (!cdef) continue;
    for (const [k, v] of Object.entries(cdef.perLv)) mod[k] = (mod[k] || 0) + v * cr.lv;
  }

  // 6. 聖脈
  for (const vid of cs.veins || []) {
    const vdef = SACRED_VEIN_MAP[vid];
    if (vdef) mergeMod(mod, vdef.mod);
  }

  // 7. 刺青
  const tat = TATTOO_MAP[cs.tattooId];
  if (tat && tat.effect) {
    if (tat.effect.dmgTakenMul) mod.dmgTakenMul *= tat.effect.dmgTakenMul;
    for (const [k, v] of Object.entries(tat.effect)) {
      if (k === 'dmgTakenMul') continue;
      if (typeof v === 'number') mod[k] = (mod[k] || 0) + v;
      else if (typeof v === 'boolean') mod[k] = v;
    }
  }

  // 8. 愛用品（扉2で解放）
  if (cs.keepsakeUnlocked && def.keepsake) {
    const ksBonus = def.keepsake.bonus * (1 + (cs.keepsakeLv - 1) * 0.14);
    const statKey = `${def.keepsake.stat}Pct`;
    mod[statKey] = (mod[statKey] || 0) + ksBonus;
    mod.keepsakeActive = true;
  }

  // 9. 装備（品質・強化値・セット効果）
  const setCounts = {};
  const activeSets = [];
  for (const sl of ['weapon', 'armor', 'accessory']) {
    const uid = cs.equip?.[sl];
    if (!uid) continue;
    const item = state.equipment.find((e) => e.uid === uid);
    if (!item) continue;
    const st = computeEquipStats(item);
    flat.hp += st.hp;
    flat.atk += st.atk;
    flat.def += st.def;
    flat.spd += st.spd;
    flat.crit += st.crit;
    const tpl = EQUIP_TEMPLATE_MAP[item.templateId];
    if (tpl?.setId) setCounts[tpl.setId] = (setCounts[tpl.setId] || 0) + 1;
  }
  for (const [sid, cnt] of Object.entries(setCounts)) {
    const sdef = EQUIP_SETS[sid];
    if (!sdef) continue;
    if (cnt >= 2) { mergeMod(mod, sdef.bonus2); activeSets.push({ name: sdef.name, count: cnt }); }
    if (cnt >= 3) mergeMod(mod, sdef.bonus3);
  }

  // 10. パーティ文脈（陣形・シナジー・ペット・味方パッシブオーラ）
  if (context) {
    const form = FORMATION_MAP[context.formationId];
    if (form) {
      mergeMod(mod, form.team);
      mergeMod(mod, context.slotIndex < 3 ? form.front : form.back);
    }
    for (const syn of context.synergies || []) mergeMod(mod, syn.mod);
    const pet = PET_MAP[context.petId];
    if (pet?.aura) mergeMod(mod, pet.aura);
    if (context.partyMods) mergeMod(mod, context.partyMods);
  }

  const finalHp = Math.max(100, Math.round(flat.hp * (1 + mod.hpPct)));
  const finalAtk = Math.max(20, Math.round(flat.atk * (1 + mod.atkPct)));
  const finalDef = Math.max(15, Math.round(flat.def * (1 + mod.defPct)));
  const finalSpd = clamp(Math.round(flat.spd * (1 + mod.spdPct)), 60, BATTLE_CONFIG.ATB_SPD_CAP);
  const finalCrit = clamp(Math.round(flat.crit + mod.critFlat), 5, 100);
  const power = Math.round(finalHp * 0.28 + finalAtk * 3.1 + finalDef * 2.2 + finalSpd * 3.6 + finalCrit * 12 + cs.door * 240);

  return {
    hp: finalHp,
    atk: finalAtk,
    def: finalDef,
    spd: finalSpd,
    crit: finalCrit,
    power,
    mod,
    activeSets
  };
}

export function computePartySummary(state, customSlots = null, formationId = null, petId = null) {
  const slots = customSlots || state.party.slots;
  const fId = formationId || state.party.formationId;
  const pId = petId || state.party.petId;
  const { active: synergies, near } = evaluateSynergies(slots);

  // 味方全体の固有アビリティオーラを集計
  const partyMods = { atkPct: 0, defPct: 0, hpPct: 0, spdPct: 0, critFlat: 0, dmgReduce: 0 };
  const beastCount = slots.filter((id) => id && CHARACTER_MAP[id]?.race === 'beast').length;
  for (const cid of slots) {
    if (!cid) continue;
    const ua = CHARACTER_MAP[cid]?.uniqueAbility;
    if (!ua) continue;
    if (ua.partyAtk) partyMods.atkPct += ua.partyAtk;
    if (ua.partySpd) partyMods.spdPct += ua.partySpd;
    if (ua.partyHp) partyMods.hpPct += ua.partyHp;
    if (ua.partyCrit) partyMods.critFlat += ua.partyCrit;
    if (ua.partyDmgReduce) partyMods.dmgReduce += ua.partyDmgReduce;
    if (ua.beastBond) partyMods.hpPct += ua.beastBond * beastCount;
  }

  let totalPower = 0;
  const memberStats = {};
  slots.forEach((cid, idx) => {
    if (!cid) return;
    const st = computeCharacterStats(state, cid, {
      formationId: fId,
      petId: pId,
      slotIndex: idx,
      synergies,
      partyMods
    });
    memberStats[cid] = st;
    totalPower += st.power;
  });

  return { totalPower, synergies, near, memberStats, partyMods };
}
