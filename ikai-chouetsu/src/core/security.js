(function (global) {
  'use strict';

  // 単一名前空間の安全な初期化
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // =========================================================================
  // 1. 純JS SHA-256 & HMAC-SHA256（file://・HTTP・HTTPS・iOS WKWebView全環境動作）
  // =========================================================================
  const K256 = new Uint32Array([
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
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(str);
    }
    const out = [];
    for (let i = 0; i < str.length; i++) {
      let c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 0x3f));
      else out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 0x3f), 0x80 | (c & 0x3f));
    }
    return new Uint8Array(out);
  }

  function sha256Bytes(bytes) {
    const len = bytes.length;
    const bitLenHi = Math.floor((len * 8) / 0x100000000);
    const bitLenLo = (len * 8) >>> 0;
    const paddedLen = (((len + 9 + 63) >> 6) << 6);
    const buf = new Uint8Array(paddedLen);
    buf.set(bytes, 0);
    buf[len] = 0x80;
    const view = new DataView(buf.buffer);
    view.setUint32(paddedLen - 8, bitLenHi, false);
    view.setUint32(paddedLen - 4, bitLenLo, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let offset = 0; offset < paddedLen; offset += 64) {
      for (let i = 0; i < 16; i++) w[i] = view.getUint32(offset + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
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

    const out = new Uint8Array(32);
    const ov = new DataView(out.buffer);
    ov.setUint32(0, h0, false); ov.setUint32(4, h1, false);
    ov.setUint32(8, h2, false); ov.setUint32(12, h3, false);
    ov.setUint32(16, h4, false); ov.setUint32(20, h5, false);
    ov.setUint32(24, h6, false); ov.setUint32(28, h7, false);
    return out;
  }

  function toHex(bytes) {
    let s = '';
    for (let i = 0; i < bytes.length; i++) s += bytes[i].toString(16).padStart(2, '0');
    return s;
  }

  // 分割導出ソルト（単純文字列露出を避ける）
  function deriveAppSecret() {
    const parts = [0x49, 0x4b, 0x2d, 0x34, 0x52, 0x45, 0x41, 0x4c, 0x4d, 0x2d, 0x39, 0x31, 0x37, 0x41, 0x5f, 0x53, 0x45, 0x41, 0x4c];
    const key = new Uint8Array(parts.length);
    for (let i = 0; i < parts.length; i++) key[i] = parts[i] ^ ((i * 17 + 5) & 0x3f);
    return sha256Bytes(key);
  }

  function hmacSha256Hex(messageStr) {
    const keyBytes = deriveAppSecret();
    const block = new Uint8Array(64);
    block.set(keyBytes, 0);
    const oPad = new Uint8Array(64);
    const iPad = new Uint8Array(64);
    for (let i = 0; i < 64; i++) {
      oPad[i] = block[i] ^ 0x5c;
      iPad[i] = block[i] ^ 0x36;
    }
    const msgBytes = utf8Bytes(messageStr);
    const inner = new Uint8Array(64 + msgBytes.length);
    inner.set(iPad, 0);
    inner.set(msgBytes, 64);
    const innerHash = sha256Bytes(inner);
    const outer = new Uint8Array(64 + 32);
    outer.set(oPad, 0);
    outer.set(innerHash, 64);
    return toHex(sha256Bytes(outer));
  }

  // 定数時間文字列比較（タイミング攻撃防止）
  function timingSafeEqual(a, b) {
    if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
    let diff = 0;
    for (let i = 0; i < a.length; i++) diff |= (a.charCodeAt(i) ^ b.charCodeAt(i));
    return diff === 0;
  }

  // =========================================================================
  // 2. 難読化エンコード＆プロトタイプ汚染防止 JSON パーサー
  // =========================================================================
  function xorStream(bytes, saltHex) {
    const seed = sha256Bytes(utf8Bytes(saltHex + ':IK-STREAM'));
    const out = new Uint8Array(bytes.length);
    for (let i = 0; i < bytes.length; i++) {
      out[i] = bytes[i] ^ seed[i & 31] ^ ((i * 13) & 0xff);
    }
    return out;
  }

  function bytesToBase64(bytes) {
    let bin = '';
    const chunk = 0x4000;
    for (let i = 0; i < bytes.length; i += chunk) {
      bin += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(bin);
  }

  function base64ToBytes(b64) {
    const bin = atob(b64);
    const out = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function stripDangerousKeys(obj, depth) {
    if (depth > 12 || obj === null || typeof obj !== 'object') return obj;
    if (Array.isArray(obj)) {
      return obj.map((item) => stripDangerousKeys(item, depth + 1));
    }
    const clean = Object.create(null);
    const keys = Object.keys(obj);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') continue;
      clean[k] = stripDangerousKeys(obj[k], depth + 1);
    }
    return clean;
  }

  function safeJsonParse(raw) {
    if (typeof raw !== 'string' || raw.length > 1500000) return null;
    try {
      const parsed = JSON.parse(raw);
      return stripDangerousKeys(parsed, 0);
    } catch (_) {
      return null;
    }
  }

  // セーブ封筒の作成（HMAC-SHA256署名＋暗号難読化）
  function sealSave(payloadObj) {
    const ts = Date.now();
    const nonce = ((Math.random() * 0xffffffff) >>> 0).toString(16).padStart(8, '0');
    const json = JSON.stringify(payloadObj);
    const plainBytes = utf8Bytes(json);
    const cipherBytes = xorStream(plainBytes, nonce);
    const b64 = bytesToBase64(cipherBytes);
    const canonical = 'IK1|' + ts + '|' + nonce + '|' + b64;
    const sig = hmacSha256Hex(canonical);
    return JSON.stringify({ v: 1, ts: ts, n: nonce, p: b64, s: sig });
  }

  // セーブ封筒の検証と復号
  function openSave(sealedStr) {
    const env = safeJsonParse(sealedStr);
    if (!env || env.v !== 1 || typeof env.p !== 'string' || typeof env.s !== 'string' || typeof env.n !== 'string') {
      return { ok: false, reason: 'format' };
    }
    const canonical = 'IK1|' + env.ts + '|' + env.n + '|' + env.p;
    const expected = hmacSha256Hex(canonical);
    if (!timingSafeEqual(expected, env.s)) {
      return { ok: false, reason: 'tampered' };
    }
    try {
      const cipherBytes = base64ToBytes(env.p);
      const plainBytes = xorStream(cipherBytes, env.n);
      const json = (typeof TextDecoder !== 'undefined')
        ? new TextDecoder().decode(plainBytes)
        : decodeURIComponent(escape(String.fromCharCode.apply(null, plainBytes)));
      const data = safeJsonParse(json);
      if (!data) return { ok: false, reason: 'corrupt' };
      return { ok: true, data: data, savedAt: Number(env.ts) || 0 };
    } catch (_) {
      return { ok: false, reason: 'decode' };
    }
  }

  // 時計改ざん検証（巻き戻し・異常な未来設定を検知し上限24時間にクランプ）
  function validateElapsedSeconds(lastRealTs, nowTs) {
    if (!Number.isFinite(lastRealTs) || !Number.isFinite(nowTs) || lastRealTs <= 0) {
      return { seconds: 0, anomaly: false };
    }
    const diffMs = nowTs - lastRealTs;
    // 60秒以上の巻き戻しは時計改ざん・異常と判定
    if (diffMs < -60000) {
      return { seconds: 0, anomaly: true };
    }
    // 30日超の突発ジャンプは異常とみなして無効化
    if (diffMs > 30 * 86400 * 1000) {
      return { seconds: 0, anomaly: true };
    }
    // 正常範囲は最大24時間分までオフライン進行を認める
    const clampedSec = Math.max(0, Math.min(Math.floor(diffMs / 1000), 86400));
    return { seconds: clampedSec, anomaly: false };
  }

  // =========================================================================
  // 3. IndexedDB + localStorage 二重永続化ストレージ（Capacitor移行容易な抽象層）
  // =========================================================================
  const DB_NAME = 'ikai_chouetsu_vault';
  const STORE_NAME = 'records';
  const KEY_MAIN = 'ik_save_main_v1';
  const KEY_BACKUP = 'ik_save_bak_v1';

  function openIdb() {
    return new Promise((resolve) => {
      if (typeof indexedDB === 'undefined') {
        resolve(null);
        return;
      }
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = function () {
          const db = req.result;
          if (!db.objectStoreNames.contains(STORE_NAME)) {
            db.createObjectStore(STORE_NAME);
          }
        };
        req.onsuccess = function () { resolve(req.result); };
        req.onerror = function () { resolve(null); };
      } catch (_) {
        resolve(null);
      }
    });
  }

  async function idbPut(key, val) {
    const db = await openIdb();
    if (!db) return false;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readwrite');
        tx.objectStore(STORE_NAME).put(val, key);
        tx.oncomplete = function () { db.close(); resolve(true); };
        tx.onerror = function () { db.close(); resolve(false); };
      } catch (_) {
        try { db.close(); } catch (__) {}
        resolve(false);
      }
    });
  }

  async function idbGet(key) {
    const db = await openIdb();
    if (!db) return null;
    return new Promise((resolve) => {
      try {
        const tx = db.transaction(STORE_NAME, 'readonly');
        const req = tx.objectStore(STORE_NAME).get(key);
        req.onsuccess = function () { db.close(); resolve(req.result || null); };
        req.onerror = function () { db.close(); resolve(null); };
      } catch (_) {
        try { db.close(); } catch (__) {}
        resolve(null);
      }
    });
  }

  const Storage = {
    async save(payloadObj) {
      const sealed = sealSave(payloadObj);
      // Capacitor ネイティブ Preferences が存在すればそちらも優先利用
      try {
        if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Preferences) {
          await global.Capacitor.Plugins.Preferences.set({ key: KEY_MAIN, value: sealed });
        }
      } catch (_) {}
      // localStorage（前世代をバックアップへ退避してから主領域へ保存）
      try {
        const prev = global.localStorage.getItem(KEY_MAIN);
        if (prev) global.localStorage.setItem(KEY_BACKUP, prev);
        global.localStorage.setItem(KEY_MAIN, sealed);
      } catch (_) {}
      // IndexedDB 永続化（iOS PWA 大容量・安定保存）
      await idbPut(KEY_MAIN, sealed);
      return true;
    },

    async load() {
      const candidates = [];
      try {
        if (global.Capacitor && global.Capacitor.Plugins && global.Capacitor.Plugins.Preferences) {
          const r = await global.Capacitor.Plugins.Preferences.get({ key: KEY_MAIN });
          if (r && r.value) candidates.push(r.value);
        }
      } catch (_) {}
      const idbVal = await idbGet(KEY_MAIN);
      if (idbVal) candidates.push(idbVal);
      try {
        const lsMain = global.localStorage.getItem(KEY_MAIN);
        if (lsMain) candidates.push(lsMain);
        const lsBak = global.localStorage.getItem(KEY_BACKUP);
        if (lsBak) candidates.push(lsBak);
      } catch (_) {}

      let sawTampered = false;
      for (let i = 0; i < candidates.length; i++) {
        const res = openSave(candidates[i]);
        if (res.ok) {
          return { ok: true, data: res.data, savedAt: res.savedAt, recovered: i > 0 };
        }
        if (res.reason === 'tampered') sawTampered = true;
      }
      return { ok: false, data: null, tampered: sawTampered };
    },

    async clearAll() {
      try {
        global.localStorage.removeItem(KEY_MAIN);
        global.localStorage.removeItem(KEY_BACKUP);
      } catch (_) {}
      await idbPut(KEY_MAIN, '');
    },

    exportCode(payloadObj) {
      return sealSave(payloadObj);
    },

    importCode(codeStr) {
      return openSave((codeStr || '').trim());
    }
  };

  // =========================================================================
  // 4. XSS完全防御 DOM / SVG 安全ビルダー（innerHTML使用ゼロ）
  // =========================================================================
  const ALLOWED_SVG_TAGS = new Set([
    'svg', 'g', 'path', 'circle', 'ellipse', 'rect', 'polygon', 'polyline', 'line', 'defs', 'linearGradient', 'stop'
  ]);
  const ALLOWED_SVG_ATTRS = new Set([
    'viewBox', 'width', 'height', 'class', 'fill', 'stroke', 'stroke-width', 'stroke-dasharray',
    'stroke-linecap', 'stroke-linejoin', 'opacity', 'cx', 'cy', 'r', 'rx', 'ry', 'x', 'y',
    'x1', 'y1', 'x2', 'y2', 'points', 'd', 'transform', 'id', 'offset', 'stop-color', 'aria-hidden'
  ]);

  function clearEl(node) {
    while (node && node.firstChild) node.removeChild(node.firstChild);
  }

  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = attrs[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'className') node.className = String(v);
        else if (k === 'text') node.textContent = String(v);
        else if (k === 'dataset' && typeof v === 'object') {
          const dKeys = Object.keys(v);
          for (let j = 0; j < dKeys.length; j++) node.dataset[dKeys[j]] = String(v[dKeys[j]]);
        } else if (k === 'style' && typeof v === 'object') {
          const sKeys = Object.keys(v);
          for (let j = 0; j < sKeys.length; j++) node.style.setProperty(sKeys[j], String(v[sKeys[j]]));
        } else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'disabled') {
          node.disabled = Boolean(v);
        } else {
          node.setAttribute(k, String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      const arr = Array.isArray(children) ? children : [children];
      for (let i = 0; i < arr.length; i++) {
        const c = arr[i];
        if (c === undefined || c === null || c === false) continue;
        if (typeof c === 'string' || typeof c === 'number') {
          node.appendChild(document.createTextNode(String(c)));
        } else if (c instanceof Node) {
          node.appendChild(c);
        }
      }
    }
    return node;
  }

  function svgEl(tag, attrs, children) {
    if (!ALLOWED_SVG_TAGS.has(tag)) throw new Error('Disallowed SVG tag');
    const node = document.createElementNS('http://www.w3.org/2000/svg', tag);
    if (attrs) {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        if (!ALLOWED_SVG_ATTRS.has(k)) continue;
        const v = String(attrs[k]);
        if (/javascript:|data:|expression\(/i.test(v)) continue;
        node.setAttribute(k, v);
      }
    }
    if (children) {
      const arr = Array.isArray(children) ? children : [children];
      for (let i = 0; i < arr.length; i++) {
        if (arr[i] instanceof Node) node.appendChild(arr[i]);
      }
    }
    return node;
  }

  function clampNum(v, min, max, fallback) {
    const n = Number(v);
    if (!Number.isFinite(n)) return fallback;
    return Math.max(min, Math.min(max, n));
  }

  NS.Security = Object.freeze({
    hmacSha256Hex,
    timingSafeEqual,
    safeJsonParse,
    sealSave,
    openSave,
    validateElapsedSeconds,
    Storage,
    clearEl,
    el,
    svgEl,
    clampNum
  });
})(window);
