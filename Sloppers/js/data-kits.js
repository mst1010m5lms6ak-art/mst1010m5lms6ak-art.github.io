'use strict';
/* ===== 個性の技とパッシブ2・3、イベント限定の冒険者12人 =====
   K(id, 個性の技[名前, CT, 書式], パッシブ2[名前, 書式], パッシブ3[名前, 書式])
   書式は data-chars.js の先頭と同じ。ここで増やした物:
   威力の条件 vs:brk+60(BREAK中) vs:ail+(異常中) vs:dn+(弱体中) vs:up+(強化中) cnt:ail+15(相手の異常と弱体1つごと) cnt:buf+10(自分の強化1つごと)
              full60(自分のHPが多いほど) gr20(使うたび、最大5回) sure(必中) lt20(与えた量で味方全体を回復)
   効果 stl奪う ext強化を延長 spr異常を敵全体へ det継続ダメージをまとめて sac自分のHPを使う up:atk+8x5(戦闘中ずっと、重ねられる)
   契機 wave ult heal ail avo 条件は「hit?brk 40%:」の形で hi70 lo50 brk ail dn last
   常時 per[fire]: 味方の炎1人ごと */
(() => {
  const S = SLP, { CMAP, CHARS, RAR } = S;
  /* 限定冒険者。通常の召喚からは出ない */
  const N = (ev, id, name, rar, el, cls, type, a, b, p, w) => { const c = { id, name, rar: RAR.indexOf(rar), el, race: { h: 'hu', d: 'dr', m: 'mo', f: 'fa', b: 'be', k: 'mc' }[id[0]], cls, type, a, b, p, w, ev }; CHARS.push(c); CMAP[id] = c; };
  N('coin', 'h13', 'ゼニヤス', 'UR', 'light', 'me', 'p', ['小判投げ', 3, 'er d62x4 b9'], ['大判ぶるまい', 7, 'ea d300 b30; aa +atkUp 24 3; aa g12'], ['金離れ', 'team: atk+6 int+6|every3: aa g8'], ['穴のあいた財布', 'self: atk+16|kill: aa +dmgUp 15 2']);
  N('coin', 'm13', 'ヤマガネ', 'SSR', 'none', 'wa', 'p', ['つるはし', 3, 'e1 d230 b46'], ['落盤', 6, 'ea d265 b44; ea g-15'], ['掘りぐせ', 'self: brk+25|brk: self g35'], ['欠けた鶴嘴', 'self: brk+30 atk+10|every3: e1 d140 b30']);
  N('steel', 'k13', 'スクラ', 'UR', 'fire', 'as', 'p', ['溶断', 3, 'e1 d240 pen25; e1 +burn 50 3'], ['分別', 7, 'e1 d560 crt25 vs:burn+45'], ['拾いもの', 'self: crt+10 crd+20|crit 35%: e1 +defDn 18 2'], ['磁石つきの鉤', 'self: crd+45|start: ea +defDn 15 3']);
  N('steel', 'b13', 'サビマル', 'SSR', 'dark', 'kn', 'p', ['鎖を鳴らす', 3, 'self +taunt 0 2; e1 d160 b24 byDEF; e1 +atkDn 18 2 90%'], ['番をする', 6, 'aa sh18; self +reflect 35 3; self +defUp 30 3'], ['野良ぐらし', 'self: hp+15 def+10|hurt 30%: e1 +bleed 45 2'], ['切れた鎖', 'self: hp+18|hurt 25%: self sh8']);
  N('exp', 'd13', 'コイスケ', 'SSR', 'water', 'as', 'p', ['水はね', 3, 'e1 d108x2 crt15; self g22'], ['滝をのぼる', 6, 'e1 d150x3 crt20; self +spdUp 30 3'], ['あと一段', 'self: spd+7|kill: self g40'], ['ぬれた鉢巻', 'self: spd+10 crd+20|every3: self +crtUp 30 2']);
  N('exp', 'h14', 'テミズ', 'UR', 'water', 'pr', 'm', ['手水', 3, 'al h290; al cl2; al +defUp 25 2'], ['滝に打たれる', 7, 'aa h230; aa +regen 6 3; aa +immune 0 1'], ['しずまる', 'team: ail+15 heal+8|every3: al hp8'], ['竹のひしゃく', 'self: heal+22|start: aa +regen 4 4']);
  N('stone', 'm14', 'ゴロタ', 'SSR', 'none', 'kn', 'p', ['すわりこむ', 3, 'self +taunt 0 2; self +guard 32 2; self hp6'], ['大岩', 6, 'e1 d380 b52 byHP; aa sh12'], ['苔むす', 'self: hp+20|turn: self hp3'], ['角のとれた石', 'self: hp+20 cut+5|every4: aa sh8']);
  N('stone', 'f13', 'ミカゲ', 'UR', 'dark', 'ar', 'p', ['石目を読む', 3, 'e1 d235 b30 pen20'], ['一発で割る', 7, 'e1 d600 b60 crt20'], ['黒みがき', 'self: atk+10 crt+8|brk: e1 +vuln 20 3'], ['石屋の墨壺', 'self: crd+40 brk+20|crit 25%: e1 d90']);
  N('book', 'f14', 'シオリ', 'SSR', 'light', 'wi', 'm', ['ここまで読んだ', 3, 'e1 d225 b20; self cd1'], ['読み終える', 6, 'ea d270 b24; aa cd1'], ['しおり紐', 'self: int+12|every3: aa cd1'], ['押し花', 'self: int+15|crit 30%: self cd1']);
  N('book', 'k14', 'モジバケ', 'UR', 'wind', 'wi', 'm', ['変換', 3, 'er d100x3 b14; ea dp1'], ['一括印刷', 7, 'ea d315 b28; ea +silence 0 1 60%'], ['予測変換', 'self: int+12 spd+5|hit 25%: e1 +silence 0 1 50%'], ['感熱紙', 'self: int+18|every4: ea d110 b12']);
  N('feast', 'd14', 'フイゴロウ', 'UR', 'fire', 'wa', 'p', ['火吹き', 3, 'ea d145 b20; ea +burn 40 3 80%'], ['かまどの神', 7, 'e1 d580 b54 vs:burn+40; aa +atkUp 20 3'], ['おどけ者', 'self: atk+12 avd+5|ail 40%: self g15'], ['火吹き竹', 'self: atk+14 dot+30|start: ea +burn 50 3']);
  N('feast', 'b14', 'タヌマル', 'SSR', 'wind', 'pr', 'm', ['葉っぱ一枚', 3, 'al h280; al +avdUp 20 2'], ['腹つづみ', 6, 'aa h210; aa +atkUp 22 3; aa g10'], ['化けの皮', 'self: heal+12 hp+10|hurt 40%: self +avdUp 30 2'], ['徳利', 'self: heal+18|every4: aa hp7']);

  const K = (id, c, p2, p3) => { const x = CMAP[id]; x.c = c; x.ps = [x.p, p2, p3]; };
  /* ---------- 人間 ---------- */
  K('h01', ['火花散らし', 4, 'ea d110 b18 vs:brk+70; ea +burn 35 3 60%'], ['槌の音', 'brk: self up:atk+8x5; self g35|hit?brk 45%: e1 d90'], ['冷めないうちに', 'self: crd+15|brk: ea +burn 50 3; aa +crdUp 25 3|every4: self cd1']);
  K('h02', ['かんぬき', 5, 'aa sh10; self +reflect 25 2; e1 d130 b20 byDEF'], ['見回り', 'self: cut+5|wave: aa sh6|hurt?lo50 40%: self +guard 20 2'], ['門限', 'per[none]: def+8 res+8|every3: aa +defUp 18 2|down: self sh25; self hp10']);
  K('h03', ['おかわり', 4, 'aa h130; aa ext1'], ['湯気', 'heal 35%: aa +atkUp 10 2|wave: aa hp4'], ['片づけ上手', 'self: spd+6|every4: aa cl1; aa g8|hurt 30%: self hp6']);
  K('h04', ['増し締め', 4, 'a1 cd1; a1 +atkUp 30 2; e1 d130 b22'], ['道具箱', 'per[mc]: spd+4|every3: a1 +crtUp 20 2'], ['段取り', 'team: brk+10|wave: aa g10|ult: self cd2']);
  K('h05', ['雨やどり', 5, 'er d60x5 b8 vs:spdDn+50; self +avdUp 25 2'], ['ぬれねずみ', 'hit?dn 35%: self g15|crit: self up:crd+6x6'], ['やまない雨', 'per[water]: atk+5|every3: ea +spdDn 15 2|kill: self cd1']);
  K('h06', ['ふところ', 4, 'e1 d170 crt25; e1 stl2'], ['抜き足', 'avo: self g35; self +crtUp 20 2|wave: self +avdUp 20 2'], ['やり逃げ', 'self: crt+8|crit 30%: self g20|kill: self up:atk+7x5']);
  K('h07', ['焦げあと', 4, 'e1 d180 b16 vs:burn+60; e1 det60'], ['昼さがり', 'per[light]: int+5|ail 35%: self cd1'], ['付箋だらけ', 'self: crt+8|every4: self +dmgUp 45 1|hit?ail 30%: e1 +vuln 12 2']);
  K('h08', ['合いの手', 4, 'aa ext1; aa +crtUp 14 2; e1 d170 b22'], ['前座', 'wave: aa g12|ult: aa +spdUp 15 2'], ['アンコール', 'self: spd+6|every4: aa +dmgUp 15 2|kill: self cd1']);
  K('h09', ['鳴かない鴉', 4, 'el d260 ex60 sure; self +crdUp 40 2'], ['片目をとじる', 'self: crt+8|hit?dn 35%: e1 d85|wave: self +crdUp 30 3'], ['羽ばらい', 'crit: self up:crd+7x6|kill: self g45|hurt?lo50: self +avdUp 30 2']);
  K('h10', ['接ぎ木', 5, 'al h220; al +endure 0 3; al +regen 8 3'], ['日あたり', 'heal 30%: a1 g12|every3: aa +defUp 12 2'], ['根を張る', 'team: hp+7|down: aa hp12; aa +guard 20 2|wave: aa cl1']);
  K('h11', ['灰をかぶせる', 4, 'e1 d160 vs:burn+50; e1 spr1; e1 det50'], ['熾火', 'ail 40%: self up:int+5x6|kill: ea +burn 45 3'], ['息を吹く', 'per[fire]: int+6|every3: ea d90 vs:burn+60|brk: self cd2']);
  K('h12', ['堰をきる', 5, 'e1 d260 b36 byDEF full50; aa sh8'], ['澄んだ底', 'hurt?hi70 35%: self +reflect 20 2|wave: aa sh8|every4: aa cl1'], ['満ち潮', 'per[water]: def+6 hp+4|heal 30%: self sh6|brk: aa +atkUp 20 3']);
  /* ---------- 竜神 ---------- */
  K('d01', ['川石投げ', 4, 'e1 d210 b36 rage40; e1 g-15'], ['濁流', 'self: brk+12|hurt 25%: self up:atk+6x5|brk: self hp10'], ['ふところの深さ', 'per[dr]: hp+5 atk+4|every4: ea d100 b18|hp50: self hp15']);
  K('d02', ['泥の手', 4, 'e1 d140 b22 byDEF; e1 +vuln 20 2 90%; e1 +poison 40 3'], ['ぬかるみ', 'hurt 30%: e1 +spdDn 18 2|wave: ea +atkDn 12 2'], ['居すわる', 'self: hp+10|every3: self hp6; self +taunt 0 1|ail 30%: self sh5']);
  K('d03', ['火の輪', 4, 'ea d120 b12 cnt:ail+15'], ['風むき', 'self: dot+25|ail 30%: self g12|kill: self cd1'], ['灰まみれ', 'per[fire]: atk+5|hit?ail 35%: e1 +defDn 15 2|every4: ea +burn 50 3']);
  K('d04', ['つるべ落とし', 4, 'e1 d190 b26 vs:freeze+70; self +dmgUp 20 2'], ['霜ばしら', 'hit?dn 30%: e1 +freeze 0 1 35%|brk: self g30'], ['底冷え', 'per[water]: int+5|wave: ea +spdDn 18 2|every4: self cd1']);
  K('d05', ['八重にらみ', 4, 'er d50x5 b4; ea +blind 20 2 50%'], ['まばたき無用', 'self: crt+8|avo: self g30|hit?ail 30%: e1 d70'], ['九つめ', 'crit: self up:atk+4x8|every4: self +dmgUp 40 1|kill: self g35']);
  K('d06', ['封じこめる', 5, 'aa sh9; aa +immune 0 1; e1 +spdDn 25 2'], ['飴色の光', 'team: res+8|heal 30%: al sh7|wave: aa sh5'], ['ゆっくり固まる', 'every3: aa +defUp 15 2|down: aa sh15|hurt?lo50: self +guard 30 2']);
  K('d07', ['いなびかり', 4, 'e1 d210 b28; e1 +para 35 2 45%; self g20'], ['ごろごろ', 'self: brk+15|hit?brk 40%: e1 d95|wave: self +atkUp 25 3'], ['雲が割れる', 'per[light]: atk+6|brk: aa +crtUp 18 3|ult: self hp10']);
  K('d08', ['棘をたてる', 5, 'self +reflect 50 2; self +guard 25 2; ea d90 b16 byDEF'], ['鎧をぬぐ日', 'hurt 35%: self up:def+5x8|hp50: self sh25'], ['冷えた石の上', 'self: cut+6 ail+20|every3: self hp8|wave: self +taunt 0 2']);
  K('d09', ['くみあげ', 4, 'aa g10; aa +regen 4 2; e1 d150 b24'], ['段々の滝', 'per[water]: spd+3 int+4|wave: aa g8'], ['しぶき', 'self: brk+15|hit 25%: e1 +defDn 15 2|every4: aa cd1']);
  K('d10', ['むなさわぎ', 4, 'ea d120 b14 cnt:ail+12; ea +vuln 14 2'], ['低気圧', 'ail 25%: self g15|wave: ea +atkDn 12 2'], ['嵐の前', 'self: spd+5|every3: self up:int+7x5|kill: ea d110 b12']);
  K('d11', ['ぬけがら', 4, 'e1 d170 cnt:ail+18; e1 det70'], ['とぐろ', 'hit?ail 40%: self g18|ail: self up:dot+6x6'], ['冬眠あけ', 'self: atk+10 ail+20|every3: ea +poison 60 3|kill: self hp20; self cd1']);
  K('d12', ['干上がる', 4, 'e1 d270 b30 rage50 ls20; self sac8'], ['塩のあと', 'hurt 30%: self up:atk+6x6|kill: self hp15'], ['荒れた日', 'per[dr]: atk+7|brk: self g60; self +crdUp 40 3|every4: ea d150 b20']);
  /* ---------- 魔物 ---------- */
  K('m01', ['骨までしゃぶる', 4, 'e1 d190 vs:bleed+40 ls60; e1 +bleed 45 3'], ['おなかの虫', 'hit?lo50 40%: self hp6|every3: self g25'], ['食べざかり', 'self: hp+10|kill: self up:atk+9x5; self cd1|wave: self hp10']);
  K('m02', ['ぬり固める', 5, 'al sh20; al +defUp 30 2; e1 +spdDn 20 2'], ['泥あそび', 'hit 30%: e1 +blind 20 2|wave: aa sh5'], ['乾くまで待つ', 'per[mo]: hp+5|every4: aa sh8|hp50: aa +guard 20 2']);
  K('m03', ['ほの暗い水', 4, 'e1 d180 crt15 cnt:ail+20; e1 +atkDn 18 2'], ['寄ってくる', 'hit?dn 35%: e1 +healDn 40 2|avo: self g30'], ['底なし', 'self: crd+25|ail 30%: self up:crt+3x6|kill: self +avdUp 30 2']);
  K('m04', ['もぐら道', 4, 'self hp14; aa +defUp 18 2; e1 g-20'], ['ふかふかの土', 'heal 40%: self sh6|every3: self +regen 6 2'], ['冬の備え', 'self: hp+12 res+8|wave: aa hp5|hurt?lo50 40%: self +guard 25 2']);
  K('m05', ['ねずみ花火', 4, 'er d70x5 b6 gr12'], ['火薬くさい', 'per[fire]: int+6|crit 35%: self g18'], ['しけらない', 'self: crt+8|every4: ea d130 b14; self sac5|brk: self cd2']);
  K('m06', ['のしかかる', 4, 'e1 d210 b32 byHP full40; e1 g-20'], ['どっしり', 'self: hp+8 cut+4|hurt 30%: self up:hp+3x6|wave: self hp8'], ['腹の底から', 'every4: ea d110 b22 byHP|brk: aa sh10|hurt?lo50: self hp8']);
  K('m07', ['夢を食べる', 5, 'e1 d230 vs:sleep+80 lt30; e1 stl1'], ['うとうと', 'heal 30%: self g15|ail 40%: aa hp4'], ['二度寝', 'team: ail+12|wave: e1 +sleep 0 1 45%|every4: aa h90']);
  K('m08', ['岩くずし', 4, 'e1 d240 b50 vs:brk+50; e1 dp1'], ['山なり', 'self: brk+15|hit?brk 45%: e1 d100|every4: self g40'], ['がれきの山', 'per[fire]: brk+10 atk+4|brk: ea d120 b25|kill: self up:brk+10x5']);
  K('m09', ['なめまわす', 4, 'al h200; aa cl1; e1 +vuln 18 2'], ['ねばる', 'heal 30%: ea +spdDn 10 2|every4: aa +regen 5 2'], ['しみこむ', 'per[water]: heal+6 int+4|down: aa hp10|wave: ea +defDn 12 2']);
  K('m10', ['耳もとの声', 4, 'e1 d210 crt20 vs:dn+40; e1 +spdDn 20 2'], ['冷や汗', 'crit 35%: self g15|wave: ea +spdDn 12 2'], ['うしろの正面', 'self: crt+8 avd+4|hit?dn 30%: self up:crd+7x7|kill: ea g-12']);
  K('m11', ['火加減', 4, 'aa +dmgUp 14 2; aa hp5; e1 d180 vs:burn+40'], ['おこげ', 'per[fire]: atk+4 hp+3|hit 25%: e1 +burn 45 2'], ['蒸らす時間', 'every3: aa ext1|ult: aa +regen 5 3|brk: aa g12']);
  K('m12', ['影をのばす', 5, 'ea d150 b14 cnt:ail+18; ea +atkDn 15 2'], ['宵の口', 'per[dark]: int+7|ail 25%: self up:int+4x8'], ['朝をこばむ', 'every3: ea d100 vs:blind+50|down: self +dmgUp 40 3|brk: aa +crdUp 35 3']);
  /* ---------- 妖精 ---------- */
  K('f01', ['はじけ飴', 4, 'aa g18; aa +crtUp 12 2'], ['包み紙', 'heal 30%: al +guard 15 1|wave: aa +atkUp 10 2'], ['もうひとつ', 'self: spd+6|every3: aa cl1|kill: aa hp5']);
  K('f02', ['風まかせ', 4, 'a1 g45; self +spdUp 25 2; e1 d110 b12'], ['ただよう', 'avo: aa g8|wave: aa +spdUp 12 2'], ['根づく', 'per[wind]: spd+3 atk+4|hit 25%: a1 +crtUp 15 2|kill: aa g8']);
  K('f03', ['もう一杯', 4, 'a1 +dmgUp 28 2; a1 cd1; e1 d120'], ['香りが立つ', 'self: spd+6|wave: aa +crtUp 10 3'], ['底に残る粉', 'per[fire]: crd+10|every3: aa +crdUp 20 2|brk: aa +dmgUp 14 2']);
  K('f04', ['息がしろい', 4, 'ea d110 b12; ea +spdDn 18 2 80%; ea +silence 0 1 30%'], ['頭がさえる', 'hit?dn 30%: self cd1|wave: self +atkUp 25 2'], ['のどごし', 'self: crt+8|every3: self up:int+6x5|kill: self g40']);
  K('f05', ['日かげの花', 4, 'e1 d210 crt20 cnt:buf+12; self +atkUp 20 2'], ['つぼみ', 'every3: self up:crd+10x5|crit 25%: self ext1'], ['枯れても咲く', 'per[light]: crt+3 atk+4|hp50: self +dmgUp 40 3|kill: self cd1']);
  K('f06', ['煮こぼれ', 4, 'aa h90; ea +vuln 14 2; ea d90'], ['弱火でじっくり', 'heal 25%: a1 +atkUp 12 2|every4: aa +regen 5 2'], ['鍋の底', 'per[fa]: heal+6 spd+2|wave: aa hp5|down: al hp20']);
  K('f07', ['ねじこむ', 4, 'e1 d170 crt15 cnt:ail+15; e1 det80'], ['からたち', 'hurt 40%: self +reflect 20 2|hit?ail 35%: self g15'], ['刺しどころ', 'self: crd+25|ail: self up:dot+7x6|crit 30%: e1 +vuln 12 2']);
  K('f08', ['こぼれ日', 4, 'e1 d190 b18 lt25; aa cl1'], ['二度目の珈琲', 'heal 30%: self cd1|wave: aa +atkUp 10 2'], ['ゆるい時間', 'per[light]: int+5 hp+3|every4: ea d110 b12; aa hp5|crit 30%: a1 g12']);
  K('f09', ['ふきのとう', 4, 'e1 d200 b22 sure; e1 +vuln 18 2; e1 g-15'], ['かじかむ手', 'hit?dn 35%: e1 +freeze 0 1 30%|wave: self g25'], ['芽が出る', 'per[water]: atk+5|every3: self up:atk+7x5|brk: self cd2']);
  K('f10', ['煎じつめる', 4, 'al h230; al cl2; ea +poison 55 3'], ['苦いほうが効く', 'ail 30%: al hp5|heal 25%: a1 g10'], ['畑の番', 'team: hp+6|wave: aa +atkUp 12 2|every4: al +endure 0 3']);
  K('f11', ['まぶしい盾', 5, 'aa sh10; ea +blind 25 2 70%; e1 d150 b18 byRES'], ['葉のすきま', 'avo: aa hp3|hurt?hi70 35%: e1 +blind 25 1|wave: aa +guard 10 2'], ['朝いちばん', 'per[light]: res+8 hp+4|every4: aa cl1; aa sh6|down: aa +immune 0 2']);
  K('f12', ['枝をわける', 4, 'aa g12; aa ext1; e1 d180 b20'], ['道をあける', 'crit 35%: a1 g15|wave: aa +spdUp 14 2'], ['次の年輪', 'per[wind]: atk+5 spd+2|every3: self up:atk+7x6|ult: aa +crtUp 16 2']);
  /* ---------- 獣 ---------- */
  K('b01', ['つむじ', 4, 'er d62x4 crt10 b6; self +avdUp 20 2'], ['かけっこ', 'crit 30%: self g15|wave: self g30'], ['かまいたち三兄弟', 'per[wind]: spd+3|every3: e1 d60x3|kill: self +spdUp 25 2']);
  K('b02', ['爪とぎ', 4, 'self +crtUp 25 3; self g25; e1 d140 b20'], ['しっぽを踏まれた', 'hurt 35%: self up:atk+7x5|crit 30%: e1 +bleed 40 2'], ['夜の集会', 'per[be]: crt+3 atk+4|wave: self +spdUp 25 2|hp50: self g100']);
  K('b03', ['はちみつ', 5, 'aa hp7; self +regen 7 3; e1 d150 b24 byHP'], ['ねぼけまなこ', 'hurt 25%: self +defUp 20 2|every3: self hp6'], ['川の主', 'self: hp+10 brk+15|brk: e1 d160 byHP|down: self hp25; self +taunt 0 2']);
  K('b04', ['月まで', 4, 'e1 d230 b22 crt20 sure; self g30'], ['うさぎの穴', 'avo: self cd1|wave: self +avdUp 20 2'], ['つきたて', 'per[light]: crt+3|hit?brk 45%: e1 d80 b10|every4: aa hp5']);
  K('b05', ['横どり', 4, 'el d200 crt20; el stl1; self +dmgUp 20 2'], ['沖の風', 'crit 30%: aa g6|kill: self up:crt+4x5'], ['群れで飛ぶ', 'per[water]: atk+5 spd+2|wave: self g30|hit?dn 30%: e1 d75']);
  K('b06', ['ほお袋', 4, 'aa sh7; aa hp5; a1 +atkUp 22 2'], ['まるい背中', 'avo: aa hp4|heal 25%: self +avdUp 20 2'], ['木のうろ', 'per[wind]: heal+6 avd+2|wave: aa +guard 10 2|hp50: aa h120']);
  K('b07', ['ひと声', 4, 'aa +atkUp 18 2; ea +atkDn 14 2; e1 d180 b26'], ['たてがみ', 'self: hp+8 crt+6|every3: self up:atk+7x5|hurt 25%: self cl1'], ['しんがり', 'per[be]: atk+4 hp+3|kill: aa g12|hp50: aa +defUp 30 3']);
  K('b08', ['骨のありか', 4, 'e1 d180 crt15 vs:bleed+55; self g25'], ['においを追う', 'hit?ail 35%: self g12|crit: self up:crd+6x6'], ['笑いがとまらない', 'self: avd+5|kill: self g50; ea +atkDn 12 2|every4: er d60x4']);
  K('b09', ['木をゆらす', 4, 'ea d140 b32; aa hp4'], ['ひとにらみ', 'brk: self +dmgUp 30 2|hurt 25%: e1 g-15'], ['力くらべ', 'self: hp+10|hit?brk 50%: e1 d110|every4: self up:atk+10x5|wave: ea g-10']);
  K('b10', ['音のない羽', 4, 'e1 d220 crt15 vs:silence+50; self +avdUp 25 2'], ['耳をすます', 'avo: self +atkUp 25 2|wave: ea +defDn 12 2'], ['ものしり', 'per[dark]: int+5 crt+2|ail 30%: self cd1|every3: self up:int+6x6']);
  K('b11', ['風の通り道', 4, 'er d75x4 crt15; self +spdUp 25 2'], ['へそまがり', 'avo: self g40|crit: self up:crd+6x8'], ['二陣', 'per[wind]: spd+3 crd+8|kill: self g60|hit?hi70 25%: e1 d75']);
  K('b12', ['笛の音', 4, 'e1 d240 crt20 cnt:ail+14; ea +blind 20 2 60%'], ['虎の手足', 'self: spd+6|crit 30%: self g18|avo: e1 d110'], ['夜な夜な', 'per[dark]: crd+12 atk+5|every3: self up:atk+7x6|kill: self cd1; self +avdUp 30 2']);
  /* ---------- 機械 ---------- */
  K('k01', ['次弾こめ', 4, 'self +atkUp 30 2; self g35; e1 d110 b24'], ['油のにおい', 'brk: aa g10|hit 25%: e1 d60 b14'], ['たたけば直る', 'per[mc]: brk+8 atk+4|hurt 30%: self up:brk+8x5|every4: aa cl1']);
  K('k02', ['影をさがす', 4, 'e1 d170 b20 sure; e1 dp1; e1 +vuln 18 2'], ['夜まわり', 'wave: ea +defDn 12 3|hit?dn 30%: self g15'], ['電池ぎれ', 'per[light]: int+4 el+6|every4: self cd2|brk: aa +dmgUp 14 2']);
  K('k03', ['巻きすぎ', 4, 'er d64x6 b8 cnt:buf+10; self sac8'], ['ばね仕掛け', 'crit 30%: self g20|every3: self up:atk+7x5'], ['ねじ穴', 'self: spd+6 crt+5|wave: self g35|hp50: self +spdUp 40 3']);
  K('k04', ['圧をためる', 4, 'self sh15; self +defUp 25 2; ea d110 b22 byDEF'], ['水もれなし', 'per[water]: def+6|hurt?hi70 30%: self sh5|wave: aa sh5'], ['ふきこぼれ', 'self: brk+15|every4: ea d100 b18 byDEF|hp50: aa sh15|brk: self hp10']);
  K('k05', ['過電流', 4, 'e1 d200 b26 vs:para+60; self g20; self sac5'], ['しびれる指', 'hit?ail 30%: self g15|brk: ea +para 30 1 40%'], ['予備の電球', 'per[light]: int+5 brk+6|every4: self cd1|wave: ea g-12']);
  K('k06', ['ならす', 4, 'ea d130 b24; ea dp1; self +guard 15 2'], ['工事中', 'self: def+10|hurt 25%: self up:def+5x6|hit?dn 30%: e1 d80'], ['夜間作業', 'per[fire]: atk+4 brk+6|wave: ea +defDn 12 2|kill: self hp12; self g30']);
  K('k07', ['早送り', 4, 'a1 g40; a1 cd1; aa +spdUp 12 2'], ['のびたテープ', 'heal 30%: a1 ext1|every4: aa hp5'], ['好きな所だけ', 'per[none]: heal+6 hp+3|ult: self cd2|wave: aa +crtUp 10 2']);
  K('k08', ['水圧あげ', 4, 'e1 d190 b30; aa +atkUp 14 2; aa +regen 4 2'], ['ひとしずく', 'heal 25%: self g12|hit 25%: e1 +spdDn 15 2'], ['冷却水', 'per[water]: int+4 hp+4|every3: aa cl1|brk: aa sh8']);
  K('k09', ['在庫あらため', 5, 'aa ext1; aa sh9; e1 +atkDn 22 2'], ['二重底', 'hurt 25%: aa sh4|wave: aa +defUp 14 2'], ['もしもの時', 'per[none]: def+7 hp+4|hp50: aa hp15; aa +guard 20 2|every4: aa +regen 4 2']);
  K('k10', ['周波数あわせ', 4, 'e1 d210 crt15 vs:vuln+45 sure; self cd1'], ['混線', 'hit?dn 35%: e1 +silence 0 1 35%|crit 30%: aa g6'], ['夜だけ届く局', 'per[light]: atk+5 crd+8|wave: ea +vuln 10 3|every3: self up:crt+4x5']);
  K('k11', ['針を合わせる', 4, 'e1 d85x3 crt20 b9; self +crdUp 40 2'], ['零時', 'every4: self g100|crit: self up:crd+7x7'], ['油ぎれしらず', 'self: spd+6 ail+20|kill: self cd1|hit?brk 40%: e1 d90|wave: self +crtUp 20 2']);
  K('k12', ['一段あげる', 4, 'aa +spdUp 16 2; aa ext1; e1 d190 b30'], ['かみ合う歯', 'per[mc]: atk+6 spd+2|every3: aa g8|brk: aa +atkUp 18 2'], ['止めない', 'team: brk+10|ult: aa cd1|hit?brk 45%: e1 d100|down: aa g25']);
  /* ---------- 限定 ---------- */
  K('h13', ['銭洗い', 4, 'aa cl1; aa +crtUp 14 2; e1 d170 b20'], ['どんぶり勘定', 'per[light]: atk+4 crt+2|kill: aa +dmgUp 12 2'], ['宵越し', 'self: spd+5|every4: er d70x4 b10|brk: self g40|wave: aa g6']);
  K('m13', ['坑道をほる', 4, 'e1 d200 b34 pen25; self +defUp 25 2'], ['金の筋', 'hit?brk 45%: e1 d95|brk: self up:atk+8x5'], ['暗がりに強い', 'per[none]: brk+8 atk+4|hurt 25%: self g20|kill: self hp12']);
  K('k13', ['磁石', 4, 'e1 d190 crt20; e1 stl1; e1 +defDn 18 2'], ['火花をよける', 'avo: self g35|hit?ail 35%: e1 d75'], ['まだ使える', 'per[fire]: atk+5 crd+8|kill: self up:atk+7x6|brk: self cd1; self +crtUp 20 2']);
  K('b13', ['うなる', 4, 'ea +atkDn 16 2; self sh14; e1 d140 b22 byDEF'], ['あばら家', 'hurt 30%: self hp4|wave: self +taunt 0 2; aa sh5'], ['忠義', 'per[dark]: def+7 hp+4|hp50: self +reflect 50 3; self sh20|down: self g100|every4: aa +guard 14 2']);
  K('d13', ['ひるがえる', 4, 'e1 d180 crt20 cnt:buf+14; self +avdUp 25 2'], ['流れにさからう', 'every3: self up:spd+4x5|avo: self +atkUp 25 2'], ['竜になる日', 'per[water]: atk+5 spd+2|hp50: self +dmgUp 40 4; self hp15|crit 30%: self g15']);
  K('h14', ['すすぎ', 4, 'aa cl2; aa h110; ea dp1'], ['耳をぬらす', 'heal 30%: al +guard 18 2|every4: aa +regen 5 2'], ['みそぎ', 'per[water]: heal+6 res+5|wave: aa hp5|down: aa sh15|ult: aa +immune 0 1']);
  K('m14', ['つぶてよけ', 4, 'aa +guard 14 2; e1 d140 b26 byHP; e1 g-15'], ['ころがる', 'hurt 25%: e1 d80 b16 byHP|wave: self hp10'], ['うごかざる', 'per[none]: hp+6 def+4|every3: self +defUp 25 2|hp50: self sh30|brk: aa sh8']);
  K('f13', ['ひびを入れる', 4, 'e1 d180 b44; e1 +defDn 22 3'], ['静かなのみ', 'hit?brk 45%: e1 d90|wave: self +crtUp 20 3'], ['割れ口', 'per[dark]: atk+5 brk+6|brk: self up:crd+12x5; self g35|kill: self cd1']);
  K('f14', ['目次', 4, 'a1 cd2; self +atkUp 25 2; e1 d130'], ['拾い読み', 'crit 30%: self g18|hit 25%: e1 dp1'], ['余白', 'per[light]: int+5 spd+2|every3: self up:int+6x5|ult: aa +crtUp 14 2']);
  K('k14', ['上書き', 4, 'e1 d200 b20; e1 stl1; e1 +atkDn 20 2'], ['改行', 'hit?dn 30%: self g15|every4: self cd1'], ['消えない文字', 'per[wind]: int+5 spd+2|ail 30%: self up:int+5x6|wave: ea +silence 0 1 40%']);
  K('d14', ['宵祭り', 4, 'aa +atkUp 16 2; self +crtUp 20 2; e1 d180 vs:burn+45'], ['お面のうら', 'hurt 25%: self +avdUp 25 2|hit?ail 40%: e1 d80'], ['後の祭り', 'per[fire]: atk+6 dot+8|kill: ea +burn 50 3; self g30|every4: ea d120 vs:burn+40']);
  K('b14', ['どろん', 4, 'aa +avdUp 12 2; al h180; self g30'], ['月夜の踊り', 'wave: aa +atkUp 12 2|heal 25%: self g12'], ['八畳敷き', 'team: hp+6|per[wind]: heal+6 spd+2|every4: aa sh7|down: al hp20']);

  /* パッシブが使えるようになるLv。転生した冒険者は全部使える */
  const PLV = [1, 30, 100];
  const pasOpen = (inst, i) => !i || inst.reb > 0 || inst.lv >= PLV[i];
  Object.assign(S, { PLV, pasOpen, LIMITED: CHARS.filter(c => c.ev) });
})();
