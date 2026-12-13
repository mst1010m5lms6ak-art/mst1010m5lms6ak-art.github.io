(function (SL) {
  'use strict';

  var safeProbe = null;
  var lastTouchTime = 0;
  var lastTouchX = 0;
  var lastTouchY = 0;

  // 1. SafeArea Probe (Strict CSP: class-based, zero inline style)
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
    var vh = (window.visualViewport && window.visualViewport.height) || window.innerHeight || document.documentElement.clientHeight;
    if (standalone && ios && window.screen && Math.abs(vh - window.screen.height) < 120) {
      vh = window.screen.height;
    }
    root.style.setProperty('--app-h', Math.round(vh) + 'px');
    root.style.setProperty('--safe-top', Math.max(2, Math.round(topPx)) + 'px');
    root.style.setProperty('--safe-bottom', Math.max(2, Math.round(botPx)) + 'px');

    var shell = document.getElementById('app-shell');
    if (shell) {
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

    var blockedClickTarget = null;
    var blockedStartX = 0;
    var blockedStartY = 0;

    document.addEventListener('touchstart', function (e) {
      SL.Audio.unlock();
      if (e.touches.length > 1) { e.preventDefault(); return; }
      if (isEditable(e.target)) return;
      var t = e.touches[0];
      var now = Date.now();
      var dt = now - lastTouchTime;
      var dist = Math.hypot(t.clientX - lastTouchX, t.clientY - lastTouchY);
      lastTouchTime = now;
      lastTouchX = t.clientX;
      lastTouchY = t.clientY;
      if (dt > 0 && dt < 440 && dist < 40) {
        e.preventDefault();
        blockedClickTarget = e.target;
        blockedStartX = t.clientX;
        blockedStartY = t.clientY;
      } else {
        blockedClickTarget = null;
      }
    }, { passive: false });

    document.addEventListener('touchend', function (e) {
      if (!blockedClickTarget) return;
      var target = blockedClickTarget;
      blockedClickTarget = null;
      var t = e.changedTouches && e.changedTouches[0];
      if (t && Math.hypot(t.clientX - blockedStartX, t.clientY - blockedStartY) < 16) {
        var clickable = target.closest ? target.closest('button, [role="button"], [role="switch"], .list-row, .slot-card') : target;
        if (clickable && typeof clickable.click === 'function' && !clickable.disabled) {
          clickable.click();
        }
      }
    }, { passive: true });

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
      if (Math.hypot(e.clientX - sx, e.clientY - sy) > 12) {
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
        // Prevent synthetic click after peek release
        el.dataset.peekSuppress = String(Date.now());
      } else if (fireTap && !moved && onTap) {
        onTap(e);
      }
    }
    el.addEventListener('pointerup', function (e) { release(e, true); });
    el.addEventListener('pointercancel', function (e) { release(e, false); });
    el.addEventListener('pointerleave', function (e) { if (peeking) release(e, false); });
  }

  // 3B. Arrow-less Physics-Tracking Swipe Pager (1:1 finger follow + rubber-band edge + velocity flick + spring!)
  function bindSwipePager(containerEl, trackEl, opts) {
    opts = opts || {};
    var down = false, lockedX = false, aborted = false;
    var sx = 0, sy = 0, lastX = 0, startT = 0;

    function resetTransform(animate) {
      if (!trackEl) return;
      trackEl.style.transition = animate ? 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)' : 'none';
      trackEl.style.transform = 'translateX(0px)';
    }

    containerEl.addEventListener('pointerdown', function (e) {
      if (e.button && e.button !== 0) return;
      if (e.target && e.target.closest && e.target.closest('.px-scroll-thumb, .scrub-track, input, textarea, [data-drag-slot]')) return;
      down = true; lockedX = false; aborted = false;
      sx = lastX = e.clientX;
      sy = e.clientY;
      startT = performance.now();
      if (trackEl) trackEl.style.transition = 'none';
    }, { passive: true });

    containerEl.addEventListener('pointermove', function (e) {
      if (!down || aborted) return;
      var dx = e.clientX - sx;
      var dy = e.clientY - sy;
      if (!lockedX) {
        if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.15) {
          aborted = true;
          resetTransform(true);
          return;
        }
        if (Math.abs(dx) > 10 && Math.abs(dx) > Math.abs(dy) * 1.2) {
          lockedX = true;
        } else {
          return;
        }
      }
      lastX = e.clientX;
      var canPrev = opts.canPrev ? opts.canPrev() : true;
      var canNext = opts.canNext ? opts.canNext() : true;
      var effDx = dx;
      // Exponential rubber-band edge resistance when hitting boundary
      if ((dx > 0 && !canPrev) || (dx < 0 && !canNext)) {
        effDx = dx * 0.26;
      }
      if (trackEl) trackEl.style.transform = 'translateX(' + Math.round(effDx) + 'px)';
    }, { passive: true });

    function finish(e, cancelled) {
      if (!down) return;
      down = false;
      if (!lockedX || cancelled) {
        resetTransform(true);
        return;
      }
      var dx = (e && e.clientX !== undefined ? e.clientX : lastX) - sx;
      var dt = Math.max(16, performance.now() - startT);
      var vx = dx / dt; // px/ms
      var w = containerEl.clientWidth || 340;
      var canPrev = opts.canPrev ? opts.canPrev() : true;
      var canNext = opts.canNext ? opts.canNext() : true;
      var hitNext = (dx < -w * 0.24 || (vx < -0.35 && dx < -24)) && canNext;
      var hitPrev = (dx > w * 0.24 || (vx > 0.35 && dx > 24)) && canPrev;

      if (hitNext && opts.onNext) {
        if (SL.Audio) SL.Audio.playSe('swipe');
        if (trackEl) {
          trackEl.style.transition = 'transform 130ms ease-out';
          trackEl.style.transform = 'translateX(' + (-Math.round(w * 0.35)) + 'px)';
        }
        setTimeout(function () { opts.onNext(); }, 90);
      } else if (hitPrev && opts.onPrev) {
        if (SL.Audio) SL.Audio.playSe('swipe');
        if (trackEl) {
          trackEl.style.transition = 'transform 130ms ease-out';
          trackEl.style.transform = 'translateX(' + Math.round(w * 0.35) + 'px)';
        }
        setTimeout(function () { opts.onPrev(); }, 90);
      } else {
        resetTransform(true);
      }
    }

    containerEl.addEventListener('pointerup', function (e) { finish(e, false); }, { passive: true });
    containerEl.addEventListener('pointercancel', function (e) { finish(e, true); }, { passive: true });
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
      // Variable-rate fine scrubbing when dragging finger vertically away from track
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
    var mode = null; // true = mark, false = unmark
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
      // Activate drag-select on left edge grip or horizontal-intent press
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

  // 3F. Pull-to-Refresh (Arena: pull down at scrollTop=0 to re-scan 3 candidates!)
  function bindPullRefresh(scrollEl, hintEl, onRefresh) {
    var pulling = false, sy = 0, pulled = 0;
    scrollEl.addEventListener('pointerdown', function (e) {
      if (scrollEl.scrollTop <= 1) {
        pulling = true;
        sy = e.clientY;
        pulled = 0;
      }
    }, { passive: true });
    scrollEl.addEventListener('pointermove', function (e) {
      if (!pulling) return;
      if (scrollEl.scrollTop > 2) { pulling = false; hintEl.style.height = '0px'; return; }
      var dy = e.clientY - sy;
      if (dy > 8) {
        pulled = Math.min(64, dy * 0.55);
        hintEl.style.height = Math.round(pulled * 0.45) + 'px';
        hintEl.textContent = pulled >= 46 ? '離して別の対戦相手を再探索！' : '下に引っ張って再探索…';
      }
    }, { passive: true });
    function end() {
      if (!pulling) return;
      pulling = false;
      hintEl.style.height = '0px';
      if (pulled >= 46 && onRefresh) {
        if (SL.Audio) SL.Audio.playSe('swipe');
        onRefresh();
      }
      pulled = 0;
    }
    scrollEl.addEventListener('pointerup', end, { passive: true });
    scrollEl.addEventListener('pointercancel', end, { passive: true });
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

    // Sync immediately once mounted to prevent 1-frame flash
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
    bindSwipePager: bindSwipePager,
    bindHoldRepeat: bindHoldRepeat,
    bindScrubBar: bindScrubBar,
    bindDragSelect: bindDragSelect,
    bindPullRefresh: bindPullRefresh,
    enhanceScrollBox: enhanceScrollBox
  };
})(window.SL = window.SL || {});
