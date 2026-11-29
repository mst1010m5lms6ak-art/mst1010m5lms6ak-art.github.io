(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  const RARITIES = [
    { tier: 1, name: '並',   color: '#96a2b8', mult: 1.0,  affixCount: 1, sellShard: 6 },
    { tier: 2, name: '良',   color: '#43d9a3', mult: 1.45, affixCount: 2, sellShard: 14 },
    { tier: 3, name: '稀',   color: '#38c6ff', mult: 2.15, affixCount: 2, sellShard: 32 },
    { tier: 4, name: '極',   color: '#c678ff', mult: 3.30, affixCount: 3, sellShard: 75 },
    { tier: 5, name: '霊',   color: '#f6b94c', mult: 5.20, affixCount: 3, sellShard: 180 },
    { tier: 6, name: '神話', color: '#ff4d6d', mult: 8.80, affixCount: 4, sellShard: 450 }
  ];

  // 3スロット対応遺物タイプ（0:武装核 / 1:紋章器 / 2:界域結晶）
  const SLOTS = [
    { idx: 0, id: 'core',   name: '武装核' },
    { idx: 1, id: 'sigil',  name: '紋章器' },
    { idx: 2, id: 'prism',  name: '界域晶' }
  ];

  const SETS = {
    overdrive: { id: 'overdrive', name: '過給回路', need: 2, desc: '2点装備：行動速度×1.25 / 攻撃×1.35', atkMult: 1.35, spdMult: 1.25 },
    celestial: { id: 'celestial', name: '星辰法典', need: 2, desc: '2点装備：SP獲得×1.40 / 奥義威力×1.45', ultMult: 1.45, spMult: 1.40 },
    crimson:   { id: 'crimson',   name: '朱印居合', need: 2, desc: '2点装備：会心率+18% / 会心倍率×1.55', critAdd: 0.18, cdmgMult: 1.55 },
    voidfang:  { id: 'voidfang',  name: '虚空侵食', need: 2, desc: '2点装備：状態異常威力×1.80 / 攻撃×1.40', atkMult: 1.40, dotMult: 1.80 },
    aegis:     { id: 'aegis',     name: '金剛結界', need: 2, desc: '2点装備：最大HP×1.65 / 被ダメ-20%', hpMult: 1.65, drAdd: 0.20 },
    infinity:  { id: 'infinity',  name: '無限螺旋', need: 3, desc: '3点装備：全能力×1.75の究極共鳴', atkMult: 1.75, hpMult: 1.75, spdMult: 1.15 }
  };

  const BASES = [
    { id: 'blade_core',   slot: 0, name: '斬光核',   set: 'crimson',   mainStat: 'atkPct',  baseVal: 0.22 },
    { id: 'chrono_gear',  slot: 0, name: '刻限歯車', set: 'overdrive', mainStat: 'spdPct',  baseVal: 0.10 },
    { id: 'astral_rod',   slot: 0, name: '星辰杖核', set: 'celestial', mainStat: 'atkPct',  baseVal: 0.24 },
    { id: 'void_lance',   slot: 0, name: '虚空槍芯', set: 'voidfang',  mainStat: 'atkPct',  baseVal: 0.26 },
    { id: 'iron_heart',   slot: 0, name: '金剛炉心', set: 'aegis',     mainStat: 'hpPct',   baseVal: 0.30 },
    { id: 'spiral_edge',  slot: 0, name: '螺旋刃核', set: 'infinity',  mainStat: 'atkPct',  baseVal: 0.28 },

    { id: 'kagura_seal',  slot: 1, name: '朱印護符', set: 'crimson',   mainStat: 'crit',    baseVal: 0.08 },
    { id: 'pulse_ring',   slot: 1, name: '演算環',   set: 'overdrive', mainStat: 'atkPct',  baseVal: 0.20 },
    { id: 'alchemy_book', slot: 1, name: '古儀書板', set: 'celestial', mainStat: 'spPct',   baseVal: 0.16 },
    { id: 'abyss_eye',    slot: 1, name: '深淵魔眼', set: 'voidfang',  mainStat: 'cdmg',    baseVal: 0.22 },
    { id: 'jade_mirror',  slot: 1, name: '翠玉鏡盤', set: 'aegis',     mainStat: 'hpPct',   baseVal: 0.32 },
    { id: 'spiral_crest', slot: 1, name: '螺旋紋章', set: 'infinity',  mainStat: 'cdmg',    baseVal: 0.25 },

    { id: 'scarlet_gem',  slot: 2, name: '紅蓮結晶', set: 'crimson',   mainStat: 'cdmg',    baseVal: 0.24 },
    { id: 'cyber_prism',  slot: 2, name: '光速結晶', set: 'overdrive', mainStat: 'spdPct',  baseVal: 0.11 },
    { id: 'solar_orb',    slot: 2, name: '太陽宝珠', set: 'celestial', mainStat: 'atkPct',  baseVal: 0.25 },
    { id: 'nebula_shard', slot: 2, name: '星雲破片', set: 'voidfang',  mainStat: 'atkPct',  baseVal: 0.26 },
    { id: 'fort_crystal', slot: 2, name: '城砦晶石', set: 'aegis',     mainStat: 'hpPct',   baseVal: 0.35 },
    { id: 'spiral_orb',   slot: 2, name: '螺旋宝珠', set: 'infinity',  mainStat: 'atkPct',  baseVal: 0.30 }
  ];

  const PREFIXES = [
    { name: '煌めく', stat: 'atkPct',  val: 0.14 },
    { name: '疾風の', stat: 'spdPct',  val: 0.06 },
    { name: '必殺の', stat: 'crit',    val: 0.05 },
    { name: '破壊の', stat: 'cdmg',    val: 0.18 },
    { name: '堅牢な', stat: 'hpPct',   val: 0.20 },
    { name: '共鳴の', stat: 'spPct',   val: 0.12 },
    { name: '紅蓮の', stat: 'atkPct',  val: 0.18 },
    { name: '星海の', stat: 'cdmg',    val: 0.22 },
    { name: '零式の', stat: 'spdPct',  val: 0.08 },
    { name: '黄金の', stat: 'goldPct', val: 0.25 }
  ];

  const SUB_POOL = [
    { stat: 'atkPct',  label: '攻撃',   base: 0.10, isPct: true },
    { stat: 'hpPct',   label: 'HP',     base: 0.14, isPct: true },
    { stat: 'spdPct',  label: '速度',   base: 0.04, isPct: true },
    { stat: 'crit',    label: '会心率', base: 0.03, isPct: true },
    { stat: 'cdmg',    label: '会心倍', base: 0.12, isPct: true },
    { stat: 'spPct',   label: 'SP効率', base: 0.08, isPct: true },
    { stat: 'goldPct', label: '金貨増', base: 0.15, isPct: true }
  ];

  let uidCounter = 1;

  function statLabel(stat) {
    const map = {
      atkPct: '攻撃', hpPct: 'HP', spdPct: '速度', crit: '会心率',
      cdmg: '会心倍', spPct: 'SP効率', goldPct: '金貨増'
    };
    return map[stat] || stat;
  }

  function formatStatValue(stat, val) {
    return '+' + Math.round(val * 100) + '%';
  }

  function rollRelic(ilvl, dropBonus, minTier) {
    const level = Math.max(1, Math.floor(ilvl));
    const bonus = Math.max(0, dropBonus || 0);
    const r = Math.random() * 100;
    let tier = 1;
    const t6 = Math.min(18, 1.2 + level * 0.08 + bonus * 4);
    const t5 = t6 + Math.min(26, 4.5 + level * 0.16 + bonus * 8);
    const t4 = t5 + Math.min(30, 12 + level * 0.25 + bonus * 10);
    const t3 = t4 + 24;
    const t2 = t3 + 25;
    if (r < t6) tier = 6;
    else if (r < t5) tier = 5;
    else if (r < t4) tier = 4;
    else if (r < t3) tier = 3;
    else if (r < t2) tier = 2;
    else tier = 1;
    if (minTier && tier < minTier) tier = Math.min(6, minTier);

    const rar = RARITIES[tier - 1];
    const base = BASES[Math.floor(Math.random() * BASES.length)];
    const pref = PREFIXES[Math.floor(Math.random() * PREFIXES.length)];

    // アイテムレベルによる指数的スケーリング（ハクスラ更新の快感）
    const ilvlScale = 1 + (level - 1) * 0.12 + Math.pow(level, 1.18) * 0.015;
    const mainVal = Number((base.baseVal * rar.mult * (0.9 + Math.random() * 0.22) * (base.mainStat === 'atkPct' || base.mainStat === 'hpPct' ? ilvlScale : (1 + Math.log10(level + 1) * 0.45))).toFixed(3));

    const subs = [];
    // 接頭辞由来1本＋追加サブ効果
    const prefScale = (pref.stat === 'atkPct' || pref.stat === 'hpPct' || pref.stat === 'goldPct') ? (1 + level * 0.04) : 1;
    subs.push({
      stat: pref.stat,
      val: Number((pref.val * (0.85 + Math.random() * 0.3) * (1 + (tier - 1) * 0.22) * prefScale).toFixed(3))
    });
    for (let i = 1; i < rar.affixCount; i++) {
      const pick = SUB_POOL[Math.floor(Math.random() * SUB_POOL.length)];
      const sc = (pick.stat === 'atkPct' || pick.stat === 'hpPct' || pick.stat === 'goldPct') ? (1 + level * 0.035) : 1;
      subs.push({
        stat: pick.stat,
        val: Number((pick.base * (0.8 + Math.random() * 0.45) * (1 + (tier - 1) * 0.24) * sc).toFixed(3))
      });
    }

    const id = 'rel_' + Date.now().toString(36) + '_' + (uidCounter++).toString(36) + '_' + Math.floor(Math.random() * 999);
    return {
      id: id,
      baseId: base.id,
      slot: base.slot,
      name: pref.name + base.name,
      set: base.set,
      tier: tier,
      ilvl: level,
      enhance: 0,
      locked: tier >= 5,
      mainStat: base.mainStat,
      mainVal: mainVal,
      subs: subs
    };
  }

  function getEffectiveStats(relic) {
    const out = Object.create(null);
    const enhMult = 1 + (relic.enhance || 0) * 0.22;
    out[relic.mainStat] = (out[relic.mainStat] || 0) + relic.mainVal * enhMult;
    for (let i = 0; i < relic.subs.length; i++) {
      const s = relic.subs[i];
      out[s.stat] = (out[s.stat] || 0) + s.val * (1 + (relic.enhance || 0) * 0.12);
    }
    return out;
  }

  NS.Relics = Object.freeze({
    RARITIES,
    SLOTS,
    SETS,
    BASES,
    statLabel,
    formatStatValue,
    rollRelic,
    getEffectiveStats
  });
})(window);
