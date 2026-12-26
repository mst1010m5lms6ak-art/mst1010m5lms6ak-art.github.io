/* 冒険者「古物商のカロ」の見た目。骨だけの体に、背の高い帽子と燕尾の上着。目は眼窩の暗がりにともる青緑の灯で、怒ると眉の骨が目へかぶさる。歯が見えるのは骨だからで、口は開けない。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '.....bccccccb.......',
    '.....bcpccccbb......',
    '.....bcpccccbb......',
    '.....bcpcccbbb......',
    '.....rrrrrrrqq......',
    '.....rryyrrrqq......',
    '.bcccccccccccbbbb...',
    '..abbbbbbbbbbbbaa...',
    '...sWWssssssttt.....',
    '..sWWsssssssstttu...',
    '..sWssssssssssttu...',
    '..KKKsssKKKKssttu...',
    '..KxKssKKxxKssttu...',
    '..KKKsKsKKKKsttu....',
    '...sssKssssstuu.....',
    '...KsKsKsKsKtu......',
    '...sWsWsWsWstu......',
    '....ttttttttu.......'
  ];
  const faces = {
    1: ['..ssssssssssssttu...', '..KKKsssKKKKssttu...', '..uuusKsuuuusttu....'],
    2: ['..KKssssssKKssttu...', '..KxKKsKKKxKssttu...', '..KKKsKsKKKKsttu....'],
    3: ['..KKKsssKKKKssttu...', '..KKKssKKKKKssttu...', '..uKKsKsKKKusttu....']
  };
  const stand = [
    '.....WWyWWcb........',
    '....bcWyWcbbccb.....',
    '...bccWyrcbbcccb....',
    '...bpccrrcbacpccb...',
    '...bpccrrcbacpccb...',
    '...bpccyrcbacpccb...',
    '...apccrrcbaacpcb...',
    '....pccyqcbaabccb...',
    '....pcccccbbaWWtt...',
    '....pccbccbbbKsst...',
    '....pccbbccbbKstu...',
    '...pccb.bcccbb......',
    '...ccb..abccbb......',
    '...cb.a.aabccb......',
    '.....aab..aab.......',
    '....abbc..abbc......',
    '...abbbc.abbbbc.....'
  ];
  const torso = ['..WWyWWb..', '.bcWyWcbbb', '.pccrrcbab', '.pccrrcbab', '.pccyrcbab', '.pccrrcbab', '.pccyqcbab', '.pcccccbbb', '.pccbccbbb', '.ccb.bccb.'];
  SL.chars = SL.chars || {};
  SL.chars.karo = SL.hero({
    skirt: { len: 6, flare: 0.6, s: 'pccb..bcccb', hem: 'b' },
    key: SL.key('karo'), head, headX: -10, faces, eyeRow: 11, stand, torso, torsoX: -6, sink: 9, puff: 2.2,
    arm: ['pcb', 'pcb', 'pcb', 'WWt'], fist: ['sst', 'sst', '.tu'], leg: ['cba', 'cba', 'bba', 'bba'],
    boots: [['..bbba', '.bcbba', 'bbbcba'], ['...bca', '..bbba', '.bbba.', 'bbba..'], ['..bbba', '.bbba.', 'bbba..', '.aa...'], ['.aa.', 'bcba', 'bbbb', 'bbbb', 'bbaa', '.aa.']],
    dim: { W: 't', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q', y: 'n' },
    back(q) {
      /* 燕尾。二つに割れて、膝の裏まで下がる */
      const t = Math.max(0, q.tail); if (q.st) return; for (const d of [1, 0]) q.px(q.cloth([q.nx * 0.5 + 3.4 + d * 1.6, q.hip - 1], 1.36 - t * 0.95 - d * 0.22, 8 + t * 3, 4, 3.4, d ? 'bba' : 'cbb', 'c', q.lag * 2 - d * 0.6, 0.26 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
