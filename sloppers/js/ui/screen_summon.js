(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  let lastPulls = [];
  let lastSyncedSig = '';

  function doPull(count) {
    const res = G.Summon.pull(count);
    if (!res.ok) {
      D.toast(res.msg);
      return;
    }
    lastPulls = res.results;
    lastSyncedSig = '';
    G.Renderer.setMode('summon', { summonResults: lastPulls, restartSummon: true });
    G.UI.renderCurrent();
  }

  // Called by Loop during highFps on Summon screen to keep top banner & reveal cards synced live!
  function onAnimTick() {
    if (!G.UI || G.UI.getCurrentScreen() !== 'summon') return;
    const st = G.Renderer.getSummonState();
    const sig = st.phase + '|' + st.revealIdx + '|' + (st.done ? 1 : 0);
    if (sig === lastSyncedSig) return;
    lastSyncedSig = sig;
    G.TopStage.renderSummonBanner(lastPulls);
    if (st.done) {
      G.Gestures.preserveScroll(function () { G.UI.renderCurrent(); });
    }
  }

  function render(body, pinned) {
    const st = G.State.get();
    const ownedCount = Object.keys(st.ownedChars).length;
    const smState = G.Renderer.getSummonState();
    const pin = pinned || body;

    if (!smState.active && lastPulls.length > 0) {
      G.Renderer.setMode('summon', { summonResults: lastPulls, restartSummon: false });
    } else if (!smState.active) {
      G.Renderer.setMode('summon', { summonResults: [] });
    }
    G.TopStage.renderSummonBanner(lastPulls);

    const box = D.el('div', 'rpg-box anim-pop-in');
    const head = D.el('div', 'row-between box-head-gap');
    head.appendChild(D.el('div', 'rpg-title', '召喚の門（加入 ' + ownedCount + '/30）'));
    head.appendChild(D.tagChip('星結晶 ' + st.gems, 'ico_gem', true));
    box.appendChild(head);
    box.appendChild(D.el('div', 'rpg-sub', 'MR 3% / LR 6% / UR 11% / SSR 18% / SR 24% / R 20% / N 18%'));
    box.appendChild(D.el('div', 'rpg-sub', '重複加入は覚醒結晶＋強化精鉱へ自動変換'));

    const actRow = D.el('div', 'row-inline');
    if (smState.active && !smState.done) {
      actRow.appendChild(D.btn('演出をスキップして全結果表示', 'is-primary', function () {
        G.Audio.playSe('tap');
        G.Renderer.skipSummonSequence();
        lastSyncedSig = '';
        G.UI.renderCurrent();
      }));
    } else {
      actRow.appendChild(D.btn('1回召喚 (' + G.Summon.COST_1 + ')', '', function () { doPull(1); }, 'ico_summon'));
      actRow.appendChild(D.btn('10連召喚 (' + G.Summon.COST_10 + '・SR以上確定)', 'is-primary', function () { doPull(10); }, 'ico_gem'));
    }
    box.appendChild(D.el('div', 'divider-line'));
    box.appendChild(actRow);
    pin.appendChild(box);

    if (lastPulls.length > 0 && (!smState.active || smState.done)) {
      const resBox = D.el('div', 'rpg-box anim-pop-in');
      resBox.appendChild(D.el('div', 'rpg-title', '召喚結果（タップで詳細プレビュー）'));
      const grid = D.el('div', 'summon-grid');
      for (let i = 0; i < lastPulls.length; i++) {
        const p = lastPulls[i];
        const card = D.el('button', 'item-card compact-card');
        card.type = 'button';
        const r1 = D.el('div', 'row-between');
        const l1 = D.el('div', 'row-inline');
        l1.appendChild(D.rarityBadge(p.def.rarity));
        l1.appendChild(D.icon(C.ELEMENT_MAP[p.def.element].icon, 'px-icon-sm'));
        l1.appendChild(D.el('span', '', p.def.name));
        r1.appendChild(l1);
        r1.appendChild(D.tagChip(p.isNew ? 'NEW' : '結+' + p.shards, null, p.isNew));
        card.appendChild(r1);
        card.appendChild(D.el('div', 'rpg-sub', C.RACE_MAP[p.def.race].name + '／' + C.CLASS_MAP[p.def.cls].name));
        (function (cid) {
          card.addEventListener('click', function () {
            G.Audio.playSe('tap');
            G.TopStage.renderCharPreview(cid);
          });
        })(p.charId);
        grid.appendChild(card);
      }
      resBox.appendChild(grid);
      body.appendChild(resBox);
    }
  }

  G.ScreenSummon = { render, onAnimTick };
})(window.G = window.G || {});
