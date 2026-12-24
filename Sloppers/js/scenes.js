'use strict';
/* 上半分の場面: 戦闘と、各画面の飾り舞台 */
(() => {
  const F = G.fx, K = G.FXC, R = G.gl; const arenas = new Map();
  /* 戦場は使い回す。古い物から捨てる */
  G.arena = (r, seed, kind) => { const k = r + '/' + seed + '/' + (kind || ''); let z = arenas.get(k); if (z) { arenas.delete(k); arenas.set(k, z); return z; } z = G.makeArena(r, seed, kind); arenas.set(k, z); if (arenas.size > 5) { const o = arenas.keys().next().value; R.freeZone(arenas.get(o)); arenas.delete(o); } return z; };
  G.look = (reg, o = {}) => { const g = G.REG[reg]; R.fog = g.fog; R.grade = g.grade; R.bloom = g.bloom; R.dof = o.dof || [.1, .5, .62, 1]; R.fogR = o.fogR || [22, 58]; R.lift = [0, 0, 0]; if (o.well) { R.fog = [.09, .12, .15]; R.grade = [.94, 1, 1.06]; R.fogR = [22, 44]; } };

  const heroH = 2, HS = 1; const foeS = { 1: 1, 2: 1, 3: 1 };
  const mkV = (u, x, z) => { const hero = !u.side, a = hero ? null : G.atlas.get('f:' + u.id), s = hero ? HS : foeS[u.tier], h = hero ? heroH : a.h / 16 * s; return { u, x, z, hx: x, hz: z, y: 0, h, s, r: hero ? .9 : Math.min(2.6, Math.max(.8, a.w / 34 * s)), pose: 'ready', tint: 0, tc: K.red, a: u.hp > 0 ? 1 : 0, hp: u.hp, hpT: u.hp, sh: u.sh, brk: u.brk, ox: 0, ph: Math.random() * 6, dead: u.hp <= 0, lean: 0, sq: 0 }; };
  const body = v => ({ x: v.x, y: v.h * .5, z: v.z, r: v.r, side: v.u.side, el: v.u.el });

  class BattleScene {
    constructor(o) { this.o = o; const kind = o.kind || 0; this.z = G.arena(o.reg, o.seed || 1, kind); this.b = new G.Battle(o); this.v = new Map(); this.t = 0; this.zoom = 0; this.cx = 0; this.dimT = 1; this.dim = 1; this.auto = G.S.opts.auto; this.esc = false;
      const f = this.b.foes(), big = f.some(u => u.tier === 3), n = f.length; f.forEach((u, i) => { let x, z; if (u.tier === 3) { x = 11.4; z = 13.4; } else if (n === 1) { x = 11.8; z = 13.8; } else { const back = i >= Math.ceil(n / 2), c = back ? n - Math.ceil(n / 2) : Math.ceil(n / 2), k = back ? i - Math.ceil(n / 2) : i; x = (back ? 9.1 : 12.9) - k * (c > 2 ? .85 : 1.1); z = 13.9 + (k - (c - 1) / 2) * (c > 2 ? 2 : 2.5) + (back ? .5 : 0); } this.v.set(u, mkV(u, x, z)); });
      for (const u of this.b.al()) this.v.set(u, mkV(u, 16.9 + (u.row ? 1.9 : 0) + u.slot * .56, 11.7 + u.slot * 1.42)); this.list = [...this.v.values()].sort((a, b) => a.z - b.z); F.clear(); F.nums.length = 0; this.big = big; }
    enter() { R.useZone(this.z); G.look(this.o.reg, { well: this.o.kind === 'well' }); F.weather(this.o.kind === 'well' ? '' : G.REG[this.o.reg].wx); }
    /* 1手ずつ進める */
    async run(ui) {
      const b = this.b; this.ui = ui; ui.open(this); ui.sync(this); for (const v of this.list) { if (v.u.side) { v.ox = -5; } else v.ox = 5; v.enter = 1; } await G.sleep(.55);
      while (!b.over && !this.esc) {
        const u = b.next(), ev = [], r = b.begin(u, ev); ui.order(b.order(8, u)); if (ev.length) await this.small(ev); if (b.over) break; if (r) { ui.sync(this); await G.sleep(.16); continue; }
        let act; if (u.side) act = b.foeAct(u); else { this.turn = u; ui.sync(this); if (this.auto) { ui.fill(u); await G.sleep(.1); act = G.aiAct(b, u); } else act = await ui.ask(this, u); if (this.esc) break; }
        await this.play(u, act[0], b.use(u, act[0], act[1])); this.turn = null; ui.sync(this);
      }
      this.turn = null; const win = b.over === 1; if (win) { for (const v of this.list) if (!v.u.side && v.u.hp > 0) { v.pose = 'win'; v.jump = Math.random() * .2; } ui.banner(''); await G.sleep(.35); } else if (!this.esc) await G.sleep(.7);
      return { win, esc: this.esc, carry: Object.fromEntries(b.al().map(u => [u.id, { hp: u.hp / u.max, sp: u.sp }])) };
    }
    async small(ev) { let w = 0; for (const e of ev) { this.apply(e); if (e.e === 'dot') w = .24; if (e.e === 'recover' || e.e === 'stun') w = .4; } this.ui.sync(this); if (w) await G.sleep(w); }
    async play(a, s, ev) {
      const v = this.v.get(a), ui = this.ui, d = a.side ? 1 : -1; if (s === 'guard') { v.pose = 'ready'; ui.banner('防御', a); F.play('ward', body(v), [body(v)]); G.audio.se('guard'); this.apply(ev[0]); await G.sleep(.42); return; }
      if (ev[0].e === 'charge') { ui.banner(s.n + 'の構え', a, 1); G.audio.se('charge'); v.chg = 1; F.ring(v.x, v.h * .5, v.z, K.fire, { w: 7, s: 1.2, s1: .2, life: .7 }); await G.sleep(.85); return; }
      const use = ev[0], T = use.T.map(t => this.v.get(t)), grand = !a.side && s.sp >= 48; v.chg = 0; if (!s.basic) ui.banner(s.n, a, grand ? 2 : 0); if (grand) { this.dimT = .5; ui.cutin(a, s.n); G.audio.se('grand'); v.pose = 'cast'; F.play('charge', body(v), [body(v)]); await G.sleep(.62); }
      const near = s.k === 'phys' && ['bash', 'claw', 'cut', 'fireslash', 'darkslash', 'execute', 'crash', 'gear', 'inkstorm', 'ink', 'spark', 'bolt'].includes(s.fx) && s.t !== 'all'; const tx = near ? T[0].x - d * (T[0].r + v.r * .8 + .3) - v.hx : d * .8, tz = near ? T[0].z + .05 - v.hz : 0;
      v.pose = a.side ? 'ready' : 'walk1'; await this.move(v, tx, tz, near ? .17 : .1); v.pose = s.k === 'phys' ? 'swing' : 'cast'; v.act = .3;
      const H = s.k === 'phys' || s.k === 'mag' ? s.h || 1 : 1, hits = []; const rest = []; for (const e of ev.slice(1)) { if (e.hi != null) (hits[e.hi] = hits[e.hi] || []).push(e), this.last = e.hi; else if (hits.length && (e.e === 'break' || e.e === 'die' || (e.e === 'heal' && e.q) || e.e === 'revive')) hits[hits.length - 1].push(e); else rest.push(e); }
      const gap = H > 4 ? .09 : H > 1 ? .12 : 0; const B = T.map(body); let dl = .1;
      for (let i = 0; i < H; i++) { const live = s.t === 'one' && hits[i] ? [body(this.v.get(hits[i][0].u))] : B; if (H > 1 && !a.side) v.pose = i % 2 ? 'swing' : 'ready'; if (i === 0 || hits[i]) { dl = F.play(s.fx, body(v), live, s); G.audio.fx(s.fx, dl); const hs = hits[i]; if (hs) G.after(dl, () => { for (const e of hs) this.apply(e, i); this.ui.sync(this); }); } if (gap && i < H - 1) await G.sleep(gap); }
      await G.sleep(dl + .06); for (const e of rest) this.apply(e); ui.sync(this); this.dimT = 1; const kill = ev.some(e => e.e === 'break' || e.e === 'die'); await this.move(v, 0, 0, near ? .17 : .1); v.pose = 'ready'; await G.sleep(a.side ? .2 : kill ? .24 : .16);
    }
    move(v, ox, oz, t) { v.mv = { t: 0, d: t, a: v.ox, b: ox, c: v.oz || 0, e: oz }; return G.sleep(t); }
    apply(e, i = 0) {
      const u = e.u, v = this.v.get(u), y = v.h * .72; const X = v.x + (v.ox || 0) * 0;
      if (e.e === 'hit') { v.hpT = e.hp; v.sh = e.sh; v.brk = e.brk; v.tint = 1; v.tc = K.white; v.kick = (u.side ? -1 : 1) * (e.cr ? .5 : .28); if (!u.side && e.hp > 0) { v.pose = 'hurt'; v.hurt = .26; } const c = e.ab ? K.ice : e.cr ? [1, .62, .3] : e.wk ? [1, .88, .42] : K.white; F.text(G.fmt(e.d), X + (Math.random() - .5) * .9, y + (i % 4) * .42, v.z + 1.4, c, { s: e.cr ? .92 : .66, pop: e.cr ? .8 : .35 }); if (e.cr) F.text('CRT', X + .1, y + .95 + (i % 4) * .42, v.z + 1.4, [1, .62, .3], { word: 1, size: 13, s: .46 }); G.audio.se(e.cr ? 'crit' : e.wk ? 'weak' : 'hit'); }
      else if (e.e === 'miss') { F.text('回避', X, y, v.z + 1.4, K.ice, { word: 1, size: 13, s: .6 }); v.dodge = .25; G.audio.se('miss'); }
      else if (e.e === 'dot') { v.hpT = e.hp; v.tint = .7; v.tc = e.k === 'poison' ? K.poison : e.k === 'burn' ? K.fire : K.red; F.text(G.fmt(e.d), X, y, v.z + 1.4, e.k === 'poison' ? K.poison : e.k === 'burn' ? K.fire : K.red, { s: .55 }); F.burst(e.k === 'poison' ? 'e:bubble' : e.k === 'burn' ? 'e:flame' : 'e:sq', X, y * .6, v.z, 6, { w: .4, c: v.tc, g: -1, sp: 2 }); }
      else if (e.e === 'heal') { v.hpT = e.hp; if (!e.q || e.got > u.max * .015) F.text(G.fmt(e.d), X, y, v.z + 1.4, K.green, { s: e.q ? .5 : .7, pop: .3 }); if (!e.q) G.audio.se('heal'); }
      else if (e.e === 'break') { v.brk = 0; v.chg = 0; F.text('BREAK', X, v.h + .2, v.z + 1.6, K.warm, { word: 1, size: 13, s: 1.05, life: 1.2, pop: 1 }); F.ring(v.x, v.h * .5, v.z + .4, K.warm, { w: 6, life: .5 }); F.burst('e:shard', v.x, v.h * .5, v.z, 16, { w: .6, c: K.steel, sp: 7, up: 2, g: 12 }); G.audio.se('break'); this.ui.log(u.n + 'がBREAK' + (e.c ? '。大技を止めた' : '')); }
      else if (e.e === 'recover') { v.brk = u.brk; this.ui.log(u.n + 'が立て直した'); }
      else if (e.e === 'die') { v.hpT = 0; v.dead = true; v.chg = 0; if (u.side) { v.fade = 1; F.burst('e:sq', v.x, v.h * .5, v.z, 16, { w: .34, c: G.ELC[u.el] ? G.hex(G.ELC[u.el]).map(q => q / 255) : K.white, sp: 4, g: -2, life: .7 }); G.audio.se('down'); } else { v.pose = 'down'; this.ui.log(u.n + 'が倒れた'); G.audio.se('fall'); } }
      else if (e.e === 'revive') { v.dead = false; v.a = 1; v.fade = 0; v.hpT = e.hp; v.pose = 'ready'; F.play('light', body(v), [body(v)]); this.ui.log(u.n + 'が起き上がった'); }
      else if (e.e === 'ail') { this.ui.log(u.n + 'が' + G.AILS[e.k].n + 'になった'); G.audio.se('ail'); }
      else if (e.e === 'buff') { const up = e.v > 0; F.burst('e:up', v.x, v.h * .4, v.z, 3, { w: .5, h: .6, c: up ? K.warm : K.water, sp: .6, g: up ? -4 : 5, life: .6, s1: 1 }); if (up) G.audio.se('buff'); else G.audio.se('ail'); this.ui.log(u.n + 'の' + G.BUFN[e.k] + (e.k === 'regen' ? 'が始まった' : up ? 'が上がった' : 'が下がった')); }
      else if (e.e === 'shield') { v.sh = e.sh; F.ring(v.x, v.h * .5, v.z + .3, K.water, { w: 2.6, s: 1.2, s1: .9, life: .4 }); } else if (e.e === 'stun') { F.play('spark', body(v), [body(v)]); this.ui.log(u.n + 'はしびれて動けない'); } else if (e.e === 'again') { F.burst('e:star', v.x, v.h * .6, v.z, 6, { w: .5, c: K.elec }); this.ui.log(u.n + 'がもう一度動く'); } else if (e.e === 'delay') F.burst('e:sq', v.x, v.h * .8, v.z, 4, { w: .24, c: K.water, g: 6 });
    }
    update(dt) { this.t += dt; this.dim += (this.dimT - this.dim) * Math.min(1, dt * 7); F.update(dt);
      for (const v of this.list) { if (v.enter) { v.ox *= Math.max(0, 1 - dt * 9); if (Math.abs(v.ox) < .02) { v.ox = 0; v.enter = 0; } } if (v.mv) { const m = v.mv; m.t += dt; const k = G.ease.out(Math.min(1, m.t / m.d)); v.ox = G.lerp(m.a, m.b, k); v.oz = G.lerp(m.c, m.e, k); if (m.t >= m.d) v.mv = null; } v.x = v.hx + v.ox; v.z = v.hz + (v.oz || 0); if (v.hurt) { v.hurt -= dt; if (v.hurt <= 0) { v.hurt = 0; if (!v.dead) v.pose = 'ready'; } } v.tint = Math.max(0, v.tint - dt * 5); v.kick = (v.kick || 0) * Math.max(0, 1 - dt * 11); if (v.dodge) v.dodge = Math.max(0, v.dodge - dt); if (v.act) v.act = Math.max(0, v.act - dt); if (v.fade) v.a = Math.max(0, v.a - dt * 2.6); v.hp += (v.hpT - v.hp) * Math.min(1, dt * 9); if (Math.abs(v.hpT - v.hp) < v.u.max * .001) v.hp = v.hpT; } this.ui && this.ui.frame(this, dt); }
    draw(dt) {
      const t = this.t, c = R.cam; c.x = 14.7 + Math.sin(t * .21) * .14; c.z = 13.9; c.y = this.big ? 2.5 : 2; c.pitch = .4; c.dist = (this.big ? 31.5 : 30) * Math.max(1, R.ch / R.cw); c.fov = .5; c.oy = 0; R.dim = [this.dim, this.dim, this.dim * 1.04]; R.begin(); this.z.drawProps(t, 15, 14, 16, 16, 6, null);
      for (const v of this.list) { if (v.a <= 0) continue; const u = v.u, x = v.x + (v.kick || 0) + (v.dodge ? (u.side ? -1 : 1) * Math.sin(v.dodge / .25 * 3.14) * .7 : 0), tk = v.tint * .8, tc = v.tc, T = [1 + tk * tc[0], 1 + tk * tc[1], 1 + tk * tc[2]]; let y = 0; R.shadow(x, 0, v.z, v.r * .85, .42 * v.a);
        if (!u.side) { if (v.jump != null) { y = Math.abs(Math.sin((t + v.jump) * 5)) * .35; } const br = v.pose === 'ready' ? 1 + Math.sin(t * 3 + v.ph) * .012 : 1, idle = v.pose === 'ready' ? ((t * 2 + v.ph | 0) % 2 ? 'ready' : 'ready') : v.pose; if (this.turn === u) { R.floor('e:ring', x, 0, v.z, 2.2, 1.5, K.warm, .75 + Math.sin(t * 5) * .15, 1); } R.spr(G.heroSprite(u.id, idle, 'S'), x, y, v.z, { ft: 3, sy: br, t: T.map(q => Math.min(1, q * .5 + .5)), a: v.a, s: HS }); if (v.tint > .05) R.fx(G.heroSprite(u.id, idle, 'S'), x, y + 1.5 * R.vs - 3 / 16 * R.vs, v.z + .02, 3, 3, 0, v.tc, v.tint * .5, 1); if (v.sh > 0) R.fx('e:ring', x, 1, v.z + .3, 2.5, 2.5, 0, K.water, .3, 1); }
        else { const bob = u.broken ? 0 : Math.sin(t * 2.4 + v.ph), sy = (u.broken ? .93 : 1 + bob * .018) * (v.act ? 1 - Math.sin(v.act / .3 * 3.14) * .06 : 1), sx = u.broken ? 1.04 : 1 - bob * .012, dk = u.broken ? .72 : 1, o = { ft: 1, s: v.s, sx, sy, t: [dk, dk, dk], a: v.a, lean: u.broken ? -.2 : bob * .03 + (v.act ? .25 : 0) }; const hov = ['umb', 'leaf', 'balloon', 'candy', 'awa', 'jelly', 'taiyaki', 'angler', 'crow', 'gull'].includes(u.id) ? .35 + Math.sin(t * 1.9 + v.ph) * .14 : 0; const fs = u.broken ? 'f:' + u.id : G.foeSprite(u.id, t + v.ph, v.act || v.chg); R.spr(fs, x, hov * (u.broken ? .2 : 1), v.z, o); if (v.tint > .05) { const a = G.atlas.get(fs); R.fx(fs, x, (a.h / 32 * v.s + hov) * R.vs - v.s / 16, v.z + .02, a.w / 16 * v.s, a.h / 16 * v.s, 0, v.tc, v.tint * .55, 1); }
          if (v.chg) { const p = .5 + .5 * Math.sin(t * 6); R.glow(x, v.h * .5, v.z - .1, v.r * 2, K.fire2, .3 + p * .2); if (Math.random() < .5) F.P({ n: 'e:dot', x: x + (Math.random() - .5) * v.r * 3, y: 0, z: v.z + .3, vy: 3.4, w: .3, h: .3, life: .8, c: K.fire, add: 1 }); }
          if (u.broken) for (let i = 0; i < 3; i++) { const q = t * 3 + i * 2.1; R.fx('e:star', x + Math.cos(q) * v.r * .8, v.h + .1 + Math.sin(q) * .18, v.z + Math.sin(q) * .4, .5, .5, 0, K.warm, .95, 1); }
          if (this.sel === u && this.turn) { const by = v.h * 1.06 + .95 + hov + Math.sin(t * 5) * .08; R.fx('e:up', x, by, v.z + 1.2, .8, -.9, 0, K.warm, 1, 0); }
          if (u.tier < 3 && !v.fade) { const w = u.tier === 2 ? 2.8 : 1.7, by = v.h * 1.06 + .3 + hov, z = v.z + 1.1, k = Math.max(0, v.hp / u.max), kb = u.broken ? 0 : v.brk / u.brkMax; R.fx('e:sq', x, by, z, w + .14, .36, 0, [.07, .09, .11], .9, 0); R.fx('e:sq', x - w * (1 - k) / 2, by + .05, z + .01, w * k, .13, 0, k > .5 ? [.55, .78, .4] : k > .22 ? [.88, .66, .24] : [.84, .32, .22], 1, 0); R.fx('e:sq', x - w * (1 - kb) / 2, by - .09, z + .01, w * kb, .07, 0, [.72, .8, .84], 1, 0); } }
      }
      F.draw(); F.drawText(dt); F.drawWeather(dt, t, 15, 0, 14);
    }
  }
  G.BattleScene = BattleScene;

  /* 飾り舞台。units: [{h冒険者|f敵|p置物, x, z, s, flip, pose, v向き}] */
  class ShowScene {
    constructor() { this.t = 0; this.units = []; this.kt = ''; this.reg = 6; this.cam = { x: 15, y: 1.6, z: 14, dist: 20 }; this.c = Object.assign({}, this.cam); this.dimT = 1; this.d = 1; this.spot = null; }
    set(o) { const u0 = o.units && o.units.find(u => u.p), kt = o.units ? u0 ? `k:${u0.p},${u0.x},${u0.z},${u0.s}` : '' : this.kt; if ((o.reg != null && o.reg !== this.reg) || kt !== this.kt) { if (o.reg != null) this.reg = o.reg; this.kt = kt; if (G.scene === this) this.enter(); } if (o.units) { o.units = o.units.filter(u => !u.p); const old = this.units; this.units = o.units.map(u => { const p = old.find(q => q.h === u.h && q.f === u.f && q.p === u.p && q.k === u.k); return Object.assign({ x: 15, z: 14, s: 1, ph: Math.random() * 6, a: 0, px: u.x + (p ? 0 : .8), pz: u.z }, p ? { a: p.a, px: p.px, pz: p.pz, ph: p.ph, t: p.t } : {}, u); }); } if (o.cam) this.cam = Object.assign({ x: 15, y: 1.6, z: 14, dist: 20 }, o.cam); this.dimT = o.dim || 1; this.spot = o.spot || null; }
    enter() { this.z = G.arena(this.reg, 9, this.kt); R.useZone(this.z); G.look(this.reg, { dof: [.08, .5, .46, 1] }); F.weather(G.REG[this.reg].wx); Object.assign(this.c, this.cam); }
    act(h, pose, d = .6) { const u = this.units.find(q => q.h === h); if (u) { u.pose = pose; u.t = d; } }
    update(dt) { this.t += dt; F.update(dt); this.d += (this.dimT - this.d) * Math.min(1, dt * 6); for (const k of ['x', 'y', 'z', 'dist']) this.c[k] += (this.cam[k] - this.c[k]) * Math.min(1, dt * 7); for (const u of this.units) { u.a = Math.min(1, u.a + dt * 5); u.px += (u.x - u.px) * Math.min(1, dt * 10); u.pz += (u.z - u.pz) * Math.min(1, dt * 10); if (u.t) { u.t -= dt; if (u.t <= 0) { u.t = 0; u.pose = null; } } } }
    draw(dt) { const t = this.t, c = R.cam; Object.assign(c, this.c, { pitch: .4, fov: .5, oy: 0 }); c.dist *= Math.max(1, R.ch / R.cw); R.dim = [this.d, this.d, this.d]; R.begin(); this.z.drawProps(t, 15, 14, 16, 16, 6, null); if (this.spot) R.light(this.spot[0], 2, this.spot[1], 6, [1, .8, .5], .8); for (const u of this.units.slice().sort((a, b) => a.pz - b.pz)) { const y = u.y || 0; R.shadow(u.px, 0, u.pz, .85 * (u.f ? Math.max(1, G.atlas.get('f:' + u.f).w / 40 * u.s) : u.s), .4 * u.a); if (u.h) { const po = u.pose || ((t * 1.7 + u.ph | 0) % 2 ? 'idle2' : 'idle'); R.spr(G.heroSprite(u.h, po, u.v || 'S'), u.px, y, u.pz, { ft: 3, s: u.s, a: u.a, flip: u.flip }); } else { const b = Math.sin(t * 2.2 + u.ph); R.spr(G.foeSprite(u.f, t + u.ph), u.px, y, u.pz, { ft: 1, s: u.s, a: u.a, sy: 1 + b * .015, t: u.dark ? [.06, .09, .11] : null, unlit: !!u.dark, flip: u.flip }); } } F.draw(); F.drawText(dt); F.drawWeather(dt, t, 15, 0, 14); }
  }
  G.show = new ShowScene();
})();
