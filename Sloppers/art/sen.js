/* 冒険者「用心棒のセン」の見た目。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  /* 頭 15段。分け目は左上。束ごとに明・中・暗を通し、光は一か所にまとめる */
  const head = [
    '.......bccccb.......',
    '....bbcpppccbcbb....',
    '...bcpyyypcbccbcb...',
    '..bcpyyppcbccbccbb..',
    '..cpyppccbcpcbccbcb.',
    '.bcppccbcppcbcccbcb.',
    '.bcpcbccppcbbcccbccb',
    '.ccpbccppcbcbbccbbcb',
    '.cpbbcppcbbcpbbccbcb',
    '.cb.tcpcttbccpcbccb.',
    '.bcKKttKKKtbcpccbcb.',
    '..bKWsstKWWtbcpcbb..',
    '...jWsstjjWttbccba..',
    '...ssssssssttbcbb...',
    '....tssssstu.bb.....'
  ];
  const faces = {
    1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
    2: ['.bcKKttKKKtbcpccbcb.', '..bKKsstKKWtbcpcbb..', '...jWsstjjWttbccba..'],
    3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
  };
  /* 立ち姿 17段 */
  const stand = [
    '.....jWWjjji........',
    '....rjjWWjjiqrWw....',
    '...wprjjiiirrqWWw...',
    '...wprriirrqraWWWw..',
    '...wprryyrrqraWWWw..',
    '...iprrryqrrqawWww..',
    '....yyyyayyyyaWWwq..',
    '...uprrpyqrrqayyyqr.',
    '....prrryqrrrqasstrq',
    '....prrryqrqrraststq',
    '....prrpyqrqrrqaarrq',
    '....yyyy.qyyyyyyyyyy',
    '.....jji..ijjj......',
    '.....iji..iijj......',
    '.....bcb..bccb......',
    '....bccb..bcpb......',
    '...bcccb.bcccpb.....'
  ];
  /* 動くときの胴。襟巻き、上着、帯、前の垂れ */
  const torso = ['..jWWjjji.', '.rjjWWjjiq', '.rprjjiiqr', '.rpriirrqr', '.rpryyrrqr', '.rprrryqrq', '.yyyyayyya', '.rrpyqrrqr', '.prryqrqrq', '.yyyy.yyyy'];
  SL.chars = SL.chars || {};
  SL.chars.sen = SL.hero({
    skirt: { len: 5, flare: 0.8, s: 'rrpyqrrqrq', hem: 'y' },
    key: SL.key('sen'), head, headX: -10, sink: 12, faces, eyeRow: 10, stand, torso, torsoX: -6, puff: 2.2,
    arm: ['WWw', 'WWw', 'Www', 'yyb'], fist: ['sst', 'sst', '.tu'], leg: ['jji', 'jji', 'ccb', 'ccb'],
    boots: [['..bccb', '.bccpb', 'bcccpb'], ['...bcb', '..bccb', '.bccb.', 'bccb..'], ['..bccb', '.bccb.', 'bccb..', '.bb...'], ['.bb.', 'bpcb', 'bccc', 'bccc', 'bcbb', '.bb.']],
    dim: { W: 'w', w: 'i', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', y: 'c', r: 'q', j: 'i' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 低く結んだ髪。根元は赤いひも、先へ行くほど遅れて揺れる */
      const x = q.x + 17, y = q.y + 12.5, a = 1.35 - t * 1.15, P = []; let X = x, Y = y;
      for (let i = 0; i < 6; i++) { P.push([X, Y, [1.6, 2.3, 2.7, 2.5, 1.9, 0.8][i]]); const g = a + 0.2 * S(i * 0.9 + 0.6) + S(q.lag - i * 0.7) * q.amp * (0.1 + t * 0.12); X += C(g) * 2.4; Y += S(g) * 2.4; }
      q.px(q.pipe(P, u => u < 0.12 ? ['r', 'r', 'q'] : (Math.floor(u * 9) % 3 === 1 ? ['p', 'c', 'b'] : ['c', 'c', 'b'])));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
