/* 召喚の見せ場。暗い部屋に扉が一つずつ立ち、開いて人が歩み出る。上半分の描画をしばらく引き受ける
   扉はレア度ごとに七種。UR以上では、開けた先にもう一枚べつの扉があることがある */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, min = Math.min, max = Math.max, rnd = Math.random, S1 = Math.sin, C1 = Math.cos;
  SL.Door = function (g, sh) {
    const A = sh.A, X = SL.fxs.door0, dr = {}; let L = null, i = -1, t = 0, ph = '', onRev = null, onEnd = null, chain = [], line = [], parts = [], fast = 1, open_ = 0, lamp = 0, done = false, T0 = 0, last = 0, lastA = 0;
    const snd = (n, v) => SL.snd && SL.snd.play(n, v); const fr = (k, n) => { const f = g.frames[k]; return f ? f[min(n, f.length - 1)] : null; };
    const askDoor = (r, pr) => A.ask('d:' + r, 'fx', 'door' + r, pr, { grp: 'door' }), askHero = (id, pr) => { A.ask('c:' + id + ':idle', 'char', id, pr, { a: 'idle', grp: 'hero' }); A.ask('c:' + id + ':run', 'char', id, pr + 1, { a: 'run', grp: 'hero' }); };
    /* 床と奥の闇。64点で繰り返す石の床 */
    const room = () => {
      if (g.chunks.roomF) return; const N = 256, F = new Uint8Array(N * N * 4), B = new Uint8Array(N * N * 4), h = SL.land.h2, set = (a, i, c, v) => { a[i] = c[0] * v; a[i + 1] = c[1] * v; a[i + 2] = c[2] * v; a[i + 3] = 255; };
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { const j = (y * N + x) * 4, rw = Math.floor(Math.sqrt(y + 1) * 1.15), y0 = Math.pow(rw / 1.15, 2) - 1, edge = y - y0 < 1.2, sx = (x + (rw % 2) * 32) % 64, n = h(Math.floor((x + (rw % 2) * 32) / 64) % 4, rw, 4); let v = 0.72 + n * 0.2 + (h(x, y, 6) > 0.93 ? -0.12 : 0); if (edge || sx < 1) v = 0.3; else if (y - y0 < 2.4 || sx < 2) v += 0.16; set(F, j, [92, 88, 104], v); const q = Math.max(0, y - 40) / 216, br = Math.floor(y / 16), bx = (x + (br % 2) * 16) % 32, bn = h(Math.floor((x + (br % 2) * 16) / 32) % 8, br, 8); let w = 0.62 + bn * 0.3; if (y % 16 === 15 || bx === 31) w = 0.3; else if (y % 16 === 0 || bx === 0) w += 0.22; if (h(x, y, 9) > 0.95) w -= 0.14; set(B, j, [58, 53, 72], w * (0.3 + q * 0.75)); }
      g.chunk('roomF', F); g.chunk('roomB', B);
    };
    const spot = n => { const c = L.length === 1 ? 0 : (n % 5) - 2, r = Math.floor(n / 5); return [g.VW / 2 + c * 52 + (r ? 10 : -6), floorY() + 66 + r * 28]; };
    const floorY = () => g.VH * 0.6;
    const cum = {}; const at = (id, an, ms) => { let c = cum[id + an]; if (!c) { let s = 0; c = cum[id + an] = SL.chars[id].anims[an].map(q => s += q.d); } ms %= c[c.length - 1]; let n = 0; while (n < c.length - 1 && ms >= c[n]) n++; return n; };
    const man = (id, x, y, an, o) => { const f = fr('c:' + id + ':' + an, at(id, an, T0 * 1000 + id.length * 90)) || fr('c:' + id + ':idle', 0), c = SL.chars[id]; if (!f) return; g.disc(x, y, 24, 7); g.spr(f, c.ox, c.oy, x, y, 0, o); };
    const burst = (n, c, o) => { for (let k = 0; k < n; k++) { const a = rnd() * 6.28, v = (o.v || 50) * (0.3 + rnd()); parts.push({ x: g.VW / 2 + (rnd() - 0.5) * (o.w || 40), y: floorY() - rnd() * (o.h || 90), vx: C1(a) * v, vy: S1(a) * v * 0.6 - (o.up || 20), g: o.g || 0, t: 0, l: 0.6 + rnd() * 0.9, c, s: rnd() < 0.4 ? 2 : 1 }); } if (parts.length > 220) parts.splice(0, parts.length - 220); };
    const next = () => { i++; t = 0; open_ = 0; if (i >= L.length) { finish(); return; } const r = L[i].r; chain = [r]; if (r >= 4 && rnd() < 0.4) chain.unshift(Math.floor(rnd() * (r - 1))); fast = L.length > 1 && r < 3 ? 1.45 : 1; ph = 'wait'; };
    const finish = () => { ph = 'end'; t = 0; done = true; chain = []; const f = onEnd; onEnd = null; if (f) f(); };
    const go = p => { ph = p; t = 0; };
    /* 壁の灯り。鉄の受け皿と、ゆれる火 */
    const torch = (x, y, s) => { const k = Math.floor(T0 * 9 + s * 3) % 3, B = (dx, dy, w, h, c, e) => g.box(g.snap(x + dx), g.snap(y + dy), w, h, c, 1, e); B(-1, 0, 3, 11, [0.16, 0.15, 0.19], 0.2); B(-5, -2, 11, 2, [0.3, 0.27, 0.3], 0.3); B(-4, 0, 9, 2, [0.2, 0.18, 0.22], 0.2); B(-3, -7, 7, 5, [0.93, 0.42, 0.12], 1); B(-2 + (k === 1 ? 1 : 0), -11 - k, 4, 5 + k, [1, 0.66, 0.2], 1); B(-1, -6, 3, 4, [1, 0.92, 0.62], 1); };
    const plate = (q, a, y) => { const cx = g.VW / 2, P = D.heroes[q.id], l = g.label(P.full, q.r >= 4 ? 'red' : 'sign', 11), l2 = g.label(D.RAR[q.r], 'cream', 11), w = l.w + l2.w + 2; g.lab(l2, cx - w / 2, y, a); g.lab(l, cx - w / 2 + l2.w + 2, y, a); if (q.fresh) { const n = g.label('新規', 'cream', 8); g.lab(n, cx + w / 2 - n.w, y - 15, a); } };
    dr.play = (list, rev, end) => { L = list; onRev = rev; onEnd = end; i = -1; line = []; parts = []; done = false; lamp = 0; lastA = 0; for (const [n, q] of L.entries()) { askDoor(q.r, 0 + n * 0.1); askHero(q.id, 0.05 + n * 0.1); } next(); for (const r of chain) askDoor(r, 0); sh.over = frame; };
    dr.stop = () => { if (sh.over === frame) sh.over = null; g.free('door'); A.forget(k => k[0] === 'd'); L = null; onEnd = onRev = null; };
    dr.skip = () => { if (!L || done) return; for (let n = max(0, i); n < L.length; n++) { if (!line.some(q => q.n === n)) { const [x, y] = spot(n); line.push({ n, id: L[n].id, x: x, y: y + 6, tx: x, ty: y }); } onRev(n); } const b = max(...L.map(q => q.r)); last = b; lastA = 0; askDoor(b, 0); snd(b >= 4 ? 'arrival' : 'draw', 0.65); finish(); };
    dr.busy = () => !!L && !done;
    function frame(dt) {
      T0 += dt; const VW = g.VW, fy = floorY(), cx = VW / 2, E = SL.ENV.door; room(); const q = L[i], r = chain.length ? chain[0] : 0, li = chain.length ? SL.fxs['door' + r].li : [1, 0.9, 0.7]; t += dt * fast; let doorA = 1, f = 0, walk = -1;
      if (ph === 'wait') { doorA = 0; for (const c of chain) askDoor(c, 0); if (chain.every(c => A.ready['d:' + c]) && A.ready['c:' + q.id + ':idle'] && A.ready['c:' + q.id + ':run']) { go('in'); snd('latch', 0.34); } }
      else if (ph === 'in') { doorA = min(1, t / 0.28); if (t > 0.3) { go('hold'); if (r >= 4) snd('hum', 0.6); } }
      else if (ph === 'hold') { const w = 0.34 + r * 0.09; lamp = t / w * 0.3; if (rnd() < dt * (6 + r * 6)) burst(1, li, { w: 60, h: 6, v: 6, up: 22 }); if (t > w) { go('open'); snd('door' + r, 0.8); } }
      else if (ph === 'open') { f = min(7, Math.floor(t / 0.08)); lamp = 0.3 + 0.7 * f / 7; if (rnd() < dt * (20 + r * 14)) burst(1, li, { w: 50, h: 90, v: 40, up: 6 }); if (t > 0.66) { if (chain.length > 1) go('swap'); else go('walk'); } }
      else if (ph === 'swap') { f = 7; doorA = 1 - min(1, t / 0.3); if (t > 0.3) { chain.shift(); go('hold'); f = 0; doorA = 1; burst(26, li, { v: 70 }); snd('hum', 0.7); } }
      else if (ph === 'walk') { f = 7; lamp = 1; walk = min(1, t / 0.62); if (t > 0.62) { go('show'); onRev(i); snd(q.r >= 4 ? 'arrival' : 'draw', q.r >= 4 ? 0.74 : q.r >= 2 ? 0.54 : 0.4); if (q.r >= 3) burst(20 + q.r * 12, li, { v: 60, up: 40, g: 60 }); } }
      else if (ph === 'show') { f = 7; walk = 1; lamp = 1; if (q.r >= 5 && rnd() < dt * 26) burst(1, li, { w: 150, h: 120, v: 10, up: -14 }); if (t > 0.75 + q.r * 0.22) go('leave'); }
      else if (ph === 'leave' && i === L.length - 1) { const [x, y] = spot(i); line.push({ n: i, id: q.id, x: cx, y: fy + 34, tx: x, ty: y }); last = chain[0]; lastA = 1; finish(); doorA = 0; }
      else if (ph === 'leave') { f = 7; walk = 1; doorA = 1 - min(1, t / 0.26); lamp = doorA; if (t > 0.26) { const [x, y] = spot(i); line.push({ n: i, id: q.id, x: cx, y: fy + 34, tx: x, ty: y }); next(); doorA = 0; walk = -1; } }
      for (const s of [-1, 1]) { torch(cx + s * 92, fy - 66, s); g.light(cx + s * 92, fy - 74, 78, [1, 0.62, 0.3], 0.62 + 0.07 * S1(T0 * 9 + s * 2)); }
      if (ph === 'end') { doorA = 0; lamp = 0; lastA = min(1, lastA + dt * 4); const fm = fr('d:' + last, 7), c = SL.fxs['door' + last].li; if (fm) { g.spr(fm, X.ox, X.oy, cx, fy, 0, { al: lastA }); g.light(cx, fy - 50, 120, c, 0.8 * lastA); g.light(cx, fy + 34, 120, c, 0.6 * lastA); g.glow(cx, fy + 22, 140, 52, c, 0.26 * lastA); if (last >= 3) g.beam(cx, fy - 70, 70 + last * 6, 190, c, 0.16 * lastA, 1.4); } if (L.length === 1) plate(L[0], min(1, t / 0.14), max(sh.top + 18, fy - 168)); }
      const live = ph !== 'end' && ph !== 'wait' && chain.length;
      if (live && doorA > 0) {
        const rr = chain[0], c = SL.fxs['door' + rr].li, fm = fr('d:' + rr, f); if (ph === 'swap' && chain[1] !== undefined) { const f2 = fr('d:' + chain[1], 0); if (f2) g.spr(f2, X.ox, X.oy, cx, fy, 0, { al: 1 }); }
        if (fm) g.spr(fm, X.ox, X.oy, cx, fy, 0, { al: doorA }); if (lamp > 0) { const soft = walk >= 0 ? 1 - min(1, walk * 1.2) * 0.62 : 1; g.light(cx, fy - 50, 130, c, lamp * 1.1 * doorA); g.light(cx, fy + 34, 110, c, lamp * 1.2 * doorA * soft); g.glow(cx, fy + 26, 150, 60, c, lamp * 0.5 * doorA * soft); if (rr >= 3) g.beam(cx, fy - 70, 70 + rr * 6, 190, c, lamp * 0.28 * doorA, 1.4); }
      }
      if (walk >= 0 && q) { const y = fy + 4 + walk * 30, dk = 1 - min(1, walk * 1.5); man(q.id, cx, y, walk < 1 ? 'run' : 'idle', { al: 1, tint: [0.06, 0.05, 0.1], mix: dk * 0.95 }); g.light(cx, y - 18, 80, [1, 0.95, 0.86], 0.7 * walk); }
      for (const p of line) { const dx = p.tx - p.x, dy = p.ty - p.y, d = Math.hypot(dx, dy); if (d > 1) { const v = min(d, dt * 150); p.x += dx / d * v; p.y += dy / d * v; } } line.sort((a, b) => a.y - b.y); for (const p of line) { man(p.id, p.x, p.y, Math.hypot(p.tx - p.x, p.ty - p.y) > 1.5 ? 'run' : 'idle', null); g.light(p.x, p.y - 14, 58, [1, 0.92, 0.8], 0.55); }
      if (ph === 'end') g.light(cx, fy - 10, 230, [1, 0.88, 0.7], 0.55);
      for (let k = parts.length - 1; k >= 0; k--) { const p = parts[k]; p.t += dt; if (p.t > p.l) { parts.splice(k, 1); continue; } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; g.box(g.snap(p.x), g.snap(p.y), p.t > p.l * 0.6 ? 1 : p.s, p.t > p.l * 0.6 ? 1 : p.s, p.c, 1, 0.9); }
      if (ph === 'show' && q) { const a = min(1, t / 0.14); plate(q, a, max(sh.top + 18, fy - 168) + (1 - a) * 6); }
      const oy = fy - 4, tl = []; for (const x of [cx - 256, cx]) { tl.push({ t: g.chunks.roomB, x, y: oy - 256, wx: 0, wy: 0 }, { t: g.chunks.roomF, x, y: oy, wx: 0, wy: 0 }); } g.render(E, 0, 0, tl);
    }
    return dr;
  };
})();
