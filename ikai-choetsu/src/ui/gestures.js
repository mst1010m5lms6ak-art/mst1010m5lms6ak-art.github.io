// 高感度ジェスチャー層：編成ドラッグ＆ドロップ（ポインター完全対応）＆詳細画面横スワイプ
import { el } from '../security/integrity.js';
import { sfx } from '../audio/sfx.js';

/**
 * 編成配置用ドラッグ＆ドロップ（タップ操作も邪魔せず高感度動作）
 * sourceType: 'slot' | 'bench'
 */
export function attachDraggable(node, { charId, label, accentColor, sourceType, fromSlot = -1, onTap, onDropSlot, onDropRemove }) {
  let active = false;
  let dragging = false;
  let startX = 0;
  let startY = 0;
  let pointerId = null;
  let holdTimer = null;
  let ghost = null;
  let hoverSlotEl = null;

  const cleanup = () => {
    if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
    if (ghost && ghost.parentNode) ghost.parentNode.removeChild(ghost);
    ghost = null;
    if (hoverSlotEl) { hoverSlotEl.classList.remove('is-drop-hover'); hoverSlotEl = null; }
    document.querySelectorAll('.drop-zone-active').forEach((z) => z.classList.remove('drop-zone-active'));
    node.classList.remove('is-drag-source');
    active = false;
    dragging = false;
    pointerId = null;
  };

  const beginDrag = (x, y) => {
    if (dragging) return;
    dragging = true;
    node.classList.add('is-drag-source');
    document.querySelectorAll('[data-drop-slot]').forEach((z) => z.classList.add('drop-zone-active'));
    ghost = el('div', { className: 'drag-ghost', cssVars: { '--accent': accentColor || '#d4af68' } }, label);
    ghost.style.transform = `translate3d(${x - 42}px, ${y - 22}px, 0)`;
    document.body.appendChild(ghost);
    sfx.play('drag');
  };

  node.addEventListener('pointerdown', (e) => {
    if (e.button && e.button !== 0) return;
    if (e.target.closest('button.no-drag')) return;
    active = true;
    dragging = false;
    startX = e.clientX;
    startY = e.clientY;
    pointerId = e.pointerId;
    try { node.setPointerCapture(pointerId); } catch { /* noop */ }

    if (sourceType === 'bench') {
      // リスト内でも140ms長押しまたは上/横方向移動で即ドラッグ開始
      holdTimer = setTimeout(() => {
        if (active && !dragging) beginDrag(startX, startY);
      }, 140);
    }
  });

  node.addEventListener('pointermove', (e) => {
    if (!active || e.pointerId !== pointerId) return;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const dist = Math.hypot(dx, dy);

    if (!dragging) {
      if (sourceType === 'slot' && dist >= 6) {
        beginDrag(e.clientX, e.clientY);
      } else if (sourceType === 'bench') {
        // 横移動または編成盤方向への上移動で即ドラッグ、明確な縦スクロールは解除
        if (Math.abs(dx) >= 12 || dy <= -14) {
          if (holdTimer) { clearTimeout(holdTimer); holdTimer = null; }
          beginDrag(e.clientX, e.clientY);
        } else if (dy > 14 && Math.abs(dy) > Math.abs(dx) * 1.4) {
          cleanup();
          return;
        }
      }
    }

    if (dragging && ghost) {
      e.preventDefault();
      ghost.style.transform = `translate3d(${e.clientX - 42}px, ${e.clientY - 22}px, 0)`;
      const hit = document.elementFromPoint(e.clientX, e.clientY);
      const slotZone = hit ? hit.closest('[data-drop-slot]') : null;
      if (hoverSlotEl !== slotZone) {
        if (hoverSlotEl) hoverSlotEl.classList.remove('is-drop-hover');
        hoverSlotEl = slotZone;
        if (hoverSlotEl) hoverSlotEl.classList.add('is-drop-hover');
      }
    }
  });

  const finish = (e) => {
    if (!active || e.pointerId !== pointerId) return;
    const wasDragging = dragging;
    const dx = e.clientX - startX;
    const dy = e.clientY - startY;
    const hit = wasDragging ? document.elementFromPoint(e.clientX, e.clientY) : null;
    const slotZone = hit ? hit.closest('[data-drop-slot]') : null;
    const targetSlot = slotZone ? Number(slotZone.dataset.dropSlot) : -1;
    const removeZone = hit ? hit.closest('[data-drop-remove]') : null;

    cleanup();

    if (wasDragging) {
      if (targetSlot >= 0 && onDropSlot) {
        sfx.play('drop');
        onDropSlot({ charId, fromSlot, targetSlot });
      } else if (sourceType === 'slot' && removeZone && onDropRemove) {
        sfx.play('switch');
        onDropRemove({ charId, fromSlot });
      }
    } else if (Math.hypot(dx, dy) < 10 && onTap) {
      onTap();
    }
  };

  node.addEventListener('pointerup', finish);
  node.addEventListener('pointercancel', cleanup);
}

/**
 * 詳細画面・図鑑用 高感度横スワイプ検出
 */
export function attachHorizontalSwipe(node, { onPrev, onNext }) {
  let sx = 0;
  let sy = 0;
  let st = 0;
  let tracking = false;

  node.addEventListener('pointerdown', (e) => {
    if (e.target.closest('input, textarea, .custom-scroll-track')) return;
    tracking = true;
    sx = e.clientX;
    sy = e.clientY;
    st = performance.now();
  }, { passive: true });

  node.addEventListener('pointerup', (e) => {
    if (!tracking) return;
    tracking = false;
    const dx = e.clientX - sx;
    const dy = e.clientY - sy;
    const dt = Math.max(1, performance.now() - st);
    const vel = Math.abs(dx) / dt;

    const isHorizontal = Math.abs(dx) > Math.abs(dy) * 1.25;
    if (isHorizontal && (Math.abs(dx) >= 32 || (Math.abs(dx) >= 20 && vel >= 0.35))) {
      if (dx < 0 && onNext) {
        sfx.play('switch');
        onNext();
      } else if (dx > 0 && onPrev) {
        sfx.play('switch');
        onPrev();
      }
    }
  }, { passive: true });

  node.addEventListener('pointercancel', () => { tracking = false; }, { passive: true });
}
