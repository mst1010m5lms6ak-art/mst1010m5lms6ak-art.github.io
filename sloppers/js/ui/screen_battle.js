(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  let lastResult = null;
  let lastEncounter = null;
  let lastRepeatCount = 1;

  function isShowingResult() {
    return !!lastResult;
  }

  function launch(req) {
    lastResult = null;
    lastEncounter = null;
    G.Battle.start(req, {
      onUpdate: function () {
        if (G.UI.getCurrentScreen() === 'battle' && !lastResult) {
          G.TopStage.renderBattleHud();
          renderLiveDom();
        }
      },
      onEnd: function (res, enc, repCount) {
        lastResult = res;
        lastEncounter = enc;
        lastRepeatCount = repCount;
        if (G.UI.getCurrentScreen() === 'battle') {
          G.UI.renderCurrent();
        }
      }
    });
  }

  function buildUnitMini(u, isActing, compact) {
    const isBroken = u.side === 'enemy' && u.broken > 0;
    const tile = D.el('div', 'unit-mini' + (isActing ? ' is-acting' : '') + (isBroken ? ' is-broken' : '') + (!u.alive ? ' is-ko' : ''));
    const elDef = C.ELEMENT_MAP[u.element];
    const hpText = !u.alive ? '不能' : (isBroken ? 'BREAK!' : String(Math.max(0, Math.round(u.hp))));

    if (compact) {
      // Uniform fixed-height 8-char WB tile (zero wrapping shift even for 6-char names like ヴァルキリィ!)
      const topRow = D.el('div', 'row-between');
      if (elDef) topRow.appendChild(D.icon(elDef.icon, 'px-icon-sm'));
      topRow.appendChild(D.el('span', 'rpg-sub', hpText));
      tile.appendChild(topRow);
      tile.appendChild(D.el('div', 'unit-name-one', u.name));
    } else {
      const head = D.el('div', 'row-between');
      const nameGroup = D.el('span', 'row-inline');
      if (elDef) nameGroup.appendChild(D.icon(elDef.icon, 'px-icon-sm'));
      nameGroup.appendChild(D.el('span', '', u.name));
      head.appendChild(nameGroup);
      head.appendChild(D.el('span', isBroken ? 'tag-chip is-hi' : 'rpg-sub', !u.alive ? '戦闘不能' : hpText));
      tile.appendChild(head);
    }

    // HP bar
    const hpWrap = D.el('div', 'mini-bar-wrap');
    const hpFill = D.el('div', 'mini-bar-fill ' + (u.side === 'ally' ? 'hp-ally' : 'hp-enemy'));
    hpFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.hp / Math.max(1, u.maxHp))).toFixed(3) + ')';
    hpWrap.appendChild(hpFill);
    tile.appendChild(hpWrap);

    // ATB bar
    const atbWrap = D.el('div', 'mini-bar-wrap');
    const atbFill = D.el('div', 'mini-bar-fill atb');
    atbFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.atb / 100)).toFixed(3) + ')';
    atbWrap.appendChild(atbFill);
    tile.appendChild(atbWrap);

    // BP pips (allies) or BREAK bar (enemies)
    if (u.side === 'ally') {
      const bpRow = D.el('div', 'bp-row');
      for (let i = 0; i < C.MAX_BP; i++) {
        bpRow.appendChild(D.el('span', 'bp-pip' + (i < u.bp ? ' is-on' : '')));
      }
      tile.appendChild(bpRow);
    } else if (u.breakMax > 0) {
      const brkWrap = D.el('div', 'mini-bar-wrap');
      const brkFill = D.el('div', 'mini-bar-fill brk');
      brkFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.breakVal / u.breakMax)).toFixed(3) + ')';
      brkWrap.appendChild(brkFill);
      tile.appendChild(brkWrap);
    }

    // Active status icons (auto-collapsed via :empty when none active!)
    const stRow = D.el('div', 'status-icons-row');
    const sKeys = Object.keys(u.statuses);
    for (let i = 0; i < sKeys.length; i++) {
      if (u.statuses[sKeys[i]] > 0) {
        const sDef = C.STATUS_DEFS[sKeys[i]];
        if (sDef) stRow.appendChild(D.icon(sDef.icon, 'px-icon-sm'));
      }
    }
    tile.appendChild(stRow);
    return tile;
  }

  function renderLiveDom() {
    const body = document.getElementById('screen-body');
    const b = G.Battle.getView();
    if (!body || !b || lastResult) return;

    D.clear(body);

    const ctrl = D.el('div', 'row-between');
    const leftCtrl = D.el('div', 'row-inline');
    const st = G.State.get();
    leftCtrl.appendChild(D.btn('速度 ×' + st.settings.battleSpeed, 'is-sm', function () {
      st.settings.battleSpeed = st.settings.battleSpeed >= 3 ? 1 : st.settings.battleSpeed + 1;
      G.State.scheduleSave();
      renderLiveDom();
    }));

    if (b.autoRepeatActive) {
      leftCtrl.appendChild(D.btn('周回ON→OFFで結果へ', 'is-sm is-active', function () {
        G.Battle.setAutoRepeat(false);
        if (!lastResult) {
          D.toast('この戦闘が終わるとリザルト画面へ移ります');
          renderLiveDom();
        }
      }, 'ico_repeat'));
    } else if (st.sortiePrefs.autoRepeat) {
      leftCtrl.appendChild(D.tagChip('終了後リザルトへ移行', null, true));
    }
    ctrl.appendChild(leftCtrl);

    ctrl.appendChild(D.btn('撤退', 'is-sm is-danger', function () {
      G.Audio.playSe('cancel');
      G.Battle.stopToMenu();
      G.UI.go('sortie');
    }));
    body.appendChild(ctrl);
    body.appendChild(D.el('div', 'divider-line'));

    // Ally Strip (4-char 2x2 or 8-char 4x2 fixed layout!)
    const isWb = b.allies.length > 4;
    const allyGrid = D.el('div', isWb ? 'battle-strip-8' : 'battle-strip-4');
    for (let i = 0; i < b.allies.length; i++) {
      allyGrid.appendChild(buildUnitMini(b.allies[i], b.actingUid === b.allies[i].uid, isWb));
    }
    body.appendChild(allyGrid);

    // Enemy Strip (Full-width single row for Boss / Raid / WB, 2-col grid for multi-enemy!)
    const enGrid = D.el('div', b.enemies.length === 1 ? 'battle-strip-1' : 'battle-strip-4');
    for (let i = 0; i < b.enemies.length; i++) {
      enGrid.appendChild(buildUnitMini(b.enemies[i], b.actingUid === b.enemies[i].uid, false));
    }
    body.appendChild(enGrid);

    // Expanded Live Action Log
    const logBox = D.el('div', 'battle-log');
    for (let i = 0; i < b.logs.length && i < 10; i++) {
      logBox.appendChild(D.el('div', 'battle-log-line ' + b.logs[i].kind, b.logs[i].text));
    }
    body.appendChild(logBox);
  }

  function getNextMainReq(enc) {
    if (!enc || enc.mode !== 'main') return null;
    if (enc.stage < 10) return { mode: 'main', area: enc.area, stage: enc.stage + 1 };
    if (enc.area < 6) return { mode: 'main', area: enc.area + 1, stage: 1 };
    return null;
  }

  function renderResult(body) {
    D.clearToast();
    const res = lastResult;
    const enc = lastEncounter;
    G.Renderer.setMode('camp');
    G.TopStage.renderResultHud(res, enc);

    const box = D.el('div', 'rpg-box');
    const head = D.el('div', 'row-between');
    head.appendChild(D.el('div', 'rpg-title', res.victory ? '戦闘勝利！リザルト' : '敗北…リザルト'));
    if (lastRepeatCount > 1) head.appendChild(D.tagChip(lastRepeatCount + '周回完了', 'ico_repeat', true));
    box.appendChild(head);
    if (enc) box.appendChild(D.el('div', 'rpg-sub', enc.title));

    if (res.victory) {
      const grid = D.el('div', 'result-grid');
      grid.appendChild(D.el('div', 'stat-row', '獲得金貨：+' + res.gold));
      grid.appendChild(D.el('div', 'stat-row', '獲得経験値：+' + res.exp));
      grid.appendChild(D.el('div', 'stat-row', '強化精鉱：+' + res.mats));
      if (res.gems > 0) grid.appendChild(D.el('div', 'stat-row', '初回星結晶：+' + res.gems));
      if (res.tokens > 0) grid.appendChild(D.el('div', 'stat-row', 'イベント証：+' + res.tokens));
      box.appendChild(grid);

      if (res.growthLogs && res.growthLogs.length > 0) {
        box.appendChild(D.el('div', 'divider-line'));
        box.appendChild(D.el('div', 'rpg-sub', '仲間の成長'));
        for (let i = 0; i < res.growthLogs.length; i++) {
          const gl = res.growthLogs[i];
          const txt = gl.name + (gl.lvUp > 0 ? ' Lv.' + gl.lv + '(+' + gl.lvUp + ') ' : ' ') + gl.gains.join(' ');
          box.appendChild(D.el('div', 'skill-box', txt));
        }
      }

      if (res.drops.length > 0 || res.autoSoldCount > 0) {
        box.appendChild(D.el('div', 'divider-line'));
        box.appendChild(D.el('div', 'rpg-sub', '獲得装備'));
        for (let i = 0; i < res.drops.length; i++) {
          const dr = res.drops[i];
          const drRow = D.el('div', 'row-inline');
          drRow.appendChild(D.rarityBadge(dr.rarity));
          drRow.appendChild(D.el('span', '', dr.name));
          box.appendChild(drRow);
        }
        if (res.autoSoldCount > 0) {
          box.appendChild(D.el('div', 'rpg-sub', '自動売却：' + res.autoSoldCount + '個（金貨 +' + res.autoSoldGold + '）'));
        }
      }
    } else {
      box.appendChild(D.el('div', 'rpg-sub', '仲間の装備強化・編成シナジー・属性相性を見直して再挑戦しよう。'));
    }

    // Distinct single-purpose Result actions (NO duplicate Sortie-menu button alongside bottom nav!)
    box.appendChild(D.el('div', 'divider-line'));
    const btnRow = D.el('div', 'row-inline');
    const nextMain = res.victory ? getNextMainReq(enc) : null;
    if (nextMain) {
      btnRow.appendChild(D.btn('次のステージ ' + nextMain.area + '-' + nextMain.stage + ' へ', 'is-primary', function () {
        launch(nextMain);
        G.UI.renderCurrent();
      }, 'ico_battle'));
    }
    if (enc && enc.req) {
      btnRow.appendChild(D.btn('もう一度出撃', nextMain ? '' : 'is-primary', function () {
        launch(enc.req);
        G.UI.renderCurrent();
      }, 'ico_repeat'));
    }
    box.appendChild(btnRow);
    body.appendChild(box);
  }

  function render(body) {
    if (lastResult) {
      renderResult(body);
      return;
    }
    G.TopStage.renderBattleHud();
    renderLiveDom();
  }

  G.ScreenBattle = { launch, render, isShowingResult };
})(window.G = window.G || {});
