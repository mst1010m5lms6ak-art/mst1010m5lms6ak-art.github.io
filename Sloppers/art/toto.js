/* 冒険者「渡し守のトト」の見た目。カワウソの獣人。目はセンと同じ組み立て（目と眉の組み①）。毛のない丸い頭、明るい色の口もと、赤い襟巻き、根もとの太い尾。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '..bbb.......bbb.....',
    '..bacbbbbbbbbcab....',
    '..bccppppccccccbb...',
    '..bcpppppcpcccbbb...',
    '.bcpppcpcccccccbbb..',
    '.bcppcpccccpcccbbb..',
    '.bcppccccpccccbcbbb.',
    '.bcpccpcccccbcccbbb.',
    '.bccpccccccccccbbbb.',
    '.bKKKccKKKKccbccbbb.',
    '..KWWccKWWWcccccbbb.',
    '..jWWcsjjWWccccbbb..',
    '.sssKKsssscccccbbb..',
    '.ssssKssssstcccbb...',
    '..ttsssssttccbbb....'
  ];
  const faces = {
    1: ['.bcccccccccccbccbbb.', '..KKKccKKKKcccccbbb.', '..cccscccccccccbbb..'],
    2: ['.KKcccccKKKccbccbbb.', '..KKKcKKKWWcccccbbb.', '..jWWcsjjWWccccbbb..'],
    3: ['.bcccccccccccbccbbb.', '..cKcccccKKcccccbbb.', '..KKcscKKcccccccbb..']
  };
  const stand = [
    '.....rrrrrrq........',
    '....irrrrrqqjjj.....',
    '...ijjqrrqjijjjj....',
    '...ijjsqqsjijjjji...',
    '...ijjsssstjijjji...',
    '...cijsssstjiKcpc...',
    '...bijsssstjiKcpcb..',
    '...bijsssstjiKccbb..',
    '....yyyyyyyyyKccbb..',
    '....iijjjjjiiKcpcb..',
    '....ijjjijjjiiccb...',
    '....ijjjiijjji......',
    '.....jji..jjii......',
    '.....ccb..ccbb......',
    '.....cpb..cpcb......',
    '....cpcb..cpccb.....',
    '...cpccb.cpcccb.....'
  ];
  const torso = ['..rrrrrq..', '.irrrrqqij', '.ijqrrqjij', '.ijsqqsjii', '.ijssstjii', '.ijssstjii', '.yyyyyyyyy', '.ijjjjjjii', '.ijjijjjii', '..jj..jji.'];
  SL.chars = SL.chars || {};
  SL.chars.toto = SL.hero({
    key: SL.key('toto'), head, headX: -10, faces, eyeRow: 9, stand, torso, torsoX: -6, sink: 10, puff: 2.3,
    arm: ['jji', 'jji', 'pcb', 'pcb'], fist: ['pcc', 'ccb', '.ba'], leg: ['jji', 'jji', 'pcb', 'pcb'],
    boots: [['..cccb', '.cpccb', 'cccpcb'], ['...cpb', '..cccb', '.cccb.', 'cccb..'], ['..cccb', '.cccb.', 'cccb..', '.bb...'], ['.bb.', 'cpcb', 'cccc', 'cccc', 'ccbb', '.bb.']],
    dim: { W: 'w', w: 'u', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', j: 'i', r: 'q', y: 't' },
    back(q) {
      /* 根もとの太い尾。先は細くなり、床の手前で上を向く。泳ぐときの舵なので、平たく長い */
      const t = Math.max(0, q.tail), P = []; let X = q.nx + 4, Y = q.hip + 0.5; for (let i = 0; i < 8; i++) { P.push([X, Y, [3, 3, 2.8, 2.5, 2.2, 1.8, 1.4, 0.8][i]]); const g = [0.8, 0.6, 0.3, 0.05, -0.2, -0.5, -0.8, -0.9][i] + S(q.lag - i * 0.6) * q.amp * 0.12 - t * 0.5; X += C(g) * 2.2; Y = Math.min(-2.2, Y + S(g) * 2.2); }
      q.px(q.pipe(P, () => ['p', 'c', 'b']));
      /* 襟巻きの端 */
      if (!q.st) q.px(q.cloth([q.nx + 3, q.top + 1], 0.9 - t * 0.9, 6 + t * 5, 2.6, 3.4, 'rrq', 'y', q.lag * 2, 0.3 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
