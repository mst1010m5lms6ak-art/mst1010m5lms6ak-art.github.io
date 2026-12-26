/* 冒険者「取立てのゴンゾ」の見た目。目はロルフと同じ組み立て。前へ突き出した髪と、金の縁の白い長上着。大きなバイクに乗る */
(function (G) {
  'use strict';
  const SL = G.SL;
  const head = [
    '......bbbb..............',
    '...bbccppcbbbbb.........',
    '..bcpppcccccbbbbbb......',
    '.bcppcccccbbccccbbbb....',
    '.bcpccbbbccppcccbbbbb...',
    '.bccbbbccppcccbbbcbbba..',
    '.abbbccccccbbbbbccbbba..',
    '..aabbbbbbbabbbccbbbaa..',
    '...aaaaaaattabbcbbbbaa..',
    '......ttttttttabbbbaab..',
    '......KtssssKKstabbabb..',
    '......aKKsKKKWstabbab...',
    '.......jWssjjWsttabb....',
    '.......sssssssttub......',
    '........tsssssttu.......'
  ];
  const faces = {
    1: ['......tsssssssstabbabb..', '......aKKsKKKssttbbab...', '.......ssssssssttabb....'],
    2: ['......KKsssKKKstabbabb..', '......aKKsKKKWstabbab...', '.......jWssjjWsttabb....'],
    3: ['......tsssssssstabbabb..', '......tKssssKKstabbab...', '.......KKsKKsssttabb....']
  };
  const torso = ['..WWstWWw.', '.WWystyWwv', '.WWystyWwv', '.WWysuyWwv', '.WWyWWyWwv', '.WwyvWyWwv', '.WwyWvyWwv', '.WwynnyWwv', '.WWw.WWWwv', '.WWw..WWwv'];
  SL.chars = SL.chars || {};
  SL.chars.gonzo = SL.hero({
    key: SL.key('gonzo'), head, headX: -14, sink: 12, faces, eyeRow: 10, torso, torsoX: -6, puff: 2.6, mount: SL.bikes.cruiser,
    arm: ['WWw', 'WWw', 'WWw', 'yyn'], fist: ['sst', 'sst', '.tu'], leg: ['ccb', 'cba', 'cba', 'cba'],
    boots: [['..wvva', '.wvvva', 'wvvvva'], ['...wva', '..wvva', '.wvva.', 'wvva..'], ['..wvva', '.wvva.', 'wvva..', '.vv...'], ['.vv.', 'wvva', 'wvvv', 'wvvv', 'wvva', '.vv.']],
    dim: { W: 'w', w: 'v', v: 'a', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', y: 'n' },
    back() {},
    over(q) {
      const t = Math.max(0, q.tail);
      /* 長上着の裾。後輪の覆いの上へかかり、走ると後ろへ伸びる */
      q.px(q.cloth([q.nx + 5, q.top + 3.5], 0.42 - t * 0.5, 14 + t * 4, 4, 4.6, 'wvwvv', 'n', q.lag * 2 - 0.9, 0.24 * q.amp + t * 0.5));
      q.px(q.cloth([q.nx + 4, q.top + 5], 0.92 - t * 0.66, 12.5 + t * 4, 5, 5.6, 'WWwWWv', 'y', q.lag * 2, 0.24 * q.amp + t * 0.5));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
