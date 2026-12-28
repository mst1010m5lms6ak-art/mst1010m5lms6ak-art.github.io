/* 敵: 琥珀スライム。はちみつ色に透ける、低い丸餅の形。模様は何も無い。形と、光の抜け方と、動きだけで見せる。
   高さは人の胸くらい（人は全身33〜36行、これは18行）。目だけで、口は無い。地面にぴったり付いていて、どの動きでも浮かない。

   透けて見せる4つの決まり（詰まった物とは、明るさの順が逆になる）
     1. 光が入る左上には、小さなつやだけ。つやのまわりは、かえって少し暗い
     2. 光が抜ける右下と底が、体の中で一番明るい
     3. 縁の線は黒ではなく、体と同じ色の濃い色（clear: true の時、dot.js がそうする）
     4. 体を少しだけ本当に透かす（clear の数字が濃さ。0.86 なら、後ろの草や人が 14% 見える）

   数字の意味: squash 縦の伸び（横は逆に変わるので、体の量は変わらない） / lean 上が前へ倒れる / bulge 下ぶくれ
               push 前の縁だけが前へ伸びる長さ（ドット。負なら引っこむ）。後ろの縁は動かない / crawl はう時の体の伸び（motion.js が進む長さから計算して渡す）
               melt 溶けて低く広がった割合 0〜1 / soak 溜まりが地面へ染みて縮んだ割合 0〜1 */
(function () {
  'use strict';
  var EYE = ['.EEE.', 'wwEEE', 'wwEEE', 'EEEEE', 'EEEEE', 'EEEwE', 'yEEEy', '.yyy.'], SHUT = ['E......E', 'EE....EE', '.EEEEEE.', '..EEEE..'], WIDE = 31, TALL = 18;
  TEKI.push({
    name: '琥珀スライム', monster: true, clear: 0.86, size: { wide: 30, tall: TALL, reach: 12 }, hp: 28,
    colors: { main: [36, 78, 86], sub: [28, 82, 76], skin: [30, 40, 92], metal: [48, 8, 99], eye: [16, 62, 44] },
    rest: { squash: 1, lean: 0, bulge: 0.03, push: 0, melt: 0, soak: 0 },
    soft: { squash: [460, 0.004], lean: [380, 0.006], bulge: [380, 0.006], push: [700, 0.0009] },
    moves: {
      /* 待機: ゆっくりふくらんで、ゆっくり沈む */
      calm: { squash: 1.03 }, sag: { squash: 0.94, bulge: 0.06 },
      /* 移動: 前の縁を地面にそって伸ばし、後ろを引き寄せる。上の方は遅れて付いてくる */
      gather: { squash: 1.06, lean: -1, bulge: 0.03 }, reach: { squash: 0.98, lean: -2.8, bulge: 0.07 }, pull: { squash: 1.04, lean: 2.2, bulge: 0.02 },
      /* 攻撃: 縮んで後ろへ引く（ここを長く見せる） → 地面をすべるように前へ伸びて打つ → 縮んで戻る */
      draw: { squash: 1.04, lean: -3.4, bulge: 0.05, push: -4 }, draw1: { squash: 1.02, lean: -4.6, bulge: 0.07, push: -6 },
      bump: { squash: 1.00, lean: 5, bulge: 0, push: 12 }, bump1: { squash: 0.97, lean: 3.8, bulge: 0.03, push: 11 },
      /* 被弾: 打たれた側（前）がへこみ、上の方が後ろへ逃げる → 戻る勢いで何度か揺れて、おさまる */
      dent: { shut: true, squash: 1.02, lean: -5, bulge: 0.04, push: -6 }, dent1: { shut: true, squash: 1.00, lean: -3.8, bulge: 0.05, push: -5 }, back: { shut: true, squash: 0.94, lean: 2.8, bulge: 0.05, push: 1.5 },
      /* 倒れる: へこんでから、張りを失って低く広がり、溜まりになって、地面へ染みこむ。出る時は、同じ事を逆の順に */
      limp: { shut: true, squash: 1.0, lean: -2, bulge: 0.08, melt: 0.10 }, slump: { shut: true, bulge: 0.12, melt: 0.62 }, pool: { shut: true, bulge: 0.12, melt: 1 }, pool1: { shut: true, bulge: 0.10, melt: 1, soak: 0.10 }, gone: { shut: true, melt: 1, soak: 1 },
      swell: { shut: true, squash: 1.10, bulge: 0.02, melt: 0.25 }, full: { squash: 1.08, bulge: 0.02 }
    },
    clips: {
      stand: { dur: 3.0, loop: true, rate: 30, keys: [[0, 'calm'], [0.75, 'sag'], [1.5, 'calm'], [2.15, 'sag']] },
      move: { dur: 2.10, rate: 60, go: { far: 0.95, beats: [[0.16, 0.86], [0.98, 1.68]] },
        keys: [[0, 'calm'], [0.16, 'gather'], [0.40, 'reach'], [0.72, 'pull'], [0.98, 'gather'], [1.22, 'reach'], [1.54, 'pull'], [1.80, 'calm'], [2.10, 'calm']] },
      attack: { dur: 1.40, rate: 60, marks: { hit: 0.62 }, keys: [[0, 'calm'], [0.26, 'draw'], [0.54, 'draw1'], [0.62, 'bump'], [0.76, 'bump1'], [0.98, 'gather'], [1.16, 'calm'], [1.40, 'calm']] },
      hurt: { dur: 0.80, rate: 60, keys: [[0, 'dent'], [0.09, 'dent1'], [0.22, 'back'], [0.36, 'calm'], [0.80, 'calm']] },
      down: { dur: 1.50, rate: 60, keys: [[0, 'dent'], [0.10, 'dent1'], [0.24, 'limp'], [0.50, 'slump'], [0.72, 'pool'], [0.96, 'pool1'], [1.50, 'gone']] },
      rise: { dur: 1.30, rate: 60, keys: [[0, 'gone'], [0.40, 'pool1'], [0.52, 'pool'], [0.74, 'swell'], [0.90, 'full'], [1.08, 'calm'], [1.30, 'calm']] }
    },
    layers: function (m) {
      var g = Math.max(-10, m.push) + (m.crawl || 0), melt = Math.max(0, Math.min(1, m.melt)), soak = Math.max(0, Math.min(0.94, m.soak)), s = Math.max(0.6, Math.min(1.3, m.squash));
      var wide = (WIDE + g) * (1 + 0.34 * melt) * Math.sqrt(1 - soak), tall = Math.max(2.2, TALL * Math.pow(WIDE / (WIDE + g), 0.8) * (1 - 0.80 * melt) * (1 - 0.5 * soak)), flat = melt > 0.72;
      /* 塗り。k と v は、体の中の [右, 上]。真ん中が 0、縁が 1。t は光の抜ける向き（右下）への近さ。返す数は、十の位が色（1 普段の琥珀、2 少し濃い琥珀）、一の位が明るさの段 */
      function jelly(n, u) {
        var k = n * Math.sqrt(Math.max(0, 1 - Math.pow(u, 2.4))), v = u * 1.7 - 0.7, r = Teki.hyp(k, v), t = 0.60 * k - 0.62 * v;
        if (flat) return u > 0.6 ? 14 : 13;
        var e = Math.max(0, Math.min(1, (r - 0.66) / 0.34)), g = 3.45 + 2.1 * Math.max(0, t - 0.10) - Math.max(0, Math.min(1, (0.12 - t) * 4)) * 0.62 * (1 - e) * Math.min(1, u * 4) + (t < 0.10 && v > -0.05 ? 1.3 * e * e : 0);      // 芯は暗く、光が抜ける右下へ、少しずつ明るくなる
        if (t > 0.30 && r > 0.93) g -= 0.8;                                                          // 抜けた光の外の、うすい皮
        return (g < 3.12 ? 20 : 10) + Math.max(3, Math.min(5, g));
      }
      var body = Teki.blob({ x: 15.5 + g / 2 - m.lean * 0.12, wide: wide, tall: tall, top: 2.5, tuck: flat ? 0.02 : -0.05, squash: s, lean: m.lean * (1 - melt), bulge: m.bulge, tone: function (n, u) { return jelly(n, u) % 10; }, letter: function (n, u) { return jelly(n, u) >= 20 ? 'd' : 'a'; } }), L = [];
      L.push([body, { shape: 'limb', grp: 'body' }]);
      if (!flat) {
        L.push([Teki.stick(['...GGGG.', '.GGGGGG.', '.GGG....', 'GGG.....', 'GG......', 'G.......'], body.at(-0.50, 0.75)), { grp: 'body' }]); L.push([Teki.stick(['GG', 'GG'], body.at(-0.72, 0.52)), { grp: 'body' }]);      // つやは、縁にそった小さな三日月と、その下の粒だけ
        /* 中の泡。小さく、下から上へゆっくり昇る。体の伸び縮みに付いて動く */
        [[-0.30, 0.30, 1], [0.40, 0.72, 0], [-0.05, 0.86, 0], [0.80, 0.34, 0], [-0.62, 0.24, 0]].forEach(function (b) { L.push([Teki.stick(b[2] ? ['.AA.', 'A..a', 'A..a', '.aa.'] : ['AA', 'Aa'], body.at(b[0], b[1])), { grp: 'body', shape: 'ball' }]); });
      }
      if (melt < 0.55) [0.12, 0.63].forEach(function (n) { L.push([Teki.stick(m.shut ? SHUT : EYE, body.at(n, m.shut ? 0.44 : 0.50)), { grp: 'body' }]); });
      return L;
    }
  });
})();
