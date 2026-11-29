// 「召喚」タブ（7等分属性見切れゼロ・提供割合明記・3段階儀式Canvas演出・重複星屑明記・天井リセット説明・★4/★5スカウト差別化＆所持済2タップ誤操作防止）
import { clearNode, el, formatExact } from '../security/sanitize.js';
import { ELEMENTS, ELEMENT_MAP, GAME_LIMITS, RACE_MAP, ROLE_MAP } from '../config/constants.js';
import { soundEngine } from '../engine/audio.js';
import { attachHorizontalSwipe, createScrollableArea } from './gestures.js';
import { createElementIcon, createRoleIcon } from '../renderer/icons.js';

const SUMMON_TABS = [
  { id: 'gacha', label: '星晶召喚' },
  { id: 'scout', label: '確定スカウト' },
];

export class SummonTabView {
  constructor(app) {
    this.app = app;
    this.subTab = 'gacha';
    this.lastResults = null;
    this.pityResetNotice = false;
    this.confirmScoutKey = null;
    this.confirmTimer = null;
  }

  render(container) {
    clearNode(container);
    const state = this.app.store.state;

    container.appendChild(el('div', { className: 'currency-bar tabular' }, [
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '星晶' }), el('span', { className: 'currency-val', text: formatExact(state.currencies.crystal) })]),
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '契約印' }), el('span', { className: 'currency-val', text: `${state.currencies.seals}` })]),
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: 'Pt' }), el('span', { className: 'currency-val', text: `${state.currencies.summonPoints}` })]),
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '天井' }), el('span', { className: 'currency-val', text: `${state.currencies.pityCount}/${GAME_LIMITS.PITY_COUNT}` })]),
    ]));

    container.appendChild(el('div', { className: 'subtab-bar' }, SUMMON_TABS.map((t) => el('button', {
      type: 'button',
      className: `subtab-btn ${this.subTab === t.id ? 'is-active' : ''}`,
      text: t.label,
      on: { click: () => { soundEngine.playTap(); this.subTab = t.id; this.confirmScoutKey = null; this.app.renderLower(); } },
    }))));

    const surface = el('div', { className: 'swipe-surface' });
    attachHorizontalSwipe(surface, {
      onSwipeLeft: () => { if (this.subTab === 'gacha') { this.subTab = 'scout'; this.app.renderLower(); } },
      onSwipeRight: () => { if (this.subTab === 'scout') { this.subTab = 'gacha'; this.app.renderLower(); } },
    });
    container.appendChild(surface);

    if (this.subTab === 'gacha') this._renderGacha(surface, state);
    else this._renderScout(surface, state);
  }

  _renderGacha(surface, state) {
    // 7等分グリッドで見切れゼロ！
    surface.appendChild(el('div', { className: 'grid-eq-7' }, [
      el('button', {
        type: 'button',
        className: `grid-chip ${state.settings.pickupElement === 'all' ? 'is-active' : ''}`,
        text: '全属',
        on: { click: () => { soundEngine.playTap(); state.settings.pickupElement = 'all'; this.app.store.scheduleSave(); this.app.renderAll(); } },
      }),
      ...ELEMENTS.map((e) => el('button', {
        type: 'button',
        className: `grid-chip ${state.settings.pickupElement === e.id ? 'is-active' : ''}`,
        text: e.name,
        on: { click: () => { soundEngine.playTap(); state.settings.pickupElement = e.id; this.app.store.scheduleSave(); this.app.renderAll(); } },
      })),
    ]));

    surface.appendChild(el('div', { className: 'equip-slot-grid', style: { marginBottom: '4px' } }, [
      el('button', {
        type: 'button', className: 'btn-brass', style: { minHeight: '40px', flexDirection: 'column', gap: '1px' },
        disabled: state.currencies.crystal < GAME_LIMITS.SUMMON_SINGLE_COST,
        on: { click: () => this._doSummon(1) },
      }, [
        el('strong', { text: '1回召喚' }),
        el('span', { className: 'micro-tag tabular', text: `星晶 ${GAME_LIMITS.SUMMON_SINGLE_COST}` }),
      ]),
      el('button', {
        type: 'button', className: 'btn-primary-seal', style: { minHeight: '40px', flexDirection: 'column', gap: '1px' },
        disabled: state.currencies.crystal < GAME_LIMITS.SUMMON_TEN_COST,
        on: { click: () => this._doSummon(10) },
      }, [
        el('strong', { text: '10連召喚（割引）' }),
        el('span', { className: 'tabular', style: { fontSize: '10px' }, text: `星晶 ${GAME_LIMITS.SUMMON_TEN_COST}` }),
      ]),
    ]));

    const rows = [];
    if (this.lastResults) {
      if (this.pityResetNotice) {
        rows.push(el('div', {
          className: 'item-row-card',
          style: { borderLeftColor: '#F2C96B', padding: '4px 8px', marginBottom: '4px' },
        }, [
          el('span', { className: 'micro-tag tabular', style: { color: '#F2C96B' }, text: `★5契約成立により天井カウントをリセットしました（現在 ${state.currencies.pityCount}/${GAME_LIMITS.PITY_COUNT}）` }),
        ]));
      }
      rows.push(el('div', { className: 'summon-result-grid' }, this.lastResults.map((r) => el('div', {
        className: `summon-card ${r.grade === 5 ? 'is-five' : ''}`,
      }, [
        el('div', { className: 'row-between' }, [
          el('div', { className: 'row-gap' }, [createElementIcon(r.element, 12), el('strong', { text: r.name })]),
          el('span', { className: r.isNew ? 'seal-badge' : 'patina-badge', text: r.isNew ? '新規' : '魂片+1・屑+25' }),
        ]),
        el('div', { className: 'micro-tag', text: `★${r.grade} ${RACE_MAP[r.race].name}・${ROLE_MAP[r.role].name}` }),
        r.bonusPet ? el('div', { className: 'micro-tag', style: { color: '#4DD0E1' }, text: `副産物ペット:${r.bonusPet.name}` }) : null,
      ]))));
    } else {
      rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#C8A86B' } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title', text: '提供割合と召喚法則' }),
          el('div', { className: 'item-row-desc', text: '★5: 14%（優先属性選択時は★5の65%が該当属性） ／ ★4: 86% ／ 50連天井で★5確定（★5獲得時に天井リセット） ／ 重複は魂片+1＆星屑+25へ変換 ／ 12%で未所持ペット発見。' }),
        ]),
      ]));
    }

    const { shell } = createScrollableArea('summon_results', rows);
    surface.appendChild(shell);
  }

  _doSummon(count) {
    const res = this.app.store.performSummon(count);
    if (!res.ok) { this.app.toast(res.msg, true); return; }
    this.lastResults = res.results;
    const hasFive = res.results.some((r) => r.grade === 5);
    this.pityResetNotice = hasFive;
    soundEngine.playSummon(hasFive);
    this.app.renderer.triggerSummonRitual(res.results);
    this.app.checkMilestoneToast();
    this.app.renderAll();
  }

  _renderScout(surface, state) {
    surface.appendChild(el('div', { className: 'micro-tag', style: { marginBottom: '4px', flex: '0 0 auto' }, text: '★4＝契約印8/Pt20 ｜ ★5＝契約印12/Pt35（所持済キャラは2回押しで確認）' }));
    const sorted = this.app.store.getSortedRosterDefs(false);
    const rows = sorted.map((c) => {
      const owned = state.roster[c.id];
      const cost = this.app.store.getScoutCost(c.id);
      const sealKey = `${c.id}_seal`;
      const ptKey = `${c.id}_pt`;

      const handleScout = (usePt, key) => {
        if (owned && this.confirmScoutKey !== key) {
          soundEngine.playTap();
          this.confirmScoutKey = key;
          if (this.confirmTimer) clearTimeout(this.confirmTimer);
          this.confirmTimer = setTimeout(() => { this.confirmScoutKey = null; this.app.renderLower(); }, 2800);
          this.app.toast(`所持済の${c.name}です。魂片+1目的でもう一度押すと確定します`);
          this.app.renderLower();
          return;
        }
        this.confirmScoutKey = null;
        const r = this.app.store.scoutCharacterDirect(c.id, usePt);
        if (r.ok) {
          soundEngine.playSummon(true);
          this.app.renderer.triggerSummonRitual([{ grade: c.grade, element: c.element, name: c.name }]);
          this.app.toast(r.isNew ? `${c.name}を確定スカウト！` : `${c.name}の魂片+1・星屑+25を獲得`);
          this.app.checkMilestoneToast();
        } else {
          this.app.toast(r.msg, true);
        }
      };

      return el('div', { className: 'item-row-card', style: { borderLeftColor: ELEMENT_MAP[c.element].color } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [
            createElementIcon(c.element, 12),
            createRoleIcon(c.role, 12),
            el('span', { text: c.name }),
            el('span', { className: 'micro-tag', text: `★${c.grade} ${RACE_MAP[c.race].name}` }),
            owned ? el('span', { className: 'patina-badge', text: `所持 魂片${owned.shards}` }) : el('span', { className: 'seal-badge', text: '未契約' }),
          ]),
          el('div', { className: 'item-row-desc', text: `固有:${c.uniquePassive.name} ｜ ${c.uniquePassive.desc}` }),
        ]),
        el('div', { className: 'item-row-actions' }, [
          el('button', {
            type: 'button',
            className: this.confirmScoutKey === sealKey ? 'btn-vermilion' : owned ? 'btn-brass' : 'btn-primary-seal',
            style: { minHeight: '28px', padding: '2px 8px', fontSize: '10.5px' },
            disabled: state.currencies.seals < cost.seals,
            text: this.confirmScoutKey === sealKey ? '確定?' : `印${cost.seals}`,
            on: { click: () => handleScout(false, sealKey) },
          }),
          el('button', {
            type: 'button',
            className: this.confirmScoutKey === ptKey ? 'btn-vermilion' : 'btn-brass',
            style: { minHeight: '28px', padding: '2px 7px', fontSize: '10.5px' },
            disabled: state.currencies.summonPoints < cost.points,
            text: this.confirmScoutKey === ptKey ? '確定?' : `Pt${cost.points}`,
            on: { click: () => handleScout(true, ptKey) },
          }),
        ]),
      ]);
    });
    const { shell } = createScrollableArea('summon_scout_list', rows);
    surface.appendChild(shell);
  }
}
