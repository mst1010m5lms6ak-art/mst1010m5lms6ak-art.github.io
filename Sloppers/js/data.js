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
  D.STAT = { hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', avd: 'AVD', crt: 'CRT', crd: 'CRT.D', dmg: '与ダメージ', cut: '被ダメージ軽減', brk: '盾を削る量', heal: '回復量', skl: '技の威力', nrm: '通常攻撃の威力', weak: '弱点を突いた時の与ダメージ', bbrk: 'BREAK中の敵への与ダメージ', ail: '状態異常の成功率', ls: '与ダメージの吸収', cdr: 'CT短縮', luck: '装備を拾う確率' };
  D.STATS = ['hp', 'atk', 'def', 'int', 'res', 'spd', 'avd', 'crt', 'crd'];
  /* 武器。c:弱点の区分 t:物理/魔法 far:届く距離 st:伸びる能力 */
  D.ARMS = {
    sword: { n: '剣', c: 'cut', t: 'p', far: 0 }, great: { n: '大剣', c: 'cut', t: 'p', far: 0 }, axe: { n: '斧', c: 'cut', t: 'p', far: 0 }, mace: { n: '槌', c: 'blunt', t: 'p', far: 0 }, spear: { n: '槍', c: 'pierce', t: 'p', far: 0 }, rapier: { n: '細剣', c: 'pierce', t: 'p', far: 0 },
    bow: { n: '弓', c: 'shot', t: 'p', far: 118 }, gun: { n: '銃', c: 'shot', t: 'p', far: 128 }, magic: { n: '杖', c: 'art', t: 'm', far: 108 }, punch: { n: '手甲', c: 'blunt', t: 'p', far: 0 }, kick: { n: '靴', c: 'blunt', t: 'p', far: 0 }
  };
  D.ARMK = Object.keys(D.ARMS);
  D.CLASS = { cut: '斬', blunt: '打', pierce: '突', shot: '射', art: '術' };
  D.AIL = { burn: '火傷', poison: '毒', bleed: '出血', freeze: '凍結', stun: '気絶', sleep: '睡眠', blind: '暗闇', curse: '呪い', seal: '封印', para: '麻痺' };

  /* 冒険者。w:能力の配分(合計の目安6) t:得意な攻撃 role: 立ち回り arm: 初めの武器
     技 s: [名前, CT秒, 効果, 節目の伸び(Lv10 Lv30 Lv70)]  受け身 p: [名前, きっかけ, 効果, 条件]  専用武器 x: [名前, 一文, きっかけ, 効果, 条件]
     効果の書き方は text.js の先頭を参照 */
  const H = D.heroes = {
    rolf: { n: 'ロルフ', full: '堀番のロルフ', r: 0, t: 'p', role: 'tank', arm: 'spear', w: { hp: 1.35, atk: 0.8, def: 1.4, int: 0.6, res: 1.1, spd: 94, avd: 0.02, crt: 0.05 },
      story: '水位の記録を毎朝つけている。三冊目の帳面が、あと四枚で終わる。',
      s: [['通せんぼ', 9, [{ k: 'hit', p: 1.6, b: 1 }, { k: 'taunt', d: 5 }], 'p20 ct1 d2'], ['水門おろし', 16, [{ k: 'bar', p: 2.6, by: 'def', to: 'team', d: 8 }, { k: 'up', s: 'def', v: 0.25, d: 10, to: 'self' }], 'v10 ct2 v15'], ['堀の底ざらい', 30, [{ k: 'hit', p: 4.4, a: 'round', r: 78, b: 3 }, { k: 'down', s: 'spd', v: 0.3, d: 8, to: 'hit' }, { k: 'taunt', d: 6 }], 'p60 b2 ct4']],
      p: [['夜通しの立ち番', 'always', [{ k: 'st', s: 'hp', v: 0.2 }, { k: 'st', s: 'def', v: 0.1 }]], ['ぬれた靴', 'hurt', [{ k: 'down', s: 'spd', v: 0.15, d: 5, to: 'tgt' }], { c: 0.25 }], ['腹ごしらえ', 'low', [{ k: 'heal', p: 0.3, by: 'mhp', to: 'self' }, { k: 'up', s: 'cut', v: 0.3, d: 6, to: 'self' }], { v: 0.4, cd: 45 }]],
      x: ['三番水門の鍵', '一番と二番は、先代が堀に落とした。', 'meet', [{ k: 'bar', p: 1.6, by: 'def', to: 'team', d: 12 }]] },
    orga: { n: 'オルガ', full: '炭焼きのオルガ', r: 0, t: 'p', role: 'melee', arm: 'axe', w: { hp: 1.05, atk: 1.25, def: 0.95, int: 0.6, res: 0.8, spd: 98, avd: 0.03, crt: 0.08 },
      story: '窯に火が入ると三日は眠らない。煙の色で、木を切った季節まで当てる。',
      s: [['鉈入れ', 7, [{ k: 'hit', p: 2.1, b: 1 }, { k: 'ail', a: 'burn', c: 0.6, d: 6 }], 'p20 c20 ct1'], ['伏せ焼き', 14, [{ k: 'hit', p: 2.4, a: 'round', r: 70 }, { k: 'ail', a: 'burn', c: 0.8, d: 8 }], 'p30 r15 ct2'], ['窯びらき', 28, [{ k: 'hit', p: 6.4, a: 'round', r: 96, xa: 0.5 }], 'p80 ct3 p120']],
      p: [['煙の色', 'always', [{ k: 'st', s: 'vsail', v: 0.15 }]], ['熾火', 'kill', [{ k: 'up', s: 'atk', v: 0.12, d: 12, to: 'self', m: 4 }]], ['煤よけの布', 'always', [{ k: 'st', s: 'hp', v: 0.1 }, { k: 'st', s: 'cut', v: 0.06 }]]],
      x: ['親方の火ばさみ', '握りの所だけ、親方の指の形に減っている。', 'hit', [{ k: 'ail', a: 'burn', c: 0.35, d: 6 }]] },
    mike: { n: 'ミケ', full: '飛脚のミケ', r: 1, t: 'p', role: 'melee', arm: 'sword', ride: 1, w: { hp: 0.95, atk: 1.15, def: 0.85, int: 0.7, res: 0.85, spd: 124, avd: 0.08, crt: 0.1 },
      story: '届け先が引っ越していたので、もう一年も同じ小包を持っている。',
      s: [['近道', 6, [{ k: 'hit', p: 0.9, n: 3, b: 1 }], 'p10 n1 ct1'], ['追い風の荷札', 18, [{ k: 'up', s: 'spd', v: 0.2, d: 10, to: 'team' }, { k: 'cool', v: 1.5, to: 'team' }], 'd3 ct2 v5'], ['峠越え', 27, [{ k: 'hit', p: 1.3, n: 6, a: 'line', r: 150, b: 2 }, { k: 'up', s: 'avd', v: 0.2, d: 8, to: 'self' }], 'p15 n2 ct3']],
      p: [['早発ち', 'meet', [{ k: 'up', s: 'spd', v: 0.3, d: 8, to: 'self' }]], ['受け取り印', 'hit', [{ k: 'hit', p: 0.7 }], { c: 0.2, cd: 1 }], ['軽い荷', 'always', [{ k: 'st', s: 'avd', v: 0.06 }, { k: 'st', s: 'spd', v: 0.08 }]]],
      x: ['宛名の消えた小包', '振ると音がする。中を見ないのが飛脚の決まりだ。', 'kill', [{ k: 'cool', v: 1.2, to: 'self' }]] },
    toto: { n: 'トト', full: '渡し守のトト', r: 1, t: 'm', role: 'heal', arm: 'magic', w: { hp: 1.05, atk: 0.6, def: 0.9, int: 1.15, res: 1.15, spd: 100, avd: 0.04, crt: 0.05 },
      story: '舟賃は銅貨二枚。増水の日だけ、ただで乗せる。',
      s: [['舟べり', 7, [{ k: 'heal', p: 1.9, by: 'int', to: 'low' }], 'v20 ct1 v30'], ['渡し歌', 18, [{ k: 'regen', p: 0.42, by: 'int', to: 'team', d: 10 }, { k: 'cure', to: 'team' }], 'd3 ct2 v20'], ['増水の日', 32, [{ k: 'hit', p: 3.6, a: 'all', r: 170, b: 1 }, { k: 'heal', p: 2.4, by: 'int', to: 'team' }], 'p60 v25 ct4']],
      p: [['櫂さばき', 'every', [{ k: 'heal', p: 0.6, by: 'int', to: 'low' }], { v: 8 }], ['銅貨二枚', 'always', [{ k: 'st', s: 'res', v: 0.1, to: 'team' }]], ['底の浅い舟', 'low', [{ k: 'bar', p: 2.5, by: 'int', to: 'self', d: 8 }], { v: 0.5, cd: 25 }]],
      x: ['水を吸わない櫂', '乾いたままなのは、舟より先に水のほうが避けるからだ。', 'every', [{ k: 'bar', p: 0.8, by: 'int', to: 'low', d: 8 }], { v: 9 }] },
    ito: { n: 'イト', full: '鳥追いのイト', r: 2, t: 'p', role: 'range', arm: 'bow', w: { hp: 0.85, atk: 1.3, def: 0.75, int: 0.8, res: 0.85, spd: 108, avd: 0.06, crt: 0.16 },
      story: '声をかけるだけで椋鳥の群れが向きを変える。矢を使うのは、それで駄目だった時だ。',
      s: [['追い立て', 7, [{ k: 'hit', p: 2.5, b: 1, cr: 0.2 }], 'p25 cr10 ct1'], ['椋鳥の向き', 15, [{ k: 'hit', p: 1.1, n: 4, a: 'round', r: 74, at: 'tgt' }, { k: 'down', s: 'def', v: 0.2, d: 10, to: 'hit' }], 'n1 v5 ct2'], ['畑の端から端まで', 28, [{ k: 'hit', p: 9, a: 'line', r: 230, pen: 0.3, b: 2 }], 'p120 cr20 ct3']],
      p: [['目の良さ', 'always', [{ k: 'st', s: 'crt', v: 0.1 }, { k: 'st', s: 'crd', v: 0.3 }]], ['鳴き真似', 'crit', [{ k: 'up', s: 'spd', v: 0.06, d: 6, to: 'self', m: 4 }]], ['二の矢', 'crit', [{ k: 'hit', p: 0.9 }], { c: 0.3, cd: 1 }]],
      x: ['羽根の欠けない矢筒', '底に、拾った羽根が一枚だけ入っている。', 'crit', [{ k: 'cool', v: 0.5, to: 'self' }]] },
    doga: { n: 'ドガ', full: '荷揚げのドガ', r: 2, t: 'p', role: 'melee', arm: 'mace', w: { hp: 1.25, atk: 1.15, def: 1.1, int: 0.55, res: 0.8, spd: 90, avd: 0.02, crt: 0.06 },
      story: '背負った荷は一度も落としたことがない。落とした、と言われた荷は今も背中にある。',
      s: [['樽落とし', 8, [{ k: 'hit', p: 2, b: 4 }], 'b1 p30 ct1'], ['荷くずし', 15, [{ k: 'hit', p: 2.6, a: 'round', r: 72, b: 3 }, { k: 'down', s: 'def', v: 0.2, d: 10, to: 'hit' }], 'b1 v5 ct2'], ['総揚げ', 30, [{ k: 'hit', p: 6.6, b: 10 }, { k: 'ail', a: 'stun', c: 1, d: 2 }], 'b3 p100 ct4']],
      p: [['背負い慣れ', 'always', [{ k: 'st', s: 'hp', v: 0.12 }, { k: 'st', s: 'brk', v: 0.2 }]], ['縄の締め直し', 'brk', [{ k: 'up', s: 'dmg', v: 0.15, d: 8, to: 'team' }]], ['もう一往復', 'brk', [{ k: 'cool', v: 5, to: 'self' }]]],
      x: ['底の抜けない背負子', '縄は三度替えた。板は最初のままだ。', 'hit', [{ k: 'gauge', v: 1 }], { c: 0.4 }] },
    sen: { n: 'セン', full: '用心棒のセン', r: 3, t: 'p', role: 'melee', arm: 'sword', w: { hp: 0.95, atk: 1.4, def: 0.9, int: 0.6, res: 0.8, spd: 112, avd: 0.1, crt: 0.14 },
      story: '雇い主が三度替わっても、守る門は替えなかった。鞘に刻んだ傷は、抜かずに済んだ晩の数である。',
      s: [['鯉口', 7, [{ k: 'hit', p: 2.8, b: 1 }, { k: 'up', s: 'avd', v: 0.15, d: 5, to: 'self' }], 'p30 cr15 ct1'], ['雨戸の外', 13, [{ k: 'hit', p: 1.6, n: 3, b: 1, xa: 0.3 }, { k: 'ail', a: 'bleed', c: 0.7, d: 8 }], 'p15 n1 ct2'], ['三代目の門', 27, [{ k: 'hit', p: 12.5, cr: 0.3, xb: 0.6, b: 2 }], 'p200 xb30 ct3']],
      p: [['寝ずの番', 'dodge', [{ k: 'hit', p: 1.6 }], { cd: 0.8 }], ['間合い', 'meet', [{ k: 'up', s: 'crt', v: 0.15, d: 8, to: 'self' }, { k: 'up', s: 'dmg', v: 0.2, d: 8, to: 'self' }]], ['一人で足りる', 'always', [{ k: 'st', s: 'solo', v: 0.25 }]]],
      x: ['鍔のない脇差', '門の内で抜いたことはない。外でも、まだ二度しかない。', 'crit', [{ k: 'up', s: 'dmg', v: 0.05, d: 10, to: 'self', m: 6 }]] },
    shigi: { n: 'シギ', full: '天気読みのシギ', r: 3, t: 'm', role: 'range', arm: 'magic', ride: 1, w: { hp: 0.95, atk: 0.7, def: 0.85, int: 1.3, res: 1.1, spd: 106, avd: 0.06, crt: 0.08 },
      story: '明日の雨を言い当てて村を二つ救い、外して一つ流した。以来、空より先に川を見る。',
      s: [['西から曇る', 8, [{ k: 'hit', p: 2.1, a: 'round', r: 70, at: 'tgt' }, { k: 'down', s: 'atk', v: 0.15, d: 8, to: 'hit' }], 'p20 v5 ct1'], ['夕立の前触れ', 18, [{ k: 'up', s: 'atk', v: 0.25, d: 12, to: 'team' }, { k: 'up', s: 'int', v: 0.25, d: 12, to: 'team' }], 'd3 v5 ct2'], ['春の大風', 30, [{ k: 'hit', p: 2.4, n: 4, a: 'all', r: 170, b: 1 }, { k: 'ail', a: 'para', c: 0.4, d: 3 }, { k: 'up', s: 'spd', v: 0.15, d: 10, to: 'team' }], 'n1 c20 ct4']],
      p: [['川の色', 'every', [{ k: 'cure', to: 'team' }, { k: 'heal', p: 0.7, by: 'int', to: 'team' }], { v: 14 }], ['雲の低い日', 'always', [{ k: 'st', s: 'dmg', v: 0.08, to: 'team' }]], ['傘いらず', 'always', [{ k: 'st', s: 'cut', v: 0.06, to: 'team' }]]],
      x: ['錆びない風見', '風のない日にも向きを変える。当たるのはそういう日だ。', 'meet', [{ k: 'cool', v: 4, to: 'team' }]] },
    gonzo: { n: 'ゴンゾ', full: '取立てのゴンゾ', r: 4, t: 'p', role: 'melee', arm: 'punch', ride: 1, w: { hp: 1, atk: 1.45, def: 0.9, int: 0.6, res: 0.8, spd: 110, avd: 0.06, crt: 0.2 },
      story: '証文は破れば消えるが、貸した日の天気まで覚えている。最後の一軒を残して、借り手はみな払い終えた。',
      s: [['督促', 7, [{ k: 'hit', p: 3, b: 1 }, { k: 'down', s: 'def', v: 0.2, d: 8, to: 'hit' }], 'p35 v5 ct1'], ['利息', 13, [{ k: 'hit', p: 1.3, n: 5, ls: 0.25, b: 2 }], 'n1 cr15 ct2'], ['差し押さえ', 27, [{ k: 'hit', p: 15, xh: 1, b: 2 }, { k: 'strip', to: 'tgt' }], 'p250 cr20 ct3']],
      p: [['貸した日の天気', 'always', [{ k: 'st', s: 'crd', v: 0.8 }]], ['端数は切らない', 'crit', [{ k: 'up', s: 'atk', v: 0.05, d: 10, to: 'self', m: 8 }]], ['夜分に失礼', 'meet', [{ k: 'up', s: 'crt', v: 0.3, d: 8, to: 'self' }]]],
      x: ['破れない証文', '宛名の所だけ、墨が乾いていない。', 'kill', [{ k: 'cool', v: 4, to: 'self' }, { k: 'up', s: 'crd', v: 0.2, d: 14, to: 'self', m: 5 }]] },
    natt: { n: 'ナット', full: '夜警のナット', r: 4, t: 'p', role: 'tank', arm: 'mace', w: { hp: 1.35, atk: 0.95, def: 1.6, int: 0.6, res: 1.2, spd: 92, avd: 0.01, crt: 0.05 },
      story: '町の灯が落ちた夜から数えて四千百二十六夜。消えた灯の下にも、順路どおりに立つ。',
      s: [['順路', 8, [{ k: 'hit', p: 2.2, by: 'def', b: 2 }, { k: 'taunt', d: 6 }, { k: 'bar', p: 1.4, by: 'def', to: 'self', d: 8 }], 'p30 v20 ct1'], ['灯入れ', 17, [{ k: 'bar', p: 3.2, by: 'def', to: 'team', d: 10 }, { k: 'up', s: 'crt', v: 0.1, d: 10, to: 'team' }], 'v20 d3 ct2'], ['夜明けの点呼', 31, [{ k: 'hit', p: 7.6, by: 'def', a: 'round', r: 92, b: 4 }, { k: 'up', s: 'cut', v: 0.3, d: 8, to: 'team' }], 'p120 v5 ct4']],
      p: [['ぜんまい', 'every', [{ k: 'up', s: 'def', v: 0.08, d: 40, to: 'self', m: 8 }], { v: 8 }], ['見回り', 'hurt', [{ k: 'hit', p: 1.3, by: 'def' }], { c: 0.35, cd: 1 }], ['消し忘れ', 'low', [{ k: 'stay', d: 4 }, { k: 'heal', p: 0.4, by: 'mhp', to: 'self' }], { v: 0.25, cd: 60 }]],
      x: ['順路の鍵束', '四十一本。合う錠前はもう一つも残っていない。', 'hurt', [{ k: 'bar', p: 0.5, by: 'def', to: 'low', d: 6 }], { c: 0.3, cd: 1.5 }] },
    miko: { n: 'ミコト', full: '鐘つきのミコト', r: 5, t: 'm', role: 'heal', arm: 'magic', w: { hp: 1.1, atk: 0.7, def: 1, int: 1.45, res: 1.35, spd: 104, avd: 0.05, crt: 0.08 },
      story: '鐘は時を告げるものではなく、帰る道を教えるものだと先代は言った。霧の出る暮れ方、ひとつだけ余分に撞く。',
      s: [['暮れの一打', 6, [{ k: 'heal', p: 3.2, by: 'int', to: 'low' }, { k: 'up', s: 'cut', v: 0.15, d: 6, to: 'low' }], 'v30 ct1 v40'], ['余分の鐘', 16, [{ k: 'heal', p: 2.4, by: 'int', to: 'team' }, { k: 'cure', to: 'team' }, { k: 'up', s: 'res', v: 0.25, d: 10, to: 'team' }], 'v25 ct2 d4'], ['霧の晴れる所', 36, [{ k: 'rise', p: 0.5 }, { k: 'heal', p: 4.6, by: 'int', to: 'team' }, { k: 'bar', p: 3, by: 'int', to: 'team', d: 10 }], 'v40 ct4 v60']],
      p: [['先代の教え', 'ally', [{ k: 'heal', p: 2.6, by: 'int', to: 'low' }], { v: 0.3, cd: 18 }], ['余韻', 'every', [{ k: 'heal', p: 0.7, by: 'int', to: 'team' }], { v: 6 }], ['帰る道', 'always', [{ k: 'st', s: 'hp', v: 0.1, to: 'team' }]]],
      x: ['縁の欠けた釣鐘', '欠けた所から、いちばん遠くまで音が届く。', 'every', [{ k: 'up', s: 'dmg', v: 0.12, d: 8, to: 'team' }, { k: 'heal', p: 1, by: 'int', to: 'team' }], { v: 12 }] },
    baz: { n: 'バズ', full: '墓守のバズ', r: 5, t: 'm', role: 'range', arm: 'magic', w: { hp: 1.05, atk: 0.8, def: 0.95, int: 1.5, res: 1.2, spd: 100, avd: 0.05, crt: 0.1 },
      story: '名の彫られていない石が二十七。雨の日は傘を持たず、端から順に、呼ばれるはずだった名を考えて歩く。',
      s: [['無銘の石', 7, [{ k: 'hit', p: 2.8, b: 1 }, { k: 'ail', a: 'curse', c: 1, d: 10 }], 'p30 d3 ct1'], ['二十七基', 15, [{ k: 'hit', p: 0.9, n: 3, a: 'all', r: 160 }, { k: 'down', s: 'def', v: 0.25, d: 12, to: 'hit' }, { k: 'down', s: 'res', v: 0.25, d: 12, to: 'hit' }, { k: 'ail', a: 'poison', c: 0.8, d: 10 }], 'v5 n1 ct2'], ['呼ばれなかった名', 29, [{ k: 'hit', p: 11, a: 'round', r: 90, at: 'tgt', xk: 0.2, b: 2 }], 'p200 r20 ct3']],
      p: [['湿った土', 'hit', [{ k: 'ail', a: 'poison', c: 0.25, d: 8 }]], ['供え物', 'kill', [{ k: 'ailr', a: 'curse', c: 0.7, d: 8, r: 80 }]], ['雨の日の順路', 'always', [{ k: 'st', s: 'ail', v: 0.2 }, { k: 'st', s: 'vsail', v: 0.2 }]]],
      x: ['彫りかけの石碑', '最後の一画だけが、三十年空いている。', 'every', [{ k: 'hit', p: 1.6, a: 'all', r: 160, xk: 0.25 }], { v: 9 }] },
    amane: { n: 'アマネ', full: '日招きのアマネ', r: 6, t: 'm', role: 'range', arm: 'magic', w: { hp: 1, atk: 0.8, def: 0.95, int: 1.7, res: 1.2, spd: 104, avd: 0.05, crt: 0.12 },
      story: '日の昇らない朝が七日続いた年、山頂で火を焚き、空のほうを待たせた者がいる。八日目の光は、その焚き火の色をしていた。',
      s: [['焚きつけ', 7, [{ k: 'hit', p: 3.4, a: 'round', r: 70, at: 'tgt', b: 1 }, { k: 'ail', a: 'burn', c: 1, d: 8 }], 'p40 r15 ct1'], ['七日目', 16, [{ k: 'up', s: 'int', v: 0.4, d: 12, to: 'self' }, { k: 'up', s: 'dmg', v: 0.2, d: 12, to: 'team' }, { k: 'cool', v: 3, to: 'self' }], 'v5 d3 ct2'], ['八日目の光', 30, [{ k: 'hit', p: 22, a: 'all', r: 190, pen: 0.3, b: 5 }], 'p400 b3 ct4']],
      p: [['山頂の火', 'always', [{ k: 'st', s: 'int', v: 0.2 }]], ['長い朝', 'every', [{ k: 'hit', p: 4.2, a: 'all', r: 170, b: 1 }], { v: 15 }], ['待たせた空', 'brk', [{ k: 'cool', v: 8, to: 'self' }]]],
      x: ['煤けた銅鏡', '磨いた者はいない。朝が来るたび、一枚ずつ煤が落ちる。', 'every', [{ k: 'up', s: 'int', v: 0.1, d: 40, to: 'self', m: 6 }, { k: 'up', s: 'dmg', v: 0.04, d: 40, to: 'team', m: 6 }], { v: 7 }] },
    karo: { n: 'カロ', full: '古物商のカロ', r: 6, t: 'm', role: 'range', arm: 'gun', w: { hp: 1.05, atk: 1.25, def: 1, int: 1.4, res: 1.1, spd: 114, avd: 0.08, crt: 0.12 },
      story: '値の付かない品だけを棚に残し、百年、店を閉めたことがない。売り物の時計はどれも違う時刻を指すが、客が入る時だけ、そろって同じ刻を打つ。',
      s: [['値札', 7, [{ k: 'hit', p: 3, b: 2 }, { k: 'down', s: 'cut', v: 0.2, d: 10, to: 'hit' }], 'p35 v5 ct1'], ['棚卸し', 18, [{ k: 'cool', v: 3, to: 'team' }, { k: 'up', s: 'spd', v: 0.2, d: 10, to: 'team' }, { k: 'up', s: 'atk', v: 0.2, d: 10, to: 'team' }, { k: 'up', s: 'int', v: 0.2, d: 10, to: 'team' }], 'd3 v5 ct3'], ['同じ刻を打つ', 32, [{ k: 'ail', a: 'stun', c: 1, d: 3, to: 'all' }, { k: 'hit', p: 3.3, n: 5, a: 'all', r: 190, b: 2 }], 'n1 p60 ct4']],
      p: [['百年の帳簿', 'always', [{ k: 'st', s: 'crt', v: 0.06, to: 'team' }, { k: 'st', s: 'crd', v: 0.4, to: 'team' }]], ['客の入る時', 'meet', [{ k: 'cool', v: 5, to: 'team' }]], ['値の付かない品', 'every', [{ k: 'bar', p: 2, by: 'int', to: 'team', d: 12 }, { k: 'cure', to: 'team' }], { v: 20 }]],
      x: ['止まったままの懐中時計', '蓋の裏に、まだ来ていない日付が彫ってある。', 'every', [{ k: 'cool', v: 2, to: 'team' }], { v: 11 }] }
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
    hachiro: { n: '楽長ハチロウ', boss: 1, w: { hp: 1, atk: 1, def: 0.95, res: 1.05 }, spd: 104, weak: ['cut', 'pierce'], hard: ['blunt'], g: 40, t: 'm', a: [['八拍子', 8, [{ k: 'hit', p: 0.7, n: 4, a: 'round', r: 92 }]], ['転調', 17, [{ k: 'down', s: 'spd', v: 0.25, d: 8, to: 'all' }, { k: 'ail', a: 'seal', c: 0.35, d: 4, to: 'all' }]], ['終楽章', 34, [{ k: 'hit', p: 1.1, n: 6, a: 'all', r: 200 }]]], note: '譜面は読まない。楽団員が全員逃げた夜も、最後まで振り切った。' },
    douran: { n: '鐘呑みドウラン', boss: 1, w: { hp: 1.15, atk: 0.95, def: 1.15, res: 1 }, spd: 90, weak: ['blunt', 'shot'], hard: ['cut'], g: 48, t: 'p', a: [['呑んだ鐘', 9, [{ k: 'hit', p: 1.7, a: 'round', r: 84 }, { k: 'ail', a: 'stun', c: 0.3, d: 1.5 }]], ['腹鳴り', 18, [{ k: 'bar', p: 0.06, by: 'mhp', to: 'self', d: 14 }, { k: 'up', s: 'atk', v: 0.2, d: 14, to: 'self' }]], ['百八つめ', 36, [{ k: 'hit', p: 3.6, a: 'all', r: 200 }]]], note: '腹の中で鐘が鳴るたびに、少しだけ起きる。寺は七つ静かになった。' },
    raigou: { n: '縄張り主ライゴウ', boss: 1, w: { hp: 0.95, atk: 1.15, def: 0.95, res: 0.9 }, spd: 116, weak: ['pierce', 'art'], hard: ['shot'], g: 38, t: 'p', a: [['爪あと', 7, [{ k: 'hit', p: 1.3, n: 2 }, { k: 'ail', a: 'bleed', c: 0.7, d: 8 }]], ['縄張りの声', 18, [{ k: 'up', s: 'atk', v: 0.25, d: 12, to: 'self' }, { k: 'down', s: 'atk', v: 0.15, d: 8, to: 'all' }]], ['見回りの終わり', 32, [{ k: 'hit', p: 1.7, n: 3, a: 'line', r: 190 }]]], note: '縄張りは一晩で一周する。境目の木には、去年より高い所に爪あとがある。' },
    veruda: { n: '留守番のヴェルダ', boss: 1, w: { hp: 0.95, atk: 1.1, def: 0.9, res: 1.2 }, spd: 108, weak: ['shot', 'blunt'], hard: ['art'], g: 40, t: 'm', a: [['戸締まり', 8, [{ k: 'hit', p: 1.8 }, { k: 'ail', a: 'curse', c: 0.6, d: 8 }]], ['客間の支度', 20, [{ k: 'heal', p: 0.05, by: 'mhp', to: 'self' }, { k: 'ail', a: 'sleep', c: 0.3, d: 4, to: 'all' }]], ['主の帰る夜', 35, [{ k: 'hit', p: 3.4, a: 'all', r: 200 }, { k: 'down', s: 'res', v: 0.2, d: 10, to: 'all' }]]], note: '主の帰りを待って客を断り続けている。主の名は、誰の記録にもない。' },
    gantetsu: { n: '止まらずのガンテツ', boss: 1, w: { hp: 1.1, atk: 1.1, def: 1.25, res: 0.8 }, spd: 92, weak: ['art', 'blunt'], hard: ['cut', 'pierce'], g: 52, t: 'p', a: [['空ぶかし', 9, [{ k: 'hit', p: 1.5, a: 'round', r: 86 }, { k: 'ail', a: 'burn', c: 0.7, d: 8 }]], ['石炭くべ', 16, [{ k: 'up', s: 'spd', v: 0.2, d: 14, to: 'self' }, { k: 'up', s: 'atk', v: 0.15, d: 14, to: 'self' }]], ['通過列車', 34, [{ k: 'hit', p: 4, a: 'line', r: 220 }]]], note: '終点に着くと行き先の札だけを替えて、また走り出す。' },
    yuranagi: { n: '拾い主ユラナギ', boss: 1, w: { hp: 1, atk: 1.05, def: 1, res: 1.15 }, spd: 112, weak: ['cut', 'shot'], hard: ['art'], g: 44, t: 'm', a: [['拾い物', 8, [{ k: 'hit', p: 1.6 }, { k: 'strip', to: 'tgt' }]], ['持ち主さがし', 18, [{ k: 'hit', p: 0.8, n: 3, a: 'round', r: 90 }, { k: 'ail', a: 'para', c: 0.4, d: 2.5 }]], ['返さない夜', 35, [{ k: 'hit', p: 3.3, a: 'all', r: 200 }, { k: 'heal', p: 0.04, by: 'mhp', to: 'self' }]]], note: '落とし物を拾っては翼の内にしまう。人の子を一人拾った年だけ、ずっと同じ所にいた。' }
  };
  D.FOE = Object.keys(D.foes);

  /* 地方。lv:適正レベル kake:欠片の落ちる冒険者 */
  D.lands = [
    { id: 'sougen', n: '粉ひき平野', lv: 1, foes: ['tsurisen', 'inoshishi', 'karakaburi'], boss: 'raigou', kake: ['rolf', 'orga', 'mike'], note: '風が止むと、風車番が手で回す。' },
    { id: 'yamazato', n: '柿落ち里', lv: 10, foes: ['kasa', 'inoshishi', 'michi'], boss: 'douran', kake: ['toto', 'ito', 'rolf'], note: '熟した柿から順に、山のものが下りてくる。' },
    { id: 'dennou', n: '夜光区画', lv: 30, foes: ['akari', 'tsurisen', 'kama'], boss: 'yuranagi', kake: ['doga', 'mike', 'orga'], note: '看板の半分は、もう無い店のものだ。' },
    { id: 'kashi', n: '焦がし砂糖の丘', lv: 80, foes: ['tsurisen', 'karakaburi', 'kasa', 'kama'], boss: 'hachiro', kake: ['toto', 'sen', 'ito'], note: '雨の日は道がべたつくので、長靴がいる。' },
    { id: 'jouki', n: '第四蒸気工場', lv: 200, foes: ['kama', 'akari', 'sokosarai'], boss: 'gantetsu', kake: ['orga', 'doga', 'shigi'], note: '第一から第三までがどこにあるのか、誰も知らない。' },
    { id: 'yuki', n: '二重窓の雪原', lv: 450, foes: ['inoshishi', 'kama', 'michi'], boss: 'raigou', kake: ['rolf', 'sen', 'gonzo'], note: '煙突から煙が出ている家には、上がってよい決まり。' },
    { id: 'sabaku', n: '干し井戸砂漠', lv: 900, foes: ['karakaburi', 'michi', 'tsurisen'], boss: 'douran', kake: ['mike', 'natt', 'shigi'], note: '井戸を掘ると、たいてい昔の柱が出る。' },
    { id: 'bochi', n: '無銘墓地', lv: 1600, foes: ['akari', 'michi', 'kasa'], boss: 'veruda', kake: ['ito', 'baz', 'gonzo'], note: '供え物は、次の朝にはなくなっている。' },
    { id: 'kaitei', n: '沈み棚の海底', lv: 2700, foes: ['sokosarai', 'karakaburi', 'akari'], boss: 'hachiro', kake: ['toto', 'miko', 'doga'], note: '息はできる。理由は考えないほうがいい。' },
    { id: 'getsumen', n: '一番機の着陸跡', lv: 4200, foes: ['michi', 'akari', 'sokosarai', 'kama'], boss: 'yuranagi', kake: ['karo', 'natt', 'sen'], note: '足跡は消えないので、古い順に番号が振ってある。' },
    { id: 'kousoku', n: '料金所あと', lv: 6300, foes: ['inoshishi', 'tsurisen', 'sokosarai', 'kama'], boss: 'gantetsu', kake: ['amane', 'baz', 'shigi'], note: '払う相手はいないが、みな小銭を置いていく。' },
    { id: 'chikurin', n: '節鳴りの竹林', lv: 9000, foes: ['kasa', 'michi', 'akari', 'inoshishi'], boss: 'veruda', kake: ['karo', 'amane', 'miko'], note: '風のない夜に鳴ったら、引き返すこと。' }
  ];
  D.land = {}; D.lands.forEach((l, i) => { l.i = i; D.land[l.id] = l; });
  D.tower = { n: '継ぎ足しの塔', note: '上の階ほど新しい。今も誰かが継ぎ足している。', seats: [10, 30, 70, 150, 300, 500] };

  /* 装備の名前。地方ごとに、武器11種(ARMS の順)、防具3種、装飾品3種 */
  const N = {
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
    { id: 'stone1', n: '召喚の石', q: 1, c: 60, g: 'stone' }, { id: 'stone10', n: '召喚の石', q: 10, c: 600, g: 'stone' }, { id: 'stone100', n: '召喚の石', q: 100, c: 6000, g: 'stone' },
    { id: 'scrap', n: '端材', q: 20, c: 80, g: 'scrap' }, { id: 'scrap10', n: '端材', q: 200, c: 800, g: 'scrap' }
  ];
  D.kakePrice = [30, 45, 80, 160, 400, 1200, 4000]; /* 欠片一つの値段。レア度ごと */
  D.DRAW = 10; /* 一回の召喚に使う石 */
  D.SURE = 50; /* この回数のうちに UR 以上が一度は出る */
})(typeof window !== 'undefined' ? window : self);
