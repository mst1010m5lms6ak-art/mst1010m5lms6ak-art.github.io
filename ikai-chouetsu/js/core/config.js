/* 異界超越 — Core configuration (single window.IKAI namespace, zero globals) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});

  IKAI.CONFIG = Object.freeze({
    TITLE: '異界超越',
    SCHEMA_VERSION: 7,
    APP_BUILD: '3.6.0',
    SAVE_DB_NAME: 'ikai_chouetsu_db',
    SAVE_STORE: 'slots',
    LS_KEY_A: 'ikai_chouetsu_slotA_v1',
    LS_KEY_B: 'ikai_chouetsu_slotB_v1',
    MAX_IMPORT_BYTES: 524288,
    MAX_JSON_DEPTH: 10,
    MAX_STARS: 7,
    MAX_EVENT_TIER: 10,
    MAX_RAID_LV: 10,
    MAX_BATTLE_TURNS: 240,
    MAX_PARTY: 4,
    ASSAULT_MAX_SIZE: 12,
    MAX_PRESETS: 16,
    MAX_EQUIP_BAG: 600,
    MAX_OFFLINE_SEC: 86400, // 24 hours
    MIN_OFFLINE_SEC: 60,
    CLOCK_SKEW_TOLERANCE_MS: 300000, // 5 min guard against future-clock tampering
    TREE_MAX_POINTS: 7,
    DPR_CAP: 2,
    AUTOSAVE_DEBOUNCE_MS: 800,
    MAX_SE_VOLUME: 100,
    DEFAULT_SE_VOLUME: 100 // 0..100 (previous 100% level is the new MAX, protected from clipping)
  });
})(window);
