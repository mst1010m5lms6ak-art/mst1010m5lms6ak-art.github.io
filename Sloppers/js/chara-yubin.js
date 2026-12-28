/* ===== 8. 谷の郵便屋 — 耳当ての付いた革の帽子と大きな眼鏡、青緑の上着、左の腰の大きなかばん。短剣。左利き =====
   hand: 'L' と書くだけで左利きになる。姿勢の数字は、右利きのつもりで書く（motion.js の mirror が骨組みだけを入れ替える）。
   つまり pose は武器が奥の手になる向き、right は武器が手前の手になる向き。左利きでは、右を向くと奥、左を向くと手前になる */
CHARAS.push({
  name: '谷の郵便屋', hand: 'L',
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
  left: {
    hair: { x: 7, y: 8, ring: [15, 16.4], locks: [
      [11, 15, 8.8, 17, 9.4, 20.6, 2.4], [18.2, 15, 19.4, 17, 18.8, 20.6, 2.4], [16.4, 15, 17.2, 16.6, 17.8, 18.8, 2.6], [11.8, 15, 10.8, 16.6, 10.6, 19, 2.4], [15, 15, 15, 16.4, 15.8, 18.2, 2.6], [13.2, 15, 12.4, 16.2, 12.6, 18, 2.6]],
      rows: [
      '......llllll......',
      '....llLLLlllll....',
      '...llmLLLllllll...',
      '..lllmLLllllllll..',
      '..lGGGlGGGGLllllm.',
      '.oGVvkGVvkqGlllmm.',
      '.oGvkqGvkkqGmmmmm.',
      '..oGGGlGGGGllllmm.',
      '............lllll.',
      '...........mllLll.',
      '...........mlLLll.',
      '...........mlLLlm.',
      '...........mlLLlm.',
      '...........mlllll.',
      '............mllll.',
      '............mlll..',
      '.............mll..',
      '..............mll.',
      '...............ml.'] },
    body: { x: 12, y: 25, rows: ['.DDDDDd.', 'aaDDDeaa', 'aLaaaaaa', 'aALaaaab', 'aAaLaaaa', 'aaaaLaab', 'lGLlllll'] },
    turned: { x: 13, y: 25, rows: ['.DDDd.', 'LDDeaa', 'aLaaaa', 'aALaaa', 'aAaLaa', 'aaaaLa', 'GLllll'] } },
  /* 通常攻撃: 短く引いて、すばやく斬る / クリティカル: 同じ斬り下ろしを、低く構えて、もっと踏み込んで打つ */
  battle: {
    type: 'sword',
    weapon: { grip: [1, 9], rows: ['V..', 'Vv.', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'GGg', '.l.', '.l.', '.g.'] },
    pose: { windup: { w: [-2.4, -4.8, 15.4], weapon: [-88] }, windup1: { w: [-4.4, -4.8, 13.8], weapon: [-102] }, windup2: { w: [-4.8, -4.8, 13.0], weapon: [-106] }, windup3: { w: [-5.2, -4.8, 12.6], weapon: [-110] } },
    right: { windup: { w: [-6.0, 5, 18.4], weapon: [-60] }, windup1: { w: [-7.6, 4.4, 17.4], weapon: [-84] }, windup2: { w: [-8.4, 4.2, 16.4], weapon: [-90] }, windup3: { w: [-8.8, 4.0, 16.0], weapon: [-94] } },
    attack: { keys: [[0, 'stand0'], [0.11, 'windup'], [0.17, 'windup1'], [0.20, 'windup1'], [0.24, 'swing'], [0.275, 'hit'], [0.32, 'thru'], [0.48, 'thru'], [0.70, 'stand0']],
      show: [0.06, 0.58], marks: { hit: 0.27 } },
    crit: { keys: [[0, 'stand0'], [0.13, 'windup'], [0.26, 'windup2'], [0.44, 'windup3'], [0.485, 'swing'], [0.525, 'smash'], [0.58, 'smash1'], [0.86, 'smash1'], [1.12, 'stand0']],
      show: [0.07, 0.99], marks: { charge: 0.15, hit: 0.52 } }
  }
});
