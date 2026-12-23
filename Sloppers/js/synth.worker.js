'use strict';
/* ===== 音の合成。端末の周波数に合わせて波形を先に作り、再生側は流すだけにする =====
   {id, kind:'bgm'|'sfx', rate, cfg} を受け取り {id, buf} を返す */
const TAU = Math.PI * 2;
const hz = n => 440 * Math.pow(2, (n - 69) / 12);
/* 倍音を絞った波形。高い音ほど倍音を減らし、折り返し雑音を出さない */
const wave = (kind, ph, f, rate) => {
  const lim = rate * 0.4; let v = 0;
  if (kind === 'sin') return Math.sin(ph);
  if (kind === 'tri') { for (let k = 1, s = 1; k < 8 && f * k < lim; k += 2, s = -s) v += s * Math.sin(ph * k) / (k * k); return v * 0.8; }
  if (kind === 'sq') { for (let k = 1; k < 10 && f * k < lim; k += 2) v += Math.sin(ph * k) / k; return v * 0.62; }
  if (kind === 'org') return (Math.sin(ph) + Math.sin(ph * 2) * 0.5 + (f * 4 < lim ? Math.sin(ph * 4) * 0.22 : 0)) * 0.55;
  if (kind === 'bell') return Math.sin(ph + Math.sin(ph * 3.01) * 0.9) * 0.8;
  for (let k = 1; k < 9 && f * k < lim; k++) v += Math.sin(ph * k) / k; return v * 0.5; /* saw */
};
/* 1音。wrapなら末尾を先頭に折り返し、繰り返しの継ぎ目を消す */
const note = (out, rate, t0, dur, n, kind, vol, att, rel, wrap, vib = 0) => {
  const f = hz(n), a = Math.floor(t0 * rate), L = Math.floor((dur + rel) * rate), A = Math.max(0.004, att) * rate, D = dur * rate, N = out.length; let ph = 0;
  for (let i = 0; i < L; i++) { let j = a + i; if (j >= N) { if (!wrap) break; j %= N; } const env = Math.min(1, i / A) * (i > D ? Math.pow(1 - (i - D) / (L - D), 2) : 1 - 0.45 * i / D); ph += TAU * f * (1 + (vib ? Math.sin(i / rate * 33) * vib : 0)) / rate; out[j] += wave(kind, ph, f, rate) * env * vol; }
};
const rng = s => () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
const drum = (out, rate, t0, type, vol, wrap, r) => {
  const a = Math.floor(t0 * rate), d = type === 'k' ? 0.17 : type === 's' ? 0.13 : 0.045, L = Math.floor(d * rate), N = out.length; let ph = 0, lp = 0, hp = 0;
  for (let i = 0; i < L; i++) { let j = a + i; if (j >= N) { if (!wrap) break; j %= N; } const p = i / L, at = Math.min(1, i / (0.003 * rate)), fo = Math.pow(1 - p, type === 'k' ? 2 : 3); let v; if (type === 'k') { ph += TAU * (46 + 105 * Math.pow(1 - p, 5)) / rate; v = Math.sin(ph); } else { const w = r() * 2 - 1; lp += (w - lp) * (type === 's' ? 0.42 : 0.75); hp += (lp - hp) * 0.2; v = (lp - hp) * (type === 's' ? 1.1 : 0.7); if (type === 's') { ph += TAU * 185 / rate; v += Math.sin(ph) * 0.35; } } out[j] += v * at * fo * vol; }
};
/* 曲。cfg: {bpm, root, scale, ch:[和音の度数…], mel:[1小節16分の度数列…], lead, pad, bass, drum} '.'は休み '-'は伸ばす */
const bgm = (rate, c) => {
  const st = 60 / c.bpm / 4, bars = c.ch.length, N = Math.floor(st * 16 * bars * rate), out = new Float32Array(N), r = rng(c.root * 77 + c.bpm), S = c.scale, deg = d => { const o = Math.floor(d / S.length); return c.root + o * 12 + S[d - o * S.length]; };
  for (let b = 0; b < bars; b++) {
    const t = b * 16 * st, d = c.ch[b];
    for (const q of [0, 2, 4]) note(out, rate, t, st * 14, deg(d + q) + (c.padUp || 0), c.pad, 0.055, 0.09, 0.35, 1);
    [...c.bass].forEach((s, i) => { if (s !== '.') note(out, rate, t + i * st, st * 1.7, deg(d + (s === '5' ? 4 : s === '8' ? 7 : 0)) - 24, 'tri', 0.25, 0.006, 0.07, 1); });
    const m = c.mel[b % c.mel.length].split(' '); for (let i = 0; i < m.length; i++) if (m[i] !== '.' && m[i] !== '-') { let n = 1; while (m[i + n] === '-') n++; note(out, rate, t + i * st * (16 / m.length), st * (16 / m.length) * n * 0.92, deg(parseInt(m[i], 10)) + 12, c.lead, 0.13, 0.008, 0.14, 1, n > 2 ? 0.004 : 0); }
    if (c.arp) [...c.arp].forEach((s, i) => { if (s !== '.') note(out, rate, t + i * st, st * 0.8, deg(d + [0, 2, 4, 7][+s]) + 12, 'tri', 0.05, 0.004, 0.09, 1); });
    [...c.drum].forEach((s, i) => { if (s === 'k' || s === 'b') drum(out, rate, t + i * st, 'k', 0.42, 1, r); if (s === 's') drum(out, rate, t + i * st, 's', 0.2, 1, r); if (s === 'h' || s === 'b') drum(out, rate, t + i * st, 'h', 0.1, 1, r); });
  }
  return finish(out, 0.62);
};
const finish = (o, peak) => { let dc = 0; for (const v of o) dc += v; dc /= o.length; let m = 0; for (let i = 0; i < o.length; i++) { o[i] -= dc; const a = Math.abs(o[i]); if (a > m) m = a; } const g = m > 0 ? peak / m : 1; for (let i = 0; i < o.length; i++) o[i] *= g; return o; };
/* 効果音 */
const sfx = (rate, c) => {
  const N = Math.floor(c.len * rate), o = new Float32Array(N), r = rng(c.seed || 9);
  for (const p of c.p) {
    if (p.n != null) { note(o, rate, p.t || 0, p.d, p.n, p.w || 'tri', p.v, p.a || 0.004, p.r || 0.06, 0); continue; }
    const a = Math.floor((p.t || 0) * rate), L = Math.min(N - a, Math.floor(p.d * rate)); let ph = 0, lp = 0, hp = 0;
    for (let i = 0; i < L; i++) { const q = i / L, e = Math.min(1, i / (0.003 * rate)) * Math.pow(1 - q, p.c || 2) * Math.min(1, (L - i) / (0.004 * rate)); let v; if (p.noise) { const k = p.noise[0] + (p.noise[1] - p.noise[0]) * q; lp += ((r() * 2 - 1) - lp) * k; hp += (lp - hp) * 0.06; v = lp - hp; } else { const f = p.f[0] * Math.pow(p.f[1] / p.f[0], q); ph += TAU * f / rate; v = wave(p.w || 'sin', ph, f, rate); } o[a + i] += v * e * p.v; }
  }
  const f = Math.floor(0.004 * rate); for (let i = 0; i < f && i < N; i++) o[N - 1 - i] *= i / f;
  return finish(o, c.peak || 0.5);
};
const make = (kind, rate, cfg) => kind === 'bgm' ? bgm(rate, cfg) : sfx(rate, cfg);
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = e => { const { id, kind, rate, cfg } = e.data; const b = make(kind, rate, cfg); self.postMessage({ id, buf: b.buffer }, [b.buffer]); };
