/* 敵: 忘れられた番兵ロボ。遺跡に置き去りの、象牙色の鉄の番人。大きな腕、短い脚、こけ。
   硬い物なので、つぶさない・伸ばさない。関節だけで動き、動き終わりにきちっと止まる。重い物ほど、戻りが遅い。
   攻撃は、腕の中の棒（ピストン）が伸びる突き。蒸気も光も描かない。
   数字の意味: body 胴の [前後, 上下] / tip 胴の傾き（行ごとに横へずらす） / near far 手前と奥のこぶしの [前後, 上下]（肩からの場所） / rod 腕の棒が伸びた長さ / walk / sink */
(function () {
  'use strict';
  var CHEST = [
    '......DDDDDDDDDD......',
    '....AAAAAAAAAAAAAa....',
    '..aAAAAAAAAAAAAAAaaa..',
    '.aaAAllllllllllllaaab.',
    '.aaalllllllllllllllab.',
    'aaaalllllllllllllllabb',
    'aaaalllllllllllllllabb',
    'aaaalllllllllllllllabb',
    'aaaaallllllllllllaaabb',
    'aaaaaaaaaaaaaaaaaaaabb',
    'cccccccccccccccccccccc',
    'aaDDDaaaaaaaaaaaDDDabb',
    'aaDDDaagggggggaaDDDabb',
    'aaaaaaagoooooggaaaaabb',
    '.aaaaaagggggggaaaaabb.',
    '.baaaaaaaaaaaaaaaabbb.',
    '...bbbbbbbbbbbbbbbb...'];
  var FIST = ['.aaaaaaa.', 'aAAAAaaab', 'aAAaaaaab', 'aAaaaaaab', 'DDDDDDDDe', 'aaaaaaabb', 'aaaaaaabb', '.bbbbbbb.'];
  var FOOT = ['..aaaaa...', '.aAAaaaa..', 'aAAaaaaaab', 'aaaaaaaabb', 'gggggggggo'];
  var EYE = ['wII', 'IIY', 'IIY', '.Y.'], SHUT = ['...', '...', 'YYY', '...'];
  TEKI.push({
    name: '忘れられた番兵ロボ', monster: true, size: { wide: 32, tall: 38, reach: 15 }, hp: 48,
    colors: { main: [44, 20, 82], sub: [92, 44, 50], skin: [30, 40, 92], metal: [212, 14, 56], leather: [216, 34, 24], eye: [172, 74, 96] },
    rest: { body: [0, 0], tip: 0, near: [-2.4, 13], far: [3, 12.4], rod: 0, walk: 0, sink: 0 },
    soft: { tip: [620, 0.0006] },
    moves: {
      calm: {}, hum: { body: [0, 0.9], near: [-2.4, 13.4], far: [3, 12.8] },
      go0: { body: [0.4, 1.5], tip: 1.2, near: [-5, 12.0], far: [6, 11.4], walk: 1 }, go1: { body: [0.4, 0], tip: 0.4, near: [1.4, 12.4], far: [-0.6, 12.4], walk: 1 }, go2: { body: [0.4, 1.5], tip: 1.2, near: [6, 11.4], far: [-5, 12.0], walk: 1 },
      /* 攻撃: 胴をひねるように腕を引ききって、止まる（長く） → 腰が前へ出て、棒が一気に伸びる → 伸びたまま残し、棒を縮めてから、腕を戻す */
      cock: { body: [-1.6, 1.6], tip: -2.0, near: [-12, 4.4], far: [9, 6.4] }, cock1: { body: [-2.4, 2.2], tip: -2.8, near: [-14, 3.8], far: [9.6, 6.0] },
      punch: { body: [4.0, 2.4], tip: 3.6, near: [15, 8.2], rod: 13, far: [-6, 9.6] }, punch1: { body: [3.8, 2.8], tip: 3.2, near: [14.6, 8.8], rod: 12.2, far: [-6, 10] }, reel: { body: [2.0, 1.8], tip: 1.4, near: [11.6, 9.4], rod: 0, far: [-2, 11] },
      dent: { shut: true, body: [-3.4, 0.6], tip: -4.4, near: [3, 11.0], far: [7, 9.6] }, dent1: { shut: true, body: [-2.8, 1.0], tip: -3.0, near: [1.4, 12.0], far: [5, 11] }, back: { body: [0.4, 1.4], tip: 1.4, near: [-3.4, 12.6], far: [2, 12.6] },
      /* 倒れる: 力が抜けて腕が落ち、腰が砕けて座りこみ、地面へ沈む */
      slack: { shut: true, body: [0.4, 3.4], tip: 2.4, near: [1.2, 13.4], far: [4, 12.6] }, sit: { shut: true, body: [0.4, 9.4], tip: 4.2, near: [2.4, 10.6], far: [6, 10] }, gone: { shut: true, body: [0.4, 9.4], tip: 4.2, near: [2.4, 10.6], far: [6, 10], sink: 34 }
    },
    clips: {
      stand: { dur: 2.4, loop: true, rate: 30, keys: [[0, 'calm'], [1.0, 'calm'], [1.2, 'hum'], [2.2, 'hum']] },
      move: { dur: 2.20, rate: 60, step: 2, go: { far: 0.95, beats: [[0.06, 0.40], [0.60, 0.95], [1.15, 1.50], [1.70, 2.05]] },
        keys: [[0, 'calm'], [0.22, 'go1'], [0.42, 'go0'], [0.55, 'go0'], [0.78, 'go1'], [0.97, 'go2'], [1.10, 'go2'], [1.33, 'go1'], [1.52, 'go0'], [1.65, 'go0'], [1.88, 'go1'], [2.06, 'calm'], [2.20, 'calm']] },
      attack: { dur: 1.80, rate: 60, marks: { hit: 0.86 }, keys: [[0, 'calm'], [0.36, 'cock'], [0.52, 'cock1'], [0.78, 'cock1'], [0.86, 'punch'], [0.94, 'punch1'], [1.22, 'punch1'], [1.44, 'reel'], [1.70, 'calm'], [1.80, 'calm']] },
      hurt: { dur: 0.76, rate: 60, keys: [[0, 'dent'], [0.10, 'dent1'], [0.28, 'back'], [0.46, 'calm'], [0.76, 'calm']] },
      down: { dur: 1.80, rate: 60, keys: [[0, 'dent'], [0.14, 'dent1'], [0.40, 'slack'], [0.62, 'slack'], [0.80, 'sit'], [1.10, 'sit'], [1.80, 'gone']] },
      rise: { dur: 1.60, rate: 60, keys: [[0, 'gone'], [0.62, 'sit'], [0.86, 'sit'], [1.14, 'hum'], [1.36, 'calm'], [1.60, 'calm']] }
    },
    layers: function (m, limb) {
      var T = Teki, bx = Math.round(m.body[0]), by = Math.round(m.body[1]), tip = m.tip, L = [], H = CHEST.length, top = 14 + by;
      function lean(y) { return Math.round(tip * (1 - y / (H - 1))); }      // 上の行ほど大きくずれる
      function leg(x, n, dim) {
        var k = T.pace(m.step, n, 3.0 * m.walk), f = Math.round(x + k[0]), up = Math.round(k[1]), g = 'leg' + n; k = [x + bx, 30 + by, f + 1, 41 - up];
        L.push([limb(k[0], k[1], k[2], k[3], 'ggGgggGggg', 4.2, 1, 12.5), { dim: dim, cast: 'all', grp: g }]);
        L.push([{ x: f - 4, y: 41 - up, shape: 'body', rows: FOOT }, { dim: dim, cast: 'all', grp: g }]);
      }
      function arm(s, h, dim, rod, g) {
        var p = [s[0] + h[0], s[1] + h[1]], fwd = h[0] > 6 && h[1] < 9, q = rod > 0.5 ? [p[0], p[1]] : p, e = [p[0] + rod, p[1]];
        L.push([limb(s[0], s[1], q[0], q[1], 'gGggggGgg', 3.6, h[0] < -6 ? 1 : -1, rod > 0.5 ? 17 : 14), { dim: dim, cast: 'all', grp: g }]);
        if (rod > 0.5) L.push([T.tube([[p[0] - 1, p[1]], [e[0], e[1]]], [1.5, 1.5], function (t, n) { return n < -0.2 ? 'G' : 'g'; }), { dim: dim, grp: g }]);
        if (rod > 0.5) L.push([{ x: Math.round(p[0]) - 3, y: Math.round(p[1]) - 3, shape: 'body', rows: ['aaaa', 'aAab', 'aaab', 'DDDe', 'aaab', 'aabb'] }, { dim: dim, cast: 'all', grp: g }]);
        L.push([{ x: Math.round(e[0]) - 4, y: Math.round(e[1]) - 3, shape: 'body', rows: FIST }, { dim: dim, cast: 'all', edge: 'all', grp: g + 'f' }]);
      }
      var sh = 7; function at(x) { return [x + bx + lean(sh), top + sh]; }
      arm(at(23), m.far, 0.24, 0, 'af');
      leg(20, 1, 0.22);
      L.push([{ x: 9 + bx, y: 29 + by, shape: 'body', rows: ['ggggggggggg', 'goooooooogo', '.ggggggggo.'] }, { grp: 'hip' }]);
      leg(11, 0, 0);
      L.push([{ x: 4 + bx, y: top, shape: 'body', rows: CHEST }, { cast: 'down', edge: 'all', grp: 'chest', shear: lean }]);
      L.push([{ x: 6 + bx + lean(0), y: top - 6, shape: 'flat', rows: ['..g', '..g', '.gG', '.go', 'ggg', 'gGg'] }, { grp: 'ant' }]);      // 折れた角の棒
      L.push([{ x: 3 + bx + lean(1), y: top, shape: 'flat', rows: ['...DDDDd', '..DDDddde', '.DDddde..', '.Ddde....', '..de.....'] }, { grp: 'chest' }]);      // 肩に積もったこけ
      [11, 17].forEach(function (x) { L.push([T.stick(m.shut ? SHUT : EYE, [x + bx + lean(5) + 1, top + 5.5]), { grp: 'chest' }]); });
      L.push([T.blob({ x: 6 + bx + lean(sh), wide: 10, tall: 10, z: 45.5 - (top + sh + 5), top: 2.4, tuck: 0, letter: function (n, u) { return u > 0.42 && u < 0.56 ? 'c' : 'a'; } }), { cast: 'all', edge: 'all', grp: 'pad' }]);
      arm(at(6), m.near, 0, Math.max(0, m.rod), 'an');
      return T.sink(L, m.sink);
    }
  });
})();
