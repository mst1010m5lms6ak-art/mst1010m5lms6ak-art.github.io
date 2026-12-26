/* 上半分の見せ方。絵の手配、カメラ、効果、数字、計器。戦いの中身(field.js)から届く知らせを絵と音に変える */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, T = SL.T, min = Math.min, max = Math.max, abs = Math.abs, floor = Math.floor, S1 = Math.sin, C1 = Math.cos, rnd = Math.random, PI = Math.PI;
  const HILL = SL.land.HILL, h2 = SL.land.h2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* 地方ごとの空気。時間帯と天気は決まっている */
  const base = { amb: [1, 1, 1], lamp: 1, shadow: 0.8, sk: 0.55, ft: 0.32, fog: [0.9, 0.95, 0.9], mist: 0.05, cloud: 0, ray: 0, sun: [1, 0.95, 0.8], bloom: 0.9, sat: 1.06, grade: [1, 1, 1], dof: [0.2, 0.93], water: [0.1, 0.13, 0.14], wx: '', dim: 0 };
  const ENV = {
    sougen: { amb: [1.02, 1, 0.92], lamp: 0.3, cloud: 0.26, ray: 0.05, mist: 0.05, wx: 'seed' },
    yamazato: { amb: [1, 0.82, 0.68], lamp: 0.9, sk: 0.95, ft: 0.24, ray: 0.17, sun: [1, 0.62, 0.3], fog: [1, 0.7, 0.48], mist: 0.14, wx: 'maple', grade: [0.96, 0.9, 1.02] },
    dennou: { amb: [0.45, 0.49, 0.7], lamp: 1.35, shadow: 0.35, fog: [0.16, 0.26, 0.46], mist: 0.24, wx: 'rain', bloom: 1.35, grade: [0.86, 0.94, 1.14] },
    kashi: { amb: [1.05, 0.98, 0.97], lamp: 0.5, cloud: 0.12, fog: [1, 0.86, 0.88], mist: 0.08, ray: 0.06, sun: [1, 0.88, 0.8], wx: 'sprinkle' },
    jouki: { amb: [0.78, 0.68, 0.6], lamp: 1.2, fog: [0.46, 0.36, 0.3], mist: 0.34, ray: 0.1, sun: [1, 0.66, 0.34], wx: 'ember', bloom: 1.15, grade: [1.02, 0.94, 0.94] },
    yuki: { amb: [0.76, 0.84, 1.02], lamp: 1.2, sk: 0.8, fog: [0.72, 0.82, 0.96], mist: 0.16, wx: 'snow', water: [0.06, 0.08, 0.1] },
    sabaku: { amb: [1.1, 0.99, 0.84], lamp: 0.4, shadow: 0.9, sk: 0.7, fog: [1, 0.86, 0.6], mist: 0.18, ray: 0.07, sun: [1, 0.85, 0.5], wx: 'sand' },
    bochi: { amb: [0.42, 0.48, 0.62], lamp: 1.35, shadow: 0.45, fog: [0.3, 0.4, 0.48], mist: 0.42, ray: 0.08, sun: [0.55, 0.75, 0.9], wx: 'wisp', bloom: 1.2, grade: [0.88, 0.97, 1.08] },
    kaitei: { amb: [0.5, 0.74, 0.88], lamp: 1.15, shadow: 0.6, ray: 0.26, sun: [0.55, 0.95, 1], fog: [0.08, 0.32, 0.42], mist: 0.3, wx: 'bubble', bloom: 1.1, grade: [0.86, 1, 1.08] },
    getsumen: { amb: [0.84, 0.86, 0.98], lamp: 1, shadow: 1, sk: 0.9, ft: 0.3, fog: [0.4, 0.42, 0.6], mist: 0.04, wx: 'dustS', dof: [0.24, 0.93] },
    kousoku: { amb: [0.88, 0.78, 0.84], lamp: 0.9, sk: 1, ft: 0.24, ray: 0.12, sun: [1, 0.62, 0.5], fog: [0.92, 0.66, 0.62], mist: 0.14, wx: 'fluff' },
    chikurin: { amb: [0.52, 0.64, 0.62], lamp: 1.3, shadow: 0.55, ray: 0.16, sun: [0.6, 0.85, 0.78], fog: [0.3, 0.48, 0.42], mist: 0.28, wx: 'firefly', bloom: 1.15 },
    tower: { amb: [0.98, 0.95, 0.94], lamp: 0.8, shadow: 0.75, mist: 0, dof: [0.1, 0.97], ray: 0.03, wx: 'up' },
    door: { amb: [0.34, 0.33, 0.44], lamp: 1.3, shadow: 0.7, sk: 0, ft: 0.4, mist: 0.12, fog: [0.2, 0.18, 0.3], wx: '', dof: [0.04, 0.98], bloom: 1.3 }
  };
  for (const k in ENV) ENV[k] = Object.assign({}, base, ENV[k]);
  const TPROP = { sougen: ['hay', 'bush', 'sack'], yamazato: ['toro', 'jizo', 'toro'], dennou: ['vend', 'cone', 'crate'], kashi: ['macaron', 'cookie', 'gummy'], jouki: ['barrels', 'lampG', 'crate'], yuki: ['snowman', 'sled', 'snowRock'], sabaku: ['jars', 'sack', 'jars'], bochi: ['wispLamp', 'gourd', 'graveA'], kaitei: ['anem', 'chest', 'coralB'], getsumen: ['crystalM', 'crate', 'moonSmall'], kousoku: ['cone', 'guard', 'weed'], chikurin: ['andon', 'shoot', 'toro'] };
  const themeOf = q => D.lands[((q * 5 + floor(q / 12)) % 12 + 12) % 12].id; SL.themeOf = themeOf; SL.ENV = ENV;
  /* 冒険者の色と、技ごとの見せ方。[範囲の絵, 敵ごとの絵, 光の色] */
  const COL = { W: [1, 0.97, 0.9], R: [1, 0.5, 0.22], Y: [1, 0.82, 0.34], B: [0.4, 0.72, 1], V: [0.72, 0.5, 1], G: [0.5, 1, 0.55] };
  const HC = { rolf: 'B', orga: 'R', mike: 'G', toto: 'B', ito: 'G', doga: 'Y', sen: 'W', shigi: 'B', gonzo: 'Y', natt: 'Y', miko: 'G', baz: 'V', amane: 'R', karo: 'Y' };
  const SKX = { orga: ['fire', 'fire', 'fire'], amane: ['fire', '', 'fire'], shigi: ['ice', '', 'bolt'], toto: ['', '', 'ice'], natt: ['', '', 'bolt'], baz: ['soot', 'soot', 'art'], karo: ['', '', 'bolt'], miko: ['', '', ''] };
  const FC = { kasa: 'V', kama: 'R', akari: 'Y', hachiro: 'Y', veruda: 'V', yuranagi: 'V', gantetsu: 'R', raigou: 'Y', douran: 'Y' };
  const CR = SL.CR = { sen: [76, 65], rolf: [76, 65], ito: [76, 65], baz: [76, 63], mike: [76, 56], gonzo: [72, 57], doga: [76, 63], natt: [76, 66], orga: [76, 67], toto: [76, 66], karo: [75, 64], amane: [76, 65], miko: [76, 68], shigi: [75, 53] };
  const SHADE = { tsurisen: [74, 12, 0], inoshishi: [78, 12, 3], kasa: [46, 9, 1], kama: [64, 11, 0], akari: [44, 9, 2], sokosarai: [54, 11, 0], karakaburi: [50, 10, -2], michi: [58, 11, 0], hachiro: [118, 15, 4], douran: [96, 16, -2], raigou: [102, 15, 2], veruda: [68, 12, -7], gantetsu: [84, 15, 3], yuranagi: [44, 9, 2], mike: [48, 7, -1], gonzo: [48, 7, -1], shigi: [40, 7, 3] };
  const NCOL = { n: [0.98, 0.97, 0.92], w: [1, 0.84, 0.34], h: [0.66, 0.7, 0.76], c: [1, 0.56, 0.26], g: [0.56, 0.95, 0.52], d: [1, 0.46, 0.4], p: [0.82, 0.62, 0.96], s: [0.62, 0.84, 1] };

  /* ---- 絵の手配 ---- 裏方に一つずつ頼み、届いた順に紙へ載せる */
  SL.Assets = function (g, base_) {
    const A = { ready: {}, wait: 0 }, jobs = [], asked = {}, done = [], W = []; let nid = 1, local = null;
    const spawn = land => { try { const w = new Worker(base_ + 'bake.js'), o = { w, land, job: null }; w.onmessage = e => { const j = o.job; o.job = null; if (j) done.push([j, e.data]); pump(); }; w.onerror = () => { const i = W.indexOf(o); if (i >= 0) W.splice(i, 1); if (o.job) jobs.unshift(o.job); o.job = null; if (!W.length) goLocal(); else pump(); }; W.push(o); } catch (e) { goLocal(); } };
    const goLocal = () => { if (local) return; local = 'load'; let n = 0; const L = ['wall.js', 'far.js', 'bake.js']; const nx = () => { if (n >= L.length) { local = 'ok'; return; } const s = document.createElement('script'); s.src = base_ + L[n++]; s.onload = nx; s.onerror = () => { local = 'err'; }; document.head.append(s); }; nx(); };
    const pump = () => { for (const o of W) { if (o.job || !jobs.length) continue; let b = -1, bs = 1e9; for (let i = 0; i < jobs.length; i++) { const j = jobs[i], s = j.pr - (o.land === (j.k === 'land') ? 5 : 0); if (s < bs) { bs = s; b = i; } } const j = jobs.splice(b, 1)[0]; o.job = j; o.w.postMessage({ id: j.id, k: j.k, n: j.n, a: j.a, x: j.x, y: j.y }); } };
    A.ask = (key, k, n, pr, x) => { if (asked[key]) return; asked[key] = 1; const j = Object.assign({ id: nid++, key, k, n, pr, grp: 'land' }, x); jobs.push(j); pump(); };
    A.has = key => !!A.ready[key]; A.forget = f => { for (const k in asked) if (f(k)) { delete asked[k]; delete A.ready[k]; delete g.frames[k]; } for (let i = jobs.length - 1; i >= 0; i--) if (f(jobs[i].key)) jobs.splice(i, 1); };
    A.left = pr => { let n = 0; for (const j of jobs) if (j.pr <= pr) n++; for (const o of W) if (o.job && o.job.pr <= pr) n++; for (const q of done) if (q[0].pr <= pr) n++; return n; };
    /* 届いた絵を載せる。一度に載せる量を抑えて動きを止めない */
    A.step = max_ => { if (local === 'ok' && jobs.length) { let b = 0; for (let i = 1; i < jobs.length; i++) if (jobs[i].pr < jobs[b].pr) b = i; const j = jobs.splice(b, 1)[0]; let res; try { res = SL.bake(j); } catch (x) { res = { err: String(x && x.message || x) }; } done.push([j, res]); } let n = 0; while (done.length && n < max_) { const [j, r] = done.shift(); n++; if (!asked[j.key] || r.err) continue; if (r.f && !j.cb) { if (!g.put(j.grp, j.key, r.f)) { delete asked[j.key]; if (A.full) A.full(j.grp); continue; } } A.ready[j.key] = 1; if (j.cb) j.cb(r); } };
    spawn(false); spawn(true); return A;
  };

  SL.Show = function (g, S) {
    const A = SL.Assets(g, 'js/'), sh = { A, env: ENV.sougen, cam: { x: 0, y: 0, a: 0, h: 0 }, over: null, stop: 0, top: 0, S }, chunks = {}, fx = [], nums = [], parts = [], tags = [], picks = []; let W = null, cur = '', land = null, dimT = 0, dimV = 0, plate = 0, seq = 0, gen = 0;
    const snd = (n, v, x) => { if (SL.snd) SL.snd.play(n, v, x === undefined ? 0 : clamp((x - sh.cam.x) / 160, -0.8, 0.8)); };
    const fr = (key, i) => { const f = g.frames[key]; return f ? f[min(i, f.length - 1)] : null; };

    /* ---- 必要な絵の一覧 ---- */
    const FXN = Object.keys(SL.fxs).filter(k => !k.startsWith('door'));
    const heroAsk = (id, pr) => { const c = SL.chars[id], arm = (W.party.find(u => u.id === id) || {}).arm || 'bare'; for (const [a, p] of [['idle', 0], ['run', 1], ...(arm === 'bare' ? ['punch', 'kick'] : [arm]).map(k => ['attack_' + k, 4]), ['attack_magic', 6], ['hurt', 7]]) if (c.anims[a]) A.ask('c:' + id + ':' + a, 'char', id, pr + p, { a, grp: 'hero' }); };
    /* 敵は右向きと左向き(:L)を別々に焼く */
    const foeAsk = (id, pr) => { for (const [a, p] of [['idle', 0], ['walk', 1], ['attack', 3], ['hurt', 4]]) for (const l of [0, 1]) A.ask('c:' + id + ':' + a + (l ? ':L' : ''), 'char', id, pr + p + l * 0.5, { a, x: l }); };
    function ask() {
      if (!W) return; for (const u of W.party) heroAsk(u.id, 10); for (const k of FXN) A.ask('x:' + k, 'fx', k, k[0] === 'g' && k !== 'g' ? 14 : 18, { grp: 'fx' }); A.ask('p:glint', 'prop', 'glint', 30, { grp: 'fx' });
      if (W.mode === 'land') { const l = D.land[W.land], id = W.land; A.ask('b:' + id, 'far', id, 3, { cb: r => { if (W.land !== id || W.mode !== 'land') return; g.far(r.rgba); HZE = r.low.map(v => v / 255); } }); for (const p of SL.land.used(W.land)) if (p !== 'glint') A.ask('p:' + p, 'prop', p, 9); for (const f of l.foes) foeAsk(f, 12); foeAsk(l.boss, 22); }
      else { const q = floor((W.floor - 1) / 10); for (const d of [0, 1, -1]) { if (q + d < 0) continue; const id = themeOf(q + d); if (!g.walls[id]) A.ask('w:' + id, 'wall', id, 8 + abs(d) * 2, { cb: r => g.wall(id, r.rgba) }); for (const p of TPROP[id]) A.ask('p:' + p, 'prop', p, 10 + abs(d) * 14); if (d >= 0) { const l = D.land[id]; for (const f of l.foes) foeAsk(f, 11 + d * 16); foeAsk(l.boss, 20 + d * 10); } } }
    }
    A.full = grp => { if (grp === 'fx') return; g.free(grp); A.forget(k => grp === 'door' ? k[0] === 'd' : grp === 'hero' ? k[0] === 'c' && D.heroes[k.split(':')[1]] : (k[0] === 'c' && D.foes[k.split(':')[1]]) || (k[0] === 'p' && k !== 'p:glint')); if (grp !== 'door') ask(); };
    g.onlost = () => { A.forget(() => true); if (SL.I && SL.I.lost) SL.I.lost(); for (const k in chunks) delete chunks[k]; sh.fit(); ask(); };

    /* ---- 地面の区画 ---- */
    const key = (i, j) => i + ',' + j;
    function tiles(cx, cy) {
      const i0 = floor((cx - 40) / 256), i1 = floor((cx + g.VW + 40) / 256), j0 = floor((cy + Y0 - TH - 100) / 256), j1 = floor((cy + g.VH + 70) / 256); seq++;
      for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) want(i, j, 2); const dir = W.dir || [0, 0]; want(floor((cx + g.VW / 2 + dir[0] * 330) / 256), floor((cy + g.VH / 2 + dir[1] * 330) / 256), 7);
      const ks = Object.keys(chunks); if (ks.length > 18) { let o = null; for (const k of ks) if (chunks[k].ok && (!o || chunks[k].s < chunks[o].s)) o = k; if (o && chunks[o].s < seq - 60) { g.drop(chunks[o].t); A.forget(k => k === chunks[o].t); delete chunks[o]; } }
    }
    function want(i, j, pr) { const k = key(i, j); let c = chunks[k]; if (c) { c.s = seq; return c; } const id = W.land, t = 'l:' + id + gen + ':' + k; c = chunks[k] = { i, j, s: seq, ok: false, t }; A.ask(t, 'land', id, pr, { x: i, y: j, cb: r => { if (chunks[k] !== c || !r.rgba) return; g.chunk(t, r.rgba); thumb(i, j, r); c.lev = r.lev; c.ok = true; c.age = 0; c.props = r.props.map(p => { const P = SL.props[p[0]]; return { k: p[0], x: p[1], y: p[2], f: p[3], z: p[4] * HILL, P, r: P.r || 0, ph: h2(p[1], p[2], 3) * 9 }; }); } }); return c; }
    /* 小さな地図の元。区画が届くたびに 32四方へ縮め、その地方にいる間は通った所を覚えておく。大きな建物は明るい点で残す */
    const minis = {}; let miniN = 0;
    function thumb(i, j, r) { const o = new Uint8Array(32 * 32 * 3), s = r.rgba; for (let y = 0; y < 32; y++) for (let x = 0; x < 32; x++) { let a = 0, b = 0, c = 0; for (let v = 1; v < 8; v += 3) for (let u = 1; u < 8; u += 3) { const q = ((y * 8 + v) * 256 + x * 8 + u) * 4; a += s[q]; b += s[q + 1]; c += s[q + 2]; } const l = r.lev[(y * 2 + 1) * 64 + x * 2 + 1], up = y < 31 ? r.lev[(y * 2 + 3) * 64 + x * 2 + 1] & 3 : l & 3, k = (l & 8 ? 1.35 : 1.12) * ((l & 3) > up ? 0.62 : 1 + (l & 3) * 0.1), t = (y * 32 + x) * 3; o[t] = min(255, a / 9 * k); o[t + 1] = min(255, b / 9 * k); o[t + 2] = min(255, c / 9 * k); } for (const p of r.props) { if (SL.props[p[0]].deep < 10) continue; const X = floor((p[1] - i * 256) / 8), Y = floor((p[2] - j * 256) / 8); for (let v = -2; v < 1; v++) for (let u = -2; u < 3; u++) { const x = X + u, y = Y + v; if (x < 0 || y < 0 || x > 31 || y > 31) continue; const t = (y * 32 + x) * 3, q = v < 0 ? ROOF : WALL; o[t] = q[0]; o[t + 1] = q[1]; o[t + 2] = q[2]; } } const k = key(i, j); if (!minis[k]) miniN++; minis[k] = o; if (miniN > 400) { for (const q in minis) { delete minis[q]; miniN--; if (miniN < 300) break; } } }
    const ROOF = [206, 92, 62], WALL = [240, 226, 192];
    const levAt = (x, y) => { const c = chunks[key(floor(x / 256), floor(y / 256))]; if (!c || !c.ok) return 0; return c.lev[(floor(y / 4) & 63) * 64 + (floor(x / 4) & 63)]; };
    const host = {
      on: (k, a) => { const f = EV[k]; if (f) f(a); if (sh.on) sh.on(k, a); },
      free: (x, y) => { const c = chunks[key(floor(x / 256), floor(y / 256))]; if (!c || !c.ok) return true; if (levAt(x, y) & 4) return false; for (const p of c.props) if (p.r && Math.hypot(p.x - x, (p.y - y) * 1.5) < p.r + 20) return false; return true; },
      seen: id => A.has('c:' + id + ':idle'),   /* 絵が届く前の主は出さない */
      /* 戦う場所に向くか。手前に背の高い物があると戦いが隠れるので避ける */
      open: (x, y) => { if (!host.free(x, y)) return false; for (const j of [0, 1]) for (const i of [-1, 0, 1]) { const c = chunks[key(floor(x / 256) + i, floor(y / 256) + j)]; if (!c || !c.ok) continue; for (const p of c.props) if (p.P.h > 44 && p.y > y - 12 && p.y - p.P.h < y + 22 && abs(p.x - x) < p.P.w * 0.4 + 42) return false; } return true; },
      solids: (x, y, cb) => { const i0 = floor((x - 40) / 256), i1 = floor((x + 40) / 256), j0 = floor((y - 30) / 256), j1 = floor((y + 30) / 256); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const c = chunks[key(i, j)]; if (!c || !c.ok) continue; for (const p of c.props) if (p.r && abs(p.x - x) < p.r + 16 && abs(p.y - y) < p.r + 14) cb(p.x, p.y, p.r); } }
    };
    sh.host = host; sh.levAt = levAt;

    /* ---- 塔の写し方 ---- */
    const TW = { R: 112, R2: 156, E: 0.42, P: 170 }, RM = 134, AF = PI / 440; let fy = 0;
    const hp = A_ => TW.P * A_ / (2 * PI);
    const proj = (x, y) => { const A_ = x * AF, ph = A_ - sh.cam.a, r = RM + y * 1.15, c = C1(ph); return [g.VW / 2 + r * S1(ph), fy - (hp(A_) - sh.cam.h) + (r * c - RM) * TW.E, r * c, abs(ph) > PI * 0.75 ? -1 : c]; };
    /* 奥の地面は丸太の背のように沈む。Y0:曲がり始め RR:半径 HZ:地平線 TH:地平線までの道のり。bq は 0:手前 1:地平線 1超:向こう側 */
    let Y0 = 0, RR = 1, HZ = 0, TH = 1, bq = 0, HZE = [0.6, 0.7, 0.7]; const cv = { y0: 0, R: 1, hz: 0, of: [0, 0, 0, 0], haze: HZE, f: y => y <= Y0 - TH ? HZ : bend(y) };
    const bend = y => { if (y >= Y0) { bq = 0; return y; } const t = Y0 - y; bq = t / TH; return bq <= 1 ? Y0 - RR * S1(t / RR) : HZ + (t - TH) * 0.75; };
    /* 世界の点を画面の点へ。戻り値 [x, y, 奥行き, 明るさ, 地平線への近さ] */
    const place = (x, y, z) => { if (W.mode === 'tower') { const p = proj(x, y); p[1] -= z || 0; p[4] = 0; return p; } const Y = bend(y - sh.cy) - (z || 0); return [x - sh.cx, Y, y, 1, bq]; };
    const SKY = [[0, [0.36, 0.55, 0.74], [0.98, 0.8, 0.58], [1, 0.92, 0.84]], [35, [0.24, 0.5, 0.76], [0.74, 0.87, 0.9], [1, 0.98, 0.95]], [120, [0.16, 0.37, 0.66], [0.66, 0.82, 0.9], [1, 1, 1]], [240, [0.09, 0.2, 0.47], [0.42, 0.6, 0.8], [0.86, 0.9, 1]], [400, [0.04, 0.06, 0.2], [0.16, 0.24, 0.48], [0.6, 0.66, 0.86]], [700, [0.02, 0.02, 0.07], [0.09, 0.07, 0.2], [0.4, 0.4, 0.6]]];
    const sky = f => { let i = 1; while (i < SKY.length - 1 && f > SKY[i][0]) i++; const a = SKY[i - 1], b = SKY[i], t = clamp((f - a[0]) / (b[0] - a[0]), 0, 1), m = (p, q) => p.map((v, n) => lerp(v, q[n], t)); return [m(a[1], b[1]), m(a[2], b[2]), m(a[3], b[3])]; };

    /* ---- 効果を置く ---- */
    const spark = (x, y, z, n, c, o) => { o = o || {}; for (let i = 0; i < n; i++) { if (parts.length > 230) parts.shift(); const a = rnd() * 6.28, v = (o.v || 60) * (0.4 + rnd() * 0.9); parts.push({ x, y, z, vx: C1(a) * v + (o.dx || 0), vy: S1(a) * v * 0.5, vz: (o.up || 50) * (0.4 + rnd()), g: o.g === undefined ? 190 : o.g, t: 0, l: (o.l || 0.5) * (0.6 + rnd() * 0.7), c, s: o.s || (rnd() < 0.3 ? 2 : 1), w: o.w === undefined ? 0.8 : o.w, drag: o.drag || 1.6 }); } };
    const addFx = (k, x, y, z, o) => { if (fx.length > 60) fx.shift(); const f = Object.assign({ k, x, y, z, t: 0, fl: 0, add: 0, d: 0, sp: 1, li: null, r: 44, top: 1 }, o); fx.push(f); return f; };
    /* 数字は相手ごとに段を分けて積む。空いた段がなければ出さずに false を返す */
    const num = (u, str, c, big, life) => { const T0 = g.time, L = u.nl || (u.nl = [0, 0, 0, 0, 0]), n = u.foe ? (u.kind ? 5 : W.foes.length > 3 ? 2 : W.foes.length > 1 ? 3 : 4) : 2; let k = -1; for (let i = 0; i < n; i++) if (L[i] <= T0) { k = i; break; } if (k < 0) { if (!big) return false; k = 0; for (let i = 1; i < n; i++) if (L[i] < L[k]) k = i; } if (big) for (let i = nums.length - 1; i >= 0; i--) if (nums[i].u === u && nums[i].k === k) nums.splice(i, 1); const l = life || (big ? 0.95 : 0.66); L[k] = T0 + l * 0.62; const h = u.foe ? SL.BODY[u.id][1] : 22; nums.push({ u, k, x: u.x + (k % 2 ? 9 : -5) + (rnd() - 0.5) * 6, y: u.y, z: h + 4 + k * 11 + (u.lz || 0), t: 0, l, s: str, c, big }); return true; };
    const tag = (u, text, sty, l) => { for (const q of tags) if (q.u === u) q.t = q.l; if (tags.length > 4) tags.shift(); tags.push({ u, text, sty, t: 0, l: l || 1 }); };
    sh.tag = tag; sh.spark = spark; sh.addFx = addFx;
    const mid = u => (u.foe ? SL.BODY[u.id][1] * 0.55 : 15) + (u.lz || 0);
    const colOf = u => u.foe ? FC[u.id] || 'R' : HC[u.id];

    /* ---- 戦いからの知らせ ---- */
    /* 味方が多い時、回復や強化の絵は同時に三人分まで */
    const crowd = u => { if (u.foe || W.party.length < 6) return true; if (!(sh.crT > W.t)) { sh.crT = W.t + 0.5; sh.crN = 0; } return ++sh.crN <= 3; };
    const EV = {
      party: () => { ask(); },
      go: () => { reset(); },
      swing: ({ u }) => snd('swing', 0.35, u.x),
      cast: ({ u, q }) => { const c = colOf(u), n = tags.filter(t => t.t < t.l).length; if (u.foe ? u.kind || n < 2 : q.i === 2 ? n < 4 : n < (q.i ? 2 : 1)) tag(u, q.n, u.foe ? 'dark' : q.i === 2 ? 'red' : 'sign', q.i === 2 ? 1.5 : 1.05); /* 足もとの陣は一度に一つ。人数が多いほど合図の光も間を空ける */ const big = q.i === 2 && !(sh.sealT > W.t), many = W.party.length > 5; if (big) { sh.sealT = W.t + (many ? 1.1 : 0.5); addFx('seal' + ({ R: 'R', B: 'B', G: 'G', V: 'V' }[c] || ''), u.x, u.y - 1, 0, { add: 1, li: COL[c], r: 60, top: 0, u }); } else if (!(many && !u.foe && sh.popT > W.t)) { if (!u.foe) sh.popT = W.t + 0.4; addFx('pop' + (c === 'W' ? 'Y' : c), u.x, u.y, mid(u) + 8, { add: 0, li: COL[c], r: 44, top: 1, u }); } snd(q.i === 2 ? 'cast3' : 'cast', q.i === 2 ? 0.8 : 0.45, u.x); },
      grand: ({ u }) => { dimT = 0.85; sh.focus = { u, t: 0.7 }; const c = COL[colOf(u)]; for (let i = 0; i < 10; i++) spark(u.x + (rnd() - 0.5) * 60, u.y + (rnd() - 0.5) * 26, 2, 1, c, { v: 4, up: 60, g: -30, l: 0.8, s: 2 }); },
      shot: ({ u, t, d, cls, arm }) => { const c = colOf(u); addFx(cls === 'art' ? 'orb' + c : arm === 'gun' ? 'bullet' : 'arrow', u.x + u.f * 12, u.y, 16 + (u.lz || 0), { to: t, tz: mid(t), from: [u.x + u.f * 12, u.y, 16 + (u.lz || 0)], dur: d, li: cls === 'art' ? COL[c] : null, r: 30, fl: t.x > u.x ? 1 : 0, loop: 1 }); snd(arm === 'gun' ? 'gun' : arm === 'bow' ? 'bow' : 'orb', 0.4, u.x); },
      fx: ({ u, t, e, cls, sk, nrm, pas }) => {
        const c = u.foe ? FC[u.id] || 'R' : nrm && cls !== 'art' ? 'W' : HC[u.id], x = t.x + (rnd() - 0.5) * 6, z = mid(t), fl = t.x > u.x ? 1 : 0, i = sk ? sk.i : -1; const kind = u.foe ? 'hit' : cls; const big = i === 2;
        if (t.fxT > W.t) return; t.fxT = W.t + (big ? 0.07 : nrm ? 0.16 : 0.11); const go = (k, o) => addFx(k, x, t.y + 1, z, Object.assign({ fl, li: COL[c], r: big ? 64 : 42 }, o));
        if (kind === 'cut') go((big ? 'cutv' : rnd() < 0.5 ? 'cut' : 'cutb') + c); else if (kind === 'pierce') go('stab' + c, { fl: fl ? 0 : 1 }); else if (kind === 'shot') go('pop' + c); else if (kind === 'art') go('art' + c, { add: 0 }); else go('hit' + c);
        const sx = !u.foe && i >= 0 && SKX[u.id] ? SKX[u.id][i] : u.foe && i >= 0 && (u.id === 'kama' || u.id === 'gantetsu') ? 'fire' : ''; if (sx) addFx(sx === 'art' ? 'artV' : sx, t.x, t.y + 2, (t.lz || 0) + (sx === 'soot' || sx === 'art' ? 12 : 0), { li: sx === 'fire' ? COL.R : sx === 'bolt' ? COL.Y : COL.B, r: 60, d: rnd() * 0.1 });
        if (i >= 0 && e.a && !(u.arT > W.t)) { u.arT = W.t + 0.25; const cc = COL[c], q = e.at === 'tgt' ? t : u; if (e.a === 'line') { const tx = u.tgt ? u.tgt : t; addFx('', (u.x + tx.x) / 2, (u.y + tx.y) / 2 + 1, 10, { line: [u.x, u.y, tx.x + (tx.x - u.x) * 0.9, tx.y + (tx.y - u.y) * 0.9], c: cc, life: 0.42, li: cc, r: 90 }); } else addFx('', q.x, q.y + 1, 1, { ring: (e.r + (e.at === 'tgt' ? 10 : 34)), c: cc, life: e.a === 'all' ? 0.7 : 0.5, li: cc, r: 110 }); }
        spark(x, t.y, z, nrm ? 3 : 6, COL[c], { dx: (fl ? 1 : -1) * 40, v: nrm ? 50 : 80 }); if (!nrm && !pas) spark(t.x, t.y, 2, 3, [0.75, 0.68, 0.56], { v: 46, up: 24, w: 0, l: 0.45 });
        snd(nrm ? { cut: 'cut', blunt: 'blunt', pierce: 'stab', shot: 'pop', art: 'art' }[cls] || 'blunt' : big ? 'boom' : { cut: 'cut2', blunt: 'blunt2', pierce: 'stab2', shot: 'pop2', art: 'art2' }[cls] || 'blunt2', nrm ? 0.4 : 0.6, t.x);
      },
      dmg: ({ u, v, cr, wk, hd, by, dot, nrm, big }) => { const col = dot ? NCOL.p : u.foe ? cr ? NCOL.c : wk ? NCOL.w : hd ? NCOL.h : NCOL.n : NCOL.d; { const all = v + (u.na || 0), bigN = u.foe && (big || cr && !nrm); if (num(u, T.hit(all), u.na && !cr ? NCOL.n : col, bigN, dot ? 0.6 : 0)) u.na = 0; else u.na = all; } if (!dot && !(u.flT > W.t)) { u.fl = 0.1; u.flT = W.t + (cr || big ? 0.26 : 0.36); u.fk = cr || big ? 0.6 : 0.36; } if (!dot && by && !u.act) u.kx = (u.x > by.x ? 1 : -1) * (u.kind ? 1 : 3) * (cr ? 1.5 : 1); if (cr && !dot) snd('crit', 0.35, u.x); if ((big || cr && u.kind) && u.foe && sh.stopT <= 0) { sh.stop = 0.045; sh.stopT = 0.5; } },
      miss: ({ u }) => { num(u, 'MISS', NCOL.h, 0, 0.5); snd('miss', 0.25, u.x); },
      heal: ({ u, v }) => { num(u, '+' + T.hit(v), NCOL.g, 0, 0.8); if (!(u.hT > W.t) && crowd(u)) { u.hT = W.t + 0.5; addFx('heal', u.x, u.y + 1, u.lz || 0, { li: COL.G, r: 34, u }); snd('heal', 0.32, u.x); } },
      bar: ({ u }) => { if (!(u.bT > W.t)) { u.bT = W.t + 0.6; addFx(u.foe ? 'wallY' : 'wallB', u.x, u.y + 2, u.lz || 0, { li: COL.B, r: 40, u }); snd('wall', 0.35, u.x); } },
      buff: ({ u, s, neg }) => { if (!(u.uT > W.t) && crowd(u)) { u.uT = W.t + 0.45; addFx(neg ? 'down' : 'up', u.x, u.y + 1, (u.lz || 0) + 6, { u }); } },
      cool: ({ u, to }) => { for (const q of to === 'team' ? W.party : [u]) if (q.hp > 0) addFx('popY', q.x, q.y, 34 + (q.lz || 0), { u: q }); },
      cure: ({ u }) => addFx('popG', u.x, u.y, 18 + (u.lz || 0), { li: COL.G, r: 30, u }),
      taunt: ({ u }) => addFx('', u.x, u.y + 1, 1, { ring: 90, c: [1, 0.5, 0.3], life: 0.55, li: [1, 0.5, 0.3], r: 80 }),
      ail: ({ u, a }) => { if (a === 'freeze') addFx('ice', u.x, u.y + 2, u.lz || 0, { li: COL.B, r: 46 }); if (a === 'stun') snd('stun', 0.4, u.x); },
      brk: ({ u }) => { const calm = !u.kind && sh.brkT > W.t; if (!calm) { sh.brkT = W.t + 0.5; addFx('shatter', u.x, u.y + 1, mid(u), { li: COL.B, r: 90 }); num(u, 'BREAK', [0.56, 0.86, 1], 1, u.kind ? 1.25 : 0.8); snd('break', u.kind ? 0.9 : 0.55, u.x); } if (u.kind && sh.stopT <= 0) { sh.stop = 0.06; sh.stopT = 0.5; } spark(u.x, u.y, mid(u), 14, COL.B, { v: 110, up: 80 }); },
      die: ({ u }) => { if (u.foe) { addFx(u.kind ? 'smoke' : 'dust', u.x - 8, u.y, 6 + (u.lz || 0), {}); addFx('dust', u.x + 9, u.y + 2, 8 + (u.lz || 0), { d: 0.06 }); snd(u.kind ? 'fall' : 'die', u.kind ? 0.9 : 0.4, u.x); if (u.kind) for (let i = 0; i < 6; i++) addFx('smoke', u.x + (rnd() - 0.5) * 70, u.y + (rnd() - 0.5) * 14, rnd() * 40, { d: i * 0.09 }); } else { snd('down', 0.6, u.x); addFx('dust', u.x, u.y, 4, {}); } },
      rise: ({ u }) => { addFx('sealG', u.x, u.y, 0, { add: 1, li: COL.G, r: 60, top: 0 }); snd('rise', 0.7, u.x); },
      pas: ({ u, n }) => { if (tags.filter(t => t.t < t.l).length < 3) tag(u, n, 'cream', 0.95); },
      loot: a => { const u = a.u, n = min(8, a.money); spark(u.x, u.y, 12, n, [1, 0.84, 0.36], { v: 44, up: 90, l: 0.7, s: 2, w: 0.5 }); if (a.stone) { spark(u.x, u.y, 12, min(6, a.stone), [0.5, 0.92, 1], { v: 40, up: 110, l: 0.9, s: 2, w: 0.9 }); pick('召喚石 +' + a.stone, 'sign'); } if (a.kake) pick(D.heroes[a.kake[0]].n + 'の欠片' + (a.kake[1] > 1 ? ' +' + a.kake[1] : ''), 'cream'); for (const [it, k] of a.items) if (k === 'keep') { pick(D.RAR[it.r] + ' ' + SL.R.itemName(it), it.r >= 4 ? 'red' : 'dark'); snd(it.r >= 4 ? 'rare' : 'item', 0.5, u.x); spark(u.x, u.y, 14, it.r >= 4 ? 16 : 5, it.r >= 4 ? [1, 0.8, 0.4] : [1, 1, 0.9], { v: 40, up: 120, l: 1, s: 2 }); } },
      level: ({ ids }) => { for (const id of ids) { const u = W.party.find(p => p.id === id); if (u) { addFx('up', u.x, u.y + 1, (u.lz || 0) + 4, { u, li: COL.Y, r: 36 }); if (!(sh.lvT > W.t)) { sh.lvT = W.t + 1.2; tag(u, 'Lv' + S.heroes[id].l, 'cream', 1); } } } snd('level', 0.4); },
      boss: ({ u }) => { sh.bossT = 0; snd('boss', 0.9); if (SL.snd) SL.snd.boss(true); },
      won: ({ boss }) => { if (boss && SL.snd) { SL.snd.boss(false); snd('win', 0.8); } },
      wipe: () => { if (SL.snd) SL.snd.boss(false); snd('wipe', 0.7); },
      return: () => { for (const u of W.party) { addFx('sealB', u.x, u.y, 0, { add: 1, li: COL.B, r: 50, top: 0 }); u.born = W.t; } snd('rise', 0.6); },
      home: ({ f, id }) => { pick('塔' + f + '階で撤退、' + D.land[id].n + 'へ', 'dark'); for (const u of W.party) addFx('sealB', u.x, u.y, 0, { add: 1, li: COL.B, r: 50, top: 0 }); snd('rise', 0.6); },
      floor: ({ f, stone, seat }) => { plate = 2.2; sh.plate = (f + 1) + '階'; snd('floor', 0.6); pick('召喚石 +' + stone, 'sign'); if (seat) pick('編成枠 +1', 'red'); ask(); },
      glint: () => snd('glint', 0.5), ex: ({ id, r }) => { pick(D.heroes[id].x[0], 'red'); snd('rare', 0.9); addFx('sealY', W.cx, W.cy, 0, { k: 'seal', add: 1, li: COL.Y, r: 80, top: 0 }); }
    };
    const pick = (s, sty) => { picks.push({ s, sty, t: 0 }); if (picks.length > 4) picks.shift(); }; sh.pick = pick;

    function reset() { land = W.land; gen++; for (const k in minis) delete minis[k]; miniN = 0; for (const k in chunks) { if (chunks[k].ok) g.drop(chunks[k].t); delete chunks[k]; } A.forget(k => k[0] === 'l' || k[0] === 'b'); g.far(null); fx.length = nums.length = parts.length = tags.length = 0; sh.env = ENV[W.mode === 'tower' ? 'tower' : W.land]; if (g.used() > 8) { g.free('land'); A.forget(k => (k[0] === 'c' && D.foes[k.split(':')[1]]) || (k[0] === 'p' && k !== 'p:glint')); } snapCam(); plate = 2.4; sh.plate = W.mode === 'tower' ? W.floor + '階' : ''; ask(); sh.black = 1; if (SL.snd) { SL.snd.boss(false); SL.snd.scene(W.mode === 'tower' ? 'tower' : W.land); } }
    const snapCam = () => { const c = sh.cam; c.x = W.cx; c.y = W.cy; c.vx = c.vy = 0; c.a = W.cx * AF; c.h = hp(c.a); };
    sh.attach = w => { W = sh.W = w; };
    sh.fit = () => { const r = sh.rect; if (r) g.resize(r[0], r[1], r[2]); fy = g.VH * 0.66; sh.horizon(); };
    sh.horizon = () => { HZ = Math.round(max(g.VH * 0.2, sh.top + g.VH * 0.1)); RR = Math.round(g.VH * 0.17); Y0 = HZ + RR; TH = RR * PI / 2; cv.y0 = Y0; cv.R = RR; cv.hz = HZ; };
    /* 初めの絵がそろったか。0〜1 */
    sh.loaded = () => { const need = W.party.map(u => 'c:' + u.id + ':idle').concat(W.party.map(u => 'c:' + u.id + ':run')), l = D.land[W.land]; if (W.mode === 'land') { need.push('b:' + W.land, ...l.foes.map(f => 'c:' + f + ':idle'), ...l.foes.map(f => 'c:' + f + ':idle:L')); need.push(...SL.land.used(W.land).filter(p => p !== 'glint').map(p => 'p:' + p)); } else need.push('w:' + themeOf(floor((W.floor - 1) / 10))); let n = 0; for (const k of need) if (A.ready[k]) n++; let t = need.length; if (W.mode === 'land') for (const k in chunks) { t++; if (chunks[k].ok) n++; } return n / t; };

    /* ---- 一枚を組み立てる ---- */
    const cumOf = {}; const at = (id, an, t, loop) => { const K = id + an; let c = cumOf[K]; if (!c) { const L = SL.chars[id].anims[an]; if (!L) return 0; let s = 0; c = cumOf[K] = L.map(q => s += q.d); } const e = c[c.length - 1]; if (loop) t %= e; let i = 0; while (i < c.length - 1 && t >= c[i]) i++; return i; };
    const pool = []; let pn = 0; const draw = () => { const o = pool[pn] || (pool[pn] = {}); pn++; return o; };
    const o1 = {}, wob = {};
    function unit(u, a, dt) {
      if (u.lz === undefined) { u.lz = 0; } const x = lerp(u.px, u.x, a) + (u.kx || 0), y = lerp(u.py, u.y, a), lev = W.mode === 'land' ? levAt(x, y) : 0, tz = (lev & 3) * HILL - (lev & 4 ? 3 : 0); u.lz += (tz - u.lz) * min(1, dt * 11); if (u.kx) u.kx *= Math.pow(0.0008, dt); if (u.fl > 0) u.fl -= dt; const p = place(x, y, u.lz); u.sx = p[0]; u.sy = p[1]; if (p[3] < -0.05) { u.sx = -999; return; }
      const K = 'c:' + u.id + ':'; let an = u.an, i, tm = u.at + (a - 1) * SL.DTMS * u.sp; if (tm < 0) tm = 0; const ch = SL.chars[u.id]; let left = false, wn = -1;
      /* 敵の向きと歩き。向きは一瞬の迷いでは変えない。歩きは進んだ距離でコマを送るので、足が地面を滑らない */
      if (u.foe) { if (u.vf === undefined || u.act) u.vf = u.f; if (u.vf !== u.f) { u.vt = (u.vt || 0) + dt; if (u.vt > 0.12) u.vf = u.f; } else u.vt = 0; left = u.vf < 0; u.wk = u.mv > 3 ? 0.16 : max(0, (u.wk || 0) - dt); if (u.wk > 0 && an === 'idle' && u.hp > 0 && g.frames[K + 'walk']) { an = 'walk'; const n = ch.anims.walk.length; u.wp = ((u.wp === undefined ? u.u * 0.37 : u.wp) + dt * min(2.3, u.mv / ch.step) * ((u.x - u.px) * u.vf < -0.05 ? -1 : 1) + 4) % 1; wn = floor(u.wp * n) % n; } } if (!g.frames[K + an]) { an = 'idle'; tm = W.t * 1000; } if (u.hp <= 0 && g.frames[K + 'hurt']) { an = 'hurt'; const L = SL.chars[u.id].anims.hurt.length; i = min(floor(L * 0.42), at(u.id, 'hurt', tm)); } else i = wn >= 0 ? wn : at(u.id, an, tm + (an === 'idle' ? (u.u % 7) * 130 : 0), an === 'idle' || an === 'run'); const own = left && g.frames[K + an + ':L'], f = fr(K + an + (own ? ':L' : ''), i); if (!f) return; const q = draw(); q.f = f; q.ox = own ? ch.w - ch.ox : ch.ox; q.oy = ch.oy; q.x = p[0]; q.y = p[1]; q.fy = p[1]; q.bq = p[4]; q.d = p[2] + (u.foe ? 0 : 0.2); q.fl = u.foe ? left && !own : u.f > 0; q.lf = left; q.sway = 0; q.ph = 0; q.al = 1; q.tint = null; q.mix = 0; q.glow = 0; q.cast = 1; q.sh = SHADE[u.id]; q.hero = !u.foe; q.big = null; q.pr = null;
      const age = W.t - u.born; if (age < 0.4) q.al = age / 0.4; if (u.dead) { if (u.foe) { q.al = max(0, 1 - u.dieT / 0.65); q.y += 0; } else { q.al = 0.62; q.tint = [0.3, 0.3, 0.36]; q.mix = 0.55; } q.cast = 0; }
      if (u.fl > 0) { q.tint = [1, 0.96, 0.9]; q.mix = (u.fk || 0.5) * min(1, u.fl / 0.07); } else if (u.ail.freeze) { q.tint = [0.62, 0.86, 1]; q.mix = 0.5; } else if (u.ail.poison) { q.tint = [0.56, 0.36, 0.7]; q.mix = 0.2; } else if (u.brk > 0) { q.tint = [0.3, 0.36, 0.52]; q.mix = 0.34; } if (p[3] < 1 && W.mode === 'tower') { const k = clamp((1 - p[3]) * 0.75, 0, 0.7); if (!q.tint) { q.tint = [0.1, 0.1, 0.2]; q.mix = k; } }
      if (u.ail.burn && rnd() < dt * 14) spark(x + (rnd() - 0.5) * 14, y + 1, u.lz + rnd() * 20, 1, rnd() < 0.5 ? COL.R : COL.Y, { v: 6, up: 40, g: -50, l: 0.5, s: 2 }); if (u.bar > 0 && u.hp > 0) g.ring(p[0], p[1], 34, 15, [0.35, 0.62, 1], 0.5, 0.2);
      if (!u.foe || u.kind) g.light(p[0], p[1] - 16, 60, [1, 0.9, 0.74], (sh.env.amb[1] < 0.75 ? 0.5 : 0.12));
    }
    /* 木や建物の陰に隠れた時は、その物を点の抜けで透かす */
    const cover = (o, P, u) => u.sx > -900 && u.hp > 0 && u.y < o.d && abs(u.sx - o.x) < P.w * 0.42 + 6 && u.sy - 4 > o.y - P.h && u.sy - 30 < o.y;
    const HT = [0, 0, 0], put = q => { o1.al = q.al; o1.tint = q.tint; o1.mix = q.mix; o1.glow = q.glow; o1.sway = q.sway; o1.ph = q.ph; o1.far = 0; const b = q.bq; if (b > 0.2) { const k = S1(min(1, b) * PI / 2), m = k * k * k * 0.78; if (!q.tint || m > q.mix) { o1.tint = HT; o1.mix = m; } o1.far = b > 1; } g.spr(q.f, q.ox, q.oy, q.x, q.y, q.fl, o1); o1.far = 0; };
    /* 建物の奥行き。切り口の絵を一点ずつ奥へずらして重ねる。画面の左にある物は右の面、右にある物は左の面が見える。光は左上なので右の面を暗くする */
    const SD = [0.1, 0.09, 0.18], oc = {};
    function depth(q) {
      const P = q.pr.P, F = g.frames['p:' + q.pr.k], s = P.deep * clamp((g.VW / 2 - q.x) / (g.VW * 0.5), -1, 1) * (1 - 0.6 * min(1, q.bq)), n = Math.round(abs(s)); if (n < 1 || !F || F.length < P.n + 2) return; const dark = s > 0 ? 0.44 : 0.14, up = P.deep * 0.4, m0 = q.mix, t0 = q.tint, f0 = q.f, x0 = q.x, y0 = q.y;
      for (let i = n; i > 0; i--) { const k = i / n, dy = up * k, lit = P.deep > 9 && n > 5 && (k > 0.26 && k < 0.44 || k > 0.62 && k < 0.8), f = i === n ? f0 : F[P.n + (lit ? 1 : 0)], c = Math.ceil(dy); oc.u = f.u; oc.v = f.v + c; oc.l = f.l; oc.x = f.x; oc.y = f.y + c; oc.w = f.w; oc.h = f.h - c; if (oc.h < 1) continue; q.f = oc; q.x = x0 + s * k; q.y = y0 - dy; q.tint = SD; q.mix = i === n ? 0.86 : lit ? dark * 0.4 : dark + (i % 4 === 0 ? 0.12 : 0) + k * 0.08; put(q); }
      q.f = f0; q.x = x0; q.y = y0; q.tint = t0; q.mix = m0;
    }
    /* 手前の前景。画面の左右の下に、景色より速く流れる木や柱を暗く置く。合成の時に角ごとぼける */
    const FG = { sougen: 'oakSmall', yamazato: 'mapleTree', dennou: 'pole', kashi: 'lollyG', jouki: 'lampG', yuki: 'firSmall', sabaku: 'palmT', bochi: 'deadTree', kaitei: 'kelpT', getsumen: 'crystalM', kousoku: 'weed', chikurin: 'bambooB' };
    function front(c) { const k = FG[W.land], P = SL.props[k], X = c.x * 1.35, Y = c.y * 1.35, A_ = 150, B_ = 120; for (let j = floor(Y / B_) - 1; j < floor(Y / B_) + 4; j++) for (let i = floor((X - g.VW) / A_) - 1; i < (X + g.VW) / A_ + 1; i++) { if (h2(i, j, 77) > 0.7) continue; const x = i * A_ + h2(i, j, 78) * 90 - X + g.VW / 2, y = j * B_ + h2(i, j, 79) * 60 - Y + g.VH, al = clamp((abs(x - g.VW / 2) / g.VW - 0.36) / 0.1, 0, 1); if (al <= 0 || y < g.VH + 14 || y > g.VH + P.h || x < -P.w || x > g.VW + P.w) continue; const f = fr('p:' + k, 0); if (!f) return; o1.al = al; o1.tint = SD; o1.mix = 0.42; o1.glow = 0; o1.sway = P.sway || 0; o1.ph = i; o1.far = 0; g.spr(f, P.ox, P.oy, x, y, i & 1, o1); } }
    function weather(dt, e) {
      const T0 = g.time, VW = g.VW, VH = g.VH, cx = W.mode === 'tower' ? sh.cam.a * 150 : sh.cx, cy = W.mode === 'tower' ? -sh.cam.h : sh.cy, wrap = (v, m) => ((v % m) + m) % m; const F = (n, fn) => { for (let i = 0; i < n; i++) fn(i, h2(i, 1, 7), h2(i, 2, 7), h2(i, 3, 7)); }; const P = (x, y, w, h, c, al, gl) => g.box(floor(x), floor(y), w, h, c, al, gl); const k = VW * VH / 92000;
      switch (e.wx) {
        case 'seed': F(14 * k, (i, a, b, c) => P(wrap(a * 400 + T0 * (9 + c * 9) - cx, VW + 20) - 10, wrap(b * 400 + S1(T0 * 0.8 + i) * 9 + T0 * 3 - cy, VH), 1, 1, [1, 1, 0.86], 0.9, 0.4)); break;
        case 'maple': F(20 * k, (i, a, b, c) => { const s = S1(T0 * 2.2 + i * 1.7); P(wrap(a * 400 + T0 * (12 + c * 10) + s * 7 - cx, VW + 20) - 10, wrap(b * 400 + T0 * (17 + c * 15) - cy, VH + 10) - 5, s > 0 ? 3 : 2, s > 0 ? 2 : 3, c > 0.5 ? [0.88, 0.36, 0.2] : [0.96, 0.66, 0.24], 1, 0.12); }); break;
        case 'rain': F(80 * k, (i, a, b, c) => { const y = wrap(b * 500 + T0 * (330 + c * 120), VH + 30) - 20, x = wrap(a * 400 - T0 * 40 - cx, VW + 20) - 10; P(x, y, 1, 5 + c * 5, [0.6, 0.76, 1], 0.5, 0.2); }); F(16 * k, (i, a, b) => { const t = wrap(T0 * 1.4 + a * 3, 1); g.ring(wrap(a * 400 - cx, VW), Y0 - 20 + wrap(b * 400 - cy, VH - Y0 + 20), 4 + t * 10, 2 + t * 4, [0.5, 0.66, 0.9], 0.4 * (1 - t), 0.4); }); break;
        case 'sprinkle': F(18 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 + i) * 6 - cx, VW), wrap(b * 400 + T0 * (12 + c * 9) - cy, VH), 2, 1, [[1, 0.5, 0.6], [0.5, 0.85, 0.72], [1, 0.85, 0.4], [0.66, 0.56, 0.9]][i % 4], 1, 0.3)); break;
        case 'ember': F(24 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 * 1.3 + i) * 10 - cx, VW), wrap(b * 400 - T0 * (16 + c * 22) - cy, VH), 1, c > 0.7 ? 2 : 1, [1, 0.56 + c * 0.2, 0.22], 0.6 + 0.4 * S1(T0 * 5 + i), 1)); break;
        case 'snow': F(70 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 * 0.9 + i) * 8 - T0 * 7 - cx * (0.8 + c * 0.4), VW), wrap(b * 400 + T0 * (18 + c * 22) - cy * (0.8 + c * 0.4), VH), c > 0.75 ? 2 : 1, c > 0.75 ? 2 : 1, [0.95, 0.98, 1], 1, 0.35)); break;
        case 'sand': F(40 * k, (i, a, b, c) => P(wrap(a * 500 + T0 * (90 + c * 80) - cx, VW + 20) - 10, wrap(b * 400 + S1(T0 * 2 + i) * 5 - cy, VH), 3 + c * 5, 1, [1, 0.88, 0.6], 0.42, 0.1)); break;
        case 'wisp': F(9 * k, (i, a, b, c) => { const x = wrap(a * 400 + S1(T0 * 0.5 + i * 2) * 26 - cx, VW + 40) - 20, y = wrap(b * 400 + C1(T0 * 0.4 + i) * 14 - cy, VH + 40) - 20; P(x, y, 2, 2, [0.6, 0.95, 1], 1, 1); g.light(x, y, 26, [0.2, 0.6, 0.8], 0.6); }); break;
        case 'bubble': F(30 * k, (i, a, b, c) => { const s = c > 0.7 ? 3 : c > 0.35 ? 2 : 1; P(wrap(a * 400 + S1(T0 * 1.4 + i) * 6 - cx, VW), wrap(b * 400 - T0 * (13 + c * 18) - cy, VH), s, s, [0.7, 0.95, 1], 0.6, 0.4); }); break;
        case 'dustS': F(20 * k, (i, a, b, c) => P(wrap(a * 400 + T0 * 2 - cx, VW), wrap(b * 400 - T0 * (1 + c * 3) - cy, VH), 1, 1, [0.86, 0.9, 1], 0.4 + 0.6 * S1(T0 * 0.8 + i), 0.8)); break;
        case 'fluff': F(24 * k, (i, a, b, c) => { const x = wrap(a * 400 + T0 * (10 + c * 12) - cx, VW + 10) - 5, y = wrap(b * 400 + S1(T0 * 0.8 + i * 1.3) * 12 - T0 * 4 - cy, VH); P(x, y, 2, 1, [1, 0.97, 0.9], 1, 0.4); P(x, y + 1, 1, 2, [0.9, 0.85, 0.8], 0.8, 0.1); }); break;
        case 'firefly': F(18 * k, (i, a, b, c) => { const v = max(0, S1(T0 * (0.9 + c) + i * 2.4)), x = wrap(a * 400 + S1(T0 * 0.6 + i) * 20 - cx, VW), y = wrap(b * 400 + C1(T0 * 0.45 + i * 1.4) * 14 - cy, VH); if (v > 0.1) { P(x, y, v > 0.6 ? 2 : 1, v > 0.6 ? 2 : 1, [0.8, 1, 0.45], 1, 1); g.light(x, y, 22, [0.5, 0.8, 0.2], v * 0.55); } }); break;
        case 'up': F(16 * k, (i, a, b, c) => P(wrap(a * 400 + T0 * (8 + c * 20) - cx, VW), wrap(b * 400 + S1(T0 + i) * 6 - cy * 1.4, VH), W.floor > 200 ? 1 : 2, 1, [1, 1, 1], 0.7, 0.4)); break;
      }
    }
    const digits = (s, x, y, c, big, al) => { const pre = big ? 'x:gB' : 'x:g'; let w = 0; const L = []; for (const q of s) { const f = fr(pre + q, 0) || fr('x:g' + q, 0); if (!f) return; L.push(f); w += f.w - 1; } let X = x - w / 2; for (const f of L) { g.glyph(f, X, y - f.h - f.y, c, al); X += f.w - 1; } };
    sh.digits = digits;
    const bar = (x, y, w, r, r2, c, c2) => { x = g.snap(x); y = g.snap(y); g.box(x - 1, y - 1, w + 2, c2 ? 6 : 4, [0.07, 0.06, 0.1], 1, 0, 1); if (r2 > r) g.box(x, y, max(0.5, w * r2), 2, [0.96, 0.92, 0.82], 1, 0, 1); if (r > 0) { g.box(x, y, max(0.5, w * r), 2, c, 1, 0, 1); } if (c2) g.box(x, y + 3, max(0.5, w * c2), 1, [0.45, 0.76, 1], 1, 0, 1); };
    const HPC = r => r > 0.5 ? [0.36, 0.78, 0.42] : r > 0.25 ? [0.94, 0.72, 0.24] : [0.9, 0.3, 0.24];

    /* 左下の編成。顔、体力、技の準備 */
    const face = u => { const f = fr('c:' + u.id + ':idle', 0); if (!f) return null; const c = CR[u.id], x0 = max(c[0] + 6, f.x), y0 = max(c[1] + 2, f.y), x1 = min(c[0] + 30, f.x + f.w), y1 = min(c[1] + 21, f.y + f.h); return { u: f.u + x0 - f.x, v: f.v + y0 - f.y, l: f.l, x: x0 - c[0] - 6, y: y0 - c[1] - 2, w: x1 - x0, h: y1 - y0 }; };
    function hud(dt) {
      const n = W.party.length, gap = 2, cw = min(30, floor((g.VW - 8 - gap * (n - 1)) / n)), ch = 30, y0 = g.VH - ch - 4; let x = 4;
      for (const u of W.party) {
        const r = u.hp / u.mhp; u.hr = u.hr === undefined ? r : u.hr > r ? max(r, u.hr - dt * 0.45) : r; const act = u.act && u.act.q, down = u.hp <= 0; g.box(x + 1, y0, cw - 2, ch, [0.07, 0.07, 0.1], 1, 0, 1); g.box(x, y0 + 1, cw, ch - 2, [0.07, 0.07, 0.1], 1, 0, 1); const bc = down ? [0.2, 0.2, 0.24] : act ? [0.66, 0.16, 0.13] : [0.115, 0.25, 0.45]; g.box(x + 1, y0 + 1, cw - 2, ch - 2, bc, 1, 0, 1); g.box(x + 1, y0 + 1, cw - 2, 1, bc.map(v => v * 1.35), 1, 0, 1);
        const f = u.fc && u.fcg === g.frames['c:' + u.id + ':idle'] ? u.fc : (u.fcg = g.frames['c:' + u.id + ':idle'], u.fc = face(u)); if (f) { const cut = max(0, 24 - (cw - 4)), l = max(f.x, cut / 2), rr = min(f.x + f.w, 24 - cut / 2); g.push(g.B.ov, x + 2 + l - cut / 2, y0 + 2 + f.y, rr - l, f.h, f.u + l - f.x, f.v, f.l, 0, 0.16, 0.16, 0.2, down ? 0.75 : u.fl > 0 ? 0 : 0, 1, 0, 0, 0); }
        const by = y0 + 21; g.box(x + 1, by, cw - 2, 4, [0.07, 0.06, 0.1], 1, 0, 1); if (u.hr > r) g.box(x + 2, by + 1, (cw - 4) * u.hr, 2, [0.96, 0.92, 0.82], 1, 0, 1); if (r > 0) g.box(x + 2, by + 1, max(0.5, (cw - 4) * r), 2, HPC(r), 1, 0, 1); if (u.bar > 0) g.box(x + 2, by + 1, max(0.5, (cw - 4) * min(1, u.bar / u.mhp)), 1, [0.6, 0.86, 1], 1, 0, 1);
        const pw = floor((cw - 4 - 2) / 3); for (let i = 0; i < 3; i++) { const q = u.sk[i], k = down ? 0 : 1 - max(0, q.cd) / q.ct, px = x + 2 + i * (pw + 1); g.box(px, by + 5, pw, 2, [0.07, 0.07, 0.1], 1, 0, 1); if (k > 0) g.box(px, by + 5, max(0.5, pw * k), 2, k >= 1 ? i === 2 ? [1, 0.55, 0.3] : [1, 0.86, 0.45] : [0.5, 0.56, 0.62], 1, 0, 1); }
        x += cw + gap;
      }
    }
    /* 右上の地図。一点が8歩ぶん。赤=敵、大きい赤=主、金=味方、白=次の目的地。塔では今いる10階ぶんを縦に見せる */
    const MW = 52, MH = 40, mb = new Uint8Array(MW * MH * 4), mdot = (x, y, w, h, c) => { x = Math.round(x - w / 2); y = Math.round(y - h / 2); for (let v = -1; v <= h; v++) for (let u = -1; u <= w; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; const e = v < 0 || u < 0 || v === h || u === w; if (e && (v < 0 || v === h) && (u < 0 || u === w)) continue; const i = (Y * MW + X) * 4, q = e ? INK : c; mb[i] = q[0]; mb[i + 1] = q[1]; mb[i + 2] = q[2]; } }, INK = [18, 17, 24], RED = [232, 62, 46], GOLD = [255, 214, 92], PALE = [255, 250, 236], CYAN = [150, 236, 255]; let mapT = 0, meterY = 0;
    function drawMap() {
      for (let i = 3; i < mb.length; i += 4) mb[i] = 255;
      if (W.mode === 'tower') {
        const f0 = floor((W.floor - 1) / 10) * 10, pw = W.party.length ? (W.cx / 440) - W.floor : 0; for (let y = 0; y < MH; y++) { const n = floor((MH - 1 - y) / 4), f = f0 + n + 1, on = f === W.floor, done = f < W.floor; for (let x = 0; x < MW; x++) { const i = (y * MW + x) * 4, inr = x > 12 && x < 40, line = (MH - 1 - y) % 4 === 0; let c = inr ? line ? [44, 40, 52] : on ? [240, 206, 126] : done ? [164, 134, 98] : [104, 104, 128] : [44, 58, 96]; if (inr && !line && f % 10 === 0 && !on) c = [190, 70, 54]; mb[i] = c[0]; mb[i + 1] = c[1]; mb[i + 2] = c[2]; } }
        const n = (W.floor - 1) % 10; mdot(14 + clamp(pw, 0, 1) * 24, MH - 2.5 - n * 4, 3, 3, GOLD); for (const u of W.foes) if (u.hp > 0) mdot(14 + clamp(u.x / 440 - W.floor, 0, 1) * 24, MH - 2.5 - n * 4, 2, 2, RED); return;
      }
      const X0 = floor(W.cx / 8) - MW / 2, Y0_ = floor(W.cy / 8) - MH / 2; let ck = '', m = null; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const wx = X0 + x, wy = Y0_ + y, k = (wx >> 5) + ',' + (wy >> 5), i = (y * MW + x) * 4; if (k !== ck) { ck = k; m = minis[k]; } if (m) { const t = ((wy & 31) * 32 + (wx & 31)) * 3; mb[i] = m[t]; mb[i + 1] = m[t + 1]; mb[i + 2] = m[t + 2]; } else { const q = (x + y) & 3 ? 34 : 44; mb[i] = q; mb[i + 1] = q; mb[i + 2] = q + 8; } }
      const at = (x, y) => [x / 8 - X0, y / 8 - Y0_], edge = q => [clamp(q[0], 3, MW - 4), clamp(q[1], 3, MH - 4)]; if (W.goal) { const q = edge(at(W.goal.x, W.goal.y)); mdot(q[0], q[1], 3, 3, PALE); } if (W.drop) { const q = edge(at(W.drop.x, W.drop.y)); mdot(q[0], q[1], 2, 2, CYAN); }
      for (const u of W.foes) if (u.hp > 0) { const q = edge(at(u.x, u.y)), s = u.kind ? 4 : 2; mdot(q[0], q[1], s, s, RED); } const q = at(W.cx, W.cy); mdot(q[0], q[1], 3, 3, GOLD);
    }
    /* 左上の与ダメージ。一段目は隊の合計、下は多い順に四人。棒はいちばん多い人を満杯とする */
    const mini = (u, x, y, h) => { const f = u.fc; if (!f) return; const a = max(f.y, 4), b = min(f.y + f.h, 4 + h), l = max(f.x, 5), r = min(f.x + f.w, 19); if (b > a && r > l) g.push(g.B.ov, x + l - 5, y + a - 4, r - l, b - a, f.u + l - f.x, f.v + a - f.y, f.l, 0, 0, 0, 0, 0, 1, 0, 0, 0); };
    let rankT = 0, rank = [];
    function meters(dt) {
      const boss = W.boss && W.boss.hp > 0, ty = boss ? 35 : 4; meterY = meterY ? meterY + (ty - meterY) * min(1, dt * 9) : ty; const top = sh.top + meterY;
      if (S.opt.map !== 0) { mapT -= dt; if (mapT <= 0) { mapT = 0.12; drawMap(); g.mapPut(mb, MW, MH); } const x = g.VW - MW - 6, y = top + (boss ? 0 : 19); g.box(x - 2, y - 2, MW + 4, MH + 4, [0.07, 0.07, 0.1], 1, 0, 1); g.box(x - 1, y - 1, MW + 2, MH + 2, [0.94, 0.9, 0.8], 1, 0, 1); g.mapDraw(x, y, MW, MH); }
      if (S.opt.dps !== 0) {
        rankT -= dt; if (rankT <= 0) { rankT = 0.5; rank = W.party.filter(u => u.dps >= 1).sort((p, q) => q.dps - p.dps).slice(0, 4); for (const u of W.party) if (!rank.includes(u)) u.ry = undefined; sh.dpsV = W.party.reduce((s, u) => s + (u.dps || 0), 0); for (const u of rank) u.dv = u.dps; }
        if (!rank.length) return; const l = g.label('DPS', 'sign', 8), x = 4, w = 52, m = rank[0].dv || 1; g.lab(l, x, top); left(T.hit(sh.dpsV), x + l.w + 3, top + l.h - 2, [1, 0.97, 0.88]);
        rank.forEach((u, i) => { const y0 = i * 14; u.ry = u.ry === undefined ? y0 : u.ry + (y0 - u.ry) * min(1, dt * 10); const y = g.snap(top + l.h + 3 + u.ry), c = COL[HC[u.id]], k = clamp(u.dv / m, 0, 1); u.rk = u.rk === undefined ? k : u.rk + (k - u.rk) * min(1, dt * 6); g.box(x, y, 14 + w + 2, 14, [0.07, 0.07, 0.1], 1, 0, 1); g.box(x + 1, y + 1, 14, 12, [0.115, 0.25, 0.45], 1, 0, 1); mini(u, x + 1, y + 1, 12); g.box(x + 16, y + 1, w - 1, 12, [0.17, 0.16, 0.2], 1, 0, 1); g.box(x + 16, y + 1, max(1, (w - 1) * u.rk), 12, [c[0] * 0.62, c[1] * 0.55, c[2] * 0.6], 1, 0, 1); right(T.hit(u.dv), x + 15 + w, y + 12, [1, 0.97, 0.88]); });
      }
    }
    const strW = s => { let w = 0; for (const q of s) { const f = fr('x:g' + q, 0); if (f) w += f.w - 1; } return w; }, left = (s, x, y, c) => digits(s, x + strW(s) / 2, y, c, 0, 1), right = (s, x, y, c) => digits(s, x - strW(s) / 2, y, c, 0, 1);
    sh.frame = (dt, a) => {
      g.time += dt; A.step(2); if (sh.stopT > 0) sh.stopT -= dt; g.clear(); if (sh.over) { sh.over(dt, sh); return; } if (!W) return;
      const c = sh.cam, e = sh.env, F = W.fight ? W.foes.filter(f => f.hp > 0) : []; let tx = W.cx, ty = W.cy; if (F.length) { let x = 0, y = 0; for (const f of F) { x += f.x; y += f.y; } const bk = W.boss ? 0.56 : 0.45; tx = lerp(tx, x / F.length, bk); ty = lerp(ty, y / F.length, bk) - (W.boss ? 14 : 0); if (W.mode === 'land') { /* 手前の仲間が下の顔の列に隠れないように寄せる */ let lo = -1e9; for (const u of W.party) if (u.hp > 0 && u.y > lo) lo = u.y; ty = max(ty, min(ty + 44, lo - g.VH * 0.39 + 44)); } } else if (W.hx !== undefined && W.mode === 'land') { tx += W.hx * 34; ty += W.hy * 26; } else if (W.mode === 'tower') tx += 22;
      const k = 1 - Math.pow(0.055, dt), dx = tx - c.x, dy = ty - c.y; if (abs(dx) > 700 || abs(dy) > 700) snapCam(); else { c.vx = lerp(c.vx || 0, dx * 3.1, min(1, dt * 6)); c.vy = lerp(c.vy || 0, dy * 3.1, min(1, dt * 6)); c.x += c.vx * dt; c.y += c.vy * dt; } c.a = c.x * AF; c.h = hp(c.a); sh.cx = g.snap(c.x - g.VW / 2); sh.cy = g.snap(c.y - g.VH * (W.mode === 'land' ? 0.61 : 0.53)); if (dimT > 0) dimT -= dt; dimV += max(-dt * 0.7, min(dt * 1.1, (dimT > 0 ? 1 : 0) - dimV)); /* 画面全体が点滅して見えないよう、ゆっくり浅く */
      pn = 0; let tl = [], tw = null; const lamp = e.lamp;
      if (W.mode === 'land') {
        tiles(sh.cx, sh.cy); sh.hole = 0; for (const kk in chunks) { const q = chunks[kk], x = q.i * 256 - sh.cx, y = q.j * 256 - sh.cy; if (!q.ok) { if (x < g.VW && y < g.VH && x > -256 && y > Y0 - TH - 256) sh.hole++; continue; } if (x < g.VW && y < g.VH && x > -256 && y > -256) tl.push({ t: g.chunks[q.t], x, y, wx: q.i * 256, wy: q.j * 256 });
          if (x > g.VW + 120 || y > g.VH + 160 || x < -376 || y < Y0 - TH - 400) continue; for (const p of q.props) { const P = p.P, px = p.x - sh.cx; if (px < -P.w || px > g.VW + P.w) continue; const py = bend(p.y - sh.cy - p.z), pb = bq; if (py - P.h > (pb > 1 ? HZ : g.VH)) continue; const n = P.n > 1 ? floor(g.time * 1000 / P.ms + p.ph * 3) % P.n : 0, f = fr('p:' + p.k, n); if (!f) continue; const o = draw(); o.f = f; o.ox = P.ox; o.oy = P.oy; o.x = px; o.y = py - (P.lift ? 3 + S1(g.time * 2 + p.ph) * 1.5 : 0); o.fy = py; o.bq = pb; o.d = p.y; o.fl = p.f; o.sway = P.sway || 0; o.ph = p.ph; o.al = 1; o.tint = null; o.mix = 0; o.glow = 0; o.cast = 1; o.sh = null; o.hero = 0; o.big = P.h > 44 ? P : null; o.pr = p; const m = p.f ? -1 : 1, fk = (0.94 + 0.06 * S1(g.time * 7 + p.ph * 5)) * (pb > 0.7 ? max(0, (1 - pb) / 0.3) : 1); if (P.li) g.light(px + P.li[0] * m, py + P.li[1], P.li[2] * 1.25, P.li[3], lamp * fk); if (P.li && pb < 0.6 && e.amb[1] < 0.95) { /* 灯りの下の地面の照り返し。雨の街は縦に長く伸びる */ const kk = (0.95 - e.amb[1]) * 0.34, lx = px + P.li[0] * m; g.glow(lx, py + 5, P.li[2] * 1.7, P.li[2] * 0.5, P.li[3], kk); if (e.wx === 'rain') g.beam(lx, py + 20, P.li[2] * 0.3, 40, P.li[3], kk * 1.3, 1.2); } if (P.li2) g.light(px + P.li2[0] * m, py + P.li2[1], P.li2[2] * 1.2, P.li2[3], lamp * fk); } }
      } else {
        const f = c.x / 440, wrapN = floor(c.a / (2 * PI) / 64) * 64, dA = wrapN * 2 * PI, dH = wrapN * TW.P, j = Math.round((f - 1) / 10), ta = themeOf(max(0, j - 1)), tb = themeOf(max(0, j)), DK = SL.DECK_, id = m => SL.M[m].id, sk = sky(f); tw = Object.assign({ a: ta, b: tb, A0: c.a - dA, ht: c.h - dH, fy, bd: j <= 0 ? -1e6 : (10 * j + 1) * 85 - dH, f, da: [id(DK[ta][0]), id(DK[ta][1]), id('slab'), 0], db: [id(DK[tb][0]), id(DK[tb][1]), id('slab'), 0], top: sk[0], bot: sk[1], cld: sk[2] }, TW);
        const n0 = floor((c.x - 210) / 92), n1 = floor((c.x + 210) / 92); for (let n = max(0, n0); n <= n1; n++) { const x = n * 92 + 30, L = TPROP[themeOf(floor((floor(x / 440) - 1) / 10))] || TPROP.sougen, kk = L[floor(h2(n, 3, 9) * L.length)], P = SL.props[kk]; if (h2(n, 5, 9) > 0.72) continue; const p = proj(x, -15.5), f0 = fr('p:' + kk, P.n > 1 ? floor(g.time * 1000 / P.ms) % P.n : 0); if (!f0 || p[3] < 0.05) continue; const o = draw(); o.f = f0; o.ox = P.ox; o.oy = P.oy; o.x = p[0]; o.y = o.fy = p[1]; o.d = p[2] - 4; o.bq = 0; o.fl = n & 1; o.sway = P.sway || 0; o.ph = n; o.al = 1; o.tint = [0.1, 0.1, 0.2]; o.mix = clamp((1 - p[3]) * 0.75, 0, 0.7); o.glow = 0; o.cast = 1; o.sh = null; o.hero = 0; o.big = null; o.pr = null; if (P.li) g.light(p[0] + P.li[0], p[1] + P.li[1], P.li[2], P.li[3], lamp * p[3]); }
      }
      for (const u of W.foes) unit(u, a, dt); for (const u of W.party) unit(u, a, dt);
      if (W.drop && W.mode === 'land') { const p = place(W.drop.x, W.drop.y, (levAt(W.drop.x, W.drop.y) & 3) * HILL), f = fr('p:glint', floor(g.time * 1000 / 110) % 6); if (f) { const o = draw(), P = SL.props.glint; o.f = f; o.ox = 12; o.oy = 12; o.x = p[0]; o.y = p[1] - 8 + S1(g.time * 3) * 2; o.fy = p[1]; o.bq = p[4]; o.d = p[2]; o.fl = 0; o.sway = 0; o.al = 1; o.tint = null; o.glow = 1; o.cast = 0; o.sh = null; o.hero = 0; o.big = null; g.light(p[0], p[1] - 8, 46, [1, 0.8, 0.35], 1); g.beam(p[0], p[1] - 40, 5, 80, [1, 0.85, 0.4], 0.35, 0.6); } }
      for (let i = 0; i < pn; i++) { const o = pool[i], P = o.big; if (!P || !o.pr) continue; let hide = 0; for (const u of W.fight ? W.foes : W.party) hide = hide || cover(o, P, u); if (W.fight) for (const u of W.party) hide = hide || cover(o, P, u); const pr = o.pr; pr.a = pr.a === undefined ? 1 : pr.a + ((hide ? 0.38 : 1) - pr.a) * min(1, dt * 6); o.al = pr.a > 0.97 ? 1 : pr.a; }
      const L = pool.slice(0, pn).sort((p, q) => p.d - q.d); const skw = W.mode === 'tower' ? 0.4 : e.sk, ft = W.mode === 'tower' ? 0.3 : e.ft;
      for (let i = 0; i < 3; i++) HT[i] = min(1, HZE[i] / e.amb[i]);
      for (const q of L) { if (q.cast && !(q.bq > 0.9)) { g.shadow(q.f, q.ox, q.oy, q.x, q.y, q.fl, skw, ft, q.al); const s = q.sh; if (s) g.disc(q.x + (q.lf ? -s[2] : s[2]), q.fy, s[0] * 0.8, s[1]); else if (q.hero) g.disc(q.x, q.fy, 22, 6); else if (q.pr && q.pr.P.deep > 9) g.disc(q.x, q.fy - 2, q.pr.P.w * 0.92, 11); } if (q.pr && q.pr.P.deep && q.bq < 0.98) depth(q); put(q); }
      if (W.mode === 'land') front(c);
      /* 効果。光る物が重なるほど一つずつを弱め、画面が白く飛ばないようにする */
      let na = 0, nl = 0; for (const q of fx) if (q.d <= 0) { if (q.ring || q.line || q.add) na += q.line ? 2 : 1; if (q.li) nl++; } const br = max(0, min(1, (e.amb[1] - 0.6) / 0.35)), kt = min(1, 1.15 / max(1, na)) * (1 - 0.35 * br); sh.ka = kt < (sh.ka || 1) ? kt : lerp(sh.ka || 1, kt, min(1, dt * 5)); /* 弱めるのはすぐ、戻すのはゆっくり。明るい地方ほど光を控える */ const ka = sh.ka, kl = min(1, 1.8 / max(1, nl)) * (1 - 0.62 * br);
      for (let i = fx.length - 1; i >= 0; i--) {
        const q = fx[i]; if (q.d > 0) { q.d -= dt; continue; } q.t += dt * q.sp; if (q.u && q.u.sx !== undefined && !q.ring) { q.x = q.u.x; q.y = q.u.y; }
        if (q.ring || q.line) { const t = q.t / q.life; if (t >= 1) { fx.splice(i, 1); continue; } const p = place(q.x, q.y, 0), al = (1 - t) * 0.78 * ka; if (q.ring) { const R0 = q.ring * (0.25 + 0.75 * (1 - (1 - t) * (1 - t))); g.ring(p[0], p[1], R0 * 2, R0 * 1.1, q.c, al, 0.1 + 0.2 * (1 - t)); g.glow(p[0], p[1], R0 * 1.6, R0 * 0.8, q.c, al * 0.2); } else { const [x0, y0, x1, y1] = q.line, n = 9; for (let j = 0; j < n; j++) { const u = j / (n - 1), pp = place(lerp(x0, x1, u), lerp(y0, y1, u), 10), kk = max(0, 1 - abs(u - t * 1.7) * 2.4); if (kk > 0) { g.glow(pp[0], pp[1], 34 * kk + 6, 24 * kk + 4, q.c, 0.75 * kk * ka); } } } if (q.li) g.light(p[0], p[1], q.r, q.li, 0.9 * (1 - t) * kl); continue; }
        const X = SL.fxs[q.k]; if (!X) { fx.splice(i, 1); continue; } let n = floor(q.t * 1000 / X.ms), x = q.x, y = q.y, z = q.z; if (q.to) { const t = min(1, q.t / q.dur); if (t >= 1) { fx.splice(i, 1); continue; } x = lerp(q.from[0], q.to.x, t); y = lerp(q.from[1], q.to.y, t); z = lerp(q.from[2], q.tz, t) + (q.k === 'arrow' ? S1(t * PI) * 8 : 0); n %= X.n; if (q.k[0] === 'o' && rnd() < 0.6) spark(x, y, z, 1, q.li, { v: 10, up: 4, g: 0, l: 0.3 }); } else if (n >= X.n) { fx.splice(i, 1); continue; }
        const p = place(x, y, z), f = fr('x:' + q.k, n); if (f) { o1.al = q.add ? 0.35 + 0.65 * ka : 1; o1.tint = null; o1.mix = 0; o1.sway = 0; o1.ph = 0; o1.glow = 0; o1.add = q.add; g.spr(f, X.ox, X.oy, p[0], p[1], q.fl, o1); o1.add = 0; } if (q.li) g.light(p[0], p[1], q.r, q.li, (q.to ? 0.7 : 1 - n / X.n * 0.8) * kl);
      }
      for (let i = parts.length - 1; i >= 0; i--) { const q = parts[i]; q.t += dt; if (q.t > q.l) { parts.splice(i, 1); continue; } const dr = Math.exp(-q.drag * dt); q.vx *= dr; q.vy *= dr; q.vz -= q.g * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.4; } const p = place(q.x, q.y, q.z), s = q.t > q.l * 0.7 ? 1 : q.s; g.box(g.snap(p[0]), g.snap(p[1]), s, s, q.c, 1, q.w); }
      weather(dt, e);
      /* 数字と札は合成のあとに載せるので、ぼけない。計器は戦いの数字より下に敷く */
      meters(dt);
      for (const u of W.foes) { if (u.hp <= 0 || u.sx === undefined || u.sx < -900) continue; const r = u.hp / u.mhp; u.hr = u.hr === undefined ? r : u.hr > r ? max(r, u.hr - dt * 0.6) : r; if (r < 1 && !u.kind) { const w = 28; bar(u.sx - w / 2, u.sy - SL.BODY[u.id][1] - 15, w, r, u.hr, [0.86, 0.3, 0.24], u.brk > 0 ? 0 : u.g / u.gm); } let ix = u.sx - Object.keys(u.ail).length * 4; const iy = u.sy - SL.BODY[u.id][1] - (u.kind ? 40 : 18); for (const k2 in u.ail) { const f = fr('x:ail_' + k2, 0); if (f) g.spr(f, 0, 9, ix, iy, 0, { ov: 1 }); ix += 8; } }
      for (const u of W.party) { if (u.hp <= 0) continue; let ix = u.sx - Object.keys(u.ail).length * 4; for (const k2 in u.ail) { const f = fr('x:ail_' + k2, 0); if (f) g.spr(f, 0, 9, ix, u.sy - 38, 0, { ov: 1 }); ix += 8; } }
      const roof = sh.top + (W.boss && W.boss.hp > 0 ? 44 : 14); for (let i = nums.length - 1; i >= 0; i--) { const q = nums[i]; q.t += dt; if (q.t > q.l) { nums.splice(i, 1); continue; } const p = place(q.x, q.y, q.z), t = q.t, up = t < 0.14 ? (1 - Math.pow(1 - t / 0.14, 2)) * 9 : 9 - min(3, (t - 0.14) * 16), al = q.t > q.l - 0.16 ? max(0.1, (q.l - q.t) / 0.16) : 1; digits(q.s, clamp(p[0], 22, g.VW - 22), max(p[1] - up, roof + (q.k || 0) * 5), q.c, q.big, al); }
      const used = []; for (let i = tags.length - 1; i >= 0; i--) { const q = tags[i]; q.t += dt; if (q.t >= q.l || q.u.sx === undefined) { tags.splice(i, 1); continue; } const l = g.label(q.text, q.sty, 9), e2 = min(1, q.t / 0.12), out = min(1, (q.l - q.t) / 0.12), h = q.u.foe ? SL.BODY[q.u.id][1] + 24 : 44, x = clamp(q.u.sx - l.w / 2, 2, g.VW - l.w - 2); let y = clamp(q.u.sy - h - l.h, sh.top + 18, g.VH - 60); /* 計器には重ねない */ if (S.opt.dps !== 0 && rank.length && x < 74) y = max(y, sh.top + meterY + 20 + rank.length * 14); if (S.opt.map !== 0 && x + l.w > g.VW - MW - 8) y = max(y, sh.top + 26 + MH + (meterY > 20 ? 14 : 0)); for (let n = 0; n < 4; n++) { const b = used.find(b => x < b[2] + 2 && x + l.w > b[0] - 2 && y < b[3] + 1 && y + l.h > b[1] - 1); if (!b) break; y = b[1] - l.h - 1.5; } if (y < sh.top) y = sh.top + 18; q.y = q.y === undefined ? y : q.y + (y - q.y) * min(1, dt * 14); used.push([x, q.y, x + l.w, q.y + l.h]); g.lab(l, x, q.y + (1 - e2) * 5, e2 * out); }
      hud(dt);
      /* 右上の札。地方の名前か塔の階 */
      { const name = W.mode === 'tower' ? D.tower.n + ' ' + W.floor + '階' : D.land[W.land].n, l = g.label(name, 'sign', 9); if (!W.boss || W.boss.hp <= 0) g.lab(l, g.VW - l.w - 4, sh.top + 4); }
      if (W.boss && W.boss.hp > 0) { const u = W.boss, r = u.hp / u.mhp; u.hr = u.hr === undefined ? 1 : u.hr; const w = g.VW - 40, l = g.label(D.foes[u.id].n, 'red', 10); sh.bossT = (sh.bossT || 0) + dt; const s = min(1, sh.bossT / 0.3), y = sh.top + 3 - (1 - s) * 40; g.lab(l, g.VW / 2 - l.w / 2, y); const by = g.snap(y + l.h + 2); g.box(19, by, w + 2, 9, [0.07, 0.06, 0.1], 1, 0, 1); if (u.hr > r) g.box(20, by + 1, w * u.hr, 4, [0.96, 0.92, 0.82], 1, 0, 1); g.box(20, by + 1, max(1, w * r), 4, [0.82, 0.22, 0.18], 1, 0, 1); g.box(20, by + 1, max(1, w * r), 1, [0.98, 0.5, 0.4], 1, 0, 1); const gr = u.brk > 0 ? u.brk / 6.5 : u.g / u.gm; g.box(20, by + 6, max(0.5, w * gr), 2, u.brk > 0 ? [1, 0.82, 0.36] : [0.45, 0.76, 1], 1, 0, 1); }
      for (let i = picks.length - 1; i >= 0; i--) { const q = picks[i]; q.t += dt; if (q.t > 2.8) picks.splice(i, 1); } picks.forEach((q, i) => { const l = g.label(q.s, q.sty, 8), s = min(1, q.t / 0.16), o = min(1, (2.8 - q.t) / 0.3); q.y = q.y === undefined ? i : q.y + (i - q.y) * min(1, dt * 10); g.lab(l, 4 - (1 - s) * 24, g.VH - 54 - (picks.length - 1 - q.y) * 17, s * o); });
      if (plate > 0 && sh.plate) { plate -= dt; const l = g.label(sh.plate, 'cream', 13), s = min(1, (2.2 - plate) / 0.2), o = min(1, plate / 0.3); g.lab(l, g.VW / 2 - l.w / 2, sh.top + 34 - (1 - max(0, s)) * 8, max(0, min(s, o))); }
      if (sh.black > 0) { const need = sh.loaded(); if (need >= 0.999) sh.black -= dt * 3; const b = clamp(sh.black, 0, 1); if (b > 0) { const n = 9, w = g.VW / n; for (let i = 0; i < n; i++) { const q = clamp(b * 1.6 - i / n * 0.6, 0, 1); if (q > 0) g.box(g.snap(i * w), 0, Math.ceil(w) + 1, g.VH * q, [0.09, 0.1, 0.14], 1, 0, 1); } } }
      const E = sh.e2 || (sh.e2 = {}); Object.assign(E, e); if (dimV > 0.01) { const m = 1 - dimV * 0.12; E.amb = [e.amb[0] * m, e.amb[1] * m, e.amb[2] * (m + 0.04)]; E.bloom = e.bloom + dimV * 0.1; }
      if (W.mode === 'land') { /* 描き足しが遅れた所は、黒ではなく地面の色にしておく */ const gc = SL.land.REG[W.land].base[1][3]; E.void = [gc[0] / 255, gc[1] / 255, gc[2] / 255]; E.dof = [HZ / g.VH + 0.08, e.dof[1]]; cv.haze = HZE; cv.of[0] = c.x * 0.01; cv.of[1] = c.x * 0.03 + g.time * 1.4; cv.of[2] = c.x * 0.06; cv.of[3] = c.x * 0.15; }
      g.render(E, W.mode === 'tower' ? c.a * 150 : sh.cx, W.mode === 'tower' ? -c.h : sh.cy, tl, tw, tw ? null : cv);
    };
    return sh;
  };
  /* 塔の通路の素材。wall.js と同じ表 */
  SL.DECK_ = { sougen: ['plank', 'slab'], yamazato: ['tileB', 'plank'], dennou: ['ironM', 'neonC'], kashi: ['biscu', 'cream'], jouki: ['copM', 'brassM'], yuki: ['clothW', 'plank'], sabaku: ['sandst', 'sandst'], bochi: ['slab', 'basalt'], kaitei: ['verd', 'shellM'], getsumen: ['carW', 'ironM'], kousoku: ['conc', 'carY'], chikurin: ['bamboo', 'plank'] };
})();
