// Abstract Storage Adapter (PWA localStorage + Capacitor Preferences/EncryptedStorage ready)
// Includes HMAC-SHA256 integrity wrapping, backup slot rollback, and signed backup export/import.
import { safeJsonParse, signPayload, verifyPayload, validateSaveData } from './security.js';

const KEY_MAIN = 'ikc_save_main_v1';
const KEY_BACKUP = 'ikc_save_bak_v1';

// Native bridge hook (for future iOS Capacitor release)
function getNativeStore() {
  if (typeof window !== 'undefined' && window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Preferences) {
    return window.Capacitor.Plugins.Preferences;
  }
  return null;
}

async function rawGet(key) {
  const native = getNativeStore();
  if (native) {
    const res = await native.get({ key });
    return res ? res.value : null;
  }
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

async function rawSet(key, val) {
  const native = getNativeStore();
  if (native) {
    await native.set({ key, value: val });
    return;
  }
  try {
    window.localStorage.setItem(key, val);
  } catch {
    // Storage quota or private mode guard
  }
}

async function rawRemove(key) {
  const native = getNativeStore();
  if (native) {
    await native.remove({ key });
    return;
  }
  try {
    window.localStorage.removeItem(key);
  } catch {
    // Ignore
  }
}

export async function saveGameState(stateObj) {
  const payload = JSON.stringify(stateObj);
  const sig = await signPayload(payload);
  const envelope = JSON.stringify({ v: 1, ts: Date.now(), sig, payload });
  const prevMain = await rawGet(KEY_MAIN);
  if (prevMain) {
    await rawSet(KEY_BACKUP, prevMain);
  }
  await rawSet(KEY_MAIN, envelope);
}

async function decodeEnvelope(raw) {
  if (!raw) return null;
  try {
    const env = safeJsonParse(raw);
    if (!env || typeof env.payload !== 'string' || typeof env.sig !== 'string') return null;
    const ok = await verifyPayload(env.payload, env.sig);
    if (!ok) return null;
    const data = safeJsonParse(env.payload);
    if (!validateSaveData(data)) return null;
    return data;
  } catch {
    return null;
  }
}

export async function loadGameState() {
  const mainRaw = await rawGet(KEY_MAIN);
  const mainData = await decodeEnvelope(mainRaw);
  if (mainData) return { data: mainData, recovered: false };

  const bakRaw = await rawGet(KEY_BACKUP);
  const bakData = await decodeEnvelope(bakRaw);
  if (bakData) {
    await rawSet(KEY_MAIN, bakRaw);
    return { data: bakData, recovered: true };
  }
  return { data: null, recovered: false };
}

export async function clearGameState() {
  await rawRemove(KEY_MAIN);
  await rawRemove(KEY_BACKUP);
}

export async function exportSignedBackup(stateObj) {
  const payload = JSON.stringify(stateObj);
  const sig = await signPayload(payload);
  const pack = JSON.stringify({ v: 1, sig, payload });
  return btoa(unescape(encodeURIComponent(pack)));
}

export async function importSignedBackup(encoded) {
  const trimmed = String(encoded || '').trim();
  if (!trimmed || trimmed.length > 2_000_000) throw new Error('記録符号が空または過大です');
  let raw;
  try {
    raw = decodeURIComponent(escape(atob(trimmed)));
  } catch {
    throw new Error('記録符号の形式が正しくありません');
  }
  const data = await decodeEnvelope(raw);
  if (!data) throw new Error('署名検証または整合性確認に失敗しました');
  return data;
}
