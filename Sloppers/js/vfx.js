/* 戦いの効果の組み立て。形は fxgl.js(板)、色は mats.js の fx…(8段の色)、置き方と時間をここで決める。
   ・効果は名前つきの手順。SL.fx('名前', (f, e) => {…}) で足す。技だけの特別な絵は 'sk.冒険者id.技番号(0〜2)' の名で足せば、汎用の代わりに出る。
   ・色の決まり: 通常攻撃=鋼の白(W) / 技=冒険者の色 / 属性の形=属性の色 / 敵の攻撃と予兆=赤(Foe)だけ。敵の赤は味方に使わない。
   ・派手さは下の SL.FXSET だけで変えられる。
   ・画面の揺れ、点滅、画面全体の光、地割れ(ひび)、地面に残る跡は作らない。なめらかなのは、まわりを照らす光(g.light)だけ */
(function () {
  'use strict';
  const SL = window.SL, SH = SL.FXGL.SH, min = Math.min, max = Math.max, abs = Math.abs, floor = Math.floor, round = Math.round, S1 = Math.sin, C1 = Math.cos, rnd = Math.random, PI = Math.PI, hyp = Math.hypot;
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t, rr = a => typeof a === 'number' ? a : a[0] + (a[1] - a[0]) * rnd(), sg = () => rnd() < 0.5 ? 1 : -1, sp = w => (rnd() - 0.5) * 2 * w;

  /* ---- 派手さの調整 ---- */
  SL.FXSET = {
    size: [0.8, 1, 1.25],   /* 大きさ [通常攻撃, 技1・2, 技3] */
    parts: [0.6, 1, 1.5],   /* 粒の多さ [同じ] */
    life: 1,                /* 長さの倍率 */
    light: 1,               /* まわりを照らす光の強さ */
    zone: 1,                /* 敵の予兆の濃さ */
    busy: 22                /* 出ている板がこの数より多い時、通常攻撃の粒を省く */
  };
  /* 光の色。まわりを照らす光と、札の色分けに使う */
  SL.VC = { W: [0.86, 0.92, 1], R: [1, 0.56, 0.24], Y: [1, 0.82, 0.36], B: [0.4, 0.72, 1], G: [0.5, 1, 0.55], V: [0.72, 0.5, 1], Foe: [1, 0.34, 0.2], ElF: [1, 0.5, 0.18], ElW: [0.32, 0.74, 1], ElA: [0.6, 1, 0.74], ElL: [1, 0.92, 0.62], ElD: [0.5, 0.26, 0.86], Dust: [0.8, 0.7, 0.55], Ink: [0.3, 0.28, 0.4] };
  /* 属性。番号は fxgl.js の sigil・area・lane と同じ */
  const EL = SL.FXEL = { none: 0, fire: 1, water: 2, wind: 3, light: 4, dark: 5 }, ELP = { fire: 'ElF', water: 'ElW', wind: 'ElA', light: 'ElL', dark: 'ElD' };

  const PX = 0, STREAK = 1, STAR = 2, PLUS = 3, ZED = 4, BUB = 5, DRIP = 6, LEAF = 7, KIND = { px: PX, streak: STREAK, star: STAR, plus: PLUS, z: ZED, bub: BUB, drip: DRIP, leaf: LEAF };
  const FX = {}; SL.fx = (name, fn) => { FX[name] = fn; };

  /* ==== 効果の一覧 ==== f:道具 e:{x,y,z:所 ang:画面での打った向き dx,dy:地面での向き S:相手に合わせた大きさ k:0通常 1技 2大技 pal:色 el:属性 bw,bh:相手の体 r:範囲 u:本人か相手} */

  /* ---- 武器の振り。体を中心にした斜めの面に置くので、背中側は体に隠れる ---- [始まりの角, 終わりの角, 太さ] か [突きの太さ] */
  const ARM = { sword: [118, -34, 0.3], great: [146, -30, 0.36], axe: [130, -24, 0.4], mace: [118, -20, 0.36], kick: [-62, 34, 0.32], foe: [104, -36, 0.36], spear: [2.8], rapier: [1.8], punch: [2.2] };
  SL.fx('swing', (f, e) => { const A = ARM[e.arm]; if (!A) return; const l = e.k ? 0.26 : 0.2; if (A.length > 1) f.arc(e.R, A[0] * PI / 180, (A[1] - A[0]) * PI / 180, A[2] * (e.k ? 1.2 : 1), l, { dl: e.dl, act: 1 }); else f.at(e.f * (e.R * 0.62), 0, 0).bb('thrust', e.f > 0 ? e.tz : PI - e.tz, e.R * 0.5, 7, l, { b: A[0] * (e.k ? 1.35 : 1), dl: e.dl, act: 1 }); });

  /* ---- 当たり。種類ごとに形を変える ---- */
  SL.fx('hit.cut', (f, e) => { const s = sg(), a = e.ang + s * (0.45 + rnd() * 0.5); f.bb('cut', a, 26 * e.S, 10 * e.S, 0.24, { b: 2.4 + e.k * 0.8, c: 0.5 * s }); if (e.k > 1) f.bb('cut', a - s * 1.5, 28 * e.S, 10 * e.S, 0.26, { b: 3.6, c: -0.5 * s, dl: 0.07 }); f.pt('streak', [4, 6], { mv: 'cone', a: s * 0.4, sp: 0.8, v: [90, 170], g: 220, dr: 3, l: [0.12, 0.24], v0: 7, v1: 3 }); if (e.k) f.light(44, 0.18); });
  SL.fx('hit.pierce', (f, e) => { f.bb('thrust', e.ang, 24 * e.S, 6, 0.22, { b: 2.4 + e.k * 0.8, off: 5 * e.S }); f.bb('ring', e.ang, 4.5 * e.S, 11 * e.S, 0.22, { a: 0.25, b: 1, dl: 0.03 }); f.pt('streak', [3, 5], { mv: 'cone', sp: 0.4, v: [130, 220], g: 40, dr: 3, l: [0.1, 0.18], v0: 7, v1: 3 }); if (e.k) f.light(40, 0.16); });
  SL.fx('hit.blunt', (f, e) => { f.bb('burst', 0, 17 * e.S, 15 * e.S, 0.24, { a: 9, b: 0.95 }); f.gr('ring', 20 * e.S, 0.28, { a: 0.35, b: 3.4, c: 0.7, pal: 'Dust' }); f.pt('px', [3, 5], { mv: 'gnd', z0: 1, v: [30, 60], vz: [30, 70], g: 260, dr: 2, l: [0.25, 0.45], s: [1, 2], pal: 'Dust', v0: 5, v1: 2 }); if (e.k) f.light(44, 0.18); });
  SL.fx('hit.shot', (f, e) => { f.bb('burst', 0, 11 * e.S, 10 * e.S, 0.18, { a: 6, b: 0.85 }); f.pt('streak', [3, 4], { mv: 'cone', a: PI, sp: 1.6, v: [60, 120], g: 180, dr: 3, l: [0.08, 0.18], v0: 7, v1: 3 }); if (e.k) f.light(34, 0.12); });
  SL.fx('hit.art', (f, e) => { f.bb('cross', 0, 14 * e.S, 15 * e.S, 0.26, { a: 0 }); f.bb('ring', 0, 14 * e.S, 13 * e.S, 0.28, { a: 0.3, b: 2, dl: 0.03 }); f.pt('px', [4, 6], { mv: 'rad', v: [50, 100], dr: 3, l: [0.2, 0.4], v0: 6, v1: 2 }); f.light(40, 0.2); });
  SL.fx('hit.foe', (f, e) => { f.bb('burst', 0, 13 * e.S, 12 * e.S, 0.2, { a: 7, b: 0.9 }); f.pt('streak', [3, 5], { mv: 'cone', sp: 1.4, v: [60, 130], g: 200, dr: 3, l: [0.1, 0.2], v0: 6, v1: 2 }); });
  /* 大技の足もと。輪が走り、土が跳ねる(ひびは入れない) */
  SL.fx('hit.heavy', (f, e) => { f.gr('ring', 42 * e.S, 0.36, { a: 0.2, b: 6, c: 1 }); for (const s of [-1, 1]) f.at(s * 15 * e.S, 1, 0).up('puff', 9 * e.S, 8 * e.S, 0.42, { pal: 'Dust', mx: s * 26, dl: 0.03 }); f.pt('px', [5, 8], { mv: 'gnd', z0: 1, v: [50, 110], vz: [50, 110], g: 320, dr: 1.6, l: [0.35, 0.6], s: [1, 2], pal: 'Dust', v0: 5, v1: 1 }); f.light(70, 0.24); });
  SL.fx('crit', (f, e) => { f.at(0, 1, 3).bb('cross', 0, 19 * e.S, 21 * e.S, 0.26, { a: 0.35, pal: 'ElL' }); f.pt('streak', [5, 7], { mv: 'rad', v: [110, 200], g: 80, dr: 3, l: [0.12, 0.24], pal: 'ElL', v0: 7, v1: 2 }); });
  SL.fx('weak', (f, e) => { f.bb('ring', 0, 15 * e.S, 14 * e.S, 0.24, { a: 0.4, b: 2.4, c: 0.8, pal: 'Y' }); f.pt('star', [2, 4], { mv: 'rad', v: [40, 80], dr: 4, l: [0.25, 0.4], s: 2, s1: 1, pal: 'Y', v0: 5, v1: 2 }); });
  SL.fx('guard', (f, e) => { f.bb('ring', e.ang, 4, 10 * e.S, 0.18, { a: 0.5, b: 2, pal: 'W' }); f.pt('streak', [3, 4], { mv: 'cone', a: PI, sp: 1.3, v: [70, 130], g: 320, dr: 2, l: [0.14, 0.26], pal: 'W', v0: 6, v1: 1 }); });
  SL.fx('miss', (f, e) => { f.bb('cut', e.ang + 0.25, 17, 7, 0.22, { b: 1.4, c: 0.6, pal: 'Dust' }); });

  /* ---- 属性(相手ひとり) ---- 炎=下から立ちのぼる / 水=跳ねて落ちる / 風=体のまわりを回る / 光=上から降りて外へ散る / 闇=内へ吸い込む / 無=まっすぐな力 */
  SL.fx('el.fire', (f, e) => { f.up('flame', 11 * e.S, 18 * e.S, 0.46); f.at(-8 * e.S, 1, 0).up('flame', 7 * e.S, 11 * e.S, 0.36, { dl: 0.05 }); f.at(9 * e.S, 2, 0).up('flame', 6 * e.S, 10 * e.S, 0.38, { dl: 0.09 }); f.pt('px', [5, 8], { mv: 'up', at: 11, z0: 6, v: [8, 26], vz: [40, 90], g: -50, dr: 1.4, sw: 8, l: [0.4, 0.75], s: [1, 2], v0: 6, v1: 1 }); f.light(74, 0.42); });
  SL.fx('el.water', (f, e) => { f.up('crown', 21 * e.S, 15 * e.S, 0.46); f.gr('area', 24 * e.S, 0.5, { a: 2 }); f.pt('drip', [5, 8], { mv: 'rad', z0: 8, v: [30, 80], vz: [40, 100], g: 300, l: [0.4, 0.6], v0: 6, v1: 3 }); f.light(54, 0.24); });
  SL.fx('el.wind', (f, e) => { const s = sg(), R = e.bw * 0.62 + 8; for (let i = 0; i < 3; i++) f.at(0, 0, 0).flat('slash', R * (1 - i * 0.13) * f.K, 5 + i * e.bh * 0.32, 0.42, { a: rnd() * 6, b: s * 4.3, c: 0.42, dl: i * 0.05, mz: 16 }); f.pt('leaf', [3, 5], { mv: 'orb', at: R, z0: 6, v: s * 150, vz: [20, 50], l: [0.35, 0.55], v0: 6, v1: 2 }); });
  SL.fx('el.light', (f, e) => { f.at(0, -3, 0).up('pillar', 12 * e.S, 42 * e.S, 0.42); f.bb('burst', 0, 21 * e.S, 21 * e.S, 0.3, { a: 12, b: 0.6, dl: 0.03 }); f.gr('area', 24 * e.S, 0.4, { a: 4, dl: 0.04 }); f.pt('star', [3, 5], { mv: 'up', at: 12, z0: 4, v: [2, 8], vz: [30, 70], dr: 1.2, l: [0.35, 0.6], s: 2, s1: 1, v0: 7, v1: 3 }); f.light(80, 0.3); });
  SL.fx('el.dark', (f, e) => { f.bb('dark', 0, 19 * e.S, 18 * e.S, 0.48); f.pt('px', [5, 8], { mv: 'in', at: 28 * e.S, l: [0.24, 0.4], s: [1, 2], v0: 2, v1: 6 }); f.light(50, 0.34, 0.8); });
  SL.fx('el.none', (f, e) => { f.bb('ring', 0, 20 * e.S, 18 * e.S, 0.26, { a: 0.35, b: 3, c: 0.5, dl: 0.03 }); f.light(48, 0.2); });

  /* ---- 属性(円の範囲) ---- 地面の広がりは、本当に当たる広さ(横r・縦0.8r)に合わせる */
  const spots = (e, n, fn) => { const a0 = rnd() * 6; for (let i = 0; i < n; i++) { const a = a0 + i * 2.4, q = Math.sqrt((i + 0.6) / n) * 0.86; fn(C1(a) * e.r * q, S1(a) * e.r * 0.8 * q, q, i); } };
  SL.fx('area.fire', (f, e) => { f.gr('area', e.r, 0.62, { a: 1 }); spots(e, clamp(round(e.r / 11), 4, 9), (x, y, q) => f.at(x, y, 0).up('flame', 9 + rnd() * 4, 11 + rnd() * 6, 0.44, { dl: q * 0.2 })); f.light(e.r * 1.5, 0.5); });
  SL.fx('area.water', (f, e) => { f.gr('area', e.r, 0.66, { a: 2 }); spots(e, clamp(round(e.r / 18), 3, 5), (x, y, q) => f.at(x, y, 0).up('crown', 13, 9 + rnd() * 4, 0.4, { dl: q * 0.2 })); f.light(e.r * 1.2, 0.36); });
  SL.fx('area.wind', (f, e) => { const s = sg(); f.gr('area', e.r, 0.6, { a: 3 }); for (let i = 0; i < 3; i++) f.flat('slash', e.r * (0.42 + i * 0.2), 5 + i * 9, 0.5, { a: rnd() * 6, b: s * 3.8, c: 0.24, dl: i * 0.05, mz: 14 }); f.pt('leaf', [6, 9], { mv: 'orb', at: e.r * 0.6, z0: 4, v: s * 190, vz: [16, 44], l: [0.4, 0.7], v0: 6, v1: 2 }); });
  SL.fx('area.light', (f, e) => { f.gr('area', e.r, 0.5, { a: 4 }); spots(e, clamp(round(e.r / 20), 3, 5), (x, y, q) => f.at(x, y, 0).up('pillar', 4.5, 26 + rnd() * 10, 0.36, { dl: q * 0.16 })); f.light(e.r * 1.6, 0.4); });
  SL.fx('area.dark', (f, e) => { f.gr('area', e.r, 0.66, { a: 5 }); f.pt('px', [12, 16], { mv: 'gin', at: e.r, z0: 2, l: [0.35, 0.6], s: [1, 2], v0: 1, v1: 5 }); f.light(e.r, 0.44, 0.7); });
  SL.fx('area.none', (f, e) => { f.gr('area', e.r, 0.46, { a: 0 }); spots(e, 5, (x, y, q) => f.at(x, y, 0).up('puff', 8, 7, 0.4, { pal: 'Dust', dl: q * 0.14 })); f.light(e.r * 1.1, 0.26); });

  /* ---- 属性(一直線) ---- 足もとから、打つ向きのまま地面を走る */
  const along = (e, n, fn) => { for (let i = 0; i < n; i++) { const q = (i + 0.7) / n, s = sp(e.w * 0.5); fn(e.dx * e.r * q - e.dy * s, e.dy * e.r * q + e.dx * s, q); } };
  for (const k in EL) SL.fx('line.' + k, (f, e) => { f.lane('lane', e.r, e.w, 0.5, { a: EL[k] }); const n = clamp(round(e.r / 34), 3, 7), S = { fire: ['flame', 7, 12, 0.38], water: ['crown', 12, 9, 0.36], light: ['pillar', 3.5, 22, 0.3], none: ['puff', 7, 6, 0.36] }[k]; if (S) along(e, n, (x, y, q) => f.at(x, y, 0).up(S[0], S[1], S[2], S[3], { dl: q * 0.2, pal: k === 'none' ? 'Dust' : e.pal })); if (k === 'wind') f.pt('leaf', [6, 9], { mv: 'run', v: [160, 280], z0: 6, l: [0.3, 0.5], v0: 6, v1: 3 }); if (k === 'dark') f.pt('px', [8, 12], { mv: 'run', v: [60, 160], z0: 4, l: [0.3, 0.55], s: [1, 2], v0: 5, v1: 1 }); f.light(80, 0.34, 0.8, e.dx * e.r * 0.4, e.dy * e.r * 0.4); });

  /* ---- 属性(全体) ---- 大きな輪が一度だけ走る。形は一人ずつの el.… が受け持つ */
  SL.fx('all', (f, e) => { const R = min(190, e.r); f.gr('ring', R, 0.6, { a: 0.1, b: 8, c: 0.6 }); f.gr('ring', R * 0.8, 0.6, { a: 0.1, b: 4, c: 0.6, dl: 0.1 }); f.light(150, 0.4, 0.8); });

  /* ---- 技の合図 ---- 技1=手もとの光 技2=小さな陣 技3=大きな陣。陣は地面に平らで、振り下ろすまで出る */
  SL.fx('cast.0', (f, e) => { f.follow(); f.at(0, 2, 0).bb('cross', 0, 8, 9, 0.24, { a: 0 }); f.pt('px', [4, 5], { mv: 'in', at: 18, l: [0.18, 0.28], v0: 3, v1: 7 }); });
  SL.fx('cast.1', (f, e) => { f.follow(); f.gr('sigil', 20 * e.fs, e.d, { c: EL[e.el] }); f.pt('px', [5, 7], { mv: 'in', at: 22, l: [0.2, 0.34], v0: 3, v1: 7 }); f.light(46, e.d, 0.6); });
  SL.fx('cast.2', (f, e) => { f.follow(); f.gr('sigil', 33 * e.fs, e.d, { c: EL[e.el] }); f.pt('px', [10, 14], { mv: 'up', at: 28 * e.fs, z0: 1, v: [2, 6], vz: [40, 90], g: -30, dr: 1, l: [0.45, 0.8], s: [1, 2], v0: 7, v1: 2 }); f.pt('streak', [4, 6], { mv: 'up', at: 24 * e.fs, z0: 1, v: 0, vz: [90, 150], l: [0.25, 0.45], v0: 6, v1: 3 }); f.light(84, e.d, 0.9); });

  /* ---- 撃つ時 ---- */
  SL.fx('muzzle.gun', (f, e) => { f.bb('burst', e.ang, 9, 6, 0.1, { a: 5, b: 1, off: 5, pal: 'Y' }); f.at(0, 0, 2).bb('puff', 0, 5, 5, 0.4, { pal: 'Dust', mz: 14, dl: 0.05 }); f.light(34, 0.08); });
  SL.fx('muzzle.bow', (f, e) => { f.at(0, 2, 0).bb('cut', e.ang + PI / 2, 12, 6, 0.18, { b: 1.8, c: 0.7 }); });
  SL.fx('muzzle.art', (f, e) => { f.at(0, 2, 0).bb('ring', e.ang, 6, 12, 0.22, { a: 0.2, b: 2 }); f.pt('px', [4, 6], { mv: 'cone', sp: 1.2, v: [30, 70], dr: 3, l: 0.22, v0: 6, v1: 3 }); });

  /* ---- 助ける技 ---- */
  SL.fx('heal', (f, e) => { f.follow(); f.gr('ring', 17 * e.fs, 0.42, { a: 0.4, b: 2.6, pal: 'G' }); f.pt('plus', [4, 6], { mv: 'up', at: 11, z0: 4, v: [2, 6], vz: [26, 50], dr: 1.2, l: [0.5, 0.85], pal: 'G', v0: 5, v1: 3 }); f.light(34, 0.4, 0.6, 0, 0, 'G'); });
  SL.fx('barrier', (f, e) => { f.follow(); f.at(0, 4, -2).up('dome', e.bw * 0.6 + 9, e.bh * 0.5 + 7, 0.62, { pal: e.foe ? 'Foe' : 'B' }); f.gr('ring', 22 * e.fs, 0.36, { a: 0.5, b: 2.4, pal: e.foe ? 'Foe' : 'B' }); });
  SL.fx('buff', (f, e) => { f.follow(); f.at(0, 3, 2).up('chev', 9, e.bh * 0.5 + 2, 0.56, { a: 1, pal: 'Y' }); f.pt('px', [3, 5], { mv: 'up', at: 11, z0: 2, v: [2, 6], vz: [40, 70], dr: 1, l: [0.35, 0.55], pal: 'Y', v0: 5, v1: 2 }); });
  SL.fx('debuff', (f, e) => { f.follow(); f.at(0, 3, 2).up('chev', 9, e.bh * 0.5 + 2, 0.56, { a: -1, pal: 'V' }); f.pt('px', [3, 5], { mv: 'up', at: 11, z0: 26, v: [2, 6], vz: [-50, -24], l: [0.35, 0.55], pal: 'V', v0: 4, v1: 1 }); });
  SL.fx('cool', (f, e) => { f.follow(); f.at(0, 2, 16).bb('ring', 0, 7, 7, 0.32, { a: 0.9, b: 1.6, pal: 'Y' }); f.at(0, 2, 16).bb('cross', 0, 6, 7, 0.28, { a: 0, pal: 'Y', dl: 0.06 }); });
  SL.fx('cure', (f, e) => { f.follow(); for (let i = 0; i < 2; i++) f.flat('slash', 15 * e.fs, 3 + i * 8, 0.42, { a: i * 3, b: 4.2, c: 0.42, mz: 34, pal: 'ElA' }); f.pt('star', [3, 4], { mv: 'up', at: 10, z0: 10, v: [2, 8], vz: [30, 56], dr: 1.4, l: [0.4, 0.6], s: 2, s1: 2, pal: 'ElA', v0: 6, v1: 3 }); });
  SL.fx('taunt', (f, e) => { f.follow(); f.gr('ring', 66, 0.5, { a: 0.15, b: 4, c: 0.4 }); f.gr('ring', 40, 0.4, { a: 0.2, b: 3, dl: 0.08 }); });

  /* ---- 状態異常。かかった時の一度だけの絵(続く間の絵は aura) ---- */
  SL.fx('ail.burn', f => { f.up('flame', 10, 15, 0.42, { pal: 'ElF' }); f.light(50, 0.3, 0.8, 0, 0, 'ElF'); });
  SL.fx('ail.poison', (f, e) => { f.bb('puff', 0, 13 * e.S, 12 * e.S, 0.45, { pal: 'V' }); f.pt('bub', [4, 6], { mv: 'rad', v: [16, 40], vz: [10, 30], l: [0.35, 0.6], s: 3, pal: 'V', v0: 5, v1: 3 }); });
  SL.fx('ail.bleed', (f, e) => { f.bb('cut', e.ang + 0.8, 14 * e.S, 6, 0.22, { b: 1.6, c: 0.4, pal: 'Foe' }); f.pt('drip', [4, 6], { mv: 'cone', a: 0.5, sp: 1.2, v: [40, 90], g: 300, l: [0.35, 0.6], s: [1, 2], pal: 'Foe', v0: 3, v1: 1 }); });
  SL.fx('ail.freeze', (f, e) => { f.up('crystal', e.bw * 0.6 + 4, e.bh * 0.42, 0.5, { a: 2, pal: 'B' }); f.pt('px', [5, 7], { mv: 'rad', v: [40, 80], g: 160, l: [0.3, 0.5], s: [1, 2], pal: 'B', v0: 7, v1: 3 }); f.light(44, 0.3, 0.8, 0, 0, 'B'); });
  SL.fx('ail.stun', f => { f.bb('cross', 0, 12, 12, 0.26, { a: 0.4, pal: 'Y' }); f.pt('star', [3, 4], { mv: 'rad', v: [40, 70], dr: 3, l: 0.4, s: 2, s1: 1, pal: 'Y', v0: 5, v1: 2 }); });
  SL.fx('ail.sleep', f => { f.follow(); f.pt('z', [2, 2], { mv: 'up', at: 6, v: 8, vz: [14, 24], l: [0.7, 1], s: 4, s1: 6, pal: 'B', v0: 6, v1: 3 }); });
  SL.fx('ail.blind', f => { f.follow(); f.at(0, 2, -6).bb('puff', 0, 12, 9, 0.6, { pal: 'Ink' }); });
  SL.fx('ail.curse', (f, e) => { f.bb('dark', 0, 14 * e.S, 14 * e.S, 0.46, { pal: 'ElD' }); });
  SL.fx('ail.seal', f => { f.follow(); f.at(0, 2, -4).bb('ring', 0, 12, 12, 0.3, { a: 0.95, b: 2, pal: 'V' }); f.at(0, 2, -4).bb('cut', PI / 4, 11, 4, 0.34, { b: 1.5, c: 0, pal: 'V', dl: 0.08 }); f.at(0, 2, -4).bb('cut', -PI / 4, 11, 4, 0.34, { b: 1.5, c: 0, pal: 'V', dl: 0.12 }); });
  SL.fx('ail.para', (f, e) => { for (let i = 0; i < 3; i++) f.at(sp(e.bw * 0.3), 2, sp(e.bh * 0.24)).bb('zap', sp(1), 13, 5, 0.22, { pal: 'Y', dl: i * 0.05 }); });
  /* じわじわの傷 */
  SL.fx('dot.burn', f => { f.pt('px', [2, 4], { mv: 'up', at: 7, v: [6, 20], vz: [30, 60], g: -40, sw: 6, l: [0.3, 0.5], s: [1, 2], pal: 'ElF', v0: 6, v1: 2 }); });
  SL.fx('dot.poison', f => { f.pt('bub', [2, 3], { mv: 'up', at: 7, v: [5, 15], vz: [16, 34], l: [0.35, 0.55], s: 3, pal: 'V', v0: 5, v1: 3 }); });
  SL.fx('dot.bleed', f => { f.pt('drip', [2, 3], { mv: 'rad', v: [20, 44], vz: [10, 40], g: 280, l: [0.4, 0.6], pal: 'Foe', v0: 3, v1: 1 }); });
  SL.fx('dot', f => { f.pt('px', 3, { mv: 'rad', v: [20, 40], l: 0.3, pal: 'V', v0: 5, v1: 2 }); });

  /* ---- 盾が割れる・倒れる・戻る ---- */
  SL.fx('break', (f, e) => { const n = e.boss ? 11 : 7; for (let i = 0; i < n; i++) { const a = i / n * 6.28 + rnd() * 0.5, v = (70 + rnd() * 80) * (e.boss ? 1.3 : 1); f.at(C1(a) * 7, 2, S1(a) * 9).bb('tri', a, 3 + rnd() * 3, 4 + rnd() * 3, 0.5 + rnd() * 0.24, { pal: 'B', mx: C1(a) * v, mz: S1(a) * v + 50, g: 260, sp: sp(12) }); } f.bb('ring', 0, 25 * e.S, 23 * e.S, 0.3, { a: 0.3, b: 3.4, c: 0.5, pal: 'B' }); f.gr('ring', 40 * e.S, 0.4, { a: 0.3, b: 4, pal: 'B', dl: 0.05 }); f.light(80, 0.26, 1, 0, 0, 'B'); });
  const bits = (f, e, n) => f.pt('px', n, { mv: 'body', l: [0.45, 0.9], s: [1, 3], s1: 1, g: -20, dr: 1.4, sw: 4, vz: [14, 46], v0: 6, v1: 1 });
  SL.fx('death', (f, e) => { for (const s of [-1, 1]) f.at(s * 9, 2, 0).up('puff', 9, 8, 0.46, { pal: 'Dust', mx: s * 14, dl: rnd() * 0.06 }); f.gr('ring', 22 * e.S, 0.34, { a: 0.3, b: 3, c: 0.8, pal: 'Dust' }); bits(f, e, [16, 22]); });
  SL.fx('death.boss', (f, e) => { for (let i = 0; i < 8; i++) f.at(sp(36), 2 + sp(8), rnd() * 22).up('puff', 11 + rnd() * 5, 10 + rnd() * 4, 0.6, { pal: 'Dust', dl: i * 0.08, mz: 10 }); f.gr('ring', 84, 0.62, { a: 0.1, b: 8, c: 0.8 }); f.gr('ring', 116, 0.8, { a: 0.1, b: 5, pal: 'Dust', dl: 0.14 }); for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, v = 60 + rnd() * 90; f.at(C1(a) * 10, 2, S1(a) * 10).bb('tri', a, 3 + rnd() * 3, 4 + rnd() * 3, 0.7, { pal: 'W', mx: C1(a) * v, mz: S1(a) * v + 70, g: 240, sp: sp(10) }); } bits(f, e, [40, 52]); f.light(120, 0.6); });
  SL.fx('down', f => { for (const s of [-1, 1]) f.at(s * 8, 2, 0).up('puff', 8, 7, 0.44, { pal: 'Dust', mx: s * 16 }); });
  SL.fx('revive', (f, e) => { f.follow(); f.at(0, -3, 0).up('pillar', 11, 44, 0.7, { pal: 'G' }); f.gr('sigil', 26, 0.8, { c: EL.light, pal: 'G' }); f.pt('plus', [6, 8], { mv: 'up', at: 12, z0: 2, v: [2, 8], vz: [30, 64], dr: 1, l: [0.6, 1], pal: 'G', v0: 5, v1: 3 }); f.light(80, 0.7, 0.9, 0, 0, 'G'); });
  SL.fx('level', f => { f.follow(); f.at(0, 3, 0).up('chev', 11, 22, 0.7, { a: 1, pal: 'Y' }); f.gr('ring', 24, 0.5, { a: 0.3, b: 3, pal: 'Y' }); f.pt('star', [5, 7], { mv: 'up', at: 12, z0: 2, v: [2, 8], vz: [36, 70], dr: 1, l: [0.5, 0.9], s: 2, s1: 1, pal: 'Y', v0: 5, v1: 2 }); f.light(50, 0.5, 0.7, 0, 0, 'Y'); });
  SL.fx('warp', f => { f.at(0, -3, 0).up('pillar', 9, 40, 0.5, { pal: 'B' }); for (let i = 0; i < 3; i++) f.flat('slash', 16, 2 + i * 8, 0.46, { a: i * 2, b: 4.4, c: 0.26, mz: 30, dl: i * 0.05, pal: 'B' }); f.light(56, 0.4, 0.8, 0, 0, 'B'); });
  SL.fx('boss', f => { f.gr('ring', 96, 0.7, { a: 0.1, b: 8, c: 1, pal: 'Foe' }); f.gr('ring', 66, 0.6, { a: 0.1, b: 5, c: 1, pal: 'Dust', dl: 0.1 }); for (let i = 0; i < 6; i++) { const a = i * 1.05; f.at(C1(a) * 30, S1(a) * 18, 0).up('puff', 11, 9, 0.6, { pal: 'Dust', dl: 0.04 * i, mx: C1(a) * 24 }); } f.light(100, 0.6); });
  SL.fx('gain', f => { f.gr('sigil', 40, 1.2, { c: EL.light, pal: 'Y' }); f.pt('star', [10, 14], { mv: 'up', at: 34, z0: 1, v: [2, 8], vz: [40, 90], dr: 1, l: [0.6, 1.1], s: 2, s1: 1, pal: 'Y', v0: 5, v1: 2 }); f.light(100, 0.9, 0.8, 0, 0, 'Y'); });

  /* ==== 仕組み ==== */
  SL.Vfx = function (g, sh) {
    const V = sh.V, SET = SL.FXSET, NP = 420, NQ = 200, P = [], Q = [], lits = [], shots = [], st = { ema: 1 / 60, slow: 0, fast: 0 }, vx = { q: 1, st, FX, n: 0 };
    for (let i = 0; i < NP; i++) P.push({ on: 0, si: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, t: 0, l: 1, dl: 0, s0: 1, s1: 1, R: null, v0: 7, v1: 3, sw: 0, ph: 0, u: null, orb: 0, r: 0 });
    for (let i = 0; i < NQ; i++) Q.push({ on: 0, lay: 0, sh: 0, pal: 0, x: 0, y: 0, z: 0, ux: 0, uy: 0, uz: 0, vx: 0, vy: 0, vz: 0, hx: 0, hy: 0, t: 0, l: 1, dl: 0, a: 0, b: 0, c: 0, sd: 0, al: 1, u: null, act: null, mx: 0, mz: 0, g: 0, sp: 0, an: 0 });
    /* 色の段。板は番号、粒は 0〜1 の値で使う */
    const PAL = {}, RMP = {}; for (const k in SL.VC) { const m = SL.M['fx' + k]; PAL[k] = m.id; RMP[k] = m.ramp.map(c => [c[0] / 255, c[1] / 255, c[2] / 255]); }

    let X = 0, Y = 0, Sc = 1, Wd = 1; const proj = (x, y, z) => { Wd = max(0.25, 1 + (V.y - y) * V.p); Sc = 1 / Wd; X = g.VW / 2 + (x - V.x) * Sc; Y = V.b + ((y - V.y) * V.q - z) * Sc; }, off = m => X < -m || Y < -m || X > g.VW + m || Y > g.VH + m;
    const plate = (q, x, y, z, t) => { const h = max(abs(q.ux) + abs(q.vx), abs(q.uy) + abs(q.vy), abs(q.uz) + abs(q.vz)); proj(x, y, z); if (off(h * Sc + 4) || V.y - y < -300) return; g.plate(q.lay, q.sh, q.pal, x - V.x, y - V.y, z, q.ux, q.uy, q.uz, q.vx, q.vy, q.vz, q.hx, q.hy, t, q.a, q.b, q.c, q.sd, q.al); };

    /* ---- 道具(f) ---- 効果の手順から呼ぶ。所は e の点からのずれ(at)で決める。色は指定がなければ e.pal */
    const E = { x: 0, y: 0, z: 0, ang: 0, dx: 1, dy: 0, S: 1, k: 0, pal: 'W', el: 'none', bw: 20, bh: 30, r: 40, w: 24, u: null, fs: 1, foe: 0, boss: 0, f: 1, R: 30, tz: 0, arm: '', dl: 0, d: 0.5 }, f = { K: 1, fo: 0, ox: 0, oy: 0, oz: 0 };
    let cq = 0, cp = 0;
    const slotQ = () => { for (let i = 0; i < NQ; i++) { cq = (cq + 1) % NQ; if (!Q[cq].on) return Q[cq]; } return null; };
    const put = (lay, name, l, hx, hy, o) => { const q = slotQ(); o = o || {}; if (!q) return NOQ; q.on = 1; q.lay = lay; q.sh = SH[name]; q.pal = PAL[o.pal || E.pal]; q.hx = hx; q.hy = hy; q.t = 0; q.l = l * SET.life; q.dl = o.dl || 0; q.a = o.a || 0; q.b = o.b || 0; q.c = o.c || 0; q.sd = rnd(); q.al = o.al === undefined ? 1 : o.al; q.u = f.fo ? E.u : null; q.act = o.act && E.u ? E.u.act : null; q.mx = o.mx || 0; q.mz = o.mz || 0; q.g = o.g || 0; q.sp = o.sp || 0; q.an = 0; const bx = q.u ? (q.u.rx === undefined ? q.u.x : q.u.rx) : 0, by = q.u ? (q.u.ry === undefined ? q.u.y : q.u.ry) : 0; q.x = E.x + f.ox - bx; q.y = E.y + f.oy - by; q.z = f.oz; f.ox = f.oy = f.oz = 0; return q; }, NOQ = {};
    const turn = (q, a) => { const c = C1(a), s = S1(a); q.ux = c * q.hx; q.uy = 0; q.uz = s * q.hx; q.vx = -s * q.hy; q.vy = 0; q.vz = c * q.hy; };
    /* 次の一枚だけ、所をずらす(x:横 y:奥行き 手前が正 z:高さ) */
    f.at = (x, y, z) => { f.ox = x; f.oy = y; f.oz = z; return f; };
    /* この効果を、相手に付いて動かす */
    f.follow = () => { f.fo = E.u ? 1 : 0; };
    /* 地面に貼る円。Rは横の半分。縦は0.8倍で、戦いの当たり判定と同じ形 */
    f.gr = (n, R, l, o) => { const q = put(0, n, l, R, R, o); q.z = 0.2; q.ux = R; q.uy = q.uz = 0; q.vx = q.vz = 0; q.vy = R * 0.8; };
    /* 高さzに浮く、地面と平行の円。立体の側に描くので、奥半分は体に隠れる */
    f.flat = (n, R, z, l, o) => { const q = put(1, n, l, R, R, o); q.z += z + (E.u && E.u.lz || 0); q.ux = R; q.uy = q.uz = 0; q.vx = q.vz = 0; q.vy = R * 0.8; };
    /* 地面に立つ板。足もとから上へ */
    f.up = (n, hx, hy, l, o) => { const y = f.oy; const q = put(1, n, l, hx, hy, o); if (!y) q.y += 2; q.z += hy; q.ux = hx; q.uy = q.uz = 0; q.vx = q.vy = 0; q.vz = hy; };
    /* 打った向きに傾けられる板。e.z(体の中ほど)に置く。off:向きに沿ったずれ */
    f.bb = (n, a, hx, hy, l, o) => { const y = f.oy, q = put(1, n, l, hx, hy, o); if (!y) q.y += 2; q.z += E.z; q.an = a; if (o && o.off) { q.x += C1(a) * o.off; q.z += S1(a) * o.off; } turn(q, a); };
    /* 足もとから打つ向きへ伸びる帯。w:横幅の半分 */
    f.lane = (n, L, w, l, o) => { f.ox += E.dx * L / 2; f.oy += E.dy * L / 2; const q = put(0, n, l, L / 2, w, o); q.z = 0.2; q.ux = E.dx * L / 2; q.uy = E.dy * L / 2; q.uz = 0; q.vx = -E.dy * w; q.vy = E.dx * w; q.vz = 0; };
    /* 武器の弧。前へ振った側が手前に来る斜めの面。相手の体の前を通る */
    f.arc = (R, a, b, c, l, o) => { f.fo = 1; const q = put(1, 'slash', l, R, R, o); q.y += 1; q.z += E.z; q.a = a; q.b = b; q.c = c; q.ux = E.f * R * (1 - E.vt * 0.6); q.uy = lerp(E.ty * 0.3 + 0.34, E.ty * 0.9, E.vt) * R; q.uz = R * 0.22; q.vx = 0; q.vy = -R * 0.14; q.vz = R * 0.86; };
    f.light = (r, l, al, x, y, p) => { if (lits.length > 18) lits.shift(); lits.push({ x: E.x + (x || 0), y: E.y + (y || 0), z: E.z, r: r * f.K, c: SL.VC[p || E.pal], t: 0, l, al: (al || 1) * SET.light }); };
    /* 粒。mv: rad 四方 / cone 打った向き / gnd 地面を外へ / up 真上 / in 中心へ / gin 地面を中心へ / orb まわりを回る / run 直線の技に沿う / body 体の形から */
    const slotP = () => { for (let i = 0; i < NP; i++) { cp = (cp + 1) % NP; if (!P[cp].on) return P[cp]; } cp = (cp + 1) % NP; return P[cp]; };
    f.pt = (kind, n, o) => {
      if (f.lite) return;
      n = max(1, round(rr(n) * SET.parts[E.k] * vx.q)); const u = f.fo ? E.u : null, bx = u ? (u.rx === undefined ? u.x : u.rx) : 0, by = u ? (u.ry === undefined ? u.y : u.ry) : 0, r = o.at || 0, R = RMP[o.pal || E.pal];
      for (let i = 0; i < n; i++) {
        const p = slotP(), v = o.v === undefined ? 0 : rr(o.v), l = rr(o.l || 0.3) * SET.life; let x = E.x, y = E.y + 2, z = o.z0 === undefined ? E.z : o.z0 + (E.u && E.u.lz || 0), a; p.vx = p.vy = p.vz = 0; p.orb = 0;
        switch (o.mv) {
          case 'rad': a = rnd() * 6.28; p.vx = C1(a) * v; p.vz = S1(a) * v; p.vy = sp(v * 0.15); break;
          case 'cone': a = E.ang + (o.a || 0) + (rnd() - 0.5) * (o.sp || 1); p.vx = C1(a) * v; p.vz = S1(a) * v; p.vy = sp(v * 0.15); break;
          case 'gnd': a = rnd() * 6.28; p.vx = C1(a) * v; p.vy = S1(a) * v * 0.8; break;
          case 'up': x += sp(r); y += sp(r * 0.5); p.vx = sp(v); break;
          case 'in': a = rnd() * 6.28; x += C1(a) * r; z += S1(a) * r * 0.9; p.vx = -C1(a) * r / l; p.vz = -S1(a) * r * 0.9 / l; break;
          case 'gin': a = rnd() * 6.28; x += C1(a) * r; y += S1(a) * r * 0.8; p.vx = -C1(a) * r * 0.8 / l; p.vy = -S1(a) * r * 0.64 / l; break;
          case 'orb': p.orb = v / max(8, r); p.r = r * (0.7 + rnd() * 0.4); p.ph = rnd() * 6.28; break;
          case 'run': { const q = rnd() * 0.5, s = sp(E.w * 0.8); x += E.dx * E.r * q - E.dy * s; y += E.dy * E.r * q + E.dx * s; p.vx = E.dx * v; p.vy = E.dy * v; z += rnd() * 12; break; }
          case 'body': x += sp(E.bw * 0.4); z = (E.u && E.u.lz || 0) + rnd() * E.bh; p.vx = (x - E.x) * (0.6 + rnd()); break;
        }
        p.vz += o.vz === undefined ? 0 : rr(o.vz); p.on = 1; p.si = KIND[kind]; p.x = x - bx; p.y = y - by; p.z = z; p.g = o.g || 0; p.dr = o.dr || 0; p.t = 0; p.l = l; p.dl = (o.dl || 0) + (o.mv === 'body' ? rnd() * 0.2 : 0); p.s0 = rr(o.s || 1); p.s1 = o.s1 || p.s0; p.R = R; p.v0 = o.v0 === undefined ? 6 : o.v0; p.v1 = o.v1 === undefined ? 2 : o.v1; p.sw = o.sw || 0; if (!p.orb) p.ph = rnd() * 6.28; p.u = u;
      }
    };

    /* ---- 効果を一つ出す ---- o:{pal:色の名 k:0〜2 u:本人か相手 by:打った側 ang,dx,dy:向き el:属性 r:広さ w:帯の半分の幅 …} */
    vx.has = n => !!FX[n];
    vx.play = (name, x, y, z, o) => {
      const fn = FX[name]; if (!fn) return false; o = o || {}; const u = o.u || null, B = u && u.foe && SL.BODY[u.id]; E.x = x; E.y = y; E.z = z || 0; E.u = u; E.k = o.k === undefined ? 1 : o.k; E.pal = o.pal || 'W'; E.el = o.el || 'none'; E.bw = B ? B[0] : 20; E.bh = B ? B[1] : 30; E.foe = u && u.foe ? 1 : 0; E.boss = u && u.kind ? 1 : 0; E.fs = B ? clamp(E.bw / 26, 1, 1.6) : 1;
      E.S = clamp(Math.sqrt(E.bw * E.bh) / 32, 0.78, 1.5) * SET.size[E.k] * (o.s || 1); E.dx = o.dx === undefined ? 1 : o.dx; E.dy = o.dy || 0; if (o.by) { const dx = x - o.by.x, dy = y - o.by.y, l = hyp(dx, dy) || 1; E.dx = dx / l; E.dy = dy / l; } E.ang = o.ang === undefined ? Math.atan2(-E.dy * V.q, E.dx) : o.ang; E.r = o.r || 40; E.w = o.w || 24; E.d = o.d || 0.6; E.dl = o.dl || 0; E.arm = o.arm || ''; E.R = o.R || 30; E.f = o.f || 1; E.ty = o.ty || 0; E.tz = o.tz || 0; E.vt = o.vt || 0;
      f.K = SET.size[E.k]; f.fo = 0; f.ox = f.oy = f.oz = 0; f.lite = E.k === 0 && vx.n > SET.busy; fn(f, E); f.lite = false; return true;
    };
    /* 武器の振り。振り下ろす瞬間(act.hit)に合わせて出す。武器の先が通る所は SL.blow の値から決める */
    vx.swing = (u, arm, b, pal, k) => { const c = 16 + (u.foe ? SL.BODY[u.id][1] * 0.5 - 16 : u.H && u.H.ride ? 8 : 0), R = arm === 'spear' || arm === 'rapier' || arm === 'punch' ? abs(b[1]) + 4 : hyp(b[1], b[2] + c) + 3, t = u.tgt, dy = t ? clamp((t.y - u.y) / max(20, abs(t.x - u.x)), -1, 1) : 0; vx.play('swing', u.x, u.y, (arm === 'spear' || arm === 'rapier' || arm === 'punch' ? 9 : c) + (u.lz || 0), { u, k: k ? 1 : 0, pal, arm, R, f: u.f, vt: t ? clamp((abs(t.y - u.y) - abs(t.x - u.x)) / 24, 0, 1) : 0, ty: dy, tz: -dy * 0.5, dl: max(0, (u.act ? u.act.hit - u.act.t : 0) - 0.07) }); };
    /* 色の名と数で散らすだけの粒(戦利品など) */
    vx.spark = (x, y, z, n, pal, o) => { E.x = x; E.y = y; E.z = z; E.u = null; E.k = 1; E.ang = PI / 2; f.fo = 0; f.pt('px', n, { mv: 'gnd', v: [o.v * 0.4, o.v * 1.2], vz: [o.up * 0.4, o.up * 1.2], g: 190, dr: 1.4, l: [o.l * 0.6, o.l * 1.2], s: o.s || 1, pal, v0: 6, v1: 3, z0: z }); };

    /* ---- 飛び道具 ---- 二点を結ぶ向きに傾けて飛ばす */
    vx.shoot = (kind, u, t, tz, dur, pal, z0) => { if (shots.length > 24) shots.shift(); const x = u.x + u.f * 12; shots.push({ k: kind, x, y: u.y, z: z0, to: t, tz, t: 0, d: max(0.05, dur), pal, sd: rnd() }); };
    const SHOT = { orb: ['orb', 13, 5], arrow: ['arrow', 9, 3], bullet: ['bullet', 9, 1.6] }, sq = { lay: 1, ux: 0, uy: 0, uz: 0, vx: 0, vy: 0, vz: 0, al: 1, a: 0, b: 0, c: 0 };
    const now = (lay, name, pal, x, y, z, hx, hy, mode, t, a, b, c, sd, al) => { sq.lay = lay; sq.sh = SH[name]; sq.pal = PAL[pal]; sq.hx = hx; sq.hy = hy; sq.a = a; sq.b = b; sq.c = c; sq.sd = sd; sq.al = al === undefined ? 1 : al; if (mode === 'g') { sq.ux = hx; sq.uy = sq.uz = sq.vx = sq.vz = 0; sq.vy = hx * 0.8; } else turn(sq, mode); plate(sq, x, y, z, t); };

    /* ---- 敵の大技の予兆 ---- 当たる判定と同じ広さ。満ちた時に当たる。点滅はしない */
    vx.zones = L => { for (const u of L) { const a = u.act; if (!a || !a.zone || a.done || u.hp <= 0) continue; const z = a.zone, k = clamp(a.t / a.hit, 0, 1), ap = min(1, a.t / 0.14) * SET.zone; if (z.a === 'line') { const L2 = (z.r + 20) / 2, w = z.w + 6; sq.lay = 0; sq.sh = SH.zoneL; sq.pal = PAL.Foe; sq.hx = L2; sq.hy = w; sq.a = k; sq.b = ap; sq.c = 0; sq.sd = 0; sq.al = 1; sq.ux = z.dx * L2; sq.uy = z.dy * L2; sq.uz = 0; sq.vx = -z.dy * w; sq.vy = z.dx * w; sq.vz = 0; plate(sq, z.x + z.dx * L2, z.y + z.dy * L2, 0.2, 0); } else now(0, 'zone', 'Foe', z.x, z.y, 0.2, z.r, z.r, 'g', 0, k, ap, 0, 0); } };

    /* ---- 続く状態の絵 ---- show.js の unit() から一人ずつ、毎コマ呼ぶ */
    vx.aura = (u, x, y, dt, pal) => {
      u.rx = x; u.ry = y; if (u.hp <= 0 || sh.hide) return; const B = u.foe ? SL.BODY[u.id] : null, W0 = B ? B[0] : 18, lz = u.lz || 0, H = (B ? B[1] : 30) + lz, T = g.time, ac = u.vxa || (u.vxa = {}), A = u.ail, sd = (u.u * 0.37) % 1;
      const tick = (k, rate) => { ac[k] = (ac[k] || 0) + rate * dt * vx.q; if (ac[k] < 1) return false; ac[k] = 0; return true; }, one = (kind, z, o) => { E.x = x + sp(W0 * 0.3); E.y = y; E.z = z; E.u = u; E.k = 0; E.ang = PI / 2; E.bw = W0; E.bh = H; f.fo = 1; f.pt(kind, 1, o); };
      if (A.burn) { now(1, 'flame', 'ElF', x - W0 * 0.24, y + 2, lz + 7, 5, 7, 0, 0.5, 0, 1, 0, sd); now(1, 'flame', 'ElF', x + W0 * 0.26, y + 1, lz + 9, 5, 9, 0, 0.5, 0, 1, 0, sd + 0.4); proj(x, y, lz + 10); g.light(X, Y, 44 * Sc, SL.VC.ElF, 0.45); if (tick('burn', 5)) one('px', H * 0.5, { mv: 'up', at: W0 * 0.3, v: 8, vz: [20, 44], g: -30, sw: 6, l: [0.4, 0.6], pal: 'ElF', v0: 6, v1: 2 }); }
      if (A.poison && tick('poison', 5)) one('bub', lz + H * 0.4, { mv: 'up', at: W0 * 0.3, v: 4, vz: [12, 24], l: [0.6, 0.9], s: 3, pal: 'V', v0: 5, v1: 3 });
      if (A.bleed && tick('bleed', 4)) one('drip', lz + H * 0.45, { mv: 'up', at: W0 * 0.2, v: 6, vz: 0, g: 200, l: [0.6, 0.7], pal: 'Foe', v0: 3, v1: 1 });
      if (A.freeze) now(1, 'crystal', 'B', x, y + 3, lz + 8, W0 * 0.5 + 4, 8, 0, 1, 2, 0, 0, sd);
      if (A.sleep && tick('sleep', 1.1)) one('z', H + 2, { mv: 'up', v: 5, vz: 13, l: 1.2, s: 4, s1: 6, sw: 3, pal: 'B', v0: 6, v1: 3 });
      if (A.para && tick('para', 2.2)) { E.x = x; E.y = y; E.z = lz + H * 0.5; E.u = u; f.fo = 1; f.at(sp(W0 * 0.3), 2, sp(H * 0.22)); f.bb('zap', sp(1.2), 9, 4, 0.2, { pal: 'Y' }); }
      if (A.curse) for (let i = 0; i < 2; i++) now(1, 'slash', 'ElD', x, y, lz + 7 + i * 11, W0 * 0.5 + 6, W0 * 0.5 + 6, 'g', 0.14, T * (i ? -2 : 2) + i * 3, i ? -2.6 : 2.6, 0.24, sd);
      if (A.blind && tick('blind', 2.4)) { E.x = x; E.y = y; E.z = H - 5; E.u = u; f.fo = 1; f.at(sp(5), 3, sp(2)); f.bb('puff', 0, 8, 6, 0.7, { pal: 'Ink' }); }
      if (A.seal) now(1, 'halo', 'V', x, y, H + 4, 9, 9, 'g', 0, 5, 0.62, T * 0.4, 0);
      const dz = A.stun ? 1 : u.brk > 0 ? 2 : 0; if (dz) { const R = max(8, W0 * 0.42), C = RMP[dz === 1 ? 'Y' : 'B']; for (let i = 0; i < 3; i++) { const a = T * (dz === 1 ? 4.6 : 2.8) + i * 2.094; proj(x + C1(a) * R, y + S1(a) * R * 0.8, H + 5); if (!off(8)) star(S1(a) > -0.2 ? 2 : 1, C[S1(a) > 0 ? 6 : 4], y + 1); } }
      if (u.bar > 0) now(0, 'halo', u.foe ? 'Foe' : 'B', x, y, 0.3, W0 * 0.6 + 7, W0 * 0.6 + 7, 'g', 0, 8, 0.7, T * 0.12, 0);
      if (u.regen && u.regen.length && tick('regen', 1.5)) one('plus', lz + 6, { mv: 'up', at: 9, v: 3, vz: [18, 30], l: [0.7, 1], pal: 'G', v0: 5, v1: 3 });
      const a = u.act; if (a && a.q && !a.done && a.hit > 0.2 && a.t < a.hit && tick('chg', a.q.i === 2 || u.kind ? 20 : 8)) { const big = a.q.i === 2 || u.kind; E.x = x; E.y = y; E.z = lz + H * 0.5; E.u = u; E.k = 0; f.fo = 1; f.pt('px', 1, { mv: 'in', at: big ? 30 : 18, l: [0.22, 0.36], pal, v0: 3, v1: 7 }); }
    };

    /* ---- 粒の描き方。すべて点の四角で描く ---- */
    const box = (x, y, w, h, c, d) => g.dot(g.snap(x), g.snap(y), w, h, c, 0.55, d);
    const star = (s, c, y) => { const d = 1 + (V.y - y) * V.p; if (s >= 2) { box(X - 2, Y, 5, 1, c, d); box(X, Y - 2, 1, 5, c, d); } else { box(X - 1, Y, 3, 1, c, d); box(X, Y - 1, 1, 3, c, d); } };

    /* ---- 毎コマ ---- bright:その土地の明るさ(0〜1)。明るい土地ほど光を弱める */
    vx.step = (dt, bright) => {
      if (dt < 0.06) st.ema = lerp(st.ema, dt, 0.05); if (st.ema > 0.026) { st.slow += dt; st.fast = 0; if (st.slow > 1.5) { st.slow = 0; vx.q = max(0.45, vx.q - 0.15); } } else if (st.ema < 0.019) { st.fast += dt; st.slow = 0; if (st.fast > 4) { st.fast = 0; vx.q = min(1, vx.q + 0.1); } }
      const kl = min(1, 2 / max(1, lits.length)) * (1 - 0.6 * bright);
      for (let i = lits.length - 1; i >= 0; i--) { const q = lits[i]; q.t += dt; const t = q.t / q.l; if (t >= 1) { lits.splice(i, 1); continue; } proj(q.x, q.y, q.z); g.light(X, Y, q.r * Sc, q.c, q.al * min(1, t * 8 + 0.4) * (1 - t) * kl); }
      let n = 0;
      for (let i = 0; i < NQ; i++) {
        const q = Q[i]; if (!q.on) continue; if (q.dl > 0) { q.dl -= dt; if (q.dl > 0) continue; } if (q.act && q.u && q.t === 0 && q.u.act !== q.act) { q.on = 0; continue; } q.t += dt; if (q.t >= q.l) { q.on = 0; continue; } n++;
        if (q.mx || q.mz || q.g) { q.mz -= q.g * dt; q.x += q.mx * dt; q.z += q.mz * dt; } if (q.sp) { q.an += q.sp * dt; turn(q, q.an); }
        let x = q.x, y = q.y; if (q.u) { x += q.u.rx === undefined ? q.u.x : q.u.rx; y += q.u.ry === undefined ? q.u.y : q.u.ry; }
        /* 動きは一秒24枚に落として、コマで描いた絵のように見せる */
        const t = min(0.999, (floor(q.t * 24) + 0.5) / 24 / q.l); if (q.sh === SH.sigil) { q.a = 1 - Math.pow(1 - min(1, q.t / 0.2), 3); q.b = max(0, (q.t / q.l - 0.8) / 0.2); } plate(q, x, y, q.z, t);
      }
      vx.n = n;
      for (let i = shots.length - 1; i >= 0; i--) {
        const q = shots[i]; q.t += dt; const t = q.t / q.d; if (t >= 1) { shots.splice(i, 1); continue; } const S = SHOT[q.k], up = q.k === 'arrow' ? 7 : 0, px = lerp(q.x, q.to.x, t), py = lerp(q.y, q.to.y, t), pz = lerp(q.z, q.tz, t) + S1(t * PI) * up, dx = q.to.x - q.x, dz = -(q.to.y - q.y) * V.q + (q.tz - q.z) + C1(t * PI) * PI * up;
        now(1, S[0], q.pal, px, py + 1, pz, S[1], S[2], Math.atan2(dz, dx), 0, 0, 0, 0, q.sd); if (q.k === 'orb') { proj(px, py, pz); g.light(X, Y, 30 * Sc, SL.VC[q.pal], 0.6 * kl); }
      }
      for (let i = 0; i < NP; i++) {
        const p = P[i]; if (!p.on) continue; if (p.dl > 0) { p.dl -= dt; continue; } p.t += dt; if (p.t >= p.l) { p.on = 0; continue; } const t = p.t / p.l;
        const dr = p.dr ? Math.exp(-p.dr * dt) : 1; p.vx *= dr; p.vy *= dr; p.vz = p.vz * dr - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; if (p.z < 0) { p.z = 0; if (p.si === DRIP) { p.vx = p.vy = p.vz = p.g = 0; p.l = min(p.l, p.t + 0.14); } else { p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } }
        let x = p.x, y = p.y; if (p.u) { const u = p.u; if (u.hp <= 0 && !u.foe) { p.on = 0; continue; } x += u.rx === undefined ? u.x : u.rx; y += u.ry === undefined ? u.y : u.ry; } if (p.orb) { const a = p.ph + p.orb * p.t; x += C1(a) * p.r; y += S1(a) * p.r * 0.8; } if (p.sw) x += S1(p.t * 7 + p.ph) * p.sw * t;
        proj(x, y, p.z); if (off(20)) continue; const c = p.R[clamp(round(lerp(p.v0, p.v1, t)), 0, 7)], s = max(1, round(lerp(p.s0, p.s1, t) * min(1, Sc * 1.1))), D = Wd;
        switch (p.si) {
          case PX: box(X - (s >> 1), Y - (s >> 1), s, s, c, D); break;
          case STREAK: { const sx = X, sy = Y, k = 0.04; proj(x - p.vx * k, y - p.vy * k, p.z - p.vz * k); const dx = X - sx, dy = Y - sy, m = min(8, max(1, round(max(abs(dx), abs(dy))))); for (let j = 0; j <= m; j++) box(sx + dx * j / m, sy + dy * j / m, 1, 1, j < m * 0.4 ? c : p.R[max(0, round(lerp(p.v0, p.v1, t)) - 2)], D); break; }
          case STAR: if (s >= 2) { box(X - 1, Y - 1, 3, 3, p.R[1], D); box(X - 2, Y, 5, 1, c, D); box(X, Y - 2, 1, 5, c, D); } else { box(X - 1, Y, 3, 1, c, D); box(X, Y - 1, 1, 3, c, D); } break;
          case PLUS: box(X - 3, Y - 1, 8, 4, p.R[1], D); box(X - 1, Y - 3, 4, 8, p.R[1], D); box(X - 2, Y, 6, 2, c, D); box(X, Y - 2, 2, 6, c, D); break;
          case LEAF: { const h = floor(p.t * 12 + p.ph) & 1; box(X, Y, h ? 3 : 2, h ? 1 : 2, c, D); break; }
          case DRIP: box(X, Y - (p.z > 0 ? 1 : 0), p.z > 0 ? 1 : 3, p.z > 0 ? 3 : 1, c, D); break;
          case ZED: { const z = max(4, s); box(X, Y, z, 1, c, D); for (let j = 1; j < z - 1; j++) box(X + z - 1 - j, Y + j, 1, 1, c, D); box(X, Y + z - 1, z, 1, c, D); break; }
          case BUB: if (t > 0.85) { box(X - 2, Y, 1, 1, c, D); box(X + 2, Y, 1, 1, c, D); box(X, Y - 2, 1, 1, c, D); } else { box(X - 1, Y - 2, 2, 1, c, D); box(X - 1, Y + 1, 2, 1, c, D); box(X - 2, Y - 1, 1, 2, c, D); box(X + 1, Y - 1, 1, 2, c, D); box(X - 1, Y - 1, 1, 1, p.R[7], D); } break;
        }
      }
    };
    vx.clear = () => { for (const p of P) p.on = 0; for (const q of Q) q.on = 0; lits.length = shots.length = 0; };
    return vx;
  };
})();
