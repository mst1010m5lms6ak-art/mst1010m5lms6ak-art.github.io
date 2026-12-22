// 画面の切り替え、境目の帯、下の札、冒険者一覧の共通部分。
SL('ui', ['kit', 'art', 'rules', 'state', 'acts', 'audio', 'run'], ({ h, txt, cls, show, fit, num, seg, icon, anim, bindNotice, bindDialog }, { setIcon, landscape, mix }, { JOBS, power, WORLD, ZONES, FRONT, zr }, { G, partyOf }, { canPromote }, { se }, { setHold, visitors }) => {
// 見ている土地に合わせて、空の色・操作台の色・枠を替える
const root = document.documentElement;
const ui = { cur: '', region: r => { if (ui._r === r) return; ui._r = r; const c = WORLD[r].c, s = root.style; s.setProperty('--r0', c[0]); s.setProperty('--r1', c[1]); s.setProperty('--r2', c[2]); const k = parseInt(c[1].slice(1, 3), 16) > parseInt(c[1].slice(5), 16) ? .04 : .14; s.setProperty('--low', mix('#d3dade', c[1], k)); s.setProperty('--lrule', mix('#a9b5bc', c[1], k)); root.className = 's-' + WORLD[r].s; } };
// 上半分の中身を濃い板にまとめ、下にその土地の景色を置く
const put = (top, ...kids) => { const r = ui._r ?? 0; if (top._land !== r || !top._sheet) { top._land = r; top._sheet = h('div.sheet'); top.replaceChildren(top._sheet, h('div.lands', {}, landscape(r))); } top._sheet.replaceChildren(...kids.flat().filter(Boolean)); };
// 雇用の画面を開いている間は応募者を入れ替えない
setHold(() => ui.cur === 'hire');
const S = {}; const TAB = [['field', '戦況'], ['roster', '名簿'], ['hire', '雇用'], ['craft', '製造'], ['book', '図鑑'], ['gear', '設定']]; const HOME = { dest: 'field', form: 'field', member: 'roster' };
const topBox = h('div.top'), lowBox = h('div.low'), note = h('div.note', {}, h('span')), gold = h('b.gold'), goldW = h('span.gold-w', {}, icon('coin'), gold, h('em', {}, '銭')), band = h('div.band', {}, h('div.note-w', {}, note), goldW), tabs = TAB.map(([k, t]) => { const e = h('button.tab', { tap: () => go(k), 'aria-label': t }, icon(k), h('span', {}, t), h('i.dot')); e.k = k; return e; }), tabMark = h('i.tabmark'), nav = h('nav.nav', {}, tabMark, tabs);
const shell = h('div.shell', {}, topBox, band, lowBox, nav);
bindNotice(note); bindDialog(lowBox);
function register(k, s) { S[k] = s; s.top.hidden = s.low.hidden = true; topBox.append(s.top); lowBox.append(s.low); }
const depth = k => HOME[k] ? 1 : 0, order = k => TAB.findIndex(t => t[0] === (HOME[k] || k));
function go(k, arg) {
  const from = ui.cur; if (from === k && !arg) { S[k].again?.(); return; } if (from) { const o = S[from]; o._st = [...o.low.querySelectorAll('.list')].map(e => e.scrollTop); o.leave?.(); o.top.hidden = o.low.hidden = true; if (from === 'hire') { ui.cur = ''; visitors(); } }
  ui.cur = k; if (['roster', 'member', 'hire', 'gear'].includes(k)) ui.region(zr(G.parties[0].z)); const s = S[k]; s.top.hidden = s.low.hidden = false; s.enter(arg); if (s._st && !arg) [...s.low.querySelectorAll('.list')].forEach((e, i) => { e.scrollTop = s._st[i] || 0; });
  const i = order(k); tabs.forEach((t, j) => cls(t, 'on', j === i)); tabMark.style.transform = `translateX(${i * 100}%)`;
  if (from) { const dx = depth(k) !== depth(from) ? (depth(k) > depth(from) ? 28 : -28) : order(k) > order(from) ? 28 : -28; anim(s.low, [{ transform: `translate3d(${dx}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 190); anim(s.top, [{ transform: 'translate3d(0,-10px,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220); }
  sync();
}
let gv = -1; function sync() { if (gv !== G.gold) { gv = G.gold; txt(gold, num(G.gold)); } cls(tabs[1], 'has', G.adv.some(canPromote)); cls(tabs[2], 'has', G.cand.some(c => c.u >= 0)); cls(tabs[0], 'has', ui.cur !== 'field' && G.parties.some(p => p.res && !p.run)); }
const each = (m, ...a) => { S[ui.cur]?.[m]?.(...a); sync(); };
const screen = k => S[k];

// ---- 冒険者の並び ----
const SORT = [['強さ順', (a, b) => power(b) - power(a)], ['Lv順', (a, b) => b.lv - a.lv], ['職業順', (a, b) => JOBS[a.job].line - JOBS[b.job].line || b.job - a.job], ['属性順', (a, b) => '炎水風光闇無'.indexOf(a.el) - '炎水風光闇無'.indexOf(b.el)], ['部隊順', (a, b) => (partyOf(a.id) + 5) % 5 - (partyOf(b.id) + 5) % 5]]; let so = 0;
const nextSort = () => { so = (so + 1) % SORT.length; }; const sortName = () => SORT[so][0]; const sortAdv = l => l.slice().sort((a, b) => b.lock - a.lock || SORT[so][1](a, b) || a.id - b.id); // 印を付けた者がいつも上
function advRow(a, tap) {
  const ic = icon(a.el), n = h('b'), j = h('span'), lv = h('em'), p = h('span.pw'), tag = h('span.tg'), pin = icon('pin', 'ic pin'), e = h('button.arow', { tap }, ic, n, j, lv, p, tag, pin);
  e.put = (a, t, alert) => { setIcon(ic, a.el); pin.style.display = a.lock ? '' : 'none'; fit(n, a.name, 5.8); fit(j, JOBS[a.job].name, 5); txt(lv, 'Lv' + a.lv); txt(p, power(a)); fit(tag, t || '', 4.2); cls(tag, 'al', !!alert); }; return e;
}
// ---- 土地の送り。裏が開いたら表と裏の札が付く ----
const lastR = () => zr(Math.min(ZONES - 1, G.top));
function stepper(get, set) {
  const n = h('b.rn'), p = h('button.step', { tap: () => mv(-1), 'aria-label': '前の土地' }, icon('prev')), q = h('button.step', { tap: () => mv(1), 'aria-label': '次の土地' }, icon('next')), half = seg(['表', '裏'], () => get() < 12 ? 0 : 1, i => { const v = get(), t = Math.min(lastR(), v % 12 + i * 12); if (t !== v) set(t, i ? 1 : -1); }), e = h('div.stepw', {}, half, h('div.stepper', {}, p, n, q));
  const mv = d => { const v = get() + d; if (v < 0 || v > lastR()) return; set(v, d); };
  e.sync = () => { const r = get(); show(half, G.top >= FRONT); half.sync(); fit(n, WORLD[r].n, 10); cls(p, 'off', r <= 0); cls(q, 'off', r >= lastR()); }; return e;
}
return { ui, put, shell, register, go, sync, each, screen, nextSort, sortName, sortAdv, advRow, lastR, stepper };
});
