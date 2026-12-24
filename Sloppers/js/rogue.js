'use strict';
/* 戦闘のごほうび、サカサ井戸の進行 */
(() => {
  /* 戦闘に勝った時の受け取りをまとめて行う。o:{foes,reg,luck,boss,stage} */
  G.reward = o => {
    const S = G.S, res = { exp: 0, gold: 0, up: [], got: [], items: [] }; let luck = (o.luck || 0) + S.rank * .05, gm = 1; for (const h of S.party) if (h) { const p = G.passives(h); luck += (p.luck || 0) * 1.5; gm += p.gold || 0; }
    const cnt = {}; const add = (k, n) => { if (n > 0) { cnt[k] = (cnt[k] || 0) + n; } };
    for (const f of o.foes) { const d = G.FOES[f.id], L = f.L, t = d.tier, g = G.grow(L.lv) * Math.sqrt(L.mul); res.exp += G.expOf(L.lv, t) * Math.sqrt(L.mul); res.gold += Math.ceil(9 * g * [0, 1, 6, 25][t] * (.85 + Math.random() * .3) * gm); G.dexHit(f.id, L.lv);
      const n = t === 3 ? 3 : t === 2 ? 2 : Math.random() < .17 ? 1 : 0; for (let i = 0; i < n; i++) { const w = i === 0 && Math.random() < .5 ? G.HEROES[G.pick(S.party.filter(Boolean))].look.weapon : null; res.items.push(G.gainItem(G.makeItem({ slot: w && Math.random() < .5 ? 0 : G.irand(0, 2), w, reg: d.reg, lv: L.lv * Math.pow(L.mul, .55), rar: G.rollRar(luck + (t - 1) * .9, t === 3 ? 2 : t === 2 ? 1 : 0) }))); }
      if (t === 1) { if (Math.random() < .4) add('m' + d.reg, 1); if (Math.random() < .3) add('th', 1); if (Math.random() < .3) add('stone', G.irand(1, 2)); if (Math.random() < .045) add('book', 1); if (Math.random() < .035) add('pin', 1); } else if (t === 2) { add('m' + d.reg, 4); add('th', 8); add('stone', 8); add('book', 1); add('pin', 1); } else { const st = o.stage || 1; add('m' + d.reg, 10 + Math.min(20, st)); add('th', o.first ? 60 : 25); add('stone', 20 + st * 2); add('book', 3); add('pin', 3); add('seal', o.first ? 2 : 1); if (Math.random() < .3 || (o.first && st % 3 === 1)) res.items.push(G.gainItem(G.makeItem({ slot: G.irand(1, 2), reg: d.reg, lv: L.lv * Math.pow(L.mul, .55), rar: G.rollRar(luck + 2, 3), u: f.id }))); } }
    res.exp = Math.floor(res.exp); S.gold += res.gold; for (const k in cnt) { if (k[0] === 'm' && k.length === 2) S.mats[+k[1]] += cnt[k]; else S[k] += cnt[k]; res.got.push([k, cnt[k]]); }
    for (const id in S.heroes) { const h = S.heroes[id], b = h.lv, m = (S.party.includes(id) ? 1 : .35) * (1 + .15 * h.rb) * (1 + (G.passives(id).exp || 0)); const u = G.addExp(id, res.exp * m); if (u && S.party.includes(id)) res.up.push([id, b, h.lv]); } S.n.win++; return res;
  };

  /* サカサ井戸 */
  const TY = { fight: ['戦い', 'sword'], hard: ['強敵', 'skull'], rest: ['たき火', 'tent'], box: ['宝', 'box'], shrine: ['祠', 'exp'], ev: ['気配', 'ask'], boss: ['主', 'horn'] }; G.WELLT = TY;
  const roll = r => { const d = r.d; if (d % 10 === 0) return ['boss']; if (d % 5 === 0) return ['hard', 'rest']; const o = ['fight'], c = [['hard', 1.4], ['rest', 1.5], ['box', 1.5], ['shrine', 1.1], ['ev', 1.6], ['fight', 2]]; while (o.length < 3) { const k = G.weighted(c); if (!o.includes(k) || k === 'fight') o.push(k); } return o.sort(() => Math.random() - .5); };
  G.well = {
    start(d) { const S = G.S, r = S.well.run = { d, hp: {}, sp: {}, b: [], c: null, st: 'path', pk: null, reg: G.irand(0, 5), w: 0, rv: 1 }; for (const h of S.party) if (h) { r.hp[h] = 1; r.sp[h] = 40; } r.c = roll(r); const free = Math.min(6, Math.floor((d - 1) / 10)); for (let i = 0; i < free; i++) r.b.push(this.pick(1)[0]); return r; },
    pick(n) { const o = []; while (o.length < n) { const rr = G.weighted([[0, 6], [1, 3.4], [2, .9]]), b = G.pick(G.BOONS.filter(q => q.r === rr)); if (b && !o.includes(b.id)) o.push(b.id); } return o; },
    extra() { const o = []; for (const id of G.S.well.run.b) o.push(G.BOONS.find(b => b.id === id).e); return o; },
    foes(k) { const r = G.S.well.run, L = G.wellLv(r.d), reg = r.reg; if (k === 'boss') return [{ id: G.FOE_BY_REG[reg].b, L, k: .5 }]; if (k === 'hard') return [{ id: G.FOE_BY_REG[reg].s, L, k: .85 }].concat(r.d > 12 ? [{ id: G.pick(G.FOE_BY_REG[reg].n), L }] : []); return Array.from({ length: G.irand(3, r.d > 8 ? 5 : 4) }, () => ({ id: G.pick(G.FOE_BY_REG[reg].n), L })); },
    next() { const S = G.S, r = S.well.run; S.well.best = Math.max(S.well.best, r.d); r.d++; if (r.d % 5 === 1) r.reg = (r.reg + G.irand(1, 5)) % 6; r.st = 'path'; r.pk = null; r.c = roll(r); },
    heal(v) { const r = G.S.well.run; for (const h in r.hp) r.hp[h] = Math.min(1, Math.max(0, r.hp[h]) + v); }, luck() { return G.S.well.run.d * .03 + .25; }, end() { G.S.well.run = null; }
  };
  G.boonDesc = b => { const k = Object.keys(b.e)[0], v = b.e[k]; return b.d.replace('{v}', ['spRegen'].includes(k) ? v : G.pct(v)); };
  G.cleanRun = (q, s) => { if (!q || typeof q !== 'object') return null; const N = (v, a, b, d) => typeof v === 'number' && isFinite(v) ? Math.min(b, Math.max(a, v)) : d, r = { d: Math.floor(N(q.d, 1, s.well ? 1e6 : 1e6, 1)), hp: {}, sp: {}, b: [], c: null, st: ['path', 'boon', 'ev'].includes(q.st) ? q.st : 'path', pk: null, reg: Math.floor(N(q.reg, 0, 5, 0)), w: Math.floor(N(q.w, 0, 1e6, 0)), rv: 1 }; for (const h of s.party) if (h) { r.hp[h] = N(q.hp && q.hp[h], 0, 1, 1); r.sp[h] = N(q.sp && q.sp[h], 0, 999, 40); } const ok = id => G.BOONS.some(b => b.id === id); r.b = (Array.isArray(q.b) ? q.b : []).filter(ok).slice(0, 400); if (r.st === 'boon') { const p = (Array.isArray(q.pk) ? q.pk : []).filter(ok).slice(0, 3); r.pk = p.length ? p : G.well.pick(3); } if (r.st === 'ev') r.pk = Math.floor(N(q.pk, 0, G.WELL_EV.length - 1, 0)); const c = (Array.isArray(q.c) ? q.c : []).filter(k => Object.prototype.hasOwnProperty.call(TY, k)).slice(0, 3); r.c = c.length ? c : roll(r); return r; };
})();
