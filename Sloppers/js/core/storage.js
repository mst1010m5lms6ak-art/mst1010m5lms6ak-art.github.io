window.Sloppers.define("core/storage", function (get) {
  "use strict";

  const sec = get("core/security");
  const schema = get("core/save-schema");
  const bus = get("core/event-bus");

  const STORAGE_KEY = "sloppers_save_v1";
  let currentState = null;
  let validCharsRef = null;
  let validCoresRef = null;
  let saveTimer = null;
  let lastSavedAt = 0;
  let integrityOk = true;
  let writeFailed = false;

  function encodeEnvelope(stateObj) {
    const dataStr = JSON.stringify(stateObj);
    const sig = sec.computeSignature(dataStr);
    return JSON.stringify({ v: schema.SCHEMA_VERSION, sig: sig, data: dataStr });
  }

  function decodeEnvelope(rawStr) {
    const parsedEnv = sec.safeJsonParse(rawStr);
    if (!parsedEnv.ok || !parsedEnv.value || typeof parsedEnv.value !== "object") {
      return { ok: false, error: parsedEnv.error || "形式不正" };
    }
    const env = parsedEnv.value;
    if (env.v !== schema.SCHEMA_VERSION) return { ok: false, error: "未対応の保存形式です" };
    if (typeof env.data !== "string" || typeof env.sig !== "string") {
      return { ok: false, error: "セーブ署名構造が欠損しています" };
    }
    if (!sec.verifySignature(env.data, env.sig)) {
      return { ok: false, error: "整合性チェックに失敗しました（改ざんまたは破損）" };
    }
    const parsedData = sec.safeJsonParse(env.data);
    if (!parsedData.ok) {
      return { ok: false, error: parsedData.error };
    }
    const data = parsedData.value;
    const sections = ["currencies", "materials", "chars", "classMastery", "parties", "progress", "autoSell", "settings"];
    if (!data || data.version !== schema.SCHEMA_VERSION ||
        sections.some(function (k) { return !data[k] || typeof data[k] !== "object" || Array.isArray(data[k]); }) ||
        !Array.isArray(data.equips) || !Array.isArray(data.cores) ||
        !Array.isArray(data.parties.normalPresets) || !Array.isArray(data.parties.wbPresets) ||
        data.equips.length > schema.MAX_EQUIPS || data.cores.length > schema.MAX_CORES) {
      return { ok: false, error: "保存データの構成が不正です" };
    }
    const normalized = schema.validateAndNormalize(data, validCharsRef, validCoresRef);
    if (normalized.equips.length !== data.equips.length || normalized.cores.length !== data.cores.length ||
        data.parties.normalPresets.length !== 8 || data.parties.wbPresets.length !== 4 ||
        !schema.INITIAL_OWNED_IDS.every(function (id) { return data.chars[id] && data.chars[id].owned === true; })) {
      return { ok: false, error: "所持品または編成データが不正です" };
    }
    return { ok: true, state: normalized };
  }

  function init(validCharIdMap, validCoreIdMap) {
    validCharsRef = validCharIdMap || null;
    validCoresRef = validCoreIdMap || null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw !== null) {
        const res = decodeEnvelope(raw);
        if (res.ok) {
          currentState = res.state;
          integrityOk = true;
          lastSavedAt = Date.now();
          return currentState;
        }
        integrityOk = false;
      }
    } catch (_err) {
      integrityOk = false;
    }
    currentState = schema.createFreshSave();
    if (integrityOk) saveNow();
    return currentState;
  }

  function getState() {
    if (!currentState) currentState = schema.createFreshSave();
    return currentState;
  }

  function saveNow() {
    if (!currentState) return false;
    if (!integrityOk) {
      bus.emit("toast", "元データを保護中です。設定から読込または初期化を行ってください");
      return false;
    }
    return persist(currentState);
  }

  function persist(candidate) {
    try {
      const encoded = encodeEnvelope(candidate);
      window.localStorage.setItem(STORAGE_KEY, encoded);
      if (saveTimer) {
        clearTimeout(saveTimer);
        saveTimer = null;
      }
      currentState = candidate;
      writeFailed = false;
      lastSavedAt = Date.now();
      integrityOk = true;
      bus.emit("save:updated", { at: lastSavedAt });
      return true;
    } catch (_err) {
      writeFailed = true;
      bus.emit("toast", "保存領域への書き込みに失敗しました");
      return false;
    }
  }

  function scheduleSave() {
    if (saveTimer || !integrityOk) return;
    saveTimer = setTimeout(function () {
      saveTimer = null;
      saveNow();
    }, 350);
  }

  function exportString() {
    return encodeEnvelope(getState());
  }

  function importString(rawStr) {
    const trimmed = typeof rawStr === "string" ? rawStr.trim() : "";
    const res = decodeEnvelope(trimmed);
    if (!res.ok) return { ok: false, error: res.error };
    if (!persist(res.state)) return { ok: false, error: "保存できないため進行状況を維持しました" };
    bus.emit("save:imported", currentState);
    return { ok: true };
  }

  function resetAll() {
    if (!persist(schema.createFreshSave())) return null;
    bus.emit("save:reset", currentState);
    return currentState;
  }

  function nextUid(prefix) {
    const st = getState();
    st.nextUid = (st.nextUid || 100) + 1;
    return (prefix || "u") + "_" + st.nextUid.toString(36);
  }

  function getStatus() {
    return {
      integrityOk: integrityOk,
      writeFailed: writeFailed,
      lastSavedAt: lastSavedAt
    };
  }

  return {
    init: init,
    getState: getState,
    saveNow: saveNow,
    scheduleSave: scheduleSave,
    exportString: exportString,
    importString: importString,
    resetAll: resetAll,
    nextUid: nextUid,
    getStatus: getStatus
  };
});
