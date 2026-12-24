'use strict';
/* ===== 冒険者の見た目。妖精13人と、獣人の前半7人 ===== */
(() => {
  const S = SLP, { C, add, FACE, K } = S.SPR, { spin, T, SK, kin, head, eyes, sh, lo, lp, sweep, pole, dot, blade, bow, flash, star, robe, vee, belt, apron, cape, scarf, collar, tail, horn, pauld, lock, glasses, wing } = K, A = K.d2, PI = Math.PI, R = Math.round;
  const white = T('#d8d4cc'), milk = T('#e6dcc4'), navy = T('#34487c'), black = T('#322c3a'), gold = T('#d8a030'), steel = C.iron, straw = T('#d0a858'), water = T('#58b4d8'), jade = T('#3f9a6c'), leafG = T('#5c9c48'), young = T('#a4c454'), moss = T('#6a8a48'), rose = T('#d8587c'), ice = T('#a0d0dc'), red = T('#b83c34');
  /* 葉。根もと、向き、長さ、幅 */
  const leaf = (P, x, y, a, l, w, r) => sweep(P, [x, y], a, 0, l, u => [0, w * Math.sin(PI * Math.pow(u / l, .8)) + .4], r, (u, v) => Math.abs(v) < .16 ? 4 : (R(u + Math.abs(v) * w) + 60) % 4 === 0 ? 1 : v < 0 ? 3 : 2);
  const bloom = (P, x, y, r, n = 2, m = gold) => { for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2 - .4; dot(P, [x + Math.cos(w) * n, y + Math.sin(w) * n], n * .62, r, i < 2 ? -1 : 0); } dot(P, [x, y], n * .45, m, 1); };
  const ear = ({ P, x, y }, r = SK.p, n = 9) => P.part().poly([[x + 4, y - 8], [x + 5 + n, y - 12], [x + 7, y - 3], [x + 4, y - 3]], r, (a, b, l) => b < y - 7 ? 3 : a - l < 3 ? 1 : 2);
  /* 背中の羽。葉や花びらを扇に並べる */
  const fan = (X, r, L, o = {}) => { if (X.k.ic) return; const { P, cx, cy, tw } = X, v = (tw & 1) * 5 * A; for (const [a, l, w, q] of L) leaf(P, cx + 3, cy + (o.y || 7), a * A + (a < 0 ? -v : v), l, w, q || r); };
  const bug = (X, r, s = .9) => { if (!X.k.ic) wing(X, r, { k: 'bug', s }); };
  const down = ({ P, cx, cy, tw }, r, L) => { const f = Math.max(0, tw); P.part().poly(L.map(([a, b]) => [cx + a + f * Math.max(0, b) * .07, cy + b - f * Math.max(0, b - 8) * .05]), r, (a, b, l) => (R(a * 1.2 - b * .3) + 200) % 5 === 0 ? 1 : a - l < 3 ? 4 : 2); };

  /* ポポン。たんぽぽの綿毛頭。長い茎の吹き矢 */
  const puff = (P, x, y, n, t = 0) => { P.part(); for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) { const d = Math.hypot(i, j) + ((i * 7 + j * 5 + 90) % 3) * .7; if (d < n) P.set(x + i, y + j, white, (i * 3 + j * 5 + 200) % 7 === 0 ? 1 : i + j < -n * .5 ? 4 : i + j < n * .5 ? 3 : 2); } };
  add('f02', { mv: 'gun', sr: white, c: { leg: leafG, shoe: moss, top: young, cap: young, slv: C.skin, arm: C.skin, skin: C.skin, hand: C.skin }, body: { ch: 5.6, hp: 5, sx: 5, up: 2.9, lo: 2.2, th: 3.4, slv: .5 }, head: head('wave'), map: kin(white, T('#5c9438')), ic: [0, 2],
    back: X => { const { P, cx, cy, tw, k } = X; if (k.ic) return; const t = Math.max(0, tw) * .5; P.part().limb(cx + 4, cy + 10, .7, cx + 13 + t, cy - 4, .7, moss); for (let i = 0; i < 7; i++) { const w = -PI + i / 6 * PI * .95 + .1; P.part().line(cx + 13 + t, cy - 4, cx + 13 + t + Math.cos(w) * 9, cy - 5 + Math.sin(w) * 8, white, 3); dot(P, [cx + 13 + t + Math.cos(w) * 9, cy - 5 + Math.sin(w) * 8], 1.6, white, 1); } },
    wear: X => { const { P, hx: x, hy: y, cx, cy } = X; for (let i = 0; i < 5; i++) leaf(P, x - 5 + i * 2.6, y - 4, (110 - i * 11) * A, 11, 2.4, i & 1 ? young : leafG); belt(X, moss, 1.4, gold, 5); }, neck: ({ P, cx, cy }) => { for (const a of [150, 115, 80, 45]) leaf(P, cx - 1, cy + 2, a * A, 7, 2, leafG); },
    hat: X => { const { P, x, y } = X; puff(P, x + 1, y - 16, 8.6); ear(X, C.skin); for (const [a, b] of [[-11, -20], [12, -21], [15, -14]]) star(P, x + a, y + b, white, 0); } });

  /* チコリ。豆をひく給仕。手挽きのミルと琥珀の羽 */
  const cof = T('#6c4430'), hCh = T('#5c4838'), amber = T('#d89040');
  add('f03', { mv: 'cast', sp: amber, sr: amber, c: { leg: cof, shoe: black, top: white, cap: white, slv: white, arm: SK.p, skin: SK.p, hand: SK.p }, body: { ch: 5.4, hp: 5, sx: 4.8, up: 3, lo: 2.1, th: 3.2, slv: 1 }, head: head('bob', 'S'), map: kin(hCh, T('#b06c28'), SK.p), ic: [0, 1],
    back: X => bug(X, amber, .85), wear: X => { robe(X, cof, { len: 9, l: 6.2, r: 7.4 }); apron(X, milk, { len: 8, top: 6 }); }, neck: X => { collar(X, white, 1.5); const { P, cx, cy } = X; P.part().poly([[cx - 7, cy + 2], [cx - 4, cy + 4], [cx - 7, cy + 6]], red, () => 3).poly([[cx - 1, cy + 2], [cx - 4, cy + 4], [cx - 1, cy + 6]], red, () => 2); },
    hat: X => { ear(X); const { P, x, y } = X; P.part().poly([[x - 8, y - 11], [x - 7, y - 15], [x + 6, y - 17], [x + 9, y - 11]], cof, sh(.25, .6, .9)); P.line(x - 8, y - 12, x + 8, y - 12, amber, 3); dot(P, [x + 11, y - 12], 3, hCh); dot(P, [x + 9, y - 12], 1, amber, 1); } });

  /* ペパリー。薄荷の術師。涼しい色の髪、葉の茂る小枝の杖 */
  const mint = T('#74c8a4'), hP = T('#a8dcc8');
  add('f04', { mv: 'staff', sr: ice, sp: ice, c: { leg: T('#4c7c80'), shoe: white, top: white, cap: mint, slv: mint, arm: SK.p, skin: SK.p, hand: white }, body: { ch: 5.4, hp: 5, sx: 4.8, up: 3, lo: 2, th: 3.1, slv: .9 }, head: head('spike', 'L'), map: kin(hP, T('#389c90'), SK.p), ic: [0, 2],
    back: X => fan(X, mint, [[25, 17, 5, ice], [-12, 20, 5.6], [-46, 21, 5.6]]), wear: X => { robe(X, white, { len: 12, l: 6.4, r: 8, tr: mint, th: 2 }); belt(X, T('#4c7c80'), 1.6); }, neck: X => scarf(X, ice, { n: 5 }), hat: X => { ear(X); const { P, x, y } = X; leaf(P, x + 2, y - 13, -60 * A, 9, 3, leafG); leaf(P, x + 2, y - 13, -130 * A, 8, 2.6, mint); } });

  /* ネリネ。狂い咲きの花の弓手。細い花びらの羽と、一輪挿しの矢筒 */
  const nel = T('#e87c9c'), hNe = T('#e8a8b4');
  add('f05', { mv: 'bow', sr: nel, c: { leg: white, shin: jade, shoe: jade, top: jade, cap: nel, slv: SK.p, arm: jade, skin: SK.p, hand: SK.p }, body: { ch: 5.3, hp: 5, sx: 4.7, up: 2.8, lo: 2, th: 3.2, slv: .5 }, head: head('part', 'L'), map: kin(hNe, T('#c84878'), SK.p), ic: [0, 1],
    back: X => { fan(X, nel, [[40, 15, 2.6], [15, 19, 2.8], [-10, 21, 2.8], [-34, 22, 2.8], [-58, 21, 2.6]]); const { P, cx, cy, k } = X; down(X, hNe, [[2, -6], [9, -4], [12, 6], [12, 15], [7, 17], [4, 8]]); if (k.ic) return; bloom(P, cx + 4, cy - 1, nel, 2.4); },
    wear: X => { const { P, hx: x, hy: y } = X; for (const [i, a] of [[-4, 118], [-1, 100], [2, 82], [5, 62]]) leaf(P, x + i, y - 3, a * A, 12, 3, nel); belt(X, jade, 1.5, gold, 5); }, neck: X => vee(X, nel, 3, C.skin), hat: X => { ear(X); const { P, x, y } = X; bloom(P, x + 6, y - 14, nel, 3); } });

  /* メープリル。煮つめ屋。楓の葉の羽、焦げた小鍋と蜜の匙 */
  const map_ = T('#d87038'), honey = T('#e8a838'), hMe = T('#c06838');
  const maple = (P, x, y, a, s, r) => { for (const [w, l] of [[-78, .62], [78, .62], [-38, .86], [38, .86], [0, 1]]) leaf(P, x, y, a + w * A, l * s, s * .2, r); };
  add('f06', { mv: 'cast', sp: honey, sr: honey, c: { leg: white, shoe: hMe, top: T('#8c4c38'), cap: T('#8c4c38'), slv: white, arm: SK.p, skin: SK.p, hand: SK.p }, body: { ch: 5.6, hp: 5.2, sx: 4.9, up: 3.2, lo: 2.1, th: 3.2, slv: .6 }, head: head('wave', 'L'), map: kin(hMe, T('#a87828'), SK.p), face: eyes({ smile: 1 }), ic: [0, 1],
    back: X => { if (X.k.ic) return; const { P, cx, cy, tw } = X, v = (tw & 1) * 4 * A; maple(P, cx + 6, cy + 8, 22 * A + v, 17, honey); maple(P, cx + 6, cy + 3, -38 * A - v, 22, map_); down(X, hMe, [[2, -6], [9, -4], [11, 5], [10, 12], [6, 13], [4, 6]]); },
    wear: X => { robe(X, T('#8c4c38'), { len: 13, l: 7, r: 8.6 }); apron(X, milk, { len: 11, top: 5 }); }, neck: X => collar(X, white, 1.8), hat: X => { ear(X); const { P, x, y } = X; P.part().limb(x - 7, y - 12, 1.4, x + 8, y - 11, 1.4, red); maple(P, x + 5, y - 13, -60 * A, 8, map_); } });

  /* トゲリ。いばらの刺客。両手に折れた棘、背に絡むつる */
  const thorn = T('#4c6c4c'), hTo = T('#3c4438'), dkr = T('#a02c48');
  add('f07', { mv: 'twin', sr: dkr, c: { leg: hTo, shin: thorn, shoe: black, top: dkr, cap: hTo, slv: SK.g, arm: thorn, skin: SK.g, hand: hTo }, body: { ch: 5.3, hp: 4.8, sx: 4.8, up: 2.7, lo: 2, th: 3.3, cf: 2.8, slv: .5 }, head: head('spike', 'L'), map: kin(hTo, T('#d83c5c'), SK.g), face: eyes({ one: 1 }), ic: [0, 1],
    back: X => { const { P, cx, cy, tw, k } = X; if (k.ic) return; const w = Math.sin(tw) * 1.5; for (const [a, n, c] of [[-65, 9, .22], [-20, 9, -.2], [25, 7, -.22]]) { let x = cx + 4, y = cy + 8, t = a * A; P.part(); for (let i = 0; i < n; i++) { const u = x + Math.cos(t) * 2.8, v = y + Math.sin(t) * 2.8 + w * .15; P.limb(x, y, 1.5 - i * .1, u, v, 1.4 - i * .1, thorn); if (i & 1) { P.set(u - Math.sin(t) * 2.4, v + Math.cos(t) * 2.4, thorn, 4).set(u - Math.sin(t) * 3.2, v + Math.cos(t) * 3.2, thorn, 4); } x = u; y = v; t += c; } } bloom(P, cx + 11, cy - 8 + w, dkr, 2.6, black); },
    wear: X => { const { P, cx, cy, hx: x, hy: y } = X; P.part().poly([[x - 6, y - 3], [x + 6, y - 3], [x + 8, y + 7], [x + 4, y + 4], [x + 1, y + 8], [x - 3, y + 4], [x - 7, y + 7]], hTo, sh()); P.part().line(cx - 5, cy + 6, x + 4, y - 6, thorn, 4).line(cx + 4, cy + 6, x - 4, y - 6, thorn, 3); belt(X, black, 1.5, dkr, 5); }, neck: X => scarf(X, hTo, { short: 1 }), hat: X => { ear(X, SK.g); const { P, x, y } = X; P.part().limb(x - 7, y - 12, 1, x + 8, y - 11, 1, thorn); for (const a of [-5, 0, 5]) P.part().limb(x + a, y - 12, 1, x + a + 1, y - 16, .4, thorn); bloom(P, x + 8, y - 11, dkr, 2.4, black); } });

  /* マドレ。日曜の朝の菓子職人。貝の形の羽と、貝がらの焼き型 */
  const bake_ = T('#e0a850'), cream = T('#ecdcb0');
  const shell = (P, m, a, n, r) => spin(P, m, a, n + 2, (x, y) => { const d = Math.hypot(x, y * 1.02), w = Math.atan2(y, x); if (x < -n * .35 || d > n - (Math.abs((w * 5.2 % 1 + 1) % 1 - .5) > .36 ? 1.2 : 0)) return Math.abs(y) < n * .28 && x > -n * .55 && x < 0 ? [r, 2] : null; return [r, Math.abs((w * 5.2 % 1 + 1) % 1 - .5) > .36 ? 1 : y < -n * .2 ? 4 : y < n * .45 ? 3 : 2]; });
  add('f08', { mv: 'cast', sp: gold, sr: gold, c: { leg: white, shoe: bake_, top: cream, cap: cream, slv: cream, arm: SK.p, skin: SK.p, hand: SK.p }, body: { ch: 5.5, hp: 5.1, sx: 4.8, up: 3.4, lo: 2.1, th: 3.1, slv: .6 }, head: head('wave', 'L'), map: kin(T('#e0b868'), T('#6c94b8'), SK.p), face: eyes({ soft: 1 }), ic: [0, 1],
    back: X => { if (X.k.ic) return; const { P, cx, cy, tw } = X, v = (tw & 1) * 5 * A; shell(P, [cx + 10, cy + 12], 30 * A + v, 9, cream); shell(P, [cx + 12, cy], -32 * A - v, 13, bake_); down(X, T('#e0b868'), [[2, -6], [9, -4], [12, 7], [11, 14], [6, 15], [4, 7]]); },
    wear: X => { robe(X, cream, { len: 14, l: 7, r: 8.8, tr: bake_, th: 2.4 }); belt(X, T('#6c94b8'), 1.9); const { P, hx: x, hy: y } = X; P.part().limb(x + 5, y - 3, 1.7, x + 9, y - 5, 2.2, T('#6c94b8')).limb(x + 5, y - 2, 1.4, x + 8, y + 5, 1.2, T('#6c94b8')); }, neck: X => { collar(X, white, 1.8); }, hat: X => { ear(X); const { P, x, y } = X; P.part().poly([[x - 6, y - 12], [x - 7, y - 17], [x - 2, y - 20], [x + 4, y - 20], [x + 8, y - 16], [x + 7, y - 11]], white, sh(.3, .6, .85)); P.part().limb(x - 7, y - 11.6, 1.5, x + 7, y - 10.6, 1.5, bake_); } });

  /* フキノ。雪解けの弓手。蕗の葉のかさと、わら靴 */
  const fuki = T('#6ca858'), snow = T('#dce4e8'), stem = T('#a8c878');
  add('f09', { mv: 'bow', sr: ice, c: { leg: T('#6888a8'), shoe: straw, shin: straw, top: snow, cap: snow, slv: snow, arm: SK.p, skin: SK.p, hand: red }, body: { ch: 5.9, hp: 5.4, sx: 5, up: 3.4, lo: 2.5, th: 3.5, cf: 3.4, slv: 1 }, head: head('bob', 'S'), map: kin(T('#e0e4d8'), T('#4c9470'), SK.p), ic: [0, 2],
    back: X => { const { P, cx, cy, k, tw } = X; bug(X, ice, .72); if (k.ic) return; P.part().limb(cx + 4, cy + 16, 1.1, cx + 7, cy - 14, 1.1, stem); }, wear: X => { robe(X, snow, { len: 10, l: 6.8, r: 8, tr: T('#6888a8'), th: 1.6 }); belt(X, red, 1.6); }, neck: X => { scarf(X, red, { short: 1 }); },
    hat: X => { ear(X); const { P, x, y } = X; P.part().poly([[x - 14, y - 10], [x - 11, y - 16], [x - 3, y - 20], [x + 5, y - 20], [x + 13, y - 15], [x + 16, y - 8], [x + 8, y - 12], [x + 2, y - 11], [x - 5, y - 12]], fuki, (a, b, l, r) => { const w = Math.atan2(b - y + 12, a - x - 2); return Math.abs(((w * 3.2) % 1 + 1) % 1 - .5) > .42 ? 4 : a < x - 2 ? 3 : b > y - 11 ? 1 : 2; }); for (const [a, b] of [[-7, -17], [0, -20], [6, -18]]) dot(P, [x + a, y + b], 1.9, white, 1); } });

  /* ルバーブ。畑の薬師。赤い茎の長い匙、背に大きな葉 */
  const rhu = T('#d04058'), big = T('#4c8848');
  add('f10', { mv: 'staff', sr: rhu, sp: rhu, c: { leg: cof, shoe: C.lea, top: rhu, cap: big, slv: SK.p, arm: big, skin: SK.p, hand: SK.p }, body: { ch: 5.7, hp: 5.3, sx: 5, up: 3.1, lo: 2.4, th: 3.3, slv: .5 }, head: head('mess', 'L'), map: kin(T('#c84858'), T('#589838'), SK.p), ic: [0, 1],
    back: X => { fan(X, big, [[62, 21, 7.4], [28, 22, 7.4], [-22, 21, 7], [-58, 23, 7]]); if (X.k.ic) return; const { P, cx, cy } = X; for (const a of [-58, -22, 28, 62]) P.part().line(cx + 3, cy + 7, cx + 3 + Math.cos(a * A) * 13, cy + 7 + Math.sin(a * A) * 13, rhu, 3); },
    wear: X => { robe(X, T('#f0d8b8'), { len: 14, l: 7, r: 8.8, tr: rhu, th: 2.2 }); const { P, cx, cy, hx: x, hy: y } = X; P.part().poly([[cx - 5.6, cy + 4], [cx + 5.6, cy + 4], [x + 5, y - 3], [x - 5, y - 3]], rhu, sh()); belt(X, C.lea, 1.7, C.brass, 5.2); P.part().poly([[x + 1, y], [x + 6, y], [x + 5, y + 5], [x + 1, y + 5]], C.lea, sh()); leaf(P, x + 3, y + 1, -70 * A, 7, 2.2, big); }, neck: X => collar(X, white, 1.7), hat: X => { ear(X); const { P, x, y } = X; P.part().limb(x - 7, y - 11, 1.7, x + 8, y - 10, 1.7, white); P.part().poly([[x + 7, y - 11], [x + 13, y - 15], [x + 13, y - 10], [x + 12, y - 5]], white, () => 3); } });

  /* オーレリア。朝の光の騎士。日輪の盾、金の鎧と透ける大羽 */
  const au = T('#e0ac38'), dawn = T('#f0d890'), sky = T('#5c94c8');
  add('f11', { mv: 'shield', sr: gold, c: { leg: white, shin: au, shoe: au, top: au, cap: au, slv: white, arm: au, skin: SK.p, hand: white }, body: { ch: 6, hp: 5.4, sx: 5.3, up: 3.3, lo: 2.7, th: 3.8, cf: 3.8, slv: .5 }, head: head('part', 'L'), map: kin(T('#f0d078'), sky, SK.p), ic: [0, 1],
    back: X => { if (!X.k.ic) { wing(X, dawn, { k: 'bug', s: 1.12 }); } down(X, T('#f0d078'), [[2, -7], [10, -5], [13, 6], [14, 18], [9, 20], [5, 10]]); },
    wear: X => { robe(X, white, { len: 12, l: 6.8, r: 8.4, tr: sky, th: 1.8 }); const { P, cx, cy, hx: x, hy: y } = X; P.part().poly([[cx - 6, cy + 3], [cx + 6, cy + 3], [x + 5.4, y - 3], [x - 5.4, y - 3]], au, sh(.22, .55, .82)); dot(P, [cx - 3, cy + 7], 1.6, sky, 1); for (const a of [-5, 0, 5]) P.part().poly([[x + a - 3, y - 2], [x + a + 3, y - 2], [x + a, y + 6]], au, (u, v, l) => u - l < 2 ? 4 : 2); belt(X, sky, 1.4, au, 5.6); }, neck: X => collar(X, au, 2), over: X => pauld(X, au, 4.8, dawn),
    hat: X => { ear(X, SK.p, 10); const { P, x, y } = X; P.part().line(x - 8, y - 12, x + 9, y - 10, au, 4).line(x - 8, y - 11, x + 9, y - 9, au, 2); for (const [a, h] of [[-7, 5], [-4, 8], [-1, 5]]) P.part().poly([[x + a - 1.6, y - 12], [x + a, y - 12 - h], [x + a + 1.6, y - 12]], au, (u) => u < x + a ? 4 : 2); dot(P, [x - 4, y - 13], 1.2, sky, 1); } });

  /* ユズリハ。百年を譲る古木の弓手。枝の角、若葉と古葉の外套 */
  const bark = T('#7c5c48'), old = T('#8c6c34'), hYu = T('#b8cc78');
  const twig = (P, x, y, L, w = 1.6) => { P.part(); for (let i = 0; i + 1 < L.length; i++) P.limb(x + L[i][0], y + L[i][1], w - i * .3, x + L[i + 1][0], y + L[i + 1][1], w - (i + 1) * .3, bark); };
  add('f12', { mv: 'bow', sr: young, c: { leg: bark, shoe: bark, top: T('#48704c'), cap: leafG, slv: T('#48704c'), arm: bark, skin: SK.p, hand: SK.p }, body: { ch: 5.7, hp: 5.2, sx: 5, up: 3.3, lo: 2.2, th: 3.3, slv: .9 }, head: head('part', 'L'), map: kin(hYu, T('#589c48'), SK.p), face: eyes({ soft: 1 }), ic: [0, 2],
    back: X => { const { P, cx, cy, tw } = X, f = Math.max(0, tw); if (!X.k.ic) for (let i = 7; i >= 0; i--) leaf(P, cx + 3 + (i % 3) * 3 + f * .3, cy + 3 + i * 2.6, (78 - (i % 3) * 16 - f * 4) * A, 15, 4, i > 4 ? old : i > 2 ? leafG : young); down(X, hYu, [[2, -7], [9, -5], [12, 7], [12, 17], [7, 19], [4, 9]]); },
    wear: X => { robe(X, T('#48704c'), { len: 16, l: 7.4, r: 9.6, tr: young, th: 2, op: young }); belt(X, bark, 1.7, young, 5.2); }, neck: X => { for (const a of [165, 130, 95, 60, 25]) leaf(X.P, X.cx - 1, X.cy + 1, a * A, 9, 2.4, a > 100 ? young : leafG); },
    hat: X => { ear(X, SK.p, 11); const { P, x, y } = X; twig(P, x, y, [[5, -13], [9, -19], [8, -25], [12, -30]]); twig(P, x, y, [[9, -19], [15, -21], [18, -25]], 1.2); twig(P, x, y, [[-4, -14], [-7, -19], [-5, -25], [-8, -29]]); twig(P, x, y, [[-6, -21], [-11, -23]], 1.1); for (const [a, b, w, r] of [[12, -29, -60, young], [18, -24, -30, leafG], [8, -24, -140, young], [-8, -28, -110, young], [-11, -22, 170, leafG], [-5, -24, -50, old]]) leaf(P, x + a, y + b, w * A, 6, 1.9, r); } });

  /* ミカゲ。石目を読む黒御影の妖精。墨壺から墨の線を撃つ */
  const gran = T('#3c3c48'), shine = T('#7c84a0'), hMi = T('#2c2c38');
  add('f13', { mv: 'gun', sr: shine, c: { leg: gran, shoe: black, top: T('#6c5c6c'), cap: gran, slv: gran, arm: C.skin, skin: SK.p, hand: C.lea }, body: { ch: 6, hp: 5.2, sx: 5.3, up: 3.1, lo: 2.5, th: 3.7, slv: .8 }, head: head('back', 'S'), map: kin(hMi, T('#8c6cc8'), SK.p), ic: [0, 0],
    back: X => { bug(X, shine, .95); },
    wear: X => { apron(X, C.lea, { len: 10, top: 4 }); belt(X, black, 1.6, C.brass, 5.4); const { P, hx: x, hy: y } = X; for (const a of [2, 5]) P.part().limb(x + a, y - 3, .9, x + a + 1, y + 4, .9, steel); }, neck: X => { collar(X, black, 1.8); },
    hat: X => { ear(X); const { P, x, y } = X; P.part().poly([[x - 9, y - 10], [x - 9, y - 15], [x - 3, y - 19], [x + 4, y - 18], [x + 10, y - 14], [x + 11, y - 7], [x + 5, y - 10]], gran, (a, b, l, r) => a + b < x + y - 21 ? 4 : a - b < x - y + 12 ? 2 : 1); P.line(x - 6, y - 15, x - 2, y - 17, shine, 4, 0).line(x + 2, y - 14, x + 5, y - 11, shine, 3); } });

  /* シオリ。本の妖精。押し花の羽、長いしおり紐 */
  const page = T('#e8dcc0'), violet = T('#8c74c0'), hSi = T('#8c6c58');
  add('f14', { mv: 'cast', sp: violet, sr: violet, c: { leg: white, shoe: hSi, top: T('#4c6c7c'), cap: page, slv: page, arm: SK.p, skin: SK.p, hand: SK.p }, body: { ch: 5.3, hp: 5, sx: 4.7, up: 3.1, lo: 2, th: 3.1, slv: .9 }, head: head('bob', 'L'), map: kin(hSi, violet, SK.p), face: eyes({ soft: 1 }), ic: [0, 1],
    back: X => { if (X.k.ic) return; const { P, cx, cy, tw } = X, v = (tw & 1); fan(X, violet, [[34, 15, 5, T('#e0a0b0')], [2, 18, 5.4], [-32, 20, 5.8, T('#e0a0b0')], [-64, 20, 5.4]]); P.part().limb(cx + 5, cy + 8, 1.2, cx + 10 + Math.max(0, tw), cy + 20 - Math.max(0, tw) * .7, 1.2, red); },
    wear: X => { robe(X, T('#4c6c7c'), { len: 13, l: 6.8, r: 8.4, tr: page, th: 1.8 }); belt(X, red, 1.4); }, neck: X => { collar(X, page, 2); const { P, cx, cy } = X; bloom(P, cx - 4, cy + 4, violet, 1.5); }, hat: X => { ear(X); const { P, x, y } = X; P.part().limb(x - 7, y - 12, 1.2, x + 8, y - 11, 1.2, red); bloom(P, x + 6, y - 13, violet, 2.6); glasses(P, x, y); } });

  /* ---------- 獣人。頭は毛色の丸い土台に、鼻先と耳を足す ---------- */
  const muz = (P, x, y, r, l = 3, w = 3, nose = black) => { P.part().limb(x - 5, y - 3, w, x - 5 - l, y - 2.6, w - .5, r, 1); P.part().limb(x - 6 - l - w * .5, y - 4.4, 1, x - 5 - l - w * .3, y - 4.6, 1.1, nose); P.line(x - 5 - l - 1, y - 1, x - 4, y, nose, 1); };
  const beast = (fur, eye) => kin(fur, eye, fur);
  const ears = (P, x, y, r, r2, L, w = 1) => { for (const [a, b, s] of L) { P.part().poly([[x + a - 3 * w, y + b + 6], [x + a + s, y + b], [x + a + 3.6 * w, y + b + 6]], r, (u, v, l, e) => u - l < 1.4 ? 4 : e - u < 1.4 ? 1 : v > y + b + 2 ? [r2, 0][1] || 2 : 3); P.part().poly([[x + a - 1.4 * w, y + b + 6], [x + a + s * .8, y + b + 2.4], [x + a + 1.8 * w, y + b + 6]], r2, () => 2); } };

  /* トラジ。虎柄の猫。火の色の毛と、引っかき傷の手甲 */
  const tora = T('#d87c38'), belly = T('#f0dcb8'), str = T('#6c3428');
  add('b02', { mv: 'fist', sr: 'hot', sk: 'hot', bare: 1, c: { leg: navy, shin: tora, shoe: tora, top: belly, cap: tora, slv: tora, arm: tora, skin: tora, hand: tora }, body: { ch: 6, hp: 5.2, sx: 5.5, up: 3.2, lo: 2.7, th: 3.9, cf: 3.2 }, head: head('bald', 'B'), map: beast(tora, T('#c8b030')), ic: [1, 1],
    back: X => { tail(X, tora, { w0: 2.1, w1: 2, w2: 1.8, n: 11, a0: .7, c: .26, st: 3, tip: str, tn: 2 }); }, wear: X => { const { P, cx, cy, hx: x, hy: y } = X; for (const b of [6, 10]) P.part().line(cx + 3, cy + b, cx + 6, cy + b + 1, str, 2); P.part().poly([[cx + 1, cy + 3], [cx + 6.4, cy + 4], [x + 6, y + 3], [x + 1, y + 2]], navy, sh(.15, .5, .8)); belt(X, red, 1.7, null, 5.4); P.part().limb(x + 4, y - 1, 1.4, x + 9, y + 5, 1.2, red); }, neck: X => scarf(X, red, { short: 1 }),
    hat: X => { const { P, x, y } = X; ears(P, x, y, tora, rose, [[-5, -21, -2], [5, -21, 2]]); muz(P, x, y, belly, 1.6, 2.8, rose); for (const [a, b, c, d] of [[-4, -15, -4, -12], [-1, -16, -1, -12], [2, -15, 2, -12], [6, -9, 10, -10], [6, -5, 10, -5], [6, -2, 9, -1]]) P.part().line(x + a, y + b, x + c, y + d, str, 2).line(x + a, y + b + 1, x + c, y + d + 1, str, 1); P.line(x + 1, y - 2, x + 4, y - 3, white, 4); } });

  /* ゴンノスケ。冬ごもりの熊。大きな蜂蜜の壺を盾にする */
  const kuma = T('#7c5440'), snout = T('#c89c70');
  add('b03', { mv: 'shield', sr: honey, bare: 1, c: { leg: T('#4c5c7c'), shin: kuma, shoe: kuma, top: kuma, cap: kuma, slv: kuma, arm: kuma, skin: kuma, hand: kuma }, body: { ch: 8.8, hp: 7.8, sx: 7.4, up: 4.5, lo: 3.8, th: 5, cf: 4.4 }, head: head('bald', 'B'), map: beast(kuma, T('#4c3828')), face: eyes({ soft: 1 }), ic: [1, 1],
    back: ({ P, hx: x, hy: y }) => dot(P, [x + 9, y + 1], 2.8, kuma), wear: X => { const { P, cx, cy, hx: x, hy: y } = X; P.part().limb(cx - 4, cy + 9, 3.4, x - 3, y - 3, 3.8, snout); P.part().poly([[x - 7.6, y - 4], [x + 7.6, y - 4], [x + 8, y + 5], [x - 8, y + 5]], T('#4c5c7c'), sh()); P.part().limb(cx + 6, cy + 3, 1.6, x - 2, y - 4, 1.6, T('#4c5c7c')); P.part().line(cx - 4, cy + 5, cx - 1, cy + 7, milk, 4).line(cx - 1, cy + 7, cx + 2, cy + 5, milk, 4); }, neck: X => { },
    hat: X => { const { P, x, y } = X; for (const a of [-6, 7]) { dot(P, [x + a, y - 16], 3.6, kuma); dot(P, [x + a - .4, y - 15.6], 1.8, snout); } muz(P, x, y, snout, 3.4, 3.6); leaf(P, x + 1, y - 15, -70 * A, 7, 2.2, leafG); } });

  /* ハネザエモン。月の兎。身の丈ほどの杵 */
  const usa = T('#e4dcd8'), kon = T('#445c94');
  add('b04', { mv: 'hammer', sr: gold, sp: gold, bare: 1, c: { leg: white, shin: usa, shoe: usa, top: usa, cap: kon, slv: kon, arm: usa, skin: usa, hand: usa }, body: { ch: 5.7, hp: 5.2, sx: 5.2, up: 3.1, lo: 2.3, th: 4.2, cf: 3, slv: .7 }, head: head('bald', 'B'), map: beast(usa, T('#c83c50')), ic: [1, 4],
    back: ({ P, hx: x, hy: y }) => dot(P, [x + 8, y], 3, white, 1), wear: X => { const { P, cx, cy, hx: x, hy: y } = X; P.part().poly([[cx - 6.2, cy + 4], [cx + 6.2, cy + 4], [x + 6.6, y + 5], [x - 6.8, y + 5]], kon, (a, b, l, r) => b > y + 3 ? 4 : sh()(a, b, l, r)); dot(P, [cx + 2, cy + 9], 2.6, gold, 1); belt(X, red, 1.7); }, neck: X => vee(X, white, 4, usa),
    hat: X => { const { P, x, y, tw } = X, t = Math.max(0, Math.min(8, tw)) * .7; for (const [a, o] of [[-3, -1], [4, 0]]) { P.part().limb(x + a, y - 14, 2.8, x + a + 2 + t * .7, y - 21 + t * .3, 3, usa, o).limb(x + a + 2 + t * .7, y - 21 + t * .3, 3, x + a + 4 + t * 1.8, y - 28 + t, 1.8, usa, o); P.part().limb(x + a, y - 15, 1.2, x + a + 3 + t * 1.2, y - 25 + t * .6, 1.1, rose, 1); } muz(P, x, y, white, 1.4, 2.5, rose); P.line(x - 7, y - 1, x - 7, y + 1, white, 4); P.part().limb(x - 8, y - 12, 1.4, x + 8, y - 11, 1.4, red); } });

  /* シオツグ。港の見張りの鴎。船首の形の弓、白い翼 */
  const umi = T('#e0e4e4'), haneG = T('#8898a8'), beak = T('#e8a030');
  add('b05', { mv: 'bow', sr: water, bare: 1, c: { leg: navy, shin: beak, shoe: beak, top: white, cap: navy, slv: navy, arm: umi, skin: umi, hand: umi }, body: { ch: 6, hp: 5, sx: 5.3, up: 3, lo: 2.3, th: 3.5, cf: 1.8, slv: .7 }, head: head('bald', 'B'), map: beast(umi, T('#d89828')), ic: [2, 1],
    back: X => { if (!X.k.ic) { const { P, cx, cy, tw } = X, f = Math.max(0, tw); for (let i = 4; i >= 0; i--) leaf(P, cx + 5, cy + 5 + i * 1.6, (62 - i * 4 - f * 5) * A, 19 - i * 2, 4, i > 2 ? black : i ? haneG : umi); for (const a of [20, 32]) leaf(P, X.hx + 4, X.hy, a * A, 11, 2.2, umi); } },
    wear: X => { belt(X, C.lea, 1.5, C.brass, 5); const { P, cx, cy } = X; for (const b of [6, 9, 12]) P.part().line(cx - 5, cy + b, cx + 4, cy + b, navy, 3); }, neck: X => { const { P, cx, cy } = X; P.part().poly([[cx - 6, cy + 2], [cx + 6, cy + 1], [cx + 8, cy + 6], [cx + 2, cy + 6], [cx - 3, cy + 9]], navy, sh()); P.part().limb(cx - 3, cy + 7, 1.4, cx - 4, cy + 11, 1.1, red); },
    hat: X => { const { P, x, y } = X; P.part().poly([[x - 6, y - 7], [x - 14, y - 5], [x - 16, y - 2], [x - 13, y - 2.6], [x - 6, y - 2]], beak, (a, b) => b < y - 4.6 ? 4 : b < y - 3 ? 3 : 1); P.set(x - 13, y - 2, red, 3); P.part().poly([[x - 9, y - 11], [x - 8, y - 16], [x, y - 18.4], [x + 8, y - 16], [x + 10, y - 10], [x, y - 12]], white, sh(.25, .6, .85)); P.part().limb(x - 9, y - 11, 1.4, x + 9, y - 10, 1.4, navy); dot(P, [x - 5, y - 14], 1.5, C.brass); } });

  /* ヤマネ。木のうろの薬師。背に黒い筋、ふさふさの尾、木の実の首飾り */
  const yam = T('#b88858'), nut = T('#8c5430');
  add('b06', { mv: 'cast', sp: leafG, sr: leafG, bare: 1, c: { leg: yam, shin: yam, shoe: yam, top: belly, cap: moss, slv: moss, arm: yam, skin: yam, hand: yam }, body: { ch: 6.2, hp: 6.2, sx: 5, up: 3.2, lo: 2.5, th: 3.9, cf: 3, slv: .8 }, head: head('bald', 'B'), map: beast(yam, black), face: eyes({ soft: 1 }), ic: [1, 0],
    back: X => { const { P, hx, hy, tw, k } = X; if (k.ic) return; let x = hx + 5, y = hy + 2, a = .5 - Math.min(9, Math.max(-3, tw)) * .05; P.part(); for (let i = 0; i < 9; i++) { const u = x + Math.cos(a) * 3, v = Math.min(-4, y + Math.sin(a) * 3), w = 2.6 + Math.sin((i + 1) / 9 * PI * .8) * 3; P.limb(x, y, w, u, v, w, yam, i % 2 ? -1 : 0); P.set(u, v, str, 2).set(u + 1, v, str, 1); x = u; y = v; a -= .3; } },
    wear: X => { const { P, cx, cy, hx: x, hy: y } = X; P.part().poly([[cx + 1, cy + 3], [cx + 6.4, cy + 4], [x + 6.6, y + 2], [x + 8, y + 7], [x + 2, y + 7], [x + 1, y - 3]], moss, sh(.15, .5, .8)); P.part().poly([[cx - 6.4, cy + 4], [cx - 4, cy + 3], [x - 4, y + 6], [x - 7.4, y + 6]], moss, () => 3); }, neck: X => { const { P, cx, cy } = X; for (let i = 0; i < 6; i++) dot(P, [cx - 6 + i * 2.2, cy + 4 + Math.sin(i / 5 * PI) * 3], 1.5, i % 2 ? nut : red, i % 2 ? 0 : 0); },
    hat: X => { const { P, x, y } = X; for (const a of [-6, 6]) { dot(P, [x + a, y - 15], 3.4, yam); dot(P, [x + a - .4, y - 14.6], 1.8, rose); } muz(P, x, y, belly, 1.6, 3, rose); dot(P, [x + 1, y - 2], 2.8, belly); P.part().limb(x, y - 16, 1, x + 7, y - 10, 1.2, str); P.part().poly([[x - 5, y - 14], [x - 2, y - 19], [x + 5, y - 19], [x + 8, y - 14], [x + 1, y - 16]], nut, (a, b) => (R(a) + R(b) + 90) % 3 === 0 ? 1 : a < x ? 4 : 3); P.part().limb(x + 1, y - 19, 1, x + 2, y - 23, .8, C.wood); } });

  /* レオンハルト。群れの長の獅子。欠けた冠と、幅広の金の剣 */
  const leo = T('#dca850'), mane = T('#a85828'), roy = T('#a82c3c');
  add('b07', { mv: 'sword', sr: gold, sp: gold, bare: 1, c: { leg: roy, shin: gold, shoe: leo, top: gold, cap: gold, slv: leo, arm: leo, skin: leo, hand: leo }, body: { ch: 7.4, hp: 5.8, sx: 6.5, up: 3.9, lo: 3.1, th: 4.4, cf: 3.8, slv: .4 }, head: head('bald', 'B'), map: beast(leo, T('#c87c20')), face: eyes({ brow: 0 }), ic: [2, 1],
    back: X => { const [a, b] = tail(X, leo, { w0: 1.8, w1: 1.5, w2: 1.3, n: 9, a0: .6, c: .22, st: 3 }); cape(X, roy, { len: 15, w: 11 }); if (!X.k.ic) { dot(X.P, [a, b], 2.8, mane); } },
    wear: X => { const { P, cx, cy, hx: x, hy: y, sw } = X; P.part().poly([[x - 6.6, y - 3], [x + 6.6, y - 3], [x + 8 + sw, y + 7], [x - 7.6 + sw * .4, y + 7]], roy, (a, b, l, r) => b > y + 5.4 ? 4 : sh()(a, b, l, r)); belt(X, C.lea, 1.8, gold, 6.2); P.part().line(cx - 5, cy + 9, cx + 4, cy + 9, gold, 1).line(cx - 1, cy + 5, cx - 1, y - 5, gold, 1); }, over: X => pauld(X, gold, 5, roy),
    hair: ({ P, x, y }) => lock(P, x, y, [[-7, -14], [-6, -21], [1, -20], [6, -24], [10, -18], [16, -18], [14, -11], [19, -7], [14, -3], [16, 4], [9, 5], [6, 10], [1, 5], [-5, 8], [-6, 2], [0, -4]], mane), hat: X => { const { P, x, y } = X; lock(P, x, y, [[-9, -10], [-10, -16], [-3, -17], [4, -18], [11, -15], [13, -6], [12, 2], [7, 4], [5, -2], [5, -9], [-1, -12]], mane, 0, 4); dot(P, [x + 5, y - 15], 2.8, leo); dot(P, [x + 4.6, y - 14.6], 1.4, rose); muz(P, x, y, belly, 2.6, 3.3); lock(P, x, y, [[-9, 0], [-3, 0], [1, 1], [-2, 7], [-6, 5]], mane, 0, 4); P.part().poly([[x - 7, y - 15], [x - 8, y - 21], [x - 5, y - 18], [x - 2, y - 23], [x + 1, y - 18], [x + 3, y - 20], [x + 5, y - 15]], gold, sh(.3, .6, .85)); dot(P, [x - 2, y - 17], 1.2, red, 1); } });

  /* ブチ。笑うハイエナ。ぶち模様と逆毛、両手に骨の匕首 */
  const hai = T('#b89468'), spot = T('#5c4030'), scar = T('#8c3c34');
  add('b08', { mv: 'twin', sr: 'hot', sk: 'hot', bare: 1, c: { leg: spot, shin: hai, shoe: spot, top: hai, cap: hai, slv: hai, arm: hai, skin: hai, hand: spot }, body: { ch: 6, hp: 4.9, sx: 5.4, up: 3, lo: 2.4, th: 3.6, cf: 2.9 }, head: head('bald', 'B'), map: beast(hai, T('#d8a020')), face: eyes({ brow: 0 }), ic: [2, 1],
    back: X => { tail(X, hai, { w0: 1.8, w1: 2.4, w2: 1.8, n: 7, a0: .8, c: .2, tip: spot, tn: 3 }); }, wear: X => { const { P, cx, cy, hx: x, hy: y } = X; for (const [a, b] of [[3, 6], [5, 10], [0, 9], [3, 13]]) dot(P, [cx + a, cy + b], 1.1, spot); P.part().limb(cx + 6, cy + 3, 1.5, x - 5, y - 4, 1.5, scar); P.part().poly([[x - 6, y - 3], [x + 6, y - 3], [x + 7, y + 6], [x + 2, y + 4], [x - 2, y + 7], [x - 6.6, y + 4]], scar, sh()); belt(X, C.lea, 1.6, milk, 5.2); }, over: X => { for (const [a, b] of [[0, 1], [2, 4]]) dot(X.P, [X.sN[0] + a, X.sN[1] + b], 1.1, spot); },
    hair: ({ P, x, y }) => lock(P, x, y, [[1, -15], [3, -22], [6, -18], [10, -21], [11, -15], [15, -15], [13, -9], [17, -6], [12, -3], [13, 3], [8, 2], [5, -6]], spot, 0, 4), hat: X => { const { P, x, y } = X; for (const a of [-4, 6]) { dot(P, [x + a, y - 17], 3, hai); dot(P, [x + a - .4, y - 16.6], 1.4, spot); } muz(P, x, y, T('#6c5040'), 4.4, 2.9); P.line(x - 9, y - 1, x - 2, y, red, 1); for (const a of [-8, -6, -4]) P.set(x + a, y, white, 4); for (const [a, b] of [[4, -11], [7, -6], [3, -3], [0, -14]]) dot(P, [x + a, y + b], 1, spot); } });
})();
