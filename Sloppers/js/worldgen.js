'use strict';
/* 世界と戦場を組み立てる。同じ種からいつも同じ地形ができる */
(() => {
  const N = G.noise, H = G.hash;
  const WARM = [.95, .62, .26], NEON = [.3, .7, .62], RED = [.95, .36, .22];
  /* 置物ごとの当たり判定、灯り、影の高さ */
  const P = {
    maple: { r: .5, k: 'sway', tall: 2.6, tr: 1 }, maple2: { r: .5, k: 'sway', tall: 2.6, tr: 1 }, oak: { r: .5, k: 'sway', tall: 2.6, tr: 1 }, night: { r: .5, k: 'sway', tall: 2.6, tr: 1 }, cedar: { r: .5, k: 'sway', tall: 3.6, tr: 1 },
    bush: { r: .6 }, rock: { r: .6 }, grass: { k: 'sway' }, flower: { k: 'sway' }, stonelamp: { r: .5, l: [3.4, WARM, .8], g: [1.9, .7, WARM, .34] }, jizo: { r: .5 }, torii: {},
    lampst: { r: .4, l: [4.6, WARM, 1.1], g: [4.2, .9, WARM, .4, .35] }, neonA: { r: .5, l: [3.6, RED, .7], g: [2.5, 1.2, RED, .2] }, neonB: { r: .5, l: [3.6, NEON, .8], g: [2.6, 1.2, NEON, .2] }, vending: { r: .6, l: [2.6, NEON, .7], g: [1.4, .7, NEON, .22] }, pipes: { r: .9 }, trash: { r: .5 }, crane: { r: 1.2, tall: 6, tr: 1 },
    lolly: { r: .5, tall: 2.4, tr: 1 }, bottle: { r: 1, tall: 4, tr: 1 }, dango: { r: .5, tall: 1.6 }, konpei: { r: .6 }, konpei2: { r: .5 }, wafer: { r: .9 }, parasol: { r: .5, tall: 2, tr: 1 },
    ribs: { tall: 2, tr: 2 }, skull: { r: 1.7, tall: 2, tr: 1 }, mill: { r: 1.5, tall: 5, tr: 1 }, fence: { r: .7 }, bones: {},
    liner: { r: 3, tall: 7, tr: 3 }, saltp: { r: .8, tall: 2, tr: 1 }, boat: { r: 1.4 }, anch: { r: .8 }, light: { r: 1.1, tall: 6, tr: 1, l: [6, WARM, .8], g: [5.4, 1.8, WARM, .5] }, buoy: { r: .5 },
    wheel: { r: 2.4, tall: 2, tr: 2, l: [6, WARM, .9], g: [4.2, 3.6, WARM, .14] }, tent: { r: 2, tall: 3, tr: 2, l: [4.5, WARM, 1, 1.4] }, carous: { r: 2.4, tall: 3, tr: 2, l: [5.6, WARM, 1.4, 1.2], g: [2.6, 2.6, WARM, .16] }, bulbs: { r: .4, l: [4.6, WARM, 1.2], g: [3.7, 1, WARM, .4] }, booth: { r: 1.1, tall: 2, tr: 1, l: [3.4, WARM, 1, 1] },
    spool: { r: 2, tall: 5, tr: 2 }, needle: { r: 1, tall: 4 }, well: { r: 1.2 }, stall: { r: 1.6, tall: 2, tr: 1, l: [3.2, WARM, .6, 1] }, board: { r: .9 }, warp: { r: .6, l: [3.6, WARM, .8], g: [2.6, .8, WARM, .4] }, sign: { r: .4 }, stitch: {}, lair: { r: 2.3, tall: 4, tr: 2 }, box: { r: .5 }
  };
  /* 土地ごとの置物の撒き方 [名前, 割合, 最小の大きさ, 最大の大きさ] */
  const SC = [
    [['neonA', .010], ['neonB', .012], ['vending', .012], ['pipes', .012], ['trash', .02], ['crane', .0022], ['lampst', .006]],
    [['maple', .06], ['maple2', .035], ['cedar', .035], ['bush', .02], ['rock', .014], ['grass', .05], ['stonelamp', .006], ['jizo', .006]],
    [['lolly', .02], ['bottle', .006], ['dango', .012], ['konpei', .018], ['konpei2', .02], ['wafer', .01], ['parasol', .01]],
    [['grass', .13], ['flower', .06], ['oak', .014], ['bones', .016], ['ribs', .0024], ['skull', .0018], ['mill', .0036], ['bush', .012], ['rock', .008], ['fence', .006]],
    [['saltp', .024], ['boat', .006], ['anch', .006], ['buoy', .008], ['konpei2', .0]],
    [['night', .04], ['bulbs', .008], ['tent', .0036], ['booth', .005], ['carous', .0012], ['bush', .012], ['grass', .05], ['flower', .02]],
    [['maple2', .012], ['bush', .02], ['flower', .05], ['grass', .03], ['lampst', .004]]
  ];
  const place = (z, n, x, y, o = {}) => { const p = P[n] || {}; if (!G.KIT[n]) return z.prop(n, x, y, Object.assign({}, p, o)); if (p.l) z.light(x, y + (G.KFP[n][1] / 2 + .5) * (o.s || 1), p.l[0], p.l[1], p.l[2] || 1); return z.kit(n, x, y, o); };
  /* 家を建てる。w, d は敷地 */
  const house = (z, r, x, y, w, d, o = {}) => { z.light(x + w / 2, y + d + .8, 3.4, WARM, .6); z.kit('house' + r, x + w / 2, y + d / 2, Object.assign({ w: w - .3, d: d - .1, h: 3.6, fr: 1, ry: (H(x, y, 71) - .5) * .13 }, o)); };
  G.makeWorld = () => {
    const W = 128, D = 192, z = new G.Zone(W, D), R = G.REG, rnd = G.rng(8812), T = R.map(r => ({ a: z.tile(r.g[0]), b: z.tile(r.g[1]), p: z.tile(r.p), w: z.tile(r.w), wat: z.tile(r.wat + '0') })), seam = z.tile('seam');
    const id = (x, y) => y * W + x, edge = new Float32Array(W * D);
    /* 土地分け */
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) {
      const wx = x + (N(x / 9, y / 9, 3) - .5) * 13, wy = y + (N(x / 9, y / 9, 7) - .5) * 13; let b1 = 1e9, b2 = 1e9, k = 0;
      for (let r = 0; r < 7; r++) { let q = Math.hypot(wx - R[r].cx, wy - R[r].cz); if (r === G.HUB) q = q * 1.9 + 2; if (q < b1) { b2 = b1; b1 = q; k = r; } else if (q < b2) b2 = q; }
      const i = id(x, y); z.reg[i] = k; const bd = b2 - b1; edge[i] = bd; const t = T[k]; z.gnd[i] = bd < 1.1 ? seam : N(x / 5, y / 5, 11) > .55 ? t.b : t.a;
      const e = Math.min(x, y, W - 1 - x, D - 1 - y) - N(x / 6, y / 6, 21) * 5; if (e < 1.5) { if (k === 2 || k === 4) z.wat[i] = 2; else z.voidT[i] = 1; }
      /* 高さ */
      const f = G.smooth(1.5, 9, bd); let h = 0;
      if (k === 0) h = Math.floor(N(x / 8, y / 8, 31) * 3.6) * .75; else if (k === 1) h = Math.floor(Math.max(0, 1 - Math.hypot(x - 30, y - 26) / 34) * 11 + N(x / 7, y / 7, 32) * 1.6) * .75; else if (k === 3) h = N(x / 11, y / 11, 33) * 2.6 + N(x / 4, y / 4, 34) * .5; else if (k === 2) h = Math.max(-.4, Math.min(1.4, (x - 15) * .07 + N(x / 9, y / 9, 35) * .8)); else if (k === 5) h = N(x / 10, y / 10, 36) > .6 ? .75 : 0; else if (k === 6) h = .5;
      h *= f; h = k === 0 || k === 1 || k === 5 ? Math.round(h / .75) * .75 : Math.round(h * 4) / 4; z.hgt[i] = h;
      /* 水 */
      if (bd > 3 && !z.voidT[i]) { const w = N(x / 8, y / 8, 41 + k); if (k === 2 && x < 17 + N(y / 6, 1, 44) * 7) { z.wat[i] = x < 14 + N(y / 6, 1, 44) * 7 ? 2 : 1; z.hgt[i] = 0; } else if (k === 4 && Math.hypot(x - 104, (y - 100) * 1.1) < 19 + w * 10) { z.wat[i] = 1; z.hgt[i] = 0; } else if ((k === 3 || k === 1) && w > .82) { z.wat[i] = 2; } else if ((k === 0 || k === 5) && w > .76) z.wat[i] = 1; }
    }
    /* 地点。k: warp 道標, shop 交換, lair 巣, strong 強敵, event 出来事, chest 宝箱, hub拠点の施設 */
    const pts = z.pts = []; const pt = (k, x, y, o) => { const p = { k, x: x + .5, z: y + .5, ...o }; pts.push(p); return p; };
    const PO = [
      { w2: [112, 16], lair: [112, 9], st: [[84, 14], [114, 44]], ev: [[86, 28], [106, 26], [82, 46], [112, 32]] },
      { w2: [20, 14], lair: [30, 9], st: [[12, 32], [50, 20]], ev: [[24, 40], [42, 38], [14, 22], [36, 20]] },
      { w2: [44, 176], lair: [30, 181], st: [[50, 150], [28, 142]], ev: [[24, 160], [42, 166], [40, 146], [30, 172]] },
      { w2: [12, 116], lair: [12, 124], st: [[10, 84], [40, 116]], ev: [[40, 90], [20, 88], [24, 110], [36, 104]] },
      { w2: [114, 116], lair: [116, 124], st: [[116, 82], [88, 116]], ev: [[90, 90], [104, 86], [112, 102], [94, 108]] },
      { w2: [84, 178], lair: [96, 182], st: [[116, 146], [78, 148]], ev: [[88, 150], [106, 154], [110, 172], [90, 168]] }
    ];
    for (let r = 0; r < 6; r++) { const c = R[r], o = PO[r]; pt('warp', c.cx, c.cz, { reg: r, i: 0 }); pt('warp', o.w2[0], o.w2[1], { reg: r, i: 1 }); pt('shop', c.cx + 4, c.cz - 2, { reg: r }); pt('lair', o.lair[0], o.lair[1], { reg: r }); o.st.forEach((s, i) => pt('strong', s[0], s[1], { reg: r, i })); G.EVENTS.filter(e => e.reg === r).forEach((e, i) => pt('event', o.ev[i][0], o.ev[i][1], { reg: r, ev: e })); }
    const hx = 64, hz = 96; pt('warp', hx, hz + 3, { reg: 6, i: 0 }); pt('spool', hx - 5, hz - 3, { reg: 6 }); pt('well', hx + 5, hz - 3, { reg: 6 }); pt('trade', hx - 6, hz + 4, { reg: 6 }); pt('forge', hx + 6, hz + 4, { reg: 6 }); pt('board', hx, hz - 5, { reg: 6 });
    /* 道 */
    const carve = (x0, y0, x1, y1, wd, s) => { const L = Math.hypot(x1 - x0, y1 - y0), n = Math.ceil(L * 3), nx = -(y1 - y0) / L, ny = (x1 - x0) / L, A = Math.min(7, L * .16); for (let k = 0; k <= n; k++) { const t = k / n, o = (N(t * L / 11, s, 51) - .5) * 2 * A * Math.sin(t * Math.PI), x = x0 + (x1 - x0) * t + nx * o + .5, y = y0 + (y1 - y0) * t + ny * o + .5; for (let b = -2; b <= 2; b++) for (let a = -2; a <= 2; a++) { const X = Math.floor(x + a), Y = Math.floor(y + b); if (X < 1 || Y < 1 || X >= W - 1 || Y >= D - 1 || Math.hypot(X + .5 - x, Y + .5 - y) > wd) continue; const i = id(X, Y); z.road[i] = 1; z.voidT[i] = 0; z.wat[i] = 0; } } };
    let s = 1; for (let r = 0; r < 6; r++) carve(hx, hz, R[r].cx, R[r].cz, 1.35, s++);
    for (const [a, b] of [[1, 0], [1, 3], [3, 2], [2, 5], [5, 4], [4, 0]]) carve(R[a].cx, R[a].cz, R[b].cx, R[b].cz, 1.2, s++);
    for (let r = 0; r < 6; r++) { const c = R[r], o = PO[r]; carve(c.cx, c.cz, o.w2[0], o.w2[1], 1.2, s++); carve(o.w2[0], o.w2[1], o.lair[0], o.lair[1] + 3, 1.3, s++); for (const e of [...o.st, ...o.ev]) carve(c.cx, c.cz, e[0], e[1], .95, s++); }
    const disc = (x, y, r) => { for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) <= r + .3 && x + a > 0 && y + b > 0 && x + a < W - 1 && y + b < D - 1) { const i = id(x + a, y + b); z.road[i] = 1; z.wat[i] = 0; z.voidT[i] = 0; } };
    for (const p of pts) disc(p.x | 0, p.z | 0, p.k === 'warp' ? 3 : p.k === 'lair' ? 4 : 2); disc(hx, hz, 8); for (const c of R.slice(0, 6)) disc(c.cx, c.cz, 5);
    /* 道の高さをなだらかに */
    for (let pass = 0; pass < 60; pass++) { let ch = 0; const st = (i, j) => { if (z.road[i] && z.road[j] && z.hgt[i] > z.hgt[j] + .26) { z.hgt[i] = z.hgt[j] + .25; ch++; } }; for (let y = 1; y < D - 1; y++) for (let x = 1; x < W - 1; x++) { const i = id(x, y); st(i, i - 1); st(i, i - W); } for (let y = D - 2; y > 0; y--) for (let x = W - 2; x > 0; x--) { const i = id(x, y); st(i, i + 1); st(i, i + W); } if (!ch) break; }
    for (let i = 0; i < W * D; i++) { const t = T[z.reg[i]]; if (z.wat[i]) z.gnd[i] = t.wat; else if (z.road[i] && z.gnd[i] !== seam) z.gnd[i] = t.p; }
    /* 建物と目印 */
    const near = (x, y, r) => pts.some(p => Math.abs(p.x - x) < r && Math.abs(p.z - y) < r);
    const free = (x, y, w, d, m = 1) => { for (let b = -m; b < d + m; b++) for (let a = -m; a < w + m; a++) { const X = x + a, Y = y + b; if (!z.inside(X, Y)) return false; const i = id(X, Y); if (z.road[i] || z.blk[i] || z.voidT[i] || z.wat[i] === 2) return false; } return true; };
    const flat = (x, y, w, d) => { let h = 0; for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) h = Math.max(h, z.hgt[id(x + a, y + b)]); for (let b = 0; b < d; b++) for (let a = 0; a < w; a++) z.hgt[id(x + a, y + b)] = h; };
    for (let k = 0, n = 0; k < 1600 && n < 70; k++) { const x = rnd.int(66, 122), y = rnd.int(5, 66), w = rnd.int(3, 5), d = rnd.int(2, 3), fl = rnd.int(1, 3); if (z.reg[id(x, y)] !== 0 || !free(x, y, w, d + 1)) continue; flat(x, y, w, d + 1); z.kit('bldg', x + w / 2, y + d / 2, { w: w - .2, d: d - .2, fl, h: 2 + fl * 1.6, fr: 1, ry: (H(x, y, 72) - .5) * .07 }); n++; }
    for (const [x, y] of [[53, 88], [59, 84], [66, 84], [72, 89], [51, 95], [73, 97], [54, 103], [69, 104], [61, 107], [47, 90], [77, 91], [48, 100], [75, 102]]) if (free(x, y, 5, 4, 0)) { flat(x, y, 5, 4); house(z, 6, x, y, 5, 3); } else if (free(x, y, 4, 4, 0)) { flat(x, y, 4, 4); house(z, 6, x, y, 4, 3); }
    for (const r of [1, 2, 3, 4, 5]) for (let k = 0, n = 0; k < 500 && n < 7; k++) { const q = r === 4 ? 24 : 15, x = R[r].cx + rnd.int(-q, q - 3), y = R[r].cz + rnd.int(-q, q - 3); if (x < 4 || y < 6 || x > 118 || y > 184) continue; const w = rnd.int(4, 5); if (!free(x, y, w, 4, 0) || z.reg[id(x, y)] !== r || z.wat[id(x, y)] || z.wat[id(x + w - 1, y + 3)]) continue; flat(x, y, w, 4); house(z, r, x, y, w, 3); n++; }
    const big = (n, r, cnt, w, d) => { for (let k = 0, c = 0; k < 800 && c < cnt; k++) { const x = R[r].cx + rnd.int(-26, 26), y = R[r].cz + rnd.int(-26, 26); if (x < 4 || y < 6 || x > 120 || y > 186 || !free(x, y, w, d, 0) || z.reg[id(x, y)] !== r) continue; flat(x, y, w, d); place(z, n, x + w / 2, y + d / 2, { ry: (rnd() - .5) * .3, s: n === 'carous' ? .84 : n === 'wheel' ? 1 : .95 }); c++; } };
    big('wheel', 5, 3, 8, 4); big('carous', 5, 3, 6, 6); big('liner', 4, 4, 10, 5); big('tent', 5, 4, 6, 5); big('light', 4, 2, 3, 3); big('light', 2, 1, 3, 3); big('ribs', 3, 5, 7, 3); big('skull', 3, 3, 6, 3); big('crane', 0, 3, 4, 3); big('mill', 3, 7, 4, 4); big('spool', 6, 1, 5, 4); big('bottle', 2, 5, 3, 3);
    for (const p of pts) {
      if (p.k === 'warp') place(z, 'warp', p.x, p.z, {}); else if (p.k === 'lair') place(z, 'lair', p.x, p.z, {}); else if (p.k === 'shop' || p.k === 'trade') place(z, 'stall', p.x, p.z, {}); else if (p.k === 'spool') place(z, 'spool', p.x, p.z, { s: .72 }); else if (p.k === 'well') place(z, 'well', p.x, p.z, {}); else if (p.k === 'board') place(z, 'board', p.x, p.z, {}); else if (p.k === 'forge') place(z, 'needle', p.x, p.z, { s: .86 });
      if (p.k === 'event') for (let b = -1; b <= 0; b++) z.blk[id(p.x | 0, (p.z | 0) + b)] = 1;
    }
    /* 道沿い */
    const gates = [];
    for (let y = 4; y < D - 4; y++) for (let x = 4; x < W - 4; x++) { const i = id(x, y), r = z.reg[i]; if (!z.road[i] || near(x, y, 4)) continue; const v = z.road[i - W] && z.road[i + W] && z.road[i - 2 * W] && z.road[i + 2 * W]; if (r === 1 && v && z.road[i - 1] && z.road[i + 1] && !z.road[i - 3] && !z.road[i + 3] && y % 3 === 0) { const zz = y + .5; if (!gates.some(q => Math.abs(q[0] - x) < 5 && Math.abs(q[1] - zz) < 2.5)) { gates.push([x, zz]); place(z, 'torii', x + .5, zz, { s: 1.12, pass: 1 }); } } }
    const LAMP = ['lampst', 'stonelamp', null, null, null, 'bulbs', 'lampst']; const lamps = [];
    for (let y = 4; y < D - 4; y++) for (let x = 4; x < W - 4; x++) { const i = id(x, y), n = LAMP[z.reg[i]]; if (!n || z.road[i] || z.blk[i] || z.voidT[i] || z.wat[i] || !(z.road[i - 1] || z.road[i + 1] || z.road[i - W])) continue; if (z.keep[i] || near(x, y, 4.2) || lamps.some(q => Math.hypot(q[0] - x, q[1] - y) < (z.reg[i] === 0 ? 10 : 8))) continue; lamps.push([x, y]); place(z, n, x + .5, y + .5, {}); }
    /* 散らす */
    for (let y = 2; y < D - 2; y++) for (let x = 2; x < W - 2; x++) {
      const i = id(x, y); if (z.road[i] || z.blk[i] || z.voidT[i] || z.wat[i] === 2) continue; const r = z.reg[i];
      if (z.gnd[i] === seam) { if (H(x, y, 61) < .1) place(z, 'stitch', x + .5, y + .5, { flip: H(x, y, 62) < .5 }); continue; }
      const kp = z.keep[i], cl = .35 + N(x / 6, y / 6, 63) * 1.5; let q = H(x, y, 64); for (const [n, pr] of SC[r]) { const p = pr * cl; if (q < p) { if (kp && (P[n].tall || G.KFP[n] || n === 'saltp')) break; const fp = G.KFP[n]; if (fp && G.KIT[n]) { const a = Math.ceil(fp[0]) + 1, b = Math.ceil(fp[1]) + 1, X = x - (a >> 1), Y = y - (b >> 1); if (z.wat[i] && n !== 'boat' || !free(X, Y, a, b, 0)) break; flat(X, Y, a, b); place(z, n, X + a / 2, Y + b / 2, { ry: (H(x, y, 69) - .5) * (n === 'boat' ? 1.1 : .3), s: .92 + H(x, y, 68) * .14 }); break; } const big = (P[n] && P[n].r || 0) >= 1; if (big && (z.road[i - 1] || z.road[i + 1] || z.road[i - W] || z.road[i + W] || !free(x - 1, y - 1, 3, 3, 0))) break; if (z.wat[i] && !['boat', 'buoy', 'saltp', 'anch', 'lolly', 'trash'].includes(n)) break; place(z, n, x + .25 + H(x, y, 65) * .5, y + .25 + H(x, y, 66) * .5, { flip: H(x, y, 67) < .5, s: .9 + H(x, y, 68) * .3 }); break; } q -= p; }
    }
    /* 到達できる場所を調べ、届かない地点には道を足す */
    const flood = () => { const d = new Uint8Array(W * D), Q = [id(hx, hz)]; d[Q[0]] = 1; for (let k = 0; k < Q.length; k++) { const i = Q[k], x = i % W, y = i / W | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = x + a, Y = y + b, j = Y * W + X; if (z.inside(X, Y) && !d[j] && z.walk(X, Y, z.hgt[i])) { d[j] = 1; Q.push(j); } } } return d; };
    z.reach = flood(); z.miss = [];
    for (const p of pts) { let ok = false; for (let b = -3; b <= 3; b++) for (let a = -3; a <= 3; a++) if (z.inside(p.x + a, p.z + b) && z.reach[z.i(p.x + a, p.z + b)]) ok = true; if (!ok) z.miss.push(p.k + p.reg); }
    /* 宝箱: 届く場所の中から、道から離れた所へ */
    for (let r = 0; r < 6; r++) { const c = []; for (let y = 3; y < D - 3; y++) for (let x = 3; x < W - 3; x++) { const i = id(x, y); if (z.reg[i] === r && z.reach[i] && !z.road[i] && !z.wat[i] && z.reach[i + W] && !near(x, y, 5)) c.push([x, y]); } const got = []; for (let k = 0; k < 900 && got.length < 9; k++) { const p = rnd.pick(c); if (got.every(q => Math.hypot(q[0] - p[0], q[1] - p[1]) > 9)) got.push(p); } got.forEach((p, i) => { pt('chest', p[0], p[1], { reg: r, i }); }); }
    for (const p of pts) p.y = z.h(p.x, p.z);
    /* 光 */
    const w = new Float32Array(7), mix = k => (X, Z, o) => { let s = 0; for (let r = 0; r < 7; r++) { const q = Math.hypot(X - R[r].cx, Z - R[r].cz) * (r === 6 ? 1.9 : 1); w[r] = Math.pow(1 / (q + 4), 5); s += w[r]; } o[0] = o[1] = o[2] = 0; for (let r = 0; r < 7; r++) { const f = w[r] / s; for (let c = 0; c < 3; c++) o[c] += R[r][k][c] * f; } };
    z.bake(mix('amb'), mix('sun')); z.build(T.map(t => t.w)); return z;
  };

  /* 戦場。遠景に土地の置物を並べる */
  G.makeArena = (r, seed = 1, kind = 0) => {
    const W = 30, D = 22, z = new G.Zone(W, D, 1.086), c = G.REG[r], a = z.tile(c.g[0]), b = z.tile(c.g[1]), p = z.tile(c.p), w = z.tile(c.wat + '0'), wl = z.tile(c.w), rnd = G.rng(seed * 77 + r), well = kind === 'well';
    for (let y = 0; y < D; y++) for (let x = 0; x < W; x++) { const i = y * W + x, q = Math.hypot((x - 15) / 9.5, (y - 14) / 5.2) + (N(x / 3, y / 3, seed) - .5) * .5; z.reg[i] = 0; z.gnd[i] = q < .9 ? p : N(x / 4, y / 4, seed + 3) > .5 ? a : b; const back = G.smooth(8.5, 3, y); z.hgt[i] = q < 1.15 ? 0 : r === 0 || r === 1 || r === 5 ? Math.floor((back * 2.6 + N(x / 4, y / 4, seed + 5) * back) / .75) * .75 : Math.round((back * 1.3 + N(x / 4, y / 4, seed + 5) * .5 * back) * 4) / 4; if (q > 1.3 && N(x / 4, y / 4, seed + 8) > .62 && (r !== 6)) { z.gnd[i] = w; z.wat[i] = r === 4 || r === 0 ? 1 : 2; z.hgt[i] = Math.min(z.hgt[i], .25); } if (y > 19) z.voidT[i] = 0; }
    const a0 = a, clear = (x, y, m = 0) => Math.hypot((x - 15) / 9.5, (y - 14) / 4.6) > 1.05 + m;
    const FAR = [[['crane', 13]], [['torii', 21, 1.5], ['house1', 6]], [['light', 21], ['house2', 7], ['bottle', 13.5]], [['mill', 8], ['skull', 23], ['house3', 16]], [['liner', 9], ['light', 22]], [['wheel', 9], ['carous', 21.5, .9], ['house5', 15.4]], [['spool', 8], ['house6', 15], ['house6', 22]]][r];
    const lvl = (x, y, a, b) => { let h = 0; for (let v = -b; v <= b; v++) for (let u = -a; u <= a; u++) if (z.inside(x + u, y + v)) h = Math.max(h, z.hgt[z.i(x + u, y + v)]); for (let v = -b; v <= b; v++) for (let u = -a; u <= a; u++) if (z.inside(x + u, y + v)) { const i = z.i(x + u, y + v); z.hgt[i] = h; z.wat[i] = 0; if (z.gnd[i] === w) z.gnd[i] = a0; } };
    if (r === 0) for (let x = -1; x < W; x += rnd.int(5, 6)) { const fl = rnd.int(1, 3), y = 3 + rnd() * 1.4, q = x + 2.5; lvl(q, y, 2, 1); z.kit('bldg', q, y, { w: 4.4, d: 2.4, fl, h: 2 + fl * 1.6, ry: (rnd() - .5) * .16 }); z.light(q, y + 2.4, 4, rnd() < .5 ? NEON : RED, .7); }
    for (const [n, X, S = 1] of FAR) { const x = X + rnd() * 2 - 1, y = r === 0 ? 6.4 : 4.6 + rnd() * .8, hs = n.startsWith('house'), f = G.KFP[n] || [4.4, 2.8]; if (n !== 'torii') lvl(x, y, Math.ceil(f[0] / 2), 1); if (hs) { z.light(x, y + 2.4, 3.6, WARM, .6); z.kit(n, x, y, { w: 4.2, d: 2.8, h: 3.6, ry: (rnd() - .5) * .3 }); } else place(z, n, x, y, { s: S, ry: (rnd() - .5) * .3 }); }
    if (r === 1) for (const x of [5, 24]) place(z, 'torii', x, 7.6, { s: 1.2 });
    const list = SC[r].filter(e => !(G.KFP[e[0]] && !['neonA', 'neonB', 'vending', 'wafer', 'boat', 'fence', 'booth'].includes(e[0])));
    for (let k = 0; k < 130; k++) { const x = 1 + rnd() * 28, y = 2 + rnd() * 17, n = G.weighted(list, rnd()); if (!clear(x, y, P[n].r ? .12 : 0) || z.blk[z.i(x, y)] || z.keep[z.i(x, y)] && (P[n].tall || G.KFP[n]) && y < 9 || (y > 17 && (P[n].tall || 0) > 0)) continue; if (z.props.some(q => Math.hypot(q.x - x, (q.z - y) * 1.4) < (P[n].r ? 1.7 : .6))) continue; if (z.wat[z.i(x, y)] === 2) continue; if (G.KFP[n]) { if (z.used && z.used.some(q => Math.hypot(q[0] - x, q[1] - y) < 2.4)) continue; (z.used = z.used || []).push([x, y]); } place(z, n, x, y, { ry: G.KFP[n] ? (rnd() - .5) * .5 : 0, flip: rnd() < .5, s: .95 + rnd() * .3 }); }
    if (well) for (const x of [7, 15, 23]) { z.light(x, 9, 6, WARM, .7); place(z, 'stonelamp', x, 7.6, {}); }
    /* 飾り舞台の主役(糸巻き、屋台など) */
    if (typeof kind === 'string' && kind.startsWith('k:')) { const [n, x, y, s] = kind.slice(2).split(','); z.kit(n, +x, +y, { s: +s }); z.light(+x, +y + 2.4, 6, WARM, .7); }
    const k = well ? .8 : 1, A = c.amb.map(v => Math.max(well ? .3 : 0, v * k * 1.04)), S = c.sun.map(v => v * (well ? .4 : 1)); z.bake((X, Z, o) => { o[0] = A[0]; o[1] = A[1]; o[2] = A[2]; }, (X, Z, o) => { o[0] = S[0]; o[1] = S[1]; o[2] = S[2]; }, [-.5, .3]); z.build([wl]); return z;
  };
  G.PROP_INFO = P;
})();
