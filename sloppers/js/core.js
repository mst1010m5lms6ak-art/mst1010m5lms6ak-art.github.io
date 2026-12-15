/* ==========================================================================
   GAME CRAFT ATLAS — Core Engine (Zero External Dependencies, file:// Safe)
   ========================================================================== */
(function () {
  'use strict';

  const STORAGE_KEY = 'gca_pinned_specs_v1';

  const GCA = {
    modules: [],
    moduleMap: {},
    activeModuleId: null,
    searchIndex: [],
    pins: [],
    loops: {},
    rafId: null,
    lastTs: 0,
    toastTimer: null,

    /* ----------------------------------------------------------------------
       Module Registration
       ---------------------------------------------------------------------- */
    registerModule(def) {
      this.modules.push(def);
      this.moduleMap[def.id] = def;
    },

    registerSearchItems(moduleId, items) {
      const mod = this.moduleMap[moduleId];
      const modLabel = mod ? mod.shortLabel : moduleId;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        this.searchIndex.push({
          moduleId,
          modLabel,
          title: it.title || '',
          devName: it.devName || '',
          keywords: (it.keywords || '').toLowerCase(),
          elementId: it.elementId || '',
          onSelect: it.onSelect || null
        });
      }
    },

    /* ----------------------------------------------------------------------
       Safe Loop Manager (Only runs loops belonging to the active module!)
       ---------------------------------------------------------------------- */
    registerLoop(moduleId, key, fn) {
      if (!this.loops[moduleId]) this.loops[moduleId] = {};
      this.loops[moduleId][key] = fn;
      this._ensureRaf();
    },

    unregisterLoop(moduleId, key) {
      if (this.loops[moduleId]) {
        delete this.loops[moduleId][key];
      }
    },

    _ensureRaf() {
      if (this.rafId !== null) return;
      const tick = (ts) => {
        const dt = this.lastTs ? Math.min((ts - this.lastTs) / 1000, 0.05) : 1 / 60;
        this.lastTs = ts;
        if (!document.hidden && this.activeModuleId && this.loops[this.activeModuleId]) {
          const map = this.loops[this.activeModuleId];
          const keys = Object.keys(map);
          for (let i = 0; i < keys.length; i++) {
            try {
              map[keys[i]](dt, ts / 1000);
            } catch (err) {
              console.error('Loop error in', keys[i], err);
            }
          }
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    },

    /* ----------------------------------------------------------------------
       Clipboard Helper (100% file:// Compatible with textarea fallback)
       ---------------------------------------------------------------------- */
    copyText(text, label) {
      const done = () => this.toast('コピーしました: ' + (label || text.slice(0, 36)));
      const fallback = () => {
        try {
          const ta = document.createElement('textarea');
          ta.value = text;
          ta.style.position = 'fixed';
          ta.style.left = '-9999px';
          ta.style.top = '0';
          document.body.appendChild(ta);
          ta.focus();
          ta.select();
          document.execCommand('copy');
          document.body.removeChild(ta);
          done();
        } catch (e) {
          this.toast('コピーに失敗しました（手動で選択してください）');
        }
      };

      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        navigator.clipboard.writeText(text).then(done, fallback);
      } else {
        fallback();
      }
    },

    toast(msg) {
      const el = document.getElementById('gca-toast');
      if (!el) return;
      el.textContent = msg;
      el.hidden = false;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => {
        el.hidden = true;
      }, 2200);
    },

    /* ----------------------------------------------------------------------
       Pinned Design Spec (Auto-saved in localStorage)
       ---------------------------------------------------------------------- */
    loadPins() {
      try {
        const raw = localStorage.getItem(STORAGE_KEY);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) this.pins = parsed;
        }
      } catch (e) {
        this.pins = [];
      }
      this._renderPinsUI();
    },

    savePins() {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(this.pins));
      } catch (e) {
        /* ignore storage restrictions on private file:// */
      }
    },

    isPinned(key) {
      return this.pins.some((p) => p.key === key);
    },

    togglePin(item) {
      const idx = this.pins.findIndex((p) => p.key === item.key);
      if (idx >= 0) {
        this.pins.splice(idx, 1);
        this.toast('設計メモから外しました: ' + item.title);
      } else {
        this.pins.push({
          key: item.key,
          category: item.category,
          title: item.title,
          devName: item.devName,
          note: item.note || '',
          snippet: item.snippet || ''
        });
        this.toast('設計メモに採用しました: ' + item.title);
      }
      this.savePins();
      this._renderPinsUI();
      this._syncPinButtons();
    },

    clearPins() {
      this.pins = [];
      this.savePins();
      this._renderPinsUI();
      this._syncPinButtons();
      this.toast('採用ピン留めをすべて解除しました');
    },

    buildSpecMarkdown() {
      if (!this.pins.length) {
        return '# ゲーム制作 採用仕様メモ\n\n（まだ採用項目がありません。各ギャラリーの「採用」ボタンを押すとここに自動集約されます）';
      }
      const grouped = {};
      for (let i = 0; i < this.pins.length; i++) {
        const p = this.pins[i];
        if (!grouped[p.category]) grouped[p.category] = [];
        grouped[p.category].push(p);
      }
      const lines = [
        '# ゲーム制作 採用仕様メモ（GAME CRAFT ATLAS）',
        '',
        '- 制約: 外部データ・外部ツール不使用 / オフライン動作 / 画面揺れ・振動なし',
        ''
      ];
      Object.keys(grouped).forEach((cat) => {
        lines.push('## ' + cat);
        grouped[cat].forEach((p) => {
          lines.push(`- **${p.title}** — 開発名: \`${p.devName}\`${p.note ? ' / ' + p.note : ''}`);
        });
        lines.push('');
      });

      // Automatically attach tailored IP / Trademark / Implementation safety notes
      const cats = Object.keys(grouped);
      const notes = [];
      if (cats.some((c) => c.includes('フォント'))) {
        notes.push('- **フォント権利**: OS標準フォントはCSS `font-family` 参照のみ安全。OS内の `.ttf/.otf` 抽出同梱や画像ベイク再配布は行わないこと。');
      }
      if (cats.some((c) => c.includes('アイコン'))) {
        notes.push('- **アイコン権利**: 自作インラインSVG・8×8ドット行列・Pure CSSは商用利用安全。Unicode絵文字(FE0F)はOS側描画のテキスト利用にとどめ、絵文字グラフィックの画像抽出再配布は避ける（単色 `U+FE0E` 推奨）。');
      }
      if (cats.some((c) => c.includes('カラー') || c.includes('配色'))) {
        notes.push('- **配色・商標**: カラーコード(HEX)や面積配分自体の利用は安全。他社ハード/プラットフォーム商標名（例: Game Boy, PICO-8 等）をゲームタイトルやストア宣伝文言に使わないこと。');
      }
      if (cats.some((c) => c.includes('UI') || c.includes('配置') || c.includes('カメラ'))) {
        notes.push('- **操作系特許注意**: 仮想スティックは固定枠ベースを維持すること（画面任意位置タッチ起点の可変スティック＋長押し離し攻撃への改造は国内特許侵害リスク大）。ラジアル選択は武器/アイテム用途にとどめ、会話感情固定ホイール構成を避ける。');
      }
      if (cats.some((c) => c.includes('Audio') || c.includes('効果音'))) {
        notes.push('- **音響権利**: Web Audio プロシージャル生成音は著作権フリーで利用可能。既存有名ゲームの象徴的メロディ/ジングルを再現しないこと。');
      }
      if (!notes.length) {
        notes.push('- **共通原則**: 収録アルゴリズム・CSS/SVG/Canvas標準APIは外部資産ゼロ・公知技術ベース。独自ゲームシステムを追加する場合は公開前に J-PlatPat 等で特許確認を行うこと。');
      }

      lines.push('## 知財・特許・実装安全チェック（自動付記）');
      notes.forEach((n) => lines.push(n));
      lines.push('- ※本メモは技術者向け参考チェックであり法的助言ではありません。最終判断は J-PlatPat 確認および弁理士・弁護士へご相談ください。');
      return lines.join('\n');
    },

    _renderPinsUI() {
      const badge = document.getElementById('pin-count-badge');
      if (badge) badge.textContent = String(this.pins.length);

      const list = document.getElementById('pin-drawer-list');
      const prev = document.getElementById('pin-spec-preview');
      if (prev) prev.textContent = this.buildSpecMarkdown();
      if (!list) return;

      if (!this.pins.length) {
        list.innerHTML = '<p class="muted-sm">まだ採用された項目はありません。各カードの「採用」ボタンで追加できます。</p>';
        return;
      }

      list.innerHTML = '';
      this.pins.forEach((p) => {
        const row = document.createElement('div');
        row.className = 'pin-row';
        row.innerHTML = `
          <div style="min-width:0">
            <div style="font-size:11px;font-weight:800;color:var(--accent-primary)">${this.esc(p.category)}</div>
            <div style="font-weight:800;font-size:13px">${this.esc(p.title)}</div>
            <div class="dev-id">${this.esc(p.devName)}</div>
          </div>
          <div style="display:flex;gap:4px;flex-shrink:0">
            <button type="button" class="btn btn-sm" data-copy-pin>名称</button>
            <button type="button" class="btn btn-sm btn-danger-ghost" data-del-pin>解除</button>
          </div>
        `;
        row.querySelector('[data-copy-pin]').addEventListener('click', () => this.copyText(p.devName, p.devName));
        row.querySelector('[data-del-pin]').addEventListener('click', () => this.togglePin(p));
        list.appendChild(row);
      });
    },

    _syncPinButtons() {
      document.querySelectorAll('[data-pin-key]').forEach((btn) => {
        const key = btn.getAttribute('data-pin-key');
        const pinned = this.isPinned(key);
        btn.classList.toggle('pinned', pinned);
        btn.textContent = pinned ? '★ 採用済' : '☆ 採用';
      });
    },

    makePinButton(item) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn btn-sm btn-pin' + (this.isPinned(item.key) ? ' pinned' : '');
      btn.setAttribute('data-pin-key', item.key);
      btn.textContent = this.isPinned(item.key) ? '★ 採用済' : '☆ 採用';
      btn.addEventListener('click', () => this.togglePin(item));
      return btn;
    },

    /* ----------------------------------------------------------------------
       Navigation & Lifecycle
       ---------------------------------------------------------------------- */
    switchModule(id, opts) {
      if (!this.moduleMap[id]) return;
      const prevId = this.activeModuleId;
      if (prevId && prevId !== id && this.moduleMap[prevId].onDeactivate) {
        this.moduleMap[prevId].onDeactivate();
      }
      this.activeModuleId = id;

      document.querySelectorAll('.mod-panel').forEach((p) => {
        p.classList.toggle('active', p.id === 'panel-' + id);
      });
      document.querySelectorAll('.nav-item').forEach((b) => {
        b.classList.toggle('active', b.dataset.mod === id);
      });
      document.querySelectorAll('.mbn-btn[data-jump]').forEach((b) => {
        b.classList.toggle('active', b.dataset.jump === id);
      });

      const mod = this.moduleMap[id];
      if (!mod._mounted) {
        const panel = document.getElementById('panel-' + id);
        if (panel && mod.mount) {
          mod.mount(panel);
          mod._mounted = true;
          this._syncPinButtons();
        }
      }
      if (mod.onActivate) mod.onActivate();

      this.closeSidebar();
      if (!opts || !opts.keepScroll) {
        window.scrollTo({ top: 0, behavior: 'instant' });
      }
    },

    openSidebar() {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('drawer-backdrop');
      const btn = document.getElementById('btn-mobile-menu');
      if (sb) sb.classList.add('open');
      if (bd) bd.hidden = false;
      if (btn) btn.setAttribute('aria-expanded', 'true');
    },

    closeSidebar() {
      const sb = document.getElementById('sidebar');
      const bd = document.getElementById('drawer-backdrop');
      const btn = document.getElementById('btn-mobile-menu');
      if (sb) sb.classList.remove('open');
      if (bd) bd.hidden = true;
      if (btn) btn.setAttribute('aria-expanded', 'false');
    },

    /* ----------------------------------------------------------------------
       Utilities
       ---------------------------------------------------------------------- */
    esc(str) {
      return String(str == null ? '' : str)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
    },

    el(tag, attrs, html) {
      const node = document.createElement(tag);
      if (attrs) {
        Object.keys(attrs).forEach((k) => {
          if (k === 'className') node.className = attrs[k];
          else if (k === 'text') node.textContent = attrs[k];
          else node.setAttribute(k, attrs[k]);
        });
      }
      if (html !== undefined) node.innerHTML = html;
      return node;
    },

    headerHTML(kicker, title, lead, stats) {
      const chips = (stats || []).map((s) => `<span class="stat-chip">${this.esc(s)}</span>`).join('');
      return `
        <header class="mod-header">
          <div>
            <div class="mod-kicker">${this.esc(kicker)}</div>
            <h2 class="mod-title">${this.esc(title)}</h2>
            <p class="mod-lead">${this.esc(lead)}</p>
          </div>
          <div class="mod-stats">${chips}</div>
        </header>
      `;
    },

    /* ----------------------------------------------------------------------
       Usage Permission / Safety Badges & Bidirectional Jump Helpers
       level: 'free' (自由利用・改造OK) | 'strict' (指定方式厳守) | 'mixed'
       ---------------------------------------------------------------------- */
    safetyBadgeHTML(level, customText) {
      if (level === 'strict') {
        return `<span class="use-badge use-badge-strict"><span class="use-dot use-dot-strict"></span>${this.esc(customText || '指定方式厳守')}</span>`;
      }
      return `<span class="use-badge use-badge-free"><span class="use-dot use-dot-free"></span>${this.esc(customText || '自由利用・改造OK')}</span>`;
    },

    makeSafetyBanner(level, headline, detail, actions) {
      const box = this.el('div', { className: 'safety-banner safety-banner-' + level });
      const left = this.el('div', { style: 'flex:1 1 320px' });
      const badge = level === 'free'
        ? this.safetyBadgeHTML('free', 'そのまま＆改造OK')
        : level === 'strict'
          ? this.safetyBadgeHTML('strict', '指定方式厳守（この方法でないとNG）')
          : `${this.safetyBadgeHTML('free', '自由利用・改造OK')} ${this.safetyBadgeHTML('strict', '一部：指定方式厳守あり')}`;
      left.innerHTML = `<div style="display:flex;flex-wrap:wrap;align-items:center;gap:6px;margin-bottom:3px">${badge}<strong>${this.esc(headline)}</strong></div><div>${this.esc(detail)}</div>`;
      box.appendChild(left);
      if (actions && actions.length) {
        const right = this.el('div', { style: 'display:flex;flex-wrap:wrap;gap:6px;max-width:100%' });
        actions.forEach((act) => {
          const b = this.el('button', { type: 'button', className: 'btn btn-sm ' + (act.cls || 'btn-info'), style: 'white-space:normal;text-align:left', text: act.label });
          b.addEventListener('click', act.onClick);
          right.appendChild(b);
        });
        box.appendChild(right);
      }
      return box;
    },

    jumpTo(moduleId, subAction) {
      this.switchModule(moduleId);
      const mod = this.moduleMap[moduleId];
      if (subAction && mod && typeof mod.onJump === 'function') {
        setTimeout(() => mod.onJump(subAction), 30);
      }
    }
  };

  window.GCA = GCA;
})();
