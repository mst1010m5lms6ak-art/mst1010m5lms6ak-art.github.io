// 名簿・冒険者ごとの画面・雇用・製造・図鑑・設定。
SL('ui-menu', ['kit', 'art', 'rules', 'state', 'acts', 'ui', 'run', 'audio'], ({ h, txt, cls, show, fit, num, list, scroller, seg, btn, lab, slideIn, notice, ask, choose, icon, svg, em }, { setIcon, itemIcon, tint, untint }, { WORLD, ROLES, WEAK, zr, zk, zoneName, zoneEnemies, matName, matDesc, item, itemIds, dropOf, recipe, canWear, fxText, passText, skText, skShort, cellText, JOBS, UNIQUES, U_TITLE, TRAITS, passive, STATS, WEAPONS, ARMORS, stats, power, skillsOf, passivesOf, board, COLS, ROWS, START, SHEET_COST, freePts, canOpen, nextJobs, xpNeed, TIER_LV, MAX_LV, ENEMIES, ZONES, refLv, MOVES, FIND_FX, setInfo, pathTo, TEAMS, TEAM_ALL, TEAM_SAME }, { G, byId, partyOf, partyCount, capacity, worn, save, exportText, importText, wipe, adopt }, A, { go, ui, put, advRow, sortAdv, nextSort, sortName, sync, stepper, lastR }, { depart, members }, { se, volume, remake }) => {
const KIND = ['武器', '防具', '装飾品'], TIER = ['下級', '上級', '最上級'], SHEET = ['一枚目', '二枚目', '三枚目'];
const kv = (k, v, c = '') => h('div.kv' + c, {}, h('span', {}, k), h('b', {}, v));
const line = (t, c = 'p', n = 25) => fit(h(c), t, n);
// 長い文を、句読点を目安に2行までに分ける
const para = (t, c = 'p.dim', n = 27) => { if (em(t) <= n) return [line(t, c, n)]; let k = 0, best = 0, w = 0; for (const ch of t) { w += em(ch); k += ch.length; if (w > n) break; if ('。、」'.includes(ch) && w > n * .4) best = k; } return [line(t.slice(0, best || k - 1), c, n), line(t.slice(best || k - 1), c, n)]; };
const itemLines = it => { const o = it.st.map((v, i) => v ? `${STATS[i]}+${v}` : '').filter(Boolean); if (it.crt) o.push(`会心率+${it.crt}%`); for (const f of it.fx) o.push(fxText(f)); return o; };
const statGrid = (a, was) => { const s = stats(a), v = [...s.st.map(String), s.crt + '%', s.crd + '%'], o = was ? [...was.st.map(String), was.crt + '%', was.crd + '%'] : v; return h('div.sg', {}, [...STATS, 'CRT', 'CRT.D'].map((k, i) => h('span' + (parseFloat(v[i]) > parseFloat(o[i]) ? '.up' : parseFloat(v[i]) < parseFloat(o[i]) ? '.dn' : ''), {}, h('i', {}, k), was?.diff && v[i] !== o[i] ? h('em', {}, sgn(parseInt(v[i]) - parseInt(o[i]))) : null, h('b', {}, v[i])))); };
const sgn = n => (n > 0 ? '+' : '') + n;
// 同じ土地の3つをそろえた時の効果。あといくつかも添える
const setLine = (r, eq) => { const s = setInfo(r), n = eq.filter(e => e != null && item(e).r === r).length; return line(`一式「${s.n}」${s.fx.map(fxText).join('、')}${n < 3 ? `　あと${3 - n}つ` : ''}`, n < 3 ? 'p.dim' : 'p.okk', 25); };
const headOf = a => { const nm = fit(h('div.nm'), a.name, 11), j = JOBS[a.job]; return h('div.mh', {}, icon(a.el, 'ic huge'), h('div', {}, h('div.nml', {}, nm, a.u >= 0 ? h('span.ut', {}, U_TITLE[a.u]) : null, a.lock ? icon('pin', 'ic pn1') : null), fit(h('div.sub2'), `${TIER[j.tier]}職 ${j.name}　Lv${a.lv}　強さ${power(a)}`, 22))); };

// ---------------- 名簿 ----------------
const roster = (() => {
  let cur = 0; const top = h('div.t-pad'), sc = scroller(), cnt = h('span.cnt'), so = btn('', () => { nextSort(); draw(); sc.toTop(); }, '.small'); so.max = 6; const go1 = t => () => { if (byId(cur)) go('member', { id: cur, tab: t }); };
  const all = btn('全員に装備', () => { const n = G.adv.slice().sort((a, b) => power(b) - power(a)).filter(a => A.autoEquip(a)).length; save(); notice(n ? `${n}人の装備を替えた` : '替える装備はない'); draw(); }, '.small'); all.max = 6;
  const bPin = btn('印', () => { const a = byId(cur); a.lock = !a.lock; save(); notice(a.lock ? `${a.name}に印を付けた。いつも上に並び、解雇できない` : `${a.name}の印を外した`); draw(); sc.inner.scrollTop = Math.max(0, sc.inner._k.get(cur).offsetTop - sc.inner.clientHeight / 2); }, '.small'); bPin.max = 5;
  const low = h('div.l-list', {}, h('div.bar3', {}, cnt, so, bPin, all), sc, h('div.acts.four', {}, btn('装備', go1(0)), btn('才能', go1(1)), btn('技', go1(2)), btn('転職', go1(3))));
  function draw() {
    const l = sortAdv(G.adv); if (!byId(cur)) cur = l[0].id; txt(cnt, `${G.adv.length}/${capacity()}人`); lab(so, sortName()); list(sc.inner, l, a => a.id, a => advRow(a, () => { cur = a.id; draw(); }), (e, a) => { const q = partyOf(a.id), pr = A.canPromote(a), f = freePts(a); e.put(a, pr ? '転職可' : f > 0 ? `才能${f}` : q >= 0 ? `第${q + 1}部隊` : '', pr); cls(e, 'on', a.id === cur); }); sc.measure();
    const a = byId(cur); lab(bPin, a.lock ? '印を外す' : '印を付ける'); put(top, headOf(a), statGrid(a), xpBar(a), line(`個性「${passive(TRAITS[a.trait]).name}」${passText(passive(TRAITS[a.trait]))}`, 'p', 25), ...para(a.u >= 0 ? UNIQUES[a.u][8] : JOBS[a.job].desc), h('div.eqs', {}, [0, 1, 2].map(k => h('div', {}, h('i', {}, KIND[k]), fit(h('b'), a.eq[k] != null ? item(a.eq[k]).name : 'なし', 12)))));
  }
  return { top, low, enter: draw, draw, change: draw, get cur() { return cur; }, set cur(v) { cur = v; } };
})();
const xpBar = a => { const r = a.lv >= MAX_LV ? 1 : a.xp / xpNeed(a.lv), f = h('i'); f.style.transform = `scaleX(${r})`; return h('div.xp', {}, h('span', {}, '経験値'), h('div', {}, f), h('b', {}, a.lv >= MAX_LV ? '上限' : `あと${num(xpNeed(a.lv) - a.xp)}`)); };

// ---------------- 冒険者（装備・才能・技・転職） ----------------
const member = (() => {
  let id = 0, tab = 0, slot = 0, sheet = 0, at = START, pick = 0, jobSel = -1, was = null, trial = null; const top = h('div.t-pad'), body = h('div.mbody'), tabs = seg(['装備', '才能', '技', '転職'], () => tab, i => { tab = i; was = null; draw(true); }), acts = h('div.acts');
  const low = h('div.l-list', {}, tabs, body, acts), a = () => byId(id);
  const move = d => { const l = sortAdv(G.adv), i = l.findIndex(x => x.id === id); id = l[(i + d + l.length) % l.length].id; roster.cur = id; was = trial = null; draw(true); slideIn(body, d * 26); slideIn(top, d * 14); };
  const bBack = () => btn('戻る', () => go('roster'), '', { se: 'back' }), bPrev = () => h('button.b.arrow', { tap: () => move(-1), 'aria-label': '前の人' }, icon('prev')), bNext = () => h('button.b.arrow', { tap: () => move(1), 'aria-label': '次の人' }, icon('next'));
  // 装備
  const slots = [0, 1, 2].map(k => h('button.slot', { tap: () => { slot = k; was = trial = null; draw(); esc.toTop(); } }, h('b', {}, KIND[k]), h('span'))), esc = scroller(), eqP = h('div.pane', {}, h('div.slots.three', {}, slots), esc);
  const wear = i => { const x = a(), w = stats(x); A.equip(x, slot, x.eq[slot] === i ? null : i); was = w; trial = null; se('equip'); save(); draw(); };
  function eq(x) {
    slots.forEach((e, k) => { fit(e.children[1], x.eq[k] != null ? item(x.eq[k]).name : 'なし', 8); cls(e, 'on', k === slot); }); const base = power(x), test = i => { const o = x.eq[slot]; x.eq[slot] = i; const p = power(x); x.eq[slot] = o; return p - base; };
    const ids = Object.keys(G.gear).map(Number).filter(i => Math.floor(i / 1000) === slot && canWear(x, i) && (A.free(i) > 0 || x.eq[slot] === i)).sort((p, q) => item(q).r - item(p).r || p - q); const sel = trial != null && ids.includes(trial) ? trial : x.eq[slot] ?? ids[0] ?? null, worn1 = sel != null && x.eq[slot] === sel, y = { ...x, eq: x.eq.map((e, k) => k === slot ? sel : e) }; list(esc.inner, ids.length ? ids : [-1], i => i, i => i < 0 ? h('p.none', {}, '着けられる品がない。製造で作れる') : h('button.irow', { tap: () => { trial = i; was = null; draw(); } }, tint(icon(itemIcon(i)), item(i).r), h('b'), h('span'), h('em')), (e, i) => { if (i < 0) return; const it = item(i), on = x.eq[slot] === i, d = on ? 0 : test(i); fit(e.children[1], it.name, 8); fit(e.children[2], itemLines(it).join(' '), 11.4); txt(e.children[3], on ? '装備中' : (d >= 0 ? '+' : '') + d); cls(e, 'on', i === sel); cls(e, 'worse', d < 0); }); esc.measure();
    const it = sel != null ? item(sel) : null; put(top, headOf(x), worn1 || sel == null ? statGrid(x, was) : statGrid(y, { ...stats(x), diff: true }), h('div.info', {}, it ? [fit(h('b'), worn1 ? it.name : `${it.name}に替えると`, 18), line(itemLines(it).join('、')), line(it.desc, 'p.dim'), setLine(it.r, y.eq)] : [h('b', {}, `${KIND[slot]}なし`), line(slot === 0 ? `${JOBS[x.job].name}が持てるのは${WEAPONS[JOBS[x.job].weapon]}` : slot === 1 ? `${JOBS[x.job].name}が着られるのは${ARMORS[JOBS[x.job].armor]}` : '装飾品は誰でも着けられる', 'p.dim')]));
    acts.replaceChildren(bBack(), bPrev(), bNext(), btn('おまかせ', () => { const w = stats(x); if (A.autoEquip(x)) { was = w; se('equip'); save(); } else notice('今の装備がいちばん強い'); trial = null; draw(); }), btn(worn1 ? '外す' : '着ける', () => wear(sel), sel == null ? '.off' : worn1 ? '' : '.main', { se: null }));
  }
  // 才能
  const sheets = seg(SHEET, () => sheet, i => { sheet = i; at = START; draw(); }), grid = h('div.board'), bdP = h('div.pane', {}, sheets, grid);
  function bd(x) {
    const B = board(x)[sheet], tier = JOBS[x.job].tier, open = x.open[sheet]; grid.replaceChildren(boardArt(x, sheet, at, c => { at = c; draw(); })); const c = B.get(at) || B.get(START), got = open.includes(c.at), cost = SHEET_COST[sheet], way = pathTo(x, sheet, c.at), need = way.length * cost, able = !got && tier >= sheet && need <= freePts(x);
    put(top, headOf(x), statGrid(x, was), h('div.info', {}, h('b', {}, `${c.s ? '技' : 'パッシブ'}「${c.name}」`), ...wrapFx(cellText(c)), line(c.s ? `SP${c.s.cost}　${c.s.el === '武' ? '武器の属性' : c.s.el === '無' ? '属性なし' : c.s.el}` : 'いつも効く', 'p.dim'), line(got ? '開いている' : tier < sheet ? `${TIER[sheet]}職になると開けられる` : `${way.length > 1 ? `ここまで${way.length}マス、` : ''}${need}点。残り${freePts(x)}点`, 'p.dim')));
    const b = btn('開ける', () => { const w = stats(x); if (A.openPath(x, sheet, c.at)) { was = w; se('open'); save(); draw(); } }, able ? '.main' : '.off', { se: null }); b.max = 4; lab(b, got ? '済み' : way.length > 1 ? `${way.length}マス開く` : '開ける'); acts.replaceChildren(bBack(), bPrev(), bNext(), btn('おまかせ', () => { const w = stats(x), n = A.autoBoard(x); if (n) { was = w; se('open'); save(); } else notice('開けられる才能がない'); draw(); }), b);
  }
  // 技
  const ssc = scroller(), skP = h('div.pane', {}, ssc);
  function sk(x) {
    const S = skillsOf(x).map(s => ({ n: s.s.name, d: skText(s.s), t: `SP${s.s.cost}`, el: s.s.el === '武' ? '武器の属性' : s.s.el, lv: s.lv, ok: s.ok, f: s.job === -1 ? '固有' : s.job === -2 ? '才能' : JOBS[s.job].name, k: '技', off: x.off.includes(s.s.name) })), P = passivesOf(x).map(p => ({ n: p.p.name, d: passText(p.p), t: '常時', lv: p.lv, ok: p.ok, f: p.from, k: '常' })), l = [...S, ...P]; if (pick >= l.length) pick = 0; const c = l[pick];
    list(ssc.inner, l.map((v, i) => ({ ...v, i })), v => v.i, v => h('button.srow', { tap: () => { pick = v.i; draw(); } }, h('i'), h('b'), h('span'), h('em')), (e, v) => { txt(e.children[0], v.k); cls(e, 'ps', v.k !== '技'); fit(e.children[1], v.n, 8); fit(e.children[2], v.f, 5); txt(e.children[3], !v.ok ? `Lv${v.lv}で習得` : v.off ? '使わない' : v.t); cls(e, 'on', v.i === pick); cls(e, 'dim', !v.ok); cls(e, 'cut', !!v.off); }); ssc.measure();
    put(top, headOf(x), statGrid(x), h('div.info', {}, h('b', {}, c.n), ...wrapFx(c.d), line(c.k === '技' ? `${c.t}　${c.el === '無' || c.el === '-' || !c.el ? '属性なし' : c.el}　${c.f}` : c.f, 'p.dim'), c.k === '技' ? line(!c.ok ? `Lv${c.lv}になると覚える` : c.off ? '戦闘では使わない' : '戦闘で使う', c.off ? 'p.ng' : 'p.dim') : null));
    const t = c.k === '技', b = btn('', () => { const on = A.toggle(x, c.n); se(on ? 'open' : 'back'); save(); draw(); }, t && c.ok ? (c.off ? '.main' : '') : '.off', { se: null }); b.max = 8; lab(b, !t ? 'いつも効く' : !c.ok ? '習得前' : c.off ? '使う' : '使わない'); acts.replaceChildren(bBack(), bPrev(), bNext(), b);
  }
  // 転職と解雇
  const jbx = h('div.jobs'), jbP = h('div.pane', {}, jbx);
  function jb(x) {
    const js = nextJobs(x), can = A.canPromote(x), t = JOBS[x.job].tier; if (!js.includes(jobSel)) jobSel = js[0] ?? -1; list(jbx, js.length ? js : [-1], j => j, j => j < 0 ? h('p.none', {}, 'これより上の職はない') : h('button.jrow', { tap: () => { jobSel = j; draw(); } }, h('b'), h('span'), h('p')), (e, j) => { if (j < 0) return; const o = JOBS[j]; fit(e.children[0], o.name, 7); txt(e.children[1], `${WEAPONS[o.weapon]}・${ARMORS[o.armor]}`); fit(e.children[2], o.desc, 23); cls(e, 'on', j === jobSel); });
    if (jobSel < 0) put(top, headOf(x), statGrid(x), h('div.info', {}, h('b', {}, JOBS[x.job].name), line(JOBS[x.job].desc))); else { const o = JOBS[jobSel], y = { ...x, job: jobSel }; put(top, headOf(x), statGrid(y, stats(x)), h('div.info', {}, h('b', {}, `${o.name}になると`), line(o.skills.map(s => s.split('/')[0]).join('、') + 'を覚えていく'), line(can ? '覚えた技はすべて残る' : `Lv${TIER_LV[t + 1]}から転職できる`, 'p.dim'))); }
    const b = btn('転職する', async () => { const o = JOBS[jobSel], lose = [0, 1].some(k => x.eq[k] != null && !canWear({ job: jobSel }, x.eq[k])); if (!await ask(`${x.name}を${o.name}に`, ['一度決めると元の職には戻れない。', lose ? '持てなくなる装備は外れる。' : '今の装備はそのまま使える。'], [['やめる', 0], ['転職する', 1, '.main']])) return; if (A.promote(x, jobSel)) { se('fanfare'); notice(`${x.name}が${o.name}になった`, 'big'); save(); draw(); slideIn(top, 0, 18); } }, can && jobSel >= 0 ? '.main' : '.off');
    acts.replaceChildren(bBack(), bPrev(), bNext(), btn('解雇', async () => { if (x.lock) { se('no'); notice('印の付いた冒険者は解雇できない'); return; } if (A.busy(x)) { se('no'); notice('派遣中は解雇できない'); return; } if (G.adv.length <= 1) { se('no'); notice('最後の一人は手放せない'); return; } if (!await ask(`${x.name}を解雇する`, ['名簿から消え、戻ってこない。', '装備は倉庫に残る。'], [['やめる', 0], ['解雇する', 1, '.bad']])) return; A.dismiss(x.id); se('back'); save(); notice(`${x.name}が去った`); go('roster'); }), b);
  }
  const P = [eqP, bdP, skP, jbP], R = [eq, bd, sk, jb];
  function draw(fresh) { const x = a(); if (!x) { go('roster'); return; } if (fresh) { pick = 0; at = START; jobSel = -1; trial = null; } if (body.firstChild !== P[tab]) body.replaceChildren(P[tab]); tabs.sync(); sheets.sync(); R[tab](x); sync(); }
  return { top, low, enter(o) { if (o) { id = o.id; tab = o.tab; } was = null; sheet = 0; draw(true); }, change() { draw(); } };
})();
const wrapFx = d => { const p = d.split('、'), o = []; let c = ''; for (const w of p) { const n = c ? c + '、' + w : w; if (em(n) > 24 && c) { o.push(c); c = w; } else c = n; } if (c) o.push(c); return o.slice(0, 3).map(t => line(t)); };
// 才能盤の絵。技は六角、パッシブは四角。tap を渡すと押せる盤になる
function boardArt(x, t, at, tap) {
  const B = board(x)[t], open = x.open[t], way = pathTo(x, t, at), W = 74, H = 39, px = c => (c % COLS) * W + W / 2, py = c => Math.floor(c / COLS) * H + H / 2, g = [], seen = new Set();
  for (const c of B.values()) for (const l of c.links) { const k = Math.min(c.at, l) + '-' + Math.max(c.at, l); if (seen.has(k)) continue; seen.add(k); g.push(svg('path', { d: `M${px(c.at)} ${py(c.at)}L${px(l)} ${py(l)}`, class: 'ln' + (open.includes(c.at) && open.includes(l) ? ' on' : (way.includes(c.at) || open.includes(c.at)) && (way.includes(l) || open.includes(l)) ? ' go' : '') })); }
  for (const c of B.values()) {
    const s = open.includes(c.at) ? ' got' : way.length > 1 && way.includes(c.at) ? ' can way' : tap && canOpen(x, t, c.at) ? ' can' : '', X = px(c.at), Y = py(c.at), w = 33, hh = 16, q = c.s ? 9 : 4, nm = c.name, cut = nm.length > 5 ? Math.ceil(nm.length / 2) : nm.length, ls = [nm.slice(0, cut), nm.slice(cut)].filter(Boolean);
    const n = svg('g', { class: 'cell' + (c.s ? ' sk' : ' ps') + s + (c.at === at ? ' at' : '') }, [tap ? svg('rect', { x: X - W / 2, y: Y - H / 2, width: W, height: H, fill: 'transparent' }) : null, svg('path', { d: c.s ? `M${X - w} ${Y}L${X - w + q} ${Y - hh}H${X + w - q}L${X + w} ${Y}L${X + w - q} ${Y + hh}H${X - w + q}z` : `M${X - w + q} ${Y - hh}H${X + w - q}L${X + w} ${Y - hh + q}V${Y + hh - q}L${X + w - q} ${Y + hh}H${X - w + q}L${X - w} ${Y + hh - q}V${Y - hh + q}z` }), c.at === START ? svg('path', { class: 'st', d: `M${X - 5} ${Y - hh}h10l-5 5z` }) : null, ...ls.map((l, i) => { const e = svg('text', { x: X, y: Y + (ls.length > 1 ? i * 12 - 2 : 4), 'text-anchor': 'middle' }); e.textContent = l; return e; })]);
    if (tap) n.addEventListener('click', () => { se('tap'); tap(c.at); }); g.push(n);
  }
  return svg('svg', { viewBox: `0 0 ${COLS * W} ${ROWS * H}`, class: 'bsvg' }, g);
}

// ---------------- 雇用 ----------------
const hire = (() => {
  let cur = 0, mode = 0, cell = -1; const top = h('div.t-pad'), sc = scroller(), md = seg(['人物', '一枚目', '二枚目', '三枚目'], () => mode, i => { mode = i; cell = -1; draw(); sc.toTop(); }), bRe = btn('募集し直す', async () => { const p = A.rerollPrice(); if (G.gold < p) { se('no'); notice(`募集には${num(p)}銭かかる`); return; } A.reroll(); se('paper'); save(); cur = 0; draw(); sc.toTop(); slideIn(sc, 0, 14); }), bOk = btn('雇う', () => { const a = G.cand.find(c => c.id === cur); if (!a) return; const r = A.hire(cur); if (r === 'ok') { se('hire'); notice(a.u >= 0 ? `${a.name}「${UNIQUES[a.u][9]}」` : `${a.name}が加わった`, 'big'); save(); draw(); } else { se('no'); notice(r === 'full' ? '定員いっぱい。先の土地へ進むと増える' : 'お金が足りない'); } }, '.main', { se: null }); bOk.max = 9; bRe.max = 9;
  const low = h('div.l-list', {}, md, sc, h('div.acts.two', {}, bRe, bOk));
  function draw() {
    sync(); if (!G.cand.find(c => c.id === cur)) cur = G.cand[0]?.id || 0; md.sync(); const a = G.cand.find(c => c.id === cur), p = a ? A.price(a) : 0;
    lab(bRe, `募集し直す ${num(A.rerollPrice())}銭`); lab(bOk, a ? `雇う ${num(p)}銭` : '雇う'); cls(bOk, 'off', !a);
    if (mode && a) { // 才能盤の中身を、雇う前にすべて読める
      const t = mode - 1, cs = [...board(a)[t].values()].sort((x, y) => !x.s - !y.s || x.dist - y.dist); if (!cs.some(c => c.at === cell)) cell = cs[0].at;
      list(sc.inner, cs, c => 'c' + a.id + '-' + t + '-' + c.at, c => h('button.srow.wide', { tap: () => { cell = c.at; draw(); } }, h('i'), h('b'), h('span')), (e, c) => { txt(e.children[0], c.s ? '技' : '常'); cls(e, 'ps', !c.s); fit(e.children[1], c.name, 7.5); fit(e.children[2], c.s ? skShort(c.s) : passText(c.p), 15.4); cls(e, 'on', c.at === cell); }); sc.measure();
      const c = board(a)[t].get(cell); put(top, fit(h('div.nm.s'), `${a.name}の才能盤　${SHEET[t]}`, 17), h('div.bigb', {}, boardArt(a, t, cell)), h('div.info', {}, h('b', {}, `${c.s ? '技' : 'パッシブ'}「${c.name}」`), ...wrapFx(cellText(c)), line(`真ん中から${pathTo(a, t, cell).length}マス、${pathTo(a, t, cell).length * SHEET_COST[t]}点。盤は${cs.length}マス`, 'p.dim'))); return;
    }
    list(sc.inner, G.cand.length ? G.cand : [{ id: 0 }], c => c.id, c => c.id ? advRow(c, () => { cur = c.id; draw(); }) : h('p.none', {}, '今は誰も来ていない'), (e, c) => { if (!c.id) return; e.put(c, num(A.price(c)) + '銭', c.u >= 0); cls(e, 'on', c.id === cur); cls(e, 'poor', A.price(c) > G.gold); }); sc.measure(); if (!a) { put(top, h('p.lead', {}, '応募者は全員雇った。'), h('p.dim', {}, '部隊が3周するか、募集し直すと次が来る')); return; }
    const tr = passive(TRAITS[a.trait]); put(top, headOf(a), statGrid(a), h('div.info', {}, line(`個性「${tr.name}」${passText(tr)}`), a.u >= 0 ? [line(`固有技「${UNIQUES[a.u][6].split('/')[0]}」${skText(skillsOf(a)[0].s)}`), line(`固有「${passivesOf(a)[0].p.name}」${passText(passivesOf(a)[0].p)}`), ...para(UNIQUES[a.u][8], 'p.dim', 25)] : [line(JOBS[a.job].desc), line(`この先は${nextJobs(a).map(j => JOBS[j].name).join('か')}`, 'p.dim')]), line(`名簿 ${G.adv.length}/${capacity()}人`, 'p.dim'));
  }
  return { top, low, enter: draw, change: draw };
})();

// ---------------- 製造 ----------------
const craft = (() => {
  let k = 0, r = -1, cur = -1, want = -1, give = -1; const top = h('div.t-pad'), sc = scroller(), kd = seg([...KIND, '交換'], () => k, i => { k = i; cur = -1; draw(); sc.toTop(); }), st = stepper(() => r, (v, d) => { r = v; cur = -1; draw(); sc.toTop(); slideIn(sc, d * 26); }), bPin = btn('印', () => { if (k === 3) { swap1(1); return; } A.keep(cur); save(); notice(A.kept(cur) ? `${item(cur).name}に印を付けた。売れなくなる` : `${item(cur).name}の印を外した`); draw(); }), bSell = btn('売る', async () => { if (k === 3) { const l = A.givers(want); give = l[(l.indexOf(give) + 1) % l.length] ?? -1; se('tap'); draw(); return; } const g = A.sellPrice(cur), f = A.free(cur), id = cur, n = f < 2 ? 1 : await ask(`${item(id).name}を売る`, [`使っていない${f}つ。1つ${num(g)}銭。`], [['やめる', 0], ['1つ', 1], [`${f}つ全部`, f, '.main']]); let k = 0; while (k < n && A.sell(id)) k++; if (k) { se('coin'); notice(`${item(id).name}を売って${num(g * k)}銭`); save(); draw(); } }, '', { se: null }), bOk = btn('作る', async () => { if (k === 3) { swap1(10); return; } const id = cur, m = A.short(id); if (m >= 0) { fetch1(m); return; } if (!A.craft(id)) return; se('craft'); save(); draw(); const t = wearers(id).find(([, d]) => d > 0); if (!t) { notice(`${item(id).name}ができた`); return; } if (await ask(`${item(id).name}ができた`, [`${t[0].name}が着けると強さが${t[1]}上がる。`], [['倉庫に置く', 0], ['着けさせる', 1, '.main']])) { A.equip(t[0], k, id); se('equip'); save(); draw(); } }, '.main', { se: null }); bOk.max = bSell.max = bPin.max = 6;
  const swap1 = n => { if (A.trade(give, want, n)) { se('coin'); notice(`${matName(want)}を${n}つ受け取った`); save(); } else se('no'); draw(); };
  function market() {
    const ms = [0, 1, 2, 3, 4].map(q => r * 5 + q); if (!ms.includes(want)) want = ms.find(m => G.seenM.includes(m)) ?? ms[0]; const ok = G.seenM.includes(want), gs = A.givers(want); if (!gs.includes(give)) give = gs[0] ?? -1;
    list(sc.inner, ms, m => 'm' + m, m => h('button.crow', { tap: () => { want = m; draw(); } }, tint(icon('m' + zk(m)), r), h('b'), h('span'), h('em'), h('i')), (e, m) => { const s = G.seenM.includes(m); fit(e.children[1], s ? matName(m) : 'まだ見ていない', 9); txt(e.children[2], `${zk(m) + 1}区`); txt(e.children[3], ''); txt(e.children[4], s ? num(G.mats[m] || 0) : ''); cls(e, 'on', m === want); }); sc.measure();
    const c = give < 0 ? 0 : A.rate(give, want), have = G.mats[give] || 0; put(top, h('div.mh', {}, tint(icon(ok ? 'm' + zk(want) : 'lock', 'ic huge'), r), h('div', {}, fit(h('div.nm'), ok ? matName(want) : 'まだ見ていない', 12), line(ok ? `${zoneName(want)}の素材。今${num(G.mats[want] || 0)}つ` : '一度持ち帰ると交換できる', 'div.sub2', 23))), ...(ok && give >= 0 ? [h('div.need', {}, h('div' + (have < c ? '.ng' : ''), {}, tint(icon('m' + zk(give)), zr(give)), fit(h('b'), matName(give), 8), h('span', {}, `${c}つ渡す`), h('em', {}, num(have)))), h('div.info.flat', {}, line(`${matName(give)}${c}つと、${matName(want)}1つを替える`), line('先の土地の素材ほど、少ない数で済む', 'p.dim'))] : [h('div.info.flat', {}, line(ok ? '渡せる素材がない' : 'この素材はまだ持ち帰っていない', 'p.dim'))]));
    lab(bSell, '渡す物'); lab(bPin, '1つ替える'); lab(bOk, '10個替える'); cls(bSell, 'off', gs.length < 2); cls(bPin, 'off', !ok || !c || have < c); cls(bOk, 'off', !ok || !c || have < c * 10);
  }
  // 足りない素材が採れる区へ、選んだ部隊を向かわせる
  async function fetch1(m) {
    const n = await choose(`${matName(m)}を取りに行く`, [`${zoneName(m)}で採れる。目安Lv${refLv(m)}。`], [0, 1, 2, 3].slice(0, partyCount()).filter(i => G.parties[i].mem.some(Boolean)).map(i => { const p = G.parties[i], l = members(p).filter(Boolean); return [i, `第${i + 1}部隊`, `${p.run ? '派遣中' : '待機中'}　${zoneName(p.z)}　Lv${Math.round(l.reduce((s, a) => s + a.lv, 0) / l.length)}`]; }));
    if (n == null) return; const p = G.parties[n]; p.z = m; p.res = null; if (p.run) notice(`第${n + 1}部隊は次の周から${zoneName(m)}へ`); else { p.loop = true; if (depart(n)) { se('depart'); notice(`第${n + 1}部隊が${zoneName(m)}へ出発した`); } } save();
  }
  const low = h('div.l-list', {}, kd, st, sc, h('div.acts.three', {}, bSell, bPin, bOk));
  // 着けられる人を、強さの伸びが大きい順に
  const wearers = id => G.adv.filter(a => canWear(a, id)).map(a => { const o = a.eq[k], b = power(a); a.eq[k] = id; const d = power(a) - b; a.eq[k] = o; return [a, d]; }).sort((x, y) => y[1] - x[1] || power(y[0]) - power(x[0]));
  function draw() {
    sync(); if (r < 0) r = lastR(); if (k === 3) { kd.sync(); st.sync(); ui.region(r); market(); return; } const ids = [...itemIds(k, r), ...[0, 1, 2, 3, 4].map(q => dropOf(r * 5 + q)).filter(i => Math.floor(i / 1000) === k && A.owned(i))]; if (!ids.includes(cur)) cur = ids.find(i => !A.lack(i)) ?? ids[0]; kd.sync(); st.sync(); ui.region(r); list(sc.inner, ids, i => i, i => h('button.crow', { tap: () => { cur = i; draw(); } }, tint(icon(itemIcon(i)), r), h('b'), h('span'), h('em'), h('i'), icon('pin', 'ic pin')), (e, i) => { const it = item(i); e.children[5].style.display = A.kept(i) ? '' : 'none'; cls(e, 'uq', A.boss(i)); fit(e.children[1], it.name, 9); txt(e.children[2], it.sub); txt(e.children[3], A.owned(i) ? `所持${A.owned(i)}` : ''); txt(e.children[4], A.boss(i) ? '固有' : A.lack(i) ? '不足' : '作れる'); cls(e, 'on', i === cur); cls(e, 'can', !A.lack(i)); }); sc.measure();
    const it = item(cur), rc = recipe(cur), who = wearers(cur).slice(0, 4), uq = A.boss(cur), sh = A.short(cur), no = A.lack(cur);
    put(top, h('div.mh', {}, tint(icon(itemIcon(cur), 'ic huge'), r), h('div', {}, fit(h('div.nm'), it.name, 12), line(it.desc, 'div.sub2', 23))), h('div.info.flat', {}, ...wrapFx(itemLines(it).join('、') + (it.kind === 0 ? `　${it.el === '無' ? '属性なし' : it.el + '属性'}` : '')), setLine(it.r, [cur])), uq ? h('div.info.flat', {}, line(`${zoneName(it.r * 5 + it.uniq)}のボスが稀に落とす。作ることはできない`)) : h('div.need', {}, rc.m.map(([m, n]) => { const have = G.mats[m] || 0; return h('div' + (have < n ? '.ng' : ''), {}, tint(icon('m' + zk(m)), zr(m)), fit(h('b'), matName(m), 8), h('span', {}, `${WORLD[zr(m)].z[zk(m)]}（${zk(m) + 1}区）`), h('em', {}, `${num(have)}/${n}`)); }), h('div' + (G.gold < rc.gold ? '.ng' : ''), {}, icon('coin'), h('b', {}, 'お金'), h('span'), h('em', {}, `${num(G.gold)}/${num(rc.gold)}`))), h('div.who', {}, who.length ? who.map(([a, d]) => h('span', {}, fit(h('b'), a.name, 5), h('em' + (d > 0 ? '.up' : ''), {}, (d >= 0 ? '+' : '') + d))) : h('p.dim', {}, `${it.sub}を扱える者がいない`))); cls(bOk, 'off', uq || no && sh < 0); lab(bOk, !uq && sh >= 0 ? '取りに行く' : '作る'); const kp = A.kept(cur), f = A.free(cur) > 0 && !kp; cls(bSell, 'off', !f); lab(bSell, f ? `売る ${num(A.sellPrice(cur))}` : '売る'); cls(bPin, 'off', !A.owned(cur) && !kp); lab(bPin, kp ? '印を外す' : '印を付ける');
  }
  return { top, low, enter() { if (r < 0 || r > lastR()) r = lastR(); draw(); }, change: draw };
})();

// ---------------- 図鑑 ----------------
const book = (() => {
  let k = 0, r = 0, cur = 0; const top = h('div.t-pad'), sc = scroller(), kd = seg(['敵', '装備', '素材'], () => k, i => { k = i; cur = 0; draw(); sc.toTop(); }), st = stepper(() => r, (v, d) => { r = v; cur = 0; draw(); sc.toTop(); slideIn(sc, d * 26); }), low = h('div.l-list.noact', {}, kd, st, sc);
  const rows = () => { const w = WORLD[r]; if (k === 0) return [...w.E, w.R, ...w.B].map(e => { const s = G.seenE.includes(e.id); return { s, ic: s ? e.el : '無', n: e.name, t: e.boss ? `${e.i - 9}区のボス` : e.rare ? '珍しい敵' : ROLES[e.role], e }; }); if (k === 1) return [...[0, 1, 2].flatMap(q => itemIds(q, r)), ...[0, 1, 2, 3, 4].map(q => dropOf(r * 5 + q))].map(i => ({ s: G.seenG.includes(i), n: item(i).name, t: A.boss(i) ? `${item(i).uniq + 1}区のボス` : item(i).sub, i })); return [0, 1, 2, 3, 4].map(q => ({ s: G.seenM.includes(r * 5 + q), n: matName(r * 5 + q), t: `${q + 1}区`, m: r * 5 + q })); };
  function draw() {
    kd.sync(); st.sync(); ui.region(r); const l = rows(); list(sc.inner, l.map((v, i) => ({ ...v, i2: i })), v => v.i2, v => h('button.brow', { tap: () => { cur = v.i2; draw(); } }, icon('無'), h('b'), h('span')), (e, v) => { const q = !v.s ? '無' : k === 0 ? v.ic : k === 1 ? itemIcon(v.i) : 'm' + zk(v.m); setIcon(e.firstChild, q); if (k && v.s) tint(e.firstChild, r); else untint(e.firstChild); fit(e.children[1], v.s ? v.n : 'まだ見ていない', 11); txt(e.children[2], v.t); cls(e, 'on', v.i2 === cur); cls(e, 'dim', !v.s); }); sc.measure(); const v = l[cur]; const none = [h('div.mh', {}, icon('lock', 'ic huge'), h('div', {}, h('div.nm', {}, 'まだ見ていない'), h('div.sub2', {}, v.t))), line(k === 0 ? '出会うと記録される' : k === 1 ? (A.boss(v.i) ? `${v.t}が稀に落とす` : '作るか拾うと記録される') : '持ち帰ると記録される', 'p.dim')];
    if (!v.s) { put(top, ...none); return; }
    if (k === 0) { const e = v.e, weak = WEAK[e.el]; const at = [0, 1, 2, 3, 4].filter(q => e.boss ? e.i - 10 === q : e.rare || zoneEnemies(r * 5 + q).includes(e)).map(q => q + 1 + '区'); put(top, h('div.mh', {}, icon(e.el, 'ic huge'), h('div', {}, fit(h('div.nm'), e.name, 11), h('div.sub2', {}, `${e.boss ? 'ボス　' : e.rare ? '珍しい敵　' : ''}${ROLES[e.role]}　${at.length > 4 ? 'どの区にも' : at.join('・')}`))), line(e.desc, 'p.lead2', 25), h('div.kvs', {}, kv('属性', e.el === '無' ? 'なし' : e.el), kv('弱点', weak || 'なし'), kv('撃破', G.beat.includes(e.id) ? 'あり' : 'なし')), h('div.info', {}, e.move ? line(`くせ「${MOVES[e.move][0]}」${MOVES[e.move][1]}`, 'p.yl') : null, e.skills.map(s => line(`${s.name}　${skText(s)}`)))); }
    else if (k === 1) { const it = item(v.i), rc = recipe(v.i); put(top, h('div.mh', {}, tint(icon(itemIcon(v.i), 'ic huge'), r), h('div', {}, fit(h('div.nm'), it.name, 12), h('div.sub2', {}, `${KIND[it.kind]}　${it.sub}`))), line(it.desc, 'p.lead2', 25), h('div.info', {}, ...wrapFx(itemLines(it).join('、')), line(A.boss(v.i) ? `${zoneName(r * 5 + it.uniq)}のボスが稀に落とす` : `材料は${rc.m.map(([m, n]) => `${matName(m)}${n}`).join('と')}`), line(`所持 ${A.owned(v.i)}`, 'p.dim'))); }
    else { const m = v.m, us = [0, 1, 2].flatMap(q => itemIds(q, r)).filter(i => recipe(i).m.some(x => x[0] === m)); put(top, h('div.mh', {}, tint(icon('m' + zk(m), 'ic huge'), r), h('div', {}, fit(h('div.nm'), matName(m), 12), h('div.sub2', {}, `${zoneName(m)}で手に入る`))), line(matDesc(m), 'p.lead2', 25), h('div.info', {}, line(`所持 ${num(G.mats[m] || 0)}`), line(`採取物　${WORLD[r].f[zk(m)][0]}（${FIND_FX[WORLD[r].f[zk(m)][1]]}）`), line('使いみち', 'p.dim'), ...wrapFx([...new Set(us.map(i => KIND[item(i).kind]))].join('、')))); }
  }
  return { top, low, enter() { r = Math.min(r, lastR()); draw(); }, change: draw };
})();

// ---------------- 設定 ----------------
const LINE = ['剣士', '盾兵', '射手', '薬師', '術士', '技師', '拳士', '楽士'], TEAM = [...TEAMS.map(([n, l, f]) => `${l.map(i => LINE[i]).join('と')}　${passText(passive('x/' + f))}`), `4人とも別の系統　${passText(passive('x/' + TEAM_ALL[1]))}`, `同じ系統が3人　${passText(passive('x/' + TEAM_SAME[1]))}`];
const HELP = [
  ['はじめに', ['冒険者を4人1組で送り出し、集めた素材で装備を作る。', '「行き先」で区を選び、「編成」で4人入れて「出発」。', '区の最後にいるボスを倒すと、次の区へ行ける。', '12の土地をすべて踏破すると、海の向こうへ渡れる。']],
  ['1周の流れ', ['1周は戦闘が6回から8回。最後にボスが待つ。', '途中で採取、宝箱、休息がはさまる。', '採取物は区ごとに違い、その場で役に立つ。', '休息では倒れた仲間も起き上がる。', '全滅しても、集めた物はすべて持ち帰る。']],
  ['周回と再挑戦', ['「周回」は帰らずに同じ区を回り続ける。', '「1回」は1周で帰り、集めた物を見せる。', '「再挑戦」は全滅してもそのまま次の周へ出る。', '行き先や装備は派遣中でも替えられる。']],
  ['戦況と記録', ['「味方」「敵」「記録」「成果」で上の画面が替わる。', '記録は左から、名前、行動、相手、数値の順。', '会は会心、弱は弱点、耐は属性が不利。', '「しぼる」で要点だけ、1人だけの記録にできる。', '全滅した戦いは「記録」で読み返せる。', '「成果」は集めた物と、1人ずつの働き。']],
  ['属性', ['炎は風に、風は水に、水は炎に強い。', '光と闇はたがいに強い。', '弱点を突くと1.5倍、不利だと0.75倍。', '冒険者の技の多くは武器の属性になる。']],
  ['天候', ['天候は周ごとに変わる。何も起きない日もある。', '強くなる属性はダメージ+20%、弱くなる属性は-15%。', '味方にも敵にも同じように効く。', '出やすい天候は「行き先」の一番下に出る。']],
  ['ボスと珍しい敵', ['ボスは1体ごとに「くせ」を持つ。図鑑で読める。', '「力だめ」は、凍結や眠りで動けなくすると散る。', '「名指し」は、敵を引きつける技でそらせる。', 'まれに珍しい敵が1体で出て、素材とお金を落とす。']],
  ['職業の組 その1', ['決まった職業が部隊にそろうと、4人全員に効く。', ...TEAM.slice(0, 5)]], ['職業の組 その2', TEAM.slice(5, 10)], ['職業の組 その3', [...TEAM.slice(10), '上の職へ進んでも、元の職の系統で数える。']],
  ['能力', ['ATKは物理、INTは魔法と回復の強さ。', 'DEFは物理、RESは魔法への強さ。', 'SPDが高いほど何度も動く。', 'CRTは会心の出やすさ、CRT.Dはその倍率。']],
  ['印の見方', ['攻防知抗速は、緑が上昇、赤が低下。', '毒と燃は行動のたびにHPが減る。', '凍と眠は動けない。痺は時々動けない。', '黙は技が出ない。盲は外しやすい。呪は回復が弱まる。', '壁は障壁、再は回復、挑は引きつけ、反は反撃。', '祓は状態異常を防ぐ。']],
  ['才能盤', ['Lvが1上がるごとに点が1つ増える。', '真ん中から隣へ順に開ける。六角が技、四角がパッシブ。', '遠いマスを選ぶと、そこまでの道と点数が出る。', '1マスは一枚目2点、二枚目4点、三枚目6点。', '盤の形と中身は人ごとに違い、引き直せない。']],
  ['技と転職', ['覚えた技は「技」の画面で1つずつ切れる。', '切った技は戦闘で選ばれない。いつでも戻せる。', 'Lv30で上級職、Lv80で最上級職に転職できる。', '前の職で覚えた技は転職しても残る。']],
  ['人を増やす', ['応募者は、部隊が合わせて3周すると入れ替わる。', '才能盤は雇う前にすべて読める。', '区を踏破すると、名の知れた冒険者が来ることがある。', '定員は先の土地へ進むと4人ずつ増える。', '「編成帳」に顔ぶれを4つまで残せる。']],
  ['装備を集める', ['素材が足りない時は「取りに行く」で部隊を回せる。', '各地のボスは、稀に自分の持ち物を落とす。', '同じ土地の3つをそろえると、一式の効果が付く。', '余った素材は、製造の「交換」で替えられる。', '印を付けた装備は売れず、印の冒険者は解雇できない。']],
];
const setting = (() => {
  let page = 0, tp = 0; const top = h('div.t-pad'), s1 = scroller(), s2 = scroller(), pages = [s1, s2], box = h('div.mbody'), tabs = seg(['音と保存', '遊び方'], () => page, i => { const d = i > page ? 1 : -1; page = i; draw(); slideIn(box, d * 26); }), low = h('div.l-list.noact', {}, tabs, box);
  const vol = (t, k, v) => { const on = seg(['入', '切'], () => G.set[k] ? 0 : 1, i => { G.set[k] = !i; volume(G.set); save(); }), n = h('b.vn'), ch = d => () => { G.set[v] = Math.max(0, Math.min(10, G.set[v] + d)); volume(G.set); r.sync(); save(); se('tap'); }, r = h('div.vrow', {}, h('span', {}, t), on, h('button.step', { tap: ch(-1), se: null, 'aria-label': t + 'を下げる' }, '－'), n, h('button.step', { tap: ch(1), se: null, 'aria-label': t + 'を上げる' }, '＋')); r.sync = () => { on.sync(); txt(n, G.set[v]); }; return r; };
  const v1 = vol('曲', 'bgm', 'vb'), v2 = vol('効果音', 'se', 'vs'), row = (t, d, f) => h('button.orow', { tap: f }, h('b', {}, t), h('span', {}, d)), file = h('input', { type: 'file', accept: '.txt,text/plain', hidden: '' });
  const out = row('控えを書き出す', '進み具合をファイルに残す', async () => { const t = await exportText(); if (!t) { se('no'); notice('この開き方では書き出せない'); return; } const b = new File([t], 'sloppers.txt', { type: 'text/plain' }); if (navigator.canShare?.({ files: [b] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [b] }); notice('控えを書き出した'); } catch (e) { if (e.name !== 'AbortError') dl(b); } } else dl(b); });
  const dl = b => { const u = URL.createObjectURL(b), a = h('a', { href: u, download: 'sloppers.txt' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); notice('控えを書き出した'); };
  const inn = row('控えを読み込む', 'ファイルの続きから始める', () => { file.value = ''; file.click(); }); file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return; const o = f.size > 3e6 ? null : await importText(await f.text()); if (!o) { se('no'); notice('この控えは読めない。別の物か、壊れている'); return; } if (!await ask('この控えと入れ替える', [`${zoneName(Math.min(ZONES - 1, o.top))}まで到達、冒険者${o.adv.length}人。`, '今の進み具合は消える。'], [['やめる', 0], ['入れ替える', 1, '.bad']])) return; setting.swap(o); });
  const zap = row('最初からやり直す', '進み具合をすべて消す', async () => { if (!await ask('最初からやり直す', ['冒険者も装備もすべて消える。', '残したいなら先に控えを書き出す。'], [['やめる', 0], ['消す', 1, '.bad']])) return; if (!await ask('本当に消す', ['消した物は戻せない。'], [['やめる', 0], ['消す', 1, '.bad']])) return; await wipe(); location.reload(); });
  const helps = HELP.map(([t], i) => h('button.orow.help1', { tap: () => { tp = i; draw(); slideIn(top, 0, 12); } }, h('b', {}, t), icon('next', 'ic')));
  const redo = row('音を出し直す', '音が割れる、鳴らない時に', () => { remake(); notice('音を出し直した'); });
  s1.inner.append(h('div.cap', {}, '音'), v1, v2, redo, h('div.cap', {}, '保存'), out, inn, zap, file); s2.inner.append(...helps);
  function draw() {
    if (box.firstChild !== pages[page]) box.replaceChildren(pages[page]); tabs.sync(); v1.sync(); v2.sync(); helps.forEach((e, i) => cls(e, 'on', i === tp)); pages[page].measure();
    if (page) { const [t, l] = HELP[tp]; put(top, h('div.mh', {}, icon('book', 'ic huge'), h('div', {}, h('div.nm', {}, t), h('div.sub2', {}, `${tp + 1}/${HELP.length}`))), h('div.info.help', {}, l.map(x => line(x, 'p', 24)))); return; }
    put(top, h('div.mh', {}, icon('gear', 'ic huge'), h('div', {}, h('div.nm', {}, '設定'), h('div.sub2', {}, '音と保存'))), h('div.info.help', {}, ['進み具合は、遊んでいる間にこの端末へ残る。', 'ブラウザの履歴やデータを消すと一緒に消える。', '控えのファイルがあれば、別の端末でも続きができる。', '長く遊ぶなら、ときどき書き出しておくと安心。'].map(x => line(x, 'p', 24))));
  }
  return { top, low, enter: draw, change() {}, swap() {} };
})();
return { roster, member, boardArt, hire, craft, book, setting };
});
