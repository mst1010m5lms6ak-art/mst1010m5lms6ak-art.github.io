/* ===== 8. 谷の郵便屋 — 耳当ての付いた革の帽子と大きな眼鏡、青緑の上着、左の腰の大きなかばん。短剣 ===== */
CHARAS.push({
  name: '谷の郵便屋',
  colors: { hair: [238, 34, 44], skin: [24, 36, 90], main: [172, 56, 58], sub: [26, 72, 92],
    pants: [222, 20, 48], leather: [26, 54, 50], metal: [46, 46, 86], eye: [22, 70, 62] },
  body: { shoulder: 3.7 },
  arm: { up: 'aAaaa', lo: 'aaDll' }, leg: 'pppppLLllll',
  skirt: { len: 4, wide: 3.9, narrow: 3, flare: 0.9, fold: 'aabaaAabaa', hem: 'D' },
  gear: [{ at: [[-1.2, -4.6, 13.2], [-1.4, -5.2, 9.6]], letters: 'mLlGlm', r: 2.3 }],                 // 郵便のかばん。左の腰
  sway: { from: 22, much: 0.5 },
  right: {
    hair: { x: 7, y: 8, ring: [15, 16.4], locks: [
      [20, 15, 22.4, 17, 21.8, 20.6, 2.4], [12.8, 15, 11.6, 17, 12.2, 20.6, 2.4], [14.6, 15, 13.8, 16.6, 13.2, 18.8, 2.6], [19.2, 15, 20.4, 16.6, 20.4, 19, 2.4], [16, 15, 16, 16.4, 15.2, 18.2, 2.6], [17.8, 15, 18.6, 16.2, 18.4, 18, 2.6]],
      rows: [
      '......llllll......',
      '....llLLLlllll....',
      '...lLLLLllllmll...',
      '..llLLLlllllmlll..',
      '..lLLllGGGGlGGGl..',
      '.llLLlGVvkqGVvkGo.',
      '.mmmmmGvkkqGvkqGo.',
      '.llllllGGGGlGGGo..',
      '.lllll............',
      '.llLllm...........',
      '.lLLllm...........',
      '.lLLllm...........',
      '.lLLllm...........',
      '.lLlllm...........',
      '.llllm............',
      '..lllm............',
      '..llm.............',
      '.llm..............',
      '.lm...............'] },
    body: { x: 12, y: 25, rows: ['.DDDDDd.', 'aaDDDeaa', 'aALaaaaa', 'aAaLaaab', 'aAaaLaaa', 'aaaaaLab', 'lllllLGl'] },
    turned: { x: 13, y: 25, rows: ['.DDDd.', 'aLDDea', 'aALaaa', 'aAaLaa', 'aAaaLa', 'aaaaaL', 'llllLG'] } },
  /* 短剣。刃を腰の後ろへ低く隠して引き、そこから前へ短く速く払う（ほかの剣は肩の上へ構えるので、構えの高さで見分けが付く。胸の前で構えると、短い刃が服に埋もれて見えない）。
     引きが短く、戻りも早い / クリティカル: 同じ払いを、低く構えて、もっと踏み込んで打つ */
  battle: {
    type: 'sword',
    weapon: { grip: [1, 9], rows: ['V..', 'Vv.', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'GGg', '.l.', '.l.', '.g.'] },
    pose: {
      raise: { hip: [-1.6, 12.6], lean: 4, twist: -4, w: [-2.4, 5.2, 11.8], weapon: [-104], o: [-1.0, -5.0, 13.0] },
      coil:  { hip: [-2.6, 11.8], lean: 6, twist: 8, w: [-5.2, 5.2, 12.8], weapon: [-108], o: [2.2, -4.8, 13.2] },
      coil1: { hip: [-3.0, 11.4], lean: 7, twist: 11, w: [-6.0, 5.0, 12.8], weapon: [-112], o: [3.0, -4.6, 13.4] },
      drive: { hip: [0.4, 11.3], lean: 10, twist: 4, w: [-2.4, 5.4, 14.4], weapon: [-84], o: [1.6, -4.8, 13.4] },
      swing: { yaw: 30, hip: [2.0, 11.0], lean: 14, twist: -8, w: [9.8, 3.4, 17.6], weapon: [34], o: [-2.0, -5.0, 13.4] },
      hit:   { yaw: 30, hip: [2.6, 10.8], lean: 15, twist: 2, w: [13.4, 4.8, 15.8], weapon: [88], o: [-1.0, -5.0, 13.4] },
      thru:  { yaw: 38, hip: [2.8, 10.6], lean: 14, twist: 12, w: [10.4, 9.0, 13.2], weapon: [118, 16], o: [1.0, -4.6, 13.6] },
      over:  { yaw: 42, hip: [2.7, 10.6], lean: 12, twist: 18, w: [6.6, 11.0, 12.4], weapon: [134, 24], o: [2.4, -4.2, 13.8] },
      rest:  { yaw: 40, hip: [2.4, 10.9], lean: 11, twist: 14, w: [7.2, 10.4, 12.6], weapon: [126, 20], o: [2.0, -4.4, 13.6] },
      lower: { hip: [0.4, 12.6], lean: 7, twist: 4, w: [3.4, 7.6, 11.8], weapon: [112, 8], o: [4.0, -4.0, 12.6] },
      deep:  { hip: [-3.2, 10.6], lean: 10, twist: 11, w: [-6.0, 5.0, 11.8], weapon: [-112], o: [3.4, -4.6, 12.6] }, deep1: { hip: [-3.7, 10.0], lean: 12, twist: 14, w: [-6.8, 4.8, 11.4], weapon: [-116], o: [3.8, -4.4, 12.4] },
      driveX: { hip: [0.8, 10.2], lean: 16, twist: 5, w: [-2.6, 5.4, 14.2], weapon: [-88], o: [1.8, -4.8, 12.8] },
      swingX: { yaw: 28, hip: [2.8, 9.8], lean: 20, twist: -8, w: [11.0, 3.2, 17.4], weapon: [38], o: [-2.6, -5.0, 13.0] },
      smash: { yaw: 28, hip: [3.4, 9.4], lean: 21, twist: 2, w: [14.6, 4.6, 14.4], weapon: [88], o: [-1.4, -5.0, 13.0] },
      thruX: { yaw: 38, hip: [3.6, 9.1], lean: 19, twist: 15, w: [10.6, 9.6, 11.8], weapon: [120, 18], o: [1.0, -4.6, 13.2] },
      overX: { yaw: 44, hip: [3.4, 9.1], lean: 16, twist: 22, w: [5.8, 11.6, 11.2], weapon: [140, 28], o: [2.8, -4.2, 13.4] },
      restX: { yaw: 41, hip: [3.0, 9.5], lean: 15, twist: 17, w: [6.6, 11.0, 11.6], weapon: [130, 22], o: [2.2, -4.4, 13.2] }
    },
    attack: { keys: [[0, 'stand0'], [0.10, 'raise'], [0.19, 'coil'], [0.24, 'coil1'], [0.28, 'drive'], [0.31, 'swing'], [0.34, 'hit'], [0.38, 'thru'], [0.45, 'over'], [0.55, 'rest'], [0.62, 'rest'], [0.76, 'lower'], [0.90, 'stand0']],
      show: [0.06, 0.82], marks: { hit: 0.335 } },
    crit: { keys: [[0, 'stand0'], [0.11, 'raise'], [0.26, 'deep'], [0.46, 'deep1'], [0.51, 'driveX'], [0.545, 'swingX'], [0.58, 'smash'], [0.625, 'thruX'], [0.71, 'overX'], [0.84, 'restX'], [0.98, 'restX'], [1.14, 'lower'], [1.30, 'stand0']],
      show: [0.07, 1.20], marks: { charge: 0.15, hit: 0.575 } }
  }
});
