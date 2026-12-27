/* 画面の骨組み。部品の作り方、画面の重ね方、見出し、下の六つの札、小窓、知らせ。
   常に上半分(#view / #top)は表示専用、下半分(#desk)のみで全操作を行う。同じ札をもう一度押すと戦いへ戻る */
(function () {
  'use strict';
  const SL = window.SL, D = SL.D, I = SL.I, T = SL.T;
  /* 部品を作る。文字は必ず文字として入れるので、読み込んだ記録に何が書かれていても動かない */
  const el = SL.el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; for (const k of kids.flat()) if (k !== null && k !== undefined && k !== false) e.append(k.nodeType ? k : document.createTextNode(String(k))); return e; };
  const text = (e, s) => { s = String(s); if (e.$t !== s) { e.$t = s; e.textContent = s; } }; SL.text = text;
  const cls = (e, c, on) => { if (e.classList.contains(c) !== !!on) e.classList.toggle(c, !!on); }; SL.cls = cls;
  const snd = (n, v) => { if (SL.snd) SL.snd.play(n, v === undefined ? 0.6 : v); };
  /* 押せる物。c: 見た目の名前 */
  const btn = SL.btn = (c, fn, ...kids) => { const b = el('button', c, ...kids); b.type = 'button'; b.addEventListener('click', e => { if (b.disabled) return; snd('tap', 0.5); fn(e, b); }); return b; };
  /* 書体は端末ごとに、行の中での字の高さが違う。行のまん中から字の見える部分がどれだけずれるかを測り、直す量(em)を css へ渡す。--uj: かな漢字 --un: 数字 */
  const level = () => { const x = I.sheet(4, 4).getContext('2d'), q = document.documentElement.style; x.font = '700 100px ' + getComputedStyle(document.body).fontFamily; for (const [k, t] of [['--uj', '戦闘中冒険者'], ['--un', '0123456789']]) { const m = x.measureText(t), v = (m.actualBoundingBoxAscent - m.actualBoundingBoxDescent - m.fontBoundingBoxAscent + m.fontBoundingBoxDescent) / 200; q.setProperty(k, (Math.abs(v) < 0.25 ? v : 0).toFixed(3) + 'em'); } };
  /* 働きを起こすボタン。平らな面と細い線だけ。c に red を渡すと、その画面で一つだけの主な操作になる */
  const act = SL.act = (label, fn, c) => btn('b ' + (c || ''), fn, el('span', 'bt', label));
  SL.rar = r => el('span', 'rar r' + r, D.RAR[r]);
  SL.itemPic = it => { if (I.ensureItems) I.ensureItems(); const i = el('span', 'it'), p = I.itemPos(it); i.style.backgroundPosition = p[0] + 'px ' + p[1] + 'px'; return i; };
  SL.repic = (i, it) => { if (I.ensureItems) I.ensureItems(); const p = I.itemPos(it), s = p[0] + 'px ' + p[1] + 'px'; if (i.$p !== s) { i.$p = s; i.style.backgroundPosition = s; } };
  SL.bar = c => { const f = el('i', ''), b = el('span', 'bar ' + (c || ''), f); b.set = v => { v = Math.max(0, Math.min(1, v || 0)); const s = 'scaleX(' + v.toFixed(3) + ')'; if (b.$v !== s) { b.$v = s; f.style.transform = s; } }; return b; };
  /* 切り替えの並び。ボタンと見分けが付くように枠を持たず、選んだ所は面が明るくなり、下に金の線が付く */
  SL.seg = (L, now, fn) => { const o = {}, r = el('div', 'seg', L.map(([k, n]) => o[k] = btn('s', () => { if (r.now !== k) { set(k); fn(k); } }, el('span', 'bt', n)))); const set = k => { r.now = k; for (const q in o) { const on = q === String(k); cls(o[q], 'on', on); o[q].setAttribute('aria-pressed', on); } }; r.set = set; r.of = o; set(now); return r; };
  /* 並びの差し替え。同じ物は作り直さず、位置だけ直す。巻いた位置が動かない */
  SL.keyed = (box, L, key, make, up) => { const old = box.$k || (box.$k = new Map()), nw = new Map(); let at = box.firstChild; for (const q of L) { const k = key(q); let e = old.get(k); if (e) old.delete(k); else e = make(q); nw.set(k, e); if (up) up(e, q); if (e !== at) box.insertBefore(e, at); else at = at.nextSibling; } for (const e of old.values()) e.remove(); box.$k = nw; };

  SL.UI = function (app) {
    const $ = id => document.getElementById(id), ui = { app }, S = () => app.S, body = $('body'), tabs = {}, stacks = {}; let cur = null, win = null, sayT = 0; level();
    /* 見出し */
    const title = $('title'), back = $('back'), res = $('res'), amt = {}; for (const [k, n] of [['money', '所持金'], ['stone', '召喚石'], ['scrap', '端材']]) { const v = el('b', ''); amt[k] = v; const s = el('span', 'amt', I.icon(k, 2), v); s.setAttribute('aria-label', n); res.append(s); }
    ui.money = () => { for (const k in amt) text(amt[k], T.num(S()[k])); };
    back.append(I.icon('back', 2)); back.addEventListener('click', () => { snd('back', 0.5); if (stacks[cur].length > 1) ui.back(); else ui.home(); });

    /* 下の六つ */
    const NAV = [['hero', '冒険者'], ['gear', '装備'], ['place', '行き先'], ['call', '召喚'], ['dex', '図鑑'], ['tune', '設定']], nb = {}, nav = $('nav');
    for (const [k, n] of NAV) { const m = el('span', 'mk', I.icon('mark', 1)); const b = nb[k] = btn('nv', () => ui.tab(k), I.icon(k, 2), el('span', 'nt', n), m); nav.append(b); }
    ui.mark = (k, on) => cls(nb[k], 'has', on);

    /* 画面。p: { title, root, top:上半分の表示専用パネル, sync(), enter(), leave(), reset():よそへ移って最初の姿へ戻る時, step(ms) } */
    const topEl = $('top'), top = () => { const s = stacks[cur]; return s && s[s.length - 1]; }; ui.top = top; ui.cover = false;
    const show = (p, dir) => {
      const o = ui.on; if (o === p) { sync(); return; } if (o) { o.y = (o.scr || o.root).scrollTop; if (o.leave) o.leave(); o.root.hidden = true; }
      ui.on = p; ui.cover = !!p.top;
      if (p.top) { if (I.ensureRoom) I.ensureRoom(); if (p.top.parentNode !== topEl) topEl.replaceChildren(p.top); topEl.hidden = false; } else { topEl.hidden = true; topEl.replaceChildren(); }
      if (p.root.parentNode !== body) body.append(p.root); p.root.hidden = false; if (p.enter) p.enter(); sync(); (p.scr || p.root).scrollTop = p.y || 0;
      if (p.root.animate) p.root.animate([{ opacity: 0, transform: dir ? 'translate3d(' + dir * 22 + 'px,0,0)' : 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 170, easing: 'cubic-bezier(.2,.7,.3,1)' });
    };
    const sync = () => { const p = ui.on; if (!p) return; back.hidden = !cur; cls(title, 'l', !cur); text(title, typeof p.title === 'function' ? p.title() : p.title); if (p.sync) p.sync(); };
    ui.sync = sync; ui.reg = (k, make) => { tabs[k] = make; };
    /* よそへ移る時は、開きかけの画面をすべて閉じる。戻って来た時は、いつもその札の最初の画面から始まる */
    const swap = k => { if (win) shut(); const s = stacks[cur], gone = s && cur !== k ? s.splice(1) : []; if (!stacks[k]) stacks[k] = [tabs[k]()]; for (const q in nb) { cls(nb[q], 'on', q === k); nb[q].setAttribute('aria-pressed', q === k); } cur = k; show(top(), 0); gone.forEach(p => { p.root.remove(); if (p.reset) p.reset(); }); if (s && s !== stacks[k] && s[0].reset) s[0].reset(); };
    ui.home = () => { if (cur !== '' || !ui.on) swap(''); };
    ui.tab = k => { if (cur === k) ui.home(); else swap(k); };
    /* k のいちばん上の画面まで戻して開く */
    ui.root = k => { const s = stacks[k]; if (s) s.splice(1).forEach(p => p.root.remove()); if (cur !== k) swap(k); else show(top(), -1); };
    ui.name = s => text(title, s);
    ui.push = p => { stacks[cur].push(p); show(p, 1); };
    ui.back = () => { const s = stacks[cur]; if (win) { shut(); return; } if (s.length < 2) return; const p = s.pop(); show(top(), -1); p.root.remove(); };
    ui.cur = () => cur;

    /* 小窓。下半分(#desk)の中に収めて開く。上半分の画面は一切覆わない */
    const veil = $('veil'); const shut = () => { if (!win) return; const w = win; win = null; veil.hidden = true; w.remove(); if (w.done) w.done(); }; ui.shut = shut;
    veil.addEventListener('click', e => { if (e.target === veil && win && !win.hold) { snd('back', 0.4); shut(); } });
    ui.win = (head, kids, acts, o) => { if (win) shut(); const w = el('div', 'win', el('h2', '', head), el('div', 'wb', kids), acts && acts.length ? el('div', 'acts', acts.map(([n, f, c]) => act(n, () => { if (!f || f() !== false) shut(); }, c))) : null); w.hold = o && o.hold; w.done = o && o.done; win = w; veil.replaceChildren(w); veil.hidden = false; if (w.animate) w.animate([{ opacity: 0, transform: 'translate3d(0,16px,0)' }, { opacity: 1, transform: 'none' }], { duration: 150, easing: 'ease-out' }); return w; };
    ui.open = () => !!win;

    /* 短い知らせ */
    const say = $('say'); ui.say = (s, bad) => { text(say, s); cls(say, 'bad', bad); say.hidden = false; if (say.getAnimations) say.getAnimations().forEach(a => a.cancel()); if (say.animate) say.animate([{ opacity: 0, transform: 'translate3d(0,8px,0)' }, { opacity: 1, transform: 'none' }], { duration: 140 }); clearTimeout(sayT); sayT = setTimeout(() => { say.hidden = true; }, 1900); if (bad) snd('no', 0.6); };

    /* 毎秒数回。数字だけ書き換える */
    let tick = 0; ui.step = ms => { if (ui.on && ui.on.step) ui.on.step(ms); tick += ms; if (tick > 260) { tick = 0; ui.money(); if (ui.on && ui.on.live) ui.on.live(); } };
    ui.money(); return ui;
  };
})();
