/* 敵: 琥珀スライム。はちみつ色に透けるゼリー。昔に飲みこんだ葉と小石が、体の中で遅れて揺れる。背中側の裾が、しっぽのように少し流れている。
   大きさは人より少し大きいくらい（人は全身37行、これは38行）。目だけで、口は無い。

   数字の意味: squash 縦の伸び（横は逆に変わる） / lean 上が前へ倒れる / bulge 下ぶくれ / drift 中の葉と小石のずれ / tail しっぽの浮き / up 浮く高さ */
(function () {
  'use strict';
  var EYE = ['.EE.', 'EwEE', 'EwEE', 'EEEE', 'EYYE', '.yy.'], SHUT = ['EEEE', '.EE.'];
  var LEAF = ['...dd.', '.ddded', 'dddedd', 'ddedd.', 'de....'], STONE = ['.lll.', 'lllmm', 'lmmmm', '.mmm.'], PEBBLE = ['.ll.', 'llmm', '.mm.'];
  TEKI.push({
    name: '琥珀スライム', monster: true, size: { wide: 34, tall: 38 },
    colors: { main: [32, 76, 86], skin: [30, 40, 92], sub: [74, 62, 58], metal: [48, 14, 94], leather: [20, 58, 62], eye: [18, 60, 46] },
    rest: { squash: 1, lean: 0, bulge: 0.02, drift: 0, tail: 0, up: 0 },
    soft: { squash: [1300, 0.00006], lean: [800, 0.0002], bulge: [800, 0.0004], drift: [260, 0.004], tail: [340, 0.004] },
    moves: {
      calm: {}, breathe: { squash: 0.94, bulge: 0.07, drift: 0.6 }, blink: { shut: true, squash: 0.98 },
      /* 跳ねて進む: つぶれて溜める → 伸びて離れる → 空中で丸く戻る → つぶれて着く */
      sink: { squash: 0.78, bulge: 0.18, lean: 2 }, leave: { squash: 1.20, bulge: -0.04, lean: 5, drift: -3, tail: -1, up: 3 }, float: { squash: 1.04, lean: 1, drift: -1, tail: 2, up: 13 }, fall: { squash: 1.10, lean: -1, drift: 1, tail: 3, up: 5 }, plop: { squash: 0.74, bulge: 0.14, drift: 3 },
      /* 攻撃: 後ろへ大きく引いて止まる（よけられるように、溜めを長く見せる） → 伸びて体ごとぶつかる */
      draw: { squash: 0.84, lean: -9, bulge: 0.16, drift: -3 }, draw1: { squash: 0.78, lean: -12, bulge: 0.18, drift: -4 }, bump: { squash: 0.98, lean: 16, bulge: -0.04, drift: 6, tail: 2, up: 3 }, bump1: { squash: 0.76, lean: 12, bulge: 0.16, drift: 7 },
      /* 当たった: 押された側がへこみ、体が後ろへ逃げて、縦に伸びる → 戻りながら何度も揺れる */
      dent: { shut: true, squash: 1.12, lean: -11, bulge: 0.06, drift: 6, tail: 2 }, dent1: { shut: true, squash: 1.04, lean: -7, bulge: 0.10, drift: 3 }, back: { shut: true, squash: 0.92, lean: 4, bulge: 0.12, drift: -2 },
      /* 倒れる: 上から押されて、平たく広がる → ゆっくり集まる → 伸び上がって起きる */
      flat: { shut: true, squash: 0.58, bulge: 0.20, drift: 2, tail: -2 }, flat1: { shut: true, squash: 0.60, bulge: 0.24 }, rise: { squash: 1.16, bulge: -0.04, tail: 2 }
    },
    clips: {
      stand: { dur: 3.2, loop: true, rate: 12, keys: [[0, 'calm'], [0.8, 'breathe'], [1.6, 'calm'], [2.3, 'breathe'], [2.62, 'blink'], [2.74, 'calm']] },
      move: { dur: 1.20, rate: 30, go: [0.26, 0.62, 1.1], keys: [[0, 'calm'], [0.14, 'sink'], [0.22, 'sink'], [0.29, 'leave'], [0.44, 'float'], [0.57, 'fall'], [0.64, 'plop'], [0.74, 'calm'], [1.20, 'calm']] },
      attack: { dur: 1.50, rate: 30, marks: { hit: 0.62 }, keys: [[0, 'calm'], [0.24, 'draw'], [0.52, 'draw1'], [0.61, 'bump'], [0.70, 'bump1'], [0.84, 'bump1'], [1.02, 'calm'], [1.50, 'calm']] },
      hurt: { dur: 0.90, rate: 30, keys: [[0, 'dent'], [0.10, 'dent1'], [0.22, 'back'], [0.34, 'calm'], [0.90, 'calm']] },
      down: { dur: 1.90, rate: 30, keys: [[0, 'flat'], [0.10, 'flat'], [0.78, 'flat1'], [0.94, 'rise'], [1.06, 'calm'], [1.90, 'calm']] }
    },
    layers: function (m, limb, left) {
      var s = Math.max(0.5, Math.min(1.42, m.squash)), side = left ? -1 : 1;      // side を掛けると、画面の右が正になる
      /* 透けて見せる決まり。普通の丸い物は右下が暗いが、透ける物は逆で、左上から入った光が右下の縁の内側へ抜けて明るくなる。
         暗い所は、右と上のいちばん外の細い縁だけ。k と v は、体の中の [右, 上]。真ん中が 0、縁が 1 */
      function jelly(n, u) {
        var k = n * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.5))), v = (u - 0.42) * (u > 0.42 ? 1.7 : 1.1), r = Math.hypot(k, v);
        if (r > 0.90 && k > 0.12) return 2;                                      // 右の縁
        if (u < 0.56 && r < 0.82 && Math.hypot(k + 0.30, v - 0.26) > 0.86) return 4;      // 右下へ抜ける光
        return Math.hypot(k + 0.44, v - 0.50) < 0.36 || r > 0.93 && k < -0.30 && u > 0.2 ? 4 : 3;      // 光が入る左上
      }
      var body = Teki.blob({ x: 15.5, wide: 34, tall: 38, top: 2.5, tuck: -0.10, squash: s, lean: m.lean, bulge: m.bulge, left: left, tone: jelly });
      var tail = Teki.blob({ x: 15.5 - 17 / s, wide: 16, tall: 7, top: 2.4, tuck: -0.10, squash: Math.max(0.9, Math.min(1.3, 2 - s)), z: Math.max(0, m.tail), left: left, tone: function (n, u) { return n > 0.72 ? 2 : u > 0.66 ? 4 : 3; } });
      /* 中の物。遅れてずれても、体の縁から外へは出さない */
      function inside(rows, n, u, k) { var p = body.at(n, u), gap = rows[0].length / 2 + 2; return Teki.stick(rows, [Math.max(body.at(-1, u)[0] + gap, Math.min(body.at(1, u)[0] - gap, p[0] - m.drift * k)), p[1]]); }
      var shine = body.at(-0.46 * side, 0.80), dot = body.at(-0.70 * side, 0.60), wide = Math.round(5 / s), G = function (n) { return new Array(Math.max(1, n) + 1).join('G'); }, L = [];
      L.push([tail, { shape: 'limb', grp: 'body' }], [body, { shape: 'limb', grp: 'body' }]);
      L.push([inside(STONE, -0.46, 0.20, 0.5), { grp: 'body' }], [inside(PEBBLE, 0.04, 0.13, 0.8), { grp: 'body' }], [inside(LEAF, -0.42, 0.50, 1), { grp: 'body' }]);
      /* つや。画面の左上に大きく1つ、下に小さく1つ */
      L.push([Teki.stick(['.' + G(wide), G(wide + 1), G(wide - 2) + '...'], shine), { grp: 'body' }], [Teki.stick(['GG', 'GG'], dot), { grp: 'body' }]);
      [0.12, 0.70].forEach(function (n) { L.push([Teki.stick(m.shut ? SHUT : EYE, body.at(n, m.shut ? 0.46 : 0.48)), { grp: 'body' }]); });
      return L;
    }
  });
})();