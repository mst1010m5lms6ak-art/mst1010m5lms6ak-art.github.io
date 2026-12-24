'use strict';
/* 音。曲と効果音の波形は song.js が裏で先に作る。ここでは受け取って鳴らすだけなので、押した瞬間に重くならない */
(() => {
  let ac = null, mB, mS, cur = null, want = null, wk = null, asked = 0; const bufs = new Map(), last = {}, busy = new Set(), KEEP = ['m:battle'];
  const A = G.audio = { ok: false };
  const add = (k, d) => { if (!ac) return; const b = ac.createBuffer(d.length, d[0].length, G.synth.SR); d.forEach((x, i) => b.copyToChannel ? b.copyToChannel(x, i) : b.getChannelData(i).set(x)); bufs.set(k, b); busy.delete(k); if (k[1] === ':') { const m = [...bufs.keys()].filter(q => q[1] === ':' && !KEEP.includes(q) && q !== 'm:' + want && q !== k); if (m.length > 2) bufs.delete(m[0]); if (k === 'm:' + want) play(k); } };
  /* Workerが使えない時は、1回8ミリ秒までに区切って計算する */
  const local = (g, done) => { const st = () => { const t = performance.now(); let r; do r = g.next(); while (!r.done && performance.now() - t < 8); if (r.done) { if (done) done(r.value); } else setTimeout(st, 24); }; setTimeout(st, 24); };
  const make = n => { const k = n === '*' ? n : 'm:' + n; if (busy.has(k) || bufs.has(k)) return; busy.add(k); if (wk) wk.postMessage(n); else if (n === '*') local(G.synth.effects(add)); else local(G.synth.song(n), d => add(k, d)); };
  /* 起動中に音の装置と波形を用意しておく。鳴らし始めるのは最初に指を離した時 */
  A.init = () => { const C = window.AudioContext || window.webkitAudioContext; if (ac || !C) return; if (navigator.audioSession) try { navigator.audioSession.type = 'ambient'; } catch (e) { /* 未対応 */ } try { ac = new C({ latencyHint: 'interactive' }); } catch (e) { return; }
    const cp = ac.createDynamicsCompressor(); cp.threshold.value = -14; cp.ratio.value = 4; cp.connect(ac.destination); mB = ac.createGain(); mS = ac.createGain(); mB.connect(cp); mS.connect(cp); A.ok = true; A.vol();
    const again = () => { wk = null; const L = [...busy]; busy.clear(); for (const k of L) make(k === '*' ? k : k.slice(2)); }; try { wk = new Worker('js/song.js'); wk.onmessage = e => add(e.data.k, e.data.d); wk.onerror = again; } catch (e) { wk = null; } make('*'); if (want) make(want); make('battle');
    for (const n of ['touchend', 'click', 'keydown']) addEventListener(n, A.unlock, { capture: true, passive: true }); };
  /* 再開の頼みは重ねない。返事を待つ間にもう一度頼むと、端末によっては固まる */
  A.unlock = () => { if (!ac || ac.state === 'running' || ac.state === 'closed' || document.hidden) return; const n = performance.now(); if (asked && n - asked < 1500) return; asked = n; const ok = () => { asked = 0; }; try { const p = ac.resume(); if (p && p.then) p.then(ok, ok); } catch (e) { asked = 0; } };
  A.state = () => ac ? [ac.state, bufs.size, cur ? 1 : 0] : null;
  A.vol = () => { if (!ac) return; const o = G.S ? G.S.opts : { bgm: 6, se: 7 }; mB.gain.value = Math.pow(o.bgm / 10, 1.6) * .62; mS.gain.value = Math.pow(o.se / 10, 1.6) * .8; };
  A.pause = v => { if (!ac) return; if (!v) A.unlock(); else if (ac.state === 'running') ac.suspend().catch(() => {}); };
  const play = k => { const t = ac.currentTime; if (cur) { const c = cur; c.g.gain.cancelScheduledValues(t); c.g.gain.setValueAtTime(c.g.gain.value, t); c.g.gain.linearRampToValueAtTime(0, t + .5); c.s.stop(t + .55); } const s = ac.createBufferSource(), g = ac.createGain(); s.buffer = bufs.get(k); s.loop = true; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1, t + .4); s.connect(g); g.connect(mB); s.start(t + .02); cur = { s, g }; };
  A.bgm = name => { if (want === name) return; want = name; if (!ac) return; const k = 'm:' + name; if (bufs.has(k)) { const b = bufs.get(k); bufs.delete(k); bufs.set(k, b); play(k); } else make(name); };
  const one = (k, d, gap) => { const b = bufs.get(k); if (!b || ac.state !== 'running') return; const t = ac.currentTime; if (last[k] && t - last[k] < gap) return; last[k] = t; const s = ac.createBufferSource(); s.buffer = b; s.connect(mS); s.start(t + d); };
  A.se = (n, d = 0) => { if (ac) one(n, d, .045); };
  const MAP = { cut: 'slash', bash: 'rock', claw: 'slash', fireslash: 'fire', darkslash: 'slash', firepillar: 'fire', ember: 'fire', crash: 'rock', quake: 'rock', ward: 'light', shots: 'shot', barrage: 'boom', gear: 'metal', repair: 'metal', dew: 'water', rain: 'water', tide: 'water', vine: 'wind', arrows: 'shot', lightarrows: 'shot', pin: 'shot', gust: 'wind', storm: 'wind', smoke: 'wind', ink: 'slash', inkstorm: 'slash', ice: 'ice', snow: 'ice', glacier: 'ice', poison: 'pop', void: 'dark', curse: 'dark', cauldron: 'pop', light: 'light', beam: 'light', spark: 'elec', charge: 'elec', bolt: 'elec', thunder: 'elec', fuse: 'fire', firework: 'boom', fireworks: 'boom', bell: 'light', lanterns: 'light', dawn: 'light', water: 'water', anchor: 'rock', wave: 'water', execute: 'slash', bubbles: 'pop', marble: 'pop', cards: 'shot', carnival: 'boom' };
  A.fx = (n, d = 0) => { if (ac) one('x' + (MAP[n] || 'slash'), Math.min(d * .5, .12), .06); };
})();
