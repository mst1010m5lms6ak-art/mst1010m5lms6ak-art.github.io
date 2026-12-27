/* ===== 7. 城門の騎士 — 面を上げた兜と飾り羽根、梅紫の陣羽織。片手の剣と、城門の格子を描いた盾。右利き =====
   盾は battle.shield に書く。face 表、back 裏、grip 手の付く所 [左から, 上から]。武器と一緒に出て、一緒に消える。
   盾を持つ手は、いつも体の前に置く。姿勢の表 LEFT・RIGHT の o（もう一方の手）を、全部前へ書き直してある */
(function () {
  CHARAS.push({
    name: '城門の騎士',
    colors: { hair: [30, 44, 40], skin: [25, 30, 95], main: [316, 44, 52], sub: [46, 48, 90],
      pants: [226, 16, 40], leather: [22, 46, 40], metal: [214, 13, 78], eye: [204, 56, 58] },
    body: { shoulder: 4.1 },
    arm: { up: 'ggggo', lo: 'gGggg', pad: 'GGggo', r: 1.25 }, leg: 'ppppgGggggg', glove: 'Gg', boot: 'Gg',
    skirt: { len: 6, wide: 4.1, narrow: 3.2, flare: 1.1, fold: 'aAabaaDDaabaAab', hem: 'D' },
    gear: [{ on: 'head', at: [[1.5, 0, 36.5], [-1.5, 0, 40], [-6, 0, 41], [-10.5, 0, 38.5], [-13, 0, 34]], letters: 'baAAaaaaabb', r: [1.2, 2.0], sway: 0.6, under: true }],   // 兜の飾り羽根
    right: {
      hair: { x: 6, y: 8, rows: [
        '......gggggg......',
        '....ggGGGggggg....',
        '...ggGGGggDDDDDg..',
        '..ggGGGggDGGGGGgg.',
        '..gGGGggDGGGGGGGgo',
        '..gGGgggDxxxxxxxxo',
        '.ggGGggDGGGgggggoo',
        '.gggGggDGggggggoo.',
        '.gggggDDooooooooo.',
        '.gggggDDo......o..',
        '.ggGgggo.......o..',
        '.ggGgggo.......o..',
        '.ggGgggo.......o..',
        '.ggGgggo.......o..',
        '.gggggo...........',
        'ggggggo...........',
        'gggggggo..........',
        '.ooggggo..........'] },
      body: { x: 12, y: 25, rows: ['.gGGGgg.', 'aaADDaaa', 'aaADDaaa', 'aAaDDaab', 'aAaDDaaa', 'aaaaaaab', 'lllllLGl'] },
      turned: { x: 13, y: 25, rows: ['.GGGg.', 'aADDaa', 'aADDaa', 'aAaDDa', 'aAaaaa', 'aaaaab', 'llllLG'] } },
    left: {
      hair: { x: 8, y: 8, rows: [
        '......gggggg......',
        '....gGGGGggggg....',
        '..gDDDDDGgggggg...',
        '.gGGGGGGDggggggg..',
        'gGGGGGGGGDgggggo..',
        'gxxxxxxxxDgggggo..',
        'gGGGGGGgggDggggoo.',
        '.gGGGgggggDgggggo.',
        '.oooooooooDDggggo.',
        '..o......oDDggggo.',
        '..o.......oggGgoo.',
        '..o.......oggGgoo.',
        '..o.......oggGgoo.',
        '..o.......oggGgoo.',
        '...........oggggo.',
        '...........ogggggo',
        '..........oggggggo',
        '..........oggggoo.'] },
      body: { x: 12, y: 25, rows: ['.gGGGgg.', 'aaaDDAaa', 'aAaDDaaa', 'aAaDDaab', 'aAaDDaaa', 'aaaaaaab', 'lGLlllll'] },
      turned: { x: 13, y: 25, rows: ['.GGGg.', 'aaDDaa', 'aADDaa', 'aDDaaa', 'aAaaaa', 'aaaaab', 'GLllll'] } },
    /* 攻撃: 盾を前に構えて、盾の陰から斬り下ろす
       クリティカル: 盾を抱えて沈む → 踏み込んで盾で押す → 大きく斬り下ろす
       ジャンプ攻撃: 盾を前に出したまま跳び、着地と同時に斬る */
    battle: {
      type: 'sword', heavy: true,
      weapon: { grip: [2, 14], rows: ['.V..', '.Vv.', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'GGgo', '.ll.', '.ll.', '.ll.', '.Gg.'] },
      shield: { grip: [4, 5], face: ['GGGGGGGGg', 'GAaDADaag', 'GAaDADaag', 'GDDDDDDDg', 'GAaDADaag', 'GAaDADaag', 'gDDDDDDDg', '.gaDaDag.', '.gaDaDbg.', '..gaDbg..', '...ggg...'],
        back: ['ggggggggg', 'glllLlllo', 'glllLlllo', 'gmmmmmmmo', 'glllLlllo', 'glllLlllo', 'gmmmmmmmo', '.gllLllo.', '.gllLllo.', '..glLlo..', '...ooo...'] },
      pose: {
        windup: { w: [-1.0, -4.4, 17.6], weapon: [-74], o: [6.4, 5.2, 15.6], tilt: 4 }, windup1: { w: [-2.8, -4.6, 16.2], weapon: [-90], o: [6.6, 5.0, 16.0], tilt: 6 },
        swing: { o: [5.2, 5.8, 15.0] }, hit: { o: [2.6, 6.0, 13.8], tilt: -8 }, thru: { o: [2.2, 6.0, 13.4], tilt: -10 },
        crouch: { w: [-1.4, -4.8, 12.6], weapon: [-104], o: [5.6, 5.4, 12.4], tilt: 6 }, rise: { o: [5.6, 5.4, 18.0], w: [-0.4, -4.4, 19.6], weapon: [-76] }, apex: { o: [6.6, 5.0, 17.6], w: [-1.4, -4.4, 20.6], weapon: [-84], tilt: 10 },
        smash: { o: [2.4, 6.0, 13.0], tilt: -8 }, smash1: { o: [2.2, 6.0, 12.0], tilt: -10 },
        brace: { still: true, hip: [-2.2, 10.6], lean: 12, twist: -4, head: [1, 1], feet: { near: [-5.6, 2, 0.4, 10, 56], far: [4.0, -1.5, 0, 0, 12] }, o: [3.6, 5.8, 13.8], w: [-3.6, -4.8, 12.6], weapon: [-100], lid: 4, tilt: 4 },
        brace1: { still: true, hip: [-3.0, 10.0], lean: 14, twist: -6, head: [1, 1], feet: { near: [-5.6, 2, 0.4, 10, 56], far: [4.0, -1.5, 0, 0, 12] }, o: [2.4, 5.8, 13.2], w: [-4.6, -4.8, 12.0], weapon: [-104], lid: 4, tilt: 6 },
        bash: { still: true, yaw: 24, hip: [2.8, 11.0], lean: 18, twist: -14, head: [1, 0], feet: { near: [-6.4, 2, 1.5, 38, 40], far: [7.0, -1.5, 0, 0, 5] }, o: [11.2, 3.6, 16.2], w: [-1.6, -4.6, 13.4], weapon: [-96], lid: 4, tilt: 8 }
      },
      right: {
        windup: { w: [-6.0, 5, 20.4], weapon: [-48], o: [8.4, -1.8, 15.6] }, windup1: { w: [-7.4, 4.4, 20.6], weapon: [-70], o: [8.6, -1.6, 16.0] },
        swing: { o: [8.0, -3.0, 15.0] }, hit: { o: [7.4, -4.4, 14.0] }, thru: { o: [7.2, -4.6, 13.6] },
        crouch: { w: [-7, 4.8, 12.6], weapon: [-104], o: [7.6, -2.2, 12.6] }, rise: { w: [-5.4, 5.2, 20.6], o: [7.4, -2.6, 18.0], weapon: [-62] }, apex: { w: [-6.4, 4.4, 22.4], o: [8.6, -2.0, 17.8], weapon: [-72] },
        smash: { o: [7.2, -4.4, 13.0] }, smash1: { o: [7.0, -4.6, 12.0] },
        brace: { twist: 10, w: [-7.8, 4.6, 12.6], o: [6.6, -1.8, 14.0] }, brace1: { twist: 12, w: [-8.6, 4.4, 12.0], o: [5.8, -1.8, 13.4] },
        bash: { yaw: 40, twist: 8, w: [-4.8, 5.0, 13.0], o: [13.2, -1.6, 16.2] }
      },
      attack: { keys: [[0, 'stand0'], [0.15, 'windup'], [0.25, 'windup1'], [0.31, 'windup1'], [0.36, 'swing'], [0.40, 'hit'], [0.45, 'thru'], [0.68, 'thru'], [0.94, 'stand0']],
        show: [0.08, 0.80], fast: [0.06, 0.48], marks: { hit: 0.395 } },
      crit: { keys: [[0, 'stand0'], [0.18, 'brace'], [0.50, 'brace1'], [0.58, 'bash'], [0.70, 'bash'], [0.86, 'windup1'], [0.93, 'windup1'], [1.00, 'smash'], [1.07, 'smash1'], [1.48, 'smash1'], [1.76, 'stand0']],
        show: [0.09, 1.61], fast: [0.07, 1.10], marks: { charge: 0.18, cut: 0.575, smash: 0.995 } },
      leap: { keys: [[0, 'stand0'], [0.15, 'crouch'], [0.21, 'crouch'], [0.30, 'rise'], [0.46, 'apex'], [0.54, 'apex'], [0.61, 'smash'], [0.67, 'smash1'], [1.00, 'smash1'], [1.26, 'stand0']],
        show: [0.09, 1.12], fast: [0.07, 0.69], air: [0.25, 0.605, 13, 0.75], marks: { off: 0.25, hit: 0.605, land: 0.605 } }
    }
  });
})();
