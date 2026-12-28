/* ===== 9. 高架の保線員 — 近未来の高架道路を見回る人。いつもバイクに乗っている。右利き =====
   蛍光の黄緑の安全ベスト、水色の反射帯、額へ上げた保護眼鏡、右腕だけ機械の義手。
   攻撃は、バイクごとの突進。誘導棒は、クリティカル攻撃のとどめだけに使う。
   待機から攻撃まで、全部の動きをバイクに乗ったまま行う。待機でも足を着かない（自分で釣り合いを取るバイク）。

   ride  乗り物の決まり
     yaw    乗っている時の体の向き。車体は真横なので、普段の42より横を向く
     marks  歩く・走るの1周で、車輪の目印がいくつ進むか。進む速さもここから決まる
     artR, artL   車体の設計図。右から見た絵と、左から見た絵。x, y は左上の位置。車輪は pose.js が描く
     pose   姿勢。数字は水平なバイクの上の位置 [前, 手前, 高さ]。素手は n と f、誘導棒を持つ時は w と o。
            bike [沈み, 前輪を上げる角度（負なら前のめりで、後輪が浮く）]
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
        /* 突進。両手とも握りから離さない。coil 尻を引いて伏せ、後輪を空回りさせる → dash 前輪が少し浮く勢いで飛び出す → bang ぶつかって前のめり（後輪が浮き、尻が前へ出る） → drop 後輪が落ちて沈む */
        coil: { hip: [-5.2, 13.2], lean: 26, head: [1.4, 1], feet: FEET, n: NG, f: FG, lid: 4, bike: [2.2, 0] },
        coil1: { hip: [-5.8, 12.8], lean: 30, head: [1.6, 1.2], feet: FEET, n: NG, f: FG, lid: 4, bike: [2.8, 0] },
        dash: { hip: [-5.0, 13.2], lean: 34, head: [1.8, 1.2], feet: FEET, n: NG, f: FG, lid: 4, bike: [1.6, 9] },
        dash1: { hip: [-4.8, 13.2], lean: 36, head: [2.0, 1.4], feet: FEET, n: NG, f: FG, lid: 4, bike: [1.0, 3] },
        bang: { hip: [-1.6, 14.2], lean: 26, head: [2.0, 0.6], feet: FEET, n: NG, f: FG, lid: 4, bike: [1.8, -8] },
        bang1: { hip: [-1.2, 14.4], lean: 24, head: [1.8, 1.0], feet: FEET, n: NG, f: FG, lid: 4, bike: [1.4, -11] },
        drop: { hip: [-3.4, 13.2], lean: 15, head: [0.8, 0.6], feet: FEET, n: NG, f: FG, lid: 4, bike: [2.6, 0] },
        /* 跳ぶ突進: 前輪から跳び出し、頂点で前を下げ、前輪から落ちて当てる */
        hop: { hip: [-2.6, 15.2], lean: 16, head: [0.6, -0.6], feet: FEET, n: NG, f: FG, lid: 0, bike: [-0.6, 18] },
        top: { hip: [-3.2, 15.4], lean: 20, head: [1.2, 0], feet: FEET, n: NG, f: FG, lid: 4, bike: [-0.8, 9] },
        dive: { hip: [-3.6, 15.2], lean: 28, head: [1.8, 0.6], feet: FEET, n: NG, f: FG, lid: 4, bike: [-0.6, -11] },
        land: { hip: [-2.6, 12.8], lean: 27, head: [1.6, 1.4], feet: FEET, n: NG, f: FG, lid: 4, bike: [3.0, 0] },
        /* クリティカルのとどめ: 前輪を高く上げて止める → 落ちる勢いで、前輪と誘導棒を同時に叩きつける */
        rear: { hip: [-3.6, 13.6], lean: 20, twist: -8, feet: FEET, o: NG, w: [-1.6, -4.6, 22.6], weapon: [-52], lid: 4, bike: [0, 25] },
        rear1: { hip: [-3.8, 13.6], lean: 20, twist: -10, feet: FEET, o: NG, w: [-2.4, -4.6, 22.6], weapon: [-60], lid: 4, bike: [0, 28] },
        slam: { hip: [0.2, 14.0], lean: 28, twist: 8, head: [1, 0], feet: FEET, o: NG, w: [11.4, -3.4, 13.0], weapon: [114], lid: 4, bike: [2.6, 0] },
        slam1: { hip: [0.2, 13.4], lean: 31, twist: 10, head: [1, 1], feet: FEET, o: NG, w: [10.6, -3.4, 11.4], weapon: [126], lid: 4, bike: [2.8, 0] }
      },
      right: {
        rear: { twist: 10, o: FG, w: [-6.0, 5.0, 23.0], weapon: [-44] }, rear1: { twist: 12, o: FG, w: [-6.8, 4.8, 23.0], weapon: [-54] },
        slam: { twist: -14, o: FG, w: [11.2, 4.2, 13.0] }, slam1: { twist: -16, o: FG, w: [10.4, 4.0, 11.4] }
      }
    },
    battle: {
      type: 'baton', heavy: true,
      weapon: { grip: [1, 15], rows: ['.D.', 'DDd'].concat(repeat('DDd', 9), ['GGo', 'GGo', 'lll', '.l.', '.l.', '.l.', '.g.']) },
      /* dash [走り出し, 最高の速さになる, ぶつかる, 止まる, 車輪の目印の数]。進む距離もここから決まる / burn [始まり, 終わり, 目印の数] 後輪だけの空回り */
      attack: { keys: [[0, 'stand0'], [0.14, 'coil'], [0.28, 'coil1'], [0.36, 'dash'], [0.54, 'dash1'], [0.60, 'bang'], [0.66, 'bang1'], [0.72, 'bang1'], [0.84, 'drop'], [1.08, 'stand0']],
        fast: [0.06, 0.86], marks: { charge: 0.12, hit: 0.575 }, dash: [0.28, 0.38, 0.575, 0.70, 9], burn: [0.10, 0.34, 4] },
      crit: { keys: [[0, 'stand0'], [0.16, 'coil'], [0.52, 'coil1'], [0.60, 'dash'], [0.84, 'dash1'], [0.90, 'bang'], [0.96, 'bang1'], [1.14, 'rear'], [1.26, 'rear1'], [1.34, 'slam'], [1.41, 'slam1'], [1.76, 'slam1'], [2.04, 'stand0']],
        show: [1.05, 1.90], fast: [0.08, 1.44], marks: { charge: 0.14, cut: 0.875, smash: 1.335 }, dash: [0.52, 0.62, 0.875, 1.00, 14], burn: [0.12, 0.58, 11] },
      leap: { keys: [[0, 'stand0'], [0.14, 'coil'], [0.22, 'coil1'], [0.33, 'hop'], [0.46, 'top'], [0.60, 'dive'], [0.68, 'dive'], [0.75, 'land'], [0.96, 'land'], [1.24, 'stand0']],
        fast: [0.07, 0.80], air: [0.27, 0.68, 15, 0.7], marks: { off: 0.27, hit: 0.68, land: 0.68 }, dash: [0.20, 0.30, 0.68, 0.90, 12], burn: [0.10, 0.24, 2] }
    }
  });
})();