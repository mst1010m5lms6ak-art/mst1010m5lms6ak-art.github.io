'use strict';
/* ===== 戦闘中の下半分。4人の行、内訳、入手品、結果、周回の進行 ===== */
(() => {
  const S = SLP, { h, icon, gl, G, num, setText, clear, fit, crest, clamp } = S, UI = S.UI, { btn, cn, put, foot } = UI;
  let q = null, B = null, run = null, rows = [], open = null, hd = null, det = null, tray = null, body = null, wait = 0, wake = null, lost = 0, back = null, logs = [], acc = 0;
  const LOOP = [[0, '1回'], [1, '同じ所'], [2, '先へ']], KN = ['主', '個', '必'], KF = ['主力', '個性', '必殺'];
  const dps = v => v / Math.max(1, S.stage.time), sum = L => L.reduce((a, b) => a + b, 0);

  /* ---------- 4人の行 ---------- */
  const mkRow = u => {
    const r = { u, v: u.hp, nm: fit(u.name, '.grow'), hn: h('span.n'), hp: h('i'), sd: h('i.sd'), bf: h('div.bf'), ga: h('i'), dp: h('b.n', null, '0') }; r.gg = h('div.gg', null, r.ga);
    r.ct = u.sk.map((s, j) => { const e = { i: h('i'), b: h('b') }; e.e = h('div.ct' + (j === 2 ? '.z' : ''), { 'aria-label': `${KF[j]} ${s.name}` }, e.i, e.b); return e; });
    r.e = h('button.u', { tap: () => { open = open === u ? null : u; build(); } }, crest(u), h('div.grow', null, h('div.nm', null, r.nm, r.hn), h('div.hp', null, r.hp, r.sd), r.gg, r.bf), h('div.rt', null, r.ct.map(c => c.e), h('div.dp', null, r.dp))); return r;
  };
  const kind = k => S.ST[k][1] > 0 ? 'up' : S.ST[k][1] < -1 ? 'ab2' : 'dn';
  const paintHp = r => { const k = clamp(r.v / r.u.mhp, 0, 1); r.hp.style.transform = `scaleX(${k.toFixed(4)})`; setText(r.hn, num(r.v)); const c = 'u' + (r.v <= 0 ? ' dead' : k < .3 ? ' lo' : '') + (r.go ? ' go' : ''); if (r.e.className !== c) r.e.className = c; };
  /* 行動ゲージ。毎コマ来るので、変わった時だけ書く */
  const paintGa = (r, k, f) => { const v = `scaleX(${clamp(k, 0, 1).toFixed(3)})`; if (r.gv !== v) r.ga.style.transform = r.gv = v; if (r.gf !== f) { r.gf = f; r.gg.classList.toggle('f', !!f); } };
  /* 状態は残りの短い順。入らない分は数だけ出す */
  const paintSt = r => {
    const u = r.u; r.sd.style.transform = `scaleX(${u.st.shield ? clamp(u.st.shield.hp / u.mhp, 0, 1).toFixed(3) : 0})`; const L = Object.keys(u.st).filter(k => S.ST[k]).sort((a, b) => (S.ST[a][1] > 0) - (S.ST[b][1] > 0) || u.st[a].n - u.st[b].n), sig = L.map(k => k + u.st[k].n).join(); if (sig === r.sig) return; r.sig = sig; clear(r.bf);
    const w = r.bf.clientWidth || 130, m = Math.max(2, Math.floor((w + 5 * UI.geo.u) / (29 * UI.geo.u))), n = L.length > m ? m - 1 : m; for (const k of L.slice(0, n)) { const c = u.st[k].n; put(r.bf, h('span.' + kind(k), { 'aria-label': S.ST[k][0] }, S.dom(S.stIcon(k), 'sti'), c < 90 ? c : '')); } if (L.length > n) put(r.bf, h('span.mo', null, '+' + (L.length - n)));
  };
  const paintCt = r => r.u.cds.forEach((c, j) => { const e = r.ct[j]; if (!e) return; const cd = r.u.sk[j].cd, on = c <= 0; setText(e.b, on ? KN[j] : c); e.i.style.transform = `scaleY(${clamp(1 - c / cd, 0, 1).toFixed(2)})`; e.e.classList.toggle('r', on); });
  const paintDps = () => { setText(hd.d, num(dps(sum(B.allies.map(u => u.log.dmg))))); for (const r of rows) setText(r.dp, num(dps(r.u.log.dmg))); };
  const tickAll = () => { for (const r of rows) { paintSt(r); paintCt(r); } const n = performance.now(); if (n - acc > 240) { acc = n; paintDps(); if (det) detail(det, open); } };

  /* ---------- 内訳。技ごとの与ダメージと、回復・BREAK・今の能力 ---------- */
  const detail = (box, u, still) => {
    const key = [u.log.dmg, u.log.heal, u.log.taken, u.log.sh, Object.keys(u.st).map(k => k + u.st[k].n)].join(); if (box._s === key && !still) return; box._s = key; const y = box.scrollTop; clear(box); const l = u.log, L = Object.entries(l.sk).sort((a, b) => b[1].v - a[1].v), t = l.dmg || 1, tr = (g, a) => h('tr', null, a.map(x => h(g, null, x))), kv = (a, b, k) => h('div', null, UI.ig(k, a), h('b.n', null, b)), names = u.sk.map(s => s.name);
    put(box, h('div.k4', { css: { border: '0' } }, kv('与ダメージ', num(l.dmg), 'n:dmg'), kv('全体での割合', Math.round(l.dmg / (sum(B.allies.map(x => x.log.dmg)) || 1) * 100) + '%', 'n:per'), kv('DPS', num(dps(l.dmg)), 'n:dps'), kv('行動', u.cnt + '回', 'n:act')), h('table', null, tr('th', ['技', '合計', '割合', '回数', '最大']), L.map(([n, s]) => tr('td', [n, num(s.v), Math.round(s.v / t * 100) + '%', s.n, num(s.m)])), names.filter(n => !l.sk[n]).map(n => tr('td', [n, '', '', u.use[n] || 0, '']))), h('div.k4', null, kv('回復', num(l.heal), 'n:heal'), kv('シールド', num(l.sh), 'n:sh'), kv('被ダメージ', num(l.taken), 'n:tk'), kv('BREAK', `${num(l.brk)}　${l.brkN}回`, 'n:brk')));
    const pc = (a, b) => 1 + (B.v(u, a) - B.v(u, b)) / 100; put(box, h('div.k4', null, kv(u.type === 'm' ? 'INT' : 'ATK', num(B.atkOf(u)), u.type === 'm' ? 's:int' : 's:atk'), kv('DEF', num(u.b.def * Math.max(.15, pc('defUp', 'defDn'))), 's:def'), kv('SPD', num(B.spdOf(u)), 's:spd'), kv('CRT', Math.round(B.crtOf(u)) + '%', 's:crt')));
    const K = Object.keys(u.st).filter(k => S.ST[k]); if (K.length) put(box, h('div.sts', null, K.map(k => h('div', null, S.dom(S.stIcon(k), 'sti'), fit(S.ST[k][0] + (k === 'shield' ? ' ' + num(u.st[k].hp) : u.st[k].v > 1 ? ` ${u.st[k].v}%` : ''), '.grow'), u.st[k].n < 90 && h('span.sub.n', null, `あと${u.st[k].n}`))))); if (u.stk) put(box, h('p.sub', null, Object.entries(u.stk).map(([k, v]) => `${{ hp: 'HP', atk: 'ATK', def: 'DEF', int: 'INT', res: 'RES', spd: 'SPD', avd: 'AVD', crt: 'CRT', crd: 'CRT.D' }[k] || k}+${v}%`).join('　'))); S.fitAll(box); box.scrollTop = y;
  };

  /* ---------- 画面 ---------- */
  const title = () => { const d = S.dest(q); return `${d.name}${d.sub ? '　' + d.sub : ''}`; };
  const build = () => {
    const p = UI.el.panel; clear(p); p.className = ''; rows = []; det = null; hd = { w: h('span'), p: h('div.pip'), d: h('b.n.dp0', null, '0'), t: h('span') }; put(p, h('div.bh', null, h('div.fit.grow', null, hd.t), hd.p, h('span', null, '全体DPS'), hd.d)); body = h('div.un'); put(p, body);
    for (const u of B.allies) { if (open && open !== u) continue; const r = mkRow(u), s = S.stage.spr && S.stage.spr.find(x => x.u === u); r.v = s ? s.hp : u.hp; rows.push(r); put(body, r.e); } if (open) { det = h('div.sc.dt.pad', { css: { 'padding-top': '2px' } }); put(body, det); }
    put(p, foot([1.7, 1], UI.seg(LOOP, G.d.opt.loop, v => { G.d.opt.loop = v; G.dirty(); }), btn('撤退', leave))); tray = h('div.loot'); put(p, tray); head(); S.fitAll(p); for (const r of rows) { paintHp(r); paintSt(r); paintCt(r); } paintDps(); if (det) detail(det, open);
  };
  const head = () => { if (!hd) return; const n = B.o.waves.length, w = Math.max(0, S.stage.wave); setText(hd.t, `${title()}${run.n ? `　${run.n + 1}周目` : ''}${q.m === 'wb' ? `　段階${Math.max(1, S.wbTier(B.dealt))}` : ''}`); clear(hd.p); if (n > 1) for (let i = 0; i < n; i++) put(hd.p, h('i' + (i < w ? '.d' : i === w ? '.c' : ''))); hd.t.parentNode && S.fitAll(hd.t.parentNode.parentNode); };
  const leave = () => { S.stage.pause('ask', true); UI.sheet('撤退', b => put(b, h('div.sc.pad', null, h('p', null, 'この戦いの報酬は手に入りません。'), run.n > 0 && h('p', null, `ここまでの${run.n}周分は残ります。`)), foot(btn('続ける', UI.hide), btn('撤退する', () => { UI.hide(); clearTimeout(wait); run.n > 0 ? result('撤退', 1) : quit(); }, 'bad'))), () => S.stage.pause('ask', false)); };
  const end = () => { UI.fighting = false; clearTimeout(wait); S.stage.stop(); UI.el.app.classList.remove('fight'); if (wake) { wake.release().catch(() => { }); wake = null; } };
  const quit = () => { end(); UI.go('go', q); };
  const awake = async () => { if (G.d.opt.wk && navigator.wakeLock && !wake && !document.hidden) try { wake = await navigator.wakeLock.request('screen'); wake.addEventListener('release', () => { wake = null; }); if (!UI.fighting && wake) { wake.release(); wake = null; } } catch (e) { } };

  /* ---------- 戦闘の記録。結果画面で読む ---------- */
  const log = (e, k) => {
    const L = (t, c = '') => { logs.push([t, c]); if (logs.length > 700) logs.shift(); }, side = u => u && u.side ? 'f' : ''; switch (k) {
      case 'go': return L(`${e.u.name}　${e.name}`, 'a ' + side(e.u)); case 'dmg': return L(`${e.t.name}に${num(e.v)}ダメージ${e.dot ? `（${e.dot === 'reflect' ? '反射' : e.dot === 'burst' ? '異常の起爆' : S.ST[e.dot] ? S.ST[e.dot][0] : ''}）` : (e.crit ? '　会心' : '') + (e.er > 1 ? '　弱点' : '')}`); case 'miss': return L(`${e.t.name}は回避した`); case 'heal': return L(`${e.t.name}のHPが${num(e.v)}回復`);
      case 'st': return L(`${e.t.name}に${S.ST[e.key][0]}`); case 'break': return L(`${e.t.name}をBREAK`); case 'down': return L(`${e.t.name}は倒れた`); case 'revive': return L(`${e.t.name}が復活`); case 'skip': return L(`${e.u.name}は${S.ST[e.why][0]}で動けない`, 'a'); case 'resist': return L(`${e.t.name}に${S.ST[e.key][0]}は効かなかった`);
    }
  };
  const songOf = d => q.m === 'ar' ? 'arena' : q.m === 'rd' ? 'raid' : q.m === 'wb' ? 'wb' : q.m === 'ev' ? 'event' : d.boss ? 'boss' : d.scene;

  const fight = (dest, keep) => {
    const why = S.canGo(dest); if (why) { UI.toast(why, 'no'); return; } q = dest; if (!keep) { run = { n: 0, coin: 0, stone: 0, steel: 0, core: 0, tk: {}, ev: {}, tix: {}, gear: [], sh: {}, lv: {}, tips: [], opened: [], mile: [] }; lost = 0; back = null; open = null; }
    clearTimeout(wait); const on = open && B ? B.allies.indexOf(open) : -1; UI.hide(); UI.fighting = true; UI.el.app.classList.add('fight'); const d = S.dest(q); B = S.startBattle(q); if (on >= 0) open = B.allies[on] || null; logs = []; clear(UI.el.view); if (!keep) S.sfx('go'); S.bgm(songOf(d)); awake();
    S.stage.start(B, { scene: d.scene, call: d.name, log, act: u => { for (const r of rows) { r.go = r.u === u; paintHp(r); paintCt(r); } }, hp: (u, v) => { const r = rows.find(x => x.u === u); if (r) { r.v = v; paintHp(r); } }, ga: (u, k, f) => { const r = rows.find(x => x.u === u); if (r) paintGa(r, k, f); }, st: u => { const r = rows.find(x => x.u === u); if (r) paintSt(r); }, tick: tickAll, wave: e => { logs.push([`WAVE ${e.n + 1}`, 'w']); head(); }, end: done }); build(); if (q.m === 'wb') hd.wb = 1;
  };
  UI.fight = fight;

  /* ---------- 決着 ---------- */
  const gearTag = r => { const e = h('span.cn', null, S.gearIcon(r.g.set, r.g.s, r.g.r), UI.rar(r.g.r)); return e; };
  const items = R => [R.coin > 0 && ['coin', R.coin, 'コイン'], R.stone > 0 && ['stone', R.stone, '召喚石'], R.steel > 0 && ['steel', R.steel, '鋼片'], R.core > 0 && ['core', R.core, '刻印鋼'], ...Object.entries(R.tk).map(([k, v]) => [{ arena: 'arena', drill: 'drill', wb: 'wbi' }[k], v, S.TK[k]]), ...Object.entries(R.ev).map(([k, v]) => ['ev:' + k, v, S.curName('ev:' + k)]), ...Object.entries(R.tix).filter(x => x[1]).map(([, v]) => ['tix', v, 'イベント召喚券'])].filter(Boolean);
  /* 入手した装備。レア度が高いほど大きい枠に入れる */
  const frame = r => { const g = r.g, n = S.SMAP[g.set].parts[g.s], a = g.a.map(S.affText); return h('button.fm' + (g.r >= 4 ? '.l' : g.r >= 2 ? '.m' : ''), { css: { '--c': S.RCOL[g.r] }, 'aria-label': n, tap: () => UI.toast(`${n}　${a.join('　') || '追加効果なし'}`) }, S.gearIcon(g.set, g.s, g.r), g.r >= 4 ? h('div.grow', null, UI.rar(g.r), fit(n), a.slice(0, 2).map(t => fit(t, '.sub'))) : g.r >= 2 && UI.rar(g.r), r.scrap > 0 && h('span.mb.sc0', { 'aria-label': '分解済み' }, gl('x'))); };
  const lvs = R => Object.entries(R.lv).map(([id, n]) => h('span.cn', null, crest(S.CMAP[id]), h('b.n', null, `Lv${S.inst(id).lv}`), h('span.sub.n', null, '+' + n)));
  const done = r => {
    if (!UI.fighting) return; if (!(r === 'win' || q.m === 'wb')) return fail(); const R = S.reward(q, B), one = { ...R, tk: R.tk ? { [R.tk]: R.tkn } : {}, ev: R.ev ? { [R.ev]: R.evn } : {}, tix: R.tix ? { [R.ev]: R.tix } : {} };
    run.n++; for (const k of ['coin', 'stone', 'steel', 'core']) run[k] += R[k]; for (const k of ['tk', 'ev', 'tix']) for (const i in one[k]) run[k][i] = (run[k][i] || 0) + one[k][i]; for (const [id, n] of R.sh) run.sh[id] = (run.sh[id] || 0) + n; for (const id in R.lv) run.lv[id] = (run.lv[id] || 0) + R.lv[id]; if (R.tip) run.tips.push(R.tip); run.opened.push(...(R.opened || [])); run.mile.push(...(R.mile || []).map(m => [...m, R.ev])); run.gear.push(...R.gear); run.gear.sort((a, b) => b.g.r - a.g.r); run.gear.length = Math.min(run.gear.length, 60);
    run.last = R; const top = Math.max(-1, ...R.gear.map(g => g.g.r)), good = !!(top >= 4 || R.tip || (R.opened && R.opened.length) || (R.mile && R.mile.length)); S.sfx(good ? 'rare' : 'win'); UI.money(); const mode = G.d.opt.loop, nx = S.nextOf(q);
    if (!mode || !nx && mode === 2 && q.m === 'main') return result(q.m === 'wb' ? `段階${R.wt}` : R.first ? '初クリア' : '勝利');
    /* 周回中は流したまま、入手品を短く出す */
    clear(tray); put(tray, h('div.items', null, good && h('b', null, R.opened && R.opened.length ? `${R.opened.join('と')}が開いた` : R.tip ? `心得「${R.tip.name}」` : R.mile && R.mile.length ? '通算報酬を獲得' : S.SMAP[R.gear.find(g => g.g.r === top).g.set].parts[R.gear.find(g => g.g.r === top).g.s]), R.wt && h('b.n', null, `${num(R.wd)}　段階${R.wt}`), items(one).map(x => cn(x[0], x[1])), R.sh.map(([id, n]) => cn(crest(S.CMAP[id]), n)), R.gear.map(gearTag), lvs(R))); tray.classList.toggle('good', !!good); tray.classList.add('show');
    let to = q; if (mode === 2) { if (back && lost > 0 && --lost === 0) { to = back; back = null; } else if (!back && nx) to = nx; } if (q.m === 'ar') to = nx || q; const T = good ? 2100 : R.first ? 1500 : 1050; wait = setTimeout(() => { if (UI.fighting) S.canGo(to) ? result('勝利') : fight(to, true); }, T);
  };
  /* 止まった後の画面。入手品・内訳・記録を切り替える */
  const result = (ttl, stopped) => {
    const nx = S.nextOf(q), p = UI.el.panel, lose = ttl === '敗北'; S.stage.hold(true); if (stopped) S.stage.pause('ask', false); let tab = lose ? 'dm' : 'it', who = B.allies.reduce((a, b) => b.log.dmg > a.log.dmg ? b : a);
    const show = () => {
      clear(p); p.className = ''; det = null; rows = []; const b = h('div.sc'), why = lose && B.why(); put(p, h('div.resh' + (lose ? '.lose' : ''), null, icon(lose ? 'lose' : ttl === '撤退' ? 'back' : ttl === '初クリア' ? 'first' : 'win', 'x2'), h('span.t', null, ttl), h('div.grow', null, fit(lose ? why[1] : title()), h('span.sub.n.fit', null, h('span', null, lose ? `BREAK ${B.brks}回　行動 ${B.acts}回${B.firstDown ? `　最初に倒れたのは${B.firstDown.name}` : ''}` : run.n > 1 ? `${run.n}周の合計` : `行動 ${B.acts}回　BREAK ${B.brks}回`)))));
      if (!lose || run.n) put(p, UI.seg([['it', run.n > 1 || lose ? `入手品 ${run.n}周` : '入手品'], ['dm', '内訳'], ['lg', '記録']], tab, t => { tab = t; show(); }, 'tabs')); else put(p, UI.seg([['dm', '内訳'], ['lg', '記録']], tab, t => { tab = t; show(); }, 'tabs')); put(p, b);
      if (tab === 'it') { const full = S.gearCount() >= S.GEAR_MAX; put(b, run.opened.map(t => h('div.row.sel', null, h('b', null, `${t}が開いた`))), run.tips.map(t => h('div.row.sel', null, icon('tip'), h('div.grow', null, h('b', null, t.name), fit(S.sayPas(t.dsl, 'p').join('、'), '.sub')))), run.mile.map(m => h('div.row.sel', null, icon(m[1]), h('b', null, `通算${num(m[0])}　報酬 ${m[2]}`))), full && h('div.row.red', null, '装備がいっぱいです。新しい装備は鋼片になります'), h('div.lt', null, items(run).map(([k, v, n]) => h('div', null, icon(k), h('div.grow', null, fit(n, '.sub'), h('b.n', null, num(v))))), Object.entries(run.sh).map(([id, n]) => h('div', null, crest(S.CMAP[id]), h('div.grow', null, fit(S.CMAP[id].name + 'の欠片', '.sub'), h('b.n', null, n)))), Object.entries(run.lv).map(([id, n]) => h('div', null, crest(S.CMAP[id]), h('div.grow', null, fit(S.CMAP[id].name, '.sub'), h('b.n', null, `Lv${S.inst(id).lv} +${n}`))))), run.gear.length > 0 && UI.head('装備', run.gear.length >= 60 ? '60点まで表示' : `${run.gear.length}点`), h('div.fms', null, run.gear.map(frame))); }
      else if (tab === 'dm') { const d = h('div.pad', { css: { 'padding-top': '0' } }), T = sum(B.allies.map(u => u.log.dmg)) || 1; put(b, h('div.slots', null, B.allies.map(u => h('button.slot' + (u === who ? '.sel' : ''), { tap: () => { who = u; show(); } }, crest(u), h('span.fit.c.n', null, h('span', null, `${num(u.log.dmg)}　${Math.round(u.log.dmg / T * 100)}%`))))), d); detail(d, who, 1); }
      else { put(b, h('div.log', null, logs.length ? logs.map(([t, c]) => h('div' + (c ? '.' + c.trim().split(' ').filter(Boolean).join('.') : ''), null, t)) : 'まだ記録がありません')); }
      const prevWay = lose ? B.why()[2] : null; put(p, lose ? foot(btn('戻る', quit), btn(prevWay === 'form' ? '編成へ' : '装備へ', () => { end(); UI.go(prevWay); }), btn('もう一度', () => fight(q), 'main')) : foot(btn('戻る', quit), btn('もう一度', () => fight(q), nx ? '' : 'main'), nx && btn(q.m === 'ar' ? '次の相手' : '次へ', () => fight(nx), 'main'))); S.fitAll(p);
    }; show();
  };
  const fail = () => {
    const prev = q.m === 'main' ? (S.mainIdx(q.t, q.l, q.z) > 0 ? S.mainAt(S.mainIdx(q.t, q.l, q.z) - 1) : null) : q.m !== 'ar' && q.i > 0 ? { ...q, i: q.i - 1 } : null, auto = G.d.opt.loop === 2 && prev && (run.n > 0 || back); S.sfx('lose');
    if (auto) { back = q; lost = 5; clear(tray); put(tray, h('b', null, B.why()[1]), h('div.sub', null, '1つ手前を5周してから、もう一度挑みます')); tray.classList.remove('good'); tray.classList.add('show'); wait = setTimeout(() => { if (UI.fighting) fight(prev, true); }, 2200); return; }
    result('敗北');
  };
  UI.LOOP = LOOP; UI.battle = { awake, get q() { return q; }, get b() { return B; }, get run() { return run; }, relayout: () => { if (UI.fighting) { for (const r of rows) { r.sig = null; paintSt(r); } S.fitAll(UI.el.panel); } } };
})();
