// 戦況・行き先・編成の3画面。上半分は表示だけ、操作は下半分。
import { h, txt, cls, show, fit, num, list, scroller, seg, btn, lab, anim, slideIn, notice, ask, icon } from './kit.js';
import { landscape, shaft, setIcon, itemIcon, tint } from './art.js';
import { unitRow, logBox } from './unit.js';
import { WORLD, WEAK, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, refLv, item, dropOf, JOBS, power, stats, STATS, ZONES, ENEMIES } from './rules.js';
import { G, partyCount, partyOf, cleanLoot, save } from './state.js';
import { view, depart, members, recall, lines } from './run.js';
import { place } from './acts.js';
import { go, ui, advRow, sortAdv, nextSort, sortName, stepper } from './ui.js';
import { bgm, se, heat } from './audio.js';

const NTH = ['第1', '第2', '第3', '第4'], KIND = { B: '戦闘', X: '強敵', G: '採取', T: '宝箱', R: '休息' };
let sel = 0; export const party = () => sel;

// ---------------- 戦況 ----------------
export const field = (() => {
  const place1 = h('b.pl'), sub = h('span.sub'), nodes = h('div.nodes'), walker = h('i.walker'), way = h('div.way', {}, h('i.rail'), nodes, walker), log = logBox();
  const foes = h('div.side.foes'), allies = h('div.side.allies'), bag = h('div.side.bagv'), view1 = h('div.lands'), sIc = icon('G', 'ic big'), sT = h('b.sc-t'), sG = h('span.sc-g'), sc = h('div.scene', {}, view1, h('div.sc-b', {}, h('div.sc-i', {}, sIc), h('div', {}, sT, sG)));
  const F = [0, 1, 2, 3].map(() => unitRow(true)), A = [0, 1, 2, 3].map(() => unitRow(false)); foes.append(...F, sc); allies.append(...A);
  const idle = h('div.idle'), live = h('div.live', {}, way, allies, foes, bag, log), top = h('div.t-field', {}, h('div.hd', {}, place1, sub), live, idle);
  const rows = [0, 1, 2, 3].map(i => { const n = h('span.pn', {}, NTH[i]), pl = h('span.pp'), stt = h('span.ps'), hp = [0, 1, 2, 3].map(() => h('i')), bar = h('i.pbar'), e = h('button.prow', { tap: () => pick(i) }, n, h('span.pc', {}, pl, stt), h('span.php', {}, hp.map(x => h('span', {}, x))), bar); return Object.assign(e, { pl, stt, hp, bar }); });
  const loop = seg(['周回', '1回'], () => G.parties[sel].loop ? 0 : 1, i => { G.parties[sel].loop = !i; low.sync(); save(); }), retry = seg(['帰還', '再挑戦'], () => G.parties[sel].retry ? 1 : 0, i => { G.parties[sel].retry = !!i; save(); });
  const bDest = btn('行き先', () => go('dest')), bForm = btn('編成', () => go('form')), bGo = btn('出発', start, '.main', { se: null });
  // 記録をさかのぼる札。記録を見ている時だけ、周回の札と入れ替わる
  let end = 0; const older = btn('前の記録', () => page(-1), '.small'), newer = btn('次の記録', () => page(1), '.small'), latest = btn('最新', () => { end = 0; fillLog(); }, '.small'), pager = h('div.pager', {}, older, newer, latest);
  const modes = seg(['味方', '敵', '記録', '荷物'], () => G.set.vw, i => { if (G.set.vw === i) return; const d = i > G.set.vw ? 1 : -1; G.set.vw = i; end = 0; save(); face(); low.sync(); slideIn(live, d * 24); }), sets = h('div.sets', {}, h('label', {}, h('span', {}, '勝ったら'), loop), h('label', {}, h('span', {}, '全滅なら'), retry));
  const low = h('div.l-field', {}, modes, h('div.prows', {}, rows), sets, pager, h('div.acts', {}, bDest, bForm, bGo));
  let region = -1, shown = -1, acting = -1;
  function pick(i) { if (i >= partyCount()) { notice(`${zoneName([0, 1, 3, 6][i])}を踏破すると第${i + 1}部隊を組める`); return; } if (i === sel) return; const d = i > sel ? 1 : -1; sel = i; end = 0; all(); slideIn(live, d * 24); }
  async function start() {
    const p = G.parties[sel]; if (p.run) { se('tap'); const v = await ask(`第${sel + 1}部隊を帰す`, ['戦利品はどちらでも持ち帰る。'], [['続ける', 0], ['すぐ帰す', 1], ['この周で帰す', 2, '.main']]); if (v === 1) recall(sel); else if (v === 2 && p.run) p.stop = true; all(); return; }
    if (!p.mem.some(Boolean)) { se('no'); notice('先に編成で冒険者を入れる'); go('form'); return; } if (depart(sel)) { se('depart'); save(); if (!G.tip) G.tip = 1; }
  }
  function head(z) {
    heat(view[sel]?.type === 'X'); const r = zr(z); if (region !== r) { region = r; view1.replaceChildren(...landscape(r)); ui.region(r); } fit(place1, WORLD[r].n, 8); const v = view[sel], p = G.parties[sel]; fit(sub, `${zk(z) + 1}区 ${WORLD[r].z[zk(z)]}${v ? `　${v.lap}周目` : ''}${p.stop ? '　帰還予定' : ''}`, 16);
  }
  function pan(jump) { const v = view[sel]; if (!v) return; const n = v.nodes.length, k = v.ni, [f, m] = view1.children; for (const [e, d] of [[f, 5], [m, 13]]) { if (jump) e.classList.add('jump'); e.style.transform = `translate3d(${-((k * d) % 50)}%,0,0)`; if (jump) { void e.getBoundingClientRect(); e.classList.remove('jump'); } }
    if (nodes.childElementCount !== n || nodes._l !== v.lap + ':' + sel) { nodes._l = v.lap + ':' + sel; nodes.replaceChildren(...v.nodes.map(c => h('span.nd.nd' + c, {}, icon(c)))); } [...nodes.children].forEach((e, i) => { cls(e, 'done', i < k); cls(e, 'now', i === k); }); if (jump) walker.classList.add('jump'); walker.style.transform = `translateX(${(k + .5) / n * 100}%)`; if (jump) { void walker.offsetWidth; walker.classList.remove('jump'); } }
  // 選んでいる面だけを描く。隠れている面には触らない
  function face() { const m = G.set.vw; show(allies, m === 0); show(foes, m === 1); show(bag, m === 3); log.layout(); units(true); fillLog(); }
  function units(jump) {
    const v = view[sel], m = G.set.vw; if (!v) return; acting = -1;
    if (m === 0) for (let i = 0; i < 4; i++) { A[i].act(false); A[i].put(v.units.find(u => u.i === i), jump); }
    if (m === 1) { const bat = v.units.some(u => u.i > 3); for (let i = 0; i < 4; i++) { F[i].act(false); F[i].put(bat ? v.units.find(u => u.i === 4 + i) : null, true); } show(sc, !bat); if (!bat) { setIcon(sIc, v.type); sIc.setAttribute('class', 'ic big'); txt(sT, KIND[v.type]); fit(sG, WORLD[zr(v.z)].z[zk(v.z)] + 'にて', 21); } }
    if (m === 3) loot();
  }
  function loot() {
    const r = G.parties[sel].run, o = cleanLoot(r.sum); for (const k of ['gold', 'xp']) o[k] += r.loot[k]; for (const k of ['mats', 'gear']) for (const i in r.loot[k]) o[k][i] = (o[k][i] || 0) + r.loot[k][i];
    const l = goods(o); bag.replaceChildren(h('div.res-g', {}, kv('お金', num(o.gold) + '銭'), kv('経験値', num(o.xp))), l.length ? h('div.res-m', {}, l.slice(0, 8)) : h('p.dim', {}, 'まだ何も拾っていない'));
  }
  const goods = L => [...Object.entries(L.gear).sort((a, b) => item(+b[0]).uniq - item(+a[0]).uniq).map(([g, n]) => h('span.rare', {}, tint(icon(itemIcon(+g)), item(+g).r), fit(h('em'), item(+g).name, 7), h('b', {}, '×' + n))), ...Object.entries(L.mats).sort((a, b) => b[0] - a[0]).map(([m, n]) => h('span', {}, tint(icon('m' + zk(+m)), zr(+m)), fit(h('em'), matName(+m), 7), h('b', {}, '×' + num(n))))];
  const fillLog = () => { const v = view[sel]; if (!v) return; const base = v.n - v.log.length; if (end && end < base + log.n) end = Math.min(v.n, base + log.n); if (end >= v.n) end = 0; log.fill(v.log, end ? end - base : v.log.length); cls(older, 'off', (end || v.n) - base <= log.n); cls(newer, 'off', !end); cls(latest, 'off', !end); };
  function page(d) { const v = view[sel]; if (!v) return; end = (end || v.n) + d * (log.n - 1); fillLog(); }
  const unit = i => i < 0 ? null : i < 4 ? (G.set.vw === 0 ? A[i] : null) : G.set.vw === 1 ? F[i - 4] : null;
  function act(i) { if (acting === i) return; unit(acting)?.act(false); acting = i; unit(i)?.act(true); }
  function idleView() {
    const p = G.parties[sel], ms = members(p), res = p.res, o = [];
    if (res) {
      const L = res.sum; o.push(h('div.res-h.' + (res.win ? 'win' : 'lose'), {}, h('b', {}, res.win ? '帰還' : '全滅して帰還'), h('span', {}, `${WORLD[zr(res.z)].n} ${zk(res.z) + 1}区　${res.laps}周`)), h('div.res-g', {}, kv('お金', num(L.gold) + '銭'), kv('経験値', num(L.xp))));
      if (!res.win && res.by) o.push(why(res)); o.push(h('div.res-l', {}, ms.map((a, i) => a ? h('div', {}, icon(a.el), fit(h('b'), a.name, 5.5), h('span' + (res.lv[i] && a.lv > res.lv[i] ? '.up' : ''), {}, res.lv[i] && a.lv > res.lv[i] ? `Lv${res.lv[i]}から${a.lv}` : `Lv${a.lv}`)) : null)), h('div.res-m', {}, goods(L).slice(0, res.win ? 12 : 8)), h('div.deco', {}, h('div.lands', {}, landscape(zr(res.z)))));
    } else if (ms.some(Boolean)) {
      const w = WORLD[zr(p.z)], av = ms.filter(Boolean); o.push(h('div.lands', {}, landscape(zr(p.z))), fit(h('p.lead'), w.d, 27), h('div.idle-m', {}, ms.map(a => a ? h('div', {}, icon(a.el), fit(h('b'), a.name, 6), fit(h('span'), JOBS[a.job].name, 6), h('em', {}, 'Lv' + a.lv)) : h('div.empty', {}, '空き')))); o.push(fit(h('p.hint'), G.tip ? `目安Lv${refLv(p.z)}　部隊の平均Lv${Math.round(av.reduce((s, a) => s + a.lv, 0) / av.length)}` : '「出発」で部隊が降りていく。先に武器を1つ作れる', 26));
    } else o.push(h('div.lands', {}, landscape(zr(p.z))), h('p.lead', {}, 'この部隊には誰もいない。'), h('p.hint', {}, '「編成」で冒険者を4人まで入れられる')); idle.replaceChildren(...o);
  }
  // 負けた時は、どこで何にやられたかと打つ手を出す
  function why(res) { const e = ENEMIES.get(res.by[0]), up = WEAK[e.el]; return h('div.why', {}, icon(e.el), fit(h('p'), `${res.at + 1}か所目で全滅。${e.name}から合わせて${num(res.by[1])}受けた`, 23), h('span'), fit(h('p'), up ? `${up}の武器を持たせると${e.name}の弱点を突ける` : 'Lvと装備を整えるか、ひとつ前の区で力をつける', 23)); }
  const kv = (k, v) => h('div.kv', {}, h('span', {}, k), h('b', {}, v));
  function all() {
    const v = view[sel], p = G.parties[sel]; head(v ? v.z : p.z); show(live, !!v); show(idle, !v); if (v) { face(); pan(shown !== sel); } else idleView(); shown = v ? sel : -1; low.sync(); if (ui.cur === 'field') bgm(zr(v ? v.z : p.z));
  }
  low.sync = () => {
    const pc = partyCount(); G.parties.forEach((p, i) => { const r = rows[i], v = view[i], on = i < pc; cls(r, 'on', i === sel); cls(r, 'locked', !on); if (!on) { txt(r.pl, ''); fit(r.stt, `${zoneName([0, 1, 3, 6][i])}の踏破で組める`, 17); r.bar.style.transform = 'scaleX(0)'; r.hp.forEach(x => x.style.transform = 'scaleY(0)'); return; } fit(r.pl, `${WORLD[zr(v ? v.z : p.z)].n} ${zk(v ? v.z : p.z) + 1}区`, 9); txt(r.stt, v ? `${KIND[v.type]}　${v.lap}周目` : p.res ? (p.res.win ? '帰還した' : '全滅した') : p.mem.some(Boolean) ? '待機中' : '空き'); cls(r, 'run', !!v); cls(r, 'fresh', !v && !!p.res); r.bar.style.transform = `scaleX(${v ? ((v.ni + 1) / v.nodes.length).toFixed(3) : 0})`; mini(i); });
    modes.sync(); loop.sync(); retry.sync(); const p = G.parties[sel], run = !!p.run, lg = run && G.set.vw === 2; show(sets, !lg); show(pager, lg); bGo.max = 6.5; lab(bGo, run ? (p.stop ? '帰還を待つ' : '部隊を帰す') : '出発'); cls(bGo, 'main', !run); cls(bForm, 'off', run);
  };
  function mini(i) { const v = view[i], p = G.parties[i]; rows[i].hp.forEach((x, k) => { const u = v?.units.find(u => u.i === k), t = `scaleY(${v ? (u ? (u.hp / u.mh).toFixed(2) : 0) : p.mem[k] ? 1 : 0})`; if (x._r !== t) { x._r = t; x.style.transform = t; } }); }
  function event(pi, e) {
    if (ui.cur !== 'field') return;
    if (!e) { low.sync(); if (pi === sel) { head(view[pi].z); show(live, true); show(idle, false); if (shown !== sel) { face(); shown = sel; } else { units(false); if (view[pi].ni === 0 && !end) fillLog(); } pan(false); } return; }
    if (e.d.length) mini(pi); if (pi !== sel) return; const v = view[pi]; for (const [i] of e.d) unit(i)?.set(v.units.find(u => u.i === i)); if (!e.late) act(e.a); for (const [i, n, k] of e.n) unit(i)?.hit(n, k); if (!end) log.add(lines(e)); if (e.k === 'get' || e.k === 'rare' || e.k === 'gather') fit(sG, e.t, 21); if (e.s) se(e.s, true);
  }
  return { top, low, enter: all, event, change: pi => { if (ui.cur === 'field') { if (pi === sel) all(); else low.sync(); } }, relayout: () => { if (ui.cur === 'field' && view[sel]) { log.layout(); fillLog(); } } };
})();

// ---------------- 行き先 ----------------
export const dest = (() => {
  let r = 0, z = 0, half = -1; const art = h('div.shaft-w'), mark = h('i.depth'), nm = h('div.nm'), sub = h('div.sub2'), ds = h('p.lead2'), info = h('div.dinfo'), top = h('div.t-dest', {}, h('div.shaft-b', {}, art, mark), h('div.dcol', {}, nm, sub, ds, info));
  const st = stepper(() => r, (v, d) => { r = v; z = Math.min(r * 5 + 4, Math.max(r * 5, G.top)); draw(); slideIn(box, d * 30); slideIn(info, 0, d * 14); }), box = h('div.zrows'), bBack = btn('戻る', () => go('field'), '', { se: 'back' }), bOk = btn('ここへ向かう', () => { const p = G.parties[sel]; p.z = z; p.res = null; save(); if (p.run) notice(`第${sel + 1}部隊は次の周から${zoneName(z)}へ`); go('field'); }, '.main'); bOk.max = 8;
  const low = h('div.l-dest', {}, st, box, h('div.acts.two', {}, bBack, bOk));
  function draw() {
    ui.region(r); const w = WORLD[r], k = zk(z), known = e => G.seenE.includes(e.id), hf = Math.floor(r / 12); if (half !== hf) { half = hf; art.replaceChildren(shaft(120, 384, hf * 12)); } mark.style.transform = `translateY(${(r % 12 + (k + .5) / 5) / 12 * 100}%)`; fit(nm, w.n, 11); fit(sub, `${k + 1}区 ${w.z[k]}　目安Lv${refLv(z)}`, 18); txt(ds, w.d);
    const er = (e, b) => h('li', {}, icon(known(e) ? e.el : '無'), fit(h('span'), known(e) ? e.name : 'まだ見ていない敵', 9), b ? h('em', {}, 'ボス') : null), dp = dropOf(z), got = G.seenG.includes(dp); info.replaceChildren(h('ul', {}, zoneEnemies(z).map(e => er(e)), er(zoneBoss(z), true)), h('div.dm', {}, h('em', {}, '素材'), tint(icon('m' + zk(z)), r), fit(h('b'), matName(z), 9)), h('div.dm', {}, h('em', {}, '稀に'), tint(icon(got ? itemIcon(dp) : 'lock'), r), fit(h('b'), got ? item(dp).name : 'ボスの持ち物', 9)));
    st.sync(); list(box, [0, 1, 2, 3, 4].map(i => r * 5 + i), i => 'z' + (i % 5), i => { const e = h('button.zrow', { tap: () => { if (e.zz > G.top) { notice(`${zoneName(e.zz - 1)}を踏破すると行ける`); return; } z = e.zz; draw(); } }, h('b'), h('span'), h('em'), h('i')); return e; }, (e, i) => { e.zz = i; const lock = i > G.top; txt(e.children[0], zk(i) + 1); fit(e.children[1], WORLD[zr(i)].z[zk(i)], 7); fit(e.children[2], lock ? '' : matName(i), 7.5); txt(e.children[3], lock ? '未到達' : i < G.top ? '踏破' : '挑戦中'); cls(e, 'on', i === z); cls(e, 'locked', lock); cls(e, 'clear', i < G.top); });
  }
  return { top, low, enter() { z = Math.min(G.parties[sel].z, ZONES - 1); r = zr(z); draw(); }, change() { if (ui.cur === 'dest') draw(); } };
})();

// ---------------- 編成 ----------------
export const form = (() => {
  let slot = 0; const ttl = h('div.nm'), pw = h('div.sub2'), cards = h('div.fcards'), top = h('div.t-form', {}, ttl, pw, cards), slots = [0, 1, 2, 3].map(i => { const e = h('button.slot', { tap: () => { slot = i; draw(); } }, h('b'), h('span')); return e; }), sc = scroller(), so = btn('', () => { nextSort(); draw(); sc.toTop(); }, '.small'); so.max = 6;
  const bBack = btn('戻る', () => go('field'), '', { se: 'back' }), bOut = btn('外す', () => { if (place(sel, slot, 0)) { save(); draw(); } }), low = h('div.l-form', {}, h('div.slots', {}, slots), sc, h('div.acts', {}, bBack, so, bOut));
  function draw() {
    const p = G.parties[sel], ms = members(p); txt(ttl, `第${sel + 1}部隊`); const all = ms.filter(Boolean); txt(pw, `強さ ${all.reduce((s, a) => s + power(a), 0)}　行き先 ${zoneName(p.z)}　目安Lv${refLv(p.z)}`);
    cards.replaceChildren(...ms.map((a, i) => { if (!a) return h('div.fcard.empty' + (i === slot ? '.on' : ''), {}, '空き'); const s = stats(a); return h('div.fcard' + (i === slot ? '.on' : ''), {}, h('div.fh', {}, icon(a.el), fit(h('b'), a.name, 8), fit(h('span'), JOBS[a.job].name, 5), h('em', {}, 'Lv' + a.lv)), h('div.fs', {}, STATS.map((k, j) => h('span', {}, h('i', {}, k), h('b', {}, s.st[j]))))); }));
    slots.forEach((e, i) => { const a = ms[i]; fit(e.children[0], a ? a.name : '空き', 4.6); fit(e.children[1], a ? JOBS[a.job].name : '－', 5.5); cls(e, 'on', i === slot); cls(e, 'empty', !a); }); lab(so, sortName()); cls(bOut, 'off', !ms[slot]);
    list(sc.inner, sortAdv(G.adv), a => a.id, a => advRow(a, () => tapA(a.id)), (e, a) => { const q = partyOf(a.id); e.put(a, q === sel ? '編成中' : q >= 0 ? `第${q + 1}部隊` : ''); cls(e, 'on', p.mem[slot] === a.id); cls(e, 'dim', q >= 0 && !!G.parties[q].run); }); sc.measure();
  }
  function tapA(id) { const q = partyOf(id); if (q >= 0 && G.parties[q].run) { se('no'); notice(`第${q + 1}部隊で派遣中`); return; } const p = G.parties[sel]; if (p.mem[slot] === id) place(sel, slot, 0); else if (place(sel, slot, id)) { const e = [1, 2, 3].map(d => (slot + d) % 4).find(i => !p.mem[i]); if (e != null) slot = e; } p.res = null; save(); draw(); }
  return { top, low, enter() { const p = G.parties[sel]; if (p.run) { go('field'); return; } slot = Math.max(0, p.mem.indexOf(0)); draw(); }, change() { if (ui.cur === 'form') draw(); } };
})();
