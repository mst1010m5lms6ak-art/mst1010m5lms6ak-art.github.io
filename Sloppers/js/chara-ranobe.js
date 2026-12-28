/* ===== 20・21. ラノベ系の2人 — 白銀の魔剣士（黒い細剣）と、竜角の魔王令嬢（王笏） =====
   「銀髪の剣士」「角のある魔王」は、よくある役柄。髪型・服・色・持ち物の組み合わせは、特定の作品に似せない */
(function () {
  var by = {}; CHARAS.forEach(function (c) { by[c.name] = c; });
  function pose(own, more) { var o = {}, k; for (k in own) o[k] = own[k]; for (k in more) o[k] = Object.assign({}, own[k], more[k]); return o; }
  var staff = by['星読みの魔女'].battle;

  CHARAS.push({
    name: '白銀の魔剣士',
    colors: { hair: [226, 8, 94], skin: [22, 20, 97], main: [350, 62, 38], sub: [250, 14, 20],
      pants: [250, 14, 24], leather: [250, 14, 26], metal: [44, 50, 84], blade: [262, 30, 34], eye: [348, 74, 80] },
    body: { shoulder: 3.7 },
    arm: { up: 'aAaaa', lo: 'aaGll', r: 1.2 }, glove: 'Ll', leg: 'ppppLllllll', boot: 'Ll',
    skirt: { len: 7, wide: 3.9, narrow: 3, flare: 1.7, fold: 'aAabdddDdabaAab', hem: 'G' },
    gear: [{ at: [[-2.8, -0.6, 20.4], [-5.2, -1.0, 14.6], [-6.2, -1.2, 9.4], [-7.6, -1.4, 5.0]], letters: 'aAaaabbb', r: [2.3, 0.7], sway: 0.6, under: true }],      // 背の短い外套
    sway: { from: 22, much: 1 },
    right: {
      behind: { locks: [[12, 17, 9.6, 24, 10.6, 32.4, 5], [15.5, 18, 14.6, 25, 14.4, 32.6, 5], [10.6, 16, 7.4, 23, 7.6, 30.6, 4.4]] },
      hair: { cap: { x: 15.6, y: 15.8, rx: 7.2, ry: 6.8, to: 22, from: [12, 21.5, 16] }, locks: [
          [14.2, 10.4, 9.6, 10.6, 7.8, 17, 3.8], [17.8, 10.4, 22, 10.8, 22.8, 17, 3.4], [12.8, 12, 7.4, 16, 8.8, 27.6, 4, 'h', -1.2], [18.6, 12, 23, 15, 22.6, 25.4, 2.8, 'h', 0.8],
          [13.4, 11, 9.8, 16, 11.0, 25.0, 3, 'h', 0.8], [16.4, 9.4, 18.6, 6.6, 21.4, 7.2, 2.4], [15.2, 9.6, 11.8, 12, 11.4, 20, 3.2], [15.8, 9.4, 13.4, 13, 13.6, 18.6, 3.2], [17.8, 9.4, 21.4, 12.4, 20.8, 19, 3.2], [16.2, 9.2, 17.6, 13, 15.6, 18.2, 3.2], [17.2, 9.4, 19.4, 13, 18.2, 18.2, 3]] },
      body: { x: 12, y: 25, rows: ['.dDDDDd.', 'aaGddGaa', 'aAaGGaab', 'aAadDaab', 'aAadGaab', 'aaaddaab', 'lLllGGlm'] },
      turned: { x: 13, y: 25, rows: ['.DDDd.', 'aaGdGa', 'aAaGGb', 'aAadDb', 'aAadGb', 'aaaadb', 'lLlGGm'] } },
    /* 細い剣なので、溜めは短く、振りは一番速い。振り終わりの形を、ほかの剣より長く残す */
    battle: {
      type: 'sword',
      weapon: { grip: [2, 18], rows: ['..V..', '..V..', '..Vz.'].concat(new Array(11).fill('..vz.'), ['.Gvz.', 'GGDGg', '..l..', '..l..', '..l..', '..G..']) },
      pose: { raise: { w: [-6.8, 5.0, 17.6], weapon: [-48] }, coil: { w: [-7.0, 4.6, 19.6], weapon: [-76] }, coil1: { w: [-7.6, 4.4, 19.2], weapon: [-88] }, drive: { w: [-5.2, 5.0, 21.4], weapon: [-88] }, rest: { weapon: [120] } },
      attack: { keys: [[0, 'stand0'], [0.11, 'raise'], [0.20, 'coil'], [0.26, 'coil1'], [0.30, 'drive'], [0.33, 'swing'], [0.36, 'hit'], [0.40, 'thru'], [0.47, 'over'], [0.58, 'rest'], [0.78, 'rest'], [0.92, 'lower'], [1.06, 'stand0']], show: [0.07, 0.98], marks: { hit: 0.355 } },
      crit: { keys: [[0, 'stand0'], [0.13, 'raise'], [0.30, 'deep'], [0.56, 'deep1'], [0.61, 'driveX'], [0.645, 'swingX'], [0.675, 'smash'], [0.72, 'thruX'], [0.80, 'overX'], [0.94, 'restX'], [1.22, 'restX'], [1.40, 'lower'], [1.56, 'stand0']], show: [0.07, 1.46], marks: { charge: 0.17, hit: 0.67 } } }
  });

  CHARAS.push({
    name: '竜角の魔王令嬢',
    colors: { hair: [344, 44, 92], skin: [16, 18, 97], main: [282, 30, 27], sub: [40, 58, 84],
      pants: [282, 26, 24], leather: [282, 26, 22], metal: [28, 28, 40], eye: [48, 82, 86] },
    body: { shoulder: 3.5 },
    arm: { up: 'sSsaa', lo: 'aAaad', r: 1.15 }, glove: 'Ll', leg: 'ppppppLLlll',
    skirt: { len: 8, robe: true, wide: 4, narrow: 3.1, flare: 2.8, fold: 'aAabaDabaaAabDabaAa', hem: 'D' },
    gear: [
      { on: 'head', at: [[-0.6, -4.6, 30], [-3.6, -7.0, 33.6], [-2.2, -8.0, 38]], letters: 'gggGGG', r: [1.9, 0.7], under: true },      // 角。奥
      { on: 'head', at: [[-0.4, 5.0, 29.6], [-3.6, 7.2, 33.0], [-2.4, 8.0, 37.8]], letters: 'gggGGG', r: [2.1, 0.7] }],                    // 角。手前
    sway: { from: 21, much: 1 },
    right: {
      behind: { locks: [[12, 17, 7.6, 23, 9.4, 33, 6, 'h', 1.4], [15.5, 18, 14.6, 25, 15.0, 33.2, 5.4, 'h', -1.2], [10.6, 16, 6.2, 22, 6.2, 29.8, 5, 'h', -1.6]] },
      hair: { cap: { x: 15.6, y: 15.8, rx: 7.2, ry: 6.8, to: 22, from: [12, 21.5, 16] }, locks: [
          [14.2, 10.4, 9.4, 10.8, 7.8, 17.4, 4], [17.8, 10.4, 22, 11, 22.8, 17.4, 3.6], [12.8, 13, 7.6, 17, 8.8, 26.6, 4.2, 'h', 1.6], [18.8, 13, 23.4, 16, 22.6, 26.4, 3.2, 'h', -1.2],
          [13.6, 11, 9.8, 15, 11.2, 23.0, 3], [14.8, 9.8, 12, 13, 12, 18.4, 3.2], [15.8, 9.6, 14.2, 13, 14, 17.8, 3.2], [17, 9.6, 17, 13, 16.6, 17.8, 3.2], [18.2, 9.8, 20, 13, 19.2, 18, 3.2], [18.8, 10.2, 21.8, 13, 21.4, 19.6, 2.8]] },
      body: { x: 12, y: 25, rows: ['..sSss..', 'dsDssDsd', 'aADDDDab', 'aAaGDaab', '.aAaDab.', 'aaaaaaab', 'dDDGGDde'] },
      turned: { x: 13, y: 25, rows: ['.sSs..', 'dsssDd', 'aADDDb', 'aAaGDb', 'aAaaDb', 'aaaaab', 'dDDGde'] } },
    /* 王笏。魔女のように大きく振りかぶらない。顔の前へ真っすぐ立てて高く上げ、相手を指して命じる */
    battle: {
      type: 'staff', far: true, speed: 17,
      weapon: { grip: [3, 13], rows: ['...G...', '.G.G.G.', '.GGDGG.', '.gDDDg.', '..gDg..', '...G...'].concat(new Array(13).fill('...g...'), ['..GGo..']) },
      pose: pose(staff.pose, { raise: { twist: -4, w: [9.0, 3.6, 14.4], weapon: [6] }, coil: { hip: [-1.6, 12.5], twist: -6, w: [9.4, 3.4, 18.8], weapon: [2] }, coil1: { hip: [-2.0, 12.3], twist: -6, w: [9.2, 3.4, 20.2], weapon: [-4] }, drive: { twist: -8, w: [10.4, 3.2, 20.6], weapon: [2] }, deep: { hip: [-2.4, 11.6], twist: -6, w: [8.8, 3.4, 19.6], weapon: [-4] }, deep1: { hip: [-2.8, 11.2], twist: -6, w: [8.4, 3.4, 20.4], weapon: [-10] }, driveX: { twist: -8, w: [10.2, 3.2, 20.4], weapon: [0] }, swing: { twist: -12, w: [12.0, 3.2, 20.4], weapon: [26] }, swingX: { twist: -14, w: [12.6, 3.2, 20.2], weapon: [28] } }),
      attack: { keys: [[0, 'stand0'], [0.14, 'raise'], [0.27, 'coil'], [0.40, 'coil1'], [0.45, 'drive'], [0.49, 'swing'], [0.53, 'point'], [0.60, 'kick0'], [0.72, 'aim0'], [0.96, 'aim0'], [1.12, 'lower'], [1.30, 'stand0']], show: [0.08, 1.18], marks: { shoot: 0.53 } },
      crit: { keys: [[0, 'stand0'], [0.15, 'raise'], [0.36, 'deep'], [0.72, 'deep1'], [0.78, 'driveX'], [0.825, 'swingX'], [0.87, 'pointX'], [0.94, 'kickX'], [1.10, 'aimX'], [1.40, 'aimX'], [1.58, 'lower'], [1.76, 'stand0']], show: [0.09, 1.64], marks: { charge: 0.20, shoot: 0.87 } } }
  });
})();
