/* 頭身。人の設計図は32×48の下書きの寸法で書き、ここで、頭が小さく脚と胴と腕が長い、実際に使う頭身に直す。

   しくみ
     頭（髪・顔・帽子・兜・ひげ）  首の付け根を中心に HEAD 倍。束の髪は数字のまま縮み、文字の絵は等間隔に行と列を抜く
     胴  7行を9行に伸ばす（帯の行は伸ばさない）
     骨  LEN の長さに替える。姿勢の数字は motion.js が、足は LEG、手は ARM の割合で延ばして使う
     目  縮めない。eye.js が、この頭身の場所に置く */
var Slim = (function () {
  'use strict';
  var HX = 0.94, HEAD = 0.86, PX = 15.5, PY = 25, made = {};
  var FACE = { x: 11, y: 15, rows: ['..ssssssss.', '.sssssssss.', '.sssssssss.', '.sssssssss.', '.sssssssss.', '.sssssssss.', '.sssssssss.', '..sssssss..', '...sssss...'] };
  var LEN = { upper: 5.8, fore: 5.6, thigh: 8.0, shin: 7.6, ankle: 2, spine: 8.2, shoulder: 3.9, hip: 1.8 };
  var RATE = { leg: (LEN.thigh + LEN.shin) / 12, arm: 1.13, step: 1.18 };
  function sx(x) { return PX + (x - PX) * HX; } function sy(y) { return PY + (y - PY) * HEAD; }

  /* 文字の絵を縮める。何行・何列かを抜くだけなので、ドットはぼけない */
  function squeeze(p) {
    var x0 = Math.round(sx(p.x)), y0 = Math.round(sy(p.y)), w = Math.max.apply(0, p.rows.map(function (r) { return r.length; })), x1 = Math.round(sx(p.x + w - 1)), y1 = Math.round(sy(p.y + p.rows.length - 1)), rows = [];
    for (var y = y0; y <= y1; y++) {
      var s = '', v = Math.max(0, Math.min(p.rows.length - 1, Math.round((y - PY) / HEAD + PY) - p.y));
      for (var x = x0; x <= x1; x++) s += p.rows[v][Math.max(0, Math.min(w - 1, Math.round((x - PX) / HX + PX) - p.x))] || '.';
      rows.push(s);
    }
    return { x: x0, y: y0, rows: rows };
  }
  function head(p) {
    if (!p) return p; var o = {}, k; for (k in p) o[k] = p[k];
    if (p.rows) { var q = squeeze(p); o.x = q.x; o.y = q.y; o.rows = q.rows; }
    if (p.locks) o.locks = p.locks.map(function (l) { return [sx(l[0]), sy(l[1]), sx(l[2]), sy(l[3]), sx(l[4]), sy(l[5]), Math.max(2.4, l[6] * 0.94), l[7], (l[8] || 0) * HX]; });
    if (p.cap) o.cap = { x: sx(p.cap.x), y: sy(p.cap.y), rx: p.cap.rx * HX, ry: p.cap.ry * HEAD, to: Math.round(sy(p.cap.to)), from: p.cap.from && [sx(p.cap.from[0]), sx(p.cap.from[1]), sy(p.cap.from[2])] };
    if (p.locks) o.zoom = [sx, sy, HX, HEAD]; return o;
  }
  /* 胴。7行を9行に伸ばし、おなかの行だけ左右を1ドットずつ細くする。くびれがあると、腕と胴の間にすき間ができて、筒に見えない */
  function torso(p, waist) {
    var r = p.rows, n = r.length, o = r.slice(0, 3).concat([r[2], r[3], r[4]], r.slice(4, n - 1), [r[n - 1]]).slice(0, 8).concat([r[n - 1]]);
    return { x: p.x, y: p.y, rows: o.map(function (s, y) { if (!waist || y < 4) return s; var a = s.search(/[^.]/), b = s.length - 1; while (s[b] === '.') b--; return s.slice(0, a) + '.' + s.slice(a + 1, b) + '.' + s.slice(b + 1); }) };
  }
  function side(a) { return { hair: head(a.hair), hat: head(a.hat), beard: head(a.beard), behind: head(a.behind), body: torso(a.body, true), turned: torso(a.turned), face: FACE }; }

  function of(ch) {
    if (ch.monster || ch.slim) return ch; if (made[ch.name]) return made[ch.name];
    var c = Object.create(ch), b = {}, k; for (k in ch.body || {}) b[k] = ch.body[k]; b.len = ch.ride ? Object.assign({}, LEN, { thigh: 6.4, shin: 6.0 }) : LEN; b.shoulder = (b.shoulder || LEN.shoulder) + 0.5; c.body = b; c.name = ch.name; c.slim = RATE;
    c.right = side(ch.right); if (ch.left) c.left = Object.assign({}, c.right, { hair: head(ch.left.hair) });      // 左向きで違うのは、髪だけ
    if (ch.skirt) { c.skirt = Object.assign({}, ch.skirt, { len: Math.round(ch.skirt.len * 1.3), wide: ch.skirt.wide - 0.6, flare: ch.skirt.flare + 0.9 }); }
    c.gear = (ch.gear || []).map(function (g) { return g.on === 'head' ? Object.assign({}, g, { at: g.at.map(function (a) { return [a[0] * HX, a[1] * HX, 19 + (a[2] - 19) * HEAD]; }) }) : g; });
    return made[ch.name] = c;
  }
  /* 全員をこの頭身にする。人の設計図を全部読み終わった後に、1度だけ呼ぶ（もう済んだ人は、そのまま） */
  function all(list) { list.forEach(function (c, i) { list[i] = of(c); }); }
  return { of: of, all: all, RATE: RATE, LEN: LEN };
})();
