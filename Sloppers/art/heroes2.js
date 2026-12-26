/* Sloppers art pack: heroes2.js (21 new adventurers, Chapter 22 compliant)
   N: piko, tama, kona | R: gama, kippu, mimi | SR: baru, neon, hane
   SSR: penta, yurika, ame | UR: hotaru, garo, mori | LR: sera, kagari, shio | MR: reiji, tsuki, miri */
(function (G) {
  'use strict';
  const SL = G.SL, P = SL.heroPresets, S = Math.sin, C = Math.cos;
  SL.chars = SL.chars || {};

  /* === art/piko.js === 電算冷却のピコ（CRTモニター頭の点検ロボ） */
  {
    const head = [
      '.......y............',
      '.......o............',
      '..appppppppppppca...',
      '.appppppppppppccba..',
      '.apccccccccccccbba..',
      '.apcmmmmmmmmmmcbba..',
      '.apcmllllllllmcbba..',
      '.apcmlmmlmmlmmcbba..',
      '.apcmxxlmxxxlmcbba..',
      '.apcmxxlmxxxlmcbba..',
      '.apcmllllllllmcbba..',
      '.apcmmmmmmmmmmcbba..',
      '.apccccccyoycccbba..',
      '..abbbbbbbbbbbbba...',
      '...aaabbbbbbaaaa....'
    ];
    const faces = {
      1: ['.apcmllllllllmcbba..', '.apcmmmmlmmmmmcbba..', '.apcmllllllllmcbba..'],
      2: ['.apcmxxlmxxxlmcbba..', '.apcmlxxmllxxmcbba..', '.apcmllllllllmcbba..'],
      3: ['.apcmllllllllmcbba..', '.apcmmxlmmlxmmcbba..', '.apcmxlmllmxmmcbba..']
    };
    const torso = ['..oyyyyyo.', '.ooyyoyyon', '.hhggggghd', '.hggxxgggd', '.hggllgggd', '.hgggggggd', '.oyyyyyyon', '.hggggggdd', '.hggg.ggdd', '..dd...dd.'];
    SL.chars.piko = SL.hero({
      key: SL.key('piko'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.3,
      arm: ['hgd', 'hgd', 'cpa', 'yyn'], fist: P.fist('p', 'c', 'b'), leg: ['hgd', 'hgd', 'ggd', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', h: 'g', g: 'd', x: 'l', l: 'm', y: 'o', o: 'n' },
      back(q) {
        /* 冷却コードの尻尾。先がプラグになっている */
        const t = Math.max(0, q.tail), Pp = []; let X = q.nx + 4.5, Y = q.hip;
        for (let i = 0; i < 7; i++) { Pp.push([X, Y, i === 6 ? 1.5 : 1.1]); const g = [0.85, 0.5, 0.1, -0.35, -0.75, -1.0, -0.8][i] + S(q.lag - i * 0.65) * q.amp * 0.14 - t * 0.45; X += C(g) * 2.3; Y = Math.min(-2.2, Y + S(g) * 2.3); }
        q.px(q.pipe(Pp, u => u > 0.84 ? ['y', 'o', 'n'] : ['h', 'g', 'd']));
      }
    });
  }

  /* === art/tama.js === 傘張りのタマ（狐の獣人・和装職人） */
  {
    const head = [
      '..cc...........cc...',
      '.cppc.........cppc..',
      '.cpstccbbbbbccstpc..',
      '.cpstccppppcccstcb..',
      '..cbcppppcpccccbbb..',
      '..bcpppcpcccpcccbb..',
      '.bcppcpccccpcccbbb..',
      '.bcpccccccccccbcbb..',
      '.bcKKKccKKKKccbcb...',
      '..bKWcccKWWWccbcbb..',
      '..rWWccsrrWWccbcbb..',
      '.ssssccssssstccbbb..',
      '.ssstKKstssstccbb...',
      '..ttssssssttucbb....',
      '...utttttttuuab.....'
    ];
    const faces = {
      1: ['.bccccccccccccbcb...', '..bKKKccKKKKccbcbb..', '..ccccccscccccbcbb..'],
      2: ['.bKKKcccKKKKccbcb...', '..bKKcccKKWWccbcbb..', '..rWWccsrrWWccbcbb..'],
      3: ['.bccccccccccccbcb...', '..bcKccccKKcccbcbb..', '..bKKcscKKccccbcbb..']
    };
    const torso = ['..WWjjjjW.', '.ijWWjjjji', '.ijjWWjjji', '.ijjjjjjji', '.ijjjjjjji', '.rrooooorr', '.nooooooon', '.nooooooon', '.nooo.ooon', '..ii...ii.'];
    SL.chars.tama = SL.hero({
      key: SL.key('tama'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.2,
      skirt: P.skirt('short', 'nooooooonn', 'n'),
      arm: ['jji', 'jji', 'jji', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('o', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', j: 'i', o: 'n', r: 'a' },
      back(q) {
        /* ふわふわの狐尾。先だけ白い */
        const t = Math.max(0, q.tail), Pp = []; let X = q.nx + 4.5, Y = q.hip;
        for (let i = 0; i < 8; i++) { Pp.push([X, Y, [2.0, 2.7, 3.2, 3.3, 3.0, 2.5, 1.8, 1.0][i]]); const g = [0.45, 0.1, -0.35, -0.75, -0.95, -0.8, -0.5, -0.2][i] + S(q.lag - i * 0.55) * q.amp * 0.12 - t * 0.3; X += C(g) * 2.2; Y = Math.min(-2.5, Y + S(g) * 2.2); }
        q.px(q.pipe(Pp, u => u > 0.7 ? ['W', 'W', 'w'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/kona.js === 粉ひきのコナ（製粉職人・ふんわり白帽とエプロン） */
  {
    const head = [
      '.....WWWWWWWw.......',
      '...WWWWWWWWWWww.....',
      '..WWwWWWWWWWwwvv....',
      '..WWWWWWWWWWwwwv....',
      '...wwwwwwwwwvvv.....',
      '..bbcppppcccbbbb....',
      '.bcppppccccccbcbb...',
      '.bcpccbccpccbccbcb..',
      '.bccbccppcbccbccbb..',
      '.cb.tctcttbccpcbcb..',
      '.bcKKttKKKtbcpccbb..',
      '..bKWsstKWWtbcpcb...',
      '...jWsstjjWttbccb...',
      '...ssssssssttbcbb...',
      '....tsssssttu.bb....'
    ];
    const faces = {
      1: ['.bcssttssstbcpccbb..', '..bKKsstKKKtbcpcb...', '...ssssssssttbccb...'],
      2: ['.bcKKttKKKtbcpccbb..', '..bKKsstKKWtbcpcb...', '...jWsstjjWttbccb...'],
      3: ['.bcssttssstbcpccbb..', '..bsKsstsKKtbcpcb...', '...KsssKKssstbccb...']
    };
    const torso = ['..rrWWrrq.', '.ijrrrrqji', '.ijjWWjjji', '.ijWWWWjji', '.ijWWWWjji', '.vvWWWWvvv', '.WWWWWWwwv', '.WWwwWWwwv', '.WWww.WWwv', '..vv...vv.'];
    SL.chars.kona = SL.hero({
      key: SL.key('kona'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'WWWWwwWWwv', 'v'),
      arm: ['jji', 'jji', 'WWw', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['WWw', 'jji', 'jji', 'ccb'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', j: 'i', r: 'q' },
      back(q) {
        const t = Math.max(0, q.tail), a = 1.38 - t * 1.05, Pp = []; let X = q.x + 15.5, Y = q.y + 12.5;
        for (let i = 0; i < 6; i++) { Pp.push([X, Y, [1.5, 2.0, 2.1, 1.9, 1.4, 0.8][i]]); const g = a + S(q.lag - i * 0.6) * q.amp * 0.1; X += C(g) * 2.0; Y += S(g) * 2.0; }
        q.px(q.pipe(Pp, u => u < 0.16 ? ['r', 'r', 'q'] : ['p', 'c', 'b']));
      }
    });
  }

  /* === art/gama.js === 配管潜りのガマ（カエルの獣人・潜水配管工） */
  {
    const head = [
      '..bppc.....bppc.....',
      '.bpWWpc...bpWWpc....',
      '.bKWKpcbbbcpKWKb....',
      '.bcpppcppppcppcb....',
      '..bccpppyyyppcb.....',
      '..bcgggdyyydggcb....',
      '..bccccpppppcccb....',
      '.bcpppcccccccccbb...',
      '.bcpcccccccccccbb...',
      '.bcKKKccKKKKccbbb...',
      '.bKWcccKWWWcccbbb...',
      '.bcWccccKWccccbbb...',
      '.ssssssssssstttbb...',
      '.stssKKssstttttbb...',
      '..uutttttttttuu.....'
    ];
    const faces = {
      1: ['.bccccccccccccbbb...', '.bKKKcccKKKKccbbb...', '.bccccccccccccbbb...'],
      2: ['.bKKKcccKKKKccbbb...', '.bKKcccKKWWcccbbb...', '.bcWccccKWccccbbb...'],
      3: ['.bccccccccccccbbb...', '.bcKcccccKKcccbbb...', '.bKKccccKKccccbbb...']
    };
    const torso = ['..rrrrrr..', '.yrrrrrryo', '.yyoooooyn', '.yooggooyn', '.yoooooyyn', '.ddgggggdd', '.yooooooyn', '.yooooooyn', '.yooo.ooyn', '..nn...nn.'];
    SL.chars.gama = SL.hero({
      key: SL.key('gama'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['pcb', 'pcb', 'pcb', 'ggd'], fist: P.fist('p', 'c', 'b', 1), leg: ['yyn', 'yyn', 'oon', 'ggd'],
      boots: P.boots('g', 'd', 'K', 'K'),
      dim: { W: 's', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'n', g: 'd' },
      back(q) {
        /* 背中の小型送気ボンベ */
        const L = [];
        for (let y = 0; y < 8; y++) for (let x = 0; x < 4; x++) {
          if ((y === 0 || y === 7) && (x === 0 || x === 3)) continue;
          L.push([Math.round(q.nx + 5 + x), Math.round(q.top + 1 + y), y === 0 ? 'y' : x === 0 ? 'g' : x < 3 ? 'd' : 'K']);
        }
        q.px(L);
      }
    });
  }

  /* === art/kippu.js === 改札番のキップ（レトロ駅員・制帽と腕章） */
  {
    const head = [
      '.....lllllljj.......',
      '...lljjjjjjjjii.....',
      '..ljjjjyyjjjjjii....',
      '..ijjjjyyjjjjjii....',
      '.KiiiiiiiiiiiiiiK...',
      '.KKiKKKKKKKiiiii....',
      '..bccpppcccbbbb.....',
      '.bcppccccbccbbb.....',
      '.bcpcbccbccbcbb.....',
      '.bc.tctcttbccbb.....',
      '.bcKKttKKKtbccbb....',
      '..bKWsstKWWtbcbb....',
      '...jWsstjjWttcbb....',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....'
    ];
    const faces = {
      1: ['.bcssttssstbccbb....', '..bKKsstKKKtbcbb....', '...ssssssssttcbb....'],
      2: ['.bcKKttKKKtbccbb....', '..bKKsstKKWtbcbb....', '...jWsstjjWttcbb....'],
      3: ['.bcssttssstbccbb....', '..bsKsstsKKtbcbb....', '...KsssKKssstcbb....']
    };
    const torso = ['..WWrrWW..', '.ijWrrWjii', '.ljjjjjjii', '.ljjyjjjii', '.ljjjjjjii', '.ljjyjjjii', '.iirrrriii', '.ljjjjjjii', '.ljjj.jjii', '..ii...ii.'];
    SL.chars.kippu = SL.hero({
      key: SL.key('kippu'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      arm: ['lji', 'lji', 'rri', 'WWw'], fist: P.fist('W', 'w', 'a'), leg: ['jji', 'jji', 'jji', 'iii'],
      boots: P.boots('c', 'b', 'a', 'a'),
      dim: { W: 'w', w: 'i', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', l: 'j', j: 'i', y: 'c', r: 'a' },
      back(q) {
        /* 制帽後ろの襟帯と小さな懐中時計鎖の揺れ */
        const t = Math.max(0, q.tail);
        if (t > 0.05) q.px(q.cloth([q.nx + 4, q.top + 5], 1.15 - t * 0.85, 5 + t * 3, 1.4, 1.8, 'rr', 'y', q.lag * 2, 0.3 + t * 0.3));
      }
    });
  }

  /* === art/mimi.js === 留守電番のミミ（フクロウ獣人・電話交換手） */
  {
    const head = [
      '..bb..........bb....',
      '.bpcb..nnnn..bpcb...',
      '.bppcnyyyyyyncppb...',
      '..bcpnyccccyncpb....',
      '..bccpppppppccbb....',
      '.bcpppsssssppccbb...',
      '.bcpsssssssspccbb...',
      '.bcpsttsssttpccby...',
      '.bcKKttssKKKtcbyy...',
      '..bKWssttKWWtccyn...',
      '..jWssyyssjWttcbn...',
      '..ssssysssssttcbb...',
      '...sssssssssttcbb...',
      '....tssssssttubb....',
      '.....utttttuu.......'
    ];
    const faces = {
      1: ['.bcssssssssstcbyy...', '..bKKssttKKKtccyn...', '..ssssysssssttcbb...'],
      2: ['.bcKKttssKKKtcbyy...', '..bKKssttKKWtccyn...', '..jWssyyssjWttcbn...'],
      3: ['.bcssssssssstcbyy...', '..bsKssttsKKtccyn...', '..bKKssyyKKsttcbb...']
    };
    const torso = ['..WWyyWW..', '.qrWWWWrrq', '.qrmWWmrrq', '.qrmyymrrq', '.qrmmmmrrq', '.qrmyymrrq', '.nyyyyyynn', '.qrmmmmrrq', '.qrmm.mmrq', '..qq...qq.'];
    SL.chars.mimi = SL.hero({
      key: SL.key('mimi'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'qrmmrmmrrq', 'y'),
      arm: ['mrr', 'mrr', 'mrr', 'WWs'], fist: P.fist('s', 't', 'u'), leg: ['ccb', 'ccb', 'qrr', 'qrr'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 's', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', m: 'r', r: 'q', y: 'n', j: 'n' },
      back(q) {
        /* 交換手のカールコードが背へ垂れて揺れる */
        const t = Math.max(0, q.tail), Pp = []; let X = q.x + 15.5, Y = q.y + 10.5;
        for (let i = 0; i < 6; i++) { Pp.push([X, Y, i === 5 ? 1.3 : 1.0]); const g = 1.3 - t * 0.9 + S(i * 1.5) * 0.35 + S(q.lag - i * 0.6) * q.amp * 0.14; X += C(g) * 2.1; Y += S(g) * 2.1; }
        q.px(q.pipe(Pp, u => u > 0.82 ? ['y', 'y', 'n'] : ['c', 'b', 'a']));
      }
    });
  }

  /* === art/baru.js === 解体工のバル（クマ獣人・溶接バイザーと安全帯） */
  {
    const head = [
      '..bbb........bbb....',
      '.bpccb.hhhh.bccpb...',
      '.bpcbbhWWWWbhbcpb...',
      '..bbbhggddgghbbb....',
      '..bcchddddddhccb....',
      '.bcpppccccccppccb...',
      '.bcppccccccccccbb...',
      '.bcpccccccccccbbb...',
      '.bcctttbtttcccbbb...',
      '.bKKstttKKKstbbbb...',
      '..bKWssstKWWstbbb...',
      '..csssKKssssttbbb...',
      '..ssssKKssssttub....',
      '...tsssssssttub.....',
      '....uttttttuu.......'
    ];
    const faces = {
      1: ['.bcssssssssstbbbb...', '..bKKssstKKKstbbb...', '..csssKKssssttbbb...'],
      2: ['.bKKstttKKKstbbbb...', '..bKKssstKKWstbbb...', '..csssKKssssttbbb...'],
      3: ['.bcssssssssstbbbb...', '..bsKssstsKKstbbb...', '..cKKsKKssssttbbb...']
    };
    const torso = ['..hooooh..', '.dhoooohhd', '.dghoohggd', '.dgohhoogd', '.dghoohggd', '.oyyyyyyoo', '.dghggghgd', '.dgggggggd', '.dggg.gggd', '..dd...dd.'];
    SL.chars.baru = SL.hero({
      key: SL.key('baru'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.7,
      arm: ['hgd', 'hgd', 'pcb', 'rro'], fist: P.fist('p', 'c', 'b', 1), leg: ['hgd', 'hgd', 'ggd', 'ggd'],
      boots: P.boots('h', 'g', 'd', 'K'),
      dim: { W: 'h', h: 'g', g: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'r' },
      back(q) {
        /* 安全帯の太いフック帯 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 3], 1.25 - t * 0.9, 8 + t * 2, 2.2, 2.6, 'oorr', 'y', q.lag * 2, 0.25 + t * 0.35));
      }
    });
  }

  /* === art/neon.js === 看板吹きのネオン（ガラス細工・ネオン管職人） */
  {
    const head = [
      '......bcppcb........',
      '....bbcppppccb......',
      '...bcpppcccppcb.....',
      '..bcpccjjjjjccbb....',
      '.bcpcjjxxxxWWjjcb...',
      '.bcpcjxxjjxxjjjcb...',
      '.bcpcjjjjjjjjjccb...',
      '.bcpccppccppccbcb...',
      '.bc.tctcttbccpcbb...',
      '.bcKKttKKKtbcpcbb...',
      '..bKWsstKWWtbcpb....',
      '...jWsstjjWttbcb....',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....',
      '.....uttttuu........'
    ];
    const faces = {
      1: ['.bcssttssstbcpcbb...', '..bKKsstKKKtbcpb....', '...ssssssssttbcb....'],
      2: ['.bcKKttKKKtbcpcbb...', '..bKKsstKKWtbcpb....', '...jWsstjjWttbcb....'],
      3: ['.bcssttssstbcpcbb...', '..bsKsstsKKtbcpb....', '...KsssKKssstbcb....']
    };
    const torso = ['..dgxxgg..', '.dggxxgggd', '.dgooooogd', '.dgoonnogd', '.dgooooogd', '.dgoxooogd', '.nnxxxxnnn', '.dgooooogd', '.dgoo.oogd', '..dd...dd.'];
    SL.chars.neon = SL.hero({
      key: SL.key('neon'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('short', 'dgooooogdd', 'n'),
      arm: ['ggd', 'ggd', 'oon', 'oon'], fist: P.fist('o', 'n', 'd'), leg: ['ggd', 'ggd', 'ggd', 'ddd'],
      boots: P.boots('o', 'n', 'd', 'K'),
      dim: { W: 'x', x: 'j', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', g: 'd', o: 'n' },
      back(q) {
        /* 背負った予備のネオン管2本（シアンとマゼンタが細く光る） */
        const L = [];
        for (let i = 0; i < 11; i++) {
          L.push([Math.round(q.nx + 5 + i * 0.25), Math.round(q.top - 2 + i), i % 3 === 0 ? 'W' : 'x']);
          L.push([Math.round(q.nx + 7 + i * 0.25), Math.round(q.top - 1 + i), i % 3 === 0 ? 'p' : 'c']);
        }
        q.px(L);
      }
    });
  }

  /* === art/hane.js === 補充屋のハネ（ウサギ獣人・角型折りたたみ電動バイク乗り） */
  {
    const head = [
      '...pc........pc.....',
      '..pspc......pspc....',
      '..pspc......pspc....',
      '..pspc.llll.pspc....',
      '..pcplllllllmpcb....',
      '.KmmlWWlllllmmmb....',
      '.mmmmmmmmmmmmmmb....',
      '..bccppppppcccbb....',
      '.bcppcccccpccbbb....',
      '.bc.tctcttbccbbb....',
      '.bcKKttKKKtbccbb....',
      '..bKWsstKWWtbcbb....',
      '...jWsstjjWttcbb....',
      '...ssssssssttcbb....',
      '....tsssssttu.......'
    ];
    const faces = {
      1: ['.bcssttssstbccbb....', '..bKKsstKKKtbcbb....', '...ssssssssttcbb....'],
      2: ['.bcKKttKKKtbccbb....', '..bKKsstKKWtbcbb....', '...jWsstjjWttcbb....'],
      3: ['.bcssttssstbccbb....', '..bsKsstsKKtbcbb....', '...KsssKKssstcbb....']
    };
    const torso = ['..WWllWW..', '.qrWWllWWq', '.qrrWWWWrq', '.qrrllllrq', '.qrrrrrrrq', '.qrrWWrrrq', '.mmmmmmmmm', '.qrrmmmrrq', '.qrr..rrrq', '..mm...mm.'];
    SL.chars.hane = SL.hero({
      key: SL.key('hane'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.2, mount: SL.bikes.compact,
      arm: ['WWw', 'WWw', 'llm', 'rqq'], fist: P.fist('p', 'c', 'b'), leg: ['llm', 'llm', 'mmK', 'WWw'],
      boots: P.boots('l', 'm', 'a', 'a'),
      dim: { W: 'w', w: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'm', r: 'q' },
      back(q) {
        /* まるいウサギ尻尾 */
        const Pp = [[q.nx + 5.5, q.hip, 2.3], [q.nx + 7.2, q.hip - 0.5, 1.9]];
        q.px(q.pipe(Pp, () => ['W', 'W', 'w']));
      }
    });
  }

  /* === art/penta.js === 製氷番のペンタ（ペンギン獣人・冷蔵防寒パーカー） */
  {
    const head = [
      '......bbbbbb........',
      '....bbccccccbb......',
      '...bccccccccccb.....',
      '..bccyyyyyyccccb....',
      '..bcyybbbbcyyccb....',
      '.bccbbbbbbbbcccb....',
      '.bcbbWWWWWbbbccb....',
      '.bcbbWWWWWWbbccb....',
      '.bcbKKWWWKKKbccb....',
      '.bcbKWcWWKWWbccb....',
      '.bcyyWWWWWyybccb....',
      '.boyyoWWWWWWbccb....',
      '..boWWWWWWWWwccb....',
      '...wWWWWWWWWwcb.....',
      '....vwwwwwwvv.......'
    ];
    const faces = {
      1: ['.bcbWWWWWWWWbccb....', '.bcbKKWWWKKKbccb....', '.bcyyWWWWWyybccb....'],
      2: ['.bcbKKWWWKKKbccb....', '.bcbKKcWWKKWbccb....', '.bcyyWWWWWyybccb....'],
      3: ['.bcbWWWWWWWWbccb....', '.bcbwKWWWKKKbccb....', '.bcyyKKWKKyybccb....']
    };
    const torso = ['..rrrrrr..', '.irrrrrqqi', '.illlWWlli', '.iljjWWjji', '.iljjWWjji', '.iljjWWjji', '.vwwwwwwvv', '.iljjjjjji', '.iljj.jjji', '..ii...ii.'];
    SL.chars.penta = SL.hero({
      key: SL.key('penta'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.6,
      arm: ['lji', 'lji', 'jji', 'WWw'], fist: P.fist('c', 'b', 'a'), leg: ['jji', 'jji', 'iii', 'yoo'],
      boots: P.boots('y', 'o', 'g', 'K'),
      dim: { W: 'w', w: 'v', c: 'b', b: 'a', l: 'j', j: 'i', y: 'o', r: 'q' },
      back(q) {
        /* 赤いマフラーの端 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 1], 0.9 - t * 0.9, 6 + t * 4, 2.4, 3.0, 'rrq', 'r', q.lag * 2, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/yurika.js === 滑走路番のユリカ（空路誘導員・飛ぶ鳥 sky 騎乗！） */
  {
    const head = [
      '.....oooooo.........',
      '...ooyyWWyyoo.......',
      '..ooyyWWWWyyor......',
      '..oorrrrrrrroq......',
      '.orWWrrrrrrWWoq.....',
      '.orWjjjjjjjjWoq.....',
      '.orjWWjjjjWWjoq.....',
      '..qjjjjjjjjjjq......',
      '..bcppttttpccb......',
      '..bcKKttKKKtpcb.....',
      '...bKWsstKWWtpcb....',
      '....jWsstjjWttcb....',
      '....ssssssssttcb....',
      '.....tsssssttub.....',
      '......uttttu........'
    ];
    const faces = {
      1: ['..bcssttssstpcb.....', '...bKKsstKKKtpcb....', '....ssssssssttcb....'],
      2: ['..bcKKttKKKtpcb.....', '...bKKsstKKWtpcb....', '....jWsstjjWttcb....'],
      3: ['..bcssttssstpcb.....', '...bsKsstsKKtpcb....', '....KsssKKssstcb....']
    };
    const torso = ['..WWWWWW..', '.ijWWWWjji', '.ijjoojjji', '.ijjoWjjji', '.ijjoojjji', '.ijjjjjjji', '.rroooooor', '.ijjjjjjji', '.ijj..jjji', '..ii...ii.'];
    SL.chars.yurika = SL.hero({
      key: SL.key('yurika'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.3, mount: SL.birds.sky,
      arm: ['jji', 'jji', 'oor', 'WWj'], fist: P.fist('W', 'p', 'b'), leg: ['jji', 'jji', 'jji', 'iii'],
      boots: P.boots('o', 'r', 'q', 'K'),
      dim: { W: 'p', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'r', r: 'q', j: 'i' },
      back(q) {
        /* 飛行マフラー。空を切るので常に後ろへたなびく */
        const t = Math.max(0.25, q.tail);
        q.px(q.cloth([q.nx + 3.5, q.top + 1], 0.35 - t * 0.45, 9 + t * 5, 2.2, 3.0, 'WWoW', 'r', q.lag * 2.2, 0.45 + t * 0.45));
      }
    });
  }

  /* === art/ame.js === 飴細工のアメ（菓子職人・背の高い白コック帽と苺エプロン） */
  {
    const head = [
      '.....WWWWWWw........',
      '....WWWWWWWWw.......',
      '....WWwWWWWww.......',
      '....WWWWWWWWw.......',
      '....WWwWWWWww.......',
      '....rrrrrrrrq.......',
      '....rrmmmrrrq.......',
      '..bbcppppcccbbb.....',
      '.bcpppccccccbcbb....',
      '.bc.tctcttbccpcb....',
      '.bcKKttKKKtbcpcb....',
      '..bKWsstKWWtbcpb....',
      '...oWsstooWttbcb....',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpcb....', '..bKKsstKKKtbcpb....', '...ssssssssttbcb....'],
      2: ['.bcKKttKKKtbcpcb....', '..bKKsstKKWtbcpb....', '...oWsstooWttbcb....'],
      3: ['.bcssttssstbcpcb....', '..bsKsstsKKtbcpb....', '...KsssKKssstbcb....']
    };
    const torso = ['..WWmmWW..', '.rmWWWWmmq', '.rrmWWmmrq', '.rrWWWWrrq', '.rrWWWWrrq', '.yyyyyyyyo', '.rrmWWmmrq', '.rrmWWmmrq', '.rmm..mmrq', '..qq...qq.'];
    SL.chars.ame = SL.hero({
      key: SL.key('ame'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.2,
      skirt: P.skirt('mid', 'rmmWWWWmmq', 'W'),
      arm: ['WWw', 'WWw', 'mmr', 'WWw'], fist: P.fist('s', 't', 'u'), leg: ['WWw', 'WWw', 'mmr', 'rqq'],
      boots: P.boots('m', 'r', 'q', 'q'),
      dim: { W: 'w', w: 'a', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', m: 'r', r: 'q', y: 'o' },
      back(q) {
        /* 飴リボンの結び目と垂れ */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.hip - 1.5], 1.15 - t * 0.9, 7 + t * 3, 2.4, 3.2, 'rmmr', 'W', q.lag * 2, 0.3 + t * 0.4));
      }
    });
  }

  /* === art/hotaru.js === 提灯屋のホタル（和紙行灯の精霊・竹ひご笠と内灯） */
  {
    const head = [
      '........nyn.........',
      '......nnylyyn.......',
      '....nnyllWlloon.....',
      '...nyllWWWWWllon....',
      '..nyolWWWWWWWloyn...',
      '.nyollWWWWWWWlloyn..',
      '.nnnnnnnnnnnnnnnnn..',
      '..aabbccccccbbbaa...',
      '..abccccccccccbaa...',
      '..abKKKccKKKKcbaa...',
      '..abKxKccKxxKcbaa...',
      '..abKKKccKKKKcbaa...',
      '...abccccccccbaa....',
      '....abbbbbbbbaa.....',
      '.....aaaaaaaaa......'
    ];
    const faces = {
      1: ['..abccccccccccbaa...', '..abKKKccKKKKcbaa...', '...abccccccccbaa....'],
      2: ['..abKKccccKKKcbaa...', '..abKxKccKxxKcbaa...', '..abKKKccKKKKcbaa...'],
      3: ['..abccccccccccbaa...', '..abcKccccKKccbaa...', '..abKKccccKKccbaa...']
    };
    const torso = ['..rryyrr..', '.arrrrrqqa', '.abjrrjjba', '.abjjjjjba', '.abjyyljba', '.abjyyljba', '.qrryyyrrq', '.abjjjjjba', '.abjj.jjba', '..aa...aa.'];
    SL.chars.hotaru = SL.hero({
      key: SL.key('hotaru'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('long', 'abjjjjjjba', 'r'),
      arm: ['cba', 'cba', 'rqq', 'yyn'], fist: P.fist('l', 'y', 'o'), leg: ['jji', 'jji', 'WWw', 'WWw'],
      boots: P.boots('o', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'a', l: 'y', y: 'o', o: 'n', c: 'b', b: 'a', j: 'i', r: 'q', x: 'y' },
      back(q) {
        /* 提灯の和紙御札の垂れが二本ひらめく */
        const t = Math.max(0, q.tail);
        for (const d of [0, 1]) q.px(q.cloth([q.nx + 4 + d * 1.5, q.top + 2 + d], 1.2 - t * 0.9 - d * 0.2, 10 + t * 3 - d * 2, 1.8, 2.2, d ? 'wWw' : 'ylW', 'r', q.lag * 2 + d, 0.35 + t * 0.45));
      }
    });
  }

  /* === art/garo.js === 砂止め巡回のガロ（太陽畑保線員・高脚スクランブラー乗り） */
  {
    const head = [
      '....WWWWWWWWw.......',
      '...WWWWWWWWWWwv.....',
      '..WWwWWWWWWWWwwv....',
      '..Wwwyyyyyyyywwv....',
      '..WwyjjWyyjjWyWv....',
      '..WwyjjjyyjjjyWv....',
      '..Wwwyyyyyyyywwv....',
      '..bcppttttpccwwv....',
      '..bcKKttKKKtpwwv....',
      '...bKWsstKWWtwv.....',
      '....jWsstjjWtwv.....',
      '....sssssssstwv.....',
      '....WWWWWWWWWwv.....',
      '.....wwwwwwwvv......',
      '......vvvvvv........'
    ];
    const faces = {
      1: ['..bcssttssstpwwv....', '...bKKsstKKKtwv.....', '....sssssssstwv.....'],
      2: ['..bcKKttKKKtpwwv....', '...bKKsstKKWtwv.....', '....jWsstjjWtwv.....'],
      3: ['..bcssttssstpwwv....', '...bsKsstsKKtwv.....', '....KsssKKsstwv.....']
    };
    const torso = ['..WWvvWW..', '.qrrWWrrqq', '.qrrrrrrqq', '.qrryyrrqq', '.qrjjjjrqq', '.qrrrrrrqq', '.ccyyyyccb', '.qrrrrrrqq', '.qrr..rrqq', '..bb...bb.'];
    SL.chars.garo = SL.hero({
      key: SL.key('garo'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.5, mount: SL.bikes.scram,
      arm: ['rrq', 'rrq', 'WWw', 'pcb'], fist: P.fist('p', 'c', 'b'), leg: ['pcb', 'pcb', 'ccb', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', r: 'q', y: 'c', j: 'a' },
      back(q) {
        /* 砂除け布の端が後ろへ流れる */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.x + 15.5, q.y + 11], 0.85 - t * 0.7, 9 + t * 4, 3.2, 4.0, 'WWwvw', 'v', q.lag * 2, 0.3 + t * 0.45));
      }
    });
  }

  /* === art/mori.js === 苗床番のモリ（温室ドーム植物技師・葉の飾り付き日よけ帽） */
  {
    const head = [
      '.......ll...........',
      '.....lljjl..........',
      '....jjjjjjjj........',
      '..lljjjjjjjjii......',
      '.lWWjjjjjjjjiii.....',
      '.KiiiiiiiiiiiiiiK...',
      '..bccppppcccbbb.....',
      '.bcppccccbccbcbb....',
      '.bcpcbccbccbcbbb....',
      '.bc.tctcttbccpcb....',
      '.bcKKttKKKtbcpcb....',
      '..bKWsstKWWtbcpb....',
      '...jWsstjjWttbcb....',
      '...ssssssssttcbb....',
      '....tsssssttu.b.....'
    ];
    const faces = {
      1: ['.bcssttssstbcpcb....', '..bKKsstKKKtbcpb....', '...ssssssssttbcb....'],
      2: ['.bcKKttKKKtbcpcb....', '..bKKsstKKWtbcpb....', '...jWsstjjWttbcb....'],
      3: ['.bcssttssstbcpcb....', '..bsKsstsKKtbcpb....', '...KsssKKssstbcb....']
    };
    const torso = ['..WWjjWW..', '.ijWWWWjji', '.iljWWjjji', '.iljjjjjji', '.iljyyjjji', '.iljjjjjji', '.nnyyyynnn', '.iljjjjjji', '.iljj.jjji', '..ii...ii.'];
    SL.chars.mori = SL.hero({
      key: SL.key('mori'), head, headX: -10, eyeRow: 10, faces, torso, torsoX: -6, puff: 2.3,
      skirt: P.skirt('mid', 'iljjjjjjji', 'l'),
      arm: ['WWw', 'WWw', 'lji', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['jji', 'jji', 'nna', 'nna'],
      boots: P.boots('y', 'n', 'a', 'a'),
      dim: { W: 'w', w: 'i', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'j', j: 'i', y: 'n' },
      back(q) {
        /* 巻き取った散水ホースを背負う */
        const L = [];
        for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; L.push([Math.round(q.nx + 7 + C(a) * 2.5), Math.round(q.top + 4 + S(a) * 2.8), S(a) < 0 ? 'l' : 'j']); }
        q.px(L);
      }
    });
  }

  /* === art/sera.js === 窯番のセラ（青磁・染付の陶磁器人形） */
  {
    const head = [
      '......lWWl..........',
      '....llWWWWll........',
      '...lWWccccWWj.......',
      '..lWWcWWWWcWWj......',
      '..lWWWWWcWWWWj......',
      '.llWWWWWccWWWji.....',
      '.lWWpWWWWWpWWji.....',
      '.jWWWWWpWWWWWji.....',
      '.jWWcWWWWWcWWji.....',
      '.jKKKWWKKKKWWji.....',
      '..jooWWKKooWWji.....',
      '..vyyWWvKyyWWvi.....',
      '...WWWWWWWWwvi......',
      '...vWWWWWWwwi.......',
      '....vvwwwwvv........'
    ];
    const faces = {
      1: ['.jWWWWWWWWWWWji.....', '..jKKKWWKKKKWji.....', '..vWWWWWWWWWWvi.....'],
      2: ['.jKKWWWWWKKKWji.....', '..jKoWWKKooWWji.....', '..vKyWWvKyyWWvi.....'],
      3: ['.jWWWWWWWWWWWji.....', '..jWKWWWWKKWWji.....', '..vKKWWvKKWWWvi.....']
    };
    const torso = ['..llWWll..', '.ijllWWlji', '.abccWWcba', '.abcyyycba', '.abccyccba', '.abcccccba', '.nyyyyyynn', '.abccWWcba', '.abcc.ccba', '..aa...aa.'];
    SL.chars.sera = SL.hero({
      key: SL.key('sera'), head, headX: -10, eyeRow: 9, faces, torso, torsoX: -6, puff: 2.6,
      skirt: P.skirt('long', 'abccWWccba', 'l'),
      arm: ['lji', 'lji', 'pcb', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['cba', 'cba', 'lji', 'lji'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', l: 'j', j: 'i', o: 'y', y: 'n' },
      back(q) {
        /* 染付の長い陶器帯と金継ぎ文様 */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 2], 1.32 - t * 0.95, 12 + t * 2, 4.6, 5.8, 'cpbWWbpc', 'y', q.lag * 2, 0.25 + t * 0.4));
      }
    });
  }

  /* === art/kagari.js === 映写技師のカガリ（片目ルーペとフィルム帯） */
  {
    const head = [
      '......bccccb........',
      '....bbcpppccbb......',
      '...bcpppcccpccb.....',
      '..bcppccbccppccb....',
      '..cpccbccpccbccb....',
      '.bcpcbccppcbccbcbb..',
      '.bccbccppccbccbcbb..',
      '.bc.tctcttbccpcbbb..',
      '.bcKKttnyyynpccbb...',
      '..bKWssnyWyntpcbb...',
      '...rWssnyyyntbcbb...',
      '...ssssstnnstbcbb...',
      '...ssssssssttcbb....',
      '....tsssssttu.bb....',
      '.....uttttuu........'
    ];
    const faces = {
      1: ['.bcssttnyyynpccbb...', '..bKKssnyWyntpcbb...', '...ssssstnnstbcbb...'],
      2: ['.bcKKttnyyynpccbb...', '..bKKssnyWyntpcbb...', '...rWssnyyyntbcbb...'],
      3: ['.bcssttnyyynpccbb...', '..bsKssnyyyntpcbb...', '...KKssstnnstbcbb...']
    };
    const torso = ['..WWrrWW..', '.dgWWrrWgd', '.dghhrrggd', '.dghyhhggd', '.dghhyhggd', '.dghhhyggd', '.nyyyyyynn', '.dghhhhggd', '.dghh.hhgd', '..dd...dd.'];
    SL.chars.kagari = SL.hero({
      key: SL.key('kagari'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.3,
      arm: ['WWd', 'WWd', 'sst', 'sst'], fist: P.fist('s', 't', 'u'), leg: ['hgd', 'hgd', 'ggd', 'ddd'],
      boots: P.boots('h', 'g', 'd', 'K'),
      dim: { W: 'h', h: 'g', g: 'd', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', y: 'n', r: 'a' },
      back(q) {
        /* 映写フィルムの帯が後ろへたなびく（コマ穴を白点で表現） */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4, q.top + 3], 1.1 - t * 0.9, 11 + t * 4, 2.2, 2.4, 'dWdgd', 'y', q.lag * 2.2, 0.35 + t * 0.5));
      }
    });
  }

  /* === art/shio.js === 潮目測りのシオ（深海・潮力潜水溶接士） */
  {
    const head = [
      '.....nooyyon........',
      '...nnooyyyyonn......',
      '..nooyWWWWWyyon.....',
      '..noyWWWWWWWyon.....',
      '..noyWbbbbWWyon.....',
      '..noybbbbbbbyon.....',
      '..noKKttKKKtyon.....',
      '..noKWssKWWtyon.....',
      '..nojWssjjWtyon.....',
      '..nossssssstyon.....',
      '..nnooyyyyyonn......',
      '...nnnnnnnnnnn......',
      '....nnyoooynn.......',
      '.....nooyoon........',
      '......nnnnn.........'
    ];
    const faces = {
      1: ['..nossttssstyon.....', '..noKKssKKKtyon.....', '..nossssssstyon.....'],
      2: ['..noKKttKKKtyon.....', '..noKKssKKWtyon.....', '..nojWssjjWtyon.....'],
      3: ['..nossttssstyon.....', '..nosKsssKKtyon.....', '..noKKssKKstyon.....']
    };
    const torso = ['..nooyon..', '.ijnooynji', '.iljrrjjji', '.iljrrjjji', '.iljjjjjji', '.iljyyjjji', '.nnooooonn', '.iljrrjjji', '.iljj.jjji', '..ii...ii.'];
    SL.chars.shio = SL.hero({
      key: SL.key('shio'), head, headX: -10, eyeRow: 6, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['lji', 'lji', 'rri', 'oon'], fist: P.fist('y', 'o', 'n', 1), leg: ['lji', 'lji', 'jji', 'oon'],
      boots: P.boots('y', 'o', 'n', 'K'),
      dim: { W: 'l', l: 'j', j: 'i', c: 'b', b: 'a', s: 't', t: 'u', y: 'o', o: 'n', r: 'n' },
      back(q) {
        /* 銅の潜水タンクと送気管 */
        const L = [];
        for (let y = 0; y < 9; y++) for (let x = 0; x < 4; x++) {
          if ((y === 0 || y === 8) && (x === 0 || x === 3)) continue;
          L.push([Math.round(q.nx + 5 + x), Math.round(q.top + 1 + y), y === 0 ? 'y' : x === 0 ? 'o' : 'n']);
        }
        q.px(L);
      }
    });
  }

  /* === art/reiji.js === 環状試走のレイジ（試走ライダー・流線形カフェレーサー乗り） */
  {
    const head = [
      '.....bcccccb........',
      '...bbcpWWpccbb......',
      '..bcppWWWWppccb.....',
      '.bcpppWWWWpppccb....',
      '.bcpccWWWWccpcbb....',
      '.bcjjjjWWjjjccbb....',
      '.bcjWWWWWWjjccbb....',
      '.bcKKstKKKstccbb....',
      '.bcKWssKWWstccbb....',
      '..ajWssjjWstccbb....',
      '..bssssssssstcbb....',
      '..bcppttttpccbb.....',
      '...bccccccccbbb.....',
      '....abbbbbbbba......',
      '.....rrrrrrrr.......'
    ];
    const faces = {
      1: ['.bcssttsssstccbb....', '.bcKKssKKKstccbb....', '..bssssssssstcbb....'],
      2: ['.bcKKstKKKstccbb....', '.bcKKssKKWstccbb....', '..ajWssjjWstccbb....'],
      3: ['.bcssttsssstccbb....', '.bcsKsssKKstccbb....', '..bKKssKKsstccbb....']
    };
    const torso = ['..rrrrrr..', '.arrrrrqqa', '.bcpWWpcba', '.bcpWWpcba', '.bcpyypcba', '.bcpWWpcba', '.vvwwwwvvv', '.bcpccpcba', '.bcp..pcba', '..aa...aa.'];
    SL.chars.reiji = SL.hero({
      key: SL.key('reiji'), head, headX: -10, eyeRow: 7, faces, torso, torsoX: -6, puff: 2.5, mount: SL.bikes.cafe,
      arm: ['pcb', 'pcb', 'WWw', 'ccb'], fist: P.fist('W', 'w', 'v'), leg: ['cba', 'cba', 'wwv', 'bba'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', r: 'q', y: 'v', j: 'b' },
      back(q) {
        /* 走り続ける真紅のマフラー */
        const t = Math.max(0.15, q.tail);
        q.px(q.cloth([q.nx + 4, q.top + 1], 0.4 - t * 0.55, 11 + t * 5, 2.4, 3.2, 'rrqr', 'y', q.lag * 2.2, 0.4 + t * 0.5));
      }
    });
  }

  /* === art/tsuki.js === 月面測量のツキ（船外作業服・金箔バイザー） */
  {
    const head = [
      '.....WWWWWWw........',
      '...WWyyyyyyWWw......',
      '..WWyWllllWyWWw.....',
      '.WWyWbbbbbbWyWWv....',
      '.WWybcppppccyWWv....',
      '.WWybcpccpcbcyWv....',
      '.WWybcKKtKKKcyWv....',
      '.WWybcKWsKWWcyWv....',
      '.WWybcpWspWstyWv....',
      '.WWycssssssstyWv....',
      '.WWyctsssssttyWv....',
      '..WWyyyyyyyyWWv.....',
      '...WWwwwwwwWWv......',
      '....iiiiiiiiii......',
      '.....vvvvvvvv.......'
    ];
    const faces = {
      1: ['.WWybcsstssscyWv....', '.WWybcKKsKKKcyWv....', '.WWycssssssstyWv....'],
      2: ['.WWybcKKtKKKcyWv....', '.WWybcKKsKKWcyWv....', '.WWybcpWspWstyWv....'],
      3: ['.WWybcsstssscyWv....', '.WWybcsKssKKcyWv....', '.WWybcKKsKKstyWv....']
    };
    const torso = ['..iiyyii..', '.vWWyyWWvv', '.vWWllWWvv', '.vWWWWWWvv', '.vWWiiWWvv', '.vWWyyWWvv', '.nnyyyynnn', '.vWWWWWWvv', '.vWW..WWvv', '..ii...ii.'];
    SL.chars.tsuki = SL.hero({
      key: SL.key('tsuki'), head, headX: -10, eyeRow: 6, faces, torso, torsoX: -6, puff: 2.5,
      arm: ['WWw', 'WWw', 'yyn', 'WWw'], fist: P.fist('W', 'w', 'v'), leg: ['WWw', 'WWw', 'wwv', 'iia'],
      boots: P.boots('y', 'n', 'i', 'K'),
      dim: { W: 'w', w: 'v', p: 'c', c: 'b', b: 'a', s: 't', t: 'u', l: 'y', y: 'n', i: 'a' },
      back(q) {
        /* 船外生命維持パックと極小アンテナ */
        const L = [];
        for (let y = -3; y < 8; y++) {
          if (y < 0) { L.push([Math.round(q.nx + 8), Math.round(q.top + y), y === -3 ? 'l' : 'y']); continue; }
          for (let x = 0; x < 4; x++) L.push([Math.round(q.nx + 5 + x), Math.round(q.top + y), x === 0 ? 'W' : x < 3 ? 'w' : 'v']);
        }
        q.px(L);
      }
    });
  }

  /* === art/miri.js === 製図番のミリ（白紙区画の製図アンドロイド・金コンパス光輪） */
  {
    const head = [
      '......WWWWWWw.......',
      '....WWWWWwWWWww.....',
      '...WWwWWWWWWwWWv....',
      '..WWwWWWwWWWWwWWv...',
      '..WnyyyyyyyyyynWv...',
      '..WWwWWWWWWWWwWWv...',
      '..WwWWwWWWWwWWwWv...',
      '..WwWWtWWWWtWWwWv...',
      '..WwKKttKKKtWWwWv...',
      '...wKxssKxxtWWwWv...',
      '...wjWssjjWtWWwWv...',
      '...wssssssstWWwWv...',
      '....tssssstuWWwWv...',
      '.....uttttu.wWWv....',
      '............vvv.....'
    ];
    const faces = {
      1: ['..WwssttssstWWwWv...', '...wKKssKKKtWWwWv...', '...wssssssstWWwWv...'],
      2: ['..WwKKttKKKtWWwWv...', '...wKKssKKxtWWwWv...', '...wjWssjjWtWWwWv...'],
      3: ['..WwssttssstWWwWv...', '...wsKsssKKtWWwWv...', '...wKKssKKstWWwWv...']
    };
    const torso = ['..WWyyWW..', '.abWWWWcba', '.abccWWcba', '.abcpWWpba', '.abcWWWWba', '.abcyyycba', '.nyyyyyynn', '.vWWccWWvv', '.vWW..WWvv', '..vv...vv.'];
    SL.chars.miri = SL.hero({
      key: SL.key('miri'), head, headX: -10, eyeRow: 8, faces, torso, torsoX: -6, puff: 2.2,
      skirt: P.skirt('robe', 'vWWccWWccv', 'y'),
      arm: ['WWw', 'WWw', 'pcb', 'yyn'], fist: P.fist('s', 't', 'u'), leg: ['cba', 'cba', 'WWw', 'WWw'],
      boots: P.boots('p', 'c', 'b', 'a'),
      dim: { W: 'w', w: 'v', s: 't', t: 'u', p: 'c', c: 'b', b: 'a', y: 'n', x: 'j' },
      halo(q) {
        /* 精密製図の分度器風・細い金円と目盛り4点 */
        const cx = q.x + 10.5, cy = q.y + 8.5, L = [];
        for (let i = 0; i < 64; i++) {
          const a = i / 64 * Math.PI * 2;
          L.push([Math.round(cx + C(a) * 10.5), Math.round(cy + S(a) * 10.5), S(a) < 0 ? 'y' : 'n']);
          if (i % 16 === 0) for (const r of [11.6, 12.6]) L.push([Math.round(cx + C(a) * r), Math.round(cy + S(a) * r), 'x']);
        }
        q.px(L);
      },
      back(q) {
        /* 製図マント（方眼模様の白外套） */
        const t = Math.max(0, q.tail);
        q.px(q.cloth([q.nx + 4.5, q.top + 1.5], 1.38 - t * 1.0, 14 + t * 2, 4.8, 5.8, 'WWwcvWw', 'c', q.lag * 2 - 0.6, 0.22 * q.amp + t * 0.4));
      }
    });
  }
})(typeof window !== 'undefined' ? window : globalThis);
