/* 数字と英字のドット文字。1字は 5×7 ドット。ここの点の並びから、画面用の文字の形（TrueType）をその場で組み立てて、書体「Dotto」として登録する。
   戦場のダメージの数字にも、同じ点の並びを使う（SHAPE を kouka.js が読む） */
var Moji = (function () {
  'use strict';
  var T = {
    '0': '01110 10001 10011 10101 11001 10001 01110', '1': '00100 01100 00100 00100 00100 00100 01110', '2': '01110 10001 00001 00110 01000 10000 11111', '3': '11110 00001 00001 01110 00001 00001 11110', '4': '00010 00110 01010 10010 11111 00010 00010', '5': '11111 10000 11110 00001 00001 10001 01110', '6': '00110 01000 10000 11110 10001 10001 01110', '7': '11111 00001 00010 00100 01000 01000 01000', '8': '01110 10001 10001 01110 10001 10001 01110', '9': '01110 10001 10001 01111 00001 00010 01100',
    A: '01110 10001 10001 11111 10001 10001 10001', B: '11110 10001 10001 11110 10001 10001 11110', C: '01110 10001 10000 10000 10000 10001 01110', D: '11110 10001 10001 10001 10001 10001 11110', E: '11111 10000 10000 11110 10000 10000 11111', F: '11111 10000 10000 11110 10000 10000 10000', G: '01110 10001 10000 10111 10001 10001 01110', H: '10001 10001 10001 11111 10001 10001 10001', I: '111 010 010 010 010 010 111', J: '00111 00010 00010 00010 00010 10010 01100', K: '10001 10010 10100 11000 10100 10010 10001', L: '10000 10000 10000 10000 10000 10000 11111', M: '10001 11011 10101 10101 10001 10001 10001',
    N: '10001 11001 10101 10101 10011 10001 10001', O: '01110 10001 10001 10001 10001 10001 01110', P: '11110 10001 10001 11110 10000 10000 10000', Q: '01110 10001 10001 10001 10101 10010 01101', R: '11110 10001 10001 11110 10100 10010 10001', S: '01111 10000 10000 01110 00001 00001 11110', T: '11111 00100 00100 00100 00100 00100 00100', U: '10001 10001 10001 10001 10001 10001 01110', V: '10001 10001 10001 10001 10001 01010 00100', W: '10001 10001 10001 10101 10101 11011 10001', X: '10001 10001 01010 00100 01010 10001 10001', Y: '10001 10001 01010 00100 00100 00100 00100', Z: '11111 00001 00010 00100 01000 10000 11111',
    v: '00000 00000 10001 10001 10001 01010 00100', m: '00000 00000 11010 10101 10101 10101 10101', h: '10000 10000 10110 11001 10001 10001 10001', '.': '0 0 0 0 0 0 1', ',': '00 00 00 00 00 01 10', '%': '11001 11001 00010 00100 01000 10011 10011', '+': '00000 00100 00100 11111 00100 00100 00000', '-': '0000 0000 0000 1111 0000 0000 0000', '/': '00001 00001 00010 00100 01000 10000 10000', ':': '0 0 1 0 0 1 0', '×': '00000 10001 01010 00100 01010 10001 00000'
  };
  /* 大きな数の単位。ダメージの数字に付ける。9×9 */
  var BIG = {
    '万': '111111111 000100000 000100000 000111110 000100010 001000010 001000010 010000010 100001100', '億': '001000100 010111111 010010010 110111111 010100001 010111111 010100001 010010010 010101011',
    '兆': '000101000 100101001 010101010 001101100 000101000 011101100 100101010 001001001 010000111', '京': '000010000 111111111 000000000 011111110 010000010 011111110 000010000 010010010 100110001'
  };
  function rows(s) { return s.split(' ').map(function (l) { return l.split('').map(Number); }); }
  var SHAPE = {}; Object.keys(T).forEach(function (k) { SHAPE[k] = rows(T[k]); }); Object.keys(BIG).forEach(function (k) { SHAPE[k] = rows(BIG[k]); });

  /* ===== 書体を組み立てる ===== 1ドット = 100、1字の高さ 7ドット、文字の大きさ 10ドット */
  function font() {
    var P = 100, chars = Object.keys(T).sort(function (a, b) { return a.charCodeAt(0) - b.charCodeAt(0); }), glyf = [], loca = [0], adv = [600], maxP = 0, maxC = 0, size = 0;
    function w16(a, v) { a.push(v >> 8 & 255, v & 255); } function w32(a, v) { a.push(v >>> 24 & 255, v >>> 16 & 255, v >>> 8 & 255, v & 255); }
    function glyph(R) {
      var boxes = [], W = R[0].length; R.forEach(function (l, y) { for (var x = 0; x < W; x++) if (l[x]) { var e = x; while (e < W && l[e]) e++; boxes.push([x * P, (6 - y) * P, e * P, (7 - y) * P]); x = e; } });      // 横につながった点を、1つの四角に
      if (!boxes.length) return []; var a = [], x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0; boxes.forEach(function (b) { x0 = Math.min(x0, b[0]); y0 = Math.min(y0, b[1]); x1 = Math.max(x1, b[2]); y1 = Math.max(y1, b[3]); });
      w16(a, boxes.length); [x0, y0, x1, y1].forEach(function (v) { w16(a, v); }); boxes.forEach(function (b, i) { w16(a, i * 4 + 3); }); w16(a, 0); var n = boxes.length * 4, k; for (k = 0; k < n; k++) a.push(1); var px = 0, py = 0, X = [], Y = [];
      boxes.forEach(function (b) { [[b[0], b[1]], [b[0], b[3]], [b[2], b[3]], [b[2], b[1]]].forEach(function (p) { X.push(p[0] - px); Y.push(p[1] - py); px = p[0]; py = p[1]; }); }); X.concat(Y).forEach(function (v) { w16(a, v & 65535); }); while (a.length % 4) a.push(0); maxP = Math.max(maxP, n); maxC = Math.max(maxC, boxes.length); return a;
    }
    var hmtx = [], first = glyph(rows('111 101 101 101 101 101 111')), lsb = [0]; glyf.push(first); size += first.length; loca.push(size); chars.forEach(function (c) { var R = rows(T[c]), g = glyph(R); glyf.push(g); size += g.length; loca.push(size); adv.push((R[0].length + 1) * P); lsb.push(g.length ? (g[2] << 8 | g[3]) : 0); });
    /* 空白も1字として入れる */
    chars.push(' '); glyf.push([]); loca.push(size); adv.push(400); lsb.push(0); var map = chars.map(function (c, i) { return [c.charCodeAt(0), i + 1]; }).sort(function (a, b) { return a[0] - b[0]; }), n = chars.length + 1;
    adv.forEach(function (v, i) { w16(hmtx, v); w16(hmtx, lsb[i]); });
    var tab = {}, a; function table(name, fn) { a = []; fn(a); tab[name] = a; }
    table('cmap', function (a) {
      var seg = map.length + 1, L = 16 + seg * 8, s = 1; while (s * 2 <= seg) s *= 2; w16(a, 0); w16(a, 1); w16(a, 3); w16(a, 1); w32(a, 12); w16(a, 4); w16(a, L); w16(a, 0); w16(a, seg * 2); w16(a, s * 2); w16(a, Math.round(Math.log(s) / Math.LN2)); w16(a, seg * 2 - s * 2);
      map.forEach(function (m) { w16(a, m[0]); }); w16(a, 65535); w16(a, 0); map.forEach(function (m) { w16(a, m[0]); }); w16(a, 65535); map.forEach(function (m) { w16(a, m[1] - m[0] & 65535); }); w16(a, 1); for (var i = 0; i < seg; i++) w16(a, 0);
    });
    table('glyf', function (a) { glyf.forEach(function (g) { for (var i = 0; i < g.length; i++) a.push(g[i]); }); }); table('loca', function (a) { loca.forEach(function (v) { w32(a, v); }); }); tab.hmtx = hmtx;
    table('head', function (a) { w32(a, 65536); w32(a, 65536); w32(a, 0); w32(a, 0x5F0F3CF5); w16(a, 3); w16(a, 1000); w32(a, 0); w32(a, 3600000000); w32(a, 0); w32(a, 3600000000); w16(a, 0); w16(a, 0); w16(a, 900); w16(a, 700); w16(a, 0); w16(a, 8); w16(a, 2); w16(a, 1); w16(a, 0); });
    table('hhea', function (a) { w32(a, 65536); w16(a, 800); w16(a, 65536 - 200); w16(a, 0); w16(a, 600); w16(a, 0); w16(a, 0); w16(a, 600); w16(a, 1); w16(a, 0); w16(a, 0); for (var i = 0; i < 4; i++) w16(a, 0); w16(a, 0); w16(a, n); });
    table('maxp', function (a) { w32(a, 65536); w16(a, n); w16(a, maxP); w16(a, maxC); w16(a, 0); w16(a, 0); w16(a, 2); for (var i = 0; i < 8; i++) w16(a, 0); });
    table('name', function (a) { var s = [[1, 'Dotto'], [2, 'Regular'], [3, 'Dotto1'], [4, 'Dotto'], [5, 'Version 1.0'], [6, 'Dotto']], off = 0; w16(a, 0); w16(a, s.length); w16(a, 6 + 12 * s.length); s.forEach(function (q) { w16(a, 3); w16(a, 1); w16(a, 0x409); w16(a, q[0]); w16(a, q[1].length * 2); w16(a, off); off += q[1].length * 2; }); s.forEach(function (q) { for (var i = 0; i < q[1].length; i++) w16(a, q[1].charCodeAt(i)); }); });
    table('post', function (a) { w32(a, 0x30000); w32(a, 0); w16(a, 65436); w16(a, 100); w32(a, 0); for (var i = 0; i < 4; i++) w32(a, 0); });
    table('OS/2', function (a) { w16(a, 4); w16(a, 600); w16(a, 400); w16(a, 5); w16(a, 0); [650, 600, 0, 75, 650, 600, 0, 350, 100, 300].forEach(function (v) { w16(a, v); }); w16(a, 0); for (var i = 0; i < 10; i++) a.push(0); for (i = 0; i < 4; i++) w32(a, 0); a.push(32, 32, 32, 32); w16(a, 64); w16(a, map[0][0]); w16(a, map[map.length - 1][0]); w16(a, 800); w16(a, 65336); w16(a, 0); w16(a, 800); w16(a, 200); w32(a, 1); w32(a, 0); w16(a, 500); w16(a, 700); w16(a, 0); w16(a, 32); w16(a, 1); });
    var names = Object.keys(tab).sort(), k = names.length, out = [], pos = 12 + k * 16, e = 1; while (e * 2 <= k) e *= 2; w32(out, 65536); w16(out, k); w16(out, e * 16); w16(out, Math.round(Math.log(e) / Math.LN2)); w16(out, k * 16 - e * 16);
    function sum(b) { var s = 0; for (var i = 0; i < b.length; i += 4) s = (s + ((b[i] << 24 | (b[i + 1] || 0) << 16 | (b[i + 2] || 0) << 8 | (b[i + 3] || 0)) >>> 0)) >>> 0; return s; }
    names.forEach(function (q) { var b = tab[q]; for (var i = 0; i < 4; i++) out.push(q.charCodeAt(i)); w32(out, sum(b)); w32(out, pos); w32(out, b.length); pos += b.length + 3 & ~3; }); names.forEach(function (q) { var b = tab[q]; for (var i = 0; i < b.length; i++) out.push(b[i]); while (out.length % 4) out.push(0); });
    var fix = 0xB1B0AFBA - sum(out) >>> 0, h = names.indexOf('head'), at = 0; for (k = 0; k < 4; k++) at = at * 256 + out[12 + h * 16 + 8 + k]; out[at + 8] = fix >>> 24; out[at + 9] = fix >>> 16 & 255; out[at + 10] = fix >>> 8 & 255; out[at + 11] = fix & 255; return new Uint8Array(out);
  }
  function load() { try { var f = new FontFace('Dotto', font().buffer); return f.load().then(function (g) { document.fonts.add(g); return true; }, function (e) { console.warn('書体を作れませんでした', e.message); return false; }); } catch (e) { return Promise.resolve(false); } }

  /* 大きな数を短くする。9999 までそのまま、その上は 万・億・兆・京 と、けたの小さい時は小数1つ */
  var UNIT = ['', '万', '億', '兆', '京', '垓', '𥝱', '穣', '溝', '澗'];
  function short(n) { n = Math.floor(n); if (n < 10000) return String(n); var u = 0; while (n >= 10000 && u < 9) { n /= 10000; u++; } return (n < 100 ? (Math.floor(n * 10) / 10).toFixed(1).replace(/\.0$/, '') : String(Math.floor(n))) + UNIT[u]; }
  return { SHAPE: SHAPE, load: load, short: short };
})();
