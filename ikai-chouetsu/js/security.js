/* ============================================================================
   security.js — Strict XSS, Prototype Pollution & SHA-256 Integrity Utilities
   - Pure JS FIPS 180-2 SHA-256 (guaranteed verification even under file://!)
   - Recursive prototype-pollution key rejection (__proto__/constructor/prototype)
   - Safe DOM builder using textContent / setAttribute only (ZERO innerHTML!)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_JSON_DEPTH = 12;
  const MAX_IMPORT_BYTES = 262144; // 256 KB hard cap against memory DoS

  /* ---------- Pure JS SHA-256 (FIPS 180-2, UTF-8 aware) ---------- */
  const K256 = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ]);

  function utf8Bytes(str) {
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(String(str));
    }
    const out = [];
    const s = String(str);
    for (let i = 0; i < s.length; i++) {
      let c = s.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < s.length) {
        const c2 = s.charCodeAt(++i);
        const cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return new Uint8Array(out);
  }

  function sha256HexSync(input) {
    const bytes = utf8Bytes(input);
    const bitLen = bytes.length * 8;
    const totalLen = Math.ceil((bytes.length + 9) / 64) * 64;
    const buf = new Uint8Array(totalLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const view = new DataView(buf.buffer);
    const hi = Math.floor(bitLen / 0x100000000);
    const lo = bitLen >>> 0;
    view.setUint32(totalLen - 8, hi, false);
    view.setUint32(totalLen - 4, lo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < totalLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ ((~e) & g);
        const temp1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const temp2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + temp1) >>> 0;
        d = c; c = b; b = a; a = (temp1 + temp2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    return [h0, h1, h2, h3, h4, h5, h6, h7].map((v) => v.toString(16).padStart(8, '0')).join('');
  }

  // Constant-time string comparison for integrity tag check
  function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return diff === 0;
  }

  /* ---------- Prototype-pollution-safe JSON parsing ---------- */
  function scrubNode(val, depth) {
    if (depth > MAX_JSON_DEPTH) throw new Error('DEPTH_LIMIT');
    if (val === null || typeof val === 'boolean' || typeof val === 'string') return val;
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (Array.isArray(val)) {
      if (val.length > 5000) throw new Error('ARRAY_LIMIT');
      const arr = new Array(val.length);
      for (let i = 0; i < val.length; i++) arr[i] = scrubNode(val[i], depth + 1);
      return arr;
    }
    if (typeof val === 'object') {
      const clean = Object.create(null);
      const keys = Object.keys(val);
      if (keys.length > 1000) throw new Error('KEY_LIMIT');
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (FORBIDDEN_KEYS.has(k)) throw new Error('FORBIDDEN_KEY');
        if (Object.prototype.hasOwnProperty.call(val, k)) {
          clean[k] = scrubNode(val[k], depth + 1);
        }
      }
      return clean;
    }
    throw new Error('UNSUPPORTED_TYPE');
  }

  function safeJsonParse(raw, maxBytes) {
    if (typeof raw !== 'string') return { ok: false, error: 'INVALID_TYPE' };
    const limit = maxBytes || MAX_IMPORT_BYTES;
    if (utf8Bytes(raw).length > limit) return { ok: false, error: 'SIZE_LIMIT' };
    // Fast pre-check for literal dangerous keys in JSON text
    if (/\"(?:__proto__|constructor|prototype)\"\s*:/.test(raw)) {
      return { ok: false, error: 'FORBIDDEN_KEY' };
    }
    try {
      const parsed = JSON.parse(raw);
      return { ok: true, value: scrubNode(parsed, 0) };
    } catch (e) {
      return { ok: false, error: e && e.message ? e.message : 'PARSE_ERROR' };
    }
  }

  /* ---------- Numeric & string sanitizers ---------- */
  function clampInt(v, min, max, fallback) {
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return fallback;
    const t = Math.trunc(n);
    return t < min ? min : t > max ? max : t;
  }

  function clampNum(v, min, max, fallback) {
    const n = typeof v === 'number' ? v : Number(v);
    if (!Number.isFinite(n)) return fallback;
    return n < min ? min : n > max ? max : n;
  }

  function sanitizeLabel(str, maxLen, fallback) {
    if (typeof str !== 'string') return fallback;
    // Strip control chars, bidi overrides, and angle/quote markup chars for clean display
    const cleaned = str
      .replace(/[\u0000-\u001f\u007f-\u009f\u202a-\u202e\u2066-\u2069]/g, '')
      .replace(/[<>`"'\\]/g, '')
      .trim();
    if (!cleaned) return fallback;
    return Array.from(cleaned).slice(0, maxLen).join('');
  }

  function hasOwn(obj, key) {
    return obj !== null && obj !== undefined && Object.prototype.hasOwnProperty.call(obj, key);
  }

  /* ---------- Safe DOM Element Builder (ZERO innerHTML!) ---------- */
  const BLOCKED_ATTR = /^on/i;
  function el(tag, props, children) {
    const node = document.createElement(tag);
    if (props) {
      const keys = Object.keys(props);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = props[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'className' || k === 'class') {
          node.className = String(v);
        } else if (k === 'text') {
          node.textContent = String(v);
        } else if (k === 'disabled') {
          node.disabled = Boolean(v);
        } else if (k === 'value') {
          node.value = String(v);
        } else if (k === 'type') {
          node.type = String(v);
        } else if (k === 'style' && typeof v === 'object') {
          const sk = Object.keys(v);
          for (let j = 0; j < sk.length; j++) node.style[sk[j]] = v[sk[j]];
        } else if (k === 'dataset' && typeof v === 'object') {
          const dk = Object.keys(v);
          for (let j = 0; j < dk.length; j++) node.dataset[dk[j]] = String(v[dk[j]]);
        } else if (k === 'on' && typeof v === 'object') {
          const ek = Object.keys(v);
          for (let j = 0; j < ek.length; j++) {
            const handler = v[ek[j]];
            if (typeof handler === 'function') node.addEventListener(ek[j], handler);
          }
        } else if (!BLOCKED_ATTR.test(k) && k !== 'href' && k !== 'src') {
          node.setAttribute(k, v === true ? '' : String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      appendChildren(node, children);
    }
    return node;
  }

  function appendChildren(parent, children) {
    if (Array.isArray(children)) {
      for (let i = 0; i < children.length; i++) appendChildren(parent, children[i]);
    } else if (children instanceof Node) {
      parent.appendChild(children);
    } else if (children !== undefined && children !== null && children !== false) {
      parent.appendChild(document.createTextNode(String(children)));
    }
  }

  function clearNode(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  IKAI.sec = Object.freeze({
    MAX_IMPORT_BYTES,
    sha256HexSync,
    timingSafeEqual,
    safeJsonParse,
    clampInt,
    clampNum,
    sanitizeLabel,
    hasOwn,
    el,
    clearNode,
  });
})();
