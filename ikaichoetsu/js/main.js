/* 異界超越 — アプリケーション起動・自動周回コントローラ（装備内訳記録付き）・Service Worker 登録 */
'use strict';

window.IC = window.IC || {};

window.IC.App = (function () {
  let battleSession = null;
  let autoRepeatTimer = null;
  let autoRepeat = makeFreshAuto(false);

  function makeFreshAuto(active) {
    return {
      active: Boolean(active),
      stopAfter: false,
      runs: 0,
      wins: 0,
      losses: 0,
      gold: 0,
      iron: 0,
      token: 0,
      keptDrops: 0,
      dropMap: {}, // key "defId_q" -> { defId, quality, count }
      soldCount: 0,
      soldGold: 0,
      soldIron: 0,
      kiwamiCount: 0,
      kiwamiNames: [],
      summary: null
    };
  }

  function startBattle(mode, stageCfg, isAutoRepeat) {
    clearAutoTimer();
    const St = window.IC.State;
    const isNine = mode === 'total';
    const members = (isNine ? St.get().party9 : St.get().party5).cells.filter(Boolean);
    if (members.length === 0) {
      window.IC.UIPanels.showToast('編成に仲間を1人以上配置してください');
      return;
    }
    window.IC.UIPanels.clearToasts();
    autoRepeat = makeFreshAuto(isAutoRepeat);
    launchOneBattle(mode, stageCfg);
  }

  function launchOneBattle(mode, stageCfg) {
    clearAutoTimer();
    const d = window.IC.State.get();
    battleSession = window.IC.Battle.createSession(mode, stageCfg);
    window.IC.UIPanels.closeModal();
    window.IC.UIPanels.setScreen('battle');
    window.IC.Audio.setBgm((stageCfg.isBoss || mode === 'raid' || mode === 'total') ? 'boss' : 'battle');
    window.IC.Renderer.setOptions({
      speed: d.settings.speed,
      lightFx: d.settings.lightFx,
      showDmgNum: d.settings.showDmgNum
    });
    window.IC.UIStage.renderBattleHud(battleSession, autoRepeat);
    window.IC.Renderer.setMode('battle', {
      session: battleSession,
      onEnd: handleBattleEnded,
      onTick: function (s) { window.IC.UIPanels.refreshBattleLive(s); }
    });
    window.IC.UIPanels.render();
  }

  function handleBattleEnded(sess) {
    const res = sess.result;
    if (!res) return;
    const rw = res.reward;

    // 最高品質「極」ドロップ通知（自動周回中も通知して続行！）
    if (rw.kiwamiDrops && rw.kiwamiDrops.length > 0) {
      rw.kiwamiDrops.forEach((did) => {
        const nm = window.IC.Equipment.get(did)?.name || did;
        window.IC.UIPanels.showToast('最高品質【★極】「' + nm + '」を獲得！', true);
      });
    }

    if (autoRepeat.active) {
      autoRepeat.runs++;
      if (res.victory) autoRepeat.wins++; else autoRepeat.losses++;
      autoRepeat.gold += rw.gold || 0;
      autoRepeat.iron += rw.iron || 0;
      autoRepeat.token += rw.token || 0;
      if (rw.drops && rw.drops.length > 0) {
        autoRepeat.keptDrops += rw.drops.length;
        rw.drops.forEach((dr) => {
          const k = dr.defId + '_' + dr.quality;
          if (!autoRepeat.dropMap[k]) autoRepeat.dropMap[k] = { defId: dr.defId, quality: dr.quality, count: 0 };
          autoRepeat.dropMap[k].count++;
        });
      }
      autoRepeat.soldCount += rw.soldCount || 0;
      autoRepeat.soldGold += rw.soldGold || 0;
      autoRepeat.soldIron += rw.soldIron || 0;
      if (rw.kiwamiDrops && rw.kiwamiDrops.length > 0) {
        autoRepeat.kiwamiCount += rw.kiwamiDrops.length;
        rw.kiwamiDrops.forEach((did) => {
          const nm = window.IC.Equipment.get(did)?.name || did;
          autoRepeat.kiwamiNames.push(nm);
        });
      }
      if (rw.joinedChar) {
        const cn = window.IC.Characters.get(rw.joinedChar)?.name || '';
        window.IC.UIPanels.showToast('新たな仲間「' + cn + '」が加入しました！');
      }

      if (autoRepeat.stopAfter) {
        const snap = Object.assign({}, autoRepeat, {
          active: false, stopAfter: false,
          kiwamiNames: autoRepeat.kiwamiNames.slice(),
          dropMap: Object.assign({}, autoRepeat.dropMap)
        });
        autoRepeat = makeFreshAuto(false);
        autoRepeat.summary = snap;
        window.IC.UIPanels.showToast('自動周回を終了（全' + snap.runs + '戦）');
        window.IC.UIPanels.render();
        return;
      }

      window.IC.UIPanels.render();
      const delay = window.IC.State.get().settings.speed >= 4 ? 280 : 540;
      autoRepeatTimer = window.setTimeout(function () {
        autoRepeatTimer = null;
        if (autoRepeat.active && window.IC.UIPanels.getUi().screen === 'battle') {
          launchOneBattle(sess.mode, sess.stage);
        }
      }, delay);
      return;
    }

    window.IC.UIPanels.render();
    // 通常戦闘で新たな仲間が加入したらお祝いモーダルを表示！
    if (rw.joinedChar) {
      window.IC.UIPanels.showJoinCelebration(rw.joinedChar);
    }
  }

  function skipCurrentBattle() {
    if (!battleSession || battleSession.finished) return;
    window.IC.Battle.resolveInstant(battleSession);
    window.IC.UIStage.refreshBattleHud(battleSession, autoRepeat);
    window.IC.Renderer.setMode('battle', { session: battleSession, onEnd: null, onTick: null });
    handleBattleEnded(battleSession);
  }

  function toggleAutoRepeatStop() {
    if (!autoRepeat.active) return;
    autoRepeat.stopAfter = !autoRepeat.stopAfter;
    window.IC.UIStage.refreshBattleHud(battleSession, autoRepeat);
    window.IC.UIPanels.showToast(autoRepeat.stopAfter ? 'この戦闘の終了後に自動周回を終了します' : '終了予約を取り消しました');
  }

  function enableAutoRepeatMidBattle() {
    if (autoRepeat.active) return;
    autoRepeat = makeFreshAuto(true);
    window.IC.UIStage.refreshBattleHud(battleSession, autoRepeat);
    window.IC.UIPanels.showToast('自動周回に切り替えました');
  }

  function exitBattle() {
    clearAutoTimer();
    autoRepeat = makeFreshAuto(false);
    battleSession = null;
    window.IC.UIPanels.closeModal();
    window.IC.UIPanels.clearToasts();
    window.IC.UIPanels.setScreen('main');
    window.IC.Audio.setBgm('base');
    window.IC.UIPanels.render();
  }

  function clearAutoTimer() {
    if (autoRepeatTimer) { window.clearTimeout(autoRepeatTimer); autoRepeatTimer = null; }
  }

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    const proto = window.location.protocol;
    if (proto !== 'https:' && proto !== 'http:') return;
    if (proto === 'http:' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1') return;
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(function () {});
  }

  function boot() {
    window.IC.SafeArea.init();
    const loadRes = window.IC.State.init();
    const st = window.IC.State.get().settings;

    window.IC.Audio.init();
    window.IC.Audio.configure({ seVol: st.seVol, bgmVol: st.bgmVol, muted: st.muted });

    window.IC.UIStage.init(document.getElementById('stage-overlay'));
    window.IC.UIPanels.init({
      header: document.getElementById('ctrl-header'),
      body: document.getElementById('ctrl-body'),
      nav: document.getElementById('ctrl-nav'),
      modal: document.getElementById('modal-layer'),
      toast: document.getElementById('toast-layer')
    });

    window.IC.Renderer.init(document.getElementById('stage-canvas'));
    window.IC.Renderer.setOptions({ speed: st.speed, lightFx: st.lightFx, showDmgNum: st.showDmgNum });

    window.IC.SafeArea.onChange(function () {
      window.IC.Renderer.resize();
      window.IC.Scroll.syncAll();
    });

    window.IC.UIPanels.render();

    window.IC.Assets.preloadAll().then(function () {
      window.IC.Renderer.forceBgInvalidate();
      window.IC.UIPanels.render();
    });

    if (loadRes.recovered) window.IC.UIPanels.showToast('前回の控え記録から自動で復旧しました');
    else if (loadRes.corrupted) window.IC.UIPanels.showToast('破損した記録を検出したため新しい記録で開始します');

    registerServiceWorker();
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();

  return Object.freeze({
    startBattle, skipCurrentBattle, toggleAutoRepeatStop, enableAutoRepeatMidBattle, exitBattle,
    getBattleSession: () => battleSession,
    getAutoRepeat: () => autoRepeat
  });
})();
