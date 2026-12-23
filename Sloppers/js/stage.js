'use strict';
/* ===== 戦闘の描画。1行動ぶんの出来事を時間順に並べて再生する ===== */
(() => {
  const S = SLP, { num, clamp } = S;
  const DPR = () => Math.min(2, window.devicePixelRatio || 1);
  const FACE = '"DIN Condensed","DIN Alternate","Avenir Next Condensed","Roboto Condensed","Arial Narrow",' + S.FONT;

  /* ---------- 数字の活字。縁取り済みの字を作り置きして並べる ---------- */
  const glyphs = new Map();
  const STYLE = { hit: ['#FFFFFF', 25, '#15232A'], crit: ['#FFD23F', 34, '#5A1A10'], hurt: ['#FF9C86', 23, '#3B0F0A'], heal: ['#A8F0A0', 23, '#123D1E'], dot: ['#D9C3F0', 19, '#2C1B40'], word: ['#FFFFFF', 17, '#15232A'], good: ['#FFE9A8', 16, '#4A3208'], bad: ['#D6E3EA', 16, '#1D2C3A'], brk: ['#FFFFFF', 34, '#A8281C'] };
  const glyph = (ch, st) => {
    const key = st + ch; let g = glyphs.get(key); if (g) return g; const [c, px, ink] = STYLE[st], d = DPR(), cv = document.createElement('canvas'), x = cv.getContext('2d'), f = `800 ${px}px ${FACE}`;
    x.font = f; const w = x.measureText(ch).width; cv.width = Math.ceil((w + 8) * d); cv.height = Math.ceil((px + 12) * d); x.scale(d, d); x.font = f; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = px > 24 ? 6 : 4.5; x.strokeStyle = ink; x.strokeText(ch, 4, px / 2 + 6); x.fillStyle = c; x.fillText(ch, 4, px / 2 + 6);
    g = { cv, w, W: cv.width / d, H: cv.height / d }; if (glyphs.size > 400) glyphs.clear(); glyphs.set(key, g); return g;
  };
  const drawText = (x, str, st, cx, cy, k = 1) => { const gs = [...str].map(c => glyph(c, st)); let w = 0; for (const g of gs) w += g.w; k = Math.min(k, (W - 8) / w); cx = clamp(cx, w * k / 2 + 4, W - w * k / 2 - 4); let p = cx - w * k / 2; for (const g of gs) { x.drawImage(g.cv, p - 4 * k, cy - g.H * k / 2, g.W * k, g.H * k); p += g.w * k; } };

  /* ---------- 状態 ---------- */
  let cv, x, W = 390, H = 420, top = 47, B = null, raf = 0, running = false, last = 0, now = 0, tl = [], endAt = 0, hooks = {}, ents = new Map(), fx = [], parts = [], pops = [], banner = null, waveBan = null, paused = false, done = false;
  const mount = canvas => { cv = canvas; x = cv.getContext('2d'); };
  const size = (w, h, t) => { W = w; H = h; top = t; const d = DPR(); const a = Math.round(w * d), b = Math.round(h * d); if (cv.width !== a || cv.height !== b) { cv.width = a; cv.height = b; } if (B) place(); };
  const ent = u => { let e = ents.get(u); if (!e) { e = { u, x: 0, y: 0, s: 56, ox: 0, oy: 0, hp: u.hp / u.mhp, tr: u.hp / u.mhp, trT: 0, bk: 1, a: 1, in: 1, down: 0, hurt: 0, act: 0, br: 0, plate: null, st: '' }; ents.set(u, e); } return e; };
  const place = () => {
    const F = B.foes, n = F.length, big = F.some(f => f.rank >= 2), y0 = top + 34, room = H - y0 - 92;
    F.forEach((f, i) => { const e = ent(f), slot = W / n; e.s = f.rank >= 2 ? Math.min(132, room * 0.5) : f.rank === 1 ? 82 : 66; e.w = Math.min(f.rank >= 2 ? W - 56 : 132, slot - 12); e.x = slot * (i + 0.5); e.y = y0 + (f.rank >= 2 ? room * 0.36 : room * (n > 2 && !big ? (i % 2 ? 0.44 : 0.26) : 0.34)); });
    const A = B.allies; A.forEach((a, i) => { const e = ent(a); e.s = 58; e.x = W * (i + 0.5) / A.length * 0.94 + W * 0.03; e.y = H - 44; });
  };
  /* 敵の名前と状態の札。変わった時だけ描き直す */
  const plate = e => {
    const u = e.u, d = DPR(), w = e.w, keys = Object.keys(u.st).filter(k => S.ST[k]), key = u.name + keys.join() + u.broken + Math.round(w); if (e.st === key && e.plate) return e.plate; e.st = key;
    const c = e.plate || document.createElement('canvas'); c.width = Math.ceil(w * d); c.height = Math.ceil(50 * d); const p = c.getContext('2d'); p.scale(d, d); p.textBaseline = 'middle'; const big = u.rank >= 2, px = big ? 14 : 12; p.font = `700 ${px}px ${S.FONT}`;
    const nw = p.measureText(u.name).width, k = Math.min(1, (w - 18) / nw), el = S.ELEM[u.el]; p.save(); p.translate(0, 9); p.fillStyle = el[1]; p.fillRect(0, -7, 14, 14); p.fillStyle = '#fff'; p.font = `700 11px ${S.FONT}`; p.fillText(el[0], 1.5, 0.5); p.translate(18, 0); p.scale(k, 1); p.font = `700 ${px}px ${S.FONT}`; p.lineWidth = 3.5; p.lineJoin = 'round'; p.strokeStyle = '#15232A'; p.strokeText(u.name, 0, 0); p.fillStyle = '#fff'; p.fillText(u.name, 0, 0); p.restore();
    let q = 0; const y = 41; p.font = `700 10px ${S.FONT}`; const show = keys.sort((a, b) => S.ST[a][1] - S.ST[b][1]); for (let i = 0; i < show.length; i++) { const t = S.ST[show[i]], ww = p.measureText(t[0]).width + 6; if (q + ww > w - (i < show.length - 1 ? 16 : 0)) { p.fillStyle = '#fff'; p.fillText('+' + (show.length - i), q + 1, y); break; } p.fillStyle = t[1] > 0 ? '#1F6E8C' : t[1] < -1 ? '#6B3F8E' : '#A83A2C'; p.fillRect(q, y - 7, ww, 14); p.fillStyle = '#fff'; p.fillText(t[0], q + 3, y + 0.5); q += ww + 2; }
    e.plate = c; return c;
  };

  /* ---------- 粒と技の軌跡 ---------- */
  const ECOL = { fire: ['#FF7A2E', '#FFC247', '#D4452A'], water: ['#5DB7E8', '#BDE8F2', '#2373C2'], wind: ['#7BD08A', '#D6F0B8', '#2B9658'], light: ['#FFD84A', '#FFF6CF', '#D69A00'], dark: ['#9A7BC0', '#D8C6EE', '#5F4478'], none: ['#C4CDD0', '#FFFFFF', '#6E7A80'] };
  const burst = (px, py, el, n, sp) => { const C = ECOL[el]; for (let i = 0; i < n && parts.length < 150; i++) { const a = Math.random() * 6.283, v = sp * (0.4 + Math.random() * 0.8); parts.push({ x: px, y: py, vx: Math.cos(a) * v, vy: Math.sin(a) * v - (el === 'fire' ? 50 : 0), g: el === 'water' || el === 'none' ? 420 : el === 'fire' ? -90 : el === 'dark' ? -30 : 60, t: 0, d: 0.32 + Math.random() * 0.3, r: 2.4 + Math.random() * 3.4, c: C[i % 3], el, a }); } };
  const stepParts = dt => { let j = 0; for (const p of parts) { p.t += dt; if (p.t >= p.d) continue; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; parts[j++] = p; const k = 1 - p.t / p.d, r = p.r * k; x.fillStyle = p.c; if (p.el === 'fire' || p.el === 'light') { x.beginPath(); x.moveTo(p.x, p.y - r * 1.7); x.lineTo(p.x + r, p.y); x.lineTo(p.x, p.y + r * (p.el === 'fire' ? 0.8 : 1.7)); x.lineTo(p.x - r, p.y); x.fill(); } else if (p.el === 'wind') { x.fillRect(p.x - r * 2, p.y - 1, r * 4, 2); } else if (p.el === 'none') x.fillRect(p.x - r, p.y - r, r * 2, r * 2); else { x.beginPath(); x.arc(p.x, p.y, r, 0, 6.3); x.fill(); } } parts.length = j; };
  const swing = (a, b, cls, el, ult) => { fx.push({ t: 0, d: cls === 'ar' || cls === 'me' ? 0.17 : 0.23, a: { x: a.x, y: a.y }, b, cls, el, k: ult ? 1.7 : 1, r: Math.random() * 0.8 - 0.4 }); };
  const drawFx = dt => {
    let j = 0; for (const f of fx) {
      f.t += dt; const p = f.t / f.d; if (p >= 1) continue; fx[j++] = f; const C = ECOL[f.el], bx = f.b.x + f.b.ox, by = f.b.y + f.b.oy, R = 40 * f.k; x.save();
      if (f.ring) { x.globalAlpha = 1 - p; x.strokeStyle = f.c; x.lineWidth = 5 * (1 - p) + 1; x.beginPath(); x.arc(bx, by, f.R0 + (f.R1 - f.R0) * (1 - (1 - p) * (1 - p)), 0, 6.3); x.stroke(); x.restore(); continue; }
      if (f.cls === 'kn' || f.cls === 'wa') { const e = 1 - (1 - p) * (1 - p); x.translate(bx, by); x.rotate(f.r - 0.7 + e * 1.3); x.globalAlpha = 1 - p * p; x.fillStyle = C[1]; x.beginPath(); x.arc(0, 0, R, -1.3, 1.3); x.quadraticCurveTo(R * 0.72, 0, Math.cos(-1.3) * R, Math.sin(-1.3) * R); x.fill(); x.fillStyle = C[0]; x.beginPath(); x.arc(0, 0, R * 0.96, -1, 1); x.quadraticCurveTo(R * 0.86, 0, Math.cos(-1) * R * 0.96, Math.sin(-1) * R * 0.96); x.fill(); }
      else if (f.cls === 'as') { x.translate(bx, by); x.rotate(f.r); x.lineCap = 'round'; for (let i = 0; i < 2; i++) { const q = clamp(p * 1.7 - i * 0.5, 0, 1), u = i ? -1 : 1; x.strokeStyle = i ? C[0] : '#fff'; x.lineWidth = 5 * (1 - p) + 1; x.beginPath(); x.moveTo(-R * u, -R); x.lineTo(-R * u + 2 * R * u * q, -R + 2 * R * q); x.stroke(); } }
      else if (f.cls === 'ar') { const q = p * p * 0.5 + p * 0.5, ax = f.a.x + (bx - f.a.x) * q, ay = f.a.y + (by - f.a.y) * q, t = Math.atan2(by - f.a.y, bx - f.a.x); x.translate(ax, ay); x.rotate(t); x.fillStyle = C[0]; x.fillRect(-54 * f.k, -1.5, 50 * f.k, 3); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(9, 0); x.lineTo(-6, -6); x.lineTo(-6, 6); x.fill(); }
      else if (f.cls === 'me') { const ax = f.a.x + (bx - f.a.x) * p, ay = f.a.y + (by - f.a.y) * p - Math.sin(p * 3.14) * 36; x.fillStyle = '#15232A'; x.beginPath(); x.arc(ax, ay, 9 * f.k, 0, 6.3); x.fill(); x.fillStyle = C[0]; x.beginPath(); x.arc(ax - 2, ay - 2, 5 * f.k, 0, 6.3); x.fill(); }
      else { x.translate(bx, by); x.rotate(p * 1.6 + f.r); x.globalAlpha = 1 - p * p; const n = f.cls === 'wi' ? 6 : 4, r0 = R * (0.3 + p * 0.8); x.fillStyle = C[0]; for (let i = 0; i < n; i++) { x.rotate(6.283 / n); x.beginPath(); x.moveTo(r0 * 0.4, 0); x.lineTo(r0, -6 * f.k * (1 - p)); x.lineTo(r0 + 13, 0); x.lineTo(r0, 6 * f.k * (1 - p)); x.fill(); } }
      x.restore();
    } fx.length = j;
  };
  const ring = (e, c, a, b, d = 0.35) => fx.push({ ring: 1, t: 0, d, b: e, c, R0: a, R1: b });
  /* 数字は紋章の上へ、状態の名は紋章の中ほどへ積む。同じ瞬間の状態名は2つまで（残りは札と記録に出る） */
  const pop = (e, str, st, dy = 0) => {
    const tag = st === 'good' || st === 'bad', n = pops.filter(p => p.e === e && p.t < 0.3 && p.tag === tag).length; if (tag && n > 1) return; const step = st === 'crit' || st === 'brk' ? 27 : 19;
    pops.push({ e, str, st, tag, t: 0, d: st === 'crit' || st === 'brk' ? 0.85 : 0.68, x: e.x + (tag || !n ? 0 : n % 2 ? 13 : -13), y: tag ? e.y + e.s * 0.18 - n * 17 + dy * 0.3 : e.y - e.s * 0.34 - Math.min(n, 5) * step }); if (pops.length > 28) pops.shift();
  };

  /* ---------- 1枚描く ---------- */
  const draw = dt => {
    const d = DPR(); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H);
    for (const u of [...B.foes, ...B.allies]) {
      const e = ent(u); if (e.in < 1) e.in = Math.min(1, e.in + dt / 0.34); if (e.act > 0) e.act = Math.max(0, e.act - dt / 0.3); if (e.hurt > 0) e.hurt = Math.max(0, e.hurt - dt / 0.22);
      const tgt = clamp(e.goal == null ? u.hp / u.mhp : e.goal, 0, 1); e.hp += (tgt - e.hp) * Math.min(1, dt * 22); if (e.trT > 0) e.trT -= dt; else e.tr += (Math.max(e.hp, tgt) - e.tr) * Math.min(1, dt * 7); if (e.tr < e.hp) e.tr = e.hp; e.bk += ((e.bgoal == null ? 1 : e.bgoal) - e.bk) * Math.min(1, dt * 14);
      if (e.gone) { if (e.down < 1) e.down = Math.min(1, e.down + dt / 0.42); else if (u.side) continue; }
      const ea = 1 - Math.pow(1 - e.in, 3), dir = u.side ? 1 : -1, lung = Math.sin(e.act * 3.1416) * (u.side ? 26 : 24), idle = e.gone || u.st.sleep || u.st.freeze || e.broken ? 0 : Math.sin(now / 620 + e.x) * 1.6;
      e.ox = 0; e.oy = lung * dir + idle - (1 - ea) * 90 * dir * (u.side ? 1 : -1) * (u.side ? 1 : 0); const cx = e.x, cy = e.y + e.oy, spx = Math.round(e.s * d), im = S.sprite(u, spx), sc = 1 - Math.sin(e.hurt * 3.14) * 0.1;
      if (!e.gone) { x.globalAlpha = 0.28 * ea; x.fillStyle = '#0B171C'; x.beginPath(); x.ellipse(cx, e.y + e.s * 0.52, e.s * 0.4, e.s * 0.09, 0, 0, 6.3); x.fill(); }
      if (e.down > 0 && u.side) { const q = e.down; x.globalAlpha = 1 - q; for (const h of [0, 1]) { x.save(); x.translate(cx + (h ? 1 : -1) * q * 20, cy + q * q * 34); x.rotate((h ? 1 : -1) * q * 0.5); x.drawImage(im, h * spx / 2, 0, spx / 2, spx, h ? 0 : -e.s / 2, -e.s / 2, e.s / 2, e.s); x.restore(); } x.globalAlpha = 1; continue; }
      x.save(); x.globalAlpha = ea * (e.gone ? 1 - e.down * 0.66 : 1); x.translate(cx, cy); if (e.broken) x.rotate(0.2); if (e.gone) x.rotate(e.down * 0.35); x.scale(sc, 2 - sc); x.drawImage(im, -e.s / 2, -e.s / 2, e.s, e.s);
      if (e.broken) { x.strokeStyle = '#fff'; x.lineWidth = 2.4; x.lineJoin = 'round'; const q = e.s / 100; x.beginPath(); x.moveTo(-6 * q, -46 * q); x.lineTo(4 * q, -20 * q); x.lineTo(-10 * q, -2 * q); x.lineTo(8 * q, 18 * q); x.lineTo(-2 * q, 42 * q); x.moveTo(-10 * q, -2 * q); x.lineTo(-34 * q, 10 * q); x.moveTo(4 * q, -20 * q); x.lineTo(30 * q, -28 * q); x.stroke(); }
      if (u.st.shield && !e.gone) { x.strokeStyle = '#BFE6F5'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, e.s * 0.56, 0, 6.3); x.stroke(); }
      if (u.st.freeze) { x.fillStyle = 'rgba(180,228,245,.55)'; x.fillRect(-e.s / 2, -e.s / 2, e.s, e.s); } x.restore();
      if (u.side && !e.gone) {
        const w = e.w, lx = e.x - w / 2, ly = e.y + e.s * 0.5 + 7, p = plate(e), hh = u.rank >= 2 ? 10 : 7; x.globalAlpha = ea; x.drawImage(p, lx, ly, w, 50);
        const y = ly + 19; x.fillStyle = '#15232A'; x.fillRect(lx - 1, y - 1, w + 2, hh + 7); x.fillStyle = '#F4C9A0'; x.fillRect(lx, y, w * e.tr, hh); x.fillStyle = e.hp > 0.5 ? '#D9483B' : e.hp > 0.25 ? '#E07A2A' : '#F0B429'; x.fillRect(lx, y, w * e.hp, hh); x.fillStyle = e.broken ? '#8B979C' : '#F2F0DF'; x.fillRect(lx, y + hh + 1.5, w * (e.broken ? 1 : e.bk), 3.5); x.globalAlpha = 1;
      }
    }
    drawFx(dt); stepParts(dt);
    let j = 0; for (const p of pops) { p.t += dt; if (p.t >= p.d) continue; pops[j++] = p; const q = p.t / p.d, big = p.st === 'crit' || p.st === 'brk', k = big ? 1 + Math.max(0, 0.5 - q * 3.4) : 1 + Math.max(0, 0.22 - q * 2); x.globalAlpha = q > 0.72 ? (1 - q) / 0.28 : 1; drawText(x, p.str, p.st, p.x, p.y - (1 - Math.pow(1 - q, 3)) * 30, k); } pops.length = j; x.globalAlpha = 1;
    if (banner) { banner.t += dt; const q = banner.t / banner.d; if (q >= 1) banner = null; else { const i = Math.min(1, q * 5), o = q > 0.82 ? (q - 0.82) / 0.18 : 0, f = (1 - Math.pow(1 - i, 3)), s = banner.side ? -1 : 1, y = H * 0.63, xx = (1 - f) * -W * s + o * W * s; x.save(); x.translate(xx, 0); x.fillStyle = '#15232A'; x.beginPath(); x.moveTo(-20, y - 27); x.lineTo(W + 40, y - 35); x.lineTo(W + 20, y + 25); x.lineTo(-40, y + 33); x.fill(); x.fillStyle = ECOL[banner.el][2]; x.beginPath(); x.moveTo(-20, y - 23); x.lineTo(W + 40, y - 31); x.lineTo(W + 20, y + 21); x.lineTo(-40, y + 29); x.fill(); x.drawImage(banner.im, s > 0 ? 18 : W - 74, y - 28, 56, 56); x.drawImage(banner.tx, W / 2 - banner.tw / 2 + s * 16, y - 20, banner.tw, 40); x.restore(); } }
    if (waveBan) { waveBan.t += dt; const q = waveBan.t / 0.8; if (q >= 1) waveBan = null; else { x.globalAlpha = q < 0.15 ? q / 0.15 : q > 0.75 ? (1 - q) / 0.25 : 1; drawText(x, waveBan.s, 'word', W / 2, H * 0.6, 1.35); x.globalAlpha = 1; } }
  };
  const label = (str, px, c = '#fff') => { const d = DPR(), w = Math.min(S.measure(str, px, 800) + 16, W - 110), k = w / (S.measure(str, px, 800) + 16), cv2 = document.createElement('canvas'); cv2.width = Math.ceil(w * d); cv2.height = Math.ceil(40 * d); const p = cv2.getContext('2d'); p.scale(d * k, d); p.font = `800 ${px}px ${S.FONT}`; p.textBaseline = 'middle'; p.lineJoin = 'round'; p.lineWidth = 5; p.strokeStyle = '#15232A'; p.strokeText(str, 8, 21); p.fillStyle = c; p.fillText(str, 8, 21); return { cv: cv2, w }; };

  /* ---------- ログの組み立て。[文字, 種類]の並び ---------- */
  const nm = u => [u.name, u.side ? 'f' : 'a'];
  const who = (L, b) => { const s = L[0].side, team = (s ? b.foes : b.allies).filter(u => !u.dead).length; return L.length === 1 ? nm(L[0]) : L.length >= team && team > 1 ? [s ? '敵全体' : '味方全体', s ? 'f' : 'a'] : [L[0].name + ` 他${L.length - 1}体`, s ? 'f' : 'a']; };
  const compose = (ev, b) => {
    const out = []; let cur = null, sts = new Map(), heals = new Map(), push = null;
    const line = (...p) => out.push(p.filter(Boolean));
    const flushHit = () => { if (!cur || !cur.t.size) { if (cur && cur.head && !cur.said) { line(nm(cur.u), [' ' + cur.name, 's']); } cur = null; return; } const T = [...cur.t.keys()]; let v = 0, c = 0, m = 0, n = 0, wk = 0, rs = 0; for (const h of cur.t.values()) { v += h.v; c += h.c; m += h.m; n += h.n; if (h.er > 1) wk = 1; if (h.er < 1) rs = 1; } line(nm(cur.u), [' ' + cur.name, 's'], [' → ', 'm'], who(T, b), n ? [' ' + num(v), 'n'] : null, c ? [n > 1 ? ` 会心${c}` : ' 会心', 'c'] : null, wk ? [' 弱点', 'c'] : null, rs ? [' 効きにくい', 'm'] : null, m ? [n ? ` 回避${m}` : ' 回避された', 'm'] : null, T.length === 1 && T[0].side && T[0].hp > 0 && T[0].rank < 4 ? [` 残${Math.max(1, Math.round(T[0].hp / T[0].mhp * 100))}%`, 'm'] : null); cur.t.clear(); cur.said = 1; };
    const flushSt = () => { const by = new Map(); for (const { L, tx, k } of sts.values()) { const key = L.map(u => u.key).join(); const o = by.get(key) || { L, tx: [] }; o.tx.push([tx, k]); by.set(key, o); } for (const o of by.values()) line(who(o.L, b), ...o.tx.flatMap(([t, k]) => [[' ' + t, k > 0 ? 'g' : 'b']])); sts.clear(); for (const [w, L] of heals) { const v = L.reduce((a, h) => a + h[1], 0); line(who(L.map(h => h[0]), b), [w ? ` ${w} ` : ' 回復 ', 's'], ['+' + num(v), 'g'], L.length === 1 ? [` 残${Math.round(L[0][0].hp / L[0][0].mhp * 100)}%`, 'm'] : [' 合計', 'm']); } heals.clear(); if (push) { line(who(push.L, b), [push.v > 0 ? ` 行動が${Math.round(push.v)}%早まる` : ` 行動が${Math.round(-push.v)}%遅れる`, push.v > 0 ? 'g' : 'b']); push = null; } };
    for (const e of ev) switch (e.k) {
      case 'act': flushHit(); flushSt(); cur = { u: e.u, name: e.name, t: new Map(), head: 1 }; break;
      case 'dmg': case 'miss': {
        if (e.dot) { flushHit(); flushSt(); line(nm(e.t), [' ' + (e.dot === 'reflect' ? '反射' : S.ST[e.dot][0]), 'b'], [' ' + num(e.v), 'n'], e.t.rank < 4 ? [` 残${Math.max(0, Math.round(e.hp / e.t.mhp * 100))}%`, 'm'] : null); break; }
        if (!cur || cur.u !== e.u) { flushHit(); flushSt(); cur = { u: e.u, name: '追い打ち', t: new Map() }; } const h = cur.t.get(e.t) || { v: 0, c: 0, m: 0, n: 0, er: 1 }; if (e.k === 'miss') h.m++; else { h.v += e.v; h.n++; if (e.crit) h.c++; h.er = e.er; } cur.t.set(e.t, h); break;
      }
      case 'st': { const [n, kind] = S.ST[e.key], tx = n + (['taunt', 'immune', 'endure', 'sleep', 'freeze', 'silence'].includes(e.key) ? '' : e.v + '%'), k = e.key + e.v, o = sts.get(k); if (cur && cur.t.size) { const c = cur; flushHit(); cur = c; } if (o) { if (!o.L.includes(e.t)) o.L.push(e.t); } else sts.set(k, { L: [e.t], tx, k: kind }); break; }
      case 'resist': flushHit(); line(nm(e.t), [` ${S.ST[e.key][0]}を防いだ`, 'm']); break;
      case 'heal': { const w = e.why || ''; const L = heals.get(w) || []; L.push([e.t, e.v]); heals.set(w, L); break; }
      case 'push': if (push && Math.sign(push.v) === Math.sign(e.v)) push.L.includes(e.t) || push.L.push(e.t); else { if (push) flushSt(); push = { L: [e.t], v: e.v }; } break;
      case 'break': flushHit(); line(nm(e.t), [' BREAK', 'c'], [' 動きが止まり、受けるダメージ1.6倍', 'm']); break;
      case 'down': flushHit(); line(nm(e.t), e.t.side ? [' を倒した', 'g'] : [' が倒れた', 'b']); break;
      case 'recover': line(nm(e.u), [' BREAKから立て直した', 'm']); break;
      case 'skip': line(nm(e.u), [{ sleep: ' 眠っていて動けない', freeze: ' 凍って動けない', para: ' しびれて動けない' }[e.why], 'b']); break;
      case 'strip': flushHit(); line(nm(e.t), [' ' + e.keys.map(k => S.ST[k][0]).join(' ') + (e.good ? ' が治った' : ' を消された'), e.good ? 'g' : 'b']); break;
      case 'revive': flushHit(); line(nm(e.t), [' が起き上がった', 'g'], [` 残${Math.round(e.hp / e.t.mhp * 100)}%`, 'm']); break;
      case 'note': flushHit(); line(nm(e.u), [e.key === 'endure' ? ' 根性で踏みとどまった' : ' 様子が変わった', 'c']); break;
      case 'wave': flushHit(); flushSt(); line([e.of > 1 ? `${e.n + 1}/${e.of}戦目 ` : '', 'm'], [e.foes.map(f => f.name).join(' '), 'f'], [' が現れた', 'm']); break;
    }
    flushHit(); flushSt(); return out;
  };

  /* ---------- 時間割 ---------- */
  const at = (t, f) => tl.push([t, f]);
  const play = ev => {
    let t = now; const log = compose(ev, B), base = t; let hits = 0, lastT = null, acted = false, extra = 0;
    for (const e of ev) switch (e.k) {
      case 'wave': at(t, () => { for (const k of [...ents.keys()]) if (k.side && !e.foes.includes(k)) ents.delete(k); place(); for (const f of e.foes) { const q = ent(f); q.in = 0; q.hp = q.tr = 1; } if (e.of > 1) waveBan = { t: 0, s: e.n + 1 === e.of ? '最終戦' : `${e.n + 1}戦目` }; hooks.wave && hooks.wave(e); }); t += e.n ? 620 : 520; break;
      case 'act': { acted = true; const u = e.u; at(t, () => { const q = ent(u); q.act = 1; hooks.act && hooks.act(u); if (!e.basic) S.sfx(e.ult ? 'ult' : 'skill', u.el); if (e.ult) { const l = label(e.name, 25); banner = { t: 0, d: 0.74, el: u.el, side: u.side, im: S.sprite(u, Math.round(56 * DPR())), tx: l.cv, tw: l.w }; } }); if (e.ult) t += 330; const tt = t, ult = e.ult; at(t, () => { cur = { u, ult }; }); t = tt + 95; lastT = t; hits = 0; break; }
      case 'dmg': { if (e.dot) { at(t, () => hit(e)); t += 70; break; } if (e.x !== hits) { hits = e.x; t += 58; } const tt = t; at(tt - 70, () => { if (e.u) swing(ent(e.u), ent(e.t), e.u.cls, e.u.el, cur && cur.ult && cur.u === e.u); }); at(tt + 70, () => hit(e)); extra = 90; break; }
      case 'miss': at(t + 60, () => { pop(ent(e.t), '回避', 'bad'); }); break;
      case 'heal': at(t + 60, () => { const q = ent(e.t); q.goal = e.hp / e.t.mhp; pop(q, '+' + num(e.v), 'heal'); ring(q, '#A8F0A0', 14, q.s * 0.7); hooks.row && hooks.row(e.t, e.hp); S.sfx('heal'); }); extra = 60; break;
      case 'st': case 'off': case 'strip': case 'resist': at(t + 80, () => { const q = ent(e.t || e.u); if (e.k === 'st') { const T = S.ST[e.key]; pop(q, T[0], T[1] > 0 ? 'good' : 'bad', 18); if (T[1] > 0 && !q.u.side) ring(q, '#FFE9A8', 20, q.s * 0.62, 0.28); } hooks.st && hooks.st(e.t || e.u); }); break;
      case 'break': at(t + 110, () => { const q = ent(e.t); q.broken = true; pop(q, 'BREAK', 'brk', -8); ring(q, '#fff', 20, q.s, 0.4); burst(q.x, q.y, 'none', 16, 190); S.sfx('break'); hooks.st && hooks.st(e.t); }); t += 120; break;
      case 'recover': at(t, () => { const q = ent(e.u); q.broken = false; q.bgoal = 1; hooks.st && hooks.st(e.u); }); break;
      case 'down': at(t + 120, () => { const q = ent(e.t); q.gone = true; q.goal = 0; q.broken = false; burst(q.x, q.y, e.t.el, 14, 150); S.sfx('down'); hooks.row && hooks.row(e.t, 0); }); extra = 150; break;
      case 'revive': at(t + 60, () => { const q = ent(e.t); q.gone = false; q.down = 0; q.goal = e.hp / e.t.mhp; ring(q, '#FFE9A8', 10, q.s, 0.5); S.sfx('heal'); hooks.row && hooks.row(e.t, e.hp); }); t += 120; break;
      case 'skip': at(t, () => pop(ent(e.u), S.ST[e.why][0], 'bad')); t += 160; break;
      case 'gauge': at(base, () => hooks.gauge && hooks.gauge(e.v)); break;
      case 'end': at(t + 420, () => { done = true; }); t += 440; break;
    }
    t += extra + (acted ? 185 : 30); log.forEach((l, i) => at(base + 30 + i * Math.min(80, (t - base) / (log.length + 1)), () => hooks.log && hooks.log(l)));
    tl.sort((a, b) => a[0] - b[0]); endAt = t;
  };
  let cur = null;
  const hit = e => { const q = ent(e.t); q.goal = e.hp / e.t.mhp; q.trT = 0.22; if (e.t.side) q.bgoal = e.brk; q.hurt = 1; pop(q, num(e.v), e.dot ? 'dot' : e.crit ? 'crit' : e.t.side ? 'hit' : 'hurt'); if (!e.dot) { burst(q.x, q.y, e.u ? e.u.el : 'none', e.crit ? 10 : 5, e.crit ? 170 : 110); S.sfx(e.crit ? 'crit' : 'hit', e.u && e.u.el); } hooks.row && hooks.row(e.t, e.hp); };

  /* ---------- 回す。60枚/秒を上限にし、隠れている間は止める ---------- */
  const loop = ts => {
    if (!running) return; raf = requestAnimationFrame(loop); const el = ts - last; if (el < 14.5) return; last = ts; const dt = Math.min(0.05, el / 1000); if (paused) return; now += dt * 1000;
    while (tl.length && tl[0][0] <= now) { const f = tl.shift()[1]; f(); if (!running) return; }
    draw(dt); if (!tl.length && now >= endAt) { if (done) { const cb = hooks.end; running = false; draw(0); cb && cb(B.over); return; } play(B.next()); }
  };
  const start = (b, h) => { stop(); B = b; hooks = h; ents = new Map(); fx = []; parts = []; pops = []; tl = []; banner = waveBan = null; done = false; now = 0; endAt = 0; place(); play(b.take()); running = true; last = performance.now(); raf = requestAnimationFrame(loop); };
  const stop = () => { running = false; cancelAnimationFrame(raf); tl = []; if (x) { x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, cv.width, cv.height); } B = null; };
  /* 止める理由を別々に覚え、全部なくなったら動かす */
  const why = new Set(), pause = (k, v) => { why[v ? 'add' : 'delete'](k); paused = why.size > 0; if (!paused) last = performance.now(); };
  /* 戦闘以外の短い演出（召喚・加入）。f(描画面, 経過秒, W, H)がtrueを返すと終わる */
  const show = (f, end) => { stop(); running = true; last = performance.now(); let t = 0; const L = ts => { if (!running) return; raf = requestAnimationFrame(L); const el = ts - last; if (el < 14.5) return; last = ts; if (paused) return; const dt = Math.min(0.05, el / 1000); t += dt; const d = DPR(); x.setTransform(d, 0, 0, d, 0, 0); x.clearRect(0, 0, W, H); const fin = f(x, t, W, H); stepParts(dt); if (fin) { running = false; cancelAnimationFrame(raf); end && end(); } }; raf = requestAnimationFrame(L); };
  S.stage = { mount, size, start, stop, pause, show, burst, compose, drawText, label, get live() { return running; }, ECOL };
})();
