'use strict';
/* ===== 土地・敵・挑戦先・装備・心得・交換品 ===== */
(() => {
  const S = SLP;
  const FOES = {};
  /* F(id, 名前, 属性, 種族, クラス, 格 0雑魚/1強敵/2主, 技[], 特性) */
  const F = (id, name, el, race, cls, rank, sk, p) => { FOES[id] = { id, name, el, race, cls, rank, sk, p: p || '' }; return id; };
  const LANDS = [];
  /* L(名前, 背景, 主な属性, 地図での真ん中(ドット), 雑魚4, 強敵, 主) */
  const L = (key, name, el, x, y, foes) => LANDS.push({ i: LANDS.length, key, name, el, x, y, foes });

  L('mill', '風車高原', 'wind', 104, 522, [
    F('a1', 'カザミドリ', 'wind', 'mc', 'ar', 0, [['くるりと回る', 4, 'er d50x3 b5']]),
    F('a2', 'わたぼうず', 'wind', 'fa', 'pr', 0, [['綿をまく', 4, 'al h170']]),
    F('a3', '石ころ番', 'none', 'mo', 'kn', 0, [['立ちはだかる', 4, 'self +taunt 0 2; self +guard 25 2']]),
    F('a4', '草刈りイタチ', 'wind', 'be', 'as', 0, [['すね斬り', 3, 'e1 d140 crt15']]),
    F('a5', '粉ひき大臼', 'none', 'mc', 'wa', 1, [['ひきつぶす', 4, 'e1 d210 b20'], ['粉まみれ', 5, 'ea d90; ea +blind 25 2 60%']]),
    F('a6', '暴れ風車', 'wind', 'mc', 'wa', 2, [['羽根で薙ぐ', 3, 'ea d110'], ['大回転', 6, 'ea d85x2; self +spdUp 25 3'], ['突風', 5, 'ea g-25; ea +defDn 15 2']], 'hp50: self +atkUp 25 4')]);
  L('canal', '沈み水路', 'water', 254, 528, [
    F('b1', 'ふやけガエル', 'water', 'be', 'wa', 0, [['舌でひく', 4, 'e1 d130; e1 g-20']]),
    F('b2', '水門の錠', 'none', 'mc', 'kn', 0, [['錠をおろす', 4, 'aa +defUp 25 2']]),
    F('b3', 'アブクビ', 'water', 'mo', 'wi', 0, [['泡をとばす', 3, 'e1 d140; e1 +spdDn 20 2 80%']]),
    F('b4', '藻かぶり', 'wind', 'mo', 'pr', 0, [['ぬめる藻', 4, 'al h160; e1 +atkDn 15 2 80%']]),
    F('b5', '水道ワニ', 'water', 'be', 'wa', 1, [['噛んで回る', 4, 'e1 d95x3; e1 +bleed 40 3 80%'], ['沈む', 5, 'self +guard 35 2; self hp6']]),
    F('b6', '水門番ダバロ', 'water', 'dr', 'kn', 2, [['放流', 3, 'ea d115; ea +spdDn 15 2 70%'], ['水圧', 5, 'e1 d260 b20'], ['水かさを増す', 6, 'self sh8; self +atkUp 25 3']], 'hp50: ea d120; ea g-30')]);
  L('forge', '溶岩鍛冶場', 'fire', 404, 516, [
    F('c1', '火の粉ネズミ', 'fire', 'be', 'as', 0, [['尻に火', 3, 'e1 d125; e1 +burn 35 3 80%']]),
    F('c2', 'ふいご男', 'fire', 'mc', 'me', 0, [['風をおくる', 4, 'aa +atkUp 22 3']]),
    F('c3', '鉱石くらい', 'none', 'mo', 'kn', 0, [['かたくなる', 4, 'self +defUp 45 3']]),
    F('c4', 'ヒダルマ', 'fire', 'mo', 'wi', 0, [['もらい火', 4, 'ea d75; ea +burn 25 2 60%']]),
    F('c5', '片目の親方', 'fire', 'hu', 'wa', 1, [['真っ赤な槌', 3, 'e1 d200; e1 +burn 45 3'], ['どなる', 5, 'ea +atkDn 18 2 85%; self g30']]),
    F('c6', '溶鉱炉ドガマ', 'fire', 'mc', 'wa', 2, [['湯をこぼす', 3, 'ea d100; ea +burn 40 3 80%'], ['鋳込み', 5, 'e1 d280'], ['炉を閉じる', 6, 'self +guard 40 2; self +regen 2 3']], 'hp50: self +atkUp 35 5; ea +burn 50 3')]);
  L('sakura', '桜城下', 'wind', 408, 384, [
    F('d1', '提灯オバケ', 'fire', 'mo', 'wi', 0, [['ふっと消す', 4, 'e1 d130; e1 +blind 30 2 80%']]),
    F('d2', '足軽人形', 'none', 'mc', 'wa', 0, [['槍ぶすま', 4, 'e1 d70x2']]),
    F('d3', 'キツネ面', 'light', 'be', 'as', 0, [['化かし合い', 3, 'e1 d130; self +avdUp 25 2']]),
    F('d4', '三味線猫', 'wind', 'be', 'pr', 0, [['弾き語り', 4, 'aa +spdUp 20 3; al h120']]),
    F('d5', '夜桜の花守', 'wind', 'fa', 'ar', 1, [['花いかだ', 3, 'ea d95'], ['散りぎわ', 5, 'e1 d240 crt30']]),
    F('d6', '天守のカラクリ', 'none', 'mc', 'ar', 2, [['千本の矢', 3, 'er d55x6'], ['瓦落とし', 5, 'ea d140; ea +para 30 1 25%'], ['早鐘', 6, 'self g60; self +crtUp 30 3']], 'hp50: self +spdUp 40 6')]);
  L('candy', '飴の森', 'light', 256, 376, [
    F('e1x', 'グミの兵', 'light', 'mo', 'kn', 0, [['はねかえす', 4, 'self +reflect 25 2; self +taunt 0 2']]),
    F('e2x', '角砂糖', 'none', 'mo', 'kn', 0, [['とける', 4, 'al h200; self +defDn 20 2']]),
    F('e3x', 'ペロペロ', 'fire', 'fa', 'wi', 0, [['ぐるぐる', 3, 'e1 d130; e1 +spdDn 25 2 80%']]),
    F('e4x', 'ミツバチ郵便', 'wind', 'be', 'ar', 0, [['速達', 3, 'e1 d120; e1 +poison 35 3 85%']]),
    F('e5x', 'ウェハス門番', 'light', 'mc', 'kn', 1, [['重ねる', 4, 'self sh20; self +taunt 0 2'], ['さくっと', 4, 'e1 d190 crt20']]),
    F('e6x', '女王バター', 'light', 'fa', 'pr', 2, [['あまい命令', 4, 'ea +sleep 0 1 35%; ea d90'], ['たっぷり塗る', 5, 'ea d130; ea +healDn 50 3'], ['おかわり', 6, 'self hp7; self +regen 2 3']], 'hp50: ea +vuln 25 3; self cl3')]);
  L('manor', '墓守の館', 'dark', 104, 388, [
    F('f1x', '燭台うさぎ', 'dark', 'be', 'wi', 0, [['灯をうつす', 3, 'e1 d130; e1 +burn 35 3 80%']]),
    F('f2x', '肖像画の客', 'dark', 'hu', 'as', 0, [['額から手', 3, 'e1 d135; e1 +healDn 50 2']]),
    F('f3x', '骨の楽団', 'none', 'mo', 'pr', 0, [['調子はずれ', 4, 'ea +atkDn 15 2 75%; al h130']]),
    F('f4x', 'よろい掛け', 'dark', 'mc', 'kn', 0, [['空の籠手', 4, 'e1 d140; self +guard 25 2']]),
    F('f5x', '墓掘りのジジ', 'dark', 'hu', 'wa', 1, [['深く掘る', 3, 'e1 d200; e1 +defDn 25 3'], ['埋める', 5, 'e1 +para 40 2 70%; e1 d120']]),
    F('f6x', '館の主ノクタ', 'dark', 'mo', 'wi', 2, [['夜会', 3, 'ea d105; ea +blind 20 2 60%'], ['血の杯', 4, 'e1 d220 ls60'], ['招かれざる客', 6, 'ea d120; ea dp1; ea +silence 0 1 40%']], 'hp50: self +avdUp 20 5; self +atkUp 25 5')]);
  L('denshoku', '電飾街', 'none', 102, 252, [
    F('g1', '配線トカゲ', 'none', 'mc', 'as', 0, [['漏電', 3, 'e1 d125; e1 +para 30 2 50%']]),
    F('g2', '呼び込みロボ', 'light', 'mc', 'pr', 0, [['いらっしゃい', 4, 'aa +dmgUp 18 3']]),
    F('g3', '屋台ドローン', 'fire', 'mc', 'ar', 0, [['熱々をどうぞ', 3, 'er d60x3; e1 +burn 25 2 50%']]),
    F('g4', '路地裏の改造屋', 'dark', 'hu', 'me', 0, [['ばらす', 4, 'e1 d120 b20; e1 +defDn 20 2']]),
    F('g5', '看板巨人', 'light', 'mc', 'wa', 1, [['点滅', 4, 'ea d85; ea +blind 25 2 60%'], ['倒れかかる', 5, 'e1 d260 b25']]),
    F('g6', '電脳元締ゲンマ', 'none', 'hu', 'me', 2, [['取り立て', 3, 'e1 d200; e1 dp2'], ['一斉送電', 5, 'ea d140; ea +para 35 2 35%'], ['増設', 6, 'self +atkUp 25 3; self +spdUp 25 3']], 'hp50: self g100; self cd9; self sh8')]);
  L('park', '砂の遊園地', 'fire', 254, 246, [
    F('h1x', '砂のピエロ', 'fire', 'hu', 'as', 0, [['玉乗り', 3, 'e1 d125; self +avdUp 20 2']]),
    F('h2x', 'メリーの馬', 'light', 'mc', 'wa', 0, [['もう一周', 4, 'e1 d150; self g40']]),
    F('h3x', 'サボテン係', 'wind', 'fa', 'kn', 0, [['針だらけ', 4, 'self +reflect 30 3; self +taunt 0 2']]),
    F('h4x', '蜃気楼', 'none', 'mo', 'wi', 0, [['ゆらぐ', 4, 'ea d70; aa +avdUp 15 2']]),
    F('h5x', '暴走コースター', 'fire', 'mc', 'wa', 1, [['急降下', 3, 'e1 d230 crt20'], ['連結', 5, 'er d80x4']]),
    F('h6x', '団長スナジゴク', 'fire', 'be', 'wa', 2, [['開演', 3, 'ea d105; ea g-15'], ['引きずりこむ', 5, 'e1 d290; e1 +spdDn 30 3'], ['火の輪', 5, 'ea d120; ea +burn 45 3 80%']], 'hp50: ea +defDn 25 4; self +spdUp 25 5')]);
  L('undersea', '海底工場', 'water', 406, 254, [
    F('i1', '潜水夫', 'water', 'hu', 'me', 0, [['酸素を抜く', 4, 'e1 d120; e1 +silence 0 1 50%']]),
    F('i2', 'ちょうちん魚雷', 'water', 'be', 'ar', 0, [['体当たり', 3, 'e1 d160']]),
    F('i3', '缶詰ガニ', 'fire', 'mc', 'kn', 0, [['ふたを閉じる', 4, 'self sh18; self +defUp 25 2']]),
    F('i4', '圧力クラゲ', 'light', 'be', 'wi', 0, [['しびれる触手', 4, 'ea d70; ea +para 25 1 30%']]),
    F('i5', '蛸の工場長', 'water', 'be', 'me', 1, [['八本勤務', 3, 'er d48x8'], ['増産', 5, 'aa +atkUp 25 3; self g25']]),
    F('i6', '深海圧搾機', 'water', 'mc', 'kn', 2, [['締めあげる', 3, 'e1 d210; e1 +defDn 25 3'], ['大水圧', 5, 'ea d150 b20'], ['排水', 6, 'ea dp1; ea +spdDn 25 3; self cl2']], 'hp50: self +defUp 40 6; ea d130')]);
  L('orbit', '軌道港', 'none', 404, 118, [
    F('j1', '貨物アーム', 'none', 'mc', 'wa', 0, [['つまみ出す', 4, 'e1 d140; e1 g-25']]),
    F('j2', '密航ダヌキ', 'dark', 'be', 'as', 0, [['くすねる', 3, 'e1 d120; e1 dp1; self +atkUp 15 2']]),
    F('j3', '検疫ポッド', 'light', 'mc', 'pr', 0, [['消毒', 4, 'aa cl2; al h170']]),
    F('j4', '星くず食い', 'none', 'mo', 'wi', 0, [['吸いこむ', 4, 'ea d80; ea g-10']]),
    F('j5', '入港管制官', 'light', 'hu', 'me', 1, [['進入禁止', 4, 'ea +spdDn 25 3 85%; ea d80'], ['誘導灯', 4, 'e1 +vuln 30 3; e1 d150']]),
    F('j6', '廃棄衛星ロゴス', 'none', 'mc', 'wi', 2, [['軌道修正', 3, 'e1 d210; self +crtUp 25 3'], ['落下', 6, 'ea d180 b20'], ['太陽板', 5, 'self hp4; self +atkUp 25 3']], 'hp50: ea +vuln 25 4; self +immune 0 3')]);
  L('shrine', '雲の神殿', 'light', 254, 112, [
    F('k1x', '雲の巫女', 'light', 'hu', 'pr', 0, [['鈴の音', 4, 'al h190; aa +immune 0 1']]),
    F('k2x', '石像の獅子', 'light', 'mc', 'kn', 0, [['阿', 4, 'e1 d140; self +taunt 0 2']]),
    F('k3x', '千羽鶴', 'wind', 'fa', 'ar', 0, [['折り目正しく', 3, 'er d55x4 crt10']]),
    F('k4x', '虹の角シカ', 'light', 'be', 'wi', 0, [['七色', 4, 'ea d85; e1 dp1']]),
    F('k5x', '片翼の門番', 'light', 'dr', 'kn', 1, [['通さない', 4, 'self +guard 35 2; self +taunt 0 2; e1 d130'], ['裁き', 5, 'e1 d250 vs:defDn+40']]),
    F('k6x', '雲竜タタラ', 'light', 'dr', 'wi', 2, [['稲光', 3, 'ea d115; ea +para 25 1 25%'], ['雲を呑む', 5, 'e1 d270; self hp4'], ['天の川', 6, 'ea d170; aa +atkUp 25 3']], 'hp50: self cl5; self +immune 0 4; self +atkUp 30 5')]);
  L('inverted', '逆さ城', 'dark', 106, 120, [
    F('l1', '天井歩き', 'dark', 'mo', 'as', 0, [['頭上から', 3, 'e1 d150 crt25']]),
    F('l2', '裏返しの騎士', 'dark', 'hu', 'kn', 0, [['裏の盾', 4, 'self +reflect 30 2; self +taunt 0 2; self sh12']]),
    F('l3', '落ちる本', 'none', 'mo', 'wi', 0, [['逆さ読み', 4, 'e1 d140; e1 +silence 0 2 55%']]),
    F('l4', '床のないメイド', 'dark', 'fa', 'pr', 0, [['お掃除', 4, 'al h180; ea dp1']]),
    F('l5', '影法師の双子', 'dark', 'fa', 'as', 1, [['ふたりがかり', 3, 'e1 d115x2 crt20'], ['入れかわる', 5, 'self +avdUp 40 2; self hp8; self cl2']]),
    F('l6', '逆さ王ゴルドラ', 'dark', 'dr', 'wa', 2, [['玉座から', 3, 'e1 d230; e1 +defDn 20 2'], ['天地返し', 5, 'ea d160; ea +atkDn 20 3 80%; ea dp1'], ['勅命', 6, 'self +atkUp 30 3; self g40; self cl2']], 'hp50: ea d150; self +dmgUp 30 5; self +guard 20 5')]);

  /* ステージの名前。土地ごとに10個 */
  [
    '麦の一本道 石ころ畑 粉ひき小屋 羽根車の丘 大臼の広場 風見の柵 わた毛の谷 刈り残しの野 止まらない軸 大風車の下',
    '石積みの土手 一番水門 浮き草の淀み くぐり橋 ワニの曲がり角 水びたしの市 二番水門 藻の回廊 満水の堰 大水門',
    '黒い石段 灰の荷揚げ場 ふいご小屋 鉱石の山 親方の仕事場 赤い樋 火花の渡り板 冷めない川 炉の裏口 大溶鉱炉',
    '外堀の柳 提灯横丁 花びらの橋 足軽長屋 夜桜の並木 三味線坂 キツネの抜け道 二の丸 瓦屋根の上 天守',
    '砂糖の小道 グミの沼地 ペロペロの林 ハチの集配所 ウェハス門 ゼリーの池 角砂糖の崖 シロップ滝 粉雪の砂糖畑 女王の茶会',
    '枯れ庭 傾いた墓石 燭台の廊下 肖像画の間 墓掘りの穴 楽団の舞台裏 よろいの列 鍵のない部屋 地下の納骨堂 夜会の広間',
    '裏路地の入口 屋台通り 点滅する歩道 配線だらけの階段 看板の足もと 立体駐車場 呼び込み横丁 変電所 屋上の貯水槽 電波塔',
    '砂に埋もれた門 止まった木馬 空き缶の射的場 鏡の迷路 お化け屋敷 錆びたレール きしむ観覧車 サーカスの裏手 売れ残りの売店 大天幕',
    '沈んだ搬入口 泡の階段 配管通り 第三タービン さびた昇降機 圧力の間 水圧炉 点検口 制御室前 総合制御室',
    '改札跡 無重力の倉庫 荷物の川 与圧通路 検疫ゲート 太陽板の上 迷子の貨車 船外足場 管制室前 十三番埠頭',
    '雲の石段 手水の泉 鈴の並ぶ道 紙垂の林 石像の門 風の渡り廊下 鳴らない鐘 供え物の台 社の裏 奥の院',
    '落ちる庭 天井の廊下 逆さの厨房 上る滝 裏返しの書庫 割れた窓 重い空 騎士の足跡 王の控え室 逆さの玉座'
  ].forEach((v, i) => { LANDS[i].st = v.split(' '); });

  /* レイド6体。1戦が長く、段階ごとに動きが変わる */
  const RAIDS = [
    ['r1', '火吹き山亀', 'fire', 'be', 'kn', [['山を揺する', 3, 'ea d120 b15'], ['火口をあける', 5, 'ea d140; ea +burn 60 3 90%'], ['首をひっこめる', 6, 'self +guard 45 2; self cl3']], 'hp60: self +atkUp 25 6|hp30: ea d180; ea +burn 80 4', 'park'],
    ['r2', '大渦のヌシ', 'water', 'dr', 'wi', [['うねり', 3, 'ea d115; ea g-12'], ['引き波', 5, 'ea +spdDn 30 3; ea d100'], ['丸のみにする', 6, 'e1 d380 ls20']], 'hp60: ea +healDn 50 4|hp30: self +spdUp 40 8', 'undersea'],
    ['r3', '千年ワタリ', 'wind', 'be', 'ar', [['渡りの群れ', 3, 'er d62x6'], ['上昇', 5, 'self +avdUp 25 3; self g30'], ['急襲', 5, 'e1 d340 crt35']], 'hp60: self +spdUp 25 8|hp30: ea d85x2; self +crtUp 40 6', 'mill'],
    ['r4', '灯台守カンテラ', 'light', 'mc', 'wi', [['照らし出す', 3, 'ea d105; ea +vuln 18 3'], ['目をくらます', 5, 'ea +blind 35 2 85%; ea d100'], ['灯を集める', 6, 'self +atkUp 30 3; self g50']], 'hp60: ea dp3|hp30: ea d190', 'orbit'],
    ['r5', '影喰いバクレ', 'dark', 'mo', 'as', [['影を裂く', 3, 'e1 d130x2 ls25'], ['夢を喰う', 5, 'ea +sleep 0 1 45%; ea d95'], ['闇に沈む', 6, 'self +avdUp 35 2; self hp2']], 'hp60: self +atkUp 25 8|hp30: el d400', 'manor'],
    ['r6', '廃都の時計塔', 'none', 'mc', 'me', [['針が進む', 3, 'ea d110; self g15'], ['鐘を打つ', 5, 'ea d130 b20; ea +para 30 1 35%'], ['巻きもどす', 7, 'self cl5; self hp2; self cd1']], 'hp60: self +spdUp 25 8|hp30: self +dmgUp 40 8', 'denshoku']
  ].map(([id, name, el, race, cls, sk, p, scene]) => ({ id: F(id, name, el, race, cls, 3, sk, p), el, scene }));
  /* ワールドボス。HPは尽きない。与えた量で報酬が決まる */
  const WBS = [
    ['w1', '背負い山ダイダラ', 'none', 'mo', 'wa', [['踏みしめる', 3, 'ea d110 b12'], ['山をなげる', 5, 'e1 d320'], ['ひと休み', 6, 'self cl4; self +guard 25 2']], 'every6: self +atkUp 25 3', 'mill'],
    ['w2', '星をかじる者', 'dark', 'dr', 'wi', [['ひとかじり', 3, 'e1 d230; e1 +defDn 25 3'], ['食べこぼし', 4, 'ea d120; ea +poison 45 3 80%'], ['まだ足りない', 6, 'ea dp2; self +atkUp 20 4']], 'every5: ea +healDn 40 3', 'orbit'],
    ['w3', '海をかぶる塔', 'water', 'mc', 'kn', [['水柱', 3, 'ea d115; ea +spdDn 15 2'], ['塔が傾く', 5, 'ea d160 b15'], ['潮をかぶる', 5, 'self +defUp 30 3; e1 d200']], 'every6: ea +vuln 20 3', 'undersea']
  ].map(([id, name, el, race, cls, sk, p, scene]) => ({ id: F(id, name, el, race, cls, 4, sk, p), el, scene }));

  /* イベント。10段階ずつ。cur 専用の通貨、bo 通貨が増える属性と種族、shop 交換所に並ぶ名物 */
  const EVENTS = [
    { id: 'coin', cur: '砂金', bo: ['light', 'mc'], name: '黄金坑道', scene: 'forge', get: 'コイン', rule: '敵の守りが高い。魔法が通りやすい', foes: [F('v1', '金塊むし', 'none', 'mo', 'kn', 0, [['丸まる', 4, 'self +defUp 30 2']]), F('v2', 'つるはし係', 'fire', 'hu', 'wa', 0, [['掘りあてる', 4, 'e1 d150']])], boss: F('v3', '金庫王', 'none', 'mc', 'kn', 1, [['利息', 4, 'self sh10; e1 d150'], ['差し押さえ', 5, 'ea dp1; ea d100']]), mod: { def: 60, res: -35 } },
    { id: 'steel', cur: 'ナット', bo: ['fire', 'be'], name: '鉄くず峠', scene: 'denshoku', get: '鋼片', rule: '敵のBREAKゲージが短い', foes: [F('v4', 'さびネジ', 'none', 'mc', 'as', 0, [['ささくれ', 3, 'e1 d120; e1 +bleed 35 2 70%']]), F('v5', '廃車犬', 'fire', 'mc', 'wa', 0, [['空ぶかし', 4, 'self +atkUp 25 2; e1 d120']])], boss: F('v6', 'クレーンの大将', 'none', 'mc', 'wa', 1, [['吊り上げる', 4, 'e1 d220 b20'], ['落とす', 5, 'ea d120']]), mod: { brk: -50 } },
    { id: 'exp', cur: '修練札', bo: ['water', 'dr'], name: '修練の滝', scene: 'canal', get: '経験値', rule: '敵が素早い。数が多い', foes: [F('v7', '滝のぼり', 'water', 'be', 'as', 0, [['はねる', 3, 'e1 d120; self g20']]), F('v8', '丸太人形', 'wind', 'mc', 'kn', 0, [['ゆれる', 4, 'e1 d130']])], boss: F('v9', '滝守りの老師', 'water', 'hu', 'as', 1, [['手刀', 3, 'e1 d180 crt25'], ['喝', 5, 'ea g-25; ea d80']]), mod: { spd: 12 } },
    { id: 'stone', cur: '切り石', bo: ['dark', 'mo'], name: '石切り場', scene: 'park', get: '召喚石', rule: '敵のHPが高い。長い戦いになる', foes: [F('u1', '切り出し石', 'none', 'mo', 'kn', 0, [['欠ける', 4, 'e1 d140; self +defDn 10 2']]), F('u2', '石工アリ', 'light', 'be', 'me', 0, [['運ぶ', 4, 'aa g10; e1 d110']])], boss: F('u3', '要石', 'none', 'mo', 'kn', 1, [['支える', 4, 'self +regen 3 3; e1 d140'], ['崩れる', 5, 'ea d150']]), mod: { hp: 40 } },
    { id: 'book', cur: '貸出票', bo: ['wind', 'fa'], name: '心得書庫', scene: 'manor', get: '心得', rule: '敵が状態異常を多く使う', foes: [F('u4', '紙魚', 'none', 'be', 'as', 0, [['かじる', 3, 'e1 d110; e1 +silence 0 1 50%']]), F('u5', 'インク溜まり', 'dark', 'mo', 'wi', 0, [['にじむ', 3, 'e1 d110; e1 +poison 50 3 85%; e1 +blind 25 2 60%']])], boss: F('u6', '禁帯出の本', 'dark', 'mo', 'wi', 1, [['開くな', 4, 'ea +sleep 0 1 40%; ea d90'], ['延滞', 5, 'e1 +vuln 30 3; e1 d170']]), mod: { ail: 20 } },
    { id: 'feast', cur: '祭り札', bo: ['none', 'hu'], name: '大鍋祭り', scene: 'sakura', get: '鋼片と祭りの装備', rule: '敵の火力が高い。早く倒したい', foes: [F('u7', '大根役者', 'wind', 'fa', 'wa', 0, [['見得を切る', 4, 'e1 d160']]), F('u8', 'あばれ味噌', 'fire', 'mo', 'wi', 0, [['煮えたぎる', 4, 'ea d80; ea +burn 30 2 60%']])], boss: F('u9', '鍋奉行', 'fire', 'hu', 'wa', 1, [['火加減', 3, 'ea d95; self +atkUp 15 3'], ['まだ早い', 5, 'e1 d240; e1 g-30']]), mod: { atk: 18, int: 18, hp: -15 } }
  ];

  /* 鍛錬場。組める冒険者が限られる。条件に合う冒険者の欠片が手に入る */
  const DRILLS = [
    ...S.EL.map(e => ({ id: 'el-' + e, name: S.ELEM[e][0] + 'の間', group: '属性', rule: S.ELEM[e][0] + '属性のみ', ok: c => c.el === e, el: e })),
    ...S.RAR.map((r, i) => ({ id: 'ra-' + r, name: r + 'の間', group: 'レア度', rule: r + 'のみ', ok: c => c.rar === i, rar: i })),
    ...Object.keys(S.RACE).map(r => ({ id: 'rc-' + r, name: S.RACE[r] + 'の間', group: '種族', rule: S.RACE[r] + 'のみ', ok: c => c.race === r, race: r })),
    { id: 'ty-p', name: '物理の間', group: '型', rule: '物理のみ', ok: c => c.type === 'p' }, { id: 'ty-m', name: '魔法の間', group: '型', rule: '魔法のみ', ok: c => c.type === 'm' }
  ];

  /* ---------- 装備のセット。[id, 名前, 武器, 防具, 装飾, 2点, 3点] ---------- */
  const SETS = [
    ['s0', '風見', '風見の刃', '帆布の外套', '羽根車', 'self: spd+6', 'every3: self g30'],
    ['s1', '水門', '水門の鉤', '防水の胴着', '栓抜き', 'self: hp+15', 'turn: self hp4'],
    ['s2', '鍛冶', '焼き入れ刀', '革の前掛け', '火ばさみ', 'self: atk+12', 'hit 25%: e1 +burn 50 3'],
    ['s3', '花見', '花見小太刀', '羽織', '桜の根付', 'self: crt+8', 'crit 30%: self g20'],
    ['s4', '菓子', '飴細工の杖', '焼き菓子の鎧', '金平糖', 'self: heal+18', 'every3: al h120'],
    ['s5', '墓守', '墓守の鋤', '喪服', '黒い鍵', 'self: dot+35', 'hit 25%: e1 +poison 60 3'],
    ['s6', '電飾', '電飾の棍', '絶縁服', '点滅灯', 'self: int+12', 'crit 30%: e1 +defDn 20 2'],
    ['s7', '曲芸', '投げ短剣', '道化の衣', '赤い鼻', 'self: avd+8', 'hurt 40%: self g30'],
    ['s8', '潜水', '銛', '潜水服', '圧力計', 'self: def+15 res+15', 'start: self sh25'],
    ['s9', '軌道', '溶接銃', '与圧服', '認識票', 'self: brk+30', 'brk: self +atkUp 35 3'],
    ['s10', '神殿', '鈴つきの錫杖', '白装束', '紙垂', 'self: ail+30', 'every4: self cl2; self +dmgUp 30 1'],
    ['s11', '逆さ', '逆刃', '裏地の外套', '割れた冠', 'self: crd+30', 'self: crd+45|kill: self g30'],
    ['r1', '山亀', '甲羅割り', '甲羅', '火山岩', 'self: hp+20 def+15', 'self: cut+10|hurt 25%: e1 +burn 80 3'],
    ['r2', '大渦', '渦の三叉', '鱗の衣', '巻貝', 'self: int+20', 'every3: ea d120 b12'],
    ['r3', '渡り', '風切りの弓', '尾羽の外套', '渡り鳥の輪', 'self: spd+12', 'self: crt+10|every3: self g50'],
    ['r4', '灯台', '回る灯', '灯台守の外套', '硝子の眼', 'team: crt+4', 'start: aa +dmgUp 12 4; ea +vuln 15 4'],
    ['r5', '影喰い', '影の爪', '夢の抜け殻', '欠けた影', 'self: crd+50', 'crit 35%: self hp5; self +atkUp 15 2'],
    ['r6', '時計塔', '長針', '文字盤の胸当て', '振り子', 'self: atk+14 int+14', 'every4: self cd2'],
    ['x1', '闘技', '勝者の剣', '勝者の帯', '勝者の耳飾り', 'self: atk+16 int+16', 'kill: self +dmgUp 25 3'],
    ['x2', '鍛錬', '鍛錬の杖', '鍛錬の胴着', '鍛錬の鉢巻', 'self: hp+16 heal+12', 'team: brk+8 heal+6'],
    ['x3', '祭り', '大しゃもじ', '祭り半纏', '紙吹雪', 'self: spd+8 hp+8', 'every3: aa g8'],
    ['x4', '天変', '天を突く杭', '地をまとう衣', '海の珠', 'self: atk+22 int+22', 'self: el+30|every5: self +dmgUp 80 1']
  ].map(([id, name, w, a, r, two, three]) => ({ id, name, parts: [w, a, r], two, three }));
  /* 追加効果。[表記, 最小, 最大] はN基準。レア度で伸びる */
  const AFFIX = { pow: ['攻撃', 4, 8], grd: ['守り', 5, 10], hp: ['HP', 4, 9], spd: ['SPD', 1.5, 3], crt: ['CRT', 1.5, 3.5], crd: ['CRT.D', 5, 12], avd: ['AVD', 1, 2.5], brk: ['BREAK', 5, 12], heal: ['回復', 4, 9], el: ['弱点', 5, 11], dot: ['継続', 6, 14], ail: ['耐性', 4, 9] };
  const SLOT = ['武器', '防具', '装飾'];
  const SLOT_AFF = [['pow', 'crt', 'crd', 'brk', 'el', 'dot', 'spd'], ['grd', 'hp', 'ail', 'avd', 'heal', 'spd'], ['pow', 'hp', 'spd', 'crt', 'crd', 'heal', 'el', 'dot', 'brk', 'avd', 'ail', 'grd']];
  const RGEAR = [1, 1.15, 1.32, 1.52, 1.78, 2.1, 2.5];
  const AFFN = [0, 1, 2, 2, 3, 3, 4];

  /* ---------- 心得。覚えた心得は誰にでも付けられる ---------- */
  const TIPS = [
    ['力こぶ', 'self: atk+10'], ['暗算', 'self: int+10'], ['早寝早起き', 'self: hp+12'], ['受け身', 'self: def+12 res+12'], ['早足', 'self: spd+6'], ['目利き', 'self: crt+7'],
    ['大振り', 'self: crd+30'], ['ひらり', 'self: avd+6'], ['壊し屋', 'self: brk+25'], ['手当て上手', 'self: heal+15'], ['根回し', 'self: el+18'], ['しつこい', 'self: dot+30'],
    ['丈夫な胃', 'self: ail+30'], ['出会いがしら', 'start: self g50'], ['準備運動', 'start: self +atkUp 25 3'], ['腹八分目', 'turn: self hp3'], ['勝ちぐせ', 'kill: self g35'], ['とどめの作法', 'kill: self +crtUp 20 3'],
    ['火事場', 'hp50: self +atkUp 45 4'], ['死んだふり', 'hp50: self +avdUp 40 2; self hp15'], ['仕返し', 'hurt 25%: e1 d100'], ['隙をつく', 'brk: self g60'], ['畳みかける', 'brk: self +dmgUp 30 3'], ['合いの手', 'every3: a1 g20'],
    ['深呼吸', 'every4: self cd1'], ['掃除当番', 'every3: aa cl1'], ['差し入れ', 'every3: aa hp3'], ['音頭とり', 'team: atk+5 int+5'], ['見張り番', 'team: avd+3'], ['荷物持ち', 'team: hp+6'],
    ['急所の図解', 'team: crt+4'], ['痛み分け', 'hurt 20%: e1 +vuln 15 2'], ['毒見役', 'hit 20%: e1 +poison 50 3'], ['足払い', 'hit 20%: e1 g-10'], ['やせがまん', 'self: cut+7'], ['一念', 'every5: self +dmgUp 90 1']
  ].map(([name, dsl], i) => ({ i, name, dsl }));

  Object.assign(S, { FOES, LANDS, RAIDS, WBS, EVENTS, DRILLS, SETS, SMAP: Object.fromEntries(SETS.map(x => [x.id, x])), AFFIX, SLOT, SLOT_AFF, RGEAR, AFFN, TIPS });
})();
