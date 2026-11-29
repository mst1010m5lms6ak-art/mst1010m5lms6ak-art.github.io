(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  const MAX_PARTY = 5;
  const MAX_RELIC_INV = 140;

  let state = null;
  let dirtySave = false;
  let lastSaveTs = 0;
  const listeners = new Set();

  function createDefaultGambits(role) {
    if (role === 'support') {
      return [
        { cond: 'ally_low', action: 'support_heal' },
        { cond: 'sp_full',  action: 'ult_now' },
        { cond: 'always',   action: 'auto_smart' }
      ];
    }
    if (role === 'guardian') {
      return [
        { cond: 'self_low', action: 'charge_guard' },
        { cond: 'sp_full',  action: 'ult_now' },
        { cond: 'always',   action: 'focus_boss' }
      ];
    }
    if (role === 'mystic') {
      return [
        { cond: 'multi_3',  action: 'aoe_sweep' },
        { cond: 'sp_full',  action: 'ult_now' },
        { cond: 'always',   action: 'auto_smart' }
      ];
    }
    return [
      { cond: 'sp_full',  action: 'ult_now' },
      { cond: 'boss',     action: 'focus_boss' },
      { cond: 'always',   action: 'focus_lowest' }
    ];
  }

  function createInitialState() {
    const roster = Object.create(null);
    const chars = NS.Characters.LIST;
    for (let i = 0; i < chars.length; i++) {
      const c = chars[i];
      if (c.starter) {
        roster[c.id] = {
          id: c.id,
          level: 1,
          ascend: 0,
          equip: [null, null, null],
          gambits: createDefaultGambits(c.role)
        };
      }
    }

    // 3×3異界盤面（index 0..8: row*3 + col, col=0後列, col=1中列, col=2前列）
    const board = [
      'celes', null,   null,
      null,    'kronos', 'valkia',
      'kagura', null,  null
    ];

    // 初期遺物4個を豪華に付与（即D&D装着・セット発動を体験できる）
    const initRelics = [
      NS.Relics.rollRelic(2, 0.5, 2),
      NS.Relics.rollRelic(2, 0.5, 2),
      NS.Relics.rollRelic(3, 0.8, 3),
      NS.Relics.rollRelic(3, 0.8, 3)
    ];

    const rebirthLevels = Object.create(null);
    const rbList = NS.Config.REBIRTH_NODES;
    for (let i = 0; i < rbList.length; i++) rebirthLevels[rbList[i].id] = 0;

    return {
      version: 1,
      started: false,
      floor: 1,
      maxFloor: 1,
      autoAdvance: true,
      speed: 2,
      paused: false,
      gold: 600,
      gem: 1500,        // 最初から10連召喚をすぐ回せる豪華設計
      shard: 120,
      core: 0,          // 輪廻転生で得る超越核
      pityCount: 0,
      pickupRealm: 'all',
      roster: roster,
      board: board,
      relics: initRelics,
      craftSlots: [null, null, null],
      rebirth: rebirthLevels,
      claimedAch: Object.create(null),
      discoveredEnemies: Object.create(null),
      discoveredRelics: Object.create(null),
      stats: {
        totalKills: 0,
        totalRelics: initRelics.length,
        totalCrafts: 0,
        rebirthCount: 0,
        totalSummons: 0,
        maxHit: 0
      },
      settings: {
        theme: 'fusion',
        notation: 'en',
        sound: true,
        ecoFps: false,
        autoDismantleTier: 0 // 0=無効, 1=並以下, 2=良以下, 3=稀以下
      },
      ui: {
        activeTab: 'battle',
        selectedCharId: 'kronos',
        selectedRelicId: initRelics[0] ? initRelics[0].id : null,
        realmFilter: 'all',
        relicSlotFilter: -1,
        codexSub: 'guide'
      },
      lastTimestamp: Date.now()
    };
  }

  // 厳密スキーマ＆範囲サニタイズ（不正セーブデータ・改ざん値からの安全復旧）
  function sanitizeLoadedState(raw) {
    const base = createInitialState();
    if (!raw || typeof raw !== 'object') return base;
    const C = NS.Security.clampNum;

    base.floor = Math.floor(C(raw.floor, 1, 999999, 1));
    base.maxFloor = Math.max(base.floor, Math.floor(C(raw.maxFloor, 1, 999999, base.floor)));
    base.autoAdvance = raw.autoAdvance !== false;
    base.speed = [1, 2, 4, 8].includes(Number(raw.speed)) ? Number(raw.speed) : 2;
    base.gold = C(raw.gold, 0, 1e300, 600);
    base.gem = Math.floor(C(raw.gem, 0, 1e12, 1500));
    base.shard = Math.floor(C(raw.shard, 0, 1e12, 120));
    base.core = Math.floor(C(raw.core, 0, 1e12, 0));
    base.pityCount = Math.floor(C(raw.pityCount, 0, 30, 0));
    base.pickupRealm = ['all', 'tech', 'arcana', 'yugen', 'abyss'].includes(raw.pickupRealm) ? raw.pickupRealm : 'all';

    // キャラクター名簿サニタイズ
    if (raw.roster && typeof raw.roster === 'object') {
      const cleanRoster = Object.create(null);
      const validList = NS.Characters.LIST;
      for (let i = 0; i < validList.length; i++) {
        const def = validList[i];
        const r = raw.roster[def.id];
        if (r && typeof r === 'object') {
          const gambits = Array.isArray(r.gambits) && r.gambits.length === 3
            ? r.gambits.map((g) => ({
                cond: NS.Config.GAMBIT_CONDITIONS.some((x) => x.id === g.cond) ? g.cond : 'always',
                action: NS.Config.GAMBIT_ACTIONS.some((x) => x.id === g.action) ? g.action : 'auto_smart'
              }))
            : createDefaultGambits(def.role);
          cleanRoster[def.id] = {
            id: def.id,
            level: Math.floor(C(r.level, 1, 99999, 1)),
            ascend: Math.floor(C(r.ascend, 0, 9999, 0)),
            equip: Array.isArray(r.equip) ? [r.equip[0] || null, r.equip[1] || null, r.equip[2] || null] : [null, null, null],
            gambits: gambits
          };
        }
      }
      if (Object.keys(cleanRoster).length > 0) base.roster = cleanRoster;
    }

    // 遺物一覧サニタイズ
    if (Array.isArray(raw.relics)) {
      const validRelics = [];
      const seenId = new Set();
      for (let i = 0; i < raw.relics.length && validRelics.length < MAX_RELIC_INV; i++) {
        const it = raw.relics[i];
        if (!it || typeof it.id !== 'string' || seenId.has(it.id)) continue;
        if (!NS.Relics.SETS[it.set]) continue;
        seenId.add(it.id);
        validRelics.push({
          id: it.id,
          baseId: String(it.baseId || 'blade_core'),
          slot: Math.floor(C(it.slot, 0, 2, 0)),
          name: String(it.name || '古遺物').slice(0, 16),
          set: it.set,
          tier: Math.floor(C(it.tier, 1, 6, 1)),
          ilvl: Math.floor(C(it.ilvl, 1, 999999, 1)),
          enhance: Math.floor(C(it.enhance, 0, 99, 0)),
          locked: Boolean(it.locked),
          mainStat: String(it.mainStat || 'atkPct'),
          mainVal: C(it.mainVal, 0.01, 1e9, 0.1),
          subs: Array.isArray(it.subs) ? it.subs.slice(0, 5).map((s) => ({
            stat: String(s.stat || 'atkPct'),
            val: C(s.val, 0.005, 1e8, 0.05)
          })) : []
        });
      }
      base.relics = validRelics;
      // 存在しない遺物参照をクリア
      const rIds = Object.keys(base.roster);
      for (let i = 0; i < rIds.length; i++) {
        const eq = base.roster[rIds[i]].equip;
        for (let s = 0; s < 3; s++) {
          if (eq[s] && !seenId.has(eq[s])) eq[s] = null;
        }
      }
    }

    // 盤面サニタイズ（重複排除＆最大5体）
    if (Array.isArray(raw.board) && raw.board.length === 9) {
      const cleanBoard = new Array(9).fill(null);
      const used = new Set();
      let count = 0;
      for (let i = 0; i < 9; i++) {
        const cid = raw.board[i];
        if (cid && base.roster[cid] && !used.has(cid) && count < MAX_PARTY) {
          cleanBoard[i] = cid;
          used.add(cid);
          count++;
        }
      }
      if (count > 0) base.board = cleanBoard;
    }

    if (raw.rebirth && typeof raw.rebirth === 'object') {
      const nodes = NS.Config.REBIRTH_NODES;
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        base.rebirth[n.id] = Math.floor(C(raw.rebirth[n.id], 0, n.maxLv, 0));
      }
    }

    if (raw.claimedAch && typeof raw.claimedAch === 'object') {
      const achs = NS.Config.ACHIEVEMENTS;
      for (let i = 0; i < achs.length; i++) {
        if (raw.claimedAch[achs[i].id]) base.claimedAch[achs[i].id] = true;
      }
    }

    if (raw.discoveredEnemies && typeof raw.discoveredEnemies === 'object') {
      const keys = Object.keys(raw.discoveredEnemies).slice(0, 120);
      for (let i = 0; i < keys.length; i++) base.discoveredEnemies[keys[i]] = true;
    }
    if (raw.discoveredRelics && typeof raw.discoveredRelics === 'object') {
      const keys = Object.keys(raw.discoveredRelics).slice(0, 80);
      for (let i = 0; i < keys.length; i++) base.discoveredRelics[keys[i]] = true;
    }

    if (raw.stats && typeof raw.stats === 'object') {
      base.stats.totalKills = Math.floor(C(raw.stats.totalKills, 0, 1e12, 0));
      base.stats.totalRelics = Math.floor(C(raw.stats.totalRelics, 0, 1e12, base.relics.length));
      base.stats.totalCrafts = Math.floor(C(raw.stats.totalCrafts, 0, 1e12, 0));
      base.stats.rebirthCount = Math.floor(C(raw.stats.rebirthCount, 0, 1e9, 0));
      base.stats.totalSummons = Math.floor(C(raw.stats.totalSummons, 0, 1e12, 0));
      base.stats.maxHit = C(raw.stats.maxHit, 0, 1e300, 0);
    }

    if (raw.settings && typeof raw.settings === 'object') {
      base.settings.theme = ['fusion', 'parchment', 'crimson'].includes(raw.settings.theme) ? raw.settings.theme : 'fusion';
      base.settings.notation = ['en', 'jp', 'sci'].includes(raw.settings.notation) ? raw.settings.notation : 'en';
      base.settings.sound = raw.settings.sound !== false;
      base.settings.ecoFps = Boolean(raw.settings.ecoFps);
      base.settings.autoDismantleTier = Math.floor(C(raw.settings.autoDismantleTier, 0, 4, 0));
    }

    base.lastTimestamp = Number(raw.lastTimestamp) || Date.now();
    const firstId = Object.keys(base.roster)[0] || 'kronos';
    base.ui.selectedCharId = base.roster[firstId] ? firstId : 'kronos';
    base.ui.selectedRelicId = base.relics[0] ? base.relics[0].id : null;
    return base;
  }

  function subscribe(fn) {
    listeners.add(fn);
    return function () { listeners.delete(fn); };
  }

  function emit(reason) {
    listeners.forEach(function (fn) {
      try { fn(state, reason); } catch (_) {}
    });
  }

  function markDirty() {
    dirtySave = true;
  }

  async function saveNow(force) {
    if (!state) return;
    const now = Date.now();
    if (!force && (!dirtySave || now - lastSaveTs < 4000)) return;
    state.lastTimestamp = now;
    dirtySave = false;
    lastSaveTs = now;
    const snap = {
      version: state.version,
      floor: state.floor,
      maxFloor: state.maxFloor,
      autoAdvance: state.autoAdvance,
      speed: state.speed,
      gold: state.gold,
      gem: state.gem,
      shard: state.shard,
      core: state.core,
      pityCount: state.pityCount,
      pickupRealm: state.pickupRealm,
      roster: state.roster,
      board: state.board,
      relics: state.relics,
      rebirth: state.rebirth,
      claimedAch: state.claimedAch,
      discoveredEnemies: state.discoveredEnemies,
      discoveredRelics: state.discoveredRelics,
      stats: state.stats,
      settings: state.settings,
      lastTimestamp: state.lastTimestamp
    };
    await NS.Security.Storage.save(snap);
  }

  async function init() {
    const loaded = await NS.Security.Storage.load();
    let offlineSummary = null;
    let loadNotice = '';

    if (loaded.ok && loaded.data) {
      state = sanitizeLoadedState(loaded.data);
      const check = NS.Security.validateElapsedSeconds(state.lastTimestamp, Date.now());
      if (check.anomaly) {
        loadNotice = '時刻整合性の異常を検知したため離脱報酬を保護停止しました';
      } else if (check.seconds >= 60) {
        offlineSummary = applyOfflineProgress(check.seconds);
      }
      if (loaded.recovered) {
        loadNotice = '予備領域から観測記録を正常に復元しました';
      }
    } else {
      state = createInitialState();
      if (loaded.tampered) {
        loadNotice = '記録の署名不一致を検知したため新規記録で開始します';
      }
    }

    // 初期発見遺物登録
    for (let i = 0; i < state.relics.length; i++) {
      state.discoveredRelics[state.relics[i].baseId] = true;
    }

    NS.BigNum.setMode(state.settings.notation);
    NS.Audio.setEnabled(state.settings.sound);
    document.documentElement.setAttribute('data-theme', state.settings.theme);

    return { state, offlineSummary, loadNotice };
  }

  // =========================================================================
  // 独立乗算シナジー＆最終ステータス計算（超インフレの心臓部）
  // =========================================================================
  function getRebirthBonus(nodeId) {
    const nodes = NS.Config.REBIRTH_NODES;
    const def = nodes.find((n) => n.id === nodeId);
    if (!def) return 0;
    const lv = (state && state.rebirth[nodeId]) || 0;
    if (def.mode === 'mult') return Math.pow(1 + def.effectPerLv, lv);
    return lv * def.effectPerLv;
  }

  function getAchievementBonusMult() {
    let sum = 0;
    const list = NS.Config.ACHIEVEMENTS;
    for (let i = 0; i < list.length; i++) {
      if (state.claimedAch[list[i].id]) sum += list[i].bonusAtk;
    }
    return 1 + sum;
  }

  function getPartyEntries() {
    const out = [];
    for (let i = 0; i < 9; i++) {
      const cid = state.board[i];
      if (cid && state.roster[cid]) {
        out.push({ cell: i, row: Math.floor(i / 3), col: i % 3, id: cid, owned: state.roster[cid], def: NS.Characters.get(cid) });
      }
    }
    return out;
  }

  function computePartySynergies() {
    const entries = getPartyEntries();
    const realmCount = { tech: 0, arcana: 0, yugen: 0, abyss: 0 };
    for (let i = 0; i < entries.length; i++) {
      realmCount[entries[i].def.realm]++;
    }

    const synBoost = 1 + getRebirthBonus('rb_syn');
    const active = [];
    let atkMult = 1;
    let hpMult = 1;
    let spdMult = 1;
    let spMult = 1;
    let critAdd = 0;
    let cdmgMult = 1;
    let dotMult = 1;
    let dropMult = 1;

    // 各界域の最高達成段階を適用
    ['tech', 'arcana', 'yugen', 'abyss'].forEach(function (r) {
      const cnt = realmCount[r];
      const matches = NS.Config.REALM_SYNERGIES.filter((s) => s.realm === r && cnt >= s.need);
      if (matches.length > 0) {
        const best = matches[matches.length - 1];
        active.push({ label: best.label, desc: best.desc, realm: r });
        if (best.atkMult) atkMult *= 1 + (best.atkMult - 1) * synBoost;
        if (best.spdMult) spdMult *= 1 + (best.spdMult - 1) * synBoost;
        if (best.spMult)  spMult  *= 1 + (best.spMult - 1) * synBoost;
        if (best.critAdd) critAdd += best.critAdd;
        if (best.cdmgMult) cdmgMult *= 1 + (best.cdmgMult - 1) * synBoost;
        if (best.dotMult) dotMult *= 1 + (best.dotMult - 1) * synBoost;
      }
    });

    // 四界調和ボーナス（4界域すべてが1体以上いる場合）
    const hasHarmony = realmCount.tech > 0 && realmCount.arcana > 0 && realmCount.yugen > 0 && realmCount.abyss > 0;
    if (hasHarmony) {
      const h = NS.Config.HARMONY_SYNERGY;
      active.push({ label: h.label, desc: h.desc, realm: 'harmony' });
      atkMult *= 1 + (h.atkMult - 1) * synBoost;
      hpMult  *= 1 + (h.hpMult - 1) * synBoost;
      spdMult *= 1 + (h.spdMult - 1) * synBoost;
      dropMult *= h.dropMult;
    }

    // キャラ固有の全体パッシブオーラ
    let partyAtkAdd = 0, partyHpAdd = 0, partySpAdd = 0, partyCritAdd = 0, partyCdmgAdd = 0, frontDr = 0;
    for (let i = 0; i < entries.length; i++) {
      const p = entries[i].def.passive;
      if (p.type === 'party_atk') partyAtkAdd += p.val;
      if (p.type === 'party_hp') partyHpAdd += p.val;
      if (p.type === 'party_sp') partySpAdd += p.val;
      if (p.type === 'party_crit') partyCritAdd += p.val;
      if (p.type === 'party_cdmg') partyCdmgAdd += p.val;
      if (p.type === 'front_aura' && entries[i].col === 2) frontDr += p.val;
    }
    atkMult *= (1 + partyAtkAdd);
    hpMult *= (1 + partyHpAdd);
    spMult *= (1 + partySpAdd);
    critAdd += partyCritAdd;
    cdmgMult *= (1 + partyCdmgAdd);

    return {
      realmCount,
      active,
      hasHarmony,
      atkMult,
      hpMult,
      spdMult,
      spMult,
      critAdd,
      cdmgMult,
      dotMult,
      dropMult,
      frontDr
    };
  }

  function getAdjacentLinkCount(cellIdx) {
    if (cellIdx < 0 || cellIdx > 8) return 0;
    const r = Math.floor(cellIdx / 3);
    const c = cellIdx % 3;
    let links = 0;
    const dirs = [[-1, 0], [1, 0], [0, -1], [0, 1]];
    for (let i = 0; i < dirs.length; i++) {
      const nr = r + dirs[i][0];
      const nc = c + dirs[i][1];
      if (nr >= 0 && nr < 3 && nc >= 0 && nc < 3 && state.board[nr * 3 + nc]) {
        links++;
      }
    }
    return links;
  }

  function findRelicById(id) {
    if (!id) return null;
    for (let i = 0; i < state.relics.length; i++) {
      if (state.relics[i].id === id) return state.relics[i];
    }
    return null;
  }

  function findRelicOwner(relicId) {
    const ids = Object.keys(state.roster);
    for (let i = 0; i < ids.length; i++) {
      const eq = state.roster[ids[i]].equip;
      for (let s = 0; s < 3; s++) {
        if (eq[s] === relicId) return ids[i];
      }
    }
    return null;
  }

  function computeCharStats(charId) {
    const def = NS.Characters.get(charId);
    const owned = state.roster[charId];
    if (!def || !owned) return null;

    const syn = computePartySynergies();
    const cellIdx = state.board.indexOf(charId);
    const colInfo = cellIdx >= 0 ? NS.Config.BOARD_COLUMNS[cellIdx % 3] : { atkMult: 1, hpMult: 1, spdMult: 1, aggro: 1, name: '控え' };
    const linkCount = cellIdx >= 0 ? getAdjacentLinkCount(cellIdx) : 0;
    const synBoost = 1 + getRebirthBonus('rb_syn');
    const linkMult = 1 + linkCount * 0.08 * synBoost;

    // 1. レベル成長（指数＋累乗ハイブリッドで爽快にインフレ）
    const lv = owned.level;
    const lvMult = (1 + (lv - 1) * 0.24) * Math.pow(1.045, Math.min(lv - 1, 200)) * (lv > 200 ? Math.pow(1.06, lv - 200) : 1);
    // 2. 超越覚醒乗算（重複召喚・限界突破）
    const ascMult = Math.pow(1.38, owned.ascend);

    // 3. 遺物集計＆セット判定
    const setCounts = Object.create(null);
    let rAtk = 0, rHp = 0, rSpd = 0, rCrit = 0, rCdmg = 0, rSp = 0, rGold = 0;
    for (let s = 0; s < 3; s++) {
      const rel = findRelicById(owned.equip[s]);
      if (!rel) continue;
      setCounts[rel.set] = (setCounts[rel.set] || 0) + 1;
      const st = NS.Relics.getEffectiveStats(rel);
      rAtk += st.atkPct || 0;
      rHp += st.hpPct || 0;
      rSpd += st.spdPct || 0;
      rCrit += st.crit || 0;
      rCdmg += st.cdmg || 0;
      rSp += st.spPct || 0;
      rGold += st.goldPct || 0;
    }

    let setAtkMult = 1, setHpMult = 1, setSpdMult = 1, setCritAdd = 0, setCdmgMult = 1, setUltMult = 1, setSpMult = 1, setDotMult = 1, setDr = 0;
    const activeSets = [];
    const setKeys = Object.keys(setCounts);
    for (let i = 0; i < setKeys.length; i++) {
      const setDef = NS.Relics.SETS[setKeys[i]];
      if (setDef && setCounts[setKeys[i]] >= setDef.need) {
        activeSets.push(setDef);
        if (setDef.atkMult) setAtkMult *= setDef.atkMult;
        if (setDef.hpMult) setHpMult *= setDef.hpMult;
        if (setDef.spdMult) setSpdMult *= setDef.spdMult;
        if (setDef.critAdd) setCritAdd += setDef.critAdd;
        if (setDef.cdmgMult) setCdmgMult *= setDef.cdmgMult;
        if (setDef.ultMult) setUltMult *= setDef.ultMult;
        if (setDef.spMult) setSpMult *= setDef.spMult;
        if (setDef.dotMult) setDotMult *= setDef.dotMult;
        if (setDef.drAdd) setDr += setDef.drAdd;
      }
    }

    // 4. 転生星盤＆実績独立乗算
    const rbAtk = getRebirthBonus('rb_atk');
    const rbHp = getRebirthBonus('rb_hp');
    const rbSpd = 1 + getRebirthBonus('rb_spd');
    const rbCritMult = getRebirthBonus('rb_crit');
    const rbSp = 1 + getRebirthBonus('rb_sp');
    const achMult = getAchievementBonusMult();

    // ネビュラ固有：現在層スケール
    const floorPassive = def.passive.type === 'floor_scale' ? (1 + state.floor * def.passive.val) : 1;

    // 独立乗算合成！
    const finalAtk = def.baseAtk * lvMult * ascMult * (1 + rAtk) * setAtkMult * syn.atkMult * colInfo.atkMult * linkMult * rbAtk * achMult * floorPassive;
    const finalHp = def.baseHp * lvMult * ascMult * (1 + rHp) * setHpMult * syn.hpMult * colInfo.hpMult * linkMult * rbHp * achMult;
    const finalSpd = Math.min(4.8, def.baseSpd * (1 + rSpd) * setSpdMult * syn.spdMult * colInfo.spdMult * rbSpd);
    const finalCrit = Math.min(1.0, def.baseCrit + rCrit + setCritAdd + syn.critAdd);
    const finalCdmg = (def.baseCdmg + rCdmg) * setCdmgMult * syn.cdmgMult * rbCritMult;
    const finalSpMult = (1 + rSp) * setSpMult * syn.spMult * rbSp;
    const finalDotMult = setDotMult * syn.dotMult;
    const power = finalAtk * 4.2 + finalHp * 0.45 + finalAtk * finalCrit * finalCdmg * 2.5;

    return {
      atk: finalAtk,
      hp: finalHp,
      spd: finalSpd,
      crit: finalCrit,
      cdmg: finalCdmg,
      spMult: finalSpMult,
      ultMult: setUltMult,
      dotMult: finalDotMult,
      dr: Math.min(0.75, setDr + syn.frontDr),
      goldBonus: rGold,
      aggro: colInfo.aggro,
      colName: colInfo.name,
      linkCount: linkCount,
      activeSets: activeSets,
      power: power,
      breakdown: {
        lvMult: lvMult,
        ascMult: ascMult,
        relicMult: (1 + rAtk) * setAtkMult,
        synMult: syn.atkMult * colInfo.atkMult * linkMult,
        rbMult: rbAtk * achMult
      }
    };
  }

  function getTotalPartyPower() {
    const entries = getPartyEntries();
    let sum = 0;
    for (let i = 0; i < entries.length; i++) {
      const st = computeCharStats(entries[i].id);
      if (st) sum += st.power;
    }
    return sum;
  }

  // =========================================================================
  // ゲームアクション（育成・編成・遺物・召喚・転生・実績）
  // =========================================================================
  function getLevelUpCost(level, count) {
    let total = 0;
    let lv = level;
    for (let i = 0; i < count; i++) {
      total += Math.floor(60 * Math.pow(1.20, Math.min(lv - 1, 200)) * (lv > 200 ? Math.pow(1.24, lv - 200) : 1));
      lv++;
    }
    return total;
  }

  function levelUpChar(charId, times) {
    const owned = state.roster[charId];
    if (!owned) return { ok: false, msg: '未所持のキャラクターです' };
    const n = times === 'max' ? 50 : Math.max(1, times || 1);
    let actual = 0;
    let spent = 0;
    for (let i = 0; i < n; i++) {
      const cost = getLevelUpCost(owned.level + actual, 1);
      if (state.gold >= spent + cost) {
        spent += cost;
        actual++;
      } else {
        break;
      }
    }
    if (actual === 0) return { ok: false, msg: '金貨が不足しています' };
    state.gold -= spent;
    owned.level += actual;
    NS.Audio.upgrade();
    markDirty();
    emit('growth');
    return { ok: true, count: actual, spent: spent };
  }

  function ascendCharWithShard(charId) {
    const owned = state.roster[charId];
    if (!owned) return { ok: false, msg: '未所持です' };
    const cost = Math.floor(100 * Math.pow(1.65, owned.ascend));
    if (state.shard < cost) return { ok: false, msg: '結晶片が不足しています（必要:' + NS.BigNum.format(cost) + '）' };
    state.shard -= cost;
    owned.ascend += 1;
    NS.Audio.ult();
    markDirty();
    emit('growth');
    return { ok: true, cost: cost };
  }

  function placeCharOnBoard(charId, targetCell) {
    if (!state.roster[charId] || targetCell < 0 || targetCell > 8) return false;
    const prevCell = state.board.indexOf(charId);
    const occupant = state.board[targetCell];

    if (prevCell === targetCell) return false;

    if (prevCell >= 0) {
      // 盤面内スワップまたは移動
      state.board[targetCell] = charId;
      state.board[prevCell] = occupant || null;
    } else {
      // 控えからの投入
      const currentCount = state.board.filter(Boolean).length;
      if (!occupant && currentCount >= MAX_PARTY) {
        return false; // 5体上限：既存の枠へドロップすれば入替可能
      }
      state.board[targetCell] = charId;
    }
    NS.Audio.drop();
    markDirty();
    emit('formation');
    return true;
  }

  function removeCharFromBoard(charId) {
    const idx = state.board.indexOf(charId);
    if (idx < 0) return false;
    if (state.board.filter(Boolean).length <= 1) return false; // 最低1体は維持
    state.board[idx] = null;
    NS.Audio.tap();
    markDirty();
    emit('formation');
    return true;
  }

  function autoOptimalFormation() {
    const ownedIds = Object.keys(state.roster);
    ownedIds.sort(function (a, b) {
      const sa = computeCharStats(a);
      const sb = computeCharStats(b);
      return (sb ? sb.power : 0) - (sa ? sa.power : 0);
    });
    const pick = ownedIds.slice(0, MAX_PARTY);
    const nextBoard = new Array(9).fill(null);
    // 役割に応じた最適列へ配置（守護・先鋒→前列2/5/8、支援→中列4/1、殲滅・秘術→後列0/3/6）
    const frontSlots = [5, 2, 8];
    const midSlots = [4, 1, 7];
    const backSlots = [3, 0, 6];
    for (let i = 0; i < pick.length; i++) {
      const def = NS.Characters.get(pick[i]);
      let pool = midSlots;
      if (def.role === 'guardian' || def.role === 'vanguard') pool = frontSlots;
      else if (def.role === 'striker' || def.role === 'mystic') pool = backSlots;
      let placed = false;
      for (let j = 0; j < pool.length; j++) {
        if (!nextBoard[pool[j]]) { nextBoard[pool[j]] = pick[i]; placed = true; break; }
      }
      if (!placed) {
        const empty = nextBoard.indexOf(null);
        if (empty >= 0) nextBoard[empty] = pick[i];
      }
    }
    state.board = nextBoard;
    NS.Audio.drop();
    markDirty();
    emit('formation');
    return true;
  }

  function equipRelic(charId, relicId, forcedSlot) {
    const owned = state.roster[charId];
    const rel = findRelicById(relicId);
    if (!owned || !rel) return { ok: false, msg: '対象が見つかりません' };
    const slot = rel.slot;
    if (forcedSlot !== undefined && forcedSlot !== slot) {
      return { ok: false, msg: NS.Relics.SLOTS[slot].name + '専用スロットへ装着してください' };
    }
    // すでに他キャラが装備していれば外す
    const prevOwner = findRelicOwner(relicId);
    if (prevOwner) {
      const peq = state.roster[prevOwner].equip;
      for (let s = 0; s < 3; s++) if (peq[s] === relicId) peq[s] = null;
    }
    // 合成スロットに入っていれば外す
    for (let i = 0; i < 3; i++) if (state.craftSlots[i] === relicId) state.craftSlots[i] = null;

    owned.equip[slot] = relicId;
    NS.Audio.drop();
    markDirty();
    emit('relic');
    return { ok: true };
  }

  function unequipRelic(charId, slotIdx) {
    const owned = state.roster[charId];
    if (!owned || !owned.equip[slotIdx]) return false;
    owned.equip[slotIdx] = null;
    NS.Audio.tap();
    markDirty();
    emit('relic');
    return true;
  }

  function enhanceRelic(relicId) {
    const rel = findRelicById(relicId);
    if (!rel) return { ok: false, msg: '遺物が見つかりません' };
    if (rel.enhance >= 20) return { ok: false, msg: '強化上限に達しています' };
    const cost = Math.floor(20 * Math.pow(1.45, rel.enhance) * (0.7 + rel.tier * 0.3));
    if (state.shard < cost) return { ok: false, msg: '結晶片が不足しています（必要:' + NS.BigNum.format(cost) + '）' };
    state.shard -= cost;
    rel.enhance += 1;
    NS.Audio.upgrade();
    markDirty();
    emit('relic');
    return { ok: true, cost: cost };
  }

  function toggleRelicLock(relicId) {
    const rel = findRelicById(relicId);
    if (!rel) return false;
    rel.locked = !rel.locked;
    NS.Audio.tap();
    markDirty();
    emit('relic');
    return rel.locked;
  }

  function addRelicToInventory(relic) {
    state.stats.totalRelics += 1;
    state.discoveredRelics[relic.baseId] = true;
    // 自動分解設定
    if (state.settings.autoDismantleTier > 0 && relic.tier <= state.settings.autoDismantleTier && !relic.locked) {
      const gain = NS.Relics.RARITIES[relic.tier - 1].sellShard;
      state.shard += gain;
      return { dismantled: true, shard: gain };
    }
    // 上限時は最も低レアな未装備未ロックを自動分解
    if (state.relics.length >= MAX_RELIC_INV) {
      let victimIdx = -1;
      let minScore = Infinity;
      for (let i = 0; i < state.relics.length; i++) {
        const it = state.relics[i];
        if (it.locked || findRelicOwner(it.id)) continue;
        const sc = it.tier * 10000 + it.ilvl;
        if (sc < minScore) { minScore = sc; victimIdx = i; }
      }
      if (victimIdx >= 0) {
        const rem = state.relics.splice(victimIdx, 1)[0];
        state.shard += NS.Relics.RARITIES[rem.tier - 1].sellShard;
      } else {
        const gain = NS.Relics.RARITIES[relic.tier - 1].sellShard;
        state.shard += gain;
        return { dismantled: true, shard: gain };
      }
    }
    state.relics.unshift(relic);
    markDirty();
    return { dismantled: false, relic: relic };
  }

  function dismantleRelicsUpTo(maxTier) {
    let count = 0;
    let gained = 0;
    const kept = [];
    for (let i = 0; i < state.relics.length; i++) {
      const it = state.relics[i];
      const inCraft = state.craftSlots.includes(it.id);
      if (it.tier <= maxTier && !it.locked && !findRelicOwner(it.id) && !inCraft) {
        gained += NS.Relics.RARITIES[it.tier - 1].sellShard;
        count++;
      } else {
        kept.push(it);
      }
    }
    if (count === 0) return { ok: false, msg: '分解対象の未装備遺物がありません' };
    state.relics = kept;
    state.shard += gained;
    if (state.ui.selectedRelicId && !findRelicById(state.ui.selectedRelicId)) {
      state.ui.selectedRelicId = state.relics[0] ? state.relics[0].id : null;
    }
    NS.Audio.drop();
    markDirty();
    emit('relic');
    return { ok: true, count: count, gained: gained };
  }

  function craftRelicFromSlots() {
    const ids = state.craftSlots.filter(Boolean);
    if (ids.length < 3) return { ok: false, msg: '錬成釜へ未装備遺物を3個投入してください' };
    const mats = ids.map(findRelicById).filter(Boolean);
    if (mats.length < 3) return { ok: false, msg: '素材遺物が見つかりません' };
    const avgTier = Math.round((mats[0].tier + mats[1].tier + mats[2].tier) / 3);
    const maxIlvl = Math.max(mats[0].ilvl, mats[1].ilvl, mats[2].ilvl, state.floor);
    const nextMinTier = Math.min(6, avgTier + 1);
    const matSet = new Set(ids);
    state.relics = state.relics.filter((r) => !matSet.has(r.id));
    state.craftSlots = [null, null, null];
    const crafted = NS.Relics.rollRelic(maxIlvl + 2, 1.5 + getRebirthBonus('rb_drop'), nextMinTier);
    crafted.locked = crafted.tier >= 5;
    state.relics.unshift(crafted);
    state.discoveredRelics[crafted.baseId] = true;
    state.stats.totalCrafts += 1;
    state.stats.totalRelics += 1;
    state.ui.selectedRelicId = crafted.id;
    NS.Audio.summon(crafted.tier >= 5);
    markDirty();
    emit('relic');
    return { ok: true, relic: crafted };
  }

  // 観測召喚（無料ゲーム内星晶のみ・天井30回・重複自動超越）
  function performSummon(count) {
    const costs = { 1: 100, 10: 950, 50: 4500 };
    const cost = costs[count] || (count * 100);
    if (state.gem < cost) return { ok: false, msg: '星晶が不足しています（必要:' + NS.BigNum.format(cost) + '）' };
    state.gem -= cost;

    const all = NS.Characters.LIST;
    const pool = state.pickupRealm === 'all' ? all : all.filter((c) => c.realm === state.pickupRealm);
    const r5 = pool.filter((c) => c.rarity === 5);
    const r4 = pool.filter((c) => c.rarity === 4);
    const r3 = pool.filter((c) => c.rarity === 3);

    const results = [];
    let hasHigh = false;
    for (let i = 0; i < count; i++) {
      state.pityCount += 1;
      state.stats.totalSummons += 1;
      let chosen = null;
      const roll = Math.random();
      if (state.pityCount >= 30 || roll < 0.14) {
        chosen = r5[Math.floor(Math.random() * r5.length)] || all[0];
        state.pityCount = 0;
        hasHigh = true;
      } else if (roll < 0.56 && r4.length > 0) {
        chosen = r4[Math.floor(Math.random() * r4.length)];
      } else {
        chosen = (r3.length > 0 ? r3 : pool)[Math.floor(Math.random() * (r3.length > 0 ? r3.length : pool.length))];
      }

      let isNew = false;
      if (!state.roster[chosen.id]) {
        isNew = true;
        state.roster[chosen.id] = {
          id: chosen.id,
          level: 1,
          ascend: 0,
          equip: [null, null, null],
          gambits: createDefaultGambits(chosen.role)
        };
      } else {
        state.roster[chosen.id].ascend += 1;
        state.shard += chosen.rarity * 12;
      }
      results.push({ def: chosen, isNew: isNew, ascend: state.roster[chosen.id].ascend });
    }

    NS.Audio.summon(hasHigh);
    markDirty();
    emit('summon');
    return { ok: true, results: results, hasHigh: hasHigh };
  }

  // 輪廻転生（プレステージ）
  function previewRebirthGain() {
    if (state.maxFloor < 10 && state.floor < 10) return 0;
    const basis = Math.max(state.floor, state.maxFloor);
    const coreMult = getRebirthBonus('rb_core');
    return Math.max(1, Math.floor(Math.pow(basis / 6, 1.55) * coreMult));
  }

  function executeRebirth() {
    const gain = previewRebirthGain();
    if (gain <= 0) return { ok: false, msg: '第10層以上に到達すると輪廻転生が解放されます' };
    state.core += gain;
    state.stats.rebirthCount += 1;
    const startFloor = Math.min(Math.max(1, state.maxFloor - 4), 1 + Math.floor(getRebirthBonus('rb_exp')) * 3);
    state.floor = startFloor;
    state.gold = 800 * (1 + state.stats.rebirthCount);
    // キャラレベルのみソフトリセット（超越覚醒・遺物・キャラ所持・図鑑・星晶は全保持！）
    const ids = Object.keys(state.roster);
    for (let i = 0; i < ids.length; i++) state.roster[ids[i]].level = 1;
    NS.Audio.rebirth();
    markDirty();
    emit('rebirth');
    return { ok: true, gain: gain, startFloor: startFloor };
  }

  function getRebirthNodeCost(nodeId) {
    const def = NS.Config.REBIRTH_NODES.find((n) => n.id === nodeId);
    if (!def) return Infinity;
    const lv = state.rebirth[nodeId] || 0;
    return Math.floor(def.baseCost * Math.pow(def.costGrowth, lv));
  }

  function upgradeRebirthNode(nodeId) {
    const def = NS.Config.REBIRTH_NODES.find((n) => n.id === nodeId);
    if (!def) return { ok: false, msg: 'ノードが見つかりません' };
    const lv = state.rebirth[nodeId] || 0;
    if (lv >= def.maxLv) return { ok: false, msg: '最大段階です' };
    const cost = getRebirthNodeCost(nodeId);
    if (state.core < cost) return { ok: false, msg: '超越核が不足しています' };
    state.core -= cost;
    state.rebirth[nodeId] = lv + 1;
    NS.Audio.upgrade();
    markDirty();
    emit('rebirth_node');
    return { ok: true };
  }

  function getAchProgress(ach) {
    if (ach.stat === 'unlockedChars') return Object.keys(state.roster).length;
    if (ach.stat === 'maxFloor') return state.maxFloor;
    return state.stats[ach.stat] || 0;
  }

  function claimAchievement(achId) {
    const ach = NS.Config.ACHIEVEMENTS.find((a) => a.id === achId);
    if (!ach || state.claimedAch[achId]) return { ok: false };
    if (getAchProgress(ach) < ach.target) return { ok: false };
    state.claimedAch[achId] = true;
    state.gem += ach.rewardGem;
    NS.Audio.summon(true);
    markDirty();
    emit('achievement');
    return { ok: true, ach: ach };
  }

  function hasClaimableAchievement() {
    const list = NS.Config.ACHIEVEMENTS;
    for (let i = 0; i < list.length; i++) {
      if (!state.claimedAch[list[i].id] && getAchProgress(list[i]) >= list[i].target) return true;
    }
    return false;
  }

  function applyOfflineProgress(seconds) {
    const wave = NS.Realms.buildWave(state.floor);
    const goldMult = getRebirthBonus('rb_gold');
    const gemMult = getRebirthBonus('rb_gem');
    const offMult = 1 + getRebirthBonus('rb_off');
    const clears = Math.max(1, Math.floor((seconds / 9) * offMult));
    const goldGain = Math.floor(wave.goldReward * clears * goldMult * 0.65);
    const gemGain = Math.floor(wave.gemReward * clears * gemMult * 0.45);
    const shardGain = Math.floor(clears * (2 + Math.floor(state.floor / 5)));

    state.gold += goldGain;
    state.gem += gemGain;
    state.shard += shardGain;
    state.stats.totalKills += clears * wave.enemies.length;

    const relicDrops = Math.min(4, Math.floor(clears / 12));
    for (let i = 0; i < relicDrops; i++) {
      addRelicToInventory(NS.Relics.rollRelic(state.floor, getRebirthBonus('rb_drop')));
    }
    markDirty();
    return {
      seconds: seconds,
      clears: clears,
      goldGain: goldGain,
      gemGain: gemGain,
      shardGain: shardGain,
      relicDrops: relicDrops
    };
  }

  NS.State = Object.freeze({
    init,
    get() { return state; },
    subscribe,
    emit,
    markDirty,
    saveNow,
    getRebirthBonus,
    getAchievementBonusMult,
    getPartyEntries,
    computePartySynergies,
    getAdjacentLinkCount,
    findRelicById,
    findRelicOwner,
    computeCharStats,
    getTotalPartyPower,
    getLevelUpCost,
    levelUpChar,
    ascendCharWithShard,
    placeCharOnBoard,
    removeCharFromBoard,
    autoOptimalFormation,
    equipRelic,
    unequipRelic,
    enhanceRelic,
    toggleRelicLock,
    addRelicToInventory,
    dismantleRelicsUpTo,
    craftRelicFromSlots,
    performSummon,
    previewRebirthGain,
    executeRebirth,
    getRebirthNodeCost,
    upgradeRebirthNode,
    getAchProgress,
    claimAchievement,
    hasClaimableAchievement,
    sanitizeLoadedState
  });
})(window);
