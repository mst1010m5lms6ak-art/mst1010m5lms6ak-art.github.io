/* 旅と戦い。1/30秒ずつ進む。画面には触れず、起きたことを on(種類, 中身) で知らせるだけ */
(function (G) {
  'use strict';
  const SL = G.SL, D = SL.D, R = SL.R, min = Math.min, max = Math.max, abs = Math.abs, hyp = Math.hypot, rnd = () => R.rnd();
  const DT = 1 / 30, ARMS = D.ARMS;
  /* 敵の体の大きさ。[斬られる所までの横幅, 高さ] */
  const BODY = SL.BODY = { tsurisen: [31, 20], inoshishi: [33, 20], kasa: [19, 24], kama: [24, 22], akari: [24, 22], sokosarai: [24, 22], karakaburi: [24, 26], michi: [22, 24], hachiro: [44, 34], douran: [33, 30], raigou: [47, 28], veruda: [20, 34], gantetsu: [38, 30], yuranagi: [16, 38] };
  const lenOf = {}; const alen = (c, a) => { const k = c + a; if (lenOf[k]) return lenOf[k]; const A = SL.chars && SL.chars[c] && SL.chars[c].anims[a]; let t = 0; if (A) for (const q of A) t += q.d; return lenOf[k] = t || 1200; };
  /* 素手は攻撃のたびにパンチかキックを引く。立つ所は届く距離の短いキックに合わせる */
  const swingOf = u => 'attack_' + (u.arm !== 'bare' ? u.arm : Math.random() < 0.5 ? 'punch' : 'kick'), reachOf = u => 'attack_' + (u.arm !== 'bare' ? u.arm : 'kick');
  const blowOf = (u, a) => u.foe ? SL.blow.foe[u.id] : (u.H.ride ? SL.blow.rider : SL.blow.hero)[a];
  const STOP = { freeze: 1, stun: 1, sleep: 1 };

  SL.Field = function (S, host) {
    const W = { t: 0, mode: 'land', land: S.land, party: [], foes: [], fight: false, ft: 0, camp: null, goal: null, fx: [], cx: 0, cy: 0, aura: {}, wipe: 0, floor: 0, rage: 0, dps: 0, kpm: [], drop: null, boss: null, rest: 0, stuck: 0, lastX: 0, lastY: 0, ghost: 0, seen: 0 };
    const on = (k, a) => { if (host.on) host.on(k, a); };
    let uid = 1;

    /* ---- 体 ---- */
    const eff = u => { if (!u.dirty) return u.e; const b = u.s, e = u.e; for (const k in b) e[k] = b[k]; const M = { atk: 0, def: 0, int: 0, res: 0, spd: 0 }; for (const q of u.buf) { const v = q.v * q.n; if (M[q.s] !== undefined) M[q.s] += v; else e[q.s] = (e[q.s] || 0) + v; } for (const k in M) e[k] *= max(0.2, 1 + M[k]); const a = u.ail; if (a.burn) e.def *= 0.9; if (a.curse) { e.atk *= 0.85; e.int *= 0.85; } if (a.para) e.spd *= 0.65; e.crt = min(0.9, e.crt); e.avd = min(0.6, e.avd); e.cut = min(0.8, max(-1, e.cut || 0)); u.dirty = false; return e; };
    const base = (id, side, s) => ({ u: uid++, id, side, x: 0, y: 0, px: 0, py: 0, f: 1, st: 'idle', an: 'idle', at: 0, sp: 1, hp: s.hp, mhp: s.hp, bar: 0, barT: 0, s, e: {}, dirty: true, buf: [], ail: {}, tgt: null, think: rnd() * 0.3, act: null, cdN: rnd() * 0.5, sk: [], taunt: 0, tauntBy: null, stay: 0, hurtT: 0, born: W.t, regen: [], pcd: {}, evT: [], vx: 0, vy: 0, g: 0, gm: 0, brk: 0, wait: 0, slot: 0, hits: 0 });
    function mkHero(id, i) {
      const h = S.heroes[id], H = D.heroes[id], s = R.stat(S, id, null, W.aura), u = base(id, 0, s); u.hero = id; u.H = H; u.idx = i; u.arm = s.arm; u.cls = ARMS[u.arm].c; u.far = ARMS[u.arm].far; u.pm = R.pasMul(h); u.xm = R.exMul(h);
      u.sk = [0, 1, 2].map(k => { const q = R.skill(id, k, h); q.cd = q.ct * [0.3, 0.45, 0.6][k]; q.sup = !q.fx.some(e => e.k === 'hit'); q.ready = 0; return q; });
      u.pas = H.p.filter(p => p[1] !== 'always').map((p, n) => ({ n: p[0], on: p[1], fx: p[2].map(e => Object.assign({}, e, e.p ? { p: e.p * u.pm } : e.v && e.k !== 'cool' ? { v: e.v * u.pm } : {})), o: p[3] || {}, key: 'p' + n }));
      if (h.ex) u.pas.push({ n: H.x[0], on: H.x[2], fx: H.x[3].map(e => Object.assign({}, e, e.p ? { p: e.p * u.xm } : e.v ? { v: e.v * u.xm } : e.c ? { c: min(1, e.c * u.xm) } : {})), o: H.x[4] || {}, key: 'x', ex: 1 });
      u.pas.forEach(p => { if (p.on === 'every') u.evT.push({ p, t: p.o.v * (0.4 + rnd() * 0.4) }); }); return u;
    }
    function mkFoe(id, lv, kind, x, y) {
      const s = R.foe(id, lv, kind), F = D.foes[id]; s.cut = 0; const u = base(id, 1, s); u.foe = 1; u.F = F; u.lv = lv; u.kind = kind || ''; u.x = u.px = x; u.y = u.py = y; u.hx = x; u.hy = y; u.g = u.gm = s.g; u.f = -1; u.far = 0; u.scale = 1;
      u.sk = F.a.map((a, i) => ({ n: a[0], i, ct: a[1], cd: a[1] * (0.4 + rnd() * 0.5), fx: a[2], lv: 1, sup: !a[2].some(e => e.k === 'hit') })); u.pas = []; u.cdN = 0.6 + rnd() * 1.2; return u;
    }
    /* 編成や強さが変わった時に作り直す。体力の割合、場所、技の待ち時間は引き継ぐ */
    function rebuild() {
      W.aura = R.aura(S, S.party); const old = {}; for (const u of W.party) old[u.id] = u;
      W.party = S.party.map((id, i) => { const u = mkHero(id, i), o = old[id]; if (o) { for (const k of ['x', 'y', 'px', 'py', 'f', 'st', 'an', 'at', 'sp', 'ail', 'tgt', 'act', 'taunt', 'bar', 'barT', 'u', 'born', 'down', 'lift', 'stay', 'dps', 'dd']) if (o[k] !== undefined) u[k] = o[k]; u.buf = o.buf; if (u.act && u.arm !== o.arm) { u.act = null; u.an = 'idle'; } u.hp = u.mhp * o.hp / o.mhp; u.sk.forEach((q, n) => { q.cd = min(q.ct, o.sk[n].cd); }); } else { const c = W.party.find(p => p.hp > 0) || { x: W.cx, y: W.cy }; u.x = u.px = c.x - 14 - rnd() * 12; u.y = u.py = c.y + (rnd() - 0.5) * 30; } return u; });
      for (const f of W.foes) if (f.tgt && !W.party.includes(f.tgt)) f.tgt = null; for (const p of W.party) if (p.tgt && !W.foes.includes(p.tgt)) p.tgt = null; on('party');
    }
    const alive = L => L.filter(u => u.hp > 0), foesUp = () => W.foes.filter(u => u.hp > 0 && u.on);

    /* ---- 力の受け渡し ---- */
    const MAIN = { t: { p: 'atk', m: 'int' } };
    function damage(a, b, e, o) {
      if (b.hp <= 0) return 0; o = o || {}; const A = eff(a), B = eff(b), typ = a.foe ? a.F.t : o.nrm && ARMS[a.arm].t || a.H.t, st = e.by === 'def' ? 'def' : MAIN.t[typ], phys = typ === 'p';
      if (!o.sure && (a.ail.blind && rnd() < 0.5 || rnd() < B.avd && !b.brk && !stopped(b))) { on('miss', { u: b, by: a }); fire(b, 'dodge', a); return 0; }
      const atk = A[st] * (e.by === 'def' ? 1.35 : 1), df = (phys ? B.def : B.res) * (1 - (e.pen || 0)); let v = atk * e.p * atk / (atk + df + 1e-9), m = 1 + (A.dmg || 0);
      if (o.nrm) m += A.nrm || 0; else m += A.skl || 0;
      const na = Object.keys(b.ail).length; if (na) { m += (A.vsail || 0) + (e.xa || 0) + (e.xk || 0) * na; } if (e.xh && b.hp < b.mhp * 0.4) m += e.xh; if (A.solo && foesUp().length === 1) m += A.solo;
      const cls = a.cls, wk = b.foe && cls && b.F.weak.includes(cls), hd = b.foe && cls && b.F.hard.includes(cls); if (wk) m *= 1.3 + (A.weak || 0); else if (hd) m *= 0.8;
      if (b.brk > 0) m *= 1.6 + (A.bbrk || 0) + (e.xb || 0);
      const cr = rnd() < min(0.9, A.crt + (e.cr || 0)); if (cr) m *= 1 + A.crd; if (a.foe && W.rage) m *= 1 + W.rage; m *= 1 - (B.cut || 0); v = max(1, v * m * (0.95 + rnd() * 0.1));
      hurt(b, v, { by: a, cr, wk, hd, nrm: o.nrm, cls, big: o.big });
      if (!a.foe && v > S.stat.best) S.stat.best = v;
      const ls = (A.ls || 0) + (e.ls || 0); if (ls) heal(a, a, v * ls, 1);
      /* 盾を削る */
      if (b.foe && b.gm && b.brk <= 0) { let g = (e.b || 0) / (e.n || 1) + (wk ? 1 : hd ? 0.1 : 0.34); chip(b, g * (1 + (A.brk || 0)), a); }
      if (cr) fire(a, 'crit', b); if (b.hp > 0) fire(b, 'hurt', a); return v;
    }
    function hurt(b, v, o) {
      if (b.ail.sleep && !o.dot) { delete b.ail.sleep; b.dirty = true; }
      let left = v; if (b.bar > 0) { const k = min(b.bar, left); b.bar -= k; left -= k; } b.hp -= left; if (!b.foe && o.by && o.by.foe) W.taken = (W.taken || 0) + v; if (o.by && !o.by.foe) { W.dealt = (W.dealt || 0) + v; o.by.dd = (o.by.dd || 0) + v; }
      if (b.hp <= 0 && b.stay > 0) b.hp = 1;
      on('dmg', { u: b, v, cr: o.cr, wk: o.wk, hd: o.hd, by: o.by, dot: o.dot, cls: o.cls, nrm: o.nrm, big: o.big });
      if (b.hp > 0) { if (b.hp < b.mhp * 0.5) fire(b, 'low'); if (!b.foe) for (const p of W.party) if (p !== b && p.hp > 0) fire(p, 'ally', b); if (!b.act && !o.dot && b.an !== 'hurt' && v > b.mhp * 0.04) { b.an = 'hurt'; b.at = 0; b.sp = 1.7; } }
      else die(b, o.by);
    }
    function die(b, by) {
      if (b.dead) return; b.hp = 0; b.dead = 1; b.act = null; b.buf = []; b.ail = {}; b.bar = 0; b.an = 'hurt'; b.at = 0; b.sp = 1; b.brk = 0; b.dieT = 0; on('die', { u: b, by });
      if (b.foe) { reward(b); if (by && !by.foe) fire(by, 'kill', b); } else { b.down = 1; }
    }
    function chip(b, g, a) { b.g -= g; if (b.g <= 0) { b.g = 0; b.brk = b.kind ? 6.5 : 3.2; b.act = null; b.an = 'hurt'; b.at = 0; b.sp = 0.6; S.stat.brk++; on('brk', { u: b }); for (const p of W.party) if (p.hp > 0) fire(p, 'brk', b); } else b.gT = W.t; }
    function heal(a, b, v, q) { if (b.hp <= 0) return; if (b.ail.curse) v *= 0.5; const h = min(b.mhp - b.hp, v); if (h < b.mhp * 0.002) return; b.hp += h; if (!q || h > b.mhp * 0.03) on('heal', { u: b, v: h }); }
    function shield(b, v, d) { if (b.hp <= 0) return; b.bar = min(b.mhp * 1.5, max(b.bar, v) + min(b.bar, v) * 0.35); b.barT = max(b.barT, d); on('bar', { u: b }); }
    function buff(b, e, d, neg, key) { if (b.hp <= 0) return; const k = key + e.s + (neg ? '-' : '+'), o = b.buf.find(q => q.k === k); if (o) { o.t = max(o.t, d); if (e.m) o.n = min(e.m, o.n + 1); else o.v = neg ? min(o.v, -e.v) : max(o.v, e.v); } else b.buf.push({ k, s: e.s, v: neg ? -e.v : e.v, t: d, n: 1, neg: !!neg }); b.dirty = true; on('buff', { u: b, s: e.s, neg }); }
    const stopped = u => u.ail.freeze || u.ail.stun || u.ail.sleep;
    function ail(a, b, e) {
      if (b.hp <= 0) return; let c = e.c + (eff(a).ail || 0); const bs = b.kind; if (rnd() > c * (bs ? 0.85 : 1)) return; let d = e.d; if (bs && (STOP[e.a] || e.a === 'para' || e.a === 'seal')) d *= 0.35;
      const o = b.ail[e.a], w = eff(a), v = max(w.atk, w.int); if (!o || o.t < d) b.ail[e.a] = { t: d, v: max(v, o ? o.v : 0), k: 0, by: a }; b.dirty = true; if (STOP[e.a]) { b.act = null; b.an = 'hurt'; b.at = 0; b.sp = 0.5; } on('ail', { u: b, a: e.a }); if (b.foe && b.gm && b.brk <= 0) chip(b, STOP[e.a] ? 2.4 : 1, a);
    }

    /* ---- 受け身 ---- */
    function fire(u, ev, t) {
      if (!u.pas.length || u.hp <= 0 || stopped(u)) return;
      for (const p of u.pas) {
        if (p.on !== ev) continue; const o = p.o; if (o.cd && u.pcd[p.key] > W.t) continue; if (ev === 'low' && u.hp > u.mhp * o.v) continue; if (ev === 'ally' && t.hp > t.mhp * o.v) continue; if (o.c && rnd() > o.c) continue;
        if (o.cd) u.pcd[p.key] = W.t + o.cd; else if (ev === 'low') u.pcd[p.key] = 1e9; run(u, p.fx, { tgt: t && t.side !== u.side ? t : u.tgt, ally: ev === 'ally' ? t : null, key: p.key + u.id, pas: 1 }); if (o.cd > 5 || ev === 'low' || ev === 'ally') on('pas', { u, n: p.n });
      }
    }
    /* 効果の並びを順に当てはめる */
    function inArea(u, e, tgt) {
      const L = u.foe ? alive(W.party) : foesUp(); if (!e.a) return tgt && tgt.hp > 0 ? [tgt] : []; const cx = e.at === 'tgt' && tgt ? tgt.x : u.x, cy = e.at === 'tgt' && tgt ? tgt.y : u.y, r = e.r;
      if (e.a === 'line') { let dx = tgt ? tgt.x - u.x : u.f, dy = tgt ? tgt.y - u.y : 0; const l = hyp(dx, dy) || 1; dx /= l; dy /= l; return L.filter(q => { const ax = q.x - u.x, ay = q.y - u.y, k = ax * dx + ay * dy; return k > -20 && k < r + 20 && abs(ax * dy - ay * dx) < 30 + (q.foe ? BODY[q.id][0] * 0.4 : 0); }); }
      const w = (e.at === 'tgt' ? 0 : 34); return L.filter(q => hyp(q.x - cx, (q.y - cy) * 1.25) < r + w + (q.foe ? BODY[q.id][0] * 0.5 : 0));
    }
    const who = (u, to, o) => { const mine = u.foe ? foesUp() : W.party.filter(p => p.hp > 0); if (to === 'team') return mine; if (to === 'low') { if (o.ally && o.ally.hp > 0) return [o.ally]; let b = null; for (const p of mine) if (!b || p.hp / p.mhp < b.hp / b.mhp) b = p; return b ? [b] : []; } return [u]; };
    function run(u, fx, o) {
      let hit = o.hit || null; const E = eff(u), boost = 1 + (E.heal || 0);
      const amt = e => e.p * (e.by === 'mhp' ? 1 : e.by === 'def' ? E.def : e.by === 'int' ? max(E.int, E.atk * 0.8) : E.atk);
      for (const e of fx) switch (e.k) {
        case 'hit': { hit = inArea(u, e, o.tgt); const n = e.n || 1; for (const t of hit) on('fx', { u, t, e, cls: u.cls, sk: o.sk, pas: o.pas }); for (let i = 0; i < n; i++) { if (i === 0) { for (const t of hit) if (t.hp > 0) { damage(u, t, e, { nrm: o.nrm, big: e.p > 5 }); if (!o.pas) fire(u, 'hit', t); } } else W.fx.push({ t: W.t + i * 0.1, f: () => { for (const t of hit) if (t.hp > 0) damage(u, t, e, { nrm: o.nrm, big: e.p > 5, sure: 1 }); } }); } break; }
        case 'heal': for (const t of who(u, e.to, o)) heal(u, t, (e.by === 'mhp' ? e.p * t.mhp : amt(e)) * boost); break;
        case 'regen': for (const t of who(u, e.to, o)) { t.regen.push({ t: e.d, v: amt(e) * boost }); on('buff', { u: t, s: 'heal' }); } break;
        case 'bar': for (const t of who(u, e.to, o)) shield(t, (e.by === 'mhp' ? e.p * t.mhp : amt(e)) * (1 + (E.heal || 0) * 0.5), e.d); break;
        case 'up': for (const t of who(u, e.to, o)) buff(t, e, e.d, 0, o.key); break;
        case 'down': for (const t of e.to === 'all' ? (u.foe ? alive(W.party) : foesUp()) : e.to === 'tgt' ? (o.tgt ? [o.tgt] : []) : hit || []) if (t.hp > 0) { buff(t, e, e.d * (t.kind ? 0.75 : 1), 1, o.key); if (t.foe && t.gm && t.brk <= 0) chip(t, 0.6, u); } break;
        case 'ail': for (const t of e.to === 'all' ? (u.foe ? alive(W.party) : foesUp()) : hit || (o.tgt ? [o.tgt] : [])) ail(u, t, e); break;
        case 'ailr': for (const t of foesUp()) if (o.tgt && hyp(t.x - o.tgt.x, t.y - o.tgt.y) < e.r) ail(u, t, e); break;
        case 'taunt': u.taunt = e.d; for (const t of foesUp()) if (hyp(t.x - u.x, t.y - u.y) < 190) { t.tgt = u; t.tauntT = e.d; } on('taunt', { u }); break;
        case 'cool': for (const t of who(u, e.to, o)) for (const q of t.sk) if (!(t === u && o.sk === q)) q.cd = max(0, q.cd - e.v); on('cool', { u, to: e.to }); break;
        case 'cure': for (const t of who(u, e.to, o)) { let n = 0; for (const k in t.ail) { delete t.ail[k]; n = 1; } const b = t.buf.length; t.buf = t.buf.filter(q => !q.neg); if (n || b !== t.buf.length) { t.dirty = true; on('cure', { u: t }); } } break;
        case 'strip': { const t = o.tgt; if (t && t.hp > 0) { t.buf = t.buf.filter(q => q.neg); t.bar = 0; t.dirty = true; } break; }
        case 'gauge': if (o.tgt && o.tgt.gm && o.tgt.brk <= 0 && o.tgt.hp > 0) chip(o.tgt, e.v, u); break;
        case 'rise': for (const t of W.party) if (t.hp <= 0) { raise(t, e.p); on('rise', { u: t }); } break;
        case 'stay': u.stay = e.d; break;
      }
    }
    const raise = (t, p) => { t.hp = t.mhp * p; t.dead = 0; t.down = 0; t.st = t.an = 'idle'; t.at = 0; t.ail = {}; t.buf = []; t.dirty = true; t.act = null; };

    /* ---- 考える ---- */
    const foePow = L => { let t = 0; for (const f of L) t += f.hp; return t; };
    function useful(u, q, F) {
      const P = W.party, up = P.filter(p => p.hp > 0), tot = foePow(F), est = max(1, (W.dps || 0)), left = tot / est; let sc = 0;
      for (const e of q.fx) switch (e.k) {
        case 'rise': if (up.length < P.length) sc = max(sc, 130); break;
        case 'heal': { if (e.to === 'low') { let l = 1; for (const p of up) l = min(l, p.hp / p.mhp); if (l < 0.72) sc = max(sc, l < 0.4 ? 120 : 90); } else if (e.to === 'team') { let miss = 0, low = 1; for (const p of up) { const r = p.hp / p.mhp; miss += 1 - r; low = min(low, r); } if (miss / up.length > 0.28 || low < 0.42) sc = max(sc, 100); } break; }
        case 'regen': { let miss = 0; for (const p of up) miss += 1 - p.hp / p.mhp; if (miss / up.length > 0.15) sc = max(sc, 74); break; }
        case 'bar': if (left > 3 && (e.to === 'self' || up.some(p => p.bar < p.mhp * 0.05 && p.hp < p.mhp * 0.95) || F.some(f => f.kind))) sc = max(sc, 66); break;
        case 'up': if (left > 4 && !u.buf.some(b => b.k === 's' + q.i + u.id + e.s + '+' && b.t > 1.5)) sc = max(sc, q.sup ? 62 : 0); break;
        case 'cool': if (q.sup && left > 3) { let w = 0; for (const p of up) for (const k of p.sk) w += min(e.v, k.cd); if (w > e.v * up.length * 1.4) sc = max(sc, 58); } break;
        case 'hit': { const tgt = u.tgt; if (!tgt) break; const n = inArea(u, e, tgt).length; if (!n) break; const big = e.p * (e.n || 1); if (n < 2 && e.a && !tgt.kind && q.i > 0 && F.length > 2 && q.ready < 3) break; if (q.i === 2) { if (tgt.kind && tgt.gm && tgt.brk <= 0 && tgt.g < tgt.gm * 0.32 && q.ready < 7) break; if (!tgt.kind && tot < est * 1.2 && F.length < 2) break; } sc = max(sc, 30 + q.i * 8 + min(10, big) + n * 2 + (tgt.brk > 0 ? 14 : 0)); break; }
      }
      return sc;
    }
    function pickFoe(u, F) {
      let b = null, bs = -1e9; const cls = u.cls; for (const f of F) { let s = -hyp(f.x - u.x, f.y - u.y) / 70; if (cls && f.F.weak.includes(cls)) s += 0.9; if (cls && f.F.hard.includes(cls)) s -= 0.6; s += (1 - f.hp / f.mhp) * 1.6; if (f.brk > 0) s += 1.4; if (f === u.tgt) s += 0.7; if (W.focus === f) s += 1.2; if (u.H.role === 'tank' && f.tgt && f.tgt.H && f.tgt.H.role !== 'tank') s += 0.9; if (f.kind) s += 0.3; if (s > bs) { bs = s; b = f; } } return b;
    }
    function pickHero(u) { const L = alive(W.party); if (!L.length) return null; let b = null, bs = -1e9; for (const p of L) { let s = -hyp(p.x - u.x, p.y - u.y) / 60 + (p.H.role === 'tank' ? 1.1 : 0) + rnd() * 0.8 + (p === u.tgt ? 0.8 : 0) + (p.far ? -0.5 : 0); if (s > bs) { bs = s; b = p; } } return b; }

    function begin(u, q, F) {
      const sup = q && q.sup, a = u.foe ? 'attack' : sup ? 'attack_magic' : swingOf(u), sp = min(2.4, max(0.7, eff(u).spd / 100)) * (q ? 1.1 : 1), b = blowOf(u, a), hitAt = (sup ? 620 : b[0]) / sp;
      if (u.tgt) u.f = u.tgt.x >= u.x ? 1 : -1; u.an = a; u.at = 0; u.sp = sp; u.act = { q, t: 0, hit: hitAt / 1000, end: alen(u.id, a) / sp / 1000, done: 0 };
      if (q) { if (!u.foe) { const h = S.heroes[u.hero]; h.s[q.i]++; const nlv = R.skillLv(h.s[q.i]); if (nlv !== q.lv) { const nq = R.skill(u.hero, q.i, h); q.lv = nq.lv; q.ct = nq.ct; q.fx = nq.fx; q.sup = !nq.fx.some(e => e.k === 'hit'); } } q.cd = q.ct * (1 - (eff(u).cdr || 0)); q.ready = 0; on('cast', { u, q }); if (q.i === 2 && !u.foe) on('grand', { u, q }); } else on('swing', { u });
    }
    function land(u) {
      const a = u.act, q = a.q; if (q) { run(u, q.fx, { tgt: u.tgt, key: 's' + q.i + u.id, sk: q }); return; }
      const t = u.tgt; if (!t || t.hp <= 0) return; const e = { k: 'hit', p: u.foe ? 1 : 1.05 * (alen(u.id, u.an) / 1200) };
      if (u.far) { const d = hyp(t.x - u.x, t.y - u.y), dur = d / 430; on('shot', { u, t, d: dur, cls: u.cls, arm: u.arm }); W.fx.push({ t: W.t + dur, f: () => { if (t.hp > 0) { on('fx', { u, t, e, cls: u.cls, nrm: 1 }); damage(u, t, e, { nrm: 1 }); fire(u, 'hit', t); } } }); }
      else { on('fx', { u, t, e, cls: u.cls, nrm: 1 }); damage(u, t, e, { nrm: 1 }); if (!u.foe) fire(u, 'hit', t); }
    }

    /* ---- 動く ---- */
    function step(u, tx, ty, v, stop) { const dx = tx - u.x, dy = ty - u.y, d = hyp(dx, dy); if (d <= (stop || 1.5)) { u.mv = 0; return true; } const k = min(d, v * DT) / d; u.x += dx * k; u.y += dy * k; if (abs(dx) > 2) u.f = dx > 0 ? 1 : -1; u.mv = v; return false; }
    function apart(L, r) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.hp <= 0 || b.hp <= 0) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 1.6, d = hyp(dx, dy); if (d < r && d > 0.01) { const k = (r - d) / d * 0.16; if (!a.act) { a.x -= dx * k; a.y -= dy * k / 1.6; } if (!b.act) { b.x += dx * k; b.y += dy * k / 1.6; } } else if (d <= 0.01) b.x += 1; } }
    const near = (u, t) => { const b = blowOf(u, u.foe ? 'attack' : reachOf(u)); return (u.foe ? abs(b[1]) * 0.86 : fist(u) ? abs(b[1]) + BODY[t.id][0] - 2 : abs(b[1]) + BODY[t.id][0] * 0.72); };
    /* 手足で打つ人は間合いが短く、敵の絵に隠れやすい。少し離れて、なるべく敵より手前に立つ */
    const fist = u => u.arm === 'bare' || u.arm === 'punch' || u.arm === 'kick', OY = [0, -14, 14, -4, 27, 11, -27, -19, 7, 24], OYF = [6, -12, 18, 3, 28, 12, -24, -17, 9, 23];

    function hero(u, F) {
      if (u.act) { const a = u.act; a.t += DT; if (!a.done && a.t >= a.hit) { a.done = 1; land(u); } if (u.act && a.t >= a.end) { u.act = null; u.an = 'idle'; u.at = 0; u.cdN = 0.05; } return; }
      u.think -= DT; if (u.think <= 0 || !u.tgt || u.tgt.hp <= 0) { u.think = 0.35 + rnd() * 0.2; u.tgt = pickFoe(u, F); }
      const t = u.tgt; if (!t) return; const rng = u.far || near(u, t), dx = u.x - t.x, dy = u.y - t.y, d = hyp(dx, dy);
      /* 技を選ぶ */
      if (!u.ail.seal && u.cdN <= 0.1) { let b = null, bs = 0; for (const q of u.sk) { if (q.cd > 0) continue; const inr = q.sup || (u.far ? d < u.far + 26 : d < rng + 16) || q.fx.some(e => e.a === 'all' && d < e.r); if (!inr) continue; const s = useful(u, q, F); if (s > bs) { bs = s; b = q; } } if (b) return begin(u, b, F); }
      const sp = 104 * min(1.35, max(0.8, eff(u).spd / 100));
      if (u.far) { if (d > u.far) step(u, t.x + dx / d * u.far * 0.92, t.y + dy / d * u.far * 0.5, sp, 4); else if (d < 46 && !F.some(f => f.tgt === u && f.act)) step(u, u.x + (dx >= 0 ? 30 : -30), u.y + dy * 0.2, sp * 0.8, 2); else { u.mv = 0; u.f = dx > 0 ? -1 : 1; if (u.cdN <= 0) begin(u, null, F); } }
      else { const sl = u.slot, side = sl > 2 && sl % 2 ? (dx >= 0 ? (u.sd || -1) : (u.sd || 1)) : dx >= 0 ? 1 : -1; if (sl > 2 && sl % 2) u.sd = side; else u.sd = 0; const oy = (fist(u) ? OYF : OY)[sl % 10], tx = t.x + side * rng, ty = t.y + oy; if (abs(u.x - tx) > 7 || abs(u.y - ty) > 6) step(u, tx, ty, sp, 2); else { u.mv = 0; u.f = -side; if (u.cdN <= 0) begin(u, null, F); } }
    }
    function foe(u, P) {
      if (u.act) { const a = u.act; a.t += DT; if (!a.done && a.t >= a.hit) { a.done = 1; land(u); } if (u.act && a.t >= a.end) { u.act = null; u.an = 'idle'; u.at = 0; u.cdN = (u.kind ? 0.7 : 1.15) * 100 / eff(u).spd + rnd() * 0.3; } return; }
      u.tauntT = (u.tauntT || 0) - DT; if (!u.tgt || u.tgt.hp <= 0 || (u.tauntT <= 0 && (u.think -= DT) <= 0)) { u.think = 2 + rnd() * 2; u.tgt = pickHero(u); } const t = u.tgt; if (!t) return;
      const dx = u.x - t.x, d = hyp(dx, u.y - t.y), rng = near(u, t), side = dx >= 0 ? 1 : -1; u.f = -side;
      if (u.cdN <= 0 && !u.ail.seal) for (let i = u.sk.length - 1; i >= 0; i--) { const q = u.sk[i]; if (q.cd <= 0 && (q.sup || d < rng + 26 || q.fx.some(e => e.a === 'all'))) return begin(u, q); }
      if (d > rng + 8 || abs(u.y - t.y) > 16) { step(u, t.x + side * rng, t.y + (u.slot % 3 - 1) * 9, 64 * eff(u).spd / 100, 3); u.f = -side; } else { u.mv = 0; if (u.cdN <= 0) begin(u, null); }
    }
    function tick(u) {
      if (u.hp <= 0) return; let ch = 0; for (const b of u.buf) { b.t -= DT; if (b.t <= 0) ch = 1; } if (ch) { u.buf = u.buf.filter(b => b.t > 0); u.dirty = true; }
      for (const k in u.ail) { const a = u.ail[k]; a.t -= DT; a.k += DT; if ((k === 'burn' || k === 'poison' || k === 'bleed') && a.k >= 1) { a.k -= 1; const v = a.v * (k === 'poison' ? 0.34 : 0.26) * (k === 'bleed' && u.act ? 1.8 : 1) * (1 - (eff(u).cut || 0) * 0.5); hurt(u, v, { by: a.by, dot: k }); if (u.hp <= 0) return; } if (a.t <= 0) { delete u.ail[k]; u.dirty = true; } }
      if (u.barT > 0) { u.barT -= DT; if (u.barT <= 0) u.bar = 0; } if (u.stay > 0) u.stay -= DT; if (u.taunt > 0) u.taunt -= DT; if (u.regen.length) { u.rgT = (u.rgT || 0) + DT; if (u.rgT >= 1) { u.rgT = 0; let v = 0; for (const r of u.regen) { v += r.v; r.t -= 1; } u.regen = u.regen.filter(r => r.t > 0); heal(u, u, v); } }
      const stop = stopped(u); if (u.brk > 0) { u.brk -= DT; if (u.brk <= 0) { u.gm *= u.kind ? 1.12 : 1; u.g = u.gm; u.an = 'idle'; u.at = 0; on('back', { u }); } return; }
      if (!stop) { const r = DT * (1 + (eff(u).spd / 100 - 1) * 0.5); for (const q of u.sk) if (q.cd > 0) q.cd -= r; else q.ready += DT; u.cdN -= DT; if (W.fight) for (const e of u.evT) { e.t -= DT; if (e.t <= 0) { e.t = e.p.o.v; run(u, e.p.fx, { tgt: u.tgt && u.tgt.hp > 0 ? u.tgt : foesUp()[0], key: e.p.key + u.id, pas: 1 }); } } }
    }

    /* ---- 稼ぎ ---- */
    function reward(b) {
      const lv = b.lv, tier = W.mode === 'tower' ? R.tierOf(lv) : D.land[W.land].i, ld = D.lands[tier], big = b.kind, m = big === 'boss' ? 25 : big ? 10 : 1; R.kill(S, b.id); W.kpm.push(W.t); const k = S.foes[b.id]; if (!(k.lv > lv)) k.lv = Math.floor(lv); if (big) S.stat.boss++;
      const ups = R.gainXp(S, R.xpOf(lv) * m); if (ups.length) { on('level', { ids: ups }); for (const id of ups) { const u = W.party.find(p => p.id === id); if (u) { const r = u.hp / u.mhp; u.s = R.stat(S, id, null, W.aura); u.mhp = u.s.hp; u.hp = min(u.mhp, u.mhp * r + (u.hp > 0 ? u.mhp * 0.12 : 0)); u.dirty = true; } } }
      const got = { u: b, money: 0, stone: 0, scrap: 0, kake: null, items: [], ex: null }; let luck = 0; for (const p of W.party) luck += p.s.luck || 0; luck = 1 + luck;
      got.money = R.many(R.moneyOf(tier) * (0.8 + rnd() * 0.4) * m); S.money += got.money; if (rnd() < R.dropRate.stone * m) { got.stone = big === 'boss' ? 15 : big ? 4 : 1 + (rnd() < 0.5 ? 1 : 0); S.stone += got.stone; } if (rnd() < R.dropRate.scrap * m) { got.scrap = 1 + Math.floor(rnd() * 2 * min(6, m)); S.scrap += got.scrap; }
      if (rnd() < R.dropRate.kake * m) { const id = R.pick(ld.kake), n = big === 'boss' ? 6 : 1; got.kake = [id, n]; R.giveKake(S, id, n); }
      const n = R.many(R.dropRate.item * luck * (big === 'boss' ? 42 : big ? 14 : 1)); for (let i = 0; i < n; i++) { const it = R.makeItem(S, ld.id, Math.floor(lv), R.rollRar(big ? 2 : 1, big ? 1 : 0)), keep = R.take(S, it); got.items.push([it, keep]); }
      if (W.mode === 'land' && !W.drop && rnd() < R.dropRate.ex * m) { const own = ld.kake.filter(i => S.heroes[i]); if (own.length) W.wantDrop = R.pick(own); }
      on('loot', got);
      if (W.mode === 'land') { const a = S.area[W.land] || (S.area[W.land] = { k: 0, n: 0 }); a.n++; if (big === 'boss') a.k = 0; else a.k++; }
    }

    /* ---- 行き先 ---- */
    function centre() { const L = alive(W.party); if (!L.length) return; let x = 0, y = 0; for (const p of L) { x += p.x; y += p.y; } W.cx = x / L.length; W.cy = y / L.length; }
    const free = (x, y) => !host.free || host.free(x, y);
    function plan() {
      if (W.mode === 'tower') return planTower(); const g = W.goal, M = SL.land.MARK;
      if (!g || hyp(g.x - W.cx, g.y - W.cy) < 56) { const i = Math.floor(W.cx / M), j = Math.floor(W.cy / M); let b = null, bs = -1; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const m = SL.land.mark(W.land, i + p, j + q), d = hyp(m.x - W.cx, m.y - W.cy); if (d < 160) continue; const s = rnd() + (W.dir ? ((m.x - W.cx) * W.dir[0] + (m.y - W.cy) * W.dir[1]) / d * 0.55 : 0) - d / 1600; if (s > bs) { bs = s; b = m; } } if (b) { const d = hyp(b.x - W.cx, b.y - W.cy); W.dir = [(b.x - W.cx) / d, (b.y - W.cy) / d]; W.goal = { x: b.x, y: b.y + 18 }; } }
      if (W.wantDrop && !W.drop) { for (let k = 0; k < 12; k++) { const a = rnd() * 6.28, x = W.cx + Math.cos(a) * 120, y = W.cy + Math.sin(a) * 90; if (free(x, y)) { W.drop = { x, y, id: W.wantDrop, t: W.t }; W.wantDrop = null; on('glint', W.drop); break; } } }
      if (!W.camp) camp();
    }
    function camp() {
      const g = W.goal, ld = D.land[W.land], lv = ld.lv, ar = S.area[W.land] || (S.area[W.land] = { k: 0, n: 0 }), dx = g.x - W.cx, dy = g.y - W.cy, d = hyp(dx, dy) || 1; let x = 0, y = 0;
      for (let k = 0; k < 26; k++) { const a = Math.atan2(dy, dx) + (rnd() - 0.5) * (0.5 + min(k, 16) * 0.24), r = 165 + rnd() * 60; x = W.cx + Math.cos(a) * r; y = W.cy + Math.sin(a) * r * 0.9; if (k < 18 && host.open ? host.open(x - Math.cos(a) * 14, y - Math.sin(a) * 14) : free(x, y)) break; }
      const strong = R.partyPow(S) >= R.reqPow(lv) * 0.8, wantBoss = strong && ar.k >= 90 && rnd() < 0.3 && (!host.seen || host.seen(ld.boss)); W.camp = { x, y }; W.boss = null;
      if (wantBoss) { const a = Math.atan2(y - W.cy, x - W.cx), u = mkFoe(ld.boss, lv, 'boss', W.cx + Math.cos(a) * 235, W.cy + Math.sin(a) * 200); u.walk = 1; W.foes.push(u); W.boss = u; W.camp.x = u.x; W.camp.y = u.y; on('boss', { u }); return; }
      const n = max(1, R.many(R.groupSize(lv) * (S.party.length < 3 ? 0.55 + S.party.length * 0.15 : 1))); for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(), r = n > 1 ? 30 + rnd() * 18 : 0; W.foes.push(mkFoe(R.pick(ld.foes), lv, '', x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 0.75)); }
    }
    const FLOOR = 440;
    function planTower() {
      if (W.camp) return; const f = W.floor, lv = R.floorLv(f), q = Math.floor((f - 1) / 10), ld = D.lands[(q * 5 + Math.floor(q / 12)) % 12], gate = f % 10 === 0, part = W.part || 0, x = f * FLOOR + (part ? 330 : 150); W.camp = { x, y: 0 }; W.boss = null;
      if (gate && part) { const u = mkFoe(ld.boss, lv, 'gate', x + 40, 0); W.foes.push(u); W.boss = u; on('boss', { u, tower: 1 }); return; }
      const n = max(1, R.many(R.groupSize(lv) * 0.9)); for (let i = 0; i < n; i++) W.foes.push(mkFoe(ld.foes[(f + i) % ld.foes.length], lv, '', x + i * 26 - n * 10 + rnd() * 8, (i % 3 - 1) * 10 + (rnd() - 0.5) * 4));
    }
    /* 歩くときの並び。先頭のうしろへ、ゆるく固まってついていく */
    const TRAIL = [[8, 0], [-10, -11], [-12, 12], [-28, 1], [-34, -15], [-36, 15], [-50, -5], [-54, 9], [-66, -14], [-70, 3]];
    function walk() {
      const L = alive(W.party), T = W.drop && !W.fight ? W.drop : W.camp || W.goal; if (!T) return; let dx = T.x - W.cx, dy = T.y - W.cy; const d = hyp(dx, dy) || 1; dx /= d; dy /= d; W.hx = (W.hx || dx) * 0.94 + dx * 0.06; W.hy = (W.hy || dy) * 0.94 + dy * 0.06; const hl = hyp(W.hx, W.hy) || 1, hx = W.hx / hl, hy = W.hy / hl;
      let k = 0, mo = 0; for (let i = 0; i < L.length; i++) mo += TRAIL[i % 10][0]; mo /= L.length; for (const u of L) { if (u.act) { u.act.t += DT; if (u.act.t < u.act.end) continue; u.act = null; u.an = 'idle'; u.at = 0; } const q = TRAIL[k++ % 10], o = [q[0] - mo, q[1]], tx = W.cx + dx * 34 + hx * o[0] - hy * o[1], ty = W.cy + dy * 34 + (hy * o[0] + hx * o[1]) * 0.8, ex = hyp(tx - u.x, ty - u.y), v = min(150, 74 + max(0, ex - 26) * 1.6); step(u, tx, ty, v, 2); if (abs(dx) > 0.2) u.f = dx > 0 ? 1 : -1; }
      if (W.drop && hyp(W.drop.x - W.cx, W.drop.y - W.cy) < 26) { const g = W.drop; W.drop = null; const r = R.giveEx(S, g.id); on('ex', { id: g.id, r }); rebuild(); }
      /* 物に引っかかって進めない時は、しばらくすり抜ける */
      W.stuck += DT; if (W.stuck > 1.2) { if (hyp(W.cx - W.lastX, W.cy - W.lastY) < 26) W.ghost = 1.6; W.stuck = 0; W.lastX = W.cx; W.lastY = W.cy; }
    }
    function collide(u) {
      if (W.mode === 'tower') { if (u.y > 15) u.y = 15; if (u.y < -13) u.y = -13; return; } if (W.ghost > 0 || !host.solids) return; const r = u.foe ? 12 : 6;
      host.solids(u.x, u.y, (x, y, R0) => { const dx = u.x - x, dy = (u.y - y) * 1.5, d = hyp(dx, dy), m = R0 + r; if (d < m) { if (d < 0.1) { u.x += 1; return; } const k = (m - d) / d; u.x += dx * k; u.y += dy * k / 1.5; if (u.mv) { const s = (u.u % 2 ? 1 : -1); u.x += -dy / d * s * 0.7; u.y += dx / d * s * 0.5; } } });
    }

    /* ---- 一刻み ---- */
    W.tick = () => {
      W.t += DT; for (const u of W.party) { u.px = u.x; u.py = u.y; u.at += DT * 1000 * u.sp; } for (const u of W.foes) { u.px = u.x; u.py = u.y; u.at += DT * 1000 * u.sp; } if (W.ghost > 0) W.ghost -= DT;
      if (W.fx.length) { const L = W.fx; W.fx = []; for (const q of L) if (q.t <= W.t) q.f(); else W.fx.push(q); }
      for (const u of W.party) if (u.an === 'hurt' && u.hp > 0 && u.at > alen(u.id, 'hurt') * 0.8 && !stopped(u)) { u.an = 'idle'; u.at = 0; } for (const u of W.foes) { if (u.an === 'hurt' && u.hp > 0 && u.brk <= 0 && !stopped(u) && u.at > alen(u.id, 'hurt') * 0.8) { u.an = 'idle'; u.at = 0; } if (u.dead) u.dieT += DT; }
      if (W.foes.length && W.foes[0].dead || W.foes.some(f => f.dead && f.dieT > 0.7)) W.foes = W.foes.filter(f => !f.dead || f.dieT < 0.7);
      if (W.wipe > 0) { W.wipe -= DT; if (W.wipe <= 0) { for (const u of W.party) raise(u, 1); if (W.mode === 'tower') { const f = W.floor, id = R.backLand(S); W.go(id); on('home', { f, id }); return; } on('return'); } return; }
      if (W.rest > 0) W.rest -= DT;
      centre(); const P = alive(W.party), F = foesUp();
      if (!P.length) { wipe(); return; }
      if (!W.fight) {
        plan(); walk(); let m = 1e9; for (const f of W.foes) { if (f.dead) continue; const d = hyp(f.x - W.cx, f.y - W.cy); m = min(m, d); if (f.walk) step(f, W.cx, W.cy, 30, 40); else idle(f); }
        for (const u of P) { if (u.hp < u.mhp) u.hp = min(u.mhp, u.hp + u.mhp * 0.16 * DT); tick(u); }
        if (m < (W.mode === 'tower' ? 104 : 122)) meet();
      } else {
        W.ft += DT; const lim = W.boss ? 100 : 60; W.rage = W.ft > lim ? (W.ft - lim) * 0.06 : 0;
        if (!F.length) { over(); } else {
          let fb = null, bs = -1; for (const f of F) { let n = 0; for (const p of P) if (p.tgt === f) n++; if (n > bs) { bs = n; fb = f; } } W.focus = fb; const cnt = {}; for (const p of P) if (p.tgt) { p.slot = cnt[p.tgt.u] = (cnt[p.tgt.u] === undefined ? -1 : cnt[p.tgt.u]) + 1; } let k = 0; for (const f of F) f.slot = k++;
          for (const u of P) { u.mv = 0; tick(u); if (u.hp > 0 && !stopped(u)) hero(u, F); } for (const u of F) { u.mv = 0; tick(u); if (u.hp > 0 && u.brk <= 0 && !stopped(u)) foe(u, P); }
          W.dps = W.dps * 0.99 + (W.dealt || 0) / DT * 0.01; W.dealt = 0; for (const p of W.party) { p.dps = (p.dps || 0) * 0.99 + (p.dd || 0) / DT * 0.01; p.dd = 0; }
        }
      }
      apart(W.party, W.party.length > 6 ? 24 : W.party.length > 4 ? 20 : 17); apart(W.foes, 44); for (const u of W.party) collide(u); for (const u of W.foes) collide(u);
      for (const u of W.party) if (!u.act && u.hp > 0 && u.an !== 'hurt') { const a = u.mv > 3 ? 'run' : 'idle'; if (a !== u.an) { u.an = a; u.at = 0; } u.sp = a === 'run' ? min(1.6, max(0.8, u.mv / 84)) : 1; }
      if (W.kpm.length && W.kpm[0] < W.t - 120) W.kpm.shift();
    };
    function idle(f) { f.wait -= DT; if (f.wait <= 0) { f.wait = 1.6 + rnd() * 2.6; f.wx = f.hx + (rnd() - 0.5) * 40; f.wy = f.hy + (rnd() - 0.5) * 22; } if (W.mode === 'land' && f.wx !== undefined && f.wait > 1 && !step(f, f.wx, f.wy, 16, 3)) return; f.mv = 0; f.f = W.cx > f.x ? 1 : -1; }
    function meet() { W.fight = true; W.ft = 0; W.rage = 0; W.taken = W.dealt = 0; for (const f of W.foes) { f.on = 1; f.walk = 0; } for (const p of W.party) { if (p.hp <= 0) continue; p.pcd = {}; p.think = 0; p.sk.forEach(q => { q.ready = 0; }); } for (const p of W.party) if (p.hp > 0) { p.tgt = pickFoe(p, foesUp()); fire(p, 'meet', p.tgt); } on('meet', { boss: W.boss }); }
    function over() {
      W.fight = false; const wasBoss = W.boss; W.camp = null; W.boss = null; W.focus = null; for (const u of W.party) { if (u.hp <= 0) raise(u, 0.35); else u.hp = min(u.mhp, u.hp + u.mhp * 0.18); u.tgt = null; u.regen = []; if (u.act) { if (u.act.done) u.act.end = min(u.act.end, u.act.t + 0.22); else { u.act = null; u.an = 'idle'; u.at = 0; } } }
      on('won', { boss: wasBoss });
      if (W.mode === 'tower') { if (!W.part) { W.part = 1; } else { const f = W.floor; W.part = 0; S.tower.top = max(S.tower.top, f); S.tower.fail = S.tower.pw = 0; const st = 2 + Math.floor(f / 50) + (f % 10 === 0 ? 20 : 0); S.stone += st; const seat = D.tower.seats.includes(f); W.floor = f + 1; on('floor', { f, stone: st, seat }); } }
    }
    function wipe() { if (W.boss && W.mode === 'land') { const a = S.area[W.land]; if (a) a.k = Math.min(a.k, 30); } W.fight = false; W.camp = null; W.boss = null; W.focus = null; W.wipe = 2.4; W.fx = []; S.stat.wipe++; if (W.mode === 'tower') { S.tower.fail++; S.tower.pw = R.partyPow(S); } for (const f of W.foes) f.gone = 1; W.foes = []; on('wipe'); }
    function startFloor(f) { W.floor = f; W.part = 0; W.camp = null; W.foes = []; W.fight = false; let i = 0; for (const u of W.party) { u.x = u.px = f * FLOOR - 40 - i * 13; u.y = u.py = (i % 3 - 1) * 9; u.f = 1; i++; } centre(); }

    /* 行き先を変える */
    W.go = id => {
      S.land = id; if (id !== 'tower') S.tower.back = id; W.land = id; W.mode = id === 'tower' ? 'tower' : 'land'; W.foes = []; W.fx = []; W.camp = W.goal = W.boss = W.drop = W.focus = null; W.wantDrop = null; W.fight = false; W.wipe = 0; W.dir = null; W.part = 0; W.dps = 0; W.kpm = []; if (!W.party.length) rebuild(); for (const u of W.party) { raise(u, 1); u.bar = 0; }
      if (W.mode === 'tower') startFloor(S.tower.top + 1); else { const m = SL.land.mark(id, Math.floor(rnd() * 9) - 4, Math.floor(rnd() * 9) - 4); let i = 0; for (const u of W.party) { u.x = u.px = m.x + TRAIL[i % 10][0]; u.y = u.py = m.y + 34 + TRAIL[i % 10][1]; i++; } centre(); } on('go', id);
    };
    W.rebuild = rebuild; W.eff = eff; W.FLOOR = FLOOR; W.DT = DT; W.perMin = () => W.kpm.length < 3 ? 0 : W.kpm.length / max(0.5, (W.t - W.kpm[0]) / 60);
    W.alen = alen; rebuild(); return W;
  };
})(typeof window !== 'undefined' ? window : self);
