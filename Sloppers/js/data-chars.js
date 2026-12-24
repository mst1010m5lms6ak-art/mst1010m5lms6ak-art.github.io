'use strict';
/* ===== 基本定数と冒険者72人 =====
   技の書式: 「対象 効果 …; 対象 効果 …」
   対象 e1敵1体 el残りHP最少の敵 ea敵全体 er敵ランダム self自分 a1味方1人 al最も傷ついた味方 aa味方全体 dead倒れた味方
   効果 d威力[x回数] b値=BREAK pen防御無視 crt会心率 ls吸収 ex瀕死特効 rage自傷特効 vs:状態+% byDEF等
        h回復(術者基準%) hp回復(最大HP%) sh盾 gゲージ cl解除数 dp強化解除数 cd再使用短縮 rv蘇生  +状態 強さ 行動数 [確率%]
   常時: 「self: 能力+値」「team[条件]: 能力+値」  契機: start turn hit crit kill hurt hp50 brk down everyN */
(() => {
  const S = SLP;
  const ELEM = { fire: ['炎', '#D4452A'], water: ['水', '#2373C2'], wind: ['風', '#2B9658'], light: ['光', '#D69A00'], dark: ['闇', '#5F4478'], none: ['無', '#6E7A80'] };
  const EL = Object.keys(ELEM);
  const BEATS = { fire: 'wind', wind: 'water', water: 'fire', light: 'dark', dark: 'light' };
  const RACE = { hu: '人間', dr: '竜神', mo: '魔物', fa: '妖精', be: '獣', mc: '機械' };
  const RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];
  const RCOL = ['#77848A', '#35845A', '#2A68AD', '#C4710C', '#B52E3C', '#7A3C96', '#1B2A30'];
  /*        HP  ATK DEF INT RES SPD AVD CRT CRD */
  const CLS = {
    kn: ['ナイト', [130, 27, 38, 18, 33, 93, 3, 5, 150]], wa: ['ウォリアー', [116, 36, 28, 14, 22, 98, 4, 12, 160]],
    as: ['アサシン', [84, 34, 18, 18, 19, 122, 14, 22, 170]], ar: ['アーチャー', [88, 35, 20, 18, 21, 108, 8, 18, 160]],
    me: ['メカニック', [100, 32, 26, 32, 25, 102, 5, 10, 150]], wi: ['ウィザード', [82, 14, 18, 37, 28, 100, 5, 12, 160]],
    pr: ['プリースト', [98, 16, 23, 32, 32, 105, 6, 6, 150]]
  };
  const RMOD = { hu: { hp: 3, atk: 3, int: 3, def: 3, res: 3, crt: 3 }, dr: { hp: 6, atk: 5, int: 5, spd: -2 }, mo: { hp: 12, atk: 4, res: -4 }, fa: { hp: -5, int: 8, res: 8, avd: 4 }, be: { spd: 6, crt: 5, def: -3 }, mc: { def: 10, hp: 4, spd: -4 } };
  const RRES = { hu: 'blind', dr: 'burn', mo: 'sleep', fa: 'silence', be: 'para', mc: 'poison' };
  const list = [];
  const C = (id, name, rar, el, cls, type, a, b, p, w) => list.push({ id, name, rar: RAR.indexOf(rar), el, race: { h: 'hu', d: 'dr', m: 'mo', f: 'fa', b: 'be', k: 'mc' }[id[0]], cls, type, a, b, p, w });
  /* ---------- 人間 ---------- */
  C('h01', 'テツ', 'N', 'fire', 'wa', 'p', ['かち割り', 3, 'e1 d190 b42; e1 +defDn 20 2 90%'], ['炉をあける', 6, 'aa +dmgUp 24 3; e1 d260 b40'], ['親方ゆずり', 'team: brk+18|brk: aa g15'], ['町工場の大槌', 'self: brk+30|brk: self +atkUp 30 3']);
  C('h02', 'モリス', 'N', 'none', 'kn', 'p', ['前に出る', 3, 'self +taunt 0 2; self +guard 28 2; e1 d120 b18'], ['すきま風よけ', 6, 'aa sh16; aa +defUp 25 3'], ['門番歴十年', 'self: def+15 res+15|hurt 30%: self hp4'], ['蝶番つきの盾', 'self: hp+12|start: aa +guard 15 3']);
  C('h03', 'サヨリ', 'R', 'water', 'pr', 'm', ['塩むすび', 3, 'al h260; al +atkUp 18 3'], ['まかない大鍋', 6, 'aa h190; aa +regen 5 3'], ['早番', 'team: heal+12|start: aa g18'], ['魚河岸の包丁', 'self: heal+20|every3: aa hp5']);
  C('h04', 'ガンタ', 'R', 'wind', 'me', 'p', ['ネジ止め', 3, 'e1 d180 b30; e1 +spdDn 22 2 90%'], ['総点検', 6, 'aa +spdUp 18 3; aa +crtUp 14 3; aa cl1'], ['油さし', 'team: spd+5|turn 25%: self cd1'], ['曲がらないスパナ', 'team[mc]: atk+15 int+15|self: spd+8']);
  C('h05', 'ミナヅキ', 'SR', 'water', 'ar', 'p', ['雨垂れ', 3, 'e1 d72x3 b12'], ['土砂降り', 6, 'ea d68x4 b9; ea +spdDn 18 2 60%'], ['傘いらず', 'self: crt+10|hit 25%: e1 +vuln 12 2'], ['番傘の弓', 'self: atk+14|every4: ea d90 b10']);
  C('h06', 'ロッコ', 'SR', 'dark', 'as', 'p', ['すり替え', 3, 'e1 d210 crt20; e1 dp1; self +atkUp 20 2'], ['夜逃げ', 6, 'el d470 ex50; self +avdUp 30 2'], ['足音を消す', 'self: avd+8 crd+20|kill: self g45'], ['底の抜けた鞄', 'self: crd+45|start: self +crtUp 25 3']);
  C('h07', 'イチジク', 'SR', 'light', 'wi', 'm', ['虫めがね', 3, 'e1 d215 b20; e1 +burn 45 3 80%'], ['日なたぼこ', 6, 'ea d235 b18; aa +crtUp 15 3'], ['読みかけの本', 'self: int+10|every3: self cd1'], ['干からびた栞', 'self: int+16|hit 20%: e1 +defDn 20 2']);
  C('h08', 'バンジロウ', 'SSR', 'wind', 'wa', 'p', ['弦を張る', 3, 'e1 d235 b30; self +spdUp 20 3'], ['大音声', 6, 'ea d265 b30; aa +atkUp 22 3'], ['場をあたためる', 'start: aa +atkUp 15 3|kill: aa g10'], ['五本目の弦', 'self: atk+14 spd+6|every3: ea d110 b14']);
  C('h09', 'クロエダ', 'SSR', 'dark', 'ar', 'p', ['二枚羽', 3, 'e1 d125x2 b14 pen15'], ['針の穴', 7, 'e1 d590 pen40 crt20 b30'], ['息を止める', 'self: crt+12 crd+25|crit 40%: e1 +defDn 22 2'], ['鴉の風切り羽', 'self: crd+50|start: self +crtUp 20 4']);
  C('h10', 'トキワ', 'UR', 'wind', 'pr', 'm', ['葉をあてる', 3, 'al h300; al cl2; al +defUp 25 2'], ['常磐木', 7, 'aa h240; aa sh12; aa +immune 0 2'], ['枯れない鉢', 'team: ail+20|turn: al hp5'], ['植木屋の鋏', 'self: heal+25|every4: aa cl1; aa +regen 5 2']);
  C('h11', 'エンジュ', 'LR', 'fire', 'wi', 'm', ['炭をくべる', 3, 'e1 d250 b22; e1 +burn 70 3'], ['大火鉢', 7, 'ea d330 b26 vs:burn+45; ea +defDn 18 2'], ['火種もち', 'self: int+15|hit 35%: e1 +burn 50 2|kill: self cd1'], ['南部の火箸', 'self: int+18 dot+40|start: ea +burn 60 3']);
  C('h12', 'オウミ', 'MR', 'water', 'kn', 'p', ['水面を割る', 3, 'e1 d200 b32 byDEF; self +taunt 0 2; self sh14'], ['湖ひとつぶん', 7, 'aa sh22; aa +guard 22 2; ea d190 b24 byDEF'], ['静かな水位', 'self: def+20 hp+12|hurt 35%: self sh6|hp50: aa sh18'], ['底なしの桶', 'team: cut+8|self: def+20 res+20']);
  /* ---------- 竜神 ---------- */
  C('d01', 'オロガ', 'N', 'water', 'wa', 'p', ['尾で払う', 3, 'ea d115 b20'], ['川下り', 6, 'e1 d380 b48; aa g18'], ['うろこの古傷', 'team: hp+8|hurt 25%: self +atkUp 25 2'], ['川底の石斧', 'self: brk+25 hp+10|every3: e1 d150 b25']);
  C('d02', 'ヌマジ', 'R', 'dark', 'kn', 'p', ['泥をかぶる', 3, 'self +guard 30 3; e1 +atkDn 22 3 95%; self +taunt 0 2'], ['沼に沈める', 6, 'ea d140 b20; ea +spdDn 25 3 85%'], ['ぬめり', 'self: cut+10|hurt 35%: e1 +poison 45 2'], ['蓋のない甕', 'self: hp+18|start: ea +atkDn 18 3']);
  C('d03', 'ホムロ', 'R', 'fire', 'ar', 'p', ['火矢', 3, 'e1 d175 b20; e1 +burn 55 3'], ['野焼き', 6, 'ea d185 b16; ea +burn 45 3 85%'], ['煙に慣れた目', 'team[fire]: atk+10 int+10|hit 20%: e1 +burn 40 2'], ['焦げ跡の弓', 'self: dot+50|hit 30%: e1 +vuln 12 2']);
  C('d04', 'フカブチ', 'SR', 'water', 'wi', 'm', ['井戸水', 3, 'e1 d205 b24; e1 +freeze 0 1 35%'], ['鉄砲水', 6, 'ea d245 b28; ea g-15'], ['冷えた手', 'self: int+10|hit 25%: e1 +spdDn 18 2'], ['欠けた柄杓', 'self: int+15|brk: ea d130']);
  C('d05', 'ヤツメ', 'SR', 'dark', 'as', 'p', ['八つ裂き', 3, 'er d42x8 b4'], ['目が合う', 6, 'e1 d420 b20; e1 +para 40 2 60%'], ['目移り', 'self: spd+6|hit 20%: e1 +blind 30 2'], ['八枚刃', 'self: atk+14|crit 25%: self g18']);
  C('d06', 'タマユラ', 'SR', 'light', 'pr', 'm', ['樹液', 3, 'al h270; al sh10'], ['琥珀に閉じる', 7, 'aa sh18; aa +endure 0 3'], ['千年寝かせた', 'self: res+15|start: aa sh8'], ['虫入りの珠', 'self: heal+18|hp50: aa sh15']);
  C('d07', 'ライゴウ', 'SSR', 'light', 'wa', 'p', ['腹の音', 3, 'ea d150 b24'], ['落ちてくる', 7, 'e1 d560 b55; e1 +para 40 2 70%'], ['帯電', 'self: atk+10|turn 30%: self +crtUp 30 2'], ['避雷針', 'self: brk+25 atk+12|brk: e1 d280']);
  C('d08', 'ウロコベ', 'SSR', 'none', 'kn', 'p', ['逆なで', 3, 'e1 d180 b26 byDEF; self +reflect 30 3; self +taunt 0 2'], ['総身の鱗', 7, 'self sh35; aa +defUp 35 3'], ['生え変わり', 'self: def+18|every4: self cl2; self hp12'], ['剥がれ鱗の甲', 'self: hp+15 def+15|hurt 30%: aa +defUp 15 2']);
  C('d09', 'タキノボリ', 'SSR', 'water', 'me', 'm', ['水車', 3, 'er d78x3 b14; aa g6'], ['滝口をひらく', 6, 'ea d255 b34; aa +spdUp 20 3'], ['水かさ', 'team[water]: atk+12 int+12|every3: self cd1'], ['竹の継ぎ手', 'self: int+14 brk+20|every4: aa g15']);
  C('d10', 'アマグモ', 'UR', 'wind', 'wi', 'm', ['かみなり雲', 3, 'er d105x3 b15'], ['竜巻の目', 7, 'ea d320 b30; ea dp1; ea +blind 30 2 70%'], ['気圧のさがり', 'self: int+14|start: ea +spdDn 15 3|kill: self g30'], ['風神の袋', 'self: int+18|every3: ea d105 b12']);
  C('d11', 'カガチ', 'LR', 'dark', 'ar', 'p', ['毒牙の鏃', 3, 'e1 d215 b20; e1 +poison 85 3'], ['蛇の道', 7, 'e1 d160x4 b14 vs:poison+50'], ['酒で酔う', 'self: atk+12|hit 40%: e1 +poison 55 3'], ['ほおずきの弓', 'self: dot+60|kill: ea +poison 90 3']);
  C('d12', 'オオワダ', 'MR', 'fire', 'wa', 'p', ['潮焼け', 3, 'e1 d290 b38 ls25'], ['大海を干す', 7, 'ea d360 b42 rage60; self +atkUp 30 3'], ['逆鱗', 'self: atk+16 hp+10|hp50: self +atkUp 50 4; self g100|hurt 20%: e1 d120'], ['錨の大刀', 'self: atk+20|brk: ea d180 b20']);
  /* ---------- 魔物 ---------- */
  C('m01', 'ガブロ', 'N', 'dark', 'wa', 'p', ['かぶりつく', 3, 'e1 d185 b22 ls45'], ['丸のみ', 6, 'el d400 ex80; self hp15'], ['腹ぺこ', 'kill: self hp18; self +atkUp 25 3|team[mo]: hp+12 atk+12'], ['歯形つきの棍棒', 'self: atk+14|kill: aa +dmgUp 15 2']);
  C('m02', 'ドロマン', 'N', 'water', 'me', 'm', ['泥だんご', 3, 'e1 d160 b20; e1 +blind 35 2 90%'], ['泥の壁', 6, 'aa sh15; ea +spdDn 25 2 90%'], ['崩れても戻る', 'self: hp+15|down: self g60; aa sh10'], ['左官のこて', 'self: hp+15|every3: al sh12']);
  C('m03', 'ズズ', 'R', 'dark', 'as', 'p', ['影をなめる', 3, 'e1 d195 crt15; e1 +healDn 50 3'], ['底のほうから', 6, 'e1 d360 pen30; e1 +vuln 28 3'], ['気配がない', 'self: avd+12|hit 30%: e1 +atkDn 15 2'], ['濡れた匕首', 'self: crt+12|start: e1 +vuln 25 3']);
  C('m04', 'モゴ', 'R', 'none', 'kn', 'p', ['もぐ', 3, 'self +taunt 0 3; self +regen 7 3; e1 d110 b16'], ['土をかける', 6, 'aa cl2; aa +guard 25 2'], ['巣穴', 'self: hp+18|turn: self hp3'], ['石頭の兜', 'self: hp+15 cut+6|hurt 25%: self cl1']);
  C('m05', 'ギギル', 'SR', 'fire', 'wi', 'm', ['マッチ箱', 3, 'er d88x3 b9'], ['爆ぜる', 6, 'ea d270 b20; self +atkDn 15 1'], ['導火線', 'self: int+8|kill: ea d120 b12'], ['湿気た花火', 'self: int+16|crit 30%: ea d70']);
  C('m06', 'ボーノ', 'SR', 'wind', 'kn', 'p', ['腹で受ける', 3, 'self +taunt 0 2; self sh15; e1 d130 b22 byHP'], ['押し相撲', 6, 'ea d165 b38 byHP; ea g-20'], ['満腹', 'self: hp+20|start: self sh20'], ['大皿の盾', 'self: hp+20|hurt 25%: e1 g-15']);
  C('m07', 'ネムリコ', 'SR', 'dark', 'pr', 'm', ['子守唄', 3, 'e1 +sleep 0 2 70%; al h200'], ['添い寝', 6, 'aa h210; ea +spdDn 20 2 80%; ea +atkDn 15 2 80%'], ['あくび', 'every3: e1 +sleep 0 1 50%|team: res+10'], ['片方だけの枕', 'self: spd+10 heal+12|start: ea g-20']);
  C('m08', 'グランゴ', 'SSR', 'fire', 'wa', 'p', ['拳骨', 3, 'e1 d250 b45'], ['地面ごと', 7, 'ea d290 b48; ea +defDn 20 2 85%'], ['石を食う', 'self: brk+25|brk: self +atkUp 35 3'], ['採石場の鉄球', 'self: atk+14 brk+20|every3: e1 d160 b35']);
  C('m09', 'シタタリ', 'SSR', 'water', 'pr', 'm', ['べとべと', 3, 'al h280; e1 +defDn 25 2 90%'], ['うるおい', 6, 'aa h230; aa +regen 6 3; ea +healDn 50 2'], ['ぬれた足跡', 'self: heal+15|every3: ea +vuln 12 2'], ['舐めとった杯', 'self: heal+20|turn 40%: al hp7']);
  C('m10', 'ゾゾリ', 'UR', 'wind', 'as', 'p', ['背筋', 3, 'e1 d130x2 crt15; e1 g-18'], ['ぞっとする', 7, 'e1 d540 crt30 vs:spdDn+40; self g40'], ['寒気', 'self: spd+8 crd+25|start: ea +spdDn 18 3|crit 30%: e1 g-12'], ['逆立つ毛の鎌', 'self: crd+50|kill: self cd2']);
  C('m11', 'カマドラ', 'LR', 'fire', 'me', 'p', ['釜の蓋', 3, 'e1 d230 b34; aa +atkUp 15 2'], ['炊きあがり', 7, 'ea d300 b40; aa +dmgUp 25 3; aa h110'], ['とろ火', 'team[fire]: atk+15 int+15|every2: aa hp3'], ['羽釜', 'team: atk+8 int+8|brk: aa cd1']);
  C('m12', 'ヨルムグ', 'MR', 'dark', 'wi', 'm', ['日が落ちる', 3, 'ea d165 b18; ea +blind 25 2 70%'], ['明けない', 7, 'ea d380 b34 vs:blind+35; aa +dmgUp 20 3'], ['夜を連れる', 'self: int+18|team[dark]: atk+15 int+15|every4: ea +vuln 18 2'], ['月のない燭台', 'self: int+20|start: self +atkUp 30 4; ea +healDn 50 3']);
  /* ---------- 妖精 ---------- */
  C('f01', 'ミルチェ', 'N', 'light', 'pr', 'm', ['あめ玉', 3, 'al h250; al +dmgUp 20 2'], ['おすそわけ', 6, 'aa h170; aa g15; aa cl1'], ['ぽけっと', 'team: heal+10|every2: al hp6'], ['底のない菓子袋', 'self: spd+12|every3: a1 g35']);
  C('f02', 'ポポン', 'R', 'wind', 'ar', 'p', ['綿毛', 3, 'er d66x3 b8; aa g5'], ['いっせいに飛ぶ', 6, 'ea d150 b14; aa +spdUp 24 3'], ['軽い', 'self: avd+8|team[wind]: spd+8|hit 20%: a1 g15'], ['茎の吹き矢', 'self: spd+12|every3: aa g8']);
  C('f03', 'チコリ', 'R', 'fire', 'me', 'm', ['豆を煎る', 3, 'e1 d170 b20; a1 +crdUp 40 3'], ['苦い一杯', 6, 'aa +crtUp 20 3; aa +crdUp 35 3'], ['目がさめる', 'team: crt+5|start: aa +immune 0 1'], ['手挽きのミル', 'team: crd+15|self: spd+10']);
  C('f04', 'ペパリー', 'SR', 'wind', 'wi', 'm', ['すうっとする', 3, 'e1 d200 b20; e1 +silence 0 2 60%'], ['冷たい息', 6, 'ea d225 b18; ea +freeze 0 1 30%'], ['鼻にぬける', 'self: spd+8|hit 25%: self g12'], ['薄荷の小枝', 'self: int+15|start: ea +silence 0 1 60%']);
  C('f05', 'ネリネ', 'SR', 'light', 'ar', 'p', ['花びらの矢', 3, 'e1 d215 b18; self +crtUp 20 2'], ['狂い咲き', 6, 'ea d75x3 b10 crt10'], ['摘ませない', 'self: crt+10|crit 35%: a1 g12'], ['一輪挿しの筒', 'self: crt+12 crd+20|kill: aa +crtUp 12 2']);
  C('f06', 'メープリル', 'SR', 'none', 'pr', 'm', ['ひと匙', 3, 'al h240; al +regen 7 3; al cl1'], ['煮つめる', 6, 'aa h200; aa +atkUp 20 3'], ['甘い匂い', 'team[fa]: atk+12 int+12 spd+5|kill: aa hp4'], ['焦げた小鍋', 'self: heal+18|every3: a1 +dmgUp 20 2']);
  C('f07', 'トゲリ', 'SSR', 'dark', 'as', 'p', ['刺さったまま', 3, 'e1 d200; e1 +bleed 80 3'], ['引き抜く', 6, 'e1 d440 vs:bleed+60 crt20'], ['いばら', 'self: crt+8|hurt 50%: e1 +bleed 50 2|hit 25%: e1 +bleed 45 2'], ['折れた棘', 'self: dot+40 atk+10|brk: ea +bleed 90 3']);
  C('f08', 'マドレ', 'SSR', 'light', 'wi', 'm', ['窓をあける', 3, 'e1 d235 b20; e1 dp1'], ['焼きたて', 6, 'ea d275 b24; aa hp8'], ['日曜の朝', 'team[light]: atk+12 int+12|every3: aa g10'], ['貝がらの型', 'self: int+16|crit 40%: al hp6']);
  C('f09', 'フキノ', 'SSR', 'water', 'ar', 'p', ['雪の下', 3, 'e1 d225 b26; e1 +freeze 0 1 40%'], ['雪どけ', 6, 'ea d255 b26 vs:freeze+50'], ['春先の苦み', 'self: atk+10|hit 25%: e1 +spdDn 20 2'], ['蕗の葉の弓', 'self: atk+12 crt+8|start: ea +freeze 0 1 35%']);
  C('f10', 'ルバーブ', 'UR', 'fire', 'pr', 'm', ['すっぱい薬', 3, 'al h310; al +atkUp 28 3'], ['赤い茎', 7, 'aa h220; dead rv45; aa +atkUp 20 3'], ['葉には毒', 'self: heal+12|hit 40%: e1 +poison 70 3|down: aa hp12'], ['酸っぱい匙', 'self: heal+20|every4: dead rv30; aa hp6']);
  C('f11', 'オーレリア', 'LR', 'light', 'kn', 'm', ['ひざしの盾', 3, 'self +taunt 0 2; aa sh9; e1 d190 b24 byRES'], ['まばたき', 7, 'aa +guard 35 1; aa +immune 0 3; ea +blind 40 2 85%'], ['木もれ日', 'self: res+20 hp+10|hurt 30%: al hp6'], ['朝露の甲', 'team: cut+6 res+12|start: aa +immune 0 2']);
  C('f12', 'ユズリハ', 'MR', 'wind', 'ar', 'p', ['葉がえり', 3, 'e1 d145x2 b17; a1 g25'], ['ゆずる', 7, 'aa g30; aa +atkUp 28 3; ea d240 b26'], ['若い芽', 'self: atk+15 spd+6|every2: a1 cd1|kill: aa g8'], ['百年目の枝', 'self: atk+18|every3: er d110x3 b12']);
  /* ---------- 獣 ---------- */
  C('b01', 'ゲン', 'N', 'wind', 'as', 'p', ['鎌いたち', 3, 'e1 d92x2 b10 crt10; self g20'], ['追い風', 6, 'aa +spdUp 28 3; e1 d240 crt20'], ['すばしこい', 'team: spd+4|kill: aa g12'], ['三番目の鎌', 'self: spd+12|crit 35%: aa g5']);
  C('b02', 'トラジ', 'R', 'fire', 'wa', 'p', ['屋根から', 3, 'e1 d210 b30 crt15'], ['縄張り', 6, 'aa +crtUp 18 3; e1 d330 b36'], ['虫の居どころ', 'self: crt+8|hurt 30%: self g25|team[be]: atk+12 crt+6'], ['引っかき傷の手甲', 'self: crt+12|crit 30%: self +atkUp 20 2']);
  C('b03', 'ゴンノスケ', 'R', 'none', 'kn', 'p', ['冬ごもり', 4, 'self hp22; self +guard 35 2; self +taunt 0 2'], ['鮭を獲る', 6, 'e1 d330 b44 byHP; self +defUp 30 3'], ['分厚い毛皮', 'self: hp+15|hp50: self hp25; self +defUp 30 4'], ['蜂蜜の壺', 'self: hp+18|every3: self hp8']);
  C('b04', 'ハネザエモン', 'SR', 'light', 'as', 'p', ['跳ねる', 3, 'e1 d205 crt25; self +avdUp 20 2'], ['月の餅つき', 6, 'e1 d118x4 b16'], ['耳がいい', 'self: avd+8 spd+5|hurt 40%: self g30'], ['杵', 'self: brk+30 atk+10|kill: self g50']);
  C('b05', 'シオツグ', 'SR', 'water', 'ar', 'p', ['急降下', 3, 'el d220 crt15 ex30'], ['潮目', 6, 'ea d195 b22; aa +dmgUp 18 3'], ['港の見張り', 'team[water]: crt+8|start: self g40'], ['船首の弓', 'self: atk+14|kill: el d140']);
  C('b06', 'ヤマネ', 'SR', 'wind', 'pr', 'm', ['どんぐり', 3, 'al h260; a1 cd1'], ['丸くなる', 6, 'aa h180; aa +guard 24 2; self g30'], ['まどろみ', 'self: avd+10|every3: aa hp5'], ['木の実の首飾り', 'self: spd+10 heal+12|every4: aa cd1']);
  C('b07', 'レオンハルト', 'SSR', 'light', 'wa', 'p', ['毛づくろい', 4, 'self +atkUp 40 3; self cl1; self g45'], ['群れを呼ぶ', 6, 'e1 d420 b42; aa +atkUp 25 3; aa +defUp 20 3'], ['百獣', 'team[be]: atk+15 hp+12|start: self +atkUp 20 3'], ['王冠のかけら', 'self: atk+15|brk: aa +dmgUp 18 3']);
  C('b08', 'ブチ', 'SSR', 'fire', 'as', 'p', ['ひと噛み', 3, 'e1 d220 crt15 ls20; e1 +bleed 55 3'], ['笑いながら', 6, 'er d82x6 crt10 b6'], ['群れの端', 'self: spd+6 crt+8|kill: self g40; self +crtUp 20 3'], ['骨の匕首', 'self: crd+45|hit 30%: e1 +bleed 50 2']);
  C('b09', 'ドンゴロス', 'UR', 'none', 'wa', 'p', ['胸を叩く', 3, 'self +atkUp 30 3; e1 d220 b44'], ['山を持つ', 7, 'e1 d640 b80'], ['腕っぷし', 'self: atk+12 brk+30|brk: e1 g-30'], ['蔓の籠手', 'self: atk+16|every3: self +atkUp 30 2; self g25']);
  C('b10', 'ヨナガ', 'UR', 'dark', 'wi', 'm', ['首をまわす', 3, 'e1 d240 b20; e1 +silence 0 2 65%'], ['夜目', 7, 'ea d300 b26 vs:silence+45; aa +crtUp 18 3'], ['先に見つける', 'self: int+14 crt+8|start: aa +avdUp 12 4|hit 20%: e1 dp1'], ['羽ペン', 'self: int+18|every4: ea +silence 0 1 70%']);
  C('b11', 'ツムジ', 'LR', 'wind', 'as', 'p', ['つむじ曲がり', 3, 'e1 d86x3 crt15; self g25'], ['辻斬り', 7, 'ea d290 crt25 pen25; self +spdUp 35 3'], ['風より先', 'self: spd+12 crd+20|every3: self g45'], ['鞘だけの刀', 'self: crd+60|crit 30%: e1 d80']);
  C('b12', 'ヌエラ', 'MR', 'dark', 'as', 'p', ['四つの声', 3, 'er d74x4 crt15 b8; ea +atkDn 15 2 70%'], ['正体は見せない', 7, 'e1 d700 crt30 pen30; self +avdUp 35 3'], ['化かす', 'self: crt+12 avd+10|hurt 60%: self g25|hit 25%: e1 +vuln 18 2'], ['黒雲の面', 'self: crd+60 atk+12|start: self +avdUp 25 4; self +atkUp 25 4']);
  /* ---------- 機械 ---------- */
  C('k01', 'ケーハチ', 'N', 'none', 'me', 'p', ['旧式の砲', 3, 'e1 d200 b46'], ['全弾', 6, 'er d60x7 b14'], ['枯れた技術', 'team: atk+6 int+6|self: brk+20'], ['予備の砲身', 'self: brk+30|every4: a1 cd2']);
  C('k02', 'ジロー', 'R', 'light', 'me', 'm', ['懐中電灯', 3, 'e1 d175 b22; e1 +defDn 22 3 90%'], ['投光器', 6, 'ea +vuln 24 3 95%; ea d130 b16'], ['点検口', 'team: el+15|every3: e1 +defDn 15 2'], ['乾電池の束', 'self: spd+12|start: ea +vuln 15 3']);
  C('k03', 'ネジマキ', 'R', 'none', 'ar', 'p', ['巻く', 4, 'self +atkUp 45 3; self g55'], ['ほどける', 6, 'er d70x6 b9'], ['ゆるまない', 'self: crt+8|every4: self +dmgUp 40 1'], ['真鍮の鍵', 'self: atk+14|every3: self g40']);
  C('k04', 'バルブロ', 'SR', 'water', 'kn', 'p', ['締める', 3, 'self +taunt 0 2; self +guard 30 2; e1 d140 b28 byDEF'], ['噴き出す', 6, 'ea d175 b34 byDEF; aa +regen 5 3'], ['耐圧', 'self: def+15 cut+6|hurt 25%: self sh8'], ['赤いハンドル', 'self: def+18|every3: aa sh7']);
  C('k05', 'デンゾウ', 'SR', 'light', 'wi', 'm', ['発条仕掛け', 3, 'e1 d210 b30; e1 +para 35 2 45%'], ['停電', 6, 'ea d215 b24; ea g-22'], ['放電', 'self: int+10|hit 20%: ea d50 b8'], ['真空管', 'self: int+15 brk+20|start: self cd3']);
  C('k06', 'ロドローラ', 'SR', 'fire', 'wa', 'p', ['踏みかためる', 3, 'e1 d200 b38; self +defUp 20 2'], ['舗装工事', 6, 'ea d240 b36; ea +defDn 18 2 80%'], ['重量級', 'self: hp+12 brk+15|turn 25%: self +guard 20 1'], ['アスファルトの輪', 'self: atk+12 def+12|brk: ea +defDn 22 3']);
  C('k07', 'カセドラル', 'SSR', 'none', 'pr', 'm', ['巻き戻し', 3, 'al h290; a1 cd1'], ['B面', 7, 'aa h200; aa cd1; aa +spdUp 20 3'], ['同じ曲', 'self: spd+8|every3: aa +atkUp 15 2'], ['鉛筆', 'self: heal+18 spd+8|every4: a1 cd2']);
  C('k08', 'ポンタム', 'SSR', 'water', 'me', 'm', ['吸い上げ', 3, 'e1 d210 b28 ls40; aa hp4'], ['放水', 6, 'ea d85x3 b13; aa cl2'], ['循環', 'team: ail+15|turn 40%: al hp6'], ['消火栓', 'self: int+14|every3: aa cl1; aa hp5']);
  C('k09', 'サイロガルド', 'UR', 'none', 'kn', 'p', ['隔壁', 3, 'aa sh13; self +taunt 0 2; e1 d150 b26 byDEF'], ['備蓄をひらく', 7, 'aa sh20; aa +defUp 30 3; aa hp12'], ['積み上げ', 'self: def+18 hp+12|start: aa sh14|every4: aa sh8'], ['鍵の束', 'team: hp+10|self: def+18 res+18']);
  C('k10', 'パラボラン', 'UR', 'light', 'ar', 'p', ['受信', 3, 'e1 d240 b24; e1 +vuln 22 3'], ['空からの声', 7, 'e1 d610 pen35 b36; ea +defDn 25 3 90%'], ['良好', 'self: crt+10|team: crt+6 crd+12'], ['折れた受信棒', 'self: crt+10 crd+35|brk: aa +crdUp 50 3']);
  C('k11', 'クロノジョウ', 'LR', 'none', 'as', 'p', ['かちり', 3, 'e1 d255 crt25; self cd1'], ['止まるまで', 7, 'er d98x6 crt15 b8'], ['巻きなおし', 'self: atk+12|every3: self g50|kill: self +dmgUp 25 2'], ['十二枚の歯', 'self: crd+45 spd+8|crit 25%: self cd1']);
  C('k12', 'ギアギア', 'MR', 'none', 'me', 'p', ['噛みあわせ', 3, 'e1 d230 b40; aa g12'], ['大きな仕掛け', 7, 'ea d310 b50; aa +dmgUp 26 3; aa +spdUp 22 3'], ['全体の一部', 'team: atk+10 int+10|every3: aa cd1'], ['抜けた歯車', 'team: spd+6 brk+15|brk: aa g30']);

  /* ---------- 超越の特性。クラスごとに5段、左右どちらかを選ぶ ---------- */
  const TRAIT = {
    kn: [['厚着', 'self: hp+20'], ['かたい芯', 'self: def+20 res+20'], ['肩を貸す', 'team: cut+5'], ['にらみ', 'hurt 25%: e1 +atkDn 18 2'], ['盾の裏', 'start: aa sh12'], ['押し返す', 'hurt 25%: e1 d110 b20'], ['手当て', 'turn: self hp5'], ['砕く役', 'self: brk+45'], ['倒れない', 'hp50: self +endure 0 5; self sh30'], ['一番槍', 'team: atk+10 int+10']],
    wa: [['力まかせ', 'self: atk+16'], ['丈夫', 'self: hp+18'], ['砕く役', 'self: brk+35'], ['深手', 'self: crd+35'], ['勢いづく', 'kill: self g40'], ['追い討ち', 'brk: e1 d220'], ['吸いとる', 'hit 40%: self hp4'], ['旗をふる', 'start: aa +atkUp 18 4'], ['鬼の形相', 'hp50: self +atkUp 60 5'], ['ぶん回す', 'every3: ea d140 b20']],
    as: [['急所', 'self: crd+40'], ['身軽', 'self: avd+10'], ['先手', 'start: self g60'], ['ためらわない', 'self: crt+14'], ['次の獲物', 'kill: self cd1'], ['傷口', 'crit 35%: e1 +bleed 60 2'], ['すり抜け', 'hurt 40%: self g25'], ['見破る', 'hit 30%: e1 +vuln 14 2'], ['二の太刀', 'crit 30%: e1 d90'], ['仲間に合図', 'crit 35%: a1 g18']],
    ar: [['強い弦', 'self: atk+16'], ['目ざとい', 'self: crt+14'], ['風を読む', 'self: spd+10'], ['射抜く', 'self: crd+35'], ['足止め', 'hit 25%: e1 g-12'], ['ひびを狙う', 'self: brk+40'], ['弱みを突く', 'self: el+25'], ['援護', 'team: crt+7'], ['矢の雨', 'every3: ea d120 b12'], ['一点狙い', 'every4: self +dmgUp 60 1']],
    me: [['出力', 'self: atk+15 int+15'], ['予備電源', 'self: spd+9'], ['分解', 'self: brk+40'], ['補修', 'every3: al hp12'], ['配線', 'team: spd+4'], ['過負荷', 'brk: self cd2'], ['号令', 'start: aa +spdUp 18 3'], ['ばらまき', 'every3: er d70x3 b10'], ['総力', 'team: atk+10 int+10'], ['増設', 'every3: aa cd1']],
    wi: [['博識', 'self: int+16'], ['早口', 'self: spd+9'], ['弱みを突く', 'self: el+25'], ['じわじわ', 'self: dot+50'], ['詠みなおし', 'every3: self cd1'], ['余波', 'kill: ea d110'], ['ひびを狙う', 'self: brk+40'], ['深読み', 'self: crt+12 crd+15'], ['大詠唱', 'every4: self +dmgUp 60 1'], ['教える', 'team: int+14']],
    pr: [['あたたかい手', 'self: heal+22'], ['早足', 'self: spd+10'], ['おまじない', 'team: ail+20'], ['応援', 'team: atk+6 int+6'], ['見まわり', 'turn: al hp4'], ['清める', 'every3: aa cl1'], ['祈り', 'start: aa +regen 5 5'], ['加護', 'start: aa sh12'], ['呼びもどす', 'every5: dead rv35'], ['巡り', 'every4: aa cd1']]
  };
  Object.assign(S, { ELEM, EL, BEATS, RACE, RAR, RCOL, CLS, RMOD, RRES, CHARS: list, CMAP: Object.fromEntries(list.map(c => [c.id, c])), TRAIT, STARTERS: ['h01', 'h02', 'f01', 'b01'] });
})();
