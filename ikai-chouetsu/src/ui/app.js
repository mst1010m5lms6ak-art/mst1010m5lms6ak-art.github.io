(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // メインアプリケーション統括・低発熱60fpsループ・省電力タブ停止・PWA登録
  let lastFrameTs = 0;
  let hudAccum = 0;
  let saveAccum = 0;
  let fpsCount = 0;
  let fpsTimer = 0;
  let currentFps = 60;
  let hidden = false;
  let pendingOfflineSummary = null;

  function registerServiceWorker() {
    if (!('serviceWorker' in navigator)) return;
    if (global.location.protocol !== 'http:' && global.location.protocol !== 'https:') return;
    navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' }).then(function (reg) {
      if (reg && typeof reg.update === 'function') reg.update().catch(function () {});
    }).catch(function () {});
  }

  function wireTitleControls() {
    const btnStart = document.getElementById('btn-title-start');
    const btnTheme = document.getElementById('btn-title-theme');
    const btnSound = document.getElementById('btn-title-sound');
    const btnGuide = document.getElementById('btn-title-guide');

    const S = NS.State.get();
    const curTheme = NS.Config.THEMES.find((t) => t.id === S.settings.theme) || NS.Config.THEMES[0];
    if (btnTheme) btnTheme.textContent = '意匠切替：' + curTheme.name;
    if (btnSound) btnSound.textContent = '音響：' + (S.settings.sound ? '有効' : '消音');

    if (btnStart) {
      btnStart.addEventListener('click', function () {
        NS.LowerPanels.enterGame();
        NS.Battle.startWave(S.floor, false);
        NS.CanvasRenderer.resize();
        if (pendingOfflineSummary) {
          NS.LowerPanels.openOfflineSummarySheet(pendingOfflineSummary);
          pendingOfflineSummary = null;
        }
      });
    }
    if (btnTheme) {
      btnTheme.addEventListener('click', function () {
        NS.Audio.unlock();
        NS.LowerPanels.cycleTheme();
      });
    }
    if (btnSound) {
      btnSound.addEventListener('click', function () {
        S.settings.sound = !S.settings.sound;
        NS.Audio.setEnabled(S.settings.sound);
        if (S.settings.sound) NS.Audio.tap();
        btnSound.textContent = '音響：' + (S.settings.sound ? '有効' : '消音');
        NS.State.markDirty();
      });
    }
    if (btnGuide) {
      btnGuide.addEventListener('click', function () {
        NS.Audio.unlock();
        NS.Audio.tap();
        NS.LowerPanels.openGuideSheet();
      });
    }
  }

  function loop(now) {
    requestAnimationFrame(loop);
    if (hidden) {
      lastFrameTs = now;
      return;
    }

    const S = NS.State.get();
    if (!lastFrameTs) lastFrameTs = now;
    const rawMs = now - lastFrameTs;

    // 省電力30fpsモード時のフレーム間引き
    if (S && S.settings.ecoFps && rawMs < 31) return;

    lastFrameTs = now;
    const dt = Math.min(rawMs / 1000, 0.05);

    // FPS実測
    fpsCount += 1;
    fpsTimer += dt;
    if (fpsTimer >= 0.5) {
      currentFps = Math.min(120, fpsCount / fpsTimer);
      fpsCount = 0;
      fpsTimer = 0;
    }

    if (S && S.started) {
      NS.Battle.step(dt);
    }

    const liveVisible = Boolean(S && (!S.started || S.ui.activeTab === 'battle'));
    NS.CanvasRenderer.render(dt, liveVisible);

    // DOMテレメトリ更新は100ms（10Hz）に間引いてレイアウト負荷と発熱を極小化
    hudAccum += dt;
    if (hudAccum >= 0.1) {
      hudAccum = 0;
      if (S) {
        NS.UpperViewport.updateTelemetry(S, currentFps);
        if (S.started) {
          NS.UpperViewport.updatePartyHud();
          NS.LowerPanels.refreshBattleLiveWidgets(S);
          if (S.ui.activeTab !== 'battle') {
            NS.UpperViewport.updateContextView(S, false);
          }
        }
      }
    }

    // 定期自動セーブ（6秒おきにdirty時のみ保存）
    saveAccum += dt;
    if (saveAccum >= 6) {
      saveAccum = 0;
      NS.State.saveNow(false);
    }
  }

  async function boot() {
    registerServiceWorker();
    NS.Gestures.init();
    NS.UpperViewport.init();
    NS.LowerPanels.init();
    NS.CanvasRenderer.init(document.getElementById('battle-canvas'));

    const initRes = await NS.State.init();
    pendingOfflineSummary = initRes.offlineSummary;
    NS.UpperViewport.updateTitleSummary(initRes.state);
    NS.UpperViewport.updateTelemetry(initRes.state, 60);
    if (initRes.loadNotice) {
      NS.UpperViewport.showToast(initRes.loadNotice);
    }

    wireTitleControls();

    // 状態変更時のナビ・テレメトリ・コンテキスト即時同期（遅延0ms）
    NS.State.subscribe(function (S, reason) {
      NS.UpperViewport.updateTelemetry(S, currentFps);
      if (reason === 'wave_clear' || reason === 'wave_defeat') {
        NS.LowerPanels.renderNav();
        NS.LowerPanels.renderQuickbar();
      } else if (reason === 'growth' || reason === 'relic' || reason === 'formation' || reason === 'summon' || reason === 'rebirth' || reason === 'rebirth_node' || reason === 'achievement') {
        NS.UpperViewport.updateContextView(S, true);
      }
    });

    // リサイズ・画面回転対応（SafeArea境界・Canvas高DPI即時再同期）
    let resizeTimer = 0;
    function onResize() {
      if (resizeTimer) clearTimeout(resizeTimer);
      resizeTimer = setTimeout(function () {
        NS.CanvasRenderer.resize();
      }, 60);
    }
    global.addEventListener('resize', onResize, { passive: true });
    global.addEventListener('orientationchange', onResize, { passive: true });

    // バックグラウンド移行時はループ停止＆即時署名セーブ（発熱防止＆iOS離脱保護）
    document.addEventListener('visibilitychange', function () {
      hidden = document.hidden;
      if (hidden) {
        NS.State.saveNow(true);
      } else {
        lastFrameTs = performance.now();
        NS.CanvasRenderer.resize();
      }
    });
    global.addEventListener('pagehide', function () {
      NS.State.saveNow(true);
    });

    // 矢印キー・スペースによる不要スクロール防止
    global.addEventListener('keydown', function (ev) {
      if (ev.target && ev.target.tagName === 'TEXTAREA') return;
      if (ev.key === ' ' || ev.key === 'ArrowUp' || ev.key === 'ArrowDown') {
        ev.preventDefault();
      }
    });

    // 初回ユーザー操作でiOS Web Audio解除
    global.addEventListener('pointerdown', function () {
      NS.Audio.unlock();
    }, { once: true, passive: true });

    requestAnimationFrame(loop);
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
