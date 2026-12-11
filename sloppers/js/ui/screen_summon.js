(function (G) {
  'use strict';

  const D = G.Dom;
  const C = G.CONST;

  let lastPulls = [];

  function doPull(count) {
    const res = G.Summon.pull(count);
    if (!res.ok) {
      D.toast(res.msg);
      return;
    }
    lastPulls = res.results;
    G.UI.renderCurrent();
  }

  function render(body) {
    const st = G.State.get();
    const ownedCount = Object.keys(st.ownedChars).length;
    G.TopStage.renderSummonBanner(lastPulls);

    const box = D.el('div', 'rpg-box');
    const head = D.el('div', 'row-between');
    head.appendChild(D.el('div', 'rpg-title', '星界の召喚ゲート（加入 ' + ownedCount + '/30）'));
    head.appendChild(D.tagChip('星結晶 ' + st.gems, 'ico_gem', true));
    box.appendChild(head);
    box.appendChild(D.el('div', 'rpg-sub', '提供割合：MR 3% / LR 6% / UR 11% / SSR 18% / SR 24% / R 20% / N 18%'));
    box.appendChild(D.el('div', 'rpg-sub', '重複した仲間は覚醒結晶＋強化精鉱へ自動変換されます。'));

    const actRow = D.el('div', 'row-inline');
    actRow.appendChild(D.btn('1回召喚 (' + G.Summon.COST_1 + ')', '', function () { doPull(1); }, 'ico_summon'));
    actRow.appendChild(D.btn('10連召喚 (' + G.Summon.COST_10 + '・SR以上確定)', 'is-primary', function () { doPull(10); }, 'ico_gem'));
    box.appendChild(D.el('div', 'divider-line'));
    box.appendChild(actRow);
    body.appendChild(box);

    if (lastPulls.length > 0) {
      const resBox = D.el('div', 'rpg-box');
      resBox.appendChild(D.el('div', 'rpg-title', '召喚結果（タップで詳細プレビュー）'));
      const grid = D.el('div', 'summon-grid');
      for (let i = 0; i < lastPulls.length; i++) {
        const p = lastPulls[i];
        const card = D.el('button', 'item-card');
        card.type = 'button';
        const r1 = D.el('div', 'row-between');
        const l1 = D.el('div', 'row-inline');
        l1.appendChild(D.rarityBadge(p.def.rarity));
        l1.appendChild(D.icon(C.ELEMENT_MAP[p.def.element].icon, 'px-icon-sm'));
        r1.appendChild(l1);
        r1.appendChild(D.tagChip(p.isNew ? 'NEW' : '結晶+' + p.shards, null, p.isNew));
        card.appendChild(r1);
        card.appendChild(D.el('div', '', p.def.name));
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

  G.ScreenSummon = { render };
})(window.G = window.G || {});
