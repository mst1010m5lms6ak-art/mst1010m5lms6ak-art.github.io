'use strict';

window.GAME = window.GAME || {};

(function (G) {
  // Helper to construct concise, distinct skills (Strength strictly 1 < 2 < 3; CT system)
  function sk(name, dmgType, scope, power, hits, ct, brk, extra) {
    return Object.assign({
      name,
      dmgType, // '物理' | '魔法' | '回復' | '支援'
      scope,   // '単体' | '範囲' | '全体' | '味方単体' | '味方全体' | '自身'
      power,
      hits: hits || 1,
      ct: ct || 0,
      brk: brk || 10,
      buff: null,
      debuff: null,
      status: null,
      statusChance: 0,
      cleanse: false,
      healRatio: 0,
      shieldRatio: 0,
      atbGain: 0
    }, extra || {});
  }

  function ab(name, kind, val, desc) {
    return { name, kind, val, desc };
  }

  // =========================================================================
  // ALL 24 HEROES (H01-H24)
  // Balanced across 7 Rarities (N:3, R:4, SR:4, SSR:4, UR:3, LR:3, MR:3),
  // 6 Elements (4 each!), 7 Races (3-6 each!), 7 Classes (3-4 each!)
  // =========================================================================
  const HEROES = [
    {
      id: 'H01', name: '星詠みの琥珀', rarity: 'SSR', race: '人間', element: '水', class: 'ウィザード', mount: null,
      base: { hp: 820, patk: 62, matk: 148, pdef: 70, mdef: 118, spd: 108, luck: 95 },
      skills: [
        sk('水星弾', '魔法', '単体', 1.00, 1, 0, 12, { desc: '水魔弾を放つ基本魔術。' }),
        sk('蒼穹の潮陣', '魔法', '範囲', 1.48, 2, 2, 20, { status: 'freeze', statusChance: 0.45, desc: '敵2体を凍てつく水流で包み凍結を狙う。' }),
        sk('天星の羅針', '魔法', '全体', 2.25, 3, 4, 34, { debuff: 'defDown', desc: '星図の羅針盤を展開し敵全体へ3連星流撃＋防御低下。' })
      ],
      abilities: [
        ab('星海観測', 'matkPct', 0.15, '自身の魔攻+15%。'),
        ab('凍星連動', 'weakBonus', 0.18, '弱点攻撃時の与ダメージ+18%。'),
        ab('羅針の導き', 'startAtb', 20, '戦闘開始時のATBゲージ+20%。')
      ]
    },
    {
      id: 'H02', name: '峰越えのリド', rarity: 'N', race: '人間', element: '光', class: 'ナイト', mount: null,
      base: { hp: 1180, patk: 112, matk: 56, pdef: 142, mdef: 112, spd: 96, luck: 82 },
      skills: [
        sk('陽刃斬り', '物理', '単体', 1.00, 1, 0, 14, { desc: '堅実な一太刀で敵を斬りつける。' }),
        sk('嶺盾の構え', '支援', '味方全体', 0, 1, 3, 0, { buff: 'defUp', shieldRatio: 0.16, desc: '味方全体へ防御上昇と光の障壁を付与。' }),
        sk('烈日一閃', '物理', '範囲', 2.15, 2, 4, 38, { debuff: 'atkDown', desc: '太陽を背負う二連斬撃で敵2体の攻撃低下＋大BREAK。' })
      ],
      abilities: [
        ab('不動の嶺', 'hpPct', 0.18, '自身の最大HP+18%。'),
        ab('光壁の誓い', 'pdefPct', 0.18, '自身の物防+18%。'),
        ab('先陣守護', 'teamDefPct', 0.08, '味方全体の物防・魔防+8%。')
      ]
    },
    {
      id: 'H03', name: '翠森のリゼ', rarity: 'R', race: '妖精', element: '風', class: 'プリースト', mount: null,
      base: { hp: 890, patk: 54, matk: 132, pdef: 76, mdef: 126, spd: 114, luck: 102 },
      skills: [
        sk('翠葉の風弾', '魔法', '単体', 0.96, 1, 0, 10, { desc: '風の葉刃で敵単体を攻撃。' }),
        sk('森露の癒やし', '回復', '味方単体', 1.75, 1, 2, 0, { healRatio: 0.36, cleanse: true, desc: '味方1体を大きく回復し状態異常を浄化。' }),
        sk('世界樹の息吹', '回復', '味方全体', 2.20, 1, 4, 0, { healRatio: 0.42, buff: 'regen', cleanse: true, desc: '味方全体を大回復＋状態異常浄化＋継続回復を付与。' })
      ],
      abilities: [
        ab('森の恵み', 'healBonus', 0.22, '自身の回復技の効果+22%。'),
        ab('清風の歩み', 'spdPct', 0.12, '自身の速度+12%。'),
        ab('若葉の加護', 'turnRegen', 0.05, '自身の行動終了時にHP5%回復。')
      ]
    },
    {
      id: 'H04', name: '宵魔女ノエル', rarity: 'SR', race: '魔物', element: '闇', class: 'ウィザード', mount: null,
      base: { hp: 780, patk: 55, matk: 154, pdef: 66, mdef: 116, spd: 106, luck: 110 },
      skills: [
        sk('宵闇の火種', '魔法', '単体', 1.00, 1, 0, 12, { desc: '呪力の火の玉を放つ。' }),
        sk('呪薬の霧', '魔法', '全体', 1.38, 2, 3, 18, { status: 'seal', statusChance: 0.40, debuff: 'atkDown', desc: '敵全体へ呪霧を浴びせ呪縛と攻撃低下を狙う。' }),
        sk('夜の大釜', '魔法', '全体', 2.32, 3, 4, 30, { status: 'burn', statusChance: 0.65, desc: '星屑の闇釜が炸裂し敵全体へ3連大魔撃＋火傷付与。' })
      ],
      abilities: [
        ab('宵の秘薬', 'matkPct', 0.16, '自身の魔攻+16%。'),
        ab('災禍増幅', 'statusDmg', 0.20, '状態異常中の敵への与ダメージ+20%。'),
        ab('魔女の勘', 'luckPct', 0.18, '自身の運(会心)+18%。')
      ]
    },
    {
      id: 'H05', name: '白夜のエルダ', rarity: 'UR', race: '神', element: '光', class: 'プリースト', mount: null,
      base: { hp: 960, patk: 58, matk: 146, pdef: 88, mdef: 144, spd: 110, luck: 98 },
      skills: [
        sk('白光の矢', '魔法', '単体', 0.98, 1, 0, 12, { desc: '清らかな光の矢で敵を射抜く。' }),
        sk('聖灯の祈り', '回復', '味方全体', 1.45, 1, 3, 0, { healRatio: 0.28, buff: 'atkUp', desc: '味方全体を回復しつつ攻撃上昇を付与。' }),
        sk('白翼の誓約', '回復', '味方全体', 2.40, 1, 4, 0, { healRatio: 0.48, shieldRatio: 0.22, cleanse: true, desc: '白翼の聖光で全体大回復＋状態異常浄化＋強固な障壁。' })
      ],
      abilities: [
        ab('神域の光脈', 'healBonus', 0.25, '自身の回復技の効果+25%。'),
        ab('白夜の祝福', 'teamAtkPct', 0.08, '味方全体の物攻・魔攻+8%。'),
        ab('不滅の羽衣', 'mdefPct', 0.20, '自身の魔防+20%。')
      ]
    },
    {
      id: 'H06', name: '紅蓮のトウマ', rarity: 'SSR', race: '竜', element: '炎', class: 'アサシン', mount: null,
      base: { hp: 850, patk: 152, matk: 64, pdef: 74, mdef: 76, spd: 132, luck: 124 },
      skills: [
        sk('焔牙突き', '物理', '単体', 1.02, 2, 0, 12, { desc: '素早い炎の二連突き。' }),
        sk('火竜連斬', '物理', '単体', 1.72, 3, 2, 24, { status: 'burn', statusChance: 0.55, desc: '敵単体へ炎の3連斬撃＋火傷を狙う。' }),
        sk('紅蓮散華', '物理', '単体', 2.68, 5, 4, 38, { buff: 'critUp', desc: '炎の花弁が舞う超高速5連撃＋自身会心上昇。' })
      ],
      abilities: [
        ab('竜血の刃', 'patkPct', 0.16, '自身の物攻+16%。'),
        ab('疾風火脚', 'spdPct', 0.14, '自身の速度+14%。'),
        ab('連撃極意', 'critDmg', 0.24, '会心時のダメージ倍率+24%。')
      ]
    },
    {
      id: 'H07', name: '軌道士キラ', rarity: 'R', race: '人間', element: '風', class: 'アーチャー', mount: null,
      base: { hp: 810, patk: 136, matk: 68, pdef: 72, mdef: 84, spd: 124, luck: 118 },
      skills: [
        sk('風切り矢', '物理', '単体', 1.00, 1, 0, 13, { desc: '軌道を計算した精密射撃。' }),
        sk('追風連射', '物理', '範囲', 1.50, 3, 2, 22, { buff: 'spdUp', desc: '敵2体へ3連矢を浴びせ自身の速度上昇。' }),
        sk('軌道急降下', '物理', '全体', 2.22, 4, 4, 34, { debuff: 'spdDown', desc: '高空から4連の風矢雨を降らせ敵全体の速度低下。' })
      ],
      abilities: [
        ab('弾道解析', 'luckPct', 0.18, '自身の運(会心)+18%。'),
        ab('高空加速', 'spdPct', 0.12, '自身の速度+12%。'),
        ab('破風の矢尻', 'breakBonus', 0.25, '敵BREAKゲージの削り量+25%。')
      ]
    },
    {
      id: 'H08', name: '機関長ボルト', rarity: 'N', race: '人間', element: '無', class: 'メカニック', mount: null,
      base: { hp: 960, patk: 118, matk: 116, pdef: 106, mdef: 96, spd: 104, luck: 96 },
      skills: [
        sk('蒸気スパナ撃', '物理', '単体', 1.00, 1, 0, 15, { desc: '重厚な機巧具で叩きつける。' }),
        sk('過給整備', '支援', '味方全体', 0, 1, 3, 0, { buff: 'atkUp', atbGain: 15, desc: '味方全体の攻撃上昇＋ATBゲージ+15%。' }),
        sk('超重力パルス', '魔法', '全体', 2.18, 2, 4, 42, { debuff: 'defDown', desc: '重力炉を解放し敵全体へ防御低下＋強烈なBREAK撃。' })
      ],
      abilities: [
        ab('現場指揮', 'teamSpdPct', 0.08, '味方全体の速度+8%。'),
        ab('重機巧装甲', 'hpPct', 0.14, '自身の最大HP+14%。'),
        ab('粉砕出力', 'breakBonus', 0.30, '敵BREAKゲージの削り量+30%。')
      ]
    },
    {
      id: 'H09', name: '観測機イオ', rarity: 'SR', race: '機械', element: '水', class: 'ウィザード', mount: null,
      base: { hp: 840, patk: 56, matk: 146, pdef: 84, mdef: 122, spd: 112, luck: 104 },
      skills: [
        sk('氷光レーザー', '魔法', '単体', 1.00, 1, 0, 12, { desc: '収束した冷気光線で照射する。' }),
        sk('解析投影', '魔法', '範囲', 1.46, 2, 2, 22, { debuff: 'defDown', status: 'blind', statusChance: 0.45, desc: '敵2体へ防御低下と暗闇を狙う光学照射。' }),
        sk('星界投影', '魔法', '全体', 2.28, 3, 4, 32, { status: 'freeze', statusChance: 0.55, desc: '全天星界を投影し敵全体へ3連凍撃＋凍結付与。' })
      ],
      abilities: [
        ab('精密演算', 'matkPct', 0.14, '自身の魔攻+14%。'),
        ab('弱点照合', 'weakBonus', 0.22, '弱点攻撃時の与ダメージ+22%。'),
        ab('冷却循環', 'ctHaste', 0.12, '行動時のATB獲得+12%。')
      ]
    },
    {
      id: 'H10', name: '音律師ルカ', rarity: 'SR', race: '人間', element: '光', class: 'ウィザード', mount: null,
      base: { hp: 820, patk: 60, matk: 142, pdef: 74, mdef: 118, spd: 118, luck: 112 },
      skills: [
        sk('響光の音弾', '魔法', '単体', 1.00, 1, 0, 12, { desc: '澄んだ共鳴音で敵を撃つ。' }),
        sk('高揚の和音', '支援', '味方全体', 0, 1, 3, 0, { buff: 'spdUp', healRatio: 0.16, desc: '味方全体の速度上昇＋小回復。' }),
        sk('極彩音波', '魔法', '全体', 2.26, 4, 4, 32, { status: 'shock', statusChance: 0.55, desc: '極彩の4連共鳴波で敵全体を震わせ感電付与。' })
      ],
      abilities: [
        ab('開演の響き', 'startAtb', 25, '戦闘開始時のATBゲージ+25%。'),
        ab('調律共鳴', 'teamAtkPct', 0.08, '味方全体の物攻・魔攻+8%。'),
        ab('澄音増幅', 'matkPct', 0.14, '自身の魔攻+14%。')
      ]
    },
    {
      id: 'H11', name: '電脳猫ミオ', rarity: 'R', race: '獣', element: '風', class: 'アサシン', mount: null,
      base: { hp: 800, patk: 142, matk: 66, pdef: 70, mdef: 78, spd: 138, luck: 128 },
      skills: [
        sk('雷爪ひっかき', '物理', '単体', 1.00, 2, 0, 12, { desc: '帯電した爪で素早く2連撃。' }),
        sk('瞬電ステップ', '物理', '単体', 1.66, 3, 2, 22, { status: 'shock', statusChance: 0.55, desc: '3連電撃爪で敵単体を感電させる。' }),
        sk('雷猫乱舞', '物理', '範囲', 2.38, 5, 4, 34, { buff: 'spdUp', desc: '電光を纏う5連乱舞で敵2体を切り裂き速度上昇。' })
      ],
      abilities: [
        ab('猫脚加速', 'spdPct', 0.18, '自身の速度+18%。'),
        ab('電光会心', 'luckPct', 0.20, '自身の運(会心)+20%。'),
        ab('感電追撃', 'statusDmg', 0.20, '状態異常中の敵への与ダメージ+20%。')
      ]
    },
    {
      id: 'H12', name: '残光のゼン', rarity: 'UR', race: '機械', element: '闇', class: 'アサシン', mount: null,
      base: { hp: 840, patk: 158, matk: 72, pdef: 76, mdef: 84, spd: 136, luck: 130 },
      skills: [
        sk('残影斬', '物理', '単体', 1.02, 2, 0, 13, { desc: '残像を残す高速2連斬り。' }),
        sk('闇閃穿ち', '物理', '単体', 1.78, 3, 2, 26, { status: 'bleed', statusChance: 0.55, desc: '装甲を貫く3連撃で裂傷を与える。' }),
        sk('紫電残光', '物理', '単体', 2.82, 5, 4, 40, { debuff: 'defDown', desc: '紫電の軌跡を描く極速5連閃＋防御低下。' })
      ],
      abilities: [
        ab('光学迷彩', 'startAtb', 24, '戦闘開始時のATBゲージ+24%。'),
        ab('必殺機構', 'critDmg', 0.28, '会心時のダメージ倍率+28%。'),
        ab('暗殺回路', 'breakDmg', 0.28, 'BREAK中の敵への与ダメージ+28%。')
      ]
    },
    {
      id: 'H13', name: '火走りのジン', rarity: 'LR', race: '竜', element: '炎', class: 'ウォリアー', mount: 'バイク',
      base: { hp: 1080, patk: 162, matk: 64, pdef: 102, mdef: 86, spd: 128, luck: 110 },
      skills: [
        sk('爆炎ドライブ', '物理', '単体', 1.04, 1, 0, 15, { desc: 'バイクの加速を乗せた炎の一撃。' }),
        sk('紅蓮ホイール', '物理', '範囲', 1.65, 2, 2, 26, { status: 'burn', statusChance: 0.55, desc: '炎輪で敵2体を薙ぎ払い火傷を付与。' }),
        sk('焔の追い越し', '物理', '全体', 2.52, 4, 4, 40, { buff: 'atkUp', desc: '爆速ドリフトの4連焔波で敵全体を焼き払う＋自身攻撃上昇。' })
      ],
      abilities: [
        ab('竜焔エンジン', 'patkPct', 0.18, '自身の物攻+18%。'),
        ab('先頭爆走', 'startAtb', 22, '戦闘開始時のATBゲージ+22%。'),
        ab('炎輪突破', 'breakBonus', 0.25, '敵BREAKゲージの削り量+25%。')
      ]
    },
    {
      id: 'H14', name: '潮騒のマレ', rarity: 'SSR', race: '人間', element: '水', class: 'ナイト', mount: 'バイク',
      base: { hp: 1220, patk: 124, matk: 68, pdef: 146, mdef: 122, spd: 112, luck: 92 },
      skills: [
        sk('水輪タックル', '物理', '単体', 1.00, 1, 0, 15, { desc: '波飛沫を纏う機走突撃。' }),
        sk('防波バリア', '支援', '味方全体', 0, 1, 3, 0, { buff: 'defUp', shieldRatio: 0.18, desc: '味方全体へ水の障壁と防御上昇を展開。' }),
        sk('潮返し', '物理', '全体', 2.22, 3, 4, 40, { debuff: 'atkDown', desc: '逆巻く大潮の3連突進で敵全体の攻撃低下＋大BREAK。' })
      ],
      abilities: [
        ab('防波装甲', 'hpPct', 0.20, '自身の最大HP+20%。'),
        ab('潮風の加護', 'teamDefPct', 0.10, '味方全体の物防・魔防+10%。'),
        ab('逆波反撃', 'turnRegen', 0.06, '行動終了時に自身のHP6%回復。')
      ]
    },
    {
      id: 'H15', name: '風読みのフィン', rarity: 'LR', race: '妖精', element: '風', class: 'アーチャー', mount: 'バイク',
      base: { hp: 860, patk: 158, matk: 70, pdef: 76, mdef: 92, spd: 142, luck: 134 },
      skills: [
        sk('疾風騎射', '物理', '単体', 1.02, 2, 0, 12, { desc: '走行しながらの正確な2連射。' }),
        sk('翠嵐ショット', '物理', '範囲', 1.62, 3, 2, 24, { debuff: 'spdDown', desc: '敵2体へ3連の風矢を叩き込み速度低下。' }),
        sk('隼の早射ち', '物理', '全体', 2.48, 5, 4, 36, { buff: 'critUp', desc: '隼のごとき5連嵐射で敵全体を貫き会心上昇。' })
      ],
      abilities: [
        ab('神速の風読み', 'spdPct', 0.20, '自身の速度+20%。'),
        ab('連射の極み', 'critDmg', 0.26, '会心時のダメージ倍率+26%。'),
        ab('順風満帆', 'teamSpdPct', 0.10, '味方全体の速度+10%。')
      ]
    },
    {
      id: 'H16', name: '暁鐘のユラ', rarity: 'MR', race: '神', element: '光', class: 'プリースト', mount: 'バイク',
      base: { hp: 1020, patk: 64, matk: 158, pdef: 96, mdef: 152, spd: 124, luck: 110 },
      skills: [
        sk('暁光の鐘音', '魔法', '単体', 1.02, 1, 0, 12, { desc: '朝の鐘のごとき光波で敵を打つ。' }),
        sk('黎明の疾走', '回復', '味方全体', 1.55, 1, 2, 0, { healRatio: 0.30, buff: 'spdUp', atbGain: 14, desc: '味方全体回復＋速度上昇＋ATB+14%。' }),
        sk('曙の祝祷', '回復', '味方全体', 2.60, 1, 4, 0, { healRatio: 0.52, buff: 'atkUp', shieldRatio: 0.24, cleanse: true, desc: '曙光が戦場を満たし全体極大回復＋攻撃上昇＋障壁＋浄化。' })
      ],
      abilities: [
        ab('暁天の聖鐘', 'healBonus', 0.30, '自身の回復技の効果+30%。'),
        ab('先駆けの聖光', 'startAtb', 28, '戦闘開始時のATBゲージ+28%。'),
        ab('祝祷の輪', 'teamAtkPct', 0.12, '味方全体の物攻・魔攻+12%。')
      ]
    },
    {
      id: 'H17', name: '夜渡りのキリ', rarity: 'MR', race: '獣', element: '闇', class: 'アサシン', mount: 'バイク',
      base: { hp: 880, patk: 168, matk: 70, pdef: 80, mdef: 86, spd: 144, luck: 138 },
      skills: [
        sk('黒羽ダッシュ', '物理', '単体', 1.04, 2, 0, 14, { desc: '闇夜を切り裂くバイク2連斬。' }),
        sk('影鴉の急襲', '物理', '単体', 1.84, 3, 2, 26, { status: 'bleed', statusChance: 0.65, debuff: 'defDown', desc: '3連急襲で防御低下と裂傷を同時に刻む。' }),
        sk('夜鴉返し', '物理', '単体', 2.95, 5, 4, 42, { buff: 'critUp', desc: '漆黒の旋回から放つ必殺5連斬＋自身会心上昇。' })
      ],
      abilities: [
        ab('夜王の牙', 'patkPct', 0.20, '自身の物攻+20%。'),
        ab('暗夜最速', 'spdPct', 0.18, '自身の速度+18%。'),
        ab('破砕斬滅', 'breakDmg', 0.32, 'BREAK中の敵への与ダメージ+32%。')
      ]
    },
    {
      id: 'H18', name: '鉄路のナギ', rarity: 'MR', race: '機械', element: '無', class: 'メカニック', mount: 'バイク',
      base: { hp: 1040, patk: 148, matk: 148, pdef: 112, mdef: 108, spd: 130, luck: 114 },
      skills: [
        sk('軌条ショット', '物理', '単体', 1.04, 2, 0, 16, { desc: '二連装レール弾を撃ち込む。' }),
        sk('全速オーバードライブ', '支援', '味方全体', 0, 1, 3, 0, { buff: 'atkUp', atbGain: 20, desc: '味方全体へ攻撃上昇＋ATBゲージ+20%の超加速支援。' }),
        sk('六速全開', '物理', '全体', 2.60, 6, 4, 48, { debuff: 'defDown', desc: '6段変速フルスロットルの6連轟撃＋防御低下＋超BREAK。' })
      ],
      abilities: [
        ab('六連機関', 'breakBonus', 0.35, '敵BREAKゲージの削り量+35%。'),
        ab('鉄路同調', 'teamSpdPct', 0.12, '味方全体の速度+12%。'),
        ab('万能出力', 'patkPct', 0.18, '自身の物攻・魔攻+18%。')
      ]
    },
    // === 6 NEW pxforge HEROES (H19-H24) ===
    {
      id: 'H19', name: '獄炎のガルド', rarity: 'LR', race: '魔物', element: '炎', class: 'ウォリアー', mount: null,
      base: { hp: 1140, patk: 164, matk: 62, pdef: 110, mdef: 84, spd: 106, luck: 104 },
      skills: [
        sk('黒炎大剣', '物理', '単体', 1.04, 1, 0, 16, { desc: '灼熱の大剣で敵を叩き割る。' }),
        sk('熔岩裂き', '物理', '範囲', 1.66, 2, 2, 28, { status: 'burn', statusChance: 0.60, desc: '敵2体を炎の2連断撃で焼き火傷付与。' }),
        sk('業火断罪', '物理', '単体', 2.86, 3, 4, 44, { debuff: 'defDown', desc: '獄炎を纏う大剣3連断罪＋防御低下＋大BREAK。' })
      ],
      abilities: [
        ab('魔炎の剛腕', 'patkPct', 0.20, '自身の物攻+20%。'),
        ab('焦土の覇気', 'statusDmg', 0.24, '状態異常中の敵への与ダメージ+24%。'),
        ab('不屈の角', 'hpPct', 0.16, '自身の最大HP+16%。')
      ]
    },
    {
      id: 'H20', name: '蒼鱗のレイナ', rarity: 'UR', race: '竜', element: '水', class: 'ウォリアー', mount: null,
      base: { hp: 1080, patk: 152, matk: 78, pdef: 108, mdef: 102, spd: 114, luck: 102 },
      skills: [
        sk('蒼槍突き', '物理', '単体', 1.02, 1, 0, 15, { desc: '水流を纏った戦斧槍の鋭突。' }),
        sk('龍渦薙ぎ', '物理', '範囲', 1.58, 2, 2, 26, { status: 'freeze', statusChance: 0.45, desc: '敵2体を蒼い水流で薙ぎ払い凍結を狙う。' }),
        sk('蒼海龍裂', '物理', '全体', 2.42, 4, 4, 38, { buff: 'defUp', desc: '蒼龍の奔流4連撃で敵全体を押し流し自身の防御上昇。' })
      ],
      abilities: [
        ab('蒼竜の鱗', 'pdefPct', 0.18, '自身の物防+18%。'),
        ab('奔流連撃', 'patkPct', 0.16, '自身の物攻+16%。'),
        ab('海竜の誇り', 'weakBonus', 0.20, '弱点攻撃時の与ダメージ+20%。')
      ]
    },
    {
      id: 'H21', name: '鉄殻のドラン', rarity: 'R', race: '魔物', element: '無', class: 'ナイト', mount: null,
      base: { hp: 1280, patk: 116, matk: 52, pdef: 152, mdef: 116, spd: 92, luck: 80 },
      skills: [
        sk('鉄槌砕き', '物理', '単体', 1.00, 1, 0, 18, { desc: '重い戦槌で敵の体勢を崩す。' }),
        sk('大盾号令', '支援', '味方全体', 0, 1, 3, 0, { buff: 'defUp', shieldRatio: 0.20, desc: '味方全体へ大盾の障壁と防御上昇を付与。' }),
        sk('金剛障壁', '物理', '全体', 2.12, 2, 4, 44, { buff: 'regen', desc: '大地を砕く鉄槌衝撃波で敵全体大BREAK＋自身継続回復。' })
      ],
      abilities: [
        ab('金剛殻', 'hpPct', 0.22, '自身の最大HP+22%。'),
        ab('鉄壁の構え', 'pdefPct', 0.22, '自身の物防+22%。'),
        ab('破甲戦槌', 'breakBonus', 0.28, '敵BREAKゲージの削り量+28%。')
      ]
    },
    {
      id: 'H22', name: '紅牙のソラ', rarity: 'N', race: '獣', element: '炎', class: 'アーチャー', mount: null,
      base: { hp: 830, patk: 138, matk: 62, pdef: 72, mdef: 78, spd: 126, luck: 120 },
      skills: [
        sk('火矢射ち', '物理', '単体', 1.00, 1, 0, 12, { desc: '炎を灯した矢を素早く放つ。' }),
        sk('狼牙三連矢', '物理', '範囲', 1.54, 3, 2, 22, { status: 'burn', statusChance: 0.50, desc: '敵2体へ3連の火矢を射込み火傷を狙う。' }),
        sk('火狼連矢', '物理', '全体', 2.26, 4, 4, 34, { buff: 'critUp', desc: '炎狼の咆哮と共に4連火矢雨を放ち会心上昇。' })
      ],
      abilities: [
        ab('紅狼の嗅覚', 'luckPct', 0.20, '自身の運(会心)+20%。'),
        ab('野火の矢羽', 'patkPct', 0.14, '自身の物攻+14%。'),
        ab('疾駆の脚', 'spdPct', 0.14, '自身の速度+14%。')
      ]
    },
    {
      id: 'H23', name: '冥刃のセツナ', rarity: 'SSR', race: '神', element: '闇', class: 'ウォリアー', mount: null,
      base: { hp: 1020, patk: 158, matk: 94, pdef: 94, mdef: 108, spd: 120, luck: 118 },
      skills: [
        sk('黄昏太刀', '物理', '単体', 1.02, 1, 0, 15, { desc: '闇の大太刀で静かに一閃。' }),
        sk('冥界の二太刀', '物理', '範囲', 1.62, 2, 2, 26, { status: 'seal', statusChance: 0.45, desc: '敵2体を両断し呪縛を刻む。' }),
        sk('黄昏の断界', '物理', '全体', 2.48, 3, 4, 38, { debuff: 'atkDown', desc: '境界を断つ3連大太刀閃で敵全体へ大打撃＋攻撃低下。' })
      ],
      abilities: [
        ab('神闇の刃', 'patkPct', 0.18, '自身の物攻+18%。'),
        ab('黄昏の光輪', 'breakDmg', 0.26, 'BREAK中の敵への与ダメージ+26%。'),
        ab('幽冥の羽', 'mdefPct', 0.18, '自身の魔防+18%。')
      ]
    },
    {
      id: 'H24', name: '歯車妖精ピコ', rarity: 'SR', race: '妖精', element: '無', class: 'メカニック', mount: null,
      base: { hp: 860, patk: 110, matk: 138, pdef: 86, mdef: 102, spd: 122, luck: 114 },
      skills: [
        sk('歯車ショット', '魔法', '単体', 1.00, 2, 0, 14, { desc: '回転する小型歯車弾を2連射。' }),
        sk('妖精の応急修理', '回復', '味方全体', 1.35, 1, 3, 0, { healRatio: 0.24, buff: 'spdUp', desc: '味方全体のHPを修復しつつ速度上昇を付与。' }),
        sk('星輪機巧砲', '魔法', '全体', 2.34, 4, 4, 40, { debuff: 'defDown', desc: '大歯車を連動させた4連星輪砲で敵全体防御低下＋大BREAK。' })
      ],
      abilities: [
        ab('精密歯車', 'breakBonus', 0.30, '敵BREAKゲージの削り量+30%。'),
        ab('軽快羽ばたき', 'spdPct', 0.16, '自身の速度+16%。'),
        ab('星輪共鳴', 'teamSpdPct', 0.08, '味方全体の速度+8%。')
      ]
    }
  ];

  // =========================================================================
  // ALL 12 GENERAL ENEMIES (E01-E12) — 0 Abilities, 2 Skills, ZERO insects!
  // =========================================================================
  const ENEMIES = [
    { id:'E01', name:'鈴音狐',     role:'enemy', rarity:'N',   race:'獣',   element:'風', class:'アサシン',   base:{hp:520,patk:88,matk:55,pdef:52,mdef:56,spd:116,luck:90},  brkMax:60,  abilities:[], skills:[sk('風尾払い','物理','単体',1.00,1,0,0), sk('鈴音連爪','物理','単体',1.42,2,3,0,{debuff:'spdDown'})] },
    { id:'E02', name:'灯竜の仔',   role:'enemy', rarity:'N',   race:'竜',   element:'炎', class:'ウォリアー', base:{hp:600,patk:94,matk:66,pdef:64,mdef:58,spd:98,luck:80},   brkMax:70,  abilities:[], skills:[sk('火の粉噛み','物理','単体',1.00,1,0,0), sk('灯火ブレス','魔法','範囲',1.35,2,3,0,{status:'burn',statusChance:0.35})] },
    { id:'E03', name:'雪梟',       role:'enemy', rarity:'N',   race:'妖精', element:'風', class:'アーチャー', base:{hp:500,patk:86,matk:68,pdef:50,mdef:68,spd:114,luck:96},  brkMax:55,  abilities:[], skills:[sk('雪羽飛ばし','物理','単体',1.00,1,0,0), sk('白嵐滑空','物理','範囲',1.34,2,3,0,{status:'blind',statusChance:0.35})] },
    { id:'E04', name:'苔帽子',     role:'enemy', rarity:'R',   race:'魔物', element:'風', class:'プリースト', base:{hp:580,patk:58,matk:86,pdef:62,mdef:78,spd:96,luck:82},   brkMax:65,  abilities:[], skills:[sk('胞子弾','魔法','単体',0.96,1,0,0), sk('森苔の癒やし','回復','味方全体',1.20,1,3,0,{healRatio:0.22})] },
    { id:'E05', name:'蜜冠ゼリー', role:'enemy', rarity:'R',   race:'魔物', element:'光', class:'プリースト', base:{hp:620,patk:60,matk:88,pdef:68,mdef:82,spd:94,luck:86},   brkMax:65,  abilities:[], skills:[sk('蜜弾飛び','魔法','単体',0.96,1,0,0), sk('王冠の恵み','回復','味方全体',1.25,1,3,0,{healRatio:0.24,buff:'defUp'})] },
    { id:'E06', name:'氷晶巨兵',   role:'enemy', rarity:'R',   race:'魔物', element:'水', class:'ナイト',     base:{hp:780,patk:92,matk:60,pdef:98,mdef:76,spd:84,luck:70},   brkMax:90,  abilities:[], skills:[sk('氷拳打ち','物理','単体',1.02,1,0,0), sk('氷結障壁','支援','味方全体',0,1,3,0,{buff:'defUp',shieldRatio:0.15})] },
    { id:'E07', name:'監視球',     role:'enemy', rarity:'SR',  race:'機械', element:'炎', class:'メカニック', base:{hp:560,patk:66,matk:98,pdef:66,mdef:74,spd:110,luck:94},  brkMax:65,  abilities:[], skills:[sk('熱線スキャン','魔法','単体',1.00,1,0,0), sk('赤外掃射','魔法','範囲',1.40,2,3,0,{status:'burn',statusChance:0.35})] },
    { id:'E08', name:'衛星歩兵',   role:'enemy', rarity:'SR',  race:'機械', element:'無', class:'ナイト',     base:{hp:760,patk:96,matk:58,pdef:96,mdef:82,spd:92,luck:76},   brkMax:85,  abilities:[], skills:[sk('装甲突き','物理','単体',1.02,1,0,0), sk('軌道防御陣','物理','範囲',1.36,2,3,0,{debuff:'atkDown'})] },
    { id:'E09', name:'浮遊探査艇', role:'enemy', rarity:'SR',  race:'機械', element:'無', class:'メカニック', base:{hp:610,patk:68,matk:100,pdef:72,mdef:86,spd:112,luck:98}, brkMax:70,  abilities:[], skills:[sk('探査ビーム','魔法','単体',1.00,1,0,0), sk('電磁パルス','魔法','全体',1.32,2,3,0,{status:'shock',statusChance:0.35})] },
    { id:'E10', name:'回路猟犬',   role:'enemy', rarity:'SSR', race:'機械', element:'闇', class:'アサシン',   base:{hp:640,patk:108,matk:64,pdef:66,mdef:68,spd:124,luck:108},brkMax:72,  abilities:[], skills:[sk('闇牙噛み','物理','単体',1.04,2,0,0), sk('高圧裂き','物理','単体',1.54,3,3,0,{status:'bleed',statusChance:0.40})] },
    { id:'E11', name:'迷子のゴースト',role:'enemy',rarity:'SSR',race:'魔物',element:'闇', class:'ウィザード', base:{hp:590,patk:56,matk:112,pdef:60,mdef:92,spd:108,luck:102},brkMax:68,  abilities:[], skills:[sk('幽火玉','魔法','単体',1.00,1,0,0), sk('迷宮の囁き','魔法','範囲',1.42,2,3,0,{status:'seal',statusChance:0.35})] },
    { id:'E12', name:'星海エイ',   role:'enemy', rarity:'SSR', race:'妖精', element:'水', class:'アーチャー', base:{hp:630,patk:98,matk:94,pdef:68,mdef:88,spd:118,luck:104},  brkMax:72,  abilities:[], skills:[sk('星水刃','物理','単体',1.02,1,0,0), sk('潮星連弾','魔法','範囲',1.45,3,3,0,{status:'freeze',statusChance:0.35})] }
  ];

  // =========================================================================
  // ALL 8 BOSSES (B01-B08) — 1~3 Abilities, 3 Skills (with bespoke Skill3 VFX!)
  // =========================================================================
  const BOSSES = [
    {
      id: 'B01', name: '五尾の月后・月白', role: 'boss', rarity: 'UR', race: '獣', element: '闇', class: 'ウィザード',
      base: { hp: 3200, patk: 95, matk: 162, pdef: 98, mdef: 138, spd: 116, luck: 112 }, brkMax: 160,
      abilities: [
        ab('五尾の威光', 'matkPct', 0.16, '魔攻+16%。'),
        ab('月夜の帳', 'mdefPct', 0.18, '魔防+18%。')
      ],
      skills: [
        sk('蒼尾の狐火', '魔法', '単体', 1.05, 1, 0, 0),
        sk('幻月の妖霧', '魔法', '範囲', 1.48, 2, 2, 0, { status: 'blind', statusChance: 0.45, debuff: 'defDown' }),
        sk('五尾の月食', '魔法', '全体', 2.15, 3, 4, 0, { status: 'seal', statusChance: 0.45 })
      ]
    },
    {
      id: 'B02', name: '暁天竜オルド', role: 'boss', rarity: 'SSR', race: '竜', element: '炎', class: 'ウォリアー',
      base: { hp: 3500, patk: 164, matk: 112, pdef: 124, mdef: 102, spd: 108, luck: 96 }, brkMax: 170,
      abilities: [
        ab('暁竜の鱗', 'pdefPct', 0.16, '物防+16%。'),
        ab('灼熱咆哮', 'patkPct', 0.15, '物攻+15%。')
      ],
      skills: [
        sk('竜尾薙ぎ', '物理', '単体', 1.06, 1, 0, 0),
        sk('紅蓮の息吹', '魔法', '範囲', 1.52, 2, 2, 0, { status: 'burn', statusChance: 0.50 }),
        sk('天裂く日輪', '物理', '全体', 2.20, 3, 4, 0, { status: 'burn', statusChance: 0.60 })
      ]
    },
    {
      id: 'B03', name: '深海王ネレオ', role: 'boss', rarity: 'SR', race: '魔物', element: '水', class: 'ウィザード',
      base: { hp: 3350, patk: 102, matk: 158, pdef: 110, mdef: 132, spd: 104, luck: 94 }, brkMax: 165,
      abilities: [
        ab('深海の圧力', 'hpPct', 0.18, '最大HP+18%。')
      ],
      skills: [
        sk('触腕撃', '物理', '単体', 1.04, 1, 0, 0),
        sk('水圧波', '魔法', '範囲', 1.46, 2, 2, 0, { status: 'freeze', statusChance: 0.45 }),
        sk('深淵の渦潮', '魔法', '全体', 2.10, 3, 4, 0, { debuff: 'spdDown', status: 'freeze', statusChance: 0.45 })
      ]
    },
    {
      id: 'B04', name: '重装軌道神アトラス', role: 'boss', rarity: 'UR', race: '機械', element: '無', class: 'ナイト',
      base: { hp: 4100, patk: 154, matk: 118, pdef: 154, mdef: 128, spd: 96, luck: 86 }, brkMax: 195,
      abilities: [
        ab('重装外殻', 'pdefPct', 0.22, '物防+22%。'),
        ab('軌道制御核', 'turnRegen', 0.04, '行動ごとにHP4%自己修復。')
      ],
      skills: [
        sk('巨腕スマッシュ', '物理', '単体', 1.06, 1, 0, 0),
        sk('軌道砲撃', '魔法', '範囲', 1.50, 2, 2, 0, { status: 'shock', statusChance: 0.45 }),
        sk('軌道崩落', '物理', '全体', 2.24, 3, 4, 0, { debuff: 'defDown' })
      ]
    },
    {
      id: 'B05', name: '時環の熾天使セラ', role: 'boss', rarity: 'LR', race: '神', element: '光', class: 'プリースト',
      base: { hp: 3650, patk: 98, matk: 168, pdef: 116, mdef: 156, spd: 118, luck: 110 }, brkMax: 175,
      abilities: [
        ab('時環の聖翼', 'mdefPct', 0.20, '魔防+20%。'),
        ab('正午の祝福', 'healBonus', 0.20, '回復効果+20%。'),
        ab('審判の光', 'matkPct', 0.15, '魔攻+15%。')
      ],
      skills: [
        sk('光輪の裁き', '魔法', '単体', 1.05, 1, 0, 0),
        sk('刻戻しの祈り', '回復', '味方全体', 1.35, 1, 3, 0, { healRatio: 0.16, buff: 'defUp' }),
        sk('永遠の正午', '魔法', '全体', 2.26, 3, 4, 0, { status: 'blind', statusChance: 0.50 })
      ]
    },
    {
      id: 'B06', name: '幻街の骸王ゼロ', role: 'boss', rarity: 'MR', race: '魔物', element: '闇', class: 'ウォリアー',
      base: { hp: 4400, patk: 174, matk: 162, pdef: 132, mdef: 132, spd: 122, luck: 120 }, brkMax: 210,
      abilities: [
        ab('電界支配', 'patkPct', 0.18, '物攻・魔攻+18%。'),
        ab('幻街の王冠', 'spdPct', 0.12, '速度+12%。'),
        ab('終末耐性', 'hpPct', 0.20, '最大HP+20%。')
      ],
      skills: [
        sk('霓虹の爪撃', '物理', '単体', 1.08, 2, 0, 0),
        sk('電脳侵食', '魔法', '範囲', 1.56, 3, 2, 0, { status: 'shock', statusChance: 0.50, debuff: 'atkDown' }),
        sk('終末の電界', '魔法', '全体', 2.38, 4, 4, 0, { status: 'seal', statusChance: 0.45 })
      ]
    },
    {
      id: 'B07', name: '轟輪王ヴァルガ', role: 'boss', rarity: 'MR', race: '機械', element: '炎', class: 'メカニック', mount: 'バイク',
      base: { hp: 4650, patk: 182, matk: 140, pdef: 142, mdef: 124, spd: 126, luck: 118 }, brkMax: 220,
      abilities: [
        ab('轟輪ターボ', 'spdPct', 0.15, '速度+15%。'),
        ab('爆炎炉心', 'patkPct', 0.20, '物攻+20%。'),
        ab('王者の鉄殻', 'hpPct', 0.20, '最大HP+20%。')
      ],
      skills: [
        sk('爆走体当たり', '物理', '単体', 1.08, 2, 0, 0),
        sk('紅蓮排気弾', '物理', '範囲', 1.60, 3, 2, 0, { status: 'burn', statusChance: 0.55 }),
        sk('王道蹂躙', '物理', '全体', 2.42, 4, 4, 0, { debuff: 'defDown', status: 'burn', statusChance: 0.55 })
      ]
    },
    {
      id: 'B08', name: '嵐冠の蒼鷲王・イブキ', role: 'boss', rarity: 'LR', race: '獣', element: '風', class: 'アサシン',
      base: { hp: 3700, patk: 170, matk: 120, pdef: 108, mdef: 114, spd: 132, luck: 128 }, brkMax: 175,
      abilities: [
        ab('蒼鷲の嵐翼', 'spdPct', 0.16, '速度+16%。'),
        ab('烈風鉤爪', 'patkPct', 0.18, '物攻+18%。'),
        ab('天翔の眼光', 'luckPct', 0.18, '運(会心)+18%。')
      ],
      skills: [
        sk('嵐鉤爪', '物理', '単体', 1.06, 2, 0, 0),
        sk('蒼羽旋風', '物理', '範囲', 1.54, 3, 2, 0, { status: 'bleed', statusChance: 0.50 }),
        sk('翠嵐天衝', '物理', '全体', 2.30, 4, 4, 0, { debuff: 'spdDown', status: 'bleed', statusChance: 0.50 })
      ]
    }
  ];

  // Rich world-native 1-line flavor text for all 24 Heroes & 8 Bosses (zero AI-slop, zero meta words!)
  const LORE_MAP = {
    H01: '古天文台の羅針盤で星流を読み解く若き水星術師。',
    H02: '険しい山嶺を盾ひとつで越えてきた誠実な光の騎士。',
    H03: '古樹のささやきを聞き、傷ついた旅人を癒やす森の妖精。',
    H04: '真夜中の大釜で星屑の秘薬を煮詰める気まぐれ魔女。',
    H05: '白夜の神殿から降り立ち、聖なる誓約を守る翼の巫女。',
    H06: '竜血の熱を双刃に宿し、瞬きより速く斬り込む炎の隠密。',
    H07: '高空の気流を計算して射抜く軌道観測隊の狙撃手。',
    H08: '蒸気と重力炉を自在に操る頼れる旅団の整備機関長。',
    H09: '星海を測量し続ける自律型の水冷観測ユニット。',
    H10: '戦場の気配を音律へ変え、仲間の鼓動を揃える調律師。',
    H11: '電脳街の路地を駆ける帯電爪の俊足ネコミミ隠密。',
    H12: '紫電の残像だけを残して標的を断つ静音暗殺機体。',
    H13: '赤熱の二輪を駆り、誰より先に戦線へ飛び込む竜騎手。',
    H14: '波飛沫を巻き上げて仲間を護る蒼き防波騎士。',
    H15: '風向きを読み切り、疾走しながら矢を放つ妖精騎手。',
    H16: '暁の鐘を鳴らしながら白銀の二輪で駆ける聖なる導き手。',
    H17: '闇夜の大通りを音もなく滑走する黒鴉の影騎手。',
    H18: '六段変速の重機二輪で荒野を突破する鉄路の技術士。',
    H19: '溶岩の谷で鍛えた大剣を振るう誇り高き炎魔の戦鬼。',
    H20: '蒼海竜の鱗鎧を纏い、戦斧槍で渦を裂く水竜の武人。',
    H21: 'いかなる砲撃も弾き返す鉄殻の角騎士。',
    H22: '紅の狼耳を揺らし、火矢の雨で獲物を追う狩人。',
    H23: '黄昏の光輪を背負い、大太刀で境界を断つ神域の剣士。',
    H24: '背中の歯車羽で宙を舞い、機巧砲を撃つ陽気な妖精技師。',
    B01: '五本の蒼尾で月光を覆い隠す古社の妖艶な女帝。',
    B02: '噴火口の頂で日輪の炎を纏う太古の紅蓮竜。',
    B03: '海溝の遺跡に君臨し、深淵の渦潮を操る大魔海王。',
    B04: '軌道回廊を守護し続ける超重量級の古代機動巨神。',
    B05: '止まらぬ時の歯車を背負い、永遠の正午を告げる熾天使。',
    B06: '霓虹の幻街を電界で支配する仮面の骸王。',
    B07: '爆炎の巨輪で大地を踏み鳴らす不屈の機甲覇王。',
    B08: '嵐の冠を戴き、翠の旋風で空を統べる蒼鷲の王者。'
  };

  // Build maps and strictly sorted lists
  const HERO_MAP = {};
  HEROES.forEach((h) => { h.role = 'hero'; h.lore = LORE_MAP[h.id] || ''; HERO_MAP[h.id] = h; });
  const ENEMY_MAP = {};
  ENEMIES.concat(BOSSES).forEach((e) => { e.lore = LORE_MAP[e.id] || ''; ENEMY_MAP[e.id] = e; });

  const SORTED_HEROES = HEROES.slice().sort(G.Const.compareHeroes);
  const SORTED_ENEMIES = ENEMIES.concat(BOSSES).sort(G.Const.compareEnemies);

  G.Roster = {
    HEROES,
    ENEMIES,
    BOSSES,
    HERO_MAP,
    ENEMY_MAP,
    SORTED_HEROES,
    SORTED_ENEMIES
  };
})(window.GAME);
