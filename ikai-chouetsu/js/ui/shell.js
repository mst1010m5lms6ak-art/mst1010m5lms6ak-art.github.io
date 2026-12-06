/* 異界超越 — Main App Shell (6 peaked tabs, SafeArea viewport sync, lower-half sheet modal & toast, SW update) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var TABS = [
    { id: 'sortie',   label: '出撃',   ico: [7, 2] },
    { id: 'chara',    label: 'キャラ', ico: [8, 2] },
    { id: 'items',    label: '所持品', ico: [9, 0] },
    { id: 'codex',    label: '図鑑',   ico: [11, 2] },
    { id: 'settings', label: '設定',   ico: [9, 3] }
  ];

  var activeTab = 'sortie';
  var toastTimer = 0;
  var navBtns = Object.create(null);
  var navDots = Object.create(null);
  var renderers = Object.create(null);
  var sheetOpen = false;
  var waitingSW = null;

  function registerTab(id, fn) {
    renderers[id] = fn;
  }

  // Stabilize viewport height on iPhone Safari & iPhone PWA across rotations & toolbar transitions
  function syncSafeAreaViewport() {
    var vh = root.visualViewport ? Math.round(root.visualViewport.height) : root.innerHeight;
    if (vh && vh > 200) {
      document.documentElement.style.setProperty('--app-vh', vh + 'px');
    }
    if (IKAI.RENDERER && IKAI.RENDERER.resize) IKAI.RENDERER.resize();
  }

  function buildNav() {
    var nav = document.getElementById('main-nav');
    U.clearEl(nav);
    for (var i = 0; i < TABS.length; i++) {
      (function (t) {
        var dot = U.h('span', { cls: 'nav-badge-dot is-hidden', 'aria-hidden': 'true' });
        var btn = U.h('button', {
          type: 'button',
          cls: 'nav-btn' + (t.id === activeTab ? ' is-active' : ''),
          'aria-label': t.label,
          onClick: function () {
            IKAI.AUDIO.play('tab');
            switchTab(t.id);
          }
        }, [
          dot,
          U.icoEl(t.ico[0], t.ico[1], false),
          U.h('span', { cls: 'nav-btn-label', text: t.label })
        ]);
        navBtns[t.id] = btn;
        navDots[t.id] = dot;
        nav.appendChild(btn);
      })(TABS[i]);
    }
  }

  function updateNavBadges() {
    if (!IKAI.STATE || !IKAI.STATE.get() || !IKAI.STATE.getNavNotices) return;
    var n = IKAI.STATE.getNavNotices();
    if (navDots.chara) navDots.chara.classList.toggle('is-hidden', !(n.partyBreak || n.equipBreak));
  }

  function renderHeaderCurrencies() {
    var bar = document.getElementById('hdr-currency-bar');
    var st = IKAI.STATE.get();
    if (!bar || !st) return;
    U.clearEl(bar);
    bar.appendChild(U.h('span', { cls: 'hdr-cur-item' }, [
      U.curIcoEl('gold', true),
      U.h('span', { cls: 'num-mono txt-gold', text: U.fmtNum(st.currencies.gold) })
    ]));
    var curStage = IKAI.ENGINE && IKAI.ENGINE.battle && IKAI.ENGINE.battle.stage;
    if (curStage && curStage.mode === 'event' && curStage.eventCurId && IKAI.ENGINE.isBattleLocked()) {
      bar.appendChild(U.h('span', { cls: 'hdr-cur-item' }, [
        U.curIcoEl(curStage.eventCurId, true),
        U.h('span', { cls: 'num-mono', style: { color: (C.CUR_MAP[curStage.eventCurId] || {}).color || '#ffe082' }, text: U.fmtNum(st.currencies[curStage.eventCurId] || 0) })
      ]));
    } else {
      bar.appendChild(U.h('span', { cls: 'hdr-cur-item' }, [
        U.curIcoEl('medal', true),
        U.h('span', { cls: 'num-mono txt-ok', text: U.fmtNum(st.currencies.medal) })
      ]));
      if (st.currencies.core > 0) {
        bar.appendChild(U.h('span', { cls: 'hdr-cur-item' }, [
          U.curIcoEl('core', true),
          U.h('span', { cls: 'num-mono', text: U.fmtNum(st.currencies.core) })
        ]));
      }
    }
  }

  function switchTab(id) {
    if (!renderers[id]) return;
    if (IKAI.BATTLE_BAR && IKAI.BATTLE_BAR.stopLiveLoop) IKAI.BATTLE_BAR.stopLiveLoop();
    closeSheet();
    activeTab = id;
    var keys = Object.keys(navBtns);
    for (var i = 0; i < keys.length; i++) {
      navBtns[keys[i]].classList.toggle('is-active', keys[i] === id);
    }
    if (IKAI.BATTLE_BAR) IKAI.BATTLE_BAR.render();
    renderActiveTab();
  }

  function renderActiveTab() {
    var stage = document.getElementById('tab-stage');
    if (!stage || !renderers[activeTab]) return;
    if (activeTab !== 'sortie' && IKAI.BATTLE_BAR && IKAI.BATTLE_BAR.stopLiveLoop) {
      IKAI.BATTLE_BAR.stopLiveLoop();
    }
    renderers[activeTab](stage);
  }

  // Lower-half Sheet Modal (NEVER covers upper watch-only battle field! Supports noScroll: true for zero-scroll detail sheets)
  function openSheet(title, buildFn, memKey, opts) {
    var bd = document.getElementById('sheet-backdrop');
    var dlg = document.getElementById('sheet-dialog');
    var ttl = document.getElementById('sheet-title');
    var body = document.getElementById('sheet-body');
    if (!bd || !ttl || !body) return;
    opts = opts || {};
    ttl.textContent = title;
    U.clearEl(body);
    if (dlg) dlg.classList.toggle('is-compact', Boolean(opts.compact));
    if (opts.noScroll) {
      var box = U.h('div', { cls: 'codex-ns-box' });
      buildFn(box, null);
      body.appendChild(box);
      bd.classList.remove('is-hidden');
      bd.setAttribute('aria-hidden', 'false');
      sheetOpen = true;
      return;
    }
    var sv = U.createScrollView(memKey || null);
    buildFn(sv.body, sv);
    body.appendChild(sv.el);
    bd.classList.remove('is-hidden');
    bd.setAttribute('aria-hidden', 'false');
    sheetOpen = true;
    sv.restore();
  }

  function closeSheet() {
    var bd = document.getElementById('sheet-backdrop');
    if (!bd) return;
    if (U.stopThumbLoops) U.stopThumbLoops();
    bd.classList.add('is-hidden');
    bd.setAttribute('aria-hidden', 'true');
    sheetOpen = false;
  }

  function toast(msg, ms) {
    var el = document.getElementById('lower-toast');
    if (!el) return;
    el.textContent = String(msg);
    el.classList.add('is-show');
    if (toastTimer) root.clearTimeout(toastTimer);
    toastTimer = root.setTimeout(function () {
      el.classList.remove('is-show');
      toastTimer = 0;
    }, ms || 1800);
  }

  function openTutorialSheet(startStep) {
    var idx = Math.max(0, startStep || 0);
    var steps = IKAI.DATA_HELP.TUTORIAL_STEPS;
    function finishTut() {
      IKAI.AUDIO.play('tap');
      IKAI.STATE.get().settings.tutorialSeen = true;
      IKAI.STATE.save();
      closeSheet();
    }
    function show() {
      var step = steps[idx];
      openSheet('旅の案内（' + (idx + 1) + ' / ' + steps.length + '）', function (box) {
        var progBar = U.h('div', { cls: 'tut-dots' });
        for (var di = 0; di < steps.length; di++) {
          (function (ti) {
            progBar.appendChild(U.h('button', {
              type: 'button',
              cls: 'ev-dot' + (ti === idx ? ' is-on' : (ti < idx ? ' is-done' : '')),
              style: { border: '0', padding: '0', cursor: 'pointer' },
              'aria-label': steps[ti].title,
              onClick: function () { IKAI.AUDIO.play('tap'); idx = ti; show(); }
            }));
          })(di);
        }
        box.appendChild(progBar);

        box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass tut-card' }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '10px', alignItems: 'center', marginBottom: '6px' } }, [
            U.makeUnitThumb('hero', step.heroId, 'unit-thumb--lg', 0),
            U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
              step.tag ? U.h('span', { cls: 'tag-chip txt-gold', style: { marginBottom: '3px', borderColor: 'var(--brass)' }, text: step.tag }) : null,
              U.h('div', { cls: 'txt-gold', style: { fontWeight: '800', fontSize: 'var(--fs-lg)', lineHeight: '1.28' }, text: step.title })
            ])
          ]),
          step.point ? U.h('div', { cls: 'tut-point', text: step.point }) : null,
          U.h('div', { cls: 'txt-main', style: { lineHeight: '1.55', fontSize: 'var(--fs-md)' }, text: step.body })
        ]));

        var navRow = U.h('div', { cls: 'row-between', style: { marginTop: '8px', gap: '6px' } }, [
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-sm', disabled: idx === 0, text: '◀ 前へ',
            onClick: function () { IKAI.AUDIO.play('tap'); idx--; show(); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs', text: '案内を終える',
            onClick: finishTut
          }),
          idx < steps.length - 1
            ? U.h('button', {
                type: 'button', cls: 'btn-pri btn-sm', text: '次へ ▶',
                onClick: function () { IKAI.AUDIO.play('tap'); idx++; show(); }
              })
            : U.h('button', {
                type: 'button', cls: 'btn-pri btn-sm', text: '旅を始める',
                onClick: finishTut
              })
        ]);
        box.appendChild(navRow);
      }, null, { noScroll: true, compact: true });
    }
    show();
  }

  function openOfflineRewardSheet() {
    var r = IKAI.STATE.getPendingOffline();
    if (!r) return;
    openSheet('帰還報酬（休止中の収穫）', function (box) {
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
        U.h('div', { cls: 'txt-gold', style: { fontWeight: '700', marginBottom: '4px' }, text: '休止時間：' + U.fmtDuration(r.sec) + '（最大24時間）' }),
        U.h('div', { cls: 'txt-sub', text: '対象戦場：' + r.stageName }),
        U.h('div', { cls: 'row-wrap', style: { marginTop: '8px', gap: '8px' } }, [
          U.h('span', { cls: 'tag-chip txt-gold', text: '金貨 +' + U.fmtNum(r.gold) }),
          r.evCur > 0 && r.evCurId ? U.h('span', { cls: 'tag-chip' }, [U.curIcoEl(r.evCurId, true), (r.evCurName || '素材') + ' +' + U.fmtNum(r.evCur)]) : null,
          r.eqRolls > 0 ? U.h('span', { cls: 'tag-chip', text: '☆装備 ×' + r.eqRolls + '（自動売却連動）' }) : null,
          r.shardQty > 0 ? U.h('span', { cls: 'tag-chip', text: IKAI.DATA_HEROES.MAP[r.shardId].name + 'の欠片 ×' + r.shardQty }) : null
        ])
      ]));
      box.appendChild(U.h('button', {
        type: 'button', cls: 'btn-pri', style: { width: '100%' }, text: 'すべて受け取る',
        onClick: function () {
          var res = IKAI.STATE.claimOfflineReward();
          IKAI.AUDIO.play('coin');
          closeSheet();
          if (res) {
            var extra = res.sold > 0 ? '（自動売却 ' + res.sold + '点 / 金貨+' + U.fmtNum(res.soldGold) + '・欠片+' + U.fmtNum(res.soldShards || 0) + '）' : '';
            toast('帰還報酬を受け取りました！ 金貨+' + U.fmtNum(res.gold) + ' 装備' + res.kept + '点' + extra, 3000);
          }
          renderHeaderCurrencies();
          if (IKAI.BATTLE_BAR) IKAI.BATTLE_BAR.render();
          renderActiveTab();
        }
      }));
    });
  }

  // Register Service Worker safely (guarded on file://, never auto-reloads mid-battle!)
  function registerSW() {
    if (location.protocol === 'file:' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('./sw.js').then(function (reg) {
      function promptUpdate(sw) {
        waitingSW = sw;
        var bar = document.getElementById('sw-update-bar');
        if (bar) bar.classList.remove('is-hidden');
      }
      if (reg.waiting) promptUpdate(reg.waiting);
      reg.addEventListener('updatefound', function () {
        var nw = reg.installing;
        if (!nw) return;
        nw.addEventListener('statechange', function () {
          if (nw.state === 'installed' && navigator.serviceWorker.controller) promptUpdate(nw);
        });
      });
    }).catch(function () {});

    var applyBtn = document.getElementById('sw-update-apply');
    var laterBtn = document.getElementById('sw-update-later');
    if (applyBtn) applyBtn.addEventListener('click', function () {
      var reloaded = false;
      function doReload() {
        if (reloaded) return;
        reloaded = true;
        root.location.reload();
      }
      if (waitingSW) {
        navigator.serviceWorker.addEventListener('controllerchange', doReload, { once: true });
        waitingSW.postMessage({ type: 'SKIP_WAITING' });
        root.setTimeout(doReload, 600);
      } else {
        doReload();
      }
    });
    if (laterBtn) laterBtn.addEventListener('click', function () {
      var bar = document.getElementById('sw-update-bar');
      if (bar) bar.classList.add('is-hidden');
    });
  }

  function init() {
    buildNav();
    var closeBtn = document.getElementById('sheet-close');
    var bd = document.getElementById('sheet-backdrop');
    if (closeBtn) closeBtn.addEventListener('click', function () { IKAI.AUDIO.play('tap'); closeSheet(); });
    if (bd) bd.addEventListener('click', function (e) { if (e.target === bd) { IKAI.AUDIO.play('tap'); closeSheet(); } });

    // iOS Safari / standalone PWA double-tap & pinch zoom guard (preserves rapid button clicks & scroll!)
    var lastTapTs = 0, touchMoved = false;
    document.addEventListener('touchstart', function (e) {
      touchMoved = false;
      if (e.touches && e.touches.length > 1 && e.cancelable) e.preventDefault();
    }, { passive: false });
    document.addEventListener('touchmove', function () { touchMoved = true; }, { passive: true });
    document.addEventListener('touchend', function (e) {
      if (touchMoved) return;
      var t = e.target;
      var isInteractive = t && t.closest && t.closest('button, input, textarea, select, [role="button"]');
      var now = performance.now ? performance.now() : Date.now();
      if (now - lastTapTs <= 320 && !isInteractive && e.cancelable) {
        e.preventDefault();
      }
      lastTapTs = now;
    }, { passive: false });
    document.addEventListener('dblclick', function (e) {
      var t = e.target;
      if (t && t.closest && t.closest('input, textarea')) return;
      if (e.cancelable) e.preventDefault();
    }, { passive: false });
    document.addEventListener('gesturestart', function (e) {
      if (e.cancelable) e.preventDefault();
    }, { passive: false });

    // SafeArea stabilization pass (40ms post-boot + resize / orientationchange / visualViewport)
    syncSafeAreaViewport();
    root.setTimeout(syncSafeAreaViewport, 40);
    root.setTimeout(syncSafeAreaViewport, 250);
    root.addEventListener('resize', syncSafeAreaViewport, { passive: true });
    root.addEventListener('orientationchange', function () { root.setTimeout(syncSafeAreaViewport, 80); }, { passive: true });
    if (root.visualViewport) root.visualViewport.addEventListener('resize', syncSafeAreaViewport, { passive: true });

    root.setTimeout(function () {
      if (IKAI.STATE.consumeMigrationNote) {
        var note = IKAI.STATE.consumeMigrationNote();
        if (note) toast(note, 4800);
      }
    }, 650);

    IKAI.STATE.on(function (reason) {
      renderHeaderCurrencies();
      updateNavBadges();
      if (IKAI.BATTLE_BAR) IKAI.BATTLE_BAR.render();
      // Preserve current view & scroll positions; avoid hijacking open sheet on passive battleEnd
      if (reason === 'battleState') {
        if (!sheetOpen && activeTab === 'sortie') renderActiveTab();
      } else if (reason === 'battleEnd') {
        // Avoid rebuilding live battle view mid-loop (zero flicker / zero scroll jump on Tower clear!)
        var locked = IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked();
        if (!sheetOpen && activeTab === 'sortie' && !locked) renderActiveTab();
        else if (!sheetOpen && activeTab === 'shop') renderActiveTab();
      } else if (reason === 'import' || reason === 'reset') {
        closeSheet();
        renderActiveTab();
      }
    });

    renderHeaderCurrencies();
    updateNavBadges();
    renderActiveTab();
    registerSW();
  }

  IKAI.SHELL = {
    registerTab: registerTab,
    switchTab: switchTab,
    renderActiveTab: renderActiveTab,
    renderHeaderCurrencies: renderHeaderCurrencies,
    updateNavBadges: updateNavBadges,
    openSheet: openSheet,
    closeSheet: closeSheet,
    isSheetOpen: function () { return sheetOpen; },
    toast: toast,
    openTutorialSheet: openTutorialSheet,
    openOfflineRewardSheet: openOfflineRewardSheet,
    getActiveTab: function () { return activeTab; },
    init: init
  };
})(window);
