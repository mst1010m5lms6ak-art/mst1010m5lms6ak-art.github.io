/* 戦いの舞台。9人が広い野原を自分で歩き、敵を見つけて戦い、終わるとまた歩き出す。指で操作しなくても、ずっと続く。
   動きの中身は motion.js、絵は pose.js、描画は stage.js、地形は field.js、当たりと敵の暮らしは atari.js。

   くり返し:  travel 次の敵の所まで隊で走る → fight 戦う → rest ひと息つく → travel …
   敵の群れは GROUPS 個。どの群れも、場所（Field.PLACES）の真ん中にいる。倒した群れは、しばらくすると、人から一番遠い空いた場所に出る。
   味方は、打たれるとひるむだけで、倒れない。だから負けは無い。

   大勢で戦っても見やすくする決まり
     1. 近い武器の人は、敵の左右に1人ずつ。空きが無ければ、少し離れて待つ
     2. 遠い武器の人は、敵から離れた、前がふさがっていない所に立つ
     3. 同時に振ってよいのは TURNS 人まで。打ち始めも、少しずつずらす
     4. 敵も、同時に打つのは2匹まで
     5. 近い武器の人は、2回振ったら、待っている人と交代する

   効果（火花、光、飛ぶ矢や弾、揺れ、土ぼこり、音）は、ここには何も無い。別に作る。
   代わりに「今、どこで、何が起きたか」を on(する事) で知らせる。知らせの中身:
     type  appear 武器が出た / vanish 武器が消えた / charge 溜め始め / shoot 放った / hit 振りが一番伸びた瞬間 / struck 敵に当たった
           hurt 味方が打たれた / down 敵が倒れた / rise 敵が出た / fight 戦いが始まった / clear 群れを倒した
     who, kind   誰の、どの動きか          weapon  sword greatsword spear bow gun staff axe fist bike（前輪）
     pos, dir    場所 [横, 地面からの高さ, 奥行き]（16ドットで1）と、向き（1 右、-1 左）
     angle       武器の角度（上が0、右へ倒すと増える） / power 強さの目安 2 普通 3 重い 4 クリティカル / foe 相手の敵
   当たった瞬間に止めたい時は、効果の側から freeze(秒) を呼ぶ。 */
var Butai = (function () {
  'use strict';
  var DEEP = 0.82, PACE = 3.3;                                // 奥行きへ進む速さは、縮んで見える分だけ遅くする。隊で走る速さ
  var ROW = 2.1, SIDE = [1.3, 1.7];                          // 隊列の、前後の間と、左右の間 [横に並ぶ時, 奥行きに並ぶ時]
  var GROUPS = 4, HERD = [[-3.3, -1.5], [0.2, 1.6], [3.4, -0.8]], MORE = 2, TURNS = 3, SEE = 8.5;      // 群れの数、始めにいる敵、後から出る数、同時に振る人数、敵に気付く近さ
  var HITS = ['attack', 'crit'];                              // 使う攻撃。パンチとキックは作ってあるが、使わない（kensa.html で見られる）
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function lim(v, a, b) { return v < a ? a : v > b ? b : v; }
  function free(x, z, x0, z0) { return Field.walkable(x, z) && Math.abs(Field.height(x, z) - Field.height(x0, z0)) <= 0.36; }
  function gap(ax, az, bx, bz) { return Math.hypot(ax - bx, (az - bz) / DEEP); }

  /* 動きを先に作っておく順。左向きは鏡写しなので、右だけ作ればよい */
  var BASE = ['stand', 'walk', 'run', 'stand0>walk0', 'stand0>run0']; for (var i = 0; i < 8; i++) BASE.push('walk' + i + '>stand0', 'run' + i + '>stand0', 'walk' + i + '>run' + i);
  var FIRST = ['stand', 'stand0>walk0', 'walk', 'stand0>run0', 'run'];      // 幕を開ける前に、絵までそろえておく動き
  function warm(ch) { BASE.forEach(function (n) { Motion.get(ch, n, 'right'); }); }

  function create(stage, nine) {
    function ready(ch, n) { return stage.make(ch, n, 0.01); }
    var hooks = [], extra = [], team = [], groups = [], foes = [], state = 'travel', rest = 0, now = 0, war = null, goal = null, errand = null, hold = 0, wins = 0, downs = 0, lastSwing = 0, lastBite = 0;
    var lead = { x: Field.start[0], z: Field.start[1], tx: 1, tz: 0, v: 0, path: [], trail: [], to: null };      // 隊の目印。目には見えない。全員が、この目印の通った跡を追う

    /* ===== 隊 ===== 前に近い武器の人、後ろに遠い武器の人 */
    function line(l) { function k(ch) { return ch.battle.far ? 2 : ch.ride ? 1 : 0; } return l.slice().sort(function (a, b) { return k(a) - k(b); }); }
    function member(ch, x, z) { return { ch: ch, x: x, z: z, y: 0, d: 1, clip: null, frame: 0, name: 'stand', ct: Math.random() * 2.8, back: false, path: null, look: 0, flip: 0, foe: null, side: 1, spot: null, cool: rnd(0.2, 1), safe: 0, fight: null, still: 0, turns: 0, plan: 0, shots: [] }; }
    function gather(list) {
      list = line(list); list.forEach(warm); var old = team; team = [];
      list.forEach(function (ch) { var u = old.filter(function (o) { return o.ch === ch; })[0]; if (u) old.splice(old.indexOf(u), 1); team.push(u || ch); });
      team = team.map(function (u, i) { if (u.ch) return u; var o = old.pop(), p = o ? [o.x, o.z] : slot(i, 0); return member(u, p[0], p[1]); });      // 入れ替わった人は、抜けた人のいた所に立つ
      team.forEach(show); plans(); cells(); todo.forEach(function (t) { ready(t[0], t[1]); });
    }

    /* 隊列の i 番目の人が立つ所。目印の跡を、ahead だけ先を見ながら戻った所 */
    function slot(i, ahead) {
      var far = Math.floor(i / 3) * ROW - ahead, side = [0, -1, 1][i % 3], x = lead.x, z = lead.z, tx = lead.tx, tz = lead.tz, t = lead.trail, k = t.length - 1;
      if (far < 0) { x -= tx * far; z -= tz * far; }
      while (far > 0 && k >= 0) { var g = Math.hypot(x - t[k][0], z - t[k][1]); if (g > 1e-4) { tx = (x - t[k][0]) / g; tz = (z - t[k][1]) / g; } if (g >= far) { x -= tx * far; z -= tz * far; far = 0; } else { x = t[k][0]; z = t[k][1]; far -= g; k--; } }
      if (far > 0) { x -= tx * far; z -= tz * far; }
      var c = Field.walkable(x, z) ? [x, z] : [lead.x, lead.z], n = [1, 0.6, 0.3]; if (!side) return c;
      for (var j = 0; j < 3; j++) { var q = [c[0] - tz * side * SIDE[0] * n[j], c[1] + tx * side * SIDE[1] * n[j]]; if (Field.walkable(q[0], q[1]) && Field.straight(c, q)) return q; }
      return c;
    }
    function middle(l) { var x = 0, z = 0; l.forEach(function (u) { x += u.x / l.length; z += u.z / l.length; }); return { x: x, z: z }; }

    /* ===== 敵の群れ ===== */
    function spotFor(p, x, z, keep) {                         // 場所の中で、(x, z) に近く、まわりが空いている所。真ん中も調べる（調べないと、小さな岩の上に出て、誰も近づけない）
      for (var r = 0; r < 70; r++) {
        var a = r * 2.4, k = Math.sqrt(r) * 0.42, X = lim(x + Math.cos(a) * k, p[1] - p[3] + 1, p[1] + p[3] - 1), Z = lim(z + Math.sin(a) * k * 0.8, p[2] - p[4], p[2] + p[4]);
        if (keep(X, Z) && [[0, 0], [-0.6, 0], [0.6, 0], [-1.2, 0], [1.2, 0], [0, -0.5], [0, 0.5]].every(function (o) { return free(X + o[0], Z + o[1], X, Z); })) return [X, Z];
      }
      return null;
    }
    var born = 0; function kind() { return TEKI[born++ % TEKI.length]; }      // 敵が2種類以上あれば、順番に出す
    function apart(x, z) { return foes.every(function (f) { return !Atari.up(f) || Math.abs(f.x - x) > 2.8 || Math.abs(f.z - z) > 1.5; }) && team.every(function (u) { return Math.abs(u.x - x) > 1.9 || Math.abs(u.z - z) > 0.8; }); }
    function settle(n) {                                      // n 番目の場所に、群れを1つ置く
      var p = Field.PLACES[n], g = { place: n, x: p[1], z: p[2], foes: [], more: MORE, next: 0 };
      HERD.forEach(function (o) { var q = spotFor(p, p[1] + o[0], p[2] + o[1], apart); if (q) { var f = Atari.born(kind(), q[0], q[1], Math.random() < 0.5 ? -1 : 1); f.ct = Math.random() * 3; g.foes.push(f); foes.push(f); } });
      groups.push(g); return g;
    }
    function vacant() { return Field.PLACES.map(function (_, i) { return i; }).filter(function (i) { return !groups.some(function (g) { return g.place === i; }); }); }

    /* ===== 出来事を知らせる ===== */
    function send(e) { hooks.slice().forEach(function (h) { h(e); }); }
    function tell(u, type, at, o) {
      if (!hooks.length) return; var s = Pose.sockets(u.ch, u.clip.frames[u.frame]), v = s[at] || s.nose || s.hand;
      var e = { type: type, who: u.ch.name, kind: u.name, weapon: s.nose && !s.tip ? 'bike' : u.ch.battle.type, dir: u.d, pos: [u.x + v[0] / 16, v[1] / 16, u.z], angle: s.angle }; for (var k in o || {}) e[k] = o[k]; send(e);
    }
    function news(u, was) {
      var c = u.clip, m = c.marks, o = { power: u.name === 'crit' ? 4 : u.ch.battle.heavy ? 3 : 2 };
      function now(t) { return t !== undefined && was < t && u.ct >= t; }
      if (c.show) { if (now(c.show[0])) tell(u, 'appear', 'tip'); if (now(c.show[1])) tell(u, 'vanish', 'hand'); }
      if (now(m.charge)) tell(u, 'charge', u.ch.ride ? 'back' : 'tip'); if (now(m.shoot)) tell(u, 'shoot', 'tip', o); if (now(m.hit)) tell(u, 'hit', 'tip', o);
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
      if (!u.path) { var q = state === 'fight' && detour(u, g); return q ? { x: q[0], z: q[1], left: gap(u.x, u.z, q[0], q[1]) + gap(q[0], q[1], g.x, g.z) } : { x: g.x, z: g.z, left: gap(u.x, u.z, g.x, g.z) }; }
      /* 道の途中の点が敵の体の中にあると、着けずに足踏みする。横へずらして、体の外を通る */
      var p0 = u.path[0], way = null; if (state === 'fight') { foes.forEach(function (f) { var w = Atari.half(f) + (u.ch.ride ? 1.08 : 0.63), a = p0[0] - f.x; if (!Atari.up(f) || Math.abs(a) >= w || Math.abs(p0[1] - f.z) >= 0.66) return; var X = f.x + (a < 0 ? -w : w); if (Field.walkable(X, p0[1])) u.path[0] = p0 = [X, p0[1]]; }); way = detour(u, { x: p0[0], z: p0[1] }); }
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
    function taken(u, x, z) { return team.some(function (o) { return o !== u && o.spot && Math.abs(o.spot[0] - x) < (o.ch.ride || u.ch.ride ? 1.5 : 1.0) && Math.abs(o.spot[1] - z) < 0.5; }); }
    /* 誰と、どこで戦うか。立てる所を全部並べて、近くて、仲間と重ならない所を選ぶ。
       敵までまっすぐ行けない所は、ほかに無い時だけ選ぶ。外してしまうと、岩ぎわなどの敵に誰も近づけず、戦いが終わらなくなる */
    function choose(u, away) {                                // away は、交代して下がる時
      var best = null, far = u.ch.battle.far, L = live(), jam = u.jam > now; u.plan = rnd(0.7, 1.1);
      /* (x, z) までまっすぐ行く途中に、敵の体があるか。崖ぎわなどで敵に道をふさがれた時、同じ所を選び直して足踏みし続けないようにする */
      function shut(x, z) { return L.some(function (o) { for (var t = 0.15; t <= 1; t += 0.05) if (Math.abs(u.x + (x - u.x) * t - o.x) < Atari.half(o) + 0.5 && Math.abs(u.z + (z - u.z) * t - o.z) < 0.6) return true; return false; }); }
      function offer(f, x, z, side, s, waits) { if (!Field.walkable(x, z) || L.some(function (o) { return o !== f && Math.abs(o.x - x) < Atari.half(o) + (u.ch.ride ? 1.02 : 0.57) && Math.abs(o.z - z) < 0.64; })) return; if (!Field.straight([x, z], [f.x, f.z])) s += 40; if (taken(u, x, z)) { if (!waits) return; s += 6; } s += gap(u.x, u.z, x, z); if (jam && shut(x, z)) s += 14; if (!best || s < best.s) best = { s: s, foe: f, side: side, x: x, z: z, waits: !!waits }; }
      L.forEach(function (f) {
        var on = team.filter(function (o) { return o !== u && o.foe === f; }).length, st = Atari.stand(u.ch, f);
        [-1, 1].forEach(function (side) {
          var turn = ((u.x - f.x) * side < 0 ? 1.5 : 0) + (u.ban === f && u.side === side ? 5 : 0);
          if (far) [4.4, 5.3, 6.2].forEach(function (r) { [0.1, 0.6, -0.5].forEach(function (z) { offer(f, f.x + side * r, f.z + z, side, on * 0.7 + turn); }); });
          else {
            if (!away && !team.some(function (o) { return o !== u && o.foe === f && o.side === side && !o.waits && !o.ch.battle.far; })) offer(f, f.x + side * st, f.z + 0.06, side, on * 1.0 + turn);
            [3.6, 4.4].forEach(function (r) { [0.9, -0.9, 1.7, -1.7].forEach(function (z) { offer(f, f.x + side * r, f.z + z, side, 7 + on * 0.4 + turn, true); }); });      // 空きを待つ所
          }
        });
      });
      u.foe = best && best.foe; u.side = best ? best.side : 1; u.waits = !!(best && best.waits); u.spot = best ? [best.x, best.z] : null; u.off = best ? [best.x - best.foe.x, best.z - best.foe.z] : null; u.ban = null;
    }
    function swing(u) {
      var n = Math.random() < 0.24 && ready(u.ch, 'crit') ? 'crit' : 'attack'; if (!ready(u.ch, n)) return;
      var p = Atari.plan(u.ch, n, dir(u)), q = Atari.seek(u, war.foes, p); if (!q) { u.ban = u.foe; u.foe = null; return; }      // ここからは届かない。別の相手か、別の側を選び直す if (q.turn) { u.d = -u.d; return; }
      if (q.foe.name === 'rise') return; u.fight = Atari.begin(u, n, q.foe, p); set(u, n); lastSwing = now; u.still = 0;
    }
    function battle(u, dt) {
      u.plan -= dt; u.cool -= dt;
      if (!u.foe || !Atari.up(u.foe) || u.waits && u.plan < 0 || u.still > 0.7) { if (u.still > 0.7) { u.ban = u.foe; u.spot = null; u.jam = now + 3; } u.still = 0; choose(u); }
      if (!u.foe) { walk(u, { x: u.x, z: u.z, v: 1 }, dt); return; }
      u.spot = [u.foe.x + u.off[0], u.foe.z + u.off[1]]; var run = u.ch.ride ? 5 : PACE * 1.04, x = u.x, z = u.z, moved = u.name !== 'stand', far = gap(u.x, u.z, u.spot[0], u.spot[1]);
      var there = u.name === 'stand' && far < (u.ch.battle.far ? 0.9 : 0.42); if (!there) { walk(u, { x: u.spot[0], z: u.spot[1], v: run }, dt); u.still = moved && gap(x, z, u.x, u.z) < 0.4 * dt ? u.still + dt : Math.max(0, u.still - dt); if (!Field.walkable(u.spot[0], u.spot[1])) u.foe = null; return; }
      u.ct += dt; u.d = u.foe.x < u.x ? -1 : 1; u.still = 0;
      /* 2回振ったら、待っている近い武器の人と交代する */
      if (u.turns >= 2 && !u.waits && !u.ch.battle.far && u.cool > 0) { u.turns = 0; if (team.some(function (o) { return o.waits; })) { choose(u, true); return; } }
      if (u.waits || u.cool > 0 || now - lastSwing < 0.2) return; if (team.filter(function (o) { return HITS.indexOf(o.name) >= 0 && !o.fight.done; }).length < TURNS) swing(u);
    }
    function act(u, dt) {                                     // 攻撃とひるみ。終わるまで、ほかの事はしない
      var was = u.ct, c = Motion.get(u.ch, u.name, dir(u)); u.ct += dt;
      if (u.name !== 'hurt') { var r = Atari.drive(u.fight, was, u.ct, free); if (r.hit) u.shots.push({ foe: r.hit.foe, hit: r.hit.hit, wait: r.hit.wait, d: u.d, kind: u.name }); }
      show(u); if (u.name !== 'hurt') news(u, was); if (u.ct >= c.dur) { if (u.name !== 'hurt') { u.cool = rnd(0.35, 1.1) + (u.ch.battle.heavy ? 0.3 : 0); u.turns++; } set(u, 'stand'); }
    }
    function land(u, s) {
      if (!Atari.up(s.foe)) return; var dead = Atari.strike(s.foe, s.d, s.hit.power), e = { type: 'struck', who: u.ch.name, kind: s.kind, foe: s.foe, dir: s.d, power: s.hit.power, pos: [s.foe.x - s.d * Atari.half(s.foe), 0.7, s.foe.z], angle: 0 }; send(e);
      if (dead) { downs++; send({ type: 'down', who: u.ch.name, kind: s.kind, foe: s.foe, dir: s.d, power: s.hit.power, pos: [s.foe.x, 0, s.foe.z], angle: 0 }); }
    }
    /* 味方が打たれた。クリティカルの途中と、打たれてすぐは、ひるまない */
    function bitten(f, u) {
      send({ type: 'hurt', who: u.ch.name, kind: 'attack', foe: f, dir: f.d, power: 2, pos: [u.x, 1, u.z], angle: 0 }); if (u.name === 'crit' || u.safe > 0) return;
      if (!ready(u.ch, 'hurt')) return; u.d = f.x < u.x ? -1 : 1; u.fight = null; set(u, 'hurt'); u.safe = 2.2;
    }
    function more() {                                         // 後から出る敵。戦いが始まって少しすると、足元の空いた所から盛り上がる
      if (!war.more || now < war.next) return; war.next = now + rnd(1.6, 3.2); var p = Field.PLACES[war.place], q = spotFor(p, p[1] + rnd(-4.2, 4.2), p[2] + rnd(-2, 2), apart); if (!q) return;
      var f = Atari.born(kind(), q[0], q[1], middle(team).x < q[0] ? -1 : 1, 'rise'); war.foes.push(f); foes.push(f); war.more--; send({ type: 'rise', who: f.ch.name, kind: 'rise', foe: f, dir: f.d, power: 1, pos: [f.x, 0, f.z], angle: 0 });
    }

    /* ===== 隊の流れ ===== */
    function aimAt(x, z) { lead.path = Field.route(lead.x, lead.z, x, z); lead.to = [x, z]; }
    function onward() {                                       // 次に行く所。地図の並びの順に、敵のいる所を探す
      var here = 0, m = middle(team), n = Field.PLACES.length; Field.PLACES.forEach(function (p, i) { var q = Field.PLACES[here]; if (gap(p[1], p[2], m.x, m.z) < gap(q[1], q[2], m.x, m.z)) here = i; });
      for (var k = 1; k <= n; k++) for (var j = 0; j < groups.length; j++) if (groups[j].place === (here + k) % n) { goal = groups[j]; aimAt(groups[j].x, groups[j].z); return; }
    }
    function march(dt) {                                      // 目印を進める。遅れた人がいれば、ゆっくり待つ
      var late = 0; team.forEach(function (u, i) { var s = slot(i, 0); late = Math.max(late, gap(u.x, u.z, s[0], s[1])); });
      var want = lead.path.length ? PACE * lim(1.5 - late * 0.16, 0.45, 1) : 0; lead.v += lim(want - lead.v, -9 * dt, 6 * dt); var len = lead.v * dt;
      while (len > 1e-6 && lead.path.length) {
        var p = lead.path[0], dx = p[0] - lead.x, dz = p[1] - lead.z, far = Math.hypot(dx, dz / DEEP), g = Math.hypot(dx, dz); if (far < 1e-3) { lead.path.shift(); continue; }
        var e = 1 - Math.pow(0.002, dt); lead.tx += (dx / g - lead.tx) * e; lead.tz += (dz / g - lead.tz) * e; var h = Math.hypot(lead.tx, lead.tz) || 1; lead.tx /= h; lead.tz /= h;
        var t = lead.trail[lead.trail.length - 1]; if (!t || Math.hypot(t[0] - lead.x, t[1] - lead.z) > 0.25) lead.trail.push([lead.x, lead.z]); if (lead.trail.length > 60) lead.trail.shift();
        var k = Math.min(1, len / far); lead.x += dx * k; lead.z += dz * k; len -= far * k; if (k === 1) lead.path.shift();
      }
      var going = lead.path.length > 0;
      team.forEach(function (u, i) {
        if (busy(u)) return act(u, dt); u.foe = u.spot = null; var a = going ? 1.1 : 0, s = slot(i, a), l = gap(u.x, u.z, s[0], s[1]);
        walk(u, { x: s[0], z: s[1], keep: going, v: going ? lim(lead.v * (1 + (l - a) * 0.5), lead.v * 0.6, u.ch.ride ? 6.6 : 5.6) : PACE }, dt);
      });
    }
    function advance(dt) {
      now += dt; var m = middle(team);
      if (state === 'fight') {
        more(); team.forEach(function (u) { if (busy(u)) act(u, dt); else battle(u, dt); });
        if (!war.more && !live().length) { state = 'rest'; rest = 1.7; wins++; send({ type: 'clear', who: '', kind: '', dir: 1, power: 1, pos: [m.x, 0, m.z], angle: 0 }); groups.splice(groups.indexOf(war), 1); war.end = now; }
      } else if (state === 'rest') {
        rest -= dt; team.forEach(function (u) { if (busy(u)) act(u, dt); else walk(u, { x: u.x, z: u.z, v: 1 }, dt); });
        if (rest < 0 && !team.some(busy)) {
          var c = team.slice().sort(function (a, b) { return gap(a.x, a.z, m.x, m.z) - gap(b.x, b.z, m.x, m.z); })[0]; lead.x = c.x; lead.z = c.z; lead.trail = []; lead.v = 0; team.forEach(function (u) { u.foe = u.spot = null; u.still = 0; }); war = null; state = 'travel';
          var spare = vacant().sort(function (a, b) { var p = Field.PLACES[a], q = Field.PLACES[b]; return gap(q[1], q[2], m.x, m.z) - gap(p[1], p[2], m.x, m.z); }); settle(spare[0]);
          if (errand) aimAt(errand[0], errand[1]); else onward(); if (draws.length) cells(); if (lead.path.length) { var p = lead.path[0], h = Math.hypot(p[0] - lead.x, p[1] - lead.z) || 1; lead.tx = (p[0] - lead.x) / h; lead.tz = (p[1] - lead.z) / h; }
        }
      } else {
        march(dt); var g = groups.filter(function (g) { return gap(g.x, g.z, m.x, m.z) < SEE; })[0];
        if (g && team.every(function (u) { return ready(u.ch, 'attack'); })) { war = g; state = 'fight'; lead.path = []; war.next = now + rnd(2, 4); team.forEach(function (u) { u.foe = null; u.cool = rnd(0, 0.8); u.plan = 0; }); send({ type: 'fight', who: '', kind: '', dir: 1, power: 1, pos: [g.x, 0, g.z], angle: 0 }); }
        else if (!lead.path.length && lead.v < 0.1) { if (errand) { rest += dt; if (rest > 2.5) { errand = null; rest = 0; onward(); } } else onward(); }
      }
      team.forEach(function (u) { u.safe -= dt; show(u); u.shots = u.shots.filter(function (s) { s.wait -= dt; if (s.wait > 0) return true; land(u, s); return false; }); });
      /* 敵。遠くの群れは止めておく */
      var bites = foes.filter(function (f) { return f.name === 'attack' && f.ct < 0.7; }).length, all = foes.concat(team), W = state === 'fight' ? { heroes: team, may: function () { if (bites >= 2 || now - lastBite < 0.55) return false; bites++; lastBite = now; return true; }, hit: bitten, mine: function (f) { return team.some(function (u) { return u.foe === f && !u.waits && !u.ch.battle.far; }); } } : null;
      foes.concat(team).forEach(function (o) { o.ground = Field.height(o.x, o.z); });
      foes.forEach(function (f) { if (Math.abs(f.x - cam[0]) > 20 || Math.abs(f.z - cam[2]) > 22) return; Atari.live(f, dt, null, function (x, z, x0, z0) { return free(x, z, x0, z0) && Atari.clear(f, all, x, z); }, W && war.foes.indexOf(f) >= 0 ? W : null); });
      foes = foes.filter(function (f) { return !f.gone; }); if (war) war.foes = war.foes.filter(function (f) { return !f.gone; });
    }

    /* ===== 見る場所 ===== 隊の真ん中。戦いの間は、敵も入れた真ん中 */
    var cam = [lead.x, Field.height(lead.x, lead.z) + 1.1, lead.z, 0, 0], at = { x: lead.x, z: lead.z };
    function follow(dt) {
      var m = middle(team), L = live(), tx = m.x, tz = m.z; if (L.length) { var e = middle(L); tx = m.x * 0.6 + e.x * 0.4; tz = m.z * 0.6 + e.z * 0.4; } else if (lead.path.length) { tx += lead.tx * 1.4; tz += lead.tz * 1.0; }
      var k = 1 - Math.pow(state === 'fight' ? 0.22 : 0.06, dt), y = Field.height(m.x, m.z) + 1.1; cam[3] += (tx - cam[3]) * (cam[5] ? k : 1); cam[4] += (tz - cam[4]) * (cam[5] ? k : 1); cam[5] = 1; k = 1 - Math.pow(0.03, dt);
      cam[0] += (cam[3] - cam[0]) * k; cam[2] += (cam[4] - cam[2]) * k; cam[1] += (y - cam[1]) * (1 - Math.pow(0.08, dt)); at.x = cam[0]; at.z = cam[2]; stage.aim(cam[0], cam[1], cam[2]);
    }

    /* ===== 先に作っておく ===== 動き（数字）を作ってから、その絵を置き場に描く。どちらも、画面の合間に少しずつ */
    var todo = [], draws = [], total = 0, first = 1;
    function plans() { todo = []; ['attack', 'hurt', 'crit'].forEach(function (n) { team.forEach(function (u) { todo.push([u.ch, n]); }); }); }
    function cells() {
      draws = []; function add(ch, n) { (ch.left ? ['right', 'left'] : ['right']).forEach(function (d) {      // 左向きは、右向きの絵を裏返して貼る。左向きの髪を別に描く人だけ、両方描く
         draws.push({ ch: ch, name: n, dir: d, i: 0 }); }); }
      /* 使う順に並べる。始めの5つ（FIRST）がそろったら幕を開け、残りは動きながら描く */
      function us(l) { l.forEach(function (n) { team.forEach(function (u) { add(u.ch, n); }); }); } function them(k, l) { l.forEach(function (n) { k.forEach(function (t) { add(t, n); }); }); }
      /* 次の戦いに出る敵（向かっている群れと、後から来る2匹）を先に、ほかの敵は最後に描く。敵の絵は1枚に時間がかかるので、出ない敵を先に描くと、戦いの始まりに間に合わない */
      var near = goal, soon = TEKI.filter(function (t, i) { return !near || near.foes.some(function (f) { return f.ch === t; }) || (i - born % TEKI.length + TEKI.length) % TEKI.length < MORE; }), rest = TEKI.filter(function (t) { return soon.indexOf(t) < 0; });
      us(FIRST); first = draws.length;
      us(BASE.filter(function (n) { return /^walk.>run/.test(n); })); them(soon, ['stand', 'move']); us(['attack']); them(soon, ['attack', 'hurt']); us(['hurt'].concat(BASE.filter(function (n) { return /.>stand0$/.test(n); }))); us(['crit']); them(soon, ['down', 'rise']); them(rest, ['stand', 'move', 'attack', 'hurt', 'down', 'rise']); total = draws.length;
    }
    function bake(ms) {
      var end = performance.now() + ms; while (!api.paused && todo.length && performance.now() < end) { if (!stage.make(todo[0][0], todo[0][1], Math.max(0.1, end - performance.now()))) break; todo.shift(); }
      /* 1つの動きは1人の係がまとめて描くので、係の数だけの動きを、並べて進める */
      for (var j = 0, idle = 0; draws.length && performance.now() < end; j++) {
        var wide = Math.min(Math.max(1, stage.lanes()), draws.length), n = j % wide, d = draws[n]; if (!d.ch.monster && !stage.make(d.ch, d.name, 0.1)) { if (++idle >= wide) return; continue; }
        idle = 0; var c = Motion.get(d.ch, d.name, d.dir); if (!stage.ahead(d.ch, c, d.i)) return; d.i++; if (d.i >= c.frames.length) draws.splice(n, 1);
      }
    }

    /* ===== 毎コマ =====
       1秒に60回より多くは描かない（120回の画面でも60回）。動きのコマも60回分しか無いので、それより多く描いても熱くなるだけ。別の画面へ移っている間は、完全に止める */
    var last = 0, due = 0, asleep = false, list = [];
    function frame(t) {
      if (document.hidden) { asleep = true; return; }
      requestAnimationFrame(frame); if (t < due - 3) return; due = Math.max(due + 1000 / 60, t - 4);
      var g = t - last, dt = Math.min(0.05, g / 1000 || 0); last = t; if (g < 200) stage.pace(g);
      if (api.paused) { bake(10); return; } if (hold > 0) hold -= dt; else advance(dt);
      follow(dt); draw(dt); extra.forEach(function (f) { f(dt); }); bake(4);
    }
    function draw(dt) { list.length = 0; team.forEach(function (u) { list.push(u); }); foes.forEach(function (f) { list.push(f); }); stage.render(list, at, dt); }
    document.addEventListener('visibilitychange', function () { if (document.hidden || !asleep) return; asleep = false; last = performance.now(); due = 0; stage.again(); requestAnimationFrame(frame); });

    var api = {
      paused: false, lead: lead,
      /* 立ちと走りの絵がそろった割合。0〜1。そろうまで待ってから始めると、始めの動きがなめらかになる */
      get drawn() { return lim(1 - (draws.length - (total - first)) / first, 0, 1); }, advance: function (dt) { advance(dt); follow(dt); }, draw: draw, bake: bake,
      get team() { return team; }, get foes() { return foes; },
      /* 画面に出す、今の様子 */
      get info() { var to = lead.to, n = 0, p = Field.PLACES; p.forEach(function (q, i) { var o = p[n], x = war || (to ? { x: to[0], z: to[1] } : lead); if (gap(q[1], q[2], x.x, x.z) < gap(o[1], o[2], x.x, x.z)) n = i; }); return { state: state, place: p[n][0], left: war ? live().length + war.more : 0, wins: wins, downs: downs }; },
      /* 触った所へ、隊で寄り道する。戦いの間は、終わってから行く */
      touch: function (x, y) { var p = stage.pick(x, y); errand = p; rest = state === 'travel' ? 0 : rest; if (state === 'travel') aimAt(p[0], p[1]); return p; },
      swap: function (l) { gather(l); }, time: function (t) { stage.time(t); },
      /* 効果をつなぐ所 */
      on: function (fn) { hooks.push(fn); return function () { hooks = hooks.filter(function (h) { return h !== fn; }); }; },
      each: function (fn) { extra.push(fn); }, screen: stage.screen, freeze: function (sec) { hold = Math.max(hold, sec); }
    };
    gather(nine); [1, 3, 4, 6].slice(0, GROUPS).forEach(settle); onward(); cells(); follow(0); requestAnimationFrame(frame);
    return api;
  }
  return { create: create, warm: warm, BASE: BASE, EARLY: FIRST.concat(BASE.filter(function (n) { return /^walk.>run/.test(n); })) };
})();
