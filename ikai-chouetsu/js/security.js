'use strict';

// =========================================================================
// セキュリティ・データ保全モジュール
// - 純JS SHA-256 / HMAC-SHA256 によるオフライン改ざん検知
// - Prototype Pollution 完全防御（禁止キーの除去）
// - 時刻巻き戻し・未来操作検知（放置報酬改ざん対策）
// - 将来のiOSネイティブ移行（Keychain/Preferences）対応ストレージ抽象化
// =========================================================================

const STORAGE_KEY = 'realm_nexus_save_v1';
const SIGN_PEPPER = 'RNX::4ASPECT::2026::INTEGRITY::KEY_V1';
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);

// 純JS SHA-256（全コンテキストで動作する決定論的ハッシュ）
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

function rotr(x, n) {
  return (x >>> n) | (x << (32 - n));
}

function sha256Bytes(bytes) {
  const len = bytes.length;
  const bitLenHi = Math.floor((len * 8) / 0x100000000);
  const bitLenLo = (len * 8) >>> 0;
  const paddedLen = ((len + 9 + 63) >> 6) << 6;
  const msg = new Uint8Array(paddedLen);
  msg.set(bytes);
  msg[len] = 0x80;
  const dv = new DataView(msg.buffer);
  dv.setUint32(paddedLen - 8, bitLenHi, false);
  dv.setUint32(paddedLen - 4, bitLenLo, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let off = 0; off < paddedLen; off += 64) {
    for (let i = 0; i < 16; i++) w[i] = dv.getUint32(off + i * 4, false);
    for (let i = 16; i < 64; i++) {
      const s0 = rotr(w[i - 15], 7) ^ rotr(w[i - 15], 18) ^ (w[i - 15] >>> 3);
      const s1 = rotr(w[i - 2], 17) ^ rotr(w[i - 2], 19) ^ (w[i - 2] >>> 10);
      w[i] = (w[i - 16] + s0 + w[i - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let i = 0; i < 64; i++) {
      const S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K256[i] + w[i]) >>> 0;
      const S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }

  const out = new Uint8Array(32);
  const odv = new DataView(out.buffer);
  [h0, h1, h2, h3, h4, h5, h6, h7].forEach((val, idx) => odv.setUint32(idx * 4, val, false));
  return out;
}

function hmacSha256Hex(keyStr, msgStr) {
  const enc = new TextEncoder();
  let keyBytes = enc.encode(keyStr);
  if (keyBytes.length > 64) keyBytes = sha256Bytes(keyBytes);
  const blockKey = new Uint8Array(64);
  blockKey.set(keyBytes);
  const oPad = new Uint8Array(64);
  const iPad = new Uint8Array(64);
  for (let i = 0; i < 64; i++) {
    oPad[i] = blockKey[i] ^ 0x5c;
    iPad[i] = blockKey[i] ^ 0x36;
  }
  const msgBytes = enc.encode(msgStr);
  const inner = new Uint8Array(64 + msgBytes.length);
  inner.set(iPad, 0);
  inner.set(msgBytes, 64);
  const innerHash = sha256Bytes(inner);
  const outer = new Uint8Array(64 + 32);
  outer.set(oPad, 0);
  outer.set(innerHash, 64);
  const finalHash = sha256Bytes(outer);
  let hex = '';
  for (let i = 0; i < finalHash.length; i++) {
    hex += finalHash[i].toString(16).padStart(2, '0');
  }
  return hex;
}

// 定数時間比較（タイミング攻撃耐性）
function constantTimeEqual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

// Prototype Pollution 防御付きの安全なオブジェクト再帰クローン
export function sanitizeObject(input, depth = 0) {
  if (depth > 16) return null;
  if (input === null || typeof input !== 'object') {
    if (typeof input === 'number' && !Number.isFinite(input)) return 0;
    return input;
  }
  if (Array.isArray(input)) {
    return input.slice(0, 600).map((item) => sanitizeObject(item, depth + 1));
  }
  const clean = Object.create(null);
  for (const key of Object.keys(input)) {
    if (FORBIDDEN_KEYS.has(key)) continue;
    clean[key] = sanitizeObject(input[key], depth + 1);
  }
  return Object.assign({}, clean);
}

export function safeJsonParse(raw) {
  if (typeof raw !== 'string' || raw.length > 512000) return null;
  try {
    const parsed = JSON.parse(raw);
    return sanitizeObject(parsed);
  } catch {
    return null;
  }
}

export function clampNum(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

// 抽象ストレージアダプタ（将来iOS Keychain / Capacitor Preferences へそのまま切替可能）
const StorageAdapter = {
  read(key) {
    try {
      return window.localStorage.getItem(key);
    } catch {
      return null;
    }
  },
  write(key, val) {
    try {
      window.localStorage.setItem(key, val);
      return true;
    } catch {
      return false;
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // noop
    }
  }
};

function encodeBase64Utf8(str) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin);
}

function decodeBase64Utf8(b64) {
  const bin = atob(b64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

// 署名付きセーブの保存
export function saveSecureData(stateObj) {
  const clean = sanitizeObject(stateObj);
  const payload = JSON.stringify(clean);
  const sig = hmacSha256Hex(SIGN_PEPPER, payload);
  const envelope = JSON.stringify({ v: 1, s: sig, p: payload });
  return StorageAdapter.write(STORAGE_KEY, envelope);
}

// 署名検証付きセーブの読込
export function loadSecureData() {
  const raw = StorageAdapter.read(STORAGE_KEY);
  if (!raw) return { ok: false, reason: 'empty', data: null };
  const env = safeJsonParse(raw);
  if (!env || env.v !== 1 || typeof env.p !== 'string' || typeof env.s !== 'string') {
    return { ok: false, reason: 'corrupt', data: null };
  }
  const expected = hmacSha256Hex(SIGN_PEPPER, env.p);
  if (!constantTimeEqual(expected, env.s)) {
    return { ok: false, reason: 'tampered', data: null };
  }
  const data = safeJsonParse(env.p);
  if (!data) return { ok: false, reason: 'corrupt', data: null };
  return { ok: true, reason: 'ok', data };
}

export function clearSecureData() {
  StorageAdapter.remove(STORAGE_KEY);
}

// 署名付き引継ぎコード生成
export function exportTransferCode(stateObj) {
  const clean = sanitizeObject(stateObj);
  const payload = JSON.stringify(clean);
  const sig = hmacSha256Hex(SIGN_PEPPER + '::EXPORT', payload).slice(0, 32);
  const b64 = encodeBase64Utf8(payload);
  return `RNX1.${sig}.${b64}`;
}

// 引継ぎコードの厳格検証＆復元
export function importTransferCode(code) {
  if (typeof code !== 'string') return { ok: false, reason: '形式が正しくありません' };
  const trimmed = code.trim();
  if (trimmed.length > 420000) return { ok: false, reason: 'データサイズ上限を超えています' };
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'RNX1') {
    return { ok: false, reason: '記録コードの形式が一致しません' };
  }
  const [, sig, b64] = parts;
  if (!/^[0-9a-f]{32}$/.test(sig)) {
    return { ok: false, reason: '検証署名が破損しています' };
  }
  let payload;
  try {
    payload = decodeBase64Utf8(b64);
  } catch {
    return { ok: false, reason: '記録データを復号できませんでした' };
  }
  const expected = hmacSha256Hex(SIGN_PEPPER + '::EXPORT', payload).slice(0, 32);
  if (!constantTimeEqual(expected, sig)) {
    return { ok: false, reason: '整合性チェックに失敗しました（改ざんまたは破損）' };
  }
  const data = safeJsonParse(payload);
  if (!data || typeof data !== 'object' || typeof data.realmLayer !== 'number') {
    return { ok: false, reason: '記録内容が不正です' };
  }
  return { ok: true, data };
}

// オフライン放置時間の改ざん検知（巻き戻し・異常な未来時刻を安全に制限）
export function computeSafeOfflineSeconds(lastTimestamp, nowMs = Date.now()) {
  if (!Number.isFinite(lastTimestamp) || lastTimestamp <= 0) return { seconds: 0, anomaly: false };
  const diffSec = Math.floor((nowMs - lastTimestamp) / 1000);
  if (diffSec < -120) {
    return { seconds: 0, anomaly: true };
  }
  if (diffSec < 30) return { seconds: 0, anomaly: false };
  const MAX_OFFLINE_SEC = 24 * 3600;
  return { seconds: Math.min(diffSec, MAX_OFFLINE_SEC), anomaly: false };
}
