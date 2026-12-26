/* 裏方。絵と地面を描き起こして返す。Worker として動き、使えない端末では本体側で同じ関数を呼ぶ */
(function (G) {
  'use strict';
  const inW = typeof importScripts === 'function';
  const ART = 'palette forge hero arms bike tori heroes robo'.split(' ');
  if (inW) importScripts(...ART.map(a => '../art/' + a + '.js'), 'mats.js', 'world.js', 'build.js', 'props.js', 'props2.js', 'land.js', 'fxs.js', 'wall.js');
  const SL = G.SL, pool = {}; SL.ART = ART;
  const paper = (k, w, h) => { const f = pool[k] || (pool[k] = new SL.Forge(w, h)); f.clear(); return f; };
  /* 空白を切り詰め、[素材の下位8bit, 段 | 上位bit<<3] の2値にする */
  function pack(W, H, mat, lv) {
    let x0 = W, y0 = H, x1 = -1, y1 = -1; for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i++) if (mat[i]) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
    if (x1 < 0) { x0 = y0 = 0; x1 = y1 = 1; } const w = x1 - x0 + 1, h = y1 - y0 + 1, o = new Uint8Array(w * h * 2);
    for (let y = 0, j = 0; y < h; y++) for (let x = 0; x < w; x++, j += 2) { const i = (y + y0) * W + x + x0, m = mat[i]; if (m) { o[j] = m & 255; o[j + 1] = lv[i] | (m >> 8) << 3; } } return { x: x0, y: y0, w, h, data: o };
  }
  /* left: 左向きの絵。できた絵を裏返すのではなく、鏡に映した座標で描くので、光は右向きと同じ左上から当たる */
  const char = (name, anim, left) => { const c = SL.chars[name], f = paper('c' + name, c.w, c.h), out = []; for (const q of c.anims[anim]) { f.clear(); if (left) f.m = [-1, 0, 0, 1, c.w, 0]; c.draw(f, q.p); f.finish(); out.push(pack(f.W, f.H, f.mat, f.lv)); } return out; };
  const prop = name => { const p = SL.props[name], f = paper('p' + name, p.w, p.h), out = []; for (let i = 0; i < p.n; i++) { f.clear(); p.draw(f, i); f.finish(); out.push(pack(f.W, f.H, f.mat, f.lv)); } if (p.deep) { f.clear(); p.draw(f, 0); f.finish({ outline: 0 }); out.push(pack(f.W, f.H, f.mat, f.lv), side(f)); } return out; };
  /* 横の面に使う切り口。輪郭線を付けない絵の、行ごとの両端だけが見える。灯りのある行は端を灯りに替え、横の窓にする */
  function side(f) { const { W, H } = f, mat = f.mat.slice(), lv = f.lv.slice(); for (let y = 0; y < H; y++) { let a = -1, b = -1, n = 0, w = 0; for (let x = 0; x < W; x++) { const i = y * W + x; if (!mat[i]) continue; if (a < 0) a = x; b = x; if (SL.mats[mat[i]].em >= 0.5) { n++; w = i; } } if (n < 3) continue; for (const i of [y * W + a, y * W + b]) { mat[i] = f.mat[w]; lv[i] = f.lv[w]; } } return pack(W, H, mat, lv); }
  function fx(name) {
    const p = SL.fxs[name], { w, h } = p, out = [];
    if (p.glyph) { const mat = new Uint16Array(w * h), lv = new Uint8Array(w * h), A = SL.M.hitW.id, B = SL.M.dark.id, on = (x, y) => p.glyph[y] && p.glyph[y][x] === '#'; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (on(x - 1, y - 1)) { mat[i] = A; lv[i] = y < h * 0.55 ? 6 : 5; } else { let n = 0; for (let b = -2; b <= 0; b++) for (let a = -2; a <= 0; a++) if (on(x + a, y + b)) n = 1; if (n) { mat[i] = B; lv[i] = 0; } } } return [pack(w, h, mat, lv)]; }
    for (let i = 0; i < p.n; i++) {
      if (p.draw) { const f = paper('x' + name, w, h); f.clear(); p.draw(f, i); f.finish(); out.push(pack(w, h, f.mat, f.lv)); continue; }
      const mat = new Uint16Array(w * h), lv = new Uint8Array(w * h), m = SL.M[p.mat].id, t = p.n > 1 ? i / (p.n - 1) * 0.96 : 0; for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = p.pix(x - w / 2 + 0.5, y - h / 2 + 0.5, t, i); if (v < 0) continue; mat[y * w + x] = m; lv[y * w + x] = v > 7 ? 7 : v < 1 ? 1 : Math.round(v); } out.push(pack(w, h, mat, lv));
    } return out;
  }
  /* 景色の切り抜き。広い場所をまん中に、地面と置き物を一枚に描く */
  function scene(id, w, h) {
    const L = SL.land, N = L.N, tw = id.includes(':'), m = L && SL.world.map(tw ? id : 'w'), r = tw ? m.one : SL.world.region(id), c = tw ? (id[1] === 'g' ? [r.exit[0], r.exit[1] + 34] : r.camps[0]) : [r.spots[0].x, r.spots[0].y], X = Math.max(0, Math.round(c[0] - w / 2)), Y = Math.max(0, Math.round(c[1] - h * 0.62)), out = new Uint8Array(w * h * 4), P = [];
    for (let j = Math.floor(Y / N); j <= Math.floor((Y + h + 90) / N); j++) for (let i = Math.floor((X - 40) / N); i <= Math.floor((X + w + 40) / N); i++) { if (i < 0 || j < 0) continue; const q = L.chunk(tw ? id : 'w', i, j); P.push(...q.props); for (let y = Math.max(Y, j * N); y < Math.min(Y + h, j * N + N); y++) for (let x = Math.max(X, i * N); x < Math.min(X + w, i * N + N); x++) { const a = ((y - j * N) * N + x - i * N) * 4, b = ((y - Y) * w + x - X) * 4; out[b] = q.rgba[a]; out[b + 1] = q.rgba[a + 1]; out[b + 2] = q.rgba[a + 2]; out[b + 3] = 255; } }
    P.sort((a, b) => a[2] - b[2]); for (const p of P) { const Q = SL.props[p[0]]; if (!Q || Math.abs(p[1] - c[0]) < 34 && Math.abs(p[2] - c[1]) < 26) continue; const f = paper('p' + p[0], Q.w, Q.h); f.clear(); Q.draw(f, 0); f.finish(); const d = f.rgba(), x0 = Math.round(p[1] - Q.ox) - X, y0 = Math.round(p[2] - Q.oy) - Y; for (let y = 0; y < f.H; y++) for (let x = 0; x < f.W; x++) { const a = (y * f.W + x) * 4, xx = x0 + x, yy = y0 + y; if (!d[a + 3] || xx < 0 || yy < 0 || xx >= w || yy >= h) continue; const b = (yy * w + xx) * 4; out[b] = d[a]; out[b + 1] = d[a + 1]; out[b + 2] = d[a + 2]; } }
    return { rgba: out, w, h };
  }
  SL.bake = q => { if (q.k === 'scene') return scene(q.n, q.x, q.y); const t = q.k; if (t === 'char') return { f: char(q.n, q.a, q.x) }; if (t === 'prop') return { f: prop(q.n) }; if (t === 'fx') return { f: fx(q.n) }; if (t === 'wall') return { rgba: SL.wall(q.n) }; if (t === 'mini') return SL.land.mini(q.n, q.x); if (t === 'still') { const c = SL.chars[q.n], X = SL.fxs[q.n], P = SL.props[q.n], s = c || X || P, f = paper('s' + q.n, s.w, s.h); f.clear(); if (c) c.draw(f, c.anims[q.a][q.x].p); else s.draw(f, q.x); f.finish(); delete pool['s' + q.n]; return { rgba: f.rgba(), w: f.W, h: f.H }; } if (t === 'land') return SL.land.chunk(q.n, q.x, q.y); return {}; };
  if (inW) G.onmessage = e => { let r; try { r = SL.bake(e.data); } catch (x) { r = { err: String(x && x.message || x) }; } const t = []; if (r.f) for (const f of r.f) t.push(f.data.buffer); if (r.rgba) t.push(r.rgba.buffer); r.id = e.data.id; G.postMessage(r, t); };
})(typeof window !== 'undefined' ? window : self);
