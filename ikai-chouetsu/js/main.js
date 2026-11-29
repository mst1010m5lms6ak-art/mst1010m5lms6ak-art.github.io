'use strict';

import { STANCES, UNIT_MAP } from './data/units.js';
import { GameStore } from './engine/state.js';
import { BattleEngine } from './engine/battle.js';
import { VfxCanvas } from './engine/vfx-canvas.js';
import { StageView } from './ui/stage-view.js';
import { DeckView } from './ui/deck-view.js';
import { SheetView } from './ui/sheet-view.js';
import { GestureManager } from './ui/gestures.js';
import { createIcon } from './icons.js';

// =========================================================================
// アプリケーション起動・60fps省電力ループ・イベント配線
// =========================================================================

class App {
  constructor() {
    this.store = new GameStore();
    this.started = false;
    this.rafId = null;
    this.lastFrameTime = 0;
    this.hudAccum = 0;
    this.toastTimer = null;

    this.dom = {
      titleUpper: document.getElementById('title-upper'),
      titleLower: document.getElementById('title-lower'),
      battleUpper: document.getElementById('battle-upper'),
      playLower: document.getElementById('play-lower'),
      btnStart: document.getElementById('btn-start-game'),
      btnStartLabel: document.getElementById('btn-start-label'),
      btnStartSub: document.getElementById('btn-start-sub'),
      btnTitleGuide: document.getElementById('btn-title-guide'),
      btnTitleTransfer: document.getElementById('btn-title-transfer'),
      titleSaveInfo: document.getElementById('title-save-info'),
      btnSpeed: document.getElementById('btn-quick-speed'),
      qSpeedVal: document.getElementById('q-speed-val'),
      btnStance: document.getElementById('btn-quick-stance'),
      qStanceVal: document.getElementById('q-stance-val'),
      btnAuto: document.getElementById('btn-quick-auto'),
      qAutoVal: document.getElementById('q-auto-val'),
      btnOd: document.getElementById('btn-quick-overdrive'),
      qOdK: document.getElementById('q-od-k'),
      qOdVal: document.getElementById('q-od-val'),
      btnMenu: document.getElementById('btn-quick-menu'),
      iconQMenu: document.getElementById('icon-q-menu'),
      tabBadgeArchive: document.getElementById('tab-badge-archive'),
      swipeArea: document.getElementById('deck-swipe-area'),
      ghostEl: document.getElementById('drag-ghost'),
      toastEl: document.getElementById('deck-toast'),
      vfxCanvas: document.getElementById('vfx-canvas'),
      battlefield: document.getElementById('battlefield')
    };

    if (this.dom.iconQMenu) {
      this.dom.iconQMenu.appendChild(createIcon('menu', 13));
    }

    this.gestures = new GestureManager(this.dom.ghostEl);
    this.vfx = new VfxCanvas(this.dom.vfxCanvas, this.dom.battlefield);

    this.battle = new BattleEngine(this.store, {
      onVfx: (ev) => this.vfx.spawnEvent(ev, this.battle.allies.length, this.battle.enemies.length),
      onFloat: (unit, text, cls) => this.stageView?.spawnFloat(unit, text, cls),
      onTicker: (msg) => this.stageView?.setTicker(msg),
      onBanner: (sub, main, variant) => this.stageView?.showBanner(sub, main, variant),
      onWaveChanged: () => {
        this.stageView?.rebuildMonoliths();
        this.stageView?.syncHudMeta();
      }
    });

    this.stageView = new StageView(this.store, this.battle, this.vfx);
    this.sheet = new SheetView(this.store, this.battle, this.gestures, (m) => this.showToast(m));
    this.deckView = new DeckView(this.store, this.battle, this.gestures, this.sheet, (m) => this.showToast(m));

    this._bindEvents();
    this._updateTitleInfo();
    this._syncQuickBar();
    this._registerServiceWorker();
  }

  _bindEvents() {
    this.dom.btnStart.addEventListener('click', () => this.enterGame());
    this.dom.btnTitleGuide.addEventListener('click', () => this.sheet.openGuideAndMenu('guide'));
    this.dom.btnTitleTransfer.addEventListener('click', () => {
      this.sheet.openGuideAndMenu(this.store.hasExistingSave ? 'settings' : 'transfer');
    });

    this.dom.btnSpeed.addEventListener('click', () => {
      const order = [1, 2, 4];
      const next = order[(order.indexOf(this.store.state.speed) + 1) % order.length];
      this.store.state.speed = next;
      this.store.scheduleSave();
      this._syncQuickBar();
      this.stageView.syncHudMeta();
    });

    this.dom.btnStance.addEventListener('click', () => {
      const idx = STANCES.findIndex((s) => s.id === this.store.state.stance);
      const next = STANCES[(idx + 1) % STANCES.length];
      this.store.state.stance = next.id;
      this.battle.syncStatsOnly();
      this.store.scheduleSave();
      this._syncQuickBar();
      this.stageView.syncHudMeta();
      this.showToast(`作戦方針：${next.name}（${next.desc}）`);
    });

    this.dom.btnAuto.addEventListener('click', () => {
      this.store.state.autoAdvance = !this.store.state.autoAdvance;
      this.store.scheduleSave();
      this._syncQuickBar();
      this.stageView.syncHudMeta();
      this.showToast(this.store.state.autoAdvance ? '次層への自動進行をONにしました' : '現在層の自動周回モードにしました');
    });

    this.dom.btnOd.addEventListener('click', () => {
      if (this.battle.overdrive >= 100) {
        this.battle.triggerOverdriveNow();
        this._syncQuickBar();
      } else {
        this.store.state.autoOverdrive = !this.store.state.autoOverdrive;
        this.store.scheduleSave();
        this._syncQuickBar();
        this.showToast(this.store.state.autoOverdrive ? '共鳴100%時に自動解放します' : '共鳴解放を手動待機へ切替');
      }
    });

    this.dom.btnMenu.addEventListener('click', () => this.sheet.openGuideAndMenu('guide'));

    this.gestures.bindHorizontalSwipe(this.dom.swipeArea, {
      onSwipeLeft: () => this.deckView.swipeStep(1),
      onSwipeRight: () => this.deckView.swipeStep(-1)
    });

    this.store.subscribe((reason) => {
      this.stageView.syncHudMeta();
      this._syncQuickBar();
      if (reason === 'reset_all' || reason === 'import_save') {
        this._updateTitleInfo();
      }
      if (this.gestures.isDragging) return;
      if (this.started && reason !== 'relic_gain') {
        this.deckView.render(true);
      } else if (this.started && reason === 'relic_gain' && this.deckView.activeTab === 'relics') {
        this.deckView.render(true);
      }
    });

    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.store.saveNow();
        this._stopLoop();
      } else if (this.started) {
        this.lastFrameTime = performance.now();
        this._startLoop();
      }
    });

    window.addEventListener('pagehide', () => this.store.saveNow());
    window.addEventListener('resize', () => {
      this.vfx.resize();
    });
  }

  _updateTitleInfo() {
    if (this.store.hasExistingSave) {
      const st = this.store.state;
      const members = st.party.filter(Boolean).map((id) => UNIT_MAP[id]?.name).join('・');
      this.dom.btnStartLabel.textContent = '探索を再開する';
      this.dom.btnStartSub.textContent = `第${st.realmLayer}層 W${st.wave}/5（最高第${st.maxLayer}層）`;
      this.dom.btnTitleTransfer.textContent = '記録管理・初期化';
      this.dom.titleSaveInfo.textContent = `部隊:${members} ｜ 撃破${st.stats.kills} ｜ 昇華${st.ascensions}回`;
    } else {
      this.dom.btnStartLabel.textContent = '境界へ踏み出す';
      this.dom.btnStartSub.textContent = 'タップして開始';
      this.dom.btnTitleTransfer.textContent = '記録の復元';
      this.dom.titleSaveInfo.textContent = this.store.tamperNotice
        ? '記録の整合性異常を検知したため初期状態から開始します'
        : '8名の仲間と初期遺物・刻印を携えて出撃';
    }
  }

  enterGame() {
    if (this.started) return;
    this.started = true;
    this.dom.titleUpper.classList.add('is-hidden');
    this.dom.titleLower.classList.add('is-hidden');
    this.dom.battleUpper.classList.remove('is-hidden');
    this.dom.playLower.classList.remove('is-hidden');

    this.vfx.resize();
    this.battle.setPaused(false);
    this.stageView.rebuildMonoliths();
    this.stageView.syncHudMeta();
    this.deckView.render(false);
    this._syncQuickBar();

    this.lastFrameTime = performance.now();
    this._startLoop();

    if (this.store.pendingOffline) {
      this.sheet.openOfflineReward(this.store.pendingOffline, () => {
        this.stageView.syncHudMeta();
        this.deckView.render(true);
      });
    } else if (this.store.tamperNotice) {
      this.showToast('記録の整合性を保護するため初期化されました');
    }
  }

  _syncQuickBar() {
    const st = this.store.state;
    const stance = STANCES.find((s) => s.id === st.stance) || STANCES[0];
    this.dom.qSpeedVal.textContent = `${st.speed}x`;
    this.dom.qStanceVal.textContent = stance.name;
    this.dom.qAutoVal.textContent = st.autoAdvance ? '自動' : '周回';
    this.dom.btnAuto.classList.toggle('is-on', st.autoAdvance);

    const od = Math.floor(this.battle.overdrive);
    const ready = od >= 100;
    if (this.dom.qOdK) {
      this.dom.qOdK.textContent = ready ? '共鳴満タン' : (st.autoOverdrive ? '共鳴(自動)' : '共鳴(手動)');
    }
    this.dom.qOdVal.textContent = ready ? '解放!' : `${od}%`;
    this.dom.btnOd.classList.toggle('is-ready', ready);

    if (this.dom.tabBadgeArchive) {
      this.dom.tabBadgeArchive.classList.toggle('is-hidden', this.store.getClaimableAchievementCount() <= 0);
    }
  }

  _startLoop() {
    if (this.rafId !== null) return;
    const tick = (now) => {
      const rawDt = Math.min(0.08, Math.max(0, (now - this.lastFrameTime) / 1000));
      this.lastFrameTime = now;

      this.battle.step(rawDt);
      this.vfx.render(rawDt);
      this.stageView.syncUnits();

      this.hudAccum += rawDt;
      if (this.hudAccum >= 0.16) {
        this.hudAccum = 0;
        this.stageView.syncHudMeta();
        this._syncQuickBar();
      }

      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  _stopLoop() {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }

  showToast(msg) {
    this.dom.toastEl.textContent = msg;
    this.dom.toastEl.classList.toggle('over-sheet', Boolean(this.sheet?.isOpen));
    this.dom.toastEl.classList.remove('is-hidden');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => {
      this.dom.toastEl.classList.add('is-hidden');
    }, 2100);
  }

  _registerServiceWorker() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  // ローカル検証環境限定：実機iPhoneのSafeArea寸法再現パラメータ（本番環境では無効）
  if (location.hostname === '127.0.0.1' || location.hostname === 'localhost') {
    const params = new URLSearchParams(location.search);
    const simSafe = params.get('simSafe');
    if (simSafe && /^\d{1,2},\d{1,2}$/.test(simSafe)) {
      const [t, b] = simSafe.split(',').map((v) => Math.min(80, Math.max(0, Number(v))));
      document.documentElement.style.setProperty('--sim-safe-top', `${t}px`);
      document.documentElement.style.setProperty('--sim-safe-bottom', `${b}px`);
    }
  }
  new App();
});
