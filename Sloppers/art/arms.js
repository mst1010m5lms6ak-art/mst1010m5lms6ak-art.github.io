/* 武器と体術の絵と動き（第22章 完全規格準拠）。武器は体の絵に描き込まず、使う間だけ拳のドットに合わせて重ねる。
   肘は動作の役割で使い分ける：構え・溜め・引き・走り・弓引き・銃・パンチ構え・キック釣り合い・被弾では肘を曲げ、
   振り抜き・突き切り・放出の瞬間だけ腕を伸ばす。全アクティブ動作で奥の腕を釣り合いとして見せる（sf: 1）。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, R = Math.round, PI = Math.PI, K = SL.key('arms');
  /* 武器の向きは、斜めの線が階段状にそろう角度だけを使う（横と縦が 0・1/4・1/2・1/1 の比） */
  const Q4 = [0, Math.atan(0.25), Math.atan(0.5), PI / 4, Math.atan(2), Math.atan(4)];
  SL.snap = a => { const n = Math.floor(a / (PI / 2)), r = a - n * PI / 2; let b = PI / 2; for (const q of Q4) if (Math.abs(q - r) < Math.abs(b - r)) b = q; return n * PI / 2 + b; };
  /* 武器の点図。上が刃先。g は握る段と桁で、拳の真ん中のドットに重なる。向きに合わせて回し、点を拾い直す */
  function art(rows, gx, gy) {
    const w = rows[0].length, h = rows.length, rad = Math.ceil(Math.hypot(Math.max(gx, w - gx), Math.max(gy, h - gy))) + 1;
    const draw = (f, q) => {
      const c = C(q.a), s = S(q.a), L = [], o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]);
      for (let y = -rad; y <= rad; y++) for (let x = -rad; x <= rad; x++) {
        const u = R(x * c + y * s + gx), v = R(-x * s + y * c + gy);
        if (u < 0 || v < 0 || u >= w || v >= h) continue;
        const k = K[rows[v][u]];
        if (k) L.push([X + x, Y + y, k]);
      }
      f.dots(L, 1);
    };
    draw.size = [w, h, gx, gy]; return draw;
  }
  const upright = rows => Array.from(rows[0], (_, x) => rows.map(r => r[x]).reverse().join(''));
  const rep = (r, n) => Array(n).fill(r);
  /* 弓。背丈の半分（17点）。左へふくらむ弧で、拳の真ん中を通る。弦と矢は胴の手前を通るので over で別に重ねる */
  const BN = 8, bend = q => 3 + q.pull;
  function bow(f, q) {
    const o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]), L = [], b = bend(q);
    for (let i = -BN; i <= BN; i++) {
      const x = R(X + (i * i) / (BN * BN) * b), a = Math.abs(i);
      L.push([x, Y + i, K[a > 6 ? 'n' : a < 2 ? 'y' : 'o']]);
      if (a < 6) L.push([x + 1, Y + i, K.n]);
    }
    f.dots(L, 1);
  }
  function string(f, q) {
    const o = f.pt(q.x, q.y), X = R(o[0]), Y = R(o[1]), h = f.pt(q.hand[0], q.hand[1]), M = [], tx = R(X + bend(q)), hx = q.pull > 0.15 ? R(h[0]) - 1 : tx;
    for (let i = -BN; i <= BN; i++) if (q.pull > 0.15 || Math.abs(i) > 1) M.push([R(tx + (hx - tx) * (1 - Math.abs(i) / BN)), Y + i, K.W]);
    f.dots(M, 0);
    if (q.ar) {
      const A = [];
      for (let x = X - 4; x <= hx; x++) A.push([x, Y, K[x < X - 1 ? 'W' : x > hx - 3 ? 'h' : 'y']]);
      A.push([X - 3, Y - 1, K.h], [X - 3, Y + 1, K.g], [hx - 1, Y - 1, K.W], [hx - 1, Y + 1, K.h]);
      f.dots(A, 1);
    }
  }
  const GUN = ['.d..............hd......', 'hWWWhhhhhhhhhhhhggdo....', 'ggggggggyooooooogddooo..', '........nnnnnn.d.dnnoooo', '...............dd..nnnoo', '.....................nno'];
  /* two は奥の手が握る所（手前の手から刃の方へ何点か、大剣のみ hero.js 側で柄頭側 -3.5 へ配す）。low は下から支える深さ。far は奥の手で持つ印 */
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
  const base = SL.heroBase, ST = ['face', 'st', 'ne', 'fe', 'nk', 'fk', 'nt', 'ft', 'wp', 'two', 'ar', 'sw', 'sf'];
  const keys = L => SL.keys(base, L, 30, ST), idle = [];
  /* 待機: 楽に立つ。胸が1点だけ沈み、髪と布が遅れてついてくる */
  for (let i = 0; i < 12; i++) { const t = i / 12 * PI * 2; idle.push({ d: i < 6 ? 110 : 95, p: { st: 1, y: S(t) < -0.1 ? 1 : 0, lag: t - 1.2, face: i === 9 ? 1 : 0 } }); }

  const home = lag => Object.assign({}, base, { lag, st: 1, sf: 0 });
  const rest = { tw: 0, x: -1.5, y: 0, lean: 0, fh: [-1.0, 6.6], nh: [0.8, 6.8], nb: 0.3, fb: 0.3, ff: [-2.8, 0], nf: [2.8, 0], tail: 0, face: 0, lag: 4.8, sf: 1 };
  const G4 = { ff: [-4.2, 0], nf: [4.2, 0] }, lunge = { ff: [-5.6, 0], nf: [5.8, 0] }, drop = { wp: 0, two: 0, sw: 0 };
  const stand = (t, end) => [{ t: t + 10, e: 'h', p: drop }, { t: end - 160, e: 'io', p: Object.assign({}, rest, { jy: 0 }) }, { t: end, e: 'o', p: home(5.1) }];

  /* 振り下ろし二コマ。t-36でaaを同期してからt-35でsw:1に切替えるため途中角度の異常補間が起きない */
  const cut = (t, fin, o) => [
    { t: t - 36, e: 'h', p: { aa: -1.42, wr: 0.62 } },
    { t: t - 35, e: 'h', p: Object.assign({ sw: 1, al: 7.9, nb: 0, tw: 2.0, x: -6, y: 0.8, lean: -0.14, aa: -1.42, wr: 0.62, ff: [-5.6, -1.0], ft: 2, nf: [4.8, 0], nt: 0, fh: [3.2, 5.4], fb: 0.55, tail: 0.5 }, o) },
    { t: t - 1, e: 'l', p: Object.assign({ al: 8.0, nb: 0, x: -11, y: 1.4, jy: 0, lean: -0.34, tw: 2.8, ft: 0, nt: 1, fh: [4.2, 4.8], fb: 0.65, tail: 0.9 }, lunge, fin) }
  ];

  /* 剣: 肩越しに肘を曲げてコンパクトに担ぎ、あご下を通して水平〜左下へ流し止め */
  const sword = keys([
    { t: 0, p: { sf: 1 } },
    { t: 100, e: 'o', p: Object.assign({ y: 0.8, x: 1.5, lean: 0.14, nh: [2.2, 0.8], nb: 0.85, ep: [0.85, 0.55], em: 2.2, wa: 0.55, fh: [-4.0, 4.4], fb: 0.65, face: 2, lag: 0.8 }, G4) },
    { t: 101, e: 'h', p: { wp: 1 } },
    { t: 220, e: 'o', p: { x: 4.5, y: 1.2, lean: 0.28, tw: -1.2, nh: [2.8, -2.6], nb: 0.9, ep: [0.7, 0.7], em: 2.4, wa: 0.75, fh: [-4.8, 3.8], fb: 0.75, ff: [-4.4, -0.8], ft: 2, nf: [4.8, 0], tail: 0, lag: 1.6 } },
    { t: 330, e: 'io', p: { x: 5.2, nh: [3.2, -3.0], wa: 0.85 } },
    ...cut(400, { aa: -1.85, wr: 0.05, y: 1.4, fh: [4.4, 4.6], fb: 0.7 }),
    { t: 440, e: 'l', p: { x: -12.2, y: 1.6, aa: -1.88, wr: 0.08, nt: 0 } },
    { t: 500, e: 'o', p: { y: 1.5, aa: -1.9, tail: 0.5, lag: 2.1 } },
    { t: 600, e: 'o', p: { x: -12.5, tail: 0.2, lag: 2.8 } },
    { t: 720, e: 'io', p: { x: -8, y: 0.8, sw: 0, nh: [-4.6, 4.6], nb: 0.65, wa: -1.9, lean: -0.1, tw: 0.6, ff: [-4.4, 0], nf: [4.4, 0], fh: [-1.2, 6.2], fb: 0.4, tail: 0.08, lag: 3.6 } },
    ...stand(720, 950)
  ]);

  /* 大剣: 接地踏み込みのまま両手で肩上へ担ぎ上げ、地面近くへ重く叩きつけて長く止める */
  const great = keys([
    { t: 0, p: { sf: 1 } },
    { t: 140, e: 'o', p: Object.assign({ y: 1.0, x: 2, lean: 0.16, nh: [3.4, 1.8], nb: 0.82, wa: 1.05, fh: [0.5, 4.0], fb: 0.6, face: 2, lag: 0.8 }, G4) },
    { t: 141, e: 'h', p: { wp: 1, two: 1 } },
    { t: 340, e: 'o', p: { x: 5.0, y: 1.8, jy: 0, lean: 0.34, tw: -2.0, nh: [3.8, 0.8], nb: 0.85, wa: 1.18, ff: [-4.2, 0], nf: [5.4, 0], lag: 1.6 } },
    { t: 515, e: 'io', p: { x: 5.8, y: 1.4, jy: 0, lean: 0.36, tw: -2.0, nh: [2.4, -3.4], nb: 0.9, ep: [0.65, 0.75], em: 2.4, wa: 0.92, ff: [-4.0, 0], ft: 0, nf: [5.2, 0], nt: 0, lag: 2.3 } },
    { t: 590, e: 'l', p: { x: 2.2, y: 0.2, jy: 0, lean: 0.16, tw: -0.6, nh: [1.0, -4.6], nb: 0.75, wa: 0.58, ff: [-4.0, 0], ft: 0, nf: [4.6, 0], nt: 1, tail: 0.2 } },
    ...cut(666, { aa: -2.14, wr: 0.22, y: 1.8, jy: 0, lean: -0.38, tw: 3.0, two: 1 }, { jy: 0, two: 1, wr: 0.52 }),
    { t: 706, e: 'l', p: { y: 1.6, aa: -2.06, wr: 0.22, nt: 0, two: 1 } },
    { t: 746, e: 'l', p: { y: 2.0, aa: -2.14, x: -12.0, two: 1 } },
    { t: 980, e: 'o', p: { x: -12.4, y: 1.9, lean: -0.36, tail: 0.15, lag: 3.2, two: 1 } },
    { t: 1140, e: 'io', p: { x: -9.5, y: 1.2, sw: 0, lean: -0.18, tw: 0.8, nh: [-4.6, 4.8], nb: 0.65, wa: -1.95, two: 1, tail: 0.05, lag: 4.0 } },
    ...stand(1140, 1420)
  ]);

  /* 斧: 初コマから肩担ぎ角で構え、背伸び＋両肘曲げで高く振りかぶり、斜め下へ食い込ませて腰を引いて引き抜く */
  const axe = keys([
    { t: 0, p: { sf: 1 } },
    { t: 140, e: 'o', p: Object.assign({ y: 1.0, x: 2, lean: 0.14, nh: [2.4, -0.4], nb: 0.85, ep: [0.7, 0.7], em: 2.4, wa: 0.52, face: 2, lag: 0.8 }, G4) },
    { t: 141, e: 'h', p: { wp: 1, two: 1 } },
    { t: 330, e: 'o', p: { x: 4.0, y: -0.4, lean: 0.26, tw: -1.4, nh: [2.2, -4.2], nb: 0.88, ep: [0.65, 0.75], em: 2.4, wa: 0.78, two: 1, ff: [-3.8, 0], nf: [4.6, 0], ft: 1, nt: 1, lag: 1.6 } },
    { t: 495, e: 'io', p: { x: 4.8, y: -0.6, lean: 0.32, nh: [2.6, -4.4], wa: 0.9, lag: 2.3 } },
    { t: 530, e: 'l', p: { x: 1.5, y: 0.4, lean: 0.14, nt: 0, ft: 0 } },
    ...cut(600, { aa: -2.06, wr: 0.16, y: 1.8, two: 1 }, { two: 1 }),
    { t: 640, e: 'l', p: { y: 2.1, nt: 0, two: 1 } },
    { t: 790, e: 'o', p: { x: -11.4, tail: 0.15, lag: 3.0, two: 1 } },
    { t: 870, e: 'o', p: { x: -8.5, y: 2.0, sw: 0, lean: 0.1, tw: 0.6, nh: [-4.2, 4.2], nb: 0.85, wa: -1.8, two: 1, ff: [-5.6, 0], nf: [4.8, 0] } },
    { t: 920, e: 'l', p: { x: -5.5, y: 0.8, lean: 0.2, nh: [-1.8, 3.4], nb: 0.9, wa: -1.15, tw: 0, two: 1, ff: [-4.4, -0.8], ft: 2, tail: -0.1 } },
    { t: 1020, e: 'o', p: { x: -4, y: 0.8, lean: 0.06, nh: [-3.6, 4.2], nb: 0.75, wa: -1.55, ff: [-4.2, 0], ft: 0, lag: 3.8 } },
    ...stand(1020, 1260)
  ]);

  /* 棍棒: 片手で肘を曲げて肩に担ぎ、小跳び(jy=-3)から叩きつけ、頭の重さで軽く跳ね返る */
  const mace = keys([
    { t: 0, p: { sf: 1 } },
    { t: 110, e: 'o', p: Object.assign({ y: 1.0, x: 2, lean: 0.14, nh: [2.2, 0.2], nb: 0.85, ep: [0.75, 0.65], em: 2.3, wa: 0.55, fh: [-3.8, 4.4], fb: 0.65, face: 2, lag: 0.8 }, G4) },
    { t: 111, e: 'h', p: { wp: 1 } },
    { t: 250, e: 'o', p: { x: 4.5, y: 1.8, lean: 0.26, tw: -1.2, nh: [2.6, -2.6], nb: 0.92, ep: [0.7, 0.7], em: 2.4, wa: 0.88, fh: [-4.6, 3.8], fb: 0.75, nf: [5.0, 0], lag: 1.6 } },
    { t: 340, e: 'io', p: { x: 5.0, y: 2.0 } },
    { t: 405, e: 'l', p: { x: 1.0, y: 0, jy: -2.0, lean: 0.12, nh: [2.2, -3.4], nb: 0.85, wa: 0.78, ff: [-3.0, -0.4], ft: 2, nf: [3.2, -0.2], nt: 2, tail: -0.05 } },
    { t: 480, e: 'o', p: { x: -2.2, jy: -3.0, y: 0, nh: [1.6, -3.8], nb: 0.8, wa: 0.65, ff: [-3.4, -0.8], nf: [3.2, -0.6], tail: 0 } },
    { t: 525, e: 'l', p: { x: -3.2, jy: -2.4, nh: [1.0, -4.0], wa: 0.45 } },
    ...cut(566, { aa: -2.04, wr: 0.0, fh: [4.2, 4.4], fb: 0.7, y: 2.0 }, { jy: -1.2, ff: [-5.2, -0.6], nf: [4.6, -0.4], nt: 2 }),
    { t: 620, e: 'l', p: { sw: 0, nh: [-5.2, 2.2], nb: 0.72, wa: -1.15, y: 1.2, nt: 0, fh: [3.8, 4.8], fb: 0.7 } },
    { t: 690, e: 'o', p: { nh: [-5.6, 3.8], nb: 0.45, wa: -1.65, y: 1.7, x: -11.8 } },
    { t: 800, e: 'o', p: { x: -12.0, tail: 0.25, lag: 2.8 } },
    { t: 910, e: 'io', p: { x: -8.5, y: 0.8, lean: -0.08, tail: 0.08, tw: 0.6, nh: [-4.4, 4.6], nb: 0.6, fh: [-1.4, 6.0], fb: 0.45, lag: 3.6 } },
    ...stand(910, 1160)
  ]);

  const L = -PI / 2;
  /* 槍: 手前肘を腰後ろへ曲げて深く引き溜め、踏み込んで一直線に突き切る */
  const spear = keys([
    { t: 0, p: { sf: 1 } },
    { t: 120, e: 'o', p: Object.assign({ y: 0.8, x: 2, face: 2, nh: [2.6, 4.0], nb: 0.85, ep: [0.95, 0.3], em: 2.5, fh: [-4.2, 4.2], fb: 0.65, wa: L, lag: 0.8 }, G4) },
    { t: 130, e: 'h', p: { wp: 1, two: 1 } },
    { t: 320, e: 'o', p: { x: 5.2, y: 1.6, lean: 0.3, tw: -1.6, nh: [3.8, 3.6], nb: 0.92, ep: [0.98, 0.2], em: 2.7, two: 1, wa: L, ff: [-4.2, 0], nf: [5.4, 0], tail: 0, lag: 1.6 } },
    { t: 495, e: 'io', p: { x: 6.4, y: 1.8, nh: [4.4, 3.4], ff: [-4.0, -0.8], ft: 2, lag: 2.2 } },
    { t: 530, e: 'l', p: { x: -3.5, y: 1.2, lean: -0.1, tw: 1.4, nh: [-1.2, 4.0], nb: 0.45, two: 0.78, ff: [-5.4, -0.6], tail: 0.4 } },
    { t: 566, e: 'l', p: { x: -12.5, y: 1.8, lean: -0.38, tw: 3.2, nh: [-6.8, 2.8], nb: 0, two: 0.62, ff: [-6.0, 0], ft: 0, nf: [6.0, 0], nt: 1, tail: 0.9 } },
    { t: 605, e: 'l', p: { x: -13.8, lean: -0.42, tw: 3.5, nh: [-7.4, 2.6], two: 0.58 } },
    { t: 780, e: 'o', p: { x: -14.2, nt: 0, tail: 0.25, lag: 3.0 } },
    { t: 870, e: 'o', p: { x: -9.5, y: 1.0, lean: 0, tw: 0, nh: [3.0, 4.0], nb: 0.85, two: 1, ff: [-4.6, 0], nf: [4.8, 0], tail: -0.05, lag: 3.4 } },
    { t: 950, e: 'io', p: { x: -7, tail: 0 } },
    ...stand(950, 1200)
  ]);

  /* 小剣: 肘を曲げて脇へ構え、三連の突きだけ一直線に伸ばす。奥の腕は後ろへ上げて釣り合い */
  const rapier = keys([
    { t: 0, p: { sf: 1 } },
    { t: 95, e: 'o', p: Object.assign({ y: 0.8, x: 1.5, face: 2, nh: [-1.6, 3.6], nb: 0.88, ep: [0.92, 0.35], em: 2.3, fh: [4.4, 1.4], fb: 0.55, wa: L, lag: 0.8 }, G4) },
    { t: 100, e: 'h', p: { wp: 1 } },
    { t: 230, e: 'o', p: { x: 2.5, y: 1.2, lean: 0.1, nh: [0.4, 3.6], nb: 0.92, fh: [5.0, 0.6], fb: 0.6, ff: [-4.4, 0], nf: [4.8, 0], tail: 0, lag: 1.4 } },
    { t: 285, e: 'io', p: { nh: [1.4, 3.6] } },
    { t: 334, e: 'l', p: { x: -3.5, lean: -0.12, tw: 1.8, nh: [-7.8, 1.4], nb: 0, fh: [5.4, -0.2], fb: 0.45, ff: [-5.2, 0], tail: 0.4 } },
    { t: 368, e: 'l', p: { x: -4.2 } },
    { t: 420, e: 'o', p: { x: -1.5, lean: 0.04, tw: 0, nh: [-0.6, 3.4], nb: 0.9, fh: [4.8, 0.8], fb: 0.6, tail: 0.1, lag: 2.0 } },
    { t: 466, e: 'l', p: { x: -6.2, lean: -0.16, tw: 2.2, nh: [-7.8, 0.4], nb: 0, fh: [5.6, -0.4], fb: 0.4, ff: [-5.6, 0], tail: 0.5 } },
    { t: 500, e: 'l', p: { x: -6.8 } },
    { t: 600, e: 'o', p: { x: -2.5, y: 1.8, lean: 0.22, tw: -1.4, nh: [2.8, 3.8], nb: 0.95, ep: [0.95, 0.3], em: 2.6, fh: [5.2, 0.8], fb: 0.65, ff: [-4.2, -0.8], ft: 2, tail: 0, lag: 2.6 } },
    { t: 665, e: 'l', p: { x: -2.0 } },
    { t: 700, e: 'l', p: { x: -9.5, y: 1.4, lean: -0.22, tw: 2.4, nh: [-6.4, 1.6], nb: 0.2, ff: [-5.8, -0.5], tail: 0.6 } },
    { t: 735, e: 'l', p: { x: -15.0, y: 2.0, lean: -0.42, tw: 3.5, nh: [-7.9, 0.8], nb: 0, fh: [6.0, -0.6], fb: 0.35, ff: [-6.2, 0], ft: 0, nf: [6.2, 0], nt: 1, tail: 0.9 } },
    { t: 880, e: 'o', p: { x: -15.6, nt: 0, tail: 0.22, lag: 3.4 } },
    { t: 965, e: 'o', p: { x: -10.0, y: 0.8, lean: 0, tw: 0, nh: [-1.4, 4.2], nb: 0.8, fh: [1.6, 5.6], fb: 0.5, ff: [-4.6, 0], nf: [4.6, 0], tail: -0.05 } },
    { t: 1015, e: 'io', p: { x: -7.5 } },
    ...stand(1015, 1250)
  ]);

  /* 弓: 奥腕まっすぐ左へ押し、手前腕は顎下へ引き肘を水平後方（肩高さ）へ張る */
  const shoot = keys([
    { t: 0, p: { sf: 1 } },
    { t: 120, e: 'o', p: { y: 0.8, ff: [-4.4, 0], nf: [4.4, 0], fh: [-6.0, 3.6], fb: 0.3, nh: [-4.8, 3.6], nb: 0.6, ep: [0.95, 0.15], em: 2.6, face: 2, lag: 0.8 } },
    { t: 130, e: 'h', p: { wp: 1, ar: 1 } },
    { t: 290, e: 'io', p: { tw: 1.2, fh: [-7.9, 0.6], fb: 0, nh: [-6.4, 1.0], nb: 0.4, ep: [1.0, 0.08], em: 3.2, pull: 0.2, x: 0.8, ff: [-4.8, 0], nf: [4.6, 0], tail: 0 } },
    { t: 455, e: 'o', p: { tw: 1.8, y: 1.2, fh: [-7.9, 0.6], fb: 0, nh: [-0.4, 1.3], nb: 1.0, ep: [1.0, 0.08], em: 3.3, pull: 1.0, lean: 0.14, x: 1.8, ff: [-5.0, 0], nf: [4.8, 0] } },
    { t: 515, e: 'l', p: { x: 2.0 } },
    { t: 520, e: 'h', p: { pull: 0, ar: 0, y: 0.8, tw: 1.2, nh: [4.6, 1.8], nb: 0.55, ep: [0.9, 0.4], em: 2.4, lean: 0.24, x: 3.4, tail: 0.3 } },
    { t: 575, e: 'l', p: { tail: 0.4, nh: [5.4, 1.6], nb: 0.45, x: 4.0, lean: 0.28, ff: [-4.2, -0.6], ft: 2 } },
    { t: 670, e: 'o', p: { nh: [4.2, 4.0], nb: 0.55, x: 2.4, lean: 0.12, tw: 0.4, ff: [-4.4, 0], ft: 0, lag: 2.4 } },
    { t: 825, e: 'io', p: { tail: 0, lag: 3.0, nh: [2.4, 5.4], nb: 0.5, fh: [-5.8, 3.8], fb: 0.25 } },
    { t: 835, e: 'h', p: { wp: 0 } },
    { t: 1010, e: 'io', p: Object.assign({}, rest, { x: 0 }) },
    { t: 1160, e: 'o', p: home(5.1) }
  ]);

  /* 銃: 胸上〜肩高さで構え、後ろ肘を肋骨後ろへ曲げ前肘で銃身下支え。発射反動で銃身が顔前で跳ね上体が反る */
  const aim = { tw: 1.4, nh: [-3.2, 0.8], nb: 0.9, ep: [0.85, 0.55], em: 2.4, fb: 0.55, fp: [0.4, 0.9], fm: 2.0, wa: -PI / 2, two: 1 };
  const fire = keys([
    { t: 0, p: { sf: 1 } },
    { t: 110, e: 'o', p: { y: 0.8, x: 1, nh: [0.4, 4.2], nb: 0.75, fh: [-3.6, 4.2], fb: 0.6, wa: -1.85, ff: [-4.4, 0], nf: [4.4, 0], face: 2, lag: 0.8 } },
    { t: 120, e: 'h', p: { wp: 1, two: 1, wa: -1.75 } },
    { t: 270, e: 'o', p: Object.assign({ x: 0.6, y: 1.4, lean: -0.14, ff: [-5.4, 0], nf: [5.4, 0], tail: 0, lag: 1.6 }, aim) },
    { t: 495, e: 'l', p: { lag: 2.0 } },
    { t: 500, e: 'h', p: { x: 4.0, y: 1.0, lean: 0.28, hx: 1.0, hy: -0.5, tw: 0.6, wa: -1.32, nh: [-3.0, 0.5], nb: 0.9, fb: 0.65, tail: 0.4, nt: 1 } },
    { t: 550, e: 'l', p: { x: 6.8, y: 1.4, lean: 0.4, hx: 1.2, wa: -1.26, nh: [-2.8, 0.4], ff: [-4.8, -1.2], ft: 2, nf: [5.6, 0], tail: 0.55 } },
    { t: 635, e: 'o', p: { x: 6.4, y: 1.6, lean: 0.24, hx: 0.4, hy: 0, ff: [-5.0, 0], ft: 0, tail: 0.25 } },
    { t: 775, e: 'io', p: Object.assign({ x: 1.4, y: 1.2, lean: -0.1, hx: 0, nt: 0, tail: 0.08, lag: 3.0 }, aim) },
    { t: 900, e: 'l', p: { lag: 3.4 } },
    { t: 915, e: 'h', p: { wp: 0, two: 0 } },
    { t: 1010, e: 'io', p: Object.assign({}, rest, { x: 0 }) },
    { t: 1160, e: 'o', p: home(5.1) }
  ]);

  /* 魔法: 接地〜1px小浮きで両肘を曲げて顔横〜胸上に集め、片手を前へ伸ばして放つ */
  const cast = keys([
    { t: 0, p: { sf: 1 } },
    { t: 130, e: 'o', p: { y: 1.0, nh: [-2.8, 2.2], nb: 0.85, ep: [0.85, 0.55], em: 2.3, fh: [-4.6, 1.8], fb: 0.8, fp: [0.35, 0.92], fm: 2.1, ff: [-3.8, 0], nf: [3.8, 0], face: 1, lag: 0.8 } },
    { t: 330, e: 'o', p: { y: 0, jy: -0.8, x: 0.8, lean: 0.1, hy: -0.6, nh: [-4.2, -1.6], nb: 0.85, ep: [0.8, 0.6], em: 2.5, fh: [-6.4, -2.6], fb: 0.72, fp: [0.25, 0.96], fm: 2.2, nt: 1, ft: 1, tail: 0.2, lag: 1.8 } },
    { t: 520, e: 'io', p: { y: -0.4, jy: -1.6, hy: -1.0, nh: [-3.2, -2.6], nb: 0.92, fh: [-5.6, -3.6], fb: 0.8, tail: 0.4, lag: 2.8 } },
    { t: 600, e: 'h', p: { nt: 0, ft: 0, face: 2 } },
    { t: 690, e: 'i', p: { y: 1.6, jy: 0, x: 3.5, lean: 0.2, tw: -1.6, hy: 0, nh: [2.4, 2.6], nb: 0.92, ep: [0.95, 0.3], em: 2.6, fh: [-4.2, 3.0], fb: 0.72, ff: [-4.4, 0], nf: [5.0, 0], tail: 0 } },
    { t: 745, e: 'l', p: { x: -4.8, y: 1.4, lean: -0.34, tw: 3.0, nh: [-7.9, 0.2], nb: 0, fh: [4.2, 4.2], fb: 0.65, ff: [-5.6, 0], nf: [5.4, 0], tail: 0.85 } },
    { t: 880, e: 'o', p: { x: -5.4, tail: 0.45, lag: 3.8 } },
    { t: 1080, e: 'io', p: { x: -4.0, nh: [-6.2, 2.2], nb: 0.4, tail: 0.1, lag: 4.4 } },
    { t: 1210, e: 'io', p: Object.assign({}, rest, { x: 0 }) },
    { t: 1360, e: 'o', p: home(5.1) }
  ]);

  /* パンチ: 両肘90°ガード → 奥手ジャブ → 手前肘後ろ引き → 手前ストレート（打ち手だけ真っ直ぐ） */
  const punch = keys([
    { t: 0, p: { sf: 1 } },
    { t: 120, e: 'o', p: { y: 1.0, x: 1.5, lean: -0.06, nh: [-2.8, 2.4], nb: 0.92, ep: [0.85, 0.55], em: 2.3, fh: [-4.4, 1.4], fb: 0.88, fp: [0.5, 0.85], fm: 2.2, ff: [-4.2, 0], nf: [4.4, 0], face: 2, lag: 0.8 } },
    { t: 215, e: 'io', p: { x: 2.2 } },
    { t: 265, e: 'l', p: { x: -3.5, y: 1.2, lean: -0.18, tw: -2.2, fh: [-7.9, 0.2], fb: 0, nh: [-1.2, 2.4], nb: 0.92, ff: [-5.4, 0], nf: [4.8, 0], tail: 0.35 } },
    { t: 305, e: 'l', p: { x: -4.0 } },
    { t: 400, e: 'o', p: { x: 0.5, y: 1.6, lean: 0.16, tw: -2.0, fh: [-4.4, 2.0], fb: 0.85, nh: [2.8, 3.2], nb: 0.95, ep: [0.96, 0.25], em: 2.7, tail: 0.1, lag: 1.8 } },
    { t: 455, e: 'l', p: { x: -7.5, lean: -0.26, tw: 2.6, nh: [-7.9, 0.0], nb: 0, fh: [2.8, 3.6], fb: 0.88, ff: [-5.8, 0], nf: [5.4, 0], tail: 0.65 } },
    { t: 490, e: 'l', p: { x: -12.0, y: 1.6, lean: -0.38, tw: 3.4, nh: [-7.9, 0.0], nb: 0, nt: 1, ff: [-6.0, 0], nf: [6.0, 0], tail: 0.9 } },
    { t: 620, e: 'o', p: { x: -12.8, nt: 0, nh: [-7.9, 0.0], nb: 0, tail: 0.35, lag: 2.8 } },
    { t: 765, e: 'o', p: { x: -8.5, y: 0.8, lean: -0.06, nh: [-2.8, 2.6], nb: 0.88, fh: [-4.0, 2.2], fb: 0.82, ff: [-4.6, 0], nf: [4.6, 0], tail: 0, tw: 0.4, lag: 3.6 } },
    { t: 895, e: 'io', p: rest },
    { t: 1060, e: 'o', p: home(5.1) }
  ]);

  /* キック: 膝を前へ畳み、軸足接地＆控えめ後傾で骨長6.6pxいっぱいに押し出し蹴り（かかと〜すね一直線、両肘曲げでバランス） */
  const kick = keys([
    { t: 0, p: { sf: 1 } },
    { t: 130, e: 'o', p: { y: 1.2, x: 2.2, lean: 0.06, nh: [-1.8, 3.2], nb: 0.85, fh: [-3.8, 2.4], fb: 0.8, ff: [-3.6, 0], nf: [4.6, 0], face: 2, lag: 0.8 } },
    { t: 300, e: 'o', p: { y: 0.2, x: 0, lean: 0.18, nh: [1.4, 3.6], nb: 0.88, ep: [0.9, 0.4], em: 2.3, fh: [-4.4, 2.0], fb: 0.82, ff: [0.4, 0], nf: [-3.4, -3.8], nt: 2, tail: 0.1, lag: 1.6 } },
    { t: 415, e: 'io', p: { x: 1.2, lean: 0.24, nf: [-3.2, -4.2] } },
    { t: 435, e: 'h', p: { nt: 3 } },
    { t: 480, e: 'l', p: { x: -9.5, y: 0.4, lean: 0.38, nh: [4.6, 3.4], nb: 0.55, ep: [0.85, 0.55], em: 2.2, fh: [-4.8, 2.2], fb: 0.78, ff: [1.2, 0], ft: 0, nf: [-11.8, -6.8], tail: 0.8 } },
    { t: 525, e: 'l', p: { x: -11.4, lean: 0.4 } },
    { t: 620, e: 'o', p: { x: -11.6, tail: 0.35 } },
    { t: 680, e: 'io', p: { lean: 0.22 } },
    { t: 690, e: 'h', p: { nt: 2, ft: 0, nf: [-3.2, -3.8] } },
    { t: 800, e: 'io', p: { x: -7.0, lean: 0, y: 0.6, nh: [1.0, 5.2], nb: 0.5, fh: [-3.0, 4.4], fb: 0.5, nf: [2.6, 0], ff: [-3.2, 0], tail: 0.08, lag: 3.6 } },
    { t: 805, e: 'h', p: { nt: 0 } },
    { t: 920, e: 'io', p: rest },
    { t: 1080, e: 'o', p: home(5.1) }
  ]);

  const attack = { sword, great, axe, mace, spear, rapier, bow: shoot, gun: fire, magic: cast, punch, kick };
  /* 被弾: のけ反り→よろめき着地→踏ん張り起こしの3拍子。目を閉じるだけで口は描かない */
  const hurt = keys([
    { t: 0, p: { face: 3, sf: 1 } },
    { t: 75, e: 'o', p: { x: 4.5, y: 0.2, lean: 0.44, hx: 1.0, nh: [-2.4, 2.6], nb: 0.88, ep: [0.9, 0.45], em: 2.3, fh: [-4.8, 0.6], fb: 0.8, ff: [-4.0, -1.8], ft: 2, nf: [4.2, 0], nt: 0, tail: 0, lag: 0.5 } },
    { t: 185, e: 'o', p: { x: 7.0, y: 2.0, lean: 0.16, hx: -0.8, hy: 0.8, nh: [-1.2, 4.4], nb: 0.72, fh: [-3.4, 3.8], fb: 0.65, ff: [-4.4, 0], ft: 0, nf: [5.0, 0], tail: 0.15, lag: 1.4 } },
    { t: 330, e: 'io', p: { x: 5.0, y: 1.0, lean: -0.06, hx: 0, hy: 0, nh: [-0.6, 5.4], nb: 0.55, fh: [-2.2, 5.2], fb: 0.5, ff: [-3.8, 0], nf: [4.0, 0], lag: 2.2 } },
    { t: 470, e: 'io', p: { x: 2.0, y: 0.2, lean: 0, nh: [0.2, 6.6], nb: 0.35, fh: [-1.2, 6.4], fb: 0.35, ff: [-2.8, 0], nf: [2.8, 0], lag: 2.8 } },
    { t: 620, e: 'io', p: home(3.0) }
  ]);

  const go = { sword: [60, 360, 620, 900], great: [170, 625, 1000, 1360], axe: [110, 560, 900, 1220], mace: [330, 545, 800, 1120], spear: [130, 530, 840, 1160], rapier: [40, 300, 920, 1200] };
  const hit = { sword: [400, -31, -6], great: [666, -37, -4], axe: [600, -35, -5], mace: [566, -37, -5], spear: [566, -46, -6], rapier: [334, -33, -11] };
  for (const k in go) Object.assign(SL.arms[k], { go: go[k], hit: hit[k] });
  SL.moves = { idle, attack, hurt };
})(typeof window !== 'undefined' ? window : globalThis);
