/* 武器と体術の絵と動き。武器は体の絵に描き込まず、使う間だけ拳のドットに合わせて重ねる。
   振る武器は「腕を伸ばして構える → 肩から一本で振る → 腕の延長に刃を残して止める」の三段で組む。
   肘を曲げるのは、弓の弦を引く手だけ。エフェクトはここでは描かない。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI, B = SL.heroBase || {}, K = SL.key('arms');
  /* 武器の向きは、斜めの線が階段状にそろう角度だけを使う（横と縦が 0・1/4・1/2・1/1 の比） */
  const Q4 = [0, Math.atan(0.25), Math.atan(0.5), PI / 4, Math.atan(2), Math.atan(4)];
  SL.snap = a => { const n = Math.floor(a / (PI / 2)), r = a - n * PI / 2; let b = PI / 2; for (const q of Q4) if (Math.abs(q - r) < Math.abs(b - r)) b = q; return n * PI / 2 + b; };
  /* 武器の点図。上が刃先。g は握る段と桁で、拳の真ん中のドットに重なる。向きに合わせて回し、点を拾い直す */
  function art(rows, gx, gy) {
    const w = rows[0].length, h = rows.length, rad = Math.ceil(Math.hypot(Math.max(gx, w - gx), Math.max(gy, h - gy))) + 1;
    const draw = (f, q) => {
      const c = C(q.a), s = S(q.a), L = [], o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]);
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) { const u = R(x * c + y * s + gx), v = R(-x * s + y * c + gy); if (u < 0 || v < 0 || u >= w || v >= h) continue; const k = K[rows[v][u]]; if (k) L.push([X + x, Y + y, k]); }
      f.dots(L, 1);
    };
    draw.size = [w, h, gx, gy]; return draw;
  }
  /* 横向きに書いた点図（左が先）を立てる */
  const upright = rows => Array.from(rows[0], (_, x) => rows.map(r => r[x]).reverse().join(''));
  const rep = (r, n) => Array(n).fill(r);
  /* 弓。背丈の半分。左へふくらむ弧で、拳の真ん中を通る。弦と矢は胴の手前を通るので over で別に重ねる */
  const BN = 8, bend = q => 3 + q.pull;
  function bow(f, q) {
    const o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]), L = [], b = bend(q);
    for (let i = -BN; i <= BN; i++) { const x = R(X + (i * i) / (BN * BN) * b), a = Math.abs(i); L.push([x, Y + i, K[a > 6 ? 'n' : a < 2 ? 'y' : 'o']]); if (a < 6) L.push([x + 1, Y + i, K.n]); }
    f.dots(L, 1);
  }
  function string(f, q) {
    const o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]), h = f.pt(q.hand[0], q.hand[1]), M = [], tx = R(X + bend(q)), hx = q.pull > 0.15 ? R(h[0]) - 1 : tx;
    for (let i = -BN; i <= BN; i++) if (q.pull > 0.15 || Math.abs(i) > 1) M.push([R(tx + (hx - tx) * (1 - Math.abs(i) / BN)), Y + i, K.W]); f.dots(M, 0);
    if (q.ar) { const A = []; for (let x = X - 4; x <= hx; x++) A.push([x, Y, K[x < X - 1 ? 'W' : x > hx - 3 ? 'h' : 'y']]); A.push([X - 3, Y - 1, K.h], [X - 3, Y + 1, K.g], [hx - 1, Y - 1, K.W], [hx - 1, Y + 1, K.h]); f.dots(A, 1); }
  }
  /* 銃。左が銃口。手前の手で引き金の後ろを握り、奥の手で先台を下から支える */
  const GUN = ['.d..............hd......', 'hWWWhhhhhhhhhhhhggdo....', 'ggggggggyooooooogddooo..', '........nnnnnn.d.dnnoooo', '...............dd..nnnoo', '.....................nno'];
  /* two は奥の手が握る所（手前の手から刃の方へ何点か）。low は下から支える深さ。far は奥の手で持つ印。
     柄は拳3点ぶんに、上は鍔、下は柄頭が必ずのぞく長さにする */
  SL.arms = {
    sword: { name: '剣', two: 0, draw: art(['..W..', '..Wh.', '.WWh.', ...rep('.WWh.', 12), 'yyyyo', '..n..', '..o..', '..n..', '..y..'], 2, 17) },
    great: { name: '大剣', two: 3, draw: art(['...W...', '...Wh..', '..WWh..', '..WWhg.', ...rep('.WWhgg.', 15), 'yyyyooo', '..yno..', '...n...', '...o...', '...n...', '...o...', '...n...', '..yyo..'], 3, 23) },
    axe: { name: '斧', two: 5, draw: art(['....yo....', '.hh.yo.hg.', 'WWhgyoghhg', 'WWhgyoghhg', 'WWhgyoghhg', '.Whgyoghg.', '..h.yo.g..', ...rep('....yo....', 4), '....on....', ...rep('....yo....', 4), '....on....', '....yo....', '....on....'], 4, 16) },
    mace: { name: '棍棒', two: 0, draw: art(['..hhg..', '.hWhgd.', 'hWhhggd', 'hhhgggd', '.hggdd.', '..gdd..', '..yo...', ...rep('..yo...', 8), '..on...', '..yo...', '..yo...', '..on...'], 2, 16) },
    spear: { name: '槍', two: 11, draw: art(['...W...', '...Wh..', '..WWh..', '..WWhg.', '.WWWhgg', '..Whgg.', '...hg..', '..ddd..', ...rep('...y...', 5), '...o...', ...rep('...y...', 5), '...o...', ...rep('...y...', 5), '...o...', ...rep('...y...', 4), '...d...'], 3, 24) },
    rapier: { name: '小剣', two: 0, draw: art(['.W..', ...rep('.W..', 7), ...rep('.Wh.', 7), 'yyyo', '.n..', '.o..', '.n..', '.y..'], 1, 17) },
    bow: { name: '弓', two: 0, far: 1, draw: bow, over: string },
    gun: { name: '銃', two: 7, low: 2, draw: art(upright(GUN), 2, 18) },
    magic: { name: '魔法', two: 0, draw: null },
    punch: { name: 'パンチ', two: 0, draw: null },
    kick: { name: 'キック', two: 0, draw: null }
  };

  /* ---- 動き ---- */
  const base = SL.heroBase, ST = ['face', 'st', 'ne', 'fe', 'nk', 'fk', 'nt', 'ft', 'wp', 'two', 'ar', 'sw', 'sf'], keys = L => SL.keys(base, L, 30, ST), idle = [];
  const home = lag => Object.assign({}, base, { lag, st: 1 }), rest = { tw: 0, x: -2, y: 0, lean: 0, fh: [-1.4, 7], nh: [1.8, 7], ff: [-3.4, 0], nf: [3.4, 0], tail: 0, face: 0, lag: 4.8 };
  /* 待機: 楽に立つ。胸が1点だけ沈み、髪と布が遅れてついてくる */
  for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; idle.push({ d: i < 6 ? 110 : 95, p: { st: 1, y: S(t) < -0.1 ? 1 : 0, lag: t - 1.2, face: i === 9 ? 1 : 0 } }); }

  /* ---- 重さの違い ----
     go は対決での [動き出し, 着く, 離れる, 戻る]ミリ秒、hit は当たる瞬間と所 [ミリ秒, x, y]。武器ごとの間合いもこの中で決める。
     軽い武器ほど溜めが短く手数が多い。重い武器ほど溜めと振り切りの止めが長い。振る二、三コマだけは、どれも同じ速さ */
  const G5 = { ff: [-5, 0], nf: [5, 0] }, wide = { ff: [-8, 0], nf: [7.6, 0] }, drop = { wp: 0, two: 0, sw: 0 };
  /* 振り下ろす二コマ。腕は曲げず、肩を軸に角度だけで回す。顔の前を横切る角度のコマは作らない */
  const cut = (t, fin, o) => [{ t: t - 35, e: 'h', p: Object.assign({ sw: 1, al: 9.6, tw: 2.4, x: -7, y: 1, lean: -0.14, aa: -1.46, wr: 0.7, ff: [-8, -2], ft: 2, nf: [6.6, 0], nt: 0, tail: 0.5 }, o) }, { t: t - 1, e: 'l', p: Object.assign({ al: 9.8, x: -12, y: 2, jy: 0, lean: -0.42, tw: 3, ft: 0, nt: 1, tail: 0.9 }, wide, fin) }];
  const stand = (t, end) => [{ t: t + 10, e: 'h', p: drop }, { t: end - 160, e: 'io', p: Object.assign({}, rest, { jy: 0 }) }, { t: end, e: 'o', p: home(5.1) }];

  /* 剣: 一太刀で斬り下ろし、振り切った低い所で短く止める。剣先は上げず、足を引きながら手もとへ収める */
  const sword = keys([
    { t: 0 }, { t: 40, e: 'h', p: { sw: 1, aa: 2.9, al: 7.6, wr: 0.2 } }, { t: 100, e: 'o', p: Object.assign({ y: 1, x: 2, lean: 0.14, aa: 2, wr: -0.4, al: 8.6, fh: [-4, 6.4], face: 2, lag: 0.8 }, G5) }, { t: 101, e: 'h', p: { wp: 1 } },
    { t: 210, e: 'o', p: { x: 5, y: 1.4, lean: 0.34, al: 9, aa: 0.5, wr: 0.42, fh: [-6, 5.6], ff: [-5.4, -1.6], ft: 2, nf: [6.4, 0], tail: 0, lag: 1.6 } }, { t: 330, e: 'io', p: { x: 6, aa: 0.66, wr: 0.5 } },
    ...cut(400, { aa: -1.95, wr: -0.08, fh: [-3, 7.4] }), { t: 434, e: 'l', p: { x: -13.4, y: 2.4, aa: -1.98, wr: -0.04, nt: 0 } }, { t: 480, e: 'o', p: { y: 2.2, aa: -2, tail: 0.6, lag: 2 } }, { t: 590, e: 'o', p: { x: -14, tail: 0.25, lag: 2.8 } },
    { t: 700, e: 'io', p: { x: -9, y: 1.2, aa: -2, wr: 0, lean: -0.12, tw: 0.8, al: 8.8, ff: [-5.6, 0], nf: [5.4, 0], nh: [-7.8, 3.8], tail: 0.1, lag: 3.6 } }, ...stand(700, 950)
  ]);
  /* 大剣: 刃先を後ろの地面へ引きずって溜め、腰で持ち上げ、頭の上を大きく回して叩きつける。一度跳ね、そのまま長く止まる */
  const great = keys([
    { t: 0 }, { t: 40, e: 'h', p: { sw: 1, aa: 2.9, al: 7.6, wr: 0.1 } }, { t: 150, e: 'o', p: Object.assign({ y: 1, x: 2, lean: 0.12, aa: 2.4, wr: -0.5, al: 8.6, fh: [-4, 6.4], face: 2, lag: 0.8 }, G5) }, { t: 151, e: 'h', p: { wp: 1 } },
    { t: 320, e: 'o', p: { x: 6, y: 2.4, lean: 0.42, tw: -1.6, aa: 2.1, wr: -0.36, al: 9.2, fh: [2, 7.4], ff: [-4.6, 0], nf: [7, 0], lag: 1.6 } }, { t: 530, e: 'io', p: { x: 9, y: 3, lean: 0.5, tw: -2, ff: [-4, -2], ft: 2, lag: 2.3 } },
    { t: 566, e: 'l', p: { x: 7, y: 1, lean: 0.36, tw: -1, aa: 1.3, wr: 0.3, al: 9.6, fh: [3, 5] } }, { t: 600, e: 'l', p: { x: 3, y: -1, jy: -3, lean: 0.24, tw: 0, aa: 0.3, wr: 0.55, ff: [-3, -1], nf: [4.6, 0], nt: 1, tail: 0.2 } }, { t: 601, e: 'h', p: { two: 1 } },
    ...cut(666, { aa: -2.12, wr: 0.3, y: 2.2 }, { jy: -2 }), { t: 700, e: 'l', p: { y: 1.6, aa: -1.98, wr: 0.3, nt: 0 } }, { t: 734, e: 'l', p: { y: 2.4, aa: -2.1, x: -13 } }, { t: 980, e: 'o', p: { x: -14, y: 2.4, lean: -0.46, tail: 0.2, lag: 3.2 } },
    { t: 1140, e: 'io', p: { x: -11, y: 1.6, lean: -0.24, tw: 1, aa: -1.9, wr: 0.24, al: 9, tail: 0.05, lag: 4, nh: [-7.1, 5.1] } }, ...stand(1140, 1420)
  ]);
  /* 斧: 背伸びして振りかぶり、まっすぐ打ち込む。刃が地面に食い込むので、腰を引いて引き抜く */
  const axe = keys([
    { t: 0 }, { t: 40, e: 'h', p: { sw: 1, aa: 2.9, al: 7.6, wr: 0.2 } }, { t: 140, e: 'o', p: Object.assign({ y: 1.6, x: 2, lean: 0.1, aa: 2.1, wr: -0.5, al: 8.6, fh: [-4, 6.4], face: 2, lag: 0.8 }, G5) }, { t: 141, e: 'h', p: { wp: 1 } },
    { t: 320, e: 'o', p: { x: 4, y: -0.6, lean: 0.34, aa: 0.34, wr: 0.5, al: 9.4, two: 1, ff: [-4, 0], nf: [5, 0], ft: 1, nt: 1, lag: 1.6 } }, { t: 500, e: 'io', p: { x: 5, y: -1, lean: 0.4, aa: 0.46, wr: 0.62, lag: 2.3 } }, { t: 533, e: 'l', p: { x: 2, y: 0.4, lean: 0.2, nt: 0, ft: 0 } },
    ...cut(600, { aa: -2.06, wr: 0.26, y: 2.4 }), { t: 634, e: 'l', p: { y: 2.8, nt: 0 } }, { t: 800, e: 'o', p: { x: -12.6, tail: 0.2, lag: 3 } },
    { t: 866, e: 'o', p: { x: -9, y: 3, lean: -0.12, tw: 1, aa: -2.06, wr: 0.4, ff: [-8.6, 0], nf: [6, 0] } }, { t: 900, e: 'l', p: { x: -6, y: 1, lean: 0.14, aa: -1.72, wr: 0.7, tw: 0, ff: [-6, -1.6], ft: 2, tail: -0.1 } }, { t: 1000, e: 'o', p: { x: -4, y: 1, lean: 0.06, aa: -1.9, wr: 0.4, ff: [-5, 0], ft: 0, lag: 3.8, nh: [-8.6, 2.9] } }, ...stand(1000, 1260)
  ]);
  /* 棍棒: 片手で担ぎ、跳び上がって体ごと落ちる。頭の重さで一度大きく跳ね返る */
  const mace = keys([
    { t: 0 }, { t: 40, e: 'h', p: { sw: 1, aa: 2.9, al: 7.6, wr: 0.2 } }, { t: 110, e: 'o', p: Object.assign({ y: 1.6, x: 2, lean: 0.14, aa: 2.1, wr: -0.5, al: 8.6, fh: [-4, 6.4], face: 2, lag: 0.8 }, G5) }, { t: 111, e: 'h', p: { wp: 1 } },
    { t: 250, e: 'o', p: { x: 5, y: 3, lean: 0.3, al: 9, aa: 0.6, wr: 0.5, fh: [-6, 5.6], nf: [6, 0], lag: 1.6 } }, { t: 340, e: 'io', p: { x: 6, y: 3.6 } },
    { t: 380, e: 'l', p: { x: 3, y: -0.6, jy: -4, aa: 0.5, ff: [-3, -1], ft: 2, nf: [4, 0], nt: 2, tail: -0.1 } }, { t: 450, e: 'o', p: { x: -2, jy: -8, y: 0, aa: 0.4, ff: [-3.6, -2.4], nf: [3, -1.6], tail: 0 } }, { t: 484, e: 'l', p: { x: -4, jy: -7, lean: 0.2 } },
    ...cut(566, { aa: -1.98, wr: -0.06, fh: [-3, 7.4], y: 3.4 }, { jy: -4, ff: [-7, -1.6], nf: [5, -1.6], nt: 2 }), { t: 599, e: 'l', p: { aa: -1.6, wr: 0.36, y: 1.8, nt: 0 } }, { t: 650, e: 'l', p: { aa: -1.94, wr: 0, y: 3, x: -13 } }, { t: 780, e: 'o', p: { x: -13.4, tail: 0.3, lag: 2.8 } },
    { t: 900, e: 'io', p: { x: -9, y: 1, lean: -0.1, tail: 0.1, tw: 1, al: 8.8, aa: -2, nh: [-7.6, 4.4], lag: 3.6 } }, ...stand(900, 1160)
  ]);
  const L = -PI / 2;
  /* 槍: 深く引いて長く溜め、体ごと一直線に伸びる。突き切った所からもう1点だけ押し込み、手もとへ素早く引き戻す */
  const S1 = { nh: [6.6, 4.8], wa: L, two: 1 }, spear = keys([
    { t: 0 }, { t: 120, e: 'o', p: Object.assign({ y: 1, x: 2, face: 2, nh: [5, 6], fh: [-4, 6], wa: L, lag: 0.8 }, G5) }, { t: 130, e: 'h', p: Object.assign({ wp: 1 }, S1) },
    { t: 320, e: 'o', p: Object.assign({ x: 6, y: 2, lean: 0.4, tw: -1.4, ff: [-4.6, 0], nf: [7, 0], tail: 0, lag: 1.6 }, S1) }, { t: 500, e: 'io', p: { x: 8, y: 2.4, ff: [-4, -1.6], ft: 2, lag: 2.2 } },
    { t: 533, e: 'l', p: { x: -4, y: 1.6, lean: -0.1, tw: 1.6, nh: [0.6, 5.4], two: 0.8, ff: [-7, -1], tail: 0.4 } }, { t: 566, e: 'l', p: { x: -14, y: 2.4, lean: -0.44, tw: 4, nh: [-5.4, 5.6], two: 0.6, ff: [-8.4, 0], ft: 0, nf: [8.2, 0], nt: 1, tail: 0.9 } }, { t: 600, e: 'l', p: { x: -15.4, lean: -0.5, tw: 4.6 } },
    { t: 780, e: 'o', p: { x: -16, nt: 0, tail: 0.3, lag: 3 } }, { t: 860, e: 'o', p: { x: -11, y: 1.4, lean: 0, tw: 0, nh: [5.6, 5], two: 1, ff: [-6, 0], nf: [6.4, 0], tail: -0.1, lag: 3.4 } }, { t: 950, e: 'io', p: { x: -8, tail: 0 } }, ...stand(950, 1200)
  ]);
  /* 小剣: 手首だけの速い突きを二つ見せてから、膝を深く折って踏み込む */
  const rapier = keys([
    { t: 0 }, { t: 90, e: 'o', p: Object.assign({ y: 1, x: 2, face: 2, nh: [4, 5], fh: [-3, 6.6], wa: L, lag: 0.8 }, G5) }, { t: 100, e: 'h', p: { wp: 1 } }, { t: 230, e: 'o', p: { x: 3, y: 1.6, lean: 0.12, nh: [1, 4.4], ff: [-5.6, 0], nf: [6, 0], tail: 0, lag: 1.4 } }, { t: 290, e: 'io', p: { nh: [2.6, 4.4] } },
    { t: 333, e: 'l', p: { x: -4, lean: -0.1, tw: 2, nh: [-8.8, 1.6], ff: [-7, 0], tail: 0.4 } }, { t: 366, e: 'l', p: { x: -4.6 } }, { t: 420, e: 'o', p: { x: -2, lean: 0.04, tw: 0, nh: [-0.6, 3.8], tail: 0.1, lag: 2 } },
    { t: 466, e: 'l', p: { x: -7, lean: -0.14, tw: 2.4, nh: [-8.8, 0.2], ff: [-7.4, 0], tail: 0.5 } }, { t: 500, e: 'l', p: { x: -7.6 } }, { t: 600, e: 'o', p: { x: -3, y: 2.6, lean: 0.24, tw: -1.4, nh: [6.4, 4.6], ff: [-5, -1.4], ft: 2, tail: 0, lag: 2.6 } }, { t: 666, e: 'l', p: { x: -2.4 } },
    { t: 700, e: 'l', p: { x: -11, y: 2, lean: -0.2, tw: 2.6, nh: [-7, 2], ff: [-8, -1], tail: 0.6 } }, { t: 733, e: 'l', p: { x: -17, y: 3.4, lean: -0.5, tw: 4.4, nh: [-8.8, 0.8], fh: [4, 6.6], ff: [-8.6, 0], ft: 0, nf: [8.8, 0], nt: 1, tail: 0.9 } }, { t: 880, e: 'o', p: { x: -18, nt: 0, tail: 0.25, lag: 3.4 } },
    { t: 960, e: 'o', p: { x: -12, y: 1.2, lean: 0, tw: 0, nh: [-2, 5], fh: [-1, 7], ff: [-6, 0], nf: [6, 0], tail: -0.1 } }, { t: 1010, e: 'io', p: { x: -9 } }, ...stand(1010, 1250)
  ]);
  /* 弓。弓を持つ奥の腕は伸ばしたまま。弦を引く手だけ、あごへ寄せるので肘が後ろへ出る。放った手は後ろへまっすぐ跳ねる */
  const shoot = keys([
    { t: 0 }, { t: 120, e: 'o', p: { y: 1, ff: [-5.4, 0], nf: [5.4, 0], fh: [-6, 5], nh: [-5, 5], face: 2, lag: 0.8 } }, { t: 130, e: 'h', p: { wp: 1, ar: 1 } },
    { t: 290, e: 'io', p: { fh: [-8.6, 0.4], nh: [-7.6, 1], pull: 0.2, x: 1, tail: 0 } }, { t: 450, e: 'o', p: { nh: [1.4, 0.4], nb: 1, pull: 1, lean: 0.16, x: 2 } }, { t: 510, e: 'l', p: { x: 2.4 } },
    { t: 520, e: 'h', p: { pull: 0, ar: 0, nh: [7.4, 1], nb: 0, lean: 0.28, x: 4, tail: 0.3 } }, { t: 566, e: 'l', p: { tail: 0.45, nh: [8.4, 0.2], x: 5, lean: 0.34, ff: [-5, -1], ft: 2 } }, { t: 660, e: 'o', p: { nh: [7.8, 3.4], x: 3.4, lean: 0.16, ff: [-5.4, 0], ft: 0, lag: 2.4 } },
    { t: 820, e: 'io', p: { tail: 0, lag: 3, nh: [6, 5.4], fh: [-7, 4] } }, { t: 830, e: 'h', p: { wp: 0 } }, { t: 1010, e: 'io', p: Object.assign({}, rest, { x: 0 }) }, { t: 1160, e: 'o', p: home(5.1) }
  ]);
  /* 銃。床尾を肩へ当て、両腕を伸ばして支える。撃った反動で上体が後ろへ跳ね、銃口が上がる */
  const aim = { nh: [-5.4, 2.4], wa: -PI / 2, two: 1 };
  const fire = keys([
    { t: 0 }, { t: 110, e: 'o', p: { y: 1, x: 1, nh: [1, 6], fh: [-4, 6], wa: -1.9, ff: [-5, 0], nf: [5, 0], face: 2, lag: 0.8 } }, { t: 120, e: 'h', p: { wp: 1, two: 1, wa: -1.82 } },
    { t: 270, e: 'o', p: Object.assign({ x: 1, y: 2, lean: -0.18, ff: [-6.6, 0], nf: [6.6, 0], tail: 0, lag: 1.6 }, aim) }, { t: 495, e: 'l', p: { lag: 2 } },
    { t: 500, e: 'h', p: { x: 4, lean: 0.2, wa: -1.32, nh: [-4.6, 2.4], tail: 0.4, nt: 1 } }, { t: 540, e: 'l', p: { x: 7.4, lean: 0.42, wa: -1.2, ff: [-6, -2], ft: 2, nf: [6.8, 0], tail: 0.6 } }, { t: 620, e: 'o', p: { x: 8, lean: 0.3, ff: [-5.6, 0], ft: 0, tail: 0.3 } }, { t: 760, e: 'io', p: Object.assign({ x: 2, lean: -0.1, nt: 0, tail: 0.1, lag: 3 }, aim) },
    { t: 900, e: 'l', p: { lag: 3.4 } }, { t: 915, e: 'h', p: { wp: 0, two: 0 } }, { t: 1010, e: 'io', p: Object.assign({}, rest, { x: 0 }) }, { t: 1160, e: 'o', p: home(5.1) }
  ]);
  /* 魔法。両手を高く広げて集め、体の後ろへ引いてから、伸ばした片手で放つ */
  const cast = keys([
    { t: 0 }, { t: 130, e: 'o', p: { y: 1, nh: [3.4, 7], fh: [-3.4, 7], ff: [-4.4, 0], nf: [4.4, 0], face: 1, lag: 0.8, sf: 1 } }, { t: 140, e: 'h', p: { sw: 1, aa: 2.6, al: 8 } },
    { t: 330, e: 'o', p: { y: -1, jy: -2, x: 1, lean: 0.1, hy: -1, aa: 0.62, al: 9, fh: [-6.6, -5.4], nt: 1, ft: 1, tail: 0.1, lag: 1.6 } }, { t: 600, e: 'io', p: { y: -1.4, jy: -5, ff: [-3.4, -0.6], nf: [3.4, -1.4], aa: 0.5, fh: [-6, -6], tail: 0.35, lag: 3 } },
    { t: 610, e: 'h', p: { nt: 0, ft: 0, face: 2 } }, { t: 690, e: 'i', p: { y: 2.6, jy: 0, x: 5, lean: 0.24, hy: 0, aa: 2, al: 8.6, nh: [7.8, 3.6], fh: [-6, 5], ff: [-5.4, 0], nf: [6.4, 0], tail: 0 } }, { t: 705, e: 'h', p: { sw: 0 } },
    { t: 745, e: 'l', p: { x: -5, y: 2, lean: -0.4, tw: 4, nh: [-9.4, 0.2], fh: [4.6, 6.4], ff: [-8, 0], nf: [7, 0], tail: 0.8 } }, { t: 860, e: 'o', p: { x: -6, tail: 0.5, lag: 3.8 } }, { t: 1080, e: 'io', p: { tail: 0.1, lag: 4.4 } },
    { t: 1210, e: 'io', p: Object.assign({}, rest, { x: 0, sf: 0 }) }, { t: 1360, e: 'o', p: home(5.1) }
  ]);
  /* パンチ。両の拳を前へ出して構え、手前の腕を後ろへ引き、踏み込んで打つ */
  const punch = keys([
    { t: 0 }, { t: 120, e: 'o', p: { y: 1.4, x: 2, lean: 0.1, nh: [-5.6, 3.4], fh: [-7, 0.6], ff: [-5, 0], nf: [5, 0], face: 2, lag: 0.8, sf: 1 } }, { t: 220, e: 'io', p: { x: 3 } },
    { t: 265, e: 'l', p: { x: -4, lean: -0.14, tw: -1.8, fh: [-9.6, -0.4], nh: [5, 6], ff: [-7, 0], tail: 0.3 } }, { t: 300, e: 'l', p: { x: -4.6 } }, { t: 400, e: 'o', p: { x: 0, y: 2.4, lean: 0.16, tw: -2, fh: [-7, 2.4], nh: [7, 4.6], tail: 0.1, lag: 1.8 } },
    { t: 455, e: 'l', p: { x: -8, lean: -0.24, tw: 3, nh: [-9, -0.4], fh: [-1, 7.6], ff: [-8, 0], nf: [6.8, 0], tail: 0.6 } }, { t: 490, e: 'l', p: { x: -13, y: 2.4, lean: -0.5, tw: 4.8, nt: 1, ff: [-8.4, 0], nf: [8.2, 0], tail: 0.9 } },
    { t: 530, e: 'l', p: { x: -14.2, nt: 0 } }, { t: 660, e: 'o', p: { x: -14.6, tail: 0.4, lag: 2.8 } }, { t: 760, e: 'o', p: { x: -11, y: 1.2, lean: -0.1, nh: [-5.6, 3], fh: [-6, 2.4], ff: [-6, 0], nf: [5.6, 0], tail: 0, tw: 0.6, lag: 3.6 } }, { t: 890, e: 'io', p: Object.assign({}, rest, { sf: 0 }) }, { t: 1060, e: 'o', p: home(5.1) }
  ]);
  /* キック。膝をたたんで上げ、足の裏で押し出し、たたんでから下ろす。両腕は伸ばして釣り合いを取る */
  const kick = keys([
    { t: 0 }, { t: 130, e: 'o', p: { y: 2, x: 3, lean: 0.1, nh: [4, 6.4], fh: [-6, 5], ff: [-4, 0], nf: [6, 0], face: 2, lag: 0.8 } },
    { t: 300, e: 'o', p: { y: 0, x: 0, lean: 0.24, nh: [6, 5], fh: [-7.4, 3], ff: [0, 0], nf: [-3, -5], nt: 2, tail: 0.1, lag: 1.6 } }, { t: 420, e: 'io', p: { x: 2, lean: 0.34, nf: [-2.4, -5.6] } },
    { t: 440, e: 'h', p: { nt: 3 } }, { t: 480, e: 'l', p: { x: -11, y: 0, lean: 0.62, nh: [7.6, 3.6], fh: [-7.6, 2], ff: [2, 0], ft: 1, nf: [-13.4, -7], tail: 0.8 } },
    { t: 516, e: 'l', p: { x: -13, lean: 0.7 } }, { t: 610, e: 'o', p: { x: -13.4, tail: 0.4 } }, { t: 680, e: 'io', p: { lean: 0.3 } }, { t: 690, e: 'h', p: { nt: 2, ft: 0, nf: [-4, -5] } }, { t: 800, e: 'io', p: { x: -8, lean: 0, y: 1, nh: [4, 6.4], fh: [-5, 5.6], nf: [3, 0], ff: [-4, 0], tail: 0.1, lag: 3.6 } }, { t: 805, e: 'h', p: { nt: 0 } },
    { t: 920, e: 'io', p: rest }, { t: 1080, e: 'o', p: home(5.1) }
  ]);
  const attack = { sword, great, axe, mace, spear, rapier, bow: shoot, gun: fire, magic: cast, punch, kick };
  /* 被弾: 胸を押されて上体が後ろへ流れ、膝をつきかけて立ち直る。腕は伸びたまま振られる。目を閉じるだけで、口は描かない */
  const hurt = keys([
    { t: 0, p: { face: 3 } },
    { t: 70, e: 'o', p: { x: 5, y: 1, lean: 0.6, hx: 0.6, fh: [-7.6, -1.6], nh: [2.4, 7.6], ff: [-5, -2.4], ft: 2, nf: [5.4, 0], tail: 0, lag: 0.5 } },
    { t: 200, e: 'o', p: { x: 7, y: 3, lean: 0.2, hx: -1, hy: 1, fh: [-5.4, 5.4], nh: [1.4, 7.8], ff: [-4, 0], ft: 0, nf: [6, 0], tail: 0.1, lag: 1.4 } },
    { t: 380, e: 'io', p: { lean: 0.12, lag: 2 } },
    { t: 620, e: 'io', p: home(3) }
  ]);
  const go = { sword: [60, 360, 620, 900], great: [170, 625, 1000, 1360], axe: [110, 560, 900, 1220], mace: [330, 545, 800, 1120], spear: [130, 530, 840, 1160], rapier: [40, 300, 920, 1200] };
  const hit = { sword: [400, -31, -6], great: [666, -37, -4], axe: [600, -35, -5], mace: [566, -37, -5], spear: [566, -46, -6], rapier: [334, -33, -11] };
  for (const k in go) Object.assign(SL.arms[k], { go: go[k], hit: hit[k] });
  SL.moves = { idle, attack, hurt };
})(typeof window !== 'undefined' ? window : globalThis);
