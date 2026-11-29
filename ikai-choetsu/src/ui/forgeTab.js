// 「工房」タブ（2行非重複ツールバー・保護中/未保護明確化・事前コスト明示・再鍛造2タップ安全確認・鍛造スパーク演出）
import { clearNode, el, formatExact } from '../security/sanitize.js';
import { RARITY_MAP } from '../config/constants.js';
import { CHARACTER_MAP } from '../config/characters.js';
import { CREST_SET_MAP, SUBSTAT_POOL, UNIQUE_EQUIP_MAP } from '../config/items.js';
import { soundEngine } from '../engine/audio.js';
import { attachHorizontalSwipe, createScrollableArea } from './gestures.js';

const FORGE_TABS = [
  { id: 'equip', label: '装備鍛造' },
  { id: 'engrave', label: '刻印調律' },
  { id: 'crest', label: '紋章盤' },
  { id: 'explore', label: '探索回収' },
];

export class ForgeTabView {
  constructor(app) {
    this.app = app;
    this.subTab = 'equip';
    this.confirmReforgeUid = null;
    this.confirmTimer = null;
  }

  render(container) {
    clearNode(container);
    const state = this.app.store.state;

    container.appendChild(el('div', { className: 'currency-bar tabular' }, [
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '資金' }), el('span', { className: 'currency-val', text: formatExact(state.currencies.gold) })]),
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '星屑' }), el('span', { className: 'currency-val', text: formatExact(state.currencies.dust) })]),
      el('span', { className: 'currency-item' }, [el('span', { className: 'currency-label', text: '覇者核' }), el('span', { className: 'currency-val', text: formatExact(state.currencies.overlordCore) })]),
    ]));

    container.appendChild(el('div', { className: 'subtab-bar' }, FORGE_TABS.map((t) => el('button', {
      type: 'button',
      className: `subtab-btn ${this.subTab === t.id ? 'is-active' : ''}`,
      text: t.label,
      on: { click: () => { soundEngine.playTap(); this.subTab = t.id; this.confirmReforgeUid = null; this.app.renderLower(); } },
    }))));

    const surface = el('div', { className: 'swipe-surface' });
    attachHorizontalSwipe(surface, {
      onSwipeLeft: () => {
        const i = FORGE_TABS.findIndex((t) => t.id === this.subTab);
        if (i < FORGE_TABS.length - 1) { this.subTab = FORGE_TABS[i + 1].id; this.app.renderLower(); }
      },
      onSwipeRight: () => {
        const i = FORGE_TABS.findIndex((t) => t.id === this.subTab);
        if (i > 0) { this.subTab = FORGE_TABS[i - 1].id; this.app.renderLower(); }
      },
    });
    container.appendChild(surface);

    if (this.subTab === 'explore') {
      this._renderExplore(surface);
    } else {
      this._renderInventoryManager(surface, state, this.subTab);
    }
  }

  _renderInventoryManager(surface, state, kind) {
    // 1行目：4等分自動分解フィルター（375pxで絶対重ならない）
    const autoOpts = [
      { id: 'none', label: '自動分解:切' },
      { id: 'common', label: '並以下自動' },
      { id: 'good', label: '良以下自動' },
      { id: 'rare', label: '希以下自動' },
    ];
    surface.appendChild(el('div', { className: 'grid-eq-4' }, autoOpts.map((o) => el('button', {
      type: 'button',
      className: `grid-chip ${state.settings.autoScrapMaxRarity === o.id ? 'is-active' : ''}`,
      text: o.label,
      on: {
        click: () => {
          soundEngine.playTap();
          state.settings.autoScrapMaxRarity = o.id;
          this.app.store.scheduleSave();
          this.app.renderLower();
        },
      },
    }))));

    const list = kind === 'equip' ? state.inventory.equips : kind === 'engrave' ? state.inventory.engravings : state.inventory.crests;
    const cap = kind === 'equip' ? 120 : 90;

    // 2行目：保管件数＋一括分解ボタン（重なりゼロ）
    surface.appendChild(el('div', { className: 'row-between', style: { marginBottom: '4px', flex: '0 0 auto' } }, [
      el('span', { className: 'micro-tag tabular', text: `所持 ${list.length}/${cap} ｜ 再鍛造：資金220・星屑35（2回押し確定）` }),
      el('button', {
        type: 'button',
        className: 'btn-vermilion',
        style: { minHeight: '26px', padding: '2px 8px', fontSize: '10.5px' },
        text: '良以下一括分解',
        on: {
          click: () => {
            const res = this.app.store.scrapItemsByRarity(kind, 'good');
            if (res.count > 0) {
              soundEngine.playUpgrade();
              this.app.renderer.triggerForgeSpark();
              this.app.toast(`${res.count}件分解 → 星屑+${res.dust} 資金+${res.gold}`);
            } else {
              this.app.toast('分解対象（未保護・未装着の良以下）がありません');
            }
          },
        },
      }),
    ]));

    const rows = list.map((item) => {
      const rDef = RARITY_MAP[item.rarity] || RARITY_MAP.common;
      const owner = this.app.store.getEquippedOwner(kind, item.uid);
      const upGold = 140 + item.level * 95;
      const upDust = 12 + item.level * 8;
      const canUp = state.currencies.gold >= upGold && state.currencies.dust >= upDust;
      const canReforge = state.currencies.gold >= 220 && state.currencies.dust >= 35;
      const isConfirming = this.confirmReforgeUid === item.uid;

      const subs = (item.subStats || []).map((sb) => {
        const d = SUBSTAT_POOL.find((x) => x.key === sb.key);
        return `${d?.label || sb.key}+${d?.isPct ? `${Math.round(sb.val * 100)}%` : sb.val}`;
      }).join(' ');
      const extra = item.uniqueId ? UNIQUE_EQUIP_MAP[item.uniqueId]?.desc || '' : kind === 'crest' ? CREST_SET_MAP[item.setId]?.set2 || '' : '';

      return el('div', { className: 'item-row-card', style: { borderLeftColor: rDef.color } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [
            el('span', { style: { color: rDef.color }, text: `[${rDef.name}]` }),
            el('span', { text: `${item.name} +${item.level}` }),
            item.uniqueId ? el('span', { className: 'seal-badge', text: '固有' }) : null,
            owner ? el('span', { className: 'patina-badge', text: CHARACTER_MAP[owner]?.name }) : null,
          ]),
          el('div', { className: 'item-row-desc', text: `${subs}${extra ? ` ｜ ${extra}` : ''}` }),
          el('div', { className: `cost-inline tabular ${!canUp ? 'is-short' : ''}`, text: `強化:資${upGold}・屑${upDust}` }),
        ]),
        el('div', { className: 'item-row-actions' }, [
          el('button', {
            type: 'button',
            className: `btn-brass ${item.locked ? 'is-active' : ''}`,
            style: { padding: '3px 6px', fontSize: '10px' },
            text: item.locked ? '保護中' : '未保護',
            on: { click: () => { soundEngine.playTap(); this.app.store.toggleLockItem(kind, item.uid); } },
          }),
          el('button', {
            type: 'button', className: 'btn-brass', style: { padding: '3px 7px', fontSize: '10.5px' }, disabled: !canUp, text: '強化',
            on: {
              click: () => {
                const r = this.app.store.upgradeInventoryItem(kind, item.uid);
                if (r.ok) { soundEngine.playUpgrade(); this.app.renderer.triggerForgeSpark(); }
                else this.app.toast(r.msg, true);
              },
            },
          }),
          el('button', {
            type: 'button',
            className: isConfirming ? 'btn-vermilion' : 'btn-primary-seal',
            style: { minHeight: '28px', padding: '2px 7px', fontSize: '10.5px' },
            disabled: !canReforge,
            text: isConfirming ? '確定?' : '再鍛造',
            on: {
              click: () => {
                if (!isConfirming) {
                  soundEngine.playTap();
                  this.confirmReforgeUid = item.uid;
                  if (this.confirmTimer) clearTimeout(this.confirmTimer);
                  this.confirmTimer = setTimeout(() => { this.confirmReforgeUid = null; this.app.renderLower(); }, 2600);
                  this.app.renderLower();
                  return;
                }
                this.confirmReforgeUid = null;
                const r = this.app.store.reforgeInventoryItem(kind, item.uid);
                if (r.ok) { soundEngine.playUpgrade(); this.app.renderer.triggerForgeSpark(); this.app.toast(`${item.name}の副特性を再鍛造！`); }
                else this.app.toast(r.msg, true);
              },
            },
          }),
        ]),
      ]);
    });

    if (rows.length === 0) rows.push(el('div', { className: 'micro-tag', style: { padding: '10px' }, text: '所持アイテムがありません。戦闘で獲得できます。' }));
    const { shell } = createScrollableArea(`forge_list_${kind}`, rows);
    surface.appendChild(shell);
  }

  _renderExplore(surface) {
    const p = this.app.store.getOfflineExplorationPreview();
    const h = Math.floor(p.mins / 60);
    const m = p.mins % 60;
    const rows = [
      el('div', { className: 'item-row-card', style: { borderLeftColor: '#C8A86B', flexDirection: 'column', alignItems: 'stretch', gap: '6px' } }, [
        el('div', { className: 'row-between' }, [
          el('strong', { text: '自由探索ストック（最大12時間蓄積）' }),
          el('span', { className: 'patina-badge tabular', text: `蓄積 ${h}時間${m}分` }),
        ]),
        el('div', { className: 'item-row-desc', text: '閉じている間も部隊が踏破済み領域を自律探索します。日課義務はなく好きなタイミングで回収可能です。' }),
        el('div', { className: 'currency-bar tabular' }, [
          el('span', { text: `資金 +${formatExact(p.gold)}` }),
          el('span', { text: `経験 +${formatExact(p.exp)}` }),
          el('span', { text: `星屑 +${formatExact(p.dust)}` }),
          el('span', { text: `星晶 +${formatExact(p.crystal)}` }),
        ]),
        el('button', {
          type: 'button', className: 'btn-primary-seal', disabled: p.mins < 1,
          text: p.mins >= 1 ? `探索収穫を回収（装備${p.itemRolls}個含む）` : '1分以上経過で回収可能',
          on: {
            click: () => {
              const res = this.app.store.claimOfflineExploration();
              if (res.ok) { soundEngine.playVictory(); this.app.renderer.triggerForgeSpark(); this.app.toast(`探索収穫を回収！資金+${res.gold} 星晶+${res.crystal}`); }
              else this.app.toast(res.msg, true);
            },
          },
        }),
      ]),
    ];
    const { shell } = createScrollableArea('forge_explore', rows);
    surface.appendChild(shell);
  }
}
