(function (G) {
  'use strict';

  let toastTimer = 0;

  // Safe DOM Builder (STRICT ZERO innerHTML / outerHTML / inline style!)
  function el(tag, cls, text) {
    const node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function icon(name, extraCls) {
    return el('span', 'px-icon ' + name + (extraCls ? ' ' + extraCls : ''));
  }

  function rarityBadge(rar) {
    return el('span', 'rar-badge rar-' + rar, rar);
  }

  function tagChip(text, iconName, isHi) {
    const chip = el('span', 'tag-chip' + (isHi ? ' is-hi' : ''));
    if (iconName) chip.appendChild(icon(iconName, 'px-icon-sm'));
    chip.appendChild(el('span', '', text));
    return chip;
  }

  // Fixed-Width 5-Star Awakening Strip (Stage 0..5 Gold, Stage 6..10 Cyan Prism — ZERO UI Shift!)
  function starStrip(awaken) {
    const wrap = el('span', 'star-strip');
    const lv = Math.max(0, Math.min(10, awaken || 0));
    for (let i = 0; i < 5; i++) {
      let ico = 'ico_star_empty';
      if (lv > 5) {
        ico = i < (lv - 5) ? 'ico_star_tier2' : 'ico_star_gold';
      } else if (i < lv) {
        ico = 'ico_star_gold';
      }
      wrap.appendChild(icon(ico));
    }
    return wrap;
  }

  function btn(label, cls, onClick, iconName) {
    const b = el('button', 'px-btn' + (cls ? ' ' + cls : ''));
    b.type = 'button';
    if (iconName) b.appendChild(icon(iconName, 'px-icon-sm'));
    if (label) b.appendChild(el('span', '', label));
    if (typeof onClick === 'function') {
      b.addEventListener('click', function (e) {
        e.stopPropagation();
        G.Audio.playSe('tap');
        onClick(e);
      });
    }
    return b;
  }

  function clear(node) {
    if (!node) return;
    node.replaceChildren();
  }

  function clearToast() {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = 0;
    }
    const layer = document.getElementById('toast-layer');
    if (layer) layer.replaceChildren();
  }

  // Non-stacking single-toast notification (NEVER overlaps bottom buttons!)
  function toast(msg) {
    const layer = document.getElementById('toast-layer');
    if (!layer) return;
    clearToast();
    const item = el('div', 'toast-msg', msg);
    layer.appendChild(item);
    toastTimer = window.setTimeout(function () {
      toastTimer = 0;
      layer.replaceChildren();
    }, 2100);
  }

  function currencyBar(includeShards) {
    const st = G.State.get();
    const bar = el('div', 'currency-bar');
    const items = [
      { ico: 'ico_coin', lbl: '金貨' + st.gold },
      { ico: 'ico_gem',  lbl: '星石' + st.gems },
      { ico: 'ico_mat',  lbl: '精鉱' + st.mats }
    ];
    if (includeShards) items.push({ ico: 'ico_star_tier2', lbl: '結晶' + st.shards });
    for (let i = 0; i < items.length; i++) {
      const p = el('span', 'currency-pill');
      p.appendChild(icon(items[i].ico, 'px-icon-sm'));
      p.appendChild(el('span', '', items[i].lbl));
      bar.appendChild(p);
    }
    return bar;
  }

  // Equipment 4 Empty Option Sockets (1 Fixed Line — ZERO "準備中" text!)
  function optionSocketsRow(options) {
    const row = el('div', 'opt-sockets');
    for (let i = 0; i < 4; i++) {
      const val = (options && options[i]) ? String(options[i]) : '—';
      row.appendChild(el('div', 'opt-socket', val));
    }
    return row;
  }

  G.Dom = {
    el,
    icon,
    rarityBadge,
    tagChip,
    starStrip,
    btn,
    clear,
    clearToast,
    toast,
    currencyBar,
    optionSocketsRow
  };
})(window.G = window.G || {});
