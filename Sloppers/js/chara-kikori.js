/* ===== 12. 雪山の木こり — 耳当ての付いた毛皮の帽子、金色の三つ編み、墨色の厚い上着。両手の斧 ===== */
CHARAS.push({
  name: '雪山の木こり',
  colors: { hair: [42, 62, 88], skin: [18, 32, 95], main: [220, 24, 40], sub: [36, 24, 92],
    pants: [16, 52, 48], leather: [20, 50, 44], metal: [210, 10, 72], eye: [204, 60, 60] },
  body: { shoulder: 4.3 },
  arm: { up: 'aAaaa', lo: 'aaaDd', r: 1.4 }, glove: 'Ll', leg: 'ppppppDLlll',
  skirt: { len: 5, wide: 4.4, narrow: 3.4, flare: 1.2, fold: 'aAabaaaaabaAa', hem: 'D' },
  /* 三つ編み。明るい所と暗い所を交互に並べると、編み目に見える。先は革ひもで結ぶ */
  gear: [{ on: 'head', at: [[-2.2, 6.2, 22.6], [-2.6, 7.2, 17.5], [-1.6, 7.2, 12]], letters: 'HhiHhiHhiHhill', r: [1.7, 1.3], sway: 0.5 }],
  sway: { from: 21, much: 0.5 },
  right: {
    hat: { x: 6, y: 6, rows: [
      '......aaaaaaa......',
      '....aaAAAAaaaaa....',
      '...aaAAAaaaaaaab...',
      '..aaAAAaaaaaaaaab..',
      '..aaAAaaaaaaaaaab..',
      '..dDDDDDDDDDDDDDd..',
      '.dDDDDDDdDDDDdDDDd.',
      '.dDDdDDDDDdDDDDDde.',
      '.eddddddddddddddde.',
      '..edDde.........e..',
      '..dDDDde...........',
      '..dDDDde...........',
      '..dDDdde...........',
      '..edDde............',
      '...ede.............'] },
    hair: { cap: { x: 15.6, y: 16, rx: 6.8, ry: 5, to: 22, from: [12, 21.5, 16] }, locks: [
      [12.6, 15, 10.4, 18, 10.6, 23.4, 3.2], [20, 15, 22.4, 17, 21.8, 21.6, 2.4], [13.8, 15, 12.6, 16.6, 12.6, 20, 2.6], [15.2, 15, 14, 16.2, 13.6, 18.4, 2.8], [19.2, 15, 20.6, 16.4, 20.4, 19, 2.6], [16.4, 15, 16.4, 16.2, 15.6, 18, 2.8], [17.8, 15, 18.8, 16.2, 18.4, 18, 2.8]] },
    body: { x: 11, y: 25, rows: ['.dDDDDDd.', 'aDDDDDDda', 'aaeDDDeaa', 'aAaeDeaaa', 'aAaaLaaab', 'aaaaaaaab', 'llllllLGl'] },
    turned: { x: 12, y: 25, rows: ['.dDDDd.', 'aDDDDDd', 'aaeDDDe', 'aAaaeDa', 'aAaaaLa', 'aaaaaaa', 'lllllLG'] } },
  /* 斧。体の横の低い所に、刃を後ろへ向けて出し（raise）、体の後ろを通して（heft。顔の前や頭の上を通すと、目が隠れる）、肩の後ろへかつぎ、頭の上から目の前の地面まで叩き割る。先だけが重いので、刃が一番遅れて付いてくる。
     手前の手は、持ち上げる時は刃の近く（slide が大きい）、振りながら柄の端まですべり下りる。奥の手は、いつも柄の端を握ったまま（span は slide + 3.5）。
     足は広く構えて、ほとんど踏み込まない。大剣は踏み込んで斬る、斧はその場で叩き割る、で見分けが付く。
     打った後は、刃が地面に食い込んで止まり（跳ね返らない）、腰を引いて抜く（tug） / クリティカル: 同じ叩き割りを、もっと深くかついで、もっと低く打つ */
  battle: {
    type: 'axe', heavy: true,
    weapon: { two: 4, grip: [3, 20], reach: 19, rows: ['...g....', '..gGVVv.', 'GGgGVVVv', 'GGgGVVVV', 'GggGVVVV', '..gGVVVv', '...l.VVv', '...l..v.'].concat(new Array(12).fill('...l....'), ['...m....', '...m....', '...m....', '..mLm...']) },
    pose: {
      raise: { hip: [-1.4, 12.4], lean: 7, twist: 6, feet: { near: [0.6, 2, 0, 0, 44], far: [-5.0, -1.5, 0, 0, 14] }, w: [-2.4, 6.2, 14.4], weapon: [-104], slide: 4, span: 7.5 },
      heft:  { hip: [-1.8, 12.4], lean: 3, twist: 9, feet: { near: [1.6, 2, 0.6, 10, 38], far: [-5.0, -1.5, 0, 0, 14] }, w: [-3.0, 5.8, 18.2], weapon: [-66], slide: 3.5, span: 7 },
      coil:  { hip: [-2.4, 12.0], lean: 0, twist: 12, feet: { near: [2.0, 2, 0, 0, 34], far: [-5.0, -1.5, 0, 0, 14] }, w: [-2.6, 5.4, 21.0], weapon: [-46], slide: 3.5, span: 7 },
      coil1: { hip: [-2.8, 11.6], lean: -4, twist: 15, feet: { near: [2.0, 2, 0, 0, 34], far: [-5.0, -1.5, 0, 0, 14] }, w: [-4.0, 5.2, 21.6], weapon: [-54], slide: 3.5, span: 7 },
      drive: { hip: [-0.6, 12.4], lean: 4, twist: 8, feet: { near: [4.6, 2, 0.8, -6, 22], far: [-5.0, -1.5, 0.4, 10, 12] }, w: [-2.2, 5.2, 23.0], weapon: [-62], slide: 2.5, span: 6 },
      swing: { hip: [1.0, 11.8], lean: 14, feet: { near: [5.2, 2, 0, 0, 18], far: [-5.0, -1.5, 0.8, 18, 10] }, w: [5.6, 4.8, 22.4], weapon: [14], slide: 1.2, span: 4.8 },
      hit:   { hip: [1.4, 10.4], lean: 26, twist: -10, feet: { near: [5.2, 2, 0, 0, 16], far: [-5.0, -1.5, 1.0, 24, 10] }, w: [10.4, 3.2, 14.4], weapon: [92], slide: 0, span: 3.5 },
      thru:  { hip: [1.2, 9.4], lean: 34, twist: -12, head: [1, 1], feet: { near: [5.2, 2, 0, 0, 16], far: [-5.0, -1.5, 1.0, 24, 10] }, w: [9.0, 3.0, 9.6], weapon: [119], slide: 0, span: 3.5 },
      over:  { hip: [1.0, 9.2], lean: 36, twist: -13, head: [1, 1], feet: { near: [5.2, 2, 0, 0, 16], far: [-5.0, -1.5, 1.0, 24, 10] }, w: [8.8, 3.0, 9.2], weapon: [121], slide: 0, span: 3.5 },
      rest:  { hip: [0.9, 9.4], lean: 34, twist: -12, head: [1, 1], feet: { near: [5.2, 2, 0, 0, 16], far: [-5.0, -1.5, 0.9, 22, 10] }, w: [8.8, 3.0, 9.4], weapon: [120], slide: 0, span: 3.5 },
      tug:   { hip: [-0.8, 10.8], lean: 22, twist: -4, feet: { near: [5.2, 2, 0, 0, 20], far: [-5.0, -1.5, 0, 0, 14] }, w: [6.6, 4.0, 11.2], weapon: [108], slide: 2, span: 5.5 },
      lower: { hip: [-0.4, 12.6], lean: 10, twist: 0, feet: { near: [2.4, 2, 0, 0, 34], far: [-3.4, -1.5, 0, 0, 14] }, w: [6.0, 5.0, 12.6], weapon: [86], slide: 5, span: 8.5 },
      deep:  { hip: [-3.0, 10.8], lean: -4, twist: 17, feet: { near: [2.4, 2, 0, 0, 34], far: [-5.6, -1.5, 0, 0, 14] }, w: [-4.8, 5.0, 20.2], weapon: [-60], slide: 3.5, span: 7 },
      deep1: { hip: [-3.4, 10.3], lean: -6, twist: 19, feet: { near: [2.4, 2, 0, 0, 34], far: [-5.6, -1.5, 0, 0, 14] }, w: [-5.4, 4.8, 20.0], weapon: [-70], slide: 3.5, span: 7 },
      driveX: { hip: [-0.6, 12.0], lean: 4, twist: 10, feet: { near: [5.2, 2, 0.8, -6, 22], far: [-5.6, -1.5, 0.4, 10, 12] }, w: [-2.6, 5.2, 22.8], weapon: [-78], slide: 3, span: 6.5 },
      swingX: { hip: [1.4, 11.2], lean: 18, feet: { near: [5.8, 2, 0, 0, 18], far: [-5.6, -1.5, 1.0, 24, 10] }, w: [6.0, 4.8, 22.0], weapon: [12], slide: 1, span: 4.5 },
      smash: { hip: [1.6, 9.2], lean: 32, twist: -12, feet: { near: [5.8, 2, 0, 0, 16], far: [-5.6, -1.5, 1.2, 30, 10] }, w: [10.6, 3.2, 12.4], weapon: [98], slide: 0, span: 3.5 },
      thruX: { hip: [1.2, 8.2], lean: 41, twist: -14, head: [1, 1], feet: { near: [5.8, 2, 0, 0, 16], far: [-5.6, -1.5, 1.2, 30, 10] }, w: [8.8, 3.0, 8.0], weapon: [118], slide: 0, span: 3.5 },
      overX: { hip: [1.0, 7.9], lean: 43, twist: -15, head: [1, 1], feet: { near: [5.8, 2, 0, 0, 16], far: [-5.6, -1.5, 1.2, 30, 10] }, w: [8.6, 3.0, 7.6], weapon: [120], slide: 0, span: 3.5 },
      restX: { hip: [0.9, 8.2], lean: 41, twist: -14, head: [1, 1], feet: { near: [5.8, 2, 0, 0, 16], far: [-5.6, -1.5, 1.1, 27, 10] }, w: [8.6, 3.0, 7.9], weapon: [119], slide: 0, span: 3.5 },
      tugX:  { hip: [-1.0, 10.4], lean: 24, twist: -4, feet: { near: [5.8, 2, 0, 0, 20], far: [-5.6, -1.5, 0, 0, 14] }, w: [6.4, 4.0, 10.8], weapon: [108], slide: 2, span: 5.5 }
    },
    attack: { keys: [[0, 'stand0'], [0.16, 'raise'], [0.28, 'heft'], [0.38, 'coil'], [0.47, 'coil1'], [0.54, 'drive'], [0.59, 'swing'], [0.63, 'hit'], [0.665, 'thru'], [0.72, 'over'], [0.80, 'rest'], [0.98, 'rest'], [1.12, 'tug'], [1.30, 'lower'], [1.50, 'stand0']],
      show: [0.10, 1.40], marks: { hit: 0.625 } },
    crit: { keys: [[0, 'stand0'], [0.17, 'raise'], [0.31, 'heft'], [0.48, 'deep'], [0.80, 'deep1'], [0.88, 'driveX'], [0.935, 'swingX'], [0.98, 'smash'], [1.02, 'thruX'], [1.09, 'overX'], [1.18, 'restX'], [1.46, 'restX'], [1.64, 'tugX'], [1.84, 'lower'], [2.04, 'stand0']],
      show: [0.11, 1.94], marks: { charge: 0.26, hit: 0.975 } }
  }
});
