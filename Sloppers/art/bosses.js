/* Sloppers art pack: bosses.js (hachiro, douran, raigou, veruda, gantetsu, yuranagi) */
/* === art/hachiro.js === */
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
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 79, (u, t, g) => ({ y: S(t * 2) * 1.8, hy: S(t * 2 - 0.7) * 1.4, hx: 2 + S(t) * 1.6, br: S(t * 2 - 0.4) * 0.8, tilt: 0.03 + S(t) * 0.035, lag: t, amp: 1.5, legs: REST.map((q, i) => { const r = q.slice(), b = t + i * 2.2; r[2] *= 1 + S(b) * 0.07; r[4] += C(b) * 0.09; for (let j = 5; j < 11; j++) r[j] += S(b - (j - 5) * 0.7) * 0.2; return r; }) }));
  SL.chars = SL.chars || {}; SL.chars.hachiro = { w: 190, h: 150, ox: 82, oy: 126, draw, base, step: 44, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/douran.js === */
/* ボス「鐘呑みドウラン」。胸を右下へ張り、翼を高く上げ、頭を胸より前へ突き出して吠える四つ足の竜。
   体の大半は暗く落とし、筋の稜と板の上の縁だけを明るくする。内側の線は黒でなく地色の暗い段。色は暗い青緑の体と銅色の腹の二つが主役で、翼は暗い赤紫、光る色は目だけ。
   重なりは 奥の翼 → 尾 → 奥の脚 → 胴 → 手前の翼 → 後ろ脚 → 首 → 手前の前脚 → 鐘 → 頭。頭が必ずいちばん手前。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。点の数をタコ（約7700点）にそろえる。頭は体より大きめの縮尺で描く */
  const ZM = 0.6;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('dou'), mix = (a, b, t) => a + (b - a) * t;
  const RF = ['dRefl', -0.5, 2];
  /* 目。眉骨の影の奥で光る細い目。0ふつう 1閉じる 2見開く */
  const NEAR = {
    0: ['KKKKK.....', 'KKhhKKKK..', '.KKfhKhhKK', '..KKhhhhK.', '....KKKK..'],
    1: ['aaaa......', '.bbaaaa...', '.KKKKKKKK.', '...aaaaa..', '..........'],
    2: ['KKKKK.....', 'KffWKKKK..', 'KfWWKWWfK.', '.KfWWWWK..', '..KKKKK...']
  };
  const FAR = { 0: ['..KKKK', '.KKhhK', 'KKhKfK', '.KKKK.'], 1: ['...aaa', '.aabba', 'KKKKK.', '......'], 2: ['..KKKK', '.KWWfK', 'KWWKWK', '.KKKK.'] };

  /* 鱗。面の上の位置で引く弓なりの継ぎ目と、その左上の明るい点。光の当たる所ほど強く、影では消える */
  const hide = (n1, n2, k) => (n1 *= ZM, n2 *= ZM, (X, Y, u, v, l) => { const V = v * n2 + 200, j = Math.floor(V / 3.6), fy = V / 3.6 - j, q = u * n1 / 5.4 + (j & 1) * 0.5 + 200, fx = q - Math.floor(q) - 0.5, e = fy - 1.7 * fx * fx, g = (k || 1) * (l < 0.05 ? 0.35 : l < 0.4 ? 0.8 : 1.1); return Math.abs(e) < 0.17 ? -1.3 * g : e > 0.17 && e < 0.62 && fx < 0.1 ? 0.75 * g : 0; });
  /* 筋。手足の長さに沿う束。明るい稜と暗い溝が交互に走り、先へ行くほど寄る */
  const sinew = (k, m) => (X, Y, u, v) => { const q = S(v * 7.4 + S(u * 5 + (m || 0)) * 1.3 + (m || 0)); return (q > 0.55 ? 0.95 : q < -0.6 ? -1.15 : 0) * (k || 1); };
  /* 筋肉の割れ目。溝を暗く、そのすぐ上を明るく */
  function cut(f, P, k) { f.line(P.map(q => [q[0] - 1, q[1] - 2.4]), { mat: 'dSkin', on: 'dSkin', dv: 0.9 * (k || 1), w: 2.6, taper: 1 }); f.line(P, { mat: 'dSkin', on: 'dSkin', dv: -1.7 * (k || 1), w: 2.4, taper: 1 }); }
  /* 腹の板。q は板の並ぶ向きの位置。上の縁を明るく、継ぎ目を暗く */
  const plate = q => { q -= Math.floor(q); return q < 0.17 ? -2.6 : q < 0.36 ? 1.2 : q > 0.82 ? -0.7 : 0.3; };

  /* 翼。肩 → 肘 → 手首、手首から指。膜は指ごとに張り、指のそばを暗く、真ん中を明るく */
  function wing(f, q, far) {
    const { s, e, w, t: T, b, dir } = q, P = [[s[0], s[1]], [e[0], e[1]], [w[0], w[1], 'c']];
    T.forEach((t, i) => { P.push([t[0], t[1], 'c']); const n = T[i + 1] || b, m = [(t[0] + n[0]) / 2, (t[1] + n[1]) / 2]; P.push([mix(mix(t[0], n[0], 0.3), w[0], 0.13), mix(mix(t[1], n[1], 0.3), w[1], 0.13)], [mix(mix(t[0], n[0], 0.42), w[0], 0.1), mix(mix(t[1], n[1], 0.42), w[1], 0.1), 'c'], [mix(m[0], w[0], 0.27), mix(m[1], w[1], 0.27)]); }); P.push([b[0], b[1], 'c']);
    const A = T.concat([b]).map(t => Math.atan2(t[1] - w[1], t[0] - w[0])), nm = a => ((a + PI * 5) % (PI * 2)) - PI, len = Math.hypot(T[1][0] - w[0], T[1][1] - w[1]);
    f.shape(P, { mat: 'dWing', form: 'flat', lvl: 3, sep: 9, grain: 1.5, tex: (X, Y) => {
      const a = Math.atan2(Y - w[1], X - w[0]), r = Math.hypot(X - w[0], Y - w[1]) / len; let t = 0.5; for (let i = 0; i < A.length - 1; i++) { const d = nm(a - A[i]) * dir, g = nm(A[i + 1] - A[i]) * dir; if (d >= 0 && d <= g) { t = d / g; break; } }
      let v = t < 0.2 ? -1.6 : t < 0.42 ? 0 : t < 0.8 ? 2 : 0.4; v += S(r * 15 + a * 9) > 0.72 ? -0.9 : 0; if (r < 0.36) v -= 1.2; else if (r > 0.86) v += 0.8; if (far) v = v * 0.6 - 1; return v;
    } });
    const M = far ? 'dBack' : 'dSkin', bo = far ? -0.6 : -0.45;
    T.slice().reverse().forEach(t => { const m = [(w[0] + t[0]) / 2 - (t[1] - w[1]) * 0.08 * dir, (w[1] + t[1]) / 2 + (t[0] - w[0]) * 0.08 * dir]; f.tube([[w[0], w[1], 2.9], [m[0], m[1], 2.2], [t[0], t[1], 0.6]], { mat: M, sep: 1.4, self: 0, bias: bo, max: 6 }); });
    f.tube([[s[0], s[1], 9.5], [mix(s[0], e[0], 0.5), mix(s[1], e[1], 0.5) - 1.5, 8], [e[0], e[1], 5]], { mat: M, sep: 9, self: 0, bias: bo, max: 6.4, tex: sinew(1), refl: far ? null : RF }); f.tube([[e[0], e[1], 5.4], [mix(e[0], w[0], 0.35), mix(e[1], w[1], 0.35), 5.6], [w[0], w[1], 3.4]], { mat: M, sep: 9, self: 0, bias: bo, max: 6.4, tex: sinew(1, 1), refl: far ? null : RF });
   
    f.tube([[w[0], w[1] + 1, 3.4], [w[0] - dir * 1, w[1] - 6, 2.6], [w[0] + dir * 5, w[1] - 13, 0.5]], { mat: 'dHorn', sep: 9, bias: far ? -1.6 : 0 });
  }
  /* 開いた指。太い節と、地面をつかむ爪 */
  function hand(f, x, y, D, z, far) {
    const M = far ? 'dBack' : 'dSkin', b = far ? 0 : -0.3; 
    for (const [a, c] of D) { const l = Math.hypot(a, c), ux = a / l, uy = c / l, X = x + a * z, Y = y + c * z;
      f.tube([[X + ux * 0.6, Y - 1, 2.6 * z], [X + ux * 4.6 * z, Y - 0.6 + uy * 3 * z, 2.1 * z], [X + ux * 8 * z, Y + uy * 5 * z + 2.4 * z, 0.5]], { mat: 'dHorn', sep: 9, bias: far ? -1 : 0.3 });
      f.tube([[x + a * z * 0.15, y - 3 * z, 4.4 * z], [x + a * z * 0.62, y + c * z * 0.45 - 3 * z, 4 * z], [X, Y - 1.4 * z, 3.3 * z]], { mat: M, sep: 9, self: 0, bias: b, max: 5.4 }); }
    f.ell(x - 0.5, y - 4 * z, 7 * z, 4.6 * z, { mat: M, sep: 1.4, bias: b - 0.2, max: 5 });
  }
  /* 背のとげ。大きいものを少しだけ */
  function crest(f, N, U, side, back) { const P = SL.spline(N, false, 1, 3), n = P.length - 1; for (const [u, H] of U) { const p = P[Math.max(1, Math.min(n - 1, Math.round(u * n)))], i = P.indexOf(p), d = Math.atan2(P[i + 1][1] - P[i - 1][1], P[i + 1][0] - P[i - 1][0]), tx = C(d), ty = S(d), nx = -ty * side, ny = tx * side, r = p[2]; f.tube([[p[0] + nx * r * 0.6, p[1] + ny * r * 0.6, H * 0.42], [p[0] + nx * (r + H * 0.4) - tx * H * back * 0.3, p[1] + ny * (r + H * 0.4) - ty * H * back * 0.3, H * 0.27], [p[0] + nx * (r + H) - tx * H * back, p[1] + ny * (r + H) - ty * H * back, 0.5]], { mat: 'dBack', sep: 9, bias: 0, max: 6.6, tex: (X, Y, u2, v2) => u2 * 2.6 - 1.4 + (Math.abs(v2) < 0.25 ? 0.9 : 0) }); } }

  const Z = { 奥の翼: 10, 尾: 20, 奥の脚: 30, 胴: 40, 手前の翼: 50, 後ろ脚: 60, 首のとげ: 70, 首: 80, 手前の前脚: 90, 鐘: 100, 奥の角: 110, 下あご: 120, 口の中: 125, 頭: 130, 牙: 140, 目: 150, 手前の角: 160 };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 1; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, W = p.wing, part = SL.stack(f, Z), br = p.br * 0.16, at = (v, dy) => [v[0], v[1] + dy], L = (a, b) => at(a.map((v, i) => mix(v, b[i], W)), y);
    const sk = o => Object.assign({ mat: 'dSkin', sep: 9, self: 0, bias: -0.75, max: 6.8, refl: RF }, o);
    part('奥の翼', () => wing(f, { s: [34, -70 + y], e: L([50, -100], [52, -104]), w: L([58, -138], [68, -146]), t: [[[88, -139], [98, -145]], [[98, -112], [105, -118]], [[92, -80], [97, -84]]].map(v => L(...v)), b: [42, -46 + y], dir: 1 }, 1));
    /* 尾。先は巻かず、とげの付いた鞭のように跳ねる */
    const w = i => S(p.lag - i * 0.8) * p.amp, T = [[-36, -28 + y, 15], [-55, -14 + y * 0.4, 12], [-71, -10, 9.4], [-85, -17 + w(2) * 0.8, 7], [-91, -32 + w(3), 5], [-84, -46 + w(4) * 1.4, 3.6], [-73, -52 + w(5) * 1.8, 2.4], [-60, -51 + w(6) * 1.8, 0.8]];
    part('尾', () => { crest(f, T, [[0.12, 9], [0.22, 9], [0.32, 8.4], [0.42, 8], [0.51, 7], [0.6, 6], [0.68, 5], [0.76, 4]], 1, 0.7); f.tube(T, sk({ self: 9, pick: (u, v) => (v < -0.5 ? 'dBelly' : null), tex: (X, Y, u, v, l) => v < -0.5 ? plate(u * 21) : v < -0.4 ? -1.4 : hide(150, 11)(X, Y, u, v, l) })); });
    part('奥の脚', () => {
      f.tube([[-4, -22 + y, 9], [2, -12, 7]], { mat: 'dBack', sep: 9, bias: -1.2 });
      const h = [62 + p.ff[0], -9 + p.ff[1]], e = [55 + p.ff[0] * 0.5, -36 + y * 0.6 + p.ff[1] * 0.6]; f.tube([[32, -58 + y, 14], [47, -50 + y, 11.4], [e[0], e[1], 8]], sk({ bias: -1.5, max: 5, tex: sinew(0.9) })); f.tube([[e[0], e[1] - 1, 8.4], [e[0] + 6, mix(e[1], h[1], 0.4), 7], [h[0], h[1] - 4, 4.8]], sk({ sep: 2, bias: -1.3, max: 5, tex: sinew(0.9, 1) })); crest(f, [[e[0] + 1, e[1] - 2, 7], [h[0], h[1] - 6, 5]], [[0.2, 7], [0.6, 5]], -1, -0.7); hand(f, h[0], h[1], [[-8, 6], [2, 9], [11, 6], [15, -1]], 0.86, 1); });
    /* 胴。肋骨の張りを彫る */
    part('胴', () => { f.shape([[-44, -34 + y], [-34, -56 + y], [-14, -72 + y - br], [12, -82 + y - br], [34, -74 + y - br], [47 + br, -54 + y], [43 + br, -32 + y], [27, -17 + y], [4, -14 + y], [-24, -16 + y]], sk({ form: 'sphere', bias: -1.4, max: 5, tex: hide(46, 35) }));
      for (const q of [0, 1, 2, 3]) cut(f, [[-20 + q * 6, -58 + y + q * 1.5], [-23 + q * 6.4, -42 + y + q], [-17 + q * 7, -26 + y]], 0.8);
      f.shape([[8, -80 + y - br], [25, -80 + y - br], [39 + br, -62 + y], [42 + br, -42 + y], [32, -23 + y], [15, -15 + y], [4, -22 + y], [-1, -44 + y], [1, -66 + y]], { mat: 'dBelly', form: 'sphere', sep: 1.8, bias: 0.15, max: 6.6, tex: (X, Y) => plate((Y - y + (X - 20) * (X - 20) * 0.014) / 10.4 + 12.1) * 0.95 }); });
    part('手前の翼', () => wing(f, { s: [-14, -70 + y], e: L([-31, -92], [-30, -96]), w: L([-44, -138], [-56, -146]), t: [[[-76, -141], [-88, -147]], [[-91, -111], [-99, -117]], [[-88, -78], [-94, -82]], [[-67, -50], [-71, -54]]].map(v => L(...v)), b: [-34, -46 + y], dir: -1 }, 0));
    /* 手前の後ろ脚。腿は三つの筋の束。すねは細く、かかとが浮く */
    part('後ろ脚', () => { const h = [-34 + p.hf[0], -2 + p.hf[1]]; f.tube([[-24, -18 + y, 9.6], [-42, -15, 7], [h[0] - 5, h[1] - 5, 5.4]], sk({ bias: -1.1, max: 6, tex: sinew(1) })); hand(f, h[0], h[1], [[-7, 5], [2, 8], [10, 7], [16, 1]], 0.95, 0);
      f.shape([[-58, -35 + y], [-54, -49 + y], [-43, -57 + y], [-31, -53 + y], [-24, -40 + y], [-27, -22 + y], [-39, -14 + y], [-51, -20 + y]], sk({ form: 'sphere', cast: 3, bias: -0.7, tex: hide(18, 21) }));
      f.tube([[-38, -50 + y, 8], [-28, -42 + y, 11.6], [-20, -29 + y, 11.4], [-20, -17 + y, 7]], sk({ sep: 1.8, cast: 4, castA: 1.4, bias: -0.8, tex: sinew(0.7, 0.4) })); cut(f, [[-46, -46 + y], [-38, -36 + y], [-36, -22 + y]], 1); });
    /* 首。胸から太く立ち上がり、弓なりに前へ。背の板は小さく数を多く、後ろへ寝かせる */
    const hx = 40 + p.hx, hy = -96 + y + p.hy, N = [[14, -64 + y, 21 + br], [4, -81 + y, 16.4], [mix(6, hx, 0.08), mix(-98 + y, hy, 0.2), 13], [mix(16, hx, 0.4), mix(-111 + y, hy, 0.55), 11], [hx - 7, hy - 6, 10.4], [hx + 2, hy, 10]];
    part('首のとげ', () => crest(f, N, [[0.08, 12], [0.19, 13], [0.3, 13], [0.41, 12], [0.52, 11], [0.62, 10], [0.72, 9], [0.82, 8]], -1, 0.85));
    part('首', () => { f.tube(N, sk({ cast: 4, castA: 1.4, bias: -0.65, pick: (u, v) => (v > 0.14 ? 'dBelly' : null), tex: (X, Y, u, v, l) => v > 0.14 ? plate(u * 10.6 - (v - 0.6) * (v - 0.6) * 0.7 + 9) + 0.2 : v > 0.04 ? -1.7 : hide(80, 15)(X, Y, u, v, l) })); });
    /* 手前の前脚。肩 → 二本の筋 → 肘 → 前腕の束 → 地をつかむ手 */
    part('手前の前脚', () => { const h = [6 + p.nf[0], -2 + p.nf[1]], e = [-11 + p.nf[0] * 0.4, -31 + y * 0.7 + p.nf[1] * 0.4]; f.tube([[e[0], e[1] - 3, 8.6], [mix(e[0], h[0], 0.35) - 2, mix(e[1], h[1], 0.35), 9.2], [h[0] - 1, h[1] - 5, 5.8]], sk({ cast: 5, castA: 2, bias: -0.35, tex: sinew(0.9) })); hand(f, h[0], h[1], [[-11, 4], [-3, 8], [7, 9], [16, 5]], 1.08, 0);
      crest(f, [[e[0] - 2, e[1] - 4, 8], [mix(e[0], h[0], 0.4) - 2, mix(e[1], h[1], 0.4), 8], [h[0] - 1, h[1] - 6, 5]], [[0.08, 12]], 1, -0.6);
      f.tube([[-14, -56 + y, 7.4], [-17, -44 + y, 8], [e[0] - 3, e[1] - 1, 6]], sk({ bias: -1.2, tex: sinew(1) })); f.tube([[1, -56 + y, 8.4], [1, -46 + y, 8.8], [e[0] + 3, e[1] - 2, 6.6]], sk({ sep: 1.8, cast: 3, bias: -0.7, tex: sinew(1.1, 0.8) }));
      f.shape([[-24, -55 + y], [-20, -68 + y], [-7, -75 + y], [6, -71 + y], [13, -59 + y], [9, -50 + y], [0, -51 + y], [-8, -45 + y], [-18, -46 + y]], sk({ form: 'sphere', cast: 5, castA: 1.8, bias: -0.45, tex: hide(18, 15) })); });
    /* 首に掛かった聖堂の鐘。緑青の浮いた古い青銅 */
    part('鐘', () => { const a = S(p.lag * 2 - 0.6) * 0.06 * p.amp + p.ring, bx = 26, by = -60 + y, cord = k => [[-12, -74 + y], [-3, -67 + y], [11, -62 + y], [bx, by], [35, -68 + y]].map(q => [q[0], q[1] + k]); f.line(cord(0), { mat: 'dBell', on: ['dSkin', 'dBelly'], lvl: 1, w: 6, thin: 1 }); f.line(cord(-0.9), { mat: 'dBell', on: 'dBell', lvl: 4, w: 2.4 });
      f.push().move(bx, by).turn(a).size(1.2, 1.2); f.tube([[-3, 2, 1.8], [0, -2.6, 1.8], [3, 2, 1.8]], { mat: 'dBell', sep: 9 }); f.ell(1 - a * 16, 27.4, 3.8, 3.4, { mat: 'dBell', sep: 9, bias: -1.6 });
      f.shape([[-4.4, 1.6], [4.4, 1.6], [8.4, 6], [9.8, 14], [12.6, 21], [14.4, 25.6], [0, 28], [-14.4, 25.6], [-12.6, 21], [-9.8, 14], [-8.4, 6]], { mat: 'dBell', form: 'cylx', sep: 9, cast: 4, castA: 2, bias: 0, max: 6.6, grain: 0, tex: (X, Y) => { const g = Y - X * X * 0.012; return Math.abs(g - 20) < 0.9 ? -2.2 : Math.abs(g - 7) < 0.8 ? -1.6 : g > 21.4 ? 0.8 : 0; } }); for (const [a, b, r] of [[6, 13, 2.2]]) f.ell(a, b, r, r * 0.8, { mat: 'dSkin', on: 'dBell', lvl: 4, sep: 0, grain: 1.6 }); f.pop(); });

    /* 頭。骨ばった長い鼻づら。眉骨・ほお・鼻筋の三つの稜だけを明るくし、目は影の奥で光らせる */
    f.push().move(hx, hy).turn(p.tilt).size(1.3, 1.3); const o = p.open, bone = (P, k, far) => f.tube(P, { mat: 'dHorn', sep: 9, self: 0, bias: far ? -1.9 : -0.5, max: far ? 4.6 : 6.4, tex: (X, Y, u, v) => (u > 0.8 ? 1 : ((u * k + v * 0.3 + 9) % 1 < 0.34 ? -1.3 : 0) + (Math.abs(v + 0.35) < 0.2 ? 0.8 : 0)) });
    part('奥の角', () => { bone([[8, -13, 4], [0, -24, 3.6], [-14, -31, 2.8], [-30, -31, 1.8], [-44, -38, 0.6]], 13, 1); });
    const jaw = () => f.push().turn(o * 0.62, -8, 5), J = (x, y) => { const c = C(o * 0.62), s = S(o * 0.62); return [-8 + (x + 8) * c - (y - 5) * s, 5 + (x + 8) * s + (y - 5) * c]; };
    const fang = (a, b, h, l) => f.shape([[a - 1.5, b], [a + 0.5, b + h], [a + 1.7, b]], { raw: 1, mat: 'dHorn', lvl: l, sep: 0 });
    part('下あご', () => { jaw(); for (const [a, b, c, d, r] of [[-6, 14, -17, 20, 2.6], [2, 16, -6, 24, 2.4], [11, 16, 5, 24, 2]]) f.tube([[a, b, r], [(a + c) / 2, (b + d) / 2, r * 0.7], [c, d, 0.5]], { mat: 'dBack', sep: 9, tex: (X, Y, u) => u * 3 - 1 });
      f.shape([[-14, 0], [-4, 6], [12, 8.6], [28, 8], [39, 6.6], [44, 9, 'c'], [40, 13], [26, 15], [8, 17], [-8, 13]], sk({ form: 'sphere', bias: -0.9, min: 1, tex: hide(28, 9, 0.8) })); f.shape([[-6, 12], [10, 13.6], [26, 12.4], [39, 10.6], [38, 14], [22, 17], [4, 18]], { mat: 'dBelly', on: 'dSkin', form: 'flat', lvl: 3, sep: 0, grain: 1.4, tex: (X, Y) => ((X + 60) % 5 < 1.1 ? -1.4 : 0) }); f.pop(); });
    part('口の中', () => { f.shape([[-8, 3], [10, 5], [26, 4], [42, 4], J(40, 8), J(18, 10), J(0, 8)], { mat: 'dMeat', form: 'flat', lvl: 1, sep: 0, raw: 1 }); if (o > 0.1) { jaw(); f.tube([[0, 7, 2.6], [12, 7, 3], [24, 5.6, 2.2], [33, 6.6 - o * 2, 0.8]], { mat: 'dMeat', sep: 1, bias: -0.1, max: 5 }); [[8, 3], [12, 2.4], [16, 4], [20, 2.6], [24, 3.6], [28, 2.6], [32, 4], [36, 3], [40, 6.4]].forEach(([a, h], i) => fang(a, 9.4, -h, i % 3 ? 5 : 6)); f.pop(); } });
    part('頭', () => {
      /* 首との境の襟とげ */
      for (const [a, b, c, d, r] of [[-9, 8, -24, 15, 3], [-13, 3, -31, 5, 3.4], [-13, -3, -31, -6, 3.2]]) f.tube([[a, b, r], [(a + c) / 2, (b + d) / 2, r * 0.75], [c, d, 0.5]], { mat: 'dBack', sep: 9, bias: 0, tex: (X, Y, u, v) => u * 2.8 - 1 + (Math.abs(v) < 0.25 ? 0.9 : 0) });
      f.shape([[10, -8], [14, -15], [21, -15.4], [27, -9], [23, -4], [14, -4]], sk({ form: 'sphere', bias: -1.3, max: 5 }));
      f.shape([[-16, -3], [-13, -12], [-3, -16], [8, -13], [17, -8.6], [28, -7], [38, -8.4], [45, -5.6], [48.6, -0.6, 'c'], [46, 4.6], [38, 5], [29, 3.8], [18, 5], [8, 8.6], [-5, 10], [-14, 6]], sk({ form: 'round', r: 11, bias: -0.75, min: 1, tex: hide(1, 1, 0) }));
      /* ほおの筋と、鼻筋の稜。口の端へ走るしわ */
      f.shape([[-14, -1], [-8, -6], [2, -4], [7, 2], [3, 8], [-6, 9], [-13, 5]], sk({ form: 'sphere', sep: 1.3, bias: -0.35, refl: null, tex: hide(11, 8, 1) }));
      f.line([[16, -7.4], [27, -5.4], [38, -7]], { mat: 'dSkin', on: 'dSkin', dv: 1.7, w: 2, taper: 1 }); f.line([[15, -4.6], [26, -2.6], [36, -3.6]], { mat: 'dSkin', on: 'dSkin', dv: -1.4, w: 1.8, taper: 1 });
      for (const [a, b] of [[12, 1], [18, 0.4], [24, 0.2], [30, 0.4], [36, 0.2]]) f.line([[a, b], [a - 2.6, b + 4.4]], { mat: 'dSkin', on: 'dSkin', dv: -1.3 });
      for (const [a, b, h] of [[20, -7, 5], [27, -6.6, 5.4], [34, -7.4, 6], [40, -7.6, 8]]) f.tube([[a + 1, b + 1.4, 2], [a - 0.6, b - h * 0.5, 1.4], [a - h * 0.5, b - h, 0.5]], { mat: 'dBack', sep: 1.6, tex: (X, Y, u) => u * 3.4 - 0.8 });
      f.ell(41.6, -3.4, 2.2, 1.2, { mat: 'dMeat', lvl: 0, sep: 0 }); f.line([[39, -5.4], [42, -5.6], [45, -4]], { mat: 'dSkin', on: 'dSkin', dv: 1.4 }); });
    part('牙', () => { [[10, 3], [14, 4.4], [18, 3], [22, 5], [26, 3], [30, 4.2], [34, 3], [38, 8.6], [43, 4.6]].forEach(([a, h], i) => fang(a, 4.2 + (i > 6 ? 0.3 : 0), h, i % 3 === 1 ? 6 : 5)); });
    part('目', () => { f.ell(4, -5, 8, 4.2, { mat: 'dSkin', on: 'dSkin', dv: -1.6, sep: 0 }); f.stamp(FAR[p.eye], 17, -11, K); f.stamp(NEAR[p.eye], 1, -9, K);
      /* 眉骨。目の上へかぶさり、後ろの端は角の根元へ続く */
      f.shape([[-9, -11], [-4, -17.4], [5, -17.4], [13, -12], [19, -5.6, 'c'], [11, -7.6], [3, -9.8]], sk({ form: 'sphere', sep: 1.4, bias: -0.1, refl: null })); });
    part('手前の角', () => { bone([[-10, -4, 3.6], [-22, -9, 3], [-34, -7, 2], [-44, -11, 0.6]], 9); bone([[-5, -12, 5.6], [-15, -24, 5], [-31, -29, 3.9], [-48, -26, 2.6], [-64, -33, 0.7]], 17); });
    f.pop(); part.go(); f.pop();
  }

  const OX = 67, OY = 102, base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.3, open: 0.55, br: 0, wing: 0, ring: 0, amp: 1, eye: 0, lag: 0, nf: [0, 0], ff: [0, 0], hf: [0, 0] }, ST = ['eye'], idle = [];
  for (let i = 0; i < 20; i++) { const t = i / 20 * PI * 2; idle.push({ d: 110, p: { y: S(t) * 1.1, hy: S(t - 0.6) * 1.6, hx: S(t - 0.3), tilt: 0.3 + S(t - 0.9) * 0.03, br: S(t - 0.2) * 6, wing: 0.12 + S(t - 0.5) * 0.12, open: 0.55 + S(t - 1.2) * 0.12, lag: t, eye: i === 12 || i === 13 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 首を引いて翼を張り、前脚を上げ、体重ごと右下へ噛みつく */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 300, e: 'o', p: { x: -4, y: -1, hx: -13, hy: 1, tilt: 0.05, wing: 0.8, open: 0.7, ff: [1, -10], lag: 1 } }, { t: 500, e: 'io', p: { x: -5, y: -2, hx: -16, hy: 2, tilt: -0.06, wing: 1, open: 1.1, br: 12, ff: [2, -18], lag: 1.8 } },
    { t: 640, e: 'i', p: { x: 2, y: 3, hx: 8, hy: 34, tilt: 0.42, open: 1.3, wing: 0.3, br: -4, ring: -0.35, ff: [4, 0], nf: [4, 0] } }, { t: 700, e: 'l', p: { x: 3, y: 5, hx: 10, hy: 42, tilt: 0.5, open: 0.04, ring: -0.2, wing: 0, ff: [4, 1], nf: [4, 0] } },
    { t: 860, e: 'o', p: { x: 3, y: 4, hx: 9, hy: 40, tilt: 0.46, open: 0.04, ring: 0.3, ff: [4, 0], nf: [4, 0] } }, { t: 1080, e: 'io', p: { x: 1, y: 1, hx: 3, hy: 12, tilt: 0.38, open: 0.4, wing: 0.06, ring: -0.1, lag: 4.4 } }, { t: 1360, e: 'io', p: home(6.283) }
  ], 24, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 100, e: 'o', p: { x: -4, y: 2, hx: -14, hy: 0, tilt: -0.2, open: 1.1, wing: 0.8, ring: 0.5, amp: 2 } }, { t: 320, e: 'io', p: { hx: -7, hy: 9, tilt: 0.42, open: 0.2, wing: 0, ring: -0.3, eye: 1, lag: 1.6 } }, { t: 700, e: 'io', p: home(3) }
  ], 24, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 71, (u, t, g) => ({ y: S(t * 2) * 1.8, hy: S(t * 2 - 0.8) * 2, hx: 1 + S(t) * 1.4, tilt: 0.3 + S(t * 2 - 1) * 0.035, wing: 0.16 + S(t * 2 - 0.4) * 0.1, ring: S(t * 2 - 1) * 0.1, open: 0.5, lag: t, nf: g(0, 0, u, 10, 8), ff: g(0, 0, u + 0.5, 10, 8), hf: g(0, 0, u + 0.6, 10, 7) }));
  SL.chars = SL.chars || {}; SL.chars.douran = { w: 136, h: 115, ox: OX, oy: OY, z: ZM, draw, base, step: 24, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/raigou.js === */
/* ボス「縄張り主ライゴウ」。群青のたてがみを持つ大獅子。腰を高く、頭を低く構えて右下へ迫る。
   金の体と青いたてがみの反対色で見せる。たてがみは後ろ・横・前の三層の毛束。
   重なりは 奥の脚 → 尾 → 胴 → 後ろ脚 → たてがみの後ろ → 前脚 → 下あご → 頭 → 目 → たてがみの前。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。点の数をタコ（約7700点）にそろえる。頭は体より大きめの縮尺で描く */
  const ZM = 0.76;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('rai'), T = SL.tx, RF = ['raRefl', -0.46, 3];
  const NEAR = {
    0: ['KKKK......', 'KyyyKKK...', 'KWyyKKyyKK', '.KyyKKyyK.', '..KKKKKK..'],
    1: ['..........', 'KKK.......', '.bKKKKK...', '..bbbKKKKK', '....bbbb..'],
    2: ['KKKK......', 'KWWKKKK...', 'KWWWKKWKKK', '.KWWWWWWK.', '..KKKKKK..']
  };
  const FAR = { 0: ['...KKK', '.KKKyK', 'KKyKyK', '.KyyK.', '..KK..'], 1: ['......', '...KKK', '.KKKbb', 'KKbb..', '......'], 2: ['...KKK', '.KKKWK', 'KKWKWK', '.KWWK.', '..KK..'] };
  const Z = { 奥の脚: 10, 尾: 20, 胴: 30, 後ろ脚: 40, たてがみの後ろ: 50, 前脚: 60, 首の毛: 70, 奥の耳: 75, 下あご: 80, 口の中: 85, 頭: 90, 牙: 95, 目: 100, 耳: 105, たてがみの前: 110 };

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.8; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, part = SL.stack(f, Z), br = p.br;
    const fur = o => Object.assign({ mat: 'raFur', sep: 9, self: 0, bias: -0.75, max: 6.6, refl: RF }, o);
    const paw = (x, yy, far, z) => { const m = far ? { mat: 'raBack', bias: -0.7, refl: null } : {}; for (const [a, b] of [[-7, 0], [8, 0.4], [-2, 2], [4, 2.2]]) { f.tube([[x + a * z, yy - 1.4 + b, 1.7], [x + a * z * 1.2 + 1, yy + 1 + b, 1.2], [x + a * z * 1.35 + 1.4, yy + 2.6 + b, 0.5]], { mat: 'raBone', sep: 9, bias: far ? -1.6 : -0.4 }); f.tube([[x + a * 0.4 * z, yy - 6, 3.8 * z], [x + a * z, yy - 2.4 + b, 3.3 * z]], fur(Object.assign({ sep: 9, bias: -0.5 }, m))); } };
    /* 奥の脚 */
    part('奥の脚', () => {
      const h = p.bf, e = p.ff, d = { mat: 'raBack', bias: -0.8, refl: null };
      f.tube([[-22, -42 + y, 13], [-14, -28 + y * 0.6, 8.6], [h[0] - 8, h[1] - 14, 5.4], [h[0], h[1] - 5, 5]], fur(d)); paw(h[0], h[1], 1, 0.9);
      f.tube([[26, -44 + y, 12], [34, -28 + y * 0.6, 8.6], [e[0] - 1, e[1] - 6, 6]], fur(Object.assign({ tex: T.sinew(0.9) }, d))); paw(e[0], e[1], 1, 0.95);
    });
    /* 尾。先に群青の房 */
    part('尾', () => { const w = i => S(p.lag - i * 0.9) * p.amp, P = [[-52, -50 + y, 4.4], [-66, -52 + y, 3.8], [-78, -62 + w(1), 3.2], [-80, -76 + w(2) * 1.6, 2.8], [-72, -86 + w(3) * 2, 2.4]]; for (const [a, b, r, m] of [[-20, -16, 4, 1], [2, -20, 4.4, 2], [12, -10, 3.6, 3], [-8, -24, 3.6, 4]]) f.tube([[-73 + w(3) * 0.6, -84 + w(3) * 2, r], [-70 + a * 0.5 + w(4), -88 + b * 0.5 + w(4) * 2, r * 0.8], [-68 + a + w(5) * 1.5, -88 + b + w(5) * 2.4, 0.5]], { mat: 'raMane', sep: 1.4, bias: -0.4, max: 6.6, tex: T.strand(1, m) }); f.tube(P, fur({ self: 9 })); });
    /* 胴。背は腰から肩へ上がり、腹は引き締まる */
    part('胴', () => { f.shape([[-56, -46 + y], [-50, -60 + y], [-34, -67 + y], [-12, -64 + y - br], [12, -70 + y - br], [32, -60 + y], [38, -40 + y], [28, -24 + y], [8, -22 + y + br], [-14, -30 + y + br], [-36, -30 + y], [-50, -34 + y]], fur({ form: 'sphere', bias: -0.95, tex: T.fur(-0.1, 0.8) }));
      for (const [a, b] of [[-14, 0], [-8, 1.4], [-2, 3], [4, 4.6]]) { f.line([[a, -56 + b + y], [a - 4, -44 + b + y], [a - 1, -33 + b + y]], { mat: 'raFur', on: 'raFur', dv: -1.6, w: 1.8, taper: 1 }); f.line([[a + 2, -55 + b + y], [a - 2, -44 + b + y]], { mat: 'raFur', on: 'raFur', dv: 1.1, w: 1.4, taper: 1 }); }
      for (let i = 0; i < 6; i++) f.tube([[-24 + i * 7, -30 + y + i * 1.3, 3], [-26 + i * 7, -23 + y + i * 1.3, 0.5]], fur({ sep: 1.2, bias: -1.4 })); });
    /* 後ろ脚。腿は二つの筋、すねは細く後ろへ折れる */
    part('後ろ脚', () => { const h = p.hf; f.tube([[-46, -28 + y * 0.7, 9.4], [-54 + h[0] * 0.1 + 5, -17 + h[1] * 0.4, 6], [h[0] - 8, h[1] - 12, 5], [h[0] - 1, h[1] - 5, 5]], fur({ tex: T.sinew(1) })); paw(h[0], h[1], 0, 1);
      f.shape([[-62, -40 + y], [-58, -56 + y], [-44, -64 + y], [-28, -56 + y], [-22, -38 + y], [-30, -22 + y], [-46, -18 + y], [-58, -26 + y]], fur({ form: 'sphere', cast: 3, bias: -0.6, tex: T.fur(0.3, 0.8) }));
      f.tube([[-40, -58 + y, 8], [-28, -47 + y, 10], [-26, -33 + y, 9], [-34, -23 + y, 6]], fur({ sep: 1.6, bias: -0.75, tex: T.sinew(0.9, 0.7) })); });

    /* 頭の位置。首は肩から低く前へ */
    const hx = 46 + p.hx, hy = -52 + y + p.hy, sway = i => S(p.lag - 0.6 - i * 0.7) * p.amp;
    /* 毛束。中心から外へ向かい、先は後ろへなびく */
    const lock = (cx, cy, a, r0, l, w, mat, m, b) => { const g = (T.hash(m, 3) - 0.5), L = l * (1 + g * 0.24) * (1 + p.bris * 0.16), A = a + g * 0.2, n = [cx + C(A) * r0, cy + S(A) * r0], bend = 0.34 + sway(m) * 0.05, lo = v => Math.min(-p.jy - 3 + S(m * 2.1) * 2.4, v); f.tube([[n[0], n[1], w], [n[0] + C(A) * L * 0.42, lo(n[1] + S(A) * L * 0.42), w * 0.94], [n[0] + C(A) * L * 0.78 - bend * L * 0.3, lo(n[1] + S(A) * L * 0.78 + sway(m) * 0.8), w * 0.56], [n[0] + C(A) * L - bend * L * 0.75, lo(n[1] + S(A) * L + sway(m) * 1.4 + L * 0.08), 0.5]], { mat, sep: 1.6, bias: b, max: 6.6, tex: T.strand(1, m) }); };
    part('たてがみの後ろ', () => {
      for (let i = 0; i < 15; i++) lock(hx - 14, hy - 2, -PI * 1.62 + i * 0.21, 16, 34, 6.4, 'raManeB', i, -0.1);
      /* 背すじへ続く毛 */
      for (let i = 0; i < 6; i++) lock(-22 + i * 8, -62 + y - i * 1.4, -2.2 + i * 0.05, 0, 17 + i * 1.6, 5, 'raManeB', i + 40, 0);
      for (let i = 0; i < 13; i++) lock(hx - 12, hy - 1, -PI * 1.52 + i * 0.225, 13, 27, 6, 'raMane', i + 20, -0.9); });
    /* 手前の前脚。肩の丸み → 上腕の筋 → 前腕 → 大きな前足 */
    part('前脚', () => { const h = p.nf, e = [2 + h[0] * 0.1, -30 + y * 0.7]; f.tube([[e[0], e[1], 9.6], [e[0] * 0.5 + h[0] * 0.5 + 1, -17 + h[1] * 0.6, 7.6], [h[0], h[1] - 6, 6.4]], fur({ cast: 3, bias: -0.5, tex: T.sinew(1.1) })); f.tube([[e[0] - 7, e[1] + 2, 3.4], [e[0] - 13, e[1] + 9, 0.6]], fur({ sep: 1.4, bias: -1 })); paw(h[0], h[1], 0, 1.12);
      f.shape([[-14, -48 + y], [-8, -64 + y], [6, -68 + y], [18, -58 + y], [19, -40 + y], [10, -26 + y], [-4, -26 + y], [-13, -36 + y]], fur({ form: 'sphere', cast: 4, castA: 1.6, bias: -0.55, tex: T.fur(0.6, 0.8) })); f.line([[-6, -50 + y], [2, -40 + y], [3, -30 + y]], { mat: 'raFur', on: 'raFur', dv: -1.8, w: 2, taper: 1 }); });
    part('首の毛', () => { for (let i = 0; i < 9; i++) lock(hx - 16 + (i % 3) * 3, hy + 6 + (i % 2) * 3, 0.95 + i * 0.2, 6, 24 - (i % 3) * 3, 5.4, 'raMane', i + 60, -0.9); });

    f.push().move(hx - 1, hy).turn(p.tilt).size(1.1, 1.1); const snout = () => f.push().move(-1.6, 3.4).turn(0.08); const o = p.open, ear = (x, yy, a, far) => { f.push().move(x, yy).turn(a + p.ear); f.shape([[-6, 4], [-7, -4], [-2, -10], [4, -7], [6, 3]], fur({ mat: far ? 'raBack' : 'raFur', refl: null, bias: far ? -0.8 : -0.5 })); f.shape([[-3, 3], [-3.6, -2], [-1, -6], [2, -3], [3, 3]], { mat: 'raMeat', lvl: 1.4, sep: 0 }); f.pop(); };
    part('奥の耳', () => ear(13, -19, 0.55, 1));
    const jaw = () => f.push().turn(o * 0.6, -5, 5), J = (x, yy) => { const c = C(o * 0.6), s = S(o * 0.6); return [-5 + (x + 5) * c - (yy - 5) * s, 5 + (x + 5) * s + (yy - 5) * c]; }, fang = (a, b, h, w, l) => f.shape([[a - w, b], [a - w * 0.2, b + h * 0.6], [a + 0.5, b + h], [a + w, b]], { raw: 1, mat: 'raBone', lvl: l || 6, sep: 9 });
    part('下あご', () => { snout(); jaw(); f.shape([[-10, 3], [2, 7], [14, 8], [24, 7], [27, 11], [22, 16], [10, 18], [-4, 14]], fur({ form: 'sphere', bias: -0.8, min: 1, refl: null, tex: T.fur(0.2, 0.8) })); for (const [a, b, c, d] of [[2, 15, -2, 23], [9, 16, 7, 26], [16, 16, 17, 24]]) f.tube([[a, b, 3], [c, d, 0.5]], fur({ sep: 1.2, bias: -0.7 })); f.pop(); f.pop(); });
    part('口の中', () => { snout(); f.shape([[-7, 3], [8, 3], [20, 3], [28, 2], J(24, 8), J(13, 10), J(0, 8)], { mat: 'raMeat', form: 'flat', lvl: 1, sep: 0, raw: 1 }); if (o > 0.1) { jaw(); f.tube([[-1, 6, 3], [9, 6.6, 3.6], [18, 5.4, 2.8], [23, 7, 1]], { mat: 'raMeat', sep: 1.4, bias: -0.2, max: 5.4 }); fang(21.6, 8.4, -8.6, 2.1); fang(16.6, 8.6, -3, 1.4, 5); fang(12.4, 8.8, -3.4, 1.4, 5); fang(7, 8.4, -3, 1.4, 5); f.pop(); } f.pop(); });
    part('頭', () => {
      f.shape([[-17, -2], [-15, -13], [-5, -20], [8, -20.6], [19, -17], [25, -9.6], [23, -2], [14, 6], [2, 10], [-10, 9]], fur({ form: 'sphere', cast: 3, bias: -0.65, tex: T.fur(0.5, 0.8) }));
      snout();
      /* 鼻づら。鼻筋を明るく、口もとはふくらむ */
      f.shape([[3, -9], [12, -14], [22, -13], [30, -8], [33, -1], [30, 5], [20, 6.4], [9, 6], [2, 1]], fur({ form: 'sphere', sep: 1.2, bias: -0.35 }));
      f.shape([[10, -2], [18, -4], [28, -3], [32.6, 1], [30, 6], [21, 7.6], [11, 6.6]], fur({ form: 'sphere', sep: 1.4, bias: 0, refl: null })); for (const [a, b] of [[15, 1], [18, 3.4], [21, 0.8], [24.4, 3]]) f.dot(a, b, { mat: 'raFur', lvl: 2 });
      f.shape([[25, -10], [30, -9.4], [33.6, -5.4], [30.6, -2.6], [27, -4.4]], { mat: 'raMeat', form: 'sphere', sep: 9, bias: -1.2, max: 4 }); f.line([[28.6, -3], [27.4, 1.4]], { mat: 'raFur', lvl: 1 });
      f.line([[12, -13], [20, -11.6], [25, -9.6]], { mat: 'raFur', on: 'raFur', dv: 1.6, w: 1.8, taper: 1 }); for (const [a, b] of [[14, -9], [18, -8.4], [22, -7]]) f.line([[a, b], [a - 3, b + 3.4]], { mat: 'raFur', on: 'raFur', dv: -1.8 });
      f.line([[-9, 1], [-3, 5], [6, 6.4]], { mat: 'raFur', on: 'raFur', dv: -1.8 }); f.line([[-4, -16], [2, -8], [3, -1], [1, 4]], { mat: 'raMeat', on: 'raFur', lvl: 2 }); f.pop(); });
    part('牙', () => { snout(); fang(26, 5, 11, 2.3); fang(20.6, 6.2, 3.4, 1.5, 5); fang(16.4, 6.4, 3.8, 1.5, 5); fang(11.6, 5.8, 3.4, 1.5, 5); fang(31, 4, 5, 1.4, 5); f.pop(); });
    part('目', () => { f.shape([[12, -9], [15, -17], [21, -18], [25, -12], [22, -7]], fur({ form: 'sphere', sep: 1.2, bias: -0.7, refl: null })); f.stamp(FAR[p.eye], 14.6, -11, K); f.stamp(NEAR[p.eye], -2.4, -10, K); f.shape([[12, -14.4], [18, -19], [25, -15.6], [19, -13]], fur({ form: 'sphere', sep: 1.2, bias: -0.2, refl: null })); f.shape([[-10, -14.4], [-5, -20.6], [4, -19.4], [10, -13], [13, -8, 'c'], [6, -11.2], [-1, -13.6]], fur({ form: 'sphere', sep: 1.2, bias: 0, refl: null })); });
    part('耳', () => ear(-10, -16, -0.5, 0));
    f.pop();
    part('たてがみの前', () => { for (let i = 0; i < 8; i++) lock(hx - 12, hy + 1, 1.7 + i * 0.27, 6, 19 - (i % 2) * 3, 5, 'raMane', i + 80, -0.5); for (let i = 0; i < 5; i++) lock(hx - 8 + i * 4, hy - 15 - i * 0.8, -2.95 + i * 0.2, 1, 27 - i * 2, 4.4, 'raMane', i + 95, -0.4); });
    part.go(); f.pop();
  }

  const OX = 80, OY = 99, base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.12, open: 0.3, ear: 0, br: 0, bris: 0, amp: 1, eye: 0, lag: 0, nf: [4, 2], ff: [42, -7], hf: [-48, 2], bf: [-12, -8] }, ST = ['eye'], idle = [];
  for (let i = 0; i < 18; i++) { const t = i / 18 * PI * 2; idle.push({ d: 105, p: { y: S(t) * 0.9, br: S(t - 0.3) * 1, hy: S(t - 0.7) * 1.6, hx: S(t - 0.4) * 0.8, tilt: 0.12 + S(t - 0.9) * 0.03, open: 0.3 + Math.max(0, S(t - 0.6)) * 0.24, lag: t, ear: i === 5 || i === 6 ? -0.25 : 0, eye: i === 11 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 腰を沈めて吠え、飛びかかって前足で叩きつける */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 260, e: 'o', p: { x: -8, y: 7, hx: -6, hy: 6, tilt: 0.2, open: 0.1, bris: 0.6, ear: -0.4, nf: [0, 2], lag: 1.2 } }, { t: 460, e: 'io', p: { x: -10, y: 8, tilt: -0.2, hy: 1, open: 0.9, bris: 1, lag: 2.4 } },
    { t: 600, e: 'i', p: { x: 12, jy: -13, y: -2, hx: 2, hy: -3, tilt: -0.1, open: 1, nf: [26, -22], ff: [52, -22], hf: [-60, 5], bf: [-26, 0], lag: 3 } }, { t: 690, e: 'l', p: { x: 24, jy: 0, y: 6, hx: 5, hy: 8, tilt: 0.34, open: 0.5, nf: [30, 2], ff: [46, -5], hf: [-46, 2], bf: [-12, -8] } },
    { t: 880, e: 'o', p: { y: 4, tilt: 0.26, hy: 6, open: 0.4, lag: 4 } }, { t: 1120, e: 'io', p: { x: 8, jy: -4, y: 0, hx: 0, hy: 0, tilt: 0.08, nf: [6, -3], bris: 0.2, ear: 0, lag: 5.2 } }, { t: 1340, e: 'o', p: home(6.28) }
  ], 24, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 90, e: 'o', p: { x: -8, y: 2, hx: -8, hy: -6, tilt: -0.34, open: 0.9, bris: 1, nf: [8, -5], ear: 0.5 } },
    { t: 320, e: 'o', p: { x: -9, y: 5, hx: -2, hy: 5, tilt: 0.26, open: 0.1, nf: [4, 2], eye: 1, lag: 1.6 } }, { t: 700, e: 'io', p: home(3.1) }
  ], 24, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 79, (u, t, g) => ({ y: S(t * 2) * 1.8, hy: 2 + S(t * 2 - 0.7) * 2, hx: 1 + S(t) * 1.2, tilt: 0.14 + S(t * 2 - 1) * 0.03, open: 0.3, lag: t, nf: g(4, 2, u, 11, 8), bf: g(-12, -8, u + 0.06, 11, 6), ff: g(42, -7, u + 0.5, 11, 8), hf: g(-48, 2, u + 0.56, 11, 7) }));
  SL.chars = SL.chars || {}; SL.chars.raigou = { w: 166, h: 109, ox: OX, oy: OY, z: ZM, draw, base, step: 33.4, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/veruda.js === */
/* ボス「留守番のヴェルダ」。両手を柄に重ね、大剣を地に突いて待つ女王。右下をにらむ。素顔は白い仮面に隠れ、どの動きでも面は変わらない。
   等倍で描く。骨組み（肩・腰・手の位置）を先に決め、腕は長さの変わらない二つ折れの関節で柄まで届かせる。
   下半身は床まで届く一枚の衣。ひだは腰の一点から裾へ扇に開く。飾りは 冠・肩の角・剣 の三つだけに絞る。
   上半身は腰を軸に傾く。大剣は手前の肩へ担ぎ、頭の後ろと上を通して右下の床まで斬り下ろす。どの瞬間も刃は仮面を横切らない。
   重なりは 外套 → 衣 → 胴 → 奥の腕 → 手前の腕 → 剣 → 拳 → 頭 → 冠 → 仮面。頭から上を隠してよい部品は一つもない。 */
(function (G) {
  'use strict';
  const ZM = 1;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('ver'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t, RF = ['veRefl', -0.46, 2];
  /* 仮面。まっすぐな細い目の穴と、額からあごへ下りる赤い一本線だけ。どの動きでも同じ面 */
  const FACE = ['.............', '.............', '.......WWW...', '...WWWrWWWi..', '..WWWWrWWWih.', '.KKKKWrWKKKh.', '.iiiiWrWiiih.', '.WWWWWrWWWih.', '.iWWWWrWWWih.', '.iWWWWrWWih..', '..iWWWrWWih..', '...iWWrWih...', '....iWqih....', '.....hh......'];

  /* 担いだ剣は手前の肩当ての下をくぐる（draw の中で順を替える） */
  const Z = { 外套: 10, 後ろ髪: 15, 奥の肩当て: 18, 足: 20, 衣: 40, 腰当て: 45, 胴: 50, 帯: 55, 奥の腕: 60, 上腕: 70, 肩当て: 74, 前腕: 76, 剣: 80, 奥の拳: 84, 拳: 86, 頭: 90, 冠: 94, 仮面: 98 };
  /* 二つ折れの腕。a 肩 h 手首 k 肘の出る側 */
  function bend(a, h, l1, l2, k) { const dx = h[0] - a[0], dy = h[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), e = Math.min(d, l1 + l2 - 0.2), ux = dx / d, uy = dy / d, q = (l1 * l1 - l2 * l2 + e * e) / (2 * e), n = Math.sqrt(Math.max(0, l1 * l1 - q * q)) * k; return [[a[0] + ux * q - uy * n, a[1] + uy * q + ux * n], [a[0] + ux * e, a[1] + uy * e]]; }
  /* 扇に開くひだ。上端で細かく、裾へ向かって深くなる */
  const fan = (c0, y0, w0, c1, y1, w1, n, ph) => (X, Y) => { const t = Math.max(0, Math.min(1, (Y - y0) / (y1 - y0))), u = (X - mix(c0, c1, t)) / mix(w0, w1, t), q = S(u * n + ph + S(t * 3 + ph) * 0.35), a = 0.35 + t * 0.75; return q > 0.5 ? 1.25 * a : q < -0.86 ? -2.6 * a : q < -0.35 ? -1.5 * a : 0; };

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.34; f.soft = 1; f.push().move(OX + p.x, OY + p.jy); const y = p.y, part = SL.stack(f, Z), w = i => S(p.lag - i * 0.7) * p.amp;
    const st = o => Object.assign({ mat: 'veSteel', sep: 9, self: 0, bias: -0.5, max: 7, refl: RF }, o), go = o => Object.assign({ mat: 'veGold', sep: 9, self: 0, bias: -0.2, max: 6.4 }, o);
    /* 上半身は腰（0,-58）を軸に傾ける */
    const up = fn => { f.push().move(0, -58 + y).turn(p.lean).move(0, 58); fn(); f.pop(); };
    const HN = [p.h[0], p.h[1]], ax = [-S(p.sa), C(p.sa)], HF = [HN[0] - ax[0] * 5, HN[1] - ax[1] * 5], sN = [-11 + p.tw * 5, -81], sF = [14 + p.tw * 3, -80], [eN, wN] = bend(sN, HN, 16, 15.5, p.kn), [eF, wF] = bend(sF, HF, 15.5, 15, -1);
    const lx = S(p.lean) * 26, stp = Math.max(0, p.ff - 14), d1 = p.d1, d2 = p.d2, li = Math.min(12, Math.abs(d2) * 0.45 + Math.max(0, p.u2) * 0.8);
    part('外套', () => f.shape([[-9 + lx, -87 + y], [13 + lx, -87 + y], [21 + lx * 0.7, -68 + y], [24, -38], [28 + w(3) + stp * 0.5 + d2 * 0.9, -5 - Math.max(0, d2) * 0.7, 'c'], [16 + d2 * 0.4, -8], [-8 + d2 * 0.4, -7 - li * 0.3], [-20 + w(3) + d2 * 0.8, -2 - li * 0.5, 'c'], [-27 + w(3) + d2 * 0.9, -8 - li * 0.7], [-40 + w(4) * 2 + d2 * 1.2, -3 - li, 'c'], [-34 + w(3) * 1.4 + d2 * 0.8 + d1 * 0.3, -28 - li * 0.5], [-25 + w(2) + d1 * 0.7, -54 + y], [-19 + lx * 0.7, -74 + y]], { mat: 'veCloth', form: 'cylx', sep: 9, bias: -0.7, max: 6.2, refl: RF, tex: fan(1 + lx, -87 + y, 11, -6 + w(3) + d2 * 0.8, -4, 33, 9, 0.6) }));
    const hx = 4 + p.hx, hy = -95 + p.hy;
    part('後ろ髪', () => up(() => { for (const [a, l, r, m, b] of [[4, 26, 4, 2, -1.7], [-2, 34, 6, 0, -1]]) f.tube([[hx + a * 0.6, hy - 2, r + 1], [hx + a * 1.4 + w(1 + m) * 0.6, hy + l * 0.36, r + 0.6], [hx + a * 1.9 + w(2 + m) * 1.4 + d1 * 0.4, hy + l * 0.72 - Math.abs(d1) * 0.2, r * 0.8], [hx + a * 2.4 + w(3 + m) * 1.6 + d1 * 0.6, hy + l - Math.abs(d1) * 0.6, 0.7]], { mat: 'veHair', sep: 1.6, self: 0, bias: b, max: 6.2, tex: T.strand(1, m) }); }));
    /* 肩当て。丸い一枚と、その下の一枚。角は一本 */
    const guard = (x, yy, z, far) => { const b = far ? -1.3 : -0.35, d = far ? 1 : -1; f.tube([[x + d * 3, yy - 3, 3.4 * z], [x + d * 7, yy - 9, 2.5 * z], [x + d * 9.4, yy - 18, 0.6]], st({ bias: b })); f.ell(x + d * 1.6, yy + 4.6, 7 * z, 5.4 * z, st({ form: 'sphere', bias: b - 0.7 })); f.ell(x, yy, 8.4 * z, 6.8 * z, st({ form: 'sphere', bias: b })); f.line([[x - 7.4 * z, yy + 2.6 * z], [x, yy + 5.6 * z], [x + 7.4 * z, yy + 2.6 * z]], { mat: 'veGold', on: 'veSteel', lvl: far ? 3 : 5, w: 1.4 }); };
    part('奥の肩当て', () => up(() => guard(sF[0] + 2, -81, 0.8, 1)));
    /* 衣の裾からのぞく鉄靴 */
    part('足', () => { for (const [x, yy, b] of [[p.ff, -2 - p.fl, -1.4], [p.nf, 0, -0.5]]) f.tube([[x - 5, yy - 4, 4.4], [x + 2, yy - 3, 3.8], [x + 9, yy - 0.8, 1]], st({ bias: b })); });
    /* 衣。腰から床まで一枚。踏み出した足の側だけ裾が伸びる */
    part('衣', () => { f.shape([[-6 + lx * 0.2, -62 + y], [10 + lx * 0.2, -62 + y], [15, -50 + y], [18 + stp * 0.4, -26], [22 + stp + w(2) + d2 * 0.5, -3 - Math.max(0, d2) * 0.4, 'c'], [12 + stp * 0.6 + d2 * 0.3, -1], [0 + d2 * 0.3, -3], [-12 + d2 * 0.4, 0], [-25 + w(3) + d2 * 0.6, -2 - Math.max(0, -d2) * 0.5, 'c'], [-20 + w(2) + d2 * 0.35, -26], [-13, -48 + y]], { mat: 'veLin', form: 'cylx', sep: 9, bias: -0.2, max: 5.7, cast: 2, grain: 0.75, tex: fan(2, -62 + y, 9, -1 + stp * 0.5 + d2 * 0.4, -2, 24, 8.4, 2.4) });
      /* 裾の柄。金の菱と、その上の細い線 */
      f.line([[-22 + w(3) + d2 * 0.55, -10 - Math.max(0, -d2) * 0.5], [-11 + d2 * 0.4, -8.6], [0 + d2 * 0.3, -11], [12 + stp * 0.6 + d2 * 0.3, -9.4], [20 + stp + w(2) + d2 * 0.45, -11 - Math.max(0, d2) * 0.4]], { mat: 'veLin', on: 'veLin', lvl: 2, w: 1 }); for (const [a, b] of [[Math.round(-17 + d2 * 0.45), -7], [Math.round(-6 + d2 * 0.35), -7], [Math.round(13 + stp * 0.6 + d2 * 0.3), -7]]) f.dots([[a - 1, b, 'y'], [a, b - 1, 'y'], [a + 1, b, 'n'], [a, b + 1, 'n'], [a, b, 'q']].map(q => { const v = f.pt(q[0], q[1]); return [Math.round(v[0]), Math.round(v[1]), K[q[2]]]; }), 0);
      f.line([[-24 + w(3) + d2 * 0.6, -4 - Math.max(0, -d2) * 0.5], [-12 + d2 * 0.4, -2.4], [0 + d2 * 0.3, -5], [12 + stp * 0.6 + d2 * 0.3, -3.4], [21 + stp + w(2) + d2 * 0.5, -5 - Math.max(0, d2) * 0.4]], { mat: 'veGold', on: 'veLin', lvl: 5, w: 1.6 }); });
    /* 腰当て。左右に一枚ずつ、縁だけ金 */
    part('腰当て', () => { for (const [P, b] of [[[[9, -60 + y], [15, -55 + y], [21, -40 + y], [17, -33 + y, 'c'], [11, -44 + y]], -1.2], [[[-7, -60 + y], [1, -58 + y], [-3, -44 + y], [-13, -29 + y, 'c'], [-20, -40 + y], [-14, -54 + y]], -0.25]]) { f.shape(P, st({ form: 'sphere', bias: b, cast: 2 })); f.line(P.slice(1, P.length - (P.length > 5 ? 1 : 0)), { mat: 'veGold', on: 'veSteel', lvl: b < -1 ? 3 : 5, w: 1.3 }); } });
    /* 胴。胸から腰へ細くなる板金 */
    part('胴', () => up(() => { f.shape([[-9, -85], [2, -89], [13, -85], [14, -76], [10, -66], [10, -59], [-6, -59], [-6, -66], [-10, -76]], { mat: 'veLin', form: 'cylx', sep: 9, bias: -0.7, max: 5, cast: 2 }); f.ell(-2.6, -75, 5.8, 5.4, { mat: 'veLin', form: 'sphere', sep: 0, bias: -0.1, max: 5.4 }); f.ell(8, -75, 4.8, 5, { mat: 'veLin', form: 'sphere', sep: 0, bias: -0.7, max: 5 });
      f.shape([[-2, -88], [8, -88], [7, -83], [3.4, -78, 'c'], [-1, -83]], { mat: 'veSkin', form: 'flat', lvl: 3.4, sep: 9 }); f.line([[-9, -84], [-3, -84.6], [3.4, -77.4], [9, -84.6], [13, -84]], { mat: 'veGold', lvl: 5, w: 1.8 }); f.ell(3.4, -76.6, 1.8, 2, { mat: 'veSteel', sep: 9, bias: 1 }); }));
    part('帯', () => up(() => { f.tube([[-7, -60.6, 2.2], [2, -59, 2.6], [11, -60.8, 2]], go()); }));
    const arm = (a, e, h, far) => { const b = far ? -1.3 : -0.45; f.tube([[a[0], a[1], 4.2], [e[0], e[1], 3.4]], st({ bias: b - 0.3 })); }, fore = (e, h, far) => { const b = far ? -1.2 : -0.3; f.tube([[e[0], e[1], 3.9], [mix(e[0], h[0], 0.45), mix(e[1], h[1], 0.45), 3.7], [h[0], h[1], 2.7]], st({ bias: b })); f.ell(e[0], e[1], 3.4, 3.4, st({ form: 'sphere', sep: 1.2, bias: far ? -0.8 : 0.1 })); f.line([[mix(e[0], h[0], 0.86) - 3, mix(e[1], h[1], 0.86) - 1], [mix(e[0], h[0], 0.86) + 3, mix(e[1], h[1], 0.86) + 1]], { mat: 'veGold', on: 'veSteel', lvl: far ? 3 : 5, w: 1.6 }); }, fist = (h, far) => f.ell(h[0], h[1], 4, 3.5, st({ form: 'sphere', bias: far ? -0.7 : 0.1, refl: null }));
    part('奥の腕', () => up(() => { arm(sF, eF, wF, 1); fore(eF, wF, 1); }));
    part('頭', () => up(() => { f.tube([[3, -84, 3], [hx - 0.6, hy + 4, 2.8]], { mat: 'veSkin', sep: 9, self: 0, bias: -1.6 }); f.push().move(hx, hy).turn(p.tilt); f.ell(-0.6, -4, 9.6, 9, { mat: 'veHair', sep: 9, bias: -0.8, max: 6, tex: T.strand(0.8, 2) });
      f.tube([[3, -11, 4], [-6, -8, 4.4], [-8.4, 1, 3.8], [-7.6 + d1 * 0.3, 10, 3], [-9 + w(1) * 0.6 + d1 * 0.9, 20 - Math.abs(d1) * 0.3, 0.8]], { mat: 'veHair', sep: 9, self: 0, bias: -0.4, max: 6.6, tex: T.strand(1, 5) }); f.tube([[4, -11, 3.4], [8.8, -7, 2.8], [9, 0, 2.2], [8 + d1 * 0.5, 9, 0.7]], { mat: 'veHair', sep: 9, self: 0, bias: -1, tex: T.strand(0.9, 6) }); f.pop(); }));
    part('冠', () => up(() => { f.push().move(hx, hy).turn(p.tilt); for (const [a, b, c, d, r] of [[-8, -9, -15, -17, 2], [8, -9, 14, -18, 1.9], [-4.4, -11, -7.4, -20, 2.3], [5.4, -11, 7.6, -20, 2.2], [0.6, -11, 0.4, -23, 2.6]]) f.tube([[a, b, r], [(a + c) / 2, (b + d) / 2, r * 0.8], [c, d, 0.6]], st({ bias: a > 3 ? -0.8 : -0.1 })); f.tube([[-9.6, -7.6, 1.8], [0.6, -9.6, 2.2], [9.6, -8, 1.7]], go({ bias: 0.1 })); f.ell(1.4, -9.4, 1.8, 2, { mat: 'veLin', sep: 9, bias: 1 }); f.pop(); }));
    part('上腕', () => up(() => arm(sN, eN, wN, 0))); part('前腕', () => up(() => fore(eN, wN, 0)));
    part('肩当て', () => up(() => guard(sN[0] - 1.4, -82, 1, 0)));
    part('仮面', () => up(() => f.stamp(FACE, hx - 5.5, hy - 9, K, { rim: 1 })));
    /* 大剣。刃は中央の稜で明るい面と暗い面に分ける */
    part('剣', () => up(() => { f.push().move(wN[0], wN[1]).turn(p.sa);
      f.shape([[-4.6, 7], [-4.4, 43], [0, 50, 'c'], [0, 7]], { mat: 'veSteel', form: 'flat', lvl: 5.4, sep: 9, tex: (X, Y) => (S(Y * 0.23 + X * 0.6) > 0.8 ? 1.4 : 0) }); f.shape([[0, 7], [0, 50, 'c'], [4.4, 43], [4.6, 7]], { mat: 'veSteel', form: 'flat', lvl: 2.8, sep: 0 }); f.line([[0, 9], [0, 36]], { mat: 'veSteel', on: 'veSteel', lvl: 1, w: 1.2 });
      f.tube([[0, -8, 1.8], [0, 6, 1.8]], { mat: 'veLin', sep: 9, self: 0, bias: -0.4 }); f.ell(0, -10.6, 3, 3, go({ form: 'sphere', bias: 0.1 })); f.tube([[-12, 4, 0.8], [-8, 7, 2.2], [0, 6.4, 2.8], [8, 7, 2.2], [12, 4, 0.8]], go({ bias: 0 })); f.pop(); }), p.sa > 1.9 && p.sa < 3 ? 72 : undefined);
    part('奥の拳', () => up(() => fist(wF, 1))); part('拳', () => up(() => fist(wN, 0)));
    part.go(); f.pop();
  }

  const OX = 82, OY = 124, base = { x: 0, jy: 0, y: 0, hx: 0, hy: 0, tilt: 0.05, lean: 0, tw: 0, amp: 1, lag: 0, h: [4, -52], kn: 1, sa: 0, nf: -5, ff: 14, fl: 0, d1: 0, d2: 0, u2: 0 }, ST = [], idle = [];
  /* 待機: 胸が先に上がり、頭、髪、裾の順に遅れる。ときどき首をわずかに傾ける */
  for (let i = 0; i < 24; i++) { const t = i / 24 * PI * 2, b = S(t), look = Math.max(0, S(t - 2.4)) ** 3; idle.push({ d: 105, p: { y: b > 0.1 ? 0 : 1, h: [4, b > 0.1 ? -52 : -53], hy: S(t - 0.7) > 0.4 ? -1 : 0, tilt: 0.05 + look * 0.1, lean: S(t - 0.4) * 0.012, lag: t, amp: 1.25 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 沈む → 剣を床から抜いて左へ回し、手前の肩へ担ぐ → 担いだまま深く沈んで止まる → 奥の足、腰、肩、剣の順に前へ出る
     → 刃は頭の後ろから上を回り、右下の床を打つ → 一度だけ跳ね返り、床に着けたまま止まる → 腰から起き上がり、突き立てて戻る */
  const attack = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 130, e: 'o', p: { y: 3, lean: 0.06, tilt: 0.1, h: [3, -50], lag: 0.6 } },
    { t: 330, e: 'io', p: { x: -5, y: 1, lean: -0.08, tw: -0.6, h: [-15, -68], sa: 1.5, hx: -1, tilt: 0, lag: 1.4 } },
    { t: 470, e: 'o', p: { kn: -1, x: -9, y: 1, lean: -0.15, tw: -1, h: [-20, -82], sa: 2.25, lag: 2 } }, { t: 690, e: 'io', p: { x: -13, y: 7, lean: -0.19, h: [-21, -82], sa: 2.42, hx: 0, tilt: 0.05, lag: 2.8 } },
    { t: 740, e: 'i', p: { x: -2, y: 4, lean: -0.04, tw: -0.5, h: [-14, -86], sa: 2.6, ff: 24, fl: 6, hx: 2 } }, { t: 768, e: 'l', p: { kn: 1, x: 9, y: 3, lean: 0.1, tw: 0.4, h: [15, -88], sa: 4.05, ff: 30, fl: 2, hx: 1 } },
    { t: 800, e: 'l', p: { x: 19, y: 6, lean: 0.24, tw: 1, h: [23, -70], sa: 5, ff: 32, fl: 0, tilt: 0.1, lag: 3.2 } }, { t: 834, e: 'l', p: { x: 23, y: 9, lean: 0.34, tw: 1.2, h: [21, -57], sa: 5.42, lag: 3.5 } },
    { t: 868, e: 'l', p: { h: [22, -60], sa: 5.3, y: 8 } }, { t: 910, e: 'l', p: { x: 24, h: [21, -57], sa: 5.42, y: 9.4 } }, { t: 1100, e: 'o', p: { x: 24.6, y: 10, lean: 0.36, lag: 4.2 } },
    { t: 1290, e: 'io', p: { x: 17, y: 5, lean: 0.14, tw: 0.5, h: [17, -62], sa: 5.6, hx: 0, lag: 4.8 } }, { t: 1470, e: 'io', p: { x: 4, y: -1, lean: -0.03, tw: 0, h: [5, -62], sa: 6.26, ff: 16, tilt: 0, lag: 5.4 } },
    { t: 1540, e: 'i', p: { x: 1, y: 4, lean: 0.05, h: [4, -48], sa: 6.283, ff: 14, tilt: 0.12 } }, { t: 1640, e: 'o', p: { x: 0, y: 1, lean: 0, h: [4, -53], tilt: 0.05, lag: 5.9 } }, { t: 1780, e: 'io', p: Object.assign(home(6.28), { sa: 6.283 }) }
  ], 30, ST));
  /* 被弾: 胸を押されて反り、剣にすがって膝まで沈み、押し返すように立つ。傾けるのは胴で、首はその半分だけ */
  const hurt = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 66, e: 'o', p: { x: -9, y: 0, lean: -0.2, tw: -0.6, hx: -3, hy: 1, tilt: -0.1, h: [-1, -57], sa: 0.26, fl: 3, lag: 0.8 } }, { t: 170, e: 'o', p: { x: -13, y: 2, lean: -0.13, hx: -2, tilt: -0.06, fl: 0, lag: 1.4 } },
    { t: 360, e: 'io', p: { x: -11, y: 9, lean: 0.18, tw: 0.2, hx: 2, hy: 3, tilt: 0.13, h: [6, -46], sa: -0.05, lag: 2.2 } }, { t: 540, e: 'l', p: { y: 9.6, lean: 0.19 } }, { t: 780, e: 'io', p: { x: -3, y: 0, lean: -0.04, tw: 0, hx: 0, hy: -1, tilt: 0, h: [4, -54], sa: 0, lag: 3.6 } }, { t: 940, e: 'o', p: home(4.4) }
  ], 30, ST));
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 54, (u, t, g) => ({ y: -Math.abs(S(t)) * 1.4 + 1, hy: S(t * 2) > 0.4 ? -1 : 0, h: [4 + S(t) * 1.4, -52 + S(t * 2)], tilt: 0.06, lean: 0.03 + S(t) * 0.012, lag: t, amp: 1.5, d1: -1.6 + S(t * 2) * 0.8, d2: -4 + S(t * 2 - 0.7) * 1.6, nf: g(-3, 0, u + 0.5, 7.5, 0)[0], ff: g(14, 0, u, 7.5, 0)[0], fl: -g(0, 0, u, 7.5, 4)[1] }));
  SL.chars = SL.chars || {}; SL.chars.veruda = { w: 173, h: 135, ox: OX, oy: OY, z: ZM, draw, base, step: 30, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/gantetsu.js === */
/* ボス「止まらずのガンテツ」。歩き出した工場。煉瓦の胴、二本の煙突、鎚の腕と鋏の腕。正面を右下へ向ける。
   大きな平たい面は 正面・側面・屋根 の三つに明るさを分け、煉瓦・鋲・配管・錆で面を割る。火だけが光る。
   重なりは 奥の脚 → 奥の腕 → 煙突 → 側面 → 屋根 → 正面 → 炉の口 → 目 → 手前の脚 → 歯車の肩 → 手前の腕。 */
(function (G) {
  'use strict';
  /* 全体の縮尺。点の数をタコ（約7700点）にそろえる。頭は体より大きめの縮尺で描く */
  const ZM = 0.68;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('gan'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t;
  const Z = { 奥の脚: 10, 奥の腕: 20, 煙突: 30, 側面: 40, 屋根: 50, 正面: 60, 目: 70, 炉の口: 80, 手前の脚: 90, 肩: 100, 手前の腕: 110 };
  const EYE = {
    0: ['nnnnnnnnnnnn', 'mKKKKKKKKKKm', 'mKrpywwyprKm', 'mKrpwWWwprKm', 'mmKrppppprKm', '.mmmmmmmmmm.'],
    1: ['nnnnnnnnnnnn', 'mooooooooonm', 'mnnnnnnnnnnm', 'mKKKKKKKKKKm', 'mmKrrrrrrKmm', '.mmmmmmmmmm.'],
    2: ['nnnnnnnnnnnn', 'mKKKKWKKKKKm', 'mKwWWKWWWwKm', 'mKwWKWWKWwKm', 'mmKwWWWWwKmm', '.mmmmmmmmmm.']
  };
  /* 煉瓦。段ごとにずらし、欠けと煤を散らす。k は面の傾き */
  const brick = (k, w) => (X, Y) => { const t = Y - X * k + 300, r = Math.floor(t / 6.4), x = X + 300 + (r & 1) * w / 2, c = Math.floor(x / w), fx = x - c * w, fy = t - r * 6.4, h = T.hash(r, c); return fy < 1.5 || fx < 1.5 ? -1.9 : (fy < 3 ? 0.9 : fy > 5.2 ? -0.7 : 0) + (h > 0.78 ? 0.9 : h < 0.24 ? -1 : 0); };
  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.9; f.soft = 1; f.push().move(OX + p.x * ZM, OY + p.jy * ZM).size(ZM, ZM); const y = p.y, part = SL.stack(f, Z), o = p.open;
    const ir = q => Object.assign({ mat: 'gaIron', sep: 9, self: 0, bias: -0.7, max: 6.6 }, q), ru = q => Object.assign({ mat: 'gaRust', sep: 9, self: 0, bias: -0.7, max: 6.2 }, q), br = q => Object.assign({ mat: 'gaBrass', sep: 9, self: 0, bias: -0.6, max: 6.4 }, q);
    const rivet = L => { for (const [a, b] of L) { f.dot(a, b, { mat: 'gaIron', lvl: 6 }); f.dot(a + 1, b + 1, { mat: 'gaIron', lvl: 0 }); } };
    /* 歯車 */
    const gear = (x, yy, r, n, a, b, m) => { const P = []; for (let i = 0; i < n; i++) for (const [d, q] of [[-0.3, 0.8], [-0.17, 1], [0.17, 1], [0.3, 0.8]]) { const t = a + (i + d) / n * PI * 2; P.push([x + C(t) * r * q, yy + S(t) * r * q, 'c']); } f.shape(P, { raw: 1, mat: m || 'gaRust', form: 'sphere', sep: 9, cast: 3, bias: b, max: 6.4 }); f.ell(x, yy, r * 0.62, r * 0.62, ir({ sep: 1.6, bias: b - 0.2 })); for (let i = 0; i < 5; i++) { const t = a + i / 5 * PI * 2; f.ell(x + C(t) * r * 0.4, yy + S(t) * r * 0.4, r * 0.12, r * 0.12, { mat: 'gaDark', lvl: 0, sep: 0 }); } f.ell(x, yy, r * 0.22, r * 0.22, br({ bias: b + 0.4 })); };
    /* 脚。油圧の筒と、三つ爪の足 */
    const leg = (a, q, far) => { const b = far ? -1.6 : -0.6; f.tube([[a[0], a[1] + y, 9], [mix(a[0], q[0], 0.45), mix(a[1] + y, q[1], 0.45), 8.4]], ir({ bias: b })); f.tube([[mix(a[0], q[0], 0.4), mix(a[1] + y, q[1], 0.4), 5.4], [q[0], q[1] - 7, 5]], br({ bias: b - 0.2, tex: (X, Y) => (Math.floor(Y + 200) % 4 === 0 ? -1.8 : 0) })); for (const [d, e] of [[-12, 0], [13, 0], [2, 4]]) f.tube([[q[0] + d * 0.2, q[1] - 7, 6], [q[0] + d * 0.8, q[1] - 4 + e * 0.6, 5], [q[0] + d * 1.3, q[1] + 1 + e, 1]], ir({ bias: b })); f.tube([[q[0] - 7, q[1] - 11, 3], [q[0] + 7, q[1] - 11, 3]], ru({ bias: b })); };
    part('奥の脚', () => { leg([36, -30], p.ff, 1); leg([-8, -26], p.mf, 1); });
    /* 腕の先。大きな鍛冶の鎚は奥の腕、三本の鋏は手前の腕。鎚を奥に付けるのは、振り下ろしても顔を隠さないため */
    const hammer = (h, b) => { f.push().move(h[0], h[1]).turn(p.ha); f.shape([[-17, 2, 'c'], [-13, -5, 'c'], [13, -5, 'c'], [17, 2, 'c'], [17, 22, 'c'], [13, 26, 'c'], [-13, 26, 'c'], [-17, 22, 'c']], ir({ form: 'cylx', cast: 4, bias: b, tex: (X, Y) => (T.hash(Math.floor(X / 3), Math.floor(Y / 3)) > 0.85 ? -1.4 : 0) })); for (const q of [3, 19]) f.tube([[-17, q, 2], [0, q + 1.6, 2.4], [17, q, 2]], br({ bias: b })); f.shape([[-14, 25, 'c'], [14, 25, 'c'], [11, 31, 'c'], [-11, 31, 'c']], ir({ form: 'cylx', bias: b - 0.7 })); for (const a of [-11, -4, 4, 11]) { f.dot(a, 11, { mat: 'gaIron', lvl: 6 }); f.dot(a + 1, 12, { mat: 'gaIron', lvl: 0 }); } f.pop(); };
    const claw = (h, e, b) => { const a = Math.atan2(h[1] - e[1], h[0] - e[0]); for (const [d, l] of [[-1, 24], [0.05, 26], [0.95, 23]]) f.tube([[h[0], h[1], 5.4], [h[0] + C(a + d) * 13, h[1] + S(a + d) * 13, 5], [h[0] + C(a + d * 0.5) * l, h[1] + S(a + d * 0.5) * l, 0.6]], ir({ bias: b, tex: (X, Y, u, v) => (Math.abs(v + 0.2) < 0.14 ? 1.3 : 0) })); f.ell(h[0], h[1], 6.6, 6.6, br({ bias: b })); f.ell(h[0], h[1], 2.6, 2.6, { mat: 'gaDark', lvl: 1, sep: 0 }); };
    part('奥の腕', () => { const h = [p.fh[0], p.fh[1] + y], e = [p.fe[0], p.fe[1] + y]; f.tube([[42, -82 + y, 8], [e[0], e[1], 7]], ir({ bias: -1.3, tex: (X, Y, u) => ((u * 6) % 1 < 0.3 ? -1.6 : 0.3) })); f.tube([[e[0], e[1], 6.6], [h[0], h[1], 7.4]], ru({ bias: -0.9 })); f.ell(e[0], e[1], 7, 7, br({ bias: -0.8 })); f.ell(e[0], e[1], 2.8, 2.8, { mat: 'gaDark', lvl: 1, sep: 0 }); hammer(h, -0.8); });
    f.push().move(0, y).turn(p.tilt, 0, -20);
    /* 煙突。上へ広がる口、鉄の輪、煉瓦 */
    part('煙突', () => { for (const [x, t, r, b] of [[24, -124, 9, -1.5], [-10, -136, 11, -0.7]]) { f.tube([[x, -92, r + 1.6], [x - 1, (t - 92) / 2, r], [x - 2, t + 9, r * 0.92]], ru({ bias: b, tex: (X, Y, u, v) => { const q = Y + 300, j = Math.floor(q / 6.4), c = v * 2 + (j & 1) * 0.5 + 9; return q - j * 6.4 < 1.6 || c - Math.floor(c) < 0.16 ? -1.7 : T.hash(j, Math.floor(c)) > 0.7 ? 1 : 0; } })); for (const q of [0.3, 0.68]) f.tube([[x - r - 1, mix(-92, t, q), 1.8], [x - 1, mix(-92, t, q) + 2, 2.2], [x + r - 1, mix(-92, t, q), 1.8]], ir({ bias: b + 0.1 })); f.shape([[x - 2 - r, t + 7], [x - 5 - r, t - 2], [x + 1 + r, t - 2], [x - 2 + r, t + 7]], ir({ form: 'cylx', bias: b })); f.ell(x - 2, t - 2.6, r + 3, 3.4, ir({ bias: b + 0.6 })); f.ell(x - 2, t - 2.6, r, 2.2, { mat: 'gaDark', lvl: 0, sep: 0 }); f.ell(x - 1, t - 1.8, r * 0.6, 1.2, { mat: 'gaFire', lvl: 2, sep: 0 }); } });
    /* 側面。暗い煉瓦と、外へ這う配管 */
    part('側面', () => { f.shape([[-52, -82, 'c'], [-20, -94, 'c'], [-20, -18, 'c'], [-46, -26, 'c'], [-54, -44, 'c']], ru({ form: 'flat', lvl: 2.6, tex: brick(-0.3, 13), grain: 1 })); f.tube([[-46, -74, 3.4], [-48, -54, 3.4], [-36, -48, 3.4], [-36, -28, 3.4]], br({ bias: -0.4, tex: (X, Y, u) => ((u * 7) % 1 < 0.2 ? -1.5 : 0) })); f.tube([[-40, -80, 2.4], [-30, -62, 2.4], [-28, -30, 2.4]], ir({ bias: -0.4 })); for (const [a, b] of [[-48, -54], [-36, -48]]) f.ell(a, b, 4.4, 4.4, br({ bias: -0.3 })); });
    /* 屋根。鋸の歯のように並ぶ三枚 */
    part('屋根', () => { for (const [x, b] of [[30, -1.6], [4, -1], [-24, -0.4]]) { f.shape([[x - 28, -80, 'c'], [x - 20, -106, 'c'], [x + 12, -88, 'c'], [x + 22, -74, 'c'], [x - 4, -72, 'c']], ir({ form: 'flat', lvl: 4 + b, tex: (X, Y) => { const q = (X * 0.9 + Y * 0.4 + 300) % 8; return q < 1.8 ? -1.6 : q < 3.6 ? 1 : 0; } })); f.shape([[x - 20, -106, 'c'], [x - 16, -107, 'c'], [x + 24, -76, 'c'], [x + 22, -72, 'c']], br({ form: 'flat', lvl: 4 + b * 0.8 })); } });
    /* 正面。鉄枠で締めた煉瓦 */
    part('正面', () => { f.shape([[-26, -84, 'c'], [48, -76, 'c'], [52, -32, 'c'], [42, -14, 'c'], [-18, -14, 'c'], [-28, -34, 'c']], ru({ form: 'sphere', bias: -0.1, min: 1.4, max: 5.8, grain: 0.3, tex: brick(0.1, 14) }));
      for (const P of [[[-26, -82], [12, -79], [48, -74]], [[-28, -34], [-18, -15], [12, -13], [42, -15], [52, -32]]]) f.tube(P.map(q => [q[0], q[1], 4]), ir({ bias: -0.4, tex: (X, Y, u, v) => (v < -0.4 ? 0.8 : 0) })); f.tube([[-26, -82, 4], [-28, -34, 4]], ir({ bias: -0.1 })); f.tube([[48, -74, 3.4], [52, -32, 3.4]], ir({ bias: -1.5 }));
      rivet([[-20, -82], [-8, -81], [4, -80], [16, -79], [28, -77], [40, -76], [-27, -72], [-27, -60], [-28, -48], [-22, -25], [0, -14], [14, -14], [30, -15]]);
      /* 圧力計と、錆の垂れ */
      f.ell(-15, -46, 7, 7, br({ bias: -0.2 })); f.ell(-15, -46, 5, 5, { mat: 'gaGlass', lvl: 5, sep: 0 }); f.line([[-15, -46], [-15 + C(p.dial) * 4, -46 + S(p.dial) * 4]], { mat: 'gaFire', lvl: 2 }); for (const [a, b] of [[-19, -46], [-15, -50], [-11, -46]]) f.dot(a, b, { mat: 'gaDark', lvl: 0 });
      for (const [a, b, l] of [[-6, -76, 10], [34, -73, 13], [44, -70, 9]]) f.shape([[a - 1.6, b], [a + 1.8, b], [a + 0.8, b + l * 0.6], [a, b + l]], { mat: 'gaDark', on: 'gaRust', lvl: 2, sep: 0 }); });
    /* 目。ひさしの下でつながる二つの灯 */
    part('目', () => { f.stamp(EYE[p.eye], -9, -69, K, { rim: 1 }); f.stamp(EYE[p.eye].map(r => r.slice(0, 10)), 23, -66, K, { rim: 1 }); f.shape([[-14, -71], [4, -73], [14, -63, 'c'], [2, -67]], ir({ form: 'round', r: 4, sep: 9, cast: 2, bias: -0.1 })); f.shape([[38, -68], [22, -71], [15, -63, 'c'], [24, -65]], ir({ form: 'round', r: 4, sep: 9, cast: 2, bias: -1 })); });
    /* 炉の口。鉄の歯が上下から噛む */
    part('炉の口', () => { const h = 11 + o * 6, Q = (k, g) => [[-7 + k, -38 - g + k, 'c'], [16, -42 - g + k], [38 - k, -37 - g + k, 'c'], [41 - k, -34 + g * 0.2], [35 - k, -34 + h - k + g, 'c'], [15, -32 + h - k + g], [-4 + k, -34 + h - k + g, 'c'], [-9 + k, -36 + g * 0.2]]; f.shape(Q(0, 3), ir({ form: 'round', r: 4, cast: 4, castA: 1.8, bias: -0.3 })); f.shape(Q(4, 3), { mat: 'gaDark', lvl: 0, sep: 0 });
      const y1 = -34 + h - 1.4, z = 1 + S(p.lag * 4) * 0.14 + o * 0.5, fl = (x, w, t, l) => f.shape([[x - w, y1], [x - w * 0.8, y1 - t * 0.45], [x + S(p.lag * 3 + x) * 2, y1 - t, 'c'], [x + w * 0.8, y1 - t * 0.4], [x + w, y1]], { mat: 'gaFire', on: ['gaDark', 'gaFire'], lvl: l, sep: 0 }); for (const [x, w, t, l] of [[2, 7, 10, 2], [27, 7, 10, 2], [15, 9, 13, 3], [5, 4.4, 6, 4], [24, 4.4, 6.4, 4], [15, 5.4, 8, 5], [15, 2.6, 4, 6]]) fl(x, w, t * z, l);
      for (let i = 0; i < 6; i++) { const x = -1.4 + i * 6.6; f.shape([[x - 2.8, -39.4 - (i % 5 ? 1.4 : 0)], [x + 2.8, -39.4 - (i % 5 ? 1.4 : 0)], [x + 0.6, -31.6], [x - 0.6, -31.6]], { raw: 1, mat: 'gaIron', on: ['gaDark', 'gaFire'], lvl: 5, sep: 9 }); if (i < 5) f.shape([[x + 0.8, y1 + 0.6], [x + 5.8, y1 + 0.6], [x + 3.7, y1 - 6.4], [x + 2.9, y1 - 6.4]], { raw: 1, mat: 'gaIron', on: ['gaDark', 'gaFire'], lvl: 4, sep: 9 }); } });
    f.pop();
    part('手前の脚', () => leg([-34, -26], p.nf, 0));
    part('肩', () => { gear(-46, -80 + y, 19, 12, p.spin, -0.5); gear(-60, -58 + y, 10, 8, -p.spin * 1.6, -0.6, 'gaBrass'); });
    /* 手前の腕。蛇腹の管の先に鋏 */
    part('手前の腕', () => { const h = [p.nh[0], p.nh[1] + y], e = [p.ne[0], p.ne[1] + y]; f.tube([[-46, -80 + y, 7], [e[0], e[1], 7]], ir({ tex: (X, Y, u) => ((u * 7) % 1 < 0.32 ? -1.8 : 0.4) })); f.tube([[e[0], e[1], 7], [h[0], h[1], 7]], ru({ bias: -0.4, tex: (X, Y, u, v) => (Math.abs(v + 0.3) < 0.13 ? 1.3 : 0) })); claw(h, e, -0.4); f.ell(e[0], e[1], 7.4, 7.4, br({ bias: -0.3 })); f.ell(e[0], e[1], 3, 3, { mat: 'gaDark', lvl: 1, sep: 0 }); });
    part.go(); f.pop();
  }
  const OX = 69, OY = 117, base = { x: 0, jy: 0, y: 0, tilt: 0, open: 0.2, eye: 0, spin: 0, dial: -2.4, lag: 0, ne: [-66, -62], nh: [-64, -40], ha: -0.08, fe: [68, -78], fh: [74, -58], nf: [-36, 0], mf: [-6, -4], ff: [42, -7] }, ST = ['eye'], idle = [];
  for (let i = 0; i < 20; i++) { const t = i / 20 * PI * 2; idle.push({ d: 105, p: { y: S(t * 2) > 0 ? 0 : 1, tilt: S(t) * 0.012, open: 0.2 + Math.max(0, S(t * 2)) * 0.24, spin: i / 20 * PI / 3, dial: -2.4 + (S(t * 2) + 1) * 0.5, lag: t, nh: [-64, -40 + S(t) * 1.4], fh: [74, -58 + S(t - 0.8) * 1.6], eye: i === 9 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l, spin: PI / 3 });
  /* 攻撃: 鎚を煙突の高さまで振り上げ、胴ごと傾けて叩きつける */
  const attack = SL.keys(base, [
    { t: 0 }, { t: 320, e: 'o', p: { x: -5, y: 3, tilt: -0.07, fe: [64, -112], fh: [62, -136], ha: -3.2, nh: [-70, -44], open: 0.6, spin: -0.8, dial: -1, lag: 1.6 } }, { t: 520, e: 'io', p: { x: -8, y: 5, tilt: -0.1, fe: [62, -114], fh: [56, -138], ha: -3.4, open: 1, spin: -1, dial: 0.2, lag: 2.6 } },
    { t: 640, e: 'i', p: { x: 12, y: 0, tilt: 0.05, fe: [74, -106], fh: [92, -116], ha: -1.9, spin: 0.4, lag: 3.2 } }, { t: 720, e: 'l', p: { x: 22, y: 8, tilt: 0.12, fe: [74, -72], fh: [88, -50], ha: -0.35, nh: [-60, -46], nf: [-30, 1], spin: 1, lag: 3.8 } },
    { t: 940, e: 'o', p: { y: 6, tilt: 0.09, open: 0.5, lag: 4.6 } }, { t: 1200, e: 'io', p: { x: 7, y: 1, tilt: 0, fe: [68, -78], fh: [76, -62], ha: -0.1, nh: [-64, -40], open: 0.2, nf: [-36, -3], dial: -2.4, lag: 5.6 } }, { t: 1420, e: 'o', p: home(6.28) }
  ], 24, ST);
  const hurt = SL.keys(base, [
    { t: 0, p: { eye: 2 } }, { t: 90, e: 'o', p: { x: -6, tilt: -0.1, open: 1, ne: [-70, -66], nh: [-72, -46], fh: [78, -66], ha: -0.5, ff: [42, -11], dial: 0.4, spin: -0.5 } }, { t: 330, e: 'o', p: { x: -7, y: 4, tilt: 0.05, open: 0.1, eye: 1, ne: [-66, -60], nh: [-62, -38], fh: [72, -54], ha: 0.05, ff: [42, -7] } }, { t: 740, e: 'io', p: Object.assign(home(3.1), { spin: 0 }) }
  ], 24, ST);
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 57, (u, t, g) => ({ y: S(t * 3) * 1.2, tilt: S(t) * 0.03, open: 0.3 + Math.max(0, S(t * 3)) * 0.2, spin: u * PI / 3 * 2, dial: -2.2 + S(t * 3) * 0.4, lag: t, nh: [-64 + S(t) * 4, -40 + S(t * 2) * 2], fh: [74 - S(t) * 4, -58 + S(t * 2 - 0.8) * 2], nf: g(-36, 0, u, 8, 7), mf: g(-6, -4, u + 0.36, 8, 5), ff: g(42, -7, u + 0.68, 8, 7) }));
  SL.chars = SL.chars || {}; SL.chars.gantetsu = { w: 167, h: 126, ox: OX, oy: OY, z: ZM, draw, base, step: 21.8, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/yuranagi.js === */
/* ボス「拾い主ユラナギ」。大きな翼と光の輪を持つ神。足を着けず、衣の裾を引いて浮く。両の手のひらを上へ向け、落ちた物を受ける。
   等倍で描く。翼は一枚の大きな形で見せ、羽に分かれるのは先だけ。顔は白い仮面。目も口もない白い面に金の輪だけを描く。怒ると、代わりに翼の目が開く。
   重なりは 翼 → 光の輪 → 後ろ髪 → 奥の腕 → 衣 → 胴 → 手前の腕 → 頭 → 冠 → 仮面。羽を上げても輪は隠れず、仮面には髪も冠もかからない。
   突き出すのは敵に近い奥の手。手前の腕で胴を横切らない。 */
(function (G) {
  'use strict';
  const ZM = 1;
  const SL = G.SL, S = Math.sin, C = Math.cos, PI = Math.PI, K = SL.key('yur'), T = SL.tx, mix = (a, b, t) => a + (b - a) * t, RF = ['yuRefl', -0.46, 2];
  /* 仮面。目も口もなく、金の輪と縦の線だけ。どの動きでも同じ面 */
  const FACE = ['..............', '..............', '.......oWW....', '...WWWWoWWdc..', '..WWWooooodc..', '.WWWooWWWooc..', '.WWWoWWWWWnc..', '.WWWoWWoWWnc..', '.WWWoWWWWWnc..', '.eWWooWWWonc..', '.eWWWooonnd...', '..eWWWWoWdc...', '...eWWWodc....', '....eWWdc.....', '.....cc.......'];
  /* 翼に開く目 */
  const EYE = ['..KKKKK..', 'KKoyyyoKK', 'KWyKKyyoK', '.KoyyyoK.', '...KKK...'];
  /* 手。0 上へ向けて受ける 1 突き出す */
  const HAND = [['.....ss.', 'ss..ssst', 'sssssst.', '.sssstt.', '..ttt...'], ['.ssss...', 'sssssss.', 'ssssttss', '.sstss..', '...tt...']];
  const Z = { 奥の翼: 20, 手前の翼: 30, 輪: 35, 後ろ髪: 40, 奥の腕: 45, 奥の手: 47, 衣: 50, 胴: 60, 帯: 65, 手前の腕: 80, 手前の手: 85, 頭: 90, 冠: 95, 仮面: 98 };
  /* 二つ折れの腕。a 肩 h 手首 k 肘の出る側 */
  function bend(a, h, l1, l2, k) { const dx = h[0] - a[0], dy = h[1] - a[1], d = Math.max(0.01, Math.hypot(dx, dy)), e = Math.min(d, l1 + l2 - 0.2), ux = dx / d, uy = dy / d, q = (l1 * l1 - l2 * l2 + e * e) / (2 * e), n = Math.sqrt(Math.max(0, l1 * l1 - q * q)) * k; return [[a[0] + ux * q - uy * n, a[1] + uy * q + ux * n], [a[0] + ux * e, a[1] + uy * e]]; }
  /* 扇に開くひだ。上端で細かく、裾へ向かって深くなる */
  const fan = (c0, y0, w0, c1, y1, w1, n, ph) => (X, Y) => { const t = Math.max(0, Math.min(1, (Y - y0) / (y1 - y0))), u = (X - mix(c0, c1, t)) / mix(w0, w1, t), q = S(u * n + ph + S(t * 3 + ph) * 0.35), a = 0.35 + t * 0.75; return q > 0.5 ? 1.25 * a : q < -0.86 ? -2.6 * a : q < -0.35 ? -1.5 * a : 0; };

  /* 翼一枚。r 根元, w 手首, L 風切りの先（上から下へ）。下の羽から順に重ね、上の羽ほど手前に来る */
  function wing(f, r, w0, L0, far, a, gaze, E, wt, ws, wf) {
    /* 先へ行く羽ほど、手首を軸に遅れて回る。ws で扇を開き、wf で手首を引き寄せてたたむ（上げるときの形） */
    const w = [mix(w0[0], r[0], wf * 0.2), mix(w0[1], r[1], wf * 0.12)], z = 1 - wf * 0.3; ws -= wf * 0.3; const m0 = L0.length - 1, L = L0.map(([x, y], i) => { const g = (far ? -1 : 1) * (wt * (1 - i / m0 * 0.45) - ws * (i / m0 - 0.35)), c = C(g), q = S(g), X = (x - w0[0]) * z, Y = (y - w0[1]) * z; return [w[0] + X * c - Y * q, w[1] + X * q + Y * c]; });
    const M = far ? 'yuWingB' : 'yuWing', b = far ? -0.35 : -0.15, n = L.length, d = far ? 1 : -1, at = t => [mix(w[0], r[0], t), mix(w[1], r[1], t) - S(t * PI) * 3];
    f.push().move(r[0], r[1]).turn(a).move(-r[0], -r[1]);
    /* 羽。根元は細く、中ほどで広がり、先は尖る。隣とは薄い影だけで分ける */
    const quill = (s, e, k, bb, sag) => { const dx = e[0] - s[0], dy = e[1] - s[1], n = [-dy * sag * d, dx * sag * d], q = t => [mix(s[0], e[0], t) + n[0] * S(t * PI), mix(s[1], e[1], t) + n[1] * S(t * PI)]; f.tube([[...q(0), k * 0.7], [...q(0.35), k], [...q(0.7), k * 0.9], [...q(0.9), k * 0.5], [...q(1), 0.4]], { mat: M, sep: 2.2, self: 0, bias: bb, max: 6, tex: (X, Y, u, v) => { const z = v * d * (far ? 1 : -1); return (z > 0.3 ? -1.2 : z < -0.4 ? 0.7 : 0) - (u > 0.86 ? 0.9 : 0); } }); };
    const tip = t => { const q = t * (n - 1), a = Math.min(n - 2, Math.floor(q)), h = q - a; return [mix(L[a][0], L[a + 1][0], h), mix(L[a][1], L[a + 1][1], h)]; }, N = far ? 9 : 11;
    for (let i = N - 1; i >= 0; i--) { const t = i / (N - 1), e = tip(t); quill(at(t * 0.88), e, far ? 3.9 : 4.3, b - t * 0.3, -0.07); }
    /* 短い羽を二段。長い羽の付け根を屋根のように覆う */
    for (const [q, k, bb] of [[0.6, 3.9, 0.3], [0.36, 3.6, 0.7]]) for (let i = N - 1; i >= 0; i--) { const t = (i + (q > 0.5 ? 0.5 : 0)) / N, s = at(t * 0.92), e = tip(Math.min(1, t)); quill(s, [mix(s[0], e[0], q), mix(s[1], e[1], q)], k, b + bb - t * 0.3, -0.06); }
    f.tube([[r[0], r[1], 4], [at(0.5)[0], at(0.5)[1], 4.2], [w[0], w[1], 3.6], [mix(w[0], L[0][0], 0.4), mix(w[1], L[0][1], 0.4), 1]], { mat: M, sep: 2.2, self: 0, bias: b + 0.35, max: 6.4, refl: far ? null : RF, tex: (X, Y, u, v) => { const q = (u * 9 + Math.abs(v) * 0.7) % 1; return q < 0.2 ? -1.5 : 0; } });
    if (gaze && wf < 0.3) for (const [x, y] of E) f.stamp(EYE, x, y, K, { rim: 0 });
    f.pop();
  }

  function draw(f, p) {
    p = Object.assign({}, base, p); f.grain = 0.42; f.soft = 1; f.push().move(OX + p.x, OY + p.jy + Math.round(p.y)); const part = SL.stack(f, Z), w = i => S(p.lag - i * 0.7) * p.amp, g = p.wing;
    const up = fn => { f.push().move(1, -52).turn(p.lean).move(-1, 52); fn(); f.pop(); };
    const sN = [-7, -71], sF = [14, -71], [eN, wN] = bend(sN, p.nh, 14, 13, -1), [eF, wF] = bend(sF, p.fh, 13, 12, 1), hx = 5 + p.hx, hy = -88 + p.hy, d1 = p.d1, d2 = p.d2, u2 = p.u2;
    const ro = o => Object.assign({ mat: 'yuRobe', sep: 9, self: 0, bias: -0.5, min: 1.4, max: 5.4, refl: RF }, o), go = o => Object.assign({ mat: 'yuGold', sep: 9, self: 0, bias: -0.1, max: 6.4 }, o), sk = (P, far) => f.tube(P, { mat: 'yuSkin', sep: 9, self: 0, bias: far ? -1.1 : -0.3, max: far ? 5 : 6, grain: 0.2 });
    part('輪', () => up(() => { const cx = 4 + p.hx * 0.5 + d1 * 0.22, cy = -91 + u2 * 0.25, P = [], n = 40; for (let i = 0; i <= n; i++) { const a = i / n * PI * 2; P.push([cx + C(a) * 19, cy + S(a) * 19, 1.9]); } for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2 - PI / 2, l = i % 2 ? 3.6 : 7; f.tube([[cx + C(a) * 19, cy + S(a) * 19, 2.4], [cx + C(a) * (20 + l), cy + S(a) * (20 + l), 0.6]], go({ bias: -0.2 })); } f.tube(P, go({ tex: (X, Y, u) => ((u * 16) % 1 < 0.16 ? -1.6 : 0) })); }));
    part('奥の翼', () => up(() => wing(f, [12, -68], [31, -90], [[46, -107], [55, -96], [57, -83], [54, -70], [47, -59], [37, -51]], 1, -g * 0.3 + w(1) * 0.02, p.gaze, [[31, -83], [41, -74]], p.wt, p.ws, p.wf)));
    part('手前の翼', () => up(() => wing(f, [-5, -68], [-29, -92], [[-46, -109], [-58, -99], [-62, -85], [-61, -71], [-55, -58], [-45, -48], [-32, -42]], 0, g * 0.46 - p.lean * 0.9 - w(1) * 0.02, p.gaze, [[-37, -86], [-49, -77], [-36, -68]], p.wt, p.ws, p.wf)));
    part('後ろ髪', () => up(() => { for (const [a, l, r, m, b] of [[4, 26, 4, 2, -1.7], [-3, 38, 5.4, 0, -1.1], [-7, 32, 5, 1, -0.7]]) f.tube([[hx + a * 0.6, hy - 2, r + 1], [hx + a * 1.3 + w(1 + m) * 0.6, hy + l * 0.36, r + 0.6], [hx + a * 1.7 + w(2 + m) * 1.6 + d1 * 0.8, hy + l * 0.72 + u2 * 0.3, r * 0.8], [hx + a * 2.1 + w(3 + m) * 2 + d1, hy + l + u2 * 0.7 - Math.abs(d1) * 0.4, 0.7]], { mat: 'yuGold', sep: 1.6, self: 0, bias: b, max: 6, tex: T.strand(1, m) }); }));
    /* 腕。袖は肘まで、口が広く垂れる。肘から先は素肌に腕輪ひとつ */
    const arm = (s, e, h, far, m) => { const b = far ? -1.3 : -0.35; sk([[e[0], e[1], 2.6], [h[0], h[1], 2]], far); f.line([[mix(e[0], h[0], 0.72) - S(Math.atan2(h[1] - e[1], h[0] - e[0])) * -2.6, mix(e[1], h[1], 0.72) - C(Math.atan2(h[1] - e[1], h[0] - e[0])) * 2.6], [mix(e[0], h[0], 0.72) + S(Math.atan2(h[1] - e[1], h[0] - e[0])) * -2.6, mix(e[1], h[1], 0.72) + C(Math.atan2(h[1] - e[1], h[0] - e[0])) * 2.6]], { mat: 'yuGold', lvl: far ? 4 : 5, w: 2 });
      /* 袖口。手の出る側へ開き、肘の下へ垂れる */
      const k = h[0] < e[0] ? -1 : 1, q = [mix(e[0], h[0], 0.45), mix(e[1], h[1], 0.45)], lo = Math.max(e[1], q[1]); f.shape([[e[0] - 3.6 * k, e[1] - 3], [q[0], q[1] - 3.2], [q[0] + 2 * k, q[1] + 3], [q[0] + w(3) * 1.2 + d1 * 0.5, lo + 14 + u2 * 0.4, 'c'], [e[0] - 3.4 * k + w(3) * 0.8 + d1 * 0.4, lo + 8]], ro({ form: 'cylx', bias: b - 0.2, tex: T.fold(7, 1, m) })); f.line([[q[0] + 0.4 * k, q[1] - 2.4], [q[0] + 1.6 * k, q[1] + 3], [q[0] + w(3) * 1.2 + d1 * 0.5, lo + 12.6], [e[0] - 2.6 * k + w(3) * 0.8 + d1 * 0.4, lo + 7.4]], { mat: 'yuGold', on: 'yuRobe', lvl: far ? 3 : 5, w: 1.4 });
      f.tube([[s[0], s[1], 4.6], [mix(s[0], e[0], 0.5), mix(s[1], e[1], 0.5), 4.6], [e[0], e[1], 4]], ro({ bias: b })); };
    const hand = (h, k, far) => f.stamp(far || k ? HAND[k] : HAND[0].map(r => r.split('').reverse().join('')), h[0] - (k ? 1 : far ? 2 : 6), h[1] - 3, K, { rim: 1 });
    part('奥の腕', () => up(() => arm(sF, eF, wF, 1, 1))); part('奥の手', () => up(() => hand(wF, p.hit, 1)));
    /* 衣。腰から一枚で落ち、裾は風で左へ流れて三つに分かれる */
    part('衣', () => { const a = w(2) * 1.6 + d2 * 0.7, b = w(3) * 2.6 + d2 * 1.2, u = u2 * 0.9; f.shape([[-6, -56], [10, -56], [14, -44], [16 + a * 0.4, -26], [14 + a, -12], [6 + b, 1 + u, 'c'], [2 + a, -9 + u * 0.5], [-8 + b, 3 + u, 'c'], [-9 + a, -10 + u * 0.5], [-24 + b * 1.3, -2 + u - Math.abs(d2) * 0.4, 'c'], [-16 + a, -22], [-12, -42]], ro({ form: 'cylx', bias: 0.1, min: 1, max: 6, cast: 2, grain: 0.9, tex: (X, Y) => { const t = Math.max(0, (Y + 56) / 58), u = (X - 2 + t * 6 - d2 * t) / mix(8, 17, t), q = S(u * 7.6 + 1.2 + S(t * 3) * 0.5), k = 0.4 + t * 0.8; return q > 0.88 ? 1.7 * k : q > 0.45 ? 0.5 * k : q < -0.8 ? -2.8 * k : q < -0.25 ? -1.5 * k : 0; } }));
      f.line([[-23 + b * 1.3, -4 + u - Math.abs(d2) * 0.4], [-9 + a, -12 + u * 0.5], [-8 + b, 1 + u], [2 + a, -11 + u * 0.5], [6 + b, -1 + u], [13 + a, -13 + u * 0.3]].map((q, i) => i % 2 ? [q[0], q[1], 'c'] : q), { mat: 'yuGold', on: 'yuRobe', lvl: 5, w: 1.5 }); });
    /* 胴。白い布を胸で交差させ、金の帯で締める */
    part('胴', () => up(() => { f.shape([[-9, -74], [2, -78], [15, -74], [14, -65], [10, -57], [10, -52], [-6, -52], [-6, -57], [-10, -65]], ro({ form: 'cylx', bias: -0.4, cast: 2 })); f.shape([[-1, -78], [8, -78], [4, -68, 'c']], { mat: 'yuSkin', form: 'flat', lvl: 4, sep: 9 });
      f.tube([[-9, -75, 3.4], [-2, -70, 3], [6, -61, 2]], { mat: 'yuWing', sep: 9, self: 0, bias: 0 }); f.tube([[15, -75, 3], [10, -70, 2.6], [3, -61, 2]], { mat: 'yuWing', sep: 9, self: 0, bias: -0.9 }); }));
    part('帯', () => up(() => { f.tube([[-7, -56, 2], [2, -54.4, 2.6], [11, -56, 1.9]], go()); f.ell(3, -54.6, 2.6, 2.8, { mat: 'yuRobe', sep: 9, bias: 0.8 }); f.tube([[3, -52, 1.6], [4 + w(2) + d1 * 0.4, -42, 1.4], [3 + w(3) * 1.4 + d1 * 0.9, -32 + u2 * 0.3 - Math.abs(d1) * 0.2, 1]], go({ bias: 0 })); }));
    part('手前の腕', () => up(() => arm(sN, eN, wN, 0, 2))); part('手前の手', () => up(() => hand(wN, 0, 0)));
    part('頭', () => up(() => { sk([[3.4, -75, 2.8], [hx - 0.8, hy + 4, 2.7]], 1); f.push().move(hx, hy).turn(p.tilt); f.ell(-0.6, -4, 9.6, 8.8, { mat: 'yuGold', sep: 9, bias: -0.7, max: 6, tex: T.strand(0.8, 2) });
      f.tube([[3, -11, 4], [-6, -8, 4.2], [-8.2, 1, 3.6], [-7.4 + d1 * 0.3, 9, 2.8], [-8.6 + w(1) * 0.6 + d1 * 0.9, 18 + u2 * 0.3, 0.8]], { mat: 'yuGold', sep: 9, self: 0, bias: -0.3, max: 6.6, tex: T.strand(1, 5) }); f.tube([[4, -11, 3.4], [9, -7, 2.8], [9.6, 0, 2.2], [8.6, 9, 0.7]], { mat: 'yuGold', sep: 9, self: 0, bias: -0.9, tex: T.strand(0.9, 6) }); f.pop(); }));
    part('冠', () => up(() => { f.push().move(hx, hy).turn(p.tilt); f.tube([[-9.4, -7, 1.5], [1, -9, 1.9], [9.8, -7.4, 1.4]], { mat: 'yuWing', sep: 9, self: 0, bias: 0.3 }); f.ell(2, -9.4, 2.2, 2.6, { mat: 'yuRobe', sep: 9, bias: 1 }); f.pop(); }));
    part('仮面', () => up(() => f.stamp(FACE, hx - 5.5, hy - 9, K, { rim: 1 })));
    part.go(); f.pop();
  }

  const OX = 79, OY = 146, base = { x: 0, jy: 0, y: -5, hx: 0, hy: 0, tilt: 0.05, lean: 0, wing: 0, wt: 0, ws: 0, wf: 0, gaze: 0, hit: 0, amp: 1, lag: 0, nh: [-23, -62], fh: [30, -64], d1: 0, d2: 0, u2: 0 }, ST = ['gaze', 'hit'], idle = [];
  /* 待機: 翼は広げたままゆっくり打ち下ろし、手首からたたんで短く引き上げる。体は打ち下ろしで浮き、引き上げで沈む。羽の先は半拍遅れてしなる */
  for (let i = 0; i < 24; i++) { const v = i / 24, t = v < 0.58 ? v / 0.58 * PI : PI + (v - 0.58) / 0.42 * PI, r = v * PI * 2; idle.push({ d: 95, p: { y: -5 + C(t - 0.5) * 2.8, u2: S(t - 0.4) * 2.4, hy: C(t + 0.3) > 0.55 ? -1 : 0, tilt: 0.05 + C(t - 1) * 0.03, wing: C(t) * 0.4, wt: S(t - 0.35) * 0.28, ws: C(t) * 0.1, wf: Math.max(0, -S(t)) * 0.75, lag: r, amp: 1.15, nh: [-23, -62 + C(t - 0.9) * 1.6], fh: [30, -64 + C(t - 1.1) * 1.6], gaze: i > 4 && i < 12 ? 1 : 0 } }); }
  const home = l => Object.assign({}, base, { lag: l });
  /* 攻撃: 沈む → 翼をたたんで引き上げ、頭の上で大きく開いて止まる → 一度に打ち下ろし、その勢いで滑り込む
     → 敵に近い奥の手のひらで押す（手前の手は後ろへ残す） → 羽を下ろしきって止まる → たたんで引き上げ、二度羽ばたいて戻る */
  const attack = SL.trail(SL.keys(base, [
    { t: 0 }, { t: 160, e: 'o', p: { y: 1, lean: 0.06, wing: -0.55, wt: 0.3, ws: -0.1, nh: [-20, -55], fh: [27, -57], tilt: 0.1, lag: 0.8 } }, { t: 270, e: 'io', p: { x: -3, y: -3, lean: -0.04, wing: 0.25, wf: 1, wt: -0.35 } }, { t: 340, e: 'h', p: { gaze: 1 } },
    { t: 430, e: 'o', p: { x: -8, y: -14, lean: -0.15, wing: 1.02, wf: 0, wt: 0.1, ws: 0.42, nh: [-25, -76], fh: [31, -72], tilt: -0.05, hx: -1, lag: 1.8 } }, { t: 680, e: 'io', p: { x: -13, y: -18, lean: -0.2, wing: 1.14, wt: 0.22, ws: 0.5, fh: [25, -72], lag: 2.6 } },
    { t: 734, e: 'i', p: { x: -2, y: -12, lean: -0.06, wing: 0.62, wt: -0.4, ws: 0.25, nh: [-24, -72], fh: [24, -70], hx: 1, tilt: 0.04 } }, { t: 768, e: 'l', p: { x: 12, y: -5, lean: 0.12, wing: -0.1, wt: -0.6, ws: 0.05, nh: [-25, -66], fh: [33, -70], hit: 1, lag: 3 } }, { t: 802, e: 'l', p: { x: 24, y: 0, lean: 0.3, wing: -0.85, wt: -0.5, ws: 0, nh: [-24, -62], fh: [37, -66], hx: 2, tilt: 0.1 } },
    { t: 870, e: 'l', p: { x: 30, y: 3, lean: 0.4, wing: -1.2, wt: 0.2, ws: 0.05, nh: [-23, -62], fh: [37, -68], lag: 3.6 } }, { t: 1060, e: 'o', p: { x: 31, y: 2, lean: 0.36, wing: -1.12, wt: 0.1, lag: 4.2 } }, { t: 1070, e: 'h', p: { hit: 0 } },
    { t: 1150, e: 'io', p: { x: 24, y: -2, lean: 0.12, wing: -0.1, wf: 1, wt: -0.35, fh: [32, -66] } }, { t: 1240, e: 'o', p: { x: 18, y: -8, lean: 0, wing: 0.62, wf: 0, wt: 0.1, ws: 0.2, nh: [-23, -62], fh: [30, -64], hx: 0, tilt: 0, lag: 4.8 } }, { t: 1390, e: 'io', p: { x: 8, y: -10, lean: -0.04, wing: -0.48, wt: 0.25, ws: -0.1 } }, { t: 1400, e: 'h', p: { gaze: 0 } },
    { t: 1470, e: 'io', p: { x: 5, y: -8, wing: 0, wf: 0.75, wt: -0.25 } }, { t: 1560, e: 'o', p: { x: 2, y: -4, lean: -0.02, wing: 0.44, wf: 0, wt: 0, ws: 0.1, lag: 5.7 } }, { t: 1740, e: 'io', p: home(6.28) }
  ], 30, ST));
  /* 被弾: 押されて羽が跳ね上がり、力が抜けて沈み、ひと打ちで持ち直す。傾けるのは胴で、首はその半分だけ */
  const hurt = SL.trail(SL.keys(base, [
    { t: 0, p: { gaze: 1 } }, { t: 66, e: 'o', p: { x: -10, y: -9, lean: -0.22, wing: 0.9, wt: 0.4, ws: 0.35, hx: -3, hy: 1, tilt: -0.1, nh: [-25, -71], fh: [33, -73], lag: 0.8 } }, { t: 210, e: 'o', p: { x: -14, y: -4, lean: -0.12, wing: 0.55, wt: -0.2, tilt: -0.05, lag: 1.5 } }, { t: 400, e: 'io', p: { x: -11, y: 2, lean: 0.16, wing: -0.6, wt: 0.25, ws: -0.15, hx: 1, hy: 3, tilt: 0.12, nh: [-19, -55], fh: [27, -57], lag: 2.4 } }, { t: 410, e: 'h', p: { gaze: 0 } },
    { t: 500, e: 'io', p: { x: -9, y: 0, lean: 0.08, wing: 0, wf: 0.9, wt: -0.3 } }, { t: 610, e: 'o', p: { x: -5, y: -7, lean: -0.02, wing: 0.55, wf: 0, wt: 0.05, ws: 0.1, hx: 0, hy: 0, tilt: 0, nh: [-23, -63], fh: [30, -64], lag: 3.4 } }, { t: 860, e: 'io', p: home(4.2) }
  ], 30, ST));
  /* 移動: 着いた足は後ろへ流れ、上げた足は前へ戻る。step は一巡りで進む点の数 */
  const walk = SL.gait(14, 104, (u, t, g) => ({ y: -6 + C(t - 0.5) * 2.4, u2: S(t - 0.4) * 2, tilt: 0.11 + C(t - 1) * 0.03, lean: 0.07, wing: C(t) * 0.46, wt: S(t - 0.35) * 0.3, ws: C(t) * 0.1, wf: Math.max(0, -S(t)) * 0.75, lag: t, amp: 1.3, d1: -3 + S(t - 0.6), d2: -6 + S(t - 1) * 1.6, nh: [-25, -61 + C(t - 0.9) * 1.6], fh: [28, -63 + C(t - 1.1) * 1.6], gaze: 1 }));
  SL.chars = SL.chars || {}; SL.chars.yuranagi = { w: 183, h: 155, ox: OX, oy: OY, z: ZM, draw, base, step: 58, anims: { idle, walk, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);

