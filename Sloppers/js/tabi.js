/* 旅。隊が大陸を自分で歩き、敵を見つけて戦い、次の行き先を決める。ダメージなどの数字は ikusa.js、もらう物は sodachi.js、絵は stage.js、光は kouka.js。

   くり返し:  walk 次の広場へ → fight 戦う → rest ひと息 → walk …      倒れたら lost → 野営地で起きる
   広場から広場へは Chiri.trip（遠い道順）と Chiri.path（隣までの道）。目印（lead）が道の上を進み、全員が目印の跡を追う。目印は道から外れないので、必ず着く
   行き先: G.goal（地図で押した所）があれば、そこ。無ければ、今の隊に合う強さで、近くて、まだ行っていない所を点数で選ぶ
   遠い所へは、知っている野営地から野営地へ、一気に移る
   mode は field 大陸 / tower 塔 / solo 一人旅。塔と一人旅は、大陸のずっと遠くの広場を借りて戦う

   見やすくする決まり: 近い武器の人は敵の左右に1人ずつ。同時に振るのは TURNS 人まで。敵が同時に打つのは2匹まで。
   詰まりを防ぐ決まり: 戦いが長引くと敵が強くなり、必ずどちらかが終わる。隊から離れすぎた人は、目印の所へ戻す。区画がまだ無い所では、できるまで待つ

   on(する事) で知らせる事: ikusa.js の知らせ（dmg heal miss break ill down raise skill buff shield mend clean）に加えて
     appear vanish charge shoot hit struck（武器の動き） / fight clear lost camp find gain（隊の出来事） / rise 敵が出た / warn 主の大技の前ぶれ / blast 大技 / place 新しい場所 / curtain 幕 */
var Tabi = (function () {
  'use strict';
  var DEEP = 0.82, PACE = 3.75, ROW = 2.5, SIDE = [1.55, 1.75], TURNS = 4, SEE = 7.5, HITS = ['attack', 'crit'], TOWER = 4000, SOLO = 6000;
  var Field = { walkable: Daichi.walkable, height: Daichi.height, straight: Daichi.straight, route: Daichi.route };
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function free(x, z, x0, z0) { return Field.walkable(x, z) && Math.abs(Field.height(x, z) - Field.height(x0, z0)) <= 0.42; }
  function gap(ax, az, bx, bz) { return Math.hypot(ax - bx, (az - bz) / DEEP); }
  var BASE = ['stand', 'walk', 'run', 'stand0>walk0', 'stand0>run0']; for (var i = 0; i < 8; i++) BASE.push('walk' + i + '>stand0', 'run' + i + '>stand0', 'walk' + i + '>run' + i);
  var FIRST = ['stand', 'stand0>run0', 'run'], WHO = {}; CHARAS.forEach(function (c) { WHO[c.name] = c; });
  function charOf(id) { return WHO[Suuchi.BY[id].who]; }
  /* 主は、同じ絵を2倍で見せる。当たりの大きさも2倍 */
  var SLIME = TEKI[0], BOSS = Object.create(SLIME); BOSS.size = { wide: 60, tall: 36, reach: 26 };

  function create(stage) {
    var S = Sodachi, G = S.G, hooks = [], extra = [], team = [], foes = [], state = 'walk', rest = 0, now = 0, mode = 'field', war = null, B = null, lastSwing = 0, lastBite = 0, warn = null, route = [], here = null, next = null, herd = null, cleared = new Map(), swapTo = null, floor = 0, soloId = null, home = null, curtain = 0, jump = null, idle = 0, fightT = 0, hint = null, waitT = 0;
    var lead = { x: 0, z: 0, tx: 1, tz: 0, v: 0, path: [], trail: [] };
    function ready(ch, n) { return stage.make(ch, n, 0.01); }
    function send(e) { for (var k = 0; k < hooks.length; k++) hooks[k](e); }

    /* ===== 隊 ===== 前に近い武器の人、後ろに遠い武器の人 */
    function line(l) { function k(id) { var c = charOf(id); return c.battle.far ? 2 : c.ride ? 1 : 0; } return l.slice().sort(function (a, b) { return k(a) - k(b); }); }
    function member(id, x, z) { var st = S.stat(id); return { id: id, ch: charOf(id), x: x, z: z, y: 0, d: 1, clip: null, frame: 0, name: 'stand', ct: Math.random() * 2.8, back: false, path: null, look: 0, flip: 0, foe: null, side: 1, spot: null, cool: rnd(0.2, 1), safe: 0, fight: null, still: 0, turns: 0, plan: 0, shots: [], dye: [0, 1, 1, 0], far: 0, unit: { id: id, hp: st.hp, max: st.hp, gauge: 30, ill: {}, buffs: [], shield: 0, down: false, idle: true } }; }
    function gather(ids) {
      var old = team; team = line(ids).map(function (id, i) { var u = old.filter(function (o) { return o.id === id; })[0]; if (u) return u; var p = slot(i, 0); return member(id, p[0], p[1]); }); team.forEach(show); plans(); send({ type: 'team' });
    }
    function slot(i, ahead) {
      var far = Math.floor(i / 3) * ROW + [0, 0.7, 1.3][i % 3] - ahead, side = [0, -1, 1][i % 3], x = lead.x, z = lead.z, tx = lead.tx, tz = lead.tz, t = lead.trail, k = t.length - 1;
      if (far < 0) { x -= tx * far; z -= tz * far; }
      while (far > 0 && k >= 0) { var g = Math.hypot(x - t[k][0], z - t[k][1]); if (g > 1e-4) { tx = (x - t[k][0]) / g; tz = (z - t[k][1]) / g; } if (g >= far) { x -= tx * far; z -= tz * far; far = 0; } else { x = t[k][0]; z = t[k][1]; far -= g; k--; } }
      if (far > 0) { x -= tx * far; z -= tz * far; }
      var c = Field.walkable(x, z) ? [x, z] : [lead.x, lead.z], n = [1, 0.6, 0.3]; if (!side) return c;
      for (var j = 0; j < 3; j++) { var q = [c[0] - tz * side * SIDE[0] * n[j], c[1] + tx * side * SIDE[1] * n[j]]; if (Field.walkable(q[0], q[1]) && Field.straight(c, q)) return q; }
      return c;
    }
    function middle(l) { var x = 0, z = 0; l.forEach(function (u) { x += u.x / l.length; z += u.z / l.length; }); return { x: x, z: z }; }
    function alive() { return team.filter(function (u) { return !u.unit.down; }); }

    /* ===== 敵の群れ ===== */
    function spotFor(s, x, z, keep) {
      for (var r = 0; r < 70; r++) { var a = r * 2.4, k = Math.sqrt(r) * 0.42, X = lim(x + Math.cos(a) * k, s.x - s.rx + 1, s.x + s.rx - 1), Z = lim(z + Math.sin(a) * k * 0.8, s.z - s.rz, s.z + s.rz); if (keep(X, Z) && [[0, 0], [-0.6, 0], [0.6, 0], [-1.2, 0], [1.2, 0], [0, -0.5], [0, 0.5]].every(function (o) { return free(X + o[0], Z + o[1], X, Z); })) return [X, Z]; }
      return null;
    }
    function apart(x, z) { return foes.every(function (f) { return !Atari.up(f) || Math.abs(f.x - x) > Atari.half(f) + 1.8 || Math.abs(f.z - z) > 1.5; }) && team.every(function (u) { return Math.abs(u.x - x) > 1.9 || Math.abs(u.z - z) > 0.8; }); }
    function put(s, F, lv, at, name) {
      var q = spotFor(s, at[0], at[1], apart) || spotFor(s, s.x, s.z, function () { return true; }) || [s.x, s.z], big = F.rank === 2, f = Atari.born(big ? BOSS : SLIME, q[0], q[1], lead.x < q[0] ? -1 : 1, name); f.ct = name ? 0 : Math.random() * 3; f.F = F; f.lv = lv; f.big = big ? 2 : 1; f.dye = F.dye.slice(); f.hp = 1; f.big0 = 9; f.cool = big ? 2.4 : rnd(1, 2.6); foes.push(f); return f;
    }
    var SEAT = [[0.6, -0.4], [-3.0, 1.2], [3.2, 1.3], [-3.4, -1.7], [3.5, -1.8]];
    /* 広場 s に群れを置く。始めに3匹まで、残りは戦いの中で出る */
    function settle(s, list, lv, rise) { var g = { site: s, lv: lv, list: list.slice(), all: list, foes: [], next: 0 }, n = Math.min(3, g.list.length); for (var k = 0; k < n; k++) g.foes.push(put(s, g.list.shift(), lv, [s.x + SEAT[k][0], s.z + SEAT[k][1]], rise ? 'rise' : null)); if (rise) g.foes.forEach(function (f) { send({ type: 'rise', foe: f, pos: [f.x, 0, f.z] }); }); return g; }

    /* ===== 出来事を知らせる ===== */
    function tell(u, type, at, o) {
      var s = Pose.sockets(u.ch, u.clip.frames[u.frame]), v = s[at] || s.nose || s.hand, e = { type: type, who: u, kind: u.kind || u.name, weapon: s.nose && !s.tip ? 'bike' : u.ch.battle.type, dir: u.d, pos: [u.x + v[0] / 16, v[1] / 16, u.z], angle: s.angle, foe: u.fight && u.fight.foe }; for (var k in o || {}) e[k] = o[k]; send(e);
    }
    function news(u, was) {
      var m = u.clip.marks; function t(q) { return q !== undefined && was < q && u.ct >= q; } if (t(m.charge)) tell(u, 'charge', u.ch.ride ? 'back' : 'tip'); if (t(m.shoot)) tell(u, 'shoot', 'tip'); if (t(m.hit)) tell(u, 'hit', 'tip');
    }

    /* ===== 1人の動き ===== */
    function dir(u) { return u.d < 0 ? 'left' : 'right'; }
    function set(u, n, back) { u.name = n; u.ct = 0; u.back = !!back; }
    function show(u) {
      u.clip = Motion.get(u.ch, u.name, dir(u)); var t = u.back ? u.clip.dur - u.ct : u.ct; u.frame = Motion.at(u.clip, u.clip.loop ? u.ct : lim(t, 0, u.clip.dur - 1e-4));
    }
    function busy(u) { return u.name === 'hurt' || HITS.indexOf(u.name) >= 0; }
    function speed(u, k) { return Motion.speed(k, u.ch); }
    function phase(u) { return Math.round(u.ct / Motion.info(u.ch, u.name, dir(u)).dur % 1 * 8) % 8; }
    /* 行き先が、敵のちょうど真向こう（奥と手前）にある時の、回り道。まっすぐ向かうと、敵の体に押し返されて、その場で足踏みし続ける。
       近い方の端まで横へ出てから、向こう側へ抜ける。返り値は途中の点。じゃまが無ければ null */
    function detour(u, g) {
      var out = null, near = 99; foes.forEach(function (f) {
        var a = u.z - f.z, b = g.z - f.z, w = Atari.half(f) + (u.ch.ride ? 1.05 : 0.6), r = Math.abs(a); if (!Atari.up(f) || a * b >= 0 || r > near) return;
        var x = u.x + (g.x - u.x) * a / (a - b), here = Math.abs(u.x - f.x); if (Math.abs(x - f.x) >= w || r > 1.6 || here > w + 0.5) return;
        if (here >= w - 0.02) { near = r; out = [u.x, f.z + (b < 0 ? -0.66 : 0.66)]; return; }      // もう端にいる。向こう側へ抜ける
        var best = null; [-1, 1].forEach(function (s) { var X = f.x + s * w, k = Math.abs(X - u.x) + Math.abs(X - g.x); if (free(X, u.z, u.x, u.z) && Field.walkable(X, g.z) && (!best || k < best[0])) best = [k, X]; });
        if (best) { near = r; out = [best[1], u.z]; }
      }); return out;
    }
    /* 道を決める。まっすぐ行ければまっすぐ。だめなら道を探す（1秒に4回まで） */
    function steer(u, g, dt) {
      u.look -= dt; if (u.look < 0 || !u.goal || gap(u.goal[0], u.goal[1], g.x, g.z) > 1.2) { u.look = rnd(0.2, 0.3); u.goal = [g.x, g.z]; u.path = Field.straight([u.x, u.z], [g.x, g.z]) ? null : Field.route(u.x, u.z, g.x, g.z); }
      while (u.path && u.path.length && gap(u.x, u.z, u.path[0][0], u.path[0][1]) < 0.08) u.path.shift(); if (u.path && !u.path.length) u.path = null;
      if (!u.path) { var q = war && detour(u, g); return q ? { x: q[0], z: q[1], left: gap(u.x, u.z, q[0], q[1]) + gap(q[0], q[1], g.x, g.z) } : { x: g.x, z: g.z, left: gap(u.x, u.z, g.x, g.z) }; }
      /* 道の途中の点が敵の体の中にあると、着けずに足踏みする。横へずらして、体の外を通る */
      var p0 = u.path[0], way = null; if (war) { foes.forEach(function (f) { var w = Atari.half(f) + (u.ch.ride ? 1.08 : 0.63), a = p0[0] - f.x; if (!Atari.up(f) || Math.abs(a) >= w || Math.abs(p0[1] - f.z) >= 0.66) return; var X = f.x + (a < 0 ? -w : w); if (Field.walkable(X, p0[1])) u.path[0] = p0 = [X, p0[1]]; }); way = detour(u, { x: p0[0], z: p0[1] }); }
      var s = 0, x = u.x, z = u.z; u.path.forEach(function (p) { s += gap(x, z, p[0], p[1]); x = p[0]; z = p[1]; }); return way ? { x: way[0], z: way[1], left: s } : { x: p0[0], z: p0[1], left: s };
    }
    /* len だけ、w の方へ進む。敵は回り込み、仲間とは少し離れる */
    function tread(u, w, len, dt) {
      var dx = w.x - u.x, dz = w.z - u.z, far = Math.hypot(dx, dz / DEEP); if (far < 1e-4 || len <= 0) return 0; var k = Math.min(1, len / far), x0 = u.x, z0 = u.z, px = 0, pz = 0;
      team.forEach(function (o) { if (o === u) return; var a = u.x - o.x, b = (u.z - o.z) / 0.6, r = Math.hypot(a, b), need = u.ch.ride || o.ch.ride ? 1.3 : 0.95; if (r < need) { var s = (need - r) / need; if (r < 0.05) { a = u === team[0] ? 1 : -1; r = 1; } px += a / r * s; pz += b / r * s; } });
      var room = Math.min(1, far / 0.8), nx = u.x + dx * k + lim(px, -1, 1) * len * 0.45 * room, nz = u.z + dz * k + lim(pz, -1, 1) * len * 0.6 * room;
      if (free(nx, nz, x0, z0)) { u.x = nx; u.z = nz; } else if (free(x0 + dx * k, z0 + dz * k, x0, z0)) { u.x = x0 + dx * k; u.z = z0 + dz * k; } else if (free(x0 + dx * k, z0, x0, z0)) u.x = x0 + dx * k; else if (free(x0, z0 + dz * k, x0, z0)) u.z = z0 + dz * k; else u.look = 0;
      if (!Atari.around(u, foes, dt, free, x0)) { u.x = x0; u.z = z0; }
      var want = dx < 0 ? -1 : 1; if (want !== u.d && Math.abs(dx) > Math.abs(dz) * 0.18) { u.flip += dt; if (u.flip > 0.07) { u.d = want; u.flip = 0; } } else u.flip = 0;
      return gap(x0, z0, u.x, u.z);
    }
    /* g へ向かう { x, z, v 速さ, keep 目印がまだ動いている（着いても止まらない） }。着いて止まっていれば true。
       足が地面をすべって見えないよう、速さを変える時は、動きの進む速さも同じだけ変える */
    function walk(u, g, dt) {
      var w = steer(u, g, dt), stop = w.left < (g.keep ? 0.12 : 0.16), v = g.v, near = !g.keep && w.left < 2; if (near) v = Math.min(v, speed(u, 'walk') * 1.25);
      var kind = v > (u.ch.ride ? 2.6 : 2.1) ? 'run' : 'walk', was = u.ct;
      if (u.name === 'stand') {
        u.ct += dt; if (stop || !g.keep && w.left < 0.3) return true; if (Math.abs(w.x - u.x) > 0.1) u.d = w.x < u.x ? -1 : 1; set(u, 'stand0>' + kind + '0'); return false;
      }
      if (u.name === 'walk' || u.name === 'run') {
        var r = lim(v / speed(u, u.name), u.ch.ride ? 0.45 : 0.7, 1.3); u.ct += dt * r; tread(u, w, Math.min(w.left, speed(u, u.name) * r * dt), dt);
        if (stop || !g.keep && w.left <= speed(u, u.name) * r * (u.name === 'run' ? 0.06 : 0.09)) set(u, u.name + phase(u) + '>stand0');
        else if (u.name !== kind) { var n = phase(u); set(u, 'walk' + n + '>run' + n, kind === 'walk'); }
        return false;
      }
      /* 動き出し・止まり・歩きと走りのつなぎ */
      var q = u.name.split('>'); if (u.back) q.reverse(); var a = /walk|run/.exec(q[0]), b = /walk|run/.exec(q[1]), len = Motion.info(u.ch, u.name, dir(u)).dur; u.ct += dt; var k = Math.min(1, u.ct / len);
      tread(u, w, Math.min(w.left, ((a ? Math.min(v, speed(u, a[0]) * 1.3) * (1 - k) : 0) + (b ? Math.min(v, speed(u, b[0]) * 1.3) * k : 0)) * dt), dt);
      if (u.ct >= len) { set(u, b ? b[0] : 'stand'); if (b) u.ct = q[1].slice(-1) / 8 * Motion.info(u.ch, u.name, dir(u)).dur; }
      return false;
    }

    /* ===== 戦い ===== */
    function live() { return war ? war.foes.filter(Atari.up) : []; }
    function taken(u, x, z) { return team.some(function (o) { return o !== u && !o.unit.down && o.spot && Math.abs(o.spot[0] - x) < (o.ch.ride || u.ch.ride ? 1.5 : 1.0) && Math.abs(o.spot[1] - z) < 0.5; }); }
    /* 誰と、どこで戦うか。立てる所を全部並べて、近くて、仲間と重ならず、自分の攻撃が効く敵を選ぶ */
    function choose(u, away) {
      var best = null, far = u.ch.battle.far, L = live(), jam = u.jam > now, weak = u.unit.H ? u.unit.H.a.k : 'p'; u.plan = rnd(0.7, 1.1);
      function shut(x, z) { return L.some(function (o) { for (var t = 0.15; t <= 1; t += 0.05) if (Math.abs(u.x + (x - u.x) * t - o.x) < Atari.half(o) + 0.5 && Math.abs(u.z + (z - u.z) * t - o.z) < 0.6) return true; return false; }); }
      function offer(f, x, z, side, s, waits) { if (!Field.walkable(x, z) || L.some(function (o) { return o !== f && Math.abs(o.x - x) < Atari.half(o) + (u.ch.ride ? 1.02 : 0.57) && Math.abs(o.z - z) < 0.64; })) return; if (warn && !warn.done && Math.hypot(x - warn.x, (z - warn.z) / DEEP) < warn.r + 0.4) s += 9; if (!Field.straight([x, z], [f.x, f.z])) s += 40; if (taken(u, x, z)) { if (!waits) return; s += 6; } s += gap(u.x, u.z, x, z); if (jam && shut(x, z)) s += 14; if (!best || s < best.s) best = { s: s, foe: f, side: side, x: x, z: z, waits: !!waits }; }
      L.forEach(function (f) {
        /* 弱点を突ける敵、守りが崩れた敵、もう少しで倒せる敵を先に */
        var like = (f.F.weak === weak ? -0.9 : 0) + (f.unit.broken > 0 ? -1.6 : 0) - (1 - f.unit.hp / f.unit.max) * 1.4 + (f.F.rank === 3 ? -3 : 0), on = team.filter(function (o) { return o !== u && o.foe === f; }).length, st = Atari.stand(u.ch, f), wide = f.F.rank === 2 ? [0.06, 1.1, -1.0] : [0.06];
        [-1, 1].forEach(function (side) {
          var turn = ((u.x - f.x) * side < 0 ? 1.5 : 0) + (u.ban === f && u.side === side ? 5 : 0) + like;
          if (far) [4.4, 5.3, 6.2].forEach(function (r) { [0.1, 0.6, -0.5].forEach(function (z) { offer(f, f.x + side * (r + Atari.half(f) - 0.9), f.z + z, side, on * 0.7 + turn); }); });
          else {
            if (!away) wide.forEach(function (z, n) { if (!team.some(function (o) { return o !== u && !o.unit.down && o.foe === f && o.side === side && (o.lane || 0) === n && !o.waits && !o.ch.battle.far; })) { var was = best; offer(f, f.x + side * st * (n ? 0.94 : 1), f.z + z * 0.75, side, on * 1.0 + turn); if (best !== was) best.lane = n; } });
            [3.6, 4.4].forEach(function (r) { [0.9, -0.9, 1.7, -1.7].forEach(function (z) { offer(f, f.x + side * (r + Atari.half(f) - 0.9), f.z + z, side, 7 + on * 0.4 + turn, true); }); });
          }
        });
      });
      u.foe = best && best.foe; u.side = best ? best.side : 1; u.lane = best && best.lane || 0; u.waits = !!(best && best.waits); u.spot = best ? [best.x, best.z] : null; u.off = best ? [best.x - best.foe.x, best.z - best.foe.z] : null; u.ban = null;
    }
    function swing(u) {
      var kind = B.pick(u.unit, u.foe.unit), n = kind === 'attack' || !ready(u.ch, 'crit') ? 'attack' : 'crit'; if (!ready(u.ch, n)) return;
      var p = Atari.plan(u.ch, n, dir(u)), q = Atari.seek(u, war.foes, p); if (!q) { u.ban = u.foe; u.foe = null; return; }
      if (q.turn) { u.d = -u.d; return; } if (q.foe.name === 'rise') return; u.kind = kind; u.fight = Atari.begin(u, n, q.foe, p); set(u, n); lastSwing = now; u.still = 0; if (kind === 'skill') { tell(u, 'cast', 'hand'); B.cast(u.unit); }
    }
    function dodge(u, dt) {                                   // 主の大技の輪の中にいたら、外へ出る
      if (!warn || warn.done) return false; var dx = u.x - warn.x, dz = (u.z - warn.z) / DEEP, r = Math.hypot(dx, dz); if (r > warn.r + 0.25) return r < warn.r + 1.2 && !u.ch.battle.far;
      if (r < 0.1) { dx = u.side; dz = 0; r = 1; } var k = (warn.r + 0.7) / r, x = warn.x + dx * k, z = warn.z + dz * k * DEEP; if (!Field.walkable(x, z)) { x = u.x + (dx < 0 ? -1 : 1) * (warn.r + 0.7 - Math.abs(dx)); z = u.z; if (!Field.walkable(x, z)) return false; }
      u.foe = null; walk(u, { x: x, z: z, v: PACE * 1.2, keep: true }, dt); return true;
    }
    function battle(u, dt) {
      u.plan -= dt; u.cool -= dt; if (dodge(u, dt)) { if (u.name === 'stand') u.ct += dt; return; }
      if (!u.foe || !Atari.up(u.foe) || u.waits && u.plan < 0 || u.still > 0.7) { if (u.still > 0.7) { u.ban = u.foe; u.spot = null; u.jam = now + 3; } u.still = 0; choose(u); }
      if (!u.foe) { walk(u, { x: u.x, z: u.z, v: 1 }, dt); return; }
      u.spot = [u.foe.x + u.off[0], u.foe.z + u.off[1]]; var run = u.ch.ride ? 5.4 : PACE * 1.12, x = u.x, z = u.z, moved = u.name !== 'stand', far = gap(u.x, u.z, u.spot[0], u.spot[1]);
      var there = u.name === 'stand' && far < (u.ch.battle.far ? 0.9 : 0.42); if (!there) { walk(u, { x: u.spot[0], z: u.spot[1], v: run }, dt); u.still = moved && gap(x, z, u.x, u.z) < 0.4 * dt ? u.still + dt : Math.max(0, u.still - dt); if (!Field.walkable(u.spot[0], u.spot[1])) u.foe = null; return; }
      u.ct += dt; u.d = u.foe.x < u.x ? -1 : 1; u.still = 0;
      if (u.turns >= 2 && !u.waits && !u.ch.battle.far && u.cool > 0) { u.turns = 0; if (team.some(function (o) { return o.waits && !o.unit.down; })) { choose(u, true); return; } }
      if (u.waits || u.cool > 0 || now - lastSwing < 0.12) return; if (team.filter(function (o) { return HITS.indexOf(o.name) >= 0 && o.fight && !o.fight.done && !o.ch.battle.far; }).length < TURNS || u.ch.battle.far) swing(u);
    }
    function act(u, dt) {                                     // 攻撃とひるみ。終わるまで、ほかの事はしない
      var was = u.ct, c = Motion.get(u.ch, u.name, dir(u)); u.ct += dt;
      if (u.name !== 'hurt' && u.fight) { var r = Atari.drive(u.fight, was, u.ct, free); if (r.hit) u.shots.push({ foe: r.hit.foe, wait: r.hit.wait, d: u.d, kind: u.kind }); }
      show(u); if (u.name !== 'hurt') news(u, was); if (u.ct >= c.dur) { if (u.name !== 'hurt') { u.cool = B ? Math.max(0.12, B.wait(u.unit) - c.dur) * rnd(0.85, 1.15) : 0.5; u.turns++; } set(u, 'stand'); }
    }
    function land(u, s) {
      if (!B || !war) return; var f = s.foe; if (!Atari.up(f)) { f = live().sort(function (a, b) { return gap(a.x, a.z, s.foe.x, s.foe.z) - gap(b.x, b.z, s.foe.x, s.foe.z); })[0]; if (!f || s.kind !== 'skill' && gap(f.x, f.z, s.foe.x, s.foe.z) > 1.5) return; }
      send({ type: 'struck', who: u, kind: s.kind, foe: f, dir: s.d, M: B.move(u.unit, s.kind), weapon: u.ch.ride ? 'bike' : u.ch.battle.type, pos: [f.x - s.d * Atari.half(f) * 0.6, 0.7 * (f.big || 1), f.z + 0.05] }); f.push = s.d; B.hit(u.unit, f.unit, s.kind);
    }
    /* 計算（ikusa.js）からの知らせを、舞台の人と敵に結びつける */
    function heard(e) {
      var o = e.to.own; e.at = o; if (e.type === 'dmg' && o.F && !e.ill) { if (e.to.hp > 0 && Math.random() < (o.F.rank === 2 ? 0.16 : o.F.rank ? 0.4 : 0.75) && !B.stuck(e.to) && !(warn && warn.foe === o)) Atari.strike(o, o.push || 1, 0); }
      if (e.type === 'dmg' && !o.F && e.by && !e.ill && e.to.hp > 0 && o.name !== 'crit' && o.safe <= 0 && e.n > e.to.max * 0.04 && ready(o.ch, 'hurt') && !u0(o)) { var f = e.by.own; o.d = f.x < o.x ? -1 : 1; o.fight = null; set(o, 'hurt'); o.safe = 2.4; }
      if (e.type === 'down') { if (o.F) { o.hp = 1; Atari.strike(o, o.push || 1, 9); if (warn && warn.foe === o) warn = null; } else { o.fight = null; o.foe = o.spot = null; if (ready(o.ch, 'hurt')) set(o, 'hurt'); } }
      if (e.type === 'break') { if (warn && warn.foe === o) warn = null; o.name = 'stand'; o.ct = 0; } send(e);
    }
    function u0(o) { return HITS.indexOf(o.name) >= 0 && o.fight && !o.fight.done && o.ct > 0.2 && Math.random() < 0.6; }

    function engage(g) {
      war = g; state = 'fight'; lead.path = []; fightT = 0; warn = null; war.next = now + rnd(1.6, 2.6); var n = team.length;
      B = Ikusa.create({ on: heard, near: function (t, r) { var o = t.own; return live().filter(function (f) { return f === o || Math.hypot(f.x - o.x, (f.z - o.z) / DEEP) - Atari.half(f) * 0.5 < r; }).map(function (f) { return f.unit; }); } });
      g.foes.forEach(join); team.forEach(function (u) { var k = u.unit; u.unit = B.hero(u.id, { hp: k.hp / k.max, gauge: k.gauge }); u.unit.own = u; u.foe = null; u.cool = rnd(0, 0.7); u.plan = 0; }); send({ type: 'fight', site: g.site, boss: g.foes.filter(function (f) { return f.F.rank === 2; })[0] || null }); B.start(team.map(function (u) { return u.unit; }));
    }
    function join(f) { f.unit = B.foe(f.F, f.lv, mode === 'solo' ? 4 : team.length, mode === 'solo'); f.unit.own = f; B.addFoe(f.unit); }
    function more() {
      if (!war.list.length || now < war.next && live().length > 1) return; war.next = now + rnd(1.3, 2.4); var s = war.site, q = [s.x + rnd(-4.2, 4.2), s.z + rnd(-2, 2)], f = put(s, war.list.shift(), war.lv, q, 'rise'); war.foes.push(f); join(f); send({ type: 'rise', foe: f, pos: [f.x, 0, f.z] });
    }
    /* 主の大技。輪が出てから 1.7 秒後に、輪の中の全員に当たる */
    function rage(dt) {
      var late = fightT - (war.all.some(function (F) { return F.rank === 2; }) ? 100 : 55); live().forEach(function (f) { f.unit.rage = late > 0 ? late * 0.03 : 0; });
      war.foes.forEach(function (f) { if (f.F.rank !== 2 || !Atari.up(f) || B.stuck(f.unit) || warn) return; f.big0 -= dt; if (f.big0 < 0 && f.name === 'stand') { f.big0 = rnd(9, 12); warn = { foe: f, x: f.x, z: f.z, r: 3.7, t: 0, dur: 1.7, done: false }; send({ type: 'warn', foe: f, r: warn.r, dur: warn.dur, pos: [f.x, 0, f.z] }); } });
      if (!warn) return; warn.t += dt; if (warn.t >= warn.dur && !warn.done) { warn.done = true; var f = warn.foe, w = warn; send({ type: 'blast', foe: f, r: w.r, pos: [w.x, 0, w.z] }); alive().forEach(function (u) { if (Math.hypot(u.x - w.x, (u.z - w.z) / DEEP) < w.r) B.bite(f.unit, u.unit, true); }); } if (warn && warn.t > warn.dur + 0.5) warn = null;
    }

    /* ===== 行き先を決める ===== */
    function ease() { G.ease = Math.max(1, S.teamGrade() + G.off); return G.ease; }
    function age(s) { var t = cleared.get(s.id); return t === undefined ? 1e9 : now - t; }
    var chart = { i: 0, n: Math.ceil(Chiri.W / Chiri.G) * Math.ceil(Chiri.D / Chiri.G), w: Math.ceil(Chiri.W / Chiri.G), lv: null };      // 大陸の全部の広場の、敵の強さの表。手の空いた時に少しずつ作る
    chart.lv = new Uint16Array(chart.n); function survey(n) { while (n-- > 0 && chart.i < chart.n) { var s = Chiri.site(chart.i % chart.w, Math.floor(chart.i / chart.w)); chart.lv[chart.i++] = s.kind === 'hunt' || s.kind === 'mark' ? s.lv : 0; } }
    function pickNext() {
      var e = ease(), best = null, i, j; if (here.lv > e + 8) { best = seekFar(e); if (best) return best; } for (j = -7; j <= 7; j++) for (i = -7; i <= 7; i++) {
        if (!i && !j) continue; var s = Chiri.site(here.i + i, here.j + j), d = Math.abs(i) + Math.abs(j), over = s.lv - e, v = -d * 1.0 - (over > 1 ? over * 2.2 : -over * 0.42) + rnd(0, 1.2), known = S.known(s.i, s.j); if (s.kind === 'camp') { if (known) continue; v = -d - 1 + rnd(0, 1) - Math.max(0, over) * 2.2; } if (!known) v += 3.5; if (age(s) < 600) v -= 30;
        if (s.kind === 'find') v += known ? -8 : 5; if (s.kind === 'mark' && !known && over < 2) v += 14; if (s.kind === 'lair') { if (s.out || G.bosses[s.land]) v += over < -4 && age(s) > 2400 ? 2 : -20; else v += over < -1 ? 34 : -60; } if (!best || v > best.v) best = { v: v, s: s };
      }
      if (best && best.v > -9) return best.s; return seekFar(e) || best.s;
    }
    /* 近くに合う所が無い時は、大陸全体から、強さが合って一番近い所を探す */
    function seekFar(e) {
      survey(1e9); var best = null, top = e > 398; if (top) { var d = Math.max(1, Math.round((e - 398) / 1.6)), a = [[here.i, -d], [here.i, chart.n / chart.w - 1 + d], [-d, here.j], [chart.w - 1 + d, here.j]].sort(function (p, q) { return Math.abs(p[0] - here.i) + Math.abs(p[1] - here.j) - Math.abs(q[0] - here.i) - Math.abs(q[1] - here.j); })[0]; return Chiri.site(a[0], a[1]); }
      for (var k = 0; k < chart.n; k++) { var lv = chart.lv[k]; if (!lv || lv > e + 1) continue; var i = k % chart.w, j = Math.floor(k / chart.w), v = (e - lv) * 1.4 + (Math.abs(i - here.i) + Math.abs(j - here.j)) * 0.22; if ((!best || v < best.v) && age({ id: i + ',' + j }) > 600) best = { v: v, i: i, j: j }; } return best && Chiri.site(best.i, best.j);
    }
    function camps() { return G.camps; }
    /* to までの道順を決める。遠ければ、知っている野営地まで一気に移る */
    function set2(to) {
      var far = Math.abs(to.i - here.i) + Math.abs(to.j - here.j), best = null; if (far > 14) camps().forEach(function (c) { var d = Math.abs(to.i - c[0]) + Math.abs(to.j - c[1]); if (d < far - 9 && (!best || d < best.d)) best = { d: d, c: c }; }); if (best && here.kind === 'camp') { goTo(best.c[0], best.c[1]); return; }
      if (best) { var k = null; camps().forEach(function (c) { var d = Math.abs(here.i - c[0]) + Math.abs(here.j - c[1]); if (!k || d < k.d) k = { d: d, c: c }; }); if (k && k.d < 7 && k.d + best.d < far) { route = Chiri.trip(here, Chiri.site(k.c[0], k.c[1]), G.ease + 4); route.shift(); return; } goTo(best.c[0], best.c[1]); return; }
      route = Chiri.trip(here, to, G.goal ? 0 : G.ease + 6); route.shift();
    }
    function onward() {
      if (swapTo) { gather(swapTo); swapTo = null; } if (mode !== 'field') return; if (G.goal && here.i === G.goal[0] && here.j === G.goal[1]) { G.goal = null; send({ type: 'goal' }); }
      if (!route.length || G.goal && !route.goal) { var to = G.goal ? Chiri.site(G.goal[0], G.goal[1]) : pickNext(); set2(to); route.goal = !!G.goal; if (curtain) return; } if (!route.length) return;
      next = route.shift.call(route); hop();
    }
    function hop() {
      var p = Chiri.path(here, next).filter(function (q, n, a) { return n === a.length - 1 || Math.hypot(q[0] - next.x, q[1] - next.z) < Math.hypot(lead.x - next.x, lead.z - next.z); }); lead.path = p; herd = null; state = 'walk'; hint = next;
    }
    function goTo(i, j) { cover(function () { stand(Chiri.site(i, j)); arrive(true); }); }

    /* ===== 場所を移る ===== 幕を下ろして、着いた所の区画がそろってから上げる */
    function cover(fn) { if (curtain) return; curtain = 1; jump = { t: 0, fn: fn, step: 0 }; send({ type: 'curtain', on: true }); }
    function curtains(dt) { jump.t += dt; if (jump.step === 0 && jump.t > 0.55) { jump.step = 1; jump.t = 0; jump.fn(); } else if (jump.step === 1 && (jump.t > 0.35 && Daichi.ready(cam[0], cam[2]) === 1 || jump.t > 12)) { jump = null; curtain = 0; send({ type: 'curtain', on: false }); } }
    function stand(s) {                                       // 隊を、広場 s へ置き直す
      here = s; next = null; route = []; herd = null; war = null; B = null; warn = null; foes = []; lead.x = s.x; lead.z = s.z; lead.trail = []; lead.path = []; lead.v = 0; lead.tx = 0.8; lead.tz = 0.6; team.forEach(function (u, i) { u.x = s.x - 1.9 * Math.floor(i / 3) - [0, 0.6, 1.0][i % 3] + 1.6; u.z = s.z + [0, -1.3, 1.3][i % 3]; u.path = null; u.foe = u.spot = null; u.fight = null; u.shots = []; u.far = 0; u.kind = null; set(u, 'stand'); });
      var m = middle(team); cam[0] = cam[3] = m.x; cam[2] = cam[4] = m.z; cam[6] = 1; state = 'walk';
    }
    function heal(part) { team.forEach(function (u) { var k = u.unit; k.max = S.stat(u.id).hp; k.down = false; k.ill = {}; k.buffs = []; k.shield = 0; k.hp = part === 1 ? k.max : Math.min(k.max, k.hp + k.max * part); }); }
    /* 広場に着いた */
    var lastName = '';
    function named(s) { var n = Chiri.nameOf(s), l = s.out ? '外縁' : Chiri.LAND[s.land].name; if (n !== lastName) { lastName = n; send({ type: 'place', name: n, land: s.land, out: s.out, first: !G.lands[s.land] }); } if (!s.out) G.lands[s.land]++; }
    function arrive(quiet) {
      if (mode !== 'field') return; G.at = [here.i, here.j]; if (!quiet || !lastName) named(here); if (here.kind === 'camp') { var newCamp = !G.camps.some(function (c) { return c[0] === here.i && c[1] === here.j; }); if (newCamp) { G.camps.push([here.i, here.j]); if (G.camps.length > 400) G.camps.splice(1, 1); } G.camp = [here.i, here.j]; S.mark(here.i, here.j); heal(1); state = 'rest'; rest = quiet ? 0.6 : 1.8; if (!quiet) send({ type: 'camp', first: newCamp, pos: [here.x, 0, here.z] }); cleared.set(here.id, now); }
      else if (here.kind === 'find' && age(here) > 900) { state = 'rest'; rest = 1.6; cleared.set(here.id, now); var o = S.winFind(here); send({ type: 'find', pos: [here.x, 0, here.z] }); send({ type: 'gain', gain: o, from: 'find', pos: [here.x, 0, here.z] }); } else { state = 'rest'; rest = 0.05; }
    }

    /* ===== 挑戦 ===== */
    function arena() { if (mode === 'tower') { var b = Math.floor((floor - 1) / 10); return Chiri.site(TOWER + b * 5, TOWER + (b * 7) % 50); } return Chiri.site(SOLO + Suuchi.BY[soloId].no * 6, SOLO + Math.floor(floor / 5) * 3); }
    function begin(m, id) {                                   // 塔か一人旅へ。いま居る所は覚えておく
      if (curtain || mode !== 'field') return false; cover(function () { home = [here.i, here.j]; mode = m; soloId = id || null; gather(m === 'solo' ? [id] : G.team.slice()); floor = m === 'tower' ? G.tower.best + 1 : G.heroes[id].solo + 1; heal(1); team.forEach(function (u) { u.unit.gauge = 60; }); stand(arena()); round(); send({ type: 'mode', mode: mode, floor: floor }); }); return true;
    }
    function round() { state = 'rest'; rest = 1.1; herd = null; hint = here; }
    function wave() {
      var lv = mode === 'tower' ? S.floorLv(floor) : S.soloLv(soloId, floor), boss = floor % 10 === 0, land = mode === 'tower' ? Math.floor((floor - 1) / 10) % 12 : (Suuchi.BY[soloId].no + Math.floor(floor / 5)) % 12, list = Ikusa.herd(land, lv, mode === 'solo' ? 1 : team.length, boss, Math.random, false); send({ type: 'floor', mode: mode, floor: floor, boss: boss }); engage(settle(here, list, lv, true));
    }
    function leave(why) { if (mode === 'field' || curtain) return; cover(function () { var was = mode; mode = 'field'; soloId = null; gather(G.team.slice()); heal(1); stand(Chiri.site(home[0], home[1])); lastName = ''; arrive(true); send({ type: 'mode', mode: 'field', was: was, why: why }); }); }

    /* ===== 隊の流れ ===== */
    function march(dt) {
      var late = 0; team.forEach(function (u, i) { var s = slot(i, 0); late = Math.max(late, gap(u.x, u.z, s[0], s[1])); });
      var ahead = Daichi.at(lead.x + lead.tx * 7, lead.z + lead.tz * 7) && Daichi.at(lead.x, lead.z), want = lead.path.length && ahead ? PACE * lim(1.5 - late * 0.16, 0.45, 1) : 0; lead.v += lim(want - lead.v, -9 * dt, 6 * dt); var len = lead.v * dt;
      while (len > 1e-6 && lead.path.length) {
        var p = lead.path[0], dx = p[0] - lead.x, dz = p[1] - lead.z, far = Math.hypot(dx, dz / DEEP), g = Math.hypot(dx, dz); if (far < 1e-3) { lead.path.shift(); continue; }
        var e = 1 - Math.pow(0.002, dt); lead.tx += (dx / g - lead.tx) * e; lead.tz += (dz / g - lead.tz) * e; var h = Math.hypot(lead.tx, lead.tz) || 1; lead.tx /= h; lead.tz /= h;
        var t = lead.trail[lead.trail.length - 1]; if (!t || Math.hypot(t[0] - lead.x, t[1] - lead.z) > 0.25) lead.trail.push([lead.x, lead.z]); if (lead.trail.length > 60) lead.trail.shift();
        var k = Math.min(1, len / far); lead.x += dx * k; lead.z += dz * k; len -= far * k; G.count.walk += far * k; if (k === 1) lead.path.shift();
      }
      var going = lead.path.length > 0 && lead.v > 0.2;
      team.forEach(function (u, i) {
        if (busy(u)) return act(u, dt); u.foe = u.spot = null; var a = going ? 1.1 : 0, s = slot(i, a), l = gap(u.x, u.z, s[0], s[1]);
        walk(u, { x: s[0], z: s[1], keep: going, v: going ? lim(lead.v * (1 + (l - a) * 0.5), lead.v * 0.6, u.ch.ride ? 7 : 6) : PACE }, dt);
        /* はぐれた人は、目印の所へ戻す */
        u.far = l > 6 ? u.far + dt : 0; if (u.far > 2.5 || l > 16) { u.x = lead.x - lead.tx * 0.6; u.z = lead.z; if (!Field.walkable(u.x, u.z)) u.x = lead.x; u.path = null; u.far = 0; }
      });
    }
    function stay(dt) { team.forEach(function (u) { if (busy(u)) act(u, dt); else walk(u, { x: u.x, z: u.z, v: 1 }, dt); }); }
    function regroup() { var m = middle(team), c = team.slice().sort(function (a, b) { return gap(a.x, a.z, m.x, m.z) - gap(b.x, b.z, m.x, m.z); })[0]; lead.x = c.x; lead.z = c.z; lead.trail = []; lead.v = 0; team.forEach(function (u) { u.foe = u.spot = null; u.still = 0; u.fight = null; }); }
    function won() {
      var g = war, o; state = 'rest'; rest = 1.5; warn = null; var left = 0; team.forEach(function (u) { left += u.unit.hp / u.unit.max / team.length; }); cleared.set(g.site.id, now); if (cleared.size > 3000) cleared.delete(cleared.keys().next().value);
      if (mode === 'field') { o = S.winField(g.site, g.all); if (g.lv > G.ease - 8) G.off = lim(G.off + (fightT < 14 && left > 0.8 ? 0.7 : left > 0.6 ? 0.25 : left < 0.35 ? -1.2 : 0), -30, 16); } else if (mode === 'tower') o = S.winTower(floor, g.all); else o = S.winSolo(soloId, floor, g.all);
      send({ type: 'clear', site: g.site, mode: mode, floor: floor }); send({ type: 'gain', gain: o, from: 'win', pos: [g.site.x, 0, g.site.z], boss: g.all.some(function (F) { return F.rank === 2; }) }); B.rest(mode === 'field' ? 0.4 : mode === 'tower' ? 0.3 : 0.45); team.forEach(function (u) { u.unit.max = S.stat(u.id).hp; u.unit.hp = Math.min(u.unit.hp, u.unit.max); }); war = null; if (mode !== 'field') floor++;
    }
    /* 負けた時に起きる野営地。今いる土地が強すぎる時は、知っている中で、隊の強さに合う一番近い所 */
    function bed() { var e = ease(), best = null; if (Chiri.site(G.camp[0], G.camp[1]).lv <= e + 4) return G.camp; G.camps.forEach(function (c) { var lv = Chiri.site(c[0], c[1]).lv, v = Math.max(0, lv - e) * 50 + (e - lv) + (Math.abs(c[0] - here.i) + Math.abs(c[1] - here.j)) * 0.1; if (!best || v < best.v) best = { v: v, c: c }; }); return best ? best.c : G.camp; }
    /* 見込みの無い戦いは、25秒で見切りを付けて退く。敵全部の体力の減り方が、4分かけても終わらない遅さの時 */
    function hopeless() { if (fightT < 25) return false; var a = 0, n = war.all.length; war.foes.forEach(function (f) { if (Atari.up(f)) a += f.unit.hp / f.unit.max; }); a += war.list.length; return 1 - a / n < fightT / 240; }
    function beaten(back) {
      state = 'lost'; rest = back ? 0.9 : 1.9; warn = null; S.lose(); send({ type: 'lost', mode: mode, floor: floor, back: !!back });
    }
    function advance(dt) {
      if (jump) { curtains(dt); if (jump && jump.step === 1) return; } now += dt; G.t += dt; if (!jump) idle += dt; var m;
      if (state === 'fight') {
        fightT += dt; idle = 0; B.tick(dt); if (state === 'fight') { more(); rage(dt); }
        team.forEach(function (u) { if (u.unit.down) { if (u.name !== 'hurt') { set(u, 'hurt'); } u.ct = Math.min(u.ct + dt, 0.15); return; } if (B.stuck(u.unit)) return; if (busy(u)) act(u, dt); else battle(u, dt); });
        if (!alive().length) beaten(); else if (hopeless()) beaten(true); else if (!war.list.length && !live().length) won();
      } else if (state === 'rest') {
        rest -= dt; stay(dt); if (rest < 0 && !team.some(busy) && !curtain) { regroup(); if (mode === 'field') { onward(); if (!curtain && !lead.path.length) { rest = 0.4; } } else if (floor > 1 && mode === 'tower' && (floor - 1) % 10 === 0 && here !== arena()) cover(function () { stand(arena()); round(); }); else if (mode === 'solo' && here !== arena()) cover(function () { stand(arena()); round(); }); else if (Daichi.ready(here.x, here.z) === 1) wave(); }
      } else if (state === 'lost') {
        rest -= dt; if (rest < 0 && !curtain) { if (mode !== 'field') { leave('lost'); } else { G.off = Math.max(-40, G.off - 4); G.goal = null; cover(function () { var c = bed(); heal(1); lastName = ''; stand(Chiri.site(c[0], c[1])); arrive(true); }); } }
      } else {
        march(dt); m = middle(team);
        /* 着く手前で、群れを置く */
        if (next && !herd && (next.kind === 'hunt' || next.kind === 'mark' || next.kind === 'lair') && age(next) > 420 && Math.hypot(lead.x - next.x, lead.z - next.z) < 22 && Daichi.ready(next.x, next.z) === 1) herd = settle(next, Ikusa.herd(next.land, next.lv, team.length, next.kind === 'lair', Math.random, true), next.lv, false);
        if (herd && gap(herd.site.x, herd.site.z, m.x, m.z) < SEE && team.every(function (u) { return ready(u.ch, 'attack'); })) { here = next; named(here); G.at = [here.i, here.j]; engage(herd); herd = null; next = null; route = route.goal && route.length ? route : route; }
        else if (!lead.path.length && lead.v < 0.15) { if (next && (!herd || age(next) <= 420)) { if (!herd && age(next) > 420 && next.kind !== 'camp' && next.kind !== 'find' && (waitT += dt) < 6) { } else { waitT = 0; here = next; next = null; herd = null; arrive(false); } } else if (!next) onward(); }
      }
      if (!war) team.forEach(function (u) { var k = u.unit; if (state !== 'lost' && !k.down) k.hp = Math.min(k.max, k.hp + k.max * 0.025 * dt); });
      /* 敵の色 */
      team.forEach(function (u) { u.safe -= dt; if (!u.unit.down) { if (!(war && B && B.stuck(u.unit))) show(u); } else show(u); tint(u, u.unit, [0, 1, 1, 0]); u.shots = u.shots.filter(function (s) { s.wait -= dt; if (s.wait > 0) return true; land(u, s); return false; }); });
      var bites = 0, all = foes.concat(team.filter(function (u) { return !u.unit.down; })); foes.forEach(function (f) { if (f.name === 'attack' && f.ct < 0.7) bites++; });
      var pull = war && B ? B.lure().map(function (k) { return k.own; }) : [], W = state === 'fight' ? { heroes: pull.length ? pull : alive(), may: function () { if (bites >= (team.length > 5 ? 3 : 2) || now - lastBite < 0.45) return false; bites++; lastBite = now; return true; }, hit: function (f, u) { if (B) { send({ type: 'bite', foe: f, who: u, pos: [u.x, 0.9, u.z], dir: f.d }); B.bite(f.unit, u.unit); } }, mine: function (f) { return f.F.rank !== 2 && team.some(function (u) { return u.foe === f && !u.waits && !u.ch.battle.far; }); } } : null;
      foes.forEach(function (o) { o.ground = Field.height(o.x, o.z); }); team.forEach(function (o) { o.ground = Field.height(o.x, o.z); });
      foes.forEach(function (f) {
        if (Math.abs(f.x - cam[0]) > 26 || Math.abs(f.z - cam[2]) > 30) return; var k = f.unit; if (k) tint(f, k, f.F.dye);
        if (k && Atari.up(f) && B && B.stuck(k)) { if (k.broken > 0) { f.clip = Motion.get(f.ch, 'down', f.d < 0 ? 'left' : 'right'); f.frame = Motion.at(f.clip, 0.40 + 0.03 * Math.sin(now * 5)); f.y = 0; } f.name = 'stand'; f.ct = 0.3; return; }
        if (warn && warn.foe === f && !warn.done) { f.name = 'attack'; f.clip = Motion.get(f.ch, 'attack', f.d < 0 ? 'left' : 'right'); f.ct = Math.min(0.54, warn.t * 0.5); if (warn.t > warn.dur - 0.08) f.ct = 0.63; f.frame = Motion.at(f.clip, f.ct); f.y = 0; return; }
        var sp = k && B ? lim(B.val(k, 'spd') / 100, 0.5, 1.35) : 1; Atari.live(f, dt * sp, null, function (x, z, x0, z0) { return free(x, z, x0, z0) && Atari.clear(f, all, x, z); }, W && war && war.foes.indexOf(f) >= 0 ? W : null);
      });
      foes = foes.filter(function (f) { return !f.gone; }); if (war) war.foes = war.foes.filter(function (f) { return !f.gone; });
      /* 何かの理由で 40 秒も先へ進めない時は、近くの野営地へ移る（最後の守り） */
      if (state === 'walk' && lead.v > 0.5) idle = 0; if (state === 'rest' && rest > 0) idle = 0; if (idle > 40 && !curtain) { idle = 0; send({ type: 'stuck', at: [lead.x, lead.z], state: state }); cover(function () { heal(1); stand(Chiri.site(G.camp[0], G.camp[1])); arrive(true); }); }
    }
    function tint(o, k, base) { var d = o.dye, w = base[3], i = k.ill; if (i.freeze) w = 0.62; else if (i.burn) w = -0.42; d[0] = base[0]; d[1] = base[1] * (k.down && !o.F ? 0.15 : i.poison ? 0.7 : 1); d[2] = base[2] * (k.down && !o.F ? 0.55 : k.broken > 0 ? 0.82 : i.sleep ? 0.8 : 1); d[3] += (w - d[3]) * 0.2; }

    /* ===== 見る場所 ===== */
    var cam = [lead.x, 1.1, lead.z, 0, 0, 0, 1], at = { x: 0, z: 0 };
    function follow(dt) {
      var m = middle(alive().length ? alive() : team), L = live(), tx = m.x, tz = m.z; if (L.length) { var e = middle(L); tx = m.x * 0.55 + e.x * 0.45; tz = m.z * 0.55 + e.z * 0.45; } else if (lead.path.length) { tx += lead.tx * 1.6; tz += lead.tz * 1.2; }
      if (cam[6] && Daichi.at(m.x, m.z)) { cam[6] = 0; cam[1] = Field.height(m.x, m.z) + 1.1; }
      var k = 1 - Math.pow(war ? 0.22 : 0.06, dt), y = Daichi.at(m.x, m.z) ? Field.height(m.x, m.z) + 1.1 : cam[1]; cam[3] += (tx - cam[3]) * (cam[5] ? k : 1); cam[4] += (tz - cam[4]) * (cam[5] ? k : 1); k = 1 - Math.pow(0.03, dt);
      cam[0] += (cam[3] - cam[0]) * (cam[5] ? k : 1); cam[2] += (cam[4] - cam[2]) * (cam[5] ? k : 1); cam[1] += (y - cam[1]) * (1 - Math.pow(0.08, dt)); cam[5] = 1; at.x = cam[0]; at.z = cam[2]; stage.aim(cam[0], cam[1], cam[2]); Daichi.look(cam[0], cam[2], lead.path.length ? lead.tx : 0, lead.path.length ? lead.tz : 0);
    }

    /* ===== 先に作っておく ===== */
    var todo = [], draws = [], first = 1, total = 0, done = {};
    function plans() {
      todo = []; draws = []; ['attack', 'crit', 'hurt'].concat(BASE).forEach(function (n) { team.forEach(function (u) { if (!Motion.has(u.ch, n)) todo.push([u.ch, n]); }); });
      function add(ch, n) { if (done[ch.name + n]) return; (ch.left ? ['right', 'left'] : ['right']).forEach(function (d) { draws.push({ ch: ch, name: n, dir: d, i: 0 }); }); } function us(l) { l.forEach(function (n) { team.forEach(function (u) { add(u.ch, n); }); }); } function them(l) { l.forEach(function (n) { add(SLIME, n); }); }
      us(FIRST); first = draws.length; them(['stand', 'move']); us(['attack']); them(['attack', 'hurt', 'rise', 'down']); us(['hurt', 'crit']); us(BASE.filter(function (n) { return />stand0$|^walk.>run/.test(n); })); total = draws.length;
    }
    function bake(ms) {
      var end = performance.now() + ms; survey(40); while (todo.length && performance.now() < end) { if (!stage.make(todo[0][0], todo[0][1], Math.max(0.1, end - performance.now()))) break; todo.shift(); }
      for (var j = 0, idle2 = 0; draws.length && performance.now() < end; j++) {
        var wide = Math.min(Math.max(1, stage.lanes()), draws.length), n = j % wide, d = draws[n]; if (!d.ch.monster && !stage.make(d.ch, d.name, 0.1)) { if (++idle2 >= wide) return; continue; }
        idle2 = 0; var c = Motion.get(d.ch, d.name, d.dir); if (!stage.ahead(d.ch, c, d.i)) return; d.i++; if (d.i >= c.frames.length) { done[d.ch.name + d.name] = 1; draws.splice(n, 1); }
      }
    }

    /* ===== 毎コマ ===== 1秒に60回まで。画面が隠れている間は、完全に止める */
    var last = 0, due = 0, asleep = true, going = false, list = [], failed = 0;
    function frame(t) {
      if (document.hidden || !going) { asleep = true; return; } requestAnimationFrame(frame); if (t < due - 3) return; due = Math.max(due + 1000 / 60, t - 4);
      var g = t - last, dt = Math.min(0.05, g / 1000 || 0); last = t; if (g < 200) stage.pace(g); advance(dt); follow(dt); draw(dt); for (var k = 0; k < extra.length; k++) extra[k](dt); bake(3);
    }
    function draw(dt) { list.length = 0; team.forEach(function (u) { list.push(u); }); foes.forEach(function (f) { list.push(f); }); stage.render(list, at, dt); }
    function wake() { if (document.hidden || !asleep || !going) return; asleep = false; last = performance.now(); due = 0; stage.again(); requestAnimationFrame(frame); }
    document.addEventListener('visibilitychange', wake);

    if (G.off === undefined) G.off = -1; if (!G.camps) G.camps = [G.camp.slice()]; here = Chiri.site(G.at[0], G.at[1]); lead.x = here.x; lead.z = here.z; gather(G.team); stand(here); follow(0); state = 'rest'; rest = 1.2; named(here); hint = here;
    return {
      get team() { return team; }, get foes() { return foes; }, get war() { return war; }, get B() { return B; }, get warn() { return warn; }, get state() { return state; }, get mode() { return mode; }, get floor() { return floor; }, get solo() { return soloId; }, get here() { return here; }, get next() { return next || here; }, get route() { return route; }, lead: lead, cam: cam, get busy() { return !!curtain; }, chart: chart, survey: survey,
      get drawn() { return lim(1 - (draws.length - (total - first)) / first, 0, 1); }, bake: bake, step: function (dt) { advance(dt); follow(dt); }, draw: draw,
      play: function () { going = true; wake(); }, stop: function () { going = false; }, on: function (fn) { hooks.push(fn); }, each: function (fn) { extra.push(fn); },
      swap: function (l) { if (mode === 'field') swapTo = l; if (mode === 'field' && (state === 'walk' || state === 'rest') && !herd) { gather(l); swapTo = null; } }, refresh: function () { team.forEach(function (u) { if (!war) { var r = u.unit.hp / u.unit.max; u.unit.max = S.stat(u.id).hp; u.unit.hp = u.unit.max * r; } }); },
      go: function (i, j) { G.goal = [i, j]; route = []; route.goal = false; }, free: function () { G.goal = null; route = []; }, begin: begin, leave: leave, retry: null
    };
  }
  return { create: create, charOf: charOf, BASE: BASE, FIRST: FIRST };
})();
