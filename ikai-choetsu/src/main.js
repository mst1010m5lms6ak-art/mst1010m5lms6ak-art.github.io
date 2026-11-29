// アプリメイン制御・60fps省電力ループ・戦闘/召喚/自動周回/PWA SW登録
import { loadState, saveState } from './core/state.js';
import { BattleEngine } from './battle/engine.js';
import { StageCanvasRenderer } from './battle/renderer.js';
import {
  buildTowerEncounter, buildRaidEncounter, buildArenaEncounter,
  buildTrainingEncounter, buildAssaultEncounter
} from './data/contents.js';
import { performSummon, applyBattleRewards } from './systems/progression.js';
import { CHARACTERS } from './data/characters.js';
import { ENEMIES } from './data/enemies.js';
import { PETS } from './data/pets.js';
import { EQUIP_TEMPLATES } from './data/equipment.js';
import { sortCharacters, sortEnemies, sortPets } from './core/sort.js';
import { renderUpperStage, updateBattleUpperDynamic } from './ui/upperView.js';
import { renderLowerConsole, fillBattleMonitorList } from './ui/lowerView.js';
import { sfx } from './audio/sfx.js';
import { RARITY_MAP } from './config/constants.js';

class IkaiApp {
  constructor() {
    const loaded = loadState();
    this.state = loaded.state;
    this.integrityNotice = loaded.integrityNotice;
    sfx.configure(this.state.settings);

    this.screen = 'title'; // 'title' | 'main'
    this.battle = null;
    this.lastEncounter = null;
    this.lastBattleOptions = null;
    this.lastBattleLoot = [];
    this.autoTimer = null;

    this.ui = {
      tab: 'sortie',
      sortieMode: 'tower',
      towerId: 'tower_1',
      towerFloor: Math.min(100, (this.state.progress.tower.tower_1 || 0) + 1),
      raidId: 'raid_wyrm',
      raidTier: 0,
      arenaShopOpen: false,
      trainingId: 'tr_engrave',
      assaultId: 'assault_1',
      assaultShopOpen: false,
      charSubTab: 'formation',
      growthSubTab: 'basic',
      selectedCharId: Object.keys(this.state.roster)[0] || 'kagura',
      selectedPetId: this.state.party.petId || 'p_ember_fox',
      pendingAssignCharId: null,
      activePreset: 0,
      charElFilter: 'all',
      showUnownedChars: false,
      gaSlotIdx: 0,
      crestSlotIdx: 0,
      equipSlotFilter: 'all',
      selectedEquipUid: null,
      summonResults: null,
      codexTab: 'char',
      codexElFilter: 'all',
      codexItemId: 'kagura',
      settingsSubTab: 'config',
      battleView: 'dps',
      expandedDpsUid: null,
      retreatArmed: false,
      resetArmed: false,
      exportCodeBuffer: '',
      showTutorial: false,
      tutorialStep: 0
    };

    this.shellEl = document.getElementById('app-shell');
    this.upperEl = document.getElementById('upper-stage');
    this.lowerEl = document.getElementById('lower-console');
    this.horizonEl = document.getElementById('horizon-divider');
    this.horizonTagEl = document.getElementById('horizon-tag');
    this.toastEl = document.getElementById('stage-toast');
    this.toastTimer = null;
    this.toastActive = false;

    this.stageCanvas = document.createElement('canvas');
    this.stageCanvas.className = 'stage-canvas';
    this.stageRenderer = new StageCanvasRenderer(this.stageCanvas);

    this.lastFrameTs = 0;
    this.dpsRefreshAccum = 0;
    this.paused = false;

    this._bindLifecycle();
    this.syncSafeAreaClass();
    this.renderAll();
    this._registerSW();
    requestAnimationFrame((ts) => this._loop(ts));
  }

  _bindLifecycle() {
    // 非アクティブ時はループを一時停止しスマホ発熱と電池消費を抑止
    document.addEventListener('visibilitychange', () => {
      this.paused = document.hidden;
      if (!this.paused) this.lastFrameTs = performance.now();
    });
    window.addEventListener('resize', () => {
      this.stageRenderer.resize();
    });
    // キーボード誤スクロール抑止
    window.addEventListener('keydown', (e) => {
      if (['ArrowUp', 'ArrowDown', 'Space'].includes(e.code) && !['TEXTAREA', 'INPUT'].includes(document.activeElement?.tagName)) {
        e.preventDefault();
      }
    });
  }

  _registerSW() {
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    }
  }

  syncSafeAreaClass() {
    this.shellEl.classList.toggle('is-safe-preview', Boolean(this.state.settings.safeAreaPreview));
  }

  toast(msg) {
    if (!msg || !this.toastEl) return;
    this.toastActive = true;
    if (this.horizonTagEl) this.horizonTagEl.textContent = 'INFO';
    this.toastEl.textContent = String(msg);
    if (this.horizonEl) this.horizonEl.classList.add('is-alert');
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.toastActive = false;
      if (this.horizonEl) this.horizonEl.classList.remove('is-alert');
      this._syncIdleTicker();
    }, 2400);
  }

  _syncIdleTicker() {
    if (this.toastActive || !this.toastEl) return;
    let tag = 'SYS';
    let text = '上画面:閲覧専用 ／ 下画面:全操作対応';
    if (this.screen === 'title') {
      tag = 'READY'; text = '完全フルオート戦術RPG ／ 下画面から開始';
    } else if (this.ui.showTutorial) {
      tag = 'GUIDE'; text = `基礎手引き ${this.ui.tutorialStep + 1}/4`;
    } else if (this.battle) {
      tag = this.battle.finished ? 'RESULT' : 'LIVE';
      text = this.battle.finished ? '作戦完了 ／ 下画面から再戦または次へ' : '戦闘中ロック有効 ／ 速度1x〜3x・DPS監視中';
    } else if (this.ui.tab === 'char') {
      tag = 'UNIT';
      text = this.ui.charSubTab === 'formation' ? 'ドラッグ＆ドロップ または タップで編成配置' : '下画面を横スワイプで仲間切替';
    } else if (this.ui.tab === 'codex') {
      tag = 'DATA'; text = '図鑑限定の紹介記録を閲覧中 ／ 下画面スワイプ対応';
    } else if (this.ui.tab === 'summon') {
      tag = 'STAR'; text = '星環召喚 ／ 40回天井でUR確定・重複は欠片変換';
    } else if (this.ui.tab === 'settings') {
      tag = 'SAFE'; text = 'HMAC-SHA256改ざん検知・完全オフライン保護稼働中';
    }
    if (this.horizonTagEl) this.horizonTagEl.textContent = tag;
    this.toastEl.textContent = text;
  }

  getCodexList() {
    const ui = this.ui;
    if (ui.codexTab === 'char') return sortCharacters(CHARACTERS).filter((c) => ui.codexElFilter === 'all' || c.element === ui.codexElFilter);
    if (ui.codexTab === 'enemy') return sortEnemies(ENEMIES).filter((e) => ui.codexElFilter === 'all' || e.element === ui.codexElFilter);
    if (ui.codexTab === 'pet') return sortPets(PETS).filter((p) => ui.codexElFilter === 'all' || p.element === ui.codexElFilter);
    return [...EQUIP_TEMPLATES];
  }

  ensureCodexSelection() {
    const list = this.getCodexList();
    if (list.length > 0 && !list.some((x) => x.id === this.ui.codexItemId)) {
      this.ui.codexItemId = list[0].id;
    }
    return list;
  }

  enterGame(forceTutorial = false) {
    this.screen = 'main';
    if (forceTutorial || !this.state.tutorialDone) {
      this.ui.showTutorial = true;
      this.ui.tutorialStep = 0;
    }
    this.renderAll();
  }

  renderUpper() {
    if (this.ui.tab === 'codex') this.ensureCodexSelection();
    renderUpperStage(this.upperEl, this);
    this._syncIdleTicker();
  }

  renderLower() {
    if (this.ui.tab === 'codex') this.ensureCodexSelection();
    renderLowerConsole(this.lowerEl, this);
    this._syncIdleTicker();
  }

  renderAll() {
    this.renderUpper();
    this.renderLower();
  }

  _clearAutoTimer() {
    if (this.autoTimer) {
      clearTimeout(this.autoTimer);
      this.autoTimer = null;
    }
  }

  _launchBattle(encounter, options = {}) {
    this._clearAutoTimer();
    const activeSlots = options.slots || this.state.party.slots;
    if (!activeSlots.some(Boolean)) {
      sfx.play('error');
      this.toast('出撃する仲間を1体以上編成してください');
      return;
    }
    this.ui.tab = 'sortie';
    this.ui.retreatArmed = false;
    this.ui.expandedDpsUid = null;
    this.lastEncounter = encounter;
    this.lastBattleOptions = options;
    this.lastBattleLoot = [];
    this.battle = new BattleEngine(this.state, encounter, options);
    this.renderAll();
  }

  startTowerBattle(towerId, floor) {
    const enc = buildTowerEncounter(towerId, floor);
    this._launchBattle(enc);
  }

  startRaidBattle(raidId, tierIdx) {
    const enc = buildRaidEncounter(raidId, tierIdx);
    this._launchBattle(enc);
  }

  startArenaBattle(opponent) {
    const enc = buildArenaEncounter(opponent);
    this._launchBattle(enc);
  }

  startTrainingBattle(courseId) {
    const enc = buildTrainingEncounter(courseId);
    this._launchBattle(enc);
  }

  startAssaultPhase(opId, phaseIdx) {
    const preset = this.state.presets[phaseIdx];
    const slots = (preset && preset.slots.some(Boolean)) ? preset.slots : this.state.party.slots;
    const formationId = (preset && preset.slots.some(Boolean)) ? preset.formationId : this.state.party.formationId;
    const petId = (preset && preset.slots.some(Boolean)) ? preset.petId : this.state.party.petId;
    const enc = buildAssaultEncounter(opId, phaseIdx);
    this._launchBattle(enc, { slots, formationId, petId });
  }

  retryCurrentBattle() {
    if (!this.lastEncounter) return;
    this._launchBattle(this.lastEncounter, this.lastBattleOptions || {});
  }

  exitBattle() {
    this._clearAutoTimer();
    this.battle = null;
    this.ui.retreatArmed = false;
    this.renderAll();
  }

  onBattleFinished() {
    if (!this.battle) return;
    const b = this.battle;
    if (b.outcome === 'victory') {
      const report = b.getDpsReport();
      this.lastBattleLoot = applyBattleRewards(this.state, b.encounter, report);

      // 自動連続登塔 or 訓練自動周回
      if (b.encounter.mode === 'tower' && this.state.settings.autoAdvanceTower && b.encounter.floor < 100) {
        const nextF = b.encounter.floor + 1;
        this.ui.towerFloor = nextF;
        this.toast(`${nextF}Fへ自動進軍します...`);
        this.autoTimer = setTimeout(() => {
          if (this.battle && this.battle.finished) this.startTowerBattle(b.encounter.towerId, nextF);
        }, 1250);
      } else if (b.encounter.mode === 'training' && !b.encounter.isDummy && this.state.settings.autoRepeatTraining) {
        this.toast('訓練場へ自動再戦します...');
        this.autoTimer = setTimeout(() => {
          if (this.battle && this.battle.finished) this.startTrainingBattle(b.encounter.courseId);
        }, 1250);
      }
    } else {
      saveState(this.state);
    }
    this.renderLower();
    updateBattleUpperDynamic(this.upperEl, this);
  }

  triggerSummon(count) {
    const res = performSummon(this.state, count);
    if (!res.ok) {
      sfx.play('error');
      this.toast(res.message);
      return;
    }
    this.ui.summonResults = null;
    // 最高レアリティに応じて召喚演出色とSEを変更
    let bestOrder = 9;
    let topRarity = 'N';
    for (const r of res.results) {
      const ord = RARITY_MAP[r.char.rarity]?.order ?? 9;
      if (ord < bestOrder) { bestOrder = ord; topRarity = r.char.rarity; }
    }
    sfx.play('summonOrb');
    this.stageRenderer.startSummonAnimation(topRarity, () => {
      this.ui.summonResults = res;
      sfx.play(topRarity === 'UR' || topRarity === 'SSR' ? 'summonUR' : 'summonReveal');
      this.renderAll();
    });
    this.renderAll();
  }

  _loop(ts) {
    requestAnimationFrame((next) => this._loop(next));
    if (this.paused) return;
    if (!this.lastFrameTs) this.lastFrameTs = ts;
    const rawDt = Math.min(0.05, Math.max(0, (ts - this.lastFrameTs) / 1000));
    this.lastFrameTs = ts;

    if (this.battle) {
      const wasFinished = this.battle.finished;
      if (!wasFinished) {
        this.battle.step(rawDt);
      }
      this.stageRenderer.renderBattle(this.battle, rawDt, this.state.settings.reduceParticles);
      updateBattleUpperDynamic(this.upperEl, this);

      if (!wasFinished && this.battle.finished) {
        this.onBattleFinished();
        return;
      }

      // 下半分DPSメーター＆リアルタイム状態表は4Hzで軽量更新（発熱ゼロ）
      this.dpsRefreshAccum += rawDt;
      if (!this.battle.finished && this.dpsRefreshAccum >= 0.25) {
        this.dpsRefreshAccum = 0;
        const vp = this.lowerEl.querySelector('.custom-scroll-viewport');
        if (vp) fillBattleMonitorList(vp, this);
      }
    } else if (this.screen === 'main' && this.ui.tab === 'summon' && (!this.ui.summonResults || this.stageRenderer.summonAnim.active)) {
      this.stageRenderer.renderSummon(rawDt, ts / 1000);
    }
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__ikaiApp = new IkaiApp();
});
