// 冒険者の一覧、育成（装備・才能・スキル・転職）、編成。
SL('ui-heroes', ['kit', 'art', 'rules', 'state', 'acts', 'ui', 'audio'], ({ h, txt, cls, fit, num, list, scroller, seg, btn, lab, slideIn, notice, ask, choose, icon, svg, em }, { itemIcon, tint, emblem }, { item, canWear, passText, skill, skText, cellText, JOBS, RAR, UNIQUES, traitsOf, TRAITS, passive, WEAPONS, ARMORS, stats, power, skillsOf, passivesOf, board, COLS, START, SHEET_COST, freePts, canOpen, nextJobs, TIER_LV, setInfo, pathTo, fxText, teamOf, refLv, STATS }, { G, byId, busy, save, SIZE, CAPACITY }, A, { go, line, para, wrapFx, block, cell, poster, statGrid, nextSort, sortName, sortAdv, sync }, { se }) => {
const KIND = ['武器', '防具', '装飾品'], TIER = ['下級', '上級', '最上級'], SHEET = ['一枚目', '二枚目', '三枚目'];
const itemLines = it => { const o = it.st.map((v, i) => v ? `${STATS[i]}+${v}` : '').filter(Boolean); if (it.crt) o.push(`会心率+${it.crt}%`); for (const f of it.fx) o.push(fxText(f)); return o; };
// 一覧の行に出す短い能力。長い品は先頭の2つだけにして、残りは上の詳細で見せる
const brief = it => { const l = itemLines(it), t = l.join(' ').replace('会心率', '会心'); return em(t) > 12 ? l.slice(0, 2).join(' ') : t; };
const elName = s => s.el === '武' ? '武器属性' : s.el === '無' || s.el === '-' || !s.el ? '無属性' : s.el + '属性';
// 同じ土地の3つをそろえた時の効果。あといくつかも添える
const setLine = (r, eq) => { const s = setInfo(r), n = eq.filter(e => e != null && item(e).r === r).length; return line(`セット「${s.n}」${s.fx.map(fxText).join('、')}${n < 3 ? `　あと${3 - n}つ` : ''}`, n < 3 ? 'p.dim' : 'p.okk', 27); };
// 上の段に中身を並べる。収まらない時だけ、行間を詰める
const put = (top, ...k) => { top.classList.remove('tight'); top.replaceChildren(...k.flat().filter(Boolean)); if (top.scrollHeight > top.clientHeight + 1) top.classList.add('tight'); };
const traitBlock = a => { const q = a.u >= 0 ? UNIQUES[a.u] : null; return block('', ...(q ? [h('div.nt', {}, h('i', {}, '固有'), h('b', {}, skill(q[6]).name), h('span', {}, `CT${skill(q[6]).ct}`)), line(skText(skill(q[6])), 'p.nx', 28), ...note1('固有', passive(q[7]).name, passText(passive(q[7])))] : []), ...traitsOf(a).map(t => passive(TRAITS[t])).flatMap(t => note1('特性', t.name, passText(t)))); };
const note1 = (k, n, t) => em(t) > 17 ? [h('div.nt', {}, h('i', {}, k), h('b', {}, n)), line(t, 'p.nx', 28)] : [h('div.nt', {}, h('i', {}, k), fit(h('b'), n, 7.5), fit(h('span'), t, 16))];
const goneText = a => busy(a.id) ? '編成中' : a.lock ? 'ロック中' : '';

// ---------------- 一覧 ----------------
const heroes = (() => {
  let cur = 0; const top = h('div'), sc = scroller('.grid'), cnt = h('span.cnt'), so = btn('', () => { nextSort(); draw(); sc.toTop(); }, '.small'), lock = btn('', () => { const a = byId(cur); a.lock = !a.lock; save(); notice(a.lock ? `${a.name}をロックした` : `${a.name}のロックを解除した`); draw(); }, '.small'), back = btn('送還', () => send(), '.small'), bAll = btn('まとめて送還', sweep, '.small');
  so.max = 5; lock.max = 5; bAll.max = 6; const low = h('div', {}, h('div.bar', {}, cnt, so, lock, back, bAll), sc, h('div.acts', {}, btn('編成', () => go('form')), btn('育成', () => go('member', { id: cur, tab: 0 }), '.main')));
  async function send() { const a = byId(cur); if (!A.canBack(a)) { se('no'); notice(goneText(a) ? `${goneText(a)}の冒険者は送還できない` : '最後の1人は送還できない'); return; } if (!await ask(`${a.name}を送還`, [`${RAR[a.rar]}　Lv${a.lv}　送還すると二度と戻らない。`, `${num(A.backGold(a))}Gを獲得し、装備品は手元に残る。`], [['やめる', 0], ['送還', 1, '.bad']])) return; const l = sortAdv(G.adv), i = l.indexOf(a), g = A.sendBack(a.id); se('back2'); notice(`${a.name}を送還　${num(g)}G獲得`); cur = (l[i + 1] || l[i - 1]).id; save(); draw(); }
  // レアリティを選び、編成中・ロック中・ネームドを除いてまとめて還す
  async function sweep() { const rows = [0, 1, 2, 3].map(r => [r, A.spares(r)]).filter(([r, l], i, a) => l.length && (!i || l.length > (a.slice(0, i).at(-1)?.[1].length ?? 0))); if (!rows.length) { se('no'); notice('まとめて送還できる冒険者がいない'); return; } const v = await choose('まとめて送還', ['編成中、ロック中、ネームドは対象外。二度と戻らない。'], rows.map(([r, l]) => [r, r ? `${RAR[r]}以下` : 'Nのみ', `${l.length}人　${num(l.reduce((s, a) => s + A.backGold(a), 0))}G`])); if (v == null) return; const l = A.spares(v); let g = 0; for (const a of l) g += A.sendBack(a.id); se('coin'); notice(`${l.length}人を送還　${num(g)}G獲得`); save(); draw(); }
  function draw() {
    const l = sortAdv(G.adv); if (!byId(cur)) cur = l[0].id; txt(cnt, `${G.adv.length}/${CAPACITY}`); lab(so, sortName()); list(sc.inner, l, a => a.id, () => cell(null, a => { cur = a.id; draw(); }), (e, a) => e.put(a, { on: a.id === cur })); sc.measure();
    const a = byId(cur); lab(lock, a.lock ? '解除' : 'ロック'); cls(back, 'off', !A.canBack(a)); put(top, poster(a), statGrid(a), traitBlock(a), h('div.eqs', {}, [0, 1, 2].map(k => { const it = a.eq[k] != null ? item(a.eq[k]) : null; return h('div', {}, it ? tint(icon(itemIcon(it.id)), it.r) : icon('無', 'ic non'), fit(h('b'), it ? it.name : `${KIND[k]}なし`, 7)); })));
  }
  return { top, low, enter(o) { if (o) cur = o.id; draw(); }, change: draw, get cur() { return cur; }, set cur(v) { cur = v; } };
})();

// ---------------- 育成 ----------------
const member = (() => {
  let id = 0, tab = 0, slot = 0, sheet = 0, at = START, pick = 0, jobSel = -1, was = null, trial = null; const top = h('div'), body = h('div.mbody'), tabs = seg(['装備', '才能', 'スキル', '転職'], () => tab, i => { tab = i; was = null; draw(true); }), acts = h('div.acts');
  const low = h('div', {}, tabs, body, acts), me = () => byId(id);
  const move = d => { const l = sortAdv(G.adv), i = l.findIndex(x => x.id === id); id = l[(i + d + l.length) % l.length].id; heroes.cur = id; was = trial = null; draw(true); slideIn(body, d * 26); slideIn(top, d * 14); };
  const bBack = () => btn('戻る', () => go('heroes'), '', { se: 'back' }), bPrev = () => h('button.b.arrow', { tap: () => move(-1), 'aria-label': '前の冒険者' }, icon('prev')), bNext = () => h('button.b.arrow', { tap: () => move(1), 'aria-label': '次の冒険者' }, icon('next')), face = x => poster(x);
  // 装備
  const slots = [0, 1, 2].map(k => h('button.slot', { tap: () => { slot = k; was = trial = null; draw(); esc.toTop(); } }, h('i', {}, KIND[k]), h('b'))), esc = scroller(), eqP = h('div.pane', {}, h('div.slots', {}, slots), esc);
  const wear = i => { const x = me(), w = stats(x); A.equip(x, slot, x.eq[slot] === i ? null : i); was = w; trial = null; se('equip'); save(); draw(); };
  function eq(x) {
    slots.forEach((e, k) => { fit(e.children[1], x.eq[k] != null ? item(x.eq[k]).name : 'なし', 8); cls(e, 'on', k === slot); }); const base = power(x), test = i => { const o = x.eq[slot]; x.eq[slot] = i; const p = power(x); x.eq[slot] = o; return p - base; };
    const ids = Object.keys(G.gear).map(Number).filter(i => Math.floor(i / 1000) === slot && canWear(x, i) && (A.free(i) > 0 || x.eq[slot] === i)).sort((p, q) => item(q).r - item(p).r || p - q), sel = trial != null && ids.includes(trial) ? trial : x.eq[slot] ?? ids[0] ?? null, worn1 = sel != null && x.eq[slot] === sel, y = { ...x, eq: x.eq.map((e, k) => k === slot ? sel : e) };
    list(esc.inner, ids.length ? ids : [-1], i => i, i => i < 0 ? h('p.none', {}, '装備できる品がない。「工房」で作ろう') : h('button.row.irow', { tap: () => { trial = i; was = null; draw(); } }, tint(icon(itemIcon(i)), item(i).r), h('b'), h('span'), h('em')), (e, i) => { if (i < 0) return; const it = item(i), on = x.eq[slot] === i, d = on ? 0 : test(i); fit(e.children[1], it.name, 8); fit(e.children[2], brief(it), 10.4); txt(e.children[3], on ? '装備中' : (d >= 0 ? '+' : '') + d); cls(e, 'on', i === sel); cls(e, 'worse', d < 0); }); esc.measure();
    const it = sel != null ? item(sel) : null; put(top, face(x), worn1 || sel == null ? statGrid(x, was) : statGrid(y, { ...stats(x), diff: true }), it ? block(worn1 ? it.name : `${it.name}に変更`, wrapFx(itemLines(it).join('、')), line(it.desc, 'p.dim'), setLine(it.r, y.eq)) : block(`${KIND[slot]}　未装備`, line(slot === 0 ? `${JOBS[x.job].name}の武器種は${WEAPONS[JOBS[x.job].weapon]}` : slot === 1 ? `${JOBS[x.job].name}の防具種は${ARMORS[JOBS[x.job].armor]}` : '装飾品は全職業が装備できる', 'p.dim')));
    acts.replaceChildren(bBack(), bPrev(), bNext(), btn('おまかせ', () => { const w = stats(x); if (A.autoEquip(x)) { was = w; se('equip'); save(); } else notice('すでに最強の装備だ'); trial = null; draw(); }), btn(worn1 ? '外す' : '装備する', () => wear(sel), sel == null ? '.off' : worn1 ? '' : '.main', { se: null }));
  }
  // 才能
  const sheets = seg(SHEET, () => sheet, i => { sheet = i; at = START; draw(); }), grid = h('div.board'), bdP = h('div.pane', {}, sheets, grid);
  function bd(x) {
    const B = board(x)[sheet], tier = JOBS[x.job].tier, open = x.open[sheet]; grid.replaceChildren(boardArt(x, sheet, at, c => { at = c; draw(); })); const c = B.get(at) || B.get(START), got = open.includes(c.at), cost = SHEET_COST[sheet], way = pathTo(x, sheet, c.at), need = way.length * cost, able = !got && tier >= sheet && need <= freePts(x);
    put(top, face(x), statGrid(x, was), block(`${c.s ? 'スキル' : 'パッシブ'}「${c.name}」`, wrapFx(cellText(c)), line(c.s ? `CT${c.s.ct}　${elName(c.s)}` : '常時発動', 'p.dim'), line(got ? '解放済み' : tier < sheet ? `${TIER[sheet]}職への転職で解放可能` : `${way.length > 1 ? `${way.length}マス　` : ''}必要ポイント${need}　所持${freePts(x)}`, got ? 'p.okk' : able ? 'p.yl' : 'p.dim')));
    const b = btn('解放', () => { const w = stats(x); if (A.openPath(x, sheet, c.at)) { was = w; se('open'); save(); draw(); } }, able ? '.main' : '.off', { se: null }); b.max = 5; lab(b, got ? '解放済み' : way.length > 1 ? `${way.length}マス解放` : '解放'); acts.replaceChildren(bBack(), bPrev(), bNext(), btn('おまかせ', () => { const w = stats(x), n = A.autoBoard(x); if (n) { was = w; se('open'); save(); } else notice('解放できる才能がない'); draw(); }), b);
  }
  // スキル
  const ssc = scroller(), skP = h('div.pane', {}, ssc);
  function sk(x) {
    const S = skillsOf(x).map(s => ({ n: s.s.name, d: skText(s.s), t: `CT${s.s.ct}`, el: elName(s.s), lv: s.lv, ok: s.ok, f: s.job === -1 ? '固有' : s.job === -2 ? '才能' : JOBS[s.job].name, k: '技', off: x.off.includes(s.s.name) })), P = passivesOf(x).map(p => ({ n: p.p.name, d: passText(p.p), t: '常時', lv: p.lv, ok: p.ok, f: p.from, k: '常' })), l = [...S, ...P]; if (pick >= l.length) pick = 0; const c = l[pick];
    list(ssc.inner, l.map((v, i) => ({ ...v, i })), v => v.i, v => h('button.row.srow', { tap: () => { pick = v.i; draw(); } }, h('i'), h('b'), h('span'), h('em')), (e, v) => { txt(e.children[0], v.k); cls(e, 'ps', v.k !== '技'); fit(e.children[1], v.n, 8); fit(e.children[2], v.f, 5); txt(e.children[3], !v.ok ? `Lv${v.lv}で習得` : v.off ? '未使用' : v.t); cls(e, 'on', v.i === pick); cls(e, 'dim', !v.ok); cls(e, 'cut', !!v.off); }); ssc.measure();
    put(top, face(x), statGrid(x), block(c.n, wrapFx(c.d), line(c.k === '技' ? `${c.t}　${c.el}　${c.f}` : `常時発動　${c.f}`, 'p.dim'), c.k === '技' ? line(!c.ok ? `Lv${c.lv}で習得` : c.off ? 'バトルで使用しない' : 'バトルで使用する', c.off ? 'p.ng' : c.ok ? 'p.okk' : 'p.dim') : null));
    const t = c.k === '技', b = btn('', () => { const on = A.toggle(x, c.n); se(on ? 'open' : 'back'); save(); draw(); }, t && c.ok ? (c.off ? '.main' : '') : '.off', { se: null }); b.max = 6; lab(b, !t ? '常時発動' : !c.ok ? '未習得' : c.off ? '使用する' : '使用しない'); acts.replaceChildren(bBack(), bPrev(), bNext(), b);
  }
  // 転職
  const jbx = h('div.jobs'), jbP = h('div.pane', {}, jbx);
  function jb(x) {
    const js = nextJobs(x), can = A.canPromote(x), t = JOBS[x.job].tier; if (!js.includes(jobSel)) jobSel = js[0] ?? -1; list(jbx, js.length ? js : [-1], j => j + '/' + x.id, j => j < 0 ? h('p.none', {}, '最上級職に到達している') : h('button.jrow', { tap: () => { jobSel = j; draw(); } }, h('span.je', {}, emblem({ ...x, job: j })), h('div', {}, h('b'), h('span'), ...para(JOBS[j].desc, 'p', 19))), (e, j) => { if (j < 0) return; const o = JOBS[j]; fit(e.children[1].children[0], o.name, 7); txt(e.children[1].children[1], `${WEAPONS[o.weapon]}・${ARMORS[o.armor]}`); cls(e, 'on', j === jobSel); });
    if (jobSel < 0) put(top, face(x), statGrid(x), block(JOBS[x.job].name, line(JOBS[x.job].desc))); else { const o = JOBS[jobSel], y = { ...x, job: jobSel }; put(top, face(x), statGrid(y, stats(x)), block(`${TIER[t + 1]}職「${o.name}」`, line('習得スキル', 'p.dim'), line(o.skills.map(s => s.split('/')[0]).join('、')), line(can ? '習得済みのスキルは引き継がれる' : `Lv${TIER_LV[t + 1]}で転職可能`, can ? 'p.okk' : 'p.yl'))); }
    const b = btn('転職する', async () => { const o = JOBS[jobSel], lose = [0, 1].some(k => x.eq[k] != null && !canWear({ job: jobSel }, x.eq[k])); if (!await ask(`${o.name}に転職`, [`${x.name}は、元の職業には戻れなくなる。`, lose ? '装備できなくなる品は、自動で外れる。' : '現在の装備は、そのまま使用できる。'], [['やめる', 0], ['転職する', 1, '.main']])) return; if (A.promote(x, jobSel)) { se('fanfare'); notice(`${x.name}が${o.name}に転職した`, 'big'); save(); draw(); slideIn(top, 0, 18); } }, can && jobSel >= 0 ? '.main' : '.off');
    acts.replaceChildren(bBack(), bPrev(), bNext(), b);
  }
  const P = [eqP, bdP, skP, jbP], R = [eq, bd, sk, jb];
  function draw(fresh) { const x = me(); if (!x) { go('heroes'); return; } if (fresh) { pick = 0; at = START; jobSel = -1; trial = null; } if (body.firstChild !== P[tab]) body.replaceChildren(P[tab]); tabs.sync(); sheets.sync(); R[tab](x); sync(); }
  return { top, low, enter(o) { if (o) { id = o.id; tab = o.tab; heroes.cur = id; } was = null; sheet = 0; draw(true); }, change() { draw(); } };
})();
// 才能盤の絵。スキルは六角、パッシブは四角
function boardArt(x, t, at, tap) {
  const B = board(x)[t], open = x.open[t], way = pathTo(x, t, at), W = 74, H = 39, px = c => (c % COLS) * W + W / 2, py = c => Math.floor(c / COLS) * H + H / 2, g = [], seen = new Set();
  for (const c of B.values()) for (const l of c.links) { const k = Math.min(c.at, l) + '-' + Math.max(c.at, l); if (seen.has(k)) continue; seen.add(k); g.push(svg('path', { d: `M${px(c.at)} ${py(c.at)}L${px(l)} ${py(l)}`, class: 'ln' + (open.includes(c.at) && open.includes(l) ? ' on' : (way.includes(c.at) || open.includes(c.at)) && (way.includes(l) || open.includes(l)) ? ' go' : '') })); }
  for (const c of B.values()) {
    const s = open.includes(c.at) ? ' got' : way.length > 1 && way.includes(c.at) ? ' can way' : canOpen(x, t, c.at) ? ' can' : '', X = px(c.at), Y = py(c.at), w = 34, hh = 16.5, q = c.s ? 9 : 0, nm = c.name, cut = nm.length > 5 ? Math.ceil(nm.length / 2) : nm.length, ls = [nm.slice(0, cut), nm.slice(cut)].filter(Boolean);
    const n = svg('g', { class: 'bc' + (c.s ? ' sk' : ' ps') + s + (c.at === at ? ' at' : '') }, [svg('rect', { x: X - W / 2, y: Y - H / 2, width: W, height: H, fill: 'transparent' }), svg('path', { d: c.s ? `M${X - w} ${Y}L${X - w + q} ${Y - hh}H${X + w - q}L${X + w} ${Y}L${X + w - q} ${Y + hh}H${X - w + q}z` : `M${X - w} ${Y - hh}H${X + w}V${Y + hh}H${X - w}z` }), c.at === START ? svg('path', { class: 'st', d: `M${X - 6} ${Y - hh}h12l-6 6z` }) : null, ...ls.map((l, i) => { const e = svg('text', { x: X, y: Y + (ls.length > 1 ? i * 12.5 - 2 : 4.5), 'text-anchor': 'middle', class: ls.length < 2 && nm.length < 5 ? 'big' : '' }); e.textContent = l; return e; })]);
    n.addEventListener('click', () => { se('tap'); tap(c.at); }); g.push(n);
  }
  // 使っている段だけを切り出して、字をできるだけ大きく見せる
  const rs = [...B.keys()].map(c => Math.floor(c / COLS)), r0 = Math.min(...rs), r1 = Math.max(...rs); return svg('svg', { viewBox: `0 ${r0 * H - 1} ${COLS * W} ${Math.max(4, r1 - r0 + 1) * H + 2}`, class: 'bsvg' }, g);
}

// ---------------- 編成 ----------------
const form = (() => {
  let slot = 0; const top = h('div'), slots = Array.from({ length: SIZE }, (_, i) => { const art = h('span.ca'), nm = h('b'), e = h('button.fslot', { tap: () => { slot = i; draw(); } }, art, nm); return Object.assign(e, { art, nm, k: '' }); }), sc = scroller('.grid');
  const bSet = btn('保存枠', book), bOut = btn('外す', () => { if (!A.canLeave(slot)) { se('no'); notice('1人は編成に残す必要がある'); return; } A.place(slot, 0); done(); }), low = h('div', {}, h('div.fslots', {}, slots), sc, h('div.acts', {}, btn('戻る', () => go(G.party.run ? 'heroes' : 'field'), '', { se: 'back' }), bOut, bSet, btn('おまかせ', () => { if (A.autoParty()) { se('equip'); done(); } else notice('すでに最も戦力の高い編成だ'); })));
  const done = () => { save(); draw(); if (G.party.run) notice('編成の変更は、次の周から反映'); };
  async function book() {
    const nm = s => s ? s.map(id => byId(id)?.name).join('・') : '空き', i = await choose('編成の保存枠', ['空き枠を選ぶと、現在の編成を保存する。'], [0, 1, 2, 3].map(i => [i, `枠${i + 1}`, nm(G.sets[i])])); if (i == null) return;
    let v = 1; if (G.sets[i]) v = await ask(`保存枠${i + 1}`, [nm(G.sets[i])], [['やめる', 0], ['上書き', 1], ['呼び出す', 2, '.main']]); if (!v) return;
    if (v === 1) { if (A.keepSet(i)) { se('paper'); notice(`枠${i + 1}に編成を保存した`); save(); } } else { A.callSet(i); se('equip'); slot = 0; done(); }
  }
  function draw() {
    const ms = G.party.mem.map(byId), T = teamOf(ms), fx = new Map(), av = ms.filter(Boolean), z = G.party.z; for (const t of T) for (const [k, n] of t.fx) fx.set(k, (fx.get(k) || 0) + n);
    slots.forEach((e, i) => { const a = ms[i], k = a ? a.id + '/' + a.job : ''; if (e.k !== k) { e.k = k; e.art.replaceChildren(a ? emblem(a) : ''); } fit(e.nm, a ? a.name : '空き', 5); cls(e, 'on', i === slot); }); cls(bOut, 'off', !ms[slot]);
    put(top, h('div.hd', {}, h('h1', {}, '編成')), h('div.fsum', {}, h('span', {}, '総戦力'), h('b', {}, num(av.reduce((s, a) => s + power(a), 0))), h('em', {}, `推奨Lv${refLv(z)}　平均Lv${Math.round(av.reduce((s, a) => s + a.lv, 0) / Math.max(1, av.length))}`)), block(T.length ? '編成ボーナス　' + T.map(t => t.n).slice(0, 2).join('　') + (T.length > 2 ? `　ほか${T.length - 2}種` : '') : '編成ボーナスなし', T.length ? wrapFx([...fx].map(fxText).join('、')) : line('特定の職業を組み合わせると、全員を強化', 'p.dim')), ms[slot] ? [poster(ms[slot], { slim: true }), statGrid(ms[slot], null, T)] : line('加える冒険者を選ぼう', 'p.lead'));
    list(sc.inner, sortAdv(G.adv), a => a.id, () => cell(null, a => { if (ms_(a.id) === slot) { if (!A.canLeave(slot)) { se('no'); notice('1人は編成に残す必要がある'); return; } A.place(slot, 0); } else { A.place(slot, a.id); const e = [1, 2, 3, 4].map(d => (slot + d) % SIZE).find(i => !G.party.mem[i]); if (e != null) slot = e; } done(); }), (e, a) => e.put(a, { on: G.party.mem[slot] === a.id })); sc.measure();
  }
  const ms_ = id => G.party.mem.indexOf(id);
  return { top, low, enter() { slot = Math.max(0, G.party.mem.indexOf(0)); draw(); }, change() {} };
})();
return { heroes, member, form, itemLines, setLine, put, traitBlock, KIND };
});
