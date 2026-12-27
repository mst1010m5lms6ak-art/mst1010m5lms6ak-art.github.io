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
    /* 炭焼きのオルガ 15色 / 日招きのアマネ 14色 */
    orga: { K: '140e14', a: '3a1620', b: '742a34', c: 'b04a44', p: 'e08a68', s: 'f0bc94', t: 'c07c58', u: '7a4234', W: 'fff4e0', w: 'c8b8a0', n: '5e3c28', o: 'a87440', y: 'e8b850', i: '1c3c38', j: '3c7c62' },
    amane: { K: '140c18', a: '4a1430', s: 'b06a48', t: '803e34', u: '4c2230', W: 'fffaf0', w: 'd8c8d0', v: '9488a8', y: 'f4c450', n: 'a8662c', l: 'fff0a8', r: 'e05a34', q: '8c2434', j: '3ab0a0' },
    /* 走り鳥 15色 / 飛ぶ海鳥 14色 */
    tori: { K: '0c0c18', a: '191a34', b: '28345c', c: '435686', d: '7489a8', i: '2a5f9e', l: '64aecb', q: '661a2c', r: 'bd413a', v: '765848', w: 'c6a87a', W: 'fff6e2', n: '5f5054', h: 'a09082', y: 'ecb440' },
    skyb: { K: '0c101a', a: '1e2842', b: '344970', c: '5a7aa6', d: '98b6d4', W: 'f8fbff', w: 'cfdbe8', v: '7d92ae', q: '6e241e', r: 'c85438', s: 'f09a64', n: '8a541e', y: 'eab240', l: 'fff09c' },
    /* バイク二台（既存）＋新型バイク三台＋近未来ホバー二台（各15色） */
    moto: { K: '0c0c14', a: '23232f', b: '424252', g: '6b738c', h: 'b5bdce', W: 'ffffff', w: 'e7d6ad', v: 'a58463', y: 'ffd652', o: 'd64a29', q: '4a1021', r: '9c1c31', s: 'e7524a', m: '215a63', n: '39948c', l: '94e7c6' },
    moto2: { K: '0c0e14', a: '202430', b: '3e4656', g: '6c788e', h: 'b8c4d6', W: 'ffffff', n: '8c5a18', y: 'f0be38', l: 'fff08a', m: '364c34', o: '68844c', i: '1c3474', j: '3868c8', x: '5ce8e0', r: 'd63c34' },
    cyber: { K: '0c101a', a: '1c2438', b: '384664', g: '687c9e', h: 'b4c6de', W: 'f8fcff', w: 'cfd8e6', v: '7c8aa6', q: '7c221c', r: 'dc4a2e', o: 'f49234', y: 'fce068', i: '144e6e', j: '2aa6cc', x: '84f8f4' },
    orbit: { K: '0c101a', a: '182440', b: '2c4472', g: '5e7aa6', h: 'a8c2de', W: 'f8fcff', w: 'd2dce8', v: '7c8ea8', i: '16387c', j: '3270cc', l: '74b2f0', n: '8e5e18', y: 'f2c844', o: 'ec782c', x: '7cf6f4' },
    /* 追加冒険者23人（人間・機械・乗り物構成／各15色以内） */
    piko: { K: '0c1018', a: '343844', b: '686e74', c: 'a8aa9c', p: 'e4e2cc', d: '18203c', g: '2c3e68', h: '5270a2', W: 'ffffff', m: '143a44', l: '38a6b4', x: '8ef4ec', n: '8c4a1c', o: 'd87a2e', y: 'f8cc58' },
    suzu: { K: '12101a', a: '42221e', b: '7a4430', c: 'b66c48', p: 'e6a474', s: 'f8d6b4', t: 'd2946e', u: '864c3a', W: 'fffaf2', w: 'c4cee0', i: '243c6e', j: '3c68b2', l: '74a6de', x: '68ecd8', o: 'ec8232' },
    kona: { K: '140e12', a: '3a1e1a', b: '723e28', c: 'ad6a3e', p: 'dfa26a', s: 'f8d4b0', t: 'd6946c', u: '8c4e38', W: 'fffaf2', w: 'dad0c0', v: '9e9286', i: '2c4a32', j: '568452', q: '7a1c28', r: 'd0423c' },
    mika: { K: '0e1416', a: '14382c', b: '246a4e', c: '46a276', p: '8ed6a8', s: 'f8d8b8', t: 'd29674', u: '865040', W: 'ffffff', w: 'cdd6e2', v: '8492a6', d: '3e4a5e', j: '2c8aa0', x: '78ece6', o: 'dc8238' },
    tetsu: { K: '101016', a: '2a242c', b: '564e58', c: '887e86', s: 'e8b890', t: 'ba7c56', u: '744230', W: 'fffaf0', i: '223866', j: '3c62a0', l: '749ad0', n: '946018', o: 'e0942c', y: 'f8d852', r: 'd0482e' },
    kippu: { K: '0e1018', a: '281c20', b: '5c3e3c', c: '92665c', p: 'c89c8a', s: 'f6cfb0', t: 'd0906c', u: '864c38', W: 'fffaf0', w: 'c4cee0', i: '1e366a', j: '3866b4', l: '70a0e0', y: 'f2c850', r: 'd43c3c' },
    touma: { K: '0e1018', a: '2c3040', b: '5a6278', c: '949eb4', p: 'd4dce8', s: 'f4d2b8', t: 'c89278', u: '7e4e44', W: 'f8fcff', d: '222634', g: '464e64', h: '7c869c', m: '286e44', x: '82f078', y: 'e8c448' },
    gou: { K: '120c14', a: '2c201e', b: '5c4238', c: '906c5c', s: 'dca076', t: 'ac6a48', u: '6c3a2c', W: 'ffffff', w: 'cad4e0', d: '384252', g: '6c788e', q: '841e26', r: 'e4423a', y: 'fae256', o: 'f49634' },
    neon: { K: '120c1c', a: '361442', b: '762880', c: 'be4cb2', p: 'f292dc', s: 'f8d2b4', t: 'd28e72', u: '864a42', W: 'ffffff', d: '2e344a', g: '5c6684', n: '7c4e2c', o: 'c28248', j: '2a94a4', x: '7cf8f0' },
    yuzu: { K: '141014', a: '3e2418', b: '7c482a', c: 'ba7842', p: 'eab06e', s: 'f8d8b4', t: 'd49670', u: '884e3c', W: 'fffcf0', m: '206856', l: '62be9c', n: '9a6614', y: 'f6cc40', r: 'dc4238', i: '223856' },
    fuyu: { K: '0e121c', a: '142646', b: '2e629c', c: '6ca8d8', p: 'b6e0f6', s: 'f8dce6', t: 'd29ca6', u: '865664', W: 'ffffff', w: 'c6d4e4', v: '667c9c', i: '16284c', j: '3666a2', o: 'ec7e30', y: 'f6cc52' },
    yurika: { K: '12101a', a: '423c50', b: '7e7688', c: 'bab4ba', p: 'ece6dc', s: 'f8d4b2', t: 'd2926e', u: '864c3c', W: 'ffffff', q: '7a2818', r: 'd65a24', o: 'f49838', y: 'fce070', i: '1a2a54', j: '385a9c' },
    ame: { K: '16101c', a: '1a4244', b: '307e78', c: '64c0ae', p: 'b2ecd8', s: 'fde0c6', t: 'e0a288', u: '945850', W: 'ffffff', w: 'dcd2dc', q: '7e1e3c', r: 'd84e6e', m: 'f898ac', y: 'f2c054', o: 'c07c2e' },
    shion: { K: '100c1c', a: '2c1646', b: '562c84', c: '8c56bc', p: 'ca9ce8', s: 'f6dad0', t: 'ce9894', u: '84565e', W: 'ffffff', w: 'cfd6e6', v: '848ea8', n: '966820', y: 'f4cc54', j: '328ca8', x: '84f4f0' },
    garo: { K: '140e12', a: '2c1c1c', b: '5a382c', c: '8e5e44', p: 'c48e66', s: 'e4aa7e', t: 'b26e4a', u: '6c3a2c', W: 'f8eed6', w: 'ccbba0', v: '8a7662', q: '6e241c', r: 'bc4c32', y: 'f0ba42', j: '328286' },
    mori: { K: '0e1410', a: '28241e', b: '564c38', c: '887854', p: 'bea878', s: 'f6d6b4', t: 'ce946e', u: '844e3c', W: 'fffcf4', w: 'c8d4c8', i: '1e4a32', j: '428a56', l: '8cd088', n: '6e4426', y: 'e4ba4c' },
    sera: { K: '0e101c', W: 'ffffff', w: 'f0e8da', v: 'b4aec0', a: '14224a', b: '264486', c: '4672be', p: '88b6ee', i: '205c56', j: '4ea090', l: '9ce0cc', q: '583228', n: '986026', y: 'f2c048', o: 'fff2a6' },
    kagari: { K: '120c14', a: '341626', b: '6c243e', c: 'a83c58', p: 'de788c', s: 'f4ceb0', t: 'c88c6c', u: '7c483c', W: 'fffaf2', d: '323646', g: '5e647c', h: '9ea6bc', n: '845820', y: 'ecc04c', r: 'd83838' },
    shio: { K: '0c1218', a: '162234', b: '2a405c', c: '4c6c8c', s: 'ecc29a', t: 'be825c', u: '744434', W: 'f4fcff', i: '144854', j: '2c8692', l: '6ecad0', n: '7c4620', o: 'c87e38', y: 'f4c45c', r: 'e65c28' },
    reiji: { K: '0c0e18', a: '141e44', b: '284284', c: '4672c6', p: '8ab8f4', s: 'f4ccb0', t: 'c88c6c', u: '7e4a3a', W: 'ffffff', w: 'd0d8e8', v: '8490ac', q: '781828', r: 'de3442', y: 'f6cc4c', j: '38528a' },
    tsuki: { K: '100e1c', a: '2c2248', b: '564282', c: '8a6eb6', p: 'c6aee8', s: 'f8d6bc', t: 'd0967a', u: '845048', W: 'ffffff', w: 'cdd4e4', v: '8490ac', n: '8a5c1c', y: 'eec044', l: 'fff098', i: '202e58' },
    miri: { K: '0e101a', W: 'ffffff', w: 'd6dce8', v: '929eb8', s: 'f6e4d8', t: 'ceb0a4', u: '886c6c', a: '18244a', b: '2c4484', c: '4e72b8', p: '8eb2e8', l: 'fff0a6', y: 'f0c650', j: '289474', x: '78f0bc' },
    sora: { K: '10101a', a: '5c3818', b: 'a26c24', c: 'dfa43e', p: 'fadc76', s: 'f8d8b8', t: 'd29472', u: '864e3e', W: 'ffffff', w: 'cad4e4', v: '7c8aa4', i: '183672', j: '3268be', o: 'ec742a', x: '78ecf4' },
    /* 追加冒険者28人（パック3 heroes3.js／人間24・機械4・各15色以内） */
    kenji: { K: '121014', a: '201c26', b: '443e4e', c: '787288', s: 'f2c8a2', t: 'c68860', u: '7c4632', W: 'f8f0dc', w: 'd2c29c', v: '8c785c', q: '6e1822', r: 'ce3834', i: '1e345c', j: '3e669c', x: '5ce082' },
    riko: { K: '120e1c', a: '164458', b: '287e96', c: '52bcc8', p: '9ef0ec', s: 'fde0c6', t: 'da9c82', u: '8c524a', W: 'ffffff', w: 'ccd4e2', v: '7e88a0', n: '9a641c', y: 'f4c440', r: 'de4482', d: '363c52' },
    gen: { K: '120e14', a: '2c2c38', b: '5e6070', c: '9a9ca8', p: 'd8dad8', s: 'e8b48c', t: 'b87852', u: '703e2c', W: 'faf2de', w: 'cabca2', i: '182c4e', j: '32588e', n: '8c4a1c', o: 'e28232', r: 'cc382e' },
    nana: { K: '141014', a: '3c221a', b: '76442c', c: 'b27044', p: 'e4a872', s: 'f8d8b6', t: 'd49672', u: '884e3c', W: 'fbf4e4', w: 'd4c6a8', i: '2c442c', j: '567a48', l: '96ba78', y: 'e8b444', x: '5ac8c4' },
    mako: { K: '120e16', a: '4c1c1c', b: '8e382c', c: 'ce6442', p: 'f6a06e', s: 'f8d6b4', t: 'd4926e', u: '884c3a', W: 'ffffff', w: 'c6d4e4', i: '1c4a76', j: '3c86be', l: '80c8ec', r: 'd83c38', y: 'f2c848' },
    kuroda: { K: '0c0e18', a: '141c38', b: '263664', c: '445c94', p: '7c96c8', s: 'ecc29c', t: 'be825e', u: '744434', W: 'f8fcff', d: '242838', g: '4c546e', n: '8e5e22', y: 'f0c248', j: '2a8ca4', x: '7af4ec' },
    chika: { K: '140e1a', a: '5c1c36', b: 'a43858', c: 'e26878', p: 'fca8ac', s: 'fde0c6', t: 'da9c82', u: '8c524a', W: 'ffffff', i: '1c2444', j: '38487c', n: '9a6418', y: 'f6cc44', l: '56c8e0', x: 'a4f8fc' },
    hayato: { K: '120c16', a: '4e141c', b: '962628', c: 'd84c38', p: 'f89066', s: 'f4ccb0', t: 'c88a68', u: '7e4838', W: 'ffffff', w: 'cad4e2', v: '7c88a2', i: '182a54', j: '32589c', o: 'f2842c', x: '6ef0ec' },
    saya: { K: '0e101a', a: '36405a', b: '6c7a98', c: 'aab6cc', p: 'e4ecf6', s: 'f8d8be', t: 'd0967a', u: '845044', W: 'ffffff', i: '16264e', j: '2c4c8e', l: '6694cc', n: '966418', y: 'f4cc44', x: '68e6dc' },
    rin: { K: '0e101c', a: '222a44', b: '56668e', c: '9cb0d4', p: 'e4ecfa', s: 'f8dac0', t: 'd2987e', u: '865248', W: 'ffffff', w: 'c4d0e2', i: '142c66', j: '2e62be', l: '6ea4e8', n: '94641c', y: 'f2ca4c' },
    jinta: { K: '141012', a: '2c1c16', b: '5c3a2a', c: '8e5e44', p: 'c2906c', s: 'd69468', t: 'a4603e', u: '623224', W: 'f8f0dc', i: '28422c', j: '4e7a48', l: '8eb872', n: '844e20', o: 'e08230', y: 'f4cc50' },
    akira: { K: '101016', a: '363c48', b: '6c7484', c: 'a8b0bc', p: 'e0e4e8', s: 'ecc29c', t: 'c08660', u: '784a38', W: 'fffaf0', i: '264c3e', j: '48846a', l: '86be9e', q: '7c1c24', r: 'e2423c', y: 'f4cc48' },
    shin: { K: '0e1218', a: '182036', b: '304064', c: '546c94', p: '8ea8cc', s: 'f6d8be', t: 'cc9478', u: '825044', W: 'ffffff', w: 'c6e4dc', v: '78aa9e', m: '227458', x: '6ee8a8', r: 'd84044', d: '364054' },
    raito: { K: '0e1218', a: '4c4632', b: '8e8254', c: 'cec082', p: 'f6ecc0', s: 'f6d2b0', t: 'ce906c', u: '844c3a', W: 'f8fcff', i: '1c3a3a', j: '386a64', l: '6ea296', d: '2a3444', g: '526478', x: '6cf4ec' },
    keiko: { K: '121016', a: '422218', b: '82462a', c: 'c07644', p: 'ecb074', s: 'f8d6b2', t: 'd2926c', u: '864c38', W: 'ffffff', n: '966414', y: 'f4c83e', i: '1a586e', j: '3c9eb4', l: '8ce2ec', r: 'e25444' },
    zero: { K: '0e101c', a: '28304c', b: '647094', c: 'acb8d4', p: 'e6eef8', s: 'f2e4dc', t: 'c8b2ae', u: '826c72', W: 'ffffff', i: '182452', j: '304c92', l: '6a90d4', n: '926620', y: 'f0c850', x: '6ef0f4' },
    hana: { K: '141014', a: '341c18', b: '683828', c: 'a06040', p: 'd6966a', s: 'f8d8b8', t: 'd49674', u: '88503e', W: 'fffaf0', w: 'dccca8', v: '9e8c6e', q: '7a1a28', r: 'dc3e42', m: '287a5a', l: '70cc9a' },
    ren: { K: '0c0e18', a: '161c30', b: '2c3858', c: '4e6088', p: '889cc0', s: 'f6d4b8', t: 'cc9072', u: '804c3e', W: 'ffffff', w: 'c8d4e4', v: '7c8ca4', i: '18367c', j: '3268cc', r: 'e0343e', y: 'f2cc4c' },
    daiki: { K: '101018', a: '4e2e16', b: '925c24', c: 'd2943e', p: 'f6cc6c', s: 'f2c69e', t: 'c6865e', u: '7c4632', W: 'ffffff', i: '18467a', j: '3482c8', l: '7cc4f0', n: '8c4218', o: 'ec7c2c', d: '303a4e' },
    taka: { K: '101014', a: '2e2a28', b: '605850', c: '968a7c', p: 'c8b8a4', s: 'ecc09a', t: 'be825e', u: '744634', W: 'f8f4e8', d: '444c58', g: '7c8898', i: '224c34', j: '448458', l: '80ba84', y: 'f2c84a' },
    noa: { K: '0e121c', a: '245074', b: '4488b4', c: '7ec0e4', p: 'c6ecfc', s: 'f8e2d8', t: 'd2a6a0', u: '885e62', W: 'ffffff', w: 'ccd4e2', i: '1a264c', j: '344e8c', n: '9a6818', y: 'f4cc44', x: '6cf092' },
    kaede: { K: '120c18', a: '20203a', b: '383c60', c: '5c628c', p: '949cc4', s: 'fae0c8', t: 'd69c84', u: '8a5248', W: 'ffffff', w: 'd6d0dc', q: '781424', r: 'd8323c', y: 'f4c648', j: '2894a8', x: '7af8f0' },
    raiden: { K: '120e14', a: '424654', b: '7a8090', c: 'b6bcc8', p: 'eef2f8', s: 'e6b48e', t: 'b67854', u: '704030', W: 'fffaf0', d: '3c2218', g: '74422a', n: '8c4a1c', o: 'dc8230', y: 'f6cc4e', r: 'dc4228' },
    yukino: { K: '140e16', a: '5c1e1c', b: 'a43e28', c: 'e27240', p: 'fcae74', s: 'fae0cc', t: 'd6a088', u: '8c564a', W: 'ffffff', w: 'd2dae6', v: '8896ae', q: '68182e', r: 'b8344c', y: 'f6cc4c', i: '203056' },
    nagisa: { K: '0e1218', a: '144248', b: '267a7c', c: '4cb6b0', p: '96eae0', s: 'f4ceb0', t: 'ca8e6c', u: '804a3a', W: 'ffffff', w: 'c6d4e2', i: '16284c', j: '2e528e', n: '964218', o: 'f07e2c', x: '78eef4' },
    saburo: { K: '141012', a: '2c1c16', b: '5c3c28', c: '966846', s: 'dca074', t: 'aa6a44', u: '663626', W: 'faf2de', w: 'd8c49a', v: '98805c', i: '183672', j: '3268b8', l: '70a8e4', o: 'e67c2c', y: 'f6cc4c' },
    takeo: { K: '0e1410', a: '162022', b: '2c4042', c: '5a7c7c', s: 'f0c8a4', t: 'c48864', u: '7a4836', W: 'f8f4e2', w: 'ccc4a8', i: '1c4628', j: '3a8244', l: '78be6a', x: '9ef468', n: '7c5024', o: 'c2883e' },
    komachi: { K: '140e18', a: '58243c', b: '943e62', c: 'dc7ca0', p: 'fac0d4', W: 'ffffff', w: 'd6c6d0', v: '7c6c80', q: '7c1e34', r: 'dc4a5c', n: '8e5420', o: 'd88c38', y: 'f6cc58', j: '2c94aa', x: '84f4f0' },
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
    amHair: ['body', 'amane', 'K v v w w W W W'], amSkin: ['body', 'amane', 'K u t t s s y W'], amRobe: ['cloth', 'amane', 'K a q q r r y W'], amGold: ['solid', 'amane', 'K n n y y l l W'], amEye: ['flat', 'amane', 'K j j j j j W W'],
    trFea: ['solid', 'tori', 'K a a b b c d W'], trFar: ['solid', 'tori', 'K a a a a b c d'], trNeck: ['solid', 'tori', 'K a i i i l l W'], trRed: ['solid', 'tori', 'K q q r r r w W'], trBone: ['solid', 'tori', 'K v v w w w W W'], trLeg: ['solid', 'tori', 'K n n h h h w W'], trEye: ['flat', 'tori', 'K v y y y y W W'],
    skFea: ['solid', 'skyb', 'K a b b c c d W'], skFar: ['solid', 'skyb', 'K a a a b b c d'], skBody: ['solid', 'skyb', 'K v v w w W W W'], skRed: ['solid', 'skyb', 'K q q r r s s W'], skBeak: ['solid', 'skyb', 'K n n y y l l W'],
    vIron: ['metal', 'moto', 'K a b g g h h W'], vRed: ['metal', 'moto', 'K q q r r s s W'], vMint: ['metal', 'moto', 'K m m n n l l W'], vBox: ['cloth', 'moto', 'K v v w w W W W'], vLamp: ['flat', 'moto', 'K o o o y y y W'],
    v2Iron: ['metal', 'moto2', 'K a b g g h h W'], v2Yel: ['metal', 'moto2', 'K n n y y l l W'], v2Olv: ['metal', 'moto2', 'K m m o o l l W'], v2Blu: ['metal', 'moto2', 'K i i j j h h W'], v2Led: ['flat', 'moto2', 'K r r x x x l W'],
    cybIron: ['metal', 'cyber', 'K a b g g h h W'], cybHull: ['solid', 'cyber', 'K v v w w W W W'], cybRed: ['solid', 'cyber', 'K q q r r o y W'], cybThr: ['flat', 'cyber', 'K i i j j x x W', 0.5],
    orbIron: ['metal', 'orbit', 'K a b g g h h W'], orbHull: ['solid', 'orbit', 'K v v w w W W W'], orbBlue: ['solid', 'orbit', 'K i i j j l l W'], orbGold: ['solid', 'orbit', 'K n n o y y W W'], orbThr: ['flat', 'orbit', 'K i i j j x x W', 0.5],
    piCase: ['solid', 'piko', 'K a b b c c p W'], piSuit: ['cloth', 'piko', 'K d d g g h h W'], piScr: ['flat', 'piko', 'K m m l l x x W'], piAmb: ['solid', 'piko', 'K n n o o y y W'],
    szHair: ['body', 'suzu', 'K a b b c c p W'], szSkin: ['body', 'suzu', 'a u t t s s s W'], szCoat: ['cloth', 'suzu', 'K i i j j l w W'], szWire: ['flat', 'suzu', 'K o o x x x W W'],
    knHair: ['body', 'kona', 'K a b b c c p W'], knSkin: ['body', 'kona', 'a u t t s s s W'], knWht: ['cloth', 'kona', 'K v v w w W W W'], knOlv: ['cloth', 'kona', 'K i i j j w w W'], knRed: ['cloth', 'kona', 'K q q r r r w W'],
    mkHair: ['body', 'mika', 'K a b b c c p W'], mkSkin: ['body', 'mika', 'a u t t s s s W'], mkCoat: ['cloth', 'mika', 'K d v w w W W W'], mkTech: ['solid', 'mika', 'K j j x x o o W'],
    teHair: ['body', 'tetsu', 'K a a b b c c W'], teSkin: ['body', 'tetsu', 'a u t t s s s W'], teSuit: ['cloth', 'tetsu', 'K i i j j l l W'], teHelm: ['solid', 'tetsu', 'K n o o y y r W'],
    kpHair: ['body', 'kippu', 'K a b b c c p W'], kpSkin: ['body', 'kippu', 'a u t t s s s W'], kpUni: ['cloth', 'kippu', 'K i i j j l l W'], kpTrim: ['solid', 'kippu', 'K r r y y w w W'],
    tmHair: ['body', 'touma', 'K a b b c c p W'], tmSkin: ['body', 'touma', 'a u t t s s s W'], tmCoat: ['cloth', 'touma', 'K d d g g h h W'], tmSig: ['flat', 'touma', 'K m m x x y y W'],
    goHair: ['body', 'gou', 'K a a b b c c W'], goSkin: ['body', 'gou', 'a u t t s s s W'], goSuit: ['cloth', 'gou', 'K d d g g w w W'], goRed: ['solid', 'gou', 'K q q r r o y W'],
    neHair: ['body', 'neon', 'K a b b c c p W'], neSkin: ['body', 'neon', 'a u t t s s s W'], neSuit: ['cloth', 'neon', 'K d d g g n o W'], neTube: ['flat', 'neon', 'K j j x x x W W'],
    yzHair: ['body', 'yuzu', 'K a b b c c p W'], yzSkin: ['body', 'yuzu', 'a u t t s s s W'], yzSuit: ['cloth', 'yuzu', 'K i m m l l W W'], yzAcc: ['solid', 'yuzu', 'K n r y y W W W'],
    fyHair: ['body', 'fuyu', 'K a b b c c p W'], fySkin: ['body', 'fuyu', 'a u t t s s s W'], fyCoat: ['cloth', 'fuyu', 'K v v w w W W W'], fyTrim: ['solid', 'fuyu', 'K i j o o y y W'],
    ykHair: ['body', 'yurika', 'K a b b c c p W'], ykSkin: ['body', 'yurika', 'a u t t s s s W'], ykHelm: ['solid', 'yurika', 'K q r r o o y W'], ykSuit: ['cloth', 'yurika', 'K i i j j j W W'],
    aeHair: ['body', 'ame', 'K a b b c c p W'], aeSkin: ['body', 'ame', 'a u t t s s s W'], aeWht: ['cloth', 'ame', 'K w w w W W W W'], aeRose: ['cloth', 'ame', 'K q q r r m m W'], aeGold: ['solid', 'ame', 'K o o y y y W W'],
    snHair: ['body', 'shion', 'K a b b c c p W'], snSkin: ['body', 'shion', 'a u t t s s s W'], snCoat: ['cloth', 'shion', 'K v v w w W W W'], snFld: ['solid', 'shion', 'K n y j j x x W'],
    grHair: ['body', 'garo', 'K a b b c c p W'], grSkin: ['body', 'garo', 'a u t t s s s W'], grSand: ['cloth', 'garo', 'K v v w w W W W'], grPon: ['cloth', 'garo', 'K q q r r y j W'],
    moHair: ['body', 'mori', 'K a b b c c p W'], moSkin: ['body', 'mori', 'a u t t s s s W'], moSmock: ['cloth', 'mori', 'K i i j j l l W'], moBoot: ['cloth', 'mori', 'K n n y y w w W'],
    sePorc: ['solid', 'sera', 'K v v w w W W W'], seBlue: ['cloth', 'sera', 'K a b b c c p W'], seJade: ['solid', 'sera', 'K i i j j l l W'], seKiln: ['solid', 'sera', 'K q n n y y o W'],
    kgHair: ['body', 'kagari', 'K a b b c c p W'], kgSkin: ['body', 'kagari', 'a u t t s s s W'], kgFilm: ['cloth', 'kagari', 'K d d g g h h W'], kgBrass: ['solid', 'kagari', 'K n n r y y W W'],
    siHair: ['body', 'shio', 'K a a b b c c W'], siSkin: ['body', 'shio', 'a u t t s s s W'], siSuit: ['cloth', 'shio', 'K i i j j l l W'], siCop: ['solid', 'shio', 'K n o o y y r W'],
    rjArmor: ['solid', 'reiji', 'K a b b c c p W'], rjSkin: ['body', 'reiji', 'a u t t s s s W'], rjSilv: ['solid', 'reiji', 'K v v w w W W W'], rjScarf: ['cloth', 'reiji', 'K q q r r y j W'],
    tsHair: ['body', 'tsuki', 'K a b b c c p W'], tsSkin: ['body', 'tsuki', 'a u t t s s s W'], tsSuit: ['cloth', 'tsuki', 'K v v w w W W W'], tsGold: ['solid', 'tsuki', 'K i n n y y l W'],
    mrWht: ['cloth', 'miri', 'K v v w w W W W'], mrSkin: ['body', 'miri', 'K u t t s s s W'], mrBlue: ['cloth', 'miri', 'K a b b c c p W'], mrGold: ['solid', 'miri', 'K y y l l j x W'],
    srHair: ['body', 'sora', 'K a b b c c p W'], srSkin: ['body', 'sora', 'a u t t s s s W'], srSuit: ['cloth', 'sora', 'K v v w w W W W'], srTrim: ['solid', 'sora', 'K i j o o x x W'],
    e02Hair: ['body', 'kenji', 'K a a b b c c W'], e02Skin: ['body', 'kenji', 'a u t t s s s W'], e02Coat: ['cloth', 'kenji', 'K v v w w W W W'], e02Cap: ['cloth', 'kenji', 'K q q r r x x W'], e02Jean: ['cloth', 'kenji', 'K i i j j j W W'],
    e03Hair: ['body', 'riko', 'K a b b c c p W'], e03Skin: ['body', 'riko', 'a u t t s s s W'], e03Coat: ['cloth', 'riko', 'K v v w w W W W'], e03Acc: ['solid', 'riko', 'K d n y y r r W'],
    e04Hair: ['body', 'gen', 'K a b b c c p W'], e04Skin: ['body', 'gen', 'a u t t s s s W'], e04Apr: ['cloth', 'gen', 'K i i j j w w W'], e04Heat: ['solid', 'gen', 'K n n o o r r W'],
    e05Hair: ['body', 'nana', 'K a b b c c p W'], e05Skin: ['body', 'nana', 'a u t t s s s W'], e05Coat: ['cloth', 'nana', 'K i i j j l l W'], e05Acc: ['solid', 'nana', 'K w y y x x W W'],
    e07Hair: ['body', 'mako', 'K a b b c c p W'], e07Skin: ['body', 'mako', 'a u t t s s s W'], e07Suit: ['cloth', 'mako', 'K i i j j l w W'], e07Cap: ['solid', 'mako', 'K r r y y W W W'],
    e08Hair: ['body', 'kuroda', 'K a b b c c p W'], e08Skin: ['body', 'kuroda', 'a u t t s s s W'], e08Coat: ['cloth', 'kuroda', 'K d d g g n y W'], e08Opt: ['flat', 'kuroda', 'K j j x x x W W'],
    e09Hair: ['body', 'chika', 'K a b b c c p W'], e09Skin: ['body', 'chika', 'a u t t s s s W'], e09Suit: ['cloth', 'chika', 'K i i j j n y W'], e09Holo: ['flat', 'chika', 'K l l x x x W W'],
    e11Hair: ['body', 'hayato', 'K a b b c c p W'], e11Skin: ['body', 'hayato', 'a u t t s s s W'], e11Suit: ['cloth', 'hayato', 'K v v w w W W W'], e11Trim: ['solid', 'hayato', 'K i j o o x x W'],
    e12Hair: ['body', 'saya', 'K a b b c c p W'], e12Skin: ['body', 'saya', 'a u t t s s s W'], e12Uni: ['cloth', 'saya', 'K i i j j l l W'], e12Acc: ['solid', 'saya', 'K n n y y x x W'],
    e14Hair: ['body', 'rin', 'K a b b c c p W'], e14Skin: ['body', 'rin', 'a u t t s s s W'], e14Coat: ['cloth', 'rin', 'K i i j j l w W'], e14Gold: ['solid', 'rin', 'K n n y y W W W'],
    e15Hair: ['body', 'jinta', 'K a b b c c p W'], e15Skin: ['body', 'jinta', 'a u t t s s s W'], e15Coat: ['cloth', 'jinta', 'K i i j j l l W'], e15Acc: ['solid', 'jinta', 'K n n o o y y W'],
    e17Hair: ['body', 'akira', 'K a b b c c p W'], e17Skin: ['body', 'akira', 'a u t t s s s W'], e17Uni: ['cloth', 'akira', 'K i i j j l l W'], e17Trim: ['solid', 'akira', 'K q q r r y y W'],
    e20Hair: ['body', 'shin', 'K a b b c c p W'], e20Skin: ['body', 'shin', 'a u t t s s s W'], e20Coat: ['cloth', 'shin', 'K d v w w W W W'], e20Med: ['solid', 'shin', 'K m m x x r r W'],
    e22Hair: ['body', 'raito', 'K a b b c c p W'], e22Skin: ['body', 'raito', 'a u t t s s s W'], e22Coat: ['cloth', 'raito', 'K i i j j l l W'], e22Opt: ['solid', 'raito', 'K d g x x x W W'],
    e23Hair: ['body', 'keiko', 'K a b b c c p W'], e23Skin: ['body', 'keiko', 'a u t t s s s W'], e23Bib: ['cloth', 'keiko', 'K n n y y r r W'], e23Aqua: ['solid', 'keiko', 'K i i j j l l W'],
    e24Hair: ['body', 'zero', 'K a b b c c p W'], e24Skin: ['body', 'zero', 'a u t t s s s W'], e24Robe: ['cloth', 'zero', 'K i i j j l l W'], e24Gold: ['solid', 'zero', 'K n n y y x x W'],
    e25Hair: ['body', 'hana', 'K a b b c c p W'], e25Skin: ['body', 'hana', 'a u t t s s s W'], e25Coat: ['cloth', 'hana', 'K v v w w W W W'], e25Gear: ['solid', 'hana', 'K q r m m l l W'],
    e28Hair: ['body', 'ren', 'K a b b c c p W'], e28Skin: ['body', 'ren', 'a u t t s s s W'], e28Suit: ['cloth', 'ren', 'K v v w w W W W'], e28Pol: ['solid', 'ren', 'K i j r r y y W'],
    e29Hair: ['body', 'daiki', 'K a b b c c p W'], e29Skin: ['body', 'daiki', 'a u t t s s s W'], e29Suit: ['cloth', 'daiki', 'K i i j j l l W'], e29Rope: ['solid', 'daiki', 'K d n n o o W W'],
    e31Hair: ['body', 'taka', 'K a b b c c p W'], e31Skin: ['body', 'taka', 'a u t t s s s W'], e31Coat: ['cloth', 'taka', 'K i i j j l l W'], e31Met: ['solid', 'taka', 'K d d g g y y W'],
    e32Hair: ['body', 'noa', 'K a b b c c p W'], e32Skin: ['body', 'noa', 'a u t t s s s W'], e32Uni: ['cloth', 'noa', 'K i i j j w w W'], e32Scan: ['solid', 'noa', 'K n n y y x x W'],
    e33Hair: ['body', 'kaede', 'K a b b c c p W'], e33Skin: ['body', 'kaede', 'a u t t s s s W'], e33Red: ['cloth', 'kaede', 'K q q r r w w W'], e33Led: ['solid', 'kaede', 'K y y j j x x W'],
    e34Hair: ['body', 'raiden', 'K a b b c c p W'], e34Skin: ['body', 'raiden', 'a u t t s s s W'], e34Hide: ['cloth', 'raiden', 'K d d g g r r W'], e34Cop: ['solid', 'raiden', 'K n n o o y y W'],
    e36Hair: ['body', 'yukino', 'K a b b c c p W'], e36Skin: ['body', 'yukino', 'a u t t s s s W'], e36Coat: ['cloth', 'yukino', 'K v v w w W W W'], e36Red: ['cloth', 'yukino', 'K i q q r r y W'],
    e37Hair: ['body', 'nagisa', 'K a b b c c p W'], e37Skin: ['body', 'nagisa', 'a u t t s s s W'], e37Suit: ['cloth', 'nagisa', 'K i i j j w w W'], e37Div: ['solid', 'nagisa', 'K n n o o x x W'],
    e38Hair: ['body', 'saburo', 'K a a b b c c W'], e38Skin: ['body', 'saburo', 'a u t t s s s W'], e38Sand: ['cloth', 'saburo', 'K v v w w W W W'], e38Sol: ['solid', 'saburo', 'K i j l l o y W'],
    e39Hair: ['body', 'takeo', 'K a a b b c c W'], e39Skin: ['body', 'takeo', 'a u t t s s s W'], e39Bam: ['cloth', 'takeo', 'K i i j j l x W'], e39Hat: ['solid', 'takeo', 'K n o o w w W W'],
    e40Case: ['solid', 'komachi', 'K a b b c c p W'], e40Wht: ['cloth', 'komachi', 'K v v w w W W W'], e40Red: ['cloth', 'komachi', 'K q q r r n o W'], e40Led: ['flat', 'komachi', 'K y y j j x x W'],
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
