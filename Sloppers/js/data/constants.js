window.Sloppers.define("data/constants", function () {
  "use strict";

  const ELEMENTS = Object.freeze({
    fire:  { id: "fire",  name: "炎", mark: "▲", color: "#EB5A46", strong: "wind",  weak: "water" },
    water: { id: "water", name: "水", mark: "●", color: "#3B97F2", strong: "fire",  weak: "wind"  },
    wind:  { id: "wind",  name: "風", mark: "◆", color: "#34B878", strong: "water", weak: "fire"  },
    light: { id: "light", name: "光", mark: "✦", color: "#E6BC35", strong: "dark",  weak: "dark"  },
    dark:  { id: "dark",  name: "闇", mark: "◐", color: "#A66CF0", strong: "light", weak: "light" },
    void:  { id: "void",  name: "無", mark: "■", color: "#A5AEBC", strong: null,    weak: null    }
  });
  const ELEMENT_LIST = Object.freeze(["fire", "water", "wind", "light", "dark", "void"]);

  const RACES = Object.freeze({
    human:   { id: "human",   name: "人間", mod: { hp: 1.00, atk: 1.02, def: 1.00, int: 1.02, res: 1.00, spd: 1.02 } },
    dragon:  { id: "dragon",  name: "竜",   mod: { hp: 1.14, atk: 1.10, def: 1.12, int: 1.04, res: 1.04, spd: 0.92 } },
    god:     { id: "god",     name: "神",   mod: { hp: 1.05, atk: 1.06, def: 1.04, int: 1.14, res: 1.12, spd: 1.00 } },
    monster: { id: "monster", name: "魔物", mod: { hp: 1.08, atk: 1.14, def: 0.96, int: 1.08, res: 0.94, spd: 1.04 } },
    fairy:   { id: "fairy",   name: "妖精", mod: { hp: 0.90, atk: 0.92, def: 0.92, int: 1.14, res: 1.12, spd: 1.12 } },
    beast:   { id: "beast",   name: "獣",   mod: { hp: 1.04, atk: 1.12, def: 0.98, int: 0.90, res: 0.94, spd: 1.10 } },
    machine: { id: "machine", name: "機械", mod: { hp: 1.08, atk: 1.04, def: 1.14, int: 1.02, res: 1.06, spd: 0.98 } }
  });
  const RACE_LIST = Object.freeze(["human", "dragon", "god", "monster", "fairy", "beast", "machine"]);

  const CLASSES = Object.freeze({
    knight:   { id: "knight",   name: "ナイト",     short: "盾", dmgType: "phys", base: { hp: 1480, atk: 118, def: 148, int: 72,  res: 122, spd: 96,  crit: 8,  cdmg: 150, acc: 98,  eva: 12 }, svgPath: "M8 1L14 3.5V8C14 11.4 11.2 13.9 8 15C4.8 13.9 2 11.4 2 8V3.5L8 1Z" },
    warrior:  { id: "warrior",  name: "ウォリアー", short: "剣", dmgType: "phys", base: { hp: 1260, atk: 156, def: 112, int: 68,  res: 92,  spd: 106, crit: 14, cdmg: 160, acc: 100, eva: 10 }, svgPath: "M13 2L14 3L7 10L9 12L7.5 13.5L5.5 11.5L3 14L2 13L4.5 10.5L2.5 8.5L4 7L6 9L13 2Z" },
    assassin: { id: "assassin", name: "アサシン",   short: "刃", dmgType: "phys", base: { hp: 980,  atk: 164, def: 84,  int: 86,  res: 88,  spd: 132, crit: 24, cdmg: 175, acc: 108, eva: 20 }, svgPath: "M14 2L9 11L6 8L14 2ZM6 9L8 11L3 14L6 9Z" },
    archer:   { id: "archer",   name: "アーチャー", short: "弓", dmgType: "phys", base: { hp: 1040, atk: 150, def: 90,  int: 84,  res: 94,  spd: 122, crit: 20, cdmg: 168, acc: 116, eva: 14 }, svgPath: "M4 2C10 2 13 5.5 13 8C13 10.5 10 14 4 14L6 8L4 2ZM1 8H14" },
    mechanic: { id: "mechanic", name: "メカニック", short: "機", dmgType: "mag",  base: { hp: 1180, atk: 114, def: 116, int: 138, res: 116, spd: 114, crit: 12, cdmg: 155, acc: 106, eva: 12 }, svgPath: "M8 2L9.8 4.2L12.6 3.8L12.4 6.6L14.5 8.5L12.4 10.4L12.6 13.2L9.8 12.8L8 15L6.2 12.8L3.4 13.2L3.6 10.4L1.5 8.5L3.6 6.6L3.4 3.8L6.2 4.2L8 2ZM8 6A2.5 2.5 0 1 0 8 11A2.5 2.5 0 1 0 8 6Z" },
    wizard:   { id: "wizard",   name: "ウィザード", short: "魔", dmgType: "mag",  base: { hp: 960,  atk: 74,  def: 82,  int: 168, res: 118, spd: 110, crit: 16, cdmg: 165, acc: 104, eva: 12 }, svgPath: "M8 1L10.2 5.8L15 8L10.2 10.2L8 15L5.8 10.2L1 8L5.8 5.8L8 1Z" },
    priest:   { id: "priest",   name: "プリースト", short: "癒", dmgType: "mag",  base: { hp: 1140, atk: 76,  def: 104, int: 146, res: 144, spd: 108, crit: 10, cdmg: 150, acc: 102, eva: 14 }, svgPath: "M6 2H10V6H14V10H10V14H6V10H2V6H6V2Z" }
  });
  const CLASS_LIST = Object.freeze(["knight", "warrior", "assassin", "archer", "mechanic", "wizard", "priest"]);

  const RARITIES = Object.freeze({
    N:   { id: "N",   rank: 0, mult: 1.00, equipMult: 1.00, refineBoost: 0.42, costMult: 0.65, unlockShards: 20,  sellGold: 120,  sellDust: 2  },
    R:   { id: "R",   rank: 1, mult: 1.12, equipMult: 1.15, refineBoost: 0.38, costMult: 0.80, unlockShards: 30,  sellGold: 260,  sellDust: 5  },
    SR:  { id: "SR",  rank: 2, mult: 1.26, equipMult: 1.32, refineBoost: 0.34, costMult: 0.95, unlockShards: 45,  sellGold: 520,  sellDust: 10 },
    SSR: { id: "SSR", rank: 3, mult: 1.44, equipMult: 1.54, refineBoost: 0.30, costMult: 1.15, unlockShards: 60,  sellGold: 1100, sellDust: 22 },
    UR:  { id: "UR",  rank: 4, mult: 1.66, equipMult: 1.80, refineBoost: 0.26, costMult: 1.35, unlockShards: 80,  sellGold: 2200, sellDust: 44 },
    LR:  { id: "LR",  rank: 5, mult: 1.92, equipMult: 2.12, refineBoost: 0.22, costMult: 1.60, unlockShards: 100, sellGold: 4500, sellDust: 90 },
    MR:  { id: "MR",  rank: 6, mult: 2.24, equipMult: 2.52, refineBoost: 0.20, costMult: 1.90, unlockShards: 120, sellGold: 9000, sellDust: 180 }
  });
  const RARITY_LIST = Object.freeze(["N", "R", "SR", "SSR", "UR", "LR", "MR"]);

  const AILMENTS = Object.freeze({
    burn:     { id: "burn",     name: "火傷",     short: "火傷", desc: "行動終了時に最大HP6%の炎継続ダメージ" },
    freeze:   { id: "freeze",   name: "凍結",     short: "凍結", desc: "行動速度-25%・被ダメージ+12%" },
    shock:    { id: "shock",    name: "感電",     short: "感電", desc: "被ダメージ+18%・行動時に最大HP4%ダメージ" },
    poison:   { id: "poison",   name: "毒",       short: "毒",   desc: "行動終了時に防御無視の最大HP7%継続ダメージ" },
    bleed:    { id: "bleed",    name: "出血",     short: "出血", desc: "攻撃実行ごとに最大HP5%の反動ダメージ" },
    blind:    { id: "blind",    name: "暗闇",     short: "暗闇", desc: "攻撃の命中率-30%" },
    silence:  { id: "silence",  name: "沈黙",     short: "沈黙", desc: "スキル2・スキル3が使用不可（スキル1のみ実行可）" },
    stun:     { id: "stun",     name: "スタン",   short: "気絶", desc: "次の行動がスキップされる" },
    antiHeal: { id: "antiHeal", name: "回復阻害", short: "阻癒", desc: "受けるHP回復量が50%低下" }
  });
  const AILMENT_LIST = Object.freeze(["burn", "freeze", "shock", "poison", "bleed", "blind", "silence", "stun", "antiHeal"]);

  const STAT_LABELS = Object.freeze({
    hp: "HP",
    atk: "ATK",
    def: "DEF",
    int: "INT",
    res: "RES",
    spd: "SPD",
    crit: "会心率",
    cdmg: "会心ダメ",
    acc: "命中",
    eva: "耐性",
    breakEff: "BREAK効率",
    skill3Dmg: "S3威力"
  });

  const SLOT_LABELS = Object.freeze({
    weapon: "武器",
    armor: "防具",
    acc: "アクセ"
  });

  const CURRENCY_INFO = Object.freeze({
    gold:        { name: "クレジット",   jump: { mode: "main" } },
    arenaMedal:  { name: "闘技メダル",   jump: { mode: "arena" } },
    raidSeal:    { name: "レイド証",     jump: { mode: "raid" } },
    trainMark:   { name: "鍛錬印",       jump: { mode: "training" } },
    eventToken:  { name: "イベント証",   jump: { mode: "event" } },
    wbCrest:     { name: "討伐紋章",     jump: { mode: "wb" } },
    coreDust:    { name: "コア結晶粉",   jump: { mode: "event" } },
    reforgeOre:  { name: "再鍛造鉱",     jump: { mode: "arena" } },
    refineStone: { name: "極限精錬石",   jump: { mode: "wb" } }
  });

  const MATERIAL_INFO = Object.freeze({
    expChip:         { name: "訓練チップ",     jump: { mode: "main" } },
    limitCore:       { name: "上限突破核",     jump: { mode: "main" } },
    transcendOrb:    { name: "限界超越珠",     jump: { mode: "wb" } },
    starCrystal:     { name: "星昇格結晶",     jump: { mode: "raid" } },
    skillBook:       { name: "戦術教本",       jump: { mode: "event" } },
    awake_fire:      { name: "炎覚醒石",       jump: { mode: "raid", sub: "fire" } },
    awake_water:     { name: "水覚醒石",       jump: { mode: "raid", sub: "water" } },
    awake_wind:      { name: "風覚醒石",       jump: { mode: "raid", sub: "wind" } },
    awake_light:     { name: "光覚醒石",       jump: { mode: "raid", sub: "light" } },
    awake_dark:      { name: "闇覚醒石",       jump: { mode: "raid", sub: "dark" } },
    awake_void:      { name: "無覚醒石",       jump: { mode: "raid", sub: "void" } },
    board_human:     { name: "人間潜在印",     jump: { mode: "training", cat: "race", sub: "human" } },
    board_dragon:    { name: "竜潜在印",       jump: { mode: "training", cat: "race", sub: "dragon" } },
    board_god:       { name: "神潜在印",       jump: { mode: "training", cat: "race", sub: "god" } },
    board_monster:   { name: "魔物潜在印",     jump: { mode: "training", cat: "race", sub: "monster" } },
    board_fairy:     { name: "妖精潜在印",     jump: { mode: "training", cat: "race", sub: "fairy" } },
    board_beast:     { name: "獣潜在印",       jump: { mode: "training", cat: "race", sub: "beast" } },
    board_machine:   { name: "機械潜在印",     jump: { mode: "training", cat: "race", sub: "machine" } },
    mastery_knight:  { name: "盾熟練章",       jump: { mode: "training", cat: "class", sub: "knight" } },
    mastery_warrior: { name: "剣熟練章",       jump: { mode: "training", cat: "class", sub: "warrior" } },
    mastery_assassin:{ name: "刃熟練章",       jump: { mode: "training", cat: "class", sub: "assassin" } },
    mastery_archer:  { name: "弓熟練章",       jump: { mode: "training", cat: "class", sub: "archer" } },
    mastery_mechanic:{ name: "機熟練章",       jump: { mode: "training", cat: "class", sub: "mechanic" } },
    mastery_wizard:  { name: "魔熟練章",       jump: { mode: "training", cat: "class", sub: "wizard" } },
    mastery_priest:  { name: "癒熟練章",       jump: { mode: "training", cat: "class", sub: "priest" } }
  });

  function elementMultiplier(atkEl, defEl) {
    const a = ELEMENTS[atkEl];
    if (!a || !defEl || atkEl === "void" || defEl === "void") return 1.0;
    if (a.strong === defEl) return 1.35;
    if (a.weak === defEl) return 0.75;
    return 1.0;
  }

  return {
    ELEMENTS: ELEMENTS,
    ELEMENT_LIST: ELEMENT_LIST,
    RACES: RACES,
    RACE_LIST: RACE_LIST,
    CLASSES: CLASSES,
    CLASS_LIST: CLASS_LIST,
    RARITIES: RARITIES,
    RARITY_LIST: RARITY_LIST,
    AILMENTS: AILMENTS,
    AILMENT_LIST: AILMENT_LIST,
    STAT_LABELS: STAT_LABELS,
    SLOT_LABELS: SLOT_LABELS,
    CURRENCY_INFO: CURRENCY_INFO,
    MATERIAL_INFO: MATERIAL_INFO,
    elementMultiplier: elementMultiplier
  };
});
