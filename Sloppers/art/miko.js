/* 冒険者「鐘つきのミコト」の見た目。目はセンと同じ組み立て（目と眉の組み①）。金の帯の高い冠、床まで届く重ね着、頭の後ろに金の輪 */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '........ly..........',
    '.......WlyW.........',
    '......WWyyWWw.......',
    '.....WWWlyWwWw......',
    '....WWlyyyynWwv.....',
    '....WWWWlyWWwwv.....',
    '...WWwWWlyWwWwwv....',
    '...WwWWWyyWwWwwv....',
    '..nyyyyyyyyyyynnn...',
    '..nylrylrylrynnnn...',
    '..nyyyyyyyyyyynnn...',
    '.hhhhhghhhhghhghhg..',
    '.hhtttthttghghhghg..',
    '.gKKttKKKtghhghghg..',
    '..gKWsstKWWtghhghg..',
    '...jWsstjjWttghhgg..',
    '...sssssssttghhghg..',
    '....tssssttughghhg..'
  ];
  const faces = {
    1: ['.gssttssstghhghghg..', '..gKKsstKKKtghhghg..', '...sssssssttghhgg...'],
    2: ['.gKKttKKKtghhghghg..', '..gKKsstKKWtghhghg..', '...jWsstjjWttghhgg..'],
    3: ['.gssttssstghhghghg..', '..gsKsstsKKtghhghg..', '...KsssKKssttghhgg..']
  };
  const stand = [
    '.....WWyysstyyWw......',
    '...yWWWrysstyrWWwy....',
    '..yWWWWrryyyrrWWWwy...',
    '..yWWwWrrlyrrqWWwWwy..',
    '.yWWwWWwrlyrqWWWwWwy..',
    '.yWWwWWwrlyrqWWwWWwvy.',
    '.yWwWWwvrlyrqWWwWWwvy.',
    '.nyyyyynrlyrqnyyyyynn.',
    '..WwWWwsrlyrqsWWwWwv..',
    '..WwWwvwrlyrqwWWwWwv..',
    '..yyyynwrlyrqwnyyyyn..',
    '...rrqWwrlyrqWwrrrq...',
    '...rrqWwrlyrqWwrrqq...',
    '...rqWWwrlyrqWWwrrq...',
    '...rqWWwryyrqWWwwrq...',
    '..yyyyyyyyyyyyyyyyyn..',
    '...nn.nyyn.nyyyn.nn...'
  ];
  const torso = ['.WyysstyWw', 'WWrysstrWw', 'WWrlyyrqWw', 'WWrrlyrqWw', 'wWwrlyrqwv', 'wWwrlyrqwv', '.yyrlyrqyn', '.Wwrlyrqwv', '.Wwrlyrqwv', '.yyyyyyyn.'];
  SL.chars = SL.chars || {};
  SL.chars.miko = SL.hero({
    skirt: { len: 9, flare: 1.7, s: 'rqWwrlyqWwrq', hem: 'y' },
    key: SL.key('miko'), head, headX: -10, standX: -11, sink: 11, faces, shade: [16, 5], eyeRow: 13, stand, torso, torsoX: -6, puff: 3.1,
    arm: ['WWw', 'WWw', 'Wwv', 'yyn'], fist: ['sst', 'sst', '.tu'], leg: ['Wwv', 'Wwv', 'wwv', 'wwv'],
    boots: [['..yyyn', '.yyyyn', 'yyyynn'], ['...yyn', '..yyyn', '.yyyn.', 'yyyn..'], ['..yyyn', '.yyyn.', 'yyyn..', '.nn...'], ['.yy.', 'yyyn', 'yyyn', 'yyyn', 'yynn', '.nn.']],
    dim: { W: 'w', w: 'v', s: 't', t: 'u', y: 'n', l: 'y', r: 'q' },
    halo(q) {
      const cx = q.x + 11.5, cy = q.y + 11.5;
      /* 金の輪。八方に短い光の先を付ける */
      const L = []; for (let i = 0; i < 72; i++) { const a = i / 72 * Math.PI * 2; L.push([Math.round(cx + C(a) * 11.5), Math.round(cy + S(a) * 11.5), S(a) < 0.2 ? 'l' : 'y']); if (i % 9 === 0) for (const r of [12.6, 13.6, 14.6]) L.push([Math.round(cx + C(a) * r), Math.round(cy + S(a) * r), r > 14 ? 'y' : 'l']); } q.px(L);
    },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 背へ落ちる長い髪 */
      q.px(q.cloth([q.x + 15.5, q.y + 15], 1.45 - t * 1.05, 10 + t * 2, 5, 3.4, 'hhghhg', 'g', q.lag * 2 - 0.8, 0.2 * q.amp + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
