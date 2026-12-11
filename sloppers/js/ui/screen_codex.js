(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  let activeTab = 'chars';
  let expandedId = null;

  function switchTab(dir) {
    const tabs = G.CODEX.TABS;
    const idx = tabs.findIndex(function (t) { return t.id === activeTab; });
    activeTab = tabs[(idx + dir + tabs.length) % tabs.length].id;
    expandedId = null;
    G.Audio.playSe('tap');
    G.Gestures.resetScroll();
    G.UI.renderCurrent();
  }

  function renderChars(body) {
    const st = G.State.get();
    const sorted = G.State.sortCharacters(G.CHARACTERS);
    const ownedCount = Object.keys(st.ownedChars).length;
    body.appendChild(D.el('div', 'rpg-box-alt', '登録キャラ：' + ownedCount + ' / ' + sorted.length + '（レア→属性→種族→クラス順）'));

    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const ch = sorted[i];
      const own = !!st.ownedChars[ch.id];
      const isOpen = expandedId === ch.id;
      const card = D.el('div', 'item-card' + (isOpen ? ' is-selected' : ''));
      const r1 = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.rarityBadge(ch.rarity));
      l.appendChild(D.icon(C.ELEMENT_MAP[ch.element].icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', ch.name));
      r1.appendChild(l);
      r1.appendChild(D.tagChip(own ? '加入済' : '未加入', null, own));
      card.appendChild(r1);

      const r2 = D.el('div', 'row-inline');
      r2.appendChild(D.tagChip(C.RACE_MAP[ch.race].name, C.RACE_MAP[ch.race].icon));
      r2.appendChild(D.tagChip(C.CLASS_MAP[ch.cls].name, C.CLASS_MAP[ch.cls].icon));
      r2.appendChild(D.el('span', 'rpg-sub', ch.title));
      card.appendChild(r2);

      (function (id) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          expandedId = expandedId === id ? null : id;
          if (expandedId) G.TopStage.renderCharPreview(id);
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
      })(ch.id);

      if (isOpen) {
        const dr = D.el('div', 'detail-drawer');
        dr.addEventListener('click', function (e) { e.stopPropagation(); });
        dr.appendChild(D.el('div', 'rpg-sub', '基礎：HP' + ch.base.hp + ' 攻' + ch.base.atk + ' 魔' + ch.base.mag + ' 防' + ch.base.def + ' 魔防' + ch.base.mdef + ' 速' + ch.base.spd));
        for (let a = 0; a < ch.abilities.length; a++) {
          dr.appendChild(D.el('div', 'skill-box', '特性：' + ch.abilities[a].name + ' — ' + ch.abilities[a].desc));
        }
        for (let k = 0; k < ch.skills.length; k++) {
          const sk = ch.skills[k];
          dr.appendChild(D.el('div', 'skill-box' + (k === 2 ? ' is-s3' : ''), '技' + (k + 1) + ' ' + sk.name + ' [BP:' + sk.bp + '] — ' + sk.desc));
        }
        card.appendChild(dr);
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderEnemies(body) {
    const st = G.State.get();
    const sorted = G.State.sortEnemies(G.ENEMIES);
    const seen = Object.keys(st.codex.enemies).length;
    body.appendChild(D.el('div', 'rpg-box-alt', '遭遇記録：' + seen + ' / ' + sorted.length + '（一般→ボス・レア→属性→種族→クラス順）'));

    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const en = sorted[i];
      const isOpen = expandedId === en.id;
      const card = D.el('div', 'item-card' + (isOpen ? ' is-selected' : ''));
      const r1 = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.rarityBadge(en.rarity));
      l.appendChild(D.icon(C.ELEMENT_MAP[en.element].icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', en.name));
      r1.appendChild(l);
      r1.appendChild(D.tagChip(en.isBoss ? 'ボス' : '一般敵', null, en.isBoss));
      card.appendChild(r1);

      const r2 = D.el('div', 'row-inline');
      r2.appendChild(D.tagChip(C.RACE_MAP[en.race].name, C.RACE_MAP[en.race].icon));
      r2.appendChild(D.tagChip(C.CLASS_MAP[en.cls].name, C.CLASS_MAP[en.cls].icon));
      if (st.codex.enemies[en.id]) r2.appendChild(D.tagChip('遭遇済', null, true));
      card.appendChild(r2);

      (function (id) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          expandedId = expandedId === id ? null : id;
          if (expandedId) G.TopStage.renderEnemyPreview(id);
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
      })(en.id);

      if (isOpen) {
        const dr = D.el('div', 'detail-drawer');
        dr.addEventListener('click', function (e) { e.stopPropagation(); });
        dr.appendChild(D.el('div', 'rpg-sub', 'HP ' + en.base.hp + ' / 攻 ' + en.base.atk + ' / 魔 ' + en.base.mag + ' / 防 ' + en.base.def + ' / 速 ' + en.base.spd));
        if (en.abilities.length > 0) {
          for (let a = 0; a < en.abilities.length; a++) {
            dr.appendChild(D.el('div', 'skill-box', '特性：' + en.abilities[a].name + ' — ' + en.abilities[a].desc));
          }
        } else {
          dr.appendChild(D.el('div', 'rpg-sub', 'アビリティなし（一般敵）'));
        }
        for (let k = 0; k < en.skills.length; k++) {
          dr.appendChild(D.el('div', 'skill-box' + (k === 2 ? ' is-s3' : ''), '技' + (k + 1) + ' ' + en.skills[k].name + ' — ' + en.skills[k].desc));
        }
        card.appendChild(dr);
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderGearCodex(body) {
    const st = G.State.get();
    const foundCount = Object.keys(st.codex.gear).length;
    body.appendChild(D.el('div', 'rpg-box-alt', '発見装備：' + foundCount + ' / ' + G.GEAR_TEMPLATES.length + '種（タップで詳細展開）'));

    const list = D.el('div', 'card-list');
    const sorted = G.GEAR_TEMPLATES.slice().sort(function (a, b) {
      let d = C.GEAR_TIER_MAP[a.tier].order - C.GEAR_TIER_MAP[b.tier].order;
      if (d !== 0) return d;
      d = C.GEAR_SLOT_MAP[a.slot].order - C.GEAR_SLOT_MAP[b.slot].order;
      if (d !== 0) return d;
      return a.dropAreaOrder - b.dropAreaOrder;
    });
    for (let i = 0; i < sorted.length; i++) {
      const t = sorted[i];
      const setDef = G.GEAR_SET_MAP[t.setId];
      const isOpen = expandedId === t.id;
      const card = D.el('div', 'item-card' + (isOpen ? ' is-selected' : ''));
      const r1 = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(C.GEAR_SLOT_MAP[t.slot].icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', t.name));
      r1.appendChild(l);
      r1.appendChild(D.tagChip(C.GEAR_TIER_MAP[t.tier].name, null, !!st.codex.gear[t.id]));
      card.appendChild(r1);
      card.appendChild(D.el('div', 'rpg-sub', '入手：' + t.dropLabel + (setDef ? ' ／ ' + setDef.name : '')));

      (function (tid) {
        card.addEventListener('click', function () {
          G.Audio.playSe('tap');
          expandedId = expandedId === tid ? null : tid;
          G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
        });
      })(t.id);

      if (isOpen) {
        const dr = D.el('div', 'detail-drawer');
        dr.addEventListener('click', function (e) { e.stopPropagation(); });
        const parts = [];
        if (t.stats.hp) parts.push('HP+' + t.stats.hp);
        if (t.stats.atk) parts.push('攻+' + t.stats.atk);
        if (t.stats.mag) parts.push('魔+' + t.stats.mag);
        if (t.stats.def) parts.push('防+' + t.stats.def);
        if (t.stats.mdef) parts.push('魔防+' + t.stats.mdef);
        if (t.stats.spd) parts.push('速+' + t.stats.spd);
        dr.appendChild(D.el('div', '', '基礎性能：' + parts.join(' / ')));
        if (setDef) dr.appendChild(D.el('div', 'rpg-sub', setDef.p2.label + ' ／ ' + setDef.p4.label));
        dr.appendChild(D.optionSocketsRow([null, null, null, null]));
        card.appendChild(dr);
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderSets(body) {
    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.GEAR_SETS.length; i++) {
      const s = G.GEAR_SETS[i];
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-between');
      r.appendChild(D.el('span', '', s.name));
      r.appendChild(D.tagChip(C.GEAR_TIER_MAP[s.tier].name));
      card.appendChild(r);
      card.appendChild(D.el('div', 'rpg-sub', s.p2.label));
      card.appendChild(D.el('div', 'rpg-sub', s.p4.label));
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderSkills(body) {
    const sorted = G.State.sortCharacters(G.CHARACTERS);
    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const ch = sorted[i];
      const card = D.el('div', 'item-card');
      card.appendChild(D.el('div', 'rpg-title', ch.name + ' の技一覧'));
      for (let k = 0; k < ch.skills.length; k++) {
        const sk = ch.skills[k];
        card.appendChild(D.el('div', 'skill-box' + (k === 2 ? ' is-s3' : ''), '技' + (k + 1) + ' ' + sk.name + ' [BP:' + sk.bp + '] ' + sk.desc));
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderAbilities(body) {
    const sorted = G.State.sortCharacters(G.CHARACTERS);
    const list = D.el('div', 'card-list');
    for (let i = 0; i < sorted.length; i++) {
      const ch = sorted[i];
      const card = D.el('div', 'item-card');
      card.appendChild(D.el('div', 'rpg-title', ch.name + ' のアビリティ（3種）'));
      for (let a = 0; a < ch.abilities.length; a++) {
        card.appendChild(D.el('div', 'skill-box', ch.abilities[a].name + '：' + ch.abilities[a].desc));
      }
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderStatuses(body) {
    const list = D.el('div', 'card-list');
    const keys = Object.keys(C.STATUS_DEFS);
    for (let i = 0; i < keys.length; i++) {
      const sd = C.STATUS_DEFS[keys[i]];
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-between');
      const l = D.el('div', 'row-inline');
      l.appendChild(D.icon(sd.icon, 'px-icon-sm'));
      l.appendChild(D.el('span', '', sd.name));
      r.appendChild(l);
      const kLabel = sd.kind === 'buff' ? 'バフ' : sd.kind === 'debuff' ? 'デバフ' : '状態異常';
      r.appendChild(D.tagChip(kLabel, null, sd.kind === 'buff'));
      card.appendChild(r);
      card.appendChild(D.el('div', 'rpg-sub', sd.desc));
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderSynergy(body) {
    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.SYNERGIES.length; i++) {
      const sy = G.SYNERGIES[i];
      const card = D.el('div', 'item-card');
      card.appendChild(D.el('div', 'rpg-title', sy.name));
      card.appendChild(D.el('div', 'rpg-sub', '条件：' + sy.condText));
      card.appendChild(D.el('div', '', '効果：' + sy.effectText));
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderElements(body) {
    const box = D.el('div', 'rpg-box');
    box.appendChild(D.el('div', 'rpg-title', '6属性の相性（有利 ×1.35 / 不利 ×0.78）'));
    box.appendChild(D.el('div', 'rpg-sub', '三すくみ：炎 → 風 → 水 → 炎'));
    box.appendChild(D.el('div', 'rpg-sub', '相互弱点：光 ↔ 闇（お互いに×1.35の大ダメージ）'));
    box.appendChild(D.el('div', 'rpg-sub', '無属性：弱点も耐性もなく安定したダメージ'));
    body.appendChild(box);

    const list = D.el('div', 'card-list');
    for (let i = 0; i < C.ELEMENTS.length; i++) {
      const elDef = C.ELEMENTS[i];
      const card = D.el('div', 'item-card');
      const r = D.el('div', 'row-inline');
      r.appendChild(D.icon(elDef.icon));
      r.appendChild(D.el('span', '', elDef.name + '属性'));
      const stName = elDef.strong ? C.ELEMENT_MAP[elDef.strong].name + 'に有利' : '相性影響なし';
      const wkName = elDef.weak ? ' ／ ' + C.ELEMENT_MAP[elDef.weak].name + 'が弱点' : '';
      r.appendChild(D.el('span', 'rpg-sub', stName + wkName));
      card.appendChild(r);
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function renderGuide(body) {
    const list = D.el('div', 'card-list');
    for (let i = 0; i < G.CODEX.GUIDE_ENTRIES.length; i++) {
      const g = G.CODEX.GUIDE_ENTRIES[i];
      const card = D.el('div', 'rpg-box');
      card.appendChild(D.el('div', 'rpg-title', g.title));
      card.appendChild(D.el('div', 'rpg-sub', g.body));
      list.appendChild(card);
    }
    body.appendChild(list);
  }

  function render(body) {
    G.Gestures.setSwipeHandler(switchTab);
    if (!expandedId) {
      G.Renderer.setMode('camp');
      G.TopStage.renderCampHud();
    }

    // Symmetrical 5x2 Grid for ALL 10 Codex Tabs (FIXED t.name!)
    const tabBar = D.el('div', 'grid-5x2');
    for (let i = 0; i < G.CODEX.TABS.length; i++) {
      const t = G.CODEX.TABS[i];
      const b = D.el('button', 'sub-tab' + (activeTab === t.id ? ' is-active' : ''), t.name);
      b.type = 'button';
      (function (tid) {
        b.addEventListener('click', function () {
          G.Audio.playSe('tap');
          activeTab = tid;
          expandedId = null;
          G.Gestures.resetScroll();
          G.UI.renderCurrent();
        });
      })(t.id);
      tabBar.appendChild(b);
    }
    body.appendChild(tabBar);

    if (activeTab === 'chars') renderChars(body);
    else if (activeTab === 'enemies') renderEnemies(body);
    else if (activeTab === 'gear') renderGearCodex(body);
    else if (activeTab === 'sets') renderSets(body);
    else if (activeTab === 'skills') renderSkills(body);
    else if (activeTab === 'abilities') renderAbilities(body);
    else if (activeTab === 'statuses') renderStatuses(body);
    else if (activeTab === 'synergy') renderSynergy(body);
    else if (activeTab === 'elements') renderElements(body);
    else if (activeTab === 'guide') renderGuide(body);
  }

  G.ScreenCodex = { render };
})(window.G = window.G || {});
