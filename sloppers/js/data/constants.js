(function (G) {
  'use strict';

  const RARITIES = [
    { id: 'MR',  name: 'MR',  order: 0, mult: 1.48, sell: 1800, rate: 0.015 },
    { id: 'LR',  name: 'LR',  order: 1, mult: 1.36, sell: 1100, rate: 0.035 },
    { id: 'UR',  name: 'UR',  order: 2, mult: 1.25, sell: 680,  rate: 0.070 },
    { id: 'SSR', name: 'SSR', order: 3, mult: 1.15, sell: 420,  rate: 0.130 },
    { id: 'SR',  name: 'SR',  order: 4, mult: 1.06, sell: 240,  rate: 0.220 },
    { id: 'R',   name: 'R',   order: 5, mult: 0.98, sell: 130,  rate: 0.260 },
    { id: 'N',   name: 'N',   order: 6, mult: 0.90, sell: 70,   rate: 0.270 }
  ];

  const ELEMENTS = [
    { id: 'fire',    name: '炎', order: 0, icon: 'ico_el_fire',    color: '#f25828', strong: 'wind',  weak: 'water' },
    { id: 'water',   name: '水', order: 1, icon: 'ico_el_water',   color: '#38b4f4', strong: 'fire',  weak: 'wind'  },
    { id: 'wind',    name: '風', order: 2, icon: 'ico_el_wind',    color: '#34d482', strong: 'water', weak: 'fire'  },
    { id: 'light',   name: '光', order: 3, icon: 'ico_el_light',   color: '#f6cf4c', strong: 'dark',  weak: 'dark'  },
    { id: 'dark',    name: '闇', order: 4, icon: 'ico_el_dark',    color: '#e64c98', strong: 'light', weak: 'light' },
    { id: 'neutral', name: '無', order: 5, icon: 'ico_el_neutral', color: '#c4d8f2', strong: null,    weak: null    }
  ];

  const RACES = [
    { id: 'human',   name: '人間', order: 0, icon: 'ico_race_human' },
    { id: 'dragon',  name: '竜',   order: 1, icon: 'ico_race_dragon' },
    { id: 'god',     name: '神',   order: 2, icon: 'ico_race_god' },
    { id: 'monster', name: '魔物', order: 3, icon: 'ico_race_monster' },
    { id: 'fairy',   name: '妖精', order: 4, icon: 'ico_race_fairy' },
    { id: 'beast',   name: '獣',   order: 5, icon: 'ico_race_beast' },
    { id: 'machine', name: '機械', order: 6, icon: 'ico_race_machine' }
  ];

  const CLASSES = [
    { id: 'knight',   name: 'ナイト',     order: 0, icon: 'ico_cls_knight',   role: '守護と反撃',   dmgType: 'phys' },
    { id: 'warrior',  name: 'ウォリアー', order: 1, icon: 'ico_cls_warrior',  role: '高火力斬撃',   dmgType: 'phys' },
    { id: 'assassin', name: 'アサシン',   order: 2, icon: 'ico_cls_assassin', role: '高速連撃',     dmgType: 'phys' },
    { id: 'archer',   name: 'アーチャー', order: 3, icon: 'ico_cls_archer',   role: '精密射撃',     dmgType: 'phys' },
    { id: 'mechanic', name: 'メカニック', order: 4, icon: 'ico_cls_mechanic', role: '機工支援と爆砕', dmgType: 'phys' },
    { id: 'wizard',   name: 'ウィザード', order: 5, icon: 'ico_cls_wizard',   role: '広域元素魔法', dmgType: 'magic' },
    { id: 'priest',   name: 'プリースト', order: 6, icon: 'ico_cls_priest',   role: '回復と聖域強化', dmgType: 'magic' }
  ];

  const GEAR_TIERS = [
    { id: 'normal', name: '一般装備',       order: 0 },
    { id: 'event',  name: 'イベント装備',   order: 1 },
    { id: 'raid',   name: 'レイド装備',     order: 2 },
    { id: 'arena',  name: '闘技場装備',     order: 3 },
    { id: 'wb',     name: 'ワールドボス装備', order: 4 }
  ];

  const GEAR_SLOTS = [
    { id: 'weapon',     name: '武器',   order: 0, icon: 'ico_slot_weapon' },
    { id: 'main_armor', name: '主防具', order: 1, icon: 'ico_slot_main_armor' },
    { id: 'sub_armor',  name: '副防具', order: 2, icon: 'ico_slot_sub_armor' },
    { id: 'accessory',  name: '装飾品', order: 3, icon: 'ico_slot_accessory' }
  ];

  const STATUS_DEFS = {
    atk_up:   { id: 'atk_up',   name: '攻撃上昇', kind: 'buff',    icon: 'ico_st_atk_up', desc: '物理・魔法攻撃力が25%上昇' },
    def_up:   { id: 'def_up',   name: '防御上昇', kind: 'buff',    icon: 'ico_st_def_up', desc: '物理・魔法防御力が25%上昇' },
    spd_up:   { id: 'spd_up',   name: '速度上昇', kind: 'buff',    icon: 'ico_st_spd_up', desc: '行動ゲージの溜まる速度が25%上昇' },
    regen:    { id: 'regen',    name: '継続回復', kind: 'buff',    icon: 'ico_st_regen',  desc: '行動開始時に最大HPの12%を回復' },
    atk_down: { id: 'atk_down', name: '攻撃低下', kind: 'debuff',  icon: 'ico_st_debuff', desc: '敵の与えるダメージを22%低下' },
    def_down: { id: 'def_down', name: '防御低下', kind: 'debuff',  icon: 'ico_st_debuff', desc: '受けるダメージが25%増加' },
    poison:   { id: 'poison',   name: '毒',       kind: 'ailment', icon: 'ico_st_poison', desc: '行動開始時に最大HPの7%ダメージ' },
    burn:     { id: 'burn',     name: '火傷',     kind: 'ailment', icon: 'ico_st_burn',   desc: '行動開始時に炎属性の継続ダメージ' },
    freeze:   { id: 'freeze',   name: '凍結',     kind: 'ailment', icon: 'ico_st_freeze', desc: '行動ゲージの進行速度を35%低下' },
    stun:     { id: 'stun',     name: '気絶',     kind: 'ailment', icon: 'ico_st_stun',   desc: '1回の行動をスキップする' }
  };

  const WORLD_THEMES = {
    academy: { id: 'academy', name: '蒼穹の魔法学園都市', bg: 'bg_academy', frame: 'frame_academy' },
    cyber:   { id: 'cyber',   name: 'ネオン・サイバー街', bg: 'bg_cyber',   frame: 'frame_cyber'   },
    frost:   { id: 'frost',   name: '氷晶の精霊渓谷',     bg: 'bg_frost',   frame: 'frame_frost'   },
    dock:    { id: 'dock',    name: '鋼鉄の機甲ドック',   bg: 'bg_dock',    frame: 'frame_dock'    },
    orbital: { id: 'orbital', name: '星間軌道スターゲート', bg: 'bg_orbital', frame: 'frame_orbital' },
    temple:  { id: 'temple',  name: '星界の境界神殿',     bg: 'bg_temple',  frame: 'frame_temple'  },
    arena:   { id: 'arena',   name: '大闘技場コロッセオ', bg: 'bg_arena',   frame: 'frame_arena'   },
    raid:    { id: 'raid',    name: '災厄の紅蓮火山域',   bg: 'bg_raid_wb', frame: 'frame_raid'    }
  };

  function indexMap(arr) {
    const m = Object.create(null);
    for (let i = 0; i < arr.length; i++) m[arr[i].id] = arr[i];
    return m;
  }

  function elemMult(atkEl, defEl) {
    const a = ELEMENT_MAP[atkEl];
    if (!a || !defEl) return 1.0;
    if (a.strong === defEl) return 1.35;
    if (a.weak === defEl && atkEl !== defEl) return 0.78;
    return 1.0;
  }

  const RARITY_MAP = indexMap(RARITIES);
  const ELEMENT_MAP = indexMap(ELEMENTS);
  const RACE_MAP = indexMap(RACES);
  const CLASS_MAP = indexMap(CLASSES);
  const GEAR_TIER_MAP = indexMap(GEAR_TIERS);
  const GEAR_SLOT_MAP = indexMap(GEAR_SLOTS);

  G.CONST = {
    MAX_LV: 100,
    MAX_BP: 7,
    MAX_AWAKEN: 10,
    RARITIES, RARITY_MAP,
    ELEMENTS, ELEMENT_MAP,
    RACES, RACE_MAP,
    CLASSES, CLASS_MAP,
    GEAR_TIERS, GEAR_TIER_MAP,
    GEAR_SLOTS, GEAR_SLOT_MAP,
    STATUS_DEFS,
    WORLD_THEMES,
    elemMult
  };
})(window.G = window.G || {});
