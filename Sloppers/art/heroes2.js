/* Sloppers art pack: heroes2.js (23 adventurers: 人間・機械・乗り物構成／Chapter 22 & 冒険者描き方講座 完全準拠)
   N: piko, suzu, kona | R: mika, tetsu, kippu, touma | SR: gou, neon, yuzu
   SSR: fuyu, yurika, ame | UR: shion, garo, mori | LR: sera, kagari, shio | MR: reiji, tsuki, miri, sora */
(function (G) {
  'use strict';
  const SL = G.SL, P = SL.heroPresets, S = Math.sin, C = Math.cos;
  SL.chars = SL.chars || {};

  /* === art/piko.js === 電算冷却のピコ（CRTモニター頭の点検ロボ・機械） */
  {
    const head = [
      '........y............',
      '........o............',
      '..apppppppppppppca...',
      '.apWWpppppppppcccbba.',
      '.apWppppppppccccbbba.',
      '.apcmmmmmmmmmmmccbba.',
      '.apcmWllllllllmccbba.',
      '.apcmlmmlmmlmmmccbba.',
      '.apcmxxlmxxxlmmccbba.',
      '.apcmxxlmxxxlmmccbba.',
      '.apcmllllllllmmccbba.',
      '.apcmmmmmmmmmmmccbba.',
      '.apccbbccyoyyccbbbba.',
      '..abbbbbbbbbbbbbbaa..',
      '...aaabbbbbbbbaaaa...'
    ];
    const faces = {
      1: ['.apcmlllllllllmccbba.', '.apcmmmmlmmmmmmccbba.', '.apcmllllllllmmccbba.'],
      2: ['.apcmWxWmWxxWmmccbba.', '.apcmlxxmllxxmmccbba.', '.apcmllllllllmmccbba.'],
      3: ['.apcmlllllllllmccbba.', '.apcmmxlmmlxmmmccbba.', '.apcmxlmllmxmmmccbba.']
    };
    const torso = [
      '..oyyyyyon',
      '.hhyyoyygd',
      '.hhggxxggd',
      '.hggxllggd',
      '.hgggllggd',
      '.hggggggdd',
      '.oyyyyyyon',
      '.hggggggdd',
      '.hggghggdd',
      '.dgghgggdd'
    ];
    SL.chars.piko = SL.hero({
      key: SL.key('piko'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['hgd', 'hgd', 'pcb', 'yyn'], fist: P.fist('p', 'c', 'b'), leg: ['hgd', 'hgd', 'ggd', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', h: 'g', g: 'd', x: 'l', l: 'm', y: 'o', o: 'n' },
      back(q) {
        const t = Math.max(0, q.tail), Pp = []; let X = q.nx + 4.5, Y = q.hip;
        for (let i = 0; i < 7; i++) { Pp.push([X, Y, i === 6 ? 1.6 : 1.25]); const g = [0.85, 0.5, 0.1, -0.35, -0.75, -1.0, -0.8][i] + S(q.lag - i * 0.65) * q.amp * 0.14 - t * 0.45; X += C(g) * 2.3; Y = Math.min(-2.2, Y + S(g) * 2.3); }
        q.px(q.pipe(Pp, u => u > 0.84 ? ['y', 'o', 'n'] : ['h', 'g', 'd']));
      }
    });
  }

  /* === art/suzu.js === 配線工のスズ（人間・目④ミケ・額ゴーグル＋インカム＋光ケーブル束） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpcciiiiiiiccbb..',
      '.bcpcioWWoooWWiicbb.',
      '.bcpcioooiioooiicbb.',
      '.bcpciiiiiiiiiiicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bc.tctcttbccpcbccb.',
      '.baKttssKKtcbcpcbcb.',
      '.baKKttKKKtbcpcoxbb.',
      '..bKWsstKWWtbcpcxbb.',
      '...jWsstjjWWttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bassttssstbcpcoxbb.', '..bKKsstKKKtbcpcxbb.', '...sssssssstttbccb..'],
      2: ['.baKKKtKKKtbcpcoxbb.', '..bKWsstKKWtbcpcxbb.', '...jWsstjjWWttbccb..'],
      3: ['.bassttssstbcpcoxbb.', '..bsKsstsKKtbcpcxbb.', '...KsssKKsssttbccb..']
    };
    const torso = [
      '..WWxxWW..',
      '.ljWWxxWji',
      '.lljWWWWji',
      '.lljWWojji',
      '.lljjjjjji',
      '.lljxjjjji',
      '.iiooooiii',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.suzu = SL.hero({
      key: SL.key('suzu'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('short', 'lljjjjjjii', 'x'),
      arm: ['WWw', 'WWw', 'lji', 'oox'], fist: P.fist('s', 't', 'u'), leg: ['lji', 'jji', 'WWw', 'iia'],
      boots: P.boots('l', 'j', 'i', 'K'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', x: 'l', o: 'b' },
      back(q) {
        const P1 = [[q.nx + 5.6, q.top + 1.0, 1.5], [q.nx + 7.4, q.top + 4.4, 1.5], [q.nx + 5.8, q.top + 7.6, 1.4]];
        q.px(q.pipe(P1, u => u < 0.55 ? ['W', 'x', 'j'] : ['W', 'o', 'b']));
      }
    });
  }

  /* === art/kona.js === 粉ひきのコナ（製粉職人・ふんわり白帽とエプロン、目①） */
  {
    const head = [
      '.....WWWWWWWWw......',
      '...WWWWWWWWWWWww....',
      '..WWwWWWWWWWWwwvv...',
      '..WWWWwWWWWWWWwwvv..',
      '..WWwWWWWWWWWwwwvv..',
      '...wwwwwwwwwwwvvv...',
      '..bbcppppccccbbbb...',
      '.bcppppccccbccbcbb..',
      '.bcppccbccppcbccbcb.',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppcbccbccbcb.',
      '.cb.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...jWsstjjWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...jWsstjjWttbccba..'],
      3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
    };
    const torso = [
      '..rrWWrrq.',
      '.jjrrrrqji',
      '.jjWWWWjji',
      '.jWWWWWWji',
      '.jWWWWWWji',
      '.wWWWWWWwv',
      '.WWWWWWwwv',
      '.WWWWWwwwv',
      '.WWwwWWwwv',
      '.wwwwwwvvv'
    ];
    SL.chars.kona = SL.hero({
      key: SL.key('kona'), head, headX: -10, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('mid', 'WWWWWWwwvv', 'v'),
      arm: ['jji', 'jji', 'WWw', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['WWw', 'jji', 'jji', 'ccb'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', j: 'i', r: 'q' },
      back(q) {
        const t = Math.max(0, q.tail), a = 1.38 - t * 1.05, Pp = []; let X = q.x + 16.5, Y = q.y + 14.5;
        for (let i = 0; i < 6; i++) { Pp.push([X, Y, [1.6, 2.2, 2.4, 2.1, 1.6, 0.9][i]]); const g = a + S(q.lag - i * 0.6) * q.amp * 0.1; X += C(g) * 2.1; Y += S(g) * 2.1; }
        q.px(q.pipe(Pp, u => u < 0.16 ? ['r', 'r', 'q'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/mika.js === 義手調整のミカ（人間・目①セン・スマート銀医療ルーペ＋精密クローム義手） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpcvWWWWWWvccbb..',
      '.bcpcvWxxvvxxWvccbb.',
      '.bcpcvvwwvvwwvvccbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bc.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...jWsstjjWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...jWsstjjWttbccba..'],
      3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
    };
    const torso = [
      '..WWxxWW..',
      '.WWjxxjWWv',
      '.WWWjjWWWv',
      '.WWoWWoWWv',
      '.WWWWWWWWv',
      '.WWjxxjWWv',
      '.ddooooood',
      '.WWWWWWWWv',
      '.WWWWWWWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.mika = SL.hero({
      key: SL.key('mika'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'WWWWwwWWvv', 'x'),
      arm: ['Wvd', 'xvd', 'Wvd', 'xvd'], farArm: ['WWw', 'WWw', 'wwv', 'sst'], fist: P.fist('W', 'v', 'd'), leg: ['jjd', 'jjd', 'WWw', 'WWw'],
      boots: P.boots('w', 'v', 'd', 'K'),
      dim: { W: 'w', w: 'v', v: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'd', x: 'j', o: 'd' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 15.0, q.y + 11.8], 1.38 - t * 0.9, 10 + t * 2, 3.2, 2.4, 'pcbc', 'b', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/tetsu.js === 高圧線守のテツ（人間・目②ロルフ・黄色絶縁安全ヘルメット＋爽やか前髪束＋アースパック） */
  {
    const head = [
      '.....yyyyyyoo.......',
      '...yyWWyyyyyoon.....',
      '..yyWyyyyyyyyoon....',
      '.yyWWWWWWWWWWooon...',
      '.yyrrrrrrrrrrooon...',
      '.nnnnnnnnnnnnnnnnn..',
      '..bbcccccccbbbb.....',
      '.bcccbcccbcccbbb....',
      '.bccbccbbcbccbcbb...',
      '.bcbcbbcbcbcbcbba...',
      '..bttttbttcbabcb....',
      '..KtssssKKstbccbb...',
      '..aKKsKKKWstbcbb....',
      '...jWssjjWsttcbb....',
      '...ssssssssttub.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbccbb...', '..aKKsKKKssttcbb....', '...ssssssssttcbb....'],
      2: ['..KKsssKKKstbccbb...', '..aKKsKKKWstbcbb....', '...jWssjjWsttcbb....'],
      3: ['..tsssssssstbccbb...', '..tKssssKKstbcbb....', '...KKsKKsssttcbb....']
    };
    const torso = [
      '..yyWWyy..',
      '.ljyWWylli',
      '.lljyyjlli',
      '.lljjjjjji',
      '.llyyyyjji',
      '.lljjjjjji',
      '.nnooooonn',
      '.lljjjjjji',
      '.lljyyjjji',
      '.iijjjjjii'
    ];
    SL.chars.tetsu = SL.hero({
      key: SL.key('tetsu'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.8,
      arm: ['lji', 'yyn', 'lji', 'oon'], fist: P.fist('y', 'o', 'n', 1), leg: ['lji', 'lji', 'jji', 'iii'],
      boots: P.boots('y', 'o', 'n', 'K'),
      dim: { W: 'y', y: 'o', o: 'n', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', r: 'n' },
      back(q) {
        const P1 = [[q.nx + 6.4, q.top + 1.2, 2.4], [q.nx + 6.4, q.top + 7.6, 2.4]];
        q.px(q.pipe(P1, u => u < 0.28 ? ['W', 'y', 'o'] : ['l', 'j', 'i']));
      }
    });
  }

  /* === art/kippu.js === 改札番のキップ（レトロ駅員・堂々とした制帽と精悍な目②） */
  {
    const head = [
      '......lllllllji......',
      '....llljjjjjjjjii....',
      '...ljjjjyyyjjjjjii...',
      '...ljjjjyyyjjjjjii...',
      '...ijjjjjjjjjjjjii...',
      '..ljjjjjjjjjjjjjiii..',
      '.biiiiiiiiiiiiiiibb..',
      '...bbcppppccccbbbb...',
      '..bcppppccccbccbcbb..',
      '..bcpccbccpccbccbcb..',
      '..bccbcbbcbccbccbcb..',
      '..bttttbttcbabcbcb...',
      '..KtssssKKstbccbbb...',
      '..aKKsKKKWstbcbbb....',
      '...jWssjjWsttcbb.....',
      '...ssssssssttub......',
      '....tsssssttu........'
    ];
    const faces = {
      1: ['..tsssssssstbccbbb...', '..aKKsKKKssttcbbb....', '...ssssssssttcbb.....'],
      2: ['..KKsssKKKstbccbbb...', '..aKKsKKKWstbcbbb....', '...jWssjjWsttcbb.....'],
      3: ['..tsssssssstbccbbb...', '..tKssssKKstbcbbb....', '...KKsKKsssttcbb.....']
    };
    const torso = [
      '..WWrrWW..',
      '.ljWrrWjii',
      '.lljjjjjii',
      '.ljjyjjjii',
      '.ljjjjyjii',
      '.ljjyjjjii',
      '.iirrrriii',
      '.lljjjjjii',
      '.ljjjjjjii',
      '.iijjjjiii'
    ];
    SL.chars.kippu = SL.hero({
      key: SL.key('kippu'), head, headX: -11, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['lji', 'lji', 'rri', 'WWw'], fist: P.fist('W', 'w', 'i'), leg: ['lji', 'jji', 'jji', 'iii'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'i', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', l: 'j', j: 'i', y: 'c', r: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3.5], 1.25 - t * 0.9, 7 + t * 3, 1.8, 2.4, 'ljj', 'y', q.lag * 2, 0.25 + t * 0.35));
      }
    });
  }

  /* === art/touma.js === 電波聴きのトウマ（人間・目③バズ・軽やか銀灰アシンメトリー前髪＋指向性アンテナ） */
  {
    const head = [
      '......bcppppb..y....',
      '....bbcpppppccxm....',
      '...bcpppcccppccgg...',
      '..bcppcbccppcbcgdb..',
      '.bcpcbccppcbccbgdbb.',
      '.bcpcbccppcbccbgdbb.',
      '.bcppcbcppcbccbgdbb.',
      '.bcppcbcppcbccmgdbb.',
      '.bc.tpcbtttbccxgdbb.',
      '.bctssptssstbcxgdbb.',
      '..aKKscKKKWtbcggdbb.',
      '...xWssxxWsttcggdb..',
      '...ssssssssttubbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctssptssstbcxgdbb.', '..aKKscKKKstbcggdbb.', '...ssssssssttcggdb..'],
      2: ['.bcKKspKKKstbcxgdbb.', '..aKKscKKKWtbcggdbb.', '...xWssxxWsttcggdb..'],
      3: ['.bctssptssstbcxgdbb.', '..atKscKKsstbcggdbb.', '...KKssKKssttcggdb..']
    };
    const torso = [
      '..ggxxgg..',
      '.hhgxxgghd',
      '.hhggggggd',
      '.hggxggggd',
      '.hggmggggd',
      '.hgggggggd',
      '.ddxxxxddd',
      '.hgggggggd',
      '.hggmggggd',
      '.dggggggdd'
    ];
    SL.chars.touma = SL.hero({
      key: SL.key('touma'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('long', 'hhggggggdd', 'x'),
      arm: ['hgd', 'hgd', 'ggd', 'xxm'], fist: P.fist('s', 't', 'u'), leg: ['ggd', 'ggd', 'ddd', 'ddd'],
      boots: P.boots('h', 'g', 'd', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', h: 'g', g: 'd', x: 'm', m: 'd', y: 'm' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 5.0, q.top + 2.0, 1.3], [q.nx + 7.2, q.top + 5.5, 1.3], [q.nx + 5.5, q.top + 8.5, 1.4]];
        q.px(q.pipe(P1, u => u > 0.7 ? ['W', 'x', 'm'] : ['h', 'g', 'd']));
        q.px(q.cloth([q.nx + 4.0, q.top + 1.5], 1.35 - t * 0.95, 12 + t * 3, 3.8, 5.0, 'hggdg', 'x', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/gou.js === 排煙救助のゴウ（人間・目②ロルフ・赤銀耐熱オープンメット＋鮮やか褐色顔＋2連酸素ボンベ） */
  {
    const head = [
      '.....rrrrrrqq.......',
      '...rrWWrrrrrqqq.....',
      '..rrWWrrrrrrrqqq....',
      '.rrWWWWWWWWWWqqqq...',
      '.rWwwWWwwwwWWwqqq...',
      '.rWwwwwwwwwwwwqqq...',
      '.rqqbbbbbbbbbbqqq...',
      '..bbcccccccbbbbq....',
      '.bcccbcccbccccbb....',
      '.bcbcbbcbcbccbcbb...',
      '..bttttbttcbabcb....',
      '..KtssssKKstbccb....',
      '..aKKsKKKWstbcbb....',
      '...yWssyyWsttcbb....',
      '...ssssssssttub.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbccb....', '..aKKsKKKssttcbb....', '...ssssssssttcbb....'],
      2: ['..KKsssKKKstbccb....', '..aKKsKKKWstbcbb....', '...yWssyyWsttcbb....'],
      3: ['..tsssssssstbccb....', '..tKssssKKstbcbb....', '...KKsKKsssttcbb....']
    };
    const torso = [
      '..yyWWyy..',
      '.ggyyyyggd',
      '.gggrrgggd',
      '.ggyyyyggd',
      '.ggyyyyggd',
      '.ggggggggd',
      '.qqrrrrqqq',
      '.ggyyyyggd',
      '.ggyyyyggd',
      '.dggrrgggd'
    ];
    SL.chars.gou = SL.hero({
      key: SL.key('gou'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.8,
      arm: ['ggd', 'yyo', 'yyo', 'rqq'], fist: P.fist('W', 'w', 'g', 1), leg: ['ggd', 'yyo', 'ggd', 'ggd'],
      boots: P.boots('r', 'q', 'd', 'K'),
      dim: { W: 'w', w: 'g', g: 'd', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', y: 'o', o: 'q' },
      back(q) {
        const P1 = [[q.nx + 6.4, q.top + 0.8, 2.5], [q.nx + 6.4, q.top + 7.8, 2.5]];
        q.px(q.pipe(P1, u => u < 0.28 ? ['W', 'y', 'o'] : ['W', 'r', 'q']));
        const P2 = [[q.nx + 4.4, q.top + 1.5, 1.5], [q.nx + 4.4, q.top + 7.4, 1.5]];
        q.px(q.pipe(P2, () => ['W', 'w', 'g']));
      }
    });
  }

  /* === art/neon.js === 看板吹きのネオン（ガラス細工・縁付きゴーグルと段差髪束・元気な目④） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpccggggggcccbb..',
      '.bcpcgxWWxxWWggccbb.',
      '.bcpcgxxxggxxxggcbb.',
      '.bcpcggddddddggcbcb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bc.tctcttbccpcbccb.',
      '.baKttssKKtcbcpcbcb.',
      '.baKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...jWsstjjWWttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bassttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...sssssssstttbccb..'],
      2: ['.baKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...jWsstjjWWttbccb..'],
      3: ['.bassttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKsssttbccb..']
    };
    const torso = [
      '..ggxxgg..',
      '.gggxxgggd',
      '.ggooooogd',
      '.ggooonogd',
      '.ggooooogd',
      '.ggoxooogd',
      '.nnxxxxnnn',
      '.ggooooogd',
      '.ggooooogd',
      '.ddooooood'
    ];
    SL.chars.neon = SL.hero({
      key: SL.key('neon'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('short', 'ggooooogdd', 'n'),
      arm: ['ggd', 'ggd', 'oon', 'oon'], fist: P.fist('o', 'n', 'd'), leg: ['ggd', 'ggd', 'ggd', 'ddd'],
      boots: P.boots('o', 'n', 'd', 'K'),
      dim: { W: 'x', x: 'j', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', g: 'd', o: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 5.5, q.top + 0.5, 1.5], [q.nx + 7.5, q.top + 4.5, 1.5], [q.nx + 6.0, q.top + 8.5, 1.4]];
        q.px(q.pipe(P1, u => u < 0.5 ? ['W', 'x', 'j'] : ['p', 'c', 'b']));
        q.px(q.cloth([q.x + 16.5, q.y + 13], 1.38 - t * 1.0, 9 + t * 2, 3.2, 2.4, 'pcbc', 'b', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/yuzu.js === 電池交換のユズ（人間・目④ミケ・電動ミニバイク compact 騎乗・山吹ツインお団子＋丸ゴーグル） */
  {
    const head = [
      '..yyy.........yyy...',
      '.yyWyy.......yyWyy..',
      '.yynyy.bcppb.yynyy..',
      '..nyybbcppppccyyn...',
      '...bcpppcccppcccb...',
      '..bcpciWWllWWiccbb..',
      '.bcpcilmmllmmliicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bc.tctcttbccpcbccb.',
      '.baKttssKKtcbcpcbcb.',
      '.baKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...mWsstmmWWttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bassttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...sssssssstttbccb..'],
      2: ['.baKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...mWsstmmWWttbccb..'],
      3: ['.bassttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKsssttbccb..']
    };
    const torso = [
      '..rrWWrr..',
      '.lyWrrWylm',
      '.llyWWyllm',
      '.lllllllmm',
      '.lllyyllmm',
      '.lllllllmm',
      '.nnyyyynnn',
      '.WWllllWWm',
      '.WWllllWWm',
      '.mmllllmmm'
    ];
    SL.chars.yuzu = SL.hero({
      key: SL.key('yuzu'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3, mount: SL.bikes.compact,
      arm: ['WWl', 'WWl', 'llm', 'rri'], fist: P.fist('s', 't', 'u'), leg: ['llm', 'mmi', 'WWl', 'WWl'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'l', l: 'm', m: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', r: 'b' },
      back(q) {
        const t = Math.max(0.15, q.tail);
        q.px(q.cloth([q.nx + 3.8, q.top + 1.2], 0.42 - t * 0.5, 8 + t * 5, 2.2, 3.0, 'yyrW', 'r', q.lag * 2.1, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/fuyu.js === 低温保管のフユ（人間・目③バズ・白いポンポン防寒ニット帽＋アイスブルーボブ＋液体窒素ボンベ） */
  {
    const head = [
      '.......oWWo.........',
      '.....WWWWWWww.......',
      '....WWWWWWWWww......',
      '...WWwWWWWwWWww.....',
      '..WWwWWWWWWwWWwv....',
      '..WiijWiijWiijvv....',
      '..vvwwwwwwwwvvvi....',
      '..bbcppppppcccbbb...',
      '.bcpppccccpccbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bc.tttttttbccpcbcb.',
      '.bctsssssssstbcbbcb.',
      '..aKKsKKKWsttbcbbcb.',
      '...jWssjjWsttbccbb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssssstbcbbcb.', '..aKKsKKKssttbcbbcb.', '...ssssssssttbccbb..'],
      2: ['.bcKKsssKKKstbcbbcb.', '..aKKsKKKWsttbcbbcb.', '...jWssjjWsttbccbb..'],
      3: ['.bctsssssssstbcbbcb.', '..atKssssKKstbcbbcb.', '...KKsKKsssttbccbb..']
    };
    const torso = [
      '..WWooWW..',
      '.WWoWWoWWv',
      '.WWjWWjWWv',
      '.WWjjjjWWv',
      '.WWjyyjWWv',
      '.WWWWWWWWv',
      '.iiooooiii',
      '.WWjjjjWWv',
      '.WWjjjjWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.fuyu = SL.hero({
      key: SL.key('fuyu'), head, headX: -10, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.5,
      skirt: P.skirt('mid', 'WWwwjjwwvv', 'o'),
      arm: ['WWw', 'WWw', 'jji', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('w', 'v', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'i', y: 'o' },
      back(q) {
        const P1 = [[q.nx + 6.2, q.top + 1.5, 2.2], [q.nx + 6.2, q.top + 7.4, 2.2]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'y', 'o'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/yurika.js === 滑走路番のユリカ（空路誘導員・飛ぶ鳥 sky 騎乗・元気な目④） */
  {
    const head = [
      '.....ooooooo........',
      '...ooyyWWWyyoo......',
      '..ooyyWWWWWyyor.....',
      '..oorrrrrrrrrroq....',
      '.orWWrrrrrrrrWWoq...',
      '.orjWWjjjjjjWWjoq...',
      '.oqjjjjjjjjjjjjqq...',
      '..bbcppppccccbbbb...',
      '.bcpppccccpccbccbb..',
      '.bcpcbccppcbccbccb..',
      '.baKttssKKtcbcpcbb..',
      '.baKKttKKKtbcpccbb..',
      '..bKWsstKWWtbcpcb...',
      '...jWsstjjWWttbcb...',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....'
    ];
    const faces = {
      1: ['.bassttssstbcpccbb..', '..bKKsstKKKtbcpcb...', '...sssssssstttbcb...'],
      2: ['.baKKKtKKKtbcpccbb..', '..bKWsstKKWtbcpcb...', '...jWsstjjWWttbcb...'],
      3: ['.bassttssstbcpccbb..', '..bsKsstsKKtbcpcb...', '...KsssKKsssttbcb...']
    };
    const torso = [
      '..WWWWWW..',
      '.jjWWWWjji',
      '.jjjoojjji',
      '.jjjoWjjji',
      '.jjjoojjji',
      '.jjjjjjjji',
      '.rroooooor',
      '.jjjjjjjji',
      '.jjjoojjji',
      '.iijjjjjii'
    ];
    SL.chars.yurika = SL.hero({
      key: SL.key('yurika'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4, mount: SL.birds.sky,
      arm: ['jji', 'jji', 'oor', 'WWj'], fist: P.fist('W', 'p', 'b'), leg: ['jji', 'jji', 'jji', 'iii'],
      boots: P.boots('o', 'r', 'q', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'r', r: 'q', j: 'i' },
      back(q) {
        const t = Math.max(0.25, q.tail);
        q.px(q.cloth([q.x + 15.5, q.y + 13], 0.55 - t * 0.45, 7 + t * 4, 2.8, 2.2, 'Wpcb', 'b', q.lag * 2, 0.35 + t * 0.4));
      },
      over(q) {
        const t = Math.max(0.25, q.tail);
        q.px(q.cloth([q.nx + 3.8, q.top + 1.5], 0.35 - t * 0.45, 10 + t * 5, 2.4, 3.4, 'WWoW', 'r', q.lag * 2.2, 0.42 + t * 0.45));
      }
    });
  }

  /* === art/ame.js === 飴細工のアメ（菓子職人・ひだ入り白コック帽＋束感ミント髪、目①） */
  {
    const head = [
      '....WWWWWWWWw.......',
      '...WWwWWWWwWWw......',
      '...WWwWWWWwWWw......',
      '...WWwWWWWwWWw......',
      '...wwwWWWWwwww......',
      '....rrrrrrrrrq......',
      '....rrmmmmrrrq......',
      '..bbcppppccccbbbb...',
      '.bcpppccbccppcbcbb..',
      '.bcpccbccppcbccbcb..',
      '.bcpcbccppcbccbccbb.',
      '.cb.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...oWsstooWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...oWsstooWttbccba..'],
      3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
    };
    const torso = [
      '..WWmmWW..',
      '.mmWWWWmrq',
      '.mrmWWmmrq',
      '.mrWWWWrrq',
      '.mrWWWWrrq',
      '.yyyyyyyyo',
      '.mrmWWmmrq',
      '.mrmWWmmrq',
      '.mmWWWWmrq',
      '.qqrrrrqqq'
    ];
    SL.chars.ame = SL.hero({
      key: SL.key('ame'), head, headX: -10, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'mrmWWWWmmq', 'W'),
      arm: ['WWw', 'WWw', 'mmr', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['WWw', 'WWw', 'mmr', 'rqq'],
      boots: P.boots('m', 'r', 'q', 'q'),
      dim: { W: 'w', w: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', m: 'r', r: 'q', y: 'o' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.hip - 1.5], 1.15 - t * 0.9, 7 + t * 3, 2.8, 3.6, 'rmmr', 'W', q.lag * 2, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/shion.js === 電磁結界のシオン（人型サイボーグ・目③バズ・アルミカチューシャ＋艶紫ロング＋電磁結晶翼） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpWWWWWWpccbb...',
      '..bcWxxWWWWxxWccbb..',
      '.bcppcbccppcbccbcbb.',
      '.bcppcbccppcbccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppccbccbccbb.',
      '.bc.tttttttbccpcbcb.',
      '.bctsssssssstbcpxbb.',
      '..aKKsKKKWsttbcpxbb.',
      '...xWssxxWstttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssssstbcpxbb.', '..aKKsKKKssttbcpxbb.', '...sssssssstttbccb..'],
      2: ['.bcKKsssKKKstbcpxbb.', '..aKKsKKKWsttbcpxbb.', '...xWssxxWstttbccb..'],
      3: ['.bctsssssssstbcpxbb.', '..atKssssKKstbcpxbb.', '...KKsKKssstttbccb..']
    };
    const torso = [
      '..WWxxWW..',
      '.WWpxxpWWv',
      '.WWpWWpWWv',
      '.WWppppWWv',
      '.WWpyypWWv',
      '.WWWWWWWWv',
      '.nyyyyyynn',
      '.WWppppWWv',
      '.WWppppWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.shion = SL.hero({
      key: SL.key('shion'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('long', 'WWwwppwwvv', 'x'),
      arm: ['WWw', 'WWw', 'pcb', 'xxj'], fist: P.fist('W', 'w', 'v'), leg: ['cba', 'cba', 'WWw', 'WWw'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', v: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', x: 'j', j: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.8, q.top - 1.5], -0.35 - t * 0.25, 11 + t * 2, 2.8, 4.0, 'xWpx', 'y', q.lag * 2.0, 0.2 + t * 0.3));
        q.px(q.cloth([q.x + 14.8, q.y + 12.2], 1.4 - t * 1.0, 12 + t * 2, 4.4, 3.2, 'pcbcb', 'b', q.lag * 2.0 - 0.6, 0.24 + t * 0.4));
      }
    });
  }

  /* === art/garo.js === 砂止め巡回のガロ（太陽畑保線員・ゆったり開口砂漠頭巾＋精悍な目②・scram 騎乗） */
  {
    const head = [
      '.....WWWWWWWWWw......',
      '...WWWWWWWWWWWWwv....',
      '..WWwWWWWWWWWWWwwv...',
      '..Wryyryyryyryywwv...',
      '..WwyjjWWyyjjWWyWv...',
      '..WwyjjjjyyjjjjyWv...',
      '..Wwwyyyyyyyyywwwv...',
      '..bbcppppccccbbwwv...',
      '.bcppppccbccpccbwv...',
      '.bcpcbccppcbccbcwv...',
      '..bttttbttcbacbcwv...',
      '..KtssssKKstbcbbwv...',
      '..aKKsKKKWstbcbbv....',
      '...jWssjjWsttcbwv....',
      '...ssssssssttubv.....',
      '....tsssssttu.v......'
    ];
    const faces = {
      1: ['..tsssssssstbcbbwv...', '..aKKsKKKssttcbbv....', '...ssssssssttcbwv....'],
      2: ['..KKsssKKKstbcbbwv...', '..aKKsKKKWstbcbbv....', '...jWssjjWsttcbwv....'],
      3: ['..tsssssssstbcbbwv...', '..tKssssKKstbcbbv....', '...KKsKKsssttcbwv....']
    };
    const torso = [
      '..WWvvWW..',
      '.rrrWWrrqq',
      '.rrrrrrrrq',
      '.rrryyrrqq',
      '.rrjjjjrqq',
      '.rrrrrrrrq',
      '.ccyyyyccb',
      '.rrrrrrrrq',
      '.rrrrrrrqq',
      '.bbqqqqbbb'
    ];
    SL.chars.garo = SL.hero({
      key: SL.key('garo'), head, headX: -11, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.6, mount: SL.bikes.scram,
      arm: ['rrq', 'rrq', 'WWw', 'pcb'], fist: P.fist('p', 'c', 'b'), leg: ['pcb', 'pcb', 'ccb', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q', y: 'c', j: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 16.5, q.y + 12], 0.85 - t * 0.7, 9 + t * 4, 3.6, 4.4, 'WWwvw', 'v', q.lag * 2, 0.3 + t * 0.45));
      },
      over(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3.5], 0.95 - t * 0.65, 11 + t * 4, 4.8, 6.2, 'rryrqrq', 'y', q.lag * 2, 0.25 * q.amp + t * 0.5));
      }
    });
  }

  /* === art/mori.js === 苗床番のモリ（温室ドーム植物技師・編み目付き日よけ帽と葉マント、目①） */
  {
    const head = [
      '........ll..l..........',
      '......lljjllj..........',
      '.....ljjjjjjjj.........',
      '...lljWWljjjjjii.......',
      '..ljWWjljjljjjiii......',
      '.lljljjjljjjljjiii.....',
      '.jiiiiiiiiiiiiiiiiia...',
      '..iiijjjjjjjjjjjiii....',
      '...bbcppppccccbbbb.....',
      '..bcppppccccbccbcbb....',
      '..bcpcbccppcbccbccb....',
      '..cb.tcpcttbccpcbcb....',
      '..bcKKttKKKtbcpccbb....',
      '...bKWsstKWWtbcpcb.....',
      '....jWsstjjWttbccb.....',
      '....ssssssssttbcbb.....',
      '.....tssssstu.bb.......'
    ];
    const faces = {
      1: ['..bcssttssstbcpccbb....', '...bKKsstKKKtbcpcb.....', '....ssssssssttbccb.....'],
      2: ['..bcKKKtKKKtbcpccbb....', '...bKWsstKKWtbcpcb.....', '....jWsstjjWttbccb.....'],
      3: ['..bcssttssstbcpccbb....', '...bsKsstsKKtbcpcb.....', '....KsssKKssstbccb.....']
    };
    const torso = [
      '..WWjjWW..',
      '.ljWWWWjji',
      '.lljWWjjji',
      '.lljjjjjji',
      '.lljyyjjji',
      '.lljjjjjji',
      '.nnyyyynnn',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.mori = SL.hero({
      key: SL.key('mori'), head, headX: -12, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('mid', 'lljjjjjjji', 'l'),
      arm: ['WWw', 'WWw', 'lji', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'nna', 'nna'],
      boots: P.boots('y', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.32 - t * 0.95, 11 + t * 2, 4.6, 6.2, 'ljjlji', 'y', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/sera.js === 窯番のセラ（象牙白磁肌 w と純白瞳ハイライト W を完全分離した白磁ドール美人顔、目①） */
  {
    const head = [
      '.......yoy..........',
      '.....llyoyll........',
      '....bcppppccbb......',
      '...bcpppcccppccbb...',
      '..bcppccbccppcccbb..',
      '..cppcbccppcbccbcbb.',
      '.bcppcbccppcbccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppccbccbccbb.',
      '.bcpbcppcbbcppbccbb.',
      '.cb.vwcvwwvcbcpcbcb.',
      '.bcKKvvKKKvbcpccbcb.',
      '..bKWwwvKWWvbcpcbb..',
      '...jWwwvjjWvvbccba..',
      '...wwwwwwwwvvbcbb...',
      '....vwwwwvvv.bb.....'
    ];
    const faces = {
      1: ['.bcwwvvwwwvbcpccbcb.', '..bKKwwvKKKvbcpcbb..', '...wwwwwwwwvvbccba..'],
      2: ['.bcKKKvKKKvbcpccbcb.', '..bKWwwvKKWvbcpcbb..', '...jWwwvjjWvvbccba..'],
      3: ['.bcwwvvwwwvbcpccbcb.', '..bwKwwvwKKvbcpcbb..', '...KKwwwKKwvvbccba..']
    };
    const torso = [
      '..llWWll..',
      '.ljllWWlji',
      '.bbccWWcba',
      '.bbcyyycba',
      '.bbccyccba',
      '.bbcccccba',
      '.nyyyyyynn',
      '.bbccWWcba',
      '.bbccWWcba',
      '.aabccccba'
    ];
    SL.chars.sera = SL.hero({
      key: SL.key('sera'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.6,
      skirt: P.skirt('long', 'bbccWWccba', 'l'),
      arm: ['lji', 'lji', 'pcb', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['cba', 'cba', 'lji', 'lji'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', v: 'a', p: 'c', c: 'b', b: 'a', l: 'j', j: 'i', o: 'y', y: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.32 - t * 0.95, 13 + t * 2, 5.0, 6.4, 'cpbWWbpc', 'y', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/kagari.js === 映写技師のカガリ（涼しい目③＋透け感真鍮片目ルーペ・フィルム帯） */
  {
    const head = [
      '.......bccccb.......',
      '....bbcppppccbb.....',
      '...bcpppcccppccb....',
      '..bcppccbccppccbb...',
      '..cppcbccppcbccbc...',
      '.bcppcbccppcbccbcb..',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppccbccbccbb.',
      '.bcpbcbbcbccbccbcb..',
      '.bc.ttttnyyybbpcbb..',
      '.bctssssKKKWnbpcbb..',
      '..aKKWssKKWhntpcbb..',
      '...rWssrrWyyntpcbb..',
      '...sssssssstttcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctssssstttnbpcbb..', '..aKKKssKKKyntpcbb..', '...sssssssyyntpcbb..'],
      2: ['.bcKKsssKKKWnbpcbb..', '..aKKWssKKWhntpcbb..', '...rWssrrWyyntpcbb..'],
      3: ['.bctssssstttnbpcbb..', '..atKsssKKhyntpcbb..', '...KKssKssyyntpcbb..']
    };
    const torso = [
      '..WWrrWW..',
      '.hgWWrrWgd',
      '.hghhrrggd',
      '.hghyhhggd',
      '.hghhyhggd',
      '.hghhhyggd',
      '.nyyyyyynn',
      '.hghhhhggd',
      '.hghhhhggd',
      '.dghhhhggd'
    ];
    SL.chars.kagari = SL.hero({
      key: SL.key('kagari'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.4,
      arm: ['WWg', 'WWg', 'sst', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['hgd', 'hgd', 'ggd', 'ddd'],
      boots: P.boots('h', 'g', 'd', 'K'),
      dim: { W: 'h', h: 'g', g: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', r: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4, q.top + 3], 1.15 - t * 0.9, 11 + t * 4, 2.5, 2.8, 'gWhdg', 'y', q.lag * 2.2, 0.35 + t * 0.5));
      }
    });
  }

  /* === art/shio.js === 潮目測りのシオ（銅の潜水帽＋明るい前髪束＋潮焼け精悍顔②） */
  {
    const head = [
      '.....nooyyyon.......',
      '...nnooyyyyyonn.....',
      '..noyyWyyyyyyyon....',
      '.nojjWWjjjjWWjjon...',
      '.nojjlljjjjlljjon...',
      '.nnoooooooooooonn...',
      '..bbcccccccbbbb.....',
      '.bcccbcccbccccbb....',
      '.bccbccbbcbccbcbb...',
      '.bcbcbbcbcbcbcbba...',
      '..bttttbttcbabcbb...',
      '..KtssssKKstbcbbb...',
      '..aKKsKKKWstbcbb....',
      '...jWssjjWsttcbb....',
      '...ssssssssttub.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbcbbb...', '..aKKsKKKssttcbb....', '...ssssssssttcbb....'],
      2: ['..KKsssKKKstbcbbb...', '..aKKsKKKWstbcbb....', '...jWssjjWsttcbb....'],
      3: ['..tsssssssstbcbbb...', '..tKssssKKstbcbb....', '...KKsKKsssttcbb....']
    };
    const torso = [
      '..nooyon..',
      '.ljnooynji',
      '.lljrrjjji',
      '.lljrrjjji',
      '.lljjjjjji',
      '.lljyyjjji',
      '.nnooooonn',
      '.lljrrjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.shio = SL.hero({
      key: SL.key('shio'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['lji', 'lji', 'rri', 'oon'], fist: P.fist('y', 'o', 'n', 1), leg: ['lji', 'lji', 'jji', 'oon'],
      boots: P.boots('y', 'o', 'n', 'K'),
      dim: { W: 'l', l: 'j', j: 'i', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'n', r: 'n' },
      back(q) {
        const P1 = [[q.nx + 6.5, q.top + 1.5, 2.3], [q.nx + 6.5, q.top + 8.0, 2.3]];
        q.px(q.pipe(P1, u => u < 0.2 ? ['y', 'y', 'o'] : ['y', 'o', 'n']));
      }
    });
  }

  /* === art/reiji.js === 環状試走のレイジ（広口オープンジェット兜＋爽やか蒼前髪＋精悍な目②・cafe 騎乗） */
  {
    const head = [
      '.....vWWWWWWv.......',
      '...vWWWrWWrrWWv.....',
      '..vWWWrWWWWrrWWv....',
      '.vWWWWWWWWWWrrWWv...',
      '.vWbjWWjjjjWWbwWv...',
      '.vWbbbbbbbbbbbwWv...',
      '..vWbcppppccbwWWv...',
      '.bcppppcccppcbwWv...',
      '.bcpcbccppcbccwWv...',
      '..bttttbttcbacwWv...',
      '..KtssssKKstbcwWv...',
      '..aKKsKKKWstbcwwv...',
      '...jWssjjWsttcwwv...',
      '...ssssssssttuwv....',
      '....tsssssttu.v.....'
    ];
    const faces = {
      1: ['..tsssssssstbcwWv...', '..aKKsKKKssttcwwv...', '...ssssssssttcwwv...'],
      2: ['..KKsssKKKstbcwWv...', '..aKKsKKKWstbcwwv...', '...jWssjjWsttcwwv...'],
      3: ['..tsssssssstbcwWv...', '..tKssssKKstbcwwv...', '...KKsKKsssttcwwv...']
    };
    const torso = [
      '..rrrrrr..',
      '.qrrrrrqqa',
      '.WWpWWpcba',
      '.WcpWWpcba',
      '.Wcpyypcba',
      '.WcpWWpcba',
      '.vvwwwwvvv',
      '.Wcpccpcba',
      '.Wcpccpcba',
      '.aabccccba'
    ];
    SL.chars.reiji = SL.hero({
      key: SL.key('reiji'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.6, mount: SL.bikes.cafe,
      arm: ['WWw', 'pcb', 'WWw', 'ccb'], fist: P.fist('W', 'w', 'v'), leg: ['pcb', 'cba', 'wwv', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', v: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', y: 'v', j: 'b' },
      back(q) {
        const t = Math.max(0.2, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 0.38 - t * 0.52, 12 + t * 5, 2.6, 3.6, 'rrqr', 'y', q.lag * 2.2, 0.4 + t * 0.5));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 3.5], 0.85 - t * 0.55, 9 + t * 4, 3.6, 4.4, 'WWwvv', 'r', q.lag * 2.0, 0.25 * q.amp + t * 0.45));
      }
    });
  }

  /* === art/tsuki.js === 月面測量のツキ（広口クリア宇宙兜＋艶紫前髪＋涼しい目③） */
  {
    const head = [
      '.....WWWWWWWw.......',
      '...WWWWWWWWWWww.....',
      '..WWwWWWWWWWWwwv....',
      '..WylyyyyyyyylWv....',
      '.WyllllWWlllllyWv...',
      '.Wnyyyyyyyyyyyynv...',
      '..bbcpppppcccbbWv...',
      '.bcppppcccppccbwv...',
      '.bcpcbccppcbccbwv...',
      '.bccbcbbcbccbcbwv...',
      '..btttttttbccbcwv...',
      '..tsssssssstbcbWv...',
      '..aKKsKKKWstbcbWv...',
      '...bWssbbWsttcbvv...',
      '...ssssssssttuv.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbcbWv...', '..aKKsKKKssttcbWv...', '...ssssssssttcbvv...'],
      2: ['..KKsssKKKstbcbWv...', '..aKKsKKKWstbcbWv...', '...bWssbbWsttcbvv...'],
      3: ['..tsssssssstbcbWv...', '..tKssssKKstbcbWv...', '...KKsKKsssttcbvv...']
    };
    const torso = [
      '..iiyyii..',
      '.WWWyyWWvv',
      '.WWWllWWvv',
      '.WWWWWWWvv',
      '.WWWiiWWvv',
      '.WWWyyWWvv',
      '.nnyyyynnn',
      '.WWWWWWWvv',
      '.WWWWWWWvv',
      '.vwwwwwwvv'
    ];
    SL.chars.tsuki = SL.hero({
      key: SL.key('tsuki'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['WWw', 'WWw', 'yyn', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['WWw', 'WWw', 'wwv', 'iia'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'y', y: 'n', i: 'a' },
      back(q) {
        const P1 = [[q.nx + 6.5, q.top + 1.2, 2.4], [q.nx + 6.5, q.top + 7.5, 2.4]];
        q.px(q.pipe(P1, u => u < 0.22 ? ['l', 'y', 'n'] : ['W', 'w', 'v']));
      }
    });
  }

  /* === art/miri.js === 製図番のミリ（銀髪束感クリーン化＋セン基準純白ハイライト瞳＋金コンパス光輪、目①） */
  {
    const head = [
      '......wWWWWWWw......',
      '....wwWWWWWwWWwv....',
      '...wWWwWWWWwWWwWv...',
      '..wWWwWWWwWWWWwWWv..',
      '..WylyyyyyyyyylWWv..',
      '.wWWwWWwWWWWwWWwWv..',
      '.wWwWWwWWWWwWWwWWv..',
      '.wWwWWwWWWWwWWwWWv..',
      '.wWwWWwWWwWwWWwWWv..',
      '.vw.tvtwttvvWWvWWv..',
      '.vwKKttKKKtvWWvWWv..',
      '..vKWsstKWWtvWWwWv..',
      '...jWsstjjWttvWwWv..',
      '...ssssssssttvWwv...',
      '....tssssstu.vvv....'
    ];
    const faces = {
      1: ['.vwssttssstvWWvWWv..', '..vKKsstKKKtvWWwWv..', '...ssssssssttvWwWv..'],
      2: ['.vwKKKtKKKtvWWvWWv..', '..vKWsstKKWtvWWwWv..', '...jWsstjjWttvWwWv..'],
      3: ['.vwssttssstvWWvWWv..', '..vsKsstsKKtvWWwWv..', '...KsssKKssttvWwWv..']
    };
    const torso = [
      '..WWyyWW..',
      '.bbWWWWcba',
      '.bbccWWcba',
      '.bbcpWWpba',
      '.bbcWWWWba',
      '.bbcyyycba',
      '.lyyyyyyll',
      '.WWWWccWWv',
      '.WWccWWccv',
      '.vwwwwwwvv'
    ];
    SL.chars.miri = SL.hero({
      key: SL.key('miri'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('robe', 'WWWWccWWcv', 'y'),
      arm: ['WWw', 'WWw', 'pcb', 'lly'], fist: P.fist('s', 't', 'u'), leg: ['cba', 'cba', 'WWw', 'WWw'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', l: 'y', y: 'c', x: 'j' },
      halo(q) {
        const cx = q.x + 11.0, cy = q.y + 9.0, L = [];
        for (let i = 0; i < 60; i++) {
          const a = i / 60 * Math.PI * 2;
          L.push([Math.round(cx + C(a) * 10.1), Math.round(cy + S(a) * 10.1), S(a) < 0.25 ? 'l' : 'y']);
          if (i % 10 === 0) for (const r of [11.2, 12.1]) L.push([Math.round(cx + C(a) * r), Math.round(cy + S(a) * r), i % 20 === 0 && r > 11.5 ? 'x' : r > 11.5 ? 'y' : 'l']);
        }
        q.px(L);
      },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 1.4 - t * 1.0, 15 + t * 2, 5.0, 6.4, 'WWwcvWw', 'c', q.lag * 2 - 0.6, 0.22 * q.amp + t * 0.4));
      }
    });
  }

  /* === art/sora.js === 軌道回収のソラ（人間・目①セン・軌道ホバー orbit 騎乗・金髪サイドテール＋シアンARゴーグル） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpciWWxxWWiccbb..',
      '.bcpciWxxxxxxWiicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bc.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...xWsstxxWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...xWsstxxWttbccba..'],
      3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
    };
    const torso = [
      '..WWooWW..',
      '.jjWoWjjji',
      '.jjWxxWjjj',
      '.jjWWWWjji',
      '.jjoooojji',
      '.jjjjjjjji',
      '.WWxxxxWWW',
      '.jjjjjjjji',
      '.jjWWjjjji',
      '.iijjjjjii'
    ];
    SL.chars.sora = SL.hero({
      key: SL.key('sora'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.4, mount: SL.bikes.orbit,
      arm: ['jji', 'WWw', 'ooi', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['jji', 'jji', 'WWw', 'iia'],
      boots: P.boots('o', 'j', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'b', x: 'j' },
      back(q) {
        const t = Math.max(0.15, q.tail);
        const P1 = []; let X = q.x + 15.2, Y = q.y + 10.0;
        for (let i = 0; i < 6; i++) { P1.push([X, Y, [1.6, 2.2, 2.5, 2.3, 1.8, 1.0][i]]); const g = 0.65 - t * 0.6 + S(q.lag - i * 0.7) * 0.14; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(P1, u => u < 0.16 ? ['W', 'x', 'j'] : ['p', 'c', 'b']));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 3.0], 0.85 - t * 0.5, 8 + t * 4, 3.4, 4.2, 'jjiWW', 'o', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
