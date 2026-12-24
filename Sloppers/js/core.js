'use strict';
/* 共通処理: 数学、乱数、数値表記、DOM生成 */
const G = { ver: 1 };

G.clamp = (v, a, b) => v < a ? a : v > b ? b : v;
G.lerp = (a, b, t) => a + (b - a) * t;
G.smooth = (a, b, x) => { const t = G.clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
G.ease = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.55; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); }
};

/* 乱数 */
G.rng = seed => {
  let a = seed >>> 0;
  const f = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  f.int = (lo, hi) => lo + Math.floor(f() * (hi - lo + 1));
  f.pick = arr => arr[Math.floor(f() * arr.length)];
  return f;
};
G.rand = Math.random;
G.irand = (lo, hi) => lo + Math.floor(Math.random() * (hi - lo + 1));
G.pick = arr => arr[Math.floor(Math.random() * arr.length)];
G.hash = (x, y, s = 0) => { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177); h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
G.noise = (x, y, s = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
  const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
  return G.lerp(G.lerp(G.hash(xi, yi, s), G.hash(xi + 1, yi, s), u), G.lerp(G.hash(xi, yi + 1, s), G.hash(xi + 1, yi + 1, s), u), v);
};
/* 重み付き抽選 [[値, 重み], ...] */
G.weighted = (list, r = Math.random()) => {
  let sum = 0; for (const e of list) sum += e[1];
  let t = r * sum; for (const e of list) { t -= e[1]; if (t < 0) return e[0]; }
  return list[list.length - 1][0];
};

/* 大きな数の表記 */
const UNITS = ['', '万', '億', '兆', '京', '垓', '杼', '穣', '溝', '澗', '正', '載', '極'];
G.fmt = n => {
  if (!isFinite(n)) return '測定不能';
  n = Math.floor(n); if (n < 0) return '-' + G.fmt(-n);
  if (n < 100000) return String(n);
  let u = 0, v = n; while (v >= 10000 && u < UNITS.length - 1) { v /= 10000; u++; }
  return (v >= 1000 ? Math.floor(v) : v >= 100 ? Math.floor(v * 10) / 10 : Math.floor(v * 100) / 100) + UNITS[u];
};
G.pct = (v, d = 0) => (v * 100).toFixed(d).replace(/\.0+$/, '') + '%';

/* DOM生成。文字は必ずtextとして入れる */
G.h = (tag, props, ...kids) => {
  const e = document.createElement(tag);
  if (props) for (const k in props) {
    const v = props[k]; if (v == null || v === false) continue;
    if (k === 'class') e.className = v;
    else if (k === 'on') for (const n in v) e.addEventListener(n, v[n]);
    else if (k === 'tap') G.tap(e, v);
    else if (k === 'css') for (const n in v) e.style.setProperty(n, v[n]);
    else if (k === 'disabled') e.disabled = !!v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat(3)) if (c != null && c !== false) e.append(c.nodeType ? c : document.createTextNode(String(c)));
  return e;
};
/* 押した時の処理。二重押しを防ぐ */
G.tap = (e, fn) => {
  let last = 0;
  e.addEventListener('click', ev => {
    const n = performance.now(); if (n - last < 90 || e.disabled) return; last = n;
    if (G.audio) { G.audio.unlock(); G.audio.se(e.dataset.se || 'tap'); }
    fn(ev);
  });
};
G.setText = (node, s) => { if (node._t !== s) { node._t = s; node.textContent = s; } };
G.clear = n => { while (n.firstChild) n.removeChild(n.firstChild); return n; };
G.fill = (e, ...k) => { G.clear(e); for (const c of k.flat(3)) if (c != null && c !== false) e.append(c); return e; };
G.wait = ms => new Promise(r => setTimeout(r, ms));
