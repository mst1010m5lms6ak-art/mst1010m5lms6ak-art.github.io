/* 中身の一覧。冒険者、敵、地方、装備の名前と数値はすべてここにある。計算は rules.js、文章の組み立ては text.js */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {}, D = SL.D = {};
  /* レア度。mul:初めの強さ step:限界突破の段数 grow:一段の伸び cap0:初めのレベル上限 cost:一段目の欠片 rate:召喚の割合(%) */
  D.RAR = ['N', 'R', 'SR', 'SSR', 'UR', 'LR', 'MR'];
  D.rar = [
    { mul: 1, step: 14, grow: 1.22, cap0: 60, cost: 20, up: 1.35, rate: 40 }, { mul: 1.2, step: 12, grow: 1.235, cap0: 80, cost: 18, up: 1.36, rate: 28 }, { mul: 1.45, step: 10, grow: 1.26, cap0: 100, cost: 16, up: 1.4, rate: 17 },
    { mul: 1.8, step: 8, grow: 1.29, cap0: 140, cost: 14, up: 1.45, rate: 9 }, { mul: 2.2, step: 7, grow: 1.305, cap0: 180, cost: 12, up: 1.5, rate: 4 }, { mul: 2.7, step: 6, grow: 1.325, cap0: 240, cost: 11, up: 1.55, rate: 1.6 }, { mul: 3.2, step: 5, grow: 1.35, cap0: 300, cost: 10, up: 1.6, rate: 0.4 }];
  /* 能力の名前 */
  D.STAT = { hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', avd: 'AVD', crt: 'CRT', crd: 'CRT.D', dmg: '与ダメージ', cut: '被ダメージ軽減', brk: 'ブレイク威力', heal: '回復量', skl: 'スキル威力', nrm: '通常攻撃威力', weak: '弱点ダメージ', bbrk: 'BREAK時ダメージ', ail: '状態異常付与率', ls: 'HP吸収', cdr: 'CT短縮', luck: '装備ドロップ率' };
  D.STATS = ['hp', 'atk', 'def', 'int', 'res', 'spd', 'avd', 'crt', 'crd'];
  /* 武器。c:弱点の区分 t:物理/魔法 far:届く距離 st:伸びる能力 */
  D.ARMS = {
    sword: { n: '剣', c: 'cut', t: 'p', far: 0 }, great: { n: '大剣', c: 'cut', t: 'p', far: 0 }, axe: { n: '斧', c: 'cut', t: 'p', far: 0 }, mace: { n: '槌', c: 'blunt', t: 'p', far: 0 }, spear: { n: '槍', c: 'pierce', t: 'p', far: 0 }, rapier: { n: '細剣', c: 'pierce', t: 'p', far: 0 },
    bow: { n: '弓', c: 'shot', t: 'p', far: 118 }, gun: { n: '銃', c: 'shot', t: 'p', far: 128 }, magic: { n: '杖', c: 'art', t: 'm', far: 108 }, punch: { n: '手甲', c: 'blunt', t: 'p', far: 0 }, kick: { n: '靴', c: 'blunt', t: 'p', far: 0 }
  };
  D.ARMK = Object.keys(D.ARMS);
  /* 武器を持たない時。拾える武器の一覧(ARMK)には入れない。t が無いので、通常攻撃も本人の得意な攻撃で計算する */
  D.ARMS.bare = { n: '素手', c: 'blunt', far: 0 };
  D.CLASS = { cut: '斬', blunt: '打', pierce: '突', shot: '射', art: '術' };
  D.AIL = { burn: '火傷', poison: '毒', bleed: '出血', freeze: '凍結', stun: '気絶', sleep: '睡眠', blind: '暗闇', curse: '呪い', seal: '封印', para: '麻痺' };

  /* 冒険者。w:能力の配分(合計の目安5〜6) t:得意な攻撃 role: 型(def防御/atk攻撃/mag魔法/all万能/heal回復)
     技 s: [名前, CT秒, 効果, 節目の伸び(Lv10 Lv30 Lv70)]  受け身 p: [名前, きっかけ, 効果, 条件]  専用武器 x: [名前, 一文, きっかけ, 効果, 条件]
     効果の書き方は text.js の先頭を参照 */
  const H = D.heroes = {
    rolf: { n: 'ロルフ', full: '堀番のロルフ', r: 0, t: 'p', role: 'def', w: { hp: 1.35, atk: 0.8, def: 1.4, int: 0.6, res: 1.1, spd: 94, avd: 0.02, crt: 0.05 },
      story: '水位の記録を毎朝つけている。三冊目の帳面が、あと四枚で終わる。',
      s: [['通せんぼ', 7, [{ k: 'hit', p: 1.24, b: 1 }, { k: 'taunt', d: 4.5 }], 'p16 ct11% d1'], ['水門おろし', 11, [{ k: 'bar', p: 1.79, by: 'def', to: 'team', d: 6 }, { k: 'up', s: 'def', v: 0.25, d: 7.5, to: 'self' }], 'v10 ct12% v15'], ['堀の底ざらい', 17.5, [{ k: 'hit', p: 2.57, a: 'round', r: 78, b: 3 }, { k: 'down', s: 'spd', v: 0.3, d: 5, to: 'hit' }, { k: 'taunt', d: 4 }], 'p35 b2 ct13%']],
      p: [['夜通しの立ち番', 'always', [{ k: 'st', s: 'hp', v: 0.2 }, { k: 'st', s: 'def', v: 0.1 }]], ['ぬれた靴', 'hurt', [{ k: 'down', s: 'spd', v: 0.15, d: 5, to: 'tgt' }], { c: 0.25 }], ['腹ごしらえ', 'low', [{ k: 'heal', p: 0.3, by: 'mhp', to: 'self' }, { k: 'up', s: 'cut', v: 0.3, d: 6, to: 'self' }], { v: 0.4, cd: 45 }]],
      x: ['三番水門の鍵', '一番と二番は、先代が堀に落とした。', 'meet', [{ k: 'bar', p: 1.6, by: 'def', to: 'team', d: 12 }]] },
    orga: { n: 'オルガ', full: '炭焼きのオルガ', r: 0, t: 'p', role: 'atk', w: { hp: 1.05, atk: 1.25, def: 0.95, int: 0.6, res: 0.8, spd: 98, avd: 0.03, crt: 0.08 },
      story: '窯に火が入ると三日は眠らない。煙の色で、木を切った季節まで当てる。',
      s: [['鉈入れ', 5.5, [{ k: 'hit', p: 1.65, b: 1 }, { k: 'ail', a: 'burn', c: 0.6, d: 5 }], 'p16 c20 ct14%'], ['伏せ焼き', 9.5, [{ k: 'hit', p: 1.63, a: 'round', r: 70 }, { k: 'ail', a: 'burn', c: 0.8, d: 6 }], 'p20 r15 ct14%'], ['窯びらき', 16.5, [{ k: 'hit', p: 3.77, a: 'round', r: 96, xa: 0.5 }], 'p47 ct11% p71']],
      p: [['煙の色', 'always', [{ k: 'st', s: 'vsail', v: 0.15 }]], ['熾火', 'kill', [{ k: 'up', s: 'atk', v: 0.12, d: 12, to: 'self', m: 4 }]], ['煤よけの布', 'always', [{ k: 'st', s: 'hp', v: 0.1 }, { k: 'st', s: 'cut', v: 0.06 }]]],
      x: ['親方の火ばさみ', '握りの所だけ、親方の指の形に減っている。', 'hit', [{ k: 'ail', a: 'burn', c: 0.35, d: 6 }]] },
    piko: { n: 'ピコ', full: '電算冷却のピコ', r: 0, t: 'm', role: 'mag', w: { hp: 0.9, atk: 0.65, def: 0.9, int: 1.25, res: 1.05, spd: 102, avd: 0.04, crt: 0.07 },
      story: '冷却槽の霜取りを任された旧式機。画面が曇ると、自分で袖で拭く。',
      s: [['霜取り送風', 5.5, [{ k: 'hit', p: 1.58, b: 1 }, { k: 'down', s: 'res', v: 0.15, d: 7, to: 'hit' }], 'p18 v5 ct14%'], ['配管冷却', 10, [{ k: 'hit', p: 1.52, a: 'round', r: 74, at: 'tgt' }, { k: 'ail', a: 'freeze', c: 0.45, d: 2 }], 'p22 c15 ct13%'], ['全開排熱', 16.5, [{ k: 'hit', p: 3.45, a: 'line', r: 170, xa: 0.4, b: 2 }], 'p48 r20 ct11%']],
      p: [['定温管理', 'always', [{ k: 'st', s: 'int', v: 0.1 }, { k: 'st', s: 'ail', v: 0.1 }]], ['結露', 'hit', [{ k: 'down', s: 'spd', v: 0.12, d: 5, to: 'tgt' }], { c: 0.25 }], ['予備電源', 'low', [{ k: 'cool', v: 4, to: 'self' }, { k: 'bar', p: 1.8, by: 'int', to: 'self', d: 8 }], { v: 0.45, cd: 40 }]],
      x: ['零下の水銀計', '零度より下しか目盛りが残っていない。', 'hit', [{ k: 'ail', a: 'para', c: 0.22, d: 2 }], { cd: 2 }] },
    tama: { n: 'タマ', full: '傘張りのタマ', r: 0, t: 'p', role: 'all', w: { hp: 0.95, atk: 1.05, def: 0.85, int: 0.75, res: 0.9, spd: 112, avd: 0.09, crt: 0.1 },
      story: '骨の折れた傘ばかり集めて直す。油紙の匂いで、次の雨が三日前から分かる。',
      s: [['骨組み返し', 5.5, [{ k: 'hit', p: 1.48, b: 1 }, { k: 'ail', a: 'blind', c: 0.65, d: 5 }], 'p18 c20 ct14%'], ['油引き', 10, [{ k: 'up', s: 'avd', v: 0.18, d: 7, to: 'team' }, { k: 'up', s: 'spd', v: 0.14, d: 7, to: 'team' }], 'd1 v5 ct12%'], ['番傘ひらき', 16, [{ k: 'hit', p: 3.15, a: 'round', r: 82, b: 2 }, { k: 'strip', to: 'tgt' }], 'p44 b1 ct12%']],
      p: [['雨よけ', 'always', [{ k: 'st', s: 'avd', v: 0.08 }]], ['はね返し', 'dodge', [{ k: 'hit', p: 1.1 }, { k: 'ail', a: 'blind', c: 0.4, d: 4 }], { cd: 1.2 }], ['糊の乾き', 'every', [{ k: 'up', s: 'crt', v: 0.08, d: 8, to: 'team' }], { v: 12 }]],
      x: ['竹の目打ち', '千本目の傘を張った日から、先が丸くならない。', 'dodge', [{ k: 'cool', v: 1.5, to: 'self' }], { cd: 2 }] },
    kona: { n: 'コナ', full: '粉ひきのコナ', r: 0, t: 'm', role: 'heal', w: { hp: 1.05, atk: 0.6, def: 0.9, int: 1.1, res: 1.05, spd: 98, avd: 0.03, crt: 0.05 },
      story: '風車小屋の石臼を毎朝洗う。挽いた粉の細かさで、その日のパンの膨らみまで読める。',
      s: [['ひと握りの麦', 5.5, [{ k: 'heal', p: 1.38, by: 'int', to: 'low' }], 'v20 ct14% v25'], ['ふるい掛け', 11, [{ k: 'cure', to: 'team' }, { k: 'up', s: 'def', v: 0.2, d: 7.5, to: 'team' }, { k: 'up', s: 'atk', v: 0.15, d: 7.5, to: 'team' }], 'd1 v5 ct12%'], ['焼きたて配り', 17.5, [{ k: 'heal', p: 1.32, by: 'int', to: 'team' }, { k: 'regen', p: 0.34, by: 'int', to: 'team', d: 7 }], 'v25 d1 ct12%']],
      p: [['朝一番の臼', 'meet', [{ k: 'regen', p: 0.32, by: 'int', to: 'team', d: 8 }]], ['予備の粉袋', 'ally', [{ k: 'heal', p: 1.5, by: 'int', to: 'low' }], { v: 0.35, cd: 20 }], ['石臼の重み', 'always', [{ k: 'st', s: 'hp', v: 0.08, to: 'team' }]]],
      x: ['木製の粉ふるい', '目が詰まったことが一度もない。網は三代前の馬の毛だ。', 'every', [{ k: 'heal', p: 0.55, by: 'int', to: 'low' }], { v: 7 }] },
    mike: { n: 'ミケ', full: '飛脚のミケ', r: 1, t: 'p', role: 'all', ride: 1, w: { hp: 0.95, atk: 1.15, def: 0.85, int: 0.7, res: 0.85, spd: 124, avd: 0.08, crt: 0.1 },
      story: '届け先が引っ越していたので、もう一年も同じ小包を持っている。',
      s: [['近道', 5, [{ k: 'hit', p: 0.75, n: 3, b: 1 }], 'p8 n1 ct17%'], ['追い風の荷札', 12, [{ k: 'up', s: 'spd', v: 0.2, d: 7.5, to: 'team' }, { k: 'cool', v: 1, to: 'team' }], 'd1 ct11% v5'], ['峠越え', 16, [{ k: 'hit', p: 0.77, n: 6, a: 'line', r: 150, b: 2 }, { k: 'up', s: 'avd', v: 0.2, d: 5, to: 'self' }], 'p9 n2 ct11%']],
      p: [['早発ち', 'meet', [{ k: 'up', s: 'spd', v: 0.3, d: 8, to: 'self' }]], ['受け取り印', 'hit', [{ k: 'hit', p: 0.7 }], { c: 0.2, cd: 1 }], ['軽い荷', 'always', [{ k: 'st', s: 'avd', v: 0.06 }, { k: 'st', s: 'spd', v: 0.08 }]]],
      x: ['宛名の消えた小包', '振ると音がする。中を見ないのが飛脚の決まりだ。', 'kill', [{ k: 'cool', v: 1.2, to: 'self' }]] },
    toto: { n: 'トト', full: '渡し守のトト', r: 1, t: 'm', role: 'heal', w: { hp: 1.05, atk: 0.6, def: 0.9, int: 1.15, res: 1.15, spd: 100, avd: 0.04, crt: 0.05 },
      story: '舟賃は銅貨二枚。増水の日だけ、ただで乗せる。',
      s: [['舟べり', 5.5, [{ k: 'heal', p: 1.49, by: 'int', to: 'low' }], 'v20 ct14% v30'], ['渡し歌', 12, [{ k: 'regen', p: 0.42, by: 'int', to: 'team', d: 7.5 }, { k: 'cure', to: 'team' }], 'd1 ct11% v20'], ['増水の日', 18, [{ k: 'hit', p: 2.02, a: 'all', r: 170, b: 1 }, { k: 'heal', p: 1.35, by: 'int', to: 'team' }], 'p34 v25 ct12%']],
      p: [['櫂さばき', 'every', [{ k: 'heal', p: 0.6, by: 'int', to: 'low' }], { v: 8 }], ['銅貨二枚', 'always', [{ k: 'st', s: 'res', v: 0.1, to: 'team' }]], ['底の浅い舟', 'low', [{ k: 'bar', p: 2.5, by: 'int', to: 'self', d: 8 }], { v: 0.5, cd: 25 }]],
      x: ['水を吸わない櫂', '乾いたままなのは、舟より先に水のほうが避けるからだ。', 'every', [{ k: 'bar', p: 0.8, by: 'int', to: 'low', d: 8 }], { v: 9 }] },
    gama: { n: 'ガマ', full: '配管潜りのガマ', r: 1, t: 'p', role: 'def', w: { hp: 1.35, atk: 0.8, def: 1.52, int: 0.55, res: 1.05, spd: 90, avd: 0.02, crt: 0.04 },
      story: '街の下を通る大管を、聴音棒一本で巡回している。漏水なら三百歩先から聞き分ける。',
      s: [['止水栓しめ', 6.5, [{ k: 'hit', p: 1.4, by: 'def', b: 1.5 }, { k: 'taunt', d: 5 }], 'p20 b1 ct12%'], ['耐圧ゴム張り', 11, [{ k: 'bar', p: 0.24, by: 'mhp', to: 'self', d: 7 }, { k: 'up', s: 'cut', v: 0.2, d: 7, to: 'team' }], 'v6 d1 ct12%'], ['水圧開放', 17.5, [{ k: 'hit', p: 3.1, by: 'def', a: 'round', r: 84, b: 3 }, { k: 'down', s: 'atk', v: 0.22, d: 7, to: 'hit' }], 'p44 v5 ct12%']],
      p: [['厚手の合羽', 'always', [{ k: 'st', s: 'def', v: 0.16 }, { k: 'st', s: 'hp', v: 0.12 }]], ['逆流止め', 'hurt', [{ k: 'down', s: 'atk', v: 0.12, d: 6, to: 'tgt' }], { c: 0.3, cd: 1.5 }], ['水抜き', 'every', [{ k: 'heal', p: 0.1, by: 'mhp', to: 'self' }], { v: 9 }]],
      x: ['鋳鉄の聴音棒', '耳を当てると、十年前に止めたはずの管の音がまだ聞こえる。', 'hurt', [{ k: 'hit', p: 0.95, by: 'def' }], { c: 0.3, cd: 1.5 }] },
    kippu: { n: 'キップ', full: '改札番のキップ', r: 1, t: 'p', role: 'atk', w: { hp: 0.95, atk: 1.28, def: 0.85, int: 0.65, res: 0.85, spd: 112, avd: 0.05, crt: 0.12 },
      story: '電車が来なくなって十年経つが、始発の五分前には必ず改札鋏を鳴らして立っている。',
      s: [['三連検札', 5, [{ k: 'hit', p: 0.68, n: 3, b: 2 }], 'n1 b1 ct15%'], ['改札閉鎖', 9.5, [{ k: 'hit', p: 1.78, b: 3 }, { k: 'ail', a: 'seal', c: 0.75, d: 4.5 }], 'p24 c20 ct13%'], ['終電繰り上げ', 16.5, [{ k: 'hit', p: 1.12, n: 4, b: 4, xb: 0.45 }], 'n1 xb20 ct11%']],
      p: [['定刻通り', 'always', [{ k: 'st', s: 'brk', v: 0.18 }, { k: 'st', s: 'spd', v: 0.06 }]], ['乗り越し精算', 'brk', [{ k: 'hit', p: 1.6 }], { cd: 2 }], ['鋏の調子', 'crit', [{ k: 'up', s: 'atk', v: 0.06, d: 8, to: 'self', m: 4 }]]],
      x: ['欠けた改札鋏', '切り抜く形が丸でも四角でもない。前の路線の印だ。', 'hit', [{ k: 'gauge', v: 0.8 }], { c: 0.35 }] },
    mimi: { n: 'ミミ', full: '留守電番のミミ', r: 1, t: 'm', role: 'mag', w: { hp: 0.9, atk: 0.6, def: 0.8, int: 1.32, res: 1.15, spd: 106, avd: 0.05, crt: 0.08 },
      story: '誰からも掛かってこない交換台の前で、古い伝言を毎晩つなぎ直している。',
      s: [['呼び出し音', 5.5, [{ k: 'hit', p: 1.62, b: 1 }, { k: 'ail', a: 'sleep', c: 0.5, d: 3.5 }], 'p18 c20 ct14%'], ['回線つなぎ', 11.5, [{ k: 'cool', v: 1.5, to: 'team' }, { k: 'up', s: 'int', v: 0.18, d: 7, to: 'team' }], 'v5 d1 ct12%'], ['混線長距離', 17, [{ k: 'hit', p: 3.6, a: 'line', r: 190, b: 2 }, { k: 'ail', a: 'seal', c: 0.65, d: 4 }], 'p52 c20 ct12%']],
      p: [['耳の良さ', 'always', [{ k: 'st', s: 'ail', v: 0.16 }, { k: 'st', s: 'cdr', v: 0.06 }]], ['保留音', 'meet', [{ k: 'ail', a: 'sleep', c: 0.45, d: 3, to: 'all' }]], ['話し中', 'every', [{ k: 'down', s: 'res', v: 0.15, d: 6, to: 'all' }], { v: 13 }]],
      x: ['布巻きのプラグ紐', '布巻きが擦り切れても、繋いだ声だけは途切れない。', 'every', [{ k: 'cool', v: 1.2, to: 'team' }], { v: 11 }] },
    ito: { n: 'イト', full: '鳥追いのイト', r: 2, t: 'p', role: 'atk', w: { hp: 0.85, atk: 1.3, def: 0.75, int: 0.8, res: 0.85, spd: 108, avd: 0.06, crt: 0.16 },
      story: '声をかけるだけで椋鳥の群れが向きを変える。矢を使うのは、それで駄目だった時だ。',
      s: [['追い立て', 5.5, [{ k: 'hit', p: 1.96, b: 1, cr: 0.2 }], 'p20 cr10 ct14%'], ['椋鳥の向き', 10, [{ k: 'hit', p: 0.73, n: 4, a: 'round', r: 74, at: 'tgt' }, { k: 'down', s: 'def', v: 0.2, d: 7.5, to: 'hit' }], 'n1 v5 ct13%'], ['畑の端から端まで', 16.5, [{ k: 'hit', p: 5.3, a: 'line', r: 230, pen: 0.3, b: 2 }], 'p71 cr20 ct11%']],
      p: [['目の良さ', 'always', [{ k: 'st', s: 'crt', v: 0.1 }, { k: 'st', s: 'crd', v: 0.3 }]], ['鳴き真似', 'crit', [{ k: 'up', s: 'spd', v: 0.06, d: 6, to: 'self', m: 4 }]], ['二の矢', 'crit', [{ k: 'hit', p: 0.9 }], { c: 0.3, cd: 1 }]],
      x: ['羽根の欠けない矢筒', '底に、拾った羽根が一枚だけ入っている。', 'crit', [{ k: 'cool', v: 0.5, to: 'self' }]] },
    doga: { n: 'ドガ', full: '荷揚げのドガ', r: 2, t: 'p', role: 'all', w: { hp: 1.25, atk: 1.15, def: 1.1, int: 0.55, res: 0.8, spd: 90, avd: 0.02, crt: 0.06 },
      story: '背負った荷は一度も落としたことがない。落とした、と言われた荷は今も背中にある。',
      s: [['樽落とし', 6.5, [{ k: 'hit', p: 1.62, b: 4 }], 'b1 p24 ct12%'], ['荷くずし', 10, [{ k: 'hit', p: 1.73, a: 'round', r: 72, b: 3 }, { k: 'down', s: 'def', v: 0.2, d: 7.5, to: 'hit' }], 'b1 v5 ct13%'], ['総揚げ', 17.5, [{ k: 'hit', p: 3.85, b: 10 }, { k: 'ail', a: 'stun', c: 1, d: 2 }], 'b3 p58 ct13%']],
      p: [['背負い慣れ', 'always', [{ k: 'st', s: 'hp', v: 0.12 }, { k: 'st', s: 'brk', v: 0.2 }]], ['縄の締め直し', 'brk', [{ k: 'up', s: 'dmg', v: 0.15, d: 8, to: 'team' }]], ['もう一往復', 'brk', [{ k: 'cool', v: 5, to: 'self' }]]],
      x: ['底の抜けない背負子', '縄は三度替えた。板は最初のままだ。', 'hit', [{ k: 'gauge', v: 1 }], { c: 0.4 }] },
    baru: { n: 'バル', full: '解体工のバル', r: 2, t: 'p', role: 'def', w: { hp: 1.4, atk: 0.95, def: 1.48, int: 0.55, res: 0.95, spd: 88, avd: 0.01, crt: 0.06 },
      story: '崩す前の建物に一度だけ礼をする。ボルト一本まで分類して、次の現場へ回す。',
      s: [['鉄骨押さえ', 6.5, [{ k: 'hit', p: 1.55, b: 2 }, { k: 'taunt', d: 5 }, { k: 'down', s: 'def', v: 0.18, d: 7, to: 'hit' }], 'p22 v5 ct12%'], ['安全帯固定', 11.5, [{ k: 'bar', p: 0.22, by: 'mhp', to: 'team', d: 6.5 }, { k: 'stay', d: 3 }], 'v6 d1 ct12%'], ['一発解体', 17.5, [{ k: 'hit', p: 3.9, a: 'round', r: 88, b: 5 }, { k: 'ail', a: 'stun', c: 0.8, d: 2 }], 'p58 b2 ct12%']],
      p: [['溶接面', 'always', [{ k: 'st', s: 'hp', v: 0.18 }, { k: 'st', s: 'cut', v: 0.08 }]], ['火花の受け止め', 'hurt', [{ k: 'bar', p: 0.08, by: 'mhp', to: 'self', d: 5 }], { c: 0.3, cd: 3 }], ['残業手当', 'low', [{ k: 'up', s: 'def', v: 0.35, d: 10, to: 'self' }, { k: 'heal', p: 0.25, by: 'mhp', to: 'self' }], { v: 0.35, cd: 45 }]],
      x: ['特注の大ハンマー柄', '頭は六度替えたが、樫の柄は手に馴染んだままだ。', 'hurt', [{ k: 'down', s: 'def', v: 0.15, d: 6, to: 'tgt' }], { c: 0.35, cd: 1.5 }] },
    neon: { n: 'ネオン', full: '看板吹きのネオン', r: 2, t: 'm', role: 'mag', w: { hp: 0.9, atk: 0.7, def: 0.8, int: 1.4, res: 1.05, spd: 106, avd: 0.05, crt: 0.11 },
      story: 'ガラス管を曲げる時だけ息を止める。消えかけた看板を直すためなら、雨の夜でも足場へ上る。',
      s: [['ガス封入', 5.5, [{ k: 'hit', p: 1.82, b: 1 }, { k: 'ail', a: 'burn', c: 0.75, d: 6 }], 'p22 c20 ct14%'], ['閃光点灯', 10, [{ k: 'hit', p: 1.65, a: 'round', r: 80, at: 'tgt' }, { k: 'ail', a: 'blind', c: 0.85, d: 5.5 }], 'p24 r15 ct13%'], ['全灯試験', 17, [{ k: 'hit', p: 4.95, a: 'all', r: 170, xa: 0.55, b: 2 }], 'p74 ct11% p88']],
      p: [['色温度', 'always', [{ k: 'st', s: 'vsail', v: 0.22 }, { k: 'st', s: 'int', v: 0.08 }]], ['焼き戻し', 'crit', [{ k: 'ail', a: 'burn', c: 0.5, d: 6 }], { cd: 1.5 }], ['変圧器', 'every', [{ k: 'up', s: 'int', v: 0.12, d: 12, to: 'self', m: 3 }], { v: 9 }]],
      x: ['手吹きの試作管', 'どの店にも合わなかった色で光る。夜道では一番目立つ。', 'hit', [{ k: 'ail', a: 'blind', c: 0.25, d: 4.5 }], { cd: 2 }] },
    hane: { n: 'ハネ', full: '補充屋のハネ', r: 2, t: 'm', role: 'heal', ride: 1, w: { hp: 1.0, atk: 0.75, def: 0.85, int: 1.25, res: 1.05, spd: 120, avd: 0.07, crt: 0.07 },
      story: '森の自販機すべてに冷たい飲み物を詰めて回る。どの機械が一番売れるか、耳の傾きだけで覚えている。',
      s: [['冷えた一本', 5, [{ k: 'heal', p: 1.65, by: 'int', to: 'low' }, { k: 'up', s: 'spd', v: 0.16, d: 6, to: 'low' }], 'v24 ct15% d1'], ['つり銭補充', 11, [{ k: 'heal', p: 1.38, by: 'int', to: 'team' }, { k: 'cure', to: 'team' }, { k: 'up', s: 'atk', v: 0.18, d: 7, to: 'team' }], 'v22 ct12% v5'], ['大特価セール', 17.5, [{ k: 'hit', p: 2.35, a: 'round', r: 86, at: 'tgt', b: 2 }, { k: 'heal', p: 1.6, by: 'int', to: 'team' }, { k: 'cool', v: 1.2, to: 'team' }], 'p36 v28 ct12%']],
      p: [['定時巡回', 'always', [{ k: 'st', s: 'spd', v: 0.08, to: 'team' }]], ['あたり付き', 'hit', [{ k: 'heal', p: 0.55, by: 'int', to: 'low' }], { c: 0.3, cd: 2 }], ['保冷バッグ', 'meet', [{ k: 'bar', p: 1.4, by: 'int', to: 'team', d: 10 }]]],
      x: ['鍵付き補充カバン', '一番下には、いつも自分用の温かい缶が一本入っている。', 'every', [{ k: 'heal', p: 0.75, by: 'int', to: 'team' }], { v: 9 }] },
    sen: { n: 'セン', full: '用心棒のセン', r: 3, t: 'p', role: 'atk', w: { hp: 0.95, atk: 1.4, def: 0.9, int: 0.6, res: 0.8, spd: 112, avd: 0.1, crt: 0.14 },
      story: '雇い主が三度替わっても、守る門は替えなかった。鞘に刻んだ傷は、抜かずに済んだ晩の数である。',
      s: [['鯉口', 5.5, [{ k: 'hit', p: 2.2, b: 1 }, { k: 'up', s: 'avd', v: 0.15, d: 4.5, to: 'self' }], 'p24 cr15 ct14%'], ['雨戸の外', 9, [{ k: 'hit', p: 1.11, n: 3, b: 1, xa: 0.3 }, { k: 'ail', a: 'bleed', c: 0.7, d: 6 }], 'p10 n1 ct15%'], ['三代目の門', 16, [{ k: 'hit', p: 7.41, cr: 0.3, xb: 0.6, b: 2 }], 'p119 xb30 ct11%']],
      p: [['寝ずの番', 'dodge', [{ k: 'hit', p: 1.6 }], { cd: 0.8 }], ['間合い', 'meet', [{ k: 'up', s: 'crt', v: 0.15, d: 8, to: 'self' }, { k: 'up', s: 'dmg', v: 0.2, d: 8, to: 'self' }]], ['一人で足りる', 'always', [{ k: 'st', s: 'solo', v: 0.25 }]]],
      x: ['鍔のない脇差', '門の内で抜いたことはない。外でも、まだ二度しかない。', 'crit', [{ k: 'up', s: 'dmg', v: 0.05, d: 10, to: 'self', m: 6 }]] },
    shigi: { n: 'シギ', full: '天気読みのシギ', r: 3, t: 'm', role: 'mag', ride: 1, w: { hp: 0.95, atk: 0.7, def: 0.85, int: 1.3, res: 1.1, spd: 106, avd: 0.06, crt: 0.08 },
      story: '明日の雨を言い当てて村を二つ救い、外して一つ流した。以来、空より先に川を見る。',
      s: [['西から曇る', 6.5, [{ k: 'hit', p: 1.71, a: 'round', r: 70, at: 'tgt' }, { k: 'down', s: 'atk', v: 0.15, d: 7, to: 'hit' }], 'p16 v5 ct12%'], ['夕立の前触れ', 12, [{ k: 'up', s: 'atk', v: 0.25, d: 9, to: 'team' }, { k: 'up', s: 'int', v: 0.25, d: 9, to: 'team' }], 'd1 v5 ct11%'], ['春の大風', 17.5, [{ k: 'hit', p: 1.4, n: 4, a: 'all', r: 170, b: 1 }, { k: 'ail', a: 'para', c: 0.4, d: 2.5 }, { k: 'up', s: 'spd', v: 0.15, d: 6.5, to: 'team' }], 'n1 c20 ct13%']],
      p: [['川の色', 'every', [{ k: 'cure', to: 'team' }, { k: 'heal', p: 0.7, by: 'int', to: 'team' }], { v: 14 }], ['雲の低い日', 'always', [{ k: 'st', s: 'dmg', v: 0.08, to: 'team' }]], ['傘いらず', 'always', [{ k: 'st', s: 'cut', v: 0.06, to: 'team' }]]],
      x: ['錆びない風見', '風のない日にも向きを変える。当たるのはそういう日だ。', 'meet', [{ k: 'cool', v: 4, to: 'team' }]] },
    penta: { n: 'ペンタ', full: '製氷番のペンタ', r: 3, t: 'm', role: 'def', w: { hp: 1.3, atk: 0.65, def: 1.2, int: 1.05, res: 1.3, spd: 94, avd: 0.03, crt: 0.05 },
      story: '氷柱の澄み具合で、その冬の冷え込みを記録している。溶けた氷は翌日の仕込み水にする。',
      s: [['氷壁仕立て', 6.5, [{ k: 'hit', p: 1.65, b: 1.5 }, { k: 'taunt', d: 5 }, { k: 'ail', a: 'freeze', c: 0.5, d: 2 }], 'p24 c20 ct12%'], ['二重断熱', 11.5, [{ k: 'bar', p: 2.1, by: 'int', to: 'team', d: 7.5 }, { k: 'up', s: 'res', v: 0.25, d: 8, to: 'team' }], 'v20 d1 ct12%'], ['大氷塊おろし', 18, [{ k: 'hit', p: 4.1, a: 'round', r: 92, b: 4 }, { k: 'ail', a: 'freeze', c: 0.75, d: 2.5 }, { k: 'down', s: 'spd', v: 0.25, d: 7, to: 'hit' }], 'p62 b2 ct12%']],
      p: [['厚着の心得', 'always', [{ k: 'st', s: 'cut', v: 0.08, to: 'team' }, { k: 'st', s: 'res', v: 0.16 }]], ['冷気返し', 'hurt', [{ k: 'ail', a: 'freeze', c: 0.2, d: 1.8 }, { k: 'down', s: 'spd', v: 0.18, d: 5, to: 'tgt' }], { cd: 2.5 }], ['保冷庫', 'low', [{ k: 'bar', p: 3.2, by: 'int', to: 'self', d: 8 }, { k: 'heal', p: 0.3, by: 'mhp', to: 'self' }], { v: 0.4, cd: 45 }]],
      x: ['角の立たない氷鋸', '切った断面が鏡のように光る。', 'every', [{ k: 'bar', p: 1.1, by: 'int', to: 'team', d: 7 }], { v: 12 }] },
    yurika: { n: 'ユリカ', full: '滑走路番のユリカ', r: 3, t: 'p', role: 'all', ride: 1, w: { hp: 0.95, atk: 1.25, def: 0.9, int: 0.8, res: 0.95, spd: 124, avd: 0.1, crt: 0.12 },
      story: '一度も飛行機が降りなかった滑走路を、海鳥と二人で毎日見回っている。風向きだけは今も正確だ。',
      s: [['低空誘導', 5.5, [{ k: 'hit', p: 1.88, a: 'line', r: 160, b: 2 }, { k: 'ail', a: 'blind', c: 0.55, d: 4.5 }], 'p24 b1 ct14%'], ['離陸許可', 11.5, [{ k: 'up', s: 'spd', v: 0.22, d: 8, to: 'team' }, { k: 'up', s: 'crt', v: 0.12, d: 8, to: 'team' }, { k: 'cool', v: 1.6, to: 'team' }], 'd1 v5 ct12%'], ['追い風急降下', 16.5, [{ k: 'hit', p: 1.38, n: 4, a: 'line', r: 195, b: 4 }, { k: 'strip', to: 'tgt' }], 'n1 b2 ct11%']],
      p: [['海風の目', 'always', [{ k: 'st', s: 'spd', v: 0.1, to: 'team' }, { k: 'st', s: 'avd', v: 0.08 }]], ['滑走路灯', 'meet', [{ k: 'up', s: 'spd', v: 0.25, d: 8, to: 'team' }]], ['風読み', 'dodge', [{ k: 'cool', v: 1.5, to: 'self' }, { k: 'up', s: 'crt', v: 0.15, d: 6, to: 'self' }], { cd: 2 }]],
      x: ['橙の誘導灯', '電池を抜いても、夕暮れになると薄く点く。', 'hit', [{ k: 'gauge', v: 0.9 }], { c: 0.35 }] },
    ame: { n: 'アメ', full: '飴細工のアメ', r: 3, t: 'm', role: 'heal', w: { hp: 1.05, atk: 0.65, def: 0.9, int: 1.35, res: 1.25, spd: 104, avd: 0.05, crt: 0.06 },
      story: '熱い水飴をハサミ一つで鳥にも魚にも仕立てる。客の顔を一度見れば、好みの甘さを外さない。',
      s: [['ひとさじ蜜', 5, [{ k: 'heal', p: 2.05, by: 'int', to: 'low' }, { k: 'bar', p: 1.15, by: 'int', to: 'low', d: 6 }], 'v28 ct16% v32'], ['砂糖掛け', 11.5, [{ k: 'regen', p: 0.55, by: 'int', to: 'team', d: 8 }, { k: 'bar', p: 1.45, by: 'int', to: 'team', d: 7 }, { k: 'cure', to: 'team' }], 'd1 v22 ct12%'], ['大鍋びらき', 18, [{ k: 'heal', p: 2.1, by: 'int', to: 'team' }, { k: 'up', s: 'atk', v: 0.2, d: 8, to: 'team' }, { k: 'up', s: 'int', v: 0.2, d: 8, to: 'team' }], 'v34 d1 ct12%']],
      p: [['おまけの一粒', 'always', [{ k: 'st', s: 'luck', v: 0.12, to: 'team' }, { k: 'st', s: 'heal', v: 0.15 }]], ['飴色見極め', 'every', [{ k: 'heal', p: 0.65, by: 'int', to: 'team' }], { v: 8 }], ['甘い香り', 'ally', [{ k: 'bar', p: 2.2, by: 'int', to: 'low', d: 7 }], { v: 0.4, cd: 16 }]],
      x: ['鍛冶打ちの握り鋏', '冷めかけた飴でも、この鋏だけは糸を引かずに切れる。', 'every', [{ k: 'up', s: 'luck', v: 0.08, d: 20, to: 'team' }, { k: 'heal', p: 0.9, by: 'int', to: 'low' }], { v: 10 }] },
    gonzo: { n: 'ゴンゾ', full: '取立てのゴンゾ', r: 4, t: 'p', role: 'atk', ride: 1, w: { hp: 1, atk: 1.45, def: 0.9, int: 0.6, res: 0.8, spd: 110, avd: 0.06, crt: 0.2 },
      story: '証文は破れば消えるが、貸した日の天気まで覚えている。最後の一軒を残して、借り手はみな払い終えた。',
      s: [['督促', 5.5, [{ k: 'hit', p: 2.36, b: 1 }, { k: 'down', s: 'def', v: 0.2, d: 7, to: 'hit' }], 'p28 v5 ct14%'], ['利息', 9, [{ k: 'hit', p: 0.9, n: 5, ls: 0.25, b: 2 }], 'n1 cr15 ct15%'], ['差し押さえ', 16, [{ k: 'hit', p: 8.89, xh: 1, b: 2 }, { k: 'strip', to: 'tgt' }], 'p148 cr20 ct11%']],
      p: [['貸した日の天気', 'always', [{ k: 'st', s: 'crd', v: 0.8 }]], ['端数は切らない', 'crit', [{ k: 'up', s: 'atk', v: 0.05, d: 10, to: 'self', m: 8 }]], ['夜分に失礼', 'meet', [{ k: 'up', s: 'crt', v: 0.3, d: 8, to: 'self' }]]],
      x: ['破れない証文', '宛名の所だけ、墨が乾いていない。', 'kill', [{ k: 'cool', v: 4, to: 'self' }, { k: 'up', s: 'crd', v: 0.2, d: 14, to: 'self', m: 5 }]] },
    natt: { n: 'ナット', full: '夜警のナット', r: 4, t: 'p', role: 'def', w: { hp: 1.35, atk: 0.95, def: 1.6, int: 0.6, res: 1.2, spd: 92, avd: 0.01, crt: 0.05 },
      story: '町の灯が落ちた夜から数えて四千百二十六夜。消えた灯の下にも、順路どおりに立つ。',
      s: [['順路', 6.5, [{ k: 'hit', p: 1.79, by: 'def', b: 2 }, { k: 'taunt', d: 5.5 }, { k: 'bar', p: 1.14, by: 'def', to: 'self', d: 7 }], 'p24 v20 ct12%'], ['灯入れ', 11.5, [{ k: 'bar', p: 2.16, by: 'def', to: 'team', d: 7.5 }, { k: 'up', s: 'crt', v: 0.1, d: 7.5, to: 'team' }], 'v20 d1 ct12%'], ['夜明けの点呼', 18, [{ k: 'hit', p: 4.41, by: 'def', a: 'round', r: 92, b: 4 }, { k: 'up', s: 'cut', v: 0.3, d: 5, to: 'team' }], 'p70 v5 ct13%']],
      p: [['ぜんまい', 'every', [{ k: 'up', s: 'def', v: 0.08, d: 40, to: 'self', m: 8 }], { v: 8 }], ['見回り', 'hurt', [{ k: 'hit', p: 1.3, by: 'def' }], { c: 0.35, cd: 1 }], ['消し忘れ', 'low', [{ k: 'stay', d: 4 }, { k: 'heal', p: 0.4, by: 'mhp', to: 'self' }], { v: 0.25, cd: 60 }]],
      x: ['順路の鍵束', '四十一本。合う錠前はもう一つも残っていない。', 'hurt', [{ k: 'bar', p: 0.5, by: 'def', to: 'low', d: 6 }], { c: 0.3, cd: 1.5 }] },
    hotaru: { n: 'ホタル', full: '提灯屋のホタル', r: 4, t: 'm', role: 'mag', w: { hp: 1.0, atk: 0.7, def: 0.9, int: 1.48, res: 1.2, spd: 104, avd: 0.06, crt: 0.1 },
      story: '竹ひごに和紙を貼るうち、灯りそのものが歩くようになった。路地の角ごとに、一晩ぶんの火を分けていく。',
      s: [['火移し', 5.5, [{ k: 'hit', p: 2.15, b: 1 }, { k: 'ail', a: 'burn', c: 0.9, d: 7 }, { k: 'ail', a: 'curse', c: 0.7, d: 7 }], 'p26 d1 ct14%'], ['宵の口', 10.5, [{ k: 'hit', p: 1.75, a: 'all', r: 165 }, { k: 'ail', a: 'sleep', c: 0.6, d: 3.5 }, { k: 'down', s: 'res', v: 0.22, d: 8, to: 'hit' }], 'p24 c20 ct13%'], ['送り提灯', 17, [{ k: 'hit', p: 6.1, a: 'round', r: 96, at: 'tgt', xk: 0.22, b: 2 }], 'p98 r18 ct11%']],
      p: [['油紙の芯', 'always', [{ k: 'st', s: 'ail', v: 0.2 }, { k: 'st', s: 'vsail', v: 0.22 }]], ['飛び火', 'kill', [{ k: 'ailr', a: 'burn', c: 0.85, d: 7, r: 90 }]], ['消えない種火', 'hit', [{ k: 'ail', a: 'curse', c: 0.22, d: 7 }], { cd: 2 }]],
      x: ['竹骨の弓張提灯', '雨に打たれても芯が濡れない。名入れの面は今も白紙だ。', 'every', [{ k: 'hit', p: 1.5, a: 'all', r: 160, xa: 0.35 }], { v: 10 }] },
    garo: { n: 'ガロ', full: '砂止め巡回のガロ', r: 4, t: 'p', role: 'all', ride: 1, w: { hp: 1.15, atk: 1.35, def: 1.05, int: 0.65, res: 0.95, spd: 114, avd: 0.06, crt: 0.13 },
      story: '太陽畑の鏡板から砂を払い続けて七年。砂嵐の翌日ほど、機嫌よく山を越える。',
      s: [['砂払い', 5.5, [{ k: 'hit', p: 2.1, b: 3 }, { k: 'strip', to: 'tgt' }], 'p26 b2 ct14%'], ['鏡面照り返し', 10, [{ k: 'hit', p: 1.95, a: 'round', r: 86, b: 3 }, { k: 'down', s: 'def', v: 0.25, d: 8, to: 'hit' }, { k: 'down', s: 'res', v: 0.25, d: 8, to: 'hit' }], 'p28 v5 ct13%'], ['全線踏破', 17, [{ k: 'hit', p: 6.8, a: 'line', r: 200, xb: 0.55, ls: 0.2, b: 6 }], 'p110 b3 ct11%']],
      p: [['砂塵慣れ', 'always', [{ k: 'st', s: 'brk', v: 0.24 }, { k: 'st', s: 'bbrk', v: 0.2 }]], ['蓄電満タン', 'brk', [{ k: 'up', s: 'atk', v: 0.22, d: 10, to: 'team' }, { k: 'cool', v: 3, to: 'self' }]], ['予備燃料', 'kill', [{ k: 'heal', p: 0.15, by: 'mhp', to: 'self' }]]],
      x: ['砂傷の防塵眼鏡', '傷だらけなのに、砂嵐の中でも三キロ先の杭が見える。', 'hit', [{ k: 'gauge', v: 1.2 }], { c: 0.4 }] },
    mori: { n: 'モリ', full: '苗床番のモリ', r: 4, t: 'm', role: 'heal', w: { hp: 1.1, atk: 0.65, def: 0.95, int: 1.38, res: 1.3, spd: 102, avd: 0.04, crt: 0.06 },
      story: '出発の決まらない温室ドームで、七百種の苗を植え替え続けている。水をやる順番は、芽の出た順だ。',
      s: [['朝の水やり', 5.5, [{ k: 'heal', p: 2.35, by: 'int', to: 'low' }, { k: 'cure', to: 'low' }], 'v30 ct15% v36'], ['胞子よけ散布', 11, [{ k: 'hit', p: 1.55, a: 'all', r: 165 }, { k: 'ail', a: 'poison', c: 0.85, d: 8 }, { k: 'regen', p: 0.52, by: 'int', to: 'team', d: 8 }], 'd1 v22 ct12%'], ['植え替えの時', 19.5, [{ k: 'rise', p: 0.45 }, { k: 'heal', p: 2.25, by: 'int', to: 'team' }, { k: 'cure', to: 'team' }], 'v36 ct11% v50']],
      p: [['挿し木', 'ally', [{ k: 'heal', p: 2.2, by: 'int', to: 'low' }, { k: 'regen', p: 0.45, by: 'int', to: 'low', d: 6 }], { v: 0.35, cd: 18 }], ['温室の湿気', 'always', [{ k: 'st', s: 'hp', v: 0.1, to: 'team' }, { k: 'st', s: 'res', v: 0.1, to: 'team' }]], ['肥料分け', 'every', [{ k: 'up', s: 'dmg', v: 0.12, d: 8, to: 'team' }], { v: 12 }]],
      x: ['銅の如雨露口', 'どんなに強く握っても、芽を痛めない細かさで水が落ちる。', 'every', [{ k: 'heal', p: 0.85, by: 'int', to: 'team' }], { v: 8 }] },
    miko: { n: 'ミコト', full: '鐘つきのミコト', r: 5, t: 'm', role: 'heal', w: { hp: 1.1, atk: 0.7, def: 1, int: 1.45, res: 1.35, spd: 104, avd: 0.05, crt: 0.08 },
      story: '鐘は時を告げるものではなく、帰る道を教えるものだと先代は言った。霧の出る暮れ方、ひとつだけ余分に撞く。',
      s: [['暮れの一打', 5, [{ k: 'heal', p: 2.67, by: 'int', to: 'low' }, { k: 'up', s: 'cut', v: 0.15, d: 5.5, to: 'low' }], 'v30 ct17% v40'], ['余分の鐘', 11, [{ k: 'heal', p: 1.65, by: 'int', to: 'team' }, { k: 'cure', to: 'team' }, { k: 'up', s: 'res', v: 0.25, d: 7.5, to: 'team' }], 'v25 ct12% d1'], ['霧の晴れる所', 20, [{ k: 'rise', p: 0.5 }, { k: 'heal', p: 2.56, by: 'int', to: 'team' }, { k: 'bar', p: 1.67, by: 'int', to: 'team', d: 6 }], 'v40 ct11% v60']],
      p: [['先代の教え', 'ally', [{ k: 'heal', p: 2.6, by: 'int', to: 'low' }], { v: 0.3, cd: 18 }], ['余韻', 'every', [{ k: 'heal', p: 0.7, by: 'int', to: 'team' }], { v: 6 }], ['帰る道', 'always', [{ k: 'st', s: 'hp', v: 0.1, to: 'team' }]]],
      x: ['縁の欠けた釣鐘', '欠けた所から、いちばん遠くまで音が届く。', 'every', [{ k: 'up', s: 'dmg', v: 0.12, d: 8, to: 'team' }, { k: 'heal', p: 1, by: 'int', to: 'team' }], { v: 12 }] },
    baz: { n: 'バズ', full: '墓守のバズ', r: 5, t: 'm', role: 'mag', w: { hp: 1.05, atk: 0.8, def: 0.95, int: 1.5, res: 1.2, spd: 100, avd: 0.05, crt: 0.1 },
      story: '名の彫られていない石が二十七。雨の日は傘を持たず、端から順に、呼ばれるはずだった名を考えて歩く。',
      s: [['無銘の石', 5.5, [{ k: 'hit', p: 2.2, b: 1 }, { k: 'ail', a: 'curse', c: 1, d: 8.5 }], 'p24 d1 ct14%'], ['二十七基', 10, [{ k: 'hit', p: 0.6, n: 3, a: 'all', r: 160 }, { k: 'down', s: 'def', v: 0.25, d: 9, to: 'hit' }, { k: 'down', s: 'res', v: 0.25, d: 9, to: 'hit' }, { k: 'ail', a: 'poison', c: 0.8, d: 7.5 }], 'v5 n1 ct13%'], ['呼ばれなかった名', 17, [{ k: 'hit', p: 6.45, a: 'round', r: 90, at: 'tgt', xk: 0.2, b: 2 }], 'p117 r20 ct10%']],
      p: [['湿った土', 'hit', [{ k: 'ail', a: 'poison', c: 0.25, d: 8 }]], ['供え物', 'kill', [{ k: 'ailr', a: 'curse', c: 0.7, d: 8, r: 80 }]], ['雨の日の順路', 'always', [{ k: 'st', s: 'ail', v: 0.2 }, { k: 'st', s: 'vsail', v: 0.2 }]]],
      x: ['彫りかけの石碑', '最後の一画だけが、三十年空いている。', 'every', [{ k: 'hit', p: 1.6, a: 'all', r: 160, xk: 0.25 }], { v: 9 }] },
    sera: { n: 'セラ', full: '窯番のセラ', r: 5, t: 'm', role: 'def', w: { hp: 1.35, atk: 0.65, def: 1.25, int: 1.25, res: 1.35, spd: 96, avd: 0.02, crt: 0.05 },
      story: '本焼きの窯から出てきた磁器の人形。ひびが入るたび、自分で漆と金粉を詰めて座り直す。',
      s: [['釉薬がけ', 6.5, [{ k: 'hit', p: 1.95, b: 2 }, { k: 'taunt', d: 6 }, { k: 'bar', p: 1.35, by: 'int', to: 'self', d: 7 }], 'p28 v20 ct12%'], ['金継ぎの盾', 11.5, [{ k: 'bar', p: 2.55, by: 'int', to: 'team', d: 8 }, { k: 'up', s: 'def', v: 0.25, d: 8, to: 'team' }, { k: 'up', s: 'res', v: 0.25, d: 8, to: 'team' }], 'v25 d1 ct12%'], ['本焼き窯閉じ', 18, [{ k: 'hit', p: 5.1, a: 'round', r: 98, b: 4 }, { k: 'ail', a: 'burn', c: 1, d: 8 }, { k: 'up', s: 'cut', v: 0.32, d: 6, to: 'team' }], 'p82 v5 ct12%']],
      p: [['貫入の守り', 'always', [{ k: 'st', s: 'def', v: 0.12, to: 'team' }, { k: 'st', s: 'res', v: 0.12, to: 'team' }]], ['窯の余熱', 'hurt', [{ k: 'hit', p: 1.15 }, { k: 'ail', a: 'burn', c: 0.45, d: 6 }], { c: 0.35, cd: 1.5 }], ['二度目の本焼き', 'low', [{ k: 'stay', d: 4.5 }, { k: 'bar', p: 3.4, by: 'int', to: 'self', d: 8 }], { v: 0.25, cd: 55 }]],
      x: ['呉須の絵筆', '描いた線だけは、千度の火を通しても滲まない。', 'hurt', [{ k: 'bar', p: 0.7, by: 'int', to: 'team', d: 6 }], { c: 0.28, cd: 3 }] },
    kagari: { n: 'カガリ', full: '映写技師のカガリ', r: 5, t: 'p', role: 'atk', w: { hp: 0.95, atk: 1.58, def: 0.85, int: 0.7, res: 0.9, spd: 116, avd: 0.09, crt: 0.2 },
      story: '閉館した映画館の映写室で、最後の一巻だけを毎晩かけている。フィルムの継ぎ目は指の腹で覚えた。',
      s: [['コマ送り', 5, [{ k: 'hit', p: 1.25, n: 2, pen: 0.25, cr: 0.2, b: 1 }], 'p14 n1 ct15%'], ['アーク灯照射', 9.5, [{ k: 'hit', p: 2.35, a: 'line', r: 195, pen: 0.3, b: 2 }, { k: 'ail', a: 'blind', c: 0.9, d: 6 }], 'p34 cr15 ct13%'], ['最終巻', 16.5, [{ k: 'hit', p: 9.8, pen: 0.4, xh: 0.9, cr: 0.25, b: 3 }], 'p165 cr20 ct11%']],
      p: [['一秒二十四コマ', 'always', [{ k: 'st', s: 'crt', v: 0.12 }, { k: 'st', s: 'crd', v: 0.75 }]], ['ピント合わせ', 'crit', [{ k: 'up', s: 'dmg', v: 0.06, d: 10, to: 'self', m: 7 }]], ['巻き戻し', 'kill', [{ k: 'cool', v: 4, to: 'self' }, { k: 'up', s: 'spd', v: 0.2, d: 8, to: 'self' }]]],
      x: ['油の染みた接合器', '切れたフィルムを繋ぐたび、ほんの一コマだけ別の夜が混じる。', 'crit', [{ k: 'hit', p: 1.2, pen: 0.35 }], { c: 0.35, cd: 1 }] },
    shio: { n: 'シオ', full: '潮目測りのシオ', r: 5, t: 'p', role: 'all', w: { hp: 1.2, atk: 1.35, def: 1.25, int: 0.75, res: 1.05, spd: 104, avd: 0.04, crt: 0.12 },
      story: '潮力発電の羽根を水中で溶接している。満ち潮の刻限になると、時計を見ずに作業を切り上げる。',
      s: [['水中アーク', 5.5, [{ k: 'hit', p: 2.15, b: 2 }, { k: 'ail', a: 'para', c: 0.55, d: 2.5 }], 'p26 b1 ct14%'], ['圧力調整', 10.5, [{ k: 'hit', p: 2.05, a: 'round', r: 90, b: 2 }, { k: 'down', s: 'atk', v: 0.22, d: 8, to: 'hit' }, { k: 'down', s: 'def', v: 0.22, d: 8, to: 'hit' }, { k: 'strip', to: 'tgt' }], 'p28 v5 ct13%'], ['大潮解放', 17.5, [{ k: 'hit', p: 6.4, a: 'all', r: 185, b: 4 }, { k: 'cool', v: 2, to: 'team' }], 'p105 b2 ct12%']],
      p: [['耐圧服', 'always', [{ k: 'st', s: 'def', v: 0.18 }, { k: 'st', s: 'atk', v: 0.14 }]], ['満ち潮', 'every', [{ k: 'up', s: 'atk', v: 0.15, d: 9, to: 'team' }, { k: 'up', s: 'def', v: 0.15, d: 9, to: 'team' }], { v: 12 }], ['溶接の火花', 'brk', [{ k: 'hit', p: 2.4, a: 'round', r: 80 }], { cd: 3 }]],
      x: ['塩噛みの兜留め具', '塩水を三十年浴びても、ねじ山ひとつ潰れていない。', 'every', [{ k: 'cool', v: 1.5, to: 'team' }, { k: 'up', s: 'dmg', v: 0.1, d: 8, to: 'team' }], { v: 12 }] },
    amane: { n: 'アマネ', full: '日招きのアマネ', r: 6, t: 'm', role: 'mag', w: { hp: 1, atk: 0.8, def: 0.95, int: 1.7, res: 1.2, spd: 104, avd: 0.05, crt: 0.12 },
      story: '日の昇らない朝が七日続いた年、山頂で火を焚き、空のほうを待たせた者がいる。八日目の光は、その焚き火の色をしていた。',
      s: [['焚きつけ', 5.5, [{ k: 'hit', p: 2.67, a: 'round', r: 70, at: 'tgt', b: 1 }, { k: 'ail', a: 'burn', c: 1, d: 7 }], 'p31 r15 ct14%'], ['七日目', 11, [{ k: 'up', s: 'int', v: 0.4, d: 9, to: 'self' }, { k: 'up', s: 'dmg', v: 0.2, d: 9, to: 'team' }, { k: 'cool', v: 2.1, to: 'self' }], 'v5 d1 ct12%'], ['八日目の光', 17.5, [{ k: 'hit', p: 12.83, a: 'all', r: 190, pen: 0.3, b: 5 }], 'p233 b3 ct13%']],
      p: [['山頂の火', 'always', [{ k: 'st', s: 'int', v: 0.2 }]], ['長い朝', 'every', [{ k: 'hit', p: 4.2, a: 'all', r: 170, b: 1 }], { v: 15 }], ['待たせた空', 'brk', [{ k: 'cool', v: 8, to: 'self' }]]],
      x: ['煤けた銅鏡', '磨いた者はいない。朝が来るたび、一枚ずつ煤が落ちる。', 'every', [{ k: 'up', s: 'int', v: 0.1, d: 40, to: 'self', m: 6 }, { k: 'up', s: 'dmg', v: 0.04, d: 40, to: 'team', m: 6 }], { v: 7 }] },
    karo: { n: 'カロ', full: '古物商のカロ', r: 6, t: 'm', role: 'all', w: { hp: 1.05, atk: 1.25, def: 1, int: 1.4, res: 1.1, spd: 114, avd: 0.08, crt: 0.12 },
      story: '値の付かない品だけを棚に残し、百年、店を閉めたことがない。売り物の時計はどれも違う時刻を指すが、客が入る時だけ、そろって同じ刻を打つ。',
      s: [['値札', 5.5, [{ k: 'hit', p: 2.36, b: 2 }, { k: 'down', s: 'cut', v: 0.2, d: 8.5, to: 'hit' }], 'p28 v5 ct14%'], ['棚卸し', 12, [{ k: 'cool', v: 2, to: 'team' }, { k: 'up', s: 'spd', v: 0.2, d: 7.5, to: 'team' }, { k: 'up', s: 'atk', v: 0.2, d: 7.5, to: 'team' }, { k: 'up', s: 'int', v: 0.2, d: 7.5, to: 'team' }], 'd1 v5 ct17%'], ['同じ刻を打つ', 18, [{ k: 'ail', a: 'stun', c: 1, d: 2.5, to: 'all' }, { k: 'hit', p: 1.86, n: 5, a: 'all', r: 190, b: 2 }], 'n1 p34 ct12%']],
      p: [['百年の帳簿', 'always', [{ k: 'st', s: 'crt', v: 0.06, to: 'team' }, { k: 'st', s: 'crd', v: 0.4, to: 'team' }]], ['客の入る時', 'meet', [{ k: 'cool', v: 5, to: 'team' }]], ['値の付かない品', 'every', [{ k: 'bar', p: 2, by: 'int', to: 'team', d: 12 }, { k: 'cure', to: 'team' }], { v: 20 }]],
      x: ['止まったままの懐中時計', '蓋の裏に、まだ来ていない日付が彫ってある。', 'every', [{ k: 'cool', v: 2, to: 'team' }], { v: 11 }] },
    reiji: { n: 'レイジ', full: '環状試走のレイジ', r: 6, t: 'p', role: 'def', ride: 1, w: { hp: 1.45, atk: 1.0, def: 1.72, int: 0.65, res: 1.32, spd: 114, avd: 0.05, crt: 0.08 },
      story: '環状高架の継ぎ目を走って確かめる試走技師。路面が千分の一だけ沈んだ場所も、尻の振動で言い当てる。',
      s: [['路肩封鎖', 6, [{ k: 'hit', p: 2.25, by: 'def', b: 2.5 }, { k: 'taunt', d: 6 }, { k: 'bar', p: 1.5, by: 'def', to: 'self', d: 7 }], 'p32 v22 ct13%'], ['防風カウル', 11.5, [{ k: 'bar', p: 2.85, by: 'def', to: 'team', d: 8 }, { k: 'up', s: 'cut', v: 0.22, d: 8, to: 'team' }, { k: 'up', s: 'spd', v: 0.18, d: 8, to: 'team' }], 'v25 d1 ct12%'], ['フルバンク突破', 17.5, [{ k: 'hit', p: 6.4, by: 'def', a: 'line', r: 205, b: 5 }, { k: 'ail', a: 'stun', c: 0.9, d: 2.2 }], 'p110 b3 ct12%']],
      p: [['先導車', 'always', [{ k: 'st', s: 'cut', v: 0.1, to: 'team' }, { k: 'st', s: 'def', v: 0.2 }]], ['衝撃吸収', 'hurt', [{ k: 'hit', p: 1.65, by: 'def' }, { k: 'up', s: 'def', v: 0.06, d: 20, to: 'self', m: 6 }], { c: 0.4, cd: 1 }], ['非常制動', 'low', [{ k: 'stay', d: 5 }, { k: 'heal', p: 0.45, by: 'mhp', to: 'self' }], { v: 0.25, cd: 55 }]],
      x: ['環状線の距離計', '九十九万キロを超えた晩から、桁が増えずに回り続けている。', 'every', [{ k: 'bar', p: 1.35, by: 'def', to: 'team', d: 8 }], { v: 10 }] },
    tsuki: { n: 'ツキ', full: '月面測量のツキ', r: 6, t: 'p', role: 'atk', w: { hp: 1.0, atk: 1.72, def: 0.95, int: 0.7, res: 1.05, spd: 118, avd: 0.08, crt: 0.22 },
      story: '月の裏側まで測量杭を打ち続けている船外技師。足跡の番号が一万を超えたので、次は小石に振っている。',
      s: [['標点打ち', 5, [{ k: 'hit', p: 1.48, n: 2, pen: 0.3, b: 2 }, { k: 'ail', a: 'bleed', c: 0.8, d: 7 }], 'p18 n1 ct15%'], ['重力補正', 10, [{ k: 'up', s: 'atk', v: 0.35, d: 9, to: 'self' }, { k: 'up', s: 'crd', v: 0.5, d: 9, to: 'self' }, { k: 'hit', p: 2.6, b: 4 }], 'p36 v5 ct13%'], ['軌道測距', 17, [{ k: 'hit', p: 2.45, n: 5, pen: 0.4, xb: 0.65, b: 4 }], 'n1 p42 ct12%']],
      p: [['真空の照準', 'always', [{ k: 'st', s: 'atk', v: 0.2 }, { k: 'st', s: 'solo', v: 0.3 }]], ['反射板', 'crit', [{ k: 'cool', v: 0.8, to: 'self' }, { k: 'up', s: 'atk', v: 0.05, d: 12, to: 'self', m: 8 }], { cd: 0.8 }], ['静かな歩幅', 'brk', [{ k: 'hit', p: 3.4, pen: 0.35 }], { cd: 2 }]],
      x: ['金箔巻きの測量杭', '地球の方へ傾けて打つと、影の長さが一ミリも狂わない。', 'crit', [{ k: 'up', s: 'dmg', v: 0.06, d: 14, to: 'self', m: 8 }]] },
    miri: { n: 'ミリ', full: '製図番のミリ', r: 6, t: 'm', role: 'heal', w: { hp: 1.15, atk: 0.7, def: 1.05, int: 1.58, res: 1.45, spd: 110, avd: 0.06, crt: 0.08 },
      story: '白紙の区画に建つはずの街を、一ミリ単位で引き直している製図機。線を消すのは、住む人の声が変わった時だけだ。',
      s: [['補正線', 5, [{ k: 'heal', p: 2.95, by: 'int', to: 'low' }, { k: 'bar', p: 1.4, by: 'int', to: 'low', d: 6.5 }, { k: 'cure', to: 'low' }], 'v35 ct16% v45'], ['基準点合わせ', 11.5, [{ k: 'heal', p: 1.85, by: 'int', to: 'team' }, { k: 'cool', v: 2.2, to: 'team' }, { k: 'up', s: 'atk', v: 0.25, d: 8.5, to: 'team' }, { k: 'up', s: 'int', v: 0.25, d: 8.5, to: 'team' }], 'v25 d1 ct12%'], ['青写真展開', 19.5, [{ k: 'rise', p: 0.6 }, { k: 'heal', p: 2.85, by: 'int', to: 'team' }, { k: 'bar', p: 2.1, by: 'int', to: 'team', d: 8 }, { k: 'cure', to: 'team' }], 'v45 ct11% v65']],
      p: [['誤差ゼロ', 'always', [{ k: 'st', s: 'cdr', v: 0.06, to: 'team' }, { k: 'st', s: 'hp', v: 0.12, to: 'team' }]], ['予備図面', 'ally', [{ k: 'heal', p: 2.8, by: 'int', to: 'low' }, { k: 'bar', p: 1.8, by: 'int', to: 'low', d: 7 }], { v: 0.35, cd: 16 }], ['清書', 'every', [{ k: 'heal', p: 0.9, by: 'int', to: 'team' }], { v: 6 }]],
      x: ['真鍮の分度器', 'どの角度で置いても、街の真ん中だけは水平に取れる。', 'every', [{ k: 'cool', v: 1.8, to: 'team' }, { k: 'up', s: 'dmg', v: 0.14, d: 9, to: 'team' }], { v: 11 }] }
  };
  D.HERO = Object.keys(H);

  /* 敵。w:能力の配分 weak:弱点 hard:効きにくい区分 g:盾 far:遠くから攻める距離 a:技 [名前, CT秒, 効果] */
  D.foes = {
    tsurisen: { n: '釣銭食い', w: { hp: 1.05, atk: 1, def: 1, res: 0.8 }, spd: 96, weak: ['blunt', 'art'], hard: ['cut'], g: 5, t: 'p', a: [['がま口', 9, [{ k: 'hit', p: 1.8 }, { k: 'heal', p: 0.12, by: 'mhp', to: 'self' }]]], note: '落とした小銭のそばで口を開けて待つ。腹の中は両替が済んでいる。' },
    inoshishi: { n: '薪割り', w: { hp: 1.15, atk: 1.15, def: 0.9, res: 0.7 }, spd: 104, weak: ['pierce', 'shot'], hard: ['blunt'], g: 5, t: 'p', a: [['縦割り', 10, [{ k: 'hit', p: 2.2, a: 'line', r: 80 }]]], note: '牙の跡のある薪は火付きがいい。山の者はそれを拾って冬を越す。' },
    kasa: { n: '傘貸し', w: { hp: 0.95, atk: 0.9, def: 0.8, res: 1.15 }, spd: 100, weak: ['cut', 'shot'], hard: ['art'], g: 4, t: 'm', a: [['にわか雨', 11, [{ k: 'hit', p: 1.3, a: 'round', r: 62 }, { k: 'ail', a: 'poison', c: 0.5, d: 6 }]]], note: '雨の日に傘を差し出す。返しに行くと、もう一本持たされる。' },
    kama: { n: '湯沸かし番', w: { hp: 1.1, atk: 1.05, def: 1.25, res: 0.75 }, spd: 88, weak: ['blunt', 'art'], hard: ['pierce'], g: 6, t: 'm', a: [['吹きこぼれ', 10, [{ k: 'hit', p: 1.5, a: 'round', r: 58 }, { k: 'ail', a: 'burn', c: 0.6, d: 6 }]]], note: '火を絶やすと怒る。茶を頼むと、少しだけ機嫌が直る。' },
    akari: { n: '灯り盗み', w: { hp: 0.85, atk: 1.1, def: 0.75, res: 1 }, spd: 118, weak: ['shot', 'cut'], hard: [], g: 4, t: 'm', a: [['吹き消し', 9, [{ k: 'hit', p: 1.4 }, { k: 'ail', a: 'blind', c: 0.6, d: 5 }]]], note: '街灯の火だけを狙う。盗んだ灯りで本を読んでいるらしい。' },
    sokosarai: { n: '底さらい', w: { hp: 1.1, atk: 1, def: 1.1, res: 0.9 }, spd: 92, weak: ['art', 'pierce'], hard: ['cut'], g: 6, t: 'p', a: [['網打ち', 11, [{ k: 'hit', p: 1.4, a: 'round', r: 60 }, { k: 'down', s: 'spd', v: 0.25, d: 6, to: 'hit' }]]], note: '沈んだ物を拾って磨く。持ち主が来ても、目を合わせない。' },
    karakaburi: { n: '殻かぶり', w: { hp: 1, atk: 0.95, def: 1.35, res: 1 }, spd: 86, weak: ['blunt', 'pierce'], hard: ['shot', 'cut'], g: 7, t: 'p', a: [['殻ごもり', 12, [{ k: 'up', s: 'cut', v: 0.35, d: 6, to: 'self' }, { k: 'hit', p: 1.6 }]]], note: '気に入った殻があると、三日でも順番を待つ。' },
    michi: { n: '道しるべ', w: { hp: 1.25, atk: 0.9, def: 1.2, res: 0.8 }, spd: 84, weak: ['blunt', 'art'], hard: ['cut'], g: 6, t: 'p', a: [['行き止まり', 11, [{ k: 'hit', p: 1.7 }, { k: 'ail', a: 'stun', c: 0.35, d: 1.5 }]]], note: '指す方へ歩くと、同じ石にまた会う。三度目には向きを変えてくれる。' },
    kaisatsu: { n: '改札守り', w: { hp: 1.15, atk: 0.95, def: 1.2, res: 0.95 }, spd: 90, weak: ['blunt', 'art'], hard: ['pierce'], g: 6, t: 'p', a: [['扉しめ', 10, [{ k: 'hit', p: 1.7 }, { k: 'ail', a: 'stun', c: 0.35, d: 1.5 }]]], note: '切符を見せると通してくれる。どこの切符でもいいらしい。' },
    suikomi: { n: '吸い込み番', w: { hp: 1.05, atk: 0.95, def: 1.05, res: 0.9 }, spd: 100, weak: ['pierce', 'cut'], hard: ['blunt'], g: 5, t: 'p', a: [['強めに吸う', 10, [{ k: 'hit', p: 1.3, a: 'round', r: 58 }, { k: 'down', s: 'def', v: 0.18, d: 7, to: 'hit' }]]], note: '朝の掃除だけを任された。朝が終わったとは、誰も教えていない。' },
    hatameki: { n: 'はためき', w: { hp: 0.9, atk: 1.05, def: 0.75, res: 1.05 }, spd: 116, weak: ['shot', 'cut'], hard: ['blunt'], g: 4, t: 'p', a: [['突風干し', 9, [{ k: 'hit', p: 1.2, a: 'line', r: 84 }, { k: 'down', s: 'atk', v: 0.12, d: 7, to: 'hit' }]]], note: '干したまま忘れられた敷布が、風の向きを覚えた。' },
    kyakuhiki: { n: '客引き看板', w: { hp: 1.05, atk: 1, def: 1.1, res: 0.85 }, spd: 96, weak: ['cut', 'art'], hard: [], g: 5, t: 'm', a: [['本日かぎり', 11, [{ k: 'up', s: 'atk', v: 0.2, d: 8, to: 'team' }, { k: 'hit', p: 1.3 }]]], note: '店はもう無いが、割引率だけは毎日変わる。' },
    okihai: { n: '置き配', w: { hp: 0.9, atk: 1.1, def: 0.85, res: 0.9 }, spd: 114, weak: ['shot', 'pierce'], hard: ['blunt'], g: 4, t: 'p', far: 96, a: [['玄関先に失礼', 10, [{ k: 'hit', p: 1.6, a: 'round', r: 56 }]]], note: '宛先が消えた荷物を、毎晩いちばん近い人に届けにいく。' },
    kantsubushi: { n: '缶つぶし', w: { hp: 1.2, atk: 1.15, def: 1.3, res: 0.7 }, spd: 84, weak: ['art', 'shot'], hard: ['cut', 'blunt'], g: 7, t: 'p', a: [['ひと握り', 11, [{ k: 'hit', p: 2.3, b: 1 }]]], note: '缶なら何でもつぶす。乗用車も、大きめの缶だと思っている。' },
    makijaku: { n: '巻き尺', w: { hp: 1, atk: 1.1, def: 0.95, res: 0.9 }, spd: 106, weak: ['cut', 'blunt'], hard: ['pierce'], g: 5, t: 'p', a: [['採寸', 10, [{ k: 'hit', p: 1.9, a: 'line', r: 92 }]]], note: '何かを建てる予定だった場所を、端から端まで測り続けている。' },
    toriniga: { n: '撮り逃げ', w: { hp: 0.85, atk: 1.1, def: 0.8, res: 1.1 }, spd: 112, weak: ['blunt', 'cut'], hard: ['art'], g: 4, t: 'm', far: 104, a: [['まぶしい一枚', 10, [{ k: 'hit', p: 1.4 }, { k: 'ail', a: 'blind', c: 0.6, d: 5 }]]], note: '写真は渡してくれる。写っているのは、いつも昨日の景色。' },
    kurage: { n: '延長くらげ', w: { hp: 1, atk: 1, def: 0.8, res: 1.25 }, spd: 94, weak: ['cut', 'pierce'], hard: ['art'], g: 5, t: 'm', a: [['たこ足', 11, [{ k: 'hit', p: 0.6, n: 2, a: 'round', r: 60 }, { k: 'ail', a: 'para', c: 0.35, d: 2 }]]], note: '差し込み口を探して漂う。先に別の海月が差さっていることが多い。' },
    shakoneko: { n: '車庫ねずみ', w: { hp: 1.05, atk: 1.05, def: 1.05, res: 0.85 }, spd: 120, weak: ['blunt', 'shot'], hard: ['cut'], g: 5, t: 'p', a: [['折り返し運転', 9, [{ k: 'hit', p: 1.7, a: 'line', r: 88 }]]], note: '路面電車の子ども、と呼ばれている。実際は部品の寄せ集め。' },
    yofukashi: { n: '夜ふかしラジオ', w: { hp: 0.95, atk: 0.9, def: 0.9, res: 1.2 }, spd: 98, weak: ['pierce', 'blunt'], hard: [], g: 5, t: 'm', far: 90, a: [['おたより', 12, [{ k: 'heal', p: 0.1, by: 'mhp', to: 'low' }, { k: 'hit', p: 1.2 }]]], note: '放送局は昼に寝ている。夜は一人で全部の役をやる。' },
    hachiro: { n: '楽長ハチロウ', boss: 1, w: { hp: 1, atk: 1, def: 0.95, res: 1.05 }, spd: 104, weak: ['cut', 'pierce'], hard: ['blunt'], g: 40, t: 'm', a: [['八拍子', 8, [{ k: 'hit', p: 0.7, n: 4, a: 'round', r: 92 }]], ['転調', 17, [{ k: 'down', s: 'spd', v: 0.25, d: 8, to: 'all' }, { k: 'ail', a: 'seal', c: 0.35, d: 4, to: 'all' }]], ['終楽章', 34, [{ k: 'hit', p: 1.1, n: 6, a: 'all', r: 200 }]]], note: '譜面は読まない。楽団員が全員逃げた夜も、最後まで振り切った。' },
    douran: { n: '鐘呑みドウラン', boss: 1, w: { hp: 1.15, atk: 0.95, def: 1.15, res: 1 }, spd: 90, weak: ['blunt', 'shot'], hard: ['cut'], g: 48, t: 'p', a: [['呑んだ鐘', 9, [{ k: 'hit', p: 1.7, a: 'round', r: 84 }, { k: 'ail', a: 'stun', c: 0.3, d: 1.5 }]], ['腹鳴り', 18, [{ k: 'bar', p: 0.06, by: 'mhp', to: 'self', d: 14 }, { k: 'up', s: 'atk', v: 0.2, d: 14, to: 'self' }]], ['百八つめ', 36, [{ k: 'hit', p: 3.6, a: 'all', r: 200 }]]], note: '腹の中で鐘が鳴るたびに、少しだけ起きる。寺は七つ静かになった。' },
    raigou: { n: '縄張り主ライゴウ', boss: 1, w: { hp: 0.95, atk: 1.15, def: 0.95, res: 0.9 }, spd: 116, weak: ['pierce', 'art'], hard: ['shot'], g: 38, t: 'p', a: [['爪あと', 7, [{ k: 'hit', p: 1.3, n: 2 }, { k: 'ail', a: 'bleed', c: 0.7, d: 8 }]], ['縄張りの声', 18, [{ k: 'up', s: 'atk', v: 0.25, d: 12, to: 'self' }, { k: 'down', s: 'atk', v: 0.15, d: 8, to: 'all' }]], ['見回りの終わり', 32, [{ k: 'hit', p: 1.7, n: 3, a: 'line', r: 190 }]]], note: '縄張りは一晩で一周する。境目の木には、去年より高い所に爪あとがある。' },
    veruda: { n: '留守番のヴェルダ', boss: 1, w: { hp: 0.95, atk: 1.1, def: 0.9, res: 1.2 }, spd: 108, weak: ['shot', 'blunt'], hard: ['art'], g: 40, t: 'm', a: [['戸締まり', 8, [{ k: 'hit', p: 1.8 }, { k: 'ail', a: 'curse', c: 0.6, d: 8 }]], ['客間の支度', 20, [{ k: 'heal', p: 0.05, by: 'mhp', to: 'self' }, { k: 'ail', a: 'sleep', c: 0.3, d: 4, to: 'all' }]], ['主の帰る夜', 35, [{ k: 'hit', p: 3.4, a: 'all', r: 200 }, { k: 'down', s: 'res', v: 0.2, d: 10, to: 'all' }]]], note: '主の帰りを待って客を断り続けている。主の名は、誰の記録にもない。' },
    gantetsu: { n: '止まらずのガンテツ', boss: 1, w: { hp: 1.1, atk: 1.1, def: 1.25, res: 0.8 }, spd: 92, weak: ['art', 'blunt'], hard: ['cut', 'pierce'], g: 52, t: 'p', a: [['空ぶかし', 9, [{ k: 'hit', p: 1.5, a: 'round', r: 86 }, { k: 'ail', a: 'burn', c: 0.7, d: 8 }]], ['石炭くべ', 16, [{ k: 'up', s: 'spd', v: 0.2, d: 14, to: 'self' }, { k: 'up', s: 'atk', v: 0.15, d: 14, to: 'self' }]], ['通過列車', 34, [{ k: 'hit', p: 4, a: 'line', r: 220 }]]], note: '終点に着くと行き先の札だけを替えて、また走り出す。' },
    yuranagi: { n: '拾い主ユラナギ', boss: 1, w: { hp: 1, atk: 1.05, def: 1, res: 1.15 }, spd: 112, weak: ['cut', 'shot'], hard: ['art'], g: 44, t: 'm', a: [['拾い物', 8, [{ k: 'hit', p: 1.6 }, { k: 'strip', to: 'tgt' }]], ['持ち主さがし', 18, [{ k: 'hit', p: 0.8, n: 3, a: 'round', r: 90 }, { k: 'ail', a: 'para', c: 0.4, d: 2.5 }]], ['返さない夜', 35, [{ k: 'hit', p: 3.3, a: 'all', r: 200 }, { k: 'heal', p: 0.04, by: 'mhp', to: 'self' }]]], note: '落とし物を拾っては翼の内にしまう。人の子を一人拾った年だけ、ずっと同じ所にいた。' },
    sekkan: { n: '積算のセキカン', boss: 1, w: { hp: 1.15, atk: 1.05, def: 1.2, res: 0.85 }, spd: 90, weak: ['art', 'pierce'], hard: ['blunt'], g: 50, t: 'p', a: [['吊り荷おろし', 9, [{ k: 'hit', p: 1.8, a: 'round', r: 82 }, { k: 'ail', a: 'stun', c: 0.25, d: 1.5 }]], ['見積もり直し', 18, [{ k: 'up', s: 'atk', v: 0.22, d: 14, to: 'self' }, { k: 'down', s: 'def', v: 0.18, d: 10, to: 'all' }]], ['本日の竣工', 35, [{ k: 'hit', p: 3.8, a: 'line', r: 210 }]]], note: '起重機から生まれた龍。建てる物が決まる前に、組み上がってしまった。' },
    meguri: { n: '環状のメグリ', boss: 1, w: { hp: 1.05, atk: 1.05, def: 1.05, res: 1 }, spd: 114, weak: ['blunt', 'shot'], hard: ['cut'], g: 46, t: 'p', a: [['二番線', 8, [{ k: 'hit', p: 0.9, n: 2, a: 'line', r: 170 }]], ['時刻あわせ', 17, [{ k: 'up', s: 'spd', v: 0.22, d: 14, to: 'self' }, { k: 'down', s: 'spd', v: 0.2, d: 9, to: 'all' }]], ['終電の先', 34, [{ k: 'hit', p: 0.9, n: 4, a: 'all', r: 200 }]]], note: '車両をつないだ龍。終点を知らないので、自分の尾を追って回る。' },
    hokorobi: { n: '綴じ目のホコロビ', boss: 1, w: { hp: 0.95, atk: 1.15, def: 0.9, res: 1.2 }, spd: 110, weak: ['cut', 'pierce'], hard: ['art'], g: 42, t: 'm', a: [['ほどき糸', 8, [{ k: 'hit', p: 1.6, a: 'line', r: 180 }]], ['仮縫い', 19, [{ k: 'bar', p: 0.05, by: 'mhp', to: 'self', d: 14 }, { k: 'ail', a: 'seal', c: 0.35, d: 4, to: 'all' }]], ['白い返し縫い', 35, [{ k: 'hit', p: 3.2, a: 'all', r: 200 }, { k: 'ail', a: 'curse', c: 0.4, d: 8, to: 'all' }]]], note: '三つの世界の継ぎ目を縫っていた龍。糸が足りず、自分をほどいて使う。' }
  };
  D.FOE = Object.keys(D.foes);

  /* 地域。lv:適正レベル kake:欠片の落ちる冒険者 song:流す曲(既にある12曲から選ぶ)。並びは世界の一筆書きの順で、強い順でもある。was: は、昔そこに何があったか */
  const LD = (id, n, lv, foes, boss, kake, song, note) => ({ id, n, lv, foes: foes.split(' '), boss, kake: kake.split(' '), song: song || id, note });
  D.lands = [
    LD('sougen', '粉ひき平野', 1, 'tsurisen inoshishi karakaburi', 'raigou', 'rolf kona orga', '', '風が止むと、風車番が手で回す。畑の下には古い滑走路が埋まっている。'),
    LD('ekimae', '改札なし駅前', 3, 'kaisatsu tsurisen suikomi', 'gantetsu', 'kippu mike piko', 'kousoku', '線路は十年前に外された。待ち合わせの場所だけが残っている。'),
    LD('okujou', '洗濯屋上街', 6, 'hatameki akari suikomi', 'yuranagi', 'kona tama mori', 'sougen', '地上階は水に浸かったので、玄関を屋上へ付け替えた。'),
    LD('yamazato', '柿落ち里', 10, 'kasa inoshishi michi', 'douran', 'orga tama ito', '', '熟した柿から順に、山のものが下りてくる。電波塔は柿の木より古い。'),
    LD('yokocho', '傘売り横丁', 16, 'kasa kyakuhiki akari', 'hachiro', 'tama toto hotaru', 'yamazato', '晴れた日も傘しか売らない。元は一本の川で、店はその上に建っている。'),
    LD('drone', '三番ドローン港', 22, 'okihai kantsubushi makijaku', 'sekkan', 'doga baru yurika', 'jouki', '船が来なくなった港を、空の荷物が使っている。'),
    LD('dennou', '夜光区画', 30, 'akari tsurisen kama', 'yuranagi', 'piko neon sen', '', '看板の半分は、もう無い店のものだ。'),
    LD('kanban', '貸し看板通り', 45, 'kyakuhiki toriniga tsurisen', 'hokorobi', 'neon mimi mike', 'dennou', '看板だけを借りられる。中身の店は、いつも募集中。'),
    LD('suisou', '水槽マンション', 60, 'sokosarai kurage karakaburi', 'hachiro', 'gama penta toto', 'kaitei', '水族館が潰れた時、魚が立ち退かなかった。'),
    LD('kashi', '焦がし砂糖の丘', 80, 'tsurisen karakaburi kasa kama', 'hachiro', 'ame kona ito', '', '雨の日は道がべたつくので、長靴がいる。丘の芯は製糖工場の跡。'),
    LD('jihanki', '自販機の森', 110, 'tsurisen akari yofukashi', 'douran', 'hane mimi shigi', 'chikurin', '補充の人が来なくなってから、少しずつ増えている。'),
    LD('densan', '冷やし電算所', 150, 'suikomi kurage makijaku', 'sekkan', 'piko penta natt', 'dennou', '何を計算しているのかは、止めてみないと分からない。'),
    LD('jouki', '第四蒸気工場', 200, 'kama akari sokosarai', 'gantetsu', 'orga doga baru', '', '第一から第三までがどこにあるのか、誰も知らない。'),
    LD('kanjou', '環状線の内側', 250, 'kaisatsu shakoneko okihai', 'meguri', 'kippu gonzo reiji', 'kousoku', '一周四十分だった。いまも四十分おきに風だけが来る。'),
    LD('yuuen', '巻き戻し遊園地', 310, 'toriniga kyakuhiki yofukashi', 'hachiro', 'ame neon kagari', 'kashi', '閉園の日の夕方を、機械が毎日やり直している。'),
    LD('danchi', '積み木団地', 380, 'hatameki okihai shakoneko', 'raigou', 'rolf hane natt', 'sougen', '一棟だけ、図面に無い棟がある。住んでいる人は気にしていない。'),
    LD('yuki', '二重窓の雪原', 450, 'inoshishi kama michi', 'raigou', 'penta rolf sen', '', '煙突から煙が出ている家には、上がってよい決まり。湖の底に旧市街がある。'),
    LD('onshitsu', '苗床温室ドーム', 580, 'kurage suikomi karakaburi', 'hokorobi', 'mori hane miko', 'sougen', '宇宙へ持っていく予定だった畑。出発の日だけが決まらなかった。'),
    LD('kuukou', '予備の空港', 720, 'okihai kaisatsu makijaku', 'yuranagi', 'yurika kippu gonzo', 'getsumen', '本物の空港が完成したので、一度も使われなかった。'),
    LD('sabaku', '干し井戸砂漠', 900, 'karakaburi michi tsurisen', 'douran', 'garo shigi kona', '', '井戸を掘ると、たいてい昔の柱が出る。'),
    LD('taiyou', '砂止め太陽畑', 1100, 'suikomi michi hatameki', 'sekkan', 'garo orga amane', 'sabaku', '板を拭く係が一人いた。その人の足跡の形に、道ができている。'),
    LD('kaitai', '解体待ちロボ置き場', 1350, 'kantsubushi inoshishi makijaku', 'sekkan', 'baru garo doga', 'jouki', '順番待ちの札が足りず、並んだまま立っている。'),
    LD('bochi', '無銘墓地', 1600, 'akari michi kasa', 'veruda', 'baz hotaru ito', '', '供え物は、次の朝にはなくなっている。端末の墓も少し混じる。'),
    LD('denwa', '留守電話局', 1950, 'yofukashi kaisatsu kurage', 'veruda', 'mimi kagari baz', 'bochi', '受話器を取ると、四十年前の用件が一件だけ残っている。'),
    LD('kanchou', '鏡張り官庁街', 2300, 'toriniga kaisatsu okihai', 'meguri', 'sera miri sen', 'dennou', '窓口は全部閉まっている。整理券だけは今も出てくる。'),
    LD('kaitei', '沈み棚の海底', 2700, 'sokosarai karakaburi akari', 'hachiro', 'gama toto shio', '', '息はできる。理由は考えないほうがいい。棚は商店街の名残り。'),
    LD('shiokumi', '潮くみ発電所', 3150, 'sokosarai kama kurage', 'gantetsu', 'shio gama natt', 'jouki', '潮が満ちると街の灯りがつく。引くと、みな早く寝る。'),
    LD('ichiba', '沈まない市場', 3650, 'tsurisen kantsubushi hatameki', 'yuranagi', 'shio ame gonzo', 'kaitei', '元は橋だった。両岸が沈んで、真ん中だけが市場になった。'),
    LD('getsumen', '一番機の着陸跡', 4200, 'michi akari sokosarai kama', 'yuranagi', 'tsuki karo shigi', '', '足跡は消えないので、古い順に番号が振ってある。'),
    LD('kidou', '軌道エレベーター前', 4800, 'shakoneko kaisatsu okihai', 'hokorobi', 'yurika tsuki karo', 'getsumen', '昇りは三日待ち。降りてきた人は、まだいない。'),
    LD('kouku', '二つ目の月の工区', 5500, 'makijaku kantsubushi suikomi', 'sekkan', 'tsuki reiji amane', 'getsumen', '月が一つでは暗いという要望書が、入り口に貼ってある。'),
    LD('kousoku', '料金所あと', 6300, 'inoshishi tsurisen sokosarai kama', 'meguri', 'reiji mike rolf', '', '払う相手はいないが、みな小銭を置いていく。'),
    LD('mokei', '模型の首都', 7100, 'toriniga shakoneko karakaburi', 'gantetsu', 'sera mori karo', 'kashi', '本物の首都を建てる前の見本。先に人が住んでしまった。'),
    LD('kenpin', '夜間検品倉庫', 8000, 'kantsubushi okihai yofukashi', 'meguri', 'kagari miko miri', 'jouki', '合格の箱だけが出ていき、残りが街の大きさになった。'),
    LD('chikurin', '節鳴りの竹林', 9000, 'kasa michi akari inoshishi', 'veruda', 'hotaru miko amane', '', '風のない夜に鳴ったら、引き返すこと。竹の何本かは管である。'),
    LD('hakushi', '白紙の区画', 9600, 'yofukashi toriniga kurage hatameki', 'hokorobi', 'miri sera baz', 'dennou', '何を建てるか決まっていない。決めた人が、まだ戻らない。')
  ];
  D.land = {}; D.lands.forEach((l, i) => { l.i = i; D.land[l.id] = l; });
  /* 編成枠の解放条件。36地域のうち、異なる地域のボスを初討伐した数で1枠ずつ増える（4枠→最大10枠） */
  D.SEATS = [3, 7, 12, 18, 24, 29];

  /* 装備の名前。地域ごとに、武器11種(ARMS の順)、防具3種、装飾品3種 */
  const N = {
    ekimae: '枕木削り 遮断機の大剣 犬釘抜き 連結棒の槌 旗竿の槍 切符切り 信号線の弓 改札ばさみの銃 案内棒 吊り革の手甲 駆け込みの靴 時刻表の胸当て 駅員の制帽と上着 忘れ物の外套 定期入れの指輪 落とし物札 発車の笛',
    okujou: '物干し切り 竿竹の大剣 錆び柵割り 給水栓の槌 避雷の槍 洗濯ばさみの細剣 ゴム紐の弓 水鉄砲 アンテナの杖 軍手 屋根渡りの草履 トタンの胸当て 乾きたてのシャツ 取り込み忘れの敷布 環止めの指輪 小鳥の足輪 予備の洗濯ばさみ',
    yokocho: '骨抜き 番傘の大剣 薪棚の斧 暖簾棒の槌 傘の石突き 目打ちの細剣 張り骨の弓 爆竹の銃 提灯竿 前掛け留めの手甲 雨下駄 樽板の胴 店番の半纏 油紙の外套 釣り銭の指輪 福引の玉 濡れない火打ち',
    drone: '荷札切り 回転翼の大剣 木箱あけ 係留の槌 誘導旗の槍 封切りの細剣 荷紐の弓 着陸灯の銃 風向計の杖 革の荷役手袋 滑り止めの靴 積荷の胸当て 夜勤の荷役着 防水布の外套 荷札の指輪 送り状の首飾り 予備の羽根',
    kanban: '貼り紙はがし 袖看板の大剣 枠外し 釘締めの槌 のぼり竿 針金の細剣 点滅線の弓 広告風船の銃 指し棒 刷毛持ちの手甲 梯子の靴 立て看板の鎧 売り子の羽織 空き枠の外套 二割引の指輪 会員証 予備の豆電球',
    suisou: '藻刈り 仕切り硝子の大剣 岩組み割り 水栓の槌 銛もどき 餌やりの細剣 気泡管の弓 空気弾の銃 水温計の杖 飼育員の手袋 濡れた長靴 水槽枠の鎧 飼育員の胴着 防水の外套 給餌口の指輪 真珠の代用品 水質試験紙',
    jihanki: '硬貨切り 鉄扉の大剣 詰まり落とし 叩き直しの槌 補充の槍 開缶の細剣 釣り糸の弓 当たりくじの銃 温冷の杖 缶つぶしの手甲 見回りの靴 前板の胸当て 補充員の上着 結露の外套 返却口の指輪 当たり缶 百円玉',
    densan: '配線はさみ 冷却板の大剣 基盤割り 棚起こしの槌 端子の槍 針先の細剣 銅線の弓 静電気の銃 点滅灯の杖 静電気よけの手袋 上履き 筐体の鎧 保守員の白衣 防塵の外套 接点の指輪 起動札 冷えた保冷剤',
    kanjou: '線路みがき 車止めの大剣 転轍の斧 点検の槌 架線棒 検札の細剣 架線の弓 発車標の銃 車掌の杖 運転手袋 終電の靴 車体板の鎧 車掌の外衣 つり広告の外套 一周の指輪 乗り越し券 車内の砂袋',
    yuuen: '綱切り 回転軸の大剣 杭抜き 力だめしの槌 木馬の棒 針金細工の細剣 射的の弓 射的の銃 風船の杖 着ぐるみの手 道化の靴 観覧車の鎧 係員の上着 緞帳の外套 わっかの指輪 迷子札 半券',
    danchi: '草むしり 物置戸の大剣 植木切り 布団たたき 雨樋の槍 編み棒 自転車の弓 豆まきの銃 回覧板の杖 鍋つかみ 共用の突っかけ 鉄扉の胸当て ちゃんちゃんこ 団地の幕 合鍵の指輪 表札の首飾り 自治会の判子',
    onshitsu: '接ぎ木切り 梁の大剣 株分けの斧 鉢おろしの槌 支柱の槍 花粉取りの細剣 蔓の弓 種まき銃 水やりの杖 園芸手袋 土付きの靴 硝子枠の鎧 園丁の上着 寒冷紗の外套 若葉の指輪 種袋 液肥の小瓶',
    kuukou: '封緘切り 尾翼の大剣 荷ほどき 車輪止めの槌 誘導灯の槍 搭乗券切り 吹き流しの弓 信号弾の銃 管制の杖 誘導員の手袋 歩く歩道の靴 機体板の鎧 整備の繋ぎ 救命の外套 座席番号の指輪 荷札の首飾り 紙の飛行機',
    taiyou: '砂はらい 反射板の大剣 杭割り 架台の槌 測量の槍 配線の細剣 集光の弓 熱線の銃 日時計の杖 拭き上げの手袋 砂の上履き 黒板の鎧 日よけの作業着 遮光の外套 日なたの指輪 充電の首飾り 蓄えの電池',
    kaitai: '溶断の剣 油圧の大剣 装甲はがし 廃車つぶし 腕の骨組み 逆目の細剣 板ばねの強弓 鋲とばし 点検灯の杖 鉄の拳 片方だけの足 胸部装甲 解体屋の繋ぎ 錆よけの外套 番号札の指輪 停止の鍵 主電源の栓',
    denwa: '電線切り 局舎の扉 柱上りの斧 碍子の槌 交換台の槍 差し込みの細剣 黒電話の弓 呼び鈴の銃 受話器の杖 交換手の手袋 局員の靴 配電箱の鎧 局員の上着 雨よけの外套 番号盤の指輪 伝言の首飾り 十円玉',
    kanchou: '封書切り 欄干の大剣 印鑑割り 小槌 旗棒の槍 筆記用の細剣 飾り紐の弓 礼砲の銃 議長の杖 白手袋 革靴 銅像の胸 灰色の背広 黒塗りの外套 認印の指輪 整理券の首飾り 朱肉',
    shiokumi: '海藻切り 水門板の大剣 牡蠣落とし 弁たたき 潮位の槍 計測の細剣 水車の弓 高圧水の銃 灯台の杖 潜り手の手袋 防潮の靴 圧力殻の鎧 潮くみの上着 油布の外套 満ち潮の指輪 引き潮の首飾り 塩のかたまり',
    ichiba: '魚おろし まな板の大剣 氷割り 木箱叩き 秤の棹 串打ち 干し網の弓 威勢のいい銃 競りの杖 仲買人の手袋 魚河岸の長靴 秤皿の胸当て 仲買の前掛け 帆布の日よけ 競り札の指輪 鯛の首飾り おまけの一匹',
    kidou: '綱みがき 昇降機の大剣 締め具外し 錘の槌 張力の槍 糸通しの細剣 係留索の弓 減圧の銃 高度計の杖 無重力の手袋 磁石の靴 隔壁の鎧 乗務員の服 与圧の外套 半径の指輪 片道券 予備の酸素',
    kouku: '月磨き 型枠の大剣 岩盤割り 杭打ち機 測点の槍 墨つぼの細剣 吊り索の弓 発破の銃 設計者の杖 重機乗りの手袋 安全靴 足場の鎧 反射帯の作業着 月影の外套 水平器の指輪 要望書の写し 余った螺子',
    mokei: '紙切り 定規の大剣 枠外し斧 木工の槌 旗つきの楊枝 ピンセット 輪ゴムの弓 接着剤の銃 塗り筆の杖 指ぬき 豆粒の靴 厚紙の鎧 見本の礼服 端切れの外套 縮尺の指輪 小さな住民票 予備の街路樹',
    kenpin: '梱包切り 台車の大剣 荷崩し 検印の槌 棚卸しの槍 読み取りの細剣 結束帯の弓 札貼りの銃 仕分けの杖 滑り止め手袋 夜勤の靴 段箱の鎧 検品係の上着 気泡紙の外套 合格の指輪 不合格の札 乾燥剤',
    hakushi: '線引き 空白の大剣 消し込みの斧 文鎮 方眼の槍 製図の細剣 仮置きの弓 点打ちの銃 名前のない杖 下書きの手袋 仮の靴 予定の鎧 仮縫いの服 余白の外套 未定の指輪 白い名札 消しゴム',
    sougen: '粉袋切り 羽根板の大剣 薪場の斧 杭打ち槌 麦刈りの槍 仕立ての細剣 追い鳥の弓 害獣よけの銃 水車番の杖 荷馬の手甲 牛飼いの長靴 城壁の胸当て 粉屋の前掛け 麦わらの外套 蹄鉄の指輪 麦束の首飾り 風車の羽根釘',
    yamazato: '柿むき 梁削りの大太刀 鉈斧 餅つきの杵 案山子の竿槍 糸切りの細身 鳴子の弓 猟師の火縄 数珠つなぎの杖 樵の手甲 一本歯の下駄 鍋底の胴 野良着 蓑 猫鈴の指輪 干し柿の首飾り 炉端の火打石',
    dennou: '配線切り 非常扉の大剣 看板落とし 自販機たたき 避雷針 基板用の細剣 光ケーブルの弓 改札銃 投影機の杖 配電盤の手甲 始発の運動靴 防火扉の鎧 夜勤の作業着 反射材の外套 切れた信号の指輪 誰かの社員証 予備の電池',
    kashi: '切り分け包丁 板チョコ割り 飴細工の斧 麺棒 綿あめの串 竹串の細剣 しなる飴の弓 絞り袋の銃 泡立て器 生地こねの手甲 焼き型の靴 最中の鎧 菓子職人の白衣 包み紙の外套 ドーナツの指輪 金平糖の首飾り 焼き印',
    jouki: '歯車研ぎ 起重機の大剣 石炭割り 圧力弁の槌 煙突掃除の槍 油さしの細剣 板ばねの弓 蒸気銃 計器の杖 鋲打ちの手甲 鉄板入りの靴 罐の鎧 機関士の上着 断熱の外套 歯車の指輪 懐中圧力計 予備の鋲',
    yuki: '氷切り 屋根雪落とし 薪割り斧 雪だるま崩し つらら槍 編み棒の細剣 橇板の弓 信号銃 火鉢の杖 毛糸の手甲 かんじき 毛皮の胴着 綿入れ 二枚重ねの外套 凍った指輪 煙突の首飾り 懐炉',
    sabaku: '砂よけの曲刀 石柱切り 発掘の斧 測量の槌 天幕の支柱 蠍の細剣 隊商の弓 日時計の銃 水脈さがしの杖 駱駝革の手甲 砂かきの靴 日除けの鎧 隊商の服 砂染めの外套 空井戸の指輪 封蝋の首飾り 水筒の栓',
    bochi: '蝋燭切り 石棺の蓋 枯れ枝落とし 鐘突き棒 鉄柵の槍 弔いの細剣 棺縄の弓 弔砲 提灯の杖 石工の手甲 夜露の靴 石畳の鎧 喪服 霧よけの外套 名のない指輪 蝋の首飾り 供え物の硬貨',
    kaitei: '珊瑚研ぎ 竜骨の大剣 貝割り 錨 銛 海胆の細剣 海藻の弓 水圧銃 提灯魚の杖 蟹の手甲 潜水靴 潜水服 鱗の上着 帆布の外套 巻貝の指輪 泡の首飾り 羅針盤の針',
    getsumen: '隕鉄の刀 着陸脚の大剣 採掘の斧 試料割り 旗竿 月針の細剣 張りのない弓 推進銃 受信機の杖 船外手袋 船外靴 船外服 気密の上着 断熱箔の外套 石英の指輪 潮汐の首飾り 割れた計器',
    kousoku: '車体切り 橋桁の大剣 標識の斧 車止め 鉄筋の槍 配管の細剣 吊り橋の弓 釘打ち銃 誘導灯 革張りの手甲 古タイヤの靴 扉板の鎧 整備士の繋ぎ 幌の外套 ナットの指輪 認識票 料金所の釣り銭',
    chikurin: '竹割り 節落としの大太刀 筍掘り 鹿威し 竹槍 尺八の仕込み 青竹の弓 竹筒銃 笹飾りの杖 庭師の手甲 竹馬の足 竹胴 庭師の半纏 笹の外套 節の指輪 茶室の鍵 鈴の根付'
  };
  D.names = {}; for (const k in N) { D.names[k] = N[k].split(' '); if (D.names[k].length !== 17) throw new Error('装備名の数が違う: ' + k); }
  D.ARMOR = { heavy: { n: '重装', st: { hp: 1, def: 1.3, res: 0.6 } }, light: { n: '軽装', st: { hp: 1.1, def: 0.85, res: 0.85 } }, robe: { n: '外套', st: { hp: 0.9, def: 0.6, res: 1.4 } } };
  D.ACC = { ring: { n: '指輪', st: { atk: 0.3, int: 0.3 } }, neck: { n: '首飾り', st: { hp: 0.7, res: 0.4 } }, charm: { n: '小物', st: { def: 0.4, hp: 0.4 } } };
  D.TYPES = D.ARMK.concat(Object.keys(D.ARMOR), Object.keys(D.ACC));
  D.SLOT = { w: '武器', a: '防具', c: '装飾品' };
  D.slotOf = t => D.ARMS[t] ? 'w' : D.ARMOR[t] ? 'a' : 'c';
  D.typeName = t => (D.ARMS[t] || D.ARMOR[t] || D.ACC[t]).n;
  /* 追加効果。[能力, Nの下限, 上限, レア度一段ごとの下限の伸び, 上限の伸び, 付く部位] 値は百分率 */
  D.AFF = [
    ['atk', 3, 6, 2, 3, 'wac'], ['int', 3, 6, 2, 3, 'wac'], ['hp', 3, 6, 2, 3, 'wac'], ['def', 3, 6, 2, 3, 'ac'], ['res', 3, 6, 2, 3, 'ac'],
    ['spd', 1, 2, 0.6, 1, 'wac'], ['avd', 0.6, 1.2, 0.3, 0.5, 'ac'], ['crt', 1, 2, 0.6, 1, 'wc'], ['crd', 5, 10, 4, 7, 'wc'],
    ['dmg', 1.5, 3, 0.7, 1.2, 'wc'], ['cut', 1, 1.6, 0.4, 0.7, 'a'], ['brk', 3, 6, 2, 3, 'wc'], ['heal', 3, 6, 2, 3, 'c'], ['skl', 2, 4, 1.4, 2.2, 'wc'], ['nrm', 4, 8, 2.4, 4, 'w'],
    ['weak', 2, 5, 1.6, 2.6, 'w'], ['bbrk', 3, 6, 2, 3, 'wc'], ['ail', 2, 4, 1, 1.6, 'wc'], ['ls', 0.4, 0.8, 0.2, 0.36, 'w'], ['cdr', 1, 2, 0.4, 0.8, 'ac'], ['luck', 2, 5, 1.4, 2.4, 'c']
  ];
  D.affOf = {}; D.AFF.forEach(a => { D.affOf[a[0]] = a; });

  /* 能力の盤。小さな升の能力、中くらいの升の効果、大きな升の二択（節目と同じ書き方） */
  D.boardSmall = ['hp', 'atk', 'def', 'int', 'res', 'spd'];
  D.boardMid = [['crt', 0.8], ['crd', 5], ['avd', 0.4], ['dmg', 1.5], ['cut', 0.5], ['brk', 4], ['heal', 3], ['weak', 2.5], ['bbrk', 3], ['ail', 2], ['nrm', 4], ['skl', 2]];
  D.boardBig = [['p12', 'ct3%'], ['ct3%', 'x10'], ['x10', 'p12'], ['p12', 'b1'], ['b1', 'ct3%'], ['cr4', 'x10'], ['p12', 'cr4']];

  /* 交換所。値段はずっと同じ */
  D.shop = [
    { id: 'stone1', n: '召喚石', q: 1, c: 60, g: 'stone' }, { id: 'stone10', n: '召喚石', q: 10, c: 600, g: 'stone' }, { id: 'stone100', n: '召喚石', q: 100, c: 6000, g: 'stone' },
    { id: 'scrap', n: '端材', q: 20, c: 80, g: 'scrap' }, { id: 'scrap10', n: '端材', q: 200, c: 800, g: 'scrap' }
  ];
  D.kakePrice = [30, 45, 80, 160, 400, 1200, 4000]; /* 欠片一つの値段。レア度ごと */
  D.DRAW = 10; /* 一回の召喚に使う石 */
  D.SURE = 50; /* この回数のうちに UR 以上が一度は出る */
})(typeof window !== 'undefined' ? window : self);
