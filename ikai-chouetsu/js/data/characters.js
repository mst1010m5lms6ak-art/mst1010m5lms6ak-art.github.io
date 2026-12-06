/* 異界超越 — All 28 original playable characters (7 races x4, 7 classes x4, 6 elements balanced)
 * NOTE: Lore strings (lore) are displayed ONLY inside the Codex (図鑑).
 * All characters share balanced ☆7 ceiling regardless of initial star count! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function sk(name, dmgType, scope, mult, hits, ct, brk, vfx, fx, desc, extra) {
    var o = {
      name: name, dmgType: dmgType, scope: scope, mult: mult, hits: hits || 1,
      ct: ct, brk: brk || 0, vfx: vfx || 'slash', fx: fx || [], desc: desc
    };
    if (extra) {
      var ks = Object.keys(extra);
      for (var i = 0; i < ks.length; i++) o[ks[i]] = extra[ks[i]];
    }
    return o;
  }

  // Generate 3 distinct 4-node branches (12 nodes, max 7pt trade-off, capstone alters a skill!)
  function attachTrees(list) {
    var EL_NAMES = { fire: '炎', water: '水', wind: '風', light: '光', dark: '闇', neutral: '無' };
    for (var i = 0; i < list.length; i++) {
      var ch = list[i];
      var isMag = (ch.cls === 'wizard' || ch.cls === 'priest' || ch.id === 'rou');
      var isHeal = (ch.cls === 'priest');
      var isTank = (ch.cls === 'knight');
      var elN = EL_NAMES[ch.el];
      var atkKey = isMag ? 'magPct' : 'atkPct';
      var atkLbl = isMag ? '魔攻' : '物攻';

      var brOff = {
        id: 'off',
        name: isHeal ? '聖光脈' : (isTank ? '反撃戟' : '覇道型'),
        tag: isHeal ? '援護・火力' : '火力特化',
        nodes: [
          { id: 'off_1', name: atkLbl + '鍛錬', desc: atkLbl + '+10%', stat: (function (k) { var o = {}; o[k] = 0.10; return o; })(atkKey) },
          { id: 'off_2', name: elN + 'の鋭気', desc: '会心率+8% / ' + atkLbl + '+6%', stat: (function (k) { var o = { crit: 0.08 }; o[k] = 0.06; return o; })(atkKey) },
          { id: 'off_3', name: '会心極意', desc: '会心威力+25% / 与ダメ+8%', stat: { critDmg: 0.25, dmgPct: 0.08 } },
          { id: 'off_4', name: ch.skills[2].name + '・改', desc: '技Ⅲ倍率+35%・防御貫通+15%', mod: { s3MultAdd: 0.35, pen: 0.15 } }
        ]
      };

      var brDef = {
        id: 'def',
        name: isTank ? '金剛壁' : (isHeal ? '慈愛泉' : '堅陣型'),
        tag: isHeal ? '回復・耐久' : '耐久・安定',
        nodes: [
          { id: 'def_1', name: '体躯強化', desc: '最大HP+12%', stat: { hpPct: 0.12 } },
          { id: 'def_2', name: '双殻護り', desc: '物防+12% / 魔防+12%', stat: { defPct: 0.12, mdefPct: 0.12 } },
          { id: 'def_3', name: isHeal ? '癒しの祝福' : '不動の構え', desc: isHeal ? '回復量+18% / 異常耐性+15%' : '被ダメ-10% / 異常耐性+20%', stat: isHeal ? { healPct: 0.18, statusRes: 0.15 } : { takenReduce: 0.10, statusRes: 0.20 } },
          { id: 'def_4', name: isHeal ? '永劫の慈雨' : '開戦の鉄砦', desc: isHeal ? '技Ⅱ・Ⅲに再生(2T)を付与' : '戦闘開始時に障壁(最大HP18%)獲得', mod: isHeal ? { healAddRegen: true } : { startShieldPct: 0.18 } }
        ]
      };

      var brTec = {
        id: 'tec',
        name: ch.isBike ? '過給機' : '技巧型',
        tag: '速度・BREAK・異常',
        nodes: [
          { id: 'tec_1', name: ch.isBike ? '吸気調整' : '疾駆歩法', desc: '速度+7', stat: { spd: 7 } },
          { id: 'tec_2', name: '破砕の眼', desc: 'BREAK削り+1 / 異常命中+12%', stat: { brk: 1, statusHit: 0.12 } },
          { id: 'tec_3', name: '連環呼吸', desc: '速度+6 / 異常命中+12%', stat: { spd: 6, statusHit: 0.12 } },
          { id: 'tec_4', name: ch.skills[1].name + '・速', desc: '技Ⅱの待機ターン-1・BREAK削り+1', mod: { s2CtRed: 1, s2BrkAdd: 1 } }
        ]
      };

      ch.trees = [brOff, brDef, brTec];
    }
    return list;
  }

  var RAW = [
    // ===== 初期加入 4体（バルド・レンジ★バイク・ミナト・コハル）=====
    {
      id: 'baldo', name: 'バルド', kana: 'ばるど', el: 'light', race: 'human', cls: 'knight', gender: 'm', recModes: ['通常','塔'], initStars: 1, obtain: '初期加入',
      shardSource: '通常1-1〜1-5 / 異界メダル交換',
      base: { hp: 1420, atk: 162, mag: 90, def: 158, mdef: 128, spd: 98, crit: 0.08, brk: 2 },
      res: { light: 0.15, dark: -0.05 },
      ability: { name: '老練の盾構え', desc: '戦闘開始時、自身に鉄壁(2T)。被弾時に低確率で障壁を得る。', eff: { startBuff: 'defUp', hitShieldPct: 0.06 } },
      skills: [
        sk('盾打ち', 'phys', 'single', 1.05, 1, 0, 2, 'impact', [{ id: 'weaken', ch: 0.30, dur: 2 }], '単体に物理攻撃。確率で衰弱を付与。'),
        sk('王国の号令', 'buff', 'allyAll', 0.20, 1, 3, 0, 'buff', [{ id: 'defUp', ch: 1, dur: 2, target: 'all' }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '味方全体に鉄壁＋小障壁を張り、自身に挑発。', { shieldHpPct: 0.16 }),
        sk('聖壁の一閃', 'phys', 'range', 2.05, 1, 4, 3, 'light', [{ id: 'stun', ch: 0.45, dur: 1 }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '敵範囲に光の盾撃。気絶を付与し自身に挑発。', { defScale: 0.45 })
      ]
    },
    {
      id: 'renji', name: 'レンジ', kana: 'れんじ', isBike: true,
      el: 'fire', race: 'human', cls: 'mechanic', gender: 'm', recModes: ['通常','総力戦・物理'], initStars: 2, obtain: '初期加入',
      shardSource: '通常1-5 / 3-5 / 異界メダル交換',
      base: { hp: 1120, atk: 214, mag: 110, def: 112, mdef: 96, spd: 118, crit: 0.15, brk: 3 },
      res: { fire: 0.15, wind: 0.10, water: -0.10 },
      ability: { name: '赤銅二気筒', desc: '攻撃時、対象が火傷なら与ダメージ+18%・BREAK削り+1。', eff: { bonusVs: 'burn', dmgBonus: 0.18, brkBonus: 1 } },
      skills: [
        sk('スパーク突撃', 'phys', 'single', 1.12, 1, 0, 2, 'bike_flame', [{ id: 'burn', ch: 0.45, dur: 2 }], '愛車で踏み込む炎の物理打撃。火傷を付与。'),
        sk('排炎バーンアウト', 'phys', 'range', 1.68, 2, 2, 3, 'bike_flame', [{ id: 'burn', ch: 0.70, dur: 3 }, { id: 'dbreak', ch: 0.50, dur: 2 }], '後輪を空転させ炎の弧で敵範囲を2連撃。火傷・破甲付与。'),
        sk('紅蓮ウィリー突進', 'phys', 'all', 2.48, 3, 4, 4, 'bike_flame', [{ id: 'burn', ch: 0.85, dur: 3 }, { id: 'spdUp', ch: 1, dur: 2, target: 'self' }], '前輪を高く跳ね上げ爆炎ドリフトで敵全体を3連撃。BREAKに極めて強い。')
      ]
    },
    {
      id: 'minato', name: 'ミナト', kana: 'みなと', el: 'water', race: 'fairy', cls: 'wizard', gender: 'f', recModes: ['レイド・炎','総力戦・魔法'], initStars: 1, obtain: '初期加入',
      shardSource: '通常2-1〜2-5 / 異界メダル交換',
      base: { hp: 960, atk: 88, mag: 228, def: 90, mdef: 132, spd: 110, crit: 0.12, brk: 2 },
      res: { water: 0.15, fire: 0.10, wind: -0.10 },
      ability: { name: '深海の囁き', desc: '凍傷・凍結状態の敵への魔法与ダメージ+16%。', eff: { bonusVs: 'frost', bonusVs2: 'freeze', dmgBonus: 0.16 } },
      skills: [
        sk('水沫の矢', 'mag', 'single', 1.08, 1, 0, 1, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }], '単体に水の魔法攻撃。確率で凍傷を付与。'),
        sk('渦潮の輪舞', 'mag', 'range', 1.72, 2, 2, 2, 'water', [{ id: 'frost', ch: 0.65, dur: 3 }, { id: 'mbreak', ch: 0.45, dur: 2 }], '敵範囲に2連の水魔法。凍傷と魔蝕を付与。'),
        sk('蒼氷海流', 'mag', 'all', 2.38, 1, 4, 3, 'water', [{ id: 'freeze', ch: 0.55, dur: 1 }, { id: 'frost', ch: 0.80, dur: 3 }], '敵全体を極寒の海流で飲み込み凍結を狙う奥義。')
      ]
    },
    {
      id: 'koharu', name: 'コハル', kana: 'こはる', el: 'wind', race: 'beast', cls: 'priest', gender: 'f', recModes: ['通常','レイド','塔'], initStars: 1, obtain: '初期加入',
      shardSource: '通常3-1〜3-5 / 異界メダル交換',
      base: { hp: 1080, atk: 96, mag: 204, def: 102, mdef: 142, spd: 112, crit: 0.08, brk: 1 },
      res: { wind: 0.15, water: 0.10, fire: -0.05 },
      ability: { name: '清風の鈴音', desc: '行動開始時、最もHP割合が低い味方を最大HP5%ぶん癒やす。', eff: { turnHealLowestPct: 0.05 } },
      skills: [
        sk('風鈴の祓い', 'mag', 'single', 1.02, 1, 0, 1, 'wind', [{ id: 'weaken', ch: 0.30, dur: 2 }], '風の霊力で単体を攻撃し確率で衰弱付与。'),
        sk('若葉の祈り', 'heal', 'allySingle', 1.55, 1, 2, 0, 'heal', [{ id: 'regen', ch: 1, dur: 2 }], '最も傷ついた味方を大回復し再生付与・状態異常を1つ解除。', { cleanse: 1 }),
        sk('神楽・翠風癒宴', 'heal', 'allyAll', 1.28, 1, 4, 0, 'heal', [{ id: 'regen', ch: 1, dur: 3 }, { id: 'resUp', ch: 1, dur: 2 }], '味方全体を大きく回復し異常を2つ解除・再生と浄護を付与。', { cleanse: 2 })
      ]
    },

    // ===== 通常エリア初回クリア加入 6体 =====
    {
      id: 'kaede', name: 'カエデ', kana: 'かえで', el: 'fire', race: 'dragon', cls: 'warrior', gender: 'f', recModes: ['通常','レイド・風'], initStars: 2, obtain: '通常エリア1 初回制覇',
      shardSource: '通常1-5 / 2-5',
      base: { hp: 1150, atk: 236, mag: 92, def: 116, mdef: 98, spd: 108, crit: 0.17, brk: 2 },
      res: { fire: 0.20, water: -0.10 },
      ability: { name: '竜血の太刀筋', desc: '単体攻撃時、対象の物理防御を20%無視する。', eff: { singlePen: 0.20 } },
      skills: [
        sk('朱斬り', 'phys', 'single', 1.15, 1, 0, 2, 'slash', [], '鋭い大太刀の単体斬撃。'),
        sk('紅葉二連閃', 'phys', 'single', 2.05, 2, 2, 2, 'fire', [{ id: 'dbreak', ch: 0.65, dur: 2 }, { id: 'atkUp', ch: 1, dur: 2, target: 'self' }], '炎を纏う2連斬。破甲を付与し自身に剛力。'),
        sk('秘剣・炎竜断', 'phys', 'single', 3.45, 1, 4, 3, 'fire', [{ id: 'burn', ch: 0.85, dur: 3 }], '渾身の居合で単体を一刀両断する高倍率物理奥義。', { pen: 0.25 })
      ]
    },
    {
      id: 'shizuku', name: 'シズク', kana: 'しずく', el: 'water', race: 'human', cls: 'archer', gender: 'f', recModes: ['レイド・炎','総力戦・物理'], initStars: 1, obtain: '通常エリア2 初回制覇',
      shardSource: '通常2-5 / 4-3',
      base: { hp: 980, atk: 222, mag: 105, def: 94, mdef: 104, spd: 121, crit: 0.19, brk: 2 },
      res: { water: 0.15, wind: -0.10 },
      ability: { name: '氷点の照準', desc: '多段攻撃の会心率+10%。会心時に敵行動値を小遅延。', eff: { critDelay: 0.06, multiCrit: 0.10 } },
      skills: [
        sk('氷矢', 'phys', 'single', 1.06, 2, 0, 2, 'pierce', [], '素早い2連射の物理攻撃。'),
        sk('霜柱の連射', 'phys', 'range', 1.74, 3, 2, 3, 'water', [{ id: 'bind', ch: 0.55, dur: 2 }], '範囲に3連の氷矢を放ち拘束を付与。', { delay: 0.14 }),
        sk('零度穿星矢', 'phys', 'single', 3.12, 4, 4, 4, 'water', [{ id: 'freeze', ch: 0.60, dur: 1 }], '単体へ4連の極氷矢を叩き込み凍結と行動遅延。', { delay: 0.22 })
      ]
    },
    {
      id: 'hayate', name: 'ハヤテ', kana: 'はやて', el: 'wind', race: 'beast', cls: 'assassin', gender: 'm', recModes: ['闘技場','レイド・水'], initStars: 2, obtain: '通常エリア3 初回制覇',
      shardSource: '通常3-5 / 5-2',
      base: { hp: 970, atk: 230, mag: 86, def: 92, mdef: 94, spd: 127, crit: 0.22, brk: 2 },
      res: { wind: 0.20, fire: -0.10 },
      ability: { name: '先駆けの狼牙', desc: '開戦時の行動値-25%。裂傷状態の敵へ与ダメ+18%。', eff: { startAvCut: 0.25, bonusVs: 'bleed', dmgBonus: 0.18 } },
      skills: [
        sk('双牙斬', 'phys', 'single', 1.08, 2, 0, 2, 'slash', [{ id: 'bleed', ch: 0.45, dur: 2 }], '双短刀の高速2連撃。確率で裂傷付与。'),
        sk('旋風裂き', 'phys', 'single', 2.08, 3, 2, 2, 'wind', [{ id: 'bleed', ch: 0.80, dur: 3 }, { id: 'spdUp', ch: 1, dur: 2, target: 'self' }], '3連の疾風斬で裂傷を刻み自身に疾風。'),
        sk('黒狼・絶影連舞', 'phys', 'single', 3.28, 5, 4, 4, 'wind', [{ id: 'bleed', ch: 0.90, dur: 3 }, { id: 'evade', ch: 1, dur: 1, target: 'self' }], '目にも留まらぬ5連撃の後、見切りを得る。')
      ]
    },
    {
      id: 'tamamo', name: 'タマモ', kana: 'たまも', el: 'dark', race: 'monster', cls: 'wizard', gender: 'f', recModes: ['総力戦・魔法','塔'], initStars: 2, obtain: '通常エリア4 初回制覇',
      shardSource: '通常4-5 / 6-2',
      base: { hp: 990, atk: 84, mag: 238, def: 94, mdef: 136, spd: 109, crit: 0.14, brk: 2 },
      res: { dark: 0.20, light: -0.10 },
      ability: { name: '鬼火の祟り', desc: '敵が持つ弱体・異常1個につき魔法与ダメ+7%（最大+35%）。', eff: { perDebuffDmg: 0.07 } },
      skills: [
        sk('鬼灯火', 'mag', 'single', 1.08, 1, 0, 1, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }], '闇火で単体を焼き呪毒を付与。'),
        sk('夜霧の魔蝕', 'mag', 'all', 1.56, 1, 3, 2, 'dark', [{ id: 'mbreak', ch: 0.75, dur: 3 }, { id: 'poison', ch: 0.70, dur: 3 }], '敵全体を妖霧で包み魔蝕と呪毒を広げる。'),
        sk('百鬼灯篭・幽世', 'mag', 'all', 2.58, 2, 5, 3, 'dark', [{ id: 'poison', ch: 0.90, dur: 3 }, { id: 'vuln', ch: 0.65, dur: 2 }], '無数の鬼灯が炸裂し敵全体に2連闇魔法と脆弱。')
      ]
    },
    {
      id: 'tetsujin', name: 'テツジン', kana: 'てつじん', el: 'neutral', race: 'machine', cls: 'knight', gender: 'u', recModes: ['塔','レイド'], initStars: 2, obtain: '通常エリア5 初回制覇',
      shardSource: '通常5-5 / 6-4',
      base: { hp: 1480, atk: 168, mag: 76, def: 174, mdef: 122, spd: 93, crit: 0.07, brk: 3 },
      res: { fire: 0.05, water: 0.05, wind: 0.05 },
      ability: { name: '鋼鉄の防壁', desc: '被物理ダメージ-15%。挑発中は被弾時に反撃する。', eff: { physReduce: 0.15, tauntCounter: true } },
      skills: [
        sk('鉄錨打ち', 'phys', 'single', 1.08, 1, 0, 2, 'impact', [{ id: 'bind', ch: 0.35, dur: 1 }], '重厚な鉄錨で単体を殴打し確率で拘束。'),
        sk('蒸気加圧・迎撃', 'buff', 'self', 0, 1, 3, 0, 'buff', [{ id: 'taunt', ch: 1, dur: 2 }, { id: 'counter', ch: 1, dur: 2 }, { id: 'defUp', ch: 1, dur: 2 }], '自身に挑発・反撃・鉄壁と大障壁を付与。', { shieldHpPct: 0.24 }),
        sk('重錨・大地砕き', 'phys', 'range', 2.15, 1, 4, 4, 'neutral', [{ id: 'bind', ch: 0.75, dur: 2 }, { id: 'dbreak', ch: 0.60, dur: 2 }], '鉄錨を叩きつけ範囲に拘束と破甲・高BREAK。', { defScale: 0.55 })
      ]
    },
    {
      id: 'subaru', name: 'スバル', kana: 'すばる', el: 'light', race: 'god', cls: 'priest', gender: 'f', recModes: ['塔','レイド・闇'], initStars: 3, obtain: '通常エリア6 初回制覇',
      shardSource: '通常6-5 / 異界メダル交換',
      base: { hp: 1120, atk: 90, mag: 218, def: 108, mdef: 152, spd: 111, crit: 0.10, brk: 1 },
      res: { light: 0.25, dark: 0.05 },
      ability: { name: '星辰の加護', desc: '味方全体の状態異常耐性+12%。回復時に小障壁を添える。', eff: { auraRes: 0.12, healShieldPct: 0.08 } },
      skills: [
        sk('星屑の灯', 'mag', 'single', 1.06, 1, 0, 1, 'light', [{ id: 'blind', ch: 0.35, dur: 2 }], '光の粒で単体を攻撃し確率で暗闇。'),
        sk('天環の守護', 'heal', 'allySingle', 1.60, 1, 3, 0, 'heal', [{ id: 'guts', ch: 1, dur: 3 }, { id: 'defUp', ch: 1, dur: 2 }], '味方単体を大回復し不屈と鉄壁を授ける。', { cleanse: 2 }),
        sk('星界浄化・黎明', 'heal', 'allyAll', 1.38, 1, 5, 0, 'light', [{ id: 'regen', ch: 1, dur: 3 }, { id: 'atkUp', ch: 1, dur: 2 }, { id: 'magUp', ch: 1, dur: 2 }], '味方全体を全弱体解除＆大回復し、剛力・魔昂・再生を付与。', { cleanse: 99 })
      ]
    },

    // ===== 常設イベント交換加入 8体（季節4＋非季節4[学園必須]）=====
    {
      id: 'sakura', name: 'サクラ', kana: 'さくら', el: 'wind', race: 'fairy', cls: 'archer', gender: 'f', recModes: ['レイド・水','総力戦・妨害'], initStars: 2, obtain: 'イベント交換（春宴）',
      shardSource: '桜花の栞交換 / 春宴周回',
      base: { hp: 960, atk: 216, mag: 112, def: 90, mdef: 108, spd: 124, crit: 0.18, brk: 2 },
      res: { wind: 0.15, water: 0.10 },
      ability: { name: '花吹雪の調べ', desc: 'WAVE開始時、味方全体に疾風(1T)。', eff: { wavePartyBuff: 'spdUp' } },
      skills: [
        sk('花弁矢', 'phys', 'single', 1.06, 1, 0, 1, 'wind', [{ id: 'sleep', ch: 0.20, dur: 1 }], '桜色の矢で単体攻撃。稀に睡眠。'),
        sk('春風の矢雨', 'phys', 'all', 1.54, 2, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'all' }], '敵全体へ2連射し味方全体に疾風を授ける。'),
        sk('満開・夢見の桜嵐', 'phys', 'all', 2.32, 3, 4, 3, 'wind', [{ id: 'sleep', ch: 0.58, dur: 2 }], '花吹雪の3連斉射で敵全体を包み、甘い眠りへ誘う。')
      ]
    },
    {
      id: 'nagisa', name: 'ナギサ', kana: 'なぎさ', el: 'water', race: 'dragon', cls: 'warrior', gender: 'f', recModes: ['レイド・炎','総力戦・物理'], initStars: 2, obtain: 'イベント交換（盛夏海岸）',
      shardSource: '潮騒の貝貨交換 / 盛夏海岸周回',
      base: { hp: 1200, atk: 226, mag: 95, def: 124, mdef: 102, spd: 105, crit: 0.15, brk: 3 },
      res: { water: 0.20, fire: 0.10, wind: -0.10 },
      ability: { name: '荒波の剛腕', desc: 'BREAK状態の敵への与ダメージ+25%。', eff: { vsBreakBonus: 0.25 } },
      skills: [
        sk('錨薙ぎ', 'phys', 'single', 1.12, 1, 0, 2, 'water', [], '巨大な錨型大剣を叩きつける単体物理。'),
        sk('高波クラッシュ', 'phys', 'range', 1.82, 1, 2, 3, 'water', [{ id: 'vuln', ch: 0.70, dur: 2 }, { id: 'dbreak', ch: 0.55, dur: 2 }], '水飛沫を伴う範囲強打。脆弱と破甲を付与。'),
        sk('海竜大錨・怒濤', 'phys', 'range', 2.75, 2, 4, 4, 'water', [{ id: 'vuln', ch: 0.90, dur: 3 }, { id: 'stun', ch: 0.45, dur: 1 }], '海を割る2連の大錨撃。高いBREAK削りと脆弱付与。')
      ]
    },
    {
      id: 'rou', name: 'ロウ', kana: 'ろう', el: 'dark', race: 'monster', cls: 'mechanic', gender: 'm', recModes: ['総力戦・妨害','レイド・光'], initStars: 2, obtain: 'イベント交換（秋灯収穫祭）',
      shardSource: '秋灯の琥珀交換 / 秋灯収穫祭周回',
      base: { hp: 1060, atk: 128, mag: 224, def: 106, mdef: 118, spd: 106, crit: 0.14, brk: 3 },
      res: { dark: 0.15, fire: 0.10, light: -0.10 },
      ability: { name: '秋宵の仕掛け', desc: '状態異常を付与した際、対象のBREAKをさらに1削る。', eff: { statusBreakAdd: 1 } },
      skills: [
        sk('ランタン弾', 'mag', 'single', 1.08, 1, 0, 2, 'fire', [{ id: 'burn', ch: 0.40, dur: 2 }], '灯火砲から魔弾を放ち火傷を付与。'),
        sk('宵闇スモーク砲', 'mag', 'range', 1.72, 1, 2, 3, 'dark', [{ id: 'blind', ch: 0.75, dur: 2 }, { id: 'silence', ch: 0.55, dur: 2 }], '煙幕魔弾で敵範囲に暗闇と沈黙を付与。'),
        sk('収穫祭・大南瓜花火', 'mag', 'all', 2.48, 2, 4, 3, 'dark', [{ id: 'burn', ch: 0.75, dur: 3 }, { id: 'stun', ch: 0.42, dur: 1 }], '極彩色の魔導花火を打ち上げ敵全体を2連撃。')
      ]
    },
    {
      id: 'noel', name: 'ノエル', kana: 'のえる', el: 'light', race: 'fairy', cls: 'priest', gender: 'f', recModes: ['総力戦・妨害','塔'], initStars: 2, obtain: 'イベント交換（白銀聖夜）',
      shardSource: '聖夜の銀鈴交換 / 白銀聖夜周回',
      base: { hp: 1040, atk: 88, mag: 212, def: 104, mdef: 140, spd: 114, crit: 0.12, brk: 1 },
      res: { light: 0.15, water: 0.10 },
      ability: { name: '聖夜の贈り物', desc: '味方に障壁を付与するたび、その味方の会心率を高める。', eff: { shieldGivesCrit: true } },
      skills: [
        sk('聖鈴の光', 'mag', 'single', 1.04, 1, 0, 1, 'light', [], '澄んだ鈴音と共に光の粒を放つ。'),
        sk('赤外套の祝福', 'buff', 'allyAll', 0, 1, 3, 0, 'buff', [{ id: 'critUp', ch: 1, dur: 2, target: 'all' }], '味方全体に厚い障壁と必殺バフを贈る。', { shieldHpPct: 0.22 }),
        sk('白銀聖歌・キャロル', 'heal', 'allyAll', 1.32, 1, 4, 0, 'heal', [{ id: 'critUp', ch: 1, dur: 3 }, { id: 'defUp', ch: 1, dur: 2 }], '味方全体を回復＋小障壁＋必殺・鉄壁付与。', { shieldHpPct: 0.12, cleanse: 1 })
      ]
    },
    {
      id: 'akari', name: 'アカリ', kana: 'あかり', el: 'fire', race: 'human', cls: 'warrior', gender: 'f', recModes: ['レイド・風','闘技場'], initStars: 2, obtain: 'イベント交換（異界学園）',
      shardSource: '学園の徽章交換 / 異界学園周回',
      base: { hp: 1180, atk: 230, mag: 90, def: 118, mdef: 102, spd: 113, crit: 0.16, brk: 3 },
      res: { fire: 0.15, wind: 0.05 },
      ability: { name: '風紀委員の気迫', desc: '味方が攻撃を受けると確率で自身の行動値を8%短縮。', eff: { allyHitAvCut: 0.08 } },
      skills: [
        sk('正眼面打ち', 'phys', 'single', 1.14, 1, 0, 2, 'impact', [], '鍛えた木刀改による真っ直ぐな一撃。'),
        sk('喝・風紀乱れ斬り', 'phys', 'single', 2.02, 1, 2, 3, 'fire', [{ id: 'stun', ch: 0.72, dur: 1 }, { id: 'atkUp', ch: 1, dur: 2, target: 'self' }], '渾身の胴払いで気絶を奪い自身に剛力。'),
        sk('異界学園奥義・烈火三段', 'phys', 'single', 3.22, 3, 4, 4, 'fire', [{ id: 'stun', ch: 0.65, dur: 1 }, { id: 'dbreak', ch: 0.75, dur: 2 }], '面・胴・突きの三段連撃！気絶と破甲を叩き込む。')
      ]
    },
    {
      id: 'gouki', name: 'ゴウキ', kana: 'ごうき', el: 'neutral', race: 'beast', cls: 'warrior', gender: 'm', recModes: ['総力戦・物理','闘技場'], initStars: 3, obtain: 'イベント交換（蒼天武闘大会）',
      shardSource: '蒼天の武牌交換 / 武闘大会周回',
      base: { hp: 1210, atk: 242, mag: 72, def: 120, mdef: 92, spd: 112, crit: 0.19, brk: 3 },
      res: { fire: 0.05, water: 0.05, wind: 0.05 },
      ability: { name: '破岩の呼吸', desc: 'すべての物理攻撃が防御25%を貫通。', eff: { pen: 0.25 } },
      skills: [
        sk('正拳突き', 'phys', 'single', 1.15, 1, 0, 2, 'impact', [], '無属性の重く鋭い正拳。'),
        sk('白虎連脚', 'phys', 'single', 2.10, 3, 2, 4, 'impact', [{ id: 'dbreak', ch: 0.75, dur: 2 }], '3連の蹴りで盾を砕き破甲と高BREAK。'),
        sk('奥義・蒼天崩拳', 'phys', 'single', 3.55, 2, 4, 5, 'neutral', [{ id: 'stun', ch: 0.55, dur: 1 }, { id: 'critUp', ch: 1, dur: 2, target: 'self' }], '極限の気迫を込めた防御貫通2連崩拳。', { pen: 0.40 })
      ]
    },
    {
      id: 'yuno', name: 'ユノ', kana: 'ゆの', el: 'water', race: 'god', cls: 'priest', gender: 'f', recModes: ['レイド','塔'], initStars: 2, obtain: 'イベント交換（湯煙温泉郷）',
      shardSource: '湯煙の木札交換 / 温泉郷周回',
      base: { hp: 1110, atk: 84, mag: 214, def: 106, mdef: 148, spd: 108, crit: 0.08, brk: 1 },
      res: { water: 0.20, fire: 0.15 },
      ability: { name: '効能・美肌の湯', desc: '再生状態の味方の魔法攻撃+14%・被ダメ-6%。', eff: { regenAuraMag: 0.14 } },
      skills: [
        sk('湯玉飛ばし', 'mag', 'single', 1.04, 1, 0, 1, 'water', [{ id: 'burn', ch: 0.25, dur: 2 }], 'あつあつの湯玉で単体魔法攻撃。'),
        sk('源泉かけ流し', 'heal', 'allyAll', 0.92, 1, 2, 0, 'heal', [{ id: 'regen', ch: 1, dur: 3 }, { id: 'magUp', ch: 1, dur: 2 }], '味方全体を小回復し再生と魔昂を付与。', { cleanse: 1 }),
        sk('極楽・大湯煙の恵み', 'heal', 'allyAll', 1.36, 1, 4, 0, 'water', [{ id: 'regen', ch: 1, dur: 4 }, { id: 'resUp', ch: 1, dur: 3 }, { id: 'magUp', ch: 1, dur: 2 }], '湧泉の蒸気で味方全体を癒やし異常耐性と魔力を高める。', { cleanse: 2 })
      ]
    },
    {
      id: 'shion', name: 'シオン', kana: 'しおん', el: 'dark', race: 'fairy', cls: 'assassin', gender: 'f', recModes: ['闘技場','レイド・光'], initStars: 3, obtain: 'イベント交換（怪盗夜曲）',
      shardSource: '怪盗の予告状交換 / 怪盗夜曲周回',
      base: { hp: 960, atk: 228, mag: 116, def: 90, mdef: 106, spd: 126, crit: 0.24, brk: 2 },
      res: { dark: 0.15, light: -0.05 },
      ability: { name: '予告状の美学', desc: '強化を持つ敵への与ダメージ+22%。技Ⅱ・Ⅲで強化を解除。', eff: { vsBuffedBonus: 0.22 } },
      skills: [
        sk('銀針突き', 'phys', 'single', 1.10, 2, 0, 2, 'pierce', [], '優雅なレイピアの2連突き。'),
        sk('華麗なる強奪', 'phys', 'single', 2.02, 2, 2, 2, 'dark', [{ id: 'silence', ch: 0.78, dur: 2 }], '対象の強化を2つ解除し沈黙を付与する2連撃。', { dispel: 2 }),
        sk('夜曲・ファントムダンス', 'phys', 'range', 2.72, 4, 4, 3, 'dark', [{ id: 'silence', ch: 0.70, dur: 2 }, { id: 'critUp', ch: 1, dur: 2, target: 'self' }], '敵範囲を4連の銀閃で舞い切り強化解除＆沈黙。', { dispel: 1 })
      ]
    },

    // ===== 塔の証 交換加入 3体 =====
    {
      id: 'garou', name: 'ガロウ', kana: 'がろう', el: 'fire', race: 'beast', cls: 'assassin', gender: 'm', recModes: ['総力戦・物理','レイド・風'], initStars: 2, obtain: '塔の証交換',
      shardSource: '塔の証交換',
      base: { hp: 1010, atk: 238, mag: 82, def: 96, mdef: 92, spd: 124, crit: 0.23, brk: 2 },
      res: { fire: 0.20, water: -0.10 },
      ability: { name: '熾火の狩猟本能', desc: '火傷状態の敵に攻撃時、会心率+25%・会心威力+25%。', eff: { burnCritBoost: 0.25 } },
      skills: [
        sk('紅爪裂き', 'phys', 'single', 1.12, 2, 0, 2, 'slash', [{ id: 'burn', ch: 0.45, dur: 2 }], '灼熱の双爪2連撃。火傷を付与。'),
        sk('獅子炎舞', 'phys', 'single', 2.16, 3, 2, 3, 'fire', [{ id: 'burn', ch: 0.85, dur: 3 }, { id: 'bleed', ch: 0.60, dur: 2 }], '炎の3連爪で火傷と裂傷を重ねる。'),
        sk('炎王・紅蓮噛砕', 'phys', 'single', 3.48, 4, 4, 3, 'fire', [{ id: 'vuln', ch: 0.75, dur: 2 }], '火傷の敵を徹底的に食い破る4連高会心奥義。', { vsStatusBonus: { id: 'burn', mult: 1.30 } })
      ]
    },
    {
      id: 'arte', name: 'アルテ', kana: 'あるて', el: 'light', race: 'machine', cls: 'wizard', gender: 'f', recModes: ['総力戦・魔法','レイド・闇'], initStars: 3, obtain: '塔の証交換',
      shardSource: '塔の証交換',
      base: { hp: 1020, atk: 86, mag: 242, def: 112, mdef: 138, spd: 108, crit: 0.16, brk: 2 },
      res: { light: 0.20, neutral: 0.10 },
      ability: { name: '分光演算機構', desc: '魔法攻撃時、対象の魔法防御を22%無視する。', eff: { magPen: 0.22 } },
      skills: [
        sk('プリズム光弾', 'mag', 'single', 1.10, 1, 0, 1, 'light', [], '収束した光魔弾の単体攻撃。'),
        sk('屈折レーザー網', 'mag', 'range', 1.84, 2, 2, 2, 'light', [{ id: 'mbreak', ch: 0.70, dur: 2 }, { id: 'blind', ch: 0.50, dur: 2 }], '範囲へ2連の光線。魔蝕と暗闇を付与。'),
        sk('星輝砲・アルティマ', 'mag', 'all', 2.74, 3, 5, 3, 'light', [{ id: 'mbreak', ch: 0.85, dur: 3 }], '全プリズムを展開し敵全体を貫く3連光魔法砲。', { pen: 0.30 })
      ]
    },
    {
      id: 'ryuuga', name: 'リュウガ', kana: 'りゅうが', el: 'dark', race: 'dragon', cls: 'knight', gender: 'm', recModes: ['塔','レイド・光'], initStars: 3, obtain: '塔の証交換',
      shardSource: '塔の証交換',
      base: { hp: 1520, atk: 170, mag: 102, def: 162, mdef: 146, spd: 96, crit: 0.09, brk: 3 },
      res: { dark: 0.25, fire: 0.10, water: 0.10 },
      ability: { name: '古竜の黒鱗', desc: '被弾時、攻撃した敵に確率で衰弱(2T)を付与し自身HPを3%回復。', eff: { hitWeaken: 0.45, hitHealPct: 0.03 } },
      skills: [
        sk('黒鱗撃', 'phys', 'single', 1.08, 1, 0, 2, 'dark', [{ id: 'weaken', ch: 0.40, dur: 2 }], '黒鱗の盾で殴打し衰弱付与。自身を小回復。', { drain: 0.20 }),
        sk('冥竜の咆哮', 'phys', 'all', 1.38, 1, 3, 2, 'dark', [{ id: 'weaken', ch: 0.70, dur: 2 }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '敵全体を威圧して衰弱させ、自身に挑発と再生。', { selfBuff: 'regen' }),
        sk('常闇の竜砦', 'phys', 'range', 2.18, 1, 4, 3, 'dark', [{ id: 'defUp', ch: 1, dur: 3, target: 'all' }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '黒竜の障壁を展開し味方全体に鉄壁＋範囲闇撃。', { shieldHpPct: 0.18, defScale: 0.50 })
      ]
    },

    // ===== 闘技の勲章 交換加入 3体 =====
    {
      id: 'volt', name: 'ボルト', kana: 'ぼると', el: 'wind', race: 'machine', cls: 'mechanic', gender: 'm', recModes: ['総力戦・妨害','レイド・水'], initStars: 2, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換',
      base: { hp: 1090, atk: 206, mag: 108, def: 118, mdef: 104, spd: 122, crit: 0.14, brk: 3 },
      res: { wind: 0.20, water: 0.05 },
      ability: { name: '先制空圧装填', desc: '開戦時の行動値-20%。異常付与率+18%。', eff: { startAvCut: 0.20, statusHit: 0.18 } },
      skills: [
        sk('リベット射撃', 'phys', 'single', 1.06, 2, 0, 2, 'pierce', [{ id: 'bind', ch: 0.40, dur: 1 }], '風圧鋲の2連射。確率で拘束付与。'),
        sk('拘束ワイヤー網', 'phys', 'range', 1.62, 1, 2, 3, 'cc', [{ id: 'bind', ch: 0.85, dur: 2 }, { id: 'stun', ch: 0.45, dur: 1 }], '範囲に鋼索を放ち拘束・気絶と大きな行動遅延。', { delay: 0.24 }),
        sk('暴風エアキャノン', 'phys', 'all', 2.34, 2, 4, 4, 'wind', [{ id: 'bind', ch: 0.80, dur: 2 }, { id: 'silence', ch: 0.55, dur: 2 }], '圧縮暴風で敵全体を吹き飛ばし遅延・拘束・沈黙。', { delay: 0.20 })
      ]
    },
    {
      id: 'tsubaki', name: 'ツバキ', kana: 'つばき', el: 'fire', race: 'god', cls: 'archer', gender: 'f', recModes: ['レイド・風','総力戦・物理'], initStars: 3, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換',
      base: { hp: 1000, atk: 234, mag: 120, def: 96, mdef: 116, spd: 123, crit: 0.21, brk: 2 },
      res: { fire: 0.25, light: 0.10 },
      ability: { name: '陽鳥の先見', desc: '開戦時の行動値-18%。沈黙・火傷中の敵に与ダメ+18%。', eff: { startAvCut: 0.18, bonusVs: 'silence', bonusVs2: 'burn', dmgBonus: 0.18 } },
      skills: [
        sk('朱雀の羽矢', 'phys', 'single', 1.12, 1, 0, 2, 'fire', [{ id: 'burn', ch: 0.40, dur: 2 }], '炎を纏った神矢の単体射撃。'),
        sk('封言の桧扇矢', 'phys', 'single', 2.04, 2, 2, 2, 'fire', [{ id: 'silence', ch: 0.85, dur: 2 }, { id: 'burn', ch: 0.65, dur: 2 }], '敵の詠唱を封じる2連神矢。高確率で沈黙。'),
        sk('天照・紅鳥一箭', 'phys', 'single', 3.46, 1, 4, 3, 'fire', [{ id: 'burn', ch: 0.90, dur: 3 }, { id: 'vuln', ch: 0.70, dur: 2 }], '太陽の炎を一点に凝縮し射抜く超倍率の一矢。', { pen: 0.22 })
      ]
    },
    {
      id: 'doran', name: 'ドラン', kana: 'どらん', el: 'neutral', race: 'monster', cls: 'knight', gender: 'm', recModes: ['塔','闘技場'], initStars: 2, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換',
      base: { hp: 1500, atk: 164, mag: 82, def: 168, mdef: 136, spd: 92, crit: 0.08, brk: 3 },
      res: { fire: 0.10, water: 0.05, wind: 0.10 },
      ability: { name: '岩盤の返し', desc: '被弾時、30%で反撃し低確率で気絶(1T)を付与。', eff: { counterChance: 0.30, counterStun: 0.35 } },
      skills: [
        sk('岩拳', 'phys', 'single', 1.06, 1, 0, 2, 'impact', [{ id: 'stun', ch: 0.25, dur: 1 }], '硬質な岩の拳で殴打。稀に気絶。'),
        sk('玄武の守り', 'buff', 'self', 0, 1, 3, 0, 'buff', [{ id: 'taunt', ch: 1, dur: 2 }, { id: 'defUp', ch: 1, dur: 3 }, { id: 'counter', ch: 1, dur: 2 }], '自身に挑発・鉄壁・反撃・障壁を張る。', { shieldHpPct: 0.22 }),
        sk('震岩・大崩落', 'phys', 'all', 2.02, 1, 4, 4, 'impact', [{ id: 'stun', ch: 0.52, dur: 1 }], '大地を揺るがす衝撃波で敵全体に気絶とBREAK。', { defScale: 0.55 })
      ]
    },

    // ===== 討伐の印（レイド）交換加入 2体 =====
    {
      id: 'mizuchi', name: 'ミヅチ', kana: 'みづち', el: 'water', race: 'dragon', cls: 'wizard', gender: 'f', recModes: ['レイド・炎','総力戦・魔法'], initStars: 3, obtain: '討伐の印交換',
      shardSource: '討伐の印交換',
      base: { hp: 1030, atk: 88, mag: 244, def: 100, mdef: 144, spd: 112, crit: 0.16, brk: 2 },
      res: { water: 0.25, fire: 0.15, wind: -0.10 },
      ability: { name: '満潮の魔環', desc: '自身が行動するたび魔法攻撃+5%（最大+25%・戦闘中累積）。', eff: { rampMagPct: 0.05, rampMax: 5 } },
      skills: [
        sk('水珠連弾', 'mag', 'single', 1.08, 2, 0, 2, 'water', [{ id: 'frost', ch: 0.45, dur: 2 }], '蒼き水珠を2連射。凍傷を付与。'),
        sk('深淵の魔蝕波', 'mag', 'single', 2.12, 3, 2, 3, 'water', [{ id: 'mbreak', ch: 0.85, dur: 3 }, { id: 'frost', ch: 0.85, dur: 3 }], '単体へ3連の水龍魔法。魔蝕と凍傷を深く刻む。'),
        sk('龍宮秘術・海嘯五連', 'mag', 'single', 3.42, 5, 4, 4, 'water', [{ id: 'frost', ch: 0.95, dur: 3 }, { id: 'vuln', ch: 0.70, dur: 2 }], '長引く戦いで真価を発揮する5連の水龍奥義。')
      ]
    },
    {
      id: 'yakumo', name: 'ヤクモ', kana: 'やくも', el: 'wind', race: 'god', cls: 'assassin', gender: 'm', recModes: ['レイド・水','闘技場'], initStars: 3, obtain: '討伐の印交換',
      shardSource: '討伐の印交換',
      base: { hp: 990, atk: 232, mag: 108, def: 96, mdef: 108, spd: 128, crit: 0.22, brk: 3 },
      res: { wind: 0.25, water: 0.10 },
      ability: { name: '八雲の神速', desc: 'BREAK削り+1。敵をBREAKさせると味方全体に疾風(2T)。', eff: { brkBonusFlat: 1, onBreakPartyBuff: 'spdUp' } },
      skills: [
        sk('かまいたち', 'phys', 'single', 1.08, 2, 0, 2, 'wind', [], '真空の刃による2連撃。'),
        sk('神風・破盾舞', 'phys', 'range', 1.80, 3, 2, 4, 'wind', [{ id: 'evade', ch: 1, dur: 1, target: 'self' }], '3連の嵐刃で範囲の盾を一気に削る。'),
        sk('天狗秘剣・八雲嵐', 'phys', 'single', 3.24, 6, 4, 6, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'all' }, { id: 'dbreak', ch: 0.70, dur: 2 }], '6連の神速嵐刃！圧倒的なBREAK削りで大物を崩す。')
      ]
    },

    // ===== 戦功章（総力戦）交換加入 1体 =====
    {
      id: 'kaname', name: 'カナメ', kana: 'かなめ', el: 'neutral', race: 'machine', cls: 'archer', gender: 'f', recModes: ['総力戦・物理','レイド・無'], initStars: 3, obtain: '戦功章交換',
      shardSource: '戦功章交換',
      base: { hp: 980, atk: 248, mag: 90, def: 98, mdef: 104, spd: 120, crit: 0.26, brk: 2 },
      res: { light: 0.10, dark: 0.10 },
      ability: { name: '零点補正機構', desc: '会心ダメージ+30%。単体狙撃時、必ず防御30%を貫通。', eff: { critDmg: 0.30, singlePen: 0.30 } },
      skills: [
        sk('精密射撃', 'phys', 'single', 1.16, 1, 0, 2, 'pierce', [], '弱点を正確に射抜く無属性狙撃。'),
        sk('ロックオン・二点射', 'phys', 'single', 2.22, 2, 2, 2, 'neutral', [{ id: 'critUp', ch: 1, dur: 2, target: 'self' }, { id: 'vuln', ch: 0.75, dur: 2 }], '自身に必殺を付与し対象を脆弱化する2連射。'),
        sk('電磁穿甲弾・零式', 'phys', 'single', 3.85, 1, 5, 3, 'neutral', [{ id: 'dbreak', ch: 0.85, dur: 3 }], '極限まで加速した一撃必殺の無属性超貫通狙撃。', { pen: 0.45 })
      ]
    },

    // ===== 異界メダル（自動周回クリア限定通貨）交換加入 1体 =====
    {
      id: 'ibara', name: 'イバラ', kana: 'いばら', el: 'light', race: 'monster', cls: 'mechanic', gender: 'f', recModes: ['レイド・闇','総力戦・妨害'], initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換',
      base: { hp: 1080, atk: 146, mag: 218, def: 112, mdef: 126, spd: 117, crit: 0.14, brk: 3 },
      res: { light: 0.15, dark: 0.15 },
      ability: { name: '境界時計の調律', desc: '技Ⅲ発動時、味方全員のスキル待機ターンを1短縮する。', eff: { s3PartyCtRed: 1 } },
      skills: [
        sk('金茨の糸', 'mag', 'single', 1.06, 1, 0, 2, 'light', [{ id: 'bind', ch: 0.40, dur: 1 }], '光る茨歯車で単体を絡め取り確率で拘束。'),
        sk('歯車檻・封縛', 'mag', 'range', 1.72, 2, 2, 3, 'cc', [{ id: 'bind', ch: 0.80, dur: 2 }, { id: 'stun', ch: 0.50, dur: 1 }], '範囲に黄金の歯車檻を展開し拘束・気絶・BREAK。', { delay: 0.16 }),
        sk('交界調律・金灯大車輪', 'mag', 'all', 2.42, 2, 4, 4, 'light', [{ id: 'atkUp', ch: 1, dur: 2, target: 'all' }, { id: 'magUp', ch: 1, dur: 2, target: 'all' }], '敵全体を2連撃し、味方全員の待機ターン-1＋剛力・魔昂付与！', { partyCtRed: 1 })
      ]
    },

    // ===== 残り5属性バイクキャラ（6属性揃い！）＆ 人外四足獣（試運転） =====
    {
      id: 'kaito', name: 'カイト', kana: 'かいと', el: 'water', race: 'dragon', cls: 'knight', gender: 'm', recModes: ['レイド・炎','塔'], isBike: true, initStars: 3, obtain: '塔の証交換',
      shardSource: '塔の証交換',
      base: { hp: 1340, atk: 186, mag: 95, def: 158, mdef: 138, spd: 116, crit: 0.14, brk: 3 },
      res: { water: 0.25, fire: 0.12 },
      ability: { name: '潮風の防波装甲', desc: '味方全員の防御+10%。自身が被弾時、確率で敵へ凍傷を付与。', eff: { partyDefPct: 0.10, counterFrost: 0.35 } },
      skills: [
        sk('スプラッシュラン', 'phys', 'single', 1.08, 1, 0, 2, 'water', [{ id: 'frost', ch: 0.35, dur: 2 }], '水煙を上げて突撃する二輪体当たり。'),
        sk('アクアガード・ドリフト', 'phys', 'range', 1.56, 2, 2, 2, 'water', [{ id: 'defUp', ch: 1, dur: 2, target: 'all' }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '波壁を描き味方全体を守りつつ敵を引きつける。'),
        sk('蒼波フルスロットル', 'phys', 'all', 2.48, 3, 4, 4, 'water', [{ id: 'freeze', ch: 0.45, dur: 1 }, { id: 'shield', ch: 1, dur: 2, target: 'all' }], '巨大水輪を纏う全開突貫！味方全体へ障壁を展開。', { shieldHpPct: 0.18 })
      ]
    },
    {
      id: 'sorato', name: 'ソラト', kana: 'そらと', el: 'wind', race: 'fairy', cls: 'assassin', gender: 'm', recModes: ['闘技場','レイド・水'], isBike: true, initStars: 3, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換',
      base: { hp: 960, atk: 244, mag: 96, def: 94, mdef: 102, spd: 136, crit: 0.25, brk: 2 },
      res: { wind: 0.25, water: 0.12 },
      ability: { name: 'スリップストリーム', desc: '自身の速度+12%。会心発生時、自身の行動ゲージをわずかに早める。', eff: { spdPct: 0.12, critAdvance: 0.12 } },
      skills: [
        sk('ウィンドパス', 'phys', 'single', 1.06, 2, 0, 1, 'wind', [], '風を斬り抜けるすれ違いざまの2連閃。'),
        sk('ターボ・コーナリング', 'phys', 'single', 2.08, 3, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }, { id: 'evade', ch: 1, dur: 2, target: 'self' }], '高速旋回で3連撃し、疾風と見切を得る。'),
        sk('翠嵐ドリフト・音速閃舞', 'phys', 'single', 3.42, 5, 4, 5, 'wind', [{ id: 'bleed', ch: 0.75, dur: 2 }, { id: 'spdUp', ch: 1, dur: 2, target: 'all' }], '音速の翠風軌跡で対象を切り刻む5連奥義！')
      ]
    },
    {
      id: 'lumina', name: 'ルミナ', kana: 'るみな', el: 'light', race: 'god', cls: 'archer', gender: 'f', recModes: ['レイド・闇','総力戦・物理'], isBike: true, initStars: 3, obtain: '討伐の印交換',
      shardSource: '討伐の印交換',
      base: { hp: 1040, atk: 222, mag: 152, def: 108, mdef: 124, spd: 124, crit: 0.22, brk: 2 },
      res: { light: 0.25 },
      ability: { name: '光輪駆動', desc: '味方全員の会心率+8%。技Ⅲ発動時、味方全員のHPを小回復。', eff: { partyCrit: 0.08, s3PartyHealPct: 0.12 } },
      skills: [
        sk('シャインショット', 'phys', 'single', 1.12, 1, 0, 1, 'light', [], '走行しながら放つブレのない光の矢。'),
        sk('ヘイロー・バラージ', 'phys', 'range', 1.82, 3, 2, 2, 'light', [{ id: 'blind', ch: 0.55, dur: 2 }, { id: 'critUp', ch: 1, dur: 2, target: 'all' }], '眩い光矢の連射で範囲を穿ち味方の必殺を高める。'),
        sk('星輪オーバードライブ', 'phys', 'all', 2.74, 3, 4, 4, 'light', [{ id: 'vuln', ch: 0.70, dur: 2 }, { id: 'regen', ch: 1, dur: 2, target: 'all' }], '聖なる二輪の光跡で戦場を貫く3連斉射！味方に再生付与。')
      ]
    },
    {
      id: 'chloe', name: 'クロエ', kana: 'くろえ', el: 'dark', race: 'monster', cls: 'warrior', gender: 'f', recModes: ['レイド・光','総力戦・物理'], isBike: true, initStars: 3, obtain: '戦功章交換',
      shardSource: '戦功章交換',
      base: { hp: 1180, atk: 248, mag: 118, def: 116, mdef: 108, spd: 118, crit: 0.20, brk: 3 },
      res: { dark: 0.25 },
      ability: { name: '夜道の咆哮', desc: '弱体状態の敵に対する与ダメージ+20%。撃破時HP12%回復。', eff: { debuffDmgBonus: 0.20, killHealPct: 0.12 } },
      skills: [
        sk('ダークウィップラン', 'phys', 'single', 1.14, 1, 0, 2, 'dark', [{ id: 'dbreak', ch: 0.35, dur: 2 }], '紫黒の排気煙を纏わせた豪快な一撃。'),
        sk('ミッドナイト・バーン', 'phys', 'range', 1.94, 2, 2, 3, 'dark', [{ id: 'burn', ch: 0.70, dur: 2 }, { id: 'weaken', ch: 0.55, dur: 2 }], '後輪の冥炎を撒き散らし敵を焼き衰弱させる。'),
        sk('冥炎バーンアウト', 'phys', 'all', 2.86, 3, 4, 5, 'dark', [{ id: 'dbreak', ch: 0.75, dur: 2 }, { id: 'poison', ch: 0.65, dur: 2 }], '紫炎の暴走軌道で全てを薙ぎ払う豪快3連奥義！')
      ]
    },
    {
      id: 'gears', name: 'ギアス', kana: 'ぎあす', el: 'neutral', race: 'machine', cls: 'mechanic', gender: 'u', recModes: ['総力戦・妨害','レイド・無'], isBike: true, initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換',
      base: { hp: 1220, atk: 214, mag: 124, def: 138, mdef: 122, spd: 114, crit: 0.18, brk: 4 },
      res: { fire: 0.10, water: 0.10, wind: 0.10 },
      ability: { name: '高圧ボイラー制御', desc: '全技の盾削り+1。偶数行動ごとに自身へ剛力を付与。', eff: { brkBonusFlat: 1, evenTurnAtkUp: true } },
      skills: [
        sk('スチームナックル', 'phys', 'single', 1.10, 1, 0, 2, 'neutral', [], '蒸気圧で加速させた堅実な突進打撃。'),
        sk('バルブ開放・煙幕走', 'phys', 'range', 1.78, 2, 2, 3, 'neutral', [{ id: 'blind', ch: 0.50, dur: 2 }, { id: 'atkUp', ch: 1, dur: 2, target: 'all' }], '白煙を噴いて視界を奪い味方全体の火力を押し上げる。'),
        sk('真鍮ターボクラッシュ', 'phys', 'single', 3.55, 2, 4, 6, 'neutral', [{ id: 'stun', ch: 0.65, dur: 1 }, { id: 'dbreak', ch: 0.80, dur: 2 }], '限界蒸気圧で突っ込む無属性超BREAK2連撃！', { delay: 0.20 })
      ]
    },
    {
      id: 'souga', name: 'ソウガ', kana: 'そうが', el: 'fire', race: 'beast', cls: 'assassin', gender: 'u', recModes: ['レイド・風','闘技場'], quadruped: true, initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換',
      base: { hp: 1020, atk: 256, mag: 132, def: 100, mdef: 106, spd: 134, crit: 0.27, brk: 3 },
      res: { fire: 0.25, wind: 0.15 },
      ability: { name: '蒼炎の俊足', desc: '自身の会心率+10%・速度+10%。炎上中の敵へ与ダメ+22%。', eff: { crit: 0.10, spdPct: 0.10, burnDmgBonus: 0.22 } },
      skills: [
        sk('蒼牙の飛び掛かり', 'phys', 'single', 1.12, 2, 0, 2, 'fire', [{ id: 'burn', ch: 0.45, dur: 2 }], '青い霊炎を纏う鋭い牙で2連噛みつき。'),
        sk('霊炎疾走・円月爪', 'phys', 'range', 1.98, 2, 2, 3, 'fire', [{ id: 'burn', ch: 0.75, dur: 2 }, { id: 'bleed', ch: 0.60, dur: 2 }], '四足で戦場を駆け抜け蒼炎の爪痕を残す。'),
        sk('蒼炎神狼・零距離疾風牙', 'phys', 'single', 3.68, 4, 4, 5, 'fire', [{ id: 'burn', ch: 1, dur: 3 }, { id: 'vuln', ch: 0.80, dur: 2 }], '蒼き炎の流星と化し敵を貫く渾身の4連神狼奥義！', { pen: 0.25 })
      ]
    },
    // ===== 新規人外キャラ 5体（ソウガ［炎・獣］と合わせ全6属性・キメラ＆ロボ含む！） =====
    {
      id: 'kaiga', name: 'カイガ', kana: 'かいが', el: 'water', race: 'beast', cls: 'knight', gender: 'u', quadruped: true, initStars: 3, obtain: '塔の証交換',
      shardSource: '塔の証交換', recModes: ['塔', 'レイド・炎', '総力戦・妨害'],
      base: { hp: 1460, atk: 186, mag: 128, def: 158, mdef: 144, spd: 106, crit: 0.14, brk: 3 },
      res: { water: 0.28, fire: 0.12 },
      ability: { name: '白波の氷鬣', desc: '自身の最大HP+16%・物防+12%。被弾時、味方全体の盾削り効率を保つ障壁を自身に展開。', eff: { hpPct: 0.16, defPct: 0.12, shieldStartPct: 0.18 } },
      skills: [
        sk('氷牙の体当たり', 'phys', 'single', 1.06, 1, 0, 2, 'water', [{ id: 'frost', ch: 0.45, dur: 2 }], '凍える鬣を逆立て敵を押し返す重撃。'),
        sk('蒼海護哮', 'buff', 'all', 0, 1, 3, 1, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }, { id: 'shield', ch: 1, dur: 2, val: 0.16 }], '雄叫びで敵の狙いを引きつけ味方へ鉄壁と障壁を張る。'),
        sk('氷鬣海嘯撃', 'phys', 'all', 2.48, 2, 4, 5, 'water', [{ id: 'freeze', ch: 0.55, dur: 1 }, { id: 'frost', ch: 0.85, dur: 3 }], '氷塊の津波を纏い戦場ごと凍てつかせる巨獣奥義！')
      ]
    },
    {
      id: 'zepha', name: 'ゼファ', kana: 'ぜふぁ', el: 'wind', race: 'fairy', cls: 'archer', gender: 'u', quadruped: true, initStars: 3, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換', recModes: ['レイド・水', '闘技場', '総力戦・物理'],
      base: { hp: 1040, atk: 242, mag: 126, def: 102, mdef: 118, spd: 132, crit: 0.25, brk: 3 },
      res: { wind: 0.25 },
      ability: { name: '追風の風切羽', desc: '味方全員の速度+6%。自身の会心ダメージ+20%。', eff: { partySpdPct: 0.06, critDmg: 0.20 } },
      skills: [
        sk('翠羽射ち', 'phys', 'single', 1.08, 2, 0, 1, 'wind', [], '鋭利な風切羽を連続で撃ち出す高速射撃。'),
        sk('旋風滑空', 'phys', 'range', 1.88, 2, 2, 2, 'wind', [{ id: 'bleed', ch: 0.65, dur: 2 }, { id: 'spdUp', ch: 1, dur: 2, target: 'all' }], '上昇気流に乗って切り裂き味方全体の速度を高める。'),
        sk('翠嵐羽刃雨', 'phys', 'all', 2.86, 4, 4, 4, 'wind', [{ id: 'vuln', ch: 0.72, dur: 2 }, { id: 'bleed', ch: 0.75, dur: 3 }], '天空から無数の翡翠羽刃を降らせる4連暴風奥義！')
      ]
    },
    {
      id: 'solon', name: 'ソロン', kana: 'そろん', el: 'light', race: 'dragon', cls: 'priest', gender: 'u', quadruped: true, initStars: 3, obtain: '討伐の印交換',
      shardSource: '討伐の印交換', recModes: ['レイド・闇', '塔', '総力戦'],
      base: { hp: 1260, atk: 122, mag: 226, def: 128, mdef: 156, spd: 116, crit: 0.14, brk: 2 },
      res: { light: 0.28 },
      ability: { name: '聖輪の竜息', desc: '味方全員の状態異常耐性+18%。技Ⅲ発動時、味方全体の弱体を浄化。', eff: { partyRes: 0.18, s3Cleanse: true } },
      skills: [
        sk('蒼玉光閃', 'mag', 'single', 1.04, 1, 0, 1, 'light', [{ id: 'blind', ch: 0.30, dur: 2 }], '胸の蒼玉から清らかな聖光を放つ。'),
        sk('白金翼の慈愛', 'heal', 'allyAll', 1.15, 1, 3, 0, 'heal', [{ id: 'regen', ch: 1, dur: 2 }, { id: 'resUp', ch: 1, dur: 2 }], '聖翼の輝きで味方全員を癒やし再生と浄護を授ける。'),
        sk('白金星光癒', 'mag', 'all', 2.38, 2, 4, 3, 'light', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'regen', ch: 1, dur: 2, target: 'all' }], '光輪から聖なる星光を注ぎ敵を浄め味方を癒やす！', { partyHealPct: 0.22 })
      ]
    },
    {
      id: 'nuera', name: 'ヌエラ', kana: 'ぬえら', el: 'dark', race: 'monster', cls: 'warrior', gender: 'u', quadruped: true, initStars: 3, obtain: '戦功章交換',
      shardSource: '戦功章交換', recModes: ['レイド・光', '総力戦・物理', '闘技場'],
      base: { hp: 1220, atk: 262, mag: 154, def: 116, mdef: 112, spd: 122, crit: 0.24, brk: 3 },
      res: { dark: 0.25, fire: 0.10 },
      ability: { name: '三影共鳴', desc: '継続被害状態の敵へ与ダメージ+24%。攻撃力+10%。', eff: { debuffDmgBonus: 0.24, atkPct: 0.10 } },
      skills: [
        sk('蛇尾毒咬', 'phys', 'single', 1.12, 2, 0, 2, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }], '獅爪と毒蛇の尾で畳み掛ける二段奇襲。'),
        sk('紅鬣角砕き', 'phys', 'range', 1.96, 2, 2, 3, 'fire', [{ id: 'burn', ch: 0.70, dur: 2 }, { id: 'dbreak', ch: 0.65, dur: 2 }], '灼熱の鬣と黄金角で敵陣の守りを引き裂く。'),
        sk('三影絶爪牙', 'phys', 'single', 3.78, 3, 4, 5, 'dark', [{ id: 'poison', ch: 0.90, dur: 3 }, { id: 'bleed', ch: 0.90, dur: 3 }, { id: 'burn', ch: 0.90, dur: 3 }], '獅・山羊・蛇の三影が一斉に襲う極限3連キメラ奥義！', { pen: 0.24 })
      ]
    },
    {
      id: 'kurogane', name: 'クロガネ', kana: 'くろがね', el: 'neutral', race: 'machine', cls: 'mechanic', gender: 'u', quadruped: true, initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換', recModes: ['総力戦・物理', '総力戦・妨害', 'レイド・無'],
      base: { hp: 1340, atk: 238, mag: 140, def: 148, mdef: 126, spd: 108, crit: 0.20, brk: 4 },
      res: { fire: 0.12, water: 0.12, wind: 0.12 },
      ability: { name: '四脚安定射撃', desc: '全技の盾削り+1。自身の物防15%を物理攻撃力へ加算相当の火力強化。', eff: { brkBonusFlat: 1, atkPct: 0.12, defPct: 0.10 } },
      skills: [
        sk('照準徹甲弾', 'phys', 'single', 1.12, 1, 0, 2, 'neutral', [{ id: 'dbreak', ch: 0.40, dur: 2 }], '単眼レンズで精密ロックして撃つ徹甲弾。'),
        sk('高圧榴弾斉射', 'phys', 'range', 1.88, 2, 2, 3, 'impact', [{ id: 'bind', ch: 0.60, dur: 2 }, { id: 'weaken', ch: 0.55, dur: 2 }], '四脚を固定し衝撃榴弾で敵の足を止める。'),
        sk('四脚重装斉射', 'phys', 'all', 2.94, 3, 4, 6, 'neutral', [{ id: 'stun', ch: 0.58, dur: 1 }, { id: 'dbreak', ch: 0.85, dur: 2 }], '主砲レールキャノンから放つ破砕特化の3連砲撃！', { delay: 0.18 })
      ]
    },
    // ===== 新規車乗りキャラ 6体（全6属性・車種差別化！） =====
    {
      id: 'guren', name: 'グレン', kana: 'ぐれん', el: 'fire', race: 'human', cls: 'warrior', gender: 'm', isCar: true, initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換', recModes: ['レイド・風', '総力戦・物理', '通常'],
      base: { hp: 1240, atk: 256, mag: 102, def: 124, mdef: 104, spd: 122, crit: 0.22, brk: 3 },
      res: { fire: 0.25 },
      ability: { name: '過給エンジン全開', desc: '自身の物攻+14%・速度+8%。炎上敵へ追加ダメージ。', eff: { atkPct: 0.14, spdPct: 0.08, burnDmgBonus: 0.18 } },
      skills: [
        sk('バンパースマッシュ', 'phys', 'single', 1.14, 1, 0, 2, 'fire', [{ id: 'burn', ch: 0.40, dur: 2 }], '唸る過給機そのままに正面から弾き飛ばす。'),
        sk('ニトロ・ドリフト', 'phys', 'range', 1.94, 2, 2, 3, 'fire', [{ id: 'burn', ch: 0.72, dur: 2 }, { id: 'atkUp', ch: 1, dur: 2, target: 'self' }], '灼熱のタイヤ跡を描き範囲を焼き払う豪快ドリフト。'),
        sk('紅蓮バーンアウト', 'phys', 'all', 2.92, 3, 4, 5, 'fire', [{ id: 'burn', ch: 0.90, dur: 3 }, { id: 'dbreak', ch: 0.75, dur: 2 }], '火柱を噴き上げながら突撃する紅蓮3連奥義！')
      ]
    },
    {
      id: 'marina', name: 'マリナ', kana: 'まりな', el: 'water', race: 'fairy', cls: 'priest', gender: 'f', isCar: true, initStars: 3, obtain: '討伐の印交換',
      shardSource: '討伐の印交換', recModes: ['レイド・炎', '塔', '総力戦'],
      base: { hp: 1180, atk: 114, mag: 222, def: 118, mdef: 146, spd: 124, crit: 0.15, brk: 2 },
      res: { water: 0.25 },
      ability: { name: '潮風ドライブ', desc: '味方全員の速度+6%・回復効率向上。戦闘開始時に再生付与。', eff: { partySpdPct: 0.06, healBonus: 0.16 } },
      skills: [
        sk('しぶきターン', 'mag', 'single', 1.04, 1, 0, 1, 'water', [{ id: 'frost', ch: 0.35, dur: 2 }], '爽やかな水飛沫を跳ね上げて敵を冷やす。'),
        sk('マリン・ピットイン', 'heal', 'allyAll', 1.12, 1, 3, 0, 'heal', [{ id: 'regen', ch: 1, dur: 2 }, { id: 'spdUp', ch: 1, dur: 2 }], '軽快な援護走で味方全員を回復し疾風を配る。'),
        sk('蒼波スプラッシュ', 'mag', 'all', 2.42, 2, 4, 3, 'water', [{ id: 'frost', ch: 0.80, dur: 2 }, { id: 'shield', ch: 1, dur: 2, target: 'all', val: 0.14 }], '大海の大波を巻き起こし味方に水膜障壁を張る！')
      ]
    },
    {
      id: 'arashi', name: 'アラシ', kana: 'あらし', el: 'wind', race: 'beast', cls: 'assassin', gender: 'm', isCar: true, initStars: 3, obtain: '闘技の勲章交換',
      shardSource: '闘技の勲章交換', recModes: ['闘技場', 'レイド・水', '総力戦・物理'],
      base: { hp: 1060, atk: 248, mag: 112, def: 104, mdef: 108, spd: 138, crit: 0.28, brk: 3 },
      res: { wind: 0.25 },
      ability: { name: '最速ライン取り', desc: '自身の速度+12%・会心率+10%。', eff: { spdPct: 0.12, crit: 0.10 } },
      skills: [
        sk('スリップストリーム', 'phys', 'single', 1.10, 2, 0, 2, 'wind', [], '風を切り裂く超高速すれ違い2連撃。'),
        sk('ヘアピン・カッター', 'phys', 'range', 1.92, 2, 2, 3, 'wind', [{ id: 'bleed', ch: 0.65, dur: 2 }, { id: 'evade', ch: 1, dur: 1, target: 'self' }], '鋭角ターンで竜巻刃を放ち見切り状態へ。'),
        sk('翠風ターボ旋', 'phys', 'single', 3.66, 4, 4, 5, 'wind', [{ id: 'vuln', ch: 0.80, dur: 2 }, { id: 'bleed', ch: 0.85, dur: 3 }], '音速領域のターボ加速で叩き込む4連斬走！', { pen: 0.22 })
      ]
    },
    {
      id: 'claire', name: 'クレア', kana: 'くれあ', el: 'light', race: 'god', cls: 'knight', gender: 'f', isCar: true, initStars: 3, obtain: '塔の証交換',
      shardSource: '塔の証交換', recModes: ['塔', 'レイド・闇', '闘技場'],
      base: { hp: 1420, atk: 192, mag: 152, def: 156, mdef: 150, spd: 114, crit: 0.15, brk: 3 },
      res: { light: 0.25 },
      ability: { name: '白金車体の加護', desc: '味方全員の物防・魔防+10%。開幕に全体小障壁。', eff: { partyDefPct: 0.10, partyMdefPct: 0.10, shieldStartPct: 0.15 } },
      skills: [
        sk('聖輪チャージ', 'phys', 'single', 1.06, 1, 0, 2, 'light', [{ id: 'blind', ch: 0.35, dur: 2 }], '眩い前照灯と白金バンパーで敵を押し留める。'),
        sk('ロイヤル・ガード', 'buff', 'all', 0, 1, 3, 1, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'counter', ch: 1, dur: 2, target: 'self' }, { id: 'taunt', ch: 1, dur: 2, target: 'self' }], '堂々たる先導で味方を鉄壁で守り反撃態勢をとる。'),
        sk('白金聖車突', 'phys', 'all', 2.58, 2, 4, 4, 'light', [{ id: 'blind', ch: 0.70, dur: 2 }, { id: 'resUp', ch: 1, dur: 2, target: 'all' }], '聖旗を翻し光の軌跡で敵陣を貫く華麗な2連突撃！')
      ]
    },
    {
      id: 'kagerou', name: 'カゲロウ', kana: 'かげろう', el: 'dark', race: 'monster', cls: 'wizard', gender: 'f', isCar: true, initStars: 3, obtain: '戦功章交換',
      shardSource: '戦功章交換', recModes: ['総力戦・魔法', 'レイド・光', '総力戦・妨害'],
      base: { hp: 1080, atk: 106, mag: 264, def: 106, mdef: 136, spd: 124, crit: 0.22, brk: 3 },
      res: { dark: 0.25 },
      ability: { name: '紫光アンダーグロウ', desc: '自身の魔攻+14%。弱体状態の敵へ魔攻ダメ+20%。', eff: { magPct: 0.14, debuffDmgBonus: 0.20 } },
      skills: [
        sk('ネオン・パルス', 'mag', 'single', 1.10, 1, 0, 1, 'dark', [{ id: 'mbreak', ch: 0.40, dur: 2 }], '車体下の紫光から放つ鋭い魔力波動。'),
        sk('ミッドナイト・ヘイズ', 'mag', 'range', 1.96, 2, 2, 2, 'dark', [{ id: 'silence', ch: 0.55, dur: 1 }, { id: 'poison', ch: 0.68, dur: 2 }], '妖しい紫霧を残して走り抜け敵を沈黙・呪毒にする。'),
        sk('冥夜ネオン蝕', 'mag', 'all', 2.94, 3, 4, 4, 'dark', [{ id: 'mbreak', ch: 0.85, dur: 2 }, { id: 'vuln', ch: 0.72, dur: 2 }], '月蝕の残光で戦場を包み込む漆黒の3連魔導奥義！')
      ]
    },
    {
      id: 'todoroki', name: 'トドロキ', kana: 'とどろき', el: 'neutral', race: 'machine', cls: 'archer', gender: 'm', isCar: true, initStars: 3, obtain: '異界メダル交換',
      shardSource: '異界メダル交換', recModes: ['総力戦・物理', 'レイド・無', '通常'],
      base: { hp: 1260, atk: 244, mag: 118, def: 138, mdef: 120, spd: 116, crit: 0.22, brk: 4 },
      res: { fire: 0.10, water: 0.10, wind: 0.10 },
      ability: { name: '悪路走破砲台', desc: '全技の盾削り+1。味方全員の物攻+8%。', eff: { brkBonusFlat: 1, partyAtkPct: 0.08 } },
      skills: [
        sk('旋回機銃射ち', 'phys', 'single', 1.08, 2, 0, 2, 'neutral', [], '後部旋回機砲から連射する堅実な2連弾。'),
        sk('装甲牽制弾', 'phys', 'range', 1.84, 3, 2, 3, 'pierce', [{ id: 'dbreak', ch: 0.65, dur: 2 }, { id: 'critUp', ch: 1, dur: 2, target: 'all' }], '3連牽制射撃で装甲を割り味方の必殺を上げる。'),
        sk('重汽連装掃射', 'phys', 'all', 2.88, 4, 4, 5, 'neutral', [{ id: 'dbreak', ch: 0.80, dur: 2 }, { id: 'bind', ch: 0.55, dur: 1 }], '全砲門を一斉解放し戦場を制圧する4連重砲奥義！')
      ]
    }
  ];

  var LIST = attachTrees(RAW);
  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_HEROES = Object.freeze({
    LIST: LIST,
    MAP: MAP,
    STARTER_IDS: ['baldo', 'renji', 'minato', 'koharu']
  });
})(window);
