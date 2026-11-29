// 「戦闘」タブ（見切れゼロ6領域・3難度グリッド・全サブタブ終了通知・固定ログ・明確凡例付き詳細4モードDPSメーター）
import { clearNode, el, formatCompact, formatExact } from '../security/sanitize.js';
import { ELEMENT_MAP, SHACKLES } from '../config/constants.js';
import { ENEMIES, FIVE_PILLARS, OVERLORDS, OVERLORD_TIERS, REALMS, SIMULATIONS, TRIALS } from '../config/enemies.js';
import { validateBattleRules } from '../engine/progression.js';
import { soundEngine } from '../engine/audio.js';
import { attachHorizontalSwipe, createScrollableArea } from './gestures.js';
import { createElementIcon } from '../renderer/icons.js';

const SUB_TABS = [
  { id: 'sortie', label: '出撃' },
  { id: 'log', label: 'ログ' },
  { id: 'dps', label: 'DPS' },
  { id: 'shackle', label: '枷' },
];

export class BattleTabView {
  constructor(app) {
    this.app = app;
    this.subTab = 'sortie';
    this.realmIdx = 0;
    this.logCat = 'all';
    this.logPaused = false;
    this.dpsMode = 'firepower';
    this.dpsSkillCharId = null;
    this.lastResultData = null;
    this.liveContainer = null;
    this.lastLogSeq = -1;
  }

  setSubTab(id) {
    if (this.subTab === id) return;
    this.subTab = id;
    this.lastLogSeq = -1;
    this.app.renderLower();
  }

  onBattleEnd(summary, loot) {
    this.lastResultData = { summary, loot };
    this.app.renderLower();
  }

  render(container) {
    clearNode(container);
    const state = this.app.store.state;
    const combat = this.app.combat;

    // 1. 戦闘制御バー
    const ctrlBar = el('div', { className: 'battle-ctrl-bar hand-action-row' });
    const leftGroup = el('div', { className: 'battle-ctrl-group' }, [
      el('button', {
        type: 'button',
        className: 'btn-brass tabular',
        text: `${state.settings.speed}倍速`,
        on: {
          click: () => {
            soundEngine.playTap();
            const next = state.settings.speed === 1 ? 2 : state.settings.speed === 2 ? 4 : 1;
            state.settings.speed = next;
            combat.setSpeed(next);
            this.app.store.scheduleSave();
            this.app.renderLower();
          },
        },
      }),
      el('button', {
        type: 'button',
        className: `btn-brass ${combat.paused ? 'is-active' : ''}`,
        disabled: !combat.active || combat.finished,
        text: combat.paused ? '再開' : '停止',
        on: {
          click: () => {
            soundEngine.playTap();
            combat.togglePause();
            this.app.renderLower();
          },
        },
      }),
      el('button', {
        type: 'button',
        className: `btn-brass ${state.settings.autoRepeat ? 'is-active' : ''}`,
        text: state.settings.autoRepeat ? `周回:${combat.autoRepeatLeft || state.settings.autoRepeatTarget}` : '自動周回',
        on: {
          click: () => {
            soundEngine.playTap();
            state.settings.autoRepeat = !state.settings.autoRepeat;
            if (state.settings.autoRepeat) combat.autoRepeatLeft = state.settings.autoRepeatTarget;
            this.app.store.scheduleSave();
            this.app.renderLower();
          },
        },
      }),
    ]);

    const rightGroup = el('div', { className: 'battle-ctrl-group' });
    if (combat.active && !combat.finished) {
      rightGroup.appendChild(el('button', {
        type: 'button',
        className: 'btn-vermilion',
        text: '撤退',
        on: {
          click: () => {
            soundEngine.playTap();
            combat.active = false;
            combat.finished = true;
            state.settings.autoRepeat = false;
            this.lastResultData = null;
            this.app.renderAll();
          },
        },
      }));
    } else if (combat.context) {
      rightGroup.appendChild(el('button', {
        type: 'button',
        className: 'btn-primary-seal',
        style: { minHeight: '30px', padding: '3px 10px', fontSize: '11px' },
        text: '即再戦',
        on: {
          click: () => {
            soundEngine.playTap();
            this.lastResultData = null;
            this.app.launchBattle(combat.context);
          },
        },
      }));
    }
    ctrlBar.appendChild(leftGroup);
    ctrlBar.appendChild(rightGroup);
    container.appendChild(ctrlBar);

    // 2. サブタブ帯
    container.appendChild(el('div', { className: 'subtab-bar' }, SUB_TABS.map((t) => {
      const shCount = t.id === 'shackle' ? state.settings.activeShackles.length : 0;
      return el('button', {
        type: 'button',
        className: `subtab-btn ${this.subTab === t.id ? 'is-active' : ''}`,
        text: shCount > 0 ? `枷(${shCount})` : t.label,
        on: { click: () => { soundEngine.playTap(); this.setSubTab(t.id); } },
      });
    })));

    // 3. スワイプ対応メイン領域
    const surface = el('div', { className: 'swipe-surface' });
    attachHorizontalSwipe(surface, {
      onSwipeLeft: () => {
        const i = SUB_TABS.findIndex((t) => t.id === this.subTab);
        if (i < SUB_TABS.length - 1) this.setSubTab(SUB_TABS[i + 1].id);
      },
      onSwipeRight: () => {
        const i = SUB_TABS.findIndex((t) => t.id === this.subTab);
        if (i > 0) this.setSubTab(SUB_TABS[i - 1].id);
      },
    });
    container.appendChild(surface);

    // 戦闘終了結果バナー：出撃・ログ・DPSどのサブタブに居ても見逃さない！
    if (this.lastResultData && combat.finished && this.subTab !== 'shackle') {
      surface.appendChild(this._buildResultBanner(this.lastResultData));
    }

    if (this.subTab === 'sortie') {
      this._renderSortie(surface, state);
    } else if (this.subTab === 'log') {
      this._renderLog(surface, combat);
    } else if (this.subTab === 'dps') {
      this._renderDps(surface, combat);
    } else {
      this._renderShackles(surface, state);
    }
  }

  _buildResultBanner({ summary, loot }) {
    const isWin = summary.result === 'victory' || summary.result === 'sim_done';
    const box = el('div', {
      className: 'frame-brass-strong',
      style: { padding: '5px 8px', marginBottom: '4px', flex: '0 0 auto', borderColor: isWin ? '#C8A86B' : '#D93829' },
    });

    const headline = summary.result === 'sim_done' ? '計測完了' : isWin ? '作戦勝利' : '作戦敗北';
    box.appendChild(el('div', { className: 'row-between' }, [
      el('div', { className: 'row-gap' }, [
        el('span', { className: isWin ? 'patina-badge' : 'seal-badge', text: headline }),
        el('span', { className: 'tabular micro-tag', text: `${summary.elapsed.toFixed(1)}s / DPS ${formatCompact(summary.teamDps)}` }),
      ]),
      el('div', { className: 'row-gap' }, [
        this.subTab !== 'dps'
          ? el('button', { type: 'button', className: 'btn-brass', style: { minHeight: '22px', padding: '1px 6px' }, text: 'DPS', on: { click: () => this.setSubTab('dps') } })
          : null,
        el('button', {
          type: 'button', className: 'btn-brass', style: { minHeight: '22px', padding: '1px 6px' }, text: '閉じる',
          on: { click: () => { this.lastResultData = null; this.app.renderLower(); } },
        }),
      ]),
    ]));

    if (loot) {
      if (loot.simCurrent) {
        const diff = loot.simPrev ? loot.simCurrent.dps - loot.simPrev.dps : null;
        const diffStr = diff === null ? '初回記録' : `${diff >= 0 ? '▲+' : '▼'}${formatExact(diff)}`;
        box.appendChild(el('div', {
          className: 'micro-tag tabular',
          style: { marginTop: '2px', color: '#EFECE4' },
          text: `記録DPS ${formatExact(loot.simCurrent.dps)} (${diffStr}) / 総ダメ ${formatCompact(loot.simCurrent.totalDmg)} / BREAK ${loot.simCurrent.breaks}回`,
        }));
      } else {
        const parts = [];
        if (loot.crystal) parts.push(`星晶+${loot.crystal}`);
        if (loot.gold) parts.push(`資金+${loot.gold}`);
        if (loot.exp) parts.push(`経験+${loot.exp}`);
        if (loot.seals) parts.push(`契約印+${loot.seals}`);
        if (loot.core) parts.push(`覇者核+${loot.core}`);
        if (loot.drops?.length) parts.push(`戦利品:${loot.drops.map((d) => d.name).join('・')}`);
        if (loot.autoScrapped) parts.push(`自動分解${loot.autoScrapped}件(屑+${loot.dust})`);
        if (loot.unlocks?.length) parts.push(loot.unlocks.join(' / '));
        box.appendChild(el('div', { className: 'micro-tag', style: { marginTop: '2px', color: '#EFECE4' }, text: parts.join(' ｜ ') }));
      }
    } else if (!isWin) {
      box.appendChild(el('div', { className: 'micro-tag', style: { marginTop: '2px', color: '#FFB3A8' }, text: '属性相性・詠唱ブレイク・陣形・装備を見直して再挑戦！' }));
    }
    return box;
  }

  _renderSortie(surface, state) {
    const modes = [
      { id: 'realm', label: '六領域' },
      { id: 'overlord', label: '覇者' },
      { id: 'trial', label: '試練' },
      { id: 'pillars', label: '五柱' },
      { id: 'sim', label: '計測' },
    ];
    surface.appendChild(el('div', { className: 'grid-eq-5' }, modes.map((m) => el('button', {
      type: 'button',
      className: `grid-chip ${state.ui.selectedMode === m.id ? 'is-active' : ''}`,
      text: m.label,
      on: { click: () => { soundEngine.playTap(); state.ui.selectedMode = m.id; this.app.renderLower(); } },
    }))));

    const rows = [];
    const mode = state.ui.selectedMode;

    if (mode === 'realm') {
      // 6等分グリッドで見切れゼロ！
      surface.appendChild(el('div', { className: 'grid-eq-6' }, REALMS.map((r, idx) => el('button', {
        type: 'button',
        className: `grid-chip ${this.realmIdx === idx ? 'is-active' : ''}`,
        text: `${idx + 1}.${r.short}`,
        on: { click: () => { soundEngine.playTap(); this.realmIdx = idx; this.app.renderLower(); } },
      }))));

      const realm = REALMS[this.realmIdx] || REALMS[0];
      for (const st of realm.stages) {
        const cleared = state.progress.clearedStages.includes(st.id);
        const bossDef = ENEMIES[st.enemies[0]];
        rows.push(el('div', {
          className: `item-row-card ${state.ui.selectedStageId === st.id ? 'is-selected' : ''}`,
          style: { borderLeftColor: realm.color },
        }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              createElementIcon(realm.element, 12),
              el('span', { text: st.name }),
              st.isBoss ? el('span', { className: 'seal-badge', text: '領域主' }) : null,
              cleared ? el('span', { className: 'patina-badge', text: '踏破済' }) : null,
            ]),
            el('div', {
              className: 'item-row-desc tabular',
              text: `目安戦力 ${formatExact(st.power)} ｜ 敵:${st.enemies.map((e) => ENEMIES[e]?.name).join('・')}${bossDef?.gimmick ? ` ｜ ${bossDef.gimmick}` : ''}`,
            }),
          ]),
          el('div', { className: 'item-row-actions' }, [
            el('button', {
              type: 'button', className: 'btn-vermilion', text: '出撃',
              on: {
                click: () => {
                  state.ui.selectedStageId = st.id;
                  this._tryStart({ mode: 'realm', stage: st, title: `${realm.name} ${st.name}`, subtitle: realm.theme });
                },
              },
            }),
          ]),
        ]));
      }
    } else if (mode === 'overlord') {
      // 3等分グリッドで見切れゼロ！
      surface.appendChild(el('div', { className: 'grid-eq-3' }, OVERLORD_TIERS.map((t) => el('button', {
        type: 'button',
        className: `grid-chip ${state.ui.selectedOverlordTier === t.id ? 'is-active' : ''}`,
        text: `${t.name} 固有${Math.round(t.uniqueChance * 100)}%`,
        on: { click: () => { soundEngine.playTap(); state.ui.selectedOverlordTier = t.id; this.app.renderLower(); } },
      }))));

      const tier = OVERLORD_TIERS.find((t) => t.id === state.ui.selectedOverlordTier) || OVERLORD_TIERS[0];
      for (const ov of OVERLORDS) {
        const eDef = ENEMIES[ov.enemyId];
        const isDone = (state.progress.clearedOverlords[ov.id] || []).includes(tier.id);
        rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: ELEMENT_MAP[eDef.element].color } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              createElementIcon(eDef.element, 12),
              el('span', { text: eDef.name }),
              el('span', { className: 'seal-badge', text: tier.name }),
              isDone ? el('span', { className: 'patina-badge', text: '討伐済' }) : null,
            ]),
            el('div', { className: 'item-row-desc', text: eDef.gimmick }),
          ]),
          el('div', { className: 'item-row-actions' }, [
            el('button', {
              type: 'button', className: 'btn-vermilion', text: '討伐',
              on: {
                click: () => {
                  state.ui.selectedOverlordId = ov.id;
                  this._tryStart({ mode: 'overlord', overlord: ov, tier, title: `覇者：${eDef.name}【${tier.name}】`, subtitle: `HP50%で「${eDef.phase2.name}」移行` });
                },
              },
            }),
          ]),
        ]));
      }
    } else if (mode === 'trial') {
      for (const tr of TRIALS) {
        const cleared = state.progress.clearedTrials.includes(tr.id);
        const check = validateBattleRules(state, tr.rule, []);
        rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: cleared ? '#4EC28F' : check.ok ? '#C8A86B' : '#D93829' } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              el('span', { text: tr.name }),
              el('span', { className: 'seal-badge', text: tr.ruleText }),
              cleared ? el('span', { className: 'patina-badge', text: '制覇済' }) : null,
            ]),
            el('div', { className: 'item-row-desc', text: `報酬:星晶${tr.reward.crystal}・印${tr.reward.seals}・固有装備${!check.ok ? ` ｜ ${check.reason}` : ''}` }),
          ]),
          el('button', {
            type: 'button', className: 'btn-vermilion', disabled: !check.ok, text: '挑戦',
            on: { click: () => { state.ui.selectedTrialId = tr.id; this._tryStart({ mode: 'trial', trial: tr, title: tr.name, subtitle: tr.ruleText }, tr.rule); } },
          }),
        ]));
      }
    } else if (mode === 'pillars') {
      rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#F2C96B' } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [
            el('span', { text: '五柱の儀（固定5連戦制覇）' }),
            state.progress.fivePillarsCleared ? el('span', { className: 'patina-badge', text: '制覇済' }) : el('span', { className: 'seal-badge', text: '最高試練' }),
          ]),
          el('div', { className: 'item-row-desc', text: '第一柱〜第五柱までHP・奥義引継の固定5連戦。制覇で「臨界演算」「虚空の開眼」解放。' }),
        ]),
        el('button', {
          type: 'button', className: 'btn-vermilion', text: '開始',
          on: { click: () => this._tryStart({ mode: 'pillars', pillars: FIVE_PILLARS, title: '五柱の儀', subtitle: '固定5連戦 // HP・奥義引継' }) },
        }),
      ]));
      FIVE_PILLARS.waves.forEach((w) => {
        const b = ENEMIES[w.enemies[0]];
        rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: ELEMENT_MAP[b.element].color } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [createElementIcon(b.element, 12), el('span', { text: `${w.name}：${b.name}` })]),
            el('div', { className: 'item-row-desc tabular', text: `HP ${formatExact(b.stats.hp)} / 攻撃 ${formatExact(b.stats.atk)}` }),
          ]),
        ]));
      });
    } else {
      for (const sim of SIMULATIONS) {
        const rec = state.progress.simRecords[sim.id];
        rows.push(el('div', { className: 'item-row-card', style: { borderLeftColor: '#4DD0E1' } }, [
          el('div', { className: 'item-row-main' }, [
            el('div', { className: 'item-row-title' }, [
              el('span', { text: sim.name }),
              rec ? el('span', { className: 'patina-badge tabular', text: `最高DPS ${formatCompact(rec.dps)}` }) : null,
            ]),
            el('div', {
              className: 'item-row-desc tabular',
              text: rec
                ? `過去最高：総ダメ ${formatCompact(rec.totalDmg)} / BREAK ${rec.breaks}回`
                : '30秒間の純粋DPS・HPS・ブレイク効率をリスクゼロで測定',
            }),
          ]),
          el('button', {
            type: 'button', className: 'btn-primary-seal', style: { minHeight: '28px', padding: '2px 10px', fontSize: '11px' }, text: '計測',
            on: { click: () => { state.ui.selectedSimId = sim.id; this._tryStart({ mode: 'sim', sim, title: sim.name, subtitle: '30秒間 ビルド計測' }); } },
          }),
        ]));
      }
    }

    const { shell } = createScrollableArea(`battle_sortie_${mode}`, rows);
    surface.appendChild(shell);
  }

  _tryStart(context, trialRule = null) {
    const state = this.app.store.state;
    const shackles = (context.mode === 'realm' || context.mode === 'overlord') ? state.settings.activeShackles : [];
    const check = validateBattleRules(state, trialRule, shackles);
    if (!check.ok) {
      this.app.toast(check.reason, true);
      return;
    }
    this.lastResultData = null;
    this.app.launchBattle(context);
  }

  _renderLog(surface, combat) {
    const box = el('div', { className: 'fixed-log-box' });
    const cats = [
      { id: 'all', label: '全' },
      { id: '攻', label: '与撃' },
      { id: '被', label: '被弾' },
      { id: '癒', label: '回復' },
      { id: '異', label: '異常' },
      { id: '決', label: '決着' },
    ];
    box.appendChild(el('div', { className: 'log-toolbar' }, [
      el('div', { className: 'row-gap' }, cats.map((c) => el('button', {
        type: 'button',
        className: `filter-chip ${this.logCat === c.id ? 'is-active' : ''}`,
        text: c.label,
        on: { click: () => { soundEngine.playTap(); this.logCat = c.id; this.lastLogSeq = -1; this.app.renderLower(); } },
      }))),
      el('button', {
        type: 'button',
        className: `filter-chip ${this.logPaused ? 'is-active' : ''}`,
        text: this.logPaused ? '追従停止' : '自動追従',
        on: { click: () => { soundEngine.playTap(); this.logPaused = !this.logPaused; this.app.renderLower(); } },
      }),
    ]));

    const listHost = el('div', { style: { flex: '1 1 auto', minHeight: '0', display: 'flex' } });
    box.appendChild(listHost);
    surface.appendChild(box);
    this.liveContainer = listHost;
    this.refreshLiveData(combat, true);
  }

  _renderDps(surface, combat) {
    const modes = [
      { id: 'firepower', label: '火力' },
      { id: 'durability', label: '耐久' },
      { id: 'support', label: '支援' },
      { id: 'skills', label: '技別' },
    ];
    surface.appendChild(el('div', { className: 'subtab-bar' }, modes.map((m) => el('button', {
      type: 'button',
      className: `subtab-btn ${this.dpsMode === m.id ? 'is-active' : ''}`,
      text: m.label,
      on: { click: () => { soundEngine.playTap(); this.dpsMode = m.id; this.app.renderLower(); } },
    }))));

    const listHost = el('div', { style: { flex: '1 1 auto', minHeight: '0', display: 'flex' } });
    surface.appendChild(listHost);
    this.liveContainer = listHost;
    this.refreshLiveData(combat, true);
  }

  _renderShackles(surface, state) {
    const totalPct = state.settings.activeShackles.reduce((sum, id) => sum + (SHACKLES.find((x) => x.id === id)?.rewardPct || 0), 0);
    surface.appendChild(el('div', { className: 'currency-bar' }, [
      el('span', { className: 'micro-tag', text: '領域・覇者戦で有効化すると報酬＆固有率が上昇' }),
      el('span', { className: 'seal-badge tabular', text: `現在 +${totalPct}%` }),
    ]));

    const rows = SHACKLES.map((sh) => {
      const on = state.settings.activeShackles.includes(sh.id);
      return el('div', { className: `item-row-card ${on ? 'is-selected' : ''}`, style: { borderLeftColor: on ? '#D93829' : '#C8A86B' } }, [
        el('div', { className: 'item-row-main' }, [
          el('div', { className: 'item-row-title' }, [el('span', { text: sh.name }), el('span', { className: 'seal-badge tabular', text: `報酬+${sh.rewardPct}%` })]),
          el('div', { className: 'item-row-desc', text: sh.desc }),
        ]),
        el('button', {
          type: 'button', className: on ? 'btn-vermilion' : 'btn-brass', text: on ? '有効中' : '無効',
          on: {
            click: () => {
              soundEngine.playTap();
              const arr = state.settings.activeShackles;
              const idx = arr.indexOf(sh.id);
              if (idx >= 0) arr.splice(idx, 1); else arr.push(sh.id);
              this.app.store.scheduleSave();
              this.app.renderLower();
            },
          },
        }),
      ]);
    });
    const { shell } = createScrollableArea('battle_shackles', rows);
    surface.appendChild(shell);
  }

  refreshLiveData(combat, force = false) {
    if (!this.liveContainer) return;
    if (this.subTab === 'log') {
      if (!force && combat.logSeq === this.lastLogSeq) return;
      this.lastLogSeq = combat.logSeq;
      const filtered = this.logCat === 'all' ? combat.logs : combat.logs.filter((l) => l.cat === this.logCat);

      const rows = filtered.length === 0
        ? [el('div', { className: 'micro-tag', style: { padding: '8px' }, text: '出撃すると行数・行幅固定の戦況ログが記録されます。' })]
        : filtered.map((l) => el('div', { className: 'log-row' }, [
          el('span', { className: 'log-sec tabular', text: `${l.sec}s` }),
          el('span', { className: `log-cat log-cat-${l.cat}`, text: l.cat }),
          el('span', { className: `log-actor ${l.side === 'enemy' ? 'is-enemy' : ''}`, text: l.actor }),
          el('span', { className: 'log-action', text: l.action }),
          el('span', { className: 'log-val tabular', text: l.value > 0 ? formatCompact(l.value) : '-' }),
          el('span', { className: `log-tag ${l.tag === '会心' ? 'is-crit' : l.tag === 'BREAK' ? 'is-break' : ''}`, text: l.tag }),
        ]));

      clearNode(this.liveContainer);
      const { shell } = createScrollableArea('battle_fixed_log', rows, { stickBottom: true, pausedScroll: this.logPaused });
      this.liveContainer.appendChild(shell);
    } else if (this.subTab === 'dps') {
      const summary = combat.getSummary();
      const rows = [];
      if (summary.allies.length === 0) {
        rows.push(el('div', { className: 'micro-tag', style: { padding: '8px' }, text: '出撃後にリアルタイム詳細DPSメーターが表示されます。' }));
      } else if (this.dpsMode === 'firepower') {
        const maxDmg = Math.max(1, ...summary.allies.map((a) => a.totalDamage));
        rows.push(el('div', { className: 'currency-bar tabular' }, [
          el('span', { text: `総与ダメ ${formatCompact(summary.teamTotalDamage)}` }),
          el('span', { text: `部隊DPS ${formatCompact(summary.teamDps)}` }),
        ]));
        // 暗号ではなく明確な色ドット＋日本語凡例
        const legendItems = [
          ['#A39B8F', '通常'], ['#C8A86B', '技'], ['#D93829', '奥義'],
          ['#9D62E8', '継続'], ['#4DD0E1', 'ペット'], ['#4EC28F', '連鎖'],
        ];
        rows.push(el('div', { className: 'dps-legend-bar' }, legendItems.map(([col, lbl]) => el('span', { className: 'legend-dot-item' }, [
          el('span', { className: 'legend-dot', style: { background: col } }),
          el('span', { text: lbl }),
        ]))));

        for (const a of [...summary.allies].sort((x, y) => y.totalDamage - x.totalDamage)) {
          const tot = Math.max(1, a.totalDamage);
          const barScale = (a.totalDamage / maxDmg) * 100;
          const seg = (k, cls) => el('div', { className: cls, style: { width: `${((a.byType[k] || 0) / tot) * barScale}%` } });
          rows.push(el('div', { className: 'dps-row' }, [
            el('div', { className: 'dps-row-head' }, [
              el('div', { className: 'row-gap' }, [
                createElementIcon(a.element, 12),
                el('strong', { text: a.name }),
                el('span', { className: 'micro-tag tabular', text: `${Math.round(a.share * 100)}%` }),
              ]),
              el('span', { className: 'tabular', text: `${formatCompact(a.totalDamage)} (${formatCompact(a.dps)}/s)` }),
            ]),
            el('div', { className: 'dps-bar-stack' }, [
              seg('basic', 'dps-seg-basic'), seg('skill', 'dps-seg-skill'), seg('ult', 'dps-seg-ult'),
              seg('dot', 'dps-seg-dot'), seg('pet', 'dps-seg-pet'), seg('chain', 'dps-seg-chain'),
            ]),
            el('div', { className: 'dps-sub-metrics tabular' }, [
              el('span', { text: `会心率 ${Math.round(a.critRate * 100)}%` }),
              el('span', { text: `奥義 ${formatCompact(a.byType.ult)} / 連鎖 ${formatCompact(a.byType.chain)} / ペット ${formatCompact(a.byType.pet)}` }),
            ]),
          ]));
        }
      } else if (this.dpsMode === 'durability') {
        const maxT = Math.max(1, ...summary.allies.map((a) => a.totalTaken + a.shieldAbsorbed));
        for (const a of [...summary.allies].sort((x, y) => (y.totalTaken + y.shieldAbsorbed) - (x.totalTaken + x.shieldAbsorbed))) {
          rows.push(el('div', { className: 'dps-row' }, [
            el('div', { className: 'dps-row-head' }, [
              el('strong', { text: a.name }),
              el('span', { className: 'tabular', text: `被弾 ${formatCompact(a.totalTaken)} / 盾吸収 ${formatCompact(a.shieldAbsorbed)}` }),
            ]),
            el('div', { className: 'dps-bar-stack' }, [
              el('div', { className: 'dps-seg-ult', style: { width: `${(a.totalTaken / maxT) * 100}%` } }),
              el('div', { className: 'dps-seg-pet', style: { width: `${(a.shieldAbsorbed / maxT) * 100}%` } }),
            ]),
            el('div', { className: 'dps-sub-metrics tabular' }, [
              el('span', { text: `防御軽減量 ${formatCompact(a.mitigated)}` }),
              el('span', { text: `総受け止め ${formatCompact(a.totalTaken + a.shieldAbsorbed)}` }),
            ]),
          ]));
        }
      } else if (this.dpsMode === 'support') {
        for (const a of [...summary.allies].sort((x, y) => y.totalHealed - x.totalHealed)) {
          rows.push(el('div', { className: 'dps-row' }, [
            el('div', { className: 'dps-row-head' }, [
              el('strong', { text: a.name }),
              el('span', { className: 'tabular', text: `回復 ${formatCompact(a.totalHealed)} (${formatCompact(a.hps)}/s)` }),
            ]),
            el('div', { className: 'dps-sub-metrics tabular' }, [
              el('span', { text: `強化付与 ${a.buffApplied}回` }),
              el('span', { text: `弱体/CC ${a.ccApplied}回` }),
              el('span', { text: `BREAK ${a.breaks}回` }),
            ]),
          ]));
        }
      } else {
        if (!this.dpsSkillCharId || !summary.allies.some((a) => a.charId === this.dpsSkillCharId)) {
          this.dpsSkillCharId = summary.allies[0].charId;
        }
        rows.push(el('div', { className: 'grid-eq-4' }, summary.allies.map((a) => el('button', {
          type: 'button',
          className: `grid-chip ${this.dpsSkillCharId === a.charId ? 'is-active' : ''}`,
          text: a.name,
          on: { click: () => { this.dpsSkillCharId = a.charId; this.refreshLiveData(combat, true); } },
        }))));
        const target = summary.allies.find((a) => a.charId === this.dpsSkillCharId);
        const entries = Object.entries(target?.bySkill || {}).sort((a, b) => b[1] - a[1]);
        const maxVal = Math.max(1, ...entries.map((e) => e[1]));
        if (entries.length === 0) {
          rows.push(el('div', { className: 'micro-tag', text: 'まだ行動データがありません' }));
        } else {
          for (const [sName, val] of entries) {
            rows.push(el('div', { className: 'dps-row' }, [
              el('div', { className: 'dps-row-head' }, [
                el('span', { text: sName }),
                el('span', { className: 'tabular', text: formatExact(val) }),
              ]),
              el('div', { className: 'dps-bar-stack' }, [
                el('div', { className: sName.startsWith('癒:') ? 'dps-seg-chain' : 'dps-seg-skill', style: { width: `${(val / maxVal) * 100}%` } }),
              ]),
            ]));
          }
        }
      }

      clearNode(this.liveContainer);
      const { shell } = createScrollableArea(`battle_dps_${this.dpsMode}`, rows);
      this.liveContainer.appendChild(shell);
    }
  }
}
