/* 異界超越 — 上 50% 完全閲覧専用ビュー v2（操作要素ゼロ厳守！）
   ※ 立ち絵は専用台座(.portrait-pedestal)へ配置し、スキル枠と絶対に重ならない構造！
   ※ lore（紹介文）はこのファイル内の renderCodexDetail() でのみ参照・表示する！ */
'use strict';

window.IC = window.IC || {};

window.IC.UIStage = (function () {
  let overlayEl = null;
  let hudTurnEl = null;
  let hudAliveEl = null;
  let hudLogEl = null;
  let hudAutoEl = null;
  let hudAtbEl = null;
  let hudBossEl = null;

  function init(el) { overlayEl = el; }

  function makeTag(text, color, iconId, extraCls) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const kids = [];
    if (iconId) kids.push(A.icon(iconId, 11));
    kids.push(S.el('span', { text }));
    return S.el('span', {
      class: 'tag-pill' + (extraCls ? ' ' + extraCls : ''),
      style: color ? { color, borderColor: color } : undefined
    }, kids);
  }

  // アニメーション付き立ち絵DOM（battle_renderer.js が 4F サイクル更新、絶対に枠裏に隠れない！）
  function makeAnimPortrait(kind, id, displayPx) {
    const atlasKey = kind === 'char' ? 'chars' : kind === 'boss' ? 'bosses' : 'enemies';
    const M = window.IC_ATLAS_META && window.IC_ATLAS_META[atlasKey];
    const span = document.createElement('span');
    span.className = 'ico-atlas js-anim-sprite';
    span.setAttribute('aria-hidden', 'true');
    const sz = displayPx || 68;
    span.style.width = sz + 'px';
    span.style.height = sz + 'px';
    if (M && M.map && M.map[id]) {
      const r = M.map[id];
      const sc = sz / r.w;
      const ry = Math.round(r.y * sc);
      span.dataset.sz = String(sz);
      span.dataset.ry = String(ry);
      span.style.backgroundImage = 'url("' + M.file + '")';
      span.style.backgroundSize = Math.round(M.w * sc) + 'px ' + Math.round(M.h * sc) + 'px';
      span.style.backgroundPosition = '0px -' + ry + 'px';
    }
    return span;
  }

  function formatSkillLine(sk, idx) {
    const S = window.IC.Security;
    const C = window.IC.Const;
    const kindLbl = sk.kind === 'heal' ? '回復' : sk.kind === 'shield' ? '障壁' : (sk.dmgType === 'phys' ? '物理' : '魔法');
    const tgtLbl = sk.target === 'single' ? '単体'
      : sk.target === 'row' ? '横列'
      : sk.target === 'col' ? '縦列'
      : sk.target === 'cross' ? '十字'
      : sk.target === 'adj' ? '隣接'
      : sk.target === 'all' ? '全体'
      : sk.target === 'ally_low' ? '味方単'
      : sk.target === 'ally_all' ? '味方全'
      : '自身';
    const multPct = Math.round((sk.kind === 'shield' ? (sk.shieldMult || sk.mult) : sk.mult) * 100);
    const statLbl = sk.kind === 'heal' ? '魔攻' : sk.kind === 'shield' ? '物防' : kindLbl;
    const ctTxt = sk.ct > 0 ? ('待機' + sk.ct) : '毎回';
    const ccTxt = sk.cc ? (' ' + (C.CC_MAP.get(sk.cc.id)?.name || '') + sk.cc.chance + '%') : '';
    const hitsTxt = sk.hits > 1 ? (' ' + sk.hits + '連') : '';
    const extra = sk.note ? (' — ' + sk.note) : '';
    return S.el('div', { class: 'stg-skill-line s' + (idx + 1) }, [
      S.el('strong', { text: 'S' + (idx + 1) + ' ' + sk.name + ' ', style: { color: idx === 2 ? '#f5dc82' : idx === 1 ? '#8ec8f5' : '#efe6d4' } }),
      S.el('span', { class: 'num', text: '[' + statLbl + ' ' + multPct + '% / ' + tgtLbl + ' / ' + ctTxt + hitsTxt + ccTxt + ']', style: { color: '#d9cfb8' } }),
      extra ? S.el('span', { text: extra, style: { color: '#a8b0c2', fontSize: '9.5px' } }) : null
    ]);
  }

  // --- 戦闘HUD（上部バー ＋ 行動順タイムライン ＋ ボス専用HP/ブレイク結晶バー ＋ 下部ログ） ---
  function renderBattleHud(sess, autoState) {
    const S = window.IC.Security;
    S.clearEl(overlayEl);
    const titleTxt = (sess.stage.code ? sess.stage.code + ' ' : '') + sess.stage.name;
    hudTurnEl = S.el('span', { class: 'num', style: { color: '#f2dc9f' } });
    hudAliveEl = S.el('span', { class: 'num' });
    hudAutoEl = S.el('span', { class: 'num', style: { fontWeight: '700' } });

    const topBar = S.el('div', { class: 'btl-top-hud' }, [
      S.el('span', { text: titleTxt, style: { fontWeight: '700', color: '#efe6d4' } }),
      S.el('div', { style: { display: 'flex', gap: '7px', alignItems: 'center' } }, [
        sess.stage.rule ? S.el('span', { text: sess.stage.rule, style: { color: '#d4ae66', fontSize: '9.5px' } }) : null,
        hudAliveEl,
        hudTurnEl
      ])
    ]);

    hudAtbEl = S.el('div', { class: 'atb-strip' });
    hudBossEl = S.el('div', { class: 'boss-hud', hidden: true });
    hudLogEl = S.el('span', { text: sess.lastActionText || '' });
    const botBar = S.el('div', { class: 'btl-bot-log' }, [hudLogEl, hudAutoEl]);

    overlayEl.appendChild(topBar);
    overlayEl.appendChild(hudAtbEl);
    overlayEl.appendChild(hudBossEl);
    overlayEl.appendChild(botBar);
    refreshBattleHud(sess, autoState);
  }

  function refreshBattleHud(sess, autoState) {
    if (!sess) return;
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const aAlive = sess.units.filter((u) => u.side === 'ally' && u.alive).length;
    const aTot = sess.units.filter((u) => u.side === 'ally').length;
    const eAlive = sess.units.filter((u) => u.side === 'enemy' && u.alive).length;
    const eTot = sess.units.filter((u) => u.side === 'enemy').length;
    if (hudTurnEl) hudTurnEl.textContent = '行動 ' + sess.turn + '/' + window.IC.Battle.MAX_TURNS;
    if (hudAliveEl) hudAliveEl.textContent = '味' + aAlive + '/' + aTot + ' 敵' + eAlive + '/' + eTot;
    if (hudLogEl) hudLogEl.textContent = sess.lastActionText || '';
    if (hudAutoEl) {
      const as = autoState || (window.IC.App && window.IC.App.getAutoRepeat && window.IC.App.getAutoRepeat());
      if (as && as.active) {
        hudAutoEl.textContent = as.stopAfter ? ('周回' + (as.runs + 1) + '戦目(終了予約)') : ('周回' + (as.runs + 1) + '戦目');
        hudAutoEl.style.color = as.stopAfter ? '#f0be59' : '#7ce8ad';
      } else {
        hudAutoEl.textContent = '';
      }
    }

    // 行動順タイムラインバー（次6行動）
    if (hudAtbEl) {
      S.clearEl(hudAtbEl);
      hudAtbEl.appendChild(S.el('span', { text: '行動順', style: { fontWeight: '700', color: '#c8a15a', marginRight: '2px' } }));
      const order = window.IC.Battle.predictActionOrder(sess, 6);
      order.forEach((u, idx) => {
        const thumb = u.isCharSprite ? A.charThumb(u.id, 18, 0) : A.enemyThumb(u.id, 18, u.isBoss, 0);
        hudAtbEl.appendChild(S.el('span', {
          class: 'atb-chip ' + (u.side === 'ally' ? 'is-ally' : 'is-enemy') + (idx === 0 ? ' is-now' : '')
        }, [thumb]));
      });
      if (order.length === 0) {
        hudAtbEl.appendChild(S.el('span', { text: sess.victory ? '討伐完了' : '戦闘終了', style: { color: sess.victory ? '#7ce8ad' : '#eb7a70', fontWeight: '700' } }));
      }
    }

    // ボス専用HP＆防護ブレイク結晶ピップバー
    if (hudBossEl) {
      const boss = sess.units.find((u) => u.side === 'enemy' && u.isBoss);
      if (!boss) {
        hudBossEl.hidden = true;
      } else {
        hudBossEl.hidden = false;
        S.clearEl(hudBossEl);
        const elD = C.ELEM_MAP.get(boss.elem);
        const pct = Math.max(0, Math.min(100, (boss.hp / Math.max(1, boss.maxHp)) * 100));
        const pipMax = Math.min(16, boss.breakMax || 0);
        const pips = [];
        for (let i = 0; i < pipMax; i++) {
          const cls = boss.brokenTurns > 0 ? 'brk-pip is-broken' : (i < boss.breakCur ? 'brk-pip' : 'brk-pip is-off');
          pips.push(S.el('span', { class: cls }));
        }
        hudBossEl.appendChild(S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', gap: '4px' } }, [
          S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '700', color: '#f5dc82' } }, [
            A.icon(elD.icon, 12),
            boss.name,
            boss.phase2 ? S.el('span', { text: '第2形態', style: { color: '#ff9259', fontSize: '9px' } }) : null
          ]),
          S.el('span', { class: 'num', text: boss.hp + ' / ' + boss.maxHp, style: { color: '#efe6d4', fontWeight: '700' } })
        ]));
        hudBossEl.appendChild(S.el('div', { class: 'ui-gauge', style: { height: '7px' } }, [
          S.el('div', { class: 'ui-gauge-fill ehp', style: { width: pct.toFixed(1) + '%' } }),
          S.el('div', { class: 'ui-gauge-frame' })
        ]));
        if (pipMax > 0) {
          hudBossEl.appendChild(S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '9px' } }, [
            S.el('span', { text: boss.brokenTurns > 0 ? ('防護 0/' + boss.breakMax + '（ブレイク中・被ダメ1.55倍）') : ('防護 ' + boss.breakCur + '/' + boss.breakMax), style: { color: boss.brokenTurns > 0 ? '#f5dc82' : '#8ec8f5', fontWeight: '700' } }),
            S.el('span', { class: 'brk-pips' }, pips)
          ]));
        }
      }
    }
  }

  // --- 出撃前ステージプレビュー（中央は実ステージ上のライブ対峙Canvas！） ---
  function renderStagePreview(mode, stg) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const En = window.IC.Enemies;
    const Ch = window.IC.Characters;
    const Eq = window.IC.Equipment;
    const St = window.IC.State;
    const Sd = window.IC.Stages;
    S.clearEl(overlayEl);

    if (!stg) { window.IC.Renderer.setMode('diorama', { theme: 'sanctum' }); return; }
    const d = St.get();
    const isNine = mode === 'total';
    const theme = mode === 'arena' ? 'arena' : mode === 'tower' ? 'tower' : mode === 'raid' ? 'raid' : mode === 'total' ? 'total' : (stg.realm || 'iron');

    // ライブCanvasへ味方・敵配置を送る（空っぽの黒箱を廃止！）
    const party = isNine ? d.party9 : d.party5;
    const allies = [];
    for (let c = 0; c < 9; c++) if (party.cells[c]) allies.push({ id: party.cells[c], cell: c });

    const enemies = [];
    const shown = new Set();
    const resNotes = [];
    if (mode === 'arena') {
      stg.squad.forEach(([cid, cell]) => {
        const ch = Ch.get(cid);
        if (!ch) return;
        const r = Math.floor(cell / 3), col = 2 - (cell % 3);
        enemies.push({ id: ch.id, name: ch.name, cell: r * 3 + col, isBoss: false, isChar: true });
      });
    } else {
      stg.enemies.forEach(([eid, cell]) => {
        const en = En.get(eid);
        if (!en) return;
        const r = Math.floor(cell / 3), col = 2 - (cell % 3);
        enemies.push({ id: en.id, name: en.name, cell: r * 3 + col, isBoss: en.isBoss, isChar: false });
        if (!shown.has(en.id)) {
          shown.add(en.id);
          const rks = Object.keys(en.ccRes || {}).filter((k) => en.ccRes[k] > 0);
          if (rks.length > 0 && (en.isBoss || resNotes.length < 2)) {
            resNotes.push(en.name + ': ' + rks.map((k) => (C.CC_MAP.get(k)?.name || k) + (en.ccRes[k] >= 100 ? '無効' : en.ccRes[k] + '%')).join('/'));
          }
        }
      });
    }
    window.IC.Renderer.setMode('stage_preview', { theme, isNine, allies, enemies });

    const pp = St.calcPartyPower(isNine, mode);
    const rec = Sd.getRecommendedPower(mode, stg);
    const ratio = rec > 0 ? pp.total / rec : 1;
    const pCol = ratio >= 1.0 ? '#7ce8ad' : ratio >= 0.8 ? '#f5dc82' : '#eb7a70';
    const affCount = allies.filter((a) => St.computeCharBuild(a.id, { mode })?.hasModeAffinity).length;
    const mDef = C.MODE_MAP.get(mode);
    const charOwned = stg.firstChar ? d.ownedChars.includes(stg.firstChar) : false;

    const hdr = S.el('div', { class: 'stg-box', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, [
      S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, [
        A.icon(mDef.icon, 15),
        S.el('span', { class: 'stg-title', text: (stg.code ? stg.code + ' ' : stg.rank ? '[' + stg.rank + '] ' : '') + stg.name }),
        stg.firstChar ? (charOwned
          ? makeTag(Ch.get(stg.firstChar).name + ' 加入済', '#7ce8ad')
          : makeTag('初回加入: ' + Ch.get(stg.firstChar).name, '#f5dc82')) : null
      ]),
      S.el('div', { class: 'num', style: { fontSize: '10px', textAlign: 'right' } }, [
        S.el('span', { text: '自軍 ' + pp.total, style: { color: pCol, fontWeight: '700' } }),
        S.el('span', { text: ' / 推奨 ' + rec, style: { color: '#c2b8a3' } }),
        affCount > 0 ? S.el('span', { text: ' 特攻' + affCount, style: { color: '#f5dc82', fontWeight: '700' } }) : null
      ])
    ]);

    const ftr = S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' } });
    if (stg.rule || stg.weak || stg.tip) {
      ftr.appendChild(S.el('div', { style: { fontSize: '9.5px', color: '#f2dc9f' },
        text: [stg.rule ? '規則: ' + stg.rule : '', stg.weak ? '有効: ' + stg.weak : '', stg.tip || ''].filter(Boolean).join(' ／ ')
      }));
    }
    if (resNotes.length > 0) {
      ftr.appendChild(S.el('div', { style: { fontSize: '9.5px', color: '#a8c2e0' }, text: '固有耐性 — ' + resNotes.slice(0, 2).join(' ／ ') }));
    }
    ftr.appendChild(S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap', fontSize: '10px' } }, [
      S.el('span', { class: 'cur-item', style: { color: '#f5cc58' } }, [A.icon('cu_gold', 12), '金貨 ' + (stg.gold || 0)]),
      stg.iron ? S.el('span', { class: 'cur-item', style: { color: '#b8c7de' } }, [A.icon('cu_iron', 12), '古鉄 ' + stg.iron]) : null,
      stg.token && mode !== 'story' ? S.el('span', { class: 'cur-item' }, [A.icon('cu_' + mode, 12), (C.CUR_MAP.get(mode)?.name || '証') + ' ' + stg.token]) : null,
      mode === 'total' ? S.el('span', { class: 'num', text: '最高 ' + (d.totalBest[stg.id] || 0) + '点', style: { color: '#fff3b8', fontWeight: '700' } }) : null
    ]));
    if (stg.drops && stg.drops.length > 0) {
      const drLine = S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '3px', flexWrap: 'wrap', fontSize: '9.5px', color: '#c2b8a3' } }, [
        S.el('span', { text: '装備:' })
      ]);
      stg.drops.forEach((did) => {
        const def = Eq.get(did);
        if (!def) return;
        drLine.appendChild(S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '2px', background: '#111622', padding: '0 4px', border: '1px solid #354159' } }, [
          A.equipIcon(def.id, 13), S.el('span', { text: def.name })
        ]));
      });
      ftr.appendChild(drLine);
    }

    overlayEl.appendChild(hdr);
    overlayEl.appendChild(ftr);
  }

  // --- 編成・キャラ詳細プレビュー（二重グリッド解消＆立ち絵台座で重なりゼロ！※lore非表示） ---
  function renderPartyStage(isNine, focusCharId, selCell) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const St = window.IC.State;
    const Sd = window.IC.Stages;
    S.clearEl(overlayEl);

    const d = St.get();
    const party = isNine ? d.party9 : d.party5;
    const form = isNine ? Sd.FORM9_MAP.get(party.formId) : Sd.FORM5_MAP.get(party.formId);
    const ids = party.cells.filter(Boolean);
    const pp = St.calcPartyPower(isNine, isNine ? 'total' : 'story');

    if (focusCharId) {
      const ch = window.IC.Characters.get(focusCharId);
      if (ch) {
        window.IC.Renderer.setMode('diorama', { theme: ch.realm });
        const bSolo = St.computeCharBuild(ch.id);
        const inIdx = party.cells.indexOf(ch.id);
        const slotEff = inIdx >= 0 ? (form?.slots.find((s) => s.cell === inIdx)?.eff) : null;
        const bTeam = inIdx >= 0 ? St.computeCharBuild(ch.id, { formEff: slotEff, synBonus: pp.syn.bonus }) : bSolo;
        const elD = C.ELEM_MAP.get(ch.elem), rcD = C.RACE_MAP.get(ch.race), clD = C.CLASS_MAP.get(ch.cls), mdD = C.MODE_MAP.get(ch.affinity);

        const topRow = S.el('div', { style: { display: 'flex', gap: '6px', alignItems: 'stretch' } }, [
          // 専用立ち絵台座（絶対にスキル枠の裏に隠れない！）
          S.el('div', { class: 'ui-slot portrait-pedestal' }, [
            makeAnimPortrait('char', ch.id, 66)
          ]),
          S.el('div', { class: 'stg-box', style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' } }, [
            S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', flexWrap: 'wrap', gap: '3px' } }, [
              S.el('span', { class: 'stg-title', text: ch.name }),
              S.el('span', { class: 'num', style: { color: '#f5dc82', fontSize: '10px', fontWeight: '700' },
                text: inIdx >= 0 && bTeam.power !== bSolo.power
                  ? ('単体 ' + bSolo.power + '（陣込 ' + bTeam.power + '）')
                  : ('単体戦力 ' + bSolo.power) })
            ]),
            S.el('div', { class: 'chip-wrap' }, [
              makeTag(elD.name, elD.color, elD.icon),
              makeTag(rcD.name, '#dfd6c2', rcD.icon),
              makeTag(clD.name, '#b8c8e6', clD.icon),
              makeTag(mdD.name + '特攻', mdD.color, mdD.icon)
            ]),
            S.el('div', { class: 'stg-grid-stats' }, [
              statPair('HP', bSolo.stats.hp), statPair('物攻', bSolo.stats.atk), statPair('魔攻', bSolo.stats.matk), statPair('速度', bSolo.stats.spd),
              statPair('物防', bSolo.stats.def), statPair('魔防', bSolo.stats.mdef), statPair('会心', bSolo.stats.crit + '%'),
              statPair('装備', ['weapon','armor','acc'].filter((sl) => bSolo.worn[sl]).length + '/3')
            ])
          ])
        ]);

        // 装着中の3箇所ミニ表示
        const wornRow = S.el('div', { class: 'stg-box', style: { display: 'flex', gap: '6px', alignItems: 'center', flexWrap: 'wrap', fontSize: '10px' } }, [
          ...C.EQUIP_SLOTS.map((sl) => {
            const w = bSolo.worn[sl.id];
            const q = w ? C.QUALITIES[w.inst.quality] : null;
            return S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', color: q ? q.color : '#7e889e' } }, [
              w ? A.equipIcon(w.def.id, 15) : A.icon(sl.icon, 13),
              w ? (q.badge + ' ' + w.def.name) : (sl.name + ': なし')
            ]);
          }),
          bSolo.activeSets.length > 0
            ? S.el('span', { style: { color: '#7ce8ad', marginLeft: 'auto', fontWeight: '700' }, text: bSolo.activeSets.map((a) => a.set.name + '(' + a.tier + ')').join(' ') })
            : null
        ]);

        const mid = S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' } }, [
          S.el('div', { style: { fontSize: '10px', color: '#f2dc9f' } }, [
            S.el('strong', { text: '特性「' + ch.ability.name + '」 ' }),
            S.el('span', { text: ch.ability.desc, style: { color: '#d8ceb8' } })
          ]),
          formatSkillLine(ch.skills[0], 0),
          formatSkillLine(ch.skills[1], 1),
          formatSkillLine(ch.skills[2], 2)
        ]);
        overlayEl.appendChild(topRow);
        overlayEl.appendChild(wornRow);
        overlayEl.appendChild(mid);
        return;
      }
    }

    // 配置／陣形プレビュー：上はライブ3×3実地ジオラマCanvas（二重箱なし！）
    window.IC.Renderer.setMode('party_diorama', {
      theme: isNine ? 'total' : 'iron',
      isNine,
      slots: form ? form.slots : [],
      cells: party.cells,
      selCell: selCell ?? null
    });

    const hdr = S.el('div', { class: 'stg-box', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' } }, [
      S.el('span', { class: 'stg-title', text: (isNine ? '総力戦 9人' : '通常 5人') + ' — ' + (form ? form.name : '') }),
      S.el('span', { class: 'num', text: ids.length + '/' + (isNine ? 9 : 5) + '人  部隊戦力 ' + pp.total, style: { color: '#f5dc82', fontWeight: '700', fontSize: '10.5px' } })
    ]);

    const synBox = S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'flex', flexWrap: 'wrap', gap: '3px', alignItems: 'center' } }, [
      S.el('span', { text: '発動シナジー:', style: { fontSize: '10px', color: '#c8a15a', fontWeight: '700', marginRight: '2px' } })
    ]);
    if (pp.syn.active.length === 0) {
      synBox.appendChild(S.el('span', { text: '同属性/種族/クラス2人以上、または5属性・5種族混成で発動', style: { fontSize: '9.5px', color: '#a8b0c2' } }));
    } else {
      pp.syn.active.slice(0, 6).forEach((sy) => synBox.appendChild(makeTag(sy.label + ' ' + sy.desc, '#f2dc9f')));
    }

    overlayEl.appendChild(hdr);
    overlayEl.appendChild(synBox);
  }

  // --- 装備比較プレビュー（中央に装着中3箇所＋セット進捗ピップを配置、空白ゼロ！※lore非表示） ---
  function renderEquipStage(charId, previewInst) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const Eq = window.IC.Equipment;
    const St = window.IC.State;
    S.clearEl(overlayEl);
    window.IC.Renderer.setMode('diorama', { theme: 'steam' });

    const curBuild = charId ? St.computeCharBuild(charId) : null;
    if (!previewInst) {
      if (curBuild) renderPartyStage(false, charId);
      return;
    }
    const def = Eq.get(previewInst.defId);
    const q = C.QUALITIES[previewInst.quality] || C.QUALITIES[0];
    const isKiwami = previewInst.quality === 4;
    const itemStats = Eq.calcStats(def, previewInst.quality);
    const slotD = C.SLOT_MAP.get(def.slot);
    const setD = def.setId ? Eq.getSet(def.setId) : null;
    const ownerId = previewInst.uid ? St.getEquipOwner(previewInst.uid) : null;
    const ownerName = ownerId ? (window.IC.Characters.get(ownerId)?.name || '') : '未装着';

    overlayEl.appendChild(S.el('div', { class: isKiwami ? 'ui-card-kiwami' : 'stg-box', style: { display: 'flex', alignItems: 'center', gap: '8px', padding: '4px 7px' } }, [
      S.el('div', { class: isKiwami ? 'ui-slot-kiwami' : 'ui-slot', style: { width: '52px', height: '52px', flex: '0 0 52px' } }, [
        A.equipIcon(def.id, 36)
      ]),
      S.el('div', { style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' } }, [
        S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, [
          isKiwami ? A.icon('ut_crown', 14) : null,
          S.el('span', { class: 'stg-title', text: def.name, style: { color: q.color } }),
          makeTag(q.badge + ' (' + Math.round(q.mult * 100) + '%)', q.color, isKiwami ? 'ut_crown' : null, isKiwami ? 'tag-kiwami' : '')
        ]),
        S.el('div', { class: 'chip-wrap' }, [
          makeTag(slotD.name, '#d9cfb8', slotD.icon),
          setD ? makeTag(setD.name + 'セット', '#8ce0a8') : makeTag('固有単体名品', '#f2d46b'),
          def.affinity ? makeTag((C.MODE_MAP.get(def.affinity)?.name || '') + '特攻', C.MODE_MAP.get(def.affinity)?.color) : null,
          previewInst.uid ? makeTag(ownerId ? ('装着: ' + ownerName) : '未装着', ownerId ? '#8ec8f5' : '#a8b0c2') : null
        ]),
        S.el('div', { style: { fontSize: '9.5px', color: '#c2b8a3' }, text: '入手: ' + def.source + (setD ? '（★極はドロップ限定）' : '（交換所で★極確定）') })
      ])
    ]));

    overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, [
      S.el('div', { class: 'stg-grid-stats' }, [
        itemStats.hp   ? statPair('HP', '+' + itemStats.hp) : null,
        itemStats.atk  ? statPair('物攻', '+' + itemStats.atk) : null,
        itemStats.matk ? statPair('魔攻', '+' + itemStats.matk) : null,
        itemStats.def  ? statPair('物防', '+' + itemStats.def) : null,
        itemStats.mdef ? statPair('魔防', '+' + itemStats.mdef) : null,
        itemStats.spd  ? statPair('速度', '+' + itemStats.spd) : null,
        itemStats.crit ? statPair('会心', '+' + itemStats.crit + '%') : null
      ].filter(Boolean)),
      setD ? S.el('div', { style: { fontSize: '10px', color: '#b5e6c9' }, text: '【2点】' + setD.p2 + '　【3点】' + setD.p3 }) : null,
      def.passiveText ? S.el('div', { style: { fontSize: '10px', color: '#f5dc82' }, text: '固有効果: ' + def.passiveText }) : null
    ]));

    if (curBuild) {
      const afterBuild = St.computeCharBuild(charId, { overrideSlot: def.slot, overrideItem: previewInst });
      // 中段：現在の3箇所スロット＋セット進捗ピップ（空白を解消しビルド状況を一望！）
      const slotGrid = S.el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '4px' } }, C.EQUIP_SLOTS.map((sl) => {
        const w = curBuild.worn[sl.id];
        const wq = w ? C.QUALITIES[w.inst.quality] : null;
        const isTarget = sl.id === def.slot;
        return S.el('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: '4px', padding: '3px 5px', fontSize: '9.5px',
            background: isTarget ? 'rgba(68,52,22,0.55)' : 'rgba(13,18,28,0.85)',
            border: '1px solid ' + (isTarget ? '#e5c176' : '#394661')
          }
        }, [
          w ? A.equipIcon(w.def.id, 18) : A.icon(sl.icon, 14),
          S.el('div', { style: { minWidth: 0 } }, [
            S.el('div', { text: sl.name + (isTarget ? ' ◀変更先' : ''), style: { fontSize: '8.5px', color: isTarget ? '#f5dc82' : '#8f96a8' } }),
            S.el('div', { text: w ? w.def.name : '未装着', style: { color: wq ? wq.color : '#6e768a', fontWeight: '700', lineHeight: '1.15' } })
          ])
        ]);
      }));

      const setCountAfter = new Map();
      ['weapon','armor','acc'].forEach((sl) => {
        const w = afterBuild.worn[sl];
        if (w && w.def.setId) setCountAfter.set(w.def.setId, (setCountAfter.get(w.def.setId) || 0) + 1);
      });
      const pipKids = [S.el('span', { text: '装着後セット:', style: { fontSize: '9.5px', color: '#c8a15a', fontWeight: '700' } })];
      if (setCountAfter.size === 0) pipKids.push(S.el('span', { text: 'なし', style: { fontSize: '9.5px', color: '#8f96a8' } }));
      setCountAfter.forEach((cnt, sid) => {
        const sd = Eq.getSet(sid);
        const pEl = S.el('span', { style: { display: 'inline-flex', alignItems: 'center', fontSize: '9.5px', color: cnt >= 2 ? '#7ce8ad' : '#c2b8a3', marginRight: '6px' } }, [
          sd.name + ' ',
          S.el('span', { class: 'set-pip' + (cnt >= 1 ? ' is-on' : '') }),
          S.el('span', { class: 'set-pip' + (cnt >= 2 ? ' is-on' : '') }),
          S.el('span', { class: 'set-pip' + (cnt >= 3 ? ' is-on' : '') })
        ]);
        pipKids.push(pEl);
      });

      overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '4px' } }, [
        S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '5px', fontSize: '10px', color: '#efe6d4', fontWeight: '700' } }, [
          A.charThumb(curBuild.ch.id, 20, 0),
          curBuild.ch.name + ' の現在装備'
        ]),
        slotGrid,
        S.el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '3px', alignItems: 'center' } }, pipKids)
      ]));

      overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '2px' } }, [
        S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px' } }, [
          S.el('span', { text: '単体戦力比較', style: { color: '#f2dc9f', fontWeight: '700' } }),
          deltaSpan(curBuild.power + ' → ' + afterBuild.power, afterBuild.power - curBuild.power)
        ]),
        S.el('div', { class: 'stg-grid-stats' }, [
          cmpPair('HP', curBuild.stats.hp, afterBuild.stats.hp),
          cmpPair('物攻', curBuild.stats.atk, afterBuild.stats.atk),
          cmpPair('魔攻', curBuild.stats.matk, afterBuild.stats.matk),
          cmpPair('速度', curBuild.stats.spd, afterBuild.stats.spd),
          cmpPair('物防', curBuild.stats.def, afterBuild.stats.def),
          cmpPair('魔防', curBuild.stats.mdef, afterBuild.stats.mdef),
          cmpPair('会心', curBuild.stats.crit, afterBuild.stats.crit, '%')
        ])
      ]));
    }
  }

  // --- 拠点プレビュー（※lore非表示） ---
  function renderBaseStage(subTab, info) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const St = window.IC.State;
    S.clearEl(overlayEl);

    if (subTab === 'exped') {
      const pv = St.getExpeditionPreview();
      const pickStg = info && info.stageId ? window.IC.Stages.STORY_STAGE_MAP.get(info.stageId) : null;
      const pickMems = (info && Array.isArray(info.members) ? info.members : []);
      const showStg = pv.active ? pv.stage : pickStg;
      window.IC.Renderer.setMode('diorama', { theme: showStg ? showStg.realm : 'grove' });
      const topBox = S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '4px', padding: '7px 9px' } }, [
        S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } }, [
          S.el('span', { class: 'stg-title', text: pv.active ? ('遠征中：' + pv.stage.code + ' ' + pv.stage.name) : (showStg ? ('遠征予定：' + showStg.code + ' ' + showStg.name) : '遠征隊 待機中') }),
          makeTag(pv.active ? '派遣中' : '待機中', pv.active ? '#7ce8ad' : '#f2dc9f')
        ]),
        S.el('div', { style: { fontSize: '10.5px', color: '#d8ceb8', lineHeight: '1.45' },
          text: pv.active
            ? '遠征メンバーが現地を探索しています。1分後から最大12時間分を受け取れます。'
            : '踏破済みの通常エリアへ仲間（最大5人）を送り出し、留守のあいだに金貨・古鉄片・装備を集められます。'
        })
      ]);
      overlayEl.appendChild(topBox);

      const lineup = pv.active ? St.get().expedition.members : pickMems;
      if (lineup.length > 0) {
        overlayEl.appendChild(S.el('div', { style: { flex: '1 1 0', display: 'flex', gap: '10px', alignItems: 'flex-end', justifyContent: 'center', paddingBottom: '12px' } },
          lineup.map((cid) => S.el('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2px' } }, [
            makeAnimPortrait('char', cid, 52),
            S.el('span', { text: window.IC.Characters.get(cid)?.name || '', style: { fontSize: '9.5px', color: '#efe6d4', fontWeight: '700', textShadow: '0 1px 2px #07090f' } })
          ]))
        ));
      } else {
        overlayEl.appendChild(S.el('div', { style: { flex: '1 1 0', display: 'flex', alignItems: 'center', justifyContent: 'center' } }, [
          S.el('span', { text: '派遣する仲間を選ぶと、ここに隊列が表示されます', style: { fontSize: '10.5px', color: '#dfd6c2', background: 'rgba(13,16,23,0.72)', padding: '5px 10px', border: '1px solid rgba(200,161,90,0.45)' } })
        ]));
      }

      const botBox = S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '5px', padding: '7px 9px' } });
      if (pv.active) {
        const hrs = Math.floor(pv.mins / 60), remM = pv.mins % 60;
        const pct = Math.min(100, Math.round((pv.elapsedMs / window.IC.Const.EXPEDITION_CAP_MS) * 100));
        botBox.appendChild(S.el('div', { class: 'ui-gauge', style: { height: '10px' } }, [
          S.el('div', { class: 'ui-gauge-fill ct', style: { width: pct + '%' } }),
          S.el('div', { class: 'ui-gauge-frame' })
        ]));
        botBox.appendChild(S.el('div', { class: 'num', style: { fontSize: '11px', color: '#efe6d4' }, text: '経過 ' + hrs + '時間' + remM + '分 / 上限12時間（' + pct + '%）' + (pv.capped ? ' 【満了】' : '') }));
        if (pv.anomaly) {
          botBox.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#eb7a70' }, text: '時刻の乱れを検知したため、今回の経過分は保留されました。呼び戻して再派遣できます。' }));
        } else {
          botBox.appendChild(S.el('div', { style: { display: 'flex', gap: '12px', fontSize: '12px', fontWeight: '700', flexWrap: 'wrap' } }, [
            S.el('span', { class: 'cur-item', style: { color: '#f5cc58' } }, [A.icon('cu_gold', 14), '金貨 +' + pv.gold]),
            S.el('span', { class: 'cur-item', style: { color: '#b8c7de' } }, [A.icon('cu_iron', 14), '古鉄 +' + pv.iron]),
            S.el('span', { text: '装備抽選 ' + pv.dropRolls + '回', style: { color: '#8ec8f5' } })
          ]));
        }
      } else if (showStg) {
        const cnt = Math.max(1, pickMems.length);
        const estMult = 0.4 + cnt * 0.14;
        const estGoldHr = Math.round((showStg.gold || 120) * estMult * 1.2);
        const estIronHr = Math.max(1, Math.round((showStg.iron || 2) * estMult * 1.1));
        botBox.appendChild(S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px', flexWrap: 'wrap', gap: '6px' } }, [
          S.el('span', { text: '1時間あたり目安（' + (pickMems.length || 1) + '人）:', style: { color: '#c8a15a', fontWeight: '700' } }),
          S.el('span', { class: 'num', style: { color: '#f5cc58', fontWeight: '700' }, text: '金貨約' + estGoldHr + ' / 古鉄約' + estIronHr })
        ]));
        botBox.appendChild(S.el('div', { style: { fontSize: '9.5px', color: '#a8b0c2' }, text: '受取可能：1分後〜上限12時間 ／ 自動売却設定と連動 ／ 編成中の仲間も兼任派遣可' }));
      } else {
        botBox.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#a8b0c2' }, text: '通常エリア「1-1」を踏破すると遠征隊を派遣できるようになります。' }));
      }
      overlayEl.appendChild(botBox);
      return;
    }

    if (info && info.kind === 'char') { renderPartyStage(false, info.charId); return; }
    if (info && info.kind === 'equip') { renderEquipStage(null, { uid: 0, defId: info.defId, quality: info.quality ?? 1 }); return; }

    window.IC.Renderer.setMode('diorama', { theme: subTab === 'shop' ? 'dune' : 'sanctum' });
    const d = St.get();
    overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
      S.el('div', { class: 'stg-title', text: subTab === 'shop' ? '旅商の店' : '証の交換所' }),
      S.el('div', { style: { fontSize: '11px', color: '#d8ceb8', lineHeight: '1.55' },
        text: subTab === 'shop'
          ? '金貨で仲間・装備・陣形・恒久遺物を確定で迎えられます。品目を押すとここに詳細能力が表示されます。'
          : '各モードの証・古鉄片で仲間・陣形・固有単体名品（逸品／★極）を確定交換できます。'
      })
    ]));
    overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '5px', padding: '7px' } },
      window.IC.Const.CURRENCIES.map((cu) => S.el('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '3px 6px', background: '#111622', border: '1px solid #354059' } }, [
        S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10.5px', color: '#d8ceb8' } }, [A.icon(cu.icon, 14), cu.name]),
        S.el('span', { class: 'num', text: String(d.cur[cu.id] || 0), style: { fontWeight: '700', color: cu.color, fontSize: '12px' } })
      ]))
    ));
  }

  // ===========================================================================
  // ★ 図鑑詳細プレビュー：.lore（紹介文）を参照・表示する唯一の場所！
  //   立ち絵は専用台座(.portrait-pedestal)へ配置しスキル枠と重なりゼロ！
  // ===========================================================================
  function renderCodexDetail(cat, itemId) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const St = window.IC.State;
    S.clearEl(overlayEl);
    const d = St.get();

    if (cat === 'char') {
      const ch = window.IC.Characters.get(itemId) || window.IC.Characters.LIST[0];
      const owned = d.ownedChars.includes(ch.id);
      window.IC.Renderer.setMode('diorama', { theme: ch.realm });
      const elD = C.ELEM_MAP.get(ch.elem), rcD = C.RACE_MAP.get(ch.race), clD = C.CLASS_MAP.get(ch.cls), mdD = C.MODE_MAP.get(ch.affinity);

      overlayEl.appendChild(S.el('div', { style: { display: 'flex', gap: '6px', alignItems: 'stretch' } }, [
        S.el('div', { class: 'ui-slot portrait-pedestal' }, [
          makeAnimPortrait('char', ch.id, 68)
        ]),
        S.el('div', { class: 'stg-box', style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, [
            S.el('span', { class: 'stg-title', text: ch.name + '（' + ch.kana + '）' }),
            makeTag(owned ? '加入済' : '未加入', owned ? '#7ce8ad' : '#a8b0c2')
          ]),
          S.el('div', { class: 'chip-wrap' }, [
            makeTag(elD.name, elD.color, elD.icon),
            makeTag(rcD.name, '#dfd6c2', rcD.icon),
            makeTag(clD.name, '#b8c8e6', clD.icon),
            makeTag(mdD.name + '特攻', mdD.color, mdD.icon)
          ]),
          S.el('div', { class: 'stg-grid-stats' }, [
            statPair('HP', ch.stats.hp), statPair('物攻', ch.stats.atk), statPair('魔攻', ch.stats.matk), statPair('速度', ch.stats.spd),
            statPair('物防', ch.stats.def), statPair('魔防', ch.stats.mdef), statPair('会心', ch.stats.crit + '%'), statPair('出身', C.REALM_MAP.get(ch.realm)?.name.slice(0, 2) || '')
          ]),
          S.el('div', { style: { fontSize: '9.5px', color: '#f2dc9f' }, text: '加入: ' + ch.join + ' ／ 特性: ' + ch.ability.name })
        ])
      ]));

      overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, [
        S.el('div', { style: { fontSize: '9.5px', color: '#d8ceb8' }, text: '特性効果: ' + ch.ability.desc }),
        formatSkillLine(ch.skills[0], 0),
        formatSkillLine(ch.skills[1], 1),
        formatSkillLine(ch.skills[2], 2)
      ]));

      // ★ 図鑑限定の紹介文（古羊皮紙枠）
      overlayEl.appendChild(S.el('div', { class: 'ui-parchment', style: { marginTop: 'auto' }, text: ch.lore }));
      return;
    }

    if (cat === 'enemy') {
      const en = window.IC.Enemies.get(itemId) || window.IC.Enemies.LIST[0];
      const seen = d.seenEnemies.includes(en.id);
      window.IC.Renderer.setMode('diorama', { theme: en.realm });
      const elD = C.ELEM_MAP.get(en.elem), rcD = C.RACE_MAP.get(en.race), clD = C.CLASS_MAP.get(en.cls);
      const rks = Object.keys(en.ccRes || {}).filter((k) => en.ccRes[k] > 0);
      const resTxt = rks.length ? rks.map((k) => (C.CC_MAP.get(k)?.name || k) + (en.ccRes[k] >= 100 ? '無効' : en.ccRes[k] + '%')).join(' / ') : '固有耐性なし';

      overlayEl.appendChild(S.el('div', { style: { display: 'flex', gap: '6px', alignItems: 'stretch' } }, [
        S.el('div', { class: 'ui-slot portrait-pedestal' }, [
          makeAnimPortrait(en.isBoss ? 'boss' : 'enemy', en.id, en.isBoss ? 72 : 66)
        ]),
        S.el('div', { class: 'stg-box', style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '2px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px', flexWrap: 'wrap' } }, [
            S.el('span', { class: 'stg-title', text: en.name }),
            makeTag(seen ? (en.isBoss ? 'ボス・遭遇済' : '遭遇済') : '未遭遇', seen ? '#f2dc9f' : '#8f96a8')
          ]),
          S.el('div', { class: 'chip-wrap' }, [
            makeTag(elD.name, elD.color, elD.icon),
            makeTag(rcD.name, '#dfd6c2', rcD.icon),
            makeTag(clD.name, '#b8c8e6', clD.icon),
            en.breakMax > 0 ? makeTag('防護 ' + en.breakMax, '#8ec8f5', 'ut_break') : null
          ]),
          S.el('div', { class: 'stg-grid-stats' }, [
            statPair('HP', en.stats.hp), statPair('物攻', en.stats.atk), statPair('魔攻', en.stats.matk), statPair('速度', en.stats.spd),
            statPair('物防', en.stats.def), statPair('魔防', en.stats.mdef), statPair('会心', en.stats.crit + '%'), statPair('領域', C.REALM_MAP.get(en.realm)?.name.slice(0, 2) || '')
          ]),
          S.el('div', { style: { fontSize: '9.5px', color: '#a8d0f0' }, text: '状態異常耐性: ' + resTxt })
        ])
      ]));

      overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, [
        S.el('div', { style: { fontSize: '9.5px', color: '#d8ceb8' }, text: '特性「' + en.ability.name + '」: ' + en.ability.desc }),
        formatSkillLine(en.skills[0], 0),
        formatSkillLine(en.skills[1], 1),
        formatSkillLine(en.skills[2], 2)
      ]));

      // ★ 図鑑限定の紹介文（古羊皮紙枠）
      overlayEl.appendChild(S.el('div', { class: 'ui-parchment', style: { marginTop: 'auto' }, text: en.lore }));
      return;
    }

    if (cat === 'equip') {
      const def = window.IC.Equipment.get(itemId) || window.IC.Equipment.LIST[0];
      window.IC.Renderer.setMode('diorama', { theme: 'sanctum' });
      const seen = d.seenEquip.includes(def.id);
      const slotD = C.SLOT_MAP.get(def.slot);
      const setD = def.setId ? window.IC.Equipment.getSet(def.setId) : null;
      const stBase = window.IC.Equipment.calcStats(def, 0);
      const stMax = window.IC.Equipment.calcStats(def, 4);

      overlayEl.appendChild(S.el('div', { style: { display: 'flex', gap: '6px', alignItems: 'stretch' } }, [
        S.el('div', { class: 'ui-slot-kiwami portrait-pedestal' }, [
          A.equipIcon(def.id, 48)
        ]),
        S.el('div', { class: 'stg-box', style: { flex: '1 1 auto', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '3px', justifyContent: 'center' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' } }, [
            S.el('span', { class: 'stg-title', text: def.name }),
            makeTag(seen ? '取得済' : '未取得', seen ? '#7ce8ad' : '#8f96a8')
          ]),
          S.el('div', { class: 'chip-wrap' }, [
            makeTag(slotD.name, '#d9cfb8', slotD.icon),
            makeTag('ドロップ順 #' + def.dropOrder, '#b8c8e6'),
            setD ? makeTag(setD.name + 'セット', '#8ce0a8') : makeTag('固有単体名品', '#f2d46b'),
            def.affinity ? makeTag((C.MODE_MAP.get(def.affinity)?.name || '') + '特攻', C.MODE_MAP.get(def.affinity)?.color) : null
          ]),
          S.el('div', { style: { fontSize: '9.5px', color: '#c2b8a3' }, text: '入手先: ' + def.source + (setD ? '（★極はドロップ限定）' : '（交換所で★極確定可）') })
        ])
      ]));

      overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { display: 'flex', flexDirection: 'column', gap: '3px' } }, [
        S.el('div', { style: { fontSize: '10px', color: '#c8a15a', fontWeight: '700' }, text: '品質ごとの能力幅（普通 → ★極）' }),
        S.el('div', { class: 'stg-grid-stats' }, Object.keys(stBase).map((k) => {
          const nm = { hp:'HP', atk:'物攻', matk:'魔攻', def:'物防', mdef:'魔防', spd:'速度', crit:'会心' }[k] || k;
          const u = k === 'crit' ? '%' : '';
          return statPair(nm, stBase[k] + '→' + stMax[k] + u);
        })),
        setD ? S.el('div', { style: { fontSize: '10px', color: '#b5e6c9' }, text: '【2点】' + setD.p2 + '　【3点】' + setD.p3 }) : null,
        def.passiveText ? S.el('div', { style: { fontSize: '10px', color: '#f5dc82' }, text: '固有効果: ' + def.passiveText }) : null
      ]));

      // ★ 図鑑限定の紹介文（古羊皮紙枠）
      overlayEl.appendChild(S.el('div', { class: 'ui-parchment', style: { marginTop: 'auto' }, text: def.lore }));
    }
  }

  function renderRecordBanner(title, lines) {
    const S = window.IC.Security;
    const St = window.IC.State;
    const d = St.get();
    const cnt = St.getCodexCounts();
    S.clearEl(overlayEl);
    window.IC.Renderer.setMode('diorama', { theme: 'sanctum' });

    overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { padding: '8px', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
      S.el('div', { class: 'stg-title', text: title }),
      ...lines.map((ln) => S.el('div', { style: { fontSize: '11px', color: '#d8ceb8', lineHeight: '1.5' }, text: ln }))
    ]));

    // 達成度ゲージ一覧（空白を埋めてやり込み実感を可視化！）
    const bars = [
      ['通常エリア', d.clearedStory.length, 32, 'hp'],
      ['闘技場', d.clearedArena.length, 12, 'ehp'],
      ['超越の尖塔', d.clearedTower.length, 30, 'brk'],
      ['巨獣レイド', d.clearedRaid.length, 12, 'ehp'],
      ['界境図鑑', cnt.total, cnt.max, 'ct']
    ];
    overlayEl.appendChild(S.el('div', { class: 'stg-box', style: { marginTop: 'auto', display: 'flex', flexDirection: 'column', gap: '5px', padding: '7px 9px' } }, [
      S.el('div', { style: { fontSize: '10px', color: '#c8a15a', fontWeight: '700' }, text: '踏破・収集の進み具合' }),
      ...bars.map(([lbl, cur, max, cls]) => {
        const pct = Math.round((cur / Math.max(1, max)) * 100);
        return S.el('div', { style: { display: 'flex', alignItems: 'center', gap: '8px', fontSize: '10px' } }, [
          S.el('span', { text: lbl, style: { width: '66px', flex: '0 0 66px', color: '#efe6d4' } }),
          S.el('div', { class: 'ui-gauge', style: { flex: '1 1 0', height: '8px' } }, [
            S.el('div', { class: 'ui-gauge-fill ' + cls, style: { width: pct + '%' } }),
            S.el('div', { class: 'ui-gauge-frame' })
          ]),
          S.el('span', { class: 'num', text: cur + '/' + max, style: { width: '48px', textAlign: 'right', color: '#d8ceb8' } })
        ]);
      })
    ]));
  }

  function clearOverlay() { window.IC.Security.clearEl(overlayEl); }

  function statPair(k, v) {
    const S = window.IC.Security;
    return S.el('div', { class: 'stg-stat' }, [
      S.el('span', { class: 'stg-stat-k', text: k }),
      S.el('span', { class: 'stg-stat-v', text: String(v) })
    ]);
  }

  function cmpPair(k, a, b, suffix) {
    const S = window.IC.Security;
    const d = b - a, s = suffix || '';
    return S.el('div', { class: 'stg-stat' }, [
      S.el('span', { class: 'stg-stat-k', text: k }),
      S.el('span', { class: 'stg-stat-v' }, [
        String(b) + s,
        d !== 0 ? S.el('span', { class: d > 0 ? 'delta-up' : 'delta-dn', text: (d > 0 ? '+' : '') + d, style: { fontSize: '9px', marginLeft: '2px' } }) : null
      ])
    ]);
  }

  function deltaSpan(label, diff) {
    const S = window.IC.Security;
    return S.el('span', { class: 'num' }, [
      label + ' ',
      diff !== 0 ? S.el('span', { class: diff > 0 ? 'delta-up' : 'delta-dn', text: '(' + (diff > 0 ? '+' : '') + diff + ')' }) : null
    ]);
  }

  return Object.freeze({
    init, clearOverlay, makeAnimPortrait,
    renderBattleHud, refreshBattleHud,
    renderStagePreview, renderPartyStage, renderEquipStage,
    renderBaseStage, renderCodexDetail, renderRecordBanner
  });
})();
