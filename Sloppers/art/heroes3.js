/* Sloppers art pack: heroes3.js (28 adventurers: 追加実装パック／人間24・機械4・騎乗3／冒険者描き方講座 完全準拠)
   N: kenji, gen, mako, hana | R: nana, daiki, taka, keiko | SR: riko, akira, jinta, saburo
   SSR: chika, shin, nagisa, yukino | UR: kuroda, saya, ren, komachi
   LR: raito, noa, raiden, takeo | MR: hayato, rin, zero, kaede */
(function (G) {
  'use strict';
  const SL = G.SL, P = SL.heroPresets, S = Math.sin, C = Math.cos;
  SL.chars = SL.chars || {};
  /* === art/kenji.js === 端末修理のケンジ（人間・目②ロルフ・後ろ被り赤白ツートンキャップ＋爽やか前髪束） */
  {
    const head = [
      '.....WWrrrqq........',
      '...WWWWrrrrqqq......',
      '..WWWWWrrrrrqqq.....',
      '..WWxWWrrrrrqqqq....',
      '..rrrrrrrqrrqqqqqqq.',
      '..qqqqqqqqqqqqqqqqq.',
      '..bbcccccccbbbb.....',
      '.bcccbcccbccccbb....',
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
      '..WWrrWW..',
      '.WwWWrrWwv',
      '.WWwwxxwwv',
      '.WWwwwwwwv',
      '.WWwrrwwwv',
      '.WWwwwwwwv',
      '.ccxccccc.',
      '.jjjjjjjji',
      '.jjjjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.kenji = SL.hero({
      key: SL.key('kenji'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['WWw', 'wwv', 'wwv', 'rqq'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'jji', 'iii'],
      boots: P.boots('r', 'q', 'a', 'K'),
      dim: { W: 'w', w: 'v', v: 'a', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', j: 'i', x: 'j' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.2, q.top + 1.0, 2.3], [q.nx + 6.2, q.top + 7.5, 2.3]];
        q.px(q.pipe(P1, u => u < 0.35 ? ['W', 'x', 'j'] : ['W', 'w', 'v']));
        q.px(q.cloth([q.nx + 4.2, q.top + 2.0], 1.25 - t * 0.9, 8 + t * 3, 2.0, 2.6, 'rqW', 'x', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/riko.js === ホロ看板のリコ（人間・目④ミケ・黄ヘッドホン＋シアンツインテール） */
  {
    const head = [
      '......yyyyyyn.......',
      '....yyWWyyyyynn.....',
      '...yycpppppccyn.....',
      '..yccppcccppccyn....',
      '.yycpccppccppccyy...',
      '.yWcpcbccppcbccWy...',
      '.yWcpcbccppcbccWy...',
      '.yydpcbcppccbcddyn..',
      '.nndppcbcppcbcdbb...',
      '..bcpcbccppcbccbcbb.',
      '..bc.tctcttbccpcbcb.',
      '..baKttssKKtcbcpcbb.',
      '..baKKttKKKtbcpccbb.',
      '...bKWsstKWWtbcpcb..',
      '....rWssttrWWttbcb..',
      '....ssssssssttbcbb..',
      '.....tsssssttu.bb...'
    ];
    const faces = {
      1: ['..bassttssstbcpccbb.', '...bKKsstKKKtbcpcb..', '....sssssssstttbcb..'],
      2: ['..baKKKtKKKtbcpccbb.', '...bKWsstKKWtbcpcb..', '....rWssttrWWttbcb..'],
      3: ['..bassttssstbcpccbb.', '...bsKsstsKKtbcpcb..', '....KsssKKsssttbcb..']
    };
    const torso = [
      '..yyrrry..',
      '.WWyyrryWv',
      '.WWWWWWWWv',
      '.WWWppWWWv',
      '.WWWrrWWWv',
      '.WWWWWWWWv',
      '.ddyyyyddd',
      '.ddWWWWWdd',
      '.ddWWWWWdd',
      '.ddddwwddd'
    ];
    SL.chars.riko = SL.hero({
      key: SL.key('riko'), head, headX: -10, eyeRow: 12, faces, torso, torsoX: -6, puff: 2.5,
      skirt: P.skirt('short', 'ddWWddWWdd', 'r'),
      arm: ['WWw', 'WWw', 'WWw', 'yyv'], fist: P.fist('s', 't', 'u'), leg: ['ddv', 'ddv', 'WWw', 'WWw'],
      boots: P.boots('W', 'y', 'd', 'K'),
      dim: { W: 'w', w: 'v', v: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', r: 'a', d: 'K' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = []; let X = q.x + 15.6, Y = q.y + 11.2;
        for (let i = 0; i < 5; i++) { P1.push([X, Y, [1.9, 2.3, 2.4, 2.0, 1.2][i]]); const g = 1.25 - t * 0.9 + S(q.lag - i * 0.7) * 0.14; X += C(g) * 2.3; Y = Math.min(-2.5, Y + S(g) * 2.3); }
        q.px(q.pipe(P1, u => u < 0.2 ? ['W', 'r', 'd'] : ['p', 'c', 'b']));
        q.px(q.cloth([q.nx + 3.5, q.top + 2], 1.45 - t * 0.95, 10 + t * 3, 2.4, 3.4, 'pcrW', 'y', q.lag * 2.2, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/gen.js === 屋台煮込みのゲン（人間・目②ロルフ・LED電子鉢巻＋耐熱前掛け） */
  {
    const head = [
      '......bcppcb........',
      '....bbcppppccbb.....',
      '...bcppcccppccbb....',
      '..bcpcbccppcbccbb...',
      '..Wjjjjjjjjjjjji....',
      '..Wjjoojoojoojji....',
      '..wiiiiiiiiiiiii....',
      '..bcpcbccppcbccbb...',
      '..bccbcbbcbccbcbb...',
      '..bcbbcbcbcbcbcbba..',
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
      '..WWooWW..',
      '.WWjoojWWw',
      '.WWjjjjWWw',
      '.WjjWWjjWw',
      '.WjjrrjjWw',
      '.WjjjjjjWw',
      '.nnnooonnn',
      '.WjjjjjjWw',
      '.WjjWWjjWw',
      '.ijjjjjjji'
    ];
    SL.chars.gen = SL.hero({
      key: SL.key('gen'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.7,
      skirt: P.skirt('mid', 'ijjjWWjjji', 'o'),
      arm: ['WWw', 'WWw', 'sst', 'sst'], fist: P.fist('s', 't', 'u', 1), leg: ['jji', 'jji', 'jji', 'WWw'],
      boots: P.boots('o', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'n', r: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.0, q.top + 1.5, 2.2], [q.nx + 6.0, q.top + 7.2, 2.2]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'o', 'n'] : ['p', 'c', 'b']));
        q.px(q.cloth([q.x + 16.5, q.y + 6.5], 0.65 - t * 0.5, 6 + t * 4, 1.8, 2.2, 'Wji', 'o', q.lag * 2.1, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/nana.js === カセット復元のナナ（人間・目①セン・ふっくらリボンお団子＋鮮明丸眼鏡） */
  {
    const head = [
      '......bbcppbb.......',
      '.....bcpppppbb......',
      '.....bcppppccb......',
      '....yyyyWWyyyyy.....',
      '..bbbcpppppccbbbb...',
      '.bbcpciWWxxWWiccbb..',
      '.bcpciWxxiiWxxiicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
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
      '..WWyyWW..',
      '.WWlyylWWw',
      '.WWllllWWw',
      '.WljjjjlWw',
      '.WljxxjlWw',
      '.WljjjjlWw',
      '.yyyyyyyyy',
      '.WljjjjlWw',
      '.WljjjjlWw',
      '.iijjjjjii'
    ];
    SL.chars.nana = SL.hero({
      key: SL.key('nana'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.5,
      skirt: P.skirt('mid', 'lljjjjjjji', 'y'),
      arm: ['WWw', 'WWw', 'wwc', 'wwc'], fist: P.fist('s', 't', 'u'), leg: ['lji', 'jji', 'WWw', 'ccb'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'b', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'c', x: 'j' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.2, q.top + 1.8], 1.25 - t * 0.9, 13 + t * 4, 3.4, 4.4, 'bcybx', 'y', q.lag * 2.1, 0.3 + t * 0.45));
      }
    });
  }

  /* === art/mako.js === 自販機直しのマコ（人間・目①セン・赤白ツートンキャップ＋赤茶ポニーテール） */
  {
    const head = [
      '......WWrrrrr.......',
      '....WWWWrrrrrrr.....',
      '...WWWWWrrrrrrrb....',
      '..WWyWWWrrrrrrrrb...',
      '..WWWWWWrrrrrrrrb...',
      '.rrrrrrrriiiiiiii...',
      '..bbcppppcccbbbbb...',
      '.bcpppccccpccbccbb..',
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
      '..WWrrWW..',
      '.llWrrWlli',
      '.lljWWjlli',
      '.lljjjjjji',
      '.lljyyjjji',
      '.lljjjjjji',
      '.iirrrriii',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.mako = SL.hero({
      key: SL.key('mako'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4,
      arm: ['lji', 'lji', 'WWw', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['lji', 'lji', 'jji', 'iii'],
      boots: P.boots('r', 'b', 'i', 'K'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', r: 'b', y: 'c' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = []; let X = q.x + 15.6, Y = q.y + 9.2;
        for (let i = 0; i < 6; i++) { P1.push([X, Y, [1.5, 2.2, 2.5, 2.2, 1.7, 0.9][i]]); const g = 1.25 - t * 1.0 + S(q.lag - i * 0.7) * 0.14; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(P1, u => u < 0.14 ? ['W', 'r', 'b'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/kuroda.js === 光織りのクロダ（人間・目③バズ・深藍艶オールバック＋透け感デジタルルーペ） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcppcbccppcbccbb..',
      '.bcpcbccppcbccbcbb..',
      '.bccbccppccbccbcbb..',
      '.bcpbcbbppcbccbcbb..',
      '.bccbcbbcbccbccbcb..',
      '.bc.tttttttbccpcbb..',
      '.bctssssnyyybbpcbb..',
      '..tsssssKKKWnbpcbb..',
      '..aKKWssKKWxntpcbb..',
      '...xWssxxWyyntpcbb..',
      '...sssssssstttcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['..tsssssstttnbpcbb..', '..aKKKssKKKyntpcbb..', '...sssssssyyntpcbb..'],
      2: ['..KKssssKKKWnbpcbb..', '..aKKWssKKWxntpcbb..', '...xWssxxWyyntpcbb..'],
      3: ['..tsssssstttnbpcbb..', '..atKsssKKxyntpcbb..', '...KKssKssyyntpcbb..']
    };
    const torso = [
      '..ggxxgg..',
      '.ggpxxpggd',
      '.ggpppxggd',
      '.ggppyxggd',
      '.ggpppxggd',
      '.ggppppggd',
      '.nyyyyyynn',
      '.ggpppxggd',
      '.ggppppggd',
      '.dgpppxggd'
    ];
    SL.chars.kuroda = SL.hero({
      key: SL.key('kuroda'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.5,
      skirt: P.skirt('long', 'ggppxggppd', 'x'),
      arm: ['pcb', 'pcb', 'ggd', 'xxj'], fist: P.fist('s', 't', 'u'), leg: ['ggd', 'ggd', 'ggd', 'ddd'],
      boots: P.boots('y', 'n', 'd', 'K'),
      dim: { W: 'x', x: 'j', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', g: 'd', y: 'n', j: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2.0], 1.32 - t * 0.95, 12 + t * 3, 4.2, 5.6, 'gppxjg', 'x', q.lag * 2.0, 0.25 + t * 0.45));
      }
    });
  }

  /* === art/chika.js === 立体広告のチカ（人間・目④ミケ・桃ボブ＋透過ARサンバイザー） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpcbccppcbccbc...',
      '.bcpcbccppcbccbcbb..',
      '.Wxxxxllxxxxllxxib..',
      '.xWllxxxxxxxxllxib..',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bc.tctcttbccpcbccb.',
      '.baKttssKKtcbcpcbcb.',
      '.baKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...lWsstllWWttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bassttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...sssssssstttbccb..'],
      2: ['.baKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...lWsstllWWttbccb..'],
      3: ['.bassttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKsssttbccb..']
    };
    const torso = [
      '..yyxxxy..',
      '.yyjxxjyyi',
      '.yyyWWyyyi',
      '.yyyyyyyyi',
      '.yyjxxjyyi',
      '.yyyyyyyyi',
      '.iijjjjjii',
      '.iijxxjjii',
      '.iijjjjjii',
      '.iiiiiiiii'
    ];
    SL.chars.chika = SL.hero({
      key: SL.key('chika'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('short', 'iijjxxjjii', 'y'),
      arm: ['yyn', 'yyn', 'jji', 'xxl'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWx', 'WWx'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'x', x: 'l', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', j: 'i', l: 'j' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.8, q.top + 0.5], 0.55 - t * 0.6, 11 + t * 4, 3.6, 4.8, 'xWxlx', 'y', q.lag * 2.2, 0.28 + t * 0.4));
        q.px(q.cloth([q.nx + 4.5, q.top + 3.5], 1.35 - t * 0.9, 9 + t * 3, 2.8, 3.8, 'yynji', 'x', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/hayato.js === 急行宅配のハヤト（人間・目④ミケ・ホバーバイク cyber 騎乗・広口オープンサイバーメット） */
  {
    const head = [
      '.....vWWWWWWv.......',
      '...vWWWoWWooWWv.....',
      '..vWWWoWWWWooWWv....',
      '.vWWWWWWWWWWooWWv...',
      '.vWixWWxxxxWWiwWv...',
      '.vWiiiiiiiiiiiwWv...',
      '..vWbcppppccbwWWv...',
      '.bcppppcccppcbwWv...',
      '.bcpcbccppcbccwWv...',
      '.bc.tctcttbcpcwWv...',
      '.baKttssKKtcbcwWv...',
      '.baKKttKKKtbcpwWv...',
      '..bKWsstKWWtbcwwv...',
      '...jWsstjjWWtcwwv...',
      '...ssssssssttuwv....',
      '....tsssssttu.v.....'
    ];
    const faces = {
      1: ['.bassttssstbcpwWv...', '..bKKsstKKKtbcwwv...', '...ssssssssttcwwv...'],
      2: ['.baKKKtKKKtbcpwWv...', '..bKWsstKKWtbcwwv...', '...jWsstjjWWtcwwv...'],
      3: ['.bassttssstbcpwWv...', '..bsKsstsKKtbcwwv...', '...KsssKKssstcwwv...']
    };
    const torso = [
      '..oooooo..',
      '.ioooooiij',
      '.WWxWWxWWv',
      '.WWjWWjWWv',
      '.WWjojjWWv',
      '.WWjWWjWWv',
      '.iixxxxiii',
      '.WWjWWjWWv',
      '.WWjWWjWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.hayato = SL.hero({
      key: SL.key('hayato'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.5, mount: SL.bikes.cyber,
      arm: ['WWw', 'jji', 'WWw', 'ooi'], fist: P.fist('W', 'w', 'v'), leg: ['jji', 'jji', 'wwv', 'iia'],
      boots: P.boots('o', 'j', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'b', x: 'j' },
      back(q) {
        const t = Math.max(0.2, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 0.35 - t * 0.5, 13 + t * 5, 2.5, 3.6, 'oWxo', 'x', q.lag * 2.2, 0.4 + t * 0.5));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 3.5], 0.85 - t * 0.5, 8 + t * 4, 3.4, 4.2, 'WWwvv', 'o', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/saya.js === ドローン管制のサヤ（人間・目③バズ・斜め被り通信アンテナベレー＋金帯＋片側インカム） */
  {
    const head = [
      '...............x....',
      '.....yyyyyy...jx....',
      '...yyWWWWyyy..ii....',
      '..yyyyWWyyyyyiii....',
      '.iiyyyyyyyyyyyii....',
      '..iiiiiiiiiiiiii....',
      '..bbcppppppcccbbb...',
      '.bcpppccccpccbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bc.tttttttbccpcbcb.',
      '.bctsssssssstbcxybb.',
      '..aKKsKKKWsttbcxybb.',
      '...xWssxxWsttbccbb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssssstbcxybb.', '..aKKsKKKssttbcxybb.', '...ssssssssttbccbb..'],
      2: ['.bcKKsssKKKstbcxybb.', '..aKKsKKKWsttbcxybb.', '...xWssxxWsttbccbb..'],
      3: ['.bctsssssssstbcxybb.', '..atKssssKKstbcxybb.', '...KKsKKsssttbccbb..']
    };
    const torso = [
      '..WWxxWW..',
      '.ljWxxWlli',
      '.lljWWjlli',
      '.lljyyjlli',
      '.lljjjjjji',
      '.lljxxjjji',
      '.nyyyyyynn',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.saya = SL.hero({
      key: SL.key('saya'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'lljjjjjjii', 'y'),
      arm: ['lji', 'lji', 'yyn', 'WWp'], fist: P.fist('W', 'p', 'c'), leg: ['lji', 'jji', 'jji', 'iii'],
      boots: P.boots('l', 'j', 'i', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'n', x: 'l' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.8], 1.32 - t * 0.95, 11 + t * 3, 3.8, 5.2, 'ljjiil', 'x', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/rin.js === 軌道係のリン（人間・目①セン・銀髪ロング＋コバルト軌道制帽） */
  {
    const head = [
      '......llllllji......',
      '....llljjjjjjjii....',
      '...ljjjjyyyjjjjii...',
      '...ljjjjyyyjjjjii...',
      '..ijjjjjjjjjjjjii...',
      '.biiiiiiiiiiiiiiib..',
      '..bbcppppppcccbbb...',
      '.bcpppccccpccbccbb..',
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
      '..jjyyjj..',
      '.WWjyyjWWw',
      '.WWWjjWWWw',
      '.WWyWWyWWw',
      '.WWWWWWWWw',
      '.WWyWWyWWw',
      '.nyyyyyynn',
      '.WWjjjjWWw',
      '.WWjjjjWWw',
      '.wwjjjjwww'
    ];
    SL.chars.rin = SL.hero({
      key: SL.key('rin'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'WWwwjjwwWW', 'y'),
      arm: ['WWw', 'WWw', 'lji', 'yyn'], fist: P.fist('W', 'w', 'c'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('l', 'j', 'i', 'K'),
      dim: { W: 'w', w: 'c', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 15.5, q.y + 13.0], 1.4 - t * 1.0, 12 + t * 2, 4.6, 3.4, 'pcpcb', 'c', q.lag * 2.0 - 0.6, 0.24 + t * 0.4));
      }
    });
  }

  /* === art/jinta.js === 磁力軌道保線のジンタ（人間・目②ロルフ・scram 騎乗・緑バンダナ＋爽やか前髪） */
  {
    const head = [
      '......bcppcb........',
      '....bbcppppccbb.....',
      '...bcppcccppccbb....',
      '..lljjjjjjjjjjii....',
      '.lljjWWjjjjWWjjii...',
      '.lljjyyjjjjyyjjii...',
      '..iiiiiiiiiiiiii....',
      '..bcppcbccppcbcb....',
      '..bcpcbccppcbccbb...',
      '..bccbcbbcbccbcba...',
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
      '..ooWWoo..',
      '.ljoWWojli',
      '.lljooolli',
      '.lljjjjjji',
      '.llyyyyjji',
      '.lljjjjjji',
      '.nnooooonn',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.jinta = SL.hero({
      key: SL.key('jinta'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.5, mount: SL.bikes.scram,
      arm: ['lji', 'lji', 'oon', 'oon'], fist: P.fist('o', 'n', 'a'), leg: ['lji', 'jji', 'jji', 'iii'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'y', y: 'o', o: 'n', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i' },
      back(q) {
        const t = Math.max(0.15, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 0.45 - t * 0.5, 10 + t * 4, 2.4, 3.2, 'looj', 'y', q.lag * 2.1, 0.35 + t * 0.45));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.2, q.top + 3.5], 0.85 - t * 0.5, 9 + t * 3, 3.4, 4.4, 'lljji', 'o', q.lag * 2.0, 0.24 + t * 0.4));
      }
    });
  }

  /* === art/akira.js === 料金所守のアキラ（人間・目②ロルフ・旧式管理帽＋赤い反射タスキ） */
  {
    const head = [
      '......lllljji.......',
      '....llljjjjjjii.....',
      '...ljjyyyyyjjjii....',
      '...ljjjyWyjjjjii....',
      '..ijjjjjjjjjjjii....',
      '.biiiiiiiiiiiiiiib..',
      '..bbcppppcccbbbbb...',
      '.bcpppccccpccbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bccbcbbcbccbccbb...',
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
      '..WWrrWW..',
      '.ljrrWWjli',
      '.lljrrjlli',
      '.lljjrrjji',
      '.lljjjrrji',
      '.lljjjjrri',
      '.qqrrrrqqq',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.akira = SL.hero({
      key: SL.key('akira'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.7,
      arm: ['lji', 'lji', 'rqq', 'WWp'], fist: P.fist('W', 'p', 'c'), leg: ['lji', 'jji', 'jji', 'iii'],
      boots: P.boots('c', 'b', 'a', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', r: 'q', y: 'c' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.4, q.top + 0.8, 2.3], [q.nx + 6.4, q.top + 7.6, 2.3]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'r', 'q'] : ['l', 'j', 'i']));
        q.px(q.cloth([q.nx + 4.0, q.top + 2.5], 1.25 - t * 0.9, 8 + t * 3, 2.0, 2.6, 'lji', 'y', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/shin.js === 電脳薬剤のシン（人間・目③バズ・明瞭銀フレーム眼鏡＋薄ミント調剤白衣） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcppcbccppcbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bccbcbbcbccbccbcbb.',
      '.bc.tttttttbccpcbcb.',
      '.bctsssssssstbcbbcb.',
      '..aKKwKKKWsttbcbbcb.',
      '...xWssmmWwtbbccbb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssssstbcbbcb.', '..aKKwKKKssttbcbbcb.', '...ssssssssstbccbb..'],
      2: ['.bcKKsssKKKstbcbbcb.', '..aKKwKKKWsttbcbbcb.', '...xWssmmWwtbbccbb..'],
      3: ['.bctsssssssstbcbbcb.', '..atKwssKKsstbcbbcb.', '...KKsKKsssttbccbb..']
    };
    const torso = [
      '..WWrrWW..',
      '.WWmrrWWwv',
      '.WWmxxmWWv',
      '.WWmmmmWWv',
      '.WWWWWWWWv',
      '.WWmxxmWWv',
      '.ddmmmmddd',
      '.WWWWWWWWv',
      '.WWmmmmWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.shin = SL.hero({
      key: SL.key('shin'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('long', 'WWwwWWwwvv', 'x'),
      arm: ['WWw', 'WWw', 'wwv', 'mmv'], fist: P.fist('s', 't', 'u'), leg: ['ddv', 'ddv', 'ddv', 'ddd'],
      boots: P.boots('w', 'v', 'd', 'K'),
      dim: { W: 'w', w: 'v', v: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', m: 'd', x: 'm', r: 'd' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.0, q.top + 1.2, 2.0], [q.nx + 6.4, q.top + 7.4, 2.0]];
        q.px(q.pipe(P1, u => u < 0.55 ? ['W', 'x', 'm'] : ['W', 'w', 'v']));
        q.px(q.cloth([q.nx + 4.0, q.top + 2.0], 1.35 - t * 0.9, 11 + t * 3, 3.6, 4.8, 'WWwvW', 'm', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/raito.js === 光学迷彩のライト（人間・目④ミケ・ふっくら広口テックフード＋白金メッシュ） */
  {
    const head = [
      '.....llllljjii......',
      '...llljjjjjjjjii....',
      '..lljjjjxxjjjjjii...',
      '..ljjbbcppppccjjii..',
      '.ljjbcpppcccppcjjii.',
      '.ljbcpcbccppcbccjii.',
      '.ljbcpcbccppcbccjii.',
      '.ljbcpcbccppcbccjii.',
      '.lbc.tctcttbcpccji..',
      '.lbaKttssKKtcbccji..',
      '.lbaKKttKKKtbcpcji..',
      '..bKWsstKWWtbcpcji..',
      '...xWsstxxWWtbccji..',
      '...ssssssssttbcbi...',
      '....tsssssttu.ii....'
    ];
    const faces = {
      1: ['.lbassttssstbcpcji..', '..bKKsstKKKtbcpcji..', '...ssssssssttbccji..'],
      2: ['.lbaKKKtKKKtbcpcji..', '..bKWsstKKWtbcpcji..', '...xWsstxxWWtbccji..'],
      3: ['.lbassttssstbcpcji..', '..bsKsstsKKtbcpcji..', '...KsssKKssstbccji..']
    };
    const torso = [
      '..ddxxdd..',
      '.ljdxxdjli',
      '.lljgdjlli',
      '.lljgxjjji',
      '.lljjgdjji',
      '.lljjjjjji',
      '.ddxxxxddd',
      '.lljgjjjji',
      '.lljjgdjji',
      '.iijjjjjii'
    ];
    SL.chars.raito = SL.hero({
      key: SL.key('raito'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.4,
      arm: ['lji', 'ggd', 'lji', 'xxj'], fist: P.fist('s', 't', 'u'), leg: ['ggd', 'ggd', 'ddd', 'iia'],
      boots: P.boots('l', 'j', 'd', 'K'),
      dim: { W: 'x', x: 'l', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', g: 'd' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.4], 1.3 - t * 0.95, 12 + t * 4, 4.6, 6.2, 'ljgdjl', 'x', q.lag * 2.1, 0.3 + t * 0.45));
      }
    });
  }

  /* === art/keiko.js === 水槽管理のケイコ（人間・目①セン・防水ゴーグル＋栗ポニーテール＋エアポンプ管） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpciiiiiiiiccbb..',
      '.bcpciWWllllWWiicbb.',
      '.bcpciljjlljjliicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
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
      '..WWyyWW..',
      '.WWyWWyWWl',
      '.WWyyyyWWl',
      '.WWyrrWWyl',
      '.yyyyyyyyn',
      '.yyyyyyyyn',
      '.iilllliii',
      '.yyyyyyyyn',
      '.yyyyyyyyn',
      '.nnyyyyynn'
    ];
    SL.chars.keiko = SL.hero({
      key: SL.key('keiko'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['WWl', 'WWl', 'lji', 'rri'], fist: P.fist('s', 't', 'u'), leg: ['yyn', 'yyn', 'lji', 'lji'],
      boots: P.boots('l', 'j', 'i', 'K'),
      dim: { W: 'l', l: 'j', j: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', r: 'b' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.0, q.top + 1.5, 2.2], [q.nx + 6.4, q.top + 7.5, 2.2]];
        q.px(q.pipe(P1, u => u < 0.3 ? ['W', 'r', 'n'] : ['l', 'j', 'i']));
        q.px(q.cloth([q.x + 15.0, q.y + 11.0], 1.25 - t * 0.9, 9 + t * 3, 3.0, 2.4, 'pcbc', 'b', q.lag * 2.1, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/zero.js === 記憶司書のゼロ（人型アンドロイド・目③バズ・白銀ショート＋六角データ光輪） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcppcbccppcbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpbcbbppcbccbccbb.',
      '.bccbcbbcbccbccbcbb.',
      '.bc.tttttttbccpcbcb.',
      '.bctsssssssstbcxybb.',
      '..aKKsKKKWsttbcxybb.',
      '...xWssxxWsttbccbb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssssstbcxybb.', '..aKKsKKKssttbcxybb.', '...ssssssssttbccbb..'],
      2: ['.bcKKsssKKKstbcxybb.', '..aKKsKKKWsttbcxybb.', '...xWssxxWsttbccbb..'],
      3: ['.bctsssssssstbcxybb.', '..atKssssKKstbcxybb.', '...KKsKKsssttbccbb..']
    };
    const torso = [
      '..WWyyWW..',
      '.ljWyyWlli',
      '.lljWWjlli',
      '.lljxxjlli',
      '.lljjjjjji',
      '.lljyyjjji',
      '.nyyyyyynn',
      '.lljWWjjji',
      '.lljWWjjji',
      '.iijjjjjii'
    ];
    SL.chars.zero = SL.hero({
      key: SL.key('zero'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('robe', 'lljjWWjjii', 'y'),
      arm: ['lji', 'lji', 'WWp', 'yyn'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWp', 'WWp'],
      boots: P.boots('l', 'j', 'i', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'n', x: 'l' },
      halo(q) {
        const cx = q.x + 13.5, cy = q.y + 6.5, r = 9.8, L = [];
        const V = [];
        for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 - Math.PI / 6; V.push([cx + C(a) * r, cy + S(a) * r]); }
        for (let i = 0; i < 6; i++) {
          const p0 = V[i], p1 = V[(i + 1) % 6];
          for (let s = 0; s <= 12; s++) {
            const u = s / 12;
            const px = Math.round(p0[0] + (p1[0] - p0[0]) * u), py = Math.round(p0[1] + (p1[1] - p0[1]) * u);
            if (px < q.x + 2) continue;
            L.push([px, py, s <= 1 || s >= 11 ? 'x' : py < cy ? 'W' : 'y']);
          }
        }
        q.px(L);
      },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 1.38 - t * 0.95, 13 + t * 2, 4.4, 5.8, 'WWpljW', 'y', q.lag * 2.0 - 0.5, 0.22 + t * 0.4));
      }
    });
  }

  /* === art/hana.js === 音響測定のハナ（人間・目①セン・赤白モニターヘッドホン＋クリーン茶ボブ） */
  {
    const head = [
      '......rrrrrq........',
      '....rrWWrrrrqq......',
      '...rrcppppccrq......',
      '..rccpcccppccrq.....',
      '.rrcppcbccppcbcrq...',
      '.rWcppcbccppcbcrW...',
      '.rWcpcbccppcbccrW...',
      '.rqcpcbccppcbccrq...',
      '.qqbcpcbccppcbcqbb..',
      '..bcppcbccppcbccbc..',
      '..bc.tcpcttbccpcbc..',
      '..bcKKttKKKtbcpccb..',
      '...bKWsstKWWtbcpcb..',
      '....mWsstmmWttbccb..',
      '....ssssssssttbcbb..',
      '.....tssssstu.bb....'
    ];
    const faces = {
      1: ['..bcssttssstbcpccb..', '...bKKsstKKKtbcpcb..', '....ssssssssttbccb..'],
      2: ['..bcKKKtKKKtbcpccb..', '...bKWsstKKWtbcpcb..', '....mWsstmmWttbccb..'],
      3: ['..bcssttssstbcpccb..', '...bsKsstsKKtbcpcb..', '....KsssKKssttbccb..']
    };
    const torso = [
      '..llmmll..',
      '.WWlmmlWWv',
      '.WWwllwWWv',
      '.WWwwwwWWv',
      '.WWwrrwWWv',
      '.WWwwwwWWv',
      '.mmllllmmm',
      '.WWwwwwWWv',
      '.WWwwwwWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.hana = SL.hero({
      key: SL.key('hana'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'WWwwwwwwvv', 'm'),
      arm: ['WWw', 'wwv', 'wwv', 'llm'], fist: P.fist('s', 't', 'u'), leg: ['wwv', 'wwv', 'mmp', 'ccb'],
      boots: P.boots('r', 'q', 'b', 'K'),
      dim: { W: 'w', w: 'v', v: 'b', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', l: 'm', m: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.2, q.top + 1.5], 0.9 - t * 0.7, 10 + t * 4, 2.4, 3.2, 'lmWl', 'r', q.lag * 2.1, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/ren.js === 巡回警備のレン（人間・目②ロルフ・cafe 騎乗・広口白青オープンジェットメット＋鮮やか青瞳） */
  {
    const head = [
      '.....vWWWWWWv.......',
      '...vWWWjWWjjWWv.....',
      '..vWWWjWWWWjjWWv....',
      '.vWWWWWWWWWWjjWWv...',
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
      '..rrWWjj..',
      '.WWrrrrWWv',
      '.WWjWWjWWv',
      '.WWjyyjWWv',
      '.WWjjjjWWv',
      '.WWjWWjWWv',
      '.iiyyyyiii',
      '.WWjjjjWWv',
      '.WWjjjjWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.ren = SL.hero({
      key: SL.key('ren'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.5, mount: SL.bikes.cafe,
      arm: ['WWw', 'jji', 'WWw', 'rri'], fist: P.fist('W', 'w', 'v'), leg: ['jji', 'jji', 'wwv', 'iia'],
      boots: P.boots('w', 'v', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', r: 'a', y: 'v' },
      back(q) {
        const t = Math.max(0.15, q.tail);
        const P1 = []; let X = q.x + 16.8, Y = q.y + 10.0;
        for (let i = 0; i < 5; i++) { P1.push([X, Y, [1.5, 2.1, 2.2, 1.8, 1.0][i]]); const g = 0.65 - t * 0.7 + S(q.lag - i * 0.7) * 0.14; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(P1, () => ['p', 'c', 'b']));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 3.5], 0.85 - t * 0.55, 8 + t * 4, 3.4, 4.2, 'WWwjj', 'r', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/daiki.js === 高層拭きのダイキ（人間・目④ミケ・青スポーツバンダナ＋逆立ち金茶髪） */
  {
    const head = [
      '...pp....pp...pc....',
      '..cppc..cppc.bpcb...',
      '..bcppbbcpppcbpcb...',
      '..bcppppccpppcbcb...',
      '.lljjjjjjjjjjjjii...',
      '.lljjWWjjjjWWjjii...',
      '..iiiiiiiiiiiiii....',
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
      '..WWooWW..',
      '.WWoWWoWWl',
      '.lljoojlli',
      '.lljWWjlli',
      '.lloooolli',
      '.lljjjjjji',
      '.ddooooddd',
      '.lljjjjjji',
      '.lljoojjji',
      '.iijjjjjii'
    ];
    SL.chars.daiki = SL.hero({
      key: SL.key('daiki'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['WWl', 'WWl', 'lji', 'oon'], fist: P.fist('s', 't', 'u'), leg: ['lji', 'lji', 'jji', 'ddd'],
      boots: P.boots('o', 'n', 'd', 'K'),
      dim: { W: 'l', l: 'j', j: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', o: 'n', n: 'd' },
      back(q) {
        const P1 = [[q.nx + 5.6, q.top + 1.2, 1.5], [q.nx + 7.4, q.top + 4.4, 1.5], [q.nx + 5.8, q.top + 7.6, 1.4]];
        q.px(q.pipe(P1, u => u < 0.5 ? ['W', 'o', 'n'] : ['l', 'j', 'i']));
      }
    });
  }

  /* === art/taka.js === シャッター守のタカ（人間・目②ロルフ・濃灰キャスケット＋明コントラスト前髪） */
  {
    const head = [
      '......gggggd........',
      '....ggWWggggdd......',
      '...ggWWggggggdd.....',
      '..ggggggggggggdd....',
      '..ggggyyyyggggdd....',
      '.dddddddddddddddd...',
      '..bbcppppcccbbbbb...',
      '.bcpppcccppccbccbb..',
      '.bcpcbccppcbccbccbb.',
      '.bccbcbbcbccbccbb...',
      '..bttttbttcbabcbb...',
      '..KtssssKKstbcbbb...',
      '..aKKsKKKWstbcbb....',
      '...lWssllWsttcbb....',
      '...ssssssssttub.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbcbbb...', '..aKKsKKKssttcbb....', '...ssssssssttcbb....'],
      2: ['..KKsssKKKstbcbbb...', '..aKKsKKKWstbcbb....', '...lWssllWsttcbb....'],
      3: ['..tsssssssstbcbbb...', '..tKssssKKstbcbb....', '...KKsKKsssttcbb....']
    };
    const torso = [
      '..ggyygg..',
      '.ljgyygjli',
      '.lljWWjlli',
      '.lljjjjjji',
      '.lljyyjjji',
      '.lljjjjjji',
      '.ddyyyyddd',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.taka = SL.hero({
      key: SL.key('taka'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.7,
      arm: ['ggd', 'lji', 'lji', 'ggd'], fist: P.fist('s', 't', 'u', 1), leg: ['ggd', 'ggd', 'ggd', 'ddd'],
      boots: P.boots('g', 'd', 'a', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', g: 'd', y: 'c' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.2, q.top + 0.5, 2.2], [q.nx + 7.2, q.top + 8.0, 2.2]];
        q.px(q.pipe(P1, u => (Math.floor(u * 6) % 2 === 0 ? ['W', 'y', 'd'] : ['W', 'g', 'd'])));
        q.px(q.cloth([q.nx + 4.2, q.top + 2.5], 1.3 - t * 0.9, 8 + t * 3, 2.2, 2.8, 'ljj', 'y', q.lag * 2.0, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/noa.js === 夜間検品のノア（人型アンドロイド・目①セン・白い角型スキャナー耳＋水色おさげ） */
  {
    const head = [
      '..WW...........WW...',
      '.WxxW.........WxxW..',
      '.WwwW.bcpppb..WwwW..',
      '..wwbbcpppppccww....',
      '..bcpppcccppcccb....',
      '.bcppcbccppcbccbb...',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppccbccbccbb.',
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
      '..WWyyWW..',
      '.jjWyyWjji',
      '.jjyWWyjji',
      '.jjyxxjjji',
      '.jjjjjjjji',
      '.jjyyyyjji',
      '.nnyyyynnn',
      '.jjjjjjjji',
      '.jjjjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.noa = SL.hero({
      key: SL.key('noa'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('short', 'jjiiWWiijj', 'y'),
      arm: ['WWw', 'WWw', 'jji', 'yyn'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', y: 'n', x: 'j' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = []; let X = q.x + 15.6, Y = q.y + 11.2;
        for (let i = 0; i < 5; i++) { P1.push([X, Y, [1.6, 2.0, 2.1, 1.8, 1.1][i]]); const g = 1.32 - t * 0.9 + S(q.lag - i * 0.7) * 0.14; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(P1, u => u < 0.2 ? ['W', 'y', 'n'] : ['p', 'c', 'b']));
        q.px(q.cloth([q.nx + 4.0, q.top + 2.5], 1.35 - t * 0.9, 10 + t * 3, 2.4, 3.0, 'WWjyx', 'x', q.lag * 2.1, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/kaede.js === 電光巫女のカエデ（人間・目①セン・黒髪姫カット＋LED赤和リボン） */
  {
    const head = [
      '...rrx.......xrr....',
      '..rrWrr.....rrWrr...',
      '..rrqrrbcppbqrqrr...',
      '...qqbbcppppccqq....',
      '..bcpppcccppcccb....',
      '.bcppcbccppcbccbb...',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
      '.bccbccppccbccbccbb.',
      '.bc.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...rWssttrWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...rWssttrWttbccba..'],
      3: ['.bcssttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKssttbccba..']
    };
    const torso = [
      '..WWrrWW..',
      '.WWrrrrWWw',
      '.WWWxxWWWw',
      '.WWWWWWWWw',
      '.WWrrrrWWw',
      '.WWrrrrWWw',
      '.qqxxxxqqq',
      '.rrrrrrrrq',
      '.rrrrrrrrq',
      '.qqrrrrrrq'
    ];
    SL.chars.kaede = SL.hero({
      key: SL.key('kaede'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('long', 'rrqqrrrrqq', 'x'),
      arm: ['WWw', 'WWw', 'WWw', 'rqq'], fist: P.fist('s', 't', 'u'), leg: ['rqq', 'rqq', 'WWw', 'WWw'],
      boots: P.boots('r', 'q', 'a', 'K'),
      dim: { W: 'w', w: 'b', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', x: 'j', j: 'a', y: 'q' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 14.8, q.y + 12.2], 1.4 - t * 1.0, 12 + t * 2, 4.4, 3.2, 'pcbcb', 'x', q.lag * 2.0 - 0.6, 0.24 + t * 0.4));
      }
    });
  }

  /* === art/raiden.js === 機巧鍛冶のライデン（人型サイボーグ・目②ロルフ・白銀オールバック＋溶接額当て） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..ddddddddddddddbb..',
      '.ddooyyyyyyyoooddbb.',
      '.ddoorWWooWroooddbb.',
      '..ddddddddddddddbb..',
      '..bcppcbccppcbccbb..',
      '..bcpcbccppcbccbbb..',
      '..bttttbttcbabcb....',
      '..KtssssKKstbccbb...',
      '..aKKsKKKWstbcbb....',
      '...rWssrrWsttcbb....',
      '...ssssssssttub.....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['..tsssssssstbccbb...', '..aKKsKKKssttcbb....', '...ssssssssttcbb....'],
      2: ['..KKsssKKKstbccbb...', '..aKKsKKKWstbcbb....', '...rWssrrWsttcbb....'],
      3: ['..tsssssssstbccbb...', '..tKssssKKstbcbb....', '...KKsKKsssttcbb....']
    };
    const torso = [
      '..ddooood.',
      '.ggoWWoggd',
      '.ggooooogd',
      '.gggrrgggd',
      '.ggooooogd',
      '.ggggggggd',
      '.nnyyyynnn',
      '.ggggggggd',
      '.ggooooogd',
      '.ddggggddd'
    ];
    SL.chars.raiden = SL.hero({
      key: SL.key('raiden'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.8,
      skirt: P.skirt('mid', 'ddggoogggd', 'y'),
      arm: ['yyn', 'oon', 'yyn', 'rrn'], farArm: ['ggd', 'ggd', 'sst', 'sst'], fist: P.fist('y', 'o', 'n', 1), leg: ['ggd', 'ggd', 'ddd', 'oon'],
      boots: P.boots('y', 'o', 'n', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', g: 'd', y: 'o', o: 'n', r: 'n' },
      back(q) {
        const P1 = [[q.nx + 6.5, q.top + 0.8, 2.5], [q.nx + 6.5, q.top + 7.8, 2.5]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'r', 'n'] : ['y', 'o', 'n']));
      }
    });
  }

  /* === art/yukino.js === 融雪保守のユキノ（人間・目①セン・ゆったり開口白ボア防寒フード＋赤橙前髪） */
  {
    const head = [
      '......rrrrrrqq......',
      '....rrrrrrrrrrqq....',
      '...rrWWWWWWWWrrqq...',
      '..rrWWWWWWWWWWrrqq..',
      '.rrWWbcpppppccWrrq..',
      '.rWWbcpppcccppcWrq..',
      '.rWbcpcbccppcbccWrq.',
      '.rWbcpcbccppcbccWrq.',
      '.rW.tcpcttbcpcccWrq.',
      '.rbcKKttKKKtbcpcWrq.',
      '..bKWsstKWWtbcpcWrq.',
      '...iWsstiiWttbccWrq.',
      '...ssssssssttbccWW..',
      '....tssssstu.bWW....'
    ];
    const faces = {
      1: ['.rbcssttssstbcpcWrq.', '..bKKsstKKKtbcpcWrq.', '...ssssssssstbccWrq.'],
      2: ['.rbcKKKtKKKtbcpcWrq.', '..bKWsstKKWtbcpcWrq.', '...iWsstiiWttbccWrq.'],
      3: ['.rbcssttssstbcpcWrq.', '..bsKsstsKKtbcpcWrq.', '...KsssKKssttbccWrq.']
    };
    const torso = [
      '..WWyyWW..',
      '.rrWyyWrrq',
      '.rrrWWrrrq',
      '.rrryyrrrq',
      '.rrrrrrrrq',
      '.rrryyrrrq',
      '.WWyyyyWWW',
      '.rrrrrrrrq',
      '.rrWWWWWrq',
      '.qqrrrrrrq'
    ];
    SL.chars.yukino = SL.hero({
      key: SL.key('yukino'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.6,
      skirt: P.skirt('mid', 'rrqqWWqqrr', 'W'),
      arm: ['rrq', 'rrq', 'WWw', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['iia', 'iia', 'WWw', 'WWw'],
      boots: P.boots('r', 'q', 'i', 'K'),
      dim: { W: 'w', w: 'v', v: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', y: 'c', i: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.2, q.top + 1.4, 2.3], [q.nx + 6.2, q.top + 7.4, 2.3]];
        q.px(q.pipe(P1, u => u < 0.3 ? ['W', 'y', 'r'] : ['W', 'w', 'v']));
        q.px(q.cloth([q.nx + 3.8, q.top + 1.5], 0.85 - t * 0.65, 10 + t * 4, 2.6, 3.4, 'WWyw', 'r', q.lag * 2.1, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/nagisa.js === 海底線潜りのナギサ（人間・目④ミケ・スマートダイビングマスク＋青緑ショート） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpciWWxxWWiccbb..',
      '.bcpciWxxxxxxWiicbb.',
      '.bcppccppccppccbcbb.',
      '.bcpcbccppcbccbccbb.',
      '.bcpcbccppcbccbccbb.',
      '.bc.tctcttbccpcbccb.',
      '.baKttssKKtcbcpcbcb.',
      '.baKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...oWsstooWWttbccb..',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bassttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...sssssssstttbccb..'],
      2: ['.baKKKtKKKtbcpccbcb.', '..bKWsstKKWtbcpcbb..', '...oWsstooWWttbccb..'],
      3: ['.bassttssstbcpccbcb.', '..bsKsstsKKtbcpcbb..', '...KsssKKsssttbccb..']
    };
    const torso = [
      '..WWooWW..',
      '.WWoWWoWWw',
      '.WWjxxjWWw',
      '.WWooooWWw',
      '.WWWWWWWWw',
      '.WWjjjjWWw',
      '.iiooooiii',
      '.WWjjjjWWw',
      '.WWjjjjWWw',
      '.iijjjjjii'
    ];
    SL.chars.nagisa = SL.hero({
      key: SL.key('nagisa'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.4,
      arm: ['WWw', 'WWw', 'oon', 'jji'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'jji', 'oon'],
      boots: P.boots('o', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'n', x: 'j' },
      back(q) {
        const P1 = [[q.nx + 6.2, q.top + 1.2, 2.4], [q.nx + 6.2, q.top + 7.6, 2.4]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'x', 'j'] : ['W', 'o', 'n']));
      }
    });
  }

  /* === art/saburo.js === 太陽盤拭きのサブロウ（人間・目②ロルフ・ソーラーパネルつば広帽＋爽やか前髪） */
  {
    const head = [
      '.......lllljji........',
      '.....lljWWjjjjii......',
      '....ljjjjjjjjjjii.....',
      '..lljjyyjjyyjjjjjii...',
      '.WWwwwwwwwwwwwwwwwvv..',
      'wwwwwwwwwwwwwwwwwwwvv.',
      '...bbcccccccbbbbwwv...',
      '..bcccbcccbccccbwwv...',
      '..bccbccbbcbccbcwwv...',
      '..bcbcbbcbcbcbcbwwv...',
      '...bttttbttcbabcwwv...',
      '...KtssssKKstbccwwv...',
      '...aKKsKKKWstbcbwwv...',
      '....jWssjjWsttcwwv....',
      '....ssssssssttuwv.....',
      '.....tsssssttu........'
    ];
    const faces = {
      1: ['...tsssssssstbccwwv...', '...aKKsKKKssttcbwwv...', '....ssssssssttcwwv....'],
      2: ['...KKsssKKKstbccwwv...', '...aKKsKKKWstbcbwwv...', '....jWssjjWsttcwwv....'],
      3: ['...tsssssssstbccwwv...', '...tKssssKKstbcbwwv...', '....KKsKKsssttcwwv....']
    };
    const torso = [
      '..lljjll..',
      '.WWljjlWWv',
      '.WWwwwwWWv',
      '.WWwoowWWv',
      '.WWwwwwWWv',
      '.WWwyywWWv',
      '.iijjjjjii',
      '.WWwwwwWWv',
      '.WWwwwwWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.saburo = SL.hero({
      key: SL.key('saburo'), head, headX: -11, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.5,
      skirt: P.skirt('mid', 'WWwwwwwwvv', 'o'),
      arm: ['WWw', 'wwv', 'lji', 'oob'], fist: P.fist('s', 't', 'u'), leg: ['wwv', 'wwv', 'ccb', 'ccb'],
      boots: P.boots('o', 'b', 'a', 'K'),
      dim: { W: 'w', w: 'v', v: 'b', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', o: 'b', y: 'o' },
      back(q) {
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 1.32 - t * 0.95, 12 + t * 3, 4.4, 6.0, 'WWwvwW', 'j', q.lag * 2.0, 0.28 + t * 0.45));
      }
    });
  }

  /* === art/takeo.js === 竹林音響のタケオ（人間・目③バズ・LED縁取り竹編笠＋明前髪束） */
  {
    const head = [
      '.........oooo.........',
      '.......ooWWooon.......',
      '.....oooWoooooonn.....',
      '...ooooWooooooooonn...',
      '..xoooWooooooooooonx..',
      '.xxxxnnnnnnnnnnnnxxxx.',
      '...bbcccccccbbbb......',
      '..bcccbcccbccccbb.....',
      '..bccbccbbcbccbcbb....',
      '..bcbcbbcbcbcbcbba....',
      '..bc.tttttttbccbcc....',
      '..bctsssssssstbcbb....',
      '...aKKsKKKWsttbcbb....',
      '....xWssxxWsttbcb.....',
      '....ssssssssttub......',
      '.....tsssssttu........'
    ];
    const faces = {
      1: ['..bctsssssssstbcbb....', '...aKKsKKKssttbcbb....', '....ssssssssttbcb.....'],
      2: ['..bcKKsssKKKstbcbb....', '...aKKsKKKWsttbcbb....', '....xWssxxWsttbcb.....'],
      3: ['..bctsssssssstbcbb....', '...atKssssKKstbcbb....', '....KKsKKsssttbcb.....']
    };
    const torso = [
      '..WWxxWW..',
      '.ljWxxWlli',
      '.lljWWjlli',
      '.lljjjjjji',
      '.lljxxjjji',
      '.lljjjjjji',
      '.nnooooonn',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.takeo = SL.hero({
      key: SL.key('takeo'), head, headX: -11, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('short', 'lljjjjjjii', 'x'),
      arm: ['lji', 'lji', 'jji', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWw', 'iia'],
      boots: P.boots('o', 'n', 'a', 'K'),
      dim: { W: 'w', w: 'b', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', x: 'l', o: 'n' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.0, q.top + 1.0, 1.8], [q.nx + 6.4, q.top + 8.0, 1.8]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'x', 'j'] : ['l', 'j', 'i']));
        q.px(q.cloth([q.nx + 3.8, q.top + 2.0], 1.1 - t * 0.8, 9 + t * 4, 1.8, 2.4, 'Wxj', 'x', q.lag * 2.1, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/komachi.js === 自動菓子窯のコマチ（機械・菓子窯パティシエロボ・別顔デジタル瞳残存） */
  {
    const head = [
      '.....vWWWWWWv.......',
      '...vWWwWWwWWwwv.....',
      '..vWWwWWWWwWWwwv....',
      '..vWWwWWWWwWWwwv....',
      '..vWWWWWWWWWWWwv....',
      '..vrrWWxxxWWrrvv....',
      '..vvwwwwwwwwvvvv....',
      '..apppppppppppba....',
      '.apWWpppppppccbba...',
      '.apWppppppcccpbba...',
      '.apcaaaaaaaaccbba...',
      '.apcaxWWaaWWxabba...',
      '.apcaxxaaaaxxabba...',
      '.apcajWaaaaWjabba...',
      '.apccppppppppbbba...',
      '..apppprrppppbbaa...',
      '...aaabbbbbbaaaa....'
    ];
    const faces = {
      1: ['.apcajaaaaaajcbba...', '.apcaxxxxxxxxabba...', '.apcajaaaaaajabba...'],
      2: ['.apcaxWWaaWWxabba...', '.apcaWxxaaWxxabba...', '.apcajWaaaaWjabba...'],
      3: ['.apcajaaaaaajabba...', '.apcaxaaaxaaaxbba...', '.apcaxxaaaaxxabba...']
    };
    const torso = [
      '..WWrrWW..',
      '.rrWrrWrrq',
      '.rrWWWWrrq',
      '.rrWyyWrrq',
      '.rrWWWWrrq',
      '.rrrrrrrrq',
      '.nnyyyynnn',
      '.WWrrrrWWv',
      '.WWrrrrWWv',
      '.vwwwwwwvv'
    ];
    SL.chars.komachi = SL.hero({
      key: SL.key('komachi'), head, headX: -10, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('short', 'WWwwrrwwvv', 'r'),
      arm: ['WWw', 'WWw', 'pcb', 'rqq'], fist: P.fist('p', 'c', 'b'), leg: ['WWw', 'WWw', 'rqq', 'rqq'],
      boots: P.boots('r', 'q', 'a', 'K'),
      dim: { W: 'w', w: 'v', v: 'a', p: 'c', c: 'b', b: 'a', r: 'q', y: 'o', o: 'n', x: 'j', j: 'a' },
      back(q) {
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 6.0, q.top + 1.5, 1.8], [q.nx + 6.2, q.top + 7.2, 1.8]];
        q.px(q.pipe(P1, u => u < 0.25 ? ['W', 'y', 'o'] : ['y', 'o', 'n']));
        q.px(q.cloth([q.nx + 4.2, q.top + 3.0], 1.25 - t * 0.9, 8 + t * 3, 2.6, 3.6, 'rrWr', 'y', q.lag * 2.1, 0.3 + t * 0.4));
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
