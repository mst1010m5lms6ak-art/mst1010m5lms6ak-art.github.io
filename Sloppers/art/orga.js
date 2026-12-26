/* 冒険者「炭焼きのオルガ」の見た目。背の低い、がっしりした体。目はロルフと同じ組み立て（目と眉の組み②）。頭巾、革の前掛け、太い三つ編み。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '......WWWWWw........',
    '....WWWWWWWwww......',
    '...WWWwWWWWwWwww....',
    '..WWWwWWWWwWWwwww...',
    '..WWwWWWWwWWwwwwww..',
    '.WWwWWWWwWWWwWwwww..',
    '.oyyoyyoyyoyyoyoon..',
    '.bccpccbccpccbcbbb..',
    '.bcppccbcpccbccbcb..',
    '.bctttbttccbcbccbb..',
    '..KtssssKKstbccbcb..',
    '..aKKsKKKWstbcbbcb..',
    '...jWssjjWsttcbbb...',
    '...stsssssttsubb....',
    '....tsssssttu.......'
  ];
  const faces = {
    1: ['..tsssssssstbccbcb..', '..aKKsKKKsstbcbbcb..', '...ssssssssttcbbb...'],
    2: ['..KKsssKKKstbccbcb..', '..aKKsKKKWstbcbbcb..', '...jWssjjWsttcbbb...'],
    3: ['..tsssssssstbccbcb..', '..tKssssKKstbcbbcb..', '...KKsKKsssttcbbb...']
  };
  const stand = ['.....ijWWjii........', '....ijoyyojjijjj....', '...ijoooooonijjjj...', '...ijoooooonijjjji..', '...ijoooooonijjjji..', '...iioooyooonijjji..', '...toooooooonKssst..', '...toonnnooonKssst..', '...uoonoonoonKssst..', '....oonnnooonKstst..', '....nooooooonKWWww..', '....noooooooonwWww..', '....nnooooonnn.ww...', '.....iji..ijji......', '.....noo..nooo......', '...nnooy..nooyo.....', '...noooo.nooooyo....'];
  const torso = ['..ijWWjii.', '.ijoyyojji', '.ijoooonjj', '.iooooonjj', '.oooyooonj', '.oonnnooon', '.oonoonoon', '.oonnnooon', '.nooooooon', '.nnooo.onn'];
  SL.chars = SL.chars || {};
  SL.chars.orga = SL.hero({
    skirt: { len: 5, flare: 0.3, s: 'nooooooonii', hem: 'n' },
    key: SL.key('orga'), head, headX: -10, faces, eyeRow: 10, stand, torso, torsoX: -6, sink: 10, puff: 2.4,
    arm: ['jji', 'jji', 'sst', 'sst'], fist: ['WWw', 'WWw', '.ww'], leg: ['jji', 'jji', 'yon', 'oon'],
    boots: [['..ooon', '.oyoon', 'oooyon'], ['...oyn', '..ooon', '.ooon.', 'ooon..'], ['..ooon', '.ooon.', 'ooon..', '.nn...'], ['.nn.', 'oyon', 'oooo', 'oooo', 'oonn', '.nn.']],
    dim: { W: 'w', w: 'n', s: 't', t: 'u', y: 'o', o: 'n', j: 'i', p: 'c', c: 'b', b: 'a' },
    back(q) {
      /* 太い三つ編み。編み目ごとにふくらみ、先を金の輪で留める */
      const t = Math.max(0, q.tail), a = 1.4 - t * 1.1, P = []; let X = q.x + 15.5, Y = q.y + 12.5; for (let i = 0; i < 9; i++) { P.push([X, Y, i === 7 ? 1 : i === 8 ? 1.7 : i % 2 ? 1.7 : 2.5]); const g = a + S(q.lag - i * 0.5) * q.amp * (0.08 + t * 0.1); X += C(g) * 1.6; Y += S(g) * 1.6; }
      q.px(q.pipe(P, u => u > 0.8 && u < 0.92 ? ['y', 'y', 'o'] : Math.floor(u * 9) % 2 ? ['c', 'b', 'a'] : ['p', 'c', 'b']));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
