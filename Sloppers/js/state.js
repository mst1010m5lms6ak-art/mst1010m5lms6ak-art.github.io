'use strict';
/* 進み具合のデータと、能力や戦利品の計算 */
(() => {
  const INVMAX = 300; G.INVMAX = INVMAX; G.LVMAX = 9999;
  G.STATS = ['hp', 'atk', 'def', 'int', 'res', 'spd', 'avd', 'crt', 'crtd'];
  G.STATN = { hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', avd: 'AVD', crt: 'CRT', crtd: 'CRT.D' };
  const BASE = { hp: 130, atk: 20, def: 16, int: 20, res: 16, spd: 100, avd: 20 };
  const grow = G.grow = lv => Math.pow(1 + .08 * lv, 1.5);

  G.newHero = id => ({ lv: 1, exp: 0, rar: G.HEROES[id].rar, sh: 0, rb: 0, pas: {}, pick: null, sk: [1, 1, 1, 1], eq: [0, 0, 0] });
  G.newState = () => {
    const s = { v: 1, gold: 500, mats: [0, 0, 0, 0, 0, 0], th: 300, stone: 20, pin: 3, book: 0, seal: 0, heroes: {}, party: G.START.slice(), form: 'patch', forms: ['patch'], inv: {}, uid: 1, map: 2, pos: { x: 111.5, z: 171.5 }, warps: ['6-0'], chests: {}, events: {}, stocks: [], rank: 0, rankMax: 0, boss: {}, bossSel: {}, dex: {}, well: { best: 0, run: null }, dexGot: {}, opts: { bgm: 6, se: 7, auto: false, low: false, scrap: -1 }, time: 0, n: { win: 0, pull: 0, lose: 0, brk: 0 }, best: 0, tip: {}, seek: null };
    for (const h of G.START) s.heroes[h] = G.newHero(h);
    const sv = G.S; G.S = s; G.START.forEach(h => { const it = G.makeItem({ slot: 0, reg: 3, lv: 1, rar: 0, w: G.HEROES[h].look.weapon }); s.inv[it.id] = it; s.heroes[h].eq[0] = it.id; }); G.S = sv; return s;
  };

  /* 経験値 */
  G.expNeed = lv => Math.ceil((3 + Math.pow(lv, .55) * 1.2) * 6 * grow(lv));
  G.expOf = (lv, tier) => 6 * grow(lv) * [0, 1, 6, 22][tier];
  G.addExp = (id, n) => { const h = G.S.heroes[id]; let up = 0; h.exp += Math.floor(n); while (h.lv < G.LVMAX) { const q = G.expNeed(h.lv); if (h.exp < q) break; h.exp -= q; h.lv++; up++; } if (h.lv >= G.LVMAX) h.exp = 0; return up; };
  G.rbNeed = h => Math.min(G.LVMAX, 100 + 25 * h.rb);

  /* 装備 */
  const SN = ['武器', '防具', '装飾']; G.SLOTN = SN;
  G.itemPow = (lv, rar, plus) => grow(lv) * (1 + rar * .28) * (1 + Math.min(plus, 30) * .06 + Math.max(0, plus - 30) * .02);
  G.rollAffix = (rar, used) => { const c = G.AFFIX.filter(a => !used.includes(a[0])), a = G.pick(c), q = Math.random(); return [a[0], +((a[2] + (a[3] - a[2]) * q) * (1 + rar * .22)).toFixed(a[4] ? 4 : 0), Math.round(q * 100)]; };
  /* o: slot 0武器1防具2装飾, reg, lv, rar, w武器種 */
  G.makeItem = o => {
    const s = G.S, it = { id: s.uid++, s: o.slot, r: o.reg, lv: Math.max(1, Math.round(o.lv)), rar: o.rar, p: 0, lk: 0, a: [] };
    if (o.slot === 0) it.w = o.w || G.pick(G.CLASS_WEAPON); else it.k = o.k != null ? o.k : G.irand(0, 1);
    if (o.u) { it.u = o.u; it.k = 0; } const n = Math.min(4, o.rar); for (let i = 0; i < n; i++) it.a.push(G.rollAffix(o.rar, it.a.map(a => a[0]))); return it;
  };
  G.itemName = it => it.u ? G.UNIQ[it.u][it.s === 1 ? 0 : 1][1] : it.s === 0 ? G.WNAME[it.w][it.r] : (it.s === 1 ? G.ANAME : G.CNAME)[it.r][it.k];
  G.uniqOf = it => it.u ? G.UNIQ[it.u][it.s === 1 ? 0 : 1] : null;
  /* 主能力: 武器はATK/INT、防具はHPと守り、装飾はHPと攻め */
  G.itemMain = it => { const p = G.itemPow(it.lv, it.rar, it.p) * (it.u ? 1.25 : 1); if (it.s === 0) return it.w === 'staff' || it.w === 'mace' || it.w === 'lantern' ? { int: 12 * p, atk: 4 * p } : it.w === 'gun' ? { atk: 10 * p, int: 8 * p } : { atk: 12 * p, int: 3 * p }; if (it.s === 1) return it.k ? { hp: 60 * p, def: 6 * p, res: 9 * p } : { hp: 60 * p, def: 9 * p, res: 6 * p }; return it.k ? { hp: 30 * p, int: 5 * p, atk: 2 * p } : { hp: 30 * p, atk: 5 * p, int: 2 * p }; };
  G.canEquip = (hid, it) => it.s !== 0 || it.w === G.HEROES[hid].look.weapon || (it.w === 'lantern' && G.HEROES[hid].cls === 6) || (it.w === 'mace' && G.HEROES[hid].cls === 6);
  G.wearer = uid => { for (const h in G.S.heroes) if (G.S.heroes[h].eq.includes(uid)) return h; return null; };
  G.itemScore = (it, cls) => { const m = G.itemMain(it), mag = cls >= 5, c = G.CLASS_ST[cls]; let v = (m.hp || 0) * .16 + (m.def || 0) * .7 + (m.res || 0) * .7 + (m.atk || 0) * (mag ? .1 : 1.5) + (m.int || 0) * (mag ? 1.5 : cls === 4 ? .5 : .1); const W = { hp: .8, atk: mag ? .1 : 1.3, int: mag ? 1.3 : .15, def: .6, res: .6, spd: 2.6, avd: .3, crt: 1.4, crtd: .6, sp: .008, brk: .6, heal: cls === 6 ? 1.2 : .1, el: 1, vsBoss: .7, dot: .3, spRegen: .05 }; let q = 1; for (const a of it.a) q += (W[a[0]] || 0) * a[1]; return v * q * (it.u ? 1.15 : 1); };
  G.scrapOf = it => ({ stone: Math.ceil([2, 4, 9, 20, 45, 100, 240][it.rar] * (1 + it.p * .25)), pin: it.rar >= 2 ? [0, 0, 1, 2, 4, 9, 20][it.rar] : 0, gold: Math.ceil(8 * grow(it.lv) * (1 + it.rar)) });
  G.forgeMax = 99; G.forgeCost = it => ({ stone: Math.ceil((it.p + 1) * (2 + it.rar * 1.6)), gold: Math.ceil(20 * grow(it.lv) * (1 + it.p * .4)) }); G.pinCost = it => Math.max(1, it.rar - 1);
  G.invCount = () => { let n = 0; for (const k in G.S.inv) n++; return n; };
  /* 戦利品の等級。luckが大きいほど上が出る */
  G.rollRar = (luck, min = 0) => { const w = [58, 28, 10, 3, .8, .12, .012], L = 1 + luck; return Math.max(min, G.weighted(w.map((v, i) => [i, v * Math.pow(L, i * .75)]))); };

  /* 能力の計算。extraは加護などの追加 */
  const ADD = ['crt', 'crtd', 'sp', 'spRegen', 'startSp', 'killSp', 'brkSp', 'healSp'];
  G.passives = (id, extra) => {
    const h = G.S.heroes[id], d = G.HEROES[id], p = {}; const add = (e, k = 1) => { for (const q in e) { if (typeof e[q] === 'string') p[q] = (p[q] || '') + e[q] + ' '; else p[q] = (p[q] || 0) + e[q] * k; } };
    for (const q of d.pas) add(q.e); for (const r of G.REBIRTH) if (h.pas[r.id]) p[r.k] = (p[r.k] || 0) + r.v * h.pas[r.id];
    for (const u of h.eq) { const it = u && G.S.inv[u]; if (!it) continue; for (const a of it.a) p[a[0]] = (p[a[0]] || 0) + a[1]; const q = G.uniqOf(it); if (q) add(q[3]); }
    if (extra) for (const e of extra) add(e); return p;
  };
  G.stats = (id, extra, row = 0) => {
    const h = G.S.heroes[id], d = G.HEROES[id], c = G.CLASS_ST[d.cls], p = G.passives(id, extra), g = grow(h.lv) * G.RARM[h.rar], o = {}, eq = { hp: 0, atk: 0, def: 0, int: 0, res: 0 };
    for (const u of h.eq) { const it = u && G.S.inv[u]; if (!it) continue; const m = G.itemMain(it); for (const k in m) eq[k] += m[k]; }
    ['hp', 'atk', 'def', 'int', 'res'].forEach((k, i) => { o[k] = Math.floor((BASE[k] * c[i] * g + eq[k]) * (1 + (p[k] || 0))); });
    o.spd = Math.round(BASE.spd * c[5] * (1 + (p.spd || 0)) * (1 + h.rar * .02)); o.avd = Math.round(BASE.avd * c[6] * (1 + (p.avd || 0))); o.crt = Math.min(.9, c[7] / 100 + (p.crt || 0)); o.crtd = .5 + (p.crtd || 0); o.sp = 100 + (p.sp || 0); o.p = p; return o;
  };
  G.power = st => Math.floor(st.hp * .3 + (Math.max(st.atk, st.int) * 2.2 + Math.min(st.atk, st.int) * .4 + st.def + st.res) * (1 + st.crt * st.crtd) * (st.spd / 100));
  G.partyPower = () => G.S.party.reduce((a, h) => a + (h ? G.power(G.stats(h)) : 0), 0);

  /* 敵の強さ */
  G.LV0 = [14, 6, 10, 2, 20, 28, 1]; const curve = d => 8 * d + 1.2 * Math.pow(d, 1.6);
  const pack = L => L <= 9999 ? { lv: Math.max(1, Math.floor(L)), mul: 1 } : { lv: 9999, mul: Math.pow(L / 9999, 1.9) };
  G.areaLv = (r, rank = G.S.rank) => pack(G.LV0[r] + curve(rank)); G.bossLv = (r, st) => pack([30, 18, 24, 12, 38, 48][r] + curve((st - 1) * 3)); G.wellLv = d => pack(4 + curve(d * .34));
  G.BOSSREG = r => G.FOE_BY_REG[r].b;
  G.bossTotal = () => { let n = 0; for (const k in G.S.boss) n += G.S.boss[k]; return n; };
  G.rankCap = () => Math.floor(G.bossTotal() / 2); G.rankNext = () => 2 - G.bossTotal() % 2;
  G.makeFoe = (id, L, k = 1) => { const lv = L.lv, f = G.FOES[id], g = grow(L.lv) * L.mul, s = f.st, m = 1 + Math.min(2.4, Math.log10(1 + L.lv) * .75) * .5, t = f.tier; return { id, lv: L.lv, hp: Math.floor(130 * s[0] * g * [0, 3.3, 5, 7.6][t] * m * (1 + Math.pow(lv / 340, .85)) * k), atk: Math.floor([33, 33, 33, 27][t] * s[1] * g * m * (1 + lv / 6000)), def: Math.floor(16 * s[2] * g * m), int: Math.floor([33, 33, 33, 27][t] * s[3] * g * m * (1 + lv / 6000)), res: Math.floor(16 * s[4] * g * m), spd: Math.round(96 * s[5] * [0, 1, 1.25, 1.6][t]), avd: Math.round(18 * s[6]), crt: .05, crtd: .5, sp: 0, brk: [0, 46, 190, 330][t], p: {} }; };

  /* 図鑑 */
  G.dexHit = (id, lv) => { const d = G.S.dex[id] || (G.S.dex[id] = [0, 0]); d[0]++; if (lv > d[1]) d[1] = lv; };
  G.DEXN = { 1: [1, 20, 100, 500, 2500], 2: [1, 5, 20, 80, 300], 3: [1, 3, 10, 30, 100] };
  G.dexStep = id => { const n = (G.S.dex[id] || [0])[0], a = G.DEXN[G.FOES[id].tier]; let k = 0; while (k < 5 && n >= a[k]) k++; return k; };

  /* 受け取り。何をもらったかを返す */
  G.give = (gv, reg, lv, luck = 0) => {
    const S = G.S, out = [], g = grow(lv); const add = (k, n) => { S[k] += n; out.push({ k, n }); };
    if (gv.gold) add('gold', Math.ceil(120 * g * gv.gold)); if (gv.mat && reg < 6) { S.mats[reg] += gv.mat; out.push({ k: 'mat', r: reg, n: gv.mat }); }
    for (const k of ['th', 'stone', 'pin', 'book', 'seal']) if (gv[k]) add(k, gv[k]);
    if (gv.form && !S.forms.includes(gv.form)) { S.forms.push(gv.form); out.push({ k: 'form', id: gv.form }); }
    if (gv.hero) out.push(G.gainHero(gv.hero)); if (gv.stock && !S.stocks.includes(gv.stock)) S.stocks.push(gv.stock);
    if (gv.eq != null) out.push(G.gainItem(G.makeItem({ slot: G.irand(0, 2), reg: Math.min(reg, 5), lv, rar: Math.max(gv.eq, G.rollRar(luck)) })));
    if (gv.eqs) out.push(G.gainItem(G.makeItem({ slot: { w: 0, a: 1, c: 2 }[gv.eqs], reg: Math.min(reg, 5), lv, rar: G.rollRar(luck + .6, 2), w: gv.w }))); return out;
  };
  G.gainHero = (id, sh = 10) => { const S = G.S; if (!S.heroes[id]) { S.heroes[id] = G.newHero(id); const e = S.party.indexOf(null); if (e >= 0) S.party[e] = id; return { k: 'hero', id, nw: 1 }; } S.heroes[id].sh += sh; return { k: 'hero', id, n: sh }; };
  /* 装備を受け取る。いっぱいの時と自動分解の設定時は粉にする */
  G.gainItem = it => { const S = G.S; if (!it.u && it.rar <= S.opts.scrap || G.invCount() >= INVMAX) { const r = G.scrapOf(it); S.stone += r.stone; S.pin += r.pin; S.gold += r.gold; return { k: 'scrap', it, n: r.stone }; } S.inv[it.id] = it; return { k: 'item', it }; };
  G.SUMC = 30;
  G.summon = n => { const S = G.S, w = [0, 44, 34, 16, 6], out = []; if (S.th < n * G.SUMC) return null; S.th -= n * G.SUMC; const by = {}; for (const h of G.SUMMONABLE) (by[G.HEROES[h].rar] = by[G.HEROES[h].rar] || []).push(h); for (let i = 0; i < n; i++) { let r = G.weighted(w.map((v, k) => [k, by[k] ? v : 0])); if (i === 9 && !out.some(o => G.HEROES[o.id].rar >= 3)) r = G.weighted([[3, 16], [4, 6]]); out.push(G.gainHero(G.pick(by[r]))); S.n.pull++; } return out; };
  /* 転生の候補 */
  G.rbPicks = h => { if (!h.pick) { const c = G.REBIRTH.filter(r => (h.pas[r.id] || 0) < r.max), o = []; while (o.length < 3 && c.length) o.push(c.splice(Math.floor(Math.random() * c.length), 1)[0].id); h.pick = o; } return h.pick; };
  G.rebirth = (id, rid) => { const h = G.S.heroes[id]; if (h.lv < G.rbNeed(h) || !G.rbPicks(h).includes(rid)) return false; h.pas[rid] = (h.pas[rid] || 0) + 1; h.rb++; h.lv = 1; h.exp = 0; h.pick = null; return true; };
  G.rbDesc = (r, n) => r.d.replace('{v}', ['sp', 'spRegen', 'startSp', 'killSp'].includes(r.k) ? r.v * n : G.pct(r.v * n, 1));
  G.promote = id => { const h = G.S.heroes[id]; if (h.rar >= 6) return false; const c = G.SHARD_COST[h.rar]; if (h.sh < c) return false; h.sh -= c; h.rar++; return true; };
  G.skCost = l => Math.ceil(l * 1.5); G.SKMAX = 30; G.skMul = l => 1 + (Math.min(l, 10) - 1) * .06 + Math.max(0, l - 10) * .03;
  G.formOf = () => G.FORMS.find(f => f.id === G.S.form) || G.FORMS[0];
})();
