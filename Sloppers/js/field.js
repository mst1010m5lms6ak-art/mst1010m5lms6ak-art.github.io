/* 旅と戦い。1/30秒ずつ進む。画面には触れず、起きたことを on(種類, 中身) で知らせるだけ
   2.2.0 AIフルリブート: 共有ブラックボード / Utility AI(粘着性+ヒステリシス) / 動的スロット予約 / 遠距離カイト / 複数予兆回避 / 敵の脳筋安定化 */
(function (G) {
  'use strict';
  const SL = G.SL, D = SL.D, R = SL.R, min = Math.min, max = Math.max, abs = Math.abs, hyp = Math.hypot, rnd = () => R.rnd();
  const DT = 1 / 30, ARMS = D.ARMS;
  /* 敵の体の大きさ。[斬られる所までの横幅, 高さ] */
  const BODY = SL.BODY = SL.BODY || {};
  const lenOf = {}; const alen = (c, a) => { const k = c + a; if (lenOf[k]) return lenOf[k]; const A = SL.chars && SL.chars[c] && SL.chars[c].anims[a]; let t = 0; if (A) for (const q of A) t += q.d; return lenOf[k] = t || 1200; };
  /* 素手は攻撃のたびにパンチかキックを引く。立つ所は届く距離の短いキックに合わせる */
  const swingOf = u => 'attack_' + (u.arm !== 'bare' ? u.arm : Math.random() < 0.5 ? 'punch' : 'kick'), reachOf = u => 'attack_' + (u.arm !== 'bare' ? u.arm : 'kick');
  const blowOf = (u, a) => u.foe ? SL.blow.foe[u.id] : (u.H.ride ? SL.blow.rider : SL.blow.hero)[a];
  const STOP = { freeze: 1, stun: 1, sleep: 1 };
  const OCTO_WET = { suisou: 1, kaitei: 1, shiokumi: 1, ichiba: 1, yokocho: 1 };

  SL.Field = function (S, host) {
    const W = { t: 0, land: S.land, party: [], foes: [], fight: false, ft: 0, camp: null, goal: null, fx: [], cx: 0, cy: 0, aura: {}, wipe: 0, rage: 0, dps: 0, kpm: [], drop: null, boss: null, stuck: 0, lastX: 0, lastY: 0, map: null, lv: 1, gd: { x: 0, y: 0 }, trail: [{ x: 0, y: 0 }], fade: null };
    const on = (k, a) => { if (host.on) host.on(k, a); };
    let uid = 1;

    /* 再利用バッファ（毎ティックの配列生成を抑制） */
    const BB = { P: [], F: [], zones: [], boss: false, totHp: 0, left: 10, low: null, lowR: 1, miss: 0, ill: 0, critIll: 0, hasBrk: false, inc: { rise: 0, cure: 0, bar: 0, taunt: 0 } };
    const tmpP = [], tmpF = [], tmpArea = [];
    const fillAlive = (src, dst) => { dst.length = 0; for (let i = 0; i < src.length; i++) if (src[i].hp > 0) dst.push(src[i]); return dst; };
    const fillFoesUp = dst => { dst.length = 0; for (let i = 0; i < W.foes.length; i++) { const f = W.foes[i]; if (f.hp > 0 && f.on) dst.push(f); } return dst; };
    const alive = L => L.filter(u => u.hp > 0), foesUp = () => fillFoesUp(tmpF);

    /* ---- 体 ---- */
    const eff = u => { if (!u.dirty) return u.e; const b = u.s, e = u.e; for (const k in b) e[k] = b[k]; let mAtk = 0, mDef = 0, mInt = 0, mRes = 0, mSpd = 0; for (let i = 0; i < u.buf.length; i++) { const q = u.buf[i], v = q.v * q.n, s = q.s; if (s === 'atk') mAtk += v; else if (s === 'def') mDef += v; else if (s === 'int') mInt += v; else if (s === 'res') mRes += v; else if (s === 'spd') mSpd += v; else e[s] = (e[s] || 0) + v; } e.atk *= max(0.2, 1 + mAtk); e.def *= max(0.2, 1 + mDef); e.int *= max(0.2, 1 + mInt); e.res *= max(0.2, 1 + mRes); e.spd *= max(0.2, 1 + mSpd); const a = u.ail; if (a.burn) e.def *= 0.9; if (a.curse) { e.atk *= 0.85; e.int *= 0.85; } if (a.para) e.spd *= 0.65; e.crt = min(0.9, e.crt); e.avd = min(0.6, e.avd); e.cut = min(0.8, max(-1, e.cut || 0)); u.dirty = false; return e; };
    const base = (id, side, s) => ({ u: uid++, id, side, x: 0, y: 0, px: 0, py: 0, f: 1, st: 'idle', an: 'idle', at: 0, sp: 1, hp: s.hp, mhp: s.hp, bar: 0, barT: 0, s, e: {}, dirty: true, buf: [], ail: {}, tgt: null, think: rnd() * 0.25, act: null, cdN: rnd() * 0.4, sk: [], taunt: 0, tauntBy: null, stay: 0, hurtT: 0, born: W.t, regen: [], pcd: {}, evT: [], vx: 0, vy: 0, g: 0, gm: 0, brk: 0, wait: 0, slot: -1, slTgt: 0, hits: 0, stall: 0, kite: 0, kiteCd: 0, fSide: 0, m: { d: 0, t: 0, h: 0 } });
    function mkHero(id, i) {
      const h = S.heroes[id], H = D.heroes[id], s = R.stat(S, id, null, W.aura), u = base(id, 0, s); u.hero = id; u.H = H; u.idx = i; u.arm = s.arm; u.cls = ARMS[u.arm].c; u.far = ARMS[u.arm].far; u.pm = R.pasMul(h); u.xm = R.exMul(h);
      u.sk = [0, 1, 2].map(k => { const q = R.skill(id, k, h); q.cd = q.ct * [0.3, 0.45, 0.6][k]; q.sup = !q.fx.some(e => e.k === 'hit'); q.ready = 0; return q; });
      u.pas = H.p.filter(p => p[1] !== 'always').map((p, n) => ({ n: p[0], on: p[1], fx: p[2].map(e => Object.assign({}, e, e.p ? { p: e.p * u.pm } : e.v && e.k !== 'cool' ? { v: e.v * u.pm } : {})), o: p[3] || {}, key: 'p' + n }));
      if (h.ex) u.pas.push({ n: H.x[0], on: H.x[2], fx: H.x[3].map(e => Object.assign({}, e, e.p ? { p: e.p * u.xm } : e.v ? { v: e.v * u.xm } : e.c ? { c: min(1, e.c * u.xm) } : {})), o: H.x[4] || {}, key: 'x', ex: 1 });
      const allFx = u.sk.flatMap(q => q.fx).concat(u.pas.flatMap(p => p.fx));
      u.kit = { taunt: allFx.some(e => e.k === 'taunt'), heal: allFx.some(e => e.k === 'heal' || e.k === 'regen' || e.k === 'rise'), cure: allFx.some(e => e.k === 'cure'), bar: allFx.some(e => e.k === 'bar'), strip: allFx.some(e => e.k === 'strip'), brk: allFx.some(e => (e.b || 0) >= 1.5 || e.k === 'gauge'), xa: allFx.some(e => e.xa || e.xk), xh: allFx.some(e => e.xh) };
      u.pas.forEach(p => { if (p.on === 'every') u.evT.push({ p, t: p.o.v * (0.4 + rnd() * 0.4) }); }); return u;
    }
    function mkFoe(id, lv, kind, x, y) {
      const s = R.foe(id, lv, kind), F = D.foes[id]; s.cut = 0; const u = base(id, 1, s); u.foe = 1; u.F = F; u.lv = lv; u.kind = kind || ''; u.x = u.px = x; u.y = u.py = y; u.hx = x; u.hy = y; /* 盾は人数に合わせて厚くする。大勢で囲んでも、敵が一度は動けるように */ u.g = u.gm = s.g * (kind ? 1 : 1 + max(0, S.party.length - 3) * 0.55); u.f = -1; u.far = F.far || 0; u.scale = 1; u.sl = new Int32Array(10);
      u.sk = F.a.map((a, i) => ({ n: a[0], i, ct: a[1] * 0.7, cd: a[1] * (0.25 + rnd() * 0.4), ready: 0, fx: a[2].map(e => e.k === 'hit' ? Object.assign({}, e, { p: e.p * 0.82 }) : e), lv: 1, sup: !a[2].some(e => e.k === 'hit') })); u.pas = []; u.cdN = 0.6 + rnd() * 1.2; return u;
    }
    /* 編成や強さが変わった時に作り直す。体力の割合、場所、技の待ち時間は引き継ぐ */
    function rebuild() {
      W.aura = R.aura(S, S.party); const old = {}; for (const u of W.party) old[u.id] = u;
      W.party = S.party.map((id, i) => { const u = mkHero(id, i), o = old[id]; if (o) { for (const k of ['x', 'y', 'px', 'py', 'f', 'st', 'an', 'at', 'sp', 'ail', 'tgt', 'act', 'taunt', 'bar', 'barT', 'u', 'born', 'down', 'lift', 'stay', 'dps', 'dd', 'm']) if (o[k] !== undefined) u[k] = o[k]; u.buf = o.buf; if (u.act && u.arm !== o.arm) { u.act = null; u.an = 'idle'; } u.hp = u.mhp * o.hp / o.mhp; u.sk.forEach((q, n) => { q.cd = min(q.ct, o.sk[n].cd); }); } else { const c = W.party.find(p => p.hp > 0) || { x: W.cx, y: W.cy }; u.x = u.px = c.x - 14 - rnd() * 12; u.y = u.py = c.y + (rnd() - 0.5) * 30; } return u; });
      for (const f of W.foes) if (f.tgt && !W.party.includes(f.tgt)) f.tgt = null; for (const p of W.party) if (p.tgt && !W.foes.includes(p.tgt)) p.tgt = null; on('party');
    }

    /* ---- 力の受け渡し ---- */
    const MAIN = { t: { p: 'atk', m: 'int' } };
    const ailCount = u => { let n = 0; for (const k in u.ail) n++; return n; };
    function damage(a, b, e, o) {
      if (b.hp <= 0) return 0; o = o || {}; const A = eff(a), B = eff(b), typ = a.foe ? a.F.t : o.nrm && ARMS[a.arm].t || a.H.t, st = e.by === 'def' ? 'def' : MAIN.t[typ], phys = typ === 'p';
      if (!o.sure && (a.ail.blind && rnd() < 0.5 || rnd() < B.avd && !b.brk && !stopped(b))) { on('miss', { u: b, by: a }); fire(b, 'dodge', a); return 0; }
      const atk = A[st] * (e.by === 'def' ? 1.35 : 1), df = (phys ? B.def : B.res) * (1 - (e.pen || 0)); let v = atk * e.p * atk / (atk + df + 1e-9), m = 1 + (A.dmg || 0);
      if (o.nrm) m += A.nrm || 0; else m += A.skl || 0;
      const na = ailCount(b); if (na) { m += (A.vsail || 0) + (e.xa || 0) + (e.xk || 0) * na; } if (e.xh && b.hp < b.mhp * 0.4) m += e.xh; if (A.solo && foesUp().length === 1) m += A.solo;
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
      let left = v; if (b.bar > 0) { const k = min(b.bar, left); b.bar -= k; left -= k; } b.hp -= left; if (!b.foe && o.by && o.by.foe) { W.taken = (W.taken || 0) + v; b.m.t += v; } if (o.by && !o.by.foe) { o.by.m.d += v; W.dealt = (W.dealt || 0) + v; o.by.dd = (o.by.dd || 0) + v; }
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
    function heal(a, b, v, q) { if (b.hp <= 0) return; if (b.ail.curse) v *= 0.5; const h = min(b.mhp - b.hp, v); if (h < b.mhp * 0.002) return; b.hp += h; if (a && a.m) a.m.h += h; if (!q || h > b.mhp * 0.03) on('heal', { u: b, v: h }); }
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
    function inArea(u, e, tgt, z, out) {
      const res = out || []; res.length = 0;
      if (z) { for (const q of W.party) if (q.hp > 0 && inZone(z, q.x, q.y, 0)) res.push(q); return res; }
      const L = u.foe ? fillAlive(W.party, tmpP) : foesUp();
      if (!e.a) { if (tgt && tgt.hp > 0) res.push(tgt); return res; }
      const cx = e.at === 'tgt' && tgt ? tgt.x : u.x, cy = e.at === 'tgt' && tgt ? tgt.y : u.y, r = e.r;
      if (e.a === 'line') {
        let dx = tgt ? tgt.x - u.x : u.f, dy = tgt ? tgt.y - u.y : 0; const l = hyp(dx, dy) || 1; dx /= l; dy /= l;
        for (let i = 0; i < L.length; i++) { const q = L[i], ax = q.x - u.x, ay = q.y - u.y, k = ax * dx + ay * dy; if (k > -20 && k < r + 20 && abs(ax * dy - ay * dx) < 30 + (q.foe ? BODY[q.id][0] * 0.4 : 0)) res.push(q); }
        return res;
      }
      const w = (e.at === 'tgt' ? 0 : 34);
      for (let i = 0; i < L.length; i++) { const q = L[i]; if (hyp(q.x - cx, (q.y - cy) * 1.25) < r + w + (q.foe ? BODY[q.id][0] * 0.5 : 0)) res.push(q); }
      return res;
    }
    const who = (u, to, o) => { const mine = u.foe ? foesUp().slice() : alive(W.party); if (to === 'team') return mine; if (to === 'low') { if (o.ally && o.ally.hp > 0) return [o.ally]; let b = null; for (const p of mine) if (!b || p.hp / p.mhp < b.hp / b.mhp) b = p; return b ? [b] : []; } return [u]; };
    function run(u, fx, o) {
      let hit = o.hit || null; const E = eff(u), boost = 1 + (E.heal || 0);
      const amt = e => e.p * (e.by === 'mhp' ? 1 : e.by === 'def' ? E.def : e.by === 'int' ? max(E.int, E.atk * 0.8) : E.atk);
      for (const e of fx) switch (e.k) {
        case 'hit': { hit = inArea(u, e, o.tgt, e.a && e.a !== 'all' ? o.zone : null); const n = e.n || 1; for (const t of hit) on('fx', { u, t, e, cls: u.cls, sk: o.sk, pas: o.pas }); for (let i = 0; i < n; i++) { if (i === 0) { for (const t of hit) if (t.hp > 0) { damage(u, t, e, { nrm: o.nrm, big: e.p > 5 }); if (!o.pas) fire(u, 'hit', t); } } else W.fx.push({ t: W.t + i * 0.1, f: () => { for (const t of hit) if (t.hp > 0) damage(u, t, e, { nrm: o.nrm, big: e.p > 5, sure: 1 }); } }); } break; }
        case 'heal': for (const t of who(u, e.to, o)) heal(u, t, (e.by === 'mhp' ? e.p * t.mhp : amt(e)) * boost); break;
        case 'regen': for (const t of who(u, e.to, o)) { t.regen.push({ t: e.d, v: amt(e) * boost, by: u }); on('buff', { u: t, s: 'heal' }); } break;
        case 'bar': for (const t of who(u, e.to, o)) shield(t, (e.by === 'mhp' ? e.p * t.mhp : amt(e)) * (1 + (E.heal || 0) * 0.5), e.d); break;
        case 'up': for (const t of who(u, e.to, o)) buff(t, e, e.d, 0, o.key); break;
        case 'down': for (const t of e.to === 'all' ? (u.foe ? alive(W.party) : foesUp().slice()) : e.to === 'tgt' ? (o.tgt ? [o.tgt] : []) : hit || []) if (t.hp > 0) { buff(t, e, e.d * (t.kind ? 0.75 : 1), 1, o.key); if (t.foe && t.gm && t.brk <= 0) chip(t, 0.6, u); } break;
        case 'ail': for (const t of e.to === 'all' ? (u.foe ? alive(W.party) : foesUp().slice()) : hit || (o.tgt ? [o.tgt] : [])) ail(u, t, e); break;
        case 'ailr': for (const t of foesUp().slice()) if (o.tgt && hyp(t.x - o.tgt.x, t.y - o.tgt.y) < e.r) ail(u, t, e); break;
        case 'taunt': u.taunt = e.d; for (const t of foesUp()) if (hyp(t.x - u.x, t.y - u.y) < 220) { t.tgt = u; t.tauntT = e.d; } on('taunt', { u }); break;
        case 'cool': for (const t of who(u, e.to, o)) for (const q of t.sk) if (!(t === u && o.sk === q)) q.cd = max(0, q.cd - e.v); on('cool', { u, to: e.to }); break;
        case 'cure': for (const t of who(u, e.to, o)) { let n = 0; for (const k in t.ail) { delete t.ail[k]; n = 1; } const b = t.buf.length; t.buf = t.buf.filter(q => !q.neg); if (n || b !== t.buf.length) { t.dirty = true; on('cure', { u: t }); } } break;
        case 'strip': { const t = o.tgt; if (t && t.hp > 0) { t.buf = t.buf.filter(q => q.neg); t.bar = 0; t.dirty = true; } break; }
        case 'gauge': if (o.tgt && o.tgt.gm && o.tgt.brk <= 0 && o.tgt.hp > 0) chip(o.tgt, e.v, u); break;
        case 'rise': for (const t of W.party) if (t.hp <= 0) { raise(t, e.p); on('rise', { u: t }); } break;
        case 'stay': u.stay = e.d; break;
      }
    }
    const raise = (t, p) => { t.hp = t.mhp * p; t.dead = 0; t.down = 0; t.st = t.an = 'idle'; t.at = 0; t.ail = {}; t.buf = []; t.dirty = true; t.act = null; };

    /* ---- 道さがし ---- 升目の地図の上を歩く。通れない升へは入れない */
    const WD = SL.world, TW = WD.TW, TH = WD.TH, floor = Math.floor;
    const okC = (cx, cy) => W.map ? WD.okIn(W.map.r, cx, cy) : 1, okP = (x, y) => okC(floor(x / TW), floor(y / TH)), okB = (x, y) => okP(x - 5, y) && okP(x + 5, y);
    const los = (x0, y0, x1, y1) => { if (!W.map) return true; const d = hyp(x1 - x0, (y1 - y0) * 1.6), n = Math.ceil(d / 7); for (let i = 1; i <= n; i++) { const u = i / n; if (!okB(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u)) return false; } return true; };
    /* 弾は水や柵の上を越えるが、建物は越えない */
    const sight = (x0, y0, x1, y1) => { if (!W.map) return true; const n = Math.ceil(hyp(x1 - x0, y1 - y0) / 12); for (let i = 1; i < n; i++) { const u = i / n, k = WD.kindIn(W.map.r, floor((x0 + (x1 - x0) * u) / TW), floor((y0 + (y1 - y0) * u) / TH)); if (k === 8) return false; } return true; };
    /* 目的地からの遠さを、窓の中の全部の升に書く。壁ぎわは少し遠いことにして、道のまん中を歩かせる */
    function flow(gx, gy, X0, Y0, w, h, fx, fy) {
      const d = new Uint16Array(w * h).fill(65535), ok = new Uint8Array(w * h), B = []; { const r = W.map.r; const l = max(0, r.x0 - X0), n = min(w, r.x0 + r.cw - X0) - l; if (n > 0) for (let y = max(0, r.y0 - Y0); y < h && y + Y0 < r.y0 + r.ch; y++) { const a = (Y0 + y - r.y0) * r.cw + X0 + l - r.x0; ok.set(r.ok.subarray(a, a + n), y * w + l); } }
      /* 歩き出す升まで届いたら、まわりを少し広げた所で打ち切る */ const me = (floor(fy / TH) - Y0) * w + floor(fx / TW) - X0; let end = 65000;
      const push = (i, v) => { if (v < d[i]) { d[i] = v; (B[v] || (B[v] = [])).push(i); } }, sx = floor(gx / TW) - X0, sy = floor(gy / TH) - Y0; if (sx < 0 || sy < 0 || sx >= w || sy >= h || !ok[sy * w + sx]) return null; push(sy * w + sx, 0);
      for (let v = 0; v < B.length && v <= end; v++) { const L = B[v]; if (!L) continue; for (const i of L) { if (d[i] !== v) continue; if (i === me) end = v + 90; const x = i % w, y = (i / w) | 0; const wall = !(x > 0 && ok[i - 1]) || !(x < w - 1 && ok[i + 1]) ? 4 : !(y > 0 && ok[i - w]) || !(y < h - 1 && ok[i + w]) ? 2 : 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { if (!p && !q) continue; const X = x + p, Y = y + q; if (X < 0 || Y < 0 || X >= w || Y >= h) continue; const j = Y * w + X; if (!ok[j] || p && q && (!ok[y * w + X] || !ok[Y * w + x])) continue; push(j, v + (p ? q ? 5 : 4 : 2) + wall); } } B[v] = null; }
      return { d, w, h, X0, Y0, gx, gy };
    }
    /* いま居る升から何升か先まで下り、まっすぐ歩いて行ける一番遠い所を返す */
    function ahead(f, x, y, far) { let cx = floor(x / TW) - f.X0, cy = floor(y / TH) - f.Y0; if (cx < 0 || cy < 0 || cx >= f.w || cy >= f.h) return null; let i = cy * f.w + cx; if (f.d[i] === 65535) return null; let bx = f.gx, by = f.gy, hit = 0; if (f.d[i] === 0) return [f.gx, f.gy, 0]; for (let n = 0; n < (far || 8); n++) { let b = i, bd = f.d[i]; const X = i % f.w, Y = (i / f.w) | 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const a = X + p, c = Y + q; if (a < 0 || c < 0 || a >= f.w || c >= f.h) continue; const j = c * f.w + a; if (f.d[j] < bd && !(p && q && (f.d[Y * f.w + a] === 65535 || f.d[c * f.w + X] === 65535))) { bd = f.d[j]; b = j; } } if (b === i) break; i = b; const px = (i % f.w + f.X0) * TW + 8, py = (((i / f.w) | 0) + f.Y0) * TH + 4; if (n > 0 && !los(x, y, px, py)) break; bx = px; by = py; hit = 1; if (!f.d[i]) { bx = f.gx; by = f.gy; break; } } return hit ? [bx, by, f.d[i]] : [f.gx, f.gy, 0]; }
    const snapTo = (x, y) => { if (okB(x, y)) return [x, y]; const cx = floor(x / TW), cy = floor(y / TH); for (let r = 1; r < 26; r++) for (let q = -r; q <= r; q++) for (let p = -r; p <= r; p++) { if (max(abs(p), abs(q)) !== r) continue; if (okC(cx + p, cy + q)) return [(cx + p) * TW + 8, (cy + q) * TH + 4]; } return [x, y]; };

    /* ---- 戦場ブラックボード & 戦術AI（フルリブート） ---- */
    const guess = (u, p) => { const e = u.e, st = u.foe ? (u.F.t === 'm' ? e.int : e.atk) : ((ARMS[u.arm].t || u.H.t) === 'm' ? e.int : u.H.w.def > 1.5 ? max(e.def, e.atk) : e.atk); return (st || 1) * p * 0.6; };
    const zoneOf = (u, q) => { const e = q && q.fx.find(k => k.k === 'hit' && k.a); if (!e || e.a === 'all' || !u.tgt) return null; const t = u.tgt; if (e.a === 'line') { let dx = t.x - u.x, dy = t.y - u.y; const l = hyp(dx, dy) || 1; return { a: 'line', x: u.x, y: u.y, dx: dx / l, dy: dy / l, r: e.r, w: 24 }; } return { a: 'round', x: e.at === 'tgt' ? t.x : u.x, y: e.at === 'tgt' ? t.y : u.y, r: e.r + (e.at === 'tgt' ? 0 : 20) }; };
    const inZone = (z, x, y, m) => { if (z.a === 'line') { const ax = x - z.x, ay = y - z.y, k = ax * z.dx + ay * z.dy; return k > -20 - m && k < z.r + 20 + m && abs(ax * z.dy - ay * z.dx) < z.w + m; } return hyp(x - z.x, (y - z.y) * 1.25) < z.r + m; };
    const allSafe = (x, y, m) => { const Z = BB.zones; for (let i = 0; i < Z.length; i++) if (inZone(Z[i].z, x, y, m)) return false; return true; };

    /* 毎戦闘ティック冒頭に1回だけ全戦況を集計（範囲予定ダメージ・予定回復・全予兆・盾削り体制） */
    function buildBoard(P, F) {
      BB.P = P; BB.F = F; BB.boss = false; BB.totHp = 0; BB.hasBrk = false;
      BB.inc.rise = BB.inc.cure = BB.inc.bar = BB.inc.taunt = 0;
      BB.zones.length = 0;
      for (let i = 0; i < F.length; i++) {
        const f = F[i]; f._inc = 0; f._on = 0; BB.totHp += f.hp; if (f.kind) BB.boss = true;
        if (f.act && !f.act.done && f.act.zone) {
          let hitP = 0; for (let j = 0; j < P.length; j++) if (inZone(f.act.zone, P[j].x, P[j].y, 6)) hitP++;
          BB.zones.push({ z: f.act.zone, tl: max(0, f.act.hit - f.act.t), hitP, boss: !!f.kind });
        }
      }
      for (let i = 0; i < P.length; i++) { const p = P[i]; p._ih = 0; p._att = 0; if (p.kit && p.kit.brk) BB.hasBrk = true; }
      for (let i = 0; i < F.length; i++) { const t = F[i].tgt; if (t && t.hp > 0 && !t.foe) t._att = (t._att || 0) + 1; }
      /* 味方の詠唱中アクションから、範囲含む予定ダメージ＆予定回復＆支援重複フラグを集計 */
      for (let i = 0; i < P.length; i++) {
        const p = P[i]; if (!BB.hasBrk && p.cls) for (let j = 0; j < F.length; j++) if (F[j].F.weak.includes(p.cls)) { BB.hasBrk = true; break; }
        const a = p.act; if (!a || a.done) continue;
        if (a.q) {
          const E = eff(p), boost = 1 + (E.heal || 0);
          for (let k = 0; k < a.q.fx.length; k++) {
            const e = a.q.fx[k];
            if (e.k === 'hit') {
              const pow = guess(p, e.p * (e.n || 1));
              if (e.a) { const L = inArea(p, e, p.tgt, null, tmpArea); for (let j = 0; j < L.length; j++) L[j]._inc += pow; }
              else if (p.tgt && p.tgt.hp > 0) p.tgt._inc += pow;
            } else if (e.k === 'heal') {
              const est = (e.by === 'mhp' ? e.p * p.mhp : e.p * (e.by === 'def' ? E.def : max(E.int, E.atk * 0.8))) * boost;
              if (e.to === 'team') { for (let j = 0; j < P.length; j++) P[j]._ih += est; }
              else if (e.to === 'self') p._ih += est;
              else { let b = null; for (let j = 0; j < P.length; j++) if (!b || P[j].hp / P[j].mhp < b.hp / b.mhp) b = P[j]; if (b) b._ih += est; }
            } else if (e.k === 'rise') BB.inc.rise = 1;
            else if (e.k === 'cure' && e.to !== 'self') BB.inc.cure = 1;
            else if (e.k === 'bar' && e.to !== 'self') BB.inc.bar = 1;
            else if (e.k === 'taunt') BB.inc.taunt = 1;
          }
        } else if (p.tgt && p.tgt.hp > 0) p.tgt._inc += a.pow || 0;
        if (p.tgt && p.tgt.foe && p.tgt.hp > 0) p.tgt._on++;
      }
      for (let i = 0; i < P.length; i++) if (!P[i].act && P[i].tgt && P[i].tgt.foe && P[i].tgt.hp > 0) P[i].tgt._on++;
      let fb = null, bs = -1; for (let i = 0; i < F.length; i++) if (F[i]._on > bs) { bs = F[i]._on; fb = F[i]; } W.focus = fb;
      BB.left = BB.totHp / max(1, W.dps || 1);
      let low = null, lowR = 2, miss = 0, ill = 0, critIll = 0;
      for (let i = 0; i < P.length; i++) {
        const p = P[i], r = min(1, (p.hp + p.bar * 0.35 + p._ih * 0.85) / p.mhp);
        miss += 1 - r; if (r < lowR) { lowR = r; low = p; }
        let hasAil = 0; for (const k in p.ail) { hasAil = 1; break; }
        if (hasAil || p.buf.some(b => b.neg)) ill++;
        if (stopped(p) || p.ail.seal || p.ail.curse) critIll++;
      }
      BB.low = low; BB.lowR = lowR; BB.miss = P.length ? miss / P.length : 0; BB.ill = ill; BB.critIll = critIll;
    }

    /* 動的スロット予約: 味方が敵の周囲でスロットを奪い合って裏回りしないよう固定割り当て */
    const fist = u => u.arm === 'bare' || u.arm === 'punch' || u.arm === 'kick';
    const SLOTS = [[1, 0], [-1, 0], [1, 13], [-1, 13], [1, -12], [-1, -12], [1, 24], [-1, 24], [1, -22], [-1, -22]];
    const slotXY = (u, t, k, rng) => { const s = SLOTS[k % 10], oy = s[1] + (fist(u) && s[1] === 0 ? 6 : 0); return [t.x + s[0] * rng, t.y + oy]; };
    function claimSlot(u, t, rng) {
      const sl = t.sl || (t.sl = new Int32Array(10));
      /* 死んだ・別タゲの味方の古い予約を解放 */
      for (let i = 0; i < 10; i++) {
        const id = sl[i]; if (!id || id === u.u) continue;
        let keep = false; for (let j = 0; j < BB.P.length; j++) { const p = BB.P[j]; if (p.u === id && p.tgt === t && !p.far) { keep = true; break; } }
        if (!keep) sl[i] = 0;
      }
      if (u.slTgt === t.u && u.slot >= 0 && u.slot < 10 && sl[u.slot] === u.u) {
        const q = slotXY(u, t, u.slot, rng); if (okB(q[0], q[1])) return q;
        sl[u.slot] = 0;
      }
      let best = -1, bs = 1e9, bq = null;
      const mySide = u.x >= t.x ? 1 : -1;
      for (let i = 0; i < 10; i++) {
        if (sl[i] && sl[i] !== u.u) continue;
        const q = slotXY(u, t, i, rng); if (!okB(q[0], q[1])) continue;
        let sc = hyp(q[0] - u.x, (q[1] - u.y) * 1.4) + (SLOTS[i][0] === mySide ? 0 : 38);
        if (fist(u) && q[1] >= t.y) sc -= 12;
        if (sc < bs) { bs = sc; best = i; bq = q; }
      }
      if (best >= 0) { sl[best] = u.u; u.slot = best; u.slTgt = t.u; return bq; }
      u.slot = -1; u.slTgt = 0; return snapTo(t.x + mySide * rng, t.y);
    }

    /* スキル価値評価（Utility AI）: 最適ターゲットも含めて評価 */
    function bestHitTarget(u, e, F) {
      if (!e.a || e.a === 'all' || F.length < 2) return [u.tgt, u.tgt ? inArea(u, e, u.tgt, null, tmpArea).length : 0];
      let bt = u.tgt, bn = u.tgt ? inArea(u, e, u.tgt, null, tmpArea).length : 0;
      if (bn >= F.length) return [bt, bn];
      for (let i = 0; i < F.length; i++) {
        const f = F[i]; if (f === u.tgt) continue;
        const n = inArea(u, e, f, null, tmpArea).length;
        if (n > bn) { bn = n; bt = f; }
      }
      return [bt, bn];
    }
    function useful(u, q) {
      const P = BB.P, F = BB.F, left = BB.left, boss = BB.boss, tgt = u.tgt;
      let sc = 0, pickT = tgt;
      /* 敵予兆に味方が入っていて、着弾が近い（0.15〜1.35秒）なら全体障壁を合わせる */
      let urgentWarn = 0; for (let i = 0; i < BB.zones.length; i++) { const z = BB.zones[i]; if (z.hitP > 0 && z.tl <= 1.35 && z.tl >= 0.1) urgentWarn = max(urgentWarn, z.boss ? 2 : 1); }
      for (let idx = 0; idx < q.fx.length; idx++) {
        const e = q.fx[idx];
        switch (e.k) {
          case 'rise': if (P.length < W.party.length && !BB.inc.rise) sc = max(sc, 140); break;
          case 'cure': if (BB.ill && !BB.inc.cure && (BB.critIll > 0 || BB.ill >= 2 || boss)) sc = max(sc, BB.critIll ? 116 : 104); break;
          case 'heal': {
            const selfR = (u.hp + u.bar * 0.35 + u._ih * 0.85) / u.mhp;
            if (e.to === 'low') { const line = left < 2.2 && !boss ? 0.42 : 0.78; if (BB.lowR < line) sc = max(sc, BB.lowR < 0.45 ? 130 : 96); }
            else if (e.to === 'team') { if (BB.miss > (left < 2.5 && !boss ? 0.36 : 0.22) || BB.lowR < 0.45) sc = max(sc, BB.lowR < 0.42 ? 128 : 106); }
            else if (e.to === 'self' && selfR < 0.68) sc = max(sc, selfR < 0.4 ? 108 : 84);
            break;
          }
          case 'regen': if (BB.miss > 0.14 && left > 3.2 && !(BB.low && BB.low.regen.length >= 2)) sc = max(sc, 76); break;
          case 'bar': {
            if (e.to === 'team') {
              if (urgentWarn && !BB.inc.bar) sc = max(sc, urgentWarn > 1 ? 110 : 100);
              else if (!BB.inc.bar && left > 3.5 && P.some(p => p.bar < p.mhp * 0.05 && (p.hp < p.mhp * 0.88 || boss))) sc = max(sc, 68);
            } else if (left > 3 && (u.hp < u.mhp * 0.84 || boss || u._att > 0) && u.bar < u.mhp * 0.1) sc = max(sc, 72);
            break;
          }
          case 'taunt': {
            if (u.taunt > 1.2 || BB.inc.taunt) break;
            const leak = F.some(f => f.tgt && f.tgt !== u && f.tgt.H && f.tgt.H.role !== 'def' && !(f.tgt.kit && f.tgt.kit.taunt));
            const opener = (W.ft < 2.4 || u.taunt <= 0.6 && left > 2.5) && F.some(f => hyp(f.x - u.x, f.y - u.y) < 195);
            if (leak) sc = max(sc, 98); else if (opener && (boss || F.length >= 2)) sc = max(sc, 88);
            break;
          }
          case 'stay': if (u.stay <= 0.5 && (u.hp < u.mhp * 0.52 || (boss && u.hp < u.mhp * 0.72))) sc = max(sc, 92); break;
          case 'strip': if (tgt && (tgt.bar > 0 || tgt.buf.some(b => !b.neg))) sc = max(sc, 86); break;
          case 'up': {
            if (left <= 4.5) break;
            const k = 's' + q.i + u.id + e.s + '+';
            const covered = e.to === 'team' ? P.filter(p => p.buf.some(b => b.k === k && b.t > 2)).length >= P.length * 0.6 : u.buf.some(b => b.k === k && b.t > 2);
            if (!covered) {
              let burst = 0; for (let i = 0; i < P.length; i++) if (P[i].sk[2] && P[i].sk[2].cd < 3.5) burst++;
              sc = max(sc, q.sup ? 58 + (boss ? 8 : 0) + min(18, burst * 4) : 0);
            }
            break;
          }
          case 'cool': if (q.sup && left > 4) { let w = 0; for (let i = 0; i < P.length; i++) for (let j = 0; j < P[i].sk.length; j++) w += min(e.v, max(0, P[i].sk[j].cd)); if (w > e.v * P.length * 1.35) sc = max(sc, 62); } break;
          case 'down': if (q.sup && tgt && left > 3.2 && !tgt.buf.some(b => b.k === 's' + q.i + u.id + e.s + '-' && b.t > 2)) sc = max(sc, 58 + (boss ? 12 : 0)); break;
          case 'ail': if (q.sup && tgt && left > 2.5 && !tgt.ail[e.a]) sc = max(sc, 58 + (STOP[e.a] && tgt.act && tgt.act.zone ? 28 : 0)); break;
          case 'gauge': if (q.sup && tgt && tgt.gm && tgt.brk <= 0) sc = max(sc, 70 + (tgt.kind ? 10 : 0)); break;
          case 'hit': {
            if (!tgt) break;
            const [bt, n] = bestHitTarget(u, e, F); if (!n || !bt) break;
            const big = e.p * (e.n || 1), need = bt.hp - bt._inc * 0.75;
            /* オーバーキル温存: 既に仲間の攻撃で落ちる雑魚にはスキルを使わない */
            if (q.i > 0 && !bt.kind && n < 2 && need <= guess(u, 1.15)) break;
            if (n < 2 && e.a && !bt.kind && q.i > 0 && F.length > 2 && q.ready < 2.8) break;
            /* 大技の賢い温存: BREAK寸前なら盾削り体制がある時だけ最大4秒待つ */
            if (q.i === 2) {
              if (bt.kind && bt.gm && bt.brk <= 0 && bt.g < bt.gm * 0.32 && BB.hasBrk && !(e.b > 1.5) && q.ready < 4.2) break;
              if (!bt.kind && left < 2.0) break;
              if (!bt.kind && F.length < 2 && need < guess(u, big) * 0.45) break;
              if (e.a && !boss && n < min(3, F.length) && q.ready < 3.5) break;
              if (bt.ail.sleep && F.length > 1) break;
            }
            if (q.i === 1 && bt.kind && bt.brk <= 0 && bt.g < bt.gm * 0.14 && BB.hasBrk && !(e.b > 1) && q.ready < 2.5) break;
            const na = ailCount(bt), bon = (e.xa && na ? 10 : 0) + (e.xk ? min(16, na * 5) : 0) + (e.xh && bt.hp < bt.mhp * 0.4 ? 14 : 0) + (e.xb && bt.brk > 0 ? 12 : 0);
            const brkBon = (bt.brk > 0 ? 18 : 0) + (bt.brk <= 0 && bt.gm && (e.b > 1 || (u.cls && bt.F.weak.includes(u.cls))) ? 11 : 0);
            const s = 32 + q.i * 8 + min(10, big) + n * 3 + bon + brkBon;
            if (s > sc) { sc = s; pickT = bt; }
            break;
          }
        }
      }
      return [sc, pickT];
    }

    function pickFoe(u, F) {
      let b = null, bs = -1e9; const cls = u.cls, kit = u.kit || {}, guard = u.H.role === 'def' || kit.taunt;
      for (let i = 0; i < F.length; i++) {
        const f = F[i];
        let s = -hyp(f.x - u.x, (f.y - u.y) * 1.3) / 72;
        if (cls && f.F.weak.includes(cls)) s += 1.0;
        if (cls && f.F.hard.includes(cls)) s -= 0.65;
        s += (1 - f.hp / f.mhp) * (kit.xh && f.hp < f.mhp * 0.4 ? 2.6 : 1.5);
        if (f.brk > 0) s += 1.6;
        /* ターゲット粘着性（振動防止） */
        if (f === u.tgt) s += u.far ? 1.1 : 1.35;
        if (W.focus === f) s += 1.1;
        if (guard && f.tgt && f.tgt !== u && f.tgt.H && f.tgt.H.role !== 'def' && !(f.tgt.kit && f.tgt.kit.taunt)) s += 1.35;
        if (kit.xa && ailCount(f)) s += 0.9;
        if (kit.brk && f.gm && f.brk <= 0) s += 0.75;
        if (kit.strip && (f.bar > 0 || f.buf.some(q => !q.neg))) s += 1.05;
        if (f.kind) s += 0.4;
        /* オーバーキル回避（既に仲間の攻撃で死ぬ確定の雑魚は別敵へ） */
        if (F.length > 1 && !f.kind && f.hp <= f._inc * 0.75) s -= (f === u.tgt ? 2.5 : 4.5);
        if (f.F.a.some(a => a[2].some(e => e.k === 'heal' && e.to === 'low'))) s += 1.0;
        if (f.act && f.act.zone && f.gm && f.g < f.gm * 0.4) s += 0.85;
        if (!u.far && !los(u.x, u.y, f.x, f.y)) s -= 1.2;
        if (s > bs) { bs = s; b = f; }
      }
      return b;
    }

    /* 敵の狙い（基本脳筋・変なタゲ揺れだけ抑える） */
    function pickHero(u) {
      const L = BB.P; if (!L.length) return null;
      const sly = u.F.spd > 105 || u.kind; let b = null, bs = -1e9;
      for (let i = 0; i < L.length; i++) {
        const p = L[i]; let on_ = 0; for (let j = 0; j < W.foes.length; j++) { const f = W.foes[j]; if (f !== u && f.tgt === p && !f.dead) on_++; }
        const isDef = p.H.role === 'def' || (p.kit && p.kit.taunt), isHeal = p.H.role === 'heal' || (p.kit && p.kit.heal);
        const s = -hyp(p.x - u.x, p.y - u.y) / (sly ? 96 : 62) + (p.taunt > 0 ? 2.2 : 0) + (isDef ? (sly ? 0.4 : 1.15) : 0) + (sly && isHeal ? 0.7 : 0) + (1 - p.hp / p.mhp) * (sly ? 1.2 : 0.5) + rnd() * 0.35 + (p === u.tgt ? 1.15 : 0) + (p.far && !sly ? -0.5 : 0) - max(0, on_ - 2) * 0.45;
        if (s > bs) { bs = s; b = p; }
      }
      return b;
    }

    /* 敵が技を使う値打ち（素直に撃つが、空撃ちと無意味な回復だけは防ぐ） */
    function worth(u, q) {
      const F = BB.F, P = BB.P; let s = 0;
      for (let i = 0; i < q.fx.length; i++) {
        const e = q.fx[i];
        if (e.k === 'hit') { if (!u.tgt) return 0; const n = inArea(u, e, u.tgt, null, tmpArea).length; if (!n) return 0; if (e.a && !u.kind && n < 2 && P.length > 3 && q.ready < 3) continue; s = max(s, 2 + n); }
        else if (e.k === 'heal') { let l = 1; if (e.to === 'low') { for (let j = 0; j < F.length; j++) l = min(l, F[j].hp / F[j].mhp); } else l = u.hp / u.mhp; if (l < 0.75) s = max(s, 6); }
        else if (e.k === 'up' || e.k === 'bar') { if (u.hp > u.mhp * 0.15) s = max(s, 3); }
        else s = max(s, 3);
      }
      if (u.kind && q.i === 2 && u.hp > u.mhp * 0.85) s = 0;
      return s;
    }

    function begin(u, q, F) {
      const sup = q && q.sup, a = u.foe ? 'attack' : sup ? 'attack_magic' : swingOf(u), sp = min(2.4, max(0.7, eff(u).spd / 100)) * (q ? 1.1 : 1), b = blowOf(u, a) || [500, 24], hitAt = (sup ? 620 : b[0]) / sp, zone = u.foe ? zoneOf(u, q) : null, pre = zone ? (u.kind ? 0.95 : 0.7) : 0;
      if (u.tgt) u.f = u.tgt.x >= u.x ? 1 : -1; u.an = pre ? 'idle' : a; u.at = 0; u.sp = pre ? 1 : sp; u.act = { q, t: 0, hit: hitAt / 1000 + pre, end: alen(u.id, a) / sp / 1000 + pre, done: 0, pre, a, sp, zone, pow: u.foe ? 0 : q ? (q.fx.reduce((t, e) => t + (e.k === 'hit' ? guess(u, e.p * (e.n || 1)) : 0), 0)) : guess(u, 1) };
      if (q) { if (!u.foe) { const h = S.heroes[u.hero]; h.s[q.i]++; const nlv = R.skillLv(h.s[q.i]); if (nlv !== q.lv) { const nq = R.skill(u.hero, q.i, h); q.lv = nq.lv; q.ct = nq.ct; q.fx = nq.fx; q.sup = !nq.fx.some(e => e.k === 'hit'); } } q.cd = q.ct * (1 - (eff(u).cdr || 0)); q.ready = 0; on('cast', { u, q }); if (q.i === 2 && !u.foe) on('grand', { u, q }); } else on('swing', { u });
    }
    function land(u) {
      const a = u.act, q = a.q; if (q) { run(u, q.fx, { tgt: u.tgt, key: 's' + q.i + u.id, sk: q, zone: a.zone }); return; }
      const t = u.tgt; if (!t || t.hp <= 0) return; const e = { k: 'hit', p: u.foe ? 1 : 1.05 * (alen(u.id, u.an) / 1200) };
      if (u.far) { const d = hyp(t.x - u.x, t.y - u.y), dur = d / 430; on('shot', { u, t, d: dur, cls: u.cls || 'art', arm: u.arm || 'gun' }); W.fx.push({ t: W.t + dur, f: () => { if (t.hp > 0) { on('fx', { u, t, e, cls: u.cls, nrm: 1 }); damage(u, t, e, { nrm: 1 }); if (!u.foe) fire(u, 'hit', t); } } }); }
      else { on('fx', { u, t, e, cls: u.cls, nrm: 1 }); damage(u, t, e, { nrm: 1 }); if (!u.foe) fire(u, 'hit', t); }
    }

    /* ---- 動く ---- */
    const face = (u, f) => { if (f !== u.f && W.t - (u.fT || -9) > 0.22) { u.f = f; u.fT = W.t; } };
    function step(u, tx, ty, v, stop) { const dx = tx - u.x, dy = ty - u.y, d = hyp(dx, dy); if (d <= (stop || 1.5)) return true; const s = min(v, 26 + d * 7), k = min(1, DT * 11); u.vx += (dx / d * s - u.vx) * k; u.vy += (dy / d * s - u.vy) * k; let mx = u.vx * DT, my = u.vy * DT; const m = hyp(mx, my); if (m > d) { mx = dx; my = dy; } u.x += mx; u.y += my; if (abs(u.vx) > 9) face(u, u.vx > 0 ? 1 : -1); u.mv = v; u.go = 1; return false; }
    const rest = u => { if (u.go) { u.go = 0; return; } u.vx *= 0.6; u.vy *= 0.6; if (u.act || u.hp <= 0 || stopped(u) || hyp(u.vx, u.vy) < 5) { u.vx = u.vy = 0; return; } u.x += u.vx * DT; u.y += u.vy * DT; };
    function go(u, tx, ty, v, stop) {
      if (!W.map || hyp(tx - u.x, ty - u.y) < 12) return step(u, tx, ty, v, stop);
      if (!u.rt || u.rt.t < W.t || u.stall > 0.35 && u.rt.t > W.t + 0.08) {
        const r = u.rt = { t: W.t + 0.38 + rnd() * 0.14, f: null };
        if (!los(u.x, u.y, tx, ty)) {
          const [gx, gy] = snapTo(tx, ty), cx = floor((u.x + gx) / 2 / TW), cy = floor((u.y + gy) / 2 / TH), hw = min(34, floor(abs(u.x - gx) / TW / 2) + 16), hh = min(56, floor(abs(u.y - gy) / TH / 2) + 24);
          r.f = flow(gx, gy, cx - hw, cy - hh, hw * 2, hh * 2, u.x, u.y); r.t += 0.32;
        }
      }
      const f = u.rt.f; if (f) { const p = ahead(f, u.x, u.y, 6); if (p) { step(u, p[0], p[1], v, 1); return false; } }
      /* 壁角の引っ掛かりを接線スライドで即抜ける */
      if (u.stall > 0.25 && !los(u.x, u.y, tx, ty)) {
        const dx = tx - u.x, dy = ty - u.y, l = hyp(dx, dy) || 1, sg = (u.u & 1) ? 1 : -1;
        for (const k of [sg, -sg]) { const sx = u.x - dy / l * 26 * k, sy = u.y + dx / l * 20 * k; if (okB(sx, sy)) return step(u, sx, sy, v, 1); }
      }
      return step(u, tx, ty, v, stop);
    }
    function apart(L, r) { for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (a.hp <= 0 || b.hp <= 0) continue; const dx = b.x - a.x, dy = (b.y - a.y) * 1.6, d = hyp(dx, dy); if (d < r && d > 0.01) { const k = (r - d) / d * 0.16; if (!a.act) { a.x -= dx * k; a.y -= dy * k / 1.6; } if (!b.act) { b.x += dx * k; b.y += dy * k / 1.6; } } else if (d <= 0.01) b.x += 1; } }
    const near = (u, t) => { const b = blowOf(u, u.foe ? 'attack' : reachOf(u)) || [500, 24]; return (u.foe ? abs(b[1]) * 0.86 + 4 : fist(u) ? abs(b[1]) + BODY[t.id][0] - 2 : abs(b[1]) + BODY[t.id][0] * 0.72); };

    /* 複数予兆の同時回避: 全活性予兆を避け、近接は殴れる横位置・遠距離は後方を優先 */
    function dodge(u) {
      if (!BB.zones.length || allSafe(u.x, u.y, 6)) { u.esc = null; return false; }
      const isTank = u.H.role === 'def' || (u.kit && u.kit.taunt);
      const bossHit = BB.zones.some(q => q.boss && inZone(q.z, u.x, u.y, 6));
      if (isTank && u.hp > u.mhp * (bossHit ? 0.68 : 0.72) && (u.taunt > 0 && u.bar > u.mhp * 0.12)) return false;
      if (!u.esc || !allSafe(u.esc.x, u.esc.y, 5) || u.esc.t < W.t) {
        let bx = 0, by = 0, bs = 1e9, ok = 0; const t = u.tgt;
        for (let i = 0; i < 16; i++) {
          const a = i / 16 * 6.283, ca = Math.cos(a), sa = Math.sin(a);
          for (const r of [24, 42, 66, 94]) {
            const x = u.x + ca * r, y = u.y + sa * r * 0.75;
            if (!allSafe(x, y, 8) || !los(u.x, u.y, x, y)) continue;
            let sc = r;
            if (t) {
              const td = hyp(x - t.x, y - t.y);
              if (u.far) sc += td < 54 ? 30 : td > u.far ? (td - u.far) * 0.6 : -10;
              else sc += td * 0.45;
            }
            if (sc < bs) { bs = sc; bx = x; by = y; ok = 1; }
          }
        }
        u.esc = ok ? { x: bx, y: by, t: W.t + 0.55 } : { no: 1, t: W.t + 0.25 };
      }
      if (u.esc.no || u.stall > 0.4) return false;
      return !step(u, u.esc.x, u.esc.y, 132, 2);
    }

    function acting(u, foe_) { const a = u.act; a.t += DT; if (a.pre && a.t >= a.pre) { a.pre = 0; u.an = a.a; u.at = 0; u.sp = a.sp; } if (!a.done && a.t >= a.hit) { a.done = 1; land(u); } if (u.act && a.t >= a.end) { u.act = null; u.an = 'idle'; u.at = 0; u.cdN = foe_ ? (u.kind ? 0.7 : 1.15) * 100 / eff(u).spd + rnd() * 0.3 : 0.05; } }
    function hero(u, F) {
      if (u.act) return acting(u); eff(u);
      if (u.kiteCd > 0) u.kiteCd -= DT;
      u.think -= DT; if (u.think <= 0 || !u.tgt || u.tgt.hp <= 0) { u.think = 0.42 + rnd() * 0.22; u.tgt = pickFoe(u, F); }
      const t = u.tgt; if (!t) return;
      const rng = u.far || near(u, t), dx = u.x - t.x, dy = u.y - t.y, d = hyp(dx, dy), see = !u.far || sight(u.x, u.y, t.x, t.y);
      /* Utility AI スキル選定（緊急蘇生・緊急回復は回避より優先） */
      let b = null, bs = 0, bt = t;
      if (!u.ail.seal && u.cdN <= 0.1) for (let i = 0; i < u.sk.length; i++) {
        const q = u.sk[i]; if (q.cd > 0) continue;
        const inr = q.sup || (u.far ? d < u.far + 26 && see : d < rng + 20) || q.fx.some(e => e.a === 'all' && d < e.r);
        if (!inr) continue;
        const [s, pt] = useful(u, q); if (s > bs) { bs = s; b = q; bt = pt || t; }
      }
      if (bs < 106 && dodge(u)) return;
      if (b) { if (bt && bt !== u.tgt) u.tgt = bt; return begin(u, b, F); }
      const sp = 108 * min(1.35, max(0.8, eff(u).spd / 100));
      if (u.far) {
        /* 遠距離AI: 射線確保の最小移動 ＋ 攻撃と両立するヒステリシス付き安全引き撃ち（カイト） */
        let th = null, td = 1e9;
        for (let i = 0; i < F.length; i++) { const f = F[i]; if (f.tgt !== u && f !== t) continue; const q = hyp(f.x - u.x, f.y - u.y); if (q < td) { td = q; th = f; } }
        if (d > u.far) u.adv = 1; else if (d < u.far * 0.86) u.adv = 0;
        if (!see && d > 18) {
          /* 建物裏で射線が通らないときは、左右にずれて射線が通る最短点を優先 */
          let gx = t.x, gy = t.y;
          const ax = -dy / (d || 1), ay = dx / (d || 1);
          for (const side of [1, -1]) for (const off of [28, 52]) {
            const cx = u.x + ax * off * side, cy = u.y + ay * off * side;
            if (okB(cx, cy) && los(u.x, u.y, cx, cy) && sight(cx, cy, t.x, t.y) && hyp(cx - t.x, cy - t.y) <= u.far) { gx = cx; gy = cy; break; }
          }
          go(u, gx, gy, sp, 8);
        } else if (u.adv) {
          go(u, t.x + dx / (d || 1) * u.far * 0.82, t.y + dy / (d || 1) * u.far * 0.5, sp, 4);
        } else if (th && td < 46 && (u.kite > 0 || u.kiteCd <= 0) && u.stall < 0.25) {
          if (u.kite <= 0) {
            /* 安全に距離を取れる最良ステップ先を8方向探索 */
            const ax = u.x - th.x, ay = u.y - th.y, l = hyp(ax, ay) || 1, baseA = Math.atan2(ay / l, ax / l);
            let kx = 0, ky = 0, ks = -1e9, ok = 0;
            for (const da of [0, 0.55, -0.55, 1.1, -1.1, 1.65, -1.65]) {
              const x = u.x + Math.cos(baseA + da) * 34, y = u.y + Math.sin(baseA + da) * 24;
              if (!los(u.x, u.y, x, y) || !allSafe(x, y, 4)) continue;
              const nt = hyp(x - t.x, y - t.y);
              if (nt > u.far + 8 || !sight(x, y, t.x, t.y)) continue;
              const sc = hyp(x - th.x, y - th.y) - abs(da) * 10;
              if (sc > ks) { ks = sc; kx = x; ky = y; ok = 1; }
            }
            if (ok) { u.kite = 0.36; u.kx2 = kx; u.ky2 = ky; } else { u.kiteCd = 0.8; }
          }
          if (u.kite > 0) {
            u.kite -= DT;
            if (step(u, u.kx2, u.ky2, sp * 0.92, 3) || u.kite <= 0) { u.kite = 0; u.kiteCd = 1.05; }
          } else { u.mv = 0; face(u, dx > 0 ? -1 : 1); if (u.cdN <= 0) begin(u, null, F); }
        } else {
          u.kite = 0; u.mv = 0; face(u, dx > 0 ? -1 : 1); if (u.cdN <= 0) begin(u, null, F);
        }
      } else {
        /* 近接AI: 動的予約スロットへ素直に入り、攻撃圏内では無駄な微調整移動をしない */
        const [tx, ty] = claimSlot(u, t, rng);
        const slack = u.eng ? 16 : 6;
        const closeOk = d <= rng + 16 && abs(dy) < 24 && (u.eng || u.stall > 0.28 || (abs(u.x - tx) <= slack && abs(u.y - ty) <= slack));
        if (!closeOk && (abs(u.x - tx) > slack || abs(u.y - ty) > slack)) { u.eng = 0; go(u, tx, ty, sp, 2); }
        else { u.eng = 1; u.mv = 0; face(u, dx > 0 ? -1 : 1); if (u.cdN <= 0) begin(u, null, F); }
      }
    }

    /* 敵AI: 基本脳筋設計を維持し、左右すれ違い・空撃ち・壁スタックだけ排除 */
    function foe(u, P) {
      if (u.act) return acting(u, 1); eff(u);
      u.tauntT = (u.tauntT || 0) - DT;
      if (!u.tgt || u.tgt.hp <= 0 || (u.tauntT <= 0 && (u.think -= DT) <= 0)) { u.think = 1.8 + rnd() * 1.4; const nt = pickHero(u); if (nt !== u.tgt) { u.tgt = nt; u.fSide = 0; } }
      const t = u.tgt; if (!t) return;
      const dx = u.x - t.x, dy = u.y - t.y, d = hyp(dx, dy), rng = u.far || near(u, t);
      if (u.cdN <= 0 && !u.ail.seal) for (let i = u.sk.length - 1; i >= 0; i--) {
        const q = u.sk[i];
        if (q.cd <= 0 && (q.sup || d < rng + 34 || q.fx.some(e => e.a === 'all' || (e.a === 'line' && d < e.r))) && worth(u, q)) return begin(u, q);
      }
      const sp = 68 * eff(u).spd / 100;
      if (u.far) {
        if (d > u.far || (!sight(u.x, u.y, t.x, t.y) && d > 16)) go(u, t.x, t.y, sp, 10);
        else { u.mv = 0; face(u, dx > 0 ? -1 : 1); if (u.cdN <= 0) begin(u, null); }
        return;
      }
      /* 同じ味方への接近側をタゲ変更まで固定し、左右のすれ違いウロウロを根絶 */
      let n = 0; for (let i = 0; i < W.foes.length; i++) { const f = W.foes[i]; if (f === u) break; if (f.tgt === t && !f.dead) n++; }
      if (!u.fSide) u.fSide = dx >= 0 ? (n % 2 ? -1 : 1) : (n % 2 ? 1 : -1);
      let side = u.fSide, tx = t.x + side * rng, ty = t.y + [0, 0, 12, -12, 20][n % 5];
      if (!okB(tx, ty)) { if (okB(t.x - side * rng, ty)) { side = u.fSide = -side; tx = t.x + side * rng; } else [tx, ty] = snapTo(tx, ty); }
      const closeOk = d <= rng + 18 && abs(dy) < 24 && (u.eng || u.stall > 0.3);
      const slack = u.eng ? 18 : 8;
      if (!closeOk && (abs(u.x - tx) > slack || abs(u.y - ty) > slack)) { u.eng = 0; go(u, tx, ty, sp, 3); }
      else { u.eng = 1; u.mv = 0; face(u, u.x > t.x ? -1 : 1); if (u.cdN <= 0) begin(u, null); }
    }

    function tick(u) {
      if (u.hp <= 0) return; let ch = 0; for (let i = 0; i < u.buf.length; i++) { u.buf[i].t -= DT; if (u.buf[i].t <= 0) ch = 1; } if (ch) { u.buf = u.buf.filter(b => b.t > 0); u.dirty = true; }
      for (const k in u.ail) { const a = u.ail[k]; a.t -= DT; a.k += DT; if ((k === 'burn' || k === 'poison' || k === 'bleed') && a.k >= 1) { a.k -= 1; const v = a.v * (k === 'poison' ? 0.34 : 0.26) * (k === 'bleed' && u.act ? 1.8 : 1) * (1 - (eff(u).cut || 0) * 0.5); hurt(u, v, { by: a.by, dot: k }); if (u.hp <= 0) return; } if (a.t <= 0) { delete u.ail[k]; u.dirty = true; } }
      if (u.barT > 0) { u.barT -= DT; if (u.barT <= 0) u.bar = 0; } if (u.stay > 0) u.stay -= DT; if (u.taunt > 0) u.taunt -= DT; if (u.regen.length) { u.rgT = (u.rgT || 0) + DT; if (u.rgT >= 1) { u.rgT = 0; for (const r of u.regen) { heal(r.by || u, u, r.v); r.t -= 1; } u.regen = u.regen.filter(r => r.t > 0); } }
      const stop = stopped(u); if (u.brk > 0) { u.brk -= DT; if (u.brk <= 0) { u.gm *= u.kind ? 1.12 : 1; u.g = u.gm; u.an = 'idle'; u.at = 0; on('back', { u }); } return; }
      if (!stop) { const r = DT * (1 + (eff(u).spd / 100 - 1) * 0.5); for (let i = 0; i < u.sk.length; i++) { const q = u.sk[i]; if (q.cd > 0) q.cd -= r; else q.ready += DT; } u.cdN -= DT; if (W.fight) for (let i = 0; i < u.evT.length; i++) { const e = u.evT[i]; e.t -= DT; if (e.t <= 0) { e.t = e.p.o.v; run(u, e.p.fx, { tgt: u.tgt && u.tgt.hp > 0 ? u.tgt : foesUp()[0], key: e.p.key + u.id, pas: 1 }); } } }
    }

    /* ---- 稼ぎ ---- */
    function reward(b) {
      const lv = b.lv, ld = D.land[W.land], seat0 = R.seats(S), big = b.kind, octo = b.id === 'octo', m = big === 'boss' ? 25 : 1, rm = octo ? 2 : 1;
      R.kill(S, b.id); W.kpm.push(W.t); const k = S.foes[b.id]; if (!(k.lv > lv)) k.lv = Math.floor(lv); if (big) S.stat.boss++;
      const ups = R.gainXp(S, R.xpOf(lv) * m); if (ups.length) { on('level', { ids: ups }); if (R.seats(S) > seat0) on('seat', { n: R.seats(S) }); for (const id of ups) { const u = W.party.find(p => p.id === id); if (u) { const r = u.hp / u.mhp; u.s = R.stat(S, id, null, W.aura); u.mhp = u.s.hp; u.hp = min(u.mhp, u.mhp * r + (u.hp > 0 ? u.mhp * 0.12 : 0)); u.dirty = true; } } }
      const got = { u: b, money: 0, stone: 0, scrap: 0, pearl: 0, kake: null, items: [], ex: null }; let luck = 0; for (const p of W.party) luck += p.s.luck || 0; luck = 1 + luck;
      got.money = R.many(R.moneyOf(lv) * (0.8 + rnd() * 0.4) * m * rm); S.money += got.money;
      if (rnd() < R.dropRate.stone * m) { got.stone = (big === 'boss' ? 15 : 1 + (rnd() < 0.5 ? 1 : 0)) * rm; S.stone += got.stone; }
      if (rnd() < R.dropRate.scrap * m) { got.scrap = (1 + Math.floor(rnd() * 2 * min(6, m))) * rm; S.scrap += got.scrap; }
      if (rnd() < R.dropRate.kake * m) { const id = R.anyKake(), n = (big === 'boss' ? 6 : 1) * rm; got.kake = [id, n]; R.giveKake(S, id, n); }
      if (octo) { got.pearl = 1 + (rnd() < 0.35 ? 1 : 0); S.pearl = (S.pearl || 0) + got.pearl; }
      const n = R.many(R.dropRate.item * luck * (big === 'boss' ? 42 * rm : 1)); for (let i = 0; i < n; i++) { const it = R.makeItem(S, ld.id, Math.floor(lv), R.rollRar(big ? 2 : 1, big ? 1 : 0)), keep = R.take(S, it); got.items.push([it, keep]); }
      if (!W.drop && rnd() < R.dropRate.ex * m * rm) { W.wantDrop = R.pick(Object.keys(S.heroes)); }
      on('loot', got);
      const a = S.area[W.land] || (S.area[W.land] = { k: 0, n: 0, b: 0 }); a.n++;
      if (big === 'boss') a.b = (a.b || 0) + 1;
    }

    /* ---- 行き先 ---- */
    function centre() { let x = 0, y = 0, n = 0; for (let i = 0; i < W.party.length; i++) { const p = W.party[i]; if (p.hp > 0) { x += p.x; y += p.y; n++; } } if (n) { W.cx = x / n; W.cy = y / n; } }
    const recNow = () => W.map ? W.map.r : null;
    const fade = f => { if (W.fade) return; W.fade = { t: 0, a: 0, f, done: 0 }; };
    function put(x, y) { const [a, b] = snapTo(x, y); let i = 0; for (const u of W.party) { const q = SPOT[i % 10], [p, r] = snapTo(a + q[0], b + q[1]); u.x = u.px = p; u.y = u.py = r; u.rt = null; u.act = null; u.tgt = null; u.an = 'idle'; u.slot = -1; u.slTgt = 0; u.kite = 0; i++; } W.gd = { x: a, y: b }; W.trail = [{ x: a, y: b }]; W.camp = W.goal = W.flow = W.boss = null; W.foes = []; W.fx = []; W.fight = false; W.hot = 0; centre(); }
    function enter(id, x, y) { W.map = { id, r: WD.region(id) }; put(x, y); on('map', { id }); }
    function aim(x, y, kind) { [x, y] = snapTo(x, y); W.goal = { x, y, kind }; const r = recNow(), gx = floor(x / TW), gy = floor(y / TH), px = floor(W.gd.x / TW), py = floor(W.gd.y / TH); W.flow = null; for (const m of [26, 90]) { const x0 = max(r.x0, min(gx, px) - m), y0 = max(r.y0, min(gy, py) - m * 2), x1 = min(r.x0 + r.cw, max(gx, px) + m), y1 = min(r.y0 + r.ch, max(gy, py) + m * 2), f = flow(x, y, x0, y0, x1 - x0, y1 - y0, W.gd.x, W.gd.y); if (f && ahead(f, W.gd.x, W.gd.y, 1)) { W.flow = f; break; } } if (!W.flow) { if (W.lastSpot) W.lastSpot.no = W.t + 60; W.goal = null; } }
    function plan() {
      const r = recNow(); if (!r) return;
      if (W.wantDrop && !W.drop) { for (let k = 0; k < 14; k++) { const a = rnd() * 6.28, x = W.cx + Math.cos(a) * 110, y = W.cy + Math.sin(a) * 80; if (okB(x, y) && los(W.cx, W.cy, x, y)) { W.drop = { x, y, id: W.wantDrop, t: W.t }; W.wantDrop = null; on('glint', W.drop); break; } } }
      if (!W.goal || !W.camp && hyp(W.goal.x - W.gd.x, W.goal.y - W.gd.y) < 96) {
        let b = null, bs = -1e9; for (const m of r.spots) { const dx = m.x - W.cx, dy = m.y - W.cy, d = hyp(dx, dy); if (d < 170 || m.no > W.t) continue; const s = rnd() * 0.8 + (W.dir ? (dx * W.dir[0] + dy * W.dir[1]) / d * 0.6 : 0) - d / 520 - (m.seen ? 1.1 * max(0, 1 - (W.t - m.seen) / 900) : 0) - (m === W.lastSpot ? 2 : 0); if (s > bs) { bs = s; b = m; } } if (!b) b = r.spots[0]; if (!b) return; W.lastSpot = b; b.seen = W.t || 0.01; const d = hyp(b.x - W.cx, b.y - W.cy) || 1; W.dir = [(b.x - W.cx) / d, (b.y - W.cy) / d]; aim(b.x, b.y, 'spot'); if (!W.goal) return; }
      if (!W.camp) camp();
    }
    function spawn(ids, lv, x, y, size) { const n = max(1, R.many(size * (S.party.length < 3 ? 0.55 + S.party.length * 0.15 : 1))); W.camp = { x, y }; W.boss = null; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd(), r = n > 1 ? 26 + rnd() * 20 : 0; let q = [x + Math.cos(a) * r * 1.3, y + Math.sin(a) * r * 0.7]; if (!okB(q[0], q[1]) || !los(x, y, q[0], q[1])) q = snapTo(x + (rnd() - 0.5) * 24, y + (rnd() - 0.5) * 16); W.foes.push(mkFoe(R.pick(ids), lv, '', q[0], q[1])); } }
    function spawnBoss(id, lv, kind, x, y) { const [a, b] = snapTo(x, y), u = mkFoe(id, lv, kind, a, b); W.foes.push(u); W.boss = u; W.camp = { x: a, y: b }; on('boss', { u }); return u; }
    /* 道の先、開けていて見通しの良い場所へ敵を置く。ゲリラボス「古楽長オクト」もここで抽選 */
    function camp() {
      const ld = D.land[W.land], lv = W.lv = R.foeLv(S); let x = W.gd.x, y = W.gd.y, run = 0, best = null; const want = 150 + rnd() * 50, F = W.flow; if (!F) return;
      for (let k = 0; k < 40 && run < want + 130; k++) {
        const p = ahead(F, x, y, 2); if (!p) break; const d = hyp(p[0] - x, p[1] - y); if (d < 1) break; run += d; x = p[0]; y = p[1];
        if (run < want || hyp(x - W.cx, y - W.cy) < 128) continue;
        let a = 0; for (let q = -4; q <= 4; q++) for (let o = -3; o <= 3; o++) a += okP(x + o * TW, y + q * TH);
        const vis = los(W.gd.x, W.gd.y, x, y) ? 6 : 0;
        if (!best || a + vis > best[2]) best = [x, y, a + vis, a];
        if (a > 50 && vis) break;
      }
      if (!best || best[3] < 20) { if (hyp(W.goal.x - W.cx, W.goal.y - W.cy) < 170) W.goal = null; return; }
      const wantBoss = rnd() < R.bossRate(lv);
      if (wantBoss) {
        const octoRate = OCTO_WET[ld.id] ? 0.35 : 0.25;
        if (rnd() < octoRate && (!host.seen || host.seen('octo'))) { spawnBoss('octo', lv, 'boss', best[0], best[1]); return; }
        if (!host.seen || host.seen(ld.boss)) { spawnBoss(ld.boss, lv, 'boss', best[0], best[1]); return; }
      }
      spawn(ld.foes, lv, best[0], best[1], R.groupSize(lv));
    }
    /* 隊列。先頭の足跡をたどって、二列でついていく。狭い所では一列になる */
    const SPOT = [[0, 0], [-16, -7], [15, 8], [-20, 9], [22, -6], [-34, 0], [36, 4], [-6, 16], [6, -15], [-28, 17]];
    const back = d => { let p = W.gd; for (let i = 0; i < W.trail.length; i++) { const q = W.trail[i], l = hyp(q.x - p.x, q.y - p.y); if (l >= d) { const k = l ? d / l : 0; return { x: p.x + (q.x - p.x) * k, y: p.y + (q.y - p.y) * k }; } d -= l; p = q; } return p; };
    function line() {
      centre(); const [x, y] = snapTo(W.cx, W.cy), p = W.flow && W.goal ? ahead(W.flow, x, y, 9) : null;
      let hx = p ? p[0] - x : 0, hy = p ? p[1] - y : 0; const l = hyp(hx, hy); if (l > 1) { hx /= l; hy /= l; } else { hx = W.dir ? W.dir[0] : 1; hy = W.dir ? W.dir[1] : 0; }
      let far = 0; for (const u of W.party) if (u.hp > 0) far = max(far, (u.x - x) * hx + (u.y - y) * hy);
      let gx = x, gy = y; for (let k = min(44, max(12, far)); k > 6; k -= 8) if (los(x, y, x + hx * k, y + hy * k)) { gx = x + hx * k; gy = y + hy * k; break; }
      W.gd = { x: gx, y: gy }; W.trail = [{ x: gx, y: gy }]; for (let k = 7; k < 140; k += 7) { const a = gx - hx * k, b = gy - hy * k; if (!okB(a, b)) break; W.trail.push({ x: a, y: b }); }
      W.party.slice().sort((a, b) => (b.x - a.x) * hx + (b.y - a.y) * hy).forEach((u, i) => { u.ord = i; });
    }
    function walk() {
      const L = fillAlive(W.party, tmpP).sort((a, b) => (a.ord === undefined ? a.idx : a.ord) - (b.ord === undefined ? b.idx : b.ord));
      const T = W.drop && !W.fight ? W.drop : null, g = W.gd, lag = hyp(g.x - W.cx, g.y - W.cy), lagLim = 52 + L.length * 3; let nx = 0;
      if (lag >= lagLim) { W.lagT = (W.lagT || 0) + DT; if (W.lagT > 1.3) { const [gx, gy] = snapTo(g.x, g.y); for (const u of L) if (hyp(u.x - gx, u.y - gy) > 64) { u.x = u.px = gx; u.y = u.py = gy; u.rt = null; u.late = 0; } W.lagT = 0; } } else W.lagT = 0;
      { if (T) nx = los(g.x, g.y, T.x, T.y) ? [T.x, T.y] : null; else if (W.flow) nx = ahead(W.flow, g.x, g.y, 9); if (T && !nx) { W.wantDrop = T.id; W.drop = null; } if (!nx && !T && W.goal && !(W.aimT > W.t)) { W.aimT = W.t + 0.35; const [a, b] = snapTo(g.x, g.y); g.x = a; g.y = b; aim(W.goal.x, W.goal.y, W.goal.kind); }
        const wv = nx ? 96 * min(1, max(0.18, (lagLim + 24 - lag) / 34)) : 0; W.gv = (W.gv || 0) + (wv - (W.gv || 0)) * min(1, DT * 6);
        if (nx) { const dx = nx[0] - g.x, dy = nx[1] - g.y, d = hyp(dx, dy); if (d > 0.5) { const k = min(d, W.gv * DT) / d; g.x += dx * k; g.y += dy * k; const l = W.trail[0]; if (hyp(l.x - g.x, l.y - g.y) > 5) { W.trail.unshift({ x: g.x, y: g.y }); if (W.trail.length > 40) W.trail.pop(); } } } }
      for (let i = 0; i < L.length; i++) {
        const u = L[i];
        if (u.act) { u.act.t += DT; if (u.act.t < u.act.end) continue; u.act = null; u.an = 'run'; u.at = 0; u.mvg = true; u.mt = W.t; }
        const row = (i + 1) >> 1, k = row * 17, p = i ? back(k) : g, q = back(k + 14), n = back(max(0, k - 10)); let dx = n.x - q.x, dy = n.y - q.y; const l = hyp(dx, dy) || 1; dx /= l; dy /= l; let tx = p.x, ty = p.y;
        if (i && l > 2) { const s = i % 2 ? 11 : -11, ax = p.x - dy * s, ay = p.y + dx * s * 0.8; if (okB(ax, ay)) { tx = ax; ty = ay; } } else if (i && l <= 2) { const s = SPOT[i % 10], ax = p.x + s[0], ay = p.y + s[1]; if (okB(ax, ay)) { tx = ax; ty = ay; } }
        const ex = hyp(tx - u.x, ty - u.y);
        if (ex > 24 && !los(u.x, u.y, tx, ty)) go(u, tx, ty, min(200, W.gv + ex * 1.6), 3);
        else {
          let a = 0, b = 0; if (u.tt === W.t0) { a = (tx - u.tx) / DT; b = (ty - u.ty) / DT; if (hyp(a, b) > 190) a = b = 0; }
          u.fx = (u.fx || 0) + (a - (u.fx || 0)) * 0.22; u.fy = (u.fy || 0) + (b - (u.fy || 0)) * 0.22;
          let vx = u.fx + (tx - u.x) * 2.6, vy = u.fy + (ty - u.y) * 2.6; const v = hyp(vx, vy), lim = 190, dead = W.gv < 14 && ex < 11;
          if (v > lim) { vx *= lim / v; vy *= lim / v; }
          if (!dead) { u.vx += (vx - u.vx) * 0.26; u.vy += (vy - u.vy) * 0.26; u.x += u.vx * DT; u.y += u.vy * DT; u.go = 1; if (abs(u.vx) > 12) face(u, u.vx > 0 ? 1 : -1); }
          u.mv = dead ? 0 : hyp(u.vx, u.vy);
        }
        u.tx = tx; u.ty = ty; u.tt = W.t; u.late = ex > 110 || (ex > 58 && u.stall > 0.7) ? (u.late || 0) + DT : 0;
        if (u.late > 1.5) { const [sx, sy] = snapTo(p.x, p.y); u.x = u.px = sx; u.y = u.py = sy; u.rt = null; u.late = 0; }
      }
      if (W.drop && hyp(W.drop.x - W.cx, W.drop.y - W.cy) < 34) { const g2 = W.drop; W.drop = null; W.trail = [{ x: g.x, y: g.y }]; const r = R.giveEx(S, g2.id); on('ex', { id: g2.id, r }); rebuild(); }
      if (W.camp && !W.foes.some(f => !f.dead && hyp(f.x - W.cx, f.y - W.cy) < 420)) { W.camp = null; W.foes = []; W.boss = null; }
      W.stuck += DT; if (W.stuck > 2.2) {
        if (hyp(W.cx - W.lastX, W.cy - W.lastY) < 14 && !W.fade) {
          W.jam = (W.jam || 0) + 1; const [sx, sy] = snapTo(W.cx, W.cy); W.gd = { x: sx, y: sy }; W.trail = [{ x: sx, y: sy }];
          for (const u of L) if (hyp(u.x - sx, u.y - sy) > 68) { u.x = u.px = sx; u.y = u.py = sy; u.rt = null; }
          if (W.camp && !W.foes.some(f => !f.dead && hyp(f.x - W.cx, f.y - W.cy) < 260)) { W.camp = null; W.foes = []; W.boss = null; }
          if (!W.camp || W.jam >= 2) W.goal = null; else if (W.goal) aim(W.goal.x, W.goal.y, W.goal.kind);
          on('jam', { n: W.jam });
        } else W.jam = 0;
        W.stuck = 0; W.lastX = W.cx; W.lastY = W.cy;
      }
    }
    function collide(u) {
      if (!W.map) { if (u.y > 15) u.y = 15; if (u.y < -13) u.y = -13; return; } if (okB(u.x, u.y)) return; if (okB(u.x, u.py)) { u.y = u.py; return; } if (okB(u.px, u.y)) { u.x = u.px; return; } if (okB(u.px, u.py)) { u.x = u.px; u.y = u.py; return; } const [x, y] = snapTo(u.x, u.y), d = hyp(x - u.x, y - u.y); if (d < 3) { u.x = x; u.y = y; } else { u.x += (x - u.x) / d * 3; u.y += (y - u.y) / d * 3; }
    }

    /* ---- 一刻み ---- */
    const pace = u => { const v = hyp(u.x - u.px, u.y - u.py) / DT; u.av = (u.av || 0) + ((v > 260 ? 0 : v) - (u.av || 0)) * 0.3; const m = u.mv > 20 && (u.mvg || v > 6) || u.av > (u.mvg ? 12 : 26); if (m !== !!u.mvg && W.t - (u.mt || -9) > 0.13) { u.mvg = m; u.mt = W.t; } return u.mvg; };
    W.tick = () => {
      W.t0 = W.t; W.t += DT; for (let i = 0; i < W.party.length; i++) { const u = W.party[i]; u.px = u.x; u.py = u.y; u.at += DT * 1000 * u.sp; } for (let i = 0; i < W.foes.length; i++) { const u = W.foes[i]; u.px = u.x; u.py = u.y; u.at += DT * 1000 * u.sp; }
      if (W.fade) { const f = W.fade; f.t += DT; if (!f.done) { f.a = min(1, f.t / 0.46); if (f.t >= 0.48 && f.f) { const g = f.f; f.f = null; g(); } if (!f.f && f.t > 0.42 && (!(host.busy && host.busy()) || f.t > 9)) f.done = 1; } else { f.a -= DT / 0.78; if (f.a <= 0) { W.fade = null; on('clear'); } } return; }
      if (W.fx.length) { const L = W.fx; W.fx = []; for (const q of L) if (q.t <= W.t) q.f(); else W.fx.push(q); }
      for (let i = 0; i < W.party.length; i++) { const u = W.party[i]; if (u.an === 'hurt' && u.hp > 0 && u.at > alen(u.id, 'hurt') * 0.8 && !stopped(u)) { u.an = 'idle'; u.at = 0; } }
      let dropDead = 0; for (let i = 0; i < W.foes.length; i++) { const u = W.foes[i]; if (u.an === 'hurt' && u.hp > 0 && u.brk <= 0 && !stopped(u) && u.at > alen(u.id, 'hurt') * 0.8) { u.an = 'idle'; u.at = 0; } if (u.dead) { u.dieT += DT; if (u.dieT >= 0.7) dropDead = 1; } }
      if (dropDead) W.foes = W.foes.filter(f => !f.dead || f.dieT < 0.7);
      if (W.wipe > 0) { W.wipe -= DT; if (W.wipe <= 0) { fade(() => { for (const u of W.party) raise(u, 1); const L = recNow().spots.slice().sort((a, b) => hyp(a.x - W.cx, a.y - W.cy) - hyp(b.x - W.cx, b.y - W.cy)), s = L[min(L.length - 1, 1 + floor(rnd() * 3))]; put(s.x, s.y); on('return'); }); } return; }
      centre(); const P = fillAlive(W.party, tmpP), F = foesUp();
      if (!P.length) { wipe(); return; }
      if (!W.fight) {
        plan(); if (W.fade) return; if (W.form) { W.form = 0; line(); } walk(); let m = 1e9, mf = null;
        for (let i = 0; i < W.foes.length; i++) { const f = W.foes[i]; if (f.dead) continue; const d = hyp(f.x - W.cx, f.y - W.cy); if (d < m) { m = d; mf = f; } idle(f); }
        for (let i = 0; i < P.length; i++) { const u = P[i]; if (u.hp < u.mhp) u.hp = min(u.mhp, u.hp + u.mhp * 0.16 * DT); tick(u); }
        if (m < 124 && (m < 78 || los(W.cx, W.cy, mf.x, mf.y) || (W.hot = (W.hot || 0) + DT) > 1.2)) meet();
      } else {
        W.ft += DT; const lim = W.boss ? 100 : 60; W.rage = W.ft > lim ? (W.ft - lim) * 0.06 : 0;
        if (!F.length) { over(); } else {
          buildBoard(P, F);
          for (let i = 0; i < P.length; i++) { const u = P[i]; u.mv = 0; tick(u); if (u.hp > 0 && !stopped(u)) hero(u, F); }
          for (let i = 0; i < F.length; i++) { const u = F[i]; u.mv = 0; tick(u); if (u.hp > 0 && u.brk <= 0 && !stopped(u)) foe(u, P); }
          W.dps = W.dps * 0.99 + (W.dealt || 0) / DT * 0.01; W.dealt = 0; for (let i = 0; i < W.party.length; i++) { const p = W.party[i]; p.dps = (p.dps || 0) * 0.99 + (p.dd || 0) / DT * 0.01; p.dd = 0; }
        }
      }
      apart(W.party, W.party.length > 6 ? 22 : W.party.length > 4 ? 19 : 17); apart(W.foes, 36);
      for (let i = 0; i < W.party.length; i++) { const u = W.party[i]; rest(u); collide(u); u.stall = u.mv > 3 && hyp(u.x - u.px, u.y - u.py) < 0.35 ? (u.stall || 0) + DT : 0; }
      for (let i = 0; i < W.foes.length; i++) { const u = W.foes[i]; rest(u); collide(u); u.stall = u.mv > 3 && hyp(u.x - u.px, u.y - u.py) < 0.35 ? (u.stall || 0) + DT : 0; }
      for (let i = 0; i < W.party.length; i++) { const u = W.party[i], m = pace(u); if (!u.act && u.hp > 0 && u.an !== 'hurt') { const a = m ? 'run' : 'idle'; if (a !== u.an) { u.an = a; u.at = 0; } u.sp = a === 'run' ? min(1.6, max(0.62, u.av / 84)) : 1; } }
      for (let i = 0; i < W.foes.length; i++) { const u = W.foes[i]; pace(u); if (!u.act && u.hp > 0 && u.an !== 'hurt') { const a = (u.mvg || u.av > 6) && SL.chars && SL.chars[u.id] && SL.chars[u.id].anims.walk ? 'walk' : 'idle'; if (a !== u.an) { u.an = a; u.at = 0; } u.sp = 1; } }
      if (W.kpm.length && W.kpm[0] < W.t - 120) W.kpm.shift();
    };
    function idle(f) { f.wait -= DT; if (f.wait <= 0) { f.wait = 1.6 + rnd() * 2.6; f.wx = f.hx + (rnd() - 0.5) * 40; f.wy = f.hy + (rnd() - 0.5) * 22; if (W.map && !los(f.x, f.y, f.wx, f.wy)) f.wx = undefined; } if (f.wx !== undefined && f.wait > 1 && !step(f, f.wx, f.wy, 16, 3)) return; f.mv = 0; f.f = W.cx > f.x ? 1 : -1; }
    const zero = () => ({ d: 0, t: 0, h: 0 });
    function meet() { W.past = { t: Math.max(1, W.ft) }; W.fight = true; W.ft = 0; W.rage = 0; W.hot = 0; W.taken = W.dealt = 0; for (const p of W.party) { p.mp = p.m; p.m = zero(); } for (const f of W.foes) { f.on = 1; f.fSide = 0; if (f.sl) f.sl.fill(0); } for (const p of W.party) { if (p.hp <= 0) continue; p.pcd = {}; p.think = 0; p.rt = null; p.slot = -1; p.slTgt = 0; p.kite = 0; p.kiteCd = 0; p.sk.forEach(q => { q.ready = 0; }); } const F = foesUp(); for (const p of W.party) if (p.hp > 0) { eff(p); p.tgt = pickFoe(p, F); fire(p, 'meet', p.tgt); } on('meet', { boss: W.boss }); }
    function over() {
      W.fight = false; const wasBoss = W.boss; W.camp = null; W.boss = null; W.focus = null;
      for (const u of W.party) { if (u.hp <= 0) raise(u, 0.35); else u.hp = min(u.mhp, u.hp + u.mhp * 0.18); u.tgt = null; u.rt = null; u.esc = null; u.regen = []; u.slot = -1; u.slTgt = 0; u.kite = 0; if (u.act) { if (u.act.done) u.act.end = min(u.act.end, u.act.t + 0.22); else { u.act = null; u.an = 'idle'; u.at = 0; } } }
      W.form = 1; W.gv = 60; W.stuck = 0; W.lastX = -1e5; on('won', { boss: wasBoss });
    }
    function wipe() { W.fight = false; W.camp = null; W.boss = null; W.focus = null; W.wipe = 2.4; W.fx = []; S.stat.wipe++; for (const f of W.foes) f.gone = 1; W.foes = []; on('wipe'); }

    W.regroup = () => { W.party = []; W.wipe = 0; W.dps = 0; W.kpm = []; W.fight = false; if (W.drop) { W.wantDrop = W.drop.id; W.drop = null; } rebuild(); if (!W.map) return; put(W.cx, W.cy); W.gv = 0; on('return'); };
    function travel(id) {
      if (!D.land[id]) id = 'sougen'; S.land = id; W.land = id; W.drop = W.wantDrop = null; W.wipe = 0; W.dir = null; W.dps = 0; W.kpm = []; if (!W.party.length) rebuild(); for (const u of W.party) { raise(u, 1); u.bar = 0; }
      const r = WD.region(id), mid = WD.mid(id), x = mid[0] * TW, y = mid[1] * TH, L = r.spots.slice().sort((a, b) => hyp(a.x - x, a.y - y) - hyp(b.x - x, b.y - y)), s = L[floor(rnd() * min(8, L.length))]; W.lastSpot = null; for (const q of r.spots) q.no = 0; enter(id, s.x, s.y);
      on('go', id);
    }
    W.go = (id, now) => {
      if (!D.land[id]) id = 'sougen';
      if (now || !W.party.length || !W.map) return travel(id); W.fade = null; W.wipe = 0; W.fight = false; W.foes = []; W.boss = null; W.camp = null; W.fx = []; S.land = id; fade(() => travel(id));
    };
    W.rebuild = rebuild; W.eff = eff; W.DT = DT; W.perMin = () => W.kpm.length < 3 ? 0 : W.kpm.length / max(0.5, (W.t - W.kpm[0]) / 60); W.inZone = inZone; W.okP = okP; W.flowTo = flow;
    W.alen = alen; rebuild(); return W;
  };
})(typeof window !== 'undefined' ? window : self);
