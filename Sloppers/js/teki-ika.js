/* 敵: 空泳ぎのいか。いつも宙に浮いている敵（fly: true）。胴をふくらませて水…ではなく風を吸い、縮めて進む。
   たことの見分け: 胴が長くとがる、先にひれがある、足は短い8本と、長い触腕2本（先だけが広い）。体は斜めで、骨のように張りがある。
   数字の意味: up 浮く高さ / tilt 胴の傾き（度。正で前へ倒れる） / puff 胴のふくらみ / fin ひれの開き / whip 触腕 -1 引く 0 垂らす 1 前へ伸ばす / flow 足の流れ（正で後ろへなびく） / limp しおれ / sink */
(function () {
  'use strict';
  var EYE = ['.EEE.', 'EwIYE', 'EwIYE', 'EIYYE', '.EEE.'], SHUT = ['.....', '.....', 'E...E', '.EEE.', '.....'];
  TEKI.push({
    name: '空泳ぎのいか', monster: true, fly: true, size: { wide: 28, tall: 42, reach: 18 }, hp: 26,
    colors: { main: [338, 14, 95], sub: [350, 50, 78], skin: [30, 40, 92], metal: [338, 10, 96], eye: [208, 80, 78] },
    rest: { up: 6, tilt: 14, puff: 0, fin: 0.6, whip: 0, flow: 0, limp: 0, sink: 0 },
    soft: { flow: [150, 0.02], fin: [240, 0.006] },
    moves: {
      calm: { puff: 0.05 }, rise: { up: 8.4, puff: -0.05, flow: -0.6, fin: 0.9 },
      /* 移動: ふくらんで吸う → 縮んで押し出す。足は後ろへ流れる */
      sip: { up: 6.4, tilt: 10, puff: 0.15, flow: -1.6, fin: 1 }, jet: { up: 8, tilt: 34, puff: -0.12, flow: 6, fin: 0.2 }, glide: { up: 7.4, tilt: 26, puff: -0.04, flow: 4, fin: 0.5 },
      draw: { up: 9, tilt: -8, puff: 0.13, whip: -0.9, flow: -2.6, fin: 1 }, draw1: { up: 9.4, tilt: -13, puff: 0.16, whip: -1, flow: -3.4, fin: 1 },
      lash: { up: 5, tilt: 27, puff: -0.12, whip: 1, flow: 3, fin: 0.15 }, lash1: { up: 5, tilt: 25, puff: -0.09, whip: 0.92, flow: 2.4, fin: 0.25 },
      dent: { shut: true, up: 7.6, tilt: -22, puff: -0.13, flow: 5, fin: 0.1, whip: 0.3 }, dent1: { shut: true, up: 7, tilt: -14, puff: -0.06, flow: 3, fin: 0.3, whip: 0.2 },
      fall: { shut: true, up: 1.0, tilt: 26, puff: -0.05, fin: 0.2, limp: 0.6 }, lie: { shut: true, up: 0, tilt: 58, puff: 0.02, fin: 0.1, limp: 1 }, gone: { shut: true, up: 0, tilt: 60, puff: 0, fin: 0, limp: 1, sink: 34 }
    },
    clips: {
      stand: { dur: 2.6, loop: true, rate: 30, step: 1, keys: [[0, 'calm'], [1.2, 'rise']] },
      move: { dur: 1.50, rate: 60, step: 1, go: { far: 1.5, beats: [[0.30, 0.96]] }, keys: [[0, 'calm'], [0.28, 'sip'], [0.44, 'jet'], [0.80, 'glide'], [1.18, 'calm'], [1.50, 'calm']] },
      attack: { dur: 1.50, rate: 60, step: 1, marks: { hit: 0.72 }, keys: [[0, 'calm'], [0.30, 'draw'], [0.62, 'draw1'], [0.72, 'lash'], [0.82, 'lash1'], [0.98, 'lash1'], [1.24, 'glide'], [1.50, 'calm']] },
      hurt: { dur: 0.78, rate: 60, keys: [[0, 'dent'], [0.12, 'dent1'], [0.40, 'calm'], [0.78, 'calm']] },
      down: { dur: 1.60, rate: 60, keys: [[0, 'dent'], [0.14, 'dent1'], [0.46, 'fall'], [0.66, 'lie'], [0.96, 'lie'], [1.60, 'gone']] },
      rise: { dur: 1.40, rate: 60, keys: [[0, 'gone'], [0.52, 'lie'], [0.86, 'fall'], [1.14, 'rise'], [1.40, 'calm']] }
    },
    layers: function (m) {
      var T = Teki, a = m.tilt * Math.PI / 180, ux = -Math.sin(a) * 1, uy = -Math.cos(a), limp = m.limp, L = [], o = [17, 23 + 14 * limp], wave = 2 * Math.PI * (m.step || 0), fat = 1 + m.puff;
      /* 胴は、目の所（0）から、とがった先（1）まで。傾きは、先を後ろへ倒すので、前へ進む形になる */
      function on(u, v) { return [o[0] + ux * u - uy * v, o[1] + uy * u + ux * v]; }
      var len = 27 / Math.sqrt(fat);
      function fin(side, dim) {      // ひれ。胴の先の両わきに、ひし形に張る
        var a0 = on(len * 0.50, side * 4), t = on(len * (0.74 - 0.06 * m.fin), side * (8.5 + 5 * m.fin)), e = on(len * 1.04, side * 0.4), c = on(len * 0.78, 0), dots = [], P = [a0, t, e, c];
        for (var y = -30; y < 46; y++) for (var x = -20; x < 50; x++) { var s = 0, ok = true; for (var i = 0; i < 4; i++) { var p = P[i], q = P[(i + 1) % 4], z = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); if (z * s < 0) ok = false; if (z) s = z; } if (!ok) continue; var far = Math.abs((x - o[0]) * -uy + (y - o[1]) * ux); dots.push([x, y, far > 6.5 + 4 * m.fin ? "d" : "a", side * 0.25 * -uy, -0.25]); }
        L.push([{ dots: dots }, { dim: dim, grp: "fin" + side, cast: "down" }]);
      }
      function arm(i, dim) {      // 短い足。付け根から垂れて、先が後ろへ流れる
        var k = i / 7 * 2 - 1, s = on(-3, -k * 5.4), w = Math.sin(wave + i * 0.9) * 1.5 * (1 - limp);
        var p = [s, [s[0] + k * 4.6 - m.flow * 0.4 + w * 0.4, s[1] + 5], [s[0] + k * 10 - m.flow * 1.2 + w, s[1] + 9.4], [s[0] + k * 12.6 - m.flow * 1.9 + w * 1.6, s[1] + 12.6 - Math.abs(k) * 1.6], [s[0] + k * 16 - m.flow * 2.2 + w * 1.8, s[1] + 13.0 - Math.abs(k) * 3]];
        if (limp) p = T.mix(p, [s, [s[0] + k * 5, 41], [s[0] + k * 9, 43.4], [s[0] + k * 13, 43.8], [s[0] + k * 16, 44]], limp);
        L.push([T.tube(p, [2.0, 1.8, 1.4, 1.0, 0.6], function (t, n) { return t > 0.82 ? 'd' : 'a'; }), { dim: dim, cast: 'all', edge: 'all', grp: 'arm' + i, shape: 'limb' }]);
      }
      function lash(i, dim) {      // 触腕。細く長く、先だけが広い
        var s = on(-2, i ? -4 : 1), w = Math.sin(wave + 1 + i * 2) * 2 * (1 - limp), v = i * 3.2;
        var hang = [s, [s[0] + 5 + v * 0.6, s[1] + 7], [s[0] + 4 + v + w * 0.6 - m.flow * 0.6, s[1] + 13], [s[0] + 8.4 + v + w - m.flow, s[1] + 17.6]], pull = [s, [s[0] + 5, s[1] + 4], [s[0] - 7 - v, s[1] + 8], [s[0] - 16 - v * 0.4, s[1] - 1 - v]], hit = [s, [s[0] + 10, s[1] + 5 - v * 0.4], [s[0] + 20, s[1] + 3 + v * 0.5], [s[0] + 29, s[1] + 5 + v * 0.8]];
        var p = m.whip < 0 ? T.mix(hang, pull, -m.whip) : T.mix(hang, hit, m.whip); if (limp) p = T.mix(p, [s, [s[0] + 8, 42], [s[0] + 13 + v, 43.6], [s[0] + 19 + v, 44]], limp);
        L.push([T.tube(p, [1.1, 0.8, 0.7, 0.7, 0.8, 2.1, 1.9, 0.5], function (t, n) { return t > 0.68 ? (n > 0.25 ? 'G' : 'd') : 'a'; }), { dim: dim, cast: 'all', grp: 'lash' + i, shape: 'limb' }]);
      }
      lash(1, 0.22); [1, 3, 4, 6].forEach(function (i) { arm(i, 0.26); }); fin(1, 0.16);
      var g = [o, on(len * 0.3, 0), on(len * 0.6, 0), on(len * 0.86, 0), on(len * 1.02, 0)];
      if (m.puff > -9) fin(-1, 0);
      L.push([T.tube(g, [6.2 * Math.sqrt(fat), 7.4 * fat, 6.6 * fat, 3.8 * fat, 1.0], function (t, n) { var q = Math.floor(t * 9), k = Math.floor((n + 1) * 3.4 + (q % 2) * 0.5); return t > 0.90 || t > 0.36 && n < 0.35 && n > -0.62 && (q * 3 + k * 5) % 7 === 0 ? 'd' : t < 0.20 && t > 0.15 ? 'b' : 'a'; }), { grp: 'body', shape: 'limb', cast: 'down' }]);
      [0, 7, 2, 5].forEach(function (i) { arm(i, 0); });
      L.push([T.blob({ x: o[0] + 0.4, wide: 14, tall: 10, z: 45.5 - o[1] - 5.6, top: 2.6, tuck: 0.02 }), { grp: 'body', shape: 'limb', cast: 'down' }]);
      [-2.6, 4.4].forEach(function (x) { L.push([T.stick(m.shut ? SHUT : EYE, [o[0] + x + (x > 0 ? 0.4 : 0), o[1] - 0.4]), { grp: 'body' }]); });
      lash(0, 0);
      return T.sink(L, m.sink);
    }
  });
})();
