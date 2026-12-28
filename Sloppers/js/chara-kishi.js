/* ===== 7. 城門の騎士 — 面を上げた兜と飾り羽根、梅紫の陣羽織。片手の剣と、城門の格子を描いた盾。右利き =====
   盾は battle.shield に書く。face 表、back 裏、grip 手の付く所 [左から, 上から]。武器と一緒に出て、一緒に消える。
   盾を持つ手は、いつも体の前に置く。姿勢の o（もう一方の手）を、全部前へ書き直してある */
(function () {
  CHARAS.push({
    name: '城門の騎士',
    colors: { hair: [30, 44, 40], skin: [25, 30, 95], main: [316, 44, 52], sub: [46, 48, 90],
      pants: [226, 16, 40], leather: [22, 46, 40], metal: [214, 13, 78], eye: [204, 56, 58] },
    body: { shoulder: 4.1 },
    arm: { up: 'ggggo', lo: 'gGggg', pad: 'GGggo', r: 1.25 }, leg: 'ppppgGggggg', glove: 'Gg', boot: 'Gg',
    skirt: { len: 6, wide: 4.1, narrow: 3.2, flare: 1.1, fold: 'aAabaaDDaabaAab', hem: 'D' },
    gear: [{ on: 'head', at: [[1.5, 0, 36.5], [-1.5, 0, 40], [-6, 0, 41], [-10.5, 0, 38.5], [-13, 0, 34]], letters: 'baAAaaaaabb', r: [1.2, 2.0], sway: 0.26, lift: 0.3, under: true }],   // 兜の飾り羽根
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
    /* 通常攻撃: 盾を前に構えて、盾の陰から斬り下ろす
       クリティカル: 同じ斬り下ろしを、盾の陰で深く構えてから打つ */
    battle: {
      type: 'sword', heavy: true,
      weapon: { grip: [2, 14], rows: ['.V..', '.Vv.', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'VVvz', 'GGgo', '.ll.', '.ll.', '.ll.', '.Gg.'] },
      shield: { grip: [4, 5], face: ['GGGGGGGGg', 'GAaDADaag', 'GAaDADaag', 'GDDDDDDDg', 'GAaDADaag', 'GAaDADaag', 'gDDDDDDDg', '.gaDaDag.', '.gaDaDbg.', '..gaDbg..', '...ggg...'],
        back: ['ggggggggg', 'glllLlllo', 'glllLlllo', 'gmmmmmmmo', 'glllLlllo', 'glllLlllo', 'gmmmmmmmo', '.gllLllo.', '.gllLllo.', '..glLlo..', '...ooo...'] },
      pose: {
        raise: { o: [8.0, -1.8, 15.0], tilt: 4, w: [-6.8, 5.0, 17.8], weapon: [-50] }, coil: { hip: [-2.6, 12.0], o: [8.8, -1.6, 16.6], tilt: 6, w: [-7.0, 4.6, 20.2], weapon: [-68] }, coil1: { hip: [-3.0, 11.7], o: [9.0, -1.6, 16.8], tilt: 7, w: [-7.6, 4.4, 20.2], weapon: [-78] },
        drive: { o: [9.0, -2.0, 16.0], tilt: 4, w: [-5.4, 5.0, 21.4], weapon: [-80] }, swing: { o: [9.8, -2.8, 16.4], tilt: 2 }, hit: { twist: -10, o: [11.0, -3.4, 17.4], tilt: 4 }, thru: { twist: -14, o: [11.4, -3.6, 17.2], tilt: 4 }, over: { twist: -16, o: [11.4, -3.6, 17.0], tilt: 5 }, rest: { twist: -13, o: [10.8, -3.6, 16.8], tilt: 4 }, lower: { o: [6.8, -3.8, 13.6], tilt: 0 },
        deep: { hip: [-3.3, 10.8], o: [8.6, -1.6, 15.6], tilt: 8, w: [-8.0, 4.2, 19.4], weapon: [-86] }, deep1: { hip: [-3.6, 10.4], o: [8.4, -1.6, 15.4], tilt: 9, w: [-8.4, 4.0, 19.0], weapon: [-92] },
        driveX: { o: [9.0, -2.0, 15.0], tilt: 4, w: [-5.6, 5.0, 20.8], weapon: [-92] }, swingX: { o: [10.2, -2.8, 15.6], tilt: 2 }, smash: { twist: -12, o: [12.0, -3.4, 16.4], tilt: 4 }, thruX: { twist: -16, o: [12.6, -3.6, 15.8], tilt: 5 }, overX: { twist: -18, o: [12.6, -3.6, 15.6], tilt: 6 }, restX: { twist: -15, o: [11.8, -3.6, 15.6], tilt: 4 }
      },
      attack: { keys: [[0, 'stand0'], [0.15, 'raise'], [0.28, 'coil'], [0.36, 'coil1'], [0.41, 'drive'], [0.45, 'swing'], [0.485, 'hit'], [0.53, 'thru'], [0.60, 'over'], [0.73, 'rest'], [0.88, 'rest'], [1.06, 'lower'], [1.24, 'stand0']],
        show: [0.08, 1.13], marks: { hit: 0.48 } },
      crit: { keys: [[0, 'stand0'], [0.17, 'raise'], [0.38, 'deep'], [0.66, 'deep1'], [0.72, 'driveX'], [0.765, 'swingX'], [0.80, 'smash'], [0.85, 'thruX'], [0.93, 'overX'], [1.08, 'restX'], [1.30, 'restX'], [1.50, 'lower'], [1.70, 'stand0']],
        show: [0.08, 1.57], marks: { charge: 0.19, hit: 0.795 } }
    }
  });
})();
