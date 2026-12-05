/* 異界超越 — Persistent Game State Store, Equipment Instances (opts:[] reserved), Presets (16),
 * Breakthrough (突破), ☆7 Ability Trees, Auto-Sell, Offline Return Rewards (24h cap) & Arena Random Match */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var CFG = IKAI.CONFIG;
  var SEC = IKAI.SEC;
  var C = IKAI.CONST;

  var state = null;
  var saveTimer = 0;
  var listeners = [];
  var pendingPartyUpdate = false;
  var pendingOfflineReward = null;
  var arenaMatch = null;
  var uidSeq = 1;

  function makeUid() {
    uidSeq += 1;
    return 'e' + Date.now().toString(36) + '_' + uidSeq.toString(36) + '_' + Math.floor(Math.random() * 1296).toString(36);
  }

  function createFreshState() {
    var now = Date.now();
    var heroes = Object.create(null);
    var starters = IKAI.DATA_HEROES.STARTER_IDS;
    for (var i = 0; i < starters.length; i++) {
      var id = starters[i];
      var def = IKAI.DATA_HEROES.MAP[id];
      heroes[id] = {
        stars: def.initStars,
        equip: { weapon: null, armor: null, acc1: null, acc2: null },
        tree: []
      };
    }

    // Give each starter a clean ☆「並」or「良」weapon/armor so player can inspect & merge immediately
    var bag = [];
    var initGear = [
      { id: 'eq_frontier_weapon', q: 1, to: 'baldo', slot: 'weapon' },
      { id: 'eq_frontier_armor',  q: 1, to: 'baldo', slot: 'armor' },
      { id: 'eq_steam_weapon',    q: 2, to: 'renji', slot: 'weapon' },
      { id: 'eq_steam_armor',     q: 1, to: 'renji', slot: 'armor' },
      { id: 'eq_glacier_weapon',  q: 1, to: 'minato', slot: 'weapon' },
      { id: 'eq_sakura_weapon',   q: 1, to: 'koharu', slot: 'weapon' },
      { id: 'eq_frontier_weapon', q: 0, to: null },
      { id: 'eq_frontier_weapon', q: 0, to: null } // Ready pair to experience 2-item ☆ merge!
    ];
    for (var g = 0; g < initGear.length; g++) {
      var ig = initGear[g];
      var uid = makeUid();
      bag.push({ uid: uid, id: ig.id, quality: ig.q, stars: 1, locked: false, opts: [] }); // opts reserved for future system
      if (ig.to && heroes[ig.to]) heroes[ig.to].equip[ig.slot] = uid;
    }

    var presets = [];
    for (var p = 0; p < CFG.MAX_PRESETS; p++) presets.push(null);

    return {
      schemaVersion: CFG.SCHEMA_VERSION,
      createdAt: now,
      lastSeenAt: now,
      currencies: {
        gold: 1200, core: 0, tower: 0, arena: 0, raid: 0, assault: 0, medal: 0,
        ev_sakura: 0, ev_summer: 0, ev_autumn: 0, ev_winter: 0,
        ev_school: 0, ev_martial: 0, ev_onsen: 0, ev_thief: 0
      },
      shards: { baldo: 5, renji: 5, minato: 5, koharu: 5 },
      heroes: heroes,
      party: ['baldo', 'renji', 'minato', 'koharu'],
      assaultTeams: [
        ['baldo', 'renji', 'minato', 'koharu'],
        [null, null, null, null],
        [null, null, null, null]
      ],
      bag: bag,
      presets: presets,
      progress: {
        clearedStages: {},
        lastFarmStageId: 'area_1_1',
        towers: { tower_1: 0, tower_2: 0, tower_3: 0 }, // highest cleared floor 0..100
        assaultBest: { as_phys: 0, as_mag: 0, as_cc: 0 },
        assaultClaimed: { as_phys: [], as_mag: [], as_cc: [] }
      },
      codex: {
        heroes: { baldo: 1, renji: 1, minato: 1, koharu: 1 },
        foes: {},
        equips: {
          eq_frontier_weapon: 1, eq_frontier_armor: 1,
          eq_steam_weapon: 1, eq_steam_armor: 1,
          eq_glacier_weapon: 1, eq_sakura_weapon: 1
        }
      },
      autoSell: {
        enabled: false,
        maxQuality: 0, // 0=並のみ, 1=良以下, 2=優以下, 3=匠以下 (極=4 never auto-sold by default!)
        keepEvent: true
      },
      settings: {
        speed: 1,          // 1 | 2 | 3
        autoLoop: true,
        towerAutoClimb: false,
        cutinMode: 'boss', // 'always' | 'boss' | 'off'
        seVolume: CFG.DEFAULT_SE_VOLUME,
        smoothMode: 'std', // 'std' (60fps) | 'eco' (power-saving 30fps)
        tutorialSeen: false
      },
      stats: {
        battlesWon: 0,
        autoLoopClears: 0,
        arenaWins: 0,
        raidWins: 0,
        mergesDone: 0
      }
    };
  }

  // Strict schema validator & sanitizer for load / import (rejects unknown keys, clamps ranges!)
  function validateAndHydrate(raw) {
    var fresh = createFreshState();
    if (!raw || typeof raw !== 'object') return fresh;
    var now = Date.now();
    fresh.createdAt = SEC.clampInt(raw.createdAt, 0, now + CFG.CLOCK_SKEW_TOLERANCE_MS, now);
    fresh.lastSeenAt = SEC.clampInt(raw.lastSeenAt, 0, now + CFG.CLOCK_SKEW_TOLERANCE_MS, now);

    // Currencies (+ SCHEMA v1 -> v2 migration: grant legacy `event` balance equally to all 8 event tokens!)
    var rawVer = SEC.clampInt(raw.schemaVersion, 1, CFG.SCHEMA_VERSION, 1);
    if (raw.currencies && typeof raw.currencies === 'object') {
      var cKeys = Object.keys(fresh.currencies);
      for (var ci = 0; ci < cKeys.length; ci++) {
        var ck = cKeys[ci];
        fresh.currencies[ck] = SEC.clampInt(raw.currencies[ck], 0, 999999999, fresh.currencies[ck]);
      }
      if (rawVer < 2 && raw.currencies.event > 0) {
        var legacyEv = SEC.clampInt(raw.currencies.event, 0, 999999999, 0);
        for (var ei = 0; ei < C.EVENT_CURRENCY_IDS.length; ei++) {
          var ek = C.EVENT_CURRENCY_IDS[ei];
          fresh.currencies[ek] = Math.min(999999999, fresh.currencies[ek] + legacyEv);
        }
      }
    }

    // Shards
    fresh.shards = Object.create(null);
    if (raw.shards && typeof raw.shards === 'object') {
      var hIds = Object.keys(IKAI.DATA_HEROES.MAP);
      for (var si = 0; si < hIds.length; si++) {
        var hid = hIds[si];
        var sv = SEC.clampInt(raw.shards[hid], 0, 99999, 0);
        if (sv > 0) fresh.shards[hid] = sv;
      }
    }

    // Bag (strict individual equipment instances, preserving reserved opts: [])
    fresh.bag = [];
    var validUids = Object.create(null);
    if (Array.isArray(raw.bag)) {
      var lim = Math.min(raw.bag.length, CFG.MAX_EQUIP_BAG);
      for (var bi = 0; bi < lim; bi++) {
        var it = raw.bag[bi];
        if (!it || typeof it !== 'object') continue;
        var eqId = SEC.safeStr(it.id, 48, '');
        if (!IKAI.DATA_EQUIP.MAP[eqId]) continue;
        var uid = SEC.safeStr(it.uid, 48, '') || makeUid();
        if (validUids[uid]) uid = makeUid();
        validUids[uid] = 1;
        fresh.bag.push({
          uid: uid,
          id: eqId,
          quality: SEC.clampInt(it.quality, 0, 4, 0),
          stars: SEC.clampInt(it.stars, 1, CFG.MAX_STARS, 1),
          locked: Boolean(it.locked),
          opts: [] // Reserved for future material-based option enhancement
        });
      }
    }

    // Owned heroes
    var assignedUid = Object.create(null);
    fresh.heroes = Object.create(null);
    if (raw.heroes && typeof raw.heroes === 'object') {
      var allH = Object.keys(IKAI.DATA_HEROES.MAP);
      for (var hi = 0; hi < allH.length; hi++) {
        var id = allH[hi];
        var rh = raw.heroes[id];
        if (!rh || typeof rh !== 'object') continue;
        var def = IKAI.DATA_HEROES.MAP[id];
        var eq = { weapon: null, armor: null, acc1: null, acc2: null };
        if (rh.equip && typeof rh.equip === 'object') {
          var slots = ['weapon', 'armor', 'acc1', 'acc2'];
          for (var sl = 0; sl < 4; sl++) {
            var sk = slots[sl];
            var u = SEC.safeStr(rh.equip[sk], 48, '');
            if (u && validUids[u] && !assignedUid[u]) {
              var inst = findInArr(fresh.bag, u);
              if (inst && IKAI.DATA_EQUIP.MAP[inst.id].slot === sk) {
                eq[sk] = u;
                assignedUid[u] = id;
              }
            }
          }
        }
        var tree = sanitizeTreeNodes(rh.tree);
        fresh.heroes[id] = {
          stars: SEC.clampInt(rh.stars, def.initStars, CFG.MAX_STARS, def.initStars),
          equip: eq,
          tree: tree
        };
      }
    }
    // Ensure initial 4 starters are always owned
    for (var st = 0; st < IKAI.DATA_HEROES.STARTER_IDS.length; st++) {
      var sid = IKAI.DATA_HEROES.STARTER_IDS[st];
      if (!fresh.heroes[sid]) {
        fresh.heroes[sid] = { stars: IKAI.DATA_HEROES.MAP[sid].initStars, equip: { weapon: null, armor: null, acc1: null, acc2: null }, tree: [] };
      }
    }

    // Active Party (up to 4 unique owned heroes)
    var party = [];
    if (Array.isArray(raw.party)) {
      for (var pi = 0; pi < raw.party.length && party.length < 4; pi++) {
        var pid = SEC.safeStr(raw.party[pi], 32, '');
        if (pid && fresh.heroes[pid] && party.indexOf(pid) < 0) party.push(pid);
      }
    }
    var ownedKeys = Object.keys(fresh.heroes);
    for (var ok = 0; ok < ownedKeys.length && party.length < 4; ok++) {
      if (party.indexOf(ownedKeys[ok]) < 0) party.push(ownedKeys[ok]);
    }
    fresh.party = party;

    // Total Assault 4x3 relay teams (12 unique slots, null allowed)
    var usedAssault = Object.create(null);
    var aTeams = [[null, null, null, null], [null, null, null, null], [null, null, null, null]];
    var hasRawAssault = Array.isArray(raw.assaultTeams) && raw.assaultTeams.length > 0;
    if (hasRawAssault) {
      for (var ti = 0; ti < 3; ti++) {
        var rt = Array.isArray(raw.assaultTeams[ti]) ? raw.assaultTeams[ti] : [];
        for (var ts = 0; ts < 4; ts++) {
          var aid = rt[ts] ? SEC.safeStr(rt[ts], 32, '') : '';
          if (aid && fresh.heroes[aid] && !usedAssault[aid]) {
            aTeams[ti][ts] = aid;
            usedAssault[aid] = 1;
          }
        }
      }
    } else {
      // Seed from active party + remaining owned heroes for v1 saves
      for (var sp0 = 0; sp0 < fresh.party.length && sp0 < 4; sp0++) {
        aTeams[0][sp0] = fresh.party[sp0];
        usedAssault[fresh.party[sp0]] = 1;
      }
      var rest = ownedKeys.filter(function (id) { return !usedAssault[id]; });
      var ri = 0;
      for (var ti2 = 1; ti2 < 3; ti2++) {
        for (var ts2 = 0; ts2 < 4 && ri < rest.length; ts2++) {
          aTeams[ti2][ts2] = rest[ri];
          usedAssault[rest[ri]] = 1;
          ri++;
        }
      }
    }
    fresh.assaultTeams = aTeams;

    // Presets (16 slots; legacy `formation` field safely ignored)
    if (Array.isArray(raw.presets)) {
      for (var pr = 0; pr < CFG.MAX_PRESETS; pr++) {
        var rp = raw.presets[pr];
        if (!rp || typeof rp !== 'object') { fresh.presets[pr] = null; continue; }
        var pName = SEC.safeStr(rp.name, 16, '編成' + (pr + 1));
        var pIds = [];
        if (Array.isArray(rp.party)) {
          for (var j = 0; j < rp.party.length && pIds.length < 4; j++) {
            var qid = SEC.safeStr(rp.party[j], 32, '');
            if (qid && fresh.heroes[qid] && pIds.indexOf(qid) < 0) pIds.push(qid);
          }
        }
        var pEq = Object.create(null);
        var pTr = Object.create(null);
        for (var j2 = 0; j2 < pIds.length; j2++) {
          var hid2 = pIds[j2];
          var pe = rp.equips && rp.equips[hid2];
          pEq[hid2] = {
            weapon: pe && validUids[pe.weapon] ? pe.weapon : null,
            armor:  pe && validUids[pe.armor] ? pe.armor : null,
            acc1:   pe && validUids[pe.acc1] ? pe.acc1 : null,
            acc2:   pe && validUids[pe.acc2] ? pe.acc2 : null
          };
          pTr[hid2] = sanitizeTreeNodes(rp.trees && rp.trees[hid2]);
        }
        fresh.presets[pr] = pIds.length ? { name: pName, party: pIds, equips: pEq, trees: pTr } : null;
      }
    }

    // Progress
    if (raw.progress && typeof raw.progress === 'object') {
      if (raw.progress.clearedStages && typeof raw.progress.clearedStages === 'object') {
        var cs = Object.keys(raw.progress.clearedStages);
        for (var csi = 0; csi < cs.length; csi++) {
          if (IKAI.DATA_WORLD.STAGE_MAP[cs[csi]] && raw.progress.clearedStages[cs[csi]]) {
            fresh.progress.clearedStages[cs[csi]] = 1;
          }
        }
      }
      var lf = SEC.safeStr(raw.progress.lastFarmStageId, 40, 'area_1_1');
      fresh.progress.lastFarmStageId = IKAI.DATA_WORLD.STAGE_MAP[lf] ? lf : 'area_1_1';
      if (raw.progress.towers && typeof raw.progress.towers === 'object') {
        ['tower_1', 'tower_2', 'tower_3'].forEach(function (tk) {
          fresh.progress.towers[tk] = SEC.clampInt(raw.progress.towers[tk], 0, 100, 0);
        });
      }
      if (raw.progress.assaultBest && typeof raw.progress.assaultBest === 'object') {
        ['as_phys', 'as_mag', 'as_cc'].forEach(function (ak) {
          fresh.progress.assaultBest[ak] = SEC.clampInt(raw.progress.assaultBest[ak], 0, 99999999, 0);
        });
      }
      if (raw.progress.assaultClaimed && typeof raw.progress.assaultClaimed === 'object') {
        ['as_phys', 'as_mag', 'as_cc'].forEach(function (ak) {
          var arr = raw.progress.assaultClaimed[ak];
          if (Array.isArray(arr)) {
            fresh.progress.assaultClaimed[ak] = arr.filter(function (v) { return typeof v === 'number' && Number.isFinite(v) && v >= 0 && v < 10; });
          }
        });
      }
    }

    // Codex
    if (raw.codex && typeof raw.codex === 'object') {
      if (raw.codex.foes && typeof raw.codex.foes === 'object') {
        Object.keys(raw.codex.foes).forEach(function (fid) {
          if ((IKAI.DATA_ENEMIES.MAP[fid] || IKAI.DATA_BOSSES.MAP[fid]) && raw.codex.foes[fid]) fresh.codex.foes[fid] = 1;
        });
      }
      if (raw.codex.equips && typeof raw.codex.equips === 'object') {
        Object.keys(raw.codex.equips).forEach(function (eid) {
          if (IKAI.DATA_EQUIP.MAP[eid] && raw.codex.equips[eid]) fresh.codex.equips[eid] = 1;
        });
      }
    }
    Object.keys(fresh.heroes).forEach(function (id) { fresh.codex.heroes[id] = 1; });
    fresh.bag.forEach(function (b) { fresh.codex.equips[b.id] = 1; });

    // Auto-sell
    if (raw.autoSell && typeof raw.autoSell === 'object') {
      fresh.autoSell.enabled = Boolean(raw.autoSell.enabled);
      fresh.autoSell.maxQuality = SEC.clampInt(raw.autoSell.maxQuality, 0, 3, 0);
      fresh.autoSell.keepEvent = raw.autoSell.keepEvent !== false;
    }

    // Settings
    if (raw.settings && typeof raw.settings === 'object') {
      var sp = SEC.clampInt(raw.settings.speed, 1, 3, 1);
      fresh.settings.speed = (sp === 1 || sp === 2 || sp === 3) ? sp : 1;
      fresh.settings.autoLoop = raw.settings.autoLoop !== false;
      fresh.settings.towerAutoClimb = Boolean(raw.settings.towerAutoClimb);
      var cm = SEC.safeStr(raw.settings.cutinMode, 10, 'boss');
      fresh.settings.cutinMode = (cm === 'always' || cm === 'boss' || cm === 'off') ? cm : 'boss';
      fresh.settings.seVolume = SEC.clampInt(raw.settings.seVolume, 0, CFG.MAX_SE_VOLUME, CFG.DEFAULT_SE_VOLUME);
      var sm = SEC.safeStr(raw.settings.smoothMode, 6, 'std');
      fresh.settings.smoothMode = (sm === 'std' || sm === 'eco') ? sm : 'std';
      fresh.settings.tutorialSeen = Boolean(raw.settings.tutorialSeen);
    }

    // Stats
    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(fresh.stats).forEach(function (k) {
        fresh.stats[k] = SEC.clampInt(raw.stats[k], 0, 99999999, 0);
      });
    }
    return fresh;
  }

  function sanitizeTreeNodes(arr) {
    var allowed = {
      off_1:1, off_2:1, off_3:1, off_4:1,
      def_1:1, def_2:1, def_3:1, def_4:1,
      tec_1:1, tec_2:1, tec_3:1, tec_4:1
    };
    var out = [];
    if (!Array.isArray(arr)) return out;
    for (var i = 0; i < arr.length && out.length < CFG.TREE_MAX_POINTS; i++) {
      var id = String(arr[i]);
      if (allowed[id] && out.indexOf(id) < 0) out.push(id);
    }
    return out;
  }

  function findInArr(bag, uid) {
    for (var i = 0; i < bag.length; i++) if (bag[i].uid === uid) return bag[i];
    return null;
  }

  function scheduleSave() {
    if (!state) return;
    state.lastSeenAt = Date.now();
    if (saveTimer) root.clearTimeout(saveTimer);
    saveTimer = root.setTimeout(function () {
      saveTimer = 0;
      IKAI.STORAGE.saveAtomic(state);
    }, CFG.AUTOSAVE_DEBOUNCE_MS);
  }

  function emit(reason) {
    for (var i = 0; i < listeners.length; i++) {
      try { listeners[i](reason || 'change'); } catch (e) {}
    }
  }

  function markPartyChanged() {
    if (IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked()) {
      pendingPartyUpdate = true;
    } else if (IKAI.ENGINE && IKAI.ENGINE.syncIdleAllies) {
      IKAI.ENGINE.syncIdleAllies();
    }
    scheduleSave();
    emit('party');
  }

  function consumePendingPartyUpdate() {
    var had = pendingPartyUpdate;
    pendingPartyUpdate = false;
    if (had) emit('pendingCleared');
    return had;
  }

  // Quality drop roll (higher star stage gently boosts 良/優/匠/極 rates, drops ALWAYS ☆!)
  function rollDropQuality(stageStars) {
    var s = Math.max(1, Math.min(7, stageStars || 1));
    var r = Math.random() * 100;
    var pKiwami = 1.5 + (s - 1) * 1.4; // 1.5% .. 9.9%
    var pTakumi = 6.0 + (s - 1) * 2.5; // 6% .. 21%
    var pYu     = 18.0 + (s - 1) * 2.4;
    var pRyo    = 30.0;
    if (r < pKiwami) return 4;
    if (r < pKiwami + pTakumi) return 3;
    if (r < pKiwami + pTakumi + pYu) return 2;
    if (r < pKiwami + pTakumi + pYu + pRyo) return 1;
    return 0;
  }

  function addEquipDrop(eqId, quality, allowAutoSell) {
    var def = IKAI.DATA_EQUIP.MAP[eqId];
    if (!def) return { kept: false, soldGold: 0 };
    var q = Math.max(0, Math.min(4, quality));
    state.codex.equips[eqId] = 1;
    var shouldSell = allowAutoSell && state.autoSell.enabled && q <= state.autoSell.maxQuality && !(def.isEvent && state.autoSell.keepEvent);
    if (shouldSell || state.bag.length >= CFG.MAX_EQUIP_BAG) {
      var g = C.QUALITIES[q].sell;
      state.currencies.gold += g;
      return { kept: false, soldGold: g, def: def, quality: q };
    }
    var inst = { uid: makeUid(), id: eqId, quality: q, stars: 1, locked: false, opts: [] };
    state.bag.push(inst);
    return { kept: true, inst: inst, def: def, quality: q, soldGold: 0 };
  }

  function getEquipOwner(uid) {
    var keys = Object.keys(state.heroes);
    for (var i = 0; i < keys.length; i++) {
      var eq = state.heroes[keys[i]].equip;
      if (eq.weapon === uid || eq.armor === uid || eq.acc1 === uid || eq.acc2 === uid) return keys[i];
    }
    return null;
  }

  function equipItem(heroId, uid) {
    var h = state.heroes[heroId];
    var inst = findInArr(state.bag, uid);
    if (!h || !inst) return false;
    var def = IKAI.DATA_EQUIP.MAP[inst.id];
    var prevOwner = getEquipOwner(uid);
    if (prevOwner && prevOwner !== heroId) {
      state.heroes[prevOwner].equip[def.slot] = null;
    }
    h.equip[def.slot] = uid;
    markPartyChanged();
    return true;
  }

  function unequipSlot(heroId, slot) {
    var h = state.heroes[heroId];
    if (!h || !h.equip[slot]) return false;
    h.equip[slot] = null;
    markPartyChanged();
    return true;
  }

  function toggleLockEquip(uid) {
    var inst = findInArr(state.bag, uid);
    if (!inst) return false;
    inst.locked = !inst.locked;
    scheduleSave();
    emit('equip');
    return inst.locked;
  }

  // Merge TWO identical equipment instances (same id, same quality, same stars < 7) -> stars + 1
  function mergeEquipPair(baseUid, matUid) {
    if (baseUid === matUid) return { ok: false, msg: '同じ装備同士は合成できません。' };
    var a = findInArr(state.bag, baseUid);
    var b = findInArr(state.bag, matUid);
    if (!a || !b) return { ok: false, msg: '対象の装備が見つかりません。' };
    if (b.locked) return { ok: false, msg: '保護中の装備は素材にできません。' };
    if (a.id !== b.id || a.quality !== b.quality || a.stars !== b.stars) {
      return { ok: false, msg: '同名・同品質・同星の装備2つが必要です。' };
    }
    if (a.stars >= CFG.MAX_STARS) return { ok: false, msg: 'すでに最高星です。' };
    var ownerB = getEquipOwner(matUid);
    if (ownerB) state.heroes[ownerB].equip[IKAI.DATA_EQUIP.MAP[b.id].slot] = null;
    a.stars += 1;
    state.bag = state.bag.filter(function (x) { return x.uid !== matUid; });
    state.stats.mergesDone += 1;
    markPartyChanged();
    emit('equip');
    return { ok: true, inst: a };
  }

  // Batch merge all eligible identical pairs (skips locked/equipped as material so nothing precious vanishes)
  function batchMergeAll() {
    var count = 0;
    var safety = 0;
    while (safety < 400) {
      safety++;
      var mergedOne = false;
      var groups = Object.create(null);
      for (var i = 0; i < state.bag.length; i++) {
        var it = state.bag[i];
        if (it.stars >= CFG.MAX_STARS) continue;
        var k = it.id + '|' + it.quality + '|' + it.stars;
        if (!groups[k]) groups[k] = [];
        groups[k].push(it);
      }
      var gKeys = Object.keys(groups);
      for (var g = 0; g < gKeys.length; g++) {
        var arr = groups[gKeys[g]];
        if (arr.length < 2) continue;
        // Prefer equipped or locked item as base, unlocked & unequipped as material
        arr.sort(function (x, y) {
          var sx = (getEquipOwner(x.uid) ? 2 : 0) + (x.locked ? 1 : 0);
          var sy = (getEquipOwner(y.uid) ? 2 : 0) + (y.locked ? 1 : 0);
          return sy - sx;
        });
        var base = arr[0];
        var mat = null;
        for (var m = arr.length - 1; m >= 1; m--) {
          if (!arr[m].locked && !getEquipOwner(arr[m].uid)) { mat = arr[m]; break; }
        }
        if (mat) {
          base.stars += 1;
          state.bag = state.bag.filter(function (x) { return x.uid !== mat.uid; });
          count++;
          state.stats.mergesDone += 1;
          mergedOne = true;
        }
      }
      if (!mergedOne) break;
    }
    if (count > 0) { markPartyChanged(); emit('equip'); }
    return count;
  }

  // Dry-run preview of batchMergeAll() so players can inspect before merging!
  function previewBatchMerge() {
    var sim = [];
    for (var i = 0; i < state.bag.length; i++) {
      var b = state.bag[i];
      sim.push({
        uid: b.uid,
        id: b.id,
        quality: b.quality,
        stars: b.stars,
        locked: Boolean(b.locked),
        equipped: Boolean(getEquipOwner(b.uid))
      });
    }
    var rowMap = Object.create(null);
    var totalMerges = 0;
    var safety = 0;
    while (safety < 400) {
      safety++;
      var mergedOne = false;
      var groups = Object.create(null);
      for (var j = 0; j < sim.length; j++) {
        var it = sim[j];
        if (it.stars >= CFG.MAX_STARS) continue;
        var k = it.id + '|' + it.quality + '|' + it.stars;
        if (!groups[k]) groups[k] = [];
        groups[k].push(it);
      }
      var gKeys = Object.keys(groups);
      for (var g = 0; g < gKeys.length; g++) {
        var arr = groups[gKeys[g]];
        if (arr.length < 2) continue;
        arr.sort(function (x, y) {
          var sx = (x.equipped ? 2 : 0) + (x.locked ? 1 : 0);
          var sy = (y.equipped ? 2 : 0) + (y.locked ? 1 : 0);
          return sy - sx;
        });
        var base = arr[0];
        var mat = null;
        for (var m = arr.length - 1; m >= 1; m--) {
          if (!arr[m].locked && !arr[m].equipped) { mat = arr[m]; break; }
        }
        if (mat) {
          var fromS = base.stars;
          base.stars += 1;
          var rk = base.id + '|' + base.quality + '|' + fromS + '|' + base.stars;
          if (!rowMap[rk]) {
            var def = IKAI.DATA_EQUIP.MAP[base.id];
            rowMap[rk] = {
              id: base.id,
              name: def ? def.name : base.id,
              quality: base.quality,
              fromStars: fromS,
              toStars: base.stars,
              count: 0
            };
          }
          rowMap[rk].count += 1;
          sim = sim.filter(function (x) { return x.uid !== mat.uid; });
          totalMerges += 1;
          mergedOne = true;
        }
      }
      if (!mergedOne) break;
    }
    var rows = Object.keys(rowMap).map(function (rk2) { return rowMap[rk2]; });
    rows.sort(function (a, b) {
      return (b.quality - a.quality) || (b.toStars - a.toStars) || (a.name < b.name ? -1 : a.name > b.name ? 1 : 0);
    });
    return { totalMerges: totalMerges, rows: rows };
  }

  // Auto-equip optimal 4 slots for a hero using ONLY unequipped items + hero's own equipped items (never steals from teammates!)
  function autoEquipHero(heroId, mode) {
    var h = state.heroes[heroId];
    if (!h || !IKAI.FORMULAS) return 0;
    var wMap = {
      atk: { atk: 3.2, crit: 320, brk: 18, spd: 1.4, hp: 0.14, def: 0.4, mdef: 0.3, mag: 0.2, atkPct: 480, hpPct: 60 },
      mag: { mag: 3.2, crit: 240, brk: 14, spd: 1.5, hp: 0.14, def: 0.3, mdef: 0.5, atk: 0.2, magPct: 480, statusHit: 220 },
      def: { hp: 0.72, def: 2.8, mdef: 2.8, spd: 0.9, atk: 0.4, mag: 0.4, brk: 12, hpPct: 520, defPct: 380, mdefPct: 380 },
      spd: { spd: 6.5, brk: 24, atk: 1.4, mag: 1.4, crit: 180, hp: 0.18, def: 0.5, mdef: 0.5, statusHit: 280 }
    };
    var w = wMap[mode] || wMap.atk;
    function scoreItem(inst) {
      var es = IKAI.FORMULAS.calcEquipStats(inst);
      var f = es.flat, p = es.pct;
      return (f.hp || 0) * (w.hp || 0) +
             (f.atk || 0) * (w.atk || 0) +
             (f.mag || 0) * (w.mag || 0) +
             (f.def || 0) * (w.def || 0) +
             (f.mdef || 0) * (w.mdef || 0) +
             (f.spd || 0) * (w.spd || 0) +
             (f.crit || 0) * (w.crit || 0) +
             (f.brk || 0) * (w.brk || 0) +
             (p.hpPct || 0) * (w.hpPct || 0) +
             (p.atkPct || 0) * (w.atkPct || 0) +
             (p.magPct || 0) * (w.magPct || 0) +
             (p.defPct || 0) * (w.defPct || 0) +
             (p.mdefPct || 0) * (w.mdefPct || 0) +
             (p.statusHit || 0) * (w.statusHit || 0) +
             inst.stars * 25 + inst.quality * 15;
    }
    var slots = ['weapon', 'armor', 'acc1', 'acc2'];
    var changed = 0;
    for (var s = 0; s < slots.length; s++) {
      var sl = slots[s];
      var best = null, bestSc = -1;
      for (var i = 0; i < state.bag.length; i++) {
        var it = state.bag[i];
        var def = IKAI.DATA_EQUIP.MAP[it.id];
        if (!def || def.slot !== sl) continue;
        var ow = getEquipOwner(it.uid);
        if (ow && ow !== heroId) continue;
        var sc = scoreItem(it);
        if (sc > bestSc) { bestSc = sc; best = it; }
      }
      if (best && h.equip[sl] !== best.uid) {
        h.equip[sl] = best.uid;
        changed += 1;
      }
    }
    if (changed > 0) { markPartyChanged(); emit('equip'); }
    return changed;
  }

  // Lightweight navigation notice flags (breakthrough ready / equip merge ready / pending return reward)
  function getNavNotices() {
    var partyBreak = false;
    var hIds = Object.keys(state.heroes);
    for (var i = 0; i < hIds.length; i++) {
      var id = hIds[i];
      var h = state.heroes[id];
      if (!h || h.stars >= CFG.MAX_STARS) continue;
      var cost = C.BREAKTHROUGH_COST[h.stars];
      if (cost && (state.shards[id] || 0) >= cost.shards && state.currencies.gold >= cost.gold && state.currencies.core >= cost.core) {
        partyBreak = true;
        break;
      }
    }
    var equipMerge = false;
    var groups = Object.create(null);
    for (var j = 0; j < state.bag.length; j++) {
      var it = state.bag[j];
      if (it.stars >= CFG.MAX_STARS) continue;
      var k = it.id + '|' + it.quality + '|' + it.stars;
      if (!groups[k]) groups[k] = { total: 0, free: 0 };
      groups[k].total += 1;
      if (!it.locked && !getEquipOwner(it.uid)) groups[k].free += 1;
      if (groups[k].total >= 2 && groups[k].free >= 1) { equipMerge = true; break; }
    }
    return { partyBreak: partyBreak, equipMerge: equipMerge, offline: Boolean(pendingOfflineReward) };
  }

  function sellValue(inst) {
    var base = C.QUALITIES[inst.quality].sell;
    return Math.round(base * Math.pow(1.85, inst.stars - 1));
  }

  function sellEquipOne(uid) {
    var inst = findInArr(state.bag, uid);
    if (!inst || inst.locked || getEquipOwner(uid)) return 0;
    var val = sellValue(inst);
    state.bag = state.bag.filter(function (x) { return x.uid !== uid; });
    state.currencies.gold += val;
    scheduleSave();
    emit('equip');
    return val;
  }

  function previewBulkSell(maxQuality, includeEvent, maxStars) {
    var targets = [];
    var totalGold = 0;
    for (var i = 0; i < state.bag.length; i++) {
      var it = state.bag[i];
      if (it.locked || getEquipOwner(it.uid)) continue;
      if (it.quality > maxQuality) continue;
      if (it.stars > (maxStars || 1)) continue;
      var def = IKAI.DATA_EQUIP.MAP[it.id];
      if (!includeEvent && def && def.isEvent) continue;
      targets.push(it.uid);
      totalGold += sellValue(it);
    }
    return { count: targets.length, gold: totalGold, uids: targets };
  }

  function executeBulkSell(uids) {
    var set = Object.create(null);
    for (var i = 0; i < uids.length; i++) set[uids[i]] = 1;
    var gained = 0, sold = 0;
    var next = [];
    for (var j = 0; j < state.bag.length; j++) {
      var it = state.bag[j];
      if (set[it.uid] && !it.locked && !getEquipOwner(it.uid)) {
        gained += sellValue(it);
        sold += 1;
      } else {
        next.push(it);
      }
    }
    state.bag = next;
    state.currencies.gold += gained;
    scheduleSave();
    emit('equip');
    return { sold: sold, gold: gained };
  }

  // Unlock or Breakthrough (突破) Hero
  function grantHero(heroId) {
    var def = IKAI.DATA_HEROES.MAP[heroId];
    if (!def) return false;
    if (state.heroes[heroId]) {
      state.shards[heroId] = (state.shards[heroId] || 0) + 15;
      return false;
    }
    state.heroes[heroId] = {
      stars: def.initStars,
      equip: { weapon: null, armor: null, acc1: null, acc2: null },
      tree: []
    };
    state.codex.heroes[heroId] = 1;
    scheduleSave();
    emit('hero');
    return true;
  }

  function addShards(heroId, qty) {
    if (!IKAI.DATA_HEROES.MAP[heroId] || qty <= 0) return;
    state.shards[heroId] = (state.shards[heroId] || 0) + Math.floor(qty);
  }

  function breakthroughHero(heroId) {
    var h = state.heroes[heroId];
    if (!h) return { ok: false, msg: '未加入の仲間です。' };
    if (h.stars >= CFG.MAX_STARS) return { ok: false, msg: 'すでに最高星です。' };
    var cost = C.BREAKTHROUGH_COST[h.stars];
    var haveS = state.shards[heroId] || 0;
    if (haveS < cost.shards) return { ok: false, msg: '欠片が足りません（あと ' + (cost.shards - haveS) + '）。' };
    if (state.currencies.gold < cost.gold) return { ok: false, msg: '金貨が足りません。' };
    if (state.currencies.core < cost.core) return { ok: false, msg: '星核が足りません。' };
    state.shards[heroId] = haveS - cost.shards;
    state.currencies.gold -= cost.gold;
    state.currencies.core -= cost.core;
    h.stars += 1;
    markPartyChanged();
    emit('hero');
    return { ok: true, stars: h.stars };
  }

  // ☆7 Ability Tree: 3 branches x 4 nodes, max 7pt, linear prereq inside each branch, FREE reset!
  function canToggleTreeNode(heroId, nodeId) {
    var h = state.heroes[heroId];
    if (!h || h.stars < CFG.MAX_STARS) return { ok: false, msg: '☆☆☆☆☆☆☆ で解放されます。' };
    var parts = nodeId.split('_');
    var br = parts[0], num = Number(parts[1]);
    var taken = h.tree.indexOf(nodeId) >= 0;
    if (taken) {
      var nextId = br + '_' + (num + 1);
      if (num < 4 && h.tree.indexOf(nextId) >= 0) return { ok: false, msg: '先の節を先に外してください。' };
      return { ok: true, action: 'remove' };
    }
    if (h.tree.length >= CFG.TREE_MAX_POINTS) return { ok: false, msg: '上限（7点）に達しています。' };
    if (num > 1 && h.tree.indexOf(br + '_' + (num - 1)) < 0) return { ok: false, msg: '手前の節から順に解放します。' };
    return { ok: true, action: 'add' };
  }

  function toggleTreeNode(heroId, nodeId) {
    var chk = canToggleTreeNode(heroId, nodeId);
    if (!chk.ok) return chk;
    var h = state.heroes[heroId];
    if (chk.action === 'add') h.tree.push(nodeId);
    else h.tree = h.tree.filter(function (x) { return x !== nodeId; });
    markPartyChanged();
    emit('hero');
    return chk;
  }

  function resetTree(heroId) {
    var h = state.heroes[heroId];
    if (!h || h.tree.length === 0) return false;
    h.tree = [];
    markPartyChanged();
    emit('hero');
    return true;
  }

  // Total Assault 4x3 relay team management (zero duplicate heroes across all 12 slots!)
  function findAssaultOwner(heroId) {
    if (!state.assaultTeams) return null;
    for (var t = 0; t < 3; t++) {
      for (var s = 0; s < 4; s++) {
        if (state.assaultTeams[t][s] === heroId) return { team: t, slot: s };
      }
    }
    return null;
  }

  function setAssaultSlot(teamIdx, slotIdx, heroId) {
    if (teamIdx < 0 || teamIdx > 2 || slotIdx < 0 || slotIdx > 3) return false;
    if (!heroId) {
      state.assaultTeams[teamIdx][slotIdx] = null;
      markPartyChanged();
      emit('party');
      return true;
    }
    if (!state.heroes[heroId]) return false;
    var prev = findAssaultOwner(heroId);
    var cur = state.assaultTeams[teamIdx][slotIdx];
    if (prev) state.assaultTeams[prev.team][prev.slot] = cur || null;
    state.assaultTeams[teamIdx][slotIdx] = heroId;
    markPartyChanged();
    emit('party');
    return true;
  }

  function autoFillAssaultTeams() {
    var owned = Object.keys(state.heroes);
    // Sort owned heroes by individual power descending
    owned.sort(function (a, b) {
      var pa = IKAI.FORMULAS ? IKAI.FORMULAS.calcUnitPower(IKAI.FORMULAS.calcHeroStats(state, a, 0, null)) : 0;
      var pb = IKAI.FORMULAS ? IKAI.FORMULAS.calcUnitPower(IKAI.FORMULAS.calcHeroStats(state, b, 0, null)) : 0;
      return pb - pa;
    });
    var teams = [[null, null, null, null], [null, null, null, null], [null, null, null, null]];
    for (var i = 0; i < Math.min(12, owned.length); i++) {
      teams[Math.floor(i / 4)][i % 4] = owned[i];
    }
    state.assaultTeams = teams;
    markPartyChanged();
    emit('party');
    return teams;
  }

  function getValidAssaultTeams() {
    var out = [];
    var src = state.assaultTeams || [];
    for (var t = 0; t < 3; t++) {
      var row = (src[t] || []).filter(function (id) { return Boolean(id && state.heroes[id]); });
      if (row.length > 0) out.push({ index: t, ids: row });
    }
    return out;
  }

  // Presets (16 slots) — saves party, equips & ☆7 ability trees!
  function savePreset(slotIdx, label) {
    if (slotIdx < 0 || slotIdx >= CFG.MAX_PRESETS) return false;
    var equips = Object.create(null);
    var trees = Object.create(null);
    for (var i = 0; i < state.party.length; i++) {
      var hid = state.party[i];
      var h = state.heroes[hid];
      equips[hid] = { weapon: h.equip.weapon, armor: h.equip.armor, acc1: h.equip.acc1, acc2: h.equip.acc2 };
      trees[hid] = h.tree.slice();
    }
    state.presets[slotIdx] = {
      name: SEC.safeStr(label, 14, '編成 ' + (slotIdx + 1)),
      party: state.party.slice(),
      equips: equips,
      trees: trees
    };
    scheduleSave();
    emit('preset');
    return true;
  }

  function loadPreset(slotIdx) {
    var pr = state.presets[slotIdx];
    if (!pr || !pr.party || !pr.party.length) return false;
    var nextParty = [];
    for (var i = 0; i < pr.party.length; i++) {
      if (state.heroes[pr.party[i]]) nextParty.push(pr.party[i]);
    }
    if (!nextParty.length) return false;
    state.party = nextParty;
    for (var j = 0; j < nextParty.length; j++) {
      var hid = nextParty[j];
      var h = state.heroes[hid];
      if (pr.trees && Array.isArray(pr.trees[hid]) && h.stars >= CFG.MAX_STARS) {
        h.tree = sanitizeTreeNodes(pr.trees[hid]);
      }
      if (pr.equips && pr.equips[hid]) {
        var slots = ['weapon', 'armor', 'acc1', 'acc2'];
        for (var s = 0; s < 4; s++) {
          var sk = slots[s];
          var u = pr.equips[hid][sk];
          if (u && findInArr(state.bag, u)) {
            var ow = getEquipOwner(u);
            if (ow && ow !== hid) state.heroes[ow].equip[sk] = null;
            h.equip[sk] = u;
          }
        }
      }
    }
    markPartyChanged();
    emit('equip');
    return true;
  }

  function deletePreset(slotIdx) {
    if (slotIdx < 0 || slotIdx >= CFG.MAX_PRESETS) return;
    state.presets[slotIdx] = null;
    scheduleSave();
    emit('preset');
  }

  // Exchange Shop Purchase
  function buyShopItem(item) {
    if (!item) return { ok: false, msg: '対象が見つかりません。' };
    var have = state.currencies[item.cur] || 0;
    if (have < item.cost) return { ok: false, msg: '通貨が足りません。' };
    if (item.kind === 'hero' && state.heroes[item.heroId]) {
      return { ok: false, msg: 'すでに加入済みの仲間です。' };
    }
    if (item.kind === 'equip' && state.bag.length >= CFG.MAX_EQUIP_BAG) {
      return { ok: false, msg: '装備袋がいっぱいです。合成・売却してください。' };
    }
    state.currencies[item.cur] -= item.cost;
    if (item.kind === 'hero') {
      grantHero(item.heroId);
      return { ok: true, msg: IKAI.DATA_HEROES.MAP[item.heroId].name + ' が仲間に加わりました！' };
    } else if (item.kind === 'shard') {
      addShards(item.heroId, item.qty);
      scheduleSave(); emit('shop');
      return { ok: true, msg: IKAI.DATA_HEROES.MAP[item.heroId].name + 'の欠片 ×' + item.qty + ' を入手！' };
    } else if (item.kind === 'core') {
      state.currencies.core += item.qty;
      scheduleSave(); emit('shop');
      return { ok: true, msg: '星核 ×' + item.qty + ' を入手！' };
    } else if (item.kind === 'gold') {
      state.currencies.gold += item.qty;
      scheduleSave(); emit('shop');
      return { ok: true, msg: '金貨 ' + item.qty + ' を入手！' };
    } else if (item.kind === 'equip') {
      addEquipDrop(item.eqId, item.quality, false);
      scheduleSave(); emit('shop'); emit('equip');
      return { ok: true, msg: item.label + ' を入手！' };
    }
    return { ok: false, msg: '交換できませんでした。' };
  }

  // Offline Return Reward (休止中の収穫 — max 24h, clock-skew reversal guard, respects auto-sell!)
  function computeOfflineReward() {
    var now = Date.now();
    var diffMs = now - (state.lastSeenAt || now);
    if (diffMs < -CFG.CLOCK_SKEW_TOLERANCE_MS) {
      // Clock moved backwards -> protect integrity & grant 0
      state.lastSeenAt = now;
      return null;
    }
    var sec = Math.floor(Math.min(Math.max(0, diffMs) / 1000, CFG.MAX_OFFLINE_SEC));
    if (sec < CFG.MIN_OFFLINE_SEC) return null;
    var st = IKAI.DATA_WORLD.STAGE_MAP[state.progress.lastFarmStageId] || IKAI.DATA_WORLD.NORMAL_STAGES[0];
    var cycles = Math.max(1, Math.floor(sec / 90)); // 1 harvest cycle per 90s away (max 960/24h)
    var capped = Math.min(cycles, 960);
    var gold = Math.round(st.gold * 0.45 * capped);
    var evCur = st.eventCur ? Math.round(st.eventCur * 0.25 * capped) : 0;
    var evCurId = st.eventCurId || null;
    var evCurName = st.eventCurName || '';
    var eqRolls = Math.min(24, Math.floor(sec / 600)); // up to 24 equip pieces over 24h
    var shardRolls = Math.min(18, Math.floor(sec / 1800));
    var shardId = (st.shardPool && st.shardPool.length) ? st.shardPool[Math.floor(Math.random() * st.shardPool.length)] : 'baldo';
    pendingOfflineReward = {
      sec: sec,
      stageName: st.name,
      stageStars: st.stars,
      setId: st.setId,
      gold: gold,
      evCur: evCur,
      evCurId: evCurId,
      evCurName: evCurName,
      eqRolls: eqRolls,
      shardId: shardId,
      shardQty: shardRolls
    };
    return pendingOfflineReward;
  }

  function claimOfflineReward() {
    if (!pendingOfflineReward) return null;
    var r = pendingOfflineReward;
    pendingOfflineReward = null;
    state.currencies.gold += r.gold;
    if (r.evCur > 0 && r.evCurId && state.currencies[r.evCurId] !== undefined) {
      state.currencies[r.evCurId] += r.evCur;
    }
    if (r.shardQty > 0) addShards(r.shardId, r.shardQty);
    var kept = 0, sold = 0, soldGold = 0;
    var set = IKAI.DATA_EQUIP.SET_MAP[r.setId];
    var slots = ['weapon', 'armor', 'acc1', 'acc2'];
    if (set) {
      for (var i = 0; i < r.eqRolls; i++) {
        var sl = slots[Math.floor(Math.random() * 4)];
        var eqId = set.id.replace('set_', 'eq_') + '_' + sl;
        var res = addEquipDrop(eqId, rollDropQuality(r.stageStars), true);
        if (res.kept) kept++; else { sold++; soldGold += res.soldGold; }
      }
    }
    state.lastSeenAt = Date.now();
    scheduleSave();
    emit('offline');
    emit('equip');
    return { sec: r.sec, stageName: r.stageName, gold: r.gold, evCur: r.evCur, evCurId: r.evCurId, evCurName: r.evCurName, shardId: r.shardId, shardQty: r.shardQty, kept: kept, sold: sold, soldGold: soldGold };
  }

  // Arena challenger squad matched to current party combat power (100% solo, zero PvP/ranking)
  var CHALLENGER_TITLES = [
    '蒼穹の旅団', '赤銅の整備隊', '異界学園選抜組', '深海の潮読み衆', '白銀仮面の追手',
    '朱鳥の剣客団', '砂殿の巡礼者', '硝子氷原の猟団', '古竜の試練隊', '境界工房の護衛',
    '湯煙旅情組', '秋宵の灯火衆', '春宴の花守隊', '蒼天道場の猛者'
  ];

  var CHALLENGER_RANKS = ['新星', '精鋭', '熟練', '猛者', '覇者', '星冠', '至高'];

  function generateArenaMatch() {
    var allHeroes = IKAI.DATA_HEROES.LIST.slice();
    for (var i = allHeroes.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1));
      var tmp = allHeroes[i]; allHeroes[i] = allHeroes[j]; allHeroes[j] = tmp;
    }
    var picked = allHeroes.slice(0, 4);
    var myPower = IKAI.FORMULAS ? IKAI.FORMULAS.calcPartyPower(state) : 3200;
    var targetRatio = 0.88 + Math.random() * 0.20;
    var sumS = 0;
    for (var k = 0; k < state.party.length; k++) sumS += state.heroes[state.party[k]].stars;
    var avgStars = Math.max(1, Math.min(7, Math.round(sumS / Math.max(1, state.party.length))));

    var members = picked.map(function (def, idx) {
      var st = Math.max(1, Math.min(7, avgStars + (Math.random() < 0.22 ? 1 : (Math.random() < 0.22 ? -1 : 0))));
      return { id: def.id, stars: st, slotIdx: idx };
    });
    var rawPow = IKAI.FORMULAS ? IKAI.FORMULAS.calcRawArenaPower(members) : myPower;
    var scale = Math.max(0.55, Math.min(2.8, (myPower * targetRatio) / Math.max(400, rawPow)));
    var dispPower = Math.round(rawPow * scale);
    var curReward = Math.max(14, Math.round(14 + avgStars * 5 + (targetRatio > 1 ? 6 : 0)));
    var goldReward = Math.max(260, Math.round(240 + avgStars * 130));
    var codeNum = 100 + Math.floor(Math.random() * 899);
    arenaMatch = {
      title: CHALLENGER_TITLES[Math.floor(Math.random() * CHALLENGER_TITLES.length)],
      emblem: CHALLENGER_RANKS[Math.max(0, Math.min(6, avgStars - 1))],
      callSign: '第' + codeNum + '番隊',
      members: members,
      scale: scale,
      power: dispPower,
      stars: avgStars,
      arenaCur: curReward,
      gold: goldReward
    };
    return arenaMatch;
  }

  function getArenaMatch() {
    if (!arenaMatch) return generateArenaMatch();
    return arenaMatch;
  }

  function peekArenaMatch() {
    return arenaMatch;
  }

  function clearArenaMatch() {
    arenaMatch = null;
  }

  function isStageUnlocked(stage) {
    if (!stage || stage.mode !== 'normal') return true;
    if (stage.areaNum === 1 && stage.stageNum === 1) return true;
    var prevId = stage.stageNum > 1
      ? ('area_' + stage.areaNum + '_' + (stage.stageNum - 1))
      : ('area_' + (stage.areaNum - 1) + '_5');
    return Boolean(state.progress.clearedStages[prevId]);
  }

  function load() {
    return IKAI.STORAGE.loadBest().then(function (res) {
      if (res.data) state = validateAndHydrate(res.data);
      else state = createFreshState();
      IKAI.AUDIO.setVolume(state.settings.seVolume);
      if (res.status === 'OK' || res.status === 'ROLLBACK_OK') {
        computeOfflineReward();
      }
      if (res.status === 'FRESH') scheduleSave();
      return res.status;
    });
  }

  function importRecord(rawText) {
    var env = SEC.openEnvelope(rawText);
    if (!env.ok) {
      if (env.reason === 'FUTURE_SCHEMA') return { ok: false, msg: 'より新しい版の旅の記録のため読み込めませんでした。' };
      return { ok: false, msg: '旅の記録が破損しているか形式が正しくありません。' };
    }
    state = validateAndHydrate(env.data);
    pendingPartyUpdate = false;
    arenaMatch = null;
    IKAI.AUDIO.setVolume(state.settings.seVolume);
    IKAI.STORAGE.saveAtomic(state);
    emit('import');
    return { ok: true, msg: '旅の記録を復元しました。' };
  }

  function resetAll() {
    return IKAI.STORAGE.wipeAll().then(function () {
      state = createFreshState();
      pendingPartyUpdate = false;
      pendingOfflineReward = null;
      arenaMatch = null;
      IKAI.AUDIO.setVolume(state.settings.seVolume);
      IKAI.STORAGE.saveAtomic(state);
      emit('reset');
    });
  }

  // Save synchronously when tab is backgrounded (crucial for iPhone Safari PWA lifecycle!)
  document.addEventListener('visibilitychange', function () {
    if (document.hidden && state) {
      state.lastSeenAt = Date.now();
      IKAI.STORAGE.saveSync(state);
    }
  });
  root.addEventListener('pagehide', function () {
    if (state) {
      state.lastSeenAt = Date.now();
      IKAI.STORAGE.saveSync(state);
    }
  });

  IKAI.STATE = {
    load: load,
    get: function () { return state; },
    on: function (fn) { listeners.push(fn); },
    emit: emit,
    save: scheduleSave,
    isPendingPartyUpdate: function () { return pendingPartyUpdate; },
    markPartyChanged: markPartyChanged,
    consumePendingPartyUpdate: consumePendingPartyUpdate,
    rollDropQuality: rollDropQuality,
    addEquipDrop: addEquipDrop,
    findEquip: function (uid) { return findInArr(state.bag, uid); },
    getEquipOwner: getEquipOwner,
    equipItem: equipItem,
    unequipSlot: unequipSlot,
    toggleLockEquip: toggleLockEquip,
    mergeEquipPair: mergeEquipPair,
    batchMergeAll: batchMergeAll,
    previewBatchMerge: previewBatchMerge,
    autoEquipHero: autoEquipHero,
    getNavNotices: getNavNotices,
    sellValue: sellValue,
    sellEquipOne: sellEquipOne,
    previewBulkSell: previewBulkSell,
    executeBulkSell: executeBulkSell,
    grantHero: grantHero,
    addShards: addShards,
    breakthroughHero: breakthroughHero,
    canToggleTreeNode: canToggleTreeNode,
    toggleTreeNode: toggleTreeNode,
    resetTree: resetTree,
    findAssaultOwner: findAssaultOwner,
    setAssaultSlot: setAssaultSlot,
    autoFillAssaultTeams: autoFillAssaultTeams,
    getValidAssaultTeams: getValidAssaultTeams,
    savePreset: savePreset,
    loadPreset: loadPreset,
    deletePreset: deletePreset,
    buyShopItem: buyShopItem,
    getPendingOffline: function () { return pendingOfflineReward; },
    claimOfflineReward: claimOfflineReward,
    getArenaMatch: getArenaMatch,
    peekArenaMatch: peekArenaMatch,
    clearArenaMatch: clearArenaMatch,
    rerollArenaMatch: function () { return generateArenaMatch(); },
    isStageUnlocked: isStageUnlocked,
    exportRecord: function () { return IKAI.STORAGE.exportRecord(state); },
    importRecord: importRecord,
    resetAll: resetAll
  };
})(window);
