/* ===== 9. 高架の保線員 — 近未来の高架道路を見回る人。いつもバイクに乗っている。右利き =====
   蛍光の黄緑の安全ベスト、水色の反射帯、額へ上げた保護眼鏡、右腕だけ機械の義手。武器は、伸び縮みする誘導棒。
   待機から攻撃まで、全部の動きをバイクに乗ったまま行う。待機でも足を着かない（自分で釣り合いを取るバイク）。

   ride  乗り物の決まり
     yaw    乗っている時の体の向き。車体は真横なので、普段の42より横を向く
     marks  歩く・走るの1周で、車輪の目印がいくつ進むか。進む速さもここから決まる
     artR, artL   車体の設計図。右から見た絵と、左から見た絵。x, y は左上の位置。車輪は pose.js が描く
     pose   姿勢。数字は水平なバイクの上の位置 [前, 手前, 高さ]。素手は n と f、誘導棒を持つ時は w と o。
            bike [沈み, 前輪を上げる角度]
     right  右を向く時だけ変える項目（誘導棒の手が手前になる） */
(function () {
  var FEET = { near: [0.6, 3.3, 2.4, 0, 12], far: [0.8, -3.2, 2.4, 0, 4] }, NG = [6.4, 3.9, 17.0], FG = [6.6, -3.3, 17.2];      // 足置きと、手前・奥の握り
  function repeat(r, n) { return new Array(n).fill(r); }
  CHARAS.push({
    name: '高架の保線員',
    colors: { hair: [236, 34, 34], skin: [24, 32, 93], main: [72, 66, 84], sub: [186, 42, 96],
      pants: [224, 30, 50], leather: [250, 16, 26], metal: [222, 14, 66], eye: [184, 70, 66] },
    arm: { up: 'aappp', lo: 'pppll', glove: 'Ll' }, armR: { up: 'gGogg', lo: 'GgoGg', glove: 'Gg', r: 1.2 },
    leg: 'pppppgppggg', boot: 'Gg',
    gear: [{ on: 'head', at: [[-3.4, 5.4, 25], [-7, 5.8, 29], [-11.4, 5.8, 34.6]], letters: 'gggggD', r: [1.2, 0.8] }],     // 右耳の受信機の、短い角
    sway: { from: 19, much: 0.7 },
    right: {
      hair: { x: 6, y: 7, rows: [
        '.......h...h......',
        '...h..hhh.hhhh.h..',
        '....hhhHhihHhhhh..',
        '.h.hhHHhihHhihhhh.',
        '..hhhHhihHHhihDhih',
        'hhhhHhihhHhihhDhih',
        '.hhhhihhhhihhdDhi.',
        '..llllllgDDDDDDDDg',
        '.hhllllogddddddddo',
        'hhhhhhhoggggggo...',
        '.hhihggi.hh.hh.i..',
        '..hhgDDg.......i..',
        '.hhhgDDg.......i..',
        'h.hihggi..........',
        '..hhhihi..........',
        '.hhihhi...........',
        '...hii............'] },
      body: { x: 12, y: 25, rows: ['.pppppp.', 'aAppppaa', 'aDaPpaDa', 'aDaapaDb', 'dddddddd', 'aAaaaaab', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.pppp.', 'aAppaa', 'aDapaD', 'aDaapD', 'dddddd', 'aAaaab', 'llllLG'] } },
    left: {
      hair: { x: 8, y: 7, rows: [
        '......h...h.......',
        '..h.hhhh.hhh..h...',
        '..hhhHHihhhihhh...',
        '.hhhHHihhhihhhh.h.',
        'hihhHihhhihhhihh..',
        'hihHHihhhihhihhhhh',
        '.ihHihhhihhhihhhh.',
        'gDDDDDDDDgllllll..',
        'oddddddddgollllhh.',
        '...oggggggohhhhhhh',
        '..i.hh.hh.igghihh.',
        '..i.......gllghh..',
        '..i.......gllghhh.',
        '..........igghih.h',
        '..........ihihhh..',
        '...........ihhihh.',
        '............iih...'] },
      body: { x: 12, y: 25, rows: ['.pppppp.', 'aappppAa', 'aDapPaDa', 'aDapaaDb', 'dddddddd', 'aAaaaaab', 'lGLlllll'] },
      turned: { x: 13, y: 25, rows: ['.pppp.', 'aappAa', 'DapaDa', 'DpaaDb', 'dddddd', 'aAaaab', 'GLllll'] } },
    ride: {
      yaw: 20, marks: { walk: 4, run: 6 },
      /* 右から見た車体。低い電池の箱、光る帯、跳ね上がった短い尾、四角い前の覆い */
      artR: { x: -6, y: 25, rows: [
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
        '...........ogggggggggggggggoo.................',
        '............ollllllllllllloo..................'] },
      /* 左から見た車体。こちら側には光る帯の代わりに、道具の筒と、充電の口がある */
      artL: { x: -8, y: 25, rows: [
        '...............gGG............................',
        '..............gDDG............................',
        '.............gaaaGll..........................',
        '............gaaaagll..........................',
        '...........gaaaagol.....................gGGGG.',
        '..........ogaaaag....................gGGaaaDD.',
        '........oggaaaggo.................gGGaaaaagg..',
        '.......oggaagggoo....glllllllllllgaaaaaoo.....',
        '.......ogaagggggggggglllllllllllaggo..........',
        '.......ggo.oaaaaAAAAAAAAAAAAAAAAAAgo..........',
        '.......ogo..oaaaaaaaaaaaaaaaaaaaaaoo..........',
        '.......ogo...oogggggggggggggggggggoog.........',
        '...............ogGGGGGGGGgDDgGGGGGGgGg........',
        '...............ogLLLLLLLLogDDgogogogGg........',
        '...............ooLlllllllogggggogogogGg.......',
        '................ogmmmmmmmogoggoggogg..........',
        '.................ooggggggggggggggggo..........',
        '..................oolllllllllllllo............'] },
      pose: {
        stand0: { hip: [-3.2, 14.0], lean: 12, head: [0.8, 0], feet: FEET, n: NG, f: FG },
        stand1: { hip: [-3.2, 14.0], lean: 11, head: [0.8, 0], puff: 0.9, feet: FEET, n: NG, f: FG },
        walk: { hip: [-3.2, 14.0], lean: 14, head: [0.8, 0], feet: FEET, n: NG, f: FG, bike: [0.4, 0] },
        run: { hip: [-4.0, 13.8], lean: 27, head: [1.4, 0.8], feet: FEET, n: NG, f: FG, bike: [0.8, 0] },
        /* パンチ: 手前の手だけ握りを離し、奥の手で支えて体ごと前へ出す */
        load: { hip: [-3.8, 13.8], lean: 8, twist: 12, head: [0, 0], feet: FEET, n: [-6.0, 5.6, 16.6], f: FG, lid: 4, bike: [1, 0] },
        straight: { hip: [-0.6, 14.4], lean: 20, yaw: 16, twist: -18, head: [1, 0], feet: FEET, n: [12.0, 3.0, 18.8], f: FG, lid: 4, bike: [1.6, 0] },
        straight1: { hip: [-0.4, 14.4], lean: 22, yaw: 16, twist: -20, head: [1, 0], feet: FEET, n: [12.4, 2.8, 18.4], f: FG, lid: 4, bike: [1.2, 0] },
        draw: { hip: [-2.2, 13.8], lean: 13, head: [0.6, 0], feet: FEET, n: [3.4, 5.4, 16.0], f: FG, lid: 4 },
        /* キック: 奥の足で足置きに立ち上がり、手前の足を前の覆いより上へ突き出す */
        lift: { hip: [0.8, 15.6], lean: 2, head: [0, 0], feet: { near: [7.0, 4.8, 10.4, 6, 16], far: FEET.far }, n: [-3.6, 6.2, 16.6], f: FG, lid: 4 },
        kick: { hip: [3.6, 15.6], lean: -8, head: [0, 0], feet: { near: [14.4, 4.6, 14.4, -64, 12], far: FEET.far }, n: [-1.6, 6.4, 17.0], f: FG, lid: 4, bike: [1, 0] },
        kick1: { hip: [3.8, 15.6], lean: -9, head: [0, 0], feet: { near: [14.8, 4.6, 14.8, -64, 12], far: FEET.far }, n: [-2.0, 6.4, 16.8], f: FG, lid: 4, bike: [0.6, 0] },
        fold: { hip: [0.8, 15.4], lean: 2, head: [0, 0], feet: { near: [7.6, 5.0, 10.0, -10, 14], far: FEET.far }, n: [-3.2, 6.2, 16.4], f: FG, lid: 4 },
        /* 誘導棒。左を向くと右手は奥なので、溜めは腰の後ろへ低く引く */
        windup: { hip: [-3.8, 14.0], lean: 8, twist: -8, feet: FEET, o: NG, w: [-4.0, -5.0, 17.0], weapon: [-74], lid: 4, bike: [0.8, 0] },
        windup1: { hip: [-4.2, 13.8], lean: 6, twist: -10, feet: FEET, o: NG, w: [-6.0, -5.0, 15.6], weapon: [-92], lid: 4, bike: [1.2, 0] },
        swing: { hip: [-1.4, 14.2], lean: 14, head: [1, 0], feet: FEET, o: NG, w: [6.4, -4.2, 21.6], weapon: [34], lid: 4, bike: [1, 0] },
        hit: { hip: [-0.4, 14.2], lean: 24, twist: 6, head: [1, 0], feet: FEET, o: NG, w: [11.4, -3.6, 15.6], weapon: [98], lid: 4, bike: [2, 0] },
        thru: { hip: [-0.2, 14.0], lean: 26, twist: 8, head: [1, 0], feet: FEET, o: NG, w: [10.6, -3.6, 13.6], weapon: [118], lid: 4, bike: [2.2, 0] },
        /* クリティカル: 深く沈んで後輪を空回りさせる → 前輪を高く上げて止める → 落ちる勢いで叩く */
        sink: { hip: [-4.6, 12.8], lean: 24, head: [1, 1], feet: FEET, o: NG, w: [-6.4, -5.0, 14.6], weapon: [-98], lid: 4, bike: [2.4, 0] },
        rear: { hip: [-3.6, 13.6], lean: 20, twist: -8, feet: FEET, o: NG, w: [-1.6, -4.6, 22.6], weapon: [-52], lid: 4, bike: [0, 25] },
        rear1: { hip: [-3.8, 13.6], lean: 20, twist: -10, feet: FEET, o: NG, w: [-2.4, -4.6, 22.6], weapon: [-60], lid: 4, bike: [0, 28] },
        slam: { hip: [0.2, 14.0], lean: 28, twist: 8, head: [1, 0], feet: FEET, o: NG, w: [11.4, -3.4, 13.0], weapon: [114], lid: 4, bike: [2.6, 0] },
        slam1: { hip: [0.2, 13.4], lean: 31, twist: 10, head: [1, 1], feet: FEET, o: NG, w: [10.6, -3.4, 11.4], weapon: [126], lid: 4, bike: [2.8, 0] },
        /* ジャンプ攻撃: 沈んで跳ね、足置きに立ち、両輪で着くと同時に叩く */
        hop: { hip: [-1.8, 15.2], lean: 14, head: [0, -1], feet: FEET, o: NG, w: [-1.6, -4.6, 21.0], weapon: [-60], lid: 0, bike: [-0.6, 17] },
        top: { hip: [-1.6, 15.6], lean: 10, twist: -8, feet: FEET, o: NG, w: [-1.8, -4.4, 23.2], weapon: [-66], lid: 4, bike: [-0.8, 12] }
      },
      right: {
        windup: { twist: 8, o: FG, w: [-6.2, 5.2, 21.6], weapon: [-46] }, windup1: { twist: 12, o: FG, w: [-7.4, 4.8, 21.4], weapon: [-66] },
        swing: { twist: -6, o: FG, w: [5.6, 5.4, 21.8], weapon: [30] }, hit: { twist: -14, o: FG, w: [11.2, 4.2, 15.6] }, thru: { twist: -16, o: FG, w: [10.4, 4.0, 13.6] },
        sink: { twist: 12, o: FG, w: [-8.4, 4.8, 14.6] }, rear: { twist: 10, o: FG, w: [-6.0, 5.0, 23.0], weapon: [-44] }, rear1: { twist: 12, o: FG, w: [-6.8, 4.8, 23.0], weapon: [-54] },
        slam: { twist: -14, o: FG, w: [11.2, 4.2, 13.0] }, slam1: { twist: -16, o: FG, w: [10.4, 4.0, 11.4] },
        hop: { twist: 8, o: FG, w: [-6.0, 5.0, 21.6], weapon: [-52] }, top: { twist: 12, o: FG, w: [-6.4, 4.8, 23.6], weapon: [-60] }
      }
    },
    battle: {
      type: 'baton', heavy: true,
      weapon: { grip: [1, 15], rows: ['.D.', 'DDd'].concat(repeat('DDd', 9), ['GGo', 'GGo', 'lll', '.l.', '.l.', '.l.', '.g.']) },
      attack: { keys: [[0, 'stand0'], [0.14, 'windup'], [0.23, 'windup1'], [0.28, 'windup1'], [0.33, 'swing'], [0.37, 'hit'], [0.42, 'thru'], [0.62, 'thru'], [0.88, 'stand0']],
        show: [0.08, 0.74], fast: [0.06, 0.45], marks: { hit: 0.365 } },
      crit: { keys: [[0, 'stand0'], [0.18, 'sink'], [0.52, 'sink'], [0.72, 'rear'], [0.94, 'rear1'], [1.02, 'slam'], [1.09, 'slam1'], [1.50, 'slam1'], [1.80, 'stand0']],
        show: [0.10, 1.64], fast: [0.08, 1.12], marks: { charge: 0.18, smash: 1.015 }, spin: [0.16, 1.02, 16] },
      leap: { keys: [[0, 'stand0'], [0.15, 'sink'], [0.21, 'sink'], [0.31, 'hop'], [0.46, 'top'], [0.55, 'top'], [0.62, 'slam'], [0.69, 'slam1'], [1.02, 'slam1'], [1.28, 'stand0']],
        show: [0.09, 1.14], fast: [0.07, 0.71], air: [0.25, 0.615, 15, 0.7], marks: { off: 0.25, hit: 0.615, land: 0.615 } }
    }
  });
})();