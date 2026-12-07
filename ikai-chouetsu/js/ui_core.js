/* ============================================================================
   ui_core.js — Bottom-Half UI Framework, Slim Draggable Scrollbar & Router
   - 100% bottom-half interactive confinement (top half is strictly read-only!)
   - Custom slim (3-4px) draggable scrollbar via Pointer Events (works on iOS & PC)
   - Persistent scrollTop memory per view key -> NEVER jumps back to top on tap!
   - Bottom-half confined modals & toasts (ZERO innerHTML / ZERO emoji / ZERO ellipsis)
   - Auto-loop strictly locks navigating away from the battle screen!
   ============================================================================ */
(function () {
  'use strict';

  const IKAI = (window.IKAI = window.IKAI || Object.create(null));

  const scrollMap = new Map();
  const activeObservers = [];
  let toastTimer = 0;
  let activeModalClose = null;

  const NAV_ITEMS = [
    { id: 'battle',   label: '戦闘', iconIdx: 0 },
    { id: 'party',    label: '編成', iconIdx: 1 },
    { id: 'equip',    label: '装備', iconIdx: 2 },
    { id: 'exchange', label: '交換', iconIdx: 3 },
    { id: 'codex',    label: '図鑑', iconIdx: 4 },
    { id: 'other',    label: '他',   iconIdx: 5 },
  ];

  const TAB_TITLES = {
    battle: '戦場・出撃',
    party: '隊列編成',
    equip: '装備管理',
    exchange: '交換所',
    codex: '異界図鑑',
    other: '案内・設定',
  };

  function el(tag, props, children) {
    return IKAI.sec.el(tag, props, children);
  }

  function clearNode(node) {
    IKAI.sec.clearNode(node);
  }

  function playTap() {
    IKAI.audio.playSe('tap');
  }

  /* ---------- Scroll Position Snapshot & Observer Cleanup ---------- */
  function snapshotScrolls(root) {
    const scope = root || document.getElementById('deck-body');
    if (!scope) return;
    const vps = scope.querySelectorAll('.scroll-viewport[data-scroll-key]');
    for (let i = 0; i < vps.length; i++) {
      const k = vps[i].dataset.scrollKey;
      if (k) scrollMap.set(k, vps[i].scrollTop);
    }
  }

  function cleanupObservers() {
    while (activeObservers.length > 0) {
      const obs = activeObservers.pop();
      try { obs.disconnect(); } catch {}
    }
  }

  /* ---------- iOS Safari Rubber-Band Edge Guard ---------- */
  function guardIosBounce(vp) {
    let startY = 0;
    vp.addEventListener('touchstart', (ev) => {
      if (ev.touches.length === 1) startY = ev.touches[0].clientY;
    }, { passive: true });
    vp.addEventListener('touchmove', (ev) => {
      if (ev.touches.length !== 1) return;
      const maxScroll = vp.scrollHeight - vp.clientHeight;
      if (maxScroll <= 0) {
        if (ev.cancelable) ev.preventDefault();
        return;
      }
      const curY = ev.touches[0].clientY;
      const dy = curY - startY;
      if ((vp.scrollTop <= 0 && dy > 0) || (vp.scrollTop >= maxScroll - 0.5 && dy < 0)) {
        if (ev.cancelable) ev.preventDefault();
      }
    }, { passive: false });
  }

  /* ---------- Slim Non-Overlapping Draggable Custom Scrollbar ---------- */
  function createScrollShell(scrollKey, extraClass, keepObserverLocal) {
    const shell = el('div', { className: 'scroll-shell' + (extraClass ? ' ' + extraClass : '') });
    const vp = el('div', {
      className: 'scroll-viewport',
      dataset: scrollKey ? { scrollKey } : undefined,
    });
    const bar = el('div', { className: 'c-scrollbar is-hidden', 'aria-hidden': 'true' });
    const thumb = el('div', { className: 'c-scrollbar__thumb' });
    bar.appendChild(thumb);
    shell.appendChild(vp);
    shell.appendChild(bar);

    let thumbH = 24;
    let trackH = 0;
    let dragging = false;
    let dragStartY = 0;
    let dragStartScroll = 0;
    let rafPending = false;

    function syncThumb() {
      rafPending = false;
      const ch = vp.clientHeight;
      const sh = vp.scrollHeight;
      const maxScroll = sh - ch;
      if (maxScroll <= 1 || ch <= 0) {
        bar.classList.add('is-hidden');
        return;
      }
      bar.classList.remove('is-hidden');
      trackH = Math.max(24, bar.clientHeight);
      thumbH = Math.max(24, Math.min(trackH, Math.round((ch / sh) * trackH)));
      thumb.style.height = `${thumbH}px`;
      const ratio = Math.max(0, Math.min(1, vp.scrollTop / maxScroll));
      const travel = Math.max(0, trackH - thumbH);
      thumb.style.transform = `translate3d(0, ${Math.round(ratio * travel)}px, 0)`;
    }

    function scheduleSync() {
      if (rafPending) return;
      rafPending = true;
      requestAnimationFrame(syncThumb);
    }

    vp.addEventListener('scroll', () => {
      if (scrollKey) scrollMap.set(scrollKey, vp.scrollTop);
      scheduleSync();
    }, { passive: true });

    // Draggable thumb + track tap jump via Pointer Events (works identically on iOS & PC!)
    bar.addEventListener('pointerdown', (ev) => {
      const ch = vp.clientHeight;
      const sh = vp.scrollHeight;
      const maxScroll = sh - ch;
      if (maxScroll <= 1) return;
      ev.preventDefault();
      ev.stopPropagation();

      const barRect = bar.getBoundingClientRect();
      trackH = Math.max(24, barRect.height);
      thumbH = Math.max(24, Math.min(trackH, Math.round((ch / sh) * trackH)));
      const travel = Math.max(1, trackH - thumbH);
      const localY = ev.clientY - barRect.top;
      const curTop = (vp.scrollTop / maxScroll) * travel;

      // If tapped outside thumb, immediately jump thumb center to pointer
      if (localY < curTop - 4 || localY > curTop + thumbH + 4) {
        const nextTop = Math.max(0, Math.min(travel, localY - thumbH * 0.5));
        vp.scrollTop = (nextTop / travel) * maxScroll;
        if (scrollKey) scrollMap.set(scrollKey, vp.scrollTop);
        syncThumb();
      }

      dragging = true;
      dragStartY = ev.clientY;
      dragStartScroll = vp.scrollTop;
      thumb.classList.add('is-dragging');
      try { bar.setPointerCapture(ev.pointerId); } catch {}
    });

    bar.addEventListener('pointermove', (ev) => {
      if (!dragging) return;
      const maxScroll = vp.scrollHeight - vp.clientHeight;
      if (maxScroll <= 1) return;
      ev.preventDefault();
      const travel = Math.max(1, trackH - thumbH);
      const deltaY = ev.clientY - dragStartY;
      const next = Math.max(0, Math.min(maxScroll, dragStartScroll + (deltaY / travel) * maxScroll));
      vp.scrollTop = next;
      if (scrollKey) scrollMap.set(scrollKey, vp.scrollTop);
      syncThumb();
    });

    function endDrag(ev) {
      if (!dragging) return;
      dragging = false;
      thumb.classList.remove('is-dragging');
      try { if (ev && bar.hasPointerCapture(ev.pointerId)) bar.releasePointerCapture(ev.pointerId); } catch {}
    }
    bar.addEventListener('pointerup', endDrag);
    bar.addEventListener('pointercancel', endDrag);

    guardIosBounce(vp);

    const localObs = [];
    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(scheduleSync);
      ro.observe(vp);
      ro.observe(shell);
      localObs.push(ro);
    }
    if (typeof MutationObserver !== 'undefined') {
      const mo = new MutationObserver(scheduleSync);
      mo.observe(vp, { childList: true, subtree: true });
      localObs.push(mo);
    }
    if (!keepObserverLocal) {
      for (let i = 0; i < localObs.length; i++) activeObservers.push(localObs[i]);
    }

    function restoreScroll() {
      if (scrollKey && scrollMap.has(scrollKey)) {
        const saved = scrollMap.get(scrollKey);
        vp.scrollTop = saved;
        requestAnimationFrame(() => {
          vp.scrollTop = saved;
          syncThumb();
        });
      } else {
        requestAnimationFrame(syncThumb);
      }
    }

    function destroy() {
      for (let i = 0; i < localObs.length; i++) {
        try { localObs[i].disconnect(); } catch {}
      }
    }

    return { shell, viewport: vp, sync: scheduleSync, restoreScroll, destroy };
  }

  /* ---------- Bottom-Half Confined Modal ---------- */
  function closeModal() {
    const root = document.getElementById('modal-root');
    if (!root) return;
    if (typeof activeModalClose === 'function') {
      const fn = activeModalClose;
      activeModalClose = null;
      try { fn(); } catch {}
    }
    clearNode(root);
    root.classList.add('is-hidden');
    // Restore clean iOS viewport after soft keyboard closes
    window.scrollTo(0, 0);
    if (IKAI.renderer) IKAI.renderer.resize();
  }

  function clearToast() {
    clearTimeout(toastTimer);
    toastTimer = 0;
    const root = document.getElementById('toast-root');
    if (root) clearNode(root);
  }

  function showModal(opts) {
    closeModal();
    clearToast();
    const root = document.getElementById('modal-root');
    if (!root) return;

    const card = el('div', { className: 'modal-card px-panel-main' });
    const header = el('div', { className: 'px-banner' }, [
      el('span', { text: opts.title || '確認' }),
      opts.hideCloseX ? null : el('button', {
        type: 'button',
        className: 'px-btn px-btn--sm',
        text: '閉じる',
        on: { click: () => { playTap(); closeModal(); } },
      }),
    ]);

    const sc = createScrollShell(null, '', true);
    const body = opts.bodyNodes;
    if (Array.isArray(body)) {
      for (let i = 0; i < body.length; i++) {
        if (body[i]) sc.viewport.appendChild(body[i]);
      }
    } else if (body instanceof Node) {
      sc.viewport.appendChild(body);
    }

    // Bind blur reset on any input/textarea inside modal to fix iOS Safari keyboard jump
    const inputs = sc.viewport.querySelectorAll('input, textarea');
    for (let i = 0; i < inputs.length; i++) {
      inputs[i].addEventListener('blur', () => {
        setTimeout(() => {
          window.scrollTo(0, 0);
          if (IKAI.renderer) IKAI.renderer.resize();
        }, 60);
      });
    }

    const actions = el('div', { className: 'modal-actions' });
    const acts = opts.actions || [{ label: '閉じる', onClick: closeModal }];
    for (let i = 0; i < acts.length; i++) {
      const a = acts[i];
      const cls = 'px-btn' + (a.accent ? ' px-btn--accent' : '') + (a.danger ? ' px-btn--danger' : '');
      actions.appendChild(el('button', {
        type: 'button',
        className: cls,
        disabled: Boolean(a.disabled),
        text: a.label,
        on: {
          click: () => {
            if (a.keepOpen) {
              if (a.onClick) a.onClick();
            } else {
              const keep = a.onClick ? a.onClick() : false;
              if (keep !== true) closeModal();
            }
          },
        },
      }));
    }

    card.appendChild(header);
    card.appendChild(sc.shell);
    card.appendChild(actions);

    root.appendChild(card);
    root.classList.remove('is-hidden');

    const onBackdrop = (ev) => {
      if (ev.target === root && !opts.blockBackdrop) {
        playTap();
        closeModal();
      }
    };
    root.addEventListener('click', onBackdrop);

    activeModalClose = () => {
      root.removeEventListener('click', onBackdrop);
      sc.destroy();
      if (opts.onClose) opts.onClose();
    };

    sc.sync();
    if (opts.focusEl && typeof opts.focusEl.focus === 'function') {
      requestAnimationFrame(() => {
        try { opts.focusEl.focus({ preventScroll: true }); } catch {}
      });
    }
  }

  /* ---------- Bottom-Half Confined Toast ---------- */
  function toast(msg, durationMs) {
    const root = document.getElementById('toast-root');
    if (!root || !msg) return;
    clearNode(root);
    root.appendChild(el('div', { className: 'toast-msg', text: String(msg) }));
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      clearNode(root);
    }, durationMs || 2400);
  }

  /* ---------- Reusable Badges & Formatters ---------- */
  function makeAttrBadge(attrId, showWord) {
    const a = IKAI.CONST.ATTR_MAP[attrId] || IKAI.CONST.ATTR_MAP.none;
    return el('span', {
      className: 'attr-tag',
      style: { color: a.color, borderColor: a.color },
    }, [
      IKAI.assets.makeIcon(a.iconSheet, a.iconIdx, 12),
      el('span', { text: showWord ? `${a.name}属性` : a.name }),
    ]);
  }

  function makeTag(sheet, idx, text) {
    return el('span', {
      className: 'attr-tag',
      style: { color: '#cfd4e0', borderColor: 'rgba(219,189,126,0.28)' },
    }, [
      sheet ? IKAI.assets.makeIcon(sheet, idx, 12) : null,
      el('span', { text }),
    ]);
  }

  function formatEquipStats(st) {
    if (!st) return '';
    const map = [
      ['hp', 'HP'], ['atk', '攻撃'], ['matk', '魔攻'],
      ['def', '防御'], ['mdef', '魔防'], ['spd', '速度'], ['crit', '会心'],
    ];
    const parts = [];
    for (let i = 0; i < map.length; i++) {
      const [k, label] = map[i];
      if (st[k]) parts.push(`${label}+${st[k]}${k === 'crit' ? '%' : ''}`);
    }
    return parts.join(' ／ ');
  }

  function formatResList(res) {
    if (!res) return '標準';
    const parts = [];
    for (let i = 0; i < IKAI.CONST.ATTRS.length; i++) {
      const a = IKAI.CONST.ATTRS[i];
      const v = Math.round((res[a.id] || 0) * 100);
      if (v !== 0) parts.push(`${a.name}${v > 0 ? '+' : ''}${v}%`);
    }
    return parts.length > 0 ? parts.join(' ') : 'すべて 0%';
  }

  function formatStatusRes(sRes) {
    if (!sRes) return '特になし';
    const parts = [];
    const ks = Object.keys(sRes);
    for (let i = 0; i < ks.length; i++) {
      const sd = IKAI.CONST.STATUS_MAP[ks[i]];
      const v = Math.round((sRes[ks[i]] || 0) * 100);
      if (sd && v !== 0) parts.push(`${sd.name}${v > 0 ? '+' : ''}${v}%`);
    }
    return parts.length > 0 ? parts.join(' ') : '特になし';
  }

  function formatCoins(coins) {
    const parts = [];
    if (coins.copper > 0) parts.push(`銅貨×${coins.copper}`);
    if (coins.silver > 0) parts.push(`銀貨×${coins.silver}`);
    if (coins.gold > 0) parts.push(`金貨×${coins.gold}`);
    return parts.length > 0 ? parts.join(' / ') : 'なし';
  }

  function makeChip(label, isActive, onClick, iconInfo) {
    return el('button', {
      type: 'button',
      className: 'chip' + (isActive ? ' is-active' : ''),
      on: { click: () => { playTap(); onClick(); } },
    }, [
      iconInfo ? IKAI.assets.makeIcon(iconInfo.sheet, iconInfo.idx, 12) : null,
      el('span', { text: label }),
    ]);
  }

  /* ---------- Stat Comparison Diff (+/- sign + color, never color alone!) ---------- */
  function makeStatDiffNode(curDef, newDef) {
    if (!newDef) return null;
    const map = [
      ['hp', 'HP'], ['atk', '攻'], ['matk', '魔'],
      ['def', '防'], ['mdef', '魔防'], ['spd', '速'], ['crit', '会'],
    ];
    const curSt = curDef ? (curDef.stats || {}) : {};
    const newSt = newDef.stats || {};
    const chips = [];
    for (let i = 0; i < map.length; i++) {
      const [k, lbl] = map[i];
      const diff = (newSt[k] || 0) - (curSt[k] || 0);
      if (diff === 0) continue;
      const cls = diff > 0 ? 'diff-pos' : 'diff-neg';
      const sign = diff > 0 ? '+' : '';
      chips.push(el('span', { className: `num ${cls}`, text: `${lbl}${sign}${diff}${k === 'crit' ? '%' : ''}` }));
    }
    if (chips.length === 0) {
      return el('div', { className: 'diff-zero', style: { fontSize: '10px' }, text: curDef ? '現在装備と同数値' : '' });
    }
    const row = el('div', { className: 'row row--wrap', style: { gap: '5px', fontSize: '10px' } });
    row.appendChild(el('span', { className: 'muted', text: curDef ? '差分:' : '上昇:' }));
    for (let i = 0; i < chips.length; i++) row.appendChild(chips[i]);
    return row;
  }

  /* ---------- Post-Battle MVP & Contribution Breakdown Card ---------- */
  function makeContribCard(statsObj) {
    if (!statsObj || !statsObj.rows || statsObj.rows.length === 0) return null;
    const maxDmg = Math.max(1, ...statsObj.rows.map((r) => r.dmg));
    const maxHeal = Math.max(1, ...statsObj.rows.map((r) => r.heal));
    const wrap = el('div', { className: 'px-panel-sub col', style: { gap: '3px' } }, [
      el('div', { className: 'row row--between' }, [
        el('span', { className: 'gold', style: { fontSize: '11px', fontWeight: '500' }, text: `直近戦績 ${statsObj.stage}（${statsObj.win ? '踏破' : '敗北'}）` }),
        el('span', { className: 'muted', style: { fontSize: '10px' }, text: '与ダメ / 治癒 / BREAK' }),
      ]),
    ]);
    for (let i = 0; i < statsObj.rows.length; i++) {
      const r = statsObj.rows[i];
      const a = IKAI.CONST.ATTR_MAP[r.attr] || IKAI.CONST.ATTR_MAP.none;
      const isMvp = r.id === statsObj.mvpId;
      const dmgPct = Math.round((r.dmg / maxDmg) * 100);
      const healPct = r.heal > 0 ? Math.round((r.heal / maxHeal) * 100) : 0;
      wrap.appendChild(el('div', { className: 'contrib-row' + (isMvp ? ' is-mvp' : '') }, [
        el('div', { className: 'row row--between row--wrap' }, [
          el('span', { className: 'row', style: { gap: '3px' } }, [
            IKAI.assets.makeIcon(a.iconSheet, a.iconIdx, 11),
            el('span', { style: { fontWeight: '500', color: isMvp ? '#f5e6bc' : '#ede8dc' }, text: r.name }),
            isMvp ? el('span', { className: 'attr-tag', style: { color: '#ffe070', borderColor: '#dbbd7e', fontSize: '9px', padding: '0 3px' }, text: 'MVP' }) : null,
          ]),
          el('span', { className: 'num subtext', style: { fontSize: '10px' }, text: `与${r.dmg}${r.heal > 0 ? ` 癒${r.heal}` : ''} BRK:${r.breaks} 撃:${r.kills}` }),
        ]),
        el('div', { className: 'contrib-track' }, [
          el('div', { className: 'contrib-fill', style: { width: `${dmgPct}%`, backgroundColor: a.color } }),
        ]),
        r.heal > 0 ? el('div', { className: 'contrib-track', style: { height: '3px' } }, [
          el('div', { className: 'contrib-fill contrib-fill--heal', style: { width: `${healPct}%` } }),
        ]) : null,
      ]));
    }
    return wrap;
  }

  /* ---------- Header Currency Strip ---------- */
  function renderHeader() {
    const head = document.getElementById('deck-header');
    if (!head) return;
    const rec = IKAI.state.get();
    const ui = IKAI.state.ui;
    if (!rec) return;

    clearNode(head);
    const titleBox = el('div', { className: 'deck-header__title' }, [
      el('span', { text: TAB_TITLES[ui.tab] || '異界超越' }),
      ui.autoLoop ? el('span', {
        className: 'attr-tag',
        style: { color: '#7ef0b4', borderColor: '#3eb87a' },
        text: '周回中',
      }) : null,
    ]);

    const strip = el('div', { className: 'currency-strip' });
    const keys = ['medal', 'copper', 'silver', 'gold'];
    for (let i = 0; i < keys.length; i++) {
      const c = IKAI.CONST.CURRENCIES[keys[i]];
      const val = rec.currencies[c.id] || 0;
      strip.appendChild(el('span', {
        className: 'currency-chip',
        title: c.name,
        'aria-label': `${c.name} ${val}`,
      }, [
        IKAI.assets.makeIcon(c.iconSheet, c.iconIdx, 12),
        el('span', { className: 'num', style: { color: c.color }, text: String(val) }),
      ]));
    }

    head.appendChild(titleBox);
    head.appendChild(strip);
  }

  /* ---------- Bottom Navigation Bar (Strict Auto-Loop Lock!) ---------- */
  function switchTab(nextTab) {
    const ui = IKAI.state.ui;
    if (ui.autoLoop && nextTab !== 'battle') {
      IKAI.audio.playSe('locked');
      toast('自動周回中は他の画面へ移動できません');
      return false;
    }
    if (ui.tab === nextTab) return true;
    playTap();
    clearToast();
    closeModal();
    if (IKAI.battle && IKAI.battle.stopPreviewSkill3) IKAI.battle.stopPreviewSkill3();
    snapshotScrolls();
    ui.tab = nextTab;
    // Reset non-battle specimen preview appropriately
    if (nextTab === 'battle' || nextTab === 'other') {
      ui.preview = null;
    } else if (nextTab === 'party') {
      ui.preview = ui.selectedCharId ? { kind: 'char', id: ui.selectedCharId } : null;
    } else if (nextTab === 'equip') {
      const it = IKAI.state.getItemByUid(ui.selectedEquipUid);
      ui.preview = it ? { kind: 'equip', id: it.defId } : { kind: 'char', id: ui.selectedEquipCharId };
    } else if (nextTab === 'codex') {
      syncCodexPreview();
    } else if (nextTab === 'exchange') {
      ui.preview = null;
    }
    renderAll();
    return true;
  }

  function syncCodexPreview() {
    const ui = IKAI.state.ui;
    const sub = ui.subTab.codex;
    if (sub === 'char' && IKAI.CHAR_MAP[ui.codexSelectedId]) {
      ui.preview = { kind: 'char', id: ui.codexSelectedId };
    } else if (sub === 'enemy' && IKAI.ENEMY_MAP[ui.codexSelectedId]) {
      ui.preview = { kind: 'enemy', id: ui.codexSelectedId };
    } else if (sub === 'equip' && IKAI.EQUIP_MAP[ui.codexSelectedId]) {
      ui.preview = { kind: 'equip', id: ui.codexSelectedId };
    } else {
      ui.preview = null;
    }
  }

  function renderNav() {
    const nav = document.getElementById('bottom-nav');
    if (!nav) return;
    const ui = IKAI.state.ui;
    clearNode(nav);

    for (let i = 0; i < NAV_ITEMS.length; i++) {
      const item = NAV_ITEMS[i];
      const active = ui.tab === item.id;
      const locked = ui.autoLoop && item.id !== 'battle';
      const btn = el('button', {
        type: 'button',
        className: 'nav-tab' + (active ? ' is-active' : '') + (locked ? ' is-locked' : ''),
        'aria-current': active ? 'page' : undefined,
        'aria-disabled': locked ? 'true' : undefined,
        dataset: { tab: item.id },
        on: { click: () => switchTab(item.id) },
      }, [
        IKAI.assets.makeIcon('ui', item.iconIdx, 16),
        el('span', { text: item.label }),
        locked ? el('span', { className: 'nav-tab__lock' }, [
          IKAI.assets.makeIcon('ui', 6, 12),
        ]) : null,
      ]);
      nav.appendChild(btn);
    }
  }

  /* ---------- Non-Interactive Top-Half Overlay Caption ---------- */
  function updateStageOverlay() {
    const ov = document.getElementById('stage-overlay');
    if (!ov) return;
    const ui = IKAI.state.ui;
    clearNode(ov);
    if (IKAI.battle.isEngaged() || IKAI.battle.state.previewAnim || ui.tab === 'battle' || !ui.preview) {
      ov.classList.add('is-empty');
      return;
    }
    let caption = '';
    if (ui.preview.kind === 'char') {
      const c = IKAI.CHAR_MAP[ui.preview.id];
      if (c) caption = `技3「${c.skills[2].name}」 — ${c.cutin.motto}`;
    } else if (ui.preview.kind === 'enemy') {
      const e = IKAI.ENEMY_MAP[ui.preview.id];
      if (e) caption = `特性：${e.traitLabel}`;
    } else if (ui.preview.kind === 'equip') {
      const eq = IKAI.EQUIP_MAP[ui.preview.id];
      if (eq) caption = formatEquipStats(eq.stats);
    }
    if (!caption) {
      ov.classList.add('is-empty');
      return;
    }
    ov.classList.remove('is-empty');
    ov.appendChild(el('div', { className: 'preview-card', style: { textAlign: 'center' }, text: caption }));
  }

  /* ---------- Master Body Router ---------- */
  function renderBody() {
    const body = document.getElementById('deck-body');
    if (!body) return;
    snapshotScrolls(body);
    cleanupObservers();
    clearNode(body);

    const tab = IKAI.state.ui.tab;
    if (tab === 'battle' && IKAI.uiBattle) {
      IKAI.uiBattle.render(body);
    } else if (tab === 'party' && IKAI.uiPartyEquip) {
      IKAI.uiPartyEquip.renderParty(body);
    } else if (tab === 'equip' && IKAI.uiPartyEquip) {
      IKAI.uiPartyEquip.renderEquip(body);
    } else if (tab === 'exchange' && IKAI.uiCodexSub) {
      IKAI.uiCodexSub.renderExchange(body);
    } else if (tab === 'codex' && IKAI.uiCodexSub) {
      IKAI.uiCodexSub.renderCodex(body);
    } else if (tab === 'other' && IKAI.uiCodexSub) {
      IKAI.uiCodexSub.renderOther(body);
    }
    updateStageOverlay();
  }

  function renderAll() {
    renderHeader();
    renderNav();
    renderBody();
  }

  IKAI.ui = {
    el,
    clearNode,
    playTap,
    scrollMap,
    snapshotScrolls,
    createScrollShell,
    showModal,
    closeModal,
    toast,
    clearToast,
    makeAttrBadge,
    makeTag,
    makeChip,
    makeStatDiffNode,
    makeContribCard,
    formatEquipStats,
    formatResList,
    formatStatusRes,
    formatCoins,
    switchTab,
    syncCodexPreview,
    renderHeader,
    renderNav,
    renderBody,
    renderAll,
    updateStageOverlay,
  };
})();
