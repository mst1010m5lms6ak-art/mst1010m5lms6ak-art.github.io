/* 敵: 陸歩きのたこ。丸くてひれの無い頭、8本の足ではって歩く。いかと違い、張りが無く、だらりと後ろへ垂れる。
   足は8本とも描く（奥の3本は暗く）。付け根は膜でつながり、先は巻く。裏に吸盤の色。
   数字の意味: body 体の [前後, 上下] / squash 頭の伸び / lean 頭の倒れ / whip 前の2本の足 -1 振り上げる 1 打つ / curl 足先の巻き / walk / flat つぶれ / sink */
(function () {
  'use strict';
  var EYE = ['.EEEE.', 'EwIIIE', 'EIEEEE', 'EYIIYE', '.EEEE.'], SHUT = ['......', '......', 'E....E', '.EEEE.', '......'];      // 横に長い瞳
  TEKI.push({
    name: '陸歩きのたこ', monster: true, size: { wide: 34, tall: 36, reach: 15 }, hp: 34,
    colors: { main: [6, 66, 78], sub: [20, 34, 96], skin: [30, 40, 92], metal: [6, 40, 90], eye: [50, 78, 94] },
    rest: { body: [0, 0], squash: 1, lean: -5, whip: 0, curl: 1, walk: 0, flat: 0, sink: 0 },
    soft: { lean: [170, 0.012], squash: [330, 0.006], curl: [160, 0.02] },
    moves: {
      calm: { squash: 1.02 }, sag: { squash: 0.95, lean: -6.4, curl: 1.3, body: [0, 0.6] },
      go0: { body: [1.2, -0.8], squash: 1.04, lean: -8, walk: 1 }, go1: { body: [-0.8, 0.8], squash: 0.96, lean: -4, walk: 1, curl: 0.6 },
      draw: { body: [-3, 0.4], squash: 1.06, lean: -10, whip: -0.9, curl: 1.4 }, draw1: { body: [-3.8, 1.2], squash: 1.0, lean: -11.5, whip: -1, curl: 1.6 },
      slap: { body: [3.4, 0.4], squash: 0.97, lean: 1.5, whip: 1, curl: 0.2 }, slap1: { body: [3.0, 0.9], squash: 0.94, lean: 0, whip: 0.94, curl: 0.4 },
      dent: { shut: true, body: [-3.4, 0.6], squash: 0.90, lean: -13, curl: 2 }, dent1: { shut: true, body: [-2.6, 0.8], squash: 0.94, lean: -10, curl: 1.8 }, back: { shut: true, body: [0.6, 0], squash: 1.06, lean: -1, curl: 0.6 },
      melt: { shut: true, body: [0, 4], squash: 0.90, lean: -8, flat: 0.5, curl: 0.4 }, pool: { shut: true, body: [0, 7], squash: 0.84, lean: -9, flat: 1, curl: 0 }, gone: { shut: true, body: [0, 7], squash: 0.80, lean: -9, flat: 1, curl: 0, sink: 30 }
    },
    clips: {
      stand: { dur: 2.8, loop: true, rate: 30, step: 1, keys: [[0, 'calm'], [1.3, 'sag']] },
      move: { dur: 1.80, rate: 60, step: 2, go: { far: 1.0, beats: [[0.06, 0.44], [0.50, 0.88], [0.94, 1.32], [1.36, 1.74]] }, keys: [[0, 'calm'], [0.22, 'go0'], [0.45, 'go1'], [0.67, 'go0'], [0.90, 'go1'], [1.12, 'go0'], [1.35, 'go1'], [1.57, 'go0'], [1.80, 'calm']] },
      attack: { dur: 1.55, rate: 60, step: 1, marks: { hit: 0.74 }, keys: [[0, 'calm'], [0.34, 'draw'], [0.64, 'draw1'], [0.74, 'slap'], [0.84, 'slap1'], [1.06, 'slap1'], [1.30, 'sag'], [1.55, 'calm']] },
      hurt: { dur: 0.80, rate: 60, keys: [[0, 'dent'], [0.11, 'dent1'], [0.28, 'back'], [0.50, 'calm'], [0.80, 'calm']] },
      down: { dur: 1.60, rate: 60, keys: [[0, 'dent'], [0.12, 'dent1'], [0.42, 'melt'], [0.70, 'pool'], [0.96, 'pool'], [1.60, 'gone']] },
      rise: { dur: 1.40, rate: 60, keys: [[0, 'gone'], [0.54, 'pool'], [0.84, 'melt'], [1.06, 'back'], [1.40, 'calm']] }
    },
    layers: function (m) {
      var T = Teki, bx = m.body[0], by = m.body[1], L = [], cx = 16 + bx, cy = 33 + by, wave = 2 * Math.PI * (m.step || 0), f = Math.max(0, Math.min(1, m.flat));
      function skin(t, n) { return n > 0.40 ? (Math.floor(t * 13) % 2 ? 'd' : 'D') : 'a'; }
      /* k は足の向き -1 後ろ〜1 前。外へ下り、地面をはって、先が巻き上がる */
      function arm(k, i, dim) {
        var w = T.pace(m.walk > 0.02 ? m.step : null, i, 2.6 * m.walk), side = k < 0 ? -1 : 1, x = 16 + k * (12 + 3 * f) + w[0], up = w[1], c = m.curl + (m.walk > 0.02 ? 0 : Math.sin(wave + i * 1.3) * 0.35), a = Math.abs(k);
        var p = [[cx + k * 7, cy], [mix(cx + k * 9, x, 0.6) + side * 1.4, cy + 4.6 + 1.4 * f], [x + side * 1.8, 43.2 - up], [x + side * (5.6 - c * 0.4), 43.0 - up - c * 1.0], [x + side * (6.8 - c * 1.4), 41.6 - up - c * 2.4]];
        L.push([T.tube(p, [4.0, 3.3, 2.5, 1.9, 0.9], function (t, n) { return skin(t, n * side); }), { dim: dim, cast: 'all', edge: 'all', grp: 'arm' + i, shape: 'limb' }]);
      }
      function mix(a, b, k) { return a + (b - a) * k; }
      function whip(i, dim) {      // 前の2本。普段は胸の前で巻き、攻撃で後ろへ振り上げ、前へ打つ
        var s = [cx + 7 - i, cy - 1 + i], d = i * 3;
        var rest = [s, [s[0] + 6, cy + 4], [s[0] + 11 - d, cy + 8.4], [s[0] + 14.5 - d, cy + 4.6 - m.curl], [s[0] + 11.6 - d, cy + 2.6 - m.curl]], up = [s, [s[0] + 7, cy - 6], [s[0] + 8 - d, cy - 17], [s[0] + 1 - d, cy - 25 + d], [s[0] - 6 - d, cy - 24 + d]], hit = [s, [s[0] + 7, cy - 2], [s[0] + 14, cy + 1 + d * 0.6], [s[0] + 20, cy + 4 + d * 0.6], [s[0] + 24.6 - d, cy + 6.4 + d * 0.5]];
        var low = [s, [s[0] + 6, 42], [s[0] + 11, 43.4], [s[0] + 15 - d, 43.8], [s[0] + 18 - d, 44]], p = T.mix(m.whip < 0 ? T.mix(rest, up, -m.whip) : T.mix(rest, hit, m.whip), low, f);
        L.push([T.tube(p, [3.9, 3.2, 2.5, 2.0, 1.1], skin), { dim: dim, cast: 'all', edge: 'all', grp: 'whip' + i, shape: 'limb' }]);
      }
      arm(-0.55, 1, 0.26); arm(0.10, 2, 0.28); whip(1, 0.24); arm(0.62, 3, 0.24);
      var head = T.blob({ x: cx - 1.5, wide: 25, tall: 27 - 7 * f, z: Math.max(0, 11.5 - by), squash: m.squash, lean: m.lean, bulge: -0.13, top: 2.5, tuck: 0.16, letter: function (n, u) { var q = [[-0.30, 0.80, 0.13], [-0.62, 0.62, 0.10], [-0.10, 0.62, 0.07], [0.32, 0.84, 0.08]]; return q.some(function (s) { return Math.hypot((n - s[0]) * 0.8, u - s[1]) < s[2]; }) ? 'A' : 'a'; } });
      arm(-1, 4, 0); 
      L.push([head, { grp: 'body', shape: 'limb', cast: 'down' }]);
      L.push([T.blob({ x: cx + 0.5, wide: 21, tall: 11, z: Math.max(0, 7 - by), top: 3, tuck: -0.10 }), { grp: 'body', shape: 'limb' }]);      // 足の付け根の膜
      arm(-0.42, 5, 0); arm(0.24, 6, 0);
      whip(0, 0);
      [0.10, 0.74].forEach(function (n, i) { var p = head.at(n, 0.24); L.push([T.blob({ x: p[0], wide: i ? 8.4 : 9.4, tall: 9, z: 45.5 - p[1] - 3.8, top: 2.2, tuck: 0 }), { grp: 'body' }]); L.push([T.stick(m.shut ? SHUT : EYE, [p[0], p[1] - 0.4]), { grp: 'body' }]); });      // 目は、頭からふくらんだ所にある
      return T.sink(L, m.sink);
    }
  });
})();
