'use strict';
/* ===== 進行データと、入手・強化・召喚・交換などの処理。画面には触れない ===== */
(() => {
  const S = SLP, { rnd, ri, roll, clamp } = S;
  const GEAR_MAX = 240, LIM_COST = [10, 20, 40, 70, 110], UW_COST = [10, 20, 40, 70, 110], UW_MAX = 5, JOIN = 60, DUP = 10, PULL = 30;
  const RATE = [30, 30, 21, 11, 5, 2, 1];
  const TIP_SLOT = [0, 1, 3, 6];           /* 心得の枠が開く転生回数 */
  const newChar = () => ({ lv: 1, xp: 0, tal: [0, 0, 0], pt: 0, reb: 0, lim: 0, tr: [0, 0, 0, 0, 0], uw: 0, tips: [null, null, null, null], sh: 0, eq: [0, 0, 0], got: false });
  const fresh = () => {
    const d = { v: 1, coin: 300, stone: 150, steel: 10, core: 0, tk: { arena: 0, drill: 0, wb: 0 }, ev: Object.fromEntries(S.EVENTS.map(e => [e.id, { c: 0, t: 0, k: 0 }])), ch: {}, gear: {}, gid: 1, tips: [], prog: { main: 0, ev: {}, dr: {}, rd: {}, wb: {} }, party: [S.STARTERS.slice(), [], [], []].map(p => [0, 1, 2, 3].map(i => p[i] || null)), pi: 0, opt: { loop: 0, lp: 1, bgm: 6, se: 7, ad: -1, wk: 0 }, foes: [], sets: [], last: null, pulls: 0, hint: 0 };
    for (const c of S.CHARS) d.ch[c.id] = newChar();
    for (const id of S.STARTERS) d.ch[id].got = true;
    return d;
  };
  let D = fresh();
  const G = {
    get d() { return D; }, set(d) { D = d; cacheU.clear(); }, fresh,
    dirty: () => { }
  };
  const touch = id => { if (id) cacheU.delete(id); else cacheU.clear(); G.dirty(); };
  const cacheU = new Map();
  const inst = id => D.ch[id];
  const gearsOf = id => inst(id).eq.map(g => g ? D.gear[g] : null);
  const unit = id => { let u = cacheU.get(id); if (!u) { u = S.build(S.CMAP[id], inst(id), gearsOf(id)); u.pow = S.power(u); cacheU.set(id, u); } return u; };
  const owned = () => S.CHARS.filter(c => D.ch[c.id].got);
  const party = () => D.party[D.pi];

  /* ---------- 経験値と転生 ---------- */
  const addXp = (id, x) => { const c = inst(id); if (c.lv >= S.LVMAX) return 0; const a = c.lv; c.xp += x * (1 + Math.min(10, c.reb) * 0.12); while (c.lv < S.LVMAX) { const n = S.need(c.lv); if (c.xp < n) break; c.xp -= n; c.lv++; } if (c.lv >= S.LVMAX) c.xp = 0; if (c.lv !== a) cacheU.delete(id); return c.lv - a; };
  const rebPts = lv => lv < 100 ? 0 : Math.floor(40 * Math.pow(lv / 100, 0.55));
  const rebirth = id => { const c = inst(id), p = rebPts(c.lv); if (!p) return false; c.pt += p; c.reb++; c.lv = 1; c.xp = 0; touch(id); return p; };
  const talent = (id, k, n) => { const c = inst(id); n = Math.min(n, c.pt); if (n <= 0) return false; c.pt -= n; c.tal[k] += n; touch(id); return true; };
  const talReset = id => { const c = inst(id); c.pt += c.tal[0] + c.tal[1] + c.tal[2]; c.tal = [0, 0, 0]; touch(id); };
  const tipSlots = id => TIP_SLOT.filter(n => inst(id).reb >= n).length;
  const setTip = (id, slot, t) => { const c = inst(id); if (slot >= tipSlots(id)) return false; if (t != null) { const j = c.tips.indexOf(t); if (j >= 0) c.tips[j] = null; } c.tips[slot] = t; touch(id); return true; };
  /* ---------- 超越・専用武器 ---------- */
  const limitUp = id => { const c = inst(id), n = LIM_COST[c.lim]; if (n == null || c.sh < n || !c.got) return false; c.sh -= n; c.lim++; touch(id); return true; };
  const trait = (id, i, v) => { inst(id).tr[i] = v; touch(id); };
  const uwCost = id => { const c = inst(id); return c.uw >= UW_MAX ? null : { core: UW_COST[c.uw], coin: Math.round(4000 * Math.pow(4, c.uw)) }; };
  const uwUp = id => { const k = uwCost(id); if (!k || D.core < k.core || D.coin < k.coin) return false; D.core -= k.core; D.coin -= k.coin; inst(id).uw++; touch(id); return true; };
  const join = id => { const c = inst(id); if (c.got || c.sh < JOIN) return false; c.sh -= JOIN; c.got = true; touch(id); return true; };

  /* ---------- 装備 ---------- */
  const rollAff = (s, r) => { const pool = S.SLOT_AFF[s].slice(), a = []; for (let i = 0; i < S.AFFN[r]; i++) { const k = pool.splice(Math.floor(rnd() * pool.length), 1)[0], [, lo, hi] = S.AFFIX[k]; a.push([k, Math.round((lo + (hi - lo) * rnd()) * (1 + r * 0.22) * 10) / 10]); } return a; };
  const mkGear = (set, r, il, s = ri(0, 2)) => ({ set, r, s, il: Math.max(1, Math.round(il)), e: 0, a: rollAff(s, r), lk: false });
  const gearCount = () => Object.keys(D.gear).length;
  const scrapOf = g => Math.round(Math.pow(g.r + 1, 1.5) * (1 + g.e * 0.35));
  /* 受け取る。設定以下のレア度や満杯なら鋼片に変える */
  const take = g => { if (!D.sets.includes(g.set)) D.sets.push(g.set); if (g.r <= D.opt.ad || gearCount() >= GEAR_MAX) { const n = scrapOf(g); D.steel += n; return { g, scrap: n }; } const id = D.gid++; D.gear[id] = g; g.nw = true; return { g, id }; };
  const wearer = () => { const m = {}; for (const c of S.CHARS) D.ch[c.id].eq.forEach(g => { if (g) m[g] = c.id; }); return m; };
  const equip = (id, gid) => { const g = D.gear[gid]; if (!g) return; const w = wearer()[gid]; const c = inst(id); if (w && w !== id) { D.ch[w].eq[g.s] = 0; touch(w); } c.eq[g.s] = +gid; g.nw = false; touch(id); };
  const unequip = (id, s) => { inst(id).eq[s] = 0; touch(id); };
  const scrap = ids => { const w = wearer(); let n = 0, k = 0; for (const i of ids) { const g = D.gear[i]; if (!g || g.lk || w[i]) continue; n += scrapOf(g); k++; delete D.gear[i]; } D.steel += n; G.dirty(); return { n, k }; };
  const enhCost = g => g.e >= S.ENHMAX ? null : { coin: Math.round((8 + 3.2 * Math.pow(g.il, 1.05)) * (1 + g.e * 0.35) * (1 + g.r * 0.25)), steel: Math.round(1 + g.e * 0.6 + g.r * 0.4) };
  const enhance = (gid, times = 1) => { const g = D.gear[gid]; let n = 0; while (g && n < times) { const c = enhCost(g); if (!c || D.coin < c.coin || D.steel < c.steel) break; D.coin -= c.coin; D.steel -= c.steel; g.e++; n++; } if (n) touch(wearer()[gid]); return n; };
  const lvReach = () => Math.max(1, ...owned().map(c => inst(c.id).lv));
  /* 装備1点の目安。冒険者の役割で追加効果の重みを変える */
  const AW = { p: { pow: 1, crt: 1.3, crd: 0.35, brk: 0.3, el: 0.3, dot: 0.12, spd: 1.6, grd: 0.25, hp: 0.35, avd: 0.7, heal: 0.02, ail: 0.1 }, kn: { pow: 0.3, crt: 0.2, crd: 0.08, brk: 0.35, el: 0.1, dot: 0.02, spd: 1.2, grd: 1, hp: 1, avd: 0.9, heal: 0.1, ail: 0.3 }, pr: { pow: 0.9, crt: 0.1, crd: 0.03, brk: 0.1, el: 0.05, dot: 0.03, spd: 1.8, grd: 0.6, hp: 0.7, avd: 0.7, heal: 0.9, ail: 0.25 } };
  const gScore = (g, c) => { const w = AW[c && (c.cls === 'kn' || c.cls === 'pr') ? c.cls : 'p']; let a = 0; for (const [k, v] of g.a) a += w[k] * v; return Math.pow(S.P(g.il), 0.8) * S.RGEAR[g.r] * (1 + g.e * 0.05) * (1 + a / 55); };
  const autoEquip = ids => {
    ids = ids.filter(Boolean); const w = wearer(), busy = new Set(party().filter(x => x && !ids.includes(x))); let changed = 0;
    const free = Object.keys(D.gear).filter(i => !w[i] || ids.includes(w[i]) || !busy.has(w[i])); const used = new Set();
    const order = ids.slice().sort((a, b) => (S.CMAP[a].cls === 'kn' || S.CMAP[a].cls === 'pr' ? 1 : 0) - (S.CMAP[b].cls === 'kn' || S.CMAP[b].cls === 'pr' ? 1 : 0));
    const before = {}; for (const id of ids) { before[id] = inst(id).eq.join(); }
    const plan = {};
    for (const id of order) {
      const c = S.CMAP[id], by = [[], [], []]; for (const i of free) if (!used.has(i)) { const g = D.gear[i]; by[g.s].push([gScore(g, c), i, g.set]); }
      by.forEach(l => l.sort((a, b) => b[0] - a[0]));
      let best = by.map(l => l[0] || null), bs = best.reduce((a, x) => a + (x ? x[0] : 0), 0); const sum = l => l.reduce((a, x) => a + (x ? x[0] : 0), 0);
      for (const st of S.SETS) { const t = by.map(l => l.find(x => x[2] === st.id) || null); if (t.every(Boolean)) { const v = sum(t) * 1.3; if (v > bs) { bs = v; best = t; } } for (let k = 0; k < 3; k++) { const q = t.slice(); q[k] = by[k][0] || null; if (q.every(Boolean)) { const v = sum(q) * 1.12; if (v > bs) { bs = v; best = q; } } } }
      plan[id] = best.map(x => { if (x) { used.add(x[1]); return +x[1]; } return 0; });
    }
    for (const c of S.CHARS) { const e = D.ch[c.id].eq; if (!ids.includes(c.id)) for (let s = 0; s < 3; s++) if (e[s] && used.has(String(e[s]))) e[s] = 0; }
    for (const id of ids) { inst(id).eq = plan[id]; plan[id].forEach(g => { if (g) D.gear[g].nw = false; }); if (inst(id).eq.join() !== before[id]) changed++; }
    touch(); return changed;
  };

  /* ---------- 編成 ---------- */
  const autoParty = (ok, foeEl) => {
    const L = owned().filter(c => !ok || ok(c)).map(c => { let v = unit(c.id).pow; if (foeEl) { if (S.BEATS[c.el] === foeEl) v *= 1.45; else if (S.BEATS[foeEl] === c.el) v *= 0.75; } return [v, c]; }).sort((a, b) => b[0] - a[0]);
    const out = [], put = f => { const x = L.find(([, c]) => !out.includes(c) && f(c)); if (x) out.push(x[1]); };
    put(c => c.cls === 'pr'); put(c => c.cls === 'kn'); while (out.length < 4 && L.some(([, c]) => !out.includes(c))) put(() => true);
    const row = { kn: 0, wa: 1, as: 2, ar: 4, me: 3, wi: 5, pr: 6 }; return out.sort((a, b) => row[a.cls] - row[b.cls]).map(c => c.id);
  };
  const setSlot = (i, id) => { const p = party(), j = p.indexOf(id); if (j >= 0 && id) { p[j] = p[i]; } p[i] = id; if (!p.some(Boolean)) p[i] = p[i] || id || S.STARTERS[0]; G.dirty(); };

  /* ---------- 召喚 ---------- */
  const pullOne = () => { const r = roll(RATE), pool = S.CHARS.filter(c => c.rar === r && !c.ev), c = S.pick(pool), x = inst(c.id), dup = x.got; if (dup) x.sh += DUP; else x.got = true; D.pulls++; return { id: c.id, dup }; };
  /* イベント召喚。限定の2人が低い割合で混ざる */
  const EV_RATE = 6;
  const evPull = (ev, n) => {
    const e = D.ev[ev]; if (!e || e.k < n) return null; e.k -= n; const L = S.LIMITED.filter(c => c.ev === ev);
    const o = Array.from({ length: n }, () => { if (rnd() * 100 >= EV_RATE) return pullOne(); const c = L[roll(L.map(c => c.rar >= 4 ? 1 : 2))], x = inst(c.id), dup = x.got; if (dup) x.sh += DUP; else x.got = true; D.pulls++; return { id: c.id, dup, lim: true }; }); touch(); return o;
  };
  const pull = n => { if (D.stone < PULL * n) return null; D.stone -= PULL * n; const o = Array.from({ length: n }, pullOne); touch(); return o; };

  /* ---------- 出撃先。dest={m:種別, ...} ---------- */
  const mainIdx = (t, l, z) => t * 120 + l * 10 + z, mainAt = i => ({ m: 'main', t: Math.floor(i / 120), l: Math.floor(i % 120 / 10), z: i % 10 });
  const pLv = () => { const l = party().filter(Boolean).map(id => inst(id).lv); return l.length ? l.reduce((a, b) => a + b, 0) / l.length : 1; };
  const dest = q => {
    switch (q.m) {
      case 'main': { const L = S.LANDS[q.l]; return { L: S.stageLv(q.t, q.l, q.z), name: `${L.name} ${q.z + 1}`, sub: S.TIERS[q.t], el: L.el, scene: L.key, waves: () => S.mainWaves(q.t, q.l, q.z), open: mainIdx(q.t, q.l, q.z) <= D.prog.main, st: L.st[q.z], done: mainIdx(q.t, q.l, q.z) < D.prog.main, boss: q.z === 9 }; }
      case 'ev': { const e = S.EVENTS.find(x => x.id === q.id), n = D.prog.ev[q.id] || 0; return { L: S.evLv(q.i), name: e.name, sub: `${q.i + 1}段`, scene: e.scene, waves: () => S.eventWaves(e, q.i), open: q.i <= n, done: q.i < n, ev: e }; }
      case 'dr': { const e = S.DRILLS.find(x => x.id === q.id), n = D.prog.dr[q.id] || 0; return { L: S.drLv(q.i), name: e.name, sub: `${q.i + 1}段`, scene: 'sakura', waves: () => S.drillWaves(e, q.i), open: q.i <= n, done: q.i < n, ok: e.ok, rule: e.rule }; }
      case 'rd': { const e = S.RAIDS.find(x => x.id === q.id), n = D.prog.rd[q.id] || 0; return { L: S.rdLv(q.i), name: S.FOES[q.id].name, sub: `${q.i + 1}段`, el: e.el, scene: e.scene, waves: () => S.raidWaves(e, q.i), open: q.i <= n, done: q.i < n, boss: true }; }
      case 'ar': { const a = S.arenaTeam(q); return { L: a.L, name: a.name, sub: S.GRADE[q.g], scene: 'arena', waves: () => S.arenaWaves(q), open: true, done: true, arena: a }; }
      case 'wb': { const e = S.WBS.find(x => x.id === q.id), L = Math.max(30, Math.round(pLv())); return { L, name: S.FOES[q.id].name, sub: '', el: e.el, scene: e.scene, waves: () => S.wbWaves(e, L), open: true, done: false, wb: true, boss: true }; }
    }
  };
  /* 本編の突破数で順に開く。値は必要な突破数 */
  const OPEN = { ev: 5, shop: 5, ar: 10, dr: 15, rd: 20, wb: 30 }, OPEN_N = { ev: 'イベント', shop: 'コインの交換', ar: '闘技場', dr: '鍛錬場', rd: 'レイド', wb: 'ワールドボス' }, isOpen = k => D.prog.main >= (OPEN[k] || 0);
  const openAt = k => { const q = mainAt(OPEN[k] - 1); return `${S.LANDS[q.l].name} ${q.z + 1}をクリアすると開きます`; };
  const canGo = q => { const d = dest(q), p = party().filter(Boolean); if (!isOpen(q.m)) return openAt(q.m); if (!d.open) return '前の段をクリアしてください'; if (!p.length) return '編成が空です'; if (d.ok && p.some(id => !d.ok(S.CMAP[id]))) return d.rule; return ''; };
  const startBattle = q => { const d = dest(q); const b = new S.Battle({ allies: party().filter(Boolean).map(unit), waves: d.waves(), endless: d.wb, limit: d.wb ? 160 : 0 }); for (const w of b.o.waves) for (const f of w) if (!f.char && !D.foes.includes(f.id)) D.foes.push(f.id); D.last = q; return b; };
  /* 闘技場の相手を3組探す。強さは今の編成に合わせる */
  const search = g => { const k = Math.max(120, Math.round(party().filter(Boolean).reduce((a, id) => a + unit(id).pow, 0))); return [0, 1, 2].map(() => ({ m: 'ar', g, s: ri(1, 2e9), k })); };
  /* 次に進む先 */
  const nextOf = q => { const k = q.m === 'main' ? (mainIdx(q.t, q.l, q.z) < 479 ? mainAt(mainIdx(q.t, q.l, q.z) + 1) : null) : q.m === 'ar' ? search(q.g)[0] : q.m === 'wb' ? null : q.i < 9 ? { ...q, i: q.i + 1 } : null; return k && dest(k).open ? k : null; };

  /* ---------- 戦利品 ---------- */
  const rarW = (q, cap) => S.RAR.map((_, r) => r > cap ? 0 : Math.exp(-Math.pow(r - q * 1.22, 2) / (r > q * 1.22 ? 1.15 : 2.2)));
  const qOf = L => { const l = Math.log10(Math.max(1, L)); return clamp((l - 0.5) * 1.12, 0, 4); };
  const coinOf = L => 16 * Math.pow(L + 2, 1.05) + 14;
  const tipDrop = p => { if (rnd() > p) return null; const l = S.TIPS.filter(t => !D.tips.includes(t.i)); if (!l.length) return null; const t = S.pick(l); D.tips.push(t.i); return t; };
  const wbTier = v => v < 1e4 ? 0 : Math.floor(2 * Math.log10(v)) - 7;
  /* イベント通貨の通算報酬 [通算, 品, 数] */
  const MILE = [[60, 'stone', 10], [180, 'tix', 3], [400, 'steel', 40], [800, 'stone', 20], [1400, 'tix', 5], [2400, 'core', 5], [4000, 'stone', 30], [6500, 'tix', 10], [10000, 'core', 15], [15000, 'stone', 60]];
  const give = (w, n, k) => { if (w === 'tix') D.ev[k].k += n; else D[w] += n; };
  /* 特効。限定の2人は50%、決まった属性か種族は15%ずつ */
  const boost = (k, c) => { const e = S.EVENTS.find(x => x.id === k); return c.ev === k ? 50 : (c.el === e.bo[0] ? 15 : 0) + (c.race === e.bo[1] ? 15 : 0); };
  const evBonus = k => party().filter(Boolean).reduce((a, id) => a + boost(k, S.CMAP[id]), 0);
  /* 勝った後の精算。戻り値を画面で見せる */
  const reward = (q, b) => {
    const d = dest(q), L = d.L, out = { coin: 0, stone: 0, steel: 0, core: 0, tk: null, tkn: 0, gear: [], tip: null, sh: [], lv: {}, first: false, rebOk: [] };
    const first = q.m === 'wb' ? false : q.m === 'ar' ? false : !d.done; let xp = S.stageXp(L), coin = coinOf(L) * (0.9 + rnd() * 0.2), q0 = qOf(L);
    const drop = (set, q1, s) => out.gear.push(take(mkGear(set, roll(rarW(q1, Math.min(6, Math.floor(q0 + 2.4)))), L * (0.92 + rnd() * 0.1), s)));
    if (q.m === 'main') {
      const n = roll([25, 50, 25]) + (d.boss ? 1 : 0); for (let i = 0; i < n; i++) drop('s' + q.l, q0 + (d.boss ? 0.25 : 0)); out.stone = ri(2, 4) + (d.boss ? 1 : 0); out.steel = ri(2, 4) + q.t * 2; if (d.boss) out.tip = tipDrop(first ? 0.6 : 0.06);
      if (first) { out.stone += d.boss ? 30 : 10; const was = Object.keys(OPEN).filter(isOpen); D.prog.main = Math.max(D.prog.main, mainIdx(q.t, q.l, q.z) + 1); out.opened = Object.keys(OPEN).filter(k => isOpen(k) && !was.includes(k)).map(k => OPEN_N[k]); }
    } else if (q.m === 'ev') {
      xp *= 0.7; const k = q.id;
      if (k === 'coin') coin *= 4.2; else if (k === 'steel') { out.steel = Math.round((8 + q.i * 4) * (0.85 + rnd() * 0.3)); } else if (k === 'exp') { xp *= 3; coin *= 0.4; } else if (k === 'stone') { out.stone = ri(6, 9) + Math.floor(q.i / 2); coin *= 0.4; } else if (k === 'book') { out.tip = tipDrop(0.2 + q.i * 0.04); if (!out.tip) coin *= 1.8; } else if (k === 'feast') { out.steel = Math.round((5 + q.i * 2) * (0.85 + rnd() * 0.3)); if (rnd() < 0.4) drop('x3', q0 + 0.3); }
      const E = D.ev[k], was = E.t; out.evb = evBonus(k); out.ev = k; out.evn = Math.round((ri(10, 14) + q.i * 4) * (1 + out.evb / 100)); E.c += out.evn; E.t += out.evn; out.tix = (rnd() < 0.3 + q.i * 0.05 ? 1 : 0) + (first ? 3 : 0); E.k += out.tix;
      out.mile = MILE.filter(m => was < m[0] && E.t >= m[0]); for (const [, w, n] of out.mile) give(w, n, k);
      if (first) { out.stone += 20; D.prog.ev[k] = q.i + 1; }
    } else if (q.m === 'dr') {
      const dr = S.DRILLS.find(x => x.id === q.id), pool = S.CHARS.filter(c => dr.ok(c) && !c.ev), n = 1 + Math.floor(q.i / 4); for (let i = 0; i < n; i++) { const c = S.pick(pool), m = ri(2, 4); inst(c.id).sh += m; const e = out.sh.find(x => x[0] === c.id); if (e) e[1] += m; else out.sh.push([c.id, m]); }
      out.tk = 'drill'; out.tkn = ri(3, 5) + q.i * 2; if (first) { out.stone += 15; D.prog.dr[q.id] = q.i + 1; }
    } else if (q.m === 'rd') {
      out.core = ri(2, 3) + Math.floor(q.i * 0.8); drop(q.id, q0 + 0.55); if (rnd() < 0.5) drop(q.id, q0 + 0.55); if (first) { out.stone += 30; out.core += 5; D.prog.rd[q.id] = q.i + 1; }
    } else if (q.m === 'ar') {
      out.tk = 'arena'; out.tkn = [3, 5, 8][q.g] + Math.floor(Math.log10(L + 1) * [1, 1.5, 2.2][q.g]); out.stone = [1, 2, 3][q.g]; coin *= [0.7, 1, 1.3][q.g];
    } else {
      const t = Math.max(1, wbTier(b.dealt)); out.wt = t; out.wd = b.dealt; out.tk = 'wb'; out.tkn = 2 + t; out.core = 1 + Math.floor(t / 3); coin *= 1 + t / 5; if (rnd() < 0.6) drop('x4', q0 + 0.6); const o = D.prog.wb[q.id] || 0; if (t > o) { out.stone += (t - o) * 8; out.first = true; D.prog.wb[q.id] = t; }
    }
    out.first = out.first || first; out.coin = Math.round(coin); out.xp = Math.round(xp);
    D.coin += out.coin; D.stone += out.stone; D.steel += out.steel; D.core += out.core; if (out.tk) D.tk[out.tk] += out.tkn;
    const p = party(); for (const c of S.CHARS) if (D.ch[c.id].got) { const n = addXp(c.id, p.includes(c.id) ? xp : xp * 0.5); if (n && p.includes(c.id)) out.lv[c.id] = n; }
    G.dirty(); return out;
  };

  /* ---------- 交換所 ---------- */
  const TK = { coin: 'コイン', arena: '闘技札', drill: '鍛錬札', wb: '天変札' };
  const reachL = () => { const m = D.prog.main; if (!m) return 1; const a = mainAt(Math.min(479, m - 1)); return S.stageLv(a.t, a.l, a.z); };
  const gearBuy = (set, s) => () => { const L = reachL(), g = mkGear(set, Math.max(1, roll(rarW(qOf(L) + 0.9, Math.min(6, Math.floor(qOf(L) + 2.8))))), L, s); const r = take(g); return { gear: r }; };
  const SHOP = [
    ...[0, 1, 2].map(s => ({ tk: 'arena', name: S.SMAP.x1.parts[s], cost: () => 30, icon: ['gear', 'x1', s], buy: gearBuy('x1', s) })), { tk: 'arena', name: '召喚石 10', cost: () => 25, icon: ['stone'], buy: () => { D.stone += 10; } },
    ...[0, 1, 2].map(s => ({ tk: 'drill', name: S.SMAP.x2.parts[s], cost: () => 30, icon: ['gear', 'x2', s], buy: gearBuy('x2', s) })), { tk: 'drill', name: '選んだ冒険者の欠片 5', cost: () => 40, icon: ['shard'], pickChar: true, buy: id => { inst(id).sh += 5; } },
    ...S.EVENTS.flatMap(e => {
      const k = e.id, own = { coin: { name: '召喚石 15', cost: () => 90, icon: ['stone'], buy: () => { D.stone += 15; } }, steel: { name: '刻印鋼 3', cost: () => 110, icon: ['core'], buy: () => { D.core += 3; } } }[k];
      return [{ name: 'イベント召喚券 1', cost: () => 60, icon: ['tix'], buy: () => { D.ev[k].k++; } },
        /* 限定の欠片は、仲間になった後だけ並ぶ */
        ...S.LIMITED.filter(c => c.ev === k).map(c => ({ name: `${c.name}の欠片 5`, cost: () => 150, icon: ['hero', c.id], show: () => inst(c.id).got, buy: () => { inst(c.id).sh += 5; } })),
        ...(k === 'feast' ? [0, 1, 2].map(s => ({ name: S.SMAP.x3.parts[s], cost: () => 120, icon: ['gear', 'x3', s], buy: gearBuy('x3', s) })) : []), ...(own ? [own] : []),
        ...(k === 'exp' || k === 'book' || k === 'feast' ? [{ name: '未習得の心得', cost: () => 400, icon: ['tip'], left: () => S.TIPS.length - D.tips.length, buy: () => ({ tip: tipDrop(1) }) }] : []),
        { name: '鋼片 40', cost: () => 45, icon: ['steel'], buy: () => { D.steel += 40; } }].map(x => ({ tk: 'ev:' + k, ...x }));
    }),
    ...[0, 1, 2].map(s => ({ tk: 'wb', name: S.SMAP.x4.parts[s], cost: () => 40, icon: ['gear', 'x4', s], buy: gearBuy('x4', s) })), { tk: 'wb', name: '刻印鋼 5', cost: () => 25, icon: ['core'], buy: () => { D.core += 5; } },
    { tk: 'coin', name: '召喚石 3', cost: () => Math.round(coinOf(reachL()) * 9), icon: ['stone'], buy: () => { D.stone += 3; } }, { tk: 'coin', name: '鋼片 10', cost: () => Math.round(coinOf(reachL()) * 3), icon: ['steel'], buy: () => { D.steel += 10; } }
  ];
  const isEv = k => k.startsWith('ev:'), purse = k => k === 'coin' ? D.coin : isEv(k) ? D.ev[k.slice(3)].c : D.tk[k], curName = k => isEv(k) ? S.EVENTS.find(e => e.id === k.slice(3)).cur : TK[k];
  const buy = (it, arg) => { const c = it.cost(); if (purse(it.tk) < c || (it.left && it.left() <= 0)) return null; if (it.tk === 'coin') D.coin -= c; else if (isEv(it.tk)) D.ev[it.tk.slice(3)].c -= c; else D.tk[it.tk] -= c; const r = it.buy(arg) || {}; G.dirty(); return r; };
  /* 超越が済んだ冒険者の欠片を鍛錬札へ */
  const spare = () => { let n = 0; for (const c of S.CHARS) { const x = inst(c.id); if (x.lim >= 5 && x.sh > 0) n += x.sh; } return n; };
  const melt = () => { let n = 0; for (const c of S.CHARS) { const x = inst(c.id); if (x.lim >= 5) { n += x.sh; x.sh = 0; } } D.tk.drill += n; G.dirty(); return n; };
  /* 強化できることがあるか（目印用） */
  const canGrow = id => { const c = inst(id); if (!c.got) return c.sh >= JOIN; return (c.lim < 5 && c.sh >= LIM_COST[c.lim]) || c.pt > 0; };

  Object.assign(S, { search, evPull, EV_RATE, evBonus, boost, MILE, curName, G, unit, inst, owned, party, addXp, rebPts, rebirth, talent, talReset, tipSlots, TIP_SLOT, setTip, limitUp, trait, uwCost, uwUp, UW_MAX, join, JOIN, DUP, PULL, RATE, LIM_COST, mkGear, take, wearer, equip, unequip, scrap, scrapOf, enhCost, enhance, gScore, autoEquip, autoParty, setSlot, pull, mainIdx, mainAt, dest, isOpen, openAt, canGo, startBattle, nextOf, reward, wbTier, SHOP, TK, purse, buy, spare, melt, canGrow, GEAR_MAX, gearCount, touch, pLv, reachL, gearsOf, newChar });
})();
