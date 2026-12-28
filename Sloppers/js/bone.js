/* 骨組み。骨の長さと関節の動く範囲を守って、手足の位置を立体で決める。
   絵は描かない。描くのは pose.js。

   向きの決まり: x 画面の右 / y 見ている人の方（手前） / z 上。単位は1ドット。足の裏が z=0。
   体の向き yaw は、0 が画面の右、90 が正面（見ている人の方）、-90 が後ろ。
   体の向き 180 は左。左向きも同じ式で解くので、絵の反転は要らない。
   腕と脚は side で分ける。+1 が本人の右、-1 が本人の左。右を向くと右手が手前、左を向くと右手が奥になる。 */
var Bone = (function () {
  'use strict';

  /* 骨の長さ。姿勢で変えない。変えると腕や脚が伸び縮みして見える */
  var BASE = { upper: 5.0, fore: 4.8, thigh: 6.2, shin: 5.8, ankle: 2, spine: 6.5, shoulder: 3.9, hip: 1.8 }, LEN = BASE;      // LEN は今解いている人の長さ。body.len があればそれを使う（slim.js）

  /* 関節の動く範囲（度）。手首・ひじ・ひざ・股は資料の値、肩のねじれ等は自分で決めた値。
     どれがどちらかは 描き方の手引き.md の表に書いてある */
  var LIMIT = {
    elbow: [0, 145],           // ひじ。逆には曲がらない
    twist: [-90, 80],          // 上腕のねじれ。外へ90、内へ80
    armBack: 50, armBackHigh: 30, armCross: 45,   // 腕を後ろへ引く、上げたまま引く、胸の前で反対側へ
    turn: [-90, 90],           // 前腕の返し。手のひら上90、手のひら下90
    grip: [15, 110],           // 前腕と武器の角度。握り45〜90度に、手首の横の曲げ(親指側20・小指側30)を足した範囲
    knee: [0, 140], hipFlex: [-20, 125], hipOut: 50, neck: 75, ankleUp: 30, ankleDown: 50, toeOut: 60, toeIn: 40,
    arch: 10,                  // 上体を後ろへ倒してよい角度。これより倒すと、腰が反って見える
    reach: 0.6, balance: 1.5   // 手が目標からずれてよい幅、重心が足の外へ出てよい幅（ドット）
  };

  function add(a, b, k) { k = k === undefined ? 1 : k; return [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k]; }
  function sub(a, b) { return add(a, b, -1); }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function size(a) { return Math.sqrt(dot(a, a)); }
  function unit(a) { var l = size(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
  function flat(a, axis) { return unit(add(a, axis, -dot(a, axis))); }        // axis に垂直な成分
  function deg(r) { return r * 180 / Math.PI; }
  function rad(d) { return d * Math.PI / 180; }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function acos(v) { return deg(Math.acos(clamp(v, -1, 1))); }
  var GRIP = LIMIT.grip, PUSH = [0, 110], SLACK = 0.5;      // 槍のように、柄を前腕にそわせて押す武器（p.push）は、手首をまっすぐにしてよい
  /* SLACK は、関節の範囲から何度はみ出したら無理とみなすか。手や武器が1コマに1.2ドット（6度）より速く動いている間（p.fast）だけ、35度まで見逃す。
     速く振っている2〜4コマで角度を守らせようとすると、手が1コマごとに別の所へ逃げて震える。はみ出しは目に見えないが、震えは見える */
  function over(v, r) { return v < r[0] ? r[0] - v : v > r[1] ? v - r[1] : 0; }

  /* 体の向きから、前・右・上の3本の軸を作る。lean は前へ倒す角度 */
  function frame(yaw, lean) {
    var c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)), k = Math.cos(rad(lean || 0)), t = Math.sin(rad(lean || 0));
    return { f: [c * k, s * k, -t], r: [-s, c, 0], u: [c * t, s * t, k] };
  }
  /* 世界の向きを、体から見た [前, 外, 上] にする。左右の腕を同じ式で調べるため */
  function local(v, F, side) { return [dot(v, F.f), dot(v, F.r) * side, dot(v, F.u)]; }

  /* 「下ろした腕」を u の向きまで回した時、体の前だった向きがどこへ行くか */
  function swing(u) {
    var d = [0, 0, -1], ax = cross(d, u), s = size(ax), c = dot(d, u), v = [1, 0, 0];
    if (s < 1e-4) return v;
    ax = unit(ax);
    return add(add([v[0] * c, v[1] * c, v[2] * c], cross(ax, v), s), ax, dot(ax, v) * (1 - c));
  }
  function signed(from, to, axis) { return deg(Math.atan2(dot(cross(from, to), axis), dot(from, to))); }

  /* 腕1本を調べる。S肩 E ひじ H手。thumb は親指側の向き（武器の向き）か null */
  function armAngles(S, E, H, F, side, thumb) {
    var u = unit(local(sub(E, S), F, side)), v = unit(local(sub(H, E), F, side));
    var bend = acos(dot(u, v)), e = flat(v, u), r = { elbow: bend, twist: 0, back: 0, cross: 0, turn: 0, grip: null };
    r.twist = signed(flat(swing(u), u), e, u);
    r.back = deg(Math.asin(clamp(-u[0], -1, 1)));
    r.cross = deg(Math.asin(clamp(-u[1], -1, 1)));
    if (thumb) {
      var t = unit(local(thumb, F, side)), a = rad(bend);
      var ref = [0, 1, 2].map(function (i) { return -u[i] * Math.sin(a) + e[i] * Math.cos(a); });
      r.grip = acos(dot(t, v));
      if (r.grip > 25) r.turn = signed(ref, flat(t, v), v);
    }
    r.high = u[2] > -0.6;
    return r;
  }
  function armFaults(a) {
    var L = LIMIT, o = [];
    function put(n, v) { if (v > SLACK) o.push([n, v]); }
    put('ひじ', over(a.elbow, L.elbow));
    put('上腕のねじれ', over(a.twist, L.twist));
    put('腕を後ろへ引きすぎ', a.back - (a.high ? L.armBackHigh : L.armBack));
    put('腕を反対側へ寄せすぎ', a.cross - L.armCross);
    put('前腕の返し', over(a.turn, L.turn));
    if (a.grip !== null) put('手首', over(a.grip, GRIP));
    return o;
  }

  /* 肩と手の位置から、ひじの位置を決める。
     ひじは肩と手を結ぶ線のまわりを回せるので、無理の少ない所を総当たりで選ぶ。
     prev は1コマ前の腕。ひじは手が動いた分くらいしか動けないので、それより遠くへ飛ぶ形は選ばない */
  function arm(S, T, F, side, thumb, prev) {
    var U = LEN.upper, L = LEN.fore, d = sub(T, S), n = size(d) || 0.01, ax = unit(d);
    var min = Math.sqrt(U * U + L * L - 2 * U * L * Math.cos(rad(180 - LIMIT.elbow[1]))), len = clamp(n, min, (U + L) * 0.998);
    var H = add(S, ax, len), k = (U * U - L * L + len * len) / (2 * len), r = Math.sqrt(Math.max(0, U * U - k * k));
    var p = flat(Math.abs(ax[2]) > 0.9 ? F.f : [0, 0, 1], ax), q = cross(ax, p), best = null, hl = local(sub(H, S), F, side), room = prev ? 1.3 + size(sub(hl, prev.hl)) : 0;
    /* 36通りを試し、一番よい所のまわりをさらに細かく見る */
    for (var i = 0; i < 42; i++) {
      var w = i < 36 ? i * Math.PI / 18 : best.w + [-0.087, 0.087, -0.044, 0.044, -0.022, 0.022][i - 36], E = add(add(add(S, ax, k), p, r * Math.cos(w)), q, r * Math.sin(w));
      var a = armAngles(S, E, H, F, side, thumb), bad = armFaults(a), cost = 0, e = local(sub(E, S), F, side);
      bad.forEach(function (b) { cost += 50 + b[1] * 4; });
      cost += e[2] * 1.2 - Math.min(e[1], 2) * 0.8 + Math.abs(a.twist) * 0.02 + Math.abs(a.turn) * 0.02;   // ひじは低く、体から少し離す
      if (prev) { var far = size(sub(e, prev.el)); cost += far * 2.4 + Math.pow(Math.max(0, far - room), 2) * 9; }
      if (!best || cost < best.cost) best = { cost: cost, w: w, S: S, E: E, H: H, el: e, hl: hl, angles: a, faults: bad, miss: size(sub(T, H)) };
    }
    best.jump = prev ? Math.max(0, size(sub(best.el, prev.el)) - room - 0.9) : 0;
    if (best.miss > (SLACK > 1 ? 4 : LIMIT.reach)) best.faults.push(['手が届かない', best.miss]);
    return best;
  }

  /* ひじの通り道をならす。want は、体から見たひじの行きたい所。肩と手の場所と骨の長さは変えず、ひじだけを線のまわりに回す。
     関節の無理が増える時は、増えない所まで戻す */
  function bendTo(a, want, F, side, thumb, body, p) {
    LEN = (body || {}).len || BASE; GRIP = p.push ? PUSH : LIMIT.grip; SLACK = p.fast ? 35 : 0.5; var d = sub(a.H, a.S), n = size(d) || 0.01, ax = unit(d), k = (LEN.upper * LEN.upper - LEN.fore * LEN.fore + n * n) / (2 * n), r = Math.sqrt(Math.max(0, LEN.upper * LEN.upper - k * k)); if (r < 0.3) return a;
    var C = add(a.S, ax, k), now = flat(sub(a.E, C), ax), g = [0, 1, 2].map(function (i) { return a.S[i] + F.f[i] * want[0] + F.r[i] * want[1] * side + F.u[i] * want[2]; }), to = flat(sub(g, C), ax), w = signed(now, to, ax), side2 = cross(ax, now);
    for (var s = 1; s > 0.1; s -= 0.25) {
      var q = rad(w * s), E = add(add(C, now, r * Math.cos(q)), side2, r * Math.sin(q)), ang = armAngles(a.S, E, a.H, F, side, thumb), bad = armFaults(ang); if (bad.length > a.faults.length) continue;
      var o = {}, m; for (m in a) o[m] = a[m]; o.E = E; o.el = local(sub(E, a.S), F, side); o.angles = ang; return o;
    }
    return a;
  }

  /* 脚1本。J 股、A 足首、toe つま先の向き。ひざは必ずつま先の側へ曲がる */
  function leg(J, A, toe, F, side, pitch) {
    var T = LEN.thigh, N = LEN.shin, d = sub(A, J), n = size(d), ax = unit(d), len = Math.min(n, (T + N) * 0.998);
    var k = (T * T - N * N + len * len) / (2 * len), r = Math.sqrt(Math.max(0, T * T - k * k)), K = add(add(J, ax, k), flat(toe, ax), r);
    var u = unit(local(sub(K, J), F, side)), shin = unit(sub(K, A)), o = [];
    function put(m, v) { if (v > 0.5) o.push([m, v]); }
    var knee = acos(dot(unit(sub(K, J)), unit(sub(A, K)))), flex = deg(Math.atan2(u[0], -u[2])), out = deg(Math.asin(clamp(u[1], -1, 1)));
    var foot = add([toe[0] * Math.cos(rad(pitch)), toe[1] * Math.cos(rad(pitch)), 0], [0, 0, 1], -Math.sin(rad(pitch)));
    var ank = 90 - acos(dot(shin, foot)), t = local(toe, F, side), turn = deg(Math.atan2(t[1], t[0]));
    put('ひざ', over(knee, LIMIT.knee)); put('股の前後', over(flex, [-(LEN.back || -LIMIT.hipFlex[0]), LIMIT.hipFlex[1]])); put('股の開き', out - LIMIT.hipOut);
    put('足首', over(ank, [-LIMIT.ankleDown, LIMIT.ankleUp])); put('つま先の向き', over(turn, [-LIMIT.toeIn, LIMIT.toeOut]));
    put('脚が届かない', n - len > 0.3 ? n - len : 0);
    return { J: J, K: K, A: add(J, ax, len), toe: toe, pitch: pitch, faults: o, angles: { knee: knee, hip: flex, out: out, ankle: ank } };
  }

  /* 姿勢から、全身の位置を出す。数字はすべて画面の中の本当の位置（左向きなら x が負の側へ進む）。
     p.yaw 体の向き / twist 胸だけのひねり / lean 前傾 / hip [x, z, y] 腰 / puff 息を吸って胸が上がる高さ
     p.fR, p.fL 右足と左足 [x, y, 足首を上げる高さ, かかとを上げる角度, つま先の向き]
     p.R, p.L 右手と左手 [x, y, z] / p.weapon 武器 [角度, 手前へ倒す角度]（真上が0、画面の右へ倒すと増える）
     p.main 武器の手（R か L。書かなければ R。今は全員 R で、左向きは絵を鏡写しにする）
     p.ghost まだ見えていない武器の角度。武器が出る前と消えた後も、持っているつもりで腕を動かし、出た瞬間に手やひじが飛ばないようにする
     p.two 両手持ちの度合い（0〜1） / p.span 武器の手からもう一方の手までの長さ（正なら柄の端の側、負なら先の側） / prev 1コマ前の結果 */
  function solve(p, body, prev) {
    body = body || {}; LEN = body.len || BASE;
    var yaw = p.yaw, P = frame(yaw, clamp((p.lean || 0) * 0.5, -10, 15)), C = frame(yaw + (p.twist || 0), p.lean || 0);   // 骨盤は上体の半分だけ一緒に傾く
    var hip = [p.hip[0], p.hip[2] || 0, p.hip[1]], out = { faults: [] };
    var legs = [['R', 1], ['L', -1]].map(function (s) {
      var f = p['f' + s[0]], pitch = f[3] || 0, ty = rad(f[4] === undefined ? yaw : f[4]);
      return { name: s[0], side: s[1], pitch: pitch, toe: [Math.cos(ty), Math.sin(ty), 0], A: [f[0], f[1], LEN.ankle + (f[2] || 0)] };
    });
    /* 足が地面から離れないよう、腰は脚の届く高さまで下げる */
    legs.forEach(function (l) {
      var J = add(hip, P.r, l.side * LEN.hip), h = Math.hypot(J[0] - l.A[0], J[1] - l.A[1]), R = (LEN.thigh + LEN.shin) * 0.995;
      if (h < R) hip[2] = Math.min(hip[2], l.A[2] + Math.sqrt(R * R - h * h));
    });
    /* 足首が曲がりきる前に、かかとを上げ下げして逃がす。人の足と同じ */
    legs.forEach(function (l) {
      for (var i = 0; i < 24; i++) {
        var g = leg(add(hip, P.r, l.side * LEN.hip), l.A, l.toe, P, l.side, l.pitch), e = g.angles.ankle > LIMIT.ankleUp ? g.angles.ankle - LIMIT.ankleUp : Math.min(0, g.angles.ankle + LIMIT.ankleDown);
        out['leg' + l.name] = g; if (!e) break;
        l.pitch += e * 1.04; l.A[2] = Math.max(l.A[2], LEN.ankle + 2.4 * Math.sin(rad(clamp(l.pitch, 0, 90))) * 0.9);
      }
    });
    out.hip = hip; out.chest = add(hip, C.u, LEN.spine + (p.puff || 0)); out.pelvisFrame = P; out.chestFrame = C;
    out.head = add(out.chest, [(p.head || [0, 0])[0], 0, -(p.head || [0, 0])[1]]);
    arms(p, out, body, prev);
    return judge(p, out);
  }
  /* 両腕だけを解く。手の位置を試す時に、体を解き直さなくて済む */
  function arms(p, out, body, prev) {
    LEN = (body || {}).len || BASE; GRIP = p.push ? PUSH : LIMIT.grip; SLACK = p.fast ? 35 : 0.5; var C = out.chestFrame, chest = out.chest, sh = (body || {}).shoulder || LEN.shoulder, dir = null, held = p.weapon || p.ghost, two = held ? p.two || 0 : 0;
    if (held) {
      var a = rad(held[0]), b = rad(held[1] || 0);
      dir = [Math.sin(a) * Math.cos(b), Math.sin(b), Math.cos(a) * Math.cos(b)];
    }
    /* 武器の手 M と、もう一方の手 O
       p.hold が off なら、武器は武器の手の反対の手（弓）。p.loose なら、もう一方の手は柄を下から支えるだけで、握りの角度は調べない（槍・銃） */
    var M = p.main === 'L' ? 'L' : 'R', O = M === 'L' ? 'R' : 'L', s = M === 'L' ? -1 : 1, off = p.hold === 'off';
    out['arm' + M] = arm(add(chest, C.r, sh * s), p[M], C, s, off ? null : dir, prev && prev['arm' + M]);
    var T = p[O]; if (two) { var g = add(out['arm' + M].H, dir, -(p.span || 5)); T = add(T, sub(g, T), two); }
    out['arm' + O] = arm(add(chest, C.r, -sh * s), T, C, -s, off ? dir : two > 0.98 && !p.loose ? dir : null, prev && prev['arm' + O]);
    out.dir = p.weapon ? dir : null; return out;
  }
  function judge(p, out) {
    var hip = out.hip, chest = out.chest, yaw = p.yaw; out.faults = [];
    [['右腕', out.armR], ['左腕', out.armL], ['右脚', out.legR], ['左脚', out.legL]].forEach(function (q) {
      q[1].faults.forEach(function (f) { out.faults.push(q[0] + ': ' + f[0] + ' ' + (Math.round(f[1] * 10) / 10)); });
    });
    /* 胴のひねり、首の向き */
    if (Math.abs(p.twist || 0) > 40) out.faults.push('胴: ひねりすぎ');
    if ((p.lean || 0) < -LIMIT.arch - 0.5) out.faults.push('腰: 反りすぎ ' + Math.round(-p.lean));
    if (Math.abs((p.head || [0, 0])[0]) > 4) out.faults.push('首: 頭が胴から離れすぎ');
    if (p.look !== undefined && Math.abs(p.look - yaw - (p.twist || 0)) > LIMIT.neck) out.faults.push('首: 回しすぎ ' + Math.round(Math.abs(p.look - yaw - (p.twist || 0))));
    /* 重心。止まっている姿勢では、両足の間に入っていないと倒れる */
    if (p.still) {
      var c = hip[0] * 0.5 + chest[0] * 0.3 + out.head[0] * 0.2, xs = [], m;
      ['legR', 'legL'].forEach(function (n) { var l = out[n]; xs.push(l.A[0] - l.toe[0], l.A[0] + 3 * l.toe[0]); });
      m = Math.max(Math.min.apply(0, xs) - c, c - Math.max.apply(0, xs));
      if (m > LIMIT.balance) out.faults.push('重心: 足の外へ ' + Math.round(m * 10) / 10);
    }
    return out;
  }

  /* 靴の一番低い所が、地面から何ドット浮いているか。かかとを上げている分は浮きに数えない */
  function lift(l) { return l.A[2] - LEN.ankle - (l.pitch > 0 ? Math.sin(rad(l.pitch)) * 2.4 : 0); }

  return { lift: lift, bendTo: bendTo, LEN: BASE, LIMIT: LIMIT, solve: solve, arms: arms, judge: judge, frame: frame, add: add, sub: sub, dot: dot, unit: unit };
})();
