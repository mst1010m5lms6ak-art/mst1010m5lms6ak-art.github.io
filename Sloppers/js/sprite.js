'use strict';
/* ===== 冒険者の全身ドット絵。骨組みの位置をコマごとに決め、手打ちの顔と部品を重ねて1枚にする =====
   座標はドット。足もとの中心が(0,0)で、上がマイナス。左向き。N 手前側 / F 奥側 */
(() => {
  const S = SLP, PI = Math.PI, W = 124, H = 98, OX = 68, OY = 88;
  const hx = s => s.split(' ').map(c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)));
  /* 色は暗い順。影は青紫、光は黄へ寄せる */
  const C = {
    skin: hx('#54263a #a0503f #dc9264 #f8c08c #ffe2b4'), hair: hx('#1a1220 #33202e #5c3236 #94503c #cf8450'), iron: hx('#171a28 #2b3244 #4a566c #7c8a9c #bccad0'),
    lea: hx('#24121c #4a2426 #74402e #a0623c #cf925a'), indigo: hx('#13152c #222a4c #38487a #5870a8 #8ca4cc'), under: hx('#1b1a28 #30303f #4c4e5e #6e7280 #9a9ea6'),
    glove: hx('#4a2a20 #93602c #d29a42 #f2c868 #fff0b4'), cloth: hx('#4c4a68 #8a8aa8 #c4c6d2 #ecebe4 #ffffff'), red: hx('#4a1024 #8a2030 #c43a34 #e8644a #ff9a6c'), wood: hx('#2c1a20 #5a3626 #8e5a32 #bc8648 #e2b878'),
    hot: hx('#a82818 #e0501c #ff8c28 #ffc84c #fff2b0'), glass: hx('#0a1420 #12303c #1e5458 #58a49a #d8fff0'), eye: hx('#2a1420 #6a2a18 #c4601c #f0a040 #fff0c0'), brass: hx('#4a2c1c #84541c #c08a2c #ecc050 #fff0a8')
  };
  const cl = (v, a, b) => v < a ? a : v > b ? b : v;

  /* ---------- 描き込む面。1ドットごとに [色の列, 段, 部品の番号, 光るか] ---------- */
  class Pix {
    constructor() { this.p = new Array(W * H).fill(null); this.id = 0; }
    /* 新しい部品を始める。前の部品との境目には後で影が落ちる */
    part() { this.id++; return this; }
    set(x, y, r, i, e) { x = Math.round(x) + OX; y = Math.round(y) + OY; if (x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return; this.p[y * W + x] = [r, cl(i | 0, 0, 4), this.id, e]; }
    at(x, y) { return this.p[(Math.round(y) + OY) * W + Math.round(x) + OX]; }
    /* 太さの変わる棒。丸みに光を当てる */
    limb(x1, y1, r1, x2, y2, r2, r, o = 0) {
      const dx = x2 - x1, dy = y2 - y1, q = dx * dx + dy * dy || 1, R = Math.max(r1, r2) + 1;
      for (let y = Math.floor(Math.min(y1, y2) - R); y <= Math.max(y1, y2) + R; y++) for (let x = Math.floor(Math.min(x1, x2) - R); x <= Math.max(x1, x2) + R; x++) {
        const t = cl(((x - x1) * dx + (y - y1) * dy) / q, 0, 1), k = r1 + (r2 - r1) * t, u = x - x1 - dx * t, v = y - y1 - dy * t; if (u * u + v * v > k * k + .3) continue;
        const b = (-u * .62 - v * .78) / (k || 1); this.set(x, y, r, (b > .62 ? 4 : b > .1 ? 3 : b > -.5 ? 2 : 1) + o);
      }
      return this;
    }
    /* 多角形。f(x, y) が段を返す */
    poly(P, r, f) {
      const n = P.length, ys = P.map(p => p[1]), a = Math.floor(Math.min(...ys)), b = Math.ceil(Math.max(...ys));
      for (let y = a; y <= b; y++) { const X = []; for (let i = 0, j = n - 1; i < n; j = i++) { const [x1, y1] = P[i], [x2, y2] = P[j]; if ((y1 > y) !== (y2 > y)) X.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let x = Math.ceil(X[i] - .5); x <= Math.floor(X[i + 1] + .5); x++) { const v = f(x, y, X[i], X[i + 1]); if (v != null) this.set(x, y, r, v); } }
      return this;
    }
    line(x1, y1, x2, y2, r, i, e) { const n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); for (let k = 0; k <= n; k++) this.set(x1 + (x2 - x1) * k / n, y1 + (y2 - y1) * k / n, r, i, e); return this; }
    /* 手打ちの絵。M は文字から [色, 段, 光るか] */
    grid(G, x, y, M) { G.forEach((s, j) => [...s].forEach((c, i) => { const m = M[c]; if (m) this.set(x + i, y + j, m[0], m[1], m[2]); })); return this; }
    /* 部品の境目に影、外周に縁取りを入れて色の列にする */
    bake() {
      const p = this.p, A = new Uint8ClampedArray(W * H * 4), D = [1, -1, W, -W];
      for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
        const k = y * W + x, q = p[k]; let c = null;
        if (q) { let i = q[1]; if (!q[3]) for (const d of D) { const n = p[k + d]; if (n && n[2] > q[2] && !n[3]) { i = Math.max(0, i - (d === 1 || d === W ? 1 : 2)); break; } } c = q[0][i]; }
        /* 縁取りは隣の色の一番暗い段をさらに沈める。光の当たる左上だけ少し明るい */
        else { const v = d => { const n = p[k + d]; return n && !n[3] ? n : null; }, n = v(1) || v(W), m = v(-1) || v(-W), z = m || n; if (z) c = z[0][0].map(q => q * (m ? .5 : .72)); }
        if (c) { const o = k * 4; A[o] = c[0]; A[o + 1] = c[1]; A[o + 2] = c[2]; A[o + 3] = 255; }
      }
      return A;
    }
  }
  /* 肘と膝。付け根と先から曲がる位置を出す */
  const bend = (a, b, l1, l2, s) => { const dx = b[0] - a[0], dy = b[1] - a[1], d = cl(Math.hypot(dx, dy), .5, l1 + l2 - .1), k = (l1 * l1 - l2 * l2 + d * d) / (2 * d), h = Math.sqrt(Math.max(0, l1 * l1 - k * k)) * s, u = dx / d, v = dy / d; return [a[0] + u * k - v * h, a[1] + v * k + u * h]; };

  /* =====================================================================
     テツ。額に上げた溶接面、首の手ぬぐい、焦げた革の前掛け、裾を絞った作業ズボン、町工場の大槌
     ===================================================================== */
  const M = {
    1: [C.hair, 0], 2: [C.hair, 1], 3: [C.hair, 2], 4: [C.hair, 3], 5: [C.hair, 4], a: [C.skin, 1], b: [C.skin, 2], c: [C.skin, 3], d: [C.skin, 4], z: [C.skin, 0],
    e: [C.hair, 0], w: [C.cloth, 4], x: [C.eye, 1], y: [C.eye, 2], m: [C.iron, 0], n: [C.iron, 1], o: [C.iron, 2], p: [C.iron, 3], q: [C.iron, 4], g: [C.glass, 0], h: [C.glass, 1], i: [C.glass, 2], j: [C.glass, 4], s: [C.lea, 1], t: [C.lea, 3], r: [C.brass, 3]
  };
  /* 髪と顔。左上の角が (-10, -17) */
  const HEAD = [
    '........233332......',
    '..2...2344433332....',
    '..242234443333332.2.',
    '...244444444333333332',
    '.2224443444333333332',
    '..24434443433333332.',
    '.2443343334333333332',
    '.233b332b333b3333323',
    '.2.3bb32cb332b2332.2',
    '...bccbcccbccb23322.',
    '...bcccccccccb2a32..',
    '...ccccccccccbaca2..',
    '...bccccccccccbab1..',
    '....bcccccccccbba...',
    '.....bcccccccbba....',
    '.......aabbbba......'
  ];
  /* 目もと。左上の角が (-8, -10) */
  const FACE = {
    n: ['..........', 'ee..eeee..', 'ew..eeww..', 'xw..xyww..', '..........'],
    b: ['..........', '..........', '..........', 'ee..eeee..', '..........'],
    a: ['.......ee.', 'ee..eeee..', 'ew..eeww..', 'xw..xyw...', '..........'],
    x: ['..........', 'e....ee...', '.e.ee.....', 'e....ee...', '..........'],
    t: ['..zzz.....', '..........', 'ee..eeee..', 'xw..xyww..', '..........']
  };
  /* 上げた溶接面。こめかみの蝶番で跳ね上がり、あごの側が前へ突き出す。u 0で上げきり、1で下ろす途中 */
  const visor = (P, x, y, u) => {
    const a = -u * .9, c = Math.cos(a), q = Math.sin(a), hx0 = x + 5, hy0 = y - 12, T = L => L.map(([m, n]) => [hx0 + m * c - n * q, hy0 + m * q + n * c]);
    P.part().poly(T([[-14, -4.5], [-3, -13], [2.6, -9], [2, 1], [-2, 0], [-5, -4.4]]), C.iron, (m, n, l, r) => (m - l) / (r - l + 1) > .72 ? 1 : 2);
    const F = T([[-19, -5.5], [-16.5, -8.5], [-7, -15.5], [-3, -15], [-1.4, -12], [-13.4, -2.6], [-16.4, -2.4]]); P.part().poly(F, C.iron, (m, n) => { const d = (m - F[0][0]) * .6 + (n - F[0][1]) * .8; return d < 1 ? 4 : d < 5 ? 3 : 2; });
    const G = T([[-15.6, -6], [-7.6, -12.2], [-5.2, -9.8], [-13, -4]]); const gx = G[1][0] - G[0][0], gy = G[1][1] - G[0][1], gl = gx * gx + gy * gy; P.poly(G, C.glass, (m, n) => { const t = ((m - G[0][0]) * gx + (n - G[0][1]) * gy) / gl; return t < .22 ? 4 : t < .5 ? 3 : 2; }); P.line(...G[0], ...G[1], C.iron, 0).line(...G[1], ...G[2], C.iron, 0).line(...G[2], ...G[3], C.iron, 0).line(...G[3], ...G[0], C.iron, 0);
    P.limb(hx0, hy0, 1.5, hx0, hy0, 1.5, C.brass);
  };
  /* 下ろした面。左上の角が (-11, -16) */
  const DN = [
    '....noopppoonm......',
    '..nopqqpppppoonm....',
    '.nopqqpppppppoonnm..',
    '.opqpppppppppoonnnrs',
    '.oqmmmmmmmmmmmoonnst',
    'nopmhhiiihhhhmoonnst',
    'nopmhjjiihhggmoonnss',
    'nopmmmmmmmmmmmoonns.',
    'noppoopppoooooonnnm.',
    '.noonnoopoonnoonnm..',
    '.nnooopppooooonnm...',
    '..nnoooooooonnnm....',
    '...mnnnnnnnnnmm.....',
    '.....mmmmmmm........'
  ];
  /* 大槌。g 握る所, a 頭の向き(0で右、-PI/2で上), s 握る所から頭までの長さ, L 全長, hot 割れ目の明るさ */
  const hammer = (P, g, a, s, hot = 1) => {
    const c = Math.cos(a), q = Math.sin(a), L = 42, HT = 13, HW = 11, at = (u, v) => [g[0] + c * u - q * v, g[1] + q * u + c * v], b0 = at(s - L, 0), b1 = at(s - HT + 1, 0);
    P.part().limb(b0[0], b0[1], 1.25, b1[0], b1[1], 1.25, C.wood); for (let u = s - L; u < s - L + 5; u += 1) { const z = at(u, 0); for (const w of [-1, 0, 1]) { const t = at(u, w); P.set(t[0], t[1], C.red, Math.floor(u + 100) % 3 ? 2 + (w < 0 ? 1 : 0) : 1); } if (u < s - L + 1.5) P.limb(z[0], z[1], 1.8, z[0], z[1], 1.8, C.brass); }
    P.part(); const m = at(s - HT / 2, 0), R = 15, lx = -.62, ly = -.78;
    for (let y = Math.floor(m[1] - R); y <= m[1] + R; y++) for (let x = Math.floor(m[0] - R); x <= m[0] + R; x++) {
      const dx = x - m[0], dy = y - m[1], u = dx * c + dy * q, v = -dx * q + dy * c, au = Math.abs(u), av = Math.abs(v); if (au > HT / 2 || av > HW || au + av > HT / 2 + HW - 2.6) continue;
      const eu = HT / 2 - au, ev = HW - av; let i = 2, r = C.iron;
      if (eu < 1.7 || ev < 1.7 || HT / 2 + HW - 2.6 - au - av < 1.5) { const nu = eu <= ev ? Math.sign(u) : 0, nv = ev < eu ? Math.sign(v) : 0, b = (nu * c - nv * q) * lx + (nu * q + nv * c) * ly; i = b > .35 ? 4 : b > -.25 ? 3 : 1; }
      else if (av > HW - 4.6 && av < HW - 3.2) i = 1; else if (av >= HW - 3.2) i = 3; else i = (dx * lx + dy * ly) > 2 ? 2 : 1;
      P.set(x, y, r, i);
    }
    /* 炉の割れ目 */
    const Z = [[3.6, -6.2], [-1, -3.2], [2, -.6], [-2.4, 2.4], [1.4, 4.2], [-2.6, 6.6]]; for (let i = 0; i < 5; i++) { const A = at(s - HT / 2 + Z[i][0], Z[i][1]), B = at(s - HT / 2 + Z[i + 1][0], Z[i + 1][1]); P.line(A[0], A[1], B[0], B[1], C.hot, hot > 1.4 ? 4 : hot > .8 ? (i % 2 ? 3 : 2) : hot > .3 ? 1 : 0, 1); if (hot > 1.4) P.line(A[0] + 1, A[1], B[0] + 1, B[1], C.hot, 3, 1); }
  };
  /* 手袋。w 手首の手前, h 握る所, d 柄の向き。指は柄を横切る向きに並べる */
  const fist = (P, w, h, d, o = 0) => {
    const l = Math.hypot(h[0] - w[0], h[1] - w[1]) || 1, u = [(h[0] - w[0]) / l, (h[1] - w[1]) / l]; if (d == null) d = Math.atan2(u[1], u[0]) + PI / 2; let c = Math.cos(d), q = Math.sin(d), n = [-q, c]; if (n[0] * u[0] + n[1] * u[1] < 0) n = [q, -c];
    P.part().limb(w[0], w[1], 2.5, h[0], h[1], 2.1, C.glove, o); P.line(w[0] - u[1] * 2.4, w[1] + u[0] * 2.4, w[0] + u[1] * 2.4, w[1] - u[0] * 2.4, C.glove, 1 + o); P.part().limb(h[0] - c * .7, h[1] - q * .7, 2.4, h[0] + c * .7, h[1] + q * .7, 2.4, C.glove, o);
    for (const i of [-1, 1]) for (const j of [1, 2]) P.set(h[0] + c * i * 1.1 + n[0] * j, h[1] + q * i * 1.1 + n[1] * j, C.glove, 1 + o);
  };
  /* 大槌が通った跡。先ほど濃く、後ろは網点で消える */
  const smear = (P, g, a0, a1, s, r) => {
    P.part(); const n = Math.abs(a1 - a0), d = Math.sign(a1 - a0), R1 = s + 1;
    for (let y = -R1; y <= R1; y++) for (let x = -R1; x <= R1; x++) { const q = Math.hypot(x, y); if (q > R1 || q < s - 17) continue; let t = (Math.atan2(y, x) - a0) * d; while (t < 0) t += PI * 2; if (t > n) continue; const k = t / n, e = (q - s + 17) / 18, w = Math.sin(e * PI) * .9 + .1; if (w < 1 - k * 1.05) continue; const m = ((x + y) & 1); if (k < .38 && m) continue; P.set(g[0] + x, g[1] + y, r, k > .86 && e > .35 ? 4 : k > .6 ? 3 : k > .32 ? 2 : 1, 1); }
  };
  /* 火の粉と土煙。L は [x, y, 大きさ, 色, 段] */
  const bits = (P, L) => { P.part(); for (const [x, y, r, c, i] of L) if (r < 1) P.set(x, y, C[c], i, 1); else P.limb(x, y, r, x, y, r, C[c], i); };
  /* k: hip 腰, ch 首の付け根, hd 頭のずれ, f 顔, mk 面(0上 1途中 2下), fN/fF 足, g/a/s 大槌, t 奥の手の位置(握る所からの距離), z 大槌の重なり(0一番奥 1胴の前 2頭の前), tw 手ぬぐいのなびき, hot */
  const tetsu = k => {
    const P = new Pix(), [hx0, hy] = k.hip, [cx, cy] = k.ch, h = k.hd || [0, 0], c = Math.cos(k.a), q = Math.sin(k.a), nh = k.hN || k.g, fh = k.hF || [k.g[0] + c * k.t, k.g[1] + q * k.t], tw = k.tw || 0;
    const sN = [cx + 5.5, cy + 5], sF = [cx - 5, cy + 5], eN = bend(sN, nh, 8.5, 8.5, k.bN || 1), eF = bend(sF, fh, 8.5, 8.5, k.bF || 1), mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    if (k.sm) smear(P, k.sc || k.g, k.sm[0], k.sm[1], k.s, C[k.sr || 'cloth']); if (!k.z) hammer(P, k.g, k.a, k.s, k.hot);
    /* 奥の腕 */
    P.part().limb(sF[0], sF[1], 2.6, eF[0], eF[1], 2.2, C.skin, -1).limb(eF[0], eF[1], 2.1, fh[0], fh[1], 1.9, C.skin, -1); if (k.hF) fist(P, mix(eF, fh, .5), fh, null, -1);
    /* 脚。膝の下で膨らみ、足首で絞る */
    const leg = (f, ox, o, q) => { const a = [hx0 + ox, hy]; if (q) return stride(a, q, o); const n = bend(a, [f[0] + .5, f[1] - 4], 8.5, 8.5, k.kn || 1); n[1] = Math.min(n[1], -4.2); P.part().limb(a[0], a[1], 4, n[0], n[1], 4.2, C.indigo, o).limb(n[0], n[1], 4.2, f[0] + 1, f[1] - 5, 3, C.indigo, o); P.line(n[0] + 1, n[1] + 3, n[0] - 2, n[1] + 4, C.indigo, 1).line(n[0] + 2, n[1], n[0], n[1] + 1, C.indigo, 1); P.part().limb(f[0] + 1, f[1] - 3, 2.2, f[0] - 2, f[1] - 1.4, 1.6, C.under, o).line(f[0] - 4, f[1], f[0] + 3, f[1], C.under, 0).line(f[0] - 1, f[1] - 4, f[0] + 3, f[1] - 4, C.red, 2 + o); };
    /* 走る脚。q は [足首x, 足首y, つま先の下がり]。靴も足首を軸に回る */
    const stride = (a, [x, y, t], o) => {
      const n = bend(a, [x, y], 8.5, 8.5, k.kn || 1), c = Math.cos(t), z = Math.sin(t), at = (u, v) => [x - u * c + v * z, y + u * z + v * c]; P.part().limb(a[0], a[1], 4.1, n[0], n[1], 3.8, C.indigo, o).limb(n[0], n[1], 3.7, x + (n[0] - x) * .15, y + (n[1] - y) * .15, 2.6, C.indigo, o); P.line(n[0] + 2, n[1] + 1, n[0], n[1] + 2, C.indigo, 1);
      const h = at(-1.4, 1.2), m = at(3, 2.3), b0 = at(-3, 3.6), b1 = at(4.4, 3.6), r0 = at(-2.2, -.6), r1 = at(2, -.6); P.part().limb(h[0], h[1], 2.3, m[0], m[1], 1.7, C.under, o).line(b0[0], b0[1], b1[0], b1[1], C.under, 0).line(r0[0], r0[1], r1[0], r1[1], C.red, 2 + o);
    }, ox = k.lN ? 1 : 3;
    leg(k.fF, -ox, -1, k.lF); leg(k.fN, ox, 0, k.lN);
    /* 胴 */
    P.part().limb(hx0, hy - 1, 5.6, cx, cy + 5, 6.4, C.under);
    /* 前掛け。左寄りが正面 */
    const ax = hx0 - 1.5, sw = k.ap || 0, bt = k.lN ? hy + 8 : Math.max(k.fN[1], k.fF[1]) - 10; P.part().poly([[cx - 5.5, cy + 5], [cx + 3, cy + 5], [hx0 + 4.6, hy - 2], [hx0 + 5 + sw, bt - 1], [ax - 2 + sw, bt + 1], [hx0 - 7.5 + sw, bt - 1], [hx0 - 6.4, hy - 2]], C.lea, (x, y, l, r) => { const t = (x - l) / (r - l || 1); return y > bt - 1.5 ? ((x + 40) % 3 ? 1 : 0) : y > bt - 4 && (x * 3 + y * 5 + 200) % 7 === 0 ? 1 : (() => { const w = t + (y - cy) * .008; return w < .2 ? 4 : w < .5 ? 3 : w < .58 && y > hy + 1 ? 1 : w < .8 ? 2 : 1; })(); });
    P.line(hx0 - 6, hy - 3, hx0 + 5, hy - 3, C.lea, 0).line(hx0 - 6, hy - 2, hx0 + 5, hy - 2, C.wood, 1); P.set(hx0 - 2, hy - 3, C.brass, 4); P.set(hx0 - 1, hy - 3, C.brass, 3); P.set(hx0 - 2, hy - 2, C.brass, 3); P.set(hx0 - 1, hy - 2, C.brass, 2); P.line(cx - 5, cy + 5, cx + 3, cy + 5, C.lea, 4);
    P.line(ax - 2 + sw * .5, hy + 2, ax + 3 + sw * .5, hy + 2, C.lea, 1).line(ax - 2 + sw * .5, hy + 3, ax - 2 + sw * .5, hy + 5, C.lea, 2);
    /* 首と手ぬぐいの端 */
    P.part().limb(cx - 1, cy, 2.6, cx - 1, cy + 3, 2.6, C.skin, -1);
    if (k.z === 1) hammer(P, k.g, k.a, k.s, k.hot);
    P.part(); let tx = cx + 5, ty = cy + 1; const ta = Math.atan2(9, 4 + Math.abs(tw) * 1.6) - (tw > 9 ? (tw - 9) * .05 : 0); for (let n = 0; n < 5; n++) { const a = ta + Math.sin(n * 1.7 + tw * .9) * (.12 + tw * .03), l = 2.6 + tw * .06, nx = tx + Math.cos(a) * l * (tw < 0 ? -.4 : 1), ny = ty + Math.sin(a) * l; P.limb(tx, ty, 1.9 - n * .1, nx, ny, 1.8 - n * .1, n === 3 ? C.red : C.cloth, n === 3 ? 0 : n & 1 ? -1 : 0); tx = nx; ty = ny; }
    P.part().limb(cx - 5, cy + 2.4, 1.9, cx + 4, cy + 2, 2.1, C.cloth); P.line(cx - 4, cy + 3, cx - 3, cy + 1, C.cloth, 1).line(cx + 1, cy + 4, cx + 2, cy + 2, C.cloth, 1);
    /* 頭 */
    const x = Math.round(cx + h[0]), y = Math.round(cy + h[1]) + 1; P.part().grid(HEAD, x - 10, y - 16, M); if (k.mk !== 2) P.grid(FACE[k.f || 'n'], x - 7, y - 9, M); P.set(x - 5, y - 4, C.skin, 2); P.line(x + 1, y - 3, x + 3, y - 4, C.cloth, 3); P.set(x + 2, y - 4, C.cloth, 2);
    P.part(); if (k.mk === 2) P.grid(DN, x - 11, y - 15, M); else visor(P, x, y, k.mk || 0);
    if (k.z === 2) hammer(P, k.g, k.a, k.s, k.hot);
    /* 奥の手は柄の上 */
    if (k.z && !k.hF) fist(P, mix(eF, fh, .72), fh, k.a, -1);
    /* 手前の腕と手袋 */
    P.part().limb(sN[0], sN[1], 3.2, eN[0], eN[1], 2.6, C.skin).limb(sN[0], sN[1], 3.6, sN[0] + (eN[0] - sN[0]) * .3, sN[1] + (eN[1] - sN[1]) * .3, 3.4, C.under).part().limb(eN[0], eN[1], 2.5, nh[0], nh[1], 2.1, C.skin); fist(P, mix(eN, nh, .66), nh, k.hN ? null : k.a);
    if (k.b) bits(P, k.b); return P.bake();
  };
  const A = Math.PI / 180;
  /* ---------- 動き。f はコマの並び、d は1コマの秒数、hit は当たる瞬間のコマ ---------- */
  const I = { hip: [1, -19], ch: [-1, -33], fN: [9, 0], fF: [-8, 0], g: [-10, -23], a: -36 * A, s: 42, t: 0, z: 1, hot: 1, bN: -1, hF: [-7, -17], bF: 1 };
  const D2 = { hF: null, bN: -1, bF: -1, z: 2, t: 8 }; /* 両手で握る */
  /* 走り。片脚ずつ 着地 → 踏みしめ → 蹴り出し → 巻き上げ → 引きつけ → 振り出し。もう片方は3つ遅れる */
  const LEG = [[-10, -5, -.35], [1, -4, 0], [10, -7, .75], [12, -13, 1.35], [3, -12, .8], [-10, -10, .05]], ARM = [[-3, -17], [-10, -16], [-19, -21], [-21, -29], [-17, -21], [-9, -16]];
  const run = i => { const b = [0, 1, -2][i % 3], l = j => { const q = LEG[j % 6]; return [q[0] + 1, q[1] + (b < 0 ? -1 : 0), q[2]]; }, w = [1, 2, 0][i % 3]; return { hip: [1, -18 + b], ch: [-5, -31 + b], hd: [-1, 0], f: 'a', fN: [0, 0], fF: [0, 0], lN: l(i), lF: l(i + 3), g: [-11, -20 + b], a: (-38 + w * 2) * A, s: 39, t: 0, z: 1, hot: 1, bN: -1, hF: [ARM[(i + 0) % 6][0], ARM[i % 6][1] + b], bF: -1, tw: 8 + w * 2, ap: 1 + w }; };
  const POSE = {
    idle: [I, { ...I, tw: 1 }, { ...I, ch: [-1, -32], hd: [0, -1], g: [-10, -22], tw: 2 }, { ...I, ch: [-1, -32], g: [-10, -22], tw: 3 }, { ...I, ch: [-1, -32], g: [-10, -22], tw: 2, hot: 1.2 }, { ...I, f: 'b', tw: 1 }],
    run: [0, 1, 2, 3, 4, 5].map(run),
    atk: [
      { ...I, ...D2, hip: [3, -17], ch: [3, -30], f: 'a', g: [-3, -23], a: -36 * A, s: 37, t: 7, z: 1 },
      { ...I, ...D2, hip: [5, -16], ch: [6, -30], f: 'a', fF: [-9, 0], g: [5, -29], a: -36 * A, s: 34, t: 6, z: 1, tw: 2 },
      { ...I, ...D2, hip: [-1, -19], ch: [-4, -33], f: 'a', fF: [-15, -2], g: [-11, -39], a: -112 * A, s: 34, t: 6, tw: 7, sm: [-50 * A, -112 * A] },
      { ...I, ...D2, hip: [-4, -15], ch: [-10, -27], hd: [-1, 1], f: 'a', fN: [10, 0], fF: [-16, 0], g: [-21, -21], a: -202 * A, s: 31, t: 8, tw: 11, sm: [-105 * A, -198 * A], sc: [-15, -30] },
      { ...I, ...D2, hip: [-4, -14], ch: [-10, -26], hd: [-1, 1], f: 'a', fN: [10, 0], fF: [-16, 0], g: [-21, -19], a: -205 * A, s: 31, t: 8, tw: 5 },
      { ...I, ...D2, hip: [-2, -16], ch: [-6, -29], fF: [-14, 0], g: [-16, -21], a: -196 * A, s: 32, t: 8, tw: 2 },
      { ...I, ...D2, hip: [2, -18], ch: [1, -32], g: [-8, -25], a: -46 * A, s: 36, t: 6, z: 1, tw: -1 }
    ],
    /* かち割り、鉄を起こす：下から大きく回して叩き割る */
    sk: [
      { ...I, ...D2, hip: [4, -14], ch: [4, -27], f: 'a', fN: [12, 0], g: [13, -16], a: 10 * A, s: 31, t: -6, z: 0, hot: 1.2 },
      { ...I, ...D2, hip: [5, -13], ch: [5, -26], hd: [0, 1], f: 'a', fN: [13, 0], g: [15, -15], a: 14 * A, s: 31, t: -6, z: 0, hot: 1.6, b: [[36, -22, .5, 'hot', 3], [44, -18, .5, 'hot', 2], [30, -26, .5, 'hot', 4]] },
      { ...I, ...D2, hip: [2, -19], ch: [2, -33], f: 'a', g: [12, -37], a: -60 * A, s: 34, t: -6, z: 0, hot: 2, tw: 4, sm: [30 * A, -72 * A], sr: 'hot', sc: [4, -34] },
      { ...I, ...D2, hip: [-3, -20], ch: [-7, -34], f: 'a', fF: [-15, -4], g: [-14, -39], a: -128 * A, s: 34, t: 6, hot: 2, tw: 9, sm: [10 * A, -128 * A], sr: 'hot', sc: [-8, -36] },
      { ...I, ...D2, hip: [-6, -13], ch: [-12, -25], hd: [-1, 1], f: 'a', fN: [10, 0], fF: [-17, 0], g: [-23, -18], a: -206 * A, s: 31, t: 8, hot: 2, tw: 13, sm: [-80 * A, -202 * A], sr: 'hot', sc: [-17, -29], b: [[-62, -12, 1.4, 'hot', 1], [-58, -20, .5, 'hot', 4], [-40, -18, .5, 'hot', 4], [-64, -24, .5, 'hot', 3], [-38, -1, 1.6, 'cloth', -1], [-34, -2, 2, 'cloth', 0], [-66, -1, 1.6, 'cloth', -1]] },
      { ...I, ...D2, hip: [-6, -12], ch: [-12, -24], hd: [-1, 1], f: 'a', fN: [10, 0], fF: [-17, 0], g: [-23, -17], a: -207 * A, s: 31, t: 8, hot: 1.6, tw: 6, b: [[-64, -20, .5, 'hot', 3], [-56, -28, .5, 'hot', 3], [-38, -24, .5, 'hot', 2]] },
      { ...I, ...D2, hip: [-2, -16], ch: [-6, -29], fF: [-14, 0], g: [-16, -21], a: -196 * A, s: 32, t: 8, tw: 2, hot: 1.2 },
      { ...I, ...D2, hip: [2, -18], ch: [1, -32], g: [-8, -25], a: -46 * A, s: 36, t: 6, z: 1, tw: -1 }
    ],
    /* 炉をあける：面を下ろし、大槌の割れ目を開いて振り下ろす */
    ult: [
      { ...I, hF: [-13, -41], bF: -1, f: 'a' }, { ...I, hF: [-14, -39], bF: -1, mk: 1, f: 'a' }, { ...I, hF: [-13, -33], bF: -1, mk: 2, hot: 1.2 }, { ...I, mk: 2, hip: [1, -18], ch: [-1, -32], hot: 1.6 },
      { ...I, ...D2, mk: 2, hip: [2, -17], ch: [0, -31], g: [-11, -25], a: -95 * A, s: 38, t: 8, hot: 1.6 },
      { ...I, ...D2, mk: 2, hip: [2, -16], ch: [0, -30], g: [-11, -25], a: -93 * A, s: 38, t: 8, hot: 2, tw: 3, b: [[-14, -70, .5, 'hot', 4], [0, -74, .5, 'hot', 3], [-18, -56, 1.2, 'hot', 1], [4, -52, .5, 'hot', 3]] },
      { ...I, ...D2, mk: 2, hip: [4, -14], ch: [5, -28], fN: [12, 0], g: [16, -29], a: -22 * A, s: 31, t: -6, z: 0, hot: 2, tw: 5, b: [[46, -56, 1.4, 'hot', 1], [40, -62, .5, 'hot', 4], [50, -36, .5, 'hot', 3]] },
      { ...I, ...D2, mk: 2, hip: [-3, -20], ch: [-7, -34], fF: [-15, -4], g: [-14, -39], a: -128 * A, s: 34, t: 6, hot: 2, tw: 11, sm: [20 * A, -128 * A], sr: 'hot', sc: [-8, -36] },
      { ...I, ...D2, mk: 2, hip: [-6, -13], ch: [-12, -25], hd: [-1, 1], fN: [10, 0], fF: [-17, 0], g: [-23, -18], a: -206 * A, s: 31, t: 8, hot: 2, tw: 15, sm: [-60 * A, -202 * A], sr: 'hot', sc: [-17, -29], b: [[-62, -14, 2.2, 'hot', 1], [-56, -26, 1.4, 'hot', 1], [-44, -22, .5, 'hot', 4], [-64, -32, .5, 'hot', 4], [-50, -34, .5, 'hot', 3], [-38, -1, 2, 'cloth', -1], [-33, -3, 2.6, 'cloth', 0], [-29, -1, 1.4, 'cloth', -1], [-66, -1, 1.8, 'cloth', -1]] },
      { ...I, ...D2, mk: 2, hip: [-6, -12], ch: [-12, -24], hd: [-1, 1], fN: [10, 0], fF: [-17, 0], g: [-23, -17], a: -207 * A, s: 31, t: 8, hot: 2, tw: 8, b: [[-60, -30, 1.4, 'hot', 1], [-50, -38, .5, 'hot', 3], [-64, -22, .5, 'hot', 3], [-40, -30, .5, 'hot', 2]] },
      { ...I, ...D2, mk: 2, hip: [-2, -16], ch: [-6, -29], fF: [-14, 0], g: [-16, -21], a: -196 * A, s: 32, t: 8, tw: 2, hot: 1.6 },
      { ...I, ...D2, mk: 1, hip: [2, -18], ch: [1, -32], g: [-8, -25], a: -46 * A, s: 36, t: 6, z: 1, tw: -1, hot: 1.2 }
    ],
    hurt: [{ ...I, hip: [4, -17], ch: [8, -30], hd: [2, 1], f: 'x', fF: [-7, -1], g: [3, -20], a: -30 * A, tw: -5, hF: [-6, -33], bF: -1, hot: .6 }, { ...I, hip: [3, -17], ch: [4, -30], hd: [1, 1], f: 'x', g: [-1, -20], a: -33 * A, tw: -2, hF: [-7, -24], bF: -1, hot: .8 }],
    /* 片膝をつき、大槌を杖にする */
    weak: [0, 1, 1, 0].map((b, i) => ({ ...I, hip: [4, -11], ch: [-3, -24 + b], hd: [-2, 2], f: 't', fN: [13, 0], fF: [-5, 0], g: [-13, -22 + b], a: 90 * A, s: 21 - b, t: -6, z: 1, bN: -1, hF: null, bF: -1, hot: i > 1 ? .2 : .6, tw: 1 })),
    down: [{ ...I, hip: [5, -15], ch: [7, -28], hd: [2, 1], f: 'x', g: [2, -19], a: -28 * A, tw: -5, hot: .4, hF: [-6, -28], bF: -1 }, { ...I, hip: [5, -11], ch: [-2, -23], hd: [-2, 2], f: 'x', fN: [13, 0], fF: [-5, 0], g: [-13, -21], a: 90 * A, s: 20, t: -6, z: 1, hF: null, bF: -1, hot: .2 }, { ...I, hip: [6, -9], ch: [-3, -19], hd: [-3, 4], mk: 2, fN: [14, 0], fF: [-5, 0], g: [-13, -18], a: 90 * A, s: 17, t: -5, z: 1, hF: null, bF: -1, hot: .1, tw: 1 }],
    /* 大槌を後ろに立てて手を掛け、奥のこぶしを前へ突き上げる */
    win: [[-17, -31, [-13, -23], 'a', 0], [-18, -32, [-17, -32], 'a', 2], [-19, -34, [-17, -41], 'a', 5], [-19, -33, [-17, -39], 'b', 2]].map(([h, c, q, f, tw]) => ({ ...I, hip: [1, h], ch: [0, c], hd: [0, tw > 4 ? -1 : 0], fN: [8, 0], g: [17, -31], a: 90 * A, s: 30, z: 0, hF: q, bN: 1, bF: -1, f, tw }))
  };
  /* 再生の順。[コマ, 秒]。hit は当たる番目 */
  const SEQ = {
    idle: { q: [[0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [1, .14], [0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [5, .12]], loop: 1 }, run: { q: [0, 1, 2, 3, 4, 5].map(i => [i, .075]), loop: 1 }, weak: { q: [[0, .42], [1, .3], [2, .42], [3, .3]], loop: 1 },
    atk: { q: [[0, .06], [1, .09], [2, .05], [3, .1], [4, .14], [5, .09], [6, .08]], hit: 3 }, sk: { q: [[0, .08], [1, .14], [2, .05], [3, .05], [4, .12], [5, .2], [6, .09], [7, .08]], hit: 4 }, ult: { q: [[4, .1], [5, .2], [6, .08], [7, .05], [8, .14], [9, .3], [10, .1], [11, .1]], hit: 4 },
    hurt: { q: [[0, .13], [1, .14]] }, down: { q: [[0, .16], [1, .22], [2, 9]] }, win: { q: [[0, .1], [1, .06], [2, .7], [3, .5]], loop: 1, from: .16 }, cut: { q: [[0, .14], [1, .06], [2, .16], [3, .6]] }
  };
  const DASH = .16; for (const k in SEQ) { const s = SEQ[k]; s.T = s.q.reduce((a, b) => a + b[1], 0); if (s.hit) s.at = s.q.slice(0, s.hit).reduce((a, b) => a + b[1], 0); }
  const WHO = { h01: [tetsu, POSE] }, pool = new Map();
  const frame = (id, k, i) => { if (k === 'cut') k = 'ult'; const n = id + k + i; let c = pool.get(n); if (c) return c; const [f, P] = WHO[id], g = P[k][i]; c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(f(g), W, H), 0, 0); pool.set(n, c); return c; };
  /* 経過秒から、その時のコマを返す */
  const at = (id, k, t) => { const s = SEQ[k]; if (s.loop && t >= s.T) { const a = s.from || 0; t = a + (t - a) % (s.T - a); } let i = 0; while (i < s.q.length - 1 && t >= s.q[i][1]) t -= s.q[i++][1]; return frame(id, k, s.q[i][0]); };
  /* 戦闘前に少しずつ作っておく相手の一覧 */
  const all = id => pool.has(id + 'win0') ? [] : Object.entries(WHO[id][1]).flatMap(([k, L]) => L.map((_, i) => [id, k, i]));
  S.SPR = { W, H, OX, OY, SEQ, DASH, has: id => !!WHO[id], at, frame, all, tetsu, POSE };
})();
