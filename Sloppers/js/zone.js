'use strict';
/* 地形: 高さ、地面、置物、光の焼き込み、立体の組み立て。世界と戦場で共用する */
(() => {
  const LR = 4;
  class Zone {
    constructor(W, H, ys = 1.354) { this.ys = ys; this.geo = []; this.lots = []; this.W = W; this.H = H; const n = W * H; this.hgt = new Float32Array(n); this.gnd = new Uint8Array(n); this.reg = new Uint8Array(n); this.blk = new Uint8Array(n); this.road = new Uint8Array(n); this.voidT = new Uint8Array(n); this.wat = new Uint8Array(n); this.names = ['void']; this.props = []; this.lights = []; this.tall = new Float32Array(n); this.keep = new Uint8Array(n); this.gpu = null; }
    i(x, z) { return (z | 0) * this.W + (x | 0); }
    inside(x, z) { return x >= 0 && z >= 0 && x < this.W && z < this.H; }
    tile(n) { let k = this.names.indexOf(n); if (k < 0) { if (/^(sea|wet|brine|pond)0$/.test(n)) G.waterTiles(n.slice(0, -1)); k = this.names.length; this.names.push(n); } return k; }
    h(x, z) { return this.inside(x, z) ? this.hgt[this.i(x, z)] : 0; }
    /* なめらかな足元の高さ */
    y(x, z) { const X = x - .5, Z = z - .5, a = Math.floor(X), b = Math.floor(Z), u = X - a, v = Z - b, c = this.h(x, z), g = (p, q) => { const t = this.h(p, q); return Math.abs(t - c) > .5 ? c : t; }; return G.lerp(G.lerp(g(a, b), g(a + 1, b), u), G.lerp(g(a, b + 1), g(a + 1, b + 1), u), v); }
    walk(x, z, from) { if (!this.inside(x, z)) return false; const i = this.i(x, z); if (this.blk[i] || this.voidT[i] || this.wat[i] === 2) return false; return from == null || Math.abs(this.hgt[i] - from) <= .5; }
    /* 置物。r=当たり判定の半径 */
    prop(n, x, z, o = {}) { const p = { n, x, z, y: this.h(x, z) + (o.dy || 0), r: o.r || 0, s: o.s || 1, flip: !!o.flip, k: o.k || '', g: o.g || null, t: o.t || null, ph: G.hash(x * 10, z * 10) * 6.28 }; this.props.push(p); if (p.r) { const R = Math.ceil(p.r); for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) { const X = Math.floor(x) + a, Z = Math.floor(z) + b; if (this.inside(X, Z) && Math.hypot(X + .5 - x, (Z + .5 - z) * 1.3) < p.r) this.blk[this.i(X, Z)] = 1; } } if (o.tall) { const R = o.tr || 1; for (let b = -R; b <= R; b++) for (let a = -R; a <= R; a++) if (this.inside(x + a, z + b)) { const i = this.i(x + a, z + b); this.tall[i] = Math.max(this.tall[i], o.tall * (1 - Math.hypot(a, b) / (R + 1.4))); } } if (o.l) this.light(x, z + (o.lz || .3), o.l[0], o.l[1], o.l[2] || 1); return p; }
    /* 立体の建物や置物。ry は向き */
    kit(n, x, z, o = {}) { const F = G.KFP[n] || [o.w, o.d, o.h || 3], s = o.s || 1, sd = G.hash(x * 8, z * 8, 77) * 997 | 0; let K; this.lots.push([n, x, z]);
      if (G.SOLID(n)) { K = new G.Kit(this, x, this.h(x, z) + (o.dy || 0), z, s, 0, sd); G.KIT[n](K, o); K.done(); }
      else { const b = G.bakeKit(n, sd % 2, s), y = this.h(x, z) + (o.dy || 0); K = { n: b.n, x: x + b.dx, z: z + b.zf, y, r: 0, s: 1, flip: false, k: '', g: null, t: null, ph: 0, ft: b.ft, bh: b.h, top: (b.h - b.ft + b.zf * Math.sin(G.PITCH)) }; this.props.push(K); for (const p of b.add) this.props.push(Object.assign({}, p, { x: x + p.x, y: y + p.y, z: z + p.z })); } const hw = F[0] * s / 2, hd = F[1] * s / 2; if (hw) for (let b = Math.floor(z - hd); b <= z + hd; b++) for (let a = Math.floor(x - hw); a <= x + hw; a++) if (this.inside(a, b) && Math.abs(a + .5 - x) < hw + .05 && b + .5 > z - hd - .05 && b + .5 < z + hd + .05) { const i = this.i(a, b); if (!o.pass) this.blk[i] = 1; if (b + .5 < z + hd) this.tall[i] = Math.max(this.tall[i], F[2] * s); } /* 正面を木で隠さない */ if (hw) for (let b = Math.floor(z + hd); b < z + hd + 5; b++) for (let a = Math.floor(x - hw - 1); a <= x + hw + 1; a++) if (this.inside(a, b)) this.keep[this.i(a, b)] = 1; return K; }
    light(x, z, r, c, k = 1) { this.lights.push([x, z, r, c[0] * k, c[1] * k, c[2] * k]); }
    /* 光: 環境光+影の付いた日差し+灯り を1枚の絵に焼く */
    bake(amb, sun, dir = [-.62, -.5]) {
      const { W, H } = this, w = W * LR, h = H * LR, c = new Float32Array(w * h * 3), top = new Float32Array(W * H); for (let i = 0; i < W * H; i++) top[i] = this.hgt[i] + this.tall[i];
      const A = [0, 0, 0], S = [0, 0, 0];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const X = (x + .5) / LR, Z = (y + .5) / LR, i = (Z | 0) * W + (X | 0); amb(X, Z, A); sun(X, Z, S); let sh = 1; const h0 = this.hgt[i] + .1;
        if (S[0] + S[1] + S[2] > .05) for (let k = 1; k < 9; k++) { const px = X + dir[0] * k * .7, pz = Z + dir[1] * k * .7; if (px < 0 || pz < 0 || px >= W || pz >= H) break; const o = top[(pz | 0) * W + (px | 0)] - (h0 + k * .62); if (o > 0) { sh = Math.min(sh, 1 - Math.min(1, o * 1.6) * .86); if (sh < .2) break; } }
        /* 段差の根元を暗くする */
        let ao = 1; const n = Z >= 1 ? this.hgt[i - W] - this.hgt[i] : 0, e = X >= 1 ? this.hgt[i - 1] - this.hgt[i] : 0; if (n > .3) ao -= Math.max(0, .34 - (Z % 1) * .5); if (e > .3) ao -= Math.max(0, .26 - (X % 1) * .4);
        const j = (y * w + x) * 3; for (let q = 0; q < 3; q++) c[j + q] = (A[q] + S[q] * sh) * ao;
      }
      for (const [lx, lz, r, a, b, d] of this.lights) { const x0 = Math.max(0, (lx - r) * LR | 0), x1 = Math.min(w - 1, (lx + r) * LR | 0), y0 = Math.max(0, (lz - r) * LR | 0), y1 = Math.min(h - 1, (lz + r) * LR | 0); for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) { const q = Math.hypot((x + .5) / LR - lx, (y + .5) / LR - lz) / r; if (q < 1) { const k = (1 - q) * (1 - q), j = (y * w + x) * 3; c[j] += a * k; c[j + 1] += b * k; c[j + 2] += d * k; } } }
      const out = new Uint8Array(w * h * 4); for (let i = 0; i < w * h; i++) { for (let q = 0; q < 3; q++) { let v = c[i * 3 + q]; v = v > 1 ? 1 + (1 - Math.exp(-(v - 1))) * .8 : v; out[i * 4 + q] = Math.min(255, v * 127.5); } out[i * 4 + 3] = 255; } this.lm = { w, h, d: out };
    }
    build(wallOf) {
      const { W, H } = this, CH = 16, lists = [], q = []; const at = n => G.atlas.get('t:' + n), rects = this.names.map(at); let count = 0;
      const chunks = [], data = []; const push = (arr, v) => arr.push(v);
      for (let cz = 0; cz < H; cz += CH) for (let cx = 0; cx < W; cx += CH) {
        const f = [];
        const quad = (r, p, sh, l, wt, uv) => { f.push([r, p, sh, l, wt, uv]); };
        for (let z = cz; z < Math.min(H, cz + CH); z++) for (let x = cx; x < Math.min(W, cx + CH); x++) {
          const i = z * W + x; if (this.voidT[i]) continue; const y = this.hgt[i], r = rects[this.gnd[i]], wt = this.wat[i], yy = wt === 2 ? y - .18 : y, sh = wt ? 1 : .94 + G.hash(x, z, 5) * .1;
          /* 見下ろしで縦が縮む分、絵を2枚分に伸ばして貼る */ const v0 = r.v + (z & 1) * .5 * (r.V - r.v) + 1e-5, v1 = v0 + .5 * (r.V - r.v) - 2e-5, e = 1e-5;
          quad({ uv: [r.u + e, v0, r.U - e, v0, r.U - e, v1, r.u + e, v1] }, [x, yy, z, x + 1, yy, z, x + 1, yy, z + 1, x, yy, z + 1], sh, [x, z, x + 1, z, x + 1, z + 1, x, z + 1], wt);
          const side = (nx, nz, pts, k, lf) => { const j = nz * W + nx, out = nx < 0 || nz < 0 || nx >= W || nz >= H || this.voidT[j]; const ny = out ? y - 5 : this.hgt[j]; if (yy - ny < .05) return; const wr = rects[wallOf[this.reg[i]]]; for (let t = yy, s = 0; t > ny + .01; t -= 1, s++) { const b = Math.max(ny, t - 1), fr = t - b; quad(wr, [pts[0], t, pts[1], pts[2], t, pts[3], pts[2], b, pts[3], pts[0], b, pts[1]], out ? k * Math.max(.12, 1 - s * .24) : k, lf, 0, fr); } };
          side(x, z + 1, [x, z + 1, x + 1, z + 1], .84, [x, z + 1.15, x + 1, z + 1.15, x + 1, z + 1.15, x, z + 1.15]); side(x + 1, z, [x + 1, z + 1, x + 1, z], .62, [x + 1.1, z + 1, x + 1.1, z, x + 1.1, z, x + 1.1, z + 1]); side(x - 1, z, [x, z, x, z + 1], .74, [x - .1, z, x - .1, z + 1, x - .1, z + 1, x - .1, z]);
        }
        for (const g of this.geo) if (g.x >= cx && g.x < cx + CH && g.z >= cz && g.z < cz + CH) for (const q of g.q) f.push(q);
        chunks.push({ x0: cx, z0: cz, x1: cx + CH, z1: cz + CH, o: count, n: f.length }); count += f.length; data.push(f);
      }
      const buf = new ArrayBuffer(count * 4 * 32), F = new Float32Array(buf), B = new Uint8Array(buf); let v = 0;
      for (const f of data) for (const [r, p, sh, l, wt, fr] of f) { const e = .02 / 2048, u0 = r.u + e, u1 = r.U - e, v0 = r.v + e, v1 = fr != null ? r.v + (r.V - r.v) * Math.min(1, fr) - e : r.V - e, uv = r.uv || [u0, v0, u1, v0, u1, v1, u0, v1]; for (let k = 0; k < 4; k++) { const j = v * 8; F[j] = p[k * 3]; F[j + 1] = p[k * 3 + 1]; F[j + 2] = p[k * 3 + 2]; F[j + 3] = uv[k * 2]; F[j + 4] = uv[k * 2 + 1]; F[j + 5] = l[k * 2]; F[j + 6] = l[k * 2 + 1]; const b = v * 32 + 28, c = Math.min(255, (sh.length ? sh[k] : sh) * 240); B[b] = B[b + 1] = B[b + 2] = c; B[b + 3] = wt ? 128 : 255; v++; } }
      this.geo = null; this.mesh = { data: buf, chunks, quads: count };
      /* 置物を区画ごとに分ける */
      this.cell = new Map(); for (const p of this.props) { const k = (p.x >> 3) + ',' + (p.z >> 3); let a = this.cell.get(k); if (!a) this.cell.set(k, a = []); a.push(p); }
    }
    /* 置物と灯りを描く */
    drawProps(t, cx, cz, rx, zb, zf, fade) {
      const R = G.gl, sn = Math.sin(R.cam.pitch); for (let b = (cz - zb) >> 3; b <= (cz + zf) >> 3; b++) for (let a = (cx - rx) >> 3; a <= (cx + rx) >> 3; a++) { const L = this.cell.get(a + ',' + b); if (!L) continue; for (const p of L) {
        if (p.hide) continue; if (p.n === null || p.k === 'flag' || p.k === 'wheel' || p.k === 'pony') { this.moving(p, t); continue; } let o = p.o; if (!o) o = p.o = { s: p.s, flip: p.flip, t: p.t, a: 1, ft: (p.ft || 0) * 16 };
        /* 手前で主役を隠す置物は薄くする */
        if (fade && p.z > fade.z + .1 && p.z < fade.z + 16) { const a = G.atlas.get('p:' + p.n); if (Math.abs(p.x - fade.x) < a.w / 32 * p.s + .4 && (p.z - fade.z) * sn < a.h / 16 * p.s - .25 && a.h > 26) o.a = Math.max(.4, o.a - .07); else o.a = Math.min(1, o.a + .07); } else o.a = Math.min(1, o.a + .07);
        if (p.k === 'blade') { const r = 72 / 16 * p.s; R.fx('p:blade', p.x, p.y, p.z, r, r, t * .5 + p.ph, [1, 1, 1], 1, 0); continue; }
        if (p.k === 'sway') o.lean = Math.sin(t * 1.4 + p.ph) * .06 * p.s; R.spr('p:' + p.n, p.x, p.y, p.z, o);
        if (p.g) R.glow(p.x + (p.g[4] || 0), p.y + p.g[0], p.z + .1, p.g[1], p.g[2], p.g[3] * (.86 + .14 * Math.sin(t * 2.2 + p.ph)));
      } }
    }
  }
  /* 灯り、煙、旗、観覧車、回転木馬 */
  const GR = [.78, .78, .8], WH = [1, 1, 1], DM = [.62, .6, .7];
  Zone.prototype.moving = function (p, t) {
    const R = G.gl, s = p.s; if (p.k === 'glow') { const g = p.g; R.glow(p.x, p.y, p.z, g[1], g[2], g[3] * (.86 + .14 * Math.sin(t * 2.2 + p.ph))); }
    else if (p.k === 'smoke') for (let i = 0; i < 3; i++) { const q = (t * .16 + i / 3 + p.ph * .37) % 1; R.fx(null, p.x + q * q * 1.6 + Math.sin(t + i * 2 + p.ph) * .1, p.y + q * 2.4, p.z, .5 + q * 1.3, .5 + q * 1.3, 0, GR, (1 - q) * Math.min(1, q * 6) * .34, 0); }
    else if (p.k === 'flag') R.fx('p:' + p.n, p.x, p.y, p.z, 18 / 16 * s, 12 / 16 * s * (.9 + .1 * Math.sin(t * 5 + p.x)), Math.sin(t * 2.6 + p.x) * .09, WH, 1, 0);
    else if (p.k === 'wheel') { const r = 124 / 16 * s, a = t * .12, q = 58 / 16 * s; R.fx('p:rim', p.x, p.y, p.z - .2, r, r, a, DM, 1, 0); for (let i = 0; i < 8; i++) { const w = a + i / 8 * 6.2832; R.spr('p:cab' + i % 4, p.x + Math.cos(w) * q, p.y + (Math.sin(w) * q - 1.5 * s) * R.vs, p.z, { s }); } R.fx('p:rim', p.x, p.y, p.z + .06, r, r, a, WH, 1, 0); }
    else if (p.k === 'pony') for (let i = 0; i < 6; i++) { const w = t * .5 + i / 6 * 6.2832; if (Math.cos(w) < .12) continue; R.spr('p:pony' + i % 3, p.x + Math.sin(w) * 1.95 * s, p.y + (.12 + .14 * Math.sin(t * 2.4 + i * 2) - Math.cos(w) * 1.04) * s, p.z + Math.cos(w) * .03, { s: s > .7 ? 1 : s, flip: false }); }
  };
  /* 水の動きは4枚の絵を横に並べて切り替える。1枚にまとめて登録し、必ず同じ行に置く */
  G.waterTiles = n => { const M = G.atlas.map; if (M['t:' + n + '0'] && M['t:' + n + '0'].strip) return; const P = new G.Painter(67, 16); for (let k = 0; k < 4; k++) { const s = G.atlas.src['t:' + n + k](); for (let y = 0; y < 16; y++) P.d.set(s.d.subarray(y * 64, y * 64 + 64), (y * 67 + k * 17) * 4); } const r = G.atlas.add('w:' + n, P), W = G.atlas.w; M['t:' + n + '0'] = { x: r.x, y: r.y, w: 16, h: 16, u: r.u, v: r.v, U: r.u + 16 / W, V: r.V, strip: 1 }; };
  G.Zone = Zone;
})();
