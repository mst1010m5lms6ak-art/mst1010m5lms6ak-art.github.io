'use strict';
/* 冒険者のドット絵。見た目の設定(look)と姿勢(pose)と向きから1枚を組み立てる */
(() => {
  const W = 48, H = 48, GY = 45, CX = 25;
  const D = Math.PI / 180;
  /* 姿勢: b上下 ln前傾 F手前の足[前後,上げ] K奥の足 fa手前の腕 ba奥の腕 wa武器の角度 c屈み z目を閉じる */
  const POSES = {
    idle: { b: 0, ln: 0, F: [2, 0], K: [-2, 0], fa: 18, ba: 34, wa: 28 },
    idle2: { b: 1, ln: 0, F: [2, 0], K: [-2, 0], fa: 22, ba: 30, wa: 32 },
    walk1: { b: 0, ln: 1, F: [4, 0], K: [-4, 1], fa: -26, ba: 34, wa: 10 },
    walk2: { b: 1, ln: 1, F: [0, 0], K: [0, 2], fa: 6, ba: 8, wa: 18 },
    walk3: { b: 0, ln: 1, F: [-4, 1], K: [4, 0], fa: 34, ba: -26, wa: 34 },
    walk4: { b: 1, ln: 1, F: [0, 2], K: [0, 0], fa: 6, ba: 8, wa: 18 },
    ready: { b: 1, ln: -2, F: [3, 0], K: [-4, 0], fa: -128, ba: 50, wa: -48 },
    swing: { b: 2, ln: 4, F: [6, 0], K: [-5, 0], fa: 74, ba: -30, wa: 118 },
    cast: { b: 0, ln: 0, F: [2, 0], K: [-2, 0], fa: 122, ba: 112, wa: 8 },
    hurt: { b: 1, ln: -3, F: [3, 0], K: [-3, 0], fa: 44, ba: 56, wa: 70, z: 1 },
    down: { b: 9, ln: 2, F: [4, 0], K: [-5, 0], fa: 30, ba: 20, wa: 96, z: 1, c: 1 },
    win: { b: 0, ln: 0, F: [2, 0], K: [-2, 0], fa: 158, ba: 20, wa: 6 }
  };
  const VIEW = { S: 'S', F: 'F', B: 'B' };

  function weapon(P, L, hx, hy, wa, view) {
    const t = L.weapon, c = L.wc || '#c9d2d8', a = wa * D, dx = -Math.sin(a), dy = -Math.cos(a), nx = -dy, ny = dx;
    const at = (d, s = 0) => [hx + dx * d + nx * s, hy + dy * d + ny * s];
    const go = (d1, d2, r1, r2, col, o) => { const p = at(d1), q = at(d2); P.cap(p[0], p[1], q[0], q[1], r1, r2, col, o); };
    if (t === 'sword') { go(3, 17, 1.7, 1.1, c); go(-2.5, 1, .9, .9, '#6b4128'); const p = at(2, -3), q = at(2, 3); P.cap(p[0], p[1], q[0], q[1], .9, .9, L.trim || '#c98f2e'); }
    else if (t === 'axe') { go(-5, 15, .9, .9, '#7a4a2c'); const p = at(13, 3.2); P.ell(p[0], p[1], 4.4, 4.4, c); const q = at(13, 5.6); P.ell(q[0], q[1], 2.6, 3.6, c, { up: .35 }); }
    else if (t === 'dagger') { go(1, 9, 1.4, .7, c); go(-2, 1, .9, .9, '#3d2a30'); }
    else if (t === 'bow') {
      const s = view === 'S' ? -1 : -1; P.part++;
      for (let k = -9; k <= 9; k++) { const x = hx + s * (3.4 - Math.abs(k) * Math.abs(k) * .052), y = hy + k; P.px(x, y, c, k < -3 ? 3 : k < 4 ? 2 : 1); P.px(x + 1, y, c, 1); }
      for (let k = -8; k <= 8; k++) P.px(hx + 1.6, hy + k, '#d8d3c0', 2);
    }
    else if (t === 'gun') { go(-3, 9, 1.9, 1.5, c); go(9, 12, 1.1, 1.1, '#3a3f4a'); const p = at(-2, 2); P.cap(hx, hy, p[0], p[1] + 2, 1.2, 1.1, '#6b4128'); const g = at(4, -1.6); P.glow(() => P.px(g[0], g[1], L.glow || '#7fe0c8', 3)); }
    else if (t === 'staff') { go(-8, 13, .9, .9, '#7d5836'); const p = at(15); P.ring(p[0], p[1], 3.2, L.trim || '#c98f2e', 2, 1.3); P.glow(() => P.ell(p[0], p[1], 1.7, 1.7, L.glow || c)); }
    else if (t === 'mace') { go(-3, 9, .9, .9, '#6b4128'); const p = at(11); P.ell(p[0], p[1], 3.1, 3.1, c); const q = at(14.4); P.ell(q[0], q[1], 1.1, 1.1, L.trim || '#c98f2e'); }
    else if (t === 'lantern') { go(-1, 7, .8, .8, '#7d5836'); const p = at(7); P.line(p[0], p[1], p[0], p[1] + 3, '#7d5836', 1); P.glow(() => P.ell(p[0], p[1] + 5.5, 2.4, 2.8, L.glow || '#f3b64a')); P.rect(p[0] - 2, p[1] + 2.4, 4, 1, L.trim || '#7a3a2a', 1); }
  }

  function hair(P, L, x, y, v) {
    const c = L.hair, s = L.hs; if (!c || s === 'none') return;
    const back = v === 'B';
    if (s === 'bald') return;
    /* 頭頂。つむじから房の筋を流し、光の当たる所だけを明るくする */
    const r = ramp(c), S = v === 'S', cx = x + (S ? 1 : 0), cy = y - 2, pt = (px, py, i) => P.set(px, py, r[i], r[0]); P.part++;
    const tone = (nx, ny) => { const a = Math.atan2(nx + .12, ny + 1.5), k = Math.floor(a * 9 + 20), g = ny + nx * nx * .5; if (nx > .72 || ny > .74) return 1; if (g > -.62 && g < -.3 && nx < .34 && k % 3) return 3; if (g > -.12 && k % 3 === 0) return 1; return 2; };
    const by = back ? 7.4 : 5.8; for (let py = Math.floor(cy - 6.4); py <= cy + by + 1; py++) for (let px = Math.floor(cx - 8); px <= cx + 8; px++) { const nx = (px + .5 - cx) / 7.4, dy = py + .5 - cy, ny = dy / (dy < 0 ? 6 : by + .6); if (nx * nx + ny * ny > 1) continue; if (!back && !(py < y - 2.6 || (S ? px > x + 2.4 - (py > y + 1 ? 0 : 1) : Math.abs(px + .5 - x) > 5.2))) continue; pt(px, py, tone(nx, ny)); }
    if (!back) {
      /* 前髪の房 [左端, 右端, 先端x, 先端y] */
      const LK = { spiky: [[-6.6, -3.2, -6.4, 2.4], [-4, -.6, -3, 1], [-1.4, 2, -.4, .2], [1.2, 4.4, 2.6, .8], [3.6, 6.4, 6, 1.6]], part: [[-6.6, -3, -6.8, 3.4], [-4.4, .4, -4.4, .8], [-1.2, 3, 1.6, -1.2], [1.4, 6.4, 5.8, 1.6]], tail: [[-6.6, -3.4, -6.4, 2], [-4.2, .6, -3.4, -.2], [-.6, 6.4, 5.4, .4]], bun: [[-6.6, -2, -6.2, .8], [-2.6, 2.6, 0, -1.6], [2, 6.4, 5.8, .8]] }[s] || [[-6.6, -3.4, -6.4, 2.6], [-4, -1, -2.8, .4], [-1.6, 1.6, .2, .8], [1, 4, 2.6, .4], [3.4, 6.4, 6, 2]], o = S ? -1 : 0;
      P.part++; for (const [a, b, tx, ty] of LK) { const y0 = y - 3.6, y1 = y + ty * .8 - .9; for (let py = Math.floor(y0); py < y1; py++) { const k = (py + .5 - y0) / (y1 - y0 + .4), xa = G.lerp(a, tx - .4, k), xb = G.lerp(b, tx + .5, k); for (let px = Math.round(x + o + xa); px < x + o + xb; px++) pt(px, py, px + 1 >= x + o + xb ? 1 : k > .7 ? 1 : px <= x + o + xa + 1 && k < .5 ? 3 : 2); } }
    }
    if (s === 'spiky') for (const [ax, ay, bx, by] of [[4, -6, 9, -10], [6, -3, 11, -5], [0, -7, 1, -12], [6, 0, 10, 1]]) { const m = v === 'S' ? 1 : (ax % 4 ? 1 : -1); P.cap(x + ax * m, y + ay, x + bx * m, y + by, 2, .5, c); if (v !== 'S') P.cap(x - ax * m, y + ay, x - bx * m, y + by, 2, .5, c); }
    if (s === 'long') { if (v === 'S') P.poly([[x + 2, y - 3], [x + 8, y - 2], [x + 9, y + 10], [x + 6, y + 14], [x + 3, y + 8]], c); else if (back) P.poly([[x - 7, y - 1], [x + 7, y - 1], [x + 7.4, y + 11], [x, y + 14], [x - 7.4, y + 11]], c); else { P.cap(x - 6.6, y, x - 7, y + 8, 1.7, 1.1, c); P.cap(x + 6.6, y, x + 7, y + 8, 1.7, 1.1, c); } }
    if (s === 'bob') { if (v === 'S') P.ell(x + 5, y + 1.6, 3.6, 5, c); else if (back) P.ell(x, y + 2, 7.6, 5.4, c); else { P.ell(x - 6.4, y + 1.6, 1.9, 4.4, c); P.ell(x + 6.4, y + 1.6, 1.9, 4.4, c); } }
    if (s === 'tail') { const t = v === 'S' ? 7 : back ? 0 : 7; P.ell(x + t, y - 2, 2.2, 2.2, L.trim || '#b5472f'); P.cap(x + t + (back ? 0 : 1), y - 1, x + t + (back ? 1 : 3), y + 9, 2.7, .8, c); }
    if (s === 'bun') { P.ell(x + (v === 'S' ? 4 : 0), y - 8, 3.4, 3, c); }
    if (s === 'twin') { if (v === 'S') P.cap(x + 6, y - 2, x + 9, y + 9, 2.4, 1, c); else { P.cap(x - 7, y - 2, x - 9.5, y + 8, 2.3, 1, c); P.cap(x + 7, y - 2, x + 9.5, y + 8, 2.3, 1, c); } }
  }

  function hat(P, L, x, y, v) {
    const c = L.hc || L.top, t = L.trim || '#c98f2e';
    switch (L.hat) {
      case 'helm': P.ell(x + (v === 'S' ? .6 : 0), y - 2.4, 7.4, 6.2, c, { clip: (px, py) => py < y - 1 || (v === 'S' ? px > x + 2.4 : v === 'B' || Math.abs(px + .5 - x) > 4.6) }); P.cap(x - 6, y - 2, x + 6, y - 2, .9, .9, t); if (v !== 'B') P.cap(x - (v === 'S' ? 3 : 0), y - 3, x - (v === 'S' ? 3.4 : 0), y + 1, .8, .6, t); P.cap(x + 1, y - 8, x + (v === 'S' ? 9 : 3), y - 7, 1.8, .7, L.plume || '#b83a2c'); break;
      case 'hood': P.ell(x + 1, y - 1, 8, 7.6, c, { clip: (px, py) => v === 'B' || py < y - 3.4 || (v === 'S' ? px > x + 1.6 : Math.abs(px + .5 - x) > 4.8) }); P.cap(x + (v === 'S' ? 6 : 0), y - 6, x + (v === 'S' ? 10 : 1), y - 8, 2.4, .5, c); break;
      case 'mush': P.ell(x + (v === 'S' ? .5 : 0), y - 4.6, 10.4, 6.8, c, { clip: (px, py) => py < y - 2 }); for (const [a, b, r] of [[-5, -6, 1.6], [1, -9, 1.9], [6, -5.4, 1.5], [-1, -4.4, 1.1]]) P.ell(x + a, y + b, r, r * .8, L.spot || '#f1e6cf'); break;
      case 'wide': P.ell(x, y - 3.4, 11, 2.3, c); P.poly([[x - 5, y - 4], [x - 1, y - 13], [x + 4, y - 11], [x + 6, y - 4]], c); P.cap(x - 5, y - 4.8, x + 5.4, y - 4.8, .9, .9, t); break;
      case 'cap': P.ell(x + .5, y - 3.6, 7.2, 5, c, { clip: (px, py) => py < y - 2 }); if (v !== 'B') P.cap(x - 7, y - 2.6, x - (v === 'S' ? 2 : -7), y - 2.6, 1, 1, c, { up: -.3 }); P.ell(x, y - 8.4, 1, .9, t); break;
      case 'crown': P.poly([[x - 5.6, y - 4], [x - 6.4, y - 10], [x - 3, y - 7], [x, y - 11], [x + 3, y - 7], [x + 6.4, y - 10], [x + 5.6, y - 4]], t); P.glow(() => P.px(x, y - 6, L.glow || '#d8432b', 3)); break;
      case 'band': P.cap(x - 6.4, y - 2.8, x + 6.6, y - 2.8, 1, 1, t); if (v !== 'F') P.cap(x + (v === 'S' ? 7 : 1), y - 2, x + (v === 'S' ? 11 : 3), y + 3, 1, .5, t); break;
      case 'goggle': P.cap(x - 6.4, y - 3.6, x + 6.8, y - 3.6, .9, .9, '#4a3328'); if (v !== 'B') { P.ell(x - 3.4, y - 3.8, 2.2, 2, t); P.glow(() => P.ell(x - 3.4, y - 3.8, 1.2, 1.1, L.glow || '#8fd6c4')); if (v === 'F') { P.ell(x + 3.4, y - 3.8, 2.2, 2, t); P.glow(() => P.ell(x + 3.4, y - 3.8, 1.2, 1.1, L.glow || '#8fd6c4')); } } break;
      case 'kasa': P.poly([[x - 11, y - 1.6], [x, y - 10], [x + 11, y - 1.6]], c, { shade: 'v' }); P.ell(x, y - 1.8, 10.6, 1.2, c, { up: -.5 }); break;
      case 'cone': P.poly([[x - 5.6, y - 4], [x + 2, y - 16], [x + 5.8, y - 4]], c); P.ell(x + 2, y - 15.6, 1.8, 1.8, t); break;
    }
  }

  function head(P, L, x, y, v, z) {
    const sk = L.skin;
    if (L.kind === 'robot') {
      P.poly([[x - 7, y - 6], [x + 6.5, y - 6.6], [x + 7, y + 4], [x + 3, y + 6], [x - 5, y + 6], [x - 7.4, y + 3]], sk, { shade: 'cyl' });
      P.rect(x - 7, y - 7.4, 13, 2, L.top, 3);
      if (v === 'B') { P.rect(x - 3, y - 2, 6, 5, L.top, 1); P.rect(x - 2, y - 1, 1, 3, sk, 3); P.rect(x + 1, y - 1, 1, 3, sk, 3); }
      else {
        const fx = v === 'S' ? x - 7 : x - 5.4, fw = v === 'S' ? 9 : 11;
        P.rect(fx, y - 3, fw, 6, '#20262c', 1);
        P.glow(() => { const e = L.eye || '#f0a63a'; if (z) { P.rect(fx + 1, y, 2, 1, e, 2); P.rect(fx + fw - 3, y, 2, 1, e, 2); } else { P.rect(fx + 1, y - 2, 2, 3, e, 3); P.rect(fx + fw - 3, y - 2, 2, 3, e, 3); } });
      }
      P.ell(x + (v === 'S' ? 4.6 : 7), y, 1.9, 2.3, L.trim); if (v !== 'S') P.ell(x - 7, y, 1.9, 2.3, L.trim);
      P.line(x + 3, y - 8, x + 4, y - 12, '#59626b', 2); P.glow(() => P.ell(x + 4, y - 12.4, 1.4, 1.4, L.glow || '#e0573a'));
      return;
    }
    /* 奥の耳 */
    if (L.ears === 'beast') { const e = L.ec || L.hair || sk; if (v === 'S') P.poly([[x - 5, y - 4], [x - 5.4, y - 11.6], [x - 1, y - 6.4]], e, { shade: 1 }); }
    { const r = ramp(sk), S = v === 'S'; P.part++; for (let py = Math.floor(y - 7); py <= y + 7; py++) for (let px = Math.floor(x - 8); px <= x + 7; px++) { const dy = (py + .5 - y) / 6.3, w = dy > .2 ? 6.7 - (dy - .2) * 2.6 : 6.7, c = x - (S && dy > 0 ? .7 : 0), nx = (px + .5 - c) / w; if (nx * nx + dy * dy > 1) continue; P.set(px, py, r[nx > .66 || dy > .8 ? 1 : nx < -.3 && dy > .05 && dy < .55 ? 3 : 2], r[0]); } }
    if (L.muzzle && v !== 'B') { P.ell(x - (v === 'S' ? 5.4 : 0), y + 2.8, 3, 2.3, L.muzzle); }
    if (v !== 'B') {
      if (L.beard) { P.ell(x - (v === 'S' ? 2.6 : 0), y + 5, 4.6, 3.6, L.beard, { clip: (px, py) => py > y + 2.2 }); }
      if (L.mark) { const e1 = v === 'S' ? x - 5 : x - 4, e2 = v === 'S' ? x - .2 : x + 2; P.px(e1 - (v === 'S' ? 0 : 1), y + 2.6, L.mark, 2); if (v !== 'S') P.px(e2 + 2, y + 2.6, L.mark, 2); }
      if (L.mask) P.poly([[x - 7, y + 1.6], [x + 5, y + 1.6], [x + 4, y + 7], [x - 4, y + 7]], L.mask);
    }
    if (L.ears === 'elf') { const s = v === 'S' ? [[3.4, 11]] : [[6, 12.4], [-6, -12.4]]; for (const [a, b] of s) P.poly([[x + a, y - 1.6], [x + b, y - 4], [x + a, y + 2.4]], sk, { shade: v === 'S' ? 3 : 2 }); }
    hair(P, L, x, y, v);
    if (v !== 'B' && L.hs !== 'bald' && L.hs !== 'none') { const r = ramp(sk), hr = ramp(L.hair), same = (a, b, q) => { const j = ((b | 0) * P.w + (a | 0)) * 4; return P.d[j] === q[0] && P.d[j + 1] === q[1] && P.d[j + 2] === q[2]; }; for (let px = Math.round(x - 7); px < x + 6; px++) for (let py = Math.round(y - 5); py < y + 3; py++) if ((same(px, py, r[2]) || same(px, py, r[3])) && hr.some(q => same(px, py - 1, q))) { P.part--; P.set(px, py, r[1], r[0]); P.part++; break; } }
    if (v !== 'B') {
      /* 目: 上まつげ、瞳、白目の縦3段 */
      const dark = L.eye || '#3a2430', e1 = v === 'S' ? x - 5 : x - 4, e2 = v === 'S' ? x - .2 : x + 2; P.part++;
      for (const [ex, m] of [[e1, v === 'S' ? 0 : 1], [e2, 0]]) {
        if (z) { P.px(ex, y + 1, dark, 1); P.px(ex + 1, y + 1, dark, 1); continue; }
        P.px(ex, y - 1, dark, 0); P.px(ex + 1, y - 1, dark, 0); P.px(ex + m, y, dark, 0); P.px(ex + 1 - m, y, '#f7f3ea', 2); P.px(ex + m, y + 1, dark, 2); P.px(ex + 1 - m, y + 1, '#d8cfc6', 2);
      }
    }
    if (L.ears === 'beast') { const e = L.ec || L.hair || sk; const s = v === 'S' ? [[1, 6, 4.6, -12.6]] : [[1.4, 7, 6.6, -12], [-1.4, -7, -6.6, -12]]; for (const [a, b, tx, ty] of s) { P.poly([[x + a, y - 5.4], [x + tx, y + ty], [x + b, y - 2.6]], e); if (v !== 'B') P.poly([[x + a + (b - a) * .32, y - 5.8], [x + tx * .92, y + ty + 3], [x + a + (b - a) * .72, y - 4.6]], L.earIn || '#d99a86', { shade: 2 }); } }
    if (L.ears === 'fin') { const s = v === 'S' ? [1] : [1, -1]; for (const k of s) { P.poly([[x + 5 * k, y - 3], [x + 12 * k, y - 6], [x + 10 * k, y - 1], [x + 12 * k, y + 3], [x + 5 * k, y + 2]], L.ec || L.top, { shade: 'v' }); } }
    hat(P, L, x, y, v);
    if (L.horn) { const c = L.horn, m = v === 'S' ? [[2, -5, 9, -9, 11, -13], [-4, -5, -6, -9, -5, -12]] : [[4, -5, 9, -8, 10, -13], [-4, -5, -9, -8, -10, -13]]; for (const [a, b, d, e, f, g] of m) { P.cap(x + a, y + b, x + d, y + e, 1.9, 1.4, c); P.cap(x + d, y + e, x + f, y + g, 1.4, .5, c); } }
    if (L.antler) for (const k of v === 'S' ? [1] : [1, -1]) { P.cap(x + 3 * k, y - 5, x + 6 * k, y - 13, 1, .7, L.antler); P.cap(x + 5 * k, y - 9, x + 9 * k, y - 11, .9, .5, L.antler); }
  }
  const ramp = G.ramp;

  function body(P, L, q, v, ln) {
    const cx = CX - ln * .5, top = 26 + q.b, hip = GY - 9 + (q.c ? 6 : 0) + Math.min(q.b, 2) * .4, w = L.build || 0;
    const o = L.outfit, main = L.top, sub = L.top2 || L.top, leg = L.leg || '#4b4350', boot = L.boot || '#53382c', trim = L.trim || '#c98f2e';
    const sw = 5.2 + w, ww = 4 + w * .8;
    /* 足 */
    const lgs = v === 'S' ? [[2, q.K, 1], [-1, q.F, 0]] : [[2.6 + w * .4, q.K, 0], [-2.6 - w * .4, q.F, 0]];
    for (const [hx, f, far] of lgs) {
      const fx = v === 'S' ? cx + hx - f[0] : cx + hx + (v === 'S' ? 0 : 0), fy = GY - 1 - f[1] - (v !== 'S' ? Math.max(0, f[0] * .35) : 0);
      const c = far ? { up: -.45 } : null;
      if (L.kind === 'robot') { P.cap(cx + hx, hip, fx, fy - 2, 1.6, 1.6, '#5d6670', c); P.ell(fx - (v === 'S' ? .8 : 0), fy - 1.2, 3.4, 2.4, L.boot || main, c); }
      else { P.cap(cx + hx, hip, fx, fy - 1.5, 2.3 + w * .2, 1.9, leg, c); P.cap(fx, fy - 4, fx, fy - 1.4, 2, 2, boot, c); P.ell(fx - (v === 'S' ? 1.3 : 0), fy - .7, 2.9, 1.7, boot, c); }
    }
    /* 胴 */
    const T = [[cx - sw, top], [cx + sw, top], [cx + ww, hip + 1], [cx - ww, hip + 1]];
    if (o === 'robe') {
      const hem = q.c ? GY - 1 : GY - 3; P.poly([[cx - sw + .6, top], [cx + sw - .6, top], [cx + 5 + w, hip - 1], [cx + 8 + w, hem], [cx - 7.4 - w, hem], [cx - 4.4 - w, hip - 1]], main);
      P.cap(cx - 7 - w, hem - .6, cx + 7.4 + w, hem - .6, .9, .9, trim); P.cap(cx - 4.6, hip - 2.4, cx + 4.8, hip - 2.4, 1, 1, sub); if (v !== 'B') { P.poly([[cx - 3.4, top], [cx + 1.6, top], [cx - 1, top + 5]], sub, { shade: 'v' }); P.cap(cx - (v === 'S' ? 1.6 : 0), hip, cx - (v === 'S' ? 2.4 : 0), hem - 2, 1.2, 1.5, sub); }
    } else if (o === 'armor') {
      P.poly(T, sub); P.poly([[cx - sw, top], [cx + sw, top], [cx + ww + .6, top + 6], [cx, top + 8], [cx - ww - .6, top + 6]], main); P.cap(cx - ww - .5, hip - .5, cx + ww + .5, hip - .5, 1.2, 1.2, trim);
      P.poly([[cx - ww - 1.4, hip], [cx - .6, hip], [cx - 1.4, hip + 4.6], [cx - ww - 2.2, hip + 3.6]], main, { shade: 'v' }); P.poly([[cx + .6, hip], [cx + ww + 1.4, hip], [cx + ww + 2.2, hip + 3.6], [cx + 1.4, hip + 4.6]], main, { shade: 'v' });
      if (v !== 'B') { const ex = cx - (v === 'S' ? 1.6 : 0); P.px(ex, top + 3, trim, 3); P.px(ex, top + 4, trim, 2); P.px(ex - 1, top + 3, trim, 2); P.px(ex + 1, top + 3, trim, 2); }
    } else if (o === 'coat') {
      P.poly(T, sub); const hem = hip + 5.6; P.poly([[cx - sw, top], [cx - 1.6, top], [cx - 2.4, hip], [cx - 3, hem], [cx - ww - 2.6, hem - .6]], main); P.poly([[cx + (v === 'B' ? -2 : 1), top], [cx + sw, top], [cx + ww + 3.4, hem], [cx + (v === 'B' ? -3 : 1.4), hem]], main); if (v === 'B') P.poly([[cx - sw, top], [cx + sw, top], [cx + ww + 3, hem], [cx - ww - 3, hem]], main); P.cap(cx - ww, hip - 1.4, cx + ww, hip - 1.4, .9, .9, trim);
    } else if (o === 'wrap') {
      P.poly([[cx - sw, top], [cx + sw, top], [cx + ww + 1, hip + 4.6], [cx - ww - 1, hip + 4.6]], main); if (v !== 'B') { P.line(cx - 3.4, top, cx + 1, top + 6, sub, 3); P.line(cx - 2.4, top, cx + 2, top + 6, sub, 2); P.line(cx + 3.4, top, cx - .4, top + 5, sub, 3); } P.cap(cx - ww - .6, hip - 1.6, cx + ww + .6, hip - 1.6, 1.7, 1.7, trim);
    } else if (o === 'frame') {
      P.poly([[cx - sw - .6, top], [cx + sw + .6, top], [cx + ww + .8, hip], [cx - ww - .8, hip]], main); P.rect(cx - ww, hip - 1, ww * 2, 2, '#4f5861', 1);
      if (v !== 'B') { P.rect(cx - 4, top + 3, 5, 4, '#2a3138', 1); P.glow(() => { P.rect(cx - 3, top + 4, 1, 2, L.glow || '#f0a63a', 3); P.rect(cx - 1, top + 4, 1, 2, L.eye || '#7fe0c8', 2); }); P.px(cx + 3, top + 2, trim, 3); P.px(cx + 3, hip - 3, trim, 3); } else { P.rect(cx - 3.6, top + 2, 7, 6, sub, 1); P.rect(cx - 2.4, top + 3, 2, 4, trim, 2); P.rect(cx + .6, top + 3, 2, 4, trim, 2); }
    } else {
      P.poly([[cx - sw, top], [cx + sw, top], [cx + ww, hip - 1], [cx + ww + 1.8, hip + 3.4], [cx - ww - 1.8, hip + 3.4], [cx - ww, hip - 1]], main); P.cap(cx - ww - .2, hip - 1.2, cx + ww + .2, hip - 1.2, 1.1, 1.1, trim); if (v !== 'B') P.poly([[cx - 3, top], [cx + 2, top], [cx - .6, top + 4]], sub, { shade: 'v' });
    }
    if (L.scarf) { P.cap(cx - 4.4, top + .4, cx + 4.6, top + .4, 1.9, 1.9, L.scarf); if (v !== 'F') P.cap(cx + 4, top + 1, cx + 10, top + 4 + (q.b % 2), 1.5, .8, L.scarf); }
    return { cx, top, hip, sw };
  }
  function arm(P, L, x, y, a, far, v) {
    const l = 4.7, A = a * D, ex = x - Math.sin(A) * l, ey = y + Math.cos(A) * l, B = A + (a > 60 ? .1 : .32), hx = ex - Math.sin(B) * 4, hy = ey + Math.cos(B) * 4, o = far ? { up: -.42 } : null, w = (L.build || 0) * .3;
    const c = L.kind === 'robot' ? '#5d6670' : (L.sleeve || (L.outfit === 'armor' ? L.top2 : L.top));
    P.cap(x, y, ex, ey, 2.1 + w, 1.9 + w, c, o); P.cap(ex, ey, hx, hy, 1.9 + w, 1.5 + w, L.outfit === 'armor' ? L.top : L.kind === 'robot' ? L.top : c, o);
    if (L.outfit === 'robe') P.cap(ex, ey, hx, hy, 1.9, 2.8, c, o);
    P.ell(hx, hy, 1.9 + w, 1.9 + w, L.glove || (L.kind === 'robot' ? '#8a949c' : L.skin), o);
    if (L.outfit === 'armor') P.ell(x + .2, y - .6, 3.3 + w, 2.8 + w, L.top, o);
    return [hx, hy];
  }

  G.drawHero = (L, poseName, view = 'S') => {
    const q = POSES[poseName] || POSES.idle, P = new G.Painter(W, H), v = VIEW[view] || 'S';
    const ln = v === 'S' ? q.ln : 0, cx = CX - ln * .5, top = 26 + q.b, hx = CX - ln - (v === 'S' ? 1 : 0), hy = 19 + q.b + (L.short || 0);
    /* 背面の部品 */
    const flap = q.b % 2 ? 1 : 0;
    const wings = () => {
      const c = L.wing, k = v === 'S' ? [1] : [1, -1];
      for (const s of k) {
        if (L.wings === 'leaf') { const tip = [cx + 16 * s, top - 11 + flap], lo = [cx + 13 * s, top + 11 - flap]; P.poly([[cx + 2 * s, top + 4], [cx + 5 * s, top - 6 + flap], [cx + 10 * s, top - 10 + flap], tip, [cx + 14 * s, top - 3 + flap], [cx + 9 * s, top + 3]], c, { shade: 'v' }); P.line(cx + 3 * s, top + 3, cx + 14 * s, top - 9 + flap, c, 1); P.poly([[cx + 2 * s, top + 5], [cx + 7 * s, top + 4], [cx + 12 * s, top + 6 - flap], lo, [cx + 6 * s, top + 10]], c, { shade: 2 }); }
        else if (L.wings === 'dragon') { P.poly([[cx + 2 * s, top + 3], [cx + 9 * s, top - 9 + flap], [cx + 18 * s, top - 6 + flap], [cx + 16 * s, top + 6], [cx + 12 * s, top + 3], [cx + 9 * s, top + 8], [cx + 6 * s, top + 5]], c, { shade: 'v' }); P.cap(cx + 2 * s, top + 3, cx + 9 * s, top - 9 + flap, 1.2, 1, L.horn || c); P.cap(cx + 9 * s, top - 9 + flap, cx + 18 * s, top - 6 + flap, 1, .5, L.horn || c); }
        else if (L.wings === 'feather') { for (let i = 0; i < 4; i++) P.cap(cx + 3 * s, top + 2 + i, cx + (15 - i * 1.6) * s, top - 7 + i * 4.4 + flap, 2, 1, c); }
      }
    };
    const tail = () => {
      const c = L.tailc || L.hair || L.top, bx = cx + (v === 'S' ? 4 : 1), by = GY - 9;
      if (L.tail === 'fox') { P.cap(bx, by, bx + 8, by - 1 - flap, 2, 4, c); P.cap(bx + 8, by - 1 - flap, bx + 12, by - 7 - flap, 4, 1, c); P.ell(bx + 12, by - 7 - flap, 1.8, 2.2, L.tailTip || '#f1e6cf'); }
      else if (L.tail === 'cat') { P.cap(bx, by, bx + 7, by + 2, 1.3, 1.2, c); P.cap(bx + 7, by + 2, bx + 10, by - 5 - flap, 1.2, 1, c); }
      else if (L.tail === 'dragon') { P.cap(bx, by, bx + 8, by + 4, 3, 2, c); P.cap(bx + 8, by + 4, bx + 14, by + 3 - flap, 2, .6, c); }
    };
    const cape = () => { const c = L.cape, s = q.ln > 2 ? 5 : 0; if (v === 'S') P.poly([[cx + 1, top], [cx + 5.4, top], [cx + 10 + s, GY - 4 - flap - s * .5], [cx + 3, GY - 3]], c); else P.poly([[cx - 5, top], [cx + 5, top], [cx + 8, GY - 4], [cx - 8, GY - 4]], c); };
    if (v !== 'B') { if (L.wings) wings(); if (L.tail) tail(); if (L.cape) cape(); if (L.pack) P.ell(cx + (v === 'S' ? 7 : 0), top + 5, 4.6, 6, L.pack); }

    if (v === 'S') {
      const isBow = L.weapon === 'bow', far = arm(P, L, cx - 3.6, top + 2, isBow ? (poseName === 'ready' || poseName === 'swing' ? 88 : 52) : q.ba, true, v);
      const m = body(P, L, q, v, ln);
      if (isBow) weapon(P, L, far[0] - 1, far[1], 0, v);
      if (L.shield) { const sx = far[0] - 1.6, sy = far[1] - 1; P.poly([[sx - 4, sy - 6], [sx + 3.6, sy - 6], [sx + 3.6, sy + 2], [sx, sy + 7], [sx - 4, sy + 2]], L.shield); P.cap(sx, sy - 5, sx, sy + 4, .8, .7, L.trim); P.cap(sx - 3.4, sy - 1.6, sx + 3, sy - 1.6, .8, .8, L.trim); }
      head(P, L, hx, hy, v, q.z);
      const a = L.weapon === 'bow' ? (poseName === 'ready' ? 58 : poseName === 'swing' ? 20 : q.fa) : L.weapon === 'gun' ? (poseName === 'ready' || poseName === 'swing' ? 80 : q.fa) : q.fa;
      const A = a * D, B = A + (a > 60 ? .1 : .32), sx = m.cx + 3.8, sy = top + 2.2, wx = sx - Math.sin(A) * 4.7 - Math.sin(B) * 4, wy = sy + Math.cos(A) * 4.7 + Math.cos(B) * 4;
      const rest = poseName === 'idle' || poseName === 'idle2' || poseName.startsWith('walk');
      const wa = rest && L.weapon !== 'gun' && L.weapon !== 'lantern' ? (L.weapon === 'dagger' ? 112 : L.weapon === 'staff' ? -12 : -44) - (q.b % 2) * 3 : L.weapon === 'gun' ? (poseName === 'ready' || poseName === 'swing' ? 92 + (poseName === 'swing' ? -14 : 0) : 62 + q.wa * .4) : q.wa;
      if (L.weapon && L.weapon !== 'bow') weapon(P, L, wx, wy, wa, v);
      arm(P, L, sx, sy, a, false, v);
    } else {
      const s = v === 'F' ? 1 : -1, sw = (q.F[0]) * 3;
      if (v === 'B') { arm(P, L, cx - 6, top + 2, -14 * -1, false, v); arm(P, L, cx + 6, top + 2, -14, false, v); }
      body(P, L, q, v, 0);
      if (v === 'F') { arm(P, L, cx - 6, top + 2 + (sw > 0 ? 0 : -.6), 12, false, v); arm(P, L, cx + 6, top + 2 + (sw > 0 ? -.6 : 0), -34, false, v); }
      if (v === 'B') { if (L.cape) cape(); if (L.pack) P.ell(cx, top + 5, 5.4, 6, L.pack); }
      head(P, L, CX, hy, v, 0);
      if (v === 'B') { if (L.tail) tail(); if (L.wings) wings(); }
      if (L.weapon && v === 'B' && !L.pack) { const w = L.weapon; if (w !== 'gun' && w !== 'dagger') { P.oy = 0; weapon(P, L, cx + 4, GY - 11, 24, 'B'); } }
    }
    return P.finish();
  };
  G.HERO_POSES = Object.keys(POSES);
  /* 必要になった時に描く。名前は h:番号:姿勢:向き */
  const skins = new Map(), skinRamp = c => { if (Array.isArray(c)) return c; let r = skins.get(c); if (!r) { const [h, a, l] = G.toHsl(G.hex(c)), T = G.toRgb, w = G.toward; r = [T(w(h, 350, 14), a * .7, l * .4), T(w(h, h > 60 && h < 300 ? 230 : 0, 9), a * .82, l * .8), G.hex(c), T(w(h, 45, 5), a, l + (1 - l) * .26), T(w(h, 45, 8), a, l + (1 - l) * .5)]; skins.set(c, r); } return r; };
  G.heroSprite = (id, pose = 'idle', view = 'S') => {
    const n = 'h:' + id + ':' + pose + ':' + view;
    if (!G.atlas.map[n]) { const L0 = (G.HEROES[id] || G.NPCS[id]).look, L = L0.kind === 'robot' ? L0 : Object.assign({}, L0, { skin: skinRamp(L0.skin) }); G.atlas.add(n, G.drawHero(L, pose, view)); }
    return n;
  };
  G.HERO_SIZE = { w: W, h: H, foot: H - GY - 1 + 1 };
})();
