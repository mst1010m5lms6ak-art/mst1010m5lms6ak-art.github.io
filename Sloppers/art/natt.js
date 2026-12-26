/* 冒険者「夜警のナット」の見た目。機械の体。目はロルフの細い目に、まっすぐ下りた上まぶた（目と眉の組み③）。真鍮の帯を締めた丸い兜の頭、胸に火の窓、背にぜんまい */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '......yyyy..........',
    '.....ylyynn.........',
    '...bcppppcccbb......',
    '..bcppppcccccbbb....',
    '.bcppppccccccbbba...',
    '.bcppcccccccccbbba..',
    '.nyyyyyyyyyyyynnnn..',
    '.nlnylnylnylnnynnn..',
    '.hWhhhhhhhggcbbhhg..',
    '.hWhhhhhhhhggcbhKKg.',
    '.hKKKhhKKKKhgcbhKhg.',
    '.hKxohhKxoKhgcbghgg.',
    '.ghhhhhhhhhhgcbbgg..',
    '.ghKhKhKhKhggcbba...',
    '..ggKgKgKgggcbba....',
    '...dggggggddbba.....'
  ];
  const faces = {
    1: ['.hhhhhhhhhhhgcbhKhg.', '.hKKKhhKKKKhgcbghgg.', '.ghhhhhhhhhhgcbbgg..'],
    2: ['.hKKhhhhKKKhgcbhKhg.', '.hKKKhhKKKKhgcbghgg.', '.ghrohhhroohgcbbgg..'],
    3: ['.hhhhhhhhhhhgcbhKhg.', '.hKKhhhhhKKhgcbghgg.', '.ghhKKhKKhhhgcbbgg..']
  };
  const stand = [
    '.....gghhhhgg.......',
    '...nyyyyyyyynnn.....',
    '..hhcppppcccbbhhg...',
    '.hWhcppcccccbbhWhg..',
    '.hhgcpnyyyncbbhhgg..',
    '.ghgcpnrorncbbghgd..',
    '..ggccnoxoncbbggd...',
    '..pcccnrorncbapcb...',
    '..pcccbnnnbbbapcb...',
    '..pcbbcccccbbapcb...',
    '..yynnyyyyynnnyyn...',
    '..hhg.ggddggd.hhg...',
    '..hg.hhgdghhg.ghg...',
    '.....ghg..ghg.......',
    '....yyyn.nyyyn......',
    '...pcccb.pccccb.....',
    '..pccccb.pcccccb....'
  ];
  const torso = ['..gghhgg..', '.nyyyyyynn', '.cppccccbb', '.cpnyyncbb', '.cpnronncb', '.ccnxoncbb', '.nyyyyyynn', '.gghhgggd.', '.dgghhggd.', '..gg..gg..'];
  SL.chars = SL.chars || {};
  SL.chars.natt = SL.hero({
    key: SL.key('natt'), head, headX: -10, standX: -10, sink: 13, faces, shade: [12, 4], eyeRow: 10, stand, torso, torsoX: -6, puff: 2.8,
    arm: ['Whg', 'hgd', 'pcb', 'yyn'], fist: ['Whg', 'hhg', '.gd'], leg: ['hhg', 'hgd', 'hhg', 'yyn'],
    boots: [['..pccb', '.pcccb', 'pccccb'], ['...pcb', '..pccb', '.pccb.', 'pccb..'], ['..pccb', '.pccb.', 'pccb..', '.bb...'], ['.pp.', 'pccb', 'pccc', 'pccc', 'pcbb', '.bb.']],
    dim: { W: 'h', h: 'g', g: 'd', p: 'c', c: 'b', b: 'a', y: 'n', l: 'y' },
    back(q) {
      /* 背のぜんまい。ゆっくり回るので、幅が変わる */
      const X = q.nx + 7, Y = q.top + 4, w = 1 + Math.abs(C(q.lag * 0.5)) * 2.6, L = []; for (let i = 0; i < 4; i++) L.push([X + i, Y, 'y'], [X + i, Y + 1, 'n']);
      q.px(L); for (const s of [-1, 1]) { const P = []; for (let i = 0; i <= 10; i++) { const a = i / 10 * Math.PI * 2; P.push([X + 5 + C(a) * 1.4, Y + 0.6 + s * (w + 0.8) + S(a) * w * 0.8, 0.9]); } q.px(q.pipe(P, () => ['l', 'y', 'n'])); }
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
