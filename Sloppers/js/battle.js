/* 旅と戦いの流れ。誰が、いつ、どの動きを、どこでするかだけを決める。
   8人は横へ進み続ける: 歩く → 走る → 敵を見つける → 左右から囲んで戦う → 倒す → 集まってまた歩く。
   動きの中身は motion.js、絵は pose.js、描画は stage.js。体力の計算は持たず、決めた回数だけ当てたら敵が倒れる。

   効果（火花、光、飛ぶ矢や弾、揺れ、止め、寄り、音）は、ここには何も無い。別に作る。
   代わりに「今、どこで、何が起きたか」を on(する事) で知らせる。知らせの中身:
     type  appear 武器が出た / vanish 武器が消えた / charge 溜め始め / shoot 放った・撃った・振った / hit 敵に当たった
           hurt 味方が当てられた / off 踏み切り / land 着地 / down 敵が倒れた
     who, kind   誰の、どの動きか          weapon  sword greatsword spear bow gun staff none
     pos, dir    場所 [横, 高さ, 奥行き]（舞台の単位。16ドットで1）と、向き（1 右、-1 左）
     angle       武器の角度（上が0、右へ倒すと増える）
     power       強さの目安 1 軽い / 2 普通 / 3 重い / 4 クリティカル
     to, sec     shoot の時だけ。的の場所と、届くまでの秒数。飛ぶ物はこの2つに合わせて描く
   当たった瞬間に全員を止めたい時は、効果の側から freeze(秒) を呼ぶ。 */
var Battle = (function () {
  'use strict';
  var SPEED = { walk: Motion.speed('walk'), run: Motion.speed('run') };
  var KINDS = ['punch', 'attack', 'kick', 'leap', 'crit'];      // 8人で順に回すので、40回で全員が全部を1度ずつ使う
  /* 1人ずつの奥行き、敵のどちら側に立つか（-1 手前側に残る、1 向こうへ回る）、敵からの距離。追い越しても重ならないように分ける */
  var SEAT = [[0.4, -1, 3.0], [1.2, 1, 3.2], [1.9, -1, 4.7], [-0.6, 1, 5.0], [-0.4, -1, 6.6], [2.0, 1, 6.7], [1.2, -1, 5.7], [0.4, 1, 5.8]];
  var GAP = 1.25;                                                // 並んで歩く時の間
  var HITS = 11;                                                // この回数だけ動いたら、敵が倒れる
  function create(party, foe) {
    party = party.slice(0, SEAT.length);                      // 舞台に立つのは先頭の8人まで。9人目からは「動きを見る」だけに出る
    /* cam は見る場所。目標へ少しずつ近づける。way は進む向き（1 が右） */
    var B = { list: [], auto: true, way: 1, cam: { x: 0 } };
    var hold = 0, wait = 1.2, turn = 0, seed = 7, later = [], due = 0, hooks = [];
    var phase = 'march', left = 0, fights = 0, lock = false, settled = false;
    function rnd() { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }

    function actor(ch, x, z, d) {
      var a = { ch: ch, x: x, z: z, px: x, home: x, y: 0, d: d, look: d, q: [], ct: rnd() * 2, name: 'stand', blink: 1 + rnd() * 3, lid: 0 };
      B.list.push(a); return a;
    }
    var F = actor(foe, 60, 0.55, -1); F.alive = false; F.here = false;
    var P = party.map(function (c, i) { return actor(c, 2.4 - i * GAP, SEAT[i][0], 1); });
    B.foe = F; B.party = P;
    function dirOf(d) { return d < 0 ? 'left' : 'right'; }
    function rest(a) { return a.ch.monster ? a.down ? 'down' : 'ready' : 'stand'; }

    /* ===== 出来事を知らせる ===== */
    B.on = function (fn) { hooks.push(fn); return function () { hooks = hooks.filter(function (h) { return h !== fn; }); }; };
    B.freeze = function (sec) { hold = Math.max(hold, sec); };
    /* 今のコマの、武器の先などの場所を、舞台の中の場所に直す。跳んでいる高さは sockets の側に入っている */
    function spot(a, name) { var s = Pose.sockets(a.ch, a.clip.frames[a.frame]), v = s[name] || s.chest; return { pos: [a.x + v[0] / 16, v[1] / 16, a.z], angle: s.angle }; }
    function body(a) { return [a.x, a.ch.monster ? 1.2 : 1.1, a.z]; }
    function tell(type, a, o) {
      if (!hooks.length) return;
      var e = { type: type, who: a.ch.name, kind: a.name, weapon: a.ch.battle && a.ch.battle.type || 'none', dir: a.look, pos: [a.x, a.y, a.z] };
      for (var k in o || {}) e[k] = o[k]; hooks.slice().forEach(function (h) { h(e); });
    }
    /* ===== 動きを並べる =====
       o: d 向き / sec 続ける秒数 / skip 途中から始める秒 / at {印: する事} / to,z 行き先 / span 移動する時間 [始め, 終わり] / on 始めにする事 */
    function push(a, name, o) { o = o || {}; o.name = name; o.d = o.d || a.d; if (o.to !== undefined) a.px = o.to; a.q.push(o); }
    function info(a, name, d) { return Motion.info(a.ch, name, dirOf(d || a.d)); }
    function clear(a) { a.q = []; a.go = null; a.ct = 0; a.y = 0; a.px = a.x; }
    function face(a, d) { push(a, rest(a), { d: d, sec: 0.05, on: function () { a.d = d; } }); }

    /* 決まった場所まで歩く・走る。動き出しと止まりも、足の運びに合わせて少しずつ進む */
    function travel(a, to, z, kind) {
      var gap = to - a.px, d = gap < 0 ? -1 : 1, far = Math.abs(gap), v = SPEED[kind], T = info(a, kind, d).dur, ease = kind === 'run' ? 0.12 : 0.18;
      if (far < 0.12) return;
      if (far < v * ease * 1.6 && kind === 'run') { travel(a, to, z, 'walk'); return; }
      var sec = Math.max(0.05, (far - v * ease) / v), step = Math.min(far * 0.4, v * ease / 2), ph = Math.round((sec / T) % 1 * 8) % 8;
      push(a, 'stand0>' + kind + '0', { d: d, to: a.px + d * step, on: function () { a.d = d; } });
      push(a, kind, { d: d, sec: sec, to: to - d * step, z: z });
      push(a, kind + ph + '>stand0', { d: d, to: to });
    }
    /* 歩きから走りへ、止まらずに移る。legs は [動き, 秒] の並び。進む長さを返す */
    function chain(a, d, legs) {
      var from = a.px, k = legs[0][0], ph = 0;
      push(a, 'stand0>' + k + '0', { d: d, to: a.px + d * SPEED[k] * 0.07, on: function () { a.d = d; } });
      legs.forEach(function (leg, i) {
        k = leg[0]; var T = info(a, k, d).dur, skip = ph * T / 8, n = Math.max(1, Math.round((skip + leg[1]) * 8 / T) - ph), sec = n * T / 8, next = legs[i + 1];
        push(a, k, { d: d, sec: sec, skip: skip, to: a.px + d * SPEED[k] * sec }); ph = (ph + n) % 8;
        if (next) push(a, k + ph + '>' + next[0] + ph, { d: d, to: a.px + d * (SPEED[k] + SPEED[next[0]]) / 2 * 0.12 });
        else push(a, k + ph + '>stand0', { d: d, to: a.px + d * SPEED[k] * 0.06 });
      });
      return Math.abs(a.px - from);
    }

    /* ===== 攻撃 ===== */
    function hurt(from, power, last) {
      var back = F.home > from.x ? 1 : -1, big = power > 3, at = body(F); at[0] -= back * 0.7;
      tell('hit', from, { pos: at, dir: back, power: power });
      clear(F); F.x = F.px = F.home;
      if (last) { fell(); return; }
      push(F, 'hurt', { to: F.home + back * (big ? 0.6 : 0.3), span: [0, 0.12] });
      push(F, 'ready', { sec: 0.16, to: F.home });
    }
    /* 味方が当てられた時。押されるだけ */
    function bump(a, d) {
      tell('hurt', a, { pos: body(a), dir: d, power: 2 }); if (a.q.length) return;
      push(a, 'stand', { sec: 0.1, to: a.x + d * 0.45 }); push(a, 'stand', { sec: 0.3, to: a.x });
    }
    function strike(a, power, last) { return function () { hurt(a, power, last && a.last); }; }
    /* 離れた所から放つ。届くまでの秒数だけ待ってから、敵がのけぞる */
    function shoot(a, power) {
      return function () {
        var s = spot(a, 'tip'), to = body(F), sec = Math.abs(to[0] - s.pos[0]) / a.ch.battle.speed, last = a.last;
        tell('shoot', a, { pos: s.pos, angle: s.angle, to: to, sec: sec, power: power });
        later.push([sec, function () { if (F.alive) hurt(a, power, last); }]);
      };
    }
    function fell() { tell('down', F, { pos: body(F), power: 4 }); clear(F); F.alive = false; F.down = true; push(F, 'down', { on: function () { F.down = true; } }); phase = 'won'; wait = 1.1; }
    /* その mark の瞬間に、武器・拳・足の先が相手に半歩ぶん入る所。攻撃する時に立つ場所 */
    function reach(a, kind, mark, d) { return F.home - d * (1.25 + Motion.reachOf(a.ch, kind, dirOf(d), mark) / 16); }
    /* 前へ出て、当てて、走って元の場所へ戻る。離れて攻撃する人は、その場から放つ */
    function act(a, kind, last) {
      var d = F.home > a.px ? 1 : -1, c = info(a, kind, d), m = c.marks, own = a.ch.battle, heavy = own.heavy, at, from, span, does = {}, k;
      a.last = last; lock = true;
      if (own.far && m.shoot) {
        var gap = Math.abs(F.home - a.px); at = from = gap < 4 || gap > 7.4 ? F.home - d * 5.4 : a.px;
        does.shoot = shoot(a, kind === 'crit' ? 4 : kind === 'leap' ? 3 : 2);
      } else if (kind === 'crit') {
        var first = m.cut ? 'cut' : 'smash'; at = (reach(a, kind, first, d) + reach(a, kind, 'smash', d)) / 2; from = at - d * 1.1; span = [m[first] - 0.12, m[first]];
        does.cut = strike(a, heavy ? 3 : 1); does.cut2 = strike(a, 1); does.smash = strike(a, 4, true);
      } else {
        at = reach(a, kind, 'hit', d); from = at - d * (kind === 'leap' ? 2 : kind === 'attack' ? 0.35 : 0.25); span = kind === 'leap' ? [m.off, m.hit] : [m.hit - 0.07, m.hit];
        does.hit = strike(a, kind === 'punch' ? 1 : heavy || kind === 'leap' ? 3 : 2, true);
      }
      ['charge', 'off', 'land'].forEach(function (n) { if (m[n] !== undefined) does[n] = function () { tell(n, a, n === 'charge' ? spot(a, 'tip') : { power: heavy ? 3 : 2 }); }; });
      for (k in does) if (m[k] === undefined) delete does[k];
      if ((from - a.px) * d < 0 && !(own.far && m.shoot)) from = a.px;      // もう十分近ければ、下がらずにその場から始める
      if (!F.q.length) F.d = -d;                              // 敵は、来る人の方を向く
      travel(a, from, own.far && m.shoot ? a.z : F.z + 0.12 + (a.slot === undefined ? 0 : (a.slot - F.z) * 0.45), 'run');
      push(a, kind, { d: d, to: at, span: span, at: does });
      push(a, 'stand', { d: d, sec: 0.12, on: function () { lock = false; } });
      travel(a, a.home, a.slot, 'run'); face(a, d);
    }
    function foeAct(t) {
      var d = t.x > F.x ? 1 : -1, c = info(F, 'attack', d), near = t.x - d * 2.35; if ((near - F.x) * d < 0) near = F.x;
      lock = true; F.d = d;
      push(F, 'walk', { d: d, sec: 0.5, to: F.x + (near - F.x) * 0.5, z: t.z - 0.1 });
      push(F, 'attack', { d: d, to: near, span: [0.44, c.marks.hit], at: { hit: function () { bump(t, d); } } });
      push(F, 'walk', { d: d, sec: 0.55, to: F.home, z: 0.55 });
      push(F, 'ready', { d: d, sec: 0.05, on: function () { lock = false; } });
    }

    /* ===== 流れ ===== */
    function front() { return P.reduce(function (m, a) { return Math.max(m, a.px * B.way); }, -1e9) * B.way; }
    function middle() { return P.reduce(function (s, a) { return s + a.x; }, 0) / P.length; }
    function calmDown() { later = []; lock = false; }
    /* 並んで歩き、途中から走る。敵は、走り終わる所の少し先に置く */
    function march() {
      var go = 0, head = front();
      P.forEach(function (a, i) { push(a, 'stand', { sec: 0.03 + i * 0.11 }); go = chain(a, B.way, [['walk', 2.6], ['run', 2.1]]); });
      place(head + B.way * (go + 4.4)); phase = 'spread';
    }
    function place(x) { clear(F); F.x = F.px = F.home = x; F.z = 0.55; F.d = -B.way; F.alive = true; F.here = true; F.down = false; left = HITS; }
    /* 4人は手前に残り、4人は敵の向こうへ回り込む。近くで戦う人ほど敵の近くに立つ */
    function spread() {
      P.forEach(function (a, i) {
        var s = SEAT[i][1] * B.way; a.home = F.home + s * SEAT[i][2]; a.slot = SEAT[i][0];
        travel(a, a.home, a.slot, 'run'); face(a, -s);
      });
      phase = 'fight'; wait = 0.2; settled = false;
    }
    function fight() {
      if (!settled) { if (!still()) return; settled = true; }      // 全員が立つ場所に着いてから始める
      if (lock || F.q.length) return;
      if (turn % 5 === 3 && !B.foeDone) {
        var free = P.filter(function (a) { return !a.q.length; }); if (!free.length) return;
        B.foeDone = true; foeAct(free[Math.floor(rnd() * free.length)]); wait = 0.3; return;
      }
      var a = P[turn % P.length]; if (a.q.length) return;
      B.foeDone = false; left--;
      act(a, left <= 0 ? 'crit' : KINDS[turn % KINDS.length], left <= 0); turn++; wait = 0.25;
    }
    /* 倒した後。先頭の順に並び直す。2回戦うごとに、進む向きを変える */
    function gather() {
      fights++; if (fights % 2 === 0) B.way = -B.way; line(F.home + B.way * 7.5);
    }
    function line(x) { P.forEach(function (a, i) { travel(a, x - B.way * i * GAP, SEAT[i][0], 'run'); face(a, B.way); }); phase = 'march'; wait = 0.4; }
    function still() { return !later.length && P.every(function (a) { return !a.q.length; }); }
    function direct(dt) {
      wait -= dt; if (wait > 0) return;
      if (phase === 'fight') { fight(); return; }
      if (!still()) return;
      if (phase === 'march') march(); else if (phase === 'spread') spread(); else if (phase === 'won') gather();
    }

    /* ===== 画面の操作 ===== */
    /* 待機・歩く・走るは全員。攻撃は選んでいる1人だけ */
    B.act = function (name, i) {
      calmDown(); P.forEach(clear); B.roam = null;
      if (name === 'stand') { phase = 'rest'; return; }
      if (name === 'walk' || name === 'run') { B.roam = name; phase = 'rest'; P.forEach(function (a, k) { push(a, 'stand', { d: B.way, sec: 0.03 + k * 0.11 }); chain(a, B.way, [[name, 600]]); }); return; }
      var a = P[i]; if (!a) return;
      if (phase !== 'fight' || !F.alive) P.forEach(function (q) { q.home = q.x; q.slot = q.z; });
      P.forEach(function (q) { if (q !== a && Math.abs(q.home - q.x) > 0.3) { travel(q, q.home, q.slot, 'run'); face(q, F.home > q.home ? 1 : -1); } });      // 走っている途中だった人は、元の場所へ
      if (F.alive && Math.abs(F.home - a.x) < 9) { clear(F); F.x = F.px = F.home; F.z = 0.55; }
      else {                                                  // 近くに敵がいなければ、画面の外から歩いて来させる
        place(a.x + a.d * 5); F.d = -a.d; F.x = F.px = F.home + a.d * 8; push(F, 'walk', { d: -a.d, sec: 1.6, to: F.home }); push(a, 'stand', { sec: 1.5 });
      }
      act(a, name, false);
    };
    /* 戦っている時は敵の反対側へ回り、進んでいる時は向きを変える */
    B.swap = function () {
      var roam = B.roam; B.way = -B.way;
      if (roam) { B.act(roam); return; }
      if (F.alive && Math.abs(F.home - middle()) < 9) {
        calmDown(); clear(F); F.x = F.px = F.home; F.z = 0.55;
        P.forEach(function (a, i) { clear(a); a.home = 2 * F.home - (phase === 'fight' && B.auto ? a.home : a.x); a.slot = SEAT[i][0]; travel(a, a.home, a.slot, 'run'); face(a, a.home < F.home ? 1 : -1); });
        wait = 0.4; return;
      }
      calmDown(); P.forEach(clear); F.alive = false; F.here = F.down; line(middle() + B.way * 2.6);
    };
    B.setAuto = function (v) {
      B.auto = v; if (!v) return;
      calmDown(); B.roam = null; P.forEach(clear); wait = 0.3;
      if (F.alive && Math.abs(F.home - middle()) < 9) { clear(F); F.x = F.px = F.home; left = HITS; phase = 'spread'; } else { F.alive = false; F.here = F.down; line(middle() + B.way * 2.6); }
    };

    /* 1人を t 秒進める */
    function advance(a, t) {
      a.blink -= t; if (a.blink < 0) a.blink = 1.8 + rnd() * 3.6;
      a.lid = a.blink < 0.05 ? 1 : a.blink < 0.11 ? 2 : a.blink < 0.15 ? 1 : 0;                  // 開く → 半分 → 閉じる → 半分
      for (var guard = 0; guard < 4; guard++) {
        var s = a.q[0], c;
        if (s && !s.sure) {                                  // これから使う動きが出来るまでは、今の姿勢を続ける
          if (a.q.every(function (q) { return Motion.get(a.ch, q.name, dirOf(q.d), Math.max(0.1, due - performance.now())); })) a.q.forEach(function (q) { q.sure = true; }); else s = null;
        }
        if (!s) {
          a.name = rest(a); a.look = a.d; a.y = 0; a.ct += t; c = Motion.get(a.ch, a.name, dirOf(a.d));
          a.clip = c; a.frame = Motion.at(c, a.ct); return;
        }
        if (a.go !== s) { a.go = s; a.ct = 0; a.from = [a.x, a.z]; s.done = {}; if (s.on) s.on(); }
        a.look = s.d; a.name = s.name; c = Motion.get(a.ch, s.name, dirOf(s.d));
        var end = s.sec === undefined ? c.dur : s.sec, was = a.ct, span = s.span || [0, end]; a.ct = Math.min(end, was + t);
        var u = Math.max(0, Math.min(1, (a.ct - span[0]) / Math.max(0.001, span[1] - span[0])));
        if (s.to !== undefined) a.x = a.from[0] + (s.to - a.from[0]) * u;
        if (s.z !== undefined) a.z = a.from[1] + (s.z - a.from[1]) * u;
        a.clip = c; a.frame = Motion.at(c, c.loop ? a.ct + (s.skip || 0) : Math.min(a.ct, c.dur - 1e-4)); a.y = (c.frames[a.frame].air || 0) / 16;
        if (c.show) { if (was < c.show[0] && a.ct >= c.show[0]) tell('appear', a, spot(a, 'tip')); if (was < c.show[1] && a.ct >= c.show[1]) tell('vanish', a, spot(a, 'hand')); }
        for (var m in s.at || {}) if (!s.done[m] && a.ct >= c.marks[m]) { s.done[m] = 1; s.at[m](); }
        if (a.go !== s || a.ct < end - 1e-6) return;
        t = Math.max(0, was + t - end); a.q.shift(); a.go = null; a.ct = 0;
        if (t <= 0) t = 1e-4;
      }
    }

    B.step = function (dt) {
      due = performance.now() + 8;
      var near = F.alive && Math.abs(F.home - middle()) < 5.4;
      B.cam.x += ((near ? F.home : middle() + B.way * 1.2) - B.cam.x) * (1 - Math.pow(0.02, dt));
      if (hold > 0) { hold -= dt; return; }                   // 効果の側から頼まれた時だけ、全員を止める
      var ready = later.filter(function (q) { q[0] -= dt; return q[0] <= 0; }); later = later.filter(function (q) { return q[0] > 0; }); ready.forEach(function (q) { q[1](); });
      B.list.forEach(function (a) { advance(a, dt); });
      if (B.auto) direct(dt);
    };
    B.phase = function () { return phase; };
    /* 先に作っておく動き。よく使う順 */
    B.plan = [];
    ['stand', 'stand0>walk0', 'walk', 'run', 'stand0>run0', 'punch', 'attack', 'kick', 'leap', 'crit'].forEach(function (n) { ['right', 'left'].forEach(function (d) { P.forEach(function (a) { B.plan.push([a.ch, n, d]); }); }); });
    B.step(0); B.cam.x = middle() + 1.2;
    return B;
  }
  return { create: create };
})();
