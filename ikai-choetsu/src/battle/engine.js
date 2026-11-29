// フルオート戦闘エンジン（複数WAVE・ATB・個性パッシブ・ブレイク・リアルタイム状態・固定4行ログ・詳細DPSメーター）
import {
  BATTLE_CONFIG, ELEMENT_MAP, STATUS_DEFS, getElementMultiplier, clamp, formatNum
} from '../config/constants.js';
import { CHARACTER_MAP } from '../data/characters.js';
import { ENEMY_MAP } from '../data/enemies.js';
import { PET_MAP } from '../data/pets.js';
import { computePartySummary } from '../core/state.js';
import { sfx } from '../audio/sfx.js';

function shortName(name, maxChars = 6) {
  return name.length > maxChars ? name.slice(0, maxChars) : name;
}

function makeFixedLog(tag, actor, action, targetInfo, valueText = '') {
  // 1行が必ず固定幅に収まり「・・・」省略や折り返しが起きないコンパクト設計
  const line = `${tag}${shortName(actor, 5)}▶${shortName(action, 6)}▶${targetInfo}${valueText ? ` ${valueText}` : ''}`;
  return line;
}

export class BattleEngine {
  constructor(state, encounter, options = {}) {
    this.state = state;
    this.encounter = encounter;
    this.slots = options.slots || state.party.slots;
    this.formationId = options.formationId || state.party.formationId;
    this.petId = options.petId || state.party.petId;
    this.speed = BATTLE_CONFIG.DEFAULT_TIME_SCALE;
    this.isDummy = Boolean(encounter.isDummy);

    this.elapsed = 0;
    this.waveIndex = 0;
    this.totalWaves = encounter.waves.length;
    this.waveTransition = 0;
    this.actionLock = 0;
    this.reactionQueue = [];
    this.finished = false;
    this.outcome = null; // 'victory' | 'defeat' | 'retreat'
    this.logs = []; // 最新4行（固定幅・固定行）
    this.logHistory = []; // 詳細履歴（最大80件）
    this.fxEvents = []; // レンダラー用イベントキュー
    this.activeBoss = null;

    const summary = computePartySummary(state, this.slots, this.formationId, this.petId);
    this.synergies = summary.synergies;
    this.petDef = PET_MAP[this.petId] || null;
    this.petTimer = 0;

    // 味方ユニット生成
    this.allies = [];
    this.dpsMap = {};
    this.slots.forEach((cid, slotIdx) => {
      if (!cid || !CHARACTER_MAP[cid]) return;
      const def = CHARACTER_MAP[cid];
      const cs = state.roster[cid];
      const st = summary.memberStats[cid];
      const startShield = Math.round(st.hp * (st.mod.startShieldPct || 0));
      const unit = {
        uid: `ally_${cid}`,
        side: 'ally',
        defId: cid,
        name: def.name,
        rarity: def.rarity,
        element: def.element,
        race: def.race,
        role: def.role,
        isBoss: false,
        slot: slotIdx,
        row: slotIdx < 3 ? 0 : 1,
        maxHp: st.hp,
        hp: st.hp,
        shield: startShield,
        atk: st.atk,
        def: st.def,
        spd: st.spd,
        crit: st.crit,
        mod: { ...st.mod },
        skills: def.skills.map((s) => ({ ...s, curCd: 0 })),
        passive: def.passive ? { ...def.passive } : null,
        uniqueAbility: def.uniqueAbility || {},
        keepsakeActive: Boolean(cs?.keepsakeUnlocked),
        atb: clamp((st.mod.startAtb || 0) + (def.uniqueAbility?.startAtb || 0) + (st.mod.keepsakeActive && cid === 'solana' ? 180 : 0), 0, 900),
        statuses: {},
        alive: true,
        actionCount: 0,
        liveState: '待機中',
        stateTimer: 0,
        flashTimer: 0,
        lungeTimer: 0,
        // パッシブ固有ステート
        guardUsed: 0,
        killAmp: 0,
        awakened: false,
        critCombo: (cid === 'asuka' && cs?.keepsakeUnlocked) ? 2 : 0,
        critAtkStacks: 0,
        solanaCritStacks: 0,
        storedDmg: 0,
        ironStance: false
      };
      this.allies.push(unit);
      this.dpsMap[unit.uid] = {
        uid: unit.uid,
        defId: cid,
        name: def.name,
        element: def.element,
        role: def.role,
        rarity: def.rarity,
        damage: 0,
        taken: 0,
        healing: 0,
        ccCount: 0,
        kills: 0,
        actions: 0,
        skillDamage: {}
      };
    });

    this.enemies = [];
    this._spawnWave(0);
    this._applyBattleStartEffects();
  }

  _clearAllLunges() {
    for (const u of this.allies) u.lungeTimer = 0;
    for (const u of this.enemies) u.lungeTimer = 0;
  }

  _pushLog(tag, actor, action, targetInfo, valText = '') {
    const line = makeFixedLog(tag, actor, action, targetInfo, valText);
    this.logs.push(line);
    if (this.logs.length > BATTLE_CONFIG.LOG_LINES) this.logs.shift();
    this.logHistory.push({ t: this.elapsed, text: line });
    if (this.logHistory.length > 80) this.logHistory.shift();
  }

  _emitFx(ev) {
    this.fxEvents.push(ev);
  }

  consumeFxEvents() {
    if (this.fxEvents.length === 0) return [];
    const out = this.fxEvents;
    this.fxEvents = [];
    return out;
  }

  _spawnWave(idx) {
    this.waveIndex = idx;
    const waveDef = this.encounter.waves[idx] || [];
    this.enemies = waveDef.map((item, i) => {
      const def = ENEMY_MAP[item.id];
      const sc = item.scale || 1.0;
      const isDummy = Boolean(item.isDummy);
      const hp = isDummy ? 9999999 : Math.round(def.stats.hp * sc * (def.isBoss ? 1.48 : 1.55));
      const atk = isDummy ? 1 : Math.round(def.stats.atk * Math.pow(sc, 0.88));
      const armor = isDummy ? 110 : Math.round(def.stats.def * Math.pow(sc, 0.85));
      const spd = isDummy ? 60 : clamp(Math.round(def.stats.spd * (0.94 + Math.min(0.28, (sc - 1) * 0.06))), 72, 260);

      // 図鑑発見記録
      this.state.progress.discoveredEnemies[def.id] = true;

      return {
        uid: `enemy_${idx}_${i}_${def.id}`,
        side: 'enemy',
        defId: def.id,
        name: isDummy ? '計測木人' : def.name,
        shortName: isDummy ? '木人' : (def.short || def.name),
        element: def.element,
        race: def.race,
        role: def.role,
        isBoss: Boolean(def.isBoss),
        isDummy,
        slot: item.slot ?? i,
        row: (item.slot ?? i) < 3 ? 0 : 1,
        maxHp: hp,
        hp,
        shield: 0,
        atk,
        def: armor,
        spd,
        crit: def.stats.crit || 10,
        mod: { resBonus: def.isBoss ? 0.25 : 0, accBonus: 0, dmgReduce: 0, dmgTakenMul: 1, critDmg: 0.45 },
        skills: def.skills.map((s) => ({ ...s, curCd: 0 })),
        passive: null,
        atb: Math.round(120 + i * 55),
        statuses: {},
        alive: true,
        actionCount: 0,
        liveState: isDummy ? '計測待機' : '待機中',
        stateTimer: 0,
        flashTimer: 0,
        lungeTimer: 0,
        breakMax: def.breakMax || 0,
        breakVal: def.breakMax || 0,
        phaseThresholds: def.phaseThresholds ? [...def.phaseThresholds] : [],
        phasesTriggered: 0,
        ccImmunityStack: 0
      };
    });

    this.activeBoss = this.enemies.find((e) => e.isBoss) || null;
    this.reactionQueue = [];
    this.actionLock = 0.08;
    this._pushLog('[波]', `WAVE${idx + 1}`, '接敵開始', `敵${this.enemies.length}体`);

    // WAVE開始時効果（味方）
    for (const u of this.allies) {
      if (!u.alive) continue;
      u.guardUsed = 0;
      if (u.uniqueAbility?.waveRegen) {
        this._addStatus(u, 'regen', 3.5);
      }
      if (u.passive?.trigger === 'onWaveStart') {
        // アリア：敵先頭強化解除＆味方CD-1
        for (const a of this.allies) {
          if (!a.alive) continue;
          for (const sk of a.skills) sk.curCd = Math.max(0, sk.curCd - 1);
        }
        const firstE = this.enemies[0];
        if (firstE) {
          for (const k of Object.keys(firstE.statuses)) {
            if (STATUS_DEFS[k]?.type === 'buff') { delete firstE.statuses[k]; break; }
          }
        }
        this._setLiveState(u, '共鳴発動', 1.1);
        this._pushLog('[固有]', u.name, '共鳴演奏', '味方CD-1');
      }
    }

    // ノクス固有：敵初期ATB削減
    const hasNox = this.allies.some((a) => a.alive && a.uniqueAbility?.enemyAtbCut);
    if (hasNox) {
      for (const e of this.enemies) e.atb = Math.max(0, e.atb - 100);
    }
  }

  _applyBattleStartEffects() {
    // ソラナ愛用品：味方全体開始ATB+18%
    if (this.allies.some((a) => a.defId === 'solana' && a.keepsakeActive)) {
      for (const a of this.allies) a.atb = Math.min(950, a.atb + 180);
    }
    // クロウ固有パッシブ：開始時先制奇襲（同時攻撃を防ぐため逐次キューへ登録）
    for (const u of this.allies) {
      if (u.alive && u.passive?.trigger === 'onFirstStrike') {
        this.reactionQueue.push({ type: 'firstStrike', actor: u });
      }
    }
  }

  _setLiveState(unit, text, duration = 0.65) {
    unit.liveState = text;
    unit.stateTimer = duration;
  }

  _refreshLiveState(unit) {
    if (!unit.alive) { unit.liveState = '撃破'; return; }
    if (unit.stateTimer > 0) return;
    if (unit.statuses.broken) { unit.liveState = '崩壊中'; return; }
    if (unit.statuses.freeze) { unit.liveState = '凍結中'; return; }
    if (unit.statuses.stun) { unit.liveState = '気絶中'; return; }
    if (unit.statuses.silence) { unit.liveState = '沈黙中'; return; }
    if (unit.awakened) { unit.liveState = '竜血覚醒'; return; }
    if (unit.statuses.taunt) { unit.liveState = '挑発中'; return; }
    if (unit.statuses.counter) { unit.liveState = '反撃構え'; return; }
    if (unit.ironStance) { unit.liveState = '防御態勢'; return; }
    if (unit.atb >= 800) { unit.liveState = '行動準備'; return; }
    unit.liveState = unit.isDummy ? '計測中' : '待機中';
  }

  _addStatus(target, statusId, dur) {
    if (!target.alive || !STATUS_DEFS[statusId]) return false;
    const prev = target.statuses[statusId] || 0;
    target.statuses[statusId] = Math.max(prev, dur);
    return true;
  }

  _tryInflictStatus(caster, target, statusId, baseChance, dur) {
    if (!target.alive) return false;
    const def = STATUS_DEFS[statusId];
    if (!def) return false;
    if (def.type === 'buff') {
      return this._addStatus(target, statusId, dur);
    }
    const acc = caster.mod?.accBonus || 0;
    let res = target.mod?.resBonus || 0;
    if (target.defId === 'agist' && target.keepsakeActive && target.shield > 0) res += 0.50;
    if (def.type === 'cc' && target.isBoss) {
      // ボスはCC蓄積耐性あり（代わりにブレイク値を大きく削る！）
      this._damageBreak(caster, target, 24);
      res += 0.35 + target.ccImmunityStack * 0.25;
    }
    const chance = clamp(baseChance + acc - res, 0.08, 0.96);
    if (Math.random() <= chance) {
      this._addStatus(target, statusId, dur);
      if (def.type === 'cc') {
        if (target.isBoss) target.ccImmunityStack += 1;
        if (caster.side === 'ally' && this.dpsMap[caster.uid]) {
          this.dpsMap[caster.uid].ccCount += 1;
        }
        sfx.play('cc');
        // フェンリパッシブ：味方が凍結・気絶付与時に追撃
        if (caster.side === 'ally' && (statusId === 'freeze' || statusId === 'stun')) {
          this._triggerFenriFollowup(target);
        }
      }
      return true;
    }
    return false;
  }

  _triggerFenriFollowup(target) {
    if (!target.alive) return;
    for (const a of this.allies) {
      if (a.alive && a.passive?.trigger === 'onEnemyCC') {
        this.reactionQueue.push({
          type: 'followup',
          actor: a,
          target,
          mul: a.keepsakeActive ? 1.40 : 1.10,
          statKey: 'atk',
          skillName: '白狼追撃',
          liveState: '白狼追撃'
        });
      }
    }
  }

  _damageBreak(attacker, target, amount) {
    if (!target.isBoss || !target.alive || target.statuses.broken || target.breakMax <= 0) return;
    const mult = 1 + (attacker.mod?.breakBonus || 0);
    target.breakVal = Math.max(0, target.breakVal - amount * mult);
    if (target.breakVal <= 0) {
      target.statuses.broken = 2.6;
      target.atb = Math.max(0, target.atb - 400);
      this._setLiveState(target, '崩壊!', 2.6);
      this._pushLog('[破]', target.name, 'ブレイク', '2.6秒崩壊!');
      this._emitFx({ type: 'break', targetUid: target.uid });
      sfx.play('break');
    }
  }

  _pickLowestHpAlly() {
    const alive = this.allies.filter((u) => u.alive);
    alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    return alive[0] || null;
  }

  _pickLowestHpEnemy() {
    const alive = this.enemies.filter((u) => u.alive);
    alive.sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
    return alive[0] || null;
  }

  _selectTargets(caster, scope, preferLowest = false) {
    const foes = (caster.side === 'ally' ? this.enemies : this.allies).filter((u) => u.alive);
    const friends = (caster.side === 'ally' ? this.allies : this.enemies).filter((u) => u.alive);
    if (scope === 'self') return [caster];
    if (scope === 'ally_all') return friends;
    if (scope === 'ally_single') {
      const sorted = [...friends].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp));
      return sorted.slice(0, 1);
    }
    if (scope === 'ally_row') {
      const front = friends.filter((f) => f.row === 0);
      return front.length > 0 ? front : friends.slice(0, 3);
    }
    if (foes.length === 0) return [];
    if (scope === 'all') return foes;

    // 挑発持ち優先
    const taunter = foes.find((f) => f.statuses.taunt);
    if (scope === 'single') {
      if (taunter && !preferLowest) return [taunter];
      if (preferLowest) {
        return [[...foes].sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0]];
      }
      const front = foes.filter((f) => f.row === 0);
      const pool = front.length > 0 ? front : foes;
      return [pool[0]];
    }
    if (scope === 'row') {
      const front = foes.filter((f) => f.row === 0);
      return front.length > 0 ? front : foes;
    }
    if (scope === 'area') {
      return foes.slice(0, 3);
    }
    return [foes[0]];
  }

  _dealDamage(attacker, target, mul, statKey, skillName, opts = {}) {
    if (!target.alive) return 0;

    // ガルド自動迎撃パッシブ（味方HP50%未満への単体攻撃を肩代わり）
    if (target.side === 'ally' && opts.isSingle && (target.hp / target.maxHp) < 0.50 && opts.canTriggerPassive !== false) {
      const guard = this.allies.find((a) =>
        a.alive && a.uid !== target.uid && a.passive?.trigger === 'onAllyLowHit' &&
        a.guardUsed < (a.keepsakeActive ? 3 : 2)
      );
      if (guard) {
        guard.guardUsed += 1;
        this._setLiveState(guard, '迎撃守護', 0.85);
        this._pushLog('[護]', guard.name, '自動迎撃', target.name);
        target = guard;
        // 反撃は同時攻撃を避けるため逐次キューへ登録
        if (attacker.alive) {
          this.reactionQueue.push({
            type: 'counter',
            actor: guard,
            target: attacker,
            mul: 1.30,
            statKey: 'def',
            skillName: '迎撃反撃',
            liveState: '迎撃反撃'
          });
        }
      }
    }

    // 暗闇によるミス判定（25%）
    if (attacker.statuses.blind && Math.random() < 0.25) {
      this._emitFx({ type: 'float', targetUid: target.uid, text: 'MISS', color: '#9ba3b0' });
      return 0;
    }

    let atkStat = statKey === 'def' ? attacker.def : attacker.atk;
    if (attacker.statuses.atkUp) atkStat *= 1.24;
    if (attacker.statuses.atkDown) atkStat *= 0.80;
    if (attacker.critAtkStacks) atkStat *= (1 + attacker.critAtkStacks * 0.06);
    if (attacker.critCombo) atkStat *= (1 + attacker.critCombo * 0.08);
    if (attacker.mod?.earlyRush && this.elapsed <= 8) atkStat *= 1.25;
    if (attacker.mod?.openingAtk && this.elapsed <= 10) atkStat *= (1 + attacker.mod.openingAtk);

    let defStat = target.def;
    if (target.statuses.defUp) defStat *= 1.24;
    if (target.statuses.defDown) defStat *= 0.72;
    const pen = clamp((attacker.mod?.penBonus || 0) + (opts.penExtra || 0), 0, 0.75);
    defStat *= (1 - pen);

    const effectiveMul = mul + (attacker.mod?.skillMulAdd || 0);
    const ratio = atkStat / (atkStat + defStat * 0.85);
    let dmg = atkStat * effectiveMul * ratio * 1.42;

    // 属性相性
    let elemMul = getElementMultiplier(attacker.element, target.element);
    if (attacker.mod?.allAdvantage) elemMul += attacker.mod.allAdvantage;
    dmg *= elemMul;

    // 各種ダメ補正
    let amp = 1 + (attacker.mod?.allDmg || 0);
    const elKey = `${attacker.element}Dmg`;
    if (attacker.mod?.[elKey]) amp += attacker.mod[elKey];
    if (target.isBoss && attacker.mod?.bossDmg) amp += attacker.mod.bossDmg;
    if (attacker.awakened) amp += 0.35;
    if (attacker.killAmp > 0) { amp += attacker.killAmp; attacker.killAmp = 0; }
    if (attacker.mod?.executeDmg && (target.hp / target.maxHp) < 0.45) amp += attacker.mod.executeDmg;
    if (target.statuses.broken) amp *= (1.50 + (attacker.mod?.brokenAmp || 0));

    // 弱体数スケーリング（カイン・リリス・レヴィア愛用品）
    if (attacker.side === 'ally') {
      const debuffCount = Object.keys(target.statuses).filter((k) => STATUS_DEFS[k]?.type !== 'buff').length;
      if (debuffCount > 0) {
        if (this.allies.some((a) => a.alive && a.passive?.trigger === 'onDebuffScale')) {
          amp += Math.min(0.45, debuffCount * 0.09);
        }
        if (this.allies.some((a) => a.alive && a.uniqueAbility?.debuffedAmp)) {
          amp += 0.08;
        }
      }
      if (target.statuses.freeze && this.allies.some((a) => a.alive && a.defId === 'levia' && a.keepsakeActive)) {
        amp += 0.18;
      }
    }
    if (opts.bonusOnStatus && target.statuses[opts.bonusOnStatus]) {
      amp *= (opts.bonusMul || 1.3);
    }

    dmg *= amp;

    // 会心判定
    let critRate = attacker.crit + (attacker.statuses.critUp ? 20 : 0);
    if (attacker.uniqueAbility?.burnCrit && target.statuses.burn) critRate += attacker.uniqueAbility.burnCrit;
    if (attacker.mod?.highHpCrit && (attacker.hp / attacker.maxHp) >= 0.80) critRate += 35;
    const isCrit = Math.random() * 100 < clamp(critRate, 0, 100);
    if (isCrit) {
      let cDmg = 1.50 + (attacker.mod?.critDmg || 0) + (attacker.solanaCritStacks || 0) * 0.12;
      if (attacker.mod?.highHpCrit && (attacker.hp / attacker.maxHp) >= 0.80) cDmg += 0.25;
      dmg *= cDmg;
      if (attacker.uniqueAbility?.critAtkStack) {
        attacker.critAtkStacks = Math.min(3, attacker.critAtkStacks + 1);
      }
      if (attacker.passive?.trigger === 'onCritCombo') {
        attacker.critCombo = Math.min(5, attacker.critCombo + 1);
      }
    }

    // 燃焼起爆（ヒバナ）
    if (opts.detonateBurn && target.statuses.burn) {
      dmg += attacker.atk * 1.15;
      delete target.statuses.burn;
    }

    // 被ダメ軽減＆不屈＆防御態勢
    let takenMul = (1 - clamp(target.mod?.dmgReduce || 0, 0, 0.55)) * (target.mod?.dmgTakenMul || 1);
    if (target.ironStance) takenMul *= 0.70;
    if (target.mod?.lowHpFortress && (target.hp / target.maxHp) <= 0.40) takenMul *= 0.70;
    dmg *= takenMul;

    // ドレイク蓄積ダメ加算
    if (opts.extraFlat) dmg += opts.extraFlat;

    // 乱数±5%＆最低保証
    dmg *= (0.95 + Math.random() * 0.10);
    const finalDmg = Math.max(Math.round(atkStat * 0.08), Math.round(dmg));

    // 障壁吸収→HP減少
    let rem = finalDmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, rem);
      target.shield -= absorbed;
      rem -= absorbed;
    }
    if (!target.isDummy) {
      target.hp = Math.max(0, target.hp - rem);
    }
    target.flashTimer = 0.18;
    if (target.passive?.trigger === 'onParityTurn') {
      target.storedDmg = Math.min(target.maxHp * 0.8, target.storedDmg + finalDmg * 0.45);
    }

    // バルク被弾燃焼＆反撃
    if (target.alive && target.uniqueAbility?.thornBurn && Math.random() < target.uniqueAbility.thornBurn) {
      this._addStatus(attacker, 'burn', 3.5);
    }
    if (target.alive && target.statuses.counter && attacker.alive && opts.canTriggerPassive !== false) {
      const cmul = target.keepsakeActive ? 1.15 : 0.80;
      this.reactionQueue.push({
        type: 'counter',
        actor: target,
        target: attacker,
        mul: cmul,
        statKey: 'def',
        skillName: '反撃',
        liveState: '反撃発動'
      });
    }

    // HP吸収
    const ls = (attacker.mod?.lifeSteal || 0) + (opts.lifeSteal || 0);
    if (ls > 0 && attacker.alive) {
      this._healUnit(attacker, attacker, Math.round(finalDmg * ls), false);
    }

    // ボスブレイク削り（有利属性で大きく削る）
    if (target.isBoss) {
      this._damageBreak(attacker, target, elemMul > 1.05 ? 18 : 9);
      this._checkBossPhases(target);
    }

    // 竜血覚醒チェック（レイヴン）
    if (target.alive && target.passive?.trigger === 'onHpThreshold' && !target.awakened) {
      const th = target.keepsakeActive ? 0.75 : 0.60;
      if ((target.hp / target.maxHp) < th) {
        target.awakened = true;
        this._setLiveState(target, '竜血覚醒!', 1.2);
        this._pushLog('[覚]', target.name, '竜血覚醒', '全体化+35%');
      }
    }

    // DPSメーター集計
    if (attacker.side === 'ally' && this.dpsMap[attacker.uid]) {
      const m = this.dpsMap[attacker.uid];
      m.damage += finalDmg;
      m.skillDamage[skillName] = (m.skillDamage[skillName] || 0) + finalDmg;
    }
    if (target.side === 'ally' && this.dpsMap[target.uid]) {
      this.dpsMap[target.uid].taken += finalDmg;
    }

    // 演出・SE
    const isWeak = elemMul >= 1.20;
    this._emitFx({
      type: 'hit',
      attackerUid: attacker.uid,
      targetUid: target.uid,
      element: attacker.element,
      dmg: finalDmg,
      isCrit,
      isWeak
    });
    sfx.play(isCrit ? 'crit' : isWeak ? 'weak' : 'hit');

    // 撃破判定
    if (!target.isDummy && target.hp <= 0) {
      target.alive = false;
      target.liveState = '撃破';
      target.statuses = {};
      sfx.play('ko');
      this._emitFx({ type: 'ko', targetUid: target.uid, element: target.element });
      if (attacker.side === 'ally' && this.dpsMap[attacker.uid]) {
        this.dpsMap[attacker.uid].kills += 1;
      }
      // ハヤテパッシブ：撃破時ATB+65%＆次技+30%
      if (attacker.alive && attacker.passive?.trigger === 'onKill') {
        attacker.atb = Math.min(BATTLE_CONFIG.ATB_MAX, attacker.atb + 650);
        attacker.killAmp = 0.30;
        if (attacker.keepsakeActive) this._healUnit(attacker, attacker, Math.round(attacker.maxHp * 0.12), false);
        this._setLiveState(attacker, '連撃残心', 0.9);
      }
    }

    return finalDmg;
  }

  _checkBossPhases(boss) {
    if (!boss.alive || !boss.phaseThresholds?.length) return;
    const hpRatio = boss.hp / boss.maxHp;
    while (boss.phasesTriggered < boss.phaseThresholds.length && hpRatio <= boss.phaseThresholds[boss.phasesTriggered]) {
      boss.phasesTriggered += 1;
      boss.atb = Math.min(BATTLE_CONFIG.ATB_MAX, boss.atb + 260);
      this._addStatus(boss, 'atkUp', 5);
      this._setLiveState(boss, `第${boss.phasesTriggered + 1}形態`, 1.3);
      this._pushLog('[狂]', boss.name, `第${boss.phasesTriggered + 1}形態`, '攻↑+ATB');
      this._emitFx({ type: 'phase', targetUid: boss.uid, element: boss.element });
    }
  }

  _healUnit(healer, target, rawAmount, playFx = true) {
    if (!target.alive || rawAmount <= 0) return 0;
    const mult = 1 + (healer.mod?.healBonus || 0);
    const amount = Math.round(rawAmount * mult);
    const missing = target.maxHp - target.hp;
    const actual = Math.min(missing, amount);
    target.hp += actual;
    // セラフィ過剰回復→障壁
    if (amount > actual && healer.uniqueAbility?.overhealShield) {
      target.shield += Math.round((amount - actual) * healer.uniqueAbility.overhealShield);
    }
    if (healer.side === 'ally' && this.dpsMap[healer.uid]) {
      this.dpsMap[healer.uid].healing += actual;
    }
    if (playFx && actual > 0) {
      this._emitFx({ type: 'heal', targetUid: target.uid, val: actual });
    }
    return actual;
  }

  _chooseSkill(unit) {
    // 沈黙中は技1のみ使用可能
    if (unit.statuses.silence) return unit.skills[0];
    // クールダウン完了している最も強力な技（3 > 2 > 1）を優先
    for (let i = unit.skills.length - 1; i >= 0; i--) {
      if (unit.skills[i].curCd <= 0) return unit.skills[i];
    }
    return unit.skills[0];
  }

  _executeTurn(unit) {
    if (!unit.alive) return;
    unit.atb = 0;

    // 凍結・気絶・崩壊は行動スキップ
    if (unit.statuses.broken || unit.statuses.freeze || unit.statuses.stun) {
      this._setLiveState(unit, unit.statuses.broken ? '崩壊不能' : unit.statuses.freeze ? '凍結不能' : '気絶不能', 0.6);
      return;
    }

    unit.actionCount += 1;
    if (unit.side === 'ally' && this.dpsMap[unit.uid]) {
      this.dpsMap[unit.uid].actions += 1;
    }

    // 行動開始時CD1減算
    for (const sk of unit.skills) {
      if (sk.curCd > 0) sk.curCd -= 1;
    }

    const skill = this._chooseSkill(unit);
    if (skill.cd > 0) skill.curCd = skill.cd;
    this._clearAllLunges();
    unit.lungeTimer = 0.14;

    // パッシブによる範囲拡張
    let scope = skill.scope;
    if (unit.defId === 'raven' && unit.awakened && skill.id === 'ra2') scope = 'all';
    if (unit.defId === 'asuka' && unit.critCombo >= 3 && skill.id === 'as1') scope = 'row';

    // ドレイク奇偶パッシブ
    let extraFlat = 0;
    if (unit.passive?.trigger === 'onParityTurn') {
      if (unit.actionCount % 2 === 1) {
        unit.ironStance = true;
      } else {
        unit.ironStance = false;
        extraFlat = Math.round(unit.storedDmg);
        unit.storedDmg = 0;
      }
    }

    const targets = this._selectTargets(unit, scope, Boolean(skill.targetLowestHp));
    const elTag = `[${ELEMENT_MAP[unit.element]?.short || '無'}]`;
    const tierLabel = skill.tier ? `技${skill.tier}発動` : '攻撃実行';

    if (skill.healMul) {
      this._setLiveState(unit, '回復詠唱', 0.75);
      let totalHeal = 0;
      for (const t of targets) {
        totalHeal += this._healUnit(unit, t, unit.atk * skill.healMul, true);
        if (skill.shieldMul) t.shield += Math.round(unit.atk * skill.shieldMul);
        if (skill.cleanse) {
          let removed = 0;
          for (const k of Object.keys(t.statuses)) {
            if (STATUS_DEFS[k]?.type !== 'buff' && removed < skill.cleanse) {
              delete t.statuses[k];
              removed += 1;
            }
          }
        }
        if (skill.effect) this._tryInflictStatus(unit, t, skill.effect.status, skill.effect.chance, skill.effect.dur);
      }
      // ユグド蘇生
      if (skill.revive && unit.side === 'ally') {
        const fallen = this.allies.find((a) => !a.alive);
        if (fallen) {
          fallen.alive = true;
          fallen.hp = Math.round(fallen.maxHp * skill.revive);
          if (unit.keepsakeActive) { fallen.shield += Math.round(fallen.maxHp * 0.25); fallen.atb += 300; }
          this._setLiveState(fallen, '蘇生!', 1.0);
          this._pushLog('[蘇]', unit.name, skill.name, `${fallen.name}復活`);
        }
      }
      sfx.play('heal');
      this._pushLog(elTag, unit.name, skill.name, targets.length > 1 ? `味方${targets.length}体` : (targets[0]?.name || '味方'), `+${formatNum(totalHeal)}`);
    } else if (skill.buffMul || (skill.shieldMul && !skill.mul)) {
      this._setLiveState(unit, '支援展開', 0.75);
      const baseStat = skill.stat === 'def' ? unit.def : unit.atk;
      for (const t of targets) {
        if (skill.shieldMul) t.shield += Math.round(baseStat * skill.shieldMul);
        if (skill.effect) this._tryInflictStatus(unit, t, skill.effect.status, skill.effect.chance, skill.effect.dur);
        if (skill.secondStatus) this._addStatus(t, skill.secondStatus, 5);
        if (skill.atbPush) t.atb = Math.min(BATTLE_CONFIG.ATB_MAX, t.atb + skill.atbPush + (unit.defId === 'sylph' && unit.keepsakeActive ? 80 : 0));
      }
      if (unit.defId === 'alma' && skill.id === 'al3' && unit.keepsakeActive) {
        for (const a of this.allies) if (a.alive) this._healUnit(unit, a, a.maxHp * 0.15, false);
      }
      if (unit.defId === 'leon' && skill.id === 'ln2' && unit.keepsakeActive) {
        for (const k of Object.keys(unit.statuses)) if (STATUS_DEFS[k]?.type !== 'buff') delete unit.statuses[k];
      }
      sfx.play('buff');
      this._emitFx({ type: 'buff', targetUid: unit.uid, element: unit.element });
      this._pushLog(elTag, unit.name, skill.name, targets.length > 1 ? `味方${targets.length}体` : unit.name, '強化');
    } else {
      // 攻撃スキル
      this._setLiveState(unit, tierLabel, 0.7);
      let sumDmg = 0;
      let mul = skill.mul || 1.0;
      if (unit.defId === 'ignis' && skill.id === 'ig3' && unit.keepsakeActive) mul += 0.25;
      if (unit.defId === 'valka' && skill.id === 'va3' && unit.keepsakeActive && targets.length === 1 && targets[0].isBoss) mul *= 1.35;

      for (const t of targets) {
        if (!t.alive) continue;
        const d = this._dealDamage(unit, t, mul, skill.stat || 'atk', skill.name, {
          isSingle: targets.length === 1,
          penExtra: skill.penExtra || 0,
          bonusOnStatus: skill.bonusOnStatus,
          bonusMul: skill.bonusMul,
          detonateBurn: skill.detonateBurn,
          lifeSteal: (skill.lifeSteal || 0) + (unit.defId === 'gilgas' && skill.id === 'gi3' && unit.keepsakeActive ? 0.20 : 0),
          extraFlat
        });
        sumDmg += d;
        extraFlat = 0;
        if (t.alive && skill.effect) {
          const chBonus = (unit.defId === 'kagura' && skill.id === 'k2' && unit.keepsakeActive) ? 0.25 :
            (unit.defId === 'nox' && skill.id === 'no3' && unit.keepsakeActive) ? 0.18 : 0;
          this._tryInflictStatus(unit, t, skill.effect.status, skill.effect.chance + chBonus, skill.effect.dur);
          if (skill.secondStatus) this._tryInflictStatus(unit, t, skill.secondStatus, 0.85, 5);
        }
        if (t.alive && skill.atbCut) t.atb = Math.max(0, t.atb - skill.atbCut);
        if (t.alive && skill.stripBuff) {
          for (const k of Object.keys(t.statuses)) {
            if (STATUS_DEFS[k]?.type === 'buff') { delete t.statuses[k]; break; }
          }
        }
      }
      if (skill.healLowest) {
        const low = this._pickLowestHpAlly();
        if (low) this._healUnit(unit, low, low.maxHp * skill.healLowest, true);
      }
      if (skill.selfHeal && unit.alive) this._healUnit(unit, unit, unit.maxHp * skill.selfHeal, true);
      if (skill.shieldSelf && unit.alive) unit.shield += Math.round(unit.def * skill.shieldSelf);
      if (skill.selfBuff && skill.effect && unit.alive) this._addStatus(unit, skill.effect.status, skill.effect.dur);

      const tLabel = targets.length > 1 ? `${targets.length}体` : shortName(targets[0]?.name || '敵', 5);
      this._pushLog(elTag, unit.name, skill.name, tLabel, formatNum(sumDmg));
    }

    // 行動後パッシブ・セット効果
    if (unit.side === 'ally' && unit.alive) {
      if (unit.mod?.selfHealPct) {
        const pct = unit.defId === 'bolt' && unit.keepsakeActive ? 0.08 : unit.mod.selfHealPct;
        this._healUnit(unit, unit, unit.maxHp * pct, false);
      }
      if (unit.mod?.actHealPct) {
        const low = this._pickLowestHpAlly();
        if (low) this._healUnit(unit, low, low.maxHp * unit.mod.actHealPct, false);
      }
      if (unit.mod?.lowHpFortress && (unit.hp / unit.maxHp) <= 0.40) {
        this._healUnit(unit, unit, unit.maxHp * 0.12, false);
      }
      // レヴィア2行動ごと氷河波動
      if (unit.passive?.trigger === 'onTurnCycle' && unit.actionCount % 2 === 0) {
        for (const e of this.enemies) {
          if (!e.alive) continue;
          e.atb = Math.max(0, e.atb - 150);
          if (e.isBoss) this._damageBreak(unit, e, 22);
        }
        this._setLiveState(unit, '氷河領域', 0.95);
        this._pushLog('[固有]', unit.name, '氷河波動', '敵ATB減');
      }
      // ソラナ：味方が技3発動時に全体強化
      if (skill.tier === 3) {
        const sol = this.allies.find((a) => a.alive && a.passive?.trigger === 'onAllySkill3');
        if (sol) {
          for (const a of this.allies) {
            if (!a.alive) continue;
            a.solanaCritStacks = Math.min(4, a.solanaCritStacks + 1);
            this._healUnit(sol, a, a.maxHp * 0.05, false);
          }
          this._setLiveState(sol, '星辰導き', 0.85);
        }
      }
    }
  }

  _executePetSkill() {
    if (!this.petDef) return;
    const sk = this.petDef.skill;
    const aliveAllies = this.allies.filter((a) => a.alive);
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    if (aliveAllies.length === 0 || aliveEnemies.length === 0) return;

    const avgAtk = aliveAllies.reduce((s, a) => s + a.atk, 0) / aliveAllies.length;
    const pseudoPet = {
      uid: 'pet', side: 'ally', name: this.petDef.name, element: this.petDef.element,
      atk: avgAtk, def: avgAtk, crit: 12, mod: { accBonus: 0.15, critDmg: 0.4, healBonus: 0 }, statuses: {}, alive: true
    };

    if (sk.mul) {
      const targets = sk.scope === 'all' ? aliveEnemies : sk.scope === 'row' ? aliveEnemies.slice(0, 3) : sk.scope === 'area' ? aliveEnemies.slice(0, 3) : [this._pickLowestHpEnemy() || aliveEnemies[0]];
      let total = 0;
      for (const t of targets) {
        total += this._dealDamage(pseudoPet, t, sk.mul, 'atk', sk.name, { canTriggerPassive: false });
        if (t.alive && sk.effect) this._tryInflictStatus(pseudoPet, t, sk.effect.status, sk.effect.chance, sk.effect.dur);
        if (t.alive && sk.atbCut) t.atb = Math.max(0, t.atb - sk.atbCut);
      }
      this._pushLog('[寵]', this.petDef.name, sk.name, `${targets.length}体`, formatNum(total));
    }
    if (sk.healPct) {
      for (const a of aliveAllies) this._healUnit(pseudoPet, a, a.maxHp * sk.healPct, true);
      sfx.play('heal');
      if (!sk.mul) this._pushLog('[寵]', this.petDef.name, sk.name, '味方全体', '回復');
    }
    if (sk.shieldPct) {
      for (const a of aliveAllies) a.shield += Math.round(a.maxHp * sk.shieldPct);
      sfx.play('buff');
      this._pushLog('[寵]', this.petDef.name, sk.name, '味方全体', '障壁');
    }
    if (sk.atbPush) {
      for (const a of aliveAllies) a.atb = Math.min(BATTLE_CONFIG.ATB_MAX, a.atb + sk.atbPush);
      sfx.play('buff');
      if (!sk.mul && !sk.shieldPct) this._pushLog('[寵]', this.petDef.name, sk.name, '味方全体', '加速');
    }
    if (sk.effect && sk.scope === 'ally_all') {
      for (const a of aliveAllies) this._addStatus(a, sk.effect.status, sk.effect.dur);
    }
    this._emitFx({ type: 'pet', element: this.petDef.element });
  }

  _executeNextReaction() {
    while (this.reactionQueue.length > 0) {
      const rx = this.reactionQueue.shift();
      if (!rx || !rx.actor || !rx.actor.alive) continue;
      if (rx.type === 'firstStrike') {
        const target = this._pickLowestHpEnemy() || this.enemies.find((e) => e.alive);
        if (!target) continue;
        this._clearAllLunges();
        rx.actor.lungeTimer = 0.14;
        this._addStatus(rx.actor, 'critUp', 4.5);
        const dmg = this._dealDamage(rx.actor, target, 1.35, 'atk', '鴉の死角', { canTriggerPassive: false });
        this._setLiveState(rx.actor, '奇襲発動', 1.0);
        this._pushLog('[奇]', rx.actor.name, '鴉の死角', shortName(target.name, 5), formatNum(dmg));
        return true;
      }
      if (!rx.target || !rx.target.alive) continue;
      this._clearAllLunges();
      rx.actor.lungeTimer = 0.13;
      this._setLiveState(rx.actor, rx.liveState || '追撃発動', 0.8);
      const dmg = this._dealDamage(rx.actor, rx.target, rx.mul, rx.statKey || 'atk', rx.skillName, { canTriggerPassive: false });
      this._pushLog('[追]', rx.actor.name, rx.skillName, shortName(rx.target.name, 5), formatNum(dmg));
      return true;
    }
    return false;
  }

  _tickStatuses(unit, dt, realDt) {
    if (!unit.alive) return;
    if (unit.stateTimer > 0) unit.stateTimer = Math.max(0, unit.stateTimer - dt);
    if (unit.flashTimer > 0) unit.flashTimer = Math.max(0, unit.flashTimer - realDt);
    if (unit.lungeTimer > 0) unit.lungeTimer = Math.max(0, unit.lungeTimer - realDt);

    for (const [k, rem] of Object.entries(unit.statuses)) {
      const next = rem - dt;
      // DoT / 再生の1秒刻みティック
      if (Math.floor(rem) !== Math.floor(Math.max(0, next))) {
        if (k === 'burn' && !unit.isDummy) {
          const d = Math.max(15, Math.round(unit.maxHp * (unit.isBoss ? 0.014 : 0.035)));
          unit.hp = Math.max(1, unit.hp - d);
          this._emitFx({ type: 'float', targetUid: unit.uid, text: `-${formatNum(d)}`, color: '#ff6442' });
        } else if (k === 'poison' && !unit.isDummy) {
          const d = Math.max(15, Math.round(unit.maxHp * (unit.isBoss ? 0.016 : 0.040)));
          unit.hp = Math.max(1, unit.hp - d);
          this._emitFx({ type: 'float', targetUid: unit.uid, text: `-${formatNum(d)}`, color: '#8dc94d' });
        } else if (k === 'regen') {
          const h = Math.round(unit.maxHp * 0.045);
          unit.hp = Math.min(unit.maxHp, unit.hp + h);
          this._emitFx({ type: 'float', targetUid: unit.uid, text: `+${formatNum(h)}`, color: '#5bd47a' });
        }
      }
      if (next <= 0) {
        delete unit.statuses[k];
        if (k === 'broken' && unit.isBoss) {
          unit.breakVal = unit.breakMax;
        }
      } else {
        unit.statuses[k] = next;
      }
    }
    this._refreshLiveState(unit);
  }

  step(rawDt) {
    if (this.finished) return;
    const realDt = Math.min(rawDt, BATTLE_CONFIG.MAX_DT);
    const dt = realDt * this.speed;
    this.elapsed += dt;
    if (this.actionLock > 0) {
      this.actionLock = Math.max(0, this.actionLock - realDt);
    }

    // 木人30秒制限
    if (this.isDummy && this.elapsed >= BATTLE_CONFIG.DUMMY_BATTLE_SEC) {
      this._finish('victory');
      return;
    }
    if (this.elapsed >= BATTLE_CONFIG.MAX_BATTLE_SEC) {
      this._finish('defeat');
      return;
    }

    if (this.waveTransition > 0) {
      this.waveTransition = Math.max(0, this.waveTransition - dt);
      if (this.waveTransition === 0) {
        this._spawnWave(this.waveIndex + 1);
      }
      return;
    }

    // 状態タイマー更新（踏み込み・ヒット発光は実時間でキレよく制御）
    for (const u of this.allies) this._tickStatuses(u, dt, realDt);
    for (const u of this.enemies) this._tickStatuses(u, dt, realDt);

    // ペットスキルゲージ蓄積
    if (this.petDef) {
      this.petTimer += dt;
    }

    // ATB蓄積（排他待機中もオーバーフロー保持しテンポと行動順精度を完全維持）
    const allUnits = [...this.allies, ...this.enemies].filter((u) => u.alive);
    for (const u of allUnits) {
      if (u.statuses.broken || u.statuses.freeze || u.statuses.stun) continue;
      let spd = u.spd;
      if (u.statuses.spdUp) spd *= 1.24;
      if (u.critCombo) spd *= (1 + u.critCombo * 0.08);
      if (u.mod?.earlyRush && this.elapsed <= 8) spd *= 1.35;
      const rate = BATTLE_CONFIG.ATB_BASE_RATE + Math.min(spd, BATTLE_CONFIG.ATB_SPD_CAP) * BATTLE_CONFIG.ATB_SPD_SCALE;
      u.atb += rate * dt;
    }

    // 同時攻撃防止：actionLock解除時のみ、1フレーム最大1行動（リアクション→ペット→ATB最上位1体）を排他実行
    if (this.actionLock > 0) return;

    if (this.reactionQueue.length > 0 && this._executeNextReaction()) {
      this.actionLock = BATTLE_CONFIG.REACTION_LOCK_SEC;
      this._checkEndOrNextWave();
      return;
    }

    if (this.petDef && this.petTimer >= this.petDef.skill.interval) {
      this.petTimer = 0;
      this._clearAllLunges();
      this._executePetSkill();
      this.actionLock = BATTLE_CONFIG.ACTION_LOCK_SEC;
      this._checkEndOrNextWave();
      return;
    }

    const ready = allUnits.filter((u) => u.alive && u.atb >= BATTLE_CONFIG.ATB_MAX);
    if (ready.length > 0) {
      ready.sort((a, b) => (b.atb - a.atb) || (b.spd - a.spd));
      this._executeTurn(ready[0]);
      this.actionLock = BATTLE_CONFIG.ACTION_LOCK_SEC;
      this._checkEndOrNextWave();
    }
  }

  _checkEndOrNextWave() {
    const alliesAlive = this.allies.some((a) => a.alive);
    if (!alliesAlive) {
      this._finish('defeat');
      return true;
    }
    if (!this.isDummy) {
      const enemiesAlive = this.enemies.some((e) => e.alive);
      if (!enemiesAlive) {
        if (this.waveIndex + 1 < this.totalWaves) {
          this.waveTransition = BATTLE_CONFIG.WAVE_TRANSITION_SEC;
          this._pushLog('[進]', `WAVE${this.waveIndex + 1}`, '突破完了', '次波へ進軍');
          return true;
        }
        this._finish('victory');
        return true;
      }
    }
    return false;
  }

  retreat() {
    if (this.finished) return;
    this._finish('retreat');
  }

  _finish(outcome) {
    this.finished = true;
    this.outcome = outcome;
    if (this.isDummy) {
      this.state.progress.dummyRuns = (this.state.progress.dummyRuns || 0) + 1;
      sfx.play(outcome === 'victory' ? 'victory' : 'switch');
      return;
    }
    this.state.progress.totalBattles += 1;
    if (outcome === 'victory') {
      this.state.progress.totalWins += 1;
      for (const a of this.allies) {
        if (this.state.roster[a.defId]) this.state.roster[a.defId].battles += 1;
      }
      sfx.play('victory');
    } else {
      sfx.play('defeat');
    }
  }

  getDpsReport() {
    const sec = Math.max(0.5, this.elapsed);
    const list = Object.values(this.dpsMap).map((m) => ({
      ...m,
      dps: m.damage / sec
    }));
    const totalDamage = list.reduce((s, m) => s + m.damage, 0);
    const totalHeal = list.reduce((s, m) => s + m.healing, 0);
    list.sort((a, b) => b.damage - a.damage);
    return {
      elapsed: sec,
      totalDamage,
      totalAllyDps: totalDamage / sec,
      totalHeal,
      rows: list.map((m) => ({
        ...m,
        share: totalDamage > 0 ? (m.damage / totalDamage) : 0
      }))
    };
  }
}
