'use strict';

window.GAME = window.GAME || {};

(function (G) {
  const RARITIES = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];
  const RARITY_IDX = {};
  RARITIES.forEach((r, i) => { RARITY_IDX[r] = i; });

  const RARITY_MULT = {
    N: 0.90, R: 0.96, SR: 1.02, SSR: 1.08, UR: 1.14, LR: 1.20, MR: 1.26
  };
  // Equipment rarity IS the quality tier (wide, rewarding hack-and-slash progression!)
  const GEAR_RARITY_MULT = {
    N: 0.65, R: 0.85, SR: 1.10, SSR: 1.40, UR: 1.78, LR: 2.22, MR: 2.75
  };
  const GEAR_SELL_GOLD = {
    N: 60, R: 140, SR: 320, SSR: 700, UR: 1500, LR: 3200, MR: 6800
  };
  const SUMMON_RATES = [
    { rarity: 'N',   w: 24 },
    { rarity: 'R',   w: 26 },
    { rarity: 'SR',  w: 22 },
    { rarity: 'SSR', w: 14 },
    { rarity: 'UR',  w: 8 },
    { rarity: 'LR',  w: 4 },
    { rarity: 'MR',  w: 2 }
  ];

  const ELEMENTS = ['炎', '水', '風', '光', '闇', '無'];
  const ELEMENT_IDX = {};
  const ELEMENT_THEMES = ['fire', 'water', 'wind', 'light', 'dark', 'null'];
  const ELEMENT_COLORS = ['#ff6b4a', '#3cd2f0', '#6ce094', '#ffe066', '#b878ff', '#c8d6eb'];
  ELEMENTS.forEach((e, i) => { ELEMENT_IDX[e] = i; });

  const RACES = ['人間', '竜', '神', '魔物', '妖精', '獣', '機械'];
  const RACE_IDX = {};
  RACES.forEach((r, i) => { RACE_IDX[r] = i; });

  const CLASSES = ['ナイト', 'ウォリアー', 'アサシン', 'アーチャー', 'メカニック', 'ウィザード', 'プリースト'];
  const CLASS_IDX = {};
  CLASSES.forEach((c, i) => { CLASS_IDX[c] = i; });

  // Strict equipment category & slot order
  const GEAR_CATEGORIES = ['一般', 'イベント', 'レイド', '闘技場', 'ワールドボス'];
  const GEAR_CAT_IDX = {};
  GEAR_CATEGORIES.forEach((c, i) => { GEAR_CAT_IDX[c] = i; });

  const GEAR_SLOTS = ['武器', '主防具', '副防具', '装飾品'];
  const GEAR_SLOT_KEYS = ['weapon', 'armor', 'sub', 'acc'];
  const GEAR_SLOT_IDX = {};
  GEAR_SLOTS.forEach((s, i) => { GEAR_SLOT_IDX[s] = i; });

  const STATUS_DEFS = {
    burn:   { id: 'burn',   name: '火傷', icon: 'st_burn',   desc: '行動終了時に最大HPの6%ダメージを受ける。' },
    freeze: { id: 'freeze', name: '凍結', icon: 'st_freeze', desc: '行動ゲージの溜まり速度が35%低下する。' },
    bleed:  { id: 'bleed',  name: '裂傷', icon: 'st_bleed',  desc: '行動終了時にダメージを受け、被回復量が40%減少する。' },
    blind:  { id: 'blind',  name: '暗闇', icon: 'st_blind',  desc: '攻撃の与ダメージと会心率が25%低下する。' },
    seal:   { id: 'seal',   name: '呪縛', icon: 'st_seal',   desc: '技2・技3が使用不可になり、技1のみ発動する。' },
    shock:  { id: 'shock',  name: '感電', icon: 'st_shock',  desc: '受けるダメージが22%増加し、BREAKされやすくなる。' }
  };

  const BUFF_DEFS = {
    atkUp:   { id: 'atkUp',   name: '攻撃上昇', kind: 'buff',   icon: 'ic_buff',   desc: '物理攻撃・魔法攻撃が25%上昇。' },
    defUp:   { id: 'defUp',   name: '防御上昇', kind: 'buff',   icon: 'ic_buff',   desc: '物理防御・魔法防御が28%上昇。' },
    spdUp:   { id: 'spdUp',   name: '速度上昇', kind: 'buff',   icon: 'ic_buff',   desc: '行動速度が24%上昇。' },
    critUp:  { id: 'critUp',  name: '会心上昇', kind: 'buff',   icon: 'ic_buff',   desc: '会心率が25%上昇。' },
    regen:   { id: 'regen',   name: '継続回復', kind: 'buff',   icon: 'ic_heal',   desc: '行動ごとに最大HPの10%を回復。' },
    atkDown: { id: 'atkDown', name: '攻撃低下', kind: 'debuff', icon: 'ic_debuff', desc: '物理攻撃・魔法攻撃が22%低下。' },
    defDown: { id: 'defDown', name: '防御低下', kind: 'debuff', icon: 'ic_debuff', desc: '物理防御・魔法防御が25%低下。' },
    spdDown: { id: 'spdDown', name: '速度低下', kind: 'debuff', icon: 'ic_debuff', desc: '行動速度が22%低下。' }
  };

  // Element advantage: Fire > Wind > Water > Fire; Light <-> Dark; Null neutral steady bonus
  function elementFactor(atkEl, defEl) {
    if ((atkEl === '炎' && defEl === '風') || (atkEl === '風' && defEl === '水') || (atkEl === '水' && defEl === '炎')) {
      return { mult: 1.35, weak: true, resist: false };
    }
    if ((atkEl === '風' && defEl === '炎') || (atkEl === '水' && defEl === '風') || (atkEl === '炎' && defEl === '水')) {
      return { mult: 0.80, weak: false, resist: true };
    }
    if ((atkEl === '光' && defEl === '闇') || (atkEl === '闇' && defEl === '光')) {
      return { mult: 1.30, weak: true, resist: false };
    }
    if (atkEl === '無') {
      return { mult: 1.05, weak: false, resist: false };
    }
    return { mult: 1.00, weak: false, resist: false };
  }

  // Party Synergies (encourages creative 4-unit & 8-unit team building!)
  const SYNERGIES = [
    { id: 'syn_fire',   name: '熾火共鳴', cond: '炎属性 2体以上', check: (u) => u.filter((x) => x.element === '炎').length >= 2, desc: '全員の物攻・魔攻+14%', bonus: { patk: 0.14, matk: 0.14 } },
    { id: 'syn_water',  name: '蒼流共鳴', cond: '水属性 2体以上', check: (u) => u.filter((x) => x.element === '水').length >= 2, desc: '全員のHP+12%・魔防+14%', bonus: { hp: 0.12, mdef: 0.14 } },
    { id: 'syn_wind',   name: '翠風共鳴', cond: '風属性 2体以上', check: (u) => u.filter((x) => x.element === '風').length >= 2, desc: '全員の速度+14%・運+12%', bonus: { spd: 0.14, luck: 0.12 } },
    { id: 'syn_light',  name: '曙光共鳴', cond: '光属性 2体以上', check: (u) => u.filter((x) => x.element === '光').length >= 2, desc: '全員の物防・魔防+14%', bonus: { pdef: 0.14, mdef: 0.14 } },
    { id: 'syn_dark',   name: '宵闇共鳴', cond: '闇属性 2体以上', check: (u) => u.filter((x) => x.element === '闇').length >= 2, desc: '全員の物攻・魔攻+12%・運+14%', bonus: { patk: 0.12, matk: 0.12, luck: 0.14 } },
    { id: 'syn_null',   name: '無垢共鳴', cond: '無属性 2体以上', check: (u) => u.filter((x) => x.element === '無').length >= 2, desc: '全員の全能力+8%', bonus: { hp: 0.08, patk: 0.08, matk: 0.08, pdef: 0.08, mdef: 0.08, spd: 0.08 } },
    { id: 'syn_prism',  name: '四彩調和', cond: '異なる4属性以上', check: (u) => new Set(u.map((x) => x.element)).size >= 4, desc: '全員のHP・攻・速+10%', bonus: { hp: 0.10, patk: 0.10, matk: 0.10, spd: 0.10 } },
    { id: 'syn_rider',  name: '疾走騎団', cond: 'バイク搭乗 2体以上', check: (u) => u.filter((x) => x.mount === 'バイク').length >= 2, desc: '全員の速度+16%・開幕ATB+18%', bonus: { spd: 0.16, startAtb: 18 } },
    { id: 'syn_guard',  name: '鉄壁聖陣', cond: 'ナイト＋プリースト編成', check: (u) => u.some((x) => x.class === 'ナイト') && u.some((x) => x.class === 'プリースト'), desc: '全員のHP+14%・防御+14%', bonus: { hp: 0.14, pdef: 0.14, mdef: 0.14 } },
    { id: 'syn_blade',  name: '連撃猛攻', cond: 'ウォリアー/アサシン計2体以上', check: (u) => u.filter((x) => x.class === 'ウォリアー' || x.class === 'アサシン').length >= 2, desc: '全員の物攻+15%・運+10%', bonus: { patk: 0.15, luck: 0.10 } },
    { id: 'syn_arcane', name: '星理機巧', cond: 'ウィザード/メカニック計2体以上', check: (u) => u.filter((x) => x.class === 'ウィザード' || x.class === 'メカニック').length >= 2, desc: '全員の魔攻+15%・BREAK削り+15%', bonus: { matk: 0.15, breakMult: 0.15 } },
    { id: 'syn_myth',   name: '竜神同盟', cond: '竜/神/妖精 計2体以上', check: (u) => u.filter((x) => x.race === '竜' || x.race === '神' || x.race === '妖精').length >= 2, desc: '全員の魔攻+12%・魔防+12%', bonus: { matk: 0.12, mdef: 0.12 } },
    { id: 'syn_beast',  name: '野性機甲', cond: '獣/魔物/機械 計2体以上', check: (u) => u.filter((x) => x.race === '獣' || x.race === '魔物' || x.race === '機械').length >= 2, desc: '全員の物攻+12%・速度+10%', bonus: { patk: 0.12, spd: 0.10 } }
  ];

  // STRICT SORT COMPARATORS (100% faithful to project specification!)
  // Heroes: Rarity (MR..N or high-first) -> Element -> Race -> Class -> ID
  function compareHeroes(a, b) {
    const rd = RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity];
    if (rd !== 0) return rd;
    const ed = ELEMENT_IDX[a.element] - ELEMENT_IDX[b.element];
    if (ed !== 0) return ed;
    const rcd = RACE_IDX[a.race] - RACE_IDX[b.race];
    if (rcd !== 0) return rcd;
    const cd = CLASS_IDX[a.class] - CLASS_IDX[b.class];
    if (cd !== 0) return cd;
    return a.id.localeCompare(b.id);
  }

  // Enemies: General(0) -> Boss(1) -> Rarity -> Element -> Race -> Class -> ID
  function compareEnemies(a, b) {
    const bd = (a.role === 'boss' ? 1 : 0) - (b.role === 'boss' ? 1 : 0);
    if (bd !== 0) return bd;
    const rd = RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity];
    if (rd !== 0) return rd;
    const ed = ELEMENT_IDX[a.element] - ELEMENT_IDX[b.element];
    if (ed !== 0) return ed;
    const rcd = RACE_IDX[a.race] - RACE_IDX[b.race];
    if (rcd !== 0) return rcd;
    const cd = CLASS_IDX[a.class] - CLASS_IDX[b.class];
    if (cd !== 0) return cd;
    return a.id.localeCompare(b.id);
  }

  // Gear: Category (一般→イベント→レイド→闘技場→ワールドボス) -> Rarity -> Slot (武器→主防具→副防具→装飾品) -> Drop Area Order
  function compareGear(a, b) {
    const cd = GEAR_CAT_IDX[a.category] - GEAR_CAT_IDX[b.category];
    if (cd !== 0) return cd;
    const rd = RARITY_IDX[b.rarity] - RARITY_IDX[a.rarity];
    if (rd !== 0) return rd;
    const sd = GEAR_SLOT_IDX[a.slot] - GEAR_SLOT_IDX[b.slot];
    if (sd !== 0) return sd;
    const ad = (a.dropOrder || 0) - (b.dropOrder || 0);
    if (ad !== 0) return ad;
    return (a.uid || a.templateId || '').localeCompare(b.uid || b.templateId || '');
  }

  G.Const = {
    RARITIES,
    RARITY_IDX,
    RARITY_MULT,
    GEAR_RARITY_MULT,
    GEAR_SELL_GOLD,
    SUMMON_RATES,
    ELEMENTS,
    ELEMENT_IDX,
    ELEMENT_THEMES,
    ELEMENT_COLORS,
    RACES,
    RACE_IDX,
    CLASSES,
    CLASS_IDX,
    GEAR_CATEGORIES,
    GEAR_CAT_IDX,
    GEAR_SLOTS,
    GEAR_SLOT_KEYS,
    GEAR_SLOT_IDX,
    STATUS_DEFS,
    BUFF_DEFS,
    SYNERGIES,
    elementFactor,
    compareHeroes,
    compareEnemies,
    compareGear
  };
})(window.GAME);
