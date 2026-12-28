/* ===== 13. 砂町の拳士 — 日に焼けた肌、頭に巻いた生成りの長い布、山吹色の袖なしの道着。素手 =====
   武器を持たない（battle.weapon が無い）。出す・消すも無いので show を書かない。
   姿勢の手は n（手前の拳）と f（奥の拳）で書く。名前は、全員共通の素手（load straight lift kick など）と同じ物を使えない */
CHARAS.push({
  name: '砂町の拳士',
  colors: { hair: [250, 26, 30], skin: [22, 52, 72], main: [44, 78, 92], sub: [4, 66, 56],
    pants: [228, 22, 40], leather: [20, 44, 40], metal: [40, 14, 92], eye: [38, 72, 62] },
  body: { shoulder: 4.1 },
  arm: { up: 'aSsss', lo: 'sgGgG', r: 1.35 }, glove: 'Gg', leg: 'PpppppppGgG', boot: 'Ll',
  skirt: { len: 4, wide: 4, narrow: 3.1, flare: 0.9, fold: 'aAabaaaabaAa', hem: 'b' },
  gear: [{ on: 'head', at: [[-6.6, 1.4, 28.4], [-9.4, 1.8, 25.4], [-11, 1.8, 20.6]], letters: 'gGGggo', r: [1.0, 1.5], sway: 0.6, under: true },      // 頭の布の端
    { at: [[1.6, 3.6, 13.0], [2.0, 4.8, 10.4], [1.6, 5.2, 7.6]], letters: 'dDdde', r: 1.0, sway: 0.5 }],      // 帯の端。右の腰
  sway: { from: 20, much: 0.4 },
  right: {
    hat: { x: 7, y: 8, rows: [
      '......gggggg......',
      '....gGGGGggggo....',
      '...gGGGgggGGGgo...',
      '..gGGGggGGGGgggo..',
      '..gGggGGGGggggGgo.',
      '..ggGGGGggggGGggo.',
      '..oGGGggggGGGgggo.',
      '...ogggGGGGgggoo..',
      '.....ooooooooo....'] },
    hair: { cap: { x: 15.6, y: 16.4, rx: 6.6, ry: 5.4, to: 21, from: [12, 21.5, 16] }, locks: [
      [12.6, 15, 9.8, 16.6, 9.8, 20.4, 3], [12.8, 15, 10.6, 18, 11.4, 23, 2.8], [13.8, 15, 12.8, 16.4, 12.6, 19.4, 2.6], [20, 15, 21.8, 16.4, 21.4, 20, 2.2], [15.2, 15, 14.8, 16, 14.2, 17.8, 2.6], [17.4, 15, 17.8, 16, 17.2, 17.6, 2.6], [19, 15, 20, 16, 20, 17.8, 2.4]] },
    body: { x: 12, y: 25, rows: ['.aSssSa.', 'aaaSsaaa', 'aAabaaaa', 'aAaabaab', 'aaaaabab', 'aaaaaaab', 'dDDDdDDe'] },
    turned: { x: 13, y: 25, rows: ['.aSsa.', 'aaaSsa', 'aAaaba', 'aAaaab', 'aaaaaa', 'aaaaab', 'dDDdDe'] } },
  /* 踏み込んで突く。奥の拳を前に出して構え、手前の拳を腰まで引く。奥の足を踏み出すと、腰 → 肩 → 拳の順に回って、拳がまっすぐ伸びきる。
     打つ間に、前に出ていた奥の拳を腰へ引く。引く手と打つ手が入れ替わるので、腕だけで打って見えない / クリティカル: 同じ突きを、低く長く溜めて、大きく踏み込んで打つ */
  battle: {
    type: 'fist',
    pose: {
      guard: { still: true, yaw: 40, hip: [-1.0, 12.5], lean: 6, twist: 6, feet: { near: [-3.6, 2, 0, 0, 52], far: [3.0, -1.5, 0, 0, 12] }, n: [-1.6, 5.4, 16.6], f: [8.4, -2.8, 18.0] },
      wind:  { still: true, yaw: 42, hip: [-2.4, 11.6], lean: 5, twist: 15, feet: { near: [-4.8, 2, 0, 0, 56], far: [3.2, -1.5, 0.3, 6, 12] }, n: [-6.4, 5.6, 14.8], f: [9.6, -2.8, 18.2] },
      wind1: { still: true, yaw: 42, hip: [-2.8, 11.2], lean: 5, twist: 18, feet: { near: [-4.8, 2, 0, 0, 56], far: [3.4, -1.5, 0.5, 10, 12] }, n: [-7.2, 5.4, 14.4], f: [9.8, -2.8, 18.0] },
      press: { yaw: 34, hip: [0.6, 11.3], lean: 11, twist: 6, head: [1, 0], feet: { near: [-4.8, 2, 0.6, 14, 44], far: [6.8, -1.5, 1.6, -10, 6] }, n: [-4.4, 5.4, 15.2], f: [8.0, -3.2, 17.0] },
      blow:  { still: true, yaw: 18, hip: [3.0, 10.8], lean: 19, twist: -26, head: [1, 0], feet: { near: [-4.8, 2, 1.8, 44, 24], far: [8.2, -1.5, 0, 0, 5] }, n: [15.8, 1.8, 17.2], f: [-2.0, -5.2, 13.4] },
      blow1: { still: true, yaw: 16, hip: [3.4, 10.5], lean: 22, twist: -30, head: [1, 0], feet: { near: [-4.8, 2, 1.9, 48, 24], far: [8.2, -1.5, 0, 0, 5] }, n: [16.6, 1.2, 16.6], f: [-2.8, -5.2, 13.0] },
      pull:  { still: true, yaw: 32, hip: [1.6, 11.8], lean: 10, twist: -6, head: [1, 0], feet: { near: [-4.8, 2, 0.6, 16, 44], far: [8.2, -1.5, 0, 0, 7] }, n: [5.0, 5.0, 15.4], f: [5.0, -3.4, 15.8] },
      guard1: { still: true, yaw: 40, hip: [-0.2, 12.6], lean: 6, twist: 4, feet: { near: [-3.8, 2, 0, 0, 52], far: [4.4, -1.5, 0, 0, 11] }, n: [-1.0, 5.4, 15.6], f: [8.0, -3.0, 16.8] },
      deep:  { still: true, yaw: 42, hip: [-3.2, 10.2], lean: 8, twist: 19, head: [0, 1], feet: { near: [-5.4, 2, 0, 0, 56], far: [3.6, -1.5, 0.5, 10, 12] }, n: [-7.4, 5.2, 13.4], f: [9.4, -2.8, 17.0] },
      deep1: { still: true, yaw: 42, hip: [-3.6, 9.7], lean: 9, twist: 22, head: [0, 1], feet: { near: [-5.4, 2, 0, 0, 56], far: [3.8, -1.5, 0.7, 14, 12] }, n: [-8.2, 5.0, 12.8], f: [9.4, -2.8, 16.6] },
      pressX: { yaw: 33, hip: [0.8, 10.2], lean: 16, twist: 7, head: [1, 0], feet: { near: [-5.4, 2, 0.8, 20, 44], far: [7.8, -1.5, 1.8, -10, 6] }, n: [-4.6, 5.2, 14.0], f: [8.2, -3.2, 15.8] },
      blowX: { still: true, yaw: 15, hip: [3.4, 9.6], lean: 25, twist: -30, head: [1, 0], feet: { near: [-5.4, 2, 2.0, 52, 22], far: [9.6, -1.5, 0, 0, 4] }, n: [16.6, 1.6, 15.8], f: [-3.0, -5.2, 12.6] },
      blowX1: { still: true, yaw: 13, hip: [3.8, 9.2], lean: 29, twist: -34, head: [1, 0], feet: { near: [-5.4, 2, 2.0, 54, 22], far: [9.6, -1.5, 0, 0, 4] }, n: [17.6, 1.0, 15.0], f: [-3.8, -5.0, 12.4] },
      pullX: { still: true, yaw: 31, hip: [1.8, 10.8], lean: 14, twist: -6, head: [1, 0], feet: { near: [-5.4, 2, 0.9, 24, 44], far: [9.6, -1.5, 0, 0, 6] }, n: [5.2, 5.0, 14.4], f: [5.0, -3.4, 14.8] }
    },
    attack: { keys: [[0, 'stand0'], [0.11, 'guard'], [0.21, 'wind'], [0.27, 'wind1'], [0.32, 'press'], [0.365, 'blow'], [0.41, 'blow1'], [0.50, 'blow1'], [0.64, 'pull'], [0.80, 'guard1'], [0.98, 'stand0']], marks: { hit: 0.365 } },
    crit: { keys: [[0, 'stand0'], [0.12, 'guard'], [0.32, 'deep'], [0.56, 'deep1'], [0.62, 'pressX'], [0.67, 'blowX'], [0.72, 'blowX1'], [0.90, 'blowX1'], [1.08, 'pullX'], [1.26, 'guard1'], [1.46, 'stand0']], marks: { charge: 0.16, hit: 0.67 } }
  }
});
