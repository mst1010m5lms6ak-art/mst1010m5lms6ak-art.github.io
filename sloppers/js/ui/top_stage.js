(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;
  let overlayEl = null;

  function init() {
    overlayEl = document.getElementById('top-overlay');
  }

  function renderCampHud() {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const st = G.State.get();
    const th = C.WORLD_THEMES[st.activeTheme] || C.WORLD_THEMES.academy;
    const p4 = G.State.getActiveParty(false);
    const power = G.Calc.computePartyPower(p4);

    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', th.name));
    topBar.appendChild(D.el('span', '', '総戦力 ' + power));
    overlayEl.appendChild(topBar);

    const botBar = D.el('div', 'top-hud-bar');
    const syns = G.Calc.getActiveSynergies(p4);
    botBar.appendChild(D.el('span', '', 'メイン踏破 ' + st.progress.mainCleared + '/60'));
    botBar.appendChild(D.el('span', '', syns.length > 0 ? 'シナジー: ' + syns[0].name : '仲間 ' + Object.keys(st.ownedChars).length + '/30'));
    overlayEl.appendChild(botBar);
  }

  function renderResultHud(res, enc) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', enc ? enc.title : '戦闘結果'));
    topBar.appendChild(D.el('span', '', res && res.victory ? '勝利' : '敗北'));
    overlayEl.appendChild(topBar);

    const botBar = D.el('div', 'top-hud-bar');
    const p4 = G.State.getActiveParty(false);
    botBar.appendChild(D.el('span', '', res && res.victory ? '報酬と成長を確認しよう' : '編成や装備を整えて再挑戦しよう'));
    botBar.appendChild(D.el('span', '', '総戦力 ' + G.Calc.computePartyPower(p4)));
    overlayEl.appendChild(botBar);
  }

  function renderCharPreview(charId) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const def = G.CHAR_MAP[charId];
    if (!def) { renderCampHud(); return; }
    const owned = G.State.get().ownedChars[charId];
    const stats = G.Calc.computeCharStats(charId, G.State.getActiveParty(false));

    G.Renderer.setMode('preview_char', { previewId: charId });

    const topBar = D.el('div', 'top-hud-bar');
    const left = D.el('span', 'row-inline');
    left.appendChild(D.rarityBadge(def.rarity));
    left.appendChild(D.el('span', '', def.name + '（' + def.title + '）'));
    topBar.appendChild(left);
    topBar.appendChild(D.el('span', '', owned ? 'Lv.' + owned.lv : '未加入'));
    overlayEl.appendChild(topBar);

    const card = D.el('div', 'top-preview-card');
    const row1 = D.el('div', 'row-between');
    const chips = D.el('div', 'row-inline');
    chips.appendChild(D.tagChip(C.ELEMENT_MAP[def.element].name, C.ELEMENT_MAP[def.element].icon));
    chips.appendChild(D.tagChip(C.RACE_MAP[def.race].name, C.RACE_MAP[def.race].icon));
    chips.appendChild(D.tagChip(C.CLASS_MAP[def.cls].name, C.CLASS_MAP[def.cls].icon));
    row1.appendChild(chips);
    row1.appendChild(D.starStrip(owned ? owned.awaken : 0));
    card.appendChild(row1);
    if (stats) {
      card.appendChild(D.el('div', 'rpg-sub', 'HP ' + stats.hp + ' / 攻 ' + stats.atk + ' / 魔 ' + stats.mag + ' / 防 ' + stats.def + ' / 速 ' + stats.spd));
    }
    overlayEl.appendChild(card);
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
    topBar.appendChild(D.el('span', '', en.isBoss ? 'ボス' : '一般敵'));
    overlayEl.appendChild(topBar);

    const card = D.el('div', 'top-preview-card');
    const chips = D.el('div', 'row-inline');
    chips.appendChild(D.tagChip(C.ELEMENT_MAP[en.element].name, C.ELEMENT_MAP[en.element].icon));
    chips.appendChild(D.tagChip(C.RACE_MAP[en.race].name, C.RACE_MAP[en.race].icon));
    chips.appendChild(D.tagChip(C.CLASS_MAP[en.cls].name, C.CLASS_MAP[en.cls].icon));
    card.appendChild(chips);
    if (en.wbRuleName) {
      card.appendChild(D.el('div', 'rpg-sub', en.wbRuleName));
    } else {
      card.appendChild(D.el('div', 'rpg-sub', 'HP ' + en.base.hp + ' / 攻 ' + en.base.atk + ' / 魔 ' + en.base.mag + ' / 速 ' + en.base.spd));
    }
    overlayEl.appendChild(card);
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
    if (setDef) card.appendChild(D.el('div', 'rpg-sub', setDef.name + '（' + setDef.p2.label + '）'));
    card.appendChild(D.optionSocketsRow(gearItem.options));
    overlayEl.appendChild(card);
  }

  function renderBattleHud() {
    if (!overlayEl) return;
    const b = G.Battle.getView();
    if (!b) return;
    D.clear(overlayEl);

    // Top group: Battle Stage Info + Active Skill / Skill-3 Cut-in Banner!
    const topGroup = D.el('div', '');
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', b.encounter.title));
    const rightInfo = 'W' + (b.waveIdx + 1) + '/' + b.waveTotal + (b.autoRepeatActive ? ' 周回' + b.repeatCount : '');
    topBar.appendChild(D.el('span', '', rightInfo));
    topGroup.appendChild(topBar);

    if (b.activeSkillBanner) {
      const sb = b.activeSkillBanner;
      const cls = 'skill-banner' + (sb.isS3 ? ' is-s3' : '') + (sb.side === 'enemy' && !sb.isS3 ? ' is-enemy' : '');
      const prefix = sb.isS3 ? '【必殺】' : '';
      topGroup.appendChild(D.el('div', cls, prefix + sb.actorName + '：' + sb.skillName));
    }
    overlayEl.appendChild(topGroup);

    // Bottom Turn Order Bar — ZERO Name Truncation! Fits as many FULL official names as cleanly fit!
    const orderBar = D.el('div', 'turn-order-bar');
    orderBar.appendChild(D.el('span', 'rpg-sub', '行動順'));
    let usedPx = 46;
    const maxPx = 356;
    for (let i = 0; i < b.turnOrder.length; i++) {
      const u = b.turnOrder[i];
      const fullName = u.name;
      // Estimate pixel width accurately (full-width jp = 12px, ascii = 6px, icon = 16px, pad = 12px)
      let namePx = 0;
      for (let k = 0; k < fullName.length; k++) {
        namePx += fullName.charCodeAt(k) < 128 ? 6 : 12;
      }
      const chipW = namePx + 28;
      if (i > 0 && usedPx + chipW > maxPx) break;
      usedPx += chipW + 3;

      const chip = D.el('span', 'turn-chip ' + (u.side === 'ally' ? 'is-ally' : 'is-enemy'));
      const elDef = C.ELEMENT_MAP[u.element];
      if (elDef) chip.appendChild(D.icon(elDef.icon, 'px-icon-sm'));
      chip.appendChild(D.el('span', '', fullName));
      orderBar.appendChild(chip);
    }
    overlayEl.appendChild(orderBar);
  }

  function renderSummonBanner(results) {
    if (!overlayEl) return;
    D.clear(overlayEl);
    const ownedCount = Object.keys(G.State.get().ownedChars).length;
    G.Renderer.setMode('summon', { summonResults: results || [] });
    const topBar = D.el('div', 'top-hud-bar');
    topBar.appendChild(D.el('span', '', '星界召喚ゲート'));
    topBar.appendChild(D.el('span', '', results && results.length > 0 ? results.length + '体 召喚完了' : '加入済 ' + ownedCount + '/30体'));
    overlayEl.appendChild(topBar);
  }

  G.TopStage = {
    init,
    renderCampHud,
    renderResultHud,
    renderCharPreview,
    renderEnemyPreview,
    renderGearPreview,
    renderBattleHud,
    renderSummonBanner
  };
})(window.G = window.G || {});
