'use strict';
/* ===== 冒険者の見た目(初期の4人)。1人ずつの頭・服・武器・背中。動きの型は sprite.js の MOVE ===== */
(() => {
  const S = SLP, { C, hx, FACE, A, add } = S.SPR, PI = Math.PI;
  /* 顔の文字表。髪は 1〜5、肌は z a b c d、目は e w x y */
  const kin = (hair, eye, skin = C.skin) => ({ 1: [hair, 0], 2: [hair, 1], 3: [hair, 2], 4: [hair, 3], 5: [hair, 4], z: [skin, 0], a: [skin, 1], b: [skin, 2], c: [skin, 3], d: [skin, 4], e: [C.hair, 0], w: [C.cloth, 4], x: [eye, 1], y: [eye, 2] });

  /* =====================================================================
     テツ。額に上げた溶接面、首の手ぬぐい、焦げた革の前掛け、裾を絞った作業ズボン、町工場の大槌
     ===================================================================== */
  const M = {
    1: [C.hair, 0], 2: [C.hair, 1], 3: [C.hair, 2], 4: [C.hair, 3], 5: [C.hair, 4], a: [C.skin, 1], b: [C.skin, 2], c: [C.skin, 3], d: [C.skin, 4], z: [C.skin, 0],
    e: [C.hair, 0], w: [C.cloth, 4], x: [C.eye, 1], y: [C.eye, 2], m: [C.iron, 0], n: [C.iron, 1], o: [C.iron, 2], p: [C.iron, 3], q: [C.iron, 4], g: [C.glass, 0], h: [C.glass, 1], i: [C.glass, 2], j: [C.glass, 4], s: [C.lea, 1], t: [C.lea, 3], r: [C.brass, 3]
  };
  /* 髪と顔。左上の角が (-10, -17) */
  const HEAD = [
    '........233332......',
    '..2...2344433332....',
    '..242234443333332.2.',
    '...244444444333333332',
    '.2224443444333333332',
    '..24434443433333332.',
    '.2443343334333333332',
    '.233b332b333b3333323',
    '.2.3bb32cb332b2332.2',
    '...bccbcccbccb23322.',
    '...bcccccccccb2a32..',
    '...ccccccccccbaca2..',
    '...bccccccccccbab1..',
    '....bcccccccccbba...',
    '.....bcccccccbba....',
    '.......aabbbba......'
  ];
  /* 上げた溶接面。こめかみの蝶番で跳ね上がり、あごの側が前へ突き出す。u 0で上げきり、1で下ろす途中 */
  const visor = (P, x, y, u) => {
    const a = -u * .9, c = Math.cos(a), q = Math.sin(a), hx0 = x + 5, hy0 = y - 12, T = L => L.map(([m, n]) => [hx0 + m * c - n * q, hy0 + m * q + n * c]);
    P.part().poly(T([[-14, -4.5], [-3, -13], [2.6, -9], [2, 1], [-2, 0], [-5, -4.4]]), C.iron, (m, n, l, r) => (m - l) / (r - l + 1) > .72 ? 1 : 2);
    const F = T([[-19, -5.5], [-16.5, -8.5], [-7, -15.5], [-3, -15], [-1.4, -12], [-13.4, -2.6], [-16.4, -2.4]]); P.part().poly(F, C.iron, (m, n) => { const d = (m - F[0][0]) * .6 + (n - F[0][1]) * .8; return d < 1 ? 4 : d < 5 ? 3 : 2; });
    const G = T([[-15.6, -6], [-7.6, -12.2], [-5.2, -9.8], [-13, -4]]); const gx = G[1][0] - G[0][0], gy = G[1][1] - G[0][1], gl = gx * gx + gy * gy; P.poly(G, C.glass, (m, n) => { const t = ((m - G[0][0]) * gx + (n - G[0][1]) * gy) / gl; return t < .22 ? 4 : t < .5 ? 3 : 2; }); P.line(...G[0], ...G[1], C.iron, 0).line(...G[1], ...G[2], C.iron, 0).line(...G[2], ...G[3], C.iron, 0).line(...G[3], ...G[0], C.iron, 0);
    P.limb(hx0, hy0, 1.5, hx0, hy0, 1.5, C.brass);
  };
  /* 下ろした面。左上の角が (-11, -16) */
  const DN = [
    '....noopppoonm......',
    '..nopqqpppppoonm....',
    '.nopqqpppppppoonnm..',
    '.opqpppppppppoonnnrs',
    '.oqmmmmmmmmmmmoonnst',
    'nopmhhiiihhhhmoonnst',
    'nopmhjjiihhggmoonnss',
    'nopmmmmmmmmmmmoonns.',
    'noppoopppoooooonnnm.',
    '.noonnoopoonnoonnm..',
    '.nnooopppooooonnm...',
    '..nnoooooooonnnm....',
    '...mnnnnnnnnnmm.....',
    '.....mmmmmmm........'
  ];
  /* 大槌。g 握る所, a 頭の向き(0で右、-PI/2で上), s 握る所から頭までの長さ, L 全長, hot 割れ目の明るさ */
  const hammer = (P, g, a, s, hot = 1) => {
    const c = Math.cos(a), q = Math.sin(a), L = 41, HT = 13, HW = 11, at = (u, v) => [g[0] + c * u - q * v, g[1] + q * u + c * v], b0 = at(s - L, 0), b1 = at(s - HT + 1, 0);
    P.part().limb(b0[0], b0[1], 1.25, b1[0], b1[1], 1.25, C.wood); for (let u = s - L; u < s - L + 5; u += 1) { const z = at(u, 0); for (const w of [-1, 0, 1]) { const t = at(u, w); P.set(t[0], t[1], C.red, Math.floor(u + 100) % 3 ? 2 + (w < 0 ? 1 : 0) : 1); } if (u < s - L + 1.5) P.limb(z[0], z[1], 1.8, z[0], z[1], 1.8, C.brass); }
    P.part(); const m = at(s - HT / 2, 0), R = 15, lx = -.62, ly = -.78;
    for (let y = Math.floor(m[1] - R); y <= m[1] + R; y++) for (let x = Math.floor(m[0] - R); x <= m[0] + R; x++) {
      const dx = x - m[0], dy = y - m[1], u = dx * c + dy * q, v = -dx * q + dy * c, au = Math.abs(u), av = Math.abs(v); if (au > HT / 2 || av > HW || au + av > HT / 2 + HW - 2.6) continue;
      const eu = HT / 2 - au, ev = HW - av; let i = 2, r = C.iron;
      if (eu < 1.7 || ev < 1.7 || HT / 2 + HW - 2.6 - au - av < 1.5) { const nu = eu <= ev ? Math.sign(u) : 0, nv = ev < eu ? Math.sign(v) : 0, b = (nu * c - nv * q) * lx + (nu * q + nv * c) * ly; i = b > .35 ? 4 : b > -.25 ? 3 : 1; }
      else if (av > HW - 4.6 && av < HW - 3.2) i = 1; else if (av >= HW - 3.2) i = 3; else i = (dx * lx + dy * ly) > 2 ? 2 : 1;
      P.set(x, y, r, i);
    }
    /* 炉の割れ目 */
    const Z = [[3.6, -6.2], [-1, -3.2], [2, -.6], [-2.4, 2.4], [1.4, 4.2], [-2.6, 6.6]]; for (let i = 0; i < 5; i++) { const A = at(s - HT / 2 + Z[i][0], Z[i][1]), B = at(s - HT / 2 + Z[i + 1][0], Z[i + 1][1]); P.line(A[0], A[1], B[0], B[1], C.hot, hot > 1.4 ? 4 : hot > .8 ? (i % 2 ? 3 : 2) : hot > .3 ? 1 : 0, 1); if (hot > 1.4) P.line(A[0] + 1, A[1], B[0] + 1, B[1], C.hot, 3, 1); }
  };

  add('h01', {
    mv: 'hammer', sk: 'hot', c: { leg: C.indigo, shoe: C.under, cuff: C.red, top: C.under, skin: C.skin, hand: C.glove }, head: HEAD, map: M, ic: [1, 2],
    wp: (P, g, a, s, hot) => hammer(P, g, a, s, hot),
    /* 前掛け。左寄りが正面 */
    wear: ({ P, cx, cy, hx, hy, bt, sw }) => {
      const ax = hx - 1.5; P.part().poly([[cx - 5.5, cy + 5], [cx + 3, cy + 5], [hx + 4.6, hy - 2], [hx + 5 + sw, bt - 1], [ax - 2 + sw, bt + 1], [hx - 7.5 + sw, bt - 1], [hx - 6.4, hy - 2]], C.lea, (x, y, l, r) => { const t = (x - l) / (r - l || 1), w = t + (y - cy) * .008; return y > bt - 1.5 ? ((x + 40) % 3 ? 1 : 0) : y > bt - 4 && (x * 3 + y * 5 + 200) % 7 === 0 ? 1 : w < .2 ? 4 : w < .5 ? 3 : w < .58 && y > hy + 1 ? 1 : w < .8 ? 2 : 1; });
      P.line(hx - 6, hy - 3, hx + 5, hy - 3, C.lea, 0).line(hx - 6, hy - 2, hx + 5, hy - 2, C.wood, 1); P.set(hx - 2, hy - 3, C.brass, 4); P.set(hx - 1, hy - 3, C.brass, 3); P.set(hx - 2, hy - 2, C.brass, 3); P.set(hx - 1, hy - 2, C.brass, 2); P.line(cx - 5, cy + 5, cx + 3, cy + 5, C.lea, 4);
      P.line(ax - 2 + sw * .5, hy + 2, ax + 3 + sw * .5, hy + 2, C.lea, 1).line(ax - 2 + sw * .5, hy + 3, ax - 2 + sw * .5, hy + 5, C.lea, 2);
    },
    /* 手ぬぐい。端は動きに合わせてなびく */
    neck: ({ P, cx, cy, tw, k }) => {
      if (!k.ic) { P.part(); let tx = cx + 5, ty = cy + 1; const ta = Math.atan2(9, 4 + Math.abs(tw) * 1.6) - (tw > 9 ? (tw - 9) * .05 : 0); for (let n = 0; n < 5; n++) { const a = ta + Math.sin(n * 1.7 + tw * .9) * (.12 + tw * .03), l = 2.6 + tw * .06, nx = tx + Math.cos(a) * l * (tw < 0 ? -.4 : 1), ny = ty + Math.sin(a) * l; P.limb(tx, ty, 1.9 - n * .1, nx, ny, 1.8 - n * .1, n === 3 ? C.red : C.cloth, n === 3 ? 0 : n & 1 ? -1 : 0); tx = nx; ty = ny; } }
      P.part().limb(cx - 5, cy + 2.4, 1.9, cx + 4, cy + 2, 2.1, C.cloth); P.line(cx - 4, cy + 3, cx - 3, cy + 1, C.cloth, 1).line(cx + 1, cy + 4, cx + 2, cy + 2, C.cloth, 1);
    },
    hat: ({ P, x, y, k }) => { P.part(); if (k.mk === 2) P.grid(DN, x - 11, y - 15, M); else visor(P, x, y, k.mk || 0); }
  });

  /* =====================================================================
     モリス。大柄な中年の門番。つばの広い鉄帽、口ひげ、えんじの短い外套、腰の鍵束、戸板の大盾
     ===================================================================== */
  const wine = hx('#2a0f1c #521c2c #7c2e38 #a44c48 #cc7c64'), greige = hx('#25222a #45414a #6a6468 #948c88 #c0b8ac'), rust = hx('#2a1618 #5c2c22 #8c4a2c #b8703c #dca060');
  const M2 = { ...kin(hx('#1c161c #382a2c #54423c #78624e #a08a6c'), C.eye, hx('#4a2420 #8c4a3a #c88460 #e8b084 #fcd8ac')), m: [C.iron, 0], n: [C.iron, 1], o: [C.iron, 2], p: [C.iron, 3], q: [C.iron, 4], s: [rust, 1], t: [rust, 3], u: [rust, 2] };
  const HEAD2 = [
    '........pppoo.......',
    '......pqqpppooo.....',
    '.....pqqppppooon....',
    '....pqqpppppooonn...',
    '....pqppppppooonn...',
    '....tttttuuuusssm...',
    '.ppqqqppppppppooonn.',
    'poooooooooooooonnnnm',
    '..zzzaaaaaaaaaz111..',
    '...bccccccccccb122..',
    '...bcccccccccb2a32..',
    '...cccccccccccbaca..',
    '...cccccccccccbab2..',
    '..2333332343bcbb....',
    '..344433.3443bba....',
    '...3..bbb..3bba.....',
    '......abbbbba.......'
  ];
  const FACE2 = { ...FACE, n: ['..........', '22..2222..', 'ee..eeee..', 'yw..yxww..', '..........'], b: ['..........', '22..2222..', '..........', 'ee..eeee..', '..........'], a: ['.......22.', '22..2222..', 'ee..eeee..', 'yw..yxw...', '..........'], t: ['..........', '..22222...', 'ee..eeee..', 'yw..yxww..', '..........'], x: ['..........', '2....22...', '.e.ee.....', 'e....ee...', '..........'], d: ['..........', '..........', '22..2222..', 'ee..eeee..', '..........'] };
  /* 戸板の盾。横木と蝶番、のぞき窓、引き手の輪。p 右の縁の真ん中 */
  const door = (P, p, a) => {
    const c = Math.cos(a), q = Math.sin(a), hw = 8, hh = 17, m = [p[0] - c * (hw - 1), p[1] - q * (hw - 1) + 1]; P.part();
    for (let y = -21; y <= 21; y++) for (let x = -20; x <= 20; x++) {
      const u = x * c + y * q, v = -x * q + y * c, au = Math.abs(u), av = Math.abs(v); if (au > hw || av > hh || (av > hh - 1.6 && au > hw - 1.6)) continue; let r = C.wood, i = u < -3.2 ? 3 : u < 2.2 ? 2 : 1; const f = Math.round(u + 40);
      if (f % 5 === 0) i = 1; else if ((f * 7 + Math.round(v + 40) * 3) % 23 === 0) i--; if (au > hw - 1.7 || av > hh - 1.7) { r = C.iron; i = u < -hw + 1.7 || v < -hh + 1.7 ? 4 : u > hw - 1.7 ? 1 : 2; }
      else if (Math.abs(av - 9.5) < 1.7) { r = C.iron; i = v + 9.5 * (v < 0 ? 1 : -1) < -.6 ? 4 : v + 9.5 * (v < 0 ? 1 : -1) > .7 ? 1 : 3; if ((f + 1) % 6 === 0) i = 0; } else if (av < 5 && u > hw - 4.4 && Math.abs(av - 3) < 1.6) { r = C.brass; i = 2; }
      P.set(m[0] + x, m[1] + y, r, i);
    }
    const at = (u, v) => [m[0] + u * c - v * q, m[1] + u * q + v * c]; for (let j = -1; j <= 1; j++) for (let i = -2; i <= 2; i++) { const z = at(i - .5, -4 + j); P.set(z[0], z[1], C.iron, i % 2 ? 2 : 0); }
    for (let i = 0; i < 12; i++) { const w = i / 12 * PI * 2, z = at(-1 + Math.cos(w) * 2.4, 3 + Math.sin(w) * 2.4); P.set(z[0], z[1], C.brass, w > PI ? 4 : 2); }
  };
  add('h02', {
    mv: 'shield', c: { leg: greige, shoe: C.lea, top: greige, cap: wine, slv: wine, arm: C.skin, skin: M2.c[0], hand: C.lea }, body: { ch: 8, hp: 6.8, sx: 7.4, up: 3.7, lo: 2.9, th: 4.7, cf: 4.5, slv: .5 }, head: HEAD2, map: M2, face: FACE2, ic: [1, -1],
    wp: (P, g, a) => door(P, g, a),
    wear: ({ P, cx, cy, hx, hy, bt, sw }) => {
      /* 腰の帯と鍵束 */
      P.part().limb(hx - 6.5, hy - 2, 1.5, hx + 6.5, hy - 2, 1.5, C.lea); P.set(hx - 2, hy - 2, C.brass, 4); P.set(hx - 1, hy - 2, C.brass, 3); P.part(); for (let i = 0; i < 12; i++) { const w = i / 12 * PI * 2; P.set(hx + 6 + Math.cos(w) * 2.3, hy + 1.6 + Math.sin(w) * 2.3, C.brass, w > PI ? 4 : 2); } for (const [i, l] of [[5, 3.6], [7, 4.6]]) P.line(hx + i + sw * .5, hy + 3.5, hx + i + sw, hy + 3 + l, i === 5 ? C.brass : C.iron, 3).set(hx + i + 1 + sw, hy + 3 + l, i === 5 ? C.brass : C.iron, 4);
    },
    /* 肩を覆う短い外套。前で留める */
    neck: ({ P, cx, cy, tw }) => { const f = Math.min(6, Math.max(0, tw) * .5); P.part().poly([[cx - 7, cy + 2], [cx + 6, cy + 1.4], [cx + 10.5, cy + 6], [cx + 11.5 + f, cy + 14.5 - f * .5], [cx + 3 + f * .4, cy + 15.5], [cx - 2, cy + 13], [cx - 10, cy + 13], [cx - 10.6, cy + 6]], wine, (x, y, l, r) => { const t = (x - l) / (r - l || 1); return y > cy + 11.8 && (x + 60) % 4 === 0 ? 1 : t < .16 ? 4 : t < .42 ? 3 : t > .5 && t < .57 ? 1 : t < .8 ? 2 : 1; }); P.part().limb(cx - 6, cy + 2.2, 1.9, cx + 5, cy + 1.8, 2.1, greige); P.part().limb(cx - 4, cy + 5, 1.3, cx - 4, cy + 5, 1.3, C.brass); }
  });

  /* =====================================================================
     ミルチェ。飴の包みのような髪、とがった耳、体より大きい菓子袋、渦巻きの飴の杖、小さな羽
     ===================================================================== */
  const pink = hx('#4a1c38 #8c3c60 #c86488 #f094a8 #ffc8cc'), cream = hx('#5c4450 #a8848c #dcc0b4 #f6e6d0 #fffaf0'), mint = hx('#1c4448 #3c8480 #78c0ac #b4e8cc #ecfff0'), wing = hx('#4c6c90 #84b0cc #b4dcec #dcf4fc #ffffff');
  const M3 = kin(pink, hx('#1c2c50 #2c5c94 #4c98cc #8cd0ec #ffffff'), hx('#7c3844 #d48c7c #f2b698 #fcd4b6 #fff0dc'));
  const HEAD3 = [
    '.......3444433......',
    '.....34455544443....',
    '...3444555544344433.',
    '..344555544443444333',
    '.34455544443444443332',
    '.34455444434444343332',
    '3445544443444433443322',
    '3444543434443343443332',
    '344443343344c43334432.',
    '.34433cc3c43cc3343332.',
    '.3433ccccc33cc33443322',
    '..333cccccccc333434332',
    '..233cccccccc334343332',
    '..23.bccccccb333443322',
    '...2..bccccb.23343332.',
    '.......abbb...233322..',
    '..............2332....',
    '...............22.....'
  ];
  /* 棒付きの渦巻き飴 */
  const lolly = (P, g, a, s, hot) => {
    const c = Math.cos(a), q = Math.sin(a), e = [g[0] + c * (s - 7), g[1] + q * (s - 7)], b = [g[0] - c * 11, g[1] - q * 11], m = [g[0] + c * s, g[1] + q * s]; P.part().limb(b[0], b[1], 1, e[0], e[1], 1, cream); for (let i = -10; i < s - 7; i += 4) P.set(g[0] + c * i, g[1] + q * i, pink, 2);
    P.part(); for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = Math.hypot(x, y); if (d > 7.3) continue; const w = ((Math.atan2(y, x) + a) / (PI * 2) + d / 5.4 + 4) % 1, l = -x * .6 - y * .8; P.set(m[0] + x, m[1] + y, w < .5 ? pink : cream, (l > 3 ? 4 : l > -3 ? 3 : 2) - (d > 6.4 ? 1 : 0)); }
    P.part().limb(e[0], e[1], 1.5, e[0], e[1], 1.5, mint); if (hot > .8) for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2 + hot * 1.3, d = 10 + hot * 1.5 + (i & 1) * 2, x = m[0] + Math.cos(w) * d, y = m[1] + Math.sin(w) * d; P.set(x, y, C.hot, 4, 1); if (i & 1) { P.set(x + 1, y, C.hot, 3, 1); P.set(x - 1, y, C.hot, 3, 1); P.set(x, y + 1, C.hot, 3, 1); P.set(x, y - 1, C.hot, 3, 1); } }
  };
  add('f01', {
    mv: 'staff', c: { leg: M3.c[0], shin: cream, shoe: pink, top: cream, cap: cream, arm: M3.c[0], skin: M3.c[0], hand: cream }, bare: 1, body: { ch: 5.4, hp: 5, sx: 4.6, up: 2.7, lo: 2, th: 3, cf: 2.8, slv: .55 }, head: HEAD3, map: M3, ic: [0, 1],
    wp: lolly,
    /* 背中の菓子袋。口から飴がのぞく */
    back: ({ P, cx, cy, tw, k }) => {
      const x = cx + 13, y = cy + 14 + (tw > 1 ? 1 : 0) - Math.min(3, Math.max(0, tw - 4) * .4); P.part().limb(x - 7, y - 14, 2.6, x - 5, y - 17, 1.6, pink); P.part().limb(x, y - 15, 2.2, x + 1, y - 18, 2.6, mint); P.part().limb(x + 5, y - 13, 2.4, x + 8, y - 16, 1.8, C.brass);
      P.part().limb(x - 1, y + 1, 11, x, y - 4, 9.6, cream); P.part().limb(x - 5, y - 12, 2.4, x + 5, y - 12, 2.4, pink); P.line(x - 3, y - 9, x - 5, y - 4, cream, 1).line(x + 3, y - 9, x + 5, y - 3, cream, 1); P.part().poly([[x + 1, y - 2], [x + 8, y - 3], [x + 8.6, y + 4], [x + 2, y + 5]], pink, (a, b) => (a + b + 80) % 4 === 0 ? 1 : 2);
      if (k.f !== 'd') { const v = tw & 1 ? 1.5 : 0, pt = (L, c0) => P.part().poly(L.map(([a, b]) => [cx + a, cy + b]), wing, (a, b, l, r) => a - l < 1.2 ? 4 : r - a < 1.4 ? 2 : (a * 2 + b * 3 + 400) % 7 === 0 ? 4 : c0); pt([[6, 9], [13, 5], [20, 6 + v], [22, 10 + v], [18, 13 + v], [11, 12]], 2); pt([[5, 8], [8, -1], [14, -8 - v], [20, -10 - v], [21, -5 - v], [17, 3], [10, 8]], 3); }
    },
    wear: ({ P, cx, cy, hx, hy, tw, sw }) => {
      const w = Math.min(4, Math.max(0, tw) * .35), b = Math.min(-5, hy + 9); P.part().poly([[cx - 4.6, cy + 7], [cx + 4.6, cy + 7], [hx + 5, hy - 3], [hx + 9 + w, b], [hx - 8 + w * .4, b], [hx - 5, hy - 3]], cream, (x, y, l, r) => { const t = (x - l) / (r - l || 1); return y > hy && (x + 60 + Math.round(y / 3)) % 5 === 0 ? 2 : t < .3 ? 4 : t < .75 ? 3 : 2; });
      for (let x = Math.round(hx - 8 + w * .4); x <= hx + 9 + w; x++) { P.set(x, b, pink, x % 2 ? 3 : 2); P.set(x, b - 1, pink, 3); } P.part().limb(hx - 4.6, hy - 3, 1.3, hx + 4.6, hy - 3, 1.3, pink); P.line(cx - 2, cy + 8, cx - 2, hy - 5, pink, 3); P.line(cx + 4, cy + 4, hx + 3, hy - 5, C.lea, 3);
    },
    neck: ({ P, cx, cy }) => { P.part().limb(cx - 3, cy + 4, 2, cx + 1, cy + 4, 2, mint); P.set(cx - 1, cy + 4, C.brass, 4); P.set(cx - 1, cy + 5, C.brass, 3); },
    /* 髪の両脇の、包み紙をねじったような房 */
    hair: ({ P, x, y, k }) => {
      const t = Math.min(3, Math.max(0, k.tw || 0) * .25), m = [x + 9, y - 14]; P.part().poly([[m[0] + 2, m[1] - 1], [m[0] + 9, m[1] - 7 + t], [m[0] + 8, m[1] - 3 + t], [m[0] + 11, m[1] - 1 + t], [m[0] + 8, m[1] + 1 + t], [m[0] + 8, m[1] + 5 + t], [m[0] + 2, m[1] + 2]], cream, (a, b) => { const w = Math.atan2(b - m[1], a - m[0]); return Math.round(w * 6 + 20) % 2 ? 4 : 2; });
      P.part(); for (let b = -5; b <= 5; b++) for (let a = -5; a <= 5; a++) { const d = Math.hypot(a, b); if (d > 5) continue; const w = (Math.atan2(b, a) / (PI * 2) + d / 5 + 4) % 1; P.set(m[0] + a, m[1] + b, w < .3 ? cream : pink, d > 4.2 ? 2 : -a - b > 2 ? 4 : 3); }
    },
    hat: ({ P, x, y }) => { P.part().poly([[x + 2, y - 3], [x + 2, y - 7], [x + 9.4, y - 10.4], [x + 6, y - 4]], M3.c[0], (a, b, l) => a - l < 1 ? 4 : b > y - 5 ? 2 : 3); P.line(x + 4, y - 5, x + 6, y - 7, M3.c[0], 1); P.part().limb(x - 5, y - 14, 1.6, x - 5, y - 14, 1.6, mint); P.set(x - 6, y - 15, mint, 4); }
  });

  /* =====================================================================
     ゲン。二足で立つイタチ。緑の短い羽織、両手の鎌、背の三本目、先の黒い長い尻尾
     ===================================================================== */
  const fur = hx('#2c1620 #5c3026 #945430 #c88444 #ecb46c'), belly = hx('#6a4438 #b08864 #e0c090 #f8e8c0 #fffbe8'), haori = hx('#0f2a2c #1c4c44 #2f7656 #5ca468 #a0d084'), obi = hx('#1c1626 #38304a #5c5070 #887c98 #b8b0c0');
  const M4 = { ...kin(fur, hx('#120c18 #1c1420 #3c2c2c #8c6c4c #ffffff')), a: [belly, 1], b: [belly, 2], c: [belly, 3], d: [belly, 4], m: [C.hair, 0], k: [fur, 0], r: [pink, 2] };
  const HEAD4 = [
    '......22......222...',
    '.....2332....23332..',
    '.....2r33333323r32..',
    '....333444444333332.',
    '...34445544444333332',
    '..344455444444433332',
    '..344444444444433332',
    '..31134111133443332.',
    '..11111111111443332.',
    '.3111311111134433322',
    '3444443111344433332.',
    'mm4455444444443332..',
    'mmddddddccc4443322..',
    '.cddddddddccb33322..',
    '..kkkbdddddccb332...',
    '...bcccccccccb32....',
    '.....bbcccccb3......'
  ];
  const FACE4 = { n: ['..........', '..........', '.w..eeww..', '.e..exww..', '..........'], b: ['..........', '..........', '..........', '.4..444...', '..........'], a: ['..........', '.....4....', '.w..eew4..', '.e..exww..', '..........'], x: ['..........', '....4..4..', '.4...44...', '....4..4..', '..........'], t: ['..........', '..........', '....444...', '.e..exww..', '..........'], d: ['..........', '..........', '..........', '.4..444...', '..........'] };
  /* 鎌。柄の先から刃が弧を描く */
  const kama = (P, g, a, len = 13, side = -1) => {
    const c = Math.cos(a), q = Math.sin(a), at = (u, v) => [g[0] + c * u - q * v * side, g[1] + q * u + c * v * side], b = at(-4, 0), e = at(len, 0); P.part().limb(b[0], b[1], 1.1, e[0], e[1], 1.1, C.wood); const f = at(-4, 0); P.limb(f[0], f[1], 1.3, f[0], f[1], 1.3, C.red);
    P.part(); for (let i = 0; i <= 30; i++) { const t = i / 30, u = len + 1.6 - t * t * 9, v = -1 + t * 13 - t * t * 1.5, w = 2.2 * (1 - t) + .5, z = at(u, v); for (let j = -w; j <= w; j += .5) { const y = at(u + j, v); P.set(y[0], y[1], C.iron, j < -w + 1 ? 4 : j < .4 ? 3 : 2); } } P.part().limb(e[0], e[1], 1.6, e[0], e[1], 1.6, C.brass);
  };
  add('b01', {
    mv: 'twin', c: { leg: obi, shin: fur, shoe: fur, top: belly, cap: haori, arm: fur, slv: haori, skin: fur, hand: fur }, bare: 1, body: { ch: 5.6, hp: 5, sx: 5, up: 2.9, lo: 2.2, th: 3.7, cf: 3, slv: .8 }, head: HEAD4, map: M4, face: FACE4, sr: 'cloth', ic: [1, 0],
    wp: (P, g, a) => kama(P, g, a), wf: (P, g, a) => kama(P, g, a),
    /* 尻尾と、背に差した三番目の鎌 */
    back: ({ P, cx, cy, hx, hy, tw, k }) => {
      P.part(); let x = hx + 4, y = hy + 1, a = k.f === 'd' ? .1 : .5 - Math.min(9, Math.max(-3, tw)) * .05; for (let i = 0; i < 9; i++) { const n = [x + Math.cos(a) * 3.4, y + Math.sin(a) * 3.4]; P.limb(x, y, 2.2 + Math.sin(i / 8 * PI) * 1.5, n[0], Math.min(-3, n[1]), 2.2 + Math.sin((i + 1) / 9 * PI) * 1.5, i > 6 ? C.hair : fur, i > 6 ? 0 : 0); x = n[0]; y = Math.min(-3, n[1]); a -= (k.f === 'd' ? .02 : .27) + Math.sin(tw * .8 + i * .6) * .05; }
      kama(P, [cx + 3, cy + 11], -58 * A, 15, 1);
    },
    /* 前の開いた羽織と、腰の帯 */
    wear: ({ P, cx, cy, hx, hy, tw, sw }) => {
      const w = Math.min(5, Math.max(0, tw) * .45); P.part().poly([[cx + .5, cy + 3], [cx + 5.6, cy + 4], [hx + 5.6, hy - 1], [hx + 7.5 + w, hy + 6 - w * .3], [hx + 2 + w * .5, hy + 6], [hx + .5, hy - 3]], haori, (x, y, l, r) => { const t = (x - l) / (r - l || 1); return y > hy + 4.4 - w * .3 ? 4 : t < .18 ? 4 : t < .5 ? 3 : t < .8 ? 2 : 1; }); P.part().poly([[cx - 6, cy + 4], [cx - 3.6, cy + 3], [hx - 4, hy + 4], [hx - 7, hy + 4]], haori, (x, y, l) => x - l < 1.4 ? 3 : 2);
      P.part().limb(hx - 4.4, hy - 2, 1.5, hx + 4.4, hy - 2, 1.5, obi); P.part().limb(hx - 3, hy, 1.3, hx - 4, hy + 5, 1.1, obi, 1);
    },
    neck: ({ P, cx, cy }) => { P.part().limb(cx - 4, cy + 2.6, 1.7, cx + 3.6, cy + 2.2, 1.9, haori, 1); }
  });
})();
