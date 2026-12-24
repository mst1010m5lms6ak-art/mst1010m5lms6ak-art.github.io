'use strict';
/* 戦闘の計算だけを行う。画面のことは知らない。結果は出来事の並びで返す */
(() => {
  /* 通常攻撃と防御 */
  const BASIC = { sword: ['斬る', 'cut'], axe: ['叩き斬る', 'bash'], dagger: ['切りつける', 'claw'], bow: ['射る', 'arrows'], gun: ['撃つ', 'shots'], staff: ['術弾', 'marble'], mace: ['打つ', 'bash'], lantern: ['灯す', 'light'] };
  const wheel = (a, b) => (a === 0 && b === 2) || (a === 2 && b === 1) || (a === 1 && b === 0) || (a === 3 && b === 4) || (a === 4 && b === 3);
  const AILMOD = { burn: 'res' };

  class Battle {
    /* o: {party:[id..], foes:[{id,L,k}], extra:[加護], boss:真なら強敵扱い} */
    constructor(o) {
      this.u = []; this.time = 0; this.turn = 0; this.over = 0; this.o = o; const F = G.formOf(), fe = F.e; let n = 0;
      o.party.forEach((id, slot) => {
        if (!id) return; const row = F.row[slot], ex = (o.extra || []).slice(); const st = G.stats(id, ex, row), h = G.S.heroes[id], d = G.HEROES[id], p = Object.assign({}, st.p); const add = (k, v) => { p[k] = (p[k] || 0) + v; };
        if (fe.spd) st.spd = Math.round(st.spd * (1 + fe.spd)); if (fe.crt) st.crt = Math.min(.9, st.crt + fe.crt); if (fe.dmg) add('dmg', fe.dmg); if (fe.cut) add('cut', fe.cut); if (!row && fe.frontDmg) add('dmg', fe.frontDmg); if (!row && fe.frontDef) { st.def *= 1 + fe.frontDef; st.res *= 1 + fe.frontDef; } if (row && fe.backHeal) add('heal', fe.backHeal); if (row && fe.backCut) add('cut', fe.backCut); if (row && fe.backSp) add('spRegen', fe.backSp); if (!row && p.frontCut) add('cut', p.frontCut);
        const c = o.carry && o.carry[id]; const u = this.mk(0, n++, id, d.n, h.lv, d.el, st, p); u.row = row; u.slot = slot; u.cls = d.cls; u.lvS = h.sk; const w = d.look.weapon; u.basic = { n: BASIC[w][0], fx: BASIC[w][1], k: d.cls >= 5 ? 'mag' : 'phys', t: 'one', m: 1, h: 1, br: 12, sp: 0, basic: 1 }; u.sk = d.sk.map((s, i) => Object.assign({}, s, { i, m: (s.m || 0) * G.skMul(h.sk[i]), lvb: 1 + (h.sk[i] - 1) * .04 }));
        u.sp = Math.min(u.spMax, 40 + (p.startSp || 0)); if (c) { u.hp = Math.max(1, Math.round(u.max * c.hp)); u.sp = Math.min(u.spMax, Math.max(u.sp, c.sp)); if (c.hp <= 0) u.hp = 0; } if (p.startShield) u.sh = u.max * p.startShield; u.av *= 1 - Math.min(.9, p.first || 0);
      });
      for (const a of this.al()) { const p = a.p; if (p.auraCut) this.al().forEach(b => { b.p.cut = (b.p.cut || 0) + p.auraCut; }); if (p.auraAvd) this.al().forEach(b => { b.avd *= 1 + p.auraAvd; }); }
      o.foes.forEach((f, i) => { const s = G.makeFoe(f.id, f.L, f.k || 1), d = G.FOES[f.id], u = this.mk(1, i, f.id, d.n, s.lv, d.el, s, s.p); u.wk = d.wk; u.wa = d.wa; u.tier = d.tier; u.brkMax = u.brk = s.brk; u.row = 0; u.slot = i; u.sk = d.sk.map((q, k) => Object.assign({ h: 1, t: 'one', br: 0, sp: 0, i: k, lvb: 1 }, q)); u.cd = d.sk.map(q => q.charge ? 3 : q.cd ? 1 : 0); u.basic = u.sk[0]; });
      const same = {}; for (const f of this.foes()) { const k = f.id; same[k] = (same[k] || 0) + 1; } const seen = {}; for (const f of this.foes()) if (same[f.id] > 1) { seen[f.id] = (seen[f.id] || 0) + 1; f.n += 'ＡＢＣＤＥ'[seen[f.id] - 1]; }
    }
    mk(side, i, id, n, lv, el, st, p) { const u = { side, i, id, n, lv, el, max: Math.floor(st.hp), hp: Math.floor(st.hp), atk: st.atk, def: st.def, int: st.int, res: st.res, spd: st.spd, avd: st.avd, crt: st.crt, crtd: st.crtd, spMax: Math.round(st.sp || 0), sp: 0, p, sh: 0, b: {}, a: {}, brk: 0, brkMax: 0, broken: 0, guard: 0, taunt: 0, turns: 0, chg: null, rev: p.revive || 0, tier: 0 }; u.av = 9000 / Math.max(30, st.spd) * (.85 + Math.random() * .3); this.u.push(u); return u; }
    al() { return this.u.filter(u => !u.side); } foes() { return this.u.filter(u => u.side); }
    live(s) { return this.u.filter(u => u.side === s && u.hp > 0); }
    spd(u) { return G.clamp(u.spd * (1 + this.bv(u, 'spd')) * (u.a.slow ? .7 : 1), 35, 420); }
    bv(u, k) { const b = u.b[k]; return b ? b.v : 0; }
    st(u, k) { let v = u[k] * (1 + this.bv(u, k)); if (k === 'res' && u.a.burn) v *= .85; return Math.max(1, v); }
    delay(u) { return 10000 / this.spd(u); }
    /* 次の手番 */
    next() { let m = null; for (const u of this.u) if (u.hp > 0 && (!m || u.av < m.av)) m = u; const d = m.av; for (const u of this.u) if (u.hp > 0) u.av -= d; this.time += d; this.turn++; return m; }
    order(n, cur) { const l = this.u.filter(u => u.hp > 0).map(u => ({ u, av: u === cur ? this.delay(u) : u.av, d: this.delay(u) })), o = cur ? [cur] : []; while (o.length < n && l.length) { let m = l[0]; for (const x of l) if (x.av < m.av) m = x; o.push(m.u); m.av += m.d; } return o; }
    /* 手番の始まり。動けない時は skip を返す */
    begin(u, ev) {
      u.guard = 0; u.turns++; const p = u.p; if (u.taunt > 0) u.taunt--;
      if (!u.side) { const g = 8 + (p.spRegen || 0); u.sp = Math.min(u.spMax, u.sp + g); }
      const rg = (p.regen || 0) + this.bv(u, 'regen'); if (rg > 0 && u.hp < u.max) this.heal(u, u, u.max * rg, ev, 1);
      for (const k of ['poison', 'burn']) { const a = u.a[k]; if (!a || u.hp <= 0) continue; const cap = [.05, .04, .015, .006][u.tier]; let d = k === 'poison' ? u.max * cap * (1 + a.up) : a.v; this.raw(u, d, ev, k); }
      for (const k in u.b) if (--u.b[k].t <= 0) { delete u.b[k]; ev.push({ e: 'buffend', u, k }); }
      if (u.hp <= 0) { this.check(); return 'dead'; }
      if (u.broken) { u.broken = 0; u.brkMax = Math.round(u.brkMax * (u.tier === 3 ? 1.12 : 1.05)); u.brk = u.brkMax; ev.push({ e: 'recover', u }); return this.pass(u, ev); }
      if (u.a.shock && Math.random() < (u.tier === 3 ? .12 : .25)) { ev.push({ e: 'stun', u }); return this.pass(u, ev); }
      return null;
    }
    pass(u, ev) { this.end(u, ev); return 'skip'; }
    end(u, ev, again) { for (const k in u.a) if (--u.a[k].t <= 0) { delete u.a[k]; ev.push({ e: 'ailend', u, k }); } u.av = u.hp > 0 ? (again ? 1 : this.delay(u)) : 1e9; this.check(); }
    check() { if (!this.live(1).length) this.over = 1; else if (!this.live(0).length) this.over = 2; return this.over; }
    el(a, s, t) { let r = 1; if (t.side) { if (t.wk.includes(a.el)) r = 1.5; else if (t.el === a.el && a.el !== 5) r = .8; } else r = wheel(a.el, t.el) ? 1.2 : wheel(t.el, a.el) ? .85 : 1; return r; }
    /* 乱数を除いた1発のダメージ */
    base(a, s, t) {
      const ph = s.k === 'phys', p = a.p, q = t.p; let A = this.st(a, ph ? 'atk' : 'int'); const D = this.st(t, ph ? 'def' : 'res'); if (s.x && s.x.defAdd) A += this.st(a, 'def') * .8 * s.x.defAdd;
      let m = A * s.m * (A / (A + D)) * 1.7 * this.el(a, s, t), k = 1 + (p.dmg || 0) + (ph ? p.phys || 0 : p.mag || 0) + (p.el || 0);
      if (s.t === 'all') k += p.aoe || 0; if (s.h >= 3) k += p.multi || 0; if (t.broken) k += p.vsBreak || 0; else if (t.brkMax && p.vsGuard) k += p.vsGuard; if (t.hp > t.max * .8) k += p.vsFull || 0; if (a.hp < a.max * .5) k += p.lowHp || 0; if (a.turns >= 4) k += p.late || 0; if (p.ramp) k += p.ramp * Math.min(10, a.turns); if (t.tier >= 2) k += p.vsBoss || 0; if (t.a.burn) k += p.vsBurn || 0; if (t.a.slow) k += p.vsSlow || 0; if (t.a.shock) k += p.vsShock || 0;
      if (s.x) { if (s.x.perStatus) k += s.x.perStatus * Object.keys(t.a).length; if (s.x.execute && t.hp < t.max * .4) k += s.x.execute; }
      m *= k; if (t.broken) m *= 1.6; let c = 1 - Math.min(.7, q.cut || 0); if (t.guard) c *= .5 - Math.min(.35, q.guardCut || 0); return m * c;
    }
    crtOf(a, s) { return Math.min(.9, a.crt + this.bv(a, 'crt') + (s.x && s.x.critUp || 0)); }
    missOf(a, s, t) { if (s.k !== 'phys') return 0; const v = t.avd * (1 + this.bv(t, 'avd')); let m = Math.min(.45, v / (v + 190)); if (t.broken || t.a.shock) m = 0; if (a.a.blind) m = 1 - (1 - m) * .65; return m; }
    brOf(a, s, t) { if (!t.brkMax || t.broken) return 0; const w = t.wk.includes(a.el); return (s.br || 0) * (w ? 1.7 : .7) * (1 + (a.p.brk || 0)) * (t.a.shock ? 1.3 : 1); }
    raw(t, d, ev, why) { d = Math.max(1, Math.floor(d)); const real = Math.min(t.hp, d); t.hp -= real; ev.push({ e: 'dot', u: t, d, k: why, hp: t.hp }); if (t.hp <= 0) this.die(t, ev); }
    die(t, ev) { if (t.rev > 0) { t.hp = Math.max(1, Math.floor(t.max * Math.min(1, t.rev))); t.rev = 0; ev.push({ e: 'revive', u: t, hp: t.hp }); return; } t.hp = 0; t.a = {}; t.b = {}; t.sh = 0; t.chg = null; t.broken = 0; t.av = 1e9; ev.push({ e: 'die', u: t }); }
    heal(a, t, v, ev, quiet) { v = Math.floor(v); const o = t.hp; t.hp = Math.min(t.max, t.hp + v); ev.push({ e: 'heal', u: t, d: v, got: t.hp - o, hp: t.hp, q: quiet }); return t.hp - o; }
    hit(a, s, t, ev, hi) {
      if (Math.random() < this.missOf(a, s, t)) { ev.push({ e: 'miss', u: t, a, hi }); return 0; }
      const cr = Math.random() < this.crtOf(a, s); let d = this.base(a, s, t) * (.95 + Math.random() * .1) * (cr ? 1 + a.crtd + this.bv(a, 'crtd') : 1); d = Math.max(1, Math.floor(d)); let sh = 0; if (t.sh > 0) { sh = Math.min(t.sh, d); t.sh -= sh; } const real = Math.min(t.hp, d - sh); t.hp -= real; const br = this.brOf(a, s, t); if (br) t.brk = Math.max(0, t.brk - br);
      ev.push({ e: 'hit', u: t, a, d, cr, wk: t.side ? t.wk.includes(a.el) : 0, hp: t.hp, sh: t.sh, ab: sh > 0 && real <= 0, brk: t.brk, hi });
      if (a.p.drain && real > 0) this.heal(a, a, d * a.p.drain, ev, 1);
      if (t.hp <= 0) { this.die(t, ev); if (a.p.killSp && t.hp <= 0) a.sp = Math.min(a.spMax, a.sp + a.p.killSp); }
      else if (t.brkMax && !t.broken && t.brk <= 0) { t.broken = 1; const c = !!t.chg; t.chg = null; t.av += this.delay(t) * .55; ev.push({ e: 'break', u: t, c }); if (!a.side) { G.S.n.brk++; if (a.p.brkSp) a.sp = Math.min(a.spMax, a.sp + a.p.brkSp); } }
      return d;
    }
    ail(a, t, k, ch, turns, ev, s) { if (t.hp <= 0) return; const im = t.p.imm || ''; if (im.includes(k)) return; let c = ch * (t.side ? (t.wa === k ? 1.4 : .85) * [1, 1, .8, .6][t.tier] : 1 - Math.min(.85, t.p.ailRes || 0)); if (k === 'burn') c += a.p.burnUp || 0; if (Math.random() >= c) return; const pw = Math.max(this.st(a, 'atk'), this.st(a, 'int')) * (a.side ? .28 : .6) * (1 + (a.p.dot || 0) + (k === 'bleed' ? a.p.bleedUp || 0 : 0)); t.a[k] = { t: turns, v: Math.max(pw, t.a[k] ? t.a[k].v : 0), up: a.p.dot || 0 }; ev.push({ e: 'ail', u: t, k }); }
    buff(t, k, v, n, ev) { const o = t.b[k]; if (o && v > 0 && o.v > v) { o.t = Math.max(o.t, n); } else if (o && o.v > 0 && v < 0) t.b[k] = { v: o.v + v, t: n }; else t.b[k] = { v: o && o.v < 0 && v > 0 ? o.v + v : v, t: n }; if (Math.abs(t.b[k].v) < .001) delete t.b[k]; ev.push({ e: 'buff', u: t, k, v }); }
    targets(a, s, t) { const o = a.side ? 0 : 1; return s.k === 'heal' || s.k === 'buff' ? s.t === 'party' || (a.side && s.k !== 'heal' && s.t === 'all') ? this.live(a.side) : s.t === 'self' || a.side ? [a] : [t] : s.t === 'all' ? this.live(o) : [t]; }
    /* 技を使う */
    use(a, s, t) {
      const ev = [], x = s.x || {}; if (s === 'guard') { a.guard = 1; a.sp = Math.min(a.spMax, a.sp + 20); ev.push({ e: 'guard', u: a }); this.end(a, ev); return ev; }
      if (a.side && s.charge && !a.chg) { a.chg = s; a.cd[s.i] = s.cd; ev.push({ e: 'charge', u: a, s }); this.end(a, ev); return ev; }
      a.chg = null; if (!a.side) { a.sp = s.basic ? Math.min(a.spMax, a.sp + 15) : a.sp - s.sp; } else if (s.cd) a.cd[s.i] = s.cd;
      if (t && t.hp <= 0 && s.k !== 'heal') t = this.live(t.side)[0]; const T = this.targets(a, s, t); ev.push({ e: 'use', u: a, s, T: T.slice() });
      if (s.k === 'phys' || s.k === 'mag') {
        for (let h = 0; h < (s.h || 1); h++) { for (let q of T) { if (q.hp <= 0) { if (s.t === 'one') { const n = this.live(q.side); if (!n.length) break; q = T[0] = n[Math.floor(Math.random() * n.length)]; } else continue; } this.hit(a, s, q, ev, h); if (a.hp <= 0) break; } }
        for (const q of T) if (q.hp > 0) { if (s.st) this.ail(a, q, s.st[0], s.st[1] * (s.lvb || 1), s.st[2], ev, s); if (s.db) for (const [k, v, n] of s.db) this.buff(q, k, -v * (q.tier === 3 ? .7 : 1), n, ev); if (x.delay && !q.broken) { q.av += this.delay(q) * x.delay * (q.tier === 3 ? .5 : 1); ev.push({ e: 'delay', u: q }); } }
      } else if (s.k === 'heal') {
        if (a.side) this.heal(a, a, a.max * s.m, ev); else { const v = this.st(a, 'int') * s.m * 1.15 * (1 + (a.p.heal || 0)); if (x.revive) for (const q of this.al()) if (q.hp <= 0) { q.hp = Math.max(1, Math.floor(q.max * x.revive)); q.av = this.delay(q) * .6; ev.push({ e: 'revive', u: q, hp: q.hp }); T.push(q); } for (const q of T) if (q.hp > 0) { this.heal(a, q, v * (.97 + Math.random() * .06), ev); if (a.p.healSp && q !== a) q.sp = Math.min(q.spMax, q.sp + a.p.healSp); } }
      }
      const P = x.shieldParty || x.cleanseAll || x.spParty ? this.live(a.side) : T;
      if (s.bf) for (const q of s.k === 'phys' || s.k === 'mag' ? this.live(a.side) : T) for (const [k, v, n] of s.bf) if (q.hp > 0) this.buff(q, k, v * (s.lvb || 1), n + (q === a ? 1 : 0), ev);
      if (x.stat) for (const q of T) if (q.hp > 0) this.buff(q, x.stat, .2 * s.lvb, 3, ev);
      if (x.tauntSelf) { a.taunt = x.tauntSelf + 1; ev.push({ e: 'taunt', u: a }); }
      const shd = (q, r) => { q.sh = Math.max(q.sh, Math.floor(q.max * r * (s.lvb || 1))); ev.push({ e: 'shield', u: q, sh: q.sh }); }; if (x.shieldParty) for (const q of this.live(a.side)) shd(q, x.shieldParty); if (x.shieldSelf) shd(a, x.shieldSelf);
      if (x.cleanseAll) for (const q of this.live(a.side)) this.clean(q, 9, ev); if (x.cleanse) for (const q of T) this.clean(q, x.cleanse, ev); if (x.spParty) for (const q of this.live(a.side)) if (q !== a) { q.sp = Math.min(q.spMax, q.sp + x.spParty); ev.push({ e: 'sp', u: q }); }
      if (a.a.bleed && a.hp > 0) this.raw(a, a.a.bleed.v, ev, 'bleed');
      const ag = !a.side && a.hp > 0 && a.p.again && Math.random() < Math.min(.5, a.p.again); if (ag) ev.push({ e: 'again', u: a }); this.end(a, ev, ag); return ev;
    }
    clean(q, n, ev) { for (const k of Object.keys(q.a)) if (n-- > 0) { delete q.a[k]; ev.push({ e: 'ailend', u: q, k }); } }
    ok(a, s) { return s === 'guard' || s.basic || a.sp >= s.sp; }
    /* 狙われやすさ */
    aggro(u) { return (u.taunt > 0 ? 12 : 1) * (u.row ? 1 : 2.6) * (u.cls === 0 ? 1.3 : 1); }
    pickTarget() { return G.weighted(this.live(0).map(u => [u, this.aggro(u)])); }
    /* 敵の行動 */
    foeAct(a) {
      if (a.chg) { const s = a.chg; return [s, this.pickTarget()]; } for (let i = 0; i < a.cd.length; i++) if (a.cd[i] > 0) a.cd[i]--;
      const c = []; a.sk.forEach((s, i) => { if (a.cd[i] > 0) return; let w = s.cd ? 2.4 : 1.4; if (s.charge) w = a.hp < a.max * .9 && this.live(0).length ? 6 : 0; if (s.k === 'heal') w = a.hp < a.max * .6 ? 3 : 0; if (s.k === 'buff' && s.bf.every(b => a.b[b[0]])) w = 0; if (s.t === 'all' && s.k !== 'buff' && this.live(0).length < 2) w *= .5; if (w) c.push([s, w]); });
      return [c.length ? G.weighted(c) : a.sk[0], this.pickTarget()];
    }
  }
  G.Battle = Battle;
})();
