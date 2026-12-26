/* 冒険者「墓守のバズ」の見た目。目はロルフの細い目に、髪へ隠れたセンの眉。眠そうで冷たい顔（目と眉の組み③）。外へ張り出す二本の角、銀の長い髪、裾の長い外套。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL;
  const head = [
    '.v....................v.',
    '.vv..................vv.',
    '.wva................avw.',
    '..wvva....WWw......avw..',
    '..avwvva.WWWwWWw.aavwv..',
    '....avwvaWWwWWWwavwvva..',
    '....WWwWWwWWwWWwaWwvw...',
    '...WWwWWwWWwvWWwWvWwv...',
    '...WwvWwvWWvwWwvWwvWw...',
    '...WwWWvWWwvWWvwWwvwWv..',
    '...wvWwvWwvwWwvWWvwWwv..',
    '....wWvwwvwwvwwWvwvWwv..',
    '....vttwttttwtvWwvwWv...',
    '....tsssssssstvwWvwWwv..',
    '....aKKsKKKsstvWwvwWwv..',
    '.....jWssjjWsttvWwvWv...',
    '.....sssssssttuvwWvw....',
    '......tsssssttuvwWv.....'
  ];
  const faces = {
    1: ['....tsssssssstvwWvwWwv..', '....aKKsKKKssttvwvwWwv..', '.....sssssssstttvwvWv...'],
    2: ['....KKsssKKKstvwWvwWwv..', '....aKKsKKKWstvWwvwWwv..', '.....jWssjjWsttvWwvWv...'],
    3: ['....tsssssssstvwWvwWwv..', '....tKssssKKstvWwvwWwv..', '.....KKsKKsssttvWwvWv...']
  };
  const stand = [
    '....bccarraccbb.....',
    '...bcccarracccccb...',
    '..bcpcbarraabcacpb..',
    '..bcacpbqrabcbacccb.',
    '..bcacpbqrabcbabccb.',
    '..abacpbqrabcbabcbb.',
    '...bacpbqrabcbaabcb.',
    '...tavvWWvvvvvaappp.',
    '....bcpbqabccbaast..',
    '....bcpbaabccbbatu..',
    '...bccpbqabccbcba...',
    '...bcppbqabccbcba...',
    '...bcpba.abccbbcba..',
    '..bccpba.abcccbcba..',
    '..pppppp.ppppppppp..',
    '....vva...vvva......',
    '...vwwv..vwwwv......'
  ];
  const torso = ['..barrabb.', '.ccarraccb', '.cparrabcb', '.cpbqrabcb', '.cpbqrabca', '.cpbqrabca', '.vvWWvvvvv', '.cpbqabccb', '.cpbqabcba', '.pppp.pppp'];
  SL.chars = SL.chars || {};
  SL.chars.baz = SL.hero({
    skirt: { len: 8, flare: 1.4, s: 'cpbqabccba', hem: 'p' },
    key: SL.key('baz'), head, headX: -12, standX: -10, sink: 11, faces, eyeRow: 13, stand, torso, torsoX: -6, puff: 2.4,
    arm: ['pcb', 'ccb', 'ccb', 'ppc'], fist: ['sst', 'sst', '.tu'], leg: ['cba', 'cba', 'vva', 'wva'],
    boots: [['..wvva', '.wvvva', 'wwwvva'], ['...wva', '..wvva', '.wvva.', 'wvva..'], ['..wvva', '.wvva.', 'wvva..', '.vv...'], ['.vv.', 'wwva', 'wvvv', 'wvvv', 'wvva', '.vv.']],
    dim: { W: 'w', w: 'v', v: 'a', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 背へ落ちる長い髪 */
      q.px(q.cloth([q.x + 16.5, q.y + 14], 1.42 - t * 1.05, 11 + t * 2, 5.4, 3.6, 'wWvwWv', 'v', q.lag * 2 - 0.8, 0.22 * q.amp + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
