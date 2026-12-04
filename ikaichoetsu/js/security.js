/* 異界超越 — セキュリティ基盤（XSS防止・Prototype汚染防御・SHA-256整合性・時刻検証） */
'use strict';

window.IC = window.IC || {};

window.IC.Security = (function () {
  const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
  const MAX_IMPORT_BYTES = 262144; // 256 KB 上限

  // HTML文字列挿入を一切使わない安全 DOM 生成ヘルパー
  function el(tag, attrs, children) {
    const node = document.createElement(tag);
    if (attrs && typeof attrs === 'object') {
      const keys = Object.keys(attrs);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const v = attrs[k];
        if (v === undefined || v === null || v === false) continue;
        if (k === 'class' || k === 'className') {
          node.className = String(v);
        } else if (k === 'text') {
          node.textContent = String(v);
        } else if (k === 'dataset' && typeof v === 'object') {
          const dks = Object.keys(v);
          for (let j = 0; j < dks.length; j++) {
            const dk = dks[j];
            if (!FORBIDDEN_KEYS.has(dk) && v[dk] !== undefined && v[dk] !== null) {
              node.dataset[dk] = String(v[dk]);
            }
          }
        } else if (k === 'style' && typeof v === 'object') {
          const sks = Object.keys(v);
          for (let j = 0; j < sks.length; j++) {
            const sk = sks[j];
            if (!FORBIDDEN_KEYS.has(sk)) {
              node.style[sk] = String(v[sk]);
            }
          }
        } else if (k.startsWith('on') && typeof v === 'function') {
          node.addEventListener(k.slice(2).toLowerCase(), v);
        } else if (k === 'disabled' || k === 'hidden' || k === 'checked' || k === 'readonly') {
          node[k] = Boolean(v);
        } else if (k === 'value') {
          node.value = String(v);
        } else if (k === 'href' || k === 'src') {
          const sv = String(v);
          // 外部URLや javascript: スキームを拒否
          if (/^(assets\/|data:image\/png;base64,)/.test(sv)) {
            node.setAttribute(k, sv);
          }
        } else {
          node.setAttribute(k, v === true ? '' : String(v));
        }
      }
    }
    if (children !== undefined && children !== null) {
      appendChildSafe(node, children);
    }
    return node;
  }

  function appendChildSafe(parent, child) {
    if (child === undefined || child === null || child === false) return;
    if (Array.isArray(child)) {
      for (let i = 0; i < child.length; i++) appendChildSafe(parent, child[i]);
    } else if (child instanceof Node) {
      parent.appendChild(child);
    } else {
      parent.appendChild(document.createTextNode(String(child)));
    }
  }

  function clearEl(node) {
    while (node.firstChild) node.removeChild(node.firstChild);
  }

  // 安全な文字列正規化（制御文字除去・最大長制限）
  function cleanText(raw, maxLen) {
    if (typeof raw !== 'string') return '';
    return raw.replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, maxLen || 32);
  }

  function clampInt(raw, min, max, fallback) {
    const n = Number(raw);
    if (!Number.isFinite(n)) return fallback;
    const i = Math.trunc(n);
    if (i < min) return min;
    if (i > max) return max;
    return i;
  }

  // Prototype Pollution を構造的に排除する安全 JSON パース
  function safeJsonParse(str, maxBytes) {
    if (typeof str !== 'string') return { ok: false, reason: 'invalid-type' };
    const limit = maxBytes || MAX_IMPORT_BYTES;
    if (str.length > limit) return { ok: false, reason: 'too-large' };
    try {
      const parsed = JSON.parse(str, function (key, val) {
        if (FORBIDDEN_KEYS.has(key)) return undefined;
        return val;
      });
      return { ok: true, value: stripProtoDeep(parsed, 0) };
    } catch {
      return { ok: false, reason: 'parse-error' };
    }
  }

  function stripProtoDeep(val, depth) {
    if (depth > 12) return null;
    if (val === null || typeof val !== 'object') return val;
    if (Array.isArray(val)) {
      const arr = new Array(val.length);
      for (let i = 0; i < val.length; i++) arr[i] = stripProtoDeep(val[i], depth + 1);
      return arr;
    }
    const clean = Object.create(null);
    const keys = Object.keys(val);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (!Object.prototype.hasOwnProperty.call(val, k) || FORBIDDEN_KEYS.has(k)) continue;
      clean[k] = stripProtoDeep(val[k], depth + 1);
    }
    return clean;
  }

  // 純JS SHA-256（HTTPS外の file:// 直開きでも同一ハッシュで整合性検証可能）
  const K256 = new Uint32Array([
    0x428a2f98,0x71374491,0xb5c0fbcf,0xe9b5dba5,0x3956c25b,0x59f111f1,0x923f82a4,0xab1c5ed5,
    0xd807aa98,0x12835b01,0x243185be,0x550c7dc3,0x72be5d74,0x80deb1fe,0x9bdc06a7,0xc19bf174,
    0xe49b69c1,0xefbe4786,0x0fc19dc6,0x240ca1cc,0x2de92c6f,0x4a7484aa,0x5cb0a9dc,0x76f988da,
    0x983e5152,0xa831c66d,0xb00327c8,0xbf597fc7,0xc6e00bf3,0xd5a79147,0x06ca6351,0x14292967,
    0x27b70a85,0x2e1b2138,0x4d2c6dfc,0x53380d13,0x650a7354,0x766a0abb,0x81c2c92e,0x92722c85,
    0xa2bfe8a1,0xa81a664b,0xc24b8b70,0xc76c51a3,0xd192e819,0xd6990624,0xf40e3585,0x106aa070,
    0x19a4c116,0x1e376c08,0x2748774c,0x34b0bcb5,0x391c0cb3,0x4ed8aa4a,0x5b9cca4f,0x682e6ff3,
    0x748f82ee,0x78a5636f,0x84c87814,0x8cc70208,0x90befffa,0xa4506ceb,0xbef9a3f7,0xc67178f2
  ]);

  function sha256HexSync(input) {
    const bytes = new TextEncoder().encode(String(input));
    const bitLen = bytes.length * 8;
    const padLen = ((bytes.length + 9 + 63) & ~63);
    const buf = new Uint8Array(padLen);
    buf.set(bytes);
    buf[bytes.length] = 0x80;
    const dv = new DataView(buf.buffer);
    dv.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
    dv.setUint32(padLen - 4, bitLen >>> 0, false);

    let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
    let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
    const w = new Uint32Array(64);

    for (let off = 0; off < padLen; off += 64) {
      for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
      for (let i = 16; i < 64; i++) {
        const s0 = ((w[i - 15] >>> 7) | (w[i - 15] << 25)) ^ ((w[i - 15] >>> 18) | (w[i - 15] << 14)) ^ (w[i - 15] >>> 3);
        const s1 = ((w[i - 2] >>> 17) | (w[i - 2] << 15)) ^ ((w[i - 2] >>> 19) | (w[i - 2] << 13)) ^ (w[i - 2] >>> 10);
        w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
      }
      let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
      for (let i = 0; i < 64; i++) {
        const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
        const ch = (e & f) ^ (~e & g);
        const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
        const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
        const maj = (a & b) ^ (a & c) ^ (b & c);
        const t2 = (S0 + maj) >>> 0;
        h = g; g = f; f = e; e = (d + t1) >>> 0;
        d = c; c = b; b = a; a = (t1 + t2) >>> 0;
      }
      h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
      h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
    }
    const hs = [h0, h1, h2, h3, h4, h5, h6, h7];
    let hex = '';
    for (let i = 0; i < 8; i++) hex += hs[i].toString(16).padStart(8, '0');
    return hex;
  }

  // セキュアコンテキストでは SubtleCrypto も併用検証可能
  async function verifySubtleSha256(input, expectedHex) {
    if (window.crypto && window.crypto.subtle && window.isSecureContext) {
      try {
        const buf = await window.crypto.subtle.digest('SHA-256', new TextEncoder().encode(String(input)));
        const arr = new Uint8Array(buf);
        let hex = '';
        for (let i = 0; i < arr.length; i++) hex += arr[i].toString(16).padStart(2, '0');
        return hex === expectedHex;
      } catch {
        return sha256HexSync(input) === expectedHex;
      }
    }
    return sha256HexSync(input) === expectedHex;
  }

  // 遠征報酬の端末時計改ざん（巻き戻し・未来ジャンプ）検証
  function safeElapsedMs(nowMs, startMs, maxSeenMs, capMs) {
    if (!Number.isFinite(nowMs) || !Number.isFinite(startMs)) return { elapsed: 0, anomaly: true };
    const safeMax = Number.isFinite(maxSeenMs) ? maxSeenMs : startMs;
    // 60秒を超える過去への巻き戻し検知時は加算しない
    if (nowMs < safeMax - 60000) {
      return { elapsed: 0, anomaly: true, reason: 'rollback' };
    }
    const raw = nowMs - startMs;
    if (raw <= 0) return { elapsed: 0, anomaly: false };
    // 30日を超える異常未来ジャンプは疑義扱い＋上限キャップ
    const maxReasonable = 30 * 24 * 3600 * 1000;
    if (raw > maxReasonable) {
      return { elapsed: Math.min(capMs, 0), anomaly: true, reason: 'jump' };
    }
    return { elapsed: Math.min(raw, capMs), anomaly: false };
  }

  return Object.freeze({
    el,
    clearEl,
    cleanText,
    clampInt,
    safeJsonParse,
    sha256HexSync,
    verifySubtleSha256,
    safeElapsedMs,
    MAX_IMPORT_BYTES
  });
})();
