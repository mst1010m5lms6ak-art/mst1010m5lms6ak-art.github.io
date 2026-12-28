/* 敵: 忘れられた番兵ロボ。遺跡に置き去りの、象牙色の鉄の番人。大きな腕、短い脚、こけ。
   硬い物なので、つぶさない・伸ばさない。関節だけで動き、動き終わりにきちっと止まる。重い物ほど、戻りが遅い。
   攻撃は、腕の中の棒（ピストン）が伸びる突き。蒸気も光も描かない。
   数字の意味: body 胴の [前後, 上下] / tip 胴の傾き（行ごとに横へずらす） / near far 手前と奥のこぶしの [前後, 上下]（肩からの場所） / rod 腕の棒が伸びた長さ / walk / turn 相手へ向き直る角度 / sink */
(function () {
  'use strict';
  var EYE = ['.wwIII.', 'wwIIIIy', 'wIIIIIy', 'IIIIIIy', 'IIIIIyY', 'IIIIyyY', '.yyyYY.', '..YYY..'], SHUT = ['.......', '.......', '.......', '.......', 'YYYYYYY', 'yyyyyyy', '.......', '.......'];
  function rnd(x, y) { var s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); }
  /* 角を丸めた四角の、縁までの長さ。中が負、外が正 */
  function box(x, y, w, h, r) { var a = Math.abs(x) - w / 2 + r, b = Math.abs(y) - h / 2 + r; return Teki.hyp(Math.max(a, 0), Math.max(b, 0)) + Math.min(0, Math.max(a, b)) - r; }
  /* びょう。1つは人のドット1つ分（細かいドット4つ）。左上が光り、右下が沈む */
  function bolt(x, y, X, Y) { var a = x - X, b = y - Y; return a < -0.5 || a >= 0.5 || b < -0.5 || b >= 0.5 ? '' : a < 0 && b < 0 ? 'G' : a >= 0 && b >= 0 ? 'o' : 'g'; }
  /* 斜め前から見た箱の胴。side より左が手前のわき腹、右が正面の板。上の端は、少し上から見えている天井 */
  function chest(side) {
    return function (x, y) {
      var d = box(x, y, 24, 17, 4.2); if (d > 0) return null;
      var front = x > side, u = x - side, l = 'a', n = [front ? 0.12 + Math.max(0, x - 8.5) * 0.18 : -0.35, y < -6.6 ? -0.80 : y > 6.4 ? 0.62 : 0.04];
      if (d > -0.9 && y < 0) n[1] -= 0.25;
      if (y > 1.2 && y < 2.0) return ['c', 0, 0.3]; if (y >= 2.0 && y < 2.5) return ['A', n[0], -0.5];                       // 上下の板の継ぎ目
      if (Math.abs(u) < 0.5 && y > -6.6) return u < 0 ? ['c', 0, 0] : ['A', 0.1, -0.2];                                      // 角の線
      if (front) {
        var g = box(x - side - 7.2, y + 2.9, 13.2, 6.6, 2.0);                                                                // 顔の窓。黒いガラス
        if (g < -0.5) { var sh = (u - 7) + (y + 3) * 0.9; return [y < -5.2 ? 'm' : sh > 3.6 && sh < 5.0 || sh > 5.6 && sh < 6.1 ? 'L' : 'l', 0.15, -0.1 + (y + 3) * 0.06]; }
        if (g < 0) return [y > -2.9 ? 'A' : 'b', 0.1, y > -2.9 ? -0.5 : 0.5];
        if (g < 0.5) l = y < -2.9 ? 'A' : 'b';
        var v = box(u - 9.0, y - 5.0, 7.4, 3.8, 0.8); if (v < 0) return v > -0.5 ? [y < 5 ? 'o' : 'G', 0, 0] : [Math.floor((u + 0.2) * 1.0) % 2 ? 'o' : 'g', 0, 0.1];      // 胸の風抜き
        if (box(u - 3.0, y - 4.4, 3.0, 1.0, 0.3) < 0) return ['D', 0, -0.2];                                                 // 消えかけた印
        if (box(u - 3.0, y - 6.0, 2.0, 0.5, 0.2) < 0) return ['d', 0, 0];
        l = bolt(x, y, side + 1.5, -5.5) || bolt(x, y, 10, 0) || bolt(x, y, side + 1.5, 0) || l;
      } else {
        if (y > -4 && y < 0 && x > -10 && x < side - 1.4 && Math.floor(y * 1.0 + 8) % 2) return [y % 1 > -0.5 ? 'o' : 'c', -0.2, 0.2];      // わき腹の風抜き
        l = bolt(x, y, side - 1.5, 3.6) || bolt(x, y, -9.5, 4.5) || l;
      }
      /* さびと、塗りのはげ。広い面にまばらに。1つずつ散らすとざらつくので、塊にする */
      var q = rnd(Math.floor(x / 1.6), Math.floor((y + x * 0.3) / 1.2)); if (l === 'a' && y > 2.6 && q > 0.90) l = 'b'; else if (l === 'a' && q > 0.95) l = 'A';
      return [l, n[0], n[1]];
    };
  }
  /* こぶし。指4本と、手首の側の輪 */
  function fist(x, y) {
    var d = box(x, y, 9, 8, 2.4); if (d > 0) return null; var n = [x / 5.2, y / 5.0];
    if (x < -2.6) return [x < -3.4 && Math.abs(y) < 2.6 ? 'g' : x > -3.1 ? 'c' : 'b', n[0], n[1]];
    if (y > 0.4 && y < 1.4) return [y < 0.9 ? 'D' : 'd', n[0] * 0.6, 0]; if (y >= 1.4 && y < 1.9) return ['c', 0, 0.3];
    if (x > 0.5) { var f = (y + 4) % 2; if (y < 0.4 && f < 0.5) return ['c', n[0], 0.2]; return [y < 0.4 && f < 1.0 && x < 3.4 ? 'A' : 'a', n[0], y < 0.4 ? (f - 1.25) * 0.7 : n[1]]; }
    return [bolt(x, y, -1, -1.5) || (y < -2.6 && x < 0 ? 'A' : 'a'), n[0], n[1]];
  }
  function foot(x, y) {
    if (y < 1.4) { var w = 3.2 + (y + 2.5) * 0.55, m = -0.6 + (y + 2.5) * 0.12; if (Math.abs(x - m) > w || box(x - m, y - 0.8, w * 2, 6.6, 1.6) > 0) return null; if (y > 0.6) return ['c', 0, 0.3]; return [bolt(x, y, m + 1.5, -0.5) || (x < m - 0.6 && y < -1 ? 'A' : 'a'), (x - m) / w * 0.9, -0.25]; }
    return box(x, y - 0.5, 10, 4, 0.8) > 0 ? null : [y < 1.9 ? 'G' : Math.floor(x + 5) % 2 ? 'o' : 'g', x / 6, 0.2];
  }
  TEKI.push({
    name: '忘れられた番兵ロボ', monster: true, size: { wide: 32, tall: 38, reach: 15 }, hp: 48,
    colors: { main: [44, 20, 82], sub: [92, 44, 50], skin: [30, 40, 92], metal: [212, 14, 56], leather: [216, 34, 24], eye: [172, 74, 96] },
    rest: { body: [0, 0], tip: 0, near: [-2.4, 13], far: [3, 12.4], rod: 0, walk: 0, turn: 0, sink: 0 },
    soft: { tip: [620, 0.0006] },
    moves: {
      calm: {}, hum: { body: [0, 0.9], near: [-2.4, 13.4], far: [3, 12.8] },
      go0: { body: [0.4, 1.5], tip: 1.2, near: [-5, 12.0], far: [6, 11.4], walk: 1 }, go1: { body: [0.4, 0], tip: 0.4, near: [1.4, 12.4], far: [-0.6, 12.4], walk: 1 }, go2: { body: [0.4, 1.5], tip: 1.2, near: [6, 11.4], far: [-5, 12.0], walk: 1 },
      /* 攻撃: 胴をひねるように腕を引ききって、止まる（長く） → 腰が前へ出て、棒が一気に伸びる → 伸びたまま残し、棒を縮めてから、腕を戻す */
      cock: { turn: -4, body: [-1.6, 1.6], tip: -2.0, near: [-12, 4.4], far: [9, 6.4] }, cock1: { turn: -5, body: [-2.4, 2.2], tip: -2.8, near: [-14, 3.8], far: [9.6, 6.0] },
      punch: { turn: 12, body: [4.0, 2.4], tip: 3.6, near: [15, 8.2], rod: 13, far: [-6, 9.6] }, punch1: { turn: 12, body: [3.8, 2.8], tip: 3.2, near: [14.6, 8.8], rod: 12.2, far: [-6, 10] }, reel: { turn: 6, body: [2.0, 1.8], tip: 1.4, near: [11.6, 9.4], rod: 0, far: [-2, 11] },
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
    /* 部位は、立体の場所 [前, 手前, 高さ] で置く。胴の幅より手前にある物（手前の腕・肩当て）は、引いた時も必ず胴の前。胴の幅より奥にある物は、必ず胴の後ろ。
       普段の順は、奥から 奥の腕 → 奥の脚 → 腰 → 手前の脚 → 胴 → こけ・角・目 → 手前の肩当て → 手前の腕 */
    layers: function (m) {
      var T = Teki, S = T.space(40 - m.turn, { near: 7 }), P = T.pile(), bx = m.body[0], by = m.body[1], tip = m.tip, H = 17, top = 13 + by, at0 = S(0, 0, 0)[0] + bx, left = at0 - 12, side = -4.5 - m.turn * 0.10;      // 向き直ると、わき腹が狭くなる
      function piston(a, n) { var f = a % 2.4; return a < 1.2 || f < 0.5 ? 'o' : n < -0.35 && n > -0.75 ? 'G' : 'g'; }      // 腕と脚の、じゃばらの管
      function lean(y) { return tip * (1 - y / (H - 1)); }      // 上の行ほど大きくずれる
      /* 2本つなぎの棒の、真ん中の関節。画面の上で曲がる側を out（1 か -1）で決める */
      function knee(sx, sy, hx, hy, out, len) { var dx = hx - sx, dy = hy - sy, d = Math.max(0.1, Teki.hyp(dx, dy)), k = d < len ? Math.sqrt(len * len / 4 - d * d / 4) * out : 0; return [[sx, sy], [sx + dx / 2 - dy / d * k, sy + dy / 2 + dx / d * k], [hx, hy]]; }
      function leg(r, n) {
        var k = T.pace(m.step, n, 3.6 * m.walk), far = r < 0, p = S(1.5 + k[0], r, k[1]), f = p[0], y = p[1], g = 'leg' + n, h = S(0, r * 0.8, 0), o = { dim: far ? 0.22 : 0, cast: 'all', grp: g };
        P.add(p[2], T.bar(knee(h[0] + bx, 30 + by, f, y - 3, 1, far ? 10.5 : 12.5), 2.3, piston), o);
        var kn = knee(h[0] + bx, 30 + by, f, y - 3, 1, far ? 10.5 : 12.5)[1]; P.add(p[2] + 0.005, T.blob({ x: kn[0] + 0.6, wide: 5.2, tall: 4.4, z: 45.5 - kn[1] - 2.2, top: 2.6, tuck: 0 }), { dim: o.dim, cast: 'all', edge: 'all', grp: g + 'k' });      // ひざ当て
        P.add(p[2] + 0.01, T.plate([f + 0.5, y - 1.2], 10, 5, foot), { dim: o.dim, cast: 'all', edge: 'all', grp: g + 'f' });
      }
      function arm(s, h, d, dim, rod, g) {
        var p = [s[0] + h[0], s[1] + h[1]], e = [p[0] + rod, p[1] + rod * 0.10], o = { dim: dim, cast: 'all', grp: g };
        P.add(d, T.bar(knee(s[0], s[1], p[0], p[1], h[0] < -6 ? 1 : -1, rod > 0.5 ? 17 : 14), 2.0, piston), o);
        if (rod > 0.5) { P.add(d + 0.1, T.bar([[p[0] - 1, p[1]], e], 1.5, function (a, n) { return n < -0.2 && n > -0.6 ? 'G' : 'g'; }), { dim: dim, grp: g }); P.add(d + 0.2, T.plate([p[0] - 1.2, p[1]], 4.4, 6.4, function (x, y) { return box(x, y, 4.4, 6.4, 0.8) > 0 ? null : [x > 1.4 ? 'c' : y > 0.2 && y < 1.2 ? 'D' : x < -1.4 ? 'b' : 'a', x / 5, y / 3.4]; }), o); }
        P.add(d + 0.3, T.plate([e[0], e[1] + 0.5], 9, 8, fist), { dim: dim, cast: 'all', edge: 'all', grp: g + 'f' });
      }
      var sh = 7, sx = bx + lean(sh), sn = S(-1, 13, 0), sf = S(0, -12, 0);
      arm([sf[0] + sx, top + sh - 1], m.far, -8, 0.24, 0, 'af');
      leg(-6.5, 1); leg(6.5, 0);
      P.add(4.9, T.plate([left + 12.5, 30 + by], 12, 3.4, function (x, y) { return box(x, y, 12, 3.4, 1) > 0 ? null : [Math.abs(y) < 0.5 && Math.abs(x) % 3 < 2.2 ? 'o' : y < -1 ? 'G' : 'g', x / 7, y / 3]; }), { grp: 'hip' });
      var body = T.plate([left + 11.5, top + 8], 24, 17, chest(side)); body.dots.forEach(function (d) { d[0] += Math.round(lean(T.unit(d[1]) - top) * T.K); }); P.add(6, body, { cast: 'down', edge: 'all', grp: 'chest' });
      P.add(6.1, T.bar([[left + 4 + lean(0), top + 0.6], [left + 4.4 + lean(0), top - 2.6], [left + 5.8 + lean(0), top - 6]], [1.1, 0.7, 0.5], function (a, n) { return a < 1.4 ? 'o' : n < 0 ? 'G' : 'g'; }), { grp: 'ant' });      // 折れた角の棒
      /* 肩に積もったこけ。上の縁にそって盛り上がり、下へ房になって垂れる */
      P.add(6.2, T.plate([left + 7 + lean(1), top + 1.6], 14, 7, function (x, y) { var h = 1.4 + 1.6 * rnd(Math.floor(x / 1.5), 3) + (Math.abs(x + 1) < 2.4 ? 1.4 : 0) - Math.abs(x) * 0.12, up = -2.6 + Math.abs(x + 0.5) * 0.22; if (y < up || y > up + h) return null; var q = rnd(Math.floor(x), Math.floor(y * 2)); return [y > up + h - 0.7 ? 'e' : y < up + 0.9 && q > 0.35 ? 'D' : q > 0.8 ? 'D' : 'd', x / 9, y < 0 ? -0.6 : 0]; }), { grp: 'chest', cast: 'down' });
      [3.7, 10.3].forEach(function (x) { P.add(6.3, T.stick(m.shut ? SHUT : EYE, [left + 11.5 + side + x + lean(5), top + 5.2]), { grp: 'chest' }); });
      P.add(7, T.blob({ x: sn[0] + sx, wide: 10.4, tall: 11, z: 45.5 - (top + sh + 5), top: 2.4, tuck: 0, letter: function (n, u) { return u > 0.42 && u < 0.48 ? 'c' : u >= 0.36 && u <= 0.42 ? 'A' : bolt(n * 5.2, u * 11, -2.5, 2.5) || bolt(n * 5.2, u * 11, 2, 2.5) || (u > 0.7 && n < 0.1 && n > -0.5 ? 'A' : 'a'); } }), { cast: 'all', edge: 'all', grp: 'pad' });
      arm([sn[0] + sx, top + sh + 1], m.near, 8, 0, Math.max(0, m.rod), 'an');
      return T.sink(P.list(), m.sink);
    }
  });
})();
