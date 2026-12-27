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
  const TAP = { t: 0, x: 0, y: 0, on: null }, still = { passive: false }, dist = (t, q) => Math.hypot(t.clientX - q.x, t.clientY - q.y), up = (e, s) => e && e.closest ? e.closest(s) : null, SLIP = 14; /* SLIP: この点数までのずれは、押したと見なす */
  /* 代わりに巻く時の勢い。指を離した後も、少しずつ遅くなりながら進む */
  const glide = (() => { let sc = null, v = 0, y = 0, l = 0, id = 0; const f = t => { id = 0; const d = Math.min(40, t - l); l = t; y += v * d; v *= Math.exp(-d / 330); const o = sc.scrollTop; sc.scrollTop = y; if (Math.abs(v) > 0.03 && (Math.abs(sc.scrollTop - y) < 2 || sc.scrollTop !== o)) id = requestAnimationFrame(f); }; return { stop() { const on = id !== 0 && Math.abs(v) > 0.25; /* ゆっくりになった一覧は、一度で押せる */ if (id) cancelAnimationFrame(id); id = 0; return on; }, go(s, q) { sc = s; v = Math.max(-4, Math.min(4, q)); y = s.scrollTop; l = performance.now(); if (Math.abs(v) > 0.08) id = requestAnimationFrame(f); } }; })();
  const rolls = e => { while (e && e !== document.body && !(e.scrollHeight > e.clientHeight + 1 && /auto|scroll/.test(getComputedStyle(e).overflowY))) e = e.parentElement; return e && e !== document.body ? e : null; };
  /* ボタンのすぐ外を押した時は、いちばん近いボタンを押したことにする */
  const near = (e, t) => { const b = up(e, 'button,input,canvas'); if (b) return e; for (const r of [8, 15]) for (const [a, c] of [[0, -1], [0, 1], [-1, 0], [1, 0], [-0.7, -0.7], [0.7, -0.7], [-0.7, 0.7], [0.7, 0.7]]) { const q = up(document.elementFromPoint(t.clientX + a * r, t.clientY + c * r), '#desk button'); if (q && !q.disabled) return q; } return e; };
  let lit = null; const light = b => { if (lit) lit.classList.remove('dn'); lit = b; if (b) b.classList.add('dn'); };
  document.addEventListener('touchstart', e => {
    const t = e.changedTouches[0], n = e.timeStamp, again = n - TAP.t < 420 && dist(t, TAP) < 44, run = glide.stop(); TAP.on = null; light(null); if (field(e)) return;
    if (e.touches.length > 1 || up(e.target, '#view, #top')) { if (e.cancelable) e.preventDefault(); return; }
    /* 巻ける所の外（下の札や見出し）から指を滑らせても、いま開いている一覧が巻けるようにする */
    const own = rolls(e.target), side = up(e.target, '.who'), el = near(e.target, t), b = up(el, 'button'); let sc = own; if (!sc && !side && up(e.target, '#desk') && !up(e.target, '#veil')) { const L = [...document.querySelectorAll('#body > .pg:not([hidden]) .sc')].find(q => q.offsetParent && q.scrollHeight > q.clientHeight + 1); sc = L || null; }
    const held = (again || !own && !side || el !== e.target) && e.cancelable; if (held) e.preventDefault(); if (b && !b.disabled) light(b);
    TAP.on = { x: t.clientX, y: t.clientY, ly: t.clientY, lt: n, v: 0, held, sc, el, far: run ? 1 : 0, run };
  }, still);
  document.addEventListener('touchmove', e => { if (e.touches.length > 1) { if (e.cancelable) e.preventDefault(); if (TAP.on) TAP.on.far = 1; light(null); return; } const o = TAP.on, t = e.changedTouches[0]; if (!o) return; if (!o.move && dist(t, o) > (o.held ? 7 : SLIP)) { o.move = 1; if (o.held && o.sc) o.ly = t.clientY; } if (dist(t, o) > SLIP) { o.far = 1; light(null); } if (!o.move) return; if (o.held && o.sc) { const d = t.clientY - o.ly, dt = Math.max(1, e.timeStamp - o.lt); o.sc.scrollTop -= d; o.v = o.v * 0.4 - d / dt * 0.6; } o.ly = t.clientY; o.lt = e.timeStamp; }, still);
  document.addEventListener('touchend', e => { const o = TAP.on, t = e.changedTouches[0]; TAP.on = null; const b = lit; if (b) setTimeout(() => { if (lit === b) light(null); }, 70); if (!o || o.far) { TAP.t = 0; if (o && o.held && o.sc && e.timeStamp - o.lt < 90) glide.go(o.sc, o.v); return; } TAP.t = e.timeStamp; TAP.x = t.clientX; TAP.y = t.clientY; if (!o.held) return; if (e.cancelable) e.preventDefault(); if (o.el.isConnected) o.el.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, clientX: t.clientX, clientY: t.clientY })); }, still);
  document.addEventListener('touchcancel', () => { TAP.on = null; TAP.t = 0; light(null); }); document.addEventListener('focusout', () => setTimeout(() => window.scrollTo(0, 0), 60));

  async function start() {
    if (!await SL.store.lock()) { halt('別のタブで開いています。そちらを閉じてから開き直してください。'); return; }
    let S = await SL.store.init().catch(() => null); const first = !S; if (!S) S = R.fresh(); const gone = first ? 0 : Date.now() - S.t, report = gone > 60000 ? R.away(S, gone) : null;
    const g = SL.Gfx($('cv')); if (!g) { halt('描画を初期化できませんでした。OSやブラウザを更新してお試しください。'); return; }
    const sh = SL.Show(g, S), W = SL.Field(S, sh.host), app = { S, W, sh, g, ver: 0, gain: null }; SL.app = app; SL.I.use(sh.A);
    const view = $('view'), appEl = $('app'), probe = $('safe'); const fit = () => { const h = view.clientHeight; const y = h > 0 && h < 240 && view.clientWidth > h * 2; SL.cls(appEl, 'yoko', y); const w = view.clientWidth, d = Math.min(4, window.devicePixelRatio || 1); if (!w || !h) return; /* 幅や高さの足りない端末と、広い端末の印。yoko は横向きの電話。css はこの四つの名前だけを見る */ SL.cls(appEl, 'nar', w < (y ? 760 : 350)); SL.cls(appEl, 'low', h < 321); SL.cls(appEl, 'wid', w >= 480); const o = sh.rect; sh.rect = [w, h, d]; if (!o || o[0] !== w || o[1] !== h || o[2] !== d) { sh.fit(); if (app.ui && app.ui.on) { if (app.ui.on.resize) app.ui.on.resize(); app.ui.sync(); } } const topPx = appEl.getBoundingClientRect().top; sh.top = topPx < 1 && probe.offsetHeight > 0 ? probe.offsetHeight * d / g.k : 0; sh.horizon(); };
    fit(); sh.attach(W); SL.snd.init(S.opt);

    /* 記録。まとめて書き、閉じる時はすぐ書く */
    let dirty = 0; app.save = now => { if (now) { dirty = 0; SL.store.save(app.S); } else dirty = Math.max(dirty, 1); };
    app.changed = light => { app.ver++; if (!light) W.rebuild(); app.save(); if (ui) { ui.money(); marks(); } };
    /* 編成は決まった時だけ呼ぶ。同じ並びなら何もしない */ app.party = L => { if (!L.length || L.join() === S.party.join()) return false; S.party.splice(0, S.party.length, ...L); W.regroup(); app.ver++; app.save(1); return true; };
    app.go = id => { W.go(id); app.ver++; app.save(1); };
    app.replace = async q => { off = true; await SL.store.save(q); location.reload(); }; app.wipe = async () => { off = true; await SL.store.wipe(); location.reload(); };
    let off = false;

    /* できることの印 */
    const seen = {}; app.seen = k => { seen[k] = 1; if (k === 'gear') fresh = false; if (app.ui) marks(); }; let fresh = false;
    const marks = () => { const u = app.ui; u.mark('hero', Object.keys(S.heroes).some(app.pages.ready)); u.mark('gear', fresh); u.mark('call', S.stone >= D.DRAW * 10 || S.draws === 0 && S.stone >= D.DRAW); };

    /* 今の土地に来てからの稼ぎ。L は拾った物の新しい順で、二段ぶんだけ残す */
    const gain = () => { app.gain = { n: 0, t: W.t, kills: 0, money: 0, stone: 0, L: [] }; }, got = e => { const k = app.gain; k.n++; k.L.unshift(e); if (k.L.length > 12) k.L.length = 12; }; gain();
    const ON = { go: gain, wipe: () => app.save(1), seat: () => { app.ver++; app.save(1); }, ex: ({ id }) => { got({ id, ex: 1 }); app.save(1); }, won: ({ boss }) => { if (boss) app.save(1); },
      loot: a => { const k = app.gain; k.kills++; k.money += a.money; k.stone += a.stone; if (a.pearl) got({ pearl: a.pearl }); if (a.kake) got({ id: a.kake[0], v: a.kake[1] }); for (const [it, w] of a.items) { got({ it, keep: w === 'keep' }); if (w === 'keep' && !fresh && ui.cur() !== 'gear') { const sl = D.slotOf(it.t); if (S.party.some(id => R.stat(S, id, { [sl]: it }).pow > R.stat(S, id).pow * 1.01)) fresh = true; } } } };
    sh.on = (k, a) => { const f = ON[k]; if (f) f(a); };

    const iReady = SL.I.init(); app.door = SL.Door(g, sh); const ui = app.ui = SL.UI(app); app.pages = SL.Pages(ui); W.go(S.land, 1); gain(); ui.home(); marks(); await iReady;
    for (const k of ['touchend', 'pointerup', 'click', 'keydown']) document.addEventListener(k, SL.snd.unlock, { passive: true });
    for (const k of ['resize', 'orientationchange']) window.addEventListener(k, fit); if (window.visualViewport) window.visualViewport.addEventListener('resize', fit); for (const t of [120, 500, 1200, 2500]) setTimeout(fit, t); if (window.ResizeObserver) new ResizeObserver(fit).observe(view);

    /* 毎コマ。60枚より速い画面では間引く */
    let last = 0, acc = 0, rest = 0, shown = false, slow = 0, auto = 0, hid = 0, pendingAway = 0, t0 = performance.now();
    const applyAway = ms => { const a = R.away(S, ms); W.rebuild(); app.ver++; ui.sync(); marks(); app.pages.away(a); app.save(1); };
    const step = (dt, tick) => { if (!sh.over) { if (sh.stop > 0) sh.stop -= dt; else if (sh.black < 0.9) acc += dt; if (tick !== false) while (acc >= W.DT) { W.tick(); acc -= W.DT; } } /* 上半分が表示専用パネルで隠れている間は、戦いの絵を間引いて電池を節約する */ sh.hide = shown && ui.cover && !sh.over; rest += dt; if (!sh.hide || rest > 0.12) { sh.frame(Math.min(rest, 0.12), sh.over ? 1 : acc / W.DT); rest = 0; } ui.step(dt * 1000); S.stat.play += dt * 1000; slow += dt; auto += dt; if (pendingAway > 0 && !app.door.busy()) { const ms = pendingAway; pendingAway = 0; applyAway(ms); } if (slow > 1.5) { slow = 0; marks(); if (dirty && auto > 2) { app.save(1); auto = 0; } } if (auto > 20) { auto = 0; app.save(1); } if (!shown) { const p = sh.loaded(); fill.set(p); if (p >= 0.999 && !(sh.miss > 0) || performance.now() - t0 > 25000) { shown = true; sh.black = 0; boot.classList.add('off'); setTimeout(() => boot.remove(), 400); SL.I.warmLater(); SL.store.persist(); if (report) app.pages.away(report); } } };
    app.step = step; const loop = t => { if (off) return; requestAnimationFrame(loop); if (hid) return; const d = t - last; if (d < 11) return; last = t; step(Math.min(0.05, d / 1000)); }; requestAnimationFrame(loop);
    const hide = () => { if (hid || off) return; hid = Date.now(); SL.snd.hide(true); app.save(1); }, back = () => { if (!hid || off) return; const ms = Date.now() - hid; hid = 0; last = performance.now(); SL.snd.hide(false); if (ms > 60000) { if (app.door.busy()) pendingAway += ms; else applyAway(ms); } setTimeout(fit, 60); };
    document.addEventListener('visibilitychange', () => document.hidden ? hide() : back()); window.addEventListener('pagehide', hide); window.addEventListener('pageshow', back); if (document.hidden) hid = 0;
    window.addEventListener('beforeunload', () => { if (!off) app.save(1); });
  }
  start().catch(e => { halt('起動に失敗しました。ページを再読み込みしてください。'); if (window.console) console.error(e); });
  /* 手元で直している間は控えを使わない。直した物がすぐ出る */
  if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
})();
