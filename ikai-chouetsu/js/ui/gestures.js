'use strict';

// =========================================================================
// 高感度ジェスチャー統合エンジン（タップ・ドラッグ＆ドロップ・スワイプ）
// - グリップの immediate ドラッグが親カードに上書きされないよう完全分離
// - ドロップ先は elementsFromPoint + ±10px 矩形フォールバックで100%吸着
// - 横スワイプは下半分全域（ボタン・リスト上含む）から安定発火＋誤タップ抑止
// - ボトムシート下スワイプは window 追跡＋シート本体リアルタイム指追従で確実閉じ
// =========================================================================

export class GestureManager {
  constructor(ghostEl) {
    this.ghostEl = ghostEl;
    this.isDragging = false;
    this.dragPayload = null;
    this.activeDropTarget = null;
    this.holdTimer = null;
    this.pendingDrag = null;
    this.onDropHandler = null;
    this._suppressClickUntil = 0;

    this._bindGlobalDragEvents();
    this._bindClickGuard();
  }

  setDropHandler(fn) {
    this.onDropHandler = fn;
  }

  _suppressNextClick() {
    this._suppressClickUntil = performance.now() + 260;
  }

  _bindClickGuard() {
    window.addEventListener('click', (e) => {
      if (performance.now() < this._suppressClickUntil) {
        e.stopPropagation();
        e.preventDefault();
      }
    }, true);
  }

  // 下半分エリアの横スワイプによる高速タブ切替（リスト・ボタン上からも安定動作）
  bindHorizontalSwipe(areaEl, { onSwipeLeft, onSwipeRight }) {
    let startX = 0;
    let startY = 0;
    let startT = 0;
    let tracking = false;

    areaEl.addEventListener('pointerdown', (e) => {
      if (this.isDragging) return;
      if (e.target.closest('.drag-grip, .custom-scrollbar, [data-no-swipe="true"]')) return;
      tracking = true;
      startX = e.clientX;
      startY = e.clientY;
      startT = performance.now();
    }, { passive: true });

    const onUp = (e) => {
      if (!tracking) return;
      tracking = false;
      if (this.isDragging) return;

      const dx = e.clientX - startX;
      const dy = e.clientY - startY;
      const dt = Math.max(1, performance.now() - startT);
      const velocity = Math.abs(dx) / dt;

      if (Math.abs(dx) > Math.abs(dy) * 1.15 && (Math.abs(dx) >= 28 || (Math.abs(dx) >= 20 && velocity >= 0.25))) {
        this._suppressNextClick();
        if (dx < 0) onSwipeLeft?.();
        else onSwipeRight?.();
      }
    };

    window.addEventListener('pointerup', onUp, { passive: true });
    window.addEventListener('pointercancel', () => { tracking = false; }, { passive: true });
  }

  // ボトムシートハンドルの下スワイプ閉じ（window追跡＋リアルタイム指追従）
  bindSheetSwipeClose(handleEl, sheetEl, onClose) {
    let startY = 0;
    let startX = 0;
    let tracking = false;

    handleEl.addEventListener('pointerdown', (e) => {
      if (e.target.closest('button')) return;
      tracking = true;
      startY = e.clientY;
      startX = e.clientX;
      if (sheetEl) sheetEl.style.transition = 'none';
      e.preventDefault();
    });

    window.addEventListener('pointermove', (e) => {
      if (!tracking) return;
      const dy = Math.max(0, e.clientY - startY);
      if (sheetEl && dy > 2) {
        sheetEl.style.transform = `translate3d(0, ${Math.min(140, Math.round(dy))}px, 0)`;
      }
    }, { passive: true });

    const endSwipe = (e) => {
      if (!tracking) return;
      tracking = false;
      const dy = e.clientY - startY;
      const dx = Math.abs(e.clientX - startX);
      if (sheetEl) {
        sheetEl.style.transition = '';
        sheetEl.style.transform = '';
      }
      if (dy >= 24 && dy > dx * 0.8) {
        this._suppressNextClick();
        onClose?.();
      }
    };

    window.addEventListener('pointerup', endSwipe, { passive: true });
    window.addEventListener('pointercancel', () => {
      if (!tracking) return;
      tracking = false;
      if (sheetEl) {
        sheetEl.style.transition = '';
        sheetEl.style.transform = '';
      }
    }, { passive: true });
  }

  // ドラッグ開始可能要素の登録
  makeDraggable(el, payload, { immediate = false } = {}) {
    el.addEventListener('pointerdown', (e) => {
      if (e.button !== 0 && e.pointerType === 'mouse') return;
      if (!immediate) {
        if (e.target.closest('.drag-grip, button, .custom-scrollbar')) return;
      } else {
        // 親カード側の pointerdown による上書きを完全防止
        e.stopPropagation();
        e.preventDefault();
      }

      this._cancelPending();
      this.pendingDrag = {
        pointerId: e.pointerId,
        startX: e.clientX,
        startY: e.clientY,
        payload,
        immediate
      };

      if (!immediate) {
        this.holdTimer = window.setTimeout(() => {
          if (this.pendingDrag) {
            this._startDrag(this.pendingDrag.payload, this.pendingDrag.startX, this.pendingDrag.startY);
            this.pendingDrag = null;
          }
        }, 145);
      }
    });
  }

  _cancelPending() {
    if (this.holdTimer) {
      clearTimeout(this.holdTimer);
      this.holdTimer = null;
    }
    this.pendingDrag = null;
  }

  _startDrag(payload, x, y) {
    this.isDragging = true;
    this.dragPayload = payload;
    this.ghostEl.textContent = payload.label || '移動中';
    this.ghostEl.classList.remove('is-hidden');
    this._moveGhost(x, y);
    this._highlightDropTarget(x, y);
  }

  _moveGhost(x, y) {
    this.ghostEl.style.transform = `translate3d(${Math.round(x - 44)}px, ${Math.round(y - 26)}px, 0)`;
  }

  _findDropZone(x, y, kind) {
    const els = document.elementsFromPoint(x, y);
    for (const el of els) {
      const zone = el.closest?.(`[data-drop-kind="${kind}"]`);
      if (zone) return zone;
    }
    // フォールバック：同種ドロップ枠の±10px拡張矩形で確実に吸着
    const candidates = document.querySelectorAll(`[data-drop-kind="${kind}"]`);
    const pad = 10;
    for (const cand of candidates) {
      const r = cand.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) continue;
      if (x >= r.left - pad && x <= r.right + pad && y >= r.top - pad && y <= r.bottom + pad) {
        return cand;
      }
    }
    return null;
  }

  _highlightDropTarget(x, y) {
    if (this.activeDropTarget) {
      this.activeDropTarget.classList.remove('drop-target');
      this.activeDropTarget = null;
    }
    if (!this.dragPayload) return;
    const zone = this._findDropZone(x, y, this.dragPayload.kind);
    if (zone) {
      this.activeDropTarget = zone;
      zone.classList.add('drop-target');
    }
  }

  _bindGlobalDragEvents() {
    window.addEventListener('pointermove', (e) => {
      if (this.isDragging) {
        this._moveGhost(e.clientX, e.clientY);
        this._highlightDropTarget(e.clientX, e.clientY);
        return;
      }
      if (!this.pendingDrag) return;
      const dx = e.clientX - this.pendingDrag.startX;
      const dy = e.clientY - this.pendingDrag.startY;
      const dist = Math.hypot(dx, dy);

      if (this.pendingDrag.immediate) {
        if (dist >= 4) {
          this._startDrag(this.pendingDrag.payload, e.clientX, e.clientY);
          this.pendingDrag = null;
        }
      } else if (dist >= 12) {
        this._cancelPending();
      }
    }, { passive: true });

    const finish = (e) => {
      this._cancelPending();
      if (!this.isDragging) return;
      const payload = this.dragPayload;
      const dropZone = this._findDropZone(e.clientX, e.clientY, payload.kind) || this.activeDropTarget;
      if (this.activeDropTarget) this.activeDropTarget.classList.remove('drop-target');
      this.activeDropTarget = null;
      this.isDragging = false;
      this.dragPayload = null;
      this.ghostEl.classList.add('is-hidden');
      this.ghostEl.style.transform = 'translate3d(-999px, -999px, 0)';
      this._suppressNextClick();

      if (dropZone && payload && this.onDropHandler) {
        this.onDropHandler(payload, dropZone, e);
      }
    };

    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }
}
