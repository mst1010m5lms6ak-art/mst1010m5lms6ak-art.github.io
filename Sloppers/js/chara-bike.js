/* ===== 9. 高架の保線員 — 近未来の高架道路を見回る人。いつもバイクに乗っている。右利き =====
   蛍光の黄緑の安全ベスト、水色の反射帯、額へ上げた保護眼鏡、右腕だけ機械の義手。
   通常攻撃もクリティカルも、その場での前輪の叩きつけ。前へは進まない。武器は持たない。両手は、いつも握りから離さない（パンチの手前の手だけ別）。
   待機から攻撃まで、全部の動きをバイクに乗ったまま行う。待機でも足を着かない（自分で釣り合いを取るバイク）。
   足は車体の中ほどの足置きに乗せ、ひざを前へ曲げて車体を挟む。靴の裏が地面から5ドット以上離れていないと、立っているように見える。

   ride  乗り物の決まり
     yaw    乗っている時の体の向き。車体は真横なので、普段の42より横を向く
     marks  歩く・走るの1周で、車輪の目印がいくつ進むか。進む速さもここから決まる
     art    車体の設計図。右から見た絵。x, y は左上の位置。車輪は pose.js が描く
     pose   姿勢。数字は水平なバイクの上の位置 [前, 手前, 高さ]。手は n（手前）と f（奥）。
            bike [沈み, 前輪を上げる角度（負なら前のめりで、後輪が浮く）] */
(function () {
  var FEET = { near: [-3.4, 3.3, 5.8, 22, 10], far: [-3.2, -3.2, 5.8, 22, 4] }, NG = [6.4, 3.9, 17.0], FG = [6.6, -3.3, 17.2];      // 足置きと、手前・奥の握り
  CHARAS.push({
    name: '高架の保線員',
    colors: { hair: [236, 34, 34], skin: [24, 32, 93], main: [72, 66, 84], sub: [186, 42, 96],
      pants: [224, 30, 50], leather: [250, 16, 26], metal: [222, 14, 66], eye: [184, 70, 66] },
    arm: { up: 'aappp', lo: 'pppll', glove: 'Ll' }, armR: { up: 'gGogg', lo: 'GgoGg', glove: 'Gg', r: 1.2 },
    leg: 'PppppDDaaaa', boot: 'Aa',      // ひざに反射帯、すねと靴は服と同じ黄緑。車体と同じ灰色にすると、脚が溶けて見えなくなる
    gear: [{ on: 'head', at: [[-3.4, 5.4, 25], [-7, 5.8, 29], [-11.4, 5.8, 34.6]], letters: 'gggggD', r: [1.2, 0.8] }],     // 右耳の受信機の、短い角
    sway: { from: 19, much: 0.7 },
    right: {
      hair: { x: 6, y: 7, cap: { x: 15.4, y: 15.6, rx: 7.2, ry: 7, to: 22, from: [12, 21.5, 16] }, locks: [
        [13, 16, 9, 18, 7.2, 21.6, 3], [12.6, 18, 10.4, 21, 9, 24, 3], [20.6, 15, 22.4, 17, 21.6, 20.6, 2.4], [13, 14, 9, 13.4, 5.8, 14.8, 3.2], [12.4, 15.4, 8.4, 16, 5.8, 18.4, 3.2], [13.4, 12.4, 9.6, 10.4, 6.6, 10.8, 3.2], 
        [14.4, 11.6, 12, 8.6, 9.8, 7.4, 3], [20, 14, 23, 12.6, 24.4, 13.4, 3], [19.4, 12.4, 21.8, 10, 23.4, 9.4, 3], [18, 11.4, 19.2, 8, 20.8, 6.6, 3], [15.4, 14.4, 13.6, 10.4, 13.4, 5.8, 3.4], [18.4, 14.4, 18.6, 10.6, 20, 8.6, 3], 
        [16.8, 14.4, 16.4, 9.6, 17.2, 5.6, 3.4], [14.6, 16.4, 14, 17.4, 13.4, 19.2, 2.6], [16.4, 16.4, 16.4, 17.2, 15.8, 18.4, 2.6], [18.6, 16.4, 19.4, 17.2, 19.4, 18.6, 2.6]],
        rows: [
        '..................',
        '..................',
        '..................',
        '..................',
        '..............D...',
        '..............D...',
        '.............dD...',
        '..llllllgDDDDDDDDg',
        '...llllogddddddddo',
        '.......oggggggo...',
        '.....gg...........',
        '....gDDg..........',
        '....gDDg..........',
        '.....gg...........',
        '..................',
        '..................',
        '..................'] },
      body: { x: 12, y: 25, rows: ['.pppppp.', 'aAppppaa', 'aDaPpaDa', 'aDaapaDb', 'dddddddd', 'aAaaaaab', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.pppp.', 'aAppaa', 'aDapaD', 'aDaapD', 'dddddd', 'aAaaab', 'llllLG'] } },
    ride: {
      yaw: 20, marks: { walk: 2, run: 2 },
      /* 右から見た車体。低い電池の箱、光る帯、跳ね上がった短い尾、四角い前の覆い */
      art: { x: -6, y: 25, rows: [
        '............................GGg...............',
        '............................GDDg..............',
        '..........................llGaaag.............',
        '.........................lllgaaaag............',
        '.GGGGg.....................logaaaag...........',
        '.DDaaaGGg....................gaaaago..........',
        '..ggaaaaaGGg.................oggaaaggo........',
        '.....ooaaaaaglllllllllllg....oogggaaggo.......',
        '.........oggalllllllllllllgggggggggaago.......',
        '..........ogAAAAAAAAAAAAAAAAAAaaaao.ogg.......',
        '..........ooaaaaaaaaaaaaaaaaaaaaao..ogo.......',
        '..........googgggggggggggggggggoo...ogo.......',
        '.........gGgGGGGGGGGGGGGGGGGGgo...............',
        '.........gGgoDDDDDDDDDDDDDDDogo...............',
        '.........gGggggggggggggggggggoo...............',
        '..........goggoggoggoggoggoggo................',
        '...........ogggGGGGggggggggoo.................',
        '............ollllllllllllloo..................'] },
      pose: {
        stand0: { hip: [-3.2, 14.0], lean: 12, head: [0.8, 0], feet: FEET, n: NG, f: FG },
        stand1: { hip: [-3.2, 14.0], lean: 11, head: [0.8, 0], puff: 0.9, feet: FEET, n: NG, f: FG },
        walk: { hip: [-3.2, 14.0], lean: 14, head: [0.8, 0], feet: FEET, n: NG, f: FG, bike: [0.4, 0] },
        run: { hip: [-4.0, 13.8], lean: 27, head: [1.4, 0.8], feet: FEET, n: NG, f: FG, bike: [0.8, 0] },
        /* パンチ: 手前の手だけ握りを離し、奥の手で支えて体ごと前へ出す */
        load: { hip: [-3.8, 13.8], lean: 8, twist: 12, head: [0, 0], feet: FEET, n: [-6.0, 5.6, 16.6], f: FG, bike: [1, 0] },
        straight: { hip: [-0.6, 14.4], lean: 20, yaw: 16, twist: -18, head: [1, 0], feet: FEET, n: [12.0, 3.0, 18.8], f: FG, bike: [1.6, 0] },
        straight1: { hip: [-0.4, 14.4], lean: 22, yaw: 16, twist: -20, head: [1, 0], feet: FEET, n: [12.4, 2.8, 18.4], f: FG, bike: [1.2, 0] },
        draw: { hip: [-2.2, 13.8], lean: 13, head: [0.6, 0], feet: FEET, n: [3.4, 5.4, 16.0], f: FG },
        /* キック: 奥の足で足置きに立ち上がり、手前の足を前の覆いより上へ突き出す */
        lift: { hip: [-0.2, 15.6], lean: 2, head: [0, 0], feet: { near: [7.0, 4.8, 10.4, 6, 16], far: FEET.far }, n: [-3.6, 6.2, 16.6], f: FG },
        kick: { hip: [1.0, 15.8], lean: -7, head: [0, 0], feet: { near: [11.9, 4.6, 14.4, -64, 12], far: FEET.far }, n: [-1.6, 6.4, 17.0], f: FG, bike: [1, 0] },
        kick1: { hip: [1.2, 15.8], lean: -8, head: [0, 0], feet: { near: [12.2, 4.6, 14.6, -64, 12], far: FEET.far }, n: [-2.0, 6.4, 16.8], f: FG, bike: [0.6, 0] },
        fold: { hip: [-0.2, 15.4], lean: 2, head: [0, 0], feet: { near: [7.6, 5.0, 10.0, -10, 14], far: FEET.far }, n: [-3.2, 6.2, 16.4], f: FG },
        /* 前輪の叩きつけ。両手とも握りから離さない。後輪は、いつも同じ所に着いたまま。
           squat 沈んで縮む → pull 体を後ろへ引いて前輪を持ち上げる → peak 一番上で一瞬止まる（一番高い所で少し止まるから、重さが読める） → fall 体を前へかぶせて落とす
           → land 前輪が敵に触れる → slam 前輪が地面を打ち、車体が深く沈む → bounce 前輪が小さく跳ね返る → settle 落ち着く
           lean は車体に対する角度。車体が起きた分だけ前へ倒しておかないと、のけぞりすぎる */
        squat: { hip: [-4.0, 12.6], lean: 24, head: [1.2, 1], feet: FEET, n: NG, f: FG, bike: [3.2, 0] },
        pull:  { hip: [-5.6, 13.6], lean: 26, head: [0.4, 0], feet: FEET, n: NG, f: FG, bike: [1.2, 24] },
        peak:  { hip: [-4.4, 14.6], lean: 44, head: [0, 0], feet: FEET, n: NG, f: FG, bike: [0, 44] },
        peak1: { hip: [-3.8, 14.8], lean: 50, head: [0.4, 0], feet: FEET, n: NG, f: FG, bike: [0, 48] },
        fall:  { hip: [-2.4, 14.6], lean: 46, head: [1.6, 0], feet: FEET, n: NG, f: FG, bike: [0, 28] },
        land:  { hip: [-2.6, 14.0], lean: 36, head: [1.8, 0.4], feet: FEET, n: NG, f: FG, bike: [0.6, 11] },
        slam:  { hip: [-3.4, 12.8], lean: 34, head: [1.8, 1.4], feet: FEET, n: NG, f: FG, bike: [3.4, 0] },
        slam1: { hip: [-3.8, 12.2], lean: 36, head: [1.8, 1.8], feet: FEET, n: NG, f: FG, bike: [3.8, 0] },
        bounce: { hip: [-3.6, 14.0], lean: 22, head: [0.8, 0], feet: FEET, n: NG, f: FG, bike: [0.4, 7] },
        settle: { hip: [-3.4, 13.4], lean: 16, head: [0.8, 0.4], feet: FEET, n: NG, f: FG, bike: [1.8, 0] },
        /* クリティカル: 同じ叩きつけを、もっと深く縮み、もっと高く上げて、もっと強く打つ */
        squatX: { hip: [-4.6, 12.0], lean: 30, head: [1.6, 1.6], feet: FEET, n: NG, f: FG, bike: [4.0, 0] },
        pullX:  { hip: [-5.8, 13.6], lean: 32, head: [0.4, 0], feet: FEET, n: NG, f: FG, bike: [1.0, 32] },
        peakX:  { hip: [-3.8, 14.8], lean: 56, head: [0, 0], feet: FEET, n: NG, f: FG, bike: [0, 58] },
        peakX1: { hip: [-3.2, 15.0], lean: 60, head: [0.4, 0], feet: FEET, n: NG, f: FG, bike: [0, 62] },
        fallX:  { hip: [-2.0, 14.8], lean: 52, head: [1.8, 0], feet: FEET, n: NG, f: FG, bike: [0, 32] },
        slamX:  { hip: [-3.4, 12.6], lean: 40, head: [2.0, 1.8], feet: FEET, n: NG, f: FG, bike: [4.4, 0] },
        slamX1: { hip: [-3.6, 12.4], lean: 41, head: [2.0, 2.2], feet: FEET, n: NG, f: FG, bike: [4.8, 0] },
        bounceX: { hip: [-3.6, 14.0], lean: 26, head: [0.8, 0], feet: FEET, n: NG, f: FG, bike: [0.2, 11] }
      }
    },
    battle: {
      type: 'bike', heavy: true, punch: {}, kick: {},
      /* burn [始まり, 終わり, 目印の数] 前輪を上げる勢いを付ける、後輪だけの空回り */
      attack: { keys: [[0, 'stand0'], [0.16, 'squat'], [0.23, 'squat'], [0.35, 'pull'], [0.47, 'peak'], [0.55, 'peak1'], [0.61, 'fall'], [0.65, 'land'], [0.69, 'slam'], [0.76, 'slam1'], [0.88, 'bounce'], [1.00, 'settle'], [1.20, 'stand0']],
        marks: { charge: 0.12, hit: 0.645 }, burn: [0.12, 0.44, 5] },
      crit: { keys: [[0, 'stand0'], [0.18, 'squatX'], [0.42, 'squatX'], [0.56, 'pullX'], [0.70, 'peakX'], [0.84, 'peakX1'], [0.91, 'fallX'], [0.95, 'land'], [0.99, 'slamX'], [1.08, 'slamX1'], [1.22, 'bounceX'], [1.36, 'settle'], [1.60, 'stand0']],
        marks: { charge: 0.14, hit: 0.945 }, burn: [0.12, 0.66, 10] }
    }
  });
})();