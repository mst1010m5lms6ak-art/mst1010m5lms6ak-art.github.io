/* 敵: 群青の岩竜。四つ足で、翼のある竜。翼は体を大きく見せるために広げるだけで、地面からは飛ばない。
   口も炎も描かない。攻撃は、首をためてからの、角の頭突き。
   見分け: 影絵で「長い首・角・翼・尾」の4つが、どれも体の外へ出ているようにする。
   数字の意味: body 体の [前後, 上下] / head 頭の [前後, 上下]（普段の場所から） / nod 頭の傾き（正で下を向く） / open 翼の開き 0〜1 / tail 尾の先の上がり / walk 足を運ぶ割合 / sink 地面へ沈む深さ */
(function () {
  'use strict';
  var FACE = ['...aaaaa.......', '.aaAAAAaaa.....', 'aaaAAAAAaaaa...', 'aaaaaEEEaaAAaa.', 'aaaaawIEaaaaAAa', 'baaaawIEaaaaaaa', '.baaaaaaaaaaaab', '..bbaaaaaddddd.', '....dddddddd...'];
  var SHUT = FACE.map(function (r, y) { return y === 3 ? 'aaaaaaaaaaAAaa.' : y === 4 ? 'aaaaaaaaaaaaAAa' : y === 5 ? 'baaaaEEEaaaaaaa' : r; });
  function tilt(rows, p, a) {      // 頭を傾ける。1ドットずつ、傾ける前の場所を読む
    var w = rows[0].length, h = rows.length, c = Math.cos(a), s = Math.sin(a), dots = [];
    for (var y = -11; y <= 11; y++) for (var x = -11; x <= 11; x++) { var u = Math.round(x * c + y * s + (w - 1) / 2 - 3), v = Math.round(-x * s + y * c + (h - 1) / 2), l = (rows[v] || '')[u]; if (l && l !== '.') { var nx = (u - 6) / 10, ny = (v - 4) / 5.2; dots.push([Math.round(p[0]) + x, Math.round(p[1]) + y, l, nx * c - ny * s, nx * s + ny * c]); } }
    return { dots: dots };
  }
  TEKI.push({
    name: '群青の岩竜', monster: true, size: { wide: 36, tall: 40, reach: 13 }, hp: 44,
    colors: { main: [226, 54, 56], sub: [42, 34, 92], skin: [30, 40, 92], metal: [40, 26, 84], leather: [16, 66, 66], eye: [46, 90, 96] },
    rest: { body: [0, 0], head: [0, 0], nod: 0, open: 0.42, tail: 0, walk: 0, sink: 0 },
    soft: { tail: [130, 0.02], open: [260, 0.004] },
    moves: {
      calm: {}, breathe: { body: [0, 0.9], head: [-0.4, 1.4], open: 0.34, tail: 2 },
      go0: { body: [0.6, 0.8], head: [1.6, 1.4], nod: 0.08, walk: 1, open: 0.30 }, go1: { body: [0.2, -0.2], head: [0.2, -0.2], walk: 1, open: 0.36, tail: 2 },
      /* 攻撃: 首と胸を後ろへ引いて翼を広げ（ここを長く） → 首をまっすぐ伸ばして、角から当てる → 重い頭を戻す */
      coil: { body: [-2.6, 1.0], head: [-9.5, -3.5], nod: -0.22, open: 0.92, tail: 5 }, coil1: { body: [-3.6, 1.8], head: [-12, -2.0], nod: 0.10, open: 1, tail: 7 },
      ram: { body: [3.2, 1.6], head: [12.0, 13.5], nod: 0.62, open: 0.14, tail: -3 }, ram1: { body: [3.0, 2.0], head: [11.0, 14.6], nod: 0.66, open: 0.10, tail: -4 },
      lift: { body: [0.4, 0.6], head: [3.0, 4.0], nod: 0.20, open: 0.40 },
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
    layers: function (m) {
      var T = Teki, bx = m.body[0], by = m.body[1], hx = 29 + bx * 0.5 + m.head[0], hy = 9 + by * 0.3 + m.head[1], L = [], low = Math.max(0, by - 2.6);
      function scale(t, n) { return n > 0.42 ? (Math.floor(t * 9) % 2 ? 'e' : 'd') : 'a'; }
      function leg(x, y, n, dim, hind) {
        var k = T.pace(m.step, n, 3.4 * m.walk), f = x + k[0], up = k[1] * 0.9, foot = 43.6 - up, hipY = y + by;
        var bend = hind ? [[x - 2 + bx, hipY], [x + 3.4 + bx * 0.5 + k[0] * 0.5 + low * 0.5, (hipY + foot) / 2 + 0.6], [f - 1.6, foot - 3.2], [f, foot]] : [[x + bx, hipY], [x - 1.4 + bx * 0.6 + k[0] * 0.4 - low * 0.4, (hipY + foot) / 2], [f, foot - 2.6], [f + 0.4, foot]];
        L.push([T.tube(bend, hind ? [4.6, 3.4, 1.9, 1.9] : [3.6, 2.6, 1.9, 1.9], function (t, n) { return hind && t < 0.3 && n > 0.2 ? 'A' : 'a'; }), { dim: dim, cast: 'all', edge: 'all', grp: 'leg' + n + (hind ? 'h' : 'f') + (dim ? 1 : 0), shape: 'limb' }]);
        L.push([{ x: Math.round(f) - 2, y: Math.round(44 - up), shape: 'flat', rows: ['aaaaa.', 'aGaGaG'] }, { dim: dim, grp: 'leg' + n + (hind ? 'h' : 'f') + (dim ? 1 : 0) }]);
      }
      function flap(far) {      // open 0 でたたみ、1 で高く広げる
        var o = Math.max(0, Math.min(1.06, m.open)), s = [13 + bx + (far ? 3 : 0), 27 + by], w = T.mix([3, 20], far ? [12, -2] : [5, -1], o), k = far ? 4 : 0; w = [w[0] + bx + k, w[1] + by * 0.8];
        var tips = [T.mix([-9, 27], [-14, -9], o), T.mix([-9, 31], [-20, 4], o), T.mix([-6, 34], [-17, 17], o)].map(function (p) { return [p[0] + bx + k, p[1] + by * 0.8]; });
        L.push([T.wing(s, w, tips, [4 + bx + k, 30 + by], function (bone, nth, t, arm) { return arm ? 'A' : bone ? 'a' : t > 0.62 ? 'm' : nth % 2 ? 'l' : 'L'; }), { dim: far ? 0.26 : 0, cast: 'down', grp: far ? 'wf' : 'wn' }]);
      }
      flap(true);
      leg(7, 32, 1, 0.26, true); leg(22, 32, 0, 0.26, false);
      var tail = T.tube([[4 + bx, 33 + by], [-5 + bx * 0.6, 38 + by * 0.5], [-13, 39.5 - m.tail * 0.3 + low * 0.2], [-20, 35 - m.tail]], [5.2, 3.4, 2.2, 1.0], function (t, n) { return n > 0.35 ? 'd' : n < -0.72 && Math.floor(t * 12) % 2 ? 'G' : 'a'; }), e = tail.at(1);
      L.push([T.leaf([e[0] + 1.4, e[1] + 1.2], [e[0] - 5.0, e[1] - 6.4], 4.4, function (t, n) { return n < -0.2 ? "G" : "g"; }, 0.36), {}]);      // やじりの形の先
      L.push([tail, { grp: 'body', shape: 'limb' }]);
      leg(5, 31, 0, 0, true);
      L.push([T.blob({ x: 12.5 + bx, wide: 25, tall: 17, z: Math.max(0, 6.4 - by), lean: 1.6, top: 2.4, tuck: 0.05, letter: function (n, u) { return u < 0.34 && n > -0.35 ? (Math.floor(n * 7 + 20) % 2 ? 'd' : 'D') : 'a'; } }), { shape: 'limb', grp: 'body', cast: 'down' }]);
      leg(5, 31, 0, 0, true);
      var neck = T.tube([[19 + bx, 31 + by], [24.5 + bx + m.head[0] * 0.10, 26 + by * 0.8 + m.head[1] * 0.18], [25 + bx * 0.7 + m.head[0] * 0.46, 18 + by * 0.5 + m.head[1] * 0.62], [hx - 2.5, hy + 1]], [6.2, 4.8, 3.6, 3.2], function (t, n) { return n > 0.30 ? (Math.floor(t * 11) % 2 ? 'e' : 'd') : n < -0.74 && Math.floor(t * 10) % 2 ? 'G' : 'a'; });
      var c = Math.cos(m.nod), s = Math.sin(m.nod); function on(x, y) { return [hx + x * c - y * s, hy + x * s + y * c]; }
      L.push([T.tube([on(-1, -3.4), on(-5.4, -6.6), on(-10.4, -7.2)], [1.7, 1.3, 0.6], function (t) { return Math.floor(t * 7) % 2 ? 'g' : 'G'; }), { dim: 0.22 }]);      // 奥の角
      L.push([neck, { grp: 'body', shape: 'limb', cast: 'down' }]);
      leg(19, 32, 1, 0, false);
      flap(false);
      L.push([tilt(m.shut ? SHUT : FACE, [hx + 1, hy], m.nod), { grp: 'head', cast: 'down', edge: 'all' }]);
      L.push([T.tube([on(-3, -2.4), on(-8, -4.4), on(-13, -3.4)], [2.0, 1.5, 0.6], function (t) { return Math.floor(t * 7) % 2 ? 'g' : 'G'; }), { cast: 'down' }]);      // 手前の角
      return T.sink(L, m.sink);
    }
  });
})();
