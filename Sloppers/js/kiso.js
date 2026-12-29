/* 計算の基礎。乱数、むら（noise）、色混ぜ。画面でも、裏で動く係（Worker）でも使う。
   乱数は全部、場所の数字から決まる。同じ場所は、何度来ても同じ景色になる */
var K = (function () {
  'use strict';
  function rnd(seed) { var s = (Math.abs(seed | 0) % 2147483646) + 1; return function () { s = (s * 16807) % 2147483647; return s / 2147483647; }; }
  var TAB = (function () { var R = rnd(90210), t = new Float32Array(65536); for (var i = 0; i < 65536; i++) t[i] = R(); return t; })();
  /* hash 細かい模様用。256ごとにくり返す / far 大きな地図用。くり返さない */
  function hash(x, y) { return TAB[(x & 255) + ((y & 255) << 8)]; }
  function far(x, y, s) { var h = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) + Math.imul(s | 0, 1274126177); h = Math.imul(h ^ (h >>> 13), 1103515245); h ^= h >>> 16; h = Math.imul(h, 2246822519); return ((h ^ (h >>> 13)) >>> 0) / 4294967296; }
  function noise(x, y) {
    var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var p = hash(a, b), q = hash(a, b + 1); p += (hash(a + 1, b) - p) * u; q += (hash(a + 1, b + 1) - q) * u; return p + (q - p) * v;
  }
  function wide(x, y, s) {
    var a = Math.floor(x), b = Math.floor(y), u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    var p = far(a, b, s), q = far(a, b + 1, s); p += (far(a + 1, b, s) - p) * u; q += (far(a + 1, b + 1, s) - q) * u; return p + (q - p) * v;
  }
  function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
  function smooth(k) { k = k < 0 ? 0 : k > 1 ? 1 : k; return k * k * (3 - 2 * k); }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  return { rnd: rnd, hash: hash, far: far, noise: noise, wide: wide, clamp: clamp, smooth: smooth, mix: mix };
})();
/* 別の所で動く係（Worker）と sw.js を呼ぶ時の場所。決まった3つのほかは、呼べないようにする */
if (typeof window !== 'undefined') K.url = (function () {
  'use strict'; var ok = /^(js\/(tsuchi|ekaki)\.js|sw\.js)$/, base = location.href.replace(/[?#].*$/, '').replace(/[^\/]*$/, ''), P = null;
  function make(s) { if (!ok.test(s)) throw new Error('呼べない場所です'); return base + s; }
  if (window.trustedTypes && trustedTypes.createPolicy) try { P = trustedTypes.createPolicy('sloppers', { createScriptURL: make }); } catch (e) { P = null; }
  return function (s) { return P ? P.createScriptURL(s) : make(s); };
})();
