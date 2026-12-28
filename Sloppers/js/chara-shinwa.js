/* ===== 14・15. 神話系の2人 — 暁の戦乙女（槍）と、冥府の渡し守（櫂） =====
   題材は、北欧とギリシャの古い神話の役目だけを借りる。特定の作品の人物の、髪・服・色の組み合わせには似せない。
   翼の兜は19世紀の舞台衣装から広まった形なので、兜ではなく、額の輪に小さな翼を付けた形にした */
(function () {
  var by = {}; CHARAS.forEach(function (c) { by[c.name] = c; });
  function pose(own, more) { var o = {}, k; for (k in own) o[k] = own[k]; for (k in more) o[k] = Object.assign({}, own[k], more[k]); return o; }
  var spear = by['峠の槍使い'].battle, great = by['鍛冶の老人'].battle;

  CHARAS.push({
    name: '暁の戦乙女',
    colors: { hair: [44, 56, 94], skin: [22, 24, 97], main: [204, 14, 92], sub: [198, 62, 70],
      pants: [204, 12, 74], leather: [36, 40, 58], metal: [44, 58, 92], blade: [44, 26, 92], eye: [196, 72, 70] },
    body: { shoulder: 3.8 },
    arm: { up: 'sSsss', lo: 'gGggs', pad: 'GGggo', r: 1.2 }, leg: 'ppppgGggggg', boot: 'Gg',
    skirt: { len: 7, wide: 4, narrow: 3.1, flare: 1.7, fold: 'aAabaaAabaaAab', hem: 'd' },
    gear: [
      { on: 'head', at: [[-1.6, -5.4, 28.6], [-4.6, -6.0, 32.4], [-8.4, -6.2, 34.2]], letters: 'ggGAAAA', r: [1.9, 0.8], under: true },      // 額の輪の翼。奥
      { on: 'head', at: [[-1.0, 6.2, 27.4], [-4.4, 6.8, 31.2], [-8.6, 7.0, 33.0]], letters: 'ggGAAAA', r: [2.1, 0.8] },                         // 手前
      { on: 'head', at: [[-6.4, 1.2, 24.4], [-8.2, 1.6, 18.6], [-7.2, 1.8, 11.6]], letters: 'hHhihHhihHhiGh', r: [2.0, 1.2], sway: 0.6, under: true }],   // 編んだ後ろ髪
    sway: { from: 21, much: 0.6 },
    right: {
      hair: { cap: { x: 15.6, y: 16, rx: 7.2, ry: 7, to: 22, from: [12, 21.5, 16] }, locks: [
          [13.6, 10.4, 9.4, 11.4, 8.0, 18.6, 3.6], [17.6, 10.2, 22, 11, 22.6, 17.6, 3.2], [12.4, 13, 8.8, 17, 9.4, 24.4, 3.4], [18.6, 12, 22.8, 15.4, 22.0, 24.0, 2.6],
          [15.6, 9.6, 12.2, 10.2, 10.4, 14.6, 3.4], [16.4, 9.4, 19.8, 9.6, 21.4, 14, 3.2], [13.8, 14.6, 11, 16.4, 11.2, 21.6, 2.8], [15.4, 14.4, 13.2, 15.6, 12.8, 18.4, 2.8], [19.2, 14.4, 21, 15.8, 21, 19.4, 2.6], [17.6, 14.4, 18.8, 15.6, 18.6, 18, 2.8], [16.4, 14.4, 16, 15.8, 15.6, 17.8, 2.6]],
        x: 9, y: 13, rows: ['.gGGGGGGGGGGg.', 'ggggGgDGgggggo'] },
      body: { x: 12, y: 25, rows: ['.gGGGGg.', 'GGgDDgGg', 'gGGggGgo', '.gGggGo.', 'aAaggaab', 'aaaaaaab', 'gGGDDGgo'] },
      turned: { x: 13, y: 25, rows: ['.GGGg.', 'GGgDgo', 'gGGggo', 'gGgggo', 'aAagaa', 'aaaaab', 'gGGDgo'] } },
    /* 峠の槍使いと同じ突きを、もっと短い溜めで、もっと高い所から打つ。構えの間、槍先は少し上を向く */
    battle: {
      type: 'spear', side: true,
      weapon: { two: -10, loose: true, push: true, grip: [3, 26], rows: ['...V...', '..VVz..', '..VVz..', '..Vvz..', 'V.Vvz.z', 'VVVvzzz', '.GGGgo.', '..GDo..', '...g...'].concat(new Array(24).fill('...l...'), ['..Ggo..', '...g...']) },
      pose: pose(spear.pose, { ready: { weapon: [72], R: [-3.6, 4.6, 15.2] }, pull: { weapon: [82], R: [-8.0, 4.4, 17.0] }, pull1: { weapon: [84], R: [-9.0, 4.2, 17.4] }, home: { weapon: [70] }, thrust: { R: [14.2, 2.4, 17.8] }, thrust1: { R: [15.2, 2.2, 17.4] } }),
      attack: { keys: [[0, 'stand0'], [0.13, 'ready'], [0.24, 'pull'], [0.30, 'pull1'], [0.35, 'drive'], [0.395, 'thrust'], [0.44, 'thrust1'], [0.54, 'thrust1'], [0.68, 'back'], [0.76, 'back'], [0.92, 'home'], [1.08, 'stand0']], show: [0.08, 0.98], marks: { hit: 0.395 } },
      crit: { keys: [[0, 'stand0'], [0.14, 'ready'], [0.34, 'deep'], [0.66, 'deep1'], [0.72, 'driveX'], [0.765, 'lunge'], [0.81, 'lunge1'], [0.98, 'lunge1'], [1.16, 'backX'], [1.28, 'backX'], [1.48, 'home'], [1.66, 'stand0']], show: [0.08, 1.56], marks: { charge: 0.18, hit: 0.765 } } }
  });

  CHARAS.push({
    name: '冥府の渡し守',
    colors: { hair: [210, 10, 62], skin: [26, 18, 92], main: [188, 44, 28], sub: [48, 30, 82],
      pants: [200, 24, 24], leather: [30, 34, 34], metal: [150, 26, 60], eye: [40, 86, 94] },
    body: { shoulder: 4.0 },
    arm: { up: 'aAaab', lo: 'aaaDs', r: 1.45 }, leg: 'ppppppsSsss', boot: 'Ll',
    skirt: { len: 8, robe: true, wide: 4.1, narrow: 3.2, flare: 2.0, fold: 'aAabaabaAaabaab', hem: 'b' },
    gear: [{ at: [[1.4, 3.8, 12.8], [1.6, 4.6, 10.0], [1.0, 4.8, 7.4]], letters: 'dDdGGg', r: 0.9, sway: 0.4 }],      // 帯に下げた、渡し賃の袋のひも
    sway: { from: 20, much: 0.7 },
    right: {
      hat: { x: 6, y: 6, rows: [
        '..aab.............',
        '..aAaaab..........',
        '...aAAaaaaab......',
        '...aaAAaaaaaaab...',
        '..aaAAAaaaaaaaab..',
        '..aAAAaaaaaaaaaab.',
        '.aaAAaaaaaaabbbbbb',
        '.aaAAaabbbcccccc.',
        '.aaAabc...........',
        '.aaAbc............',
        '.aaabc............',
        '.aaabc............',
        '.aaabc............',
        '.aaabc............',
        '.aaaabc...........',
        '..aaaabbc.........',
        '.aaAaaaaaaabb.....',
        '.baaaaaaaaaaab....'] },
      hair: { cap: { x: 15.8, y: 16.6, rx: 6, ry: 5, to: 20, from: [12, 21.5, 16] }, locks: [[13.8, 15, 12.2, 17, 11.8, 23.6, 2.6], [15.4, 15, 14, 16.4, 13.6, 19, 2.6], [19.4, 15, 21, 16.8, 20.8, 23.0, 2.4], [17.8, 15, 18.8, 16.2, 18.8, 18.2, 2.6], [16.6, 15, 16.2, 16.4, 16.4, 18.2, 2.4]] },
      body: { x: 12, y: 25, rows: ['.aaaaaa.', 'aAaaaaab', 'aAabaaab', 'aAaabaab', 'aAaaabab', 'aaaaaaab', 'dDDDDDde'] },
      turned: { x: 13, y: 25, rows: ['.aaaa.', 'aAaaab', 'aAabab', 'aAaaab', 'aAaaab', 'aaaaab', 'dDDDde'] } },
    /* 櫂。大剣より先が重い。長く引いて、水をかくように、前の地面へ押しこむ */
    battle: {
      type: 'greatsword', heavy: true,
      weapon: { two: 5, grip: [2, 25], reach: 25, rows: ['.lLl.', 'lLLll', 'lLLlm', 'lLLlm', 'lLLlm', 'lLLlm', 'lLLlm', 'lLLlm', '.lLm.', '.GGo.'].concat(new Array(20).fill('..l..'), ['.Ggo.']) },
      pose: pose(great.pose, { raise: { w: [-5.2, 5.4, 17.4], weapon: [-44] }, coil: { weapon: [-64] }, coil1: { weapon: [-76] }, lower: { weapon: [104] } }),
      attack: { keys: [[0, 'stand0'], [0.22, 'raise'], [0.40, 'coil'], [0.54, 'coil1'], [0.60, 'drive'], [0.65, 'swing'], [0.69, 'hit'], [0.735, 'thru'], [0.80, 'over'], [0.90, 'rest'], [1.12, 'rest'], [1.34, 'lower'], [1.56, 'stand0']], show: [0.12, 1.43], marks: { hit: 0.685 } },
      crit: { keys: [[0, 'stand0'], [0.24, 'raise'], [0.50, 'deep'], [0.86, 'deep1'], [0.93, 'driveX'], [0.98, 'swingX'], [1.02, 'smash'], [1.065, 'thruX'], [1.15, 'overX'], [1.26, 'restX'], [1.58, 'restX'], [1.82, 'lower'], [2.06, 'stand0']], show: [0.12, 1.92], marks: { charge: 0.26, hit: 1.015 } } }
  });
})();
