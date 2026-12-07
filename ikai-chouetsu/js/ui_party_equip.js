/* ============================================================================
   ui_party_equip.js — Party Formation, Synergies, Presets & Equipment Manager
   - Strict sort orders via IKAI.sort:
     * Chars:  Attr → Race → Class → 五十音 (yomi)
     * Equips: Category (一般→イベント) → Slot (武器→主防具→副防具→装飾品) → dropOrder
   - ZERO codexBio lore displayed here (strictly Codex-only!)
   - ZERO meta text (empty イベント category shows "該当する装備はありません")
   - Preserves scroll position on every tap!
   - Auto-sell matrix (Series x Slot) + Bulk Sell (filtered unlocked & unequipped)
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  let partyFilterOpen = false;
  let equipFilterOpen = false;

  /* ==========================================================================
     PARTY TAB (隊列 / シナジー / プリセット)
     ========================================================================== */
  function renderParty(body) {
    const U = IKAI.ui;
    const ui = IKAI.state.ui;
    const sub = ui.subTab.party;

    body.appendChild(U.el('div', { className: 'subtabs' }, [
      subBtn('隊列', sub === 'member', () => { ui.subTab.party = 'member'; U.renderBody(); }),
      subBtn('シナジー', sub === 'synergy', () => { ui.subTab.party = 'synergy'; U.renderBody(); }),
      subBtn('プリセット', sub === 'preset', () => { ui.subTab.party = 'preset'; U.renderBody(); }),
    ]));

    if (sub === 'synergy') {
      renderPartySynergy(body);
    } else if (sub === 'preset') {
      renderPartyPresets(body);
    } else {
      renderPartyMember(body);
    }
  }

  function subBtn(label, active, onClick) {
    return IKAI.ui.el('button', {
      type: 'button',
      className: 'px-btn' + (active ? ' is-selected' : ''),
      text: label,
      on: { click: () => { if (!active) { IKAI.ui.playTap(); onClick(); } } },
    });
  }

  function renderPartyMember(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const f = ui.filters.party;
    const sc = U.createScrollShell('party_member');
    const vp = sc.viewport;

    // 1) 4 Formation Slots (Front 1 -> Back 4)
    const slotLabels = ['前衛1', '前衛2', '後衛3', '後衛4'];
    const syn = IKAI.evaluateSynergies(rec.party);
    const slotRow = U.el('div', { className: 'grid-4' });
    for (let i = 0; i < 4; i++) {
      const cid = rec.party[i];
      const def = cid ? IKAI.CHAR_MAP[cid] : null;
      const active = ui.activePartySlot === i;
      slotRow.appendChild(U.el('button', {
        type: 'button',
        className: 'party-slot' + (active ? ' is-active' : ''),
        on: {
          click: () => {
            U.playTap();
            ui.activePartySlot = i;
            if (def) {
              ui.selectedCharId = def.id;
              ui.preview = { kind: 'char', id: def.id };
            }
            U.renderBody();
          },
        },
      }, [
        U.el('span', { className: 'party-slot__num', text: slotLabels[i] }),
        def
          ? IKAI.assets.makeThumb(def.sprite, def.frameW, def.frameH, 36, 26, 0)
          : U.el('div', { className: 'thumb-box muted', style: { width: '36px', height: '26px', fontSize: '9px' }, text: '空き' }),
        U.el('span', { className: 'party-slot__name', text: def ? def.name : '未配置' }),
      ]));
    }

    const activeSlotCid = rec.party[ui.activePartySlot];
    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 5px', marginBottom: '3px', gap: '3px' } }, [
      U.el('div', { className: 'row row--between row--wrap' }, [
        U.el('span', { className: 'gold', style: { fontSize: '10px', fontWeight: '500' }, text: `配置枠：${slotLabels[ui.activePartySlot]}（行タップで詳細）` }),
        U.el('div', { className: 'row', style: { gap: '4px' } }, [
          U.el('span', { className: 'subtext num', style: { fontSize: '10px' }, text: `シナジー ${syn.active.length}` }),
          activeSlotCid ? U.el('button', {
            type: 'button',
            className: 'chip',
            style: { minHeight: '22px', padding: '0 5px', fontSize: '10px' },
            text: '外す',
            on: {
              click: () => {
                if (IKAI.state.setPartySlot(ui.activePartySlot, null)) {
                  U.playTap();
                  IKAI.battle.refreshIdleParty();
                  U.renderBody();
                } else {
                  IKAI.audio.playSe('locked');
                  U.toast('最低1体は編成に残す必要があります');
                }
              },
            },
          }) : null,
        ]),
      ]),
      slotRow,
    ]));

    // 2) Active filter toggle + multi-axis filter chips
    const activeFilterCount = Object.values(f).filter((v) => v !== 'all').length;
    const ownedDefs = rec.ownedChars.map((id) => IKAI.CHAR_MAP[id]).filter(Boolean);
    const filtered = IKAI.sort.filterChars(ownedDefs, f);

    const filterBar = U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
      U.el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm' + (activeFilterCount > 0 ? ' is-selected' : ''),
        on: { click: () => { U.playTap(); partyFilterOpen = !partyFilterOpen; U.renderBody(); } },
      }, [
        IKAI.assets.makeIcon('ui', 10, 12),
        U.el('span', { text: `絞り込み${activeFilterCount > 0 ? ` (${activeFilterCount})` : ''}` }),
      ]),
      U.el('span', { className: 'subtext num', text: `表示 ${filtered.length}/${ownedDefs.length}（属性→種族→クラス→五十音）` }),
    ]);
    vp.appendChild(filterBar);

    if (partyFilterOpen) {
      const fBox = U.el('div', { className: 'px-panel-dark col', style: { padding: '6px', gap: '5px', marginBottom: '4px' } });
      // Attribute
      const rAttr = U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '34px' }, text: '属性' }),
        U.makeChip('全', f.attr === 'all', () => { f.attr = 'all'; U.renderBody(); }),
        ...IKAI.CONST.ATTRS.map((a) => U.makeChip(a.name, f.attr === a.id, () => { f.attr = a.id; U.renderBody(); }, { sheet: a.iconSheet, idx: a.iconIdx })),
      ]);
      // Race
      const rRace = U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '34px' }, text: '種族' }),
        U.makeChip('全', f.race === 'all', () => { f.race = 'all'; U.renderBody(); }),
        ...IKAI.CONST.RACES.map((r) => U.makeChip(r.name, f.race === r.id, () => { f.race = r.id; U.renderBody(); })),
      ]);
      // Class
      const rCls = U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '34px' }, text: '職' }),
        U.makeChip('全', f.cls === 'all', () => { f.cls = 'all'; U.renderBody(); }),
        ...IKAI.CONST.CLASSES.map((c) => U.makeChip(c.name, f.cls === c.id, () => { f.cls = c.id; U.renderBody(); })),
      ]);
      fBox.appendChild(rAttr);
      fBox.appendChild(rRace);
      fBox.appendChild(rCls);
      const rType = U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '34px' }, text: '攻撃' }),
        U.makeChip('全', f.dmgKind === 'all', () => { f.dmgKind = 'all'; U.renderBody(); }),
        U.makeChip('物理', f.dmgKind === 'phys', () => { f.dmgKind = 'phys'; U.renderBody(); }),
        U.makeChip('魔法', f.dmgKind === 'mag', () => { f.dmgKind = 'mag'; U.renderBody(); }),
        U.makeChip('徒歩', f.bike === 'foot', () => { f.bike = f.bike === 'foot' ? 'all' : 'foot'; U.renderBody(); }),
        U.makeChip('バイク', f.bike === 'bike', () => { f.bike = f.bike === 'bike' ? 'all' : 'bike'; U.renderBody(); }),
      ]);
      const rT3 = U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '34px' }, text: '技3' }),
        U.makeChip('すべて', f.target3 === 'all', () => { f.target3 = 'all'; U.renderBody(); }),
        U.makeChip('単体', f.target3 === 'single', () => { f.target3 = 'single'; U.renderBody(); }),
        U.makeChip('範囲', f.target3 === 'area', () => { f.target3 = 'area'; U.renderBody(); }),
        U.makeChip('全体', f.target3 === 'whole', () => { f.target3 = 'whole'; U.renderBody(); }),
      ]);
      fBox.appendChild(rType);
      fBox.appendChild(rT3);
      if (activeFilterCount > 0) {
        fBox.appendChild(U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm',
          text: '条件をリセット',
          on: {
            click: () => {
              U.playTap();
              ui.filters.party = { attr: 'all', race: 'all', cls: 'all', dmgKind: 'all', target3: 'all', bike: 'all' };
              U.renderBody();
            },
          },
        }));
      }
      vp.appendChild(fBox);
    }

    // 3) Owned Character List
    if (filtered.length === 0) {
      vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '8px' }, text: '条件に一致する仲間はいません。' }));
    } else {
      for (let i = 0; i < filtered.length; i++) {
        const c = filtered[i];
        const inIdx = rec.party.indexOf(c.id);
        const isSel = ui.selectedCharId === c.id;
        const rName = IKAI.CONST.RACE_MAP[c.race].name;
        const clName = IKAI.CONST.CLASS_MAP[c.cls].name;
        const t3Name = IKAI.CONST.TARGET_TYPES[c.skills[2].target] || '';
        const card = U.el('div', {
          className: 'item-card' + (isSel ? ' is-selected' : '') + (inIdx !== -1 ? ' is-equipped' : ''),
          on: {
            click: () => {
              U.playTap();
              ui.selectedCharId = c.id;
              ui.preview = { kind: 'char', id: c.id };
              U.updateStageOverlay();
              // Update selection highlight in-place (ZERO scroll jump!)
              vp.querySelectorAll('.item-card.is-selected').forEach((n) => n.classList.remove('is-selected'));
              card.classList.add('is-selected');
              openPartyCharSheet(c, slotLabels);
            },
          },
        }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('div', { className: 'row', style: { gap: '6px' } }, [
              IKAI.assets.makeThumb(c.sprite, c.frameW, c.frameH, 42, 34, 0),
              U.el('div', { className: 'col', style: { gap: '2px' } }, [
                U.el('div', { className: 'row row--wrap', style: { gap: '4px' } }, [
                  U.el('span', { className: 'item-card__name', text: c.name }),
                  U.makeAttrBadge(c.attr),
                  inIdx !== -1 ? U.el('span', {
                    className: 'attr-tag',
                    style: { color: '#7ef0b4', borderColor: '#3eb87a' },
                    text: slotLabels[inIdx],
                  }) : null,
                ]),
                U.el('div', { className: 'subtext', text: `${rName} ／ ${clName} ／ ${IKAI.CONST.DMG_TYPES[c.dmgKind]} ／ 技3:${t3Name}${c.isBike ? ' ／ バイク' : ''}` }),
              ]),
            ]),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm' + (inIdx === ui.activePartySlot ? '' : ' px-btn--accent'),
              text: inIdx === ui.activePartySlot ? '配置中' : (inIdx !== -1 ? '入替' : '配置'),
              disabled: inIdx === ui.activePartySlot,
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  IKAI.audio.playSe('confirm');
                  IKAI.state.setPartySlot(ui.activePartySlot, c.id);
                  ui.selectedCharId = c.id;
                  ui.preview = { kind: 'char', id: c.id };
                  IKAI.battle.refreshIdleParty();
                  U.renderBody();
                },
              },
            }),
          ]),
        ]);
        vp.appendChild(card);
      }
    }

    // Bottom-half hint link for currently selected char (full details open cleanly without scrolling!)
    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  // Bottom-half character detail sheet (NEVER displays codexBio — strictly Codex-only!)
  function openPartyCharSheet(sel, slotLabels) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const st = IKAI.state.computeCharStats(sel.id);
    const inIdx = rec.party.indexOf(sel.id);
    const rName = IKAI.CONST.RACE_MAP[sel.race].name;
    const clName = IKAI.CONST.CLASS_MAP[sel.cls].name;
    U.showModal({
      title: `${sel.name}（${rName}・${clName}）`,
      bodyNodes: [
        U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
          U.el('div', { className: 'row', style: { gap: '4px' } }, [
            U.makeAttrBadge(sel.attr, true),
            U.makeTag(null, 0, IKAI.CONST.DMG_TYPES[sel.dmgKind]),
            U.makeTag(null, 0, sel.isBike ? 'バイク' : '徒歩'),
          ]),
          inIdx !== -1 ? U.el('span', { className: 'subtext', style: { color: '#7ef0b4' }, text: `${slotLabels[inIdx]} 配置中` }) : null,
        ]),
        U.el('div', { className: 'stat-grid', style: { marginBottom: '4px' } }, [
          statCell('HP', st.hp),
          statCell('攻撃', st.atk),
          statCell('魔攻', st.matk),
          statCell('防御', st.def),
          statCell('魔防', st.mdef),
          statCell('速度', st.spd),
          statCell('会心', `${st.crit}%`),
        ]),
        U.el('div', { className: 'subtext', text: `属性耐性：${U.formatResList(sel.res)}` }),
        U.el('div', { className: 'subtext', text: `異常耐性：${U.formatStatusRes(sel.statusRes)}` }),
        st.activeSets.length > 0
          ? U.el('div', { className: 'subtext gold', style: { margin: '3px 0' }, text: `セット効果：${st.activeSets.map((s) => `${s.set.name}(${s.label})`).join(' ／ ')}` })
          : U.el('div', { className: 'muted', style: { fontSize: '10px', margin: '2px 0' }, text: 'セット効果：なし' }),
        U.el('div', { className: 'col', style: { gap: '4px', marginTop: '4px' } }, sel.skills.map((sk) => renderSkillBox(sk))),
      ],
      actions: [
        {
          label: '装備を変更',
          onClick: () => {
            ui.selectedEquipCharId = sel.id;
            U.switchTab('equip');
          },
        },
        inIdx === ui.activePartySlot
          ? { label: '閉じる', accent: true }
          : {
              label: `${slotLabels[ui.activePartySlot]}へ${inIdx !== -1 ? '入替' : '配置'}`,
              accent: true,
              onClick: () => {
                IKAI.audio.playSe('confirm');
                IKAI.state.setPartySlot(ui.activePartySlot, sel.id);
                IKAI.battle.refreshIdleParty();
                U.renderBody();
              },
            },
      ],
    });
  }

  function statCell(label, val) {
    const U = IKAI.ui;
    return U.el('div', { className: 'stat-cell' }, [
      U.el('span', { className: 'muted', text: label }),
      U.el('span', { className: 'num', text: String(val) }),
    ]);
  }

  function renderSkillBox(sk) {
    const U = IKAI.ui;
    const tLabel = IKAI.CONST.TARGET_TYPES[sk.target] || '';
    const dLabel = IKAI.CONST.DMG_TYPES[sk.dmgType] || '';
    return U.el('div', {
      className: 'px-panel-dark col',
      style: { padding: '4px 6px', gap: '2px', borderLeft: sk.tier === 3 ? '2px solid #dbbd7e' : undefined },
    }, [
      U.el('div', { className: 'row row--between row--wrap' }, [
        U.el('span', { style: { fontSize: '11px', fontWeight: '500', color: sk.tier === 3 ? '#ffe082' : '#ede8dc' }, text: `技${sk.tier}「${sk.name}」` }),
        U.el('span', { className: 'subtext num', text: `${dLabel}・${tLabel}${sk.ct > 0 ? ` / CT ${sk.ct}` : ''}${sk.brk ? ` / BREAK ${sk.brk}` : ''}` }),
      ]),
      U.el('div', { className: 'num', style: { fontSize: '11px', color: '#dbbd7e' }, text: sk.multLabel }),
      U.el('div', { className: 'subtext', text: sk.desc }),
    ]);
  }

  function renderPartySynergy(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const syn = IKAI.evaluateSynergies(rec.party);
    const sc = U.createScrollShell('party_synergy');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'px-banner', style: { marginBottom: '4px' } }, [
      U.el('span', { text: `発動中の編成シナジー（${syn.active.length}件）` }),
    ]));
    if (syn.active.length === 0) {
      vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '6px', marginBottom: '4px' }, text: '現在発動中のシナジーはありません。' }));
    } else {
      for (let i = 0; i < syn.active.length; i++) {
        const s = syn.active[i].def;
        vp.appendChild(U.el('div', { className: 'item-card is-equipped', style: { cursor: 'default' } }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('span', { className: 'item-card__name gold', text: s.name }),
            U.el('span', { className: 'subtext', text: `${s.group} ／ ${s.condLabel}` }),
          ]),
          U.el('div', { className: 'subtext', style: { color: '#9ef2c3' }, text: s.effectLabel }),
        ]));
      }
    }

    if (syn.near.length > 0) {
      vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '6px 0 4px 0' } }, [
        U.el('span', { text: `あと1体で発動（${syn.near.length}件）` }),
      ]));
      for (let i = 0; i < syn.near.length; i++) {
        const s = syn.near[i].def;
        vp.appendChild(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
          U.el('div', { className: 'row row--between' }, [
            U.el('span', { className: 'item-card__name', text: s.name }),
            U.el('span', { className: 'subtext num', text: `${syn.near[i].cur}/${s.need}（${s.condLabel}）` }),
          ]),
          U.el('div', { className: 'subtext', text: s.effectLabel }),
        ]));
      }
    }

    vp.appendChild(U.el('div', { className: 'px-banner', style: { margin: '6px 0 4px 0' } }, [
      U.el('span', { text: `全シナジー一覧（${IKAI.SYNERGIES.length}種）` }),
    ]));
    const activeIds = new Set(syn.active.map((x) => x.def.id));
    for (let i = 0; i < IKAI.SYNERGIES.length; i++) {
      const s = IKAI.SYNERGIES[i];
      const on = activeIds.has(s.id);
      vp.appendChild(U.el('div', { className: 'item-card' + (on ? ' is-equipped' : ''), style: { cursor: 'default', opacity: on ? '1' : '0.82' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('span', { className: 'item-card__name', text: `${s.name}${on ? '（発動中）' : ''}` }),
          U.el('span', { className: 'subtext', text: `${s.group}：${s.condLabel}` }),
        ]),
        U.el('div', { className: 'subtext', text: s.effectLabel }),
      ]));
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function renderPartyPresets(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const sc = U.createScrollShell('party_preset');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'subtext', style: { marginBottom: '4px', padding: '0 2px' }, text: '現在の隊列と各仲間の装備構成を最大8件まで保存・呼び出しできます。' }));

    for (let i = 0; i < IKAI.CONST.MAX_PRESETS; i++) {
      const pr = rec.presets[i];
      const names = pr ? pr.party.map((cid) => (cid && IKAI.CHAR_MAP[cid] ? IKAI.CHAR_MAP[cid].name : '空')).join(' / ') : '未登録';
      vp.appendChild(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
        U.el('div', { className: 'row row--between row--wrap' }, [
          U.el('div', { className: 'col', style: { gap: '1px' } }, [
            U.el('span', { className: 'item-card__name gold', text: `${i + 1}. ${pr ? pr.name : `編成${i + 1}`}` }),
            U.el('span', { className: 'subtext', text: names }),
          ]),
          U.el('div', { className: 'row', style: { gap: '4px' } }, [
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm',
              text: '保存',
              on: {
                click: () => {
                  IKAI.audio.playSe('confirm');
                  IKAI.state.savePreset(i);
                  U.toast(`プリセット${i + 1}に保存しました`);
                  U.renderBody();
                },
              },
            }),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm px-btn--accent',
              text: '呼出',
              disabled: !pr,
              on: {
                click: () => {
                  if (IKAI.state.loadPreset(i)) {
                    IKAI.audio.playSe('confirm');
                    IKAI.battle.refreshIdleParty();
                    U.toast(`${pr.name} を呼び出しました`);
                    U.renderBody();
                  }
                },
              },
            }),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm',
              text: '名称',
              disabled: !pr,
              on: {
                click: () => {
                  U.playTap();
                  const inp = U.el('input', {
                    type: 'text',
                    className: 'px-input',
                    maxlength: '12',
                    value: pr ? pr.name : `編成${i + 1}`,
                  });
                  U.showModal({
                    title: 'プリセット名の変更',
                    bodyNodes: [
                      U.el('div', { className: 'subtext', style: { marginBottom: '4px' }, text: '12文字以内で入力してください。' }),
                      inp,
                    ],
                    focusEl: inp,
                    actions: [
                      { label: 'キャンセル' },
                      {
                        label: '変更する',
                        accent: true,
                        onClick: () => {
                          IKAI.audio.playSe('confirm');
                          IKAI.state.renamePreset(i, inp.value);
                          U.toast('名称を変更しました');
                          U.renderBody();
                        },
                      },
                    ],
                  });
                },
              },
            }),
          ]),
        ]),
      ]));
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  /* ==========================================================================
     EQUIP TAB (装備一覧 / 自動売却)
     ========================================================================== */
  function renderEquip(body) {
    const U = IKAI.ui;
    const ui = IKAI.state.ui;
    const sub = ui.subTab.equip;

    body.appendChild(U.el('div', { className: 'subtabs' }, [
      subBtn(`装備一覧 (${IKAI.state.get().inventory.length}/${IKAI.CONST.MAX_INVENTORY})`, sub === 'list', () => { ui.subTab.equip = 'list'; U.renderBody(); }),
      subBtn('自動売却', sub === 'autosell', () => { ui.subTab.equip = 'autosell'; U.renderBody(); }),
    ]));

    if (sub === 'autosell') {
      renderAutoSell(body);
    } else {
      renderEquipList(body);
    }
  }

  function renderEquipList(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    const f = ui.filters.equip;
    const sc = U.createScrollShell('equip_list');
    const vp = sc.viewport;

    if (!rec.ownedChars.includes(ui.selectedEquipCharId)) {
      ui.selectedEquipCharId = rec.party.find(Boolean) || rec.ownedChars[0];
    }
    const targetChar = IKAI.CHAR_MAP[ui.selectedEquipCharId];
    const eqRow = rec.equipped[targetChar.id];
    const setInfo = IKAI.state.getCharSetBonuses(targetChar.id);

    // 1) Target character selector chips (sorted canonically)
    const ownedSorted = IKAI.sort.sortChars(rec.ownedChars.map((id) => IKAI.CHAR_MAP[id]).filter(Boolean));
    const charChips = U.el('div', { className: 'chip-row' });
    for (let i = 0; i < ownedSorted.length; i++) {
      const c = ownedSorted[i];
      const a = IKAI.CONST.ATTR_MAP[c.attr];
      charChips.appendChild(U.makeChip(c.name, c.id === targetChar.id, () => {
        ui.selectedEquipCharId = c.id;
        ui.preview = { kind: 'char', id: c.id };
        U.renderBody();
      }, { sheet: a.iconSheet, idx: a.iconIdx }));
    }

    // 2) Compact 4 Equip slot strip (inventory rows stay visible above the fold on 375x667!)
    const slotGrid = U.el('div', { className: 'grid-2', style: { gap: '2px' } });
    for (let i = 0; i < IKAI.CONST.EQUIP_SLOTS.length; i++) {
      const sl = IKAI.CONST.EQUIP_SLOTS[i];
      const uid = eqRow ? eqRow[sl.id] : null;
      const inst = uid ? IKAI.state.getItemByUid(uid) : null;
      const def = inst ? IKAI.EQUIP_MAP[inst.defId] : null;
      const isFocused = f.slot === sl.id;
      slotGrid.appendChild(U.el('div', {
        className: 'row row--between',
        style: {
          padding: '3px 5px',
          backgroundColor: isFocused ? '#2a2f3d' : '#14161e',
          border: `1px solid ${isFocused ? '#dbbd7e' : 'rgba(219,189,126,0.22)'}`,
          cursor: 'pointer',
          fontSize: '10px',
          minHeight: '26px',
        },
        on: {
          click: () => {
            U.playTap();
            f.slot = f.slot === sl.id ? 'all' : sl.id;
            if (def) ui.preview = { kind: 'equip', id: def.id };
            U.renderBody();
          },
        },
      }, [
        U.el('span', { className: 'row', style: { gap: '3px', minWidth: '0' } }, [
          IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 11),
          U.el('span', { style: { color: def ? '#ede8dc' : '#7f8696', fontWeight: def ? '500' : '400' }, text: def ? def.name : `${sl.name}:空` }),
        ]),
        def ? U.el('button', {
          type: 'button',
          className: 'chip',
          style: { minHeight: '18px', padding: '0 4px', fontSize: '9px' },
          text: '外す',
          on: {
            click: (ev) => {
              ev.stopPropagation();
              U.playTap();
              IKAI.state.unequipSlot(targetChar.id, sl.id);
              IKAI.battle.refreshIdleParty();
              U.renderBody();
            },
          },
        }) : null,
      ]));
    }

    vp.appendChild(U.el('div', { className: 'px-panel-dark col', style: { padding: '4px 5px', marginBottom: '3px', gap: '3px' } }, [
      U.el('div', { className: 'row row--between row--wrap' }, [
        U.el('span', { className: 'gold', style: { fontSize: '10px', fontWeight: '500' }, text: `装備対象：${targetChar.name}` }),
        U.el('button', {
          type: 'button',
          className: 'chip is-active',
          style: { minHeight: '22px', padding: '0 6px', fontSize: '10px' },
          text: 'シリーズ一括装備',
          on: { click: () => openBatchEquipModal(targetChar) },
        }),
      ]),
      charChips,
      slotGrid,
      setInfo.active.length > 0
        ? U.el('div', { className: 'gold', style: { fontSize: '10px' }, text: `発動：${setInfo.active.map((x) => `${x.set.name}(${x.label})`).join(' ／ ')}` })
        : U.el('div', { className: 'muted', style: { fontSize: '9px' }, text: '同シリーズ2点/4点でセット効果（部位タップで絞込）' }),
    ]));

    // 3) Category toggle (すべて / 一般 / イベント) + filter + Bulk Sell
    const eqSet = IKAI.state.getEquippedUidSet();
    const filtered = IKAI.sort.filterInventory(rec.inventory, f, eqSet);
    const sellable = filtered.filter((it) => !it.locked && !eqSet.has(it.uid));
    const actFilterCnt = ['cat', 'slot', 'setId', 'lock', 'eq'].filter((k) => f[k] !== 'all').length;

    vp.appendChild(U.el('div', { className: 'row row--between row--wrap', style: { marginBottom: '4px' } }, [
      U.el('div', { className: 'chip-row' }, [
        U.makeChip('すべて', f.cat === 'all', () => { f.cat = 'all'; U.renderBody(); }),
        U.makeChip('一般', f.cat === 'normal', () => { f.cat = 'normal'; U.renderBody(); }),
        U.makeChip('イベント', f.cat === 'event', () => { f.cat = 'event'; U.renderBody(); }),
      ]),
      U.el('div', { className: 'row', style: { gap: '4px' } }, [
        U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm' + (actFilterCnt > 0 ? ' is-selected' : ''),
          on: { click: () => { U.playTap(); equipFilterOpen = !equipFilterOpen; U.renderBody(); } },
        }, [
          IKAI.assets.makeIcon('ui', 10, 12),
          U.el('span', { text: `絞込${actFilterCnt > 0 ? `(${actFilterCnt})` : ''}` }),
        ]),
        U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm px-btn--danger',
          disabled: sellable.length === 0,
          on: {
            click: () => {
              U.playTap();
              U.showModal({
                title: '一括売却の確認',
                bodyNodes: [
                  U.el('div', { className: 'subtext', text: `現在表示中の装備のうち、未装備・未ロックの ${sellable.length} 点をまとめて売却しますか？` }),
                  U.el('div', { className: 'subtext gold', style: { marginTop: '4px' }, text: '売却すると銅貨・銀貨・金貨のいずれかを獲得します（装備中・ロック中は保護されます）。' }),
                ],
                actions: [
                  { label: 'キャンセル' },
                  {
                    label: `${sellable.length}点を売却`,
                    danger: true,
                    onClick: () => {
                      const res = IKAI.state.sellItems(sellable.map((x) => x.uid));
                      if (res.count > 0) {
                        IKAI.audio.playSe('coin');
                        U.toast(`${res.count}点を売却：${U.formatCoins(res.coins)}`);
                        U.renderHeader();
                        U.renderBody();
                      }
                    },
                  },
                ],
              });
            },
          },
        }, [
          IKAI.assets.makeIcon('ui', 11, 12),
          U.el('span', { text: `一括売却(${sellable.length})` }),
        ]),
      ]),
    ]));

    if (equipFilterOpen) {
      const fBox = U.el('div', { className: 'px-panel-dark col', style: { padding: '6px', gap: '4px', marginBottom: '4px' } });
      fBox.appendChild(U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '40px' }, text: '部位' }),
        U.makeChip('全', f.slot === 'all', () => { f.slot = 'all'; U.renderBody(); }),
        ...IKAI.CONST.EQUIP_SLOTS.map((sl) => U.makeChip(sl.name, f.slot === sl.id, () => { f.slot = sl.id; U.renderBody(); })),
      ]));
      fBox.appendChild(U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '40px' }, text: 'シリーズ' }),
        U.makeChip('全', f.setId === 'all', () => { f.setId = 'all'; U.renderBody(); }),
        ...IKAI.SETS.map((s) => U.makeChip(s.name, f.setId === s.id, () => { f.setId = s.id; U.renderBody(); })),
      ]));
      fBox.appendChild(U.el('div', { className: 'chip-row' }, [
        U.el('span', { className: 'muted', style: { fontSize: '10px', minWidth: '40px' }, text: '状態' }),
        U.makeChip('全装備', f.eq === 'all', () => { f.eq = 'all'; U.renderBody(); }),
        U.makeChip('未装備', f.eq === 'free', () => { f.eq = 'free'; U.renderBody(); }),
        U.makeChip('装備中', f.eq === 'equipped', () => { f.eq = 'equipped'; U.renderBody(); }),
        U.makeChip('保護のみ', f.lock === 'locked', () => { f.lock = f.lock === 'locked' ? 'all' : 'locked'; U.renderBody(); }),
        U.makeChip('未保護', f.lock === 'unlocked', () => { f.lock = f.lock === 'unlocked' ? 'all' : 'unlocked'; U.renderBody(); }),
      ]));
      if (actFilterCnt > 0) {
        fBox.appendChild(U.el('button', {
          type: 'button',
          className: 'px-btn px-btn--sm',
          text: '条件をリセット',
          on: {
            click: () => {
              U.playTap();
              ui.filters.equip = { cat: 'all', slot: 'all', setId: 'all', lock: 'all', eq: 'all' };
              U.renderBody();
            },
          },
        }));
      }
      vp.appendChild(fBox);
    }

    vp.appendChild(U.el('div', { className: 'muted num', style: { fontSize: '10px', marginBottom: '3px' }, text: `表示 ${filtered.length}点（一般→イベント ／ 部位順 ／ 入手早い順）` }));

    // 4) Inventory Rows (ZERO codexBio!)
    if (filtered.length === 0) {
      const msg = f.cat === 'event'
        ? '該当する装備はありません。'
        : (rec.inventory.length === 0 ? 'まだ装備を所持していません。ステージ踏破や交換所で入手できます。' : '条件に一致する装備はありません。');
      vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '10px', textAlign: 'center' }, text: msg }));
    } else {
      for (let i = 0; i < filtered.length; i++) {
        const inst = filtered[i];
        const def = IKAI.EQUIP_MAP[inst.defId];
        const set = IKAI.SET_MAP[def.setId];
        const sl = IKAI.CONST.SLOT_MAP[def.slot];
        const owner = IKAI.state.findEquipOwner(inst.uid);
        const ownerDef = owner ? IKAI.CHAR_MAP[owner.charId] : null;
        const isOwnedByTarget = owner && owner.charId === targetChar.id;
        const isSel = ui.selectedEquipUid === inst.uid;

        vp.appendChild(U.el('div', {
          className: 'item-card' + (isSel ? ' is-selected' : '') + (owner ? ' is-equipped' : ''),
          on: {
            click: () => {
              U.playTap();
              ui.selectedEquipUid = inst.uid;
              ui.preview = { kind: 'equip', id: def.id };
              U.renderBody();
            },
          },
        }, [
          U.el('div', { className: 'row row--between row--wrap' }, [
            U.el('div', { className: 'row', style: { gap: '4px' } }, [
              IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 14),
              U.el('span', { className: 'item-card__name', text: def.name }),
              ownerDef ? U.el('span', {
                className: 'attr-tag',
                style: { color: '#7ef0b4', borderColor: '#3eb87a' },
                text: `${ownerDef.name}装備`,
              }) : null,
            ]),
            U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: `${set ? set.name : ''}・${def.dropArea}` }),
          ]),
          U.el('div', { className: 'subtext num', text: U.formatEquipStats(def.stats) }),
          !isOwnedByTarget ? U.makeStatDiffNode(
            (eqRow && eqRow[def.slot] && IKAI.state.getItemByUid(eqRow[def.slot]))
              ? IKAI.EQUIP_MAP[IKAI.state.getItemByUid(eqRow[def.slot]).defId]
              : null,
            def
          ) : null,
          U.el('div', { className: 'row row--wrap', style: { gap: '4px', marginTop: '2px' } }, [
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm' + (isOwnedByTarget ? '' : ' px-btn--accent'),
              text: isOwnedByTarget ? '外す' : (ownerDef ? '付替' : '装備'),
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  IKAI.audio.playSe('confirm');
                  if (isOwnedByTarget) {
                    IKAI.state.unequipSlot(targetChar.id, def.slot);
                  } else {
                    IKAI.state.equipItem(targetChar.id, inst.uid);
                  }
                  IKAI.battle.refreshIdleParty();
                  U.renderBody();
                },
              },
            }),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm' + (inst.locked ? ' is-selected' : ''),
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  U.playTap();
                  IKAI.state.toggleLock(inst.uid);
                  U.renderBody();
                },
              },
            }, [
              IKAI.assets.makeIcon('ui', inst.locked ? 6 : 7, 12),
              U.el('span', { text: inst.locked ? '保護中' : '保護' }),
            ]),
            U.el('button', {
              type: 'button',
              className: 'px-btn px-btn--sm px-btn--danger',
              disabled: inst.locked || Boolean(owner),
              text: '売却',
              on: {
                click: (ev) => {
                  ev.stopPropagation();
                  const res = IKAI.state.sellItems([inst.uid]);
                  if (res.count > 0) {
                    IKAI.audio.playSe('coin');
                    U.toast(`${def.name} を売却：${U.formatCoins(res.coins)}`);
                    U.renderHeader();
                    U.renderBody();
                  }
                },
              },
            }),
          ]),
        ]));
      }
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  function openBatchEquipModal(targetChar) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const eqSet = IKAI.state.getEquippedUidSet();
    const row = rec.equipped[targetChar.id];
    const slots = ['weapon', 'mainArmor', 'subArmor', 'accessory'];
    U.playTap();
    const rows = [];
    for (let i = 0; i < IKAI.SETS.length; i++) {
      const s = IKAI.SETS[i];
      let avail = 0;
      for (let k = 0; k < slots.length; k++) {
        const sl = slots[k];
        const curIt = row && row[sl] ? IKAI.state.getItemByUid(row[sl]) : null;
        const curDef = curIt ? IKAI.EQUIP_MAP[curIt.defId] : null;
        if (curDef && curDef.setId === s.id) { avail++; continue; }
        if (rec.inventory.some((it) => !eqSet.has(it.uid) && IKAI.EQUIP_MAP[it.defId]?.setId === s.id && IKAI.EQUIP_MAP[it.defId]?.slot === sl)) {
          avail++;
        }
      }
      if (avail === 0) continue;
      rows.push(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('div', { className: 'col', style: { gap: '1px' } }, [
            U.el('span', { className: 'item-card__name gold', text: `${s.name}シリーズ（装着可 ${avail}/4）` }),
            U.el('span', { className: 'muted', style: { fontSize: '10px' }, text: s.p2.label }),
            avail >= 4 ? U.el('span', { className: 'subtext', style: { fontSize: '10px', color: '#7ef0b4' }, text: s.p4.label }) : null,
          ]),
          U.el('button', {
            type: 'button',
            className: 'px-btn px-btn--sm px-btn--accent',
            text: '一括装備',
            on: {
              click: () => {
                const res = IKAI.state.equipSetBatch(targetChar.id, s.id);
                IKAI.audio.playSe(res.count > 0 ? 'confirm' : 'tap');
                IKAI.battle.refreshIdleParty();
                U.closeModal();
                U.toast(res.count > 0 ? `${targetChar.name} に ${s.name} を${res.total}点装備しました` : `すでに ${s.name} の利用可能部位を装備中です`);
                U.renderBody();
              },
            },
          }),
        ]),
      ]));
    }
    if (rows.length === 0) {
      rows.push(U.el('div', { className: 'subtext muted', style: { padding: '8px' }, text: '未装備のシリーズ装備がありません。ステージ踏破や交換所で入手してください。' }));
    }
    U.showModal({
      title: `${targetChar.name}：シリーズ一括装備`,
      bodyNodes: [
        U.el('div', { className: 'muted', style: { fontSize: '10px', marginBottom: '4px' }, text: '他の仲間が装備中の品は外さず、未装備の部位だけを一括で装着します。' }),
        ...rows,
      ],
      actions: [{ label: '閉じる' }],
    });
  }

  function renderAutoSell(body) {
    const U = IKAI.ui;
    const rec = IKAI.state.get();
    const locked = IKAI.state.ui.autoLoop;
    const sc = U.createScrollShell('equip_autosell');
    const vp = sc.viewport;

    vp.appendChild(U.el('div', { className: 'px-panel-dark subtext', style: { padding: '6px 8px', marginBottom: '4px' } }, [
      U.el('div', { text: 'ON にした「シリーズ × 部位」のドロップ装備を獲得時に自動売却し、ランダムで銅貨・銀貨・金貨へ変換します。' }),
      U.el('div', { className: 'gold', style: { marginTop: '2px' }, text: '※すでに所持中の装備・保護中・装備中・交換所での入手品は自動売却されません。' }),
    ]));

    // Area-droppable sets (1..6) plus clear quick toggles
    const dropSets = IKAI.SETS.filter((s) => s.source === 'area');
    for (let i = 0; i < dropSets.length; i++) {
      const s = dropSets[i];
      const row = rec.autoSell[s.id];
      const allOn = IKAI.CONST.EQUIP_SLOTS.every((sl) => row[sl.id]);
      const chips = U.el('div', { className: 'chip-row' });
      for (let k = 0; k < IKAI.CONST.EQUIP_SLOTS.length; k++) {
        const sl = IKAI.CONST.EQUIP_SLOTS[k];
        const on = Boolean(row[sl.id]);
        chips.appendChild(U.el('button', {
          type: 'button',
          className: 'chip' + (on ? ' is-active' : ''),
          disabled: locked,
          on: {
            click: () => {
              U.playTap();
              row[sl.id] = !row[sl.id];
              IKAI.state.scheduleSave(true);
              U.renderBody();
            },
          },
        }, [
          IKAI.assets.makeIcon(sl.iconSheet, sl.iconIdx, 12),
          U.el('span', { text: `${sl.name}${on ? ':売' : ''}` }),
        ]));
      }
      vp.appendChild(U.el('div', { className: 'item-card', style: { cursor: 'default' } }, [
        U.el('div', { className: 'row row--between' }, [
          U.el('span', { className: 'item-card__name', text: `エリア${s.areaId}：${s.name}シリーズ` }),
          U.el('button', {
            type: 'button',
            className: 'px-btn px-btn--sm' + (allOn ? ' is-selected' : ''),
            disabled: locked,
            text: allOn ? '全解除' : '全ON',
            on: {
              click: () => {
                U.playTap();
                const next = !allOn;
                IKAI.CONST.EQUIP_SLOTS.forEach((sl) => { row[sl.id] = next; });
                IKAI.state.scheduleSave(true);
                U.renderBody();
              },
            },
          }),
        ]),
        chips,
      ]));
    }

    body.appendChild(sc.shell);
    sc.restoreScroll();
  }

  IKAI.uiPartyEquip = Object.freeze({
    renderParty,
    renderEquip,
    renderSkillBox,
    statCell,
  });
})();
