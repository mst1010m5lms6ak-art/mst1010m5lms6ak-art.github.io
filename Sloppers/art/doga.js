/* 冒険者「荷揚げのドガ」の見た目。竜の人。目はセンの大きな目に、吊り上がるロルフの眉（目と眉の組み④）。体の寸法はほかの冒険者と同じで、竜らしさは角と太い尾で見せる。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '..W..............W....',
    '.wW.............wWv...',
    '.wWw...........wWwv...',
    '..vWwwbcccccbvWWwv....',
    '...vvwbccppccvwvvb....',
    '..bccppccpcccbccbcb...',
    '.bcppccbccpccbbccbab..',
    '.bcpcbbccbcccbcbbcab..',
    '.bccbcbccbbcbbccbcbab.',
    '..bcbbcbbcbabcbcbbcab.',
    '..KsssstKKcbabccbbcab.',
    '..aKKsKKKsstbcbbccbb..',
    '..aKWssKWWstbcbcbbab..',
    '...cWssccWsttbccbab...',
    '...ssssssssttubcbb....',
    '...tssssssttuabbb.....',
    '....utssttuu.ab.......'
  ];
  const faces = {
    1: ['..asssssssstbcbbccbb..', '..aKKssKKKstbcbcbbab..', '...ssssssssttbccbab...'],
    2: ['..aKKsKKKsstbcbbccbb..', '..aKKssKKWstbcbcbbab..', '...cWssccWsttbccbab...'],
    3: ['..asssssssstbcbbccbb..', '..asKssssKKtbcbcbbab..', '...KKssKKsstubccbab...']
  };
  const stand = ['.....tjWstWjj.......', '....tijjWsWjjsss....', '...ttijjjstjjKWsst..', '...ttijjjjtjjKssst..', '...ttijjjjjjiKssst..', '...tuijjjjjjiKsstt..', '....uiijjjjiiKsstu..', '....uyyyWWyynKWwwv..', '.....nnyyyynnKssst..', '.....wWWwwWWwvsstu..', '.....wWWwwWWwwv.....', '....wWWwv.wWWwv.....', '....wWwwv.wWWwwv....', '....wwwvv.wwwwvv....', '.....sst...ssst.....', '....ssstu..sssstu...', '...WsWstu.WsWsstu...'];
  const torso = ['..jWsWjj..', '.jjWstWjji', '.ijjstjjji', '.ijjjtjjji', '.ijjjjjjii', '.ijjjjjjii', '.yyyWWyynn', '.nyyyyynnn', '.wWWwwWWwv', '.wWW..WWwv'];
  SL.chars = SL.chars || {};
  SL.chars.doga = SL.hero({
    key: SL.key('doga'), head, headX: -10, sink: 12, faces, eyeRow: 11, stand, torso, torsoX: -6, puff: 2.5,
    arm: ['Wst', 'sst', 'stu', 'Wwv'], farArm: ['ttu', 'tuu', 'tuu', 'vvv'], fist: ['.ss.', 'ssst', 'sstt', '.tu.'], leg: ['Wwv', 'Wwv', 'wwv', 'sst'],
    boots: [['..sstu', '.ssstu', 'WsWstu'], ['...stu', '..sstu', '.WstW.', 'Wst...'], ['..sstu', '.sstu.', 'WsWu..', '.tu...'], ['.ss.', 'Wsst', 'ssst', 'Wsst', 'sstu', '.tu.']],
    dim: { W: 'w', w: 'v', s: 't', t: 'u', y: 'n' },
    back(q) {
      /* 太い尾。先を床の手前で持ち上げる */
      const t = Math.max(0, q.tail), P = []; let X = q.nx + 4, Y = q.hip; for (let i = 0; i < 8; i++) { P.push([X, Y, [3, 3, 2.8, 2.5, 2.1, 1.7, 1.2, 0.7][i]]); const g = [0.75, 0.6, 0.3, 0, -0.4, -0.8, -1.2, -1.3][i] + S(q.lag - i * 0.6) * q.amp * 0.1 - t * 0.5; X += C(g) * 2.2; Y = Math.min(-2.4, Y + S(g) * 2.2); }
      q.px(q.pipe(P, u => u > 0.86 ? ['W', 'w', 'v'] : (u * 11 | 0) % 2 ? ['s', 's', 't'] : ['s', 't', 'u']));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
