(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  let lastResult = null;
  let lastEncounter = null;
  let lastRepeatCount = 1;

  // Cached DOM node references for zero-rebuild 60fps silky-smooth gauge updates!
  let liveStructKey = '';
  let tileRefs = Object.create(null);

  function isShowingResult() {
    return !!lastResult;
  }

  function launch(req) {
    lastResult = null;
    lastEncounter = null;
    liveStructKey = '';
    tileRefs = Object.create(null);
    G.Battle.start(req, {
      onUpdate: function () {
        if (G.UI.getCurrentScreen() === 'battle' && !lastResult) {
          G.TopStage.renderBattleHud();
          renderLiveDom(false);
        }
      },
      onEnd: function (res, enc, repCount) {
        lastResult = res;
        lastEncounter = enc;
        lastRepeatCount = repCount;
        liveStructKey = '';
        tileRefs = Object.create(null);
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

    let hpLabelEl = null;
    if (compact) {
      const topRow = D.el('div', 'row-between');
      if (elDef) topRow.appendChild(D.icon(elDef.icon, 'px-icon-sm'));
      hpLabelEl = D.el('span', 'rpg-sub', hpText);
      topRow.appendChild(hpLabelEl);
      tile.appendChild(topRow);
      tile.appendChild(D.el('div', 'unit-name-one', u.name));
    } else {
      const head = D.el('div', 'row-between');
      const nameGroup = D.el('span', 'row-inline');
      if (elDef) nameGroup.appendChild(D.icon(elDef.icon, 'px-icon-sm'));
      nameGroup.appendChild(D.el('span', '', u.name));
      head.appendChild(nameGroup);
      hpLabelEl = D.el('span', isBroken ? 'tag-chip is-hi' : 'rpg-sub', !u.alive ? '戦闘不能' : hpText);
      head.appendChild(hpLabelEl);
      tile.appendChild(head);
    }

    // HP bar with smooth trailing delay damage bar
    const hpWrap = D.el('div', 'mini-bar-wrap');
    const hpDelay = D.el('div', 'mini-bar-delay');
    const hpFill = D.el('div', 'mini-bar-fill ' + (u.side === 'ally' ? 'hp-ally' : 'hp-enemy'));
    hpDelay.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.delayHp / Math.max(1, u.maxHp))).toFixed(4) + ')';
    hpFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.dispHp / Math.max(1, u.maxHp))).toFixed(4) + ')';
    hpWrap.appendChild(hpDelay);
    hpWrap.appendChild(hpFill);
    tile.appendChild(hpWrap);

    // ATB bar (silky 60fps, keeps charging even during attack animations!)
    const atbWrap = D.el('div', 'mini-bar-wrap');
    const atbFill = D.el('div', 'mini-bar-fill atb' + (u.atb >= 100 && u.alive ? ' is-full' : ''));
    atbFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.atb / 100)).toFixed(4) + ')';
    atbWrap.appendChild(atbFill);
    tile.appendChild(atbWrap);

    const bpPips = [];
    let brkFill = null;
    if (u.side === 'ally') {
      const bpRow = D.el('div', 'bp-row');
      for (let i = 0; i < C.MAX_BP; i++) {
        const pip = D.el('span', 'bp-pip' + (i < u.bp ? ' is-on' : ''));
        bpPips.push(pip);
        bpRow.appendChild(pip);
      }
      tile.appendChild(bpRow);
    } else if (u.breakMax > 0) {
      const brkWrap = D.el('div', 'mini-bar-wrap');
      brkFill = D.el('div', 'mini-bar-fill brk');
      brkFill.style.transform = 'scaleX(' + Math.max(0, Math.min(1, u.dispBreak / u.breakMax)).toFixed(4) + ')';
      brkWrap.appendChild(brkFill);
      tile.appendChild(brkWrap);
    }

    const stRow = D.el('div', 'status-icons-row');
    const sKeys = Object.keys(u.statuses);
    let stSig = '';
    for (let i = 0; i < sKeys.length; i++) {
      if (u.statuses[sKeys[i]] > 0) {
        stSig += sKeys[i] + ',';
        const sDef = C.STATUS_DEFS[sKeys[i]];
        if (sDef) stRow.appendChild(D.icon(sDef.icon, 'px-icon-sm'));
      }
    }
    tile.appendChild(stRow);

    tileRefs[u.uid] = {
      tile: tile,
      hpLabel: hpLabelEl,
      hpDelay: hpDelay,
      hpFill: hpFill,
      atbFill: atbFill,
      brkFill: brkFill,
      bpPips: bpPips,
      stRow: stRow,
      stSig: stSig,
      compact: compact
    };
    return tile;
  }

  function computeStructKey(b) {
    const st = G.State.get();
    const ids = b.allies.map(function (u) { return u.uid; }).join(',') + '|' + b.enemies.map(function (u) { return u.uid; }).join(',');
    return b.waveIdx + '|' + (b.autoRepeatActive ? 1 : 0) + '|' + (st.sortiePrefs.autoRepeat ? 1 : 0) + '|' + ids;
  }

  function syncUnitTile(u, actingUid) {
    const ref = tileRefs[u.uid];
    if (!ref) return;
    const isActing = actingUid === u.uid;
    const isBroken = u.side === 'enemy' && u.broken > 0;

    ref.tile.classList.toggle('is-acting', isActing);
    ref.tile.classList.toggle('is-broken', isBroken);
    ref.tile.classList.toggle('is-ko', !u.alive);

    const hpText = !u.alive ? (ref.compact ? '不能' : '戦闘不能') : (isBroken ? 'BREAK!' : String(Math.max(0, Math.round(u.hp))));
    if (ref.hpLabel && ref.hpLabel.textContent !== hpText) {
      ref.hpLabel.textContent = hpText;
    }

    const hpRatio = Math.max(0, Math.min(1, u.dispHp / Math.max(1, u.maxHp)));
    const delayRatio = Math.max(hpRatio, Math.min(1, u.delayHp / Math.max(1, u.maxHp)));
    const atbRatio = u.alive ? Math.max(0, Math.min(1, u.atb / 100)) : 0;

    ref.hpFill.style.transform = 'scaleX(' + hpRatio.toFixed(4) + ')';
    ref.hpDelay.style.transform = 'scaleX(' + delayRatio.toFixed(4) + ')';
    ref.atbFill.style.transform = 'scaleX(' + atbRatio.toFixed(4) + ')';
    ref.atbFill.classList.toggle('is-full', u.alive && u.atb >= 100);

    if (ref.brkFill && u.breakMax > 0) {
      const brkRatio = Math.max(0, Math.min(1, u.dispBreak / u.breakMax));
      ref.brkFill.style.transform = 'scaleX(' + brkRatio.toFixed(4) + ')';
    }
    if (ref.bpPips.length > 0) {
      for (let i = 0; i < ref.bpPips.length; i++) {
        ref.bpPips[i].classList.toggle('is-on', i < u.bp);
      }
    }

    const sKeys = Object.keys(u.statuses);
    let sig = '';
    for (let i = 0; i < sKeys.length; i++) {
      if (u.statuses[sKeys[i]] > 0) sig += sKeys[i] + ',';
    }
    if (sig !== ref.stSig) {
      ref.stSig = sig;
      D.clear(ref.stRow);
      for (let i = 0; i < sKeys.length; i++) {
        if (u.statuses[sKeys[i]] > 0) {
          const sDef = C.STATUS_DEFS[sKeys[i]];
          if (sDef) ref.stRow.appendChild(D.icon(sDef.icon, 'px-icon-sm'));
        }
      }
    }
  }

  // Called every rAF frame during battle -> silky 60fps gauges with ZERO DOM rebuilds!
  function syncGaugesFrame() {
    if (lastResult || !G.UI || G.UI.getCurrentScreen() !== 'battle') return;
    const b = G.Battle && G.Battle.getView();
    if (!b) return;
    for (let i = 0; i < b.allies.length; i++) syncUnitTile(b.allies[i], b.actingUid);
    for (let i = 0; i < b.enemies.length; i++) syncUnitTile(b.enemies[i], b.actingUid);
  }

  function renderLiveDom(forceRebuild) {
    const body = document.getElementById('screen-body');
    const b = G.Battle.getView();
    if (!body || !b || lastResult) return;

    const nextKey = computeStructKey(b);
    if (!forceRebuild && nextKey === liveStructKey && body.childNodes.length > 0) {
      syncGaugesFrame();
      return;
    }

    liveStructKey = nextKey;
    tileRefs = Object.create(null);
    D.clear(body);

    const ctrl = D.el('div', 'row-between battle-ctrl-row');
    const leftCtrl = D.el('div', 'row-inline');
    const st = G.State.get();

    if (b.autoRepeatActive) {
      leftCtrl.appendChild(D.btn('周回ON→OFFで結果へ', 'is-sm is-active', function () {
        G.Battle.setAutoRepeat(false);
        if (!lastResult) {
          D.toast('この戦闘が終わるとリザルト画面へ移ります');
          renderLiveDom(true);
        }
      }, 'ico_repeat'));
    } else if (st.sortiePrefs.autoRepeat) {
      leftCtrl.appendChild(D.tagChip('終了後リザルトへ', null, true));
    } else {
      leftCtrl.appendChild(D.tagChip('フルオート進行中', null, true));
    }
    ctrl.appendChild(leftCtrl);

    ctrl.appendChild(D.btn('撤退', 'is-sm is-danger', function () {
      G.Audio.playSe('cancel');
      G.Battle.stopToMenu();
      G.UI.go('sortie');
    }));
    body.appendChild(ctrl);
    body.appendChild(D.el('div', 'divider-line'));

    // Ally Strip (4-char 2x2 or 8-char 4x2 — ZERO log below, fits cleanly with ZERO scroll!)
    const isWb = b.allies.length > 4;
    const allyGrid = D.el('div', isWb ? 'battle-strip-8' : 'battle-strip-4');
    for (let i = 0; i < b.allies.length; i++) {
      allyGrid.appendChild(buildUnitMini(b.allies[i], b.actingUid === b.allies[i].uid, isWb));
    }
    body.appendChild(allyGrid);

    // Enemy Strip (Full-width for Boss / Raid / WB, 2-col grid for multi-enemy)
    const enGrid = D.el('div', b.enemies.length === 1 ? 'battle-strip-1' : 'battle-strip-4');
    for (let i = 0; i < b.enemies.length; i++) {
      enGrid.appendChild(buildUnitMini(b.enemies[i], b.actingUid === b.enemies[i].uid, false));
    }
    body.appendChild(enGrid);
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

    const box = D.el('div', 'rpg-box anim-pop-in');
    const head = D.el('div', 'row-between');
    head.appendChild(D.el('div', 'rpg-title', res.victory ? '戦闘勝利！リザルト' : '敗北…リザルト'));
    if (lastRepeatCount > 1) head.appendChild(D.tagChip(lastRepeatCount + '周回完了', 'ico_repeat', true));
    box.appendChild(head);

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
      } else {
        box.appendChild(D.el('div', 'rpg-sub', '今回の能力上昇はなし（より上位の領域で成長上限が上がる）'));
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
    renderLiveDom(true);
  }

  G.ScreenBattle = { launch, render, isShowingResult, syncGaugesFrame };
})(window.G = window.G || {});
