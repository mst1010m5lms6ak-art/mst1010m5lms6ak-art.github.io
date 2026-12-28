/* 敵: 群青の岩竜。四つ足で、翼のある竜。翼は体を大きく見せるために広げるだけで、地面からは飛ばない。
   口も炎も描かない。攻撃は、首をためてからの、角の頭突き。
   見分け: 影絵で「長い首・角・翼・尾」の4つが、どれも体の外へ出ているようにする。
   数字の意味: body 体の [前後, 上下] / head 頭の [前後, 上下]（普段の場所から） / nod 頭の傾き（正で下を向く） / open 翼の開き 0〜1 / tail 尾の先の上がり / walk 足を運ぶ割合 / turn 相手へ向き直る角度（度） / sink 地面へ沈む深さ */
(function () {
  'use strict';
  /* 斜め前から見た頭。鼻先は右の手前へ突き出し、奥の目は鼻筋の向こうに半分だけ見える。
     頭の真ん中を [0, 0] とした場所（人のドット）で、丸い塊を奥から順に重ねる。1つは [x1, y1, 太さ, x2, y2, 太さ, 文字] で、2つの丸をつないだ形。後に書いた物ほど手前 */
  var HEAD = [
    [-6.2, 2.6, 1.7, -9.4, 4.6, 0.5, 'G'], [-5.8, 0.2, 1.7, -9.8, 0.6, 0.5, 'G'],                 // ほおの後ろのとげ
    [-1.6, 4.2, 2.6, 7.6, 5.0, 2.0, 'd'],                                                         // 下あご。口の線は描かない
    [-2.0, -0.2, 5.4, 1.4, -0.4, 5.0, 's'], [2.0, 1.4, 4.4, 8.8, 2.6, 3.0, 's'],                   // 頭の丸みと、鼻先
    [3.6, -2.2, 1.2, 8.6, 0.2, 1.0, 'r'],                                                         // 鼻筋の高い所
    [4.4, -2.6, 1.3, 7.6, -1.7, 0.8, 'A'], [-5.6, -2.2, 1.0, 0.4, -1.9, 1.5, 'A']                 // まゆの張り出し（奥、手前）
  ];
  var EYE = ['EEEEEE...', 'EwwIEIEE.', '.EwIEIIEE', '.EyIEIyE.', '..EyyyE..'], EYE2 = ['EEEEE', 'wIEIE', 'yIEyE', '.yyE.'], SHUT = ['.........', '.........', 'E.......E', 'EEE...EEE', '..EEEEE..'], SHUT2 = ['.....', '.....', 'E..EE', '.EEE.'];
  function at(rows, x, y) { return (rows[Math.floor(y + rows.length / 2)] || '')[Math.floor(x + rows[0].length / 2)]; }
  function head(p, a, shut) {      // 頭を傾ける。1ドットずつ、傾ける前の場所を読む
    var K = Teki.K, c = Math.cos(a), s = Math.sin(a), dots = [], X = Teki.fine(p[0]), Y = Teki.fine(p[1]), R = 13 * K;
    for (var y = -R; y <= R; y++) for (var x = -R; x <= R; x++) {
      var px = Math.round(X) + x, py = Math.round(Y) + y, dx = Teki.unit(px) - p[0], dy = Teki.unit(py) - p[1], u = dx * c + dy * s, v = -dx * s + dy * c, l = at(shut ? SHUT : EYE, (u + 2.6) * K, (v - 0.1) * K), n = [0, -0.3];
      if (!l || l === '.') l = at(shut ? SHUT2 : EYE2, (u - 5.9) * K, (v + 0.2) * K); if (l === '.') l = '';
      for (var i = HEAD.length - 1; i >= 0 && !l; i--) {
        var h = HEAD[i], ex = h[3] - h[0], ey = h[4] - h[1], L = ex * ex + ey * ey, t = Math.max(0, Math.min(1, ((u - h[0]) * ex + (v - h[1]) * ey) / L)), r = h[2] + (h[5] - h[2]) * t, ox = (u - h[0] - ex * t) / r, oy = (v - h[1] - ey * t) / r; if (ox * ox + oy * oy > 1) continue;
        l = h[6]; n = [ox * 0.95, oy * 0.95]; if (l === 's') { var k = Teki.scale(u - 1, v, 1.9); l = u < 1.5 && v < 2.6 && k ? (k > 0 ? 'A' : 'b') : 'a'; } else if (l === 'r') l = 'A'; else if (l === 'd') l = v > 5.6 ? 'e' : 'd'; else if (l === 'G') l = t > 0.5 ? 'G' : 'g';
      }
      if (l) dots.push([px, py, l, n[0] * c - n[1] * s, n[0] * s + n[1] * c]);
    }
    return { dots: dots };
  }
  TEKI.push({
    name: '群青の岩竜', monster: true, size: { wide: 36, tall: 40, reach: 13 }, hp: 44,
    colors: { main: [226, 54, 56], sub: [42, 34, 92], skin: [30, 40, 92], metal: [40, 26, 84], leather: [16, 66, 66], eye: [46, 90, 96] },
    rest: { body: [0, 0], head: [0, 0], nod: 0, open: 0.42, tail: 0, walk: 0, turn: 0, sink: 0 },
    soft: { tail: [130, 0.02], open: [260, 0.004] },
    moves: {
      calm: {}, breathe: { body: [0, 0.9], head: [-0.4, 1.4], open: 0.34, tail: 2 },
      go0: { body: [0.6, 0.8], head: [1.6, 1.4], nod: 0.08, walk: 1, open: 0.30 }, go1: { body: [0.2, -0.2], head: [0.2, -0.2], walk: 1, open: 0.36, tail: 2 },
      /* 攻撃: 首と胸を後ろへ引いて翼を広げ（ここを長く） → 首をまっすぐ伸ばして、角から当てる → 重い頭を戻す */
      coil: { turn: -5, body: [-2.6, 1.0], head: [-9.5, -3.5], nod: -0.22, open: 0.92, tail: 5 }, coil1: { turn: -6, body: [-3.6, 1.8], head: [-12, -2.0], nod: 0.10, open: 1, tail: 7 },
      ram: { turn: 12, body: [3.2, 1.6], head: [12.0, 13.5], nod: 0.62, open: 0.14, tail: -3 }, ram1: { turn: 12, body: [3.0, 2.0], head: [11.0, 14.6], nod: 0.66, open: 0.10, tail: -4 },
      lift: { turn: 5, body: [0.4, 0.6], head: [3.0, 4.0], nod: 0.20, open: 0.40 },
      dent: { shut: true, body: [-3.0, 0.8], head: [-8.5, 1.0], nod: -0.44, open: 0.74, tail: -4 }, dent1: { shut: true, body: [-2.4, 1.4], head: [-6.6, 3.0], nod: -0.20, open: 0.60, tail: -2 }, back: { shut: true, body: [0.6, 1.2], head: [1.4, 3.0], nod: 0.16, open: 0.34 },
      /* 倒れる: 前足から崩れ、首が地面へ落ち、翼が閉じて、地面へ沈む */
      kneel: { shut: true, body: [0.6, 5.0], head: [2.0, 12], nod: 0.5, open: 0.30, tail: -4 }, lie: { shut: true, body: [0.6, 8.6], head: [4.0, 24], nod: 0.14, open: 0.02, tail: -9 }, gone: { shut: true, body: [0.6, 8.6], head: [4.0, 24], nod: 0.14, open: 0, tail: -9, sink: 34 }
    },
    clips: {
      stand: { dur: 3.0, loop: true, rate: 30, keys: [[0, 'calm'], [1.3, 'breathe'], [1.7, 'breathe']] },
      move: { dur: 1.92, rate: 60, step: 2, go: { far: 1.05, beats: [[0.06, 0.48], [0.50, 0.94], [0.98, 1.42], [1.44, 1.86]] }, keys: [[0, 'calm'], [0.24, 'go0'], [0.48, 'go1'], [0.72, 'go0'], [0.96, 'go1'], [1.20, 'go0'], [1.44, 'go1'], [1.68, 'go0'], [1.92, 'calm']] },
      attack: { dur: 1.70, rate: 60, marks: { hit: 0.80 }, keys: [[0, 'calm'], [0.38, 'coil'], [0.70, 'coil1'], [0.80, 'ram'], [0.90, 'ram1'], [1.12, 'ram1'], [1.40, 'lift'], [1.70, 'calm']] },
      hurt: { dur: 0.80, rate: 60, keys: [[0, 'dent'], [0.10, 'dent1'], [0.30, 'back'], [0.52, 'calm'], [0.80, 'calm']] },
      down: { dur: 1.70, rate: 60, keys: [[0, 'dent'], [0.14, 'dent1'], [0.44, 'kneel'], [0.70, 'lie'], [1.02, 'lie'], [1.70, 'gone']] },
      rise: { dur: 1.50, rate: 60, keys: [[0, 'gone'], [0.60, 'lie'], [0.92, 'kneel'], [1.24, 'back'], [1.50, 'calm']] }
    },
    /* 部位は全部、立体の場所 [前, 手前, 高さ] で書く。重ねる順は、奥行きから Teki.pile が決める。普段の順は、奥から
       尾 → 奥の翼 → 奥の後ろ足 → 奥の前足 → 胴 → 手前の後ろ足 → 手前の翼 → 胸 → 手前の前足 → 首 → 奥の角 → 頭 → 手前の角 */
    layers: function (m) {
      var T = Teki, bf = m.body[0] * 1.2, bu = -m.body[1], S = T.space(40 - m.turn, { near: 15 }), P = T.pile(), low = Math.max(0, m.body[1] - 2.6);
      function B(f, r, u) { return S(f + bf, r, Math.max(1, u + bu)); }      // 胴と一緒に動く点
      function plate(t, k) { var f = t * k / 2 % 1; return f < 0.24 ? 'e' : f < 0.52 ? 'D' : 'd'; }      // 腹の板。上の縁が明るく、次の板との間が暗い
      function hide(a, r) { var k = T.scale(a, r, 2.1); return k > 0 ? 'A' : k < 0 ? 'b' : 'a'; }          // うろこ
      function leg(f, r, n, hind) {
        var k = T.pace(m.step, n, 3.8 * m.walk), g = f + k[0], up = k[1] * 0.9, dim = r < 0 ? 0.24 : 0, out = r < 0 ? -1 : 1, grp = 'leg' + (hind ? 'h' : 'f') + out, foot = S(g + 1, r, up), hip = B(f - (hind ? 1 : 0), r * 0.72, hind ? 15.5 : 16), D = r < 0 ? Math.min(-1, foot[2]) : Math.max(1, foot[2]);
        var pts = hind ? [hip, S(f + 4.4 + bf * 0.5 + k[0] * 0.5, r * 1.12 + out * low * 0.4, 8.4 + up * 0.7 + bu * 0.4), S(g - 2.4, r, 4.2 + up), S(g, r, 1.6 + up)] : [hip, S(f - 1.8 + bf * 0.5 + k[0] * 0.5, r * 1.1 + out * low * 0.5, 8.6 + up * 0.7 + bu * 0.4), S(g + 0.4, r, 3.8 + up), S(g + 0.6, r, 1.6 + up)];
        P.add(D, T.tube(pts, hind ? [5.4, 4.0, 2.2, 2.2] : [4.4, 3.2, 2.3, 2.3], function (t, n, a, r) { return t > 0.9 || Math.abs(n) > 0.86 ? 'a' : t > 0.55 && Math.abs(n) < 0.5 ? (a % 1.6 < 0.5 ? 'b' : 'a') : hide(a, r); }), { dim: dim, cast: 'all', edge: 'all', grp: grp, shape: 'limb' });
        P.add(D + 0.01, T.bar([[foot[0] - 1.6, foot[1] - 0.9], [foot[0] + 2.6, foot[1] - 0.5]], [2.0, 1.7], function (a, n) { return n < -0.3 && a % 1.5 > 0.9 ? 'A' : 'a'; }), { dim: dim, edge: 'all', grp: grp });
        [[-1.6, 0.6], [1.0, 0.9], [3.4, 0.5]].forEach(function (q) { P.add(D + 0.02, T.bar([[foot[0] + q[0], foot[1] + q[1] - 0.6], [foot[0] + q[0] + 1.9, foot[1] + q[1] + 0.2]], [1.0, 0.35], function (a) { return a < 0.8 ? 'g' : 'G'; }), { dim: dim, edge: 'all', grp: grp + 'c' }); });      // 爪
      }
      function flap(r) {      // open 0 でたたみ、1 で高く、左右へ広げる
        var o = Math.max(0, Math.min(1.06, m.open)), far = r < 0, s = B(3, r * 5, 23), w = T.mix([-3, 9, 33], [5, 16, 51], o), tips = far ? [T.mix([-15, 12, 29], [4, 37, 47], o), T.mix([-20, 11, 23], [0, 35, 31], o), T.mix([-18, 8, 17], [-12, 24, 20], o)] : [T.mix([-17, 11, 28], [0, 38, 52], o), T.mix([-20, 9, 21], [-7, 36, 33], o), T.mix([-17, 7, 15], [-10, 22, 18], o)];      // 奥の翼は、前の2本の指が頭の向こうへ回り、間の膜が見える
        w = B(w[0], w[1] * r, w[2]); tips = tips.map(function (p) { return B(p[0], p[1] * r, p[2]); });
        var claw = [w[0] + 0.4, w[1] + 0.4]; P.add(far ? -6.9 : 5.3, T.bar([claw, [claw[0] + 1.6, claw[1] - 3.2]], [1.1, 0.35], function () { return 'G'; }), { dim: far ? 0.24 : 0, grp: 'wc' + r });      // 翼の親指の爪
        P.add(far ? -7 : 5.2, T.wing(s, w, tips, B(-7, r * 5, 20), function (bone, nth, t, arm, q) { return arm ? hide(t * 24, 0) : bone ? 'a' : Math.abs(q - 0.5) < 0.035 && t > 0.2 && t < 0.8 ? 'm' : t > 0.86 ? 'm' : q > 0.12 && q < 0.42 ? 'L' : 'l'; }), { dim: far ? 0.24 : 0, cast: 'down', grp: far ? 'wf' : 'wn' });
      }
      flap(-1); flap(1);
      leg(-8, -6, 1, true); leg(9, -5.6, 0, false); leg(-8, 6, 0, true); leg(9, 5.6, 1, false);
      /* 尾。根もとは胴の後ろ、先はこちらへ回して見せる */
      var tp = [B(-9, 0, 15.5), S(-19 + bf * 0.5, -1, 8 + bu * 0.3), S(-26, 4, 4.4 + m.tail * 0.3), S(-31, 12, 8 + m.tail)], tail = T.tube(tp, [6.0, 4.0, 2.5, 1.1], function (t, n, a, r) { return n > 0.40 ? plate(t, 20) : hide(a, r); }), e = tail.at(1);
      P.add(-12.1, T.leaf([e[0] + 1.6, e[1] + 1.0], [e[0] - 5.6, e[1] - 6.0], 5, function (t, n) { return n < -0.2 ? 'G' : 'g'; }, 0.36)); P.add(-12, tail, { grp: 'body', shape: 'limb' });
      /* 胴は、腰から胸への太い筒。胸だけは、こちらへ向いた丸みとして重ね、腹の板を見せる */
      P.add(0, T.tube([B(-10, 0, 15.5), B(-3, 0, 17.4), B(7, 0, 17.4)], [7.4, 8.4, 8.8], function (t, n, a, r) { return n > 0.8 ? 'b' : hide(a, r); }), { shape: 'limb', grp: 'body', cast: 'down' });
      var c0 = B(9.6, 0, 17), h = [18 + bf * 0.5 + m.head[0] * 1.25, 0, 40 + bu * 0.3 - m.head[1]], H = S(h[0], 0, h[2]);
      P.add(6, T.blob({ x: c0[0], wide: 18, tall: 19, z: 45.5 - c0[1] - 9.8, top: 2, tuck: 0.34, letter: function (n, u) { return n > 0.16 - u * 0.1 && n < 0.80 ? plate(1 - u + Math.abs(n - 0.46) * 0.10, 10) : hide(u * 19, n * 9); } }), { shape: 'limb', grp: 'body', cast: 'down' });
      /* 首。胸の上から出て、S字に曲がる。腹の板は、こちらを向いた前の面に続く */
      var neck = T.tube([B(8.4, 0, 21), B(14 + m.head[0] * 0.12, 0, 27 - m.head[1] * 0.18), B(13 + m.head[0] * 0.60, 0, 34 - m.head[1] * 0.62), [H[0] - 2.4, H[1] + 2, 0]], [6.8, 5.4, 4.2, 3.8], function (t, n, a, r) { return t > 0.07 && n > 0.08 && n < 0.84 ? plate(1 - t, 14) : hide(a, r); });
      /* 背びれ。しっぽの根もとから首の後ろまで、骨の色の三角が並ぶ */
      var back = T.tube([B(-9, 0, 15.5), B(-3, 0, 17.4), B(7, 0, 17.4)], [1], null);
      function fins(line, r, from, to, n, d, tall) { for (var i = 0; i < n; i++) { var q = line.at(from + (to - from) * (i + 0.5) / n), x = q[0] + q[3] * r(i / n), y = q[1] - q[2] * r(i / n); P.add(d, T.leaf([x - q[3] * 1.4, y + q[2] * 1.4], [x + q[3] * tall - q[2] * 1.6, y - q[2] * tall - q[3] * 1.6], 2.6, function (t) { return t > 0.4 ? 'G' : 'g'; }, 0.3), { grp: 'fin', edge: 'all' }); } }
      fins(back, function (t) { return 7.4 + t * 1.2; }, 0.05, 0.78, 5, -0.1, 3.0); fins(tail, function (t) { return 3.4 * t - 5.2; }, 0.12, 0.86, 6, -12.05, -2.2); fins(neck, function (t) { return 6.2 - t * 2.4; }, 0.16, 0.94, 6, 12.4, 2.6);
      P.add(12.5, neck, { grp: 'body', shape: 'limb', cast: 'down', edge: 'down' });
      /* 頭と角。頭は首より相手の方を向く */
      var c = Math.cos(m.nod), s = Math.sin(m.nod); function on(x, y) { return [H[0] + x * c - y * s, H[1] + x * s + y * c]; }
      function horn(a, b, z, dim) { return [T.tube([on(a[0], a[1]), on(b[0], b[1]), on(z[0], z[1])], [2.2, 1.6, 0.6], function (t, n) { var f = t * 9 % 1; return f < 0.22 ? 'o' : n < -0.1 && f < 0.7 ? 'G' : 'g'; }), { dim: dim, cast: dim ? '' : 'down' }]; }
      var q = horn([3, -4.4], [1.0, -8.6], [-3.6, -11.4], 0.2); P.add(13, q[0], q[1]);      // 奥の角
      P.add(14, head(H, m.nod, m.shut), { grp: 'head', cast: 'down', edge: 'all' });
      q = horn([-4.6, -3.6], [-9.0, -7.0], [-14.4, -7.6], 0); P.add(15, q[0], q[1]);      // 手前の角
      return T.sink(P.list(), m.sink);
    }
  });
})();
