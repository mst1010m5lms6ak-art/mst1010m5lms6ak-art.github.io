/* 攻撃が敵に当たる仕組みと、敵の暮らし。野原（walk.js）と検査のページ（kensa.html）が、同じ計算を使う。
   見た目は何も描かない。長さは、書いていなければ 16ドットで1 の単位。

   決まり
     1. 当たる瞬間に、武器・拳・前輪の先が、敵の手前の縁へ BITE ドットだけ入る。そこまで足りない分は、当たる直前に踏み込んで縮める
     2. 突進は、敵の縁で必ず止まる。触れたら、そこから先へは進まず、すぐに「ぶつかる」姿勢へ移る。敵を突き抜けない
     3. 打つ人は、奥行きも敵にそろえる（敵より少し手前。手前の物ほど上に重なって見えるので、武器が敵の上に出る）
     4. 攻撃で敵の居場所を動かさない。押さない、飛ばさない、押しのけない。当たった敵は、その場で形だけがへこんで戻る。
        敵の x と z を書き換えてよいのは、敵が自分ではう時（live の move）だけ。始めから重なっていたら、打つ人の方が下がる */
var Atari = (function () {
  'use strict';
  var BITE = { fist: 4, blade: 10, ram: 2 };         // 食い込むドット数
  var LANE = 0.9, SIGHT = 8;                                  // 奥行きがこれ以上ずれた敵は狙わない。矢や弾が届く長さ
  function half(foe) { return foe.ch.size.wide / 32; }
  /* 打つ前に立つ所。体の中心から敵の中心まで */
  function stand(ch, foe) { return half(foe) + (ch.ride ? 1.42 : 0.88); }

  /* その動きが、いつ、どこまで届くか。1つの動きで当たるのは1回だけ */
  var plans = {};
  function plan(ch, name, dir) {
    var key = ch.name + '|' + name + '|' + dir; if (plans[key]) return plans[key];
    var b = ch.battle, fist = name === 'punch' || name === 'kick', far = !!b.far && !fist, m = Motion.get(ch, name, dir).marks, ram = !!ch.ride && !fist, own = b[name] || {};
    var k = far ? 'shoot' : 'hit', reach = far ? SIGHT : Motion.reachOf(ch, name, dir, k) / 16;
    var hit = { t: m[k], mark: k, shot: far, reach: reach, bite: (fist ? BITE.fist : ram ? BITE.ram : BITE.blade) / 16, power: name === 'crit' ? 4 : name === 'punch' ? 1 : b.heavy ? 3 : 2 };
    var step = far ? 0 : ram ? Motion.dash(ch, name, hit.t) : fist && ch.ride ? Motion.dash(ch, name, hit.t) + 0.4 : 1.25;      // 当たるまでに進める長さ
    return plans[key] = { hit: hit, ram: ram, far: far, fist: fist, step: step, speed: b.speed, range: hit.reach - (far ? 0 : hit.bite) + step, dash: own.dash, beside: fist && ch.ride ? 0.5 : 0.06 };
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
  function begin(me, name, foe, p) { return { me: me, name: name, foe: foe, p: p, done: false, left: p.step }; }
  /* 時刻 was から now まで進める。動かすのは打つ人だけ。敵は1ドットも動かさない。
     返す物: hit 当たり { foe, hit, wait 当たるまでの秒 }（無ければ null） / skip 飛ばした先の時刻 */
  function drive(S, was, now, free) {
    var me = S.me, f = S.foe, p = S.p, h = p.hit, d = me.d, dt = now - was, out = { hit: null, skip: 0 }, adv = Motion.dash(me.ch, S.name, now) - Motion.dash(me.ch, S.name, was);
    if (!f) { if (adv) shift(me, adv, d, free); return out; }
    var gap = (f.x - me.x) * d - half(f), room = gap - (h.reach - h.bite);      // gap 自分の中心から敵の手前の縁まで。room あと何歩進んでよいか
    if (!S.done && !p.far) { var z = me.z + (f.z + p.beside - me.z) * Math.min(1, dt / Math.max(dt, h.t - was)); if (free(me.x, z, me.x, me.z)) me.z = z; }
    if (room < 0 && !p.far && !S.done) shift(me, Math.min(-room, (p.ram ? 4 : 2) * dt), -d, free);      // 近すぎたら、構えている間に自分が下がる
    if (adv) { if (adv > room && p.ram) S.touch = true; shift(me, Math.min(adv, Math.max(0, room)), d, free); }
    if (p.ram) { if (S.touch && !S.done && now >= p.dash[1] && now < h.t - 0.03) out.skip = h.t - 0.03; }
    else if (!S.done && !h.shot && now > h.t - 0.22 && room > 0) S.left -= shift(me, Math.min(S.left, room * Math.min(1, dt / Math.max(dt, h.t - was))), d, free);      // 踏み込み。当たる 0.22秒前から
    if (was < h.t && now >= h.t) {
      S.done = true; var g = (f.x - me.x) * d - half(f); if (g <= h.reach + 0.03 && g > -2 * half(f)) out.hit = { foe: f, hit: h, wait: h.shot ? Math.max(0, g) / p.speed : 0 };
    }
    return out;
  }

  /* ===== 敵の暮らし =====
     敵は { ch, x, z, d, home, name, ct, clip, frame } 。普段はその場で息をして、時々、近くへ少しはう。人のそばでは動かず、人の方を向く。
     動きは4つだけ。自分からは攻撃しない。体力も勝ち負けも無い（動きの attack は作ってあるので、決めたら使える） */
  function born(ch, x, z, d) { var f = { ch: ch, x: x, z: z, y: 0, d: d || -1, home: [x, z], name: 'stand', ct: 0, wait: 2 + Math.random() * 3 }; show(f); return f; }
  function set(f, n) { f.name = n; f.ct = 0; }
  function show(f) { f.clip = Motion.get(f.ch, f.name, f.d < 0 ? 'left' : 'right'); f.frame = Motion.at(f.clip, f.clip.loop ? f.ct : Math.min(f.ct, f.clip.dur - 1e-4)); f.y = (f.clip.frames[f.frame].air || 0) / 16; }
  function strike(f, d) { f.d = -d; set(f, 'hurt'); show(f); }                 // 当たった。居場所は変えない
  /* free(x, z, 今の x, 今の z) は、地形と、ほかの敵・人をよける。ふさがっていたら、その場で止まる */
  function live(f, dt, me, free) {
    var was = f.ct; f.ct += dt;
    var near = me && Math.abs(me.x - f.x) < 4.5 && Math.abs(me.z - f.z) < 1.8;
    if (f.name === 'move') {
      var k = Motion.crawl(f.clip.go, f.ct)[0] - Motion.crawl(f.clip.go, was)[0], z = f.z + f.dz * k; if (k > 0) { shift(f, f.clip.go.far * k, f.d, free); if (free(f.x, z, f.x, f.z)) f.z = z; }
    }
    if (f.name === 'stand') {
      f.wait -= dt; if (near && Math.abs(me.x - f.x) > 0.8 && f.ct > 0.4) f.d = me.x < f.x ? -1 : 1;
      if (f.wait < 0) { f.wait = 2 + Math.random() * 4; if (!near) { var back = f.home[0] - f.x; f.d = Math.abs(back) > 2 ? (back < 0 ? -1 : 1) : Math.random() < 0.5 ? -1 : 1; f.dz = Math.max(-0.4, Math.min(0.4, f.home[1] - f.z + Math.random() - 0.5)); set(f, 'move'); } }
    } else if (f.ct >= f.clip.dur) set(f, 'stand');
    show(f);
  }
  /* ほかの敵や人と重なる方へは進ませない。離れる方へは、いつでも進める */
  function clear(f, others, x, z) {
    return others.every(function (o) { if (o === f) return true; var w = half(f) + (o.ch.monster ? half(o) : o.ch.ride ? 1.3 : 0.5), a = Math.abs(x - o.x); return a >= w || Math.abs(z - o.z) >= 0.6 || a >= Math.abs(f.x - o.x) && Math.abs(z - o.z) >= Math.abs(f.z - o.z); });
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
     bite 当たった瞬間に、先が敵の縁へ入ったドット数 / over 体の中心（乗り物は前輪の先）が、敵の縁を越えた最大のドット数 / pass 敵の中心を越えたか / moved 敵の居場所が動いたドット数（いつも 0） / up 敵が浮いた高さ（いつも 0） */
  function trial(ch, name, dir, foeCh, dist, off) {
    var d = dir === 'left' ? -1 : 1, me = { ch: ch, x: 0, z: 0, y: 0, d: d }, f = { ch: foeCh, x: d * dist, z: off || 0, y: 0, d: -d, home: [0, 0], name: 'stand', ct: 0, wait: 99 }, free = function () { return true; }, p = plan(ch, name, dir), c = Motion.get(ch, name, dir), q = seek(me, [f], p);
    var S = begin(me, name, q && q.foe, p), ct = 0, wait = [], out = { target: !!q, hits: 0, want: 1, bites: [], over: -99, pass: false, moved: 0, up: 0, log: [], jump: 0 }, fx = f.x, fz = f.z; show(f);
    while (ct < c.dur) {
      var was = ct, x = me.x; ct = Math.min(c.dur, ct + 1 / 60); var r = drive(S, was, ct, free); if (r.skip) ct = r.skip; out.jump = Math.max(out.jump, Math.abs(me.x - x) * 16);
      if (r.hit) { out.hits++; if (!r.hit.hit.shot) out.bites.push((r.hit.hit.reach - (f.x - me.x) * d + half(f)) * 16); wait.push(r.hit); }
      wait = wait.filter(function (h) { h.wait -= 1 / 60; if (h.wait > 0) return true; strike(h.foe, d); return false; });
      live(f, 1 / 60, null, free); out.moved = Math.max(out.moved, Math.abs(f.x - fx) * 16, Math.abs(f.z - fz) * 16); out.up = Math.max(out.up, f.clip.frames[f.frame].air || 0);
      var i = Motion.at(c, Math.min(ct, c.dur - 1e-4)), s = Pose.sockets(ch, c.frames[i]), nose = p.ram ? s.nose[0] * d : 0, e = nose - ((f.x - me.x) * d - half(f)) * 16; out.over = Math.max(out.over, e); if ((f.x - me.x) * d <= 0) out.pass = true;
      out.log.push({ t: ct, x: me.x, z: me.z, clip: c, i: i, fx: f.x, fz: f.z, fclip: f.clip, fi: f.frame });
    }
    return out;
  }
  return { BITE: BITE, half: half, stand: stand, plan: plan, forget: forget, seek: seek, begin: begin, drive: drive, born: born, strike: strike, live: live, clear: clear, around: around, trial: trial };
})();