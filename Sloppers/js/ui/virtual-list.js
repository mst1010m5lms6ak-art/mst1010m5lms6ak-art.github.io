window.Sloppers.define("ui/virtual-list", function (get) {
  "use strict";

  const dom = get("ui/dom-helpers");

  // 50件超リストのDOM肥大・発熱を防止する軽量ページング／バッチ描画ヘルパー
  function renderChunkedList(container, items, renderItemFn, stateObj, pageSize) {
    const size = pageSize || 30;
    const total = items.length;
    const maxPage = Math.max(0, Math.ceil(total / size) - 1);
    if (stateObj.page > maxPage) stateObj.page = maxPage;
    if (stateObj.page < 0) stateObj.page = 0;

    const start = stateObj.page * size;
    const end = Math.min(total, start + size);

    const frag = document.createDocumentFragment();
    if (total === 0) {
      frag.appendChild(dom.el("div", "panel row-meta", "該当する項目がありません"));
      container.appendChild(frag);
      return;
    }

    for (let i = start; i < end; i++) {
      frag.appendChild(renderItemFn(items[i], i));
    }

    if (total > size) {
      const pager = dom.el("div", "row-line panel-tight");
      const prevBtn = dom.btn("前ページ", "btn btn-compact", function () {
        if (stateObj.page > 0) {
          stateObj.page--;
          if (typeof stateObj.onPageChange === "function") stateObj.onPageChange();
        }
      }, { disabled: stateObj.page <= 0 });
      const info = dom.el("span", "row-meta tnum", (start + 1) + "〜" + end + " / 全" + total + "件");
      const nextBtn = dom.btn("次ページ", "btn btn-compact", function () {
        if (stateObj.page < maxPage) {
          stateObj.page++;
          if (typeof stateObj.onPageChange === "function") stateObj.onPageChange();
        }
      }, { disabled: stateObj.page >= maxPage });
      pager.append(prevBtn, info, nextBtn);
      frag.appendChild(pager);
    }

    container.appendChild(frag);
  }

  return {
    renderChunkedList: renderChunkedList
  };
});
