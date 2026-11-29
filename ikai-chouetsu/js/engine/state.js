'use strict';

import { UNIT_DEFS, UNIT_MAP, STANCES, AI_MODES } from '../data/units.js';
import { ASPECTS, evaluateSynergies } from '../data/aspects.js';
import { REALM_DEFS, getRealmInfo, getTodayMutator } from '../data/enemies.js';
import {
  generateRelic,
  getRelicMainValue,
  getRelicUpgradeCost,
  getRelicDustValue,
  getRelicSet
} from '../data/relics.js';
import { CIRCUIT_DEFS, CIRCUIT_MAP } from '../data/circuits.js';
import { STAR_MAP_NODES, ACHIEVEMENTS } from '../data/guide-meta.js';
import {
  saveSecureData,
  loadSecureData,
  clearSecureData,
  exportTransferCode,
  importTransferCode,
  computeSafeOfflineSeconds,
  clampNum
} from '../security.js';

// =========================================================================
// ゲーム永続状態・ステータス合算・ビルドプリセット・昇華・放置報酬管理
// =========================================================================

export function createInitialState() {
  const units = {};
  for (const def of UNIT_DEFS) {
    units[def.id] = {
      unlocked: Boolean(def.starter),
      lv: 1,
      stars: 1,
      aiMode: def.archetype === 'healer' || def.archetype === 'haste_support' ? 'support' : 'focus_low',
      circuits: [null, null, null]
    };
  }

  // 最初から豪華に遊べるよう初期遺物8個と初期刻印チップ10個を所持
  const initialRelics = [
    generateRelic(1, 2),
    generateRelic(1, 2),
    generateRelic(1, 3),
    generateRelic(1, 1),
    generateRelic(1, 2),
    generateRelic(1, 1),
    generateRelic(1, 3),
    generateRelic(1, 2)
  ];
  // 初期パーティ4名に1つずつ自動装着しておき即戦力化
  const starterParty = ['kagura', 'zeros', 'noel', 'val'];
  for (let i = 0; i < 4; i++) {
    initialRelics[i].equippedBy = starterParty[i];
  }

  const circuitBag = {};
  const starterCircuits = [
    'c_first_strike', 'c_double_pulse', 'c_counter_seal', 'c_spirit_ward',
    'c_curse_spread', 'c_vamp_fang', 'c_full_charge', 'c_chrono_flow',
    'c_crit_lens', 'c_regen_charm'
  ];
  for (const cid of starterCircuits) {
    circuitBag[cid] = 2;
  }
  units.kagura.circuits[0] = 'c_counter_seal';
  units.zeros.circuits[0] = 'c_double_pulse';
  units.noel.circuits[0] = 'c_first_strike';
  units.val.circuits[0] = 'c_curse_spread';

  const starMap = {};
  for (const node of STAR_MAP_NODES) starMap[node.id] = 0;

  return {
    version: 1,
    createdAt: Date.now(),
    lastSavedAt: Date.now(),
    resources: {
      crystal: 240,
      dust: 140,
      core: 2
    },
    realmLayer: 1,
    wave: 1,
    maxLayer: 1,
    ascensions: 0,
    speed: 1,
    stance: 'balanced',
    autoAdvance: true,
    autoOverdrive: true,
    party: starterParty, // [前衛1, 前衛2, 後衛1, 後衛2]
    units,
    relics: initialRelics,
    circuitBag,
    starMap,
    achievementsClaimed: [],
    discoveredEnemies: [],
    enemyKills: {},
    presets: [null, null, null],
    stats: {
      kills: 0,
      bossKills: 0,
      ults: 0,
      relicsFound: initialRelics.length,
      bestRelicTier: Math.max(...initialRelics.map((r) => r.tier)),
      upgrades: 0,
      circuitsEquipped: 4,
      prismTriggered: 1,
      totalDamage: 0
    }
  };
}

export class GameStore {
  constructor() {
    this.state = createInitialState();
    this.hasExistingSave = false;
    this.tamperNotice = false;
    this.pendingOffline = null;
    this.listeners = new Set();
    this._saveTimer = null;
    this.loadFromDisk();
  }

  subscribe(fn) {
    this.listeners.add(fn);
    return () => this.listeners.delete(fn);
  }

  emit(reason = 'update') {
    for (const fn of this.listeners) fn(reason, this.state);
  }

  loadFromDisk() {
    const res = loadSecureData();
    if (!res.ok) {
      if (res.reason === 'tampered') {
        this.tamperNotice = true;
      }
      this.hasExistingSave = false;
      this.state = createInitialState();
      return;
    }
    this.state = this._hydrateAndValidate(res.data);
    this.hasExistingSave = true;

    // オフライン放置報酬の計算（時刻改ざん検知付き）
    const off = computeSafeOfflineSeconds(this.state.lastSavedAt, Date.now());
    if (off.anomaly) {
      this.pendingOffline = { anomaly: true, seconds: 0, crystal: 0, dust: 0, relics: 0 };
    } else if (off.seconds >= 30) {
      this.pendingOffline = this._calculateOfflineReward(off.seconds);
    }
  }

  _hydrateAndValidate(raw) {
    const base = createInitialState();
    const s = base;
    s.createdAt = clampNum(raw.createdAt, 1, 9e15, base.createdAt);
    s.lastSavedAt = clampNum(raw.lastSavedAt, 1, 9e15, Date.now());
    if (raw.resources) {
      s.resources.crystal = clampNum(raw.resources.crystal, 0, 1e14, base.resources.crystal);
      s.resources.dust = clampNum(raw.resources.dust, 0, 1e14, base.resources.dust);
      s.resources.core = clampNum(raw.resources.core, 0, 1e9, base.resources.core);
    }
    s.realmLayer = Math.floor(clampNum(raw.realmLayer, 1, 999, 1));
    s.wave = Math.floor(clampNum(raw.wave, 1, 5, 1));
    s.maxLayer = Math.max(s.realmLayer, Math.floor(clampNum(raw.maxLayer, 1, 999, 1)));
    s.ascensions = Math.floor(clampNum(raw.ascensions, 0, 9999, 0));
    s.speed = [1, 2, 4].includes(raw.speed) ? raw.speed : 1;
    s.stance = STANCES.some((st) => st.id === raw.stance) ? raw.stance : 'balanced';
    s.autoAdvance = raw.autoAdvance !== false;
    s.autoOverdrive = raw.autoOverdrive !== false;

    if (raw.units && typeof raw.units === 'object') {
      for (const def of UNIT_DEFS) {
        const u = raw.units[def.id];
        if (!u) continue;
        s.units[def.id] = {
          unlocked: Boolean(def.starter || u.unlocked),
          lv: Math.floor(clampNum(u.lv, 1, 999, 1)),
          stars: Math.floor(clampNum(u.stars, 1, 10, 1)),
          aiMode: AI_MODES.some((m) => m.id === u.aiMode) ? u.aiMode : 'focus_low',
          circuits: Array.isArray(u.circuits)
            ? [0, 1, 2].map((i) => (CIRCUIT_MAP[u.circuits[i]] ? u.circuits[i] : null))
            : [null, null, null]
        };
      }
    }

    if (Array.isArray(raw.party) && raw.party.length === 4) {
      const seen = new Set();
      s.party = raw.party.map((uid) => {
        if (uid && UNIT_MAP[uid] && s.units[uid]?.unlocked && !seen.has(uid)) {
          seen.add(uid);
          return uid;
        }
        return null;
      });
      if (s.party.every((x) => !x)) s.party = ['kagura', 'zeros', 'noel', 'val'];
    }

    if (Array.isArray(raw.relics)) {
      s.relics = raw.relics
        .slice(0, 180)
        .filter((r) => r && typeof r.id === 'string' && typeof r.name === 'string')
        .map((r) => ({
          id: String(r.id).slice(0, 40),
          name: String(r.name).slice(0, 16),
          slot: ['weapon', 'charm', 'core'].includes(r.slot) ? r.slot : 'weapon',
          tier: Math.floor(clampNum(r.tier, 1, 5, 1)),
          setId: String(r.setId || 'set_cyber'),
          lv: Math.floor(clampNum(r.lv, 1, 20, 1)),
          mainStat: ['atk', 'hp', 'def'].includes(r.mainStat) ? r.mainStat : 'atk',
          mainVal: clampNum(r.mainVal, 1, 1e9, 10),
          subs: Array.isArray(r.subs)
            ? r.subs.slice(0, 4).map((sub) => ({
                key: String(sub.key || 'atkPct'),
                label: String(sub.label || '攻撃%').slice(0, 10),
                val: clampNum(sub.val, 1, 500, 3)
              }))
            : [],
          locked: Boolean(r.locked),
          equippedBy: r.equippedBy && UNIT_MAP[r.equippedBy] ? r.equippedBy : null
        }));
    }

    if (raw.circuitBag && typeof raw.circuitBag === 'object') {
      s.circuitBag = {};
      for (const c of CIRCUIT_DEFS) {
        const cnt = Math.floor(clampNum(raw.circuitBag[c.id], 0, 99, 0));
        if (cnt > 0) s.circuitBag[c.id] = cnt;
      }
    }

    if (raw.starMap && typeof raw.starMap === 'object') {
      for (const node of STAR_MAP_NODES) {
        s.starMap[node.id] = Math.floor(clampNum(raw.starMap[node.id], 0, node.maxLv, 0));
      }
    }

    if (Array.isArray(raw.achievementsClaimed)) {
      s.achievementsClaimed = raw.achievementsClaimed.filter((id) => ACHIEVEMENTS.some((a) => a.id === id));
    }
    if (Array.isArray(raw.discoveredEnemies)) {
      s.discoveredEnemies = Array.from(new Set(raw.discoveredEnemies.map(String))).slice(0, 60);
    }
    if (raw.enemyKills && typeof raw.enemyKills === 'object') {
      s.enemyKills = {};
      for (const [k, v] of Object.entries(raw.enemyKills)) {
        const cnt = Math.floor(clampNum(v, 0, 1e9, 0));
        if (cnt > 0) s.enemyKills[String(k).slice(0, 32)] = cnt;
      }
    }
    if (Array.isArray(raw.presets) && raw.presets.length === 3) {
      s.presets = raw.presets.map((p) => (p && Array.isArray(p.party) ? p : null));
    }
    if (raw.stats && typeof raw.stats === 'object') {
      for (const k of Object.keys(base.stats)) {
        s.stats[k] = clampNum(raw.stats[k], 0, 1e15, base.stats[k]);
      }
    }
    return s;
  }

  saveNow() {
    this.state.lastSavedAt = Date.now();
    this.hasExistingSave = true;
    saveSecureData(this.state);
  }

  scheduleSave() {
    if (this._saveTimer) return;
    this._saveTimer = window.setTimeout(() => {
      this._saveTimer = null;
      this.saveNow();
    }, 900);
  }

  getStarBonuses() {
    const sm = this.state.starMap;
    const allLv = sm.sm_prism || 0;
    const critLv = sm.sm_crit || 0;
    return {
      atkPct: (sm.sm_atk || 0) * 12 + allLv * 10,
      hpPct: (sm.sm_hp || 0) * 14 + allLv * 10,
      defPct: (sm.sm_def || 0) * 12 + allLv * 10,
      spdPct: (sm.sm_spd || 0) * 5 + allLv * 4,
      critRate: critLv * 3,
      critDmg: critLv * 8,
      ultGainPct: (sm.sm_ult || 0) * 10,
      crystalPct: (sm.sm_crystal || 0) * 20 + allLv * 15,
      dustPct: (sm.sm_dust || 0) * 20 + allLv * 15,
      dropPct: (sm.sm_drop || 0) * 12,
      startShieldPct: (sm.sm_shield || 0) * 8,
      offlinePct: (sm.sm_offline || 0) * 22
    };
  }

  getActiveSynergyInfo() {
    const defs = this.state.party.map((id) => (id ? UNIT_MAP[id] : null)).filter(Boolean);
    return evaluateSynergies(defs);
  }

  getUnitRelics(unitId) {
    return this.state.relics.filter((r) => r.equippedBy === unitId);
  }

  // ユニットの最終戦闘パラメータ計算
  computeUnitStats(unitId, slotIndex = -1) {
    const def = UNIT_MAP[unitId];
    const u = this.state.units[unitId];
    if (!def || !u) return null;

    const lvScale = 1 + (u.lv - 1) * 0.16;
    const starScale = 1 + (u.stars - 1) * 0.24;
    const starB = this.getStarBonuses();
    const syn = this.getActiveSynergyInfo().total;
    const mut = getTodayMutator();
    const stance = STANCES.find((st) => st.id === this.state.stance) || STANCES[0];

    let flatHp = 0, flatAtk = 0, flatDef = 0, flatSpd = 0;
    let pctHp = starB.hpPct + syn.hpPct;
    let pctAtk = starB.atkPct + syn.atkPct + (mut.atkPct || 0);
    let pctDef = starB.defPct + syn.defPct;
    let pctSpd = starB.spdPct + syn.spdPct + (mut.spdPct || 0);
    let critRate = def.base.crit + starB.critRate + syn.critRate + (mut.critRate || 0);
    let critDmg = 155 + starB.critDmg;
    let ultGainPct = starB.ultGainPct + syn.ultGainPct + (mut.ultGainPct || 0);
    let lifesteal = syn.lifesteal;
    let counterChance = syn.counterChance;
    let extraHitChance = syn.extraHitChance;
    let dmgRedPct = syn.dmgRedPct;
    let startShieldPct = starB.startShieldPct + syn.startShieldPct + (mut.startShieldPct || 0);
    let startAtb = 0;
    let startUlt = 0;
    let defIgnore = 0;
    let applyMark = 0;
    let applyCurse = 0;
    let assistChance = 0;
    let selfCleanse = false;
    let turnHealPct = 0;
    let berserkMax = 0;
    let executePct = 0;
    let ultDmgPct = 0;
    let guts = false;
    let reflectPct = 0;
    let shieldedAtkPct = 0;
    let dmgTakenPct = 0;

    // 遺物＆セット効果
    const relics = this.getUnitRelics(unitId);
    const setCounts = {};
    for (const r of relics) {
      const mVal = getRelicMainValue(r);
      if (r.mainStat === 'hp') flatHp += mVal;
      else if (r.mainStat === 'atk') flatAtk += mVal;
      else if (r.mainStat === 'def') flatDef += mVal;
      setCounts[r.setId] = (setCounts[r.setId] || 0) + 1;
      for (const sub of r.subs) {
        if (sub.key === 'atkPct') pctAtk += sub.val;
        else if (sub.key === 'hpPct') pctHp += sub.val;
        else if (sub.key === 'defPct') pctDef += sub.val;
        else if (sub.key === 'spd') flatSpd += sub.val;
        else if (sub.key === 'critRate') critRate += sub.val;
        else if (sub.key === 'critDmg') critDmg += sub.val;
        else if (sub.key === 'ultGain') ultGainPct += sub.val;
        else if (sub.key === 'lifesteal') lifesteal += sub.val / 100;
      }
    }
    const activeSets = [];
    for (const [setId, cnt] of Object.entries(setCounts)) {
      if (cnt >= 2) {
        const setObj = getRelicSet(setId);
        activeSets.push(setObj);
        const st = setObj.stats;
        if (st.spdPct) pctSpd += st.spdPct;
        if (st.critRate) critRate += st.critRate;
        if (st.counterChance) counterChance += st.counterChance;
        if (st.hpPct) pctHp += st.hpPct;
        if (st.atkPct) pctAtk += st.atkPct;
        if (st.lifesteal) lifesteal += st.lifesteal;
        if (st.ultGainPct) ultGainPct += st.ultGainPct;
        if (st.defPct) pctDef += st.defPct;
      }
    }

    // 戦術回路チップ効果
    for (const cid of u.circuits) {
      if (!cid || !CIRCUIT_MAP[cid]) continue;
      const e = CIRCUIT_MAP[cid].effect;
      if (e.startAtb) startAtb += e.startAtb;
      if (e.extraHitChance) extraHitChance += e.extraHitChance;
      if (e.defIgnore) defIgnore += e.defIgnore;
      if (e.applyMark) applyMark += e.applyMark;
      if (e.spdPct) pctSpd += e.spdPct;
      if (e.dmgTakenPct) dmgTakenPct += e.dmgTakenPct;
      if (e.critRate) critRate += e.critRate;
      if (e.critDmg) critDmg += e.critDmg;
      if (e.counterChance) counterChance += e.counterChance;
      if (e.startShieldPct) startShieldPct += e.startShieldPct;
      if (e.assistChance) assistChance += e.assistChance;
      if (e.selfCleanse) selfCleanse = true;
      if (e.defPct) pctDef += e.defPct;
      if (e.dmgRedPct) dmgRedPct += e.dmgRedPct;
      if (e.turnHealPct) turnHealPct += e.turnHealPct;
      if (e.applyCurse) applyCurse += e.applyCurse;
      if (e.lifesteal) lifesteal += e.lifesteal;
      if (e.berserkMax) berserkMax += e.berserkMax;
      if (e.executePct) executePct += e.executePct;
      if (e.ultDmgPct) ultDmgPct += e.ultDmgPct;
      if (e.guts) guts = true;
      if (e.startUlt) startUlt += e.startUlt;
      if (e.ultGainPct) ultGainPct += e.ultGainPct;
      if (e.reflectPct) reflectPct += e.reflectPct;
      if (e.atkPct) pctAtk += e.atkPct;
      if (e.hpPct) pctHp += e.hpPct;
      if (e.shieldedAtkPct) shieldedAtkPct += e.shieldedAtkPct;
    }

    // 味方全体の星律鼓舞チップ集計
    for (const pid of this.state.party) {
      if (!pid || !this.state.units[pid]) continue;
      for (const cid of this.state.units[pid].circuits) {
        if (cid === 'c_team_aura') pctSpd += 5;
      }
    }

    // 前衛・後衛補正（スロット0,1=前衛、2,3=後衛）
    const isFront = slotIndex >= 0 ? slotIndex < 2 : def.prefPos === 'front';
    if (isFront) pctDef += 15;
    else pctAtk += 10;

    const maxHp = Math.round((def.base.hp * lvScale * starScale + flatHp) * (1 + pctHp / 100));
    const atk = Math.round((def.base.atk * lvScale * starScale + flatAtk) * (1 + pctAtk / 100) * stance.atkMul);
    const defVal = Math.round((def.base.def * lvScale * starScale + flatDef) * (1 + pctDef / 100) * stance.defMul);
    const spd = Math.round((def.base.spd + flatSpd) * (1 + pctSpd / 100) * stance.spdMul);

    return {
      maxHp,
      atk,
      def: defVal,
      spd: Math.max(50, spd),
      critRate: Math.min(95, Math.max(5, critRate)),
      critDmg,
      ultGainMul: (1 + ultGainPct / 100) * stance.ultMul,
      lifesteal: Math.min(0.6, lifesteal),
      counterChance: Math.min(0.85, counterChance),
      extraHitChance: Math.min(0.85, extraHitChance),
      dmgRedPct: Math.min(60, Math.max(-25, dmgRedPct - dmgTakenPct)),
      startShieldPct,
      startAtb,
      startUlt,
      defIgnore: Math.min(0.75, defIgnore),
      applyMark,
      applyCurse,
      assistChance,
      selfCleanse,
      turnHealPct,
      berserkMax,
      executePct,
      ultDmgPct,
      guts,
      reflectPct,
      shieldedAtkPct,
      isFront,
      activeSets,
      power: Math.round(maxHp * 0.35 + atk * 4.2 + defVal * 2.5 + spd * 2)
    };
  }

  // ---- 育成・編成・装備・回路アクション ----
  getUnitLevelCost(unitId) {
    const u = this.state.units[unitId];
    return Math.round(32 * Math.pow(1.24, u.lv - 1));
  }

  getUnitStarCost(unitId) {
    const u = this.state.units[unitId];
    return Math.round(90 * Math.pow(1.65, u.stars - 1));
  }

  levelUpUnit(unitId, times = 1) {
    const u = this.state.units[unitId];
    if (!u || !u.unlocked) return 0;
    let done = 0;
    for (let i = 0; i < times; i++) {
      const cost = this.getUnitLevelCost(unitId);
      if (this.state.resources.crystal < cost) break;
      this.state.resources.crystal -= cost;
      u.lv += 1;
      this.state.stats.upgrades += 1;
      done += 1;
    }
    if (done > 0) {
      this.scheduleSave();
      this.emit('unit_upgrade');
    }
    return done;
  }

  promoteUnit(unitId) {
    const u = this.state.units[unitId];
    if (!u || !u.unlocked || u.stars >= 10) return false;
    const cost = this.getUnitStarCost(unitId);
    if (this.state.resources.dust < cost) return false;
    this.state.resources.dust -= cost;
    u.stars += 1;
    this.state.stats.upgrades += 1;
    this.scheduleSave();
    this.emit('unit_promote');
    return true;
  }

  unlockUnit(unitId) {
    const def = UNIT_MAP[unitId];
    const u = this.state.units[unitId];
    if (!def || !u || u.unlocked) return false;
    if (this.state.resources.dust < def.unlockCost) return false;
    this.state.resources.dust -= def.unlockCost;
    u.unlocked = true;
    this.scheduleSave();
    this.emit('unit_unlock');
    return true;
  }

  setUnitAiMode(unitId, modeId) {
    const u = this.state.units[unitId];
    if (!u || !AI_MODES.some((m) => m.id === modeId)) return false;
    u.aiMode = modeId;
    this.scheduleSave();
    this.emit('ai_change');
    return true;
  }

  assignPartySlot(slotIdx, unitId) {
    if (slotIdx < 0 || slotIdx > 3) return false;
    if (unitId === null) {
      const activeCount = this.state.party.filter(Boolean).length;
      if (activeCount <= 1 && this.state.party[slotIdx]) return false; // 最低1名は維持
      this.state.party[slotIdx] = null;
    } else {
      if (!UNIT_MAP[unitId] || !this.state.units[unitId]?.unlocked) return false;
      const existingIdx = this.state.party.indexOf(unitId);
      if (existingIdx === slotIdx) return true;
      if (existingIdx >= 0) {
        const temp = this.state.party[slotIdx];
        this.state.party[slotIdx] = unitId;
        this.state.party[existingIdx] = temp;
      } else {
        this.state.party[slotIdx] = unitId;
      }
    }
    // 万象交錯チェック
    const syn = this.getActiveSynergyInfo();
    if (syn.active.some((s) => s.id === 'syn_prism_4')) {
      this.state.stats.prismTriggered += 1;
    }
    this.scheduleSave();
    this.emit('party_change');
    return true;
  }

  equipRelic(relicId, unitId) {
    const relic = this.state.relics.find((r) => r.id === relicId);
    if (!relic || !UNIT_MAP[unitId] || !this.state.units[unitId]?.unlocked) return false;
    // 同じキャラの同部位に付いている既存遺物を外す
    for (const r of this.state.relics) {
      if (r.equippedBy === unitId && r.slot === relic.slot && r.id !== relic.id) {
        r.equippedBy = null;
      }
    }
    relic.equippedBy = unitId;
    this.scheduleSave();
    this.emit('relic_change');
    return true;
  }

  unequipRelic(relicId) {
    const relic = this.state.relics.find((r) => r.id === relicId);
    if (!relic) return false;
    relic.equippedBy = null;
    this.scheduleSave();
    this.emit('relic_change');
    return true;
  }

  toggleRelicLock(relicId) {
    const relic = this.state.relics.find((r) => r.id === relicId);
    if (!relic) return false;
    relic.locked = !relic.locked;
    this.scheduleSave();
    this.emit('relic_change');
    return true;
  }

  upgradeRelic(relicId) {
    const relic = this.state.relics.find((r) => r.id === relicId);
    if (!relic || relic.lv >= 20) return false;
    const cost = getRelicUpgradeCost(relic);
    if (this.state.resources.crystal < cost) return false;
    this.state.resources.crystal -= cost;
    relic.lv += 1;
    if (relic.lv % 5 === 0 && relic.subs.length > 0) {
      const idx = Math.floor(Math.random() * relic.subs.length);
      relic.subs[idx].val += Math.max(1, relic.tier);
    }
    this.scheduleSave();
    this.emit('relic_change');
    return true;
  }

  dismantleRelic(relicId) {
    const idx = this.state.relics.findIndex((r) => r.id === relicId);
    if (idx < 0) return 0;
    const relic = this.state.relics[idx];
    if (relic.locked || relic.equippedBy) return 0;
    const dust = getRelicDustValue(relic);
    this.state.relics.splice(idx, 1);
    this.state.resources.dust += dust;
    this.scheduleSave();
    this.emit('relic_change');
    return dust;
  }

  bulkDismantleRelics(maxTier = 2) {
    let totalDust = 0;
    let count = 0;
    this.state.relics = this.state.relics.filter((r) => {
      if (!r.locked && !r.equippedBy && r.tier <= maxTier) {
        totalDust += getRelicDustValue(r);
        count += 1;
        return false;
      }
      return true;
    });
    if (count > 0) {
      this.state.resources.dust += totalDust;
      this.scheduleSave();
      this.emit('relic_change');
    }
    return { count, dust: totalDust };
  }

  forgeRelic() {
    const cost = 75;
    if (this.state.resources.dust < cost) return null;
    if (this.state.relics.length >= 160) return null;
    this.state.resources.dust -= cost;
    const minTier = this.state.maxLayer >= 4 ? 3 : 2;
    const r = generateRelic(this.state.maxLayer, minTier);
    this.addRelic(r);
    return r;
  }

  addRelic(relic) {
    if (this.state.relics.length >= 160) {
      // 上限時は自動分解して星屑へ還元
      this.state.resources.dust += getRelicDustValue(relic);
      return false;
    }
    this.state.relics.unshift(relic);
    this.state.stats.relicsFound += 1;
    if (relic.tier > this.state.stats.bestRelicTier) {
      this.state.stats.bestRelicTier = relic.tier;
    }
    this.scheduleSave();
    this.emit('relic_gain');
    return true;
  }

  // 戦術回路チップの所持残り数を計算
  getAvailableCircuitCount(circuitId) {
    const owned = this.state.circuitBag[circuitId] || 0;
    let used = 0;
    for (const u of Object.values(this.state.units)) {
      for (const cid of u.circuits) {
        if (cid === circuitId) used += 1;
      }
    }
    return Math.max(0, owned - used);
  }

  equipCircuit(unitId, slotIdx, circuitId) {
    const u = this.state.units[unitId];
    if (!u || slotIdx < 0 || slotIdx > 2) return false;
    if (circuitId === null) {
      u.circuits[slotIdx] = null;
      this.scheduleSave();
      this.emit('circuit_change');
      return true;
    }
    if (!CIRCUIT_MAP[circuitId]) return false;
    // 同じキャラに同チップ重複は1つまで（すでにある場合はスロット移動）
    const dupIdx = u.circuits.indexOf(circuitId);
    if (dupIdx === slotIdx) return true;
    if (dupIdx >= 0) {
      const prev = u.circuits[slotIdx];
      u.circuits[slotIdx] = circuitId;
      u.circuits[dupIdx] = prev;
    } else {
      if (this.getAvailableCircuitCount(circuitId) <= 0) return false;
      u.circuits[slotIdx] = circuitId;
    }
    // 統計更新
    let totalEq = 0;
    for (const unit of Object.values(this.state.units)) {
      totalEq += unit.circuits.filter(Boolean).length;
    }
    this.state.stats.circuitsEquipped = Math.max(this.state.stats.circuitsEquipped, totalEq);
    this.scheduleSave();
    this.emit('circuit_change');
    return true;
  }

  craftCircuit() {
    const cost = 60;
    if (this.state.resources.dust < cost) return null;
    this.state.resources.dust -= cost;
    // 未所持優先で抽選
    const unowned = CIRCUIT_DEFS.filter((c) => !(this.state.circuitBag[c.id] > 0));
    const pool = unowned.length > 0 && Math.random() < 0.72 ? unowned : CIRCUIT_DEFS;
    const pick = pool[Math.floor(Math.random() * pool.length)];
    this.state.circuitBag[pick.id] = (this.state.circuitBag[pick.id] || 0) + 1;
    this.scheduleSave();
    this.emit('circuit_change');
    return pick;
  }

  // ---- 探索層・昇華・星図盤・プリセット・実績 ----
  selectRealm(layer) {
    if (layer < 1 || layer > this.state.maxLayer) return false;
    this.state.realmLayer = layer;
    this.state.wave = 1;
    this.scheduleSave();
    this.emit('realm_change');
    return true;
  }

  getAscensionGain() {
    if (this.state.maxLayer < 3) return 0;
    return Math.floor(2 + Math.pow(this.state.maxLayer - 2, 1.55) * 2.5);
  }

  performAscension() {
    const gain = this.getAscensionGain();
    if (gain <= 0) return 0;
    this.state.resources.core += gain;
    this.state.ascensions += 1;
    this.state.realmLayer = 1;
    this.state.wave = 1;
    this.state.resources.crystal += 180 * this.state.ascensions;
    this.saveNow();
    this.emit('ascension');
    return gain;
  }

  upgradeStarNode(nodeId) {
    const node = STAR_MAP_NODES.find((n) => n.id === nodeId);
    if (!node) return false;
    const cur = this.state.starMap[nodeId] || 0;
    if (cur >= node.maxLv) return false;
    const cost = node.baseCost + Math.floor(cur * 0.9);
    if (this.state.resources.core < cost) return false;
    this.state.resources.core -= cost;
    this.state.starMap[nodeId] = cur + 1;
    this.scheduleSave();
    this.emit('starmap_change');
    return true;
  }

  getStarNodeCost(nodeId) {
    const node = STAR_MAP_NODES.find((n) => n.id === nodeId);
    const cur = this.state.starMap[nodeId] || 0;
    return node.baseCost + Math.floor(cur * 0.9);
  }

  savePreset(slotIdx) {
    if (slotIdx < 0 || slotIdx > 2) return false;
    this.state.presets[slotIdx] = {
      party: this.state.party.slice(),
      stance: this.state.stance,
      circuits: Object.fromEntries(
        this.state.party.filter(Boolean).map((uid) => [uid, this.state.units[uid].circuits.slice()])
      )
    };
    this.scheduleSave();
    this.emit('preset_change');
    return true;
  }

  loadPreset(slotIdx) {
    const p = this.state.presets[slotIdx];
    if (!p || !Array.isArray(p.party)) return false;
    this.state.party = p.party.map((uid) => (uid && this.state.units[uid]?.unlocked ? uid : null));
    if (this.state.party.every((x) => !x)) this.state.party[0] = 'kagura';
    if (STANCES.some((st) => st.id === p.stance)) this.state.stance = p.stance;
    this.scheduleSave();
    this.emit('party_change');
    return true;
  }

  claimAchievement(achId) {
    const ach = ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach) return false;
    if (this.state.achievementsClaimed.includes(achId)) return false;
    if (!ach.check(this.state)) return false;
    this.state.achievementsClaimed.push(achId);
    if (ach.reward.crystal) this.state.resources.crystal += ach.reward.crystal;
    if (ach.reward.dust) this.state.resources.dust += ach.reward.dust;
    if (ach.reward.core) this.state.resources.core += ach.reward.core;
    this.scheduleSave();
    this.emit('achievement_claim');
    return true;
  }

  claimAllAchievements() {
    let count = 0;
    let crystal = 0;
    let dust = 0;
    let core = 0;
    for (const ach of ACHIEVEMENTS) {
      if (this.state.achievementsClaimed.includes(ach.id)) continue;
      if (!ach.check(this.state)) continue;
      this.state.achievementsClaimed.push(ach.id);
      if (ach.reward.crystal) { this.state.resources.crystal += ach.reward.crystal; crystal += ach.reward.crystal; }
      if (ach.reward.dust) { this.state.resources.dust += ach.reward.dust; dust += ach.reward.dust; }
      if (ach.reward.core) { this.state.resources.core += ach.reward.core; core += ach.reward.core; }
      count += 1;
    }
    if (count > 0) {
      this.saveNow();
      this.emit('achievement_claim');
    }
    return { count, crystal, dust, core };
  }

  getClaimableAchievementCount() {
    let cnt = 0;
    for (const a of ACHIEVEMENTS) {
      if (!this.state.achievementsClaimed.includes(a.id) && a.check(this.state)) cnt += 1;
    }
    return cnt;
  }

  // ---- オフライン放置報酬 ----
  _calculateOfflineReward(seconds) {
    const realm = getRealmInfo(this.state.realmLayer);
    const starB = this.getStarBonuses();
    const offMul = 1 + starB.offlinePct / 100;
    const mins = seconds / 60;
    const crystal = Math.round(mins * 18 * realm.crystalMul * (1 + starB.crystalPct / 100) * offMul);
    const dust = Math.round(mins * 4.5 * realm.dustMul * (1 + starB.dustPct / 100) * offMul);
    const relicCount = Math.min(8, Math.floor(mins / 20));
    return { anomaly: false, seconds, crystal, dust, relics: relicCount };
  }

  claimOfflineReward() {
    if (!this.pendingOffline) return null;
    const r = this.pendingOffline;
    this.pendingOffline = null;
    if (r.anomaly) return r;
    this.state.resources.crystal += r.crystal;
    this.state.resources.dust += r.dust;
    for (let i = 0; i < r.relics; i++) {
      this.addRelic(generateRelic(this.state.realmLayer, 1));
    }
    this.saveNow();
    this.emit('offline_claim');
    return r;
  }

  // ---- 引継ぎ・初期化 ----
  exportCode() {
    this.saveNow();
    return exportTransferCode(this.state);
  }

  importCode(code) {
    const res = importTransferCode(code);
    if (!res.ok) return res;
    this.state = this._hydrateAndValidate(res.data);
    this.saveNow();
    this.emit('import_save');
    return { ok: true };
  }

  resetAll() {
    clearSecureData();
    this.state = createInitialState();
    this.hasExistingSave = false;
    this.saveNow();
    this.emit('reset_all');
  }
}
