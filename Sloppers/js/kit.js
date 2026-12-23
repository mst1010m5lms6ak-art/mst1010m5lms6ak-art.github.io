// 画面づくりの道具。要素の生成、差分更新、文字の収まり、動き、知らせ。
SL('kit', ['art', 'audio'], ({ icon, svg }, { se }) => {
// h('button.b.main', { tap: fn, id: 'x' }, 子...) の形で要素を作る
function h(spec, at = {}, ...kids) {
  if (at instanceof Node || typeof at === 'string' || Array.isArray(at)) { kids.unshift(at); at = {}; }
  const [tag, ...cls] = spec.split('.'), e = document.createElement(tag || 'div'); if (cls.length) e.className = cls.join(' ');
  for (const k in at) { if (k === 'tap') { const f = at.tap, s = at.se; e.addEventListener('click', ev => { if (e.classList.contains('off') && !at.offTap) return; if (s !== null) se(s || 'tap'); f(ev); }); } else if (k === 'se' || k === 'offTap') continue; else e.setAttribute(k, at[k]); }
  if (tag === 'button') e.type = 'button'; for (const c of kids.flat()) if (c != null) e.append(c); return e;
}
const txt = (e, s) => { s = String(s); if (e._t !== s) { e._t = s; e.textContent = s; } return e; };
const cls = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); };
const show = (e, on) => { if (e.hidden === !!on) e.hidden = !on; };
// 文の幅（全角=1）を見積もり、入りきらない時だけ縮める
const em = s => { let w = 0; for (const c of String(s)) w += c >= ' ' && c <= '~' ? (c >= '0' && c <= '9' ? .62 : 'ilI.,!()| '.includes(c) ? .36 : .64) : 1; return w; };
function fit(e, s, max) { s = String(s); if (e._t === s && e._m === max) return e; e._m = max; txt(e, s); const w = em(s); e.style.fontSize = w > max ? (Math.floor(max / w * 100) / 100) + 'em' : ''; return e; }
// 数の表記。桁が増えても幅が変わらないように丸める
const num = n => n < 1e6 ? String(Math.round(n)) : n < 1e8 ? (n / 1e4 < 1000 ? (Math.floor(n / 1e3) / 10).toFixed(1) : Math.floor(n / 1e4)) + '万' : (Math.floor(n / 1e7) / 10).toFixed(1) + '億';

// キー付きの差分更新。節を作り直さないのでスクロール位置が動かない
function list(box, items, key, make, upd) {
  const old = box._k || new Map(), now = new Map(); let at = box.firstChild;
  for (const it of items) { const k = key(it); let e = old.get(k); if (!e) e = make(it); now.set(k, e); if (e === at) at = at.nextSibling; else box.insertBefore(e, at); upd(e, it); }
  for (const [k, e] of old) if (now.get(k) !== e) e.remove(); box._k = now;
}
// 一覧の枠。つまみは自前で描く（端末ごとの太さの差をなくす）
function scroller(cn = '') {
  const inner = h('div.list' + cn), thumb = h('div.thumb'), box = h('div.scroll', {}, inner, h('div.track', {}, thumb)); let H = 1, C = 1;
  const draw = () => { const max = C - H; if (max <= 1) return; thumb.style.transform = `translateY(${inner.scrollTop / max * (H - Math.max(28, H * H / C) - 4)}px)`; };
  const measure = () => { H = inner.clientHeight; C = inner.scrollHeight; const need = C > H + 1; cls(box, 'long', need); if (need) thumb.style.height = Math.max(28, H * H / C) + 'px'; draw(); };
  inner.addEventListener('scroll', draw, { passive: true }); new ResizeObserver(measure).observe(inner); box.inner = inner; box.measure = measure; box.toTop = () => { inner.scrollTop = 0; draw(); };
  box.reveal = e => { const a = e.offsetTop, b = a + e.offsetHeight; if (a < inner.scrollTop) inner.scrollTop = a; else if (b > inner.scrollTop + H) inner.scrollTop = b - H; }; return box;
}
const seg = (opts, get, set) => { const bs = opts.map((o, i) => h('button', { tap: () => { set(i); r.sync(); } }, o)), mark = h('i.mark'), r = h('div.seg.n' + opts.length, {}, mark, bs); r.sync = () => { const n = get(); bs.forEach((b, i) => cls(b, 'on', i === n)); mark.style.transform = `translateX(${n * 100}%)`; }; r.bs = bs; return r; };
const btn = (t, tap, c = '', o = {}) => h('button.b' + c, { tap, ...o }, h('span', {}, t));
const lab = (b, t) => fit(b.firstChild, t, b.max || 8);

// ---- 動き。transform と opacity だけを使う ----
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const anim = (e, frames, ms, o = {}) => e.animate(frames, { duration: calm.matches ? 1 : ms, easing: 'cubic-bezier(.2,.7,.2,1)', ...o });
const slideIn = (e, dx, dy = 0) => anim(e, [{ transform: `translate3d(${dx}px,${dy}px,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 200);

// ---- 知らせ。左から入る札。押せないので操作の邪魔をしない ----
let nq = [], nEl = null, nBusy = false;
const bindNotice = e => { nEl = e; };
function notice(t, kind = '') { if (nq.length > 4) nq.shift(); nq.push([t, kind]); if (!nBusy) next(); }
function next() { const n = nq.shift(); if (!n || !nEl) { nBusy = false; return; } nBusy = true; fit(nEl.firstChild, n[0], 22); nEl.className = 'note on ' + n[1]; anim(nEl, [{ transform: 'translateX(-102%)' }, { transform: 'none' }], 220); setTimeout(() => { const a = anim(nEl, [{ transform: 'none' }, { transform: 'translateX(-102%)' }], 180); a.onfinish = () => { nEl.className = 'note'; next(); }; }, nq.length ? 1500 : 2600); }

// ---- 確認。画面の下側にせり上がる ----
let host = null, shut = null; const dismiss = () => shut?.(), bindDialog = e => { host = e; };
function ask(title, body, opts) { dismiss(); return new Promise(done => { const close = v => { shut = null; anim(box, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 140).onfinish = () => { wrap.remove(); done(v); }; }; const box = h('div.ask', {}, h('div.ask-t', {}, title), h('div.ask-b', {}, body.map(l => fit(h('p'), l, 25))), h('div.acts', {}, opts.map(([t, v, c = '']) => btn(t, () => close(v), c)))), wrap = h('div.ask-w', {}, box); shut = () => { shut = null; wrap.remove(); done(opts[0][1]); }; host.append(wrap); anim(box, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 200); }); }
// 並んだ中から1つ選ぶ。rows = [値, 見出し, 補足]。補足がなければ2列に並べる
function choose(title, body, rows) { const two = !rows.some(r => r[2]); dismiss(); return new Promise(done => { const close = v => { shut = null; anim(box, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 140).onfinish = () => { wrap.remove(); done(v); }; }; const box = h('div.ask', {}, h('div.ask-t', {}, title), h('div.ask-b.one', {}, body.map(l => fit(h('p'), l, 25))), h('div.picks' + (two ? '.duo' : ''), {}, rows.map(([v, a, b]) => h('button.pick', { tap: () => close(v) }, fit(h('b'), a, two ? 9 : 5), two ? null : fit(h('span'), b, 18)))), h('div.acts', {}, btn('やめる', () => close(null), '', { se: 'back' }))), wrap = h('div.ask-w', {}, box); shut = () => { shut = null; wrap.remove(); done(null); }; host.append(wrap); anim(box, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 200); }); }
return { icon, svg, h, txt, cls, show, em, fit, num, list, scroller, seg, btn, lab, anim, slideIn, bindNotice, notice, bindDialog, dismiss, ask, choose };
});
