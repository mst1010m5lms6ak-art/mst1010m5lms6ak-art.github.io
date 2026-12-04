/* 異界超越 — 2世代バックアップ＆SHA-256整合性検証付き記録保存 */
'use strict';

window.IC = window.IC || {};

window.IC.Storage = (function () {
  const KEY_PRIMARY = 'ikai_choetsu_save_v1_primary';
  const KEY_BACKUP  = 'ikai_choetsu_save_v1_backup';
  const KEY_TEMP    = 'ikai_choetsu_save_v1_tmp';
  const SCHEMA_TAG  = 'ikai-choetsu-record-v1';
  const SALT_TAG    = 'IC1::integrity::';

  function storageAvailable() {
    try {
      const k = '__ic_probe__';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch {
      return false;
    }
  }

  function wrapEnvelope(data) {
    const payload = JSON.stringify(data);
    const digest = window.IC.Security.sha256HexSync(SALT_TAG + payload);
    return JSON.stringify({
      schema: SCHEMA_TAG,
      savedAt: Date.now(),
      digest: digest,
      data: data
    });
  }

  function unwrapEnvelope(raw) {
    const parsed = window.IC.Security.safeJsonParse(raw);
    if (!parsed.ok || !parsed.value || typeof parsed.value !== 'object') {
      return { ok: false, reason: 'invalid-format' };
    }
    const env = parsed.value;
    if (env.schema !== SCHEMA_TAG || typeof env.digest !== 'string' || !env.data || typeof env.data !== 'object') {
      return { ok: false, reason: 'schema-mismatch' };
    }
    const payload = JSON.stringify(env.data);
    const expected = window.IC.Security.sha256HexSync(SALT_TAG + payload);
    if (env.digest !== expected) {
      return { ok: false, reason: 'digest-mismatch' };
    }
    return { ok: true, data: env.data, savedAt: Number(env.savedAt) || 0 };
  }

  function save(data) {
    if (!storageAvailable()) return { ok: false, reason: 'unavailable' };
    const wrapped = wrapEnvelope(data);
    try {
      // 二段階書込：tmpへ検証書込 → 旧primaryをbackupへ退避 → primaryへ反映
      window.localStorage.setItem(KEY_TEMP, wrapped);
      const verify = window.localStorage.getItem(KEY_TEMP);
      if (verify !== wrapped) return { ok: false, reason: 'verify-failed' };
      const prev = window.localStorage.getItem(KEY_PRIMARY);
      if (prev) {
        try { window.localStorage.setItem(KEY_BACKUP, prev); } catch {}
      }
      window.localStorage.setItem(KEY_PRIMARY, wrapped);
      window.localStorage.removeItem(KEY_TEMP);
      return { ok: true };
    } catch (err) {
      // QuotaExceededError 等では tmp 削除し直接 primary へ再試行
      try {
        window.localStorage.removeItem(KEY_TEMP);
        window.localStorage.setItem(KEY_PRIMARY, wrapped);
        return { ok: true, trimmedBackup: true };
      } catch {
        return { ok: false, reason: err && err.name ? err.name : 'quota' };
      }
    }
  }

  function load() {
    if (!storageAvailable()) return { found: false };
    const rawPri = window.localStorage.getItem(KEY_PRIMARY);
    if (rawPri) {
      const r1 = unwrapEnvelope(rawPri);
      if (r1.ok) return { found: true, source: 'primary', data: r1.data, savedAt: r1.savedAt };
    }
    const rawBak = window.localStorage.getItem(KEY_BACKUP);
    if (rawBak) {
      const r2 = unwrapEnvelope(rawBak);
      if (r2.ok) {
        // 破損したprimaryを健全なbackupから自動復旧
        try { window.localStorage.setItem(KEY_PRIMARY, rawBak); } catch {}
        return { found: true, source: 'backup', recovered: true, data: r2.data, savedAt: r2.savedAt };
      }
    }
    return { found: false, corrupted: Boolean(rawPri || rawBak) };
  }

  function loadBackupOnly() {
    if (!storageAvailable()) return { ok: false, reason: 'unavailable' };
    const rawBak = window.localStorage.getItem(KEY_BACKUP);
    if (!rawBak) return { ok: false, reason: 'no-backup' };
    return unwrapEnvelope(rawBak);
  }

  function hasAnySave() {
    if (!storageAvailable()) return false;
    return Boolean(window.localStorage.getItem(KEY_PRIMARY) || window.localStorage.getItem(KEY_BACKUP));
  }

  function clearAll() {
    if (!storageAvailable()) return;
    try {
      window.localStorage.removeItem(KEY_PRIMARY);
      window.localStorage.removeItem(KEY_BACKUP);
      window.localStorage.removeItem(KEY_TEMP);
    } catch {}
  }

  function exportRecordText(data) {
    return wrapEnvelope(data);
  }

  function importRecordText(rawText) {
    if (typeof rawText !== 'string') return { ok: false, reason: 'invalid-type' };
    const trimmed = rawText.trim();
    if (!trimmed) return { ok: false, reason: 'empty' };
    return unwrapEnvelope(trimmed);
  }

  return Object.freeze({
    save,
    load,
    loadBackupOnly,
    hasAnySave,
    clearAll,
    exportRecordText,
    importRecordText
  });
})();
