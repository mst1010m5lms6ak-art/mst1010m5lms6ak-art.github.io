/* 冒険者「日招きのアマネ」の見た目。背の高い神。目はセンの大きな目に、まっすぐな黒い眉（目と眉の組み①）。日の光をかたどった金の冠、床へ届く白い髪、朱の長い衣。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '....y...y...y.......',
    '....ly..ly..ny......',
    '....yly.yly.yn......',
    '...yyyyyyyyyyynn....',
    '..WWWwWWWWwWWwwvv...',
    '.WWWwWWWwWWWwWWwvv..',
    '.WWwWWWwWWWwWWwWwv..',
    '.WwWWWwWWWwvWWwWwwv.',
    '.WwWWwWWwvWwWwWwWwv.',
    '.wvWwvWwWvvWWwWwWwv.',
    '.wvKKttKKKtvWwWvWwv.',
    '..vKWsstKWWtvWwWwv..',
    '...jWsstjjWWttwWwv..',
    '...sssssssstywWwWv..',
    '....tssssstuvwWwv...'
  ];
  const faces = {
    1: ['.wvssttssstvWwWvWwv.', '..vKKsstKKKtvWwWwv..', '...ssssssssttwwWwv..'],
    2: ['.wvKKttKKKtvWwWvWwv.', '..vKKsstKKWtvWwWwv..', '...jWsstjjWWttwWwv..'],
    3: ['.wvssttssstvWwWvWwv.', '..vsKsstsKKtvWwWwv..', '...KsssKKsssttwWwv..']
  };
  const stand = ['.....ssstsst........', '....yyyyyyyyn.......', '...tylylylyynsss....', '...tryyyyynrqssst...', '...trrryrrrqKssst...', '...urrrrrrqqKsstt...', '....arrrrrqqKyyyn...', '....yylyyyynKssst...', '....ryyynrrqKsst....', '...rrrynrrrqKyyn....', '...rrrynrrrqqsst....', '...rrrynrrrrqqtt....', '..rrrrynrrrrqq......', '..rrrqynqrrrrqq.....', '..yyyy..yyyyynn.....', '....sst..sstt.......', '...ynyn..ynyyn......'];
  const torso = ['..ssstss..', '.yyyyyyyn.', '.ylylylyyn', '.ryyyyynrq', '.rrryrrrqq', '.arrrrqqaa', '.yylyyyynn', '.rryynrrqq', '.rrrynrrqq', '.rrrynrrqq'];
  SL.chars = SL.chars || {};
  SL.chars.amane = SL.hero({
    skirt: { len: 9, flare: 1.7, s: 'rrrynrrrqrq', hem: 'y' },
    key: SL.key('amane'), head, headX: -10, faces, eyeRow: 10, stand, torso, torsoX: -6, sink: 11, puff: 2.3,
    arm: ['sst', 'sst', 'yyn', 'sst'], fist: ['sst', 'sst', '.tu'], leg: ['rrq', 'sst', 'sst', 'sst'],
    boots: [['...sst', '..ssst', '.ynyyn'], ['...sst', '..ssst', '.ynyn.', 'yny...'], ['..ssst', '.ssst.', 'ynyn..', '.nn...'], ['.nn.', 'ysst', 'nsss', 'ysss', 'nstt', '.nn.']],
    dim: { W: 'w', w: 'v', s: 't', t: 'u', y: 'n', l: 'y', r: 'q', q: 'a' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 床へ届く髪。束ごとに段を付け、先を金の輪で留める */
      q.px(q.cloth([q.x + 16, q.y + 12.5], 1.42 - t * 1.0, 15 + t * 2, 5, 4.4, 'WwvWwv', 'y', q.lag * 2 - 0.8, 0.22 * q.amp + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);
