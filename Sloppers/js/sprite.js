'use strict';
/* ===== 冒険者の全身ドット絵。共通の骨組みに、武器の型(動き)と1人ずつの見た目(spr-*.js)を合わせて1枚にする =====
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
    constructor() { this.p = new Array(W * H).fill(null); this.id = 0; this.m = null; this.q = 1; }
    /* 服を体の細さに合わせて横だけ縮める。m(y) が中心、q が倍率。sq() で戻す */
    sq(m, q) { this.m = m || null; this.q = q || 1; return this; }
    to(x, y) { return this.m ? this.m(y) + (x - this.m(y)) * this.q : x; }
    un(x, y) { return this.m ? this.m(y) + (x - this.m(y)) / this.q : x; }
    /* 新しい部品を始める。前の部品との境目には後で影が落ちる */
    part() { this.id++; return this; }
    set(x, y, r, i, e) { return this.dot(this.m ? this.to(x, y) : x, y, r, i, e); }
    dot(x, y, r, i, e) { x = Math.round(x) + OX; y = Math.round(y) + OY; if (y > OY + 1 || x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return this; this.p[y * W + x] = [r, cl(i | 0, 0, 4), this.id, e]; return this; }
    at(x, y) { return this.p[(Math.round(y) + OY) * W + Math.round(this.to(x, y)) + OX]; }
    /* 太さの変わる棒。丸みに光を当てる */
    limb(x1, y1, r1, x2, y2, r2, r, o = 0) {
      const dx = x2 - x1, dy = y2 - y1, q = dx * dx + dy * dy || 1, R = Math.max(r1, r2) + 1;
      for (let y = Math.floor(Math.min(y1, y2) - R); y <= Math.max(y1, y2) + R; y++) for (let z = Math.floor(this.to(Math.min(x1, x2) - R, y)), e = this.to(Math.max(x1, x2) + R, y); z <= e; z++) {
        const x = this.un(z, y);
        const t = cl(((x - x1) * dx + (y - y1) * dy) / q, 0, 1), k = r1 + (r2 - r1) * t, u = x - x1 - dx * t, v = y - y1 - dy * t; if (u * u + v * v > k * k + .3) continue;
        const b = (-u * .62 - v * .78) / (k || 1); this.dot(z, y, r, (b > .62 ? 4 : b > .1 ? 3 : b > -.5 ? 2 : 1) + o);
      }
      return this;
    }
    /* 多角形。f(x, y) が段を返す */
    poly(P, r, f) {
      const n = P.length, ys = P.map(p => p[1]), a = Math.floor(Math.min(...ys)), b = Math.ceil(Math.max(...ys));
      for (let y = a; y <= b; y++) { const X = []; for (let i = 0, j = n - 1; i < n; j = i++) { const [x1, y1] = P[i], [x2, y2] = P[j]; if ((y1 > y) !== (y2 > y)) X.push(x1 + (y - y1) * (x2 - x1) / (y2 - y1)); } X.sort((p, q) => p - q); for (let i = 0; i + 1 < X.length; i += 2) for (let z = Math.ceil(this.to(X[i], y) - .5), e = Math.floor(this.to(X[i + 1], y) + .5); z <= e; z++) { const v = f(this.un(z, y), y, X[i], X[i + 1]); if (v != null) this.dot(z, y, r, v); } }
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

  /* 手。w 手首の手前, h 手のひら。袖口の線を1本入れる */
  const fist = (P, w, h, r = C.glove, o = 0, z = 1.9) => { const l = Math.hypot(h[0] - w[0], h[1] - w[1]) || 1, u = [(h[0] - w[0]) / l, (h[1] - w[1]) / l]; P.part().limb(h[0] - u[0] * .8, h[1] - u[1] * .8, z, h[0] + u[0] * .5, h[1] + u[1] * .5, z - .2, r, o); };
  /* 手や足が通った跡。先ほど濃く、後ろは網点で消える */
  const smear = (P, g, a0, a1, s, r, wd = 8) => {
    P.part(); const n = Math.abs(a1 - a0), d = Math.sign(a1 - a0), R1 = s + 1;
    for (let y = -R1; y <= R1; y++) for (let x = -R1; x <= R1; x++) { const q = Math.hypot(x, y); if (q > R1 || q < s - wd) continue; const t = ((Math.atan2(y, x) - a0) * d % (PI * 2) + PI * 2) % (PI * 2); if (t > n) continue; const k = t / n, e = (q - s + wd) / (wd + 1), w = Math.sin(e * PI) * .9 + .1; if (w < 1 - k * 1.05) continue; if (k < .38 && ((x + y) & 1)) continue; P.set(g[0] + x, g[1] + y, r, k > .86 && e > .35 ? 4 : k > .6 ? 3 : k > .32 ? 2 : 1, 1); }
  };
  /* 光の粒と土煙。L は [x, y, 大きさ, 色, 段]。光は縁取りなしの十字にする */
  const bits = (P, L, D = {}) => { P.part(); for (const [x, y, r, c, i] of L) { const q = c === 'sp' ? RP(D.sp) || C.hot : C[c]; if (r < 1) P.set(x, y, q, i, 1); else if (c === 'sp') { const n = Math.round(r); for (let j = -n; j <= n; j++) { const v = Math.abs(j) === n ? 2 : 3; P.set(x + j, y, q, v, 1).set(x, y + j, q, v, 1); } if (n > 2) for (const [u, v] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) P.set(x + u, y + v, q, 2, 1); P.set(x, y, q, 4, 1); } else P.limb(x, y, r, x, y, r, q, i); } };
  /* 目もと。左上の角が (-8, -10)。n ふだん、b まばたき、a 気合い、x 痛がる、t つらい、d 気絶 */
  const FACE = {
    n: ['..........', 'ee..eeee..', 'ew..eeww..', 'xw..xyww..', '..........'],
    b: ['..........', '..........', '..........', 'ee..eeee..', '..........'],
    a: ['.......ee.', 'ee..eeee..', 'ew..eeww..', 'xw..xyw...', '..........'],
    x: ['..........', 'e....ee...', '.e.ee.....', 'e....ee...', '..........'],
    t: ['..zzz.....', '..........', 'ee..eeee..', 'xw..xyww..', '..........'],
    d: ['..........', '..........', '..........', 'ee..eeee..', '..........']
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t], RP = r => typeof r === 'string' ? C[r] : r;
  /* 突きや射撃の線。h の先から左へ走り、後ろへ細く流れる */
  const streak = (P, h, n, r) => { P.part(); for (const [v, u0, l] of [[-3, -5, n - 7], [0, 0, n], [3, -4, n - 9]]) for (let i = 0; i < l; i++) { if (i > l * .5 && i & 1) continue; const x = h[0] - n + 6 - u0 + i, y = h[1] + v; if (!P.at(x, y)) P.set(x, y, r, i < l * .3 ? 4 : i < l * .6 ? 3 : 2, 1); } };
  /* =====================================================================
     1コマを描く。頭16・胴13・脚19で全高48。脚は伸ばし、足は体の真下に置く。武器は持たない
     k 姿勢: hip 腰, ch 首の付け根, hd 頭のずれ, f 顔, fN/fF 足, lN/lF 走る足, hN/hF 手, bN/bF 肘の向き(-1で右), oF 奥の腕を胴の前に出す, hid 手前の腕を背中へ回す,
       r 肩のひねり, tw 布のなびき, sm 手の跡の角度(先を手に合わせる。sF で奥の手), st 突きの線, b 粒, ic 顔だけ, ly 倒れて寝る
     D 見た目: c 色(leg shin shoe cuff top cap slv arm skin hand), body 体格, head/map/face, back 背中, wear 服, neck 首まわり, hat かぶり物, over 腕の上, front 一番手前
     ===================================================================== */
  const AL = 6.9, LL = 8.1;
  const body = b => { const g = (k, d, m) => m + (b && b[k] != null ? b[k] : d) * .5; return { ch: g('ch', 6, 2), hp: g('hp', 5.2, 1.8), sx: g('sx', 5.2, 2.1), up: g('up', 3, .85), lo: g('lo', 2.3, .85), th: g('th', 3.7, 1), cf: g('cf', 3.4, .75), slv: b && b.slv != null ? b.slv : .3 }; };
  const reach = (s, h) => { const x = h[0] - s[0], y = h[1] - s[1], d = Math.hypot(x, y), m = AL * 2 - .2; return d > m ? [s[0] + x / d * m, s[1] + y / d * m] : h; };
  const lay = P => { const p = new Array(W * H).fill(null); P.p.forEach((q, i) => { if (!q) return; const x = i % W - OX, y = Math.floor(i / W) - OY, u = -y - 26 + OX, v = x - 8 + OY; if (v < OY + 1 && v > 0 && u > 0 && u < W - 1) p[v * W + u] = q; }); P.p = p; return P; };
  /* 膝。伸ばした脚は横へずらさず、深く曲げた時だけ前へ出す */
  const knee = (a, b) => { const n = bend(a, b, LL, LL, 1), t = cl((.985 - Math.hypot(b[0] - a[0], b[1] - a[1]) / (LL * 2)) * 11, 0, 1), m = mix(a, b, .5); return mix(m, n, t); };
  const draw = (D, k) => {
    const P = new Pix(); if (D.mech) { D.mech(P, k.m, k); if (k.b && !k.ic) bits(P, k.b, D); return P.bake(); }
    const B = body(D.body), c = D.c, [hx0, hy] = k.hip, [cx, cy] = k.ch, h = k.hd || [0, 0], tw = k.tw || 0, rt = k.r || 0, sr = RP(k.sr === 'hot' ? C.hot : D.sk || D.sr) || C.cloth;
    const sN = [cx + B.sx - rt, cy + 5.2], sF = [cx - B.sx + .4 + rt, cy + 5.2], nh = reach(sN, k.hN), fh = reach(sF, k.hF), eN = bend(sN, nh, AL, AL, k.bN || -1), eF = bend(sF, fh, AL, AL, k.bF || -1), hand = c.hand || c.skin, bt = k.lN ? hy + 9 : Math.max(k.fN[1], k.fF[1]) - 9;
    const X = { P, k, D, B, hx: hx0, hy, cx, cy, tw, bt, sw: k.ap || 0, nh, fh, sN, sF, eN, eF, C }, q = D.sq || B.ch / ((D.body && D.body.ch) || 6), mid = y => hx0 + (cx - hx0) * cl((y - hy) / (cy - hy || 1), 0, 1), sq = (f, m = mid, s = q) => { if (!f) return; P.sq(m, s); f(X); P.sq(); };
    const arm = (s, e, h, o) => { P.part().limb(s[0], s[1], B.up, e[0], e[1], B.up - .35, c.slv || c.skin, o).limb(s[0], s[1], B.up + .25, s[0] + (e[0] - s[0]) * B.slv, s[1] + (e[1] - s[1]) * B.slv, B.up + .1, c.cap || c.top, o).limb(e[0], e[1], B.lo + .1, h[0], h[1], B.lo - .3, c.arm || c.skin, o); fist(P, e, h, hand, o, D.hz || 1.9); };
    if (!k.ic) {
      if (k.sm) { const g = k.sF ? fh : nh, s = [cx, cy + 4], a = Math.atan2(g[1] - s[1], g[0] - s[0]) + Math.sign(k.sm) * .16; smear(P, s, a - k.sm, a, Math.round(Math.max(18, Math.hypot(g[0] - s[0], g[1] - s[1]) + 1)) + (k.sR || 3), sr, k.sw || 8); }
      D.back && D.back(X); if (!k.oF) arm(sF, eF, fh, -1); if (k.hid) arm(sN, eN, nh, -1);
      const shoe = (at, t, o) => { const e = at(-1.3, 1.2), m = at(2.6, 2.4), b0 = at(-2.8, 3.8), b1 = at(4, 3.8); P.part().limb(e[0], e[1], 2, m[0], m[1], 1.6, c.shoe, o).line(b0[0], b0[1], b1[0], b1[1], c.shoe, 0); if (c.cuff) { const r0 = at(-1.9, -.7), r1 = at(1.8, -.7); P.line(r0[0], r0[1], r1[0], r1[1], c.cuff, 2 + o); } };
      const leg = (ox, f, q, o) => { const a = [hx0 + ox, hy], t = q ? q[2] : f[2] || 0, an = q ? q : [f[0] + .4, f[1] - 4], n = knee(a, an), u = Math.cos(t), z = Math.sin(t); P.part().limb(a[0], a[1], B.th, n[0], n[1], B.cf + .1, c.leg, o).limb(n[0], n[1], B.cf, an[0], an[1] - 1, B.cf - .7, c.shin || c.leg, o); shoe((m, v) => [an[0] - m * u + v * z, an[1] + m * z + v * u], t, o); };
      if (!D.noleg) { const w = k.lN ? 1 : Math.min(2.9, B.hp * .56); leg(-w, k.fF, k.lF, -1); leg(w, k.fN, k.lN, 0); }
    }
    P.part().limb(hx0, hy - .5, B.hp, cx, cy + 5.4, B.ch, c.top); if (!k.ic && k.oF === 2) arm(sF, eF, fh, -1); sq(D.wear); P.part().limb(cx - 1, cy, 2.3, cx - 1, cy + 3, 2.3, c.skin, -1); sq(D.neck); if (!k.ic && k.oF === 1) arm(sF, eF, fh, 0);
    const x = X.x = Math.round(cx + h[0]), y = X.y = Math.round(cy + h[1]) + 1, [ax, ay] = D.at || [-10, -16]; D.hair && D.hair(X); P.part().grid(D.head, x + ax, y + ay, D.map); if (k.mk !== 2) P.grid((D.face || FACE)[k.f || 'n'] || FACE.n, x - 7, y - 9, D.map); D.hat && D.hat(X); if (k.ic) return P.bake();
    if (k.oF === 3) arm(sF, eF, fh, 0); D.front && D.front(X); if (!k.hid) { arm(sN, eN, nh, 0); sq(D.over, () => sN[0], .82); }
    if (k.st) streak(P, k.stF ? fh : nh, 14 + k.st * 6, sr); if (k.b) bits(P, k.b, D); return (k.ly ? lay(P) : P).bake();
  };
  const A = Math.PI / 180, dy = (p, n) => p && [p[0], p[1] + n];
  /* =====================================================================
     動き。MOVE[型](待機, 決め) が {POSE, SEQ} を返す。型は攻め方で、武器は持たず手と体だけで見せる
     ===================================================================== */
  const P0 = { hip: [0, -20], ch: [0, -33], fN: [3.4, 0], fF: [-4, -1], hN: [6.4, -16], hF: [-6.4, -16.6], f: 'n', bN: -1, bF: -1 };
  /* 待機の立ち方 */
  const ST = {
    n: {}, wide: { fN: [4.6, 0], fF: [-5, -1], hN: [9, -17], hF: [-9, -17], bF: 1 }, hip: { hN: [4.4, -20.6], fN: [4.4, 0] }, kim: { hN: [4.6, -20.6], hF: [-4.6, -20.6], bF: 1, oF: 2, fN: [4.4, 0], fF: [-4.8, -1] },
    cross: { hF: [3.4, -23.4], oF: 1, hN: [-4.6, -24.4] }, clasp: { hF: [-2, -20], bF: 1, oF: 1, hN: [0, -19.6] }, low: { hF: [-2, -17], bF: 1, oF: 1, hN: [0, -16.6] }, pray: { hF: [-3.4, -25], bF: 1, oF: 1, hN: [-1.6, -24.6] },
    chin: { hF: [1, -22.6], oF: 1, hN: [-3.4, -29.6], hd: [0, 0] }, back: { hN: [1, -19], hid: 1, hF: [0, -19], bF: 1 }, palm: { hF: [-14, -24], bF: 1, hN: [4.4, -20.6] }, open: { hF: [-12.6, -22], bF: 1, hN: [12.6, -22] },
    guard: { hF: [-9, -26], bF: 1, oF: 1, hN: [-1, -23], fN: [4.6, 0], fF: [-5, -1] }, paws: { hF: [-10, -20.6], bF: 1, oF: 1, hN: [-1, -20], hd: [-1, 1] }, belly: { hN: [-2, -18.6], hF: [-6.6, -17] }, cheek: { hN: [2.6, -30.4], hF: [1.4, -21], oF: 1 },
    brim: { hF: [-9.6, -39.6], bF: 1, oF: 3, hN: [4.4, -20.6] }, salute: { hN: [6.6, -39.4], bN: 1 }, scarf: { hN: [-1, -28.6], hF: [-6.4, -17] }, pocket: { hN: [4, -18.4], hF: [-5, -18.6], bF: 1 }, cheer: { hF: [-11.4, -27], bF: 1, oF: 2, hN: [11.4, -27] }, fist: { hN: [8.6, -30], hF: [-6.4, -17] }
  };
  /* 必殺の決め */
  const UL = {
    up: { hN: [15, -42], bN: 1, hF: [-13, -25], bF: 1, oF: 1, hd: [0, -1] }, fwd: { hF: [-19, -29], bF: 1, oF: 1, hN: [4.4, -20.6], ch: [-1, -33] }, both: { hN: [16, -41], bN: 1, hF: [-16, -41], bF: 1, oF: 3, hd: [0, -1] }, open: { hN: [16, -30], hF: [-16, -30], bF: 1, hd: [0, -1] },
    x: { hF: [5, -28], oF: 1, hN: [-7, -28], fN: [5, 0], fF: [-5.4, -1] }, thrust: { hF: [-18, -30], bF: 1, oF: 1, hN: [-9, -25], ch: [-2, -32], fN: [7, 0], fF: [-6, 0] }, charge: { hF: [-2, -22], bF: 1, oF: 1, hN: [8, -21], hip: [1, -19.4], ch: [2, -32.4], fN: [6, 0], fF: [-6, 0], r: -1.5 },
    roar: { hN: [13, -21], hF: [-13, -21], bF: 1, hd: [1, -1], ch: [0, -33], hip: [0, -19.6], fN: [6, 0], fF: [-6, 0] }, hat: { hF: [-9.6, -39.6], bF: 1, oF: 3, hN: [13, -23] }, pray: { hF: [-4, -27], bF: 1, oF: 1, hN: [-2, -26.6], hd: [0, 1] }, face: { hN: [-4, -31], hF: [-13, -20], bF: 1, hd: [0, 0] }, point: { hF: [-15, -40], bF: 1, oF: 3, hN: [4.4, -20.6], hd: [0, -1] }
  };
  /* 走り。着地 → 踏みしめ → 蹴り出し → 巻き上げ → 引きつけ → 振り出し。腕は脚と逆に振る */
  const LEG = [[-9, -5, -.35], [0, -4, 0], [8, -6.4, .75], [10.6, -12, 1.35], [3, -12, .8], [-8, -9.4, .05]], ARM = [[-9, 4], [-5, 9], [1, 11.4], [7, 8], [3, 10.6], [-5, 8]];
  const run = [0, 1, 2, 3, 4, 5].map(i => { const b = [0, 1, -2][i % 3], l = j => { const q = LEG[j % 6]; return [q[0], q[1] + (b < 0 ? -1 : 0), q[2]]; }, c = [-4, -32 + b], m = (j, s) => { const q = ARM[j % 6]; return [c[0] + s + q[0], c[1] + 5 + q[1]]; }, w = [1, 2, 0][i % 3]; return { ...P0, hip: [0, -19 + b], ch: c, hd: [-1, 0], f: 'a', lN: l(i), lF: l(i + 3), hN: m(i + 3, 5), hF: m(i, -5), tw: 8 + w * 2, ap: 1 + w }; });
  /* 息づかい。胸と手が1ドット沈み、頭が少し遅れる */
  const idles = I => { const d = { ch: dy(I.ch, 1), hN: dy(I.hN, 1), hF: dy(I.hF, 1) }; return [I, { ...I, tw: 1 }, { ...I, ...d, hd: [I.hd ? I.hd[0] : 0, (I.hd ? I.hd[1] : 0) - 1], tw: 2 }, { ...I, ...d, tw: 3 }, { ...I, ...d, tw: 2 }, { ...I, f: 'b', tw: 1 }]; };
  const SQ = {
    idle: { q: [[0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [1, .14], [0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [5, .12]], loop: 1 }, run: { q: [0, 1, 2, 3, 4, 5].map(i => [i, .075]), loop: 1 }, weak: { q: [[0, .42], [1, .3], [2, .42], [3, .3]], loop: 1 },
    hurt: { q: [[0, .13], [1, .14]] }, down: { q: [[0, .16], [1, .2], [2, 9]] }, cut: { q: [[0, .14], [1, .06], [2, .16], [3, .6]] }
  };
  /* 片膝をつき、手前の手を膝に置く */
  const kneel = b => ({ ...P0, hip: [2, -11], ch: [-1, -23 + b], hd: [-1, 1], f: 't', fN: [11, 0], fF: [-6, 0], hN: [-5, -12 + b], hF: [-9, -11 + b], bF: 1, oF: 1, tw: 1 });
  const weak = [0, 1, 1, 0].map(kneel), hurt = [{ ...P0, hip: [2, -19], ch: [5, -31], hd: [1, 1], f: 'x', fN: [6, 0], fF: [-4, -1], hN: [14, -24], hF: [-7, -26], bF: 1, tw: -5 }, { ...P0, hip: [1, -19], ch: [3, -32], hd: [1, 1], f: 'x', fN: [5, 0], hN: [10, -20], hF: [-6, -21], tw: -2 }];
  const down = [{ ...hurt[0], hip: [3, -17], ch: [7, -29] }, { ...kneel(1), f: 'x', hN: [6, -9], hF: [-10, -7] }, { ...P0, f: 'd', hN: [9, -18], hF: [-8, -18], hd: [1, 0], ly: 1 }];
  /* 攻めの部品 */
  const WD = { ...P0, hip: [2, -19], ch: [3, -32], hd: [-1, 0], f: 'a', fN: [6, 0], fF: [-5, 0], r: -1.4, tw: -1 }, LG = { ...P0, hip: [-4, -17], ch: [-7, -30], hd: [-1, 0], f: 'a', fN: [7, 0], fF: [-12, 0], r: 1.4, tw: 11, bF: 1 };
  const dust = [[-27, -2, 2.2, 'cloth', -1], [-31, -1.6, 1.5, 'cloth', 0], [-23, -1.4, 1.8, 'cloth', 0], [-30, -6, 1.2, 'cloth', 0], [-10, -1.4, 1.6, 'cloth', -1]], sp = (x, y, n = 6) => [[x, y, n > 4 ? 3 : 2, 'sp', 4], ...[[-5, -3, 4], [4, -5, 3], [-3, 5, 3], [6, 2, 4], [-8, 2, 3]].slice(0, n - 1).map(([a, b, i]) => [x + a, y + b, .5, 'sp', i])];
  const q_ = L => L.map((t, i) => [i, t]), sq_ = (L, h) => ({ q: q_(L), hit: h }), qU = (L, h) => ({ q: L.map((t, i) => [i + 4, t]), hit: h }), off = p => ({ ...p, sm: null, st: 0, b: null, tw: 5 });
  /* 必殺の大写し4コマ。待機から決めへ */
  const cutP = (I, U) => [{ ...I, f: 'a' }, { ...P0, ...U, f: 'a', tw: 5 }, { ...P0, ...U, f: 'a', tw: 3 }, { ...P0, ...U, f: 'a', tw: 1 }];
  const mk = (I, U, atk, sk, ult, qa, qs, qu) => ({ POSE: { idle: idles(I), run, hurt, weak, down, atk, sk, ult: [...cutP(I, U), ...ult] }, SEQ: { ...SQ, atk: qa, sk: qs, ult: qu } });
  const slash = (a, o) => ({ sm: a * A, ...o });
  const mkM = (POSE, SEQ) => ({ POSE, SEQ: { ...SQ, ...SEQ } });
  const MOVE = {
    /* 両こぶしを組んで振り下ろす */
    hammer: (I, U) => {
      const up = { ...WD, hip: [1, -20], ch: [2, -34], hd: [-1, 0], hN: [17, -44], bN: 1, hF: [-13, -44], bF: 1, oF: 3, r: 0, tw: 2 }, hit = { ...LG, hip: [-4, -14], ch: [-8, -26], hd: [-1, 1], hN: [-18, -12], hF: [-21, -13], oF: 1, sF: 1, tw: 12, ...slash(-114, { sR: 3 }), b: dust }, rs = { ...P0, ...I, tw: 2 }, w = { ...WD, hN: [12, -36], bN: 1, hF: [2, -34], bF: 1, oF: 1 };
      return mk(I, U, [w, up, hit, off(hit), rs], [w, up, { ...up, hd: [-1, -1], tw: 4, b: null }, hit, off(hit), rs], [w, up, { ...up, hd: [-1, -1], b: sp(2, -63) }, { ...hit, b: [...dust, ...sp(-22, -18)] }, off(hit), rs], sq_([.09, .13, .1, .17, .09], 2), sq_([.08, .1, .16, .11, .22, .09], 3), qU([.1, .1, .2, .12, .3, .12], 3));
    },
    /* 体ごと押し込む。技は両手のひらを前へ */
    shield: (I, U) => {
      const w = { ...WD, hN: [2, -24], hF: [-6, -24], bF: 1, oF: 1 }, b = { ...LG, ch: [-9, -29], hN: [-13, -24], hF: [-14, -29], bF: -1, oF: 1, r: 2.4, st: 1 }, g = { ...P0, hip: [-1, -18], ch: [-3, -31], f: 'a', fN: [7, 0], fF: [-8, 0], hF: [-17, -30], bF: 1, oF: 1, hN: [-14, -23], tw: 7, b: sp(-20, -27) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, b, off(b), rs], [w, { ...w, hN: [1, -26], hF: [-7, -27], tw: 2 }, g, { ...g, b: sp(-21, -28, 4), tw: 4 }, rs], [w, { ...w, tw: 3 }, g, { ...g, b: sp(-21, -28), tw: 9 }, off(g), rs], sq_([.15, .11, .14, .09], 1), sq_([.09, .13, .14, .18, .1], 2), qU([.1, .16, .14, .28, .12, .1], 2));
    },
    /* 片手を高く掲げ、前へ振り出す */
    staff: (I, U) => {
      const up = { ...P0, hip: [1, -20], ch: [1, -33], f: 'a', fN: [4.4, 0], hN: [3, -21], hF: [-13, -44], bF: 1, oF: 3, tw: 3, b: sp(-13, -47) }, w = { ...WD, hN: [13, -34], bN: 1, hF: [-8, -24], bF: 1, oF: 1 }, c = { ...LG, hip: [-2, -18], ch: [-4, -31], fN: [5, 0], fF: [-9, 0], hN: [-17, -30], hF: [-8, -20], tw: 8, ...slash(-108, { sR: 2, sw: 6 }), b: sp(-21, -30) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, c, off(c), rs], [{ ...up, b: null, tw: 1 }, up, { ...up, b: sp(-14, -48, 4), tw: 6, hd: [0, -1] }, rs], [{ ...up, b: null }, up, { ...up, tw: 6, hd: [0, -1], b: sp(-14, -49) }, { ...c, b: sp(-22, -31) }, off(c), rs], sq_([.15, .1, .15, .09], 1), sq_([.12, .14, .26, .1], 2), qU([.1, .14, .24, .14, .24, .1], 3));
    },
    /* 踏み込んで左右の手で二度 */
    twin: (I, U) => {
      const w = { ...WD, hip: [3, -16], ch: [2, -28], hd: [-2, 0], fN: [9, 0], fF: [-6, 0], hN: [14, -22], hF: [2, -20], oF: 1 }, a = { ...LG, hN: [-19, -22], hF: [4, -21], bF: -1, r: 2, ...slash(-116) }, b = { ...LG, hip: [-5, -16], ch: [-9, -28], hN: [4, -20], bN: -1, hF: [-23, -24], oF: 1, sF: 1, r: -1.6, tw: 9, ...slash(90) }, x = { ...LG, hip: [-4, -18], ch: [-7, -31], hN: [-15, -40], bN: 1, hF: [-20, -32], oF: 1, sF: 1, ...slash(196, { sR: 5, sw: 9 }) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, a, b, off(b), rs], [w, a, b, { ...w, tw: 3 }, x, off(x), rs], [w, { ...w, tw: 4 }, a, b, a, x, off(x), rs], sq_([.14, .08, .08, .13, .09], 1), sq_([.14, .08, .08, .1, .1, .17, .09], 1), qU([.08, .12, .08, .08, .08, .12, .28, .11], 5));
    },
    /* 片手で大きく斬り払う */
    sword: (I, U) => {
      const w = { ...WD, hN: [15, -36], bN: 1, hF: [-7, -22], oF: 1, bF: 1 }, a = { ...LG, hN: [-19, -19], hF: [2, -21], bF: -1, r: 2, ...slash(-128, { sR: 5, sw: 8 }) }, b = { ...LG, hip: [-3, -18], ch: [-6, -31], hN: [-16, -38], bN: 1, hF: [-5, -19], tw: 9, ...slash(122, { sR: 3 }) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, a, off(a), rs], [w, a, off(a), b, off(b), rs], [w, { ...w, tw: 3, hd: [-1, -1], b: sp(15, -39) }, a, b, { ...w, tw: 4 }, { ...a, sR: 9, sw: 11 }, off(a), rs], sq_([.16, .1, .15, .09], 1), sq_([.15, .1, .07, .1, .15, .09], 1), qU([.09, .16, .09, .09, .1, .12, .3, .11], 5));
    },
    /* 引いて突く */
    spear: (I, U) => {
      const w = { ...WD, hip: [4, -18], ch: [5, -31], fN: [9, 0], hN: [16, -26], hF: [-9, -28], bF: 1, oF: 1 }, t = { ...LG, hip: [-5, -16], ch: [-9, -29], hN: [-22, -25], hF: [1, -20], bF: -1, r: 2.6, st: 2 }, k = { ...LG, hN: [-18, -17], hF: [2, -21], bF: -1, ...slash(-132, { sR: 5 }) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, t, off(t), rs], [w, k, off(k), w, t, off(t), rs], [w, { ...w, tw: 3 }, t, w, t, w, { ...t, st: 4 }, off(t), rs], sq_([.17, .1, .14, .09], 1), sq_([.12, .09, .07, .1, .1, .14, .09], 1), qU([.1, .1, .08, .07, .08, .1, .12, .28, .11], 6));
    },
    /* 弓を引くしぐさ。奥の手を的へ伸ばし、手前の手を頬まで引いて放つ */
    bow: (I, U) => {
      const a = { ...WD, hip: [1, -19], ch: [1, -32], hF: [-17, -29], bF: 1, oF: 1, hN: [-8, -29], fN: [5, 0], fF: [-6, 0] }, d = { ...a, ch: [2, -32], hN: [6, -30], r: -1.8, b: [[-14, -30, .5, 'sp', 4], [-9, -30, .5, 'sp', 3], [-4, -30, .5, 'sp', 3], [-19, -30, 1.2, 'sp', 2]] }, r = { ...a, ch: [1, -32], hN: [14, -32], bN: 1, r: -2, tw: 7, st: 2, stF: 1 }, hi = { hF: [-14, -40] }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [a, d, r, off(r), rs], [a, d, { ...d, tw: 3, b: [...d.b, ...sp(-19, -30)] }, r, off(r), rs], [{ ...a, ...hi }, { ...d, ...hi, b: null }, { ...d, ...hi, b: sp(-17, -43) }, { ...r, ...hi, st: 0, b: sp(-24, -50) }, { ...off(r), ...hi }, rs], sq_([.09, .14, .11, .14, .09], 2), sq_([.08, .1, .14, .11, .15, .09], 3), qU([.09, .12, .24, .16, .22, .1], 3));
    },
    /* 指先から撃つ。手前の手を添え、反動で跳ねる */
    gun: (I, U) => {
      const a = { ...P0, hip: [1, -19], ch: [0, -32], f: 'a', fN: [6, 0], fF: [-6, 0], hF: [-18, -29], bF: 1, oF: 1, hN: [-8, -27] }, f = { ...a, hip: [2, -18], ch: [4, -31], hd: [1, 0], hF: [-13, -33], hN: [-3, -29], r: -1, tw: 8, stF: 1, st: 2, b: [[-20, -33, 2.4, 'sp', 1], [-24, -36, .5, 'sp', 4], [-25, -31, .5, 'sp', 4], [-22, -29, .5, 'sp', 3]] }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [a, f, off(f), rs], [a, { ...a, b: sp(-20, -29, 4) }, f, off(f), f, off(f), rs], [a, { ...a, b: sp(-20, -29) }, f, off(f), f, off(f), { ...f, st: 4, b: [...f.b, ...sp(-24, -33)] }, off(f), rs], sq_([.18, .09, .15, .09], 1), sq_([.1, .13, .08, .07, .08, .14, .09], 2), qU([.1, .16, .08, .06, .08, .07, .12, .24, .1], 6));
    },
    /* 素手。突き、逆の手、突き上げ */
    fist: (I, U) => {
      const w = { ...WD, hN: [13, -26], hF: [-7, -26], bF: 1, oF: 1 }, a = { ...LG, hip: [-5, -16], ch: [-8, -29], hN: [-22, -26], hF: [-7, -21], r: 2.4, st: 1 }, b = { ...LG, ch: [-9, -29], hN: [2, -22], hF: [-24, -27], oF: 1, r: -1.8, tw: 8, st: 1, stF: 1 }, u = { ...LG, hip: [-3, -20], ch: [-6, -33], fF: [-9, 0], hN: [-13, -46], bN: 1, hF: [-9, -22], ...slash(176, { sR: 2 }) }, hi = { ...WD, hip: [0, -20], ch: [1, -34], hN: [16, -44], bN: 1, hF: [-14, -44], bF: 1, oF: 3, r: 0, tw: 2 }, sl = { ...LG, hip: [-4, -13], ch: [-8, -25], hd: [-1, 1], hN: [-18, -11], hF: [-21, -12], oF: 1, sF: 1, ...slash(-114), b: dust }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, a, off(a), rs], [w, a, b, u, off(u), rs], [w, a, b, a, hi, { ...hi, hd: [0, -1], b: sp(0, -50) }, sl, off(sl), rs], sq_([.16, .1, .14, .09], 1), sq_([.14, .09, .09, .11, .16, .09], 1), qU([.1, .08, .08, .08, .1, .16, .12, .28, .1], 6));
    },
    /* 術や投げ物。手前の手を振る、または両手を掲げる */
    cast: (I, U) => {
      const w = { ...WD, hN: [14, -32], bN: 1, hF: [-8, -24], bF: 1, oF: 1 }, t = { ...LG, hip: [-2, -18], ch: [-4, -31], fN: [5, 0], fF: [-9, 0], hN: [-17, -28], hF: [-7, -20], tw: 9, ...slash(-122, { sR: 2, sw: 6 }), b: sp(-22, -28) }, up = { ...P0, hip: [0, -20], ch: [0, -33], hd: [0, -1], f: 'a', fN: [4.4, 0], hN: [16, -42], bN: 1, hF: [-16, -42], bF: 1, oF: 3, tw: 4, b: sp(0, -56) }, rs = { ...P0, ...I, tw: 2 };
      return mk(I, U, [w, t, off(t), rs], [{ ...up, hN: [9, -30], hF: [-10, -30], b: null }, up, { ...up, tw: 6, b: sp(1, -57, 4) }, rs], [{ ...up, hN: [9, -30], hF: [-10, -30], b: null }, up, { ...up, tw: 7, b: sp(0, -57) }, w, { ...t, b: sp(-23, -29) }, off(t), rs], sq_([.16, .1, .15, .09], 1), sq_([.12, .14, .26, .1], 2), qU([.1, .12, .24, .1, .12, .24, .1], 4));
    },
    /* 人の形をしていない機械。m: y 上下, q つぶれ, r 傾き, e 主な道具の伸び, w 道具の角度, x 前後 */
    mech: () => {
      const p = (m, e) => ({ ch: [0, -30], hip: [0, -18], m: { y: 0, q: 0, r: 0, e: 0, w: 0, x: 0, ...m }, tw: 0, hot: 0, f: 'n', ...e }), L = [0, 1, 2, 3, 4, 5];
      const bk = p({ x: 5, r: 7, q: 1, w: -35, e: -2 }, { f: 'a', tw: 1 }), hit = p({ x: -9, r: -10, w: 38, e: 9 }, { f: 'a', hot: 1.4, tw: 2 }), h2 = p({ x: -8, r: -7, w: 30, e: 6 }, { f: 'a', hot: .8, tw: 3 }), ch = i => p({ q: 2 - i % 2, y: i % 2, w: -60, e: i }, { f: 'a', hot: 1 + i * .4, tw: i }), rs = p({ x: -2, r: -2, w: 8, e: 2 });
      return mkM({ idle: [p(), p({ y: 0 }, { tw: 1 }), p({ q: 1, w: 3 }, { tw: 2 }), p({ q: 1, w: 4 }, { tw: 3 }), p({ q: 1, w: 3 }, { tw: 2, hot: .3 }), p({}, { f: 'b', tw: 1 })], run: L.map(i => p({ y: [0, 0, -2, -3, -2, 0][i], q: [1, 0, 0, 0, 0, 1][i], r: -6, w: Math.sin(i / 6 * PI * 2) * 10, x: 0 }, { tw: i, go: 1 })), atk: [bk, hit, h2, rs], sk: [bk, ch(0), ch(1), hit, h2, rs], ult: [p({}, { f: 'a' }), ch(0), ch(1), ch(2), ch(1), ch(2), ch(3), hit, h2, hit, h2, rs], hurt: [p({ x: 6, r: 11, q: 1 }, { f: 'x' }), p({ x: 3, r: 5 }, { f: 'x' })], weak: [0, 1, 1, 0].map(i => p({ q: 3 + i, r: 4, w: 20 }, { f: 't', tw: i })), down: [p({ x: 6, r: 10 }, { f: 'x' }), p({ x: 7, r: 16, q: 3 }, { f: 'x' }), p({ x: 4, r: 14, q: 6, w: 40 }, { f: 'd', off: 1 })] },
        { atk: { q: q_([.16, .1, .14, .09]), hit: 1 }, sk: { q: q_([.1, .08, .12, .1, .15, .09]), hit: 3 }, ult: qU([.09, .09, .14, .09, .08, .12, .24, .1], 5) });
    }
    };
  /* 1人ずつの立ち方と決め。[待機, 決め, 待機の直し] */
  const TB = {
    h01: ['cross', 'both'], h02: ['kim', 'thrust'], h03: ['clasp', 'open'], h04: ['hip', 'up'], h05: ['palm', 'point'], h06: ['pocket', 'x'], h07: ['chin', 'point'], h08: ['kim', 'roar'], h09: ['brim', 'fwd'], h10: ['back', 'fwd'], h11: ['pray', 'face'], h12: ['clasp', 'thrust'], h13: ['belly', 'open'], h14: ['low', 'pray'],
    d01: ['wide', 'both'], d02: ['belly', 'thrust', { hd: [-1, 1] }], d03: ['cross', 'point'], d04: ['paws', 'open', { hF: [-11, -25], hN: [-4, -24] }], d05: ['guard', 'x'], d06: ['low', 'up'], d07: ['kim', 'both'], d08: ['cross', 'thrust'], d09: ['hip', 'charge'], d10: ['open', 'both'], d11: ['chin', 'fwd'], d12: ['kim', 'point'], d13: ['guard', 'up'], d14: ['hip', 'fwd'],
    m01: ['wide', 'roar'], m02: ['n', 'charge', { hd: [-1, 1] }], m03: ['back', 'x'], m04: ['paws', 'roar'], m05: ['cheer', 'both'], m06: ['belly', 'roar'], m07: ['cheek', 'open'], m08: ['wide', 'charge'], m09: ['chin', 'face'], m10: ['paws', 'x', { hF: [-11, -25], hN: [-4, -24] }], m11: ['cross', 'up'], m12: ['palm', 'open'], m13: ['hip', 'both'], m14: ['belly', 'thrust'],
    f01: ['cheer', 'up'], f02: ['n', 'fwd', { hd: [0, -1] }], f03: ['low', 'open'], f04: ['palm', 'up'], f05: ['cheek', 'fwd'], f06: ['hip', 'point'], f07: ['guard', 'x'], f08: ['cheek', 'open'], f09: ['scarf', 'point'], f10: ['kim', 'up'], f11: ['n', 'thrust', { fN: [3, 0] }], f12: ['back', 'both'], f13: ['cross', 'fwd'], f14: ['pray', 'open'],
    b01: ['guard', 'x'], b02: ['paws', 'roar'], b03: ['belly', 'both'], b04: ['cross', 'up'], b05: ['brim', 'point'], b06: ['pray', 'open'], b07: ['kim', 'fwd'], b08: ['paws', 'roar', { hd: [-2, 1] }], b09: ['wide', 'both'], b10: ['chin', 'point'], b11: ['scarf', 'charge'], b12: ['paws', 'open'], b13: ['n', 'thrust'], b14: ['belly', 'up'],
    k02: ['salute', 'fwd'], k03: ['salute', 'fwd'], k04: ['wide', 'thrust'], k05: ['chin', 'both'], k11: ['guard', 'x'], k13: ['hip', 'fwd']
  };
  /* =====================================================================
     作り置き。古い物から捨てる
     ===================================================================== */
  const DASH = .16, WHO = {}, pool = new Map(), MAX = 420, mv = new Map();
  const mo = id => { let m = mv.get(id); if (m) return m; const D = WHO[id]; m = D.mech ? MOVE.mech() : (([s, u, o]) => MOVE[D.mv]({ ...P0, ...ST[s], ...o }, UL[u]))(TB[id] || ['n', 'up']); for (const k in m.SEQ) { const s = m.SEQ[k] = { ...m.SEQ[k] }; s.T = s.q.reduce((a, b) => a + b[1], 0); if (s.hit) s.at = s.q.slice(0, s.hit).reduce((a, b) => a + b[1], 0); } mv.set(id, m); return m; };
  const keep = (n, f) => { let c = pool.get(n); if (c) { pool.delete(n); pool.set(n, c); return c; } c = f(); pool.set(n, c); if (pool.size > MAX) pool.delete(pool.keys().next().value); return c; };
  const bake = (id, k) => { const c = document.createElement('canvas'); c.width = W; c.height = H; c.getContext('2d').putImageData(new ImageData(draw(WHO[id], k), W, H), 0, 0); return c; };
  const frame = (id, k, i) => { if (k === 'cut') k = 'ult'; return keep(id + k + i, () => bake(id, mo(id).POSE[k][i])); };
  /* 経過秒から、その時のコマを返す */
  const at = (id, k, t) => { const s = mo(id).SEQ[k]; if (s.loop && t >= s.T) t %= s.T; let i = 0; while (i < s.q.length - 1 && t >= s.q[i][1]) t -= s.q[i++][1]; return frame(id, k, s.q[i][0]); };
  /* 戦闘前に少しずつ作っておく相手の一覧 */
  const all = id => pool.has(id + 'down2') ? [] : Object.entries(mo(id).POSE).flatMap(([k, L]) => L.map((_, i) => [id, k, i]));
  /* 顔だけの絵。武器と背中の物を外し、頭を真ん中に置いて n ドット四方で切り出す */
  const face = (id, n) => keep(id + 'face' + n, () => { const D = WHO[id], k = mo(id).POSE.idle[0], c = document.createElement('canvas'), [ox, oy] = D.ic || [0, 0]; c.width = c.height = n; c.getContext('2d').drawImage(bake(id, { ...k, ic: 1 }), Math.round(n / 2 - OX - k.ch[0] + 1 + ox), Math.round(n / 2 - OY - k.ch[1] + (n > 28 ? 9 : 8) + oy)); return c; });
  S.SPR = { W, H, OX, OY, DASH, has: id => !!WHO[id], at, frame, all, face, seq: (id, k) => mo(id).SEQ[k] };
  /* =====================================================================
     1人ずつの見た目に使う部品。S.SPR.K
     ===================================================================== */
  const K = (() => {
    const d2 = Math.PI / 180, B = Math.round;
    /* 1色から5段を作る。影は紫、光は黄へ寄せる */
    const T = (s, o = 0) => {
      const [r, g, b] = [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16) / 255), M = Math.max(r, g, b), m = Math.min(r, g, b), l = (M + m) / 2 + o, d = M - m, q = d ? d / (1 - Math.abs(2 * ((M + m) / 2) - 1)) : 0; let h = !d ? 260 : M === r ? ((g - b) / d % 6) * 60 : M === g ? (b - r) / d * 60 + 120 : (r - g) / d * 60 + 240; h = (h + 360) % 360;
      const to = (a, t, k) => { let e = ((t - a + 540) % 360) - 180; return a + Math.sign(e) * Math.min(Math.abs(e), k); }, rgb = (h, s, l) => { h = (h + 360) % 360; const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), n = l - c / 2, t = [[c, x, 0], [x, c, 0], [0, c, x], [0, x, c], [x, 0, c], [c, 0, x]][h / 60 | 0]; return t.map(v => B((v + n) * 255)); };
      return [[l * .27, 26, 1], [l * .6, 13, 1.05], [l, 0, 1], [l + (1 - l) * .28, -9, .95], [l + (1 - l) * .6, -18, .85]].map(([L, a, k]) => rgb(a > 0 ? to(h, 275, a) : a < 0 ? to(h, 55, -a) : h, Math.min(1, q * k), L));
    };
    const SK = { n: C.skin, p: hx('#6c2c38 #b8685c #eca888 #fcd0b0 #fff0dc'), t: hx('#3c1c24 #7c4030 #b0683c #d89458 #f4c48c'), d: hx('#28141c #54302a #84503a #b07850 #dca878'), g: hx('#2c3044 #5c6c7c #94a8ac #c0d0c8 #e8f0e4') };
    /* 顔の文字表。髪は 1〜5、肌は z a b c d、目は e w x y */
    const kin = (hair, eye, skin = C.skin, ex) => ({ 1: [hair, 0], 2: [hair, 1], 3: [hair, 2], 4: [hair, 3], 5: [hair, 4], z: [skin, 0], a: [skin, 1], b: [skin, 2], c: [skin, 3], d: [skin, 4], e: [C.hair, 0], w: [C.cloth, 4], x: [eye, 1], y: [eye, 2], ...ex });
    /* 顔の下半分。S 短髪、L 長い髪が後ろへ続く、B 髪なし */
    const LOW = { S: ['...bccbcccbccb23322.', '...bcccccccccb2a32..', '...ccccccccccbaca2..', '...bccccccccccbab1..', '....bcccccccccbba...', '.....bcccccccbba....', '.......aabbbba......'], L: ['...bccbcccbccb233332', '...bcccccccccb2a3332', '...ccccccccccbaca332', '...bccccccccccbab332', '....bcccccccccbba332', '.....bcccccccbba.32.', '.......aabbbba...32.'], B: ['...bcccccccccccccb..', '...bcccccccccccaab..', '...cccccccccccbacab.', '...bccccccccccbabb..', '....bcccccccccbba...', '.....bcccccccbba....', '.......aabbbba......'] };
    /* 頭の上半分。bob 切りそろえ、mess くせ毛、spike 逆立ち、back なで上げ、part 真ん中分け、bald 髪なし */
    const TOP = {
      bob: ['......33444333......', '....334455444333....', '...34455554444333...', '..3445555444443333..', '..34455444444433332.', '.344544444444433332.', '.344444444444433322.', '.344434434434333322.', '.3343b343b343333322.'],
      mess: ['........233332......', '..2...2344433332....', '..242234443333332.2.', '...244444444333333332', '.2224443444333333332', '..24434443433333332.', '.2443343334333333332', '.233b332b333b3333323', '.2.3bb32cb332b2332.2'],
      spike: ['...3...34...43...2..', '..343.3443.3443.332.', '..34433444344433332.', '.23444455444443332.2', '..34455544444433333.', '.234455444443333332.', '.3444544444443333322', '.334b434b4344333332.', '.3.3b33bbb34b33322..'],
      back: ['....................', '......3344433.......', '....3344555443332...', '...344555544433332..', '..34455444443333332.', '..34444444333333332.', '..344bb4b34433333322', '..3bbbccbb3433333322', '..bccccccccb33333322'],
      part: ['.......34443........', '.....3455444333.....', '....345544444333....', '...34554b4444433332.', '..344554bb444443332.', '..34544bbbb44443333.', '.344544bccbb44433332', '.34443bccccbb4433332', '.3443bccccccbb443322'],
      wave: ['.......33443........', '....3345554443......', '..3445554444433332..', '.345554444334443332.', '.344544433444433333.', '.3444443344433344332', '3444433443334443332.', '.344b3444b3444433322', '.33bbb334bb344333322'],
      bald: ['....................', '......bbbccbb.......', '....bbccdddccbb.....', '...bccddddddcccb....', '..bccdddddddccccb...', '..bcddddddddccccbb..', '..cccddddddcccccbb..', '..ccccccccccccccbb..', '..bcccccccccccccbb..']
    };
    const head = (up, low = 'S') => [...(TOP[up] || up), ...(Array.isArray(low) ? low : LOW[low])];
    /* 眉や目つきを変えた顔。o: up まゆの色あり, one 片目だけ, lash まつげ */
    const eyes = o => { const F = {}; for (const k in FACE) F[k] = FACE[k].map((r, j) => { let s = r; if (o.one) s = '..' + s.slice(2); if (o.soft && k === 'n') s = j === 1 ? '..........' : j === 2 ? 'ee..eeee..' : j === 3 ? 'xw..xyww..' : s; if (o.shut && 'nat'.includes(k)) s = FACE.b[j]; if (o.smile && 'nabt'.includes(k)) s = ['..........', '..........', '.e...ee...', 'e...e..e..', '..........'][j]; if (o.brow && j === 0 && 'nab'.includes(k)) s = '22..2222..'; return s; }); return F; };
    /* 左から光の当たる筒の段 */
    const sh = (a = .18, b = .5, c = .82) => (x, y, l, r) => { const t = (x - l) / (r - l || 1); return t < a ? 4 : t < b ? 3 : t < c ? 2 : 1; };
    /* 傾けた盾や皿。穴があかないよう、描く先から元の絵を引く。f(x, y) が [色, 段] */
    const spin = (P, m, a, n, f) => { const c = Math.cos(a), q = Math.sin(a), X = B(m[0]), Y = B(m[1]); P.part(); for (let y = -n; y <= n; y++) for (let x = -n; x <= n; x++) { const e = f(B(x * c + y * q), B(y * c - x * q)); if (e) P.set(X + x, Y + y, e[0], e[1], e[2]); } };
    const lo = (g, a) => { const c = Math.cos(a), q = Math.sin(a); return (u, v) => [g[0] + u * c - v * q, g[1] + u * q + v * c]; };
    /* 武器の向きに沿った多角形。t(u, v) が段 */
    const lp = (P, g, a, L, r, t) => { const at = lo(g, a), c = Math.cos(a), q = Math.sin(a); return P.part().poly(L.map(p => at(p[0], p[1])), r, typeof t === 'function' ? (x, y) => t((x - g[0]) * c + (y - g[1]) * q, (y - g[1]) * c - (x - g[0]) * q) : (x, y, l, e) => t == null ? sh()(x, y, l, e) : t); };
    /* 中心線と太さで描く。f(u) が [中心, 半分の太さ]、t(u, s) が段(sは-1〜1) */
    const sweep = (P, g, a, u0, u1, f, r, t) => { const c = Math.cos(a), q = Math.sin(a), M = Math.max(Math.abs(u0), Math.abs(u1)) + 14; P.part(); for (let y = -M; y <= M; y++) for (let x = -M; x <= M; x++) { const X = B(g[0]) + x, Y = B(g[1]) + y, dx = X - g[0], dy = Y - g[1], u = dx * c + dy * q, v = dy * c - dx * q; if (u < u0 || u > u1) continue; const [m, w] = f(u), s = (v - m) / (w || .1); if (Math.abs(s) > 1) continue; const i = t(u, s); if (i != null) P.set(X, Y, Array.isArray(i) ? i[0] : r, Array.isArray(i) ? i[1] : i); } return P; };
    const pole = (P, g, a, u0, u1, w, r = C.wood) => { const at = lo(g, a), p = at(u0, 0), e = at(u1, 0); return P.part().limb(p[0], p[1], w, e[0], e[1], w, r); };
    const dot = (P, p, w, r, o = 0) => P.part().limb(p[0], p[1], w, p[0], p[1], w, r, o);
    /* 刀剣。l 刃の長さ, w 半分の幅, bend 反り, gd つばの色, gr 柄の色 */
    const blade = (P, g, a, o = {}) => { const l = o.l || 26, w = o.w || 1.8, n = o.bend || 0, r = o.r || C.iron, s = Math.cos(a) > 0 ? -1 : 1, tp = o.tip || 6; sweep(P, g, a, 3, l, u => [n * s * Math.pow(u / l, 2), w * (u > l - tp ? Math.max(.25, (l - u) / tp) : 1)], r, (u, v) => { v *= s; return v > .35 ? 4 : v > -.2 ? 3 : o.dk || 2; }); pole(P, g, a, -(o.h || 5), 3, 1.2, o.gr || C.lea); const at = lo(g, a), p = at(3, -(o.gw || 2.6)), e = at(3, o.gw || 2.6); P.part().limb(p[0], p[1], 1, e[0], e[1], 1, o.gd || C.brass); };
    /* 弓。g 握る所, a 矢の向き, X.k.pl 引いた量。弦は引く手 X.nh へ */
    const bow = (P, g, a, X, o = {}) => { const at = lo(g, a), h = o.h || 17, pl = X.k.pl || 0, cu = (o.cu || 7) + pl * 2.5, r = o.r || C.wood, e = []; P.part(); let q = null; for (let i = -12; i <= 12; i++) { const v = i / 12, z = at(-cu * v * v + (Math.abs(v) > .86 ? (Math.abs(v) - .86) * 12 : 0), v * (h - pl * 1.5)); if (q) P.limb(q[0], q[1], 1.5 - Math.abs(v) * .5, z[0], z[1], 1.5 - Math.abs(v) * .5, r); q = z; if (Math.abs(i) === 12) e.push(z); } P.part(); const m = pl > .3 ? X.nh : [(e[0][0] + e[1][0]) / 2, (e[0][1] + e[1][1]) / 2]; for (const z of e) P.line(z[0], z[1], m[0], m[1], C.cloth, 3); if (pl > .3) { const t = at(9, 0); P.part().line(m[0], m[1], t[0], t[1], o.ar || C.wood, 3); lp(P, t, a, [[-1, -2.4], [4, 0], [-1, 2.4]], o.hd || C.iron, 3); } dot(P, g, 1.8, o.gp || C.lea); for (const z of o.orn ? e : []) dot(P, z, 1.6, o.orn); };
    /* 銃口の火 */
    const flash = (P, p, r = C.hot, n = 5) => { P.part(); for (let i = 0; i < 8; i++) { const w = i / 8 * Math.PI * 2, l = i % 2 ? n : n * .6; for (let j = 0; j < l; j++) P.set(p[0] + Math.cos(w) * j, p[1] + Math.sin(w) * j, r, j < 2 ? 4 : j < 4 ? 3 : 2, 1); } };
    const star = (P, x, y, r = C.hot, n = 1) => { P.set(x, y, r, 4, 1); for (let i = 1; i <= n; i++) for (const [a, b] of [[i, 0], [-i, 0], [0, i], [0, -i]]) P.set(x + a, y + b, r, 3, 1); };
    /* 長い衣。len 腰からの長さ, s w l r は肩・腰・裾の左右の幅, tr 裾の縁, op 前の合わせ, fold ひだの間隔 */
    const robe = (X, r, o = {}) => {
      const { P, cx, cy, hx: x, hy: y, tw, sw } = X, f = Math.min(6, Math.max(-1, tw) * .4), b = Math.min(-2, y + (o.len || 15)), s = o.s || 5.4, w = o.w || 5, L = o.l || 7, R = o.r || 8.4, n = o.fold || 5, z = o.sh || sh(.16, .5, .8);
      P.part().poly([[cx - s, cy + 4], [cx + s, cy + 3.6], [x + w, y - 3], [x + R + f + sw * .4, b], [x - L + f * .35 + sw * .3, b], [x - w, y - 3]], r, (a, c, l, e) => { let i = z(a, c, l, e); if (c > y + 1 && (B(a - (c - y) * (a > x ? .25 : -.2)) + 90) % n === 0) i--; return o.tr && c > b - (o.th || 2) ? null : Math.max(o.mn || 0, i); });
      if (o.tr) P.poly([[x - L + f * .35 + sw * .3, b - (o.th || 2)], [x + R + f + sw * .4, b - (o.th || 2)], [x + R + f + sw * .4, b], [x - L + f * .35 + sw * .3, b]], o.tr, (a, c, l, e) => sh()(a, c, l, e));
      if (o.op) { P.line(cx - 4, cy + 5, x - w + 2.4, y - 3, o.op, 3).line(x - w + 2.4, y - 3, x - L + 3 + f * .3, b, o.op, 2); }
    };
    /* 着物の合わせ */
    const vee = ({ P, cx, cy, hx: x, hy: y }, r, i = 3, r2) => { if (r2) P.part().poly([[cx - 5, cy + 3], [cx + 2, cy + 3], [cx - 3, cy + 9]], r2, () => 3); P.part().line(cx - 5.5, cy + 4, x - 3.5, y - 5, r, i - 1).line(cx + 3, cy + 3, x - 4.5, y - 5, r, i).line(cx + 4, cy + 3, x - 3.5, y - 5, r, i - 1); };
    const belt = ({ P, hx: x, hy: y }, r, w = 1.5, bk, W = 5.4) => { P.part().limb(x - W, y - 2, w, x + W, y - 2, w, r); if (bk) { P.set(x - 2, y - 2, bk, 4); P.set(x - 1, y - 2, bk, 3); P.set(x - 2, y - 1, bk, 2); P.set(x - 1, y - 1, bk, 2); } };
    /* 前掛け */
    const apron = (X, r, o = {}) => { const { P, cx, cy, hx: x, hy: y, sw } = X, b = Math.min(-3, y + (o.len || 9)); P.part().poly([[cx - 5.4, cy + (o.top || 5)], [cx + 1, cy + (o.top || 5)], [x + 2, y - 2], [x + 3 + sw, b], [x - 7.5 + sw * .6, b], [x - 6, y - 2]], r, (a, c, l, e) => c > b - 1.2 ? 1 : sh(.2, .62, .9)(a, c, l, e)); P.part().line(x - 5.6, y - 3, x + 5.6, y - 3, r, 1); };
    /* 背中へ流れる外套。後ろの絵(back)で使う */
    const cape = (X, r, o = {}) => { const { P, cx, cy, hx: x, hy: y, tw } = X, f = Math.max(0, tw), b = Math.min(-2, y + (o.len || 13) - f * .5), W = o.w || 9; P.part().poly([[cx - 4, cy + 2], [cx + 6, cy + 2], [cx + 9 + f * .5, cy + 9], [x + W + f * 1.5, b - f * .25], [x + W - 5 + f * 1.2, b + 1], [x - 2 + f * .6, b]], r, (a, c, l, e) => { const t = (a - l) / (e - l || 1); return c > b - 1.4 && o.tr ? null : (B(a - (c - cy) * .35) + 90) % 6 === 0 ? 1 : t > .84 ? 3 : 2; }); };
    /* えり巻き。端が後ろへなびく */
    const scarf = (X, r, o = {}) => { const { P, cx, cy, tw, k } = X; if (!k.ic && !o.short) { P.part(); let x = cx + 5, y = cy + 2; const a0 = Math.atan2(9, 4 + Math.abs(tw) * 1.8); for (let n = 0; n < (o.n || 5); n++) { const a = a0 + Math.sin(n * 1.7 + tw * .9) * (.14 + tw * .03), l = 2.7 + tw * .07, u = x + Math.cos(a) * l * (tw < 0 ? -.4 : 1), v = y + Math.sin(a) * l; P.limb(x, y, 2 - n * .08, u, v, 1.9 - n * .08, r, n & 1 ? -1 : 0); x = u; y = v; } } P.part().limb(cx - 5, cy + 2.6, 2.1, cx + 4.4, cy + 2.2, 2.4, r); P.line(cx - 3, cy + 4, cx - 2, cy + 1, r, 1).line(cx + 1, cy + 4, cx + 2, cy + 2, r, 1); };
    const collar = ({ P, cx, cy }, r, w = 1.9) => P.part().limb(cx - 4.6, cy + 2.6, w, cx + 4, cy + 2.2, w + .2, r);
    /* しっぽや竜の尾。o: a0 向き, c 曲がり, n 節, w0 w1 w2 太さ, tip 先の色 */
    const tail = (X, r, o = {}) => { const { P, hx: x0, hy: y0, tw } = X; let x = x0 + (o.x || 4), y = y0 + (o.y || 0), a = (o.a0 == null ? .6 : o.a0) - Math.min(9, Math.max(-3, tw)) * .05; const n = o.n || 9, L = o.st || 3.2; P.part(); for (let i = 0; i < n; i++) { const t = i / (n - 1), w = t < .5 ? o.w0 + (o.w1 - o.w0) * t * 2 : o.w1 + (o.w2 - o.w1) * (t - .5) * 2, u = x + Math.cos(a) * L, v = Math.min(-1.5 - w * .5, y + Math.sin(a) * L), R = o.tip && i >= n - (o.tn || 2) ? o.tip : r; P.limb(x, y, w, u, v, w, R, o.st2 && i % 2 ? -1 : 0); if (o.sp && i % 2 === 0) { const q = [u - Math.sin(a) * -w, v - Math.cos(a) * w]; P.set(q[0], q[1] - 1, o.sp, 4); P.set(q[0], q[1], o.sp, 3); P.set(q[0] + 1, q[1], o.sp, 2); } x = u; y = v; a -= o.c == null ? .2 : o.c; } return [x, y]; };
    /* 角や牙など、先の細る棒の連なり。L は頭からの位置 */
    const horn = (P, x, y, L, w, r) => { P.part(); for (let i = 0; i + 1 < L.length; i++) { const n = L.length - 1; P.limb(x + L[i][0], y + L[i][1], w * (1 - i / n * .75), x + L[i + 1][0], y + L[i + 1][1], w * (1 - (i + 1) / n * .75), r, i % 2 ? 0 : 0); } };
    /* 肩当て */
    const pauld = ({ P, sN }, r, w = 4.4, tr) => { P.part().limb(sN[0] - .6, sN[1] - .8, w, sN[0] + 1, sN[1] + .6, w - .3, r); if (tr) for (let i = 0; i < 9; i++) { const q = (.05 + i / 8 * .9) * Math.PI; P.set(sN[0] + .2 + Math.cos(q) * w, sN[1] + Math.sin(q) * w, tr, i > 4 ? 4 : 2); } };
    /* 髪の房。頭の位置からの多角形。流れに沿って筋を入れる */
    const lock = (P, x, y, L, r, o = 0, m = 5) => P.part().poly(L.map(([a, b]) => [x + a, y + b]), r, (a, b, l, e) => { const t = (a - l) / (e - l || 1); return ((B(a * 1.3 - (b - y) * .35) + 200) % m === 0 ? 1 : t < .3 ? 4 : t < .7 ? 3 : 2) + o; });
    const glasses = (P, x, y, r = C.brass) => { P.part(); for (const [a, w] of [[-7, 3], [-3, 5]]) { P.line(x + a, y - 8, x + a + w - 1, y - 8, r, 3, 1); P.line(x + a, y - 5, x + a + w - 1, y - 5, r, 2, 1); } for (const a of [-7, -4, 2]) P.line(x + a, y - 7, x + a, y - 6, r, 3, 1); P.line(x + 2, y - 7, x + 5, y - 7, r, 2, 1); };
    /* 羽。鳥・虫・こうもり */
    const wing = (X, r, o = {}) => { const { P, cx, cy, tw } = X, v = o.st0 ? 0 : (tw & 1 ? 1.5 : 0), s = o.s || 1, m = o.k || 'bird', F = L => L.map(([a, b]) => [cx + a * s, cy + b * s]); if (m === 'bug') { const q = (a, b, l, e) => a - l < 1.2 ? 4 : e - a < 1.4 ? 2 : (B(a) * 2 + B(b) * 3 + 400) % 9 === 0 ? 4 : 3; P.part().poly(F([[5, 9], [13, 6], [20, 8 + v], [21, 12 + v], [16, 15 + v], [9, 12]]), r, (...z) => q(...z) - 1); P.part().poly(F([[5, 8], [8, -1], [14, -8 - v], [20, -10 - v], [22, -5 - v], [17, 3], [10, 8]]), r, q); } else { P.part().poly(F([[4, 8], [9, -2], [17, -8 - v], [24, -9 - v], [25, -3 - v], [22, 3], [24, 6], [19, 9], [20, 13], [13, 13], [7, 12]]), r, (a, b, l, e) => (B(a * .7 + b) + 200) % 4 === 0 ? 1 : a - l < 2 ? 4 : 2 + (b < cy ? 1 : 0)); } };
    return { spin, T, SK, kin, head, LOW, eyes, sh, lo, lp, sweep, pole, dot, blade, bow, flash, star, robe, vee, belt, apron, cape, scarf, collar, tail, horn, pauld, lock, glasses, wing, d2 };
  })();
  Object.assign(S.SPR, { K, C, hx, Pix, bend, fist, FACE, A, MOVE, add: (id, D) => { WHO[id] = D; } });
})();
