/* 敵: 群青の岩竜。四つ足で、翼のある竜。翼は体を大きく見せるために広げるだけで、地面からは飛ばない。
   口も炎も描かない。攻撃は、首をためてからの、角の頭突き。
   見分け: 影絵で「長い首・角・翼・尾」の4つが、どれも体の外へ出ているようにする。
   数字の意味: body 体の [前後, 上下] / head 頭の [前後, 上下]（普段の場所から） / nod 頭の傾き（正で下を向く） / open 翼の開き 0〜1 / tail 尾の先の上がり / walk 足を運ぶ割合 / turn 相手へ向き直る角度（度） / sink 地面へ沈む深さ */
(function () {
  'use strict';
  /* 斜め前から見た顔。鼻先は右の手前へ突き出し、奥の目は鼻筋の向こうに半分だけ見える */
  var FACE = [
    '....aAAAAa.........',
    '..aaAAAAAAAa.......',
    '.aaaAAAAAAAAaa.....',
    'aaaaaaAAAAAAaaaa...',
    'aaaEEEEaAAAAEEaaa..',
    'aaawIIEaAAAAIEAAAa.',
    'baawIYEaaAAAIEAAAAa',
    'bbaaaaaaaaAAAAAAAaa',
    '.bbaaaaaaaaAAAAAaab',
    '..bbaaaaaaaaaaaaaab',
    '...bbddaaaaaaaaabb.',
    '.....dddddddddddd..'];
  var SHUT = FACE.map(function (r, y) { return y === 4 ? 'aaaaaaaaAAAAaaaaa..' : y === 5 ? 'aaaaaaaaAAAAaaAAAa.' : y === 6 ? 'baaEEEEaaAAAEEAAAAa' : r; });
  function tilt(rows, p, a) {      // 頭を傾ける。1ドットずつ、傾ける前の場所を読む
    var w = rows[0].length, h = rows.length, c = Math.cos(a), s = Math.sin(a), dots = [];
    for (var y = -13; y <= 13; y++) for (var x = -13; x <= 13; x++) { var u = Math.round(x * c + y * s + (w - 1) / 2 - 2), v = Math.round(-x * s + y * c + (h - 1) / 2), l = (rows[v] || '')[u]; if (l && l !== '.') { var nx = (u - 8) / 13, ny = (v - 7) / 8.4; dots.push([Math.round(p[0]) + x, Math.round(p[1]) + y, l, nx * c - ny * s, nx * s + ny * c]); } }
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
      function plate(t, k) { return Math.floor(t * k) % 2 ? 'e' : 'd'; }
      function leg(f, r, n, hind) {
        var k = T.pace(m.step, n, 3.8 * m.walk), g = f + k[0], up = k[1] * 0.9, dim = r < 0 ? 0.24 : 0, out = r < 0 ? -1 : 1, grp = 'leg' + (hind ? 'h' : 'f') + out, foot = S(g + 1, r, up), hip = B(f - (hind ? 1 : 0), r * 0.72, hind ? 15.5 : 16), D = r < 0 ? Math.min(-1, foot[2]) : Math.max(1, foot[2]);
        var pts = hind ? [hip, S(f + 4.4 + bf * 0.5 + k[0] * 0.5, r * 1.12 + out * low * 0.4, 8.4 + up * 0.7 + bu * 0.4), S(g - 2.4, r, 4.2 + up), S(g, r, 1.6 + up)] : [hip, S(f - 1.8 + bf * 0.5 + k[0] * 0.5, r * 1.1 + out * low * 0.5, 8.6 + up * 0.7 + bu * 0.4), S(g + 0.4, r, 3.8 + up), S(g + 0.6, r, 1.6 + up)];
        P.add(D, T.tube(pts, hind ? [5.4, 4.0, 2.2, 2.2] : [4.4, 3.2, 2.3, 2.3], function (t, n) { return t < 0.42 && n < 0 && n > -0.6 && !dim ? 'A' : 'a'; }), { dim: dim, cast: 'all', edge: 'all', grp: grp, shape: 'limb' });
        P.add(D + 0.01, { x: Math.round(foot[0]) - 3, y: Math.round(foot[1]) - 1, shape: 'flat', rows: ['.aAaaaa.', 'GaGaaGab'] }, { dim: dim, edge: 'all', grp: grp });
      }
      function flap(r) {      // open 0 でたたみ、1 で高く、左右へ広げる
        var o = Math.max(0, Math.min(1.06, m.open)), far = r < 0, s = B(3, r * 5, 23), w = T.mix([-3, 9, 33], [5, 16, 51], o), tips = far ? [T.mix([-15, 12, 29], [4, 37, 47], o), T.mix([-20, 11, 23], [0, 35, 31], o), T.mix([-18, 8, 17], [-12, 24, 20], o)] : [T.mix([-17, 11, 28], [0, 38, 52], o), T.mix([-20, 9, 21], [-7, 36, 33], o), T.mix([-17, 7, 15], [-10, 22, 18], o)];      // 奥の翼は、前の2本の指が頭の向こうへ回り、間の膜が見える
        w = B(w[0], w[1] * r, w[2]); tips = tips.map(function (p) { return B(p[0], p[1] * r, p[2]); });
        P.add(far ? -7 : 5.2, T.wing(s, w, tips, B(-7, r * 5, 20), function (bone, nth, t, arm) { return arm ? 'A' : bone ? 'a' : t > 0.72 ? 'm' : nth % 2 ? 'l' : 'L'; }), { dim: far ? 0.24 : 0, cast: 'down', grp: far ? 'wf' : 'wn' });
      }
      flap(-1); flap(1);
      leg(-8, -6, 1, true); leg(9, -5.6, 0, false); leg(-8, 6, 0, true); leg(9, 5.6, 1, false);
      /* 尾。根もとは胴の後ろ、先はこちらへ回して見せる */
      var tp = [B(-9, 0, 15.5), S(-19 + bf * 0.5, -1, 8 + bu * 0.3), S(-26, 4, 4.4 + m.tail * 0.3), S(-31, 12, 8 + m.tail)], tail = T.tube(tp, [6.0, 4.0, 2.5, 1.1], function (t, n) { return n > 0.40 ? plate(t, 14) : n < -0.70 && Math.floor(t * 12) % 2 ? 'G' : 'a'; }), e = tail.at(1);
      P.add(-12.1, T.leaf([e[0] + 1.6, e[1] + 1.0], [e[0] - 5.6, e[1] - 6.0], 5, function (t, n) { return n < -0.2 ? 'G' : 'g'; }, 0.36)); P.add(-12, tail, { grp: 'body', shape: 'limb' });
      /* 胴は、腰から胸への太い筒。胸だけは、こちらへ向いた丸みとして重ね、腹の板を見せる */
      P.add(0, T.tube([B(-10, 0, 15.5), B(-3, 0, 17.4), B(7, 0, 17.4)], [7.4, 8.4, 8.8], function (t, n) { return n < -0.84 && Math.floor(t * 8) % 2 ? 'G' : 'a'; }), { shape: 'limb', grp: 'body', cast: 'down' });
      var c0 = B(9.6, 0, 17), h = [18 + bf * 0.5 + m.head[0] * 1.25, 0, 40 + bu * 0.3 - m.head[1]], H = S(h[0], 0, h[2]);
      P.add(6, T.blob({ x: c0[0], wide: 18, tall: 19, z: 45.5 - c0[1] - 9.8, top: 2, tuck: 0.34, letter: function (n, u) { return n > 0.16 - u * 0.1 && n < 0.80 ? plate(u, 8) : 'a'; } }), { shape: 'limb', grp: 'body', cast: 'down' });
      /* 首。胸の上から出て、S字に曲がる。腹の板は、こちらを向いた前の面に続く */
      var neck = T.tube([B(8.4, 0, 21), B(14 + m.head[0] * 0.12, 0, 27 - m.head[1] * 0.18), B(13 + m.head[0] * 0.60, 0, 34 - m.head[1] * 0.62), [H[0] - 2.4, H[1] + 2, 0]], [6.8, 5.4, 4.2, 3.8], function (t, n) { return n > 0.08 && n < 0.84 ? plate(t, 9) : n < -0.72 && Math.floor(t * 10) % 2 ? 'G' : 'a'; });
      P.add(12.5, neck, { grp: 'body', shape: 'limb', cast: 'down', edge: 'down' });
      /* 頭と角。頭は首より相手の方を向く */
      var c = Math.cos(m.nod), s = Math.sin(m.nod); function on(x, y) { return [H[0] + x * c - y * s, H[1] + x * s + y * c]; }
      function horn(a, b, z, dim) { return [T.tube([on(a[0], a[1]), on(b[0], b[1]), on(z[0], z[1])], [2.2, 1.6, 0.6], function (t) { return Math.floor(t * 7) % 2 ? 'g' : 'G'; }), { dim: dim, cast: dim ? '' : 'down' }]; }
      var q = horn([3, -4.4], [1.0, -8.6], [-3.6, -11.4], 0.2); P.add(13, q[0], q[1]);      // 奥の角
      P.add(14, tilt(m.shut ? SHUT : FACE, H, m.nod), { grp: 'head', cast: 'down', edge: 'all' });
      q = horn([-4.6, -3.6], [-9.0, -7.0], [-14.4, -7.6], 0); P.add(15, q[0], q[1]);      // 手前の角
      return T.sink(P.list(), m.sink);
    }
  });
})();
