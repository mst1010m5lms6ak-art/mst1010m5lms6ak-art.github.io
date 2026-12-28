/* 野原の、固い物の立体。岩、石のかたまり、柱、門、石碑、丸太、切り株、立て札、柵、街灯、橋の欄干と杭、階段、大きな木の幹。
   どれも、ドットの絵（field.js の pictures の s で始まる絵）を貼った、本当の箱・多角柱・面を割った岩。1枚の板を立てただけの物（ハリボテ）にしない。
   考え方は「マップの手引き.md」の12章。

   長さの決まり: 1 が 16ドット。貼る絵も、必ず 1 につき 16ドット。大きさを変えても、絵を引き伸ばさない（ドットの大きさがそろう）。
   明るさは、面の向きだけで決める（light）。上が一番明るく、手前と左が中くらい、右が一番暗い。昼も夕方も夜も、光は左の手前から来るので、同じ決め方でよい。
   足元は暗くする（ground）。これが無いと、置いた物が地面から浮いて見える */
var Rittai = (function () {
  'use strict';
  var SUN = [-0.50, 0.72, 0.46], PPU = 16;
  /* build(絵の場所 at, 高さの倍率 tall) → { low, high, works, shown(名前) }
     low は背の低い物、high は背の高い物（人の手前に来たら透かす）。どちらも { list 頂点, z それぞれの奥行き, from 始まりの頂点 }。works は橋と階段 */
  function build(at, tall) {
    var F = Field, out = null, seed = 1;
    function R() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }
    function light(n) { return 0.50 + 0.86 * Math.max(0, n[0] * SUN[0] + n[1] * SUN[1] + n[2] * SUN[2]); }
    function norm(a, b, c) { var u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(n[0], n[1], n[2]) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }
    /* 1.5 より明るい面は、stage.js が「自分で光る窓」として描く。窓（own）でない面は、必ずその手前で止める。止めないと、夜に岩の1面だけが真っ白になる */
    function put(p, u, v, l, own) { out.push(p[0], p[1], p[2], u, v, own ? l : Math.min(1.42, l)); }
    /* 置く場所。返り値は、物の中の座標を野原の座標にする関数 */
    function place(x, z, turn, y) { var c = Math.cos(turn || 0), s = Math.sin(turn || 0), h = y === undefined ? F.height(x, z) : y; return function (a, b, d) { return [x + a * c + d * s, h + b * tall, z - a * s + d * c]; }; }
    /* 四角い面。a 左上 b 右上 c 左下 d 右下。絵は [左, 上, 幅, 高さ] の中から切り取る。k 明るさの倍率、foot 下の端の暗さ */
    function face(a, b, c, d, tex, w, h, k, foot, skip) {
      var n = norm(a, c, b), l, q = at[tex], mw = Math.max(0, q[2] - w * PPU), mh = Math.max(0, q[3] - h * PPU), u = q[0] + Math.floor(R() * mw), v = q[1] + Math.floor(R() * mh), u1 = Math.min(q[0] + q[2], u + w * PPU), v1 = Math.min(q[1] + q[3], v + h * PPU);
      if (n[2] < -0.35 && n[1] < 0.5 && !skip) return; l = light(n) * (k || 1); foot = l * (foot === undefined ? 1 : foot);
      put(a, u, v, l); put(b, u1, v, l); put(c, u, v1, foot); put(c, u, v1, foot); put(b, u1, v, l); put(d, u1, v1, foot);
    }
    /* 箱。P 置く場所、x0〜x1 横、y0〜y1 高さ、z0〜z1 奥行き。o.t 絵、o.top 上の面の絵、o.k 明るさ、o.tip 上の面の縮み（1 で同じ大きさ）、o.foot 足元の暗さ */
    function box(P, x0, x1, y0, y1, z0, z1, o) {
      var t = o.tip === undefined ? 1 : o.tip, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, X0 = mx + (x0 - mx) * t, X1 = mx + (x1 - mx) * t, Z0 = mz + (z0 - mz) * t, Z1 = mz + (z1 - mz) * t, h = (y1 - y0) * tall, foot = o.foot === undefined ? (y0 < 0.05 ? 0.66 : 0.92) : o.foot, e = 1 / 16 / tall, k = o.k || 1;
      if (o.edge !== false && t === 1 && h > 0.3) {      // 角の光。上の縁に、明るい1ドットを通し、下と右の縁は暗くする。積んだ石の継ぎ目が、これで見える
        face(P(x0, y1, z1), P(x1, y1, z1), P(x0, y1 - e, z1), P(x1, y1 - e, z1), o.t, x1 - x0, 1 / 16, k * 1.22);
        face(P(x0, y1 - e, z1), P(x1, y1 - e, z1), P(x0, y0 + e, z1), P(x1, y0 + e, z1), o.front || o.t, x1 - x0, h - 2 / 16, k, foot);
        face(P(x0, y0 + e, z1), P(x1, y0 + e, z1), P(x0, y0, z1), P(x1, y0, z1), o.t, x1 - x0, 1 / 16, k * 0.56); face(P(x1 - 0.07, y1 - e, z1 + 0.004), P(x1, y1 - e, z1 + 0.004), P(x1 - 0.07, y0, z1 + 0.004), P(x1, y0, z1 + 0.004), o.t, 0.07, h, k * 0.68);
      } else face(P(X0, y1, Z1), P(X1, y1, Z1), P(x0, y0, z1), P(x1, y0, z1), o.front || o.t, x1 - x0, h, k, foot);
      face(P(X0, y1, Z0), P(X0, y1, Z1), P(x0, y0, z0), P(x0, y0, z1), o.t, z1 - z0, h, k, foot); face(P(X1, y1, Z1), P(X1, y1, Z0), P(x1, y0, z1), P(x1, y0, z0), o.t, z1 - z0, h, k, foot);
      if (t > 0.02) face(P(X0, y1, Z0), P(X1, y1, Z0), P(X0, y1, Z1), P(X1, y1, Z1), o.top || o.t, (x1 - x0) * t, (z1 - z0) * t, o.topK || k, 1);
    }
    /* 多角柱。rings は下から順の [高さ, 太さ, その輪の上下のゆれ（角ごとの一覧。無くてよい）]。絵は、ぐるりと1周で1枚 */
    function drum(P, rings, n, tex, o) {
      o = o || {}; var q = at[tex], cap = rings[rings.length - 1], turn = o.turn || 0.2, k = o.k || 1; function v(r, i) { var a = i / n * 6.2832 + turn; return P(Math.cos(a) * r[1] * (r[3] ? r[3][i % n] : 1), r[0] + (r[2] ? r[2][i % n] : 0), -Math.sin(a) * r[1] * (r[3] ? r[3][i % n] : 1)); }
      for (var j = 1; j < rings.length; j++) for (var i = 0; i < n; i++) {
        var lo = rings[j - 1], hi = rings[j], a = v(hi, i), b = v(hi, i + 1), c = v(lo, i), d = v(lo, i + 1), N = norm(a, c, b); if (N[2] < -0.45) continue;
        var l = light(N) * k, f = l * (j === 1 && lo[0] < 0.05 && !o.air ? 0.66 : 1), u0 = q[0] + q[2] * i / n, u1 = q[0] + q[2] * (i + 1) / n, v0 = q[1] + Math.max(0, Math.min(q[3], (cap[0] - hi[0]) * tall * PPU)), v1 = q[1] + Math.min(q[3], (cap[0] - lo[0]) * tall * PPU); if (v1 - v0 < 0.5) v1 = Math.min(q[1] + q[3], v0 + 1);
        put(a, u0, v0, l); put(b, u1, v0, l); put(c, u0, v1, f); put(c, u0, v1, f); put(b, u1, v0, l); put(d, u1, v1, f);
      }
      if (o.cap) { var e = at[o.cap], m = P(0, cap[0] + (o.dip || 0), 0), cu = e[0] + e[2] / 2, cv = e[1] + e[3] / 2, s = Math.min(PPU, (e[2] / 2 - 0.5) / cap[1]); for (i = 0; i < n; i++) { var g = i / n * 6.2832 + turn, G = (i + 1) / n * 6.2832 + turn, kk = (o.capK || 1.10) * k; put(m, cu, cv, kk); put(v(cap, i), cu + Math.cos(g) * cap[1] * s, cv - Math.sin(g) * cap[1] * s, kk); put(v(cap, i + 1), cu + Math.cos(G) * cap[1] * s, cv - Math.sin(G) * cap[1] * s, kk); } }
    }
    /* 岩。大きな平らな面だけで出来た塊。3段の輪をでこぼこにして、三角の面ごとに1つの明るさにする。底は地面へ沈める */
    function rock(x, z, w, h, o) {
      o = o || {}; var P = place(x, z, R() * 6.28, o.y), n = w > 3 ? 8 : w > 1.4 ? 7 : 5, r = w / 2, q = at[o.t || 'sRock'], g = at.sMoss, T = [], off = (R() - 0.5) * 0.42, i, j;
      [[-0.22, 1.06, 0.07], [h * 0.50, 0.92, 0.16], [h * 0.88, 0.58, 0.22]].forEach(function (b, k) { var ring = []; for (i = 0; i < n; i++) { var a = (i + (R() - 0.5) * 0.5 + k * 0.4) / n * 6.2832, s = r * b[1] * (1 + (R() - 0.5) * 2 * b[2]); ring.push([Math.cos(a) * s + off * k * r, b[0] + (k ? (R() - 0.5) * h * (k > 1 ? 0.34 : 0.26) : 0), -Math.sin(a) * s * 0.84]); } T.push(ring); });
      var tip = [off * 2.2 * r, h, 0];
      function tri(a, b, c) {
        var A = P(a[0], a[1], a[2]), B = P(b[0], b[1], b[2]), C = P(c[0], c[1], c[2]), N = norm(A, B, C), up = N[1] > 0.80, moss = up && !o.bare && w > 0.9 && R() < 0.55, e = moss ? g : q, s = Math.hypot(N[0], N[2]) || 1, k = 0.96 + R() * 0.12; if (N[2] < -0.5 && !up) return;
        function uv(p) { var u = up ? p[0] - x : ((p[0] - x) * N[2] - (p[2] - z) * N[0]) / s, v = up ? p[2] - z : -(p[1] - A[1]) + 1.2; return [e[0] + Math.max(0, Math.min(e[2], e[2] / 2 + u * PPU)), e[1] + Math.max(0, Math.min(e[3], (up ? e[3] / 2 : 8) + v * PPU))]; }
        [[A, a], [B, b], [C, c]].forEach(function (p) { var t = uv(p[0]); put(p[0], t[0], t[1], light(N) * k * (moss ? 0.92 : 0.36 + 0.52 * light(N)) * (p[1][1] < 0 ? 0.58 : 1)); });
      }
      for (j = 0; j < 2; j++) for (i = 0; i < n; i++) { var a = T[j][i], b = T[j][(i + 1) % n], c = T[j + 1][i], d = T[j + 1][(i + 1) % n]; tri(a, b, c); tri(c, b, d); }
      for (i = 0; i < n; i++) tri(T[2][i], T[2][(i + 1) % n], tip);
    }
    var BROKEN = [0.16, 0.20, 0.10, 0.02, -0.10, -0.16, -0.12, -0.18, -0.04, 0.00, 0.06, 0.12];
    function pillar(x, z, h, whole) {
      var P = place(x, z, 0), n = 12, top = h - (whole ? 0.5 : 0);
      box(P, -0.62, 0.62, 0, 0.24, -0.62, 0.62, { t: 'sStone' }); drum(P, [[0.24, 0.56], [0.36, 0.54], [0.46, 0.44]], n, 'sStone', { air: true });
      if (whole) { drum(P, [[0.46, 0.44], [top, 0.39]], n, 'sFlute', { air: true }); drum(P, [[top, 0.41], [top + 0.10, 0.46], [top + 0.24, 0.54]], n, 'sStone', { air: true }); box(P, -0.62, 0.62, top + 0.24, h, -0.62, 0.62, { t: 'sStone', top: R() < 0.6 ? 'sMoss' : 'sStone', foot: 0.9 }); }
      else { var b = BROKEN.map(function (v, i) { return BROKEN[(i + Math.floor(x)) % 12] * 1.25; }); drum(P, [[0.46, 0.44], [top, 0.40, b]], n, 'sFlute', { air: true, cap: 'sStone', dip: -0.05, capK: 0.92 }); }
    }
    /* 四角い石を積む。1つずつ別の箱にするので、欠けも、ずれも、そのまま形になる */
    function stone(P, x0, x1, y0, y1, d, k) { var j = (R() - 0.5) * 0.06; box(P, x0 + 0.012, x1 - 0.012, y0, y1 - 0.008, -d + j, d + j, { t: 'sStone', top: R() < 0.45 ? 'sMoss' : 'sStone', k: (k || 1) * (0.92 + R() * 0.16) }); }
    var MAKE = {
      rock: function (p, w, h, o) { rock(p[1], p[2], w, h, o); },
      block: function (p) {
        var P = place(p[1], p[2], (R() - 0.5) * 1.1), w = 0.62 + R() * 0.16, h = 0.62 + R() * 0.22, d = 0.40 + R() * 0.10; box(P, -w, w, -0.05, h, -d, d, { t: 'sStone', top: R() < 0.6 ? 'sMoss' : 'sStone', k: 0.94 + R() * 0.12 });
        if (R() < 0.5) { P = place(p[1] + (R() - 0.5) * 0.4, p[2] - 0.05, R() * 3, F.height(p[1], p[2]) + h * tall); box(P, -0.34, 0.34, 0, 0.36, -0.26, 0.26, { t: 'sStone', foot: 0.8, k: 0.96 + R() * 0.1 }); } else rock(p[1] + w + 0.25, p[2] + 0.35, 0.5, 0.26, { t: 'sStone', bare: true });
      },
      wall: function (p) {
        var P = place(p[1], p[2], (R() - 0.5) * 0.16), H = 0.52; for (var r = 0; r < 4; r++) { var x = -1.65 - (r % 2) * 0.3; while (x < 1.55) { var w = 0.62 + R() * 0.42, m = x + w / 2, end = Math.min(1.7, x + w), hi = 1.5 + 1.2 * F.noise(p[1] + m * 0.8, 4) - Math.max(0, m - 0.1) * 1.0; if (r < 1 || r * H + 0.2 < hi) stone(P, Math.max(-1.7, x), end, r * H, (r + 1) * H, 0.34 - r * 0.012); x += w; } }
        rock(p[1] + 1.9, p[2] + 0.5, 0.6, 0.32, { t: 'sStone', bare: true });
      },
      pillar: function (p) { pillar(p[1], p[2], 4.2, true); }, pillarB: function (p) { pillar(p[1], p[2], 2.5, false); }, pillarC: function (p) { pillar(p[1], p[2], 1.45, false); },
      arch: function (p) {
        var P = place(p[1], p[2], 0), y = 2.6, d = 0.46, i;
        [-1, 1].forEach(function (s) { box(P, s * 1.84 - 0.66, s * 1.84 + 0.66, 0, 0.30, -0.66, 0.66, { t: 'sStone' }); for (i = 0; i < 4; i++) stone(P, s * 1.84 - 0.5, s * 1.84 + 0.5, 0.30 + i * 0.54, 0.30 + (i + 1) * 0.54, d); box(P, s * 1.84 - 0.6, s * 1.84 + 0.6, y - 0.14, y, -d - 0.1, d + 0.1, { t: 'sStone', foot: 0.8 }); });
        for (i = 0; i < 11; i++) {      // くさび形の石を、半円に並べる
          var a0 = Math.PI * i / 11, a1 = Math.PI * (i + 1) / 11, key = i === 5, ri = key ? 1.24 : 1.32, ro = (key ? 2.52 : 2.32) + (i === 8 ? -0.24 : (R() - 0.5) * 0.06), z = d + (key ? 0.08 : 0), k = 0.86 + ((i * 5) % 11) / 11 * 0.24; function V(a, r, zz) { return P(Math.cos(a) * r, y + Math.sin(a) * r, zz); }
          face(V(a1, ro, z), V(a0, ro, z), V(a1, ri, z), V(a0, ri, z), 'sStone', 0.62, 1, k, 0.84); face(V(a1, ro, -z), V(a0, ro, -z), V(a1, ro, z), V(a0, ro, z), i > 2 && i < 8 && i !== 5 ? 'sMoss' : 'sStone', 0.62, 0.9, k, 1); face(V(a0, ri, -z), V(a1, ri, -z), V(a0, ri, z), V(a1, ri, z), 'sStone', 0.4, 0.9, 0.62, 1, true);
        }
      },
      obelisk: function (p) { var P = place(p[1], p[2], 0.52); box(P, -1.0, 1.0, 0, 0.42, -1.0, 1.0, { t: 'sStone', top: 'sMoss' }); box(P, -0.74, 0.74, 0.42, 0.86, -0.74, 0.74, { t: 'sStone', foot: 0.8 }); box(P, -0.50, 0.50, 0.86, 5.1, -0.50, 0.50, { t: 'sRune', tip: 0.72, foot: 0.84 }); box(P, -0.36, 0.36, 5.1, 5.75, -0.36, 0.36, { t: 'sStone', tip: 0.03, foot: 1, k: 1.12 }); },
      log: function (p) {
        var P = place(p[1], p[2], (R() - 0.5) * 0.9 - 0.25), n = 9, r = 0.31, L = 0.85, q = at.sBark, e = at.sRing, i; function V(s, i) { var a = i / n * 6.2832; return P(s * L, r * 0.86 + Math.sin(a) * r, Math.cos(a) * r); }
        for (i = 0; i < n; i++) { var a = V(-1, i + 1), b = V(1, i + 1), c = V(-1, i), d = V(1, i), N = norm(a, c, b), l = light(N), u = q[0] + i * 5; if (N[2] < -0.5 && N[1] < 0) continue; [[a, 0, 5], [b, 27, 5], [c, 0, 0], [c, 0, 0], [b, 27, 5], [d, 27, 0]].forEach(function (t) { put(t[0], u + t[2], q[1] + t[1], l); }); }
        [-1, 1].forEach(function (s) { var N = norm(P(s * L, 0, 0), P(s * L, 0, s), P(s * L, 1, 0)), l = 0.72 + 0.42 * Math.max(0, N[0] * SUN[0] + N[2] * SUN[2]); for (i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832; put(P(s * L, r * 0.86, 0), e[0] + 8, e[1] + 8, l); put(V(s, i), e[0] + 8 + Math.cos(a) * 7.4, e[1] + 8 - Math.sin(a) * 7.4, l); put(V(s, i + 1), e[0] + 8 + Math.cos(b) * 7.4, e[1] + 8 - Math.sin(b) * 7.4, l); } });
        var B = place(p[1] + 0.2, p[2] + 0.1, 0.4, F.height(p[1], p[2]) + r * 1.5 * tall); drum(B, [[0, 0.09], [0.24, 0.07]], 5, 'sBark', { air: true, cap: 'sRing' });
      },
      stump: function (p) { var P = place(p[1], p[2], R()), flare = [1.28, 0.92, 1.18, 0.96, 1.3, 0.9, 1.14, 0.98, 1.22]; drum(P, [[-0.04, 0.54, null, flare], [0.16, 0.43], [0.52, 0.39]], 9, 'sBark', { cap: 'sRing', capK: 1.06 }); },
      sign: function (p) { var P = place(p[1], p[2], (R() - 0.5) * 0.4); box(P, -0.08, 0.08, 0, 1.02, -0.08, 0.08, { t: 'sWood', edge: false }); box(P, -0.56, 0.56, 0.56, 0.95, 0.08, 0.18, { t: 'sWood', front: 'sSign', foot: 1, edge: false }); },
      fence: function (p) { var P = place(p[1], p[2], 0); [-1.1, 0].forEach(function (x) { box(P, x - 0.09, x + 0.09, 0, 0.80, -0.09, 0.09, { t: 'sWood', edge: false, k: 0.94 + R() * 0.12 }); }); [0.26, 0.56].forEach(function (y) { box(P, -1.12, 1.12, y, y + 0.12, 0.09, 0.16, { t: 'sWood', foot: 0.7, edge: false, k: 0.96 + R() * 0.1 }); }); },
      lamp: function (p) {
        var P = place(p[1], p[2], 0), y = 2.02, o = { t: 'sIron', edge: false, foot: 0.8 }; box(P, -0.20, 0.20, 0, 0.14, -0.20, 0.20, o); drum(P, [[0.14, 0.12], [0.26, 0.075], [y, 0.07]], 6, 'sIron', { air: true, k: 1.15 }); box(P, -0.22, 0.22, y, y + 0.07, -0.22, 0.22, o);
        var q = at.sGlass, g = 0.17, a = y + 0.07, b = y + 0.47; [[[-g, g], [g, g]], [[-g, -g], [-g, g]], [[g, g], [g, -g]]].forEach(function (e, i) { var k = i === 2 ? 1.6 : 1.9, A = P(e[0][0], b, e[0][1]), B = P(e[1][0], b, e[1][1]), C = P(e[0][0], a, e[0][1]), D = P(e[1][0], a, e[1][1]); [[A, 0, 0], [B, 1, 0], [C, 0, 1], [C, 0, 1], [B, 1, 0], [D, 1, 1]].forEach(function (t) { put(t[0], q[0] + t[1] * q[2], q[1] + t[2] * q[3], k, true); }); });
        box(P, -0.26, 0.26, b, b + 0.24, -0.26, 0.26, { t: 'sIron', tip: 0.3, foot: 1, k: 1.2 }); box(P, -0.05, 0.05, b + 0.24, b + 0.33, -0.05, 0.05, o);
      },
      /* 大きな木の幹。根が地面へ広がる。葉は、今まで通り板で描く */
      great: function (p) { trunk(p, 0.98, 4.2, 11); }, blossom: function (p) { trunk(p, 0.52, 2.9, 9); }
    };
    function trunk(p, r, h, n) {
      var P = place(p[1], p[2], 0), a = [], b = [], i; for (i = 0; i < n; i++) { a.push(i % 2 ? 1.0 : 1.55 + R() * 0.35); b.push(i % 2 ? 0.94 : 1.12); }
      drum(P, [[-0.06, r, null, a], [r * 0.45, r * 0.90, null, b], [r * 1.3, r * 0.76], [h * 0.62, r * 0.66], [h, r * 0.62]], n, 'sTrunk', { k: 0.96 });
      [[-1, 0.5], [1, 0.2], [-0.35, 0.8]].forEach(function (q) { var x0 = q[0] * r * 0.3, B = place(p[1], p[2], 0), y = h * 0.62, X = q[0] * r * 2.0, m = 5; for (i = 0; i < 1; i++) { var A0 = B(x0 - r * 0.22, y, q[1] * r * 0.5), A1 = B(x0 + r * 0.22, y + r * 0.3, q[1] * r * 0.5), C0 = B(X - r * 0.12, h * 1.02, q[1] * r * 1.5), C1 = B(X + r * 0.12, h * 1.02 + r * 0.1, q[1] * r * 1.5); face(C0, C1, A0, A1, 'sTrunk', r * 0.4, h * 0.4, 0.9, 0.86, true); } });
    }
    var SIZE = { rockA: [1.8, 0.86], rockB: [1.15, 0.52], rockC: [2.6, 1.3], rockD: [3.7, 1.95], wetA: [2.1, 1.05, 1], wetB: [1.3, 0.7, 1] }, TALL = { pillar: 1, pillarB: 1, arch: 1, obelisk: 1, great: 1, blossom: 1 };
    function shown(n) { return !!(MAKE[n] || SIZE[n]); }
    function layer(want) {
      var z = [], from = []; out = []; F.props.forEach(function (p, i) {
        if (!shown(p[0]) || !!TALL[p[0]] !== want) return; seed = 1 + (i * 7919 + 13) % 2147483000; R(); R(); z.push(p[2]); from.push(out.length / 6); var s = SIZE[p[0]], k = 0.88 + R() * 0.24;
        if (s) { rock(p[1], p[2], s[0] * k, s[1] * (0.86 + R() * 0.28), s[2] ? { t: 'sWet', bare: true, y: F.waterAt(p[1], p[2]) > 0 ? F.base(p[2]) + F.WATER - 0.12 : undefined } : {}); if (s[0] > 1.5 && R() < 0.6) rock(p[1] + s[0] * (R() < 0.5 ? -0.52 : 0.52), p[2] + 0.42, 0.6 + R() * 0.3, 0.34, s[2] ? { t: 'sWet', bare: true } : {}); }
        else MAKE[p[0]](p);
      }); from.push(out.length / 6); return { list: out, z: z, from: from };
    }
    /* 橋と階段。地図の数字（BRIDGES と RAMPS）から作る */
    function works() {
      out = []; seed = 77;
      F.BRIDGES.forEach(function (B) {
        var y = B[4], P = place(0, 0, 0, 0), long = B[1] - B[0] >= 4, i, x, z, W = { t: 'sWood', edge: false }; function bar(x0, x1, y0, y1, z0, z1, k) { box(P, x0, x1, y0 / tall, y1 / tall, z0, z1, { t: 'sWood', edge: false, foot: 0.82, k: (k || 1) * (0.95 + R() * 0.1) }); }
        if (long) {
          bar(B[0], B[1], y - 0.34, y - 0.02, B[3] - 0.16, B[3], 0.94);
          [B[2] + 0.02, B[3] - 0.18].forEach(function (z) { for (i = 0; i <= 6; i++) { x = B[0] + 0.1 + (B[1] - B[0] - 0.36) * i / 6; bar(x, x + 0.16, y - 0.3, y + 0.92, z, z + 0.16); } bar(B[0] - 0.05, B[1] + 0.05, y + 0.92, y + 1.05, z - 0.04, z + 0.20, 1.05); bar(B[0] + 0.1, B[1] - 0.1, y + 0.46, y + 0.56, z + 0.04, z + 0.12); });
          for (i = 0; i < 4; i++) { x = B[0] + 1.4 + (B[1] - B[0] - 2.8) * i / 3; if (F.waterAt(x, B[3]) > -0.1) drum(place(x, B[3] - 0.22, 0, y - 1.5), [[0, 0.15], [1.3, 0.14]], 7, 'sBark', { air: true, k: 0.8 }); }
        } else {      // 桟橋。両わきと先に、太い杭が並ぶ
          bar(B[0], B[1], y - 0.26, y - 0.02, B[3] - 0.12, B[3] + 0.02, 0.94); [B[0], B[1] - 0.12].forEach(function (x) { bar(x, x + 0.12, y - 0.26, y + 0.05, B[2], B[3], 1); });
          for (z = B[3] - 0.1; z > B[2] + 0.6; z -= 1.5) [B[0] - 0.06, B[1] + 0.06].forEach(function (x) { drum(place(x, z, 0, y - 1.2), [[0, 0.17], [(1.2 + 0.42) / tall, 0.15]], 8, 'sBark', { air: true, cap: 'sRing' }); });
        }
      });
      F.RAMPS.forEach(function (r) {
        var P = place(0, 0, 0, 0), n = r[5] ? F.STAIRS : 7, L = r[3] - r[2], mid = (r[0] + r[1]) / 2, hi = F.height(mid, r[2] - 0.2), lo = hi - F.STEP, i; function slope(z) { return hi - F.STEP * Math.max(0, Math.min(1, (z - r[2]) / L)); }
        for (i = 0; i < n; i++) {
          var za = r[2] + L * i / n, zb = r[2] + L * (i + 1) / n, y = slope(za);
          if (r[5]) { box(P, r[0], r[1], slope(zb) / tall - 0.02, y / tall, za - 0.02, zb, { t: 'sStep', foot: 0.55, topK: 0.98 + (i % 2) * 0.03, k: 0.80, edge: false }); }
          else { var w = (R() - 0.5) * 0.2; y = slope(zb - 0.1); box(P, r[0] + 0.9 + w, r[1] - 0.9 + w, (y - 0.12) / tall, (y + 0.07) / tall, zb - 0.22, zb - 0.04, { t: 'sWood', foot: 0.66, edge: false, k: 0.92 + R() * 0.12 }); [r[0] + 0.8 + w, r[1] - 0.96 + w].forEach(function (x) { box(P, x, x + 0.14, (y - 0.1) / tall, (y + 0.22) / tall, zb - 0.06, zb + 0.08, { t: 'sWood', foot: 0.7, edge: false }); }); }
        }
        /* 両わき。石段には低い石の手すり、土の坂には、崩れ止めの石 */
        [r[0], r[1]].forEach(function (x, side) {
          if (r[5]) for (i = 0; i < 5; i++) { var za = r[2] + L * i / 5, y = slope(za) + 0.30; box(P, x + (side ? 0 : -0.5), x + (side ? 0.5 : 0), (lo - 0.05) / tall, y / tall, za, za + L / 5 - 0.02, { t: 'sStone', top: R() < 0.4 ? 'sMoss' : 'sStone', foot: 0.7, k: 0.94 + R() * 0.12 }); }
          else for (i = 0; i < 5; i++) { var z = r[2] + 0.4 + (L - 0.6) * i / 4, w = 0.7 + R() * 0.5; rock(x + (side ? -0.12 : 0.12) + (R() - 0.5) * 0.3, z, w, 0.36 + R() * 0.26, { y: slope(z) - 0.06 }); }
        });
      });
      return out;
    }
    return { low: layer(false), high: layer(true), works: works(), shown: shown };
  }
  return { build: build };
})();
