'use strict';
/* ===== 画面の土台。切り替え、上下の描き直し、敷物、知らせ ===== */
(() => {
  const S = SLP, { h, s, icon, G, num, setText, clear, fitAll, fit } = S, $ = id => document.getElementById(id);
  const UI = S.UI = { scr: {}, cur: '', fighting: false };
  const NAV = [['go', '出撃', 'go'], ['form', '編成', 'form'], ['hero', '冒険者', 'hero'], ['gear', '装備', 'gear'], ['call', '召喚', 'call'], ['book', '図鑑', 'book'], ['set', '設定', 'set']];
  const el = {}, mem = {}; let geo = { w: 390, h: 422, top: 47 }, scene = '', navs = {};

  const init = () => {
    for (const k of ['app', 'top', 'bg', 'fg', 'view', 'hud', 'toast', 'bot', 'panel', 'nav', 'sheet', 'probe']) el[k] = $(k);
    for (const [k, t, i] of NAV) el.nav.append(navs[k] = h('button', { tap: () => { if (!UI.fighting) go(k); }, 'aria-label': t }, icon(i), h('span', null, t)));
    el.title = h('div.grow.fit', null, h('span')); el.coin = h('span.n', null, '0'); el.stone = h('span.n', null, '0'); el.hud.append(el.title, h('div.cn.c1', null, icon('coin'), el.coin), h('div.cn.c2', null, icon('stone'), el.stone));
    el.tt = h('span'); el.toast.append(h('span.fit', null, el.tt)); S.stage.mount(el.fg); S.bindTaps(el.bot); layout();
  };
  /* 起動直後や回転で寸法が後から変わるので、その都度測り直す */
  const layout = () => {
    const r = el.top.getBoundingClientRect(), it = parseFloat(getComputedStyle(el.probe).paddingTop) || 0, w = Math.round(r.width), H = Math.round(r.height); const hud = el.hud.getBoundingClientRect().height; if (!w || !H) return;
    const same = geo.w === w && geo.h === H && geo.top === hud; geo = { w, h: H, top: hud, inset: it }; UI.geo = geo; const u = (hud - it) / 33; S.mapBox = [(hud + 34 * u) / H, 1 - 118 * u / H]; S.stage.size(w, H, hud); if (!same || !scene) { const k = scene; scene = ''; if (k) paint(k); if (UI.cur && !UI.fighting) draw(); else fitAll(el.app); }
  };
  const paint = key => { if (key === scene) return; scene = key; S.paint(el.bg, key, geo.w, geo.h, Math.min(2, window.devicePixelRatio || 1)); };

  /* 所持金は数えながら動かす */
  let shown = { coin: 0, stone: 0 }, tick = 0; const money = now => { const d = G.d; if (now) { shown.coin = d.coin; shown.stone = d.stone; } if (shown.coin === d.coin && shown.stone === d.stone) { setText(el.coin, num(d.coin)); setText(el.stone, num(d.stone)); return; } const a = { ...shown }, t0 = performance.now(); cancelAnimationFrame(tick); const f = t => { const k = Math.min(1, (t - t0) / 420); for (const q of ['coin', 'stone']) shown[q] = Math.round(a[q] + (d[q] - a[q]) * k); setText(el.coin, num(shown.coin)); setText(el.stone, num(shown.stone)); if (k < 1) tick = requestAnimationFrame(f); }; tick = requestAnimationFrame(f); };
  const title = t => { const p = el.title.firstChild; setText(p, t); fitAll(el.hud); };

  /* 上下を組み直す。一覧の位置は覚えておいて戻す */
  const keep = () => { const m = mem[UI.cur] = mem[UI.cur] || {}; for (const e of el.panel.querySelectorAll('[data-sc]')) m[e.dataset.sc] = e.scrollTop; };
  const draw = enter => {
    const c = UI.scr[UI.cur]; if (!c || UI.fighting) return; if (!enter) keep(); paint(typeof c.scene === 'function' ? c.scene() : c.scene || 'room'); title(typeof c.title === 'function' ? c.title() : c.title); money();
    clear(el.view); clear(el.panel); el.panel.className = enter ? 'enter' : ''; c.panel(el.panel); c.top && c.top(el.view); const m = mem[UI.cur] || {}; for (const e of el.panel.querySelectorAll('[data-sc]')) if (m[e.dataset.sc]) e.scrollTop = m[e.dataset.sc]; fitAll(el.app); snug(); marks();
  };
  /* 上半分で紋章と説明が重なる時は詰め、入りきらない行は隠す */
  const snug = () => { el.view.classList.remove('tight'); const a = el.view.querySelector('.who'), b = el.view.querySelector('.card'), x = el.panel.querySelector('.extra'); if (a && b && a.getBoundingClientRect().bottom > b.getBoundingClientRect().top) el.view.classList.add('tight'); for (const g of el.view.querySelectorAll('.gcard')) if (g.scrollHeight > g.clientHeight + 1) el.view.classList.add('tight'); if (x) { const X = x.getBoundingClientRect(); for (const r of x.children) { const q = r.getBoundingClientRect(); r.style.visibility = q.bottom > X.bottom + 1 || q.left > X.left + 4 ? 'hidden' : ''; } } };
  const redrawTop = () => { const c = UI.scr[UI.cur]; clear(el.view); c.top && c.top(el.view); fitAll(el.view); snug(); money(); };
  const go = (name, arg) => { if (UI.cur) keep(); S.stage.stop(); hide(); UI.cur = name; const c = UI.scr[name]; if (c.open) c.open(arg); for (const k in navs) navs[k].classList.toggle('sel', k === name); S.bgm('menu'); draw(true); };
  const marks = () => { const d = G.d; navs.hero.classList.toggle('dot', S.CHARS.some(c => S.canGrow(c.id))); navs.call.classList.toggle('dot', d.stone >= S.PULL * 10); navs.gear.classList.toggle('dot', Object.values(d.gear).some(g => g.nw && g.r >= 3)); };

  let tw = 0; const toast = (t, snd) => { setText(el.tt, t); el.tt._k = 0; el.tt.style.transform = ''; fitAll(el.toast); el.toast.classList.add('show'); clearTimeout(tw); tw = setTimeout(() => el.toast.classList.remove('show'), 1900); if (snd) S.sfx(snd); };

  /* 下半分に重ねる敷物 */
  let sh = null; const sheet = (ttl, build, onClose) => { sh = { ttl, build, onClose }; resheet(true); el.sheet.classList.add('show'); };
  const resheet = first => { if (!sh) return; const sc = first ? 0 : (el.sheet.querySelector('.sc') || {}).scrollTop; clear(el.sheet); el.sheet.append(h('div.shead', null, h('div.grow.fit', null, h('span', null, sh.ttl)), h('button', { tap: () => hide(), 'aria-label': '閉じる' }, icon('x')))); sh.build(el.sheet); const q = el.sheet.querySelector('.sc'); if (q && sc) q.scrollTop = sc; fitAll(el.sheet); };
  const hide = () => { if (!sh) return; const f = sh.onClose; sh = null; el.sheet.classList.remove('show'); f && f(); };
  const ask = (ttl, lines, yes, f, bad) => sheet(ttl, b => b.append(h('div.sc.pad', null, lines.map(t => h('p', null, t))), h('div.foot.two', null, btn('やめる', hide), btn(yes, () => { hide(); f(); }, bad ? 'bad' : 'main'))));

  /* ---------- 部品 ---------- */
  const btn = (t, tap, cls = '', o = {}) => h('button.btn' + (cls ? '.' + cls.split(' ').join('.') : ''), { tap, disabled: o.off, 'data-native': o.native, 'data-snd': o.snd, 'aria-label': o.label }, o.icon && icon(o.icon), t != null && h('span.fit', null, h('span', null, t)));
  const seg = (list, cur, f, cls = 'seg') => h('div.' + cls, null, list.map(([v, t, o = {}]) => h('button' + (v === cur ? '.sel' : '') + (o.dot ? '.dot' : '') + (o.cls || ''), { tap: () => f(v), disabled: o.off, 'aria-pressed': v === cur ? 'true' : 'false' }, o.icon && icon(o.icon), h('span', null, t))));
  const rar = r => h('span.rar.n', { css: { background: S.RCOL[r] } }, S.RAR[r]);
  const tile = (id, o = {}) => { const c = S.CMAP[id], x = G.d.ch[id]; return h('button.tile' + (o.sel ? '.sel' : '') + (x.got ? '' : '.off') + (o.in ? '.in' : ''), { tap: o.tap, 'data-id': id, 'aria-label': c.name }, S.crest(c), h('span.fit.c', null, h('span', null, c.name)), h('span.fit.c.n', null, h('span', null, x.got ? 'Lv' + x.lv : `欠片${Math.min(999, x.sh)}/${S.JOIN}`)), o.mark && h('span.mk', null, o.mark), S.canGrow(id) && h('i.nw')); };
  const gtile = (gid, o = {}) => { const g = G.d.gear[gid]; return h('button.gtile' + (o.sel ? '.sel' : ''), { tap: o.tap, 'data-id': gid, css: { '--c': S.RCOL[g.r] }, 'aria-label': S.SMAP[g.set].parts[g.s] }, S.gearIcon(g.set, g.s, g.r), g.e > 0 && h('b.e.n', null, '+' + g.e), o.by && S.crest(S.CMAP[o.by], 'w'), g.lk && icon('lock', 'lk'), g.nw && !o.by && h('i.nw')); };
  const cn = (k, v) => h('span', null, icon(k), h('b.n', null, num(v)));
  const statList = (v, w) => [['HP', v.hp], ['ATK', v.atk], ['DEF', v.def], ['INT', v.int], ['RES', v.res], ['SPD', v.spd], ['AVD', v.avd, 1], ['CRT', v.crt, 1], ['CRT.D', v.crd, 1]].map(([n, x, p]) => h('div', null, h('span', null, n), h('b.n', null, num(x) + (p ? '%' : ''))));

  /* ---------- 冒険者一覧の並べ替えと絞り込み。編成と冒険者で共有 ---------- */
  const F = { sort: 'pow', el: null, cls: null, race: null, rar: null, got: false };
  const SORT = { pow: '強さ', lv: 'Lv', rar: 'レア度', el: '属性' };
  const heroes = got => { const d = G.d; let L = S.CHARS.filter(c => (!(got || F.got) || d.ch[c.id].got) && (F.el == null || c.el === F.el) && (F.cls == null || c.cls === F.cls) && (F.race == null || c.race === F.race) && (F.rar == null || c.rar === F.rar)); const pw = c => S.unit(c.id).pow, k = { pow: (a, b) => pw(b) - pw(a), lv: (a, b) => d.ch[b.id].lv - d.ch[a.id].lv || pw(b) - pw(a), rar: (a, b) => b.rar - a.rar || pw(b) - pw(a), el: (a, b) => S.EL.indexOf(a.el) - S.EL.indexOf(b.el) || pw(b) - pw(a) }[F.sort]; return L.sort((a, b) => (d.ch[b.id].got - d.ch[a.id].got) || k(a, b)); };
  const filterOn = () => F.el != null || F.cls != null || F.race != null || F.rar != null || F.got;
  const filterBtn = () => btn(filterOn() ? '絞込中' : '絞り込み', () => sheet('並べ替えと絞り込み', b => {
    const line = (t, k, L) => h('div.r', null, h('span.sub', null, t), seg([[null, '全'], ...L], F[k], v => { F[k] = v; resheet(); })); const up = f => () => { f(); resheet(); };
    b.append(h('div.sc.fl', null, h('div.r', null, h('span.sub', null, '順番'), seg(Object.entries(SORT), F.sort, v => { F.sort = v; resheet(); })), line('属性', 'el', S.EL.map(e => [e, S.ELEM[e][0]])), h('div.r', null, h('span.sub', null, 'クラス'), h('div.seg4', null, seg([[null, '全'], ...Object.keys(S.CLS).map(c => [c, S.CLS[c][0]])], F.cls, v => { F.cls = v; resheet(); }))), line('種族', 'race', Object.keys(S.RACE).map(r => [r, S.RACE[r]])), line('レア', 'rar', S.RAR.map((r, i) => [i, r])), h('div.r', null, h('span.sub', null, '表示'), seg([[false, '全員'], [true, '仲間だけ']], F.got, v => { F.got = v; resheet(); }))),
      h('div.foot.two', null, btn('元に戻す', up(() => { F.el = F.cls = F.race = F.rar = null; F.got = false; F.sort = 'pow'; })), btn('決める', hide, 'main')));
  }, () => draw()), 's');
  Object.assign(UI, { init, layout, paint, go, draw, redrawTop, toast, sheet, resheet, hide, ask, btn, seg, rar, tile, gtile, cn, statList, heroes, filterBtn, title, money, el, marks, F });
})();
