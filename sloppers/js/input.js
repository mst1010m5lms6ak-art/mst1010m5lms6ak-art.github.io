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

  // 3A. Long-Press Peek (Hold >= 300ms to temporarily inspect detail in top view; release restores!)
  function bindPeek(el, onPeekStart, onPeekEnd, onTap) {
    var timer = null;
    var sx = 0, sy = 0, peeking = false, moved = false, down = false;
    el.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      down = true; peeking = false; moved = false;
      sx = e.clientX; sy = e.clientY;
      clearTimeout(timer);
      timer = setTimeout(function () {
        if (down && !moved) {
          peeking = true;
          if (SL.Audio) SL.Audio.playSe('tap');
          if (onPeekStart) onPeekStart(e);
        }
      }, 300);
    });
    el.addEventListener('pointermove', function (e) {
      if (!down) return;
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 8) {
        moved = true;
        clearTimeout(timer);
      }
    });
    function release(e, fireTap) {
      if (!down) return;
      down = false;
      clearTimeout(timer);
      if (peeking) {
        peeking = false;
        if (onPeekEnd) onPeekEnd(e);
        el.dataset.peekSuppress = String(Date.now());
      } else if (fireTap && !moved && onTap) {
        onTap(e);
      }
    }
    el.addEventListener('pointerup', function (e) { release(e, true); });
    el.addEventListener('pointercancel', function (e) { release(e, false); });
    el.addEventListener('pointerleave', function (e) { if (peeking) release(e, false); });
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

  // 3G. Zero-Flicker Custom Inset Draggable Scrollbar + Live Index Pill!
  function enhanceScrollBox(wrapEl, scrollEl, opts) {
    opts = opts || {};
    var track = SL.DOM.el('div', 'px-scroll-track is-hidden');
    var thumb = SL.DOM.el('div', 'px-scroll-thumb');
    var pill = opts.getIndexLabel ? SL.DOM.el('div', 'px-scroll-pill') : null;
    track.appendChild(thumb);
    wrapEl.appendChild(track);
    if (pill) wrapEl.appendChild(pill);

    var dragging = false;
    var dragStartY = 0;
    var dragStartScroll = 0;
    var rafPending = false;
    var lastH = -1, lastTop = -1, lastHidden = true;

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
    window.addEventListener('resize', syncSafeVars);
    window.addEventListener('orientationchange', function () { setTimeout(syncSafeVars, 120); });
    if (window.visualViewport) window.visualViewport.addEventListener('resize', syncSafeVars);
  }

  SL.Input = {
    init: init,
    syncSafeVars: syncSafeVars,
    bindPeek: bindPeek,
    bindCarouselPager: bindCarouselPager,
    bindHoldRepeat: bindHoldRepeat,
    bindScrubBar: bindScrubBar,
    bindDragSelect: bindDragSelect,
    bindPullAction: bindPullAction,
    enhanceScrollBox: enhanceScrollBox
  };
})(window.SL = window.SL || {});
