// 音はすべてその場で合成する。曲は地域ごとに1本、先に計算して波形にしてから流すので再生中の負担は小さい。
let ctx = null, out = null, seG = null, bgG = null, tone = null, cur = null, want = -1, set = { bgm: true, se: true, vb: 6, vs: 7 }, last = 0, lastN = '';
const SR = 32000, songs = new Map(), fx = {};
const F = m => 440 * Math.pow(2, (m - 69) / 12);

// ---- 音色 ----
let nb = null, nbR = 0; function noise(c) { if (nb && nbR === c.sampleRate) return nb; const b = c.createBuffer(1, c.sampleRate, c.sampleRate), d = b.getChannelData(0); let s = 12345; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; d[i] = s / 0x3fffffff - 1; } nbR = c.sampleRate; return nb = b; }
const curves = {}; const shape = k => curves[k] || (curves[k] = Float32Array.from({ length: 513 }, (_, i) => Math.tanh((i / 256 - 1) * k) / Math.tanh(k)));
function kit(c, dst) {
  const env = (t, a, peak, d, to = dst) => { const g = c.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); g.connect(to); return g; };
  const osc = (type, f, t, len, to, det = 0) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(Math.min(f, 15800), t); o.detune.value = det; o.connect(to); o.start(t); o.stop(t + len); return o; };
  const filt = (type, f, q, to) => { const b = c.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; b.connect(to); return b; };
  const dist = (k, to) => { const w = c.createWaveShaper(); w.curve = shape(k); w.connect(to); return w; };
  const nz = (t, len, to, rate = 1) => { const s = c.createBufferSource(); s.buffer = noise(c); s.loop = true; s.playbackRate.value = rate; s.connect(to); s.start(t, (t * 7.3) % .9); s.stop(t + len); return s; };
  return {
    env, osc, filt, dist, nz,
    // 太鼓。胴の沈みこみと皮の打音
    drum(t, f, v, d = .42, snap = .5) { const e = env(t, .002, v, d, dist(2.2, dst)), o = osc('sine', f * 2.7, t, d + .05, e); o.frequency.exponentialRampToValueAtTime(f, t + .055); o.frequency.exponentialRampToValueAtTime(f * .86, t + d); if (snap) nz(t, .05, filt('bandpass', f * 14, .8, env(t, .001, v * snap, .035))); },
    // 金属。倍音がそろわない鳴り
    metal(t, f, v, d = .16, hp = 1800) { const e = env(t, .001, v, d, filt('highpass', hp, .6, dst)); for (const r of [1, 1.483, 1.932, 2.546, 2.89, 3.77]) osc('square', f * r, t, d + .05, e); },
    clank(t, f, v, d = .5) { for (const [r, g, k] of [[1, 1, 1], [2.756, .6, .6], [5.404, .4, .35], [8.93, .22, .2]]) osc('sine', f * r, t, d * k + .05, env(t, .001, v * g, d * k)); nz(t, .02, filt('highpass', 4000, .5, env(t, .001, v * .5, .015))); },
    hat(t, v, d = .04) { nz(t, d + .02, filt('highpass', 7000, .7, env(t, .001, v, d)), 1.7); },
    snare(t, v, d = .17) { nz(t, d + .05, filt('bandpass', 1900, .55, env(t, .001, v, d))); osc('triangle', 185, t, .12, env(t, .001, v * .7, .08)).frequency.exponentialRampToValueAtTime(120, t + .08); },
    // 歪んだ低音
    bass(t, m, len, v, cut = 700, k = 5) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .008); g.gain.setValueAtTime(v * .85, t + len * .65); g.gain.linearRampToValueAtTime(.0001, t + len); g.connect(dst); const lp = filt('lowpass', cut, 3.5, g); lp.frequency.setValueAtTime(cut * 2.4, t); lp.frequency.exponentialRampToValueAtTime(cut * .55, t + len); const w = dist(k, lp), mx = c.createGain(); mx.gain.value = .5; mx.connect(w); osc('sawtooth', F(m), t, len, mx, -6); osc('square', F(m), t, len, mx, 7); osc('sine', F(m - 12 < 24 ? m : m - 12), t, len, g).detune.value = 0; },
    drone(t, m, len, v, cut = 340) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + len * .3); g.gain.linearRampToValueAtTime(v * .8, t + len * .75); g.gain.linearRampToValueAtTime(.0001, t + len); g.connect(dst); const lp = filt('lowpass', cut, 1.2, g); for (const d of [-9, 0, 8]) osc('sawtooth', F(m), t, len, lp, d); osc('sawtooth', F(m + 7), t, len, lp, 4); },
    pluck(t, m, v, d = .9, bright = 2600) { const lp = filt('lowpass', bright, .8, env(t, .002, v, d)); lp.frequency.setValueAtTime(bright, t); lp.frequency.exponentialRampToValueAtTime(260, t + d * .7); osc('sawtooth', F(m), t, d + .05, lp); osc('triangle', F(m) * 2.003, t, d + .05, lp); },
    bell(t, m, v, d = 1.8) { for (const [r, g, k] of [[1, 1, 1], [2.01, .5, .7], [2.74, .45, .5], [5.2, .2, .22]]) osc('sine', F(m) * r, t, d * k + .05, env(t, .002, v * g, d * k)); },
    horn(t, m, len, v, cut = 900) { const g = c.createGain(); g.gain.setValueAtTime(.0001, t); g.gain.linearRampToValueAtTime(v, t + .07); g.gain.setValueAtTime(v * .8, t + len * .7); g.gain.linearRampToValueAtTime(.0001, t + len); g.connect(dst); const lp = filt('lowpass', cut, 1.6, g); lp.frequency.setValueAtTime(cut * .4, t); lp.frequency.linearRampToValueAtTime(cut, t + .12); for (const d of [-7, 6]) osc('sawtooth', F(m), t, len, lp, d); },
    chip(t, m, len, v) { osc('square', F(m), t, len, env(t, .002, v, len * .9)); },
    air(t, len, f, v, q = 3) { const b = filt('bandpass', f, q, env(t, len * .45, v, len * .5)); b.frequency.setValueAtTime(f * .7, t); b.frequency.linearRampToValueAtTime(f * 1.4, t + len * .5); b.frequency.linearRampToValueAtTime(f * .8, t + len); nz(t, len, b); },
  };
}

// ---- 曲。譜は1文字=1拍を割った1つぶん。k太鼓 s小太鼓 m金属 b低音(数字と文字=音階の段) l旋律 ----
const SC = { 短: [0, 2, 3, 5, 7, 8, 10], 都: [0, 1, 5, 7, 8], 陰: [0, 2, 3, 7, 8], 中東: [0, 1, 4, 5, 7, 8, 10], 全: [0, 2, 4, 6, 8, 10], 長: [0, 2, 4, 5, 7, 9, 11], 半: [0, 1, 3, 6, 7, 9, 10], 民: [0, 2, 3, 6, 7, 8, 11] };
const SONG = [
  { bpm: 92, root: 33, sc: '短', st: 16, k: ['x.....x.x.......', 'x.....x.x..x....'], s: ['....x.......x..g', '....x.......x.gg'], m: ['..h...h...h...h.', '..h...h...h.h.h.'], b: ['0..0....3..2....', '0..0....5..4.3..'], l: ['7......4........', '........5..3....', '................', '6...5...4.......'], v: 'pluck', o: 24, dr: 1 },
  { bpm: 108, root: 28, sc: '半', st: 16, k: ['x..x..x.x..x..x.', 'x..x..x.x.x.x.x.'], s: ['....x.......x...', '....x.......x.xx'], m: ['c...h.c...h.c.h.', 'c.h.h.c.c.h.c.hh'], b: ['0.00.0.10.00.3.1', '0.00.0.10.30.4.3'], l: ['................', '7...............', '................', '........6.......'], v: 'horn', o: 24, dr: .6 },
  { bpm: 76, root: 31, sc: '陰', st: 16, k: ['X.......x..x....', 'X...x...x..x.xxx'], s: ['......t.......t.', '......t...t.t.tt'], m: ['................', '............c...'], b: ['0.......0...1...', '0.......3...2...'], l: ['5.....6.7.......', '8..7..6.5.......', '....3.4.5.......', '6.5.3...........'], v: 'pluck', o: 36, dr: 1 },
  { bpm: 88, root: 35, sc: '短', st: 12, k: ['x.....x..x..', 'x.....x..x.x'], s: ['...x.....x..', '...x.....x.x'], m: ['h.hh.hh.hh.h', 'h.hh.hh.hhch'], b: ['0..0.02..4..', '0..0.05..3..'], l: ['7...4.......', '......8..7..', '............', '9..8..6.....'], v: 'bell', o: 36, dr: .8 },
  { bpm: 116, root: 29, sc: '短', st: 16, k: ['x...x...x...x...', 'x...x...x...x.x.'], s: ['....x.......x...', '....x..g....x..g'], m: ['..h...h...h...h.', '..h...h...h..hh.'], b: ['0.0.0.00.0.0.3.2', '0.0.0.00.0.5.4.3'], l: ['4.....3.........', '................', '7.....6...4.....', '................'], v: 'chip', o: 36, dr: .7 },
  { bpm: 70, root: 30, sc: '都', st: 16, k: ['X.........x.....', 'X.....x...x..x..'], s: ['........t.......', '........t...t...'], m: ['....h.......h...', 'c...h.......h...'], b: ['0.......0..1....', '0.......3...2...'], l: ['7...8.......6...', '........5.......', '9...8...7.......', '................'], v: 'bell', o: 36, dr: 1.2, air: 1 },
  { bpm: 100, root: 32, sc: '中東', st: 16, k: ['x..x....x..x..x.', 'x..x..x.x..x..xx'], s: ['..t..tt...t..t..', '..t..tt...t..ttt'], m: ['c...............', '........c.......'], b: ['0..0..1.0..0..2.', '0..0..1.3..2..1.'], l: ['7.8.7.6.5.......', '........9..8.7..', '5.6.5.4.........', '................'], v: 'horn', o: 36, dr: .9 },
  { bpm: 124, root: 34, sc: '長', st: 12, k: ['x..x..x..x..', 'x..x..x..xxx'], s: ['...g.g...g.g', 'ggggggg.gggg'], m: ['............', 'c...........'], b: ['0..0..5..5..', '3..3..4..4..'], l: ['7..9..8.....', '............', '9..8..7..4..', '............'], v: 'chip', o: 36, dr: .5 },
  { bpm: 104, root: 28, sc: '短', st: 16, k: ['x.x.x.x.x.x.x.x.', 'x.x.x.x.x.x.xxx.'], s: ['.g.g.g.g.g.g.g.g', '.g.g.g.g.g.gxg.x'], m: ['c...h...c...h...', 'c...h...c.h.c.h.'], b: ['0.......0...2...', '0.......5...4...'], l: ['................', '4...............', '................', '7.....6.........'], v: 'horn', o: 24, dr: 1, air: 1 },
  { bpm: 84, root: 26, sc: '全', st: 14, k: ['x...x...x..x..', 'x...x...x..x.x'], s: ['......x.......', '......x....x..'], m: ['c..c..c.c..c..', 'c..c..c.c..c.c'], b: ['0...0...1..0..', '0...0...2..3..'], l: ['5.............', '........6.....', '..............', '7......5......'], v: 'bell', o: 24, dr: 1 },
  { bpm: 80, root: 27, sc: '半', st: 16, k: ['x.........x.....', 'x.....x...x.....'], s: ['........s.......', '........s.....g.'], m: ['..h..h..h..h..h.', '..h..h..h..h.hhh'], b: ['0.....0.......1.', '0.....0...3.....'], l: ['8...............', '....7...........', '................', '..........6.....'], v: 'bell', o: 36, dr: 1.3, air: 1 },
  { bpm: 96, root: 25, sc: '民', st: 16, k: ['X..x..X.x..x.xx.', 'X..x..X.x.xxxxxx'], s: ['....x.......x...', '....x..x....x.xx'], m: ['c.......c.......', 'c...c...c...c.c.'], b: ['0..0..1.0..0..3.', '0..0..1.4..3..1.'], l: ['4.......3.......', '................', '6.......4...3...', '................'], v: 'horn', o: 24, dr: 1.2 },
];
// 裏の曲。表の譜を逆から読み、低く、遅く、音階を暗いほうへずらす
const DARK = { 短: '半', 都: '陰', 陰: '都', 中東: '民', 全: '半', 長: '短', 半: '全', 民: '中東' }, turn = l => l.map(s => [...s].reverse().join('')).reverse();
const song = r => { if (r < 12) return SONG[r]; const q = SONG[r - 12]; return { ...q, bpm: q.bpm - 8, root: q.root - 2, sc: DARK[q.sc], k: q.k.slice().reverse(), s: turn(q.s), m: turn(q.m), b: q.b.slice().reverse(), l: turn(q.l), v: { pluck: 'bell', bell: 'horn', horn: 'pluck', chip: 'horn' }[q.v], dr: q.dr * 1.3 }; };
// 2小節ずつ計算して重ねる。1度に全部並べると計算が長さの2乗で増えるため
async function compose(r) {
  const bar = 60 / song(r).bpm / 4 * song(r).st, N = Math.round(bar * 16 * SR), o = ctx.createBuffer(2, N, SR), Y = [o.getChannelData(0), o.getChannelData(1)];
  for (let g = 0; g < 8; g++) { const a = await part(r, g), at = Math.round(bar * 2 * g * SR); for (let h = 0; h < 2; h++) { const x = a.getChannelData(h), y = Y[h]; for (let i = 0, j = at; i < x.length; i++, j++) { if (j >= N) j -= N; y[j] += x[i]; } } }
  let pk = 0; const rest = () => new Promise(r => setTimeout(r, 4)), B = 60000; // 画面を止めないように刻んで処理する
  for (const y of Y) for (let k = 0; k < N; k += B) { for (let i = k, e = Math.min(N, k + B); i < e; i++) { const x = y[i] * 1.5, x2 = x * x, z = y[i] = x > 3 ? 1 : x < -3 ? -1 : x * (27 + x2) / (27 + 9 * x2); if (z > pk) pk = z; else if (-z > pk) pk = -z; } await rest(); }
  const v = .8 / Math.max(.05, pk); for (const y of Y) for (let k = 0; k < N; k += B * 4) { for (let i = k, e = Math.min(N, k + B * 4); i < e; i++) y[i] *= v; await rest(); } return o;
}
let room = null;
async function part(r, g) {
  const q = song(r), st = 60 / q.bpm / 4, bar = st * q.st, c = new OfflineAudioContext(2, Math.round((bar * 2 + 2.5) * SR), SR);
  const mix = c.createGain(); mix.gain.value = .5; const eq = (t, f, g) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; b.gain.value = g; b.Q.value = .7; return b; }, e1 = eq('highpass', 40, 0), e2 = eq('lowshelf', 130, -9), e3 = eq('peaking', 850, 6), e4 = eq('highshelf', 4500, 3); mix.connect(e1); e1.connect(e2); e2.connect(e3); e3.connect(e4); e4.connect(c.destination); // 小さなスピーカーでも低音の輪郭が聞こえるように中域を持ち上げる
  const ir = room || (room = c.createBuffer(2, SR * 1.8, SR)); if (!room.ok) for (let h = 0; h < 2; h++) { const d = ir.getChannelData(h); let s = 77 + h * 991, p = 0; for (let i = 0; i < d.length; i++) { s = (s * 1103515245 + 12345) & 0x7fffffff; const w = s / 0x3fffffff - 1; p += (w - p) * .35; d[i] = p * Math.pow(1 - i / d.length, 3.2); } }
  room.ok = true; const rev = c.createConvolver(); rev.buffer = ir; const rg = c.createGain(); rg.gain.value = .55; rev.connect(rg); rg.connect(mix); const wet = c.createGain(); wet.gain.value = 1; wet.connect(mix); const send = c.createGain(); send.gain.value = .8; wet.connect(send); send.connect(rev); const pan = p => { const n = c.createStereoPanner(); n.pan.value = p; n.connect(wet); return n; };
  const D = kit(c, mix), W = kit(c, wet), L = kit(c, pan(-.45)), Rr = kit(c, pan(.45)), sc = SC[q.sc], deg = n => sc[n % sc.length] + 12 * Math.floor(n / sc.length);
  for (let b = g * 2; b < g * 2 + 2; b++) {
    const v = b % 4 === 3 ? 1 : 0, half = b >= 4, thin = b >= 8 && b < 11, top = b >= 12, T = (b - g * 2) * bar; if (b % 2 === 0) W.drone(T, q.root + 12, bar * 2.05, .085 * q.dr, half ? 420 : 300);
    if (q.air && b % 4 === 1) W.air(T, bar * 2, 620, .12);
    for (let i = 0; i < q.st; i++) {
      const t = T + i * st + (i % 2 ? st * .06 : 0), k = q.k[v][i], s = q.s[v][i], m = q.m[v][i], bs = q.b[v][i], l = q.l[(b + (half ? 2 : 0)) % 4][i];
      if (k === 'x') D.drum(t, 52, .95); else if (k === 'X') { D.drum(t, 41, 1.1, .8, .7); W.drum(t, 60, .3, .5, .4); }
      if (thin && s !== 't') { /* 間引く所 */ } else if (s === 'x') { D.snare(t, .5); W.snare(t, .16); } else if (s === 'g') D.snare(t, .14, .07); else if (s === 't') W.drum(t, 118 + i % 5 * 9, .42, .22, .8); else if (s === 's') W.metal(t, 310, .06, .9, 500);
      if (m === 'h' && thin && i % 4) { /* 間引く所 */ } else if (m === 'h') (i % 4 ? Rr : L).hat(t, .11 + (i % 3) * .02); else if (m === 'c') (b % 2 ? L : Rr).clank(t, 296 + r * 23, .13, .55);
      if (bs !== '.' && !(thin && i > 0)) { let e = 1; while (i + e < q.st && q.b[v][i + e] === '.' && e < 6) e++; D.bass(t, q.root + deg(+bs), st * e * .92, .42, r % 12 === 5 || r % 12 === 10 ? 420 : 640, r % 12 === 1 || r % 12 === 11 ? 9 : 5); }
      if (l !== '.' && (half || b % 4 > 1) && !thin) { const n = q.root + q.o + deg(+l) + (top && q.v !== 'horn' && b % 2 ? 12 : 0); if (q.v === 'pluck') Rr.pluck(t, n, .2, 1.1); else if (q.v === 'bell') Rr.bell(t, n, .085, 2.2); else if (q.v === 'horn') { L.horn(t, n, st * 5, .1); Rr.horn(t + .012, n - 12, st * 5, .1, 600); } else W.chip(t, n, st * 1.6, .06); }
    }
  }
  if (g === 0) W.metal(0, 420, .035, 1.6, 2600); if (g === 2) W.metal(0, 380, .03, 1.4, 2600); if (g === 6) W.metal(0, 420, .04, 1.8, 2200); if (g === 5) { D.drum(bar * 1.5, 62, .8, .3, .6); D.drum(bar * 1.75, 74, .9, .3, .6); }
  return c.startRendering();
}

// ---- 効果音。[長さ, 大きさ, 作り方] ----
const SE = {
  tap: [.09, .28, k => { k.clank(0, 820, .5, .05); k.drum(0, 190, .5, .05, .3); }], back: [.12, .28, k => { k.clank(0, 520, .5, .07); k.drum(0, 130, .5, .07, .3); }], no: [.2, .3, k => { k.bass(0, 38, .08, .5, 500); k.bass(.09, 37, .09, .5, 500); }],
  depart: [1.1, .8, k => { k.drum(0, 48, 1, .5); k.drum(.16, 48, .8, .4); k.drum(.32, 40, 1.1, .7, .8); k.metal(.32, 300, .1, .7); k.horn(.32, 45, .6, .2, 900); k.horn(.32, 52, .6, .16, 900); }], meet: [.4, .45, k => { k.drum(0, 62, .9, .26); k.metal(.02, 260, .06, .2); }], boss: [1.4, .85, k => { k.drum(0, 38, 1.2, 1, .9); k.horn(.05, 34, 1.1, .3, 700); k.horn(.05, 40, 1.1, .2, 700); k.metal(0, 190, .08, 1.1, 700); }],
  hit: [.16, .5, k => { k.drum(0, 105, .9, .11, 1); k.nz(0, .06, k.filt('bandpass', 1300, .9, k.env(0, .001, .6, .05))); }], crit: [.42, .8, k => { k.drum(0, 62, 1.1, .3, 1); k.metal(0, 410, .16, .26, 1500); k.nz(0, .12, k.filt('bandpass', 2300, .6, k.env(0, .001, .8, .1))); }], slash: [.24, .52, k => { const b = k.filt('bandpass', 3600, 1.4, k.env(0, .012, 1, .16)); b.frequency.setValueAtTime(5200, 0); b.frequency.exponentialRampToValueAtTime(900, .18); k.nz(0, .22, b); k.drum(.05, 120, .6, .1, .6); }],
  zap: [.24, .4, k => { const o = k.osc('sawtooth', 640, 0, .2, k.filt('bandpass', 1400, 2, k.env(0, .002, .7, .17))); o.frequency.exponentialRampToValueAtTime(110, .17); k.drum(.02, 90, .6, .12, .5); }], fire: [.5, .55, k => { const b = k.filt('lowpass', 900, 1, k.env(0, .05, 1.1, .4)); b.frequency.setValueAtTime(400, 0); b.frequency.linearRampToValueAtTime(2200, .12); b.frequency.exponentialRampToValueAtTime(240, .45); k.nz(0, .48, b, .7); k.drum(.03, 58, .8, .3, .4); }], water: [.45, .5, k => { for (let i = 0; i < 6; i++) { const o = k.osc('sine', 340 + i * 90, i * .035, .12, k.env(i * .035, .004, .4, .09)); o.frequency.exponentialRampToValueAtTime(760 + i * 130, i * .035 + .09); } k.nz(0, .4, k.filt('bandpass', 760, .8, k.env(0, .03, .6, .32))); }], wind: [.5, .5, k => { k.air(0, .48, 1500, 1.3, 2.2); k.air(.05, .4, 2900, .6, 4); }], light: [.6, .42, k => { k.bell(0, 81, .5, .5); k.bell(.05, 88, .4, .5); k.nz(0, .1, k.filt('highpass', 6000, .7, k.env(0, .001, .2, .08))); }], dark: [.6, .6, k => { k.bass(0, 31, .5, .6, 420, 9); const o = k.osc('sawtooth', 210, 0, .5, k.filt('lowpass', 800, 5, k.env(0, .03, .4, .42))); o.frequency.exponentialRampToValueAtTime(62, .45); }],
  miss: [.2, .28, k => k.air(0, .18, 2400, 1, 1.6)], ail: [.3, .36, k => { k.chip(0, 58, .08, .3); k.chip(.08, 57, .08, .3); k.chip(.16, 52, .1, .3); }], heal: [.5, .34, k => { k.bell(0, 72, .4, .4); k.bell(.08, 76, .4, .4); k.bell(.16, 79, .4, .3); }], revive: [.8, .5, k => { [60, 67, 72, 76].forEach((m, i) => k.bell(i * .09, m, .45, .45)); k.drum(.3, 55, .6, .4, .2); }], buff: [.35, .36, k => { k.horn(0, 55, .16, .4, 1300); k.horn(.12, 62, .2, .4, 1500); }], dot: [.2, .32, k => { k.drum(0, 80, .7, .12, .2); k.nz(0, .15, k.filt('bandpass', 500, 3, k.env(0, .01, .7, .12))); }],
  kill: [.5, .7, k => { k.drum(0, 50, 1.1, .4, 1); k.clank(.02, 230, .4, .4); k.nz(0, .2, k.filt('lowpass', 1500, .7, k.env(0, .002, .7, .18))); }], down: [.8, .75, k => { k.drum(0, 44, 1.1, .6, .5); k.horn(.02, 41, .3, .3, 700); k.horn(.26, 38, .45, .3, 550); }], win: [.9, .55, k => { k.drum(0, 56, .9, .3); k.horn(0, 57, .2, .3, 1300); k.horn(.16, 60, .2, .3, 1300); k.horn(.32, 64, .5, .3, 1500); k.drum(.32, 50, 1, .4); }], lose: [1.4, .7, k => { k.horn(0, 50, .4, .3, 800); k.horn(.34, 46, .4, .3, 700); k.horn(.7, 41, .65, .35, 500); k.drum(.7, 36, 1.1, .7, .3); }],
  gather: [.3, .4, k => { k.drum(0, 150, .5, .07, 1); k.drum(.12, 170, .5, .07, 1); k.clank(.12, 640, .3, .12); }], chest: [.6, .5, k => { k.nz(0, .3, k.filt('bandpass', 420, 6, k.env(0, .12, .9, .16)), .6); k.clank(.28, 480, .5, .28); k.drum(.28, 100, .7, .14, .6); }], rare: [1.1, .55, k => { [69, 74, 78, 81].forEach((m, i) => k.pluck(i * .08, m, .5, .6, 4200)); k.bell(.34, 86, .4, .7); }], level: [.7, .45, k => { [64, 69, 73].forEach((m, i) => k.horn(i * .1, m, i === 2 ? .4 : .13, .3, 1900)); k.drum(.2, 70, .7, .24); }], fanfare: [1.6, .75, k => { [[57, 0, .16], [57, .18, .1], [57, .3, .1], [64, .42, .3], [62, .74, .14], [69, .9, .6]].forEach(([m, t, l]) => { k.horn(t, m, l + .06, .3, 1700); k.horn(t, m - 12, l + .06, .25, 900); }); k.drum(0, 52, 1, .3); k.drum(.42, 52, 1, .3); k.drum(.9, 42, 1.2, .6, .8); k.metal(.9, 330, .09, .6); }],
  equip: [.25, .4, k => { k.clank(0, 700, .5, .12); k.clank(.07, 940, .4, .14); k.drum(0, 140, .5, .07, .8); }], open: [.6, .5, k => { k.drum(0, 76, .8, .2, .6); k.bell(.04, 69, .5, .5); k.bell(.1, 76, .35, .4); }], hire: [.7, .6, k => { k.drum(0, 88, 1, .16, 1); k.nz(0, .05, k.filt('lowpass', 2600, .7, k.env(0, .001, .8, .04))); k.horn(.16, 52, .16, .28, 1200); k.horn(.3, 59, .3, .28, 1400); }], craft: [.9, .6, k => { for (const t of [0, .2, .4]) { k.clank(t, t === .4 ? 610 : 520, .6, t === .4 ? .42 : .14); k.drum(t, 92, .7, .1, .8); } }], coin: [.35, .4, k => { k.clank(0, 1500, .4, .16); k.clank(.06, 1900, .4, .2); }], paper: [.3, .4, k => { k.nz(0, .24, k.filt('bandpass', 3100, .8, k.env(0, .05, 1, .16)), 1.4); k.drum(.16, 130, .5, .07, .8); }], back2: [.8, .5, k => { k.drum(0, 60, .9, .3); k.horn(0, 55, .16, .3, 1300); k.horn(.14, 62, .4, .3, 1500); }],
};
async function render(n) { const [len, vol, f] = SE[n], c = new OfflineAudioContext(1, Math.ceil(len * SR), SR); f(kit(c, c.destination)); const b = await c.startRendering(), d = b.getChannelData(0); let p = 0; for (const v of d) p = Math.max(p, Math.abs(v)); const g = vol / Math.max(.02, p), e = Math.min(d.length, 400); for (let i = 0; i < d.length; i++) d[i] *= g * (i > d.length - e ? (d.length - i) / e : 1); return b; }

// ---- 再生 ----
export async function boot(s) {
  set = s; if (ctx) return; try { if (navigator.audioSession) navigator.audioSession.type = 'ambient'; } catch { /* 対応していない端末 */ }
  if (!wire()) return;
  document.addEventListener('touchend', revive, { passive: true }); for (const n of Object.keys(SE)) { fx[n] = await render(n); if (n === 'depart') se('depart'); } if (want >= 0) swap();
}
function wire() {
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; ctx = new AC({ latencyHint: 'balanced' }); out = ctx.createDynamicsCompressor(); out.threshold.value = -8; out.ratio.value = 6; out.connect(ctx.destination); seG = ctx.createGain(); bgG = ctx.createGain(); tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 5200; tone.Q.value = .5; bgG.connect(tone); tone.connect(out); seG.connect(out); level(); ctx.resume?.(); return true;
}
// 裏から戻った後に音が止まったままになる端末がある。触れた時に再開し、だめなら作り直す
let tried = 0;
function revive() { if (document.hidden || (!set.bgm && !set.se)) return; if (ctx.state === 'running') { tried = 0; return; } if (tried++ < 2) { level(); return; } tried = 0; try { ctx.close(); } catch { /* すでに閉じている */ } cur = null; if (wire() && want >= 0) swap(); }
function level() { if (!ctx) return; seG.gain.value = set.se ? Math.pow(set.vs / 10, 1.4) * .95 : 0; bgG.gain.value = set.bgm ? Math.pow(set.vb / 10, 1.4) * .75 : 0; if (set.bgm || set.se) ctx.resume?.(); else ctx.suspend?.(); }
export function volume(s) { const b = set.bgm; set = s; level(); if (s.bgm && !cur && want >= 0) swap(); if (!s.bgm && cur) { cur.s.stop(); cur = null; } }
export function hush(on) { if (!ctx) return; if (on) ctx.suspend?.(); else level(); }
export function se(n, soft) { if (!ctx || !set.se || !fx[n] || ctx.state !== 'running') return; const t = ctx.currentTime; if (soft && t - last < .06 && n === lastN) return; last = t; lastN = n; const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = fx[n]; g.gain.value = soft ? .7 : 1; if (soft) s.playbackRate.value = .96 + Math.random() * .08; s.connect(g); g.connect(seG); s.start(); }
export function bgm(r) { if (r === want) return; want = r; if (ctx && fx.back2) swap(); }
export function heat(on) { if (tone) tone.frequency.setTargetAtTime(on ? 14000 : 5200, ctx.currentTime, .3); }
let making = false; async function swap() {
  if (making || !set.bgm) return; making = true; try { while (!cur || cur.r !== want) { const r = want; let b = songs.get(r); if (!b) { b = await compose(r); songs.set(r, b); if (songs.size > 2) for (const k of songs.keys()) if (k !== r && k !== cur?.r) { songs.delete(k); break; } } if (r !== want) continue; if (!set.bgm) break; const t = ctx.currentTime; if (cur) { cur.g.gain.setTargetAtTime(0, t, .25); cur.s.stop(t + 1.2); } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .8); s.connect(g); g.connect(bgG); s.start(); cur = { r, s, g }; } } finally { making = false; }
}
export const _test = { compose, render, SE, SONG, use: c => { ctx = c; } };
