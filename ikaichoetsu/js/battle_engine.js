/* 異界超越 — 完全フルオート戦術バトルエンジン（事前作戦なし・スマート内蔵AI）
   ※ CC 6種（気絶/凍結/沈黙/暗闇/拘束/減速）・同種CC逓減耐性なし・敵固有耐性制
   ※ ボス防護値ブレイク（1.55x / 防御25%無視）
   ※ 総力戦：1パーティー9人編成・5軸を1つの総合スコアに統合（ランキングなし） */
'use strict';

window.IC = window.IC || {};

window.IC.Battle = (function () {
  const MAX_TURNS = 80;

  function makeBattleUnit(side, cell, def, opts) {
    opts = opts || {};
    const st = opts.stats;
    return {
      uid: side + '_' + cell + '_' + def.id,
      side, // 'ally' | 'enemy'
      cell, // 0..8 (row = Math.floor(cell/3), col = cell%3)
      row: Math.floor(cell / 3),
      col: cell % 3,
      id: def.id,
      name: def.name,
      elem: def.elem,
      race: def.race,
      cls: def.cls,
      isBoss: Boolean(opts.isBoss),
      isCharSprite: Boolean(opts.isCharSprite),
      maxHp: st.hp,
      hp: st.hp,
      shield: 0,
      atk: st.atk,
      matk: st.matk,
      def: st.def,
      mdef: st.mdef,
      spd: st.spd,
      crit: st.crit,
      baseDef: st.def,
      atb: Math.random() * 18 + st.spd * 0.12,
      cds: [0, 0, 0], // S1, S2, S3 残り待機行動数
      skills: def.skills,
      ability: def.ability || { name: '', type: 'none', val: 0 },
      mods: opts.mods || {},
      ccRes: opts.ccRes || {},
      affinityActive: Boolean(opts.affinityActive),
      // 状態管理
      alive: true,
      ccs: {},       // ccId -> turns remaining
      buffs: [],     // { stat, val, turns }
      guardTurns: 0, // ナイト庇う
      breakMax: opts.breakMax || 0,
      breakCur: opts.breakMax || 0,
      brokenTurns: 0,
      phase2: false,
      // アビリティ用カウンタ
      actedCount: 0,
      hitCount: 0,
      killStacks: 0,
      elemStacks: 0,
      breakHitStacks: 0,
      lastTargetUid: null,
      sameTargetStacks: 0,
      // 描画アニメーション用状態
      animState: 'idle', // 'idle' | 'windup' | 'strike' | 'hurt'
      animTimer: 0,
      offsetX: 0,
      offsetY: 0,
      hurtFlash: 0,
      scaleX: 1,
      scaleY: 1,
      // 統計（良い負け方・戦況リキャップ用）
      rec: { dmg: 0, taken: 0, heal: 0, ccCount: 0, breakDmg: 0, s2: 0, s3: 0, kills: 0 }
    };
  }

  function createSession(mode, stageCfg) {
    const St = window.IC.State;
    const Sd = window.IC.Stages;
    const Ch = window.IC.Characters;
    const En = window.IC.Enemies;
    const isNine = mode === 'total';
    const party = isNine ? St.get().party9 : St.get().party5;
    const form = isNine ? Sd.FORM9_MAP.get(party.formId) : Sd.FORM5_MAP.get(party.formId);
    const slotEffMap = new Map((form ? form.slots : []).map((s) => [s.cell, s.eff]));
    const memberIds = party.cells.filter(Boolean);
    const syn = St.calcSynergies(memberIds);

    const units = [];
    const ruleTag = stageCfg.ruleTag || null;

    // 味方ユニット構築
    let teamSpdBonus = 0, teamDrBonus = 0, teamCritBonus = 0;
    memberIds.forEach((cid) => {
      const c = Ch.get(cid);
      if (!c) return;
      if (c.ability.type === 'team_spd') teamSpdBonus += c.ability.val;
      if (c.ability.type === 'team_dr') teamDrBonus += c.ability.val;
      if (c.ability.type === 'team_crit') teamCritBonus += c.ability.val;
    });

    for (let cell = 0; cell < 9; cell++) {
      const cid = party.cells[cell];
      if (!cid) continue;
      const b = St.computeCharBuild(cid, { formEff: slotEffMap.get(cell), synBonus: syn.bonus, mode });
      if (!b) continue;
      const st = Object.assign({}, b.stats);
      st.spd = Math.round(st.spd * (1 + teamSpdBonus + (ruleTag === 'all_spd' ? 0.15 : 0)));
      st.crit = Math.min(98, st.crit + teamCritBonus + (ruleTag === 'all_crit' ? 12 : 0));
      if (ruleTag === 'mech_hp' && b.ch.race === 'mech') st.hp = Math.round(st.hp * 1.15);
      if (ruleTag === 'dragon_up' && b.ch.race === 'dragon') {
        st.hp = Math.round(st.hp * 1.10); st.atk = Math.round(st.atk * 1.10); st.matk = Math.round(st.matk * 1.10);
      }
      const mods = Object.assign({}, b.mods);
      mods.dr = Math.min(0.65, (mods.dr || 0) + teamDrBonus);

      const u = makeBattleUnit('ally', cell, b.ch, {
        stats: st,
        mods,
        isBoss: false,
        isCharSprite: true,
        affinityActive: b.hasModeAffinity
      });
      // 初期障壁（セット効果・固有装備）
      if (mods.startShieldDef) u.shield += Math.round(u.def * mods.startShieldDef);
      if (mods.startShieldHp)  u.shield += Math.round(u.maxHp * mods.startShieldHp);
      units.push(u);
    }

    // レナート等の開幕味方前列障壁アビリティ
    units.filter((u) => u.side === 'ally' && u.ability.type === 'start_front_shield').forEach((u) => {
      const sh = Math.round(u.def * u.ability.val);
      units.forEach((a) => { if (a.side === 'ally' && a.col === 2) a.shield += sh; });
    });

    // 敵ユニット構築（闘技場は味方キャラと同じデータを使うNPC特化部隊！）
    const seenIds = [];
    if (mode === 'arena') {
      const sc = stageCfg.scale || 1.0;
      stageCfg.squad.forEach(([cid, cell]) => {
        const c = Ch.get(cid);
        if (!c) return;
        const st = {
          hp: Math.round(c.stats.hp * sc * 1.12),
          atk: Math.round(c.stats.atk * sc * 0.88),
          matk: Math.round(c.stats.matk * sc * 0.88),
          def: Math.round(c.stats.def * sc * 0.92),
          mdef: Math.round(c.stats.mdef * sc * 0.92),
          spd: Math.round(c.stats.spd * (0.94 + Math.min(0.14, (sc - 0.7) * 0.14))),
          crit: c.stats.crit
        };
        if (ruleTag === 'mech_hp' && c.race === 'mech') st.hp = Math.round(st.hp * 1.15);
        if (ruleTag === 'def_up') { st.def = Math.round(st.def * 1.18); st.mdef = Math.round(st.mdef * 1.18); }
        const u = makeBattleUnit('enemy', mirrorCell(cell), c, {
          stats: st, isBoss: false, isCharSprite: true,
          ccRes: c.elem === 'null' ? { stun:15, freeze:15, silence:15, blind:15, bind:15, slow:15 } : {}
        });
        units.push(u);
      });
    } else {
      const hpM = stageCfg.hpMult || stageCfg.scale || 1.0;
      const atkM = stageCfg.atkMult || stageCfg.scale || 1.0;
      stageCfg.enemies.forEach(([eid, cell]) => {
        const e = En.get(eid);
        if (!e) return;
        seenIds.push(eid);
        const isB = Boolean(e.isBoss);
        const st = {
          hp: Math.round(e.stats.hp * (isB ? (stageCfg.hpMult || 1) : hpM)),
          atk: Math.round(e.stats.atk * (isB ? (stageCfg.atkMult || 1) : atkM)),
          matk: Math.round(e.stats.matk * (isB ? (stageCfg.atkMult || 1) : atkM)),
          def: Math.round(e.stats.def * (isB ? 1 : (0.92 + (hpM - 0.8) * 0.25)) * (ruleTag === 'enemy_pdef' ? 1.15 : 1)),
          mdef: Math.round(e.stats.mdef * (isB ? 1 : (0.92 + (hpM - 0.8) * 0.25)) * (ruleTag === 'enemy_mdef' ? 1.15 : 1)),
          spd: Math.round(e.stats.spd * (ruleTag === 'all_spd' ? 1.15 : 1)),
          crit: e.stats.crit + (ruleTag === 'all_crit' ? 12 : 0)
        };
        const u = makeBattleUnit('enemy', mirrorCell(cell), e, {
          stats: st, isBoss: isB, isCharSprite: false,
          breakMax: e.breakMax || 0, ccRes: e.ccRes || {}
        });
        units.push(u);
      });
    }

    // 図鑑へ敵遭遇を即記録
    const stData = St.get();
    seenIds.forEach((eid) => {
      if (!stData.seenEnemies.includes(eid)) stData.seenEnemies.push(eid);
    });

    return {
      mode,
      stage: stageCfg,
      isNine,
      realm: stageCfg.realm || (mode === 'arena' ? 'arena' : mode === 'tower' ? 'tower' : 'sanctum'),
      bgTheme: mode === 'arena' ? 'arena' : mode === 'tower' ? 'tower' : mode === 'raid' ? 'raid' : mode === 'total' ? 'total' : (stageCfg.realm || 'iron'),
      ruleTag,
      units,
      turn: 0,
      finished: false,
      victory: false,
      logs: ['戦闘開始 — ' + (stageCfg.code ? stageCfg.code + ' ' : '') + stageCfg.name],
      lastActionText: '態勢を整えている。',
      maxSingleHit: 0,
      breakCount: 0,
      ccKindsApplied: new Set(),
      totalAllyDmgTaken: 0,
      activeActorUid: null,
      synCount: syn.active.length,
      events: [], // 描画エンジンが消費するエフェクト・ダメージ数値イベント
      result: null
    };
  }

  // 敵側は col 0 が前衛（味方に近い）、col 2 が後衛となるよう左右反転配置
  function mirrorCell(c) {
    const r = Math.floor(c / 3);
    const col = c % 3;
    return r * 3 + (2 - col);
  }

  function effStat(u, stat) {
    let val = u[stat];
    let mult = 1.0;
    for (let i = 0; i < u.buffs.length; i++) {
      if (u.buffs[i].stat === stat) mult += u.buffs[i].val;
    }
    if (stat === 'atk') {
      mult += u.killStacks * (u.ability.val || 0);
      mult += u.breakHitStacks * (u.ability.val || 0);
      if (u.ability.type === 'low_hp_atk') {
        const lost = 1 - (u.hp / Math.max(1, u.maxHp));
        mult += lost * u.ability.val;
      }
      if (u.phase2) mult += u.ability.val || 0.20;
    }
    if (stat === 'matk') {
      mult += u.elemStacks * (u.ability.val || 0);
      if (u.ability.type === 'early_matk' && u.actedCount < 2) mult += u.ability.val;
      if (u.phase2) mult += u.ability.val || 0.20;
    }
    if (stat === 'spd') {
      if (u.ccs.slow > 0) mult -= 0.30;
      if (u.ability.type === 'first_turn_burst' && u.actedCount === 0) mult += 0.15;
      if (u.phase2) mult += 0.10;
    }
    return Math.max(12, Math.round(val * Math.max(0.35, mult)));
  }

  function aliveSide(sess, side) {
    return sess.units.filter((u) => u.alive && u.side === side);
  }

  // 範囲対象解決
  function expandTargets(sess, primary, targetType) {
    const pool = aliveSide(sess, primary.side);
    if (targetType === 'single' || targetType === 'ally_low' || targetType === 'self') return [primary];
    if (targetType === 'all' || targetType === 'ally_all') return pool;
    if (targetType === 'row') {
      // 横一列＝同一列（前衛列/中衛列/後衛列）を薙ぎ払う！
      return pool.filter((u) => u.col === primary.col);
    }
    if (targetType === 'col') {
      // 縦貫通＝同一段（上段/中段/下段）を前後貫通！
      return pool.filter((u) => u.row === primary.row);
    }
    if (targetType === 'cross') {
      return pool.filter((u) => (Math.abs(u.row - primary.row) + Math.abs(u.col - primary.col)) <= 1);
    }
    if (targetType === 'adj') {
      return pool.filter((u) => u.uid === primary.uid || (Math.abs(u.row - primary.row) <= 1 && u.col === primary.col));
    }
    return [primary];
  }

  // ===========================================================================
  // スマート内蔵AI（事前作戦UIなしでも賢く気持ちよく戦う！）
  // ===========================================================================
  function chooseSmartAction(sess, actor) {
    const enemies = aliveSide(sess, actor.side === 'ally' ? 'enemy' : 'ally');
    const allies = aliveSide(sess, actor.side);
    if (!enemies.length) return null;

    const silenced = (actor.ccs.silence || 0) > 0;
    const readyIdx = [0];
    if (!silenced && actor.cds[1] <= 0) readyIdx.push(1);
    if (!silenced && actor.cds[2] <= 0) readyIdx.push(2);

    const injured = allies.filter((a) => (a.hp / a.maxHp) < 0.78);
    const critInjured = allies.filter((a) => (a.hp / a.maxHp) < 0.56);
    const debuffedAllies = allies.filter((a) => Object.keys(a.ccs).length > 0);
    const lowestAlly = allies.slice().sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];

    let bestSkillIdx = 0;
    let bestPrimary = enemies[0];
    let bestScore = -1e9;

    for (let r = 0; r < readyIdx.length; r++) {
      const si = readyIdx[r];
      const sk = actor.skills[si];

      if (sk.kind === 'heal') {
        if (sk.target === 'ally_all') {
          const avgMissing = allies.reduce((s, a) => s + (1 - a.hp / a.maxHp), 0) / Math.max(1, allies.length);
          let sc = avgMissing * 260 + (injured.length >= 2 ? 45 : 0) + (critInjured.length >= 1 ? 65 : 0);
          if (sk.cleanse && debuffedAllies.length > 0) sc += 55 * debuffedAllies.length;
          if (sk.shieldMult && avgMissing < 0.12) sc -= 80; // 満タンでの無駄撃ち防止！
          if (avgMissing < 0.08 && !(sk.cleanse && debuffedAllies.length > 0)) sc = -50;
          sc += si * 14;
          if (sc > bestScore) { bestScore = sc; bestSkillIdx = si; bestPrimary = lowestAlly || actor; }
        } else if (sk.target === 'self') {
          const miss = 1 - actor.hp / actor.maxHp;
          const sc = miss > 0.25 ? miss * 220 + 40 : -80;
          if (sc > bestScore) { bestScore = sc; bestSkillIdx = si; bestPrimary = actor; }
        } else {
          const miss = lowestAlly ? (1 - lowestAlly.hp / lowestAlly.maxHp) : 0;
          const hasCc = lowestAlly && Object.keys(lowestAlly.ccs).length > 0;
          let sc = miss * 240 + (miss > 0.42 ? 80 : 0) + (sk.cleanse && hasCc ? 70 : 0);
          if (miss < 0.16 && !(sk.cleanse && hasCc)) sc = -60;
          if (sc > bestScore) { bestScore = sc; bestSkillIdx = si; bestPrimary = lowestAlly || actor; }
        }
        continue;
      }

      if (sk.kind === 'shield') {
        const needGuard = sk.guard && actor.guardTurns <= 0;
        const lowShield = actor.shield < actor.maxHp * 0.12;
        const sc = (needGuard ? 115 : 0) + (lowShield ? 60 : -40) + (actor.actedCount === 0 ? 45 : 0) + (sk.target === 'ally_all' ? 35 : 0);
        if (sc > bestScore) { bestScore = sc; bestSkillIdx = si; bestPrimary = actor; }
        continue;
      }

      // 攻撃スキル評価：強さ S3 > S2 > S1 を自然に優先しつつ最適対象を選ぶ
      for (let ei = 0; ei < enemies.length; ei++) {
        const cand = enemies[ei];
        const group = expandTargets(sess, cand, sk.target);
        let sc = sk.mult * 42 + si * 28; // S1 < S2 < S3 の明確な優先
        let sumVal = 0;
        for (let gi = 0; gi < group.length; gi++) {
          const t = group[gi];
          const em = window.IC.Const.elemMult(actor.elem, t.elem);
          let v = 24 * em;
          // ブレイク中の敵へ大技を集中！
          if (t.brokenTurns > 0) v += 24 + si * 14;
          // 弱点・CC技でボス防護値を削る意識
          if (t.breakMax > 0 && t.breakCur > 0) {
            if (em > 1.05 || sk.cc || sk.breakVal >= 2) v += 16;
          }
          // 撃破可能（HP少）優先
          const hpRatio = t.hp / Math.max(1, t.maxHp);
          if (hpRatio < 0.30) v += 18;
          // アサシン・アーチャーは後衛を賢く狙う
          const isBack = (t.side === 'enemy' ? t.col === 2 : t.col === 0);
          if ((actor.cls === 'assassin' || actor.ability.type === 'backline_bonus') && isBack) v += 20;
          // ナイト・ウォリアーはやや前衛寄り
          const isFront = (t.side === 'enemy' ? t.col === 0 : t.col === 2);
          if ((actor.cls === 'knight' || actor.cls === 'warrior') && isFront) v += 8;
          // CC完全耐性(100%)敵への無駄CC回避
          if (sk.cc) {
            const res = t.ccRes[sk.cc.id] || 0;
            if (res >= 100 || (t.ccs[sk.cc.id] || 0) > 0) v -= 16;
            else v += 14 * (1 - res / 100);
          }
          // 同一敵連続攻撃アビリティ(クシナ)
          if (actor.ability.type === 'same_target_stack' && t.uid === actor.lastTargetUid) v += 18;
          sumVal += v;
        }
        sc += sumVal;
        // 全体技は敵が多いほど優先（単体ボスでもS3倍率が高ければ普通に撃つ）
        if (sk.targetCat === 'all' && group.length === 1 && sk.mult < 2.1) sc -= 12;
        if (sc > bestScore) {
          bestScore = sc;
          bestSkillIdx = si;
          bestPrimary = cand;
        }
      }
    }

    return { skillIdx: bestSkillIdx, skill: actor.skills[bestSkillIdx], primary: bestPrimary };
  }

  function applyDamage(sess, actor, target, sk, dmgMultOverride, isCounter) {
    const C = window.IC.Const;
    if (!target.alive) return { dmg: 0, killed: false };

    // 庇う（単体攻撃かつ反撃でない時、同陣営の庇う中ナイトが引き受ける）
    if (!isCounter && sk.targetCat === 'single' && target.guardTurns <= 0) {
      const guardian = sess.units.find((u) => u.alive && u.side === target.side && u.uid !== target.uid && u.guardTurns > 0 && !(u.ccs.stun > 0 || u.ccs.freeze > 0));
      if (guardian) {
        target = guardian;
        sess.events.push({ type: 'tag', targetUid: guardian.uid, text: '庇う', color: '#f2d46b' });
      }
    }

    // 命中・回避判定（拘束中は回避不可、暗闇中は命中-40%）
    const blindPen = (actor.ccs.blind || 0) > 0 ? 40 : 0;
    const accBonus = actor.ability.type === 'acc' ? actor.ability.val : 0;
    const evade = (target.ccs.bind || 0) > 0 ? 0 : (target.mods.evade || 0) + (target.ability.type === 'evade' ? target.ability.val : 0);
    const hitChance = Math.max(25, Math.min(100, 100 - blindPen + accBonus - evade));
    if (Math.random() * 100 > hitChance) {
      sess.events.push({ type: 'popup', targetUid: target.uid, text: '回避', color: '#b5c7e3', big: false });
      if (target.ability.type === 'evade_cd') {
        target.cds[1] = Math.max(0, target.cds[1] - 1);
        target.cds[2] = Math.max(0, target.cds[2] - 1);
      }
      return { dmg: 0, missed: true, killed: false };
    }

    const isPhys = sk.dmgType === 'phys';
    const atkVal = effStat(actor, isPhys ? 'atk' : 'matk');
    let defVal = effStat(target, isPhys ? 'def' : 'mdef');

    // 防御無視合算（ブレイク中は追加25%無視）
    let pierce = (sk.pierce || 0) + (actor.mods.pierce || 0) + (actor.ability.type === 'pierce' ? actor.ability.val : 0);
    if (target.brokenTurns > 0) pierce += 0.25;
    defVal = Math.max(0, Math.round(defVal * Math.max(0.1, 1 - Math.min(0.85, pierce))));

    const mult = dmgMultOverride !== undefined ? dmgMultOverride : sk.mult;
    // 比率式：ATK * mult * K / (K + DEF)
    let raw = atkVal * mult * (C.DEF_K / (C.DEF_K + defVal));

    // 属性相性
    const em = C.elemMult(actor.elem, target.elem);
    raw *= em;

    // 会心
    const isCrit = Math.random() * 100 < actor.crit;
    if (isCrit) {
      let cm = C.CRIT_MULT + (actor.mods.critDmg || 0);
      if (sess.ruleTag === 'crit_up') cm += 0.20;
      raw *= cm;
    }

    // コンテンツ特攻（+25% 与ダメ / -15% 被ダメ）
    if (actor.affinityActive) raw *= C.AFFINITY_MULT;
    if (target.affinityActive) raw *= 0.85;

    // ブレイク補正 (1.55x)
    if (target.brokenTurns > 0) {
      raw *= (C.BREAK_MULT + (actor.mods.breakDmg || 0));
    }

    // 凍結中の被物理+15%
    if (isPhys && (target.ccs.freeze || 0) > 0) raw *= 1.15;

    // 各種アビリティ・セット・ルール補正
    let dmgMod = 1.0 + (actor.mods.allDmg || 0);
    if (actor.mods.earlyDmg && actor.actedCount < 2) dmgMod += actor.mods.earlyDmg;
    if (actor.mods.firstTurnDmg && actor.actedCount === 0) dmgMod += actor.mods.firstTurnDmg;
    if (actor.mods.s1Dmg && sk.ct === 0 && !isCounter) dmgMod += actor.mods.s1Dmg;
    if (actor.mods.aoeDmg && sk.targetCat !== 'single') dmgMod += actor.mods.aoeDmg;
    if (actor.mods.hotElemDmg && (actor.elem === 'fire' || actor.elem === 'light' || actor.elem === 'dark')) dmgMod += actor.mods.hotElemDmg;
    if (actor.ability.type === 'first_turn_burst' && actor.actedCount === 0) dmgMod += actor.ability.val;
    if (actor.ability.type === 'every_3t_boost' && actor.actedCount > 0 && actor.actedCount % 3 === 0) dmgMod += actor.ability.val;
    if (actor.ability.type === 'backline_bonus' && (target.side === 'enemy' ? target.col === 2 : target.col === 0)) dmgMod += actor.ability.val;
    if (actor.ability.type === 'spd_adv' && effStat(actor, 'spd') > effStat(target, 'spd')) dmgMod += actor.ability.val;
    if (actor.ability.type === 'same_target_stack') dmgMod += actor.sameTargetStacks * actor.ability.val;
    if (actor.ability.type === 'per_debuff_dmg') {
      const cnt = Object.keys(target.ccs).length + target.buffs.filter((b) => b.val < 0).length;
      dmgMod += cnt * actor.ability.val;
    }
    if (Object.keys(target.ccs).length > 0 && actor.mods.vsCcDmg) dmgMod += actor.mods.vsCcDmg;
    if ((target.ccs.freeze || 0) > 0) {
      const hasSnori = sess.units.some((u) => u.alive && u.side === actor.side && u.ability.type === 'team_vs_cc' && u.ability.cc === 'freeze');
      if (hasSnori) dmgMod += 0.18;
    }
    if (sess.ruleTag === 'fire_up' && actor.elem === 'fire') dmgMod += 0.15;
    if (sess.ruleTag === 'frost_up' && (actor.elem === 'water' || actor.elem === 'light')) dmgMod += 0.12;
    if (sess.ruleTag === 'phys_up' && isPhys) dmgMod += 0.12;
    if (sess.ruleTag === 'mag_up' && !isPhys) dmgMod += 0.15;
    raw *= dmgMod;

    // 被ダメ軽減
    let dr = target.mods.dr || 0;
    if (target.ability.type === 'dr_all') dr += target.ability.val;
    if (target.ability.type === 'dr_phys' && isPhys) dr += target.ability.val;
    if (target.ability.type === 'counter_low' && target.hp <= target.maxHp * 0.5) dr += 0.20;
    if (target.mods.firstTurnDr && sess.turn <= 5) dr += target.mods.firstTurnDr;
    raw *= Math.max(0.28, 1 - Math.min(0.65, dr));

    // 微小揺らぎ 0.96〜1.04
    raw *= (0.96 + Math.random() * 0.08);
    const dmg = Math.max(1, Math.round(raw));

    // 障壁消費 → HP減少
    let rem = dmg;
    if (target.shield > 0) {
      const absorbed = Math.min(target.shield, rem);
      target.shield -= absorbed;
      rem -= absorbed;
    }
    target.hp = Math.max(0, target.hp - rem);
    target.hitCount++;
    target.hurtFlash = 0.22;
    target.offsetX += (target.side === 'enemy' ? 7 : -7);

    // 統計記録
    actor.rec.dmg += dmg;
    target.rec.taken += dmg;
    if (actor.side === 'ally' && dmg > sess.maxSingleHit) sess.maxSingleHit = dmg;
    if (target.side === 'ally') sess.totalAllyDmgTaken += dmg;

    // ダメージ数値ポップアップ
    const col = isCrit ? '#ffe378' : em > 1.05 ? '#ff9d66' : em < 0.95 ? '#9ba9bf' : '#fff7e6';
    sess.events.push({
      type: 'popup', targetUid: target.uid,
      text: (isCrit ? '会心 ' : '') + dmg,
      sub: em > 1.05 ? '弱点' : em < 0.95 ? '耐性' : '',
      color: col, big: isCrit || target.brokenTurns > 0
    });
    sess.events.push({ type: 'se', name: isCrit ? 'crit' : (isPhys ? 'hit' : 'magic') });
    if (isCrit) sess.events.push({ type: 'shake', mag: 3.2 });

    // ヒバナ会心CT短縮
    if (isCrit && actor.ability.type === 'backline_bonus') {
      actor.cds[1] = Math.max(0, actor.cds[1] - 1);
    }

    // 吸血
    if (actor.mods.lifesteal > 0 && actor.alive) {
      const lh = Math.max(1, Math.round(dmg * actor.mods.lifesteal));
      actor.hp = Math.min(actor.maxHp, actor.hp + lh);
      actor.rec.heal += lh;
    }

    // ブリキ被弾2回回復
    if (target.alive && target.hp > 0 && target.ability.type === 'hit_self_heal' && target.hitCount % 2 === 0) {
      const sh = Math.round(target.maxHp * target.ability.val);
      target.hp = Math.min(target.maxHp, target.hp + sh);
      sess.events.push({ type: 'popup', targetUid: target.uid, text: '+' + sh, color: '#7ce8ad', big: false });
    }

    // ボス防護値ブレイク削り（同種CC耐性とは独立）
    if (!isCounter && target.hp > 0 && target.breakMax > 0 && target.brokenTurns <= 0) {
      let bVal = sk.breakVal || 1;
      if (em > 1.05) bVal = Math.max(bVal, 2);
      if (sk.ct >= 4 && actor.mods.breakAdd) bVal += actor.mods.breakAdd;
      if (isCrit && actor.ability.type === 'crit_break') bVal += actor.ability.val;
      target.breakCur = Math.max(0, target.breakCur - bVal);
      actor.rec.breakDmg += bVal;
      if (actor.ability.type === 'on_break_hit_atk') actor.breakHitStacks = Math.min(4, actor.breakHitStacks + 1);
      if (target.breakCur <= 0) {
        target.brokenTurns = 1;
        sess.breakCount++;
        sess.events.push({ type: 'fx', fx: 'break', targetUid: target.uid, isMagic: true });
        sess.events.push({ type: 'tag', targetUid: target.uid, text: 'ブレイク！', color: '#9ee0ff' });
        sess.events.push({ type: 'se', name: 'break' });
        sess.events.push({ type: 'shake', mag: 5.0 });
        sess.events.push({ type: 'hitstop', dur: 0.08 });
      }
    }

    // レイド・総力戦ボス 第2形態移行 (HP50%以下)
    if (target.hp > 0 && !target.phase2 && target.ability.type === 'raid_phase' && target.hp <= target.maxHp * 0.5) {
      target.phase2 = true;
      sess.events.push({ type: 'tag', targetUid: target.uid, text: '第2形態！', color: '#ff9d66' });
      sess.logs.push(target.name + ' が力を解き放った！（第2形態）');
    }

    // 撃破判定
    let killed = false;
    if (target.hp <= 0) {
      target.alive = false;
      target.ccs = {};
      target.guardTurns = 0;
      killed = true;
      actor.rec.kills++;
      sess.events.push({ type: 'ko', targetUid: target.uid });
      if (actor.ability.type === 'on_kill_atk') {
        actor.killStacks = Math.min(3, actor.killStacks + 1);
        const h = Math.round(actor.maxHp * 0.10);
        actor.hp = Math.min(actor.maxHp, actor.hp + h);
      }
      // 味方撃破時バフ(敵槍乙女)
      sess.units.forEach((u) => {
        if (u.alive && u.side === target.side && u.ability.type === 'avenger') {
          u.buffs.push({ stat: 'atk', val: u.ability.val, turns: 3 });
        }
      });
    }

    // 反撃（対象生存・単体/範囲攻撃・行動不能でない）
    if (!isCounter && !killed && target.alive && !(target.ccs.stun > 0 || target.ccs.freeze > 0)) {
      let ccCh = target.mods.counterChance || 0;
      let ccMu = target.mods.counterMult || 0.70;
      if (target.ability.type === 'counter') { ccCh = Math.max(ccCh, target.ability.chance); ccMu = target.ability.mult; }
      if (target.ability.type === 'counter_low' && target.hp <= target.maxHp * 0.5) { ccCh = Math.max(ccCh, target.ability.chance); ccMu = target.ability.mult; }
      if (ccCh > 0 && Math.random() < ccCh && actor.alive) {
        sess.events.push({ type: 'tag', targetUid: target.uid, text: '反撃', color: '#f2d46b' });
        applyDamage(sess, target, actor, target.skills[0], ccMu, true);
      }
    }

    return { dmg, isCrit, em, killed };
  }

  // CC付与（同種CC累積逓減なし！ 固有耐性のみで明快判定）
  function tryApplyCc(sess, actor, target, ccSpec) {
    if (!target.alive || !ccSpec) return false;
    const res = Math.min(100, (target.ccRes[ccSpec.id] || 0) + (target.mods.ccRes || 0));
    if (res >= 100) {
      sess.events.push({ type: 'popup', targetUid: target.uid, text: '無効', color: '#8f96a8', big: false });
      return false;
    }
    const acc = (actor.mods.ccAcc || 0);
    const rate = Math.max(0, Math.min(100, (ccSpec.chance + acc) * (1 - res / 100)));
    if (Math.random() * 100 <= rate) {
      const dur = (ccSpec.id === 'stun' || ccSpec.id === 'freeze') ? 1 : 2;
      target.ccs[ccSpec.id] = Math.max(target.ccs[ccSpec.id] || 0, dur);
      actor.rec.ccCount++;
      if (actor.side === 'ally') sess.ccKindsApplied.add(ccSpec.id);
      const cDef = window.IC.Const.CC_MAP.get(ccSpec.id);
      sess.events.push({ type: 'tag', targetUid: target.uid, text: cDef ? cDef.name : ccSpec.id, color: cDef ? cDef.color : '#e3a8ff' });
      sess.events.push({ type: 'fx', fx: 'cc', targetUid: target.uid, isMagic: true });
      sess.events.push({ type: 'se', name: 'cc' });
      if (actor.ability.type === 'on_cc_atk' && ccSpec.id === 'stun') {
        actor.buffs.push({ stat: 'atk', val: actor.ability.val, turns: 2 });
      }
      return true;
    }
    return false;
  }

  function tickStatusAfterAction(u) {
    Object.keys(u.ccs).forEach((k) => {
      u.ccs[k]--;
      if (u.ccs[k] <= 0) delete u.ccs[k];
    });
    u.buffs = u.buffs.filter((b) => { b.turns--; return b.turns > 0; });
    if (u.guardTurns > 0) u.guardTurns--;
    // 拘束中はCT回復停止！
    if (!(u.ccs.bind > 0)) {
      if (u.cds[1] > 0) u.cds[1]--;
      if (u.cds[2] > 0) u.cds[2]--;
    }
  }

  // 1行動分を進める（描画テンポから呼び出される）
  function stepAction(sess) {
    if (sess.finished) return false;
    const allies = aliveSide(sess, 'ally');
    const enemies = aliveSide(sess, 'enemy');
    if (!allies.length || !enemies.length || sess.turn >= MAX_TURNS) {
      finalize(sess, enemies.length === 0 && allies.length > 0);
      return false;
    }

    // ATB推進：誰かが100に到達するまで最小dtを進める
    const living = sess.units.filter((u) => u.alive);
    let minDt = Infinity;
    for (let i = 0; i < living.length; i++) {
      const spd = effStat(living[i], 'spd');
      const need = Math.max(0, 100 - living[i].atb);
      const dt = need / spd;
      if (dt < minDt) minDt = dt;
    }
    for (let i = 0; i < living.length; i++) {
      living[i].atb += effStat(living[i], 'spd') * minDt;
    }
    living.sort((a, b) => b.atb - a.atb || effStat(b, 'spd') - effStat(a, 'spd'));
    const actor = living[0];
    actor.atb -= 100;
    sess.turn++;
    sess.activeActorUid = actor.uid;

    // 毎ターン再生（セット/アビリティ）
    const regPct = (actor.mods.regenPct || 0) + (actor.ability.type === 'self_regen' ? actor.ability.val : 0);
    if (regPct > 0 && actor.hp < actor.maxHp) {
      const rh = Math.max(1, Math.round(actor.maxHp * regPct));
      actor.hp = Math.min(actor.maxHp, actor.hp + rh);
      sess.events.push({ type: 'popup', targetUid: actor.uid, text: '+' + rh, color: '#7ce8ad', big: false });
    }

    // ブレイク復帰チェック
    if (actor.brokenTurns > 0) {
      actor.brokenTurns--;
      sess.lastActionText = actor.name + ' はブレイク中で動けない！';
      sess.events.push({ type: 'popup', targetUid: actor.uid, text: '停止', color: '#9ee0ff', big: false });
      if (actor.brokenTurns <= 0) {
        actor.breakCur = actor.breakMax;
        if (actor.ability.type === 'boss_wall') {
          actor.shield += Math.round(actor.def * actor.ability.val);
        }
      }
      tickStatusAfterAction(actor);
      return true;
    }

    // 気絶・凍結による行動不能
    if ((actor.ccs.stun || 0) > 0 || (actor.ccs.freeze || 0) > 0) {
      const label = actor.ccs.freeze > 0 ? '凍結' : '気絶';
      sess.lastActionText = actor.name + ' は' + label + 'して動けない！';
      sess.events.push({ type: 'popup', targetUid: actor.uid, text: label, color: '#fae16b', big: false });
      tickStatusAfterAction(actor);
      return true;
    }

    // スマートAIでスキル＆対象決定
    const choice = chooseSmartAction(sess, actor);
    if (!choice) return false;
    const { skillIdx, skill, primary } = choice;
    const targets = expandTargets(sess, primary, skill.target);

    // 攻撃モーションイベント発行
    actor.animState = 'windup';
    actor.animTimer = 0.36;
    actor.offsetX = actor.side === 'ally' ? 18 : -18;
    sess.events.push({ type: 'act', actorUid: actor.uid, skillIdx, skillName: skill.name });

    const multPct = Math.round(skill.mult * 100);
    sess.lastActionText = actor.name + ' の「' + skill.name + '」(' + multPct + '%)';
    if (sess.logs.length > 40) sess.logs.shift();
    sess.logs.push(sess.lastActionText);

    if (skillIdx === 1) actor.rec.s2++;
    if (skillIdx === 2) actor.rec.s3++;

    if (skill.kind === 'heal') {
      const healMod = 1 + (actor.mods.healPct || 0) + (actor.ability.type === 'heal_up' ? actor.ability.val : 0);
      const affM = actor.affinityActive ? window.IC.Const.AFFINITY_MULT : 1.0;
      const matk = effStat(actor, 'matk');
      targets.forEach((t) => {
        if (!t.alive) return;
        let lowM = (actor.ability.type === 'low_heal_boost' && t.hp < t.maxHp * 0.5) ? (1 + actor.ability.val) : 1;
        const h = Math.max(1, Math.round(matk * skill.mult * healMod * affM * lowM));
        t.hp = Math.min(t.maxHp, t.hp + h);
        actor.rec.heal += h;
        sess.events.push({ type: 'fx', fx: 'heal', targetUid: t.uid, isMagic: true });
        sess.events.push({ type: 'popup', targetUid: t.uid, text: '+' + h, color: '#7ce8ad', big: false });
        if (skill.cleanse) {
          const cks = Object.keys(t.ccs);
          if (cks.length > 0) {
            delete t.ccs[cks[0]];
            sess.events.push({ type: 'tag', targetUid: t.uid, text: '解除', color: '#e8fff2' });
          }
        }
        const shM = (skill.shieldMult || 0) + (actor.mods.healShield || 0);
        if (shM > 0) t.shield += Math.round(matk * shM);
        if (skill.buff) t.buffs.push({ stat: skill.buff.stat, val: skill.buff.val, turns: skill.buff.turns });
        if (actor.ability.type === 'heal_atk_buff') t.buffs.push({ stat: 'atk', val: actor.ability.val, turns: 2 });
      });
      sess.events.push({ type: 'se', name: 'heal' });
    } else if (skill.kind === 'shield') {
      const defVal = effStat(actor, 'def');
      targets.forEach((t) => {
        if (!t.alive) return;
        const sh = Math.round(defVal * (skill.shieldMult || 1.2) * (actor.affinityActive ? 1.2 : 1.0));
        t.shield += sh;
        actor.rec.heal += Math.round(sh * 0.5);
        sess.events.push({ type: 'fx', fx: 'shield', targetUid: t.uid, isMagic: true });
        sess.events.push({ type: 'popup', targetUid: t.uid, text: '盾+' + sh, color: '#f2d46b', big: false });
      });
      if (skill.guard) {
        actor.guardTurns = 2;
        sess.events.push({ type: 'tag', targetUid: actor.uid, text: '庇う', color: '#f2d46b' });
      }
      sess.events.push({ type: 'se', name: 'heal' });
    } else {
      // 攻撃スキル
      if (actor.ability.type === 'same_target_stack') {
        if (actor.lastTargetUid === primary.uid) actor.sameTargetStacks = Math.min(3, actor.sameTargetStacks + 1);
        else { actor.lastTargetUid = primary.uid; actor.sameTargetStacks = 0; }
      }
      const isMagFx = ['fire','water','wind','light','dark','null','heal','shield','cc','break'].includes(skill.fx);
      const hits = skill.hits || 1;
      const perHitMult = skill.mult / hits;
      targets.forEach((t) => {
        if (!t.alive) return;
        sess.events.push({ type: 'fx', fx: skill.fx || 'slash', targetUid: t.uid, isMagic: isMagFx });
        for (let hi = 0; hi < hits; hi++) {
          if (!t.alive) break;
          applyDamage(sess, actor, t, skill, perHitMult, false);
        }
        if (t.alive && skill.cc) tryApplyCc(sess, actor, t, skill.cc);
        if (t.alive && skill.debuff) t.buffs.push({ stat: skill.debuff.stat, val: skill.debuff.val, turns: skill.debuff.turns });
        if (t.alive && actor.ability.type === 'on_hit_slow' && Math.random() < actor.ability.val) {
          tryApplyCc(sess, actor, t, { id: 'slow', chance: 100 });
        }
        if (t.alive && actor.ability.type === 'mdef_shred') {
          t.buffs.push({ stat: 'mdef', val: -actor.ability.val, turns: 2 });
        }
      });

      // フィン S1追撃アビリティ
      if (skillIdx === 0 && actor.ability.type === 's1_followup' && primary.alive && Math.random() < actor.ability.chance) {
        sess.events.push({ type: 'tag', targetUid: actor.uid, text: '追撃', color: '#7ce0a8' });
        applyDamage(sess, actor, primary, skill, actor.ability.mult, true);
      }

      // カグラ：炎属性味方攻撃共鳴
      if (actor.elem === 'fire') {
        sess.units.forEach((u) => {
          if (u.alive && u.side === actor.side && u.ability.type === 'ally_elem_matk') {
            u.elemStacks = Math.min(5, u.elemStacks + 1);
          }
        });
      }
    }

    // 行動後トリガーアビリティ
    if (skillIdx >= 1 && actor.ability.type === 'skill_cd_ally') {
      const others = aliveSide(sess, actor.side).filter((u) => u.uid !== actor.uid);
      if (others.length) {
        const pick = others[Math.floor(Math.random() * others.length)];
        pick.cds[1] = Math.max(0, pick.cds[1] - 1);
        pick.cds[2] = Math.max(0, pick.cds[2] - 1);
      }
    }
    if (skillIdx >= 1 && actor.ability.type === 'buff_top_dps') {
      const top = aliveSide(sess, actor.side).sort((a, b) => Math.max(b.atk, b.matk) - Math.max(a.atk, a.matk))[0];
      if (top) {
        top.buffs.push({ stat: 'atk', val: actor.ability.val, turns: 2 });
        top.buffs.push({ stat: 'matk', val: actor.ability.val, turns: 2 });
      }
    }
    if (actor.ability.type === 'turn_regen_low') {
      const low = aliveSide(sess, actor.side).sort((a, b) => (a.hp / a.maxHp) - (b.hp / b.maxHp))[0];
      if (low && low.hp < low.maxHp) {
        const h = Math.round(effStat(actor, 'matk') * actor.ability.val);
        low.hp = Math.min(low.maxHp, low.hp + h);
        actor.rec.heal += h;
      }
    }

    actor.actedCount++;
    if (actor.mods.every3tCd && actor.actedCount % 3 === 0) {
      actor.cds[1] = Math.max(0, actor.cds[1] - 1);
      actor.cds[2] = Math.max(0, actor.cds[2] - 1);
    }
    if (actor.ability.type === 'every_3t_shield' && actor.actedCount % 3 === 0) {
      const sh = Math.round(effStat(actor, 'def') * actor.ability.val);
      expandTargets(sess, actor, 'adj').forEach((a) => { a.shield += sh; });
    }

    // CTセット → ステータス経過
    tickStatusAfterAction(actor);
    if (skillIdx === 1) actor.cds[1] = skill.ct;
    if (skillIdx === 2) actor.cds[2] = skill.ct;

    // 勝敗再チェック
    const aNow = aliveSide(sess, 'ally');
    const eNow = aliveSide(sess, 'enemy');
    if (!aNow.length || !eNow.length || sess.turn >= MAX_TURNS) {
      finalize(sess, eNow.length === 0 && aNow.length > 0);
    }
    return true;
  }

  // 演出スキップ：決着まで即座に計算
  function resolveInstant(sess) {
    let guard = 0;
    while (!sess.finished && guard < 200) {
      stepAction(sess);
      sess.events.length = 0;
      guard++;
    }
    return sess.result;
  }

  // 決着処理・報酬付与・総力戦5軸統合スコア・敗因ヒント
  function finalize(sess, victory) {
    if (sess.finished) return;
    sess.finished = true;
    sess.victory = victory;
    const St = window.IC.State;
    const d = St.get();
    d.stats.battles++;
    if (victory) d.stats.wins++; else d.stats.losses++;

    // 演出停止時に全生存ユニットを待機ポーズへリセット（スキップ後の攻撃ポーズ固着を防止）
    for (let i = 0; i < sess.units.length; i++) {
      const u = sess.units[i];
      u.animState = 'idle';
      u.animTimer = 0;
      u.offsetX = 0;
      u.offsetY = 0;
      u.hurtFlash = 0;
    }

    const stg = sess.stage;
    const allies = sess.units.filter((u) => u.side === 'ally');
    const aliveAllies = allies.filter((u) => u.alive);
    const enemies = sess.units.filter((u) => u.side === 'enemy');

    const reward = {
      gold: 0, iron: 0, tokenType: null, token: 0,
      firstClear: false, joinedChar: null,
      drops: [], soldCount: 0, soldGold: 0, soldIron: 0, kiwamiDrops: [],
      score: null, scoreDetail: null, isNewBest: false
    };

    let goldRelic = 1;
    d.ownedRelics.forEach((rid) => {
      const r = window.IC.Equipment.RELIC_MAP.get(rid);
      if (r && r.eff.goldPct) goldRelic += r.eff.goldPct;
    });

    if (victory) {
      reward.gold = Math.round((stg.gold || 150) * goldRelic);
      reward.iron = stg.iron || 0;

      if (sess.mode === 'story') {
        if (!d.clearedStory.includes(stg.id)) {
          d.clearedStory.push(stg.id);
          reward.firstClear = true;
          reward.gold += Math.round((stg.gold || 100) * 0.8);
          if (stg.firstChar && St.unlockChar(stg.firstChar)) reward.joinedChar = stg.firstChar;
        }
      } else if (sess.mode === 'arena') {
        reward.tokenType = 'arena';
        reward.token = stg.token || 6;
        if (!d.clearedArena.includes(stg.id)) {
          d.clearedArena.push(stg.id);
          reward.firstClear = true;
          reward.token += Math.round((stg.token || 6) * 0.8);
          if (stg.firstChar && St.unlockChar(stg.firstChar)) reward.joinedChar = stg.firstChar;
        }
      } else if (sess.mode === 'tower') {
        reward.tokenType = 'tower';
        reward.token = stg.token || 4;
        if (!d.clearedTower.includes(stg.id)) {
          d.clearedTower.push(stg.id);
          reward.firstClear = true;
          reward.token += Math.round((stg.token || 4) * 1.0);
          if (stg.firstChar && St.unlockChar(stg.firstChar)) reward.joinedChar = stg.firstChar;
        }
      } else if (sess.mode === 'raid') {
        reward.tokenType = 'raid';
        reward.token = stg.token || 10;
        if (!d.clearedRaid.includes(stg.id)) {
          d.clearedRaid.push(stg.id);
          reward.firstClear = true;
          reward.token += Math.round((stg.token || 10) * 0.8);
          if (stg.firstChar && St.unlockChar(stg.firstChar)) reward.joinedChar = stg.firstChar;
        }
      } else if (sess.mode === 'total') {
        reward.tokenType = 'total';
        reward.token = stg.token || 14;
      }

      d.cur.gold += reward.gold;
      d.cur.iron += reward.iron;
      d.stats.goldEarned += reward.gold;
      if (reward.tokenType && reward.token > 0) d.cur[reward.tokenType] += reward.token;

      // 装備ドロップ抽選（通常1〜2個、ボス/レイド/総力戦は2個）
      const pool = stg.drops || [];
      if (pool.length > 0) {
        const rolls = (stg.isBoss || sess.mode === 'raid' || sess.mode === 'total') ? 2 : (Math.random() < 0.88 ? 1 : 0);
        for (let i = 0; i < rolls; i++) {
          const defId = pool[Math.floor(Math.random() * pool.length)];
          const q = window.IC.Const.rollQuality(stg.tier || 0);
          const dr = St.addEquipDrop(defId, q, true);
          if (dr) {
            if (q === 4) reward.kiwamiDrops.push(defId);
            if (dr.autoSold) {
              reward.soldCount++;
              reward.soldGold += dr.gold;
              reward.soldIron += dr.iron;
            } else {
              reward.drops.push(dr);
            }
          }
        }
      }
    }

    // 総力戦：敗北しても削り進捗に応じたスコア＆5軸合算を1つの総合スコアで算出！
    if (sess.mode === 'total') {
      const totalEhp = enemies.reduce((s, e) => s + e.maxHp, 0);
      const remEhp = enemies.reduce((s, e) => s + e.hp, 0);
      const ratio = totalEhp > 0 ? Math.max(0, Math.min(1, (totalEhp - remEhp) / totalEhp)) : 0;

      const sSubjugate = victory ? stg.baseScore : Math.round(stg.baseScore * ratio * 0.65);
      const sSpeed     = victory ? Math.max(0, Math.round((MAX_TURNS - sess.turn) * 65)) : 0;
      const hpRatio    = allies.length ? allies.reduce((s, a) => s + (a.alive ? a.hp / a.maxHp : 0), 0) / allies.length : 0;
      const sGuard     = Math.round((aliveAllies.length / Math.max(1, allies.length)) * 1400 + hpRatio * 1000);
      const sTactic    = Math.min(2800, sess.breakCount * 650 + sess.ccKindsApplied.size * 340 + sess.synCount * 140);
      const sBurst     = Math.min(2200, Math.round(sess.maxSingleHit * 0.55));
      const totalScore = sSubjugate + sSpeed + sGuard + sTactic + sBurst;

      reward.score = totalScore;
      reward.scoreDetail = { subjugate: sSubjugate, speed: sSpeed, guard: sGuard, tactic: sTactic, burst: sBurst };
      if (totalScore > (d.totalBest[stg.id] || 0)) {
        d.totalBest[stg.id] = totalScore;
        reward.isNewBest = true;
      }
      // 敗北時でも健闘の総力勲章を少量付与
      if (!victory && ratio >= 0.2) {
        const cons = Math.max(2, Math.round(stg.token * ratio * 0.35));
        reward.tokenType = 'total';
        reward.token = cons;
        d.cur.total += cons;
      }
    }

    // 敗因分析ヒント（良い負け方の可視化）
    let hint = '';
    if (!victory) {
      const hasHealer = allies.some((a) => a.cls === 'priest');
      const hasTank = allies.some((a) => a.cls === 'knight');
      const totalDmg = allies.reduce((s, a) => s + a.rec.dmg, 0);
      const totalHeal = allies.reduce((s, a) => s + a.rec.heal, 0);
      const bossAlive = enemies.find((e) => e.alive && e.isBoss);
      if (sess.turn >= MAX_TURNS) hint = 'ターン上限に到達。火力役や有利属性・防御無視装備を増やしましょう。';
      else if (!hasHealer && totalHeal < 400) hint = '回復役が不在です。プリーストを後列に入れると安定します。';
      else if (!hasTank) hint = '前衛の盾役が不足。ナイトの「庇う」と障壁で後衛を護りましょう。';
      else if (bossAlive && sess.breakCount === 0) hint = 'ボスの防護値を割れませんでした。弱点属性や状態異常技でブレイクを狙いましょう。';
      else if (totalDmg < enemies.reduce((s, e) => s + e.maxHp, 0) * 0.45) hint = '装備の品質更新や2点・3点セット効果、特攻仲間の起用が効果的です。';
      else hint = '惜しい戦いでした。有利属性や陣形の配置見直しで突破できます。';
    }

    sess.result = {
      victory,
      turns: sess.turn,
      aliveCount: aliveAllies.length,
      totalAllies: allies.length,
      breakCount: sess.breakCount,
      maxSingleHit: sess.maxSingleHit,
      ccKinds: sess.ccKindsApplied.size,
      hint,
      reward,
      alliesRec: allies.map((a) => ({
        id: a.id, name: a.name, elem: a.elem, alive: a.alive,
        hp: a.hp, maxHp: a.maxHp, rec: Object.assign({}, a.rec)
      }))
    };
    sess.lastActionText = victory ? '勝利！ 敵部隊を撃破した。' : '敗北。編成を見直そう。';
    sess.events.push({ type: 'se', name: reward.kiwamiDrops.length > 0 ? 'kiwami' : (victory ? 'win' : 'lose') });
    St.saveNow();
  }

  // 次に行動する最大 count 体の行動順を予測（行動順タイムラインバー用）
  function predictActionOrder(sess, count) {
    if (!sess || sess.finished) return [];
    const n = count || 6;
    const living = sess.units.filter((u) => u.alive).map((u) => ({
      u, atb: u.atb, spd: effStat(u, 'spd')
    }));
    if (!living.length) return [];
    const order = [];
    for (let step = 0; step < n; step++) {
      let minDt = Infinity;
      for (let i = 0; i < living.length; i++) {
        const need = Math.max(0, 100 - living[i].atb);
        const dt = need / Math.max(12, living[i].spd);
        if (dt < minDt) minDt = dt;
      }
      for (let i = 0; i < living.length; i++) living[i].atb += living[i].spd * minDt;
      living.sort((a, b) => b.atb - a.atb || b.spd - a.spd);
      order.push(living[0].u);
      living[0].atb -= 100;
    }
    return order;
  }

  return Object.freeze({ createSession, stepAction, resolveInstant, predictActionOrder, MAX_TURNS });
})();
