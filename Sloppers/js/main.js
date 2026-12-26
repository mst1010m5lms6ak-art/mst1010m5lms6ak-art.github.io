/* 始まりと毎コマの進行。記録を読み、上半分と下半分をつなぎ、止まる時と戻る時を受け持つ */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, R = SL.R, T = SL.T, $ = id => document.getElementById(id), boot = $('boot'), msg = $('bootmsg'), fill = SL.bar('gold'); $('bootbar').append(fill); SL.DTMS = 1000 / 30;
  /* よその画面の枠の中では動かさない */
  let framed = true; try { framed = window.top !== window.self; } catch (e) { framed = true; } if (framed) { $('app').remove(); return; }
  const halt = s => { SL.text(msg, s); fill.hidden = true; };

  /* 長押しの選択、二本指や二度押しの拡大、写し取りを止める。文字を入れる欄だけは別 */
  const field = e => e.target && e.target.closest && e.target.closest('input'); const no = e => { if (!field(e)) e.preventDefault(); }; for (const k of ['contextmenu', 'selectstart', 'copy', 'cut', 'dragstart', 'dblclick']) document.addEventListener(k, no); for (const k of ['gesturestart', 'gesturechange', 'gestureend']) document.addEventListener(k, e => e.preventDefault(), { passive: false });
  /* 虫眼鏡と二度押しの拡大。iPhone は「二度目を押したまま」にすると、選択を禁じた所でも虫眼鏡を出す。見た目の指定では止まらず、
     触り始めを止めるしかない。止めた指はボタンが押されず画面も巻けなくなるので、押した事と巻く事は代わりに行う。
     上半分は押す物が無いので、いつでも止める */
  const TAP = { t: 0, x: 0, y: 0, on: null }, still = { passive: false }, dist = (t, q) => Math.hypot(t.clientX - q.x, t.clientY - q.y);
  document.addEventListener('touchstart', e => { const t = e.changedTouches[0], n = e.timeStamp, again = n - TAP.t < 600 && dist(t, TAP) < 60; TAP.on = null; if (field(e)) return; if (e.touches.length > 1 || (e.target.closest && e.target.closest('#view'))) { if (e.cancelable) e.preventDefault(); return; } let sc = e.target; while (sc && sc !== document.body && !(sc.scrollHeight > sc.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(sc).overflowY))) sc = sc.parentElement; const held = (again || !(sc && sc !== document.body) && !(e.target.closest && e.target.closest('button,canvas'))) && e.cancelable; if (held) e.preventDefault(); TAP.on = { x: t.clientX, y: t.clientY, ly: t.clientY, n, held, sc: sc === document.body ? null : sc, el: e.target, far: 0 }; }, still);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) { if (e.cancelable) e.preventDefault(); if (TAP.on) TAP.on.far = 1; return; } const o = TAP.on, t = e.changedTouches[0]; if (!o) return; if (dist(t, o) > 10) o.far = 1; if (o.held && o.far && o.sc) o.sc.scrollTop -= t.clientY - o.ly; o.ly = t.clientY; }, still);
  document.addEventListener('touchend', e => { const o = TAP.on, t = e.changedTouches[0]; TAP.on = null; if (!o || o.far) { TAP.t = 0; return; } TAP.t = e.timeStamp; TAP.x = t.clientX; TAP.y = t.clientY; if (!o.held) return; if (e.cancelable) e.preventDefault(); if (o.el.isConnected) o.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY })); }, still); document.addEventListener('touchcancel', () => { TAP.on = null; TAP.t = 0; }); document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 60));

  async function start() {
    if (!await SL.store.lock()) { halt('別のタブで開いています。そちらを閉じてから開き直してください。'); return; }
    let S = await SL.store.init().catch(() => null); const first = !S; if (!S) S = R.fresh(); const gone = first ? 0 : Date.now() - S.t, report = gone > 60000 ? R.away(S, gone) : null;
    const g = SL.Gfx($('cv')); if (!g) { halt('描画を初期化できませんでした。OSやブラウザを更新してお試しください。'); return; }
    const sh = SL.Show(g, S), W = SL.Field(S, sh.host), app = { S, W, sh, g, ver: 0, log: { n: 0, L: [] } }; SL.app = app; SL.I.use(sh.A);
    const view = $('view'), appEl = $('app'), probe = $('safe'); const fit = () => { const w = view.clientWidth, h = view.clientHeight, d = Math.min(4, window.devicePixelRatio || 1); if (!w || !h) return; const o = sh.rect; sh.rect = [w, h, d]; if (!o || o[0] !== w || o[1] !== h || o[2] !== d) { sh.fit(); if (app.ui && app.ui.on) { if (app.ui.on.resize) app.ui.on.resize(); app.ui.sync(); } } const topPx = appEl.getBoundingClientRect().top; sh.top = topPx < 1 && probe.offsetHeight > 0 ? probe.offsetHeight * d / g.k : 0; sh.horizon(); };
    fit(); sh.attach(W); SL.snd.init(S.opt);

    /* 記録。まとめて書き、閉じる時はすぐ書く */
    let dirty = 0; app.save = now => { if (now) { dirty = 0; SL.store.save(app.S); } else dirty = Math.max(dirty, 1); };
    app.changed = light => { app.ver++; if (!light) W.rebuild(); app.save(); if (ui) { ui.money(); marks(); } };
    app.party = L => { S.party.splice(0, S.party.length, ...L); W.rebuild(); app.ver++; app.save(); };
    app.go = id => { W.go(id); app.ver++; app.save(1); };
    app.replace = async q => { off = true; await SL.store.save(q); location.reload(); }; app.wipe = async () => { off = true; await SL.store.wipe(); location.reload(); };
    let off = false;

    /* できることの印 */
    const seen = {}; app.seen = k => { seen[k] = 1; if (k === 'gear') fresh = false; if (k === 'place') { let n = 0; const p = R.partyPow(S); for (const l of D.lands) if (p >= R.reqPow(l.lv)) n = l.i; S.done['p' + n] = 1; } if (app.ui) marks(); }; let fresh = false;
    const marks = () => { const u = app.ui; u.mark('hero', Object.keys(S.heroes).some(app.pages.ready)); u.mark('gear', fresh); u.mark('call', S.stone >= D.DRAW * 10 || S.draws === 0 && S.stone >= D.DRAW); const p = R.partyPow(S); let n = 0; for (const l of D.lands) if (p >= R.reqPow(l.lv)) n = l.i; u.mark('place', n > 0 && !S.done['p' + n] || R.towerReady(S)); };

    /* 戦闘ログ */
    const add = (s, k) => { const L = app.log.L; L.push({ n: ++app.log.n, s, k: k || 0 }); if (L.length > 120) L.splice(0, 40); }, nm = u => u.foe ? D.foes[u.id].n : D.heroes[u.id].n;
    const LOG = { cast: ({ u, q }) => add(nm(u) + 'の「' + q.n + '」', u.foe ? 2 : 0), brk: ({ u }) => add(nm(u) + 'をBREAK', 3), die: ({ u }) => add(nm(u) + (u.foe ? 'を撃破' : 'が戦闘不能'), u.foe ? 0 : 2), level: ({ ids }) => { for (const i of ids) add(D.heroes[i].n + 'がLv' + S.heroes[i].l + 'に到達', 1); }, boss: ({ u }) => add('強敵「' + nm(u) + '」が出現', 2), wipe: () => { add('パーティが全滅した', 2); app.save(1); }, home: ({ f, id }) => { add('塔' + f + '階で撤退、' + D.land[id].n + 'へ帰還', 2); app.ver++; app.save(1); }, floor: ({ f }) => { add('塔' + f + '階を制覇', 1); app.save(1); }, ex: ({ id }) => { add('専用武器「' + D.heroes[id].x[0] + '」を入手', 1); app.save(1); }, won: ({ boss }) => { if (boss) app.save(1); }, loot: a => { if (a.stone) add('召喚石×' + a.stone + 'を入手', 1); if (a.kake) add(D.heroes[a.kake[0]].n + 'の欠片を入手', 1); for (const [it, k] of a.items) { add(D.RAR[it.r] + '「' + R.itemName(it) + '」を' + (k === 'keep' ? '入手' : '自動分解'), it.r >= 3 ? 1 : 0); if (k === 'keep' && !fresh && ui.cur() !== 'gear') { const sl = D.slotOf(it.t); if (S.party.some(id => R.stat(S, id, { [sl]: it }).pow > R.stat(S, id).pow * 1.01)) fresh = true; } } } };
    sh.on = (k, a) => { const f = LOG[k]; if (f) f(a); };

    await SL.I.init(); app.door = SL.Door(g, sh); const ui = app.ui = SL.UI(app); app.pages = SL.Pages(ui); W.go(S.land); ui.tab('hero'); marks();
    for (const k of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(k, SL.snd.unlock, { passive: true });
    for (const k of ['resize', 'orientationchange']) window.addEventListener(k, fit); if (window.visualViewport) window.visualViewport.addEventListener('resize', fit); for (const t of [120, 500, 1200, 2500]) setTimeout(fit, t); if (window.ResizeObserver) new ResizeObserver(fit).observe(view);

    /* 毎コマ。60枚より速い画面では間引く */
    let last = 0, acc = 0, shown = false, slow = 0, auto = 0, hid = 0, pendingAway = 0, t0 = performance.now();
    const applyAway = ms => { const a = R.away(S, ms); W.rebuild(); app.ver++; ui.sync(); marks(); app.pages.away(a); app.save(1); };
    const step = (dt, tick) => { if (!sh.over) { if (sh.stop > 0) sh.stop -= dt; else if (sh.black < 0.9) acc += dt; if (tick !== false) while (acc >= W.DT) { W.tick(); acc -= W.DT; } } sh.frame(dt, sh.over ? 1 : acc / W.DT); ui.step(dt * 1000); S.stat.play += dt * 1000; slow += dt; auto += dt; if (pendingAway > 0 && !app.door.busy()) { const ms = pendingAway; pendingAway = 0; applyAway(ms); } if (slow > 1.5) { slow = 0; marks(); if (dirty && auto > 2) { app.save(1); auto = 0; } } if (auto > 20) { auto = 0; app.save(1); } if (!shown) { const p = sh.loaded(); fill.set(p); if (p >= 0.999 && sh.black < 0.6 || performance.now() - t0 > 25000) { shown = true; boot.classList.add('off'); setTimeout(() => boot.remove(), 400); SL.store.persist(); if (report) app.pages.away(report); } } };
    app.step = step; const loop = t => { if (off) return; requestAnimationFrame(loop); if (hid) return; const d = t - last; if (d < 11) return; last = t; step(Math.min(0.05, d / 1000)); }; requestAnimationFrame(loop);
    const hide = () => { if (hid || off) return; hid = Date.now(); SL.snd.hide(true); app.save(1); }, back = () => { if (!hid || off) return; const ms = Date.now() - hid; hid = 0; last = performance.now(); SL.snd.hide(false); if (ms > 60000) { if (app.door.busy()) pendingAway += ms; else applyAway(ms); } setTimeout(fit, 60); };
    document.addEventListener('visibilitychange', () => document.hidden ? hide() : back()); window.addEventListener('pagehide', hide); window.addEventListener('pageshow', back); if (document.hidden) hid = 0;
    window.addEventListener('beforeunload', () => { if (!off) app.save(1); });
  }
  start().catch(e => { halt('起動に失敗しました。ページを再読み込みしてください。'); if (window.console) console.error(e); });
  /* 手元で直している間は控えを使わない。直した物がすぐ出る */
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
