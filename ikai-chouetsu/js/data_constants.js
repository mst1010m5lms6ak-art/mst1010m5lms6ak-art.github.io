/* ============================================================================
   data_constants.js — Core Taxonomy, Ordering Tables, Affinity & Status Defs
   - Strictly fixed sort orders per specification:
     Attr: 炎 → 水 → 風 → 光 → 闇 → 無
     Race: 人間 → 竜 → 神 → 魔物 → 妖精 → 獣 → 機械
     Class: ナイト → ウォリアー → アサシン → アーチャー → メカニック → ウィザード → プリースト
     Equip Slot: 武器 → 主防具 → 副防具 → 装飾品
   - Zero meta phrasing, BREAK strictly uppercase ASCII "BREAK"
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const ATTRS = [
    { id: 'fire',  name: '炎', color: '#e05a33', soft: '#4a2118', iconSheet: 'attr_race', iconIdx: 0 },
    { id: 'water', name: '水', color: '#459be6', soft: '#17324a', iconSheet: 'attr_race', iconIdx: 1 },
    { id: 'wind',  name: '風', color: '#3eb87a', soft: '#163b2a', iconSheet: 'attr_race', iconIdx: 2 },
    { id: 'light', name: '光', color: '#e5c355', soft: '#453816', iconSheet: 'attr_race', iconIdx: 3 },
    { id: 'dark',  name: '闇', color: '#9b6bd4', soft: '#2e1c47', iconSheet: 'attr_race', iconIdx: 4 },
    { id: 'none',  name: '無', color: '#9aa5ba', soft: '#2a2f3d', iconSheet: 'attr_race', iconIdx: 5 },
  ];

  const RACES = [
    { id: 'human',   name: '人間', iconSheet: 'attr_race', iconIdx: 6 },
    { id: 'dragon',  name: '竜',   iconSheet: 'attr_race', iconIdx: 7 },
    { id: 'god',     name: '神',   iconSheet: 'attr_race', iconIdx: 8 },
    { id: 'monster', name: '魔物', iconSheet: 'attr_race', iconIdx: 9 },
    { id: 'fairy',   name: '妖精', iconSheet: 'attr_race', iconIdx: 10 },
    { id: 'beast',   name: '獣',   iconSheet: 'attr_race', iconIdx: 11 },
    { id: 'machine', name: '機械', iconSheet: 'attr_race', iconIdx: 12 },
  ];

  const CLASSES = [
    { id: 'knight',   name: 'ナイト',     iconSheet: 'class_slot', iconIdx: 0 },
    { id: 'warrior',  name: 'ウォリアー', iconSheet: 'class_slot', iconIdx: 1 },
    { id: 'assassin', name: 'アサシン',   iconSheet: 'class_slot', iconIdx: 2 },
    { id: 'archer',   name: 'アーチャー', iconSheet: 'class_slot', iconIdx: 3 },
    { id: 'mechanic', name: 'メカニック', iconSheet: 'class_slot', iconIdx: 4 },
    { id: 'wizard',   name: 'ウィザード', iconSheet: 'class_slot', iconIdx: 5 },
    { id: 'priest',   name: 'プリースト', iconSheet: 'class_slot', iconIdx: 6 },
  ];

  const EQUIP_SLOTS = [
    { id: 'weapon',   name: '武器',   iconSheet: 'class_slot', iconIdx: 7 },
    { id: 'mainArmor',name: '主防具', iconSheet: 'class_slot', iconIdx: 8 },
    { id: 'subArmor', name: '副防具', iconSheet: 'class_slot', iconIdx: 9 },
    { id: 'accessory',name: '装飾品', iconSheet: 'class_slot', iconIdx: 10 },
  ];

  const EQUIP_CATEGORIES = [
    { id: 'normal', name: '一般' },
    { id: 'event',  name: 'イベント' },
  ];

  const ENEMY_TIERS = [
    { id: 'normal', name: '一般' },
    { id: 'boss',   name: 'BOSS' },
  ];

  const DMG_TYPES = {
    phys: '物理',
    mag:  '魔法',
    heal: '治癒',
    buff: '支援',
  };

  const TARGET_TYPES = {
    single: '単体',
    area:   '範囲',
    all:    '全体',
    self:   '自身',
    allySingle: '味方単体',
    allyAll:    '味方全体',
  };

  const CURRENCIES = {
    medal:  { id: 'medal',  name: '異界メダル', iconSheet: 'class_slot', iconIdx: 11, color: '#8ad8ff' },
    copper: { id: 'copper', name: '銅貨',       iconSheet: 'class_slot', iconIdx: 12, color: '#d48d63' },
    silver: { id: 'silver', name: '銀貨',       iconSheet: 'class_slot', iconIdx: 13, color: '#cfd8e8' },
    gold:   { id: 'gold',   name: '金貨',       iconSheet: 'class_slot', iconIdx: 14, color: '#f2cf6d' },
  };

  // Element Affinity Matrix:
  // 炎 > 風 > 水 > 炎 (1.30 / 0.75), 光 ⇄ 闇 (1.25), 無 (1.00)
  function getAffinity(atkAttr, defAttr) {
    if (atkAttr === 'fire' && defAttr === 'wind') return { mult: 1.30, tag: 'weak' };
    if (atkAttr === 'wind' && defAttr === 'water') return { mult: 1.30, tag: 'weak' };
    if (atkAttr === 'water' && defAttr === 'fire') return { mult: 1.30, tag: 'weak' };
    if (atkAttr === 'fire' && defAttr === 'water') return { mult: 0.75, tag: 'resist' };
    if (atkAttr === 'wind' && defAttr === 'fire') return { mult: 0.75, tag: 'resist' };
    if (atkAttr === 'water' && defAttr === 'wind') return { mult: 0.75, tag: 'resist' };
    if ((atkAttr === 'light' && defAttr === 'dark') || (atkAttr === 'dark' && defAttr === 'light')) {
      return { mult: 1.25, tag: 'weak' };
    }
    return { mult: 1.00, tag: 'neutral' };
  }

  // 20 Status Effects & CC (matching icons_status.png tiles 0..19)
  const STATUSES = [
    // CC (6)
    { id: 'stun',       name: 'スタン',   cat: 'CC',   iconIdx: 0,  isHardCC: true,  usesBuildup: true,  color: '#f5d461', desc: '1行動の間、動けなくなる。BOSSには行動遅延(+45%)と大技の構え中断として作用する。' },
    { id: 'freeze',     name: '凍結',     cat: 'CC',   iconIdx: 1,  isHardCC: true,  usesBuildup: true,  color: '#8ce3ff', desc: '1行動の間、氷に閉ざされ被物理ダメージが20%増加する。BOSSには行動遅延(+45%)と構え中断として作用する。' },
    { id: 'paralyze',   name: '麻痺',     cat: 'CC',   iconIdx: 2,  isHardCC: false, usesBuildup: true,  color: '#f5e169', desc: '2行動の間、速度が20%低下し、25%の確率で行動が遅れる。BOSSにも有効。' },
    { id: 'silence',    name: '沈黙',     cat: 'CC',   iconIdx: 3,  isHardCC: false, usesBuildup: true,  color: '#b685e8', desc: '2行動の間、技2と技3が封じられ技1のみ使用する。BOSSにも有効。' },
    { id: 'blind',      name: '暗闇',     cat: 'CC',   iconIdx: 4,  isHardCC: false, usesBuildup: true,  color: '#9f87c4', desc: '2行動の間、攻撃の命中率が30%低下する。BOSSにも有効。' },
    { id: 'taunt',      name: '挑発',     cat: '強化', iconIdx: 5,  isHardCC: false, usesBuildup: false, color: '#e66c6c', desc: '敵の単体攻撃を自身へ引きつける。' },
    // DoT & Anti-Heal (4)
    { id: 'burn',       name: '炎上',     cat: '異常', iconIdx: 6,  isHardCC: false, usesBuildup: true,  color: '#f07b3a', desc: '行動開始時に最大HPの5%(BOSSは2.5%)相当の炎ダメージを受ける。防御力の影響を受けない。' },
    { id: 'poison',     name: '浸食',     cat: '異常', iconIdx: 7,  isHardCC: false, usesBuildup: true,  color: '#ad6ee0', desc: '行動開始時に最大HPの5.5%(BOSSは2.8%)相当の闇ダメージを受ける。防御力の影響を受けない。' },
    { id: 'bleed',      name: '裂傷',     cat: '異常', iconIdx: 8,  isHardCC: false, usesBuildup: true,  color: '#e05868', desc: '行動開始時に付与者の攻撃力に依存した物理継続ダメージを受ける。' },
    { id: 'healBlock',  name: '治癒阻害', cat: '異常', iconIdx: 9,  isHardCC: false, usesBuildup: true,  color: '#5ec98c', desc: 'HPの回復量が55%減少する。' },
    // Buffs (6)
    { id: 'regen',      name: '再生',     cat: '強化', iconIdx: 10, isHardCC: false, usesBuildup: false, color: '#7de8a8', desc: '行動開始時に最大HPの8%を回復する。' },
    { id: 'barrier',    name: '障壁',     cat: '強化', iconIdx: 11, isHardCC: false, usesBuildup: false, color: '#7ad5fa', desc: 'ダメージを肩代わりする光の護壁を纏う。' },
    { id: 'atkUp',      name: '攻撃上昇', cat: '強化', iconIdx: 12, isHardCC: false, usesBuildup: false, color: '#f2ca68', desc: '物理攻撃力と魔法攻撃力が25%上昇する。' },
    { id: 'defUp',      name: '防御上昇', cat: '強化', iconIdx: 13, isHardCC: false, usesBuildup: false, color: '#9bc4e8', desc: '物理防御力と魔法防御力が30%上昇する。' },
    { id: 'spdUp',      name: '速度上昇', cat: '強化', iconIdx: 14, isHardCC: false, usesBuildup: false, color: '#7ef0b0', desc: '速度が25%上昇し、行動順が早く巡る。' },
    { id: 'critUp',     name: '会心上昇', cat: '強化', iconIdx: 15, isHardCC: false, usesBuildup: false, color: '#ffbd66', desc: '会心率が25%、会心ダメージが15%上昇する。' },
    // Debuffs (4)
    { id: 'atkDown',    name: '攻撃低下', cat: '弱体', iconIdx: 16, isHardCC: false, usesBuildup: false, color: '#e67c84', desc: '物理攻撃力と魔法攻撃力が22%低下する。' },
    { id: 'defDown',    name: '防御低下', cat: '弱体', iconIdx: 17, isHardCC: false, usesBuildup: false, color: '#e67c84', desc: '物理防御力と魔法防御力が28%低下する。' },
    { id: 'spdDown',    name: '速度低下', cat: '弱体', iconIdx: 18, isHardCC: false, usesBuildup: false, color: '#c48de8', desc: '速度が22%低下し、行動順が遅くなる。' },
    { id: 'resDown',    name: '耐性低下', cat: '弱体', iconIdx: 19, isHardCC: false, usesBuildup: false, color: '#7ec8e8', desc: '全属性耐性が20%低下し、BREAK削り量も増えやすくなる。' },
  ];

  // Fast index lookup maps (prototype-free)
  function buildMap(list) {
    const m = Object.create(null);
    for (let i = 0; i < list.length; i++) m[list[i].id] = list[i];
    return m;
  }
  function buildOrder(list) {
    const m = Object.create(null);
    for (let i = 0; i < list.length; i++) m[list[i].id] = i;
    return m;
  }

  IKAI.CONST = Object.freeze({
    ATTRS,
    RACES,
    CLASSES,
    EQUIP_SLOTS,
    EQUIP_CATEGORIES,
    ENEMY_TIERS,
    DMG_TYPES,
    TARGET_TYPES,
    CURRENCIES,
    STATUSES,
    ATTR_MAP: buildMap(ATTRS),
    RACE_MAP: buildMap(RACES),
    CLASS_MAP: buildMap(CLASSES),
    SLOT_MAP: buildMap(EQUIP_SLOTS),
    STATUS_MAP: buildMap(STATUSES),
    ATTR_ORDER: buildOrder(ATTRS),
    RACE_ORDER: buildOrder(RACES),
    CLASS_ORDER: buildOrder(CLASSES),
    SLOT_ORDER: buildOrder(EQUIP_SLOTS),
    EQUIP_CAT_ORDER: buildOrder(EQUIP_CATEGORIES),
    ENEMY_TIER_ORDER: buildOrder(ENEMY_TIERS),
    getAffinity,
    AV_BASE: 10000,
    MAX_PARTY: 4,
    MAX_PRESETS: 8,
    MAX_INVENTORY: 300,
    BREAK_MULT_NORMAL: 0.90,
    BREAK_MULT_BOSS: 0.85,
    BREAK_MULT_BROKEN: 1.60,
  });
})();
