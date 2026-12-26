/* Sloppers art pack: heroes.js (sen, rolf, ito, baz, mike, gonzo, doga, natt, orga, toto, karo, amane, miko, shigi) */
/* === art/sen.js === */
/* 冒険者「用心棒のセン」の見た目。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  /* 頭 15段。分け目は左上。束ごとに明・中・暗を通し、光は一か所にまとめる */
  const head = [
    '.......bccccb.......',
    '....bbcpppccbcbb....',
    '...bcpyyypcbccbcb...',
    '..bcpyyppcbccbccbb..',
    '..cpyppccbcpcbccbcb.',
    '.bcppccbcppcbcccbcb.',
    '.bcpcbccppcbbcccbccb',
    '.ccpbccppcbcbbccbbcb',
    '.cpbbcppcbbcpbbccbcb',
    '.cb.tcpcttbccpcbccb.',
    '.bcKKttKKKtbcpccbcb.',
    '..bKWsstKWWtbcpcbb..',
    '...jWsstjjWttbccba..',
    '...ssssssssttbcbb...',
    '....tssssstu.bb.....'
  ];
  const faces = {
    1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
    2: ['.bcKKttKKKtbcpccbcb.', '..bKKsstKKWtbcpcbb..', '...jWsstjjWttbccba..'],
    3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
  };
  /* 立ち姿 17段 */
  const stand = [
    '.....jWWjjji........',
    '....rjjWWjjiqrWw....',
    '...wprjjiiirrqWWw...',
    '...wprriirrqraWWWw..',
    '...wprryyrrqraWWWw..',
    '...iprrryqrrqawWww..',
    '....yyyyayyyyaWWwq..',
    '...uprrpyqrrqayyyqr.',
    '....prrryqrrrqasstrq',
    '....prrryqrqrraststq',
    '....prrpyqrqrrqaarrq',
    '....yyyy.qyyyyyyyyyy',
    '.....jji..ijjj......',
    '.....iji..iijj......',
    '.....bcb..bccb......',
    '....bccb..bcpb......',
    '...bcccb.bcccpb.....'
  ];
  /* 動くときの胴。襟巻き、上着、帯、前の垂れ */
  const torso = ['..jWWjjji.', '.rjjWWjjiq', '.rprjjiiqr', '.rpriirrqr', '.rpryyrrqr', '.rprrryqrq', '.yyyyayyya', '.rrpyqrrqr', '.prryqrqrq', '.yyyy.yyyy'];
  SL.chars = SL.chars || {};
  SL.chars.sen = SL.hero({
    skirt: { len: 5, flare: 0.8, s: 'rrpyqrrqrq', hem: 'y' },
    key: SL.key('sen'), head, headX: -10, sink: 12, faces, eyeRow: 10, stand, torso, torsoX: -6, puff: 2.2,
    arm: ['WWw', 'WWw', 'Www', 'yyb'], fist: ['sst', 'sst', '.tu'], leg: ['jji', 'jji', 'ccb', 'ccb'],
    boots: [['..bccb', '.bccpb', 'bcccpb'], ['...bcb', '..bccb', '.bccb.', 'bccb..'], ['..bccb', '.bccb.', 'bccb..', '.bb...'], ['.bb.', 'bpcb', 'bccc', 'bccc', 'bcbb', '.bb.']],
    dim: { W: 'w', w: 'i', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', y: 'c', r: 'q', j: 'i' },
    back(q) {
      const t = Math.max(0, q.tail);
      /* 低く結んだ髪。根元は赤いひも、先へ行くほど遅れて揺れる */
      const x = q.x + 17, y = q.y + 12.5, a = 1.35 - t * 1.15, P = []; let X = x, Y = y;
      for (let i = 0; i < 6; i++) { P.push([X, Y, [1.6, 2.3, 2.7, 2.5, 1.9, 0.8][i]]); const g = a + 0.2 * S(i * 0.9 + 0.6) + S(q.lag - i * 0.7) * q.amp * (0.1 + t * 0.12); X += C(g) * 2.4; Y += S(g) * 2.4; }
      q.px(q.pipe(P, u => u < 0.12 ? ['r', 'r', 'q'] : (Math.floor(u * 9) % 3 === 1 ? ['p', 'c', 'b'] : ['c', 'c', 'b'])));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/rolf.js === */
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

/* === art/ito.js === */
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

/* === art/baz.js === */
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

/* === art/mike.js === */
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

/* === art/gonzo.js === */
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

/* === art/doga.js === */
/* 冒険者「荷揚げのドガ」の見た目。竜の人。目はセンの大きな目に、吊り上がるロルフの眉（目と眉の組み④）。体の寸法はほかの冒険者と同じで、竜らしさは角と太い尾で見せる。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '..W..............W....',
    '.wW.............wWv...',
    '.wWw...........wWwv...',
    '..vWwwbcccccbvWWwv....',
    '...vvwbccppccvwvvb....',
    '..bccppccpcccbccbcb...',
    '.bcppccbccpccbbccbab..',
    '.bcpcbbccbcccbcbbcab..',
    '.bccbcbccbbcbbccbcbab.',
    '..bcbbcbbcbabcbcbbcab.',
    '..KsssstKKcbabccbbcab.',
    '..aKKsKKKsstbcbbccbb..',
    '..aKWssKWWstbcbcbbab..',
    '...cWssccWsttbccbab...',
    '...ssssssssttubcbb....',
    '...tssssssttuabbb.....',
    '....utssttuu.ab.......'
  ];
  const faces = {
    1: ['..asssssssstbcbbccbb..', '..aKKssKKKstbcbcbbab..', '...ssssssssttbccbab...'],
    2: ['..aKKsKKKsstbcbbccbb..', '..aKKssKKWstbcbcbbab..', '...cWssccWsttbccbab...'],
    3: ['..asssssssstbcbbccbb..', '..asKssssKKtbcbcbbab..', '...KKssKKsstubccbab...']
  };
  const stand = ['.....tjWstWjj.......', '....tijjWsWjjsss....', '...ttijjjstjjKWsst..', '...ttijjjjtjjKssst..', '...ttijjjjjjiKssst..', '...tuijjjjjjiKsstt..', '....uiijjjjiiKsstu..', '....uyyyWWyynKWwwv..', '.....nnyyyynnKssst..', '.....wWWwwWWwvsstu..', '.....wWWwwWWwwv.....', '....wWWwv.wWWwv.....', '....wWwwv.wWWwwv....', '....wwwvv.wwwwvv....', '.....sst...ssst.....', '....ssstu..sssstu...', '...WsWstu.WsWsstu...'];
  const torso = ['..jWsWjj..', '.jjWstWjji', '.ijjstjjji', '.ijjjtjjji', '.ijjjjjjii', '.ijjjjjjii', '.yyyWWyynn', '.nyyyyynnn', '.wWWwwWWwv', '.wWW..WWwv'];
  SL.chars = SL.chars || {};
  SL.chars.doga = SL.hero({
    key: SL.key('doga'), head, headX: -10, sink: 12, faces, eyeRow: 11, stand, torso, torsoX: -6, puff: 2.5,
    arm: ['Wst', 'sst', 'stu', 'Wwv'], farArm: ['ttu', 'tuu', 'tuu', 'vvv'], fist: ['.ss.', 'ssst', 'sstt', '.tu.'], leg: ['Wwv', 'Wwv', 'wwv', 'sst'],
    boots: [['..sstu', '.ssstu', 'WsWstu'], ['...stu', '..sstu', '.WstW.', 'Wst...'], ['..sstu', '.sstu.', 'WsWu..', '.tu...'], ['.ss.', 'Wsst', 'ssst', 'Wsst', 'sstu', '.tu.']],
    dim: { W: 'w', w: 'v', s: 't', t: 'u', y: 'n' },
    back(q) {
      /* 太い尾。先を床の手前で持ち上げる */
      const t = Math.max(0, q.tail), P = []; let X = q.nx + 4, Y = q.hip; for (let i = 0; i < 8; i++) { P.push([X, Y, [3, 3, 2.8, 2.5, 2.1, 1.7, 1.2, 0.7][i]]); const g = [0.75, 0.6, 0.3, 0, -0.4, -0.8, -1.2, -1.3][i] + S(q.lag - i * 0.6) * q.amp * 0.1 - t * 0.5; X += C(g) * 2.2; Y = Math.min(-2.4, Y + S(g) * 2.2); }
      q.px(q.pipe(P, u => u > 0.86 ? ['W', 'w', 'v'] : (u * 11 | 0) % 2 ? ['s', 's', 't'] : ['s', 't', 'u']));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/natt.js === */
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

/* === art/orga.js === */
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

/* === art/toto.js === */
/* 冒険者「渡し守のトト」の見た目。カワウソの獣人。目はセンと同じ組み立て（目と眉の組み①）。毛のない丸い頭、明るい色の口もと、赤い襟巻き、根もとの太い尾。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '..bbb.......bbb.....',
    '..bacbbbbbbbbcab....',
    '..bccppppccccccbb...',
    '..bcpppppcpcccbbb...',
    '.bcpppcpcccccccbbb..',
    '.bcppcpccccpcccbbb..',
    '.bcppccccpccccbcbbb.',
    '.bcpccpcccccbcccbbb.',
    '.bccpccccccccccbbbb.',
    '.bKKKccKKKKccbccbbb.',
    '..KWWccKWWWcccccbbb.',
    '..jWWcsjjWWccccbbb..',
    '.sssKKsssscccccbbb..',
    '.ssssKssssstcccbb...',
    '..ttsssssttccbbb....'
  ];
  const faces = {
    1: ['.bcccccccccccbccbbb.', '..KKKccKKKKcccccbbb.', '..cccscccccccccbbb..'],
    2: ['.KKcccccKKKccbccbbb.', '..KKKcKKKWWcccccbbb.', '..jWWcsjjWWccccbbb..'],
    3: ['.bcccccccccccbccbbb.', '..cKcccccKKcccccbbb.', '..KKcscKKcccccccbb..']
  };
  const stand = [
    '.....rrrrrrq........',
    '....irrrrrqqjjj.....',
    '...ijjqrrqjijjjj....',
    '...ijjsqqsjijjjji...',
    '...ijjsssstjijjji...',
    '...cijsssstjiKcpc...',
    '...bijsssstjiKcpcb..',
    '...bijsssstjiKccbb..',
    '....yyyyyyyyyKccbb..',
    '....iijjjjjiiKcpcb..',
    '....ijjjijjjiiccb...',
    '....ijjjiijjji......',
    '.....jji..jjii......',
    '.....ccb..ccbb......',
    '.....cpb..cpcb......',
    '....cpcb..cpccb.....',
    '...cpccb.cpcccb.....'
  ];
  const torso = ['..rrrrrq..', '.irrrrqqij', '.ijqrrqjij', '.ijsqqsjii', '.ijssstjii', '.ijssstjii', '.yyyyyyyyy', '.ijjjjjjii', '.ijjijjjii', '..jj..jji.'];
  SL.chars = SL.chars || {};
  SL.chars.toto = SL.hero({
    key: SL.key('toto'), head, headX: -10, faces, eyeRow: 9, stand, torso, torsoX: -6, sink: 10, puff: 2.3,
    arm: ['jji', 'jji', 'pcb', 'pcb'], fist: ['pcc', 'ccb', '.ba'], leg: ['jji', 'jji', 'pcb', 'pcb'],
    boots: [['..cccb', '.cpccb', 'cccpcb'], ['...cpb', '..cccb', '.cccb.', 'cccb..'], ['..cccb', '.cccb.', 'cccb..', '.bb...'], ['.bb.', 'cpcb', 'cccc', 'cccc', 'ccbb', '.bb.']],
    dim: { W: 'w', w: 'u', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', j: 'i', r: 'q', y: 't' },
    back(q) {
      /* 根もとの太い尾。先は細くなり、床の手前で上を向く。泳ぐときの舵なので、平たく長い */
      const t = Math.max(0, q.tail), P = []; let X = q.nx + 4, Y = q.hip + 0.5; for (let i = 0; i < 8; i++) { P.push([X, Y, [3, 3, 2.8, 2.5, 2.2, 1.8, 1.4, 0.8][i]]); const g = [0.8, 0.6, 0.3, 0.05, -0.2, -0.5, -0.8, -0.9][i] + S(q.lag - i * 0.6) * q.amp * 0.12 - t * 0.5; X += C(g) * 2.2; Y = Math.min(-2.2, Y + S(g) * 2.2); }
      q.px(q.pipe(P, () => ['p', 'c', 'b']));
      /* 襟巻きの端 */
      if (!q.st) q.px(q.cloth([q.nx + 3, q.top + 1], 0.9 - t * 0.9, 6 + t * 5, 2.6, 3.4, 'rrq', 'y', q.lag * 2, 0.3 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/karo.js === */
/* 冒険者「古物商のカロ」の見た目。骨だけの体に、背の高い帽子と燕尾の上着。目は眼窩の暗がりにともる青緑の灯で、怒ると眉の骨が目へかぶさる。歯が見えるのは骨だからで、口は開けない。動きは arms.js の共通のもの */
(function (G) {
  'use strict';
  const SL = G.SL, S = Math.sin, C = Math.cos;
  const head = [
    '.....bccccccb.......',
    '.....bcpccccbb......',
    '.....bcpccccbb......',
    '.....bcpcccbbb......',
    '.....rrrrrrrqq......',
    '.....rryyrrrqq......',
    '.bcccccccccccbbbb...',
    '..abbbbbbbbbbbbaa...',
    '...sWWssssssttt.....',
    '..sWWsssssssstttu...',
    '..sWssssssssssttu...',
    '..KKKsssKKKKssttu...',
    '..KxKssKKxxKssttu...',
    '..KKKsKsKKKKsttu....',
    '...sssKssssstuu.....',
    '...KsKsKsKsKtu......',
    '...sWsWsWsWstu......',
    '....ttttttttu.......'
  ];
  const faces = {
    1: ['..ssssssssssssttu...', '..KKKsssKKKKssttu...', '..uuusKsuuuusttu....'],
    2: ['..KKssssssKKssttu...', '..KxKKsKKKxKssttu...', '..KKKsKsKKKKsttu....'],
    3: ['..KKKsssKKKKssttu...', '..KKKssKKKKKssttu...', '..uKKsKsKKKusttu....']
  };
  const stand = [
    '.....WWyWWcb........',
    '....bcWyWcbbccb.....',
    '...bccWyrcbbcccb....',
    '...bpccrrcbacpccb...',
    '...bpccrrcbacpccb...',
    '...bpccyrcbacpccb...',
    '...apccrrcbaacpcb...',
    '....pccyqcbaabccb...',
    '....pcccccbbaWWtt...',
    '....pccbccbbbKsst...',
    '....pccbbccbbKstu...',
    '...pccb.bcccbb......',
    '...ccb..abccbb......',
    '...cb.a.aabccb......',
    '.....aab..aab.......',
    '....abbc..abbc......',
    '...abbbc.abbbbc.....'
  ];
  const torso = ['..WWyWWb..', '.bcWyWcbbb', '.pccrrcbab', '.pccrrcbab', '.pccyrcbab', '.pccrrcbab', '.pccyqcbab', '.pcccccbbb', '.pccbccbbb', '.ccb.bccb.'];
  SL.chars = SL.chars || {};
  SL.chars.karo = SL.hero({
    skirt: { len: 6, flare: 0.6, s: 'pccb..bcccb', hem: 'b' },
    key: SL.key('karo'), head, headX: -10, faces, eyeRow: 11, stand, torso, torsoX: -6, sink: 9, puff: 2.2,
    arm: ['pcb', 'pcb', 'pcb', 'WWt'], fist: ['sst', 'sst', '.tu'], leg: ['cba', 'cba', 'bba', 'bba'],
    boots: [['..bbba', '.bcbba', 'bbbcba'], ['...bca', '..bbba', '.bbba.', 'bbba..'], ['..bbba', '.bbba.', 'bbba..', '.aa...'], ['.aa.', 'bcba', 'bbbb', 'bbbb', 'bbaa', '.aa.']],
    dim: { W: 't', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q', y: 'n' },
    back(q) {
      /* 燕尾。二つに割れて、膝の裏まで下がる */
      const t = Math.max(0, q.tail); if (q.st) return; for (const d of [1, 0]) q.px(q.cloth([q.nx * 0.5 + 3.4 + d * 1.6, q.hip - 1], 1.36 - t * 0.95 - d * 0.22, 8 + t * 3, 4, 3.4, d ? 'bba' : 'cbb', 'c', q.lag * 2 - d * 0.6, 0.26 + t * 0.4));
    }
  });
})(typeof window !== 'undefined' ? window : globalThis);

/* === art/amane.js === */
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

/* === art/miko.js === */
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

/* === art/shigi.js === */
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

