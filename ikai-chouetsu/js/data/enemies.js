/* 異界超越 — All 24 original regular enemies (6 elements x4, ZERO insects, lore strictly Codex-only!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  function esk(name, dmgType, scope, mult, hits, ct, vfx, fx) {
    return { name: name, dmgType: dmgType, scope: scope, mult: mult, hits: hits || 1, ct: ct || 0, brk: 0, vfx: vfx || 'slash', fx: fx || [] };
  }

  var LIST = [
    // Fire (4)
    {
      id: 'e_goblin_fire', name: '火灯しゴブリン', kana: 'ひともしごぶりん', el: 'fire', race: 'monster', cls: 'warrior', isBoss: false,
      base: { hp: 620, atk: 122, mag: 70, def: 72, mdef: 60, spd: 102, crit: 0.07, shield: 4 },
      skills: [esk('松明振り', 'phys', 'single', 0.95, 1, 0, 'fire', [{ id: 'burn', ch: 0.25, dur: 2 }]), esk('火の粉投げ', 'phys', 'range', 1.15, 1, 3, 'fire', [{ id: 'burn', ch: 0.45, dur: 2 }])],
      lore: '辺境街道の茂みに潜む小鬼。お気に入りの松明を振り回して旅人を驚かせるのが好きだが、自分のマントに火がつきかけて慌てることも多い。'
    },
    {
      id: 'e_wolf_red', name: '紅鬣ウルフ', kana: 'べにたてがみうるふ', el: 'fire', race: 'beast', cls: 'assassin', isBoss: false,
      base: { hp: 580, atk: 138, mag: 62, def: 66, mdef: 58, spd: 116, crit: 0.14, shield: 4 },
      skills: [esk('炎牙噛み', 'phys', 'single', 1.00, 1, 0, 'slash', [{ id: 'bleed', ch: 0.25, dur: 2 }]), esk('紅疾駆', 'phys', 'single', 1.32, 2, 3, 'fire', [{ id: 'burn', ch: 0.40, dur: 2 }])],
      lore: '火の粉を散らす赤い鬣を持つ野生の猟狼。群れで素早く獲物を囲い込み、息の合った連続噛みつきを仕掛けてくる。'
    },
    {
      id: 'e_drake_ember', name: '熾火ドレイク', kana: 'おきびどれいく', el: 'fire', race: 'dragon', cls: 'warrior', isBoss: false,
      base: { hp: 740, atk: 142, mag: 98, def: 88, mdef: 76, spd: 98, crit: 0.10, shield: 5 },
      skills: [esk('尾打ち', 'phys', 'single', 1.00, 1, 0, 'impact', []), esk('幼竜ブレス', 'mag', 'range', 1.25, 1, 3, 'fire', [{ id: 'burn', ch: 0.50, dur: 2 }])],
      lore: 'まだ小さな翼しか持たない四足の幼炎竜。温かい岩場を好んで昼寝しており、起こされると尾先の炎を膨らませて威嚇する。'
    },
    {
      id: 'e_lantern_imp', name: '化け提灯', kana: 'ばけちょうちん', el: 'fire', race: 'monster', cls: 'wizard', isBoss: false,
      base: { hp: 560, atk: 70, mag: 138, def: 64, mdef: 86, spd: 106, crit: 0.09, shield: 4 },
      skills: [esk('怪火玉', 'mag', 'single', 0.98, 1, 0, 'fire', []), esk('舌なめ炎', 'mag', 'single', 1.28, 1, 2, 'fire', [{ id: 'blind', ch: 0.40, dur: 2 }])],
      lore: '城下町の古道具に霊力が宿った提灯の妖怪。夜道でふわりと浮かんで明かりを灯してくれることもあるが、いたずら好きで油断ならない。'
    },

    // Water (4)
    {
      id: 'e_slime_aqua', name: '雫スライム', kana: 'しずくすらいむ', el: 'water', race: 'monster', cls: 'knight', isBoss: false,
      base: { hp: 660, atk: 108, mag: 88, def: 82, mdef: 84, spd: 96, crit: 0.05, shield: 4 },
      skills: [esk('水はね体当り', 'phys', 'single', 0.92, 1, 0, 'water', []), esk('ぷるぷる包み', 'mag', 'single', 1.18, 1, 3, 'water', [{ id: 'frost', ch: 0.35, dur: 2 }])],
      lore: '清らかな湧き水が魔力を帯びて生まれた水滴状の魔物。陽の光を透かして宝石のようにきらめく姿は、旅の子どもたちに密かな人気がある。'
    },
    {
      id: 'e_shell_pirate', name: '海賊ヤドガメ', kana: 'かいぞくやどがめ', el: 'water', race: 'beast', cls: 'knight', isBoss: false,
      base: { hp: 780, atk: 124, mag: 68, def: 104, mdef: 78, spd: 94, crit: 0.08, shield: 5 },
      skills: [esk('曲刀斬り', 'phys', 'single', 0.98, 1, 0, 'slash', []), esk('甲羅ガード', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'taunt', ch: 1, dur: 2 }])],
      lore: '浜辺に流れ着いた三角帽を誇らしげに被る海亀の戦士。背中の頑丈な螺旋甲羅は並の刃を弾き返し、錆びたカトラスで縄張りを守る。'
    },
    {
      id: 'e_ice_sprite', name: '氷晶スプライト', kana: 'ひょうしょうすぷらいと', el: 'water', race: 'fairy', cls: 'wizard', isBoss: false,
      base: { hp: 540, atk: 64, mag: 142, def: 62, mdef: 98, spd: 112, crit: 0.10, shield: 4 },
      skills: [esk('氷粒', 'mag', 'single', 0.98, 1, 0, 'water', [{ id: 'frost', ch: 0.30, dur: 2 }]), esk('冷気霧', 'mag', 'range', 1.22, 1, 3, 'water', [{ id: 'frost', ch: 0.50, dur: 2 }])],
      lore: '硝子の氷原を舞う小さな氷の妖精。羽ばたくたびに細かなダイヤモンドダストが煌めき、触れた草木を瞬く間に白く凍らせる。'
    },
    {
      id: 'e_snow_knight', name: '雪だるま騎士', kana: 'ゆきだるまきし', el: 'water', race: 'fairy', cls: 'warrior', isBoss: false,
      base: { hp: 720, atk: 130, mag: 82, def: 88, mdef: 84, spd: 99, crit: 0.09, shield: 5 },
      skills: [esk('つらら突き', 'phys', 'single', 1.00, 1, 0, 'pierce', []), esk('雪玉ラッシュ', 'phys', 'range', 1.24, 2, 3, 'water', [{ id: 'bind', ch: 0.35, dur: 1 }])],
      lore: '聖夜の雪に妖精のいたずらが宿って動き出した陽気な騎士。青いマフラーとシルクハットがお気に入りで、暖炉だけは全力で避ける。'
    },

    // Wind (4)
    {
      id: 'e_gale_hawk', name: '疾風ホーク', kana: 'しっぷうほーく', el: 'wind', race: 'beast', cls: 'assassin', isBoss: false,
      base: { hp: 560, atk: 136, mag: 68, def: 64, mdef: 68, spd: 120, crit: 0.15, shield: 4 },
      skills: [esk('急降下爪', 'phys', 'single', 1.00, 1, 0, 'wind', []), esk('烈風翼', 'phys', 'range', 1.22, 2, 3, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }])],
      lore: '翠色の翼で上昇気流を乗りこなす大鷹。高い空から獲物の隙を見定め、風を切る音とともに鋭い鉤爪を振り下ろす。'
    },
    {
      id: 'e_fox_bamboo', name: '竹林狐の射手', kana: 'ちくりんぎつねのしゃしゅ', el: 'wind', race: 'beast', cls: 'archer', isBoss: false,
      base: { hp: 600, atk: 134, mag: 78, def: 70, mdef: 76, spd: 114, crit: 0.14, shield: 4 },
      skills: [esk('竹矢射ち', 'phys', 'single', 1.00, 1, 0, 'pierce', []), esk('二連風矢', 'phys', 'single', 1.32, 2, 3, 'wind', [{ id: 'weaken', ch: 0.35, dur: 2 }])],
      lore: '三度笠を目深に被って竹林を守る狐の弓使い。ふわふわの二尾で巧みに平衡を保ち、笹の葉の隙間から狙い澄ました矢を放つ。'
    },
    {
      id: 'e_wind_doll', name: '風車オートマタ', kana: 'かざぐるまおーとまた', el: 'wind', race: 'machine', cls: 'mechanic', isBoss: false,
      base: { hp: 640, atk: 118, mag: 114, def: 86, mdef: 84, spd: 113, crit: 0.10, shield: 5 },
      skills: [esk('風刃扇', 'mag', 'single', 0.98, 1, 0, 'wind', []), esk('突風ローター', 'mag', 'range', 1.20, 1, 3, 'wind', [{ id: 'bind', ch: 0.40, dur: 1 }])],
      lore: '頭上のプロペラでふわりと宙に浮かぶ風力式警備機兵。本来は飛行船港の風向観測機だったが、防衛機能のまま各地へ飛び出してしまった。'
    },
    {
      id: 'e_petal_spirit', name: '桜舞いの精', kana: 'さくらまいのせい', el: 'wind', race: 'fairy', cls: 'priest', isBoss: false,
      base: { hp: 580, atk: 68, mag: 126, def: 66, mdef: 96, spd: 111, crit: 0.08, shield: 4 },
      skills: [esk('花扇風', 'mag', 'single', 0.94, 1, 0, 'wind', []), esk('薄桃の癒し', 'heal', 'allySingle', 1.05, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])],
      lore: '桜の花冠を戴く柔らかな精霊。傷ついた仲間を見つけると花扇をひらひらと煽ぎ、淡い花びらと共に体力を癒やす。'
    },

    // Light (4)
    {
      id: 'e_holy_golem', name: '白石像の衛兵', kana: 'しろいしぞうのえいへい', el: 'light', race: 'god', cls: 'knight', isBoss: false,
      base: { hp: 820, atk: 126, mag: 82, def: 112, mdef: 94, spd: 92, crit: 0.06, shield: 6 },
      skills: [esk('石盾叩き', 'phys', 'single', 0.98, 1, 0, 'light', []), esk('聖域の構え', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'taunt', ch: 1, dur: 2 }])],
      lore: '神殿の回廊に並ぶ大理石像に守護の祈りが宿った存在。侵入者が踏み込んだ瞬間だけ翼を震わせ、無言で大盾を構える。'
    },
    {
      id: 'e_prism_drone', name: 'プリズム哨戒機', kana: 'ぷりずむしょうかいき', el: 'light', race: 'machine', cls: 'wizard', isBoss: false,
      base: { hp: 570, atk: 68, mag: 146, def: 78, mdef: 98, spd: 115, crit: 0.12, shield: 4 },
      skills: [esk('光条射出', 'mag', 'single', 1.00, 1, 0, 'light', []), esk('閃光照射', 'mag', 'range', 1.24, 1, 3, 'light', [{ id: 'blind', ch: 0.45, dur: 2 }])],
      lore: '星鉄の空中回廊を巡回する八面体結晶の自律機。周囲に浮く二つの衛星結晶で太陽光を反射し、侵入者の目を眩ませる。'
    },
    {
      id: 'e_bell_cherub', name: '聖鈴の童天使', kana: 'せいれいのどうてんし', el: 'light', race: 'god', cls: 'priest', isBoss: false,
      base: { hp: 590, atk: 70, mag: 128, def: 72, mdef: 102, spd: 110, crit: 0.08, shield: 4 },
      skills: [esk('鐘音弾', 'mag', 'single', 0.94, 1, 0, 'light', []), esk('賛美の鐘', 'heal', 'allyAll', 0.68, 1, 4, 'heal', [{ id: 'atkUp', ch: 1, dur: 2 }])],
      lore: '小さな金のハンドベルを振り鳴らす聖歌隊の童天使。その鐘の音は仲間たちを奮い立たせ、わずかな傷ならすぐに塞いでしまう。'
    },
    {
      id: 'e_sun_wyvern', name: '陽炎ワイバーン', kana: 'かげろうわいばーん', el: 'light', race: 'dragon', cls: 'archer', isBoss: false,
      base: { hp: 700, atk: 136, mag: 118, def: 82, mdef: 86, spd: 112, crit: 0.13, shield: 5 },
      skills: [esk('金翼撃', 'phys', 'single', 1.00, 1, 0, 'light', []), esk('陽炎ブレス', 'mag', 'range', 1.26, 1, 3, 'light', [{ id: 'mbreak', ch: 0.40, dur: 2 }])],
      lore: '砂漠の上空を黄金の翼で滑空する光の翼竜。強い日差しを浴びると鱗がまばゆく反射し、地上からは陽炎のように揺らいで見える。'
    },

    // Dark (4)
    {
      id: 'e_shadow_mage', name: '月影仮面の星術士', kana: 'つきかげかめんのせいじゅつし', el: 'dark', race: 'monster', cls: 'wizard', isBoss: false,
      base: { hp: 550, atk: 64, mag: 146, def: 62, mdef: 102, spd: 108, crit: 0.12, shield: 4 },
      skills: [esk('闇の矢', 'mag', 'single', 1.00, 1, 0, 'dark', [{ id: 'poison', ch: 0.30, dur: 2 }]), esk('星盤詠唱', 'mag', 'range', 1.26, 1, 3, 'dark', [{ id: 'mbreak', ch: 0.45, dur: 2 }])],
      lore: '銀の三日月冠を戴き、白磁の半月仮面を纏って夜空を漂う星術士。紫の霧を裾から引きながら、宙に浮く星盤を回して静かに闇の術を紡ぐ。'
    },
    {
      id: 'e_bone_guard', name: '古戦の骸騎士', kana: 'こせんのむくろきし', el: 'dark', race: 'monster', cls: 'warrior', isBoss: false,
      base: { hp: 690, atk: 134, mag: 62, def: 90, mdef: 68, spd: 100, crit: 0.10, shield: 5 },
      skills: [esk('錆剣斬り', 'phys', 'single', 1.00, 1, 0, 'slash', [{ id: 'bleed', ch: 0.30, dur: 2 }]), esk('亡念の一太刀', 'phys', 'single', 1.38, 1, 3, 'dark', [{ id: 'dbreak', ch: 0.45, dur: 2 }])],
      lore: 'かつて仕えた砦を守り続ける骸骨の古兵。鎧もマントも朽ち果ててなお、剣を構える作法だけは生前のまま崩れていない。'
    },
    {
      id: 'e_phantom_doll', name: 'ゼンマイ怪盗人形', kana: 'ぜんまいかいとうにんぎょう', el: 'dark', race: 'machine', cls: 'assassin', isBoss: false,
      base: { hp: 590, atk: 138, mag: 84, def: 70, mdef: 76, spd: 118, crit: 0.16, shield: 4 },
      skills: [esk('細剣突き', 'phys', 'single', 1.00, 2, 0, 'pierce', []), esk('仮面トリック', 'phys', 'single', 1.30, 1, 3, 'dark', [{ id: 'silence', ch: 0.40, dur: 1 }])],
      lore: '時計塔の怪盗王が囮として仕立てた精巧な絡繰人形。背中の金ゼンマイがカチカチと回る間、見事な剣舞と一礼を披露してくれる。'
    },
    {
      id: 'e_dusk_drake', name: '黄昏の冥蛇竜', kana: 'たそがれのめいじゃりゅう', el: 'dark', race: 'dragon', cls: 'wizard', isBoss: false,
      base: { hp: 720, atk: 102, mag: 142, def: 80, mdef: 96, spd: 109, crit: 0.12, shield: 5 },
      skills: [esk('冥鱗撃', 'mag', 'single', 1.00, 1, 0, 'dark', []), esk('黄昏ブレス', 'mag', 'range', 1.26, 1, 3, 'dark', [{ id: 'poison', ch: 0.50, dur: 2 }])],
      lore: '翼を持たず、夕闇の空をうねりながら泳ぐ細身の蛇竜。顎の下に抱いた紫の宝珠が脈打つたび、あたりに妖しい霧が立ち込める。'
    },

    // Neutral (4)
    {
      id: 'e_bandit_axe', name: '街道の斧賊', kana: 'かいどうのおのぞく', el: 'neutral', race: 'human', cls: 'warrior', isBoss: false,
      base: { hp: 670, atk: 132, mag: 58, def: 78, mdef: 62, spd: 101, crit: 0.10, shield: 4 },
      skills: [esk('大斧振り', 'phys', 'single', 1.02, 1, 0, 'impact', []), esk('気合割り', 'phys', 'single', 1.36, 1, 3, 'impact', [{ id: 'dbreak', ch: 0.40, dur: 2 }])],
      lore: '街道の関所外れにたむろする荒くれ者。大きな戦斧を肩に担いで威張っているが、本格的な騎士団の姿を見ると一目散に逃げていく。'
    },
    {
      id: 'e_steam_guard', name: '重装蒸気衛兵', kana: 'じゅうそうじょうきえいへい', el: 'neutral', race: 'machine', cls: 'knight', isBoss: false,
      base: { hp: 810, atk: 122, mag: 68, def: 114, mdef: 74, spd: 92, crit: 0.06, shield: 6 },
      skills: [esk('鉄盾押し', 'phys', 'single', 0.96, 1, 0, 'neutral', []), esk('蒸気圧壁', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'taunt', ch: 1, dur: 2 }])],
      lore: '蒸気機工港の倉庫を守る円筒ボイラー型の重装機兵。背中の煙突から白い蒸気を吐き出しながら、鋲打ちの大盾でじりじり距離を詰める。'
    },
    {
      id: 'e_school_punk', name: '異界学園の番長生徒', kana: 'いかいがくえんのばんちょうせいと', el: 'neutral', race: 'human', cls: 'warrior', isBoss: false,
      base: { hp: 680, atk: 134, mag: 64, def: 76, mdef: 66, spd: 105, crit: 0.12, shield: 4 },
      skills: [esk('木刀スイング', 'phys', 'single', 1.00, 1, 0, 'impact', []), esk('気合の一喝', 'phys', 'single', 1.32, 1, 3, 'neutral', [{ id: 'atkUp', ch: 1, dur: 2, target: 'self' }])],
      lore: '異界学園の裏庭に集まる硬派な生徒。見事なリーゼントと長ランにこだわりがあり、実は後輩思いで学食のコロッケパンが大好物。'
    },
    {
      id: 'e_dojo_monk', name: '蒼天道場の門下生', kana: 'そうてんどうじょうのもんかせい', el: 'neutral', race: 'human', cls: 'assassin', isBoss: false,
      base: { hp: 660, atk: 138, mag: 64, def: 80, mdef: 72, spd: 112, crit: 0.13, shield: 4 },
      skills: [esk('正拳', 'phys', 'single', 1.00, 1, 0, 'impact', []), esk('二段掌底', 'phys', 'single', 1.34, 2, 3, 'impact', [{ id: 'vuln', ch: 0.35, dur: 2 }])],
      lore: '蒼天武闘大会での優勝を夢見て日夜鍛錬に励む道場生。低い馬歩の構えから繰り出す正拳は素直で力強く、礼節を重んじる。'
    },

    // All-Element Slime Variants (5 new + existing e_slime_aqua = 6 elements!)
    {
      id: 'e_slime_fire', name: '熾火スライム', kana: 'おきびすらいむ', el: 'fire', race: 'monster', cls: 'wizard', isBoss: false,
      base: { hp: 620, atk: 102, mag: 128, def: 74, mdef: 88, spd: 96, crit: 0.08, shield: 4 },
      skills: [esk('熱滴跳ね', 'mag', 'single', 0.96, 1, 0, 'fire', [{ id: 'burn', ch: 0.30, dur: 2 }]), esk('熾火膨張', 'mag', 'range', 1.24, 1, 3, 'fire', [{ id: 'burn', ch: 0.45, dur: 2 }])],
      lore: '体内に小さな熾火の核を浮かべる紅色の粘体魔物。跳ねるたびに微かな熱気が立ち上り、触れられた甲冑をじんわり焦がす。'
    },
    {
      id: 'e_slime_wind', name: '翠風スライム', kana: 'すいふうすらいむ', el: 'wind', race: 'monster', cls: 'assassin', isBoss: false,
      base: { hp: 590, atk: 112, mag: 118, def: 72, mdef: 86, spd: 112, crit: 0.11, shield: 4 },
      skills: [esk('疾風体当たり', 'phys', 'single', 0.96, 1, 0, 'wind', []), esk('つむじ弾け', 'mag', 'range', 1.20, 2, 3, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }])],
      lore: '透き通る翠の体の中で小さな旋風が渦巻く軽快な粘体。風に乗って弾むように距離を詰め、素早い跳躍で翻弄する。'
    },
    {
      id: 'e_slime_light', name: '陽晶スライム', kana: 'ようしょうすらいむ', el: 'light', race: 'monster', cls: 'priest', isBoss: false,
      base: { hp: 660, atk: 90, mag: 124, def: 86, mdef: 102, spd: 98, crit: 0.07, shield: 5 },
      skills: [esk('光粒弾', 'mag', 'single', 0.94, 1, 0, 'light', [{ id: 'blind', ch: 0.25, dur: 2 }]), esk('陽だまり再生', 'heal', 'ally_low', 1.05, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])],
      lore: '菱形の光結晶を宿した琥珀色の粘体魔物。日差しを溜め込んで淡く輝き、傷ついた仲間の粘体をそっと癒やす。'
    },
    {
      id: 'e_slime_dark', name: '冥影スライム', kana: 'めいえいすらいむ', el: 'dark', race: 'monster', cls: 'wizard', isBoss: false,
      base: { hp: 630, atk: 96, mag: 132, def: 78, mdef: 94, spd: 100, crit: 0.10, shield: 4 },
      skills: [esk('毒影滴', 'mag', 'single', 0.96, 1, 0, 'dark', [{ id: 'poison', ch: 0.35, dur: 2 }]), esk('月蝕しぶき', 'mag', 'range', 1.24, 1, 3, 'dark', [{ id: 'mbreak', ch: 0.35, dur: 2 }])],
      lore: '三日月状の淡紫の核を抱えた夜色の粘体。光を避けて古遺跡の陰に潜み、じわじわと魔力を蝕む霧をまとって跳ねる。'
    },
    {
      id: 'e_slime_neutral', name: '白銀スライム', kana: 'はくぎんすらいむ', el: 'neutral', race: 'monster', cls: 'knight', isBoss: false,
      base: { hp: 720, atk: 108, mag: 108, def: 112, mdef: 108, spd: 104, crit: 0.08, shield: 6 },
      skills: [esk('銀滴打ち', 'phys', 'single', 0.96, 1, 0, 'neutral', []), esk('鏡面硬化', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'mdefUp', ch: 1, dur: 2 }])],
      lore: '水銀のような真珠光沢を放つ無属性の粘体。外敵の気配を感じると表面を瞬時に硬質化させ、刃や矢をしなやかに受け流す。'
    },

    // Slightly Bigger Elemental Slimes (6 elements, 64x64!)
    {
      id: 'e_bigslime_fire', name: '大熾火スライム', kana: 'おおおきびすらいむ', el: 'fire', race: 'monster', cls: 'warrior', isBoss: false, isBig: true,
      base: { hp: 960, atk: 136, mag: 148, def: 96, mdef: 104, spd: 94, crit: 0.10, shield: 6 },
      skills: [esk('溶岩のしかかり', 'phys', 'single', 1.08, 1, 0, 'fire', [{ id: 'burn', ch: 0.45, dur: 2 }]), esk('大熱波飛沫', 'mag', 'all', 1.22, 2, 3, 'fire', [{ id: 'burn', ch: 0.60, dur: 2 }])],
      lore: '長い年月を経て熾火の核を肥大化させた大型粘体。両脇の揺れる触腕から灼熱の飛沫を撒き散らし、周囲の地面をじりじり温める。'
    },
    {
      id: 'e_bigslime_water', name: '大雫スライム', kana: 'おおしずくすらいむ', el: 'water', race: 'monster', cls: 'knight', isBoss: false, isBig: true,
      base: { hp: 1040, atk: 122, mag: 136, def: 116, mdef: 114, spd: 89, crit: 0.07, shield: 7 },
      skills: [esk('大波プレス', 'phys', 'single', 1.04, 1, 0, 'water', [{ id: 'frost', ch: 0.40, dur: 2 }]), esk('厚水膜の障壁', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'shield', ch: 1, dur: 2, val: 0.18 }])],
      lore: '幾つもの清流の雫を取り込んで育った大柄な蒼粘体。分厚い水の層が衝撃をことごとく吸収し、鋭い眼差しで侵入者を威嚇する。'
    },
    {
      id: 'e_bigslime_wind', name: '大翠風スライム', kana: 'おおすいふうすらいむ', el: 'wind', race: 'monster', cls: 'assassin', isBoss: false, isBig: true,
      base: { hp: 910, atk: 140, mag: 138, def: 92, mdef: 102, spd: 114, crit: 0.13, shield: 6 },
      skills: [esk('烈風バウンド', 'phys', 'single', 1.06, 2, 0, 'wind', [{ id: 'bleed', ch: 0.35, dur: 2 }]), esk('緑渦の大跳躍', 'mag', 'range', 1.32, 2, 3, 'wind', [{ id: 'spdUp', ch: 1, dur: 2, target: 'self' }])],
      lore: '大柄な見た目からは想像できないほど機敏な翠色の大型粘体。体内の竜巻核を圧縮して一気に跳びかかり、鋭い風圧を放つ。'
    },
    {
      id: 'e_bigslime_light', name: '大陽晶スライム', kana: 'おおようしょうすらいむ', el: 'light', race: 'monster', cls: 'priest', isBoss: false, isBig: true,
      base: { hp: 990, atk: 116, mag: 146, def: 106, mdef: 122, spd: 96, crit: 0.09, shield: 7 },
      skills: [esk('閃光プリズム', 'mag', 'range', 1.12, 1, 0, 'light', [{ id: 'blind', ch: 0.35, dur: 2 }]), esk('黄金雫の恵み', 'heal', 'allies', 0.92, 1, 3, 'heal', [{ id: 'regen', ch: 1, dur: 2 }])],
      lore: '大粒の陽晶を体内に抱いた黄金色の大型粘体。光を乱反射させる体表は眩しく、群れの要として仲間の粘体を支え続ける。'
    },
    {
      id: 'e_bigslime_dark', name: '大冥影スライム', kana: 'おおめいえいすらいむ', el: 'dark', race: 'monster', cls: 'wizard', isBoss: false, isBig: true,
      base: { hp: 950, atk: 122, mag: 152, def: 98, mdef: 112, spd: 99, crit: 0.12, shield: 6 },
      skills: [esk('暗影触腕打ち', 'mag', 'single', 1.08, 1, 0, 'dark', [{ id: 'poison', ch: 0.45, dur: 2 }]), esk('深紫の蝕波', 'mag', 'range', 1.34, 1, 3, 'dark', [{ id: 'mbreak', ch: 0.50, dur: 2 }, { id: 'weaken', ch: 0.35, dur: 2 }])],
      lore: '三日月の核が濃紫に脈打つ大型の闇粘体。静かに波打つ触腕から重たい呪気の雫を飛ばし、対峙する者の気力を削ぎ落とす。'
    },
    {
      id: 'e_bigslime_neutral', name: '大白銀スライム', kana: 'おおはくぎんすらいむ', el: 'neutral', race: 'monster', cls: 'knight', isBoss: false, isBig: true,
      base: { hp: 1080, atk: 132, mag: 132, def: 130, mdef: 126, spd: 102, crit: 0.10, shield: 8 },
      skills: [esk('白銀重圧撃', 'phys', 'single', 1.08, 1, 0, 'neutral', [{ id: 'dbreak', ch: 0.35, dur: 2 }]), esk('銀膜反射陣', 'buff', 'self', 0, 1, 3, 'buff', [{ id: 'defUp', ch: 1, dur: 2 }, { id: 'mdefUp', ch: 1, dur: 2 }, { id: 'counter', ch: 1, dur: 2 }])],
      lore: '緻密な白銀の体液を湛えた大型粘体。艶やかな半球の表面は周囲の景色をくっきり映し出し、強い一撃にもどっしり揺るがない。'
    }
  ];

  var MAP = Object.create(null);
  for (var i = 0; i < LIST.length; i++) MAP[LIST[i].id] = LIST[i];

  IKAI.DATA_ENEMIES = Object.freeze({ LIST: LIST, MAP: MAP });
})(window);
