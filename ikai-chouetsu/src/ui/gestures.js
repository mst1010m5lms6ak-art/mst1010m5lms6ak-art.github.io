(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 超高感度スワイプ（window捕捉＋リアルタイム追従演出）＆ドラッグ＆ドロップ統合エンジン
  let ghostEl = null;
  let activeDrag = null;
  let currentDropEl = null;

  function init() {
    ghostEl = document.getElementById('dnd-ghost');
  }

  // 下半分での左右スワイプ：マウス・タッチ・ペンすべてに高感度反応＋視覚追従
  function attachHorizontalSwipe(targetEl, onSwipeDir) {
    let tracking = false;
    let pointerId = null;
    let startX = 0;
    let startY = 0;
    let startTs = 0;
    let lockedHorizontal = false;
    const stageEl = document.getElementById('lower-tab-stage');
    const hintEl = document.getElementById('horizon-swipe-hint');

    function resetVisual() {
      if (stageEl) stageEl.style.transform = '';
      if (hintEl) {
        hintEl.classList.remove('is-swiping');
        hintEl.textContent = '◀ スワイプ切替 ▶';
      }
    }

    targetEl.addEventListener('pointerdown', function (ev) {
      if (activeDrag) return;
      if (ev.button && ev.button !== 0) return;
      if (ev.target && ev.target.closest && ev.target.closest('.drag-grip, .board-cell, .relic-socket, .custom-scroll-gutter, textarea')) {
        return;
      }
      tracking = true;
      pointerId = ev.pointerId;
      startX = ev.clientX;
      startY = ev.clientY;
      startTs = performance.now();
      lockedHorizontal = false;
    }, { passive: true });

    window.addEventListener('pointermove', function (ev) {
      if (!tracking || activeDrag || ev.pointerId !== pointerId) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!lockedHorizontal) {
        if (Math.abs(dx) >= 14 && Math.abs(dx) > Math.abs(dy) * 1.25) {
          lockedHorizontal = true;
        } else if (Math.abs(dy) >= 18) {
          tracking = false;
          resetVisual();
          return;
        }
      }
      if (lockedHorizontal) {
        const clamped = Math.max(-28, Math.min(28, dx * 0.25));
        if (stageEl) stageEl.style.transform = 'translateX(' + clamped.toFixed(1) + 'px)';
        if (hintEl) {
          hintEl.classList.add('is-swiping');
          hintEl.textContent = dx < 0 ? '次の機能へ ▶' : '◀ 前の機能へ';
        }
      }
    }, { passive: true });

    function finishSwipe(ev) {
      if (!tracking || ev.pointerId !== pointerId) return;
      tracking = false;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      const dt = Math.max(1, performance.now() - startTs);
      const velocity = Math.abs(dx) / dt;
      resetVisual();
      if (activeDrag) return;
      // 高感度閾値：距離32px以上または高速フリック＋横方向優位
      if (Math.abs(dx) >= 32 && Math.abs(dx) > Math.abs(dy) * 1.2 && (Math.abs(dx) >= 42 || velocity >= 0.24)) {
        NS.Audio.swipe();
        onSwipeDir(dx < 0 ? 1 : -1);
      }
    }

    window.addEventListener('pointerup', finishSwipe, { passive: true });
    window.addEventListener('pointercancel', function (ev) {
      if (tracking && ev.pointerId === pointerId) {
        tracking = false;
        resetVisual();
      }
    }, { passive: true });
  }

  // 高感度ドラッグ＆ドロップ（指移動7pxで即起動・ゴースト追従・吸着ハイライト）
  function makeDraggable(handleEl, opts) {
    handleEl.addEventListener('pointerdown', function (ev) {
      if (ev.button && ev.button !== 0) return;
      ev.stopPropagation();

      const startX = ev.clientX;
      const startY = ev.clientY;
      let started = false;
      const pointerId = ev.pointerId;

      function clearHighlight() {
        if (currentDropEl) {
          currentDropEl.classList.remove('is-drop-target');
          currentDropEl = null;
        }
      }

      function onMove(mv) {
        if (mv.pointerId !== pointerId) return;
        const dist = Math.hypot(mv.clientX - startX, mv.clientY - startY);
        if (!started) {
          if (dist < 7) return;
          started = true;
          activeDrag = opts;
          if (ghostEl) {
            ghostEl.textContent = opts.label || '移動中';
            ghostEl.classList.remove('is-hidden');
          }
          if (opts.onStart) opts.onStart();
        }
        mv.preventDefault();
        if (ghostEl) {
          ghostEl.style.left = mv.clientX + 'px';
          ghostEl.style.top = (mv.clientY - 18) + 'px';
        }
        const hit = document.elementFromPoint(mv.clientX, mv.clientY);
        const dropZone = hit && hit.closest ? hit.closest(opts.dropSelector) : null;
        if (dropZone !== currentDropEl) {
          clearHighlight();
          if (dropZone) {
            dropZone.classList.add('is-drop-target');
            currentDropEl = dropZone;
          }
        }
      }

      function onEnd(up) {
        if (up.pointerId !== pointerId) return;
        window.removeEventListener('pointermove', onMove);
        window.removeEventListener('pointerup', onEnd);
        window.removeEventListener('pointercancel', onEnd);
        if (started) {
          const finalTarget = currentDropEl;
          clearHighlight();
          if (ghostEl) ghostEl.classList.add('is-hidden');
          activeDrag = null;
          if (finalTarget && opts.onDrop) {
            opts.onDrop(finalTarget, opts.payload);
          } else if (opts.onDropOutside) {
            opts.onDropOutside(opts.payload);
          }
        } else if (opts.onTap) {
          opts.onTap(opts.payload);
        }
      }

      window.addEventListener('pointermove', onMove, { passive: false });
      window.addEventListener('pointerup', onEnd);
      window.addEventListener('pointercancel', onEnd);
    });
  }

  NS.Gestures = Object.freeze({
    init,
    attachHorizontalSwipe,
    makeDraggable,
    isDragging() { return Boolean(activeDrag); }
  });
})(window);
