'use strict';
/* ===== 上半分の描画。1枚の面と1つのループで、地図・戦闘・冒険者などの場面を描く ===== */
(() => {
  const S = SLP, F = S.fx, g = S.gfx, SC = S.scene, { TAU, PI } = S.PX, { rect, dot, ez, cl } = F, rn = Math.random, clamp = S.clamp;
  let CV, X, Z = 4, DP = 2, U = 1, W0 = 195, H0 = 211, SAT = 0, raf = 0, last = 0, skip = 0, view = null; const stop = new Set(), low = S.mkc(2, 2), lg = low.getContext('2d');

  /* ---------- 面とループ。見えない間は完全に止める ---------- */
  const mount = cv => { CV = cv; X = g.X = cv.getContext('2d', { alpha: false }); };
  const size = (w, h, sat, u) => {
    DP = Math.min(3, window.devicePixelRatio || 1); U = u; Z = Math.max(1, Math.round(2 * DP * Math.max(.82, Math.min(1.2, w / 390)))); const a = Math.round(w * DP), b = Math.round(h * DP);
    if (CV.width !== a || CV.height !== b) { CV.width = a; CV.height = b; } W0 = Math.ceil(a / Z); H0 = Math.ceil(b / Z); SAT = Math.ceil(sat * DP / Z); low.width = W0 + 2; low.height = H0 + 2; X.imageSmoothingEnabled = false; Object.assign(g, { Z, W0, H0, oy: H0 - SC.H }); lab.clear(); if (V) place(); if (view && !raf) once();
  };
  const once = () => { S.tickArt(); view.draw(0, performance.now() / 1000); };
  const tick = t => {
    raf = 0; if (stop.size || !view) return; raf = requestAnimationFrame(tick); const d = t - last; if (d < 12) return;
    /* 動きの少ない場面は半分の回数にして発熱を抑える */
    if (view.calm && view.calm() && !F.busy && d < 30) return;
    last = t; S.tickArt(); view.draw(Math.min(.05, d / 1000), t / 1000);
  };
  const run = () => { if (!raf && !stop.size && view) { last = performance.now(); raf = requestAnimationFrame(tick); } };
  const pause = (k, on) => { on ? stop.add(k) : stop.delete(k); if (stop.size) { cancelAnimationFrame(raf); raf = 0; } else run(); };
  const set = v => { if (view !== v) { F.clear(); view = v; } run(); };

  /* ---------- 文字。1度だけ描いて使い回す ---------- */
  const lab = new Map();
  const label = (t, px, c = '#fff', o = 6, w = 900) => { const k = [t, px, c, o].join('|'); let L = lab.get(k); if (L) return L; const s = px * U * DP, f = `${w} ${s}px ${S.FONT}`; X.save(); X.font = f; const tw = X.measureText(t).width; X.restore(); const cv = S.mkc(Math.ceil(tw + o * 2 * U * DP + 4), Math.ceil(s * 1.35 + o * U * DP)), x = cv.getContext('2d'); x.font = f; x.textBaseline = 'middle'; x.textAlign = 'center'; x.lineJoin = 'round'; x.lineWidth = o * U * DP; x.strokeStyle = '#1b1826'; x.strokeText(t, cv.width / 2, cv.height / 2); x.fillStyle = c; x.fillText(t, cv.width / 2, cv.height / 2); if (lab.size > 60) lab.delete(lab.keys().next().value); lab.set(k, cv); return cv; };
  const text = (L, cx, cy, al = 1) => { X.globalAlpha = al; const m = CV.width * .96, k = L.width > m ? m / L.width : 1; X.imageSmoothingEnabled = k < 1; X.drawImage(L, Math.round(cx - L.width * k / 2), Math.round(cy - L.height / 2), Math.round(L.width * k), L.height); X.imageSmoothingEnabled = false; X.globalAlpha = 1; };
  /* ---------- 数字の活字 ---------- */
  const DG = { 0: '011110110011110011110011110011110011110011110011011110', 1: '001100011100111100001100001100001100001100001100111111', 2: '011110110011000011000110001100011000110000110000111111', 3: '011110110011000011000011001110000011000011110011011110', 4: '000110001110011110110110110110111111000110000110000110', 5: '111111110000110000111110000011000011000011110011011110', 6: '001110011000110000111110110011110011110011110011011110', 7: '111111000011000110000110001100001100011000011000011000', 8: '011110110011110011011110110011110011110011110011011110', 9: '011110110011110011110011011111000011000011000110011100', '+': '000000000000001100001100111111111111001100001100000000', '-': '000000000000000000000000111111111111000000000000000000' };
  const KJ = { '万': '111111111000100000000100000000111110000100010000100010001000010010000010100001100', '億': '010001000010111110100010100101111111110111110010100010010111110010100010010101011', '兆': '000101000010101010001101100000101000001101100010101010000101001001001001110000111', '京': '000010000111111111000000000001111100001000100001111100000010000010010010100110001', '垓': '010001000010111111111001000010010010010111100010001000111010100001100010000000001' };
  const nc = new Map(), CO = { hit: ['#ffffff', '#dfe4ea'], weak: ['#fff4d8', '#ff9f4a'], res: ['#c9d2da', '#8d9aa6'], crit: ['#fff2a0', '#ffb92e'], hurt: ['#ffc0a8', '#f0674a'], heal: ['#d9ffc4', '#7fd86a'], dot: ['#e8c8f4', '#b07ad0'] };
  const wOf = c => KJ[c] ? 10 : c === '.' ? 3 : 7;
  const digits = (s, c) => {
    const key = s + c; let im = nc.get(key); if (im) return im; const C = CO[c]; im = S.mkc([...s].reduce((a, q) => a + wOf(q), 3), 13); const x = im.getContext('2d');
    for (const ps of [0, 1]) { let u = 2; for (const ch of s) { const P = []; if (ch === '.') P.push([0, 7], [1, 7], [0, 8], [1, 8]); else { const m = KJ[ch] || DG[ch], w = KJ[ch] ? 9 : 6; if (m) [...m].forEach((v, i) => { if (v === '1') P.push([i % w, i / w | 0]); }); } for (const [a, b] of P) if (!ps) { x.fillStyle = '#1b1826'; x.fillRect(u + a - 1, b, 3, 3); } else { x.fillStyle = C[b < 4 ? 0 : 1]; x.fillRect(u + a, b + 1, 1, 1); } u += wOf(ch); } }
    if (nc.size > 180) nc.delete(nc.keys().next().value); nc.set(key, im); return im;
  };
  let pops = [];
  const pop = (x, y, s, c, o = {}) => { if (pops.length > 36) pops.shift(); pops.push({ x, y, s, c, t: -(o.d || 0), im: o.im, k: o.k || 1 }); };
  const runPops = dt => {
    pops = pops.filter(p => {
      p.t += dt; const k = p.t; if (k < 0) return true; if (k > .85) return false; const up = k < .08 ? k / .08 * 10 : 10 + (k - .08) * 6; X.globalAlpha = k > .68 ? (.85 - k) / .17 : 1;
      if (p.im) { const q = Math.max(1, Math.round(DP * U)), n = p.im.width * q; X.drawImage(p.im, Math.round(p.x * Z - n / 2), Math.round((p.y - up) * Z), n, p.im.height * q); X.globalAlpha = 1; return true; }
      const im = digits(p.s, p.c), z = p.c === 'crit' ? 1.5 : 1; if (z > 1 && k < .3) for (let i = 0; i < 10; i++) { const a = i / 10 * TAU, r = 14 + k * 40; for (let q = 0; q < 6; q++) dot(p.x + Math.cos(a) * (r + q) * 1.4, p.y - up + 8 + Math.sin(a) * (r + q) * .8, 1, '#ffd25a'); }
      const w = im.width * z, X0 = clamp(p.x - w / 2, 0, W0 - w); X.drawImage(im, Math.round(X0 * Z), Math.round((p.y - up) * Z), Math.round(w * Z), Math.round(im.height * z * Z)); X.globalAlpha = 1; return true;
    });
  };

  /* ---------- 紋章1つ。足もとの影、当たった時の明るさ ---------- */
  const crest = (im, x, y, o = {}) => {
    const n = im.width, w = n * (o.sc || 1), yy = Math.round((y - (o.up || 0)) * Z) / Z; x = Math.round(x * Z) / Z; X.globalAlpha = o.al == null ? 1 : o.al;
    if (!o.ns) { X.fillStyle = `rgba(${o.sh || '24,20,48'},.4)`; const s = w * .6 - (o.up || 0); for (let j = 0; j < 4; j++) { const q = j === 0 || j === 3 ? 4 : 0; X.fillRect((x + w / 2 - s / 2 + q) * Z, (y + w - 2 + j) * Z, (s - q * 2) * Z, Z); } }
    X.drawImage(im, x * Z, yy * Z, w * Z, w * Z); if (o.hit > 0) { X.globalCompositeOperation = 'lighter'; X.globalAlpha = o.hit * .55; X.drawImage(im, x * Z, yy * Z, w * Z, w * Z); X.globalCompositeOperation = 'source-over'; } X.globalAlpha = 1;
  };
  const dim = a => { X.fillStyle = `rgba(18,16,34,${a})`; X.fillRect(0, 0, CV.width, CV.height); };
  /* 技1つ分の演出を置く。T 当たる相手の中心、A 味方の中心 */
  const cast = (u, i, src, T, A, d, big) => {
    const m = L => L.length ? [L.reduce((a, p) => a + p[0], 0) / L.length, L.reduce((a, p) => a + p[1], 0) / L.length] : src; let n = 0;
    for (const r of F.recipe(u, i)) { const o = { C: r.C, d, sx: src[0], sy: src[1], im: S.art(u, 48), t: -(n++) * .06, big }; if (r.at === 't') T.forEach((p, j) => F.add(r.k, { ...o, x: p[0], y: p[1], t: o.t - j * .05 })); else if (r.at === 'a') A.forEach((p, j) => F.add(r.k, { ...o, x: p[0], y: p[1], t: o.t - j * .04 })); else { const p = r.at === 'c' ? m(T) : r.at === 'm' ? m(A) : src; F.add(r.k, { ...o, x: p[0], y: p[1] }); } }
  };

  /* =====================================================================
     戦闘。計算の結果を時間に並べて見せる
     ===================================================================== */
  let V = null, scr = 0, uid = 0;
  /* 全身ドット絵の大きさ。戦闘、冒険者と図鑑、技の実演、必殺の大写し。背景の1ドットを1とし、端末の画素に合わせて丸める */
  const FIG = { war: 2 / 3, show: 4 / 3, demo: 1, cut: 1.5 };
  const szOf = u => { const n = u.rank >= 4 ? 104 : u.rank === 3 ? 96 : u.rank === 2 ? 80 : u.rank === 1 && !u.char ? 48 : 32; return n < 80 ? n : Math.min(n, Math.floor((W0 - 78) / 8) * 8, Math.floor((H0 - SAT - 42) / 8) * 8); };
  const mkSpr = (u, i) => ({ u, id: ++uid, i, n: szOf(u), x: 0, y: 0, ga: cl(u.g / 1000), gt: 0, gh: 0, hp: u.hp, shp: u.hp, brk: u.bmax ? 1 : 0, hit: 0, kb: 0, al: 1, in: 1, dead: 0, mv: null, w: 0, pic: S.SPR.has(u.id), ox: 0, oy: 0 });
  const sp = u => V.S.get(u), mid = s => [s.x + s.n / 2, s.y + s.n / 2 - (s.pic ? 2 : 0)];
  const place = () => {
    const G = g.oy + SC.GY, A = V.B.allies.map(sp).filter(Boolean), E = V.B.foes.map(sp).filter(Boolean), y0 = SAT + 25, set = (s, x, y) => { s.x = x; s.y = Math.max(y0, y); };
    for (const s of [...A, ...E]) s.n = szOf(s.u); A.forEach((s, i) => set(s, W0 - (i < 2 ? 77 : 39) - (i % 2 ? 0 : -2), G + (i % 2 ? 27 : -20)));
    const B1 = E.filter(s => s.n > 32), R = E.filter(s => s.n <= 32);
    if (!B1.length) R.forEach((s, i) => set(s, R.length === 1 ? 26 : i < 2 ? 42 : 4, R.length === 1 ? G + 4 : G + (i % 2 ? 27 : -20)));
    else if (B1[0].n < 80) { set(B1[0], R.length ? 34 : 24, G - 22); if (B1[1]) set(B1[1], 2, G + 22); R.forEach((s, i) => set(s, [2, 48, 2][i] || 2, G + [28, 32, -18][i])); }
    else { const s = B1[0]; set(s, 3, G + 48 - s.n - (R.length ? 8 : 0)); R.forEach((q, i) => set(q, Math.min(74, W0 - 112) - i * 34, G + 40)); B1.slice(1).forEach(q => set(q, 40, G + 30)); }
  };
  const start = (B, cb) => {
    const old = V; V = { B, cb, S: new Map(), q: [], T: 0, next: 0, ph: 'run', rt: old && old.ph === 'win' ? .3 : 0, v: old && old.ph === 'win' ? 1 : 0, chips: [], cut: null, call: null, hs: 0, wv: null, A: null, wave: 0, pre: [], key: cb.scene, words: [] };
    B.allies.forEach((u, i) => V.S.set(u, mkSpr(u, i))); V.pre = B.allies.map(u => u); V.pics = B.allies.concat(B.foes).filter(u => S.SPR.has(u.id)).flatMap(u => S.SPR.all(u.id)); place(); plan(B.take()); set(battle);
  };
  /* 全身ドット絵の動き。走り寄ってから振り、当たる瞬間を技の演出に合わせる */
  const kindOf = e => e.ult ? 'ult' : e.basic ? 'atk' : 'sk', lead = k => S.SPR.DASH + S.SPR.SEQ[k].at;
  /* 行動ゲージの行き先。次の誰かが満タンになる瞬間の値を求め、そこへ一定の速さで近づける */
  const aim = () => { const B = V.B, L = [...B.live(0), ...B.live(1)]; let m = B.over || !B.live(1).length ? 0 : Infinity; if (m) for (const u of L) m = Math.min(m, Math.max(0, (1000 - u.g) / B.spdOf(u))); for (const u of L) { const s = sp(u); if (s) s.gt = cl((u.g + B.spdOf(u) * m) / 1000); } };
  const drop = u => { const s = sp(u); if (s) s.gh = s.ga = 0; };
  const flow = td => { const w = V.wv, left = V.ph === 'fight' ? V.next - V.T : w && w.set ? (V.call && V.call.b ? 2 : 1.5) - V.rt : 9, k = Math.min(1, td / (Math.max(0, left) + td + 1e-6)); for (const s of V.S.values()) { if (s.gh) s.ga = 1; else if (V.ph === 'fight' || w && w.set) s.ga += (s.gt - s.ga) * k; if (!s.u.side && V.cb.ga) V.cb.ga(s.u, s.ga, s.gh || s.ga > .995); } };
  /* 出来事に時刻を付ける */
  const plan = evs => {
    const w = evs.findIndex(e => e.k === 'wave'); if (w >= 0) { V.wv = { e: evs[w], post: evs.slice(w + 1) }; V.ph = 'run'; if (V.wave++) V.rt = 0; return; }
    const on = V.B.on; V.B.on = null; if (on && sp(on)) sp(on).gh = 1; let t = V.T, act = null, lx = -1, seen = new Set(), slow = .1; const q = V.q, put = (k, e, o) => q.push({ at: t, k, e, ...o });
    for (const e of evs) {
      if (e.k === 'act') { t += .02; put('go', e); act = e; t += S.SPR.has(e.u.id) ? lead(kindOf(e)) : .2; put('cast', e); lx = -1; slow = e.ult ? .5 : e.basic ? .2 : .28; continue; }
      if (e.k === 'dmg' || e.k === 'miss') {
        if (e.dot) { put(e.k, e); if (!act) t += .1; continue; }
        const id = e.t.key + ':' + e.x; if (act && e.u === act.u) { if (seen.has(id) || e.x < lx) { t += .17; seen.clear(); put('more', e); } else if (e.x > lx && lx >= 0) t += .08; } else { t += .18; seen.clear(); put('more', e); act = { u: e.u }; }
        seen.add(id); lx = e.x; put(e.k, e, { main: act }); continue;
      }
      put(e.k, e); if (e.k === 'break') t += .1; else if (e.k === 'skip') t += .28; else if (e.k === 'revive') t += .2; else if (e.k === 'down' && e.t.rank >= 2) t += .5;
    }
    V.next = t + slow; aim();
  };
  /* 大槌の先が相手に届く立ち位置 */
  const reach = (s, t) => { const d = s.u.side ? 1 : -1; if (!t) { const E = V.B.live(1 - s.u.side).map(sp).filter(x => x && !x.dead); t = E[0]; if (!t) return { tx: 0, ty: 0 }; } return { tx: clamp(t.x + t.n / 2 - d * 50 * FIG.war, 18, W0 - 18) - s.x - s.n / 2, ty: clamp(t.y + t.n, 0, H0 - 14) - s.y - s.n }; };
  const stPop = (s, k, d = 0) => pop(s.x + s.n / 2 + (s.i % 2 ? 6 : -6), s.y + 2, '', '', { im: S.stIcon(k), d });
  const exec = q => {
    const { e, k } = q, cb = V.cb; cb.log && cb.log(e, k);
    switch (k) {
      case 'go': { const s = sp(e.u); if (!s) break; const melee = 'wa kn as'.includes(e.u.cls), t = e.t && sp(e.t); s.mv = { t: 0, tx: melee && t && t.u.side !== e.u.side ? t.x + (t.n - s.n) / 2 - s.x : 0, ty: melee && t && t.u.side !== e.u.side ? t.y + (t.n - s.n) / 2 - s.y : 0 }; if (s.pic) { s.mv = null; s.act = { k: kindOf(e), t: 0, ...reach(s, t && t.u.side !== e.u.side ? t : null) }; } V.now = s; V.A = { u: e.u, i: e.i }; if (e.ult && (!e.u.side || e.u.rank >= 2 || e.u.char)) { V.cut = { u: e.u, n: e.name, t: 0 }; V.call = null; S.sfx('ult', { el: e.u.el }); } else if (!e.basic) S.sfx('cast', { el: e.u.el }); cb.act && cb.act(e.u); break; }
      case 'cast': { const u = e.u, s = sp(u); if (!s) break; drop(u); const E = V.B.live(1 - u.side).map(sp).filter(x => x && !x.dead), hit = V.q.filter(x => x.k === 'dmg' && x.main && x.main.u === u).map(x => sp(x.e.t)), T = [...new Set(hit)].filter(Boolean), A = (u.side ? V.B.foes : V.B.allies).map(sp).filter(x => x && !x.dead); cast(u, e.i, mid(s), (T.length ? T : E.slice(0, 1)).map(mid), A.map(mid), u.side ? 1 : -1, e.ult); break; }
      case 'more': { const s = sp(e.u), t = sp(e.t); if (!s || !t || s.dead) break; if (s.pic) { s.act = { k: 'atk', t: lead('atk'), ...reach(s, t) }; break; } s.mv = { t: .06, tx: (t.x - s.x) * .4, ty: (t.y - s.y) * .4 }; F.add('slash', { x: t.x + t.n / 2, y: t.y + t.n / 2, d: e.u.side ? 1 : -1, C: F.PAL[e.u.el] }); break; }
      case 'dmg': {
        const s = sp(e.t); if (!s) break; const [x, y] = mid(s), side = e.t.side; s.hp = e.hp; if (e.t.bmax) s.brk = e.brk; s.hit = 1; s.kb = e.dot ? 0 : 1; if (!e.dot) s.hu = .27; const c = e.dot ? 'dot' : e.crit ? 'crit' : !side ? 'hurt' : e.er > 1 ? 'weak' : e.er < 1 ? 'res' : 'hit';
        pop(x + (rn() - .5) * 14, y - s.n * .3 - (e.x % 4) * 7, S.num(e.v), c); if (!e.dot) { const P = F.PAL[e.u && e.u.el || 'none']; F.spray(x, y, e.crit ? 16 : 8, P.slice(0, 3), e.crit ? 120 : 85); if (e.crit) { V.hs = .055; F.add('crack', { x, y, C: F.PAL.gold }); } if (e.x > 0 && e.u) { const r = F.recipe(e.u, V.A ? V.A.i : -1).find(z => z.at === 't'); if (r && 'smash slash cross claw arrow orb crack bullets'.includes(r.k)) F.add(r.k, { x, y, C: r.C, d: e.u.side ? 1 : -1, sx: x + (e.u.side ? -60 : 60), sy: y }); } }
        S.sfx(e.dot ? 'tick' : 'hit', { u: e.u, crit: e.crit, side, x: e.x }); cb.hp && cb.hp(e.t, e.hp); break;
      }
      case 'miss': { const s = sp(e.t); if (s) { s.kb = .5; const [x, y] = mid(s); V.words.push({ L: label('回避', 13, '#dfe9ee', 4), x, y: y - s.n * .3, t: 0 }); S.sfx('miss'); } break; }
      case 'heal': { const s = sp(e.t); if (!s) break; s.hp = e.hp; const [x, y] = mid(s); pop(x, y - s.n * .3, '+' + S.num(e.v), 'heal'); if (e.why || !V.A) F.add('rise', { x, y, C: F.PAL.heal }); S.sfx('heal'); cb.hp && cb.hp(e.t, e.hp); break; }
      case 'st': { const s = sp(e.t); if (!s) break; stPop(s, e.key); S.sfx(S.ST[e.key][1] > 0 ? 'buff' : 'debuff'); cb.st && cb.st(e.t); break; }
      case 'up': { const s = sp(e.u); if (s) F.add('up', { x: s.x + s.n / 2, y: s.y + s.n / 2, C: F.PAL.gold }); break; }
      case 'resist': { const s = sp(e.t); if (s) V.words.push({ L: label('無効', 13, '#dfe9ee', 4), x: s.x + s.n / 2, y: s.y, t: 0 }); break; }
      case 'break': { const s = sp(e.t); if (!s) break; const [x, y] = mid(s); s.brk = 0; V.hs = .1; for (const c of ['crack', 'smash']) F.add(c, { x, y, C: F.PAL.gold }); F.spray(x, y, 30, F.PAL.iron, 150); V.words.push({ L: label('BREAK', 25, '#ffe27a', 7), x, y: y - s.n * .45, t: 0, big: 1 }); S.sfx('break'); cb.st && cb.st(e.t); break; }
      case 'recover': { const s = sp(e.u); if (s) s.brk = 1; break; }
      case 'down': { const s = sp(e.t); if (!s) break; s.dead = .0001; s.hp = 0; S.sfx('down', { big: e.t.rank >= 2 }); if (e.t.rank >= 2) V.hs = .16; cb.hp && cb.hp(e.t, 0); break; }
      case 'revive': { const s = sp(e.t); if (!s) break; Object.assign(s, { dead: 0, act: null, hu: 0, al: 1, gone: 0, hp: e.hp }); F.add('light', { x: s.x + s.n / 2, y: s.y + s.n / 2, C: F.PAL.light }); S.sfx('heal'); cb.hp && cb.hp(e.t, e.hp); break; }
      case 'skip': { const s = sp(e.u); drop(e.u); if (s) { stPop(s, e.why); s.kb = .3; } break; }
      case 'push': { const s = sp(e.t); if (s) s.ga = cl(s.ga + e.v / 100); if (s) F.add(e.v > 0 ? 'up' : 'down', { x: s.x + s.n / 2, y: s.y + s.n / 2, C: F.PAL[e.v > 0 ? 'wind' : 'dark'] }); break; }
      case 'note': { const s = sp(e.u); if (s) F.add('aura', { x: s.x + s.n / 2, y: s.y + s.n / 2, C: F.PAL[e.key === 'endure' ? 'gold' : 'blood'] }); break; }
      case 'sac': { const s = sp(e.u); if (s) { s.hp = e.hp; cb.hp && cb.hp(e.u, e.hp); } break; }
      case 'gauge': for (const s of V.S.values()) if (s.gh) drop(s.u); cb.tick && cb.tick(); break;
      case 'end': V.ph = 'end'; V.et = 0; V.r = e.r; break;
    }
  };
  /* 次に動く順を先読みする */
  const predict = n => {
    const B = V.B, L = [...B.live(0), ...B.live(1)].map(u => ({ u, g: u.g, c: u.cnt, v: B.spdOf(u) })), out = []; if (B.over || !B.live(1).length) return out;
    while (out.length < n && L.length) { let b = null, m = 1e9; for (const x of L) { const q = Math.max(0, (1000 - x.g) / x.v); if (q < m) { m = q; b = x; } } for (const x of L) x.g += x.v * m; b.g = 0; const s = sp(b.u); if (!s) break; out.push([b.u, s.id + ':' + ++b.c]); } return out;
  };
  const order = dt => {
    const L = V.ph === 'fight' ? predict(7) : []; if (V.now && V.ph === 'fight' && !V.now.dead) L.unshift([V.now.u, V.now.id + ':' + V.now.u.cnt]); L.length = Math.min(L.length, W0 < 170 ? 5 : 6);
    const k0 = Math.max(1, Math.round(DP * U)), P = 30 * k0, y = SAT * Z + 7 * U * DP; L.forEach(([u, key], i) => { let c = V.chips.find(q => q.key === key); if (!c) V.chips.push(c = { key, u, x: 60 * k0 + 5 * P, al: 0, s: 27 }); c.i = i; c.see = 1; });
    V.chips = V.chips.filter(c => {
      const on = c.see, k = 1 - Math.exp(-dt * 13); c.see = 0; const tx = on ? 9 * k0 + (c.i ? 6 * k0 + c.i * P : 0) : c.x - 30 * k0; c.x += (tx - c.x) * k; c.al += ((on ? 1 : 0) - c.al) * k; c.s += ((on && c.i === 0 ? 33 : 27) - c.s) * k; if (!on && c.al < .04) return false;
      const s = Math.round(c.s * k0), x = Math.round(c.x), yy = Math.round(y), n = 3 * k0, b = 2 * k0; X.globalAlpha = c.al; X.fillStyle = '#1b1826'; X.fillRect(x + n, yy, s - n * 2, s); X.fillRect(x, yy + n, s, s - n * 2); X.fillStyle = c.u.side ? '#a5432f' : '#dfe2d6'; X.fillRect(x + n, yy + b, s - n * 2, s - b * 2); X.fillRect(x + b, yy + n, s - b * 2, s - n * 2); const im = S.art(c.u, 24), q = 24 * k0; X.drawImage(im, x + (s - q >> 1), yy + (s - q >> 1), q, q); X.globalAlpha = 1; return true;
    });
  };
  /* 足もとの棒。上から HP、行動ゲージ(青、満タンで金)、敵だけ BREAK(白、細い)。敵は状態も出す */
  const bars = (s, dt) => {
    const u = s.u, w = s.n >= 80 ? 68 : s.n > 32 ? 44 : 28, bk = u.bmax ? s.n >= 80 ? 2 : 1 : 0, h = 6 + (bk ? bk + 1 : 0), x = s.x + s.n / 2 - w / 2, y = Math.min(H0 - h - (u.side ? 14 : 3), s.y + s.n + 3); s.shp += (s.hp - s.shp) * Math.min(1, dt * 6); const sh = u.st.shield ? cl(u.st.shield.hp / u.mhp) : 0;
    /* 長さは端末の画素単位。1ドット刻みだとゲージが小刻みに進んで見える */
    const line = (yy, k, hh, c) => { if (k <= 0) return; X.fillStyle = c; X.fillRect(Math.round(x * Z), Math.round(yy * Z), Math.max(1, Math.round(w * cl(k) * Z)), hh * Z); };
    rect(x - 1, y - 1, w + 2, h + 2, '#1b1826'); line(y, 1, 3, '#5b3437'); line(y, s.shp / u.mhp, 3, '#f6e7b8'); if (s.hp > 0) line(y, s.hp / u.mhp, 3, u.side ? '#d8432c' : s.hp < u.mhp * .3 ? '#e07a2c' : '#5fae58'); line(y, sh, 1, '#a8e0f0');
    line(y + 4, 1, 2, '#33405c'); line(y + 4, s.ga, 2, s.gh || s.ga > .995 ? '#ffcf4a' : '#58aef0');
    if (bk) { line(y + 7, 1, bk, u.broken ? '#c8568a' : '#3a3a48'); if (!u.broken) line(y + 7, s.brk, bk, '#f2f4f6'); }
    if (!u.side) return; const K = Object.keys(u.st).filter(k => k !== 'shield').sort((a, b) => u.st[a].n - u.st[b].n); if (!K.length) return; const k0 = Math.max(1, Math.round(DP * U)), p = 17 * k0, m = Math.max(3, Math.floor((s.n + 6) * Z / p)), n = K.length > m ? m - 1 : K.length, x0 = Math.max(k0, (s.x + s.n / 2) * Z - Math.min(m, K.length) * p / 2), yy = (y + h + 2) * Z; for (let i = 0; i < n; i++) X.drawImage(S.stIcon(K[i]), Math.round(x0 + i * p), Math.round(yy), 16 * k0, 16 * k0); if (K.length > n) { const im = digits('+' + (K.length - n), 'hit'); X.drawImage(im, Math.round(x0 + n * p), Math.round(yy + k0 * 2), im.width * k0, 13 * k0); }
  };
  const cutIn = c => {
    const k = c.t, W = CV.width, C = F.PAL[c.u.el], d = c.u.side ? -1 : 1, s = k < .16 ? ez(k / .16) : 1, o = k > .66 ? (k - .66) / .14 : 0, cy = SAT + (H0 - SAT) * .5, bh = Math.round(40 * Math.min(1, k / .1) * (1 - o)); if (bh < 1) return;
    rect(0, cy + 26 - bh / 2, W0, bh, '#1b1826'); rect(0, cy + 26 - bh / 2 - 3, W0, 2, C[2]); rect(0, cy + 26 + bh / 2 + 1, W0, 2, C[2]);
    /* 流れる線は1ドットの棒だけで描く */
    for (let i = 0; i < 22; i++) { const v = 220 + S.map.h2(i, 1, 5) * 320, x = ((S.map.h2(i, 2, 5) * W0 * 1.6 + k * v * d) % (W0 * 1.6) + W0 * 1.6) % (W0 * 1.6) - W0 * .3, y = cy + 26 - bh / 2 + 2 + S.map.h2(i, 3, 5) * (bh - 4); if (bh > 8) rect(x, y, 10 + S.map.h2(i, 4, 5) * 26, 1, C[i % 3 ? 3 : 2]); }
    const pic = S.SPR.has(c.u.id), n = H0 - SAT > 150 ? 96 : 80, x = W0 / 2 - n / 2 + d * ((1 - s) * 110 - k * 7 - o * 70); if (pic) figure(S.SPR.at(c.u.id, 'cut', Math.max(0, k - .12)), x + n / 2 - d * 6, Math.max(cy + 36, SAT + 92), { k: FIG.cut, ns: 1, al: 1 - o, flip: d < 0 }); else crest(S.live(c.u, n, performance.now() / 1000), x, cy - n / 2 - 18, { ns: 1, al: 1 - o }); text(label(c.n, 32, '#fff', 7), W / 2 - d * (1 - s) * 200 * DP + d * o * 160 * DP, (cy + 27) * Z, 1 - o);
  };
  /* 全身ドット絵1人。fx, fy 足もと、k 拡大の倍率、flip 右向き */
  const figure = (im, fx, fy, o = {}) => {
    const k = Math.max(1, Math.round(Z * (o.k || 1))) / Z, w = im.width, hh = im.height, x = Math.round(fx * Z) / Z, y = Math.round((fy - (o.up || 0)) * Z) / Z, px = (x - (o.flip ? w - S.SPR.OX : S.SPR.OX) * k) * Z, py = (y - S.SPR.OY * k) * Z, go = () => { if (!o.flip) X.drawImage(im, px, py, w * k * Z, hh * k * Z); else { X.save(); X.translate(px + w * k * Z, py); X.scale(-1, 1); X.drawImage(im, 0, 0, w * k * Z, hh * k * Z); X.restore(); } };
    X.globalAlpha = o.al == null ? 1 : o.al; if (!o.ns) { X.fillStyle = `rgba(${o.sh || '24,20,48'},.4)`; const s = 26 * k; for (let j = 0; j < 4; j++) { const q = j === 0 || j === 3 ? 4 * k : 0; X.fillRect((x - s / 2 + q) * Z, (Math.round(fy) - 2 * k + j * k) * Z, (s - q * 2) * Z, Z * k); } }
    go(); if (o.hit > 0) { X.globalCompositeOperation = 'lighter'; X.globalAlpha = o.hit * .5; go(); X.globalCompositeOperation = 'source-over'; } X.globalAlpha = 1;
  };
  const body = (s, td, now, cut, sh) => {
    const u = s.u, Q = S.SPR, d = u.side ? 1 : -1, a = s.act, o = { k: FIG.war, flip: !!u.side, sh, hit: s.hit, al: s.al * (cut && cut.u !== u ? .5 : 1) }; let x = s.x + s.n / 2, y = s.y + s.n, im, back = 1; if (s.hu > 0) s.hu -= td;
    if (s.dead) { s.act = null; im = Q.at(u.id, 'down', s.dead); back = 0; }
    else if (a) {
      a.t += td; const q = a.t - Q.DASH, S_ = Q.SEQ[a.k]; if (q < 0) { im = Q.at(u.id, 'run', a.t); back = 0; } else { im = Q.at(u.id, a.k, q); back = q < S_.at + .2 ? 0 : 1; } if (q >= S_.T) s.act = null;
    }
    else if (V.ph === 'run' || V.ph === 'win' ? V.v > .15 : s.in < 1) im = Q.at(u.id, 'run', now); else if ((V.ph === 'end' || V.ph === 'win') && V.r === 'win') im = Q.at(u.id, 'win', V.et); else if (s.hu > 0) im = Q.at(u.id, 'hurt', .27 - s.hu); else im = Q.at(u.id, s.hp < u.mhp * .3 || u.st.sleep || u.st.para ? 'weak' : 'idle', now + s.id * .4);
    const gx = a && !back ? a.tx : 0, gy = a && !back ? a.ty : 0, f = 1 - Math.exp(-td * (gx ? 26 : 13)); if (!s.dead) { s.ox += (gx - s.ox) * f; s.oy += (gy - s.oy) * f; } if (a && a.t < Q.DASH) for (const g of [.18, .36]) figure(im, x + s.ox - a.tx * g * .5, y + s.oy, { ...o, al: .28, ns: 1 });
    if (s.in < 1) x -= (1 - ez(Math.max(0, s.in))) * 120; if (!a && Math.abs(s.ox) > 6) o.up = Math.min(7, Math.abs(s.ox) * .12); figure(im, x + s.ox - d * s.kb * 4, y + s.oy, o);
  };
  const battle = {
    calm: () => false, draw: (dt, now) => {
      if (!V) return; const B = V.B, cut = V.cut; if (V.pics && V.pics.length) S.SPR.frame(...V.pics.shift()); else if (V.pre.length && !cut) { S.art(V.pre.shift(), H0 - SAT > 150 ? 96 : 80, 0); }
      if (cut) { cut.t += dt; if (cut.t >= .8) V.cut = null; } let td = cut ? 0 : dt; if (V.hs > 0 && !cut) { V.hs -= dt; td = 0; } V.T += td; const go = V.ph === 'run' || V.ph === 'win'; V.v += ((go && !V.hold ? 1 : 0) - V.v) * Math.min(1, dt * 7); if (V.ph === 'run' && V.rt > 1.05) V.v *= .86; scr += 78 * dt * V.v;
      if (V.ph === 'run' && V.wv) { V.rt += dt; const w = V.wv; if (V.rt > .8 && !w.set) { w.set = 1; for (const s of V.S.values()) if (s.u.side) V.S.delete(s.u); w.e.foes.forEach((u, i) => { const s = mkSpr(u, i); s.in = -i * .13; V.S.set(u, s); }); place(); aim(); const boss = w.e.foes.find(f => f.rank >= 2); V.call = { t: 0, a: boss ? boss.name : w.e.of > 1 ? `WAVE ${w.e.n + 1}` : V.cb.call || '', b: boss ? 'BOSS' : '' }; S.sfx(boss ? 'boss' : 'wave'); V.wn = w.e.n; V.cb.wave && V.cb.wave(w.e); } if (V.rt > (V.call && V.call.b ? 2 : 1.5)) { V.ph = 'fight'; V.wv = null; V.now = null; V.next = V.T; plan(w.post.length ? w.post : [{ k: 'gauge' }]); } }
      if (V.ph === 'fight' && !V.cut) { while (V.q.length && V.q[0].at <= V.T && !V.cut) exec(V.q.shift()); if (V.ph === 'fight' && !V.q.length && V.T >= V.next && !B.over) { const e = B.next(); if (e && e.length) plan(e); } }
      flow(td); if (V.ph === 'end' || V.ph === 'win') V.et += dt; if (V.ph === 'end') { if (V.et > .55) { const r = V.r; V.ph = r === 'win' || r === 'time' ? 'win' : 'lost'; V.now = null; V.cb.end(r); if (!V) return; } }
      for (const s of V.S.values()) if (s.in < 1) s.in = Math.min(1, s.in + dt / .45);
      const sh = SC.shade(V.key); SC.draw(X, Z, W0, H0, V.key, scr, now); if (cut) dim(.6 * Math.min(1, cut.t * 8));
      const L = [...V.S.values()].filter(s => s.al > 0).sort((a, b) => a.y + a.n + (a.mv || a.act ? 60 : 0) - b.y - b.n - (b.mv || b.act ? 60 : 0));
      for (const s of L) {
        const u = s.u; let x = s.x, y = s.y, up = 0; s.hit = Math.max(0, s.hit - td * 5); s.kb = Math.max(0, s.kb - td * 7); if (s.dead) { s.dead += td; const big = s.n >= 80, D = big ? .7 : s.pic ? .8 : .16; if (big && s.dead < D && rn() < .3) F.spray(s.x + rn() * s.n, s.y + rn() * s.n, 6, F.PAL[u.el].slice(0, 3), 80); if (s.dead > D && !s.gone) { s.gone = 1; const [p, q] = mid(s); F.spray(p, q, big ? 90 : 26, ['#9aa2b4', '#4a4f60', '#d5dae4', F.PAL[u.el][2]], big ? 150 : 90, { r: s.n * .6 }); if (big) F.add('crack', { x: p, y: q, C: F.PAL[u.el] }); } s.al = s.dead > D ? Math.max(0, 1 - (s.dead - D) * 5) : 1; }
        if (s.pic) { body(s, td, now, cut, sh); continue; }
        if (s.in < 1) x -= (1 - ez(Math.max(0, s.in))) * 120; if (V.v > .15 && !u.side) up = Math.abs(Math.sin(now * 10 + s.i)) * 3 * V.v; else if (!u.broken && !u.st.sleep && !u.st.freeze) up = Math.sin(now * 2.6 + s.id) > .2 ? 1 : 0;
        const im = S.live(u, s.n, now); if (s.mv) { const v = s.mv, k = v.t += td, far = v.tx || v.ty, m = k < .1 ? -k / .1 * .06 : k < .2 ? ez((k - .1) / .1) : k < .28 ? 1 : Math.max(0, 1 - (k - .28) / .18), q = .62; if (far) { if (k > .1 && k < .27) for (const a of [.16, .32]) crest(im, x + v.tx * q * m - v.tx * q * a, y + v.ty * .7 * m - v.ty * .7 * a, { al: .28, ns: 1, up }); x += v.tx * q * m; y += v.ty * .7 * m; if (k > .1 && k < .24) up = 6; } else { up = Math.sin(Math.min(1, k / .36) * PI) * 9; x += (u.side ? -1 : 1) * Math.sin(cl((k - .16) / .16) * PI) * 6; } if (k > .5) s.mv = null; }
        x += (u.side ? -1 : 1) * s.kb * 5; crest(im, x, y, { up, sh, hit: s.hit, al: s.al * (cut && cut.u !== u ? .5 : 1) }); if (u.broken && s.al === 1) for (let i = 0; i < 3; i++) { const a = now * 3 + i * 2.1; F.img(STAR(), s.x + s.n / 2 + Math.cos(a) * s.n * .36 - 2, s.y - 2 + Math.sin(a) * 3); }
      }
      F.run(cut ? 0 : dt); SC.fore(X, Z, W0, H0, V.key, scr, now);
      /* 棒は人物と手前の草より前。頭や草で隠れない */
      if (!cut) { for (const s of L) if (s.al === 1 && s.in >= 1 && !s.dead) bars(s, td); runPops(dt); }
      V.words = V.words.filter(w => { w.t += dt; const k = w.t, m = w.big ? 1 : .7; if (k > m) return false; text(w.L, clamp(w.x * Z, w.L.width / 2, CV.width - w.L.width / 2), (w.y - ez(cl(k * 4)) * 8) * Z, k > m - .15 ? (m - k) / .15 : 1); return true; });
      const big = V.cut; if (big) { order(dt); cutIn(big); }
      if (V.call) { const c = V.call, k = c.t += dt, m = c.b ? 1.5 : 1; if (k >= m) V.call = null; else if (c.a) { const a = k > m - .2 ? (m - k) / .2 : 1, x = CV.width / 2 + (1 - ez(cl(k * 5))) * 140 * DP, y = (SAT + (H0 - SAT) * .36) * Z; if (c.b) text(label('BOSS', 17, '#ff9a78', 5), x, y - 30 * U * DP, a); text(label(c.a, c.b ? 30 : 27, '#fff', 7), x, y, a); } }
      if (!big) order(dt);
    }
  };
  let star = null; const STAR = () => { if (star) return star; star = S.mkc(5, 5); const x = star.getContext('2d'); x.fillStyle = '#1b1826'; x.fillRect(1, 0, 3, 5); x.fillRect(0, 1, 5, 3); x.fillStyle = '#ffe27a'; x.fillRect(2, 1, 1, 3); x.fillRect(1, 2, 3, 1); return star; };
  const quit = () => { V = null; pops = []; };

  /* =====================================================================
     地図。選んだ場所へ視点が滑る
     ===================================================================== */
  const { LN, MW, MH } = S.map, cam = { x: 0, y: 0 }; let mp = null, flag = null, seenOpen = -1, fade = null; const TINT = [null, '#ffd9b0', '#c8b2dc', '#8c9cd0'];
  const mapV = {
    calm: () => mp && Math.abs(mp.dx || 0) + Math.abs(mp.dy || 0) < .2 && !fade, draw: (dt, now) => {
      const L = LN[mp.l], n = L.nd[mp.z], tx = L.x * .7 + n[0] * .3, ty = L.y - L.e - 2 + (n[1] - L.y) * .2 - (SAT + 12) / 2, k = mp.jump ? 1 : 1 - Math.exp(-dt * 4.6); mp.jump = 0; mp.dx = tx - cam.x; mp.dy = ty - cam.y; cam.x += mp.dx * k; cam.y += mp.dy * k; if (fade && (fade.k += dt * .8) >= 1) fade = null;
      const x = clamp(cam.x, W0 / 2, MW - W0 / 2), y = clamp(cam.y, H0 / 2, MH - H0 / 2), ix = Math.floor(x), iy = Math.floor(y); S.map.draw(lg, W0 + 2, H0 + 2, { x: ix + 1, y: iy + 1, open: mp.open, prog: mp.prog, tint: TINT[mp.t], fade }, now); X.drawImage(low, -Math.round((x - ix) * Z), -Math.round((y - iy) * Z), (W0 + 2) * Z, (H0 + 2) * Z);
      const gx = n[0], gy = n[1] - n[2]; if (!flag) flag = { x: gx, y: gy }; const q = mp.jump ? 1 : 1 - Math.exp(-dt * 9); flag.x += (gx - flag.x) * q; flag.y += (gy - flag.y) * q; const sx = flag.x - (ix + 1 - Math.round((W0 + 2) / 2)) - (x - ix), sy = flag.y - (iy + 1 - Math.round((H0 + 2) / 2)) - (y - iy), up = Math.sin(now * 3) > 0 ? 1 : 0; F.img(S.ico('go'), sx - 6, sy - 24 - up);
    }
  };
  const map = o => { const first = !mp; mp = { ...o, jump: first || (view !== mapV && Math.hypot(LN[o.l].x - cam.x, LN[o.l].y - cam.y) > 260) }; if (first) seenOpen = o.open; if (o.open > seenOpen) { fade = { l: o.open - 1, k: 0 }; } seenOpen = o.open; set(mapV); };

  /* =====================================================================
     冒険者・敵・装備などを置いて見せる場面。同じ鍵の物は滑って動く
     ===================================================================== */
  let sh = null, demo = null, pullQ = null; const it = new Map();
  /* items: [{key, o 冒険者か敵, n 大きさ, x 0〜1, y 0〜1, dim, shuf}] gear: [{set,slot,r}] */
  const show = c => {
    const old = sh; sh = { drift: 0, cap: 28, ...c }; if (!old || view !== showV) { it.clear(); demo = null; pullQ = null; } const seen = new Set();
    for (const q of sh.items || []) { seen.add(q.key); const p = it.get(q.key); if (!p) it.set(q.key, { ...q, k: 0 }); else { if (p.o.id !== q.o.id) { p.k = 0; demo = null; } Object.assign(p, q); } } for (const k of it.keys()) if (!seen.has(k)) it.delete(k);
    (sh.gear || []).forEach((q, i) => { const p = old && old.gear && old.gear[i]; q.hot = sh.key === (old && old.key) && p && q && p.id !== q.id && q.id ? 1 : p ? p.hot || 0 : 0; }); set(showV);
  };
  const fitN = n => { const h = H0 - SAT - 18 - sh.cap; return n <= 32 ? n : Math.max(32, Math.min(n, Math.floor(h / 8) * 8)); };
  const posOf = p => { const n = fitN(p.n), top = SAT + 18, h = H0 - top - sh.cap; return [W0 * p.x - n / 2, clamp(top + h * p.y - n / 2, top - 4, H0 - n - 6), n]; };
  /* レア度の高い紋章の後ろの光と、縁を走る光 */
  const shineBack = (o, x, y, n, now) => { if (!S.isHero(o) || o.rar < 5) return; const C = o.rar === 6 ? ['#ffffff', '#cfeef2', '#8fc4cc'] : ['#f0dcff', '#c08ae0', '#7c46b0']; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU + now * .3; for (let d = n * .5; d < n * (.66 + .07 * Math.sin(now * 2 + i * 2)); d += 2) dot(x + Math.cos(a) * d, y + Math.sin(a) * d, i % 2 ? 1 : 2, C[d > n * .62 ? 2 : i % 2]); } };
  const shineRim = (o, x, y, n, now) => { if (!S.isHero(o) || o.rar < 3) return; for (let i = 0; i < o.rar - 1; i++) { const k = (now * .45 + i * .37) % 1; if (k > .3) continue; const a = S.map.h2(i, Math.floor(now * .45 + i * .37), 6) * TAU, r = n * .4, s = Math.sin(k / .3 * PI) * 3; rect(x + Math.cos(a) * r - s, y + Math.sin(a) * r, s * 2 + 1, 1, '#fffbe0'); rect(x + Math.cos(a) * r, y + Math.sin(a) * r - s, 1, s * 2 + 1, '#fffbe0'); } };
  const showV = {
    calm: () => !demo && !pullQ && !(sh.gear || []).some(q => q && q.hot > 0) && ![...it.values()].some(p => p.k < 1 || p.shuf || Math.abs((p.cx || 0) - (p.gx || 0)) > .3), draw: (dt, now) => {
      if (sh.drift) scr += sh.drift * dt; const sd = SC.shade(sh.scene); SC.draw(X, Z, W0, H0, sh.scene, scr, now); if (sh.dim) dim(sh.dim); if (pullQ) { pullDraw(dt, now); F.run(dt); SC.fore(X, Z, W0, H0, sh.scene, scr, now); return; }
      const f = 1 - Math.exp(-dt * 11);
      for (const p of it.values()) {
        const [gx, gy, n] = posOf(p); p.gx = gx; p.gy = gy; if (p.cx == null) { p.cx = gx; p.cy = gy; } p.cx += (gx - p.cx) * f; p.cy += (gy - p.cy) * f; p.k = Math.min(1, p.k + dt * 5); p.hit = Math.max(0, (p.hit || 0) - dt * 4);
        let o = p.o; if (p.shuf) { p.shuf.t += dt; if (p.shuf.t > p.shuf.end) { p.shuf = null; p.k = .2; p.hit = 1; F.spray(p.cx + n / 2, p.cy + n / 2, 14, F.PAL.gold, 90); F.add('crack', { x: p.cx + n / 2, y: p.cy + n / 2, C: F.PAL.gold }); S.sfx('lock'); } else o = S.CHARS[Math.floor(p.shuf.t * 17 + p.x * 90) % S.CHARS.length]; }
        const k = ez(p.k), side = p.x < .5 ? -1 : 1; let x = p.cx + (1 - k) * 34 * side, y = p.cy, up = Math.sin(now * 2.2 + p.x * 9) * 1.5, im = p.shuf ? S.art(o, 32) : S.live(o, n, now); if (demo && demo.key === p.key) { [x, y, up] = demoAct(p, x, y, n, dt); }
        const cx = x + n / 2, cy = y + n / 2; if (!p.shuf && n >= 64 && S.SPR.has(o.id)) { const dm = demo && demo.key === p.key, K = dm ? FIG.demo : FIG.show; let im; if (dm) { const A = ['sk', 'sk', 'ult'][demo.i], q = demo.t % demo.T - demo.c + S.SPR.SEQ[A].at; im = q > 0 && q < S.SPR.SEQ[A].T ? S.SPR.at(o.id, A, q) : S.SPR.at(o.id, 'idle', now); } else im = S.SPR.at(o.id, 'idle', now); figure(im, dm ? demo.fx : cx - 6, dm ? p.gy + n / 2 + 26 : Math.max(Math.min(H0 - sh.cap - 7, cy + 28 * K), Math.min(H0 - sh.cap + 2, SAT + 56 * K)), { k: K, al: k * (p.dim ? .45 : 1), sh: sd, hit: p.hit }); continue; }
        if (!p.off) shineBack(o, cx, cy - up, n, now); crest(im, x, y, { up, al: k * (p.dim ? .45 : 1), sh: sd, hit: p.hit, sc: n / im.width }); if (!p.off && !p.dim) shineRim(o, cx, cy - up, n, now); if (p.sel) { const b = Math.sin(now * 5) > 0 ? 1 : 0; for (let i = 0; i < 4; i++) rect(cx - 4 + i, y - 9 - b + i, 9 - i * 2, 1, '#ffd25a'); }
      }
      if (sh.gear && !demo) { const h = [...it.values()][0]; if (h) sh.gear.forEach((q, i) => { const n = fitN(h.n), s = h.x < .5 ? 1 : -1, x = s > 0 ? h.cx + n + 6 + (i === 1 ? 6 : 0) : h.cx - 40 - (i === 1 ? 6 : 0), y = h.cy + n / 2 - 52 + i * 36; q.hot = Math.max(0, (q.hot || 0) - dt * 2.2); const o = q.hot; rect(x, y + 2, 34, 30, '#1b1826'); rect(x + 2, y, 30, 34, '#1b1826'); rect(x + 2, y + 2, 30, 30, sh.slot === i ? '#e0a32a' : o > 0 ? '#f0cf74' : '#59656e'); if (!q.set) return; rect(x + 2, y + 29, 30, 3, S.RCOL[q.r]); X.drawImage(S.gearArt(q.set, i), Math.round((x + 1) * Z), Math.round((y + 1 - o * o * 16) * Z), 32 * Z, 32 * Z); if (o > .9) F.spray(x + 17, y + 17, 4, F.PAL.gold, 70); }); }
      if (sh.ring) ring(F.PAL.light, .5 + Math.sin(now * .8) * .5, now); if (sh.extra) sh.extra(dt, now, { X, Z, W0, H0, SAT }); F.run(dt); SC.fore(X, Z, W0, H0, sh.scene, scr, now); runPops(dt);
    }
  };
  /* 技の実演。左に的を置いて繰り返し撃つ */
  const DUMMY = () => ({ ...S.FOES.a3, id: 'a3', foe: 1 });
  const demoAct = (p, x, y, n, dt) => {
    const d = demo, seq = S.SPR.has(d.u.id) && S.SPR.SEQ[d.i === 2 ? 'ult' : 'sk'], c = d.c = seq ? seq.at + .25 : .4, T = d.T = (d.i === 2 ? 2.3 : 1.7) + c - .4, m = 40, tx = W0 * .1, ty = p.gy + n / 2 - m / 2 + 4; d.t += dt; const ph = d.t % T; if (ph < d.pr) d.f = 0; d.pr = ph; const foe = d.u.sk[d.i].cl.some(o => 'e1 el er ea'.includes(o.t)); x += Math.min(1, d.t * 4) * W0 * .16; if (foe) { crest(S.art(DUMMY(), m), tx - d.kb * 5, ty, { hit: d.hit }); } d.hit = Math.max(0, d.hit - dt * 5); d.kb = Math.max(0, d.kb - dt * 7);
    const pic = S.SPR.has(d.u.id), me = pic ? [d.fx = tx + m / 2 + (foe ? 52 : 60), p.gy + n / 2] : [x + n / 2, y + n / 2], at = [tx + m / 2, ty + m / 2], mel = foe && 'wa kn as'.includes(d.u.cls), q = ph < .3 ? 0 : ph < .42 ? ez((ph - .3) / .12) : Math.max(0, 1 - (ph - .5) / .22); let up = 0; if (mel) x -= q * W0 * .22; else up = Math.sin(cl((ph - .18) / .4) * PI) * 9;
    if (ph > c && !d.f) { d.f = 1; cast(d.u, d.i, me, foe ? [at] : [], [me], -1, d.i === 2); S.sfx(d.i === 2 ? 'ult' : 'cast', { el: d.u.el }); }
    if (foe) { const o = d.u.sk[d.i].cl.find(z => z.k === 'dmg'), w = S.view(d.u), N = o ? Math.min(8, o.x) : 0; if (o && d.f && d.f <= N && ph > c + .16 + d.f * .08) { d.f++; d.hit = d.kb = 1; const cr = rn() * 100 < w.crt; pop(at[0] + (rn() - .5) * 14, at[1] - 16 + (d.f % 3) * 6, S.num((d.u.type === 'm' ? w.int : w.atk) * o.v / 100 * .5 * (.94 + rn() * .12) * (cr ? w.crd / 100 : 1)), cr ? 'crit' : 'hit'); F.spray(...at, 9, F.PAL[d.u.el].slice(0, 3)); S.sfx('hit', { u: d.u, side: 1, x: d.f }); } }
    return [x, y, up];
  };
  const play = (key, u, i) => { demo = u ? { key, u, i, t: 0, pr: 0, f: 0, hit: 0, kb: 0 } : null; pops = []; F.clear(); run(); };
  /* 育成や装備の反応。大きな紋章に重ねる */
  const react = (k, C = 'gold', key) => { const p = key ? it.get(key) : [...it.values()][0]; if (!p || p.cx == null) return; const n = fitN(p.n), x = p.cx + n / 2, y = p.cy + n / 2; p.hit = 1; F.add(k, { x, y: y + (k === 'aura' || k === 'rise' ? n * .22 : 0), C: F.PAL[C] }); F.spray(x, y, 22, F.PAL[C], 120, { r: n * .5 }); };

  /* ---------- 召喚。環に光が集まり、紋章が1つずつ降りる ---------- */
  const pull = (R, end, each) => { const at = []; let a = 1; for (const r of R) { at.push(a); const q = S.CMAP[r.id].rar; a += q >= 4 || r.lim ? 1.25 : R.length === 1 ? .9 : .34; } const top = Math.max(...R.map(r => S.CMAP[r.id].rar)); pullQ = { R, at, end, each, t: 0, T: a + .25, i: -1, top }; F.clear(); S.sfx('gate'); run(); };
  const ring = (C, o, now) => {
    const cx = W0 / 2, cy = SAT + (H0 - SAT) * .52, R = Math.min(62, (H0 - SAT) * .36);
    for (let i = 0; i < 48; i++) { const a = i / 48 * TAU + now * .5, k = i / 48 < o; dot(cx + Math.cos(a) * R, cy + 6 + Math.sin(a) * R * .9, i % 4 ? 2 : 4, k ? C[i % 2 ? 1 : 2] : '#3c5658'); } for (let i = 0; i < 24; i++) { const a = -i / 24 * TAU - now * .8; dot(cx + Math.cos(a) * R * .74, cy + 6 + Math.sin(a) * R * .66, 2, i / 24 < o ? C[0] : '#3c5658'); } return [cx, cy, R];
  };
  const pullDraw = (dt, now) => {
    const p = pullQ, t = p.t += dt, C = F.PAL[p.top >= 6 ? 'ice' : p.top === 5 ? 'dark' : p.top === 4 ? 'blood' : p.top === 3 ? 'gold' : 'light'], o = cl(t / .9), [cx, cy, R] = ring(C, o, now);
    if (t < 1.02) for (let i = 0; i < 30; i++) { const q = (t * 1.5 + S.map.h2(i, 1, 8)) % 1, a = S.map.h2(i, 2, 8) * TAU + q * 2, r = (1 - q) * R * 1.7 * o; dot(cx + Math.cos(a) * r, cy + 6 + Math.sin(a) * r * .9, q > .6 ? 1 : 2, C[i % 3]); }
    let n = -1; p.at.forEach((a, i) => { if (t >= a) n = i; }); if (n >= 0) {
      const r = p.R[n], c = S.CMAP[r.id], hi = c.rar >= 4 || r.lim, k = t - p.at[n], N = hi && H0 - SAT > 140 ? 96 : 64, q = ez(cl(k / .16)), im = hi ? S.live(c, N, now) : S.art(c, N);
      if (n !== p.i) { p.i = n; p.each && p.each(n); const P = F.PAL[hi ? (c.rar >= 6 ? 'ice' : c.rar === 5 ? 'dark' : c.rar === 4 ? 'blood' : 'gold') : c.el]; F.add('crack', { x: cx, y: cy, C: P }); F.spray(cx, cy, hi ? 46 : 14, P, hi ? 170 : 110); if (hi) { F.add('light', { x: cx, y: cy + 20, C: P, l: 1.5 }); F.add('rays', { x: cx, y: cy, C: P, l: 1.7 }); } S.sfx(hi ? 'rare' : 'drop', { n: c.rar }); }
      if (hi) shineBack({ ...c, rar: Math.max(5, c.rar) }, cx, cy, N, now); crest(im, cx - N / 2, cy - N / 2 - (1 - q) * 50, { ns: 1, al: q }); shineRim(c, cx, cy, N, now); text(label(c.name, hi ? 27 : 20, '#fff', 6), CV.width / 2, Math.min(H0 - 12, cy + N / 2 + 9) * Z, q); if (r.lim) text(label('限定', 14, '#ffe27a', 4), CV.width / 2, (cy - N / 2 - 8) * Z, q);
    }
    if (t > p.T) { const f = p.end; pullQ = null; f(); }
  };
  S.stage = { mount, size, pause, start, hold: v => { if (V) V.hold = v; }, stop: quit, map, show, play, react, pull, get fighting() { return !!V; }, get time() { return V ? V.T : 0; }, get wave() { return V ? V.wn : 0; }, get demo() { return demo; }, get spr() { return V && [...V.S.values()]; }, shuffle: (keys, d) => { keys.forEach((k, i) => { const p = it.get(k); if (p) p.shuf = { t: 0, end: d + i * .16 }; }); run(); }, label, text, get geo() { return { W0, H0, Z, DP, SAT, U }; } };
})();
