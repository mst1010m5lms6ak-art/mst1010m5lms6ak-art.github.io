// アプリケーション統括：起動・SW登録・iOS同期Audioアンロック・背面inert制御・最新1件非干渉トースト・通知ドット・60fps省電力ループ
import { clearNode, el } from './security/sanitize.js';
import { gameStore, sanitizeLoadedState } from './engine/state.js';
import { combatEngine } from './engine/combat.js';
import { soundEngine } from './engine/audio.js';
import { StageCanvasRenderer } from './renderer/stageCanvas.js';
import { createNavIcon } from './renderer/icons.js';
import { UpperViewController } from './ui/upperView.js';
import { BattleTabView } from './ui/battleTab.js';
import { CharacterTabView } from './ui/characterTab.js';
import { ForgeTabView } from './ui/forgeTab.js';
import { SummonTabView } from './ui/summonTab.js';
import { CodexTabView } from './ui/codexTab.js';
import { createScrollableArea } from './ui/gestures.js';

const MAIN_TABS = [
  { id: 'battle', label: '戦闘' },
  { id: 'char', label: 'キャラ' },
  { id: 'forge', label: '工房' },
  { id: 'summon', label: '召喚' },
  { id: 'codex', label: '図鑑' },
];

class ChronicleApp {
  constructor() {
    this.store = gameStore;
    this.combat = combatEngine;
    this.activeTab = 'battle';
    this.rafId = 0;
    this.lastTs = 0;
    this.liveUiTimer = 0;
    this.autoRepeatDelay = 0;
    this.battleEndHandled = false;
    this.toastTimer = null;
    this.lastClaimableCount = 0;

    this.shellEl = document.getElementById('app-shell');
    this.upperViewportEl = document.getElementById('upper-viewport');
    this.horizonDividerEl = document.querySelector('.horizon-divider');
    this.lowerConsoleEl = document.getElementById('lower-console');
    this.canvasEl = document.getElementById('stage-canvas');
    this.upperHudEl = document.getElementById('upper-hud');
    this.horizonEl = document.getElementById('horizon-status-label');
    this.consoleBodyEl = document.getElementById('console-body');
    this.bottomNavEl = document.getElementById('bottom-nav');
    this.modalHostEl = document.getElementById('lower-modal-host');
    this.toastHostEl = document.getElementById('lower-toast-host');
    this.titleOverlayEl = document.getElementById('title-overlay');
    this.titleSummaryEl = document.getElementById('title-save-summary');
    this.titleStartBtn = document.getElementById('btn-title-start');

    this.renderer = new StageCanvasRenderer(this.canvasEl);
    this.upperView = new UpperViewController(this.upperHudEl, this.horizonEl);
    this.views = {
      battle: new BattleTabView(this),
      char: new CharacterTabView(this),
      forge: new ForgeTabView(this),
      summon: new SummonTabView(this),
      codex: new CodexTabView(this),
    };
  }

  _setMainInert(isInert) {
    for (const node of [this.upperViewportEl, this.horizonDividerEl, this.lowerConsoleEl]) {
      if (!node) continue;
      if (isInert) {
        node.setAttribute('aria-hidden', 'true');
        node.inert = true;
      } else {
        node.removeAttribute('aria-hidden');
        node.inert = false;
      }
    }
  }

  async boot() {
    this._setMainInert(true);

    const syncUnlock = () => {
      soundEngine.unlockSync();
      window.removeEventListener('pointerdown', syncUnlock, true);
      window.removeEventListener('touchend', syncUnlock, true);
    };
    window.addEventListener('pointerdown', syncUnlock, { capture: true, passive: true });
    window.addEventListener('touchend', syncUnlock, { capture: true, passive: true });

    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then((reg) => reg.update().catch(() => {}))
        .catch(() => {});
    }

    const { loaded, tamperDetected } = await this.store.init();
    this.lastClaimableCount = this.store.getClaimableMilestoneCount();
    this.applySettings();
    this.store.subscribe((_state, reason) => {
      if (reason !== 'init') {
        this.renderNav();
        this.renderAll();
      }
    });

    const s = this.store.state;
    this.titleSummaryEl.textContent = loaded
      ? `記録検出：仲間 ${Object.keys(s.roster).length}/24 ・ 本編踏破 ${s.progress.clearedStages.length}/30`
      : '新規観測データ準備完了（初期4人＋初回10連星晶＋確定スカウト印）';

    if (tamperDetected) {
      this.toast('記録の改ざんまたは破損を検知し、正常データへ復旧しました', true);
    }

    this.titleStartBtn.addEventListener('click', () => {
      soundEngine.unlockSync();
      soundEngine.playUpgrade();
      this._setMainInert(false);
      this.titleOverlayEl.classList.add('is-hidden');
      this.titleOverlayEl.setAttribute('aria-hidden', 'true');
      setTimeout(() => { this.titleOverlayEl.style.display = 'none'; }, 220);
      this.renderer.resize();
      this.renderNav();
      this.renderAll();
    });

    window.addEventListener('resize', () => this.renderer.resize(), { passive: true });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopLoop();
        this.store.saveNow();
      } else {
        this.lastTs = performance.now();
        this.startLoop();
      }
    });

    this.renderer.resize();
    this.renderNav();
    this.renderAll();
    this.startLoop();
  }

  applySettings() {
    const st = this.store.state.settings;
    soundEngine.setConfig({ muted: st.muted, volume: st.volume });
    this.renderer.setPowerSave(st.powerSave);
    this.shellEl.classList.toggle('power-save', Boolean(st.powerSave));
    this.shellEl.classList.toggle('hand-left', st.handedness === 'left');
  }

  switchTab(tabId) {
    if (this.activeTab === tabId) return;
    this.activeTab = tabId;
    this.closeModal();
    this.renderNav();
    this.renderAll();
  }

  renderNav() {
    clearNode(this.bottomNavEl);
    const claimableMs = this.store.getClaimableMilestoneCount();
    const exploreReady = this.store.getOfflineExplorationPreview().mins >= 5;

    for (const t of MAIN_TABS) {
      const hasDot = (t.id === 'codex' && claimableMs > 0) || (t.id === 'forge' && exploreReady);
      this.bottomNavEl.appendChild(el('button', {
        type: 'button',
        className: `nav-tab-btn ${this.activeTab === t.id ? 'is-active' : ''}`,
        on: { click: () => { soundEngine.playTap(); this.switchTab(t.id); } },
      }, [
        hasDot ? el('span', { className: 'notify-dot' }) : null,
        el('span', { className: 'nav-icon' }, createNavIcon(t.id, 14)),
        el('span', { text: t.label }),
        el('span', { className: 'nav-accent-dot' }),
      ]));
    }
  }

  renderLower() {
    const view = this.views[this.activeTab];
    if (view) view.render(this.consoleBodyEl);
  }

  renderAll() {
    this.renderLower();
    if (!(this.activeTab === 'battle' && this.combat.active)) {
      const codexFocus = this.views.codex.getFocus();
      this.upperView.renderStatic(this.store.state, this.activeTab, {
        codexFocus,
        codexSig: `${codexFocus.kind}:${codexFocus.id}`,
      });
    }
  }

  checkMilestoneToast() {
    const cur = this.store.getClaimableMilestoneCount();
    if (cur > this.lastClaimableCount) {
      this.toast('新たな実績報酬が「図鑑」で受取可能になりました！');
      this.renderNav();
    }
    this.lastClaimableCount = cur;
  }

  launchBattle(context) {
    const state = this.store.state;
    this.battleEndHandled = false;
    this.autoRepeatDelay = 0;
    if (state.settings.autoRepeat && this.combat.autoRepeatLeft <= 0) {
      this.combat.autoRepeatLeft = state.settings.autoRepeatTarget;
    }
    this.combat.startBattle(state, context);
    this.activeTab = 'battle';
    this.renderNav();
    this.renderLower();
    this.upperView.renderBattle(this.combat);
  }

  async restoreImportedState(rawObj) {
    this.store.state = sanitizeLoadedState(rawObj);
    await this.store.saveNow();
    this.applySettings();
    this.combat.active = false;
    this.lastClaimableCount = this.store.getClaimableMilestoneCount();
    this.renderNav();
    this.renderAll();
  }

  async resetGameData() {
    this.combat.active = false;
    this.combat.finished = false;
    this.combat.context = null;
    this.views.battle.lastResultData = null;
    this.views.summon.lastResults = null;
    await this.store.resetAllData();
    this.applySettings();
    this.lastClaimableCount = this.store.getClaimableMilestoneCount();
    this.activeTab = 'battle';
    this.renderNav();
    this.renderAll();
    this.toast('記録を初期化し、新規データで開始しました');
  }

  openLowerModal(title, contentNodes) {
    clearNode(this.modalHostEl);
    const head = el('div', { className: 'modal-head' }, [
      el('div', { className: 'modal-title', text: title }),
      el('button', {
        type: 'button', className: 'btn-vermilion', style: { minHeight: '26px', padding: '2px 10px' }, text: '閉じる',
        on: { click: () => { soundEngine.playTap(); this.closeModal(); } },
      }),
    ]);
    const { shell } = createScrollableArea(`modal_${title}`, contentNodes);
    this.modalHostEl.appendChild(head);
    this.modalHostEl.appendChild(el('div', { className: 'modal-body' }, shell));
    this.modalHostEl.hidden = false;
  }

  closeModal() {
    this.modalHostEl.hidden = true;
    clearNode(this.modalHostEl);
  }

  // 非干渉トースト：常に最新1件のみ上書き表示（重複スタックなし・下半分ボタンに一切被らない）
  toast(msg, isWarn = false) {
    clearNode(this.toastHostEl);
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastHostEl.appendChild(el('div', {
      className: `toast-pill ${isWarn ? 'is-warn' : ''}`,
      text: msg,
    }));
    this.toastTimer = setTimeout(() => {
      clearNode(this.toastHostEl);
      this.toastTimer = null;
    }, 2300);
  }

  startLoop() {
    if (this.rafId) return;
    this.lastTs = performance.now();
    const tick = (now) => {
      this.rafId = requestAnimationFrame(tick);
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTs) / 1000));
      this.lastTs = now;

      if (this.combat.active && !this.combat.finished) {
        this.combat.step(dt);
        this.renderer.ingestCombatEvents(this.combat.popVisualEvents());
        if (this.combat.finished && !this.battleEndHandled) {
          this._handleBattleFinished();
        }
      } else if (this.autoRepeatDelay > 0) {
        this.autoRepeatDelay -= dt;
        if (this.autoRepeatDelay <= 0 && this.store.state.settings.autoRepeat && this.combat.context) {
          this.launchBattle(this.combat.context);
        }
      }

      this.renderer.render(dt, {
        tab: this.activeTab,
        state: this.store.state,
        combat: this.combat,
        selectedCharId: this.store.state.ui.selectedCharId,
        pickupElement: this.store.state.settings.pickupElement,
        codexFocus: this.views.codex.getFocus(),
      });

      this.liveUiTimer += dt;
      if (this.liveUiTimer >= 0.085) {
        this.liveUiTimer = 0;
        if (this.activeTab === 'battle' && this.combat.active) {
          this.upperView.renderBattle(this.combat);
          this.views.battle.refreshLiveData(this.combat, false);
        }
      }
    };
    this.rafId = requestAnimationFrame(tick);
  }

  stopLoop() {
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
  }

  _handleBattleFinished() {
    this.battleEndHandled = true;
    const summary = this.combat.getSummary();
    let loot = null;
    if (summary.result === 'victory' || summary.result === 'sim_done') {
      loot = this.store.applyBattleVictory(this.combat.context, summary);
      this.checkMilestoneToast();
      if (this.store.state.settings.autoRepeat && (this.combat.context.mode === 'realm' || this.combat.context.mode === 'overlord')) {
        this.combat.autoRepeatLeft = Math.max(0, (this.combat.autoRepeatLeft || 1) - 1);
        if (this.combat.autoRepeatLeft > 0) {
          this.autoRepeatDelay = 1.25;
        } else {
          this.store.state.settings.autoRepeat = false;
          this.toast('指定回数の自動周回が完了しました');
        }
      }
    } else {
      this.store.recordBattleDefeat(this.combat.context);
      if (this.store.state.settings.autoRepeat) {
        this.store.state.settings.autoRepeat = false;
        this.toast('敗北したため自動周回を停止しました', true);
      }
    }
    this.views.battle.onBattleEnd(summary, loot);
    this.upperView.renderBattle(this.combat);
    this.renderNav();
  }
}

const app = new ChronicleApp();
app.boot();
