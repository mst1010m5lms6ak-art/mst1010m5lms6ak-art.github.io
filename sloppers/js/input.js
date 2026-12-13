(function (SL) {
  'use strict';

  var safeProbe = null;
  var lastTouchTime = 0;
  var lastTouchX = 0;
  var lastTouchY = 0;

  // 1. SafeArea Probe (Strict CSP: class-based, zero inline style)
  // CRITICAL FIX: Never overwrite viewport height with window.screen.height (which includes iOS status bar under status-bar-style="black" and overflows the bottom!)
  function ensureProbe() {
    if (safeProbe) return safeProbe;
    safeProbe = SL.DOM.el('div', 'safe-probe');
    safeProbe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(safeProbe);
    return safeProbe;
  }

  function syncSafeVars() {
    var probe = ensureProbe();
    var cs = window.getComputedStyle(probe);
    var topPx = parseFloat(cs.paddingTop) || 0;
    var botPx = parseFloat(cs.paddingBottom) || 0;
    var root = document.documentElement;
    var standalone = !!(window.navigator.standalone ||
      (window.matchMedia && (window.matchMedia('(display-mode: standalone)').matches || window.matchMedia('(display-mode: fullscreen)').matches)));
    var ios = /iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

    root.style.setProperty('--safe-top', Math.max(2, Math.round(topPx)) + 'px');
    root.style.setProperty('--safe-bottom', Math.max(2, Math.round(botPx)) + 'px');

    var shell = document.getElementById('app-shell');
    if (shell) {
      // Only clamp height when software keyboard shrinks visualViewport (never expand past viewport!)
      if (window.visualViewport && window.visualViewport.height > 200 && window.innerHeight && window.visualViewport.height < window.innerHeight - 80) {
        shell.style.height = Math.round(window.visualViewport.height) + 'px';
      } else {
        shell.style.height = '';
      }
      if (standalone && ios && topPx > 0 && topPx <= 24) shell.classList.add('ios-statusbar-fix');
      else shell.classList.remove('ios-statusbar-fix');
    }
  }

  // 2. 5-Layer iOS Double-Tap Zoom & Loupe Defense
  function isEditable(el) {
    if (!el) return false;
    var tag = el.tagName;
    return tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT';
  }

  function installTouchGuards() {
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (ev) {
      document.addEventListener(ev, function (e) { e.preventDefault(); }, { passive: false });
    });

    document.addEventListener('dblclick', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    }, { passive: false });

    document.addEventListener('selectstart', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    });

    document.addEventListener('contextmenu', function (e) {
      if (!isEditable(e.target)) e.preventDefault();
    });

    var lastTapTime = 0;
    var lastTapX = 0;
    var lastTapY = 0;
    var curStartX = 0;
    var curStartY = 0;
    var curMoved = false;
    var curMulti = false;

    // CRITICAL FIX: NEVER call e.preventDefault() on single-finger touchstart!
    // Calling preventDefault() on touchstart cancels native scroll initiation for 440ms after any tap (scroll freeze).
    // Instead, track single-finger touch passively and only guard stationary double-taps on touchend!
    document.addEventListener('touchstart', function (e) {
      SL.Audio.unlock();
      if (e.touches.length > 1) {
        curMulti = true;
        e.preventDefault();
        return;
      }
      curMulti = false;
      curMoved = false;
      var t = e.touches[0];
      if (t) {
        curStartX = t.clientX;
        curStartY = t.clientY;
      }
    }, { passive: false });

    document.addEventListener('touchmove', function (e) {
      if (curMoved || !e.touches || !e.touches.length) return;
      var t = e.touches[0];
      if (Math.hypot(t.clientX - curStartX, t.clientY - curStartY) > 8) {
        curMoved = true;
      }
    }, { passive: true });

    document.addEventListener('touchend', function (e) {
      if (curMulti || curMoved) return;
      if (isEditable(e.target)) return;
      var t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      var now = Date.now();
      var dt = now - lastTapTime;
      var dist = Math.hypot(t.clientX - lastTapX, t.clientY - lastTapY);
      lastTapTime = now;
      lastTapX = t.clientX;
      lastTapY = t.clientY;
      // Only suppress iOS double-tap zoom on a genuine stationary 2nd tap (ZERO impact on scrolling!)
      if (dt > 0 && dt < 340 && dist < 36) {
        e.preventDefault();
        var clickable = e.target && e.target.closest
          ? e.target.closest('button, [role="button"], [role="switch"], .list-row, .slot-card, .st-ico-btn, .swipe-dot')
          : e.target;
        if (clickable && typeof clickable.click === 'function' && !clickable.disabled) {
          clickable.click();
        }
      }
    }, { passive: false });

    document.addEventListener('pointerdown', function () { SL.Audio.unlock(); }, { passive: true });

    document.addEventListener('focusout', function () {
      setTimeout(function () { window.scrollTo(0, 0); syncSafeVars(); }, 60);
    });
  }

  // 3A. Sliding Pill Active Indicator (Smooth spring glide across tabs & nav, auto-synced on resize!)
  var slideCache = {};
  var activeSlideSyncers = [];
  function resyncAllSlidePills() {
    for (var i = activeSlideSyncers.length - 1; i >= 0; i--) {
      if (!activeSlideSyncers[i]()) activeSlideSyncers.splice(i, 1);
    }
  }
  function enhanceSlidingBar(barEl, barKey, activeSel) {
    if (!barEl) return;
    var act = barEl.querySelector(activeSel || '.is-active');
    if (!act) return;
    barEl.classList.add('has-slide-pill');
    var pill = SL.DOM.el('div', 'slide-pill');
    pill.setAttribute('aria-hidden', 'true');
    barEl.insertBefore(pill, barEl.firstChild);

    function place(animate) {
      if (!document.body.contains(barEl)) return false;
      var curAct = barEl.querySelector(activeSel || '.is-active') || act;
      var toL = curAct.offsetLeft;
      var toW = curAct.offsetWidth;
      if (toW <= 0) return true;
      var prev = slideCache[barKey];
      if (animate && prev && (Math.abs(prev.l - toL) > 1 || Math.abs(prev.w - toW) > 1)) {
        pill.style.transition = 'none';
        pill.style.width = prev.w + 'px';
        pill.style.transform = 'translate3d(' + prev.l + 'px, 0, 0)';
        void pill.offsetWidth;
        pill.style.transition = 'transform 220ms cubic-bezier(0.22, 1.12, 0.36, 1), width 220ms cubic-bezier(0.22, 1.12, 0.36, 1)';
      } else {
        pill.style.transition = 'none';
      }
      pill.style.width = toW + 'px';
      pill.style.transform = 'translate3d(' + toL + 'px, 0, 0)';
      slideCache[barKey] = { l: toL, w: toW };
      return true;
    }
    activeSlideSyncers.push(function () { return place(false); });
    requestAnimationFrame(function () { place(true); });
  }

  // 3A-2. Thumb-Anchored Radial Quick Menu (Replaces old Long-Press Peek; strictly inside #bottom-zone!)
  var activeRadial = null;
  function closeRadialMenu() {
    if (activeRadial && activeRadial.parentNode) {
      activeRadial.parentNode.removeChild(activeRadial);
    }
    activeRadial = null;
  }

  function openRadialMenu(clientX, clientY, items) {
    closeRadialMenu();
    if (!items || !items.length) return null;
    var host = document.getElementById('bottom-zone') || document.body;
    var hRect = host.getBoundingClientRect();
    var margin = 74;
    var rx = Math.max(margin, Math.min(hRect.width - margin, clientX - hRect.left));
    var ry = Math.max(margin, Math.min(hRect.height - margin, clientY - hRect.top));

    var overlay = SL.DOM.el('div', 'radial-overlay');
    var hub = SL.DOM.el('div', 'radial-hub');
    hub.style.left = Math.round(rx) + 'px';
    hub.style.top = Math.round(ry) + 'px';

    var centerDot = SL.DOM.el('div', 'radial-center');
    hub.appendChild(centerDot);

    var radius = 54;
    var count = items.length;
    var startAng = count === 3 ? -Math.PI * 0.5 : -Math.PI * 0.75;
    var nodeRecs = [];

    for (var i = 0; i < count; i++) {
      var ang = startAng + (i * Math.PI * 2) / count;
      var nx = Math.round(Math.cos(ang) * radius);
      var ny = Math.round(Math.sin(ang) * radius);
      var it = items[i];
      var btn = SL.DOM.el('button', 'radial-node' + (it.cls ? ' ' + it.cls : ''), it.label);
      btn.style.setProperty('--rx', nx + 'px');
      btn.style.setProperty('--ry', ny + 'px');
      (function (item) {
        btn.addEventListener('click', function (ev) {
          ev.stopPropagation();
          closeRadialMenu();
          if (item.onSelect) item.onSelect();
        });
      })(it);
      hub.appendChild(btn);
      nodeRecs.push({ btn: btn, item: it, dx: nx, dy: ny });
    }

    overlay.appendChild(hub);
    overlay.addEventListener('pointerdown', function (ev) {
      if (ev.target === overlay) {
        ev.stopPropagation();
        closeRadialMenu();
      }
    });
    host.appendChild(overlay);
    activeRadial = overlay;
    if (SL.Audio) SL.Audio.playSe('radial');
    requestAnimationFrame(function () { overlay.classList.add('is-open'); });

    return {
      cx: hRect.left + rx,
      cy: hRect.top + ry,
      nodes: nodeRecs,
      hovered: null,
      updateHover: function (px, py) {
        var vx = px - this.cx;
        var vy = py - this.cy;
        var dist = Math.hypot(vx, vy);
        var best = null, bestD = 9999;
        if (dist >= 22) {
          for (var k = 0; k < this.nodes.length; k++) {
            var nd = this.nodes[k];
            var d = Math.hypot(vx - nd.dx, vy - nd.dy);
            if (d < bestD) { bestD = d; best = nd; }
          }
        }
        if (best !== this.hovered) {
          if (this.hovered) this.hovered.btn.classList.remove('is-hover');
          this.hovered = best;
          if (best) {
            best.btn.classList.add('is-hover');
            if (SL.Audio) SL.Audio.playSe('tap');
          }
        }
        return best;
      }
    };
  }

  function bindRadialMenu(el, getItems, onTap) {
    var timer = null;
    var sx = 0, sy = 0, moved = false, down = false;
    var menuCtrl = null;

    function clearTimer() { if (timer) { clearTimeout(timer); timer = null; } }
    function detachWin() {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    }

    function onWinMove(e) {
      if (!down) return;
      if (menuCtrl) {
        menuCtrl.updateHover(e.clientX, e.clientY);
        return;
      }
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 9) {
        moved = true;
        clearTimer();
      }
    }

    function onWinUp(e) {
      if (!down) return;
      down = false;
      clearTimer();
      detachWin();
      if (menuCtrl) {
        var picked = menuCtrl.updateHover(e.clientX, e.clientY);
        menuCtrl = null;
        if (picked) {
          closeRadialMenu();
          if (picked.item && picked.item.onSelect) picked.item.onSelect();
        }
      }
    }

    function onWinCancel() {
      down = false;
      clearTimer();
      detachWin();
      menuCtrl = null;
    }

    el.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      down = true; moved = false; menuCtrl = null;
      sx = e.clientX; sy = e.clientY;
      clearTimer();
      window.addEventListener('pointermove', onWinMove, { passive: true });
      window.addEventListener('pointerup', onWinUp, { passive: true });
      window.addEventListener('pointercancel', onWinCancel, { passive: true });
      timer = setTimeout(function () {
        if (!down || moved) return;
        if (el.dataset.swiped === '1') return;
        if (el.closest && el.closest('[data-swiping]')) return;
        var items = typeof getItems === 'function' ? getItems() : getItems;
        if (items && items.length) {
          menuCtrl = openRadialMenu(sx, sy, items);
          el.dataset.radialSuppress = String(Date.now());
        }
      }, 310);
    }, { passive: true });

    if (onTap) {
      el.addEventListener('click', function (e) {
        if (Date.now() - Number(el.dataset.radialSuppress || 0) < 460) { e.preventDefault(); return; }
        if (el.dataset.swiped === '1') { e.preventDefault(); return; }
        if (el.closest && el.closest('[data-swiping]')) { e.preventDefault(); return; }
        onTap(e);
      });
    }
  }

  // 3A-3. Contextual Left/Right Swipe-to-Action Row (Equipment: Right=Lock, Left=Equip/Unequip!)
  function bindSwipeRow(wrapEl, innerEl, opts) {
    opts = opts || {};
    var thresh = opts.threshold || 56;
    var maxSlide = opts.maxSlide || 84;
    var down = false, locked = false, aborted = false, armedDir = 0;
    var sx = 0, sy = 0, curDx = 0;

    innerEl.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      down = true; locked = false; aborted = false; armedDir = 0; curDx = 0;
      sx = e.clientX; sy = e.clientY;
      innerEl.style.transition = 'none';
    }, { passive: true });

    innerEl.addEventListener('pointermove', function (e) {
      if (!down || aborted) return;
      var dx = e.clientX - sx;
      var dy = e.clientY - sy;
      if (!locked) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx) * 1.1) { aborted = true; return; }
        if (Math.abs(dx) > 11 && Math.abs(dx) > Math.abs(dy) * 1.45) {
          locked = true;
          wrapEl.dataset.swiped = '1';
          innerEl.dataset.swiped = '1';
        } else {
          return;
        }
      }
      curDx = Math.max(-maxSlide, Math.min(maxSlide, dx * 0.85));
      innerEl.style.transform = 'translate3d(' + Math.round(curDx) + 'px, 0, 0)';
      var nextArmed = curDx >= thresh ? 1 : (curDx <= -thresh ? -1 : 0);
      if (nextArmed !== armedDir) {
        armedDir = nextArmed;
        wrapEl.classList.toggle('is-arm-right', armedDir === 1);
        wrapEl.classList.toggle('is-arm-left', armedDir === -1);
        if (armedDir !== 0 && SL.Audio) SL.Audio.playSe('tap');
      }
    }, { passive: true });

    function finish(cancelled) {
      if (!down) return;
      down = false;
      var fired = (!cancelled && locked) ? armedDir : 0;
      innerEl.style.transition = 'transform 200ms cubic-bezier(0.22, 1, 0.36, 1)';
      innerEl.style.transform = 'translate3d(0, 0, 0)';
      wrapEl.classList.remove('is-arm-right', 'is-arm-left');
      if (locked) {
        setTimeout(function () {
          delete wrapEl.dataset.swiped;
          delete innerEl.dataset.swiped;
        }, 60);
      }
      if (fired === 1 && opts.onSwipeRight) opts.onSwipeRight();
      else if (fired === -1 && opts.onSwipeLeft) opts.onSwipeLeft();
    }

    innerEl.addEventListener('pointerup', function () { finish(false); }, { passive: true });
    innerEl.addEventListener('pointercancel', function () { finish(true); }, { passive: true });
  }

  // 3A-4. Magnetic Drag-to-Reorder Party Slots (Hold 190ms -> Floating Ghost + Target Magnetism!)
  function bindMagneticSwap(dockEl, viewportEl, opts) {
    opts = opts || {};
    var timer = null;
    var dragging = false, fromIdx = -1, hoverIdx = -1;
    var sx = 0, sy = 0, srcCard = null, hoverCard = null, ghost = null;

    function detachWin() {
      window.removeEventListener('pointermove', onWinMove);
      window.removeEventListener('pointerup', onWinUp);
      window.removeEventListener('pointercancel', onWinCancel);
    }

    function cleanup() {
      if (timer) { clearTimeout(timer); timer = null; }
      detachWin();
      if (srcCard) srcCard.classList.remove('is-drag-src');
      if (hoverCard) hoverCard.classList.remove('is-drop-target');
      if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
      srcCard = null; hoverCard = null; ghost = null;
      dragging = false; fromIdx = -1; hoverIdx = -1;
      if (viewportEl) setTimeout(function () { delete viewportEl.dataset.swiping; }, 45);
    }

    function onWinMove(e) {
      if (!dragging) {
        if (timer && Math.hypot(e.clientX - sx, e.clientY - sy) > 10) {
          clearTimeout(timer); timer = null; detachWin(); srcCard = null; fromIdx = -1;
        }
        return;
      }
      if (ghost) ghost.style.transform = 'translate3d(' + Math.round(e.clientX) + 'px, ' + Math.round(e.clientY) + 'px, 0)';
      var el = document.elementFromPoint(e.clientX, e.clientY);
      var tCard = el && el.closest ? el.closest('[data-drag-slot]') : null;
      var tIdx = (tCard && dockEl.contains(tCard)) ? parseInt(tCard.getAttribute('data-drag-slot'), 10) : -1;
      if (tIdx !== hoverIdx) {
        if (hoverCard) hoverCard.classList.remove('is-drop-target');
        hoverIdx = tIdx;
        hoverCard = (tIdx >= 0 && tIdx !== fromIdx && tCard && tCard.getAttribute('data-drag-filled') === '1') ? tCard : null;
        if (hoverCard) {
          hoverCard.classList.add('is-drop-target');
          if (SL.Audio) SL.Audio.playSe('tap');
        }
      }
    }

    function finishDrag(cancelled) {
      if (timer) { clearTimeout(timer); timer = null; }
      if (!dragging) { detachWin(); srcCard = null; fromIdx = -1; return; }
      var f = fromIdx, t = (!cancelled && hoverCard) ? hoverIdx : -1;
      cleanup();
      if (t >= 0 && t !== f && opts.onSwap) {
        if (SL.Audio) SL.Audio.playSe('equip');
        opts.onSwap(f, t);
      }
    }

    function onWinUp() { finishDrag(false); }
    function onWinCancel() { finishDrag(true); }

    dockEl.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      var card = e.target && e.target.closest ? e.target.closest('[data-drag-slot]') : null;
      if (!card || card.getAttribute('data-drag-filled') !== '1') return;
      fromIdx = parseInt(card.getAttribute('data-drag-slot'), 10);
      if (isNaN(fromIdx)) return;
      sx = e.clientX; sy = e.clientY;
      srcCard = card;
      window.addEventListener('pointermove', onWinMove, { passive: true });
      window.addEventListener('pointerup', onWinUp, { passive: true });
      window.addEventListener('pointercancel', onWinCancel, { passive: true });
      timer = setTimeout(function () {
        dragging = true;
        if (viewportEl) viewportEl.dataset.swiping = '1';
        srcCard.classList.add('is-drag-src');
        var label = srcCard.getAttribute('data-drag-label') || '移動中';
        ghost = SL.DOM.el('div', 'drag-ghost-chip', label);
        ghost.style.transform = 'translate3d(' + Math.round(sx) + 'px, ' + Math.round(sy) + 'px, 0)';
        document.body.appendChild(ghost);
        if (SL.Audio) SL.Audio.playSe('radial');
      }, 190);
    }, { passive: true });
  }

  // 3B. True Multi-Slide Carousel Swipe Pager (Adjacent slides visibly track 1:1 under finger — ZERO sudden pop-in!)
  function bindCarouselPager(viewportEl, trackEl, opts) {
    opts = opts || {};
    var count = Math.max(1, opts.count || 1);
    var curIdx = Math.max(0, Math.min(count - 1, opts.index || 0));
    var down = false, lockedX = false, aborted = false, draggingAny = false;
    var sx = 0, sy = 0, lastX = 0, startT = 0;

    function getWidth() {
      return viewportEl.clientWidth || 340;
    }

    function setPos(idx, dx, animate) {
      var w = getWidth();
      var x = -(idx * w) + (dx || 0);
      trackEl.style.transition = animate ? 'transform 230ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      trackEl.style.transform = 'translate3d(' + Math.round(x) + 'px, 0, 0)';
    }

    // Snap cleanly to initial slide immediately & after layout frame
    setPos(curIdx, 0, false);
    requestAnimationFrame(function () { setPos(curIdx, 0, false); });

    viewportEl.addEventListener('pointerdown', function (e) {
      if (count <= 1) return;
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('.px-scroll-thumb, .scrub-track, input, textarea')) return;
      down = true; lockedX = false; aborted = false; draggingAny = false;
      sx = lastX = e.clientX;
      sy = e.clientY;
      startT = performance.now();
      trackEl.style.transition = 'none';
    }, { passive: true });

    viewportEl.addEventListener('pointermove', function (e) {
      if (!down || aborted) return;
      var dx = e.clientX - sx;
      var dy = e.clientY - sy;
      if (!lockedX) {
        if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx) * 1.1) {
          aborted = true;
          setPos(curIdx, 0, true);
          return;
        }
        if (Math.abs(dx) > 9 && Math.abs(dx) > Math.abs(dy) * 1.15) {
          lockedX = true;
          draggingAny = true;
          viewportEl.dataset.swiping = '1';
        } else {
          return;
        }
      }
      lastX = e.clientX;
      var effDx = dx;
      if ((dx > 0 && curIdx <= 0) || (dx < 0 && curIdx >= count - 1)) {
        effDx = dx * 0.28;
      }
      setPos(curIdx, effDx, false);
    }, { passive: true });

    function finish(e, cancelled) {
      if (!down) return;
      down = false;
      if (draggingAny) {
        setTimeout(function () { delete viewportEl.dataset.swiping; }, 40);
      }
      if (!lockedX || cancelled) {
        setPos(curIdx, 0, true);
        return;
      }
      var dx = (e && e.clientX !== undefined ? e.clientX : lastX) - sx;
      var dt = Math.max(16, performance.now() - startT);
      var vx = dx / dt;
      var w = getWidth();
      var nextIdx = curIdx;
      if ((dx < -w * 0.22 || (vx < -0.32 && dx < -22)) && curIdx < count - 1) {
        nextIdx = curIdx + 1;
      } else if ((dx > w * 0.22 || (vx > 0.32 && dx > 22)) && curIdx > 0) {
        nextIdx = curIdx - 1;
      }

      if (nextIdx !== curIdx) {
        curIdx = nextIdx;
        if (SL.Audio) SL.Audio.playSe('swipe');
        setPos(curIdx, 0, true);
        // Notify AFTER smooth spring settles onto the already-visible slide!
        setTimeout(function () {
          if (opts.onChange) opts.onChange(curIdx);
        }, 190);
      } else {
        setPos(curIdx, 0, true);
      }
    }

    viewportEl.addEventListener('pointerup', function (e) { finish(e, false); }, { passive: true });
    viewportEl.addEventListener('pointercancel', function (e) { finish(e, true); }, { passive: true });

    return {
      goTo: function (idx, animate) {
        var ni = Math.max(0, Math.min(count - 1, idx));
        curIdx = ni;
        setPos(curIdx, 0, animate !== false);
      },
      sync: function () { setPos(curIdx, 0, false); }
    };
  }

  // 3C. Accelerating Hold-to-Repeat (Exchange - / + buttons: starts at 1, accelerates to +5!)
  function bindHoldRepeat(btn, onStep) {
    var timer = null;
    var interval = null;
    var ticks = 0;
    function stop() { clearTimeout(timer); clearInterval(interval); timer = null; interval = null; ticks = 0; }
    btn.addEventListener('pointerdown', function (e) {
      if (btn.disabled) return;
      e.preventDefault();
      ticks = 0;
      onStep(1);
      stop();
      timer = setTimeout(function () {
        interval = setInterval(function () {
          if (btn.disabled) { stop(); return; }
          ticks++;
          var delta = ticks > 16 ? 5 : (ticks > 8 ? 2 : 1);
          onStep(delta);
        }, 72);
      }, 340);
    });
    btn.addEventListener('pointerup', stop);
    btn.addEventListener('pointercancel', stop);
    btn.addEventListener('pointerleave', stop);
  }

  // 3D. Variable-Speed Horizontal Scrubber Bar (Slide smoothly to choose Exchange quantity!)
  function bindScrubBar(trackEl, fillEl, knobEl, minVal, maxVal, getVal, onChange) {
    var dragging = false;
    var lastVal = getVal();

    function syncVisual(val) {
      var span = Math.max(1, maxVal - minVal);
      var pct = maxVal <= minVal ? 0 : ((val - minVal) / span) * 100;
      pct = Math.max(0, Math.min(100, pct));
      fillEl.style.width = pct + '%';
      knobEl.style.left = pct + '%';
    }

    function updateFromPointer(e) {
      var rect = trackEl.getBoundingClientRect();
      if (rect.width <= 0) return;
      var rawRatio = (e.clientX - rect.left) / rect.width;
      var vDist = Math.abs(e.clientY - (rect.top + rect.height * 0.5));
      var val;
      if (vDist > 42 && maxVal - minVal > 8) {
        var stepScale = vDist > 90 ? 0.25 : 0.5;
        var deltaRatio = ((e.movementX || 0) / rect.width) * stepScale;
        var curR = (getVal() - minVal) / Math.max(1, maxVal - minVal);
        val = Math.round(minVal + Math.max(0, Math.min(1, curR + deltaRatio)) * (maxVal - minVal));
      } else {
        val = Math.round(minVal + Math.max(0, Math.min(1, rawRatio)) * (maxVal - minVal));
      }
      val = Math.max(minVal, Math.min(maxVal, val));
      if (val !== lastVal) {
        lastVal = val;
        syncVisual(val);
        onChange(val);
      }
    }

    trackEl.addEventListener('pointerdown', function (e) {
      if (maxVal <= minVal) return;
      dragging = true;
      lastVal = getVal();
      if (trackEl.setPointerCapture) trackEl.setPointerCapture(e.pointerId);
      e.preventDefault();
      updateFromPointer(e);
    });
    trackEl.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      updateFromPointer(e);
    });
    function end(e) {
      if (!dragging) return;
      dragging = false;
      if (e && trackEl.releasePointerCapture) {
        try { trackEl.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    trackEl.addEventListener('pointerup', end);
    trackEl.addEventListener('pointercancel', end);
    syncVisual(getVal());
    return { sync: syncVisual };
  }

  // 3E. Drag-to-Select (Bulk Sell Equipment: slide across rows to mark/unmark continuously!)
  function bindDragSelect(listEl, onTouchRow) {
    var active = false;
    var mode = null;
    var visited = {};

    function hitAt(x, y) {
      var el = document.elementFromPoint(x, y);
      var row = el && el.closest ? el.closest('[data-bulk-uid]') : null;
      if (!row || !listEl.contains(row)) return;
      var uid = row.getAttribute('data-bulk-uid');
      if (!uid || visited[uid]) return;
      visited[uid] = 1;
      mode = onTouchRow(uid, mode);
    }

    listEl.addEventListener('pointerdown', function (e) {
      var row = e.target && e.target.closest ? e.target.closest('[data-bulk-uid]') : null;
      if (!row) return;
      var rect = row.getBoundingClientRect();
      if (e.clientX - rect.left <= 68) {
        active = true;
        mode = null;
        visited = {};
        hitAt(e.clientX, e.clientY);
        e.preventDefault();
      }
    });
    listEl.addEventListener('pointermove', function (e) {
      if (!active) return;
      e.preventDefault();
      hitAt(e.clientX, e.clientY);
    });
    function end() { active = false; mode = null; visited = {}; }
    listEl.addEventListener('pointerup', end);
    listEl.addEventListener('pointercancel', end);
  }

  // 3F. Dedicated Pull-Down Gate Lever (Used on Summon Gate — crystal clear gauge & release feedback!)
  function bindPullAction(zoneEl, opts) {
    opts = opts || {};
    var threshold = opts.threshold || 56;
    var pulling = false, sy = 0, pulled = 0, readyFired = false;

    function resetVis() {
      if (opts.fillEl) opts.fillEl.style.width = '0%';
      if (opts.knobEl) opts.knobEl.style.transform = 'translateY(0px)';
      if (opts.labelEl) opts.labelEl.textContent = opts.idleText || '▼ 下に引っ張ってゲート開放';
      zoneEl.classList.remove('is-pulling', 'is-armed');
    }

    zoneEl.addEventListener('pointerdown', function (e) {
      if (opts.canPull && !opts.canPull()) return;
      pulling = true;
      readyFired = false;
      sy = e.clientY;
      pulled = 0;
      zoneEl.classList.add('is-pulling');
      if (zoneEl.setPointerCapture) zoneEl.setPointerCapture(e.pointerId);
      e.preventDefault();
    });

    zoneEl.addEventListener('pointermove', function (e) {
      if (!pulling) return;
      var dy = Math.max(0, e.clientY - sy);
      pulled = Math.min(threshold + 24, dy * 0.85);
      var pct = Math.min(100, Math.round((pulled / threshold) * 100));
      if (opts.fillEl) opts.fillEl.style.width = pct + '%';
      if (opts.knobEl) opts.knobEl.style.transform = 'translateY(' + Math.min(16, Math.round(pulled * 0.25)) + 'px)';
      var armed = pulled >= threshold;
      zoneEl.classList.toggle('is-armed', armed);
      if (armed && !readyFired) {
        readyFired = true;
        if (SL.Audio) SL.Audio.playSe('tap');
      }
      if (opts.labelEl) {
        opts.labelEl.textContent = armed
          ? (opts.armedText || '★ 離して召喚ゲートを開放！')
          : ((opts.pullingText || 'そのまま下へ引く… ') + pct + '%');
      }
    });

    function finish(e, cancelled) {
      if (!pulling) return;
      pulling = false;
      if (e && zoneEl.releasePointerCapture) {
        try { zoneEl.releasePointerCapture(e.pointerId); } catch (err) {}
      }
      var armed = !cancelled && pulled >= threshold;
      resetVis();
      if (armed && opts.onTrigger) {
        if (SL.Audio) SL.Audio.playSe('swipe');
        opts.onTrigger();
      }
    }

    zoneEl.addEventListener('pointerup', function (e) { finish(e, false); });
    zoneEl.addEventListener('pointercancel', function (e) { finish(e, true); });
    resetVis();
  }

  // 3G. Zero-Flicker Custom Inset Draggable Scrollbar + Live Index Pill + Smart Scroll-to-Top Pill!
  function enhanceScrollBox(wrapEl, scrollEl, opts) {
    opts = opts || {};
    var track = SL.DOM.el('div', 'px-scroll-track is-hidden');
    var thumb = SL.DOM.el('div', 'px-scroll-thumb');
    var pill = opts.getIndexLabel ? SL.DOM.el('div', 'px-scroll-pill') : null;
    var topPill = SL.DOM.el('button', 'scroll-top-pill', '▲ 先頭');
    topPill.addEventListener('click', function (e) {
      e.stopPropagation();
      if (SL.Audio) SL.Audio.playSe('swipe');
      try { scrollEl.scrollTo({ top: 0, behavior: 'smooth' }); }
      catch (err) { scrollEl.scrollTop = 0; }
    });
    track.appendChild(thumb);
    wrapEl.appendChild(track);
    if (pill) wrapEl.appendChild(pill);
    wrapEl.appendChild(topPill);

    var dragging = false;
    var dragStartY = 0;
    var dragStartScroll = 0;
    var rafPending = false;
    var lastH = -1, lastTop = -1, lastHidden = true, lastTopVis = false;

    function updatePill(topPx) {
      if (!pill || !opts.getIndexLabel) return;
      var lbl = opts.getIndexLabel(scrollEl);
      if (lbl) {
        pill.textContent = lbl;
        pill.style.top = Math.max(4, Math.min(Math.max(4, scrollEl.clientHeight - 28), topPx)) + 'px';
        pill.classList.add('is-show');
      } else {
        pill.classList.remove('is-show');
      }
    }

    function syncThumb() {
      rafPending = false;
      var sh = scrollEl.scrollHeight;
      var ch = scrollEl.clientHeight;
      var showTop = (sh > ch + 200 && scrollEl.scrollTop > 160);
      if (showTop !== lastTopVis) {
        topPill.classList.toggle('is-show', showTop);
        lastTopVis = showTop;
      }
      if (ch <= 0 || sh <= ch + 2) {
        if (!lastHidden) {
          track.classList.add('is-hidden');
          lastHidden = true;
        }
        return;
      }
      if (lastHidden) {
        track.classList.remove('is-hidden');
        lastHidden = false;
      }
      var ratio = ch / sh;
      var th = Math.max(24, Math.floor(ch * ratio));
      var maxScroll = Math.max(1, sh - ch);
      var maxTop = Math.max(1, ch - th);
      var top = Math.round((scrollEl.scrollTop / maxScroll) * maxTop);
      if (th !== lastH) { thumb.style.height = th + 'px'; lastH = th; }
      if (top !== lastTop) { thumb.style.transform = 'translateY(' + top + 'px)'; lastTop = top; }
      if (dragging) updatePill(top);
    }

    scrollEl.addEventListener('scroll', function () {
      if (!rafPending) {
        rafPending = true;
        requestAnimationFrame(syncThumb);
      }
    }, { passive: true });

    thumb.addEventListener('pointerdown', function (e) {
      dragging = true;
      dragStartY = e.clientY;
      dragStartScroll = scrollEl.scrollTop;
      thumb.classList.add('is-dragging');
      if (thumb.setPointerCapture) thumb.setPointerCapture(e.pointerId);
      syncThumb();
      e.preventDefault();
      e.stopPropagation();
    });
    thumb.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var sh = scrollEl.scrollHeight;
      var ch = scrollEl.clientHeight;
      var th = thumb.offsetHeight || 24;
      var maxScroll = Math.max(1, sh - ch);
      var maxTop = Math.max(1, ch - th);
      scrollEl.scrollTop = dragStartScroll + ((e.clientY - dragStartY) / maxTop) * maxScroll;
      syncThumb();
    });
    function endDrag(e) {
      if (!dragging) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
      if (pill) pill.classList.remove('is-show');
      if (e && thumb.releasePointerCapture) {
        try { thumb.releasePointerCapture(e.pointerId); } catch (err) {}
      }
    }
    thumb.addEventListener('pointerup', endDrag);
    thumb.addEventListener('pointercancel', endDrag);

    requestAnimationFrame(syncThumb);
    return { sync: syncThumb };
  }

  function init() {
    syncSafeVars();
    installTouchGuards();
    window.addEventListener('resize', function () { syncSafeVars(); resyncAllSlidePills(); });
    window.addEventListener('orientationchange', function () { setTimeout(function () { syncSafeVars(); resyncAllSlidePills(); }, 120); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', function () { syncSafeVars(); resyncAllSlidePills(); });
  }

  SL.Input = {
    init: init,
    syncSafeVars: syncSafeVars,
    enhanceSlidingBar: enhanceSlidingBar,
    bindRadialMenu: bindRadialMenu,
    closeRadialMenu: closeRadialMenu,
    bindSwipeRow: bindSwipeRow,
    bindMagneticSwap: bindMagneticSwap,
    bindCarouselPager: bindCarouselPager,
    bindHoldRepeat: bindHoldRepeat,
    bindScrubBar: bindScrubBar,
    bindDragSelect: bindDragSelect,
    bindPullAction: bindPullAction,
    enhanceScrollBox: enhanceScrollBox
  };
})(window.SL = window.SL || {});
