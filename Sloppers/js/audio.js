'use strict';
/* ===== 音の再生。波形は別スレッドで作り、ここでは鳴らすだけ。曲と効果音のデータは data-sound.js ===== */
(() => {
  const S = SLP, SONG = S.SONGS, SE = S.SES, BR = 32000, vol = () => S.G.d.opt;
  let ctx = null, gB, gD, gS, worker = null, rate = 0, idn = 0, need = false;
  const bufs = {}, wait = {}, jobs = {}, pos = {};

  /* ---------- 波形を作る。別スレッドが使えない開き方では、画面を止めないように少しずつ作る ---------- */
  let line = Promise.resolve(), syn = null;
  const local = (kind, r, cfg) => line = line.then(async () => { syn = syn || new Promise(res => { const e = document.createElement('script'); e.onload = () => res(S.syn); e.onerror = () => res(null); e.src = S.url('syn'); document.head.append(e); }); const m = await syn; if (!m) return null; const g = m.job(kind, r, cfg); let s; do { const t = performance.now(); do s = g.next(); while (!s.done && performance.now() - t < 5); if (!s.done) await new Promise(z => setTimeout(z, 12)); } while (!s.done); return s.value; }).catch(() => null);
  const compute = (kind, r, cfg) => { if (!worker) return local(kind, r, cfg); const id = ++idn; return new Promise(res => { jobs[id] = { res, kind, r, cfg }; worker.postMessage({ id, kind, rate: r, cfg }); }); };
  const boot = () => { if (worker || syn) return; try { worker = new Worker(S.url('syn')); worker.onmessage = e => { const j = jobs[e.data.id]; delete jobs[e.data.id]; if (j) j.res(e.data.A); }; worker.onerror = () => { worker = null; for (const k in jobs) { const j = jobs[k]; delete jobs[k]; local(j.kind, j.r, j.cfg).then(j.res); } }; } catch (e) { worker = null; } };
  const make = (key, kind, cfg) => {
    if (bufs[key]) return Promise.resolve(bufs[key]); if (wait[key]) return wait[key]; const c = ctx, r = kind === 'bgm' ? BR : rate;
    return wait[key] = compute(kind, r, cfg).then(A => { if (c !== ctx) return null; delete wait[key]; if (!A) return null; const b = ctx.createBuffer(A.length, A[0].length, r); A.forEach((a, i) => b.copyToChannel(a, i)); bufs[key] = b; if (kind === 'bgm') trim(key); return b; });
  };
  /* 曲は大きいので、鳴っている曲を含めて3つまで残す */
  const trim = key => { const k = Object.keys(bufs).filter(n => n.startsWith('b:') && n !== key && !(cur && cur.key === n)); while (k.length > 1) delete bufs[k.shift()]; };

  /* ---------- 開始と音量。最初に触れた時に呼ぶ ---------- */
  const HITS = 'kn wa as ar me wi pr foe'.split(' ');
  const unlock = () => {
    if (ctx) { if (ctx.state !== 'running') ctx.resume().catch(() => { }); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return; try { ctx = new AC({ latencyHint: 'interactive' }); } catch (e) { ctx = new AC(); } rate = ctx.sampleRate; boot();
    const lim = ctx.createDynamicsCompressor(); lim.threshold.value = -5; lim.knee.value = 4; lim.ratio.value = 12; lim.attack.value = .002; lim.release.value = .12; lim.connect(ctx.destination);
    gB = ctx.createGain(); gD = ctx.createGain(); gS = ctx.createGain(); gB.connect(gD); gD.connect(lim); gS.connect(lim); for (const k of ['tap', 'ok', 'no', 'go']) make('s:' + k, 'se', SE[k]); level(1); ctx.onstatechange = () => { if (ctx && ctx.state === 'interrupted') need = true; }; ctx.resume().catch(() => { });
    for (const k in SE) { if (k.startsWith('h.')) for (let i = 0; i < 3; i++) make(`s:${k}${i}`, 'se', { ...SE[k], seed: 9 + i * 41, k: [1, 1.07, .94][i] }); else make('s:' + k, 'se', SE[k]); }
    if (want) bgm(want, true);
  };
  const curve = v => v <= 0 ? 0 : Math.pow(v / 10, 1.6);
  const level = now => { if (!ctx) return; const t = ctx.currentTime; for (const [g, v] of [[gB, curve(vol().bgm) * 1.1], [gS, curve(vol().se) * .95]]) { g.gain.cancelScheduledValues(t); if (now) g.gain.setValueAtTime(v, t); else g.gain.setTargetAtTime(v, t, .04); } if (want && vol().bgm > 0) bgm(want, true); else if (cur && vol().bgm <= 0) halt(); };

  /* ---------- 曲。同じ曲なら周回しても流し続け、戻ってきた曲は前の続きから ---------- */
  let cur = null, want = null;
  const halt = () => { if (!cur) return; const { src, g, key, t0, at, len } = cur, t = ctx.currentTime; pos[key] = (at + t - t0) % len; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .16); src.stop(t + .9); src.onended = () => { src.disconnect(); g.disconnect(); }; cur = null; };
  const bgm = (name, force) => {
    if (!SONG[name]) name = 'menu'; if (want === name && !force) return; want = name; if (!ctx || vol().bgm <= 0) return; const key = 'b:' + name; if (cur && cur.key === key) return;
    make(key, 'bgm', SONG[name]).then(b => { if (!b || want !== name || (cur && cur.key === key) || vol().bgm <= 0) return; halt(); const src = ctx.createBufferSource(), g = ctx.createGain(), t = ctx.currentTime + .03, at = name === 'menu' && pos[key] || 0; src.buffer = b; src.loop = true; g.gain.setValueAtTime(0, t); g.gain.setTargetAtTime(1, t, at ? .3 : .05); src.connect(g); g.connect(gB); src.start(t, at); cur = { key, src, g, t0: t, at, len: b.duration }; });
  };
  /* 大事な効果音の間だけ曲を下げる */
  const duck = (to, sec) => { const t = ctx.currentTime, p = gD.gain; p.cancelScheduledValues(t); p.setTargetAtTime(to, t, .03); p.setTargetAtTime(1, t + sec, .28); };
  const DUCK = { ult: [.5, .9], break: [.45, .6], boss: [.4, 1.3], rare: [.4, 1.2], win: [.25, 1.5], lose: [.3, 1.4], down2: [.4, .9], go: [.6, .4] };

  /* ---------- 効果音。同時に鳴る数と、同じ音の間隔を抑える ---------- */
  const live = [], last = {}, GAP = { hit: .05, tick: .07, heal: .08, buff: .09, debuff: .09, tap: .03, miss: .06, drop: .04 }; let turn = 0;
  const shot = (key, v, pr, rt, pan) => { const b = bufs['s:' + key]; if (!b) return; if (live.length >= 12) { const i = live.findIndex(x => x.pr <= pr); if (i < 0) return; const x = live.splice(i, 1)[0], t = ctx.currentTime; x.g.gain.setTargetAtTime(0, t, .012); x.s.stop(t + .08); } const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b; s.playbackRate.value = rt; g.gain.value = v; s.connect(g); let o = g; if (pan && ctx.createStereoPanner) { o = ctx.createStereoPanner(); o.pan.value = pan; g.connect(o); } o.connect(gS); const me = { s, g, pr }; live.push(me); s.onended = () => { const i = live.indexOf(me); if (i >= 0) live.splice(i, 1); s.disconnect(); g.disconnect(); if (o !== g) o.disconnect(); }; s.start(); };
  const sfx = (k, o = {}) => {
    if (!ctx || ctx.state !== 'running' || vol().se <= 0) return; const t = ctx.currentTime; if (t - (last[k] ?? -1) < (GAP[k] || .04)) return; last[k] = t; const w = 1 + (Math.random() - .5) * .06, el = o.el || (o.u && o.u.el) || 'none';
    if (k === 'hit') { /* 多段は1発ごとに少し高くする。左の敵に当たる音は左から */
      const c = o.u && HITS.includes(o.u.cls) && (o.u.char || !o.u.side) ? o.u.cls : 'foe', up = 1 + Math.min(o.x || 0, 7) * .045, p = o.side ? -.3 : .3; shot(`h.${c}${turn++ % 3}`, o.side ? .78 : .62, 1, w * up, p); if (el !== 'none' && !(o.x % 2)) shot('e.' + el, .5, 0, w * up, p); if (o.crit) shot('crit', .8, 2, w, p * .5); return;
    }
    if (k === 'ult' || k === 'cast') shot((k === 'ult' ? 'u.' : 'c.') + el, k === 'ult' ? .95 : .7, k === 'ult' ? 4 : 1, 1, 0); else { if (k === 'down' && o.big) k = 'down2'; const n = o.n || 0; shot(k, { tap: .6, tick: .5, buff: .6, debuff: .6, miss: .6, heal: .75 }[k] || .9, { tick: 0, buff: 0, debuff: 0, miss: 0, heal: 1, down: 2, tap: 2, drop: 2 }[k] ?? 4, 'tap ok no win lose go boss'.includes(k) ? 1 : k === 'drop' ? 1 + n * .06 : w, 0); }
    if (DUCK[k]) duck(...DUCK[k]);
  };

  /* ---------- 休止と復帰。出力先が変わって周波数がずれた時や、復帰できない時は作り直す ---------- */
  const reset = () => { const c = ctx; ctx = null; cur = null; live.length = 0; for (const o of [wait, last, ...(c && c.sampleRate !== rate ? [bufs] : [])]) for (const k in o) delete o[k]; need = false; c && c.close().catch(() => { }); for (const k in bufs) if (k.startsWith('s:')) delete bufs[k]; unlock(); };
  const suspend = v => { if (!ctx) return; if (v) ctx.suspend().catch(() => { }); else if (ctx.sampleRate !== rate) reset(); else ctx.resume().catch(() => { need = true; }); };
  const poke = () => { if (!ctx) return unlock(); if (need || ctx.state === 'interrupted') { ctx.resume().then(() => { need = false; }, reset); setTimeout(() => { if (ctx && ctx.state !== 'running' && !document.hidden) reset(); }, 400); } else if (ctx.state === 'suspended') ctx.resume().catch(() => { }); };
  Object.assign(S, { sfx, bgm, audio: { unlock, poke, level, suspend, get now() { return { bgm: cur && cur.key, live: live.length, state: ctx && ctx.state, bufs: Object.keys(bufs).length }; } } });
})();
