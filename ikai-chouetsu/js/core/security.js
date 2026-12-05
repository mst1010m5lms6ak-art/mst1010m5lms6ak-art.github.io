/* 異界超越 — Security layer: Pure-JS SHA-256 (file:// safe), prototype-pollution guard, strict JSON validation */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var CFG = IKAI.CONFIG;

  var FORBIDDEN_KEYS = Object.freeze({
    '__proto__': 1,
    'constructor': 1,
    'prototype': 1
  });

  // Pure-JS SHA-256 (FIPS 180-4) — works identically on file://, Safari PWA, and WKWebView without crypto.subtle
  var K = new Uint32Array([
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ]);

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) {
        out.push(c);
      } else if (c < 0x800) {
        out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + (((c & 0x3ff) << 10) | (c2 & 0x3ff));
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
      } else {
        out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
      }
    }
    return out;
  }

  function sha256(str) {
    var bytes = utf8Bytes(String(str));
    var bitLen = bytes.length * 8;
    bytes.push(0x80);
    while ((bytes.length % 64) !== 56) bytes.push(0);
    var hiLen = Math.floor(bitLen / 0x100000000);
    var loLen = bitLen >>> 0;
    bytes.push((hiLen >>> 24) & 0xff, (hiLen >>> 16) & 0xff, (hiLen >>> 8) & 0xff, hiLen & 0xff);
    bytes.push((loLen >>> 24) & 0xff, (loLen >>> 16) & 0xff, (loLen >>> 8) & 0xff, loLen & 0xff);

    var h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    var h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    var w = new Uint32Array(64);

    for (var off = 0; off < bytes.length; off += 64) {
      var i;
      for (i = 0; i < 16; i++) {
        var j = off + i * 4;
        w[i] = ((bytes[j] << 24) | (bytes[j + 1] << 16) | (bytes[j + 2] << 8) | bytes[j + 3]) >>> 0;
      }
      for (i = 16; i < 64; i++) {
        var s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        var s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      var a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (i = 0; i < 64; i++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        var ch = (e & f) ^ ((~e) & g);
        var t1 = (h + S1 + ch + K[i] + w[i]) >>> 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    var parts = [h0, h1, h2, h3, h4, h5, h6, h7];
    var hex = '';
    for (var p = 0; p < 8; p++) hex += ('00000000' + parts[p].toString(16)).slice(-8);
    return hex;
  }

  function sanitizeTree(val, depth) {
    if (depth > CFG.MAX_JSON_DEPTH) throw new Error('DEPTH_LIMIT');
    if (val === null || typeof val === 'boolean' || typeof val === 'string') return val;
    if (typeof val === 'number') return Number.isFinite(val) ? val : 0;
    if (Array.isArray(val)) {
      var arr = [];
      for (var i = 0; i < val.length; i++) arr.push(sanitizeTree(val[i], depth + 1));
      return arr;
    }
    if (typeof val === 'object') {
      var obj = Object.create(null);
      var keys = Object.keys(val);
      for (var k = 0; k < keys.length; k++) {
        var key = keys[k];
        if (FORBIDDEN_KEYS[key]) throw new Error('FORBIDDEN_KEY');
        if (!Object.prototype.hasOwnProperty.call(val, key)) continue;
        obj[key] = sanitizeTree(val[key], depth + 1);
      }
      return obj;
    }
    return null;
  }

  function safeParse(raw, maxBytes) {
    if (typeof raw !== 'string') return { ok: false, reason: 'NOT_STRING' };
    var limit = maxBytes || CFG.MAX_IMPORT_BYTES;
    if (raw.length === 0 || raw.length > limit) return { ok: false, reason: 'SIZE_LIMIT' };
    try {
      var parsed = JSON.parse(raw);
      var clean = sanitizeTree(parsed, 0);
      return { ok: true, value: clean };
    } catch (e) {
      return { ok: false, reason: e && e.message ? e.message : 'PARSE_ERROR' };
    }
  }

  function clampInt(v, min, max, fallback) {
    if (typeof v !== 'number' || !Number.isFinite(v)) return fallback;
    var n = Math.floor(v);
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function safeStr(v, maxLen, fallback) {
    if (typeof v !== 'string') return fallback;
    var s = v.replace(/[\u0000-\u001f\u007f]/g, '').trim();
    return s.length > maxLen ? s.slice(0, maxLen) : (s || fallback);
  }

  function sealEnvelope(schemaVersion, revision, payload) {
    var body = JSON.stringify(payload);
    var hash = sha256('IKAI:' + schemaVersion + ':' + revision + ':' + body);
    return JSON.stringify({
      m: 'IKAI_RECORD',
      sv: schemaVersion,
      rev: revision,
      ts: Date.now(),
      h: hash,
      d: body
    });
  }

  function openEnvelope(raw) {
    var parsed = safeParse(raw, CFG.MAX_IMPORT_BYTES);
    if (!parsed.ok || !parsed.value || typeof parsed.value !== 'object') return { ok: false, reason: 'CORRUPT' };
    var env = parsed.value;
    if (env.m !== 'IKAI_RECORD' || typeof env.d !== 'string' || typeof env.h !== 'string') {
      return { ok: false, reason: 'FORMAT' };
    }
    var sv = clampInt(env.sv, 1, 9999, 0);
    var rev = clampInt(env.rev, 0, 999999999, -1);
    if (sv <= 0 || rev < 0) return { ok: false, reason: 'HEADER' };
    var expected = sha256('IKAI:' + sv + ':' + rev + ':' + env.d);
    if (expected !== env.h) return { ok: false, reason: 'CHECKSUM' };
    if (sv > CFG.SCHEMA_VERSION) {
      return { ok: false, reason: 'FUTURE_SCHEMA', schemaVersion: sv, revision: rev };
    }
    var inner = safeParse(env.d, CFG.MAX_IMPORT_BYTES);
    if (!inner.ok || !inner.value || typeof inner.value !== 'object') return { ok: false, reason: 'PAYLOAD' };
    return { ok: true, schemaVersion: sv, revision: rev, ts: clampInt(env.ts, 0, 9e15, 0), data: inner.value };
  }

  function pickAllowed(src, allowedList) {
    var out = Object.create(null);
    if (!src || typeof src !== 'object') return out;
    for (var i = 0; i < allowedList.length; i++) {
      var k = allowedList[i];
      if (!FORBIDDEN_KEYS[k] && Object.prototype.hasOwnProperty.call(src, k)) {
        out[k] = src[k];
      }
    }
    return out;
  }

  IKAI.SEC = Object.freeze({
    sha256: sha256,
    safeParse: safeParse,
    clampInt: clampInt,
    safeStr: safeStr,
    sealEnvelope: sealEnvelope,
    openEnvelope: openEnvelope,
    pickAllowed: pickAllowed
  });
})(window);
