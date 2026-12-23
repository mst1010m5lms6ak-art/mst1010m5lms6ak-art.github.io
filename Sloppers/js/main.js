'use strict';
/* ===== 起動、画面の寸法、休止と復帰 ===== */
(() => {
  const S = SLP, { G, UI } = S, $ = id => document.getElementById(id);
  /* 読み込む相手を固定した許可。これ以外の動的な読み込みは拒否される */
  const FILES = { sw: 'sw.js', syn: 'js/synth.worker.js' };
  const pol = window.trustedTypes && trustedTypes.createPolicy ? trustedTypes.createPolicy('slp', { createScriptURL: k => { if (!Object.prototype.hasOwnProperty.call(FILES, k)) throw new TypeError('url'); return FILES[k]; } }) : { createScriptURL: k => FILES[k] };
  S.url = k => pol.createScriptURL(k);
  const bar = $('boot').querySelector('.load i'), step = k => { bar.style.transform = `scaleX(${k})`; }, next = () => new Promise(r => { const t = setTimeout(r, 60); requestAnimationFrame(() => { clearTimeout(t); r(); }); });
  const start = async () => {
    $('boot').prepend(S.crest({ ...S.CMAP.h01 })); step(0.15); await next(); const d = await S.save.load(); if (d) G.set(d); step(0.45); await next();
    UI.init(); step(0.6); await next(); for (const id of S.party()) if (id) S.unit(id); step(0.8); await next(); UI.money(true); UI.go('go'); step(1);
    /* 初めての人には最初の戦いをすぐ見せられる位置に合わせる */
    if (!d && !G.d.prog.main) G.dirty(); setTimeout(() => { $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 350); }, 260);
    if (S.save.lost) setTimeout(() => UI.toast('前のデータを読めなかった', 'no'), 700); if (S.save.mode === 'none') setTimeout(() => UI.toast('この端末では進み具合を残せない', 'no'), 700);
  };
  S.setTapSound(el => { if (el.dataset.snd !== 'no') S.sfx('tap'); });
  /* 音はOSの決まりで最初に触れた後しか鳴らせない */
  let first = true; const wakeAudio = () => { S.audio.poke(); if (first) { first = false; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } }; for (const t of ['pointerup', 'touchend', 'keydown']) window.addEventListener(t, wakeAudio, { passive: true, capture: true });
  let rz = 0; const relay = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!UI.el.app) return; UI.layout(); UI.battle.relayout(); }); }; for (const t of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(t, relay); if (window.visualViewport) visualViewport.addEventListener('resize', relay); for (const t of [300, 700, 1200]) setTimeout(relay, t);
  document.addEventListener('visibilitychange', () => { const hid = document.hidden; S.stage.pause('hide', hid); S.audio.suspend(hid); if (hid) S.save.flush(); else { relay(); if (UI.fighting) UI.battle.awake(); } }); window.addEventListener('pagehide', () => { S.save.flush(); });
  S.onStale = () => { S.stage.stop(); UI.fighting = true; UI.sheet('別の画面で開いている', b => b.append(S.h('div.sc.pad', null, S.h('p', null, '同じデータを別の画面で動かしている。こちらの続きは残らない。')), S.h('div.foot', null, UI.btn('読み込み直す', () => location.reload(), 'main'))), () => S.onStale()); };
  start().then(() => { try { if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register(S.url('sw'), { scope: './', updateViaCache: 'none' }).catch(() => { }); } catch (e) { } });
})();
