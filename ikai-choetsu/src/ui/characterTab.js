// 「キャラ」タブ（所持のみ/全24体切替＋厳密4段ソート・見切れゼロ2段フィルター・事前コスト常時明示・装備/刻印/紋章ステ差分・紋章進捗・戦歴適応ゲージ・プリセット改名）
import { clearNode, el, formatCompact, formatExact } from '../security/sanitize.js';
import {
  AI_STRATEGIES, ELEMENTS, ELEMENT_MAP, FORMATIONS, GAME_LIMITS,
  RACES, RACE_MAP, RARITY_MAP, ROLES, ROLE_MAP,
} from '../config/constants.js';
import { CHARACTER_MAP } from '../config/characters.js';
import {
  CREST_SET_MAP, GENERIC_ABILITIES, GENERIC_ABILITY_MAP, PET_MAP,
  SUBSTAT_POOL, TATTOOS, TATTOO_MAP, UNIQUE_EQUIP_MAP,
} from '../config/items.js';
import { computeCharacterStats } from '../engine/progression.js';
import { soundEngine } from '../engine/audio.js';
import { attachDragSource, attachHorizontalSwipe, createScrollableArea } from './gestures.js';
import { createElementIcon, createRoleIcon } from '../renderer/icons.js';

const GROWTH_TABS = [
  { id: 'base', label: '基礎・技' },
  { id: 'equip', label: '装備・愛' },
  { id: 'ability', label: 'アビ・星脈' },
  { id: 'crest', label: '刻印・紋章' },
  { id: 'soul', label: '刺青・魂環' },
];

export class CharacterTabView {
  constructor(app) {
    this.app = app;
    this.mode = 'roster';
    this.growthTab = 'base';
    this.onlyOwned = true; // デフォルト所持キャラのみ厳密4段ソート＋ワンタップで全24体切替
    this.filterElem = 'all';
    this.filterRace = 'all';
    this.filterRole = 'all';
  }

  render(container) {
    clearNode(container);
    const state = this.app.store.state;
    if (this.mode === 'roster') {
      this._renderRosterAndParty(container, state);
    } else {
      this._renderGrowthDock(container, state);
    }
  }

  _renderRosterAndParty(container, state) {
    const ownedCount = Object.keys(state.roster).length;
    // 1. 陣形・プリセット・所持/全表示切替・育成遷移バー
    container.appendChild(el('div', { className: 'row-between', style: { marginBottom: '4px', flex: '0 0 auto' } }, [
      el('div', { className: 'row-gap' }, [
        el('button', {
          type: 'button', className: 'btn-brass',
          text: `陣:${FORMATIONS.find((f) => f.id === state.party.formationId)?.name.slice(0, 4) || '標準'}`,
          on: { click: () => { soundEngine.playTap(); this._openFormationModal(state); } },
        }),
        el('button', {
          type: 'button', className: 'btn-brass', text: '編成保存',
          on: { click: () => { soundEngine.playTap(); this._openPresetModal(state); } },
        }),
        el('button', {
          type: 'button',
          className: `btn-brass ${!this.onlyOwned ? 'is-active' : ''}`,
          text: this.onlyOwned ? `所持(${ownedCount})` : '全24体',
          on: {
            click: () => {
              soundEngine.playTap();
              this.onlyOwned = !this.onlyOwned;
              this.app.renderLower();
            },
          },
        }),
      ]),
      el('button', {
        type: 'button',
        className: 'btn-primary-seal',
        style: { minHeight: '28px', padding: '2px 9px', fontSize: '11px' },
        disabled: !state.roster[state.ui.selectedCharId],
        text: `${CHARACTER_MAP[state.ui.selectedCharId]?.name || ''}育成`,
        on: { click: () => { soundEngine.playTap(); this.mode = 'growth'; this.app.renderLower(); } },
      }),
    ]));

    // 2. パーティ4枠（前衛2・後衛2・D&D対応）
    const partyGrid = el('div', { className: 'party-bar-grid' });
    const posNames = ['前衛1', '前衛2', '後衛1', '後衛2'];
    state.party.slots.forEach((cid, slotIdx) => {
      const def = cid ? CHARACTER_MAP[cid] : null;
      const owned = cid ? state.roster[cid] : null;
      const isSelected = cid && cid === state.ui.selectedCharId;
      const card = el('div', {
        className: `party-slot-card ${isSelected ? 'is-selected' : ''}`,
        dataset: { partySlot: String(slotIdx) },
        on: {
          click: () => {
            soundEngine.playTap();
            if (cid) {
              if (state.ui.selectedCharId === cid) { this.mode = 'growth'; this.app.renderLower(); }
              else { state.ui.selectedCharId = cid; this.app.renderAll(); }
            } else if (state.roster[state.ui.selectedCharId]) {
              this.app.store.assignPartySlot(slotIdx, state.ui.selectedCharId);
            }
          },
        },
      }, [
        el('div', { className: 'row-between' }, [
          el('span', { className: 'slot-pos-tag', text: posNames[slotIdx] }),
          def ? createElementIcon(def.element, 11) : null,
        ]),
        def ? el('div', { style: { fontSize: '11.5px', fontWeight: '800' }, text: def.name }) : el('div', { className: 'micro-tag', text: 'D&D配置' }),
        owned
          ? el('div', { className: 'row-between' }, [
            el('span', { className: 'micro-tag tabular', text: `Lv.${owned.level}` }),
            el('button', {
              type: 'button', className: 'micro-tag', style: { color: '#D93829', fontWeight: '800', padding: '0 2px' }, text: '外す',
              on: {
                click: (e) => {
                  e.stopPropagation();
                  soundEngine.playTap();
                  if (!this.app.store.assignPartySlot(slotIdx, null)) this.app.toast('パーティには最低1人必要です', true);
                },
              },
            }),
          ])
          : el('div', { className: 'micro-tag', text: 'タップ配置' }),
      ]);

      if (def) {
        attachDragSource(card, {
          payload: { charId: cid, fromSlot: slotIdx },
          label: def.name,
          subLabel: `${posNames[slotIdx]} → 移動先へドロップ`,
          dropSelector: '[data-party-slot]',
          immediate: true,
          onDrop: (payload, dropEl) => {
            const targetIdx = Number(dropEl.dataset.partySlot);
            if (!Number.isNaN(targetIdx)) this.app.store.assignPartySlot(targetIdx, payload.charId);
          },
        });
      }
      partyGrid.appendChild(card);
    });
    container.appendChild(partyGrid);

    // 3. 見切れゼロ2段フィルター（1段目：7等分［全+6属性］、2段目：7等分［全+6ロール］＋種族切替）
    container.appendChild(el('div', { className: 'grid-eq-7' }, [
      el('button', {
        type: 'button',
        className: `grid-chip ${this.filterElem === 'all' ? 'is-active' : ''}`,
        text: '全属',
        on: { click: () => { soundEngine.playTap(); this.filterElem = 'all'; this.app.renderLower(); } },
      }),
      ...ELEMENTS.map((e) => el('button', {
        type: 'button',
        className: `grid-chip ${this.filterElem === e.id ? 'is-active' : ''}`,
        text: e.name,
        on: { click: () => { soundEngine.playTap(); this.filterElem = this.filterElem === e.id ? 'all' : e.id; this.app.renderLower(); } },
      })),
    ]));

    const roleShortLabel = { tank: '盾', dealer: '刃', buffer: '鼓', debuffer: '蝕', cc: 'CC', healer: '癒' };
    const raceCurName = this.filterRace === 'all' ? '種族:全' : `種:${RACE_MAP[this.filterRace]?.name}`;
    container.appendChild(el('div', { className: 'grid-eq-7' }, [
      el('button', {
        type: 'button',
        className: `grid-chip ${this.filterRace !== 'all' ? 'is-active' : ''}`,
        text: raceCurName,
        on: {
          click: () => {
            soundEngine.playTap();
            const ids = ['all', ...RACES.map((r) => r.id)];
            this.filterRace = ids[(ids.indexOf(this.filterRace) + 1) % ids.length];
            this.app.renderLower();
          },
        },
      }),
      ...ROLES.map((r) => el('button', {
        type: 'button',
        className: `grid-chip ${this.filterRole === r.id ? 'is-active' : ''}`,
        text: roleShortLabel[r.id] || r.short,
        on: { click: () => { soundEngine.playTap(); this.filterRole = this.filterRole === r.id ? 'all' : r.id; this.app.renderLower(); } },
      })),
    ]));

    // 4. 厳密4段ソート済みキャラ一覧（属性→種族→ロール→五十音）
    const sortedDefs = this.app.store.getSortedRosterDefs(this.onlyOwned).filter((c) => {
      if (this.filterElem !== 'all' && c.element !== this.filterElem) return false;
      if (this.filterRace !== 'all' && c.race !== this.filterRace) return false;
      if (this.filterRole !== 'all' && c.role !== this.filterRole) return false;
      return true;
    });

    const grid = el('div', { className: 'char-grid-2col' });
    for (const def of sortedDefs) {
      const owned = state.roster[def.id];
      const inSlot = state.party.slots.indexOf(def.id);
      const isSelected = state.ui.selectedCharId === def.id;
      const elDef = ELEMENT_MAP[def.element];
      const raceDef = RACE_MAP[def.race];
      const roleDef = ROLE_MAP[def.role];

      const handle = el('div', { className: 'drag-handle', text: owned ? '⋮⋮' : '鎖' });

      const card = el('div', {
        className: `char-list-card ${inSlot >= 0 ? 'is-in-party' : ''} ${isSelected ? 'is-selected' : ''} ${!owned ? 'is-locked-char' : ''}`,
        style: { borderLeftColor: elDef.color },
        on: {
          click: () => {
            soundEngine.playTap();
            if (state.ui.selectedCharId === def.id && owned) {
              this.mode = 'growth';
              this.app.renderLower();
            } else {
              state.ui.selectedCharId = def.id;
              this.app.renderAll();
            }
          },
        },
      }, [
        handle,
        el('div', { className: 'char-card-info' }, [
          el('div', { className: 'char-card-top' }, [
            el('div', { className: 'row-gap' }, [createElementIcon(def.element, 12), el('span', { className: 'char-card-name', text: def.name })]),
            inSlot >= 0
              ? el('span', { className: 'seal-badge', text: posNames[inSlot] })
              : owned ? el('span', { className: 'micro-tag tabular', text: `Lv.${owned.level}` }) : el('span', { className: 'micro-tag', text: '未契約' }),
          ]),
          el('div', { className: 'char-card-meta' }, [
            createRoleIcon(def.role, 11),
            el('span', { text: `${raceDef.name}・${roleDef.short}` }),
            owned ? el('span', { className: 'tabular', text: `覚${owned.awaken}` }) : null,
          ]),
        ]),
      ]);

      if (owned) {
        attachDragSource(handle, {
          payload: { charId: def.id },
          label: def.name,
          subLabel: '編成枠へドロップして配置',
          dropSelector: '[data-party-slot]',
          immediate: true,
          onDrop: (payload, dropEl) => {
            const targetIdx = Number(dropEl.dataset.partySlot);
            if (!Number.isNaN(targetIdx)) {
              this.app.store.assignPartySlot(targetIdx, payload.charId);
              this.app.toast(`${def.name}を${posNames[targetIdx]}へ編成`);
            }
          },
        });
      }
      grid.appendChild(card);
    }

    if (sortedDefs.length === 0) {
      grid.appendChild(el('div', { className: 'micro-tag', style: { gridColumn: '1 / -1', padding: '10px' }, text: '条件に一致するキャラがいません（フィルタ解除または「全24体」へ切替）' }));
    }

    const { shell } = createScrollableArea('char_roster_list', [grid]);
    container.appendChild(shell);
  }

  _renderGrowthDock(container, state) {
    const ownedSorted = this.app.store.getSortedRosterDefs(true);
    let charId = state.ui.selectedCharId;
    if (!state.roster[charId]) {
      charId = ownedSorted[0]?.id || 'cain';
      state.ui.selectedCharId = charId;
    }
    const calc = computeCharacterStats(state, charId);
    const curIdx = ownedSorted.findIndex((c) => c.id === charId);

    container.appendChild(el('div', { className: 'row-between', style: { marginBottom: '4px', flex: '0 0 auto' } }, [
      el('div', { className: 'row-gap' }, [
        el('button', { type: 'button', className: 'btn-brass', text: '◀ 編成・一覧', on: { click: () => { soundEngine.playTap(); this.mode = 'roster'; this.app.renderLower(); } } }),
        el('button', {
          type: 'button', className: 'btn-brass', text: '前',
          on: { click: () => { soundEngine.playTap(); state.ui.selectedCharId = ownedSorted[(curIdx - 1 + ownedSorted.length) % ownedSorted.length].id; this.app.renderAll(); } },
        }),
        el('button', {
          type: 'button', className: 'btn-brass', text: '次',
          on: { click: () => { soundEngine.playTap(); state.ui.selectedCharId = ownedSorted[(curIdx + 1) % ownedSorted.length].id; this.app.renderAll(); } },
        }),
      ]),
      el('div', { className: 'micro-tag tabular', text: `資${formatCompact(state.currencies.gold)} / 経${formatCompact(state.currencies.expPool)}` }),
    ]));

    container.appendChild(el('div', { className: 'subtab-bar' }, GROWTH_TABS.map((t) => el('button', {
      type: 'button',
      className: `subtab-btn ${this.growthTab === t.id ? 'is-active' : ''}`,
      text: t.label,
      on: { click: () => { soundEngine.playTap(); this.growthTab = t.id; this.app.renderLower(); } },
    }))));

    const surface = el('div', { className: 'swipe-surface' });
    attachHorizontalSwipe(surface, {
      onSwipeLeft: () => {
        const i = GROWTH_TABS.findIndex((t) => t.id === this.growthTab);
        if (i < GROWTH_TABS.length - 1) { this.growthTab = GROWTH_TABS[i + 1].id; this.app.renderLower(); }
      },
      onSwipeRight: () => {
        const i = GROWTH_TABS.findIndex((t) => t.id === this.growthTab);
        if (i > 0) { this.growthTab = GROWTH_TABS[i - 1].id; this.app.renderLower(); }
      },
    });
    container.appendChild(surface);

    const rows = [];
    if (this.growthTab === 'base') this._buildGrowthBase(rows, state, calc);
    else if (this.growthTab === 'equip') this._buildGrowthEquip(rows, state, calc);
    else if (this.growthTab === 'ability') this._buildGrowthAbility(rows, state, calc);
    else if (this.growthTab === 'crest') this._buildGrowthCrest(rows, state, calc);
    else this._buildGrowthSoul(rows, state, calc);

    const { shell } = createScrollableArea(`char_growth_${this.growthTab}`, rows);
    surface.appendChild(shell);
  }

  _buildGrowthBase(rows, state, calc) {
    const { def, owned } = calc;
    const lvCost = this.app.store.getLevelUpCost(def.id);
    const awCost = this.app.store.getAwakenCost(def.id);
    const lvOk = lvCost && state.currencies.expPool >= lvCost.exp && state.currencies.gold >= lvCost.gold;
    const awOk = awCost && owned.shards >= awCost.shards && state.currencies.gold >= awCost.gold;

    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#C8A86B' } }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title tabular' }, [
          el('span', { text: `Lv.${owned.level}/${GAME_LIMITS.MAX_LEVEL}` }),
          el('span', { className: 'patina-badge', text: `覚醒+${owned.awaken}/${GAME_LIMITS.MAX_AWAKEN}` }),
          el('span', { className: 'micro-tag', text: `魂片:${owned.shards}` }),
        ]),
        el('div', {
          className: `cost-inline tabular ${!lvOk ? 'is-short' : ''}`,
          text: lvCost ? `Lv+1必要：経験${lvCost.exp}・資金${lvCost.gold}` : '最大レベル到達',
        }),
        el('div', {
          className: `cost-inline tabular ${!awOk ? 'is-short' : ''}`,
          text: awCost ? `覚醒必要：魂片${awCost.shards}・資金${awCost.gold}` : '覚醒上限到達',
        }),
      ]),
      el('div', { className: 'item-row-actions' }, [
        el('button', {
          type: 'button', className: 'btn-brass', disabled: !lvOk, text: '+1',
          on: { click: () => { const r = this.app.store.levelUpChar(def.id, 1); if (r.ok) soundEngine.playUpgrade(); else this.app.toast(r.msg, true); } },
        }),
        el('button', {
          type: 'button', className: 'btn-primary-seal', style: { minHeight: '28px', padding: '2px 8px', fontSize: '11px' }, disabled: !lvOk, text: '+5',
          on: { click: () => { const r = this.app.store.levelUpChar(def.id, 5); if (r.ok) { soundEngine.playUpgrade(); this.app.toast(`Lv+${r.gained} 上昇`); } else this.app.toast(r.msg, true); } },
        }),
        el('button', {
          type: 'button', className: 'btn-vermilion', disabled: !awOk, text: '覚醒',
          on: { click: () => { const r = this.app.store.awakenChar(def.id); if (r.ok) { soundEngine.playUpgrade(); this.app.toast(`${def.name}が覚醒+${owned.awaken}へ到達`); } else this.app.toast(r.msg, true); } },
        }),
      ]),
    ]));

    rows.push(el('div', { className: 'item-row-card', style: { flexDirection: 'column', alignItems: 'stretch', gap: '4px' } }, [
      el('div', { className: 'item-row-title', text: '自動戦闘 作戦AI方針' }),
      el('div', { className: 'grid-eq-5' }, AI_STRATEGIES.map((ai) => el('button', {
        type: 'button',
        className: `grid-chip ${owned.ai === ai.id ? 'is-active' : ''}`,
        text: ai.name,
        on: { click: () => { soundEngine.playTap(); this.app.store.setCharAI(def.id, ai.id); } },
      }))),
      el('div', { className: 'item-row-desc', text: AI_STRATEGIES.find((a) => a.id === owned.ai)?.desc || '' }),
    ]));

    for (const [badge, title, desc] of [
      ['通常', def.basic.name, def.basic.desc],
      ['技', `${def.skill.name} (CT ${def.skill.cd}秒)`, def.skill.desc],
      ['奥義', def.ult.name, def.ult.desc],
      ['固有', def.uniquePassive.name, def.uniquePassive.desc],
    ]) {
      rows.push(el('div', { className: 'item-row-card' }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [el('span', { className: badge === '奥義' ? 'seal-badge' : 'patina-badge', text: badge }), el('span', { text: title })]),
          el('div', { className: 'item-row-desc', text: desc }),
        ]),
      ]));
    }
  }

  _buildGrowthEquip(rows, state, calc) {
    const { def, owned } = calc;
    rows.push(el('div', { className: 'row-between', style: { marginBottom: '4px' } }, [
      el('span', { className: 'micro-tag', text: '枠タップで着脱（ペットも装備枠）' }),
      el('button', {
        type: 'button', className: 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 9px', fontSize: '10.5px' }, text: 'おすすめ一括装備',
        on: { click: () => { soundEngine.playDrop(); this.app.store.autoEquipBest(def.id); this.app.toast(`${def.name}へ最適装備を装着`); } },
      }),
    ]));

    const slotGrid = el('div', { className: 'equip-slot-grid' });
    for (const s of [{ id: 'weapon', label: '武器' }, { id: 'armor', label: '防具' }, { id: 'accessory', label: '装飾' }, { id: 'pet', label: 'ペット(装備)' }]) {
      const uid = owned.equips[s.id];
      let name = '未装着';
      let sub = 'タップで選択';
      let isUnique = false;
      if (s.id === 'pet' && uid && PET_MAP[uid]) {
        name = PET_MAP[uid].name; sub = PET_MAP[uid].skillName;
      } else if (uid) {
        const eq = state.inventory.equips.find((x) => x.uid === uid);
        if (eq) {
          name = `${eq.name} +${eq.level}`;
          sub = eq.uniqueId ? UNIQUE_EQUIP_MAP[eq.uniqueId].desc : `${RARITY_MAP[eq.rarity]?.name}レア`;
          isUnique = Boolean(eq.uniqueId);
        }
      }
      slotGrid.appendChild(el('button', {
        type: 'button', className: `slot-tile ${isUnique ? 'is-unique' : ''}`,
        on: { click: () => { soundEngine.playTap(); this._openEquipPickerModal(state, def.id, s.id, s.label); } },
      }, [
        el('span', { className: 'slot-pos-tag', text: s.label }),
        el('strong', { style: { fontSize: '11.5px' }, text: name }),
        el('span', { className: 'micro-tag', text: sub }),
      ]));
    }
    rows.push(slotGrid);

    const bel = def.beloved;
    const bCost = this.app.store.getBelovedCost(def.id);
    const bOk = bCost && state.currencies.overlordCore >= bCost.core && state.currencies.gold >= bCost.gold && state.currencies.dust >= bCost.dust;
    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: owned.belovedUnlocked ? '#F2C96B' : '#8A8174' } }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title' }, [
          el('span', { className: 'seal-badge', text: '愛用品' }),
          el('span', { text: bel.name }),
          owned.belovedUnlocked ? el('span', { className: 'patina-badge tabular', text: `昇華+${owned.belovedLevel}` }) : null,
        ]),
        el('div', { className: 'item-row-desc', text: bel.desc }),
        el('div', {
          className: `cost-inline tabular ${!bOk ? 'is-short' : ''}`,
          text: bCost
            ? (bCost.unlock ? `解放必要：覇者核${bCost.core}・資金${bCost.gold}（所持核:${state.currencies.overlordCore}）` : `昇華必要：覇者核${bCost.core}・星屑${bCost.dust}（所持核:${state.currencies.overlordCore}）`)
            : '最大昇華到達',
        }),
      ]),
      el('button', {
        type: 'button', className: owned.belovedUnlocked ? 'btn-brass' : 'btn-vermilion', disabled: !bOk,
        text: owned.belovedUnlocked ? '昇華' : '解放',
        on: {
          click: () => {
            const r = this.app.store.unlockOrUpgradeBeloved(def.id);
            if (r.ok) { soundEngine.playUpgrade(); this.app.toast(r.unlocked ? `愛用品「${bel.name}」解放！` : `愛用品を昇華+${r.level}へ強化`); }
            else this.app.toast(r.msg, true);
          },
        },
      }),
    ]));
  }

  _buildGrowthAbility(rows, state, calc) {
    const { def, owned } = calc;
    const abGrid = el('div', { className: 'equip-slot-grid' });
    [0, 1].forEach((idx) => {
      const aid = owned.genericAbilities[idx];
      const ga = aid ? GENERIC_ABILITY_MAP[aid] : null;
      abGrid.appendChild(el('button', {
        type: 'button', className: 'slot-tile',
        on: { click: () => { soundEngine.playTap(); this._openGenericAbilityModal(state, def.id, idx); } },
      }, [
        el('span', { className: 'slot-pos-tag', text: `汎用アビリティ枠${idx + 1}` }),
        el('strong', { style: { fontSize: '11.5px' }, text: ga ? ga.name : '未装着' }),
        el('span', { className: 'micro-tag', text: ga ? ga.desc : 'タップで自由装着' }),
      ]));
    });
    rows.push(abGrid);

    rows.push(el('div', { className: 'micro-tag', style: { marginBottom: '4px' }, text: '星脈（二択分岐ノード・いつでも無料切替）' }));
    def.starVeins.forEach((tierObj, idx) => {
      const picked = owned.starVeinPicks[idx] || 'a';
      const mkChoice = (key, opt) => el('button', {
        type: 'button', className: `vein-choice-btn ${picked === key ? 'is-picked' : ''}`,
        on: { click: () => { soundEngine.playTap(); this.app.store.setStarVein(def.id, idx, key); } },
      }, [
        el('strong', { style: { fontSize: '11px' }, text: opt.name }),
        el('span', { style: { fontSize: '9.5px', opacity: '0.88' }, text: opt.desc }),
      ]);
      rows.push(el('div', { className: 'vein-tier-row' }, [
        el('div', { className: 'vein-tier-badge', text: `第${tierObj.tier}層` }),
        mkChoice('a', tierObj.a), mkChoice('b', tierObj.b),
      ]));
    });
  }

  _buildGrowthCrest(rows, state, calc) {
    const { def, owned } = calc;

    rows.push(el('div', { className: 'micro-tag', style: { marginBottom: '3px' }, text: '刻印（厳選パーツ3枠）' }));
    const engGrid = el('div', { className: 'grid-eq-3' });
    [0, 1, 2].forEach((idx) => {
      const uid = owned.engravings[idx];
      const item = uid ? state.inventory.engravings.find((x) => x.uid === uid) : null;
      engGrid.appendChild(el('button', {
        type: 'button', className: 'slot-tile',
        on: { click: () => { soundEngine.playTap(); this._openEngraveCrestModal(state, def.id, 'engrave', idx); } },
      }, [
        el('span', { className: 'slot-pos-tag', text: `刻印${idx + 1}` }),
        el('strong', { style: { fontSize: '10.5px' }, text: item ? `${item.name}+${item.level}` : '未装着' }),
        el('span', { className: 'micro-tag', text: item ? `${RARITY_MAP[item.rarity]?.name}レア` : '選択' }),
      ]));
    });
    rows.push(engGrid);

    // 装着紋章のセット共鳴進捗（1枚でも進捗を見せる！）
    const counts = {};
    for (const cid of owned.crests) {
      if (!cid) continue;
      const it = state.inventory.crests.find((x) => x.uid === cid);
      if (it) counts[it.setId] = (counts[it.setId] || 0) + 1;
    }
    rows.push(el('div', { className: 'micro-tag', style: { marginBottom: '3px' }, text: '紋章盤面（4枠・同系2枚/4枚で共鳴発動）' }));
    const progressEntries = Object.entries(counts);
    if (progressEntries.length > 0) {
      rows.push(el('div', { className: 'synergy-badge-row', style: { marginBottom: '4px' } }, progressEntries.map(([setId, cnt]) => {
        const sDef = CREST_SET_MAP[setId];
        const txt = cnt >= 4 ? `${sDef.name} 4/4 [4枚共鳴発動]: ${sDef.set4}`
          : cnt >= 2 ? `${sDef.name} ${cnt}/4 [2枚共鳴発動]: ${sDef.set2}`
            : `${sDef.name} 1/4（あと1枚で2枚共鳴）`;
        return el('span', { className: `synergy-pill ${cnt >= 2 ? 'is-bond' : ''}`, text: txt });
      })));
    }

    const crGrid = el('div', { className: 'equip-slot-grid' });
    [0, 1, 2, 3].forEach((idx) => {
      const uid = owned.crests[idx];
      const item = uid ? state.inventory.crests.find((x) => x.uid === uid) : null;
      const setDef = item ? CREST_SET_MAP[item.setId] : null;
      crGrid.appendChild(el('button', {
        type: 'button', className: 'slot-tile',
        style: setDef ? { borderLeftWidth: '3px', borderLeftColor: setDef.color } : {},
        on: { click: () => { soundEngine.playTap(); this._openEngraveCrestModal(state, def.id, 'crest', idx); } },
      }, [
        el('span', { className: 'slot-pos-tag', text: `紋章枠${idx + 1}` }),
        el('strong', { style: { fontSize: '11px' }, text: item ? `${item.name}+${item.level}` : '未装着' }),
        el('span', { className: 'micro-tag', text: setDef ? setDef.set2 : 'タップで装着' }),
      ]));
    });
    rows.push(crGrid);
  }

  _buildGrowthSoul(rows, state, calc) {
    const { def, owned, soul, adapt } = calc;
    const curTat = owned.tattooId ? TATTOO_MAP[owned.tattooId] : null;

    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#D93829' } }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title' }, [el('span', { className: 'seal-badge', text: '刺青' }), el('span', { text: curTat ? curTat.name : '未刻印' })]),
        el('div', { className: 'item-row-desc', text: curTat ? `恩恵:${curTat.merit} ／ 代償:${curTat.demerit}` : '代償と引き換えに性能を尖らせる禁忌文様を刻印可能。' }),
      ]),
      el('button', { type: 'button', className: 'btn-vermilion', text: '変更', on: { click: () => { soundEngine.playTap(); this._openTattooModal(state, def.id); } } }),
    ]));

    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#F2C96B', flexDirection: 'column', alignItems: 'stretch', gap: '4px' } }, [
      el('div', { className: 'row-between' }, [
        el('strong', { text: `魂環熟練 Rank ${soul.rank} / 10` }),
        el('span', { className: 'micro-tag tabular', text: `熟練 ${soul.exp}/${soul.next} (全能力+${Math.round(soul.rank * 2.5)}%)` }),
      ]),
      el('div', { className: 'bar-track' }, el('div', { className: 'bar-fill-ult', style: { width: `${Math.round(soul.progress * 100)}%` } })),
      el('div', { className: 'item-row-desc', text: `${soul.rank >= 5 ? '【解放済】' : '【Rank5目標】'}${def.soulEvo}` }),
    ]));

    // 戦歴適応4軸＋各進捗ゲージ
    const mkAdaptBar = (label, prog, bonusText) => el('div', { style: { display: 'flex', flexDirection: 'column', gap: '2px' } }, [
      el('div', { className: 'row-between tabular' }, [
        el('span', { className: 'micro-tag', text: `${label} Lv.${prog.lv} (${bonusText})` }),
        el('span', { className: 'micro-tag', text: `${formatCompact(prog.val)}/${formatCompact(prog.next)}` }),
      ]),
      el('div', { className: 'bar-track' }, el('div', { className: 'bar-fill-hp', style: { width: `${Math.round(prog.ratio * 100)}%`, background: '#3A7D7C' } })),
    ]);

    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#3A7D7C', flexDirection: 'column', alignItems: 'stretch', gap: '4px' } }, [
      el('div', { className: 'item-row-title', text: `戦歴適応（出撃${owned.history.battles}戦の運用履歴で自然成長）` }),
      mkAdaptBar('火力適応', adapt.progress.dmg, `攻+${Math.round(adapt.atkPct * 100)}% 貫+${Math.round(adapt.pen * 100)}%`),
      mkAdaptBar('耐久適応', adapt.progress.tank, `HP+${Math.round(adapt.hpPct * 100)}% 防+${Math.round(adapt.defPct * 100)}%`),
      mkAdaptBar('支援適応', adapt.progress.heal, `癒+${Math.round(adapt.healPct * 100)}% 盾+${Math.round(adapt.shieldPct * 100)}%`),
      mkAdaptBar('妨害適応', adapt.progress.cc, `命+${Math.round(adapt.acc * 100)}% 速+${Math.round(adapt.spdPct * 100)}%`),
    ]));
  }

  _formatStatDiffs(beforeTotal, afterTotal) {
    const keys = [
      ['atk', '攻', false], ['hp', 'HP', false], ['def', '防', false],
      ['spd', '速', false], ['crit', '会', true], ['pen', '貫', true],
    ];
    const parts = [];
    for (const [k, lbl, isPct] of keys) {
      const d = isPct ? Math.round((afterTotal[k] - beforeTotal[k]) * 100) : Math.round(afterTotal[k] - beforeTotal[k]);
      if (d !== 0) parts.push(`${lbl}${d > 0 ? '+' : ''}${d}${isPct ? '%' : ''}`);
    }
    return parts.slice(0, 4).join(' ');
  }

  _openFormationModal(state) {
    const rows = FORMATIONS.map((f) => el('div', { className: `item-row-card ${state.party.formationId === f.id ? 'is-selected' : ''}`, style: { borderLeftColor: '#C8A86B' } }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title', text: f.name }),
        el('div', { className: 'item-row-desc', text: f.desc }),
      ]),
      el('button', {
        type: 'button', className: state.party.formationId === f.id ? 'btn-vermilion' : 'btn-brass',
        text: state.party.formationId === f.id ? '適用中' : '選択',
        on: { click: () => { soundEngine.playDrop(); this.app.store.setFormation(f.id); this.app.closeModal(); } },
      }),
    ]));
    this.app.openLowerModal('結界陣（陣形）選択', rows);
  }

  _openPresetModal(state) {
    const quickNames = ['均衡標準', '周回速攻', '覇者対抗', 'ブレイク軸', '耐久聖域'];
    const rows = state.presets.map((p, idx) => {
      const names = p.slots.map((id) => (id ? CHARACTER_MAP[id]?.name : '空')).join('・');
      const nameInput = el('input', {
        type: 'text',
        attrs: { value: p.name, maxlength: '10', placeholder: '編成名' },
        style: { width: '112px', padding: '2px 5px', background: '#0E0D0C', border: '1px solid #C8A86B', fontSize: '12px' },
        on: {
          change: () => {
            this.app.store.renamePreset(idx, nameInput.value);
            this.app.toast(`編成${idx + 1}の名前を更新`);
          },
        },
      });
      return el('div', { className: 'item-row-card', style: { flexDirection: 'column', alignItems: 'stretch', gap: '4px' } }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row-gap' }, [el('span', { className: 'micro-tag tabular', text: `${idx + 1}.` }), nameInput]),
          el('div', { className: 'row-gap' }, [
            el('button', {
              type: 'button', className: 'btn-brass', text: '現在を保存',
              on: { click: () => { soundEngine.playTap(); this.app.store.savePreset(idx, nameInput.value); this.app.toast(`「${nameInput.value}」へ保存`); this._openPresetModal(state); } },
            }),
            el('button', {
              type: 'button', className: 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 8px', fontSize: '11px' }, text: '呼出',
              on: { click: () => { soundEngine.playDrop(); this.app.store.loadPreset(idx); this.app.closeModal(); this.app.toast(`「${p.name}」を呼び出しました`); } },
            }),
          ]),
        ]),
        el('div', { className: 'item-row-desc', text: `${names} ｜ ${FORMATIONS.find((f) => f.id === p.formationId)?.name || ''}` }),
        el('div', { className: 'chip-strip' }, quickNames.map((qn) => el('button', {
          type: 'button', className: 'filter-chip', text: qn,
          on: { click: () => { nameInput.value = qn; this.app.store.renamePreset(idx, qn); } },
        }))),
      ]);
    });
    this.app.openLowerModal('編成プリセット（名前変更・保存・呼出）', rows);
  }

  _openEquipPickerModal(state, charId, slot, slotLabel) {
    const beforeCalc = computeCharacterStats(state, charId);
    const rows = [];
    if (state.roster[charId].equips[slot]) {
      rows.push(el('button', {
        type: 'button', className: 'btn-vermilion', style: { width: '100%', marginBottom: '5px' }, text: `${slotLabel}を外す`,
        on: { click: () => { soundEngine.playTap(); this.app.store.equipItem(charId, slot, null); this.app.closeModal(); } },
      }));
    }

    if (slot === 'pet') {
      for (const pid of state.inventory.pets) {
        const p = PET_MAP[pid];
        if (!p) continue;
        const owner = this.app.store.getEquippedOwner('pet', pid);
        const isSelf = owner === charId;
        const prev = state.roster[charId].equips.pet;
        state.roster[charId].equips.pet = pid;
        const afterCalc = computeCharacterStats(state, charId);
        state.roster[charId].equips.pet = prev;
        const diff = afterCalc.power - beforeCalc.power;
        const statDiff = this._formatStatDiffs(beforeCalc.total, afterCalc.total);

        rows.push(el('div', { className: `item-row-card ${isSelf ? 'is-selected' : ''}`, style: { borderLeftColor: ELEMENT_MAP[p.element].color } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              createElementIcon(p.element, 12),
              el('span', { text: p.name }),
              el('span', { className: `tabular ${diff >= 0 ? 'diff-up' : 'diff-down'}`, text: `${diff >= 0 ? '▲+' : '▼'}${diff}` }),
              owner && !isSelf ? el('span', { className: 'micro-tag', text: `(${CHARACTER_MAP[owner]?.name})` }) : null,
            ]),
            el('div', { className: 'item-row-desc', text: `${statDiff ? `[${statDiff}] ` : ''}${p.skillName}：${p.desc}` }),
          ]),
          el('button', {
            type: 'button', className: isSelf ? 'btn-brass' : 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 8px', fontSize: '11px' },
            text: isSelf ? '装着中' : '装着',
            on: { click: () => { soundEngine.playDrop(); this.app.store.equipItem(charId, 'pet', pid); this.app.closeModal(); } },
          }),
        ]));
      }
    } else {
      const list = state.inventory.equips.filter((eq) => eq.slot === slot);
      for (const eq of list) {
        const owner = this.app.store.getEquippedOwner('equip', eq.uid);
        const isSelf = owner === charId;
        const prev = state.roster[charId].equips[slot];
        state.roster[charId].equips[slot] = eq.uid;
        const afterCalc = computeCharacterStats(state, charId);
        state.roster[charId].equips[slot] = prev;
        const diff = afterCalc.power - beforeCalc.power;
        const statDiff = this._formatStatDiffs(beforeCalc.total, afterCalc.total);
        const rDef = RARITY_MAP[eq.rarity] || RARITY_MAP.common;
        const subs = (eq.subStats || []).map((sb) => {
          const d = SUBSTAT_POOL.find((x) => x.key === sb.key);
          return `${d?.label || sb.key}+${d?.isPct ? `${Math.round(sb.val * 100)}%` : sb.val}`;
        }).join(' ');

        rows.push(el('div', { className: `item-row-card ${isSelf ? 'is-selected' : ''}`, style: { borderLeftColor: rDef.color } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              el('span', { style: { color: isSelf ? '#181614' : rDef.color }, text: `[${rDef.name}]` }),
              el('span', { text: `${eq.name} +${eq.level}` }),
              el('span', { className: `tabular ${diff >= 0 ? 'diff-up' : 'diff-down'}`, text: `${diff >= 0 ? '▲+' : '▼'}${diff}` }),
              owner && !isSelf ? el('span', { className: 'micro-tag', text: `(${CHARACTER_MAP[owner]?.name})` }) : null,
            ]),
            el('div', { className: 'item-row-desc', text: `${statDiff ? `差分:${statDiff} ｜ ` : ''}${eq.uniqueId ? UNIQUE_EQUIP_MAP[eq.uniqueId].desc + ' ｜ ' : ''}${subs}` }),
          ]),
          el('button', {
            type: 'button', className: isSelf ? 'btn-brass' : 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 8px', fontSize: '11px' },
            text: isSelf ? '装着中' : '装着',
            on: { click: () => { soundEngine.playDrop(); this.app.store.equipItem(charId, slot, eq.uid); this.app.closeModal(); } },
          }),
        ]));
      }
      if (list.length === 0) rows.push(el('div', { className: 'micro-tag', text: 'この部位の所持装備がありません。' }));
    }
    this.app.openLowerModal(`${slotLabel} 選択（戦力＆能力差分）`, rows);
  }

  _openGenericAbilityModal(state, charId, slotIdx) {
    const current = state.roster[charId].genericAbilities[slotIdx];
    const rows = [];
    if (current) {
      rows.push(el('button', {
        type: 'button', className: 'btn-vermilion', style: { width: '100%', marginBottom: '5px' }, text: 'この枠を空にする',
        on: { click: () => { this.app.store.setGenericAbility(charId, slotIdx, null); this.app.closeModal(); } },
      }));
    }
    for (const ga of GENERIC_ABILITIES) {
      const unlocked = state.inventory.abilities.includes(ga.id);
      const isPicked = current === ga.id;
      rows.push(el('div', {
        className: `item-row-card ${isPicked ? 'is-selected' : ''}`,
        style: { opacity: unlocked ? '1' : '0.52', borderLeftColor: unlocked ? '#C8A86B' : '#555' },
      }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [el('span', { text: ga.name }), !unlocked ? el('span', { className: 'micro-tag', text: `解放:${ga.unlock}` }) : null]),
          el('div', { className: 'item-row-desc', text: ga.desc }),
        ]),
        unlocked
          ? el('button', {
            type: 'button', className: isPicked ? 'btn-brass' : 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 8px', fontSize: '11px' },
            text: isPicked ? '装着中' : '装着',
            on: { click: () => { soundEngine.playDrop(); this.app.store.setGenericAbility(charId, slotIdx, ga.id); this.app.closeModal(); } },
          })
          : null,
      ]));
    }
    this.app.openLowerModal(`汎用アビリティ枠${slotIdx + 1}`, rows);
  }

  _openEngraveCrestModal(state, charId, kind, slotIdx) {
    const isEng = kind === 'engrave';
    const beforeCalc = computeCharacterStats(state, charId);
    const current = isEng ? state.roster[charId].engravings[slotIdx] : state.roster[charId].crests[slotIdx];
    const list = isEng ? state.inventory.engravings : state.inventory.crests;
    const rows = [];
    if (current) {
      rows.push(el('button', {
        type: 'button', className: 'btn-vermilion', style: { width: '100%', marginBottom: '5px' }, text: '外す',
        on: { click: () => { if (isEng) this.app.store.setEngraving(charId, slotIdx, null); else this.app.store.setCrest(charId, slotIdx, null); this.app.closeModal(); } },
      }));
    }
    for (const item of list) {
      const owner = this.app.store.getEquippedOwner(kind, item.uid);
      const isSelf = current === item.uid;
      // 戦力＆主要ステ差分試算
      const arr = isEng ? state.roster[charId].engravings : state.roster[charId].crests;
      const prev = arr[slotIdx];
      arr[slotIdx] = item.uid;
      const afterCalc = computeCharacterStats(state, charId);
      arr[slotIdx] = prev;
      const diff = afterCalc.power - beforeCalc.power;
      const statDiff = this._formatStatDiffs(beforeCalc.total, afterCalc.total);

      const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.common;
      const subs = (item.subStats || []).map((sb) => {
        const d = SUBSTAT_POOL.find((x) => x.key === sb.key);
        return `${d?.label || sb.key}+${d?.isPct ? `${Math.round(sb.val * 100)}%` : sb.val}`;
      }).join(' ');
      rows.push(el('div', {
        className: `item-row-card ${isSelf ? 'is-selected' : ''}`,
        style: { borderLeftColor: isEng ? rDef.color : (CREST_SET_MAP[item.setId]?.color || rDef.color) },
      }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [
            el('span', { text: `[${rDef.name}] ${item.name} +${item.level}` }),
            el('span', { className: `tabular ${diff >= 0 ? 'diff-up' : 'diff-down'}`, text: `${diff >= 0 ? '▲+' : '▼'}${diff}` }),
            owner && owner !== charId ? el('span', { className: 'micro-tag', text: `(${CHARACTER_MAP[owner]?.name})` }) : null,
          ]),
          el('div', { className: 'item-row-desc', text: `${statDiff ? `差分:${statDiff} ｜ ` : ''}${subs}${!isEng ? ` ｜ ${CREST_SET_MAP[item.setId]?.set2 || ''}` : ''}` }),
        ]),
        el('button', {
          type: 'button', className: isSelf ? 'btn-brass' : 'btn-primary-seal', style: { minHeight: '26px', padding: '2px 8px', fontSize: '11px' },
          text: isSelf ? '装着中' : '装着',
          on: {
            click: () => {
              soundEngine.playDrop();
              if (isEng) this.app.store.setEngraving(charId, slotIdx, item.uid);
              else this.app.store.setCrest(charId, slotIdx, item.uid);
              this.app.closeModal();
            },
          },
        }),
      ]));
    }
    this.app.openLowerModal(isEng ? `刻印枠${slotIdx + 1} 選択` : `紋章枠${slotIdx + 1} 選択`, rows);
  }

  _openTattooModal(state, charId) {
    const current = state.roster[charId].tattooId;
    const rows = [];
    if (current) {
      rows.push(el('button', {
        type: 'button', className: 'btn-brass', style: { width: '100%', marginBottom: '5px' }, text: '刺青を解除する',
        on: { click: () => { this.app.store.setTattoo(charId, null); this.app.closeModal(); } },
      }));
    }
    for (const tat of TATTOOS) {
      const unlocked = state.inventory.tattoos.includes(tat.id);
      const isPicked = current === tat.id;
      rows.push(el('div', {
        className: `item-row-card ${isPicked ? 'is-selected' : ''}`,
        style: { opacity: unlocked ? '1' : '0.52', borderLeftColor: '#D93829' },
      }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [el('span', { text: tat.name }), !unlocked ? el('span', { className: 'micro-tag', text: `解放:${tat.unlock}` }) : null]),
          el('div', { className: 'item-row-desc', text: `恩恵:${tat.merit} ／ 代償:${tat.demerit}` }),
        ]),
        unlocked
          ? el('button', {
            type: 'button', className: isPicked ? 'btn-brass' : 'btn-vermilion', text: isPicked ? '刻印中' : '刻印',
            on: { click: () => { soundEngine.playDrop(); this.app.store.setTattoo(charId, tat.id); this.app.closeModal(); } },
          })
          : null,
      ]));
    }
    this.app.openLowerModal('刺青（禁忌特化文様）選択', rows);
  }
}
