/* バイク乗りの2人目と3人目。乗り物の書き方は chara-bike.js の頭にある。姿勢と攻撃は、1人目と同じ「その場での前輪の叩きつけ」。
   待機・進む・攻撃の姿勢は like(変える所) で写し、腰・前傾・足置き・握りの差だけを足す。だから、どのバイクでも技は同じで、重さと姿勢だけが違って見える */
(function () {
  var one = CHARAS.filter(function (c) { return c.ride; })[0];
  /* 1人目の姿勢を写す。hip は腰のずれ [前, 上]、lean は前傾の差、feet は足置き、n と f は握り */
  function like(o) {
    var out = {}, src = one.ride.pose, N = src.stand0.n, F = src.stand0.f, FT = src.stand0.feet;
    Object.keys(src).forEach(function (k) {
      var p = src[k], q = {}, m, own = /^(lift|kick1?|fold)$/.test(k); for (m in p) q[m] = p[m]; if (!own) { q.hip = [p.hip[0] + o.hip[0], p.hip[1] + o.hip[1]]; q.lean = p.lean + o.lean; }      // キックは、足が届くように元の腰のまま
      q.n = p.n === N ? o.n : p.n; q.f = p.f === F ? o.f : p.f; q.feet = { near: p.feet.near === FT.near ? o.feet.near : p.feet.near, far: p.feet.far === FT.far ? o.feet.far : p.feet.far }; out[k] = q;
    });
    return out;
  }
  /* 攻撃の時間を rate 倍にする。重いバイクは遅く、軽いバイクは速い */
  function slow(q, rate) {
    function t(v) { return Math.round(v * rate * 1000) / 1000; } var m = {}, k; for (k in q.marks) m[k] = t(q.marks[k]);
    return { keys: q.keys.map(function (a) { return [t(a[0]), a[1]]; }), marks: m, burn: [t(q.burn[0]), t(q.burn[1]), q.burn[2]] };
  }
  function battle(rate) { return { type: 'bike', heavy: true, punch: {}, kick: {}, attack: slow(one.battle.attack, rate), crit: slow(one.battle.crit, rate) }; }

  /* ===== 10. 荒野の測量士 — 丸い日よけ帽と銀の短い髪、砂色の服。銅色の大きなバイクに、荷物の袋と丸めた地図を積んでいる ===== */
  CHARAS.push({
    name: '荒野の測量士',
    colors: { hair: [220, 10, 82], skin: [22, 40, 84], main: [16, 64, 66], sub: [40, 40, 88],
      pants: [30, 30, 44], leather: [18, 40, 32], metal: [212, 12, 78], eye: [28, 60, 56] },
    arm: { up: 'dDddd', lo: 'ddelL', glove: 'Ll' }, leg: 'PppppPLLlll', boot: 'Ll',
    sway: { from: 21, much: 0.4 },
    right: {
      hat: { x: 5, y: 7, rows: [
        '.........dd...........',
        '......dddDDddd........',
        '.....ddDDDddddde......',
        '....ddDDDddddddde.....',
        '....dDDDdddddddde.....',
        '....ddDddddddddde.....',
        '....lLLLLlllllllm.....',
        '..dddDDDDDDDDdddddd...',
        '.ddDDDDDDDDDDDDDDDddd.',
        '..eeeeeeeeeeeeeeeeee..'] },
      hair: { cap: { x: 15.6, y: 17, rx: 6.8, ry: 5, to: 22, from: [12, 21.5, 16] }, locks: [
        [12.4, 15.4, 8.6, 17, 9.4, 24.4, 3.6], [20, 15.4, 22.6, 17, 21.8, 21.6, 2.4], [12.8, 15.4, 10.8, 18, 11.8, 23.4, 3, 'h', 0.5], [14, 15.4, 12.8, 17, 12.8, 20.4, 2.6], [15.2, 15.4, 14.2, 16.6, 13.8, 18.6, 2.6], [19.2, 15.4, 20.4, 16.8, 20.4, 19, 2.4], [17, 15.4, 17.4, 16.6, 16.8, 18.2, 2.8]] },
      body: { x: 12, y: 25, rows: ['.aAAaaa.', 'dDaaaddd', 'dDdaaldd', 'dDdldldd', 'dDldddld', 'dlddddde', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.aAaa.', 'dDaaad', 'dDdald', 'dDldld', 'dlddde', 'ldddde', 'llllLG'] } },
    ride: {
      yaw: 20, marks: { walk: 4, run: 6 },
      /* 低くて長い車体。高い握り、丸い灯り、涙の形の燃料入れ、後輪をおおう荷物の袋、その上に丸めた地図 */
      art: { x: -6, y: 25, rows: [
        '............................GG................',
        '...........................oGGg...............',
        '.............................ggo..............',
        '.............................ogo.gGGg.........',
        '..dDddddddddde...............ogogGDDGg........',
        '.dDDDdddddddedd.........aaaaaaoggGDDGg........',
        '.eddeeeeeeeeede.......aAAAAAaaaggoGGgaaAAAa...',
        '..eeo..llllllllllllllaAAAaaaaaabgggo.aAAAaaaa.',
        '.LLLllllLllllllllllmaAAaaaaaaabb.ogg.oobbbaab.',
        '.LlllllllmllllllllmmbaaaaaaabboooGgg..........',
        '.LlGGllllmaaaaaaaabboobbbbbboogggogg..........',
        '.LlGgllllmaAaaabooGGggGGggoogggo..ogg.........',
        '.LlllllllmaaabogGggggGggggoggo....ogg.........',
        '.mllllllmmbbogggGGggGGgggggogo.....ogg........',
        '..mmmmmmmoGGGGGgggggggggggooo......oGgo.......',
        '....gGGGGGGGGGGGgggGGGggggo.........ogo.......',
        '....ogggggggggggggggggggoo....................',
        '..............oooooooooo......................'] },
      pose: like({ hip: [-1.0, -0.2], lean: -5, feet: { near: [2.0, 3.3, 5.2, 0, 10], far: [2.2, -3.2, 5.2, 0, 4] }, n: [6.0, 4.0, 18.6], f: [6.2, -3.4, 18.8] })
    },
    battle: battle(1.12)
  });

  /* ===== 11. 雨町の新聞配り — 白くて丸い兜と風よけ眼鏡、珊瑚色の雨具。薄荷色の丸い小型バイク、後ろの箱に新聞 ===== */
  CHARAS.push({
    name: '雨町の新聞配り',
    colors: { hair: [20, 52, 42], skin: [24, 28, 96], main: [156, 34, 82], sub: [8, 62, 92],
      pants: [218, 30, 40], leather: [22, 36, 34], metal: [204, 10, 92], eye: [158, 48, 52] },
    arm: { up: 'dDddd', lo: 'dddDe', glove: 'Ll' }, leg: 'PppppPPddll', boot: 'Dd',
    sway: { from: 22, much: 0.6 },
    right: {
      hat: { x: 7, y: 7, rows: [
        '......gggggg......',
        '....ggGGGGgggg....',
        '...gGGGGGggDDgg...',
        '..ggGGGGgggDDDgg..',
        '..gGGGGggggDDdggo.',
        '..gGGGgggggdddggo.',
        '.ggGGgggLLLLlLLLo.',
        '.gggggglVvkqlVvkl.',
        '.ggggggolllllllll.',
        '.oggggo...........',
        '..ogoo............'] },
      hair: { cap: { x: 15.6, y: 17, rx: 6.6, ry: 5, to: 22, from: [12, 21.5, 16] }, locks: [
        [12.2, 16, 8.6, 19, 9.0, 25.6, 3.4], [12.8, 16, 10.6, 19, 11.6, 24.6, 3], [20.2, 16, 22.4, 17.6, 21.8, 22, 2.4], [14, 16, 12.8, 17.4, 12.8, 20.6, 2.4], [15.4, 16, 14.6, 17, 14, 18.6, 2.4], [19.2, 16, 20.4, 17.2, 20.4, 19.2, 2.4], [17.4, 16, 17.8, 17, 17.2, 18.4, 2.4]] },
      body: { x: 12, y: 25, rows: ['.dDDDDd.', 'dDDddddd', 'dDddGddd', 'dDdddddd', 'dDddGdde', 'dddddddd', 'deddddde'] },
      turned: { x: 13, y: 25, rows: ['.dDDd.', 'dDDddd', 'dDddGd', 'dDdddd', 'dDddGe', 'ddddde', 'edddde'] } },
    ride: {
      yaw: 20, marks: { walk: 4, run: 6 },
      /* 前の板から床、後ろの丸いおおいまで、ひと続きの丸い車体。足は床に置く */
      art: { x: -6, y: 25, rows: [
        '..vVvVVv....................g.................',
        '..VvVvVV...................lgGGg..............',
        '.LLLLLLLLl................lllGDDGg............',
        '.LlllllllmL.................aGDDGg............',
        '.Llllllllm..................aAGGga............',
        '.lllllllmm..................aAaaab............',
        '.mmmmmmmm.lllllllllll.......aAaaab.aAAAa......',
        '...gggGGllLLLlllllllllm......aAaabaAAaaaaa....',
        '..aaAAAAAaallllllllmmm.......aAaaaaaaaaaaab...',
        '.aAAAAAAAAAaaaaaaaaab........aAaabbooooobbab..',
        '.aAAAaaaaaaaaaaaaaaab........aAaaab.ogo...ob..',
        'aAAaaaaDDDDDaaaaaaaab........aAaaab..ogo......',
        'aAaaaaaaaaaaaaaaaaaab.......aAaaab....ogo.....',
        'aaaaaaaaaaaaaaaaaaaab......aAAaaab....oGg.....',
        '.baaaaaaaaaaaaaaaaaaaaaaaaaAAaaab......oo.....',
        '..bbaaaaaaabbAAAAAAAAAAAAAAaaaab..............',
        '....bbbbb..obaaDDDDDDDDDaaaaabb...............',
        '............oobbbbbbbbbbbbbbo.................'] },
      pose: like({ hip: [0.2, 0.2], lean: -4, feet: { near: [4.4, 3.3, 5.0, 0, 10], far: [4.6, -3.2, 5.0, 0, 4] }, n: [6.8, 3.9, 18.0], f: [7.0, -3.3, 18.2] })
    },
    battle: battle(0.92)
  });
})();
