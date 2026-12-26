/* 冒険者「飛脚のミケ」の見た目。目はセンの大きな目に、吊り上がるロルフの眉。熱い顔（目と眉の組み④）。三毛の髪と猫の耳、額に上げた風よけ眼鏡。荷箱つきの小さなバイクに乗る */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '...a...........cc...',
    '..aba.........cppc..',
    '..abtaaaWWWWccptccc.',
    '..aababWWWwcccctcccb',
    '.abaabWWwWWcpccccbcb',
    '.aabaWWWwWWwcpccbccb',
    '.vvvvvvvvvvvvviiiiib',
    '.vWWlllllWWllvjiiiib',
    '.vllljllllljjvccbbcb',
    '.KaKvvvvvvvvKcpccbcb',
    '.abaabWWwWWwcpccbccb',
    '.aKtaaWwWKKcccpcbcb.',
    '.aaKKttKKKtbcpccbcb.',
    '..aKWsstKWWtbcpcbb..',
    '...jWsstjjWWttbccb..',
    '...ssssssssttbcbb...',
    '....tssssstu.bb.....'
  ];
  const faces = {
    1: ['.aassttssstbcpccbcb.', '..aKKsstKKKtbcpcbb..', '...ssssssssttbccb...'],
    2: ['.aaKKttKKKtbcpccbcb.', '..aKKsstKKWtbcpcbb..', '...jWsstjjWWttbccb..'],
    3: ['.aassttssstbcpccbcb.', '..asKsstsKKtbcpcbb..', '...KsssKKsssttbccb..']
  };
  const torso = ['..pyyyypp.', '.jyypppyji', '.jjyypyjii', '.jjjWWjjii', '.WjjjWjjiw', '.jWjjWjiwi', '.jjWjWjwii', '.vvvyyvvvv', '.jjijjijii', '..ii..iii.'];
  SL.chars = SL.chars || {};
  SL.chars.mike = SL.hero({
    key: SL.key('mike'), head, headX: -10, sink: 12, faces, eyeRow: 12, torso, torsoX: -6, puff: 2.3, mount: SL.bikes.cub,
    arm: ['jji', 'WWw', 'jji', 'jji'], fist: ['ppc', 'pcb', '.bb'], leg: ['wwv', 'wwv', 'wwv', 'ccb'],
    boots: [['..pccb', '.pcccb', 'pccccb'], ['...pcb', '..pccb', '.pccb.', 'pccb..'], ['..pccb', '.pccb.', 'pccb..', '.bb...'], ['.bb.', 'pccb', 'pccc', 'pccc', 'pcbb', '.bb.']],
    dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', j: 'i', y: 'c' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* しっぽ。荷箱の上へ立てる。付け根から白・橙・黒の三毛 */
      const P = []; let X = q.nx + 5, Y = q.hip - 1; for (let i = 0; i < 8; i++) { P.push([X, Y, [1.8, 2, 2.1, 2.1, 2.1, 2, 1.8, 1.3][i]]); const g = [-0.7, -1.15, -1.5, -1.35, -0.85, -0.3, 0.35, 0.9][i] + S(q.lag - i * 0.6) * q.amp * 0.12 + t * 0.3; X += C(g) * 3; Y += S(g) * 3; }
      q.px(q.pipe(P, u => u < 0.42 ? ['W', 'W', 'w'] : u < 0.72 ? ['p', 'c', 'b'] : ['b', 'a', 'a']));
      /* 襟巻きの端 */
      if (t > 0.05) q.px(q.cloth([q.nx + 3, q.top + 0.5], 0.3 - t * 0.5, 3 + t * 10, 2.4, 3.2, 'ypc', 'c', q.lag * 2, 0.4 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
