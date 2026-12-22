// 音はすべてその場で計算する。曲も効果音も、端末が鳴らす周波数（ctx.sampleRate）ちょうどで波形を作る。
// 再生中に周波数の変換・フィルタ・圧縮を通さない。Safariで曲が雑音になるのを避けるため、この形を崩さないこと。
SL('audio', [], () => {
let ctx = null, sr = 48000, bgG = null, duck = null, seG = null, cur = null, want = -1, making = 0, set = { bgm: true, se: true, vb: 5, vs: 7 };
const songs = new Map(), fx = new Map(), voices = [];
const TAU = Math.PI * 2, F = m => 440 * Math.pow(2, (m - 69) / 12), rest = () => new Promise(r => setTimeout(r, 3));

// ---- 楽器。L と R の波形へ足しこむ。曲の終わりを越えた響きは頭へ回す ----
// 作る音の列 q を渡すと、その場では書かずに列へ積む。pour が少しずつ書くので画面が止まらない
function put1(L, R, o, to) { const { N, n, l, r, out, f } = o; let j = o.j; for (let i = o.i; i < to; i++) { let x = f(i); if (i > n - out) x *= (n - i) / out; L[j] += x * l; if (R) R[j] += x * r; if (++j === N) j = 0; } o.j = j; o.i = to; }
const clock = { t: 0 }, pause = async live => { if (performance.now() - clock.t > 4) { await rest(); clock.t = performance.now(); } return live(); };
async function pour(L, R, q, live) { for (const o of q) while (o.i < o.n) { put1(L, R, o, Math.min(o.n, o.i + 2000)); if (!await pause(live)) return false; } q.length = 0; return true; }
function band(L, R, seed = 7, q = null) {
  const N = L.length; let s = seed; const rnd = () => { s = (Math.imul(s, 1103515245) + 12345) & 0x7fffffff; return s / 0x3fffffff - 1; };
  // 1音ぶんを書く。f(i) が波形
  const put = (t, len, v, pan, f) => { const a = Math.round(t * sr), n = Math.round(len * sr), l = v * Math.min(1, 1 - pan), r = v * Math.min(1, 1 + pan), out = Math.min(n, Math.round(.012 * sr)); o = { N, n, l, r, out, f, i: 0, j: ((a % N) + N) % N }; if (q) q.push(o); else put1(L, R, o, n); };
  // 減っていく正弦波を重ねる。parts = [倍率, 強さ, 減りの速さ(秒)]
  const ring = (t, f, v, pan, parts, atk = .002) => { let len = 0; const p = parts.filter(q => f * q[0] < sr * .42).map(([m, g, d]) => { len = Math.max(len, d * 5); const w = TAU * f * m / sr; return { c: 2 * Math.cos(w), a: -Math.sin(w), b: 0, g, k: Math.exp(-1 / (d * sr)) }; }); const at = Math.max(1, atk * sr); put(t, len, v, pan, i => { let x = 0; for (const o of p) { const y = o.c * o.b - o.a; o.a = o.b; o.b = y; o.g *= o.k; x += y * o.g; } return i < at ? x * i / at : x; }); };
  // のばす音。倍音 hs、揺れ vib、息 air
  const hold = (t, f, len, v, pan, hs, atk = .05, vib = 0, air = 0) => { let ph = 0, lp = 0; const n = len * sr, a = atk * sr, rel = Math.min(n * .4, .12 * sr), w = TAU * f / sr; put(t, len, v, pan, i => { ph += w * (vib ? 1 + vib * Math.min(1, i / (sr * .3)) * Math.sin(TAU * 5.2 * i / sr) : 1); let x = 0; for (let h = 0; h < hs.length; h++) if (hs[h] && f * (h + 1) < sr * .42) x += hs[h] * Math.sin(ph * (h + 1)); if (air) { lp += (rnd() - lp) * .25; x += lp * air; } return x * Math.min(1, i / a) * Math.min(1, (n - i) / rel) * (1 - .25 * i / n); }); };
  const I = {
    // 弦をはじく音（遅延線を平均して減らす）
    pluck(t, m, len, v, pan, bright = .6, damp = .996) { const D = sr / F(m) - .5, M = Math.ceil(D), fr = M - D, b = new Float32Array(M); let q = 0; for (let i = 0; i < b.length; i++) { q += (rnd() - q) * bright; b[i] = q; } let mean = 0; for (const x of b) mean += x / b.length; for (let i = 0; i < b.length; i++) b[i] -= mean; let k = 0, last = 0; put(t, Math.min(2.2, len + .7), v * 1.5, pan, () => { const y0 = b[k], y1 = b[(k + 1) % M], x = y0 * (1 - fr) + y1 * fr, y = (x + last) * .5 * damp; last = x; b[k] = y; if (++k === M) k = 0; return x; }); },
    harp(t, m, len, v, pan) { I.pluck(t, m, len + .5, v, pan, .35, .9975); }, koto(t, m, len, v, pan) { I.pluck(t, m, len + .3, v, pan, .85, .9955); ring(t, F(m) * 2, v * .12, pan, [[1, 1, .05]]); },
    guitar(t, m, len, v, pan) { I.pluck(t, m, len + .4, v, pan, .5, .9965); }, cembalo(t, m, len, v, pan) { I.pluck(t, m, len, v * .8, pan, .95, .997); I.pluck(t + .003, m + 12, len, v * .35, pan, .95, .996); },
    mallet(t, m, len, v, pan) { ring(t, F(m), v, pan, [[1, 1, .16], [3.93, .32, .045], [9.2, .1, .018]]); }, bell(t, m, len, v, pan) { ring(t, F(m), v * .8, pan, [[1, 1, .42], [2, .3, .3], [3.01, .22, .16], [5.4, .1, .07]]); },
    glass(t, m, len, v, pan) { ring(t, F(m), v * .8, pan, [[1, 1, .5], [2.76, .24, .2], [4.1, .12, .1]], .01); },
    ep(t, m, len, v, pan) { const w = TAU * F(m) / sr, k = Math.exp(-1 / (.45 * sr)), k2 = Math.exp(-1 / (.12 * sr)); let g = 1, d = 1.5; put(t, Math.max(.5, len + .3), v * .85, pan, i => { g *= k; d *= k2; return Math.sin(w * i + (.35 + d * .6) * Math.sin(w * i)) * g * Math.min(1, i / 60); }); },
    flute(t, m, len, v, pan) { hold(t, F(m), len * .96 + .05, v * .75, pan, [1, .22, .08], .045, .004, .22); }, reed(t, m, len, v, pan) { hold(t, F(m), len * .94 + .04, v * .5, pan, [.7, .6, .45, .3, .2, .12], .035, .003); },
    horn(t, m, len, v, pan) { hold(t, F(m), len * .95 + .05, v * .7, pan, [1, .55, .28, .14, .06], .06, .002); }, chip(t, m, len, v, pan) { hold(t, F(m), len * .8, v * .5, pan, [1, 0, .33, 0, .2, 0, .14], .004); },
    pad(t, m, len, v, pan) { const f = F(m); hold(t, f * .9985, len, v * .5, pan - .3, [1, .35, .12], .35); hold(t, f * 1.0015, len, v * .5, pan + .3, [1, .3, .1], .35); },
    bass(t, m, len, v) { ring(t, F(m), v, 0, [[1, 1, Math.min(.5, len * .55)], [2, .45, .2], [3, .22, .1]], .006); },
    // 打楽器
    kick(t, v) { let ph = 0; put(t, .2, v, 0, i => { const e = i / sr; ph += TAU * (52 + 95 * Math.exp(-e * 38)) / sr; return Math.sin(ph) * Math.exp(-e * 19); }); }, taiko(t, v, f = 84) { let ph = 0; put(t, .45, v, 0, i => { const e = i / sr; ph += TAU * f * (1 + .7 * Math.exp(-e * 30)) / sr; return (Math.sin(ph) + .3 * Math.sin(ph * 1.6)) * Math.exp(-e * 9); }); I.puff(t, .03, 900, 700, v * .5, 1.2); },
    // 帯域をしぼった雑音。f0 から f1 へ動く
    puff(t, len, f0, f1, v, q = 1, pan = 0, atk = .002) { let lo = 0, bd = 0; const n = len * sr, d = 1 / q; put(t, len, v, pan, i => { const u = i / n, f = Math.min(1.2, 2 * Math.sin(Math.PI * Math.min(sr * .16, f0 * Math.pow(f1 / f0, u)) / sr)); lo += f * bd; const hi = rnd() - lo - d * bd; bd += f * hi; return bd * Math.min(1, i / (atk * sr)) * (1 - u) * (1 - u); }); },
    hat(t, v, pan) { I.puff(t, .035, 7600, 7000, v * .8, .8, pan); }, shaker(t, v, pan) { I.puff(t, .07, 5200, 6000, v * .6, .9, pan, .02); }, snare(t, v) { I.puff(t, .12, 1900, 1500, v, .7); ring(t, 190, v * .35, 0, [[1, 1, .03]]); }, clap(t, v) { for (const d of [0, .011, .022]) I.puff(t + d, .06, 1500, 1200, v * .7, 1.2); },
    wood(t, v, pan, f = 820) { ring(t, f, v, pan, [[1, 1, .022], [2.4, .4, .01]]); }, anvil(t, v, pan) { ring(t, 1180, v * .6, pan, [[1, 1, .13], [2.32, .6, .08], [4.1, .35, .04]]); }, tri(t, v, pan) { ring(t, 3400, v * .35, pan, [[1, 1, .3], [1.62, .5, .2]]); },
    // 高さが動く音
    slide(t, len, f0, f1, v, hs = [1], pan = 0) { let ph = 0; const n = len * sr; put(t, len, v, pan, i => { const u = i / n; ph += TAU * f0 * Math.pow(f1 / f0, u) / sr; let x = 0; for (let h = 0; h < hs.length; h++) if (hs[h]) x += hs[h] * Math.sin(ph * (h + 1)); return x * Math.min(1, i / 90) * (1 - u); }); },
    ring,
  };
  return I;
}

// ---- 曲。土地ごとに1本。旋律は1文字が8分音符1つ（0〜9とa,bは音階の段、z y xは主音より下、-は伸ばす、.は休み） ----
const SC = { 長: [0, 2, 4, 5, 7, 9, 11], 短: [0, 2, 3, 5, 7, 8, 10], ド: [0, 2, 3, 5, 7, 9, 10], ミ: [0, 2, 4, 5, 7, 9, 10], リ: [0, 2, 4, 6, 7, 9, 11], フ: [0, 1, 3, 5, 7, 8, 10], 砂: [0, 1, 4, 5, 7, 8, 10], 和短: [0, 2, 3, 5, 7, 8, 11], 陽: [0, 2, 5, 7, 9], 陰: [0, 1, 5, 7, 8], 中: [0, 2, 4, 7, 9], 森: [0, 3, 5, 7, 10] };
// [拍の速さ, 主音, 音階, 和音の並び, 旋律の楽器, 2回目の楽器, 伴奏の楽器, 伴奏の形, 低音の形, 打楽器, 旋律]
const SONG = [
  [112, 62, '長', '04530340', 'flute', 'guitar', 'guitar', '02120212', 'x...x...', { kick: 'x...x...', shaker: '..x...xx' }, '4-2-4-5- 4---1-2- 2-0-2-4- 3-----.. 4-2-4-7- 5-4-3-5- 4-3-2-1- 0-----..'],
  [104, 57, 'ド', '00663340', 'mallet', 'horn', 'guitar', '0.2.0.12', 'x..xx...', { taiko: 'x..x..x.', anvil: '....x..x' }, '0-0-2-34 4-4-2-0- 3-1-3-4- 3-1-z--- 5-5-3-5- 7-5-3--- 4-3-2-1- 0-----..'],
  [84, 60, '陽', '03420320', 'koto', 'flute', 'koto', '0.1.2.1.', 'x.......', { wood: '......x.', shaker: 'x...x...' }, '5-7-8--- 7-5-4--- 5-4-2-4- 3-----.. 5-7-8-9- a-8-7--- 5-4-3-2- 5-----..'],
  [138, 64, 'リ', '01015310', 'flute', 'harp', 'harp', '012321', 'x..x..', { shaker: 'x.xx.x' }, '4--5-6 7--6-4 4--2-4 5----- 7--8-7 6--4-2 3--2-1 0-----'],
  [96, 57, '短', '05640534', 'ep', 'chip', 'ep', '0..2..1.', 'x..x..x.', { kick: 'x.....x.', snare: '....x...', hat: 'x.xxx.xx' }, '7-..4-5- 7---..7- 8-7-6-4- 4-----.. 7-..4-5- 9---7-5- 7-5-3-5- 4-----..'],
  [150, 62, 'ミ', '06300640', 'reed', 'guitar', 'guitar', '0.22.2', 'x..x..', { kick: 'x.....', wood: '...x..', shaker: '..x..x' }, '0-24-4 3-13-- 3-54-3 2-0--- 4-24-7 6-53-- 4-32-1 0-----'],
  [100, 57, '砂', '01013010', 'reed', 'koto', 'koto', '0.12.021', 'x..x..x.', { taiko: 'x.......', wood: '..xx.x.x' }, '0-12-1-0 1---3-2- 4-5-4-2- 1-----.. 7-6-5-4- 4-2-1-2- 3-2-1-1- 0-----..'],
  [146, 65, '長', '04403040', 'bell', 'reed', 'mallet', '0.2.2.', 'x.....', { kick: 'x.....', clap: '..x.x.', tri: 'x.....' }, '2-4-7- 6-4--- 1-4-6- 7-4--- 5-7-9- 7-4-2- 4-3-1- 0-----'],
  [92, 59, '短', '02653040', 'bell', 'flute', 'harp', '01210121', 'x...x...', { shaker: 'x.x.x.x.', tri: '....x...' }, '4-7-6-4- 2---4--- 6-4-3-1- 0-----.. 3-5-7-5- 4-2-0-2- 4-6-4-1- 0-----..'],
  [108, 60, 'リ', '00115514', 'glass', 'chip', 'ep', '02310231', 'x..x....', { kick: 'x...x...', hat: '..x...x.' }, '4---6-7- 9-7-4--- 8---6-5- 3-----.. 7---9-b- 9-7-5--- 8-6-5-3- 4-----..'],
  [88, 58, 'ド', '03035230', 'glass', 'mallet', 'mallet', '0...2.1.', 'x.......', { wood: '...x....', hat: 'x.....x.' }, '0-..4-.. 3-5-.... 4-..7-.. 5-3-.... 9-..7-.. 4-6-.... 5-3-1-3- 0-----..'],
  [120, 57, '和短', '03405340', 'cembalo', 'flute', 'cembalo', '0.2.1.', 'x.....', { tri: 'x.....', shaker: '..x.x.' }, '4-2-0- 3-5-7- 6-4-1- 2----- 7-5-3- 5-3-1- 4-3-z- 0-----'],
  [108, 60, '陰', '00223310', 'flute', 'koto', 'koto', '0..1..2.', 'x...x...', { taiko: 'x..x..x.', wood: '.x..x..x', tri: 'x.......' }, '5-5-6-8- 7-6-5--- 4-5-7-5- 4-----.. 8-8-9-a- 8-7-5--- 6-5-4-3- 5-----..'],
  [76, 57, 'リ', '05140534', 'ep', 'glass', 'harp', '0.2.3.2.', 'x.......', { tri: '......x.' }, '2---4-6- 7-----4- 5---3-1- 4-----.. 9---7-6- 7-4-2--- 3-5-7-5- 4-----..'],
  [118, 57, '森', '00442230', 'mallet', 'flute', 'mallet', '0.1.02.1', 'x..x..x.', { taiko: 'x..x....', wood: '..x..xx.', shaker: 'xxxxxxxx' }, '5-3-2-35 5-3----- 4-6-4-2- 4------- 2-4-5-7- 5-4-2--- 3-5-3-1- 0-----..'],
  [104, 57, 'ド', '06540640', 'reed', 'guitar', 'guitar', '0.2.0.2.', 'x...x...', { kick: 'x...x...', shaker: '..xx..xx' }, '4---7-6- 4-3-1--- 2---0-2- 1-----.. 4---7-8- 9-8-6--- 4-6-4-1- 0-----..'],
  [124, 58, 'ド', '03035140', 'reed', 'ep', 'ep', '..1..2..', 'x.x.x.x.', { kick: 'x.......', snare: '....x...', hat: 'x.xxx.xx' }, '7-.65-4- 3-5-7--- 9-.76-4- 5-----.. 7-.9-b-- 8-6-5-3- 4-6-8-6- 7-----..'],
  [80, 62, '中', '04034030', 'flute', 'koto', 'harp', '01232123', 'x.......', { tri: 'x.......', wood: '....x...' }, '5---7-8- 9-7-5--- 7-5-4-2- 3-----.. 9---a-8- 7-5-7--- 4-3-2-3- 5-----..'],
  [132, 60, '長', '03405140', 'reed', 'bell', 'guitar', '0.2.12', 'x..x..', { wood: 'x..x..', tri: '...x..' }, '4--2-4 5--3-- 6--5-4 4----- 7--6-5 3--5-- 4--3-1 0-----'],
  [116, 57, '和短', '00443040', 'mallet', 'cembalo', 'koto', '0.2.0.2.', 'x...x...', { kick: 'x...x...', wood: '..x...xx' }, '0-2-4-2- 0-4-7-4- 6-4-3-1- z-1-4--- 3-5-7-5- 4-2-0-2- 1-z-1-3- 0-----..'],
  [112, 57, '短', '05603640', 'horn', 'flute', 'guitar', '0.200.20', 'x..xx...', { taiko: 'x..x..xx', snare: '....x...' }, '0-0-4--- 5-4-2--- 3-3-6-5- 4-----.. 7-7-5-3- 6-5-3-1- 4-4-6-4- 7-----..'],
  [128, 57, 'フ', '00110061', 'chip', 'glass', 'ep', '02.1.2.1', 'x.x..x..', { kick: 'x..x..x.', hat: 'x.x.x.xx' }, '7.7.4... 0.3.4... 8.8.5... 3.1..... 7.9.b.9. 7.4.2... 6.4.3.1. 0.......'],
  [72, 62, 'リ', '01405140', 'bell', 'koto', 'harp', '0.1.2.3.', 'x.......', { tri: 'x...x...' }, '9-7-4--- 8-5-3--- 6-4-1--- 2-----.. 9-b-9-7- 8-7-5--- 6-5-3-1- 0-----..'],
  [84, 62, '長', '04530340', 'bell', 'horn', 'harp', '02120212', 'x...x...', { tri: 'x.......', shaker: '..x...x.' }, '4-2-4-5- 4---1-2- 2-0-2-4- 3-----.. 4-2-4-7- 5-4-3-5- 4-3-2-1- 0-----..'],
];
// 1本ぶんの波形を作る。画面を止めないよう、少し計算しては譲る
async function compose(r, live = () => true) {
  const [bpm, key, sn, prog, v1, v2, av, arp, bs, drums, mel] = SONG[r], sc = SC[sn], S = arp.length, st = 30 / bpm, bar = st * S, N = Math.round(bar * 16 * sr), L = new Float32Array(N), R = new Float32Array(N), q = [], K = band(L, R, 11 + r, q);
  const deg = n => sc[((n % sc.length) + sc.length) % sc.length] + 12 * Math.floor(n / sc.length), num = c => 'zyx'.includes(c) ? -1 - 'zyx'.indexOf(c) : parseInt(c, 36), bars = mel.split(' '), tri = sc.length === 7 ? [0, 2, 4, 7] : [0, 2, 3, 5]; const breathe = () => pour(L, R, q, live);
  for (let b = 0; b < 16; b++) {
    const T = b * bar, m = bars[b % 8], c = +prog[b % 8], soft = b >= 8 && b < 12, full = b >= 12, lead = soft ? v2 : v1, low = deg(c) > 6 ? -24 : -12;
    K.pad(T, key + deg(c) + low + 12, bar * 1.02, .05, 0); K.pad(T, key + deg(c + tri[2]) - 12, bar * 1.02, .035, 0); if (!await breathe()) return null;
    for (let i = 0; i < S; i++) {
      const t = T + i * st;
      if (arp[i] !== '.') K[av](t, key + deg(c + tri[+arp[i]]) - (deg(c) > 6 ? 12 : 0), st * 1.6, (soft ? .15 : .12) * (i ? .85 : 1.1), i % 2 ? .35 : -.35);
      if (bs[i] === 'x') { let e = 1; while (i + e < S && bs[i + e] !== 'x') e++; K.bass(t, key + deg(c) + low - (key > 60 ? 0 : 0), st * e, .3); }
      for (const d in drums) if (drums[d][i] === 'x' && !(soft && (d === 'kick' || d === 'taiko' || d === 'snare' || d === 'clap'))) K[d](t, { kick: .38, taiko: .3, snare: .16, clap: .14, hat: .06, shaker: .06, wood: .09, anvil: .07, tri: .06 }[d] * (i ? .85 : 1), i % 2 ? .4 : -.4);
      if (!'-.'.includes(m[i])) { let e = 1; while (i + e < S && m[i + e] === '-') e++; const n = key + 12 + deg(num(m[i])); K[lead](t, n, st * e, .3, soft ? -.12 : .1); if (full && e > 1) K[v2](t, key + deg(num(m[i]) - (sc.length === 7 ? 2 : 1)) + 12, st * e, .12, -.3); }
      if (!await breathe()) return null;
    }
  }
  // 部屋の響き。頭から2周ぶん流し、つなぎ目でも途切れないようにする
  for (const [Y, ds] of [[L, [.0297, .0371, .0431]], [R, [.0313, .0353, .0457]]]) { const cs = ds.map(d => ({ b: new Float32Array(Math.round(d * sr)), k: 0, l: 0 })), pre = Math.min(N, Math.round(1.2 * sr)); for (let i = -pre; i < N; i += 6000) { for (let q = i, e = Math.min(i < 0 ? 0 : N, i + 6000); q < e; q++) { const x = Y[q < 0 ? q + N : q]; let o = 0; for (const c of cs) { const y = c.b[c.k]; c.l += (y - c.l) * .42; c.b[c.k] = x + c.l * .74; if (++c.k === c.b.length) c.k = 0; o += y; } if (q >= 0) Y[q] = x + o * .1; } if (i < 0 && i + 6000 > 0) i = -6000; if (!await pause(live)) return null; } }
  let e = 0, pk = 0; for (let i = 0; i < N; i++) { if (!Number.isFinite(L[i])) L[i] = 0; if (!Number.isFinite(R[i])) R[i] = 0; e += L[i] * L[i] + R[i] * R[i]; pk = Math.max(pk, Math.abs(L[i]), Math.abs(R[i])); if (!(i % 48000) && !await pause(live)) return null; }
  const g = Math.min(.09 / Math.sqrt(e / N / 2 + 1e-9), .55 / Math.max(.01, pk)); for (let i = 0; i < N; i++) { L[i] *= g; R[i] *= g; if (!(i % 48000) && !await pause(live)) return null; } return [L, R];
}

// ---- 効果音。[長さ, 大きさ, 作り方] ----
const SE = {
  tap: [.07, .3, k => { k.wood(0, 1, 0, 980); k.wood(.012, .5, 0, 620); }], back: [.1, .3, k => { k.wood(0, 1, 0, 620); k.wood(.03, .7, 0, 460); }], no: [.2, .34, k => { k.slide(0, .08, 210, 170, 1, [1, .5, .3]); k.slide(.09, .1, 180, 140, 1, [1, .5, .3]); }],
  depart: [1.1, .62, k => { k.taiko(0, .8, 110); k.taiko(.17, .7, 110); k.taiko(.34, 1, 78); [[62, .34], [69, .34], [74, .5], [78, .66]].forEach(([m, t]) => k.horn(t, m, .4, .35, 0)); }],
  meet: [.32, .42, k => { k.taiko(0, .9, 120); k.puff(0, .2, 700, 2600, .5, 1.5, 0, .05); }], boss: [1.3, .7, k => { k.taiko(0, 1, 62); k.taiko(.22, .8, 62); k.taiko(.44, 1, 52); k.horn(.02, 45, .9, .5, 0); k.horn(.02, 51, .9, .35, 0); }],
  hit: [.14, .52, k => { k.slide(0, .1, 260, 90, 1, [1, .4]); k.puff(0, .06, 1700, 900, .9, 1); }], crit: [.36, .72, k => { k.slide(0, .2, 320, 60, 1, [1, .5, .2]); k.puff(0, .14, 3000, 900, 1, .8); k.anvil(.01, .6, 0); }], slash: [.22, .5, k => { k.puff(0, .17, 6200, 1300, 1, 1.6, 0, .01); k.slide(.05, .09, 240, 100, .7); }],
  zap: [.24, .44, k => { k.slide(0, .18, 1500, 240, .7, [1, 0, .4, 0, .25]); k.puff(0, .1, 4200, 2000, .5, 1); }], fire: [.46, .52, k => { k.puff(0, .42, 420, 1900, 1, .7, 0, .06); k.slide(.02, .22, 130, 60, .7); }], water: [.42, .48, k => { for (let i = 0; i < 6; i++) k.slide(i * .04, .09, 420 + i * 90, 900 + i * 140, .5); k.puff(0, .32, 900, 1600, .4, .9, 0, .05); }],
  wind: [.42, .46, k => { k.puff(0, .38, 900, 3600, 1, 2.6, 0, .08); }], light: [.6, .42, k => { k.bell(0, 84, 0, .7, 0); k.bell(.06, 91, 0, .6, 0); }], dark: [.5, .56, k => { k.slide(0, .42, 190, 58, 1, [1, .6, .35, .2]); k.puff(0, .3, 500, 200, .5, 1); }],
  miss: [.18, .3, k => k.puff(0, .15, 2200, 4200, 1, 1.4, 0, .04)], ail: [.28, .36, k => { k.slide(0, .1, 420, 330, 1, [1, 0, .3]); k.slide(.1, .14, 330, 220, 1, [1, 0, .3]); }], heal: [.6, .4, k => { [76, 79, 83].forEach((m, i) => k.glass(i * .07, m, 0, .6, 0)); }], revive: [.9, .5, k => { [67, 72, 76, 79, 84].forEach((m, i) => k.bell(i * .08, m, 0, .6, 0)); }],
  buff: [.34, .38, k => { k.flute(0, 72, .1, .8, 0); k.flute(.11, 79, .18, .8, 0); }], dot: [.16, .32, k => { k.slide(0, .12, 170, 110, 1, [1, .3]); k.puff(0, .1, 600, 400, .4, 2); }], kill: [.36, .62, k => { k.slide(0, .26, 230, 46, 1, [1, .4]); k.puff(.02, .22, 1500, 400, .8, .8); k.wood(.05, .5, 0, 520); }], down: [.7, .64, k => { k.horn(0, 57, .2, .6, 0); k.horn(.2, 52, .4, .6, 0); k.taiko(0, .8, 66); }],
  win: [.7, .48, k => { [69, 74, 78].forEach((m, i) => k.horn(i * .11, m, i === 2 ? .36 : .12, .6, 0)); }], lose: [1.2, .56, k => { [62, 58, 53].forEach((m, i) => k.horn(i * .28, m, i === 2 ? .55 : .26, .6, 0)); k.taiko(.56, .8, 58); }], gather: [.24, .42, k => { k.puff(0, .08, 2400, 1700, .7, 1); k.wood(.09, .8, 0, 740); k.wood(.15, .6, 0, 880); }],
  chest: [.5, .5, k => { k.puff(0, .18, 380, 620, .8, 5, 0, .06); k.wood(.19, 1, 0, 420); k.anvil(.21, .5, 0); }], rare: [1.2, .56, k => { [74, 78, 81, 86, 90].forEach((m, i) => k.bell(i * .075, m, 0, .6, 0)); k.harp(0, 62, .8, .5, 0); }], level: [.6, .46, k => { [72, 76, 79, 84].forEach((m, i) => k.mallet(i * .075, m, 0, .8, 0)); }],
  fanfare: [1.5, .62, k => { [[62, 0, .14], [62, .16, .08], [62, .26, .08], [69, .36, .24], [66, .62, .12], [74, .76, .6]].forEach(([m, t, l]) => { k.horn(t, m, l, .5, 0); k.horn(t, m - 5, l, .3, 0); }); k.taiko(0, .6, 96); k.taiko(.36, .6, 96); k.taiko(.76, .9, 74); }], equip: [.2, .42, k => { k.anvil(0, .7, 0); k.wood(.05, .7, 0, 560); }], open: [.5, .46, k => { k.mallet(0, 76, 0, .8, 0); k.glass(.06, 83, 0, .6, 0); }],
  hire: [.6, .52, k => { k.wood(0, 1, 0, 380); k.wood(.09, .8, 0, 520); k.mallet(.16, 72, 0, .7, 0); k.mallet(.25, 79, 0, .7, 0); }], craft: [.8, .56, k => { k.anvil(0, .8, 0); k.anvil(.19, .8, 0); k.anvil(.38, 1, 0); k.wood(0, .6, 0, 300); k.wood(.19, .6, 0, 300); k.wood(.38, .8, 0, 260); }], coin: [.3, .4, k => { k.tri(0, 1, 0); k.tri(.06, 1, 0); k.wood(0, .3, 0, 1600); }],
  paper: [.26, .38, k => { k.puff(0, .2, 2600, 4200, 1, .9, 0, .04); k.wood(.17, .6, 0, 480); }], back2: [.7, .5, k => { k.taiko(0, .6, 100); k.horn(0, 62, .14, .5, 0); k.horn(.14, 69, .4, .5, 0); }],
};
const blank = n => new Float32Array(Math.ceil((SE[n][0] + .15) * sr));
function effect(n) { if (fx.has(n)) return fx.get(n); const d = blank(n); SE[n][2](band(d, null, 5)); return finish(n, d); }
function finish(n, d) { const vol = SE[n][1]; let p = .02; for (let i = 0; i < d.length; i++) { if (!Number.isFinite(d[i])) d[i] = 0; p = Math.max(p, Math.abs(d[i])); } const e = Math.min(d.length, Math.round(.02 * sr)); for (let i = 0; i < d.length; i++) d[i] *= vol / p * (i > d.length - e ? (d.length - i) / e : 1); const b = buffer([d]); fx.set(n, b); return b; }
const buffer = ch => { const b = ctx.createBuffer(ch.length, ch[0].length, sr); ch.forEach((d, i) => b.getChannelData(i).set(d)); return b; };

// ---- 再生 ----
const apple = /iP(hone|ad|od)|Macintosh/.test(navigator.userAgent) && !/Chrome|Firefox/.test(navigator.userAgent);
const make = () => { const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null; try { return new AC({ latencyHint: apple ? 'playback' : 'interactive' }); } catch { return new AC(); } };
function wire() {
  try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* 対応していない端末 */ }
  // Apple系は最初に作った出口の周波数がずれていることがある。空の音を1つ鳴らして閉じ、作り直す
  if (apple) { const c = make(); if (c) { try { const s = c.createBufferSource(); s.buffer = c.createBuffer(1, 1, c.sampleRate); s.connect(c.destination); s.start(); c.close(); } catch { /* 閉じられなくても続ける */ } } }
  ctx = make(); if (!ctx) return false; if (sr !== ctx.sampleRate) { fx.clear(); songs.clear(); } sr = ctx.sampleRate; fx.clear();
  bgG = ctx.createGain(); duck = ctx.createGain(); seG = ctx.createGain(); bgG.connect(duck); duck.connect(ctx.destination); seG.connect(ctx.destination); level(); return true;
}
function boot(s) { set = s; if (ctx) { touch(); return; } if (!wire()) return; warm(); swap(); }
async function warm() { const c = ctx; for (const n of Object.keys(SE)) { await rest(); if (ctx !== c) return; if (fx.has(n)) continue; const d = blank(n), q = []; SE[n][2](band(d, null, 5, q)); if (!await pour(d, null, q, () => ctx === c)) return; if (!fx.has(n)) finish(n, d); } }
// 接続先が変わった時や、裏から戻って鳴らなくなった時は出口ごと作り直す
function remake() { if (!ctx) return; try { ctx.close(); } catch { /* すでに閉じている */ } ctx = null; cur = null; making++; voices.length = 0; if (wire()) { warm(); swap(); } }
let tried = 0; function touch() { if (!ctx || document.hidden || (!set.bgm && !set.se)) return; if (ctx.state === 'running') { tried = 0; return; } if (tried++ < 2) level(); else { tried = 0; remake(); } }
navigator.mediaDevices?.addEventListener?.('devicechange', () => { if (apple && ctx) setTimeout(() => !document.hidden && remake(), 400); });
const curve = v => Math.pow(v / 10, 1.5);
function level() { if (!ctx) return; seG.gain.value = set.se ? curve(set.vs) * 1.35 : 0; bgG.gain.value = set.bgm ? curve(set.vb) * 1.5 : 0; if (set.bgm || set.se) ctx.resume?.()?.catch?.(() => {}); else ctx.suspend?.()?.catch?.(() => {}); }
function volume(s) { set = s; level(); if (s.bgm && !cur) swap(); if (!s.bgm && cur) { try { cur.s.stop(); } catch { /* 止まっている */ } cur = null; } }
function hush(on) { if (!ctx) return; if (on) ctx.suspend?.()?.catch?.(() => {}); else level(); }
const QUIET = new Set(['tap', 'back', 'no']); let last = 0, lastN = '';
function se(n, soft) {
  if (!ctx || !set.se || !SE[n] || ctx.state !== 'running') return; const t = ctx.currentTime; if (soft && t - last < .05 && n === lastN) return; last = t; lastN = n;
  while (voices.length > 5) { try { voices.shift().stop(); } catch { /* 鳴り終わっている */ } }
  const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = effect(n); g.gain.value = soft ? .8 : 1; s.connect(g); g.connect(seG); s.start(); voices.push(s); s.onended = () => { const i = voices.indexOf(s); if (i >= 0) voices.splice(i, 1); g.disconnect(); };
  if (!QUIET.has(n)) { const d = duck.gain; d.cancelScheduledValues(t); d.setTargetAtTime(.5, t, .015); d.setTargetAtTime(1, t + Math.min(.5, s.buffer.duration * .6), .3); } // 効果音の間だけ曲を下げる
}
function bgm(r) { if (r === want) return; want = r; swap(); }
async function swap() {
  if (!ctx || !set.bgm || want < 0 || cur?.r === want) return; const r = want, id = ++making, c = ctx, ok = () => id === making && ctx === c && set.bgm; let w = songs.get(r);
  if (!w) { const x = await compose(r, ok); if (!x || !ok()) return; w = buffer(x); songs.set(r, w); for (const k of songs.keys()) if (songs.size > 2 && k !== r) songs.delete(k); }
  const t = c.currentTime; if (cur) { cur.g.gain.cancelScheduledValues(t); cur.g.gain.setTargetAtTime(0, t, .3); const o = cur; o.s.stop(t + 1.6); o.s.onended = () => o.g.disconnect(); }
  const s = c.createBufferSource(), g = c.createGain(); s.buffer = w; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + 1); s.connect(g); g.connect(bgG); s.start(); cur = { r, s, g };
}
return { boot, touch, remake, volume, hush, se, bgm, _test: { compose, SE, SONG, band, rate: v => { sr = v; } } };
});
