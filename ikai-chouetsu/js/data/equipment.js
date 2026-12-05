/* 異界超越 — 14 Equipment Series (6 Normal + 8 Event) x 4 Slots = 56 Equipment Templates
 * Slots: weapon(武器) / armor(防具) / acc1(装飾Ⅰ) / acc2(装飾Ⅱ)
 * Drops are ALWAYS ☆ (stars=1). Quality is drop-only (並/良/優/匠/極).
 * Merge: 2 identical (id + quality + stars) -> stars+1 (max ☆☆☆☆☆☆☆).
 * Lore strings are displayed ONLY inside the Codex (図鑑)! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  var SETS = [
    // Normal 6 sets (dropOrder 1..6)
    {
      id: 'set_frontier', name: '辺境騎士', isEvent: false, order: 1, source: '通常1：蒼緑の辺境街道',
      s2: { desc: '最大HP+10% / 物防+8%', stat: { hpPct: 0.10, defPct: 0.08 } },
      s4: { desc: '開戦時に障壁(HP12%) / 被ダメ-8%', stat: { takenReduce: 0.08, startShieldPct: 0.12 } },
      items: [
        { slot: 'weapon', name: '辺境の鉄剣',     kana: 'へんきょうのてっけん',   ico: 0, base: { atk: 42, hp: 60 }, lore: '辺境街道の衛兵に支給される頑丈な直剣。手入れがしやすく旅の初歩を支える。' },
        { slot: 'armor',  name: '辺境の鎖鎧',     kana: 'へんきょうのくさりよろい', ico: 0, base: { hp: 210, def: 32, mdef: 16 }, lore: '細かい鉄輪を丁寧に編み上げた軽鎧。長旅でも肩が凝りにくい。' },
        { slot: 'acc1',   name: '古砦の真鍮輪',   kana: 'ことりのしんちゅうわ',   ico: 0, base: { hp: 120, def: 18, spd: 3 }, lore: '古砦の守備隊が武運を祈って指に嵌めた真鍮製の指輪。' },
        { slot: 'acc2',   name: '街道の旅紋章',   kana: 'かいどうのたびもんしょう', ico: 0, base: { hp: 140, def: 14, mdef: 14 }, lore: '蒼緑の街道を行き交う旅人たちが互いの無事を確かめるための証。' }
      ]
    },
    {
      id: 'set_crimson', name: '朱鳥武者', isEvent: false, order: 2, source: '通常2：朱鳥の城下町',
      s2: { desc: '物攻+12%', stat: { atkPct: 0.12 } },
      s4: { desc: '会心率+10% / 炎与ダメ+14%', stat: { crit: 0.10, elDmg: { fire: 0.14 } } },
      items: [
        { slot: 'weapon', name: '朱鳥の大太刀',   kana: 'すざくのおおだち',       ico: 1, base: { atk: 54, crit: 0.03 }, lore: '城下町の老鍛冶が玉鋼を幾度も折り返して鍛えた朱鞘の大太刀。' },
        { slot: 'armor',  name: '朱漆の胴丸',     kana: 'しゅうるしのどうまる',   ico: 1, base: { hp: 195, def: 34, atk: 12 }, lore: '朱色の漆で仕上げた東洋の大鎧。太刀振るう腕を妨げない造り。' },
        { slot: 'acc1',   name: '鬼火の勾玉環',   kana: 'おにびのまがたまわ',     ico: 1, base: { atk: 24, crit: 0.02 }, lore: '淡い紅玉をはめ込んだ細工環。握りしめると闘志が静かに燃える。' },
        { slot: 'acc2',   name: '火除けの錦袋',   kana: 'ひよけのにしきぶくろ',   ico: 6, base: { atk: 20, hp: 120, mdef: 12 }, lore: '朱鳥社の祈祷を込めた赤い錦のお守り袋。' }
      ]
    },
    {
      id: 'set_steam', name: '機工蒸気', isEvent: false, order: 3, source: '通常3：蒸気機工港',
      s2: { desc: 'BREAK削り+1 / 速度+5', stat: { brk: 1, spd: 5 } },
      s4: { desc: 'BREAK中の敵へ与ダメ+22% / 物攻+10%', stat: { vsBreakBonus: 0.22, atkPct: 0.10 } },
      items: [
        { slot: 'weapon', name: '蒸気圧スパナ斧', kana: 'じょうきあつすぱなおの', ico: 2, base: { atk: 52, spd: 4, brk: 1 }, lore: '機工港の技師たちが護身と整備を兼ねてこしらえた加圧式の戦斧。' },
        { slot: 'armor',  name: '赤銅の鋲革衣',   kana: 'しゃくどうのびょうかわぎ', ico: 2, base: { hp: 225, def: 38, spd: 2 }, lore: '熱い蒸気や火花を弾く厚手の革ジャンに赤銅の肩当てを留めた防具。' },
        { slot: 'acc1',   name: '真鍮の圧力計環', kana: 'しんちゅうのあつりょくけいわ', ico: 2, base: { atk: 22, def: 18, spd: 3 }, lore: '小さな指針が持ち主の鼓動に合わせて揺れる精巧な機工指輪。' },
        { slot: 'acc2',   name: '二気筒の歯車',   kana: 'にきとうのはぐるま',     ico: 2, base: { hp: 110, atk: 24, spd: 4 }, lore: '噛み合わせに一切の遊びがない黄金比の真鍮歯車。' }
      ]
    },
    {
      id: 'set_glacier', name: '硝子氷原', isEvent: false, order: 4, source: '通常4：硝子の氷原',
      s2: { desc: '魔攻+12%', stat: { magPct: 0.12 } },
      s4: { desc: '異常命中+18% / 水与ダメ+15%', stat: { statusHit: 0.18, elDmg: { water: 0.15 } } },
      items: [
        { slot: 'weapon', name: '氷晶の細杖',     kana: 'ひょうしょうのほそづえ', ico: 5, base: { mag: 58, mdef: 12 }, lore: '万年氷の結晶を銀線で封じた細身の魔杖。冷気を美しく収束させる。' },
        { slot: 'armor',  name: '白狼毛の外套',   kana: 'はくろうもうのがいとう', ico: 3, base: { hp: 205, def: 24, mdef: 42 }, lore: '吹雪を通さない柔らかな白毛で裏打ちされた氷原の旅外套。' },
        { slot: 'acc1',   name: '蒼氷の涙輪',     kana: 'そうひょうのなみだわ',   ico: 3, base: { mag: 28, mdef: 18 }, lore: '透き通る氷玉が絶対に溶けない不思議な指輪。' },
        { slot: 'acc2',   name: '潮氷の宝珠',     kana: 'しおごおりのほうじゅ',   ico: 1, base: { mag: 26, hp: 110, spd: 3 }, lore: '凍河の底から拾い上げられた淡く光る蒼珠。' }
      ]
    },
    {
      id: 'set_desert', name: '砂殿疾風', isEvent: false, order: 5, source: '通常5：黄昏の砂漠神殿',
      s2: { desc: '速度+10', stat: { spd: 10 } },
      s4: { desc: '会心威力+24% / 風与ダメ+15%', stat: { critDmg: 0.24, elDmg: { wind: 0.15 } } },
      items: [
        { slot: 'weapon', name: '熱砂の曲弓',     kana: 'ねっさのまがりゆみ',     ico: 3, base: { atk: 54, spd: 6, crit: 0.04 }, lore: 'しなやかな獣角を張り合わせた砂漠仕様の短弓。連射性に優れる。' },
        { slot: 'armor',  name: '双翼神の亜麻衣', kana: 'そうよくしんのあまぎ',   ico: 4, base: { hp: 210, def: 28, mdef: 36, spd: 5 }, lore: '金糸で翼の紋を織り込んだ通気性抜群の神殿装束。' },
        { slot: 'acc1',   name: '黄昏の太陽腕輪', kana: 'たそがれのたいよううでわ', ico: 4, base: { atk: 18, mag: 18, spd: 6 }, lore: '沈む夕日の輝きを閉じ込めた砂金細工の腕輪。' },
        { slot: 'acc2',   name: '隼神の黄金羽',   kana: 'はやぶさがみのおうごんばね', ico: 3, base: { spd: 7, crit: 0.04, hp: 90 }, lore: '驚くほど軽い黄金の羽根飾り。歩みに風を纏わせる。' }
      ]
    },
    {
      id: 'set_astral', name: '星鉄天環', isEvent: false, order: 6, source: '通常6：星鉄の空中回廊',
      s2: { desc: '物攻+10% / 魔攻+10%', stat: { atkPct: 0.10, magPct: 0.10 } },
      s4: { desc: '防御貫通+16% / 全与ダメ+10%', stat: { pen: 0.16, dmgPct: 0.10 } },
      items: [
        { slot: 'weapon', name: '星鉄の聖槍剣',   kana: 'せいてつのせいそうけん', ico: 4, base: { atk: 56, mag: 56, crit: 0.04 }, lore: '隕鉄から鍛えられた白銀の刃。剣としても魔導具としても一流の輝きを放つ。' },
        { slot: 'armor',  name: '星環の白銀甲',   kana: 'せいかんのはくぎんこう', ico: 5, base: { hp: 255, def: 42, mdef: 42 }, lore: '空中回廊の守護者と同じ意匠を持つ軽量・高硬度の白銀鎧。' },
        { slot: 'acc1',   name: '天球の刻印環',   kana: 'てんきゅうのこくいんわ', ico: 5, base: { atk: 24, mag: 24, hp: 120 }, lore: '極小の星座図が刻まれた精巧な二重リング。' },
        { slot: 'acc2',   name: '黎明の星環飾',   kana: 'れいめいのせいかんかざり', ico: 5, base: { atk: 22, mag: 22, crit: 0.04, spd: 4 }, lore: '微かな星明かりを絶やさぬ聖遺物のミニチュア星環。' }
      ]
    },

    // Event 8 sets (dropOrder 101..108)
    {
      id: 'set_sakura', name: '春宴桜花', isEvent: true, order: 101, source: 'イベント：春宴',
      s2: { desc: '速度+8 / 回復量+10%', stat: { spd: 8, healPct: 0.10 } },
      s4: { desc: '開戦行動値-15% / 異常耐性+18%', stat: { startAvCut: 0.15, statusRes: 0.18 } },
      items: [
        { slot: 'weapon', name: '桜枝の祝弓',     kana: 'さくらえだのいわいゆみ', ico: 3, base: { atk: 48, mag: 34, spd: 6 }, lore: '散らぬ桜花を咲かせたまましなる祝祭の弓。' },
        { slot: 'armor',  name: '薄桃の羽衣',     kana: 'うすもものはごろも',     ico: 4, base: { hp: 215, def: 26, mdef: 40, spd: 4 }, lore: '春風のように軽く肌触りのよい薄桃色の絹衣。' },
        { slot: 'acc1',   name: '花結びの簪環',   kana: 'はなむすびのかんざしわ', ico: 6, base: { hp: 130, mag: 22, spd: 4 }, lore: '小さな桜玉を房飾りにした華やかな指輪。' },
        { slot: 'acc2',   name: '千年桜の花冠',   kana: 'せんねんざくらのはなかんむり', ico: 4, base: { hp: 140, mdef: 24, spd: 4 }, lore: '宴の夜に妖精たちが編んだ香しい花冠。' }
      ]
    },
    {
      id: 'set_summer', name: '盛夏珊瑚', isEvent: true, order: 102, source: 'イベント：盛夏海岸',
      s2: { desc: '最大HP+12% / 水与ダメ+10%', stat: { hpPct: 0.12, elDmg: { water: 0.10 } } },
      s4: { desc: '物防+18% / 毎行動HP3%回復', stat: { defPct: 0.18, selfRegenPct: 0.03 } },
      items: [
        { slot: 'weapon', name: '珊瑚錨の海剣',   kana: 'さんごいかりのかいけん', ico: 2, base: { atk: 54, hp: 110, brk: 1 }, lore: '赤い珊瑚が絡みついた波乗り戦士御用達の重剣。' },
        { slot: 'armor',  name: '巨甲亀の潮鎧',   kana: 'きょこうきのしおよろい', ico: 5, base: { hp: 265, def: 44, mdef: 28 }, lore: '潮風にも決して錆びない蒼玉貝と甲羅の鎧。' },
        { slot: 'acc1',   name: '真珠貝の腕輪',   kana: 'しんじゅがいのうでわ',   ico: 3, base: { hp: 160, def: 22 }, lore: '朝日を映す大粒の真珠を連ねた海辺の装飾。' },
        { slot: 'acc2',   name: '蒼海の潮宝珠',   kana: 'そうかいのしおほうじゅ', ico: 1, base: { hp: 150, atk: 18, mdef: 20 }, lore: '耳を当てると穏やかな波音が聞こえる青珠。' }
      ]
    },
    {
      id: 'set_autumn', name: '秋灯収穫', isEvent: true, order: 103, source: 'イベント：秋灯収穫祭',
      s2: { desc: '魔攻+10% / 異常命中+15%', stat: { magPct: 0.10, statusHit: 0.15 } },
      s4: { desc: '闇与ダメ+16% / 弱体敵へ与ダメ+12%', stat: { elDmg: { dark: 0.16 }, vsDebuffedBonus: 0.12 } },
      items: [
        { slot: 'weapon', name: '灯火の南瓜砲',   kana: 'ともしびのかぼちゃほう', ico: 6, base: { mag: 60, atk: 24, brk: 1 }, lore: '甘い焼き菓子の香りが微かに漂う陽気な魔導砲。' },
        { slot: 'armor',  name: '宵闇の祝祭外套', kana: 'よいやみのしゅくさいがいとう', ico: 6, base: { hp: 215, def: 28, mdef: 40 }, lore: '深い紫の羅紗に金の星と蔓を刺繍した収穫祭のマント。' },
        { slot: 'acc1',   name: '琥珀灯の指輪',   kana: 'こはくとうのゆびわ',     ico: 1, base: { mag: 28, crit: 0.03 }, lore: '暗い夜道でも手元をぽわっと照らす琥珀の指輪。' },
        { slot: 'acc2',   name: '収穫祭の古巻',   kana: 'しゅうかくさいのこかん', ico: 6, base: { mag: 26, hp: 115, spd: 3 }, lore: '秋宵のいたずら術が書き留められた賑やかな巻物。' }
      ]
    },
    {
      id: 'set_winter', name: '白銀聖夜', isEvent: true, order: 104, source: 'イベント：白銀聖夜',
      s2: { desc: '魔防+14% / 回復量+14%', stat: { mdefPct: 0.14, healPct: 0.14 } },
      s4: { desc: '光与ダメ+15% / 開戦障壁(HP15%)', stat: { elDmg: { light: 0.15 }, startShieldPct: 0.15 } },
      items: [
        { slot: 'weapon', name: '金鈴の聖夜杖',   kana: 'きんれいのせいやづえ',   ico: 5, base: { mag: 54, hp: 90, mdef: 16 }, lore: '振るたびに柔らかな和音が響く白銀聖夜の祭杖。' },
        { slot: 'armor',  name: '聖夜の赤外套',   kana: 'せいやのあかがいとう',   ico: 3, base: { hp: 235, def: 32, mdef: 46 }, lore: '純白のファーで縁取った温かく気品ある真紅の外套。' },
        { slot: 'acc1',   name: '白鹿の銀角輪',   kana: 'しろしかのぎんかくわ',   ico: 5, base: { mag: 24, mdef: 26, hp: 100 }, lore: '聖夜の白鹿神を象った精巧な銀の指輪。' },
        { slot: 'acc2',   name: '星降る聖環飾',   kana: 'ほしふるせいかんかざり', ico: 5, base: { hp: 140, mag: 22, mdef: 22 }, lore: 'ツリーの頂に飾られる星を小さく写した聖夜のお守り。' }
      ]
    },
    {
      id: 'set_school', name: '交界学園', isEvent: true, order: 105, source: 'イベント：星ヶ丘交界学園',
      s2: { desc: '物攻+10% / 最大HP+10%', stat: { atkPct: 0.10, hpPct: 0.10 } },
      s4: { desc: '会心率+12% / BREAK削り+1', stat: { crit: 0.12, brk: 1 } },
      items: [
        { slot: 'weapon', name: '特注・霊木木刀', kana: 'とくちゅうれいぼくぼくとう', ico: 7, base: { atk: 58, hp: 80, brk: 1 }, lore: '星ヶ丘交界学園の購買部で特注される、魔物相手にも折れない霊木刀。' },
        { slot: 'armor',  name: '星ヶ丘の特攻学ラン', kana: 'ほしがおかのとっこうがくらん', ico: 7, base: { hp: 240, def: 38, mdef: 28, atk: 12 }, lore: '裏地に校章の刺繍が入った誇り高き学園制服。意外と防御力が高い。' },
        { slot: 'acc1',   name: '風紀委員の腕章', kana: 'ふうきいいんのわんしょう', ico: 7, base: { atk: 24, def: 16, spd: 4 }, lore: '規律を正す者へ授けられる赤い腕章。気が引き締まる。' },
        { slot: 'acc2',   name: '星ヶ丘の金校章', kana: 'ほしがおかのきんこうしょう', ico: 7, base: { atk: 20, mag: 20, hp: 130, crit: 0.03 }, lore: '異界の垣根を越えて学ぶ生徒たちの絆を表す七芒星の校章。' }
      ]
    },
    {
      id: 'set_martial', name: '蒼天武闘', isEvent: true, order: 106, source: 'イベント：蒼天武闘大会',
      s2: { desc: '物攻+14% / 会心率+6%', stat: { atkPct: 0.14, crit: 0.06 } },
      s4: { desc: '防御貫通+20% / 会心威力+22%', stat: { pen: 0.20, critDmg: 0.22 } },
      items: [
        { slot: 'weapon', name: '白虎の鉄籠手',   kana: 'びゃっこのてつごて',     ico: 4, base: { atk: 62, crit: 0.05 }, lore: '拳の威力を一滴も逃さず伝える蒼天道場秘伝の鍛造籠手。' },
        { slot: 'armor',  name: '古竜師範の道着', kana: 'こりゅうしはんのどうぎ', ico: 1, base: { hp: 220, def: 36, atk: 18, spd: 3 }, lore: '厚手の晒し木綿で仕立てられた武闘家の正装。' },
        { slot: 'acc1',   name: '必勝の赤鉢巻',   kana: 'ひっしょうのあかはちまき', ico: 4, base: { atk: 28, crit: 0.04 }, lore: 'きつく締めればどんな強敵の前でも背筋が伸びる赤い布。' },
        { slot: 'acc2',   name: '武闘覇者の証',   kana: 'ぶとうはしゃのあかし',   ico: 0, base: { atk: 28, hp: 110, crit: 0.04 }, lore: '蒼天武闘大会で最後まで立ち続けた者に贈られる金印。' }
      ]
    },
    {
      id: 'set_onsen', name: '湯煙秘湯', isEvent: true, order: 107, source: 'イベント：湯煙温泉郷',
      s2: { desc: '最大HP+14% / 回復量+12%', stat: { hpPct: 0.14, healPct: 0.12 } },
      s4: { desc: '異常耐性+25% / 毎行動HP4%回復', stat: { statusRes: 0.25, selfRegenPct: 0.04 } },
      items: [
        { slot: 'weapon', name: '檜の霊泉桶',     kana: 'ひのきのれいせんおけ',   ico: 6, base: { mag: 52, hp: 130, mdef: 16 }, lore: '芳しい檜の香りが戦場まで広がる特注の湯桶。' },
        { slot: 'armor',  name: '秘湯の湯上り浴衣', kana: 'ひとうのゆあがりゆかた', ico: 4, base: { hp: 250, def: 30, mdef: 46 }, lore: '湧泉の加護で染めた藍色の浴衣。着ているだけで疲れが抜ける。' },
        { slot: 'acc1',   name: '湯の花の帯留',   kana: 'ゆのはなのおびどめ',     ico: 6, base: { hp: 170, mdef: 24 }, lore: '真っ白な湯の花を閉じ込めた硝子細工の帯留め。' },
        { slot: 'acc2',   name: '大狸の竹手拭',   kana: 'おおだぬきのたけてぬぐい', ico: 6, base: { hp: 160, def: 18, mdef: 22 }, lore: 'ブンブク番頭の焼き印入り。濡らして絞れば不思議と傷に効く。' }
      ]
    },
    {
      id: 'set_phantom', name: '怪盗夜曲', isEvent: true, order: 108, source: 'イベント：白銀仮面の怪盗夜曲',
      s2: { desc: '速度+11 / 会心率+6%', stat: { spd: 11, crit: 0.06 } },
      s4: { desc: '異常命中+20% / 開戦行動値-18%', stat: { statusHit: 0.20, startAvCut: 0.18 } },
      items: [
        { slot: 'weapon', name: '銀針レイピア',   kana: 'ぎんばりれいぴあ',       ico: 0, base: { atk: 56, spd: 7, crit: 0.05 }, lore: '月光を反射して軌道が読めない細身の白銀剣。' },
        { slot: 'armor',  name: '夜曲の燕尾服',   kana: 'やきょくのえんびふく',   ico: 6, base: { hp: 205, def: 30, mdef: 34, spd: 6 }, lore: '真紅の裏地が翻るたびに敵の視線を奪う仕立ての良い燕尾服。' },
        { slot: 'acc1',   name: '零時の懐中時計', kana: 'れいじのかいちゅうどけい', ico: 2, base: { spd: 8, atk: 18, mag: 18 }, lore: '常に完璧な時を刻む怪盗団お揃いの金時計。' },
        { slot: 'acc2',   name: '白銀の羽根仮面', kana: 'はくぎんのはねかめん',   ico: 3, base: { crit: 0.05, spd: 6, atk: 16, mag: 16 }, lore: '素顔も気配も鮮やかに隠す白い磁器製のドミノ仮面。' }
      ]
    }
  ];

  var LIST = [];
  var MAP = Object.create(null);
  var SET_MAP = Object.create(null);

  for (var s = 0; s < SETS.length; s++) {
    var st = SETS[s];
    SET_MAP[st.id] = st;
    for (var k = 0; k < st.items.length; k++) {
      var it = st.items[k];
      var id = st.id.replace('set_', 'eq_') + '_' + it.slot;
      var def = {
        id: id,
        setId: st.id,
        setName: st.name,
        slot: it.slot,
        name: it.name,
        kana: it.kana,
        ico: it.ico,
        isEvent: st.isEvent,
        dropOrder: st.order,
        source: st.source,
        base: it.base,
        lore: it.lore
      };
      LIST.push(def);
      MAP[id] = def;
    }
  }

  IKAI.DATA_EQUIP = Object.freeze({
    SETS: SETS,
    SET_MAP: SET_MAP,
    LIST: LIST,
    MAP: MAP
  });
})(window);
