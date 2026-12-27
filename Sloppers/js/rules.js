/* 計算のきまり。強さ、装備、召喚、限界突破、ボード、経験値、敵の強さ。画面にも戦いにも依存しない */
(function (G) {
  'use strict';
  const SL = G.SL, D = SL.D, R = SL.R = {}, floor = Math.floor, min = Math.min, max = Math.max, pow = Math.pow;
  R.MAXLV = 9999; R.BAG = 300; R.BASE = 20;
  const g1 = R.g = l => 1 + l / 20;
  R.lvG = l => pow(g1(l - 1), 2.75);
  const bend = l => { const v = max(0, Math.log(g1(l - 1)) - 2.8); return pow(g1(l - 1), 3.6) * Math.exp(0.28 * v * v); };
  R.unit = l => R.BASE * bend(l);            /* 適正レベル l での攻撃力の目安 */
  /* 乱数。安全な乱数を元にした速い数列 */
  const seedOf = () => { try { const a = new Uint32Array(4); (G.crypto || {}).getRandomValues(a); return a; } catch (e) { return [Date.now(), 77, 991, 3]; } };
  let q = seedOf(); R.rnd = () => { let t = q[3]; let s = q[0]; q[3] = q[2]; q[2] = q[1]; q[1] = s; t ^= t << 11; t ^= t >>> 8; q[0] = t ^ s ^ (s >>> 19); return (q[0] >>> 0) / 4294967296; };
  const rnd = () => R.rnd(), pick = R.pick = L => L[floor(rnd() * L.length)];
  const weigh = R.weigh = (W, u) => { let t = 0; for (const w of W) t += w; u = (u === undefined ? rnd() : u) * t; for (let i = 0; i < W.length; i++) { u -= W[i]; if (u < 0) return i; } return W.length - 1; };
  R.many = m => { const n = floor(m); return n + (rnd() < m - n ? 1 : 0); };

  /* 新しい記録 */
  R.fresh = () => ({ v: 1, t: Date.now(), born: Date.now(), land: 'sougen', seat: 4, heroes: { rolf: R.newHero() }, party: ['rolf'], items: {}, nid: 1, money: 0, stone: 100, scrap: 0, pearl: 0, draws: 0, sure: 0, foes: {}, area: {}, gear: {}, ex: 0, stat: { kills: 0, boss: 0, play: 0, wipe: 0, brk: 0, best: 0, items: 0, broke: 0, away: 0 }, opt: { bgm: 0.35, se: 0.45, dis: -1, sort: 'pow', map: 1 }, done: {} });
  R.newHero = () => ({ l: 1, x: 0, b: 0, k: 0, ex: 0, aw: 0, s: [0, 0, 0], n: 1, bd: { n: 1, f: [0], c: {} }, bs: {}, bm: [{}, {}, {}], eq: { w: 0, a: 0, c: 0 } });

  /* 段数とレベル上限 */
  const capCache = {};
  R.cap = (r, b) => { const k = r * 100 + b; if (capCache[k]) return capCache[k]; const q = D.rar[r]; let v = b >= q.step ? R.MAXLV : q.cap0 * pow(R.MAXLV / q.cap0, b / q.step); if (b < q.step) { const u = pow(10, max(1, floor(Math.log10(v)) - 1)); v = Math.round(v / u) * u; } return capCache[k] = v; };
  R.kakeNeed = (r, b) => Math.ceil(D.rar[r].cost * pow(D.rar[r].up, b));
  R.need = l => floor((4 + 0.24 * l) * 10 * pow(g1(l), 2));  /* 次のレベルまでの経験値 */
  R.xpOf = l => 10 * pow(g1(l), 2);
  R.points = l => 2 * (l - 1) + floor(l * l / 500);           /* ボードに使える点の合計 */
  /* 技の段。使った回数で上がる */
  R.skillMax = 200; R.skillUse = lv => (lv - 1) * (3 * (lv - 1) + 9) / 1; /* 段 lv に届くまでの回数 */
  R.skillLv = u => { let a = 1, b = R.skillMax; while (a < b) { const m = (a + b + 1) >> 1; if (R.skillUse(m) <= u) a = m; else b = m - 1; } return a; };
  R.nodeLv = [10, 30, 70];

  /* 節目やボードの書き方を技へ当てはめる。p20:威力+20% q12:威力が1.12倍 ct1:CT-1秒 ct3%:CTが0.97倍 n1:回数+1 b1:盾+1 cr10:会心率+10% d2:時間+2秒 v10:効果+10% c20:成功率+20% r15:広さ x10:回復や障壁が1.1倍 xb30 */
  R.applyMod = (sk, code, times) => {
    const m = /^([a-z]+)(\d+)(%?)$/.exec(code); if (!m) return; const k = m[1], v = +m[2], t = times || 1;
    if (k === 'ct') { if (m[3]) sk.ctm *= pow(1 - v / 100, t); else sk.ct -= v * t; return; }
    for (const e of sk.fx) {
      const hit = e.k === 'hit';
      if (hit && k === 'p') e.p += v / 100 * t; else if (hit && k === 'q') e.p *= 1 + v / 100 * t; else if (hit && k === 'n') e.n = (e.n || 1) + v * t; else if (hit && k === 'b') e.b = (e.b || 0) + v * t; else if (hit && k === 'cr') e.cr = (e.cr || 0) + v / 100 * t; else if (hit && k === 'xb') e.xb = (e.xb || 0) + v / 100 * t;
      else if (k === 'r' && e.r) e.r = e.r + v * t; else if (k === 'd' && e.d && !hit) e.d += v * t; else if (k === 'c' && e.c) e.c = min(1, e.c + v / 100 * t);
      else if (k === 'v' && !hit) { if (e.k === 'heal' || e.k === 'bar' || e.k === 'regen') e.p += v / 100 * t; else if (e.k === 'up' || e.k === 'down') e.v += v / 100 * t; }
      else if (k === 'x' && !hit) { if (e.k === 'heal' || e.k === 'bar' || e.k === 'regen') e.p *= 1 + v / 100 * t; else if (e.k === 'up' || e.k === 'down') e.v *= 1 + v / 250 * t; else if (e.k === 'cool') e.v *= 1 + v / 250 * t; }
    }
  };
  R.skill = (id, i, h) => {
    const s = D.heroes[id].s[i], lv = R.skillLv(h.s[i]), sk = { n: s[0], i, lv, ct: s[1], ctm: 1, fx: s[2].map(e => Object.assign({}, e)) };
    for (const e of sk.fx) { if (e.k === 'hit' || e.k === 'heal' || e.k === 'bar' || e.k === 'regen') e.p *= 1 + 0.015 * (lv - 1); }
    s[3].split(' ').forEach((c, n) => { if (lv >= R.nodeLv[n]) R.applyMod(sk, c); });
    for (const c in h.bm[i]) R.applyMod(sk, c, h.bm[i][c]);
    sk.ct = max(s[1] * 0.4, sk.ct * max(0.6, sk.ctm)); return sk;
  };
  R.hasHit = (id, i) => D.heroes[id].s[i][2].some(e => e.k === 'hit');

  /* ---- ボード ---- */
  const HEX = []; { HEX.push([0, 0, 0]); const dir = [[1, 0], [0, 1], [-1, 1], [-1, 0], [0, -1], [1, -1]]; for (let r = 1; r <= 4; r++) { let a = 0, b = -r; for (let d = 0; d < 6; d++) for (let i = 0; i < r; i++) { HEX.push([a, b, r, d, i]); a += dir[d][0]; b += dir[d][1]; } } }
  R.HEX = HEX; const NEAR = HEX.map(p => { const L = []; HEX.forEach((o, i) => { const x = o[0] - p[0], y = o[1] - p[1]; if ((x || y) && max(Math.abs(x), Math.abs(y), Math.abs(x + y)) === 1) L.push(i); }); return L; }); R.NEAR = NEAR;
  const hs = (a, b, c) => { let h = Math.imul(a, 374761393) ^ Math.imul(b, 668265263) ^ Math.imul(c, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const boardCache = {};
  /* ボードの中身。冒険者と枚数で決まる。[種類, 中身, 値, 点, 端材] 種類: s小 m中 b大 */
  R.board = (id, n) => {
    const key = id + n; if (boardCache[key]) return boardCache[key]; const hi = D.HERO.indexOf(id) + 1, H = D.heroes[id], main = H.t === 'm' ? 'int' : H.w.def > 1.5 ? 'def' : 'atk', bag = [main, main, main, 'hp', 'hp', 'hp', 'def', 'def', 'res', 'res', 'spd', main === 'int' ? 'atk' : 'int'];
    const flip = floor(hs(hi, n, 1) * 2), used = [];
    const L = HEX.map((p, i) => {
      if (!i) return ['o', '', 0, 0, 0]; const [, , r, d, k] = p, big = r === 4 && k === 0 && d % 2 === flip, mid = r === 4 && k === 0 && d % 2 !== flip || r === 2 && k === 0 || r === 3 && k === 1 && d % 2 === flip;
      if (big) { const s = (d - flip) / 2, hit = R.hasHit(id, s), dur = D.heroes[id].s[s][2].some(e => e.d), T = hit ? [['q12', 'ct3%'], ['q12', 'b1'], ['q12', 'cr4'], ['ct3%', 'b1']] : dur ? [['x10', 'ct3%'], ['x10', 'd1'], ['ct3%', 'd1']] : [['x10', 'ct3%'], ['x10', 'v15']]; return ['b', [s, T[floor(hs(hi, n * 7 + s, 5) * T.length)]], 0, 4 * n, 20 * n]; }
      if (mid) { let j = floor(hs(hi, n * 61 + i, 3) * D.boardMid.length); while (used.includes(j)) j = (j + 1) % D.boardMid.length; used.push(j); if (used.length >= D.boardMid.length) used.length = 0; return ['m', D.boardMid[j][0], D.boardMid[j][1], 2 * n, 5 * n]; }
      const s = bag[floor(hs(hi, n * 61 + i, 7) * bag.length)]; return ['s', s, s === 'spd' ? 0.25 : 1.2, n, 0];
    });
    const ks = Object.keys(boardCache); if (ks.length > 40) delete boardCache[ks[0]]; return boardCache[key] = L;
  };
  R.left = (id, h) => { const n = h.bd.n, B = R.board(id, n); let t = 81 * n * (n - 1) / 2; for (const i of h.bd.f) t += B[i][3]; return R.points(h.l) - t; };
  R.canOpen = (h, i) => !h.bd.f.includes(i) && NEAR[i].some(j => h.bd.f.includes(j));
  const addBig = (h, cell, c, sg) => { const [s, opt] = cell[1], k = opt[c], m = h.bm[s]; m[k] = (m[k] || 0) + sg; if (!m[k]) delete m[k]; };
  R.open = (S, id, i, choice) => {
    const h = S.heroes[id], B = R.board(id, h.bd.n), c = B[i]; if (!c || !R.canOpen(h, i) || R.left(id, h) < c[3] || S.scrap < c[4]) return false; if (c[0] === 'b' && choice !== 0 && choice !== 1) return false;
    S.scrap -= c[4]; h.bd.f.push(i); if (c[0] === 'b') { h.bd.c[i] = choice; addBig(h, c, choice, 1); } else h.bs[c[1]] = (h.bs[c[1]] || 0) + c[2];
    return true;
  };
  R.swapBig = (S, id, i) => { const h = S.heroes[id], c = R.board(id, h.bd.n)[i]; if (c[0] !== 'b' || !h.bd.f.includes(i)) return false; const o = h.bd.c[i]; addBig(h, c, o, -1); addBig(h, c, 1 - o, 1); h.bd.c[i] = 1 - o; return true; };
  R.nextBoard = (S, id) => { const h = S.heroes[id]; if (h.bd.f.length < 61) return false; h.bd = { n: h.bd.n + 1, f: [0], c: {} }; return true; };
  /* 開けられる小・中の升を、中心に近い順にまとめて開ける。大きな升は選ぶ必要があるので残す */
  R.openAll = (S, id) => { const h = S.heroes[id]; let n = 0, go = true; while (go) { go = false; for (let i = 1; i < 61; i++) { const c = R.board(id, h.bd.n)[i]; if (c[0] !== 'b' && R.canOpen(h, i) && R.open(S, id, i)) { n++; go = true; } } } return n; };
  R.canAny = (S, id) => { const h = S.heroes[id]; if (h.bd.f.length >= 61) return true; const B = R.board(id, h.bd.n), p = R.left(id, h); if (p < h.bd.n) return false; for (let i = 1; i < 61; i++) if (B[i][3] <= p && B[i][4] <= S.scrap && R.canOpen(h, i)) return true; return false; };

  /* ---- 装備 ---- */
  const FR = R.FR = [0.5, 0.65, 0.85, 1.1, 1.4, 1.8, 2.4], WR = [52, 27, 13, 5.5, 1.9, 0.5, 0.1];
  R.itemStats = it => {
    if (it.$) return it.$; const m = R.lvG(it.l) * FR[it.r], o = { atk: 0, int: 0, hp: 0, def: 0, res: 0 }, A = D.ARMS[it.t];
    if (A) { o[A.t === 'm' ? 'int' : 'atk'] = 20 * m; o[A.t === 'm' ? 'atk' : 'int'] = 9 * m; } else { const q = (D.ARMOR[it.t] || D.ACC[it.t]).st; for (const k in q) o[k] = q[k] * (k === 'hp' ? 70 : k === 'def' || k === 'res' ? 9 : 14) * m; }
    Object.defineProperty(it, '$', { value: o, enumerable: false, writable: true }); return o;
  };
  R.makeItem = (S, reg, lv, r, type) => {
    const t = type || (() => { const u = rnd(); return u < 0.42 ? pick(D.ARMK) : u < 0.71 ? pick(Object.keys(D.ARMOR)) : pick(Object.keys(D.ACC)); })(), sl = D.slotOf(t), pool = D.AFF.filter(a => a[5].includes(sl)), a = [];
    for (let i = 0; i < r; i++) { const j = floor(rnd() * pool.length), f = pool.splice(j, 1)[0], lo = f[1] + f[3] * r, hi = f[2] + f[4] * r; a.push([f[0], Math.round((lo + (hi - lo) * pow(rnd(), 1.25)) * 10) / 10]); }
    return { id: S.nid++, t, g: reg, l: lv, r, a, k: 0 };
  };
  R.itemName = it => D.names[it.g][D.TYPES.indexOf(it.t)];
  R.rollRar = (luck, floorR) => { const W = WR.map((w, i) => i < (floorR || 0) ? 0 : w * (i >= 2 ? luck || 1 : 1)); return weigh(W); };
  R.scrapOf = it => [1, 2, 5, 12, 30, 80, 250][it.r];
  R.ownerOf = (S, id) => { for (const h in S.heroes) { const e = S.heroes[h].eq; if (e.w === id || e.a === id || e.c === id) return h; } return ''; };
  /* 今より強いか。持っている冒険者のだれか一人でも戦力が上がれば残す */
  R.better = (S, it) => { const sl = D.slotOf(it.t); for (const id in S.heroes) { const h = S.heroes[id], cur = S.items[h.eq[sl]]; if (cur && cur.l >= it.l && cur.r >= it.r + 2) continue; if (R.stat(S, id, { [sl]: it }).pow > R.stat(S, id).pow * 1.001) return true; } return false; };
  /* 拾った装備を受け取る。設定レア度以下はそのまま自動分解。返り値: 'keep' 'break' */
  R.take = (S, it) => {
    S.stat.items++; const gk = it.g + it.t; if (!(S.gear[gk] > it.r)) S.gear[gk] = it.r + 1;
    if (it.r <= S.opt.dis) { S.scrap += R.scrapOf(it); S.stat.broke++; return 'break'; }
    S.items[it.id] = it; R.trim(S); return S.items[it.id] ? 'keep' : 'break';
  };
  R.trim = S => { const ks = Object.keys(S.items); let over = ks.length - R.BAG; if (over <= 0) return; const L = ks.map(k => S.items[k]).filter(i => !i.k && !R.ownerOf(S, i.id)).sort((a, b) => R.worth(a) - R.worth(b)); while (over-- > 0 && L.length) { const i = L.shift(); S.scrap += R.scrapOf(i); S.stat.broke++; delete S.items[i.id]; } };
  R.worth = it => { const s = R.itemStats(it); return (s.atk + s.int + s.hp / 5 + s.def + s.res) * (1 + it.a.reduce((t, a) => t + a[1] / (D.affOf[a[0]][2] + D.affOf[a[0]][4] * 3), 0) * 0.12); };
  R.breakItems = (S, ids) => { let n = 0, sc = 0; for (const id of ids) { const it = S.items[id]; if (!it || it.k || R.ownerOf(S, it.id)) continue; sc += R.scrapOf(it); n++; delete S.items[id]; } S.scrap += sc; S.stat.broke += n; return [n, sc]; };
  R.equip = (S, hid, iid) => { const it = S.items[iid]; if (!it) return false; const sl = D.slotOf(it.t), o = R.ownerOf(S, iid), h = S.heroes[hid]; if (o === hid) { h.eq[sl] = 0; return true; } if (o) S.heroes[o].eq[sl] = h.eq[sl]; h.eq[sl] = iid; return true; };
  /* おまかせ。編成の並び順に、いちばん戦力が上がる物を配る */
  R.auto = (S, ids) => {
    const L = ids.filter(i => S.heroes[i]), used = {}; for (const id in S.heroes) if (!L.includes(id)) { const e = S.heroes[id].eq; if (!S.party.includes(id)) continue; for (const k in e) if (e[k]) used[e[k]] = 1; }
    const by = { w: [], a: [], c: [] }; for (const k in S.items) by[D.slotOf(S.items[k].t)].push(S.items[k]); let ch = 0;
    for (const id of L) { const h = S.heroes[id], pickd = {}; for (const sl of ['w', 'a', 'c']) { let b = null, bp = -1; for (const it of by[sl]) { if (used[it.id]) continue; const p = R.stat(S, id, Object.assign({}, pickd, { [sl]: it })).pow; if (p > bp) { bp = p; b = it; } } if (b) { used[b.id] = 1; pickd[sl] = b; if (h.eq[sl] !== b.id) ch++; } } for (const o in S.heroes) for (const sl in pickd) if (o !== id && S.heroes[o].eq[sl] === pickd[sl].id) S.heroes[o].eq[sl] = 0; for (const sl in pickd) h.eq[sl] = pickd[sl].id; }
    return ch;
  };

  /* ---- 強さ ---- */
  R.lb = (r, b) => D.rar[r].mul * pow(D.rar[r].grow, b);
  R.pasMul = h => 1 + 0.04 * h.b; R.exMul = h => 1 + 0.1 * (h.ex - 1);
  /* 仲間全員に効く受け身の合計 */
  R.aura = (S, party) => { const o = {}; for (const id of party) { const H = D.heroes[id], h = S.heroes[id]; for (const p of H.p) if (p[1] === 'always') for (const e of p[2]) if (e.to === 'team') o[e.s] = (o[e.s] || 0) + e.v * R.pasMul(h); } return o; };
  R.stat = (S, id, swap, aura) => {
    const H = D.heroes[id], h = S.heroes[id], w = H.w, m = R.lvG(h.l) * R.lb(H.r, h.b), bs = h.bs, P = {}, F = { hp: 110 * w.hp * m, atk: 20 * w.atk * m, def: 12 * w.def * m, int: 20 * w.int * m, res: 12 * w.res * m };
    for (const k in bs) P[k] = bs[k] / 100;
    let arm = 'bare'; for (const sl of ['w', 'a', 'c']) { const it = swap && swap[sl] !== undefined ? swap[sl] : S.items[h.eq[sl]]; if (!it) continue; if (sl === 'w') arm = it.t; const s = R.itemStats(it); for (const k in s) if (s[k]) F[k] += s[k]; for (const a of it.a) P[a[0]] = (P[a[0]] || 0) + a[1] / 100; }
    const pm = R.pasMul(h); for (const p of H.p) if (p[1] === 'always') for (const e of p[2]) if (!e.to) P[e.s] = (P[e.s] || 0) + e.v * pm;
    if (h.ex) { const u = 0.2 + 0.04 * (h.ex - 1); P.hp = (P.hp || 0) + u; P.atk = (P.atk || 0) + u; P.int = (P.int || 0) + u; P.def = (P.def || 0) + u; P.res = (P.res || 0) + u; }
    if (h.aw) { const u = 0.05 * h.aw; P.hp = (P.hp || 0) + u; P.atk = (P.atk || 0) + u; P.int = (P.int || 0) + u; P.def = (P.def || 0) + u; P.res = (P.res || 0) + u; }
    if (aura) for (const k in aura) P[k] = (P[k] || 0) + aura[k];
    const o = { arm, r: H.r }; for (const k of ['hp', 'atk', 'def', 'int', 'res']) o[k] = F[k] * (1 + (P[k] || 0));
    o.spd = w.spd * (1 + (P.spd || 0)); o.avd = min(0.6, w.avd + (P.avd || 0)); o.crt = min(0.9, w.crt + (P.crt || 0)); o.crd = 0.5 + (P.crd || 0);
    for (const k of ['dmg', 'cut', 'brk', 'heal', 'skl', 'nrm', 'weak', 'bbrk', 'ail', 'ls', 'cdr', 'luck', 'vsail', 'solo']) o[k] = P[k] || 0;
    o.cut = min(0.75, o.cut); o.cdr = min(0.5, o.cdr); o.ls = min(0.5, o.ls);
    const main = H.t === 'm' ? o.int : H.w.def > 1.5 ? o.def * 1.3 + o.atk * 0.3 : o.atk;
    const hasHeal = H.role === 'heal' || H.s.some(s => s[2].some(e => e.k === 'heal' || e.k === 'regen'));
    const off = main / 20 * (1 + o.crt * o.crd) * pow(o.spd / 100, 0.8) * (1 + o.dmg + o.skl * 0.6 + o.nrm * 0.25 + o.weak * 0.4 + o.bbrk * 0.25 + o.brk * 0.12 + (hasHeal ? o.heal * 0.7 : o.heal * 0.03) + o.vsail * 0.4 + o.ail * 0.15 + o.cdr * 0.8 + o.ls * 1.2);
    const dur = (o.hp / 110 * 0.5 + (o.def + o.res) / 24 * 0.5) / (1 - o.cut) / (1 - o.avd * 0.8);
    o.pow = 100 * Math.sqrt(off * dur) * (h.ex ? 1.12 + 0.02 * h.ex : 1) * (1 + 0.004 * (R.skillLv(h.s[0]) + R.skillLv(h.s[1]) + R.skillLv(h.s[2]) - 3)); return o;
  };
  R.partyPow = (S, party) => { let t = 0; for (const id of party || S.party) t += R.stat(S, id).pow; return t; };
  R.topLv = S => { let v = 1; for (const id in S.heroes) v = max(v, S.heroes[id].l); return v; };
  /* 編成枠。いちばん高いLvで決まる。seat は、前の版で開いていた枠を減らさないための控え */
  R.seats = S => { const v = R.topLv(S); return max(S.seat || 4, 4 + D.SEATS.filter(n => v >= n).length); };
  R.nextSeat = S => D.SEATS[R.seats(S) - 4] || 0;

  /* ---- 敵 ---- */
  R.nref = l => l < 4 ? 1.4 : l < 8 ? 2.4 : 4 + D.SEATS.filter(v => v <= l).length;
  R.reqPow = l => 100 * bend(l) * R.nref(l) * 1.06;   /* Lv l の敵と釣り合う戦力 */
  /* 敵のレベル。編成の戦力と釣り合う所に、いつでも合わせる */
  R.lvOf = p => { let a = 1, b = R.MAXLV; while (a < b) { const m = (a + b + 1) >> 1; if (R.reqPow(m) <= p) a = m; else b = m - 1; } return a; };
  R.foeLv = (S, party) => R.lvOf(R.partyPow(S, party));
  /* 敵の体力と攻撃の補正。[レベル, 体力, 攻撃, ボスの体力, ボスの攻撃] 味方の技や会心の伸びに合わせて模擬計算で決めた */
  R.curve = [[1, 0.77, 1.3, 0.8, 1], [10, 0.78, 1.9, 0.6, 1.1], [30, 0.87, 2, 1, 0.85], [80, 0.95, 2.2, 0.8, 0.55], [200, 1.4, 2.4, 1.25, 0.78], [450, 1.75, 2.5, 1.9, 0.68], [900, 2.9, 2.8, 3.4, 0.85], [1600, 3.7, 2.5, 5.4, 0.6], [2700, 5, 3, 7, 0.95], [4200, 10.5, 3.3, 24, 1.9], [6300, 18, 3.4, 48, 1.6], [9000, 31, 3.5, 72, 2]];
  const curve = (l, k) => { const C = R.curve; let i = 1; while (i < C.length - 1 && l > C[i][0]) i++; const a = C[i - 1], b = C[i], u = max(0, Math.log(max(1, l) / a[0]) / Math.log(b[0] / a[0])); return a[k] * pow(b[k] / a[k], u); };
  R.foe = (id, l, kind) => { const F = D.foes[id], cb = kind ? 2 : 0, A = R.unit(l) * curve(l, 2 + cb), Hu = R.unit(l) * curve(l, 1 + cb), U = R.unit(l), w = F.w, n = R.nref(l), hpk = kind === 'boss' ? 14 * n + 15 * n * n : kind === 'gate' ? 9 * n + 9 * n * n : 0.9 + 0.75 * n + 0.38 * n * n, ak = kind === 'boss' ? 1.7 : kind === 'gate' ? 1.5 : 1.15; return { hp: Hu * w.hp * hpk, atk: A * w.atk * ak, int: A * w.atk * ak, def: U * 0.6 * w.def, res: U * 0.6 * w.res, spd: F.spd, avd: 0.02, crt: 0.05, crd: 0.5, g: kind ? F.g : F.g * 1.15 }; };
  R.groupSize = l => { const n = R.nref(l); return 1 + n * 0.46; };
  /* 群れの代わりに主が出る割合。平均すると、敵をおよそ90体倒すごとに一度になる */
  R.bossRate = l => R.groupSize(l) / 90;

  /* ---- 稼ぎ ---- */
  R.moneyOf = l => 3 + 17.6 * (pow(max(1, l), 0.27) - 1) / (pow(9600, 0.27) - 1);
  R.dropRate = { stone: 0.13, kake: 0.045, item: 0.07, scrap: 0.12, ex: 1 / 4200 };
  R.gainXp = (S, xp) => { const ups = []; for (const id in S.heroes) { const h = S.heroes[id], cap = R.cap(D.heroes[id].r, h.b); let x = h.x + xp * (S.party.includes(id) ? 1 : 0.5), l = h.l; while (l < cap) { const n = R.need(l); if (x < n) break; x -= n; l++; } if (l >= cap) x = min(x, R.need(l) - 1); if (l > h.l && S.party.includes(id)) ups.push(id); h.x = x; h.l = l; } return ups; };
  /* 欠片は、どの地域でも全員の中から */
  R.anyKake = () => pick(D.HERO);
  R.giveKake = (S, id, n) => { const h = S.heroes[id]; if (h) h.k += n; else S.keep = Object.assign(S.keep || {}, { [id]: ((S.keep || {})[id] || 0) + n }); };
  R.giveEx = (S, id) => { const h = S.heroes[id]; if (!h) return 0; if (h.ex >= 11) { h.k += 20; return -1; } h.ex++; S.ex++; return h.ex; };
  R.addHero = (S, id) => { const h = S.heroes[id]; if (h) { h.n++; h.k += 10; return false; } S.heroes[id] = R.newHero(); if (S.keep && S.keep[id]) { S.heroes[id].k = S.keep[id]; delete S.keep[id]; } return true; };
  R.draw = (S, n) => { const cost = D.DRAW * n; if (S.stone < cost) return null; S.stone -= cost; const out = []; for (let i = 0; i < n; i++) { S.draws++; S.sure++; let r = weigh(D.rar.map(q => q.rate)); if (S.sure >= D.SURE && r < 4) r = weigh([0, 0, 0, 0, 4, 1.6, 0.4]); if (r >= 4) S.sure = 0; const id = pick(D.HERO.filter(h => D.heroes[h].r === r)); out.push({ id, r, fresh: R.addHero(S, id) }); } return out; };
  R.breakLimit = (S, id) => { const h = S.heroes[id], r = D.heroes[id].r; if (h.b >= D.rar[r].step) return false; const c = R.kakeNeed(r, h.b); if (h.k < c) return false; h.k -= c; h.b++; return true; };
  R.canBreak = (S, id) => { const h = S.heroes[id], r = D.heroes[id].r; return h.b < D.rar[r].step && h.k >= R.kakeNeed(r, h.b); };
  /* 覚醒（ゲリラボス報酬の黒真珠を消費し、1段ごとに全基本ステータス+5%、最大20段） */
  R.AWMAX = 20; R.awNeed = aw => 1 + floor((aw || 0) / 2);
  R.canAwaken = (S, id) => { const h = S.heroes[id]; return !!h && (h.aw || 0) < R.AWMAX && (S.pearl || 0) >= R.awNeed(h.aw || 0); };
  R.awaken = (S, id) => { if (!R.canAwaken(S, id)) return false; const h = S.heroes[id]; S.pearl -= R.awNeed(h.aw || 0); h.aw = (h.aw || 0) + 1; return true; };
  R.kill = (S, id) => { const f = S.foes[id] || (S.foes[id] = { k: 0, t: Date.now() }); f.k++; S.stat.kills++; };

  /* 離れていた間に手に入る物。敵は戦力に合わせて強くなるので、一分あたりに倒す数はほぼ一定 */
  R.pace = (S, lv) => { const q = R.partyPow(S) / R.reqPow(lv); return 22 * min(1.5, max(0.02, q < 1 ? pow(q, 2.2) : pow(q, 0.25))); };
  R.away = (S, ms) => {
    const min_ = ms / 60000; if (!(min_ > 1)) return null; const ld = D.land[S.land] || D.lands[0], out = { min: min_, kills: 0, money: 0, stone: 0, scrap: 0, kake: {}, items: [], broke: 0, lv: {}, ex: [] };
    const before = {}; for (const id in S.heroes) before[id] = S.heroes[id].l;
    /* 長い時間は最大24分割し、途中のレベルアップで伸びた戦力に、敵のレベルも合わせる */
    const parts = min(24, max(1, Math.ceil(min_ / 10))), dm = min_ / parts; let kills = 0, acc = 0, gold = 0; const lvs = []; for (let i = 0; i < parts; i++) { const lv = R.foeLv(S); lvs.push(lv); acc += R.pace(S, lv) * dm; const k = floor(acc); acc -= k; if (k > 0) { kills += k; gold += k * R.moneyOf(lv); R.gainXp(S, R.xpOf(lv) * k); } }
    out.kills = kills; if (!kills) return out;
    out.money = floor(gold); out.stone = R.many(kills * R.dropRate.stone * 1.5); out.scrap = R.many(kills * R.dropRate.scrap * 1.5); S.money += out.money; S.stone += out.stone;
    const kk = R.many(kills * R.dropRate.kake); const nh = D.HERO.length, add = (id, n) => { out.kake[id] = (out.kake[id] || 0) + n; R.giveKake(S, id, n); }; if (kk >= nh) for (const id of D.HERO) add(id, floor(kk / nh)); for (let i = kk % nh; i > 0; i--) add(R.anyKake(), 1);
    let ni = R.many(kills * R.dropRate.item), sum = WR.reduce((a, b) => a + b); const scrap0 = S.scrap;
    WR.forEach((w, r) => { let n = R.many(ni * w / sum), mk = min(n, r < 2 ? 12 : r < 4 ? 30 : 60); S.stat.items += n - mk; S.stat.broke += n - mk; out.broke += n - mk; S.scrap += (n - mk) * R.scrapOf({ r }); for (let i = 0; i < mk; i++) { const it = R.makeItem(S, ld.id, pick(lvs), r); if (R.take(S, it) === 'keep') out.items.push(it); else out.broke++; } });
    out.scrap += S.scrap - scrap0; S.scrap = scrap0 + out.scrap;
    const own = Object.keys(S.heroes); let ne = own.length ? R.many(kills * R.dropRate.ex) : 0; ne = min(ne, 200); for (let i = 0; i < ne; i++) { const id = pick(own); R.giveEx(S, id); out.ex.push(id); }
    S.stat.kills += kills; S.stat.away += ms; for (const f of ld.foes) { const q = S.foes[f] || (S.foes[f] = { k: 0, t: Date.now() }); q.k += floor(kills / ld.foes.length); }
    out.items = out.items.filter(i => S.items[i.id]); for (const id in S.heroes) if (S.heroes[id].l > before[id]) out.lv[id] = [before[id], S.heroes[id].l]; return out;
  };
})(typeof window !== 'undefined' ? window : self);
