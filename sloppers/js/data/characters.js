(function (G) {
  'use strict';

  // Full 30 Playable Characters (Internal IDs preserved for 100% save compatibility!)
  // Every display name, title, ability, and skill has been strictly audited against AI-slop naming.

  function sk(id, name, bp, power, hits, dmgType, target, opts) {
    return Object.assign({
      id, name, bp, power, hits, dmgType, target,
      elem: null, buff: null, debuff: null, ailment: null, heal: 0, breakPow: 16, vfx: null, desc: ''
    }, opts || {});
  }

  function ab(name, type, val, desc) {
    return { name, type, val, desc };
  }

  const CHARACTERS = [
    // =========================================================================
    // 6 STARTERS (Unlocked at Start — Internal IDs unchanged for save compat)
    // =========================================================================
    {
      id: 'rev', name: 'レヴ', title: '爆走の炎機工', sprite: 'rev', starter: true,
      rarity: 'SSR', element: 'fire', race: 'human', cls: 'mechanic',
      base: { hp: 1080, atk: 168, mag: 92, def: 108, mdef: 94, spd: 126 },
      abilities: [
        ab('点火ターボ', 'start_bp', 2, '戦闘開始時にBP+2を得る'),
        ab('爆炎アクセル', 'elem_up', 0.18, '炎属性の与ダメージ+18%'),
        ab('連撃ブースター', 'multi_up', 0.14, '2連撃以上の技ダメージ+14%')
      ],
      skills: [
        sk('rev_1', 'ニトロ突撃', 0, 1.05, 1, 'phys', 'single', { breakPow: 18, desc: '単体へ高速の炎物理突撃' }),
        sk('rev_2', '排気炎乱射', 4, 1.38, 2, 'phys', 'area2', { ailment: 'burn', breakPow: 24, desc: '範囲2体へ2連炎攻撃＋火傷付与' }),
        sk('rev_3', '紅蓮フルスロットル', 3, 2.05, 3, 'phys', 'area3', { buff: 'spd_up', breakPow: 34, vfx: 's3_rev', desc: '技2より軽BPで放つ3連爆炎ドリフト＋自身速度上昇' })
      ]
    },
    {
      id: 'aegis7', name: 'バルド7号', title: '白銀の重装機兵', sprite: 'aegis7', starter: true,
      rarity: 'SSR', element: 'light', race: 'machine', cls: 'knight',
      base: { hp: 1420, atk: 132, mag: 98, def: 164, mdef: 148, spd: 98 },
      abilities: [
        ab('白銀装甲', 'dmg_cut', 0.16, '自身の被ダメージを16%軽減'),
        ab('防衛陣形', 'party_def', 0.12, '味方全体の防御力+12%'),
        ab('鉄壁の気迫', 'break_up', 0.25, 'ブレイクゲージ削り量+25%')
      ],
      skills: [
        sk('aeg_1', '光盾強打', 0, 1.02, 1, 'phys', 'single', { breakPow: 24, desc: '単体光物理＋高いブレイク削り' }),
        sk('aeg_2', '白銀二連槍', 3, 1.48, 2, 'phys', 'single', { debuff: 'atk_down', breakPow: 30, desc: '単体2連光攻撃＋敵の攻撃低下' }),
        sk('aeg_3', '聖光守護陣', 5, 1.72, 1, 'phys', 'all_ally_and_enemy', { buff: 'def_up', heal: 0.22, breakPow: 28, vfx: 's3_aegis7', desc: '味方全体へ防御上昇＆回復を張りつつ敵全体へ聖光反撃' })
      ]
    },
    {
      id: 'zephyra', name: 'ハヤテ', title: '翠嵐の竜忍', sprite: 'zephyra', starter: true,
      rarity: 'SR', element: 'wind', race: 'dragon', cls: 'assassin',
      base: { hp: 960, atk: 176, mag: 96, def: 88, mdef: 92, spd: 146 },
      abilities: [
        ab('疾風歩法', 'spd_up_pct', 0.14, '自身の行動速度+14%'),
        ab('竜爪の急所', 'crit_up', 0.22, 'クリティカル発生率+22%'),
        ab('追風の連刃', 'elem_up', 0.16, '風属性ダメージ+16%')
      ],
      skills: [
        sk('zep_1', '疾風双刃', 0, 1.00, 2, 'phys', 'single', { breakPow: 16, desc: '単体へ素早い2連風斬撃' }),
        sk('zep_2', 'つむじ風斬', 3, 1.44, 3, 'phys', 'area2', { debuff: 'def_down', breakPow: 24, desc: '範囲2体へ3連風斬＋防御低下' }),
        sk('zep_3', '竜牙五連閃', 5, 2.38, 5, 'phys', 'single', { buff: 'spd_up', breakPow: 42, vfx: 's3_zephyra', desc: '単体へ極大の5連竜爪乱舞＋速度上昇' })
      ]
    },
    {
      id: 'lumina', name: 'シズク', title: '氷花の妖精術師', sprite: 'lumina', starter: true,
      rarity: 'SR', element: 'water', race: 'fairy', cls: 'wizard',
      base: { hp: 910, atk: 82, mag: 184, def: 86, mdef: 142, spd: 118 },
      abilities: [
        ab('澄水の魔力', 'mag_up_pct', 0.16, '自身の魔法攻撃力+16%'),
        ab('氷花の祝福', 'elem_up', 0.16, '水属性ダメージ+16%'),
        ab('結晶循環', 'bp_regen', 1, '3行動ごとにBP+1を追加獲得')
      ],
      skills: [
        sk('lum_1', '水玉弾', 0, 1.05, 1, 'magic', 'single', { breakPow: 16, desc: '単体へ澄んだ水魔法弾' }),
        sk('lum_2', '凍槍連撃', 3, 1.46, 2, 'magic', 'area3', { ailment: 'freeze', breakPow: 24, desc: '範囲3体へ2連氷槍＋凍結付与' }),
        sk('lum_3', '吹雪の結晶陣', 5, 1.98, 2, 'magic', 'all', { ailment: 'freeze', debuff: 'def_down', breakPow: 32, vfx: 's3_lumina', desc: '敵全体へ猛吹雪の2連魔法＋凍結・防御低下' })
      ]
    },
    {
      id: 'fen', name: 'ガロウ', title: '月下の狼弓手', sprite: 'fen', starter: true,
      rarity: 'SR', element: 'dark', race: 'beast', cls: 'archer',
      base: { hp: 980, atk: 172, mag: 102, def: 94, mdef: 96, spd: 134 },
      abilities: [
        ab('夜目の狙撃', 'crit_up', 0.20, 'クリティカル発生率+20%'),
        ab('牙の追撃', 'break_dmg', 0.30, 'BREAK中の敵へダメージ+30%'),
        ab('闇夜の狩人', 'elem_up', 0.16, '闇属性ダメージ+16%')
      ],
      skills: [
        sk('fen_1', '影矢射ち', 0, 1.04, 1, 'phys', 'single', { breakPow: 18, desc: '単体へ闇属性の鋭い射撃' }),
        sk('fen_2', '毒牙の二矢', 3, 1.46, 2, 'phys', 'area2', { ailment: 'poison', breakPow: 24, desc: '範囲2体へ2連闇射撃＋毒付与' }),
        sk('fen_3', '月下の四連牙', 4, 2.30, 4, 'phys', 'single', { debuff: 'def_down', breakPow: 38, vfx: 's3_fen', desc: '単体へ4連の闇矢強襲＋防御低下' })
      ]
    },
    {
      id: 'sera', name: 'コノハ', title: '白葉の祈り手', sprite: 'sera', starter: true,
      rarity: 'SSR', element: 'neutral', race: 'god', cls: 'priest',
      base: { hp: 1120, atk: 88, mag: 162, def: 118, mdef: 158, spd: 114 },
      abilities: [
        ab('白葉の祈り', 'heal_up', 0.22, '自身の回復技効果+22%'),
        ab('神域の加護', 'party_atk', 0.10, '味方全体の攻撃・魔力+10%'),
        ab('静謐の導き', 'start_bp', 2, '戦闘開始時にBP+2を得る')
      ],
      skills: [
        sk('ser_1', '白光の一撃', 0, 1.00, 1, 'magic', 'single', { heal: 0.12, breakPow: 14, desc: '単体無属性魔法＋最も負傷した味方を小回復' }),
        sk('ser_2', '葉風の癒やし', 2, 0, 1, 'magic', 'ally_area', { heal: 0.36, buff: 'atk_up', desc: '負傷した味方2体を回復＋攻撃上昇' }),
        sk('ser_3', '豊穣の祈祷歌', 4, 0, 1, 'magic', 'all_ally', { heal: 0.56, buff: 'regen', vfx: 's3_sera', desc: '味方全体を大回復＋継続回復を授ける' })
      ]
    },

    // =========================================================================
    // 24 SUMMONABLE CHARACTERS (4 per Element x 6 Elements — All 7 Races & 7 Classes)
    // =========================================================================
    // --- FIRE (4) ---
    {
      id: 'ch_fire_01', name: 'ホムラ', title: '紅蓮の竜剣士', sprite: 'ch_fire_01',
      rarity: 'MR', element: 'fire', race: 'dragon', cls: 'warrior',
      base: { hp: 1280, atk: 204, mag: 112, def: 132, mdef: 114, spd: 120 },
      abilities: [
        ab('紅蓮竜血', 'atk_up_pct', 0.22, '自身の物理攻撃力+22%'),
        ab('業火の覇気', 'elem_up', 0.22, '炎属性与ダメージ+22%'),
        ab('連戦の炎', 'start_bp', 3, '戦闘開始時BP+3')
      ],
      skills: [
        sk('cf1_1', '炎刃一閃', 0, 1.10, 1, 'phys', 'single', { breakPow: 20, desc: '単体へ灼熱の剛剣一閃' }),
        sk('cf1_2', '紅月薙ぎ', 3, 1.56, 2, 'phys', 'area3', { ailment: 'burn', breakPow: 26, desc: '範囲3体へ2連炎斬＋火傷' }),
        sk('cf1_3', '火竜隕落斬', 6, 2.24, 3, 'phys', 'all', { ailment: 'burn', buff: 'atk_up', breakPow: 38, vfx: 's3_ch_fire_01', desc: '火柱を伴う全体3連剛剣＋自身攻撃上昇' })
      ]
    },
    {
      id: 'ch_fire_02', name: 'ベニカ', title: '業火の術姫', sprite: 'ch_fire_02',
      rarity: 'UR', element: 'fire', race: 'monster', cls: 'wizard',
      base: { hp: 990, atk: 88, mag: 196, def: 96, mdef: 146, spd: 116 },
      abilities: [
        ab('紅炎魔導', 'mag_up_pct', 0.18, '自身の魔法攻撃力+18%'),
        ab('焦熱連鎖', 'elem_up', 0.18, '炎属性ダメージ+18%'),
        ab('魔焔の残響', 'break_dmg', 0.28, 'BREAK中へのダメージ+28%')
      ],
      skills: [
        sk('cf2_1', '火の粉弾', 0, 1.06, 1, 'magic', 'single', { breakPow: 16, desc: '単体炎魔法攻撃' }),
        sk('cf2_2', '溶岩噴流', 4, 1.58, 2, 'magic', 'area2', { ailment: 'burn', breakPow: 26, desc: '範囲2体へ2連溶岩魔法＋火傷' }),
        sk('cf2_3', '紅蓮火柱陣', 3, 2.15, 2, 'magic', 'area3', { debuff: 'def_down', breakPow: 32, vfx: 's3_ch_fire_02', desc: '技2より軽BPで放つ範囲3体火柱2連＋防御低下' })
      ]
    },
    {
      id: 'ch_fire_03', name: 'ヒバナ', title: '紅狐の短刃', sprite: 'ch_fire_03',
      rarity: 'R', element: 'fire', race: 'beast', cls: 'assassin',
      base: { hp: 920, atk: 164, mag: 90, def: 86, mdef: 88, spd: 140 },
      abilities: [
        ab('狐火の身のこなし', 'spd_up_pct', 0.14, '速度+14%'),
        ab('炎爪鋭化', 'crit_up', 0.18, 'クリティカル率+18%'),
        ab('連撃の勘', 'multi_up', 0.14, '連撃技ダメージ+14%')
      ],
      skills: [
        sk('cf3_1', '火影小刀', 0, 1.00, 2, 'phys', 'single', { breakPow: 16, desc: '単体2連の炎小刀' }),
        sk('cf3_2', '焔舞三連', 3, 1.42, 3, 'phys', 'single', { ailment: 'burn', breakPow: 24, desc: '単体3連炎斬＋火傷' }),
        sk('cf3_3', '灼熱四連爪', 4, 2.16, 4, 'phys', 'single', { buff: 'atk_up', breakPow: 34, vfx: 's3_ch_fire_03', desc: '灼熱の4連獣爪裂傷＋攻撃上昇' })
      ]
    },
    {
      id: 'ch_fire_04', name: 'ゴウ鉄', title: '灼熱炉の機盾', sprite: 'ch_fire_04',
      rarity: 'N', element: 'fire', race: 'machine', cls: 'knight',
      base: { hp: 1320, atk: 126, mag: 88, def: 152, mdef: 122, spd: 94 },
      abilities: [
        ab('耐熱外殻', 'dmg_cut', 0.14, '被ダメージ14%軽減'),
        ab('陽炎の陣', 'party_def', 0.10, '味方全体防御+10%'),
        ab('重撃フレーム', 'break_up', 0.20, 'ブレイク削り+20%')
      ],
      skills: [
        sk('cf4_1', '熱鉄強打', 0, 1.02, 1, 'phys', 'single', { breakPow: 22, desc: '単体炎物理＋ブレイク削り' }),
        sk('cf4_2', '火壁の盾撃', 3, 1.38, 1, 'phys', 'area2', { buff: 'def_up', breakPow: 26, desc: '範囲2体炎攻撃＋自身防御上昇' }),
        sk('cf4_3', '炉心大放出', 5, 1.76, 1, 'phys', 'all', { buff: 'def_up', debuff: 'atk_down', breakPow: 30, vfx: 's3_ch_fire_04', desc: '熱波で敵全体焼き払い＋敵攻撃低下' })
      ]
    },

    // --- WATER (4) ---
    {
      id: 'ch_water_01', name: 'ミナト', title: '蒼波の誓約騎士', sprite: 'ch_water_01',
      rarity: 'SR', element: 'water', race: 'human', cls: 'knight',
      base: { hp: 1360, atk: 138, mag: 96, def: 156, mdef: 138, spd: 102 },
      abilities: [
        ab('流水の受け流し', 'dmg_cut', 0.16, '被ダメージ16%軽減'),
        ab('蒼盾の誓い', 'party_def', 0.12, '味方全体防御+12%'),
        ab('波濤の貫き', 'break_up', 0.22, 'ブレイク削り+22%')
      ],
      skills: [
        sk('cw1_1', '水盾突き', 0, 1.04, 1, 'phys', 'single', { breakPow: 22, desc: '単体水物理＋ブレイク削り' }),
        sk('cw1_2', '荒波の護り', 3, 1.40, 1, 'phys', 'area2', { buff: 'def_up', breakPow: 26, desc: '範囲2体水攻撃＋防御上昇' }),
        sk('cw1_3', '渦潮三連槍', 4, 2.22, 3, 'phys', 'single', { debuff: 'atk_down', breakPow: 38, vfx: 's3_ch_water_01', desc: '単体3連の螺旋水槍貫通＋攻撃低下' })
      ]
    },
    {
      id: 'ch_water_02', name: 'ワダツミ', title: '蒼海の竜武者', sprite: 'ch_water_02',
      rarity: 'LR', element: 'water', race: 'dragon', cls: 'warrior',
      base: { hp: 1260, atk: 194, mag: 120, def: 130, mdef: 122, spd: 118 },
      abilities: [
        ab('海竜の剛力', 'atk_up_pct', 0.20, '物理攻撃+20%'),
        ab('大渦の支配', 'elem_up', 0.20, '水属性ダメージ+20%'),
        ab('潮流の勢い', 'start_bp', 2, '戦闘開始時BP+2')
      ],
      skills: [
        sk('cw2_1', '波切り太刀', 0, 1.08, 1, 'phys', 'single', { breakPow: 20, desc: '単体水斬撃' }),
        sk('cw2_2', '氷波十文字', 3, 1.52, 2, 'phys', 'area2', { ailment: 'freeze', breakPow: 26, desc: '範囲2体2連水斬＋凍結' }),
        sk('cw2_3', '鳴門大渦斬', 5, 2.12, 2, 'phys', 'all', { debuff: 'atk_down', breakPow: 36, vfx: 's3_ch_water_02', desc: '敵全体を呑み込む大渦潮2連撃＋攻撃低下' })
      ]
    },
    {
      id: 'ch_water_03', name: 'ミズハ', title: '清泉の癒やし手', sprite: 'ch_water_03',
      rarity: 'R', element: 'water', race: 'human', cls: 'priest',
      base: { hp: 1040, atk: 80, mag: 156, def: 108, mdef: 152, spd: 112 },
      abilities: [
        ab('湧水の慈愛', 'heal_up', 0.20, '回復量+20%'),
        ab('清流の加護', 'party_def', 0.10, '味方全体防御+10%'),
        ab('静かなる祈り', 'bp_regen', 1, '3行動ごとにBP+1')
      ],
      skills: [
        sk('cw3_1', '清水の雫', 0, 1.00, 1, 'magic', 'single', { heal: 0.10, breakPow: 14, desc: '単体水魔法＋味方1体小回復' }),
        sk('cw3_2', '泉の癒やし', 2, 0, 1, 'magic', 'ally_area', { heal: 0.34, buff: 'def_up', desc: '味方2体回復＋防御上昇' }),
        sk('cw3_3', '清泉の恵雨', 4, 0, 1, 'magic', 'ally_area', { heal: 0.52, buff: 'regen', vfx: 's3_ch_water_03', desc: '負傷した味方3体へ清泉の大回復＋継続回復' })
      ]
    },
    {
      id: 'ch_water_04', name: 'ユキト', title: '零度砲の狙撃機', sprite: 'ch_water_04',
      rarity: 'N', element: 'water', race: 'machine', cls: 'archer',
      base: { hp: 960, atk: 158, mag: 100, def: 96, mdef: 94, spd: 128 },
      abilities: [
        ab('冷却照準', 'crit_up', 0.18, 'クリティカル率+18%'),
        ab('氷結弾倉', 'elem_up', 0.15, '水属性ダメージ+15%'),
        ab('破砕照準', 'break_dmg', 0.24, 'BREAK中へのダメージ+24%')
      ],
      skills: [
        sk('cw4_1', '氷弾狙撃', 0, 1.04, 1, 'phys', 'single', { breakPow: 18, desc: '単体氷射撃' }),
        sk('cw4_2', '凍気二連射', 3, 1.42, 2, 'phys', 'area2', { ailment: 'freeze', breakPow: 24, desc: '範囲2体2連氷射＋凍結' }),
        sk('cw4_3', '零度貫通砲', 4, 2.04, 2, 'phys', 'area2', { ailment: 'freeze', debuff: 'def_down', breakPow: 32, vfx: 's3_ch_water_04', desc: '範囲2体へ冷凍電磁砲2連貫通＋凍結・防御低下' })
      ]
    },

    // --- WIND (4) ---
    {
      id: 'ch_wind_01', name: 'カエデ', title: '森風の妖精弓', sprite: 'ch_wind_01',
      rarity: 'UR', element: 'wind', race: 'fairy', cls: 'archer',
      base: { hp: 980, atk: 186, mag: 112, def: 94, mdef: 112, spd: 142 },
      abilities: [
        ab('風の祝福', 'spd_up_pct', 0.16, '速度+16%'),
        ab('疾風連射', 'multi_up', 0.16, '連撃ダメージ+16%'),
        ab('翠の矢尻', 'elem_up', 0.18, '風属性ダメージ+18%')
      ],
      skills: [
        sk('cd1_1', '風切り双矢', 0, 1.04, 2, 'phys', 'single', { breakPow: 16, desc: '単体2連風矢' }),
        sk('cd1_2', '木の葉乱れ矢', 3, 1.48, 3, 'phys', 'area3', { buff: 'spd_up', breakPow: 24, desc: '範囲3体へ3連風矢＋速度上昇' }),
        sk('cd1_3', '翠嵐の矢雨', 5, 2.06, 3, 'phys', 'all', { buff: 'spd_up', breakPow: 34, vfx: 's3_ch_wind_01', desc: '敵全体へ疾風の3連嵐矢＋味方速度上昇' })
      ]
    },
    {
      id: 'ch_wind_02', name: 'ライガ', title: '烈風の獣剣士', sprite: 'ch_wind_02',
      rarity: 'SSR', element: 'wind', race: 'beast', cls: 'warrior',
      base: { hp: 1180, atk: 184, mag: 94, def: 118, mdef: 102, spd: 132 },
      abilities: [
        ab('烈風の気魄', 'atk_up_pct', 0.18, '物理攻撃+18%'),
        ab('破砕の旋風', 'break_up', 0.24, 'ブレイク削り+24%'),
        ab('獣王の誇り', 'crit_up', 0.18, 'クリティカル率+18%')
      ],
      skills: [
        sk('cd2_1', '烈風斬り', 0, 1.08, 1, 'phys', 'single', { breakPow: 20, desc: '単体風斬撃' }),
        sk('cd2_2', '竜巻二連牙', 4, 1.54, 2, 'phys', 'area2', { breakPow: 28, desc: '範囲2体2連暴風斬' }),
        sk('cd2_3', '暴風兜割り', 3, 2.28, 2, 'phys', 'single', { debuff: 'def_down', breakPow: 44, vfx: 's3_ch_wind_02', desc: '技2より軽BPの単体超ブレイク兜割り＋防御低下' })
      ]
    },
    {
      id: 'ch_wind_03', name: 'キスケ', title: '旋風機関の工匠', sprite: 'ch_wind_03',
      rarity: 'R', element: 'wind', race: 'human', cls: 'mechanic',
      base: { hp: 1060, atk: 158, mag: 102, def: 112, mdef: 98, spd: 126 },
      abilities: [
        ab('過給タービン', 'start_bp', 2, '戦闘開始時BP+2'),
        ab('風圧増幅', 'elem_up', 0.16, '風属性ダメージ+16%'),
        ab('迅速整備', 'spd_up_pct', 0.12, '速度+12%')
      ],
      skills: [
        sk('cd3_1', '風圧レンチ打', 0, 1.04, 1, 'phys', 'single', { breakPow: 18, desc: '単体風機工打撃' }),
        sk('cd3_2', 'かまいたち機刃', 3, 1.44, 2, 'phys', 'area2', { debuff: 'atk_down', breakPow: 24, desc: '範囲2体2連風刃＋攻撃低下' }),
        sk('cd3_3', '大車輪タービン', 4, 2.02, 3, 'phys', 'area2', { buff: 'spd_up', breakPow: 32, vfx: 's3_ch_wind_03', desc: '範囲2体へ3連回転風刃ギア＋速度上昇' })
      ]
    },
    {
      id: 'ch_wind_04', name: 'スズネ', title: '風詠の巫女', sprite: 'ch_wind_04',
      rarity: 'SR', element: 'wind', race: 'god', cls: 'priest',
      base: { hp: 1080, atk: 84, mag: 164, def: 112, mdef: 156, spd: 124 },
      abilities: [
        ab('風韻の癒やし', 'heal_up', 0.20, '回復量+20%'),
        ab('追い風の調和', 'party_spd', 0.12, '味方全体速度+12%'),
        ab('軽やかな祈り', 'start_bp', 2, '戦闘開始時BP+2')
      ],
      skills: [
        sk('cd4_1', '風鈴の調べ', 0, 1.00, 1, 'magic', 'single', { heal: 0.10, breakPow: 14, desc: '単体風魔法＋味方1体小回復' }),
        sk('cd4_2', 'そよ風の息吹', 2, 0, 1, 'magic', 'ally_area', { heal: 0.34, buff: 'spd_up', desc: '味方2体回復＋速度上昇' }),
        sk('cd4_3', '翠風の神楽舞', 4, 0, 1, 'magic', 'all_ally', { heal: 0.48, buff: 'spd_up', vfx: 's3_ch_wind_04', desc: '味方全体へ大回復＋全体速度上昇の風幕' })
      ]
    },

    // --- LIGHT (4) ---
    {
      id: 'ch_light_01', name: 'ヒカリ', title: '天剣の戦乙女', sprite: 'ch_light_01',
      rarity: 'MR', element: 'light', race: 'god', cls: 'warrior',
      base: { hp: 1260, atk: 202, mag: 128, def: 136, mdef: 134, spd: 128 },
      abilities: [
        ab('聖剣の威光', 'atk_up_pct', 0.22, '物理攻撃+22%'),
        ab('天界の導き', 'party_atk', 0.12, '味方全体攻撃・魔力+12%'),
        ab('光輝の連閃', 'elem_up', 0.22, '光属性ダメージ+22%')
      ],
      skills: [
        sk('cl1_1', '光剣一閃', 0, 1.10, 1, 'phys', 'single', { breakPow: 20, desc: '単体聖光剣撃' }),
        sk('cl1_2', '白銀突き', 3, 1.58, 2, 'phys', 'area2', { buff: 'atk_up', breakPow: 28, desc: '範囲2体2連光剣＋攻撃上昇' }),
        sk('cl1_3', '黄金の天剣雨', 6, 2.26, 3, 'phys', 'all', { buff: 'atk_up', breakPow: 38, vfx: 's3_ch_light_01', desc: '降り注ぐ無数の黄金光剣で敵全体へ3連聖光斬' })
      ]
    },
    {
      id: 'ch_light_02', name: 'マヒロ', title: '白光の賢者', sprite: 'ch_light_02',
      rarity: 'SSR', element: 'light', race: 'human', cls: 'wizard',
      base: { hp: 980, atk: 82, mag: 192, def: 96, mdef: 150, spd: 120 },
      abilities: [
        ab('光脈演算', 'mag_up_pct', 0.18, '魔法攻撃+18%'),
        ab('白昼の輝き', 'elem_up', 0.18, '光属性ダメージ+18%'),
        ab('叡智の循環', 'bp_regen', 1, '3行動ごとにBP+1')
      ],
      skills: [
        sk('cl2_1', '閃光弾', 0, 1.06, 1, 'magic', 'single', { breakPow: 16, desc: '単体光魔法' }),
        sk('cl2_2', '白輝放射', 3, 1.50, 2, 'magic', 'area3', { debuff: 'def_down', breakPow: 24, desc: '範囲3体2連光魔法＋防御低下' }),
        sk('cl2_3', '七色収束光', 4, 2.18, 3, 'magic', 'area2', { buff: 'atk_up', breakPow: 34, vfx: 's3_ch_light_02', desc: '七色の収束光束で範囲2体へ3連魔法' })
      ]
    },
    {
      id: 'ch_light_03', name: 'ユノ', title: '朝露の妖精聖女', sprite: 'ch_light_03',
      rarity: 'R', element: 'light', race: 'fairy', cls: 'priest',
      base: { hp: 1000, atk: 78, mag: 158, def: 102, mdef: 154, spd: 118 },
      abilities: [
        ab('光の雫', 'heal_up', 0.20, '回復量+20%'),
        ab('妖精の羽衣', 'dmg_cut', 0.12, '被ダメージ12%軽減'),
        ab('祝福の連鎖', 'start_bp', 2, '戦闘開始時BP+2')
      ],
      skills: [
        sk('cl3_1', '朝露の光玉', 0, 1.00, 1, 'magic', 'single', { heal: 0.10, breakPow: 14, desc: '単体光魔法＋小回復' }),
        sk('cl3_2', '陽だまりの癒やし', 2, 0, 1, 'magic', 'ally_area', { heal: 0.36, buff: 'atk_up', desc: '味方2体回復＋攻撃上昇' }),
        sk('cl3_3', '極光の恩寵', 3, 0, 1, 'magic', 'ally_single', { heal: 0.80, buff: 'regen', vfx: 's3_ch_light_03', desc: '味方単体を極大回復＋継続回復と攻撃上昇' })
      ]
    },
    {
      id: 'ch_light_04', name: 'ハルカ', title: '煌竜の弓手', sprite: 'ch_light_04',
      rarity: 'N', element: 'light', race: 'dragon', cls: 'archer',
      base: { hp: 1020, atk: 162, mag: 98, def: 102, mdef: 100, spd: 126 },
      abilities: [
        ab('竜眼照準', 'crit_up', 0.18, 'クリティカル率+18%'),
        ab('閃光矢', 'elem_up', 0.15, '光属性ダメージ+15%'),
        ab('追撃の煌めき', 'break_dmg', 0.25, 'BREAK中ダメージ+25%')
      ],
      skills: [
        sk('cl4_1', '光矢射ち', 0, 1.04, 1, 'phys', 'single', { breakPow: 18, desc: '単体光射撃' }),
        sk('cl4_2', '光の矢雨', 3, 1.42, 2, 'phys', 'area2', { breakPow: 24, desc: '範囲2体2連光矢' }),
        sk('cl4_3', '流星貫通槍矢', 4, 2.24, 3, 'phys', 'single', { buff: 'atk_up', breakPow: 36, vfx: 's3_ch_light_04', desc: '単体へ超高密度の3連流星光矢' })
      ]
    },

    // --- DARK (4) ---
    {
      id: 'ch_dark_01', name: 'カゲロウ', title: '断罪の影刃', sprite: 'ch_dark_01',
      rarity: 'LR', element: 'dark', race: 'monster', cls: 'assassin',
      base: { hp: 1020, atk: 198, mag: 112, def: 96, mdef: 100, spd: 148 },
      abilities: [
        ab('影殺の極意', 'crit_up', 0.26, 'クリティカル率+26%'),
        ab('断頭の一撃', 'break_dmg', 0.34, 'BREAK中ダメージ+34%'),
        ab('漆黒の刃', 'elem_up', 0.20, '闇属性ダメージ+20%')
      ],
      skills: [
        sk('ck1_1', '影切り双刃', 0, 1.06, 2, 'phys', 'single', { breakPow: 18, desc: '単体2連闇斬撃' }),
        sk('ck1_2', '悪夢三連斬', 3, 1.54, 3, 'phys', 'single', { ailment: 'poison', breakPow: 26, desc: '単体3連闇斬＋毒付与' }),
        sk('ck1_3', '黒月の断頭刃', 5, 2.52, 2, 'phys', 'single', { debuff: 'def_down', breakPow: 44, vfx: 's3_ch_dark_01', desc: '空間を断ち切る単体極大三日月斬＋防御低下' })
      ]
    },
    {
      id: 'ch_dark_02', name: 'ツクヨ', title: '深闇の竜術師', sprite: 'ch_dark_02',
      rarity: 'UR', element: 'dark', race: 'dragon', cls: 'wizard',
      base: { hp: 1040, atk: 88, mag: 202, def: 100, mdef: 148, spd: 118 },
      abilities: [
        ab('深闇の魔力', 'mag_up_pct', 0.20, '魔法攻撃+20%'),
        ab('重力崩壊', 'elem_up', 0.20, '闇属性ダメージ+20%'),
        ab('闇気吸収', 'start_bp', 2, '戦闘開始時BP+2')
      ],
      skills: [
        sk('ck2_1', '常闇弾', 0, 1.08, 1, 'magic', 'single', { breakPow: 16, desc: '単体闇魔法' }),
        sk('ck2_2', '闇鎖縛り', 3, 1.50, 2, 'magic', 'area3', { debuff: 'atk_down', breakPow: 24, desc: '範囲3体2連闇魔法＋攻撃低下' }),
        sk('ck2_3', '黒渦重圧陣', 6, 2.18, 2, 'magic', 'all', { debuff: 'def_down', ailment: 'poison', breakPow: 36, vfx: 's3_ch_dark_02', desc: '重力渦で敵全体へ2連闇魔法＋防御低下・毒' })
      ]
    },
    {
      id: 'ch_dark_03', name: 'グレン', title: '紅棘の黒騎士', sprite: 'ch_dark_03',
      rarity: 'SR', element: 'dark', race: 'human', cls: 'knight',
      base: { hp: 1380, atk: 148, mag: 98, def: 152, mdef: 130, spd: 100 },
      abilities: [
        ab('黒鉄装甲', 'dmg_cut', 0.16, '被ダメージ16%軽減'),
        ab('棘の威圧', 'break_up', 0.24, 'ブレイク削り+24%'),
        ab('血戦の鼓動', 'atk_up_pct', 0.14, '物理攻撃+14%')
      ],
      skills: [
        sk('ck3_1', '黒槍突き', 0, 1.04, 1, 'phys', 'single', { breakPow: 22, desc: '単体闇槍撃' }),
        sk('ck3_2', '棘壁の反撃', 3, 1.42, 1, 'phys', 'area2', { buff: 'def_up', debuff: 'atk_down', breakPow: 26, desc: '範囲2体闇攻撃＋自身防御上昇・敵攻撃低下' }),
        sk('ck3_3', '紅棘二連槍', 4, 2.08, 2, 'phys', 'area2', { heal: 0.18, breakPow: 34, vfx: 's3_ch_dark_03', desc: '範囲2体へ2連暗紅棘槍＋自身回復' })
      ]
    },
    {
      id: 'ch_dark_04', name: 'ロク号', title: '電子妨害機兵', sprite: 'ch_dark_04',
      rarity: 'N', element: 'dark', race: 'machine', cls: 'mechanic',
      base: { hp: 1080, atk: 154, mag: 112, def: 114, mdef: 108, spd: 122 },
      abilities: [
        ab('電子妨害', 'start_bp', 2, '戦闘開始時BP+2'),
        ab('弱点解析', 'break_up', 0.20, 'ブレイク削り+20%'),
        ab('暗黒回路', 'elem_up', 0.15, '闇属性ダメージ+15%')
      ],
      skills: [
        sk('ck4_1', '雑音機銃弾', 0, 1.04, 1, 'phys', 'single', { breakPow: 18, desc: '単体闇機工弾' }),
        sk('ck4_2', '妨害パルス', 3, 1.40, 2, 'phys', 'area2', { debuff: 'def_down', breakPow: 24, desc: '範囲2体2連＋防御低下' }),
        sk('ck4_3', '全帯域停電嵐', 5, 1.84, 2, 'phys', 'all', { debuff: 'atk_down', ailment: 'stun', breakPow: 30, vfx: 's3_ch_dark_04', desc: '敵全体へ2連電磁嵐＋攻撃低下・気絶' })
      ]
    },

    // --- NEUTRAL (4) ---
    {
      id: 'ch_neutral_01', name: 'ソウジ', title: '無銘の銀剣聖', sprite: 'ch_neutral_01',
      rarity: 'LR', element: 'neutral', race: 'human', cls: 'warrior',
      base: { hp: 1220, atk: 196, mag: 100, def: 128, mdef: 114, spd: 132 },
      abilities: [
        ab('無心の剣境', 'atk_up_pct', 0.22, '物理攻撃+22%'),
        ab('見切りの構え', 'crit_up', 0.24, 'クリティカル率+24%'),
        ab('八方連撃', 'multi_up', 0.18, '連撃ダメージ+18%')
      ],
      skills: [
        sk('cn1_1', '銀閃二連', 0, 1.08, 2, 'phys', 'single', { breakPow: 18, desc: '単体2連銀閃斬' }),
        sk('cn1_2', '十文字三連斬', 3, 1.54, 3, 'phys', 'area2', { breakPow: 28, desc: '範囲2体3連斬撃' }),
        sk('cn1_3', '無明五連一閃', 5, 2.48, 5, 'phys', 'single', { buff: 'atk_up', breakPow: 44, vfx: 's3_ch_neutral_01', desc: '単体へ銀白の5連八方一閃＋攻撃上昇' })
      ]
    },
    {
      id: 'ch_neutral_02', name: 'カンナ9', title: '軌道砲撃機兵', sprite: 'ch_neutral_02',
      rarity: 'UR', element: 'neutral', race: 'machine', cls: 'mechanic',
      base: { hp: 1240, atk: 188, mag: 130, def: 134, mdef: 124, spd: 114 },
      abilities: [
        ab('衛星照準', 'start_bp', 3, '戦闘開始時BP+3'),
        ab('高出力砲身', 'atk_up_pct', 0.18, '物理攻撃+18%'),
        ab('広域照射', 'break_up', 0.22, 'ブレイク削り+22%')
      ],
      skills: [
        sk('cn2_1', '荷電単砲', 0, 1.06, 1, 'phys', 'single', { breakPow: 20, desc: '単体無属性荷電砲' }),
        sk('cn2_2', '三連誘導弾', 3, 1.50, 3, 'phys', 'area3', { breakPow: 26, desc: '範囲3体3連ミサイル' }),
        sk('cn2_3', '軌道衛星照射砲', 6, 2.16, 2, 'phys', 'all', { debuff: 'def_down', breakPow: 38, vfx: 's3_ch_neutral_02', desc: '軌道衛星砲で敵全体へ2連照射＋防御低下' })
      ]
    },
    {
      id: 'ch_neutral_03', name: 'ジン', title: '音速の銀狼', sprite: 'ch_neutral_03',
      rarity: 'R', element: 'neutral', race: 'beast', cls: 'assassin',
      base: { hp: 940, atk: 166, mag: 88, def: 88, mdef: 90, spd: 144 },
      abilities: [
        ab('音速疾走', 'spd_up_pct', 0.16, '速度+16%'),
        ab('疾風連打', 'multi_up', 0.16, '連撃ダメージ+16%'),
        ab('白銀の牙', 'crit_up', 0.18, 'クリティカル率+18%')
      ],
      skills: [
        sk('cn3_1', '銀爪二連', 0, 1.02, 2, 'phys', 'single', { breakPow: 16, desc: '単体2連音速爪' }),
        sk('cn3_2', '白狼三連牙', 3, 1.42, 3, 'phys', 'area2', { breakPow: 24, desc: '範囲2体3連音速打' }),
        sk('cn3_3', '音速四連撃', 4, 2.08, 4, 'phys', 'area2', { buff: 'spd_up', breakPow: 34, vfx: 's3_ch_neutral_03', desc: '範囲2体へ4連衝撃波＋速度上昇' })
      ]
    },
    {
      id: 'ch_neutral_04', name: 'サツキ', title: '境界の銀術師', sprite: 'ch_neutral_04',
      rarity: 'SSR', element: 'neutral', race: 'monster', cls: 'wizard',
      base: { hp: 1000, atk: 86, mag: 194, def: 96, mdef: 148, spd: 120 },
      abilities: [
        ab('境界の叡智', 'mag_up_pct', 0.20, '魔法攻撃+20%'),
        ab('無属性極大化', 'elem_up', 0.18, '無属性ダメージ+18%'),
        ab('彗星の加速', 'party_spd', 0.10, '味方全体速度+10%')
      ],
      skills: [
        sk('cn4_1', '銀星弾', 0, 1.06, 1, 'magic', 'single', { breakPow: 16, desc: '単体銀星魔法' }),
        sk('cn4_2', '彗星雨', 4, 1.54, 2, 'magic', 'area3', { breakPow: 24, desc: '範囲3体2連彗星魔法' }),
        sk('cn4_3', '銀白の大彗星', 3, 2.04, 2, 'magic', 'all', { buff: 'spd_up', breakPow: 32, vfx: 's3_ch_neutral_04', desc: '技2より軽BPで放つ敵全体2連大彗星＋速度上昇' })
      ]
    }
  ];

  const CHAR_MAP = Object.create(null);
  for (const c of CHARACTERS) CHAR_MAP[c.id] = c;

  G.CHARACTERS = CHARACTERS;
  G.CHAR_MAP = CHAR_MAP;
  G.DATA_CHARS = { CHARACTERS, CHAR_MAP };
})(window.G = window.G || {});
