'use strict';
/* ===== ドット絵の部品。形に光を当て、6段の色に丸めて描く。座標は48×48で書き、好きな細かさで描き起こす ===== */
(() => {
  const S = SLP, PI = Math.PI, TAU = PI * 2;
  const nz = v => { const l = Math.hypot(...v) || 1; return v.map(a => a / l); }, LT = nz([-0.55, -0.72, 0.6]);
  const hsl = (h, s, l) => { h = ((h % 360) + 360) % 360; s = Math.max(0, Math.min(1, s)); l = Math.max(0, Math.min(1, l)); const a = s * Math.min(l, 1 - l), f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; };
  /* 影は青寄り、光は黄寄りへずらす */
  const toward = (h, t, d) => { const q = ((t - h + 540) % 360) - 180; return h + Math.sign(q) * Math.min(Math.abs(q), d); };
  const ramp = (h, s, l, k = 1) => [-0.36, -0.25, -0.13, 0, 0.13, 0.29].map((o, i) => hsl(i < 3 ? toward(h, 250, (3 - i) * 9) : toward(h, 52, (i - 3) * 8), s * (i === 5 ? 0.85 : 1), Math.max(0.05 + i * 0.015, l + o * k)));
  const R = {
    iron: ramp(215, .12, .46, 1.15), steel: ramp(210, .13, .6, 1.15), wood: ramp(27, .48, .4), pale: ramp(36, .42, .62), gold: ramp(42, .74, .5), brass: ramp(38, .55, .44), cream: ramp(44, .5, .8), pink: ramp(352, .6, .66), red: ramp(8, .68, .46), blue: ramp(212, .6, .42), black: ramp(240, .14, .2), orange: ramp(20, .86, .52), leaf: ramp(108, .36, .4), glass: ramp(190, .26, .62), stone: ramp(225, .1, .33), bronze: ramp(165, .28, .46), hot: ramp(24, .95, .58), wax: ramp(48, .3, .82), white: ramp(45, .25, .86, .9), brown: ramp(22, .42, .3), fire2: ramp(8, .72, .3), night: ramp(262, .5, .22), sea: ramp(206, .66, .38), rain: ramp(198, .62, .66), teal: ramp(172, .46, .42), wind2: ramp(146, .48, .38), volt: ramp(48, .95, .58), dusk: ramp(228, .46, .27), candy: ramp(346, .72, .66), milk: ramp(42, .7, .86, .8), plum: ramp(284, .5, .4), brick: ramp(212, .1, .5), moss: ramp(96, .42, .42), plate: ramp(200, .16, .84, 1), ink: ramp(255, .4, .13), fluff: ramp(46, .3, .84, .9), bone: ramp(40, .28, .76),
    ice: ramp(196, .5, .78, .8), mint: ramp(158, .5, .6), sand: ramp(38, .5, .58), rust: ramp(16, .55, .38), mud: ramp(28, .3, .34), honey: ramp(36, .9, .5), coal: ramp(220, .16, .16), lime: ramp(80, .55, .5), navy: ramp(216, .55, .24), rose: ramp(338, .62, .48), amber: ramp(30, .86, .46), violet: ramp(268, .42, .5), sky: ramp(200, .6, .58), copper: ramp(20, .5, .46, 1.1), grass: ramp(120, .4, .34), blood: ramp(356, .66, .36), swamp: ramp(80, .3, .3), lav: ramp(258, .4, .72)
  };
  const EC = { fire: ramp(10, .85, .55), water: ramp(208, .8, .56), wind: ramp(150, .62, .48), light: ramp(46, .92, .6), dark: ramp(280, .62, .56), none: ramp(210, .14, .68) };
  /* 縁の素材。N鉄 R銅 SR銀 SSR金 UR紅 LR紫 MR白金。敵は黒鉄 */
  const RIM = [ramp(216, .1, .44, 1.1), ramp(20, .5, .46, 1.1), ramp(208, .16, .7, 1.1), ramp(43, .78, .52, 1.1), ramp(354, .62, .46, 1.1), ramp(282, .46, .5, 1.1), ramp(196, .3, .82, 1.1)], FR = ramp(230, .08, .3), FR2 = ramp(40, .4, .42, 1.1);

  class Spr {
    constructor(n, src = 48, a = 24, b = 24) { this.n = n; this.p = new Array(n * n).fill(null); this.glow = []; this.k = n / src; this.src = src; }
    each(f) { const n = this.n, k = this.k; for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) f((x + .5) / k, (y + .5) / k, y * n + x); return this; }
    put(f, rp, o) {
      o = o || {};
      const n = this.n, hit = new Array(n * n).fill(null);
      this.each((x, y, q) => { const v = f(x, y); if (!v) return; const b = v[0] * LT[0] + v[1] * LT[1] + v[2] * LT[2]; hit[q] = o.i != null ? o.i : Math.max(1, Math.min(5, (b < -.12 ? 1 : b < .34 ? 2 : b < .8 ? 3 : b < .95 ? 4 : 5) + (o.up || 0))); });
      /* 重なりの境目に影を落とす */
      if (!o.flat) for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const k = y * n + x, q = this.p[k]; if (hit[k] != null || !q || q.e) continue; if ((x && hit[k - 1] != null) || (y && hit[k - n] != null)) q.i = Math.max(0, q.i - 2); else if ((x < n - 1 && hit[k + 1] != null) || (y < n - 1 && hit[k + n] != null)) q.i = Math.max(0, q.i - 1); }
      hit.forEach((i, k) => { if (i != null) this.p[k] = { r: rp, i, e: o.e }; }); return this;
    }
    cap(x1, y1, x2, y2, r, rp, o) { r = Math.max(r, .56 / this.k); const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1, ux = dx / L, uy = dy / L; return this.put((x, y) => { const t = (x - x1) * ux + (y - y1) * uy, d = -(x - x1) * uy + (y - y1) * ux; if (t < -.3 || t > L + .3 || Math.abs(d) > r) return null; const k = d / r * .92; return [-uy * k, ux * k, Math.sqrt(1 - k * k)]; }, rp, o); }
    /* 折れ線 */
    ln(P, r, rp, o) { for (let i = 0; i + 3 < P.length; i += 2) this.cap(P[i], P[i + 1], P[i + 2], P[i + 3], r, rp, o); return this; }
    ell(cx, cy, a, b, rp, o) { return this.put((x, y) => { const u = (x - cx) / a, v = (y - cy) / b, q = u * u + v * v; return q > 1 ? null : [u * .95, v * .95, Math.sqrt(1 - q * .9)]; }, rp, o); }
    dot(x, y, r, rp, o) { r = Math.max(r, .6 / this.k); return this.ell(x, y, r, r, rp, o); }
    poly(P, bv, rp, o) {
      const m = P.length / 2; let ar = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } const sg = ar > 0 ? 1 : -1;
      return this.put((x, y) => { const q = near(P, m, x, y, sg); return !q ? null : q[0] < bv ? [q[1] * .75, q[2] * .75, .66] : [0, 0, 1]; }, rp, o);
    }
    box(cx, cy, w, h, a, bv, rp, o) { const c = Math.cos(a), s = Math.sin(a), q = []; for (const [x, y] of [[-w / 2, -h / 2], [w / 2, -h / 2], [w / 2, h / 2], [-w / 2, h / 2]]) q.push(cx + x * c - y * s, cy + x * s + y * c); return this.poly(q, bv, rp, o); }
    ring(cx, cy, rad, r, a0, a1, rp, o) { r = Math.max(r, .56 / this.k); return this.put((x, y) => { const a = Math.atan2(y - cy, x - cx); let t = a; while (t < a0) t += TAU; if (t > a1) return null; const d = Math.hypot(x - cx, y - cy) - rad; if (Math.abs(d) > r) return null; const k = d / r * .92; return [Math.cos(a) * k, Math.sin(a) * k, Math.sqrt(1 - k * k)]; }, rp, o); }
    dots(L, rp, i, e) { for (const [a, b] of L) { const x = Math.floor((a + .5) * this.k), y = Math.floor((b + .5) * this.k); if (x < 0 || y < 0 || x >= this.n || y >= this.n) continue; this.p[y * this.n + x] = { r: rp, i, e }; } return this; }
    lit(x, y, r, c) { this.glow.push([x * this.k, y * this.k, r * this.k, c]); return this; }
    shine(x, y, a = 3, b = 1.8) { return this.ell(x, y, a, b, R.white, { i: 5, flat: 1 }); }
    /* 紋章の本体。外周は丸みのある金属の縁、内側はf(x,y,縁からの距離)で塗る */
    emb(P, rim, f, w = 2.5) {
      const m = P.length / 2; let ar = 0; for (let i = 0; i < m; i++) { const j = (i + 1) % m; ar += P[i * 2] * P[j * 2 + 1] - P[j * 2] * P[i * 2 + 1]; } const sg = ar > 0 ? 1 : -1, e = Math.min(1, .7 / this.k);
      return this.each((x, y, q) => { const v = near(P, m, x, y, sg); if (!v) return; const bd = v[0]; if (bd < w) { const s = (1 - 2 * bd / w) * .85, b = v[1] * s * LT[0] + v[2] * s * LT[1] + Math.sqrt(1 - s * s) * LT[2]; this.p[q] = { r: rim, i: b < .05 ? 1 : b < .4 ? 2 : b < .78 ? 3 : b < .95 ? 4 : 5 }; } else if (bd < w + e) this.p[q] = { r: rim, i: 0 }; else { const c = f(x, y, bd - w - e); this.p[q] = { r: c[0], i: Math.max(0, Math.min(5, c[1])), e: c[2] }; } });
    }
    done() {
      const n = this.n, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), im = x.createImageData(n, n), g = (a, b) => a < 0 || b < 0 || a >= n || b >= n ? null : this.p[b * n + a];
      for (let b = 0; b < n; b++) for (let a = 0; a < n; a++) { const k = b * n + a, q = this.p[k]; let v = q && q.r[q.i]; if (!q) { const lo = g(a - 1, b) || g(a, b - 1), hi = g(a + 1, b) || g(a, b + 1), m = lo || hi; if (m) v = m.r[lo ? 0 : 1].map(w => w * (lo ? .72 : .85)); } if (v) im.data.set([v[0], v[1], v[2], 255], k * 4); }
      x.putImageData(im, 0, 0); c.glow = this.glow; return c;
    }
  }
  /* 多角形の内側なら [縁までの距離, 外向きの法線x, y] */
  const near = (P, m, x, y, sg) => { let c = false, bd = 1e9, nx = 0, ny = 0; for (let i = 0, j = m - 1; i < m; j = i++) { const ax = P[j * 2], ay = P[j * 2 + 1], bx = P[i * 2], by = P[i * 2 + 1]; if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c; const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey || 1; let t = ((x - ax) * ex + (y - ay) * ey) / l; t = t < 0 ? 0 : t > 1 ? 1 : t; const qx = x - ax - ex * t, qy = y - ay - ey * t, d = qx * qx + qy * qy; if (d < bd) { bd = d; const h = Math.sqrt(l); nx = ey * sg / h; ny = -ex * sg / h; } } return c ? [Math.sqrt(bd), nx, ny] : null; };

  /* ---------- 外形 ---------- */
  const pol = (f, n = 96, cx = 24, cy = 24) => { const P = []; for (let i = 0; i < n; i++) { const a = i / n * TAU - PI / 2, r = f(a, i / n); P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return P; };
  const rot = (P, a, cx = 24, cy = 24) => P.map((v, i) => { const x = P[i - i % 2] - cx, y = P[i - i % 2 + 1] - cy; return i % 2 ? cy + x * Math.sin(a) + y * Math.cos(a) : cx + x * Math.cos(a) - y * Math.sin(a); });
  const mv = (P, dx, dy, k = 1) => P.map((v, i) => i % 2 ? (v - 24) * k + 24 + dy : (v - 24) * k + 24 + dx);
  /* 右半分だけ書いて左右対称にする。xは中心からの幅 */
  const mir = P => { const o = []; for (let i = 0; i < P.length; i += 2) o.push(24 + P[i], P[i + 1]); for (let i = P.length - 2; i >= 0; i -= 2) if (P[i]) o.push(24 - P[i], P[i + 1]); return o; };
  const drop = (cx, top, w, h) => { const P = []; for (let i = 0; i < 48; i++) { const a = i / 48 * TAU; P.push(cx + w * Math.sin(a) * Math.pow(Math.abs(Math.sin(a / 2)), 1.5), top + h / 2 - h / 2 * Math.cos(a)); } return P; };
  const circ = (r = 21, cx = 24, cy = 24) => pol(() => r, 64, cx, cy);
  const oval = (a, b, cx = 24, cy = 24) => { const P = []; for (let i = 0; i < 64; i++) { const t = i / 64 * TAU; P.push(cx + Math.cos(t) * a, cy + Math.sin(t) * b); } return P; };
  const star = (n, ro, ri, a0 = 0, cx = 24, cy = 24) => { const P = []; for (let i = 0; i < n * 2; i++) { const a = a0 + i / n * PI - PI / 2, r = i % 2 ? ri : ro; P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return P; };
  const cog = (n, ro, ri, a0 = 0, cx = 24, cy = 24, d = .5) => { const P = []; for (let i = 0; i < n; i++) for (const [q, r] of [[-.5 * d, ri], [-.32 * d, ro], [.32 * d, ro], [.5 * d, ri]]) { const a = a0 + (i + q) / n * TAU - PI / 2; P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return P; };
  const petal = (n, r, amp, a0 = 0, cx = 24, cy = 24) => pol(a => r * (1 - amp + amp * Math.abs(Math.cos((a + PI / 2 - a0) * n / 2))), 160, cx, cy);
  const ngon = (n, r, a0 = 0, cx = 24, cy = 24) => { const P = []; for (let i = 0; i < n; i++) { const a = a0 + i / n * TAU - PI / 2; P.push(cx + Math.cos(a) * r, cy + Math.sin(a) * r); } return P; };
  /* 葉。根元から先へ、曲がりを付けられる */
  const leaf = (x, y, a, L, w, bend = 0) => { const A = [], B = []; for (let i = 0; i <= 10; i++) { const t = i / 10, q = a + bend * t, cx = x + Math.cos(a + bend * t * .5) * L * t, cy = y + Math.sin(a + bend * t * .5) * L * t, h = w * Math.sin(Math.pow(t, .8) * PI); A.push(cx - Math.sin(q) * h, cy + Math.cos(q) * h); B.unshift(cx + Math.sin(q) * h, cy - Math.cos(q) * h); } for (let i = 0; i < B.length; i += 2) [B[i], B[i + 1]] = [B[i], B[i + 1]]; const o = A.slice(); for (let i = 0; i < 11; i++) { const t = 1 - i / 10, q = a + bend * t, cx = x + Math.cos(a + bend * t * .5) * L * t, cy = y + Math.sin(a + bend * t * .5) * L * t, h = w * Math.sin(Math.pow(t, .8) * PI); o.push(cx + Math.sin(q) * h, cy - Math.cos(q) * h); } return o; };
  const cloud = (r = 19, n = 7, amp = .2, sq = .8, cx = 24, cy = 24) => { const P = pol(a => r * (1 - amp + amp * Math.abs(Math.sin(a * n / 2))), 120, 0, 0); return P.map((v, i) => i % 2 ? cy + v * sq : cx + v); };

  /* ---------- 内側の塗り。左上を明るく、境目は網点でつなぐ ---------- */
  const B4 = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  const en = (x, y, c = 24, s = 24) => { const v = (-(x - c) * .55 - (y - c) * .75) / s + (B4[(y * .7 | 0) & 3][(x * .7 | 0) & 3] / 16 - .5) * .28; return v > .42 ? 4 : v > -.3 ? 3 : 2; };
  const md = (a, b) => ((a % b) + b) % b;
  const pt = {
    f: (A, d = 0) => (x, y) => [A, en(x, y) + d],
    st: (A, B, w, a = PI / 4) => (x, y) => [md((x * Math.cos(a) + y * Math.sin(a)) / w, 2) < 1 ? A : B, en(x, y)],
    ck: (A, B, w) => (x, y) => [(Math.floor(x / w) + Math.floor(y / w)) & 1 ? A : B, en(x, y)],
    ry: (A, B, n, a = 0, cx = 24, cy = 24) => (x, y) => [Math.floor(md(Math.atan2(y - cy, x - cx) + a, TAU) / TAU * n) & 1 ? A : B, en(x, y)],
    sw: (A, B, n, k, a = 0, cx = 24, cy = 24) => (x, y) => [Math.floor(md(Math.atan2(y - cy, x - cx) + Math.hypot(x - cx, y - cy) * k + a, TAU) / TAU * n) & 1 ? A : B, en(x, y)],
    /* 鱗 */
    sc: (A, w = 8, h = 5.4) => (x, y) => { const r = Math.floor(y / h), u = md(x + (r & 1) * w / 2, w) - w / 2, v = y - r * h, d = Math.hypot(u, v * 1.1); return [A, d > w * .56 ? 1 : d > w * .42 ? 2 : en(x, y)]; },
    br: (A, w = 9, h = 5.4) => (x, y) => { const r = Math.floor(y / h), u = x + (r & 1) * w / 2; return [A, md(y, h) < 1.1 || md(u, w) < 1.1 ? 1 : en(x, y) - 1 + ((r * 5 + Math.floor(u / w) * 3) % 4 === 0 ? 1 : 0)]; },
    /* 水平の波で上下に分ける */
    wv: (A, B, y0, amp = 1.8, l = 16, p = 0) => (x, y) => { const h = y0 + Math.sin(x / l * TAU + p) * amp; return y < h ? [A, en(x, y)] : y < h + 1.5 ? [B, 5] : [B, en(x, y) - (y > h + 9 ? 1 : 0)]; },
    rg: (A, B, r, cx = 24, cy = 24) => (x, y) => { const d = Math.hypot(x - cx, y - cy); return d < r ? [B, en(x, y)] : [A, en(x, y) - (d < r + 1.6 ? 1 : 0)]; },
    sp: (A, B, f) => (x, y) => f(x, y) ? [B, en(x, y)] : [A, en(x, y)],
    /* 石や土のざらつき */
    no: (A, k = 11) => (x, y) => [A, md((x * 7 | 0) + (y * 5 | 0) * 3 + (x * y * .3 | 0), k) < 1 ? 1 : en(x, y)]
  };
  S.PX = { Spr, R, EC, RIM, FR, FR2, ramp, pol, rot, mv, mir, drop, circ, oval, star, cog, petal, ngon, leaf, cloud, en, pt, md, PI, TAU, B4 };
})();
