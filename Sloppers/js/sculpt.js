'use strict';
/* 大きな絵を描く仕組み。画素ごとに奥行きと面の向きを持たせ、左上からの光で影を落として段階色にする
   座標: xは右、yは下、zは手前が大きい。単位は画素 */
(() => {
  const LX = -.52, LY = -.66, LZ = .54, HL = Math.hypot(LX, LY, LZ + 1), HX = LX / HL, HY = LY / HL, HZ = (LZ + 1) / HL;
  const cache = new Map(); G.FOE_SIZE = Object.create(null);
  /* 7段の色。暗い側は青へ、明るい側は黄へ色相をずらす */
  const ramp7 = c => {
    let r = cache.get(c); if (r) return r; const [h, s, l] = G.toHsl(G.hex(c)), T = G.toRgb, w = G.toward, warm = h < 60 || h > 320, d = (k, t, a) => T(w(h, warm ? 340 : 245, t), Math.min(1, s * a + .03), l * k);
    if (l > .68 && h > 40 && h < 230 || s < .14 && l > .5) { const q = G.hex(c), m = (k, t) => q.map((v, i) => Math.round(v * k * (1 - t) + [74, 80, 124][i] * t)); r = [m(.3, .5), m(.44, .42), m(.64, .32), m(.84, .16), q, q.map(v => Math.round(v + (255 - v) * .4)), q.map(v => Math.round(v + (255 - v) * .78))]; cache.set(c, r); return r; }
    r = [d(.2, warm ? 34 : 30, .85), d(.36, warm ? 26 : 22, .95), d(.56, warm ? 16 : 15, 1), d(.78, warm ? 7 : 7, 1), G.hex(c), T(w(h, 52, 9), s * .96, l + (1 - l) * .24), T(w(h, 52, 16), s * .85, l + (1 - l) * .55)]; cache.set(c, r); return r;
  };
  const cat = (a, b, c, d, t) => .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t);

  class Sculpt {
    constructor(w, h, mx = 0, my = 0) { const n = w * h; this.mx = mx; this.my = my; this.w = w; this.h = h; this.z = new Float32Array(n).fill(-1e9); this.n = new Float32Array(n * 3); this.m = new Int16Array(n).fill(-1); this.b = new Float32Array(n); this.p = new Uint16Array(n); this.part = 0; this.mats = []; this.key = new Map(); this.posts = []; this.ox = 0; this.oy = 0; this.oz = 0; }
    /* 材質: 色の文字列、または { c 色, sp 光沢, e 発光 } */
    mat(m) { const o = typeof m === 'string' ? { c: m } : m, k = o.c + '/' + (o.sp || 0) + '/' + (o.e || 0); let i = this.key.get(k); if (i == null) { i = this.mats.length; this.mats.push({ r: ramp7(o.c), sp: o.sp || 0, e: o.e || 0 }); this.key.set(k, i); } return i; }
    put(x, y, z, a, b, c, m, bias) { x += this.mx; y += this.my; if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; z += this.oz; if (z <= this.z[i]) return; this.z[i] = z; this.n[i * 3] = a; this.n[i * 3 + 1] = b; this.n[i * 3 + 2] = c; this.m[i] = m; this.b[i] = bias || 0; this.p[i] = this.part; }
    /* 向き。a は縦の軸まわりの回転(正で正面が右へ、負で右端が手前へ)、k は見下ろしで手前が下がる割合。x,z は回す中心、dx,dy は画面上のずらし */
    turn(a, o = {}) { this.R = { c: Math.cos(a), s: Math.sin(a), a, x: o.x || 0, z: o.z || 0, k: o.k || 0, dx: o.dx || 0, dy: o.dy || 0 }; return this; }
    /* 模型の点を画面の点へ */
    pt(x, y, z) { const R = this.R; if (!R) return [x, y, z]; const u = x - R.x, v = z - R.z, Z = v * R.c - u * R.s; return [R.x + u * R.c + v * R.s + R.dx, y + Z * R.k + R.dy, Z]; }
    /* 模型の点に、後から印を描く。裏に隠れている時は描かない */
    mark(x, y, z, f, tol = 4) { const q = this.pt(x + this.ox, y + this.oy, z), X = Math.round(q[0]), Y = Math.round(q[1]); this.posts.push(P => { const x = X + this.mx, y = Y + this.my; if (x >= 0 && y >= 0 && x < this.w && y < this.h && this.z[y * this.w + x] <= q[2] + tol) f(P, X, Y); }); return this; }
    /* 楕円体。rot は画面内の傾き */
    ell(x, y, z, rx, ry, rz, mt, o = {}) {
      this.part++; x += this.ox; y += this.oy; if (this.R) { const T = this.R; [x, y, z] = this.pt(x, y, z); const a = rx, b = rz; rx = Math.hypot(a * T.c, b * T.s); rz = Math.hypot(b * T.c, a * T.s); ry = Math.hypot(ry, rz * T.k); } const m = this.mat(mt), c = Math.cos(o.rot || 0), s = Math.sin(o.rot || 0), R = Math.max(rx, ry) + 1;
      for (let py = Math.floor(y - R); py <= y + R; py++) for (let px = Math.floor(x - R); px <= x + R; px++) { const dx = px + .5 - x, dy = py + .5 - y, u = (dx * c + dy * s) / rx, v = (-dx * s + dy * c) / ry, q = 1 - u * u - v * v; if (q < 0 || o.clip && !o.clip(u, v)) continue; const w = Math.sqrt(q), a = u / rx, b = v / ry, e = w / rz, l = Math.hypot(a, b, e) || 1, t = o.tx ? o.tx(u, v, dx, dy) : 0, al = typeof t === 'object'; this.put(px, py, z + w * rz, (a * c - b * s) / l, (a * s + b * c) / l, e / l, al ? this.mat(t[1]) : m, (o.b || 0) + (al ? t[0] : t || 0)); }
      return this;
    }
    /* 太さの変わる管。pts: [x, y, z, 半径] をなめらかにつなぐ */
    tube(pts, mt, o = {}) {
      this.part++; const m = this.mat(mt), N = pts.length; let d = 0; const X = this.R ? 0 : this.ox, Y = this.R ? 0 : this.oy; if (this.R) pts = pts.map(q => { const w = this.pt(q[0] + this.ox, q[1] + this.oy, q[2]); w.push(q[3]); return w; });
      for (let i = 0; i < N - 1; i++) { const a = pts[Math.max(0, i - 1)], b = pts[i], c = pts[i + 1], e = pts[Math.min(N - 1, i + 2)], L = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]), n = Math.max(1, Math.ceil(L / (o.st || .8)));
        for (let k = 0; k <= n; k++) { const t = k / n, f = o.hard ? (q => b[q] + (c[q] - b[q]) * t) : (q => cat(a[q], b[q], c[q], e[q], t)), x = f(0) + X, y = f(1) + Y, z = f(2), r = Math.max(.6, f(3)), s = d + L * t, bi = (o.b || 0) + (o.band && s % o.band < (o.bw || 1.3) ? -(o.bk || .2) : 0), R2 = r * r; const alt = o.alt && Math.floor(s / o.alt[1]) % 2 ? (this.am = this.mat(o.alt[0])) : m;
          for (let py = Math.floor(y - r); py <= y + r; py++) for (let px = Math.floor(x - r); px <= x + r; px++) { const dx = px + .5 - x, dy = py + .5 - y, q = R2 - dx * dx - dy * dy; if (q < 0) continue; const w = Math.sqrt(q), g = o.tx ? o.tx(s, dx / r, dy / r) : 0, al = typeof g === 'object'; this.put(px, py, z + w * (o.flat || 1), dx / r, dy / r, w / r, al ? this.mat(g[1]) : alt, bi + (al ? g[0] : g || 0)); } }
        d += L; }
      return this;
    }
    /* 平らな面。点は [x, y, z]。裏向きは描かない。tx(u, v) は1番目の辺と最後の辺に沿った長さ */
    face(pts, mt, o = {}) {
      const X = this.ox, Y = this.oy, P = pts.map(p => this.pt(p[0] + X, p[1] + Y, p[2])), A = P[0], B = P[1], D = P[P.length - 1], e = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], f = [D[0] - A[0], D[1] - A[1], D[2] - A[2]]; let nx = e[1] * f[2] - e[2] * f[1], ny = e[2] * f[0] - e[0] * f[2], nz = e[0] * f[1] - e[1] * f[0]; const L = Math.hypot(nx, ny, nz) || 1; nx /= L; ny /= L; nz /= L; if (nz < 0) { if (!o.two) return this; nx = -nx; ny = -ny; nz = -nz; } if (nz < .03) return this;
      this.part++; const m = this.mat(mt), le = Math.hypot(...e), lf = Math.hypot(...f), det = e[0] * f[1] - e[1] * f[0]; let y0 = 1e9, y1 = -1e9; for (const p of P) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= y1; y++) { const yy = y + .5, xs = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - .5); x + .5 < xs[k + 1]; x++) { const dx = x + .5 - A[0], dy = yy - A[1], z = A[2] - (nx * dx + ny * dy) / nz; let b = o.b || 0, mm = m; if (o.tx && det) { const t = o.tx((dx * f[1] - dy * f[0]) / det * le, (e[0] * dy - e[1] * dx) / det * lf, le, lf); if (typeof t === 'object') { b += t[0]; mm = this.mat(t[1]); } else b += t || 0; } this.put(x, y, z, nx, ny, nz, mm, b); } }
      return this;
    }
    /* 箱。中心と大きさ、回転(ry 左右、rx 前後、rz 画面内)。tp 上面の縮み。mts: { f 正面, s 横, t 上 } */
    box(x, y, z, w, h, d, mt, o = {}) {
      const cy = Math.cos(o.ry || 0), sy = Math.sin(o.ry || 0), cx = Math.cos(o.rx || 0), sx = Math.sin(o.rx || 0), cz = Math.cos(o.rz || 0), sz = Math.sin(o.rz || 0), k = o.tp == null ? 1 : o.tp; w /= 2; h /= 2; d /= 2;
      const T = (a, b, c) => { let X = a * cy + c * sy, Z = -a * sy + c * cy, Y = b * cx - Z * sx; Z = b * sx + Z * cx; return [x + X * cz - Y * sz, y + X * sz + Y * cz, z + Z]; }, v = [T(-w * k, -h, d * k), T(w * k, -h, d * k), T(w, h, d), T(-w, h, d), T(-w * k, -h, -d * k), T(w * k, -h, -d * k), T(w, h, -d), T(-w, h, -d)];
      const q = (a, b, c, e, mm, tx) => this.face([v[a], v[b], v[c], v[e]], mm || mt, { tx: tx, b: o.b }); q(0, 1, 2, 3, o.f, o.tf || o.tx); q(1, 5, 6, 2, o.s, o.ts || o.tx); q(4, 0, 3, 7, o.s, o.ts || o.tx); q(4, 5, 1, 0, o.t, o.tt); q(3, 2, 6, 7, o.u); q(5, 4, 7, 6, o.f, o.tx); return this;
    }
    /* 縁を丸めた板。poly は [x, y]、n は面の向き */
    slab(poly, z, mt, o = {}) {
      this.part++; const m = this.mat(mt), T = this.R, X = this.ox, Y = this.oy, P = poly.map(p => T ? this.pt(p[0] + X, p[1] + Y, z) : [p[0] + X, p[1] + Y]), inv = T ? (a, b) => { const v = z - T.z, u = (a - T.dx - T.x - v * T.s) / T.c, Z = v * T.c - u * T.s; return [T.x + u, b - T.dy - Z * T.k, Z]; } : null, bv = o.bv == null ? 3 : o.bv, n1 = o.n || [0, 0, 1], n0 = T ? [n1[0] * T.c + n1[2] * T.s, n1[1], n1[2] * T.c - n1[0] * T.s] : n1, N = P.length; let ar = 0, y0 = 1e9, y1 = -1e9; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; ar += a[0] * b[1] - b[0] * a[1]; y0 = Math.min(y0, a[1]); y1 = Math.max(y1, a[1]); } const sg = ar > 0 ? 1 : -1, E = P.map((a, i) => { const b = P[(i + 1) % N], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1; return [a[0], a[1], dx, dy, L * L, dy / L * sg, -dx / L * sg]; });
      for (let y = Math.floor(y0); y <= y1; y++) { const yy = y + .5, xs = []; for (let i = 0; i < N; i++) { const a = P[i], b = P[(i + 1) % N]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); } xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.ceil(xs[k] - .5); x + .5 < xs[k + 1]; x++) { let md = 1e9, ex = 0, ey = 0; for (const e of E) { const px = x + .5 - e[0], py = yy - e[1], t = G.clamp((px * e[2] + py * e[3]) / e[4], 0, 1), q = Math.hypot(px - e[2] * t, py - e[3] * t); if (q < md) { md = q; ex = e[5]; ey = e[6]; } }
          const f = md < bv ? 1 - md / bv : 0; let a = n0[0] + ex * f * 1.1, b = n0[1] + ey * f * 1.1, c = n0[2] * (1 - f * .4); const l = Math.hypot(a, b, c) || 1; const I = T ? inv(x + .5, yy) : [x + .5, yy, z], t = o.tx ? o.tx(I[0] - X, I[1] - Y, md) : 0, alt = typeof t === 'object'; this.put(x, y, I[2] + (o.pu ? Math.min(md, 12) * o.pu : 0) - f * bv * .5 + (o.zf ? o.zf(I[0] - X, I[1] - Y) : 0), a / l, b / l, c / l, alt ? this.mat(t[1]) : m, (o.b || 0) + (alt ? t[0] : t || 0)); } }
      return this;
    }
    /* 縦の回転体。prof は [y, 半径] */
    lathe(x, z, prof, mt, o = {}) {
      this.part++; x += this.ox; let ly = this.oy, la = 0; if (this.R) { const q = this.pt(x, 0, z); x = q[0]; ly += q[1]; z = q[2]; la = this.R.a; } const m = this.mat(mt), y0 = prof[0][0], y1 = prof[prof.length - 1][0], at = y => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][0]) { const a = prof[i], b = prof[i + 1], t = (y - a[0]) / (b[0] - a[0] || 1); if (o.hard) return a[1] + (b[1] - a[1]) * t; const p = prof[Math.max(0, i - 1)], q = prof[Math.min(prof.length - 1, i + 2)]; return cat(p[1], a[1], b[1], q[1], t); } return prof[prof.length - 1][1]; }, sk = o.sk || 0;
      for (let py = Math.floor(y0); py < y1; py++) { const yy = py + .5, r = Math.max(.1, at(yy)), sl = (at(yy + .7) - at(yy - .7)) / 1.4, cx = x + sk * (yy - y1); for (let px = Math.floor(cx - r); px <= cx + r; px++) { const u = (px + .5 - cx) / r; if (u * u > 1) continue; const w = Math.sqrt(1 - u * u), l = Math.hypot(1, sl), t = o.tx ? o.tx(Math.asin(u) - la, yy, u) : 0, alt = typeof t === 'object'; this.put(px, py + Math.round(ly), z + w * r, u / l, -sl / l, w / l, alt ? this.mat(t[1]) : m, (o.b || 0) + (alt ? t[0] : t || 0)); } }
      return this;
    }
    ring(x, y, z, R, r, mt, o = {}) { const p = [], n = o.n || 28, sx = o.sx || 1, a0 = o.a0 || 0, a1 = o.a1 || 6.2832; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push([x + Math.cos(a) * R * sx, y + Math.sin(a) * R * (o.sy || 1), z + (o.tz ? Math.sin(a) * R * o.tz : 0) + (o.tx3 ? Math.cos(a) * R * o.tx3 : 0), r]); } return this.tube(p, mt, o); }
    post(f) { this.posts.push(f); return this; }
    /* 光を当てて絵にする */
    render() {
      const { w, h, z, n, m, b } = this, N = w * h, tone = new Int8Array(N), P = new G.Painter(w, h), at = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? -1e9 : z[y * w + x];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x; if (m[i] < 0) continue; const M = this.mats[m[i]], a = n[i * 3], c = n[i * 3 + 1], d = n[i * 3 + 2], Z = z[i]; let l = a * LX + c * LY + d * LZ, v;
        if (M.e) { v = .52 + d * .42 + b[i]; } else {
          v = .28 + (l > 0 ? l * .6 : l * .16);
          /* 他の部分が落とす影 */
          let sh = 0; if (l > -.1) for (let k = 2; k < 30; k++) { const px = Math.round(x + LX * k * 1.5), py = Math.round(y + LY * k * 1.5); if (px < 0 || py < 0 || px >= w || py >= h) break; const q = at(px, py) - (Z + LZ * k * 1.5 * .86); if (q > 2 && q < 40) { sh = 1; break; } }
          if (sh) v -= l > 0 ? .1 + l * .24 : .05;
          /* くぼみ */
          let o = 0; for (const [q, e] of [[4, 0], [-4, 0], [0, 4], [0, -4], [3, 3], [-3, 3], [3, -3], [-3, -3]]) { const g = at(x + q, y + e) - Z; if (g > 2.5 && g < 60) o++; } v -= o * .022;
          /* 右下からの弱い照り返し */
          if (a > .55 && d < .72) v += (a - .55) * .3 * (1 - d); const s = a * HX + c * HY + d * HZ; if (M.sp && s > 0 && !sh) v += Math.pow(s, 26) * M.sp; v += b[i]; }
        /* 境目: 奥側は暗く、手前の上の縁は明るく */
        let near = 0, edge = 0; for (const [q, e] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const g = at(x + q, y + e); if (g < -1e8) continue; if (g - Z > 2.4) near = 1; if (Z - g > 2.4 && (e < 0 || q < 0)) edge = 1; } if (!M.e) { if (near) v -= .15; else if (edge && l > .1) v += .1; }
        tone[i] = G.clamp(Math.floor(v * 7.1), 0, 6);
      }
      /* 1点だけ浮いた色を周りに合わせる */
      for (let q = 0; q < 2; q++) for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; if (m[i] < 0) continue; let s = 0, up = 0, dn = 0; for (const j of [i - 1, i + 1, i - w, i + w]) { if (m[j] !== m[i]) continue; if (tone[j] === tone[i]) s++; else if (tone[j] > tone[i]) up++; else dn++; } if (!s && (up > 2 || dn > 2)) tone[i] += up > 2 ? 1 : -1; }
      for (let i = 0; i < N; i++) { if (m[i] < 0) continue; const M = this.mats[m[i]], c = M.r[tone[i]], k = M.r[tone[i] > 3 ? 1 : 0]; P.d[i * 4] = c[0]; P.d[i * 4 + 1] = c[1]; P.d[i * 4 + 2] = c[2]; P.d[i * 4 + 3] = M.e ? 170 : 255; P.id[i] = this.p[i]; P.dk[i * 3] = k[0]; P.dk[i * 3 + 1] = k[1]; P.dk[i * 3 + 2] = k[2]; }
      P.part = this.part + 1; P.ox = this.mx; P.oy = this.my; for (const f of this.posts) f(P); P.ox = P.oy = 0; return P.finish({ inner: false, outK: .85 });
    }
  }
  G.Sculpt = Sculpt;
  /* 光る目。右に濃い瞳 */
  G.glare = (S, x, y, z, w, h, c, o = {}) => S.mark(x, y, z, (P, X, Y) => { P.glow(() => { P.part++; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) { if ((a === 0 || a === w - 1) && (b === 0 || b === h - 1) && w > 3 && h > 3) continue; P.px(X + a, Y + b, c, b < h / 2 ? 4 : 3); } }); if (w > 2 && !o.np) P.rect(X + w - (w > 4 ? 3 : 2), Y + (h > 3 ? 1 : 0), w > 4 ? 2 : 1, h > 3 ? h - 2 : h, o.d || '#231a20', 0); }, o.tol);
  /* 動く敵の登録。fn(S, k, atk): k は動きの段階 0〜2 */
  G.foeFrames = Object.create(null);
  /* 絵が端で切れないように足す余白 [左右, 上, 下] */
  const PAD = { umb: [0, 1, 0], wire: [2, 0, 3], lamp: [0, 1, 0], awa: [0, 2, 0], candy: [1, 0, 0], monaka: [3, 0, 1], crow: [1, 5, 0], vane: [1, 1, 0], mole: [0, 1, 0], salt: [1, 0, 0], hermit: [6, 3, 0], angler: [1, 0, 0], gull: [0, 7, 0], merry: [1, 2, 0], balloon: [0, 0, 1], jack: [1, 4, 0], boiler: [0, 2, 2], mikosi: [6, 1, 6], cider: [0, 0, 3], garan: [0, 5, 1], ferris: [0, 0, 5], gate: [6, 0, 0], anchor: [3, 0, 0] };
  G.defBig = (id, w, h, fn, cyc = [0, 1, 2, 1]) => { const [mx, my, mb] = PAD[id] || [0, 0, 0]; w += mx * 2; h += my + mb; G.foeFrames[id] = cyc; G.FOE_SIZE[id] = [w, h]; for (const k of [0, 1, 2, 'a']) G.atlas.define('f:' + id + (k ? '~' + k : ''), () => { const S = new Sculpt(w, h, mx, my); fn(S, k === 'a' ? 1 : k, k === 'a'); return S.render(); }); };
  /* 裏で描いた絵を受け取る。順番は今いる土地から */
  G.prepFoes = ids => { const q = []; for (const id of ids) q.push('f:' + id); for (const id of ids) if (G.foeFrames[id]) q.push('f:' + id + '~1', 'f:' + id + '~2', 'f:' + id + '~a'); try { const w = new Worker('js/worker.js'); w.onmessage = e => { const m = e.data; if (!G.atlas.map[m.n]) G.atlas.add(m.n, m); }; w.onerror = () => { G.foeSync = true; }; w.postMessage(q); } catch (e) { G.foeSync = true; } };
  const ready = (n, id) => G.foeSync || G.atlas.map[n] ? n : 'f:' + id;
  G.foeSprite = (id, t, atk) => { const c = G.foeFrames[id]; if (!c) return 'f:' + id; if (atk) return ready('f:' + id + '~a', id); const k = c[Math.floor(t * 3.2) % c.length]; return k ? ready('f:' + id + '~' + k, id) : 'f:' + id; };
})();
