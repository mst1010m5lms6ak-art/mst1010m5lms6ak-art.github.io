(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 完全フルオートリアルタイム戦闘エンジン
  // 全キャラのリアルタイム状態（行動フェーズ・詠唱進捗・バフ/デバフ・AI判断）を常時維持
  const MAX_LOGS = 45;
  let allies = [];
  let enemies = [];
  let currentWave = null;
  let waveTimer = 0;
  let transitionDelay = 0;
  let comboCount = 0;
  let comboTimer = 0;
  let battleTime = 0;
  let totalWaveDamage = 0;
  const logs = [];
  const visualQueue = []; // CanvasRenderer が消費する演出イベント

  function pushLog(text, kind) {
    const m = Math.floor(battleTime / 60).toString().padStart(2, '0');
    const s = Math.floor(battleTime % 60).toString().padStart(2, '0');
    logs.unshift({ time: m + ':' + s, text: text, kind: kind || 'normal', id: Math.random() });
    if (logs.length > MAX_LOGS) logs.pop();
  }

  function pushFx(ev) {
    if (visualQueue.length < 120) visualQueue.push(ev);
  }

  function consumeFxQueue() {
    if (visualQueue.length === 0) return [];
    return visualQueue.splice(0, visualQueue.length);
  }

  function buildAlliesFromState() {
    const entries = NS.State.getPartyEntries();
    const out = [];
    for (let i = 0; i < entries.length; i++) {
      const e = entries[i];
      const st = NS.State.computeCharStats(e.id);
      if (!st) continue;
      // 画面左側 3x3 座標（3行が狭小画面でも接触しない均等間隔 0.25 / 0.53 / 0.81）
      const nx = 0.09 + e.col * 0.135;
      const ny = 0.25 + e.row * 0.28;
      const u = {
        uid: 'a_' + e.id,
        charId: e.id,
        name: e.def.name,
        realm: e.def.realm,
        role: e.def.role,
        def: e.def,
        owned: e.owned,
        stats: st,
        side: 'ally',
        cell: e.cell,
        homeX: nx,
        homeY: ny,
        x: nx,
        y: ny,
        hp: st.hp,
        maxHp: st.hp,
        shield: 0,
        sp: 25,
        gauge: 20 + i * 14,
        casting: false,
        castTimer: 0,
        castDuration: 0.72,
        castSkillName: '',
        actionAnim: 0,
        hitFlash: 0,
        rampStacks: 0,
        statuses: Object.create(null), // { id: { dur, stacks } }
        stateText: '待機',
        stateType: 'idle',
        aiNote: '戦況監視',
        alive: true
      };
      // 開幕結界パッシブ
      if (e.def.passive.type === 'start_shield') {
        u.shield = u.maxHp * e.def.passive.val;
        u.statuses.shield = { dur: 8, stacks: 1 };
      }
      out.push(u);
    }
    // 味方全員へ開幕結界を持つキャラ（ベリル）がいる場合の共有
    const hasStartShield = out.find((a) => a.def.passive.type === 'start_shield');
    if (hasStartShield) {
      for (let i = 0; i < out.length; i++) {
        out[i].shield = Math.max(out[i].shield, out[i].maxHp * hasStartShield.def.passive.val);
        out[i].statuses.shield = { dur: 8, stacks: 1 };
      }
    }
    return out;
  }

  function startWave(floorOverride, keepAllyHp) {
    const S = NS.State.get();
    if (!S) return;
    const f = floorOverride !== undefined ? Math.max(1, Math.floor(floorOverride)) : S.floor;
    S.floor = f;
    currentWave = NS.Realms.buildWave(f);
    waveTimer = 0;
    transitionDelay = 0;
    totalWaveDamage = 0;

    // 味方構築またはステ同期
    if (!keepAllyHp || allies.length === 0) {
      allies = buildAlliesFromState();
    } else {
      const fresh = buildAlliesFromState();
      for (let i = 0; i < fresh.length; i++) {
        const old = allies.find((a) => a.charId === fresh[i].charId);
        if (old && old.alive) {
          const hpRatio = Math.min(1, old.hp / Math.max(1, old.maxHp));
          fresh[i].hp = Math.min(fresh[i].maxHp, fresh[i].maxHp * Math.min(1, hpRatio + 0.35)); // 層突破時に35%回復
          fresh[i].sp = Math.min(100, old.sp + 12);
        }
      }
      allies = fresh;
    }

    // 敵生成（画面右側・上端ティッカー帯を避けた 0.29..0.78 帯）
    enemies = currentWave.enemies.map(function (ed, idx) {
      const total = currentWave.enemies.length;
      const nx = ed.isBoss ? 0.80 : (0.67 + (idx % 2) * 0.14);
      const ny = total === 1 ? 0.54 : (0.29 + (idx / Math.max(1, total - 1)) * 0.49);
      S.discoveredEnemies[ed.name] = true;
      return {
        uid: ed.uid,
        name: ed.name,
        realm: ed.realm,
        isBoss: ed.isBoss,
        side: 'enemy',
        homeX: nx,
        homeY: ny,
        x: nx,
        y: ny,
        hp: ed.maxHp,
        maxHp: ed.maxHp,
        shield: 0,
        sp: 0,
        atk: ed.atk,
        spd: ed.spd,
        gauge: 10 + idx * 12,
        casting: false,
        castTimer: 0,
        castDuration: 0.9,
        actionAnim: 0,
        hitFlash: 0,
        statuses: Object.create(null),
        stateText: ed.isBoss ? '強敵降臨' : '接近',
        stateType: 'idle',
        alive: true
      };
    });

    if (logs.length === 0) {
      pushLog('部隊観測を開始：第' + f + '層（法則：' + currentWave.mutator.name + '）', 'normal');
      pushLog('画面下半分を左右スワイプで機能切替、編成や遺物装着はグリップから直配置可能です', 'drop');
    }
    if (currentWave.isBoss) {
      pushLog('【強敵出現】第' + f + '層 ' + enemies[0].name + ' と交戦開始', 'boss');
      pushFx({ type: 'banner', text: 'BOSS // 第' + f + '層 ' + enemies[0].name, color: '#ff4757' });
    }
  }

  function syncPartyChanges() {
    allies = buildAlliesFromState();
  }

  function applyStatus(target, statusId, dur) {
    if (!target || !target.alive || !NS.Config.STATUSES[statusId]) return;
    const prev = target.statuses[statusId];
    if (prev) {
      prev.dur = Math.max(prev.dur, dur);
      prev.stacks = Math.min(5, prev.stacks + 1);
    } else {
      target.statuses[statusId] = { dur: dur, stacks: 1 };
    }
    if (statusId === 'shield') {
      target.shield = Math.max(target.shield, target.maxHp * 0.28);
    }
  }

  function countDebuffs(unit) {
    let c = 0;
    const keys = Object.keys(unit.statuses);
    for (let i = 0; i < keys.length; i++) {
      if (NS.Config.STATUSES[keys[i]] && NS.Config.STATUSES[keys[i]].type === 'debuff') c++;
    }
    return c;
  }

  // ガンビットAI判定（3段階の条件を評価し行動方針＆判断理由を返す）
  function evaluateGambit(ally, aliveEnemies, aliveAllies) {
    const gambits = ally.owned.gambits || [];
    const lowAlly = aliveAllies.find((a) => a.hp / a.maxHp < 0.50);
    const hasBoss = aliveEnemies.some((e) => e.isBoss);
    const lowEnemy = aliveEnemies.find((e) => e.hp / e.maxHp < 0.35);
    const hasAnyBuff = Object.keys(ally.statuses).some((k) => NS.Config.STATUSES[k] && NS.Config.STATUSES[k].type === 'buff');

    for (let i = 0; i < gambits.length; i++) {
      const g = gambits[i];
      let matched = false;
      if (g.cond === 'always') matched = true;
      else if (g.cond === 'sp_full' && ally.sp >= 100) matched = true;
      else if (g.cond === 'ally_low' && Boolean(lowAlly)) matched = true;
      else if (g.cond === 'self_low' && ally.hp / ally.maxHp < 0.45) matched = true;
      else if (g.cond === 'boss' && hasBoss) matched = true;
      else if (g.cond === 'multi_3' && aliveEnemies.length >= 3) matched = true;
      else if (g.cond === 'enemy_low' && Boolean(lowEnemy)) matched = true;
      else if (g.cond === 'no_buff' && !hasAnyBuff) matched = true;

      if (matched) {
        const cDef = NS.Config.GAMBIT_CONDITIONS.find((x) => x.id === g.cond);
        const aDef = NS.Config.GAMBIT_ACTIONS.find((x) => x.id === g.action);
        ally.aiNote = (cDef ? cDef.label : '') + '→' + (aDef ? aDef.label : '');
        return g.action;
      }
    }
    ally.aiNote = '自動判断';
    return 'auto_smart';
  }

  function pickEnemyTarget(action, aliveEnemies) {
    if (aliveEnemies.length === 0) return null;
    if (action === 'focus_boss') {
      const b = aliveEnemies.find((e) => e.isBoss);
      if (b) return b;
    }
    if (action === 'focus_lowest') {
      let best = aliveEnemies[0];
      for (let i = 1; i < aliveEnemies.length; i++) {
        if (aliveEnemies[i].hp < best.hp) best = aliveEnemies[i];
      }
      return best;
    }
    return aliveEnemies[0];
  }

  function dealDamage(attacker, target, rawDmg, opts) {
    if (!target || !target.alive) return 0;
    const S = NS.State.get();
    let dmg = rawDmg;

    // 破砕デバフ（被ダメ1.45倍）
    if (target.statuses.shatter) dmg *= 1.45;
    // 味方の被ダメ軽減
    if (target.side === 'ally') {
      let dr = target.stats.dr || 0;
      if (target.def.passive.type === 'shield_dr' && target.shield > 0) dr += target.def.passive.val;
      dmg *= Math.max(0.2, 1 - dr);
    }

    // 回避チェック（オボロ等）
    if (target.side === 'ally' && target.def.passive.type === 'evade' && Math.random() < target.def.passive.val) {
      target.stateText = '回避';
      target.stateType = 'heal';
      pushFx({ type: 'text', x: target.x, y: target.y - 0.06, text: '回避', color: '#38e8ff', scale: 1.0 });
      // 回避時即時反撃
      if (attacker && attacker.alive) {
        const cDmg = target.stats.atk * 1.15;
        dealDamage(target, attacker, cDmg, { isCounter: true, realm: target.realm });
        target.stateText = '見切反撃';
        target.stateType = 'atk';
      }
      return 0;
    }

    dmg = Math.max(1, dmg);

    // 結界吸収
    if (target.shield > 0) {
      const absorb = Math.min(target.shield, dmg);
      target.shield -= absorb;
      dmg -= absorb;
      if (target.shield <= 0) delete target.statuses.shield;
    }

    target.hp = Math.max(0, target.hp - dmg);
    target.hitFlash = 0.22;

    if (attacker && attacker.side === 'ally') {
      comboCount += 1;
      comboTimer = 2.6;
      totalWaveDamage += dmg;
      if (dmg > S.stats.maxHit) S.stats.maxHit = dmg;
    }

    // 被弾時累積パッシブ（リュウガ）
    if (target.side === 'ally' && target.def.passive.type === 'ramp_on_hit') {
      target.rampStacks = Math.min(12, target.rampStacks + 1);
    }

    // 反撃構え発動
    if (target.side === 'ally' && target.alive && target.statuses.counter && attacker && attacker.alive && !opts.isCounter) {
      const cBoost = target.def.passive.type === 'counter_boost' ? target.def.passive.val : 1.0;
      target.stateText = '反撃';
      target.stateType = 'atk';
      pushFx({ type: 'slash', x: attacker.x, y: attacker.y, color: '#e6b85c', big: false });
      dealDamage(target, attacker, target.stats.atk * 1.2 * cBoost, { isCounter: true, realm: target.realm });
    }

    const col = opts.isUlt ? '#ffd15c' : opts.isCrit ? '#ff4757' : opts.isDot ? '#b36bff' : (attacker && attacker.side === 'enemy' ? '#ff6b7a' : '#f2f5fc');
    pushFx({
      type: 'dmg',
      x: target.x + (Math.random() - 0.5) * 0.05,
      y: target.y - 0.05,
      text: (opts.isCrit ? '!' : '') + NS.BigNum.format(dmg),
      color: col,
      scale: opts.isUlt ? 1.32 : opts.isCrit ? 1.15 : 0.95
    });

    if (target.hp <= 0) {
      target.alive = false;
      target.stateText = '戦闘不能';
      target.stateType = 'dead';
      pushFx({ type: 'burst', x: target.x, y: target.y, color: NS.Config.REALMS[target.realm].color, count: target.isBoss ? 18 : 10 });
      if (target.side === 'enemy') {
        S.stats.totalKills += 1;
        // 撃破時SP回復パッシブ（イグニス）
        if (attacker && attacker.side === 'ally' && attacker.def.passive.type === 'sp_on_kill') {
          attacker.sp = Math.min(100, attacker.sp + attacker.def.passive.val);
        }
      }
    }
    return dmg;
  }

  function executeAllyAction(ally, isUlt, actionPolicy) {
    const aliveEnemies = enemies.filter((e) => e.alive);
    const aliveAllies = allies.filter((a) => a.alive);
    if (aliveEnemies.length === 0) return;

    const def = ally.def;
    const st = ally.stats;
    const spec = isUlt ? def.ult : def.skill;
    const mut = currentWave.mutator;

    // 回復・結界優先ポリシー時の支援動作
    if (!isUlt && actionPolicy === 'charge_guard') {
      applyStatus(ally, 'counter', 4.5);
      ally.sp = Math.min(100, ally.sp + 26 * st.spMult);
      ally.stateText = '反撃構え';
      ally.stateType = 'heal';
      pushFx({ type: 'ring', x: ally.x, y: ally.y, color: '#e6b85c' });
      return;
    }

    // 攻撃倍率合成
    let atk = st.atk;
    if (ally.statuses.fury) atk *= 1.45;
    if (def.passive.type === 'ramp_atk' || def.passive.type === 'ramp_on_hit') {
      atk *= (1 + ally.rampStacks * def.passive.val);
    }
    if (def.passive.type === 'ramp_atk') ally.rampStacks = Math.min(10, ally.rampStacks + 1);

    // 全体デバフ連動パッシブ（ノクス）
    const noxAura = aliveAllies.find((a) => a.def.passive.type === 'party_debuff_scale');

    // ターゲット選定
    let targets = [];
    if (spec.target === 'all' || (!isUlt && actionPolicy === 'aoe_sweep' && aliveEnemies.length >= 2)) {
      targets = aliveEnemies.slice();
    } else if (spec.target === 'random2') {
      targets = aliveEnemies.slice(0, Math.min(2, aliveEnemies.length));
    } else if (spec.target === 'random_all') {
      targets = aliveEnemies.slice();
    } else {
      const t = pickEnemyTarget(actionPolicy, aliveEnemies);
      if (t) targets = [t];
    }

    const hits = spec.hits || 1;
    const perHitMult = (spec.mult / hits) * (isUlt ? st.ultMult : 1.0);
    const realmColor = NS.Config.REALMS[def.realm].color;

    ally.actionAnim = 0.28;
    ally.stateText = isUlt ? '奥義解放' : (hits >= 2 ? '連撃' : (spec.healAllies ? '回復中' : '斬撃'));
    ally.stateType = isUlt ? 'ult' : (spec.healAllies ? 'heal' : 'atk');

    if (isUlt) {
      NS.Audio.ult();
      pushLog(def.name + ' の奥義【' + spec.name + '】発動！', 'ult');
      pushFx({ type: 'ult_wave', x: ally.x, y: ally.y, color: realmColor, label: def.name + '・' + spec.name });
      // 味方奥義連動パッシブ（セレス）
      for (let i = 0; i < aliveAllies.length; i++) {
        if (aliveAllies[i].charId !== ally.charId && aliveAllies[i].def.passive.type === 'sp_on_ally_ult') {
          aliveAllies[i].sp = Math.min(100, aliveAllies[i].sp + aliveAllies[i].def.passive.val);
        }
      }
    } else {
      NS.Audio.hit(def.realm);
    }

    // 攻撃ヒット処理
    for (let ti = 0; ti < targets.length; ti++) {
      const target = targets[ti];
      if (!target.alive) continue;
      pushFx({ type: 'proj', sx: ally.x, sy: ally.y, tx: target.x, ty: target.y, color: realmColor, big: isUlt });
      for (let h = 0; h < hits; h++) {
        if (!target.alive) break;
        const isCrit = Math.random() < st.crit;
        let mult = perHitMult;
        if (isCrit) {
          mult *= (st.cdmg + (mut.playerCdmg || 0));
          if (def.passive.type === 'sp_on_crit') ally.sp = Math.min(100, ally.sp + def.passive.val);
        }
        // 特効パッシブ
        if (def.passive.type === 'bonus_shatter' && target.statuses.shatter) mult *= def.passive.val;
        if (def.passive.type === 'bonus_burn' && target.statuses.burn) mult *= def.passive.val;
        if (def.passive.type === 'bonus_poison' && target.statuses.poison) mult *= def.passive.val;
        if (def.passive.type === 'bonus_high_hp' && target.hp / target.maxHp >= 0.5) mult *= def.passive.val;
        if (noxAura) mult *= (1 + countDebuffs(target) * noxAura.def.passive.val);

        dealDamage(ally, target, atk * mult, { isCrit: isCrit, isUlt: isUlt, realm: def.realm });
        // 過電流追撃（アーク）
        if (def.passive.type === 'follow_cc' && target.alive && (target.statuses.stun || target.statuses.freeze)) {
          dealDamage(ally, target, atk * def.passive.val, { isCrit: false, isUlt: false, realm: def.realm });
          ally.stateText = '電撃追撃';
        }
      }

      // 敵向け状態異常付与
      if (spec.status && spec.statusTarget === 'enemy' && target.alive) {
        const ch = isUlt ? 0.92 : (spec.chance || 0.35);
        if (Math.random() < ch) {
          applyStatus(target, spec.status, isUlt ? 6.0 : 4.2);
          if (spec.status === 'freeze' || spec.status === 'stun') {
            for (let k = 0; k < aliveAllies.length; k++) {
              if (aliveAllies[k].def.passive.type === 'sp_on_cc') {
                aliveAllies[k].sp = Math.min(100, aliveAllies[k].sp + aliveAllies[k].def.passive.val);
              }
            }
          }
        }
      }
      if (spec.status2 && target.alive) applyStatus(target, spec.status2, 5.0);
    }

    // 追加連撃パッシブ（ヴェガ）
    if (!isUlt && def.passive.type === 'extra_hit' && Math.random() < def.passive.val && targets[0] && targets[0].alive) {
      ally.stateText = '高速追撃';
      dealDamage(ally, targets[0], atk * 0.95, { isCrit: Math.random() < st.crit, isUlt: false, realm: def.realm });
    }

    // 味方への回復・バフ・SP供給
    const healRate = spec.healAllies || (actionPolicy === 'support_heal' && def.role === 'support' ? 0.14 : 0);
    if (healRate > 0) {
      for (let i = 0; i < aliveAllies.length; i++) {
        const a = aliveAllies[i];
        const healAmt = a.maxHp * healRate;
        a.hp = Math.min(a.maxHp, a.hp + healAmt);
        pushFx({ type: 'text', x: a.x, y: a.y - 0.05, text: '+' + NS.BigNum.format(healAmt), color: '#3de09c', scale: 0.9 });
      }
      ally.stateText = isUlt ? '聖域回復' : '回復中';
      ally.stateType = 'heal';
    }
    if (spec.spAllies) {
      for (let i = 0; i < aliveAllies.length; i++) {
        aliveAllies[i].sp = Math.min(100, aliveAllies[i].sp + spec.spAllies);
      }
    }
    if (spec.status && (spec.statusTarget === 'self' || spec.statusTarget === 'allies')) {
      const ch = isUlt ? 1.0 : (spec.chance || 0.4);
      if (Math.random() < ch) {
        const rec = spec.statusTarget === 'allies' ? aliveAllies : [ally];
        for (let i = 0; i < rec.length; i++) {
          applyStatus(rec[i], spec.status, isUlt ? 6.5 : 4.5);
          if (spec.status2) applyStatus(rec[i], spec.status2, 6.0);
        }
        if (spec.status === 'shield') {
          ally.stateText = '結界展開';
          ally.stateType = 'heal';
        }
      }
    }

    // SP更新
    if (isUlt) {
      ally.sp = 0;
    } else {
      const spGain = 24 * st.spMult * (mut.spBoost || 1);
      ally.sp = Math.min(100, ally.sp + spGain);
    }
  }

  function executeEnemyAction(enemy) {
    const aliveAllies = allies.filter((a) => a.alive);
    if (aliveAllies.length === 0) return;

    // ヘイト（前列優先）による重み付けターゲット選出
    let sumW = 0;
    for (let i = 0; i < aliveAllies.length; i++) sumW += aliveAllies[i].stats.aggro;
    let r = Math.random() * sumW;
    let target = aliveAllies[0];
    for (let i = 0; i < aliveAllies.length; i++) {
      r -= aliveAllies[i].stats.aggro;
      if (r <= 0) { target = aliveAllies[i]; break; }
    }

    enemy.actionAnim = 0.25;
    const isHeavy = enemy.sp >= 100;
    if (isHeavy) {
      enemy.sp = 0;
      enemy.stateText = enemy.isBoss ? '強撃解放' : '重撃';
      enemy.stateType = 'ult';
      const targets = enemy.isBoss ? aliveAllies : [target];
      for (let i = 0; i < targets.length; i++) {
        pushFx({ type: 'proj', sx: enemy.x, sy: enemy.y, tx: targets[i].x, ty: targets[i].y, color: '#ff4757', big: true });
        dealDamage(enemy, targets[i], enemy.atk * (enemy.isBoss ? 1.45 : 1.55), { isUlt: true, realm: enemy.realm });
      }
    } else {
      enemy.sp = Math.min(100, enemy.sp + 34);
      enemy.stateText = '攻撃';
      enemy.stateType = 'atk';
      pushFx({ type: 'proj', sx: enemy.x, sy: enemy.y, tx: target.x, ty: target.y, color: '#ff6b7a', big: false });
      dealDamage(enemy, target, enemy.atk, { isUlt: false, realm: enemy.realm });
    }
  }

  function tickUnitStatuses(u, dt) {
    const keys = Object.keys(u.statuses);
    for (let i = 0; i < keys.length; i++) {
      const k = keys[i];
      const st = u.statuses[k];
      st.dur -= dt;
      // 継続効果（毒・灼熱・再生）
      if (k === 'poison' || k === 'burn') {
        const dotBase = u.maxHp * (k === 'poison' ? 0.032 : 0.025) * st.stacks * dt;
        const mult = u.side === 'enemy' ? 1.4 : 0.6;
        u.hp = Math.max(1, u.hp - dotBase * mult);
      } else if (k === 'regen') {
        u.hp = Math.min(u.maxHp, u.hp + u.maxHp * 0.055 * dt);
      }
      if (st.dur <= 0) {
        delete u.statuses[k];
        if (k === 'shield') u.shield = 0;
      }
    }
  }

  function updateUnitStatusText(u) {
    if (!u.alive) { u.stateText = '戦闘不能'; u.stateType = 'dead'; return; }
    if (u.statuses.stun) { u.stateText = '麻痺停止'; u.stateType = 'debuff'; return; }
    if (u.casting) {
      const pct = Math.min(99, Math.floor((u.castTimer / u.castDuration) * 100));
      u.stateText = '詠唱 ' + pct + '%';
      u.stateType = 'cast';
      return;
    }
    if (u.actionAnim > 0) return; // 直前の行動ラベルを維持
    if (u.statuses.freeze) { u.stateText = '凍結減速'; u.stateType = 'debuff'; return; }
    if (u.statuses.poison) { u.stateText = '毒侵食'; u.stateType = 'debuff'; return; }
    if (u.statuses.burn)   { u.stateText = '灼熱'; u.stateType = 'debuff'; return; }
    if (u.statuses.shatter){ u.stateText = '破砕中'; u.stateType = 'debuff'; return; }
    if (u.statuses.counter){ u.stateText = '反撃構え'; u.stateType = 'heal'; return; }
    if (u.statuses.haste)  { u.stateText = '加速待機'; u.stateType = 'idle'; return; }
    if (u.statuses.shield && u.shield > 0) { u.stateText = '結界展開'; u.stateType = 'heal'; return; }
    if (u.gauge >= 75) { u.stateText = '接近中'; u.stateType = 'atk'; return; }
    u.stateText = '待機 ' + Math.floor(u.gauge) + '%';
    u.stateType = 'idle';
  }

  function handleWaveVictory() {
    const S = NS.State.get();
    const syn = NS.State.computePartySynergies();
    let relicGoldBonus = 0;
    for (let i = 0; i < allies.length; i++) relicGoldBonus += allies[i].stats.goldBonus || 0;

    const goldGain = Math.floor(currentWave.goldReward * NS.State.getRebirthBonus('rb_gold') * (1 + relicGoldBonus));
    const gemGain = Math.floor(currentWave.gemReward * NS.State.getRebirthBonus('rb_gem'));
    const shardGain = Math.floor((currentWave.isBoss ? 14 : 3) * (1 + S.floor * 0.03));

    S.gold += goldGain;
    S.gem += gemGain;
    S.shard += shardGain;

    // ハクスラ遺物ドロップ抽選
    const dropRate = Math.min(0.98, currentWave.dropChance * syn.dropMult);
    if (Math.random() < dropRate) {
      const rel = NS.Relics.rollRelic(S.floor, NS.State.getRebirthBonus('rb_drop'), currentWave.isBoss ? 2 : 1);
      const res = NS.State.addRelicToInventory(rel);
      if (res.dismantled) {
        pushLog('遺物自動分解：結晶片 +' + res.shard, 'drop');
      } else {
        const rarName = NS.Relics.RARITIES[rel.tier - 1].name;
        pushLog('遺物獲得：【' + rarName + '】' + rel.name + ' (Lv' + rel.ilvl + ')', 'drop');
        if (rel.tier >= 4) {
          pushFx({ type: 'banner', text: '遺物獲得：' + rel.name, color: NS.Relics.RARITIES[rel.tier - 1].color });
        }
      }
    }

    if (S.autoAdvance) {
      S.floor += 1;
      if (S.floor > S.maxFloor) S.maxFloor = S.floor;
    } else if (S.floor > S.maxFloor) {
      S.maxFloor = S.floor;
    }

    NS.State.markDirty();
    NS.State.emit('wave_clear');
    transitionDelay = 0.42;
  }

  function handleWaveDefeat() {
    const S = NS.State.get();
    pushLog('第' + S.floor + '層で部隊が壊滅。安全な層で自動再編します', 'boss');
    if (S.floor > 1) S.floor -= 1;
    S.autoAdvance = false; // 突破できない壁に当たったら自動で周回モードへ（ノンストレス）
    NS.State.markDirty();
    NS.State.emit('wave_defeat');
    transitionDelay = 0.75;
  }

  function step(rawDt) {
    const S = NS.State.get();
    if (!S || !S.started || S.paused) return;
    if (!currentWave) startWave(S.floor, false);

    const speed = S.speed || 1;
    const dt = Math.min(rawDt, 0.05) * speed;
    battleTime += dt;
    waveTimer += dt;

    if (comboTimer > 0) {
      comboTimer -= rawDt;
      if (comboTimer <= 0) comboCount = 0;
    }

    if (transitionDelay > 0) {
      transitionDelay -= rawDt;
      if (transitionDelay <= 0) {
        const keepHp = allies.some((a) => a.alive);
        startWave(S.floor, keepHp);
      }
      return;
    }

    const aliveAllies = allies.filter((a) => a.alive);
    const aliveEnemies = enemies.filter((e) => e.alive);

    if (aliveEnemies.length === 0) {
      handleWaveVictory();
      return;
    }
    if (aliveAllies.length === 0) {
      handleWaveDefeat();
      return;
    }

    const hasteMut = currentWave.mutator.hasteAll ? 1.25 : 1.0;

    // 味方ターン更新
    for (let i = 0; i < allies.length; i++) {
      const a = allies[i];
      if (a.hitFlash > 0) a.hitFlash = Math.max(0, a.hitFlash - rawDt);
      if (a.actionAnim > 0) a.actionAnim = Math.max(0, a.actionAnim - rawDt);
      if (!a.alive) { updateUnitStatusText(a); continue; }

      tickUnitStatuses(a, dt);
      if (a.statuses.stun) { updateUnitStatusText(a); continue; }

      const spdMod = (a.statuses.haste ? 1.35 : 1.0) * (a.statuses.freeze ? 0.55 : 1.0) * hasteMut;

      // 詠唱中進行
      if (a.casting) {
        a.castTimer += dt * spdMod;
        if (a.castTimer >= a.castDuration) {
          a.casting = false;
          a.castTimer = 0;
          const policy = evaluateGambit(a, enemies.filter((e) => e.alive), allies.filter((x) => x.alive));
          executeAllyAction(a, true, policy);
        }
        updateUnitStatusText(a);
        continue;
      }

      a.gauge += a.stats.spd * 48 * spdMod * dt;
      if (a.gauge >= 100) {
        a.gauge -= 100;
        const policy = evaluateGambit(a, enemies.filter((e) => e.alive), allies.filter((x) => x.alive));
        const wantUlt = a.sp >= 100 && (policy === 'ult_now' || policy === 'auto_smart' || policy === 'aoe_sweep' || policy === 'focus_boss' || policy === 'support_heal');
        if (wantUlt) {
          a.casting = true;
          a.castTimer = 0;
          a.castSkillName = a.def.ult.name;
          a.stateText = '詠唱 0%';
          a.stateType = 'cast';
        } else {
          executeAllyAction(a, false, policy);
        }
      }
      updateUnitStatusText(a);
    }

    // 敵ターン更新
    for (let i = 0; i < enemies.length; i++) {
      const e = enemies[i];
      if (e.hitFlash > 0) e.hitFlash = Math.max(0, e.hitFlash - rawDt);
      if (e.actionAnim > 0) e.actionAnim = Math.max(0, e.actionAnim - rawDt);
      if (!e.alive) { updateUnitStatusText(e); continue; }

      tickUnitStatuses(e, dt);
      if (e.statuses.stun) { updateUnitStatusText(e); continue; }
      const spdMod = (e.statuses.freeze ? 0.50 : 1.0) * hasteMut;
      e.gauge += e.spd * 38 * spdMod * dt;
      if (e.gauge >= 100) {
        e.gauge -= 100;
        executeEnemyAction(e);
      }
      updateUnitStatusText(e);
    }
  }

  NS.Battle = Object.freeze({
    startWave,
    syncPartyChanges,
    step,
    consumeFxQueue,
    getSnapshot() {
      return {
        allies: allies,
        enemies: enemies,
        wave: currentWave,
        combo: comboCount,
        waveTimer: waveTimer,
        totalWaveDamage: totalWaveDamage,
        logs: logs
      };
    }
  });
})(window);
