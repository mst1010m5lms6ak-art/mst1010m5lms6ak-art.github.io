// 召喚・工房・メニュー（図鑑・ネームド・遊び方・設定）。
SL('ui-menu', ['kit', 'art', 'rules', 'state', 'acts', 'ui', 'ui-heroes', 'run', 'audio'], ({ h, txt, cls, fit, num, list, scroller, seg, btn, lab, anim, slideIn, notice, ask, icon, em }, { itemIcon, tint, seal, emblem, ringArt, RC }, { WORLD, ROLES, WEAK, zr, zk, zoneName, zoneEnemies, matName, matDesc, item, itemIds, dropOf, recipe, canWear, passText, skText, JOBS, UNIQUES, U_TITLE, U_RAR, RAR, RAR_RATE, RAR_NAMED, makeUnique, passive, power, ZONES, refLv, MOVES, FIND_FX, TEAMS, TEAM_ALL, TEAM_SAME }, { G, byId, save, exportText, importText, wipe, CAPACITY }, A, { go, ui, sync, line, para, wrapFx, block, cell, poster, rarB, head, lastR, stepper }, { itemLines, setLine, put, traitBlock, KIND }, { depart }, { se, volume, remake }) => {
// ---------------- 召喚 ----------------
// 下に結果の紋章が1つずつ開き、上に召喚陣と、開いた冒険者を大きく見せる
const summon = (() => {
  let act = null, last = null, cur = 0; const rings = ringArt(), core = h('div.core'), ring = h('div.ringb', {}, rings, core), say = h('div.sm-t'), top = h('div', {}, h('div.hd', {}, h('h1', {}, '召喚')), h('div.sm', {}, ring), say), mid = h('div.sm-m');
  const b1 = btn('', () => call(1), '', { se: null }), b10 = btn('', () => act ? skip() : call(10), '.main', { se: null }), low = h('div', {}, mid, h('div.acts', {}, b1, b10)); b1.max = b10.max = 8;
  const later = [], at = (ms, f) => later.push(setTimeout(f, ms)), stop = () => { for (const t of later.splice(0)) clearTimeout(t); };
  const tone = r => { ring.style.color = r < 0 ? '' : RC[r]; };
  function call(n) {
    if (act) return; const c = A.canSummon(n); if (c !== 'ok') { se('no'); notice(c === 'stone' ? `召喚石が${n * A.COST - G.stone}個足りない` : '冒険者が上限に達している。送還して空きを作ろう'); return; }
    const out = A.summon(n); save(); se('depart'); act = { out, k: 0 }; last = out; cur = 0; const cells = out.map((x, i) => { const front = cell(null, () => { if (act) return; cur = i; se('tap'); result(); }); front.put(x.a); const w = h('div.sl', {}, h('i.back'), front); w.front = front; return w; });
    mid.replaceChildren(h('div.res10' + (n === 1 ? '.one' : ''), {}, cells)); act.cells = cells; tone(-1); core.replaceChildren(icon('stone')); say.replaceChildren(h('p.sm-w', {}, '召喚陣が応える')); buttons();
    rings.forEach((e, i) => { anim(e, [{ transform: 'rotate(0) scale(.7)', opacity: .2 }, { transform: `rotate(${i ? -80 : 80}deg) scale(1)`, opacity: 1, offset: .3 }, { transform: `rotate(${i ? -360 : 360}deg) scale(1)`, opacity: 1 }], 1700 + n * 330, { easing: 'cubic-bezier(.3,.1,.4,1)' }); }); let ms = 950, best = 0;
    out.forEach((x, i) => { const r = x.a.rar; at(ms, () => { best = Math.max(best, r); tone(best); turn(i); if (r > 1) big(x); se(r > 3 ? 'fanfare' : r > 2 ? 'rare' : r > 1 ? 'open' : 'paper'); }); ms += r > 4 ? 2100 : r > 2 ? 1500 : r > 1 ? 520 : 200; }); at(ms + 200, finish);
  }
  const turn = i => { const w = act.cells[i]; if (w._o) return; w._o = true; cls(w, 'open', true); anim(w.front, [{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(1.1)', opacity: 1, offset: .6 }, { transform: 'none', opacity: 1 }], 260); };
  function big({ a, dup }) { const e = emblem(a, 'emb huge'); core.replaceChildren(e); anim(e, [{ transform: 'scale(2.2)', opacity: 0 }, { transform: 'scale(1)', opacity: 1 }], 260); say.replaceChildren(h('div.sm-n', {}, rarB(a.rar), fit(h('b'), a.name, 6)), fit(h('p'), a.u >= 0 ? U_TITLE[a.u] : JOBS[a.job].name, 14), a.u >= 0 ? fit(h('p.sm-q'), dup ? `${a.name}の欠片を1つ獲得` : `「${UNIQUES[a.u][9]}」`, 26) : ''); slideIn(say, 0, 10); }
  function skip() { stop(); act.cells.forEach((_, i) => turn(i)); finish(); }
  function finish() { if (!act) return; stop(); act = null; cur = last.reduce((b, x, i) => x.a.rar > last[b].a.rar ? i : b, 0); tone(last[cur].a.rar); result(); buttons(); sync(); }
  function result() { const x = last[cur], a = byId(x.a.id) || x.a; [...mid.querySelectorAll('.cell')].forEach((e, i) => cls(e, 'on', i === cur)); const e = emblem(a, 'emb huge'); core.replaceChildren(e); tone(a.rar); say.replaceChildren(h('div.sm-n', {}, rarB(a.rar), fit(h('b'), a.name, 6), h('em', {}, x.dup ? '欠片を獲得' : `戦力${power(a)}`)), fit(h('p'), (a.u >= 0 ? U_TITLE[a.u] + '　' : '') + `${JOBS[a.job].name}　Lv${a.lv}　${a.el}属性`, 24), a.u >= 0 ? fit(h('p.sm-q'), `「${UNIQUES[a.u][9]}」`, 26) : fit(h('p.sm-q'), JOBS[a.job].desc, 27)); }
  function buttons() { lab(b1, act ? '召喚中' : `1回　石${A.COST}`); lab(b10, act ? '結果を見る' : `10回　石${A.COST * 10}`); cls(b1, 'off', !!act); cls(b1, 'dimmed', !act && G.stone < A.COST); cls(b10, 'dimmed', !act && G.stone < A.COST * 10); }
  function idle() {
    last = null; tone(-1); core.replaceChildren(icon('stone')); say.replaceChildren(h('div.sm-n', {}, h('b', {}, num(G.stone)), h('em', {}, '召喚石')), h('p', {}, '10回召喚は、SR以上が1人確定'));
    mid.replaceChildren(h('div.rates', {}, h('h3', {}, '提供割合'), h('div.rt', {}, RAR.map((_, i) => 6 - i).map(i => h('div', {}, rarB(i), h('b', {}, RAR_RATE[i] + '%'))))), h('div.sm-i', {}, line(`SSR以上は${RAR_NAMED}%の確率で、名を持つ「ネームド」が現れる`), line('同じネームドが重なると、その冒険者の欠片になる', 'p.dim'), line('召喚石は、区の初踏破、ボス、宝箱、レアエネミーで獲得', 'p.dim'), line(`冒険者　${G.adv.length}/${CAPACITY}人`, 'p.dim')));
  }
  return { top, low, enter() { stop(); act = null; idle(); buttons(); }, leave() { stop(); act = null; }, change() { if (!act) { buttons(); if (!last) idle(); } } };
})();

// ---------------- 工房 ----------------
const craft = (() => {
  let k = 0, r = -1, cur = -1, want = -1, give = -1; const top = h('div'), sc = scroller(), kd = seg([...KIND, '交換'], () => k, i => { k = i; cur = -1; draw(); sc.toTop(); }), st = stepper(() => r, (v, d) => { r = v; cur = -1; draw(); sc.toTop(); slideIn(sc, d * 26); });
  const bPin = btn('ロック', () => { if (k === 3) { swap(1); return; } A.keep(cur); save(); notice(A.kept(cur) ? `${item(cur).name}をロックした` : `${item(cur).name}のロックを解除した`); draw(); }), bSell = btn('売却', sell, '', { se: null }), bOk = btn('製造', make, '.main', { se: null }); bOk.max = bSell.max = bPin.max = 6;
  const low = h('div', {}, kd, st, sc, h('div.acts', {}, bSell, bPin, bOk));
  async function sell() { if (k === 3) { const l = A.givers(want); give = l[(l.indexOf(give) + 1) % l.length] ?? -1; se('tap'); draw(); return; } const g = A.sellPrice(cur), f = A.free(cur), id = cur, n = f < 2 ? 1 : await ask(`${item(id).name}を売却`, [`未使用${f}個　1個${num(g)}G`], [['やめる', 0], ['1個', 1], [`${f}個すべて`, f, '.main']]); let q = 0; while (q < n && A.sell(id)) q++; if (q) { se('coin'); notice(`${item(id).name}を売却　${num(g * q)}G獲得`); save(); draw(); sync(); } }
  async function make() { if (k === 3) { swap(10); return; } const id = cur, m = A.short(id); if (m >= 0) { fetch1(m); return; } if (!A.craft(id)) return; se('craft'); save(); draw(); sync(); const t = wearers(id).find(([, d]) => d > 0); if (!t) { notice(`${item(id).name}が完成した`); return; } if (await ask(`${item(id).name}が完成`, [`${t[0].name}が装備すると、戦力+${t[1]}。`], [['倉庫へ', 0], ['装備する', 1, '.main']])) { A.equip(t[0], k, id); se('equip'); save(); draw(); } }
  const swap = n => { if (A.trade(give, want, n)) { se('coin'); notice(`${matName(want)}を${n}個獲得した`); save(); } else se('no'); draw(); };
  const top1 = (ic, name, sub) => h('div.it', {}, ic, h('div', {}, fit(h('b'), name, 10), fit(h('span'), sub, 21.4)));
  function market() {
    const ms = [0, 1, 2, 3, 4].map(q => r * 5 + q); if (!ms.includes(want)) want = ms.find(m => G.seenM.includes(m)) ?? ms[0]; const ok = G.seenM.includes(want), gs = A.givers(want); if (!gs.includes(give)) give = gs[0] ?? -1;
    list(sc.inner, ms, m => 'm' + m, m => h('button.row.crow', { tap: () => { want = m; draw(); } }, tint(icon('m' + zk(m)), r), h('b'), h('span'), h('em')), (e, m) => { const s = G.seenM.includes(m); fit(e.children[1], s ? matName(m) : '未発見の素材', 9); txt(e.children[2], `${zk(m) + 1}区`); txt(e.children[3], s ? num(G.mats[m] || 0) : ''); cls(e, 'on', m === want); }); sc.measure();
    const c = give < 0 ? 0 : A.rate(give, want), have = G.mats[give] || 0; put(top, head('工房'), top1(tint(icon(ok ? 'm' + zk(want) : 'lock', 'ic huge'), r), ok ? matName(want) : '未発見の素材', ok ? `${zoneName(want)}の素材　所持${num(G.mats[want] || 0)}` : '一度獲得すると交換できる'), ok && give >= 0 ? [block('交換に出す素材', h('div.need', {}, h('div' + (have < c ? '.ng' : ''), {}, tint(icon('m' + zk(give)), zr(give)), fit(h('b'), matName(give), 9), h('em', {}, `所持${num(have)}`)))), block('', line(`${matName(give)}${c}個を、${matName(want)}1個と交換`), line('先の土地の素材ほど、少ない数で交換できる', 'p.dim'))] : block('', line(ok ? '交換に出せる素材がない' : 'まだ獲得したことのない素材だ', 'p.dim')));
    lab(bSell, '素材変更'); lab(bPin, '1個交換'); lab(bOk, '10個交換'); cls(bSell, 'off', gs.length < 2); cls(bPin, 'off', !ok || !c || have < c); cls(bOk, 'off', !ok || !c || have < c * 10);
  }
  // 足りない素材が採れる区へ向かう
  async function fetch1(m) { if (!await ask(`${matName(m)}を集める`, [`${zoneName(m)}で獲得できる。推奨Lv${refLv(m)}`, G.party.run ? 'この周が終わりしだい、向かって周回する。' : '出撃して、同じ区を周回する。'], [['やめる', 0], ['集めに行く', 1, '.main']])) return; const p = G.party; p.z = m; p.hold = true; save(); if (p.run) { notice(`この周が終わりしだい${zoneName(m)}へ`); return; } if (depart()) { se('depart'); go('field'); } }
  // 装備できる人を、戦力の伸びが大きい順に
  const wearers = id => G.adv.filter(a => canWear(a, id)).map(a => { const o = a.eq[k], b = power(a); a.eq[k] = id; const d = power(a) - b; a.eq[k] = o; return [a, d]; }).sort((x, y) => G.party.mem.includes(y[0].id) - G.party.mem.includes(x[0].id) || y[1] - x[1] || power(y[0]) - power(x[0]));
  function draw() {
    if (r < 0) r = lastR(); kd.sync(); st.sync(); ui.region(r); if (k === 3) { market(); return; } const ids = [...itemIds(k, r), ...[0, 1, 2, 3, 4].map(q => dropOf(r * 5 + q)).filter(i => Math.floor(i / 1000) === k && A.owned(i))]; if (!ids.includes(cur)) cur = ids.find(i => !A.lack(i)) ?? ids[0];
    list(sc.inner, ids, i => i, i => h('button.row.crow', { tap: () => { cur = i; draw(); } }, tint(icon(itemIcon(i)), r), h('b'), h('span'), h('em'), icon('pin', 'ic pn')), (e, i) => { const it = item(i), own = A.owned(i); e.children[4].style.display = A.kept(i) ? '' : 'none'; cls(e, 'uq', A.boss(i)); fit(e.children[1], it.name, 9); fit(e.children[2], own ? `所持${own}` : it.sub, 4.4); txt(e.children[3], A.boss(i) ? '固有' : A.lack(i) ? '不足' : '製造可'); cls(e, 'on', i === cur); cls(e, 'can', !A.lack(i)); }); sc.measure();
    const it = item(cur), rc = recipe(cur), who = wearers(cur).slice(0, 4), uq = A.boss(cur), sh = A.short(cur), no = A.lack(cur);
    put(top, head('工房'), top1(tint(icon(itemIcon(cur), 'ic huge'), r), it.name, it.desc), block('', wrapFx(itemLines(it).join('、') + (it.kind === 0 ? `、${it.el === '無' ? '無属性' : it.el + '属性'}` : '')), setLine(it.r, [cur])), uq ? block('', line(`${zoneName(it.r * 5 + it.uniq)}のボスが稀に落とす固有装備`)) : h('div.need', {}, rc.m.map(([m, n]) => { const have = G.mats[m] || 0; return h('div' + (have < n ? '.ng' : ''), {}, tint(icon('m' + zk(m)), zr(m)), fit(h('b'), matName(m), 8), h('em', {}, `${num(have)}/${n}`)); }), h('div' + (G.gold < rc.gold ? '.ng' : ''), {}, icon('coin'), h('b', {}, 'ゴールド'), h('em', {}, `${num(G.gold)}/${num(rc.gold)}`))),
      h('div.who', {}, who.length ? who.map(([a, d]) => h('span', {}, emblem(a), h('em' + (d > 0 ? '.up' : ''), {}, (d >= 0 ? '+' : '') + num(d)))) : h('p.dim', {}, `${it.sub}を装備できる冒険者がいない`)));
    cls(bOk, 'off', uq || no && sh < 0); lab(bOk, !uq && sh >= 0 ? '集めに行く' : '製造'); const kp = A.kept(cur), f = A.free(cur) > 0 && !kp; cls(bSell, 'off', !f); lab(bSell, f ? `売却${num(A.sellPrice(cur))}` : '売却'); cls(bPin, 'off', !A.owned(cur) && !kp); lab(bPin, kp ? 'ロック解除' : 'ロック');
  }
  return { top, low, enter() { if (r < 0 || r > lastR()) r = lastR(); draw(); }, change: draw };
})();

// ---------------- メニュー ----------------
const menu = (() => {
  const nm = h('h1'), ds = h('p.ds'), top = h('div', {}, h('div.hd', {}, nm), ds), tile = (k, t, d) => h('button.tile2', { tap: () => go(k) }, icon(k), h('b', {}, t), h('span', {}, d)), low = h('div', {}, h('div.tiles', {}, tile('book', '図鑑', '敵、装備、素材'), tile('named', 'ネームド', '名を持つ24人'), tile('help', '遊び方', 'バトルと育成'), tile('setting', '設定', '音とデータ')));
  return { top, low, enter() { const r = zr(G.party.run?.z ?? G.party.z); fit(nm, WORLD[r].n, 8); fit(ds, WORLD[r].d, 30); }, change() {} };
})();
const back = () => btn('戻る', () => go('menu'), '', { se: 'back' });

// ---- 図鑑 ----
const book = (() => {
  let k = 0, r = 0, cur = 0; const top = h('div'), sc = scroller(), kd = seg(['敵', '装備', '素材'], () => k, i => { k = i; cur = 0; draw(); sc.toTop(); }), st = stepper(() => r, (v, d) => { r = v; cur = 0; draw(); sc.toTop(); slideIn(sc, d * 26); }), low = h('div', {}, kd, st, sc, h('div.acts', {}, back()));
  const rows = () => { const w = WORLD[r]; if (k === 0) return [...w.E, w.R, ...w.B].map(e => ({ s: G.seenE.includes(e.id), n: e.name, t: e.boss ? `${e.i - 9}区のボス` : e.rare ? 'レアエネミー' : ROLES[e.role] + 'タイプ', e })); if (k === 1) return [...[0, 1, 2].flatMap(q => itemIds(q, r)), ...[0, 1, 2, 3, 4].map(q => dropOf(r * 5 + q))].map(i => ({ s: G.seenG.includes(i), n: item(i).name, t: A.boss(i) ? `${item(i).uniq + 1}区のボス` : item(i).sub, i })); return [0, 1, 2, 3, 4].map(q => ({ s: G.seenM.includes(r * 5 + q), n: matName(r * 5 + q), t: `${q + 1}区`, m: r * 5 + q })); };
  const hero = (art, name, sub) => h('div.bk', {}, h('span.bk-a', {}, art), h('div', {}, fit(h('b'), name, 8.6), fit(h('span'), sub, 16)));
  function draw() {
    kd.sync(); st.sync(); ui.region(r); const l = rows(); list(sc.inner, l.map((v, i) => ({ ...v, i2: i })), v => k + '/' + v.i2, v => h('button.row.brow', { tap: () => { cur = v.i2; draw(); } }, h('span.ba'), h('b'), h('em')), (e, v) => { const q = v.s + '/' + r; if (e._q !== q) { e._q = q; e.firstChild.replaceChildren(!v.s ? icon('lock') : k === 0 ? seal(v.e) : tint(icon(k === 1 ? itemIcon(v.i) : 'm' + zk(v.m)), r)); } fit(e.children[1], v.s ? v.n : '？？？', 11); txt(e.children[2], v.t); cls(e, 'on', v.i2 === cur); cls(e, 'dim', !v.s); }); sc.measure(); const v = l[cur];
    if (!v.s) { put(top, head('図鑑'), hero(icon('lock'), '？？？', v.t), block('', line(k === 0 ? '遭遇すると記録される' : k === 1 ? (A.boss(v.i) ? `${v.t}が稀に落とす` : '製造するか入手すると記録される') : '獲得すると記録される', 'p.dim'))); return; }
    if (k === 0) { const e = v.e, at = [0, 1, 2, 3, 4].filter(q => e.boss ? e.i - 10 === q : e.rare || zoneEnemies(r * 5 + q).includes(e)).map(q => q + 1 + '区'); put(top, head('図鑑'), hero(seal(e), e.name, `${e.boss ? 'ボス' : e.rare ? 'レアエネミー' : ROLES[e.role] + 'タイプ'}　${at.length > 4 ? '全区' : at.join('・')}`), block('', para(e.desc, 'p', 27)), h('div.kvs', {}, h('div', {}, h('i', {}, '属性'), icon(e.el), h('b', {}, e.el === '無' ? 'なし' : e.el)), h('div', {}, h('i', {}, '弱点'), WEAK[e.el] ? icon(WEAK[e.el]) : null, h('b', {}, WEAK[e.el] || 'なし')), h('div', {}, h('i', {}, '撃破'), h('b', {}, G.beat.includes(e.id) ? '済' : '未'))), block('', e.move ? line(`ボス特性「${MOVES[e.move][0]}」${MOVES[e.move][1]}`, 'p.yl', 27) : null, e.skills.flatMap(s => para(`${s.name}　CT${s.ct}　${skText(s)}`, 'p', 27)))); }
    else if (k === 1) { const it = item(v.i), rc = recipe(v.i); put(top, head('図鑑'), hero(tint(icon(itemIcon(v.i)), r), it.name, `${KIND[it.kind]}　${it.sub}　所持${A.owned(v.i)}`), block('', para(it.desc, 'p', 27)), block('', wrapFx(itemLines(it).join('、')), line(A.boss(v.i) ? `${zoneName(r * 5 + it.uniq)}のボスが稀に落とす` : `必要素材　${rc.m.map(([m, n]) => `${matName(m)}×${n}`).join('、')}`, 'p.dim'))); }
    else { const m = v.m, us = [0, 1, 2].flatMap(q => itemIds(q, r)).filter(i => recipe(i).m.some(x => x[0] === m)); put(top, head('図鑑'), hero(tint(icon('m' + zk(m)), r), matName(m), `${zoneName(m)}　所持${num(G.mats[m] || 0)}`), block('', para(matDesc(m), 'p', 27)), block('', line(`採取物　${WORLD[r].f[zk(m)][0]}（${FIND_FX[WORLD[r].f[zk(m)][1]]}）`), line(`用途　${[...new Set(us.map(i => KIND[item(i).kind]))].join('、')}の製造`, 'p.dim'))); }
  }
  return { top, low, enter() { r = Math.min(r, lastR()); draw(); }, change: draw };
})();

// ---- ネームド ----
const named = (() => {
  let cur = 0; const all = UNIQUES.map((_, u) => u).sort((a, b) => U_RAR[b] - U_RAR[a] || a - b), top = h('div'), sc = scroller('.grid'), low = h('div', {}, sc, h('div.acts', {}, back())); cur = all[0];
  function draw() {
    const mine = u => G.adv.find(a => a.u === u); list(sc.inner, all, u => u, u => cell(null, () => { cur = u; draw(); }), (e, u) => { const a = mine(u); e.put(a || makeUnique(u, 1, 0), { on: u === cur, dim: !a }); }); sc.measure();
    const q = UNIQUES[cur], a = mine(cur), x = a || makeUnique(cur, 1, 0), n = G.shard[cur] || 0; put(top, poster(x, { slim: true }), block('', para(q[8], 'p', 27), line(`「${q[9]}」`, 'p.yl')), traitBlock(x), line(n ? `欠片${n}個。使い道は、まだ誰も知らない` : a ? '同じネームドが重なると、欠片を獲得' : '召喚で出会うことができる', 'p.dim'));
  }
  return { top, low, enter: draw, change() {} };
})();

// ---- 遊び方 ----
const LINE = ['剣士', '盾兵', '射手', '薬師', '術士', '技師', '拳士', '楽士'], TEAM = [...TEAMS.map(([n, l, f]) => `${n}（${l.map(i => LINE[i]).join('・')}）${passText(passive('x/' + f))}`), `${TEAM_ALL[0]}（全員別系統）${passText(passive('x/' + TEAM_ALL[1]))}`, `${TEAM_SAME[0]}（同系統3人）${passText(passive('x/' + TEAM_SAME[1]))}`];
const HELP = [
  ['冒険の始まり', ['5人のパーティで、24の土地を巡る冒険。', '「冒険」の地図で区を選び、「出撃」しよう。', '区の奥に待つボスを倒すと踏破。次の区が解放される。', '12の土地の先には、裏世界への航路が待っている。']],
  ['進軍と周回', ['「進軍」は、踏破するたびに次の区へ進む。', '「周回」は、同じ区を回り続ける。', '全滅すると1つ前の区へ後退し、冒険を続ける。', '全滅しても撤退しても、獲得品はすべて持ち帰る。', '進めない時は「周回」でLvを上げ、装備を作ろう。']],
  ['探索の流れ', ['1周はバトル6〜8回。最後にボス戦が待つ。', '道中では採取、宝箱、休息が発生する。', '採取物は区ごとに異なり、その場で効果を発揮する。', '休息では、戦闘不能の仲間もHP30%で復帰する。', '編成と行き先の変更は、次の周から反映される。']],
  ['CTバトル', ['バトルは自動で進行。画面中央の道がCTを表す。', '上が敵、下が味方。右端に着いた者から行動する。', 'SPDが高いほど、速く進む。', '強力なスキルほどCTが長く、次の行動が遅れる。', '通常攻撃のCTは100。スキルの説明にCTを表示。']],
  ['CTの駆け引き', ['「CT+」は味方を前へ進め、行動を早める。', '「CTを後退」は敵を押し戻す。', '麻痺は進む速さを落とし、凍結と眠りは止める。', '眠りはダメージを受けると解除される。', '能力の「CT」は、CTがたまる速さの倍率。']],
  ['紋章の見方', ['盾の形は職の段階。上級、最上級と豪華になる。', '地の色は属性、中央の図は武器を表す。', '縁の色はレアリティ。Nは灰、Rは青緑、SRは青。', 'SSRは黄、URは朱、LRは紅、MRは四色。', '頂に白い石を頂くのは、ネームドの証。']],
  ['敵の刻印', ['色は属性、中央の印は敵のタイプを表す。', '爪は攻撃、六角は防御、星は魔法、矢は速攻。', '十字は回復、目は妨害。', 'とげが二重ならボス、白い縁はレアエネミー。']],
  ['詳しい戦況', ['「詳細」で獲得品、活躍、記録を確認できる。', '記録は左から、名前、行動、対象、数値の順。', '会は会心、弱は弱点、耐は耐性を示す。', '画面下の小窓は、離れている間の戦況を示す。']],
  ['属性', ['炎は風に、風は水に、水は炎に強い。', '光と闇は互いに弱点となる。', '弱点は1.5倍、耐性は0.75倍のダメージ。', '冒険者のスキルの多くは、武器の属性に従う。']],
  ['天候', ['天候は周ごとに変化する。晴れの日は影響なし。', '強化される属性は+20%、弱体する属性は-15%。', '効果は敵味方の両方に及ぶ。', '発生する天候は、地図の区の情報で確認できる。']],
  ['ボスとレアエネミー', ['ボスは固有の「ボス特性」を持つ。図鑑で確認できる。', '「力溜め」は、凍結か眠りで阻止できる。', '「標的指定」は、挑発スキルでそらせる。', 'レアエネミーは稀に出現。素材、G、召喚石を落とす。']],
  ['召喚と送還', ['召喚石10個で、冒険者を1人召喚できる。', '10回召喚では、SR以上が1人確定する。', '召喚石は初踏破、ボス、宝箱、レアエネミーで獲得。', `仲間は${CAPACITY}人まで。送還するとGに変わる。`, 'ロック中と編成中の冒険者は送還されない。']],
  ['レアリティ', ['下から順に、N、R、SR、SSR、UR、LR、MRの7段階。', '高いほど能力が伸び、才能盤のマスも多くなる。', 'SSR以上は特性が2つ、LR以上は特性が3つ。', 'ネームドは固有のスキルとパッシブを持つ。', '同じネームドが重なると、欠片になる。使い道は不明。']],
  ['育成', ['EXPはパーティの全員が獲得する。', '控えの冒険者も、その60%を獲得する。', 'Lvが上がるごとに、才能ポイントを1獲得する。', 'Lv30で上級職、Lv80で最上級職に転職できる。', '転職しても、習得済みのスキルは失われない。']],
  ['才能盤', ['中央から隣へ順に解放。六角はスキル、四角はパッシブ。', '離れたマスを選ぶと、道のりと必要ポイントを表示。', '必要ポイントは一枚目2、二枚目4、三枚目6。', '盤の形と内容は冒険者ごとに異なる。', '外したスキルは、バトルで使用しない。']],
  ['編成ボーナス 1', ['特定の職業がそろうと、全員を強化する。', ...TEAM.slice(0, 5)]], ['編成ボーナス 2', TEAM.slice(5, 10)], ['編成ボーナス 3', [...TEAM.slice(10), '転職後も、元の職業の系統として扱う。']],
  ['能力値', ['ATKは物理、INTは魔法と回復の威力。', 'DEFは物理、RESは魔法への防御力。', 'CTはCTがたまる速さ、SPDは素早さ。', 'CRTは会心率、CRT.Dは会心ダメージの倍率。']],
  ['状態の見方', ['攻防知抗速は、緑が上昇、赤が低下。', '毒と燃は、行動のたびにダメージを受ける。', '凍と眠はCTが停止、痺はCTの速度が低下。', '黙はスキル不可、盲は命中低下、呪は回復量低下。', '壁は障壁、再は継続回復、挑は挑発、反は反撃態勢。', '祓は状態異常を無効化。']],
  ['装備を集める', ['素材が不足していれば、「集めに行く」で向かえる。', '各区のボスは、稀に固有装備を落とす。', '同じ土地の装備を3つそろえると、セット効果が発動。', '余った素材は、工房の「交換」で別の素材に替わる。', 'ロックした装備は売却できない。']],
];
const help = (() => {
  let tp = 0; const top = h('div'), sc = scroller(), rows = HELP.map(([t], i) => h('button.row.hrow', { tap: () => { tp = i; draw(); slideIn(top, 0, 12); } }, h('i', {}, i + 1), h('b', {}, t), icon('next'))), low = h('div', {}, sc, h('div.acts', {}, back())); sc.inner.append(...rows);
  function draw() { rows.forEach((e, i) => cls(e, 'on', i === tp)); sc.measure(); const [t, l] = HELP[tp]; put(top, head(t), block('', l.map(x => line(x, 'p', 27)))); }
  return { top, low, enter: draw, change() {} };
})();

// ---- 設定 ----
const setting = (() => {
  const top = h('div'), sc = scroller(), low = h('div', {}, sc, h('div.acts', {}, back()));
  const vol = (t, k, v) => { const on = seg(['ON', 'OFF'], () => G.set[k] ? 0 : 1, i => { G.set[k] = !i; volume(G.set); save(); }), n = h('b.vn'), ch = d => () => { G.set[v] = Math.max(0, Math.min(10, G.set[v] + d)); volume(G.set); r.sync(); save(); se('tap'); }, r = h('div.vrow', {}, h('span', {}, t), on, h('button.step', { tap: ch(-1), se: null, 'aria-label': t + 'を下げる' }, '－'), n, h('button.step', { tap: ch(1), se: null, 'aria-label': t + 'を上げる' }, '＋')); r.sync = () => { on.sync(); txt(n, G.set[v]); }; return r; };
  const v1 = vol('BGM', 'bgm', 'vb'), v2 = vol('効果音', 'se', 'vs'), row = (t, d, f) => h('button.row.orow', { tap: f }, h('b', {}, t), h('span', {}, d)), file = h('input', { type: 'file', accept: '.txt,text/plain', hidden: '' });
  const out = row('データ出力', '進行データをファイルに保存', async () => { const t = await exportText(); if (!t) { se('no'); notice('この開き方では出力できない'); return; } const b = new File([t], 'sloppers.txt', { type: 'text/plain' }); if (navigator.canShare?.({ files: [b] }) && matchMedia('(pointer: coarse)').matches) { try { await navigator.share({ files: [b] }); notice('進行データを出力した'); } catch (e) { if (e.name !== 'AbortError') dl(b); } } else dl(b); });
  const dl = b => { const u = URL.createObjectURL(b), a = h('a', { href: u, download: 'sloppers.txt' }); a.click(); setTimeout(() => URL.revokeObjectURL(u), 4000); notice('進行データを出力した'); };
  const inn = row('データ読込', 'ファイルから冒険を再開', () => { file.value = ''; file.click(); }); file.addEventListener('change', async () => { const f = file.files[0]; if (!f) return; const o = f.size > 3e6 ? null : await importText(await f.text()); if (!o) { se('no'); notice('読み込めないデータだ。別のファイルか、破損している'); return; } if (!await ask('このデータを読み込む', [`${zoneName(Math.min(ZONES - 1, o.top))}に到達　冒険者${o.adv.length}人`, '現在の進行データは失われる。'], [['やめる', 0], ['読み込む', 1, '.bad']])) return; setting.swap(o); });
  const zap = row('データ初期化', '最初から冒険をやり直す', async () => { if (!await ask('データを初期化', ['冒険者も装備も、すべて失われる。', '残す場合は、先に「データ出力」を行おう。'], [['やめる', 0], ['初期化', 1, '.bad']])) return; if (!await ask('本当に初期化する', ['失われたデータは復元できない。'], [['やめる', 0], ['初期化', 1, '.bad']])) return; await wipe(); location.reload(); });
  const redo = row('サウンド再起動', '音が割れる、鳴らない場合に', () => { remake(); notice('サウンドを再起動した'); });
  sc.inner.append(v1, v2, redo, out, inn, zap, file);
  return { top, low, enter() { v1.sync(); v2.sync(); sc.measure(); put(top, head('設定'), block('', ['進行データは、この端末に自動で保存される。', 'ブラウザのデータを消去すると、一緒に失われる。', '出力したファイルがあれば、別の端末でも再開できる。', '冒険の節目には「データ出力」を行おう。'].map(x => line(x, 'p', 27)))); }, change() {}, swap() {} };
})();
return { summon, craft, menu, book, named, help, setting };
});
