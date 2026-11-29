'use strict';

import { UNIT_MAP, AI_MODES } from '../data/units.js';
import { ASPECTS } from '../data/aspects.js';
import {
  RELIC_RARITIES,
  getRelicMainValue,
  getRelicUpgradeCost,
  getRelicDustValue,
  getRelicSlotName,
  getRelicSet
} from '../data/relics.js';
import { CIRCUIT_MAP } from '../data/circuits.js';
import { GUIDE_SECTIONS } from '../data/guide-meta.js';
import { el, clearNode, formatNum, formatDuration } from '../format.js';
import { bindCustomScrollbar } from './scrollbar.js';

// =========================================================================
// 下半分専用ボトムシート（画面上半分には一切被らない・下スワイプ閉じ対応）
// =========================================================================

export class SheetView {
  constructor(store, battle, gestures, notify) {
    this.store = store;
    this.battle = battle;
    this.notify = notify;

    this.backdrop = document.getElementById('bottom-sheet-backdrop');
    this.sheetEl = document.getElementById('bottom-sheet');
    this.handle = document.getElementById('sheet-drag-handle');
    this.titleEl = document.getElementById('sheet-title');
    this.bodyWrap = document.getElementById('sheet-body-wrap');
    this.bodyEl = document.getElementById('sheet-body');
    this.closeBtn = document.getElementById('btn-sheet-close');
    this.isOpen = false;

    this.closeBtn.addEventListener('click', () => this.close());
    this.backdrop.addEventListener('click', (e) => {
      if (e.target === this.backdrop) this.close();
    });
    gestures.bindSheetSwipeClose(this.handle, this.sheetEl, () => this.close());
  }

  open(title, contentNodes) {
    this.isOpen = true;
    this.titleEl.textContent = title;
    clearNode(this.bodyEl);
    for (const node of contentNodes) {
      if (node) this.bodyEl.appendChild(node);
    }
    this.backdrop.classList.remove('is-hidden');
    this.backdrop.setAttribute('aria-hidden', 'false');
    const sb = bindCustomScrollbar(this.bodyWrap);
    this.bodyEl.scrollTop = 0;
    if (sb) requestAnimationFrame(() => sb.sync());
  }

  close() {
    this.isOpen = false;
    this.backdrop.classList.add('is-hidden');
    this.backdrop.setAttribute('aria-hidden', 'true');
    clearNode(this.bodyEl);
  }

  // 仲間詳細・AI方針・限界突破
  openUnitDetail(unitId) {
    const def = UNIT_MAP[unitId];
    const u = this.store.state.units[unitId];
    if (!def || !u) return;

    const slotIdx = this.store.state.party.indexOf(unitId);
    const stats = this.store.computeUnitStats(unitId, slotIdx);
    const lvCost = this.store.getUnitLevelCost(unitId);
    const starCost = this.store.getUnitStarCost(unitId);
    const relics = this.store.getUnitRelics(unitId);

    const headBlock = el('div', { className: 'sheet-block' },
      el('div', { className: 'sheet-block-title', text: `${def.name} ｜ ${ASPECTS[def.aspect].name}・${def.role} ｜ Lv.${u.lv} ★${u.stars}` }),
      el('div', { className: 'stat-grid-2' },
        this._kv('最大HP', formatNum(stats.maxHp)),
        this._kv('攻撃力', formatNum(stats.atk)),
        this._kv('防御力', formatNum(stats.def)),
        this._kv('行動速度', String(stats.spd)),
        this._kv('会心率', `${Math.round(stats.critRate)}%`),
        this._kv('会心倍率', `${Math.round(stats.critDmg)}%`),
        this._kv('反撃率', `${Math.round(stats.counterChance * 100)}%`),
        this._kv('吸血率', `${Math.round(stats.lifesteal * 100)}%`)
      ),
      el('div', { className: 'preset-row' },
        el('button', {
          type: 'button',
          className: 'mini-btn btn-gold',
          text: `Lv強化 (${formatNum(lvCost)}晶)`,
          on: {
            click: () => {
              if (this.store.levelUpUnit(unitId, 1) > 0) {
                this.battle.syncStatsOnly();
                this.openUnitDetail(unitId);
              } else this.notify('霊晶が不足しています');
            }
          }
        }),
        el('button', {
          type: 'button',
          className: 'mini-btn btn-gold',
          text: u.stars >= 10 ? '星ランク最大' : `限界突破 (${formatNum(starCost)}屑)`,
          on: {
            click: () => {
              if (this.store.promoteUnit(unitId)) {
                this.battle.syncStatsOnly();
                this.notify(`${def.name}の星ランクが★${u.stars}になりました！`);
                this.openUnitDetail(unitId);
              } else this.notify('星屑不足または最大ランクです');
            }
          }
        })
      )
    );

    const skillBlock = el('div', { className: 'sheet-block' },
      el('div', { className: 'sheet-block-title', text: '技・奥義・固有特性' }),
      el('div', { className: 'card-desc', text: `【通常技】${def.skillName}：${def.skillDesc}` }),
      el('div', { className: 'card-desc', text: `【固有奥義】${def.ultName}：${def.ultDesc}` }),
      el('div', { className: 'card-desc', text: `【固有特性】${def.passive}` })
    );

    // 作戦AIカスタム
    const aiRow = el('div', { className: 'pill-group' });
    for (const m of AI_MODES) {
      aiRow.appendChild(el('button', {
        type: 'button',
        className: `mini-btn${u.aiMode === m.id ? ' is-active' : ''}`,
        text: m.name,
        on: {
          click: () => {
            this.store.setUnitAiMode(unitId, m.id);
            this.notify(`${def.name}の行動指針を「${m.name}」へ変更`);
            this.openUnitDetail(unitId);
          }
        }
      }));
    }
    const aiCur = AI_MODES.find((m) => m.id === u.aiMode) || AI_MODES[0];
    const aiBlock = el('div', { className: 'sheet-block' },
      el('div', { className: 'sheet-block-title', text: '個別行動指針' }),
      aiRow,
      el('div', { className: 'card-desc', text: aiCur.desc })
    );

    const equipBlock = el('div', { className: 'sheet-block' },
      el('div', { className: 'sheet-block-title', text: `装備遺物(${relics.length}/3) ・ 刻印(${u.circuits.filter(Boolean).length}/3)` }),
      el('div', {
        className: 'card-desc',
        text: relics.length > 0
          ? relics.map((r) => `[${getRelicSlotName(r.slot)}] ${r.name}+${r.lv}`).join(' / ')
          : '装着中の遺物なし'
      }),
      el('div', {
        className: 'card-desc',
        text: stats.activeSets.length > 0
          ? `発動セット：${stats.activeSets.map((s) => `${s.name}(${s.bonus2})`).join(' / ')}`
          : '同組の遺物を2つ装着するとセット効果が発動します'
      }),
      el('div', {
        className: 'card-desc',
        text: u.circuits.some(Boolean)
          ? `刻印：${u.circuits.filter(Boolean).map((id) => CIRCUIT_MAP[id]?.name).join(' / ')}`
          : '装着中の戦術回路なし'
      })
    );

    this.open(`${def.name} の詳細`, [headBlock, skillBlock, aiBlock, equipBlock]);
  }

  // 遺物詳細・強化・保護・分解
  openRelicDetail(relicId) {
    const r = this.store.state.relics.find((x) => x.id === relicId);
    if (!r) {
      this.close();
      return;
    }
    const rar = RELIC_RARITIES[r.tier - 1] || RELIC_RARITIES[0];
    const setObj = getRelicSet(r.setId);
    const upCost = getRelicUpgradeCost(r);
    const dustVal = getRelicDustValue(r);
    const mainLabel = r.mainStat === 'atk' ? '攻撃力' : r.mainStat === 'hp' ? '最大HP' : '防御力';

    const infoBlock = el('div', { className: 'sheet-block' },
      el('div', { className: 'sheet-block-title', text: `${r.name} +${r.lv} (${rar.name}・${getRelicSlotName(r.slot)})` }),
      this._kv('主能力', `${mainLabel} +${formatNum(getRelicMainValue(r))}`),
      this._kv('組効果(2部位)', `${setObj.name}：${setObj.bonus2}`),
      this._kv('装備状態', r.equippedBy ? `${UNIT_MAP[r.equippedBy].name}が装備中` : '未装備'),
      ...r.subs.map((s) => this._kv(`副特性:${s.label}`, `+${s.val}`))
    );

    const actions = el('div', { className: 'preset-row' },
      el('button', {
        type: 'button',
        className: 'mini-btn btn-gold',
        text: r.lv >= 20 ? '強化最大' : `強化 (${formatNum(upCost)}晶)`,
        on: {
          click: () => {
            if (this.store.upgradeRelic(r.id)) {
              this.battle.syncStatsOnly();
              this.notify(`${r.name}を+${r.lv}へ強化しました`);
              this.openRelicDetail(r.id);
            } else this.notify('霊晶不足または最大強化済みです');
          }
        }
      }),
      el('button', {
        type: 'button',
        className: `mini-btn${r.locked ? ' is-active' : ''}`,
        text: r.locked ? '保護中' : '保護する',
        on: {
          click: () => {
            this.store.toggleRelicLock(r.id);
            this.openRelicDetail(r.id);
          }
        }
      }),
      el('button', {
        type: 'button',
        className: 'mini-btn btn-danger',
        text: `分解 (+${dustVal}屑)`,
        on: {
          click: () => {
            if (r.locked || r.equippedBy) {
              this.notify('保護中または装備中の遺物は分解できません');
              return;
            }
            const g = this.store.dismantleRelic(r.id);
            if (g > 0) {
              this.notify(`遺物を分解し星屑+${g}を獲得しました`);
              this.close();
            }
          }
        }
      })
    );

    this.open('遺物詳細・強化', [infoBlock, actions]);
  }

  // 案内・辞典・設定・記録引継ぎ
  openGuideAndMenu(mode = 'guide') {
    const tabBar = el('div', { className: 'pill-group' },
      el('button', {
        type: 'button',
        className: `mini-btn${mode === 'guide' ? ' is-active' : ''}`,
        text: '操作と世界辞典',
        on: { click: () => this.openGuideAndMenu('guide') }
      }),
      el('button', {
        type: 'button',
        className: `mini-btn${mode === 'transfer' ? ' is-active' : ''}`,
        text: '記録の出力・復元',
        on: { click: () => this.openGuideAndMenu('transfer') }
      }),
      el('button', {
        type: 'button',
        className: `mini-btn${mode === 'settings' ? ' is-active' : ''}`,
        text: '設定',
        on: { click: () => this.openGuideAndMenu('settings') }
      })
    );

    const nodes = [tabBar];

    if (mode === 'guide') {
      for (const sec of GUIDE_SECTIONS) {
        nodes.push(el('div', { className: 'sheet-block' },
          el('div', { className: 'sheet-block-title', text: sec.title }),
          ...sec.items.map((txt) => el('div', { className: 'card-desc', text: txt }))
        ));
      }
    } else if (mode === 'transfer') {
      const codeArea = el('textarea', {
        className: 'sheet-textarea',
        placeholder: 'ここに記録コードを貼り付けて復元、または出力ボタンで現在記録を生成'
      });
      nodes.push(el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: '署名付き記録コード' }),
        el('div', { className: 'card-desc', text: '現在の探索記録を安全な署名付きコードとして出力・復元できます。' }),
        codeArea,
        el('div', { className: 'preset-row' },
          el('button', {
            type: 'button',
            className: 'mini-btn btn-gold',
            text: '現在記録を出力',
            on: {
              click: () => {
                const code = this.store.exportCode();
                codeArea.value = code;
                if (navigator.clipboard?.writeText) {
                  navigator.clipboard.writeText(code).catch(() => {});
                }
                this.notify('記録コードを生成しました');
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'mini-btn',
            text: 'コードから復元',
            on: {
              click: () => {
                const res = this.store.importCode(codeArea.value);
                if (res.ok) {
                  this.battle.rebuildPartyInBattle();
                  this.battle.initWave(true);
                  this.notify('記録を正常に復元しました！');
                  this.close();
                } else {
                  this.notify(res.reason || '復元に失敗しました');
                }
              }
            }
          })
        )
      ));
    } else {
      const st = this.store.state;
      nodes.push(el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: '戦術自動化設定' }),
        el('div', { className: 'preset-row' },
          el('button', {
            type: 'button',
            className: `mini-btn${st.autoOverdrive ? ' is-active' : ''}`,
            text: st.autoOverdrive ? '共鳴解放：自動' : '共鳴解放：手動予約',
            on: {
              click: () => {
                st.autoOverdrive = !st.autoOverdrive;
                this.store.saveNow();
                this.openGuideAndMenu('settings');
              }
            }
          }),
          el('button', {
            type: 'button',
            className: 'mini-btn',
            text: '手動保存',
            on: {
              click: () => {
                this.store.saveNow();
                this.notify('記録を安全に保存しました');
              }
            }
          })
        )
      ));
      nodes.push(el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: '記録の初期化' }),
        el('div', { className: 'card-desc', text: '現在の記録をすべて消去し最初からやり直します。' }),
        el('button', {
          type: 'button',
          className: 'mini-btn btn-danger',
          text: '記録を初期化する（確認）',
          on: {
            click: () => this._openResetConfirm()
          }
        })
      ));
    }

    this.open('案内・辞典・設定', nodes);
  }

  _openResetConfirm() {
    this.open('記録初期化の確認', [
      el('div', { className: 'sheet-block' },
        el('div', { className: 'card-desc', text: '本当にすべての記録を初期化しますか？この操作は取り消せません。' }),
        el('div', { className: 'preset-row' },
          el('button', { type: 'button', className: 'mini-btn', text: 'やめる', on: { click: () => this.close() } }),
          el('button', {
            type: 'button',
            className: 'mini-btn btn-danger',
            text: '初期化する',
            on: {
              click: () => {
                this.store.resetAll();
                this.battle.rebuildPartyInBattle();
                this.battle.initWave(true);
                this.notify('記録を初期化しました');
                this.close();
              }
            }
          })
        )
      )
    ]);
  }

  openPresetManager(onUpdated) {
    const st = this.store.state;
    const rows = [0, 1, 2].map((i) => {
      const p = st.presets[i];
      return el('div', { className: 'list-card' },
        el('div', { className: 'card-main' },
          el('div', { className: 'card-name', text: `戦術構成 ${i + 1}` }),
          el('div', {
            className: 'card-desc',
            text: p ? p.party.filter(Boolean).map((id) => UNIT_MAP[id]?.name).join('・') : '未登録'
          })
        ),
        el('div', { className: 'card-controls' },
          el('button', {
            type: 'button',
            className: 'mini-btn btn-gold',
            text: '現在編成で保存',
            on: {
              click: () => {
                this.store.savePreset(i);
                this.notify(`戦術構成${i + 1}を上書き保存しました`);
                onUpdated?.();
                this.openPresetManager(onUpdated);
              }
            }
          })
        )
      );
    });
    this.open('戦術構成の管理', rows);
  }

  openAscensionConfirm(gain, onConfirm) {
    this.open('位相昇華の実行確認', [
      el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: `獲得予定：異核 +${gain}` }),
        el('div', { className: 'card-desc', text: '現在層を第1層へ戻す代わりに、星図盤を永続強化する「異核」を獲得します。' }),
        el('div', { className: 'card-desc', text: '解放済みの仲間・レベル・遺物・刻印・実績・星図盤はすべて保持されます。' }),
        el('div', { className: 'preset-row' },
          el('button', { type: 'button', className: 'mini-btn', text: '戻る', on: { click: () => this.close() } }),
          el('button', {
            type: 'button',
            className: 'mini-btn btn-gold',
            text: `昇華を実行 (+${gain}核)`,
            on: {
              click: () => {
                onConfirm();
                this.close();
              }
            }
          })
        )
      )
    ]);
  }

  openOfflineReward(reward, onClaimed) {
    if (reward.anomaly) {
      this.open('時刻整合の確認', [
        el('div', { className: 'sheet-block' },
          el('div', { className: 'card-desc', text: '端末時刻の巻き戻しが検知されたため、今回の離席収集は見送られました。通常の探索はそのまま継続できます。' }),
          el('button', {
            type: 'button',
            className: 'mini-btn btn-gold',
            text: '確認',
            on: {
              click: () => {
                this.store.claimOfflineReward();
                this.close();
              }
            }
          })
        )
      ]);
      return;
    }

    this.open('離席中の自動収集報告', [
      el('div', { className: 'sheet-block' },
        el('div', { className: 'sheet-block-title', text: `経過時間：${formatDuration(reward.seconds)}` }),
        this._kv('収集した霊晶', `+${formatNum(reward.crystal)}`),
        this._kv('収集した星屑', `+${formatNum(reward.dust)}`),
        this._kv('発見した遺物', `+${reward.relics}個`),
        el('button', {
          type: 'button',
          className: 'btn-primary',
          text: 'すべて受け取る',
          on: {
            click: () => {
              this.store.claimOfflineReward();
              onClaimed?.();
              this.notify('離席中の収集報酬を受け取りました！');
              this.close();
            }
          }
        })
      )
    ]);
  }

  _kv(k, v) {
    return el('div', { className: 'stat-kv' },
      el('span', { className: 'stat-k', text: k }),
      el('span', { className: 'stat-v', text: v })
    );
  }
}
