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
  SL.chars = SL.chars || {}; SL.chars.douran = { w: 136, h: 115, ox: OX, oy: OY, z: ZM, draw, base, anims: { idle, attack, hurt } };
})(typeof window !== 'undefined' ? window : globalThis);
