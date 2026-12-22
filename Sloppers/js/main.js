// 起動。保存データを読み、画面を並べ、時計を動かす。
SL('main', ['kit', 'state', 'run', 'ui', 'ui-field', 'ui-menu', 'audio'], ({ h, notice }, { G, open, load, save, adopt, fresh, rollCand, onFail }, { listen, resume, sleep, wake, halt }, { shell, register, go, each, sync, ui }, { party, field, dest, form }, { roster, member, hire, craft, book, setting }, { boot, touch, hush, se }) => {
const root = document.documentElement, app = document.getElementById('app'), LOCAL = ['localhost', '127.0.0.1'].includes(location.hostname);
if (!LOCAL) delete window.SL; // 外から部品に触れる口を閉じる（手元の検査の時だけ残す）
// 画面の大きさに合わせて全体の寸法を決める。文字も余白もこの1つの値に従う
function size() { const w = app.clientWidth, H = app.clientHeight, s = Math.max(.8, Math.min(1.55, Math.min(w / 390, H / 740))); const v = (16 * s).toFixed(2) + 'px'; if (root.style.fontSize !== v) root.style.fontSize = v; field.relayout(); }
const say = (...t) => app.replaceChildren(h('div.say', {}, t.map(x => h('p', {}, x))));
function guard() {
  if (window.top !== window.self) { say('この画面は埋め込みでは開けない'); return false; }
  for (const t of ['gesturestart', 'gesturechange', 'dblclick', 'contextmenu', 'selectstart', 'dragstart', 'drop', 'dragover']) document.addEventListener(t, e => e.preventDefault(), { passive: false });
  document.addEventListener('touchstart', () => {}, { passive: true }); document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false }); return true;
}
// 同じ保存データを2つの画面で同時に動かすと、互いに上書きして進み具合が失われる。先に開いたほうだけを動かす
function alone() { if (!navigator.locks) return Promise.resolve(); return new Promise(ok => { const hold = () => new Promise(() => {}); navigator.locks.request('sloppers', { ifAvailable: true }, l => { if (l) { ok(); return hold(); } say('別の画面で開いている', 'そちらを閉じると、ここで続きができる'); navigator.locks.request('sloppers', () => { ok(); return hold(); }); }).catch(() => ok()); }); }
async function start() {
  if (!guard()) return; await alone(); let state;
  try { await open(); state = await load(); } catch { adopt(fresh()); rollCand(); state = 'nosave'; }
  for (const [k, s] of Object.entries({ field, dest, form, roster, member, hire, craft, book, gear: setting })) register(k, s); app.replaceChildren(shell); size();
  setting.swap = async o => { halt(); adopt(o); await save(); location.reload(); };
  let saveT = 0; const later = () => { if (!saveT) saveT = setTimeout(() => { saveT = 0; save(); }, 12000); };
  listen({ event: (i, e) => { field.event(i, e); if (e?.prize != null && !(ui.cur === 'field' && party() === i)) notice(e.r.x, 'big'); if (!e) later(); else if (e.late) sync(); }, change: i => { each('change', i); if (ui.cur !== 'field') field.change(i); sync(); }, notice: (t, k) => { notice(t, k || 'big'); if (k) se(k === 'back' ? 'back2' : 'lose', true); } });
  let told = false; onFail(() => { if (!told) { told = true; notice('保存できなかった。設定から控えを書き出せる', 'lose'); } });
  resume(); go('field'); if (state === 'broken') notice('前の保存は壊れていて読めなかった', 'lose'); if (state === 'nosave') notice('この開き方では進み具合を保存できない', 'lose');
  // 音は最初に触れた時から鳴らす（それより前は端末が許さない）
  const first = () => { boot(G.set); }; for (const t of ['touchend', 'click', 'keydown']) { document.addEventListener(t, first, { once: true, capture: true, passive: true }); document.addEventListener(t, touch, { passive: true }); }
  new ResizeObserver(size).observe(app); document.addEventListener('visibilitychange', () => { if (document.hidden) { sleep(); hush(true); save(); } else { wake(); hush(false); } }); addEventListener('pagehide', () => save());
}
start();
if ('serviceWorker' in navigator && location.protocol.startsWith('http') && !(LOCAL && location.search.includes('nosw'))) { let url = './sw.js'; if (window.trustedTypes) url = trustedTypes.createPolicy('sw', { createScriptURL: s => { if (s !== './sw.js') throw new TypeError('sw'); return s; } }).createScriptURL(url); navigator.serviceWorker.register(url).catch(() => {}); }
return {};
});
