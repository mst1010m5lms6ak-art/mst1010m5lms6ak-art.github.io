'use strict';
/* ===== 紋章とアイコン。同じ図形データをSVGと描画面の両方に使う ===== */
(() => {
  const S = SLP, { s } = S;
  const INK = '#15232A', PALE = '#F3F6F3';
  /* 種族ごとの外形（100×100） */
  const SHAPE = {
    hu: 'M13 11H87V48C87 71 69 86 50 95C31 86 13 71 13 48Z',
    dr: 'M50 19L64 5L70 18L93 11L85 56C81 76 65 88 50 96C35 88 19 76 15 56L7 11L30 18L36 5Z',
    mo: 'M19 12L35 20L50 8L65 20L81 12L92 37L85 52L92 68L74 86L61 82L50 96L39 82L26 86L8 68L15 52L8 37Z',
    fa: 'M50 4C60 18 94 18 90 50C87 74 66 84 50 97C34 84 13 74 10 50C6 18 40 18 50 4Z',
    be: 'M14 5L37 19H63L86 5L92 44C92 74 71 94 50 94C29 94 8 74 8 44Z',
    mc: 'M31 7H69V14H80L93 28V72L80 86H69V93H31V86H20L7 72V28L20 14H31Z'
  };
  /* 地の割り方 */
  const DIV = ['M50 0H100V100H50Z', 'M0 0H100V46H0Z', 'M0 0L100 100H60L0 40Z', 'M0 72L50 30L100 72V100H0Z', 'M50 0H100V50H0V100H50Z', 'M0 0H26L50 24L74 0H100V26L76 50L100 74V100H74L50 76L26 100H0V74L24 50L0 26Z', 'M18 0H82L50 84Z', 'M0 20H100V36H0ZM0 54H100V70H0Z', 'M0 0H30V100H0ZM70 0H100V100H70Z', 'M50 16A34 34 0 1 1 49.9 16Z', 'M0 60L25 44L50 60L75 44L100 60V100H0Z', 'M100 0L0 100H40L100 40Z'];
  /* クラスの印 */
  const CLSG = {
    kn: 'M30 30H40V37H46V30H54V37H60V30H70V52C70 63 60 69 50 74C40 69 30 63 30 52Z',
    wa: 'M46 26H54V34C64 28 73 32 76 44C68 41 60 43 54 49V76H46V49C40 43 32 41 24 44C27 32 36 28 46 34Z',
    as: 'M50 22L58 34V54H67V61H54V77H46V61H33V54H42V34Z',
    ar: 'M36 24C58 30 70 42 76 64L69 66C67 57 63 50 58 45L40 63V72L31 78L32 68L22 69L28 60H37L55 42C50 37 43 33 34 31Z',
    me: 'M45 24H55L57 32L63 35L71 31L76 40L70 46V54L76 60L71 69L63 65L57 68L55 76H45L43 68L37 65L29 69L24 60L30 54V46L24 40L29 31L37 35L43 32ZM50 41A9 9 0 1 0 50.1 41Z',
    wi: 'M50 22L56 40L74 36L62 50L74 64L56 60L50 78L44 60L26 64L38 50L26 36L44 40Z',
    pr: 'M46 24H54V32C65 34 69 43 69 53V62L74 68H26L31 62V53C31 43 35 34 46 32ZM43 71H57C56 76 54 78 50 78C46 78 44 76 43 71Z'
  };
  /* 個人の印。上の左右や下に置く小片 */
  const MARK = ['M0-6L6 0L0 6L-6 0Z', 'M0-6A6 6 0 1 1-.1-6Z', 'M-6-6H6V6H-6Z', 'M0-7L6 5H-6Z', 'M3-6A6.5 6.5 0 1 0 3 6A5 5 0 0 1 3-6Z', 'M-2-7H2V-2H7V2H2V7H-2V2H-7V-2H-2Z', 'M0-8C5-1 6 1 6 3A6 5 0 0 1-6 3C-6 1-5-1 0-8Z', 'M-7-3H7V0H-7ZM-7 3H7V6H-7Z'];
  const SPOT = [[[27, 27], [73, 27]], [[50, 86]], [[27, 27], [73, 27], [50, 86]], [[24, 66], [76, 66]], [[27, 27]], [[73, 27]]];
  const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.round(k < 0 ? v * (1 + k) : v + (255 - v) * k); return '#' + [n >> 16, n >> 8 & 255, n & 255].map(v => f(v).toString(16).padStart(2, '0')).join(''); };
  const hash = id => { let x = 7; for (const c of id) x = (x * 31 + c.charCodeAt(0)) >>> 0; return x; };
  /* 図形の一覧を返す。[path, 塗り, 線, 太さ, 移動, 切り抜く] */
  const memo = new Map();
  const spec = o => {
    const foe = o.foe && !o.char, key = o.id + (foe ? 'f' : ''); if (memo.has(key)) return memo.get(key);
    const c = S.ELEM[o.el][1], h = hash(o.id), num = parseInt(o.id.slice(1), 10) || 0, shape = SHAPE[o.race], L = [];
    if (foe) {
      const R = o.rank || 0;
      if (R >= 2) L.push(['M50-6L58 8L72-2L74 14L92 10L88 30H12L8 10L26 14L28-2L42 8Z', '#C9A227', INK, 4]);
      L.push([shape, '#26343B', INK, 7]); L.push([DIV[h % DIV.length], shade(c, -0.25), null, 0, null, 1]);
      L.push([CLSG[o.cls], shade(c, 0.55), null, 0]);
      if (R) L.push([MARK[h % 8], '#E9C95A', null, 0, [50, 87]]);
      L.push([shape, null, R >= 2 ? '#C9A227' : R ? '#AEB9BD' : '#55666E', 3.5]);
    } else {
      const seq = { h: 0, d: 5, m: 3, f: 7, b: 9, k: 2 }[o.id[0]] || 0, light = o.el === 'light';
      L.push([shape, c, INK, 8]); L.push([DIV[(num * 5 + seq) % 12], shade(c, light ? 0.45 : -0.32), null, 0, null, 1]);
      const m = MARK[(num + seq) % 8]; for (const p of SPOT[(num * 3 + seq) % 6]) L.push([m, light ? '#6B4A00' : shade(c, 0.6), null, 0, p]);
      L.push([CLSG[o.cls], light ? INK : PALE, light ? null : INK, light ? 0 : 1.6]);
      L.push([shape, null, o.rar >= 6 ? '#E3BE4B' : S.RCOL[o.rar], o.rar >= 4 ? 5 : 3.5]);
      if (o.rar >= 5) L.push([shape, null, PALE, 1.2]);
    }
    memo.set(key, L); return L;
  };
  let uid = 0;
  const crest = (o, cls = '') => {
    const L = spec(o), id = 'c' + (++uid), g = [];
    for (const [d, fill, st, w, mv, clip] of L) g.push(s('path', { d, fill: fill || 'none', stroke: st, 'stroke-width': w || null, 'stroke-linejoin': 'round', transform: mv ? `translate(${mv})` : null, 'clip-path': clip ? `url(#${id})` : null, 'fill-rule': 'evenodd' }));
    return s('svg', { viewBox: '-2 -8 104 110', class: 'crest ' + cls, 'aria-hidden': 'true' }, s('clipPath', { id }, s('path', { d: SHAPE[o.race] })), g);
  };
  /* 描画面用の絵を作り置きする */
  const sprites = new Map();
  const sprite = (o, px) => {
    const key = o.id + (o.foe && !o.char ? 'f' : '') + '@' + px; let c = sprites.get(key); if (c) return c;
    if (sprites.size > 80) sprites.clear();
    c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), k = px / 112; x.scale(k, k); x.translate(6, 10); x.lineJoin = 'round';
    for (const [d, fill, st, w, mv, clip] of spec(o)) { x.save(); if (clip) x.clip(new Path2D(SHAPE[o.race])); if (mv) x.translate(mv[0], mv[1]); const p = new Path2D(d); if (fill) { x.fillStyle = fill; x.fill(p, 'evenodd'); } if (st) { x.strokeStyle = st; x.lineWidth = w; x.stroke(p); } x.restore(); }
    sprites.set(key, c); return c;
  };

  /* ---------- アイコン（24×24、塗り） ---------- */
  const I = {
    go: 'M5 3H7V21H5ZM8 4H20L16.5 8.5L20 13H8Z',
    form: 'M3 3H11V11H3ZM13 3H21V11H13ZM3 13H11V21H3ZM13 13H21V21H13Z',
    hero: 'M4 3H20V12C20 17 16 20 12 22C8 20 4 17 4 12ZM11 6V11H7V13H11V18H13V13H17V11H13V6Z',
    gear: 'M20 2L21 3L20.5 8L11.5 16L14 18.5L12.5 20L9.5 17.5L5.5 21.5L2.5 18.5L6.5 14.5L4 11.5L5.5 10L8 12.5L16 3.5Z',
    call: 'M12 2C17 2 20 6 20 11V22H15V11C15 9 14 7.5 12 7.5C10 7.5 9 9 9 11V22H4V11C4 6 7 2 12 2ZM12 10L13.5 14L12 18L10.5 14Z',
    book: 'M3 4C6 3 9 3.5 11 5V20C9 18.5 6 18 3 19ZM21 4C18 3 15 3.5 13 5V20C15 18.5 18 18 21 19Z',
    set: 'M3 5H13V3H16V9H13V7H3ZM18 5H21V7H18ZM3 11H6V9H9V15H6V13H3ZM11 11H21V13H11ZM3 17H11V15H14V21H11V19H3ZM16 17H21V19H16Z',
    coin: 'M12 2A10 10 0 1 1 11.9 2ZM8.5 8.5V15.5H15.5V8.5Z',
    stone: 'M12 1L20 8L17 21L8 23L3 11ZM12 5L8 11L10 19L15 17.5L16.5 9Z',
    steel: 'M6 6H18L22 18H2ZM8.5 9L7 15H11V9Z',
    core: 'M7 3H17L22 12L17 21H7L2 12ZM11 7V10L8 12L11 14V17H13V14L16 12L13 10V7Z',
    shard: 'M9 2L18 7L15 13L20 18L11 22L4 14Z',
    tk: 'M2 6H22V10C20.5 10.3 20.5 13.7 22 14V18H2V14C3.5 13.7 3.5 10.3 2 10ZM8 8V16H9.6V8Z',
    tip: 'M4 3H17L20 6V21H4ZM7 8V9.6H16V8ZM7 12V13.6H16V12ZM7 16V17.6H12V16Z',
    lock: 'M7 10V7A5 5 0 0 1 17 7V10H19V21H5V10ZM9.5 10H14.5V7A2.5 2.5 0 0 0 9.5 7Z',
    up: 'M12 3L21 13H15.5V21H8.5V13H3Z', left: 'M16 3V21L5 12Z', right: 'M8 3V21L19 12Z', check: 'M3 12L6 9L10 13L18 4L21 7L10 19Z', x: 'M5 3L12 10L19 3L21 5L14 12L21 19L19 21L12 14L5 21L3 19L10 12L3 5Z',
    snd: 'M3 9H7L13 4V20L7 15H3ZM16 8C18 10 18 14 16 16L17.5 17.5C20.5 14.5 20.5 9.5 17.5 6.5Z', skull: 'M12 2C17.5 2 21 6 21 11C21 14 19.5 16 18 17V21H6V17C4.5 16 3 14 3 11C3 6 6.5 2 12 2ZM8.5 9A2.3 2.3 0 1 0 8.6 9ZM15.5 9A2.3 2.3 0 1 0 15.6 9Z'
  };
  const icon = (k, cls = '') => s('svg', { viewBox: '0 0 24 24', class: 'ic ' + cls, 'aria-hidden': 'true' }, s('path', { d: I[k], 'fill-rule': 'evenodd', fill: 'currentColor' }));
  const EGL = { fire: 'M13 1C14 7 20 9 20 15.500A8 7.5 0 0 1 4 15.500C4 12 6 10 7 7C9 8 9.5 10 9.5 11.500C12 9 13 5 13 1Z', water: 'M12 1C17 8 20 11.5 20 15.500A8 7.5 0 0 1 4 15.500C4 11.5 7 8 12 1Z', wind: 'M2 7H14C17 7 17 3 14 3V1C20 1 20 10 14 10H2ZM2 12H18C24 12 23 21 17 20V18C20 18 20 15 18 15H2ZM2 17H10C14 17 14 23 9 23V21C11 21 11 19.5 10 19.500H2Z', light: 'M12 1L14.5 8L21 4.500L17 11L23 12L17 13.500L21 20L14.5 16.500L12 23L9.5 16.500L3 20L7 13.500L1 12L7 11L3 4.500L9.5 8Z', dark: 'M15 2A10.5 10.5 0 1 0 22 16A8.5 8.5 0 0 1 15 2Z', none: 'M12 2A10 10 0 1 1 11.9 2ZM12 6.500A5.5 5.5 0 1 0 12.1 6.500Z' };
  const elIcon = (e, cls = '') => s('svg', { viewBox: '-2 -2 28 28', class: 'el ' + cls, role: 'img', 'aria-label': S.ELEM[e][0] }, s('path', { d: 'M3-2H21L26 3V21L21 26H3L-2 21V3Z', fill: S.ELEM[e][1] }), s('path', { d: EGL[e], fill: '#fff', 'fill-rule': 'evenodd', transform: 'translate(2.6 2.6) scale(.78)' }));

  /* ---------- 装備の絵（48×48）。[塗り1, 塗り2] ---------- */
  const WP = [
    ['M38 4L43 9L20 33L15 28Z', 'M12 25L23 36L20 39L16 35L8 43L4 39L12 31L9 28Z'],
    ['M30 4C44 6 46 20 36 26C40 18 36 11 28 12Z', 'M27 9L32 14L10 42L5 38Z'],
    ['M42 4C40 18 30 28 17 35L13 31C24 24 34 16 42 4Z', 'M9 28L20 39L17 42L13 38L8 44L4 40L10 35L6 31Z'],
    ['M41 3C39 12 33 20 24 25L22 22C28 16 34 9 41 3Z', 'M18 21L27 29L24 32L20 29L11 41L6 37L17 26L15 24Z'],
    ['M34 3L40 9L34 15L44 14V21L33 22L26 14L27 3H34Z', 'M27 18L31 22L9 45L4 40Z'],
    ['M24 3L36 9V24L24 30L12 24V9Z', 'M21 28H27V45H21Z'],
    ['M8 6H16L13 12L40 34L42 44L31 41L10 15L5 17Z', 'M20 15L25 19L15 30L10 26Z'],
    ['M24 2L30 12L27 30H21L18 12Z', 'M12 28H36V33H27V46H21V33H12Z'],
    ['M4 14H34L44 18V24H28L24 32H16L18 24H4Z', 'M8 24H16L13 42H6Z'],
    ['M10 5C32 7 42 18 44 39L39 40C36 25 27 15 9 11Z', 'M9 11L39 40L36 42L7 14ZM20 22L6 41L10 44L24 27Z']
  ];
  const AR = [['M12 6L20 10H28L36 6L44 14L38 21V43H10V21L4 14Z', 'M22 14H26V43H22ZM10 30H38V34H10Z'], ['M14 5H34L38 24L33 44H15L10 24Z', 'M18 11H30V20H18ZM14 27H34V31H14Z'], ['M16 4H32L42 16L36 20V44H12V20L6 16Z', 'M24 10L30 20L24 40L18 20Z'], ['M8 8L18 5L24 11L30 5L40 8L43 26L36 28L38 44H10L12 28L5 26Z', 'M24 16L28 24V44H20V24Z']];
  const AC = [['M24 14A15 15 0 1 1 23.9 14ZM24 20A9 9 0 1 0 24.1 20Z', 'M17 5H31L28 14H20Z'], ['M24 4L40 18L24 44L8 18Z', 'M24 10L33 19L24 34L15 19Z'], ['M12 8H36V13H30V20A13 13 0 1 1 18 20V13H12Z', 'M24 24A7 7 0 1 1 23.9 24Z'], ['M24 4C36 4 42 14 40 24L34 22C35 15 31 10 24 10C17 10 13 15 14 22L8 24C6 14 12 4 24 4Z', 'M8 25L15 23L17 38L11 42ZM40 25L33 23L31 38L37 42Z'], ['M20 4H28V16L44 20V28L28 30L31 44H17L20 30L4 28V20L20 16Z', 'M24 18A5 5 0 1 1 23.9 18Z']];
  const gearIcon = (set, slot, r, cls = '') => {
    const i = S.SETS.findIndex(x => x.id === set), a = slot === 0 ? WP[[0, 1, 2, 3, 5, 6, 4, 3, 7, 8, 5, 2, 4, 7, 9, 5, 1, 7, 0, 5, 6, 7][i] || 0] : slot === 1 ? AR[i % 4] : AC[i % 5];
    const el = i >= 0 && i < 12 ? S.ELEM[S.LANDS[i].el][1] : '#8A6D1F';
    return s('svg', { viewBox: '0 0 48 48', class: 'gi ' + cls, 'aria-hidden': 'true' }, s('path', { d: a[0], fill: '#EDF1F0', stroke: INK, 'stroke-width': 2.4, 'stroke-linejoin': 'round', 'fill-rule': 'evenodd' }), s('path', { d: a[1], fill: el, stroke: INK, 'stroke-width': 2, 'stroke-linejoin': 'round' }));
  };
  Object.assign(S, { crest, sprite, icon, elIcon, gearIcon, shade, INK, PALE, ICONS: I, hash });
})();
