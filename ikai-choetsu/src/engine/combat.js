// 完全フルオート連鎖＆ブレイク戦闘エンジン・二相タイムライン・固定テレメトリログ・詳細4モードDPSメーター
import { CHARACTER_MAP } from '../config/characters.js';
import { ENEMIES } from '../config/enemies.js';
import {
  GAME_LIMITS, SHACKLES, STATUS_DEFS, getElementRelation,
} from '../config/constants.js';
import { evaluatePartySynergies } from './progression.js';
import { soundEngine } from './audio.js';

const ALL_ELEMENTS = ['fire', 'water', 'wind', 'light', 'dark', 'none'];

export class CombatEngine {
  constructor() {
    this.active = false;
    this.paused = false;
    this.finished = false;
    this.result = null; // 'victory' | 'defeat' | 'sim_done'
    this.elapsed = 0;
    this.timeLimit = 120;
    this.speed = 1;
    this.context = null;
    this.allies = [];
    this.enemies = [];
    this.synergy = null;
    this.shackleMods = {};
    this.logs = [];
    this.logSeq = 0;
    this.visualEvents = [];
    this.waveIndex = 0;
    this.totalWaves = 1;
    this.banner = null; // { text, sub, color, timer }
    this.dotTimer = 0;
    this.periodicTimer = 0;
    this.elemShiftTimer = 0;
    this.allyDeathCount = 0;
    this.totalBreaks = 0;
    this.autoRepeatLeft = 0;
  }

  startBattle(state, context) {
    this.context = context;
    this.speed = state.settings.speed || 1;
    this.paused = false;
    this.finished = false;
    this.result = null;
    this.elapsed = 0;
    this.dotTimer = 0;
    this.periodicTimer = 0;
    this.elemShiftTimer = 0;
    this.allyDeathCount = 0;
    this.totalBreaks = 0;
    this.logs = [];
    this.logSeq = 0;
    this.visualEvents = [];
    this.waveIndex = 0;
    this.totalWaves = context.mode === 'pillars' ? context.pillars.waves.length : 1;
    this.banner = { text: context.title, sub: context.subtitle || '戦闘開始', color: '#C8A86B', timer: 2.2 };

    // 枷効果集約
    this.shackleMods = {
      enemyHpMult: 1, enemyAtkMult: 1, enemySpdMult: 1, allyHealMult: 1,
      enemyCastMult: 1, timeLimit: 120, allyTakenMult: 1, allyDmgMult: 1,
    };
    let shackleRewardPct = 0;
    if (context.mode === 'realm' || context.mode === 'overlord') {
      for (const shId of state.settings.activeShackles || []) {
        const sh = SHACKLES.find((s) => s.id === shId);
        if (!sh) continue;
        shackleRewardPct += sh.rewardPct;
        if (sh.mod.enemyHpMult) this.shackleMods.enemyHpMult *= sh.mod.enemyHpMult;
        if (sh.mod.enemyAtkMult) this.shackleMods.enemyAtkMult *= sh.mod.enemyAtkMult;
        if (sh.mod.enemySpdMult) this.shackleMods.enemySpdMult *= sh.mod.enemySpdMult;
        if (sh.mod.allyHealMult) this.shackleMods.allyHealMult *= sh.mod.allyHealMult;
        if (sh.mod.enemyCastMult) this.shackleMods.enemyCastMult *= sh.mod.enemyCastMult;
        if (sh.mod.timeLimit) this.shackleMods.timeLimit = Math.min(this.shackleMods.timeLimit, sh.mod.timeLimit);
        if (sh.mod.allyTakenMult) this.shackleMods.allyTakenMult *= sh.mod.allyTakenMult;
        if (sh.mod.allyDmgMult) this.shackleMods.allyDmgMult *= sh.mod.allyDmgMult;
      }
    }
    this.context.shackleRewardPct = shackleRewardPct;

    if (context.mode === 'sim') {
      this.timeLimit = context.sim.duration || 30;
    } else if (context.mode === 'trial' && context.trial.rule?.timeLimit) {
      this.timeLimit = context.trial.rule.timeLimit;
    } else {
      this.timeLimit = this.shackleMods.timeLimit;
    }

    this.synergy = evaluatePartySynergies(state);
    this._buildAllies();
    this._spawnWave(0);
    this._triggerStartEffects();

    this.active = true;
    const shortTitle = context.stage?.name || context.title.slice(0, 10);
    this._addLog('異', '戦況', 'ally', shortTitle, 0, '開始');
  }

  _buildAllies() {
    const slots = this.synergy.slots;
    const formFx = this.synergy.formation.effects || {};
    const hasBond = (id) => this.synergy.activeBonds.some((b) => b.id === id);

    // チーム全体オーラ集計
    let auraSpd = 0;
    let auraDmgCut = 0;
    let auraCdRate = 0;
    let auraCrit = 0;
    let auraPen = 0;
    let auraEvade = 0;
    let rainbowPer = 0;
    for (const m of this.synergy.members) {
      const up = m.def.uniquePassive.effect || {};
      const sm = m.combatMods.starMods || {};
      if (up.auraSpd) auraSpd += up.auraSpd + (m.combatMods.soulRank >= 5 && m.def.id === 'sylph' ? 0.06 : 0);
      if (up.auraDmgCut) auraDmgCut += up.auraDmgCut + (m.combatMods.belovedUnlocked && m.def.id === 'solis' ? 0.06 : 0);
      if (up.auraCdRate) auraCdRate += up.auraCdRate;
      if (sm.auraCdRate) auraCdRate += sm.auraCdRate;
      if (sm.teamCritAura) auraCrit += sm.teamCritAura;
      if (sm.teamPenAura) auraPen += sm.teamPenAura;
      if (m.combatMods.belovedUnlocked && m.def.id === 'mist') auraEvade += 0.1;
      if (up.rainbowStatPer) rainbowPer += up.rainbowStatPer + (m.combatMods.belovedUnlocked && m.def.id === 'sera' ? 0.03 : 0);
    }

    const rainbowBoost = rainbowPer * this.synergy.distinctElems;

    this.allies = [];
    slots.forEach((charId, slotIdx) => {
      if (!charId) return;
      const calc = this.synergy.members.find((m) => m.def.id === charId);
      if (!calc) return;
      const isFront = slotIdx < 2;
      const t = { ...calc.total };

      // 属性共鳴・種族共鳴・陣形・セラ万能戦術眼反映
      let hpMult = 1 + rainbowBoost;
      let atkMult = 1 + rainbowBoost;
      let defMult = 1 + rainbowBoost;
      let spdMult = 1 + auraSpd + (formFx.allSpdPct || 0);

      for (const es of this.synergy.elemSynergies) {
        if (es.element === calc.def.element) {
          hpMult += es.bonusPct;
          atkMult += es.bonusPct;
        }
        if (es.rainbow) spdMult += 0.08;
      }
      if (!isFront) {
        atkMult += formFx.backAtkPct || 0;
        spdMult += formFx.backSpdPct || 0;
      }
      if (hasBond('human_wisdom') && calc.def.race === 'human') atkMult += 0.1;
      if (hasBond('wild_roar') && calc.def.race === 'beast') t.crit = Math.min(1, t.crit + 0.16);

      const maxHp = Math.round(t.hp * hpMult);
      const unit = {
        uid: `ally_${slotIdx}_${charId}`,
        charId,
        slotIdx,
        isFront,
        side: 'ally',
        name: calc.def.name,
        element: calc.def.element,
        race: calc.def.race,
        role: calc.def.role,
        ai: calc.owned.ai || 'standard',
        def: calc.def,
        mods: calc.combatMods,
        maxHp,
        hp: maxHp,
        ghostHp: maxHp,
        shield: 0,
        atk: Math.round(t.atk * atkMult),
        defStat: Math.round(t.def * defMult),
        spd: Math.round(t.spd * spdMult),
        crit: Math.min(1, t.crit + auraCrit),
        critDmg: t.critDmg,
        pen: Math.min(0.9, t.pen + auraPen + (!isFront ? formFx.backPen || 0 : 0)),
        acc: t.acc + (formFx.allAcc || 0),
        res: Math.min(0.9, t.res + (calc.def.element === 'none' ? 0.1 : 0)),
        evade: (calc.combatMods.evadeAdd || 0) + auraEvade,
        auraDmgCut: auraDmgCut + (isFront ? formFx.frontDmgCut || 0 : 0),
        auraCdRate,
        threat: (isFront ? formFx.frontThreat || 1.4 : 0.7) * (calc.def.role === 'tank' ? 1.8 : 1.0),
        atb: Math.min(85, 12 + (calc.combatMods.startAtb || 0) + (hasBond('astral_waltz') ? 20 : 0)),
        ult: Math.min(100, calc.combatMods.startUlt || 0),
        skillCd: Math.max(0.8, calc.def.skill.cd * 0.45),
        petCd: calc.combatMods.petDef ? 1.0 : 99,
        cast: null,
        stateText: '待機',
        alive: true,
        actionCount: 0,
        cheatDeathUsed: false,
        martyrUsed: 0,
        nextGuaranteeCrit: false,
        statuses: {},
        // DPS詳細集計
        metrics: {
          totalDamage: 0,
          byType: { basic: 0, skill: 0, ult: 0, dot: 0, pet: 0, chain: 0 },
          bySkill: {},
          totalTaken: 0,
          shieldAbsorbed: 0,
          mitigated: 0,
          totalHealed: 0,
          buffApplied: 0,
          ccApplied: 0,
          breaks: 0,
          hits: 0,
          crits: 0,
        },
      };
      this.allies.push(unit);
    });
  }

  _spawnWave(waveIdx) {
    this.waveIndex = waveIdx;
    let enemyIds = [];
    let scale = 1.0;

    if (this.context.mode === 'realm') {
      enemyIds = this.context.stage.enemies;
      scale = this.context.stage.scale || 1.0;
    } else if (this.context.mode === 'overlord') {
      enemyIds = [this.context.overlord.enemyId, ...(this.context.overlord.minions || [])];
      scale = this.context.tier.scale || 1.0;
    } else if (this.context.mode === 'trial') {
      enemyIds = this.context.trial.enemies;
      scale = this.context.trial.scale || 1.0;
    } else if (this.context.mode === 'pillars') {
      enemyIds = this.context.pillars.waves[waveIdx].enemies;
      scale = 1.0 + waveIdx * 0.1;
    } else if (this.context.mode === 'sim') {
      enemyIds = this.context.sim.enemies;
      scale = 1.0;
    }
    this.context.enemyIds = [...new Set([...(this.context.enemyIds || []), ...enemyIds])];

    this.enemies = enemyIds.map((eid, idx) => {
      const def = ENEMIES[eid] || ENEMIES.e_steam_hound;
      const maxHp = Math.round(def.stats.hp * scale * this.shackleMods.enemyHpMult);
      const baseAtk = Math.round(def.stats.atk * Math.pow(scale, 0.72) * this.shackleMods.enemyAtkMult);
      const baseDef = Math.round(def.stats.def * Math.pow(scale, 0.65));
      const baseSpd = Math.round(def.stats.spd * this.shackleMods.enemySpdMult);
      return {
        uid: `enemy_${waveIdx}_${idx}_${eid}`,
        enemyId: eid,
        slotIdx: idx,
        side: 'enemy',
        name: def.name,
        element: def.element,
        race: def.race,
        role: def.role,
        isBoss: Boolean(def.isBoss),
        isOverlord: Boolean(def.isOverlord),
        isDummy: Boolean(def.isDummy),
        def,
        maxHp,
        hp: maxHp,
        ghostHp: maxHp,
        shield: 0,
        atk: baseAtk,
        defStat: baseDef,
        spd: baseSpd,
        crit: 0.08,
        critDmg: 1.45,
        pen: 0.08,
        acc: 0.16,
        res: def.isBoss ? 0.22 : 0.08,
        evade: 0.04,
        atb: 10 + idx * 8,
        skillCds: (def.skills || []).map((sk, si) => sk.cd * (0.55 + si * 0.25)),
        cast: null,
        phase: 1,
        stateText: '待機',
        alive: true,
        statuses: {},
      };
    });
  }

  _triggerStartEffects() {
    const hasBond = (id) => this.synergy.activeBonds.some((b) => b.id === id);
    for (const a of this.allies) {
      if (a.mods.startShield > 0) this._addShield(a, a, Math.round(a.maxHp * a.mods.startShield));
      if (a.mods.belovedUnlocked && a.charId === 'gard') {
        for (const al of this.allies) this._addShield(a, al, Math.round(a.maxHp * 0.14));
      }
      if (a.mods.crestSet4.includes('crest_mecha')) {
        this._addShield(a, a, Math.round(a.maxHp * 0.16));
      }
      if (hasBond('silver_decree')) {
        this._addShield(a, a, Math.round(a.maxHp * 0.14));
      }
      if (a.charId === 'arte' && a.mods.soulRank >= 5) {
        for (const al of this.allies) this._applyStatus(a, al, 'revive', 12, 1.0);
      }
      if (a.charId === 'chrono' && a.mods.belovedUnlocked) {
        for (const al of this.allies) al.atb = Math.min(98, al.atb + 20);
        for (const en of this.enemies) en.atb = Math.max(0, en.atb - 15);
      }
      if (a.charId === 'drag' && a.mods.belovedUnlocked) {
        for (const en of this.enemies) {
          this._applyStatus(a, en, 'silence', 3.0, 0.9);
          en.atb = Math.max(0, en.atb - 15);
        }
      }
      if (a.mods.starMods.startTeamMist) {
        for (const al of this.allies) {
          this._applyStatus(a, al, 'evade', 8, 1.0);
          this._applyStatus(a, al, 'regen', 8, 1.0);
        }
      }
      if (a.mods.starMods.teamStartAtb) {
        for (const al of this.allies) al.atb = Math.min(95, al.atb + a.mods.starMods.teamStartAtb);
      }
      if (a.mods.starMods.startTeamUlt) {
        for (const al of this.allies) al.ult = Math.min(100, al.ult + a.mods.starMods.startTeamUlt);
      }
      if (a.mods.petDef?.trigger === 'on_start_and_periodic') {
        this._triggerPet(a, this.enemies[0]);
      }
    }
  }

  setSpeed(sp) {
    this.speed = [1, 2, 4].includes(sp) ? sp : 1;
  }

  togglePause() {
    this.paused = !this.paused;
    return this.paused;
  }

  step(rawDt) {
    if (!this.active || this.paused || this.finished) return;
    const clamped = Math.min(0.05, Math.max(0, rawDt));
    const dt = clamped * this.speed;
    this.elapsed += dt;

    if (this.banner) {
      this.banner.timer -= clamped;
      if (this.banner.timer <= 0) this.banner = null;
    }

    // ゴーストHP滑らか追従
    for (const u of [...this.allies, ...this.enemies]) {
      if (u.ghostHp > u.hp) {
        u.ghostHp = Math.max(u.hp, u.ghostHp - u.maxHp * 0.65 * clamped);
      } else {
        u.ghostHp = u.hp;
      }
    }

    // 制限時間判定
    if (this.elapsed >= this.timeLimit) {
      if (this.context.mode === 'sim') {
        this._finish('sim_done');
      } else {
        this._addLog('異', '刻限', 'enemy', '時間切れ', 0, '敗北');
        this._finish('defeat');
      }
      return;
    }

    // 状態異常の残時間更新
    this._tickStatuses(dt);

    // 1秒ごとの継続ダメージ・再生処理
    this.dotTimer += dt;
    if (this.dotTimer >= 1.0) {
      this.dotTimer -= 1.0;
      this._tickDotsAndRegen();
    }

    // 4秒ごとの周期効果（ユニーク・紋章・ペット）
    this.periodicTimer += dt;
    if (this.periodicTimer >= 4.0) {
      this.periodicTimer -= 4.0;
      this._tickPeriodicEffects();
    }

    // ティターニア属性シフト
    const shiftBoss = this.enemies.find((e) => e.alive && e.phase === 2 && e.def.phase2?.elemShift);
    if (shiftBoss) {
      this.elemShiftTimer += dt;
      if (this.elemShiftTimer >= 7.0) {
        this.elemShiftTimer = 0;
        const idx = (ALL_ELEMENTS.indexOf(shiftBoss.element) + 1) % 5;
        shiftBoss.element = ALL_ELEMENTS[idx];
        this._addLog('異', shiftBoss.name, 'enemy', '属性変転', 0, shiftBoss.element);
        this.visualEvents.push({ type: 'phase', text: `属性シフト`, color: '#F2C96B' });
      }
    }

    // 全ユニットのATB・詠唱・CT進行
    const allUnits = [...this.allies, ...this.enemies];
    for (const u of allUnits) {
      if (!u.alive) continue;
      if (this._isStunnedOrStopped(u)) {
        u.stateText = this._getCcLabel(u);
        continue;
      }

      const spdMod = this._getEffectiveSpeed(u);
      const cdRate = 1 + (u.side === 'ally' ? (u.mods.cdRate || 0) + (u.auraCdRate || 0) : 0);

      // CT減少
      if (u.side === 'ally') {
        u.skillCd = Math.max(0, u.skillCd - dt * cdRate);
        u.petCd = Math.max(0, u.petCd - dt * (u.mods.petDouble ? 1.4 : 1.0));
      } else {
        for (let i = 0; i < u.skillCds.length; i++) {
          u.skillCds[i] = Math.max(0, u.skillCds[i] - dt);
        }
      }

      // 詠唱中処理
      if (u.cast) {
        let castRate = 1.0;
        if (u.side === 'enemy') {
          const chronoSlow = this.allies.some((a) => a.alive && a.charId === 'chrono') ? 0.8 : 1.0;
          castRate = (u.phase === 2 && u.def.phase2?.castSpeedMult ? u.def.phase2.castSpeedMult : 1.0) * chronoSlow;
        }
        u.cast.elapsed += dt * castRate;
        u.atb = 70 + Math.min(30, (u.cast.elapsed / u.cast.duration) * 30);
        u.stateText = `詠唱:${u.cast.skill.name.slice(0, 4)}`;
        if (u.cast.elapsed >= u.cast.duration) {
          const castSkill = u.cast.skill;
          u.cast = null;
          u.atb = 0;
          if (u.side === 'enemy') this._executeEnemySkill(u, castSkill);
        }
        continue;
      }

      // 待機ATB進行（0→70が通常待機、70→100で行動準備→発火）
      u.atb += (spdMod * 0.44) * dt;
      if (u.atb < 70) {
        u.stateText = '待機';
      } else if (u.atb < 100) {
        u.stateText = '構え';
      }

      if (u.atb >= 100) {
        if (u.side === 'ally') {
          u.atb = 0;
          this._actAlly(u);
        } else {
          this._actEnemy(u);
        }
      }

      // 勝敗即時判定
      if (this._checkEndCondition()) return;
    }
  }

  _isStunnedOrStopped(u) {
    return Boolean(u.statuses.stun || u.statuses.freeze || u.statuses.timestop || u.statuses.broken);
  }

  _getCcLabel(u) {
    if (u.statuses.broken) return '崩壊';
    if (u.statuses.timestop) return '時止';
    if (u.statuses.freeze) return '凍結';
    if (u.statuses.stun) return '気絶';
    return '待機';
  }

  _getEffectiveSpeed(u) {
    let mult = 1.0;
    if (u.statuses.spd_up) mult += 0.22;
    if (u.statuses.slow) mult -= 0.22;
    if (u.side === 'ally') {
      const formFx = this.synergy.formation.effects || {};
      if (formFx.openingSec && this.elapsed <= formFx.openingSec) mult += formFx.openingSpd || 0;
      if (u.mods.openingBurst) {
        mult += this.elapsed <= u.mods.openingBurst.sec ? u.mods.openingBurst.spd : u.mods.openingBurst.afterSpd;
      }
      if (u.charId === 'fen') {
        const missing = 1 - u.hp / u.maxHp;
        mult += missing * 0.35;
      }
    }
    return Math.max(30, u.spd * mult);
  }

  _tickStatuses(dt) {
    for (const u of [...this.allies, ...this.enemies]) {
      if (!u.alive) continue;
      for (const key of Object.keys(u.statuses)) {
        u.statuses[key].dur -= dt;
        if (u.statuses[key].dur <= 0) {
          // 時止解除時の時空崩壊（クロノ星脈）
          if (key === 'timestop' && u.side === 'enemy') {
            const chrono = this.allies.find((a) => a.alive && a.charId === 'chrono' && a.mods.starMods.timePopScale);
            if (chrono) {
              this._dealDamage(chrono, u, chrono.atk * chrono.mods.starMods.timePopScale, { type: 'chain', skillName: '時空崩壊', ignoreDef: 0.7 });
            }
          }
          // 凍結解除時の霜の帳（ルナ星脈）
          if (key === 'freeze' && u.side === 'enemy') {
            const luna = this.allies.find((a) => a.alive && a.charId === 'luna' && a.mods.starMods.postFreezeDebuff);
            if (luna) {
              this._applyStatus(luna, u, 'slow', 6, 1.0);
              this._applyStatus(luna, u, 'atk_down', 6, 1.0);
            }
          }
          delete u.statuses[key];
        }
      }
    }
  }

  _tickDotsAndRegen() {
    const veraDot = this.allies.some((a) => a.alive && a.charId === 'vera') ? 0.35 : 0;
    const levia = this.allies.find((a) => a.alive && a.charId === 'levia');

    for (const u of [...this.allies, ...this.enemies]) {
      if (!u.alive) continue;
      // 継続ダメージ（火傷・毒・浸食）
      for (const stId of ['burn', 'poison', 'erode']) {
        const st = u.statuses[stId];
        if (!st) continue;
        const src = st.source;
        const dotBoost = 1 + (src?.side === 'ally' ? (src.mods?.dotPct || 0) + veraDot : 0);
        let raw = (st.power || 60) * st.stacks * dotBoost;
        if (stId === 'erode' && levia && u.side === 'enemy') {
          raw += Math.min(u.maxHp * 0.016, levia.atk * 1.4);
        }
        this._dealDamage(src || u, u, raw, { type: 'dot', skillName: STATUS_DEFS[stId].name, ignoreDef: 0.55, noCrit: true });
      }

      // 再生バフ・パッシブ再生
      let healRatio = 0;
      if (u.statuses.regen) healRatio += 0.032 * u.statuses.regen.stacks;
      if (u.side === 'ally') {
        if (u.mods.regenPct) healRatio += u.mods.regenPct;
        if (this.synergy.formation.effects?.lowHpRegen && u.hp / u.maxHp <= 0.35) {
          healRatio += this.synergy.formation.effects.lowHpRegen;
        }
        if (u.mods.starMods.shieldRegen && u.shield > 0) healRatio += u.mods.starMods.shieldRegen;
        if (u.mods.starMods.lowHpSuperRegen && u.hp / u.maxHp <= 0.4) healRatio += u.mods.starMods.lowHpSuperRegen;
      }
      if (healRatio > 0) {
        this._healUnit(u, u, u.maxHp * healRatio, '再生');
      }
    }
  }

  _tickPeriodicEffects() {
    for (const a of this.allies) {
      if (!a.alive) continue;
      if (a.mods.uniqueKeys.includes('shield_periodic')) {
        this._addShield(a, a, Math.round(a.maxHp * 0.12));
      }
      if (a.mods.crestSet4.includes('crest_mecha')) {
        this._addShield(a, a, Math.round(a.maxHp * 0.16));
      }
      if (a.mods.starMods.autoShield) {
        this._addShield(a, a, Math.round(a.maxHp * a.mods.starMods.autoShield));
      }
      if (a.mods.starMods.autoPulseHeal) {
        for (const al of this.allies.filter((x) => x.alive)) {
          this._healUnit(a, al, a.atk * a.mods.starMods.autoPulseHeal, '湧水');
        }
      }
      if (a.mods.petDef?.trigger === 'on_start_and_periodic' && a.petCd <= 0) {
        this._triggerPet(a, this._pickEnemyTarget(a));
      }
    }
    // 覇者フェーズ2環境効果
    for (const e of this.enemies) {
      if (!e.alive || e.phase < 2) continue;
      if (e.def.phase2?.auraBurn) {
        for (const al of this.allies.filter((x) => x.alive)) this._applyStatus(e, al, 'burn', 5, 0.75, e.atk * 0.25);
      }
      if (e.def.phase2?.auraAntiHeal) {
        for (const al of this.allies.filter((x) => x.alive)) this._applyStatus(e, al, 'anti_heal', 5, 0.85);
      }
    }
  }

  _pickEnemyTarget(ally) {
    const alive = this.enemies.filter((e) => e.alive);
    if (alive.length === 0) return null;
    if (ally.ai === 'disrupt') {
      const casting = alive.find((e) => Boolean(e.cast));
      if (casting) return casting;
    }
    if (ally.ai === 'weakness') {
      const broken = alive.find((e) => Boolean(e.statuses.broken));
      if (broken) return broken;
      const adv = alive.find((e) => getElementRelation(ally.element, e.element).tag === 'advantage');
      if (adv) return adv;
    }
    if (ally.ai === 'all_out') {
      return [...alive].sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    }
    return alive[0];
  }

  _pickAllyTarget() {
    const alive = this.allies.filter((a) => a.alive);
    if (alive.length === 0) return null;
    const taunters = alive.filter((a) => Boolean(a.statuses.taunt));
    if (taunters.length > 0) return taunters[0];
    const totalW = alive.reduce((s, a) => s + a.threat, 0);
    let r = Math.random() * totalW;
    for (const a of alive) {
      r -= a.threat;
      if (r <= 0) return a;
    }
    return alive[0];
  }

  _actAlly(a) {
    const target = this._pickEnemyTarget(a);
    if (!target) return;
    a.actionCount += 1;

    const silenced = Boolean(a.statuses.silence);
    const aliveAllies = this.allies.filter((x) => x.alive);
    const lowAlly = [...aliveAllies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
    const needUrgentHeal = a.role === 'healer' && lowAlly && lowAlly.hp / lowAlly.maxHp < 0.72;
    const enemyCasting = this.enemies.some((e) => e.alive && Boolean(e.cast));

    // 奥義判定
    let useUlt = !silenced && a.ult >= 100;
    if (useUlt && a.ai === 'support' && a.role === 'healer' && lowAlly && lowAlly.hp / lowAlly.maxHp > 0.85) {
      useUlt = false;
    }
    if (useUlt) {
      this._executeAllyAbility(a, a.def.ult, 'ult', target);
      return;
    }

    // アクティブ技判定
    let useSkill = !silenced && a.skillCd <= 0;
    if (useSkill && a.ai === 'disrupt' && a.role === 'cc' && !enemyCasting && Math.random() < 0.35) {
      // 詠唱待ちを少し意識
      useSkill = false;
    }
    if (needUrgentHeal && !silenced && a.skillCd <= 0) useSkill = true;

    if (useSkill) {
      this._executeAllyAbility(a, a.def.skill, 'skill', target);
      return;
    }

    // 通常攻撃
    this._executeAllyAbility(a, a.def.basic, 'basic', target);
  }

  _executeAllyAbility(a, ab, kind, primaryTarget) {
    const aliveEnemies = this.enemies.filter((e) => e.alive);
    const aliveAllies = this.allies.filter((x) => x.alive);
    if (aliveEnemies.length === 0) return;

    const ultGainMult = 1 + (a.mods.ultRate || 0) + (this.synergy.formation.effects?.allUltRate || 0);
    if (kind === 'ult') {
      a.ult = a.mods.uniqueKeys.includes('ult_refund_loop') ? 30 : 0;
      if (a.mods.uniqueKeys.includes('ult_refund_loop')) a.skillCd = Math.max(0, a.skillCd - 1.8);
      a.stateText = `奥義:${ab.name.slice(0, 4)}`;
      soundEngine.playUlt();
      this.visualEvents.push({ type: 'ult', from: a.uid, element: a.element, label: `${a.name}《${ab.name}》` });
    } else if (kind === 'skill') {
      const cdBase = Math.max(2.0, ab.cd - (a.mods.cdCut || 0) - (a.mods.belovedUnlocked && a.charId === 'zepha' ? 1.0 : 0) - (a.mods.soulRank >= 5 && a.charId === 'celes' ? 1.0 : 0));
      a.skillCd = cdBase;
      a.ult = Math.min(100, a.ult + 24 * ultGainMult);
      a.stateText = `技:${ab.name.slice(0, 5)}`;
    } else {
      a.ult = Math.min(100, a.ult + 14 * ultGainMult);
      a.stateText = '攻撃';
      if (a.mods.starMods.basicCdCut) a.skillCd = Math.max(0, a.skillCd - a.mods.starMods.basicCdCut);
    }

    // 攻撃処理
    if (ab.mult > 0) {
      const targets = ab.target === 'all_enemies' || (kind === 'basic' && a.mods.uniqueKeys.includes('basic_chain_bolt'))
        ? (ab.target === 'all_enemies' ? aliveEnemies : aliveEnemies.slice(0, 2))
        : [ab.targetLowest ? [...aliveEnemies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0] : primaryTarget];

      const hits = (ab.hits || 1) + (kind === 'skill' && a.mods.belovedUnlocked && a.charId === 'cain' ? 1 : 0);
      let mult = ab.mult;
      if (kind === 'ult' && a.mods.ultDmgPct) mult *= (1 + a.mods.ultDmgPct);
      if (kind === 'basic' && a.mods.basicPenalty) mult *= (1 + a.mods.basicPenalty);
      if (a.mods.crestSet4.includes('crest_zero') && a.actionCount % 3 === 0) mult *= 1.45;

      for (const tgt of targets) {
        if (!tgt.alive) continue;
        let scaledMult = mult;
        if (ab.debuffScale) {
          const dCount = this._countDebuffs(tgt);
          const per = ab.debuffScale + (a.mods.belovedUnlocked && a.charId === 'nox' ? 0.1 : 0);
          scaledMult *= (1 + Math.min(1.8, dCount * per));
        }
        if (ab.speedScale) scaledMult *= (1 + Math.min(ab.speedScale, Math.max(0, (a.spd - 100) / 140)));

        const baseRaw = a.atk * scaledMult + (ab.defScale ? a.defStat * ab.defScale : 0) + (ab.hpScale ? a.maxHp * ab.hpScale : 0);
        const perHit = baseRaw / hits;

        for (let h = 0; h < hits; h++) {
          if (!tgt.alive) break;
          this._dealDamage(a, tgt, perHit, {
            type: kind,
            skillName: ab.name,
            ignoreDef: ab.ignoreDef || (a.mods.soulRank >= 5 && a.charId === 'cain' && kind === 'ult' ? 0.3 : 0),
            bonusCrit: (ab.bonusCrit || 0) + (kind === 'skill' && a.mods.belovedUnlocked && a.charId === 'apollo' ? 1.0 : 0),
            vsShieldBonus: ab.vsShieldBonus || 0,
            drain: ab.drain || 0,
            executeBonus: ab.executeBonus || 0,
          });
        }

        // 状態異常付与
        const stList = Array.isArray(ab.status) ? ab.status : ab.status ? [ab.status] : [];
        for (const st of stList) {
          this._applyStatus(a, tgt, st.id, st.dur, st.chance, a.atk * 0.36);
        }

        // バフ解除
        const disp = (ab.dispel || 0) + (ab.dispelChance && Math.random() < ab.dispelChance ? 1 : 0) + (kind === 'skill' && a.mods.belovedUnlocked && a.charId === 'vulcan' ? 1 : 0);
        if (disp > 0) this._dispelBuffs(a, tgt, disp);

        // シールド削減
        if (ab.stripShield && tgt.shield > 0) tgt.shield = Math.round(tgt.shield * (1 - ab.stripShield));

        // 行動ゲージ押戻し
        if (ab.pushAtb) tgt.atb = Math.max(0, tgt.atb - ab.pushAtb);

        // 詠唱ブレイク判定
        const bp = (ab.breakPower || 0) + (a.mods.breakAdd || 0);
        if (bp > 0 && tgt.cast) this._triggerBreak(a, tgt);

        // 起爆処理（火傷・毒・浸食）
        const det = ab.detonate || (kind === 'skill' && a.mods.crestSet4.includes('crest_inferno') ? 'burn' : null);
        if (det) this._detonateStatus(a, tgt, det);

        // 継続ダメ即時誘発（万呪開花・万毒蒸留器）
        if (ab.tickDots || a.mods.uniqueKeys.includes('dot_accelerate')) {
          this._accelerateDots(a, tgt);
        }
      }

      // 残響の振り子（ユニーク）
      if (kind === 'skill' && a.mods.uniqueKeys.includes('skill_double_echo') && Math.random() < 0.35 && primaryTarget.alive) {
        this._dealDamage(a, primaryTarget, a.atk * ab.mult * 0.6, { type: 'chain', skillName: '残響追撃' });
      }
    }

    // 味方支援（回復・シールド・バフ・浄化・ゲージ・CT短縮）
    if (ab.healLowest) {
      const low = [...aliveAllies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
      if (low) this._healUnit(a, low, a.atk * ab.healLowest, ab.name);
    }
    if (ab.healAll) {
      for (const al of aliveAllies) this._healUnit(a, al, a.atk * ab.healAll, ab.name);
    }
    if (ab.selfHealPct) this._healUnit(a, a, a.maxHp * ab.selfHealPct, ab.name);
    if (ab.shieldPct) this._addShield(a, a, Math.round(a.maxHp * ab.shieldPct));
    if (ab.teamShieldPct) {
      for (const al of aliveAllies) this._addShield(a, al, Math.round(a.maxHp * ab.teamShieldPct));
    }
    if (ab.cleanse) {
      const cNum = ab.cleanse + (a.mods.starMods.extraCleanse || 0);
      for (const al of aliveAllies) this._cleanseDebuffs(a, al, cNum);
    }
    if (ab.selfBuff) {
      for (const b of ab.selfBuff) this._applyStatus(a, a, b.id, b.dur, 1.0);
    }
    if (ab.teamBuff) {
      for (const al of aliveAllies) {
        for (const b of ab.teamBuff) this._applyStatus(a, al, b.id, b.dur + (a.mods.starMods.buffDurAdd || 0), 1.0);
      }
    }
    if (ab.teamAtb) {
      for (const al of aliveAllies) al.atb = Math.min(98, al.atb + ab.teamAtb);
    }
    if (ab.teamAtbOnBasic) {
      for (const al of aliveAllies) al.atb = Math.min(98, al.atb + ab.teamAtbOnBasic);
    }
    if (ab.teamUlt) {
      const uAdd = ab.teamUlt + (a.mods.belovedUnlocked && a.charId === 'lumi' ? 10 : 0);
      for (const al of aliveAllies) al.ult = Math.min(100, al.ult + uAdd);
    }
    if (ab.teamUltOnBasic) {
      for (const al of aliveAllies) al.ult = Math.min(100, al.ult + ab.teamUltOnBasic);
    }
    if (ab.teamCdCut) {
      const cut = ab.teamCdCut + (a.mods.belovedUnlocked && a.charId === 'sylph' ? 0.8 : 0);
      for (const al of aliveAllies) al.skillCd = Math.max(0, al.skillCd - cut);
    }
    if (ab.selfAtb) a.atb = Math.min(95, a.atb + ab.selfAtb);

    // 機械宿縁（零式機鋼連環）
    if (kind === 'skill' && a.race === 'machine' && this.synergy.activeBonds.some((b) => b.id === 'zero_machine')) {
      for (const al of aliveAllies) {
        if (al.uid !== a.uid && al.race === 'machine') al.skillCd = Math.max(0, al.skillCd - 0.45);
      }
    }
    // 星霊紋章4セット（奥義時全体CT短縮）
    if (kind === 'ult' && a.mods.crestSet4.includes('crest_astral')) {
      for (const al of aliveAllies) al.skillCd = Math.max(0, al.skillCd - 1.6);
    }

    // ペット連動トリガー（技発動時・奥義発動時）
    if (kind === 'skill' && a.mods.petDef?.trigger === 'on_skill' && a.petCd <= 0) {
      this._triggerPet(a, primaryTarget);
    }
    if (kind === 'ult' && a.mods.petDef?.trigger === 'on_ult' && a.petCd <= 0) {
      this._triggerPet(a, primaryTarget);
    }
  }

  _actEnemy(e) {
    const target = this._pickAllyTarget();
    if (!target) {
      e.atb = 0;
      return;
    }
    const silenced = Boolean(e.statuses.silence);
    if (!silenced && e.def.skills) {
      for (let i = e.def.skills.length - 1; i >= 0; i--) {
        if (e.skillCds[i] <= 0) {
          const sk = e.def.skills[i];
          e.skillCds[i] = sk.cd;
          if (sk.castSec) {
            e.cast = { skill: sk, elapsed: 0, duration: sk.castSec * this.shackleMods.enemyCastMult };
            e.atb = 70;
            e.stateText = `詠唱:${sk.name.slice(0, 4)}`;
            this._addLog('異', e.name, 'enemy', `詠唱:${sk.name}`, 0, '警戒');
            this.visualEvents.push({ type: 'cast_start', from: e.uid, color: '#D93829', label: sk.name });
            return;
          }
          e.atb = 0;
          this._executeEnemySkill(e, sk);
          return;
        }
      }
    }
    // 敵通常攻撃
    e.atb = 0;
    e.stateText = '攻撃';
    this._dealDamage(e, target, e.atk * 1.0, { type: 'basic', skillName: '通常攻撃' });
  }

  _executeEnemySkill(e, sk) {
    e.stateText = `技:${sk.name.slice(0, 5)}`;
    const aliveAllies = this.allies.filter((a) => a.alive);
    const aliveEnemies = this.enemies.filter((x) => x.alive);

    if (sk.target === 'all_enemies_self') {
      if (sk.healPct) {
        for (const en of aliveEnemies) this._healUnit(e, en, en.maxHp * sk.healPct, sk.name);
      }
      if (sk.buff) {
        for (const en of aliveEnemies) {
          for (const b of sk.buff) this._applyStatus(e, en, b.id, b.dur, 1.0);
        }
      }
      return;
    }

    if (sk.selfShieldPct) this._addShield(e, e, Math.round(e.maxHp * sk.selfShieldPct));
    if (sk.selfHealPct) this._healUnit(e, e, e.maxHp * sk.selfHealPct, sk.name);
    if (sk.selfBuff) {
      for (const b of sk.selfBuff) this._applyStatus(e, e, b.id, b.dur, 1.0);
    }

    if (sk.mult > 0) {
      const targets = sk.target === 'all_allies' ? aliveAllies : [this._pickAllyTarget()].filter(Boolean);
      for (const tgt of targets) {
        if (!tgt.alive) continue;
        this._dealDamage(e, tgt, e.atk * sk.mult, { type: 'skill', skillName: sk.name, ignoreDef: sk.ignoreDef || 0, drain: sk.drain || 0 });
        const stList = Array.isArray(sk.status) ? sk.status : sk.status ? [sk.status] : [];
        for (const st of stList) {
          this._applyStatus(e, tgt, st.id, st.dur, st.chance, e.atk * 0.28);
        }
      }
    }
  }

  _dealDamage(attacker, defender, rawBase, opts = {}) {
    if (!defender || !defender.alive) return 0;

    // 回避判定（継続ダメは回避不可）
    if (!opts.noCrit && defender.evade > 0) {
      const evRate = Math.min(0.65, defender.evade + (defender.statuses.evade ? 0.26 : 0));
      if (Math.random() < evRate) {
        this._addLog(defender.side === 'ally' ? '被' : '攻', defender.name, defender.side, '攻撃回避', 0, '見切');
        this.visualEvents.push({ type: 'float', target: defender.uid, text: '回避', color: '#7EE0B5' });
        if (defender.side === 'ally') {
          if (defender.mods.uniqueKeys.includes('evade_counter_boost')) {
            defender.ult = Math.min(100, defender.ult + 16);
            defender.nextGuaranteeCrit = true;
          }
          if (defender.charId === 'rion' && attacker.alive) {
            this._dealDamage(defender, attacker, defender.atk * 0.85, { type: 'chain', skillName: '疾風反撃' });
          }
          const mist = this.allies.find((x) => x.alive && x.charId === 'mist');
          if (mist) this._healUnit(mist, defender, defender.maxHp * 0.06, '霧庇護');
        }
        return 0;
      }
    }

    // 属性相性
    const rel = getElementRelation(attacker.element, defender.element);
    let elemMult = rel.dmgMult;
    if (attacker.side === 'ally') {
      if (attacker.mods.elemMastery && rel.tag === 'advantage') elemMult += attacker.mods.elemMastery;
      if (rel.tag === 'disadvantage' && (attacker.mods.uniqueKeys.includes('ignore_elem_pen') || this.allies.some((x) => x.alive && x.mods.starMods.negateDisadvantage))) {
        elemMult = 1.0;
      }
      if (rel.tag === 'mutual' && this.synergy.activeBonds.some((b) => b.id === 'eclipse_duality')) {
        elemMult = 1.28;
      }
    }
    if (defender.side === 'ally' && rel.tag === 'mutual' && this.synergy.activeBonds.some((b) => b.id === 'eclipse_duality')) {
      elemMult = 1.0;
    }

    // 攻撃/防御/バフ/デバフ計算
    let dmg = rawBase * elemMult;
    if (attacker.statuses.atk_up) dmg *= 1.22;
    if (attacker.statuses.atk_down) dmg *= 0.82;
    if (defender.statuses.vuln) dmg *= (1 + 0.16 * defender.statuses.vuln.stacks);
    if (defender.statuses.broken) dmg *= 1.35;

    if (attacker.side === 'ally') {
      dmg *= (1 + (attacker.mods.dmgPct || 0));
      dmg *= this.shackleMods.allyDmgMult;
      if (attacker.mods.openingBurst && this.elapsed <= attacker.mods.openingBurst.sec) dmg *= (1 + attacker.mods.openingBurst.dmg);
      if (this.synergy.formation.effects?.openingSec && this.elapsed <= this.synergy.formation.effects.openingSec) {
        dmg *= (1 + (this.synergy.formation.effects.openingDmg || 0));
      }
      if (this.synergy.formation.effects?.debuffScalePer) {
        dmg *= (1 + Math.min(0.3, this._countDebuffs(defender) * this.synergy.formation.effects.debuffScalePer));
      }
      if (attacker.charId === 'cain' && defender.statuses.burn) dmg *= 1.24;
      if (attacker.mods.crestSet4.includes('crest_inferno') && defender.statuses.burn) dmg *= 1.25;
      if (attacker.mods.crestSet4.includes('crest_abyss')) dmg *= (1 + Math.min(0.45, this._countDebuffs(defender) * 0.09));
      if (attacker.mods.crestSet4.includes('crest_mecha') && attacker.shield > 0) dmg *= 1.18;
      if (opts.vsShieldBonus && defender.shield > 0) dmg *= (1 + opts.vsShieldBonus);
      if ((opts.executeBonus || attacker.mods.executeBonus) && defender.hp / defender.maxHp < 0.5) {
        dmg *= (1 + (opts.executeBonus || 0) + (attacker.mods.executeBonus || 0));
      }
      if (attacker.mods.uniqueKeys.includes('execute_burst') && defender.hp / defender.maxHp < 0.45) dmg *= 1.4;
      if (attacker.mods.uniqueKeys.includes('self_debuff_power')) {
        const totalDeb = [...this.allies, ...this.enemies].reduce((s, u) => s + this._countDebuffs(u), 0);
        dmg *= (1 + Math.min(0.4, totalDeb * 0.05));
      }
    }

    // 防御軽減
    let effDef = defender.defStat;
    if (defender.statuses.def_up) effDef *= 1.25;
    if (defender.statuses.def_down) effDef *= Math.max(0.4, 1 - 0.2 * defender.statuses.def_down.stacks);
    const totalPen = Math.min(0.92, (attacker.pen || 0) + (opts.ignoreDef || 0));
    effDef *= (1 - totalPen);
    const defMitigation = 260 / (260 + Math.max(0, effDef));
    const preMit = dmg;
    dmg *= defMitigation;

    // 被ダメ軽減（タンク・陣形・枷）
    if (defender.side === 'ally') {
      const cut = Math.min(0.65, (defender.mods.dmgCut || 0) + (defender.auraDmgCut || 0) + (defender.shield > 0 && defender.charId === 'gard' ? 0.22 : 0));
      dmg *= (1 - cut);
      dmg *= (1 + (defender.mods.takenAdd || 0) + (this.synergy.formation.effects?.allTakenAdd || 0));
      dmg *= this.shackleMods.allyTakenMult;
      if (defender.charId === 'olga' && dmg > defender.maxHp * 0.12) dmg *= 0.7;
    }

    // 会心判定
    let isCrit = false;
    if (!opts.noCrit) {
      let critRate = (attacker.crit || 0.08) + (opts.bonusCrit || 0);
      if (attacker.statuses.crit_up) critRate += 0.2;
      if (attacker.nextGuaranteeCrit) {
        critRate = 1.0;
        attacker.nextGuaranteeCrit = false;
      }
      if (Math.random() < Math.min(1, critRate)) {
        isCrit = true;
        let cdmg = attacker.critDmg || 1.5;
        if (attacker.charId === 'apollo') cdmg += attacker.pen;
        dmg *= cdmg;
      }
    }

    const finalDmg = Math.max(1, Math.round(dmg * (0.95 + Math.random() * 0.1)));
    const mitigated = Math.max(0, Math.round(preMit - finalDmg));

    // シールド吸収
    let hpLoss = finalDmg;
    let absorbed = 0;
    if (defender.shield > 0) {
      absorbed = Math.min(defender.shield, hpLoss);
      defender.shield -= absorbed;
      hpLoss -= absorbed;
    }

    // HP減少（模擬試験ダミーはHP1で踏みとどまる）
    if (defender.isDummy) {
      defender.hp = Math.max(1, defender.hp - hpLoss);
    } else {
      defender.hp -= hpLoss;
    }

    // 致死耐え判定（不屈・星脈・汎用アビ）
    if (defender.hp <= 0 && !defender.isDummy) {
      if (defender.statuses.revive) {
        delete defender.statuses.revive;
        const arte = this.allies.find((x) => x.charId === 'arte' && x.mods.belovedUnlocked);
        defender.hp = Math.round(defender.maxHp * (arte ? 0.4 : 0.25));
        if (arte) this._addShield(arte, defender, Math.round(defender.maxHp * 0.2));
        this._addLog('癒', defender.name, defender.side, '不屈発動', defender.hp, '生還');
      } else if (defender.side === 'ally' && !defender.cheatDeathUsed && defender.mods.cheatDeath > 0) {
        defender.cheatDeathUsed = true;
        defender.hp = Math.round(defender.maxHp * defender.mods.cheatDeath);
        this._addShield(defender, defender, Math.round(defender.maxHp * 0.2));
        this._addLog('癒', defender.name, defender.side, '不屈の楔', defender.hp, '生還');
      } else {
        defender.hp = 0;
        defender.alive = false;
        defender.cast = null;
        defender.stateText = '戦闘不能';
        if (defender.side === 'ally') this.allyDeathCount += 1;
        this._addLog('決', defender.name, defender.side, defender.side === 'enemy' ? '敵撃破' : '味方脱落', 0, defender.side === 'enemy' ? '討伐' : '脱落');
        if (attacker.side === 'ally' && attacker.mods.uniqueKeys.includes('execute_burst')) {
          attacker.skillCd = 0;
        }
      }
    }

    // メトリクス集計
    if (attacker.side === 'ally' && attacker.metrics) {
      const m = attacker.metrics;
      m.totalDamage += finalDmg;
      const tKey = opts.type || 'basic';
      m.byType[tKey] = (m.byType[tKey] || 0) + finalDmg;
      const sName = opts.skillName || '攻撃';
      m.bySkill[sName] = (m.bySkill[sName] || 0) + finalDmg;
      m.hits += 1;
      if (isCrit) m.crits += 1;
    }
    if (defender.side === 'ally' && defender.metrics) {
      defender.metrics.totalTaken += hpLoss;
      defender.metrics.shieldAbsorbed += absorbed;
      defender.metrics.mitigated += mitigated;
    }

    // 吸血回復
    const drainRate = (opts.drain || 0) + (attacker.side === 'ally' ? (attacker.mods.drain || 0) + (attacker.charId === 'fen' ? 0.15 : 0) : 0);
    if (drainRate > 0 && attacker.alive && finalDmg > 0) {
      this._healUnit(attacker, attacker, finalDmg * drainRate, '吸血');
    }

    // ビジュアル＆音＆ログ
    if (opts.type !== 'dot') {
      soundEngine.playHit(isCrit, attacker.element);
      this.visualEvents.push({
        type: 'attack',
        from: attacker.uid,
        to: defender.uid,
        element: attacker.element,
        damage: finalDmg,
        isCrit,
        relTag: rel.tag,
      });
    }
    const tag = isCrit ? '会心' : rel.tag === 'advantage' ? '有利' : rel.tag === 'disadvantage' ? '不利' : opts.type === 'dot' ? '継続' : '';
    this._addLog(attacker.side === 'ally' ? '攻' : '被', attacker.name, attacker.side, opts.skillName || '攻撃', finalDmg, tag);

    // 砕氷追撃（凍結中の敵に会心または高貫通）
    if (attacker.side === 'ally' && defender.alive && defender.statuses.freeze && (isCrit || totalPen >= 0.25) && opts.type !== 'chain') {
      const luna = this.allies.find((x) => x.alive && x.charId === 'luna');
      if (luna) {
        this._dealDamage(luna, defender, luna.atk * 1.25, { type: 'chain', skillName: '砕氷追撃', ignoreDef: 0.35 });
        this._applyStatus(luna, defender, 'def_down', 5, 0.85);
      }
    }
    // 砕氷結晶鏡ユニーク
    if (attacker.side === 'ally' && defender.alive && this._isStunnedOrStopped(defender) && attacker.mods.uniqueKeys.includes('cc_extra_hit') && opts.type !== 'chain') {
      this._dealDamage(attacker, defender, attacker.atk * 0.95, { type: 'chain', skillName: '結晶鏡追撃', ignoreDef: 0.65 });
    }

    // 会心時ペット連動＆リオン追撃
    if (attacker.side === 'ally' && isCrit && opts.type !== 'pet' && opts.type !== 'chain') {
      if (attacker.mods.petDef?.trigger === 'on_crit' && attacker.petCd <= 0) {
        this._triggerPet(attacker, defender);
      }
      if (attacker.charId === 'rion' && defender.alive) {
        const ch = attacker.mods.belovedUnlocked ? 0.65 : 0.35;
        if (Math.random() < ch) {
          this._dealDamage(attacker, defender, attacker.atk * 0.85, { type: 'chain', skillName: '疾風追撃' });
        }
      }
    }

    // 被弾時反撃＆ペット連動＆殉護鎧
    if (defender.side === 'ally' && defender.alive && attacker.alive && opts.type !== 'dot' && opts.type !== 'chain') {
      const thorns = (defender.mods.thornsDef || 0) + (defender.charId === 'igna' ? 0.65 : defender.charId === 'solis' ? 0.7 : 0);
      if (thorns > 0) {
        this._dealDamage(defender, attacker, defender.defStat * thorns, { type: 'chain', skillName: '反撃' });
        if (defender.charId === 'igna') this._applyStatus(defender, attacker, 'burn', 5, 0.75, defender.atk * 0.3);
      }
      if (defender.mods.petDef?.trigger === 'on_heal_or_hit' && defender.petCd <= 0) {
        this._triggerPet(defender, attacker);
      }
      if (defender.mods.uniqueKeys.includes('low_hp_team_shield') && defender.martyrUsed < 2 && defender.hp / defender.maxHp < 0.5) {
        defender.martyrUsed += 1;
        for (const al of this.allies.filter((x) => x.alive)) this._addShield(defender, al, Math.round(defender.maxHp * 0.22));
      }
    }

    // 覇者HP50%フェーズ移行チェック
    if (defender.side === 'enemy' && defender.alive && defender.phase === 1 && defender.def.phase2 && defender.hp / defender.maxHp <= 0.5) {
      this._enterPhase2(defender);
    }

    return finalDmg;
  }

  _enterPhase2(boss) {
    boss.phase = 2;
    const p2 = boss.def.phase2;
    if (p2.atkMult) boss.atk = Math.round(boss.atk * p2.atkMult);
    if (p2.defMult) boss.defStat = Math.round(boss.defStat * p2.defMult);
    if (p2.spdMult) boss.spd = Math.round(boss.spd * p2.spdMult);
    if (p2.phaseShield) this._addShield(boss, boss, Math.round(boss.maxHp * p2.phaseShield));
    this.banner = { text: `第二形態：${p2.name}`, sub: p2.desc, color: '#D93829', timer: 2.8 };
    this._addLog('異', boss.name, 'enemy', p2.name, 0, '形態変化');
    this.visualEvents.push({ type: 'phase', text: p2.name, color: '#D93829' });
    soundEngine.playBreak();
  }

  _triggerBreak(attacker, target) {
    target.cast = null;
    target.atb = 0;
    const ext = this.synergy.activeBonds.some((b) => b.id === 'human_wisdom') ? 1.5 : 0;
    target.statuses.broken = { id: 'broken', dur: 5.0 + ext, stacks: 1, source: attacker };
    target.stateText = '崩壊';
    this.totalBreaks += 1;
    if (attacker.metrics) attacker.metrics.breaks += 1;
    soundEngine.playBreak();
    this._addLog('異', attacker.name, 'ally', `詠唱破砕:${target.name.slice(0, 4)}`, 0, 'BREAK');
    this.visualEvents.push({ type: 'break', target: target.uid, text: 'BREAK!' });

    // ブレイク連動（零律の鎖環・ルナ・ゼファ・因果解析・ペット）
    for (const al of this.allies.filter((x) => x.alive)) {
      if (al.mods.uniqueKeys.includes('break_team_accel')) {
        for (const m of this.allies) {
          m.skillCd = Math.max(0, m.skillCd - 2.0);
          m.ult = Math.min(100, m.ult + 20);
        }
      }
      if (al.mods.belovedUnlocked && al.charId === 'luna') {
        for (const m of this.allies) m.atb = Math.min(98, m.atb + 15);
      }
      if (al.mods.petDef?.trigger === 'on_break' && al.petCd <= 0) {
        this._triggerPet(al, target);
      }
    }
    if (attacker.charId === 'zepha') {
      attacker.ult = Math.min(100, attacker.ult + 30);
      if (attacker.mods.belovedUnlocked) {
        this._applyStatus(attacker, target, 'def_down', 7, 1.0);
        this._applyStatus(attacker, target, 'vuln', 7, 1.0);
      }
    }
    if (this.synergy.activeBonds.some((b) => b.id === 'causal_analysis')) {
      for (const m of this.allies) m.atb = Math.min(98, m.atb + 18);
    }
  }

  _detonateStatus(attacker, target, stId) {
    const st = target.statuses[stId];
    if (!st || !target.alive) return;
    let mult = 2.2;
    if (attacker.mods.belovedUnlocked && attacker.charId === 'cain') mult += 0.6;
    if (this.synergy.activeBonds.some((b) => b.id === 'crimson_azure')) mult += 0.25;
    const raw = (st.power || 70) * st.stacks * Math.max(1.5, st.dur) * mult * 0.55;
    delete target.statuses[stId];
    this._dealDamage(attacker, target, raw, { type: 'chain', skillName: stId === 'burn' ? '爆燃起爆' : '毒蝕起爆', ignoreDef: 0.45 });
    if (attacker.charId === 'cain') attacker.ult = Math.min(100, attacker.ult + 18);
  }

  _accelerateDots(attacker, target) {
    for (const stId of ['burn', 'poison', 'erode']) {
      const st = target.statuses[stId];
      if (!st) continue;
      this._dealDamage(attacker, target, (st.power || 65) * st.stacks * 1.15, { type: 'dot', skillName: '継続誘発', ignoreDef: 0.5, noCrit: true });
    }
  }

  _triggerPet(owner, target) {
    const pet = owner.mods.petDef;
    if (!pet || !owner.alive) return;
    owner.petCd = pet.cd;
    const repeats = owner.mods.uniqueKeys.includes('pet_overdrive') ? 2 : 1;
    const pMult = (1 + (owner.mods.petBoost || 0)) * (owner.mods.uniqueKeys.includes('pet_overdrive') ? 1.55 : 1.0);

    for (let r = 0; r < repeats; r++) {
      const aliveEnemies = this.enemies.filter((e) => e.alive);
      const aliveAllies = this.allies.filter((a) => a.alive);
      const tgt = target && target.alive ? target : aliveEnemies[0];

      if (pet.id === 'pet_ember_fox' && tgt) {
        this._dealDamage(owner, tgt, owner.atk * 0.95 * pMult, { type: 'pet', skillName: pet.skillName });
        this._applyStatus(owner, tgt, 'burn', 5, 0.9, owner.atk * 0.35);
      } else if (pet.id === 'pet_dew_spirit') {
        const low = [...aliveAllies].sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp)[0];
        if (low) {
          this._healUnit(owner, low, low.maxHp * 0.09 * pMult, pet.skillName);
          this._cleanseDebuffs(owner, low, 1);
        }
      } else if (pet.id === 'pet_gale_owl') {
        owner.atb = Math.min(98, owner.atb + 16);
        this._applyStatus(owner, owner, 'spd_up', 4, 1.0);
      } else if (pet.id === 'pet_iron_beetle') {
        this._addShield(owner, owner, Math.round(owner.maxHp * 0.14 * pMult));
      } else if (pet.id === 'pet_star_moth') {
        for (const al of aliveAllies) {
          al.ult = Math.min(100, al.ult + 14);
          this._applyStatus(owner, al, 'atk_up', 5, 1.0);
        }
      } else if (pet.id === 'pet_shadow_crow' && tgt) {
        this._dealDamage(owner, tgt, owner.atk * 1.1 * pMult, { type: 'pet', skillName: pet.skillName });
        this._applyStatus(owner, tgt, 'poison', 6, 0.9, owner.atk * 0.32);
      } else if (pet.id === 'pet_frost_lynx' && tgt) {
        this._dealDamage(owner, tgt, owner.atk * 1.65 * pMult, { type: 'pet', skillName: pet.skillName });
        this._applyStatus(owner, tgt, 'freeze', 1.8, 0.85);
      } else if (pet.id === 'pet_magma_drake') {
        for (const en of aliveEnemies) {
          this._dealDamage(owner, en, owner.atk * 1.15 * pMult, { type: 'pet', skillName: pet.skillName });
          if (en.statuses.burn) this._detonateStatus(owner, en, 'burn');
        }
      } else if (pet.id === 'pet_chrono_hare') {
        for (const al of aliveAllies) al.skillCd = Math.max(0, al.skillCd - 0.8);
        if (tgt) tgt.atb = Math.max(0, tgt.atb - 12);
      } else if (pet.id === 'pet_seraph_orb') {
        for (const al of aliveAllies) {
          this._addShield(owner, al, Math.round(al.maxHp * 0.1 * pMult));
          this._healUnit(owner, al, al.maxHp * 0.06 * pMult, pet.skillName);
        }
      } else if (pet.id === 'pet_abyss_hound' && tgt) {
        this._dealDamage(owner, tgt, owner.atk * 1.35 * pMult, { type: 'pet', skillName: pet.skillName, drain: 0.35 });
      } else if (pet.id === 'pet_sylph_butterfly') {
        for (const al of aliveAllies) {
          this._applyStatus(owner, al, 'evade', 5, 1.0);
          this._applyStatus(owner, al, 'crit_up', 6, 1.0);
          al.atb = Math.min(98, al.atb + 18);
        }
      }
      this.visualEvents.push({ type: 'pet', from: owner.uid, to: tgt?.uid || owner.uid, element: pet.element, text: pet.skillName });
    }
  }

  _applyStatus(source, target, statusId, dur, chance = 1.0, power = 60) {
    if (!target || !target.alive) return false;
    const def = STATUS_DEFS[statusId];
    if (!def) return false;

    const isHarmful = def.kind === 'debuff' || def.kind === 'cc';
    if (isHarmful) {
      const rate = Math.max(0.15, Math.min(1.0, chance + (source?.acc || 0) - (target.res || 0)));
      if (Math.random() > rate) return false;
    }

    let finalDur = dur;
    if (source?.side === 'ally') {
      if (isHarmful) finalDur += (source.mods.debuffDurAdd || 0);
      if (def.kind === 'cc') finalDur += (source.mods.ccDurBonus || 0);
      if (isHarmful && this.synergy.activeBonds.some((b) => b.id === 'abyss_twin')) finalDur += 2.0;
    }

    const prev = target.statuses[statusId];
    if (prev) {
      prev.dur = Math.max(prev.dur, finalDur);
      prev.stacks = Math.min(def.maxStack, prev.stacks + 1);
      prev.power = Math.max(prev.power || 0, power);
    } else {
      target.statuses[statusId] = { id: statusId, dur: finalDur, stacks: 1, power, source };
    }

    if (source?.side === 'ally' && source.metrics) {
      if (def.kind === 'buff') source.metrics.buffApplied += 1;
      if (def.kind === 'cc' || def.kind === 'debuff') source.metrics.ccApplied += 1;
    }

    // 爆燃の機関炉（ユニーク：火傷3層で全体爆燃）
    if (statusId === 'burn' && target.side === 'enemy' && target.statuses.burn?.stacks >= 3 && source?.mods?.uniqueKeys?.includes('burn_triple_nova')) {
      for (const en of this.enemies.filter((x) => x.alive)) {
        this._dealDamage(source, en, source.atk * 1.9, { type: 'chain', skillName: '炉心全体爆燃', ignoreDef: 0.4 });
      }
      target.statuses.burn.stacks = 1;
    }

    // 弱体付与時ペット連動（冥影烏）
    if (isHarmful && source?.side === 'ally' && source.mods.petDef?.trigger === 'on_debuff' && source.petCd <= 0) {
      this._triggerPet(source, target);
    }

    // 詠唱中へCC命中すればブレイク
    if (def.kind === 'cc' && target.side === 'enemy' && target.cast) {
      this._triggerBreak(source, target);
    }
    return true;
  }

  _healUnit(source, target, rawAmt, skillName = '回復') {
    if (!target || !target.alive) return 0;
    let mult = 1.0;
    if (source?.side === 'ally') {
      mult += (source.mods.healPct || 0) + (this.synergy.formation.effects?.allHealShield || 0);
      if (source.charId === 'celes' && target.hp / target.maxHp < 0.5) mult += 0.35;
      if (source.mods.belovedUnlocked && source.charId === 'celes') mult += 0.22;
      mult *= this.shackleMods.allyHealMult;
    }
    if (target.statuses.anti_heal) mult *= 0.35;
    if (target.side === 'ally' && target.mods.healTakenPenalty) mult *= (1 + target.mods.healTakenPenalty);

    const amount = Math.max(1, Math.round(rawAmt * Math.max(0.1, mult)));
    const missing = target.maxHp - target.hp;
    const actual = Math.min(missing, amount);
    const over = Math.max(0, amount - actual);
    target.hp += actual;

    // 過剰回復→シールド変換（逆転の天秤・蒼雫の聖杯・夜牙の首輪）
    if (over > 0 && source?.side === 'ally') {
      let conv = 0;
      if (source.mods.uniqueKeys.includes('overheal_to_shield')) conv = Math.max(conv, 0.85);
      if (source.mods.belovedUnlocked && source.charId === 'celes') conv = Math.max(conv, 0.45);
      if (source.mods.belovedUnlocked && source.charId === 'fen') conv = Math.max(conv, 0.6);
      if (conv > 0) this._addShield(source, target, Math.round(over * conv));
    }

    // 宿縁：紅蓮と蒼雫の誓い（回復を受けると次撃必中会心）
    if (source?.side === 'ally' && target.side === 'ally' && this.synergy.activeBonds.some((b) => b.id === 'crimson_azure')) {
      target.nextGuaranteeCrit = true;
    }

    if (source?.side === 'ally' && source.metrics) {
      source.metrics.totalHealed += actual;
      const key = `癒:${skillName}`;
      source.metrics.bySkill[key] = (source.metrics.bySkill[key] || 0) + actual;
    }
    if (actual > 0) {
      soundEngine.playHeal();
      this._addLog('癒', source?.name || target.name, target.side, skillName, actual, '回復');
      this.visualEvents.push({ type: 'float', target: target.uid, text: `+${actual}`, color: '#4EC28F' });
    }
    return actual;
  }

  _addShield(source, target, rawAmt) {
    if (!target || !target.alive) return;
    let mult = 1.0;
    if (source?.side === 'ally') {
      mult += (source.mods.shieldPct || 0) + (this.synergy.formation.effects?.allHealShield || 0);
      if (source.mods.belovedUnlocked && source.charId === 'gard') mult += 0.28;
    }
    const amt = Math.max(1, Math.round(rawAmt * mult));
    target.shield = Math.min(Math.round(target.maxHp * 1.2), target.shield + amt);
  }

  _cleanseDebuffs(source, target, count) {
    let removed = 0;
    for (const key of Object.keys(target.statuses)) {
      if (removed >= count) break;
      const def = STATUS_DEFS[key];
      if (def && (def.kind === 'debuff' || def.kind === 'cc')) {
        delete target.statuses[key];
        removed += 1;
      }
    }
    if (removed > 0 && source?.charId === 'celes') {
      source.ult = Math.min(100, source.ult + 12 * removed);
    }
  }

  _dispelBuffs(source, target, count) {
    let removed = 0;
    for (const key of Object.keys(target.statuses)) {
      if (removed >= count) break;
      const def = STATUS_DEFS[key];
      if (def && def.kind === 'buff') {
        delete target.statuses[key];
        removed += 1;
      }
    }
    if (removed > 0) {
      this._addLog('異', source.name, 'ally', '強化解除', removed, '剥離');
      if (source.mods?.belovedUnlocked && source.charId === 'zenon') {
        this._dealDamage(source, target, source.atk * 1.1 * removed, { type: 'chain', skillName: '解析追撃', ignoreDef: 0.7 });
      }
      if (this.synergy.activeBonds.some((b) => b.id === 'causal_analysis')) {
        for (const al of this.allies) al.atb = Math.min(98, al.atb + 18);
      }
    }
  }

  _countDebuffs(u) {
    let n = 0;
    for (const key of Object.keys(u.statuses)) {
      const def = STATUS_DEFS[key];
      if (def && (def.kind === 'debuff' || def.kind === 'cc')) n += 1;
    }
    return n;
  }

  _checkEndCondition() {
    const anyAlly = this.allies.some((a) => a.alive);
    if (!anyAlly) {
      this._finish('defeat');
      return true;
    }
    if (this.context.mode === 'trial' && this.context.trial.rule?.noDeath && this.allyDeathCount > 0) {
      this._addLog('異', '制約', 'enemy', '戦闘不能発生', 0, '失敗');
      this._finish('defeat');
      return true;
    }
    const anyEnemy = this.enemies.some((e) => e.alive);
    if (!anyEnemy) {
      if (this.waveIndex + 1 < this.totalWaves) {
        // 五柱の儀：次WaveへHP/奥義ゲージ引き継ぎ＋12%微回復
        for (const al of this.allies.filter((x) => x.alive)) {
          al.hp = Math.min(al.maxHp, al.hp + Math.round(al.maxHp * 0.12));
        }
        this._spawnWave(this.waveIndex + 1);
        const wName = this.context.pillars.waves[this.waveIndex].name;
        this.banner = { text: `${wName} 顕現`, sub: `${this.waveIndex + 1} / ${this.totalWaves} 連戦`, color: '#C8A86B', timer: 2.2 };
        this._addLog('異', '五柱', 'enemy', `${wName}出現`, 0, '連戦');
        return false;
      }
      this._finish('victory');
      return true;
    }
    return false;
  }

  _finish(result) {
    this.finished = true;
    this.result = result;
    this.banner = null;
    if (result === 'victory' || result === 'sim_done') {
      soundEngine.playVictory();
    } else {
      soundEngine.playDefeat();
    }
  }

  _addLog(cat, actor, side, action, value, tag) {
    this.logSeq += 1;
    this.logs.push({
      seq: this.logSeq,
      sec: this.elapsed.toFixed(1),
      cat, // '攻' | '被' | '癒' | '異' | '決'
      actor: actor.slice(0, 6),
      side,
      action: action.slice(0, 10),
      value: value || 0,
      tag: (tag || '').slice(0, 5),
    });
    if (this.logs.length > GAME_LIMITS.MAX_LOG_ENTRIES) {
      this.logs.shift();
    }
  }

  popVisualEvents() {
    if (this.visualEvents.length === 0) return [];
    const copy = this.visualEvents;
    this.visualEvents = [];
    return copy;
  }

  getSummary() {
    const sec = Math.max(0.5, this.elapsed);
    const teamTotalDamage = this.allies.reduce((s, a) => s + a.metrics.totalDamage, 0);
    const teamTotalHeal = this.allies.reduce((s, a) => s + a.metrics.totalHealed, 0);
    return {
      result: this.result,
      elapsed: this.elapsed,
      teamTotalDamage,
      teamDps: teamTotalDamage / sec,
      teamTotalHeal,
      teamHps: teamTotalHeal / sec,
      totalBreaks: this.totalBreaks,
      allies: this.allies.map((a) => ({
        charId: a.charId,
        name: a.name,
        element: a.element,
        role: a.role,
        alive: a.alive,
        totalDamage: a.metrics.totalDamage,
        dps: a.metrics.totalDamage / sec,
        share: teamTotalDamage > 0 ? a.metrics.totalDamage / teamTotalDamage : 0,
        byType: { ...a.metrics.byType },
        bySkill: { ...a.metrics.bySkill },
        totalTaken: a.metrics.totalTaken,
        shieldAbsorbed: a.metrics.shieldAbsorbed,
        mitigated: a.metrics.mitigated,
        totalHealed: a.metrics.totalHealed,
        hps: a.metrics.totalHealed / sec,
        buffApplied: a.metrics.buffApplied,
        ccApplied: a.metrics.ccApplied,
        breaks: a.metrics.breaks,
        critRate: a.metrics.hits > 0 ? a.metrics.crits / a.metrics.hits : 0,
      })),
    };
  }
}

export const combatEngine = new CombatEngine();
