/* 冒険者「鳥追いのイト」の見た目。目はセンと同じ組み立て。編み笠と、とがった耳で影絵を作る。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL;
  const head = [
    '..........yyyy..........',
    '........yyyWoyoo........',
    '......yyWoyyoyoooo......',
    '....yyyoyyyoyyoooonn....',
    '...yyWyoyyoyyoyooonon...',
    '..yyoyyyoyyyoyyooonoonn.',
    '.yWyyoyyyyoyyyoyoonooonn',
    '.nnonnonnonnnonnnonnonn.',
    '...aabbabbaabbabbaba....',
    '...bcctcpcttbccpbcbsst..',
    '...bcKKttKKKtbctsssst...',
    '....bKWsstKWWtbtsstb....',
    '.....jWsstjjWWttuubb....',
    '.....ssssssssttbccbb....',
    '......tssssstubccb......'
  ];
  const faces = {
    1: ['...bcssttssstbctsssst...', '....bKKsstKKKtbtsstb....', '.....sssssssstttuubb....'],
    2: ['...bcKKttKKKtbctsssst...', '....bKKsstKKWtbtsstb....', '.....jWsstjjWWttuubb....'],
    3: ['...bcssttssstbctsssst...', '....bsKsstsKKtbtsstb....', '.....KsssKKsstttuubb....']
  };
  const stand = [
    '.....wWWtWWw........',
    '....wWWsWWwwKWWw....',
    '...wWjWWWwjwKWWWw...',
    '...wKWjWWjwwKWWWWw..',
    '...wKWWjjwwwKWWWww..',
    '...sKoyyyooonKWWww..',
    '....KnoyoonnKjjii...',
    '....jjijjjijiKsst...',
    '....jjijjjijjiKtu...',
    '....jijjjijjjiiK....',
    '....jijjijjjijii....',
    '....WwWWiWWWWWWw....',
    '.....ss..ssst.......',
    '.....st..ssst.......',
    '.....wW..wWWw.......',
    '....wWWw.WWWww......',
    '...ooyoo.oyyooo.....'
  ];
  const torso = ['..WWtWWww.', '.WWWsWWwwi', '.WjWWWwjwi', '.WWjWWjwwi', '.WWWjjwwwi', '.oyyyoooon', '.noyoonnnn', '.jjijjjijj', '.jijjijjij', '.WWwW.WWWw'];
  SL.chars = SL.chars || {};
  SL.chars.ito = SL.hero({
    skirt: { len: 5, flare: 0.7, s: 'jjijjjijji', hem: 'W' },
    key: SL.key('ito'), head, headX: -12, standX: -10, sink: 9, faces, eyeRow: 10, stand, torso, torsoX: -6, puff: 2.3,
    arm: ['WWw', 'WWw', 'WWw', 'jji'], fist: ['sst', 'sst', '.tu'], leg: ['jji', 'sst', 'sst', 'sst'],
    boots: [['..wWWw', '.wWWWw', 'oyyooo'], ['...wWw', '..wWWo', '.wWWo.', 'yyoo..'], ['..wWWo', '.wWWo.', 'yyoo..', '.oo...'], ['.oo.', 'oyWw', 'oyWW', 'oyWW', 'oyww', '.oo.']],
    dim: { W: 'w', w: 'i', s: 't', t: 'u', y: 'o', o: 'n', j: 'i', p: 'c', c: 'b' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 帯の結び目から下がる二本の端。動くと後ろへ流れる */
      if (q.st) { const L = [], s = q.lag > 1.6 && q.lag < 3.8 ? 1 : 0; ['.yo.', 'yoon', '.oyn', '.o.o', '.y.n', '.o..'].forEach((r, y) => { for (let x = 0; x < 4; x++) if (r[x] !== '.') L.push([6 + x + (y > 3 ? s : 0), q.top + 5 + y, r[x]]); }); q.px(L); } else for (const d of [0, 1]) q.px(q.cloth([q.nx * 0.6 + 6, q.hip - 2.5 + d], 1.05 - t * 0.95 - d * 0.35, 7 + t * 3 - d * 2, 1.6, 2.2, 'yo', 'n', q.lag * 2 + d, 0.35 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
