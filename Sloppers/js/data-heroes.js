'use strict';
/* 冒険者と住人の設定。st: HP ATK DEF INT RES SPD AVD CRT の配分 */
(() => {
  G.ELS = ['炎', '水', '風', '光', '闇', '無'];
  G.ELC = ['#d9512c', '#2f86b8', '#4f9a4a', '#e0b13a', '#5a4a78', '#8c8f88'];
  G.RACES = ['人間', '竜', '神', '魔物', '妖精', '獣', '機械'];
  G.CLASSES = ['ナイト', 'ウォリアー', 'アサシン', 'アーチャー', 'メカニック', 'ウィザード', 'プリースト'];
  G.CLASS_WEAPON = ['sword', 'axe', 'dagger', 'bow', 'gun', 'staff', 'mace'];
  G.RARS = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];
  G.RARC = ['#a9aeb1', '#7cbf7a', '#5fa9dc', '#e6b03c', '#ea6c52', '#ea629c', '#f4eedd'];
  G.RARM = [1, 1.22, 1.5, 1.86, 2.35, 3, 3.9];
  G.SHARD_COST = [10, 20, 50, 150, 500, 2000];
  /* クラスごとの能力配分 HP ATK DEF INT RES SPD AVD CRT% */
  G.CLASS_ST = [
    [1.25, .95, 1.4, .6, 1.15, .9, .6, 6], [1.2, 1.3, 1.05, .5, .8, .95, .7, 9], [.85, 1.22, .75, .7, .8, 1.3, 1.7, 18],
    [.9, 1.2, .8, .75, .9, 1.12, 1.3, 14], [1, 1.05, 1, 1.05, .95, 1, .9, 10], [.8, .5, .7, 1.4, 1.15, 1, .8, 8], [.95, .65, .9, 1.18, 1.25, 1.04, .9, 5]
  ];
  /* 技: n名 k種別(phys/mag/heal/buff) t対象(one/all/row/self/ally/party) m倍率 h回数 br削り sp消費 fx演出
     st付与[状態,確率,手番] bf強化[種類,量,手番] db弱化 x追加効果 */
  const H = (id, n, race, cls, el, rar, look, sk, pas, by, extra) => ({ id, n, race, cls, el, rar, look: Object.assign({ weapon: G.CLASS_WEAPON[cls] }, look), sk, pas, by, ...extra });
  const L = {};
  const add = h => { L[h.id] = h; };

  add(H('rodgar', 'ロドガー', 0, 0, 0, 1,
    { glove: '#6b4128', skin: '#dba47e', hair: '#7a4a2e', hs: 'part', beard: '#7a4a2e', outfit: 'armor', top: '#8d9aa0', top2: '#a8402f', leg: '#54463f', boot: '#4a3a34', trim: '#c79a3c', cape: '#a8402f', shield: '#a8402f', build: 1, wc: '#cfd6d8' },
    [{ n: '盾打ち', k: 'phys', t: 'one', m: 1.5, h: 1, br: 26, sp: 12, fx: 'bash', x: { tauntSelf: 2 } },
     { n: '炉火の構え', k: 'buff', t: 'party', sp: 24, fx: 'ward', bf: [['def', .3, 3], ['res', .3, 3]] },
     { n: '焼きごて斬り', k: 'phys', t: 'one', m: 2.6, h: 1, br: 18, sp: 26, fx: 'fireslash', st: ['burn', .6, 3] },
     { n: '大かまど', k: 'phys', t: 'all', m: 2.9, h: 1, br: 30, sp: 52, fx: 'firepillar', st: ['burn', .5, 3], x: { shieldParty: .12 } }],
    [{ n: '分厚い背中', d: '前列にいる間、受けるダメージを12%減らす', e: { frontCut: .12 } }, { n: '火の番', d: '燃焼中の敵へのダメージが20%上がる', e: { vsBurn: .2 } }],
    '宿屋の三男。火の番を任され続けた結果、熱いものを平気で持てるようになった。'));
  add(H('tetra', 'テトラ', 6, 4, 5, 1,
    { kind: 'robot', skin: '#c9b99a', outfit: 'frame', top: '#3f7f78', top2: '#2f5f5c', boot: '#3f7f78', trim: '#d08a32', eye: '#f2b04a', glow: '#e0573a', wc: '#b9a176' },
    [{ n: '釘うち', k: 'phys', t: 'one', m: .72, h: 3, br: 9, sp: 12, fx: 'shots', st: ['bleed', .35, 3] },
     { n: '分解手順', k: 'phys', t: 'one', m: 1.6, h: 1, br: 48, sp: 24, fx: 'gear', db: [['def', .3, 3]] },
     { n: '応急修理', k: 'heal', t: 'ally', m: 2.4, sp: 20, fx: 'repair', x: { cleanse: 1, stat: 'atk' } },
     { n: '全砲門開放', k: 'phys', t: 'all', m: .95, h: 4, br: 12, sp: 54, fx: 'barrage' }],
    [{ n: '予備電池', d: '戦闘開始時のSPが20増える', e: { startSp: 20 } }, { n: '継ぎ目を探す', d: 'BREAKゲージを削る量が15%上がる', e: { brk: .15 } }],
    '工場の検品係だった。不良品を見つけるのが得意で、自分も不良品として流された。'));
  add(H('porcini', 'ポルチーニ', 4, 6, 1, 1,
    { skin: '#f0cfae', hair: '#d9b98a', hs: 'bob', ears: 'elf', outfit: 'robe', top: '#e7d9bd', top2: '#a5673f', trim: '#a5673f', hat: 'mush', hc: '#b0633c', spot: '#f1e2c4', wings: 'leaf', wing: '#b9d8c8', glow: '#7cc6d6', wc: '#d6a84a', eye: '#4a2f2a' },
    [{ n: '朝つゆ', k: 'heal', t: 'ally', m: 2.8, sp: 16, fx: 'dew' },
     { n: '菌糸しばり', k: 'mag', t: 'one', m: 1.7, h: 1, br: 14, sp: 18, fx: 'vine', st: ['slow', .7, 2] },
     { n: '雨やどり', k: 'heal', t: 'party', m: 1.7, sp: 36, fx: 'rain', bf: [['regen', .06, 3]] },
     { n: '森の水もち', k: 'buff', t: 'party', sp: 48, fx: 'tide', bf: [['atk', .25, 3], ['int', .25, 3]], x: { shieldParty: .15, cleanseAll: 1 } }],
    [{ n: '湿り気', d: '味方の手番ごとに、本人のHPが2%回復する', e: { regen: .02 } }, { n: 'よく効く胞子', d: '回復量が18%上がる', e: { heal: .18 } }],
    '薬草よりキノコのほうが効くと言い張る。だいたい合っているので誰も反論できない。'));
  add(H('najim', 'ナジム', 5, 3, 2, 1,
    { sleeve: '#e3d3a8', glove: '#5a3d2a', skin: '#b97a4e', hair: '#e0c08a', hs: 'tail', ears: 'beast', ec: '#c79a5e', tail: 'fox', tailc: '#c79a5e', outfit: 'tunic', top: '#4f7a4a', top2: '#e3d3a8', leg: '#7a5a3a', boot: '#5a3d2a', trim: '#c4632f', scarf: '#c4632f', wc: '#8a5a34', eye: '#2f4a34' },
    [{ n: '二の矢', k: 'phys', t: 'one', m: .95, h: 2, br: 10, sp: 12, fx: 'arrows' },
     { n: '風よみ', k: 'buff', t: 'self', sp: 16, fx: 'gust', bf: [['crt', .3, 3], ['spd', .25, 3]] },
     { n: '影ぬい', k: 'phys', t: 'one', m: 2.3, h: 1, br: 22, sp: 26, fx: 'pin', st: ['blind', .6, 2], x: { delay: .3 } },
     { n: '千羽おろし', k: 'phys', t: 'all', m: .8, h: 5, br: 7, sp: 52, fx: 'storm' }],
    [{ n: '遠目', d: 'HPが80%以上の敵へのダメージが18%上がる', e: { vsFull: .18 } }, { n: '群れの勘', d: '会心率が8%上がる', e: { crt: .08 } }],
    '砂の町の見張り番。目がよすぎて、来なくていい客まで先に見つけてしまう。'));

  /* 召喚で出会う冒険者 */
  add(H('gouda', 'ゴウダ', 1, 1, 0, 3,
    { sash: '#c9a14a', glove: '#5a4030', skin: '#c8603c', hair: '#3b2a2a', hs: 'spiky', horn: '#e2d2a8', tail: 'dragon', tailc: '#a8452c', wings: 'dragon', wing: '#8a3426', outfit: 'wrap', top: '#38414a', top2: '#c9a14a', leg: '#2f3238', boot: '#5a4030', trim: '#c9a14a', build: 2, wc: '#a9b0b2', eye: '#3a1a10' },
    [{ n: 'うろこ割り', k: 'phys', t: 'one', m: 2, h: 1, br: 24, sp: 14, fx: 'bash', db: [['def', .25, 3]] }, { n: '腹の底', k: 'buff', t: 'self', sp: 18, fx: 'ember', bf: [['atk', .5, 3]] }, { n: '山焼き', k: 'phys', t: 'all', m: 2, h: 1, br: 18, sp: 34, fx: 'firepillar', st: ['burn', .6, 3] }, { n: '竜の寝返り', k: 'phys', t: 'one', m: 6.2, h: 1, br: 40, sp: 60, fx: 'crash' }],
    [{ n: '逆鱗', d: 'HPが50%以下になると、与えるダメージが30%上がる', e: { lowHp: .3 } }, { n: '厚いうろこ', d: '最大HPが12%上がる', e: { hp: .12 } }], '休みの日は岩の上で寝ている。起こすと怒るが、朝ごはんの匂いなら許す。'));
  add(H('suzuri', 'スズリ', 0, 2, 4, 3,
    { sash: '#b8403a', glove: '#1f2630', skin: '#efd0b4', hair: '#23262e', hs: 'tail', outfit: 'wrap', top: '#2c3a4a', top2: '#c9d2d2', leg: '#1f2630', boot: '#2a2228', trim: '#b8403a', mask: '#2c3a4a', scarf: '#b8403a', wc: '#c2ccd0', eye: '#2a1c20' },
    [{ n: 'すみ流し', k: 'phys', t: 'one', m: 1, h: 2, br: 9, sp: 12, fx: 'darkslash', st: ['blind', .4, 2] }, { n: '写し身', k: 'buff', t: 'self', sp: 18, fx: 'smoke', bf: [['avd', .8, 3], ['crtd', .4, 3]] }, { n: '一筆', k: 'phys', t: 'one', m: 3.4, h: 1, br: 14, sp: 30, fx: 'ink', x: { critUp: .25 } }, { n: '黒ぬり', k: 'phys', t: 'one', m: 1.1, h: 6, br: 8, sp: 56, fx: 'inkstorm' }],
    [{ n: '背中が見える', d: 'BREAK中の敵へのダメージが25%上がる', e: { vsBreak: .25 } }, { n: '筆まめ', d: '会心ダメージが30%上がる', e: { crtd: .3 } }], '忍びの家を出て書道の先生になった。生徒はまだ一人もいない。'));
  add(H('mizore', 'ミゾレ', 2, 5, 1, 4,
    { skin: '#e6e3e2', hair: '#a9c9d8', hs: 'long', outfit: 'robe', top: '#4d86a6', top2: '#e8edf0', trim: '#d9b45a', hat: 'crown', glow: '#a8dcec', wc: '#a8dcec', eye: '#28506a' },
    [{ n: 'つらら', k: 'mag', t: 'one', m: 2, h: 1, br: 18, sp: 14, fx: 'ice', st: ['slow', .4, 2] }, { n: '薄氷', k: 'buff', t: 'party', sp: 26, fx: 'ward', x: { shieldParty: .22 } }, { n: '根雪', k: 'mag', t: 'all', m: 2.1, h: 1, br: 18, sp: 36, fx: 'snow', st: ['slow', .5, 2] }, { n: '百年の霜', k: 'mag', t: 'all', m: 4.6, h: 1, br: 34, sp: 62, fx: 'glacier', db: [['spd', .25, 3]] }],
    [{ n: '冬の社', d: '鈍足の敵へのダメージが25%上がる', e: { vsSlow: .25 } }, { n: '静かな信仰', d: '最大SPが25増える', e: { sp: 25 } }], '山の小さな社の神。参拝客が年に三人なので、全員の名前を覚えている。'));
  add(H('dorothe', 'ドロッテ', 3, 5, 4, 2,
    { sash: '#c46a9a', skin: '#8fae7a', hair: '#5a3a4a', hs: 'twin', horn: '#d8c9a0', outfit: 'robe', top: '#5c3f5a', top2: '#c9a14a', trim: '#c9a14a', hat: 'wide', hc: '#46324a', wc: '#c46a9a', glow: '#d487b0', eye: '#3a1a30' },
    [{ n: '毒見', k: 'mag', t: 'one', m: 1.6, h: 1, br: 12, sp: 12, fx: 'poison', st: ['poison', .9, 4] }, { n: '悪い夢', k: 'mag', t: 'all', m: 1.2, h: 1, br: 10, sp: 26, fx: 'void', st: ['poison', .6, 3] }, { n: '呪いの上乗せ', k: 'mag', t: 'one', m: 2.6, h: 1, br: 16, sp: 28, fx: 'curse', x: { perStatus: .5 } }, { n: '大釜ひっくり返し', k: 'mag', t: 'all', m: 3.4, h: 1, br: 24, sp: 54, fx: 'cauldron', st: ['poison', 1, 4], db: [['res', .3, 3]] }],
    [{ n: '煮つめる', d: '毒と燃焼で与えるダメージが40%上がる', e: { dot: .4 } }, { n: '味見係', d: '毒にならない', e: { imm: 'poison' } }], '薬屋の看板娘。まずい薬ほど売れると信じて、味は一切直さない。'));
  add(H('ganmo', 'ガンモ', 3, 0, 2, 2,
    { skin: '#7f9a8a', hair: '#e8e0c8', hs: 'bun', outfit: 'armor', top: '#7a6248', top2: '#4a5a44', leg: '#4a4038', trim: '#d9c07a', shield: '#7a6248', build: 2, wc: '#b9bdb2', eye: '#20281e' },
    [{ n: '通せんぼ', k: 'phys', t: 'one', m: 1.4, h: 1, br: 24, sp: 12, fx: 'bash', x: { tauntSelf: 3 } }, { n: '岩やすみ', k: 'buff', t: 'self', sp: 18, fx: 'ward', bf: [['def', .6, 3], ['regen', .06, 3]] }, { n: 'つむじ押し', k: 'phys', t: 'all', m: 1.6, h: 1, br: 26, sp: 30, fx: 'gust', x: { delay: .2 } }, { n: '山がきた', k: 'phys', t: 'all', m: 3, h: 1, br: 44, sp: 54, fx: 'quake', x: { defAdd: 1 } }],
    [{ n: '根が生える', d: '防御中に受けるダメージがさらに20%減る', e: { guardCut: .2 } }, { n: '苔むした体', d: 'DEFが15%上がる', e: { def: .15 } }], '橋の下に住み、通る人から世間話を取り立てていた。'));
  add(H('rakka', 'ラッカ', 4, 3, 3, 2,
    { sleeve: '#f0e4c4', glove: '#7a4a2c', skin: '#f3d6bc', hair: '#d8894a', hs: 'spiky', ears: 'elf', outfit: 'tunic', top: '#c98a3a', top2: '#f0e4c4', leg: '#6a4a34', boot: '#7a4a2c', trim: '#7a4a2c', wings: 'leaf', wing: '#e8d69a', wc: '#b5803e', eye: '#5a2c1a' },
    [{ n: '殻とばし', k: 'phys', t: 'one', m: .62, h: 4, br: 7, sp: 14, fx: 'arrows' }, { n: 'ひだまり', k: 'buff', t: 'party', sp: 26, fx: 'light', bf: [['crt', .15, 3], ['spd', .15, 3]] }, { n: '木もれ日', k: 'phys', t: 'all', m: 1.7, h: 1, br: 18, sp: 30, fx: 'beam', st: ['blind', .4, 2] }, { n: '実りの一斉射', k: 'phys', t: 'one', m: .85, h: 7, br: 8, sp: 54, fx: 'lightarrows' }],
    [{ n: '手数', d: '3回以上当てる技の威力が15%上がる', e: { multi: .15 } }, { n: 'すばしこい', d: 'SPDが10%上がる', e: { spd: .1 } }], '落花生の妖精。名前の由来を聞かれるたびに、殻をむいて見せてくる。'));
  add(H('volt', 'ギボルト', 6, 1, 3, 3,
    { hd: 'dome', kind: 'robot', skin: '#d8b24a', outfit: 'frame', top: '#b98a2a', top2: '#6a5420', boot: '#6a5420', trim: '#4a5a66', eye: '#9fe0f0', glow: '#9fe0f0', build: 2, wc: '#97a2a8' },
    [{ n: '通電チョップ', k: 'phys', t: 'one', m: 1.7, h: 1, br: 20, sp: 12, fx: 'spark', st: ['shock', .5, 2] }, { n: '過充電', k: 'buff', t: 'self', sp: 20, fx: 'charge', bf: [['atk', .3, 3], ['spd', .3, 3]] }, { n: '避雷針', k: 'phys', t: 'one', m: 2.8, h: 1, br: 26, sp: 30, fx: 'bolt', st: ['shock', .8, 2], x: { tauntSelf: 2 } }, { n: '停電', k: 'phys', t: 'all', m: 3.6, h: 1, br: 32, sp: 58, fx: 'thunder', st: ['shock', .5, 2] }],
    [{ n: '帯電', d: '感電中の敵へのダメージが25%上がる', e: { vsShock: .25 } }, { n: '頑丈な基板', d: 'RESが15%上がる', e: { res: .15 } }], '発電所の用心棒。まぶしいので夜の見張りには向いていない。'));
  add(H('hibana', 'トビチ', 5, 2, 0, 2,
    { sash: '#c9512e', glove: '#7a3a2a', sleeve: '#d9a03a', skin: '#e6b48e', hair: '#c9512e', hs: 'spiky', ears: 'beast', ec: '#c9512e', tail: 'cat', tailc: '#c9512e', outfit: 'tunic', top: '#30343c', top2: '#d9a03a', leg: '#30343c', boot: '#7a3a2a', trim: '#d9a03a', hat: 'band', wc: '#d8a05a', eye: '#3a1a10' },
    [{ n: '火花ひっかき', k: 'phys', t: 'one', m: .8, h: 2, br: 9, sp: 10, fx: 'claw', st: ['burn', .4, 3] }, { n: '導火線', k: 'phys', t: 'one', m: 1.8, h: 1, br: 16, sp: 20, fx: 'fuse', st: ['burn', 1, 4] }, { n: '打ち上げ', k: 'phys', t: 'one', m: 2.6, h: 1, br: 20, sp: 28, fx: 'firework', x: { perStatus: .4 } }, { n: '大玉百連', k: 'phys', t: 'all', m: .72, h: 6, br: 8, sp: 54, fx: 'fireworks', st: ['burn', .3, 3] }],
    [{ n: '火遊び', d: '燃焼を付ける確率が25%上がる', e: { burnUp: .25 } }, { n: '身のこなし', d: 'AVDが20%上がる', e: { avd: .2 } }], '花火師の弟子。師匠より大きい音を出した日に独立させられた。'));
  add(H('hakuji', 'ハクジ', 2, 6, 3, 4,
    { sash: '#b8403a', skin: '#f0e2d0', hair: '#f0ece0', hs: 'long', outfit: 'robe', top: '#f0ece0', top2: '#b8403a', trim: '#d9a83a', hat: 'kasa', hc: '#d9c08a', tail: 'fox', tailc: '#f0ece0', tailTip: '#d9a83a', wc: '#d9a83a', eye: '#7a2a20', mark: '#b8403a' },
    [{ n: '手当て', k: 'heal', t: 'ally', m: 3.4, sp: 18, fx: 'light', x: { cleanse: 2 } }, { n: '鈴の音', k: 'mag', t: 'all', m: 1.6, h: 1, br: 22, sp: 24, fx: 'bell', db: [['atk', .2, 3]] }, { n: '千回まいり', k: 'heal', t: 'party', m: 2.3, sp: 40, fx: 'lanterns', bf: [['regen', .05, 3], ['res', .25, 3]] }, { n: 'もう一度だけ', k: 'heal', t: 'party', m: 2.6, sp: 70, fx: 'dawn', x: { revive: .5 } }],
    [{ n: '見守り', d: '味方全員が受けるダメージを6%減らす', e: { auraCut: .06 } }, { n: 'おさがり', d: '回復した相手のSPも6回復する', e: { healSp: 6 } }], '千段の石段の上にいる。願いごとは、登る間にだいたい叶っているという。'));
  add(H('zinc', 'ジンク', 0, 4, 1, 2,
    { glove: '#4a3328', skin: '#c98f68', hair: '#4a4440', hs: 'part', outfit: 'coat', top: '#3a5a74', top2: '#d8cdb0', leg: '#4a4440', trim: '#c4632f', hat: 'goggle', glow: '#8ec8dc', pack: '#6a5a44', wc: '#7f97a4', eye: '#2a2430' },
    [{ n: '放水', k: 'mag', t: 'one', m: 1.7, h: 1, br: 24, sp: 12, fx: 'water', x: { delay: .15 } }, { n: '海図を読む', k: 'buff', t: 'party', sp: 26, fx: 'tide', bf: [['spd', .25, 3], ['avd', .3, 3]] }, { n: '錨おろし', k: 'phys', t: 'one', m: 2.4, h: 1, br: 40, sp: 28, fx: 'anchor', st: ['slow', .7, 2] }, { n: '潜航砲', k: 'mag', t: 'all', m: 3.2, h: 1, br: 30, sp: 54, fx: 'wave' }],
    [{ n: '船乗りの勘', d: '戦闘開始時、最初の手番が早く回ってくる', e: { first: .4 } }, { n: '工具箱', d: 'BREAKさせると本人のSPが15回復する', e: { brkSp: 15 } }], '潜水艦の機関士。船が塩に埋まってからは、ずっと陸酔いしている。'));
  /* 土地で出会う冒険者 */
  add(H('kugi', 'クギヌキ', 6, 2, 4, 3,
    { hd: 'slim', sash: '#b8403a', kind: 'robot', skin: '#8f98a0', outfit: 'frame', top: '#4a3f4c', top2: '#2f2a34', boot: '#2f2a34', trim: '#b8403a', eye: '#e0573a', glow: '#e0573a', build: -.6, wc: '#c9ced0', scarf: '#b8403a' },
    [{ n: '抜き打ち', k: 'phys', t: 'one', m: 1.8, h: 1, br: 12, sp: 12, fx: 'darkslash', x: { critUp: .2 } }, { n: '消灯', k: 'phys', t: 'all', m: 1.2, h: 1, br: 10, sp: 22, fx: 'smoke', st: ['blind', .7, 2] }, { n: 'ねじ切り', k: 'phys', t: 'one', m: 2.7, h: 1, br: 20, sp: 28, fx: 'gear', st: ['bleed', .9, 4] }, { n: '廃棄処分', k: 'phys', t: 'one', m: 5.4, h: 1, br: 20, sp: 56, fx: 'execute', x: { execute: .5 } }],
    [{ n: '残業', d: '敵を倒すとSPが12回復する', e: { killSp: 12 } }, { n: '錆びない刃', d: '出血で与えるダメージが40%上がる', e: { bleedUp: .4 } }], '廃棄場の処理係。捨てられた物の名前を全部手帳に書いている。'), 0);
  add(H('tengu', 'オオバ', 2, 1, 2, 3,
    { sash: '#c4632f', skin: '#c4452f', hair: '#e9e3d2', hs: 'long', beard: '#e9e3d2', wings: 'feather', wing: '#3a3f48', outfit: 'wrap', top: '#e3d9bf', top2: '#4f7a4a', leg: '#4f5a52', boot: '#7a5a3a', trim: '#4f7a4a', build: 1, wc: '#a7b0ae', eye: '#2a1a14' },
    [{ n: '葉うちわ', k: 'phys', t: 'all', m: 1.1, h: 1, br: 14, sp: 14, fx: 'gust', x: { delay: .12 } }, { n: '高鼻', k: 'buff', t: 'self', sp: 18, fx: 'ember', bf: [['atk', .35, 3], ['crt', .2, 3]] }, { n: '峠くずし', k: 'phys', t: 'one', m: 3.1, h: 1, br: 34, sp: 30, fx: 'crash' }, { n: '神かくし', k: 'phys', t: 'all', m: 3.8, h: 1, br: 28, sp: 58, fx: 'storm', st: ['blind', .5, 2] }],
    [{ n: '下駄の高さ', d: '敵のBREAKゲージが残っている間、与えるダメージが12%上がる', e: { vsGuard: .12 } }, { n: '山育ち', d: 'ATKが12%上がる', e: { atk: .12 } }], '弟子を千人育てた。全員に逃げられたことは、聞かれるまで言わない。'));
  add(H('ramune', 'シュワ', 4, 5, 1, 2,
    { sash: '#f6efe0', skin: '#f4d9c4', hair: '#5ab0b8', hs: 'twin', ears: 'elf', outfit: 'robe', top: '#e88a8a', top2: '#f6efe0', trim: '#4a9aa8', hat: 'cone', hc: '#4a9aa8', wings: 'leaf', wing: '#c4e6e6', wc: '#9ad8dc', glow: '#c4f0f0', eye: '#1f4a54' },
    [{ n: '泡だて', k: 'mag', t: 'all', m: 1.1, h: 1, br: 12, sp: 14, fx: 'bubbles' }, { n: 'ビー玉', k: 'mag', t: 'one', m: 2.3, h: 1, br: 24, sp: 20, fx: 'marble' }, { n: '炭酸ぬき', k: 'mag', t: 'one', m: 1.8, h: 1, br: 18, sp: 24, fx: 'water', db: [['atk', .3, 3], ['int', .3, 3]] }, { n: '大あふれ', k: 'mag', t: 'all', m: .9, h: 4, br: 9, sp: 52, fx: 'wave' }],
    [{ n: 'はじける', d: '全体技の威力が12%上がる', e: { aoe: .12 } }, { n: '甘い匂い', d: '戦闘後に得るお金が10%増える', e: { gold: .1 } }], '波から生まれた。放っておくと気が抜けるので、よくしゃべる。'));
  add(H('dolm', 'ドルメン', 1, 0, 3, 3,
    { skin: '#d8ccb0', hair: '#b9ab8c', hs: 'none', horn: '#efe6cc', tail: 'dragon', tailc: '#c4b594', outfit: 'armor', top: '#d8ccb0', top2: '#5a7a5a', leg: '#6a6250', boot: '#8a7e64', trim: '#5a7a5a', hat: 'none', shield: '#cbbd98', build: 2, wc: '#efe6cc', eye: '#e0a03a' },
    [{ n: '骨身', k: 'phys', t: 'one', m: 1.5, h: 1, br: 22, sp: 12, fx: 'bash', x: { shieldSelf: .1 } }, { n: '墓守の列', k: 'buff', t: 'party', sp: 28, fx: 'ward', bf: [['def', .35, 3]], x: { shieldParty: .1 } }, { n: '白い息', k: 'mag', t: 'all', m: 2, h: 1, br: 22, sp: 32, fx: 'beam', db: [['atk', .2, 3]] }, { n: '古竜の合唱', k: 'phys', t: 'all', m: 3.2, h: 1, br: 36, sp: 58, fx: 'dawn', x: { shieldParty: .15 } }],
    [{ n: '二度目は長い', d: '倒れても一度だけHP30%で起き上がる', e: { revive: .3 } }, { n: '骨太', d: '最大HPとDEFが8%上がる', e: { hp: .08, def: .08 } }], '草原の骨のうち、まだ起きているほう。寝ているほうは祖父にあたる。'));
  add(H('brine', 'セドナイ', 3, 6, 1, 3,
    { glove: '#4a6a7a', skin: '#9fc0bc', hair: '#e4e8e4', hs: 'long', ears: 'fin', ec: '#5a8a94', outfit: 'coat', top: '#e4e8e4', top2: '#4a6a7a', leg: '#4a6a7a', boot: '#3a4a54', trim: '#c79a3c', weapon: 'lantern', glow: '#e8d08a', eye: '#1f3a44' },
    [{ n: '塩もみ', k: 'heal', t: 'ally', m: 2.6, sp: 16, fx: 'dew', bf: [['def', .25, 3]] }, { n: 'しけ', k: 'mag', t: 'all', m: 1.7, h: 1, br: 18, sp: 26, fx: 'wave', st: ['slow', .3, 2] }, { n: '灯台', k: 'buff', t: 'party', sp: 34, fx: 'light', bf: [['crt', .12, 3], ['regen', .05, 3]], x: { cleanseAll: 1 } }, { n: '満ち潮', k: 'heal', t: 'party', m: 3.2, sp: 60, fx: 'tide', x: { shieldParty: .12, spParty: 12 } }],
    [{ n: '塩ぬき', d: '状態異常になる確率が30%下がる', e: { ailRes: .3 } }, { n: '見張り灯', d: '味方全員のAVDが8%上がる', e: { auraAvd: .08 } }], '湖が海だった頃の灯台守。船が来なくなっても、毎晩火を入れている。'));
  add(H('pierro', 'モギリ', 3, 3, 4, 3,
    { sash: '#e0b13a', glove: '#ece6d8', skin: '#ece6d8', hair: '#b8403a', hs: 'bob', outfit: 'coat', top: '#2c6a6a', top2: '#ece6d8', leg: '#b8403a', boot: '#2a2a30', trim: '#e0b13a', hat: 'cap', hc: '#b8403a', wc: '#e0b13a', weapon: 'bow', eye: '#2a1c20', mark: '#2c6a6a' },
    [{ n: '半券', k: 'phys', t: 'one', m: 1, h: 2, br: 10, sp: 12, fx: 'cards' }, { n: '行列整理', k: 'phys', t: 'all', m: 1.4, h: 1, br: 16, sp: 24, fx: 'cards', x: { delay: .18 } }, { n: '当たり券', k: 'phys', t: 'one', m: 2.9, h: 1, br: 16, sp: 28, fx: 'marble', x: { critUp: .4 } }, { n: '終わらない夜', k: 'phys', t: 'all', m: .9, h: 5, br: 9, sp: 56, fx: 'carnival', st: ['blind', .3, 2] }],
    [{ n: '常連', d: '4手番目から与えるダメージが20%上がる', e: { late: .2 } }, { n: '拾いもの', d: '戦利品の質が少し上がる', e: { luck: .1 } }], '遊園地の改札係。閉園の合図を聞いたことがないので、まだ勤務中。'));
  G.HEROES = L;
  G.START = ['rodgar', 'tetra', 'porcini', 'najim'];
  G.SUMMONABLE = Object.keys(L).filter(k => !['kugi', 'tengu', 'ramune', 'dolm', 'brine', 'pierro'].includes(k));

  /* 住人 */
  const N = (id, look) => ({ id, look });
  G.NPCS = {};
  for (const n of [
    N('n_weaver', { skin: '#d9a884', hair: '#8a8a88', hs: 'bun', outfit: 'robe', top: '#a5673f', top2: '#e3d3a8', trim: '#3f7f78' }),
    N('n_trader', { skin: '#a9744e', hair: '#2f2a2a', hs: 'none', outfit: 'coat', top: '#5f7a3f', top2: '#e3d3a8', trim: '#c98f2e', hat: 'wide', hc: '#7a5a34', pack: '#8a6a44', beard: '#2f2a2a' }),
    N('n_guide', { sleeve: '#efe0bd', skin: '#efc8a6', hair: '#5a4a3a', hs: 'part', outfit: 'tunic', top: '#b8553a', top2: '#efe0bd', leg: '#4b4f58', trim: '#3a4a5a', scarf: '#3f7f78' }),
    N('n_kid', { sleeve: '#efe0bd', skin: '#f0cfae', hair: '#7a4a2e', hs: 'spiky', outfit: 'tunic', top: '#d9a03a', top2: '#efe0bd', leg: '#3f5f7a', trim: '#7a3a2a', build: -.8, short: 2 }),
    N('n_robo', { kind: 'robot', skin: '#a9b0a8', outfit: 'frame', top: '#8a5a44', top2: '#5a3a30', trim: '#c9a14a', eye: '#8fd6c4', glow: '#c9a14a' }),
    N('n_monk', { skin: '#e0b48e', hs: 'bald', outfit: 'wrap', top: '#c98a3a', top2: '#7a3a2a', leg: '#5a4a3a', trim: '#7a3a2a' }),
    N('n_sailor', { skin: '#c98f68', hair: '#d8d2c0', hs: 'part', beard: '#d8d2c0', outfit: 'coat', top: '#34506a', top2: '#e8e0c8', leg: '#e8e0c8', trim: '#c79a3c', hat: 'cap', hc: '#e8e0c8' }),
    N('n_mask', { skin: '#ece6d8', hair: '#30343c', hs: 'bob', outfit: 'robe', top: '#30545a', top2: '#e0b13a', trim: '#e0b13a', hat: 'cone', hc: '#b8403a', mark: '#b8403a' }),
    N('n_herder', { glove: '#7a5a3a', skin: '#b97a4e', hair: '#5a3a2a', hs: 'tail', outfit: 'tunic', top: '#e3d3a8', top2: '#7a5a3a', leg: '#6a5a44', trim: '#4f7a4a', hat: 'kasa', hc: '#c9a86a' }),
    N('n_candy', { skin: '#f4d9c4', hair: '#c46a5a', hs: 'bob', ears: 'elf', outfit: 'robe', top: '#f0e2c4', top2: '#4a9aa8', trim: '#e88a8a', hat: 'cap', hc: '#4a9aa8' })
  ]) G.NPCS[n.id] = n;
})();
