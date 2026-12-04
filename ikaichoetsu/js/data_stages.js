/* 異界超越 — 全ステージ・陣形（5人10種＋総力戦9人4種）・ショップ・交換所・報酬定義
   ※ 最初から全コンテンツ解放！ 無限系なし（塔は有限30階・レイドは4×3段階・闘技場12戦・通常32戦・総力戦3ボス） */
'use strict';

window.IC = window.IC || {};

window.IC.Stages = (function () {
  // 3列×3行（cell 0..8: 0,1,2=上段 [後0,中1,前2] / 3,4,5=中段 [後3,中4,前5] / 6,7,8=下段 [後6,中7,前8]）
  // 味方側は col 2 = 前衛（敵に近い）、col 1 = 中衛、col 0 = 後衛！
  const FORMATIONS_5 = [
    { id: 'f_bal',    name: '白鉄標準陣', unlock: '初期', cost: 0, cur: 'gold',
      desc: '前2・中1・後2の安定した基本陣形。',
      slots: [
        { cell: 2, label: '防+12%', eff: { defPct: 0.12 } },
        { cell: 8, label: '防+12%', eff: { defPct: 0.12 } },
        { cell: 4, label: '全+6%',  eff: { atkPct: 0.06, matkPct: 0.06, hpPct: 0.06 } },
        { cell: 0, label: '攻+10%', eff: { atkPct: 0.10, matkPct: 0.10 } },
        { cell: 6, label: '癒+12%', eff: { healPct: 0.12, mdefPct: 0.08 } }
      ]
    },
    { id: 'f_spear',  name: '楔の突撃陣', unlock: '初期', cost: 0, cur: 'gold',
      desc: '先頭1人で受け、斜め後方の4人で一気に押し切る。',
      slots: [
        { cell: 5, label: 'HP+18%', eff: { hpPct: 0.18, defPct: 0.15 } },
        { cell: 1, label: '物+15%', eff: { atkPct: 0.15 } },
        { cell: 7, label: '物+15%', eff: { atkPct: 0.15 } },
        { cell: 0, label: '速+10%', eff: { spdPct: 0.10, crit: 5 } },
        { cell: 6, label: '魔+12%', eff: { matkPct: 0.12 } }
      ]
    },
    { id: 'f_wall',   name: '三盾の城壁陣', unlock: '初期', cost: 0, cur: 'gold',
      desc: '前列3人を厚く固め、後列2人の魔導・回復を護る。',
      slots: [
        { cell: 2, label: '防+16%', eff: { defPct: 0.16, hpPct: 0.08 } },
        { cell: 5, label: '被-10%', eff: { dr: 0.10, defPct: 0.12 } },
        { cell: 8, label: '防+16%', eff: { defPct: 0.16, hpPct: 0.08 } },
        { cell: 0, label: '魔+18%', eff: { matkPct: 0.18 } },
        { cell: 6, label: '癒+18%', eff: { healPct: 0.18 } }
      ]
    },
    { id: 'f_crane',  name: '鶴翼の包囲陣', unlock: 'ショップ', cost: 750, cur: 'gold',
      desc: '上下の翼を伸ばし範囲攻撃を避けつつ火力を高める。',
      slots: [
        { cell: 2, label: '会+10%', eff: { crit: 10, atkPct: 0.10 } },
        { cell: 8, label: '会+10%', eff: { crit: 10, atkPct: 0.10 } },
        { cell: 1, label: '魔+14%', eff: { matkPct: 0.14 } },
        { cell: 7, label: '魔+14%', eff: { matkPct: 0.14 } },
        { cell: 3, label: '速+14%', eff: { spdPct: 0.14, healPct: 0.10 } }
      ]
    },
    { id: 'f_gale',   name: '疾風縦列陣', unlock: 'ショップ', cost: 1100, cur: 'gold',
      desc: '全体速度を押し上げ、先手CCと速攻を狙う。',
      slots: [
        { cell: 2, label: '速+15%', eff: { spdPct: 0.15, evade: 6 } },
        { cell: 4, label: '速+15%', eff: { spdPct: 0.15, atkPct: 0.10 } },
        { cell: 7, label: '速+12%', eff: { spdPct: 0.12, matkPct: 0.10 } },
        { cell: 0, label: '会+12%', eff: { crit: 12, spdPct: 0.10 } },
        { cell: 3, label: 'CC+14%', eff: { ccAcc: 14, spdPct: 0.10 } }
      ]
    },
    { id: 'f_sage',   name: '星詠の五芒陣', unlock: 'ショップ', cost: 1500, cur: 'gold',
      desc: '魔法火力と魔防を大幅強化。術士中心編成向き。',
      slots: [
        { cell: 5, label: '魔防+22%', eff: { mdefPct: 0.22, hpPct: 0.12 } },
        { cell: 1, label: '魔+18%',   eff: { matkPct: 0.18 } },
        { cell: 7, label: '魔+18%',   eff: { matkPct: 0.18 } },
        { cell: 0, label: '魔+15%',   eff: { matkPct: 0.15, ccAcc: 10 } },
        { cell: 6, label: '癒+20%',   eff: { healPct: 0.20, mdefPct: 0.10 } }
      ]
    },
    { id: 'f_cross',  name: '朱鳥の十字陣', unlock: '交換所(闘技)', cost: 35, cur: 'arena',
      desc: '中央の要が全員を支え、四方が高会心で切り込む。',
      slots: [
        { cell: 4, label: '被-14%', eff: { dr: 0.14, hpPct: 0.18 } },
        { cell: 1, label: '攻+16%', eff: { atkPct: 0.16, crit: 6 } },
        { cell: 7, label: '攻+16%', eff: { atkPct: 0.16, crit: 6 } },
        { cell: 5, label: '反撃',   eff: { defPct: 0.14, atkPct: 0.12 } },
        { cell: 3, label: '癒+18%', eff: { healPct: 0.18, matkPct: 0.12 } }
      ]
    },
    { id: 'f_spire',  name: '尖塔の楔盾陣', unlock: '交換所(尖塔)', cost: 40, cur: 'tower',
      desc: '状態異常命中と耐性を両立し、難所突破に適する。',
      slots: [
        { cell: 2, label: '耐+20%', eff: { ccRes: 20, defPct: 0.16 } },
        { cell: 5, label: '耐+20%', eff: { ccRes: 20, mdefPct: 0.16 } },
        { cell: 1, label: 'CC+18%', eff: { ccAcc: 18, matkPct: 0.10 } },
        { cell: 7, label: 'CC+18%', eff: { ccAcc: 18, atkPct: 0.10 } },
        { cell: 6, label: '癒+16%', eff: { healPct: 0.16, ccRes: 20 } }
      ]
    },
    { id: 'f_hunter', name: '巨獣討伐陣', unlock: '交換所(討伐)', cost: 35, cur: 'raid',
      desc: 'ブレイク火力と単体貫通に特化したレイド向け散開陣。',
      slots: [
        { cell: 2, label: 'HP+22%', eff: { hpPct: 0.22, dr: 0.10 } },
        { cell: 4, label: '破+20%', eff: { breakDmg: 0.20, atkPct: 0.12 } },
        { cell: 8, label: '破+20%', eff: { breakDmg: 0.20, defPct: 0.10 } },
        { cell: 0, label: '貫+12%', eff: { pierce: 0.12, atkPct: 0.12, matkPct: 0.12 } },
        { cell: 6, label: '癒+20%', eff: { healPct: 0.20, spdPct: 0.08 } }
      ]
    },
    { id: 'f_ring',   name: '円環超越陣', unlock: '交換所(古鉄)', cost: 55, cur: 'iron',
      desc: '全配置に攻守の均衡恩恵を与える熟練陣形。',
      slots: [
        { cell: 5, label: '全+12%', eff: { hpPct: 0.14, defPct: 0.14, mdefPct: 0.14, atkPct: 0.10 } },
        { cell: 2, label: '全+12%', eff: { atkPct: 0.12, defPct: 0.12, spdPct: 0.08 } },
        { cell: 7, label: '全+12%', eff: { matkPct: 0.12, mdefPct: 0.12, crit: 8 } },
        { cell: 0, label: '攻+18%', eff: { atkPct: 0.18, matkPct: 0.18 } },
        { cell: 3, label: '癒+18%', eff: { healPct: 0.18, spdPct: 0.12 } }
      ]
    }
  ];

  // 総力戦用 9人全マス陣形（4種）
  const FORMATIONS_9 = [
    { id: 'f9_std', name: '九星均衡陣', unlock: '初期', cost: 0, cur: 'gold',
      desc: '前列3に防御、中列3に攻撃、後列3に魔攻・回復。',
      slots: [
        { cell: 0, label: '魔+12%', eff: { matkPct: 0.12 } }, { cell: 1, label: '攻+12%', eff: { atkPct: 0.12 } }, { cell: 2, label: '防+14%', eff: { defPct: 0.14 } },
        { cell: 3, label: '癒+14%', eff: { healPct: 0.14 } }, { cell: 4, label: '全+10%', eff: { atkPct: 0.10, matkPct: 0.10, hpPct: 0.10 } }, { cell: 5, label: 'HP+16%', eff: { hpPct: 0.16, dr: 0.08 } },
        { cell: 6, label: '魔+12%', eff: { matkPct: 0.12 } }, { cell: 7, label: '攻+12%', eff: { atkPct: 0.12 } }, { cell: 8, label: '防+14%', eff: { defPct: 0.14 } }
      ]
    },
    { id: 'f9_rush', name: '九閃速攻陣', unlock: 'ショップ', cost: 1600, cur: 'gold',
      desc: '全員の速度と会心を底上げし、速攻点と一撃点を伸ばす。',
      slots: Array.from({ length: 9 }, (_, c) => ({
        cell: c,
        label: c % 3 === 2 ? '速+10%' : '会+10%',
        eff: c % 3 === 2 ? { spdPct: 0.10, hpPct: 0.08 } : { crit: 10, atkPct: 0.10, matkPct: 0.10 }
      }))
    },
    { id: 'f9_break', name: '九界破城陣', unlock: '交換所(総力)', cost: 35, cur: 'total',
      desc: 'CC命中とブレイク与ダメを強化し戦術点を狙う。',
      slots: Array.from({ length: 9 }, (_, c) => ({
        cell: c,
        label: c % 3 === 0 ? 'CC+14%' : c % 3 === 1 ? '破+20%' : '防+14%',
        eff: c % 3 === 0 ? { ccAcc: 14, matkPct: 0.08 } : c % 3 === 1 ? { breakDmg: 0.20, atkPct: 0.10, matkPct: 0.10 } : { defPct: 0.14, hpPct: 0.12 }
      }))
    },
    { id: 'f9_fort', name: '九重鉄壁陣', unlock: '交換所(総力)', cost: 45, cur: 'total',
      desc: '被ダメ軽減と回復で堅守点と生存数を最大化。',
      slots: Array.from({ length: 9 }, (_, c) => ({
        cell: c,
        label: c % 3 === 0 ? '癒+16%' : '被-10%',
        eff: c % 3 === 0 ? { healPct: 0.16, mdefPct: 0.14 } : { dr: 0.10, hpPct: 0.14, defPct: 0.10 }
      }))
    }
  ];

  // 通常エリア：8異界 × 4話 = 32ステージ（第4話はボス戦＋仲間確定加入！）
  const STORY_AREAS = [
    { area: 1, realm: 'iron', name: '白鉄の城塞領', tier: 0, dropSets: ['iron', 'fang'], bossChar: 'c_baldo',
      stages: [
        { id: 'st_1_1', code: '1-1', name: '南門の石畳', scale: 0.94, hpMult: 1.56, atkMult: 0.94, gold: 145, iron: 2, enemies: [['e_guard',2],['e_hound',5],['e_cross',0]], drops: ['eq_iron_w','eq_iron_a'] },
        { id: 'st_1_2', code: '1-2', name: '見張り塔の下', scale: 1.00, hpMult: 1.58, atkMult: 1.00, gold: 160, iron: 2, enemies: [['e_guard',2],['e_lancer',8],['e_cross',0]], drops: ['eq_iron_w','eq_iron_a','eq_iron_c'] },
        { id: 'st_1_3', code: '1-3', name: '古びた練兵場', scale: 1.06, hpMult: 1.48, atkMult: 1.04, gold: 195, iron: 3, enemies: [['e_guard',2],['e_lancer',5],['e_hound',8],['e_cross',3]], drops: ['eq_iron_a','eq_iron_c','eq_fang_w','eq_fang_a'] },
        { id: 'st_1_4', code: '1-4', name: '鉄門の重騎士', scale: 1.00, gold: 280, iron: 5, isBoss: true, firstChar: 'c_baldo', enemies: [['b_a1',4],['e_guard',2],['e_cross',6]], drops: ['eq_iron_w','eq_iron_a','eq_iron_c','eq_fang_w','eq_fang_a','eq_fang_c'], tip: '防御が高い重騎士。物防低下や弱点突きで防護値(5)を削ろう。' }
      ]
    },
    { area: 2, realm: 'shrine', name: '朱鳥の社郷', tier: 0, dropSets: ['shrine', 'fang'], bossChar: 'c_mia',
      stages: [
        { id: 'st_2_1', code: '2-1', name: '千本鳥居の坂', scale: 0.96, gold: 220, iron: 3, enemies: [['e_oni',2],['e_shiki',0],['e_kitsune',6]], drops: ['eq_shrine_w','eq_shrine_a','eq_fang_w'] },
        { id: 'st_2_2', code: '2-2', name: '紅葉の沢橋', scale: 1.04, gold: 250, iron: 4, enemies: [['e_oni',2],['e_kappa',5],['e_kitsune',3]], drops: ['eq_shrine_w','eq_shrine_a','eq_shrine_c','eq_fang_a','eq_fang_c'] },
        { id: 'st_2_3', code: '2-3', name: '境内の石灯籠', scale: 1.12, gold: 285, iron: 4, enemies: [['e_oni',2],['e_oni',8],['e_kappa',4],['e_shiki',0]], drops: ['eq_shrine_w','eq_shrine_a','eq_shrine_c'] },
        { id: 'st_2_4', code: '2-4', name: '奥宮の九尾狐', scale: 1.00, gold: 380, iron: 7, isBoss: true, firstChar: 'c_mia', enemies: [['b_a2',4],['e_kitsune',0],['e_oni',8]], drops: ['eq_shrine_w','eq_shrine_a','eq_shrine_c'], tip: '炎属性の九尾狐（暗闇耐性80%）。水属性や回復役が頼りになる。' }
      ]
    },
    { area: 3, realm: 'steam', name: '歯車の蒼穹港', tier: 1, dropSets: ['steam', 'gale'], bossChar: 'c_brik',
      stages: [
        { id: 'st_3_1', code: '3-1', name: '第一乾ドック', scale: 0.98, gold: 300, iron: 5, enemies: [['e_trooper',2],['e_spider',5],['e_owl',0]], drops: ['eq_steam_w','eq_steam_a'] },
        { id: 'st_3_2', code: '3-2', name: '蒸気配管の橋', scale: 1.05, gold: 335, iron: 5, enemies: [['e_trooper',2],['e_crab',8],['e_spider',4],['e_owl',6]], drops: ['eq_steam_w','eq_steam_a','eq_steam_c'] },
        { id: 'st_3_3', code: '3-3', name: '時計塔の歯車室', scale: 1.12, gold: 375, iron: 6, enemies: [['e_trooper',5],['e_crab',2],['e_spider',7],['e_owl',0]], drops: ['eq_steam_a','eq_steam_c','eq_gale_w','eq_gale_a'] },
        { id: 'st_3_4', code: '3-4', name: '係留砲塔艦', scale: 1.00, gold: 490, iron: 9, isBoss: true, firstChar: 'c_brik', enemies: [['b_a3',4],['e_trooper',2],['e_owl',6]], drops: ['eq_steam_w','eq_steam_a','eq_steam_c','eq_gale_w','eq_gale_a','eq_gale_c'], tip: '水属性の重砲台（拘束80%耐性）。風属性の攻撃で防護値(7)を一気に削ろう。' }
      ]
    },
    { area: 4, realm: 'grove', name: '翠玉の常世森', tier: 1, dropSets: ['grove', 'gale'], bossChar: 'c_maeve',
      stages: [
        { id: 'st_4_1', code: '4-1', name: '苔むした小径', scale: 0.98, gold: 380, iron: 6, enemies: [['e_treant',5],['e_hornet',2],['e_sprite',0]], drops: ['eq_grove_w','eq_grove_a','eq_gale_w'] },
        { id: 'st_4_2', code: '4-2', name: '木漏れ日の泉', scale: 1.05, gold: 420, iron: 6, enemies: [['e_treant',2],['e_stag',8],['e_sprite',3],['e_hornet',6]], drops: ['eq_grove_w','eq_grove_a','eq_grove_c','eq_gale_a','eq_gale_c'] },
        { id: 'st_4_3', code: '4-3', name: '大樹の根回廊', scale: 1.12, gold: 465, iron: 7, enemies: [['e_treant',2],['e_treant',8],['e_stag',4],['e_sprite',0]], drops: ['eq_grove_w','eq_grove_a','eq_grove_c'] },
        { id: 'st_4_4', code: '4-4', name: '古樹の守り主', scale: 1.00, gold: 610, iron: 11, isBoss: true, firstChar: 'c_maeve', enemies: [['b_a4',4],['e_sprite',0],['e_hornet',8]], drops: ['eq_grove_w','eq_grove_a','eq_grove_c'], tip: '自然回復する風属性ボス（拘束無効）。炎属性と沈黙解除が有効。' }
      ]
    },
    { area: 5, realm: 'dune', name: '金砂の星詠都', tier: 2, dropSets: ['dune', 'tome'], bossChar: 'c_hibana',
      stages: [
        { id: 'st_5_1', code: '5-1', name: '隊商の乾き宿', scale: 0.96, gold: 470, iron: 7, enemies: [['e_dervish',2],['e_scorp',8],['e_jackal',5]], drops: ['eq_dune_w','eq_dune_a'] },
        { id: 'st_5_2', code: '5-2', name: '日時計の広場', scale: 1.03, gold: 520, iron: 8, enemies: [['e_dervish',2],['e_jackal',8],['e_sunwisp',0],['e_scorp',4]], drops: ['eq_dune_w','eq_dune_a','eq_dune_c'] },
        { id: 'st_5_3', code: '5-3', name: '真鍮の天文台', scale: 1.10, gold: 570, iron: 9, enemies: [['e_dervish',5],['e_scorp',2],['e_sunwisp',0],['e_sunwisp',6]], drops: ['eq_dune_a','eq_dune_c','eq_tome_w','eq_tome_a'] },
        { id: 'st_5_4', code: '5-4', name: '星盤のスフィンクス', scale: 1.00, gold: 740, iron: 13, isBoss: true, firstChar: 'c_hibana', enemies: [['b_a5',4],['e_jackal',2],['e_sunwisp',6]], drops: ['eq_dune_w','eq_dune_a','eq_dune_c','eq_tome_w','eq_tome_a','eq_tome_c'], tip: '光属性・暗闇無効。闇属性で弱点を突き、魔防を固めて挑もう。' }
      ]
    },
    { area: 6, realm: 'frost', name: '霜冠の神域嶺', tier: 2, dropSets: ['frost', 'tome'], bossChar: 'c_snori',
      stages: [
        { id: 'st_6_1', code: '6-1', name: '霧氷の尾根道', scale: 0.96, gold: 560, iron: 9, enemies: [['e_rgolem',5],['e_fwolf',2],['e_harpy',0]], drops: ['eq_frost_w','eq_frost_a','eq_tome_w'] },
        { id: 'st_6_2', code: '6-2', name: '刻石の峠', scale: 1.03, gold: 615, iron: 10, enemies: [['e_rgolem',2],['e_valk',8],['e_fwolf',4],['e_harpy',6]], drops: ['eq_frost_w','eq_frost_a','eq_frost_c','eq_tome_a','eq_tome_c'] },
        { id: 'st_6_3', code: '6-3', name: '氷柱の大回廊', scale: 1.10, gold: 675, iron: 11, enemies: [['e_rgolem',2],['e_valk',5],['e_valk',8],['e_fwolf',3]], drops: ['eq_frost_w','eq_frost_a','eq_frost_c'] },
        { id: 'st_6_4', code: '6-4', name: '霜冠の白鹿神', scale: 1.00, gold: 880, iron: 15, isBoss: true, firstChar: 'c_snori', enemies: [['b_a6',4],['e_fwolf',2],['e_valk',6]], drops: ['eq_frost_w','eq_frost_a','eq_frost_c'], tip: '水属性・凍結無効。回復と状態異常解除を用意し、風属性で攻めよう。' }
      ]
    },
    { area: 7, realm: 'abyss', name: '灰燼の深淵廊', tier: 3, dropSets: ['abyss', 'aegis'], bossChar: 'c_mold',
      stages: [
        { id: 'st_7_1', code: '7-1', name: '黒曜の降り段', scale: 0.96, gold: 680, iron: 11, enemies: [['e_garg',5],['e_ashhalb',2],['e_imp',0]], drops: ['eq_abyss_w','eq_abyss_a'] },
        { id: 'st_7_2', code: '7-2', name: '灰雪の地下広間', scale: 1.03, gold: 745, iron: 12, enemies: [['e_garg',2],['e_ashhalb',8],['e_imp',0],['e_imp',6]], drops: ['eq_abyss_w','eq_abyss_a','eq_abyss_c'] },
        { id: 'st_7_3', code: '7-3', name: '鍾乳石の石橋', scale: 1.10, gold: 820, iron: 13, enemies: [['e_garg',2],['e_garg',8],['e_ashhalb',5],['e_imp',3]], drops: ['eq_abyss_a','eq_abyss_c','eq_aegis_w','eq_aegis_a'] },
        { id: 'st_7_4', code: '7-4', name: '灰燼の黒角竜', scale: 1.00, gold: 1080, iron: 18, isBoss: true, firstChar: 'c_mold', enemies: [['b_a7',4],['e_ashhalb',2],['e_imp',6]], drops: ['eq_abyss_w','eq_abyss_a','eq_abyss_c','eq_aegis_w','eq_aegis_a','eq_aegis_c'], tip: '闇属性・高火力防御無視。光属性と障壁で竜哮を耐え抜こう。' }
      ]
    },
    { area: 8, realm: 'sanctum', name: '境界の円環聖堂', tier: 3, dropSets: ['halo', 'aegis'], bossChar: 'c_ast',
      stages: [
        { id: 'st_8_1', code: '8-1', name: '硝子窓の控え間', scale: 1.00, gold: 840, iron: 14, enemies: [['e_orb',4],['e_valk',2],['e_garg',8]], drops: ['eq_halo_w','eq_halo_a','eq_aegis_w'] },
        { id: 'st_8_2', code: '8-2', name: '八界の交差廊', scale: 1.07, gold: 920, iron: 15, enemies: [['e_orb',0],['e_orb',6],['e_ashhalb',2],['e_rgolem',5]], drops: ['eq_halo_w','eq_halo_a','eq_halo_c','eq_aegis_a','eq_aegis_c'] },
        { id: 'st_8_3', code: '8-3', name: '真鍮輪の内陣', scale: 1.14, gold: 1020, iron: 16, enemies: [['e_orb',3],['e_garg',2],['e_valk',8],['e_sunwisp',0],['e_imp',6]], drops: ['eq_halo_w','eq_halo_a','eq_halo_c','eq_aegis_w','eq_aegis_a','eq_aegis_c'] },
        { id: 'st_8_4', code: '8-4', name: '円環の聖堂守', scale: 1.00, gold: 1400, iron: 24, isBoss: true, firstChar: 'c_ast', enemies: [['b_a8',4],['e_orb',0],['e_orb',6]], drops: ['eq_halo_w','eq_halo_a','eq_halo_c'], tip: '無属性・全CC耐性50%。セット効果・シナジー・ブレイクの総決算。' }
      ]
    }
  ];

  const STORY_STAGE_MAP = new Map();
  STORY_AREAS.forEach((a) => a.stages.forEach((s) => STORY_STAGE_MAP.set(s.id, Object.assign({ area: a.area, realm: a.realm, areaName: a.name, tier: a.tier }, s))));

  // 闘技場：完全ソロ NPC特化パーティ 12部隊（PvP禁止！）
  const ARENA_MATCHES = [
    { id: 'ar_1',  rank: '初段', name: '白鉄の門下生',   rule: '標準戦',        scale: 0.86, gold: 220, token: 6,  tier: 0, squad: [['c_baldo',2],['c_zaid',5],['c_mia',0]] },
    { id: 'ar_2',  rank: '二段', name: '社郷の火灯し',   rule: '炎属性与ダメ+15%', ruleTag: 'fire_up', scale: 0.80, gold: 280, token: 7, tier: 0, squad: [['c_akane',2],['c_homura',0],['c_hibana',6],['c_souji',5]] },
    { id: 'ar_3',  rank: '三段', name: '蒼穹の整備班',   rule: '機械種族HP+15%',   ruleTag: 'mech_hp', scale: 0.88, gold: 340, token: 8, tier: 1, squad: [['c_brik',2],['c_noa',4],['c_teto',0],['c_colette',6]] },
    { id: 'ar_4',  rank: '四段', name: '常世の翠風隊',   rule: '速度重視・初回仲間加入', scale: 0.94, gold: 420, token: 10, tier: 1, firstChar: 'c_hayate', squad: [['c_finn',0],['c_mia',6],['c_maeve',3],['c_shion',1],['c_hayate',2]] },
    { id: 'ar_5',  rank: '五段', name: '砂漠の隊商護衛', rule: '物理ダメ+12%',     ruleTag: 'phys_up', scale: 1.00, gold: 500, token: 11, tier: 1, squad: [['c_zaid',2],['c_hibana',8],['c_nadia',0],['c_ramira',6],['c_baldo',5]] },
    { id: 'ar_6',  rank: '六段', name: '霜嶺の白銀隊',   rule: '水・光与ダメ+12%', ruleTag: 'frost_up', scale: 1.07, gold: 580, token: 12, tier: 2, squad: [['c_sigur',2],['c_renato',8],['c_snori',0],['c_inga',4],['c_suiren',6]] },
    { id: 'ar_7',  rank: '七段', name: '暗殺者ギルド',   rule: '会心ダメ+20%',     ruleTag: 'crit_up', scale: 1.14, gold: 670, token: 14, tier: 2, squad: [['c_souji',2],['c_hibana',5],['c_urushi',8],['c_hayate',1],['c_ast',7]] },
    { id: 'ar_8',  rank: '八段', name: '賢者の大円卓',   rule: '魔法ダメ+15%',     ruleTag: 'mag_up', scale: 1.21, gold: 760, token: 15, tier: 2, squad: [['c_drek',5],['c_kagura',0],['c_snori',3],['c_maeve',6],['c_yuno',1]] },
    { id: 'ar_9',  rank: '九段', name: '深淵の角付き',   rule: '強敵・初回仲間加入', scale: 1.28, gold: 880, token: 18, tier: 3, firstChar: 'c_berga', squad: [['c_drek',2],['c_berga',5],['c_mold',8],['c_kushina',0],['c_ramira',6]] },
    { id: 'ar_10', rank: '師範', name: '鉄壁の五盾衆',   rule: '防御重視・持久戦', ruleTag: 'def_up', scale: 1.35, gold: 980, token: 20, tier: 3, squad: [['c_renato',2],['c_baldo',5],['c_sigur',8],['c_hilda',0],['c_suiren',6]] },
    { id: 'ar_11', rank: '達人', name: '五竜の競演',     rule: '竜種族全能力+10%', ruleTag: 'dragon_up', scale: 1.56, gold: 1120, token: 22, tier: 3, squad: [['c_sigur',2],['c_mold',8],['c_hayate',4],['c_kagura',0],['c_suiren',6]] },
    { id: 'ar_12', rank: '覇者', name: '八界の精鋭五傑', rule: '頂上決戦',          scale: 1.68, gold: 1380, token: 28, tier: 3, squad: [['c_sigur',2],['c_inga',5],['c_ast',8],['c_yuno',0],['c_shion',6]] }
  ];

  // 超越の尖塔：有限30階（5階ごとに守護者ボス、階層ルール付き！）
  const TOWER_FLOORS = [];
  const towerPools = [
    ['e_guard','e_lancer','e_hound','e_cross'],
    ['e_oni','e_shiki','e_kappa','e_kitsune'],
    ['e_trooper','e_spider','e_owl','e_crab'],
    ['e_treant','e_hornet','e_sprite','e_stag'],
    ['e_dervish','e_scorp','e_jackal','e_sunwisp'],
    ['e_rgolem','e_fwolf','e_harpy','e_valk','e_garg','e_ashhalb','e_imp','e_orb']
  ];
  const towerRules = [
    { name: '標準階層', tag: null },
    { name: '物理耐性(敵物防+15%)', tag: 'enemy_pdef' },
    { name: '魔法耐性(敵魔防+15%)', tag: 'enemy_mdef' },
    { name: '疾風の階(全員速度+15%)', tag: 'all_spd' },
    { name: '鋭刃の階(全員会心+12%)', tag: 'all_crit' }
  ];
  const towerBosses = { 5: 'b_t5', 10: 'b_t10', 15: 'b_t15', 20: 'b_t20', 25: 'b_t25', 30: 'b_t30' };
  const towerChars = { 10: 'c_drek', 25: 'c_yuno' };
  const towerRealms = ['iron','shrine','steam','grove','dune','sanctum'];
  for (let f = 1; f <= 30; f++) {
    const band = Math.floor((f - 1) / 5);
    const isBoss = f % 5 === 0;
    const rule = isBoss ? { name: '守護者の間', tag: null } : towerRules[f % towerRules.length];
    const pool = towerPools[band];
    const enemies = isBoss
      ? [[towerBosses[f], 4], [pool[0], 2], [pool[1], 6]]
      : [[pool[f % pool.length], 2], [pool[(f + 1) % pool.length], 4], [pool[(f + 2) % pool.length], 6], ...(f >= 8 ? [[pool[(f + 3) % pool.length], 0]] : [])];
    TOWER_FLOORS.push({
      id: 'tw_' + f,
      floor: f,
      name: isBoss ? ('第' + f + '階【守護者】') : ('第' + f + '階'),
      realm: towerRealms[band],
      isBoss,
      rule: rule.name,
      ruleTag: rule.tag,
      scale: isBoss ? 1.0 : Number((0.96 + (f % 5) * 0.08 + band * 0.06).toFixed(2)),
      hpMult: (!isBoss && f <= 4) ? Number((1.42 + f * 0.05).toFixed(2)) : undefined,
      atkMult: (!isBoss && f <= 4) ? Number((0.94 + f * 0.04).toFixed(2)) : undefined,
      gold: 160 + f * 48 + (isBoss ? 250 : 0),
      token: isBoss ? (14 + band * 4) : (4 + band),
      tier: band < 2 ? 0 : band < 4 ? 1 : band < 5 ? 2 : 3,
      firstChar: towerChars[f] || null,
      enemies,
      drops: band === 0 ? ['eq_iron_w','eq_iron_a','eq_fang_c']
        : band === 1 ? ['eq_shrine_w','eq_steam_a','eq_shrine_c']
        : band === 2 ? ['eq_steam_w','eq_grove_a','eq_gale_c']
        : band === 3 ? ['eq_dune_w','eq_tome_a','eq_dune_c']
        : band === 4 ? ['eq_frost_w','eq_abyss_a','eq_frost_c']
        : ['eq_halo_w','eq_aegis_a','eq_abyss_c']
    });
  }

  // レイド：4巨獣 × 3段階（初級/上級/極級・有限12戦）
  const RAID_BOSSES = [
    { id: 'rd_1', bossId: 'b_r1', name: '熔鱗の紅竜', realm: 'abyss', weak: '水', firstCharEasy: 'c_sigur',
      drops: ['eq_shrine_w','eq_abyss_w','eq_fang_a','eq_u_w3'] },
    { id: 'rd_2', bossId: 'b_r2', name: '蒼氷の海皇獣', realm: 'frost', weak: '風', firstCharEasy: null,
      drops: ['eq_frost_w','eq_frost_a','eq_frost_c','eq_u_a3'] },
    { id: 'rd_3', bossId: 'b_r3', name: '廃都の巨機神', realm: 'steam', weak: '防御無視', firstCharEasy: 'c_olga',
      drops: ['eq_steam_w','eq_steam_a','eq_aegis_a','eq_u_c3'] },
    { id: 'rd_4', bossId: 'b_r4', name: '宵闇の妖神狐', realm: 'shrine', weak: '光', firstCharEasy: null,
      drops: ['eq_tome_w','eq_halo_a','eq_abyss_c','eq_u_w4'] }
  ];
  const RAID_STAGES = [];
  const diffDefs = [
    { k: 'easy', name: '初級', hpM: 0.72, atkM: 0.76, gold: 480, token: 10, iron: 8,  tier: 1 },
    { k: 'hard', name: '上級', hpM: 1.15, atkM: 1.05, gold: 820, token: 18, iron: 14, tier: 2 },
    { k: 'extr', name: '極級', hpM: 1.70, atkM: 1.32, gold: 1350, token: 30, iron: 24, tier: 3 }
  ];
  RAID_BOSSES.forEach((rb) => {
    diffDefs.forEach((df) => {
      RAID_STAGES.push({
        id: rb.id + '_' + df.k,
        raidId: rb.id,
        diff: df.k,
        diffName: df.name,
        bossId: rb.bossId,
        name: rb.name + '（' + df.name + '）',
        realm: rb.realm,
        weak: rb.weak,
        hpMult: df.hpM,
        atkMult: df.atkM,
        gold: df.gold,
        token: df.token,
        iron: df.iron,
        tier: df.tier,
        firstChar: df.k === 'easy' ? rb.firstCharEasy : null,
        enemies: [[rb.bossId, 4]],
        drops: rb.drops
      });
    });
  });

  // 総力戦：1パーティー9人編成・3大ボス・5軸を1つの総合スコアに統合（ランキングなし！）
  const TOTAL_BOSSES = [
    { id: 'ta_1', bossId: 'b_s1', name: '烈火の覇王鎧', realm: 'iron', weak: '水', baseScore: 6000, gold: 780, token: 14, tier: 2,
      enemies: [['b_s1', 4], ['e_oni', 2], ['e_trooper', 8]],
      drops: ['eq_iron_a','eq_aegis_a','eq_fang_w','eq_shrine_w'] },
    { id: 'ta_2', bossId: 'b_s2', name: '嵐界の双翼竜', realm: 'grove', weak: '炎', baseScore: 7200, gold: 960, token: 18, tier: 3,
      enemies: [['b_s2', 4], ['e_harpy', 0], ['e_dervish', 8]],
      drops: ['eq_gale_w','eq_grove_a','eq_dune_w','eq_tome_c'] },
    { id: 'ta_3', bossId: 'b_s3', name: '界境の超越核', realm: 'sanctum', weak: '光', baseScore: 8600, gold: 1240, token: 24, tier: 3,
      enemies: [['b_s3', 4], ['e_orb', 0], ['e_orb', 6]],
      drops: ['eq_halo_w','eq_halo_a','eq_halo_c','eq_abyss_w'] }
  ];

  // 総力戦 合計ベストスコア到達報酬（3ボスの自己ベスト合算で確定入手！）
  const TOTAL_MILESTONES = [
    { id: 'tm_1', score: 6000,  label: '仲間「ビクター」加入', charId: 'c_victor', token: 15, gold: 600 },
    { id: 'tm_2', score: 14000, label: '総力勲章×25・金貨1200', token: 25, gold: 1200 },
    { id: 'tm_3', score: 22000, label: '仲間「インガ」加入', charId: 'c_inga', token: 30, gold: 1800 },
    { id: 'tm_4', score: 32000, label: '総力勲章×45・古鉄片×40', token: 45, iron: 40, gold: 2500 },
    { id: 'tm_5', score: 42000, label: '総力勲章×65・金貨4000', token: 65, gold: 4000 }
  ];

  // ショップ（金貨で購入 — キャラ8体 + 通常セット装備[普通/上質] + 陣形 + 遺物12種）
  const SHOP_CHARS = [
    { charId: 'c_homura', price: 700 },
    { charId: 'c_teto',   price: 850 },
    { charId: 'c_suiren', price: 950 },
    { charId: 'c_zaid',   price: 1100 },
    { charId: 'c_lian',   price: 1250 },
    { charId: 'c_nadia',  price: 1350 },
    { charId: 'c_souji',  price: 1500 },
    { charId: 'c_haku',   price: 1750 }
  ];

  // ショップ装備（通常セットの「普通(0) / 上質(1) / 名品(2)」のみ！ 極(4)はドロップ限定！）
  const SHOP_EQUIP = [
    { defId: 'eq_iron_w',   quality: 1, price: 240 },
    { defId: 'eq_iron_a',   quality: 1, price: 240 },
    { defId: 'eq_iron_c',   quality: 1, price: 220 },
    { defId: 'eq_fang_w',   quality: 1, price: 320 },
    { defId: 'eq_shrine_w', quality: 1, price: 420 },
    { defId: 'eq_shrine_a', quality: 1, price: 420 },
    { defId: 'eq_steam_w',  quality: 1, price: 540 },
    { defId: 'eq_steam_a',  quality: 1, price: 540 },
    { defId: 'eq_gale_w',   quality: 2, price: 820 },
    { defId: 'eq_grove_a',  quality: 2, price: 880 },
    { defId: 'eq_dune_w',   quality: 2, price: 1050 },
    { defId: 'eq_tome_w',   quality: 2, price: 1150 },
    { defId: 'eq_frost_a',  quality: 2, price: 1320 }
  ];

  // 交換所（キャラ6体 + 陣形 + 固有単体名品15種の「名品/逸品/★極」確定交換！）
  // ※ 通常セット装備の「極」は一切置かない（ドロップ限定ルール厳守！）
  const EXCHANGE_ITEMS = [
    // 闘技の証
    { id: 'ex_c_urushi', cur: 'arena', cost: 28, kind: 'char', charId: 'c_urushi' },
    { id: 'ex_c_ramira', cur: 'arena', cost: 34, kind: 'char', charId: 'c_ramira' },
    { id: 'ex_f_cross',  cur: 'arena', cost: 35, kind: 'form5', formId: 'f_cross' },
    { id: 'ex_uw1_3',    cur: 'arena', cost: 36, kind: 'equip', defId: 'eq_u_w1', quality: 3 },
    { id: 'ex_uw1_4',    cur: 'arena', cost: 90, kind: 'equip', defId: 'eq_u_w1', quality: 4 },
    { id: 'ex_ua1_3',    cur: 'arena', cost: 36, kind: 'equip', defId: 'eq_u_a1', quality: 3 },
    { id: 'ex_ua1_4',    cur: 'arena', cost: 90, kind: 'equip', defId: 'eq_u_a1', quality: 4 },
    { id: 'ex_uc1_3',    cur: 'arena', cost: 34, kind: 'equip', defId: 'eq_u_c1', quality: 3 },
    { id: 'ex_uc1_4',    cur: 'arena', cost: 85, kind: 'equip', defId: 'eq_u_c1', quality: 4 },
    // 尖塔晶
    { id: 'ex_c_shion',  cur: 'tower', cost: 32, kind: 'char', charId: 'c_shion' },
    { id: 'ex_f_spire',  cur: 'tower', cost: 40, kind: 'form5', formId: 'f_spire' },
    { id: 'ex_uw2_3',    cur: 'tower', cost: 38, kind: 'equip', defId: 'eq_u_w2', quality: 3 },
    { id: 'ex_uw2_4',    cur: 'tower', cost: 95, kind: 'equip', defId: 'eq_u_w2', quality: 4 },
    { id: 'ex_ua2_3',    cur: 'tower', cost: 38, kind: 'equip', defId: 'eq_u_a2', quality: 3 },
    { id: 'ex_ua2_4',    cur: 'tower', cost: 95, kind: 'equip', defId: 'eq_u_a2', quality: 4 },
    { id: 'ex_uc2_3',    cur: 'tower', cost: 36, kind: 'equip', defId: 'eq_u_c2', quality: 3 },
    { id: 'ex_uc2_4',    cur: 'tower', cost: 90, kind: 'equip', defId: 'eq_u_c2', quality: 4 },
    // 討伐印
    { id: 'ex_c_kushina',cur: 'raid',  cost: 34, kind: 'char', charId: 'c_kushina' },
    { id: 'ex_f_hunter', cur: 'raid',  cost: 35, kind: 'form5', formId: 'f_hunter' },
    { id: 'ex_uw3_3',    cur: 'raid',  cost: 42, kind: 'equip', defId: 'eq_u_w3', quality: 3 },
    { id: 'ex_uw3_4',    cur: 'raid',  cost: 105, kind: 'equip', defId: 'eq_u_w3', quality: 4 },
    { id: 'ex_uw4_3',    cur: 'raid',  cost: 42, kind: 'equip', defId: 'eq_u_w4', quality: 3 },
    { id: 'ex_uw4_4',    cur: 'raid',  cost: 105, kind: 'equip', defId: 'eq_u_w4', quality: 4 },
    { id: 'ex_ua3_3',    cur: 'raid',  cost: 42, kind: 'equip', defId: 'eq_u_a3', quality: 3 },
    { id: 'ex_ua3_4',    cur: 'raid',  cost: 105, kind: 'equip', defId: 'eq_u_a3', quality: 4 },
    { id: 'ex_uc3_3',    cur: 'raid',  cost: 38, kind: 'equip', defId: 'eq_u_c3', quality: 3 },
    { id: 'ex_uc3_4',    cur: 'raid',  cost: 98, kind: 'equip', defId: 'eq_u_c3', quality: 4 },
    // 総力勲章
    { id: 'ex_c_kagura', cur: 'total', cost: 38, kind: 'char', charId: 'c_kagura' },
    { id: 'ex_f9_break', cur: 'total', cost: 35, kind: 'form9', formId: 'f9_break' },
    { id: 'ex_f9_fort',  cur: 'total', cost: 45, kind: 'form9', formId: 'f9_fort' },
    { id: 'ex_uw5_3',    cur: 'total', cost: 48, kind: 'equip', defId: 'eq_u_w5', quality: 3 },
    { id: 'ex_uw5_4',    cur: 'total', cost: 120, kind: 'equip', defId: 'eq_u_w5', quality: 4 },
    { id: 'ex_ua5_3',    cur: 'total', cost: 48, kind: 'equip', defId: 'eq_u_a5', quality: 3 },
    { id: 'ex_ua5_4',    cur: 'total', cost: 120, kind: 'equip', defId: 'eq_u_a5', quality: 4 },
    { id: 'ex_uc5_3',    cur: 'total', cost: 45, kind: 'equip', defId: 'eq_u_c5', quality: 3 },
    { id: 'ex_uc5_4',    cur: 'total', cost: 115, kind: 'equip', defId: 'eq_u_c5', quality: 4 },
    // 古鉄片（余剰装備売却・ドロップで入手）
    { id: 'ex_c_colette',cur: 'iron',  cost: 30, kind: 'char', charId: 'c_colette' },
    { id: 'ex_f_ring',   cur: 'iron',  cost: 55, kind: 'form5', formId: 'f_ring' },
    { id: 'ex_ua4_3',    cur: 'iron',  cost: 42, kind: 'equip', defId: 'eq_u_a4', quality: 3 },
    { id: 'ex_ua4_4',    cur: 'iron',  cost: 110, kind: 'equip', defId: 'eq_u_a4', quality: 4 },
    { id: 'ex_uc4_3',    cur: 'iron',  cost: 38, kind: 'equip', defId: 'eq_u_c4', quality: 3 },
    { id: 'ex_uc4_4',    cur: 'iron',  cost: 100, kind: 'equip', defId: 'eq_u_c4', quality: 4 },
    { id: 'ex_gold_bag', cur: 'iron',  cost: 10, kind: 'gold',  amount: 450 }
  ];

  // 図鑑収集率マイルストーン報酬
  const CODEX_REWARDS = [
    { id: 'cx_1', count: 15, label: '登録15件：金貨600・古鉄片10', gold: 600, iron: 10 },
    { id: 'cx_2', count: 35, label: '登録35件：金貨1200・闘技の証15', gold: 1200, arena: 15 },
    { id: 'cx_3', count: 60, label: '登録60件：金貨2000・尖塔晶18', gold: 2000, tower: 18 },
    { id: 'cx_4', count: 90, label: '登録90件：金貨3200・討伐印22', gold: 3200, raid: 22 },
    { id: 'cx_5', count: 120, label: '登録120件：金貨5000・総力勲章30', gold: 5000, total: 30 },
    { id: 'cx_6', count: 135, label: '全図鑑達成：金貨10000・古鉄片80', gold: 10000, iron: 80 }
  ];

  const FORM5_MAP = new Map(FORMATIONS_5.map((f) => [f.id, f]));
  const FORM9_MAP = new Map(FORMATIONS_9.map((f) => [f.id, f]));

  // 全モード共通の推奨戦力目安を算出（初期全開放の道しるべ）
  function getRecommendedPower(mode, stg) {
    if (!stg) return 0;
    if (mode === 'story') {
      const a = stg.area || 1;
      const subM = String(stg.code || '').match(/-(\d+)$/);
      const sub = subM ? parseInt(subM[1], 10) : (stg.isBoss ? 4 : 1);
      const base = 8800 + (a - 1) * 1850 + Math.max(0, sub - 1) * 520;
      return Math.round(base + (stg.isBoss ? 550 : 0));
    }
    if (mode === 'arena') {
      const idx = ARENA_MATCHES.findIndex((m) => m.id === stg.id);
      return Math.round(8200 + Math.max(0, idx) * 1450);
    }
    if (mode === 'tower') {
      const fl = stg.floor || 1;
      return Math.round(7600 + (fl - 1) * 580 + (stg.isBoss ? 900 : 0));
    }
    if (mode === 'raid') {
      const rIdx = RAID_BOSSES.findIndex((r) => r.id === stg.raidId);
      const dBonus = stg.diff === 'extr' ? 8800 : stg.diff === 'hard' ? 4400 : 0;
      return Math.round(12500 + Math.max(0, rIdx) * 1400 + dBonus);
    }
    if (mode === 'total') {
      const tIdx = TOTAL_BOSSES.findIndex((t) => t.id === stg.id);
      return Math.round(21000 + Math.max(0, tIdx) * 4200);
    }
    return 9000;
  }

  // 次のステージ取得（勝利後の1タップ連続進行用）
  function getNextStage(mode, stg) {
    if (!stg) return null;
    if (mode === 'story') {
      const flat = [];
      STORY_AREAS.forEach((a) => a.stages.forEach((s) => flat.push(STORY_STAGE_MAP.get(s.id))));
      const i = flat.findIndex((x) => x.id === stg.id);
      return i >= 0 && i + 1 < flat.length ? flat[i + 1] : null;
    }
    if (mode === 'arena') {
      const i = ARENA_MATCHES.findIndex((x) => x.id === stg.id);
      return i >= 0 && i + 1 < ARENA_MATCHES.length ? ARENA_MATCHES[i + 1] : null;
    }
    if (mode === 'tower') {
      const i = TOWER_FLOORS.findIndex((x) => x.id === stg.id);
      return i >= 0 && i + 1 < TOWER_FLOORS.length ? TOWER_FLOORS[i + 1] : null;
    }
    return null;
  }

  return Object.freeze({
    FORMATIONS_5, FORMATIONS_9, FORM5_MAP, FORM9_MAP,
    STORY_AREAS, STORY_STAGE_MAP,
    ARENA_MATCHES, TOWER_FLOORS, RAID_BOSSES, RAID_STAGES,
    TOTAL_BOSSES, TOTAL_MILESTONES,
    SHOP_CHARS, SHOP_EQUIP, EXCHANGE_ITEMS, CODEX_REWARDS,
    getRecommendedPower, getNextStage
  });
})();
