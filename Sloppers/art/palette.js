/* 色。一体につき15色まで。どの色も赤緑青それぞれ32階調に丸める。
   素材は8段（0=輪郭 … 7=照り）を持つが、段どうしで同じ色を分け合い、塗りを3〜5階調に絞る。 */
(function (G) {
  'use strict';
  const SL = G.SL = G.SL || {};
  /* 面の傾き v(-1..1) を段へ変える折れ線 */
  const LUT = {
    body:  [[-1, 1], [-0.2, 1.3], [0.05, 2.3], [0.3, 3.2], [0.55, 4], [0.76, 4.9], [0.9, 5.8], [0.97, 6.6], [1, 7]],
    cloth: [[-1, 1.2], [-0.25, 1.8], [0, 2.6], [0.22, 3], [0.5, 3.6], [0.72, 4.3], [0.92, 4.9], [1, 5.2]],
    metal: [[-1, 3], [-0.7, 2.4], [-0.3, 1.2], [0, 1.8], [0.25, 3], [0.48, 4.4], [0.66, 6.4], [0.8, 6.8], [0.9, 5], [1, 4]],
    wet:   [[-1, 1], [-0.3, 1.2], [0, 2], [0.24, 3], [0.5, 4], [0.74, 4.8], [0.9, 5.6], [0.97, 6.6], [1, 7]],
    even:  [[-1, 3], [1, 3]],
    /* 明部・中間・影をはっきり分ける。丸い物の立体を出す */
    solid: [[-1, 1], [-0.45, 1], [-0.2, 2], [0.12, 3], [0.42, 4], [0.68, 5], [0.88, 6], [0.97, 6.6], [1, 7]],
    flat:  [[-1, 2], [0, 3], [0.6, 4], [1, 5]]
  };
  const sets = {
    /* 用心棒のセン 15色 */
    sen: { K: '181018', a: '4a1018', b: 'a53910', c: 'e77321', p: 'ffad42', y: 'ffe784', W: 'ffffff', w: '9ca5ce', s: 'ffd6a5', t: 'f78c52', u: 'ad4a29', i: '18296b', j: '396bce', q: '8c1029', r: 'de2939' },
    /* 堀番のロルフ 15色 */
    rolf: { K: '101018', a: '31211a', b: '6b4229', c: 'a56b39', y: 'f7c652', s: 'ffce9c', t: 'd68c5a', u: '844a31', d: '39425a', g: '7384a5', h: 'b5c6de', W: 'ffffff', n: 'a5631a', i: '182963', j: '3152bd' },
    /* 鳥追いのイト 15色 */
    ito: { K: '10181c', a: '102a31', b: '1c5a5a', c: '31947b', p: '84d694', y: 'ffe79c', o: 'd6a54a', n: '8c5a29', s: 'ffd6b5', t: 'ef8c63', u: 'a54a39', W: 'ffffff', w: 'a5bdd6', j: '396bce', i: '18296b' },
    /* 墓守のバズ 15色 */
    baz: { K: '10101c', a: '291c42', b: '4a3173', c: '7b52a5', p: 'c69cde', W: 'ffffff', w: 'b5bdd6', v: '6b7394', s: 'e7ceDe'.toLowerCase(), t: 'b584a5', u: '6b426b', j: 'e79c21', r: 'c62942', q: '6b1831' },
    /* 飛脚のミケ 15色 */
    mike: { K: '181014', a: '3a1c21', b: '9c4221', c: 'e78439', p: 'ffbd63', y: 'ffe763', W: 'ffffff', w: 'bdb5ce', v: '736b8c', s: 'ffd6ad', t: 'ef8c5a', u: '9c4231', j: '396bce', i: '18296b', l: '73e7d6' },
    /* 取立てのゴンゾ 15色 */
    gonzo: { K: '0c0c18', a: '181c39', b: '29396b', c: '4a6bb5', p: '9cc6ef', s: 'efb58c', t: 'bd734a', u: '73392a', W: 'ffffff', w: 'b5bdd6', v: '63698c', y: 'ffc639', n: 'a56321', j: '3152bd' },
    /* 荷揚げのドガ 15色 */
    doga: { K: '100e1a', a: '4a1a24', b: '94382c', c: 'd4702f', p: 'f2b45a', s: '9cc4a8', t: '5f938c', u: '365a6a', W: 'fff6e2', w: 'd8c49c', v: '8f7868', i: '232a52', j: '40609a', y: 'eebb48', n: '935a2e' },
    /* 夜警のナット 15色 */
    natt: { K: '0e1018', a: '1b2c3a', b: '2c4c58', c: '4a7a7c', p: '8ab8a4', n: '86552c', y: 'd89e40', l: 'f4d88c', d: '3a3f52', g: '5e6678', h: 'a2abb6', W: 'fff6e2', o: 'f08a34', r: 'b0402e', x: 'ffe8a0' },
    /* 鐘つきのミコト 15色 */
    miko: { K: '15101c', W: 'fffaf0', w: 'd6cab6', v: '948698', y: 'ecbe4c', n: 'a2692e', l: 'fbe6a0', q: '581a34', r: 'a23448', s: 'f6d2ac', t: 'd4906c', u: '8a5044', h: 'b4c2de', g: '6f7cab', j: '3f62b8' },
    /* 天気読みのシギ 15色 */
    shigi: { K: '120e18', a: '38222e', b: '69393a', c: '9a5e48', g: '3a4470', s: 'e6b088', t: 'b6744f', u: '6e3a30', y: 'e4b248', o: 'c4642f', m: '2d6664', l: '78b69c', W: 'fff6e2', w: 'cabda6', j: '3d8260' },
    /* 炭焼きのオルガ 15色 / 渡し守のトト 15色 / 古物商のカロ 15色 / 日招きのアマネ 14色 */
    orga: { K: '140e14', a: '3a1620', b: '742a34', c: 'b04a44', p: 'e08a68', s: 'f0bc94', t: 'c07c58', u: '7a4234', W: 'fff4e0', w: 'c8b8a0', n: '5e3c28', o: 'a87440', y: 'e8b850', i: '1c3c38', j: '3c7c62' },
    toto: { K: '12100e', a: '2c1c1a', b: '5a3a2c', c: '8c6040', p: 'b88c58', s: 'f0dcb4', t: 'c8a47c', u: '8a6450', W: 'fffaf0', w: 'b8c4cc', i: '1e2c50', j: '3a6ca8', r: 'c04438', q: '6c1c30', y: 'e8b848' },
    karo: { K: '0e0c16', a: '1e1a30', b: '3a3054', c: '5e4e7c', p: '9484b0', s: 'f0e6c8', t: 'c0ac8c', u: '7c6a60', W: 'fffcf0', r: 'b83a50', q: '5c1a34', y: 'e4b44c', n: '8a5a2c', x: '7cf0d8', j: '2c9a94' },
    amane: { K: '140c18', a: '4a1430', s: 'b06a48', t: '803e34', u: '4c2230', W: 'fffaf0', w: 'd8c8d0', v: '9488a8', y: 'f4c450', n: 'a8662c', l: 'fff0a8', r: 'e05a34', q: '8c2434', j: '3ab0a0' },
    /* 走り鳥 15色 */
    tori: { K: '0c0c18', a: '191a34', b: '28345c', c: '435686', d: '7489a8', i: '2a5f9e', l: '64aecb', q: '661a2c', r: 'bd413a', v: '765848', w: 'c6a87a', W: 'fff6e2', n: '5f5054', h: 'a09082', y: 'ecb440' },
    /* バイク二台 */
    moto: { K: '0c0c14', a: '23232f', b: '424252', g: '6b738c', h: 'b5bdce', W: 'ffffff', w: 'e7d6ad', v: 'a58463', y: 'ffd652', o: 'd64a29', q: '4a1021', r: '9c1c31', s: 'e7524a', m: '215a63', n: '39948c', l: '94e7c6' },
    /* 武器。人の絵とは別に手へ重ねる。8色 */
    arms: { K: '101018', d: '4a5263', g: '848ca5', h: 'bdceE7'.toLowerCase(), W: 'ffffff', n: '7b3910', o: 'c67318', y: 'f7c642' },
    /* 釣銭食い 15色 */
    tsu: { K: '140822', a: '2c1052', b: '52257e', c: '84409a', d: 'bd6598', e: 'f0ac98', W: 'fff4dc', w: 'f0ce94', v: 'bd7e5a', u: '702f50', n: 'a85a24', y: 'f8bc3c', q: '6c1038', r: 'c03246', p: 'ea7c6a' },
    /* 薪割り 15色 */
    ino: { K: '140a1a', a: '2e1438', b: '64263c', c: '9c4832', d: 'cd7e3e', e: 'efbc70', W: 'fff6dc', w: 'f0d49c', v: 'b58858', u: '6e3e4a', p: 'd8705c', q: '822a42', y: 'f8bc38', g: '2e345a', h: '62779a' },
    /* 傘貸し 14色 */
    kas: { K: '160a22', a: '3c1048', b: '801c4a', c: 'c43246', d: 'ea6a40', e: 'fbb468', W: 'fff8dc', w: 'eed8a0', v: 'b89462', u: '7a5450', t: '3e2c52', y: 'fcc83e', m: '2e5244', n: '6e9c4c' },
    /* 湯沸かし番 15色 */
    kam: { K: '0c0a1a', a: '1e1e48', b: '324a72', c: '507c90', d: '94bcae', W: 'fff8dc', m: '561e32', n: 'a04a2c', o: 'da8640', y: 'fcca6c', q: '7c1626', r: 'd64228', p: 'fa9434', w: 'ffeea2', g: '5a8468' },
    /* 鐘呑みドウラン 15色 */
    dou: { K: '0a0812', a: '1d1433', b: '26305a', c: '2a5c68', d: '4f8c74', e: 'a0b87c', f: 'eedca0', W: 'fffaf0', u: '3c1530', v: '7e2f33', w: 'c26a38', h: 'f6b458', r: '4e1c40', s: '8a3440', n: '7a6258' },
    /* 楽長ハチロウ 15色 */
    rai: { K: '120a18', a: '2e1236', b: '62243a', c: 'a04a2c', d: 'd8863a', e: 'f4c66e', W: 'fff6dc', g: '221a4e', h: '3e3c86', i: '6e78be', j: 'b6c0e6', y: '9cf0a4', q: '6c1434', r: 'c43c4c', p: 'f08c80' },
    yur: { K: '100c20', a: '2a2254', b: '4a4c90', c: '7c90c4', d: 'b4cadc', e: 'e4eeec', W: 'ffffff', m: '5a2a38', n: 'a8622c', o: 'eaa83c', y: 'ffe28e', s: 'f4d4bc', t: 'c48c90', q: '1a4458', r: '3a8a88' },
    ver: { K: '0e0818', a: '26123e', b: '42246c', c: '6e3c98', d: 'a868bc', g: '3a4468', h: '7486aa', i: 'b8cce2', W: 'fffaf0', s: 'f2ccb4', t: 'c08088', n: '8a4c28', y: 'f0b840', q: '701030', r: 'c82c48' },
    gan: { K: '0c0a16', a: '1c1a36', b: '343a50', c: '5a606c', d: '8e8e86', e: 'c8c2a2', W: 'fffae6', m: '4a1a2a', n: '8c3c26', o: 'cc7232', y: 'f4c250', r: 'd83a20', p: 'ff8e2c', w: 'fff0a0', j: '2c6e76' },
    /* 灯り盗み 14色 / 底さらい 13色 / 殻かぶり 15色 / 道しるべ 15色 */
    aka: { K: '0e0c1c', a: '1e2440', b: '2f5248', c: '4f8a5a', d: '8cbc68', e: 'd4e69a', W: 'fff8e0', m: '4a2230', n: '8e3c3a', o: 'c86a3c', y: 'ffc83c', w: 'fff0a0', q: '5a1636', r: 'b83a48' },
    sok: { K: '0a0e1a', a: '1a2340', b: '2a4560', c: '4a7480', d: '8cb0a4', m: '4a2418', n: '8a4a22', o: 'cc8a34', y: 'f2c65c', w: 'fff2b0', W: 'ffffff', g: '5c9a7a', p: '38a89a', e: '9af0d0' },
    kar: { K: '100c14', a: '2a2038', b: '3e5430', c: '7a9438', d: 'b8c858', e: 'eeeaa0', m: '6a2434', n: 'b84a34', o: 'ec8a48', p: 'f8c480', W: 'fff6e6', t: 'd8ccc4', u: '9a8aa0', v: '5e5274', y: 'ffc63a' },
    mic: { K: '0e0c18', a: '26223c', b: '464460', c: '706e84', d: 'a4a2a6', e: 'd8d4c4', W: 'fffaec', g: '2c4a3c', h: '567c44', i: '98b054', n: '6a3e2a', o: 'b07c3c', y: 'ecc868', r: 'c03440', q: '701c34' },
    hac: { K: '180821', a: '5a1042', b: '9c2142', c: 'd64a39', d: 'f78c52', e: 'ffce94', W: 'ffffff', u: '7b3952', v: 'ce7b73', w: 'ffd6bd', o: '522918', n: 'a56329', y: 'ffbd39', g: '4a5284', i: 'adb5de' }
  };
  const inks = {
    /* 点図の色は SL.key がこの並びから引く。形に塗らない素材も消さない */
    sHair: ['body', 'sen', 'a a b b c c p y'], sInd: ['body', 'sen', 'K i i j j j w W'], sWht: ['cloth', 'sen', 'i w w w W W W W'], sSkin: ['body', 'sen', 'a u t t s s s W'], sRed: ['body', 'sen', 'a q q r r r p y'],
    aSteel: ['metal', 'arms', 'K d d g g h h W'], aWood: ['body', 'arms', 'K n n o o o y y'], aEdge: ['flat', 'arms', 'g g h h h W W W', 0.4],
    sFlare: ['flat', 'sen', 'r r r r c y y y', 0.6],
    kHair: ['body', 'rolf', 'a a b b c c y y'], kSkin: ['body', 'rolf', 'a u t t s s s W'], kIron: ['metal', 'rolf', 'K d d g g h h W'], kCape: ['cloth', 'rolf', 'K i i j j j g h'], kGold: ['metal', 'rolf', 'K u n n y y W W'], kMoon: ['flat', 'rolf', 'g h h h h W W W', 0.4],
    iHair: ['body', 'ito', 'K a a b b c p p'], iStraw: ['body', 'ito', 'K n n o o y y W'], iSkin: ['body', 'ito', 'a u t t s s s W'], iCloth: ['cloth', 'ito', 'K i j j w w W W'],
    zCoat: ['cloth', 'baz', 'K a b b c c p W'], zHair: ['body', 'baz', 'K a v v w w W W'], zSkin: ['body', 'baz', 'a u t t s s s W'], zRed: ['body', 'baz', 'K q q r r j j W'],
    mHair: ['body', 'mike', 'K a b b c c p y'], mCoat: ['cloth', 'mike', 'K i i j j l l W'], mSkin: ['body', 'mike', 'a u t t s s s W'], mWht: ['cloth', 'mike', 'K v v w w W W W'],
    gHair: ['body', 'gonzo', 'K a b b c c p p'], gCoat: ['cloth', 'gonzo', 'K v v w w W W W'], gSkin: ['body', 'gonzo', 'a u t t s s s W'], gGold: ['metal', 'gonzo', 'K u n n y y W W'], gInk: ['flat', 'gonzo', 'K K K j j j j W'],
    kaHair: ['body', 'doga', 'K a b b c c p W'], kaSkin: ['body', 'doga', 'K i u t t s s W'], kaBone: ['cloth', 'doga', 'K v v w w W W W'], kaCloth: ['cloth', 'doga', 'K i i j j j y W'], kaGold: ['solid', 'doga', 'K n n y y y W W'],
    naBody: ['solid', 'natt', 'K a b c c p p W'], naGold: ['solid', 'natt', 'K n n y y l l W'], naIron: ['solid', 'natt', 'K d g g h h W W'], naLamp: ['flat', 'natt', 'K r r o o x x W'],
    miWhite: ['cloth', 'miko', 'K v v w w W W W'], miGold: ['solid', 'miko', 'K n n y y l l W'], miRed: ['cloth', 'miko', 'K q q r r r y W'], miSkin: ['body', 'miko', 'q u t t s s s W'], miHair: ['body', 'miko', 'K g g h h h W W'], miEye: ['flat', 'miko', 'K j j j j j W W'],
    shHat: ['body', 'shigi', 'K a b b c c y W'], shSkin: ['body', 'shigi', 'a u t t s s s W'], shPon: ['cloth', 'shigi', 'K b o o y y W W'], shGrn: ['cloth', 'shigi', 'K g m m l l w W'], shEye: ['flat', 'shigi', 'K j j j j j W W'],
    orHair: ['body', 'orga', 'K a b b c c p W'], orSkin: ['body', 'orga', 'a u t t s s s W'], orWht: ['cloth', 'orga', 'K w w w W W W W'], orHide: ['cloth', 'orga', 'K n n o o o y W'], orCloth: ['cloth', 'orga', 'K i i j j j W W'],
    toFur: ['body', 'toto', 'K a b b c c p W'], toBelly: ['body', 'toto', 'a u t t s s s W'], toCloth: ['cloth', 'toto', 'K i i j j j w W'], toRed: ['cloth', 'toto', 'K q q r r r y W'],
    koCoat: ['cloth', 'karo', 'K a b b c c p W'], koBone: ['body', 'karo', 'a u t t s s s W'], koRed: ['cloth', 'karo', 'K q q r r r y W'], koGold: ['solid', 'karo', 'K n n y y y W W'], koEye: ['flat', 'karo', 'K j j x x x W W'],
    amHair: ['body', 'amane', 'K v v w w W W W'], amSkin: ['body', 'amane', 'K u t t s s y W'], amRobe: ['cloth', 'amane', 'K a q q r r y W'], amGold: ['solid', 'amane', 'K n n y y l l W'], amEye: ['flat', 'amane', 'K j j j j j W W'],
    trFea: ['solid', 'tori', 'K a a b b c d W'], trFar: ['solid', 'tori', 'K a a a a b c d'], trNeck: ['solid', 'tori', 'K a i i i l l W'], trRed: ['solid', 'tori', 'K q q r r r w W'], trBone: ['solid', 'tori', 'K v v w w w W W'], trLeg: ['solid', 'tori', 'K n n h h h w W'], trEye: ['flat', 'tori', 'K v y y y y W W'],
    vIron: ['metal', 'moto', 'K a b g g h h W'], vRed: ['metal', 'moto', 'K q q r r s s W'], vMint: ['metal', 'moto', 'K m m n n l l W'], vBox: ['cloth', 'moto', 'K v v w w W W W'], vLamp: ['flat', 'moto', 'K o o o y y y W'],
    tSkin: ['solid', 'tsu', 'K a b c c d e W'], tBack: ['solid', 'tsu', 'K a a b b c d e'], tRefl: ['flat', 'tsu', 'K a b u v c d W'], tBelly: ['solid', 'tsu', 'K a u v v w w W'], tGold: ['solid', 'tsu', 'K u u n n y w W'], tMeat: ['solid', 'tsu', 'K q q r r p p W'], tHole: ['flat', 'tsu', 'K K q q r r p p'],
    bFur: ['solid', 'ino', 'K a b c c d e W'], bBack: ['solid', 'ino', 'K a a a b b c d'], bRefl: ['flat', 'ino', 'K a b u v c d W'], bMane: ['solid', 'ino', 'K a a g g h v w'], bTusk: ['solid', 'ino', 'K u v v w w W W'], bEye: ['flat', 'ino', 'K q p y y w W W'], bNose: ['solid', 'ino', 'K a q q p p w W'],
    mCap: ['solid', 'kas', 'K a b c c d e W'], mRefl: ['flat', 'kas', 'K a t u v w w W'], mSpot: ['solid', 'kas', 'K t u v w w W W'], mStem: ['solid', 'kas', 'K t u v v w W W'], mStemB: ['solid', 'kas', 'K K t t u u v w'], mDark: ['flat', 'kas', 'K K a a t t u v'], mEye: ['flat', 'kas', 'K a b y y w W W'], mMoss: ['solid', 'kas', 'K t m m n n v w'],
    oIron: ['solid', 'kam', 'K a b b c c d W'], oRefl: ['flat', 'kam', 'K a m n o c d W'], oDull: ['solid', 'kam', 'K a a b b c c d'], oCop: ['solid', 'kam', 'K m m n o o y W'], oFire: ['flat', 'kam', 'K q r r p y w W', 0.8], oHole: ['flat', 'kam', 'K K a m q r p y'], oPat: ['flat', 'kam', 'K a b g g c d W'],
    raFur: ['solid', 'rai', 'K a b c c d e W'], raBack: ['solid', 'rai', 'K a a b b c d e'], raMane: ['solid', 'rai', 'K g g h h i j W'], raManeB: ['solid', 'rai', 'K K g g h h i j'], raRefl: ['flat', 'rai', 'K a g h c d e W'], raMeat: ['solid', 'rai', 'K q q r r p p W'], raBone: ['solid', 'rai', 'K b c e e W W W'], raEye: ['flat', 'rai', 'K a y y y W W W', 0.4],
    yuWing: ['solid', 'yur', 'K a b c d e W W'], yuWingB: ['solid', 'yur', 'K a a b b c d e'], yuRobe: ['solid', 'yur', 'K a q q r r d W'], yuGold: ['solid', 'yur', 'K m m n o o y W'], yuSkin: ['solid', 'yur', 'K m t t s s W W'], yuRefl: ['flat', 'yur', 'K a q r c d e W'],
    veCloth: ['solid', 'ver', 'K a a b c c d i'], veLin: ['solid', 'ver', 'K a q q r r t s'], veSteel: ['solid', 'ver', 'K a g g h i i W'], veSkin: ['solid', 'ver', 'K a t t s s W W'], veGold: ['solid', 'ver', 'K q n n y y W W'], veHair: ['solid', 'ver', 'K b g h i i W W'], veRefl: ['flat', 'ver', 'K a b c d d i W'],
    gaIron: ['solid', 'gan', 'K a b b c d e W'], gaDark: ['solid', 'gan', 'K K a a b b c d'], gaRust: ['solid', 'gan', 'K a m n n o y W'], gaBrass: ['solid', 'gan', 'K m n n o y w W'], gaFire: ['flat', 'gan', 'K m r r p y w W', 0.5], gaGlass: ['flat', 'gan', 'K a j j c e W W'],
    dSkin: ['solid', 'dou', 'K a b c c d e f'], dBack: ['solid', 'dou', 'K a a b b c d e'], dRefl: ['flat', 'dou', 'K a r s b c d W'], dBelly: ['solid', 'dou', 'K u u v v w h f'], dWing: ['solid', 'dou', 'K a r r s s w h'], dHorn: ['solid', 'dou', 'K a u n n e f W'], dBell: ['solid', 'dou', 'K a u v w h f W'], dMeat: ['solid', 'dou', 'K u u v s w h W'],
    akSkin: ['solid', 'aka', 'K a b c c d e W'], akBack: ['solid', 'aka', 'K a a b b c d e'], akRefl: ['flat', 'aka', 'K a m n o d w W'], akLeaf: ['solid', 'aka', 'K m m n n o y W'], akBrass: ['solid', 'aka', 'K m n n o y w W'], akMeat: ['flat', 'aka', 'K q q r r o w W'], akLamp: ['flat', 'aka', 'K n o y y w W W', 0.8],
    soCop: ['solid', 'sok', 'K m n n o o y w'], soCopB: ['solid', 'sok', 'K m m n n n o y'], soIron: ['solid', 'sok', 'K a a b b c d W'], soRefl: ['flat', 'sok', 'K a b g n o y w'], soPat: ['flat', 'sok', 'K b g g g d w W'], soGlass: ['flat', 'sok', 'K a b c p e W W', 0.5],
    crSkin: ['solid', 'kar', 'K a b c c d e W'], crBack: ['solid', 'kar', 'K a a b b c d e'], crRefl: ['flat', 'kar', 'K a v n b c d W'], crBelly: ['solid', 'kar', 'K m m n o o p W'], crShell: ['solid', 'kar', 'K v u u t t W W'], crMeat: ['flat', 'kar', 'K m m n n o p W'], crEye: ['flat', 'kar', 'K m y y y W W W'],
    stRock: ['solid', 'mic', 'K a b c c d e W'], stRockB: ['solid', 'mic', 'K a a b b c d e'], stRefl: ['flat', 'mic', 'K a g b c d e W'], stMoss: ['solid', 'mic', 'K a g g h h i W'], stRope: ['solid', 'mic', 'K n n o o y y W'], stPaper: ['cloth', 'mic', 'K c d e W W W W'], stEye: ['flat', 'mic', 'K q r y y W W W'],
    hSkin: ['solid', 'hac', 'K a b c c d e W'], hBack: ['solid', 'hac', 'K a a b b c c d'], hRefl: ['flat', 'hac', 'K a g u v v w W'], hSuck: ['even', 'hac', 'K u u v v w w W'], hRuff: ['cloth', 'hac', 'K g g i i W W W'], hEye: ['flat', 'hac', 'K o n y y e W W'], hDark: ['flat', 'hac', 'K K K a a u u v']
  };
  const defs = {
    ember:  ['flat', '731821 ad2918 e74a18 ff8c21 ffb539 ffde73 fff7b5 ffffff', 1],
    lamp:   ['cloth', '4a1821 8c3921 ce6b29 f79c42 ffc663 ffde8c fff7bd ffffff', 0.8],
    wind:   ['cloth', '10394a 215a6b 39848c 63adad 94d6c6 c6efd6 efffe7 ffffff', 0.5],
    stone:  ['cloth', '181829 29314a 39425a 4a5a6b 63737b 7b8c8c a5ad9c d6d6bd'],
    moss:   ['cloth', '102129 183931 215239 316b42 528c4a 84ad5a b5ce7b e7efb5'],
    pool:   ['flat', '08212e 08314a 104a5a 18636b 318484 6bb5a5 b5e7ce ffffff'],
    wood:   ['cloth', '181018 312121 4a3129 6b4a31 8c6339 ad8452 d6ad73 f7deb5'],
    rope:   ['cloth', '211821 4a3129 7b5231 a57b42 ce9c5a e7c67b f7e7ad ffffff'],
    paper:  ['cloth', '292129 5a4a52 8c7b73 b59c84 dec6a5 efe7c6 fff7e7 ffffff'],
    ink:    ['flat', '101018 181821 212131 313142 424252 5a5a6b 7b7b8c a5a5b5'],
    glassR: ['flat', '390c31 6b1042 a52142 de4a4a f77b63 ffb584 ffdeb5 ffffff', 0.7],
    glassB: ['flat', '10184a 183973 2163a5 319cce 5ac6de 94e7e7 ceffef ffffff', 0.7],
    foam:   ['wet', '10295a 184a8c 2973bd 4a9cde 84c6ef b5e7f7 e7ffff ffffff'],
    leaf:   ['cloth', '12302a 1d4a30 2f6a38 4c8a3e 74a646 a2c258 d0dc80 f4f4b4'],
    pine:   ['cloth', '0c1c2a 14303a 1e4644 2c5e50 44785a 68966c 96b48a c8d8b4'],
    earth:  ['cloth', '2a1a1c 43292a 63403a 86604a a88060 c09a74 d8b88e f0dcb8'],
    snow:   ['cloth', '2a3a5c 43598a 6580ac 8ca6c8 b4cade d6e4ee eef6f8 ffffff'],
    rock:   ['cloth', '1a1c30 2a3048 40485e 5a6474 78828c 9aa2a4 bcc2bc dcdccc'],
    quay:   ['cloth', '241c34 38293e 523a4a 6c4e56 886660 a4806e c4a084 e4c8a0'],
    rust:   ['cloth', '1c1016 34191c 552822 7c3c28 a45830 c87c42 e4a862 f4d498'],
    steel:  ['cloth', '10141e 1e2632 303c48 465660 60727a 82949a a8b6b4 d0d8cc'],
    brick:  ['cloth', '241418 3c2022 5c3030 7c4238 985846 b47458 cc9470 e4b894'],
    dawn:   ['flat', '6b4210 b57b21 e7a531 ffce5a ffe78c fff7bd ffffe7 ffffff', 1]
  };
  const hex = h => [0, 2, 4].map(i => { const v = parseInt(h.slice(i, i + 2), 16) >> 3; return v << 3 | v >> 2; });
  const mats = [null], byName = {};
  const add = (k, lut, ramp, em) => { const m = { id: mats.length, name: k, lut: LUT[lut], ramp, em: em || 0 }; mats.push(m); byName[k] = m; };
  for (const k in inks) { const d = inks[k]; add(k, d[0], d[2].split(' ').map(c => hex(sets[d[1]][c])), d[3]); }
  for (const k in defs) { const d = defs[k]; add(k, d[0], d[1].split(' ').map(hex), d[2]); }
  /* 点図の文字と色の対応。例: SL.key('sen') の 'j' は藍の中間色 */
  SL.key = (set, mat) => { const o = {}; for (const c in sets[set]) for (const k in inks) if (inks[k][1] === set && !o[c]) { const i = inks[k][2].split(' ').indexOf(c); if (i >= 0 && !inks[k][3]) o[c] = [k, i]; } for (const k in inks) if (inks[k][1] === set) inks[k][2].split(' ').forEach((c, i) => { if (!o[c]) o[c] = [k, i]; }); return Object.assign(o, mat || {}); };
  SL.sets = sets; SL.LUT = LUT; SL.mats = mats; SL.M = byName;
})(typeof window !== 'undefined' ? window : globalThis);
