/* 攻撃が敵に当たる仕組みと、敵の暮らし。野原（walk.js）と検査のページ（kensa.html）が、同じ計算を使う。
   見た目は何も描かない。長さは、書いていなければ 16ドットで1 の単位。

   決まり
     1. 当たる瞬間に、武器・拳・前輪の先が、敵の手前の縁へ BITE ドットだけ入る。そこまで足りない分は、当たる直前に踏み込んで縮める
     2. 突進は、敵の縁で必ず止まる。先に触れたら、敵を押しながら進み、すぐに「ぶつかる」姿勢へ移る。敵を突き抜けない
     3. 打つ人は、奥行きも敵にそろえる（敵より少し手前。手前の物ほど上に重なって見えるので、武器が敵の上に出る）
     4. 当たると、敵は打たれた方へ押される。強いほど長い。歩けない所では止まる */
var Atari = (function () {
  'use strict';
  var BITE = { fist: 4, blade: 10, ram: 3, slam: 9 };         // 食い込むドット数
  var PUSH = [0, 0.25, 0.50, 0.80, 1.20];                     // 強さ 1〜4 で押される長さ
  var LANE = 0.9, SIGHT = 8;                                  // 奥行きがこれ以上ずれた敵は狙わない。矢や弾が届く長さ
  function half(foe) { return foe.ch.size.wide / 32; }
  /* 打つ前に立つ所。体の中心から敵の中心まで */
  function stand(ch, foe) { return half(foe) + (ch.ride ? 1.42 : 0.88); }

  /* その動きが、いつ、どこまで届くか。hits は当たる瞬間の一覧 */
  var plans = {};
  function plan(ch, name, dir) {
    var key = ch.name + '|' + name + '|' + dir; if (plans[key]) return plans[key];
    var b = ch.battle, fist = name === 'punch' || name === 'kick', far = !!b.far && !fist, m = Motion.get(ch, name, dir).marks, ram = !!ch.ride && !fist, own = b[name] || {};
    var hits = (far ? ['shoot'] : ['hit', 'cut', 'cut2', 'smash']).filter(function (k) { return m[k] !== undefined; }).map(function (k) {
      var cut = k.indexOf('cut') === 0, bite = fist ? BITE.fist : ram ? (k === 'smash' || name === 'leap' ? BITE.slam : BITE.ram) : BITE.blade;
      return { t: m[k], mark: k, shot: far, reach: far ? SIGHT : Motion.reachOf(ch, name, dir, k) / 16, bite: bite / 16, power: cut ? 1 : name === 'crit' ? 4 : name === 'punch' ? 1 : b.heavy || name === 'leap' ? 3 : 2, down: !cut && (name === 'crit' || name === 'leap' && !far) };
    }).sort(function (a, c) { return a.t - c.t; });
    var step = far ? 0 : ram ? Motion.dash(ch, name, hits[0].t) : fist && ch.ride ? Motion.dash(ch, name, hits[0].t) + 0.4 : name === 'leap' ? 2.0 : 1.25;      // 当たるまでに進める長さ
    return plans[key] = { hits: hits, ram: ram, far: far, fist: fist, step: step, speed: b.speed, range: hits[0].reach - (far ? 0 : hits[0].bite) + step, dash: own.dash, beside: fist && ch.ride ? 0.5 : 0.06 };
  }
  function forget(ch) { for (var k in plans) if (k.indexOf(ch.name + '|') === 0) delete plans[k]; }

  /* 狙う敵。前にいる一番近い敵。前にいなければ、すぐ後ろの敵（turn が true なら振り向く） */
  function seek(me, foes, p) {
    var best = null; foes.forEach(function (f) {
      var a = (f.x - me.x) * me.d, dist = Math.abs(a), lim = p.range + half(f) + 0.02; if (Math.abs(f.z - me.z) > LANE || Math.abs((f.ground || 0) - (me.ground || 0)) > 0.4) return;
      if (a < 0) lim = Math.min(lim, 3.4); if (dist > lim) return; var s = dist + (a < 0 ? 9 : 0); if (!best || s < best.s) best = { s: s, foe: f, turn: a < 0 };
    });
    return best;
  }

  /* 少しずつ進める。free(x, z, 今の x, 今の z) が false の所では止まる。進めた長さを返す */
  function shift(o, len, d, free) {
    var go = 0; while (len > 1e-6) { var s = Math.min(0.1, len), x = o.x + d * s; len -= s; if (!free(x + d * 0.4, o.z, o.x, o.z)) break; o.x = x; go += s; } return go;
  }

  /* 攻撃を1つ始める。S を覚えておき、終わるまで毎コマ drive に渡す */
  function begin(me, name, foe, p) {
    var S = { me: me, name: name, foe: foe, p: p, i: 0, scale: 1, left: p.step };
    if (foe && p.ram && name === 'leap') { var h = p.hits[0]; S.scale = Math.max(0, Math.min(1, ((foe.x - me.x) * me.d - half(foe) - h.reach + h.bite) / p.step)); }      // 跳んでいる間は車輪が回っていても平気なので、着く所を敵に合わせる
    return S;
  }
  /* 時刻 was から now まで進める。返す物: hits 当たり [{foe, hit, wait 当たるまでの秒}] / skip 飛ばした先の時刻 */
  function drive(S, was, now, free) {
    var me = S.me, f = S.foe, p = S.p, d = me.d, dt = now - was, h = p.hits[S.i], out = { hits: [], skip: 0 }, adv = (Motion.dash(me.ch, S.name, now) - Motion.dash(me.ch, S.name, was)) * S.scale;
    function gap() { return (f.x - me.x) * d - half(f); }      // 自分の中心から、敵の手前の縁まで
    if (!f) { shift(me, adv, d, free); return out; }
    if (h) {
      var k = Math.min(1, dt / Math.max(dt, h.t - was)), z = me.z + (f.z + p.beside - me.z) * k; if (!p.far && free(me.x, z, me.x, me.z)) me.z = z;
    }
    if (p.ram) {
      var q = h || S.last, room = gap() - (q.reach - q.bite);
      if (adv > room) {                                       // 触れた。ここから先は、敵を押した分だけ進む
        shift(me, Math.max(0, room), d, free); S.touch = true; var over = shift(f, adv - Math.max(0, room), d, free); shift(me, over, d, free);
      } else shift(me, adv, d, free);
      if (room < 0) shift(f, Math.min(-room, 4 * dt), d, free);      // 始めから重なっていた時は、押しのける
      if (S.touch && h && !S.i && S.name !== 'leap' && now >= p.dash[1] && now < h.t - 0.03) out.skip = h.t - 0.03;
    } else {
      if (adv) shift(me, Math.min(adv, Math.max(0, h ? gap() - (h.reach - h.bite) : 0)), d, free);
      /* 踏み込み。当たる 0.22秒前から（跳ぶ攻撃は、足が離れてから） */
      if (h && !h.shot) {
        var from = S.name === 'leap' && !S.i ? h.t - 0.34 : Math.max(S.last ? S.last.t : 0, h.t - 0.22), need = gap() - (h.reach - h.bite);
        if (now > from && need > 0) S.left -= shift(me, Math.min(S.left, need * Math.min(1, dt / Math.max(dt, h.t - was))), d, free);
      }
    }
    while (h && was < h.t && now >= h.t) {
      var g = gap(); if (g <= h.reach + 0.03 && g > -2 * half(f)) out.hits.push({ foe: f, hit: h, wait: h.shot ? Math.max(0, g) / p.speed : 0 });
      S.last = h; S.left = 0.8; h = p.hits[++S.i];
    }
    return out;
  }

  /* ===== 敵の暮らし =====
     敵は { ch, x, z, d, home, name, ct, clip, frame, y } 。普段はその場で息をして、時々、近くへ1回跳ねる。人のそばでは跳ねず、人の方を向く。
     自分からは攻撃しない。体力も勝ち負けも無い（動きの attack は作ってあるので、決めたら使える） */
  function born(ch, x, z, d) { var f = { ch: ch, x: x, z: z, y: 0, d: d || -1, home: [x, z], name: 'stand', ct: 0, wait: 2 + Math.random() * 3, slide: 0, sd: 1, lid: 0 }; show(f); return f; }
  function set(f, n) { f.name = n; f.ct = 0; }
  function show(f) { f.clip = Motion.get(f.ch, f.name, f.d < 0 ? 'left' : 'right'); f.frame = Motion.at(f.clip, f.clip.loop ? f.ct : Math.min(f.ct, f.clip.dur - 1e-4)); f.y = (f.clip.frames[f.frame].air || 0) / 16; }
  function strike(f, hit, d) { f.d = -d; f.sd = d; f.slide = PUSH[hit.power]; set(f, hit.down ? 'down' : 'hurt'); show(f); }
  function live(f, dt, me, free) {
    var was = f.ct; f.ct += dt;
    if (f.slide > 0.004) { var s = f.slide * (1 - Math.exp(-9 * dt)); f.slide = shift(f, s, f.sd, free) < s - 1e-6 ? 0 : f.slide - s; }
    var near = me && Math.abs(me.x - f.x) < 4.5 && Math.abs(me.z - f.z) < 1.8;
    if (f.name === 'move') {
      var g = f.clip.go, u = function (t) { t = Math.max(0, Math.min(1, (t - g[0]) / (g[1] - g[0]))); return t; }, k = u(f.ct) - u(was), z = f.z + f.dz * k; shift(f, g[2] * k, f.d, free); if (free(f.x, z, f.x, f.z)) f.z = z;
    }
    if (f.name === 'stand') {
      f.wait -= dt; if (near && Math.abs(me.x - f.x) > 0.8 && f.ct > 0.4) f.d = me.x < f.x ? -1 : 1;
      if (f.wait < 0) { f.wait = 2 + Math.random() * 4; if (!near) { var back = f.home[0] - f.x; f.d = Math.abs(back) > 2 ? (back < 0 ? -1 : 1) : Math.random() < 0.5 ? -1 : 1; f.dz = Math.max(-0.4, Math.min(0.4, f.home[1] - f.z + Math.random() - 0.5)); set(f, 'move'); } }
    } else if (f.ct >= f.clip.dur) set(f, 'stand');
    show(f);
  }
  /* 敵どうしが重なったら、人から遠い方が押しのけられる */
  function spread(foes, me, dt, free) {
    foes.forEach(function (a, i) { foes.slice(i + 1).forEach(function (b) {
      var w = (half(a) + half(b)) * 0.95 - Math.abs(a.x - b.x); if (w <= 0 || Math.abs(a.z - b.z) >= 0.6) return;
      var far = Math.abs(a.x - me.x) > Math.abs(b.x - me.x) ? a : b, near = far === a ? b : a; shift(far, Math.min(w, 8 * dt), far.x < near.x ? -1 : 1, free);
    }); });
  }
  /* 歩いて敵を踏まないよう、敵のまわりを回り込む。進めない時は false */
  function around(me, foes, dt, free) {
    return foes.every(function (f) {
      var u = (me.x - f.x) / (half(f) + (me.ch.ride ? 1.30 : 0.55)); if (Math.abs(u) >= 1) return true; var need = 0.62 * Math.sqrt(1 - u * u), v = me.z - f.z; if (Math.abs(v) >= need) return true;
      var to = f.z + (v < 0 ? -need : need), z = me.z + Math.max(-3 * dt, Math.min(3 * dt, to - me.z)); if (!free(me.x, z, me.x, me.z)) return false; me.z = z; return true;
    });
  }

  /* ===== 検査 =====
     何も無い平らな所で、敵から dist 離れて攻撃し、最後まで進める。奥行きは off だけずらす。
     bite 当たった瞬間に、先が敵の縁へ入ったドット数 / over 体の中心（乗り物は前輪の先）が、敵の縁を越えた最大のドット数 / pass 敵の中心を越えたか */
  function trial(ch, name, dir, foeCh, dist, off) {
    var d = dir === 'left' ? -1 : 1, me = { ch: ch, x: 0, z: 0, y: 0, d: d }, f = { ch: foeCh, x: d * dist, z: off || 0, y: 0, d: -d, home: [0, 0], name: 'stand', ct: 0, wait: 99, slide: 0, sd: d }, free = function () { return true; }, p = plan(ch, name, dir), c = Motion.get(ch, name, dir), q = seek(me, [f], p);
    var S = begin(me, name, q && q.foe, p), ct = 0, wait = [], out = { target: !!q, hits: 0, want: p.hits.length, bites: [], over: -99, pass: false, log: [], jump: 0 }; show(f);
    while (ct < c.dur) {
      var was = ct, x = me.x; ct = Math.min(c.dur, ct + 1 / 60); var r = drive(S, was, ct, free); if (r.skip) ct = r.skip; out.jump = Math.max(out.jump, Math.abs(me.x - x) * 16);
      r.hits.forEach(function (h) { out.hits++; if (!h.hit.shot) out.bites.push((h.hit.reach - (f.x - me.x) * d + half(f)) * 16); wait.push(h); });
      wait = wait.filter(function (h) { h.wait -= 1 / 60; if (h.wait > 0) return true; strike(h.foe, h.hit, d); return false; });
      live(f, 1 / 60, null, free);
      var i = Motion.at(c, Math.min(ct, c.dur - 1e-4)), s = Pose.sockets(ch, c.frames[i]), nose = p.ram ? s.nose[0] * d : 0, e = nose - ((f.x - me.x) * d - half(f)) * 16; out.over = Math.max(out.over, e); if ((f.x - me.x) * d <= 0) out.pass = true;
      out.log.push({ t: ct, x: me.x, z: me.z, clip: c, i: i, fx: f.x, fz: f.z, fclip: f.clip, fi: f.frame });
    }
    return out;
  }
  return { BITE: BITE, PUSH: PUSH, half: half, stand: stand, plan: plan, forget: forget, seek: seek, begin: begin, drive: drive, born: born, strike: strike, live: live, spread: spread, around: around, trial: trial };
})();