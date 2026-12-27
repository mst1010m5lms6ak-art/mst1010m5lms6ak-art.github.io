/* 戦いの効果の仕組み。粒、光の玉、輪、稲妻、光の柱、地面の割れ、画面の揺れと閃き、手応えの止め。
   show.js が戦いの知らせを受けて SL.Vfx の play(名前, …) を呼ぶ。効果は型紙(RX)に書いた「層」を重ねて作る。
   粒はすべて世界の点 (x,y,z) で持ち、描く時に遠近へ移すので、カメラが動いても地面に残る。
   入れ物は数を決めて使い回し、毎コマ新しい物を作らない。重い時は自動で粒を減らす */
(function () {
  'use strict';
  const SL = window.SL, min = Math.min, max = Math.max, abs = Math.abs, floor = Math.floor, round = Math.round, S1 = Math.sin, C1 = Math.cos, rnd = Math.random, PI = Math.PI;
  const lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => v < a ? a : v > b ? b : v, rr = a => typeof a === 'number' ? a : a[0] + (a[1] - a[0]) * rnd();

  /* ---- 色 ---- 基の色から、芯(白寄り)、薄、暗、影を作る。型紙では c:'hot' のように名前で選ぶ */
  const VC = SL.VC = { W: [1, 0.97, 0.9], R: [1, 0.5, 0.22], Y: [1, 0.82, 0.34], B: [0.4, 0.72, 1], V: [0.72, 0.5, 1], G: [0.5, 1, 0.55], P: [0.78, 0.4, 0.95], K: [0.34, 0.28, 0.42], D: [0.7, 0.6, 0.46], S: [0.74, 0.78, 0.86], C: [1, 0.36, 0.3] };
  const mix = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)], WH = [1, 1, 1], INK = [0.08, 0.07, 0.1];
  const tones = new WeakMap(), toneOf = c => { let t = tones.get(c); if (!t) { t = { c, hot: mix(c, WH, 0.62), pale: mix(c, WH, 0.3), dim: mix(c, INK, 0.38), dark: mix(c, INK, 0.7) }; tones.set(c, t); } return t; };
  const col = (k, T) => k === undefined ? T.c : typeof k !== 'string' ? k : T[k] || (VC[k] ? VC[k] : T.c);

  /* 形の番号 */
  const PX = 0, STREAK = 1, GLOW = 2, RING = 3, STAR = 4, SHARD = 5, ZED = 6, BUB = 7, EMBER = 8, DRIP = 9, BIT = 10;
  const SHAPE = { px: PX, streak: STREAK, glow: GLOW, ring: RING, star: STAR, shard: SHARD, z: ZED, bub: BUB, ember: EMBER, drip: DRIP, bit: BIT };

  /* ---- 型紙 ----
     一つの効果は層の並び。層の sh が形。粒の層の書き方:
       n:数  at:散らす半径  gy:奥行きの散らし  dz:高さのずれ  mv:動き(rad 画面の放射 / cone 向きの扇 / gnd 地面の放射 / up 上へ / in 集まる / fall 下へ / still)
       v:速さ  a:扇の向き(0=打った向き、上が正)  sp:扇の開き  vz:上向きの足し  g:重さ  dr:空気の抵抗  l:寿命  dl:遅れ
       s:大きさ  s1:終わりの大きさ  c,c1:始めと終わりの色  gw:にじみの強さ  al:濃さ  th:輪の太さ  fl:地面に寝かせる  bl:終わりに瞬く  sw:揺れ  lt:光の届く半径  fo:相手に付いて動く
     特別な層: shake(揺れ a:強さ l:長さ) flash(閃き al l c) stop(手応えの止め l) arc(稲妻 n:本数 l) pillar(光の柱 w h l) crack(地割れ n len l) light(光 r l al) sprite(焼いた絵 k に {c} で色の字) */
  const SPARK = (o) => Object.assign({ sh: 'streak', n: [4, 6], mv: 'cone', v: [70, 150], sp: 1.1, g: 220, dr: 3.2, l: [0.12, 0.26], c: 'hot', c1: 'c', gw: 1 }, o);
  const CORE = (o) => Object.assign({ sh: 'glow', n: 1, s: 18, s1: 30, l: 0.14, c: 'pale', al: 0.7, one: 1 }, o);
  const RX = {
    /* 打ち込み。種類ごとに飛び散り方を変える */
    'hit.cut': [SPARK({ n: [5, 7], a: 0.35, sp: 0.9, v: [90, 170] }), SPARK({ sh: 'px', n: [2, 3], v: [30, 70], g: 140, l: [0.2, 0.34], s: 1, c: 'c', c1: 'dim', gw: 0.6 }), CORE({ s: 16, s1: 26 })],
    'hit.pierce': [SPARK({ n: [4, 6], a: 0, sp: 0.35, v: [130, 220], g: 60, l: [0.1, 0.18] }), { sh: 'ring', n: 1, one: 1, s: 3, s1: 11, l: 0.16, c: 'hot', al: 0.7, th: 0.1 }, CORE({ s: 12, s1: 20, l: 0.1 })],
    'hit.blunt': [SPARK({ n: [5, 8], mv: 'rad', v: [60, 130], l: [0.12, 0.22] }), { sh: 'ring', n: 1, one: 1, s: 4, s1: 16, l: 0.2, c: 'hot', al: 0.8, th: 0.14 }, { sh: 'px', n: [3, 5], mv: 'gnd', v: [30, 60], vz: [30, 70], g: 260, dr: 2, l: [0.3, 0.5], s: [1, 2], c: 'D', c1: [0.36, 0.32, 0.28], dz: -999 }, CORE({ s: 22, s1: 34, l: 0.12 })],
    'hit.shot': [SPARK({ n: [3, 4], a: 0.2, sp: 1.4, v: [60, 110], l: [0.08, 0.16] }), CORE({ s: 10, s1: 16, l: 0.08 })],
    'hit.art': [{ sh: 'star', n: [3, 4], mv: 'rad', v: [40, 90], dr: 4, g: 0, l: [0.22, 0.36], s: [2, 3], s1: 0, c: 'hot', c1: 'c', gw: 1 }, { sh: 'px', n: [4, 6], mv: 'rad', v: [50, 100], dr: 3, g: -30, l: [0.25, 0.45], s: 1, c: 'pale', c1: 'c', gw: 1, bl: 1 }, CORE({ s: 20, s1: 36, l: 0.2, c: 'c', al: 0.6, lt: 40 })],
    'hit.foe': [SPARK({ n: [3, 5], sp: 1.4, v: [60, 120] }), CORE({ s: 14, s1: 22, l: 0.1 })],
    /* 大技の打ち込み。輪が地面を走り、土が跳ねる */
    'hit.heavy': [{ sh: 'ring', n: 1, one: 1, s: 6, s1: 44, l: 0.34, c: 'hot', c1: 'c', al: 0.8, th: 0.08, fl: 1, dz: -999 }, { sh: 'px', n: [6, 9], mv: 'gnd', v: [60, 120], vz: [40, 110], g: 320, dr: 1.6, l: [0.4, 0.7], s: [1, 2], c: 'D', c1: [0.3, 0.27, 0.24], dz: -999 }, { sh: 'crack', n: 4, len: 18, l: 1.1 }, { sh: 'shake', a: 1.6, l: 0.22 }, { sh: 'flash', al: 0.16, l: 0.14 }],
    /* 会心。十字の光と閃き */
    'crit': [{ sh: 'star', n: 1, one: 1, mv: 'still', s: 9, s1: 2, l: 0.22, c: 'hot', c1: 'c', gw: 1 }, SPARK({ n: [6, 8], mv: 'rad', v: [110, 200], l: [0.12, 0.22], c: [1, 0.95, 0.8], c1: [1, 0.6, 0.26] }), { sh: 'ring', n: 1, one: 1, s: 6, s1: 22, l: 0.18, c: [1, 0.9, 0.7], al: 0.9, th: 0.07 }, { sh: 'shake', a: 1.2, l: 0.14 }, { sh: 'flash', al: 0.12, l: 0.1, c: [1, 0.9, 0.7] }],
    /* 弱点。金の粒が多めに散る */
    'weak': [SPARK({ n: [5, 7], mv: 'rad', v: [80, 150], c: [1, 0.95, 0.66], c1: [1, 0.7, 0.2] }), { sh: 'star', n: [2, 3], mv: 'rad', v: [30, 60], dr: 4, g: -20, l: [0.3, 0.45], s: 2, s1: 0, c: [1, 0.96, 0.7], c1: [1, 0.72, 0.24], gw: 1 }],
    /* 硬い所。灰色の火花が跳ね返るだけで、光は小さい */
    'guard': [SPARK({ n: [3, 5], a: 1.2, sp: 0.8, v: [80, 140], g: 300, c: [0.92, 0.94, 1], c1: [0.42, 0.44, 0.52], gw: 0.3 }), { sh: 'shard', n: [2, 3], mv: 'cone', a: 1.4, sp: 0.6, v: [50, 90], g: 300, l: [0.3, 0.45], s: 2, c: 'S', c1: [0.4, 0.42, 0.5] }],
    'miss': [{ sh: 'streak', n: 2, mv: 'cone', a: 0, sp: 0.2, v: [140, 180], g: 0, dr: 6, l: 0.12, c: [0.8, 0.82, 0.9], c1: [0.4, 0.42, 0.5], gw: 0.2 }],
    /* 属性。焼いた絵(fire/ice/bolt)に重ねる */
    'el.fire': [{ sh: 'ember', n: [7, 10], mv: 'up', at: 12, v: [20, 50], vz: [40, 90], g: -60, dr: 1.4, l: [0.5, 0.9], s: [1, 2], c: [1, 0.86, 0.5], c1: [0.9, 0.24, 0.1], gw: 1, sw: 9 }, { sh: 'glow', n: 1, one: 1, s: 34, s1: 48, l: 0.4, c: [1, 0.46, 0.16], al: 0.5, lt: 70 }],
    'el.ice': [{ sh: 'shard', n: [6, 8], mv: 'rad', v: [60, 120], g: 240, dr: 1.8, l: [0.35, 0.6], s: [2, 3], c: [0.9, 0.97, 1], c1: [0.4, 0.66, 1], gw: 0.8 }, { sh: 'px', n: [5, 7], mv: 'gnd', v: [10, 30], vz: [5, 20], g: -10, dr: 2, l: [0.5, 0.9], s: 1, c: [0.86, 0.95, 1], c1: [0.5, 0.7, 0.9], gw: 0.6, bl: 1, dz: -999 }, { sh: 'glow', n: 1, one: 1, s: 30, s1: 40, l: 0.3, c: [0.5, 0.8, 1], al: 0.45, lt: 60 }],
    'el.bolt': [{ sh: 'arc', n: 2, l: 0.16, h: 70 }, SPARK({ n: [5, 7], mv: 'rad', v: [80, 160], g: 120, c: [1, 1, 0.8], c1: [1, 0.8, 0.2] }), { sh: 'flash', al: 0.1, l: 0.08, c: [1, 0.92, 0.6] }],
    'el.soot': [{ sh: 'px', n: [6, 9], mv: 'rad', at: 6, v: [20, 50], g: -20, dr: 2, l: [0.5, 0.8], s: [2, 3], s1: 1, c: [0.36, 0.3, 0.4], c1: [0.14, 0.12, 0.16], gw: 0 }],
    'el.art': [{ sh: 'ring', n: 1, one: 1, s: 4, s1: 30, l: 0.3, c: 'V', al: 0.8, th: 0.09 }, { sh: 'px', n: [6, 8], mv: 'in', at: 30, l: 0.3, s: 1, c: [0.9, 0.8, 1], c1: 'V', gw: 1 }],
    /* じわじわの傷 */
    'dot.burn': [{ sh: 'ember', n: [2, 3], mv: 'up', at: 6, v: [10, 30], vz: [30, 60], g: -40, l: [0.3, 0.5], s: 1, c: [1, 0.8, 0.4], c1: [0.9, 0.3, 0.1], gw: 1, sw: 6 }],
    'dot.poison': [{ sh: 'bub', n: [2, 3], mv: 'up', at: 7, v: [5, 15], vz: [20, 40], g: -10, l: [0.35, 0.55], s: [2, 3], c: [0.84, 0.56, 1], c1: [0.5, 0.24, 0.66], gw: 0.6 }],
    'dot.bleed': [{ sh: 'drip', n: [2, 3], mv: 'rad', at: 4, v: [20, 50], vz: [10, 40], g: 280, l: [0.4, 0.6], s: 1, c: [0.95, 0.24, 0.24], c1: [0.6, 0.08, 0.1], gw: 0.3 }],
    'dot': [{ sh: 'px', n: 2, mv: 'rad', v: [20, 40], g: 0, l: 0.3, s: 1, c: 'P', c1: 'K', gw: 0.4 }],
    /* 撃つ時 */
    'muzzle.gun': [{ sh: 'star', n: 1, one: 1, mv: 'still', s: 4, s1: 0, l: 0.08, c: [1, 0.96, 0.7], c1: [1, 0.6, 0.2], gw: 1 }, SPARK({ n: [2, 3], a: 0, sp: 0.5, v: [90, 140], g: 0, l: 0.08, c: [1, 0.9, 0.6], c1: [1, 0.5, 0.2] }), { sh: 'px', n: 2, mv: 'up', v: [5, 12], vz: [10, 20], g: -10, l: [0.3, 0.5], s: 2, s1: 1, c: [0.7, 0.68, 0.66], c1: [0.36, 0.34, 0.34], gw: 0 }, { sh: 'light', r: 34, l: 0.08, al: 0.9, c: [1, 0.8, 0.4] }],
    'muzzle.bow': [{ sh: 'px', n: [2, 3], mv: 'cone', a: 0, sp: 0.7, v: [30, 60], g: 0, dr: 4, l: 0.18, s: 1, c: [0.95, 0.92, 0.82], c1: [0.5, 0.48, 0.44], gw: 0.2 }],
    'muzzle.art': [{ sh: 'glow', n: 1, one: 1, s: 10, s1: 18, l: 0.14, c: 'c', al: 0.8, lt: 30 }, { sh: 'px', n: [3, 4], mv: 'cone', a: 0, sp: 1.2, v: [30, 70], g: 0, dr: 3, l: 0.22, s: 1, c: 'hot', c1: 'c', gw: 1 }],
    /* 振り。足もとに土ぼこり */
    'swing': [{ sh: 'px', n: [2, 3], mv: 'gnd', v: [16, 34], vz: [6, 16], g: 80, dr: 3, l: [0.3, 0.45], s: [1, 2], c: 'D', c1: [0.4, 0.36, 0.3], gw: 0, dz: -999 }],
    /* 技を唱える。光が手もとへ集まる */
    'cast': [{ sh: 'px', n: [5, 7], mv: 'in', at: 22, l: [0.22, 0.32], s: 1, c: 'hot', c1: 'c', gw: 1, fo: 1 }, { sh: 'glow', n: 1, one: 1, s: 8, s1: 20, l: 0.3, c: 'c', al: 0.5, fo: 1 }],
    'cast.grand': [{ sh: 'pillar', w: 22, h: 120, l: 0.7, al: 0.5 }, { sh: 'ring', n: 1, one: 1, s: 40, s1: 8, l: 0.5, c: 'hot', c1: 'c', al: 0.8, th: 0.05, fl: 1, dz: -999, fo: 1 }, { sh: 'ember', n: [12, 16], mv: 'up', at: 26, v: [4, 14], vz: [50, 100], g: -40, dr: 1.2, l: [0.6, 1], s: [1, 2], c: 'hot', c1: 'c', gw: 1, sw: 4, dz: -999 }, { sh: 'flash', al: 0.1, l: 0.3 }],
    /* 回復・強化・弱体 */
    'heal': [{ sh: 'star', n: [3, 4], mv: 'up', at: 12, v: [2, 8], vz: [26, 46], g: 0, dr: 1.4, l: [0.5, 0.8], s: [1, 2], s1: 0, c: [0.86, 1, 0.82], c1: [0.36, 0.9, 0.42], gw: 1, fo: 1 }, { sh: 'glow', n: 1, one: 1, s: 26, s1: 34, l: 0.4, c: [0.4, 1, 0.5], al: 0.35, fo: 1, lt: 34 }],
    'barrier': [{ sh: 'ring', n: 1, one: 1, s: 30, s1: 20, l: 0.35, c: [0.6, 0.85, 1], al: 0.8, th: 0.06, fl: 1, dz: -999, fo: 1 }, { sh: 'px', n: [5, 7], mv: 'up', at: 14, v: [2, 6], vz: [20, 40], g: 0, dr: 1, l: [0.4, 0.6], s: 1, c: [0.8, 0.94, 1], c1: [0.36, 0.6, 1], gw: 1, bl: 1, fo: 1 }],
    'buff': [{ sh: 'px', n: [5, 7], mv: 'up', at: 12, v: [2, 6], vz: [30, 60], g: 0, dr: 1.2, l: [0.4, 0.6], s: 1, c: [1, 0.96, 0.7], c1: 'Y', gw: 1, fo: 1 }, { sh: 'ring', n: 1, one: 1, s: 8, s1: 26, l: 0.3, c: [1, 0.86, 0.4], al: 0.6, th: 0.07, fl: 1, dz: -999, fo: 1 }],
    'debuff': [{ sh: 'px', n: [4, 6], mv: 'fall', at: 12, v: [2, 6], vz: [-20, -10], dz: 30, g: 30, dr: 1, l: [0.4, 0.6], s: 1, c: [0.7, 0.5, 0.9], c1: [0.24, 0.16, 0.32], gw: 0.4, fo: 1 }],
    'cool': [{ sh: 'star', n: 2, mv: 'rad', v: [20, 40], g: 0, dr: 3, l: 0.35, s: 2, s1: 0, c: [1, 0.96, 0.7], c1: 'Y', gw: 1, fo: 1 }],
    'cure': [{ sh: 'star', n: [3, 4], mv: 'rad', v: [30, 60], g: -20, dr: 3, l: [0.3, 0.5], s: 2, s1: 0, c: [1, 1, 1], c1: [0.6, 1, 0.8], gw: 1, fo: 1 }],
    'taunt': [{ sh: 'ring', n: 1, one: 1, s: 10, s1: 50, l: 0.4, c: [1, 0.46, 0.3], al: 0.8, th: 0.06, fl: 1, dz: -999 }, { sh: 'px', n: [4, 6], mv: 'rad', v: [40, 70], g: 0, dr: 3, l: 0.3, s: 2, s1: 1, c: [1, 0.6, 0.4], c1: [0.8, 0.2, 0.14], gw: 0.8 }],
    /* 状態異常がかかった時の一回だけの絵。続く間の絵は aura が描く */
    'ail.burn': [{ sh: 'ember', n: [6, 8], mv: 'up', at: 10, v: [10, 30], vz: [40, 80], g: -50, l: [0.4, 0.7], s: [1, 2], c: [1, 0.86, 0.5], c1: [0.9, 0.24, 0.1], gw: 1, sw: 8 }],
    'ail.poison': [{ sh: 'bub', n: [4, 6], mv: 'rad', v: [30, 60], g: 80, l: [0.35, 0.5], s: [2, 3], c: [0.84, 0.56, 1], c1: [0.5, 0.24, 0.66], gw: 0.6 }],
    'ail.bleed': [{ sh: 'drip', n: [4, 6], mv: 'cone', a: 0.6, sp: 1, v: [40, 90], g: 300, l: [0.35, 0.6], s: [1, 2], c: [0.95, 0.24, 0.24], c1: [0.6, 0.08, 0.1], gw: 0.3 }],
    'ail.freeze': [{ sh: 'shard', n: [5, 7], mv: 'rad', v: [40, 80], g: 200, l: [0.3, 0.5], s: 2, c: [0.92, 0.98, 1], c1: [0.5, 0.74, 1], gw: 0.8 }],
    'ail.stun': [{ sh: 'star', n: [3, 4], mv: 'rad', v: [40, 70], dz: 12, g: 0, dr: 3, l: 0.4, s: 2, s1: 0, c: [1, 0.96, 0.6], c1: 'Y', gw: 1 }],
    'ail.sleep': [{ sh: 'z', n: 1, one: 1, mv: 'still', dz: 14, vz: 16, l: 0.7, s: 3, s1: 4, c: [0.8, 0.9, 1], c1: [0.5, 0.62, 0.9], gw: 0.6, fo: 1 }],
    'ail.blind': [{ sh: 'px', n: [5, 7], mv: 'rad', dz: 10, v: [10, 30], g: 0, dr: 2, l: [0.5, 0.7], s: [2, 3], s1: 1, c: [0.3, 0.28, 0.34], c1: [0.1, 0.1, 0.12], gw: 0 }],
    'ail.curse': [{ sh: 'ring', n: 1, one: 1, s: 30, s1: 8, l: 0.4, c: [0.6, 0.3, 0.8], al: 0.8, th: 0.07, fl: 1, dz: -999, fo: 1 }, { sh: 'px', n: [5, 7], mv: 'in', at: 24, l: 0.4, s: 1, c: [0.8, 0.5, 1], c1: [0.3, 0.1, 0.4], gw: 0.6, fo: 1 }],
    'ail.seal': [{ sh: 'ring', n: 1, one: 1, s: 4, s1: 16, l: 0.3, c: [0.95, 0.9, 1], al: 0.8, th: 0.1, dz: 10 }],
    'ail.para': [{ sh: 'arc', n: 1, l: 0.12, h: 22, short: 1 }, SPARK({ n: [3, 4], mv: 'rad', v: [40, 80], g: 0, c: [1, 1, 0.7], c1: [1, 0.8, 0.2] })],
    /* 盾が割れる */
    'break': [{ sh: 'shard', n: [10, 14], mv: 'rad', v: [80, 170], g: 260, dr: 1.4, l: [0.4, 0.8], s: [2, 3], c: [0.86, 0.95, 1], c1: [0.3, 0.5, 0.9], gw: 0.8 }, { sh: 'ring', n: 1, one: 1, s: 8, s1: 42, l: 0.3, c: [0.7, 0.9, 1], al: 0.9, th: 0.06 }, { sh: 'shake', a: 2, l: 0.26 }, { sh: 'flash', al: 0.16, l: 0.16, c: [0.6, 0.85, 1] }],
    /* 倒れる。体が光の粒にほどける */
    'death': [{ sh: 'bit', n: [10, 14], l: [0.5, 0.9], s: [1, 2], c: 'pale', c1: 'dark', gw: 0.7 }, { sh: 'glow', n: 1, one: 1, s: 20, s1: 34, l: 0.25, c: 'pale', al: 0.4 }],
    'death.boss': [{ sh: 'bit', n: [30, 40], l: [0.8, 1.5], s: [1, 2], c: 'pale', c1: 'dark', gw: 0.8 }, { sh: 'ring', n: 1, one: 1, s: 10, s1: 80, l: 0.6, c: 'hot', al: 0.9, th: 0.04, fl: 1, dz: -999 }, { sh: 'pillar', w: 40, h: 160, l: 0.9, al: 0.5 }, { sh: 'shake', a: 2.6, l: 0.6 }, { sh: 'flash', al: 0.26, l: 0.5 }],
    'down': [{ sh: 'px', n: [4, 6], mv: 'gnd', v: [20, 40], vz: [10, 20], g: 100, dr: 2, l: [0.4, 0.6], s: [1, 2], c: [0.6, 0.58, 0.56], c1: [0.3, 0.3, 0.32], gw: 0, dz: -999 }],
    /* 起き上がる・戻る・育つ */
    'revive': [{ sh: 'pillar', w: 18, h: 90, l: 0.8, al: 0.6 }, { sh: 'star', n: [5, 7], mv: 'up', at: 12, v: [2, 8], vz: [30, 60], g: 0, dr: 1, l: [0.6, 0.9], s: 2, s1: 0, c: 'hot', c1: 'c', gw: 1, dz: -999 }],
    'level': [{ sh: 'pillar', w: 14, h: 70, l: 0.6, al: 0.5 }, { sh: 'star', n: [4, 6], mv: 'up', at: 10, v: [2, 8], vz: [30, 60], g: 0, dr: 1, l: [0.5, 0.8], s: 2, s1: 0, c: [1, 0.96, 0.7], c1: 'Y', gw: 1, dz: -999, fo: 1 }],
    'warp': [{ sh: 'pillar', w: 16, h: 80, l: 0.5, al: 0.5 }, { sh: 'px', n: [5, 7], mv: 'up', at: 10, v: [2, 6], vz: [60, 110], g: 0, dr: 1, l: [0.3, 0.5], s: 1, c: 'hot', c1: 'c', gw: 1, dz: -999 }],
    /* 主の出現と、主を倒した時 */
    'boss': [{ sh: 'ring', n: 1, one: 1, s: 20, s1: 90, l: 0.7, c: [1, 0.4, 0.3], al: 0.8, th: 0.03, fl: 1, dz: -999 }, { sh: 'px', n: [10, 14], mv: 'gnd', v: [60, 120], vz: [20, 60], g: 200, dr: 1.4, l: [0.5, 0.8], s: [1, 2], c: 'D', c1: [0.3, 0.27, 0.24], gw: 0, dz: -999 }, { sh: 'shake', a: 2.2, l: 0.5 }],
    /* 広い技。輪の上を土が走る / 一直線の技。線に沿って光が流れる */
    'quake': [{ sh: 'px', n: [8, 12], mv: 'gnd', v: [40, 80], vz: [20, 50], g: 240, dr: 1.6, l: [0.35, 0.6], s: [1, 2], c: 'D', c1: [0.3, 0.27, 0.24], gw: 0, dz: -999 }],
    'line': [{ sh: 'lane', n: [10, 14], l: [0.2, 0.35], s: 1, c: 'hot', c1: 'c', gw: 1 }]
  };
  for (const k in RX) for (const L of RX[k]) { if (L.sh in SHAPE) L.si = SHAPE[L.sh]; }

  SL.Vfx = function (g, sh) {
    const V = sh.V, NP = 420, P = [], arcs = [], pills = [], cracks = [], lits = [], st = { sa: 0, sl: 0, st: 0, ox: 0, oy: 0, oT: 0, fa: 0, fl: 0, ft: 0, fc: WH, fx: 0, fy: 0, stopT: 0, q: 1, ema: 1 / 60, slow: 0, fast: 0 };
    for (let i = 0; i < NP; i++) P.push({ on: 0, si: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, dr: 0, t: 0, l: 1, dl: 0, s0: 1, s1: 1, c0: WH, c1: WH, gw: 0, al: 1, th: 0.1, fl: 0, bl: 0, sw: 0, ph: 0, u: null, lt: 0 });
    let cur = 0, nb = 0, na = 0; const CC = [0, 0, 0], HC = [0, 0, 0], BOXMAX = 640, ADDMAX = 240;
    const vx = { q: 1, P, st };

    /* 世界の点を画面へ。show.js の place と同じ式で、配列を作らない */
    let X = 0, Y = 0, Sc = 1, Wd = 1;
    const proj = (x, y, z) => { Wd = max(0.25, 1 + (V.y - y) * V.p); Sc = 1 / Wd; X = g.VW / 2 + (x - V.x) * Sc; Y = V.b + ((y - V.y) * V.q - z) * Sc; };
    const off = (m) => X < -m || Y < -m || X > g.VW + m || Y > g.VH + m;
    const box = (x, y, w, h, c, gw) => { if (nb >= BOXMAX) return; nb++; g.box(g.snap(x), g.snap(y), w, h, c, 1, gw, 0, Wd); };
    const tint = (a, b, t) => { CC[0] = lerp(a[0], b[0], t); CC[1] = lerp(a[1], b[1], t); CC[2] = lerp(a[2], b[2], t); return CC; };
    /* 点の線。画面の点で一つずつ置く。長い線は間引く */
    const pline = (x0, y0, x1, y1, ca, cb, gw, cap) => { const dx = x1 - x0, dy = y1 - y0, n = min(cap || 12, max(1, round(max(abs(dx), abs(dy))))); for (let i = 0; i <= n; i++) { const t = i / n; box(x0 + dx * t, y0 + dy * t, 1, 1, cb ? tint(ca, cb, t) : ca, gw); } };

    /* ---- 粒を出す ---- */
    const slot = () => { for (let k = 0; k < NP; k++) { cur = (cur + 1) % NP; if (!P[cur].on) return P[cur]; } cur = (cur + 1) % NP; return P[cur]; };
    function emit(L, o, T, x, y, z) {
      const k = o.k || 1; let n = rr(L.n || 1); if (!L.one) n = max(1, round(n * k * vx.q)); const dir = o.dir || 1, u = L.fo ? o.u : null, ax = u ? (u.rx === undefined ? u.x : u.rx) : 0, ay = u ? (u.ry === undefined ? u.y : u.ry) : 0;
      for (let i = 0; i < n; i++) {
        const p = slot(), v = rr(L.v || 0) * (o.vk || 1), r = (L.at || 0) * (o.ak || 1); let px = x + (r ? (rnd() - 0.5) * 2 * r : 0), py = y + (L.gy ? (rnd() - 0.5) * L.gy : r ? (rnd() - 0.5) * r * 0.5 : 0), pz = L.dz === -999 ? 1 : z + (L.dz || 0) + (r && L.mv !== 'gnd' && L.mv !== 'up' ? (rnd() - 0.5) * r : 0);
        let a, l0 = rr(L.l || 0.3); p.vx = p.vy = p.vz = 0;
        switch (L.mv) {
          case 'rad': a = rnd() * PI * 2; p.vx = C1(a) * v; p.vz = S1(a) * v; p.vy = (rnd() - 0.5) * v * 0.3; break;
          case 'cone': a = (L.a || 0) + (rnd() - 0.5) * (L.sp || 1); p.vx = C1(a) * v * dir; p.vz = S1(a) * v; p.vy = (rnd() - 0.5) * v * 0.3; break;
          case 'gnd': a = rnd() * PI * 2; p.vx = C1(a) * v; p.vy = S1(a) * v * 0.7; break;
          case 'up': p.vx = (rnd() - 0.5) * v; p.vy = (rnd() - 0.5) * v * 0.3; break;
          case 'fall': p.vx = (rnd() - 0.5) * v; break;
          case 'in': { a = rnd() * PI * 2; const R = r || 20; px = x + C1(a) * R; pz = z + S1(a) * R * 0.8; py = y; p.vx = (x - px) / l0; p.vz = (z - pz) / l0; break; }
        }
        p.vz += rr(L.vz || 0); p.on = 1; p.si = L.si; p.x = u ? px - ax : px; p.y = u ? py - ay : py; p.z = pz; p.g = L.g === undefined ? 0 : L.g; p.dr = L.dr || 0; p.t = 0; p.l = l0; p.dl = rr(L.dl || 0) + (o.dl || 0); p.s0 = rr(L.s === undefined ? 1 : L.s) * (L.si === GLOW || L.si === RING ? (o.sk || 1) : 1); p.s1 = L.s1 === undefined ? p.s0 : L.s1 * (L.si === GLOW || L.si === RING ? (o.sk || 1) : 1); p.c0 = col(L.c, T); p.c1 = col(L.c1 === undefined ? L.c : L.c1, T); p.gw = L.gw || 0; p.al = L.al || 1; p.th = L.th || 0.07; p.fl = L.fl || 0; p.bl = L.bl || 0; p.sw = L.sw || 0; p.ph = rnd() * 6.28; p.u = u; p.lt = L.lt || 0;
      }
    }

    /* 稲妻。上から落ちる(h>0 の時)か、二点を結ぶ。描くたびに少しずつ形を変える */
    const arc = (x0, y0, z0, x1, y1, z1, c, l, w) => { if (arcs.length > 10) arcs.shift(); arcs.push({ x0, y0, z0, x1, y1, z1, c, t: 0, l, w: w || 1, seed: rnd() * 99, br: rnd() < 0.6 }); };
    const pillar = (x, y, w, h, c, l, al) => { if (pills.length > 6) pills.shift(); pills.push({ x, y, w, h, c, t: 0, l, al }); };
    const crack = (x, y, n, len, l) => { if (cracks.length > 5) cracks.shift(); const L = []; for (let i = 0; i < n; i++) { let a = i / n * PI * 2 + (rnd() - 0.5) * 0.8, px = x, py = y; const pts = [px, py], m = 3 + floor(rnd() * 2); for (let j = 0; j < m; j++) { a += (rnd() - 0.5) * 0.9; const s = len / m * (0.6 + rnd() * 0.8); px += C1(a) * s; py += S1(a) * s * 0.7; pts.push(px, py); } L.push(pts); } cracks.push({ L, t: 0, l }); };
    const light = (x, y, z, r, c, l, al) => { if (lits.length > 16) lits.shift(); lits.push({ x, y, z, r, c, t: 0, l, al }); };

    /* ---- 効果を一つ鳴らす ----
       o: { c:基の色(配列か字) u:付いて動く相手 dir:打った向き(+1 右へ) k:数の倍率 sk:光と輪の倍率 tx,ty,tz:線や稲妻の終わり } */
    vx.play = (name, x, y, z, o) => {
      const R = RX[name]; if (!R) return; o = o || {}; const c = typeof o.c === 'string' ? VC[o.c] || VC.W : o.c || VC.W, T = toneOf(c), k = o.k || 1;
      for (const L of R) {
        switch (L.sh) {
          case 'shake': vx.shake(L.a * (o.shk === undefined ? 1 : o.shk), L.l); break;
          case 'flash': vx.flash(L.al * (o.fk === undefined ? 1 : o.fk), L.l, L.c ? col(L.c, T) : T.pale, x, y, z); break;
          case 'stop': vx.stop(L.l); break;
          case 'light': light(x, y, z, L.r, L.c ? col(L.c, T) : c, L.l, L.al); break;
          case 'pillar': pillar(x, y, L.w * k, L.h, L.c ? col(L.c, T) : T.pale, L.l, L.al); break;
          case 'crack': crack(x, y, round(L.n * min(1.4, k)), L.len * k, L.l); break;
          case 'arc': { const n = L.n; for (let i = 0; i < n; i++) { if (o.tx !== undefined) arc(o.fx === undefined ? x : o.fx, o.fy === undefined ? y : o.fy, o.fz === undefined ? z : o.fz, o.tx, o.ty, o.tz, T.hot, L.l, 1); else if (L.short) { const a = rnd() * PI * 2, r = 8 + rnd() * 8; arc(x - C1(a) * r, y, z - S1(a) * r, x + C1(a) * r, y, z + S1(a) * r, T.hot, L.l, 0); } else arc(x + (rnd() - 0.5) * 30, y, z + L.h, x + (rnd() - 0.5) * 6, y, z, T.hot, L.l, 1); } break; }
          case 'lane': { if (o.tx === undefined) break; const n = max(1, round(rr(L.n) * vx.q)); for (let i = 0; i < n; i++) { const t = rnd(), p = slot(); p.on = 1; p.si = STREAK; p.x = lerp(x, o.tx, t); p.y = lerp(y, o.ty, t) + (rnd() - 0.5) * 8; p.z = 6 + rnd() * 14; const dx = o.tx - x, dy = o.ty - y, d = Math.hypot(dx, dy) || 1, v = 120 + rnd() * 120; p.vx = dx / d * v; p.vy = dy / d * v; p.vz = 0; p.g = 0; p.dr = 2; p.t = 0; p.l = rr(L.l); p.dl = t * 0.12; p.s0 = p.s1 = 1; p.c0 = col(L.c, T); p.c1 = col(L.c1, T); p.gw = L.gw; p.al = 1; p.fl = 0; p.bl = 0; p.sw = 0; p.u = null; p.lt = 0; } break; }
          case 'bit': { const u = o.u, B = u && u.foe && SL.BODY[u.id] || [20, 30], n = max(3, round(rr(L.n) * k * vx.q)); for (let i = 0; i < n; i++) { const p = slot(); p.on = 1; p.si = PX; p.x = x + (rnd() - 0.5) * B[0] * 0.8; p.y = y + (rnd() - 0.5) * 4; p.z = (u && u.lz || 0) + rnd() * B[1]; p.vx = (p.x - x) * (0.6 + rnd()); p.vy = 0; p.vz = 14 + rnd() * 36; p.g = -18; p.dr = 1.6; p.t = 0; p.l = rr(L.l); p.dl = rnd() * 0.2 + (p.z / B[1]) * 0.15; p.s0 = rr(L.s); p.s1 = 0.6; p.c0 = rnd() < 0.5 ? T.hot : T.pale; p.c1 = col(L.c1, T); p.gw = L.gw; p.al = 1; p.fl = 0; p.bl = 1; p.sw = 4; p.ph = rnd() * 6; p.u = null; p.lt = 0; } break; }
          case 'sprite': if (sh.addFx) sh.addFx(L.k.replace('{c}', o.cl || 'W'), x, y + 1, z, { li: c, r: 44 * k, fl: o.dir > 0 ? 1 : 0 }); break;
          default: if (L.si !== undefined) emit(L, o, T, x, y, z);
        }
      }
    };
    /* 前と同じ形で呼べる、ただの火の粉 */
    vx.spark = (x, y, z, n, c, o) => { o = o || {}; n = max(1, round(n * vx.q)); for (let i = 0; i < n; i++) { const p = slot(), a = rnd() * 6.28, v = (o.v || 60) * (0.4 + rnd() * 0.9); p.on = 1; p.si = PX; p.x = x; p.y = y; p.z = z; p.vx = C1(a) * v + (o.dx || 0); p.vy = S1(a) * v * 0.5; p.vz = (o.up || 50) * (0.4 + rnd()); p.g = o.g === undefined ? 190 : o.g; p.dr = o.drag || 1.6; p.t = 0; p.l = (o.l || 0.5) * (0.6 + rnd() * 0.7); p.dl = 0; p.s0 = o.s || (rnd() < 0.3 ? 2 : 1); p.s1 = 1; p.c0 = p.c1 = c; p.gw = o.w === undefined ? 0.8 : o.w; p.al = 1; p.fl = 0; p.bl = 0; p.sw = 0; p.u = null; p.lt = 0; } };
    /* 弾の尾。弾の絵を描くコマごとに呼ぶ */
    vx.trail = (k, x, y, z, c, dt) => { const pr = (k === 'arrow' ? 26 : k === 'bullet' ? 40 : 34) * dt * vx.q; if (rnd() > pr) return; const p = slot(); p.on = 1; p.x = x; p.y = y; p.z = z; p.vx = (rnd() - 0.5) * 8; p.vy = 0; p.vz = (rnd() - 0.5) * 8; p.g = 0; p.dr = 3; p.t = 0; p.dl = 0; p.u = null; p.lt = 0; p.fl = 0; p.sw = 0; p.al = 1; p.bl = 0;
      if (k === 'arrow') { p.si = PX; p.l = 0.18; p.s0 = p.s1 = 1; p.c0 = [0.9, 0.9, 0.86]; p.c1 = [0.4, 0.4, 0.42]; p.gw = 0.1; }
      else if (k === 'bullet') { p.si = PX; p.l = 0.1; p.s0 = p.s1 = 1; p.c0 = [1, 0.92, 0.6]; p.c1 = [0.8, 0.4, 0.14]; p.gw = 1; }
      else { const T = toneOf(c || VC.W); p.si = rnd() < 0.3 ? GLOW : PX; p.l = 0.26; p.s0 = p.si === GLOW ? 8 : 1; p.s1 = p.si === GLOW ? 3 : 1; p.c0 = T.hot; p.c1 = T.c; p.gw = 1; p.al = 0.5; } };

    /* ---- 画面の揺れ・閃き・止め ---- 揺れは足さず大きい方を取る。点一つより細かくは揺らさない */
    vx.shake = (a, l) => { const now = st.sl > 0 ? st.sa * (1 - st.st / st.sl) : 0; if (a < now) return; st.sa = min(3, a); st.sl = l; st.st = 0; };
    vx.flash = (al, l, c, x, y, z) => { if (al < st.fa * (1 - st.ft / max(0.01, st.fl))) return; st.fa = al; st.fl = l; st.ft = 0; st.fc = c || WH; st.fx = x; st.fy = y; st.fz = z || 0; st.fw = x !== undefined; };
    vx.stop = l => { if (st.stopT > 0) return; sh.stop = max(sh.stop || 0, l); st.stopT = 0.5; };
    /* カメラに足すずれ。sh.frame が V を決めた直後に呼ぶ */
    vx.cam = dt => { if (st.stopT > 0) st.stopT -= dt; if (st.sl <= 0) { st.ox = st.oy = 0; return; } st.st += dt; const k = 1 - st.st / st.sl; if (k <= 0) { st.sl = 0; st.ox = st.oy = 0; return; } st.oT -= dt; if (st.oT <= 0) { st.oT = 1 / 30; const A = st.sa * k * k; st.ox = round((rnd() * 2 - 1) * A); st.oy = round((rnd() * 2 - 1) * A * 0.6); } V.x += st.ox; V.b += st.oy; };

    /* ---- 続く状態の絵 ---- unit() から一人ずつ呼ぶ。止まっている絵はその場で描き、粒は間隔を数えて出す */
    const BUBR = { burn: 12, poison: 4, bleed: 3, freeze: 2.2, sleep: 1.1, para: 2.4, curse: 3.2, blind: 2.6 };
    vx.aura = (u, x, y, dt, c0) => {
      u.rx = x; u.ry = y; if (u.hp <= 0 || sh.hide) return; const H = (u.foe ? SL.BODY[u.id][1] : 30) + (u.lz || 0), W0 = u.foe ? SL.BODY[u.id][0] : 18, T0 = g.time, ac = u.vxa || (u.vxa = {}), q = vx.q;
      const tick = (k, rate) => { ac[k] = (ac[k] || 0) + rate * dt * q; if (ac[k] < 1) return false; ac[k] -= 1; if (ac[k] > 2) ac[k] = 0; return true; };
      const A = u.ail;
      for (const k in A) {
        const r = BUBR[k];
        if (k === 'stun' || k === 'seal') continue;
        if (r && tick(k, r)) {
          if (k === 'burn') vx.play('dot.burn', x + (rnd() - 0.5) * W0 * 0.6, y + 1, (u.lz || 0) + rnd() * H * 0.7, { k: 0.5 });
          else if (k === 'poison') vx.play('dot.poison', x + (rnd() - 0.5) * W0 * 0.5, y + 1, (u.lz || 0) + H * (0.3 + rnd() * 0.4), { k: 0.5 });
          else if (k === 'bleed') vx.play('dot.bleed', x + (rnd() - 0.5) * W0 * 0.4, y + 1, (u.lz || 0) + H * 0.5, { k: 0.4 });
          else if (k === 'freeze') vx.play('cure', x + (rnd() - 0.5) * W0 * 0.7, y + 1, (u.lz || 0) + rnd() * H, { k: 0.4, c: [0.6, 0.86, 1] });
          else if (k === 'sleep') { const p = slot(); p.on = 1; p.si = ZED; p.y = 1; p.z = H + 2; p.vx = 10; p.vy = 0; p.vz = 14; p.g = 0; p.dr = 0.6; p.t = 0; p.l = 1.1; p.dl = 0; p.s0 = 4; p.s1 = 6; p.c0 = [0.86, 0.94, 1]; p.c1 = [0.46, 0.58, 0.9]; p.gw = 0.6; p.al = 1; p.fl = 0; p.bl = 1; p.sw = 3; p.ph = rnd() * 6; p.u = u; p.lt = 0; p.x = 4; }
          else if (k === 'para') { vx.play('ail.para', x + (rnd() - 0.5) * W0 * 0.6, y + 1, (u.lz || 0) + H * (0.3 + rnd() * 0.5), { k: 0.4 }); }
          else if (k === 'curse') { const p = slot(); p.on = 1; p.si = PX; p.x = (rnd() - 0.5) * W0; p.y = 1; p.z = (u.lz || 0) + H * (0.6 + rnd() * 0.5); p.vx = 0; p.vy = 0; p.vz = -12; p.g = 0; p.dr = 0.5; p.t = 0; p.l = 0.9; p.dl = 0; p.s0 = 2; p.s1 = 1; p.c0 = [0.7, 0.4, 0.9]; p.c1 = [0.2, 0.08, 0.28]; p.gw = 0.5; p.al = 1; p.fl = 0; p.bl = 0; p.sw = 5; p.ph = rnd() * 6; p.u = u; p.lt = 0; }
          else if (k === 'blind') vx.play('ail.blind', x + (rnd() - 0.5) * 6, y + 1, (u.lz || 0) + H - 4, { k: 0.3 });
        }
      }
      /* 頭の上を回る星。気絶は黄色、盾が割れた時は青で少しゆっくり */
      const dz = A.stun ? 1 : u.brk > 0 ? 2 : 0;
      if (dz) { proj(x, y, H + 6); if (!off(20)) { const n = 3, sp = dz === 1 ? 5 : 3.2, R = max(7, W0 * 0.45) * Sc, c = dz === 1 ? [1, 0.92, 0.5] : [0.66, 0.86, 1]; for (let i = 0; i < n; i++) { const a = T0 * sp + i * PI * 2 / n, sx = X + C1(a) * R, sy = Y + S1(a) * R * 0.34, front = S1(a) > 0; star(sx, sy, front ? 2 : 1, c, 1); } } }
      /* 封じ。頭の上で点の輪が回る */
      if (A.seal) { proj(x, y, H + 4); if (!off(20)) { const R = 6 * Sc; for (let i = 0; i < 6; i++) { const a = -T0 * 2.4 + i * PI / 3; box(X + C1(a) * R, Y + S1(a) * R * 0.4, 1, 1, i % 2 ? [0.95, 0.9, 1] : [0.7, 0.56, 0.9], 0.8); } } }
      /* 燃える体のゆらぐ照り返し */
      if (A.burn) { proj(x, y, (u.lz || 0) + H * 0.4); if (!off(40) && na < ADDMAX) { na++; const f = 0.8 + 0.2 * S1(T0 * 23 + u.u); g.glow(X, Y, W0 * 1.6 * Sc, H * 1.2 * Sc, [1, 0.42, 0.14], 0.16 * f); g.light(X, Y, 50 * Sc, [1, 0.5, 0.2], 0.5 * f); } }
      if (A.freeze) { proj(x, y, (u.lz || 0) + H * 0.45); if (!off(40) && na < ADDMAX) { na++; g.glow(X, Y, W0 * 1.4 * Sc, H * 1.1 * Sc, [0.5, 0.8, 1], 0.12); } }
      /* 守りの膜。前からある輪に、昇る小さな光を足す */
      if (u.bar > 0) { proj(x, y, 0); g.ring(X, Y, 34 * Sc, 13 * Sc, [0.35, 0.62, 1], 0.5, 0.2); if (tick('bar', 2.2)) emit(RX.barrier[1], { u, k: 0.3 }, toneOf(VC.B), x, y, 2); }
      if (u.regen && u.regen.length && tick('regen', 1.6)) vx.play('heal', x, y, (u.lz || 0) + 4, { u, k: 0.3 });
      /* 技の溜め。振り下ろすまでの間、光が体へ集まる */
      const a = u.act; if (a && a.q && !a.done && a.hit > 0.2 && a.t < a.hit) { const c = u.foe ? VC.C : c0 || VC.W, big = a.q.i === 2 || u.kind; if (tick('chg', big ? 22 : 9)) emit(RX.cast[0], { u, k: big ? 0.35 : 0.2, ak: big ? 1.6 : 1 }, toneOf(c), x, y, (u.lz || 0) + H * 0.55); const k2 = clamp(a.t / a.hit, 0, 1); proj(x, y, (u.lz || 0) + H * 0.55); if (!off(40) && na < ADDMAX) { na++; g.glow(X, Y, (10 + k2 * (big ? 30 : 16)) * Sc, (10 + k2 * (big ? 30 : 16)) * Sc, c, 0.18 + 0.3 * k2); } }
    };
    const star = (x, y, s, c, gw) => { if (s >= 2) { box(x - s, y, s * 2 + 1, 1, c, gw); box(x, y - s, 1, s * 2 + 1, c, gw); } else box(x, y, 1, 1, c, gw); };

    /* ---- 毎コマ ---- 動かして描く。ka・kl は show.js が数えた「光の重なりの弱め」 */
    vx.step = (dt, ka, kl) => {
      nb = 0; na = 0; ka = ka === undefined ? 1 : ka; kl = kl === undefined ? 1 : kl;
      /* 重い時は粒を減らし、軽くなったら戻す */
      if (dt < 0.06) st.ema = lerp(st.ema, dt, 0.05); /* 隠れている間の間引いたコマは数えない */ if (st.ema > 0.026) { st.slow += dt; st.fast = 0; if (st.slow > 1.5) { st.slow = 0; vx.q = max(0.45, vx.q - 0.15); } } else if (st.ema < 0.019) { st.fast += dt; st.slow = 0; if (st.fast > 4) { st.fast = 0; vx.q = min(1, vx.q + 0.1); } }
      /* 閃き。起きた所を中心に、画面全体へ薄く光を足す */
      if (st.fl > 0) { st.ft += dt; const t = st.ft / st.fl; if (t >= 1) st.fl = 0; else { const al = st.fa * (1 - t) * (1 - t); let cx = g.VW / 2, cy = g.VH / 2; if (st.fw) { proj(st.fx, st.fy, st.fz); cx = clamp(X, 0, g.VW); cy = clamp(Y, 0, g.VH); } g.glow(cx, cy, g.VW * 2.6, g.VH * 2.6, st.fc, al); g.light(cx, cy, g.VW * 0.8, st.fc, al * 3); } }
      /* 地割れ。地面に貼ったまま、点の抜けで消える */
      for (let i = cracks.length - 1; i >= 0; i--) { const c = cracks[i]; c.t += dt; if (c.t >= c.l) { cracks.splice(i, 1); continue; } const k = c.t / c.l, n = k < 0.08 ? k / 0.08 : 1; for (const pts of c.L) { const m = (pts.length / 2 - 1), shown = max(1, round(m * n)); for (let j = 0; j < shown; j++) { proj(pts[j * 2], pts[j * 2 + 1], 0); const x0 = X, y0 = Y; proj(pts[j * 2 + 2], pts[j * 2 + 3], 0); if (off(30)) continue; const cc = tint([0.1, 0.08, 0.07], [0.3, 0.26, 0.22], k); if (k > 0.6 && ((j + i) & 1) && k > 0.6 + j * 0.06) continue; pline(x0, y0, X, Y, cc, null, 0, 10); } } }
      /* 光の柱 */
      for (let i = pills.length - 1; i >= 0; i--) { const q = pills[i]; q.t += dt; const t = q.t / q.l; if (t >= 1) { pills.splice(i, 1); continue; } proj(q.x, q.y, 0); const e = t < 0.15 ? t / 0.15 : 1 - (t - 0.15) / 0.85, w = q.w * Sc * (t < 0.15 ? 0.4 + t * 4 : 1 - (t - 0.15) * 0.5), h = q.h * Sc; if (na < ADDMAX) { na += 2; g.beam(X, Y - h / 2, w, h, q.c, q.al * e * ka, 0.8); g.beam(X, Y - h / 2, w * 0.35, h, WH, q.al * e * 0.6 * ka, 0.8); g.glow(X, Y, w * 3, w * 1.1, q.c, 0.4 * e * ka); } g.light(X, Y - h * 0.3, q.w * 3 * Sc, q.c, e * kl); }
      /* 稲妻 */
      for (let i = arcs.length - 1; i >= 0; i--) {
        const q = arcs[i]; q.t += dt; const t = q.t / q.l; if (t >= 1) { arcs.splice(i, 1); continue; } proj(q.x0, q.y0, q.z0); const ax = X, ay = Y; proj(q.x1, q.y1, q.z1); const bx = X, by = Y; if (off(60)) continue;
        const seg = 6, dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L, J = min(10, L * 0.18), sd = floor(q.seed + q.t * 30), c = q.c, c2 = t < 0.5 ? WH : c; let lx = ax, ly = ay;
        for (let j = 1; j <= seg; j++) { const u = j / seg, h = j === seg ? 0 : (hash(sd, j) - 0.5) * 2 * J, x = ax + dx * u + nx * h, y = ay + dy * u + ny * h; pline(lx, ly, x, y, c2, null, 1, 16); if (q.w && t < 0.6) pline(lx + 1, ly, x + 1, y, c, null, 1, 16); if (q.br && j === 3) { const bxx = x + nx * J * 1.4 * (hash(sd, 9) > 0.5 ? 1 : -1) + dx * 0.12, byy = y + ny * J * 1.4 + dy * 0.12; pline(x, y, bxx, byy, c, null, 1, 10); } lx = x; ly = y; }
        if (na < ADDMAX) { na++; g.glow(bx, by, 26, 18, c, 0.6 * (1 - t) * ka); } g.light(bx, by, 60, c, (1 - t) * kl);
      }
      /* 光 */
      for (let i = lits.length - 1; i >= 0; i--) { const q = lits[i]; q.t += dt; const t = q.t / q.l; if (t >= 1) { lits.splice(i, 1); continue; } proj(q.x, q.y, q.z); g.light(X, Y, q.r * Sc, q.c, q.al * (1 - t) * kl); }
      /* 粒 */
      for (let i = 0; i < NP; i++) {
        const p = P[i]; if (!p.on) continue; if (p.dl > 0) { p.dl -= dt; continue; } p.t += dt; if (p.t >= p.l) { p.on = 0; continue; } const t = p.t / p.l;
        const dr = p.dr ? Math.exp(-p.dr * dt) : 1; p.vx *= dr; p.vy *= dr; p.vz = p.vz * dr - p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        if (p.z < 0) { if (p.si === DRIP) { p.si = PX; p.z = 0; p.vz = 0; p.vx *= 0.2; p.vy = 0; p.g = 0; p.l = p.t + 0.25; p.s0 = p.s1 = 1; } else if (p.si !== RING && p.si !== GLOW) { p.z = 0; p.vz *= -0.35; p.vx *= 0.6; p.vy *= 0.6; } }
        let wx = p.x, wy = p.y; if (p.u) { const u = p.u; if (u.hp <= 0 && !u.foe) { p.on = 0; continue; } wx += u.rx === undefined ? u.x : u.rx; wy += u.ry === undefined ? u.y : u.ry; } if (p.sw) wx += S1(p.t * 7 + p.ph) * p.sw * t;
        proj(wx, wy, p.z); if (off(30)) continue; const s = lerp(p.s0, p.s1, t), c = tint(p.c0, p.c1, t);
        if (p.bl && t > 0.7 && ((p.t * 30 + i) & 1)) continue;
        switch (p.si) {
          case PX: case EMBER: case DRIP: { const z = max(1, round(s * min(1, Sc * 1.1))); if (p.si === EMBER && ((p.t * 24 + i) & 3) === 0) tint(p.c0, WH, 0.4); box(X - (z >> 1), Y - (z >> 1), z, z, CC, p.gw); break; }
          case BIT: { const z = max(1, round(s)); box(X - (z >> 1), Y - (z >> 1), z, z, c, p.gw); break; }
          case STREAK: { const k = 0.035, sx = X, sy = Y; proj(wx - p.vx * k, wy - p.vy * k, p.z - p.vz * k); HC[0] = c[0]; HC[1] = c[1]; HC[2] = c[2]; pline(sx, sy, X, Y, HC, p.c1, p.gw, 9); break; }
          case GLOW: { if (na >= ADDMAX) break; na++; const z = s * Sc, al = p.al * (1 - t) * (1 - t * 0.5) * ka; g.glow(X, Y, z, z * (p.fl ? V.q * 0.8 : 0.85), c, al); if (p.lt) g.light(X, Y, p.lt * Sc, c, (1 - t) * kl); break; }
          case RING: { if (na >= ADDMAX) break; na++; const e = 1 - (1 - t) * (1 - t), R = lerp(p.s0, p.s1, e) * Sc, al = p.al * (1 - t) * ka; g.ring(X, Y, R * 2, R * (p.fl ? 1.6 * V.q : 1.7), c, al, p.th * (1.5 - t), Wd); break; }
          case STAR: { const z = round(s * min(1, Sc * 1.1)); star(X, Y, z, c, p.gw); break; }
          case SHARD: { const z = max(1, round(s)), f = floor(p.t * 14 + p.ph) & 3; if (f === 0) box(X - z, Y, z * 2, 1, c, p.gw); else if (f === 2) box(X, Y - z, 1, z * 2, c, p.gw); else { const d = f === 1 ? 1 : -1; for (let j = -z + 1; j < z; j++) box(X + j, Y + j * d, 1, 1, c, p.gw); } break; }
          case ZED: { const z = max(3, round(s)); box(X, Y, z, 1, c, p.gw); for (let j = 1; j < z - 1; j++) box(X + z - 1 - j, Y + j, 1, 1, c, p.gw); box(X, Y + z - 1, z, 1, c, p.gw); break; }
          case BUB: { const z = max(2, round(s)); if (t > 0.85) { box(X - z, Y, 1, 1, c, p.gw); box(X + z, Y, 1, 1, c, p.gw); box(X, Y - z, 1, 1, c, p.gw); break; } if (z <= 2) { box(X, Y - 1, 1, 1, c, p.gw); box(X, Y + 1, 1, 1, c, p.gw); box(X - 1, Y, 1, 1, c, p.gw); box(X + 1, Y, 1, 1, c, p.gw); } else { box(X - 1, Y - 2, 2, 1, c, p.gw); box(X - 1, Y + 1, 2, 1, c, p.gw); box(X - 2, Y - 1, 1, 2, c, p.gw); box(X + 1, Y - 1, 1, 2, c, p.gw); box(X - 1, Y - 1, 1, 1, WH, p.gw); } break; }
        }
      }
    };
    const hash = (a, b) => { const q = S1(a * 127.1 + b * 311.7) * 43758.5; return q - floor(q); };
    vx.clear = () => { for (const p of P) p.on = 0; arcs.length = pills.length = cracks.length = lits.length = 0; st.sl = st.fl = 0; st.ox = st.oy = 0; };
    vx.busy = () => { let n = 0; for (const p of P) if (p.on) n++; return n; };
    vx.RX = RX;
    return vx;
  };
})();
