/* 冒険者「堀番のロルフ」の見た目。眉は白目の上に黒を重ね、外上から内下への階段にして吊り上げる。奥の目の外側は髪のいちばん暗い茶で閉じる（肌色を1点残すと、黒に囲まれて浮く）。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, R = Math.round;
  const head = [
    '........bb..cb......',
    '.....bccccbccbcb....',
    '...bccyyccbcccbbb...',
    '..bcyyyccbccyccabb..',
    '..cyyccbbccyccbacbb.',
    '.bcycbccbcyccbaccab.',
    '.bccbcyccbcbacccbab.',
    '.bcbacycbacbaccbabb.',
    '..bccbcbbcbcabcbacb.',
    '..bttttbttcbabcbcb..',
    '..KtssssKKstbccbbb..',
    '..aKKsKKKWstbcbbb...',
    '...jWssjjWsttcbb....',
    '...ssssssssttub.....',
    '....tsssssttu.......'
  ];
  const faces = {
    1: ['..tsssssssstbccbbb..', '..aKKsKKKssttcbbb...', '...ssssssssttcbb....'],
    2: ['..KKsssKKKstbccbbb..', '..aKKsKKKWstbcbbb...', '...jWssjjWsttcbb....'],
    3: ['..tsssssssstbccbbb..', '..tKssssKKstbcbbb...', '...KKsKKsssttcbb....']
  };
  const stand = [
    '.....dhWhhgdd.......',
    '....ggdyydghKWhg....',
    '...gghgyygWhKhWWhg..',
    '...gdgWWWhhgKhhhhgd.',
    '...gddhWWhhgKghhggd.',
    '...gddhWhhggdKhWgd..',
    '....ddhhhggdgKhhgd..',
    '...gdnyyynnudKhWhg..',
    '...ddhgWhgddgKWhgd..',
    '....hWWgdhhhggdgd...',
    '....hWhgdhhhgdd.....',
    '.....ddd.gddd.......',
    '.....hWg..hWhg......',
    '.....ghg..ghhg......',
    '.....dgd..dggd......',
    '....hWhg..hWhg......',
    '...hWhhg.hWhhhg.....'
  ];
  const torso = ['..dhWhhgd.', '.WgdyydghW', '.hhgyygWhh', '.hgWWWhhgd', '.ghWWhhgdg', '.dhWhhggdd', '.nyyyynnud', '.hgWhgdhgd', '.hWgdhhggd', '..dd..ddd.'];
  /* 立ち姿の外套。右の背中だけに見せる */
  const cape = [
    '............iij.....', '............ijjji...', '.............jjjij..', '.............ijjijj.', '.............iijjij.', '.............jijjij.', '.............jijjijj', '.............jijjijj', '.............jjijijj',
    '............ijjijjij', '...........ijijjijij', '..........jijjijjjij', '..........jijjijijjj', '...........jjijjijj.', '............ij.jj...'
  ];
  SL.chars = SL.chars || {};
  SL.chars.rolf = SL.hero({
    key: SL.key('rolf', { W: ['kIron', 7], h: ['kIron', 5], g: ['kIron', 3], d: ['kIron', 1] }), head, headX: -10, sink: 13, faces, eyeRow: 10, stand, torso, torsoX: -6, puff: 2.7,
    arm: ['WWg', 'Whg', 'hgd', 'Whg'], fist: ['Whg', 'hhg', '.gd'], leg: ['hgd', 'Whg', 'hgd', 'Whg'],
    boots: [['..hWhg', '.hWhhg', 'hWhhhg'], ['...Whg', '..hWhg', '.hWhg.', 'hWhg..'], ['..hWhg', '.hWhg.', 'hWhg..', '.gg...'], ['.hh.', 'hWhg', 'hWhh', 'hhhg', 'hhgg', '.gg.']],
    dim: { W: 'h', h: 'g', g: 'd', y: 'n', n: 'u', s: 't', t: 'u' },
    back(q) {
      const t = Math.max(0, q.tail);
      if (q.st) { const L = []; cape.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] !== '.') for (const o of x > 9 ? [0, 1] : [0]) L.push([x - 10 + (o ? R(S(q.lag - 0.6 - y * 0.24) * q.amp * y * 0.07) : 0), q.top + y, r[x]]); }); q.px(L); return; }
      q.px(q.cloth([q.nx + 3.5, q.top + 1], 1.3 - t * 1.02, 13 + t * 2, 7, 10 - t * 1.5, 'jijjijji', null, q.lag * 2, 0.4 + t * 0.5));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
