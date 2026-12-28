/* 敵: 琥珀スライム。はちみつ色に透ける、低い丸餅の形。模様は何も無い。形と、光の抜け方と、動きだけで見せる。
   高さは人の胸くらい（人は全身37行、これは18行）。目だけで、口は無い。地面にぴったり付いていて、どの動きでも浮かない。

   数字の意味: squash 縦の伸び（横は逆に変わるので、体の量は変わらない） / lean 上が前へ倒れる / bulge 下ぶくれ
               push 前の縁だけが前へ伸びる長さ（ドット。負なら引っこむ）。後ろの縁は動かない / crawl はう時の体の伸び（motion.js が進む長さから計算して渡す） */
(function () {
  'use strict';
  var EYE = ['EE', 'wE', 'wE', 'EE', 'YY'], SHUT = ['E..E', '.EE.'], WIDE = 30, TALL = 18;
  TEKI.push({
    name: '琥珀スライム', monster: true, clear: true, size: { wide: WIDE, tall: TALL },
    colors: { main: [34, 78, 90], skin: [30, 40, 92], metal: [48, 10, 97], eye: [16, 62, 44] },
    rest: { squash: 1, lean: 0, bulge: 0.02, push: 0 },
    soft: { squash: [520, 0.0016], lean: [420, 0.003], bulge: [420, 0.003], push: [700, 0.0009] },
    moves: {
      /* 待機: ゆっくりふくらんで、ゆっくり沈む */
      calm: { squash: 1.03 }, sag: { squash: 0.93, bulge: 0.06 },
      /* 移動: 前の縁を地面にそって伸ばし、後ろを引き寄せる。上の方は遅れて付いてくる */
      gather: { squash: 1.05, lean: -1, bulge: 0.03 }, reach: { squash: 0.99, lean: -2.5, bulge: 0.06 }, pull: { squash: 1.03, lean: 2, bulge: 0.02 },
      /* 攻撃: 縮んで後ろへ引く（ここを長く見せる） → 地面をすべるように前へ伸びて打つ → 縮んで戻る */
      draw: { squash: 1.00, lean: -3, bulge: 0.05, push: -4 }, draw1: { squash: 0.97, lean: -4, bulge: 0.07, push: -5.5 },
      bump: { squash: 1.00, lean: 4.5, bulge: 0, push: 12 }, bump1: { squash: 0.97, lean: 3.5, bulge: 0.03, push: 11 },
      /* 被弾: 打たれた側（前）がへこみ、上の方が後ろへ逃げる → 戻る勢いで何度か揺れて、おさまる */
      dent: { shut: true, squash: 1.02, lean: -5, bulge: 0.04, push: -6 }, dent1: { shut: true, squash: 1.00, lean: -3.5, bulge: 0.05, push: -5 }, back: { shut: true, squash: 0.95, lean: 2.5, bulge: 0.05, push: 1.5 }
    },
    clips: {
      stand: { dur: 3.0, loop: true, rate: 30, keys: [[0, 'calm'], [0.75, 'sag'], [1.5, 'calm'], [2.15, 'sag']] },
      move: { dur: 2.10, rate: 60, go: { far: 0.95, beats: [[0.16, 0.86], [0.98, 1.68]] },
        keys: [[0, 'calm'], [0.16, 'gather'], [0.40, 'reach'], [0.72, 'pull'], [0.98, 'gather'], [1.22, 'reach'], [1.54, 'pull'], [1.80, 'calm'], [2.10, 'calm']] },
      attack: { dur: 1.40, rate: 60, marks: { hit: 0.62 }, keys: [[0, 'calm'], [0.26, 'draw'], [0.54, 'draw1'], [0.62, 'bump'], [0.76, 'bump1'], [0.98, 'gather'], [1.16, 'calm'], [1.40, 'calm']] },
      hurt: { dur: 0.90, rate: 60, keys: [[0, 'dent'], [0.09, 'dent1'], [0.22, 'back'], [0.36, 'calm'], [0.90, 'calm']] }
    },
    layers: function (m, limb, left) {
      var side = left ? -1 : 1, g = Math.max(-10, m.push) + (m.crawl || 0), wide = WIDE + g, s = Math.max(0.6, Math.min(1.3, m.squash));      // side を掛けると、画面の右が正になる
      /* 塗りは4段だけ。左上が明るく、右下へ向かって暗くなる。一番下の縁の1〜2ドットだけは、体を通り抜けた光で1段明るい（これだけで透けて見える）。
         k と v は、体の中の [右, 上]。真ん中が 0、縁が 1 */
      function jelly(n, u) {
        var k = n * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4))), v = u * 1.55 - 0.55, r = Math.hypot(k, v), lit = -0.50 * k + 0.62 * v + 0.62 * Math.sqrt(Math.max(0, 1 - r * r));
        if (lit > 0.86) return 4;
        if (lit > 0.24) return 3;
        return u < 0.13 && Math.abs(n) < 0.86 ? 3 : 2;
      }
      var body = Teki.blob({ x: 15.5 + g / 2 - m.lean * 0.12, wide: wide, tall: TALL * Math.pow(WIDE / wide, 0.8), top: 2.4, tuck: 0.17, squash: s, lean: m.lean, bulge: m.bulge, left: left, tone: jelly }), L = [];
      L.push([body, { shape: 'limb', grp: 'body' }]);
      L.push([Teki.stick(['.GG', 'GG.'], body.at(-0.52 * side, 0.76)), { grp: 'body' }]);      // つやは小さく1つだけ
      [0.10, 0.60].forEach(function (n) { L.push([Teki.stick(m.shut ? SHUT : EYE, body.at(n, m.shut ? 0.44 : 0.50)), { grp: 'body' }]); });
      return L;
    }
  });
})();
