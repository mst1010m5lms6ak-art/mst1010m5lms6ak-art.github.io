// Dedicated Independent Settings & Help Tab ("設定") v2 Overhaul
// - 100% Spec-Aligned Help Copy ("六つの戦場", "七つの鍛錬")
// - Rich Record Progress Summary in Upper Half (Zero Empty Space!)
// - Exact SE Volume Preset Sync (Default 75%)

import { QUALITIES } from '../config/constants.js';
import { CHARACTERS } from '../data/characters.js';
import { ENEMIES } from '../data/enemies.js';
import { ALL_NORMAL_STAGES } from '../data/stages.js';
import { store, describeAutoSellRule, getRankExpNeeded, getMaxAutoRuns } from '../core/state.js';
import { exportSignedBackup, importSignedBackup } from '../core/storage.js';
import { sound } from '../core/audio.js';
import {
  el,
  clearNode,
  fmtNum,
  createScrollList,
  showToast,
  openSplitOverlay
} from './dom.js';

const HELP_TOPICS = [
  {
    id: 'battle',
    title: '戦闘・行動順・ボス戦',
    body: '戦闘は状況と戦術方針（均衡・猛攻・堅守・制圧）に応じて最適な技と対象を選ぶ完全自動指揮で進みます。攻撃中も全ユニットの行動ゲージは途切れず進み、満ちた順に行動順バーへ並んで1体ずつ技を放ちます。戦闘中の「状態一覧」タブから全バフ・デバフを確認できます。首領ステージでは最終波に首領1体が現れます。'
  },
  {
    id: 'auto',
    title: '自動周回と自動売却',
    body: '通常エリアとレイドでは、出撃前の準備中に自動周回の入切を選べます。自動周回の進行中は途中で終了予約を入れることができ、実行中の一戦を終えてから累計リザルトがまとまります。自動売却を有効にすると指定品質（粗悪〜逸品）以下のドロップ装備を自動で金貨へ換金でき、最高品質「神話」は常時保護されます。'
  },
  {
    id: 'growth',
    title: '七つの鍛錬と扉Ⅰ〜Ⅶ',
    body: '仲間は育成の自由度を重視しています。扉Ⅰ〜Ⅶ（欠片と鍵石による段階超越）・刻印（着脱自在の能力彫刻）・紋章（戦闘条件トリガー）・聖脈（無料再配分できる三系統ノード）・刺青（利点と代償を刻む異能）・愛用品（欠片解放・扉Ⅳで真価）・汎用アビリティ（最大3枠）を自在に組み合わせて戦術を築けます。'
  },
  {
    id: 'equip',
    title: '装備品質とセット効果',
    body: '装備は武器・防具・装飾の3部位で構成され、同じ銘を2部位・3部位揃えると強力なセット効果が発動します。入手時に粗悪・普通・上質・名品・逸品・神話の6段階品質が定まり、高品質ほど希少で性能倍率が高まります。他キャラ装備中の品もワンタップで付け替え可能です。'
  },
  {
    id: 'pve',
    title: '六つの領域と仲間の加入経路',
    body: '通常エリア・塔Ⅰ〜Ⅴ(各100F)・レイド(LV1〜10)・闘技場(登録戦力連動の3隊選択)・特殊訓練場(出撃制限)・総力戦(最大3部隊・ダメージ予測対応)の六つの領域があります。仲間は初期加入のほか、確定ドロップの召喚素材で行う境界召喚、塔100F制覇報酬、総力戦スコア報酬、闘技場メダル交換で集まります。'
  },
  {
    id: 'rank',
    title: 'プレイヤーRANKと記録管理',
    body: '勝利でRANKが上がると全仲間の基礎能力が底上げされ、自動周回の上限回数や昇格報酬も増えます。進行記録は端末内へ署名付きで自動保存され、記録符号の書き出しと署名検証付き復元をいつでも行えます。'
  }
];

export class SettingsView {
  constructor(app) {
    this.app = app;
    this.subTab = 'settings';
    this.selectedHelpId = 'battle';
  }

  render(upperHost, lowerHost) {
    this.renderUpper(upperHost);
    this.renderLower(lowerHost);
  }

  renderUpper(host) {
    clearNode(host);
    const st = store.state;
    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '5px' } });

    if (this.subTab === 'help') {
      const topic = HELP_TOPICS.find((t) => t.id === this.selectedHelpId) || HELP_TOPICS[0];
      wrap.appendChild(el('span', { class: 'slab-title', style: { fontSize: '14.5px' }, text: `案内書：${topic.title}` }));
      wrap.appendChild(el('div', {
        class: 'slab-panel',
        style: { flex: '1 1 auto', fontSize: '11.5px', lineHeight: '1.58', color: '#eee8dc' },
        text: topic.body
      }));
    } else if (this.subTab === 'autosell') {
      wrap.appendChild(el('span', { class: 'slab-title', style: { fontSize: '14.5px' }, text: '自動売却 現在の適用内容' }));
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'center', gap: '6px' } }, [
        el('div', { style: { fontSize: '13px', fontWeight: '700', color: '#f3e4c0' }, text: describeAutoSellRule(st.autoSell) }),
        el('div', { class: 'orn-divider' }, [el('span', { class: 'orn-divider-gem' })]),
        el('div', { class: 'text-muted', text: '通常エリア周回などでドロップした装備が条件に一致した場合、所持枠を使わず即座に金貨へ換金されます。最高品質「神話」と装備中アイテムは常に保護されます。' })
      ]));
    } else {
      const needExp = getRankExpNeeded(st.rank);
      const expPct = Math.min(100, Math.round((st.rankExp / needExp) * 100));
      const maxTowerSum = Object.values(st.progress.towerCleared).reduce((a, b) => a + b, 0);

      wrap.appendChild(el('span', { class: 'slab-title', style: { fontSize: '14.5px' }, text: '踏破記録・環境設定' }));
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { gap: '4px' } }, [
        el('div', { class: 'row-between num' }, [
          el('strong', { style: { color: '#f2e2bc' }, text: `プレイヤーRANK ${st.rank}` }),
          el('span', { class: 'text-accent', style: { fontSize: '11px' }, text: `次RANKまで ${fmtNum(needExp - st.rankExp)} EXP` })
        ]),
        el('div', { class: 'progress-track' }, [el('div', { class: 'progress-fill', style: { width: `${expPct}%` } })]),
        el('div', { class: 'row-between num text-muted' }, [
          el('span', { text: `RANK基礎恩恵：全能力 +${((st.rank - 1) * 1.5).toFixed(1)}%` }),
          el('span', { text: `自動周回上限：${getMaxAutoRuns(st.rank)}周` })
        ])
      ]));
      wrap.appendChild(el('div', { class: 'stat-grid-3 num' }, [
        el('div', { class: 'stat-cell' }, [el('span', { text: '通常' }), el('strong', { text: `${st.progress.clearedNormal.length}/${ALL_NORMAL_STAGES.length}` })]),
        el('div', { class: 'stat-cell' }, [el('span', { text: '塔累計' }), el('strong', { text: `${maxTowerSum}/500F` })]),
        el('div', { class: 'stat-cell' }, [el('span', { text: '仲間' }), el('strong', { text: `${Object.keys(st.ownedChars).length}/${CHARACTERS.length}` })]),
        el('div', { class: 'stat-cell' }, [el('span', { text: '遭遇敵' }), el('strong', { text: `${st.progress.seenEnemies.length}/${ENEMIES.length}` })]),
        el('div', { class: 'stat-cell' }, [el('span', { text: '装備枠' }), el('strong', { text: `${st.inventory.length}/300` })]),
        el('div', { class: 'stat-cell' }, [el('span', { text: 'SE音量' }), el('strong', { text: st.settings.seMuted ? '無音' : `${Math.round(st.settings.seVolume * 100)}%` })])
      ]));
      const docLabel = ({ balanced: '均衡指揮', assault: '猛攻優先', guard: '堅守優先', control: '制圧優先' })[st.doctrine || 'balanced'];
      const docDesc = ({
        balanced: '攻守・回復・妨害をバランス良く配分',
        assault: '火力技・攻撃強化を最優先し短期決戦',
        guard: '早めの回復・防壁・挑発維持で耐久重視',
        control: '気絶・凍結・沈黙・防御↓の維持を優先'
      })[st.doctrine || 'balanced'];
      const raidMatSum = Object.values(st.resources.raidMats || {}).reduce((a, b) => a + b, 0);
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-evenly', gap: '4px' } }, [
        el('div', { class: 'row-between', style: { fontSize: '11px' } }, [
          el('span', { style: { color: '#dfc082', fontWeight: '700' }, text: '自動売却・指揮方針' }),
          el('span', { class: 'tag-pill tag-rar-R', text: `現在方針：${docLabel}` })
        ]),
        el('div', { style: { fontSize: '10.5px', color: '#efe6d5' }, text: describeAutoSellRule(st.autoSell) }),
        el('div', { style: { fontSize: '10px', color: '#c2b6a0' }, text: `指揮効果：${docDesc}` }),
        el('div', { class: 'stat-grid-3 num', style: { marginTop: '1px' } }, [
          el('div', { class: 'stat-cell' }, [el('span', { text: '聖脈晶' }), el('strong', { text: fmtNum(st.resources.veinMat) })]),
          el('div', { class: 'stat-cell' }, [el('span', { text: '扉鍵石' }), el('strong', { text: fmtNum(st.resources.gateStone) })]),
          el('div', { class: 'stat-cell' }, [el('span', { text: 'レイド素材' }), el('strong', { text: fmtNum(raidMatSum) })])
        ]),
        el('div', { class: 'row-between text-muted', style: { fontSize: '10px', borderTop: '1px solid #2b303c', paddingTop: '3px' } }, [
          el('span', { text: '記録保護：暗号署名検証・自動保存稼働中' }),
          el('span', { class: 'num', text: `最高総力戦 ${fmtNum(st.progress.totalWarBestScore)}` })
        ])
      ]));
    }

    host.appendChild(wrap);
  }

  renderLower(host) {
    clearNode(host);
    const st = store.state;
    const root = el('div', { class: 'col-gap', style: { height: '100%', gap: '5px' } });

    root.appendChild(el('div', { class: 'subtab-row' }, [
      { id: 'settings', label: '音響・案内' },
      { id: 'autosell', label: '自動売却' },
      { id: 'help', label: 'ヘルプ' },
      { id: 'data', label: '記録管理' }
    ].map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.subTab === t.id ? ' is-active' : ''}`,
        text: t.label,
        onclick: () => { sound.play('tab'); this.subTab = t.id; this.app.renderCurrentTab(); }
      })
    )));

    if (this.subTab === 'settings') {
      root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between', gap: '6px' } }, [
        el('div', { class: 'col-gap', style: { gap: '6px' } }, [
          el('div', { class: 'row-between' }, [
            el('span', { style: { fontWeight: '700' }, text: '効果音（SE）' }),
            el('button', {
              type: 'button',
              class: `btn-ceremonial btn-sm${!st.settings.seMuted ? ' btn-brass' : ''}`,
              text: st.settings.seMuted ? 'ミュート中' : '再生 ON',
              onclick: () => {
                st.settings.seMuted = !st.settings.seMuted;
                sound.setConfig(st.settings.seVolume, st.settings.seMuted);
                if (!st.settings.seMuted) sound.play('confirm');
                store.scheduleSave();
                this.app.renderCurrentTab();
              }
            })
          ]),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('span', { class: 'text-muted', text: '音量段階' }),
            el('div', { class: 'subtab-row', style: { marginBottom: '0' } },
              [0.25, 0.5, 0.75, 1.0].map((v) =>
                el('button', {
                  type: 'button',
                  class: `subtab-btn num${!st.settings.seMuted && Math.abs(st.settings.seVolume - v) < 0.08 ? ' is-active' : ''}`,
                  text: `${Math.round(v * 100)}%`,
                  onclick: () => {
                    st.settings.seVolume = v;
                    st.settings.seMuted = false;
                    sound.setConfig(v, false);
                    sound.play('tap');
                    store.scheduleSave();
                    this.app.renderCurrentTab();
                  }
                })
              )
            )
          ]),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('span', { class: 'text-muted', text: '効果音の試聴（音量確認）' }),
            el('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '4px' } }, [
              { id: 'hit', label: '斬撃' },
              { id: 'crit', label: '会心' },
              { id: 'heal', label: '癒し' },
              { id: 'gateOpen', label: '開門' }
            ].map((se) =>
              el('button', {
                type: 'button', class: 'btn-ceremonial btn-xs', text: se.label,
                onclick: () => { sound.play(se.id); showToast(`効果音「${se.label}」を再生しました`); }
              })
            ))
          ]),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('span', { class: 'text-muted', text: '既定の戦術方針' }),
            el('div', { class: 'subtab-row', style: { marginBottom: '0' } }, [
              { id: 'balanced', label: '均衡' },
              { id: 'assault', label: '猛攻' },
              { id: 'guard', label: '堅守' },
              { id: 'control', label: '制圧' }
            ].map((d) =>
              el('button', {
                type: 'button',
                class: `subtab-btn${(st.doctrine || 'balanced') === d.id ? ' is-active' : ''}`,
                text: d.label,
                onclick: () => { sound.play('tap'); st.doctrine = d.id; store.scheduleSave(); this.app.renderCurrentTab(); }
              })
            ))
          ])
        ]),
        el('div', { class: 'grid-2' }, [
          el('button', { type: 'button', class: 'btn-ceremonial', text: 'チュートリアルを見る', onclick: () => { sound.play('tap'); this.app.openTutorial(true); } }),
          el('button', { type: 'button', class: 'btn-ceremonial', text: 'タイトルへ戻る', onclick: () => { sound.play('tap'); this.app.showTitleScreen(); } })
        ])
      ]));
    } else if (this.subTab === 'autosell') {
      root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
        el('div', { class: 'col-gap', style: { gap: '8px' } }, [
          el('div', { class: 'row-between' }, [
            el('span', { style: { fontWeight: '700' }, text: 'ドロップ時の自動売却' }),
            el('button', {
              type: 'button',
              class: `btn-ceremonial btn-sm${st.autoSell.enabled ? ' btn-primary' : ''}`,
              text: st.autoSell.enabled ? '自動売却 ON' : '自動売却 OFF',
              onclick: () => { sound.play('confirm'); st.autoSell.enabled = !st.autoSell.enabled; store.scheduleSave(); this.app.renderCurrentTab(); }
            })
          ]),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('span', { class: 'text-muted', text: '自動売却する上限品質（最高品質「神話」は常時保護）' }),
            el('div', { class: 'grid-3' },
              QUALITIES.slice(0, 5).map((q) =>
                el('button', {
                  type: 'button',
                  class: `btn-ceremonial btn-xs${st.autoSell.maxQuality === q.id ? ' btn-brass' : ''}`,
                  text: `${q.label}以下`,
                  onclick: () => { sound.play('tap'); st.autoSell.maxQuality = q.id; store.scheduleSave(); this.app.renderCurrentTab(); }
                })
              )
            )
          ]),
          el('div', { class: 'grid-2' }, [
            el('button', {
              type: 'button', class: `btn-ceremonial btn-xs${st.autoSell.protectRaid ? ' btn-brass' : ''}`,
              text: st.autoSell.protectRaid ? 'レイド装備：保護中' : 'レイド装備：売却対象',
              onclick: () => { sound.play('tap'); st.autoSell.protectRaid = !st.autoSell.protectRaid; store.scheduleSave(); this.app.renderCurrentTab(); }
            }),
            el('button', {
              type: 'button', class: `btn-ceremonial btn-xs${st.autoSell.protectArena ? ' btn-brass' : ''}`,
              text: st.autoSell.protectArena ? '闘技場装備：保護中' : '闘技場装備：売却対象',
              onclick: () => { sound.play('tap'); st.autoSell.protectArena = !st.autoSell.protectArena; store.scheduleSave(); this.app.renderCurrentTab(); }
            })
          ])
        ]),
        el('div', { class: 'text-muted', text: '設定は即座に保存され、次回ドロップから適用されます。' })
      ]));
    } else if (this.subTab === 'help') {
      const list = el('div', { class: 'entity-list' },
        HELP_TOPICS.map((t) =>
          el('button', {
            type: 'button',
            class: `entity-row${this.selectedHelpId === t.id ? ' is-selected' : ''}`,
            style: { minHeight: '40px', padding: '4px 8px' },
            dataset: { hid: t.id },
            onclick: () => {
              sound.play('tap');
              this.selectedHelpId = t.id;
              this.app.renderUpperOnly();
              for (const child of list.children) child.classList.toggle('is-selected', child.dataset.hid === t.id);
            }
          }, [el('span', { class: 'entity-name', text: t.title })])
        )
      );
      root.appendChild(createScrollList('settings_help_list', list).wrap);
    } else {
      root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
        el('div', { class: 'col-gap', style: { gap: '6px' } }, [
          el('div', { class: 'text-muted', text: '進行データには改ざん防止の暗号署名が付与されています。端末移行や保全には記録符号をご利用ください。' }),
          el('button', {
            type: 'button', class: 'btn-ceremonial btn-brass', text: '署名付き記録符号を書き出す',
            onclick: async () => {
              sound.play('confirm');
              const code = await exportSignedBackup(store.state);
              this.openBackupOverlay('export', code);
            }
          }),
          el('button', {
            type: 'button', class: 'btn-ceremonial', text: '記録符号から復元する',
            onclick: () => { sound.play('tap'); this.openBackupOverlay('import', ''); }
          })
        ]),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-danger', text: '記録を最初からやり直す（初期化）',
          onclick: () => { sound.play('error'); this.openResetConfirmOverlay(); }
        })
      ]));
    }

    host.appendChild(root);
  }

  openBackupOverlay(mode, initialCode) {
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: mode === 'export' ? '記録符号の書き出し' : '記録符号からの復元' }),
          el('div', { class: 'slab-panel text-muted', text: mode === 'export'
            ? '改ざん防止署名を含む記録符号を生成しました。コピーして安全な場所へ保管してください。'
            : '保管しておいた記録符号を貼り付けて復元します。署名が一致しない符号は安全のため拒否されます。'
          })
        ]));
      },
      (low, close) => {
        const ta = el('textarea', {
          class: 'search-input',
          style: { width: '100%', height: '110px', padding: '6px', resize: 'none', fontSize: '10px', flex: '1 1 auto' },
          readOnly: mode === 'export',
          value: initialCode,
          placeholder: mode === 'import' ? 'ここに記録符号を貼り付け' : ''
        });
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          ta,
          el('div', { class: 'grid-2' }, [
            el('button', { type: 'button', class: 'btn-ceremonial', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            mode === 'export'
              ? el('button', {
                  type: 'button', class: 'btn-ceremonial btn-primary', text: 'コピーする',
                  onclick: async () => {
                    try {
                      await navigator.clipboard.writeText(ta.value);
                      sound.play('confirm');
                      showToast('記録符号をコピーしました');
                    } catch {
                      ta.select();
                      showToast('選択欄から手動でコピーしてください');
                    }
                  }
                })
              : el('button', {
                  type: 'button', class: 'btn-ceremonial btn-primary', text: '検証して復元',
                  onclick: async () => {
                    try {
                      const data = await importSignedBackup(ta.value);
                      store.state = store.migrateState(data);
                      await store.saveNow();
                      sound.play('gateOpen');
                      showToast('署名検証に成功し、記録を復元しました');
                      close();
                      this.app.renderCurrentTab();
                    } catch (err) {
                      sound.play('error');
                      showToast(err.message || '復元に失敗しました');
                    }
                  }
                })
          ])
        ]));
      }
    );
  }

  openResetConfirmOverlay() {
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { color: '#e36559', fontSize: '16px' }, text: '記録初期化の最終確認' }),
          el('div', { class: 'slab-panel text-muted', text: '現在の仲間・装備・塔到達階・育成状況がすべて初期状態へ戻ります。この操作は取り消せません。' })
        ]));
      },
      (low, close) => {
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'flex-end' } }, [
          el('div', { class: 'grid-2' }, [
            el('button', { type: 'button', class: 'btn-ceremonial', text: 'やめる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', {
              type: 'button', class: 'btn-ceremonial btn-danger', text: '初期化を実行する',
              onclick: async () => {
                await store.resetAll();
                sound.play('confirm');
                close();
                showToast('記録を初期化しました');
                this.app.renderCurrentTab();
              }
            })
          ])
        ]));
      }
    );
  }
}
