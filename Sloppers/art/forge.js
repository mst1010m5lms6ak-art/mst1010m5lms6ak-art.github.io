/* 点を打つための道具箱。形から素材と色の段を決め、最後に色へ直す。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {};
  const L = (() => { const v = [-0.46, -0.66, 0.6], l = Math.hypot(...v); return v.map(a => a / l); })();
  SL.L = L;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lut = (T, v) => {
    if (v <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (v <= T[i][0]) { const a = T[i - 1], b = T[i]; return a[1] + (b[1] - a[1]) * (v - a[0]) / (b[0] - a[0]); }
    return T[T.length - 1][1];
  };
  /* なめらかな曲線。点の4番目以降ではなく pts[i].c で角を立てる（[x,y,'c']） */
  function spline(pts, closed, res, dims) {
    dims = dims || 2; const n = pts.length, out = [], segs = closed ? n : n - 1;
    const at = i => closed ? pts[(i % n + n) % n] : pts[clamp(i, 0, n - 1)];
    for (let i = 0; i < segs; i++) {
      const p0 = at(i - 1), p1 = at(i), p2 = at(i + 1), p3 = at(i + 2);
      const c1 = p1[2] === 'c', c2 = p2[2] === 'c';
      const len = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), k = (c1 && c2) ? 1 : clamp(Math.ceil(len / (res || 1.5)), 2, 24);
      for (let j = 0; j < k; j++) {
        const t = j / k, t2 = t * t, t3 = t2 * t, q = [];
        for (let d = 0; d < dims; d++) {
          const m1 = c1 ? (p2[d] - p1[d]) : (p2[d] - p0[d]) / 2, m2 = c2 ? (p2[d] - p1[d]) : (p3[d] - p1[d]) / 2;
          q.push((2 * t3 - 3 * t2 + 1) * p1[d] + (t3 - 2 * t2 + t) * m1 + (-2 * t3 + 3 * t2) * p2[d] + (t3 - t2) * m2);
        }
        out.push(q);
      }
    }
    if (!closed) out.push(pts[n - 1].slice(0, dims));
    return out;
  }
  SL.spline = spline; SL.clamp = clamp;

  /* 小さな面の割れ目。64四方で繰り返す不ぞろいな升目に、升ごとの明るさを入れておく。
     面の上の位置で引くので、体が動いても模様は肌に付いたまま動く */
  const CELL = (() => { const N = 64, g = 4, n = N / g, rnd = (a, b, k) => { const q = Math.sin(a * 127.1 + b * 311.7 + k * 74.7) * 43758.5453; return q - Math.floor(q); }, T = new Float32Array(N * N);
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let bd = 1e9, bv = 0; const cx = Math.floor(x / g), cy = Math.floor(y / g); for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const a = (cx + i + n) % n, b = (cy + j + n) % n, dx = (cx + i + rnd(a, b, 1)) * g - x, dy = (cy + j + rnd(a, b, 2)) * g - y, d = dx * dx * 0.55 + dy * dy; if (d < bd) { bd = d; bv = rnd(a, b, 3) - 0.5; } } T[y * N + x] = bv; }
    return (u, v) => T[(Math.floor(v) & 63) * 64 + (Math.floor(u) & 63)]; })();

  class Forge {
    constructor(w, h) {
      this.w = this.W = w; this.h = this.H = h; const N = w * h;
      this.mat = new Uint16Array(N); this.val = new Float32Array(N); this.nx = new Float32Array(N); this.ny = new Float32Array(N);
      this.lock = new Uint8Array(N); this.pid = new Uint16Array(N); this.mask = new Uint8Array(N); this.pc = 0;
      this._lv = new Uint8Array(N); this._ol = new Uint8Array(N); this._src = new Uint8Array(N); this._msrc = new Uint16Array(N);
      this._cnt = new Uint8Array(8); this._xs = []; this._tb = null;
      this.m = [1, 0, 0, 1, 0, 0]; this.st = [];
      this.tags = {};
    }
    clear() { this.mat.fill(0); this.val.fill(0); this.nx.fill(0); this.ny.fill(0); this.lock.fill(0); this.pid.fill(0); this.pc = 0; this.m = [1, 0, 0, 1, 0, 0]; this.st = []; this.tags = {}; this.grain = 0; this.soft = 0; }
    push() { this.st.push(this.m.slice()); return this; }
    pop() { this.m = this.st.pop(); return this; }
    mul(a, b, c, d, e, f) { const m = this.m; this.m = [m[0] * a + m[2] * b, m[1] * a + m[3] * b, m[0] * c + m[2] * d, m[1] * c + m[3] * d, m[0] * e + m[2] * f + m[4], m[1] * e + m[3] * f + m[5]]; return this; }
    move(x, y) { return this.mul(1, 0, 0, 1, x, y); }
    turn(a, x, y) { const c = Math.cos(a), s = Math.sin(a); if (x !== undefined) this.move(x, y); this.mul(c, s, -s, c, 0, 0); if (x !== undefined) this.move(-x, -y); return this; }
    size(sx, sy, x, y) { if (x !== undefined) this.move(x, y); this.mul(sx, 0, 0, sy, 0, 0); if (x !== undefined) this.move(-x, -y); return this; }
    pt(x, y) { const m = this.m; return [m[0] * x + m[2] * y + m[4], m[1] * x + m[3] * y + m[5]]; }
    scl() { return Math.sqrt(Math.abs(this.m[0] * this.m[3] - this.m[1] * this.m[2])); }

    /* 面を塗る共通部。o.refl は [素材, しきい, 段]。norm(x,y) は [nx,ny,nz,u,v] を返す。hold(u,v) が真の点は、仕上げの均しから守る */
    _put(x0, y0, x1, y1, o, norm) {
      const { W, H, mask, mat, val } = this, M = SL.M[o.mat], T = o.lut ? SL.LUT[o.lut] : M.lut, id = ++this.pc;
      const on = o.on ? [].concat(o.on).map(k => typeof k === 'number' ? -k : SL.M[k].id) : null;
      const cut = i => on && !(on.includes(mat[i]) || on.includes(-this.pid[i]));
      x0 = Math.max(0, x0); y0 = Math.max(0, y0); x1 = Math.min(W - 1, x1); y1 = Math.min(H - 1, y1);
      if (!on) {
        /* 下にある物へ落ちる影と、重なりの境目 */
        const sep = o.sep === undefined ? 1.6 : o.sep, cast = (o.cast || 0) * Math.min(1, this.scl()), ca = o.castA || 1.2;
        if (sep || cast) {
          const e = Math.ceil(Math.max(cast * 1.2, 1)) + 1, cs = cast;
          for (let y = Math.max(0, y0 - e); y <= Math.min(H - 1, y1 + e); y++) for (let x = Math.max(0, x0 - e); x <= Math.min(W - 1, x1 + e); x++) {
            const i = y * W + x; if (mask[i] || !mat[i] || this.lock[i] === 2) continue;
            let d = 0;
            if (cast) { const sx = Math.round(x - cs * 0.45), sy = Math.round(y - cs * 0.9); if (sx >= 0 && sy >= 0 && sx < W && sy < H) { if (mask[sy * W + sx]) d = ca; else { const hx = Math.round(x - cs * 0.22), hy = Math.round(y - cs * 0.45); if (mask[hy * W + hx]) d = ca; } } }
            if (sep) {
              const near = (x > 0 && mask[i - 1]) || (x < W - 1 && mask[i + 1]) || (y > 0 && mask[i - W]) || (y < H - 1 && mask[i + W]);
              if (near) d = Math.max(d, sep);
            }
            if (d) val[i] = Math.max(o.sepMin || 0, val[i] - d);
          }
        }
      }
      const inv = this._inv(), z = this.scl(), gr = o.grain !== undefined ? o.grain : o.lvl === undefined && o.dv === undefined ? this.grain : 0, gs = o.gs || [0, 0];
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * W + x; if (!mask[i]) continue; mask[i] = 0;
        if (cut(i)) continue;
        if (o.dv !== undefined) { val[i] += o.dv; continue; }
        if (o.keep) { mat[i] = M.id; if (o.bias) val[i] += o.bias; continue; }
        const n = norm(x + 0.5, y + 0.5);
        let nx = n[0] + (o.tx || 0), ny = n[1] + (o.ty || 0), nz = n[2]; const l = Math.hypot(nx, ny, nz) || 1; nx /= l; ny /= l; nz /= l;
        let v = o.lvl !== undefined ? o.lvl : lut(T, nx * L[0] + ny * L[1] + nz * L[2]) + (o.bias || 0);
        if (gr) v += gr * (gs[0] ? CELL(n[3] * gs[0] + id * 17, n[4] * gs[1] + id * 29) : CELL((inv[0] * (x + 0.5) + inv[2] * (y + 0.5) + inv[4]) * z + id * 17, (inv[1] * (x + 0.5) + inv[3] * (y + 0.5) + inv[5]) * z + id * 29));
        if (o.tex) { const X = inv[0] * (x + 0.5) + inv[2] * (y + 0.5) + inv[4], Y = inv[1] * (x + 0.5) + inv[3] * (y + 0.5) + inv[5]; v += o.tex(X, Y, n[3], n[4], nx * L[0] + ny * L[1] + nz * L[2]) || 0; }
        if (o.min !== undefined && v < o.min) v = o.min; if (o.max !== undefined && v > o.max) v = o.max;
        /* 照り返し。光の反対側の縁だけを別の素材に替える */
        const rf = o.refl && !(o.pick && o.pick(n[3], n[4])) && nx * L[0] + ny * L[1] + nz * L[2] < o.refl[1] && nx * nx + ny * ny > 0.5; if (rf) v = o.refl[2];
        mat[i] = rf ? SL.M[o.refl[0]].id : o.pick ? SL.M[o.pick(n[3], n[4]) || o.mat].id : M.id; val[i] = v; this.nx[i] = nx; this.ny[i] = ny; this.pid[i] = id; this.lock[i] = o.lock || (o.hold && o.hold(n[3], n[4]) ? 1 : 0);
      }
      if (o.tag) this.tags[o.tag] = id;
      return id;
    }
    _inv() { const m = this.m, d = m[0] * m[3] - m[1] * m[2]; return [m[3] / d, -m[1] / d, -m[2] / d, m[0] / d, (m[2] * m[5] - m[3] * m[4]) / d, (m[1] * m[4] - m[0] * m[5]) / d]; }

    /* 閉じた形。form: round / flat / sphere / cylx / cyly */
    shape(pts, o) {
      const { W, H, mask } = this; let P = o.raw ? pts : spline(pts, true, o.res || 1.5); P = P.map(p => this.pt(p[0], p[1]));
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of P) { x0 = Math.min(x0, p[0]); x1 = Math.max(x1, p[0]); y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      const X0 = Math.max(0, Math.floor(x0)), Y0 = Math.max(0, Math.floor(y0)), X1 = Math.min(W - 1, Math.ceil(x1)), Y1 = Math.min(H - 1, Math.ceil(y1)), n = P.length;
      const xs = this._xs;
      for (let y = Y0; y <= Y1; y++) {
        const c = y + 0.5; xs.length = 0;
        for (let i = 0, j = n - 1; i < n; j = i++) { const a = P[i], b = P[j]; if ((a[1] > c) !== (b[1] > c)) xs.push(a[0] + (c - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) for (let x = Math.max(X0, Math.ceil(xs[k] - 0.5)); x <= Math.min(X1, Math.floor(xs[k + 1] - 0.5)); x++) mask[y * W + x] = 1;
      }
      const f = o.form || 'round', cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, rx = (x1 - x0) / 2 || 1, ry = (y1 - y0) / 2 || 1;
      let norm;
      if (o.lvl !== undefined && !o.tex || o.dv !== undefined || o.keep || f === 'flat') norm = () => [0, 0, 1, 0, 0];
      else if (f === 'sphere') norm = (x, y) => { const a = (x - cx) / rx, b = (y - cy) / ry, q = Math.min(0.98, a * a + b * b); return [a, b, Math.sqrt(1 - q), a, b]; };
      else if (f === 'cylx') norm = (x, y) => { const a = clamp((x - cx) / rx, -0.98, 0.98); return [a, 0, Math.sqrt(1 - a * a), a, (y - cy) / ry]; };
      else if (f === 'cyly') norm = (x, y) => { const b = clamp((y - cy) / ry, -0.98, 0.98); return [0, b, Math.sqrt(1 - b * b), (x - cx) / rx, b]; };
      else {
        const R = (o.r || Math.min(rx, ry) / this.scl()) * this.scl();
        const step = Math.max(1, Math.floor(n / 90)), Q = P.filter((_, i) => i % step === 0), m = Q.length;
        norm = (x, y) => {
          let bd = 1e18, bx = 0, by = 0, wx = 0, wy = 0;
          for (let i = 0, j = m - 1; i < m; j = i++) {
            const ax = Q[j][0], ay = Q[j][1], dx = Q[i][0] - ax, dy = Q[i][1] - ay, q = dx * dx + dy * dy || 1e-9; let t = ((x - ax) * dx + (y - ay) * dy) / q; t = t < 0 ? 0 : t > 1 ? 1 : t;
            const ex = ax + dx * t - x, ey = ay + dy * t - y, d = ex * ex + ey * ey; if (d < bd) { bd = d; bx = ex; by = ey; }
            const w = Math.sqrt(q) / (d * d + 0.5); wx += ex * w; wy += ey * w;   /* 周囲の縁からの引き合いで、稜線の割れを均す */
          }
          const d = Math.sqrt(bd), t = Math.min(1, d / R), lat = 1 - t, wl = Math.hypot(wx, wy) || 1; let ox = wx / wl * 0.6 + (d ? bx / d : 0) * 0.4, oy = wy / wl * 0.6 + (d ? by / d : 0) * 0.4; const ol = Math.hypot(ox, oy) || 1;
          return [ox / ol * lat, oy / ol * lat, Math.sqrt(Math.max(0.02, 1 - lat * lat)), d / this.scl(), t];
        };
      }
      return this._put(X0, Y0, X1, Y1, this.grain && f !== 'round' && f !== 'flat' ? Object.assign({ gs: [Math.round(rx), Math.round(ry)] }, o) : o, norm);
    }
    rect(x, y, w, h, o) { return this.shape([[x, y], [x + w, y], [x + w, y + h], [x, y + h]], Object.assign({ raw: 1 }, o)); }
    ell(cx, cy, rx, ry, o) { const p = [], n = Math.max(12, Math.ceil((rx + ry) * 1.6)); for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; p.push([cx + Math.cos(a) * rx, cy + Math.sin(a) * ry]); } return this.shape(p, Object.assign({ raw: 1, form: 'sphere' }, o)); }

    /* 太さの変わる管。点は [x,y,半径]。後ろの節ほど手前に重なる。戻り値の C は節の列 */
    tube(pts, o) {
      const { W, H, mask } = this, k = this.scl(), C = spline(pts, false, o.res || 2, 3).map(p => { const q = this.pt(p[0], p[1]); return [q[0], q[1], Math.max(0.35, p[2]) * k, 0]; });
      let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (let i = 0; i < C.length; i++) { const c = C[i]; if (i) c[3] = C[i - 1][3] + Math.hypot(c[0] - C[i - 1][0], c[1] - C[i - 1][1]); x0 = Math.min(x0, c[0] - c[2]); x1 = Math.max(x1, c[0] + c[2]); y0 = Math.min(y0, c[1] - c[2]); y1 = Math.max(y1, c[1] + c[2]); }
      const X0 = Math.max(0, Math.floor(x0)), Y0 = Math.max(0, Math.floor(y0)), X1 = Math.min(W - 1, Math.ceil(x1)), Y1 = Math.min(H - 1, Math.ceil(y1)), ww = X1 - X0 + 1, hh = Y1 - Y0 + 1;
      if (ww <= 0 || hh <= 0) return 0;
      const sz = ww * hh; let tb = this._tb;
      if (!tb || tb.cap < sz) tb = this._tb = { cap: sz, U: new Float32Array(sz), V: new Float32Array(sz), NX: new Float32Array(sz), NY: new Float32Array(sz), RR: new Float32Array(sz), jump: new Uint8Array(sz) };
      const { U, V, NX, NY, RR, jump } = tb, tot = C[C.length - 1][3] || 1;
      U.fill(-1, 0, sz); jump.fill(0, 0, sz);
      for (let i = 1; i < C.length; i++) {
        const a = C[i - 1], b = C[i], dx = b[0] - a[0], dy = b[1] - a[1], q = dx * dx + dy * dy || 1e-9, l = Math.sqrt(q), r = Math.max(a[2], b[2]);
        const bx0 = Math.max(X0, Math.floor(Math.min(a[0], b[0]) - r)), bx1 = Math.min(X1, Math.ceil(Math.max(a[0], b[0]) + r)), by0 = Math.max(Y0, Math.floor(Math.min(a[1], b[1]) - r)), by1 = Math.min(Y1, Math.ceil(Math.max(a[1], b[1]) + r));
        for (let y = by0; y <= by1; y++) for (let x = bx0; x <= bx1; x++) {
          const px = x + 0.5 - a[0], py = y + 0.5 - a[1]; let t = (px * dx + py * dy) / q; const cap = t < 0 || t > 1; t = t < 0 ? 0 : t > 1 ? 1 : t;
          const ex = px - dx * t, ey = py - dy * t, rr = a[2] + (b[2] - a[2]) * t, d = Math.hypot(ex, ey); if (d > rr) continue;
          const j = (y - Y0) * ww + x - X0, u = a[3] + l * t, old = U[j];
          if (old >= 0 && u - old < rr * 2.2 && d / rr > Math.hypot(NX[j], NY[j])) continue;
          U[j] = u; NX[j] = ex / rr; NY[j] = ey / rr; RR[j] = rr; V[j] = (ex * -dy + ey * dx) / l / rr; mask[y * W + x] = 1;
        }
      }
      /* 自分自身に重なった所の境目 */
      for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) {
        const j = y * ww + x, uj = U[j]; if (uj < 0) continue; const th = uj + RR[j] * 2;
        if ((x + 1 < ww && U[j + 1] > th) || (x > 0 && U[j - 1] > th) || (y + 1 < hh && U[j + ww] > th) || (y > 0 && U[j - ww] > th)) jump[j] = 1;
      }
      const norm = (x, y) => { const j = (Math.floor(y) - Y0) * ww + Math.floor(x) - X0, a = NX[j], b = NY[j], q = Math.min(0.98, a * a + b * b); return [a, b, Math.sqrt(1 - q), U[j] / tot, V[j]]; };
      const t0 = o.tex, sepS = o.self === undefined ? 2 : o.self;
      const id = this._put(X0, Y0, X1, Y1, this.grain ? Object.assign({ gs: [Math.round(tot / 4) * 4, 7] }, o) : o, norm);
      if (sepS) for (let y = 0; y < hh; y++) for (let x = 0; x < ww; x++) if (jump[y * ww + x]) { const i = (y + Y0) * W + x + X0; if (this.pid[i] === id) this.val[i] = Math.max(0.6, this.val[i] - sepS); }
      this.lastTube = { C, tot, k };
      return id;
    }
    /* 線。1点幅では角の余り点を抜く */
    line(pts, o) {
      const P = (o.raw || pts.length < 3 ? pts : spline(pts, false, 1.2)).map(p => this.pt(p[0], p[1])), M = SL.M[o.mat], w = (o.w || 1) * Math.min(1, this.scl());
      if (w > 1) { const inv = this.m; this.m = [1, 0, 0, 1, 0, 0]; const n = P.length, k = 1; const id = this.tube(P.map((p, i) => { const e = o.taper ? Math.sin(Math.PI * clamp((i + 0.6) / (n + 0.2), 0, 1)) * 0.7 + 0.3 : 1; return [p[0], p[1], Math.max(0.45, w * 0.5 * k * e * (o.thin || 0.85))]; }), Object.assign({ sep: 0, res: 3, self: 0 }, o, { w: undefined })); this.m = inv; return id; }
      const px = []; let lx = null, ly = null;
      for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], n = Math.max(1, Math.ceil(Math.max(Math.abs(b[0] - a[0]), Math.abs(b[1] - a[1])) * 2)); for (let j = 0; j <= n; j++) { const x = Math.floor(a[0] + (b[0] - a[0]) * j / n), y = Math.floor(a[1] + (b[1] - a[1]) * j / n); if (x !== lx || y !== ly) { px.push([x, y]); lx = x; ly = y; } } }
      const out = []; for (let i = 0; i < px.length; i++) { const a = out[out.length - 1], b = px[i], c = px[i + 1]; if (a && c && a[0] !== c[0] && a[1] !== c[1] && ((a[0] === b[0] && b[1] === c[1]) || (a[1] === b[1] && b[0] === c[0]))) continue; out.push(b); }
      const on = o.on ? [].concat(o.on).map(k => SL.M[k].id) : null;
      for (const [x, y] of out) this._dot(x, y, M, o, on);
    }
    _dot(x, y, M, o, on) {
      if (x < 0 || y < 0 || x >= this.W || y >= this.H) return; const i = y * this.W + x; if (on && !on.includes(this.mat[i])) return; if (o.off && !this.mat[i]) return;
      if (o.dv !== undefined) { this.val[i] += o.dv; return; }
      if (!this.mat[i]) { this.nx[i] = 0; this.ny[i] = 0; }
      if (M) this.mat[i] = M.id; if (o.lvl !== undefined) this.val[i] = o.lvl; this.lock[i] = o.lock === undefined ? 1 : o.lock;
    }
    dot(x, y, o) { const p = this.pt(x + 0.5, y + 0.5); this._dot(Math.floor(p[0]), Math.floor(p[1]), SL.M[o.mat], o, o.on ? [].concat(o.on).map(k => SL.M[k].id) : null); }
    /* 手打ちの点図。key: 文字→[素材,段]。整数位置へ吸着。
       rim: 下の絵との境に輪郭色を置く / flip: 左右反転 / skew: 行ごとの横ずれ */
    stamp(rows, x, y, key, o) {
      o = o || {}; const p = this.pt(x, y), X = Math.round(p[0]), Y = Math.round(p[1]), n = rows.length, L = [], m = this.m, mir = m[0] * m[3] - m[1] * m[2] < 0; /* 鏡に映した座標では点図も裏返す */
      rows.forEach((r, j) => { const s = o.skew ? Math.round(o.skew * (n - 1 - j)) : 0; for (let i = 0; i < r.length; i++) { const k = key[r[o.flip ? r.length - 1 - i : i]]; if (k) L.push([mir ? X - 1 - i - s : X + i + s, Y + j, k]); } });
      this.dots(L, o.rim);
    }
    /* 点の束。rim を付けると、束の外周のうち既に絵がある所だけを暗くする。1=輪郭色 2=その場の素材のいちばん暗い段 */
    dots(L, rim) {
      const { W, H } = this; if (rim) { const own = new Set(L.map(q => q[1] * W + q[0])); for (const q of L) for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = q[0] + a, y = q[1] + b, i = y * W + x; if (x < 0 || y < 0 || x >= W || y >= H || own.has(i) || !this.mat[i]) continue; if (rim === 2 && this.val[i] < 1) continue; this.val[i] = rim === 2 ? 1 : 0; this.lock[i] = 2; } }
      for (const q of L) this._dot(q[0], q[1], SL.M[q[2][0]], { lvl: q[2][1], lock: 2 }, null);
    }

    /* 動かない部分を別に描いておき、位置だけずらして写す */
    blit(src, dx, dy) {
      const { W, H } = this; dx = Math.round(dx); dy = Math.round(dy);
      for (let y = Math.max(0, dy); y < Math.min(H, H + dy); y++) for (let x = Math.max(0, dx); x < Math.min(W, W + dx); x++) { const j = (y - dy) * W + x - dx, i = y * W + x; if (src.mat[j]) { this.mat[i] = src.mat[j]; this.val[i] = src.val[j]; this.nx[i] = src.nx[j]; this.ny[i] = src.ny[j]; this.lock[i] = src.lock[j]; this.pid[i] = 0; } }
    }
    /* 仕上げ: 段へ丸め、はぐれ点を均し、輪郭を置く */
    finish(o) {
      o = o || {}; const { W, H, mat, val, lock } = this, N = W * H, lv = this._lv, ol = this._ol, src = this._src, cnt = this._cnt;
      lv.fill(0); ol.fill(0);
      for (let i = 0; i < N; i++) if (mat[i]) lv[i] = clamp(Math.round(val[i]), 0, 7);
      for (let pass = 0; pass < 2; pass++) {
        src.set(lv); const lim = pass ? 0 : 1;
        for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) {
          const i = y * W + x, m0 = mat[i]; if (!m0 || lock[i]) continue; const c = src[i]; let same = 0, n = 0;
          cnt[0] = cnt[1] = cnt[2] = cnt[3] = cnt[4] = cnt[5] = cnt[6] = cnt[7] = 0;
          let j = i - 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i + 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i - W; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i + W; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i - W - 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i - W + 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i + W - 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          j = i + W + 1; if (mat[j] === m0) { n++; const s = src[j]; if (s === c) same++; else cnt[s]++; }
          if (n >= 4 && same <= lim) { let b = c, bn = 0; for (let k = 0; k < 8; k++) if (cnt[k] > bn) { bn = cnt[k]; b = k; } if (bn >= 3) lv[i] = b; }
        }
      }
      /* 内側の線。黒で囲むと漫画の描線になるので、まわりの明るさに合わせた地色の暗い段へ替える。点図の黒（目や口）は残す */
      if (this.soft) { src.set(lv); for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x; if (!mat[i] || src[i] || lock[i] === 2 || !mat[i - 1] || !mat[i + 1] || !mat[i - W] || !mat[i + W]) continue; lv[i] = Math.max(src[i - 1], src[i + 1], src[i - W], src[i + W]) >= 5 ? 2 : 1; } }
      if (o.outline !== 0) {
        const msrc = this._msrc, em = o.em === undefined ? 1 : o.em, mats = SL.mats; msrc.set(mat);
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          const i = y * W + x; if (msrc[i]) continue; let b = -1, bl = 99;
          if (x + 1 < W) { const j = i + 1, m = msrc[j]; if (m && !(mats[m].em >= em) && lv[j] < bl) { b = j; bl = lv[j]; } }
          if (x > 0) { const j = i - 1, m = msrc[j]; if (m && !(mats[m].em >= em) && lv[j] < bl) { b = j; bl = lv[j]; } }
          if (y + 1 < H) { const j = i + W, m = msrc[j]; if (m && !(mats[m].em >= em) && lv[j] < bl) { b = j; bl = lv[j]; } }
          if (y > 0) { const j = i - W, m = msrc[j]; if (m && !(mats[m].em >= em) && lv[j] < bl) { b = j; bl = lv[j]; } }
          if (b >= 0) { mat[i] = msrc[b]; lv[i] = 0; ol[i] = 1; }
        }
        /* 絵の内側に三点以下だけ透ける小穴は、汚れに見えるので輪郭の色で塞ぐ */
        for (let i = W + 1; i < N - W - 1; i++) {
          if (mat[i] || !mat[i - 1] || !mat[i - W]) continue; const q = [i]; let k = 0;
          for (; k < q.length && q.length < 4; k++) {
            const p = q[k];
            if (p + 1 < N && !mat[p + 1] && !q.includes(p + 1)) q.push(p + 1);
            if (p - 1 >= 0 && !mat[p - 1] && !q.includes(p - 1)) q.push(p - 1);
            if (p + W < N && !mat[p + W] && !q.includes(p + W)) q.push(p + W);
            if (p - W >= 0 && !mat[p - W] && !q.includes(p - W)) q.push(p - W);
          }
          if (q.length < 4) for (const j of q) { mat[j] = mat[i - 1]; lv[j] = 0; ol[j] = 1; }
        }
      }
      this.lv = lv; this.ol = ol; return this;
    }
    rgba() {
      const N = this.W * this.H, o = new Uint8ClampedArray(N * 4); for (let i = 0; i < N; i++) if (this.mat[i]) { const c = SL.mats[this.mat[i]].ramp[this.lv[i]]; o[i * 4] = c[0]; o[i * 4 + 1] = c[1]; o[i * 4 + 2] = c[2]; o[i * 4 + 3] = 255; } return o;
    }
  }
  /* 要の姿勢を並べ、間のコマを描き起こすための補間。
     key: { t:ミリ秒, e:緩急, p:姿勢 }。整数で切り替える値は名前を s 引数で渡す */
  const EASE = { l: t => t, i: t => t * t, o: t => 1 - (1 - t) * (1 - t), io: t => t * t * (3 - 2 * t), b: t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2), h: () => 0 };
  const lerp = (a, b, t) => Array.isArray(a) ? a.map((v, i) => lerp(v, b[i], t)) : typeof a === 'number' && typeof b === 'number' ? a + (b - a) * t : (t < 1 ? a : b);
  SL.keys = function (base, keys, fps, step) {
    const K = []; let prev = base; for (const k of keys) { prev = Object.assign({}, prev, k.p); K.push({ t: k.t, e: EASE[k.e || 'io'], p: prev }); }
    const out = [], end = K[K.length - 1].t, dt = 1000 / fps, n = Math.round(end / dt); let i = 1;
    for (let q = 0; q < n; q++) { const t = q * dt; while (i < K.length - 1 && t >= K[i].t) i++; const a = K[i - 1], b = K[i], u = clamp((t - a.t) / (b.t - a.t), 0, 1), w = b.e(u), p = {}; for (const k in b.p) p[k] = a.p[k] === undefined ? b.p[k] : step.includes(k) ? (u < 0.5 ? a.p[k] : b.p[k]) : lerp(a.p[k], b.p[k], w); out.push({ d: dt, p }); }
    return out;
  };
  /* 歩きのコマ。fn(進み 0〜1, 角度, g)。g は足の置き場 [x, y] を返す。前半は地面に着いたまま後ろへ流れ、後半は上げて前へ戻す */
  const foot = (x, y, u, s, l) => { u -= Math.floor(u); if (u < 0.5) return [x + s * (1 - 4 * u), y]; const k = (u - 0.5) * 2; return [x + s * (2 * k * k * (3 - 2 * k) - 1), y - l * Math.sin(Math.PI * k)]; };
  SL.gait = (n, ms, fn) => Array.from({ length: n }, (_, i) => ({ d: ms, p: fn(i / n, i / n * Math.PI * 2, foot) }));
  /* 遅れてついてくる量。体の動きをばねで追わせ、差を p.d1（髪・外套の中ほど）と p.d2・p.u2（裾の横と縦）に書き込む。
     体が右へ走れば布は左へ残り、止まれば行き過ぎてから戻る */
  SL.trail = function (L) {
    const q = [0, 0, 0].map(() => [0, 0]), X = p => p.x + (p.lean || 0) * 34, Y = p => p.y + (p.jy || 0), g = [[X, 210, 17], [X, 90, 11], [Y, 90, 12]], soft = (v, m) => m * Math.tanh(v / m); g.forEach((k, i) => { q[i][0] = k[0](L[0].p); });
    return L.map(f => { for (let n = 0; n < 8; n++) { const h = f.d / 8000; g.forEach((k, i) => { q[i][1] += ((k[0](f.p) - q[i][0]) * k[1] - q[i][1] * k[2]) * h; q[i][0] += q[i][1] * h; }); } return { d: f.d, p: Object.assign({}, f.p, { d1: soft(q[0][0] - X(f.p), 7), d2: soft(q[1][0] - X(f.p), 10), u2: soft(q[2][0] - Y(f.p), 8) }) }; });
  };
  /* 重なりの順。表 Z は「部品名: 手前ほど大きい数」。部品は好きな順に登録してよく、go で必ず奥から描く。
     表に無い名前は受け付けない。z を渡すと、その姿勢のときだけ順を変えられる */
  SL.stack = function (f, Z) {
    const L = [], put = (name, fn, z) => { if (!(name in Z)) throw new Error('重なりの表に無い部品: ' + name); L.push([z === undefined ? Z[name] : z, L.length, name, f.m.slice(), fn]); };
    put.go = () => { const m = f.m; L.sort((a, b) => a[0] - b[0] || a[1] - b[1]); for (const q of L) { f.m = q[3]; f.now = q[2]; q[4](); } f.m = m; f.now = ''; };
    return put;
  };
  SL.Forge = Forge;

  /* ボスが使う面の模様。どれも明るさの足し引きを返す
     sinew: 手足の長さに沿う筋 / strand: 毛束の中の毛筋 / fold: 布のひだ（X の間隔 w、下へ行くほど曲がる k） */
  const hash = (a, b) => { const q = Math.sin(a * 91.7 + b * 47.3) * 43758.5; return q - Math.floor(q); };
  SL.tx = {
    hash,
    sinew: (k, m) => (X, Y, u, v) => { const q = Math.sin(v * 7.4 + Math.sin(u * 5 + (m || 0)) * 1.3 + (m || 0)); return (q > 0.55 ? 0.95 : q < -0.6 ? -1.15 : 0) * (k || 1); },
    strand: (k, m) => (X, Y, u, v) => { const q = Math.sin(v * 8 + u * 3 + (m || 0)); return (q > 0.45 ? 1 : q < -0.5 ? -1.2 : 0) * (k || 1) + (u > 0.72 ? 0.7 : 0); },
    fold: (w, k, m) => (X, Y) => { const q = Math.sin((X + Math.sin(Y * 0.045 + (m || 0)) * k) / w * 6.283); return q > 0.62 ? 1.3 : q > 0.1 ? 0.3 : q < -0.66 ? -1.9 : -0.6; },
    fur: (k, z) => (X, Y, u, v, l) => { if (z) { X *= z; Y *= z; } const t = Y - X * k + 200, j = Math.floor(t / 3.4), x = X + (j % 2) * 4 + 200, i = Math.floor(x / 8), fx = x - i * 8, fy = t - j * 3.4, h = hash(i, j), on = fy < 2.4 - fx * 0.3 + h * 0.8 && fx < 7; if (!on) return h > 0.5 ? -0.5 : 0; return l > 0.75 ? (h > 0.55 ? -1.2 : 0.4) : l > 0.05 ? (h > 0.45 ? 1.4 : -1.2) : h > 0.55 ? 1.1 : -0.4; }
  };

  /* 3D空間(x右前・y下・z手前側面)から2D画面座標[sx,sy,depth]への共通3/4見下ろし投影。
     敵ボス比較スタジオ(clay.js)の頂点シェーダと完全同一の数式を共有する。 */
  SL.cam3 = (yaw, pitch, ox, oy) => {
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const dx = ox || 0, dy = oy || 0;
    const p = (x, y, z) => {
      const x1 = x * cy + z * sy, z1 = -x * sy + z * cy;
      return [x1 + dx, y * cp - z1 * sp + dy, y * sp + z1 * cp];
    };
    const xy = (x, y, z) => { const q = p(x, y, z); return [q[0], q[1]]; };
    const tube = (f, pts3, o) => f.tube(pts3.map(q => { const a = p(q[0], q[1], q[2]); return [a[0], a[1], q[3]]; }), o);
    const line = (f, pts3, o) => f.line(pts3.map(q => xy(q[0], q[1], q[2])), o);
    const face = (f, pts3, o) => f.shape(pts3.map(q => xy(q[0], q[1], q[2])), Object.assign({ raw: 1 }, o));
    /* カメラから見える面のみバックフェースカリングして3面立体箱を描く */
    const box = (f, x0, y0, z0, x1, y1, z1, o) => {
      const m = o.mat, sM = o.side || m, fM = o.front || m, tM = o.top || m;
      const base = Object.assign({}, o); delete base.side; delete base.front; delete base.top; delete base.sideBias; delete base.frontBias; delete base.topBias;
      const faces = [
        { n: [-1, 0, 0], pts: [[x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]], mat: sM, bias: (o.bias || 0) - 0.35, form: 'cylx' },
        { n: [1, 0, 0],  pts: [[x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]], mat: fM, bias: (o.bias || 0) + (o.frontBias !== undefined ? o.frontBias : -0.10), form: o.frontForm || 'cyly' },
        { n: [0, 0, -1], pts: [[x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]], mat: sM, bias: (o.bias || 0) - 0.35, form: 'cylx' },
        { n: [0, 0, 1],  pts: [[x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]], mat: sM, bias: (o.bias || 0) + (o.sideBias !== undefined ? o.sideBias : 0.18), form: o.sideForm || 'cylx' },
        { n: [0, -1, 0], pts: [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]], mat: tM, bias: (o.bias || 0) + (o.topBias !== undefined ? o.topBias : 0.42), form: o.topForm || 'cyly' }
      ];
      const vis = [];
      for (const q of faces) {
        const nz1 = -q.n[0] * sy + q.n[2] * cy, nz2 = q.n[1] * sp + nz1 * cp;
        if (nz2 <= 0.02) continue;
        let cz = 0; for (const v of q.pts) cz += p(v[0], v[1], v[2])[2];
        vis.push([cz / q.pts.length, q]);
      }
      vis.sort((a, b) => a[0] - b[0]);
      for (const [, q] of vis) face(f, q.pts, Object.assign({}, base, { mat: q.mat, bias: q.bias, form: q.form }));
    };
    return { yaw, pitch, p, xy, tube, line, face, box };
  };
})(typeof window !== 'undefined' ? window : globalThis);
