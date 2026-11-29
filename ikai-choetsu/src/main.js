// アプリメイン制御・60fps省電力ループ・戦闘/召喚/自動周回/PWA SW登録
import { loadState, saveState } from './core/state.js';
import { BattleEngine } from './battle/engine.js';
import { StageCanvasRenderer } from './battle/renderer.js';
import {
  NORMAL_STAGES_PER_AREA, TOTAL_NORMAL_STAGES,
  buildNormalEncounter, buildTowerEncounter, buildRaidEncounter,
  buildArenaEncounter, buildTrainingEncounter, buildAssaultEncounter,
  getArenaOpponents, validateTrainingParty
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

    const latestNormalIdx = Math.min(TOTAL_NORMAL_STAGES - 1, this.state.progress.normalCleared || 0);
    const initAreaIdx = Math.floor(latestNormalIdx / NORMAL_STAGES_PER_AREA);
    const initStageNum = (latestNormalIdx % NORMAL_STAGES_PER_AREA) + 1;

    this.ui = {
      tab: 'sortie',
      sortieMode: 'normal',
      normalAreaIdx: initAreaIdx,
      normalStageNum: initStageNum,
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
      pendingMoveSlot: null,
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
      if (!this.paused) {
        this.lastFrameTs = performance.now();
        window.scrollTo(0, 0);
      }
    });
    const syncViewport = () => {
      window.scrollTo(0, 0);
      this.stageRenderer.resize();
    };
    window.addEventListener('resize', syncViewport);
    window.addEventListener('orientationchange', syncViewport);
    window.addEventListener('pageshow', syncViewport);
    if (window.visualViewport) {
      window.visualViewport.addEventListener('resize', syncViewport);
    }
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
    if (this.horizonTagEl) this.horizonTagEl.textContent = '速報';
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
    let tag = '戦況';
    let text = '星環の狭間、諸界の戦線へ部隊を展開せよ';
    if (this.screen === 'title') {
      tag = '星環';
      text = '多層世界が交錯する果て、六つの戦線が待つ';
    } else if (this.ui.showTutorial) {
      tag = '手引';
      text = `遠征基礎手引き ${this.ui.tutorialStep + 1}/4`;
    } else if (this.battle) {
      if (this.battle.finished) {
        tag = '戦果';
        text = this.battle.outcome === 'victory'
          ? `${this.battle.encounter.title} 制圧完了`
          : `${this.battle.encounter.title} 戦闘終結`;
      } else {
        tag = '交戦';
        const autoLbl = (this.battle.encounter.mode === 'normal' && this.state.settings.autoRepeatNormal)
          ? ' ／ 自動周回稼働中'
          : (this.battle.encounter.mode === 'tower' && this.state.settings.autoAdvanceTower)
            ? ' ／ 連続登塔稼働中'
            : (this.battle.encounter.mode === 'training' && !this.battle.encounter.isDummy && this.state.settings.autoRepeatTraining)
              ? ' ／ 自動周回稼働中'
              : ' ／ 部隊自律戦闘を展開中';
        text = `${this.battle.encounter.title}${autoLbl}`;
      }
    } else if (this.ui.tab === 'sortie') {
      if (this.ui.sortieMode === 'normal') {
        tag = '領域'; text = '諸界の領域を踏破し、標準武具と戦果を集めよ';
      } else if (this.ui.sortieMode === 'tower') {
        tag = '尖塔'; text = '百層の尖塔を制し、眠れる英霊を呼び覚ませ';
      } else if (this.ui.sortieMode === 'raid') {
        tag = '討伐'; text = '強大な巨獣へ挑み、レイド限定武具を掴め';
      } else if (this.ui.sortieMode === 'arena') {
        tag = '覇道'; text = '試練隊を打ち破り、一歩ずつ頂点へ昇り詰めよ';
      } else if (this.ui.sortieMode === 'training') {
        tag = '試練'; text = '出撃制限の試練を突破し、五系統の鍛錬素材を獲よ';
      } else {
        tag = '総力'; text = '複数部隊を束ね、連続戦線を制圧せよ';
      }
    } else if (this.ui.tab === 'char') {
      if (this.ui.charSubTab === 'formation') {
        tag = '編成'; text = '陣形と仲間を整え、属性・種族シナジーを紡げ';
      } else if (this.ui.charSubTab === 'growth') {
        tag = '鍛錬'; text = '五系統の秘儀と扉開放で仲間の真価を極めよ';
      } else if (this.ui.charSubTab === 'equip') {
        tag = '武具'; text = '品質とセット効果を見極め、部隊を武装せよ';
      } else {
        tag = '霊獣'; text = '随伴霊獣の常時加護と支援技で戦線を支えよ';
      }
    } else if (this.ui.tab === 'codex') {
      tag = '書庫'; text = '諸界の英霊・魔性・霊獣・名品の記録を閲覧中';
    } else if (this.ui.tab === 'summon') {
      tag = '星環'; text = '星環の祭壇 ／ 40回の祈りで最上位の英霊が降臨';
    } else if (this.ui.tab === 'settings') {
      tag = '記録'; text = '遠征の戦績・環境設定・引き継ぎ記録を管理';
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

  stopAutoRepeat() {
    this._clearAutoTimer();
    const enc = this.battle?.encounter || this.lastEncounter;
    if (enc?.mode === 'normal') this.state.settings.autoRepeatNormal = false;
    else if (enc?.mode === 'tower') this.state.settings.autoAdvanceTower = false;
    else if (enc?.mode === 'training') this.state.settings.autoRepeatTraining = false;
    saveState(this.state);
    this.toast('自動周回を停止しました');
    this.renderAll();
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

  startNormalBattle(areaIdx, stageNum) {
    const enc = buildNormalEncounter(areaIdx, stageNum);
    const maxAvail = Math.min(TOTAL_NORMAL_STAGES - 1, this.state.progress.normalCleared || 0);
    if (enc.globalIdx > maxAvail) {
      sfx.play('error');
      this.toast('前のステージを踏破すると解放されます');
      return;
    }
    this.ui.normalAreaIdx = areaIdx;
    this.ui.normalStageNum = stageNum;
    this._launchBattle(enc);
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

  startNextArenaBattle(tierIdx = 1) {
    const opps = getArenaOpponents(this.state.progress.arenaRank);
    const pick = opps[Math.max(0, Math.min(opps.length - 1, tierIdx))] || opps[0];
    this.startArenaBattle(pick);
  }

  startTrainingBattle(courseId) {
    const check = validateTrainingParty(courseId, this.state.party.slots);
    if (!check.ok) {
      sfx.play('error');
      this.toast(check.reason || '出撃制限を満たしていません');
      return;
    }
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
    if (this.lastEncounter.mode === 'training') {
      this.startTrainingBattle(this.lastEncounter.courseId);
      return;
    }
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

      // 通常エリア：回数指定なし自動周回
      if (b.encounter.mode === 'normal' && this.state.settings.autoRepeatNormal) {
        const aIdx = b.encounter.areaIdx;
        const stNum = b.encounter.stageNum;
        this.toast(`${aIdx + 1}-${stNum} を自動周回します...`);
        this.autoTimer = setTimeout(() => {
          if (this.battle && this.battle.finished && this.state.settings.autoRepeatNormal) {
            this.startNormalBattle(aIdx, stNum);
          }
        }, 1050);
      } else if (b.encounter.mode === 'tower' && this.state.settings.autoAdvanceTower && b.encounter.floor < 100) {
        const nextF = b.encounter.floor + 1;
        this.ui.towerFloor = nextF;
        this.toast(`${nextF}Fへ自動進軍します...`);
        this.autoTimer = setTimeout(() => {
          if (this.battle && this.battle.finished && this.state.settings.autoAdvanceTower) {
            this.startTowerBattle(b.encounter.towerId, nextF);
          }
        }, 1150);
      } else if (b.encounter.mode === 'training' && !b.encounter.isDummy && this.state.settings.autoRepeatTraining) {
        this.toast('訓練試練へ自動再戦します...');
        this.autoTimer = setTimeout(() => {
          if (this.battle && this.battle.finished && this.state.settings.autoRepeatTraining) {
            this.startTrainingBattle(b.encounter.courseId);
          }
        }, 1150);
      }
    } else {
      this._clearAutoTimer();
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
