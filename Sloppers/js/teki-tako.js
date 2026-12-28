/* 敵: 陸歩きのたこ。丸くてひれの無い頭、8本の足ではって歩く。いかと違い、張りが無く、だらりと後ろへ垂れる。
   足は8本とも描く（奥の3本は暗く）。付け根は膜でつながり、先は巻く。裏に吸盤の色。
   数字の意味: body 体の [前後, 上下] / squash 頭の伸び / lean 頭の倒れ / whip 前の2本の足 -1 振り上げる 1 打つ / curl 足先の巻き / walk / flat つぶれ / turn 相手へ向き直る角度 / sink */
(function () {
  'use strict';
  var EYE = ['...EEEEEE...', '.EEyyyyyyEE.', 'EEwwIIIIIyEE', 'EwwwIIIIIIyE', 'EwIEEEEEEIyE', 'EyIEEEEEEIyE', 'EyIIIIIIIyYE', 'EEyyIIIyyYEE', '.EEYYYYYYEE.', '...EEEEEE...'], SHUT = ['............', '............', '............', '............', 'E..........E', 'EE........EE', '.EEE....EEE.', '...EEEEEE...', '............', '............'];      // 横に長い瞳
  TEKI.push({
    name: '陸歩きのたこ', monster: true, size: { wide: 34, tall: 36, reach: 15 }, hp: 34,
    colors: { main: [6, 66, 78], sub: [20, 34, 96], skin: [30, 40, 92], metal: [6, 40, 90], eye: [50, 78, 94] },
    rest: { body: [0, 0], squash: 1, lean: -5, whip: 0, curl: 1, walk: 0, flat: 0, turn: 0, sink: 0 },
    soft: { lean: [170, 0.012], squash: [330, 0.006], curl: [160, 0.02] },
    moves: {
      calm: { squash: 1.02 }, sag: { squash: 0.95, lean: -6.4, curl: 1.3, body: [0, 0.6] },
      go0: { body: [1.2, -0.8], squash: 1.04, lean: -8, walk: 1 }, go1: { body: [-0.8, 0.8], squash: 0.96, lean: -4, walk: 1, curl: 0.6 },
      draw: { turn: -5, body: [-3, 0.4], squash: 1.06, lean: -10, whip: -0.9, curl: 1.4 }, draw1: { turn: -5, body: [-3.8, 1.2], squash: 1.0, lean: -11.5, whip: -1, curl: 1.6 },
      slap: { turn: 12, body: [3.4, 0.4], squash: 0.97, lean: 1.5, whip: 1, curl: 0.2 }, slap1: { turn: 12, body: [3.0, 0.9], squash: 0.94, lean: 0, whip: 0.94, curl: 0.4 },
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
    /* 足は、口のまわりの輪に8本。輪の上の場所 [前, 手前] から、画面の場所と奥行きを出す。手前の足ほど下の行に着き、奥の足は頭の後ろの上の行に着く。前の2本（whip）が打つ足。
       普段の順は、奥から 奥の足3本 → 後ろの足 → 奥の打つ足 → 頭 → 膜 → 手前の足2本 → 目 → 手前の打つ足（目は、足の付け根に隠さない） */
    layers: function (m) {
      var T = Teki, bx = m.body[0], by = m.body[1], P = T.pile(), S = T.space(40 - m.turn, { near: 20 }), cx = 16 + bx, cy = 32 + by, wave = 2 * Math.PI * (m.step || 0), f = Math.max(0, Math.min(1, m.flat));
      function skin(t, n, a, r) {      // 裏は淡い色で、吸盤が並ぶ。表は、まばらな粒
        if (n > 0.34) { var f = a % 2.0; return n < 0.44 ? 'e' : f < 0.5 ? 'e' : f < 1.1 ? 'D' : 'd'; }
        var q = Math.floor(a / 2.6), h = Math.sin(q * 37.7) * 9173.1; h -= Math.floor(h); return Teki.hyp(a - q * 2.6 - 1.2, n * 2.6 + 0.6 + h * 1.6) < 0.62 ? 'A' : n > 0.20 ? 'b' : 'a';
      }
      /* i 輪の上の何番目か（0 と 7 が前の2本）。外へ下り、地面をはって、先が巻き上がる */
      function arm(i) {
        var th = (i + 0.5) * Math.PI / 4, F = Math.cos(th), R = Math.sin(th), w = T.pace(m.walk > 0.02 ? m.step : null, i, 2.8 * m.walk), c = m.curl + (m.walk > 0.02 ? 0 : Math.sin(wave + i * 1.3) * 0.35), up = w[1], q = S(F, R, 0), d = q[2], left = q[0] < 15.5 ? -1 : 1;
        function at(r, u, go) { return S(F * r + (go ? w[0] : bx), R * r, u + (go ? up : 0)); }
        var p = [at(6, (d < -0.2 ? 13 : 10.6) - by), at(12.5 + f, 8 - by * 0.6 - 2 * f), at(17 + 3 * f, 2.2, true), at(21 + 3 * f - c * 0.5, 1.8 + c * 1.0, true), at(22.2 + 3 * f - c * 1.6, 2.8 + c * 2.4, true)];
        P.add(d < -0.2 ? d - 4 : d + 6, T.tube(p, [4.0, 3.3, 2.6, 1.9, 0.9], function (t, n, a, r) { return skin(t, n * left, a, r * left); }), { dim: d < -0.2 ? 0.26 : 0, cast: 'all', edge: 'all', grp: 'arm' + i, shape: 'limb' });
      }
      function whip(i, dim) {      // 前の2本。普段は胸の前で巻き、攻撃で後ろへ振り上げ、前へ打つ。1 が奥
        var s = i ? [cx + 8, cy - 1] : [cx + 5, cy + 3], d = i * 3.4, y = i * -3;
        var rest = [s, [s[0] + 6, cy + 5 + y], [s[0] + 11 - d * 0.4, cy + 9.4 + y], [s[0] + 14.5 - d * 0.4, cy + 5.6 - m.curl + y], [s[0] + 11.6 - d * 0.4, cy + 3.6 - m.curl + y]], up = [s, [s[0] + 7, cy - 6], [s[0] + 8 - d, cy - 17], [s[0] + 1 - d, cy - 25 + d], [s[0] - 6 - d, cy - 24 + d]], hit = [s, [s[0] + 7, cy - 2], [s[0] + 15, cy + 2 + y], [s[0] + 21, cy + 5 + y], [s[0] + 26 - d, cy + 7.4 + y]];
        var low = [s, [s[0] + 6, 42 + y], [s[0] + 11, 43.4 + y], [s[0] + 15 - d, 43.8 + y], [s[0] + 18 - d, 44 + y]], p = T.mix(m.whip < 0 ? T.mix(rest, up, -m.whip) : T.mix(rest, hit, m.whip), low, f);
        P.add(i ? -1 : 9, T.tube(p, [3.9, 3.2, 2.5, 2.0, 1.1], skin), { dim: dim, cast: 'all', edge: 'all', grp: 'whip' + i, shape: 'limb' });
      }
      for (var i = 1; i < 7; i++) arm(i); whip(1, 0.24); whip(0, 0);
      var head = T.blob({ x: cx - 1.5, wide: 25, tall: 27 - 7 * f, z: Math.max(0, 12.5 - by), squash: m.squash, lean: m.lean, bulge: -0.13, top: 2.5, tuck: 0.16, letter: function (n, u) { var q = [[-0.10, 0.82, 0.13], [-0.46, 0.66, 0.10], [0.12, 0.64, 0.07], [0.44, 0.84, 0.08]]; for (var i = 0; i < q.length; i++) { var e = Teki.hyp((n - q[i][0]) * 0.8, u - q[i][1]) / q[i][2]; if (e < 0.66) return 'A'; if (e < 1) return u < q[i][1] ? 'b' : 'A'; }      // 頭のまだら。縁を少し沈めて、皮のでこぼこに見せる
        var a = Math.floor(n * 6 + 9), b = Math.floor(u * 11), h = Math.sin(a * 91.7 + b * 47.3) * 7919; h -= Math.floor(h); return h > 0.72 && Teki.hyp(n * 6 + 9 - a - 0.5, (u * 11 - b - 0.5) * 1.2) < 0.34 ? 'A' : 'a'; } });
      P.add(0, head, { grp: 'body', shape: 'limb', cast: 'down' });
      P.add(1, T.blob({ x: cx + 0.5, wide: 21, tall: 11, z: Math.max(0, 8 - by), top: 3, tuck: -0.10 }), { grp: 'body', shape: 'limb' });      // 足の付け根の膜
      [0.12, 0.86].forEach(function (n) { var p = head.at(n, 0.28); P.add(8, T.blob({ x: p[0], wide: 9, tall: 9, z: 45.5 - p[1] - 3.8, top: 2.2, tuck: 0 }), { grp: 'body' }); P.add(8.1, T.stick(m.shut ? SHUT : EYE, [p[0], p[1] - 0.4]), { grp: 'body' }); });      // 目は、頭からふくらんだ所にある。奥の目は、頭の縁からはみ出す
      return T.sink(P.list(), m.sink);
    }
  });
})();
