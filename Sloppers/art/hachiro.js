/* ボス「楽長ハチロウ」。幅130・高さ110ほどの大蛸。頭を左上へ反らし、顔は右下を向く。
   脚は八本。付け根は襟と頭の下に隠し、付け根から先まで細くなり続け、先は必ず巻く。 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('hac');
  const NEAR = {
    0: ['.bbb..........', 'cddcbbb.......', 'KKcddccbbb....', 'yyKKKccddcbb..', 'eyyyyKKKcddcbb', 'WeyKKKKyyKKKcb', 'WeyKKKKyyyon..', '.eyyyyyyyyo...', '..nyyyyyoo....', '...ooooo......'],
    1: ['..............', '.bbb..........', 'cddcbbb.......', 'ccdddccbbb....', 'KKKccdddcbbb..', 'eyKKKKKccddcbb', 'eyyKKKyyKKKKcb', '.nyyyyyyyyo...', '..nyyyyyoo....', '...ooooo......'],
    2: ['..............', '..............', '.bbbb.........', 'cddccbbbb.....', 'ccdddccccbbb..', 'cccdddccccccbb', 'KKKcccccccKKKb', '.bbKKKKKKKbb..', '..bbbbbbbb....', '..............'],
    3: ['.bbb..........', 'cddcbbb.......', 'KKcddccbbb....', 'yyKKKccddcbb..', 'eWWWWKKKcddcbb', 'WWWWKKKWyKKKcb', 'WWWWKKKWWyyon.', 'yWWWWWWWyyyo..', '.nyyyyyyyoo...', '..oooooooo....']
  };
  const FAR = {
    0: ['.....bb', '...bbdc', '.bbcdKK', 'bccKKye', 'bKKKKye', '.oKKKye', '.oyyyy.', '..noo..'],
    1: ['.......', '.....bb', '...bbdc', '.bbcddc', 'bccKKKK', '.KKKKye', '.oyyyy.', '..noo..'],
    2: ['.......', '.......', '...bbb.', '.bbcddc', 'bccdccc', 'KKccKKK', '.bKKKb.', '..bbb..'],
    3: ['.....bb', '...bbdc', '.bbcdKK', 'bccKKWy', 'bKWKKWy', '.yWKKWy', '.oyWWy.', '..noo..']
  };

  /* 脚の芯。[始点x, 始点y, 長さ, 太さ, 向き, 六つに分けた区間ごとの曲がり]。z は手前への張り出し。
     手前へ来る脚は途中を太く、奥へ去る脚は細くして遠近をつける */
  const NEARZ = [-0.16, -0.16, -0.1, 0.02, 0.02, 0.2, 0.2, 0.3];
  function spine(q, p, i) {
    const n = 42, P = [], ds = q[2] / n; let x = q[0], y = q[1], a = q[4];
    for (let j = 0; j <= n; j++) {
      const u = j / n, k = q[5 + Math.min(5, Math.floor(u * 6))] * 6 / n, z = 1 + NEARZ[i] * S(PI * Math.min(1, 0.18 + u * 0.95)); P.push([x, y, (q[3] * Math.pow(1 - u, 0.8) + 0.8) * z]);
      a += k + C(p.lag - u * 5 + i * 1.7) * p.amp * u * 0.06; x += C(a) * ds; y += S(a) * ds;
    }
    return P;
  }
  /* 裏が見える幅。巻くほど裏が開き、付け根と伸びた所では裏が隠れる。値は管の断面の位置 */
  function under(q, u) { const side = q[10] < 0 ? -1 : 1, at = i => q[5 + Math.max(0, Math.min(5, i))] * side, g = u * 6 - 0.5, i = Math.floor(g), k = at(i) + (at(i + 1) - at(i)) * (g - i); return u < 0.08 ? 2 : 0.94 - Math.min(0.72, Math.max(0, (k + 0.1) * 0.62)) * Math.min(1, u * 5); }
  function leg(f, q, p, i, back) {
    const side = q[10] < 0 ? -1 : 1, L = q[2], P = spine(q, p, i);
    f.tube(P, { mat: back ? 'hBack' : 'hSkin', sep: 9, self: 9, bias: back ? -0.2 : 0.1, cast: back ? 0 : 3, castA: 1.5, refl: ['hRefl', -0.4, 3],
      pick: (u, v) => (v * side > under(q, u) ? 'hSuck' : null), hold: (u, v) => v * side > under(q, u) - 0.13,
      tex: (X, Y, u, v) => {
        const w = v * side, m = under(q, u), d = u * L;
        if (w > m) return back ? -1.6 : -0.6;                                             /* 裏の地色。粒は後から置く */
        if (w > m - 0.13) return -1.8;
        /* 背の斑。管の丸みに沿って弓なりに曲げ、面の向きを見せる */
        const r = 5 * (1 - u) + 1, c = (d + v * v * r * 0.9 + (Math.floor(d / 9) % 2) * 1.2) % 9, g = Math.abs(w + 0.25) / 0.66; return u > 0.1 && g < 1 && Math.abs(c - 3) < 1.9 * (1 - g * g) + 0.2 ? -1.3 : 0;
      } });
    /* 吸盤。大きい所は縁・くぼみ・影の三段、先へ行くほど小さな粒にする */
    const done = []; for (let j = 4, last = -9; j < P.length - 2; j++) {
      const u = j / (P.length - 1), m = under(q, u), r = P[j][2]; if (m > 0.8) continue; const gap = Math.max(2, r * 0.62); if ((u * L) - last < gap) continue; last = u * L;
      const dx = P[j + 1][0] - P[j - 1][0], dy = P[j + 1][1] - P[j - 1][1], l = Math.hypot(dx, dy) || 1, v = side * Math.min(0.8, (m + 1) / 2 - 0.02), X = P[j][0] - dy / l * v * r, Y = P[j][1] + dx / l * v * r, c = f.pt(X, Y);
      if (done.some(o => Math.hypot(o[0] - c[0], o[1] - c[1]) < gap * 0.8)) continue; done.push(c);
      const lit = Y < P[j][1] ? 1 : 0, t = back ? 'v' : 'w', big = r > 5.2 && !back && m < 0.6;
      const o = { rows: big ? ['.wW.', 'wuuv', 'vuuv', '.vv.'] : r > 2.6 ? [t + (lit && !back ? 'W' : t), 'vu'] : [t] };
      const x0 = Math.round(c[0] - o.rows[0].length / 2), y0 = Math.round(c[1] - o.rows.length / 2); o.rows.forEach((row, yy) => { for (let xx = 0; xx < row.length; xx++) { const k = K[row[xx]]; if (!k) continue; const id = (y0 + yy) * f.W + x0 + xx; if (f.mat[id] !== SL.M.hSuck.id || x0 + xx < 0 || x0 + xx >= f.W) continue; f.val[id] = SUCK[row[xx]]; f.lock[id] = 1; } });
    }
  }
  const SUCK = { u: 1, v: 3, w: 5, W: 7 };

  /* 奥から手前へ。顔は前へ突き出すので、襟はぐるりと全部が顔の後ろ。口の管がいちばん手前 */
  const Z = { 奥の脚: 10, 胴: 20, 手前の脚: 30, 襟の影: 40, 襟の奥: 50, 首の穴: 60, 襟の手前: 65, 袋: 70, 顔: 80, 目: 90, 口: 100 };
  function draw(f, p) {
    p = Object.assign({}, base, p); const part = SL.stack(f, Z); f.push().move(82 + p.x, 126); const by = p.y, hx = p.hx, hy = p.hy + by, L = p.legs;
    const at = q => [q[0] + hx * 0.4, q[1] + by * 0.6, ...q.slice(2)];
    part('奥の脚', () => { for (const i of [0, 1, 2]) leg(f, at(L[i]), p, i, 1); });
    part('胴', () => f.shape([[-20, -40 + by], [0, -48 + by], [24, -40 + by], [28, -26 + by], [16, -14 + by], [-6, -12 + by], [-22, -20 + by]], { mat: 'hBack', r: 14, sep: 9, bias: -0.7 }));
    part('手前の脚', () => { for (const i of [3, 4, 5, 6, 7]) leg(f, at(L[i]), p, i, 0); });

    /* 襟は首に付いて頭と一緒に動く */
    const cx = 5 + hx, cy = -37 + hy, E = (a, r) => [cx + C(a) * 25 * r, cy + S(a) * 11.5 * r - C(a) * 3];
    const pleat = O => { for (const a of O) { const p0 = E(a, 0.62), p1 = E(a, 0.88), p2 = E(a, 1.08), lit = S(a) > 0 ? 0.4 : -0.6; f.tube([[p0[0], p0[1], 1.2], [p1[0], p1[1], 2.2], [p2[0], p2[1], 2.7]], { mat: 'hRuff', sep: 9, self: 0, bias: lit, cast: S(a) > 0.2 ? 5 : 0, castA: 1.7 }); f.dot(p2[0] + 0.4, p2[1] + 0.8, { mat: 'hRuff', lvl: 1 }); } };
    const O = []; for (let i = 0; i < 34; i++) O.push(PI * 2 * i / 34 - PI / 2); O.sort((a, b) => S(a) - S(b));
    part('襟の影', () => f.ell(cx + 3, cy + 13, 29, 9, { on: ['hSkin', 'hSuck', 'hBack'], mat: 'hSkin', sep: 0, dv: -1.2 }));   /* 襟が脚へ落とす影 */
    part('襟の奥', () => pleat(O.filter(a => S(a) < -0.05)));
    part('首の穴', () => f.ell(cx + 1, cy + 1, 18, 8, { mat: 'hDark', lvl: 0, sep: 0 }));
    part('襟の手前', () => pleat(O.filter(a => S(a) >= -0.05)));
    /* 頭。奥の袋 → 顔 → 目の盛り上がり の三つの丸で組む */
    f.push().move(4 + hx, -50 + hy).turn(p.tilt); const sq = 1 + p.br * 0.03, sp = (x, y, a, b) => { f.ell(x, y, a, b, { on: 'hSkin', mat: 'hSkin', sep: 0, dv: -1.4 }); f.ell(x - 0.5, y - 0.6, a * 0.5, b * 0.45, { on: 'hSkin', mat: 'hSkin', sep: 0, dv: 1.8 }); };
    const RF = ['hRefl', -0.44, 3];
    part('袋', () => { f.shape([[14, -25 * sq], [5, -36 * sq], [-9, -39 * sq], [-22, -32 * sq], [-26, -18], [-20, -6], [-8, 0], [8, -4], [17, -14]], { mat: 'hSkin', form: 'sphere', sep: 9, bias: -0.25, max: 6.3, refl: RF });
    for (const q of [[-16, -13, 4, 3], [-2, -32, 3.4, 1.8], [-22, -21, 1.8, 3.2], [5, -26, 2.8, 2.2], [-6, -21, 3, 2.6], [-14, -33, 2, 1.2], [11, -21, 1.6, 2]]) sp(...q);
    f.push().turn(-0.5, -13, -27); f.ell(-13, -27, 4.6, 1.7, { mat: 'hSkin', lvl: 7, sep: 0 }); f.ell(-6, -28, 1.4, 0.9, { mat: 'hSkin', lvl: 7, sep: 0 }); f.pop(); });
    part('顔', () => { f.shape([[-15, -4], [-9, -13], [2, -17], [14, -17], [23, -12], [26, -2], [24, 7], [17, 14], [6, 15], [-5, 11], [-12, 4]], { mat: 'hSkin', form: 'sphere', sep: 1.4, bias: -0.3, max: 6, refl: RF, cast: 3, castA: 1.6 });
    f.line([[-13, -9], [-6, -15], [4, -18.4], [14, -18]], { mat: 'hSkin', on: 'hSkin', dv: -1.6 });
    /* 目の盛り上がり。手前は大きく、奥は縁からはみ出す */
    f.shape([[-10, -4], [-8, -12], [0, -14], [8, -10], [9, -2], [4, 4], [-5, 3]], { mat: 'hSkin', form: 'sphere', sep: 1.6, bias: 0.1, max: 6.2, cast: 2, castA: 1 });
    f.shape([[14, -8], [18, -13], [24, -12], [27.5, -6], [26, 0], [20, 2], [15, -2]], { mat: 'hSkin', form: 'sphere', sep: 1.6, bias: 0, max: 6, cast: 1.5, castA: 1 });
    sp(-9, 6, 1.8, 1.5); sp(12, -13, 1.6, 1); });
    part('目', () => { f.stamp(NEAR[p.eye], -6, -9, K, { rim: 1 }); f.stamp(FAR[p.eye], 17.6, -8, K, { rim: 1 }); });
    f.pop();
    /* 水を吐く口 */
    f.push().move(4 + hx, -50 + hy).turn(p.tilt); part('口', () => { const m = p.mouth; f.tube([[13, 8.6, 4.4], [15.4, 11, 4.6 + m * 0.8]], { mat: 'hSkin', sep: 9, bias: -0.3, max: 5, refl: RF }); f.ell(16.2, 11.8, 3.7 + m, 3.2 + m, { mat: 'hSkin', lvl: 5, sep: 1.6 }); f.ell(16.7, 12.3, 2.5 + m, 2 + m, { mat: 'hDark', lvl: 0, sep: 0 }); f.ell(17, 13.2 + m * 0.8, 1.3 + m * 0.6, 0.7 + m * 0.4, { mat: 'hDark', lvl: 5, sep: 0 }); });
    f.pop(); part.go();
    f.pop();
  }

  const REST = [
    [-10, -36, 96, 7, PI + 0.12, 0.1, 0.5, 0.6, 0.3, 1.6, 3.2],
    [20, -36, 94, 7, -0.35, -0.1, -0.5, -0.6, -0.2, -1.6, -3.2],
    [-12, -32, 88, 7, PI - 0.05, 0.2, 0.1, -0.4, -0.8, -1.6, -3],
    [-14, -30, 96, 8, 2.75, 0.1, -0.3, 0.4, 0.8, 1.7, 3.2],
    [22, -31, 94, 8, 0.3, 0.2, -0.4, -0.4, 0.6, 1.6, 3.2],
    [-8, -28, 102, 9, 2.2, 0.3, 0.5, 0.6, 0.9, 1.7, 3.2],
    [16, -28, 102, 9, 0.95, -0.2, -0.5, -0.6, -0.8, -1.7, -3.2],
    [0, -27, 92, 9, 2.1, 0.1, -0.7, -0.9, -0.5, -1.6, -3]
  ];
  for (const q of REST) { q[2] *= 0.76; q[3] *= 0.92; }
  const pose = o => REST.map((q, i) => { const r = q.slice(), m = o[i]; if (m) { if (m.L) r[2] = m.L * 0.78; if (m.a !== undefined) r[4] = m.a; if (m.k) m.k.forEach((v, j) => { r[5 + j] = v; }); } return r; });
  const base = { x: 0, y: 0, hx: 0, hy: 0, br: 0, tilt: 0, mouth: 0, eye: 0, lag: 0, amp: 1, legs: REST }, ST = ['eye'];
  const idle = []; for (let i = 0; i < 20; i++) { const t = i / 20 * PI * 2; idle.push({ d: 100, p: { y: S(t) * 1.4, hy: S(t - 0.6) * 1.2, hx: S(t - 0.4) * 0.8, br: S(t - 0.3), tilt: S(t - 0.8) * 0.02, lag: t, mouth: Math.max(0, S(t - 1)) * 0.5, eye: i === 13 || i === 15 ? 1 : i === 14 ? 2 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  const up = pose({ 4: { a: -1, k: [-0.5, -0.4, 0.5, 1, 1.4, 2.4], L: 104 }, 6: { a: 0.5, k: [-0.3, -0.6, -0.4, -0.6, -1.6, -3] } }), slam = pose({ 4: { a: 0.42, k: [0.1, 0.1, -0.05, -0.15, -0.3, -0.7], L: 107 }, 6: { a: 1.1 } }), after = pose({ 4: { a: 0.35, k: [0.05, 0.05, -0.1, -0.3, -0.8, -1.8], L: 106 } });
  const attack = SL.keys(base, [
    { t: 0 },
    { t: 260, e: 'o', p: { hx: -5, hy: 1, y: 2, tilt: -0.1, legs: up, eye: 0, lag: 1 } },
    { t: 500, e: 'io', p: { hx: -7, hy: 2, tilt: -0.13, br: 1, legs: up, eye: 3, lag: 2.2 } },
    { t: 640, e: 'i', p: { hx: 7, hy: 2, y: 2, tilt: 0.13, br: -1, legs: slam, lag: 2.8, amp: 0.4 } },
    { t: 760, e: 'o', p: { hx: 8, hy: 4, y: 3, tilt: 0.15, legs: slam, lag: 3.2 } },
    { t: 960, e: 'io', p: { hx: 4, hy: 2, y: 2, tilt: 0.06, legs: after, eye: 0, amp: 1, lag: 4.4 } },
    { t: 1320, e: 'io', p: home(6.28) }
  ], 24, ST);
  const recoil = REST.map(q => { const r = q.slice(); r[2] *= 0.93; for (let j = 5; j < 11; j++) r[j] *= 1.12; return r; });
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 3 } },
    { t: 90, e: 'o', p: { x: -3, hx: -6, hy: 3, y: 2, tilt: -0.14, br: -1.5, legs: recoil, mouth: 1.2, amp: 2 } },
    { t: 300, e: 'io', p: { hx: -4, tilt: 0.05, hy: 1, legs: REST, eye: 2, mouth: 0.4, lag: 1.6 } },
    { t: 680, e: 'io', p: home(3) }
  ], 24, ST);
  SL.chars = SL.chars || {}; SL.chars.hachiro = { w: 190, h: 150, ox: 82, oy: 126, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
