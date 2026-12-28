/* 散歩。1人だけを動かす。触った所へ歩き、遠ければ走る。触っていない間は待機。敵を触ると、打てる所まで歩いて向き合う。
   触ったまま指を動かすと、指の方へ歩き続ける。動きの中身は motion.js、絵は pose.js、描画は stage.js、地形は field.js、当たりと敵の暮らしは atari.js。

   効果（火花、光、飛ぶ矢や弾、揺れ、土ぼこり、音）は、ここには何も無い。別に作る。
   代わりに「今、どこで、何が起きたか」を on(する事) で知らせる。知らせの中身:
     type  appear 武器が出た / vanish 武器が消えた / charge 溜め始め / shoot 放った / hit 振りや拳が一番伸びた瞬間 / off 踏み切り / land 着地 / struck 敵に当たった（foe に敵、pos は当たった所）
     who, kind   誰の、どの動きか          weapon  sword greatsword spear bow gun staff bike（突進）
     pos, dir    場所 [横, 地面からの高さ, 奥行き]（16ドットで1）と、向き（1 右、-1 左）
     angle       武器の角度（上が0、右へ倒すと増える） / power 強さの目安 1 軽い 2 普通 3 重い 4 クリティカル
   当たった瞬間に止めたい時は、効果の側から freeze(秒) を呼ぶ。 */
var Walk = (function () {
  'use strict';
  var FAR = 4.2, DEEP = 0.82;                                  // これより遠ければ走る。奥行きへ進む速さは、縮んで見える分だけ遅くする
  var SHOWS = ['punch', 'kick', 'attack', 'crit', 'leap'];
  var HERD = [[-7, 0.6], [-19, 3], [16, 1.6], [25, -2], [-7, 12]];      // 敵を置く所。歩き始める所からの [横, 奥行き]
  /* 進めるか。歩けない所と段差では止まる */
  function free(x, z, x0, z0) { return Field.walkable(x, z) && Math.abs(Field.height(x, z) - Field.height(x0, z0)) <= 0.36; }
  /* 敵が跳ね回れる、平らで広い所を近くから探す */
  function herd() {
    function open(x, z) { for (var i = -3; i <= 3; i++) for (var j = -1; j <= 1; j++) if (!free(x + i, z + j * 0.8, x, z)) return false; return Math.abs(x - Field.start[0]) > 4 || Math.abs(z - Field.start[1]) > 2; }
    return HERD.map(function (p, n) { for (var r = 0; r < 60; r++) { var a = r * 2.4, k = Math.sqrt(r) * 0.8, x = Field.start[0] + p[0] + Math.cos(a) * k, z = Field.start[1] + p[1] + Math.sin(a) * k; if (open(x, z)) return Atari.born(TEKI[n % TEKI.length], x, z, p[0] < 0 ? 1 : -1); } return null; }).filter(Boolean);
  }

  function create(stage, first) {
    var me = { ch: first, x: Field.start[0], z: Field.start[1], y: 0, d: 1, clip: null, frame: 0, lid: 0 }, hooks = [], extra = [];
    var name = 'stand', ct = 0, blink = 2, path = [], left = 0, want = null, wish = null, hold = 0, plan = [], cam = null, calm = 0, finger = false, foes = herd(), fight = null, shots = [], face = null;
    function dir() { return me.d < 0 ? 'left' : 'right'; }
    function speed(k) { return Motion.speed(k, me.ch); }
    function moving() { return name === 'walk' || name === 'run' || name.indexOf('>') > 0; }

    /* 使う動きを、画面の合間に少しずつ作っておく。よく使う順 */
    function prepare() {
      plan = []; var l = ['stand', 'stand0>walk0', 'walk', 'stand0>run0', 'run']; for (var i = 0; i < 8; i++) l.push('walk' + i + '>stand0', 'run' + i + '>stand0', 'walk' + i + '>run' + i);
      l.concat(SHOWS).forEach(function (n) { plan.push([n, 'right'], [n, 'left']); });
      [['stand', 'right'], ['stand', 'left']].forEach(function (q) { Motion.get(me.ch, q[0], q[1]); });
    }
    function bake(ms) { var end = performance.now() + ms; while (plan.length && performance.now() < end) { if (!Motion.get(me.ch, plan[0][0], plan[0][1], Math.max(0.1, end - performance.now()))) return; plan.shift(); } }

    /* ===== 出来事を知らせる ===== */
    function tell(type, spot, o) {
      if (!hooks.length) return; var s = Pose.sockets(me.ch, me.clip.frames[me.frame]), v = s[spot] || s.nose || s.chest;
      var e = { type: type, who: me.ch.name, kind: name, weapon: s.nose && !s.tip ? 'bike' : me.ch.battle.type, dir: me.d, pos: [me.x + v[0] / 16, v[1] / 16, me.z], angle: s.angle }; for (var k in o || {}) e[k] = o[k]; hooks.slice().forEach(function (h) { h(e); });
    }
    function news(was) {
      var c = me.clip, m = c.marks, heavy = me.ch.battle.heavy, power = name === 'crit' ? 4 : name === 'punch' ? 1 : heavy || name === 'leap' ? 3 : 2;
      function now(t) { return t !== undefined && was < t && ct >= t; }
      if (c.show) { if (now(c.show[0])) tell('appear', 'tip'); if (now(c.show[1])) tell('vanish', 'hand'); }
      ['charge', 'off', 'land', 'shoot'].forEach(function (k) { if (now(m[k])) tell(k, k === 'off' || k === 'land' ? 'foot' : k === 'charge' && me.ch.ride ? 'back' : 'tip', k === 'charge' ? null : { power: power }); });
      ['hit', 'cut', 'cut2', 'smash'].forEach(function (k) { if (now(m[k])) tell('hit', name === 'punch' || name === 'kick' ? 'chest' : 'tip', { power: k.indexOf('cut') === 0 ? 1 : power }); });
    }

    /* ===== 進む ===== */
    function measure() { var s = 0, x = me.x, z = me.z; path.forEach(function (p) { s += Math.hypot(p[0] - x, (p[1] - z) / DEEP); x = p[0]; z = p[1]; }); left = s; }
    function go(x, z) { path = Field.route(me.x, me.z, x, z); measure(); if (left < 0.2) { path = []; left = 0; } }
    function step(len) {
      while (len > 0 && path.length) {
        var p = path[0], dx = p[0] - me.x, dz = p[1] - me.z, far = Math.hypot(dx, dz / DEEP); if (Math.abs(dx) > Math.abs(dz) * 0.12 && Math.abs(dx) > 0.02) me.d = dx < 0 ? -1 : 1;
        if (far <= len) { me.x = p[0]; me.z = p[1]; path.shift(); len -= far; left -= far; } else { me.x += dx * len / far; me.z += dz * len / far; left -= len; len = 0; }
      }
      if (!path.length) left = 0;
    }
    /* 歩いた後、敵を踏んでいたら回り込む。回り込めなければ、元の所で止まる */
    function tread(len, dt) { var x = me.x, z = me.z; step(len); if (!Atari.around(me, foes, dt, free)) { me.x = x; me.z = z; path = []; left = 0; } }
    /* 攻撃を始める。狙う敵がすぐ後ろなら、先に振り向く */
    function begin(n) {
      if (!Motion.get(me.ch, n, dir(), 5)) return; var p = Atari.plan(me.ch, n, dir()), q = Atari.seek(me, foes, p); if (q && q.turn) { me.d = -me.d; return; }
      fight = Atari.begin(me, n, q && q.foe, p); set(n); wish = null; face = null; path = []; left = 0;
    }
    function land(s) { Atari.strike(s.foe, s.hit, s.d); hooks.slice().forEach(function (h) { h({ type: 'struck', who: me.ch.name, kind: s.kind, foe: s.foe, dir: s.d, power: s.hit.power, pos: [s.foe.x - s.d * Atari.half(s.foe), 1.1, s.foe.z], angle: 0 }); }); }
    function set(n) { name = n; ct = 0; }
    function phase() { var g = Motion.info(me.ch, name, dir()).dur; return Math.round(ct / g % 1 * 8) % 8; }

    function advance(dt) {
      blink -= dt; if (blink < 0) blink = 1.8 + Math.random() * 3.6; me.lid = blink < 0.05 ? 1 : blink < 0.11 ? 2 : blink < 0.15 ? 1 : 0;      // 開く → 半分 → 閉じる → 半分
      var was = ct; ct += dt;
      if (name === 'stand') {
        if (wish) begin(wish);
        else if (path.length) { var p = path[0]; if (Math.abs(p[0] - me.x) > 0.1) me.d = p[0] < me.x ? -1 : 1; set('stand0>' + (want === 'walk' || left < FAR ? 'walk0' : 'run0')); } else if (face) { me.d = face.x < me.x ? -1 : 1; face = null; }
      } else if (SHOWS.indexOf(name) >= 0) {
        var c = Motion.get(me.ch, name, dir()), x0 = me.x, r = Atari.drive(fight, was, ct, free); if (cam) cam[0] += (me.x - x0) * 0.6;
        r.hits.forEach(function (h) { shots.push({ foe: h.foe, hit: h.hit, wait: h.wait, d: me.d, kind: name }); }); if (r.skip) ct = r.skip; if (ct >= c.dur) set('stand');
      } else if (name === 'walk' || name === 'run') {
        var v = speed(name); tread(v * dt, dt); if (wish) { path = []; left = 0; }
        if (left <= v * (name === 'run' ? 0.06 : 0.09)) set(name + phase() + '>stand0');
        else if (name === 'walk' && left > FAR + 1 && want !== 'walk') { var n = phase(); set('walk' + n + '>run' + n); }
      } else {
        /* 動き出し・止まり・歩きから走りへのつなぎ */
        var q = name.split('>'), a = /walk|run/.exec(q[0]), b = /walk|run/.exec(q[1]), len = Motion.info(me.ch, name, dir()).dur, u = Math.min(1, ct / len);
        tread(((a ? speed(a[0]) * (1 - u) : 0) + (b ? speed(b[0]) * u : 0)) * dt, dt); if (ct >= len) { set(b ? b[0] : 'stand'); if (b) ct = q[1].slice(-1) / 8 * Motion.info(me.ch, name, dir()).dur; else if (!path.length) path = []; }
      }
      me.clip = Motion.get(me.ch, name, dir()); me.frame = Motion.at(me.clip, me.clip.loop ? ct : Math.min(ct, me.clip.dur - 1e-4)); me.y = (me.clip.frames[me.frame].air || 0) / 16;
      if (SHOWS.indexOf(name) >= 0) news(was);
      shots = shots.filter(function (s) { s.wait -= dt; if (s.wait > 0) return true; land(s); return false; });
      foes.forEach(function (f) { if (f === face) f.wait = Math.max(f.wait, 1); Atari.live(f, dt, me, free); }); Atari.spread(foes, me, dt, free);      // 向かっている敵は、待っていてくれる
    }

    function follow(dt) {
      var y = Field.height(me.x, me.z) + 1.1, k = 1 - Math.pow(0.015, dt), lead = moving() ? me.d * 0.9 : 0; if (!cam) cam = [me.x, y, me.z, 0];
      cam[3] += (lead - cam[3]) * (1 - Math.pow(0.2, dt)); cam[0] += (me.x + cam[3] - cam[0]) * k; cam[1] += (y - cam[1]) * (1 - Math.pow(0.05, dt)); cam[2] += (me.z - cam[2]) * k; stage.aim(cam[0], cam[1], cam[2]);
    }

    /* ===== 毎コマ =====
       何もしていない時は、画面を描く回数を半分にして電池を節約する */
    var last = 0, skip = false;
    function frame(now) {
      requestAnimationFrame(frame); calm = moving() || finger || SHOWS.indexOf(name) >= 0 ? 0 : calm + 1; skip = calm > 120 && !plan.length && !skip; if (skip) return;
      var gap = now - last, dt = Math.min(0.05, gap / 1000 || 0); last = now; if (calm < 100 && gap < 200) stage.pace(gap);
      if (hold > 0) hold -= dt; else advance(dt);
      follow(dt); stage.render(me, dt, foes); extra.forEach(function (f) { f(dt); }); bake(4);
    }
    prepare(); advance(0); follow(0); requestAnimationFrame(frame);

    return {
      me: me, foes: foes,
      /* 行き先を決める。画面の場所で渡す。held は指を付けたまま動かしている時 */
      touch: function (x, y, held) {
        var p = stage.pick(x, y), hit = held ? null : foes.filter(function (f) { var s = stage.screen([f.x, 0, f.z]); return Math.abs(x - s[0]) < f.ch.size.wide / 2 * s[2] && y < s[1] + 4 * s[2] && y > s[1] - f.ch.size.tall * s[2]; }).sort(function (a, b) { return b.z - a.z; })[0];
        finger = !!held; wish = null; face = hit || null;
        if (hit) { var side = me.x < hit.x ? -1 : 1, n = Atari.stand(me.ch, hit); if (!free(hit.x + side * n, hit.z + 0.06, hit.x, hit.z)) side = -side; p = [hit.x + side * n, hit.z + 0.06]; }
        want = held && Math.hypot(p[0] - me.x, p[1] - me.z) < 2.6 ? 'walk' : null; go(p[0], p[1]); return path.length ? path[path.length - 1] : null; },
      release: function () { finger = false; },
      /* その場で動きを見せる。stand walk run は使わない */
      act: function (n) { if (SHOWS.indexOf(name) < 0) wish = n; },
      turn: function () { if (name === 'stand') { me.d = -me.d; face = null; } calm = 0; },
      swap: function (ch) { me.ch = ch; wish = face = fight = null; path = []; left = 0; set('stand'); stage.forget(); prepare(); advance(0); calm = 0; },
      busy: function () { return moving(); },
      time: function (t) { stage.time(t); calm = 0; },
      /* 効果をつなぐ所 */
      on: function (fn) { hooks.push(fn); return function () { hooks = hooks.filter(function (h) { return h !== fn; }); }; },
      each: function (fn) { extra.push(fn); }, screen: stage.screen, freeze: function (sec) { hold = Math.max(hold, sec); }
    };
  }
  return { create: create, SHOWS: SHOWS };
})();
