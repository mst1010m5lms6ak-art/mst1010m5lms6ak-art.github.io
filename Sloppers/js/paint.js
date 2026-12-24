'use strict';
/* ドット絵を描く仕組み。形ごとに光を当てて段階色へ落とし、最後に輪郭を付ける */
(() => {
  const hex = s => { const n = parseInt(s.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
  const toHsl = ([r, g, b]) => {
    r /= 255; g /= 255; b /= 255; const M = Math.max(r, g, b), m = Math.min(r, g, b), d = M - m, l = (M + m) / 2;
    let h = 0; if (d) h = M === r ? ((g - b) / d + 6) % 6 : M === g ? (b - r) / d + 2 : (r - g) / d + 4;
    return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
  };
  const toRgb = (h, s, l) => {
    h = (h % 360 + 360) % 360; s = G.clamp(s, 0, 1); l = G.clamp(l, 0, 1);
    const c = (1 - Math.abs(2 * l - 1)) * s, x = c * (1 - Math.abs(h / 60 % 2 - 1)), m = l - c / 2;
    const t = h < 60 ? [c, x, 0] : h < 120 ? [x, c, 0] : h < 180 ? [0, c, x] : h < 240 ? [0, x, c] : h < 300 ? [x, 0, c] : [c, 0, x];
    return t.map(v => Math.round((v + m) * 255));
  };
  const toward = (h, target, amt) => { const d = ((target - h + 540) % 360) - 180; return h + G.clamp(d, -amt, amt); };
  const cache = new Map();
  /* 1色から5段階の色を作る。影は青側、明部は黄側へ色相をずらす */
  const ramp = c => {
    if (Array.isArray(c)) return c;
    let r = cache.get(c); if (r) return r;
    const [h, s, l] = toHsl(hex(c));
    r = [
      toRgb(toward(h, 250, h < 50 ? 14 : 24), s * (h < 50 ? .82 : 1.05) + .05, l * .36),
      toRgb(toward(h, 250, h < 50 ? 7 : 14), s * (h < 50 ? .8 : 1.05) + .03, l * .66),
      hex(c),
      toRgb(toward(h, 55, 10), s * .98, l + (1 - l) * .22),
      toRgb(toward(h, 55, 18), s * .85, l + (1 - l) * .52)
    ];
    cache.set(c, r); return r;
  };

  class Painter {
    constructor(w, h) {
      this.w = w; this.h = h; this.d = new Uint8Array(w * h * 4);
      this.id = new Uint16Array(w * h); this.dk = new Uint8Array(w * h * 3); this.part = 0; this.em = false; this.ox = 0; this.oy = 0;
    }
    set(x, y, c, dk) {
      x = Math.round(x + this.ox); y = Math.round(y + this.oy);
      if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
      const i = y * this.w + x, j = i * 4; this.d[j] = c[0]; this.d[j + 1] = c[1]; this.d[j + 2] = c[2]; this.d[j + 3] = this.em ? 170 : 255;
      this.id[i] = this.part; const k = dk || c; this.dk[i * 3] = k[0]; this.dk[i * 3 + 1] = k[1]; this.dk[i * 3 + 2] = k[2];
    }
    erase(x, y) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x < 0 || y < 0 || x >= this.w || y >= this.h) return; const i = y * this.w + x; this.d[i * 4 + 3] = 0; this.id[i] = 0; }
    lit(l, o) { l += (o && o.up || 0); return l > .93 ? 4 : l > .56 ? 3 : l > .08 ? 2 : l > -.38 ? 1 : 0; }
    glow(fn) { const e = this.em; this.em = true; fn(this); this.em = e; return this; }
    ell(cx, cy, rx, ry, c, o) {
      const r = ramp(c); this.part++;
      for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
        const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, q = nx * nx + ny * ny; if (q > 1) continue;
        if (o && o.clip && !o.clip(x, y)) continue;
        const l = o && o.flat != null ? null : -nx * .42 - ny * .68 + Math.sqrt(1 - q) * .52 - .08;
        this.set(x, y, r[l == null ? o.flat : this.lit(l, o)], r[0]);
      }
      return this;
    }
    cap(x1, y1, x2, y2, r1, r2, c, o) {
      const r = ramp(c), dx = x2 - x1, dy = y2 - y1, L = dx * dx + dy * dy || 1e-6, m = Math.max(r1, r2) + 1; this.part++;
      for (let y = Math.floor(Math.min(y1, y2) - m); y <= Math.max(y1, y2) + m; y++) for (let x = Math.floor(Math.min(x1, x2) - m); x <= Math.max(x1, x2) + m; x++) {
        const px = x + .5, py = y + .5, t = G.clamp(((px - x1) * dx + (py - y1) * dy) / L, 0, 1), R = r1 + (r2 - r1) * t;
        const nx = (px - x1 - dx * t) / R, ny = (py - y1 - dy * t) / R, q = nx * nx + ny * ny; if (q > 1) continue;
        this.set(x, y, r[o && o.flat != null ? o.flat : this.lit(-nx * .5 - ny * .55 + Math.sqrt(1 - q) * .48 - .06, o)], r[0]);
      }
      return this;
    }
    /* 多角形。shade: cyl=円柱、v=上が明るい、番号=単色 */
    poly(pts, c, o) {
      const r = ramp(c), sh = o && o.shade != null ? o.shade : 'cyl'; this.part++;
      let y0 = 1e9, y1 = -1e9; for (const p of pts) { y0 = Math.min(y0, p[1]); y1 = Math.max(y1, p[1]); }
      for (let y = Math.floor(y0); y <= y1; y++) {
        const yy = y + .5, xs = [];
        for (let i = 0; i < pts.length; i++) { const a = pts[i], b = pts[(i + 1) % pts.length]; if ((a[1] <= yy) !== (b[1] <= yy)) xs.push(a[0] + (yy - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
        xs.sort((a, b) => a - b);
        for (let k = 0; k + 1 < xs.length; k += 2) {
          const mid = (xs[k] + xs[k + 1]) / 2, half = Math.max(.5, (xs[k + 1] - xs[k]) / 2), ty = (yy - y0) / Math.max(1, y1 - y0);
          for (let x = Math.ceil(xs[k] - .5); x + .5 < xs[k + 1]; x++) {
            const nx = (x + .5 - mid) / half; let i;
            if (typeof sh === 'number') i = sh; else if (sh === 'v') i = this.lit(.75 - ty * 1.1, o); else i = this.lit(.55 - Math.max(0, nx) * .85 - ty * .4 + (nx < 0 ? -nx * .2 : 0), o);
            this.set(x, y, r[i], r[0]);
          }
        }
      }
      return this;
    }
    rect(x, y, w, h, c, i = 2) { const r = ramp(c); this.part++; for (let b = 0; b < h; b++) for (let a = 0; a < w; a++) this.set(x + a, y + b, r[i], r[0]); return this; }
    px(x, y, c, i = 2) { const r = ramp(c); this.set(x, y, r[i], r[0]); return this; }
    line(x1, y1, x2, y2, c, i = 2) {
      const r = ramp(c), n = Math.max(Math.abs(x2 - x1), Math.abs(y2 - y1), 1); this.part++;
      for (let k = 0; k <= n; k++) this.set(Math.round(x1 + (x2 - x1) * k / n), Math.round(y1 + (y2 - y1) * k / n), r[i], r[0]); return this;
    }
    ring(cx, cy, rad, c, i = 2, th = 1) { const r = ramp(c); this.part++; for (let y = Math.floor(cy - rad - 1); y <= cy + rad + 1; y++) for (let x = Math.floor(cx - rad - 1); x <= cx + rad + 1; x++) { const q = Math.hypot(x + .5 - cx, y + .5 - cy); if (q <= rad && q > rad - th) this.set(x, y, r[typeof i === 'number' ? i : i(x, y)], r[0]); } return this; }
    /* 文字列の絵。map: 1文字→[色, 段] */
    art(x, y, rows, map) { this.part++; rows.forEach((s, j) => { for (let i = 0; i < s.length; i++) { const m = map[s[i]]; if (m) this.px(x + i, y + j, m[0], m[1]); } }); return this; }
    /* 部品の境目を暗くし、外側に色付きの輪郭を付ける */
    finish(o = {}) {
      const { w, h, d, id, dk } = this, out = d.slice();
      const A = (x, y) => x < 0 || y < 0 || x >= w || y >= h ? 0 : d[(y * w + x) * 4 + 3];
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const i = y * w + x, j = i * 4;
        if (d[j + 3]) {
          if (o.inner !== false && d[j + 3] === 255) {
            const up = y + 1 < h && id[i + w] > id[i] && d[j + w * 4 + 3], rt = x + 1 < w && id[i + 1] > id[i] + 0 && d[j + 7], lf = x > 0 && id[i - 1] > id[i] && d[j - 1];
            if (up || rt || lf) { const k = up ? .5 : .38; for (let c = 0; c < 3; c++) out[j + c] = d[j + c] * (1 - k) + dk[i * 3 + c] * k; }
          }
        } else if (o.outline !== false) {
          let s = 0, r = 0, g = 0, b = 0;
          for (const [ax, ay] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (A(x + ax, y + ay) === 255) { const q = ((y + ay) * w + x + ax) * 3; r += dk[q]; g += dk[q + 1]; b += dk[q + 2]; s++; }
          if (s) { const k = o.outK || .62; out[j] = r / s * k + 8; out[j + 1] = g / s * k + 5; out[j + 2] = b / s * k + 14; out[j + 3] = 255; }
        }
      }
      this.d = out; return this;
    }
    canvas(scale = 1) {
      const c = document.createElement('canvas'); c.width = this.w * scale; c.height = this.h * scale;
      const x = c.getContext('2d'), im = x.createImageData(this.w * scale, this.h * scale), o = im.data;
      for (let py = 0; py < c.height; py++) for (let px = 0; px < c.width; px++) {
        const s = ((py / scale | 0) * this.w + (px / scale | 0)) * 4, t = (py * c.width + px) * 4;
        o[t] = this.d[s]; o[t + 1] = this.d[s + 1]; o[t + 2] = this.d[s + 2]; o[t + 3] = this.d[s + 3] ? 255 : 0;
      }
      x.putImageData(im, 0, 0); return c;
    }
  }
  G.Painter = Painter; G.ramp = ramp; G.hex = hex; G.toRgb = toRgb; G.toHsl = toHsl; G.toward = toward;
  G.css = (c, i = 2) => { const r = ramp(c)[i]; return `rgb(${r[0]},${r[1]},${r[2]})`; };

  /* すべての絵を1枚にまとめる場所 */
  const AW = 2048, AH = 2048;
  G.atlas = {
    w: AW, h: AH, data: new Uint8Array(AW * AH * 4), map: Object.create(null), src: Object.create(null), sy: 1, row: 0, rows: [], dirty: [], full: true,
    define(name, fn) { this.src[name] = fn; },
    has(name) { return name in this.map || name in this.src; },
    get(name) {
      const m = this.map[name]; if (m) return m;
      const f = this.src[name]; if (!f) throw new Error('絵がありません: ' + name);
      return this.add(name, f());
    },
    add(name, p, pad = 1) {
      /* 高さの近い絵を同じ段に並べる */
      let g = null; for (const r of this.rows) if (r.h >= p.h && r.h <= p.h * 1.2 + 5 && r.x + p.w + pad <= AW && (!g || r.h < g.h)) g = r;
      if (!g) { const h = p.h + (p.h > 20 ? 2 : 0); if (this.sy + h + pad > AH) { for (const r of this.rows) if (r.h >= p.h && r.x + p.w + pad <= AW && (!g || r.h < g.h)) g = r; if (!g) throw new Error('絵の置き場所が足りません'); } else { this.rows.push(g = { x: 1, y: this.sy, h }); this.sy += h + pad; } }
      const x = g.x, y = g.y; g.x += p.w + pad;
      for (let j = 0; j < p.h; j++) this.data.set(p.d.subarray(j * p.w * 4, (j + 1) * p.w * 4), ((y + j) * AW + x) * 4);
      this.dirty.push([x, y, p.w, p.h]);
      return this.map[name] = { x, y, w: p.w, h: p.h, u: x / AW, v: y / AH, U: (x + p.w) / AW, V: (y + p.h) / AH };
    }
  };
  /* 画面部品用: 絵の一部をcanvasへ写す */
  G.spriteCanvas = (name, scale = 3) => {
    const r = G.atlas.get(name), p = new Painter(r.w, r.h);
    for (let j = 0; j < r.h; j++) p.d.set(G.atlas.data.subarray(((r.y + j) * AW + r.x) * 4, ((r.y + j) * AW + r.x + r.w) * 4), j * r.w * 4);
    return p.canvas(scale);
  };
  /* 小さな文字をドット化する */
  G.pixelText = (str, size = 12, weight = 700, color = '#ffffff', outline = true) => {
    const c = document.createElement('canvas'), x = c.getContext('2d', { willReadFrequently: true }), f = `${weight} ${size}px "Hiragino Sans","Yu Gothic UI","Noto Sans JP",sans-serif`;
    x.font = f; const w = Math.ceil(x.measureText(str).width) + 4, h = size + 6; c.width = w; c.height = h;
    x.font = f; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.fillText(str, 2, h / 2 + .5);
    const im = x.getImageData(0, 0, w, h).data, p = new Painter(w, h), rgb = hex(color); p.part = 1;
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (im[(j * w + i) * 4 + 3] > 118) p.set(i, j, rgb, [16, 14, 20]);
    if (outline) p.finish({ inner: false, outK: 1 }); return p;
  };
})();
