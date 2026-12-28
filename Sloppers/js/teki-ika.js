/* 敵: 空泳ぎのいか。いつも宙に浮いている敵（fly: true）。胴をふくらませて水…ではなく風を吸い、縮めて進む。
   たことの見分け: 胴が長くとがる、先にひれがある、足は短い8本と、長い触腕2本（先だけが広い）。体は斜めで、骨のように張りがある。
   数字の意味: up 浮く高さ / tilt 胴の傾き（度。正で前へ倒れる） / puff 胴のふくらみ / fin ひれの開き / whip 触腕 -1 引く 0 垂らす 1 前へ伸ばす / flow 足の流れ（正で後ろへなびく） / limp しおれ / turn 相手へ向き直る角度 / sink */
(function () {
  'use strict';
  var EYE = ['..EEEEEE..', '.EEYYYYEE.', 'EEwwIIIYEE', 'EwwwIEEIYE', 'EwwIEEEEYE', 'EYIIEEEEYE', 'EYIIIEEIYE', 'EEYyIIyYEE', '.EEYYYYEE.', '..EEEEEE..'], SHUT = ['..........', '..........', '..........', '..........', 'E........E', 'EE......EE', '.EEEEEEEE.', '...EEEE...', '..........', '..........'];
  TEKI.push({
    name: '空泳ぎのいか', monster: true, fly: true, size: { wide: 28, tall: 42, reach: 18 }, hp: 26,
    colors: { main: [338, 14, 95], sub: [350, 50, 78], skin: [30, 40, 92], metal: [338, 10, 96], eye: [208, 80, 78] },
    rest: { up: 6, tilt: 14, puff: 0, fin: 0.6, whip: 0, flow: 0, limp: 0, turn: 0, sink: 0 },
    soft: { flow: [150, 0.02], fin: [240, 0.006] },
    moves: {
      calm: { puff: 0.05 }, rise: { up: 8.4, puff: -0.05, flow: -0.6, fin: 0.9 },
      /* 移動: ふくらんで吸う → 縮んで押し出す。足は後ろへ流れる */
      sip: { up: 6.4, tilt: 10, puff: 0.15, flow: -1.6, fin: 1 }, jet: { up: 8, tilt: 34, puff: -0.12, flow: 6, fin: 0.2 }, glide: { up: 7.4, tilt: 26, puff: -0.04, flow: 4, fin: 0.5 },
      draw: { turn: -5, up: 9, tilt: -8, puff: 0.13, whip: -0.9, flow: -2.6, fin: 1 }, draw1: { turn: -5, up: 9.4, tilt: -13, puff: 0.16, whip: -1, flow: -3.4, fin: 1 },
      lash: { turn: 12, up: 5, tilt: 27, puff: -0.12, whip: 1, flow: 3, fin: 0.15 }, lash1: { turn: 12, up: 5, tilt: 25, puff: -0.09, whip: 0.92, flow: 2.4, fin: 0.25 },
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
    /* 足は、口のまわりの輪に8本。輪の上の場所から奥行きを出し、頭より奥の足は頭の後ろ、手前の足は頭の前に垂らす。
       ひれは背中側に付くので、手前のひれは大きく見え、奥のひれは胴の向こうに先だけが見える。目は頭の両わき。奥の目は、頭の縁からふくらんで見える
       普段の順は、奥から 奥の触腕 → 奥の足4本 → 奥のひれ → 胴 → 手前のひれ → 頭 → 手前の足4本 → 目 → 手前の触腕（目は、足の付け根に隠さない） */
    layers: function (m) {
      var T = Teki, a = m.tilt * Math.PI / 180, ux = -Math.sin(a) * 1, uy = -Math.cos(a), limp = m.limp, P = T.pile(), S = T.space(40 - m.turn, { x: 0 }), o = [17, 23 + 14 * limp], wave = 2 * Math.PI * (m.step || 0), fat = 1 + m.puff;
      /* 胴は、目の所（0）から、とがった先（1）まで。傾きは、先を後ろへ倒すので、前へ進む形になる */
      function on(u, v) { return [o[0] + ux * u - uy * v, o[1] + uy * u + ux * v]; }
      var len = 27 / Math.sqrt(fat);
      function fin(side) {      // ひれ。胴の先の両わきに、ひし形に張る。side 1 が奥、-1 が手前
        var far = side > 0, w = far ? 0.80 : 1.06, root = far ? 3 : 1.4, a0 = on(len * 0.46, side * root), t = on(len * (0.72 - 0.06 * m.fin), side * (8.5 + 5.4 * m.fin) * w - 0.6), e = on(len * 1.02, side * 0.2), c = on(len * 0.76, far ? 0 : 1.6), dots = [], Q = [a0, t, e, c];
        var lo = Q.reduce(function (a, p) { return [Math.min(a[0], p[0]), Math.min(a[1], p[1])]; }, [99, 99]).map(T.fine), hi = Q.reduce(function (a, p) { return [Math.max(a[0], p[0]), Math.max(a[1], p[1])]; }, [-99, -99]).map(T.fine);
        for (var py = Math.floor(lo[1]); py <= hi[1]; py++) for (var px = Math.floor(lo[0]); px <= hi[0]; px++) { var x = T.unit(px), y = T.unit(py), s = 0, ok = true; for (var i = 0; i < 4; i++) { var p = Q[i], q = Q[(i + 1) % 4], z = (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); if (z * s < 0) ok = false; if (z) s = z; } if (!ok) continue; var out = Math.abs((x - o[0]) * -uy + (y - o[1]) * ux); var lim = (6.5 + 4 * m.fin) * w, al = (x - o[0]) * ux + (y - o[1]) * uy; dots.push([px, py, out > lim ? 'd' : out > lim - 0.9 ? 'A' : out > 5 * w && al % 1.9 < 0.5 ? 'b' : 'a', side * (0.25 + out * 0.04) * -uy, -0.25]);      /* 縁は濃い色、付け根から縁へ細い筋 */ }
        P.add(far ? -1 : 1, { dots: dots }, { dim: far ? 0.20 : 0, grp: "fin" + side, cast: "all", edge: far ? '' : 'all' });
      }
      function arm(i) {      // 短い足。付け根から垂れて、外へ開き、先が後ろへ流れる
        var th = (i + 0.5) * Math.PI / 4, q = S(Math.cos(th), Math.sin(th), 0), k = q[0], d = q[2], s = on(-3 - d * 1.4, -k * 5.0), w = Math.sin(wave + i * 0.9) * 1.5 * (1 - limp), y = d * 1.5;
        var p = [s, [s[0] + k * 4.6 - m.flow * 0.4 + w * 0.4, s[1] + 5 + y * 0.4], [s[0] + k * 9.4 - m.flow * 1.2 + w, s[1] + 9.4 + y * 0.7], [s[0] + k * 12 - m.flow * 1.9 + w * 1.6, s[1] + 12.4 + y - Math.abs(k) * 1.8], [s[0] + k * 15.4 - m.flow * 2.2 + w * 1.8, s[1] + 12.6 + y - Math.abs(k) * 3.6]];
        if (limp) p = T.mix(p, [s, [s[0] + k * 5, 40 + d], [s[0] + k * 9, 42.4 + d], [s[0] + k * 13, 42.6 + d], [s[0] + k * 16, 42.8 + d]], limp);
        P.add(d < 0 ? d - 2 : d + 3, T.tube(p, [2.1, 1.9, 1.5, 1.1, 0.7], function (t, n, a) { return t > 0.86 ? 'd' : n * (k < 0 ? -1 : 1) > 0.45 ? (a % 1.6 < 0.8 ? 'G' : 'b') : a % 3.4 < 0.6 && n < 0 ? 'd' : 'a'; }), { dim: d < 0 ? 0.26 : 0, cast: 'all', edge: 'all', grp: 'arm' + i, shape: 'limb' });
      }
      function lash(i, dim) {      // 触腕。細く長く、先だけが広い
        var s = on(-2, i ? -4 : 1), w = Math.sin(wave + 1 + i * 2) * 2 * (1 - limp), v = i * 3.2;
        var hang = [s, [s[0] + 5 + v * 0.6, s[1] + 7], [s[0] + 4 + v + w * 0.6 - m.flow * 0.6, s[1] + 13 - v], [s[0] + 8.4 + v + w - m.flow, s[1] + 17.6 - v]], pull = [s, [s[0] + 5, s[1] + 4], [s[0] - 7 - v, s[1] + 8], [s[0] - 16 - v * 0.4, s[1] - 1 - v]], hit = [s, [s[0] + 10, s[1] + 5 - v * 0.4], [s[0] + 20, s[1] + 3 - v * 0.3], [s[0] + 29, s[1] + 5 - v * 0.6]];
        var p = m.whip < 0 ? T.mix(hang, pull, -m.whip) : T.mix(hang, hit, m.whip); if (limp) p = T.mix(p, [s, [s[0] + 8, 42 - v], [s[0] + 13 + v, 43.6 - v], [s[0] + 19 + v, 44 - v]], limp);
        P.add(i ? -4 : 6, T.tube(p, [1.1, 0.8, 0.7, 0.7, 0.8, 2.1, 1.9, 0.5], function (t, n, a, r) { return t > 0.68 ? (n > 0.1 ? (a % 1.5 < 0.8 && r % 1.2 < 0.8 ? 'G' : 'd') : n < -0.5 ? 'D' : 'd') : 'a'; }), { dim: dim, cast: 'all', grp: 'lash' + i, shape: 'limb' });
      }
      lash(1, 0.22); lash(0, 0); fin(1); fin(-1); for (var i = 0; i < 8; i++) arm(i);
      var g = [o, on(len * 0.3, 0), on(len * 0.6, 0), on(len * 0.86, 0), on(len * 1.02, 0)];
      P.add(0, T.tube(g, [6.2 * Math.sqrt(fat), 7.4 * fat, 6.6 * fat, 3.8 * fat, 1.0], function (t, n, a, r) {      // 背中の色の粒。先の方ほど大きく、数も多い
        var q = Math.floor(a / 2.2), u = r / 2.4 + (q & 1) * 0.5, k = Math.floor(u), h = Math.sin(q * 12.9 + k * 78.2) * 43758.5, z = h - Math.floor(h), d = Teki.hyp((u - k - 0.5) * 2.4, a - q * 2.2 - 1.1), size = (z - 0.35) * 1.5 * Math.min(1, t * 1.7) * (0.5 + 0.5 * Math.cos((n - 0.15) * 1.7));
        return t > 0.92 ? 'd' : t < 0.20 && t > 0.17 ? 'b' : t <= 0.23 && t >= 0.20 ? 'A' : d < size ? 'd' : 'a'; }), { grp: 'body', shape: 'limb', cast: 'down' });
      P.add(1.4, T.blob({ x: o[0] + 0.4, wide: 14, tall: 10, z: 45.5 - o[1] - 5.6, top: 2.6, tuck: 0.02 }), { grp: 'body', shape: 'limb', cast: 'down' });
      [-1.6, 5.6].forEach(function (x, i) { P.add(4.4, T.blob({ x: o[0] + x, wide: 7.4, tall: 7.6, z: 45.5 - o[1] - 3.4, top: 2, tuck: 0 }), { grp: 'body' }); P.add(4.5, T.stick(m.shut ? SHUT : EYE, [o[0] + x, o[1] - 0.4]), { grp: 'body' }); });
      return T.sink(P.list(), m.sink);
    }
  });
})();
