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
    $('boot').prepend(S.crest({ ...S.CMAP.k12 })); step(0.1); await next(); const d = await S.save.load(); if (d) G.set(d); step(0.2); await next(); await S.map.build(k => step(0.2 + k * 0.6));
    S.scene.get('room'); step(0.88); await next(); UI.init(); step(0.94); await next(); for (const id of S.party()) if (id) S.unit(id); UI.money(true); UI.go('go'); step(1);
    /* 初めての人には最初の戦いをすぐ見せられる位置に合わせる */
    if (!d && !G.d.prog.main) G.dirty(); setTimeout(() => { $('boot').classList.add('gone'); setTimeout(() => $('boot').remove(), 350); }, 260);
    if (S.save.lost) setTimeout(() => UI.toast('前回のデータを読み込めませんでした', 'no'), 700); if (S.save.mode === 'none') setTimeout(() => UI.toast('この端末ではデータを保存できません', 'no'), 700);
  };
  S.setTapSound(el => { if (el.dataset.snd !== 'no') S.sfx('tap'); });
  /* 音はOSの決まりで最初に触れた後しか鳴らせない */
  let first = true; const wakeAudio = () => { S.audio.poke(); if (first) { first = false; if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } }; for (const t of ['pointerup', 'touchend', 'keydown']) window.addEventListener(t, wakeAudio, { passive: true, capture: true });
  let rz = 0; const relay = () => { cancelAnimationFrame(rz); rz = requestAnimationFrame(() => { if (!UI.el.app) return; const g = UI.geo; UI.layout(); if (g !== UI.geo) UI.battle.relayout(); }); }; for (const t of ['resize', 'orientationchange', 'pageshow']) window.addEventListener(t, relay); if (window.visualViewport) visualViewport.addEventListener('resize', relay); for (const t of [300, 700, 1200]) setTimeout(relay, t);
  document.addEventListener('visibilitychange', () => { const hid = document.hidden; S.stage.pause('hide', hid); S.audio.suspend(hid); if (hid) S.save.flush(); else { relay(); if (UI.fighting) UI.battle.awake(); } }); window.addEventListener('pagehide', () => { S.save.flush(); });
  S.onStale = () => { S.stage.stop(); UI.fighting = true; UI.sheet('別の画面で起動中', b => b.append(S.h('div.sc.pad', null, S.h('p', null, '同じデータを別の画面で開いています。この画面の続きは保存されません。')), S.h('div.foot', null, UI.btn('読み込み直す', () => location.reload(), 'main'))), () => S.onStale()); };
  start().then(() => { try { if ('serviceWorker' in navigator && window.isSecureContext) navigator.serviceWorker.register(S.url('sw'), { scope: './', updateViaCache: 'none' }).catch(() => { }); } catch (e) { } });
})();
