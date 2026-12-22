// 起動。保存データを読み、画面を並べ、時計を動かす。
import { h, anim, notice, fit } from './kit.js';
import { shaft, logo } from './art.js';
import { G, open, load, save, adopt } from './state.js';
import { listen, resume, sleep, wake, halt } from './run.js';
import { shell, register, go, each, screen, sync, ui } from './ui.js';
import { field, dest, form } from './ui-field.js';
import { roster, member, hire, craft, book, setting } from './ui-menu.js';
import { boot, hush, volume, se } from './audio.js';
import { zoneName, zr, ZONES, FRONT } from './rules.js';

const root = document.documentElement, app = document.getElementById('app');
// 画面の大きさに合わせて全体の寸法を決める。文字も余白もこの1つの値に従う
function size() { const w = app.clientWidth, H = app.clientHeight, s = Math.max(.8, Math.min(1.55, Math.min(w / 390, H / 740))); const v = (16 * s).toFixed(2) + 'px'; if (root.style.fontSize !== v) root.style.fontSize = v; field.relayout(); }

function guard() {
  if (window.top !== window.self) { app.textContent = 'この画面は埋め込みでは開けない'; return false; }
  for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchstart', () => {}, { passive: true }); document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); return true;
}
async function start() {
  if (!guard()) return; let state = 'new';
  try { await open(); state = await load(); } catch { const m = await import('./state.js'); Object.assign(G, m.fresh()); m.rollCand(); state = 'nosave'; }
  register('field', field); register('dest', dest); register('form', form); register('roster', roster); register('member', member); register('hire', hire); register('craft', craft); register('book', book); register('gear', setting); app.append(shell); size(); ui.region(zr(Math.min(ZONES - 1, G.parties[0].z)));
  setting.swap = async o => { halt(); adopt(o); await save(); location.reload(); };
  let first = 0; listen({ event: (i, e) => field.event(i, e), change: i => { each('change', i); field.change(i); sync(); }, notice: (t, k) => { notice(t, k || 'big'); if (k) se(k === 'back' ? 'back2' : 'lose', true); } });
  let saveT = 0; const later = () => { if (!saveT) saveT = setTimeout(() => { saveT = 0; save(); }, 12000); }; listen({ event: (i, e) => { field.event(i, e); if (!e) later(); else if (e.late) sync(); } });
  // 表題
  const art = h('div.ti-art', {}, shaft(390, 420, G.top >= FRONT ? 12 : 0)), isNew = state === 'new', b = h('button.b.main.ti-b', {}, h('span', {}, isNew ? '縦穴へ降りる' : 'つづきから')), t = h('div.title', {}, art, h('div.ti-n', {}, h('h1', {}, logo()), h('p', {}, '十二の世界が、ひとつの縦穴に積もっている。')), h('div.ti-l', {}, fit(h('p'), isNew ? '底まで六十区。まずは四人を預かる。' : `${zoneName(Math.min(ZONES - 1, G.top))}まで到達`, 27), b)); app.append(t);
  if (state === 'broken') t.querySelector('.ti-l p').textContent = '前の保存は壊れていて読めなかった'; if (state === 'nosave') t.querySelector('.ti-l p').textContent = 'この端末では保存できない設定になっている';
  b.addEventListener('click', () => { if (first++) return; boot(G.set); se('depart'); go('field'); resume(); field.enter(); anim(t, [{ transform: 'none' }, { transform: 'translate3d(0,-100%,0)' }], 520, { easing: 'cubic-bezier(.6,0,.3,1)', fill: 'forwards' }).onfinish = () => t.remove(); });
  new ResizeObserver(size).observe(app);
  const vis = () => { if (document.hidden) { sleep(); hush(true); save(); } else { wake(); hush(false); } }; document.addEventListener('visibilitychange', vis); addEventListener('pagehide', () => save());
}
start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !location.search.includes('nosw')) { let url = './sw.js'; if (window.trustedTypes) url = trustedTypes.createPolicy('sw', { createScriptURL: s => { if (s !== './sw.js') throw new TypeError('sw'); return s; } }).createScriptURL(url); navigator.serviceWorker.register(url).catch(() => {}); }
