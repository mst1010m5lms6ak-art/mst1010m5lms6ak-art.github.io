window.Sloppers.define("core/save-schema", function (get) {
  "use strict";

  const sec = get("core/security");

  const SCHEMA_VERSION = 1;
  const MAX_EQUIPS = 1500;
  const MAX_CORES = 1000;
  const VALID_RARITIES = ["N", "R", "SR", "SSR", "UR", "LR", "MR"];
  const VALID_SLOTS = ["weapon", "armor", "acc"];
  const VALID_CLASSES = ["knight", "warrior", "assassin", "archer", "mechanic", "wizard", "priest"];
  const VALID_AUTO_SELL = ["NONE", "N", "R", "SR", "SSR", "UR", "LR"];

  const CURRENCY_KEYS = [
    "gold", "arenaMedal", "raidSeal", "trainMark",
    "eventToken", "wbCrest", "coreDust", "reforgeOre", "refineStone"
  ];

  const MATERIAL_KEYS = [
    "expChip", "limitCore", "transcendOrb", "starCrystal", "skillBook",
    "awake_fire", "awake_water", "awake_wind", "awake_light", "awake_dark", "awake_void",
    "board_human", "board_dragon", "board_god", "board_monster", "board_fairy", "board_beast", "board_machine",
    "mastery_knight", "mastery_warrior", "mastery_assassin", "mastery_archer", "mastery_mechanic", "mastery_wizard", "mastery_priest"
  ];

  const INITIAL_OWNED_IDS = ["c_n_01", "c_n_02", "c_r_01", "c_r_02"];

  function createEmptyCharState(owned) {
    return {
      owned: Boolean(owned),
      shards: 0,
      lv: 1,
      capTier: 0,
      transcend: 0,
      star: 1,
      awake: 0,
      skills: [1, 1, 1],
      board: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
      equipIds: { weapon: null, armor: null, acc: null }
    };
  }

  function createFreshSave() {
    const currencies = {};
    for (let i = 0; i < CURRENCY_KEYS.length; i++) currencies[CURRENCY_KEYS[i]] = 0;
    currencies.gold = 8000;
    currencies.reforgeOre = 20;
    currencies.coreDust = 30;

    const materials = {};
    for (let i = 0; i < MATERIAL_KEYS.length; i++) materials[MATERIAL_KEYS[i]] = 0;
    materials.expChip = 40;
    materials.skillBook = 10;
    materials.starCrystal = 5;

    const chars = {};
    for (let i = 0; i < INITIAL_OWNED_IDS.length; i++) {
      chars[INITIAL_OWNED_IDS[i]] = createEmptyCharState(true);
    }

    const classMastery = {};
    for (let i = 0; i < VALID_CLASSES.length; i++) classMastery[VALID_CLASSES[i]] = 0;

    const normalPresets = [];
    for (let i = 0; i < 8; i++) {
      normalPresets.push({
        name: "編成" + (i + 1),
        ids: i === 0 ? INITIAL_OWNED_IDS.slice() : [null, null, null, null]
      });
    }

    const wbPresets = [];
    for (let i = 0; i < 4; i++) {
      wbPresets.push({
        name: "WB編成" + (i + 1),
        ids: i === 0
          ? [INITIAL_OWNED_IDS[0], INITIAL_OWNED_IDS[1], INITIAL_OWNED_IDS[2], INITIAL_OWNED_IDS[3], null, null, null, null]
          : [null, null, null, null, null, null, null, null]
      });
    }

    return {
      version: SCHEMA_VERSION,
      nextUid: 100,
      currencies: currencies,
      materials: materials,
      chars: chars,
      classMastery: classMastery,
      equips: [],
      cores: [],
      parties: {
        normalPresets: normalPresets,
        wbPresets: wbPresets,
        activeNormalIdx: 0,
        activeWbIdx: 0,
        modeMemory: {}
      },
      progress: {
        mainCleared: {},
        eventCleared: {},
        raidCleared: {},
        trainingCleared: {},
        wbBestScore: {},
        seenEnemies: {},
        exchangeBought: {}
      },
      autoSell: {
        maxRarity: "NONE",
        protectUnowned: true
      },
      settings: {
        bgmVol: 0.45,
        seVol: 0.65,
        bgmMute: false,
        seMute: false,
        dmgSize: "normal",
        feedLines: 4
      }
    };
  }

  function validateAndNormalize(raw, validCharIdMap, validCoreIdMap) {
    const fresh = createFreshSave();
    if (!raw || typeof raw !== "object") return fresh;

    const out = fresh;
    out.nextUid = sec.clampInt(raw.nextUid, 100, 999999999, 100);

    if (raw.currencies && typeof raw.currencies === "object") {
      for (let i = 0; i < CURRENCY_KEYS.length; i++) {
        const k = CURRENCY_KEYS[i];
        out.currencies[k] = sec.clampInt(raw.currencies[k], 0, 9007199254740991, out.currencies[k]);
      }
    }

    if (raw.materials && typeof raw.materials === "object") {
      for (let i = 0; i < MATERIAL_KEYS.length; i++) {
        const k = MATERIAL_KEYS[i];
        out.materials[k] = sec.clampInt(raw.materials[k], 0, 9007199254740991, out.materials[k]);
      }
    }

    if (raw.classMastery && typeof raw.classMastery === "object") {
      for (let i = 0; i < VALID_CLASSES.length; i++) {
        const cls = VALID_CLASSES[i];
        out.classMastery[cls] = sec.clampInt(raw.classMastery[cls], 0, 999, 0);
      }
    }

    // コア検証
    const validCoreUids = Object.create(null);
    if (Array.isArray(raw.cores)) {
      for (let i = 0; i < raw.cores.length && out.cores.length < MAX_CORES; i++) {
        const item = raw.cores[i];
        if (!item || typeof item !== "object") continue;
        const uid = sec.sanitizeText(String(item.uid || ""), 24);
        const coreId = sec.sanitizeText(String(item.coreId || ""), 32);
        if (!uid || validCoreUids[uid]) continue;
        if (validCoreIdMap && !validCoreIdMap[coreId]) continue;
        const rarity = VALID_RARITIES.indexOf(item.rarity) !== -1 ? item.rarity : "N";
        const lv = sec.clampInt(item.lv, 1, 30, 1);
        validCoreUids[uid] = true;
        out.cores.push({
          uid: uid,
          coreId: coreId,
          rarity: rarity,
          lv: lv,
          locked: Boolean(item.locked)
        });
      }
    }

    // 装備検証
    const validEquipUids = Object.create(null);
    const usedCoreUids = Object.create(null);
    if (Array.isArray(raw.equips)) {
      for (let i = 0; i < raw.equips.length && out.equips.length < MAX_EQUIPS; i++) {
        const eq = raw.equips[i];
        if (!eq || typeof eq !== "object") continue;
        const uid = sec.sanitizeText(String(eq.uid || ""), 24);
        const charId = sec.sanitizeText(String(eq.charId || ""), 24);
        if (!uid || validEquipUids[uid]) continue;
        if (validCharIdMap && !validCharIdMap[charId]) continue;
        const slot = VALID_SLOTS.indexOf(eq.slot) !== -1 ? eq.slot : "weapon";
        const rarity = VALID_RARITIES.indexOf(eq.rarity) !== -1 ? eq.rarity : "N";
        const ops = [];
        if (Array.isArray(eq.ops)) {
          for (let j = 0; j < eq.ops.length && ops.length < 4; j++) {
            const op = eq.ops[j];
            if (!op || typeof op !== "object") continue;
            const st = sec.sanitizeText(String(op.stat || ""), 24);
            if (!st) continue;
            ops.push({
              stat: st,
              val: sec.clampNum(op.val, 0.1, 9999999, 1),
              locked: Boolean(op.locked)
            });
          }
        }
        let coreUid = typeof eq.coreUid === "string" && validCoreUids[eq.coreUid] && !usedCoreUids[eq.coreUid]
          ? eq.coreUid
          : null;
        if (coreUid) usedCoreUids[coreUid] = true;
        validEquipUids[uid] = charId + ":" + slot;
        out.equips.push({
          uid: uid,
          charId: charId,
          slot: slot,
          rarity: rarity,
          lv: sec.clampInt(eq.lv, 1, 50, 1),
          refine: sec.clampInt(eq.refine, 0, 10, 0),
          ops: ops,
          coreUid: coreUid,
          locked: Boolean(eq.locked)
        });
      }
    }

    // キャラ状態検証
    out.chars = {};
    if (raw.chars && typeof raw.chars === "object") {
      const cKeys = Object.keys(raw.chars);
      for (let i = 0; i < cKeys.length; i++) {
        const cid = sec.sanitizeText(cKeys[i], 24);
        if (!cid) continue;
        if (validCharIdMap && !validCharIdMap[cid]) continue;
        const src = raw.chars[cid];
        if (!src || typeof src !== "object") continue;
        const st = createEmptyCharState(src.owned);
        st.shards = sec.clampInt(src.shards, 0, 9999999, 0);
        st.capTier = sec.clampInt(src.capTier, 0, 5, 0);
        st.transcend = sec.clampInt(src.transcend, 0, Math.floor((Number.MAX_SAFE_INTEGER - 100) / 5), 0);
        const maxLv = 50 + st.capTier * 10 + st.transcend * 5;
        st.lv = sec.clampInt(src.lv, 1, maxLv, 1);
        st.star = sec.clampInt(src.star, 1, 7, 1);
        st.awake = sec.clampInt(src.awake, 0, 10, 0);
        if (Array.isArray(src.skills)) {
          st.skills = [
            sec.clampInt(src.skills[0], 1, 10, 1),
            sec.clampInt(src.skills[1], 1, 10, 1),
            sec.clampInt(src.skills[2], 1, 10, 1)
          ];
        }
        if (Array.isArray(src.board)) {
          for (let b = 0; b < 12; b++) {
            st.board[b] = src.board[b] ? 1 : 0;
          }
        }
        if (src.equipIds && typeof src.equipIds === "object") {
          for (let s = 0; s < VALID_SLOTS.length; s++) {
            const slot = VALID_SLOTS[s];
            const eqId = src.equipIds[slot];
            if (typeof eqId === "string" && validEquipUids[eqId] === cid + ":" + slot) {
              st.equipIds[slot] = eqId;
            }
          }
        }
        out.chars[cid] = st;
      }
    }

    // 初期4体は常に所持保証
    for (let i = 0; i < INITIAL_OWNED_IDS.length; i++) {
      const id = INITIAL_OWNED_IDS[i];
      if (!out.chars[id]) out.chars[id] = createEmptyCharState(true);
      out.chars[id].owned = true;
    }

    function sanitizePartyArray(arr, size) {
      const res = [];
      const seen = Object.create(null);
      for (let i = 0; i < size; i++) {
        const cid = Array.isArray(arr) && typeof arr[i] === "string" ? arr[i] : null;
        if (cid && out.chars[cid] && out.chars[cid].owned && !seen[cid]) {
          seen[cid] = true;
          res.push(cid);
        } else {
          res.push(null);
        }
      }
      return res;
    }

    if (raw.parties && typeof raw.parties === "object") {
      if (Array.isArray(raw.parties.normalPresets)) {
        for (let i = 0; i < 8; i++) {
          const p = raw.parties.normalPresets[i];
          if (p && typeof p === "object") {
            out.parties.normalPresets[i] = {
              name: sec.sanitizeText(String(p.name || ("編成" + (i + 1))), 12) || ("編成" + (i + 1)),
              ids: sanitizePartyArray(p.ids, 4)
            };
          }
        }
      }
      if (Array.isArray(raw.parties.wbPresets)) {
        for (let i = 0; i < 4; i++) {
          const p = raw.parties.wbPresets[i];
          if (p && typeof p === "object") {
            out.parties.wbPresets[i] = {
              name: sec.sanitizeText(String(p.name || ("WB編成" + (i + 1))), 12) || ("WB編成" + (i + 1)),
              ids: sanitizePartyArray(p.ids, 8)
            };
          }
        }
      }
      out.parties.activeNormalIdx = sec.clampInt(raw.parties.activeNormalIdx, 0, 7, 0);
      out.parties.activeWbIdx = sec.clampInt(raw.parties.activeWbIdx, 0, 3, 0);
      if (raw.parties.modeMemory && typeof raw.parties.modeMemory === "object") {
        const mKeys = Object.keys(raw.parties.modeMemory).slice(0, 64);
        for (let i = 0; i < mKeys.length; i++) {
          const mk = sec.sanitizeText(mKeys[i], 32);
          const arr = raw.parties.modeMemory[mk];
          if (mk && Array.isArray(arr)) {
            const len = mk.indexOf("wb") === 0 ? 8 : 4;
            out.parties.modeMemory[mk] = sanitizePartyArray(arr, len);
          }
        }
      }
    }

    // 編成1が空なら初期4体を復元
    if (!out.parties.normalPresets[0].ids.some(Boolean)) {
      out.parties.normalPresets[0].ids = INITIAL_OWNED_IDS.slice();
    }

    function copyBoolMap(srcMap, maxKeys) {
      const dst = {};
      if (!srcMap || typeof srcMap !== "object") return dst;
      const ks = Object.keys(srcMap).slice(0, maxKeys);
      for (let i = 0; i < ks.length; i++) {
        const k = sec.sanitizeText(ks[i], 40);
        if (k && srcMap[k]) dst[k] = true;
      }
      return dst;
    }

    function copyIntMap(srcMap, maxKeys) {
      const dst = {};
      if (!srcMap || typeof srcMap !== "object") return dst;
      const ks = Object.keys(srcMap).slice(0, maxKeys);
      for (let i = 0; i < ks.length; i++) {
        const k = sec.sanitizeText(ks[i], 40);
        if (k) dst[k] = sec.clampInt(srcMap[k], 0, 9007199254740991, 0);
      }
      return dst;
    }

    if (raw.progress && typeof raw.progress === "object") {
      out.progress.mainCleared = copyBoolMap(raw.progress.mainCleared, 300);
      out.progress.eventCleared = copyBoolMap(raw.progress.eventCleared, 150);
      out.progress.raidCleared = copyBoolMap(raw.progress.raidCleared, 80);
      out.progress.trainingCleared = copyBoolMap(raw.progress.trainingCleared, 200);
      out.progress.wbBestScore = copyIntMap(raw.progress.wbBestScore, 20);
      out.progress.seenEnemies = copyBoolMap(raw.progress.seenEnemies, 150);
      out.progress.exchangeBought = copyIntMap(raw.progress.exchangeBought, 200);
    }

    if (raw.autoSell && typeof raw.autoSell === "object") {
      out.autoSell.maxRarity = VALID_AUTO_SELL.indexOf(raw.autoSell.maxRarity) !== -1
        ? raw.autoSell.maxRarity
        : "NONE";
      out.autoSell.protectUnowned = Boolean(raw.autoSell.protectUnowned);
    }

    if (raw.settings && typeof raw.settings === "object") {
      out.settings.bgmVol = sec.clampNum(raw.settings.bgmVol, 0, 1, 0.45);
      out.settings.seVol = sec.clampNum(raw.settings.seVol, 0, 1, 0.65);
      out.settings.bgmMute = Boolean(raw.settings.bgmMute);
      out.settings.seMute = Boolean(raw.settings.seMute);
      out.settings.dmgSize = raw.settings.dmgSize === "large" ? "large" : "normal";
      out.settings.feedLines = raw.settings.feedLines === 8 ? 8 : 4;
    }

    return out;
  }

  return {
    SCHEMA_VERSION: SCHEMA_VERSION,
    MAX_EQUIPS: MAX_EQUIPS,
    MAX_CORES: MAX_CORES,
    CURRENCY_KEYS: CURRENCY_KEYS,
    MATERIAL_KEYS: MATERIAL_KEYS,
    INITIAL_OWNED_IDS: INITIAL_OWNED_IDS,
    createEmptyCharState: createEmptyCharState,
    createFreshSave: createFreshSave,
    validateAndNormalize: validateAndNormalize
  };
});
