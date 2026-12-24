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
    constructor() { this.p = new Array(W * H).fill(null); this.id = 0; }
    /* 新しい部品を始める。前の部品との境目には後で影が落ちる */
    part() { this.id++; return this; }
    set(x, y, r, i, e) { x = Math.round(x) + OX; y = Math.round(y) + OY; if (y > OY + 1 || x < 1 || y < 1 || x >= W - 1 || y >= H - 1) return this; this.p[y * W + x] = [r, cl(i | 0, 0, 4), this.id, e]; return this; }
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

  /* 手袋。w 手首の手前, h 握る所, d 柄の向き。指は柄を横切る向きに並べる */
  const fist = (P, w, h, d, o = 0, r = C.glove) => {
    const l = Math.hypot(h[0] - w[0], h[1] - w[1]) || 1, u = [(h[0] - w[0]) / l, (h[1] - w[1]) / l]; if (d == null) d = Math.atan2(u[1], u[0]) + PI / 2; let c = Math.cos(d), q = Math.sin(d), n = [-q, c]; if (n[0] * u[0] + n[1] * u[1] < 0) n = [q, -c];
    P.part().limb(w[0], w[1], 2.5, h[0], h[1], 2.1, r, o); P.line(w[0] - u[1] * 2.4, w[1] + u[0] * 2.4, w[0] + u[1] * 2.4, w[1] - u[0] * 2.4, r, 1 + o); P.part().limb(h[0] - c * .7, h[1] - q * .7, 2.4, h[0] + c * .7, h[1] + q * .7, 2.4, r, o);
    for (const i of [-1, 1]) for (const j of [1, 2]) P.set(h[0] + c * i * 1.1 + n[0] * j, h[1] + q * i * 1.1 + n[1] * j, r, 1 + o);
  };
  /* 大槌が通った跡。先ほど濃く、後ろは網点で消える */
  const smear = (P, g, a0, a1, s, r, wd = 17) => {
    P.part(); const n = Math.abs(a1 - a0), d = Math.sign(a1 - a0), R1 = s + 1;
    for (let y = -R1; y <= R1; y++) for (let x = -R1; x <= R1; x++) { const q = Math.hypot(x, y); if (q > R1 || q < s - wd) continue; let t = (Math.atan2(y, x) - a0) * d; while (t < 0) t += PI * 2; if (t > n) continue; const k = t / n, e = (q - s + wd) / (wd + 1), w = Math.sin(e * PI) * .9 + .1; if (w < 1 - k * 1.05) continue; const m = ((x + y) & 1); if (k < .38 && m) continue; P.set(g[0] + x, g[1] + y, r, k > .86 && e > .35 ? 4 : k > .6 ? 3 : k > .32 ? 2 : 1, 1); }
  };
  /* 火の粉と土煙。L は [x, y, 大きさ, 色, 段] */
  const bits = (P, L, D = {}) => { P.part(); for (const [x, y, r, c, i] of L) if (r < 1) P.set(x, y, (c === 'sp' ? D.sp || C.hot : C[c]), i, 1); else P.limb(x, y, r, x, y, r, (c === 'sp' ? D.sp || C.hot : C[c]), i); };
  /* 目もと。左上の角が (-8, -10)。n ふだん、b まばたき、a 気合い、x 痛がる、t つらい */
  const FACE = {
    n: ['..........', 'ee..eeee..', 'ew..eeww..', 'xw..xyww..', '..........'],
    b: ['..........', '..........', '..........', 'ee..eeee..', '..........'],
    a: ['.......ee.', 'ee..eeee..', 'ew..eeww..', 'xw..xyw...', '..........'],
    x: ['..........', 'e....ee...', '.e.ee.....', 'e....ee...', '..........'],
    t: ['..zzz.....', '..........', 'ee..eeee..', 'xw..xyww..', '..........'],
    d: ['..........', '..........', '..........', 'ee..eeee..', '..........']
  };
  const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const RP = r => typeof r === 'string' ? C[r] : r;
  /* 突きや射撃の線。先から後ろへ流れる */
  const streak = (P, k, X, D) => { const r = RP(D.sr) || C.cloth, a = k.nw ? PI : k.a, p = k.nw ? (D.wf && k.aF != null ? X.fh : X.nh) : [k.g[0] + Math.cos(a) * k.s, k.g[1] + Math.sin(a) * k.s], n = 16 + k.st * 6; P.part(); for (const [v, u0, l] of [[-4, 4, n - 6], [0, -8, n], [4, 6, n - 8]]) for (let i = 0; i < l; i++) { const u = (D.wf && k.nw ? -10 : 2) - u0 + 8 + i, x = p[0] - Math.cos(a) * u - Math.sin(a) * v, y = p[1] - Math.sin(a) * u + Math.cos(a) * v; if (i > l * .5 && i & 1) continue; const q = P.at(x, y); if (!q) P.set(x, y, r, i < l * .3 ? 4 : i < l * .6 ? 3 : 2, 1); } };
  /* =====================================================================
     1コマを描く。
     k 姿勢: hip 腰, ch 首の付け根, hd 頭のずれ, f 顔, fN/fF 足, lN/lF 走る足, g/a/s 手前の手と武器の向き・長さ, t 奥の手の柄の上での位置, hN/hF 手だけ別に置く時,
       aF 奥の手の武器の向き, z 武器の重なり(0一番奥 1胴の前 2頭の前), r 肩のひねり, tw 布のなびき, hot 光り方, sm 残像, b 粒, ic 顔だけ
     D 見た目: c 色(leg shoe cuff top skin hand), body 体格, head/map/face, wp 手前の武器, wf 奥の武器, back 背中, wear 服, neck 首まわり, hat かぶり物, front 一番手前
     ===================================================================== */
  const draw = (D, k) => {
    const P = new Pix(); if (D.mech) { D.mech(P, k.m, k); if (k.b && !k.ic) bits(P, k.b, D); return P.bake(); } const B = { ch: 6.4, hp: 5.6, sx: 5.5, up: 3.2, lo: 2.5, th: 4, cf: 4.2, slv: .3, ...D.body }, c = D.c, [hx0, hy] = k.hip, [cx, cy] = k.ch, h = k.hd || [0, 0], q0 = Math.cos(k.a), q1 = Math.sin(k.a), nh = k.hN || k.g, fh = k.hF || [k.g[0] + q0 * k.t, k.g[1] + q1 * k.t], tw = k.tw || 0, rt = k.r || 0;
    const sN = [cx + B.sx - rt, cy + 5], sF = [cx - B.sx + .5 + rt, cy + 5], eN = bend(sN, nh, 8.5, 8.5, k.bN || 1), eF = bend(sF, fh, 8.5, 8.5, k.bF || 1), hand = c.hand || c.skin, two = !k.hF, bt = k.lN ? hy + 8 : Math.max(k.fN[1], k.fF[1]) - 10;
    const X = { P, k, D, B, hx: hx0, hy, cx, cy, tw, bt, sw: k.ap || 0, nh, fh, sN, sF, eN, eF, C }, wp = () => D.wp && !k.nw && D.wp(P, k.g, k.a, k.s, k.hot, X);
    if (!k.ic) {
      if (k.sm) smear(P, k.sc || k.g, k.sm[0], k.sm[1], k.sR || k.s, RP(k.sr === 'own' ? D.sk || D.sr : k.sr || D.sr) || C.cloth, k.sw); if (k.z === 0) wp(); D.back && D.back(X);
      /* 奥の腕と、奥の手の武器 */
      if (D.wf && k.aF != null) D.wf(P, fh, k.aF, X); P.part().limb(sF[0], sF[1], B.up - .6, eF[0], eF[1], B.up - 1, c.slv || c.skin, -1).limb(eF[0], eF[1], B.lo - .4, fh[0], fh[1], B.lo - .6, c.arm || c.skin, -1); if (!two) fist(P, mix(eF, fh, .5), fh, k.aF, -1, hand);
      /* 脚。立つ脚は足の裏を地面に付け、走る脚は足首を軸に靴を回す */
      const leg = (f, ox, o, q) => {
        const a = [hx0 + ox, hy]; if (q) return stride(a, q, o); const n = bend(a, [f[0] + .5, f[1] - 4], 8.5, 8.5, k.kn || 1); n[1] = Math.min(n[1], -4.2); P.part().limb(a[0], a[1], B.th, n[0], n[1], B.cf, c.leg, o).limb(n[0], n[1], B.cf, f[0] + 1, f[1] - 5, B.cf - 1.2, c.shin || c.leg, o);
        if (!D.bare) P.line(n[0] + 1, n[1] + 3, n[0] - 2, n[1] + 4, c.shin || c.leg, 1).line(n[0] + 2, n[1], n[0], n[1] + 1, c.leg, 1); P.part().limb(f[0] + 1, f[1] - 3, 2.2, f[0] - 2, f[1] - 1.4, 1.6, c.shoe, o).line(f[0] - 4, f[1], f[0] + 3, f[1], c.shoe, 0); if (c.cuff) P.line(f[0] - 1, f[1] - 4, f[0] + 3, f[1] - 4, c.cuff, 2 + o);
      };
      const stride = (a, [x, y, t], o) => {
        const n = bend(a, [x, y], 8.5, 8.5, k.kn || 1), u = Math.cos(t), z = Math.sin(t), at = (m, v) => [x - m * u + v * z, y + m * z + v * u]; P.part().limb(a[0], a[1], B.th + .1, n[0], n[1], B.cf - .4, c.leg, o).limb(n[0], n[1], B.cf - .5, x + (n[0] - x) * .15, y + (n[1] - y) * .15, B.cf - 1.6, c.shin || c.leg, o); if (!D.bare) P.line(n[0] + 2, n[1] + 1, n[0], n[1] + 2, c.leg, 1);
        const e = at(-1.4, 1.2), m = at(3, 2.3), b0 = at(-3, 3.6), b1 = at(4.4, 3.6), r0 = at(-2.2, -.6), r1 = at(2, -.6); P.part().limb(e[0], e[1], 2.3, m[0], m[1], 1.7, c.shoe, o).line(b0[0], b0[1], b1[0], b1[1], c.shoe, 0); if (c.cuff) P.line(r0[0], r0[1], r1[0], r1[1], c.cuff, 2 + o);
      }, ox = k.lN ? 1 : 3;
      if (!D.noleg) { leg(k.fF, -ox, -1, k.lF); leg(k.fN, ox, 0, k.lN); }
    }
    P.part().limb(hx0, hy - 1, B.hp, cx, cy + 5, B.ch, c.top); D.wear && D.wear(X); P.part().limb(cx - 1, cy, 2.6, cx - 1, cy + 3, 2.6, c.skin, -1); D.neck && D.neck(X); if (k.z === 1 && !k.ic) wp();
    /* 頭 */
    const x = X.x = Math.round(cx + h[0]), y = X.y = Math.round(cy + h[1]) + 1, [ax, ay] = D.at || [-10, -16]; D.hair && D.hair(X); P.part().grid(D.head, x + ax, y + ay, D.map); if (k.mk !== 2) P.grid((D.face || FACE)[k.f || 'n'] || FACE.n, x - 7, y - 9, D.map); D.hat && D.hat(X); if (k.ic) return P.bake();
    if (k.z === 2) wp(); if (k.z && two && D.wp && !k.nw) fist(P, mix(eF, fh, .72), fh, k.a, -1, hand); D.front && D.front(X);
    /* 手前の腕 */
    const e = B.slv; P.part().limb(sN[0], sN[1], B.up, eN[0], eN[1], B.up - .6, c.slv || c.skin).limb(sN[0], sN[1], B.up + .4, sN[0] + (eN[0] - sN[0]) * e, sN[1] + (eN[1] - sN[1]) * e, B.up + .2, c.cap || c.top).part().limb(eN[0], eN[1], B.lo, nh[0], nh[1], B.lo - .4, c.arm || c.skin); if (k.z === 3) wp(); fist(P, mix(eN, nh, .66), nh, k.hN ? null : k.a, 0, hand); D.over && D.over(X);
    if (k.st) streak(P, k, X, D); if (k.b) bits(P, k.b, D); return P.bake();
  };
  const A = Math.PI / 180, dy = (p, n) => p && [p[0], p[1] + n];
  /* =====================================================================
     武器の型ごとの動き。MOVE[型](直し) が {POSE, SEQ} を返す。直しの i は待機、u は必殺の1コマ目に重ねる本人の癖
     ===================================================================== */
  /* 走り。着地 → 踏みしめ → 蹴り出し → 巻き上げ → 引きつけ → 振り出し。奥の腕は奥の脚と逆に振る */
  const LEG = [[-10, -5, -.35], [1, -4, 0], [10, -7, .75], [12, -13, 1.35], [3, -12, .8], [-10, -10, .05]], ARM = [[-17, -25], [-14, -20], [-8, -16], [-2, -17], [-7, -16], [-14, -21]], TR = [1.5, .8, -.6, -1.5, -.8, .6];
  const runs = f => [0, 1, 2, 3, 4, 5].map(i => { const b = [0, 1, -2][i % 3], l = j => { const q = LEG[j % 6]; return [q[0] + 1, q[1] + (b < 0 ? -1 : 0), q[2]]; }, w = [1, 2, 0][i % 3]; return { hip: [1, -18 + b], ch: [-5, -31 + b], hd: [-1, 0], f: 'a', fN: [0, 0], fF: [0, 0], lN: l(i), lF: l(i + 3), z: 1, hot: 1, tw: 8 + w * 2, ap: 1 + w, r: -TR[i], bN: -1, bF: -1, hF: dy(ARM[i], b), ...f(i, b, [-2, 0, 1][i % 3], TR[i]) }; });
  /* 息づかい。胸が1ドット沈み、手と武器も一緒に下がる */
  const idles = I => { const d = { ch: dy(I.ch, 1), g: dy(I.g, 1), hN: dy(I.hN, 1), hF: dy(I.hF, 1) }; return [I, { ...I, tw: 1 }, { ...I, ...d, hF: I.hF, hd: [0, -1], tw: 2 }, { ...I, ...d, tw: 3 }, { ...I, ...d, tw: 2, hot: (I.hot || 0) * 1.2 }, { ...I, f: 'b', tw: 1 }]; };
  const SQ = {
    idle: { q: [[0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [1, .14], [0, .5], [1, .14], [2, .14], [3, .4], [4, .14], [5, .12]], loop: 1 }, run: { q: [0, 1, 2, 3, 4, 5].map(i => [i, .075]), loop: 1 }, weak: { q: [[0, .42], [1, .3], [2, .42], [3, .3]], loop: 1 },
    hurt: { q: [[0, .13], [1, .14]] }, down: { q: [[0, .16], [1, .22], [2, 9]] }, cut: { q: [[0, .14], [1, .06], [2, .16], [3, .6]] }
  };
  const red = o => ({ ...o, sr: 'own' });
  /* 武器を下ろして片膝をつく。O は武器の置き方 */
  const kneel = (I, O) => [0, 1, 1, 0].map((b, i) => ({ ...I, hip: [4, -11], ch: [-2, -24 + b], hd: [-2, 2], f: 't', fN: [13, 0], fF: [-6, 0], z: 1, bN: -1, bF: -1, r: 0, hN: null, hF: null, hot: i > 1 ? .2 : .6, tw: 1, ...O(b, 0) }));
  const fall = (I, O) => [{ ...I, hip: [5, -15], ch: [7, -28], hd: [2, 1], f: 'x', g: [I.g[0] + 9, I.g[1] + 5], hF: [-7, -26], bF: -1, tw: -5, hot: .4 }, { ...kneel(I, O)[0], f: 'x', hot: .2 }, { ...I, hip: [6, -9], ch: [-4, -18], hd: [-3, 4], f: 'd', mk: 2, fN: [14, 0], fF: [-5, 0], z: 1, bN: -1, bF: -1, r: 0, hN: null, hF: null, hot: .1, tw: 1, ...O(1, 1) }];
  const hurts = (I, o1 = {}, o2 = {}) => [{ ...I, hip: [4, -17], ch: [7, -30], hd: [2, 1], f: 'x', fF: [-7, -1], g: [I.g[0] + 8, I.g[1] + 2], hF: I.hF && [-8, -29], bF: -1, tw: -5, hot: .6, ...o1 }, { ...I, hip: [3, -17], ch: [3, -31], hd: [1, 1], f: 'x', g: [I.g[0] + 4, I.g[1] + 2], hF: I.hF && [-9, -21], bF: -1, tw: -2, hot: .8, ...o2 }];

  const MOVE = {
    /* 大槌。肩に担ぎ、両手で叩きつける。握る所から頭まで37、両手の間9 */
    hammer: (o = {}) => {
      const S0 = (o.i && o.i.s) || 37, I = { hip: [1, -19], ch: [-1, -33], fN: [9, 0], fF: [-8, 0], s: S0, hot: 1, g: [-7, -24], a: -36 * A, t: 0, z: 1, bN: -1, hF: [-14, -16], bF: -1, ...o.i }, D2 = { hF: null, s: S0, t: 9, r: 0 };
      const back = { ...I, ...D2, hip: [3, -16], ch: [4, -30], hd: [-1, 0], f: 'a', fN: [11, 0], g: [2, -22], a: -26 * A, t: 7, r: -2 }, deep = { ...back, hip: [5, -14], ch: [7, -28], fN: [12, 0], g: [9, -23], a: -8 * A, r: -2.5, tw: -1 }, low = { ...deep, hip: [6, -13], ch: [8, -27], hd: [-1, 1], g: [10, -21], a: 2 * A };
      const top = { ...I, ...D2, hip: [1, -20], ch: [0, -34], f: 'a', fN: [10, 0], fF: [-13, -3], g: [4, -42], a: -72 * A, bN: 1, bF: 1, tw: 5, sm: [-10 * A, -72 * A], sc: [3, -36] }, mid = { ...I, ...D2, hip: [-3, -18], ch: [-6, -32], hd: [-1, 0], f: 'a', fN: [10, 0], fF: [-15, -1], g: [-15, -36], a: -148 * A, z: 2, bN: 1, bF: 1, tw: 9, sm: [-60 * A, -148 * A], sc: [-10, -34] };
      const land = { ...I, ...D2, hip: [-4, -14], ch: [-9, -27], hd: [-1, 1], f: 'a', fN: [11, 0], fF: [-16, 0], g: [-15, -17], a: -198 * A, z: 2, tw: 12, r: 1.5 }, hit = { ...land, sm: [-112 * A, -196 * A], sc: [-13, -26] }, sink = { ...land, hip: [-4, -13], ch: [-9, -26], g: [-15, -16], a: -199 * A, tw: 5 }, rise = { ...land, hip: [-2, -16], ch: [-5, -30], hd: [0, 0], fF: [-13, 0], g: [-11, -20], a: -186 * A, tw: 2, r: 1 };
      const rest = { ...I, ...D2, hip: [1, -18], ch: [0, -32], g: [-4, -24], a: -42 * A, t: 7, tw: -1 }, ready = { ...I, ...D2, hip: [2, -18], ch: [1, -32], f: 'a', g: [-5, -23], a: -36 * A, t: 7 };
      const cane = (b, d) => d ? { g: [-19, -14], a: 90 * A, s: 13, t: 0, hN: [-2, -3], hF: [-19, -14] } : { g: [-19, -20 + b], a: 90 * A, s: 19 - b, t: 0, hN: [1, -10 + b], hF: [-19, -20 + b] };
      return { POSE: {
        idle: idles(I), run: runs((i, b, lag, tr) => ({ s: S0, g: [-11 - tr * .6, -21 + b], a: (-37 + lag * 2) * A, t: 0 })),
        atk: [ready, back, { ...back, hip: [4, -15], ch: [5, -29], g: [5, -22], a: -18 * A, r: -2.5 }, top, mid, hit, sink, rise, rest],
        sk: [ready, { ...deep, hot: 1.2 }, { ...low, hot: 1.6, b: [[36, -26, .5, 'sp', 3], [43, -20, .5, 'sp', 2], [31, -31, .5, 'sp', 4]] }, red({ ...top, hot: 2 }), red({ ...mid, hot: 2 }), red({ ...hit, hot: 2, b: [[-58, -12, 1.4, 'sp', 1], [-55, -21, .5, 'sp', 4], [-37, -20, .5, 'sp', 4], [-60, -25, .5, 'sp', 3], [-34, -1, 1.6, 'cloth', -1], [-30, -2, 2, 'cloth', 0], [-60, -1, 1.6, 'cloth', -1]] }), { ...sink, hot: 1.6, b: [[-60, -21, .5, 'sp', 3], [-52, -29, .5, 'sp', 3], [-35, -25, .5, 'sp', 2]] }, { ...rise, hot: 1.2 }, rest],
        ult: [{ ...I, hF: [-13, -41], f: 'a' }, { ...I, hF: [-14, -39], mk: 1, f: 'a' }, { ...I, hF: [-13, -33], mk: 2, hot: 1.2 }, { ...I, mk: 2, hip: [1, -18], ch: [-1, -32], hot: 1.6 },
          { ...ready, mk: 2, hot: 1.6 }, { ...deep, mk: 2, hot: 1.8 }, { ...low, mk: 2, hot: 2, tw: 3, b: [[44, -44, 1.4, 'sp', 1], [38, -48, .5, 'sp', 4], [48, -30, .5, 'sp', 3]] }, red({ ...top, mk: 2, hot: 2 }), red({ ...mid, mk: 2, hot: 2 }),
          red({ ...hit, mk: 2, hot: 2, tw: 15, b: [[-58, -14, 2.2, 'sp', 1], [-52, -28, 1.4, 'sp', 1], [-40, -24, .5, 'sp', 4], [-60, -32, .5, 'sp', 4], [-46, -36, .5, 'sp', 3], [-34, -1, 2, 'cloth', -1], [-29, -3, 2.6, 'cloth', 0], [-25, -1, 1.4, 'cloth', -1], [-60, -1, 1.8, 'cloth', -1]] }), { ...sink, mk: 2, hot: 2, tw: 8, b: [[-56, -31, 1.4, 'sp', 1], [-46, -39, .5, 'sp', 3], [-60, -23, .5, 'sp', 3], [-36, -31, .5, 'sp', 2]] }, { ...rise, mk: 2, hot: 1.6 }, { ...rest, mk: 1, hot: 1.2 }],
        hurt: hurts(I), weak: kneel(I, cane), down: fall(I, cane)
      }, SEQ: { ...SQ, atk: { q: [[0, .06], [1, .07], [2, .13], [3, .05], [4, .05], [5, .09], [6, .18], [7, .09], [8, .08]], hit: 5 }, sk: { q: [[0, .07], [1, .08], [2, .18], [3, .05], [4, .05], [5, .1], [6, .24], [7, .1], [8, .08]], hit: 5 }, ult: { q: [[4, .08], [5, .08], [6, .2], [7, .05], [8, .05], [9, .14], [10, .3], [11, .1], [12, .1]], hit: 5 } } };
    },
    /* 大盾。g が盾の右の縁を持つ手、a は盾の傾き。盾は体の前に立てて置く */
    shield: (o = {}) => {
      const I = { hip: [3, -19], ch: [2, -33], fN: [11, 0], fF: [-5, 0], s: 0, g: [-10, -20], a: 0, t: 0, z: 3, bN: -1, hF: [-14, -23], bF: -1, hot: 0, ...o.i };
      const pull = { ...I, hip: [6, -17], ch: [7, -31], f: 'a', fN: [14, 0], fF: [-4, 0], g: [-3, -21], hF: [-7, -24], a: 6 * A, r: -2, tw: -1 }, bash = { ...I, hip: [-4, -16], ch: [-7, -29], hd: [-1, 0], f: 'a', fN: [12, 0], fF: [-14, 0], g: [-20, -22], hF: [-24, -25], a: -9 * A, r: 2, tw: 10 }, back = { ...I, hip: [0, -18], ch: [-2, -32], fF: [-9, 0], g: [-12, -21], hF: [-16, -24], a: -3 * A, tw: 3 };
      const lift = { ...I, hip: [4, -19], ch: [4, -33], f: 'a', g: [-5, -31], hF: [-9, -34], a: 6 * A, bN: -1, tw: 1 }, slam = { ...I, hip: [-3, -14], ch: [-5, -27], hd: [-1, 1], f: 'a', fN: [11, 0], fF: [-12, 0], g: [-17, -20], hF: [-21, -23], a: 0, tw: 9, b: [[-34, -1, 2, 'cloth', -1], [-39, -2, 1.4, 'cloth', 0], [-12, -1, 1.8, 'cloth', -1], [-31, -4, 1.2, 'cloth', 0]] };
      const lay = (b, d) => d ? { g: [-14, -13], a: -58 * A, z: 1, hF: [-18, -10] } : { g: [-10, -18 + b], a: -4 * A, z: 3, hF: [-14, -20 + b] };
      return { POSE: {
        idle: idles(I), run: runs((i, b, lag, tr) => ({ s: 0, g: [-16 - tr * .5, -22 + b], hF: [-20, -25 + b], a: (-6 + lag * 2) * A, t: 0, z: 3 })), atk: [{ ...pull, g: [-3, -22], hF: [-7, -25], ch: [5, -32] }, pull, { ...bash, hip: [0, -17], ch: [-2, -30], g: [-12, -22], hF: [-16, -25] }, bash, { ...bash, tw: 4 }, back],
        sk: [pull, lift, { ...lift, ch: [4, -34], g: [-5, -33], hF: [-9, -36] }, slam, { ...slam, b: null, tw: 4 }, back], ult: [{ ...pull, f: 'a' }, lift, slam, { ...slam, b: null, tw: 3 }, pull, lift, { ...lift, ch: [4, -34], g: [-5, -34], hF: [-9, -37], hot: 1 }, { ...slam, hot: 1 }, { ...slam, hot: 1, b: null, tw: 4 }, back],
        hurt: hurts(I, { a: 9 * A, hF: [-4, -22] }, { a: 4 * A, hF: [-7, -22] }), weak: kneel(I, lay), down: fall(I, lay).map((k, i) => i ? k : { ...k, a: 10 * A, hF: [-3, -20] })
      }, SEQ: { ...SQ, atk: { q: [[0, .07], [1, .14], [2, .05], [3, .1], [4, .12], [5, .1]], hit: 3 }, sk: { q: [[0, .07], [1, .08], [2, .16], [3, .1], [4, .2], [5, .1]], hit: 3 }, ult: { q: [[4, .1], [5, .1], [6, .2], [7, .12], [8, .34], [9, .12]], hit: 3 } } };
    },
    /* 杖。手前の手で杖を立てて持ち、掲げてから前へ振る */
    staff: (o = {}) => {
      const I = { hip: [1, -19], ch: [0, -33], fN: [7, 0], fF: [-6, 0], s: 25, g: [-9, -20], a: -98 * A, t: 0, z: 2, bN: -1, hF: [-12, -15], bF: -1, hot: 0, ...o.i };
      const up1 = { ...I, f: 'a', hip: [2, -18], ch: [2, -32], g: [-9, -26], a: -88 * A, r: -1.5 }, up2 = { ...I, hip: [2, -20], ch: [1, -34], f: 'a', g: [-12, -34], a: -93 * A, hF: [-13, -20], r: -1, tw: 3, hot: 1 }, cast = { ...I, hip: [-1, -18], ch: [-3, -32], f: 'a', fN: [9, 0], fF: [-11, 0], g: [-18, -28], a: -158 * A, hF: [-5, -18], r: 2, tw: 8, hot: 1 };
      const lean = (b, d) => d ? { g: [-14, -4], a: 176 * A, z: 1, hF: [-9, -3] } : { g: [-14, -19 + b], a: -90 * A, z: 2, hF: [-12, -8 + b] };
      return { POSE: {
        idle: idles(I), run: runs((i, b, lag, tr) => ({ hot: 0, s: 25, g: [-12 - tr, -20 + b], a: (-118 + lag * 3) * A, t: 0, z: 2 })), atk: [up1, { ...up2, hip: [2, -19], ch: [1, -33], g: [-10, -31], a: -78 * A }, { ...cast, sm: [-80 * A, -156 * A], sc: [-12, -30], sR: 30, sw: 9 }, { ...cast, hot: .5, tw: 4 }, { ...I, g: [-12, -23], a: -120 * A }],
        sk: [up1, up2, { ...up2, hd: [0, -1], tw: 5, hot: 2 }, { ...up2, tw: 4, hot: 2, hF: [-17, -25] }, { ...up1, hot: .5 }], ult: [up1, up2, { ...up2, hot: 2, hF: [-17, -25] }, { ...up2, hot: 2, hF: [-17, -27], hd: [0, -1], tw: 5 }, up1, up2, { ...up2, hd: [0, -1], hot: 2, tw: 5 }, { ...up2, hip: [2, -21], ch: [1, -35], g: [-12, -36], hF: [-16, -30], hot: 2, tw: 8 }, { ...up2, hF: [-17, -25], hot: 1, tw: 4 }, { ...up1, hot: .5 }],
        hurt: hurts(I, { a: -134 * A }, { a: -112 * A }), weak: kneel(I, lean), down: fall(I, lean)
      }, SEQ: { ...SQ, atk: { q: [[0, .07], [1, .12], [2, .07], [3, .16], [4, .09]], hit: 2 }, sk: { q: [[0, .08], [1, .1], [2, .12], [3, .26], [4, .1]], hit: 3 }, ult: { q: [[4, .08], [5, .1], [6, .16], [7, .3], [8, .14], [9, .1]], hit: 3 } } };
    },
    /* 両手の短い刃物。低く構え、跳び込んで2回斬る */
    twin: (o = {}) => {
      const I = { hip: [2, -16], ch: [-3, -30], fN: [10, 0], fF: [-9, 0], s: 13, g: [-7, -12], a: -186 * A, t: 0, z: 2, bN: -1, hF: [-17, -29], aF: -104 * A, bF: -1, hot: 0, ...o.i };
      const coil = { ...I, hip: [5, -13], ch: [3, -26], hd: [-2, 1], f: 'a', fN: [13, 0], fF: [-7, 0], g: [15, -21], a: -28 * A, z: 1, hF: [-8, -20], aF: -60 * A, r: -2.5, tw: 1 }, sl1 = { ...I, hip: [-3, -16], ch: [-8, -28], hd: [-1, 0], f: 'a', fN: [13, -1], fF: [-14, 0], g: [-24, -24], a: 168 * A, hF: [2, -18], aF: 10 * A, r: 2.5, tw: 11, sm: [-70 * A, -182 * A], sc: [-7, -24], sR: 29, sw: 9 };
      const sl2 = { ...I, hip: [-4, -15], ch: [-10, -27], hd: [-1, 1], f: 'a', fN: [13, 0], fF: [-15, 0], g: [-3, -13], a: 60 * A, z: 2, hF: [-26, -25], aF: 178 * A, r: -2, tw: 8, sm: [100 * A, 196 * A], sc: [-11, -22], sR: 28, sw: 9 }, rec = { ...I, hip: [0, -15], ch: [-5, -28], fF: [-11, 0], tw: 3 };
      const drop = (b, d) => d ? { g: [-12, -2], a: 180 * A, hF: [-17, -3], aF: 160 * A } : { g: [-3, -9 + b], a: -200 * A, hF: [-16, -5], aF: 175 * A };
      const open = { ...I, hip: [2, -18], ch: [0, -32], hd: [-1, 0], f: 'a', fN: [11, 0], fF: [-10, 0], g: [15, -38], a: -52 * A, z: 1, bN: 1, hF: [-17, -39], aF: -112 * A, bF: 1, tw: 2 }, cross = { ...sl2, g: [-20, -14], a: 150 * A, hF: [-24, -27], aF: 200 * A, r: 0, tw: 10, sm: [-60 * A, -205 * A], sc: [-8, -24], sR: 31, sw: 11 };
      return { POSE: {
        idle: idles(I), run: runs((i, b, lag, tr) => ({ hip: [2, -16 + b], ch: [-8, -28 + b], s: 13, g: [6 + tr * 4, -17 + b], a: 24 * A, z: 1, hF: [[-19, -22], [-16, -19], [-9, -16], [-3, -17], [-8, -16], [-16, -19]][i].map((v, j) => v + (j ? b : 0)), aF: -150 * A })), atk: [{ ...coil, hip: [4, -14], ch: [1, -28], g: [9, -19], a: -50 * A }, coil, sl1, sl2, { ...sl2, sm: null, tw: 4 }, rec],
        sk: [{ ...coil, g: [9, -19], a: -50 * A }, coil, sl1, sl2, open, cross, { ...cross, sm: null, tw: 5 }, rec], ult: [{ ...I, f: 'a', g: [-6, -28], a: -140 * A, hF: [-14, -31], aF: -120 * A }, { ...I, f: 'a', g: [-4, -29], a: -112 * A, hF: [-12, -31], aF: -150 * A }, { ...coil, f: 'a' }, { ...coil, f: 'a', tw: 4 }, coil, { ...coil, hip: [6, -12], ch: [4, -25], tw: 4 }, sl1, sl2, open, cross, { ...cross, sm: null, tw: 5 }, rec],
        hurt: hurts(I), weak: kneel(I, drop), down: fall(I, drop)
      }, SEQ: { ...SQ, atk: { q: [[0, .06], [1, .1], [2, .08], [3, .08], [4, .13], [5, .09]], hit: 2 }, sk: { q: [[0, .06], [1, .12], [2, .08], [3, .08], [4, .09], [5, .08], [6, .18], [7, .1]], hit: 2 }, ult: { q: [[4, .08], [5, .14], [6, .08], [7, .08], [8, .12], [9, .08], [10, .28], [11, .12]], hit: 5 } } };
    }
  };
  /* ここから下は、初期の4人の後に足した型 */
  const mk2 = (POSE, SEQ) => ({ POSE, SEQ: { ...SQ, ...SEQ } }), q_ = L => L.map((t, i) => [i, t]), qU = (L, h) => ({ q: L.map((t, i) => [i + 4, t]), hit: h }), dn = (o, u) => ({ ...o, ...u });
  /* 必殺の大写し4コマ。待機から決めの姿勢 o.u へ */
  const cutP = (I, U) => [{ ...I, f: 'a' }, { ...I, ...U, f: 'a', tw: 5 }, { ...I, ...U, f: 'a', tw: 3, hot: 1.4 }, { ...I, ...U, f: 'a', tw: 1, hot: 1.8 }];
  Object.assign(MOVE, {
    /* 片手の武器。奥の手は空くか、小物を持つ */
    sword: (o = {}) => {
      const s = o.s || 26, I = { hip: [1, -19], ch: [-1, -33], fN: [9, 0], fF: [-8, 0], s, g: [-9, -19], a: -148 * A, t: 0, z: 3, bN: -1, hF: [-11, -17], aF: -90 * A, bF: -1, hot: 0, ...o.i }, w = { sR: s + 3, sw: 11 };
      const bk = { ...I, hip: [4, -17], ch: [4, -31], f: 'a', fN: [12, 0], g: [13, -28], a: -38 * A, z: 1, r: -2, tw: -1, ...o.b }, up = { ...I, hip: [1, -20], ch: [0, -34], f: 'a', g: [8, -43], a: -72 * A, z: 1, bN: 1, tw: 3 }, hit = { ...I, hip: [-4, -15], ch: [-8, -28], hd: [-1, 1], f: 'a', fN: [12, 0], fF: [-15, 0], g: [-19, -20], a: 158 * A, z: 3, r: 2, tw: 11, sm: [-70 * A, -200 * A], sc: [-10, -27], ...w }, sink = { ...hit, sm: null, a: 146 * A, g: [-18, -18], tw: 5 };
      const rev = { ...I, hip: [-3, -17], ch: [-7, -31], f: 'a', fN: [12, 0], fF: [-13, 0], g: [-10, -39], a: -112 * A, z: 3, bN: 1, r: -1, tw: 9, sm: [130 * A, 246 * A], sc: [-11, -27], ...w }, rs = { ...I, hip: [0, -18], ch: [-3, -31], tw: 3 };
      const lay = (b, d) => d ? { g: [-13, -2], a: 178 * A, z: 1, hF: [-9, -3] } : { g: [-10, -14 + b], a: 100 * A, s: 13, z: 3, hF: [-12, -6] };
      return mk2({ idle: idles(I), run: runs((i, b, l, t) => ({ s, g: [8 + t * 2, -20 + b], a: ((s > 26 ? -42 : 28) + l * 3) * A, t: 0, z: 1, hF: [[-19, -24], [-15, -20], [-9, -17], [-3, -18], [-8, -17], [-15, -21]][i].map((v, j) => v + (j ? b : 0)) })), atk: [bk, up, hit, sink, rs], sk: [bk, up, hit, sink, rev, { ...rev, sm: null, tw: 5 }, rs], ult: [...cutP(I, { g: [-6, -44], a: -92 * A, bN: 1, z: 1, ...o.u }), bk, { ...bk, hip: [5, -15], ch: [6, -29], hot: 1.6 }, up, hit, rev, { ...up, hot: 2 }, { ...hit, sR: s + 6, sw: 15, hot: 2 }, { ...sink, hot: 2, tw: 8 }, rs], hurt: hurts(I), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.12, .06, .09, .15, .09]), hit: 2 }, sk: { q: q_([.12, .06, .09, .08, .09, .16, .09]), hit: 2 }, ult: qU([.1, .14, .06, .08, .09, .1, .11, .3, .12], 6) });
    },
    /* 槍や棹。両手で突く */
    spear: (o = {}) => {
      const s = o.s || 30, I = { hip: [1, -19], ch: [-1, -33], fN: [9, 0], fF: [-8, 0], s, g: [-9, -21], a: -97 * A, t: 0, z: 2, bN: -1, hF: [-12, -14], bF: -1, hot: 0, ...o.i }, T2 = { hF: null, t: 13, s: s - 4 };
      const lv = { ...I, ...T2, hip: [2, -17], ch: [0, -31], f: 'a', g: [2, -21], a: -174 * A, z: 2 }, pull = { ...lv, hip: [6, -15], ch: [6, -29], fN: [13, 0], g: [12, -22], a: -177 * A, r: -2, tw: -1 }, thr = { ...lv, hip: [-5, -15], ch: [-9, -28], hd: [-1, 0], fN: [12, 0], fF: [-17, 0], g: [-10, -23], a: -179 * A, r: 2, tw: 12, st: 1 }, th2 = { ...thr, st: 0, tw: 6 };
      const wind = { ...I, ...T2, hip: [3, -19], ch: [3, -33], f: 'a', g: [10, -31], a: -52 * A, z: 1, bN: 1, tw: 2 }, sw = { ...I, ...T2, hip: [-4, -15], ch: [-8, -28], f: 'a', fN: [12, 0], fF: [-15, 0], g: [-6, -17], a: 164 * A, tw: 11, sm: [-60 * A, -196 * A], sc: [-9, -22], sR: s + 2, sw: 11 }, rs = { ...lv, tw: 2 };
      const lay = (b, d) => d ? { g: [-12, -2], a: 178 * A, z: 1, hF: [-17, -2] } : { g: [-12, -20 + b], a: -88 * A, z: 2, hF: [-12, -10 + b] };
      return mk2({ idle: idles(I), run: runs((i, b, l, t) => ({ s: s - 6, g: [2 - t, -20 + b], a: (-164 + l * 2) * A, t: 11, hF: null, z: 2 })), atk: [lv, pull, thr, th2, rs], sk: [lv, wind, sw, { ...sw, sm: null, tw: 5 }, pull, thr, th2, rs], ult: [...cutP(I, { ...T2, g: [3, -34], a: -128 * A, bN: 1, ...o.u }), wind, { ...wind, hot: 1.6 }, sw, pull, thr, pull, { ...thr, hot: 2, st: 2 }, { ...th2, hot: 2 }, rs], hurt: hurts(I), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.06, .13, .1, .13, .09]), hit: 2 }, sk: { q: q_([.05, .12, .09, .08, .08, .1, .13, .09]), hit: 2 }, ult: qU([.08, .12, .09, .08, .09, .08, .12, .26, .12], 6) });
    },
    /* 弓。奥の手で弓、手前の手で弦を引く */
    bow: (o = {}) => {
      const I = { hip: [1, -19], ch: [1, -33], fN: [9, 0], fF: [-8, 0], s: 0, g: [3, -17], hN: [4, -15], a: 0, t: 0, nw: 1, z: 1, bN: -1, hF: [-14, -19], aF: 160 * A, bF: -1, pl: 0, hot: 0, ...o.i };
      const up = { ...I, hip: [2, -18], ch: [2, -32], f: 'a', fN: [11, 0], hN: [-9, -28], hF: [-18, -29], aF: -179 * A }, draw_ = { ...up, ch: [3, -32], hN: [2, -30], pl: .7, r: -1.5 }, full = { ...draw_, hip: [3, -18], ch: [4, -32], hN: [7, -31], pl: 1, r: -2, hot: 1 }, rel = { ...up, hip: [1, -18], ch: [1, -32], hN: [12, -33], bN: 1, hF: [-19, -30], pl: -.3, r: -2.5, tw: 7, st: 1, hot: .5 }, rs = { ...up, hN: [5, -22], aF: 170 * A, tw: 2 };
      const hi = { hF: [-15, -40], aF: -143 * A, bF: 1 }, hf = { ...full, ...hi, hN: [8, -25], hd: [0, -1] }, hr = { ...rel, ...hi, hN: [13, -25], st: 0 };
      const lay = (b, d) => d ? { hF: [-15, -4], aF: 176 * A, hN: [-7, -3] } : { hF: [-13, -14 + b], aF: 165 * A, hN: [3, -9 + b] };
      return mk2({ idle: idles(I), run: runs((i, b, l, t) => ({ hN: [[8, -22], [7, -20], [2, -17], [-4, -18], [1, -18], [7, -21]][i].map((v, j) => v + (j ? b : 0)), nw: 1, hF: [-15 - t, -21 + b], aF: (158 + l * 2) * A })), atk: [up, draw_, full, rel, rs], sk: [up, draw_, full, { ...full, hot: 1.6 }, rel, { ...rel, tw: 3, st: 0 }, rs], ult: [...cutP(I, { hF: [-17, -31], aF: -170 * A, hN: [6, -31], pl: 1, ...o.u }), { ...up, ...hi }, { ...hf, pl: .7, hN: [3, -28] }, hf, { ...hf, hot: 2 }, { ...hr, hot: 2 }, { ...hr, tw: 3 }, rs], hurt: hurts(I, { hN: [-1, -24] }, { hN: [1, -20] }), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.07, .07, .11, .15, .09]), hit: 3 }, sk: { q: q_([.07, .07, .1, .08, .1, .12, .09]), hit: 4 }, ult: qU([.08, .08, .1, .14, .18, .16, .1], 4) });
    },
    /* 両手で抱える飛び道具 */
    gun: (o = {}) => {
      const s = o.s || 18, tt = o.t || 10, I = { hip: [1, -19], ch: [0, -33], fN: [9, 0], fF: [-8, 0], s, g: [2, -17], a: 158 * A, t: tt, z: 2, bN: -1, bF: -1, hot: 0, ...o.i };
      const aim = { ...I, hip: [2, -17], ch: [1, -31], f: 'a', fN: [12, 0], fF: [-10, 0], g: [3, -23], a: 180 * A, hF: null, t: tt }, load = { ...aim, g: [5, -22], a: 168 * A, hip: [3, -16], ch: [3, -30], tw: 1 }, fire = { ...aim, hip: [4, -16], ch: [5, -30], hd: [1, 0], g: [9, -25], a: -170 * A, hot: 2, fl: 1, tw: 8, r: -2 }, kick = { ...fire, fl: 0, hot: .5, g: [8, -26], a: -160 * A, tw: 4 }, rs = { ...aim, tw: 1 };
      /* 吹き矢は口へ当てる */
      if (o.mouth) [[aim, -9, -29], [load, -8, -29], [fire, -7, -30], [kick, -7, -30], [rs, -9, -29]].forEach(([p, x, y]) => { p.g = [x + p.ch[0] - 1, y + p.ch[1] + 31]; p.a = 180 * A; });
      const lay = (b, d) => d ? { g: [-8, -3], a: 178 * A, z: 1, t: 8 } : { g: [-3, -12 + b], a: 150 * A, z: 2, t: tt };
      return mk2({ idle: idles(I), run: runs((i, b, l, t) => ({ s, g: [3 - t, -19 + b], a: (158 + l * 3) * A, t: tt, hF: null, z: 2 })), atk: [aim, load, fire, kick, rs], sk: [aim, load, { ...load, hot: 1.4 }, fire, kick, fire, kick, rs], ult: [...cutP(I, { g: [3, -27], a: -160 * A, hF: null, ...o.u }), load, { ...load, hot: 1.6 }, fire, kick, fire, kick, { ...fire, fl: 2 }, { ...kick, tw: 6 }, rs], hurt: hurts(I), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.08, .13, .08, .15, .09]), hit: 2 }, sk: { q: q_([.07, .1, .09, .07, .08, .07, .15, .09]), hit: 3 }, ult: qU([.1, .16, .07, .07, .07, .07, .1, .24, .1], 6) });
    },
    /* 素手や籠手。手の先に D.over や D.wf で物を付ける */
    fist: (o = {}) => {
      const I = { hip: [1, -18], ch: [-2, -32], fN: [10, 0], fF: [-9, 0], s: 0, g: [-8, -24], hN: [-9, -24], a: 0, t: 0, z: 1, nw: 1, bN: -1, hF: [-18, -28], bF: -1, hot: 0, ...o.i }, w = { sR: 24, sw: 9 };
      const bk = { ...I, hip: [4, -16], ch: [4, -30], f: 'a', fN: [13, 0], hN: [15, -24], bN: 1, hF: [-9, -27], r: -2.5, tw: -1 }, p1 = { ...I, hip: [-5, -15], ch: [-9, -28], hd: [-1, 0], f: 'a', fN: [12, 0], fF: [-16, 0], hN: [-21, -25], hF: [-9, -20], r: 2.5, tw: 11, st: 1 }, p2 = { ...p1, hN: [6, -21], bN: 1, hF: [-29, -26], r: -2, tw: 8 }, upc = { ...I, hip: [-3, -20], ch: [-6, -34], f: 'a', fN: [11, -1], fF: [-12, 0], hN: [-14, -45], bN: 1, hF: [-8, -23], r: 1, tw: 9, sm: [60 * A, 246 * A], sc: [-7, -28], ...w };
      const hi = { ...I, hip: [1, -20], ch: [1, -34], hd: [0, -1], f: 'a', hN: [0, -48], bN: 1, hF: [-9, -48], bF: 1, tw: 2 }, slam = { ...I, hip: [-4, -13], ch: [-9, -25], hd: [-1, 1], f: 'a', fN: [12, 0], fF: [-15, 0], hN: [-20, -11], hF: [-25, -12], tw: 12, sm: [-88 * A, -200 * A], sc: [-9, -24], ...w, b: [[-35, -1, 2, 'cloth', -1], [-40, -2, 1.4, 'cloth', 0], [-15, -1, 1.6, 'cloth', -1], [-31, -5, 1.2, 'cloth', 0]] }, rs = { ...I, tw: 2 };
      const lay = (b, d) => d ? { hN: [-9, -3], hF: [-15, -2] } : { hN: [6, -14 + b], hF: [-13, -4] };
      return mk2({ idle: idles(I).map((p, i) => i > 1 && i < 5 ? { ...p, hN: dy(I.hN, 1) } : p), run: runs((i, b, l, t) => ({ hN: [[9, -22], [8, -20], [2, -17], [-5, -19], [1, -18], [8, -21]][i].map((v, j) => v + (j ? b : 0)), nw: 1 })), atk: [bk, p1, { ...p1, st: 0, tw: 5 }, rs], sk: [bk, p1, { ...p1, st: 0 }, p2, upc, { ...upc, sm: null, tw: 4 }, rs], ult: [...cutP(I, { hN: [-16, -30], hF: [-22, -32], ...o.u }), bk, p1, p2, hi, { ...hi, hot: 2, hd: [0, -2] }, slam, { ...slam, sm: null, b: null, tw: 5 }, rs], hurt: hurts(I, { hN: [2, -24] }, { hN: [-2, -22] }), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.16, .1, .14, .09]), hit: 1 }, sk: { q: q_([.14, .08, .05, .09, .1, .14, .09]), hit: 1 }, ult: qU([.12, .08, .09, .08, .16, .11, .28, .1], 5) });
    },
    /* 術や投げ物。奥の手に本や道具、手前の手を振る */
    cast: (o = {}) => {
      const I = { hip: [1, -19], ch: [0, -33], fN: [7, 0], fF: [-6, 0], s: 0, g: [3, -17], hN: [5, -17], a: 0, t: 0, nw: 1, z: 1, bN: -1, hF: [-13, -22], aF: -90 * A, bF: -1, hot: 0, ...o.i }, sp = (x, y, n) => [0, 1, 2, 3, 4, 5].slice(0, n || 6).map(i => [x + Math.cos(i * 2.4) * (3 + i), y + Math.sin(i * 2.4) * (2.5 + i * .8), i % 3 ? .5 : 1.3, 'sp', i % 3 ? 4 : 1]);
      const bk = { ...I, hip: [2, -18], ch: [2, -32], f: 'a', hN: [13, -28], bN: 1, r: -2, tw: -1, hot: .6 }, thr = { ...I, hip: [-2, -18], ch: [-4, -31], hd: [-1, 0], f: 'a', fN: [9, 0], fF: [-11, 0], hN: [-19, -28], hF: [-9, -20], r: 2, tw: 9, hot: 1, sm: [-60 * A, -190 * A], sc: [-3, -27], sR: 20, sw: 7, b: sp(-27, -29) }, up = { ...I, hip: [1, -20], ch: [0, -34], hd: [0, -1], f: 'a', hN: [-4, -49], bN: 1, tw: 4, hot: 1.4, b: sp(-4, -58) }, rs = { ...I, tw: 2 };
      const lay = (b, d) => d ? { hN: [-9, -3], hF: [-14, -3], aF: -100 * A } : { hN: [5, -12 + b], hF: [-14, -9 + b] };
      return mk2({ idle: idles(I).map((p, i) => i > 1 && i < 5 ? { ...p, hN: dy(I.hN, 1) } : p), run: runs((i, b, l, t) => ({ hN: [[9, -22], [8, -20], [3, -17], [-3, -19], [2, -18], [8, -21]][i].map((v, j) => v + (j ? b : 0)), nw: 1, hF: [-14 - t, -21 + b], aF: -95 * A })), atk: [bk, thr, { ...thr, sm: null, b: null, tw: 4 }, rs], sk: [bk, { ...up, b: null, hot: .8 }, up, { ...up, tw: 6, b: sp(-5, -59, 4) }, { ...rs, hot: .5 }], ult: [...cutP(I, { hN: [-8, -46], bN: 1, ...o.u }), { ...up, b: null }, up, { ...up, tw: 6, hot: 2 }, bk, { ...thr, hot: 2 }, { ...thr, sm: null, tw: 4, hot: 2 }, rs], hurt: hurts(I, { hN: [1, -26] }, { hN: [2, -20] }), weak: kneel(I, lay), down: fall(I, lay) },
        { atk: { q: q_([.16, .1, .15, .09]), hit: 1 }, sk: { q: q_([.09, .09, .12, .2, .1]), hit: 2 }, ult: qU([.1, .12, .16, .1, .12, .24, .1], 4) });
    },
    /* 人の形をしていない機械。m: y 上下, q つぶれ, r 傾き, e 主な道具の伸び, w 道具の角度, x 前後 */
    mech: (o = {}) => {
      const p = (m, e) => ({ ch: [0, -30], hip: [0, -18], m: { y: 0, q: 0, r: 0, e: 0, w: 0, x: 0, ...m }, tw: 0, hot: 0, f: 'n', ...e }), L = [0, 1, 2, 3, 4, 5];
      const bk = p({ x: 5, r: 7, q: 1, w: -35, e: -2 }, { f: 'a', tw: 1 }), hit = p({ x: -9, r: -10, w: 38, e: 9 }, { f: 'a', hot: 1.4, tw: 2 }), h2 = p({ x: -8, r: -7, w: 30, e: 6 }, { f: 'a', hot: .8, tw: 3 }), ch = i => p({ q: 2 - i % 2, y: i % 2, w: -60, e: i }, { f: 'a', hot: 1 + i * .4, tw: i }), rs = p({ x: -2, r: -2, w: 8, e: 2 });
      return mk2({ idle: [p(), p({ y: 0 }, { tw: 1 }), p({ q: 1, w: 3 }, { tw: 2 }), p({ q: 1, w: 4 }, { tw: 3 }), p({ q: 1, w: 3 }, { tw: 2, hot: .3 }), p({}, { f: 'b', tw: 1 })], run: L.map(i => p({ y: [0, 0, -2, -3, -2, 0][i], q: [1, 0, 0, 0, 0, 1][i], r: -6, w: Math.sin(i / 6 * PI * 2) * 10, x: 0 }, { tw: i, go: 1 })), atk: [bk, hit, h2, rs], sk: [bk, ch(0), ch(1), hit, h2, rs], ult: [p({}, { f: 'a' }), ch(0), ch(1), ch(2), ch(1), ch(2), ch(3), hit, h2, hit, h2, rs], hurt: [p({ x: 6, r: 11, q: 1 }, { f: 'x' }), p({ x: 3, r: 5 }, { f: 'x' })], weak: [0, 1, 1, 0].map(i => p({ q: 3 + i, r: 4, w: 20 }, { f: 't', tw: i })), down: [p({ x: 6, r: 10 }, { f: 'x' }), p({ x: 7, r: 16, q: 3 }, { f: 'x' }), p({ x: 4, r: 14, q: 6, w: 40 }, { f: 'd', off: 1 })] },
        { atk: { q: q_([.16, .1, .14, .09]), hit: 1 }, sk: { q: q_([.1, .08, .12, .1, .15, .09]), hit: 3 }, ult: qU([.09, .09, .14, .09, .08, .12, .24, .1], 5) });
    }
  });
  /* 初期の4つの型にも、必殺の決めの姿勢 u を差し込めるようにする */
  for (const k of ['hammer', 'shield', 'staff', 'twin']) { const f = MOVE[k]; MOVE[k] = (o = {}) => { const m = f(o); if (o.u) m.POSE.ult.splice(0, 4, ...cutP({ ...m.POSE.idle[0], ...o.i }, o.u)); return m; }; }
  /* =====================================================================
     作り置き。古い物から捨てる
     ===================================================================== */
  const DASH = .16, WHO = {}, pool = new Map(), MAX = 420, mv = new Map();
  const mo = id => { let m = mv.get(id); if (m) return m; const D = WHO[id]; m = MOVE[D.mv](D.mo); for (const k in m.SEQ) { const s = m.SEQ[k] = { ...m.SEQ[k] }; s.T = s.q.reduce((a, b) => a + b[1], 0); if (s.hit) s.at = s.q.slice(0, s.hit).reduce((a, b) => a + b[1], 0); } mv.set(id, m); return m; };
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
