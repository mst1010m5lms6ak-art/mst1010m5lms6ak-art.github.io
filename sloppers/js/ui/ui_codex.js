'use strict';

window.GAME = window.GAME || {};

(function (G) {
  let codexTab = 'heroes'; // 'heroes' | 'enemies' | 'gear' | 'synergy' | 'rules'
  let selUnitId = null;
  let selClip = 'idle';
  let selGearTplId = null;

  function syncTopPreview() {
    const hud = document.getElementById('top-hud');
    const detail = document.getElementById('top-detail-overlay');
    const order = document.getElementById('top-order-bar');
    G.DOM.clear(hud);
    order.classList.add('is-hidden');

    if ((codexTab === 'heroes' || codexTab === 'enemies') && selUnitId) {
      const def = G.Roster.HERO_MAP[selUnitId] || G.Roster.ENEMY_MAP[selUnitId];
      if (def) {
        G.Guard.setTheme(G.Const.ELEMENT_THEMES[G.Const.ELEMENT_IDX[def.element]] || 'fantasy');
        G.Renderer.setMode('preview', { unitId: selUnitId, clip: selClip, bg: def.role === 'boss' ? 'wb' : 'area1', detailOpen: true });
        hud.appendChild(G.DOM.el('div', 'top-hud-left', `図鑑：${def.name}`));
        hud.appendChild(G.DOM.el('div', 'top-hud-right', `${def.rarity} / ${def.element} / ${def.race} / ${def.class}`));
        renderUnitCodexDetail(detail, def);
        detail.classList.remove('is-hidden');
        return;
      }
    }

    if (codexTab === 'gear' && selGearTplId) {
      const tpl = G.GearData.TEMPLATE_MAP[selGearTplId];
      if (tpl) {
        const setDef = G.GearData.SET_MAP[tpl.setId];
        hud.appendChild(G.DOM.el('div', 'top-hud-left', `装備図鑑：${tpl.name}`));
        hud.appendChild(G.DOM.el('div', 'top-hud-right', `${tpl.category} / ${tpl.slot}`));
        G.DOM.clear(detail);
        const head = G.DOM.el('div', 'detail-top-head');
        const l = G.DOM.el('div', 'unit-row-tags');
        l.appendChild(G.DOM.makeIcon(tpl.icon, 16));
        l.appendChild(G.DOM.el('span', 'detail-name', tpl.name));
        head.appendChild(l);
        head.appendChild(G.DOM.el('span', 'tag-chip', tpl.areaLabel));
        detail.appendChild(head);
        const lbl = { hp: 'HP', patk: '物攻', matk: '魔攻', pdef: '物防', mdef: '魔防', spd: '速度', luck: '運' };
        const sGrid = G.DOM.el('div', 'detail-grid-4');
        Object.keys(tpl.baseStats).forEach((k) => {
          const cell = G.DOM.el('div', 'stat-cell');
          cell.appendChild(G.DOM.el('span', 'stat-k', lbl[k] || k));
          cell.appendChild(G.DOM.el('span', 'stat-v', '+' + tpl.baseStats[k]));
          sGrid.appendChild(cell);
        });
        detail.appendChild(sGrid);
        if (setDef) {
          detail.appendChild(G.DOM.el('div', 'skill-mini-box', `2部位：${setDef.set2.desc} ／ 4部位：${setDef.set4.desc}`));
        }
        const optGrid = G.DOM.el('div', 'opt-slots-4');
        for (let i = 0; i < 4; i++) {
          const c = G.DOM.el('div', 'opt-slot-empty');
          c.appendChild(G.DOM.el('span', '', `刻印枠 ${i + 1}`));
          c.appendChild(G.DOM.el('span', '', '◇ —'));
          optGrid.appendChild(c);
        }
        detail.appendChild(optGrid);
        detail.classList.remove('is-hidden');
        G.Renderer.setMode('home');
        return;
      }
    }

    detail.classList.add('is-hidden');
    G.Guard.setTheme('orbital');
    G.Renderer.setMode('home');
    hud.appendChild(G.DOM.el('div', 'top-hud-left', '星界図鑑'));
    hud.appendChild(G.DOM.el('div', 'top-hud-right', `仲間24・敵12・ボス8・装備72`));
  }

  function renderUnitCodexDetail(container, def) {
    G.DOM.clear(container);
    const head = G.DOM.el('div', 'detail-top-head');
    const l = G.DOM.el('div', 'unit-row-tags');
    l.appendChild(G.DOM.makeRarityBadge(def.rarity));
    l.appendChild(G.DOM.el('span', 'detail-name', def.name));
    head.appendChild(l);
    head.appendChild(G.DOM.el('span', 'tag-chip', `HP${def.base.hp} 攻${Math.max(def.base.patk, def.base.matk)} 速${def.base.spd}`));
    container.appendChild(head);

    if (def.lore) {
      container.appendChild(G.DOM.el('div', 'detail-lore', def.lore));
    }

    const skBox = G.DOM.el('div', 'skill-mini-box');
    const skSummary = def.skills.map((sk, i) => `技${i + 1}:${sk.name}(${sk.dmgType}/${sk.scope})`).join(' ／ ');
    skBox.appendChild(G.DOM.el('div', 'skill-mini-title', skSummary));
    if (def.abilities && def.abilities.length > 0) {
      const abSummary = def.abilities.map((a) => `【${a.name}】${a.desc}`).join(' ');
      skBox.appendChild(G.DOM.el('div', '', abSummary));
    } else {
      skBox.appendChild(G.DOM.el('div', '', '特性：なし'));
    }
    container.appendChild(skBox);
  }

  // Sticky 5-category tab bar mounted directly inside #bottom-header (never scrolls away!)
  function renderStickyTabs(headerEl, rerender) {
    const tabs = G.DOM.el('div', 'codex-tabs');
    [['heroes', 'キャラ'], ['enemies', '敵・ボス'], ['gear', '装備'], ['synergy', 'シナジー'], ['rules', '事典']].forEach(([k, label]) => {
      const b = G.DOM.el('button', 'mode-tab' + (codexTab === k ? ' is-active' : ''), label);
      b.addEventListener('click', () => {
        G.Audio.playSe('tap');
        codexTab = k;
        selUnitId = null;
        selGearTplId = null;
        selClip = 'idle';
        const cEl = document.getElementById('bottom-content');
        if (cEl) cEl.scrollTop = 0;
        rerender();
      });
      tabs.appendChild(b);
    });
    headerEl.appendChild(tabs);
  }

  function render(wrap, rerender) {
    if (codexTab === 'heroes') {
      buildUnitList(wrap, G.Roster.SORTED_HEROES, rerender);
    } else if (codexTab === 'enemies') {
      buildUnitList(wrap, G.Roster.SORTED_ENEMIES, rerender);
    } else if (codexTab === 'gear') {
      buildGearCodex(wrap, rerender);
    } else if (codexTab === 'synergy') {
      buildSynergyCodex(wrap);
    } else {
      buildRulesCodex(wrap);
    }

    syncTopPreview();
  }

  function buildUnitList(wrap, list, rerender) {
    const st = G.State.get();
    // Clip playback controls when a unit is selected (re-tap unit card to close detail!)
    if (selUnitId && G.UNITS_META[selUnitId]) {
      const clips = Object.keys(G.UNITS_META[selUnitId].clips);
      const cBar = G.DOM.el('div', 'subtabs');
      const labels = { idle: '待機', move: '移動', attack: '攻撃', skill3: '技3演出' };
      clips.forEach((cn) => {
        const b = G.DOM.el('button', 'px-btn px-btn-sm' + (selClip === cn ? ' is-primary' : ''), labels[cn] || cn);
        b.addEventListener('click', () => {
          G.Audio.playSe('tap');
          selClip = cn;
          syncTopPreview();
          rerender();
        });
        cBar.appendChild(b);
      });
      wrap.appendChild(cBar);
    }

    const grid = G.DOM.el('div', 'roster-grid');
    list.forEach((def) => {
      const isSel = selUnitId === def.id;
      const ownedOrSeen = !!st.heroes[def.id] || !!st.seenUnits[def.id];
      const card = G.DOM.el('div', 'px-card unit-row-card' + (isSel ? ' is-selected' : ''));
      card.appendChild(G.DOM.makeUnitThumb(def.id, 34));
      const info = G.DOM.el('div', 'unit-row-info');
      info.appendChild(G.DOM.el('div', 'unit-row-name', def.name));
      const tags = G.DOM.el('div', 'unit-row-tags');
      tags.appendChild(G.DOM.makeRarityBadge(def.rarity));
      tags.appendChild(G.DOM.makeIcon('el_' + G.Const.ELEMENT_IDX[def.element], 12));
      tags.appendChild(G.DOM.el('span', 'tag-chip', def.race));
      tags.appendChild(G.DOM.el('span', 'tag-chip', def.role === 'boss' ? 'ボス' : ownedOrSeen ? def.class : '未遭遇'));
      info.appendChild(tags);
      card.appendChild(info);
      card.addEventListener('click', () => {
        G.Audio.playSe('tap');
        selUnitId = isSel ? null : def.id;
        selClip = 'idle';
        rerender();
      });
      grid.appendChild(card);
    });
    wrap.appendChild(grid);
  }

  function buildGearCodex(wrap, rerender) {
    const list = G.DOM.el('div', 'gear-list');
    G.GearData.SORTED_TEMPLATES.forEach((tpl) => {
      const isSel = selGearTplId === tpl.templateId;
      const row = G.DOM.el('div', 'px-card gear-item-row' + (isSel ? ' is-selected' : ''));
      const left = G.DOM.el('div', 'unit-row-card');
      left.appendChild(G.DOM.makeIcon(tpl.icon, 22));
      const info = G.DOM.el('div', 'unit-row-info');
      info.appendChild(G.DOM.el('div', 'unit-row-name', tpl.name));
      const tags = G.DOM.el('div', 'unit-row-tags');
      tags.appendChild(G.DOM.el('span', 'tag-chip', tpl.category));
      tags.appendChild(G.DOM.el('span', 'tag-chip', tpl.slot));
      tags.appendChild(G.DOM.el('span', 'tag-chip', tpl.areaLabel));
      info.appendChild(tags);
      left.appendChild(info);
      row.appendChild(left);
      row.addEventListener('click', () => {
        G.Audio.playSe('tap');
        selGearTplId = isSel ? null : tpl.templateId;
        rerender();
      });
      list.appendChild(row);
    });
    wrap.appendChild(list);
  }

  function buildSynergyCodex(wrap) {
    const list = G.DOM.el('div', 'stage-list');
    G.Const.SYNERGIES.forEach((syn) => {
      const card = G.DOM.el('div', 'px-card');
      card.appendChild(G.DOM.el('div', 'stage-name', `${syn.name}（条件：${syn.cond}）`));
      card.appendChild(G.DOM.el('div', 'stage-meta', `効果：${syn.desc}`));
      list.appendChild(card);
    });
    wrap.appendChild(list);
  }

  function buildRulesCodex(wrap) {
    const sections = [
      ['属性相性', '炎は風に強く、風は水に強く、水は炎に強い（与ダメージ1.35倍・BREAK1.6倍）。光と闇は互いに弱点（1.3倍）。無属性は不利がなく安定した打点とBREAK性能を持つ。'],
      ['BREAKと行動順', '敵の黄色のBREAKゲージを削り切るとBREAK状態となり、行動が中断され受けるダメージが1.5倍になる。行動順は速度に応じて順次1体ずつ進行する。'],
      ['育成（能力成長・覚醒・技熟練）', '戦闘に勝利するほど戦場の成長目安まで基礎能力が自然に伸びる。覚醒の結晶で最大5段階まで覚醒でき、技を使い込むと技熟練が上がり威力増加と再使用短縮を得る。'],
      ['装備とセット効果', '装備はN〜MRの7段階の希少度がそのまま強さになる。同一シリーズを2部位・4部位揃えると強力なセット効果が発動。長押しで保護切替できる。']
    ];
    const list = G.DOM.el('div', 'stage-list');
    sections.forEach(([title, body]) => {
      const c = G.DOM.el('div', 'px-card');
      c.appendChild(G.DOM.el('div', 'stage-name', title));
      c.appendChild(G.DOM.el('div', 'stage-meta', body));
      list.appendChild(c);
    });

    // Status Effects Reference
    const stCard = G.DOM.el('div', 'px-card prep-wrap');
    stCard.appendChild(G.DOM.el('div', 'stage-name', '状態異常一覧'));
    Object.values(G.Const.STATUS_DEFS).forEach((s) => {
      const row = G.DOM.el('div', 'unit-row-tags');
      row.appendChild(G.DOM.makeIcon(s.icon, 14));
      row.appendChild(G.DOM.el('span', 'stage-meta', `${s.name}：${s.desc}`));
      stCard.appendChild(row);
    });
    list.appendChild(stCard);

    // Buff/Debuff Reference
    const bfCard = G.DOM.el('div', 'px-card prep-wrap');
    bfCard.appendChild(G.DOM.el('div', 'stage-name', '強化・弱体効果'));
    Object.values(G.Const.BUFF_DEFS).forEach((b) => {
      const row = G.DOM.el('div', 'unit-row-tags');
      row.appendChild(G.DOM.makeIcon(b.icon, 14));
      row.appendChild(G.DOM.el('span', 'stage-meta', `${b.name}：${b.desc}`));
      bfCard.appendChild(row);
    });
    list.appendChild(bfCard);

    wrap.appendChild(list);
  }

  G.UICodex = {
    render,
    renderStickyTabs
  };
})(window.GAME);
