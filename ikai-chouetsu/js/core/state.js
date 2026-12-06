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
  var pendingMigrationNote = '';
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
      { id: 'eq_frontier_weapon', q: 0, to: null } // Extra starter gear to sell for equipment shards!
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
      equipShards: { eq_frontier_weapon: 2 },
      heroes: heroes,
      party: ['baldo', 'renji', 'minato', 'koharu'],
      assaultTeams: [
        ['baldo', 'renji', 'minato', 'koharu'],
        [null, null, null, null],
        [null, null, null, null]
      ],
      bag: bag,
      presets: presets,
      skins: {
        unlocked: { baldo_spring: 1 },
        equipped: {}
      },
      progress: {
        clearedStages: {},
        lastFarmStageId: 'area_1_1',
        towers: { tower_1: 0, tower_2: 0, tower_3: 0 }, // highest cleared floor 0..100
        raidMaxLv: { raid_fire: 1, raid_water: 1, raid_wind: 1, raid_light: 1, raid_dark: 1, raid_neutral: 1, raid_slime: 1 }, // unlocked Lv 1..10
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
        equipBreaksDone: 0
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

    // Shards (Hero)
    fresh.shards = Object.create(null);
    if (raw.shards && typeof raw.shards === 'object') {
      var hIds = Object.keys(IKAI.DATA_HEROES.MAP);
      for (var si = 0; si < hIds.length; si++) {
        var hid = hIds[si];
        var sv = SEC.clampInt(raw.shards[hid], 0, 99999, 0);
        if (sv > 0) fresh.shards[hid] = sv;
      }
    }

    // Equipment Shards (v3: earned by selling / auto-selling equipment, used for ☆ breakthrough!)
    fresh.equipShards = Object.create(null);
    if (raw.equipShards && typeof raw.equipShards === 'object') {
      var eIds = Object.keys(IKAI.DATA_EQUIP.MAP);
      for (var esi = 0; esi < eIds.length; esi++) {
        var eid0 = eIds[esi];
        var esv = SEC.clampInt(raw.equipShards[eid0], 0, 99999, 0);
        if (esv > 0) fresh.equipShards[eid0] = esv;
      }
    }

    // Bag (strict individual equipment instances, preserving reserved opts: [])
    // v5 migration: 並〜匠 (quality < 4) breakthrough abolished -> refund shards & gold and reset stars to 1!
    fresh.bag = [];
    var validUids = Object.create(null);
    var refundCount = 0, refundGold = 0, refundShards = 0;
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
        var qVal = SEC.clampInt(it.quality, 0, 4, 0);
        var sVal = SEC.clampInt(it.stars, 1, CFG.MAX_STARS, 1);
        if (qVal < 4 && sVal > 1) {
          for (var rs = 1; rs < sVal; rs++) {
            var rc = C.EQUIP_BREAKTHROUGH_COST[rs];
            if (rc) {
              fresh.equipShards[eqId] = Math.min(99999, (fresh.equipShards[eqId] || 0) + rc.shards);
              fresh.currencies.gold = Math.min(999999999, fresh.currencies.gold + rc.gold);
              refundShards += rc.shards;
              refundGold += rc.gold;
            }
          }
          sVal = 1;
          refundCount += 1;
        }
        fresh.bag.push({
          uid: uid,
          id: eqId,
          quality: qVal,
          stars: sVal,
          locked: Boolean(it.locked),
          opts: [] // Reserved for future material-based option enhancement
        });
      }
    }
    if (refundCount > 0) {
      pendingMigrationNote = '並〜匠の突破整理により ' + refundCount + ' 点分の欠片(' + refundShards + ')・金貨(' + refundGold + ')を返還しました。';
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
      if (raw.progress.raidMaxLv && typeof raw.progress.raidMaxLv === 'object') {
        ['raid_fire', 'raid_water', 'raid_wind', 'raid_light', 'raid_dark', 'raid_neutral', 'raid_slime'].forEach(function (rk) {
          fresh.progress.raidMaxLv[rk] = SEC.clampInt(raw.progress.raidMaxLv[rk], 1, CFG.MAX_RAID_LV, 1);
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

    // Skins (v5: baldo_spring unlocked by default as preview skin!)
    fresh.skins = { unlocked: { baldo_spring: 1 }, equipped: {} };
    if (raw.skins && typeof raw.skins === 'object') {
      if (raw.skins.unlocked && typeof raw.skins.unlocked === 'object') {
        Object.keys(C.SKINS).forEach(function (hid) {
          (C.SKINS[hid] || []).forEach(function (sd) {
            if (sd.id !== 'default' && (sd.unlockedByDefault || raw.skins.unlocked[sd.id])) {
              fresh.skins.unlocked[sd.id] = 1;
            }
          });
        });
      }
      if (raw.skins.equipped && typeof raw.skins.equipped === 'object') {
        Object.keys(C.SKINS).forEach(function (hid) {
          var eqSk = SEC.safeStr(raw.skins.equipped[hid], 40, '');
          if (eqSk && eqSk !== 'default' && fresh.skins.unlocked[eqSk]) {
            var ok = (C.SKINS[hid] || []).some(function (sd) { return sd.id === eqSk; });
            if (ok) fresh.skins.equipped[hid] = eqSk;
          }
        });
      }
    }

    // Stats (migrate legacy mergesDone -> equipBreaksDone on v1/v2 saves)
    if (raw.stats && typeof raw.stats === 'object') {
      Object.keys(fresh.stats).forEach(function (k) {
        fresh.stats[k] = SEC.clampInt(raw.stats[k], 0, 99999999, 0);
      });
      if (rawVer < 3 && raw.stats.mergesDone > 0 && !raw.stats.equipBreaksDone) {
        fresh.stats.equipBreaksDone = SEC.clampInt(raw.stats.mergesDone, 0, 99999999, 0);
      }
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

  // Quality drop roll — strictly rarer as quality rises; 極 is ultra-rare (0.3% at ☆ .. 1.5% at ☆☆☆☆☆☆☆!)
  function rollDropQuality(stageStars) {
    var s = Math.max(1, Math.min(7, stageStars || 1));
    var t = (s - 1) / 6; // 0.0 .. 1.0
    var pKiwami = 0.3 + t * 1.2;  // 0.3% .. 1.5%
    var pTakumi = 3.7 + t * 5.8;  // 3.7% .. 9.5%
    var pYu     = 11.0 + t * 7.0; // 11.0% .. 18.0%
    var pRyo    = 25.0 + t * 4.0; // 25.0% .. 29.0%
    // Remainder: 並 = 60.0% .. 42.0%
    var r = Math.random() * 100;
    if (r < pKiwami) return 4;
    if (r < pKiwami + pTakumi) return 3;
    if (r < pKiwami + pTakumi + pYu) return 2;
    if (r < pKiwami + pTakumi + pYu + pRyo) return 1;
    return 0;
  }

  function addEquipShards(eqId, qty) {
    if (!IKAI.DATA_EQUIP.MAP[eqId] || !qty) return;
    state.equipShards[eqId] = Math.min(99999, (state.equipShards[eqId] || 0) + qty);
  }

  function sellShardValue(instOrQuality, stars) {
    var q = typeof instOrQuality === 'object' ? instOrQuality.quality : instOrQuality;
    var st = typeof instOrQuality === 'object' ? (instOrQuality.stars || 1) : (stars || 1);
    var base = (C.QUALITIES[q] && C.QUALITIES[q].shard) || 1;
    return Math.max(1, base * Math.max(1, st));
  }

  function addEquipDrop(eqId, quality, allowAutoSell) {
    var def = IKAI.DATA_EQUIP.MAP[eqId];
    if (!def) return { kept: false, soldGold: 0, soldShards: 0 };
    var q = Math.max(0, Math.min(4, quality));
    state.codex.equips[eqId] = 1;
    var shouldSell = allowAutoSell && state.autoSell.enabled && q <= state.autoSell.maxQuality && !(def.isEvent && state.autoSell.keepEvent);
    if (shouldSell || state.bag.length >= CFG.MAX_EQUIP_BAG) {
      var g = C.QUALITIES[q].sell;
      var sh = sellShardValue(q, 1);
      state.currencies.gold += g;
      addEquipShards(eqId, sh);
      return { kept: false, soldGold: g, soldShards: sh, def: def, quality: q };
    }
    var inst = { uid: makeUid(), id: eqId, quality: q, stars: 1, locked: false, opts: [] };
    state.bag.push(inst);
    return { kept: true, inst: inst, def: def, quality: q, soldGold: 0, soldShards: 0 };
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

  // Equipment ☆ Breakthrough — STRICTLY 極 (quality === 4) ONLY! (並〜匠 are stepping stones)
  function canBreakEquip(inst) {
    if (!inst || inst.quality !== 4 || inst.stars >= CFG.MAX_STARS) return false;
    var cost = C.EQUIP_BREAKTHROUGH_COST[inst.stars];
    if (!cost) return false;
    return (state.equipShards[inst.id] || 0) >= cost.shards && state.currencies.gold >= cost.gold;
  }

  function breakthroughEquip(uid) {
    var inst = findInArr(state.bag, uid);
    if (!inst) return { ok: false, msg: '装備が見つかりません。' };
    if (inst.quality !== 4) return { ok: false, msg: '突破できるのは「極」品質の装備のみです。' };
    if (inst.stars >= CFG.MAX_STARS) return { ok: false, msg: 'すでに最高星です。' };
    var cost = C.EQUIP_BREAKTHROUGH_COST[inst.stars];
    var have = state.equipShards[inst.id] || 0;
    if (have < cost.shards) return { ok: false, msg: '欠片が足りません（' + have + '/' + cost.shards + '）。' };
    if (state.currencies.gold < cost.gold) return { ok: false, msg: '金貨が足りません。' };
    state.equipShards[inst.id] = have - cost.shards;
    state.currencies.gold -= cost.gold;
    inst.stars += 1;
    state.stats.equipBreaksDone = (state.stats.equipBreaksDone || 0) + 1;
    markPartyChanged();
    emit('equip');
    return { ok: true, inst: inst };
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
    var equipBreak = false;
    for (var j = 0; j < state.bag.length; j++) {
      var it = state.bag[j];
      if (getEquipOwner(it.uid) && canBreakEquip(it)) { equipBreak = true; break; }
    }
    return { partyBreak: partyBreak, equipBreak: equipBreak, equipMerge: equipBreak, offline: Boolean(pendingOfflineReward) };
  }

  function sellValue(inst) {
    var base = C.QUALITIES[inst.quality].sell;
    return Math.round(base * Math.pow(1.85, inst.stars - 1));
  }

  function sellEquipOne(uid) {
    var inst = findInArr(state.bag, uid);
    if (!inst || inst.locked || getEquipOwner(uid)) return { ok: false, gold: 0, shards: 0 };
    var val = sellValue(inst);
    var sh = sellShardValue(inst);
    state.bag = state.bag.filter(function (x) { return x.uid !== uid; });
    state.currencies.gold += val;
    addEquipShards(inst.id, sh);
    scheduleSave();
    emit('equip');
    return { ok: true, gold: val, shards: sh, eqId: inst.id };
  }

  function previewBulkSell(maxQuality, includeEvent, maxStars) {
    var targets = [];
    var totalGold = 0;
    var totalShards = 0;
    for (var i = 0; i < state.bag.length; i++) {
      var it = state.bag[i];
      if (it.locked || getEquipOwner(it.uid)) continue;
      if (it.quality > maxQuality) continue;
      if (it.stars > (maxStars || 1)) continue;
      var def = IKAI.DATA_EQUIP.MAP[it.id];
      if (!includeEvent && def && def.isEvent) continue;
      targets.push(it.uid);
      totalGold += sellValue(it);
      totalShards += sellShardValue(it);
    }
    return { count: targets.length, gold: totalGold, shards: totalShards, uids: targets };
  }

  function executeBulkSell(uids) {
    var set = Object.create(null);
    for (var i = 0; i < uids.length; i++) set[uids[i]] = 1;
    var gained = 0, shards = 0, sold = 0;
    var next = [];
    for (var j = 0; j < state.bag.length; j++) {
      var it = state.bag[j];
      if (set[it.uid] && !it.locked && !getEquipOwner(it.uid)) {
        gained += sellValue(it);
        var sv = sellShardValue(it);
        shards += sv;
        addEquipShards(it.id, sv);
        sold += 1;
      } else {
        next.push(it);
      }
    }
    state.bag = next;
    state.currencies.gold += gained;
    scheduleSave();
    emit('equip');
    return { sold: sold, gold: gained, shards: shards };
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
    var kept = 0, sold = 0, soldGold = 0, soldShards = 0;
    var set = IKAI.DATA_EQUIP.SET_MAP[r.setId];
    var slots = ['weapon', 'armor', 'acc1', 'acc2'];
    if (set) {
      for (var i = 0; i < r.eqRolls; i++) {
        var sl = slots[Math.floor(Math.random() * 4)];
        var eqId = set.id.replace('set_', 'eq_') + '_' + sl;
        var res = addEquipDrop(eqId, rollDropQuality(r.stageStars), true);
        if (res.kept) kept++; else { sold++; soldGold += res.soldGold; soldShards += (res.soldShards || 0); }
      }
    }
    state.lastSeenAt = Date.now();
    scheduleSave();
    emit('offline');
    emit('equip');
    return { sec: r.sec, stageName: r.stageName, gold: r.gold, evCur: r.evCur, evCurId: r.evCurId, evCurName: r.evCurName, shardId: r.shardId, shardQty: r.shardQty, kept: kept, sold: sold, soldGold: soldGold, soldShards: soldShards };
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

    var allSets = IKAI.DATA_EQUIP.SETS;
    var slots = ['weapon', 'armor', 'acc1', 'acc2'];
    var members = picked.map(function (def, idx) {
      var st = Math.max(1, Math.min(7, avgStars + (Math.random() < 0.22 ? 1 : (Math.random() < 0.22 ? -1 : 0))));
      // Pick 1 main set (+ optional 2+2 hybrid) so arena opponents wear realistic full gear!
      var sA = allSets[Math.floor(Math.random() * allSets.length)];
      var sB = (Math.random() < 0.45) ? allSets[Math.floor(Math.random() * allSets.length)] : sA;
      var equip = {};
      for (var si = 0; si < 4; si++) {
        var useSet = si < 2 ? sA : sB;
        var eqId = useSet.id.replace('set_', 'eq_') + '_' + slots[si];
        var qBase = Math.min(3, Math.floor((st - 1) * 0.55) + (Math.random() < 0.35 ? 1 : 0));
        var isKiwami = (st >= 5 && Math.random() < (st === 7 ? 0.25 : 0.08));
        var q = isKiwami ? 4 : qBase;
        var eqStars = (q === 4) ? Math.max(1, Math.min(7, Math.round(1 + Math.random() * Math.max(1, st - 2)))) : 1;
        equip[slots[si]] = { id: eqId, quality: q, stars: eqStars };
      }
      var tree = [];
      if (st >= 7) {
        var brPref = (def.cls === 'knight' || def.cls === 'priest') ? ['def_1', 'def_2', 'def_3', 'def_4', 'tec_1', 'tec_2', 'off_1'] : ['off_1', 'off_2', 'off_3', 'off_4', 'tec_1', 'tec_2', 'def_1'];
        tree = brPref.slice(0, Math.min(7, 4 + Math.floor(Math.random() * 4)));
      }
      return { id: def.id, stars: st, slotIdx: idx, equip: equip, tree: tree };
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
    if (!stage) return true;
    if (stage.mode === 'event') {
      if (stage.tier <= 1) return true;
      return Boolean(state.progress.clearedStages[stage.eventId + '_' + (stage.tier - 1)]);
    }
    if (stage.mode === 'raid') {
      var mx = (state.progress.raidMaxLv && state.progress.raidMaxLv[stage.raidId]) || 1;
      return (stage.raidLv || stage.tier || 1) <= mx;
    }
    if (stage.mode !== 'normal') return true;
    if (stage.areaNum === 1 && stage.stageNum === 1) return true;
    var prevId = stage.stageNum > 1
      ? ('area_' + stage.areaNum + '_' + (stage.stageNum - 1))
      : ('area_' + (stage.areaNum - 1) + '_5');
    return Boolean(state.progress.clearedStages[prevId]);
  }

  function getRaidMaxLv(raidId) {
    return (state.progress.raidMaxLv && state.progress.raidMaxLv[raidId]) || 1;
  }

  function unlockNextRaidLv(raidId, clearedLv) {
    if (!state.progress.raidMaxLv) state.progress.raidMaxLv = {};
    var cur = state.progress.raidMaxLv[raidId] || 1;
    if (clearedLv >= cur && cur < CFG.MAX_RAID_LV) {
      state.progress.raidMaxLv[raidId] = Math.min(CFG.MAX_RAID_LV, clearedLv + 1);
      return state.progress.raidMaxLv[raidId];
    }
    return 0;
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
    if (env.data && typeof env.data.schemaVersion === 'number' && env.data.schemaVersion > CFG.SCHEMA_VERSION) {
      return { ok: false, msg: 'より新しい版の旅の記録のため読み込めませんでした。' };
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

  function getHeroSkins(heroId) {
    return C.SKINS[heroId] || [];
  }
  function isSkinUnlocked(skinId) {
    if (!skinId || skinId === 'default') return true;
    return Boolean(state && state.skins && state.skins.unlocked && state.skins.unlocked[skinId]);
  }
  function getHeroSkin(heroId) {
    if (!state || !state.skins || !state.skins.equipped) return 'default';
    var sk = state.skins.equipped[heroId];
    return (sk && isSkinUnlocked(sk)) ? sk : 'default';
  }
  function setHeroSkin(heroId, skinId) {
    if (!state) return false;
    if (!state.skins) state.skins = { unlocked: { baldo_spring: 1 }, equipped: {} };
    if (!skinId || skinId === 'default') {
      delete state.skins.equipped[heroId];
    } else {
      var list = getHeroSkins(heroId);
      if (!list.some(function (x) { return x.id === skinId; }) || !isSkinUnlocked(skinId)) return false;
      state.skins.equipped[heroId] = skinId;
    }
    scheduleSave();
    emit('skin');
    return true;
  }
  function consumeMigrationNote() {
    var n = pendingMigrationNote;
    pendingMigrationNote = '';
    return n;
  }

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
    canBreakEquip: canBreakEquip,
    breakthroughEquip: breakthroughEquip,
    addEquipShards: addEquipShards,
    sellShardValue: sellShardValue,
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
    getRaidMaxLv: getRaidMaxLv,
    unlockNextRaidLv: unlockNextRaidLv,
    exportRecord: function () { return IKAI.STORAGE.exportRecord(state); },
    importRecord: importRecord,
    resetAll: resetAll,
    getHeroSkins: getHeroSkins,
    isSkinUnlocked: isSkinUnlocked,
    getHeroSkin: getHeroSkin,
    setHeroSkin: setHeroSkin,
    consumeMigrationNote: consumeMigrationNote
  };
})(window);
