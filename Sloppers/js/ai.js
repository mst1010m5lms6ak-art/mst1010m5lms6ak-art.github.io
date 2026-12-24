'use strict';
/* おまかせの判断。すべての行動の値打ちを見積もり、一番高いものを選ぶ */
(() => {
  /* 期待ダメージ */
  const est = (b, a, s, t) => { const c = b.crtOf(a, s); return b.base(a, s, t) * (s.h || 1) * (1 - b.missOf(a, s, t)) * (1 + c * (a.crtd + b.bv(a, 'crtd'))); };
  /* 味方が次の手番までに受けそうなダメージ */
  const danger = (b, me) => {
    const map = new Map(); const L = b.live(0); let ag = 0; for (const u of L) { map.set(u, 0); ag += b.aggro(u); } const until = b.delay(me); let boom = null;
    for (const f of b.live(1)) { let acts = Math.max(0, (until - f.av) / b.delay(f) + 1); if (f.av > until) continue; if (f.broken) acts = Math.max(0, acts - 1); if (acts <= 0) continue; const ch = f.chg; if (ch) boom = f; for (const u of L) { const g = u.guard; u.guard = 0; if (ch) { map.set(u, map.get(u) + est(b, f, ch, u)); acts = Math.max(0, acts - 1); } let sum = 0, w = 0; for (const s of f.sk) if (!s.charge && (s.k === 'phys' || s.k === 'mag')) { sum += est(b, f, s, u) * (s.t === 'all' ? 1 : b.aggro(u) / ag); w++; } if (w) map.set(u, map.get(u) + sum / w * acts); u.guard = g; } }
    return { map, boom };
  };
  G.aiAct = (b, a) => {
    const F = b.live(1), A = b.live(0), dead = b.al().filter(u => u.hp <= 0), { map, boom } = danger(b, a), foeHp = F.reduce((s, f) => s + f.hp, 0), best = { v: -1e9, s: a.basic, t: F[0] };
    let ref = 0; for (const f of F) ref = Math.max(ref, est(b, a, a.basic, f)); ref = Math.max(1, ref);
    let dps = 0; for (const u of A) dps += est(b, u, u.basic, F[0]) * 1.7; const left = foeHp / Math.max(1, dps), lf = Math.min(1, left / 3), big = F.some(f => f.tier >= 2);
    const full = a.sp / a.spMax, lam = (full > .85 ? .012 : .026) * (big ? 1 : .8) * (left < 1.2 ? .4 : 1);
    const soon = big && F.find(f => f.tier >= 2 && !f.broken && f.brk > 0 && f.brk < f.brkMax * .4), open = F.some(f => f.tier >= 2 && f.broken);
    const add = (v, s, t) => { v *= 1 + Math.random() * .03; if (v > best.v) { best.v = v; best.s = s; best.t = t; } };
    const cost = s => s.basic ? -15 * lam : s.sp * lam;
    const dmgV = (s, t) => { const e = est(b, a, s, t); let v = Math.min(e, t.hp + t.sh) / ref; if (e * .95 >= t.hp) v += .55 + (t.chg ? 3 : 0); else v += .12 * (1 - t.hp / t.max); const br = b.brOf(a, s, t) * (s.h || 1); if (br > 0 && !t.broken) { const g = Math.min(1, br / Math.max(1, t.brk)); v += Math.min(1, br / t.brkMax) * (t.tier >= 2 ? 2.4 : .5); if (g >= 1 && e < t.hp) v += t.chg ? 9 : t.tier >= 2 ? 2.2 : .5; else if (t.chg) v += g * 2.5; } return v; };
    const lifeV = u => { const need = 1 - u.hp / u.max, d = map.get(u) || 0; return need * need * 3 + (u.hp + u.sh < d * 1.15 ? 4.5 : u.hp + u.sh < d * 2 ? 1.6 : 0); };
    const bfV = (u, k, v) => { const have = u.b[k]; if (have && have.v > 0 && have.t > 1) return 0; const mag = u.cls >= 5, w = { atk: mag ? .05 : 1, int: mag ? 1 : u.cls === 4 ? .2 : .05, def: .5, res: .5, spd: 1.2, crt: 1.1, crtd: .6, avd: .35, regen: 3.4 }[k] || .3; return v * w * 3.1 * lf; };
    const extra = (s, T) => { const x = s.x || {}; let v = 0; if (s.bf) for (const u of s.k === 'phys' || s.k === 'mag' ? A : T) for (const [k, q] of s.bf) v += bfV(u, k, q); if (x.stat) for (const u of T) v += bfV(u, x.stat, .2); if (x.shieldParty) for (const u of A) { const d = (map.get(u) || 0) / u.max; if (u.sh < u.max * x.shieldParty * .5) v += Math.min(x.shieldParty, d + .04) * 5 * Math.min(1, lf + .3) + (u.hp < (map.get(u) || 0) ? 1 : 0); } if (x.shieldSelf && a.sh <= 0) v += .3; if (x.cleanse) for (const u of T) v += Math.min(x.cleanse, Object.keys(u.a).length) * .5; if (x.cleanseAll) for (const u of A) v += Object.keys(u.a).length * .45; if (x.tauntSelf && a.taunt <= 1) { const weak = A.filter(u => u !== a && u.hp < u.max * .55).length; if (a.hp > a.max * .45) v += .15 + weak * .5; else v -= .4; } if (x.spParty) for (const u of A) if (u !== a) v += Math.min(x.spParty, u.spMax - u.sp) * .012; return v; };
    const ailV = (s, t) => { if (!s.st || t.a[s.st[0]]) return 0; const k = s.st[0], c = s.st[1] * (t.wa === k ? 1.3 : .8) * [1, 1, .8, .6][t.tier], alive = Math.min(1, t.hp / (ref * 4)); return c * alive * ({ burn: 1, poison: 1.3, bleed: 1, shock: 1.1, slow: .8, blind: .7 }[k]) * (s.t === 'all' ? .7 : 1); };
    const dbV = (s, t) => { let v = 0; if (s.db) for (const [k, q] of s.db) if (!(t.b[k] && t.b[k].v < 0 && t.b[k].t > 1)) v += q * (k === 'def' || k === 'res' ? 5 : 3.2) * Math.min(1, t.hp / (ref * 7)) * (t.tier >= 2 ? 1 : .5); return v; };
    for (const s of [a.basic, ...a.sk]) {
      if (!b.ok(a, s)) continue; let c = cost(s); if (soon && !open && s.sp >= 40 && s.k !== 'heal') c += 1.6;
      if (s.k === 'phys' || s.k === 'mag') { if (s.t === 'all') { let v = 0; for (const f of F) v += dmgV(s, f) + ailV(s, f) + dbV(s, f) + (s.x && s.x.delay ? .2 : 0); add(v + extra(s, F) - c, s, F[0]); } else for (const f of F) add(dmgV(s, f) + ailV(s, f) + dbV(s, f) + (s.x && s.x.delay ? .3 : 0) + extra(s, [f]) - c, s, f); }
      else if (s.k === 'heal') { const h = b.st(a, 'int') * s.m * 1.15 * (1 + (a.p.heal || 0)); const val = u => Math.min(1, Math.min(h, u.max - u.hp) / u.max * 2.2) * lifeV(u) * 1.5; if (s.t === 'party') { let v = 0; for (const u of A) v += val(u); if (s.x && s.x.revive) v += dead.length * 7; add(v + extra(s, A) - c, s, a); } else for (const u of A) add(val(u) + extra(s, [u]) - c, s, u); }
      else { const T = s.t === 'party' ? A : [a]; add(extra(s, T) - c - .25, s, a); }
    }
    /* 防御: 大技が来る時、次で倒れそうな時 */
    const md = map.get(a) || 0; let g = -.6; if (boom && boom.av < b.delay(a)) { g = 1.2 + Math.min(2.5, md / a.max * 3); if (a.hp + a.sh < md && a.hp + a.sh > md * .5) g += 4; } else if (a.hp + a.sh < md && a.hp + a.sh > md * .5 && a.hp < a.max * .5) g = 1.1; if (full > .95) g -= .3; add(g, 'guard', a);
    return [best.s, best.t];
  };
})();
