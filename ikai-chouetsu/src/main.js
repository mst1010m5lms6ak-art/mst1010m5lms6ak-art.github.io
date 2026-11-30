// Main Application Controller (v2 Overhaul: Consistent Power Display, Illustrated SVG Tutorial, Zero Empty Spaces)

import { TABS } from './config/constants.js';
import { store, computePartyPower } from './core/state.js';
import { sound } from './core/audio.js';
import { el, clearNode, fmtNum, fmtCompact, showToast, openSplitOverlay } from './ui/dom.js';
import { makeIcon, makeTitleCrest, makeTutorialDiagram } from './ui/svg.js';
import { FxCanvas } from './ui/fxCanvas.js';
import { BattleView } from './ui/viewBattle.js';
import { RosterView } from './ui/viewRoster.js';
import { SummonView } from './ui/viewSummon.js';
import { CodexView } from './ui/viewCodex.js';
import { SettingsView } from './ui/viewSettings.js';

const TUTORIAL_STEPS = [
  {
    short: '操作構成',
    title: '① 見渡す戦場、親指で完結する操作盤',
    body: '戦況・キャラ詳細・ダメージ予測はすべて視認領域へ集約され、編成・育成・出撃などの操作はすべて親指の届く下段の操作盤で完結します。'
  },
  {
    short: '自動指揮',
    title: '② 戦術方針と完全自動指揮・ダメージ予測',
    body: '戦闘は状況と選んだ戦術方針（均衡・猛攻・堅守・制圧）に応じ最適な技を放つ完全自動指揮です。出撃前の戦況見立てと与ダメージ予測を確認し、通常エリアやレイドでは自動周回も活用できます。'
  },
  {
    short: '七つの鍛錬',
    title: '③ 七つの鍛錬と扉Ⅰ〜Ⅶで自在に構築',
    body: '「キャラ」タブに編成と育成を統合しています。扉Ⅰ〜Ⅶ・刻印・紋章・聖脈・刺青・愛用品・汎用アビリティと装備セットを自在に組み替え、自分だけの最強構成を編み出せます。'
  },
  {
    short: '六つの戦場',
    title: '④ 確定ドロップの召喚素材と六つの戦場',
    body: '勝利のたびに召喚素材が確定で手に入ります。通常エリア・塔Ⅰ〜Ⅴ(各100F)・レイド(LV1〜10)・闘技場・特殊訓練場・総力戦の六つの戦場へ挑み、限定仲間や希少装備を集めましょう。'
  }
];

class AppController {
  constructor() {
    this.activeTab = 'battle';
    this.fx = null;
    this.views = {};
    this.rafId = null;
    this.lastTs = 0;
    this.pausedByVisibility = false;
  }

  async boot() {
    const recovered = await store.init();
    this.registerServiceWorker();

    const crestHost = document.getElementById('title-crest-host');
    if (crestHost) {
      clearNode(crestHost);
      crestHost.appendChild(makeTitleCrest());
    }
    this.updateTitleSummary();

    this.fx = new FxCanvas(document.getElementById('fx-canvas'));
    this.views = {
      battle: new BattleView(this),
      roster: new RosterView(this),
      summon: new SummonView(this),
      codex: new CodexView(this),
      settings: new SettingsView(this)
    };

    const startBtn = document.getElementById('btn-start-game');
    startBtn.addEventListener('click', () => {
      sound.unlock();
      sound.play('confirm');
      this.enterGameShell();
    });

    this.buildTabBar();

    window.addEventListener('resize', () => this.fx.resize());
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.pausedByVisibility = true;
        if (this.rafId) {
          cancelAnimationFrame(this.rafId);
          this.rafId = null;
        }
      } else {
        this.pausedByVisibility = false;
        this.lastTs = performance.now();
        this.startLoop();
      }
    });

    window.addEventListener('pointerdown', () => sound.unlock(), { once: true });

    if (recovered) {
      showToast('破損を検知したため直前の正常戦記から復旧しました');
    }
  }

  updateTitleSummary() {
    const host = document.getElementById('title-save-summary');
    if (!host) return;
    const st = store.state;
    const pw = computePartyPower(st, st.party, st.partyPet);
    const charCnt = Object.keys(st.ownedChars).length;
    clearNode(host);
    host.appendChild(el('div', { class: 'num', text: `RANK ${st.rank} ／ 主部隊戦力 ${fmtNum(pw)} ／ 仲間 ${charCnt}体` }));
  }

  showTitleScreen() {
    if (store.inBattle) {
      sound.play('error');
      showToast('戦闘中はタイトルへ戻れません');
      return;
    }
    this.updateTitleSummary();
    document.getElementById('game-shell').classList.add('is-hidden');
    document.getElementById('title-screen').classList.remove('is-hidden');
  }

  enterGameShell() {
    document.getElementById('title-screen').classList.add('is-hidden');
    document.getElementById('game-shell').classList.remove('is-hidden');
    this.fx.resize();
    this.renderMidAnchor();
    this.renderCurrentTab();
    this.startLoop();

    if (!store.state.tutorialDone) {
      setTimeout(() => this.openTutorial(false), 180);
    }
  }

  buildTabBar() {
    const bar = document.getElementById('tab-bar');
    clearNode(bar);
    for (const t of TABS) {
      const btn = el('button', {
        type: 'button',
        class: `tab-btn${this.activeTab === t.id ? ' is-active' : ''}`,
        dataset: { tab: t.id },
        onclick: () => this.switchTab(t.id)
      }, [
        makeIcon(t.id, 18),
        el('span', { class: 'tab-label', text: t.label }),
        el('span', { class: 'tab-lock-badge is-hidden' }, [makeIcon('lock', 11)])
      ]);
      bar.appendChild(btn);
    }
  }

  updateTabLock() {
    const bar = document.getElementById('tab-bar');
    if (!bar) return;
    const locked = store.inBattle;
    for (const btn of bar.children) {
      const isCurrent = btn.dataset.tab === this.activeTab;
      const isLocked = locked && !isCurrent;
      btn.classList.toggle('is-active', isCurrent);
      btn.classList.toggle('is-locked', isLocked);
      const lockBadge = btn.querySelector('.tab-lock-badge');
      if (lockBadge) lockBadge.classList.toggle('is-hidden', !isLocked);
    }
  }

  switchTab(tabId) {
    if (tabId === this.activeTab) return;
    if (store.inBattle) {
      sound.play('error');
      showToast('戦闘中は他タブへ移動できません');
      return;
    }
    sound.play('tab');
    this.activeTab = tabId;
    if (this.views.summon && !this.views.summon.ritualRunning) {
      this.views.summon.resetRitualVisual();
    }
    this.fx.clear();
    this.updateTabLock();
    this.renderCurrentTab();
  }

  renderMidAnchor() {
    const anchor = document.getElementById('mid-anchor');
    if (!anchor) return;
    const st = store.state;
    const pw = computePartyPower(st, st.party, st.partyPet);
    clearNode(anchor);

    anchor.append(
      el('div', { class: 'anchor-group' }, [
        el('span', { class: 'metric-chip num' }, ['RANK ', el('strong', { text: st.rank })]),
        el('span', { class: 'metric-chip num' }, ['戦力 ', el('strong', { text: fmtNum(pw) })])
      ]),
      el('div', { class: 'anchor-group' }, [
        el('span', { class: 'metric-chip is-shard num' }, ['召喚 ', el('strong', { text: fmtCompact(st.resources.summonMat) })]),
        el('span', { class: 'metric-chip is-gold num' }, ['金貨 ', el('strong', { text: fmtCompact(st.resources.gold) })])
      ])
    );
  }

  renderUpperOnly() {
    const upper = document.getElementById('upper-content');
    const view = this.views[this.activeTab];
    if (!view || !upper) return;
    if (typeof view.renderUpper === 'function') {
      view.renderUpper(upper);
    } else {
      this.renderCurrentTab();
    }
  }

  renderCurrentTab() {
    const upper = document.getElementById('upper-content');
    const lower = document.getElementById('lower-work');
    const view = this.views[this.activeTab];
    this.renderMidAnchor();
    this.updateTabLock();
    if (view && upper && lower) {
      view.render(upper, lower);
    }
  }

  openTutorial(isRevisit = false) {
    let stepIdx = 0;
    const draw = (up, low, close) => {
      const s = TUTORIAL_STEPS[stepIdx];
      clearNode(up);
      up.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('div', { class: 'row-between' }, [
          el('span', { class: 'slab-title', style: { fontSize: '14.5px' }, text: 'はじめに（戦記の手引き）' }),
          el('span', { class: 'tag-pill tag-rar-SSR num', text: `${stepIdx + 1} / ${TUTORIAL_STEPS.length}` })
        ]),
        el('div', { class: 'slab-panel', style: { display: 'flex', justifyContent: 'center', padding: '6px' } }, [
          makeTutorialDiagram(stepIdx)
        ]),
        el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', gap: '3px' } }, [
          el('strong', { style: { fontSize: '12.5px', color: '#f2e2bc' }, text: s.title }),
          el('div', { style: { fontSize: '11px', color: '#efe6d5', lineHeight: '1.48' }, text: s.body })
        ])
      ]));

      clearNode(low);
      const isLast = stepIdx === TUTORIAL_STEPS.length - 1;
      low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('div', { class: 'col-gap', style: { gap: '4px' } },
          TUTORIAL_STEPS.map((stItem, idx) =>
            el('button', {
              type: 'button',
              class: `entity-row${idx === stepIdx ? ' is-selected' : ''}`,
              style: { minHeight: '38px', padding: '4px 8px' },
              onclick: () => { sound.play('tap'); stepIdx = idx; draw(up, low, close); }
            }, [
              el('span', { class: `tag-pill ${idx === stepIdx ? 'tag-rar-SSR' : 'tag-rar-N'} num`, text: `${idx + 1}` }),
              el('span', { class: 'entity-name', text: stItem.title.replace(/^[①-④]\s*/, '') })
            ])
          )
        ),
        el('div', { class: 'grid-2' }, [
          isLast
            ? el('button', {
                type: 'button', class: 'btn-ceremonial', text: '前へ',
                onclick: () => { sound.play('tap'); stepIdx -= 1; draw(up, low, close); }
              })
            : el('button', {
                type: 'button', class: 'btn-ceremonial',
                text: isRevisit ? '閉じる' : 'スキップ',
                onclick: () => { sound.play('tap'); store.state.tutorialDone = true; store.scheduleSave(); close(); }
              }),
          el('button', {
            type: 'button', class: 'btn-ceremonial btn-primary',
            text: isLast ? '戦記を始める' : '次へ',
            onclick: () => {
              sound.play('confirm');
              if (!isLast) {
                stepIdx += 1;
                draw(up, low, close);
              } else {
                store.state.tutorialDone = true;
                store.scheduleSave();
                close();
              }
            }
          })
        ])
      ]));
    };

    openSplitOverlay(
      (up) => { this._tutUp = up; },
      (low, close) => { draw(this._tutUp, low, close); }
    );
  }

  startLoop() {
    if (this.rafId || this.pausedByVisibility) return;
    this.lastTs = performance.now();
    const frame = (ts) => {
      if (this.pausedByVisibility) return;
      const dt = Math.min(0.05, Math.max(0, (ts - this.lastTs) / 1000));
      this.lastTs = ts;

      if (this.views.battle) this.views.battle.tick(dt);
      if (this.fx) this.fx.updateAndDraw(dt);
      this.rafId = requestAnimationFrame(frame);
    };
    this.rafId = requestAnimationFrame(frame);
  }

  registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }
}

const app = new AppController();
app.boot();
