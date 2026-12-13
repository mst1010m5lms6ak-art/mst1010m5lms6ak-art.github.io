(function (SL) {
  'use strict';

  var BAD_KEYS = { '__proto__': 1, 'constructor': 1, 'prototype': 1 };

  // Recursive prototype-pollution sanitizer
  function sanitizeObject(val, depth) {
    if (depth === undefined) depth = 0;
    if (depth > 16) return null;
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      var arr = [];
      for (var i = 0; i < val.length; i++) arr.push(sanitizeObject(val[i], depth + 1));
      return arr;
    }
    var out = Object.create(null);
    var keys = Object.keys(val);
    for (var k = 0; k < keys.length; k++) {
      var key = keys[k];
      if (BAD_KEYS[key]) continue;
      out[key] = sanitizeObject(val[key], depth + 1);
    }
    return Object.assign({}, out);
  }

  function clampInt(v, min, max, fallback) {
    var n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    n = Math.floor(n);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function clampNum(v, min, max, fallback) {
    var n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  // Pure-JS FIPS 180-2 compliant SHA-256 (zero external deps, works on file:// & http://)
  var K256 = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        c = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
      }
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 0x3f), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return out;
  }

  function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }

  function sha256(str) {
    var bytes = utf8Bytes(String(str));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var hi = Math.floor(bitLen / 0x100000000);
    var lo = bitLen >>> 0;
    bytes.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    bytes.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Uint32Array(64);

    for (var i = 0; i < bytes.length; i += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = ((bytes[i + t * 4] << 24) | (bytes[i + t * 4 + 1] << 16) |
                (bytes[i + t * 4 + 2] << 8) | bytes[i + t * 4 + 3]) >>> 0;
      }
      for (var t2 = 16; t2 < 64; t2++) {
        var s0 = rotr(w[t2 - 15], 7) ^ rotr(w[t2 - 15], 18) ^ (w[t2 - 15] >>> 3);
        var s1 = rotr(w[t2 - 2], 17) ^ rotr(w[t2 - 2], 19) ^ (w[t2 - 2] >>> 10);
        w[t2] = (w[t2 - 16] + s0 + w[t2 - 7] + s1) >>> 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (var j = 0; j < 64; j++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ ((~e) & g);
        var temp1 = (h + S1 + ch + K256[j] + w[j]) >>> 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    var hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    var hex = '';
    for (var m = 0; m < 8; m++) hex += ('00000000' + hs[m].toString(16)).slice(-8);
    return hex;
  }

  // Safe DOM Helpers (Pure createElement & textContent only)
  function clear(node) {
    if (!node) return;
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  function txt(str) {
    return document.createTextNode(String(str === undefined || str === null ? '' : str));
  }

  function el(tag, cls, text, attrs) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null && text !== '') node.textContent = String(text);
    if (attrs) {
      var ks = Object.keys(attrs);
      for (var i = 0; i < ks.length; i++) {
        var k = ks[i];
        if (k === 'style' || k.indexOf('on') === 0) continue; // Strict CSP guard
        if (attrs[k] === false || attrs[k] === null || attrs[k] === undefined) continue;
        if (k === 'disabled' || k === 'checked' || k === 'selected') {
          node[k] = !!attrs[k];
        } else if (k.indexOf('data-') === 0 || k.indexOf('aria-') === 0 || k === 'type' || k === 'role' || k === 'tabindex' || k === 'min' || k === 'max' || k === 'step' || k === 'value' || k === 'placeholder' || k === 'rows' || k === 'readonly') {
          node.setAttribute(k, String(attrs[k]));
        }
      }
    }
    return node;
  }

  function icon(col, row, extraCls) {
    var sp = el('span', 'px-ico' + (extraCls ? ' ' + extraCls : ''));
    sp.setAttribute('data-ic', String(col));
    sp.setAttribute('data-ir', String(row));
    return sp;
  }

  // Tactile Recessed-Rail Mechanical Toggle Switch (non-button binary control with full label hit area!)
  function toggle(label, checked, onChange, disabled) {
    var btn = el('button', 'px-toggle-row' + (checked ? ' is-on' : '') + (disabled ? ' is-disabled' : ''), '', {
      type: 'button',
      role: 'switch',
      'aria-checked': checked ? 'true' : 'false',
      disabled: !!disabled
    });
    if (label) btn.appendChild(el('span', 'px-toggle-lbl', label));
    btn.appendChild(el('span', 'px-toggle-img'));
    btn.appendChild(el('span', 'px-toggle-state', disabled ? '対象外' : (checked ? 'ON' : 'OFF')));
    if (!disabled && onChange) {
      btn.addEventListener('click', function () {
        if (SL.Audio) SL.Audio.playSe(!checked ? 'toggle_on' : 'toggle_off');
        onChange(!checked);
      });
    }
    return btn;
  }

  // Currency icon + value badge (ZERO 1-kanji abbreviations like 貨/装!)
  function curSpan(icoCol, valText, extraCls) {
    var wrap = el('span', 'cur-inline num-tab' + (extraCls ? ' ' + extraCls : ''));
    wrap.appendChild(icon(icoCol, 3, 'ico-sm'));
    wrap.appendChild(el('span', '', valText));
    return wrap;
  }

  // Japanese Myriad Inflation-Proof Number Formatter (万 / 億 / 兆 / 京 — max 5-6 chars, zero overflow!)
  function fmtCompact(n) {
    var num = Number(n);
    if (!isFinite(num)) return '0';
    var neg = num < 0;
    var a = Math.abs(num);
    var out = '';
    if (a >= 1e16) out = (Math.floor((a / 1e16) * 10) / 10).toFixed(a >= 1e18 ? 0 : 1).replace(/\.0$/, '') + '京';
    else if (a >= 1e12) out = (Math.floor((a / 1e12) * 10) / 10).toFixed(a >= 1e14 ? 0 : 1).replace(/\.0$/, '') + '兆';
    else if (a >= 1e8)  out = (Math.floor((a / 1e8) * 10) / 10).toFixed(a >= 1e10 ? 0 : 1).replace(/\.0$/, '') + '億';
    else if (a >= 1e4)  out = (Math.floor((a / 1e4) * 10) / 10).toFixed(a >= 1e6 ? 0 : 1).replace(/\.0$/, '') + '万';
    else out = Math.round(a).toLocaleString('ja-JP');
    return (neg ? '-' : '') + out;
  }

  function fmtFull(n) {
    var num = Number(n);
    if (!isFinite(num)) return '0';
    return Math.round(num).toLocaleString('ja-JP');
  }

  // Smooth Ease-Out Counter Roll-Up (Dopamine feedback without screen shake/flash!)
  function rollUp(node, fromVal, toVal, formatter, durMs) {
    if (!node) return;
    var fmt = formatter || fmtCompact;
    var start = performance.now();
    var dur = durMs || 340;
    if (fromVal === toVal) { node.textContent = fmt(toVal); return; }
    function step(ts) {
      var p = Math.min(1, (ts - start) / dur);
      var eased = 1 - Math.pow(1 - p, 3);
      var cur = Math.round(fromVal + (toVal - fromVal) * eased);
      node.textContent = fmt(cur);
      if (p < 1) requestAnimationFrame(step);
      else node.textContent = fmt(toVal);
    }
    requestAnimationFrame(step);
  }

  SL.Sec = {
    sanitizeObject: sanitizeObject,
    clampInt: clampInt,
    clampNum: clampNum,
    sha256: sha256
  };
  SL.DOM = {
    clear: clear,
    txt: txt,
    el: el,
    icon: icon,
    toggle: toggle,
    curSpan: curSpan
  };
  SL.Fmt = {
    compact: fmtCompact,
    full: fmtFull,
    rollUp: rollUp
  };
})(window.SL = window.SL || {});
