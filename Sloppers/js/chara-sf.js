/* ===== 16・17. SF系の2人 — 軌道の哨戒兵（光線銃）と、月面の技師（大レンチ） =====
   光線銃の光、溶接の火花は描かない。武器の形だけで見せる */
(function () {
  var by = {}; CHARAS.forEach(function (c) { by[c.name] = c; });
  function pose(own, more) { var o = {}, k; for (k in own) o[k] = own[k]; for (k in more) o[k] = Object.assign({}, own[k], more[k]); return o; }
  var gun = by['港の銃士'].battle, axe = by['雪山の木こり'].battle;

  var trooper = {
    name: '軌道の哨戒兵',
    colors: { hair: [184, 34, 94], skin: [20, 34, 84], main: [22, 84, 92], sub: [214, 10, 94],
      pants: [222, 22, 28], leather: [222, 22, 30], metal: [216, 16, 62], blade: [186, 60, 92], eye: [176, 70, 72] },
    body: { shoulder: 4.0 },
    arm: { up: 'aAaaa', lo: 'dDDll', pad: 'DDddg', r: 1.3 }, glove: 'Ll', leg: 'pppaaPpDddd', boot: 'Dd',
    gear: [{ at: [[-3.4, 0.6, 20.4], [-4.2, 0.6, 14.4]], letters: 'dDDDddg', r: 2.3, under: true },      // 背中の呼吸装置
      { at: [[1.6, 4.0, 11.6], [1.4, 4.6, 9.2]], letters: 'gGgo', r: 1.4 }],                                    // 右の腰の小箱
    sway: { from: 21, much: 0.3 },
    right: {
      hair: { cap: { x: 15.6, y: 16, rx: 7, ry: 6.8, to: 22, from: [12, 21.5, 16] }, locks: [
          [13.2, 11, 9.0, 12, 8.0, 18.8, 3.6], [12.6, 13.4, 8.8, 17, 10.2, 24.2, 3.8], [17.8, 10.2, 22, 11.2, 22.6, 17, 3.4], [18.8, 12, 22.6, 15, 21.8, 20.4, 2.6],
          [15.4, 9.4, 11.6, 10.8, 10.4, 19.6, 3.4], [16.2, 9.2, 13.4, 12.2, 12.4, 18.6, 3.2], [17, 9.2, 21, 10.8, 21.2, 17.4, 3.4], [16.6, 9.4, 16.8, 13, 14.6, 18.4, 3.4], [17.2, 9.4, 19.2, 13, 17.8, 18, 3.4]],
        x: 9, y: 16, rows: ['GGg...........', 'GDDg..........', 'GDDo..........', '.go...........'] },                       // 耳の受話器
      body: { x: 12, y: 25, rows: ['.dDDDDd.', 'aaDGgDaa', 'aAaDDaab', 'aAaaaaab', 'dDaaaadd', 'aaaaaaab', 'gGggGGgo'] },
      turned: { x: 13, y: 25, rows: ['.DDDd.', 'aaDGga', 'aAaDab', 'aAaaab', 'dDaaad', 'aaaaab', 'gGgGgo'] } },
    /* 撃った後の跳ね上がりは小さく、短く止める。火薬の銃ではないので、体はほとんど押されない */
    battle: {
      type: 'gun', side: true, far: true, speed: 70,
      weapon: { two: -7, loose: true, grip: [2, 16], reach: 16, rows: ['..VV.', '..VV.', '.gVVg', '.GGgo', '.GGgo', '.DDdo', '.GVgo', '.GVgo', '.GVgo', '.DDdo', '.GGgo', 'GGGgo', 'GgGgg', '.GGgo', '.DDgo', '..Gg.', '..Ggg', '..Gg.', '.GGgo', '.Dddo', '.Dddo', '.Dddo', '.oooo'] },
      pose: pose(gun.pose, { recoil: { hip: [-0.4, 12.3], lean: 3, R: [1.0, 3.1, 18.7], weapon: [82] }, recoil1: { hip: [0, 12.4], lean: 5, R: [1.8, 3.0, 18.5], weapon: [87] }, blast: { hip: [-1.0, 11.1], lean: 1, R: [0.4, 3.1, 17.8], weapon: [76] }, blast1: { hip: [-0.4, 11.1], lean: 5, R: [1.4, 3.0, 17.4], weapon: [84] } }),
      attack: { keys: [[0, 'stand0'], [0.14, 'ready'], [0.25, 'aim'], [0.44, 'aim'], [0.475, 'recoil'], [0.53, 'recoil'], [0.64, 'recoil1'], [0.80, 'aim'], [0.94, 'ready'], [1.12, 'stand0']], show: [0.08, 1.02], marks: { shoot: 0.44 } },
      crit: { keys: [[0, 'stand0'], [0.14, 'ready'], [0.30, 'deep'], [0.84, 'deep1'], [0.88, 'blast'], [0.95, 'blast'], [1.16, 'blast1'], [1.32, 'ready'], [1.52, 'stand0']], show: [0.08, 1.41], marks: { charge: 0.32, shoot: 0.84 } } }
  };
  /* 右の耳は長い髪の房、左を向くと、短く刈った側が見える */
  trooper.left = { hair: { cap: trooper.right.hair.cap, x: 9, y: 16, rows: trooper.right.hair.rows, locks: [
    [13.2, 11, 9.4, 12, 8.6, 17.6, 3.4], [12.8, 13.4, 10, 16, 10.4, 21, 3.2], [17.8, 10.2, 22, 11.2, 22.6, 17, 3.4], [18.8, 12, 22.8, 15, 22.2, 23.4, 3.0],
    [15.4, 9.4, 11.8, 10.8, 11, 17.6, 3.2], [18.2, 9.2, 21.4, 10.8, 21.6, 19, 3.6], [16.6, 9.2, 14.8, 12.6, 14.0, 18.4, 3.8], [18.0, 9.2, 19.0, 12.8, 18.0, 18.4, 3.8]] } };
  CHARAS.push(trooper);

  CHARAS.push({
    name: '月面の技師',
    colors: { hair: [12, 58, 58], skin: [24, 40, 80], main: [236, 30, 66], sub: [32, 82, 96],
      pants: [236, 30, 58], leather: [40, 6, 90], metal: [210, 10, 86], blade: [36, 60, 88], eye: [96, 52, 66] },
    body: { shoulder: 4.4 },
    arm: { up: 'aAaDa', lo: 'aaaLl', r: 1.6 }, glove: 'Ll', leg: 'ppPppDppLll', boot: 'Ll',
    skirt: { len: 3, wide: 4.4, narrow: 3.6, flare: 0.3, fold: 'aAabaaaabaAa', hem: 'a' },
    gear: [{ at: [[-4.6, 0.4, 21.4], [-5.2, 0.4, 13.8]], letters: 'lLLLLlllm', r: 3.0, under: true },      // 背負った生命維持装置
      { at: [[-4.6, 3.2, 21.6], [-2.0, 4.8, 22.4], [2.2, 4.0, 20.6]], letters: 'dDDd', r: 0.8 }],               // 胸へ回る管
    sway: { from: 21, much: 0.4 },
    right: {
      hair: { cap: { x: 15.6, y: 15.8, rx: 7.2, ry: 6.8, to: 22, from: [12, 21.5, 16] }, locks: [
          [13, 12, 8.8, 9.4, 7.8, 13.4, 4.4], [12.4, 14, 7.6, 14, 7.6, 18.6, 4.4], [12.4, 16, 8.4, 19, 9.8, 22.6, 4], [15, 11, 12, 6.6, 10.2, 9.8, 4.4], [16.6, 11, 17, 6.2, 14.4, 7.6, 4.4], [17.6, 11, 21.4, 7, 19.4, 8.6, 4.4], [18.6, 12, 24, 10.2, 22.8, 14.4, 4.4], [19, 14, 23.8, 15.6, 22, 19.4, 3.4],
          [14.6, 11, 10.6, 13, 11, 18.6, 3.4], [15.6, 10.8, 13.4, 14.4, 13.4, 18.2, 3.2], [17.8, 10.8, 20.8, 13, 20.6, 18.2, 3.4], [16.8, 10.8, 18, 14, 17, 18, 3.2]],
        x: 9, y: 11, rows: ['.....dDDDDd...', '..dDDddddddDd.'] },                                                            // 髪を留める布
      body: { x: 11, y: 25, rows: ['.lLLLLLl.', 'lLLllllLm', 'aaDDDDDaa', 'aAaGDgaab', 'aAaGGgaab', 'aaaaaaaab', 'dDDDgGDDe'] },
      turned: { x: 12, y: 25, rows: ['.LLLLl.', 'lLLllLm', 'aaDDDDa', 'aAaGDga', 'aAaaaab', 'aaaaaab', 'dDDDgGe'] } },
    /* 斧と同じ、その場での叩き付け。刃が食い込まないので、抜く動き（tug）は無く、口の重さで一度跳ねる */
    battle: {
      type: 'axe', heavy: true,
      weapon: { two: 4, grip: [3, 20], reach: 19, rows: ['.GG.GG.', 'GGo.GGo', 'GGo.GGo', 'GGg.Ggo', '.GGGGo.', '..GGo..', '..DDe..'].concat(new Array(13).fill('...g...'), ['...D...', '...D...', '...D...', '..DDe..']) },
      pose: pose(axe.pose, { over: { weapon: [108], w: [9.4, 3.0, 11.0] }, overX: { weapon: [106], w: [9.2, 3.0, 9.6] } }),
      attack: { keys: [[0, 'stand0'], [0.16, 'raise'], [0.28, 'heft'], [0.38, 'coil'], [0.46, 'coil1'], [0.53, 'drive'], [0.58, 'swing'], [0.62, 'hit'], [0.655, 'thru'], [0.73, 'over'], [0.83, 'rest'], [1.02, 'rest'], [1.24, 'lower'], [1.44, 'stand0']], show: [0.10, 1.34], marks: { hit: 0.615 } },
      crit: { keys: [[0, 'stand0'], [0.17, 'raise'], [0.31, 'heft'], [0.48, 'deep'], [0.80, 'deep1'], [0.88, 'driveX'], [0.935, 'swingX'], [0.98, 'smash'], [1.02, 'thruX'], [1.11, 'overX'], [1.22, 'restX'], [1.52, 'restX'], [1.78, 'lower'], [1.98, 'stand0']], show: [0.11, 1.88], marks: { charge: 0.26, hit: 0.975 } } }
  });
})();
