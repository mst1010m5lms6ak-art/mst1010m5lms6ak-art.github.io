/* ==========================================================================
   GAME CRAFT ATLAS — App Bootstrapper (Navigation, Global Search, Pin Drawer)
   ========================================================================== */
(function () {
  'use strict';

  function boot() {
    const navCore = document.getElementById('nav-core');
    const navExtra = document.getElementById('nav-extra');
    const navGuide = document.getElementById('nav-guide');
    const main = document.getElementById('main-content');

    // Build sidebar nav items & panel containers for all 11 registered modules
    const STRICT_MODS = new Set(['fonts', 'icons', 'ui', 'colors']);
    GCA.modules.forEach((mod) => {
      const btn = GCA.el('button', { type: 'button', className: 'nav-item', 'data-mod': mod.id });
      const tagHTML = mod.id === 'ip'
        ? ''
        : STRICT_MODS.has(mod.id)
          ? '<span class="nav-safety-tag nav-safety-strict" title="一部に指定方式厳守の項目あり">一部厳守</span>'
          : '<span class="nav-safety-tag nav-safety-free" title="そのまま利用も改造もOK">改造OK</span>';
      btn.innerHTML = `
        <span class="nav-num">${GCA.esc(mod.num)}</span>
        <span style="flex:1;min-width:0">
          <span style="display:flex;align-items:center;gap:4px">
            <span class="nav-label">${GCA.esc(mod.label)}</span>
            ${tagHTML}
          </span>
          <span class="nav-desc">${GCA.esc(mod.desc)}</span>
        </span>
      `;
      btn.addEventListener('click', () => GCA.switchModule(mod.id));
      const targetNav = mod.group === 'core' ? navCore : mod.group === 'guide' ? navGuide : navExtra;
      targetNav.appendChild(btn);

      const panel = GCA.el('section', { id: 'panel-' + mod.id, className: 'mod-panel' });
      main.appendChild(panel);
    });

    // Mount all modules lazily or register search index?
    // Pre-mount lightweight search metadata by mounting first module now and indexing all on first search or boot:
    // Better yet: mount module 01 immediately, and keep a tiny deferred mount when user switches or searches!
    GCA.modules.forEach((mod) => {
      const panel = document.getElementById('panel-' + mod.id);
      if (panel && mod.mount && !mod._mounted) {
        try {
          mod.mount(panel);
          mod._mounted = true;
        } catch (err) {
          console.error('Failed to mount module:', mod.id, err);
          panel.innerHTML = `<div class="section-block"><strong>初期化エラー (${GCA.esc(mod.id)}):</strong> ${GCA.esc(err.message)}</div>`;
        }
      }
    });

    // Mobile drawer controls
    document.getElementById('btn-mobile-menu').addEventListener('click', () => {
      const sb = document.getElementById('sidebar');
      if (sb.classList.contains('open')) GCA.closeSidebar();
      else GCA.openSidebar();
    });
    document.getElementById('btn-close-sidebar').addEventListener('click', () => GCA.closeSidebar());
    document.getElementById('drawer-backdrop').addEventListener('click', () => {
      GCA.closeSidebar();
      document.getElementById('pin-drawer').hidden = true;
    });
    window.addEventListener('resize', () => {
      if (window.innerWidth > 960) GCA.closeSidebar();
    });

    // Mobile bottom navigation
    document.querySelectorAll('.mbn-btn[data-jump]').forEach((b) => {
      b.addEventListener('click', () => GCA.switchModule(b.dataset.jump));
    });
    document.getElementById('mbn-more-btn').addEventListener('click', () => GCA.openSidebar());

    // Topbar Usage Permission Guide button -> jump directly to Module 11 Audit
    const ipGuideBtn = document.getElementById('btn-open-ip-guide');
    if (ipGuideBtn) {
      ipGuideBtn.addEventListener('click', () => GCA.jumpTo('ip', 'audit'));
    }

    // Pin drawer controls
    const pinDrawer = document.getElementById('pin-drawer');
    document.getElementById('btn-open-pins').addEventListener('click', () => {
      pinDrawer.hidden = !pinDrawer.hidden;
    });
    document.getElementById('btn-close-pins').addEventListener('click', () => {
      pinDrawer.hidden = true;
    });
    document.getElementById('btn-copy-spec-md').addEventListener('click', () => {
      GCA.copyText(GCA.buildSpecMarkdown(), 'Markdown設計仕様書');
    });
    document.getElementById('btn-copy-spec-json').addEventListener('click', () => {
      GCA.copyText(JSON.stringify(GCA.pins, null, 2), 'JSON設計データ');
    });
    document.getElementById('btn-clear-pins').addEventListener('click', () => {
      GCA.clearPins();
    });

    // Global Cross-Gallery Search
    const searchInput = document.getElementById('global-search');
    const searchClear = document.getElementById('btn-search-clear');
    const popover = document.getElementById('search-results-popover');

    function runSearch() {
      const q = searchInput.value.trim().toLowerCase();
      searchClear.hidden = !q;
      if (!q) {
        popover.hidden = true;
        return;
      }
      const tokens = q.split(/\s+/);
      const hits = GCA.searchIndex.filter((it) => {
        const hay = (it.title + ' ' + it.devName + ' ' + it.keywords + ' ' + it.modLabel).toLowerCase();
        return tokens.every((t) => hay.includes(t));
      }).slice(0, 24);

      popover.innerHTML = '';
      if (!hits.length) {
        popover.innerHTML = '<div style="padding:12px;font-size:12.5px;color:var(--ink-muted)">一致する標本が見つかりませんでした。</div>';
      } else {
        hits.forEach((h) => {
          const b = GCA.el('button', { type: 'button', className: 'search-hit' });
          b.innerHTML = `
            <div style="min-width:0">
              <div class="search-hit-title">${GCA.esc(h.title)}</div>
              <div class="search-hit-dev">${GCA.esc(h.devName)}</div>
            </div>
            <span class="search-hit-mod">${GCA.esc(h.modLabel)}</span>
          `;
          b.addEventListener('click', () => {
            popover.hidden = true;
            GCA.switchModule(h.moduleId);
            if (h.onSelect) setTimeout(() => h.onSelect(), 40);
          });
          popover.appendChild(b);
        });
      }
      popover.hidden = false;
    }

    searchInput.addEventListener('input', runSearch);
    searchInput.addEventListener('focus', () => { if (searchInput.value.trim()) runSearch(); });
    searchClear.addEventListener('click', () => { searchInput.value = ''; runSearch(); searchInput.focus(); });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.topbar-center')) popover.hidden = true;
    });

    // Load persisted pins and activate first module
    GCA.loadPins();
    if (GCA.modules.length) {
      GCA.switchModule(GCA.modules[0].id);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
