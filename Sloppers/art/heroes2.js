/* Sloppers art pack: heroes2.js (21 new adventurers, Chapter 22 compliant — matched to heroes.js proportions & shading)
   N: piko, tama, kona | R: gama, kippu, mimi | SR: baru, neon, hane
   SSR: penta, yurika, ame | UR: hotaru, garo, mori | LR: sera, kagari, shio | MR: reiji, tsuki, miri */
(function (G) {
  'use strict';
  const SL = G.SL, P = SL.heroPresets, S = Math.sin, C = Math.cos;
  SL.chars = SL.chars || {};

  /* === art/piko.js === 電算冷却のピコ（CRTモニター頭の点検ロボ） */
  {
    const head = [
      '........y............',
      '........o............',
      '..apppppppppppppca...',
      '.appppppppppppcccbba.',
      '.apWWpppppppccccbbba.',
      '.apcmmmmmmmmmmmccbba.',
      '.apcmlllllllllmccbba.',
      '.apcmlmmlmmlmmmccbba.',
      '.apcmxxlmxxxlmmccbba.',
      '.apcmxxlmxxxlmmccbba.',
      '.apcmlllllllllmccbba.',
      '.apcmmmmmmmmmmmccbba.',
      '.apccccccyoyyccbbbba.',
      '..abbbbbbbbbbbbbbaa..',
      '...aaabbbbbbbbaaaa...'
    ];
    const faces = {
      1: ['.apcmlllllllllmccbba.', '.apcmmmmlmmmmmmccbba.', '.apcmlllllllllmccbba.'],
      2: ['.apcmxxlmxxxlmmccbba.', '.apcmlxxmllxxmmccbba.', '.apcmlllllllllmccbba.'],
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
        /* 冷却コードの尻尾。先が銅プラグになっている */
        const t = Math.max(0, q.tail), Pp = []; let X = q.nx + 4.5, Y = q.hip;
        for (let i = 0; i < 7; i++) { Pp.push([X, Y, i === 6 ? 1.6 : 1.25]); const g = [0.85, 0.5, 0.1, -0.35, -0.75, -1.0, -0.8][i] + S(q.lag - i * 0.65) * q.amp * 0.14 - t * 0.45; X += C(g) * 2.3; Y = Math.min(-2.2, Y + S(g) * 2.3); }
        q.px(q.pipe(Pp, u => u > 0.84 ? ['y', 'o', 'n'] : ['h', 'g', 'd']));
      }
    });
  }

  /* === art/tama.js === 傘張りのタマ（狐の獣人・和装職人） */
  {
    const head = [
      '..cc...........cc...',
      '.cppc.........cppc..',
      '.cpspc.......cpspc..',
      '.cpstccbbbbbccstpcb.',
      '..cbcppppcpccccbbbb.',
      '.bcpppppcpcccpcccbb.',
      '.bcpppcpcccpccccbbb.',
      '.bcppcpccccccccbcbb.',
      '.bcpccccccccccbcbbb.',
      '.bccpccccccccbbcbbb.',
      '.bKKKccKKKKccbpcbbb.',
      '..bKWccKWWWccbccbb..',
      '..rWWcsrrWWccbcbbb..',
      '.ssssccssssstccbbb..',
      '.ssstKKstssstccbb...',
      '..ttssssssttucbb....'
    ];
    const faces = {
      1: ['.bccccccccccccpcbbb.', '..bKKKccKKKKcbccbb..', '..ccccccsccccbcbbb..'],
      2: ['.bKKKcccKKKKcbpcbbb.', '..bKKccKKWWccbccbb..', '..rWWcsrrWWccbcbbb..'],
      3: ['.bccccccccccccpcbbb.', '..bcKcccKKcccbccbb..', '..bKKcscKKcccbcbbb..']
    };
    const torso = [
      '..WWjjjjj.',
      '.jWWjjjjji',
      '.jjWWjjjii',
      '.jjjWWjjii',
      '.jjjjjjjii',
      '.rrooooorr',
      '.nooooooon',
      '.noopoooon',
      '.nooooooon',
      '.nnooooonn'
    ];
    SL.chars.tama = SL.hero({
      key: SL.key('tama'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('short', 'nooooooonn', 'n'),
      arm: ['jji', 'jji', 'jji', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('o', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'n', r: 'a' },
      back(q) {
        /* ふわふわの狐尾。先だけ白い */
        const t = Math.max(0, q.tail), Pp = []; let X = q.nx + 4.5, Y = q.hip;
        for (let i = 0; i < 8; i++) { Pp.push([X, Y, [2.1, 2.8, 3.3, 3.4, 3.1, 2.6, 1.9, 1.1][i]]); const g = [0.45, 0.1, -0.35, -0.75, -0.95, -0.8, -0.5, -0.2][i] + S(q.lag - i * 0.55) * q.amp * 0.12 - t * 0.3; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(Pp, u => u > 0.7 ? ['W', 'W', 'w'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/kona.js === 粉ひきのコナ（製粉職人・ふんわり白帽とエプロン、目①） */
  {
    const head = [
      '.....WWWWWWWWw......',
      '...WWWWWWWWWWWww....',
      '..WWwWWWWWWWWwwvv...',
      '..WWWWWWWWWWWWwwvv..',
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
      2: ['.bcKKttKKKtbcpccbcb.', '..bKKsstKKWtbcpcbb..', '...jWsstjjWttbccba..'],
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

  /* === art/gama.js === 配管潜りのガマ（カエル獣人・潜水配管工。目は頭上の1対のみ！） */
  {
    const head = [
      '..bppp......bppp....',
      '.bpWWpc....bpWWpc...',
      '.bKWKWcbbbbcpKWKWb..',
      '.bKKWWcppppcpKKWWb..',
      '..bcppppppppccppcb..',
      '..bcppppccccccpcbb..',
      '.bcpppccccccccccbbb.',
      '.bcppcccccccccccbbb.',
      '.bcpccccccccccbcbbb.',
      '.bcpssssssssssccbba.',
      '.bcssssssssssstcbbb.',
      '.bcssKssssssKstcbbb.',
      '..bsssKKKKKKsstcbb..',
      '..stsssssssssttcb...',
      '...uttssssstttub....',
      '....nnooyyyoonn.....'
    ];
    const faces = {
      1: ['.bcpppc....bcpppc...', '.bKKKKcbbbbcpKKKKb..', '.bcppppcppppcppccb..'],
      2: ['.bKKKWc....bpKKKWc..', '.bKWKWcbbbbcpKWKWb..', '.bcppppcppppcppccb..'],
      3: ['.bcpppc....bcpppc...', '.bKppKcbbbbcpKppKb..', '.bcppppcppppcppccb..']
    };
    const torso = [
      '..rrrrrr..',
      '.yrrrrrryo',
      '.yyoooooyn',
      '.yooogggyn',
      '.yooooogyn',
      '.ddgggggdd',
      '.yyoooooyn',
      '.yooooooyn',
      '.yooooooyn',
      '.nnooooonn'
    ];
    SL.chars.gama = SL.hero({
      key: SL.key('gama'), head, headX: -10, eyeRow: 1, faces, torso, torsoX: -6, puff: 2.7,
      arm: ['pcb', 'pcb', 'pcb', 'ggd'], fist: P.fist('p', 'c', 'b', 1), leg: ['yyn', 'yyn', 'oon', 'ggd'],
      boots: P.boots('g', 'd', 'K', 'K'),
      dim: { W: 's', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'n', g: 'd' },
      back(q) {
        /* 丸みのある小型送気ボンベ（q.pipe で立体描画） */
        const P1 = [[q.nx + 6.5, q.top + 1.5, 2.2], [q.nx + 6.5, q.top + 7.5, 2.2]];
        q.px(q.pipe(P1, u => u < 0.22 ? ['y', 'o', 'n'] : ['g', 'd', 'a']));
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
      '..ijjjjjjjjjjjjjiii..',
      '.aiiiiiiiiiiiiiiiia..',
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
        /* 制帽の後ろ帯と懐中時計の鎖の揺れ */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3.5], 1.25 - t * 0.9, 7 + t * 3, 1.8, 2.4, 'ljj', 'y', q.lag * 2, 0.25 + t * 0.35));
      }
    });
  }

  /* === art/mimi.js === 留守電番のミミ（フクロウ獣人・電話交換手） */
  {
    const head = [
      '..bb...........bb...',
      '.bpcb...nnnn..bpcb..',
      '.bppcnnyyyyynncppb..',
      '.bcppnyccccccynppb..',
      '..bccppppppppccbbb..',
      '.bcpppssssssppccbb..',
      '.bcpssssssssspccbb..',
      '.bcpsssttssstpcbyb..',
      '.bcpsstssssstpcbyy..',
      '.bcKKKttssKKKtcbny..',
      '..bKKjttKKjWtccybn..',
      '..jWssyyssjWttcbnn..',
      '..ssssysssssttcbb...',
      '...sssssssssttcbb...',
      '....tssssssttubb....',
      '.....utttttuu.......'
    ];
    const faces = {
      1: ['.bcsssssssssstcbny..', '..bKKKttssKKKccybn..', '..ssssysssssttcbnn..'],
      2: ['.bcKKKttssKKKtcbny..', '..bKKjttKKjWtccybn..', '..jWssyyssjWttcbnn..'],
      3: ['.bcsssssssssstcbny..', '..bsKssttsKKtccybn..', '..bKKssyyKKsttcbnn..']
    };
    const torso = [
      '..WWyyWW..',
      '.mrWWWWrrq',
      '.mmWWmmrrq',
      '.mrmyymrrq',
      '.mrmmmmrrq',
      '.mrmyymrrq',
      '.nyyyyyynn',
      '.mrmmmmrrq',
      '.mrmmmmrrq',
      '.qqrrrrqqq'
    ];
    SL.chars.mimi = SL.hero({
      key: SL.key('mimi'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('mid', 'mrmmrmmrrq', 'y'),
      arm: ['mrr', 'mrr', 'mrr', 'WWs'], fist: P.fist('s', 't', 'u'), leg: ['ccb', 'ccb', 'qrr', 'qrr'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 's', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', m: 'r', r: 'q', y: 'n', j: 'n' },
      back(q) {
        /* 交換手の布巻きプラグコードが背へ垂れて揺れる */
        const t = Math.max(0, q.tail), Pp = []; let X = q.x + 16, Y = q.y + 11.5;
        for (let i = 0; i < 6; i++) { Pp.push([X, Y, i === 5 ? 1.5 : 1.15]); const g = 1.3 - t * 0.9 + S(i * 1.5) * 0.35 + S(q.lag - i * 0.6) * q.amp * 0.14; X += C(g) * 2.1; Y += S(g) * 2.1; }
        q.px(q.pipe(Pp, u => u > 0.82 ? ['y', 'y', 'n'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/baru.js === 解体工のバル（クマ獣人・溶接バイザーと安全帯、精悍な目②） */
  {
    const head = [
      '..bbb.........bbb...',
      '.bpccb.hhhhh.bccpb..',
      '.bpcbbhWWWWWbhbcpb..',
      '..bbbhggdddgghbbbb..',
      '..bcchdddddddhhccb..',
      '.bcppppccccccppccbb.',
      '.bcpppccccccccccbbb.',
      '.bcppccccccccccbbbb.',
      '.bcpcccccccccccbbbb.',
      '.bcctttbtttccccbbbb.',
      '.bKtssssKKstcccbbbb.',
      '..bKKsKKKWstcccbbb..',
      '..csssKKssssttcbbb..',
      '..ssssKKssssttubb...',
      '...tsssssssttub.....',
      '....uttttttuu.......'
    ];
    const faces = {
      1: ['.bcssssssssstccbbbb.', '..bKKsKKKsstcccbbb..', '..csssKKssssttcbbb..'],
      2: ['.bKKsssKKKstcccbbbb.', '..bKKsKKKWstcccbbb..', '..csssKKssssttcbbb..'],
      3: ['.bcssssssssstccbbbb.', '..bsKsssKKstcccbbb..', '..cKKsKKssssttcbbb..']
    };
    const torso = [
      '..hooooh..',
      '.hhoooohgd',
      '.hghoohggd',
      '.hgohhoogd',
      '.hghoohggd',
      '.oyyyyyyoo',
      '.hghggghgd',
      '.hgggggggd',
      '.hgggggggd',
      '.dggggggdd'
    ];
    SL.chars.baru = SL.hero({
      key: SL.key('baru'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.8,
      arm: ['hgd', 'hgd', 'pcb', 'rro'], fist: P.fist('p', 'c', 'b', 1), leg: ['hgd', 'hgd', 'ggd', 'ggd'],
      boots: P.boots('h', 'g', 'd', 'K'),
      dim: { W: 'h', h: 'g', g: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'r' },
      back(q) {
        /* 安全帯の太いフック帯 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3], 1.25 - t * 0.9, 8 + t * 2, 2.4, 2.8, 'oorr', 'y', q.lag * 2, 0.25 + t * 0.35));
      }
    });
  }

  /* === art/neon.js === 看板吹きのネオン（ガラス細工・ネオン管職人、元気な目④） */
  {
    const head = [
      '......bcppppb.......',
      '....bbcpppppccbb....',
      '...bcpppcccppcccb...',
      '..bcpccjjjjjjcccbb..',
      '.bcpcjjxxxxWWjjccbb.',
      '.bcpcjxxjjxxjjjccbb.',
      '.bcpcjjjjjjjjjccbcb.',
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
      1: ['.bassttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccb...'],
      2: ['.baKKttKKKtbcpccbcb.', '..bKKsstKKWtbcpcbb..', '...jWsstjjWWttbccb..'],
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
        /* 背負った太めの発光ネオン管ループ（q.pipe で滑らかに発光）＋後ろ髪束 */
        const t = Math.max(0, q.tail);
        const P1 = [[q.nx + 5.5, q.top + 0.5, 1.5], [q.nx + 7.5, q.top + 4.5, 1.5], [q.nx + 6.0, q.top + 8.5, 1.4]];
        q.px(q.pipe(P1, u => u < 0.5 ? ['W', 'x', 'j'] : ['p', 'c', 'b']));
        q.px(q.cloth([q.x + 16.5, q.y + 13], 1.38 - t * 1.0, 9 + t * 2, 3.2, 2.4, 'pcbc', 'b', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/hane.js === 補充屋のハネ（ウサギ獣人・長いウサギ耳・角型電動バイク乗り、目①） */
  {
    const head = [
      '...pc........pc.....',
      '..pspc......pspc....',
      '..pspc......pspc....',
      '..pspc......pspc....',
      '..pspc......pspc....',
      '..pspc.llll.pspc....',
      '..pcplllllllmpcb....',
      '.bmmlWWlllllmmmbb...',
      '.mmmmmmmmmmmmmmmb...',
      '..bbcppppppcccbbb...',
      '.bcpppccccpccbccbb..',
      '.bcpcbccppcbccbcbb..',
      '.bc.tcpcttbccpcbcb..',
      '.bcKKttKKKtbcpccbb..',
      '..bKWsstKWWtbcpcb...',
      '...jWsstjjWttbccb...',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbb..', '..bKKsstKKKtbcpcb...', '...ssssssssttbccb...'],
      2: ['.bcKKttKKKtbcpccbb..', '..bKKsstKKWtbcpcb...', '...jWsstjjWttbccb...'],
      3: ['.bcssttssstbcpccbb..', '..bsKsstsKKtbcpcb...', '...KsssKKssstbccb...']
    };
    const torso = [
      '..WWllWW..',
      '.rrWWllWWq',
      '.rrrWWWWrq',
      '.rrrllllrq',
      '.rrrrrrrrq',
      '.rrrWWrrrq',
      '.mmmmmmmmm',
      '.rrrmmmrrq',
      '.rrrrrrmrq',
      '.qqrrrrrrq'
    ];
    SL.chars.hane = SL.hero({
      key: SL.key('hane'), head, headX: -10, eyeRow: 13, faces, torso, torsoX: -6, puff: 2.3, mount: SL.bikes.compact,
      arm: ['WWw', 'WWw', 'llm', 'rqq'], fist: P.fist('p', 'c', 'b'), leg: ['llm', 'llm', 'mmb', 'WWw'],
      boots: P.boots('l', 'm', 'a', 'a'),
      dim: { W: 'w', w: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'm', r: 'q' },
      back(q) {
        /* まるいウサギ尻尾＋風になびく補充隊スカーフ */
        const t = Math.max(0.1, q.tail);
        const Pp = [[q.nx + 5.5, q.hip, 2.4], [q.nx + 7.5, q.hip - 0.5, 2.0]];
        q.px(q.pipe(Pp, () => ['W', 'W', 'w']));
        q.px(q.cloth([q.nx + 3.5, q.top + 1], 0.4 - t * 0.5, 6 + t * 6, 2.2, 3.0, 'llmr', 'r', q.lag * 2.1, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/penta.js === 製氷番のペンタ（ペンギン獣人・冷蔵防寒パーカー） */
  {
    const head = [
      '......bbbbbbb.......',
      '....bbcccccccbb.....',
      '...bcccccccccccbb...',
      '..bccyyyyyyyccccbb..',
      '..bcyybbbbbcyyccbb..',
      '.bccbbbbbbbbbcccbb..',
      '.bcbbWWWWWbbbbccbb..',
      '.bcbbWWWWWWWbbccbb..',
      '.bcbWWWWWWWWWbccbb..',
      '.bcbKKWWWKKKWbccbb..',
      '.bcbKWcWWKWWWbccbb..',
      '.bcyyWWWWWyywbccbb..',
      '.boyyoWWWWWWWbccbb..',
      '..boWWWWWWWWwwccb...',
      '...wWWWWWWWWwwcb....',
      '....vwwwwwwwvv......'
    ];
    const faces = {
      1: ['.bcbWWWWWWWWwbccbb..', '.bcbKKWWWKKKWbccbb..', '.bcyyWWWWWyywbccbb..'],
      2: ['.bcbKKWWWKKKWbccbb..', '.bcbKKcWWKKWWbccbb..', '.bcyyWWWWWyywbccbb..'],
      3: ['.bcbWWWWWWWWwbccbb..', '.bcbwKWWWKKKWbccbb..', '.bcyyKKWKKyywbccbb..']
    };
    const torso = [
      '..rrrrrr..',
      '.lrrrrrqqi',
      '.llllWWlli',
      '.lljjWWjji',
      '.lljjWWjji',
      '.lljjWWjji',
      '.vwwwwwwvv',
      '.lljjjjjji',
      '.lljjjjjji',
      '.iijjjjjii'
    ];
    SL.chars.penta = SL.hero({
      key: SL.key('penta'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.7,
      arm: ['lji', 'lji', 'jji', 'WWw'], fist: P.fist('c', 'b', 'a'), leg: ['jji', 'jji', 'iii', 'yoo'],
      boots: P.boots('y', 'o', 'g', 'K'),
      dim: { W: 'w', w: 'v', c: 'b', b: 'a', l: 'j', j: 'i', y: 'o', r: 'q' },
      back(q) {
        /* 赤いマフラーの端 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 1], 0.9 - t * 0.9, 7 + t * 4, 2.5, 3.2, 'rrq', 'r', q.lag * 2, 0.3 + t * 0.4));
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
      '.orWjjjjjjjjjjWoq...',
      '.orjWWjjjjjjWWjoq...',
      '.oqjjjjjjjjjjjjqq...',
      '..bbcppppccccbbbb...',
      '.bcpppccccpccbccbb..',
      '.baKttssKKtcbcpcbb..',
      '.baKKttKKKtbcpccbb..',
      '..bKWsstKWWtbcpcb...',
      '...jWsstjjWWttbcb...',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....',
      '.....uttttuu........'
    ];
    const faces = {
      1: ['.bassttssstbcpccbb..', '..bKKsstKKKtbcpcb...', '...sssssssstttbcb...'],
      2: ['.baKKttKKKtbcpccbb..', '..bKKsstKKWtbcpcb...', '...jWsstjjWWttbcb...'],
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
        /* 銀白の後ろ髪と風を切る飛行マフラー */
        const t = Math.max(0.25, q.tail);
        q.px(q.cloth([q.x + 15.5, q.y + 13], 0.55 - t * 0.45, 7 + t * 4, 2.8, 2.2, 'Wpcb', 'b', q.lag * 2, 0.35 + t * 0.4));
      },
      over(q) {
        const t = Math.max(0.25, q.tail);
        q.px(q.cloth([q.nx + 3.8, q.top + 1.5], 0.35 - t * 0.45, 10 + t * 5, 2.4, 3.4, 'WWoW', 'r', q.lag * 2.2, 0.42 + t * 0.45));
      }
    });
  }

  /* === art/ame.js === 飴細工のアメ（菓子職人・背の高い白コック帽＋フル幅の可愛い顔、目①） */
  {
    const head = [
      '....WWWWWWWWw.......',
      '...WWWWWWWWWWw......',
      '...WWwWWWWWWWw......',
      '...WWWWWWWWWWw......',
      '...WWwWWWWWWww......',
      '....rrrrrrrrrq......',
      '....rrmmmmrrrq......',
      '..bbcppppccccbbbb...',
      '.bcppppccccbccbcbb..',
      '.bcppccbccppcbccbcb.',
      '.bcpcbccppcbccbccbb.',
      '.cb.tcpcttbccpcbccb.',
      '.bcKKttKKKtbcpccbcb.',
      '..bKWsstKWWtbcpcbb..',
      '...oWsstooWttbccba..',
      '...ssssssssttbcbb...',
      '....tssssstu.bb.....',
      '.....uttttu.........'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbcb.', '..bKKsstKKKtbcpcbb..', '...ssssssssttbccba..'],
      2: ['.bcKKttKKKtbcpccbcb.', '..bKKsstKKWtbcpcbb..', '...oWsstooWttbccba..'],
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
        /* 飴リボンの結び目と垂れ */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.hip - 1.5], 1.15 - t * 0.9, 7 + t * 3, 2.8, 3.6, 'rmmr', 'W', q.lag * 2, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/hotaru.js === 提灯屋のホタル（和紙行灯の精霊・幅広竹ひご笠と内灯） */
  {
    const head = [
      '.........nyn..........',
      '.......nnylyyn........',
      '.....nnyllWlloon......',
      '....nyllWWWWWllon.....',
      '...nyolWWWWWWWloyn....',
      '..nyollWWWWWWWlloyn...',
      '.nyoollWWWWWWWllooyn..',
      '.nnnnnnnnnnnnnnnnnnn..',
      '...aabbcccccccbbbaa...',
      '...abcccccccccccbaa...',
      '...abcccccccccccbaa...',
      '...abKKKccKKKKccbaa...',
      '...abKxKccKxxKccbaa...',
      '...abKKKccKKKKccbaa...',
      '....abcccccccccbaa....',
      '.....abbbbbbbbbaa.....'
    ];
    const faces = {
      1: ['...abcccccccccccbaa...', '...abKKKccKKKKccbaa...', '....abcccccccccbaa....'],
      2: ['...abKKccccKKKccbaa...', '...abKxKccKxxKccbaa...', '...abKKKccKKKKccbaa...'],
      3: ['...abcccccccccccbaa...', '...abcKccccKKcccbaa...', '...abKKccccKKcccbaa...']
    };
    const torso = [
      '..rryyrr..',
      '.brrrrrqqa',
      '.bbjrrjjba',
      '.bbjjjjjba',
      '.bbjyyljba',
      '.bbjyyljba',
      '.qrryyyrrq',
      '.bbjjjjjba',
      '.bbjjjjjba',
      '.aabbbbbaa'
    ];
    SL.chars.hotaru = SL.hero({
      key: SL.key('hotaru'), head, headX: -11, eyeRow: 11, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('long', 'bbjjjjjjba', 'r'),
      arm: ['cba', 'cba', 'rqq', 'yyn'], fist: P.fist('l', 'y', 'o'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('o', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'a', l: 'y', y: 'o', o: 'n', c: 'b', b: 'a', j: 'i', r: 'q', x: 'y' },
      back(q) {
        /* 提灯の和紙御札の垂れが二本ひらめく */
        const t = Math.max(0, q.tail);
        for (const d of [0, 1]) q.px(q.cloth([q.nx + 4 + d * 1.5, q.top + 2 + d], 1.2 - t * 0.9 - d * 0.2, 10 + t * 3 - d * 2, 2.0, 2.5, d ? 'wWw' : 'ylW', 'r', q.lag * 2 + d, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/garo.js === 砂止め巡回のガロ（太陽畑保線員・高脚スクランブラー乗り・精悍な目②） */
  {
    const head = [
      '.....WWWWWWWWWw......',
      '...WWWWWWWWWWWWwv....',
      '..WWwWWWWWWWWWWwwv...',
      '..WWwWWWWWWWWWWwwv...',
      '..Wwwyyyyyyyyywwwv...',
      '..WwyjjWWyyjjWWyWv...',
      '..WwyjjjjyyjjjjyWv...',
      '..Wwwyyyyyyyyywwwv...',
      '..bcppttttbttccwwv...',
      '..bcppccccbccbcwwv...',
      '..KtssssKKstbccwwv...',
      '..aKKsKKKWstbcwwwv...',
      '...jWssjjWsttccwv....',
      '...ssssssssttwwv.....',
      '...WWWWWWWWWWWwv.....',
      '....wwwwwwwwwvv......',
      '.....vvvvvvvv........'
    ];
    const faces = {
      1: ['..tsssssssstbccwwv...', '..aKKsKKKssttcwwwv...', '...ssssssssttccwv....'],
      2: ['..KKsssKKKstbccwwv...', '..aKKsKKKWstbcwwwv...', '...jWssjjWsttccwv....'],
      3: ['..tsssssssstbccwwv...', '..tKssssKKstbcwwwv...', '...KKsKKsssttccwv....']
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
      key: SL.key('garo'), head, headX: -11, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.6, mount: SL.bikes.scram,
      arm: ['rrq', 'rrq', 'WWw', 'pcb'], fist: P.fist('p', 'c', 'b'), leg: ['pcb', 'pcb', 'ccb', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q', y: 'c', j: 'a' },
      back(q) {
        /* ターバンの砂除け布 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 16.5, q.y + 12], 0.85 - t * 0.7, 9 + t * 4, 3.6, 4.4, 'WWwvw', 'v', q.lag * 2, 0.3 + t * 0.45));
      },
      over(q) {
        /* 鞍の後ろへかかる砂漠ポンチョの裾（gonzo / shigi 同様に乗り物へ馴染ませる） */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3.5], 0.95 - t * 0.65, 11 + t * 4, 4.8, 6.2, 'rryrqrq', 'y', q.lag * 2, 0.25 * q.amp + t * 0.5));
      }
    });
  }

  /* === art/mori.js === 苗床番のモリ（温室ドーム植物技師・幅広日よけ帽と葉マント、目①） */
  {
    const head = [
      '........ll..l..........',
      '......lljjllj..........',
      '.....ljjjjjjjj.........',
      '...lljjjjjjjjjii.......',
      '..lWWjjjjjjjjjiii......',
      '.lljjjjjjjjjjjjiii.....',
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
      2: ['..bcKKttKKKtbcpccbb....', '...bKKsstKKWtbcpcb.....', '....jWsstjjWttbccb.....'],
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
        /* 葉模様の肩ケープと後ろ髪（空洞リング廃止・自然な布シルエットへ） */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.32 - t * 0.95, 11 + t * 2, 4.6, 6.2, 'ljjlji', 'y', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/sera.js === 窯番のセラ（青磁・染付の陶磁器人形・青磁ボブ髪と金継ぎ冠） */
  {
    const head = [
      '.......yoy..........',
      '.....bcyyycb........',
      '....bcppppccbb......',
      '...bcpWWWWWccbb.....',
      '..bcpWWccccWWcbb....',
      '..bcWWcWWWWcWWcbb...',
      '.bcWWWWWccWWWWccbb..',
      '.bcpWWWWWWWWWpccbb..',
      '.bcjWWWWWWWWWjccbb..',
      '.bcjWWcWWWWcWjccbb..',
      '.bcyWWWWWWWWWyccbb..',
      '.bcKKKWWKKKKWcccbb..',
      '..booWWKKooWWccbb...',
      '..vyyWWvKyyWWvcbb...',
      '...WWWWWWWWwwvbb....',
      '...vWWWWWWwwvib.....',
      '....vvwwwwvvib......'
    ];
    const faces = {
      1: ['.bcWWWWWWWWWWcccbb..', '..bKKKWWKKKKWccbb...', '..vWWWWWWWWWWvcbb...'],
      2: ['.bcKKWWWWWKKWcccbb..', '..bKoWWKKooWWccbb...', '..vKyWWvKyyWWvcbb...'],
      3: ['.bcWWWWWWWWWWcccbb..', '..bWKWWWWKKWWccbb...', '..vKKWWvKKWWWvcbb...']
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
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', l: 'j', j: 'i', o: 'y', y: 'n' },
      back(q) {
        /* 染付の長い陶器帯と金継ぎ文様 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.32 - t * 0.95, 13 + t * 2, 5.0, 6.4, 'cpbWWbpc', 'y', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/kagari.js === 映写技師のカガリ（涼しい目③＋金片目ルーペ・フィルム帯） */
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
      '.bc.tttttnyyynpcbb..',
      '.bctsssssnyyynpcbb..',
      '..aKKKsssnyWyntcbb..',
      '...rWssstnyyyntcbb..',
      '...sssssstnnstbcbb..',
      '...sssssssstttcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bctsssssnyyynpcbb..', '..aKKKsssnyWyntcbb..', '...sssssstnnstbcbb..'],
      2: ['.bcKKssssnyyynpcbb..', '..aKKKsssnyWyntcbb..', '...rWssstnyyyntcbb..'],
      3: ['.bctsssssnyyynpcbb..', '..atKssssnyyyntcbb..', '...KKsssttnnstbcbb..']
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
        /* 映写フィルムの帯が後ろへたなびく */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4, q.top + 3], 1.15 - t * 0.9, 11 + t * 4, 2.5, 2.8, 'gWhdg', 'y', q.lag * 2.2, 0.35 + t * 0.5));
      }
    });
  }

  /* === art/shio.js === 潮目測りのシオ（深海潜水溶接士・幅広銅潜水兜＋精悍な目②） */
  {
    const head = [
      '......nooyyyon.......',
      '....nnooyyyyyonn.....',
      '...nooyyWWWWWyyon....',
      '..nooyWWWWWWWWWyon...',
      '..noyWWbbbbbbbWWyon..',
      '..noyWbbbbbbbbbWyon..',
      '..noybccccbccbcbyon..',
      '..noybccccbccbcbyon..',
      '..noybcbbcbcbcbbyon..',
      '..noyttttbttccbbbon..',
      '..noKtssssKKstccbon..',
      '..noaKKsKKKWstccbon..',
      '...nojWssjjWsttcbon..',
      '...nossssssssttyon...',
      '...nnooyyyyyyyonn....',
      '....nnnnnnnnnnnn.....',
      '.....nnooyyoonn......'
    ];
    const faces = {
      1: ['..notsssssssstccbon..', '..noaKKsKKKssttcbon..', '...nossssssssttcbon..'],
      2: ['..noKKsssKKKstccbon..', '..noaKKsKKKWstccbon..', '...nojWssjjWsttcbon..'],
      3: ['..notsssssssstccbon..', '..notKssssKKstccbon..', '...noKKsKKsssttcbon..']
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
      key: SL.key('shio'), head, headX: -11, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['lji', 'lji', 'rri', 'oon'], fist: P.fist('y', 'o', 'n', 1), leg: ['lji', 'lji', 'jji', 'oon'],
      boots: P.boots('y', 'o', 'n', 'K'),
      dim: { W: 'l', l: 'j', j: 'i', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'n', r: 'n' },
      back(q) {
        /* 丸みのある銅の潜水ボンベ（q.pipe で滑らかな立体造形） */
        const P1 = [[q.nx + 6.5, q.top + 1.5, 2.3], [q.nx + 6.5, q.top + 8.0, 2.3]];
        q.px(q.pipe(P1, u => u < 0.2 ? ['y', 'y', 'o'] : ['y', 'o', 'n']));
      }
    });
  }

  /* === art/reiji.js === 環状試走のレイジ（白×真紅ヘルメットで青バイクと高コントラスト・精悍な目②） */
  {
    const head = [
      '.....vWWWWWWv.......',
      '...vWWWrWWrrWWv.....',
      '..vWWWrWWWWrrWWv....',
      '.vWWWWWWWWWWrrWWv...',
      '.vWWWwwwwwwwwrWWv...',
      '.vWbbbbbbbbbbwWWv...',
      '.vWbbjjjjjjjbbWWv...',
      '.vWbjjWWWWjjjbWWv...',
      '.vWbttttbttcbbWWv...',
      '.vWKtssssKKstbWWv...',
      '.vWaKKsKKKWstbWWv...',
      '..vwjWssjjWstbwv....',
      '..vwsssssssstwwv....',
      '...vWWWWWWWWWwv.....',
      '....vwwwwwwwvv......',
      '....qrrrrrrrrq......',
      '.....qqrrrrqq.......'
    ];
    const faces = {
      1: ['.vWtsssssssstbWWv...', '.vWaKKsKKKssttWWv...', '..vwsssssssstbwv....'],
      2: ['.vWKKsssKKKstbWWv...', '.vWaKKsKKKWstbWWv...', '..vwjWssjjWstbwv....'],
      3: ['.vWtsssssssstbWWv...', '.vWtKssssKKstbWWv...', '..vwKKsKKssstbwv....']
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
      key: SL.key('reiji'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.6, mount: SL.bikes.cafe,
      arm: ['WWw', 'pcb', 'WWw', 'ccb'], fist: P.fist('W', 'w', 'v'), leg: ['pcb', 'cba', 'wwv', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', y: 'v', j: 'b' },
      back(q) {
        /* 走り続ける真紅のマフラー */
        const t = Math.max(0.2, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 0.38 - t * 0.52, 12 + t * 5, 2.6, 3.6, 'rrqr', 'y', q.lag * 2.2, 0.4 + t * 0.5));
      },
      over(q) {
        const t = Math.max(0.1, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 3.5], 0.85 - t * 0.55, 9 + t * 4, 3.6, 4.4, 'WWwvv', 'r', q.lag * 2.0, 0.25 * q.amp + t * 0.45));
      }
    });
  }

  /* === art/tsuki.js === 月面測量のツキ（幅広船外宇宙兜＋金バイザー＋涼しい目③） */
  {
    const head = [
      '......WWWWWWWw.......',
      '....WWyyyyyyyyWWw....',
      '...WWyWWllllWWyWWw...',
      '..WWyWbbbbbbbbWyWWv..',
      '..WWybcpppppccbyWWv..',
      '..WWybcppccpcbbyWWv..',
      '..WWybcpccpcbcbWWv...',
      '..WWybccbcbbcbcWWv...',
      '..WWybttttttttcWWv...',
      '..WWytsssssssstWWv...',
      '..WWyaKKsKKKsstWWv...',
      '..WWy.pWssppWstWWv...',
      '..WWy.sssssssstWWv...',
      '..WWy..tsssssttyWv...',
      '...WWyyyyyyyyyyWWv...',
      '....WWwwwwwwwwWWv....',
      '.....iiiiiiiiiii.....'
    ];
    const faces = {
      1: ['..WWytsssssssstWWv...', '..WWyaKKsKKKsstWWv...', '..WWy.sssssssstWWv...'],
      2: ['..WWyKKsssKKKstWWv...', '..WWyaKKsKKKWstWWv...', '..WWy.pWssppWstWWv...'],
      3: ['..WWytsssssssstWWv...', '..WWytKssssKKstWWv...', '..WWy.KKsKKssstWWv...']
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
      key: SL.key('tsuki'), head, headX: -11, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['WWw', 'WWw', 'yyn', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['WWw', 'WWw', 'wwv', 'iia'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'y', y: 'n', i: 'a' },
      back(q) {
        /* 丸みのある船外生命維持パック（q.pipe で太い黒輪郭過多を解消） */
        const P1 = [[q.nx + 6.5, q.top + 1.2, 2.4], [q.nx + 6.5, q.top + 7.5, 2.4]];
        q.px(q.pipe(P1, u => u < 0.22 ? ['l', 'y', 'n'] : ['W', 'w', 'v']));
      }
    });
  }

  /* === art/miri.js === 製図番のミリ（白紙区画の製図アンドロイド・輝く金コンパス光輪、目①） */
  {
    const head = [
      '......WWWWWWWw......',
      '....WWWWWwWWWWww....',
      '...WWwWWWWWWWWwWWv..',
      '..WWwWWWwWWWWwWWWv..',
      '..WylyyyyyyyyylWWv..',
      '..WWwWWWWWWWWwWWWv..',
      '..WwWWwWWWWwWWwWWv..',
      '..WwWWwWWWWwWWwWWv..',
      '..WwWWtWWWWtWWwWWv..',
      '..WwKKttKKKttWwWWv..',
      '...wKxssKxxttWwWWv..',
      '...wjWssjjWttWwWWv..',
      '...wsssssssttWwWWv..',
      '....tsssssttuwWWv...',
      '.....uttttu..wWWv...',
      '.............vvv....'
    ];
    const faces = {
      1: ['..WwssttsssttWwWWv..', '...wKKssKKKttWwWWv..', '...wsssssssttWwWWv..'],
      2: ['..WwKKttKKKttWwWWv..', '...wKKssKKxttWwWWv..', '...wjWssjjWttWwWWv..'],
      3: ['..WwssttsssttWwWWv..', '...wsKsssKKttWwWWv..', '...wKKssKKsttWwWWv..']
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
      key: SL.key('miri'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.4,
      skirt: P.skirt('robe', 'WWWWccWWcv', 'y'),
      arm: ['WWw', 'WWw', 'pcb', 'lly'], fist: P.fist('s', 't', 'u'), leg: ['cba', 'cba', 'WWw', 'WWw'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', l: 'y', y: 'c', x: 'j' },
      halo(q) {
        /* 精密製図の輝く金コンパス光輪（miko と同等の明るい l/y 金色） */
        const cx = q.x + 11.0, cy = q.y + 9.0, L = [];
        for (let i = 0; i < 72; i++) {
          const a = i / 72 * Math.PI * 2;
          L.push([Math.round(cx + C(a) * 11.0), Math.round(cy + S(a) * 11.0), S(a) < 0.25 ? 'l' : 'y']);
          if (i % 9 === 0) for (const r of [12.1, 13.1, 14.0]) L.push([Math.round(cx + C(a) * r), Math.round(cy + S(a) * r), i % 18 === 0 && r > 13.5 ? 'x' : r > 13.5 ? 'y' : 'l']);
        }
        q.px(L);
      },
      back(q) {
        /* 製図マント（方眼模様の白と藍の外套） */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 1.4 - t * 1.0, 15 + t * 2, 5.0, 6.4, 'WWwcvWw', 'c', q.lag * 2 - 0.6, 0.22 * q.amp + t * 0.4));
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
