// 認証付き暗号化セーブ管理（AES-GCM + HMAC-SHA256 / IndexedDB + localStorage二重永続化 / 将来iOS差し替え対応）
import { safeJsonParse } from './sanitize.js';

const STORAGE_KEY_PRIMARY = 'ic_chronicle_save_v1';
const STORAGE_KEY_BACKUP = 'ic_chronicle_backup_v1';
const IDB_NAME = 'ic_chronicle_vault';
const IDB_STORE = 'snapshots';
const SEAL_VERSION = 1;

// アプリ固有の導出シード（クライアント単体オフライン動作時の改ざん抑止用）
const APP_PEPPER_PARTS = ['IC-ASTRO', '9F4C-7A1E', 'CHRONO-26', 'VAULT-B8'];

function getPepper() {
  return APP_PEPPER_PARTS.join('::');
}

function hasWebCrypto() {
  return Boolean(globalThis.crypto && globalThis.crypto.subtle && globalThis.isSecureContext);
}

function bytesToBase64(bytes) {
  let bin = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    bin += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(bin);
}

function base64ToBytes(b64) {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) {
    out[i] = bin.charCodeAt(i);
  }
  return out;
}

// 非セキュア環境（file:// 等）用フォールバック決定論的SHA-256（純JS）
function sha256Fallback(str) {
  const utf8 = new TextEncoder().encode(str);
  const K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2,
  ];
  const bitLen = utf8.length * 8;
  const padLen = ((utf8.length + 9 + 63) >> 6) << 6;
  const buf = new Uint8Array(padLen);
  buf.set(utf8);
  buf[utf8.length] = 0x80;
  const view = new DataView(buf.buffer);
  view.setUint32(padLen - 8, Math.floor(bitLen / 0x100000000), false);
  view.setUint32(padLen - 4, bitLen >>> 0, false);

  let h0 = 0x6a09e667, h1 = 0xbb67ae85, h2 = 0x3c6ef372, h3 = 0xa54ff53a;
  let h4 = 0x510e527f, h5 = 0x9b05688c, h6 = 0x1f83d9ab, h7 = 0x5be0cd19;
  const w = new Uint32Array(64);

  for (let i = 0; i < padLen; i += 64) {
    for (let j = 0; j < 16; j++) w[j] = view.getUint32(i + j * 4, false);
    for (let j = 16; j < 64; j++) {
      const s0 = ((w[j - 15] >>> 7) | (w[j - 15] << 25)) ^ ((w[j - 15] >>> 18) | (w[j - 15] << 14)) ^ (w[j - 15] >>> 3);
      const s1 = ((w[j - 2] >>> 17) | (w[j - 2] << 15)) ^ ((w[j - 2] >>> 19) | (w[j - 2] << 13)) ^ (w[j - 2] >>> 10);
      w[j] = (w[j - 16] + s0 + w[j - 7] + s1) >>> 0;
    }
    let a = h0, b = h1, c = h2, d = h3, e = h4, f = h5, g = h6, h = h7;
    for (let j = 0; j < 64; j++) {
      const S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7));
      const ch = (e & f) ^ (~e & g);
      const t1 = (h + S1 + ch + K[j] + w[j]) >>> 0;
      const S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10));
      const maj = (a & b) ^ (a & c) ^ (b & c);
      const t2 = (S0 + maj) >>> 0;
      h = g; g = f; f = e; e = (d + t1) >>> 0;
      d = c; c = b; b = a; a = (t1 + t2) >>> 0;
    }
    h0 = (h0 + a) >>> 0; h1 = (h1 + b) >>> 0; h2 = (h2 + c) >>> 0; h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0; h5 = (h5 + f) >>> 0; h6 = (h6 + g) >>> 0; h7 = (h7 + h) >>> 0;
  }
  return [h0, h1, h2, h3, h4, h5, h6, h7]
    .map((n) => n.toString(16).padStart(8, '0'))
    .join('');
}

let cachedKeysPromise = null;

async function getCryptoKeys() {
  if (cachedKeysPromise) return cachedKeysPromise;
  cachedKeysPromise = (async () => {
    const enc = new TextEncoder();
    const baseKey = await crypto.subtle.importKey(
      'raw',
      enc.encode(getPepper()),
      { name: 'PBKDF2' },
      false,
      ['deriveKey']
    );
    const aesKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('ic-aes-salt-v1'), iterations: 32000, hash: 'SHA-256' },
      baseKey,
      { name: 'AES-GCM', length: 256 },
      false,
      ['encrypt', 'decrypt']
    );
    const hmacKey = await crypto.subtle.deriveKey(
      { name: 'PBKDF2', salt: enc.encode('ic-hmac-salt-v1'), iterations: 32000, hash: 'SHA-256' },
      baseKey,
      { name: 'HMAC', hash: 'SHA-256', length: 256 },
      false,
      ['sign', 'verify']
    );
    return { aesKey, hmacKey };
  })();
  return cachedKeysPromise;
}

export async function sealPayload(dataObj) {
  const plain = JSON.stringify(dataObj);
  if (hasWebCrypto()) {
    const { aesKey, hmacKey } = await getCryptoKeys();
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoded = new TextEncoder().encode(plain);
    const cipherBuf = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, aesKey, encoded);
    const cipherB64 = bytesToBase64(new Uint8Array(cipherBuf));
    const ivB64 = bytesToBase64(iv);
    const body = `${SEAL_VERSION}.aes.${ivB64}.${cipherB64}`;
    const sigBuf = await crypto.subtle.sign('HMAC', hmacKey, new TextEncoder().encode(body));
    const sigB64 = bytesToBase64(new Uint8Array(sigBuf));
    return `${body}.${sigB64}`;
  }
  const bytes = new TextEncoder().encode(plain);
  const b64 = bytesToBase64(bytes);
  const mac = sha256Fallback(`${getPepper()}|${b64}|${SEAL_VERSION}`);
  return `${SEAL_VERSION}.sig.${b64}.${mac}`;
}

export async function unsealPayload(sealed) {
  if (typeof sealed !== 'string' || sealed.length < 16 || sealed.length > 900000) {
    throw new Error('CORRUPT_SEAL');
  }
  const parts = sealed.split('.');
  if (parts[0] !== String(SEAL_VERSION)) throw new Error('UNSUPPORTED_VERSION');

  if (parts[1] === 'aes' && parts.length === 5) {
    if (!hasWebCrypto()) throw new Error('WEBCRYPTO_UNAVAILABLE');
    const { aesKey, hmacKey } = await getCryptoKeys();
    const body = `${parts[0]}.${parts[1]}.${parts[2]}.${parts[3]}`;
    const sigBytes = base64ToBytes(parts[4]);
    const ok = await crypto.subtle.verify('HMAC', hmacKey, sigBytes, new TextEncoder().encode(body));
    if (!ok) throw new Error('TAMPER_DETECTED');
    const iv = base64ToBytes(parts[2]);
    const cipher = base64ToBytes(parts[3]);
    const plainBuf = await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, aesKey, cipher);
    const plainStr = new TextDecoder().decode(plainBuf);
    return safeJsonParse(plainStr);
  }

  if (parts[1] === 'sig' && parts.length === 4) {
    const b64 = parts[2];
    const mac = parts[3];
    const expected = sha256Fallback(`${getPepper()}|${b64}|${SEAL_VERSION}`);
    if (mac !== expected) throw new Error('TAMPER_DETECTED');
    const plainStr = new TextDecoder().decode(base64ToBytes(b64));
    return safeJsonParse(plainStr);
  }
  throw new Error('INVALID_SEAL_FORMAT');
}

// IndexedDB ラッパー（iOS Safari 容量整理への耐性強化）
function openVaultDb() {
  return new Promise((resolve, reject) => {
    if (!globalThis.indexedDB) return reject(new Error('NO_IDB'));
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error('IDB_OPEN_FAILED'));
  });
}

async function idbSet(key, val) {
  try {
    const db = await openVaultDb();
    await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).put(val, key);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // IndexedDB利用不可環境ではlocalStorageのみで安全に継続
  }
}

async function idbGet(key) {
  try {
    const db = await openVaultDb();
    const res = await new Promise((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(key);
      req.onsuccess = () => resolve(req.result ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

// 将来的なiOS（Capacitor Keychain / SQLite）移行時に差し替え可能なアダプタ構造
export const SecureStorageAdapter = {
  async requestPersistence() {
    try {
      if (navigator.storage && navigator.storage.persist) {
        await navigator.storage.persist();
      }
    } catch {
      // ignore
    }
  },

  async saveState(stateObj) {
    const sealed = await sealPayload(stateObj);
    try {
      const prev = localStorage.getItem(STORAGE_KEY_PRIMARY);
      if (prev) localStorage.setItem(STORAGE_KEY_BACKUP, prev);
      localStorage.setItem(STORAGE_KEY_PRIMARY, sealed);
    } catch {
      // quota exceeded fallback handled by IDB
    }
    await idbSet(STORAGE_KEY_PRIMARY, sealed);
    return sealed;
  },

  async loadState() {
    const candidates = [];
    try {
      const lsMain = localStorage.getItem(STORAGE_KEY_PRIMARY);
      if (lsMain) candidates.push({ source: 'primary', sealed: lsMain });
    } catch { /* ignore */ }
    const idbMain = await idbGet(STORAGE_KEY_PRIMARY);
    if (idbMain) candidates.push({ source: 'vault', sealed: idbMain });
    try {
      const lsBackup = localStorage.getItem(STORAGE_KEY_BACKUP);
      if (lsBackup) candidates.push({ source: 'backup', sealed: lsBackup });
    } catch { /* ignore */ }

    let tamperDetected = false;
    for (const c of candidates) {
      try {
        const data = await unsealPayload(c.sealed);
        return { data, source: c.source, tamperDetected };
      } catch (err) {
        if (err && err.message === 'TAMPER_DETECTED') tamperDetected = true;
      }
    }
    return { data: null, source: 'none', tamperDetected };
  },

  async clearAll() {
    try {
      localStorage.removeItem(STORAGE_KEY_PRIMARY);
      localStorage.removeItem(STORAGE_KEY_BACKUP);
    } catch { /* ignore */ }
    await idbSet(STORAGE_KEY_PRIMARY, '');
  },

  async exportTransferCode(stateObj) {
    const sealed = await sealPayload(stateObj);
    return `IC1:${sealed}`;
  },

  async importTransferCode(code) {
    if (typeof code !== 'string') throw new Error('INVALID_CODE');
    const trimmed = code.trim();
    if (!trimmed.startsWith('IC1:')) throw new Error('INVALID_CODE_PREFIX');
    return unsealPayload(trimmed.slice(4));
  },
};
