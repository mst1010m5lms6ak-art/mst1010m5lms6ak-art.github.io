/* ===== 8. 谷の郵便屋 — 耳当ての付いた革の帽子と大きな眼鏡、青緑の上着、左の腰の大きなかばん。短剣。左利き =====
   hand: 'L' と書くだけで左利きになる。姿勢の数字は、右利きのつもりで書く（motion.js の mirror が骨組みだけを入れ替える）。
   つまり pose は武器が奥の手になる向き、right は武器が手前の手になる向き。左利きでは、右を向くと奥、左を向くと手前になる */
CHARAS.push({
  name: '谷の郵便屋', hand: 'L',
  colors: { hair: [238, 30, 34], skin: [24, 36, 90], main: [172, 56, 58], sub: [26, 72, 92],
    pants: [222, 20, 48], leather: [26, 54, 50], metal: [46, 46, 86], eye: [22, 70, 62] },
  body: { shoulder: 3.7 },
  arm: { up: 'aAaaa', lo: 'aaDll' }, leg: 'pppppLLllll',
  skirt: { len: 4, wide: 3.9, narrow: 3, flare: 0.9, fold: 'aabaaAabaa', hem: 'D' },
  gear: [{ at: [[-1.2, -4.6, 13.2], [-1.4, -5.2, 9.6]], letters: 'mLlGlm', r: 2.3 }],                 // 郵便のかばん。左の腰
  sway: { from: 22, much: 0.5 },
  right: {
    hair: { x: 7, y: 8, rows: [
      '......llllll......',
      '....llLLLlllll....',
      '...lLLLLllllmll...',
      '..llLLLlllllmlll..',
      '..lLLllGGGGlGGGl..',
      '.llLLlGVvkqGVvkGo.',
      '.mmmmmGvkkqGvkqGo.',
      '.llllllGGGGlGGGo..',
      '.lllllhhhhhhhhhh..',
      '.llLllmhihh.hhih..',
      '.lLLllm........i..',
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
    hair: { x: 7, y: 8, rows: [
      '......llllll......',
      '....llLLLlllll....',
      '...llmLLLllllll...',
      '..lllmLLllllllll..',
      '..lGGGlGGGGLllllm.',
      '.oGVvkGVvkqGlllmm.',
      '.oGvkqGvkkqGmmmmm.',
      '..oGGGlGGGGllllmm.',
      '..hhhhhhhhhhlllll.',
      '..hihh.hhihmllLll.',
      '..i........mlLLll.',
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
  /* 攻撃: 短く引いて、すばやく斬る / クリティカル: 低く沈む → 斬り上げ → 斬り下ろし → 踏み込んで斬り抜ける / ジャンプ攻撃: 跳んで斬り下ろす */
  battle: {
    type: 'sword',
    weapon: { grip: [1, 9], rows: ['V..', 'Vv.', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'Vvz', 'GGg', '.l.', '.l.', '.g.'] },
    pose: { windup: { w: [-2.4, -4.8, 15.4], weapon: [-88] }, windup1: { w: [-4.4, -4.8, 13.8], weapon: [-102] }, crouch: { w: [-1.4, -4.8, 12.4], weapon: [-100] }, apex: { w: [-1.6, -4.4, 19.4], weapon: [-84] } },
    right: { windup: { w: [-6.0, 5, 18.4], weapon: [-60] }, windup1: { w: [-7.6, 4.4, 17.4], weapon: [-84] }, crouch: { w: [-7, 4.8, 12.4], weapon: [-100] } },
    attack: { keys: [[0, 'stand0'], [0.11, 'windup'], [0.17, 'windup1'], [0.20, 'windup1'], [0.24, 'swing'], [0.275, 'hit'], [0.32, 'thru'], [0.48, 'thru'], [0.70, 'stand0']],
      show: [0.06, 0.58], fast: [0.04, 0.35], marks: { hit: 0.27 } },
    crit: { keys: [[0, 'stand0'], [0.14, 'low'], [0.42, 'low1'], [0.475, 'under'], [0.52, 'cutup'], [0.57, 'cutup1'], [0.63, 'cutup2'], [0.72, 'windup1'], [0.76, 'windup1'], [0.80, 'swing'], [0.835, 'hit'], [0.88, 'thru'], [0.98, 'windup1'], [1.03, 'windup1'], [1.10, 'smash'], [1.16, 'smash1'], [1.50, 'smash1'], [1.74, 'stand0']],
      show: [0.08, 1.60], fast: [0.06, 1.18], marks: { charge: 0.14, cut: 0.53, cut2: 0.83, smash: 1.095 } },
    leap: { keys: [[0, 'stand0'], [0.12, 'crouch'], [0.16, 'crouch'], [0.24, 'rise'], [0.42, 'apex'], [0.49, 'apex'], [0.555, 'smash'], [0.61, 'smash1'], [0.86, 'smash1'], [1.10, 'stand0']],
      show: [0.07, 0.97], fast: [0.05, 0.63], air: [0.19, 0.55, 17, 0.7], marks: { off: 0.19, hit: 0.55, land: 0.55 } }
  }
});
