(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;
  let overlayEl = null;

  function init() {
    overlayEl = document.getElementById('top-overlay');
  }

  function buildTopCurrencyRow() {
    const st = G.State.get();
    const row = D.el('div', 'top-currency-row');
    const items = [
      ['ico_coin', String(st.gold)],
      ['ico_gem', String(st.gems)],
      ['ico_mat', String(st.mats)],
      ['ico_star_gold', String(st.shards)]
    ];
    for (let i = 0; i < items.length; i++) {
      const sp = D.el('span', 'top-cur-item');
      sp.appendChild(D.icon(items[i][0], 'px-icon-sm'));
      sp.appendChild(D.el('span', '', items[i][1]));
      row.appendChild(sp);
    }
    return row;
  }

  function renderCampHud(opts) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const st = G.State.get();
    const th = C.WORLD_THEMES[st.activeTheme] || C.WORLD_THEMES.academy;
    const partyIds = (opts && opts.partyIds) ? opts.partyIds : G.State.getActiveParty(false);
    const power = G.Calc.computePartyPower(partyIds);
    const syns = G.Calc.getActiveSynergies(partyIds);

    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', th.name));
    topBar.appendChild(D.el('span', 'txt-hi', '戦力 ' + power));
    topGroup.appendChild(topBar);
    topGroup.appendChild(buildTopCurrencyRow());
    overlayEl.appendChild(topGroup);

    // Bottom of Top Zone: Active Synergies & Progress Strip (Absorbs ANY number of synergies without expanding Bottom Zone!)
    const synBox = D.el('div', 'top-synergy-strip');
    const sHead = D.el('div', 'row-between');
    sHead.appendChild(D.el('span', 'rpg-sub', '踏破 ' + st.progress.mainCleared + '/60 ／ 仲間 ' + Object.keys(st.ownedChars).length + '/30'));
    sHead.appendChild(D.el('span', 'txt-hi', '発動シナジー ' + syns.length + '件'));
    synBox.appendChild(sHead);

    if (syns.length > 0) {
      const chipRow = D.el('div', 'row-inline');
      for (let i = 0; i < syns.length; i++) {
        chipRow.appendChild(D.tagChip(syns[i].name, null, true));
      }
      synBox.appendChild(chipRow);
    }
    overlayEl.appendChild(synBox);
  }

  function renderResultHud(res, enc) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', enc ? enc.title : '戦闘結果'));
    topBar.appendChild(D.el('span', res && res.victory ? 'txt-good' : 'txt-bad', res && res.victory ? '勝利' : '敗北'));
    topGroup.appendChild(topBar);
    topGroup.appendChild(buildTopCurrencyRow());
    overlayEl.appendChild(topGroup);

    const botBar = D.el('div', 'top-hud-bar');
    const p4 = G.State.getActiveParty(false);
    if (res && res.growthCaps) {
      botBar.appendChild(D.el('span', 'rpg-sub', '成長上限 HP+' + res.growthCaps.hp + ' / 他+' + res.growthCaps.atk));
    } else {
      botBar.appendChild(D.el('span', 'rpg-sub', res && res.victory ? '報酬と成長を確認' : '編成や装備を見直そう'));
    }
    botBar.appendChild(D.el('span', 'txt-hi', '戦力 ' + G.Calc.computePartyPower(p4)));
    overlayEl.appendChild(botBar);
  }

  // Rich Read-Only Character Sheet in Top Zone (Left: Live Pixel Sprite, Right: Full Stats/EXP/Gear/Abilities/Skills!)
  function renderCharPreview(charId, opts) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const def = G.CHAR_MAP[charId];
    if (!def) { renderCampHud(); return; }
    const st = G.State.get();
    const owned = st.ownedChars[charId];
    const partyIds = (opts && opts.partyIds) ? opts.partyIds : G.State.getActiveParty(false);
    const stats = G.Calc.computeCharStats(charId, partyIds);

    G.Renderer.setMode('preview_char', { previewId: charId });

    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    const left = D.el('span', 'row-inline');
    left.appendChild(D.rarityBadge(def.rarity));
    left.appendChild(D.el('span', '', def.name + '（' + def.title + '）'));
    topBar.appendChild(left);
    topBar.appendChild(D.el('span', 'txt-hi', owned ? 'Lv.' + owned.lv : '未加入'));
    topGroup.appendChild(topBar);
    topGroup.appendChild(buildTopCurrencyRow());
    overlayEl.appendChild(topGroup);

    // Right-side compact detail sheet (leaves left side clear for animated character sprite!)
    const sheet = D.el('div', 'top-side-sheet');
    const metaRow = D.el('div', 'row-between');
    const chips = D.el('div', 'row-inline');
    chips.appendChild(D.tagChip(C.ELEMENT_MAP[def.element].name, C.ELEMENT_MAP[def.element].icon));
    chips.appendChild(D.tagChip(C.RACE_MAP[def.race].name));
    chips.appendChild(D.tagChip(C.CLASS_MAP[def.cls].name));
    metaRow.appendChild(chips);
    sheet.appendChild(metaRow);

    if (owned) {
      const awkRow = D.el('div', 'row-between');
      awkRow.appendChild(D.starStrip(owned.awaken));
      awkRow.appendChild(D.el('span', 'txt-hi', '戦力 ' + (stats ? stats.power : 0)));
      sheet.appendChild(awkRow);

      const needExp = G.State.expNeededForLv(owned.lv);
      const expWrap = D.el('div', 'exp-bar-wrap');
      const expFill = D.el('div', 'exp-bar-fill');
      const ratio = owned.lv >= C.MAX_LV ? 1 : Math.min(1, owned.exp / Math.max(1, needExp));
      expFill.style.transform = 'scaleX(' + ratio.toFixed(3) + ')';
      expWrap.appendChild(expFill);
      sheet.appendChild(expWrap);
      sheet.appendChild(D.el('div', 'top-sheet-sub', owned.lv >= C.MAX_LV ? '熟練最大 Lv.100' : '次Lvまで ' + Math.max(0, needExp - owned.exp) + ' EXP'));
    }

    if (stats) {
      const g = owned ? owned.grow : { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 };
      sheet.appendChild(D.el('div', 'top-sheet-line', 'HP ' + stats.hp + (g.hp ? '(+' + g.hp + ')' : '') + ' / 速 ' + stats.spd + (g.spd ? '(+' + g.spd + ')' : '')));
      sheet.appendChild(D.el('div', 'top-sheet-line', '攻 ' + stats.atk + (g.atk ? '(+' + g.atk + ')' : '') + ' / 魔 ' + stats.mag + (g.mag ? '(+' + g.mag + ')' : '')));
      sheet.appendChild(D.el('div', 'top-sheet-line', '防 ' + stats.def + (g.def ? '(+' + g.def + ')' : '') + ' / 魔防 ' + stats.mdef + (g.mdef ? '(+' + g.mdef + ')' : '')));
    }

    // Compact 3 Abilities & 3 Skills summary right in Top Zone!
    const abNames = def.abilities.map(function (a) { return a.name; }).join('・');
    sheet.appendChild(D.el('div', 'top-sheet-sub', '特性：' + abNames));
    for (let k = 0; k < def.skills.length; k++) {
      const sk = def.skills[k];
      sheet.appendChild(D.el('div', k === 2 ? 'top-sheet-line txt-hi' : 'top-sheet-sub', '技' + (k + 1) + ' ' + sk.name + ' [BP' + sk.bp + ']'));
    }

    if (owned && stats && stats.activeSets.length > 0) {
      const setNames = stats.activeSets.map(function (as) { return as.set.name + '(' + as.pieces + ')'; }).join(' ');
      sheet.appendChild(D.el('div', 'top-sheet-sub txt-good', 'セット：' + setNames));
    }

    overlayEl.appendChild(sheet);
  }

  function renderEnemyPreview(enemyId) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const en = G.ENEMY_MAP[enemyId];
    if (!en) { renderCampHud(); return; }

    G.Renderer.setMode('preview_enemy', { previewId: enemyId });

    const topBar = D.el('div', 'top-hud-bar');
    const left = D.el('span', 'row-inline');
    left.appendChild(D.rarityBadge(en.rarity));
    left.appendChild(D.el('span', '', en.name));
    topBar.appendChild(left);
    topBar.appendChild(D.el('span', 'txt-hi', en.isBoss ? 'ボス' : '一般敵'));
    overlayEl.appendChild(topBar);

    const sheet = D.el('div', 'top-side-sheet');
    const chips = D.el('div', 'row-inline');
    chips.appendChild(D.tagChip(C.ELEMENT_MAP[en.element].name, C.ELEMENT_MAP[en.element].icon));
    chips.appendChild(D.tagChip(C.RACE_MAP[en.race].name));
    chips.appendChild(D.tagChip(C.CLASS_MAP[en.cls].name));
    sheet.appendChild(chips);
    if (en.wbRuleName) {
      sheet.appendChild(D.el('div', 'top-sheet-line txt-hi', en.wbRuleName));
    }
    sheet.appendChild(D.el('div', 'top-sheet-line', '基礎 HP ' + en.base.hp + ' / 速 ' + en.base.spd));
    sheet.appendChild(D.el('div', 'top-sheet-line', '攻 ' + en.base.atk + ' / 魔 ' + en.base.mag + ' / 防 ' + en.base.def));
    if (en.abilities && en.abilities.length > 0) {
      sheet.appendChild(D.el('div', 'top-sheet-sub', '特性：' + en.abilities.map(function (a) { return a.name; }).join('・')));
    }
    for (let k = 0; k < en.skills.length; k++) {
      sheet.appendChild(D.el('div', k === 2 ? 'top-sheet-line txt-hi' : 'top-sheet-sub', '技' + (k + 1) + ' ' + en.skills[k].name));
    }
    overlayEl.appendChild(sheet);
  }

  // Equipment Screen Top Overview: Shows Target Char's 4 Slots + Sets, OR Selected Gear Stats & Diff vs Currently Equipped!
  function renderEquipOverview(charId, selectedGear) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const st = G.State.get();
    const def = G.CHAR_MAP[charId];
    const own = st.ownedChars[charId];
    if (!def || !own) { renderCampHud(); return; }

    G.Renderer.setMode('preview_char', { previewId: charId });

    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    const left = D.el('span', 'row-inline');
    left.appendChild(D.rarityBadge(def.rarity));
    left.appendChild(D.el('span', '', def.name + ' の装備'));
    topBar.appendChild(left);
    topBar.appendChild(D.el('span', 'rpg-sub', '所持 ' + st.gearBag.length + '/220'));
    topGroup.appendChild(topBar);
    topGroup.appendChild(buildTopCurrencyRow());
    overlayEl.appendChild(topGroup);

    const sheet = D.el('div', 'top-side-sheet');
    if (selectedGear) {
      const tpl = G.GEAR_TEMPLATE_MAP[selectedGear.tplId];
      if (tpl) {
        const gs = G.Calc.getGearStats(selectedGear);
        const setDef = G.GEAR_SET_MAP[tpl.setId];
        const curUid = own.gear[tpl.slot];
        const curItem = curUid ? G.State.findGearByUid(curUid) : null;
        const curGs = curItem ? G.Calc.getGearStats(curItem) : { hp: 0, atk: 0, mag: 0, def: 0, mdef: 0, spd: 0 };

        const titleRow = D.el('div', 'row-inline');
        titleRow.appendChild(D.rarityBadge(selectedGear.rarity));
        titleRow.appendChild(D.el('span', 'txt-hi', tpl.name + (selectedGear.lv > 0 ? ' +' + selectedGear.lv : '')));
        sheet.appendChild(titleRow);

        const keys = [['hp', 'HP'], ['atk', '攻'], ['mag', '魔'], ['def', '防'], ['mdef', '魔防'], ['spd', '速']];
        const diffRow = D.el('div', 'row-inline');
        for (let i = 0; i < keys.length; i++) {
          const k = keys[i][0];
          const val = gs[k] || 0;
          const diff = val - (curGs[k] || 0);
          if (val === 0 && diff === 0) continue;
          const sp = D.el('span', diff > 0 ? 'txt-good' : (diff < 0 ? 'txt-bad' : 'top-sheet-line'));
          sp.textContent = keys[i][1] + '+' + val + (curUid !== selectedGear.uid && diff !== 0 ? '(' + (diff > 0 ? '+' : '') + diff + ')' : '');
          diffRow.appendChild(sp);
        }
        sheet.appendChild(diffRow);

        if (setDef) {
          sheet.appendChild(D.el('div', 'top-sheet-sub', setDef.name));
          sheet.appendChild(D.el('div', 'top-sheet-sub', setDef.p2.label));
          sheet.appendChild(D.el('div', 'top-sheet-sub', setDef.p4.label));
        }
        sheet.appendChild(D.optionSocketsRow(selectedGear.options));
      }
    } else {
      const stats = G.Calc.computeCharStats(charId, G.State.getActiveParty(false));
      sheet.appendChild(D.el('div', 'top-sheet-line txt-hi', '現在の装備（戦力 ' + (stats ? stats.power : 0) + '）'));
      for (let i = 0; i < C.GEAR_SLOTS.length; i++) {
        const sl = C.GEAR_SLOTS[i];
        const uid = own.gear[sl.id];
        const item = uid ? G.State.findGearByUid(uid) : null;
        const tpl = item ? G.GEAR_TEMPLATE_MAP[item.tplId] : null;
        sheet.appendChild(D.el('div', tpl ? 'top-sheet-line' : 'top-sheet-sub', sl.name + '：' + (tpl ? tpl.name + (item.lv > 0 ? '+' + item.lv : '') : '未装備')));
      }
      const sets = G.Calc.getActiveGearSets(own);
      if (sets.length > 0) {
        for (let i = 0; i < sets.length; i++) {
          sheet.appendChild(D.el('div', 'top-sheet-sub txt-good', '発動：' + sets[i].set.name + '(' + sets[i].pieces + '部位)'));
        }
      } else {
        sheet.appendChild(D.el('div', 'top-sheet-sub', 'セット効果：未発動'));
      }
    }
    overlayEl.appendChild(sheet);
  }

  function renderGearPreview(gearItem) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const tpl = G.GEAR_TEMPLATE_MAP[gearItem.tplId];
    if (!tpl) { renderCampHud(); return; }
    const gs = G.Calc.getGearStats(gearItem);
    const setDef = G.GEAR_SET_MAP[tpl.setId];

    G.Renderer.setMode('camp');

    const topBar = D.el('div', 'top-hud-bar');
    const left = D.el('span', 'row-inline');
    left.appendChild(D.rarityBadge(gearItem.rarity));
    left.appendChild(D.el('span', '', tpl.name + (gearItem.lv > 0 ? ' +' + gearItem.lv : '')));
    topBar.appendChild(left);
    topBar.appendChild(D.el('span', '', C.GEAR_TIER_MAP[tpl.tier].name));
    overlayEl.appendChild(topBar);

    const card = D.el('div', 'top-preview-card');
    const parts = [];
    if (gs.hp) parts.push('HP+' + gs.hp);
    if (gs.atk) parts.push('攻+' + gs.atk);
    if (gs.mag) parts.push('魔+' + gs.mag);
    if (gs.def) parts.push('防+' + gs.def);
    if (gs.mdef) parts.push('魔防+' + gs.mdef);
    if (gs.spd) parts.push('速+' + gs.spd);
    card.appendChild(D.el('div', '', parts.join(' / ')));
    if (setDef) card.appendChild(D.el('div', 'rpg-sub', setDef.name + '（' + setDef.p2.label + ' ／ ' + setDef.p4.label + '）'));
    card.appendChild(D.optionSocketsRow(gearItem.options));
    overlayEl.appendChild(card);
  }

  // Sortie Screen Top Info: Shows Selected Area, Drop Set, Boss, Recommended Power & Stat Growth Caps!
  function renderSortieHud(info) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const pIds = G.State.getActiveParty(!!(info && info.isWb));
    const myPower = G.Calc.computePartyPower(pIds);

    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', info ? info.title : '出撃準備'));
    topBar.appendChild(D.el('span', 'txt-hi', '自軍戦力 ' + myPower));
    topGroup.appendChild(topBar);
    topGroup.appendChild(buildTopCurrencyRow());
    overlayEl.appendChild(topGroup);

    if (info) {
      const card = D.el('div', 'top-preview-card');
      if (info.sub1) card.appendChild(D.el('div', 'top-sheet-line', info.sub1));
      if (info.sub2) card.appendChild(D.el('div', 'top-sheet-sub', info.sub2));
      if (info.caps) {
        card.appendChild(D.el('div', 'top-sheet-sub txt-hi', '成長上限目安：HP+' + info.caps.hp + ' / 攻魔+' + info.caps.atk + ' / 防+' + info.caps.def + ' / 速+' + info.caps.spd));
      }
      overlayEl.appendChild(card);
    }
  }

  // Battle Top HUD: Stage Info + Rich 2-Line Action Ticker (Who -> Target -> Skill -> Damage/Heal/BREAK/Status!)
  // Turn Order is rendered directly as Crisp Pixel Character Portraits on Canvas bottom bar!
  function renderBattleHud() {
    if (!overlayEl) return;
    const b = G.Battle.getView();
    if (!b) return;
    D.clear(overlayEl);

    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', b.encounter.title));
    const rightInfo = 'W' + (b.waveIdx + 1) + '/' + b.waveTotal + (b.autoRepeatActive ? ' 周回' + b.repeatCount : '');
    topBar.appendChild(D.el('span', 'txt-hi', rightInfo));
    topGroup.appendChild(topBar);

    if (b.activeSkillBanner) {
      const sb = b.activeSkillBanner;
      const cls = 'action-ticker' + (sb.isS3 ? ' is-s3' : '') + (sb.side === 'enemy' && !sb.isS3 ? ' is-enemy' : '') + (sb.side === 'system' ? ' is-system' : '');
      const box = D.el('div', cls);
      const head = D.el('div', 'action-ticker-head');
      if (sb.actorElem && C.ELEMENT_MAP[sb.actorElem]) {
        head.appendChild(D.icon(C.ELEMENT_MAP[sb.actorElem].icon, 'px-icon-sm'));
      }
      const prefix = sb.isS3 ? '【必殺】' : '';
      head.appendChild(D.el('span', '', prefix + sb.actorName + '「' + sb.skillName + '」'));
      box.appendChild(head);
      if (sb.detail) {
        box.appendChild(D.el('div', 'action-ticker-detail', sb.detail));
      }
      topGroup.appendChild(box);
    }
    overlayEl.appendChild(topGroup);
  }

  function renderSummonBanner(results) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const ownedCount = Object.keys(G.State.get().ownedChars).length;
    const sm = G.Renderer.getSummonState();

    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', '召喚の門'));
    const statusTxt = sm.active && !sm.done
      ? (sm.phase === 'converge' ? '星力収束中…' : sm.phase === 'escalate' ? '昇格予兆…！' : '降臨 ' + (sm.revealIdx + 1) + '/' + sm.total)
      : (results && results.length > 0 ? results.length + '体 召喚完了' : '加入済 ' + ownedCount + '/30体');
    topBar.appendChild(D.el('span', 'txt-hi', statusTxt));
    overlayEl.appendChild(topBar);

    if (sm.active && !sm.done && sm.phase === 'reveal' && sm.currentItem && sm.currentItem.def) {
      const it = sm.currentItem;
      const rev = D.el('div', 'summon-reveal-bar');
      const r1 = D.el('div', 'row-inline');
      r1.appendChild(D.rarityBadge(it.def.rarity));
      r1.appendChild(D.icon(C.ELEMENT_MAP[it.def.element].icon, 'px-icon-sm'));
      r1.appendChild(D.el('span', 'txt-hi', it.def.name + '（' + it.def.title + '）'));
      rev.appendChild(r1);
      rev.appendChild(D.el('div', 'rpg-sub', it.isNew ? '新規加入！' : '重複変換：覚醒結晶 +' + it.shards));
      overlayEl.appendChild(rev);
    } else if (sm.active && !sm.done && sm.phase === 'escalate') {
      const rev = D.el('div', 'summon-reveal-bar');
      rev.appendChild(D.el('div', 'txt-hi', '光の柱が共鳴している…！'));
      overlayEl.appendChild(rev);
    }
  }

  G.TopStage = {
    init,
    renderCampHud,
    renderResultHud,
    renderCharPreview,
    renderEnemyPreview,
    renderEquipOverview,
    renderGearPreview,
    renderSortieHud,
    renderBattleHud,
    renderSummonBanner
  };
})(window.G = window.G || {});
