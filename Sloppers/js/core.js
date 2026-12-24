'use strict';
/* ===== 名前空間・乱数・数値表記・DOM生成・タップ処理 ===== */
const SLP = {};


(() => {
  /* ---- 数値 ---- */
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const UNITS = [[1e24, '𥝱'], [1e20, '垓'], [1e16, '京'], [1e12, '兆'], [1e8, '億'], [1e4, '万']];
  /* 4文字前後に縮めた表記。123→"123" 45678→"4.57万" */
  const num = v => {
    if (!Number.isFinite(v)) return '0';
    const s = v < 0 ? '-' : ''; v = Math.abs(v);
    if (v < 9999.5) return s + String(Math.round(v));
    for (const [u, n] of UNITS) if (v >= u * 0.99995) {
      const q = v / u;
      return s + (q >= 99.95 ? Math.round(q) : q >= 9.995 ? q.toFixed(1) : q.toFixed(2)) + n;
    }
    return s + Math.round(v);
  };
  /* ---- 乱数。ゲーム進行は暗号乱数を種にしたsfc32、見た目の生成は固定種 ---- */
  const sfc = (a, b, c, d) => () => {
    a |= 0; b |= 0; c |= 0; d |= 0;
    const t = (a + b | 0) + d | 0; d = d + 1 | 0; a = b ^ b >>> 9; b = c + (c << 3) | 0;
    c = c << 21 | c >>> 11; c = c + t | 0; return (t >>> 0) / 4294967296;
  };
  const seeded = n => { const r = sfc(n * 2654435761, n ^ 0x9E3779B9, 0x243F6A88, 1); for (let i = 0; i < 12; i++) r(); return r; };
  const seedArr = new Uint32Array(4);
  (globalThis.crypto || { getRandomValues: a => a.forEach((_, i) => a[i] = Math.random() * 4e9) }).getRandomValues(seedArr);
  const rnd = sfc(...seedArr);
  const ri = (a, b) => a + Math.floor(rnd() * (b - a + 1));
  const pick = (arr, r = rnd) => arr[Math.floor(r() * arr.length)];
  /* 重み付き抽選。wは重みの配列、添字を返す */
  const roll = (w, r = rnd) => { let t = 0; for (const x of w) t += x; let k = r() * t; for (let i = 0; i < w.length; i++) { k -= w[i]; if (k < 0) return i; } return w.length - 1; };

  /* ---- DOM。innerHTMLは使わない ---- */
  const NS = 'http://www.w3.org/2000/svg';
  const add = (el, kids) => { for (const k of kids) { if (k == null || k === false) continue; if (Array.isArray(k)) add(el, k); else el.append(k.nodeType ? k : document.createTextNode(String(k))); } return el; };
  /* h('div.a.b', {tap:fn, attr:値}, 子...) */
  const h = (sel, props, ...kids) => {
    const [tag, ...cls] = sel.split('.');
    const el = document.createElement(tag || 'div');
    if (cls.length) el.className = cls.join(' ');
    if (props) for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'tap') { el._tap = v; el.setAttribute('data-tap', ''); if (tag !== 'button') el.setAttribute('role', 'button'); }
      else if (k === 'css') for (const c in v) el.style.setProperty(c, v[c]);
      else el.setAttribute(k, v === true ? '' : v);
    }
    return add(el, kids);
  };
  const s = (tag, attrs, ...kids) => { const el = document.createElementNS(NS, tag); for (const k in attrs) if (attrs[k] != null) el.setAttribute(k, attrs[k]); return add(el, kids); };
  const setText = (el, t) => { t = String(t); if (el._t !== t) { el._t = t; el.textContent = t; } };
  const clear = el => { el.textContent = ''; el._t = undefined; return el; };

  /* ---- 1行に必ず収める。はみ出す分だけ横に縮める ---- */
  let mctx;
  const mcache = new Map();
  const FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans CJK JP","Noto Sans JP","Yu Gothic UI",IPAPGothic,sans-serif';
  const measure = (t, px, w = 600) => {
    const key = w + '|' + px + '|' + t; let v = mcache.get(key);
    if (v === undefined) {
      mctx = mctx || document.createElement('canvas').getContext('2d');
      mctx.font = `${w} ${px}px ${FONT}`; v = mctx.measureText(t).width;
      if (mcache.size > 3000) mcache.clear();
      mcache.set(key, v);
    }
    return v;
  };
  const fitScale = (t, px, avail, w) => { const m = measure(t, px, w) * 1.015; return m > avail ? avail / m : 1; };
  /* .fit要素を実測して縮める。画面を組んだ直後に呼ぶ */
  const fitAll = root => {
    const list = root.querySelectorAll('.fit'); const job = [];
    for (const el of list) { const p = el.firstElementChild || el; job.push([p, el.clientWidth, p.scrollWidth]); }
    for (const [p, a, b] of job) { const k = b > a + 0.5 && a > 0 ? a / b : 1; if (p._k !== k) { p._k = k; p.style.transform = k < 1 ? `scaleX(${k.toFixed(4)})` : ''; } }
  };
  const fit = (t, cls = '') => h('span.fit' + cls, null, h('span', null, t));

  /* ---- タップ。clickを使わず、連打しても拡大しない ---- */
  let down = null, lastTap = 0, onTapSound = null;
  const bindTaps = root => {
    const find = t => t && t.closest ? t.closest('[data-tap]') : null;
    root.addEventListener('pointerdown', e => {
      if (!e.isPrimary) return;
      const el = find(e.target); if (!el || el.hasAttribute('disabled')) { down = null; return; }
      down = { el, x: e.clientX, y: e.clientY }; el.classList.add('on');
    });
    const cancel = () => { if (down) { down.el.classList.remove('on'); down = null; } };
    root.addEventListener('pointermove', e => { if (down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10) cancel(); });
    root.addEventListener('pointercancel', cancel);
    root.addEventListener('pointerup', e => {
      if (!down) return; const { el } = down; const same = find(document.elementFromPoint(e.clientX, e.clientY)) === el; cancel();
      if (!same || !el.isConnected) return;
      if (el.hasAttribute('data-native')) return;
      fire(el, e);
    });
    const fire = (el, e) => { const n = performance.now(); if (n - lastTap < 60) return; lastTap = n; if (onTapSound) onTapSound(el); el._tap(e, el); };
    root.addEventListener('click', e => { const el = find(e.target); if (!el || el.hasAttribute('disabled')) return; if (el.hasAttribute('data-native') || e.detail === 0) fire(el, e); });
    root.addEventListener('touchend', e => { if (e.cancelable && !(e.target.closest && e.target.closest('[data-native]'))) e.preventDefault(); }, { passive: false });
    for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart', 'copy', 'cut']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
    document.addEventListener('touchmove', e => { if (e.touches.length > 1 && e.cancelable) e.preventDefault(); }, { passive: false });
  };

  Object.assign(SLP, { clamp, num, rnd, ri, pick, roll, seeded, h, s, add, setText, clear, measure, fitScale, fitAll, fit, FONT, bindTaps, setTapSound: f => { onTapSound = f; } });
})();
