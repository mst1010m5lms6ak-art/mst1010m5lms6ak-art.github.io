// OWASP MASVS-aligned Security Layer:
// - Prototype pollution defense on JSON parsing
// - Web Crypto API HMAC-SHA256 save integrity signing & verification (with deterministic fallback)
// - Strict schema & bounds validation against save tampering / corruption

const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
const INTEGRITY_SALT = 'IKC-GRIMOIRE-SIG-v1-8f3c92a41d7e';

export function safeJsonParse(raw) {
  if (typeof raw !== 'string' || raw.length > 1_500_000) {
    throw new Error('不正なデータサイズ');
  }
  return JSON.parse(raw, (key, value) => {
    if (FORBIDDEN_KEYS.has(key)) return undefined;
    return value;
  });
}

export function sanitizeString(str, maxLen = 40) {
  return String(str || '')
    .replace(/[\u0000-\u001f\u007f<>]/g, '')
    .slice(0, maxLen);
}

// Fast deterministic integrity hash fallback for non-HTTPS contexts where crypto.subtle may be absent
function fallbackDigest(text) {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  const src = `${INTEGRITY_SALT}:${text}:${text.length}`;
  for (let i = 0; i < src.length; i++) {
    const c = src.charCodeAt(i);
    h1 = Math.imul(h1 ^ c, 0x01000193);
    h2 = Math.imul(h2 ^ ((c + i) & 0xff), 0x85ebca6b);
  }
  return `fb_${(h1 >>> 0).toString(16).padStart(8, '0')}${(h2 >>> 0).toString(16).padStart(8, '0')}`;
}

let cachedHmacKey = null;

async function getHmacKey() {
  if (cachedHmacKey) return cachedHmacKey;
  if (typeof crypto === 'undefined' || !crypto.subtle) return null;
  const enc = new TextEncoder();
  cachedHmacKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(INTEGRITY_SALT),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
  return cachedHmacKey;
}

export async function signPayload(payloadJson) {
  try {
    const key = await getHmacKey();
    if (!key) return fallbackDigest(payloadJson);
    const enc = new TextEncoder();
    const sigBuf = await crypto.subtle.sign('HMAC', key, enc.encode(payloadJson));
    const hex = Array.from(new Uint8Array(sigBuf))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('');
    return `hm_${hex}`;
  } catch {
    return fallbackDigest(payloadJson);
  }
}

export async function verifyPayload(payloadJson, signature) {
  if (typeof signature !== 'string' || typeof payloadJson !== 'string') return false;
  if (signature.startsWith('fb_')) {
    return signature === fallbackDigest(payloadJson);
  }
  if (signature.startsWith('hm_')) {
    const expected = await signPayload(payloadJson);
    if (expected.startsWith('hm_')) return constantTimeEqual(expected, signature);
    return false;
  }
  return false;
}

function constantTimeEqual(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

export function clampNum(val, min, max, fallback = 0) {
  const n = Number(val);
  if (!Number.isFinite(n)) return fallback;
  return Math.max(min, Math.min(max, n));
}

export function validateSaveData(data) {
  if (!data || typeof data !== 'object' || Array.isArray(data)) return false;
  if (data.version !== 1) return false;
  if (!data.resources || typeof data.resources !== 'object') return false;
  if (!data.ownedChars || typeof data.ownedChars !== 'object') return false;
  if (!Array.isArray(data.party) || !Array.isArray(data.inventory)) return false;
  // Clamp numeric boundaries defensively
  data.rank = Math.floor(clampNum(data.rank, 1, 999, 1));
  data.rankExp = Math.floor(clampNum(data.rankExp, 0, 10_000_000, 0));
  data.resources.gold = Math.floor(clampNum(data.resources.gold, 0, 999_999_999, 0));
  data.resources.summonMat = Math.floor(clampNum(data.resources.summonMat, 0, 999_999, 0));
  data.resources.veinMat = Math.floor(clampNum(data.resources.veinMat, 0, 999_999, 0));
  data.resources.gateStone = Math.floor(clampNum(data.resources.gateStone, 0, 999_999, 0));
  data.resources.arenaMedal = Math.floor(clampNum(data.resources.arenaMedal, 0, 999_999, 0));
  if (data.inventory.length > 500) data.inventory = data.inventory.slice(0, 500);
  return true;
}
