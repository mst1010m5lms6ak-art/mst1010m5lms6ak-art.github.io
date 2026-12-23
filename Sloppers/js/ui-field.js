// バトルと、行き先を選ぶ地図。
SL('ui-field', ['kit', 'art', 'unit', 'rules', 'state', 'run', 'ui', 'audio'], ({ h, txt, cls, show, fit, em, num, list, scroller, seg, btn, lab, anim, slideIn, notice, ask, icon }, { EL, seal, emblem, worldMap, setIcon, itemIcon, tint }, { card, lane, logBox, makeRow, putRow }, { WORLD, WEAK, zr, zk, zoneName, zoneEnemies, zoneBoss, matName, refLv, item, dropOf, ZONES, FRONT, ENEMIES, fxText }, { G, byId, cleanLoot, save }, { now, depart, members, recall, lines }, { ui, go, sync, miniSync, sheet, line, lastR }, { bgm, se }) => {
const EFFECT = { 食: 'HP回復', 飲: 'CT加速', 砥: '攻撃上昇', 守: '防御上昇', 軽: 'SPD上昇', 値: '換金', 材: '素材追加' };
const KIND = { B: 'バトル', X: 'ボス戦', G: '採取', T: '宝箱', R: '休息' };
const who = i => i < 5 && G.party.run ? byId(G.party.run.mem[i]) : null, spot = z => `${zk(z) + 1}区 ${WORLD[zr(z)].z[zk(z)]}`;
const march = () => seg(['進軍', '周回'], () => G.party.hold ? 1 : 0, i => { G.party.hold = !!i; notice(i ? '同じ区を回り続ける' : '踏破するたび、次の区へ進む'); save(); });
// 獲得品の札
const goods = L => [...(L.stone ? [['stone', null, '召喚石', L.stone, 1]] : []), ...Object.entries(L.gear).sort((a, b) => item(+b[0]).uniq - item(+a[0]).uniq).map(([g, n]) => [itemIcon(+g), item(+g).r, item(+g).name, n, 1]), ...Object.entries(L.mats).sort((a, b) => b[0] - a[0]).map(([m, n]) => ['m' + zk(+m), zr(+m), matName(+m), n, 0])];
const good = ([k, r, t, n, hot]) => h('div.gd' + (hot ? '.hot' : ''), {}, r == null ? icon(k) : tint(icon(k), r), fit(h('span'), t, 6.4), h('b', {}, num(n)));

// ---------------- バトル ----------------
const field = (() => {
  const place = h('h1'), sub = h('span'), sky = h('div.skyt', {}, icon('無'), h('span')), nodes = h('div.nodes'), foes = h('div.foes'), F = [0, 1, 2, 3].map(() => card(true)), sI = h('div.scn-i', {}, icon('G')), sT = h('b'), sG = h('p'), scn = h('div.scn', { hidden: '' }, sI, sT, sG);
  const bW = h('span.bn-w'), bA = h('b'), bN = h('em'), ban = h('div.ban', {}, h('div.bn-s'), bW, bA, bN), over = h('div.over', { hidden: '' }); foes.append(...F);
  const top = h('div', {}, h('div.hd', {}, place, sub), h('div.route', {}, nodes), sky, foes, scn, ban, over);
  const ln = lane(), A = [0, 1, 2, 3, 4].map(i => card(false, () => { const a = who(i); if (a) go('member', { id: a.id, tab: 0 }); })), log = logBox(), logB = h('button.logb', { tap: () => detail(2), 'aria-label': '記録を開く' }, log), mode = march();
  const low = h('div', {}, ln, h('div.allies', {}, A), logB, h('div.acts.bt', {}, mode, btn('行き先', () => go('map')), btn('詳細', () => detail(0)), btn('撤退', leave)));
  let seen = null, overT = 0, bk = '';
  const on = () => ui.cur === 'field';
  async function leave() { if (!await ask('撤退する', ['ここまでの獲得品は、すべて持ち帰る。', 'この周の踏破は記録されない。'], [['続ける', 0], ['撤退', 1, '.bad']])) return; if (!G.party.run) return; const r = recall(); se('back2'); go('map'); const o = r.sum; sheet('獲得品', loot(o, `${zoneName(r.z)}　${r.lap}周`)); }
  function loot(o, t) { const l = goods(o), sc = scroller(); sc.inner.append(h('div.lt', {}, h('span', {}, t), h('b', {}, num(o.gold) + 'G'), h('b', {}, 'EXP' + num(o.xp))), h('div.gds', {}, l.length ? l.map(good) : h('p.none', {}, '獲得品はまだない'))); return sc; }
  const deeds = r => { const sc = scroller(), ms = members(r), top = [0, 1, 2].map(k => Math.max(1, ...r.tot.map(t => t[k]))); sc.inner.append(h('div.dh', {}, h('span'), h('span', {}, 'ダメージ'), h('span', {}, '回復'), h('span', {}, '被ダメージ')), ...ms.map((a, i) => a ? h('div.dd', {}, h('span.di', {}, emblem(a)), h('div', {}, fit(h('b'), a.name, 5), h('em', {}, r.lv[i] && a.lv > r.lv[i] ? `Lv${r.lv[i]}→${a.lv}` : 'Lv' + a.lv)), ...r.tot[i].map((n, k) => { const f = h('i'); f.style.transform = `scaleX(${(n / top[k]).toFixed(3)})`; return h('span.dv.k' + k, {}, fit(h('b'), num(n), 4.4), h('span', {}, f)); })) : null).filter(Boolean)); return sc; };
  // 詳しい戦況。獲得品・活躍・記録を切り替える
  let live = null; function detail(k) {
    const r = G.party.run; if (!r) return; const body = h('div.sht-b'), tabs = seg(['獲得品', '活躍', '記録'], () => k, i => { k = i; draw(); }); sheet('', body, { tabs, end: () => { live = null; } }); draw();
    function draw() {
      tabs.sync(); live = null; const r = G.party.run; if (!r) return; if (k === 0) { const o = cleanLoot(r.sum); for (const q of ['gold', 'xp', 'stone']) o[q] += r.loot[q]; for (const q of ['mats', 'gear']) for (const i in r.loot[q]) o[q][i] = (o[q][i] || 0) + r.loot[q][i]; body.replaceChildren(loot(o, `${r.lap}周目`)); return; }
      if (k === 1) { body.replaceChildren(deeds(r)); return; }
      const sc = scroller('.log'); body.replaceChildren(sc); const W = (sc.inner.clientWidth || 300) / parseFloat(getComputedStyle(sc.inner).fontSize) - .5, add = l => { const p = makeRow(); putRow(p, l, W); sc.inner.append(p); }; now.view.log.slice(-240).forEach(add); sc.inner.scrollTop = 1e6; sc.measure();
      live = ls => { const near = sc.inner.scrollTop > sc.inner.scrollHeight - sc.inner.clientHeight - 40; ls.forEach(add); while (near && sc.inner.children.length > 300) sc.inner.firstChild.remove(); if (near) sc.inner.scrollTop = 1e6; sc.measure(); };
    }
  }
  function banner(k, w, a, n, el, side) { txt(bW, w); fit(bA, a, 9); fit(bN, n, 6); const c = `ban ${k} s${side}${el === '光' ? ' lite' : ''}`; ban.className = c; ban.style.setProperty('--c', EL[el]?.[0] || '#33424f'); if (k !== bk || k === 'big' || k === 'end') anim(ban, [{ transform: `translate3d(${side ? 12 : -12}%,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], 170); bk = k; }
  function route(v) { const id = v.lap + v.nodes.join(''); if (nodes._l !== id) { nodes._l = id; nodes.replaceChildren(...v.nodes.map(c => h('span.nd.nd' + c, {}, icon(c)))); } [...nodes.children].forEach((e, i) => { cls(e, 'done', i < v.ni); cls(e, 'now', i === v.ni); }); }
  function stand(jump) { // 場面の頭。敵と味方をそろえ直す
    const v = now.view; if (!v) return; const r = zr(v.z), us = v.units, bat = us.some(u => u.i > 4); ui.region(r); fit(place, WORLD[r].n, 8); fit(sub, `${spot(v.z)}　${v.lap}周目`, 15); show(sky, !!v.sky); if (v.sky) { setIcon(sky.firstChild, v.sky.el); fit(sky.lastChild, v.sky.n, 6); } route(v); ui.pan(v.ni, jump);
    A.forEach((e, i) => e.put(us.find(u => u.i === i), who(i))); foes.className = 'foes n' + us.filter(u => u.i > 4).length + (us.some(u => u.boss) ? ' hasb' : ''); F.forEach((e, i) => e.put(us.find(u => u.i === 5 + i))); show(foes, bat); show(scn, !bat);
    ln.put(us, who); for (const u of us) ln.live(u.i, u.hp > 0); if (bat) { if (!jump) F.forEach((e, i) => { if (us.some(u => u.i === 5 + i)) anim(e, [{ transform: 'translate3d(30%,0,0)', opacity: 0 }, { transform: 'none', opacity: 1 }], 300, { delay: i * 70, fill: 'backwards' }); }); } else { setIcon(sI.firstChild, v.type); txt(sT, KIND[v.type]); fit(sG, WORLD[r].z[zk(v.z)], 20); if (!jump) anim(scn, [{ transform: 'translateY(8%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 260); }
    banner('end', '', bat ? (v.type === 'X' ? 'ボス戦' : `バトル ${v.nodes.slice(0, v.ni + 1).filter(c => c === 'B').length}/${v.nodes.filter(c => c === 'B').length}`) : KIND[v.type], '', '無', 0); gauges(true);
  }
  function gauges(all) { const v = now.view, t = v?.ct; if (!t) { if (all && v) for (const u of v.units) ln.go(u.i, 0, 0, 0); return; } const at = performance.now() - t.t0; for (const [i, f] of t.f) ln.go(i, f, t.c.find(x => x[0] === i)[1], t.ms, at); }
  const unit = i => i > 4 ? F[i - 5] : A[i], small = () => { const v = now.view; if (v) miniSync(v, v.type === 'B' || v.type === 'X' ? KIND[v.type] : KIND[v.type], zoneName(v.z)); };
  function event(e) {
    if (!on()) { small(); return; } if (!e) { stand(false); sync(); return; } const v = now.view, r = e.r, a = v.units.find(u => u.i === e.a), sum = new Map();
    for (const [i] of e.d) { const u = v.units.find(u => u.i === i); unit(i).set(u); ln.live(i, u.hp > 0); } for (const [i, n, k, c] of e.n) { const q = i + k, o = sum.get(q); sum.set(q, [i, (o?.[1] || 0) + n, k, c || o?.[3]]); }
    for (const [i, n, k, c] of sum.values()) unit(i).hit(n, k, EL[a?.el || '無'][2], c); if (a && !e.late && r.a) { unit(e.a).act(); ln.act(e.a); }
    if (r.a) banner(['skill', 'heal', 'buff'].includes(e.k) || e.k === 'crit' && r.a.length > 2 ? 'big' : 'nor', r.w, r.a, r.n === '' ? '' : String(r.n), a?.el, r.ws); else if (e.k === 'move') banner('big', r.w, r.x, '', a?.el, r.ws); else if (['win', 'lose', 'boss', 'start'].includes(e.k)) { if (e.k === 'win' || e.k === 'lose') banner('end', '', r.h, '', '無', 0); } else if (r.h && !v.units.some(u => u.i > 4) && !e.late) { fit(sG, r.x, 24); txt(sT, r.h); anim(sG, [{ transform: 'translateY(30%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 200); }
    if (e.f) gauges(); const ls = lines(e); if (!live) log.add(ls); else live(ls); if (e.prize != null) prize(e.prize); if (e.s) se(e.s, true); if (e.late) sync();
  }
  // 周の終わりの面。成果と次に向かう区を短く見せる
  function lap(o) {
    if (!on()) { if (!o.win) notice(`全滅。${zoneName(o.next)}へ後退`, 'lose'); return; } const l = goods(o.loot), foe = o.by && ENEMIES.get(o.by[0]), w = foe && WEAK[foe.el];
    cover(h('div.lap' + (o.win ? '' : '.ng'), {}, h('b.lp-t', {}, o.win ? '踏破' : '全滅'), fit(h('span.lp-z'), zoneName(o.z), 12), h('div.lp-g', {}, h('b', {}, num(o.loot.gold) + 'G'), h('b', {}, 'EXP' + num(o.loot.xp)), o.ups ? h('b.yl', {}, `${o.ups}人がLvアップ`) : null), foe ? h('div.lp-w', {}, h('span.lp-s', {}, seal(foe)), h('div', {}, line(`${foe.name}から${num(o.by[1])}の被ダメージ`, 'p', 19), line(w ? `弱点は${w}属性。${w}の武器とスキルが有効` : '装備を強化して、戦力を上げよう', 'p', 19))) : h('div.gds', {}, l.slice(0, l.length > 6 ? 5 : 6).map(good), l.length > 6 ? h('div.gd', {}, h('span', {}, `ほか${l.length - 5}種`)) : null), line(o.next === o.z ? `続けて${zoneName(o.next)}へ` : `${zoneName(o.next)}へ${o.next > o.z ? '進軍' : o.win ? '向かう' : '後退'}`, 'p.lp-n', 20)), o.win ? 2500 : 4100);
  }
  function prize(id) { const it = item(id); cover(h('div.lap.prz', {}, h('b.lp-t', {}, '固有装備'), tint(icon(itemIcon(id), 'ic prize-i'), it.r), fit(h('b.lp-z'), it.name, 12), line(it.fx.map(fxText).join('、'), 'p', 27), line(it.desc, 'p.dim', 27)), 3000); }
  function cover(box, ms) { clearTimeout(overT); over.replaceChildren(box); over.hidden = false; anim(box, [{ transform: 'translate3d(-104%,0,0)' }, { transform: 'none' }], 260); [...box.querySelectorAll('.gd,.lp-w')].forEach((e, i) => anim(e, [{ transform: 'translateX(-14%)', opacity: 0 }, { transform: 'none', opacity: 1 }], 220, { delay: 220 + i * 60, fill: 'backwards' })); overT = setTimeout(() => { anim(box, [{ transform: 'none' }, { transform: 'translate3d(104%,0,0)' }], 220).onfinish = () => { over.hidden = true; }; }, ms); }
  function all() { const v = now.view; if (!v) return; over.hidden = true; log.layout(); log.fill(v.log); mode.sync(); stand(true); bgm(zr(v.z)); }
  return { top, low, enter: all, event: e => { if (!e && now.view.ni === 0) bgm(zr(now.view.z)); event(e); }, lap, prize, small, change() { mode.sync(); }, leave() { clearTimeout(overT); over.hidden = true; }, relayout: () => { if (on() && log.layout() && now.view) log.fill(now.view.log); } };
})();

// ---------------- 地図 ----------------
const map = (() => {
  let z = 0, half = 0; const mode = march(), nm = h('h1'), ds = h('p.ds'), info = h('div.minfo'), top = h('div', {}, h('div.hd', {}, nm), ds, h('div.gap'), info), mapB = h('div.mapb'), flip = btn('', () => { half = 1 - half; pickLand(half * 12 + Math.min(z % 60 / 5 | 0, half ? lastR() - 12 : 11)); }, '.small', { se: 'open' }), areas = h('div.areas');
  const bForm = btn('編成', () => go('form')), bBack = btn('戻る', () => go('field'), '', { se: 'back' }), bGo = btn('出撃', start, '.main', { se: null }), acts = h('div.acts'), low = h('div', {}, h('div.mrow', {}, h('div.mcol', {}, mapB, flip), areas), acts); bGo.max = 7;
  function pickLand(r) { if (r > lastR()) { se('no'); notice(`${zoneName(r * 5 - 1)}の踏破で解放`); return; } if (r !== zr(z)) { se('tap'); z = Math.min(r * 5 + 4, G.top, ZONES - 1); } half = r > 11 ? 1 : 0; draw(); slideIn(areas, 16); slideIn(info, 16); bgm(r); }
  function start() {
    const p = G.party; p.z = z; if (p.run) { se('depart'); notice(p.run.z === z ? `${zoneName(z)}で冒険を続ける` : `この周が終わりしだい${zoneName(z)}へ`); save(); go('field'); return; }
    if (!p.mem.some(Boolean)) { se('no'); go('form'); return; } if (depart()) { se('depart'); save(); go('field'); }
  }
  function draw() {
    const r = zr(z), w = WORLD[r], k = zk(z), run = !!G.party.run, known = e => G.seenE.includes(e.id), top1 = Math.min(ZONES - 1, G.top); ui.region(r); fit(nm, w.n, 8); fit(ds, w.d, 30);
    mapB.replaceChildren(worldMap(half, zr(top1), r, [zr(G.party.run?.z ?? G.party.z)], pickLand)); show(flip, G.top >= FRONT); lab(flip, half ? '表世界' : '裏世界');
    const weak = e => known(e) ? h('span.wk', {}, h('i', {}, '弱点'), WEAK[e.el] ? icon(WEAK[e.el]) : h('b', {}, '－')) : h('span.wk', {}, h('i', {}, '未遭遇')), foe = (e, b) => { const art = known(e) ? seal(e) : h('span.unk', {}, icon('lock')); return b ? h('div.fo.bs', {}, art, h('div', {}, h('i', {}, 'ボス'), fit(h('b'), known(e) ? e.name : '未遭遇', 8), known(e) ? weak(e) : null)) : h('div.fo', {}, art, weak(e)); }, dp = dropOf(z), got = G.seenG.includes(dp), ms = members(G.party).filter(Boolean), lv = Math.round(ms.reduce((s, a) => s + a.lv, 0) / Math.max(1, ms.length)), ref = refLv(z), fe = G.party.fell, by = fe && fe.z === z && ENEMIES.get(fe.by[0]);
    info.replaceChildren(...[h('div.mz', {}, fit(h('b'), spot(z), 9), h('span' + (lv < ref - 3 ? '.ng' : '.okk'), {}, `推奨Lv${ref}　平均Lv${lv}`)), h('div.fos', {}, zoneEnemies(z).map(e => foe(e)), foe(zoneBoss(z), true)),
      h('div.drs', {}, h('div', {}, tint(icon('m' + k), r), fit(h('span'), matName(z), 8)), h('div', {}, tint(icon(got ? itemIcon(dp) : 'lock'), r), fit(h('span'), got ? item(dp).name : '固有装備 未入手', 8)), h('div', {}, icon('G'), fit(h('span'), `${w.f[k][0]}　${EFFECT[w.f[k][1]]}`, 10.5)), h('div', {}, w.sky.map(([n, el]) => [icon(el), fit(h('span'), n, 4.6)]).flat())),
      by ? line(`前回は${by.name}に敗北。${WEAK[by.el] ? `弱点は${WEAK[by.el]}属性` : '弱点はない'}`, 'p.fell', 27) : null].filter(Boolean));
    list(areas, [0, 1, 2, 3, 4].map(i => r * 5 + i), i => i % 5, () => { const e = h('button.area', { tap: () => { if (e.zz > G.top) { se('no'); notice(`${zoneName(e.zz - 1)}の踏破で解放`); return; } z = e.zz; draw(); }, se: null }, h('i'), h('span', {}, h('b'), h('em'))); e.addEventListener('click', () => { if (e.zz <= G.top) se('tap'); }); return e; }, (e, i) => { e.zz = i; const lock = i > G.top; txt(e.children[0], zk(i) + 1); fit(e.children[1].children[0], WORLD[r].z[zk(i)], 6.4); txt(e.children[1].children[1], lock ? '未解放' : i < G.top ? `踏破　Lv${refLv(i)}` : `挑戦中　Lv${refLv(i)}`); cls(e, 'on', i === z); cls(e, 'lk', lock); cls(e, 'cl', i < G.top); });
    const l = run ? [bBack, bForm, bGo] : [bForm, mode, bGo]; if (acts.firstChild !== l[0]) acts.replaceChildren(...l); mode.sync(); lab(bGo, run ? 'ここへ向かう' : '出撃');
  }
  return { top, low, enter() { z = Math.min(G.party.z, ZONES - 1); half = zr(z) > 11 ? 1 : 0; draw(); bgm(zr(z)); }, set(v) { z = v; }, change() { draw(); }, leave() { const v = now.view; if (v) bgm(zr(v.z)); } };
})();
return { field, map };
});
