'use strict';

import { UNIT_DEFS, UNIT_MAP } from '../data/units.js';
import { ASPECTS, SYNERGIES } from '../data/aspects.js';
import { ENEMY_LIST, getRealmInfo, getTodayMutator } from '../data/enemies.js';
import {
  RELIC_RARITIES,
  getRelicMainValue,
  getRelicSlotName,
  getRelicSet
} from '../data/relics.js';
import { CIRCUIT_DEFS, CIRCUIT_MAP } from '../data/circuits.js';
import { STAR_MAP_NODES, ACHIEVEMENTS } from '../data/guide-meta.js';
import { el, clearNode, formatNum } from '../format.js';
import { createIcon } from '../icons.js';
import { bindCustomScrollbar } from './scrollbar.js';

// =========================================================================
// 画面下半分：6タブ操作デッキ（戦術・編成・遺物・刻印・探索・記録）
// - 全リスト極細4pxスライド可能スクロールバー＆選択時スクロール完全保持
// - 375px狭画面でも広々見やすい2段ツールバー＆コンパクトスロット設計
// - 共鳴条件明記・敵図鑑詳細化・実績一括受取・編成ステータス比較完備
// =========================================================================

export const TAB_ORDER = ['tactics', 'party', 'relics', 'circuits', 'explore', 'archive'];
export const TAB_LABELS = {
  tactics: '戦術指揮',
  party: '陣形編成',
  relics: '遺物装着',
  circuits: '戦術刻印',
  explore: '探索昇華',
  archive: '記録図鑑'
};

export class DeckView {
  constructor(store, battle, gestures, sheet, notify) {
    this.store = store;
    this.battle = battle;
    this.gestures = gestures;
    this.sheet = sheet;
    this.notify = notify;

    this.activeTab = 'tactics';
    this.selectedRelicFilter = 'all';
    this.selectedUnitForRelic = this.store.state.party[0] || 'kagura';
    this.selectedUnitForCircuit = this.store.state.party[0] || 'kagura';
    this.exploreSubTab = 'realms';
    this.archiveSubTab = 'achievements';
    this.scrollMemory = {};
    this.lastFlashId = null;

    this.hostEl = document.getElementById('deck-panel-host');
    this.horizonLabel = document.getElementById('horizon-tab-label');
    this.horizonDots = document.getElementById('horizon-dots');
    this.tabBtns = Array.from(document.querySelectorAll('#deck-tab-bar .tab-btn'));

    for (const btn of this.tabBtns) {
      const key = btn.dataset.tab;
      const icoSlot = btn.querySelector('.tab-ico');
      if (icoSlot) icoSlot.appendChild(createIcon(key, 15));
      btn.addEventListener('click', () => this.switchTab(key));
    }

    this._initHorizonDots();
    this.gestures.setDropHandler((payload, zone) => this._handleDrop(payload, zone));
  }

  _initHorizonDots() {
    if (!this.horizonDots) return;
    clearNode(this.horizonDots);
    for (const key of TAB_ORDER) {
      this.horizonDots.appendChild(el('span', {
        className: `h-dot${key === this.activeTab ? ' is-active' : ''}`,
        dataset: { dotTab: key }
      }));
    }
  }

  _syncHorizonDots() {
    if (!this.horizonDots) return;
    for (const d of this.horizonDots.children) {
      d.classList.toggle('is-active', d.dataset.dotTab === this.activeTab);
    }
  }

  switchTab(tabKey, swipeDir = null) {
    if (!TAB_ORDER.includes(tabKey)) return;
    this._saveCurrentScroll();
    const prevIdx = TAB_ORDER.indexOf(this.activeTab);
    const nextIdx = TAB_ORDER.indexOf(tabKey);
    this.activeTab = tabKey;

    // 戦術タブへ戻った際は主力4体が見えるよう先頭へ
    if (tabKey === 'tactics' && prevIdx !== nextIdx) {
      this.scrollMemory.tactics = 0;
    }

    for (const btn of this.tabBtns) {
      btn.classList.toggle('is-active', btn.dataset.tab === tabKey);
    }
    if (this.horizonLabel) this.horizonLabel.textContent = TAB_LABELS[tabKey];
    this._syncHorizonDots();

    this.hostEl.classList.remove('swipe-left-enter', 'swipe-right-enter');
    void this.hostEl.offsetWidth;
    if (swipeDir === 'left' || (!swipeDir && nextIdx > prevIdx)) {
      this.hostEl.classList.add('swipe-left-enter');
    } else if (swipeDir === 'right' || (!swipeDir && nextIdx < prevIdx)) {
      this.hostEl.classList.add('swipe-right-enter');
    }
    this.render(true);
  }

  swipeStep(delta) {
    const idx = TAB_ORDER.indexOf(this.activeTab);
    const next = (idx + delta + TAB_ORDER.length) % TAB_ORDER.length;
    this.switchTab(TAB_ORDER[next], delta > 0 ? 'left' : 'right');
  }

  _getScrollKey() {
    if (this.activeTab === 'explore') return `explore_${this.exploreSubTab}`;
    if (this.activeTab === 'archive') return `archive_${this.archiveSubTab}`;
    return this.activeTab;
  }

  _saveCurrentScroll() {
    const inner = this.hostEl.querySelector('.scroll-inner');
    if (inner) {
      this.scrollMemory[this._getScrollKey()] = inner.scrollTop;
    }
  }

  _restoreCurrentScroll() {
    const host = this.hostEl.querySelector('.scroll-host');
    const inner = this.hostEl.querySelector('.scroll-inner');
    if (!inner || !host) return;
    const saved = this.scrollMemory[this._getScrollKey()] || 0;
    inner.scrollTop = saved;
    const sb = bindCustomScrollbar(host);
    if (sb) {
      requestAnimationFrame(() => {
        inner.scrollTop = saved;
        sb.sync();
      });
    }
  }

  _makeScrollHost(innerContent) {
    const inner = el('div', { className: 'scroll-inner' }, innerContent);
    const track = el('div', { className: 'custom-scrollbar' }, el('div', { className: 'custom-scrollbar-thumb' }));
    return el('div', { className: 'scroll-host' }, inner, track);
  }

  _flash(id) {
    this.lastFlashId = id;
    window.setTimeout(() => {
      if (this.lastFlashId === id) this.lastFlashId = null;
    }, 360);
  }

  render(keepScroll = true) {
    if (keepScroll) this._saveCurrentScroll();
    clearNode(this.hostEl);

    if (this.horizonLabel) this.horizonLabel.textContent = TAB_LABELS[this.activeTab];
    this._syncHorizonDots();

    let panel;
    switch (this.activeTab) {
      case 'tactics': panel = this._renderTactics(); break;
      case 'party': panel = this._renderParty(); break;
      case 'relics': panel = this._renderRelics(); break;
      case 'circuits': panel = this._renderCircuits(); break;
      case 'explore': panel = this._renderExplore(); break;
      case 'archive': panel = this._renderArchive(); break;
      default: panel = this._renderTactics();
    }
    this.hostEl.appendChild(panel);
    this._restoreCurrentScroll();
  }

  // ---------------- 1. 戦術タブ ----------------
  _renderTactics() {
    const st = this.store.state;
    const mut = getTodayMutator();
    const syn = this.store.getActiveSynergyInfo();

    const mutBanner = el('div', {
      className: 'hint-strip',
      text: `本日の法則【${mut.name}】${mut.desc}`
    });

    const presetRow = el('div', { className: 'preset-row' });
    for (let i = 0; i < 3; i++) {
      const has = Boolean(st.presets[i]);
      presetRow.appendChild(el('button', {
        type: 'button',
        className: `mini-btn${has ? ' btn-gold' : ''}`,
        text: has ? `構成${i + 1}呼出` : `構成${i + 1}保存`,
        on: {
          click: () => {
            if (has) {
              this.store.loadPreset(i);
              this.battle.rebuildPartyInBattle();
              this.notify(`戦術構成${i + 1}を呼び出しました`);
            } else {
              this.store.savePreset(i);
              this.notify(`現在の編成を戦術構成${i + 1}へ保存しました`);
            }
          }
        }
      }));
    }
    presetRow.appendChild(el('button', {
      type: 'button',
      className: 'mini-btn',
      text: '構成管理',
      on: { click: () => this.sheet.openPresetManager(() => this.render(true)) }
    }));

    const grid = el('div', { className: 'tactics-grid' });
    st.party.forEach((uid, slotIdx) => {
      if (!uid || !UNIT_MAP[uid]) {
        grid.appendChild(el('div', { className: 'tactic-card' },
          el('div', { className: 'tc-name', text: `空枠(${slotIdx < 2 ? '前衛' : '後衛'})` }),
          el('div', { className: 'tc-sub', text: '編成タブで配置' })
        ));
        return;
      }
      const def = UNIT_MAP[uid];
      const u = st.units[uid];
      const stats = this.store.computeUnitStats(uid, slotIdx);
      const cost = this.store.getUnitLevelCost(uid);
      const canLv = st.resources.crystal >= cost;
      const flashCls = this.lastFlashId === `u_${uid}` ? ' just-updated' : '';

      grid.appendChild(el(
        'div',
        { className: `tactic-card ${ASPECTS[def.aspect].cssClass}${flashCls}` },
        el('div', { className: 'tc-head' },
          el('span', { className: 'tc-name', text: `${def.name} ★${u.stars}` }),
          el('span', { className: 'tc-lv', text: `Lv.${u.lv}` })
        ),
        el('div', {
          className: 'tc-sub',
          text: `${slotIdx < 2 ? '前衛' : '後衛'}・${ASPECTS[def.aspect].name} 戦力${formatNum(stats.power)}`
        }),
        el('div', {
          className: 'tc-sub',
          text: `攻${formatNum(stats.atk)} 守${formatNum(stats.def)} 速${stats.spd}`
        }),
        el('div', { className: 'tc-actions' },
          el('button', {
            type: 'button',
            className: `mini-btn${canLv ? ' btn-gold' : ''}`,
            text: `${formatNum(cost)}晶`,
            ariaLabel: `${def.name}を強化`,
            on: {
              click: () => {
                const n = this.store.levelUpUnit(uid, 1);
                if (n > 0) {
                  this._flash(`u_${uid}`);
                  this.battle.syncStatsOnly();
                  this.notify(`${def.name}をLv.${st.units[uid].lv}へ強化しました`);
                } else {
                  this.notify('霊晶が不足しています');
                }
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'mini-btn',
            text: '+5',
            on: {
              click: () => {
                const n = this.store.levelUpUnit(uid, 5);
                if (n > 0) {
                  this._flash(`u_${uid}`);
                  this.battle.syncStatsOnly();
                  this.notify(`${def.name}を+${n}強化しました`);
                } else {
                  this.notify('霊晶が不足しています');
                }
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'mini-btn',
            text: '詳細',
            on: { click: () => this.sheet.openUnitDetail(uid) }
          })
        )
      ));
    });

    const synList = el('div', { className: 'roster-list' });
    if (syn.active.length === 0) {
      synList.appendChild(el('div', { className: 'list-card' },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-name', text: '発動中の共鳴なし' }),
          el('div', { className: 'card-desc', text: '編成で位相を組み合わせると共鳴が発動します' })
        )
      ));
    } else {
      for (const s of syn.active) {
        synList.appendChild(el('div', { className: 'list-card is-in-party' },
          el('div', { className: 'card-main' },
            el('div', { className: 'card-title-row' },
              el('span', { className: 'card-name', text: s.name }),
              el('span', { className: 'card-tag tag-cond', text: s.cond }),
              el('span', { className: 'card-tag', text: '発動中' })
            ),
            el('div', { className: 'card-desc', text: s.summary })
          )
        ));
      }
    }

    const content = el('div', { className: 'roster-list' }, grid, synList);
    return el('div', { className: 'panel-root' }, mutBanner, presetRow, this._makeScrollHost(content));
  }

  // ---------------- 2. 編成タブ ----------------
  _renderParty() {
    const st = this.store.state;
    const hint = el('div', {
      className: 'hint-strip',
      text: '右端グリップを前衛・後衛枠へドラッグ配置（枠同士の入替可）'
    });

    const board = el('div', { className: 'formation-board' });
    for (let i = 0; i < 4; i++) {
      const uid = st.party[i];
      const def = uid ? UNIT_MAP[uid] : null;
      const isFront = i < 2;
      const flashCls = this.lastFlashId === `slot_${i}` ? ' just-updated' : '';
      const slotBtn = el('button', {
        type: 'button',
        className: `form-slot ${isFront ? 'slot-front' : 'slot-back'}${def ? ' has-unit ' + ASPECTS[def.aspect].cssClass : ''}${flashCls}`,
        dataset: { dropKind: 'party-unit', slotIndex: String(i), noSwipe: 'true' },
        on: {
          click: () => {
            if (uid) this.sheet.openUnitDetail(uid);
          }
        }
      },
      el('span', { className: 'slot-role-tag', text: isFront ? `前衛${i + 1}` : `後衛${i - 1}` }),
      el('span', { className: 'slot-unit-name', text: def ? def.name : '空き枠' }),
      el('span', { className: 'slot-unit-meta', text: def ? `${ASPECTS[def.aspect].name} Lv.${st.units[uid].lv}` : 'ドロップ可' })
      );

      if (def) {
        this.gestures.makeDraggable(slotBtn, {
          kind: 'party-unit',
          unitId: uid,
          fromSlot: i,
          label: `${def.name} (移動)`
        }, { immediate: true });
      }
      board.appendChild(slotBtn);
    }

    const list = el('div', { className: 'roster-list' });
    for (const def of UNIT_DEFS) {
      const u = st.units[def.id];
      const partyIdx = st.party.indexOf(def.id);
      const inParty = partyIdx >= 0;
      const stats = this.store.computeUnitStats(def.id, inParty ? partyIdx : -1);

      const controls = el('div', { className: 'card-controls' });
      if (!u.unlocked) {
        const canUnlock = st.resources.dust >= def.unlockCost;
        controls.appendChild(el('button', {
          type: 'button',
          className: `mini-btn${canUnlock ? ' btn-gold' : ''}`,
          text: `契約 ${def.unlockCost}屑`,
          on: {
            click: () => {
              if (this.store.unlockUnit(def.id)) {
                this.notify(`${def.name}と契約を結びました！`);
              } else {
                this.notify(`星屑が${def.unlockCost}必要です`);
              }
            }
          }
        }));
      } else {
        controls.appendChild(el('button', {
          type: 'button',
          className: 'mini-btn',
          text: '詳細',
          on: { click: () => this.sheet.openUnitDetail(def.id) }
        }));
        controls.appendChild(el('button', {
          type: 'button',
          className: `mini-btn${inParty ? ' is-active' : ''}`,
          text: inParty ? (partyIdx < 2 ? '前衛中' : '後衛中') : '出撃',
          on: {
            click: () => {
              if (inParty) {
                if (this.store.assignPartySlot(partyIdx, null)) {
                  this.battle.rebuildPartyInBattle();
                  this.notify(`${def.name}を控えへ戻しました`);
                } else {
                  this.notify('最低1名は出撃が必要です');
                }
              } else {
                const empty = st.party.indexOf(null);
                const targetSlot = empty >= 0 ? empty : (def.prefPos === 'front' ? 0 : 2);
                this._flash(`slot_${targetSlot}`);
                this.store.assignPartySlot(targetSlot, def.id);
                this.battle.rebuildPartyInBattle();
                this.notify(`${def.name}を${targetSlot < 2 ? '前衛' : '後衛'}へ配置しました`);
              }
            }
          }
        }));
        const grip = el('span', {
          className: 'drag-grip',
          ariaLabel: `${def.name}をドラッグ`,
          dataset: { noSwipe: 'true' }
        }, createIcon('grip', 13));
        this.gestures.makeDraggable(grip, {
          kind: 'party-unit',
          unitId: def.id,
          fromSlot: partyIdx,
          label: `${def.name} (${ASPECTS[def.aspect].name})`
        }, { immediate: true });
        controls.appendChild(grip);
      }

      const card = el(
        'div',
        { className: `list-card ${ASPECTS[def.aspect].cssClass}${inParty ? ' is-in-party' : ''}` },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-title-row' },
            el('span', { className: 'card-name', text: def.name }),
            el('span', { className: `card-tag ${ASPECTS[def.aspect].cssClass}`, text: ASPECTS[def.aspect].name }),
            el('span', { className: 'card-tag', text: def.role }),
            u.unlocked ? el('span', { className: 'card-tag', text: `Lv.${u.lv} ★${u.stars}` }) : el('span', { className: 'card-tag', text: '未契約' })
          ),
          el('div', {
            className: 'card-desc',
            text: u.unlocked
              ? `攻${formatNum(stats.atk)} 守${formatNum(stats.def)} 速${stats.spd} ｜ ${def.passive}`
              : `${def.skillName} / ${def.passive}`
          })
        ),
        controls
      );

      if (u.unlocked) {
        this.gestures.makeDraggable(card, {
          kind: 'party-unit',
          unitId: def.id,
          fromSlot: partyIdx,
          label: `${def.name} (${ASPECTS[def.aspect].name})`
        }, { immediate: false });
      }
      list.appendChild(card);
    }

    return el('div', { className: 'panel-root' }, hint, board, this._makeScrollHost(list));
  }

  // ---------------- 3. 遺物タブ（2段ツールバーで狭画面でも快適操作） ----------------
  _renderRelics() {
    const st = this.store.state;
    const activeParty = st.party.filter(Boolean);
    if (!activeParty.includes(this.selectedUnitForRelic)) {
      this.selectedUnitForRelic = activeParty[0] || 'kagura';
    }

    const dropStrip = el('div', { className: 'unit-drop-strip' });
    for (const uid of activeParty) {
      const def = UNIT_MAP[uid];
      const eqCount = this.store.getUnitRelics(uid).length;
      const flashCls = this.lastFlashId === `rel_${uid}` ? ' just-updated' : '';
      dropStrip.appendChild(el('button', {
        type: 'button',
        className: `unit-drop-chip${this.selectedUnitForRelic === uid ? ' is-active' : ''}${flashCls}`,
        dataset: { dropKind: 'relic-item', unitId: uid, noSwipe: 'true' },
        on: {
          click: () => {
            this.selectedUnitForRelic = uid;
            this.render(true);
          }
        }
      },
      el('span', { className: 'udc-name', text: def.name }),
      el('span', { className: 'udc-sub', text: `遺物 ${eqCount}/3` })
      ));
    }

    const filters = [['all', '全て'], ['weapon', '武装'], ['charm', '護符'], ['core', '中核']];
    const filterRow = el('div', { className: 'preset-row' });
    for (const [k, label] of filters) {
      filterRow.appendChild(el('button', {
        type: 'button',
        className: `mini-btn${this.selectedRelicFilter === k ? ' is-active' : ''}`,
        text: label,
        on: {
          click: () => {
            this.selectedRelicFilter = k;
            this.render(true);
          }
        }
      }));
    }

    const actionRow = el('div', { className: 'preset-row' },
      el('button', {
        type: 'button',
        className: 'mini-btn btn-gold',
        text: '遺物精製 (75屑)',
        on: {
          click: () => {
            const forged = this.store.forgeRelic();
            if (forged) this.notify(`遺物「${forged.name}」を精製しました！`);
            else this.notify('星屑不足または所持上限です');
          }
        }
      }),
      el('button', {
        type: 'button',
        className: 'mini-btn btn-danger',
        text: '蒼以下一括分解',
        on: {
          click: () => {
            const res = this.store.bulkDismantleRelics(2);
            if (res.count > 0) this.notify(`${res.count}個を分解し星屑+${formatNum(res.dust)}獲得`);
            else this.notify('分解対象がありません（保護・装備中は除外）');
          }
        }
      })
    );
    const toolbar = el('div', { className: 'panel-toolbar-2row' }, filterRow, actionRow);

    const list = el('div', { className: 'roster-list' });
    const filtered = st.relics
      .filter((r) => this.selectedRelicFilter === 'all' || r.slot === this.selectedRelicFilter)
      .slice()
      .sort((a, b) => (b.equippedBy === this.selectedUnitForRelic ? 1 : 0) - (a.equippedBy === this.selectedUnitForRelic ? 1 : 0) || b.tier - a.tier || b.lv - a.lv);

    if (filtered.length === 0) {
      list.appendChild(el('div', { className: 'list-card' },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-name', text: '該当する遺物がありません' }),
          el('div', { className: 'card-desc', text: '戦闘ドロップまたは遺物精製で入手できます' })
        )
      ));
    }

    for (const r of filtered) {
      const rar = RELIC_RARITIES[r.tier - 1] || RELIC_RARITIES[0];
      const setObj = getRelicSet(r.setId);
      const eqName = r.equippedBy ? UNIT_MAP[r.equippedBy]?.name : null;
      const isOnSelected = r.equippedBy === this.selectedUnitForRelic;
      const mainLabel = r.mainStat === 'atk' ? '攻撃' : r.mainStat === 'hp' ? 'HP' : '防御';
      const subText = r.subs.map((s) => `${s.label}+${s.val}`).join(' / ');

      const grip = el('span', {
        className: 'drag-grip',
        ariaLabel: `${r.name}を仲間へドラッグ装着`,
        dataset: { noSwipe: 'true' }
      }, createIcon('grip', 13));
      this.gestures.makeDraggable(grip, {
        kind: 'relic-item',
        relicId: r.id,
        label: `${r.name} → 装着`
      }, { immediate: true });

      const card = el(
        'div',
        { className: `list-card rar-${r.tier}${isOnSelected ? ' is-equipped' : ''}` },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-title-row' },
            el('span', { className: 'card-name', text: `${r.name} +${r.lv}` }),
            el('span', { className: 'card-tag', text: `${rar.name}/${getRelicSlotName(r.slot)}` }),
            el('span', { className: 'card-tag', text: setObj.name }),
            eqName ? el('span', { className: 'card-tag', text: `${eqName}装備` }) : null
          ),
          el('div', { className: 'card-desc', text: `${mainLabel}+${formatNum(getRelicMainValue(r))} ｜ ${subText}` })
        ),
        el('div', { className: 'card-controls' },
          el('button', {
            type: 'button',
            className: `mini-btn${isOnSelected ? ' is-active' : ''}`,
            text: isOnSelected ? '外す' : '装着',
            on: {
              click: () => {
                if (isOnSelected) {
                  this.store.unequipRelic(r.id);
                  this.battle.syncStatsOnly();
                  this.notify(`${r.name}を外しました`);
                } else {
                  this._flash(`rel_${this.selectedUnitForRelic}`);
                  this.store.equipRelic(r.id, this.selectedUnitForRelic);
                  this.battle.syncStatsOnly();
                  this.notify(`${UNIT_MAP[this.selectedUnitForRelic].name}へ${r.name}を装着しました`);
                }
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'mini-btn',
            text: '強化',
            on: { click: () => this.sheet.openRelicDetail(r.id) }
          }),
          grip
        )
      );
      this.gestures.makeDraggable(card, {
        kind: 'relic-item',
        relicId: r.id,
        label: `${r.name} → 装着`
      }, { immediate: false });
      list.appendChild(card);
    }

    return el('div', { className: 'panel-root' }, dropStrip, toolbar, this._makeScrollHost(list));
  }

  // ---------------- 4. 刻印タブ（上段圧縮で一覧表示面積を約2倍に拡大） ----------------
  _renderCircuits() {
    const st = this.store.state;
    const activeParty = st.party.filter(Boolean);
    if (!activeParty.includes(this.selectedUnitForCircuit)) {
      this.selectedUnitForCircuit = activeParty[0] || 'kagura';
    }
    const selUnit = st.units[this.selectedUnitForCircuit];
    const selDef = UNIT_MAP[this.selectedUnitForCircuit];

    const unitBar = el('div', { className: 'unit-drop-strip' });
    for (const uid of activeParty) {
      const def = UNIT_MAP[uid];
      const filled = st.units[uid].circuits.filter(Boolean).length;
      unitBar.appendChild(el('button', {
        type: 'button',
        className: `unit-drop-chip${this.selectedUnitForCircuit === uid ? ' is-active' : ''}`,
        on: {
          click: () => {
            this.selectedUnitForCircuit = uid;
            this.render(true);
          }
        }
      },
      el('span', { className: 'udc-name', text: def.name }),
      el('span', { className: 'udc-sub', text: `刻印 ${filled}/3` })
      ));
    }

    const slotRow = el('div', { className: 'circuit-slots-row' });
    for (let i = 0; i < 3; i++) {
      const cid = selUnit.circuits[i];
      const cDef = cid ? CIRCUIT_MAP[cid] : null;
      const flashCls = this.lastFlashId === `cir_${i}` ? ' just-updated' : '';
      slotRow.appendChild(el('button', {
        type: 'button',
        className: `circuit-slot-box${cDef ? ' is-filled' : ''}${flashCls}`,
        dataset: { dropKind: 'circuit-chip', slotIndex: String(i), noSwipe: 'true' },
        on: {
          click: () => {
            if (cid) {
              this.store.equipCircuit(this.selectedUnitForCircuit, i, null);
              this.battle.syncStatsOnly();
              this.notify(`${selDef.name}の回路${i + 1}を解除しました`);
            }
          }
        }
      },
      el('span', { className: 'slot-unit-name', text: cDef ? cDef.name : `回路${i + 1} 空` }),
      el('span', { className: 'slot-unit-meta', text: cDef ? 'タップ解除' : 'ドロップ装着' })
      ));
    }

    const toolbar = el('div', { className: 'panel-toolbar' },
      el('span', { className: 'card-desc', text: `${selDef.name}の回路（グリップを枠へドロップ）` }),
      el('button', {
        type: 'button',
        className: 'mini-btn btn-gold',
        text: '刻印生成 60屑',
        on: {
          click: () => {
            const got = this.store.craftCircuit();
            if (got) this.notify(`戦術回路「${got.name}」を獲得しました！`);
            else this.notify('星屑が60必要です');
          }
        }
      })
    );

    const list = el('div', { className: 'roster-list' });
    for (const c of CIRCUIT_DEFS) {
      const owned = st.circuitBag[c.id] || 0;
      const avail = this.store.getAvailableCircuitCount(c.id);
      const isEquippedHere = selUnit.circuits.includes(c.id);

      const controls = el('div', { className: 'card-controls' });
      if (owned > 0) {
        controls.appendChild(el('button', {
          type: 'button',
          className: `mini-btn${isEquippedHere ? ' is-active' : ''}`,
          text: isEquippedHere ? '装着中' : (avail > 0 ? '装着' : '使用中'),
          on: {
            click: () => {
              if (isEquippedHere) {
                const idx = selUnit.circuits.indexOf(c.id);
                this.store.equipCircuit(this.selectedUnitForCircuit, idx, null);
                this.battle.syncStatsOnly();
                this.notify(`${c.name}を外しました`);
              } else if (avail > 0) {
                const empty = selUnit.circuits.indexOf(null);
                const slot = empty >= 0 ? empty : 2;
                this._flash(`cir_${slot}`);
                this.store.equipCircuit(this.selectedUnitForCircuit, slot, c.id);
                this.battle.syncStatsOnly();
                this.notify(`${selDef.name}の回路${slot + 1}へ${c.name}を装着しました`);
              } else {
                this.notify('他の仲間が装着中です');
              }
            }
          }
        }));
        if (avail > 0) {
          const grip = el('span', {
            className: 'drag-grip',
            ariaLabel: `${c.name}をスロットへドラッグ`,
            dataset: { noSwipe: 'true' }
          }, createIcon('grip', 13));
          this.gestures.makeDraggable(grip, {
            kind: 'circuit-chip',
            circuitId: c.id,
            label: `${c.name} → 回路`
          }, { immediate: true });
          controls.appendChild(grip);
        }
      } else {
        controls.appendChild(el('span', { className: 'card-tag', text: '未所持' }));
      }

      const card = el(
        'div',
        { className: `list-card ${ASPECTS[c.aspect].cssClass}${isEquippedHere ? ' is-equipped' : ''}` },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-title-row' },
            el('span', { className: 'card-name', text: c.name }),
            el('span', { className: 'card-tag', text: c.tag }),
            el('span', { className: 'card-tag', text: `残${avail}/${owned}` })
          ),
          el('div', { className: 'card-desc', text: c.desc })
        ),
        controls
      );
      if (avail > 0) {
        this.gestures.makeDraggable(card, {
          kind: 'circuit-chip',
          circuitId: c.id,
          label: `${c.name} → 回路`
        }, { immediate: false });
      }
      list.appendChild(card);
    }

    return el('div', { className: 'panel-root' }, unitBar, slotRow, toolbar, this._makeScrollHost(list));
  }

  // ---------------- 5. 探索・昇華・星図盤タブ ----------------
  _renderExplore() {
    const st = this.store.state;
    const ascGain = this.store.getAscensionGain();

    const subBar = el('div', { className: 'panel-toolbar' },
      el('div', { className: 'pill-group' },
        el('button', {
          type: 'button',
          className: `mini-btn${this.exploreSubTab === 'realms' ? ' is-active' : ''}`,
          text: '境界領域',
          on: { click: () => { this.exploreSubTab = 'realms'; this.render(false); } }
        }),
        el('button', {
          type: 'button',
          className: `mini-btn${this.exploreSubTab === 'starmap' ? ' is-active' : ''}`,
          text: `星図盤(${formatNum(st.resources.core)}核)`,
          on: { click: () => { this.exploreSubTab = 'starmap'; this.render(false); } }
        })
      ),
      el('button', {
        type: 'button',
        className: `mini-btn${ascGain > 0 ? ' btn-gold' : ''}`,
        text: ascGain > 0 ? `昇華 +${ascGain}核` : '昇華(第3層〜)',
        on: {
          click: () => {
            if (ascGain <= 0) {
              this.notify('第3層に到達すると位相昇華が解放されます');
              return;
            }
            this.sheet.openAscensionConfirm(ascGain, () => {
              const g = this.store.performAscension();
              if (g > 0) {
                this.battle.initWave(true);
                this.notify(`位相昇華完了！ 異核+${g}を獲得しました`);
              }
            });
          }
        }
      })
    );

    const list = el('div', { className: 'roster-list' });
    if (this.exploreSubTab === 'realms') {
      const showMax = Math.max(6, st.maxLayer + 1);
      for (let layer = 1; layer <= showMax; layer++) {
        const realm = getRealmInfo(layer);
        const unlocked = layer <= st.maxLayer;
        const isCurrent = layer === st.realmLayer;
        list.appendChild(el(
          'div',
          { className: `realm-card${isCurrent ? ' is-current' : ''}${!unlocked ? ' is-locked' : ''}` },
          el('div', { className: 'realm-head' },
            el('span', { className: 'realm-title', text: `第${layer}層 ${realm.name}` }),
            unlocked
              ? el('button', {
                type: 'button',
                className: `mini-btn${isCurrent ? ' is-active' : ''}`,
                text: isCurrent ? '探索中' : '移動',
                on: {
                  click: () => {
                    if (this.store.selectRealm(layer)) {
                      this.battle.initWave(true);
                      this.notify(`第${layer}層「${realm.name}」へ移動しました`);
                    }
                  }
                }
              })
              : el('span', { className: 'card-tag', text: `第${layer - 1}層突破` })
          ),
          el('div', { className: 'realm-meta', text: `${realm.theme} ｜ 報酬x${realm.crystalMul} ｜ ${realm.desc}` })
        ));
      }
    } else {
      for (const node of STAR_MAP_NODES) {
        const cur = st.starMap[node.id] || 0;
        const isMax = cur >= node.maxLv;
        const cost = this.store.getStarNodeCost(node.id);
        const can = !isMax && st.resources.core >= cost;
        list.appendChild(el(
          'div',
          { className: `list-card${cur > 0 ? ' is-in-party' : ''}` },
          el('div', { className: 'card-main' },
            el('div', { className: 'card-title-row' },
              el('span', { className: 'card-name', text: node.name }),
              el('span', { className: 'card-tag', text: `Lv.${cur}/${node.maxLv}` })
            ),
            el('div', { className: 'card-desc', text: node.desc })
          ),
          el('div', { className: 'card-controls' },
            el('button', {
              type: 'button',
              className: `mini-btn${can ? ' btn-gold' : ''}`,
              text: isMax ? '最大' : `${cost}核`,
              on: {
                click: () => {
                  if (this.store.upgradeStarNode(node.id)) {
                    this.battle.syncStatsOnly();
                    this.notify(`星図「${node.name}」を強化しました`);
                  } else if (!isMax) {
                    this.notify(`異核が${cost}必要です`);
                  }
                }
              }
            })
          )
        ));
      }
    }

    return el('div', { className: 'panel-root' }, subBar, this._makeScrollHost(list));
  }

  // ---------------- 6. 記録（実績一括受取・共鳴条件明記・敵図鑑詳細・戦績） ----------------
  _renderArchive() {
    const st = this.store.state;
    const claimable = this.store.getClaimableAchievementCount();

    const subBar = el('div', { className: 'panel-toolbar' },
      el('div', { className: 'pill-group' },
        el('button', {
          type: 'button',
          className: `mini-btn${this.archiveSubTab === 'achievements' ? ' is-active' : ''}`,
          text: claimable > 0 ? `実績(${claimable})` : '実績',
          on: { click: () => { this.archiveSubTab = 'achievements'; this.render(false); } }
        }),
        el('button', {
          type: 'button',
          className: `mini-btn${this.archiveSubTab === 'synergies' ? ' is-active' : ''}`,
          text: '共鳴表',
          on: { click: () => { this.archiveSubTab = 'synergies'; this.render(false); } }
        }),
        el('button', {
          type: 'button',
          className: `mini-btn${this.archiveSubTab === 'enemies' ? ' is-active' : ''}`,
          text: `敵図鑑(${st.discoveredEnemies.length}/${ENEMY_LIST.length})`,
          on: { click: () => { this.archiveSubTab = 'enemies'; this.render(false); } }
        }),
        el('button', {
          type: 'button',
          className: `mini-btn${this.archiveSubTab === 'stats' ? ' is-active' : ''}`,
          text: '戦績',
          on: { click: () => { this.archiveSubTab = 'stats'; this.render(false); } }
        })
      ),
      this.archiveSubTab === 'achievements' && claimable > 0
        ? el('button', {
          type: 'button',
          className: 'mini-btn btn-gold',
          text: `一括受取(${claimable})`,
          on: {
            click: () => {
              const res = this.store.claimAllAchievements();
              if (res.count > 0) this.notify(`実績${res.count}件の報酬を一括獲得しました！`);
            }
          }
        })
        : null
    );

    const list = el('div', { className: 'roster-list' });
    if (this.archiveSubTab === 'achievements') {
      for (const a of ACHIEVEMENTS) {
        const claimed = st.achievementsClaimed.includes(a.id);
        const ready = !claimed && a.check(st);
        const rewardStr = [
          a.reward.crystal ? `${formatNum(a.reward.crystal)}晶` : null,
          a.reward.dust ? `${formatNum(a.reward.dust)}屑` : null,
          a.reward.core ? `${formatNum(a.reward.core)}核` : null
        ].filter(Boolean).join(' ');

        list.appendChild(el(
          'div',
          { className: `list-card${ready ? ' is-selected' : claimed ? ' is-in-party' : ''}` },
          el('div', { className: 'card-main' },
            el('div', { className: 'card-title-row' },
              el('span', { className: 'card-name', text: a.name }),
              el('span', { className: 'card-tag tag-cond', text: rewardStr })
            ),
            el('div', { className: 'card-desc', text: a.desc })
          ),
          el('div', { className: 'card-controls' },
            ready
              ? el('button', {
                type: 'button',
                className: 'mini-btn btn-gold',
                text: '受取',
                on: {
                  click: () => {
                    if (this.store.claimAchievement(a.id)) {
                      this.notify(`実績「${a.name}」の報酬を獲得しました！`);
                    }
                  }
                }
              })
              : el('span', { className: 'card-tag', text: claimed ? '受取済' : '進行中' })
          )
        ));
      }
    } else if (this.archiveSubTab === 'synergies') {
      const activeIds = new Set(this.store.getActiveSynergyInfo().active.map((x) => x.id));
      for (const s of SYNERGIES) {
        const on = activeIds.has(s.id);
        list.appendChild(el(
          'div',
          { className: `list-card${on ? ' is-in-party' : ''}` },
          el('div', { className: 'card-main' },
            el('div', { className: 'card-title-row' },
              el('span', { className: 'card-name', text: s.name }),
              el('span', { className: 'card-tag tag-cond', text: `条件:${s.cond}` }),
              el('span', { className: 'card-tag', text: on ? '発動中' : '未発動' })
            ),
            el('div', { className: 'card-desc', text: s.summary })
          )
        ));
      }
    } else if (this.archiveSubTab === 'enemies') {
      for (const e of ENEMY_LIST) {
        const seen = st.discoveredEnemies.includes(e.id);
        const kills = st.enemyKills?.[e.id] || 0;
        list.appendChild(el(
          'div',
          { className: `list-card ${ASPECTS[e.aspect].cssClass}` },
          el('div', { className: 'card-main' },
            el('div', { className: 'card-title-row' },
              el('span', { className: 'card-name', text: seen ? e.name : '未確認の敵性体' }),
              el('span', { className: `card-tag ${ASPECTS[e.aspect].cssClass}`, text: ASPECTS[e.aspect].name }),
              el('span', { className: 'card-tag', text: `第${e.layer}層` }),
              e.isBoss ? el('span', { className: 'card-tag tag-cond', text: '領域主' }) : null,
              seen ? el('span', { className: 'card-tag', text: `討伐${formatNum(kills)}` }) : null
            ),
            el('div', {
              className: 'card-desc',
              text: seen
                ? `HP${e.hp} 攻${e.atk} 守${e.def} 速${e.spd} ｜ 技:${e.skill}${e.ult ? ` / 奥義:${e.ult}` : ''}`
                : `第${e.layer}層へ到達し交戦すると詳細が記録されます`
            }),
            seen ? el('div', { className: 'card-desc', text: e.trait }) : null
          )
        ));
      }
    } else {
      const unlockedUnits = Object.values(st.units).filter((u) => u.unlocked).length;
      const rows = [
        ['最高到達層', `第${st.maxLayer}層`],
        ['累計撃破数', formatNum(st.stats.kills)],
        ['領域主撃破数', formatNum(st.stats.bossKills)],
        ['累計奥義発動', formatNum(st.stats.ults)],
        ['累計総ダメージ', formatNum(st.stats.totalDamage)],
        ['解放仲間数', `${unlockedUnits}/${UNIT_DEFS.length}`],
        ['受取済実績', `${st.achievementsClaimed.length}/${ACHIEVEMENTS.length}`],
        ['未受取実績', `${claimable}件`]
      ];
      const box = el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: '探索の記録' }),
        el('div', { className: 'stat-grid-2' },
          ...rows.map(([k, v]) => el('div', { className: 'stat-kv' },
            el('span', { className: 'stat-k', text: k }),
            el('span', { className: 'stat-v', text: v })
          ))
        )
      );
      list.appendChild(box);
    }

    return el('div', { className: 'panel-root' }, subBar, this._makeScrollHost(list));
  }

  // ---------------- ドラッグ＆ドロップ確定処理 ----------------
  _handleDrop(payload, zone) {
    if (payload.kind === 'party-unit') {
      const targetSlot = Number(zone.dataset.slotIndex);
      if (Number.isInteger(targetSlot) && this.store.assignPartySlot(targetSlot, payload.unitId)) {
        this._flash(`slot_${targetSlot}`);
        this.battle.rebuildPartyInBattle();
        const def = UNIT_MAP[payload.unitId];
        this.notify(`${def.name}を${targetSlot < 2 ? '前衛' : '後衛'}スロットへ配置しました`);
      }
    } else if (payload.kind === 'relic-item') {
      const unitId = zone.dataset.unitId;
      if (unitId && this.store.equipRelic(payload.relicId, unitId)) {
        this.selectedUnitForRelic = unitId;
        this._flash(`rel_${unitId}`);
        this.battle.syncStatsOnly();
        this.notify(`${UNIT_MAP[unitId].name}へ遺物を装着しました`);
      }
    } else if (payload.kind === 'circuit-chip') {
      const slotIdx = Number(zone.dataset.slotIndex);
      if (Number.isInteger(slotIdx) && this.store.equipCircuit(this.selectedUnitForCircuit, slotIdx, payload.circuitId)) {
        this._flash(`cir_${slotIdx}`);
        this.battle.syncStatsOnly();
        const c = CIRCUIT_MAP[payload.circuitId];
        this.notify(`回路${slotIdx + 1}へ「${c.name}」を組み込みました`);
      }
    }
  }
}
