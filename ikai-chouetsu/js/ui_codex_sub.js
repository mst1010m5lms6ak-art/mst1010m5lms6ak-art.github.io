/* ============================================================================
   ui_codex_sub.js — Exchange (交換), Codex (図鑑) & Other (ヘルプ/設定/戦歴)
   - Exchange: 異界メダル (6 bike chars available immediately + 2 exclusive sets)
               & deterministic 銅貨/銀貨/金貨 exchange + coin conversion (ZERO gacha!)
   - Codex: 5 categories (キャラ / 敵 / 装備 / シナジー / 状態異常)
            * codexBio lore displayed EXCLUSIVELY inside Codex!
            * Strict canonical sort orders via IKAI.sort
            * Pure collection count — ZERO stat boost!
   - Settings: Audio sliders, speed, cut-in mode, lightweight mode, damage popups,
               stop-on-defeat, SHA-256 verified 異界記録 export/import, cache reset,
               double-confirmed record reset (NO vibration / NO shake options!)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  function subBtn(label, active, onClick) {
    return IKAI.ui.el('button', {
      type: 'button',
      className: 'px-btn' + (active ? ' is-selected' : ''),
      text: label,
      on: { click: () => { if (!active) { IKAI.ui.playTap(); onClick(); } } },
    });
  }

  /* ==========================================================================
     EXCHANGE TAB (異界メダル / 硬貨交換)
     ========================================================================== */
  function renderExchange(body) {
    const U = IKAI.ui;
    const ui = IKAI.state.ui;
    const sub = ui.subTab.exchange;

    body.appendChild(U.el('div', { className: 'subtabs' }, [
      subBtn('異界メダル交換', sub === 'medal', () => { ui.subTab.exchange = 'medal'; U.renderBody(); }),
      subBtn('硬貨交換・両替', sub === 'coin', () => { ui.subTab.exchange = 'coin'; U.renderBody(); }),
    ]));

    if (sub === 'coin') {
      renderCoinExchange(body);
    } else {
      renderMedalExchange(body);
    }
  }

  function renderMedalExchange(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const sc = U.createScrollShell('ex_medal');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '6px 8px', marginBottom: '4px' } }, [
      U.el('div', { className: 'row', style: { gap: '4px', color: '#8ad8ff' } }, [
        IKAI.assets.makeIcon('class_slot', 11, 14),
        U.el('span', { className: 'num', text: `所持 異界メダル：${rec.currencies.medal}` }),
      ]),
      U.el('div', { text: '異界メダルは「自動周回」でステージを踏破した際のみ獲得できます。' }),
    ]));

    // 1) All 6 Bike Characters (available from start, sorted canonically!)
    vp.appendChild(U.el('div', { className: 'px-banner', style: { marginBottom: '4px' } }, [
      U.el('span', { text: 'バイク騎乗キャラ（各属性1体）' }),
    ]));
    const bikes = IKAI.sort.sortChars(IKAI.CHARS.filter((c) => c.isBike));
    for (let i = 0; i < bikes.length; i++) {
      const c = bikes[i];
      const owned = rec.ownedChars.includes(c.id);
      const canBuy = !owned && rec.currencies.medal >= c.medalCost;
      const rName = IKAI.CONST.RACE_MAP[c.race].name;
      const clName = IKAI.CONST.CLASS_MAP[c.cls].name;
      const t3Name = IKAI.CONST.TARGET_TYPES[c.skills[2].target] || '';

      vp.appendChild(U.el('div', {
        className: 'item-card' + (owned ? ' is-equipped' : ''),
        on: {
          click: () => {
            U.playTap();
            ui.preview = { kind: 'char', id: c.id };
            U.updateStageOverlay();
          },
        },
      }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('div', { className: 'row', style: { gap: '6px' } }, [
            IKAI.assets.makeThumb(c.sprite, c.frameW, c.frameH, 46, 36, 0),
            U.el('div', { className: 'col', style: { gap: '2px' } }, [
              U.el('div', { className: 'row row--wrap', style: { gap: '4px' } }, [
                U.el('span', { className: 'item-card__name', text: c.name }),
                U.makeAttrBadge(c.attr),
              ]),
              U.el('div', { className: 'subtext', text: `${rName} ／ ${clName} ／ ${IKAI.CONST.DMG_TYPES[c.dmgKind]} ／ 技3:${t3Name}` }),
              U.el('div', { className: 'muted', style: { fontSize: '10px' }, text: `技3「${c.skills[2].name}」 ${c.skills[2].multLabel}` }),
            ]),
          ]),
          U.el('button', {
            type: 'button',
            className: 'px-btn px-btn--sm' + (canBuy ? ' px-btn--accent' : ''),
            disabled: !canBuy,
            on: {
              click: (ev) => {
                ev.stopPropagation();
                U.playTap();
                U.showModal({
                  title: `${c.name} の交換`,
                  bodyNodes: [
                    U.el('div', { className: 'subtext', text: `異界メダル ${c.medalCost} 枚と引き換えに「${c.name}」を迎えますか？` }),
                    U.el('div', { className: 'col', style: { marginTop: '6px', gap: '4px' } }, c.skills.map((sk) => IKAI.uiPartyEquip.renderSkillBox(sk))),
                  ],
                  actions: [
                    { label: 'キャンセル' },
                    {
                      label: `メダル${c.medalCost}で迎える`,
                      accent: true,
                      onClick: () => {
                        const res = IKAI.state.buyBikeChar(c.id);
                        IKAI.audio.playSe(res.ok ? 'win' : 'locked');
                        U.toast(res.msg);
                        U.renderHeader();
                        U.renderBody();
                      },
                    },
                  ],
                });
              },
            },
          }, owned
            ? [U.el('span', { text: '加入済' })]
            : [
                IKAI.assets.makeIcon('class_slot', 11, 12),
                U.el('span', { className: 'num', text: String(c.medalCost) }),
              ]),
        ]),
      ]));
    }

    // 2) Exchange-exclusive Medal Equip Sets (疾走機輪 & 境界超越)
    const medalSets = IKAI.SETS.filter((s) => s.source === 'medal');
    for (let sIdx = 0; sIdx < medalSets.length; sIdx++) {
      const set = medalSets[sIdx];
      vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '6px 0 4px 0' } }, [
        U.el('span', { text: `${set.name}シリーズ（限定装備）` }),
        U.el('span', { className: 'num', style: { color: '#8ad8ff', fontSize: '11px' }, text: `各 ${set.medalCost} 枚` }),
      ]));
      vp.appendChild(U.el('div', { className: 'subtext gold', style: { padding: '0 2px 3px 2px' }, text: `${set.p2.label} ／ ${set.p4.label}` }));
      const items = IKAI.sort.sortEquipDefs(IKAI.EQUIPS.filter((e) => e.setId === set.id));
      for (let i = 0; i < items.length; i++) {
        const eq = items[i];
        const sl = IKAI.CONST.SLOT_MAP[eq.slot];
        const canBuy = rec.currencies.medal >= set.medalCost && rec.inventory.length < IKAI.CONST.MAX_INVENTORY;
        vp.appendChild(U.el('div', {
          className: 'item-card',
          on: { click: () => { U.playTap(); ui.preview = { kind: 'equip', id: eq.id }; U.updateStageOverlay(); } },
        }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('div', { className: 'col', style: { gap: '2px' } }, [
              U.el('div', { className: 'row', style: { gap: '4px' } }, [
                IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 14),
                U.el('span', { className: 'item-card__name', text: eq.name }),
                U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: sl.name }),
              ]),
              U.el('div', { className: 'subtext num', text: U.formatEquipStats(eq.stats) }),
            ]),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm' + (canBuy ? ' px-btn--accent' : ''),
              disabled: !canBuy,
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  const res = IKAI.state.buyMedalEquip(eq.id);
                  IKAI.audio.playSe(res.ok ? 'confirm' : 'locked');
                  U.toast(res.msg);
                  U.renderHeader();
                  U.renderBody();
                },
              },
            }, [
              IKAI.assets.makeIcon('class_slot', 11, 12),
              U.el('span', { className: 'num', text: String(set.medalCost) }),
            ]),
          ]),
        ]));
      }
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function renderCoinExchange(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const sc = U.createScrollShell('ex_coin');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '6px 8px', marginBottom: '4px' }, text: '装備の売却で得た銅貨・銀貨・金貨で、解放済みエリアの指定装備を確実に交換できます。' }));

    // Coin Conversion (deterministic: 1x + MAX bulk!)
    vp.appendChild(U.el('div', { className: 'px-banner', style: { marginBottom: '4px' } }, [
      U.el('span', { text: '硬貨の両替' }),
    ]));
    const maxSilv = Math.floor(rec.currencies.copper / 5);
    const maxGold = Math.floor(rec.currencies.silver / 5);
    vp.appendChild(U.el('div', { className: 'grid-2', style: { marginBottom: '4px' } }, [
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (maxSilv >= 1 ? ' px-btn--accent' : ''),
        disabled: maxSilv < 1,
        on: {
          click: () => {
            const res = IKAI.state.convertCoin('copper', 'silver', 5);
            IKAI.audio.playSe(res.ok ? 'coin' : 'locked');
            U.toast(res.msg);
            U.renderHeader();
            U.renderBody();
          },
        },
      }, [
        IKAI.assets.makeIcon('class_slot', 12, 12),
        U.el('span', { className: 'num', text: '銅5 → 銀1' }),
      ]),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (maxSilv >= 2 ? ' px-btn--accent' : ''),
        disabled: maxSilv < 1,
        text: `銅→銀 最大(+${maxSilv})`,
        on: {
          click: () => {
            const res = IKAI.state.convertCoinBulk('copper', 'silver', 5);
            IKAI.audio.playSe(res.ok ? 'coin' : 'locked');
            U.toast(res.msg);
            U.renderHeader();
            U.renderBody();
          },
        },
      }),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (maxGold >= 1 ? ' px-btn--accent' : ''),
        disabled: maxGold < 1,
        on: {
          click: () => {
            const res = IKAI.state.convertCoin('silver', 'gold', 5);
            IKAI.audio.playSe(res.ok ? 'coin' : 'locked');
            U.toast(res.msg);
            U.renderHeader();
            U.renderBody();
          },
        },
      }, [
        IKAI.assets.makeIcon('class_slot', 13, 12),
        U.el('span', { className: 'num', text: '銀5 → 金1' }),
      ]),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (maxGold >= 2 ? ' px-btn--accent' : ''),
        disabled: maxGold < 1,
        text: `銀→金 最大(+${maxGold})`,
        on: {
          click: () => {
            const res = IKAI.state.convertCoinBulk('silver', 'gold', 5);
            IKAI.audio.playSe(res.ok ? 'coin' : 'locked');
            U.toast(res.msg);
            U.renderHeader();
            U.renderBody();
          },
        },
      }),
    ]));

    // Area set deterministic exchange
    const areaSets = IKAI.SETS.filter((s) => s.source === 'area');
    for (let sIdx = 0; sIdx < areaSets.length; sIdx++) {
      const set = areaSets[sIdx];
      const unlocked = IKAI.state.isAreaUnlocked(set.areaId);
      const curDef = IKAI.CONST.CURRENCIES[set.coinType];
      vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '4px 0' } }, [
        U.el('span', { text: `エリア${set.areaId}：${set.name}${unlocked ? '' : '（未解放）'}` }),
        U.el('span', { className: 'row num', style: { color: curDef.color, fontSize: '11px', gap: '3px' } }, [
          IKAI.assets.makeIcon(curDef.iconSheet, curDef.iconIdx, 12),
          U.el('span', { text: `${curDef.name} ${set.coinCost}` }),
        ]),
      ]));
      if (!unlocked) {
        vp.appendChild(U.el('div', { className: 'muted', style: { fontSize: '11px', padding: '2px 4px 6px 4px' }, text: `エリア${set.areaId - 1}のBOSSを踏破すると交換できます。` }));
        continue;
      }
      const items = IKAI.sort.sortEquipDefs(IKAI.EQUIPS.filter((e) => e.setId === set.id));
      for (let i = 0; i < items.length; i++) {
        const eq = items[i];
        const sl = IKAI.CONST.SLOT_MAP[eq.slot];
        const canBuy = rec.currencies[set.coinType] >= set.coinCost && rec.inventory.length < IKAI.CONST.MAX_INVENTORY;
        vp.appendChild(U.el('div', {
          className: 'item-card',
          on: { click: () => { U.playTap(); ui.preview = { kind: 'equip', id: eq.id }; U.updateStageOverlay(); } },
        }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('div', { className: 'col', style: { gap: '2px' } }, [
              U.el('div', { className: 'row', style: { gap: '4px' } }, [
                IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 14),
                U.el('span', { className: 'item-card__name', text: eq.name }),
              ]),
              U.el('div', { className: 'subtext num', text: U.formatEquipStats(eq.stats) }),
            ]),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm' + (canBuy ? ' px-btn--accent' : ''),
              disabled: !canBuy,
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  const res = IKAI.state.buyCoinEquip(eq.id);
                  IKAI.audio.playSe(res.ok ? 'confirm' : 'locked');
                  U.toast(res.msg);
                  U.renderHeader();
                  U.renderBody();
                },
              },
            }, [
              IKAI.assets.makeIcon(curDef.iconSheet, curDef.iconIdx, 12),
              U.el('span', { className: 'num', text: String(set.coinCost) }),
            ]),
          ]),
        ]));
      }
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  /* ==========================================================================
     CODEX TAB (キャラ / 敵 / 装備 / シナジー / 状態異常)
     — codexBio lore is rendered EXCLUSIVELY here! ZERO stat bonus!
     ========================================================================== */
  function renderCodex(body) {
    const U = IKAI.ui;
    const ui = IKAI.state.ui;
    const sub = ui.subTab.codex;

    body.appendChild(U.el('div', { className: 'subtabs' }, [
      subBtn('キャラ', sub === 'char', () => { ui.subTab.codex = 'char'; ui.codexSelectedId = IKAI.sort.sortChars(IKAI.CHARS)[0].id; U.syncCodexPreview(); U.renderBody(); }),
      subBtn('敵', sub === 'enemy', () => { ui.subTab.codex = 'enemy'; ui.codexSelectedId = IKAI.sort.sortEnemies(IKAI.ENEMIES)[0].id; U.syncCodexPreview(); U.renderBody(); }),
      subBtn('装備', sub === 'equip', () => { ui.subTab.codex = 'equip'; ui.codexSelectedId = IKAI.sort.sortEquipDefs(IKAI.EQUIPS)[0].id; U.syncCodexPreview(); U.renderBody(); }),
      subBtn('シナジー', sub === 'synergy', () => { ui.subTab.codex = 'synergy'; ui.preview = null; U.renderBody(); }),
      subBtn('状態異常', sub === 'status', () => { ui.subTab.codex = 'status'; ui.preview = null; U.renderBody(); }),
    ]));

    if (sub === 'char') renderCodexChars(body);
    else if (sub === 'enemy') renderCodexEnemies(body);
    else if (sub === 'equip') renderCodexEquips(body);
    else if (sub === 'synergy') renderCodexSynergy(body);
    else renderCodexStatus(body);
  }

  function renderCodexChars(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const f = ui.filters.codexChar;
    const sc = U.createScrollShell('codex_char');
    const vp = sc.viewport;

    const list = IKAI.sort.filterChars(IKAI.CHARS, f);
    if (!IKAI.CHAR_MAP[ui.codexSelectedId] && list.length > 0) {
      ui.codexSelectedId = list[0].id;
    }
    U.syncCodexPreview();

    vp.appendChild(U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
      U.el('span', { className: 'subtext num', text: `加入記録：${rec.codex.chars.length}/${IKAI.CHARS.length}（能力補正なし）` }),
      U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: '属性→種族→クラス→五十音' }),
    ]));
    vp.appendChild(U.el('div', { className: 'chip-row', style: { marginBottom: '4px' } }, [
      U.makeChip('全', f.attr === 'all', () => { f.attr = 'all'; U.renderBody(); }),
      ...IKAI.CONST.ATTRS.map((a) => U.makeChip(a.name, f.attr === a.id, () => { f.attr = a.id; U.renderBody(); }, { sheet: a.iconSheet, idx: a.iconIdx })),
    ]));

    for (let i = 0; i < list.length; i++) {
      const c = list[i];
      const joined = rec.ownedChars.includes(c.id);
      const isSel = ui.codexSelectedId === c.id;
      const rowNode = U.el('div', {
        className: 'item-card' + (isSel ? ' is-selected' : '') + (joined ? ' is-equipped' : ''),
        on: {
          click: () => {
            U.playTap();
            ui.codexSelectedId = c.id;
            ui.preview = { kind: 'char', id: c.id };
            U.updateStageOverlay();
            vp.querySelectorAll('.item-card.is-selected').forEach((n) => n.classList.remove('is-selected'));
            rowNode.classList.add('is-selected');
            openCodexCharSheet(c);
          },
        },
      }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('div', { className: 'row', style: { gap: '6px' } }, [
            IKAI.assets.makeThumb(c.sprite, c.frameW, c.frameH, 42, 34, 0),
            U.el('div', { className: 'col', style: { gap: '2px' } }, [
              U.el('div', { className: 'row', style: { gap: '4px' } }, [
                U.el('span', { className: 'item-card__name', text: c.name }),
                U.makeAttrBadge(c.attr),
              ]),
              U.el('div', { className: 'subtext', text: `${IKAI.CONST.RACE_MAP[c.race].name} ／ ${IKAI.CONST.CLASS_MAP[c.cls].name}${c.isBike ? ' ／ バイク' : ''}` }),
            ]),
          ]),
          U.el('span', { className: 'subtext', style: { color: joined ? '#7ef0b4' : '#8ad8ff' }, text: joined ? '加入済' : `メダル${c.medalCost}` }),
        ]),
      ]);
      vp.appendChild(rowNode);
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  // Codex Character Detail Bottom Sheet (displays codexBio lore + Skill-3 live preview playback!)
  function openCodexCharSheet(sel) {
    const U = IKAI.ui;
    const sk3 = sel.skills[2];
    const isArea = sk3.target === 'area';
    const pvBtns = isArea
      ? [1, 2, 3].map((cnt) => U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm px-btn--accent',
          text: `技3再生(${cnt}体)`,
          on: { click: () => { IKAI.battle.previewSkill3(sel.id, cnt); } },
        }))
      : [U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm px-btn--accent',
          text: `技3「${sk3.name}」演出を再生`,
          on: { click: () => { IKAI.battle.previewSkill3(sel.id, sk3.target === 'single' ? 1 : 3); } },
        })];

    U.showModal({
      title: `${sel.name}（${sel.yomi}）`,
      onClose: () => { IKAI.battle.stopPreviewSkill3(); },
      bodyNodes: [
        U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
          U.el('div', { className: 'row', style: { gap: '4px' } }, [
            U.makeAttrBadge(sel.attr, true),
            U.makeTag(null, 0, IKAI.CONST.RACE_MAP[sel.race].name),
            U.makeTag(null, 0, IKAI.CONST.CLASS_MAP[sel.cls].name),
          ]),
          U.el('span', { className: 'subtext', text: sel.isInitial ? '初期加入' : `メダル×${sel.medalCost}` }),
        ]),
        // codexBio EXCLUSIVELY inside Codex!
        U.el('div', { className: 'lore-box', style: { marginBottom: '5px' }, text: sel.codexBio }),
        U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 6px', marginBottom: '5px', gap: '3px' } }, [
          U.el('span', { className: 'gold', style: { fontSize: '10px' }, text: isArea ? '専用技3プレビュー（対象数ごとの演出パターン）' : '専用技3プレビュー' }),
          U.el('div', { className: 'chip-row' }, pvBtns),
        ]),
        U.el('div', { className: 'stat-grid', style: { marginBottom: '4px' } }, [
          IKAI.uiPartyEquip.statCell('HP', sel.stats.hp),
          IKAI.uiPartyEquip.statCell('攻撃', sel.stats.atk),
          IKAI.uiPartyEquip.statCell('魔攻', sel.stats.matk),
          IKAI.uiPartyEquip.statCell('防御', sel.stats.def),
          IKAI.uiPartyEquip.statCell('魔防', sel.stats.mdef),
          IKAI.uiPartyEquip.statCell('速度', sel.stats.spd),
          IKAI.uiPartyEquip.statCell('会心', `${sel.stats.crit}%`),
        ]),
        U.el('div', { className: 'subtext', text: `属性耐性：${U.formatResList(sel.res)}` }),
        U.el('div', { className: 'subtext', text: `異常耐性：${U.formatStatusRes(sel.statusRes)}` }),
        U.el('div', { className: 'col', style: { gap: '4px', marginTop: '4px' } }, sel.skills.map((sk) => IKAI.uiPartyEquip.renderSkillBox(sk))),
      ],
      actions: [{ label: '閉じる' }],
    });
  }

  function renderCodexEnemies(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const f = ui.filters.codexEnemy;
    const sc = U.createScrollShell('codex_enemy');
    const vp = sc.viewport;

    const sorted = IKAI.sort.sortEnemies(IKAI.ENEMIES).filter((e) => f.attr === 'all' || e.attr === f.attr);
    if (!IKAI.ENEMY_MAP[ui.codexSelectedId] && sorted.length > 0) {
      ui.codexSelectedId = sorted[0].id;
    }
    U.syncCodexPreview();

    vp.appendChild(U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
      U.el('span', { className: 'subtext num', text: `遭遇記録：${rec.codex.enemies.length}/${IKAI.ENEMIES.length}（能力補正なし）` }),
      U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: '一般→BOSS ／ 属性→種族→クラス→五十音' }),
    ]));
    vp.appendChild(U.el('div', { className: 'chip-row', style: { marginBottom: '4px' } }, [
      U.makeChip('全', f.attr === 'all', () => { f.attr = 'all'; U.renderBody(); }),
      ...IKAI.CONST.ATTRS.map((a) => U.makeChip(a.name, f.attr === a.id, () => { f.attr = a.id; U.renderBody(); }, { sheet: a.iconSheet, idx: a.iconIdx })),
    ]));

    let lastTier = '';
    for (let i = 0; i < sorted.length; i++) {
      const e = sorted[i];
      if (e.tier !== lastTier) {
        lastTier = e.tier;
        vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '4px 0' } }, [
          U.el('span', { text: e.tier === 'boss' ? 'BOSS' : '一般' }),
        ]));
      }
      const seen = rec.codex.enemies.includes(e.id);
      const isSel = ui.codexSelectedId === e.id;
      const isBoss = e.tier === 'boss';
      const rowNode = U.el('div', {
        className: 'item-card' + (isSel ? ' is-selected' : '') + (isBoss ? ' is-boss' : ''),
        on: {
          click: () => {
            U.playTap();
            ui.codexSelectedId = e.id;
            ui.preview = { kind: 'enemy', id: e.id };
            U.updateStageOverlay();
            vp.querySelectorAll('.item-card.is-selected').forEach((n) => n.classList.remove('is-selected'));
            rowNode.classList.add('is-selected');
            openCodexEnemySheet(e);
          },
        },
      }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('div', { className: 'row', style: { gap: '6px' } }, [
            IKAI.assets.makeThumb(e.sprite, e.frameW, e.frameH, 40, 34, 0),
            U.el('div', { className: 'col', style: { gap: '2px' } }, [
              U.el('div', { className: 'row', style: { gap: '4px' } }, [
                U.el('span', { className: 'item-card__name', text: e.name }),
                U.makeAttrBadge(e.attr),
              ]),
              U.el('div', { className: 'subtext', text: e.traitLabel }),
            ]),
          ]),
          U.el('span', { className: 'subtext', style: { color: seen ? '#7ef0b4' : '#7f8696' }, text: seen ? '遭遇済' : '未遭遇' }),
        ]),
      ]);
      vp.appendChild(rowNode);
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function openCodexEnemySheet(sel) {
    const U = IKAI.ui;
    U.showModal({
      title: `${sel.tier === 'boss' ? 'BOSS ' : ''}${sel.name}`,
      bodyNodes: [
        U.el('div', { className: 'row row--wrap', style: { gap: '4px', marginBottom: '4px' } }, [
          U.makeAttrBadge(sel.attr, true),
          U.makeTag(null, 0, IKAI.CONST.RACE_MAP[sel.race].name),
          U.makeTag(null, 0, IKAI.CONST.CLASS_MAP[sel.cls].name),
        ]),
        // codexBio EXCLUSIVELY inside Codex!
        U.el('div', { className: 'lore-box', style: { marginBottom: '4px' }, text: sel.codexBio }),
        U.el('div', { className: 'subtext gold', style: { marginBottom: '4px' }, text: `特性：${sel.traitLabel}` }),
        U.el('div', { className: 'stat-grid', style: { marginBottom: '4px' } }, [
          IKAI.uiPartyEquip.statCell('基準HP', sel.base.hp),
          IKAI.uiPartyEquip.statCell('基準攻', sel.base.atk),
          IKAI.uiPartyEquip.statCell('基準魔', sel.base.matk),
          IKAI.uiPartyEquip.statCell('基準防', sel.base.def),
          IKAI.uiPartyEquip.statCell('基準魔防', sel.base.mdef),
          IKAI.uiPartyEquip.statCell('基準速度', sel.base.spd),
          IKAI.uiPartyEquip.statCell('靭性', sel.base.tough),
        ]),
        U.el('div', { className: 'subtext', text: `属性耐性：${U.formatResList(sel.res)}` }),
        U.el('div', { className: 'subtext', text: `異常耐性：${U.formatStatusRes(sel.statusRes)}` }),
        U.el('div', { className: 'col', style: { gap: '4px', marginTop: '4px' } }, sel.skills.map((sk) => IKAI.uiPartyEquip.renderSkillBox(sk))),
      ],
      actions: [{ label: '閉じる' }],
    });
  }

  function renderCodexEquips(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const f = ui.filters.codexEquip;
    const sc = U.createScrollShell('codex_equip');
    const vp = sc.viewport;

    const list = IKAI.sort.sortEquipDefs(IKAI.EQUIPS).filter((e) => {
      if (f.cat !== 'all' && e.cat !== f.cat) return false;
      if (f.slot !== 'all' && e.slot !== f.slot) return false;
      if (f.setId !== 'all' && e.setId !== f.setId) return false;
      return true;
    });
    if (!IKAI.EQUIP_MAP[ui.codexSelectedId] && list.length > 0) {
      ui.codexSelectedId = list[0].id;
    }
    U.syncCodexPreview();

    vp.appendChild(U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
      U.el('span', { className: 'subtext num', text: `入手記録：${rec.codex.equips.length}/${IKAI.EQUIPS.length}（能力補正なし）` }),
      U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: '一般→イベント ／ 部位順 ／ 入手早い順' }),
    ]));
    vp.appendChild(U.el('div', { className: 'chip-row', style: { marginBottom: '3px' } }, [
      U.makeChip('すべて', f.cat === 'all', () => { f.cat = 'all'; U.renderBody(); }),
      U.makeChip('一般', f.cat === 'normal', () => { f.cat = 'normal'; U.renderBody(); }),
      U.makeChip('イベント', f.cat === 'event', () => { f.cat = 'event'; U.renderBody(); }),
    ]));
    vp.appendChild(U.el('div', { className: 'chip-row', style: { marginBottom: '4px' } }, [
      U.makeChip('全部位', f.slot === 'all', () => { f.slot = 'all'; U.renderBody(); }),
      ...IKAI.CONST.EQUIP_SLOTS.map((sl) => U.makeChip(sl.name, f.slot === sl.id, () => { f.slot = sl.id; U.renderBody(); })),
    ]));

    if (list.length === 0) {
      vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '10px', textAlign: 'center' }, text: '該当する装備はありません。' }));
    } else {
      for (let i = 0; i < list.length; i++) {
        const eq = list[i];
        const sl = IKAI.CONST.SLOT_MAP[eq.slot];
        const set = IKAI.SET_MAP[eq.setId];
        const got = rec.codex.equips.includes(eq.id);
        const isSel = ui.codexSelectedId === eq.id;
        const rowNode = U.el('div', {
          className: 'item-card' + (isSel ? ' is-selected' : '') + (got ? ' is-equipped' : ''),
          on: {
            click: () => {
              U.playTap();
              ui.codexSelectedId = eq.id;
              ui.preview = { kind: 'equip', id: eq.id };
              U.updateStageOverlay();
              vp.querySelectorAll('.item-card.is-selected').forEach((n) => n.classList.remove('is-selected'));
              rowNode.classList.add('is-selected');
              openCodexEquipSheet(eq);
            },
          },
        }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('div', { className: 'row', style: { gap: '4px' } }, [
              IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 14),
              U.el('span', { className: 'item-card__name', text: eq.name }),
              U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: `${set ? set.name : ''}・${sl.name}` }),
            ]),
            U.el('span', { className: 'subtext', style: { color: got ? '#7ef0b4' : '#7f8696' }, text: `${eq.dropArea}${got ? ' 済' : ''}` }),
          ]),
        ]);
        vp.appendChild(rowNode);
      }
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function openCodexEquipSheet(sel) {
    const U = IKAI.ui;
    const set = IKAI.SET_MAP[sel.setId];
    const sl = IKAI.CONST.SLOT_MAP[sel.slot];
    U.showModal({
      title: sel.name,
      bodyNodes: [
        U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
          U.makeTag(sl.iconSheet, sl.iconIdx, sl.name),
          U.el('span', { className: 'subtext', text: `入手：${sel.dropArea}` }),
        ]),
        // codexBio EXCLUSIVELY inside Codex!
        U.el('div', { className: 'lore-box', style: { marginBottom: '5px' }, text: sel.codexBio }),
        U.el('div', { className: 'subtext num', style: { marginBottom: '5px', color: '#ede8dc' }, text: U.formatEquipStats(sel.stats) }),
        set ? U.el('div', { className: 'px-panel-dark col', style: { padding: '5px 7px', fontSize: '11px', gap: '2px' } }, [
          U.el('span', { className: 'gold', text: `${set.name}シリーズ セット効果` }),
          U.el('span', { className: 'subtext', text: set.p2.label }),
          U.el('span', { className: 'subtext', text: set.p4.label }),
        ]) : null,
      ],
      actions: [{ label: '閉じる' }],
    });
  }

  function renderCodexSynergy(body) {
    const U = IKAI.ui;
    const sc = U.createScrollShell('codex_synergy');
    const vp = sc.viewport;
    vp.appendChild(U.el('div', { className: 'subtext', style: { marginBottom: '4px' }, text: `全 ${IKAI.SYNERGIES.length} 種類の編成シナジー。条件を満たすと出撃メンバー全員へ自動的に適用されます。` }));
    let lastG = '';
    for (let i = 0; i < IKAI.SYNERGIES.length; i++) {
      const s = IKAI.SYNERGIES[i];
      if (s.group !== lastG) {
        lastG = s.group;
        vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '4px 0' } }, [
          U.el('span', { text: `${s.group}シナジー` }),
        ]));
      }
      vp.appendChild(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
        U.el('div', { className: 'row row--between row--wrap' }, [
          U.el('span', { className: 'item-card__name gold', text: s.name }),
          U.el('span', { className: 'subtext', text: s.condLabel }),
        ]),
        U.el('div', { className: 'subtext', text: s.effectLabel }),
      ]));
    }
    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function renderCodexStatus(body) {
    const U = IKAI.ui;
    const sc = U.createScrollShell('codex_status');
    const vp = sc.viewport;
    vp.appendChild(U.el('div', { className: 'subtext', style: { marginBottom: '4px' }, text: `全 ${IKAI.CONST.STATUSES.length} 種類の状態異常・CC・強化・弱体。蓄積型は閾値到達で確実に発症します。` }));
    let lastC = '';
    for (let i = 0; i < IKAI.CONST.STATUSES.length; i++) {
      const st = IKAI.CONST.STATUSES[i];
      if (st.cat !== lastC) {
        lastC = st.cat;
        vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '4px 0' } }, [
          U.el('span', { text: st.cat }),
        ]));
      }
      vp.appendChild(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('div', { className: 'row', style: { gap: '6px' } }, [
            IKAI.assets.makeIcon('status', st.iconIdx, 16),
            U.el('span', { className: 'item-card__name', style: { color: st.color }, text: st.name }),
          ]),
          U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: st.usesBuildup ? '蓄積発症' : '即時付与' }),
        ]),
        U.el('div', { className: 'subtext', text: st.desc }),
      ]));
    }
    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  /* ==========================================================================
     OTHER TAB (ヘルプ / 設定 / 戦歴)
     ========================================================================== */
  function renderOther(body) {
    const U = IKAI.ui;
    const ui = IKAI.state.ui;
    const sub = ui.subTab.other;

    body.appendChild(U.el('div', { className: 'subtabs' }, [
      subBtn('ヘルプ', sub === 'help', () => { ui.subTab.other = 'help'; U.renderBody(); }),
      subBtn('設定', sub === 'settings', () => { ui.subTab.other = 'settings'; U.renderBody(); }),
      subBtn('戦歴', sub === 'history', () => { ui.subTab.other = 'history'; U.renderBody(); }),
    ]));

    if (sub === 'settings') renderSettings(body);
    else if (sub === 'history') renderHistory(body);
    else renderHelp(body);
  }

  function renderHelp(body) {
    const U = IKAI.ui;
    const sc = U.createScrollShell('other_help');
    const vp = sc.viewport;

    // Quick jump pills inside scroll area
    const sectionEls = Object.create(null);
    const pills = U.el('div', { className: 'chip-row', style: { marginBottom: '6px' } });
    for (let i = 0; i < IKAI.HELP_SECTIONS.length; i++) {
      const sec = IKAI.HELP_SECTIONS[i];
      pills.appendChild(U.makeChip(sec.title, false, () => {
        const target = sectionEls[sec.id];
        if (target) vp.scrollTop = Math.max(0, target.offsetTop - 4);
      }));
    }
    vp.appendChild(pills);

    for (let i = 0; i < IKAI.HELP_SECTIONS.length; i++) {
      const sec = IKAI.HELP_SECTIONS[i];
      const card = U.el('div', { className: 'help-card' }, [
        U.el('div', { className: 'help-card__title', text: sec.title }),
        ...sec.items.map((line) => U.el('div', { text: `・${line}` })),
      ]);
      sectionEls[sec.id] = card;
      vp.appendChild(card);
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function renderSettings(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const s = rec.settings;
    const sc = U.createScrollShell('other_settings');
    const vp = sc.viewport;

    // Audio mute
    vp.appendChild(U.el('div', { className: 'setting-row' }, [
      U.el('span', { text: '消音（ミュート）' }),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (s.muted ? ' is-selected' : ''),
        on: {
          click: () => {
            s.muted = !s.muted;
            IKAI.audio.applyVolumes();
            if (!s.muted) U.playTap();
            IKAI.state.scheduleSave(true);
            U.renderBody();
          },
        },
      }, [
        IKAI.assets.makeIcon('ui', s.muted ? 14 : 13, 14),
        U.el('span', { text: s.muted ? '消音中' : '音声ON' }),
      ]),
    ]));

    // BGM volume
    const bgmValTxt = U.el('span', { className: 'num gold', text: `${s.bgmVol}%` });
    const bgmRange = U.el('input', {
      type: 'range',
      className: 'px-range',
      min: '0',
      max: '100',
      value: String(s.bgmVol),
      on: {
        input: (ev) => {
          s.bgmVol = IKAI.sec.clampInt(ev.target.value, 0, 100, 35);
          bgmValTxt.textContent = `${s.bgmVol}%`;
          IKAI.audio.applyVolumes();
          IKAI.state.scheduleSave(false);
        },
      },
    });
    vp.appendChild(U.el('div', { className: 'setting-row col', style: { alignItems: 'stretch', gap: '2px' } }, [
      U.el('div', { className: 'row row--between' }, [U.el('span', { text: 'BGM 音量' }), bgmValTxt]),
      bgmRange,
    ]));

    // SE volume
    const seValTxt = U.el('span', { className: 'num gold', text: `${s.seVol}%` });
    const seRange = U.el('input', {
      type: 'range',
      className: 'px-range',
      min: '0',
      max: '100',
      value: String(s.seVol),
      on: {
        input: (ev) => {
          s.seVol = IKAI.sec.clampInt(ev.target.value, 0, 100, 60);
          seValTxt.textContent = `${s.seVol}%`;
          IKAI.audio.applyVolumes();
          IKAI.state.scheduleSave(false);
        },
        change: () => { U.playTap(); },
      },
    });
    vp.appendChild(U.el('div', { className: 'setting-row col', style: { alignItems: 'stretch', gap: '2px' } }, [
      U.el('div', { className: 'row row--between' }, [U.el('span', { text: '効果音（SE）音量' }), seValTxt]),
      seRange,
    ]));

    // Battle speed
    vp.appendChild(U.el('div', { className: 'setting-row' }, [
      U.el('span', { text: '戦闘速度' }),
      U.el('div', { className: 'row', style: { gap: '4px' } }, [1, 2, 3].map((v) => U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (s.speed === v ? ' is-selected' : ''),
        text: `${v}x`,
        on: { click: () => { U.playTap(); s.speed = v; IKAI.state.scheduleSave(true); U.renderBody(); } },
      }))),
    ]));

    // Cut-in mode
    const ciModes = [['always', '毎回'], ['first', '初回のみ'], ['off', 'OFF']];
    vp.appendChild(U.el('div', { className: 'setting-row row--wrap' }, [
      U.el('span', { text: '技3カットイン演出' }),
      U.el('div', { className: 'row', style: { gap: '4px' } }, ciModes.map(([id, label]) => U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (s.cutinMode === id ? ' is-selected' : ''),
        text: label,
        on: { click: () => { U.playTap(); s.cutinMode = id; IKAI.state.scheduleSave(true); U.renderBody(); } },
      }))),
    ]));

    // Damage popup toggle
    vp.appendChild(toggleRow('ダメージ数値表示', s.showDamage, () => {
      s.showDamage = !s.showDamage;
      IKAI.state.scheduleSave(true);
      U.renderBody();
    }));

    // Auto-loop stop on defeat
    vp.appendChild(toggleRow('敗北時に自動周回を停止', s.stopOnDefeat, () => {
      s.stopOnDefeat = !s.stopOnDefeat;
      IKAI.state.scheduleSave(true);
      U.renderBody();
    }));

    // Lightweight / thermal-saving toggle
    vp.appendChild(toggleRow('省電力・軽量表示', s.lightMode, () => {
      s.lightMode = !s.lightMode;
      IKAI.renderer.resize();
      IKAI.state.scheduleSave(true);
      U.renderBody();
    }));

    // Save record backup ("異界記録")
    vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '8px 0 4px 0' } }, [
      U.el('span', { text: '異界記録の管理' }),
    ]));
    vp.appendChild(U.el('div', { className: 'grid-2', style: { marginBottom: '4px' } }, [
      U.el('button', {
        type: 'button',
        className: 'px-btn',
        text: '記録を書き出す',
        on: { click: () => openExportModal() },
      }),
      U.el('button', {
        type: 'button',
        className: 'px-btn',
        text: '記録を読み込む',
        on: { click: () => openImportModal() },
      }),
    ]));

    // Cache refresh & double-confirm record reset
    vp.appendChild(U.el('div', { className: 'grid-2' }, [
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm',
        text: '一時データ更新',
        on: {
          click: () => {
            U.playTap();
            clearAppCaches();
          },
        },
      }),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm px-btn--danger',
        text: '異界記録を初期化',
        on: { click: () => openResetModal() },
      }),
    ]));

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function toggleRow(label, on, onToggle) {
    const U = IKAI.ui;
    return U.el('div', { className: 'setting-row' }, [
      U.el('span', { text: label }),
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (on ? ' is-selected' : ''),
        style: { minWidth: '58px' },
        text: on ? 'ON' : 'OFF',
        on: { click: () => { U.playTap(); onToggle(); } },
      }),
    ]);
  }

  function openExportModal() {
    const U = IKAI.ui;
    U.playTap();
    const code = IKAI.storage.exportCode(IKAI.state.get());
    const ta = U.el('textarea', { className: 'px-textarea', readonly: true, value: code });
    U.showModal({
      title: '異界記録の書き出し',
      bodyNodes: [
        U.el('div', { className: 'subtext', style: { marginBottom: '4px' }, text: '下のコードをコピーして安全な場所へ控えてください。改変や欠損があると読み込み時に自動拒否されます。' }),
        ta,
      ],
      actions: [
        { label: '閉じる' },
        {
          label: 'コピー',
          accent: true,
          keepOpen: true,
          onClick: () => {
            if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
              navigator.clipboard.writeText(code).then(() => {
                IKAI.audio.playSe('confirm');
                U.toast('記録コードをコピーしました');
              }).catch(() => {
                ta.select();
                U.toast('テキストを選択しました。手動でコピーしてください');
              });
            } else {
              ta.select();
              U.toast('テキストを選択しました。手動でコピーしてください');
            }
          },
        },
      ],
    });
  }

  function openImportModal() {
    const U = IKAI.ui;
    U.playTap();
    const ta = U.el('textarea', { className: 'px-textarea', placeholder: 'IKAI1:... の記録コードを貼り付け' });
    const errNode = U.el('div', { className: 'danger-txt', style: { fontSize: '11px', marginTop: '4px' } });
    U.showModal({
      title: '異界記録の読み込み',
      bodyNodes: [
        U.el('div', { className: 'subtext', style: { marginBottom: '4px' }, text: '書き出した記録コードを貼り付けてください。検証に失敗した場合、現在の記録は上書きされません。' }),
        ta,
        errNode,
      ],
      actions: [
        { label: 'キャンセル' },
        {
          label: '検証して読み込む',
          accent: true,
          onClick: () => {
            const res = IKAI.storage.importCode(ta.value);
            if (!res.ok) {
              IKAI.audio.playSe('locked');
              errNode.textContent = res.error;
              return true; // keep modal open & never overwrite current save!
            }
            IKAI.state.replaceAll(res.data);
            IKAI.battle.resetSessionState();
            IKAI.audio.applyVolumes();
            IKAI.renderer.resize();
            IKAI.battle.startPreviewIdle();
            IKAI.audio.playSe('win');
            U.toast('異界記録を復元しました');
            U.renderAll();
            return false;
          },
        },
      ],
    });
  }

  function openResetModal() {
    const U = IKAI.ui;
    U.playTap();
    U.showModal({
      title: '初期化の確認 (1/2)',
      bodyNodes: [
        U.el('div', { className: 'subtext', text: '現在の異界記録（進行・仲間・装備・硬貨・プリセット）をすべて消去して最初からやり直しますか？' }),
        U.el('div', { className: 'danger-txt', style: { fontSize: '11px', marginTop: '4px' }, text: '※消去する前に「記録を書き出す」で控えを残すことをおすすめします。' }),
      ],
      actions: [
        { label: 'やめる' },
        {
          label: '次へ進む',
          danger: true,
          onClick: () => {
            U.showModal({
              title: '最終確認 (2/2)',
              bodyNodes: [
                U.el('div', { className: 'danger-txt', style: { fontSize: '12px' }, text: '本当に異界記録を初期化しますか？この操作は取り消せません。' }),
              ],
              actions: [
                { label: 'キャンセル' },
                {
                  label: '完全に初期化する',
                  danger: true,
                  onClick: () => {
                    const fresh = IKAI.storage.resetStorage();
                    IKAI.state.replaceAll(fresh);
                    IKAI.battle.resetSessionState();
                    IKAI.audio.applyVolumes();
                    IKAI.renderer.resize();
                    IKAI.battle.startPreviewIdle();
                    IKAI.audio.playSe('locked');
                    U.toast('異界記録を初期化しました');
                    U.renderAll();
                  },
                },
              ],
            });
            return true;
          },
        },
      ],
    });
  }

  function clearAppCaches() {
    const U = IKAI.ui;
    if (window.location.protocol === 'file:') {
      U.toast('一時データは現在ありません');
      return;
    }
    const tasks = [];
    if ('caches' in window) {
      tasks.push(window.caches.keys().then((ks) => Promise.all(ks.map((k) => window.caches.delete(k)))));
    }
    if ('serviceWorker' in navigator && navigator.serviceWorker.getRegistrations) {
      tasks.push(navigator.serviceWorker.getRegistrations().then((regs) => Promise.all(regs.map((r) => r.update().catch(() => {})))));
    }
    Promise.all(tasks).then(() => {
      IKAI.audio.playSe('confirm');
      U.toast('一時データを更新しました（異界記録は保持）');
    }).catch(() => {
      U.toast('更新を完了できませんでした');
    });
  }

  function renderHistory(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const sc = U.createScrollShell('other_history');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'stat-grid', style: { marginBottom: '6px' } }, [
      IKAI.uiPartyEquip.statCell('総踏破', rec.stats.totalClears),
      IKAI.uiPartyEquip.statCell('周回踏破', rec.stats.autoClears),
      IKAI.uiPartyEquip.statCell('総売却', rec.stats.totalSold),
    ]));

    if (rec.history.length === 0) {
      vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '10px', textAlign: 'center' }, text: 'まだ戦歴がありません。' }));
    } else {
      for (let i = 0; i < rec.history.length; i++) {
        const h = rec.history[i];
        vp.appendChild(U.el('div', { className: 'item-card' + (h.win ? ' is-equipped' : ' is-boss'), style: { cursor: 'default' } }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('span', { className: 'item-card__name num', text: `${h.stage}  ${h.win ? '踏破' : '敗北'}${h.auto ? '（自動周回）' : ''}` }),
            U.el('span', { className: 'subtext num', text: `WAVE ${h.wave}` }),
          ]),
          U.el('div', { className: 'subtext num', text: h.note || `メダル+${h.medal} / 装備+${h.drops} / 売却${h.sold}` }),
        ]));
      }
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  IKAI.uiCodexSub = Object.freeze({
    renderExchange,
    renderCodex,
    renderOther,
  });
})();
