// 「図鑑」タブ（全9カテゴリ上半分完全連動・紹介文は図鑑のみ・手組みSVG属性相性図＆タイムライン図解・実績バッジ・設定保全）
import { clearNode, el, svgEl } from '../security/sanitize.js';
import { BONDS, ELEMENT_MAP, RACE_MAP, ROLE_MAP } from '../config/constants.js';
import { CHARACTERS } from '../config/characters.js';
import { ENEMIES } from '../config/enemies.js';
import { CREST_SETS, GENERIC_ABILITIES, PETS, TATTOOS, UNIQUE_EQUIPS } from '../config/items.js';
import { GUIDE_SECTIONS } from '../config/guide.js';
import { CODEX_MILESTONES } from '../engine/state.js';
import { SecureStorageAdapter } from '../security/cryptoStorage.js';
import { soundEngine } from '../engine/audio.js';
import { attachHorizontalSwipe, createScrollableArea } from './gestures.js';
import { createElementIcon, createRoleIcon } from '../renderer/icons.js';

const CODEX_TABS = [
  { id: 'entries', label: '図鑑録' },
  { id: 'milestones', label: '実績報酬' },
  { id: 'guide', label: '戦術案内' },
  { id: 'settings', label: '設定保全' },
];

const ENTRY_CATS = [
  { id: 'char', label: 'キャラ' },
  { id: 'enemy', label: '敵' },
  { id: 'pet', label: 'ペット' },
  { id: 'beloved', label: '愛用品' },
  { id: 'unique', label: '固有装備' },
  { id: 'bond', label: '宿縁' },
  { id: 'crest', label: '紋章' },
  { id: 'tattoo', label: '刺青' },
  { id: 'generic', label: '汎用アビ' },
];

export class CodexTabView {
  constructor(app) {
    this.app = app;
    this.subTab = 'entries';
    this.entryCat = 'char';
    this.focus = { kind: 'char', id: 'cain' };
    this.exportedCode = '';
    this.confirmReset = false;
    this.confirmResetTimer = null;
  }

  getFocus() {
    return this.focus;
  }

  render(container) {
    clearNode(container);
    const state = this.app.store.state;
    const claimable = this.app.store.getClaimableMilestoneCount();

    container.appendChild(el('div', { className: 'subtab-bar' }, CODEX_TABS.map((t) => el('button', {
      type: 'button',
      className: `subtab-btn ${this.subTab === t.id ? 'is-active' : ''}`,
      style: { position: 'relative' },
      on: { click: () => { soundEngine.playTap(); this.subTab = t.id; this.app.renderLower(); } },
    }, [
      el('span', { text: t.label }),
      t.id === 'milestones' && claimable > 0 ? el('span', { className: 'notify-dot' }) : null,
    ]))));

    const surface = el('div', { className: 'swipe-surface' });
    attachHorizontalSwipe(surface, {
      onSwipeLeft: () => {
        const i = CODEX_TABS.findIndex((t) => t.id === this.subTab);
        if (i < CODEX_TABS.length - 1) { this.subTab = CODEX_TABS[i + 1].id; this.app.renderLower(); }
      },
      onSwipeRight: () => {
        const i = CODEX_TABS.findIndex((t) => t.id === this.subTab);
        if (i > 0) { this.subTab = CODEX_TABS[i - 1].id; this.app.renderLower(); }
      },
    });
    container.appendChild(surface);

    if (this.subTab === 'entries') this._renderEntries(surface, state);
    else if (this.subTab === 'milestones') this._renderMilestones(surface, state);
    else if (this.subTab === 'guide') this._renderGuide(surface);
    else this._renderSettings(surface, state);
  }

  _switchCategory(catId) {
    this.entryCat = catId;
    if (catId === 'char') this.focus = { kind: 'char', id: this.app.store.getSortedRosterDefs(false)[0].id };
    else if (catId === 'enemy') this.focus = { kind: 'enemy', id: Object.keys(ENEMIES)[0] };
    else if (catId === 'pet') this.focus = { kind: 'pet', id: PETS[0].id };
    else if (catId === 'beloved') this.focus = { kind: 'beloved', id: CHARACTERS[0].id };
    else if (catId === 'unique') this.focus = { kind: 'unique', id: UNIQUE_EQUIPS[0].id };
    else if (catId === 'bond') this.focus = { kind: 'bond', id: BONDS[0].id };
    else if (catId === 'crest') this.focus = { kind: 'crest', id: CREST_SETS[0].id };
    else if (catId === 'tattoo') this.focus = { kind: 'tattoo', id: TATTOOS[0].id };
    else this.focus = { kind: 'generic', id: GENERIC_ABILITIES[0].id };
    this.app.renderAll();
  }

  _renderEntries(surface, state) {
    // 2段見切れゼロの9カテゴリグリッド（上5＋下4）
    surface.appendChild(el('div', { className: 'grid-eq-5' }, ENTRY_CATS.slice(0, 5).map((c) => el('button', {
      type: 'button',
      className: `grid-chip ${this.entryCat === c.id ? 'is-active' : ''}`,
      text: c.label,
      on: { click: () => { soundEngine.playTap(); this._switchCategory(c.id); } },
    }))));
    surface.appendChild(el('div', { className: 'grid-eq-4' }, ENTRY_CATS.slice(5).map((c) => el('button', {
      type: 'button',
      className: `grid-chip ${this.entryCat === c.id ? 'is-active' : ''}`,
      text: c.label,
      on: { click: () => { soundEngine.playTap(); this._switchCategory(c.id); } },
    }))));

    const rows = [];
    const cat = this.entryCat;

    const addSelectRow = (kind, id, borderCol, titleChildren, descText) => {
      const isSel = this.focus.kind === kind && this.focus.id === id;
      rows.push(el('div', {
        className: `item-row-card ${isSel ? 'is-selected' : ''}`,
        style: { borderLeftColor: borderCol },
        on: {
          click: () => {
            soundEngine.playTap();
            this.focus = { kind, id };
            this.app.renderAll();
          },
        },
      }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, titleChildren),
          el('div', { className: 'item-row-desc', text: descText }),
        ]),
      ]));
    };

    if (cat === 'char') {
      for (const c of this.app.store.getSortedRosterDefs(false)) {
        const owned = Boolean(state.roster[c.id]);
        addSelectRow('char', c.id, ELEMENT_MAP[c.element].color, [
          createElementIcon(c.element, 12), createRoleIcon(c.role, 12), el('span', { text: c.name }),
          el('span', { className: 'micro-tag', text: `${ELEMENT_MAP[c.element].name}・${RACE_MAP[c.race].name}・${ROLE_MAP[c.role].name}` }),
          owned ? el('span', { className: 'patina-badge', text: '契約済' }) : null,
        ], c.lore);
      }
    } else if (cat === 'enemy') {
      for (const e of Object.values(ENEMIES)) {
        const seen = state.codex.seenEnemies.includes(e.id);
        addSelectRow('enemy', e.id, ELEMENT_MAP[e.element].color, [
          createElementIcon(e.element, 12), el('span', { text: e.name }),
          el('span', { className: 'micro-tag', text: `${RACE_MAP[e.race].name}・${ROLE_MAP[e.role].name}` }),
          seen ? el('span', { className: 'patina-badge', text: '遭遇済' }) : null,
        ], e.lore);
      }
    } else if (cat === 'pet') {
      for (const p of PETS) {
        const owned = state.inventory.pets.includes(p.id);
        addSelectRow('pet', p.id, ELEMENT_MAP[p.element].color, [
          createElementIcon(p.element, 12), el('span', { text: p.name }),
          owned ? el('span', { className: 'patina-badge', text: '所持' }) : null,
        ], `${p.lore} ｜ ${p.skillName}：${p.desc}`);
      }
    } else if (cat === 'beloved') {
      for (const c of this.app.store.getSortedRosterDefs(false)) {
        const unlocked = Boolean(state.roster[c.id]?.belovedUnlocked);
        addSelectRow('beloved', c.id, '#F2C96B', [
          el('span', { text: `${c.beloved.name}（${c.name}専用）` }),
          unlocked ? el('span', { className: 'patina-badge', text: '解放済' }) : null,
        ], `${c.beloved.lore} ｜ 効果:${c.beloved.desc}`);
      }
    } else if (cat === 'unique') {
      for (const u of UNIQUE_EQUIPS) {
        const seen = state.codex.seenUniques.includes(u.id);
        addSelectRow('unique', u.id, '#F2C96B', [
          el('span', { text: u.name }),
          seen ? el('span', { className: 'patina-badge', text: '発見済' }) : null,
        ], `${u.lore} ｜ ${u.desc}`);
      }
    } else if (cat === 'bond') {
      for (const b of BONDS) {
        const mNames = b.members.map((id) => CHARACTERS.find((x) => x.id === id)?.name || id).join('・');
        addSelectRow('bond', b.id, '#D93829', [
          el('span', { className: 'seal-badge', text: '宿縁' }), el('span', { text: b.name }),
          el('span', { className: 'micro-tag', text: mNames }),
        ], `${b.lore} ｜ 効果:${b.summary}`);
      }
    } else if (cat === 'crest') {
      for (const cr of CREST_SETS) {
        addSelectRow('crest', cr.id, cr.color, [el('span', { text: cr.name })], `${cr.lore} ｜ 2枚:${cr.set2} ／ 4枚:${cr.set4}`);
      }
    } else if (cat === 'tattoo') {
      for (const tat of TATTOOS) {
        addSelectRow('tattoo', tat.id, '#D93829', [el('span', { text: `${tat.name}（解放:${tat.unlock}）` })], `${tat.lore} ｜ 恩恵:${tat.merit} ／ 代償:${tat.demerit}`);
      }
    } else {
      for (const ga of GENERIC_ABILITIES) {
        addSelectRow('generic', ga.id, '#C8A86B', [el('span', { text: `${ga.name}（解放:${ga.unlock}）` })], `${ga.lore} ｜ ${ga.desc}`);
      }
    }

    const { shell } = createScrollableArea(`codex_cat_${cat}`, rows);
    surface.appendChild(shell);
  }

  _renderMilestones(surface, state) {
    const rows = CODEX_MILESTONES.map((ms) => {
      const done = ms.check(state);
      const claimed = state.codex.claimedMilestones.includes(ms.id);
      const rewText = Object.entries(ms.reward).map(([k, v]) => {
        const map = { crystal: '星晶', seals: '契約印', dust: '星屑', overlordCore: '覇者核' };
        return `${map[k] || k}+${v}`;
      }).join('・');
      return el('div', { className: 'item-row-card', style: { borderLeftColor: claimed ? '#4EC28F' : done ? '#F2C96B' : '#555' } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title', text: ms.label }),
          el('div', { className: 'item-row-desc', text: `報酬：${rewText}` }),
        ]),
        el('button', {
          type: 'button', className: claimed ? 'btn-brass' : done ? 'btn-primary-seal' : 'btn-brass',
          disabled: !done || claimed, text: claimed ? '受取済' : done ? '受取' : '未達成',
          on: {
            click: () => {
              const r = this.app.store.claimMilestone(ms.id);
              if (r.ok) { soundEngine.playVictory(); this.app.toast('実績報酬を獲得！'); this.app.renderNav(); }
            },
          },
        }),
      ]);
    });
    const { shell } = createScrollableArea('codex_milestones', rows);
    surface.appendChild(shell);
  }

  _buildAffinityDiagram() {
    // 手組み幾何SVG：炎＞風＞水＞炎 ＋ 光⇔闇 ＋ 無独立 の視覚図解
    const diagram = el('div', { className: 'guide-diagram-box', style: { flexDirection: 'column', alignItems: 'center', gap: '4px' } }, [
      el('div', { className: 'micro-tag', style: { color: '#C8A86B', fontWeight: '800' }, text: '六属性相性 相関図（有利与+30%/被-15% ・ 光⇔闇は相互与+25%）' }),
      svgEl('svg', { viewBox: '0 0 320 92', width: '310', height: '88' }, [
        // 三すくみ矢印三角形（炎→風→水→炎）
        svgEl('line', { x1: '58', y1: '24', x2: '104', y2: '66', stroke: '#E84A27', 'stroke-width': '2' }),
        svgEl('line', { x1: '104', y1: '68', x2: '18', y2: '68', stroke: '#4EBD8A', 'stroke-width': '2' }),
        svgEl('line', { x1: '18', y1: '66', x2: '56', y2: '24', stroke: '#3898B8', 'stroke-width': '2' }),
        svgEl('circle', { cx: '58', cy: '20', r: '13', fill: '#1C1A17', stroke: '#E84A27', 'stroke-width': '2' }),
        svgEl('circle', { cx: '106', cy: '70', r: '13', fill: '#1C1A17', stroke: '#4EBD8A', 'stroke-width': '2' }),
        svgEl('circle', { cx: '18', cy: '70', r: '13', fill: '#1C1A17', stroke: '#3898B8', 'stroke-width': '2' }),
        // 光⇔闇
        svgEl('line', { x1: '170', y1: '46', x2: '226', y2: '46', stroke: '#F2C96B', 'stroke-width': '2', 'stroke-dasharray': '4 2' }),
        svgEl('circle', { cx: '166', cy: '46', r: '14', fill: '#1C1A17', stroke: '#F2C96B', 'stroke-width': '2' }),
        svgEl('circle', { cx: '230', cy: '46', r: '14', fill: '#1C1A17', stroke: '#9D62E8', 'stroke-width': '2' }),
        // 無独立
        svgEl('circle', { cx: '290', cy: '46', r: '14', fill: '#1C1A17', stroke: '#D8D0C0', 'stroke-width': '2' }),
        svgEl('polygon', { points: '290,37 299,46 290,55 281,46', fill: 'none', stroke: '#D93829', 'stroke-width': '1.4' }),
      ]),
      el('div', { className: 'row-between', style: { width: '100%', fontSize: '10px', padding: '0 6px' } }, [
        el('span', { style: { color: '#E84A27' }, text: '炎＞風＞水＞炎' }),
        el('span', { style: { color: '#F2C96B' }, text: '光 ⇔ 闇（相互有利）' }),
        el('span', { style: { color: '#D8D0C0' }, text: '無（変動なし・耐+10%）' }),
      ]),
    ]);
    return diagram;
  }

  _renderGuide(surface) {
    const rows = [this._buildAffinityDiagram()];
    for (const sec of GUIDE_SECTIONS) {
      rows.push(el('div', { className: 'seal-badge', style: { margin: '4px 0' }, text: sec.title }));
      for (const it of sec.items) {
        rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#C8A86B' } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title', text: it.head }),
            el('div', { className: 'item-row-desc', text: it.body }),
          ]),
        ]));
      }
    }
    const { shell } = createScrollableArea('codex_guide', rows);
    surface.appendChild(shell);
  }

  _renderSettings(surface, state) {
    const rows = [];
    rows.push(el('div', { className: 'item-row-card' }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title', text: '省電力描画モード' }),
        el('div', { className: 'item-row-desc', text: '解像度倍率と揺れを抑えて発熱をさらに軽減。' }),
      ]),
      el('button', {
        type: 'button',
        className: state.settings.powerSave ? 'btn-primary-seal' : 'btn-brass',
        text: state.settings.powerSave ? '省電力中' : '通常描画',
        on: {
          click: () => {
            soundEngine.playTap();
            state.settings.powerSave = !state.settings.powerSave;
            this.app.applySettings();
            this.app.store.scheduleSave();
            this.app.renderLower();
          },
        },
      }),
    ]));

    rows.push(el('div', { className: 'item-row-card' }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title', text: '片手操作の利き手寄せ' }),
        el('div', { className: 'item-row-desc', text: '下半分操作バーの主ボタン位置を親指側へ寄せます。' }),
      ]),
      el('button', {
        type: 'button', className: 'btn-brass',
        text: state.settings.handedness === 'left' ? '左手優先' : '右手優先',
        on: {
          click: () => {
            soundEngine.playTap();
            state.settings.handedness = state.settings.handedness === 'left' ? 'right' : 'left';
            this.app.applySettings();
            this.app.store.scheduleSave();
            this.app.renderLower();
          },
        },
      }),
    ]));

    rows.push(el('div', { className: 'item-row-card' }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title', text: '効果音（SE）' }),
        el('div', { className: 'item-row-desc', text: '操作音や攻撃・ブレイク音の再生／消音を切替。' }),
      ]),
      el('button', {
        type: 'button', className: state.settings.muted ? 'btn-brass' : 'btn-primary-seal',
        text: state.settings.muted ? '消音中' : '再生中',
        on: {
          click: () => {
            state.settings.muted = !state.settings.muted;
            this.app.applySettings();
            this.app.store.scheduleSave();
            soundEngine.playTap();
            this.app.renderLower();
          },
        },
      }),
    ]));

    const codeArea = el('textarea', {
      className: 'code-textarea',
      attrs: { placeholder: '暗号化引き継ぎコードを発行または貼り付け' },
    });
    if (this.exportedCode) codeArea.value = this.exportedCode;

    rows.push(el('div', { className: 'item-row-card', style: { flexDirection: 'column', alignItems: 'stretch', gap: '5px', borderLeftColor: '#3A7D7C' } }, [
      el('div', { className: 'item-row-title', text: '記録の暗号化保全・引き継ぎ' }),
      el('div', { className: 'item-row-desc', text: '改ざん検知署名付きの暗号化コードを発行・復元できます。' }),
      codeArea,
      el('div', { className: 'row-gap' }, [
        el('button', {
          type: 'button', className: 'btn-primary-seal', style: { minHeight: '30px', padding: '3px 10px', fontSize: '11px' }, text: 'コード発行',
          on: {
            click: async () => {
              soundEngine.playTap();
              try {
                this.exportedCode = await SecureStorageAdapter.exportTransferCode(state);
                codeArea.value = this.exportedCode;
                if (navigator.clipboard?.writeText) navigator.clipboard.writeText(this.exportedCode).catch(() => {});
                this.app.toast('暗号化引き継ぎコードを発行しました');
              } catch {
                this.app.toast('コード発行に失敗しました', true);
              }
            },
          },
        }),
        el('button', {
          type: 'button', className: 'btn-vermilion', text: 'コードから復元',
          on: {
            click: async () => {
              soundEngine.playTap();
              try {
                const imported = await SecureStorageAdapter.importTransferCode(codeArea.value);
                await this.app.restoreImportedState(imported);
                this.app.toast('署名を検証し記録を復元しました！');
              } catch {
                this.app.toast('コード形式不正または改ざん検知のため拒否しました', true);
              }
            },
          },
        }),
      ]),
    ]));

    // 2タップ安全確認付きデータ初期化
    rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#D93829' } }, [
      el('div', { className: 'item-row-main' }, [
        el('div', { className: 'item-row-title', text: '記録の初期化（最初から開始）' }),
        el('div', { className: 'item-row-desc', text: '端末内のセーブデータを消去し、初期状態からやり直します（2回押し確定）。' }),
      ]),
      el('button', {
        type: 'button',
        className: this.confirmReset ? 'btn-vermilion' : 'btn-brass',
        text: this.confirmReset ? '本当に初期化?' : '初期化',
        on: {
          click: async () => {
            if (!this.confirmReset) {
              soundEngine.playTap();
              this.confirmReset = true;
              if (this.confirmResetTimer) clearTimeout(this.confirmResetTimer);
              this.confirmResetTimer = setTimeout(() => { this.confirmReset = false; this.app.renderLower(); }, 3000);
              this.app.toast('誤操作防止：もう一度押すとデータを初期化します', true);
              this.app.renderLower();
              return;
            }
            this.confirmReset = false;
            await this.app.resetGameData();
          },
        },
      }),
    ]));

    const { shell } = createScrollableArea('codex_settings', rows);
    surface.appendChild(shell);
  }
}
