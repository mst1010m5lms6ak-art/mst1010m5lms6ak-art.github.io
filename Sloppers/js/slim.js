/* 頭身。人の設計図は32×48の下書きの寸法で書き、ここで、頭が大きく手足の短い、約2頭身のミニキャラに直す。
   ロマンシング サガ2・3の公式の画面を数えた頭身（全体27〜31行、頭14〜15行。約1.9〜2.1頭身）に、比を合わせてある。こちらは全体33〜36行、頭18〜19行。

   しくみ
     頭（髪・顔・帽子・兜・ひげ）  下書きのまま縮めない。代わりに、頭を球とみなして、進む方へ少し回す（spin）。
                                   前髪も帽子の飾りも、真ん中ほど大きく前へずれ、輪郭では動かない。体は斜めを向いているのに顔だけ正面、という食い違いが消える
     胴  7行のまま
     骨  LEN の長さに替える。姿勢の数字は motion.js が、RATE の割合で縮めて使う
     目  eye.js が、回した後の顔に合う場所へ置く */
var Slim = (function () {
  'use strict';
  var CX = 15.6, R = 8.6, TURN = 2, PY = 25, made = {};
  var FACE = { x: 11, y: 14, rows: ['..ssssssss', '.sssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', 'ssssssssss', '.sssssssss', '..sssssss.', '....ssss..'] };
  var LEN = { upper: 3.9, fore: 3.7, thigh: 3.6, shin: 3.4, ankle: 2, spine: 6.5, shoulder: 3.9, hip: 1.9, back: 45 };
  var RATE = { leg: (LEN.thigh + LEN.shin) / 12, arm: 0.80, step: 0.66, lunge: 0.60, dip: 0.55 };
  /* 頭の球を回した時の、横のずれ。真ん中で TURN ドット、輪郭で0。頭より下（肩にかかる髪）では、だんだん0へ戻す */
  function spin(x, y) { var u = (x - CX) / R, k = y > 22 ? Math.max(0, 1 - (y - 22) / 5) : 1; return Math.abs(u) >= 1 ? 0 : TURN * (1 - u * u) * k; }

  /* 文字の絵を回す。その場所に来るはずの、回す前の列を読む。ドットはぼけない */
  function roll(p) {
    var w = Math.max.apply(0, p.rows.map(function (r) { return r.length; }));
    return { x: p.x, y: p.y, rows: p.rows.map(function (r, j) {
      var s = ''; for (var i = 0; i < w; i++) { var x = p.x + i, a = x; for (var n = 0; n < 6; n++) a = x - spin(a, p.y + j); s += r[Math.round(a) - p.x] || '.'; } return s; }) };
  }
  /* 顔より前（奥の側）に垂れる髪は、顔の向こうへ回るので細く見える。輪郭の方へ寄せる */
  function far(x, y) { return x > 20 && y > 13 ? x - (x - 20) * 0.62 * Math.min(1, (y - 13) / 4) : x; }
  function head(p, still) {
    if (!p) return p; var o = {}, k; for (k in p) o[k] = p[k]; if (still) return o;
    if (p.rows) o.rows = roll(p).rows;
    if (p.locks) o.locks = p.locks.map(function (l) { var q = l.slice(); [0, 2, 4].forEach(function (i) { q[i] = far(l[i] + spin(l[i], l[i + 1]), l[i + 1]); }); if (l[2] > 20.5 && l[5] > 18) q[6] = Math.min(q[6], 2.4); return q; });
    if (p.cap) o.cap = Object.assign({}, p.cap, { from: p.cap.from && [p.cap.from[0] + 1, p.cap.from[1] + 0.5, p.cap.from[2]] });
    return o;
  }
  function side(a) { return { hair: head(a.hair), hat: head(a.hat), beard: head(a.beard), behind: head(a.behind, true), body: a.body, turned: a.turned, face: FACE }; }
  function low(z) { return z > 15 ? z : 12.5 + (z - 12.5) * 0.62; }      // 腰から下に下げた物は、短い脚に合わせて縮める

  function of(ch) {
    if (ch.monster || ch.slim) return ch; if (made[ch.name]) return made[ch.name];
    var c = Object.create(ch), b = {}, k; for (k in ch.body || {}) b[k] = ch.body[k]; b.len = ch.ride ? Object.assign({}, LEN, { upper: 5.0, fore: 4.8, thigh: 6.4, shin: 6.0, hip: 1.8, back: 20 }) : LEN; b.shoulder = b.shoulder || LEN.shoulder; c.body = b; c.name = ch.name; c.slim = RATE;
    c.right = side(ch.right); if (ch.left) c.left = Object.assign({}, c.right, { hair: head(ch.left.hair) });      // 左向きで違うのは、髪だけ
    if (ch.skirt) { c.skirt = Object.assign({}, ch.skirt, { len: Math.max(3, Math.round(ch.skirt.len * 0.7)), wide: ch.skirt.wide, flare: ch.skirt.flare + 0.4 }); }
    c.gear = (ch.gear || []).map(function (g) { return g.on === 'head' ? g : Object.assign({}, g, { at: g.at.map(function (a) { return [a[0], a[1], low(a[2])]; }) }); });
    return made[ch.name] = c;
  }
  /* 全員をこの頭身にする。人の設計図を全部読み終わった後に、1度だけ呼ぶ（もう済んだ人は、そのまま） */
  function all(list) { list.forEach(function (c, i) { list[i] = of(c); }); }
  return { of: of, all: all, RATE: RATE, LEN: LEN };
})();
