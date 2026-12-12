'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Equipment Sets across all 5 categories:
  // 一般 (6 area sets) / イベント (3 event sets) / レイド (6 element raid sets) / 闘技場 (2 sets) / ワールドボス (1 apex set)
  // Every item has 4 Option Slots prepared in data schema (options: [null, null, null, null]) — UI displays clean empty frames!
  const SET_DEFS = [
    // === 一般装備 (dropOrder 1..6 matching Area 1..6) ===
    { id:'set_a1', name:'翠風旅団',   category:'一般', catKey:'gen', dropOrder:1, areaLabel:'エリア1',
      set2:{ spd:0.10, desc:'速度+10%' }, set4:{ patk:0.12, matk:0.12, spd:0.08, desc:'物攻・魔攻+12%・速度+8%' },
      baseStats:{ weapon:{patk:34,matk:30,spd:4}, armor:{hp:150,pdef:24,mdef:18}, sub:{hp:90,pdef:16,mdef:16}, acc:{spd:10,luck:14} } },
    { id:'set_a2', name:'緋灯社守',   category:'一般', catKey:'gen', dropOrder:2, areaLabel:'エリア2',
      set2:{ patk:0.12, desc:'物攻+12%' }, set4:{ patk:0.14, hp:0.12, luck:0.10, desc:'物攻+14%・HP+12%・運+10%' },
      baseStats:{ weapon:{patk:44,matk:34,luck:6}, armor:{hp:195,pdef:30,mdef:24}, sub:{hp:115,pdef:22,mdef:20}, acc:{patk:14,luck:18} } },
    { id:'set_a3', name:'蒼淵珊瑚',   category:'一般', catKey:'gen', dropOrder:3, areaLabel:'エリア3',
      set2:{ matk:0.12, desc:'魔攻+12%' }, set4:{ matk:0.16, mdef:0.16, desc:'魔攻+16%・魔防+16%' },
      baseStats:{ weapon:{patk:38,matk:54,mdef:6}, armor:{hp:235,pdef:32,mdef:36}, sub:{hp:140,pdef:24,mdef:28}, acc:{matk:18,mdef:14} } },
    { id:'set_a4', name:'霓虹機装',   category:'一般', catKey:'gen', dropOrder:4, areaLabel:'エリア4',
      set2:{ luck:0.15, desc:'運+15%' }, set4:{ patk:0.16, matk:0.16, spd:0.12, desc:'物攻・魔攻+16%・速度+12%' },
      baseStats:{ weapon:{patk:60,matk:58,spd:8}, armor:{hp:275,pdef:40,mdef:38}, sub:{hp:165,pdef:30,mdef:28}, acc:{spd:14,luck:24} } },
    { id:'set_a5', name:'星環軌道',   category:'一般', catKey:'gen', dropOrder:5, areaLabel:'エリア5',
      set2:{ pdef:0.14, mdef:0.14, desc:'物防・魔防+14%' }, set4:{ hp:0.18, breakMult:0.20, desc:'HP+18%・BREAK削り+20%' },
      baseStats:{ weapon:{patk:68,matk:66,pdef:8}, armor:{hp:340,pdef:50,mdef:46}, sub:{hp:205,pdef:38,mdef:34}, acc:{hp:120,pdef:18,mdef:18} } },
    { id:'set_a6', name:'白夜聖典',   category:'一般', catKey:'gen', dropOrder:6, areaLabel:'エリア6',
      set2:{ hp:0.14, matk:0.10, desc:'HP+14%・魔攻+10%' }, set4:{ patk:0.18, matk:0.18, spd:0.12, desc:'物攻・魔攻+18%・速度+12%' },
      baseStats:{ weapon:{patk:78,matk:80,luck:10}, armor:{hp:390,pdef:56,mdef:58}, sub:{hp:235,pdef:42,mdef:44}, acc:{patk:20,matk:20,spd:12} } },

    // === イベント装備 (dropOrder 11..13) ===
    { id:'set_ev1', name:'星祭燈籠',  category:'イベント', catKey:'evt', dropOrder:11, areaLabel:'星祭の異界市場',
      set2:{ spd:0.12, luck:0.12, desc:'速度+12%・運+12%' }, set4:{ patk:0.18, matk:0.18, startAtb:14, desc:'攻+18%・開幕ATB+14%' },
      baseStats:{ weapon:{patk:62,matk:62,spd:8}, armor:{hp:310,pdef:44,mdef:44}, sub:{hp:185,pdef:32,mdef:32}, acc:{spd:14,luck:22} } },
    { id:'set_ev2', name:'疾走機甲',  category:'イベント', catKey:'evt', dropOrder:12, areaLabel:'轟輪サーキット',
      set2:{ patk:0.15, desc:'物攻+15%' }, set4:{ patk:0.20, spd:0.16, desc:'物攻+20%・速度+16%' },
      baseStats:{ weapon:{patk:74,matk:48,spd:10}, armor:{hp:335,pdef:48,mdef:40}, sub:{hp:195,pdef:36,mdef:30}, acc:{patk:22,spd:16} } },
    { id:'set_ev3', name:'月影秘儀',  category:'イベント', catKey:'evt', dropOrder:13, areaLabel:'月白の幻宴',
      set2:{ matk:0.15, desc:'魔攻+15%' }, set4:{ matk:0.22, luck:0.16, desc:'魔攻+22%・運+16%' },
      baseStats:{ weapon:{patk:48,matk:76,luck:10}, armor:{hp:320,pdef:42,mdef:54}, sub:{hp:190,pdef:30,mdef:40}, acc:{matk:24,luck:22} } },

    // === レイド装備 (dropOrder 21..26 — 6 Elements!) ===
    { id:'set_r0', name:'暁竜焔装',   category:'レイド', catKey:'raid', dropOrder:21, areaLabel:'炎レイド',
      set2:{ patk:0.16, desc:'物攻+16%' }, set4:{ patk:0.22, critDmg:0.22, desc:'物攻+22%・会心倍率+22%' },
      baseStats:{ weapon:{patk:88,matk:54,luck:10}, armor:{hp:390,pdef:56,mdef:46}, sub:{hp:235,pdef:42,mdef:34}, acc:{patk:28,luck:20} } },
    { id:'set_r1', name:'深海王装',   category:'レイド', catKey:'raid', dropOrder:22, areaLabel:'水レイド',
      set2:{ matk:0.16, desc:'魔攻+16%' }, set4:{ matk:0.22, mdef:0.20, desc:'魔攻+22%・魔防+20%' },
      baseStats:{ weapon:{patk:54,matk:90,mdef:10}, armor:{hp:405,pdef:50,mdef:62}, sub:{hp:245,pdef:38,mdef:46}, acc:{matk:28,mdef:20} } },
    { id:'set_r2', name:'蒼鷲嵐装',   category:'レイド', catKey:'raid', dropOrder:23, areaLabel:'風レイド',
      set2:{ spd:0.16, desc:'速度+16%' }, set4:{ spd:0.18, luck:0.22, desc:'速度+18%・運+22%' },
      baseStats:{ weapon:{patk:82,matk:76,spd:14}, armor:{hp:365,pdef:48,mdef:48}, sub:{hp:220,pdef:36,mdef:36}, acc:{spd:20,luck:26} } },
    { id:'set_r3', name:'熾天聖装',   category:'レイド', catKey:'raid', dropOrder:24, areaLabel:'光レイド',
      set2:{ hp:0.18, desc:'HP+18%' }, set4:{ hp:0.20, healBonus:0.24, pdef:0.16, mdef:0.16, desc:'HP+20%・防御+16%・回復+24%' },
      baseStats:{ weapon:{patk:66,matk:84,hp:90}, armor:{hp:455,pdef:60,mdef:64}, sub:{hp:280,pdef:46,mdef:48}, acc:{hp:150,mdef:22} } },
    { id:'set_r4', name:'月后妖装',   category:'レイド', catKey:'raid', dropOrder:25, areaLabel:'闇レイド',
      set2:{ patk:0.12, matk:0.12, desc:'物攻・魔攻+12%' }, set4:{ patk:0.18, matk:0.18, statusDmg:0.24, desc:'攻+18%・状態異常特効+24%' },
      baseStats:{ weapon:{patk:84,matk:84,luck:12}, armor:{hp:380,pdef:52,mdef:56}, sub:{hp:230,pdef:38,mdef:42}, acc:{patk:20,matk:20,luck:22} } },
    { id:'set_r5', name:'軌道神装',   category:'レイド', catKey:'raid', dropOrder:26, areaLabel:'無レイド',
      set2:{ pdef:0.18, mdef:0.18, desc:'物防・魔防+18%' }, set4:{ hp:0.22, breakMult:0.28, desc:'HP+22%・BREAK削り+28%' },
      baseStats:{ weapon:{patk:80,matk:80,pdef:12}, armor:{hp:470,pdef:68,mdef:62}, sub:{hp:290,pdef:50,mdef:46}, acc:{hp:160,pdef:24} } },

    // === 闘技場装備 (dropOrder 31..32) ===
    { id:'set_ar1', name:'烈砂演武',  category:'闘技場', catKey:'arena', dropOrder:31, areaLabel:'闘技場',
      set2:{ startAtb:14, desc:'開幕ATB+14%' }, set4:{ patk:0.20, matk:0.20, spd:0.14, desc:'攻+20%・速度+14%' },
      baseStats:{ weapon:{patk:84,matk:82,spd:10}, armor:{hp:395,pdef:56,mdef:54}, sub:{hp:240,pdef:42,mdef:40}, acc:{spd:18,luck:24} } },
    { id:'set_ar2', name:'覇者闘装',  category:'闘技場', catKey:'arena', dropOrder:32, areaLabel:'闘技場・極',
      set2:{ luck:0.18, desc:'運+18%' }, set4:{ patk:0.22, matk:0.22, critDmg:0.24, desc:'攻+22%・会心倍率+24%' },
      baseStats:{ weapon:{patk:94,matk:92,luck:14}, armor:{hp:430,pdef:60,mdef:58}, sub:{hp:260,pdef:44,mdef:42}, acc:{patk:24,matk:24,luck:24} } },

    // === ワールドボス装備 (dropOrder 41) ===
    { id:'set_wb1', name:'境界終端',  category:'ワールドボス', catKey:'wb', dropOrder:41, areaLabel:'ワールドボス',
      set2:{ hp:0.16, patk:0.16, matk:0.16, desc:'HP・物攻・魔攻+16%' },
      set4:{ patk:0.24, matk:0.24, spd:0.16, breakMult:0.25, desc:'攻+24%・速度+16%・BREAK+25%' },
      baseStats:{ weapon:{patk:106,matk:106,spd:12,luck:12}, armor:{hp:520,pdef:72,mdef:72}, sub:{hp:320,pdef:54,mdef:54}, acc:{patk:28,matk:28,spd:18,luck:24} } }
  ];

  const SLOT_SUFFIX = {
    weapon: ['の刃', 'の戦具'],
    armor:  ['の鎧', 'の外套'],
    sub:    ['の小手', 'の護具'],
    acc:    ['の首飾', 'の指輪']
  };

  const TEMPLATES = [];
  const TEMPLATE_MAP = {};
  const SET_MAP = {};

  SET_DEFS.forEach((sd, idx) => {
    SET_MAP[sd.id] = sd;
    G.Const.GEAR_SLOT_KEYS.forEach((slotKey, si) => {
      const slotName = G.Const.GEAR_SLOTS[si];
      const suffix = SLOT_SUFFIX[slotKey][idx % 2];
      const tpl = {
        templateId: sd.id + '_' + slotKey,
        setId: sd.id,
        setName: sd.name,
        name: sd.name + suffix,
        category: sd.category,
        catKey: sd.catKey,
        slot: slotName,
        slotKey,
        icon: 'eq_' + slotKey + '_' + sd.catKey,
        dropOrder: sd.dropOrder,
        areaLabel: sd.areaLabel,
        baseStats: sd.baseStats[slotKey]
      };
      TEMPLATES.push(tpl);
      TEMPLATE_MAP[tpl.templateId] = tpl;
    });
  });

  // Roll a concrete equipment instance (Rarity IS the quality; 4 option slots prepared empty!)
  function createGearInstance(templateId, rarity, uid) {
    const tpl = TEMPLATE_MAP[templateId];
    if (!tpl) return null;
    const r = G.Const.RARITY_IDX[rarity] !== undefined ? rarity : 'N';
    const mult = G.Const.GEAR_RARITY_MULT[r];
    const stats = {};
    const keys = Object.keys(tpl.baseStats);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      stats[k] = Math.max(1, Math.round(tpl.baseStats[k] * mult));
    }
    return {
      uid: uid || ('g_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 7)),
      templateId: tpl.templateId,
      setId: tpl.setId,
      setName: tpl.setName,
      name: tpl.name,
      category: tpl.category,
      catKey: tpl.catKey,
      slot: tpl.slot,
      slotKey: tpl.slotKey,
      icon: tpl.icon,
      rarity: r,
      dropOrder: tpl.dropOrder,
      areaLabel: tpl.areaLabel,
      stats,
      // 4 Option slots prepared in schema (intentionally empty until future option forge)
      options: [null, null, null, null],
      locked: false
    };
  }

  // Strictly sorted codex template list
  const SORTED_TEMPLATES = TEMPLATES.slice().sort((a, b) => {
    const cd = G.Const.GEAR_CAT_IDX[a.category] - G.Const.GEAR_CAT_IDX[b.category];
    if (cd !== 0) return cd;
    const sd = G.Const.GEAR_SLOT_IDX[a.slot] - G.Const.GEAR_SLOT_IDX[b.slot];
    if (sd !== 0) return sd;
    return a.dropOrder - b.dropOrder;
  });

  G.GearData = {
    SET_DEFS,
    SET_MAP,
    TEMPLATES,
    TEMPLATE_MAP,
    SORTED_TEMPLATES,
    createGearInstance
  };
})(window.GAME);
