window.Sloppers.define("core/security", function () {
  "use strict";

  const FORBIDDEN_KEYS = Object.freeze({
    __proto__: true,
    constructor: true,
    prototype: true
  });

  const MAX_JSON_BYTES = 2 * 1024 * 1024;
  const CONTROL_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u200B-\u200F\u202A-\u202E\uFEFF]/g;

  function sanitizeObject(value, depth) {
    const d = depth || 0;
    if (d > 14 || value === null || value === undefined) return value;
    if (typeof value !== "object") return value;
    if (Array.isArray(value)) {
      const outArr = [];
      for (let i = 0; i < value.length; i++) {
        outArr.push(sanitizeObject(value[i], d + 1));
      }
      return outArr;
    }
    const clean = Object.create(null);
    const keys = Object.keys(value);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      if (FORBIDDEN_KEYS[k]) continue;
      clean[k] = sanitizeObject(value[k], d + 1);
    }
    return clean;
  }

  function safeJsonParse(rawText) {
    if (typeof rawText !== "string") return { ok: false, error: "文字列データではありません" };
    if (rawText.length === 0 || rawText.length > MAX_JSON_BYTES) {
      return { ok: false, error: "データサイズが許容範囲外です" };
    }
    try {
      const parsed = JSON.parse(rawText);
      return { ok: true, value: sanitizeObject(parsed, 0) };
    } catch (_err) {
      return { ok: false, error: "JSON形式が破損しています" };
    }
  }

  function fnv1a(str, seed) {
    let h = seed >>> 0;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193) >>> 0;
    }
    return h.toString(16).padStart(8, "0");
  }

  function computeSignature(payloadStr) {
    const a = fnv1a("SLP_A|" + payloadStr, 0x811c9dc5);
    const b = fnv1a(payloadStr + "|SLP_B", 0x9e3779b1);
    return a + b;
  }

  function verifySignature(payloadStr, sig) {
    if (typeof sig !== "string" || sig.length !== 16) return false;
    const expected = computeSignature(payloadStr);
    let diff = 0;
    for (let i = 0; i < 16; i++) {
      diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
    }
    return diff === 0;
  }

  function clampNum(val, min, max, fallback) {
    const n = Number(val);
    if (!Number.isFinite(n)) return fallback;
    if (n < min) return min;
    if (n > max) return max;
    return n;
  }

  function clampInt(val, min, max, fallback) {
    return Math.floor(clampNum(val, min, max, fallback));
  }

  function sanitizeText(val, maxLen) {
    if (typeof val !== "string") return "";
    const cleaned = val.replace(CONTROL_RE, "");
    return maxLen ? cleaned.slice(0, maxLen) : cleaned;
  }

  return {
    sanitizeObject: sanitizeObject,
    safeJsonParse: safeJsonParse,
    computeSignature: computeSignature,
    verifySignature: verifySignature,
    clampNum: clampNum,
    clampInt: clampInt,
    sanitizeText: sanitizeText
  };
});
