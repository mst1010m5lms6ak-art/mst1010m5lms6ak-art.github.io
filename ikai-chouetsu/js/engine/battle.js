'use strict';

import { UNIT_MAP } from '../data/units.js';
import { ASPECTS } from '../data/aspects.js';
import { ENEMY_DEFS, getRealmInfo, getTodayMutator } from '../data/enemies.js';
import { generateRelic } from '../data/relics.js';
import { formatNum } from '../format.js';

// =========================================================================
// 完全フルオート戦術バトルエンジン
// - 全キャラのリアルタイム状態（待機・攻撃・詠唱・必殺・障壁・回復・追撃・
//   看破・過負荷・被弾・感電・戦闘不能）を毎ティック高精度に更新
// - 固有スキル・固有奥義・固有パッシブ・4位相共鳴・回路チップ全反映
// =========================================================================

export const LIVE_STATES = {
  idle: { label: '待機中', cls: 'st-idle', monoCls: '' },
  attack: { label: '攻撃中', cls: 'st-attack', monoCls: 'state-attack' },
  cast: { label: '詠唱中', cls: 'st-cast', monoCls: 'state-cast' },
  burst: { label: '必殺発動', cls: 'st-burst', monoCls: 'state-burst' },
  guard: { label: '障壁展開', cls: 'st-guard', monoCls: 'state-guard' },
  heal: { label: '回復中', cls: 'st-heal', monoCls: 'state-guard' },
  chain: { label: '追撃連係', cls: 'st-chain', monoCls: 'state-chain' },
  mark: { label: '弱点看破', cls: 'st-mark', monoCls: 'state-cast' },
  overload: { label: '過負荷', cls: 'st-overload', monoCls: 'state-overload' },
  hit: { label: '被弾', cls: 'st-hit', monoCls: 'state-hit' },
  stun: { label: '感電停止', cls: 'st-stun', monoCls: 'state-hit' },
  ko: { label: '戦闘不能', cls: 'st-ko', monoCls: 'is-ko' }
};

export class BattleEngine {
  constructor(store, callbacks = {}) {
    this.store = store;
    this.cb = callbacks; // onVfx, onFloat, onTicker, onWaveChanged
    this.allies = [];
    this.enemies = [];
    this.overdrive = 0; // 0..100 全体共鳴ゲージ
    this.waveCooldown = 0;
    this.elapsedSec = 0;
    this.recentDmgWindow = [];
    this.currentDps = 0;
    this.tickerText = '戦闘開始準備完了';
    this.paused = true;

    this.initWave(true);
  }

  setPaused(flag) {
    this.paused = Boolean(flag);
  }

  initWave(resetAllies = false) {
    const st = this.store.state;
    const realm = getRealmInfo(st.realmLayer);
    const syn = this.store.getActiveSynergyInfo();

    if (resetAllies || this.allies.length === 0) {
      this._rebuildAllies(true);
    } else {
      // ウェーブ間の小回復＆ステータス最新化
      this._syncAllyStats(false);
      for (const a of this.allies) {
        if (!a.alive) {
          a.alive = true;
          a.hp = Math.round(a.maxHp * 0.35);
          a.state = 'idle';
        } else {
          a.hp = Math.min(a.maxHp, a.hp + Math.round(a.maxHp * 0.14));
        }
        a.shield = Math.max(a.shield, Math.round(a.maxHp * (a.stats.startShieldPct / 100)));
        a.atb = Math.min(95, a.atb + 15);
      }
    }

    // 敵ウェーブ編成（W1〜W4は3〜4体、W5はボス＋護衛2体）
    const isBossWave = st.wave >= 5;
    const waveScale = realm.basePower * (1 + (st.wave - 1) * 0.14);
    const enemyIds = [];
    if (isBossWave) {
      enemyIds.push(realm.enemies[0], realm.boss, realm.enemies[1]);
    } else {
      const count = st.wave <= 2 ? 3 : 4;
      for (let i = 0; i < count; i++) {
        enemyIds.push(realm.enemies[(st.wave + i) % realm.enemies.length]);
      }
    }

    this.enemies = enemyIds.map((eid, idx) => {
      const def = ENEMY_DEFS[eid];
      if (!st.discoveredEnemies.includes(eid)) {
        st.discoveredEnemies.push(eid);
      }
      const maxHp = Math.round(def.hp * waveScale * (def.isBoss ? 1.15 : 1));
      const atk = Math.round(def.atk * Math.pow(waveScale, 0.72));
      const defVal = Math.round(def.def * Math.pow(waveScale, 0.65));
      return {
        uid: `en_${idx}_${eid}`,
        defId: eid,
        side: 'enemy',
        slot: idx,
        name: def.name,
        aspect: def.aspect,
        isBoss: Boolean(def.isBoss),
        maxHp,
        hp: maxHp,
        shield: def.isBoss ? Math.round(maxHp * 0.12) : 0,
        atk,
        def: defVal,
        spd: def.spd,
        atb: Math.random() * 25,
        ult: 0,
        alive: true,
        state: 'idle',
        stateTimer: 0,
        effects: { curse: 0, mark: 0, defDown: 0, stun: 0, atkUp: 0 },
        defObj: def
      };
    });

    // ノエル開戦パッシブ
    if (this.allies.some((a) => a.alive && a.defId === 'noel')) {
      for (const a of this.allies) {
        if (a.alive) a.atb = Math.min(95, a.atb + 20);
      }
    }

    this.waveCooldown = 0;
    this._setTicker(`${realm.name} W${st.wave}/5 接敵（共鳴:${syn.active.length}）`);
    this.cb.onWaveChanged?.();
    if (isBossWave) {
      const bossDef = ENEMY_DEFS[realm.boss];
      this.cb.onBanner?.('WARNING // 領域主接近', `${bossDef?.name || '領域主'} 出現`, 'boss');
    }
  }

  getTurnOrder(limit = 5) {
    const all = [...this.allies, ...this.enemies].filter((u) => u.alive);
    const list = all.map((u) => {
      const spd = u.side === 'ally' ? (u.stats.spd * (u.effects.overload > 0 ? 1.28 : 1) * 0.44) : (u.spd * 0.40);
      const remain = Math.max(0, 100 - u.atb) / Math.max(1, spd);
      return { unit: u, remain };
    });
    list.sort((a, b) => a.remain - b.remain);
    return list.slice(0, limit).map((x) => x.unit);
  }

  rebuildPartyInBattle() {
    this._rebuildAllies(true);
    this.cb.onWaveChanged?.();
  }

  syncStatsOnly() {
    this._syncAllyStats(false);
  }

  _rebuildAllies(fullReset) {
    const st = this.store.state;
    const prevMap = new Map(this.allies.map((a) => [a.defId, a]));
    this.allies = [];
    st.party.forEach((uid, slotIdx) => {
      if (!uid || !UNIT_MAP[uid]) return;
      const def = UNIT_MAP[uid];
      const stats = this.store.computeUnitStats(uid, slotIdx);
      const prev = !fullReset ? prevMap.get(uid) : null;
      const hp = prev ? Math.min(stats.maxHp, Math.max(1, prev.hp)) : stats.maxHp;
      this.allies.push({
        uid: `al_${slotIdx}_${uid}`,
        defId: uid,
        side: 'ally',
        slot: slotIdx,
        name: def.name,
        aspect: def.aspect,
        isFront: slotIdx < 2,
        defObj: def,
        stats,
        maxHp: stats.maxHp,
        hp,
        shield: Math.round(stats.maxHp * (stats.startShieldPct / 100)),
        atb: Math.min(95, stats.startAtb + Math.random() * 14),
        ult: Math.min(100, stats.startUlt),
        alive: true,
        gutsUsed: false,
        hitCount: 0,
        critStacks: 0,
        state: stats.startShieldPct > 0 ? 'guard' : 'idle',
        stateTimer: stats.startShieldPct > 0 ? 0.65 : 0,
        effects: { atkUp: 0, overload: 0, counter: 0, doubleNext: 0, stun: 0, curse: 0 }
      });
    });
  }

  _syncAllyStats() {
    const st = this.store.state;
    for (const a of this.allies) {
      const slotIdx = st.party.indexOf(a.defId);
      if (slotIdx < 0) continue;
      const ratio = a.maxHp > 0 ? a.hp / a.maxHp : 1;
      a.stats = this.store.computeUnitStats(a.defId, slotIdx);
      a.maxHp = a.stats.maxHp;
      a.isFront = slotIdx < 2;
      if (a.alive) a.hp = Math.max(1, Math.min(a.maxHp, Math.round(a.maxHp * ratio)));
    }
  }

  triggerOverdriveNow() {
    if (this.overdrive < 100) return false;
    const aliveAllies = this.allies.filter((a) => a.alive);
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    if (aliveAllies.length === 0 || aliveEnemies.length === 0) return false;

    this.overdrive = 0;
    const avgAtk = aliveAllies.reduce((s, a) => s + a.stats.atk, 0) / aliveAllies.length;
    for (const a of aliveAllies) {
      this._setState(a, 'burst', 0.65);
      a.ult = Math.min(100, a.ult + 28);
      a.shield += Math.round(a.maxHp * 0.14);
    }
    for (const e of aliveEnemies) {
      const dmg = Math.round(avgAtk * 2.45 * (100 / (100 + e.def * 0.5)));
      this._applyDamage(aliveAllies[0], e, dmg, { isCrit: true, aspect: 'astral', isOverdrive: true });
    }
    this.cb.onVfx?.({ type: 'overdrive' });
    this.cb.onBanner?.('RESONANCE // 四位相共鳴解放', '万象星界収束波', 'overdrive');
    this._setTicker('四位相共鳴解放！ 敵全体へ星界収束衝撃');
    return true;
  }

  step(rawDt) {
    if (this.paused) return;
    const st = this.store.state;
    const dt = Math.min(0.1, rawDt) * st.speed;
    this.elapsedSec += rawDt;

    // DPS計算ウィンドウ（直近5秒）
    const cutoff = this.elapsedSec - 5;
    while (this.recentDmgWindow.length > 0 && this.recentDmgWindow[0].t < cutoff) {
      this.recentDmgWindow.shift();
    }
    const sumDmg = this.recentDmgWindow.reduce((s, x) => s + x.d, 0);
    this.currentDps = Math.round(sumDmg / 5);

    // 状態タイマー消化
    for (const u of [...this.allies, ...this.enemies]) {
      if (!u.alive) {
        u.state = 'ko';
        continue;
      }
      if (u.stateTimer > 0) {
        u.stateTimer -= rawDt;
        if (u.stateTimer <= 0) {
          if (u.effects.stun > 0) u.state = 'stun';
          else if (u.effects.overload > 0) u.state = 'overload';
          else if (u.ult >= 88 && u.side === 'ally') u.state = 'cast';
          else u.state = 'idle';
        }
      }
    }

    // ウェーブ遷移ディレイ
    if (this.waveCooldown > 0) {
      this.waveCooldown -= rawDt;
      if (this.waveCooldown <= 0) {
        this._advanceAfterWave();
      }
      return;
    }

    const aliveAllies = this.allies.filter((a) => a.alive);
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    if (aliveAllies.length === 0 || aliveEnemies.length === 0) {
      this.waveCooldown = 0.55;
      return;
    }

    // 自動共鳴解放
    if (this.overdrive >= 100 && st.autoOverdrive) {
      this.triggerOverdriveNow();
    }

    // 行動ゲージ（ATB）進行
    for (const a of aliveAllies) {
      const spdMul = a.effects.overload > 0 ? 1.28 : 1;
      a.atb += a.stats.spd * spdMul * dt * 0.44;
      if (a.ult >= 88 && a.state === 'idle') a.state = 'cast';
      if (a.atb >= 100) {
        a.atb -= 100;
        this._executeAllyTurn(a);
        if (this.enemies.every((e) => !e.alive)) {
          this._onWaveVictory();
          return;
        }
      }
    }

    for (const e of aliveEnemies) {
      e.atb += e.spd * dt * 0.40;
      if (e.atb >= 100) {
        e.atb -= 100;
        this._executeEnemyTurn(e);
        if (this.allies.every((a) => !a.alive)) {
          this._onWaveDefeat();
          return;
        }
      }
    }
  }

  _setState(unit, stateKey, duration = 0.48) {
    if (!unit.alive) {
      unit.state = 'ko';
      return;
    }
    unit.state = stateKey;
    unit.stateTimer = duration;
  }

  _setTicker(msg) {
    this.tickerText = msg;
    this.cb.onTicker?.(msg);
  }

  _pickEnemyTarget(ally) {
    const alive = this.enemies.filter((e) => e.alive);
    if (alive.length === 0) return null;
    const mode = this.store.state.units[ally.defId]?.aiMode || 'focus_low';
    if (mode === 'focus_high') {
      return alive.slice().sort((a, b) => (b.isBoss ? 1 : 0) - (a.isBoss ? 1 : 0) || b.hp - a.hp)[0];
    }
    if (mode === 'focus_mark') {
      const marked = alive.filter((e) => e.effects.mark > 0 || e.effects.curse > 0);
      if (marked.length > 0) return marked[0];
    }
    return alive.slice().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  }

  _pickAllyTargetForEnemy() {
    const alive = this.allies.filter((a) => a.alive);
    if (alive.length === 0) return null;
    const front = alive.filter((a) => a.isFront);
    // 前衛がいる場合は72%で前衛を狙う
    if (front.length > 0 && Math.random() < 0.72) {
      return front[Math.floor(Math.random() * front.length)];
    }
    return alive[Math.floor(Math.random() * alive.length)];
  }

  _executeAllyTurn(ally) {
    // 状態異常ティック
    if (ally.stats.selfCleanse) {
      ally.effects.stun = 0;
      ally.effects.curse = 0;
    }
    if (ally.effects.stun > 0) {
      ally.effects.stun -= 1;
      this._setState(ally, 'stun', 0.55);
      this.cb.onFloat?.(ally, '感電', 'is-status');
      return;
    }
    if (ally.effects.curse > 0) {
      const dot = Math.round(ally.maxHp * 0.05);
      ally.hp = Math.max(1, ally.hp - dot);
      ally.effects.curse -= 1;
    }
    if (ally.stats.turnHealPct > 0) {
      this._healAlly(ally, Math.round(ally.maxHp * (ally.stats.turnHealPct / 100)));
    }

    // 持続バフ減少
    if (ally.effects.atkUp > 0) ally.effects.atkUp -= 1;
    if (ally.effects.overload > 0) ally.effects.overload -= 1;
    if (ally.effects.counter > 0) ally.effects.counter -= 1;

    const syn = this.store.getActiveSynergyInfo().total;

    // 臨界100%で固有奥義を完全フルオート発動
    if (ally.ult >= 100) {
      ally.ult = 0;
      this.store.state.stats.ults += 1;
      this._executeAllyUltimate(ally, syn);
      // シオンのパッシブ：味方奥義で自動追撃
      for (const mate of this.allies) {
        if (mate.alive && mate !== ally && mate.defId === 'shion') {
          const t = this._pickEnemyTarget(mate);
          if (t) {
            this._setState(mate, 'chain', 0.45);
            this._strike(mate, t, 0.78, syn, { isChain: true });
          }
        }
      }
      return;
    }

    // 通常行動＆キャラ固有スキル
    const target = this._pickEnemyTarget(ally);
    if (!target) return;

    const def = ally.defObj;
    const gainUlt = Math.round(26 * ally.stats.ultGainMul);
    ally.ult = Math.min(100, ally.ult + gainUlt);
    this.overdrive = Math.min(100, this.overdrive + 7);

    if (def.archetype === 'healer') {
      const wounded = this.allies.filter((a) => a.alive).sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
      if (wounded && wounded.hp / wounded.maxHp < 0.82) {
        this._setState(ally, 'heal', 0.55);
        const amt = Math.round(ally.stats.atk * 2.55);
        this._healAlly(wounded, amt);
        wounded.effects.stun = 0;
        wounded.effects.curse = 0;
        if (syn.hybridSpiritAstral) wounded.atb = Math.min(99, wounded.atb + 14);
        this._setTicker(`${ally.name} ▶ ${def.skillName} ▶ ${wounded.name} +${formatNum(amt)}`);
        return;
      }
    }

    let hits = 1;
    if (def.archetype === 'multi_striker') hits = 2;
    if (ally.effects.doubleNext > 0) {
      hits += 1;
      ally.effects.doubleNext -= 1;
    }
    if (Math.random() < ally.stats.extraHitChance) hits += 1;

    this._setState(ally, def.archetype === 'sniper' ? 'mark' : 'attack', 0.45);
    let totalDmg = 0;
    for (let h = 0; h < hits; h++) {
      if (!target.alive) break;
      const mult = def.archetype === 'multi_striker' ? 0.72 : 1.0;
      totalDmg += this._strike(ally, target, mult, syn, {});
    }

    // キャラ固有の通常技追加効果
    if (def.archetype === 'counter_tank') {
      const sh = Math.round(ally.maxHp * 0.12);
      ally.shield += sh;
      this._setState(ally, 'guard', 0.48);
      if (syn.hybridSpiritAstral) ally.atb = Math.min(99, ally.atb + 14);
    } else if (def.archetype === 'haste_support') {
      const slowest = this.allies.filter((a) => a.alive && a !== ally).sort((a, b) => a.atb - b.atb)[0];
      if (slowest) {
        slowest.atb = Math.min(99, slowest.atb + 26);
        this.cb.onFloat?.(slowest, '加速+26%', 'is-shield');
      }
    } else if (def.archetype === 'curse_caster' && target.alive) {
      target.effects.curse = Math.min(5, target.effects.curse + 2);
      this.cb.onFloat?.(target, '呪印', 'is-status');
    } else if (def.archetype === 'sniper' && target.alive) {
      target.effects.mark = 3;
      this.cb.onFloat?.(target, '弱点看破', 'is-shield');
    } else if (def.archetype === 'drain_tank') {
      this._healAlly(ally, Math.round(totalDmg * 0.35));
    } else if (def.archetype === 'resonance_mage') {
      const other = this.enemies.find((e) => e.alive && e !== target);
      if (other) totalDmg += this._strike(ally, other, 0.65, syn, {});
      const mate = this.allies.filter((a) => a.alive).sort((a, b) => a.ult - b.ult)[0];
      if (mate) mate.ult = Math.min(100, mate.ult + 15);
    } else if (def.archetype === 'chain_summoner') {
      const other = this.enemies.find((e) => e.alive && e !== target);
      if (other) totalDmg += this._strike(ally, other, 0.72, syn, {});
      const mate = this.allies.find((a) => a.alive && a !== ally);
      if (mate) mate.effects.doubleNext = 1;
    } else if (def.archetype === 'shock_guard' && target.alive) {
      target.atb = Math.max(0, target.atb - 20);
      if (Math.random() < 0.38) {
        target.effects.stun = 1;
        this._setState(target, 'stun', 0.6);
        this.cb.onFloat?.(target, '感電', 'is-status');
      }
    } else if (def.archetype === 'crit_bruiser') {
      ally.effects.atkUp = 2;
    } else if (def.archetype === 'eclipse_witch') {
      for (const e of this.enemies) {
        if (e.alive) {
          e.effects.curse = Math.min(5, e.effects.curse + 1);
          e.effects.defDown = 2;
        }
      }
    }

    // ゼロス固有パッシブ：3回行動毎に追加追撃
    ally.hitCount += 1;
    if (ally.defId === 'zeros' && ally.hitCount % 3 === 0 && target.alive) {
      this._setState(ally, 'chain', 0.45);
      totalDmg += this._strike(ally, target, 0.85, syn, { isChain: true });
    }

    // 異位相ハイブリッド：電霊結界（機工＋霊式）
    if (syn.hybridCyberSpirit && Math.random() < 0.18 && target.alive) {
      this._strike(ally, target, 0.55, syn, { isChain: true });
      ally.shield += Math.round(ally.maxHp * 0.05);
    }

    // 味方連係追撃（ミコトパッシブ＆連係の楔チップ）
    for (const mate of this.allies) {
      if (!mate.alive || mate === ally || !target.alive) continue;
      const chance = (mate.defId === 'mikoto' ? 0.24 : 0) + mate.stats.assistChance;
      if (chance > 0 && Math.random() < chance) {
        this._setState(mate, 'chain', 0.45);
        this._strike(mate, target, 0.62, syn, { isChain: true });
      }
    }

    this._setTicker(`${ally.name} ▶ ${def.skillName} ▶ ${target.name} ${formatNum(totalDmg)}`);
  }

  _executeAllyUltimate(ally, syn) {
    const def = ally.defObj;
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    const target = this._pickEnemyTarget(ally);
    if (!target) return;

    this._setState(ally, 'burst', 0.72);
    this.overdrive = Math.min(100, this.overdrive + 16);
    this.cb.onBanner?.(`BURST // ${ASPECTS[ally.aspect]?.name || '臨界'}奥義`, `${ally.name} ◆ ${def.ultName}`, 'ult');
    const ultBoost = 1 + ally.stats.ultDmgPct / 100;
    let total = 0;

    switch (def.archetype) {
      case 'counter_tank':
        for (const e of aliveEnemies) total += this._strike(ally, e, 1.45 * ultBoost, syn, { isUlt: true });
        for (const a of this.allies) {
          if (a.alive) {
            a.shield += Math.round(a.maxHp * 0.22);
            a.effects.counter = 2;
          }
        }
        break;
      case 'multi_striker':
        ally.effects.overload = 3;
        this._setState(ally, 'overload', 0.75);
        for (let i = 0; i < 4; i++) {
          if (!target.alive) break;
          total += this._strike(ally, target, 0.78 * ultBoost, syn, { isUlt: true });
        }
        break;
      case 'haste_support':
        for (const a of this.allies) {
          if (a.alive) {
            a.shield += Math.round(a.maxHp * 0.28);
            a.atb = Math.min(99, a.atb + 35);
            this._setState(a, 'guard', 0.55);
          }
        }
        this._setTicker(`${ally.name} ◆ ${def.ultName} ◆ 全体障壁＆加速`);
        return;
      case 'curse_caster':
        for (const e of aliveEnemies) {
          const curseMul = 1 + e.effects.curse * (0.36 + syn.curseAmp);
          total += this._strike(ally, e, 1.45 * curseMul * ultBoost, syn, { isUlt: true });
        }
        this._healAlly(ally, Math.round(total * 0.22));
        break;
      case 'sniper': {
        const heavy = aliveEnemies.slice().sort((a, b) => b.hp - a.hp)[0];
        if (heavy) {
          heavy.effects.mark = 3;
          total += this._strike(ally, heavy, 3.25 * ultBoost, syn, { isUlt: true, forceCrit: true, extraDefIgnore: 0.45 });
        }
        break;
      }
      case 'healer':
        for (const a of this.allies) {
          if (a.alive) {
            this._healAlly(a, Math.round(ally.stats.atk * 3.1));
            a.effects.atkUp = 2;
            a.effects.doubleNext = 1;
            this._setState(a, 'heal', 0.55);
          }
        }
        this._setTicker(`${ally.name} ◆ ${def.ultName} ◆ 全体大回復＆連係`);
        return;
      case 'drain_tank': {
        const missing = 1 - ally.hp / ally.maxHp;
        for (const e of aliveEnemies) {
          total += this._strike(ally, e, (1.55 + missing * 1.4) * ultBoost, syn, { isUlt: true });
        }
        this._healAlly(ally, Math.round(ally.maxHp * 0.28));
        break;
      }
      case 'resonance_mage':
        for (const e of aliveEnemies) total += this._strike(ally, e, 1.65 * ultBoost, syn, { isUlt: true });
        for (const a of this.allies) {
          if (a.alive && a !== ally) a.ult = Math.min(100, a.ult + 25);
        }
        break;
      case 'chain_summoner':
        for (const e of aliveEnemies) total += this._strike(ally, e, 1.55 * ultBoost, syn, { isUlt: true });
        for (const a of this.allies) {
          if (a.alive) a.effects.doubleNext = 1;
        }
        break;
      case 'shock_guard':
        for (const e of aliveEnemies) {
          total += this._strike(ally, e, 1.35 * ultBoost, syn, { isUlt: true });
          if (e.alive) e.effects.stun = 1;
        }
        for (const a of this.allies) {
          if (a.alive) a.shield += Math.round(a.maxHp * 0.24);
        }
        break;
      case 'crit_bruiser':
        for (const e of aliveEnemies) {
          total += this._strike(ally, e, 1.85 * ultBoost, syn, { isUlt: true, extraDefIgnore: 0.4 });
        }
        break;
      case 'eclipse_witch': {
        const debuffSum = aliveEnemies.reduce(
          (sum, e) => sum + (e.effects.curse > 0 ? 1 : 0) + (e.effects.defDown > 0 ? 1 : 0) + (e.effects.mark > 0 ? 1 : 0),
          0
        );
        for (const e of aliveEnemies) {
          total += this._strike(ally, e, (1.65 + debuffSum * 0.22) * ultBoost, syn, { isUlt: true });
        }
        break;
      }
      default:
        total += this._strike(ally, target, 2.2 * ultBoost, syn, { isUlt: true });
    }

    this._setTicker(`${ally.name} ◆ ${def.ultName} ◆ 総ダメ ${formatNum(total)}`);
  }

  _strike(attacker, target, mult, syn, opts = {}) {
    if (!target.alive) return 0;
    const s = attacker.stats;
    let atk = s.atk;
    if (attacker.effects.atkUp > 0) atk *= 1.2;
    if (attacker.effects.overload > 0) atk *= 1.24;
    if (attacker.critStacks > 0) atk *= 1 + attacker.critStacks * 0.06;
    if (s.berserkMax > 0) atk *= 1 + (1 - attacker.hp / attacker.maxHp) * s.berserkMax;
    if (s.shieldedAtkPct > 0 && attacker.shield > 0) atk *= 1 + s.shieldedAtkPct / 100;

    // 弱体・状態シナジー倍率
    let bonusMul = 1;
    if (attacker.defId === 'val' && target.effects.curse > 0) bonusMul += 0.24;
    if (s.executePct > 0 && target.hp / target.maxHp <= 0.4) bonusMul += s.executePct / 100;
    if (syn.hybridArcaneAstral) {
      const debuffs = (target.effects.curse > 0 ? 1 : 0) + (target.effects.mark > 0 ? 1 : 0) + (target.effects.defDown > 0 ? 1 : 0) + (target.effects.stun > 0 ? 1 : 0);
      bonusMul += debuffs * 0.12;
    }

    const defIgnore = Math.min(0.85, s.defIgnore + (opts.extraDefIgnore || 0) + (attacker.defObj.archetype === 'sniper' ? 0.35 : 0));
    const effDef = target.def * (target.effects.defDown > 0 ? 0.72 : 1) * (1 - defIgnore);
    const mitigation = 100 / (100 + Math.max(0, effDef));

    const critBonus = attacker.defObj.archetype === 'crit_bruiser' ? 25 : 0;
    const isCrit = Boolean(opts.forceCrit) || Math.random() * 100 < (s.critRate + critBonus);
    let critMul = 1;
    if (isCrit) {
      let cd = s.critDmg;
      if (attacker.defId === 'reina' && target.effects.mark > 0) cd += 40;
      if (syn.hybridCyberArcane && target.effects.mark > 0) cd += 30;
      critMul = cd / 100;
      if (attacker.defId === 'ares') attacker.critStacks = Math.min(5, attacker.critStacks + 1);
    }

    const variance = 0.94 + Math.random() * 0.12;
    const dmg = Math.max(1, Math.round(atk * mult * bonusMul * mitigation * critMul * variance));

    // 回路チップによる追加状態付与
    if (s.applyMark > 0 && Math.random() < s.applyMark) target.effects.mark = 3;
    if (s.applyCurse > 0 && Math.random() < s.applyCurse) target.effects.curse = Math.min(5, target.effects.curse + 1);

    this._applyDamage(attacker, target, dmg, {
      isCrit,
      aspect: attacker.aspect,
      isChain: opts.isChain,
      isUlt: opts.isUlt
    });

    if (s.lifesteal > 0) {
      this._healAlly(attacker, Math.round(dmg * s.lifesteal));
    }
    return dmg;
  }

  _executeEnemyTurn(enemy) {
    if (enemy.effects.curse > 0) {
      const dot = Math.max(1, Math.round(enemy.maxHp * 0.045));
      enemy.effects.curse -= 1;
      this._applyDamage(this.allies.find((a) => a.alive) || enemy, enemy, dot, { aspect: 'arcane', isDot: true });
      if (!enemy.alive) return;
    }
    if (enemy.effects.defDown > 0) enemy.effects.defDown -= 1;
    if (enemy.effects.mark > 0) enemy.effects.mark -= 1;

    if (enemy.effects.stun > 0) {
      enemy.effects.stun -= 1;
      this._setState(enemy, 'stun', 0.55);
      this.cb.onFloat?.(enemy, '感電停止', 'is-status');
      return;
    }

    enemy.ult = Math.min(100, enemy.ult + 34);
    const isBossUlt = enemy.isBoss && enemy.ult >= 100;
    if (isBossUlt) {
      enemy.ult = 0;
      this._setState(enemy, 'burst', 0.68);
      for (const a of this.allies) {
        if (!a.alive) continue;
        this._enemyHitAlly(enemy, a, 1.15);
      }
      this._setTicker(`${enemy.name} ◆ ${enemy.defObj.ult || enemy.defObj.skill} ◆ 全体衝撃`);
      return;
    }

    const target = this._pickAllyTargetForEnemy();
    if (!target) return;
    this._setState(enemy, 'attack', 0.45);
    const dmg = this._enemyHitAlly(enemy, target, 1.0);
    this._setTicker(`${enemy.name} ▶ ${enemy.defObj.skill} ▶ ${target.name} ${formatNum(dmg)}`);
  }

  _enemyHitAlly(enemy, ally, mult) {
    const defScale = 100 / (100 + ally.stats.def * (ally.defId === 'chloe' && ally.shield > 0 ? 1.25 : 1));
    const red = 1 - ally.stats.dmgRedPct / 100;
    let dmg = Math.max(1, Math.round(enemy.atk * mult * defScale * red * (0.92 + Math.random() * 0.16)));

    // 障壁吸収
    if (ally.shield > 0) {
      const absorb = Math.min(ally.shield, dmg);
      ally.shield -= absorb;
      dmg -= absorb;
      if (absorb > 0 && dmg === 0) {
        this._setState(ally, 'guard', 0.4);
        this.cb.onFloat?.(ally, `障壁-${formatNum(absorb)}`, 'is-shield');
      }
    }

    if (dmg > 0) {
      ally.hp -= dmg;
      this._setState(ally, 'hit', 0.4);
      this.cb.onFloat?.(ally, `-${formatNum(dmg)}`, '');
      // 不屈の契約
      if (ally.hp <= 0 && ally.stats.guts && !ally.gutsUsed) {
        ally.gutsUsed = true;
        ally.hp = Math.max(1, Math.round(ally.maxHp * 0.2));
        this.cb.onFloat?.(ally, '不屈発動', 'is-crit');
      }
      if (ally.hp <= 0) {
        ally.hp = 0;
        ally.alive = false;
        ally.state = 'ko';
      }
    }

    this.cb.onVfx?.({ type: 'hit', from: enemy, to: ally, aspect: enemy.aspect });

    // 被弾時臨界蓄積（前衛＆オルガ）
    if (ally.alive) {
      const ultAdd = (ally.isFront ? 10 : 5) + (ally.defId === 'olga' ? 12 : 0);
      ally.ult = Math.min(100, ally.ult + ultAdd);

      // 反射ダメージ（星鏡反射＆クロエパッシブ）
      const refPct = ally.stats.reflectPct + (ally.defId === 'chloe' && ally.shield > 0 ? 18 : 0);
      if (refPct > 0 && enemy.alive && dmg > 0) {
        const refDmg = Math.max(1, Math.round(dmg * (refPct / 100)));
        this._applyDamage(ally, enemy, refDmg, { aspect: ally.aspect, isChain: true });
      }

      // 反撃判定（カグラ固有＋霊式共鳴＋反撃霊符）
      const counterRate = ally.stats.counterChance + (ally.defId === 'kagura' ? 0.38 : 0) + (ally.effects.counter > 0 ? 0.35 : 0);
      if (enemy.alive && counterRate > 0 && Math.random() < Math.min(0.85, counterRate)) {
        const syn = this.store.getActiveSynergyInfo().total;
        this._setState(ally, 'chain', 0.45);
        this._strike(ally, enemy, 0.82, syn, { isChain: true });
      }

      // ツバキ緊急回復パッシブ
      if (ally.hp / ally.maxHp < 0.5) {
        const tsubaki = this.allies.find((a) => a.alive && a.defId === 'tsubaki');
        if (tsubaki && Math.random() < 0.45) {
          this._setState(tsubaki, 'heal', 0.45);
          this._healAlly(ally, Math.round(tsubaki.stats.atk * 1.4));
        }
      }
    }
    return dmg;
  }

  _applyDamage(attacker, target, dmg, opts = {}) {
    if (!target.alive) return;
    let remain = dmg;
    if (target.shield > 0) {
      const abs = Math.min(target.shield, remain);
      target.shield -= abs;
      remain -= abs;
    }
    target.hp = Math.max(0, target.hp - remain);
    if (target.side === 'enemy') {
      this.recentDmgWindow.push({ t: this.elapsedSec, d: dmg });
      this.store.state.stats.totalDamage += dmg;
    }
    this._setState(target, 'hit', 0.35);
    this.cb.onFloat?.(target, formatNum(dmg), opts.isCrit ? 'is-crit' : '');
    if (!opts.isDot) {
      this.cb.onVfx?.({
        type: opts.isUlt ? 'ult' : opts.isChain ? 'chain' : 'hit',
        from: attacker,
        to: target,
        aspect: opts.aspect || attacker.aspect
      });
    }

    if (target.hp <= 0) {
      target.alive = false;
      target.state = 'ko';
      if (target.side === 'enemy') {
        this._onEnemyKilled(target);
      }
    }
  }

  _healAlly(ally, amount) {
    if (!ally.alive || amount <= 0) return;
    const prev = ally.hp;
    ally.hp = Math.min(ally.maxHp, ally.hp + amount);
    const actual = ally.hp - prev;
    if (actual > 0) {
      this.cb.onFloat?.(ally, `+${formatNum(actual)}`, 'is-heal');
    }
  }

  _onEnemyKilled(enemy) {
    const st = this.store.state;
    const realm = getRealmInfo(st.realmLayer);
    const starB = this.store.getStarBonuses();
    const mut = getTodayMutator();

    st.stats.kills += 1;
    st.enemyKills[enemy.defId] = (st.enemyKills[enemy.defId] || 0) + 1;
    if (enemy.isBoss) st.stats.bossKills += 1;

    const cryMul = (1 + starB.crystalPct / 100) * (1 + (mut.crystalBonus || 0));
    const dustMul = (1 + starB.dustPct / 100) * (1 + (mut.dustBonus || 0));
    const cryGain = Math.round((enemy.isBoss ? 55 : 14) * realm.crystalMul * cryMul);
    const dustGain = Math.round((enemy.isBoss ? 22 : 4) * realm.dustMul * dustMul);

    st.resources.crystal += cryGain;
    st.resources.dust += dustGain;
    if (enemy.isBoss) {
      st.resources.core += 1 + (mut.coreBonus || 0);
    }

    // 遺物ドロップ判定
    const dropRate = (enemy.isBoss ? 0.85 : 0.14) * (1 + starB.dropPct / 100 + (mut.dropBonus || 0));
    if (Math.random() < dropRate) {
      const relic = generateRelic(st.realmLayer, enemy.isBoss ? Math.min(4, 2 + Math.floor(st.realmLayer / 2)) : 1);
      this.store.addRelic(relic);
      this.cb.onFloat?.(enemy, `遺物:${relic.name}`, 'is-crit');
    }

    // リリスパッシブ：撃破時全体回復＆臨界獲得
    if (this.allies.some((a) => a.alive && a.defId === 'lilith')) {
      for (const a of this.allies) {
        if (a.alive) {
          this._healAlly(a, Math.round(a.maxHp * 0.1));
          a.ult = Math.min(100, a.ult + 18);
        }
      }
    }

    this.cb.onVfx?.({ type: 'burst', to: enemy, aspect: enemy.aspect });
    this.store.scheduleSave();
  }

  _onWaveVictory() {
    this.waveCooldown = 0.62;
    this._setTicker('ウェーブ制圧！ 戦利品を回収中');
  }

  _onWaveDefeat() {
    this.waveCooldown = 0.9;
    this._setTicker('戦線再構築中… 同層の初陣へ自動復帰');
  }

  _advanceAfterWave() {
    const st = this.store.state;
    const won = this.enemies.every((e) => !e.alive);
    if (!won) {
      st.wave = 1;
      this.initWave(true);
      this.store.emit('battle_reset');
      return;
    }

    if (st.wave < 5) {
      st.wave += 1;
      this.initWave(false);
    } else {
      // ボス撃破
      if (st.realmLayer >= st.maxLayer) {
        st.maxLayer = st.realmLayer + 1;
      }
      if (st.autoAdvance) {
        st.realmLayer += 1;
      }
      st.wave = 1;
      this.initWave(true);
      this.store.saveNow();
    }
    this.store.emit('wave_advance');
  }
}
