// 12 Equipment Sets (36 Equipment Templates: Weapon / Armor / Accessory)
// 6 Area-Drop Sets (dropAreaOrder 1..6), 4 Raid-Crafted Sets (source 'raid'), 2 Arena-Exchanged Sets (source 'arena').
// ZERO equipment levels, ZERO upgrades, ZERO random stat grinding — ONLY quality roll + set synergy!

export const EQUIP_SETS = {
  set_ember: {
    id: 'set_ember', name: '紅鉄', source: 'drop', dropAreaOrder: 1,
    bonus2Desc: '攻撃+12%', bonus2: { atkPct: 0.12 },
    bonus3Desc: '攻撃時20%で火傷(2行動)、火傷敵へ与ダメ+15%', bonus3: { hitBurnChance: 0.20, vsBurnDmg: 0.15 }
  },
  set_tide: {
    id: 'set_tide', name: '蒼鱗', source: 'drop', dropAreaOrder: 2,
    bonus2Desc: '防御+14%', bonus2: { defPct: 0.14 },
    bonus3Desc: '各WAVE開始時に最大HP16%の防壁', bonus3: { waveShieldPct: 0.16 }
  },
  set_gale: {
    id: 'set_gale', name: '疾風', source: 'drop', dropAreaOrder: 3,
    bonus2Desc: '速度+10', bonus2: { spdFlat: 10 },
    bonus3Desc: '行動終了時、ゲージ+12%', bonus3: { castAtbGain: 12 }
  },
  set_dawn: {
    id: 'set_dawn', name: '白光', source: 'drop', dropAreaOrder: 4,
    bonus2Desc: '最大HP+14%、回復力+12%', bonus2: { hpPct: 0.14, healPower: 0.12 },
    bonus3Desc: '毎行動時に最大HP7%回復、状態抵抗+15%', bonus3: { turnHealPct: 0.07, effRes: 15 }
  },
  set_night: {
    id: 'set_night', name: '宵闇', source: 'drop', dropAreaOrder: 5,
    bonus2Desc: '状態命中+20%', bonus2: { effHit: 20 },
    bonus3Desc: '弱体中の敵へ与ダメ+20%', bonus3: { vsDebuffDmg: 0.20 }
  },
  set_gear: {
    id: 'set_gear', name: '白鋼', source: 'drop', dropAreaOrder: 6,
    bonus2Desc: '会心率+12%', bonus2: { crit: 12 },
    bonus3Desc: '会心倍率+32%、防御貫通+10%', bonus3: { critDmg: 0.32, defPen: 0.10 }
  },

  // Raid Exclusive Crafted Sets (4)
  set_raid_flame: {
    id: 'set_raid_flame', name: '災竜焔', source: 'raid', raidId: 'raid_ignis', dropAreaOrder: 101,
    bonus2Desc: '攻撃+18%、会心率+8%', bonus2: { atkPct: 0.18, crit: 8 },
    bonus3Desc: '会心時、対象へ攻撃35%の炎追撃', bonus3: { critFollowUp: 0.35 }
  },
  set_raid_ice: {
    id: 'set_raid_ice', name: '氷獄神', source: 'raid', raidId: 'raid_glacier', dropAreaOrder: 102,
    bonus2Desc: 'HP+18%、防御+18%', bonus2: { hpPct: 0.18, defPct: 0.18 },
    bonus3Desc: '被ダメージ-14%、被弾時に敵へ速度↓(1行動)', bonus3: { dmgReduce: 0.14, hitSlowAttacker: true }
  },
  set_raid_storm: {
    id: 'set_raid_storm', name: '迅雷皇', source: 'raid', raidId: 'raid_gale', dropAreaOrder: 103,
    bonus2Desc: '速度+14、開幕ゲージ+15%', bonus2: { spdFlat: 14, startAtb: 15 },
    bonus3Desc: '技2・技3の倍率+20%', bonus3: { skill23Bonus: 0.20 }
  },
  set_raid_void: {
    id: 'set_raid_void', name: '虚無晶', source: 'raid', raidId: 'raid_abyss', dropAreaOrder: 104,
    bonus2Desc: '状態命中+26%、吸血+8%', bonus2: { effHit: 26, lifesteal: 0.08 },
    bonus3Desc: '敵の弱体1つにつき与ダメージ+8%(最大+32%)', bonus3: { perDebuffDmg: 0.08 }
  },

  // Arena Exclusive Exchanged Sets (2)
  set_arena_valor: {
    id: 'set_arena_valor', name: '覇者', source: 'arena', dropAreaOrder: 201,
    bonus2Desc: '攻防HP+12%', bonus2: { atkPct: 0.12, defPct: 0.12, hpPct: 0.12 },
    bonus3Desc: '戦闘開始時に攻撃↑・防御↑(2行動)、与ダメ+14%', bonus3: { startDoubleBuff: true, dmgMult: 0.14 }
  },
  set_arena_duel: {
    id: 'set_arena_duel', name: '決闘', source: 'arena', dropAreaOrder: 202,
    bonus2Desc: '速度+12、会心倍率+22%', bonus2: { spdFlat: 12, critDmg: 0.22 },
    bonus3Desc: '被弾時30%で反撃、開幕ゲージ+20%', bonus3: { counterChance: 0.30, startAtb: 20 }
  }
};

function makeSetItems(setId, wName, aName, cName, wStat, aStat, cStat, lorePrefix, extra = {}) {
  const s = EQUIP_SETS[setId];
  return [
    {
      id: `eq_${setId}_w`, name: wName, kind: 'weapon', setId, source: s.source,
      dropAreaOrder: s.dropAreaOrder, raidId: s.raidId || null, arenaCost: extra.arenaCost || 0, craftCost: extra.craftCost || 0,
      stats: wStat, lore: `${lorePrefix}の紋が刻まれた業物の武器。品質が高いほど切れ味と霊力が澄み渡る。`
    },
    {
      id: `eq_${setId}_a`, name: aName, kind: 'armor', setId, source: s.source,
      dropAreaOrder: s.dropAreaOrder, raidId: s.raidId || null, arenaCost: extra.arenaCost || 0, craftCost: extra.craftCost || 0,
      stats: aStat, lore: `${lorePrefix}の意匠で鍛えられた防具。揃えて纏うことで秘めた加護が共鳴する。`
    },
    {
      id: `eq_${setId}_c`, name: cName, kind: 'accessory', setId, source: s.source,
      dropAreaOrder: s.dropAreaOrder, raidId: s.raidId || null, arenaCost: extra.arenaCost || 0, craftCost: extra.craftCost || 0,
      stats: cStat, lore: `${lorePrefix}の核を封じた装身具。持ち主の戦術傾向を鮮やかに研ぎ澄ます。`
    }
  ];
}

export const EQUIPMENT_TEMPLATES = [
  // Area 1..6 Drop Equipment
  ...makeSetItems('set_ember', '紅鉄の剣', '紅鉄の胸鎧', '紅鉄の指輪',
    { atk: 52, crit: 5 }, { hp: 230, def: 36 }, { atk: 28, hp: 140 }, '第1章・焦土の炉'),
  ...makeSetItems('set_tide', '蒼鱗の槍', '蒼鱗の重鎧', '蒼鱗の首飾',
    { atk: 46, def: 22 }, { hp: 280, def: 48 }, { def: 32, hp: 180 }, '第2章・沈没都市'),
  ...makeSetItems('set_gale', '疾風の双刃', '疾風の外套', '疾風の羽飾',
    { atk: 58, spd: 6 }, { hp: 250, def: 38, spd: 4 }, { spd: 9, crit: 6 }, '第3章・風鳴り渓谷'),
  ...makeSetItems('set_dawn', '白光の聖杖', '白光の法衣', '白光の聖印',
    { atk: 54, healPower: 0.10 }, { hp: 320, def: 46 }, { hp: 220, effRes: 14 }, '第4章・白光聖域'),
  ...makeSetItems('set_night', '宵闇の呪剣', '宵闇の黒衣', '宵闇の耳飾',
    { atk: 66, effHit: 12 }, { hp: 290, def: 44, effHit: 8 }, { effHit: 16, atk: 34 }, '第5章・深淵回廊'),
  ...makeSetItems('set_gear', '白鋼の剛剣', '白鋼の機鎧', '白鋼の歯車',
    { atk: 74, crit: 10 }, { hp: 340, def: 56 }, { crit: 10, critDmg: 0.18 }, '第6章・古代中枢'),

  // Raid Exclusive Crafted Equipment
  ...makeSetItems('set_raid_flame', '災竜の大剣', '災竜の焔鎧', '災竜の火玉',
    { atk: 92, crit: 10 }, { hp: 380, def: 58, atk: 26 }, { atk: 48, critDmg: 0.20 }, '灼熱災竜の鱗', { craftCost: 12 }),
  ...makeSetItems('set_raid_ice', '氷獄の戦斧', '氷獄の神鎧', '氷獄の氷核',
    { atk: 78, def: 34 }, { hp: 460, def: 74 }, { hp: 310, def: 42 }, '氷獄巨神の凍核', { craftCost: 12 }),
  ...makeSetItems('set_raid_storm', '迅雷の細剣', '迅雷の機装', '迅雷の回路',
    { atk: 88, spd: 10 }, { hp: 360, def: 56, spd: 7 }, { spd: 13, crit: 10 }, '迅雷機皇の風雷炉', { craftCost: 12 }),
  ...makeSetItems('set_raid_void', '虚無の魔杖', '虚無の冥衣', '虚無の黒晶',
    { atk: 90, effHit: 18 }, { hp: 390, def: 60, effHit: 12 }, { effHit: 22, atk: 44 }, '虚無魔神の黒晶', { craftCost: 12 }),

  // Arena Exclusive Exchanged Equipment
  ...makeSetItems('set_arena_valor', '覇者の聖剣', '覇者の金鎧', '覇者の勲章',
    { atk: 86, hp: 160 }, { hp: 420, def: 66 }, { atk: 36, def: 32, hp: 190 }, '闘技場の栄誉', { arenaCost: 160 }),
  ...makeSetItems('set_arena_duel', '決闘の白刃', '決闘の革鎧', '決闘の紋輪',
    { atk: 84, crit: 12, spd: 6 }, { hp: 370, def: 58, spd: 6 }, { spd: 11, critDmg: 0.22 }, '無敗の決闘者', { arenaCost: 160 })
];

export const EQUIP_TEMPLATE_MAP = Object.fromEntries(EQUIPMENT_TEMPLATES.map((e) => [e.id, e]));
