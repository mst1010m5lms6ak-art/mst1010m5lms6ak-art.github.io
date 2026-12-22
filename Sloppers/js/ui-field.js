// 戦況・行き先・編成の3画面。上半分は表示だけ、操作は下半分。
SL('ui-field', ['kit', 'art', 'unit', 'rules', 'state', 'run', 'acts', 'ui', 'audio'], ({ h, txt, cls, show, fit, num, list, scroller, seg, btn, lab, anim, slideIn, notice, ask, choose, icon }, { landscape, worldMap, setIcon, itemIcon, tint, untint }, { unitRow, logBox }, { WORLD, WEAK, FRONT, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, refLv, item, dropOf, JOBS, power, stats, STATS, ZONES, ENEMIES, teamOf, fxText, FIND_FX }, { G, partyCount, partyOf, cleanLoot, save }, { view, lost, depart, members, recall, lines }, { place, keepSet, callSet }, { go, ui, advRow, sortAdv, nextSort, sortName, stepper }, { bgm, se }) => {
const EFFECT = { 食: 'HP回復', 飲: 'SP回復', 砥: '攻撃上昇', 守: '守り上昇', 軽: '速さ上昇', 値: '売れる', 材: '素材増' };
const KIND = { B: '戦闘', X: 'ボス戦', G: '採取', T: '宝箱', R: '休息' }, OPEN = [0, 1, 3, 6]; // OPEN = 第1〜4部隊を組めるようになる区
let sel = 0; const party = () => sel;
const part = (z, lap) => `${zk(z) + 1}区 ${WORLD[zr(z)].z[zk(z)]}${lap ? `　${lap}周目` : ''}`;

// ---------------- 戦況 ----------------
const field = (() => {
  const place1 = h('b.plate.pl'), sub = h('span.plate.sub'), nodes = h('div.nodes'), walker = h('i.walker'), way = h('div.way', {}, h('i.rail'), nodes, walker), skyI = icon('無'), skyT = h('span'), skyP = h('span.plate.sky', {}, skyI, skyT), log = logBox(), view1 = h('div.lands'), strip = h('div.strip', {}, view1, place1, sub, skyP, way), prizeB = h('div.prize', { hidden: '' });
  const sIc = icon('G', 'ic big'), sT = h('b.sc-t'), sG = h('span.sc-g'), sc = h('div.scene', {}, h('div.sc-i', {}, sIc), h('div', {}, sT, sG)), F = [0, 1, 2, 3].map(() => unitRow(true)), A = [0, 1, 2, 3].map(() => unitRow(false));
  const foes = h('div.side.foes', {}, F, sc), allies = h('div.side.allies', {}, A), bag = h('div.side.bagv'), idle = h('div.idle'), live = h('div.live', {}, allies, foes, bag, log), top = h('div.t-field', {}, strip, live, idle, prizeB);
  const rows = [0, 1, 2, 3].map(i => { const n = h('span.pn', {}, String(i + 1)), pl = h('span.pp'), stt = h('span.ps'), hp = [0, 1, 2, 3].map(() => h('i')), bar = h('i.pbar'), e = h('button.prow', { tap: () => pick(i), 'aria-label': `第${i + 1}部隊` }, n, h('span.pc', {}, pl, stt), h('span.php', {}, hp.map(x => h('span', {}, x))), bar); return Object.assign(e, { pl, stt, hp, bar }); });
  const loop = seg(['周回', '1回'], () => G.parties[sel].loop ? 0 : 1, i => { G.parties[sel].loop = !i; low.sync(); save(); }), retry = seg(['帰還', '再挑戦'], () => G.parties[sel].retry ? 1 : 0, i => { G.parties[sel].retry = !!i; save(); });
  const bDest = btn('行き先', () => go('dest')), bForm = btn('編成', () => go('form')), bGo = btn('出発', start, '.main', { se: null });
  // 記録をさかのぼる札。記録を見ている時だけ、周回の札と入れ替わる。end は読んでいる位置（0なら最新）
  let end = 0, who = '', past = false; const older = btn('前へ', () => page(-1), '.small'), newer = btn('次へ', () => page(1), '.small'), latest = btn('最新', () => { end = 0; fillLog(); }, '.small'), fine = btn('', narrow, '.small'), pager = h('div.pager', {}, older, newer, latest, fine);
  const modes = seg(['味方', '敵', '記録', '成果'], () => G.set.vw, i => { if (G.set.vw === i) return; const d = i > G.set.vw ? 1 : -1; G.set.vw = i; end = 0; past = false; save(); all(); slideIn(live, d * 24); }), sets = h('div.sets', {}, h('label', {}, h('span', {}, '勝ったら'), loop), h('label', {}, h('span', {}, '全滅なら'), retry));
  const low = h('div.l-field', {}, modes, h('div.prows', {}, rows), sets, pager, h('div.acts', {}, bDest, bForm, bGo));
  let region = -1, shown = -1, acting = -1;
  function pick(i) { if (i >= partyCount()) { notice(`${zoneName(OPEN[i])}を踏破すると第${i + 1}部隊を組める`); return; } if (i === sel) return; const d = i > sel ? 1 : -1; sel = i; end = 0; who = ''; past = false; all(); slideIn(live, d * 24); }
  // 記録に出す行をしぼる
  async function narrow() {
    const ms = members(G.parties[sel]).filter(Boolean), L = lost[sel], v = await choose('記録をしぼる', L ? [`「全滅した時」は${zoneName(L.z)}の${L.lap}周目。`] : ['1人を選ぶと、その人が出てくる行だけになる。'], [['all', 'すべての行'], ['key', '要点だけ'], ...ms.map(a => ['@' + a.name, a.name]), ...(L && view[sel] ? [[past ? 'now' : 'lost', past ? '今の記録' : '全滅した時']] : [])]); if (!v) return;
    if (v === 'all' || v === 'key') { G.set.lg = v === 'key' ? 1 : 0; who = ''; } else if (v === 'lost' || v === 'now') past = v === 'lost'; else who = v.slice(1); end = 0; save(); fillLog(); low.sync();
  }
  async function start() {
    const p = G.parties[sel]; if (p.run) { se('tap'); const v = await ask(`第${sel + 1}部隊を帰す`, ['集めた物は、どちらでもすべて持ち帰る。', '「この周で」はボスとの戦いまで済ませて帰る。'], [['やめる', 0], ['すぐに', 1], ['この周で', 2, '.main']]); if (v === 1) recall(sel); else if (v === 2 && p.run) p.stop = true; all(); return; }
    if (!p.mem.some(Boolean)) { se('no'); notice('先に編成で冒険者を入れる'); go('form'); return; } if (depart(sel)) { se('depart'); save(); if (!G.tip) G.tip = 1; }
  }
  function head(z) { const r = zr(z); if (region !== r) { region = r; view1.replaceChildren(...landscape(r)); } ui.region(r); fit(place1, WORLD[r].n, 8); const v = view[sel]; fit(sub, G.parties[sel].stop ? `${part(z)}　帰還予定` : part(z, v?.lap), 15); }
  function pan(jump) {
    const v = view[sel]; show(way, v); show(skyP, v && v.sky); if (v && v.sky) { setIcon(skyI, v.sky.el); fit(skyT, v.sky.n, 6); } if (!v) { for (const e of view1.children) e.style.transform = ''; return; } const n = v.nodes.length, k = v.ni; [...view1.children].forEach((e, i) => { if (jump) e.classList.add('jump'); e.style.transform = `translate3d(${-((k * [2, 5, 9][i]) % 50)}%,0,0)`; if (jump) { void e.getBoundingClientRect(); e.classList.remove('jump'); } });
    const id = v.lap + ':' + sel + ':' + v.nodes.join(''); if (nodes._l !== id) { nodes._l = id; nodes.replaceChildren(...v.nodes.map(c => h('span.nd.nd' + c, {}, icon(c)))); } [...nodes.children].forEach((e, i) => { cls(e, 'done', i < k); cls(e, 'now', i === k); }); if (jump) walker.classList.add('jump'); walker.style.transform = `translateX(${(k + .5) / n * 100}%)`; if (jump) { void walker.offsetWidth; walker.classList.remove('jump'); }
  }
  // 選んでいる面だけを描く。隠れている面には触らない
  function face() { const m = G.set.vw, v = view[sel]; show(allies, v && m === 0); show(foes, v && m === 1); show(bag, v && m === 3); show(log, m !== 3); log.layout(); units(true); fillLog(); }
  function units(jump) {
    const v = view[sel], m = G.set.vw; if (!v) return; acting = -1;
    if (m === 0) for (let i = 0; i < 4; i++) { A[i].act(false); A[i].put(v.units.find(u => u.i === i), jump); }
    if (m === 1) { const bat = v.units.some(u => u.i > 3); for (let i = 0; i < 4; i++) { F[i].act(false); F[i].put(bat ? v.units.find(u => u.i === 4 + i) : null, true); } show(sc, !bat); if (!bat) { setIcon(sIc, v.type, 'ic big'); txt(sT, KIND[v.type]); fit(sG, `${WORLD[zr(v.z)].z[zk(v.z)]}にて`, 17); } }
    if (m === 3) loot();
  }
  function loot() {
    const r = G.parties[sel].run, o = cleanLoot(r.sum); for (const k of ['gold', 'xp']) o[k] += r.loot[k]; for (const k of ['mats', 'gear']) for (const i in r.loot[k]) o[k][i] = (o[k][i] || 0) + r.loot[k][i];
    const l = goods(o), box = h('div.res-m'); bag.replaceChildren(h('div.res-g', {}, kv('お金', num(o.gold) + '銭'), kv('経験値', num(o.xp))), deeds(members(G.parties[sel]), r.tot, r.lv), l.length ? box : h('p.dim', {}, 'まだ何も拾っていない')); pack(box, l);
  }
  // 1人ずつの、与えた量・治した量・受けた量
  const deeds = (ms, t, lv) => h('div.deed', {}, h('div.dh', {}, h('span'), h('span', {}, '冒険者'), h('em', {}, 'Lv'), h('em', {}, '与えた'), h('em', {}, '治した'), h('em', {}, '受けた')), ms.map((a, i) => a ? h('div', {}, icon(a.el), fit(h('b'), a.name, 5.5), h('em' + (lv[i] && a.lv > lv[i] ? '.up' : ''), {}, String(a.lv)), t[i].map(n => fit(h('em'), num(n), 4))) : null));
  // 残りの高さに入るだけ並べ、入らない分は種類の数で示す
  const pack = (box, l) => { if (!l.length) return; const f = parseFloat(getComputedStyle(root).fontSize), n = Math.max(1, Math.floor((box.clientHeight / f + .1875) / 1.4)) * 2; if (l.length > n) l = [...l.slice(0, n - 1), h('span.rest', {}, `ほか${l.length - n + 1}種`)]; box.replaceChildren(...l); };
  const root = document.documentElement, told = new WeakSet(); // told = 並べる演出を済ませた成果
  const parade = (box, res) => { if (told.has(res)) return; told.add(res); [...box.children].forEach((e, i) => { anim(e, [{ transform: 'translateX(-14%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260, { delay: 260 + i * 130, fill: 'backwards' }); setTimeout(() => { if (e.isConnected && ui.cur === 'field' && !document.hidden) se(e.classList.contains('rare') ? 'equip' : 'tap'); }, 260 + i * 130); }); };
  const goods = L => [...Object.entries(L.gear).sort((a, b) => item(+b[0]).uniq - item(+a[0]).uniq).map(([g, n]) => h('span.rare', {}, tint(icon(itemIcon(+g)), item(+g).r), fit(h('em'), item(+g).name, 7), h('b', {}, '×' + n))), ...Object.entries(L.mats).sort((a, b) => b[0] - a[0]).map(([m, n]) => h('span', {}, tint(icon('m' + zk(+m)), zr(+m)), fit(h('em'), matName(+m), 7), h('b', {}, '×' + num(n))))];
  // 要点だけの時は細かい行を抜く
  const mine = l => l.h || l.w === who || l.t === who || l.two?.some(q => q.w === who), seen = l => (!G.set.lg || !l.sub) && (!who || mine(l)), source = () => past || !view[sel] ? lost[sel]?.log : view[sel].log, readable = () => { const l = source() || []; return G.set.lg || who ? l.filter(seen) : l; };
  const fillLog = () => { if (!source()) return; const l = readable(); let k = end ? l.findIndex(x => x.i >= end) : l.length; if (k < 0) k = l.length; if (end && k < log.n) k = Math.min(l.length, log.n); if (k >= l.length) end = 0; log.fill(l.slice(Math.max(0, k - log.n), k)); cls(older, 'off', k <= log.n); cls(newer, 'off', !end); cls(latest, 'off', !end); };
  function page(d) { if (!source()) return; const l = readable(); let k = end ? l.findIndex(x => x.i >= end) : l.length; if (k < 0) k = l.length; k = Math.max(log.n, k + d * (log.n - 1)); end = k >= l.length ? 0 : l[k].i; fillLog(); }
  const unit = i => i < 0 ? null : i < 4 ? (G.set.vw === 0 ? A[i] : null) : G.set.vw === 1 ? F[i - 4] : null;
  function act(i) { if (acting === i) return; unit(acting)?.act(false); acting = i; unit(i)?.act(true); }
  function idleView() {
    const p = G.parties[sel], ms = members(p), res = p.res, o = []; cls(idle, 'lost', false);
    if (res) {
      const L = res.sum; o.push(h('div.res-h' + (res.win ? '' : '.lose'), {}, h('b', {}, res.win ? '帰還' : '全滅'), fit(h('span'), `${zoneName(res.z)}を${res.laps}周`, res.win ? 17 : 13), res.win ? null : fit(h('em'), num(L.gold) + '銭', 6))); if (res.win) o.push(h('div.res-g', {}, kv('お金', num(L.gold) + '銭'), kv('経験値', num(L.xp)))); cls(idle, 'lost', !res.win);
      if (!res.win && res.by) o.push(why(res)); const box = h('div.res-m'); o.push(deeds(ms, res.tot, res.lv), box); idle.replaceChildren(...o); pack(box, goods(L)); if (ui.cur === 'field') parade(box, res); return;
    } else if (ms.some(Boolean)) {
      const av = ms.filter(Boolean); o.push(fit(h('p.lead'), WORLD[zr(p.z)].d, 26), h('div.idle-m', {}, ms.map(a => a ? h('div', {}, icon(a.el), fit(h('b'), a.name, 6), fit(h('span'), JOBS[a.job].name, 6), h('em', {}, 'Lv' + a.lv)) : h('div.empty', {}, '空き')))); o.push(fit(h('p.hint'), G.tip ? `目安Lv${refLv(p.z)}　部隊の平均Lv${Math.round(av.reduce((s, a) => s + a.lv, 0) / av.length)}` : '出発の前に、製造で武器を1つ作れる', 26));
    } else o.push(h('p.lead', {}, 'この部隊にはまだ誰もいない。'), h('p.hint', {}, '「編成」で冒険者を4人まで入れられる')); idle.replaceChildren(...o);
  }
  // 負けた時は、どこで何にやられたかと打つ手を出す
  function why(res) { const e = ENEMIES.get(res.by[0]), up = WEAK[e.el]; return h('div.why', {}, icon(e.el), fit(h('p'), `${res.at + 1}か所目で${e.name}に${num(res.by[1])}受けた`, 22), h('span'), fit(h('p'), up ? `${up}の武器なら${e.name}の弱点を突ける` : '装備を整えるか、前の区でLvを上げる', 22)); }
  const kv = (k, v) => h('div.kv', {}, h('span', {}, k), h('b', {}, v));
  function all() { const v = view[sel], p = G.parties[sel], old = !v && G.set.vw === 2 && lost[sel]; head(v ? v.z : p.z); if (old) fit(sub, `${part(lost[sel].z)}　全滅`, 15); show(live, v || old); show(idle, !v && !old); if (v || old) face(); else idleView(); pan(shown !== sel); shown = v ? sel : -1; low.sync(); if (ui.cur === 'field') bgm(zr(v ? v.z : p.z)); }
  low.sync = () => {
    const pc = partyCount(); G.parties.forEach((p, i) => { const r = rows[i], v = view[i], on = i < pc; cls(r, 'on', i === sel); cls(r, 'locked', !on); if (!on) { txt(r.pl, ''); fit(r.stt, `${zoneName(OPEN[i])}の踏破で組める`, 17); r.bar.style.transform = 'scaleX(0)'; r.hp.forEach(x => { x.style.transform = 'scaleY(0)'; }); return; } fit(r.pl, zoneName(v ? v.z : p.z), 9); fit(r.stt, v ? `${KIND[v.type]}　${v.lap}周目` : p.res ? (p.res.win ? '帰還した' : '全滅した') : p.mem.some(Boolean) ? '待機中' : '空き', 7); cls(r, 'run', !!v); cls(r, 'fresh', !v && !!p.res); r.bar.style.transform = `scaleX(${v ? ((v.ni + 1) / v.nodes.length).toFixed(3) : 0})`; mini(i); });
    modes.sync(); loop.sync(); retry.sync(); const p = G.parties[sel], run = !!p.run, lg = (run || lost[sel]) && G.set.vw === 2; show(sets, !lg); show(pager, lg); fine.max = 4.4; lab(fine, past ? '全滅した時' : who || (G.set.lg ? '要点だけ' : 'しぼる')); bGo.max = 6; lab(bGo, run ? (p.stop ? '帰還を待つ' : '部隊を帰す') : '出発'); cls(bGo, 'main', !run); cls(bForm, 'off', run);
  };
  function mini(i) { const v = view[i], p = G.parties[i]; rows[i].hp.forEach((x, k) => { const u = v?.units.find(u => u.i === k), t = `scaleY(${v ? (u ? (u.hp / u.mh).toFixed(2) : 0) : p.mem[k] ? 1 : 0})`; if (x._r !== t) { x._r = t; x.style.transform = t; } }); }
  function event(pi, e) {
    if (ui.cur !== 'field') return;
    if (!e) { low.sync(); if (pi === sel) { head(view[pi].z); show(live, true); show(idle, false); if (shown !== sel) { face(); shown = sel; } else { units(false); if (view[pi].ni === 0 && !end) fillLog(); } pan(false); } return; }
    if (e.d.length) mini(pi); if (pi !== sel) return; const v = view[pi]; for (const [i] of e.d) unit(i)?.set(v.units.find(u => u.i === i)); if (!e.late) act(e.a); for (const [i, n, k] of e.n) unit(i)?.hit(n, k); if (e.prize != null) prize(e.prize); if (!end && !past) { log.add(lines(e).filter(seen)); if (older.classList.contains('off') && readable().length > log.n) cls(older, 'off', false); } if (!v.units.some(u => u.i > 3)) fit(sG, e.r.x, 17); if (e.s) se(e.s, true);
  }
  // 固有装備を手に入れた時の札。上半分にせり上がり、読み終わるころに下がる
  let prT = 0; function prize(id) {
    const it = item(id), fx = it.fx.map(fxText).join('、'), tile = tint(icon(itemIcon(id), 'ic prize-i'), it.r), card = h('div.prize-c', {}, h('span.prize-h', {}, '固有装備'), tile, fit(h('b'), it.name, 12), fit(h('p'), fx, 22), fit(h('p.dim'), it.desc, 24)); clearTimeout(prT); prizeB.replaceChildren(h('div.lands', {}, landscape(it.r)), card); prizeB.hidden = false;
    anim(prizeB, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 420); anim(tile, [{ transform: 'translateY(60%) scale(.5)', opacity: 0 }, { transform: 'none', opacity: 1 }], 520, { delay: 260, fill: 'backwards' }); prT = setTimeout(() => { anim(prizeB, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 300).onfinish = () => { prizeB.hidden = true; }; }, 3000);
  }
  return { top, low, prize, enter: all, event, change: pi => { if (ui.cur === 'field') { if (pi === sel) all(); else low.sync(); } }, relayout: () => { if (ui.cur === 'field' && !log.hidden && log.layout()) fillLog(); } };
})();

// ---------------- 行き先 ----------------
const dest = (() => {
  let r = 0, z = 0, land = -1; const view1 = h('div.lands'), nm = h('b.plate.pl'), sub = h('span.plate.sub'), ds = h('p.lead2'), info = h('div.dinfo'), map = h('div.mapw'), top = h('div.t-dest', {}, h('div.strip', {}, view1, nm, sub), ds, h('div.dcol', {}, map, info));
  const st = stepper(() => r, (v, d) => { r = v; z = Math.min(r * 5 + 4, Math.max(r * 5, Math.min(G.top, ZONES - 1))); draw(); slideIn(box, d * 30); slideIn(view1, d * 24); }), box = h('div.zrows'), bBack = btn('戻る', () => go('field'), '', { se: 'back' }), bOk = btn('ここへ向かう', () => { const p = G.parties[sel]; p.z = z; p.res = null; save(); if (p.run) notice(`第${sel + 1}部隊は次の周から${zoneName(z)}へ`); go('field'); }, '.main'); bOk.max = 8;
  const low = h('div.l-dest', {}, st, box, h('div.acts.two', {}, bBack, bOk));
  function draw() {
    ui.region(r); const w = WORLD[r], k = zk(z), known = e => G.seenE.includes(e.id); if (land !== r) { land = r; view1.replaceChildren(...landscape(r)); } map.replaceChildren(worldMap(Math.floor(r / 12), zr(Math.min(ZONES - 1, G.top)), r, G.parties.filter((p, i) => i < partyCount() && p.mem.some(Boolean)).map(p => zr(p.z)))); fit(nm, w.n, 8); fit(sub, `${part(z)}　目安Lv${refLv(z)}`, 15); fit(ds, w.d, 27);
    const er = (e, b) => h('li', {}, icon(known(e) ? e.el : '無'), fit(h('span'), known(e) ? e.name : 'まだ見ていない敵', 9), b ? h('em', {}, 'ボス') : null), dp = dropOf(z), got = G.seenG.includes(dp); info.replaceChildren(h('ul', {}, zoneEnemies(z).map(e => er(e)), er(zoneBoss(z), true)), h('div.dm', {}, tint(icon('m' + zk(z)), r), fit(h('b'), matName(z), 9)), h('div.dm', {}, tint(icon(got ? itemIcon(dp) : 'lock'), r), fit(h('b'), got ? item(dp).name : 'ボスの持ち物', 9), h('em', {}, '稀に')), h('div.dm', {}, icon('G'), fit(h('b'), WORLD[r].f[k][0], 8), h('em', {}, EFFECT[WORLD[r].f[k][1]])), h('div.dm.dsky', {}, WORLD[r].sky.map(([n, el]) => [icon(el), fit(h('span'), n, 5.4)]).flat()));
    st.sync(); list(box, [0, 1, 2, 3, 4].map(i => r * 5 + i), i => 'z' + (i % 5), () => { const e = h('button.zrow', { tap: () => { if (e.zz > G.top) { notice(`${zoneName(e.zz - 1)}を踏破すると行ける`); return; } z = e.zz; draw(); } }, h('b'), h('span'), h('em'), h('i')); return e; }, (e, i) => { e.zz = i; const lock = i > G.top; txt(e.children[0], zk(i) + 1); fit(e.children[1], WORLD[zr(i)].z[zk(i)], 7); fit(e.children[2], lock ? '' : matName(i), 7.5); txt(e.children[3], lock ? '未到達' : i < G.top ? '踏破' : '挑戦中'); cls(e, 'on', i === z); cls(e, 'locked', lock); cls(e, 'clear', i < G.top); });
  }
  return { top, low, enter() { z = Math.min(G.parties[sel].z, ZONES - 1); r = zr(z); draw(); }, change() { if (ui.cur === 'dest') draw(); } };
})();

// ---------------- 編成 ----------------
const form = (() => {
  let slot = 0; const ttl = h('div.nm'), pw = h('div.sub2'), tm = h('p.team'), tf = h('p.dim'), cards = h('div.fcards'), top = h('div.t-form', {}, h('div.fhd', {}, ttl, pw), tm, tf, cards), slots = [0, 1, 2, 3].map(i => { const e = h('button.slot', { tap: () => { slot = i; draw(); } }, h('b'), h('span')); return e; }), sc = scroller(), so = btn('', () => { nextSort(); draw(); sc.toTop(); }, '.small'); so.max = 6;
  const bBack = btn('戻る', () => go('field'), '', { se: 'back' }), bSet = btn('編成帳', () => book(), '.small'), bOut = btn('外す', () => { if (place(sel, slot, 0)) { save(); draw(); } }), low = h('div.l-form', {}, h('div.slots', {}, slots), sc, h('div.acts', {}, bBack, so, bOut, bSet));
  // 編成帳。今の4人を残し、いつでも呼び出す
  bSet.max = 4; async function book() {
    const nm = s => s ? s.map(id => G.adv.find(a => a.id === id)?.name).join('・') : '空き', i = await choose('編成帳', ['空きを選ぶと、今の顔ぶれをそこに残す。'], [0, 1, 2, 3].map(i => [i, `${i + 1}番`, nm(G.sets[i])])); if (i == null) return;
    let v = 1; if (G.sets[i]) v = await ask(`編成帳の${i + 1}番`, [nm(G.sets[i])], [['やめる', 0], ['上書き', 1], ['呼び出す', 2, '.main']]); if (!v) return;
    if (v === 1) { if (keepSet(sel, i)) { se('paper'); notice(`今の顔ぶれを${i + 1}番に残した`); } else { se('no'); notice('残す冒険者がいない'); } } else { const miss = callSet(sel, i); G.parties[sel].res = null; se('equip'); notice(miss ? `${miss}人は派遣中で呼べない` : `${i + 1}番の顔ぶれにした`); slot = 0; draw(); slideIn(cards, 0, 14); } save();
  }
  function draw() {
    const p = G.parties[sel], ms = members(p), T = teamOf(ms), fx = new Map(); for (const t of T) for (const [k, n] of t.fx) fx.set(k, (fx.get(k) || 0) + n); fit(tm, T.length ? T.map(t => t.n).join('　') : '職業の組はなし', 25); fit(tf, T.length ? [...fx].map(fxText).join('、') : '決まった職業がそろうと、全員が強くなる', 28); txt(ttl, `第${sel + 1}部隊`); const all = ms.filter(Boolean); fit(pw, `強さ${all.reduce((s, a) => s + power(a), 0)}　${zoneName(p.z)}　目安Lv${refLv(p.z)}`, 20);
    cards.replaceChildren(...ms.map((a, i) => { if (!a) return h('div.fcard.empty' + (i === slot ? '.on' : ''), {}, '空き'); const s = stats(a, T); return h('div.fcard' + (i === slot ? '.on' : ''), {}, h('div.fh', {}, icon(a.el), fit(h('b'), a.name, 8), fit(h('span'), JOBS[a.job].name, 5), h('em', {}, 'Lv' + a.lv)), h('div.fs', {}, STATS.map((k, j) => h('span', {}, h('i', {}, k), h('b', {}, s.st[j]))))); }));
    slots.forEach((e, i) => { const a = ms[i]; fit(e.children[0], a ? a.name : '空き', 4.6); fit(e.children[1], a ? JOBS[a.job].name : '－', 5.5); cls(e, 'on', i === slot); cls(e, 'empty', !a); }); lab(so, sortName()); cls(bOut, 'off', !ms[slot]);
    list(sc.inner, sortAdv(G.adv), a => a.id, a => advRow(a, () => tapA(a.id)), (e, a) => { const q = partyOf(a.id); e.put(a, q === sel ? '編成中' : q >= 0 ? `第${q + 1}部隊` : ''); cls(e, 'on', p.mem[slot] === a.id); cls(e, 'dim', q >= 0 && !!G.parties[q].run); }); sc.measure();
  }
  function tapA(id) { const q = partyOf(id); if (q >= 0 && G.parties[q].run) { se('no'); notice(`第${q + 1}部隊で派遣中`); return; } const p = G.parties[sel]; if (p.mem[slot] === id) place(sel, slot, 0); else if (place(sel, slot, id)) { const e = [1, 2, 3].map(d => (slot + d) % 4).find(i => !p.mem[i]); if (e != null) slot = e; } p.res = null; save(); draw(); }
  return { top, low, enter() { const p = G.parties[sel]; if (p.run) { go('field'); return; } slot = Math.max(0, p.mem.indexOf(0)); draw(); }, change() { if (ui.cur === 'form') draw(); } };
})();
return { party, field, dest, form };
});
