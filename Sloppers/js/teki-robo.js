/* 敵: 忘れられた番兵ロボ。遺跡に置き去りの、象牙色の鉄の番人。大きな腕、短い脚、こけ。
   硬い物なので、つぶさない・伸ばさない。関節だけで動き、動き終わりにきちっと止まる。重い物ほど、戻りが遅い。
   攻撃は、腕の中の棒（ピストン）が伸びる突き。蒸気も光も描かない。
   数字の意味: body 胴の [前後, 上下] / tip 胴の傾き（行ごとに横へずらす） / near far 手前と奥のこぶしの [前後, 上下]（肩からの場所） / rod 腕の棒が伸びた長さ / walk / turn 相手へ向き直る角度 / sink */
(function () {
  'use strict';
  /* 斜め前から見た箱の胴。左の8列が手前のわき腹、右が正面の板。上の2行は、少し上から見えている天井 */
  var CHEST = [
    '.....AAAAAAAAAAAAAA.....',
    '...AAAAAAAAAAAAAAAAAA...',
    '..baaaacAAAAAAAAAAAAAa..',
    '.bbaaaacAllllllllllllaa.',
    '.bbaaaacllllllllllllllab',
    'bbbaaaacllllllllllllllab',
    'bbbaaaacllllllllllllllab',
    'bbbaaaacllllllllllllllab',
    'bbbaaaacAllllllllllllaab',
    'bbbaaaacAAAAAAAAAAAAAaab',
    'cccccccccccccccccccccccc',
    'bbbaaaacAADDDAAAAAAAAaab',
    'bbbaaaacAAAAAagggggaaaab',
    '.bbaaaacAAAaaagogogaaabb',
    '.bbaaaacaaaaaagggggaabb.',
    '..bbaaacaaaaaaaaaaaabb..',
    '...bbbbbbbbbbbbbbbbb....'];
  var FIST = ['.aaaaaaa.', 'aAAAAaaab', 'aAAaaaaab', 'aAaaaaaab', 'DDDDDDDDe', 'aaaaaaabb', 'aaaaaaabb', '.bbbbbbb.'];
  var FOOT = ['..aaaaa...', '.aAAaaaa..', 'aAAaaaaaab', 'aaaaaaaabb', 'gggggggggo'];
  var EYE = ['wII', 'IIY', 'IIY', '.Y.'], SHUT = ['...', '...', 'YYY', '...'];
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
    layers: function (m, limb) {
      var T = Teki, S = T.space(40 - m.turn, { near: 7 }), P = T.pile(), bx = m.body[0], by = Math.round(m.body[1]), tip = m.tip, H = CHEST.length, top = 13 + by, at0 = S(0, 0, 0)[0] + bx, left = Math.round(at0 - 12.5);
      function lean(y) { return Math.round(tip * (1 - y / (H - 1))); }      // 上の行ほど大きくずれる
      function leg(r, n) {
        var k = T.pace(m.step, n, 3.6 * m.walk), far = r < 0, p = S(1.5 + k[0], r, k[1]), f = Math.round(p[0]), y = Math.round(p[1]), g = 'leg' + n, h = S(0, r * 0.8, 0), o = { dim: far ? 0.22 : 0, cast: 'all', grp: g };
        P.add(p[2], limb(h[0] + bx, 30 + by, f, y - 3, 'ggGgggGggg', 4.4, 1, far ? 10.5 : 12.5), o); P.add(p[2] + 0.01, { x: f - 4, y: y - 3, shape: 'body', rows: FOOT }, { dim: o.dim, cast: 'all', grp: g });
      }
      function arm(s, h, d, dim, rod, g) {
        var p = [s[0] + h[0], s[1] + h[1]], e = [p[0] + rod, p[1] + rod * 0.10], o = { dim: dim, cast: 'all', grp: g };
        P.add(d, limb(s[0], s[1], p[0], p[1], 'gGggggGgg', 3.8, h[0] < -6 ? 1 : -1, rod > 0.5 ? 17 : 14), o);
        if (rod > 0.5) { P.add(d + 0.1, T.tube([[p[0] - 1, p[1]], e], [1.6, 1.6], function (t, n) { return n < -0.2 ? 'G' : 'g'; }), { dim: dim, grp: g }); P.add(d + 0.2, { x: Math.round(p[0]) - 3, y: Math.round(p[1]) - 3, shape: 'body', rows: ['aaaa', 'aAab', 'aaab', 'DDDe', 'aaab', 'aabb'] }, o); }
        P.add(d + 0.3, { x: Math.round(e[0]) - 4, y: Math.round(e[1]) - 3, shape: 'body', rows: FIST }, { dim: dim, cast: 'all', edge: 'all', grp: g + 'f' });
      }
      var sh = 7, sx = bx + lean(sh), sn = S(-1, 13, 0), sf = S(0, -12, 0);
      arm([sf[0] + sx, top + sh - 1], m.far, -8, 0.24, 0, 'af');
      leg(-6.5, 1); leg(6.5, 0);
      P.add(4.9, { x: left + 7, y: 29 + by, shape: 'body', rows: ['gggggggggggg', 'goooogooooog', '.gggggggggg.'] }, { grp: 'hip' });
      P.add(6, { x: left, y: top, shape: 'body', rows: CHEST }, { cast: 'down', edge: 'all', grp: 'chest', shear: lean });
      P.add(6.1, { x: left + 3 + lean(0), y: top - 6, shape: 'flat', rows: ['..g', '..g', '.gG', '.go', 'ggg', 'gGg'] }, { grp: 'ant' });      // 折れた角の棒
      P.add(6.2, { x: left + 1 + lean(1), y: top, shape: 'flat', rows: ['....DDDDDDd..', '..DDDddddde..', '.DDdde.dde...', '.Dde....e....', '..e..........'] }, { grp: 'chest' });      // 肩に積もったこけ
      [11, 17].forEach(function (x) { P.add(6.3, T.stick(m.shut ? SHUT : EYE, [left + x + lean(5) + 0.5, top + 5.5]), { grp: 'chest' }); });
      P.add(7, T.blob({ x: sn[0] + sx, wide: 10.4, tall: 11, z: 45.5 - (top + sh + 5), top: 2.4, tuck: 0, letter: function (n, u) { return u > 0.42 && u < 0.54 ? 'c' : 'a'; } }), { cast: 'all', edge: 'all', grp: 'pad' });
      arm([sn[0] + sx, top + sh + 1], m.near, 8, 0, Math.max(0, m.rod), 'an');
      return T.sink(P.list(), m.sink);
    }
  });
})();
