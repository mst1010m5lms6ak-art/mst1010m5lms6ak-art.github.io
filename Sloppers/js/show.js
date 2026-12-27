/* 上半分の見せ方。絵の手配、カメラ、効果、数字、計器。戦いの中身(field.js)から届く知らせを絵と音に変える */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, T = SL.T, min = Math.min, max = Math.max, abs = Math.abs, floor = Math.floor, S1 = Math.sin, C1 = Math.cos, rnd = Math.random, PI = Math.PI;
  const WD = SL.world, h2 = SL.land.h2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v;

  /* 地方ごとの空気。時間帯と天気は決まっている。far:奥へ行くほど空気の色へ寄せる強さ cloud:大きな影と日だまりの濃さ */
  const base = { amb: [1, 1, 1], lamp: 1, shadow: 0.8, sk: 0.55, ft: 0.3, fog: [0.9, 0.95, 0.9], mist: 0.05, cloud: 0.14, ray: 0, sun: [1, 0.95, 0.8], bloom: 0.9, sat: 1.06, grade: [1, 1, 1], far: 0.42, water: [0.1, 0.13, 0.14], wx: '', dim: 0 };
  const ENV = {
    sougen: { amb: [1.02, 1, 0.92], lamp: 0.3, cloud: 0.26, ray: 0.05, mist: 0.05, wx: 'seed' },
    yamazato: { amb: [1, 0.82, 0.68], lamp: 0.9, sk: 0.95, ft: 0.24, ray: 0.17, sun: [1, 0.62, 0.3], fog: [1, 0.7, 0.48], mist: 0.14, wx: 'maple', grade: [0.96, 0.9, 1.02] },
    dennou: { amb: [0.45, 0.49, 0.7], lamp: 1.35, shadow: 0.35, fog: [0.16, 0.26, 0.46], mist: 0.24, wx: 'rain', bloom: 1.35, grade: [0.86, 0.94, 1.14] },
    kashi: { amb: [0.98, 0.91, 0.91], lamp: 0.5, cloud: 0.12, fog: [1, 0.86, 0.88], mist: 0.08, ray: 0.06, sun: [1, 0.88, 0.8], wx: 'sprinkle' },
    jouki: { amb: [0.78, 0.68, 0.6], lamp: 1.2, fog: [0.46, 0.36, 0.3], mist: 0.34, ray: 0.1, sun: [1, 0.66, 0.34], wx: 'ember', bloom: 1.15, grade: [1.02, 0.94, 0.94] },
    yuki: { amb: [0.76, 0.84, 1.02], lamp: 1.2, sk: 0.8, fog: [0.72, 0.82, 0.96], mist: 0.16, wx: 'snow', water: [0.06, 0.08, 0.1] },
    sabaku: { amb: [1.1, 0.99, 0.84], lamp: 0.4, shadow: 0.9, sk: 0.7, fog: [1, 0.86, 0.6], mist: 0.18, ray: 0.07, sun: [1, 0.85, 0.5], wx: 'sand' },
    bochi: { amb: [0.42, 0.48, 0.62], lamp: 1.35, shadow: 0.45, fog: [0.3, 0.4, 0.48], mist: 0.42, ray: 0.08, sun: [0.55, 0.75, 0.9], wx: 'wisp', bloom: 1.2, grade: [0.88, 0.97, 1.08] },
    kaitei: { amb: [0.5, 0.74, 0.88], lamp: 1.15, shadow: 0.6, ray: 0.26, sun: [0.55, 0.95, 1], fog: [0.08, 0.32, 0.42], mist: 0.3, wx: 'bubble', bloom: 1.1, grade: [0.86, 1, 1.08] },
    getsumen: { amb: [0.84, 0.86, 0.98], lamp: 1, shadow: 1, sk: 0.9, ft: 0.3, fog: [0.4, 0.42, 0.6], mist: 0.04, wx: 'dustS', far: 0.3 },
    kousoku: { amb: [0.88, 0.78, 0.84], lamp: 0.9, sk: 1, ft: 0.24, ray: 0.12, sun: [1, 0.62, 0.5], fog: [0.92, 0.66, 0.62], mist: 0.14, wx: 'fluff' },
    chikurin: { amb: [0.52, 0.64, 0.62], lamp: 1.3, shadow: 0.55, ray: 0.16, sun: [0.6, 0.85, 0.78], fog: [0.3, 0.48, 0.42], mist: 0.28, wx: 'firefly', bloom: 1.15 },
    ekimae: { amb: [1, 0.98, 0.96], lamp: 0.5, cloud: 0.16, fog: [0.86, 0.92, 0.96], mist: 0.05, wx: 'fluff' },
    okujou: { amb: [0.98, 0.82, 0.74], lamp: 0.8, sk: 0.9, ray: 0.14, sun: [1, 0.66, 0.42], fog: [0.96, 0.72, 0.6], mist: 0.1, wx: 'fluff' },
    yokocho: { amb: [0.5, 0.5, 0.66], lamp: 1.3, shadow: 0.4, fog: [0.24, 0.26, 0.42], mist: 0.2, wx: 'rain', bloom: 1.3, grade: [0.98, 0.94, 1.06] },
    drone: { amb: [0.86, 0.9, 0.96], lamp: 0.8, cloud: 0.2, fog: [0.68, 0.76, 0.84], mist: 0.16, wx: 'dustS' },
    kanban: { amb: [1.03, 0.99, 0.94], lamp: 0.5, cloud: 0.1, ray: 0.05, wx: 'sprinkle' },
    suisou: { amb: [0.72, 0.88, 0.94], lamp: 1, ray: 0.14, sun: [0.6, 0.95, 1], fog: [0.3, 0.56, 0.66], mist: 0.16, wx: 'bubble', bloom: 1.1 },
    jihanki: { amb: [0.5, 0.6, 0.64], lamp: 1.35, shadow: 0.5, fog: [0.24, 0.42, 0.44], mist: 0.26, wx: 'firefly', bloom: 1.25, grade: [0.94, 1, 1.04] },
    densan: { amb: [0.56, 0.64, 0.82], lamp: 1.25, shadow: 0.5, fog: [0.2, 0.36, 0.5], mist: 0.18, wx: 'dustS', bloom: 1.25, grade: [0.9, 1, 1.08] },
    kanjou: { amb: [1.02, 1, 0.98], lamp: 0.4, cloud: 0.18, fog: [0.86, 0.92, 0.98], mist: 0.04 },
    yuuen: { amb: [0.9, 0.76, 0.8], lamp: 1.05, sk: 0.8, fog: [0.88, 0.6, 0.6], mist: 0.1, ray: 0.1, sun: [1, 0.68, 0.5], wx: 'sprinkle', bloom: 1.1 },
    danchi: { amb: [1, 0.8, 0.66], lamp: 0.85, sk: 1, ft: 0.24, ray: 0.16, sun: [1, 0.6, 0.32], fog: [1, 0.72, 0.52], mist: 0.12, wx: 'fluff', grade: [0.98, 0.93, 1] },
    onshitsu: { amb: [0.98, 1.03, 0.94], lamp: 0.5, ray: 0.16, sun: [0.9, 1, 0.7], fog: [0.8, 0.94, 0.82], mist: 0.12, wx: 'seed' },
    kuukou: { amb: [1.04, 1.01, 0.95], lamp: 0.3, cloud: 0.28, fog: [0.86, 0.92, 0.96], mist: 0.06, wx: 'seed' },
    taiyou: { amb: [1.12, 1.03, 0.9], lamp: 0.3, shadow: 0.9, ray: 0.1, sun: [1, 0.92, 0.66], fog: [1, 0.92, 0.72], mist: 0.08, wx: 'sand' },
    kaitai: { amb: [0.92, 0.8, 0.7], lamp: 0.95, fog: [0.66, 0.5, 0.38], mist: 0.24, ray: 0.08, sun: [1, 0.7, 0.42], wx: 'ember' },
    denwa: { amb: [0.94, 0.84, 0.74], lamp: 0.85, sk: 0.8, ray: 0.12, sun: [1, 0.74, 0.46], fog: [0.9, 0.74, 0.58], mist: 0.12, wx: 'maple' },
    kanchou: { amb: [1.02, 1.02, 1.03], lamp: 0.4, cloud: 0.12, fog: [0.9, 0.95, 1], mist: 0.05, wx: 'dustS' },
    shiokumi: { amb: [0.78, 0.88, 0.94], lamp: 0.95, cloud: 0.16, fog: [0.56, 0.72, 0.78], mist: 0.22, wx: 'rain' },
    ichiba: { amb: [1.05, 0.98, 0.9], lamp: 0.5, cloud: 0.18, ray: 0.08, sun: [1, 0.86, 0.6], fog: [0.92, 0.9, 0.82], mist: 0.05, wx: 'fluff' },
    kidou: { amb: [0.96, 1, 1.06], lamp: 0.6, cloud: 0.3, fog: [0.8, 0.9, 1], mist: 0.12, ray: 0.06, wx: 'dustS' },
    kouku: { amb: [0.72, 0.74, 0.92], lamp: 1.1, shadow: 0.9, fog: [0.24, 0.24, 0.42], mist: 0.05, wx: 'dustS', bloom: 1.1 },
    mokei: { amb: [1.05, 1.02, 0.96], lamp: 0.4, shadow: 0.7, ray: 0.08, fog: [1, 0.95, 0.86], mist: 0.03 },
    kenpin: { amb: [0.56, 0.58, 0.72], lamp: 1.3, shadow: 0.5, fog: [0.26, 0.28, 0.4], mist: 0.16, wx: 'dustS', bloom: 1.2 },
    hakushi: { amb: [1.02, 1.02, 1.05], lamp: 0.4, shadow: 0.6, fog: [0.95, 0.96, 1], mist: 0.14, sat: 0.96, wx: 'dustS' },
    door: { amb: [0.34, 0.33, 0.44], lamp: 1.3, shadow: 0.7, sk: 0, ft: 0.4, mist: 0.12, fog: [0.2, 0.18, 0.3], wx: '', far: 0, cloud: 0, bloom: 1.3 }
  };
  for (const k in ENV) ENV[k] = Object.assign({}, base, ENV[k]);
  SL.ENV = ENV;
  /* 二つの空気を混ぜる。地域の境を越える時に、色が急に変わらないようにする */
  const blend = (o, e, k) => { for (const n in e) { const v = e[n]; if (typeof v === 'number') o[n] = lerp(o[n] === undefined ? v : o[n], v, k); else if (Array.isArray(v)) { if (!o[n]) o[n] = v.slice(); else { if (o[n] === base[n]) o[n] = v.slice(); for (let i = 0; i < v.length; i++) o[n][i] = lerp(o[n][i], v[i], k); } } else o[n] = v; } return o; };
  /* 冒険者の色と、技ごとの見せ方。[範囲の絵, 敵ごとの絵, 光の色] */
  const COL = SL.VC; /* 色は vfx.js と同じ物を使う */
  const HC = { rolf: 'B', orga: 'R', piko: 'B', suzu: 'B', kona: 'G', kenji: 'G', gen: 'R', mako: 'Y', hana: 'G', mike: 'G', mika: 'G', tetsu: 'Y', kippu: 'B', touma: 'G', nana: 'G', daiki: 'B', taka: 'Y', keiko: 'B', ito: 'G', doga: 'Y', gou: 'R', neon: 'V', yuzu: 'Y', riko: 'B', akira: 'R', jinta: 'G', saburo: 'Y', sen: 'W', shigi: 'B', fuyu: 'B', yurika: 'Y', ame: 'R', chika: 'B', shin: 'G', nagisa: 'B', yukino: 'R', gonzo: 'Y', natt: 'Y', shion: 'V', garo: 'Y', mori: 'G', kuroda: 'B', saya: 'Y', ren: 'B', komachi: 'R', miko: 'G', baz: 'V', sera: 'B', kagari: 'R', shio: 'B', raito: 'B', noa: 'G', raiden: 'R', takeo: 'G', amane: 'R', sora: 'B', reiji: 'B', tsuki: 'Y', miri: 'G', hayato: 'R', rin: 'B', zero: 'V', kaede: 'R' };
  const SKX = { orga: ['fire', 'fire', 'fire'], piko: ['ice', 'ice', 'bolt'], kenji: ['', '', 'bolt'], gen: ['fire', '', 'fire'], tetsu: ['', '', 'bolt'], touma: ['', '', 'bolt'], nana: ['', '', 'soot'], taka: ['', '', 'bolt'], keiko: ['', '', 'ice'], neon: ['fire', 'bolt', 'bolt'], riko: ['bolt', '', 'bolt'], akira: ['', '', 'bolt'], jinta: ['bolt', '', 'bolt'], saburo: ['', 'fire', 'fire'], fuyu: ['ice', '', 'ice'], chika: ['bolt', '', 'bolt'], shin: ['', 'soot', ''], nagisa: ['ice', '', 'ice'], yukino: ['fire', '', 'fire'], amane: ['fire', '', 'fire'], shigi: ['ice', '', 'bolt'], mika: ['', '', 'bolt'], natt: ['', '', 'bolt'], shion: ['bolt', 'soot', 'bolt'], kuroda: ['bolt', 'bolt', 'bolt'], saya: ['', '', 'bolt'], ren: ['', '', 'bolt'], komachi: ['', '', 'fire'], sera: ['', '', 'fire'], kagari: ['', 'bolt', ''], shio: ['bolt', '', 'ice'], raito: ['', 'bolt', ''], noa: ['', '', 'bolt'], raiden: ['fire', '', 'fire'], takeo: ['', 'soot', 'art'], baz: ['soot', 'soot', 'art'], sora: ['', '', 'bolt'], reiji: ['', '', 'bolt'], tsuki: ['', '', 'bolt'], hayato: ['', 'fire', 'bolt'], zero: ['art', '', 'art'], kaede: ['bolt', '', 'bolt'], miko: ['', '', ''] };
  const KIT = SL.foeKit, FC = {}; for (const k in KIT) FC[k] = KIT[k].c;
  const CR = SL.CR = { sen: [76, 65], rolf: [76, 65], ito: [76, 65], baz: [76, 63], mike: [76, 56], gonzo: [72, 57], doga: [76, 63], natt: [76, 66], orga: [76, 67], amane: [76, 65], miko: [76, 68], shigi: [75, 53], piko: [76, 65], suzu: [76, 64], kona: [76, 65], kenji: [76, 64], gen: [76, 64], mako: [76, 64], hana: [76, 64], mika: [76, 65], tetsu: [76, 64], kippu: [75, 65], touma: [76, 65], nana: [76, 64], daiki: [76, 64], taka: [76, 64], keiko: [76, 64], gou: [76, 64], neon: [76, 64], yuzu: [76, 57], riko: [76, 64], akira: [76, 64], jinta: [76, 54], saburo: [76, 64], fuyu: [76, 64], yurika: [76, 48], ame: [76, 64], chika: [76, 64], shin: [76, 64], nagisa: [76, 64], yukino: [76, 64], shion: [76, 65], garo: [75, 55], mori: [75, 65], kuroda: [76, 64], saya: [76, 64], ren: [76, 55], komachi: [76, 64], sera: [76, 65], kagari: [76, 64], shio: [76, 65], raito: [76, 64], noa: [76, 64], raiden: [76, 64], takeo: [76, 64], reiji: [76, 56], tsuki: [76, 65], miri: [76, 65], sora: [76, 52], hayato: [76, 51], rin: [76, 64], zero: [76, 64], kaede: [76, 64] };
  const SHADE = { mike: [48, 7, -1], gonzo: [48, 7, -1], shigi: [40, 7, 3], yuzu: [44, 7, -1], garo: [50, 7, -1], jinta: [50, 7, -1], reiji: [48, 7, -1], ren: [48, 7, -1], yurika: [44, 8, 2], sora: [46, 7, -1], hayato: [46, 7, -1] }; for (const k in KIT) SHADE[k] = KIT[k].s;
  const NCOL = { n: [0.98, 0.97, 0.92], w: [1, 0.84, 0.34], h: [0.66, 0.7, 0.76], c: [1, 0.56, 0.26], g: [0.56, 0.95, 0.52], d: [1, 0.46, 0.4], p: [0.82, 0.62, 0.96], s: [0.62, 0.84, 1] };

  /* ---- 絵の手配 ---- 裏方に一つずつ頼み、届いた順に紙へ載せる */
  SL.Assets = function (g, base_) {
    const A = { ready: {}, wait: 0 }, jobs = [], asked = {}, done = [], W = []; let nid = 1, local = null;
    const spawn = land => { try { const w = new Worker(base_ + 'bake.js'), o = { w, land, job: null }; w.onmessage = e => { const j = o.job; o.job = null; if (j) done.push([j, e.data]); pump(); }; w.onerror = () => { const i = W.indexOf(o); if (i >= 0) W.splice(i, 1); if (o.job) jobs.unshift(o.job); o.job = null; if (!W.length) goLocal(); else pump(); }; W.push(o); } catch (e) { goLocal(); } };
    const goLocal = () => { if (local) return; local = 'load'; const s = document.createElement('script'); s.src = base_ + 'bake.js'; s.onload = () => { local = 'ok'; }; s.onerror = () => { local = 'err'; }; document.head.append(s); };
    const pump = () => { for (const o of W) { if (o.job || !jobs.length) continue; let b = -1, bs = 1e9; for (let i = 0; i < jobs.length; i++) { const j = jobs[i], s = j.pr - (o.land === (j.k === 'land') ? 5 : 0); if (s < bs) { bs = s; b = i; } } const j = jobs.splice(b, 1)[0]; o.job = j; o.w.postMessage({ id: j.id, k: j.k, n: j.n, a: j.a, x: j.x, y: j.y }); } };
    A.ask = (key, k, n, pr, x) => { if (asked[key]) { if (!A.ready[key]) for (const j of jobs) if (j.key === key && j.pr > pr) j.pr = pr; return; } asked[key] = 1; const j = Object.assign({ id: nid++, key, k, n, pr, grp: 'land' }, x); jobs.push(j); pump(); };
    A.has = key => !!A.ready[key]; A.forget = f => { for (const k in asked) if (f(k)) { delete asked[k]; delete A.ready[k]; delete g.frames[k]; } for (let i = jobs.length - 1; i >= 0; i--) if (f(jobs[i].key)) jobs.splice(i, 1); };
    A.left = pr => { let n = 0; for (const j of jobs) if (j.pr <= pr) n++; for (const o of W) if (o.job && o.job.pr <= pr) n++; for (const q of done) if (q[0].pr <= pr) n++; return n; };
    /* 届いた絵を載せる。一度に載せる量を抑えて動きを止めない */
    A.step = max_ => { if (local === 'ok' && jobs.length) { let b = 0; for (let i = 1; i < jobs.length; i++) if (jobs[i].pr < jobs[b].pr) b = i; const j = jobs.splice(b, 1)[0]; let res; try { res = SL.bake(j); } catch (x) { res = { err: String(x && x.message || x) }; } done.push([j, res]); } let n = 0; while (done.length && n < max_) { const [j, r] = done.shift(); n++; if (!asked[j.key] || r.err) continue; if (r.f && !j.cb) { if (!g.put(j.grp, j.key, r.f)) { delete asked[j.key]; if (A.full) A.full(j.grp); continue; } } A.ready[j.key] = 1; if (j.cb) j.cb(r); } };
    const hc = navigator.hardwareConcurrency || 2;
    spawn(false); spawn(true); if (hc >= 4) spawn(true); return A;
  };

  SL.Show = function (g, S) {
    const A = SL.Assets(g, 'js/'), sh = { A, env: blend({}, ENV.sougen, 1), cam: { x: 0, y: 0, a: 0, h: 0 }, over: null, stop: 0, top: 0, S }, chunks = {}, homes = [], fx = [], nums = [], tags = [], picks = []; let W = null, cur = '', homeOf = '', dimT = 0, dimV = 0, plate = 0, seq = 0, gen = 0;
    const snd = (n, v, x) => { if (SL.snd) SL.snd.play(n, v, x === undefined ? 0 : clamp((x - sh.cam.x) / 160, -0.8, 0.8)); };
    const fr = (key, i) => { const f = g.frames[key]; return f ? f[min(i, f.length - 1)] : null; };

    /* ---- 必要な絵の一覧 ---- */
    const LC = [[1, 0.8, 0.48], [1, 0.42, 0.6], [0.35, 0.85, 1], [1, 0.82, 0.36]], FXN = Object.keys(SL.fxs).filter(k => !k.startsWith('door'));
    const heroAsk = (id, pr) => { const c = SL.chars[id], arm = (W.party.find(u => u.id === id) || {}).arm || 'bare'; for (const [a, p] of [['idle', -6], ['run', -6], ...(arm === 'bare' ? ['punch', 'kick'] : [arm]).map(k => ['attack_' + k, 4]), ['attack_magic', 6], ['hurt', 7]]) if (c.anims[a]) A.ask('c:' + id + ':' + a, 'char', id, pr + p, { a, grp: 'hero' }); };
    /* 敵は右向きと左向き(:L)を別々に焼く */
    const foeAsk = (id, pr) => { for (const [a, p] of [['idle', -7], ['walk', 1], ['attack', 3], ['hurt', 4]]) for (const l of [0, 1]) A.ask('c:' + id + ':' + a + (l ? ':L' : ''), 'char', id, pr + p + l * 0.5, { a, x: l }); };
    /* 画面とそのまわりに建つ棟の型紙の番号 */
    const homesNear = () => { const s = new Set(); if (!W.map) return s; const up = V.b / (V.q - V.b * V.p) + 60, x = W.cx, y = W.cy; for (const b of W.map.r.builds) if (b.y > y - up - 40 && b.y < y + 280 && b.x + b.w > x - 340 && b.x < x + 340) s.add(b.p); return s; };
    function ask() {
      if (!W) return; for (const u of W.party) heroAsk(u.id, 10); for (const k of FXN) A.ask('x:' + k, 'fx', k, k[0] === 'g' && k !== 'g' ? 14 : 18, { grp: 'fx' }); A.ask('p:glint', 'prop', 'glint', 30, { grp: 'fx' });
      const props = L => { for (const p of L) if (p !== 'glint') A.ask('p:' + p, 'prop', p, 19); }, foes = (l, d) => { for (const f of l.foes) foeAsk(f, 12 + d); foeAsk(l.boss, 22 + d); foeAsk('octo', 28 + d); };
      const id = W.land; if (W.map && !minis[id]) A.ask('n:' + id, 'mini', id, 16, { cb: r => { for (const k in minis) { delete minis[k]; A.forget(q => q === 'n:' + k); } minis[id] = r; } });
      if (homeOf !== id) { homeOf = id; homes.length = 0; g.houseClear(); A.forget(k => k[0] === 'h'); } const near = homesNear(); WD.protos(id).forEach((p, i) => A.ask('h:' + id + ':' + i, 'house', id, near.has(i) ? 5 : 20, { x: i, cb: r => { if (homeOf !== id) return; const t = g.house(r.t); homes[i] = t ? { q: r.q, t } : null; } }));
      props(SL.land.used(id)); foes(D.land[id], 0);
    }
    A.full = grp => { if (grp === 'fx') return; g.free(grp); A.forget(k => grp === 'door' ? k[0] === 'd' : grp === 'hero' ? k[0] === 'c' && D.heroes[k.split(':')[1]] : (k[0] === 'c' && D.foes[k.split(':')[1]]) || (k[0] === 'p' && k !== 'p:glint')); if (grp !== 'door') ask(); };
    g.onlost = () => { A.forget(() => true); if (SL.I && SL.I.lost) SL.I.lost(); for (const k in chunks) delete chunks[k]; homeOf = ''; sh.fit(); ask(); };

    /* ---- 地面の区画 ---- */
    const key = (i, j) => i + ',' + j, minis = {};
    /* 見えている土地は、奥ほど広い台形になる。行ごとに、いちばん奥の幅で左右の端を決める */
    const rows = (pad, f) => { const up = V.b / (V.q - V.b * V.p) + pad, dn = (g.VH - V.b) / (V.q + (g.VH - V.b) * V.p) + pad; for (let j = floor((V.y + dn) / 256); j >= floor((V.y - up) / 256); j--) { const hw = g.VW / 2 * (1 + (V.y - max(j * 256, V.y - up)) * V.p) + 6 + pad; for (let i = floor((V.x - hw) / 256); i <= floor((V.x + hw) / 256); i++) f(i, j); } };
    function tiles() {
      seq++; let miss = 0; for (const k in chunks) chunks[k].see = 0; const boot_ = sh.black > 0.4 || W.fade && W.fade.a > 0.4;
      rows(boot_ ? 4 : 28, (i, j) => { const c = want(i, j, 2); c.see = 1; if (!c.ok) miss++; }); sh.miss = miss; /* 画面の少し外も、必須絵がそろった後に先に焼いておく（pr=12で起動必須4〜5を邪魔しない） */
      if (!boot_) { rows(120, (i, j) => want(i, j, 12)); const gd = W.gd, dx = gd.x - W.cx, dy = gd.y - W.cy, l = Math.hypot(dx, dy) || 1; if (l > 6) want(floor((V.x + dx / l * 340) / 256), floor((V.y + dy / l * 380 - 120) / 256), 11); }
      let cnt = 0, o = null; for (const k in chunks) { cnt++; const q = chunks[k]; if (q.ok && (!o || q.s < chunks[o].s)) o = k; }
      if (cnt > 36 && o && chunks[o].s < seq - 60) { g.drop(chunks[o].t); A.forget(k => k === chunks[o].t); delete chunks[o]; }
    }
    function want(i, j, pr) { const k = key(i, j); let c = chunks[k]; if (c) { c.s = seq; return c; } const id = W.land, t = 'l:' + id + gen + ':' + k; c = chunks[k] = { i, j, s: seq, ok: false, t }; A.ask(t, 'land', id, pr, { x: i, y: j, cb: r => { if (chunks[k] !== c || !r.rgba) return; g.chunk(t, r.rgba); c.ok = true; c.lights = r.lights; c.props = r.props.filter(p => SL.props[p[0]]).map(p => { const P = SL.props[p[0]]; if (!A.ready['p:' + p[0]]) A.ask('p:' + p[0], 'prop', p[0], pr < 5 ? 4 : 8); return { k: p[0], x: p[1], y: p[2], f: p[3], P }; }); } }); return c; }
    const wipeChunks = () => { gen++; for (const k in chunks) { if (chunks[k].ok) g.drop(chunks[k].t); delete chunks[k]; } A.forget(k => k[0] === 'l'); };
    const host = {
      on: (k, a) => { const f = EV[k]; if (f) f(a); if (sh.on) sh.on(k, a); },
      seen: id => A.has('c:' + id + ':idle'),   /* 絵が届く前の主は出さない */
      busy: () => sh.miss > 0 || sh.loaded() < 0.999   /* 暗くしている間に、次の場所の絵をそろえる */
    };
    sh.host = host;

    /* 遠近。注目点(x,y)を画面の高さ b に置き、q で縦を詰め、p で奥を縮める。値を大きくすると、q は見下ろす向き、p は奥行きの強さが増す */
    const V = sh.V = { x: 0, y: 0, p: 0.0019, q: 0.68, b: 0 };
    /* 世界の点を画面の点へ。戻り値 [x, y, 前後の順, 縮尺, 奥行き w] */
    const place = (x, y, z) => { const w = max(0.25, 1 + (V.y - y) * V.p), s = 1 / w; return [g.VW / 2 + (x - V.x) * s, V.b + ((y - V.y) * V.q - (z || 0)) * s, y, s, w]; };
    /* 戦いの効果の仕組み(vfx.js)。粒・輪・稲妻・柱・揺れ・閃きはここへ頼む */
    const vx = sh.vx = SL.Vfx(g, sh);

    /* ---- 効果を置く ---- */
    const spark = (x, y, z, n, c, o) => vx.spark(x, y, z, n, c, o);
    const addFx = (k, x, y, z, o) => { if (fx.length > 60) fx.shift(); const f = Object.assign({ k, x, y, z, t: 0, fl: 0, add: 0, d: 0, sp: 1, li: null, r: 44, top: 1 }, o); fx.push(f); return f; };
    /* 数字は相手ごとに段を分けて積む。空いた段がなければ出さずに false を返す */
    const num = (u, str, c, big, life) => { const T0 = g.time, L = u.nl || (u.nl = [0, 0, 0, 0, 0]), n = u.foe ? (u.kind ? 5 : W.foes.length > 3 ? 2 : W.foes.length > 1 ? 3 : 4) : 2; let k = -1; for (let i = 0; i < n; i++) if (L[i] <= T0) { k = i; break; } if (k < 0) { if (!big) return false; k = 0; for (let i = 1; i < n; i++) if (L[i] < L[k]) k = i; } if (big) for (let i = nums.length - 1; i >= 0; i--) if (nums[i].u === u && nums[i].k === k) nums.splice(i, 1); const l = life || (big ? 0.95 : 0.66); L[k] = T0 + l * 0.62; const h = u.foe ? SL.BODY[u.id][1] : 22; nums.push({ u, k, x: u.x + (k % 2 ? 9 : -5) + (rnd() - 0.5) * 6, y: u.y, z: h + 4 + k * 11 + (u.lz || 0), t: 0, l, s: str, c, big }); return true; };
    const tag = (u, text, sty, l) => { for (const q of tags) if (q.u === u) q.t = q.l; if (tags.length > 4) tags.shift(); tags.push({ u, text, sty, t: 0, l: l || 1 }); };
    sh.tag = tag; sh.spark = spark; sh.addFx = addFx;
    const mid = u => (u.foe ? SL.BODY[u.id][1] * 0.55 : 15) + (u.lz || 0);
    const colOf = u => u.foe ? FC[u.id] || 'R' : HC[u.id] || 'W';
    const headZ = u => (u.foe ? SL.BODY[u.id][1] : 30) + (u.lz || 0);

    /* ---- 戦いからの知らせ ---- */
    const liveTags = () => { let n = 0; for (let i = 0; i < tags.length; i++) if (tags[i].t < tags[i].l) n++; return n; };
    const ailN = a => { let n = 0; for (const k in a) n++; return n; };
    const F_ = [], tl_ = [], L_ = [], U_ = [], used_ = [], oOv = { ov: 1 }, amb_ = [1, 1, 1];
    /* 味方が多い時、回復や強化の絵は同時に三人分まで */
    const crowd = u => { if (u.foe || W.party.length < 6) return true; if (!(sh.crT > W.t)) { sh.crT = W.t + 0.5; sh.crN = 0; } return ++sh.crN <= 3; };
    const EV = {
      party: () => { ask(); },
      map: () => { moved(); },
      go: () => { reset(); },
      swing: ({ u }) => { if (!u.far) { snd(u.arm === 'bare' ? 'wind' : 'swing', 0.33, u.x); vx.play('swing', u.x + u.f * 6, u.y + 1, 0, { k: u.kind ? 1.6 : 0.7 }); } },
      cast: ({ u, q }) => { const c = colOf(u), n = liveTags(); if (u.foe ? u.kind || n < 2 : q.i === 2 ? n < 4 : n < (q.i ? 2 : 1)) tag(u, q.n, u.foe ? 'dark' : q.i === 2 ? 'red' : 'sign', q.i === 2 ? 1.5 : 1.05); /* 足もとの陣は一度に一つ。人数が多いほど合図の光も間を空ける */ const big = q.i === 2 && !(sh.sealT > W.t), many = W.party.length > 5; if (big) { sh.sealT = W.t + (many ? 1.1 : 0.5); addFx('seal' + ({ R: 'R', B: 'B', G: 'G', V: 'V' }[c] || ''), u.x, u.y - 1, 0, { add: 1, li: COL[c], r: 60, top: 0, u }); } else if (!(many && !u.foe && sh.popT > W.t)) { if (!u.foe) sh.popT = W.t + 0.4; addFx('pop' + (c === 'W' ? 'Y' : c), u.x, u.y, mid(u) + 8, { add: 0, li: COL[c], r: 44, top: 1, u }); } if (q.i >= 1 || u.kind) vx.play('cast', u.x, u.y, mid(u), { u, c: COL[c], k: q.i === 2 || u.kind ? 1.4 : 0.8 }); snd(q.i === 2 ? 'cast3' : 'cast', q.i === 2 ? 0.8 : 0.45, u.x); },
      grand: ({ u }) => { dimT = 0.85; sh.focus = { u, t: 0.7 }; vx.play('cast.grand', u.x, u.y, 0, { u, c: COL[colOf(u)], fk: W.party.length > 5 ? 0.5 : 1 }); },
      shot: ({ u, t, d, cls, arm }) => { const c = colOf(u); addFx(cls === 'art' ? 'orb' + c : arm === 'gun' ? 'bullet' : 'arrow', u.x + u.f * 12, u.y, 16 + (u.lz || 0), { to: t, tz: mid(t), from: [u.x + u.f * 12, u.y, 16 + (u.lz || 0)], dur: d, li: cls === 'art' ? COL[c] : null, r: 30, fl: t.x > u.x ? 1 : 0, loop: 1 }); vx.play(cls === 'art' ? 'muzzle.art' : arm === 'gun' ? 'muzzle.gun' : 'muzzle.bow', u.x + u.f * 14, u.y, 16 + (u.lz || 0), { c: COL[c], dir: t.x >= u.x ? 1 : -1 }); snd(arm === 'gun' ? 'gun' : arm === 'bow' ? 'bow' : 'orb', 0.4, u.x); },
      fx: ({ u, t, e, cls, sk, nrm, pas }) => {
        const c = u.foe ? FC[u.id] || 'R' : nrm && cls !== 'art' ? 'W' : HC[u.id], x = t.x + (rnd() - 0.5) * 6, z = mid(t), fl = t.x > u.x ? 1 : 0, i = sk ? sk.i : -1; const kind = u.foe ? 'hit' : cls; const big = i === 2;
        if (t.fxT > W.t) return; t.fxT = W.t + (big ? 0.07 : nrm ? 0.16 : 0.11); const go = (k, o) => addFx(k, x, t.y + 1, z, Object.assign({ fl, li: COL[c], r: big ? 64 : 42 }, o));
        if (kind === 'cut') go((big ? 'cutv' : rnd() < 0.5 ? 'cut' : 'cutb') + c); else if (kind === 'pierce') go('stab' + c, { fl: fl ? 0 : 1 }); else if (kind === 'shot') go('pop' + c); else if (kind === 'art') go('art' + c, { add: 0 }); else go('hit' + c);
        const sx = !u.foe && i >= 0 && SKX[u.id] ? SKX[u.id][i] : u.foe && i >= 0 && (u.id === 'kama' || u.id === 'gantetsu') ? 'fire' : ''; if (sx) addFx(sx === 'art' ? 'artV' : sx, t.x, t.y + 2, (t.lz || 0) + (sx === 'soot' || sx === 'art' ? 12 : 0), { li: sx === 'fire' ? COL.R : sx === 'bolt' ? COL.Y : COL.B, r: 60, d: rnd() * 0.1 });
        if (i >= 0 && e.a && !(u.arT > W.t)) { u.arT = W.t + 0.25; const cc = COL[c], q = e.at === 'tgt' ? t : u; if (e.a === 'line') { const tx = u.tgt ? u.tgt : t; addFx('', (u.x + tx.x) / 2, (u.y + tx.y) / 2 + 1, 10, { line: [u.x, u.y, tx.x + (tx.x - u.x) * 0.9, tx.y + (tx.y - u.y) * 0.9], c: cc, life: 0.42, li: cc, r: 90 }); vx.play('line', u.x, u.y + 1, 10, { c: cc, tx: tx.x + (tx.x - u.x) * 0.9, ty: tx.y + (tx.y - u.y) * 0.9 }); } else { addFx('', q.x, q.y + 1, 1, { ring: (e.r + (e.at === 'tgt' ? 10 : 34)), c: cc, life: e.a === 'all' ? 0.7 : 0.5, li: cc, r: 110 }); vx.play('quake', q.x, q.y + 1, 0, { ak: 1, vk: min(2.4, (e.r + 30) / 60), k: min(1.6, (e.r + 30) / 70) }); } }
        /* 打ち込みの飛び散り。種類ごとの型紙を、大技・属性の型紙と重ねる */ const dir = t.x >= u.x ? 1 : -1; vx.play('hit.' + (u.foe ? 'foe' : { cut: 1, pierce: 1, shot: 1, art: 1 }[cls] ? cls : 'blunt'), x, t.y + 1, z, { c: COL[c], dir, k: nrm ? 0.6 : 1 });
        if (big || u.kind && !nrm) vx.play('hit.heavy', t.x, t.y + 1, 0, { c: COL[c], k: u.kind ? 1.2 : 1, shk: u.foe ? 0.7 : 1, fk: W.party.length > 5 ? 0.5 : 1 }); else if (!nrm && !pas) vx.play('swing', t.x, t.y + 1, 0, { k: 1 });
        if (sx) vx.play('el.' + sx, t.x, t.y + 1, z, { c: COL[c], dir, k: big ? 1.3 : 0.9, fx: t.x, fy: t.y });
        // 素手は実際の振りに合わせる。技は装備の区分よりも画面に出た炎・氷・電撃を優先。
        const hand = nrm && !u.foe && u.arm === 'bare';
        const sound = hand ? (u.an === 'attack_kick' ? 'boot' : 'fist')
          : nrm ? { cut: 'cut', pierce: 'stab', shot: 'pop', art: 'art' }[cls] || 'blunt'
          : big ? { fire: 'furnace', ice: 'glacier', bolt: 'surge' }[sx] || 'boom'
          : { fire: 'flare', ice: 'frost', bolt: 'arc' }[sx] || { cut: 'cut2', pierce: 'stab2', shot: 'pop2', art: 'art2' }[cls] || 'blunt2';
        snd(sound, hand ? 0.48 : nrm ? 0.4 : big ? 0.64 : 0.52, t.x);
      },
      dmg: ({ u, v, cr, wk, hd, by, dot, nrm, big }) => { const col = dot ? NCOL.p : u.foe ? cr ? NCOL.c : wk ? NCOL.w : hd ? NCOL.h : NCOL.n : NCOL.d; { const all = v + (u.na || 0), bigN = u.foe && (big || cr && !nrm); if (num(u, T.hit(all), u.na && !cr ? NCOL.n : col, bigN, dot ? 0.6 : 0)) u.na = 0; else u.na = all; } if (!dot && !(u.flT > W.t)) { u.fl = 0.1; u.flT = W.t + (cr || big ? 0.26 : 0.36); u.fk = cr || big ? 0.6 : 0.36; } if (!dot && by && !u.act) u.kx = (u.x > by.x ? 1 : -1) * (u.kind ? 1 : 3) * (cr ? 1.5 : 1); if (cr && !dot) snd('crit', 0.35, u.x); if ((big || cr && u.kind) && u.foe && sh.stopT <= 0) { sh.stop = 0.045; sh.stopT = 0.5; }
        /* 手応えの印。会心・弱点・硬い所は一人につき少し間を空けて出す。じわじわの傷は状態に合わせた小さな絵 */
        if (dot) { if (!(u.dT > W.t)) { u.dT = W.t + 0.25; vx.play(u.ail.burn ? 'dot.burn' : u.ail.poison ? 'dot.poison' : u.ail.bleed ? 'dot.bleed' : 'dot', u.x, u.y + 1, mid(u), { k: 0.8 }); } }
        else if ((cr || wk || hd) && !(u.mkT > W.t)) { u.mkT = W.t + (cr ? 0.18 : 0.3); const dir = by ? (u.x >= by.x ? 1 : -1) : 1; vx.play(cr ? 'crit' : wk ? 'weak' : 'guard', u.x, u.y + 1, mid(u) + 2, { dir, k: nrm ? 0.7 : 1, shk: u.foe ? (u.kind ? 1 : 0.6) : 0.5, fk: u.foe ? 1 : 0.5 }); }
        if (!u.foe && by && by.kind && big && !dot) vx.shake(1.4, 0.2); },
      miss: ({ u, by }) => { num(u, 'MISS', NCOL.h, 0, 0.5); vx.play('miss', u.x, u.y + 1, mid(u), { dir: by && u.x < by.x ? -1 : 1 }); snd('miss', 0.25, u.x); },
      heal: ({ u, v }) => { num(u, '+' + T.hit(v), NCOL.g, 0, 0.8); if (!(u.hT > W.t) && crowd(u)) { u.hT = W.t + 0.5; addFx('heal', u.x, u.y + 1, u.lz || 0, { li: COL.G, r: 34, u }); vx.play('heal', u.x, u.y, (u.lz || 0) + 6, { u }); snd('heal', 0.32, u.x); } },
      bar: ({ u }) => { if (!(u.bT > W.t) && crowd(u)) { u.bT = W.t + 0.6; addFx(u.foe ? 'wallY' : 'wallB', u.x, u.y + 2, u.lz || 0, { li: COL.B, r: 40, u }); vx.play('barrier', u.x, u.y, 2, { u }); snd('wall', 0.35, u.x); } },
      buff: ({ u, s, neg }) => { if (!(u.uT > W.t) && crowd(u)) { u.uT = W.t + 0.45; addFx(neg ? 'down' : 'up', u.x, u.y + 1, (u.lz || 0) + 6, { u }); vx.play(neg ? 'debuff' : 'buff', u.x, u.y, (u.lz || 0) + 2, { u }); } },
      cool: ({ u, to }) => { for (const q of to === 'team' ? W.party : [u]) if (q.hp > 0) { addFx('popY', q.x, q.y, 34 + (q.lz || 0), { u: q }); vx.play('cool', q.x, q.y, 34 + (q.lz || 0), { u: q }); } },
      cure: ({ u }) => { addFx('popG', u.x, u.y, 18 + (u.lz || 0), { li: COL.G, r: 30, u }); vx.play('cure', u.x, u.y, 18 + (u.lz || 0), { u }); },
      taunt: ({ u }) => { addFx('', u.x, u.y + 1, 1, { ring: 90, c: [1, 0.5, 0.3], life: 0.55, li: [1, 0.5, 0.3], r: 80 }); vx.play('taunt', u.x, u.y + 1, mid(u)); },
      ail: ({ u, a }) => { vx.play('ail.' + a, u.x, u.y + 1, a === 'stun' || a === 'sleep' || a === 'seal' || a === 'blind' ? headZ(u) : mid(u), { u }); if (a === 'freeze') addFx('ice', u.x, u.y + 2, u.lz || 0, { li: COL.B, r: 46 }); if (a === 'stun') snd('stun', 0.4, u.x); },
      brk: ({ u }) => { const calm = !u.kind && sh.brkT > W.t; if (!calm) { sh.brkT = W.t + 0.5; addFx('shatter', u.x, u.y + 1, mid(u), { li: COL.B, r: 90 }); num(u, 'BREAK', [0.56, 0.86, 1], 1, u.kind ? 1.25 : 0.8); snd(u.kind ? 'shatter' : 'shards', u.kind ? 0.84 : 0.54, u.x); vx.play('break', u.x, u.y + 1, mid(u), { k: u.kind ? 1.3 : 0.8, shk: u.kind ? 1.2 : 0.5, fk: u.kind ? 1 : 0.4 }); } if (u.kind && sh.stopT <= 0) { sh.stop = 0.06; sh.stopT = 0.5; } },
      die: ({ u }) => { if (u.foe) { vx.play(u.kind ? 'death.boss' : 'death', u.x, u.y + 1, mid(u), { u, c: COL[colOf(u)] || COL.R }); addFx(u.kind ? 'smoke' : 'dust', u.x - 8, u.y, 6 + (u.lz || 0), {}); addFx('dust', u.x + 9, u.y + 2, 8 + (u.lz || 0), { d: 0.06 }); snd(u.kind ? 'fall' : 'die', u.kind ? 0.9 : 0.4, u.x); if (u.kind) for (let i = 0; i < 6; i++) addFx('smoke', u.x + (rnd() - 0.5) * 70, u.y + (rnd() - 0.5) * 14, rnd() * 40, { d: i * 0.09 }); } else { snd('down', 0.6, u.x); addFx('dust', u.x, u.y, 4, {}); vx.play('down', u.x, u.y + 1, 0); } },
      rise: ({ u }) => { addFx('sealG', u.x, u.y, 0, { add: 1, li: COL.G, r: 60, top: 0 }); vx.play('revive', u.x, u.y + 1, 0, { c: COL.G }); snd('rise', 0.7, u.x); },
      pas: ({ u, n }) => { if (liveTags() < 3) tag(u, n, 'cream', 0.95); },
      loot: a => { const u = a.u, n = min(8, a.money); spark(u.x, u.y, 12, n, [1, 0.84, 0.36], { v: 44, up: 90, l: 0.7, s: 2, w: 0.5 }); if (a.pearl) { spark(u.x, u.y, 16, 14, [0.76, 0.72, 1], { v: 64, up: 130, l: 1.1, s: 2, w: 1 }); pick('黒真珠 +' + a.pearl, 'cream'); snd('rare', 0.8, u.x); } if (a.stone) { spark(u.x, u.y, 12, min(6, a.stone), [0.5, 0.92, 1], { v: 40, up: 110, l: 0.9, s: 2, w: 0.9 }); pick('召喚石 +' + a.stone, 'sign'); } if (a.kake && a.kake[1] > 1) pick(D.heroes[a.kake[0]].n + 'の欠片' + (a.kake[1] > 1 ? ' +' + a.kake[1] : ''), 'cream'); for (const [it, k] of a.items) if (k === 'keep' && it.r >= 3) { pick(D.RAR[it.r] + ' ' + SL.R.itemName(it), it.r >= 4 ? 'red' : 'dark'); snd(it.r >= 4 ? 'rare' : 'item', 0.5, u.x); spark(u.x, u.y, 14, it.r >= 4 ? 16 : 5, it.r >= 4 ? [1, 0.8, 0.4] : [1, 1, 0.9], { v: 40, up: 120, l: 1, s: 2 }); } },
      level: ({ ids }) => { for (const id of ids) { const u = W.party.find(p => p.id === id); if (u) { addFx('up', u.x, u.y + 1, (u.lz || 0) + 4, { u, li: COL.Y, r: 36 }); vx.play('level', u.x, u.y + 1, 0, { u, c: COL.Y }); if (!(sh.lvT > W.t)) { sh.lvT = W.t + 1.2; tag(u, 'Lv' + S.heroes[id].l, 'cream', 1); } } } snd('level', 0.4); },
      boss: ({ u }) => { sh.bossT = 0; vx.play('boss', u.x, u.y + 1, 0); if (u.id === 'octo') { plate = 2.6; sh.plate = 'ゲリラボス出現・' + D.foes.octo.n; } snd(['gantetsu', 'sekkan', 'meguri', 'hokorobi'].includes(u.id) ? 'servo' : 'boss', 0.82); if (SL.snd) SL.snd.boss(true); },
      won: ({ boss }) => { if (boss) vx.flash(0.2, 0.6, [1, 0.95, 0.85]); if (boss && SL.snd) { SL.snd.boss(false); snd('win', 0.8); } },
      wipe: () => { if (SL.snd) SL.snd.boss(false); snd('wipe', 0.7); },
      return: () => { if (SL.snd) SL.snd.boss(false); for (const u of W.party) { addFx('sealB', u.x, u.y, 0, { add: 1, li: COL.B, r: 50, top: 0 }); vx.play('warp', u.x, u.y + 1, 0, { c: COL.B }); u.born = W.t; } snd('rise', 0.6); },
      seat: ({ n }) => { snd('floor', 0.6); pick('編成枠 +1（最大' + n + '人）', 'red'); },
      glint: () => snd('glint', 0.5), ex: ({ id, r }) => { pick(D.heroes[id].x[0], 'red'); snd('rare', 0.9); addFx('sealY', W.cx, W.cy, 0, { k: 'seal', add: 1, li: COL.Y, r: 80, top: 0 }); }
    };
    const pick = (s, sty) => { picks.push({ s, sty, t: 0 }); if (picks.length > 4) picks.shift(); }; sh.pick = pick;

    /* 場所が変わった時。地面を捨てて描き直しを頼み、音と空気を合わせる */
    function moved() { wipeChunks(); fx.length = nums.length = tags.length = 0; vx.clear(); sh.miss = W.map ? 1 : 0; if (W.map) { snapCam(); air(1); ask(); tiles(); } }
    function reset() { if (g.used() > 8) { g.free('land'); A.forget(k => (k[0] === 'c' && D.foes[k.split(':')[1]]) || (k[0] === 'p' && k !== 'p:glint')); } snapCam(); plate = 2.4; sh.plate = D.land[W.land].n; ask(); if (!W.fade) sh.black = 1; if (SL.snd) SL.snd.scene(D.land[W.land].song); }
    /* いま立っている所の空気へ、ゆっくり寄せる */
    const air = k => { blend(sh.env, ENV[W.land], k); };
    const snapCam = () => { const c = sh.cam; c.x = W.cx; c.y = W.cy; c.vx = c.vy = 0; V.x = g.snap(c.x); V.y = c.y; V.b = Math.round(g.VH * 0.6); };
    sh.attach = w => { W = sh.W = w; };
    sh.fit = () => { const r = sh.rect; if (r) g.resize(r[0], r[1], r[2]); sh.horizon(); };
    sh.horizon = () => {};
    /* 初めの絵がそろったか。0〜1 */
    /* いま見える物がどこまでそろったか。画面の外の棟や置き物は待たず、歩き出してから裏で焼く */
    sh.loaded = () => {
      const need = new Set(); for (const u of W.party) need.add('c:' + u.id + ':idle').add('c:' + u.id + ':run'); for (const f of D.land[W.land].foes) need.add('c:' + f + ':idle').add('c:' + f + ':idle:L');
      let n = 0, t = 0; if (W.map) { for (const k in chunks) { const c = chunks[k]; if (c.s < seq || !c.see) continue; t++; if (c.ok) { n++; for (const p of c.props) need.add('p:' + p.k); } } for (const p of homesNear()) need.add('h:' + W.land + ':' + p); }
      for (const k of need) if (A.ready[k]) n++; return n / (t + need.size || 1); };

    /* ---- 一枚を組み立てる ---- */
    const cumOf = {}; const at = (id, an, t, loop) => { const K = id + an; let c = cumOf[K]; if (!c) { const L = SL.chars[id].anims[an]; if (!L) return 0; let s = 0; c = cumOf[K] = L.map(q => s += q.d); } const e = c[c.length - 1]; if (loop) t %= e; let i = 0; while (i < c.length - 1 && t >= c[i]) i++; return i; };
    const pool = []; let pn = 0; const draw = () => { const o = pool[pn] || (pool[pn] = {}); pn++; return o; };
    const o1 = {}, wob = {};
    function unit(u, a, dt) {
      u.lz = 0; const x = lerp(u.px, u.x, a) + (u.kx || 0), y = lerp(u.py, u.y, a); if (u.kx) u.kx *= Math.pow(0.0008, dt); if (u.fl > 0) u.fl -= dt; const p = place(x, y, u.lz); u.sx = p[0]; u.sy = p[1]; u.ss = p[3]; u.sw = p[4];
      const K = 'c:' + u.id + ':'; let an = u.an, i, tm = u.at + (a - 1) * SL.DTMS * u.sp; if (tm < 0) tm = 0; const ch = SL.chars[u.id]; let left = false, wn = -1;
      /* 敵の向きと歩き。向きは一瞬の迷いでは変えない。歩きは進んだ距離でコマを送るので、足が地面を滑らない */
      if (u.foe) { if (u.vf === undefined || u.act) u.vf = u.f; if (u.vf !== u.f) { u.vt = (u.vt || 0) + dt; if (u.vt > 0.12) u.vf = u.f; } else u.vt = 0; left = u.vf < 0; u.wk = u.mv > 3 ? 0.16 : max(0, (u.wk || 0) - dt); if (u.wk > 0 && an === 'idle' && u.hp > 0 && g.frames[K + 'walk']) { an = 'walk'; const n = ch.anims.walk.length; u.wp = ((u.wp === undefined ? u.u * 0.37 : u.wp) + dt * min(2.3, u.mv / ch.step) * ((u.x - u.px) * u.vf < -0.05 ? -1 : 1) + 4) % 1; wn = floor(u.wp * n) % n; } } if (!g.frames[K + an]) { an = 'idle'; tm = W.t * 1000; } if (u.hp <= 0 && g.frames[K + 'hurt']) { an = 'hurt'; const L = SL.chars[u.id].anims.hurt.length; i = min(floor(L * 0.42), at(u.id, 'hurt', tm)); } else i = wn >= 0 ? wn : at(u.id, an, tm + (an === 'idle' ? (u.u % 7) * 130 : 0), an === 'idle' || an === 'run'); const own = left && g.frames[K + an + ':L'], f = fr(K + an + (own ? ':L' : ''), i); if (!f) return; const q = draw(); q.f = f; q.ox = own ? ch.w - ch.ox : ch.ox; q.oy = ch.oy; q.x = p[0]; q.y = p[1]; q.fy = p[1];  q.d = p[2] + (u.foe ? 0 : 0.2); q.fl = u.foe ? left && !own : u.f > 0; q.lf = left; q.s = p[3]; q.w = p[4]; q.al = 1; q.tint = null; q.mix = 0; q.glow = 0; q.cast = 1; q.sh = SHADE[u.id]; q.hero = !u.foe; q.un = u.dead ? 0 : 1; q.big = null; q.pr = null;
      const age = W.t - u.born; if (age < 0.4) q.al = age / 0.4; if (u.dead) { if (u.foe) { q.al = max(0, 1 - u.dieT / 0.65); q.y += 0; } else { q.al = 0.62; q.tint = [0.3, 0.3, 0.36]; q.mix = 0.55; } q.cast = 0; }
      if (u.fl > 0) { q.tint = [1, 0.96, 0.9]; q.mix = (u.fk || 0.5) * min(1, u.fl / 0.07); } else if (u.ail.freeze) { q.tint = [0.62, 0.86, 1]; q.mix = 0.5; } else if (u.ail.poison) { q.tint = [0.56, 0.36, 0.7]; q.mix = 0.2; } else if (u.brk > 0) { q.tint = [0.3, 0.36, 0.52]; q.mix = 0.34; }
      /* 続く状態(燃える・毒・気絶・眠り…)、守りの膜、技の溜めの絵 */ vx.aura(u, x, y, dt, COL[colOf(u)]);
      if (!u.foe || u.kind) g.light(p[0], p[1] - 16 * p[3], 60 * p[3], [1, 0.9, 0.74], (sh.env.amb[1] < 0.75 ? 0.5 : 0.12));
    }
    /* 木や建物の陰に隠れた時は、その物を点の抜けで透かす */
    const cover = (o, P, u) => u.sx > -900 && u.hp > 0 && u.y < o.d && abs(u.sx - o.x) < P.w * 0.42 * o.s + 6 && u.sy - 4 > o.y - P.h * o.s && u.sy - 30 * u.ss < o.y;
    const put = q => { o1.al = q.al; o1.tint = q.tint; o1.mix = q.mix; o1.glow = q.glow; o1.s = q.s; o1.w = q.w; g.spr(q.f, q.ox, q.oy, q.x, q.y, q.fl, o1); if (q.un) { oS.tint = q.hero ? SIL[0] : SIL[1]; oS.s = q.s; oS.w = q.w; g.spr(q.f, q.ox, q.oy, q.x, q.y, q.fl, oS); } }, oS = { si: 1, al: 1, mix: 0.88, glow: 0.42 }, SIL = [[0.2, 0.31, 0.52], [0.6, 0.2, 0.18]];
    /* 建物。見えている棟だけを面に分けて渡す。手前へ来すぎた棟と、戦いを隠している棟は、点の抜けで薄くする。歩いているだけの時は消さず、裏の人は影絵で見せる */
    function houses(dt) {
      U_.length = 0; if (W.fight) { for (let i = 0; i < W.party.length; i++) U_.push(W.party[i]); for (let i = 0; i < W.foes.length; i++) U_.push(W.foes[i]); }
      const L = W.map.r.builds, up = V.b / (V.q - V.b * V.p); let a = 0, b = L.length; const y0 = V.y - up - 4, y1 = V.y + 176; while (a < b) { const m = (a + b) >> 1; if (L[m].y < y0) a = m + 1; else b = m; }
      for (; a < L.length && L[a].y < y1; a++) { const h = L[a], H = homes[h.p]; if (!H) continue; const wf = 1 + (V.y - h.y) * V.p, wb = wf + h.d * V.p, x0 = h.x - V.x, x1 = x0 + h.w, hw = g.VW / 2 + 12; if (x0 / (x0 < 0 ? wf : wb) > hw || x1 / (x1 > 0 ? wf : wb) < -hw) continue; const D = h.y - V.y; let al = D < 96 ? 1 : 1 - (D - 96) / 74, k = 0; if (al <= 0.02) continue;
        if (U_.length && D > -260) { const l = g.VW / 2 + min(x0 / wf, x0 / wb) - 7, r = g.VW / 2 + max(x1 / wf, x1 / wb) + 7, t = V.b + ((D - h.d) * V.q - h.f) / wb, b2 = V.b + D * V.q / wf; for (let i = 0; i < U_.length; i++) { const u = U_[i]; if (u.hp > 0 && u.sx > l && u.sx < r && u.y < h.y - 1 && u.sy > t && u.sy - 30 * u.ss < b2) { k = 1; break; } } } h.fd = (h.fd || 0) + (k - (h.fd || 0)) * min(1, dt * 6); al *= 1 - 0.72 * h.fd;
        for (const q of H.q) { const sd = q[13]; if (sd === 1 && x0 + q[0] <= 0 || sd === 2 && x0 + q[0] >= 0) continue; g.wall(q, x0, D, H.t[q[12]], al); } }
    }
    function weather(dt, e) {
      const T0 = g.time, VW = g.VW, VH = g.VH, cx = sh.cx, cy = sh.cy, wrap = (v, m) => ((v % m) + m) % m; const F = (n, fn) => { for (let i = 0; i < n; i++) fn(i, h2(i, 1, 7), h2(i, 2, 7), h2(i, 3, 7)); }; const P = (x, y, w, h, c, al, gl) => g.box(floor(x), floor(y), w, h, c, al, gl); const k = VW * VH / 92000;
      switch (e.wx) {
        case 'seed': F(14 * k, (i, a, b, c) => P(wrap(a * 400 + T0 * (9 + c * 9) - cx, VW + 20) - 10, wrap(b * 400 + S1(T0 * 0.8 + i) * 9 + T0 * 3 - cy, VH), 1, 1, [1, 1, 0.86], 0.9, 0.4)); break;
        case 'maple': F(20 * k, (i, a, b, c) => { const s = S1(T0 * 2.2 + i * 1.7); P(wrap(a * 400 + T0 * (12 + c * 10) + s * 7 - cx, VW + 20) - 10, wrap(b * 400 + T0 * (17 + c * 15) - cy, VH + 10) - 5, s > 0 ? 3 : 2, s > 0 ? 2 : 3, c > 0.5 ? [0.88, 0.36, 0.2] : [0.96, 0.66, 0.24], 1, 0.12); }); break;
        case 'rain': F(80 * k, (i, a, b, c) => { const y = wrap(b * 500 + T0 * (330 + c * 120), VH + 30) - 20, x = wrap(a * 400 - T0 * 40 - cx, VW + 20) - 10; P(x, y, 1, 5 + c * 5, [0.6, 0.76, 1], 0.5, 0.2); }); F(16 * k, (i, a, b) => { const t = wrap(T0 * 1.4 + a * 3, 1); g.ring(wrap(a * 400 - cx, VW), wrap(b * 400 - cy, VH), 4 + t * 10, 2 + t * 4, [0.5, 0.66, 0.9], 0.4 * (1 - t), 0.4); }); break;
        case 'sprinkle': F(18 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 + i) * 6 - cx, VW), wrap(b * 400 + T0 * (12 + c * 9) - cy, VH), 2, 1, [[1, 0.5, 0.6], [0.5, 0.85, 0.72], [1, 0.85, 0.4], [0.66, 0.56, 0.9]][i % 4], 1, 0.3)); break;
        case 'ember': F(24 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 * 1.3 + i) * 10 - cx, VW), wrap(b * 400 - T0 * (16 + c * 22) - cy, VH), 1, c > 0.7 ? 2 : 1, [1, 0.56 + c * 0.2, 0.22], 0.6 + 0.4 * S1(T0 * 5 + i), 1)); break;
        case 'snow': F(70 * k, (i, a, b, c) => P(wrap(a * 400 + S1(T0 * 0.9 + i) * 8 - T0 * 7 - cx * (0.8 + c * 0.4), VW), wrap(b * 400 + T0 * (18 + c * 22) - cy * (0.8 + c * 0.4), VH), c > 0.75 ? 2 : 1, c > 0.75 ? 2 : 1, [0.95, 0.98, 1], 1, 0.35)); break;
        case 'sand': F(40 * k, (i, a, b, c) => P(wrap(a * 500 + T0 * (90 + c * 80) - cx, VW + 20) - 10, wrap(b * 400 + S1(T0 * 2 + i) * 5 - cy, VH), 3 + c * 5, 1, [1, 0.88, 0.6], 0.42, 0.1)); break;
        case 'wisp': F(9 * k, (i, a, b, c) => { const x = wrap(a * 400 + S1(T0 * 0.5 + i * 2) * 26 - cx, VW + 40) - 20, y = wrap(b * 400 + C1(T0 * 0.4 + i) * 14 - cy, VH + 40) - 20; P(x, y, 2, 2, [0.6, 0.95, 1], 1, 1); g.light(x, y, 26, [0.2, 0.6, 0.8], 0.6); }); break;
        case 'bubble': F(30 * k, (i, a, b, c) => { const s = c > 0.7 ? 3 : c > 0.35 ? 2 : 1; P(wrap(a * 400 + S1(T0 * 1.4 + i) * 6 - cx, VW), wrap(b * 400 - T0 * (13 + c * 18) - cy, VH), s, s, [0.7, 0.95, 1], 0.6, 0.4); }); break;
        case 'dustS': F(20 * k, (i, a, b, c) => P(wrap(a * 400 + T0 * 2 - cx, VW), wrap(b * 400 - T0 * (1 + c * 3) - cy, VH), 1, 1, [0.86, 0.9, 1], 0.4 + 0.6 * S1(T0 * 0.8 + i), 0.8)); break;
        case 'fluff': F(24 * k, (i, a, b, c) => { const x = wrap(a * 400 + T0 * (10 + c * 12) - cx, VW + 10) - 5, y = wrap(b * 400 + S1(T0 * 0.8 + i * 1.3) * 12 - T0 * 4 - cy, VH); P(x, y, 2, 1, [1, 0.97, 0.9], 1, 0.4); P(x, y + 1, 1, 2, [0.9, 0.85, 0.8], 0.8, 0.1); }); break;
        case 'firefly': F(18 * k, (i, a, b, c) => { const v = max(0, S1(T0 * (0.9 + c) + i * 2.4)), x = wrap(a * 400 + S1(T0 * 0.6 + i) * 20 - cx, VW), y = wrap(b * 400 + C1(T0 * 0.45 + i * 1.4) * 14 - cy, VH); if (v > 0.1) { P(x, y, v > 0.6 ? 2 : 1, v > 0.6 ? 2 : 1, [0.8, 1, 0.45], 1, 1); g.light(x, y, 22, [0.5, 0.8, 0.2], v * 0.55); } }); break;
      }
    }
    const digits = (s, x, y, c, big, al) => { const pre = big ? 'x:gB' : 'x:g'; let w = 0; const L = []; for (const q of s) { const f = fr(pre + q, 0) || fr('x:g' + q, 0); if (!f) return; L.push(f); w += f.w - 1; } let X = x - w / 2; for (const f of L) { g.glyph(f, X, y - f.h - f.y, c, al); X += f.w - 1; } };
    sh.digits = digits;
    const bar = (x, y, w, r, r2, c, c2) => { x = g.snap(x); y = g.snap(y); g.box(x - 1, y - 1, w + 2, c2 ? 6 : 4, [0.07, 0.06, 0.1], 1, 0, 1); if (r2 > r) g.box(x, y, max(0.5, w * r2), 2, [0.96, 0.92, 0.82], 1, 0, 1); if (r > 0) { g.box(x, y, max(0.5, w * r), 2, c, 1, 0, 1); } if (c2) g.box(x, y + 3, max(0.5, w * c2), 1, [0.45, 0.76, 1], 1, 0, 1); };
    const HPC = r => r > 0.5 ? [0.36, 0.78, 0.42] : r > 0.25 ? [0.94, 0.72, 0.24] : [0.9, 0.3, 0.24];

    /* 右下の地図。一点が一升ぶん。赤=敵、大きい赤=主、金=味方、白=次の目的地、水色=落とし物 */
    const MW = 52, MH = 40, mb = new Uint8Array(MW * MH * 4), mdot = (x, y, w, h, c) => { x = Math.round(x - w / 2); y = Math.round(y - h / 2); for (let v = -1; v <= h; v++) for (let u = -1; u <= w; u++) { const X = x + u, Y = y + v; if (X < 0 || Y < 0 || X >= MW || Y >= MH) continue; const e = v < 0 || u < 0 || v === h || u === w; if (e && (v < 0 || v === h) && (u < 0 || u === w)) continue; const i = (Y * MW + X) * 4, q = e ? INK : c; mb[i] = q[0]; mb[i + 1] = q[1]; mb[i + 2] = q[2]; } }, INK = [18, 17, 24], RED = [232, 62, 46], GOLD = [255, 214, 92], PALE = [255, 250, 236], CYAN = [150, 236, 255]; let mapT = 0;
    function drawMap() {
      const m = minis[W.land], r = W.map.r, X0 = Math.round(W.cx / 16 - MW / 2), Y0 = Math.round(W.cy / 16 - MH / 2); for (let y = 0, i = 0; y < MH; y++) for (let x = 0; x < MW; x++, i += 4) { const a = X0 + x - r.x0, b = Y0 + y - (r.y0 >> 1); mb[i + 3] = 255; if (m && a >= 0 && b >= 0 && a < m.w && b < m.h) { const t = (b * m.w + a) * 4; mb[i] = m.rgba[t]; mb[i + 1] = m.rgba[t + 1]; mb[i + 2] = m.rgba[t + 2]; } else mb[i] = mb[i + 1] = mb[i + 2] = (x + y) & 3 ? 30 : 38; }
      const at = (x, y) => [x / 16 - X0, y / 16 - Y0], edge = q => [clamp(q[0], 3, MW - 4), clamp(q[1], 3, MH - 4)]; if (W.goal) { const q = edge(at(W.goal.x, W.goal.y)); mdot(q[0], q[1], 3, 3, PALE); } if (W.drop) { const q = edge(at(W.drop.x, W.drop.y)); mdot(q[0], q[1], 2, 2, CYAN); }
      for (const u of W.foes) if (u.hp > 0) { const q = edge(at(u.x, u.y)), s = u.kind ? 4 : 2; mdot(q[0], q[1], s, s, RED); } const q = at(W.cx, W.cy); mdot(q[0], q[1], 3, 3, GOLD);
    }
    function meters(dt) { if (S.opt.map === 0 || !W.map) return; mapT -= dt; if (mapT <= 0) { mapT = 0.12; drawMap(); g.mapPut(mb, MW, MH); } const x = g.VW - MW - 6, y = g.VH - MH - 7; g.box(x - 1, y - 1, MW + 2, MH + 2, [0.8, 0.74, 0.6], 1, 0, 1); g.mapDraw(x, y, MW, MH); }
    /* 敵の大技の範囲。当たる前から地面に出しておく。点滅はさせず、時がたつほど濃くする */
    const zones = () => { for (const u of W.foes) { const a = u.act; if (!a || !a.zone || a.done || u.hp <= 0) continue; const z = a.zone, k = clamp(a.t / a.hit, 0, 1), c = [1, 0.34, 0.2]; if (z.a === 'line') { const n = Math.ceil(z.r / 20); for (let i = 0; i <= n; i++) { const p = place(z.x + z.dx * i * 20, z.y + z.dy * i * 20, 0); g.glow(p[0], p[1], z.w * 2.2 * p[3], z.w * 1.6 * V.q * p[3], c, 0.16 + k * 0.3); } } else { const p = place(z.x, z.y, 0); const a = z.r * 2 * p[3], b = z.r * 1.6 * V.q * p[3]; g.ring(p[0], p[1], a, b, c, 0.4 + k * 0.4, 0.07); g.glow(p[0], p[1], a * k, b * k, c, 0.34); } } };
    sh.frame = (dt, a) => {
      g.time += dt; A.step(sh.black > 0.5 || W && W.fade ? 16 : 3); if (sh.stopT > 0) sh.stopT -= dt; g.clear(); if (sh.over) { sh.over(dt, sh); return; } if (!W) return;
      const c = sh.cam, e = sh.env; F_.length = 0; if (W.fight) for (let i = 0; i < W.foes.length; i++) if (W.foes[i].hp > 0) F_.push(W.foes[i]);
      let tx = W.cx, ty = W.cy; if (F_.length) { let x = 0, y = 0; for (let i = 0; i < F_.length; i++) { x += F_[i].x; y += F_[i].y; } const bk = W.boss ? 0.52 : 0.45; tx = lerp(tx, x / F_.length, bk); ty = lerp(ty, y / F_.length, bk) - (W.boss ? 10 : 0); } else { const dx = W.gd.x - W.cx, dy = W.gd.y - W.cy, l = Math.hypot(dx, dy); if (l > 8) { tx += dx / l * 30; ty += dy / l * 24; } }
      const dx = tx - c.x, dy = ty - c.y; if (abs(dx) > 400 || abs(dy) > 400 || W.fade && W.fade.a > 0.98) { c.x = tx; c.y = ty; c.vx = c.vy = 0; } else { c.vx = lerp(c.vx || 0, dx * 3.1, min(1, dt * 6)); c.vy = lerp(c.vy || 0, dy * 3.1, min(1, dt * 6)); c.x += c.vx * dt; c.y += c.vy * dt; } V.x = g.snap(c.x); V.y = c.y; V.b = Math.round(g.VH * 0.6); vx.cam(dt); sh.cx = V.x - g.VW / 2; sh.cy = V.y * V.q; if (dimT > 0) dimT -= dt; dimV += max(-dt * 0.7, min(dt * 1.1, (dimT > 0 ? 1 : 0) - dimV)); /* 画面全体が点滅して見えないよう、ゆっくり浅く */
      air(min(1, dt * 0.9)); pn = 0; tl_.length = 0; const lamp = e.lamp;
      if (W.map) {
        tiles(); const top = V.y - V.b / (V.q - V.b * V.p); for (const kk in chunks) { const q = chunks[kk]; if (!q.ok) continue; const y = q.j * 256; if (y + 256 < top || y > V.y + 200 || abs((q.i + 0.5) * 256 - V.x) > (g.VW / 2 + 40) * (1 + (V.y - max(y, top)) * V.p) + 130) continue; tl_.push({ t: g.chunks[q.t], x: q.i * 256, y, wx: q.i * 256, wy: y });
          for (const l of q.lights) { const p = place(l[0], l[1], l[2]), s = p[3]; if (p[4] < 0.7 || p[0] < -60 || p[0] > g.VW + 60 || p[1] < -40 || p[1] > g.VH + 60) continue; g.light(p[0], p[1], l[3] * s, LC[l[4]], lamp * 0.8); if (e.amb[1] < 0.95 && !l[4]) g.glow(p[0], p[1] + l[2] * s, 44 * s, 11 * s, LC[0], (0.95 - e.amb[1]) * 0.5); }
          for (const p of q.props) { if (p.y < top) continue; const P = p.P, a = place(p.x, p.y, 0), s = a[3], px = a[0], py = a[1]; if (a[4] < 0.74 || px < -P.w * s || px > g.VW + P.w * s || py - P.h * s > g.VH) continue; const f = fr('p:' + p.k, 0); if (!f) continue; const o = draw(); o.f = f; o.ox = P.ox; o.oy = P.oy; o.x = px; o.y = py; o.fy = py; o.s = s; o.d = P.flat ? p.y - P.h * 1.5 - 4 : p.y; o.w = 1 + (V.y - o.d) * V.p; o.fl = p.f; o.al = 1; o.tint = null; o.mix = 0; o.glow = 0; o.cast = P.flat ? 0 : 1; o.sh = null; o.hero = o.un = 0; o.big = P.h > 34 ? P : null; o.pr = p; const m = p.f ? -s : s; if (P.li) { const lx = px + P.li[0] * m; g.light(lx, py + P.li[1] * s, P.li[2] * 1.25 * s, P.li[3], lamp); if (e.amb[1] < 0.95) { /* 灯りの下の地面の照り返し。雨の街は縦に長く伸びる */ const kk = (0.95 - e.amb[1]) * 0.34; g.glow(lx, py + 5 * s, P.li[2] * 1.7 * s, P.li[2] * 0.42 * s, P.li[3], kk); if (e.wx === 'rain') g.beam(lx, py + 16 * s, P.li[2] * 0.3 * s, 34 * s, P.li[3], kk * 1.3, 1.2); } } if (P.li2) g.light(px + P.li2[0] * m, py + P.li2[1] * s, P.li2[2] * 1.2 * s, P.li2[3], lamp); } }
      }
      for (const u of W.foes) unit(u, a, dt); for (const u of W.party) unit(u, a, dt); if (W.map) houses(dt);
      if (W.drop) { const p = place(W.drop.x, W.drop.y, 0), f = fr('p:glint', floor(g.time * 1000 / 110) % 6); if (f) { const o = draw(); o.f = f; o.ox = 12; o.oy = 12; o.s = p[3]; o.w = p[4]; o.x = p[0]; o.y = p[1] - 8 + S1(g.time * 3) * 2; o.fy = p[1]; o.d = p[2]; o.fl = 0; o.al = 1; o.tint = null; o.glow = 1; o.cast = 0; o.sh = null; o.hero = o.un = 0; o.big = null; o.pr = null; g.light(p[0], p[1] - 8, 46, [1, 0.8, 0.35], 1); g.beam(p[0], p[1] - 40, 5, 80, [1, 0.85, 0.4], 0.35, 0.6); } }
      for (let i = 0; i < pn; i++) { const o = pool[i], P = o.big; if (!P || !o.pr) continue; let hide = 0; for (const u of W.fight ? W.foes : W.party) hide = hide || cover(o, P, u); if (W.fight) for (const u of W.party) hide = hide || cover(o, P, u); const pr = o.pr; pr.a = pr.a === undefined ? 1 : pr.a + ((hide ? 0.44 : 1) - pr.a) * min(1, dt * 6); o.al = pr.a > 0.97 ? 1 : pr.a; }
      zones(); L_.length = pn; for (let i = 0; i < pn; i++) L_[i] = pool[i]; L_.sort((p, q) => p.d - q.d);
      for (let i = 0; i < pn; i++) { const q = L_[i]; if (q.cast) { const z = q.s; g.shadow(q.f, q.ox, q.oy, q.x, q.y, q.fl, e.sk, e.ft, q.al, z); const s = q.sh; if (s) g.disc(q.x + (q.lf ? -s[2] : s[2]) * z, q.fy, s[0] * 0.84 * z, s[1] * 1.08 * z); else if (q.hero) g.disc(q.x, q.fy, 23 * z, 6.5 * z); else if (q.pr) { /* 足もとの影。葉の茂る物は、枝の広さの影も落とす */ const P = q.pr.P; if (P.r) g.disc(q.x, q.fy, (P.r * 2.4 + 6) * z, 6 * z); if (P.sway && P.h > 44) g.disc(q.x + P.w * 0.14 * z, q.fy + 1, P.w * 0.74 * z, P.w * 0.2 * z); } } put(q); }
      /* 効果。光る物が重なるほど一つずつを弱め、画面が白く飛ばないようにする */
      let na = 0, nl = 0; for (const q of fx) if (q.d <= 0) { if (q.ring || q.line || q.add) na += q.line ? 2 : 1; if (q.li) nl++; } const br = max(0, min(1, (e.amb[1] - 0.6) / 0.35)), kt = min(1, 1.15 / max(1, na)) * (1 - 0.35 * br); sh.ka = kt < (sh.ka || 1) ? kt : lerp(sh.ka || 1, kt, min(1, dt * 5)); /* 弱めるのはすぐ、戻すのはゆっくり。明るい地方ほど光を控える */ const ka = sh.ka, kl = min(1, 1.8 / max(1, nl)) * (1 - 0.62 * br);
      for (let i = fx.length - 1; i >= 0; i--) {
        const q = fx[i]; if (q.d > 0) { q.d -= dt; continue; } q.t += dt * q.sp; if (q.u && q.u.sx !== undefined && !q.ring) { q.x = q.u.x; q.y = q.u.y; }
        if (q.ring || q.line) { const t = q.t / q.life; if (t >= 1) { fx.splice(i, 1); continue; } const p = place(q.x, q.y, 0), al = (1 - t) * 0.78 * ka; if (q.ring) { const R0 = q.ring * (0.25 + 0.75 * (1 - (1 - t) * (1 - t))); const z = p[3]; g.ring(p[0], p[1], R0 * 2 * z, R0 * 1.6 * V.q * z, q.c, al, 0.1 + 0.2 * (1 - t)); g.glow(p[0], p[1], R0 * 1.6 * z, R0 * 1.2 * V.q * z, q.c, al * 0.2); } else { const [x0, y0, x1, y1] = q.line, n = 9; for (let j = 0; j < n; j++) { const u = j / (n - 1), pp = place(lerp(x0, x1, u), lerp(y0, y1, u), 10), kk = max(0, 1 - abs(u - t * 1.7) * 2.4); if (kk > 0) { g.glow(pp[0], pp[1], 34 * kk + 6, 24 * kk + 4, q.c, 0.75 * kk * ka); } } } if (q.li) g.light(p[0], p[1], q.r * p[3], q.li, 0.9 * (1 - t) * kl); continue; }
        const X = SL.fxs[q.k]; if (!X) { fx.splice(i, 1); continue; } let n = floor(q.t * 1000 / X.ms), x = q.x, y = q.y, z = q.z; if (q.to) { const t = min(1, q.t / q.dur); if (t >= 1) { fx.splice(i, 1); continue; } x = lerp(q.from[0], q.to.x, t); y = lerp(q.from[1], q.to.y, t); z = lerp(q.from[2], q.tz, t) + (q.k === 'arrow' ? S1(t * PI) * 8 : 0); n %= X.n; vx.trail(q.k[0] === 'o' ? 'orb' : q.k, x, y, z, q.li, dt); } else if (n >= X.n) { fx.splice(i, 1); continue; }
        const p = place(x, y, z), f = fr('x:' + q.k, n); if (f) { o1.al = q.add ? 0.35 + 0.65 * ka : 1; o1.tint = null; o1.mix = 0; o1.glow = 0; o1.s = p[3]; o1.w = 0; o1.add = q.add; g.spr(f, X.ox, X.oy, p[0], p[1], q.fl, o1); o1.add = 0; } if (q.li) g.light(p[0], p[1], q.r * p[3], q.li, (q.to ? 0.7 : 1 - n / X.n * 0.8) * kl);
      }
      /* 粒・稲妻・柱・地割れ・閃き */
      vx.step(dt, ka, kl);
      weather(dt, e);
      /* 数字と札は合成のあとに載せるので、ぼけない。地図は戦いの数字より下に敷く */
      meters(dt); used_.length = 0;
      for (const u of W.foes) { if (u.hp <= 0 || u.sx === undefined || u.sx < -900) continue; const r = u.hp / u.mhp; u.hr = u.hr === undefined ? r : u.hr > r ? max(r, u.hr - dt * 0.6) : r; if (r < 1 && !u.kind) { const w = 28, by = u.sy - SL.BODY[u.id][1] * u.ss - 15; bar(u.sx - w / 2, by, w, r, u.hr, [0.86, 0.3, 0.24], u.brk > 0 ? 0 : u.g / u.gm); used_.push([u.sx - w / 2 - 2, by - 2, u.sx + w / 2 + 2, by + 7]); } const an = ailN(u.ail); if (an) { let ix = u.sx - an * 4; const iy = u.sy - SL.BODY[u.id][1] * u.ss - (u.kind ? 40 : 18); for (const k2 in u.ail) { const f = fr('x:ail_' + k2, 0); if (f) g.spr(f, 0, 9, ix, iy, 0, oOv); ix += 8; } } }
      for (const u of W.party) { if (u.hp <= 0) continue; const an = ailN(u.ail); if (an) { let ix = u.sx - an * 4; for (const k2 in u.ail) { const f = fr('x:ail_' + k2, 0); if (f) g.spr(f, 0, 9, ix, u.sy - 38 * u.ss, 0, oOv); ix += 8; } } }
      const roof = sh.top + (W.boss && W.boss.hp > 0 ? 44 : 14); for (let i = nums.length - 1; i >= 0; i--) { const q = nums[i]; q.t += dt; if (q.t > q.l) { nums.splice(i, 1); continue; } const p = place(q.x, q.y, q.z), t = q.t, up = t < 0.14 ? (1 - Math.pow(1 - t / 0.14, 2)) * 9 : 9 - min(3, (t - 0.14) * 16), al = q.t > q.l - 0.16 ? max(0.1, (q.l - q.t) / 0.16) : 1; digits(q.s, clamp(p[0], 22, g.VW - 22), max(p[1] - up, roof + (q.k || 0) * 5), q.c, q.big, al); }
      const tagRoof = sh.top + (W.boss && W.boss.hp > 0 ? 46 : 16);
      for (let i = tags.length - 1; i >= 0; i--) { const q = tags[i]; q.t += dt; if (q.t >= q.l || q.u.sx === undefined) { tags.splice(i, 1); continue; } const l = g.label(q.text, q.sty, 9), e2 = min(1, q.t / 0.12), out = min(1, (q.l - q.t) / 0.12), h = q.u.foe ? SL.BODY[q.u.id][1] * q.u.ss + (q.u.kind ? 34 : 28) : 6 + 38 * q.u.ss, x = clamp(q.u.sx - l.w / 2, 2, g.VW - l.w - 2); let y = clamp(q.u.sy - h - l.h, tagRoof, g.VH - 24); /* 地図には重ねない */ if (x + l.w > g.VW - MW - 8) y = min(y, g.VH - (S.opt.map === 0 ? 24 : MH + 27) - l.h); for (let n = 0; n < 5; n++) { const b = used_.find(b => x < b[2] + 2 && x + l.w > b[0] - 2 && y < b[3] + 1 && y + l.h > b[1] - 1); if (!b) break; y = b[1] - l.h - 2; if (y < tagRoof) { y = b[3] + 2; break; } } if (y < tagRoof) y = tagRoof; q.y = q.y === undefined ? y : q.y + (y - q.y) * min(1, dt * 14); used_.push([x, q.y, x + l.w, q.y + l.h]); g.lab(l, x, q.y + (1 - e2) * 5, e2 * out); }
      /* 右下の地図のすぐ上に、地域の名前 */
      { const name = D.land[W.land].n, l = g.label(name, 'sign', 9); g.lab(l, g.VW - l.w - 4, g.VH - l.h - (S.opt.map === 0 ? 5 : MH + 10)); }
      if (W.boss && W.boss.hp > 0) { const u = W.boss, r = u.hp / u.mhp; u.hr = u.hr === undefined ? 1 : u.hr; const w = g.VW - 40, l = g.label(D.foes[u.id].n, 'red', 10); sh.bossT = (sh.bossT || 0) + dt; const s = min(1, sh.bossT / 0.3), y = sh.top + 3 - (1 - s) * 40; g.lab(l, g.VW / 2 - l.w / 2, y); const by = g.snap(y + l.h + 2); g.box(19, by, w + 2, 9, [0.07, 0.06, 0.1], 1, 0, 1); if (u.hr > r) g.box(20, by + 1, w * u.hr, 4, [0.96, 0.92, 0.82], 1, 0, 1); g.box(20, by + 1, max(1, w * r), 4, [0.82, 0.22, 0.18], 1, 0, 1); g.box(20, by + 1, max(1, w * r), 1, [0.98, 0.5, 0.4], 1, 0, 1); const gr = u.brk > 0 ? u.brk / 6.5 : u.g / u.gm; g.box(20, by + 6, max(0.5, w * gr), 2, u.brk > 0 ? [1, 0.82, 0.36] : [0.45, 0.76, 1], 1, 0, 1); }
      for (let i = picks.length - 1; i >= 0; i--) { const q = picks[i]; q.t += dt; if (q.t > 2.8) picks.splice(i, 1); } picks.forEach((q, i) => { const l = g.label(q.s, q.sty, 8), s = min(1, q.t / 0.16), o = min(1, (2.8 - q.t) / 0.3); q.y = q.y === undefined ? i : q.y + (i - q.y) * min(1, dt * 10); g.lab(l, 4 - (1 - s) * 24, g.VH - 22 - (picks.length - 1 - q.y) * 17, s * o); });
      if (plate > 0 && sh.plate) { plate -= dt; const l = g.label(sh.plate, 'cream', 13), s = min(1, (2.2 - plate) / 0.2), o = min(1, plate / 0.3); g.lab(l, g.VW / 2 - l.w / 2, sh.top + 34 - (1 - max(0, s)) * 8, max(0, min(s, o))); }
      if (sh.black > 0) { if (sh.loaded() >= 0.999 && !(sh.miss > 0)) sh.black -= dt * 2.2; } const b = W.fade ? clamp(W.fade.a, 0, 1) : clamp(sh.black, 0, 1); if (b > 0) { const n = 9, w = g.VW / n; for (let i = 0; i < n; i++) { const q = clamp(b * 1.6 - i / n * 0.6, 0, 1); if (q > 0) g.box(g.snap(i * w), 0, Math.ceil(w) + 1, g.VH * q, [0.09, 0.1, 0.14], 1, 0, 1); } }
      const E = sh.e2 || (sh.e2 = {}); Object.assign(E, e); E.haze = e.far * 0.95; E.far = e.far * 0.4; if (dimV > 0.01) { const m = 1 - dimV * 0.12; amb_[0] = e.amb[0] * m; amb_[1] = e.amb[1] * m; amb_[2] = e.amb[2] * (m + 0.04); E.amb = amb_; E.bloom = e.bloom + dimV * 0.1; }
      if (!sh.hide) g.render(E, W.map ? V : null, tl_);
    };
    return sh;
  };
})();
