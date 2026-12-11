(function (G) {
  'use strict';

  // ===========================================================================
  // SET EFFECTS (2-Piece & 4-Piece Bonuses across all 5 Equipment Tiers!)
  // ===========================================================================
  const GEAR_SETS = [
    {
      id: 'set_academy', name: '白亜魔導セット', tier: 'normal',
      p2: { label: '2部位: 魔力+12%', stat: 'magPct', val: 0.12 },
      p4: { label: '4部位: HP+12%・魔力+18%', stat: 'magPct', val: 0.18, stat2: 'hpPct', val2: 0.12 }
    },
    {
      id: 'set_cyber', name: '電脳疾走セット', tier: 'normal',
      p2: { label: '2部位: 速度+10%', stat: 'spdPct', val: 0.10 },
      p4: { label: '4部位: 攻撃+15%・速度+14%', stat: 'spdPct', val: 0.14, stat2: 'atkPct', val2: 0.15 }
    },
    {
      id: 'set_frost', name: '氷結守護セット', tier: 'normal',
      p2: { label: '2部位: 魔防+15%', stat: 'mdefPct', val: 0.15 },
      p4: { label: '4部位: 防御+16%・HP+14%', stat: 'defPct', val: 0.16, stat2: 'hpPct', val2: 0.14 }
    },
    {
      id: 'set_dock', name: '重鋼重装セット', tier: 'normal',
      p2: { label: '2部位: 防御+15%', stat: 'defPct', val: 0.15 },
      p4: { label: '4部位: HP+18%・攻撃+12%', stat: 'hpPct', val: 0.18, stat2: 'atkPct', val2: 0.12 }
    },
    {
      id: 'set_orbital', name: '軌道制圧セット', tier: 'normal',
      p2: { label: '2部位: 攻撃+14%', stat: 'atkPct', val: 0.14 },
      p4: { label: '4部位: 攻撃+18%・速度+10%', stat: 'atkPct', val: 0.18, stat2: 'spdPct', val2: 0.10 }
    },
    {
      id: 'set_temple', name: '境界聖域セット', tier: 'normal',
      p2: { label: '2部位: HP+14%', stat: 'hpPct', val: 0.14 },
      p4: { label: '4部位: 攻撃+14%・魔力+14%', stat: 'atkPct', val: 0.14, stat2: 'magPct', val2: 0.14 }
    },
    {
      id: 'set_event', name: '祭典祝賀セット', tier: 'event',
      p2: { label: '2部位: 攻撃+12%・魔力+12%', stat: 'atkPct', val: 0.12, stat2: 'magPct', val2: 0.12 },
      p4: { label: '4部位: 全能力+14%', stat: 'allPct', val: 0.14 }
    },
    {
      id: 'set_raid', name: '災竜討伐セット', tier: 'raid',
      p2: { label: '2部位: 攻撃+18%', stat: 'atkPct', val: 0.18 },
      p4: { label: '4部位: 攻撃+22%・魔力+22%', stat: 'atkPct', val: 0.22, stat2: 'magPct', val2: 0.22 }
    },
    {
      id: 'set_arena', name: '闘技覇者セット', tier: 'arena',
      p2: { label: '2部位: 速度+14%', stat: 'spdPct', val: 0.14 },
      p4: { label: '4部位: 速度+18%・HP+18%', stat: 'spdPct', val: 0.18, stat2: 'hpPct', val2: 0.18 }
    },
    {
      id: 'set_wb', name: '巨神核装セット', tier: 'wb',
      p2: { label: '2部位: 全能力+12%', stat: 'allPct', val: 0.12 },
      p4: { label: '4部位: 全能力+24%', stat: 'allPct', val: 0.24 }
    }
  ];

  const GEAR_SET_MAP = Object.create(null);
  for (let i = 0; i < GEAR_SETS.length; i++) GEAR_SET_MAP[GEAR_SETS[i].id] = GEAR_SETS[i];

  // ===========================================================================
  // EQUIPMENT TEMPLATES (5 Tiers x 4 Slots — dropAreaOrder enforces exact sort!)
  // ===========================================================================
  function eq(id, name, tier, slot, setId, dropAreaOrder, dropLabel, stats) {
    return { id, name, tier, slot, setId, dropAreaOrder, dropLabel, stats };
  }

  const GEAR_TEMPLATES = [
    // Normal Gear: Areas 1..6 (dropAreaOrder 1..6)
    eq('eq_a1_weapon', '白亜の魔導剣',     'normal', 'weapon',     'set_academy', 1, '第1領域', { atk: 34, mag: 42 }),
    eq('eq_a1_main',   '白亜の学院外套',   'normal', 'main_armor', 'set_academy', 1, '第1領域', { hp: 160, def: 24, mdef: 32 }),
    eq('eq_a1_sub',    '白亜の刻印盾',     'normal', 'sub_armor',  'set_academy', 1, '第1領域', { hp: 110, def: 22, mdef: 26 }),
    eq('eq_a1_acc',    '白亜の銀腕輪',     'normal', 'accessory',  'set_academy', 1, '第1領域', { mag: 24, spd: 8 }),

    eq('eq_a2_weapon', '電脳高周波刀',     'normal', 'weapon',     'set_cyber',   2, '第2領域', { atk: 54, spd: 8 }),
    eq('eq_a2_main',   '夜霧の強化上衣',   'normal', 'main_armor', 'set_cyber',   2, '第2領域', { hp: 220, def: 34, spd: 6 }),
    eq('eq_a2_sub',    '防壁ユニット盾',   'normal', 'sub_armor',  'set_cyber',   2, '第2領域', { hp: 160, def: 28, mdef: 28 }),
    eq('eq_a2_acc',    '高速演算素子',     'normal', 'accessory',  'set_cyber',   2, '第2領域', { atk: 24, spd: 14 }),

    eq('eq_a3_weapon', '氷花の精霊杖',     'normal', 'weapon',     'set_frost',   3, '第3領域', { atk: 44, mag: 68 }),
    eq('eq_a3_main',   '氷精の銀鎧',       'normal', 'main_armor', 'set_frost',   3, '第3領域', { hp: 290, def: 44, mdef: 52 }),
    eq('eq_a3_sub',    '氷結結晶盾',       'normal', 'sub_armor',  'set_frost',   3, '第3領域', { hp: 210, def: 36, mdef: 44 }),
    eq('eq_a3_acc',    '永久氷の護符',     'normal', 'accessory',  'set_frost',   3, '第3領域', { hp: 180, mdef: 34 }),

    eq('eq_a4_weapon', '重鋼パイル槍',     'normal', 'weapon',     'set_dock',    4, '第4領域', { atk: 84, def: 16 }),
    eq('eq_a4_main',   '機甲重装鎧',       'normal', 'main_armor', 'set_dock',    4, '第4領域', { hp: 380, def: 62, mdef: 42 }),
    eq('eq_a4_sub',    '装甲隔壁盾',       'normal', 'sub_armor',  'set_dock',    4, '第4領域', { hp: 270, def: 52, mdef: 36 }),
    eq('eq_a4_acc',    '補助動力炉',       'normal', 'accessory',  'set_dock',    4, '第4領域', { hp: 240, atk: 34 }),

    eq('eq_a5_weapon', '軌道荷電大剣',     'normal', 'weapon',     'set_orbital', 5, '第5領域', { atk: 106, mag: 82 }),
    eq('eq_a5_main',   '軌道飛行服',       'normal', 'main_armor', 'set_orbital', 5, '第5領域', { hp: 460, def: 68, mdef: 68 }),
    eq('eq_a5_sub',    '磁場防壁発生器',   'normal', 'sub_armor',  'set_orbital', 5, '第5領域', { hp: 330, def: 54, mdef: 58 }),
    eq('eq_a5_acc',    '噴射推進靴',       'normal', 'accessory',  'set_orbital', 5, '第5領域', { atk: 42, spd: 18 }),

    eq('eq_a6_weapon', '境界の古神剣',     'normal', 'weapon',     'set_temple',  6, '第6領域', { atk: 124, mag: 124 }),
    eq('eq_a6_main',   '古神殿の聖衣',     'normal', 'main_armor', 'set_temple',  6, '第6領域', { hp: 560, def: 82, mdef: 86 }),
    eq('eq_a6_sub',    '神殿の輝紋盾',     'normal', 'sub_armor',  'set_temple',  6, '第6領域', { hp: 400, def: 66, mdef: 70 }),
    eq('eq_a6_acc',    '境界の宝珠',       'normal', 'accessory',  'set_temple',  6, '第6領域', { atk: 44, mag: 44, spd: 14 }),

    // Event Gear (dropAreaOrder 10)
    eq('eq_ev_weapon', '祝祭の魔導剣',     'event', 'weapon',     'set_event', 10, 'イベント領域', { atk: 88, mag: 88, spd: 8 }),
    eq('eq_ev_main',   '祝祭の礼装',       'event', 'main_armor', 'set_event', 10, 'イベント領域', { hp: 380, def: 58, mdef: 58 }),
    eq('eq_ev_sub',    '祝祭の魔導盾',     'event', 'sub_armor',  'set_event', 10, 'イベント領域', { hp: 280, def: 48, mdef: 48 }),
    eq('eq_ev_acc',    '祝祭の輝章',       'event', 'accessory',  'set_event', 10, 'イベント領域', { atk: 36, mag: 36, spd: 12 }),

    // Raid Gear (dropAreaOrder 20)
    eq('eq_rd_weapon', '災竜の覇牙剣',     'raid', 'weapon',     'set_raid', 20, 'レイド討伐', { atk: 136, mag: 122 }),
    eq('eq_rd_main',   '災竜鱗の覇鎧',     'raid', 'main_armor', 'set_raid', 20, 'レイド討伐', { hp: 580, def: 86, mdef: 82 }),
    eq('eq_rd_sub',    '災竜翼の護盾',     'raid', 'sub_armor',  'set_raid', 20, 'レイド討伐', { hp: 420, def: 72, mdef: 68 }),
    eq('eq_rd_acc',    '災竜核の首飾り',   'raid', 'accessory',  'set_raid', 20, 'レイド討伐', { atk: 54, mag: 54 }),

    // Arena Gear (dropAreaOrder 30)
    eq('eq_ar_weapon', '王都覇者の長槍',   'arena', 'weapon',     'set_arena', 30, '大闘技場', { atk: 118, spd: 16 }),
    eq('eq_ar_main',   '覇者の紅金鎧',     'arena', 'main_armor', 'set_arena', 30, '大闘技場', { hp: 520, def: 76, spd: 10 }),
    eq('eq_ar_sub',    '闘技王の円盾',     'arena', 'sub_armor',  'set_arena', 30, '大闘技場', { hp: 360, def: 62, mdef: 62 }),
    eq('eq_ar_acc',    '栄光の月桂冠',     'arena', 'accessory',  'set_arena', 30, '大闘技場', { hp: 260, spd: 22 }),

    // World Boss Gear (dropAreaOrder 40)
    eq('eq_wb_weapon', '巨神核の大剣',     'wb', 'weapon',     'set_wb', 40, 'ワールドボス', { atk: 158, mag: 158, spd: 14 }),
    eq('eq_wb_main',   '巨神外殻の重鎧',   'wb', 'main_armor', 'set_wb', 40, 'ワールドボス', { hp: 700, def: 102, mdef: 102 }),
    eq('eq_wb_sub',    '巨神の重壁盾',     'wb', 'sub_armor',  'set_wb', 40, 'ワールドボス', { hp: 500, def: 84, mdef: 84 }),
    eq('eq_wb_acc',    '原初核の指輪',     'wb', 'accessory',  'set_wb', 40, 'ワールドボス', { hp: 320, atk: 62, mag: 62, spd: 18 })
  ];

  const GEAR_TEMPLATE_MAP = Object.create(null);
  for (let i = 0; i < GEAR_TEMPLATES.length; i++) GEAR_TEMPLATE_MAP[GEAR_TEMPLATES[i].id] = GEAR_TEMPLATES[i];

  // ===========================================================================
  // PARTY SYNERGIES (Reward creative formations across elements, races, classes!)
  // ===========================================================================
  const SYNERGIES = [
    {
      id: 'syn_elem_duo', name: '同属性共鳴',
      condText: '同じ属性を2体以上編成',
      effectText: '全体の攻撃・魔力+10%',
      bonus: { atkPct: 0.10, magPct: 0.10 },
      check: function (chars) {
        const c = Object.create(null);
        for (let i = 0; i < chars.length; i++) {
          const k = chars[i].element;
          c[k] = (c[k] || 0) + 1;
          if (c[k] >= 2) return true;
        }
        return false;
      }
    },
    {
      id: 'syn_elem_quad', name: '極属性統一',
      condText: '同じ属性を4体以上編成',
      effectText: '全体の攻撃・魔力+22%・HP+12%',
      bonus: { atkPct: 0.22, magPct: 0.22, hpPct: 0.12 },
      check: function (chars) {
        const c = Object.create(null);
        for (let i = 0; i < chars.length; i++) {
          const k = chars[i].element;
          c[k] = (c[k] || 0) + 1;
          if (c[k] >= 4) return true;
        }
        return false;
      }
    },
    {
      id: 'syn_rainbow', name: '四彩調和陣',
      condText: '異なる4属性以上を編成',
      effectText: '全体の全能力+12%',
      bonus: { atkPct: 0.12, magPct: 0.12, defPct: 0.12, mdefPct: 0.12, hpPct: 0.12, spdPct: 0.08 },
      check: function (chars) {
        const s = Object.create(null);
        let n = 0;
        for (let i = 0; i < chars.length; i++) {
          if (!s[chars[i].element]) { s[chars[i].element] = 1; n++; }
        }
        return n >= 4;
      }
    },
    {
      id: 'syn_race_bond', name: '種族の絆',
      condText: '同じ種族を2体以上編成',
      effectText: '全体のHP+14%・防御+10%',
      bonus: { hpPct: 0.14, defPct: 0.10, mdefPct: 0.10 },
      check: function (chars) {
        const c = Object.create(null);
        for (let i = 0; i < chars.length; i++) {
          const k = chars[i].race;
          c[k] = (c[k] || 0) + 1;
          if (c[k] >= 2) return true;
        }
        return false;
      }
    },
    {
      id: 'syn_vanguard', name: '鉄壁守護陣',
      condText: 'ナイト＋プリーストを編成',
      effectText: '全体の防御・魔防+16%・HP+12%',
      bonus: { defPct: 0.16, mdefPct: 0.16, hpPct: 0.12 },
      check: function (chars) {
        let kn = false, pr = false;
        for (let i = 0; i < chars.length; i++) {
          if (chars[i].cls === 'knight') kn = true;
          if (chars[i].cls === 'priest') pr = true;
        }
        return kn && pr;
      }
    },
    {
      id: 'syn_blitz', name: '迅雷連撃陣',
      condText: 'アサシン・アーチャー・メカニックから2体以上',
      effectText: '全体の速度+14%・攻撃+10%',
      bonus: { spdPct: 0.14, atkPct: 0.10 },
      check: function (chars) {
        let n = 0;
        for (let i = 0; i < chars.length; i++) {
          const cl = chars[i].cls;
          if (cl === 'assassin' || cl === 'archer' || cl === 'mechanic') n++;
        }
        return n >= 2;
      }
    },
    {
      id: 'syn_arcane', name: '賢者魔導陣',
      condText: 'ウィザードまたはプリーストを2体以上',
      effectText: '全体の魔力+18%・魔防+12%',
      bonus: { magPct: 0.18, mdefPct: 0.12 },
      check: function (chars) {
        let n = 0;
        for (let i = 0; i < chars.length; i++) {
          if (chars[i].cls === 'wizard' || chars[i].cls === 'priest') n++;
        }
        return n >= 2;
      }
    },
    {
      id: 'syn_warband', name: '覇道突撃陣',
      condText: 'ウォリアーまたはメカニックを2体以上',
      effectText: '全体の攻撃+18%・HP+10%',
      bonus: { atkPct: 0.18, hpPct: 0.10 },
      check: function (chars) {
        let n = 0;
        for (let i = 0; i < chars.length; i++) {
          if (chars[i].cls === 'warrior' || chars[i].cls === 'mechanic') n++;
        }
        return n >= 2;
      }
    }
  ];

  G.GEAR_SETS = GEAR_SETS;
  G.GEAR_SET_MAP = GEAR_SET_MAP;
  G.GEAR_TEMPLATES = GEAR_TEMPLATES;
  G.GEAR_TEMPLATE_MAP = GEAR_TEMPLATE_MAP;
  G.SYNERGIES = SYNERGIES;
})(window.G = window.G || {});
