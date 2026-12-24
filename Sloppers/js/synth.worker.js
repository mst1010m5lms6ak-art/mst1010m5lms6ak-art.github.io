'use strict';
/* ===== 音の合成。曲も効果音もここで波形にしてから渡し、再生側は流すだけにする =====
   {id, kind:'bgm'|'se', rate, cfg} を受け取り {id, L, R} を返す。別スレッドが使えない環境では audio.js が同じ関数を少しずつ動かす */
(() => {
  const TS = 4096, SIN = new Float32Array(TS + 1); for (let i = 0; i <= TS; i++) SIN[i] = Math.sin(i / TS * Math.PI * 2);
  const sn = p => SIN[((p - Math.floor(p)) * TS) | 0], hz = n => 440 * Math.pow(2, (n - 69) / 12);
  const rng = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;

  /* ---------- 楽器 ----------
     伸びる音: 倍音の強さから1周期の波を作り、明るい波と暗い波を混ぜて動かす */
  const cyc = new Map();
  const cycle = (id, fn, f, rate) => { const K = Math.max(1, Math.min(40, Math.floor(rate * .42 / f))), key = id + K; let t = cyc.get(key); if (t) return t; t = new Float32Array(1025); let m = 0; for (let k = 1; k <= K; k++) { const a = fn(k, f); if (a) for (let i = 0; i < 1024; i++) t[i] += a * SIN[(i * k * 4) & 4095]; } for (const v of t) m = Math.max(m, Math.abs(v)); for (let i = 0; i < 1024; i++) t[i] /= m || 1; t[1024] = t[0]; cyc.set(key, t); return t; };
  const fm = (f, c, w) => 1 / (1 + Math.pow((f - c) / w, 2));
  const TAB = {
    str: { a: k => 1 / k, b: k => 1 / (k * k), at: .09, br: .55, rel: .28, det: [-.0035, .0002, .0038], vib: .0035, vr: 5.4, v: .5 }, strs: { a: k => 1 / k, b: k => 1 / Math.pow(k, 1.5), at: .012, br: .55, rel: .09, det: [-.0028, .003], vib: 0, vr: 5, dec: 2.2, v: .5 },
    br: { a: k => k < 13 ? 1 / Math.pow(k, .8) : 0, b: k => 1 / Math.pow(k, 2), at: .028, br: .7, bd: 3, rel: .11, det: [0, .0025], vib: .003, vr: 5.2, v: .5 }, tuba: { a: k => 1 / Math.pow(k, .8), b: k => 1 / Math.pow(k, 1.6), at: .02, br: .5, rel: .07, det: [0], vib: 0, vr: 5, dec: 2, v: .85 },
    sax: { a: k => (k % 2 ? 1 : .75) / Math.pow(k, 1.1), b: k => 1 / Math.pow(k, 1.9), at: .02, br: .5, rel: .09, det: [0], vib: .006, vr: 5.3, ns: .035, v: .55 }, clar: { a: k => (k % 2 ? 1 : .12) / Math.pow(k, 1.1), b: k => (k % 2 ? 1 : .05) / Math.pow(k, 1.8), at: .025, br: .5, rel: .08, det: [0], vib: .003, vr: 5, ns: .015, v: .62 },
    flute: { a: k => [0, 1, .42, .16, .07, .03][k] || 0, b: k => [0, 1, .2, .05][k] || 0, at: .045, br: .6, rel: .11, det: [0], vib: .006, vr: 5.1, ns: .07, v: .72 }, shaku: { a: k => [0, 1, .5, .3, .1, .08][k] || 0, b: k => [0, 1, .24, .1][k] || 0, at: .035, br: .7, rel: .14, det: [0], vib: .011, vr: 4.8, ns: .13, sc: -.05, v: .72 },
    acc: { a: k => 1 / Math.pow(k, 1.2), b: k => 1 / Math.pow(k, 1.9), at: .022, br: .5, rel: .07, det: [-.0045, .0045], vib: 0, vr: 5, v: .46 }, org: { a: k => [0, 1, .7, .3, .5, 0, .2, 0, .3][k] || 0, b: k => [0, 1, .5, .1, .2][k] || 0, at: .03, br: .6, rel: .16, det: [-.001, .0014], vib: 0, vr: 5, v: .5 }, pipe: { a: k => [0, 1, .8, .3, .45, .1, .1, 0, .2][k] || 0, b: k => [0, 1, .5, .2, .2][k] || 0, at: .012, br: .7, rel: .05, det: [0, .003], vib: 0, vr: 6, ns: .03, v: .55 },
    cho: { a: (k, f) => (fm(k * f, 700, 160) + .7 * fm(k * f, 1150, 180) + .25 * fm(k * f, 2700, 300) + .16) / Math.sqrt(k), b: (k, f) => (fm(k * f, 500, 180) + .1) / k, at: .14, br: .7, rel: .36, det: [-.005, 0, .0055], vib: .004, vr: 4.9, v: .5 },
    sq: { a: k => Math.sin(k * Math.PI * .25) / k * 1.4, b: k => Math.sin(k * Math.PI * .25) / (k * k), at: .003, br: .9, rel: .04, det: [0], vib: 0, vr: 5, dec: 3, v: .34 }, eb: { a: k => 1 / Math.pow(k, .7), b: k => 1 / Math.pow(k, 1.7), at: .004, br: .9, bd: 6, rel: .05, det: [0], vib: 0, vr: 5, dec: 1.6, v: .95 },
    /* RPGの定番。指弾きと叩きの低音は倍音を多めにして小さいスピーカーでも聞こえるようにする */
    fb: { a: k => [0, 1, .8, .5, .3, .2, .13, .08][k] || 0, b: k => [0, 1, .42, .14, .05][k] || 0, at: .005, br: .85, bd: 3.5, rel: .07, det: [0], vib: 0, vr: 5, dec: 1, v: .9 }, sb: { a: k => k < 15 ? 1 / Math.pow(k, .8) : 0, b: k => [0, 1, .5, .2, .08][k] || 0, at: .003, br: 1, bd: 9, rel: .05, det: [0], vib: 0, vr: 5, dec: 1.8, v: .9 },
    ob: { a: k => [0, .7, 1, .72, .42, .26, .15, .08][k] || 0, b: k => [0, 1, .62, .24, .08][k] || 0, at: .03, br: .5, rel: .09, det: [0], vib: .005, vr: 5.3, v: .55 }, hn: { a: k => k < 9 ? 1 / Math.pow(k, 1.15) : 0, b: k => 1 / Math.pow(k, 2.3), at: .05, br: .5, bd: 2, rel: .18, det: [0, .002], vib: .002, vr: 4.8, v: .6 }, tp: { a: k => k < 11 ? 1 / Math.pow(k, .85) : 0, b: k => 1 / Math.pow(k, 2.1), at: .02, br: .6, bd: 2.6, rel: .1, det: [0, .0016], vib: .0035, vr: 5.4, v: .52 },
    pu: { a: k => k < 13 ? Math.sin(k * Math.PI * .25) / Math.pow(k, 1.25) : 0, b: k => k < 6 ? Math.sin(k * Math.PI * .25) / (k * k) : 0, at: .002, br: .8, bd: 5, rel: .05, det: [0], vib: 0, vr: 5, v: .5 }
  };
  const held = (d, f, dur, rate) => {
    const L = Math.floor((dur + d.rel) * rate), o = new Float32Array(L), A = cycle(d.a, d.a, f, rate), B = cycle(d.b, d.b, f, rate), D = dur * rate, R = d.rel * rate, at = Math.min(d.at, dur * .5) * rate, nd = d.det.length, ph = d.det.map((_, i) => i * .37), r = rng(77 + f | 0); let lp = 0, bp = 0;
    for (let i = 0; i < L; i++) {
      const s = i / rate; let e = i < at ? i / at : 1; if (d.dec) e *= Math.exp(-s * d.dec); if (i > D) { const q = 1 - (i - D) / R; e *= q * q; }
      const br = d.br * (d.bd ? .45 + .55 * Math.exp(-s * d.bd) : 1) * Math.min(1, i / (at * 1.6 + 1)), v = d.vib && s > .18 ? d.vib * Math.min(1, (s - .18) * 3) * sn(s * d.vr) : 0, bend = d.sc && s < .09 ? d.sc * (1 - s / .09) : 0; let w = 0;
      for (let j = 0; j < nd; j++) { let p = ph[j] + f * (1 + d.det[j] + v + bend) / rate; if (p >= 1) p -= 1; ph[j] = p; const x = p * 1024, n = x | 0, u = x - n; w += (B[n] + (B[n + 1] - B[n]) * u) * (1 - br) + (A[n] + (A[n + 1] - A[n]) * u) * br; }
      if (d.ns) { const z = r() * 2 - 1; lp += (z - lp) * .35; bp += (lp - bp) * .12; w += (lp - bp) * d.ns * 3 * (1 + 3 * Math.exp(-s * 24)); }
      o[i] = w / Math.sqrt(nd) * e * d.v;
    }
    return o;
  };
  /* 弾く弦: 短い雑音を弦の長さだけ回して減らす */
  const PLK = { gt: { b: .42, dec: .9962, s: .5, v: .8, ds: 1.6 }, harp: { b: .5, dec: .998, s: .35, v: .75, ds: 2.4 }, koto: { b: .85, dec: .9968, s: .5, v: .72, ds: 1.8, bend: .012 }, hpc: { b: 1, dec: .9965, s: .2, v: .5, ds: 1.3 }, ub: { b: .22, dec: .995, s: .5, v: 1.2, ds: 1.1 } };
  const pluck = (d, f, dur, rate) => {
    const T = Math.min(d.ds, dur + .5), L = Math.floor(T * rate), o = new Float32Array(L), P = rate / f - .5 * (d.s * 2), n = Math.max(2, Math.floor(P)), fr = P - n, B = new Float32Array(n + 2), r = rng(131 + f | 0); let lp = 0, mean = 0;
    for (let i = 0; i < n; i++) { lp += ((r() * 2 - 1) - lp) * d.b; B[i] = lp; mean += lp; } mean /= n; let mx = 0; for (let i = 0; i < n; i++) { B[i] -= mean; mx = Math.max(mx, Math.abs(B[i])); }
    let a = 0, y1 = 0, x1 = 0; const c = (1 - fr) / (1 + fr), dc = Math.pow(d.dec, Math.sqrt(220 / f)), D = (dur + .06) * rate, rl = .22 * rate;
    for (let i = 0; i < L; i++) { const x = B[a], q = (x * (1 - d.s) + x1 * d.s) * dc; x1 = x; const y = c * q + (B._x || 0) - c * y1; B._x = q; y1 = y; B[a] = y; if (++a >= n) a = 0; let e = 1; if (i > D) e = Math.max(0, 1 - (i - D) / rl); if (!e) break; o[i] = x / (mx || 1) * e * d.v * Math.min(1, i / 24); }
    for (let i = 0, k = Math.floor(.02 * rate); i < k; i++) o[L - 1 - i] *= i / k; return o;
  };
  /* 叩く物: 高さの違う響きを重ねる。[倍率, 強さ, 消える速さ] */
  const HIT = { mba: { p: [[1, 1, 5], [3.93, .28, 14], [9.2, .08, 30]], v: .9, ds: .9 }, xyl: { p: [[1, 1, 8], [3, .4, 16], [6.2, .14, 34]], v: .8, ds: .6 }, mbx: { p: [[1, 1, 2.6], [2.01, .22, 4], [5.4, .22, 9], [9.1, .06, 18]], v: .7, ds: 1.8 }, cel: { p: [[1, 1, 3], [2, .3, 5], [4.02, .24, 8], [7.1, .08, 16]], v: .7, ds: 1.6 }, pf: { p: [[1, 1, 2.6], [2, .5, 3.4], [3.01, .3, 4.6], [4.03, .16, 6.5], [5.05, .08, 9], [6.1, .05, 13]], v: .7, ds: 1.7 }, ep: { p: [[1, 1, 2], [2, .3, 3], [3, .12, 5], [14, .1, 26]], v: .7, ds: 1.8 } };
  const MAT = { wood: [[1, 1, 26], [2.57, .5, 40], [4.9, .24, 60]], metal: [[1, 1, 6], [1.51, .7, 8], [2.24, .6, 10], [2.98, .45, 12], [4.13, .4, 16], [5.4, .3, 22], [6.8, .2, 28]], blade: [[1, .8, 8], [1.72, .8, 10], [2.61, .7, 11], [3.83, .55, 15], [5.12, .4, 20]], glass: [[1, 1, 7], [2.32, .5, 10], [4.25, .34, 16], [6.63, .16, 24]], skin: [[1, 1, 8], [1.59, .5, 14], [2.14, .34, 18], [2.65, .2, 24]] };
  const modal = (P, f, v, T, rate, soft, drop) => { const L = Math.floor(T * rate), o = new Float32Array(L); for (const [m, a, dc] of P) { const g = f * m; if (g > rate * .45) continue; let ph = 0, e = a * v; const k = Math.exp(-dc / rate); for (let i = 0; i < L; i++) { ph += g * (drop ? 1 + .5 * Math.exp(-i / rate * 38) : 1) / rate; o[i] += sn(ph) * e; e *= k; if (e < 1e-4) break; } } const A = soft * rate, F = Math.min(L, .03 * rate); for (let i = 0; i < A && i < L; i++) o[i] *= i / A; for (let i = 0; i < F; i++) o[L - 1 - i] *= i / F; return o; };
  const inst = (k, n, dur, rate) => { const f = hz(n); if (TAB[k]) return held(TAB[k], f, dur, rate); if (PLK[k]) return pluck(PLK[k], f, dur, rate); const d = HIT[k]; return modal(d.p, f, d.v, Math.min(d.ds, Math.max(.35, dur + .6)), rate, .0015); };

  /* ---------- 打楽器 ---------- */
  const svf = (o, r, T0, d, v, type, f0, f1, Q, cv, rate) => { const a = Math.floor(T0 * rate), L = Math.min(o.length - a, Math.floor(d * rate)); let lo = 0, ba = 0; const q = 1 / Math.max(.5, Q), lr = Math.log(f1 / f0), fm = Math.sqrt(f0 * f1), G = Math.min(3.2, Math.sqrt(rate * .4 / (type === 'lp' ? fm : type === 'hp' ? rate * .4 : fm / Q))); v *= G; for (let i = 0; i < L; i++) { const p = i / L, f = 2 * Math.sin(Math.PI * Math.min(rate * .3, f0 * Math.exp(lr * p)) / rate / 2), x = r() * 2 - 1; let hi = 0; for (let z = 0; z < 2; z++) { lo += f * ba; hi = x - lo - q * ba; ba += f * hi; } const w = type === 'lp' ? lo : type === 'hp' ? hi : ba * q; o[a + i] += w * v * Math.min(1, i / (.0015 * rate)) * Math.pow(1 - p, cv); } };
  const slide = (o, T0, d, v, f0, f1, w, cv, rate) => { const a = Math.floor(T0 * rate), L = Math.min(o.length - a, Math.floor(d * rate)), lr = Math.log(f1 / f0); let ph = 0; for (let i = 0; i < L; i++) { const p = i / L; ph += f0 * Math.exp(lr * p) / rate; let x = sn(ph); if (w === 'tri') x = (x - sn(ph * 3) / 9 + sn(ph * 5) / 25) * .9; else if (w === 'saw') x = (x + sn(ph * 2) / 2 + sn(ph * 3) / 3 + sn(ph * 4) / 4 + sn(ph * 5) / 5) * .6; o[a + i] += x * v * Math.min(1, i / (.002 * rate)) * Math.pow(1 - p, cv); } };
  const mix = (o, s, T0, v, rate) => { const a = Math.floor(T0 * rate), L = Math.min(o.length - a, s.length); for (let i = 0; i < L; i++) o[a + i] += s[i] * v; };
  const DRUM = { k: [.24, (o, r, R) => { slide(o, 0, .22, 1, 128, 44, 'sin', 1.7, R); svf(o, r, 0, .012, .3, 'lp', 3000, 1500, .7, 2, R); }], s: [.26, (o, r, R) => { svf(o, r, 0, .22, .7, 'bp', 2100, 1500, .6, 1.8, R); slide(o, 0, .12, .7, 240, 165, 'sin', 2, R); }], m: [.34, (o, r, R) => { slide(o, 0, .32, 1, 210, 96, 'sin', 1.8, R); svf(o, r, 0, .05, .3, 'bp', 1300, 800, .8, 2, R); }], h: [.06, (o, r, R) => svf(o, r, 0, .05, .5, 'hp', 7000, 7000, .8, 3, R)], o: [.28, (o, r, R) => svf(o, r, 0, .26, .45, 'hp', 6500, 6000, .8, 2, R)], t: [.6, (o, r, R) => { mix(o, modal(MAT.skin, 88, 1, .58, R, .001, 1), 0, .7, R); mix(o, modal(MAT.wood, 410, 1, .1, R, .0005), 0, .28, R); svf(o, r, 0, .05, .4, 'bp', 900, 600, .7, 2, R); }], w: [.12, (o, r, R) => mix(o, modal(MAT.wood, 820, 1, .11, R, .0005), 0, .6, R)], c: [.18, (o, r, R) => { for (const t of [0, .011, .021]) svf(o, r, t, t > .02 ? .14 : .012, .7, 'bp', 1500, 1300, 1.2, 2, R); }], r: [.07, (o, r, R) => { mix(o, modal(MAT.wood, 1650, 1, .06, R, .0005), 0, .4, R); svf(o, r, 0, .03, .3, 'bp', 3500, 3000, 1, 2, R); }], b: [.09, (o, r, R) => svf(o, r, 0, .08, .4, 'bp', 6200, 5400, 1, 1.4, R)], j: [.16, (o, r, R) => { for (let i = 0; i < 4; i++) svf(o, r, i * .017, .06, .3, 'hp', 8000, 7600, 1, 2, R); mix(o, modal([[1, 1, 26], [1.37, .8, 30]], 5400, .16, .14, R, .001), 0, 1, R); }], a: [.7, (o, r, R) => { mix(o, modal(MAT.metal, 1060, .34, .68, R, .0005), 0, .8, R); svf(o, r, 0, .02, .4, 'bp', 4200, 3200, 1, 2, R); }], g: [1.2, (o, r, R) => mix(o, modal([[1, 1, 3], [2.7, .5, 4], [4.6, .3, 6]], 3100, .24, 1.15, R, .0005), 0, 1, R)], y: [1.6, (o, r, R) => { svf(o, r, 0, 1.5, .5, 'hp', 5200, 4200, .7, 2.6, R); mix(o, modal(MAT.metal, 420, .12, 1.4, R, .002), 0, 1, R); }] };
  const DV = { k: .4, s: .34, m: .42, h: .2, o: .16, t: .5, w: .22, c: .3, r: .24, b: .13, j: .2, a: .3, g: .16, y: .22 }, DP = { k: 0, s: .05, m: .2, h: .28, o: .28, t: -.12, w: -.36, c: .16, r: .2, b: .4, j: -.4, a: .3, g: -.45, y: .2 };

  /* ---------- 残響。4本のこだまを左右別に回す ---------- */
  function* reverb(send, L, R, rate, fb, wrap) {
    const N = send.length;
    for (const [out, off] of [[L, 0], [R, 23]]) {
      const C = [1557, 1617, 1491, 1422, 1277, 1356].map(n => ({ b: new Float32Array(Math.floor((n + off) * rate / 44100 * 1.35)), i: 0, l: 0 })), P = [225, 556, 441].map(n => ({ b: new Float32Array(Math.floor((n + off) * rate / 44100)), i: 0 })), pre = Math.floor(.018 * rate), st = wrap ? -Math.min(N, Math.floor(rate * 2.2)) : 0;
      for (let i = st; i < N; i++) { if (!(i & 32767)) yield; let j = i - pre; if (j < 0) j = wrap ? (j % N + N) % N : -1; const x = j < 0 ? 0 : send[j] * .18; let y = 0; for (let c = 0; c < 6; c++) { const K = C[c], v = K.b[K.i]; y += v; K.l = v * .68 + K.l * .32; K.b[K.i] = x + K.l * fb; if (++K.i >= K.b.length) K.i = 0; } for (let c = 0; c < 3; c++) { const K = P[c], v = K.b[K.i], z = v - y; K.b[K.i] = y + v * .5; y = z; if (++K.i >= K.b.length) K.i = 0; } if (i >= 0) out[i] += y; }
    }
  }
  /* こだま。拍に合わせて左右へ交互に返す。昔のゲーム機らしい奥行きはこれで出す */
  function* echo(send, L, R, rate, sec) { const N = send.length, n = Math.max(1, Math.round(sec * rate)), A = new Float32Array(n), B = new Float32Array(n); let la = 0, lb = 0, p = 0; for (let i = -Math.min(N, n * 8); i < N; i++) { if (!(i & 32767)) yield; const x = send[(i + N) % N], a = A[p], b = B[p]; la += (a - la) * .42; lb += (b - lb) * .42; A[p] = x + lb * .4; B[p] = la * .8; if (++p >= n) p = 0; if (i >= 0) { L[i] += la * .34; R[i] += lb * .42; } } }
  /* 耳で感じる大きさ。低すぎる音は軽く、2kHzより上は重く数える */
  const heard = (o, rate) => { const a = 1 - Math.exp(-2 * Math.PI * 110 / rate), b = 1 - Math.exp(-2 * Math.PI * 1700 / rate); let l = 0, h = 0, e = 0; for (let i = 0; i < o.length; i++) { const x = o[i]; l += (x - l) * a; const y = x - l; h += (y - h) * b; const z = y + (y - h) * .6; e += z * z; } return e; };
  /* 大きさをそろえ、はみ出す山だけ丸める */
  const finish = (A, peak, loud) => { let e = 0, m = 0, n = 0; for (const o of A) { let d = 0; for (let i = 0; i < o.length; i += 4) d += o[i]; d /= o.length / 4; for (let i = 0; i < o.length; i++) { o[i] -= d; const v = Math.abs(o[i]); if (v > m) m = v; e += v * v; } n += o.length; } const g = loud ? Math.min(loud, 2 * peak / (m || 1)) : peak / (m || 1), kn = peak * .7; for (const o of A) for (let i = 0; i < o.length; i++) { let v = o[i] * g; const a = Math.abs(v); if (a > kn) v = Math.sign(v) * (kn + (peak - kn) * Math.tanh((a - kn) / (peak - kn))); o[i] = v; } };

  /* 仕上げ。重すぎる低音を削り、2〜6kHzのきつい所を少しへこませ、一番上を丸める */
  const polish = (o, rate) => { const q = f => 1 - Math.exp(-2 * Math.PI * f / rate), a = q(48), b = q(2000), c = q(6500), d = q(10500); let l = 0, m = 0, h = 0, g = 0, z = 0; for (let k = 0; k < 2; k++) for (let i = k ? 0 : Math.max(0, o.length - 4000); i < o.length; i++) { const x = o[i]; l += (x - l) * a; m += (l - m) * a; h += (x - h) * b; g += (x - g) * c; const y = x - m * .9 - (g - h) * .22; z += (y - z) * d; if (k) o[i] = z; } };

  /* ---------- 曲 ---------- */
  const PC = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, QT = { '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], M7: [0, 4, 7, 11], sus4: [0, 5, 7], dim: [0, 3, 6] };
  const chord = s => { const m = /^([A-G])([#b]?)(m7|M7|sus4|dim|m|7|)(?:\/([A-G])([#b]?))?$/.exec(s); if (!m) throw new Error('chord ' + s); const p = (a, b) => (PC[a] + (b === '#' ? 1 : b === 'b' ? 11 : 0)) % 12, r = p(m[1], m[2]); return { r, q: QT[m[3]], b: m[4] ? p(m[4], m[5]) : r }; };
  const melody = s => s.split('|').map(b => { let t = 0; return b.trim().split(/\s+/).map(w => { const m = /^([_^]?)([A-Ga-gz])([',]*)(\d*)(\/?)$/.exec(w); if (!m) throw new Error('note ' + w); const l = (m[4] ? +m[4] : 1) / (m[5] ? 2 : 1), at = t; t += l; if (m[2] === 'z') return { t: at, l, n: null }; let n = 60 + PC[m[2].toUpperCase()] + (m[2] > 'Z' ? 12 : 0) + (m[1] === '^' ? 1 : m[1] === '_' ? -1 : 0); for (const c of m[3]) n += c === "'" ? 12 : -12; return { t: at, l, n }; }); });
  const plan = c => c.form.split(' ').map(x => { const [p, y] = x.split(':'); return { p: p[0].toLowerCase(), n: +p.slice(1) || 8, y }; });
  /* 層ごとの大きさ(dB)。主旋律を0とし、19曲すべて同じ釣り合いにそろえる。曲のデータに mx があれば足し引きする */
  const LEVEL = { L: 0, h: -9, s: -16, c: -9, p: -6, b: -5, a: -9, d: -5 };
  function* bgm(rate, c) {
    const bt = (c.m || 4) * 2, S16 = bt * 2, st = 60 / c.bpm / 4, secs = plan(c), bars = secs.reduce((a, s) => a + s.n, 0), BL = S16 * st, N = Math.floor(BL * bars * rate), L = new Float32Array(N), R = new Float32Array(N), Z = new Float32Array(N), rn = rng(c.bpm * 97 + bars), P = { a: [c.ac.split(' ').map(chord), melody(c.a)], b: [c.bc.split(' ').map(chord), melody(c.b)] }, tr = c.tr || 0, mem = new Map(), I = c.ins;
    /* 先に全部の音を並べ、層ごとに大きさを測ってから混ぜる */
    const EV = [], sum = {}, len = {}; const put = (lay, s, t, v, pan, rv) => { EV.push([lay, s, Math.max(0, t + (rn() - .5) * .008), v, pan, rv]); if (s.e == null) s.e = heard(s, rate); sum[lay] = (sum[lay] || 0) + s.e * v * v; };
    const play = (role, k, n, t, d, v, pan, rv) => { const q = Math.max(.08, Math.round(d * 12) / 12), key = k + n + '_' + q; let s = mem.get(key); if (!s) mem.set(key, s = inst(k, n, q, rate)); put(role + ':' + k, s, t, v, pan, rv); };
    const hit = (k, t, v) => { let s = mem.get('d' + k); if (!s) { s = new Float32Array(Math.floor(DRUM[k][0] * rate)); DRUM[k][1](s, rng(k.charCodeAt(0) * 31), rate); mem.set('d' + k, s); } put('d', s, t, v * DV[k], DP[k], k === 'k' ? .03 : 'tm'.includes(k) ? .25 : .14); };
    /* 高い旋律ほど耳に刺さるので、E5より上は1オクターブにつき約4dB下げる */
    const high = n => Math.pow(2, -Math.max(0, n - 76) / 12 * .66), on = l => { len[l] = (len[l] || 0) + BL; }; let bar = 0, last = 60;
    for (const [si, s] of secs.entries()) {
      const [CH, ML] = P[s.p], has = k => s.y.includes(k), prev = si ? secs[si - 1].y : '', nx = secs[(si + 1) % secs.length], full = has('D');
      for (let b = 0; b < s.n; b++, bar++) {
        const T = bar * BL, h = CH[b % CH.length], base = x => { const r = (x.b + tr + 120) % 12; return r + (r < 4 ? 36 : 24); }, bn = base(h), nb = base(b + 1 < s.n ? CH[(b + 1) % CH.length] : P[nx.p][0][0]);
        const tones = []; for (let n = 48; n < 96; n++) if (h.q.includes(((n - h.r - tr) % 12 + 120) % 12)) tones.push(n);
        /* 和音。pr があれば刻み(x 弾く、- 伸ばす)、無ければ伸ばすか、弦をかき鳴らす */
        if (has('p')) { on('p:' + I.p); const v = tones.filter(n => n >= 53 + (I.p === 'gt' ? 2 : 0)).slice(0, h.q.length > 3 ? 4 : 3), rv = .3, chd = (q, l, g, sp = 0) => v.forEach((n, j) => play('p', I.p, n, T + q * st + j * sp, st * l, g, -.42 + j * .4, rv));
          if (c.pr && (full || !c.pr2)) for (let i = 0; i < S16; i++) { if (c.pr[i] !== 'x') continue; let l = 1; while (i + l < S16 && c.pr[i + l] === '-') l++; chd(i, l > 1 ? l * .95 : 1.3, i % 8 ? .85 : 1); } else if (I.p === 'gt') for (const [i, q] of (bt === 6 ? [0, 4, 8] : [0, 4, 6, 8, 12, 14]).entries()) chd(q, 3, i % 2 ? .7 : 1, .012); else if (I.p === 'ep' || I.p === 'pf') for (const q of bt === 6 ? [0, 4, 8] : [0, 6, 10]) chd(q, 4, q ? .8 : 1, .008); else if (I.p === 'pipe' || I.p === 'acc') for (const q of [4, 12]) chd(q, 1.6, 1); else chd(0, S16 * .97, 1); }
        /* 低音。R 根音 5 五度 8 八度 3 三度 n 次の和音へ半音下から入る */
        if (has('b')) { on('b:' + I.b); const B = c.bass; for (let i = 0; i < S16; i++) { const k = B[i]; if (k === '.' || k === '-') continue; let l = 1; while (i + l < S16 && B[i + l] === '-') l++; if (l === 1 && B[i + 1] === '.') l = 1.8; let n = bn + (k === '5' ? (h.q[2] === 6 ? 6 : 7) : k === '8' ? 12 : k === '3' ? h.q[1] : 0); if (k === 'n') n = nb === bn ? bn + (h.q[2] === 6 ? 6 : 7) : nb - 1; play('b', I.b, n + (n < 28 ? 12 : 0), T + i * st, st * l * .96, i % 4 ? .84 : 1, 0, .04); } }
        if (has('a') && c.arp) { on('a:' + I.a); const ar = tones.filter(n => n >= ('mbx harp cel xyl pf'.includes(I.a) ? 60 : 53)); for (let i = 0; i < S16; i++) { const k = c.arp[i]; if (k !== '.') play('a', I.a, ar[Math.min(+k, ar.length - 1)], T + i * st, st * 1.9, i % 4 ? .8 : 1, i % 8 < 4 ? .42 : -.42, .3); } }
        const notes = ML[b % ML.length], ld = has('L') ? I.L : has('l') ? I.l : null;
        if (ld) { on('L:' + ld); if (has('s')) on('s:sq'); if (has('h')) on('h:' + ld); const ov = c.oct && ld === I.L ? c.oct : 0; for (const x of notes) { if (x.n == null) continue; const n = x.n + tr + ov, t = T + x.t * 2 * st, d = x.l * 2 * st, ac = (x.t % 4 ? .88 : 1) * high(n); play('L', ld, n, t, d * .94, ac, .05, .36); if (has('s')) play('s', 'sq', n, t, d * .7, ac, -.16, .12); if (has('h')) { const g = tones.filter(y => y <= n - 3).pop(); if (g != null) play('h', ld, g, t, d * .94, ac, -.24, .34); } } }
        if (has('c')) { on('c:' + I.c); const w = tones.filter(n => n >= 60 && n <= 79); let g = w[0]; for (const n of w) if (Math.abs(n - last) < Math.abs(g - last) || (n === last && b % 2)) g = n; const up = w.filter(n => n > g)[0] || g, o = I.c === 'flute' ? 12 : 0; last = b % 4 === 3 ? w[0] : up; play('c', I.c, g + o, T, BL * .5, 1, -.5, .4); play('c', I.c, up + o, T + BL * .5, BL * .47, .95, -.5, .4); }
        const dr = full ? c.D : has('d') ? c.d : null, end = b === s.n - 1; if (dr) { on('d'); for (let i = 0; i < S16; i++) { if (end && full && i >= S16 - 4) { hit(i < S16 - 2 ? 's' : 'm', T + i * st, .55 + (i - S16 + 4) * .13); continue; } const k = dr[i]; if (k !== '.') hit(k, T + i * st, (i % 4 ? .74 : 1) * (.92 + rn() * .12)); } }
        if (!b && full && si) hit('y', T, 1); else if (!b && !prev.includes('d') && has('d')) hit('g', T, 1);
        yield;
      }
    }
    const G = {}; for (const l in sum) G[l] = Math.pow(10, (LEVEL[l[0]] + (c.mx && c.mx[l[0]] || 0)) / 20) * .1 / Math.sqrt(sum[l] / ((len[l] || BL) * rate) || 1); if (c.see) c.see(G, sum, len);
    for (let q = 0; q < EV.length; q++) { if (!(q & 63)) yield; const [lay, s, t, v0, pan, rv] = EV[q], v = v0 * G[lay], l = v * Math.cos((pan + 1) * Math.PI / 4) * 1.3, r = v * Math.sin((pan + 1) * Math.PI / 4) * 1.3, z = v * rv; let j = Math.floor(t * rate) % N; for (let i = 0; i < s.length; i++) { const x = s[i]; L[j] += x * l; R[j] += x * r; Z[j] += x * z; if (++j >= N) j = 0; } }
    EV.length = 0; mem.clear(); yield* echo(Z, L, R, rate, st * (st * 3 < .25 ? 3 : 2)); yield* reverb(Z, L, R, rate, .74, true); yield; polish(L, rate); yield; polish(R, rate); yield; finish([L, R], .82, .104 / Math.sqrt((heard(L, rate) + heard(R, rate)) / (N * 2) || 1)); return [L, R];
  }

  /* ---------- 効果音 ---------- */
  function* se(rate, c) {
    const N = Math.floor((c.len + (c.rv ? .35 : 0)) * rate), o = new Float32Array(N), r = rng(c.seed || 9), f = c.k || 1;
    for (const l of c.L) {
      const [k, t] = l; if (k === 'n') svf(o, r, t, l[2], l[3], l[4], l[5] * f, l[6] * f, l[7], l[8], rate); else if (k === 's') slide(o, t, l[2], l[3], l[4] * f, l[5] * f, l[6], l[7], rate); else if (k === 'm') { const M = MAT[l[4]].map(([a, b, d]) => [a * (1 + (r() - .5) * .02), b, d / l[5]]); mix(o, modal(M, l[3] * f, 1 / M.reduce((a, m) => a + m[1], 0) * 1.6, Math.min(c.len - t, .5 * l[5] * (l[4] === 'skin' ? 1.4 : l[4] === 'wood' ? .5 : 1.2)), rate, .0006, l[4] === 'skin'), t, l[2], rate); }
      else if (k === 'q') l[4].forEach((n, i) => { const z = i === l[4].length - 1, x = held(TAB[l[7] || 'pu'], hz(n) * f, l[5] * .9, rate), a = z ? l[2] : l[5] * 1.7, y = z ? held(TAB[l[7] || 'pu'], hz(n) * f, a, rate) : x; for (let j = 0; j < y.length; j++) y[j] *= Math.exp(-j / rate * (z ? l[6] || 9 : 7)); mix(o, y, t + i * l[5], l[3], rate); });
      else if (k === 'c') { const n = Math.floor(l[2] * l[4]); for (let i = 0; i < n; i++) { const p = i / n, u = t + (p + r() / n) * l[2]; svf(o, r, u, .006 + r() * .012, l[3] * (.4 + r() * .8) * (1 - p * .8), 'bp', l[5] + (l[6] - l[5]) * p, l[5] * .8, 1.6, 2, rate); } } else mix(o, inst(l[3], l[4], l[5], rate), t, l[2], rate);
      yield;
    }
    const F = Math.floor(.012 * rate); for (let i = 0; i < F && i < N; i++) o[N - 1 - i] *= i / F;
    if (!c.rv) { finish([o], c.peak); return [o]; }
    const L = o.slice(), R = o.slice(), Z = o.map(v => v * c.rv * 2.4); yield* reverb(Z, L, R, rate, .72, false); for (let i = 0, k = Math.floor(.12 * rate); i < k; i++) { L[N - 1 - i] *= i / k; R[N - 1 - i] *= i / k; } finish([L, R], c.peak); return [L, R];
  }
  const job = (kind, rate, cfg) => kind === 'bgm' ? bgm(rate, cfg) : se(rate, cfg);
  if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const { id, kind, rate, cfg } = e.data; let A = null; try { const g = job(kind, rate, cfg); let s; do s = g.next(); while (!s.done); A = s.value; } catch (x) { } self.postMessage({ id, A }, A ? A.map(a => a.buffer) : []); };
  else (typeof SLP !== 'undefined' ? SLP : globalThis).syn = { job, chord, melody, plan, inst };
})();
