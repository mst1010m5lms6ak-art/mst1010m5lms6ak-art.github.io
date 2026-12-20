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
    const normalized = schema.validateAndNormalize(parsedData.value, validCharsRef, validCoresRef);
    return { ok: true, state: normalized };
  }

  function init(validCharIdMap, validCoreIdMap) {
    validCharsRef = validCharIdMap || null;
    validCoresRef = validCoreIdMap || null;
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) {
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
    saveNow();
    return currentState;
  }

  function getState() {
    if (!currentState) currentState = schema.createFreshSave();
    return currentState;
  }

  function saveNow() {
    if (!currentState) return false;
    if (saveTimer) {
      clearTimeout(saveTimer);
      saveTimer = null;
    }
    try {
      const encoded = encodeEnvelope(currentState);
      window.localStorage.setItem(STORAGE_KEY, encoded);
      lastSavedAt = Date.now();
      integrityOk = true;
      bus.emit("save:updated", { at: lastSavedAt });
      return true;
    } catch (_err) {
      bus.emit("toast", "保存領域への書き込みに失敗しました");
      return false;
    }
  }

  function scheduleSave() {
    if (saveTimer) return;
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
    currentState = res.state;
    saveNow();
    bus.emit("save:imported", currentState);
    return { ok: true };
  }

  function resetAll() {
    currentState = schema.createFreshSave();
    saveNow();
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
