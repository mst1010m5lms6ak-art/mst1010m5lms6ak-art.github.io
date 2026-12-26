/* 冒険者「天気読みのシギ」の見た目。目はロルフと同じ組み立て（目と眉の組み②）。羽根を差したつば広の帽子と、縞の肩掛け。走り鳥に乗る */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '........bbbbbb..........',
    '.......bccccbbb....W....',
    '......bccccbbbba..Ww....',
    '......bcccbbbbba.WWw....',
    '......boooooooma.Ww.....',
    '.bbb..boyooyoomaWw..bb..',
    '.bcccbbbbbbbbbbbbbbbcba.',
    '..bbccccccccccccccbbba..',
    '....aaaaaaaaaaaaaaaa....',
    '....gttttgttggaggaga....',
    '....KtssssKKstgaggag....',
    '....aKKsKKKWstgaggaa....',
    '.....jWssjjWsttgagg.....',
    '.....ssssssssttugg......',
    '......tssssttu.ga.......'
  ];
  const faces = {
    1: ['....tsssssssstgaggag....', '....aKKsKKKssttgagga....', '.....ssssssssttgagg.....'],
    2: ['....KKsssKKKstgaggag....', '....aKKsKKKWstgaggaa....', '.....jWssjjWsttgagg.....'],
    3: ['....tsssssssstgaggag....', '....tKssssKKstgaggaa....', '.....KKsKKsssttgagg.....']
  };
  const torso = ['..yyWWyyo.', '.yyooyyyoo', '.mmmmmmmmm', '.lmlmlmlmm', '.yyyyyyooo', '.oooooooob', '.yyyyyyyoo', '.mmmmmmmmm', '.yy.yy.yo.', '..bb..bb..'];
  SL.chars = SL.chars || {};
  SL.chars.shigi = SL.hero({
    key: SL.key('shigi'), head, headX: -12, sink: 11, faces, eyeRow: 10, torso, torsoX: -6, puff: 2.8, mount: SL.birds.tori,
    arm: ['yyo', 'lmm', 'yyo', 'Www'], fist: ['sst', 'sst', '.tu'], leg: ['Wwg', 'wwg', 'wwg', 'ccb'],
    boots: [['..ccba', '.cccba', 'ccccba'], ['...cba', '..ccba', '.ccba.', 'ccba..'], ['..ccba', '.ccba.', 'ccba..', '.bb...'], ['.cc.', 'ccba', 'cccb', 'cccb', 'ccba', '.bb.']],
    dim: { W: 'w', w: 'g', s: 't', t: 'u', y: 'o', o: 'b', l: 'm', m: 'g', c: 'b', b: 'a' },
    back() {},
    over(q) {
      /* 肩掛けの後ろ。鞍へ垂れ、走ると後ろへなびく */
      const t = Math.max(0, q.tail); q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.0 - t * 0.7, 11 + t * 4, 5, 7, 'yylmyoy', 'o', q.lag * 2, 0.24 * q.amp + t * 0.5));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
