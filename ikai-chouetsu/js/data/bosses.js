/* 異界超越 — All 26 bespoke solo large bosses (6 normal + 8 event + 3 tower + 6 raid + 3 assault)
 * STRICT: Every boss ALWAYS appears alone (1 body), ZERO insects, lore strictly Codex-only! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function bsk(name, dmgType, scope, mult, hits, ct, vfx, fx, isUlt) {
    return { name: name, dmgType: dmgType, scope: scope, mult: mult, hits: hits || 1, ct: ct || 0, brk: 0, vfx: vfx || 'impact', fx: fx || [], isUlt: !!isUlt };
  }

  var LIST = [
    // ===== 通常エリアボス 6体 (80x72) =====
    {
      id: 'b_basalt', name: '古砦の鉄鱗竜 バサルト', shortName: 'バサルト', kana: 'ばさると', cat: 'normal', el: 'fire', race: 'dragon', cls: 'knight', isBoss: true, phases: 1,
      base: { hp: 3100, atk: 158, mag: 122, def: 108, mdef: 88, spd: 96, crit: 0.10, shield: 10 },
      res: { fire: 0.25, water: -0.15 },
      skills: [
        bsk('玄武爪撃', 'phys', 'single', 1.05, 1, 0, 'slash', []),
        bsk('岩甲の唸り', 'phys', 'range', 1.32, 1, 2, 'impact', [{ id: 'defUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('熔岩重砲ブレス', 'mag', 'all', 1.65, 1, 4, 'fire', [{ id: 'burn', ch: 0.70, dur: 2 }], true)
      ],
      lore: '蒼緑の辺境街道に聳える古砦を棲み処とする四足の重装岩竜。背を覆う玄武岩の甲鱗は灼熱の熔岩を宿し、歩むたびに石畳を震わせる。'
    },
    {
      id: 'b_akagi', name: '大鬼武者 アカギ', shortName: 'アカギ', kana: 'あかぎ', cat: 'normal', el: 'fire', race: 'monster', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3400, atk: 184, mag: 90, def: 104, mdef: 86, spd: 102, crit: 0.14, shield: 11 },
      res: { fire: 0.20, water: -0.15 },
      skills: [
        bsk('金棒薙ぎ', 'phys', 'single', 1.10, 1, 0, 'impact', []),
        bsk('鬼火の陣太鼓', 'phys', 'range', 1.38, 1, 2, 'fire', [{ id: 'atkUp', ch: 1, dur: 2, target: 'self' }, { id: 'dbreak', ch: 0.45, dur: 2 }]),
        bsk('赤鬼大粉砕', 'phys', 'all', 1.72, 2, 4, 'fire', [{ id: 'stun', ch: 0.35, dur: 1 }], true)
      ],
      lore: '朱鳥の城下町に古の戦絵巻から蘇ったとされる大鬼の武者。金縁の大鎧と鉄鋲の金棒を振るい、己と互角に渡り合う強者を待ち望む。'
    },
    {
      id: 'b_haganemaru', name: '重汽巨兵 ハガネマル', shortName: 'ハガネマル', kana: 'はがねまる', cat: 'normal', el: 'neutral', race: 'machine', cls: 'mechanic', isBoss: true, phases: 1,
      base: { hp: 3900, atk: 174, mag: 96, def: 132, mdef: 90, spd: 92, crit: 0.09, shield: 12 },
      res: { fire: 0.10, wind: 0.10 },
      skills: [
        bsk('杭打ち鉄槌', 'phys', 'single', 1.08, 1, 0, 'impact', []),
        bsk('高圧蒸気噴射', 'mag', 'all', 1.24, 1, 3, 'fire', [{ id: 'blind', ch: 0.45, dur: 2 }]),
        bsk('超汽パイルブレイク', 'phys', 'range', 1.85, 1, 4, 'neutral', [{ id: 'dbreak', ch: 0.65, dur: 2 }], true)
      ],
      lore: '蒸気機工港の象徴として建造された四本煙突の超大型作業機兵。胸の溶鉱炉が轟々と唸りを上げれば、巨大な鉄槌が鋼板すら紙のように打ち抜く。'
    },
    {
      id: 'b_fubuki', name: '凍河の白狼王 フブキ', shortName: 'フブキ', kana: 'ふぶき', cat: 'normal', el: 'water', race: 'beast', cls: 'assassin', isBoss: true, phases: 1,
      base: { hp: 3500, atk: 186, mag: 132, def: 96, mdef: 108, spd: 114, crit: 0.18, shield: 12 },
      res: { water: 0.25, wind: -0.15 },
      skills: [
        bsk('氷牙連襲', 'phys', 'single', 1.08, 2, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]),
        bsk('白銀の遠吠え', 'mag', 'all', 1.28, 1, 3, 'water', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }, { id: 'frost', ch: 0.55, dur: 2 }]),
        bsk('絶対零度・吹雪咆哮', 'mag', 'all', 1.72, 1, 4, 'water', [{ id: 'freeze', ch: 0.40, dur: 1 }], true)
      ],
      lore: '硝子の氷原の頂に君臨する氷晶の鬣を纏った白狼の王。誇り高く孤高の存在であり、氷原を越える資格があるかどうかを旅人に問う。'
    },
    {
      id: 'b_rasuha', name: '砂殿の双翼神 ラスハ', shortName: 'ラスハ', kana: 'らすは', cat: 'normal', el: 'wind', race: 'god', cls: 'wizard', isBoss: true, phases: 1,
      base: { hp: 3650, atk: 118, mag: 196, def: 100, mdef: 128, spd: 108, crit: 0.13, shield: 12 },
      res: { wind: 0.25, fire: -0.15 },
      skills: [
        bsk('熱砂の杖撃', 'mag', 'single', 1.08, 1, 0, 'wind', []),
        bsk('日輪の審判風', 'mag', 'range', 1.42, 2, 2, 'wind', [{ id: 'mbreak', ch: 0.55, dur: 2 }, { id: 'blind', ch: 0.40, dur: 2 }]),
        bsk('大砂嵐・双翼天罰', 'mag', 'all', 1.78, 2, 4, 'wind', [{ id: 'silence', ch: 0.40, dur: 1 }], true)
      ],
      lore: '黄昏の砂漠神殿で古の王墓を守る隼仮面の神。背後の日輪と黄金の双翼が羽ばたけば、千年の砂塵が渦を巻いて不届き者を押し返す。'
    },
    {
      id: 'b_tellus', name: '星環の守護神 テルス', shortName: 'テルス', kana: 'てるす', cat: 'normal', el: 'light', race: 'god', cls: 'knight', isBoss: true, phases: 2,
      base: { hp: 4300, atk: 186, mag: 168, def: 124, mdef: 124, spd: 104, crit: 0.14, shield: 14 },
      res: { light: 0.25, dark: -0.15 },
      skills: [
        bsk('聖剣一閃', 'phys', 'single', 1.10, 1, 0, 'light', []),
        bsk('三重星環の加護', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'atkUp', ch: 1, dur: 2 }]),
        bsk('星界裁定・グランレイ', 'mag', 'all', 1.84, 2, 4, 'light', [{ id: 'vuln', ch: 0.60, dur: 2 }], true)
      ],
      lore: '星鉄の空中回廊の最奥に立つ三重星環の聖騎士神。白銀の鎧と大剣は幾多の異界を繋ぐ門の鍵であり、試練を越えた者のみに先を許す。'
    },

    // ===== イベントボス 8体 (80x72) =====
    {
      id: 'b_konoha', name: '千年桜の大樹精 コノハ', shortName: 'コノハ', kana: 'このは', cat: 'event', el: 'wind', race: 'fairy', cls: 'priest', isBoss: true, phases: 1,
      base: { hp: 3600, atk: 124, mag: 162, def: 106, mdef: 122, spd: 98, crit: 0.09, shield: 11 },
      res: { wind: 0.20, fire: -0.15 },
      skills: [
        bsk('根払い', 'phys', 'single', 1.04, 1, 0, 'wind', [{ id: 'bind', ch: 0.35, dur: 1 }]),
        bsk('花霞の眠り歌', 'mag', 'range', 1.32, 1, 3, 'wind', [{ id: 'sleep', ch: 0.45, dur: 1 }, { id: 'regen', ch: 1, dur: 2, target: 'self' }]),
        bsk('千年桜・満開花嵐', 'mag', 'all', 1.68, 2, 4, 'wind', [{ id: 'sleep', ch: 0.38, dur: 1 }], true)
      ],
      lore: '春宴の丘に千年以上根を張る御神木の大樹精。注連縄の奥に宿る翠の核が輝くと、丘一面を覆うほどの桜吹雪が夜空に舞い上がる。'
    },
    {
      id: 'b_oowada', name: '珊瑚礁の巨甲亀 オオワダ', shortName: 'オオワダ', kana: 'おおわだ', cat: 'event', el: 'water', race: 'beast', cls: 'knight', isBoss: true, phases: 1,
      base: { hp: 4100, atk: 158, mag: 136, def: 136, mdef: 104, spd: 92, crit: 0.08, shield: 13 },
      res: { water: 0.25, wind: -0.15 },
      skills: [
        bsk('重甲タックル', 'phys', 'single', 1.06, 1, 0, 'water', []),
        bsk('珊瑚防壁', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'regen', ch: 1, dur: 2 }]),
        bsk('大渦タイダルウェイブ', 'mag', 'all', 1.66, 1, 4, 'water', [{ id: 'frost', ch: 0.65, dur: 2 }], true)
      ],
      lore: '背中に色とりどりの珊瑚と小島を乗せて回遊する伝説の巨亀。盛夏の季節だけ浅瀬へ顔を出し、旅人たちに力比べを挑んで楽しむ。'
    },
    {
      id: 'b_tomoshi', name: '大南瓜の灯火鬼 トモシ', shortName: 'トモシ', kana: 'ともし', cat: 'event', el: 'dark', race: 'monster', cls: 'wizard', isBoss: true, phases: 1,
      base: { hp: 3550, atk: 112, mag: 186, def: 96, mdef: 120, spd: 104, crit: 0.13, shield: 11 },
      res: { dark: 0.20, light: -0.15 },
      skills: [
        bsk('燭台火球', 'mag', 'single', 1.06, 1, 0, 'fire', [{ id: 'burn', ch: 0.35, dur: 2 }]),
        bsk('悪戯の呪霧', 'mag', 'all', 1.28, 1, 3, 'dark', [{ id: 'poison', ch: 0.55, dur: 2 }, { id: 'blind', ch: 0.40, dur: 2 }]),
        bsk('秋宵・大提灯カーニバル', 'mag', 'all', 1.74, 2, 4, 'dark', [{ id: 'burn', ch: 0.60, dur: 2 }], true)
      ],
      lore: '秋灯収穫祭の主役を自称する巨大な南瓜頭の大鬼。三連燭台の杖を掲げて愉快に笑い、祭りを一番盛り上げた挑戦者に惜しみなく褒美を配る。'
    },
    {
      id: 'b_shirokane', name: '聖夜の白鹿神 シロカネ', shortName: 'シロカネ', kana: 'しろかね', cat: 'event', el: 'light', race: 'beast', cls: 'priest', isBoss: true, phases: 1,
      base: { hp: 3750, atk: 138, mag: 174, def: 104, mdef: 128, spd: 107, crit: 0.11, shield: 12 },
      res: { light: 0.20, dark: -0.15 },
      skills: [
        bsk('聖角突き', 'phys', 'single', 1.05, 1, 0, 'light', []),
        bsk('白銀の鐘灯', 'buff', 'self', 0, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }, { id: 'resUp', ch: 1, dur: 2 }]),
        bsk('聖夜星降る角光', 'mag', 'all', 1.70, 2, 4, 'light', [{ id: 'blind', ch: 0.45, dur: 2 }], true)
      ],
      lore: '真紅のケープと金の灯籠を角に飾った聖夜の白鹿神。雪空を駆ける足跡は銀の星屑となり、見上げた街人へ一年の無事を届ける。'
    },
    {
      id: 'b_daigo', name: '鉄腕生徒会長 ダイゴ', shortName: 'ダイゴ', kana: 'だいご', cat: 'event', el: 'neutral', race: 'human', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3650, atk: 166, mag: 78, def: 108, mdef: 90, spd: 103, crit: 0.14, shield: 12 },
      res: { fire: 0.10, water: 0.05 },
      skills: [
        bsk('特大竹刀打ち', 'phys', 'single', 1.06, 1, 0, 'impact', []),
        bsk('生徒会訓・喝！', 'phys', 'range', 1.28, 1, 2, 'neutral', [{ id: 'atkUp', ch: 1, dur: 2, target: 'self' }, { id: 'stun', ch: 0.30, dur: 1 }]),
        bsk('異界学園頂点・豪腕面割り', 'phys', 'all', 1.58, 2, 4, 'fire', [{ id: 'dbreak', ch: 0.55, dur: 2 }], true)
      ],
      lore: '異界学園の頂点に立つ熱血生徒会長。肩に羽織った長ランと巨大な竹刀は学園の平和の象徴であり、実力試験では自ら先陣に立つ。'
    },
    {
      id: 'b_tenryu', name: '覇拳の古竜師範 テンリュウ', shortName: 'テンリュウ', kana: 'てんりゅう', cat: 'event', el: 'wind', race: 'dragon', cls: 'warrior', isBoss: true, phases: 1,
      base: { hp: 3900, atk: 194, mag: 118, def: 114, mdef: 102, spd: 109, crit: 0.17, shield: 12 },
      res: { wind: 0.20, fire: -0.15 },
      skills: [
        bsk('竜掌打', 'phys', 'single', 1.10, 2, 0, 'wind', []),
        bsk('気功練成', 'phys', 'range', 1.40, 1, 2, 'impact', [{ id: 'critUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('奥義・蒼天竜波動', 'phys', 'all', 1.80, 3, 4, 'wind', [{ id: 'vuln', ch: 0.60, dur: 2 }], true)
      ],
      lore: '蒼天武闘大会の特別師範を務める古竜族の武道家。長い白髭を揺らしながらも気迫は若者顔負けで、放つ気功波は雲をも突き抜ける。'
    },
    {
      id: 'b_bunbuku', name: '秘湯の大湯煙狸 ブンブク', shortName: 'ブンブク', kana: 'ぶんぶく', cat: 'event', el: 'water', race: 'monster', cls: 'mechanic', isBoss: true, phases: 1,
      base: { hp: 4000, atk: 148, mag: 162, def: 116, mdef: 112, spd: 97, crit: 0.11, shield: 12 },
      res: { water: 0.20, fire: 0.15, wind: -0.15 },
      skills: [
        bsk('木桶水鉄砲', 'mag', 'single', 1.06, 1, 0, 'water', []),
        bsk('のぼせ湯煙弾', 'mag', 'range', 1.32, 1, 2, 'water', [{ id: 'weaken', ch: 0.55, dur: 2 }, { id: 'regen', ch: 1, dur: 2, target: 'self' }]),
        bsk('源泉大噴射・極楽砲', 'mag', 'all', 1.72, 2, 4, 'water', [{ id: 'bind', ch: 0.45, dur: 1 }], true)
      ],
      lore: '湯煙温泉郷の番頭を務める巨体の大狸。右腕に抱えた特注の檜桶砲は湯温調節も掃除もこなす傑作で、マナー違反の客へは熱湯を浴びせる。'
    },
    {
      id: 'b_masca', name: '時計塔の怪盗王 マスカ', shortName: 'マスカ', kana: 'ますか', cat: 'event', el: 'dark', race: 'human', cls: 'assassin', isBoss: true, phases: 1,
      base: { hp: 3550, atk: 192, mag: 132, def: 96, mdef: 106, spd: 118, crit: 0.21, shield: 11 },
      res: { dark: 0.20, light: -0.15 },
      skills: [
        bsk('予告カード斬り', 'phys', 'single', 1.10, 2, 0, 'pierce', []),
        bsk('秒針の幻惑', 'phys', 'range', 1.36, 2, 2, 'dark', [{ id: 'silence', ch: 0.50, dur: 1 }, { id: 'evade', ch: 1, dur: 1, target: 'self' }]),
        bsk('真夜中の終幕・零時斬', 'phys', 'all', 1.80, 3, 4, 'dark', [{ id: 'bleed', ch: 0.65, dur: 2 }], true)
      ],
      lore: '大時計を背に不敵な笑みを浮かべる希代の怪盗王。零時の鐘が鳴り響く瞬間、白銀の仮面と真紅の裏地を翻して華麗な勝負を仕掛けてくる。'
    },

    // ===== 塔専用 完全新規大型ボス 3体 (96x80) =====
    {
      id: 'b_tower_seiran', name: '蒼石の門番巨竜 セイラン', shortName: 'セイラン', kana: 'せいらん', cat: 'tower', el: 'water', race: 'dragon', cls: 'knight', isBoss: true, phases: 2,
      base: { hp: 5600, atk: 196, mag: 174, def: 126, mdef: 118, spd: 106, crit: 0.14, shield: 15 },
      res: { water: 0.30, fire: 0.10, wind: -0.15 },
      skills: [
        bsk('蒼翼爪撃', 'phys', 'single', 1.12, 1, 0, 'water', [{ id: 'frost', ch: 0.45, dur: 2 }]),
        bsk('氷晶旋回', 'mag', 'range', 1.44, 2, 2, 'water', [{ id: 'mbreak', ch: 0.55, dur: 2 }, { id: 'defUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('蒼石絶界・氷嵐咆哮', 'mag', 'all', 1.92, 2, 4, 'water', [{ id: 'freeze', ch: 0.42, dur: 1 }], true)
      ],
      lore: '蒼石の塔の節目を守る巨大な双翼ワイバーン。蒼石の魔力を吸い上げた結晶の翼は塔の外壁より硬く、登頂者の覚悟を凍える咆哮で試す。'
    },
    {
      id: 'b_tower_kanaya', name: '赤銅の鍛冶機神 カナヤ', shortName: 'カナヤ', kana: 'かなや', cat: 'tower', el: 'fire', race: 'machine', cls: 'warrior', isBoss: true, phases: 2,
      base: { hp: 6400, atk: 214, mag: 142, def: 138, mdef: 114, spd: 100, crit: 0.15, shield: 17 },
      res: { fire: 0.30, wind: 0.10, water: -0.15 },
      skills: [
        bsk('四腕鍛造打', 'phys', 'single', 1.14, 2, 0, 'impact', []),
        bsk('溶炉全開・赤熱鎚', 'phys', 'range', 1.50, 2, 2, 'fire', [{ id: 'burn', ch: 0.70, dur: 3 }, { id: 'dbreak', ch: 0.60, dur: 2 }]),
        bsk('神鉄鍛錬・業火大車輪', 'phys', 'all', 2.02, 3, 4, 'fire', [{ id: 'burn', ch: 0.85, dur: 3 }, { id: 'stun', ch: 0.35, dur: 1 }], true)
      ],
      lore: '赤銅の塔の奥座敷で永遠に神鉄を打ち続ける四本腕の鍛冶機神。背後の大歯車が軋むたび胸の炉が紅蓮に燃え、並の武具を赤く溶かす。'
    },
    {
      id: 'b_tower_yomi', name: '黒曜の星蝕魔王 ヨミ', shortName: 'ヨミ', kana: 'よみ', cat: 'tower', el: 'dark', race: 'monster', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 7200, atk: 162, mag: 228, def: 128, mdef: 142, spd: 110, crit: 0.17, shield: 19 },
      res: { dark: 0.30, light: -0.15 },
      skills: [
        bsk('星蝕の錫杖', 'mag', 'single', 1.14, 1, 0, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }]),
        bsk('黒曜四翼の呪詛', 'mag', 'all', 1.48, 2, 2, 'dark', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'silence', ch: 0.45, dur: 1 }]),
        bsk('終焉星蝕・黄泉覆い', 'mag', 'all', 2.15, 3, 4, 'dark', [{ id: 'vuln', ch: 0.75, dur: 2 }, { id: 'poison', ch: 0.85, dur: 3 }], true)
      ],
      lore: '黒曜の塔の頂に君臨する星蝕の魔王。背に負う黒い日輪は光すら吸い込み、四枚の漆黒翼を広げた姿は見た者の時を止めるほどの威容を放つ。'
    },

    // ===== レイド専用 完全新規大型ボス 6属性 (96x80・3フェーズ長尺) =====
    {
      id: 'b_raid_enma', name: '熔岩核の炎帝竜 エンマ', shortName: 'エンマ', kana: 'えんま', cat: 'raid', el: 'fire', race: 'dragon', cls: 'warrior', isBoss: true, phases: 3,
      base: { hp: 11500, atk: 196, mag: 168, def: 116, mdef: 106, spd: 104, crit: 0.15, shield: 18 },
      res: { fire: 0.40, wind: 0.15, water: -0.25 },
      skills: [
        bsk('覇王竜爪', 'phys', 'single', 1.12, 2, 0, 'fire', [{ id: 'burn', ch: 0.50, dur: 2 }]),
        bsk('紅蓮鬣・火柱連撃', 'phys', 'range', 1.46, 2, 2, 'fire', [{ id: 'burn', ch: 0.80, dur: 3 }, { id: 'dbreak', ch: 0.55, dur: 2 }]),
        bsk('炎帝咆哮・焦土開闢', 'mag', 'all', 1.98, 3, 4, 'fire', [{ id: 'burn', ch: 0.90, dur: 3 }], true)
      ],
      lore: '二足で屹立し紅炎の双翼を広げる炎の帝王竜。胸の熔岩核が鼓動するたびに大気が揺らぎ、真の力を解き放つほど炎は白熱していく。'
    },
    {
      id: 'b_raid_wadatsumi', name: '深淵の海皇龍 ワダツミ', shortName: 'ワダツミ', kana: 'わだつみ', cat: 'raid', el: 'water', race: 'god', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 11800, atk: 146, mag: 204, def: 112, mdef: 126, spd: 105, crit: 0.13, shield: 18 },
      res: { water: 0.40, fire: 0.15, wind: -0.25 },
      skills: [
        bsk('蒼髭水閃', 'mag', 'single', 1.10, 1, 0, 'water', [{ id: 'frost', ch: 0.50, dur: 2 }]),
        bsk('潮珠の大渦', 'mag', 'range', 1.44, 2, 2, 'water', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'frost', ch: 0.75, dur: 3 }]),
        bsk('海皇天昇・深淵海嘯', 'mag', 'all', 1.96, 2, 4, 'water', [{ id: 'freeze', ch: 0.42, dur: 1 }], true)
      ],
      lore: '七つの海の深淵を統べる東洋の長大な海皇龍。抱える潮珠はすべての海の満ち引きを司り、一度うねれば水平線まで大波が駆け抜ける。'
    },
    {
      id: 'b_raid_ookaze', name: '嵐嶺の大鷲王 オオカゼ', shortName: 'オオカゼ', kana: 'おおかぜ', cat: 'raid', el: 'wind', race: 'beast', cls: 'assassin', isBoss: true, phases: 3,
      base: { hp: 10800, atk: 204, mag: 142, def: 104, mdef: 108, spd: 116, crit: 0.19, shield: 17 },
      res: { wind: 0.40, water: 0.15, fire: -0.25 },
      skills: [
        bsk('黄金鉤爪', 'phys', 'single', 1.10, 2, 0, 'wind', [{ id: 'bleed', ch: 0.45, dur: 2 }]),
        bsk('竜巻羽撃き', 'phys', 'all', 1.38, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('嵐嶺絶空・大烈風', 'phys', 'all', 1.94, 3, 4, 'wind', [{ id: 'bleed', ch: 0.75, dur: 3 }], true)
      ],
      lore: '雲を割るほどの巨翼を広げる嵐嶺の大鷲王。そのひと羽ばたきが山岳の天候を塗り替え、獲物へは音速を超える旋風爪を叩き込む。'
    },
    {
      id: 'b_raid_asahi', name: '日輪の黄金機神 アサヒ', shortName: 'アサヒ', kana: 'あさひ', cat: 'raid', el: 'light', race: 'machine', cls: 'priest', isBoss: true, phases: 3,
      base: { hp: 12000, atk: 152, mag: 202, def: 122, mdef: 126, spd: 103, crit: 0.14, shield: 18 },
      res: { light: 0.40, dark: -0.25 },
      skills: [
        bsk('日輪光矢', 'mag', 'single', 1.10, 1, 0, 'light', []),
        bsk('天球儀の再生光', 'mag', 'range', 1.36, 1, 3, 'light', [{ id: 'regen', ch: 1, dur: 2, target: 'self' }, { id: 'blind', ch: 0.50, dur: 2 }]),
        bsk('天頂照射・暁光大砲', 'mag', 'all', 1.96, 2, 4, 'light', [{ id: 'vuln', ch: 0.65, dur: 2 }], true)
      ],
      lore: '胸に回る黄金の天球儀と巨大な日輪を背負った古代の太陽機神。天頂から降り注ぐ眩い光は、あらゆる影を焼き払うほどの熱量を秘める。'
    },
    {
      id: 'b_raid_yamigami', name: '冥淵の双角竜 ヤミガミ', shortName: 'ヤミガミ', kana: 'やみがみ', cat: 'raid', el: 'dark', race: 'dragon', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 11400, atk: 158, mag: 210, def: 112, mdef: 124, spd: 108, crit: 0.16, shield: 18 },
      res: { dark: 0.40, light: -0.25 },
      skills: [
        bsk('冥環魔弾', 'mag', 'single', 1.12, 2, 0, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }]),
        bsk('六翼の虚無波', 'mag', 'range', 1.46, 2, 2, 'dark', [{ id: 'mbreak', ch: 0.65, dur: 2 }, { id: 'silence', ch: 0.45, dur: 1 }]),
        bsk('常闇創世・六翼冥哮', 'mag', 'all', 2.02, 3, 4, 'dark', [{ id: 'poison', ch: 0.85, dur: 3 }, { id: 'weaken', ch: 0.60, dur: 2 }], true)
      ],
      lore: '地を踏むことなく六枚の星蝕翼で宙に漂う異形の冥界竜。額の第三の目と巡る三つの霊球は、深淵を覗き込んだ者の力を静かに奪い取る。'
    },
    {
      id: 'b_raid_obelisk', name: '交界の白鉄巨神 オベリスク', shortName: 'オベリスク', kana: 'おべりすく', cat: 'raid', el: 'neutral', race: 'machine', cls: 'knight', isBoss: true, phases: 3,
      base: { hp: 12600, atk: 192, mag: 162, def: 132, mdef: 122, spd: 99, crit: 0.12, shield: 20 },
      res: { fire: 0.12, water: 0.12, wind: 0.12, light: 0.12, dark: 0.12 },
      skills: [
        bsk('双大盾圧撃', 'phys', 'single', 1.12, 1, 0, 'neutral', []),
        bsk('交界方陣', 'phys', 'range', 1.42, 2, 3, 'neutral', [{ id: 'defUp', ch: 1, dur: 2, target: 'self' }, { id: 'bind', ch: 0.50, dur: 1 }]),
        bsk('白鉄裁断・モノリス', 'phys', 'all', 1.98, 2, 4, 'neutral', [{ id: 'dbreak', ch: 0.65, dur: 2 }, { id: 'mbreak', ch: 0.65, dur: 2 }], true)
      ],
      lore: '異界同士の境界杭として築かれた双盾の白鉄巨神。いかなる属性にも偏らない純粋な鉄と光の塊は、挑む者の総合力を真っ向から試す。'
    },
    {
      id: 'b_raid_grangel', name: '六彩核の巨粘体 グランゲル', shortName: 'グランゲル', kana: 'ぐらんげる', cat: 'raid', el: 'neutral', race: 'monster', cls: 'wizard', isBoss: true, phases: 3,
      base: { hp: 13200, atk: 196, mag: 224, def: 124, mdef: 130, spd: 103, crit: 0.13, shield: 18 },
      res: { fire: 0.08, water: 0.08, wind: 0.08, light: 0.08, dark: 0.08 },
      skills: [
        bsk('虹膜の触腕撃', 'mag', 'single', 1.10, 2, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]),
        bsk('六彩核・共鳴波', 'mag', 'range', 1.44, 2, 2, 'neutral', [{ id: 'burn', ch: 0.40, dur: 2 }, { id: 'poison', ch: 0.40, dur: 2 }, { id: 'mbreak', ch: 0.55, dur: 2 }]),
        bsk('万象溶解・プリズムタイド', 'mag', 'all', 1.98, 3, 4, 'neutral', [{ id: 'vuln', ch: 0.65, dur: 2 }, { id: 'dbreak', ch: 0.50, dur: 2 }], true)
      ],
      lore: '六属性の結晶核を透明な巨体の奥に浮かべた、冠を持たぬ原初の巨大粘体。波打つ虹色の外膜と左右で光色の異なる鋭い瞳で、挑む者を静かに飲み込もうと迫る。'
    },

    // ===== 総力戦専用 完全新規大型ボス 3部門 (96x80・全滅まで戦うスコア戦) =====
    {
      id: 'b_as_crysta', name: '魔鏡の結晶神官 クリスタ', shortName: 'クリスタ', kana: 'くりすた', cat: 'assault', el: 'light', race: 'fairy', cls: 'wizard', isBoss: true, phases: 1,
      recTag: '物理推奨',
      base: { hp: 999999, atk: 130, mag: 184, def: 78, mdef: 340, spd: 104, crit: 0.12, shield: 14 },
      res: { light: 0.15 },
      skills: [
        bsk('鏡面反射光', 'mag', 'single', 1.05, 1, 0, 'light', []),
        bsk('結晶プリズム陣', 'mag', 'range', 1.38, 2, 2, 'light', [{ id: 'blind', ch: 0.45, dur: 2 }]),
        bsk('万華鏡審判・リフレクト', 'mag', 'all', 1.78, 2, 4, 'light', [{ id: 'mbreak', ch: 0.60, dur: 2 }], true)
      ],
      lore: '魔力をことごとく跳ね返す四枚の魔鏡を操る結晶の女神官。魔術の守りこそ鉄壁だが、鋭い刃や剛拳の連打には結晶の亀裂が走りやすい。'
    },
    {
      id: 'b_as_gantetsu', name: '玄鉄の重装戦車兵 ガンテツ', shortName: 'ガンテツ', kana: 'がんてつ', cat: 'assault', el: 'neutral', race: 'machine', cls: 'knight', isBoss: true, phases: 1,
      recTag: '魔法推奨',
      base: { hp: 999999, atk: 190, mag: 110, def: 350, mdef: 76, spd: 98, crit: 0.11, shield: 14 },
      res: {},
      skills: [
        bsk('主砲斉射', 'phys', 'single', 1.08, 1, 0, 'impact', []),
        bsk('鉄甲キャタピラ進撃', 'phys', 'range', 1.40, 2, 2, 'neutral', [{ id: 'dbreak', ch: 0.55, dur: 2 }]),
        bsk('要塞砲・玄鉄バスター', 'phys', 'all', 1.82, 2, 4, 'fire', [{ id: 'burn', ch: 0.55, dur: 2 }], true)
      ],
      lore: '分厚い傾斜玄鉄装甲と連装巨砲を備えた移動要塞戦車。刃も矢も弾き返す重装甲を誇るが、内部機構に直に響く魔術の熱や冷気には脆い。'
    },
    {
      id: 'b_as_narashi', name: '疾駆の暴風妖獣 ナラシ', shortName: 'ナラシ', kana: 'ならし', cat: 'assault', el: 'wind', race: 'beast', cls: 'assassin', isBoss: true, phases: 1,
      recTag: 'CC推奨',
      base: { hp: 999999, atk: 176, mag: 148, def: 112, mdef: 112, spd: 120, crit: 0.16, shield: 10 },
      res: { wind: 0.15 },
      skills: [
        bsk('鎌鼬の三尾', 'phys', 'single', 1.04, 3, 0, 'wind', [{ id: 'bleed', ch: 0.40, dur: 2 }]),
        bsk('雷雲疾駆', 'phys', 'range', 1.36, 2, 2, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }]),
        bsk('暴風三尾・嵐渦斬', 'phys', 'all', 1.76, 3, 4, 'wind', [{ id: 'vuln', ch: 0.55, dur: 2 }], true)
      ],
      lore: '背に雷雲を戴き三本の鎌尾で風を切り裂く高速妖獣。足止め・気絶・凍結・沈黙といった妨害技で勢いを削ぐほど、大きく体勢を崩して隙を見せる。'
    }
  ];

  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_BOSSES = Object.freeze({ LIST: LIST, MAP: MAP });
})(window);
