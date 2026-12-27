/* 追加の素材。art/palette.js と同じ作りで、地方の小物・効果・道具の色を足す */
(function (G) {
  'use strict';
  const SL = G.SL, LUT = SL.LUT;
  const hex = h => [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) >> 3; return v << 3 | v >> 2; });
  /* 名前: [面の当たり方, 暗→明の8段, 光る強さ] */
  const defs = {
    /* 草木 */
    oak: ['solid', '10241c 1c3a24 2c5830 447a38 66a042 90c24e c0dc70 eef4a8'],
    oakB: ['solid', '0c1e20 16302a 244c34 36683a 508a44 74ac50 a0c86a d4e49c'],
    maple: ['solid', '2a101c 501a20 822a24 b4422a da6a34 f09848 f8c472 fce8b0'],
    ginkgo: ['solid', '2c1a14 56341a 8a5a20 bc862a deb038 f0d054 f8e88a fcf8cc'],
    fir: ['solid', '0c1826 14283a 1c3e48 2c5854 44765e 6a946e 9cb48c d4dcb4'],
    dead: ['solid', '16121e 2a2430 443a44 605256 7c6c6a 9a8a80 b8aa9a d8ccb8'],
    bamboo: ['solid', '122418 1e3e24 32602e 4e8638 74a848 9ec65e c8de86 eef4c0'],
    bambooY: ['solid', '241e14 443a1e 6e602c 98883c bcac54 d8c878 ecdfa4 faf4d0'],
    cact: ['solid', '10261e 1c4030 2c6040 447e4a 649c54 8cb866 b8d084 e4e8b4'],
    palm: ['solid', '10281e 1a4428 2c6630 488a38 6cac42 98c854 c6e07a f0f4b8'],
    kelp: ['solid', '0a1e22 10342e 1a5038 2c7044 4c9050 78ac5c a8c878 d8e4a4'],
    vine: ['cloth', '10201c 1a3626 2a5230 3e703a 5a8e46 82ac56 b0c874 dce4a4'],
    petal: ['flat', '5a2440 8a3a5a bc5c7a e08aa0 f4b4bc fcd4d0 fff0e8 ffffff'],
    /* 石と土 */
    slab: ['cloth', '20222e 343846 4e525e 6a6e76 888a8c a6a69e c4c0b0 e2dcc8'],
    basalt: ['cloth', '12121e 1e202e 2e3240 424856 5c626e 7c8286 a0a4a0 c8c8bc'],
    sandst: ['cloth', '38201c 5a3424 82502e aa723c c89450 deb46c f0d294 fcecc4'],
    marble: ['cloth', '3a3a4e 5a5c70 80828e a4a4a6 c4c2bc dedacc f2eee0 fffdf4'],
    regol: ['cloth', '16161e 26262e 3c3c44 56565c 747476 949492 b8b6ae dedacc'],
    conc: ['cloth', '1e2028 32343c 4a4c54 66686c 848480 a2a096 c0bcae e0dac8'],
    mud: ['cloth', '1e1618 33251f 4e3828 6c5036 8c6c48 aa8a60 c8aa80 e4cca6'],
    /* 壁と屋根 */
    plas: ['cloth', '4a3a3a 6e5a50 947e6a b8a286 d6c4a2 eadcbc f8f0d6 fffcf0'],
    plank: ['cloth', '1c1418 34221e 523426 724a30 92643e b08250 caa26a e4c690'],
    thatch: ['cloth', '241a18 42301e 685028 8e7236 b09248 ccb064 e2cc88 f4e6b8'],
    tileB: ['cloth', '10141f 1c2432 2c394a 415264 5c6f7e 7e9098 a4b2b0 d0d4c8'],
    tileR: ['cloth', '2a1218 4a1e20 743028 9e4630 c0623c d88452 ecac78 f8d8ac'],
    tileG: ['cloth', '0e2422 183c36 285a4a 3e785a 5c966c 84b482 b0ce9e dce6c4'],
    vermi: ['cloth', '2e0e16 5a161a 8e2420 be3a26 e05a34 f08650 f8b684 fce0bc'],
    ibrick: ['cloth', '1c1218 34201e 543028 764232 965a40 b27654 cc9872 e4be9a'],
    /* 金物 */
    brassM: ['metal', '1c1210 3c2614 684218 98681e c49030 e4b850 f8dc84 fffad0'],
    copM: ['metal', '1e1014 401c18 6c3020 9a4c2c c07040 dc985c f0c48c fcecc8'],
    ironM: ['metal', '0c0e16 1a1e2a 2c3240 424a5a 5e6876 828c94 b0b6b4 e4e4d8'],
    verd: ['cloth', '0e2424 183c3c 28585a 3c7672 5a9488 84b2a0 b4ccb8 e0e6d4'],
    gold: ['solid', '3a1c10 6a3a14 a0641a cc901e ecb830 fad85c fff09a fffdde', 0.12],
    /* 塗り物 */
    carR: ['metal', '240c14 481420 7a1e28 a83030 cc4a3a e4704e f4a878 fce4c4'],
    carB: ['metal', '0c142a 142648 1e4070 2e6094 4a84b0 76a8c4 aaccd4 e4f0ea'],
    carW: ['metal', '24242e 40424e 666872 8e9094 b2b2ae d0cec2 e8e4d4 fffcf0'],
    carY: ['metal', '2c1a10 543214 8a5a18 bc861e dcae2c f0cc50 fae48c fffad0'],
    /* 菓子 */
    choco: ['wet', '1c0e12 341a18 50281e 703c28 905436 ae724c ca9870 e8c8a4'],
    cream: ['cloth', '6a4a50 94706a baa08c d8c4a8 ecdec0 f8f0d8 fffaec ffffff'],
    pinkS: ['wet', '4a1a34 782c4c aa4868 d06c84 ea94a0 f8bcbc ffdcd4 fff6ee'],
    mintS: ['wet', '143a3a 205a54 38806c 58a486 82c4a2 aedcbe d4eed8 f4fcf0'],
    lemon: ['wet', '5a3a14 8c621c bc9028 e0ba3c f4d85c fcec8c fff8c0 fffef0'],
    biscu: ['cloth', '3a201a 603824 8c5a34 b27e48 d0a064 e4c088 f2dcb0 fcf4d8'],
    berry: ['wet', '2a0a1c 520f2a 84183a b4284a d84a5c f07c78 fab4a4 fff0e0'],
    grapeS: ['wet', '20143a 36225a 543680 7650a0 9a74bc bc9cd0 dcc8e4 f8f0f8'],
    /* 氷と水 */
    iceM: ['wet', '16284e 24467a 3c70a4 5e9cc4 8cc4dc b8e0ea def4f4 ffffff', 0.15],
    /* 珊瑚 */
    corR: ['solid', '34101e 641c2c 9c3038 cc4c48 e87860 f6a884 fcd0b0 fff4e4'],
    corV: ['solid', '1e1238 34205a 543682 7852a6 9e78c4 c4a4d8 e2ceea faf4fc'],
    corY: ['solid', '3a2010 6c401a a0681e d09430 ecba4c f8d87c fceeb0 fffce4'],
    shellM: ['solid', '4a3040 74505a a07a78 c8a496 e4c8b0 f4e2cc fcf4e4 ffffff'],
    /* 布 */
    clothR: ['cloth', '300c1a 5c1626 922838 c24248 e06c60 f29c86 fac8ae fff0e0'],
    clothB: ['cloth', '0e1434 1a265c 2a4286 4064a6 6490c0 92b8d4 c0dae4 eef8f8'],
    clothW: ['cloth', '3e3a52 625e76 8a8898 b0aeb4 d0ccc8 e6e2d8 f6f2e8 ffffff'],
    clothG: ['cloth', '0e2620 1a4234 2c644a 468a5e 6cac76 9ac898 c4deb8 ecf6e0'],
    clothY: ['cloth', '34200e 644214 98701c c89c2c e4be48 f4d878 fcecaa fffce0'],
    /* 光る物 */
    neonP: ['flat', '4a0c3a 861866 c42a8a f0509e ff86b4 ffb4cc ffdee4 ffffff', 0.95],
    neonC: ['flat', '08324a 0c5a7a 1688aa 2cb8cc 64e0dc a4f4e6 d8fcf4 ffffff', 0.95],
    neonY: ['flat', '4a2a08 865210 c4841c f0b42c ffd85c ffec96 fff8cc ffffff', 0.95],
    neonG: ['flat', '0a3a1e 146234 24904a 44c05c 80e47a b8f6a0 e0fccc ffffff', 0.9],
    neonR: ['flat', '4a0a10 86121c c41e28 f04438 ff7a5c ffac88 ffdcc0 ffffff', 0.95],
    win: ['flat', '6a3818 a8641e d8942e f4bc48 ffd86c ffe896 fff4c4 ffffff', 0.75],
    winB: ['flat', '143050 1e4c74 306e98 4a94b4 78b8c8 a8d8d8 d4f0e8 ffffff', 0.55],
    wisp: ['flat', '0c2c4c 124e78 1e7ca0 38acbc 70d4d0 acf0e0 dcfcf0 ffffff', 1],
    dark: ['flat', '0a0814 0e0c1a 141224 1c1a30 26243c 343248 46445a 5e5c70'],
    /* 効果 */
    hitW: ['flat', '6a7ab0 94a4cc bccce4 dceaf4 f2fafc ffffff ffffff ffffff', 0.7],
    hitY: ['flat', '8a4a10 c47818 eca62a fcd04c ffea88 fff8c4 ffffff ffffff', 0.85],
    hitR: ['flat', '5a0c18 961c20 d03c28 f46c34 fca04c ffd07c fff0c0 ffffff', 0.9],
    hitB: ['flat', '101a5a 1c3a96 2c68cc 4a9cf0 80c8fc b4e6ff e0f8ff ffffff', 0.85],
    hitG: ['flat', '0c3a22 146034 249048 48bc5c 80dc7c b4f0a0 e0fccc ffffff', 0.8],
    hitV: ['flat', '1c1040 342070 5638a4 8058cc ac84e4 d0b0f4 ecdcfc ffffff', 0.75],
    hitK: ['flat', '08060e 0e0c1a 181428 241e3a 342c50 4a4068 685c84 9084a4'],
    smoke: ['cloth', '3c3a48 545260 6e6c78 8c8a92 a8a6a8 c4c0bc dedad2 f4f0e8'],
    dustM: ['cloth', '4a3c34 685648 88745e a89478 c4b294 dcccb0 eee2cc fcf6e8'],
    /* 戦いの効果の色(js/vfx.js)。暗いふち→本体→明るい芯。W R Y B G V は冒険者の色、Foe は敵だけの色、El の付く物は属性の色 */
    fxW: ['flat', '2c3450 505f7e 7d8ca8 a8b6c8 ccd6dc e8ecea f8f6ee ffffff', 0.6],
    fxR: ['flat', '4c1812 8c2e14 c8501c ee7c2c fca84c fcd080 fff0c4 ffffff', 0.6],
    fxY: ['flat', '48280c 84500e c07e16 e8ac28 fcd050 fce888 fff8cc ffffff', 0.6],
    fxB: ['flat', '10184c 1c3486 2a5cc0 3e8ce8 70bcf8 aadcfc e0f6ff ffffff', 0.6],
    fxG: ['flat', '0c301e 145430 248048 44ac58 7cd074 b4ec9c e6fccc ffffff', 0.6],
    fxV: ['flat', '1c1040 382070 5c38a4 885ccc b088e4 d2b4f4 eee0fc ffffff', 0.6],
    fxFoe: ['flat', '30060e 66101a a41a20 da3428 f4603a fc9464 ffcca4 fff2e4', 0.6],
    fxElF: ['flat', '4a140e 942a0e d4540e f48a1c fcbc38 fce074 fff6c4 ffffff', 0.6],
    fxElW: ['flat', '0a2044 12427a 1a6eae 2a9cd0 58c8e4 9ae6ee d8f8f6 ffffff', 0.6],
    fxElA: ['flat', '0c3a3a 1a6456 30927a 58be98 8edab2 c0f0d0 ecfee8 ffffff', 0.6],
    fxElL: ['flat', '5c3a14 9c6a1c d89c30 f6cc58 fce890 fff8c8 fffff0 ffffff', 0.6],
    fxElD: ['flat', '0a0712 180e26 2c183e 48265e 7040a0 a068cc d2a8ee f6e6ff', 0.6],
    fxDust: ['flat', '3a2e2c 5c4a40 7e6856 a08a70 bea888 d8c6a4 ece0c4 fcf6e4'],
    fxInk: ['flat', '0a0810 14121e 201d2e 302c42 464158 625c76 86809a b0aac0']
  };
  for (const k in defs) { const d = defs[k], m = { id: SL.mats.length, name: k, lut: LUT[d[0]], ramp: d[1].split(' ').map(hex), em: d[2] || 0 }; SL.mats.push(m); SL.M[k] = m; }
  if (SL.mats.length > 1023) throw new Error('素材が多すぎる');

  /* 攻撃が当たる瞬間と所: [ミリ秒, x, y]。所は足もとからの点数 */
  const hero = { attack_punch: [504, -25, -12], attack_kick: [504, -22, -9], attack_bow: [580, -14, -16], attack_gun: [540, -20, -16], attack_magic: [800, -14, -16] };
  if (SL.arms) for (const k in SL.arms) if (SL.arms[k].hit) hero['attack_' + k] = SL.arms[k].hit;
  const rider = {}; for (const k in hero) rider[k] = [hero[k][0], hero[k][1], hero[k][2] - 8]; rider.attack_kick = [480, -23, -3];
  const foe = {}; for (const k in SL.foeKit) foe[k] = SL.foeKit[k].blow;
  SL.blow = { hero, rider, foe };
})(typeof window !== 'undefined' ? window : self);
