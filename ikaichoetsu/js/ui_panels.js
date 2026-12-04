/* 異界超越 — 下 50% 全操作完結コンソール v2
   ※ text-overflow: ellipsis 完全ゼロ / 選択時の最上部戻りゼロ / 極細4pxスライド式スクロールバー
   ※ lore（紹介文）はこのファイルで一切参照しない！ */
'use strict';

window.IC = window.IC || {};

window.IC.UIPanels = (function () {
  let hdrEl, bodyEl, navEl, modalEl, toastEl;
  let liveListEl = null;

  const ui = {
    screen: 'title',
    tab: 'sortie',
    sortieMode: 'story',
    storyArea: 1,
    selStageId: 'st_1_1',
    selArenaId: 'ar_1',
    selTowerId: 'tw_1',
    selRaidId: 'rd_1_easy',
    selTotalId: 'ta_1',
    partyNine: false,
    partySub: 'grid',
    selCell: null,
    focusCharId: 'c_renato',
    charFilter: { elem: 'all', race: 'all', cls: 'all', dmg: 'all', tgt: 'all', cc: 'all', aff: 'all', fav: false },
    equipCharId: 'c_renato',
    equipSelUid: null,
    equipFilter: { slot: 'all', quality: 'all', setId: 'all', onlyFree: false, fav: false },
    baseSub: 'shop',
    shopCat: 'char',
    exCur: 'arena',
    basePreview: null,
    expedPickStage: null,
    expedPickMems: [],
    recordSub: 'codex',
    codexCat: 'char',
    codexSelId: 'c_akane',
    codexFilter: { elem: 'all', race: 'all', cls: 'all', slot: 'all', aff: 'all', ownedOnly: false },
    helpSecId: 'basic',
    bulkSell: { maxQuality: 1, slot: 'all', setId: 'all', onlyDup: false, keepUnique: true },
    battleSub: 'units', // 'units' | 'log'
    battleInspectUid: null
  };

  function init(refs) {
    hdrEl = refs.header;
    bodyEl = refs.body;
    navEl = refs.nav;
    modalEl = refs.modal;
    toastEl = refs.toast;
  }

  function tap(fn) {
    return function (ev) {
      window.IC.Audio.unlock();
      window.IC.Audio.playSe('tap');
      fn(ev);
    };
  }

  function clearToasts() {
    if (toastEl) window.IC.Security.clearEl(toastEl);
  }

  function showToast(text, isKiwami) {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    // 同一文言の重複表示を抑止（最新のみ残す）
    Array.from(toastEl.children).forEach((ch) => {
      if (ch.textContent === text) toastEl.removeChild(ch);
    });
    const msg = S.el('div', { class: 'toast-msg' + (isKiwami ? ' is-kiwami' : '') }, [
      isKiwami ? A.icon('ut_crown', 14) : A.icon('ut_info', 13),
      S.el('span', { text })
    ]);
    toastEl.appendChild(msg);
    while (toastEl.children.length > 2) toastEl.removeChild(toastEl.firstChild);
    window.setTimeout(function () {
      if (msg.parentNode === toastEl) toastEl.removeChild(msg);
    }, isKiwami ? 3200 : 1850);
  }

  function openModal(title, buildBody, buildFooter, extraClass) {
    const S = window.IC.Security;
    S.clearEl(modalEl);
    const inLiveBattle = ui.screen === 'battle' && window.IC.App && window.IC.App.getBattleSession() && !window.IC.App.getBattleSession().finished;
    if (inLiveBattle && window.IC.Renderer && window.IC.Renderer.setPaused) {
      window.IC.Renderer.setPaused(true);
    }
    const frame = S.el('div', { class: 'ui-frame-modal' + (extraClass ? ' ' + extraClass : '') });
    frame.appendChild(S.el('div', { class: 'modal-hdr' }, [
      S.el('span', { class: 'hdr-title', text: title + (inLiveBattle ? '（一時停止中）' : '') }),
      S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '閉じる', onclick: tap(closeModal) })
    ]));
    const sc = window.IC.Scroll.create('modal_' + title, function (vp) { buildBody(vp); });
    frame.appendChild(sc.wrap);
    if (buildFooter) {
      const ftr = S.el('div', { class: 'modal-ftr' });
      buildFooter(ftr);
      frame.appendChild(ftr);
    }
    modalEl.appendChild(frame);
    modalEl.hidden = false;
  }

  function closeModal() {
    window.IC.Security.clearEl(modalEl);
    modalEl.hidden = true;
    if (window.IC.Renderer && window.IC.Renderer.setPaused) {
      window.IC.Renderer.setPaused(false);
    }
  }

  // 仲間加入のお祝いモーダル（下50%内・拡大アニメ立ち絵付き・全画面フラッシュなし）
  function showJoinCelebration(charId) {
    const ch = window.IC.Characters.get(charId);
    if (!ch) return;
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const elD = C.ELEM_MAP.get(ch.elem), rcD = C.RACE_MAP.get(ch.race), clD = C.CLASS_MAP.get(ch.cls), mdD = C.MODE_MAP.get(ch.affinity);
    window.IC.Audio.playSe('kiwami');
    openModal('新たな仲間が加入！', function (vp) {
      vp.appendChild(S.el('div', { class: 'list-stack', style: { gap: '7px', padding: '4px 2px' } }, [
        S.el('div', { class: 'ui-card-kiwami', style: { display: 'flex', alignItems: 'center', gap: '10px', padding: '6px 8px' } }, [
          S.el('div', { class: 'ui-slot-kiwami portrait-pedestal', style: { width: '74px', minHeight: '74px', flex: '0 0 74px' } }, [
            window.IC.UIStage.makeAnimPortrait('char', ch.id, 62)
          ]),
          S.el('div', { style: { flex: '1 1 auto', display: 'flex', flexDirection: 'column', gap: '3px' } }, [
            S.el('div', { style: { fontSize: '16px', fontWeight: '800', color: '#fff8d4', fontFamily: 'var(--font-display)' }, text: ch.name + '（' + ch.kana + '）' }),
            S.el('div', { class: 'chip-wrap' }, [
              S.el('span', { class: 'tag-pill', style: { color: elD.color, borderColor: elD.color } }, [A.icon(elD.icon, 11), elD.name]),
              S.el('span', { class: 'tag-pill' }, [A.icon(rcD.icon, 11), rcD.name]),
              S.el('span', { class: 'tag-pill' }, [A.icon(clD.icon, 11), clD.name]),
              S.el('span', { class: 'tag-pill', style: { color: mdD.color, borderColor: mdD.color } }, [mdD.name + '特攻'])
            ]),
            S.el('div', { style: { fontSize: '10.5px', color: '#f5dc82' }, text: '特性「' + ch.ability.name + '」' })
          ])
        ]),
        S.el('div', { class: 'ui-card', style: { padding: '5px 8px', fontSize: '11px', lineHeight: '1.5' } }, [
          S.el('div', { text: ch.ability.desc, style: { color: '#efe6d4', marginBottom: '3px' } }),
          ...ch.skills.map((sk, i) => S.el('div', { class: 'num', style: { color: i === 2 ? '#f5dc82' : '#d8ceb8', fontSize: '10.5px' },
            text: 'S' + (i + 1) + ' ' + sk.name + '（' + Math.round((sk.kind === 'shield' ? (sk.shieldMult || sk.mult) : sk.mult) * 100) + '%）' }))
        ])
      ]));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '歓迎する', onclick: tap(closeModal) }));
    });
  }

  function render() {
    window.IC.Scroll.snapshotVisible();
    liveListEl = null;

    if (ui.screen === 'title') { renderTitle(); return; }
    if (ui.screen === 'battle') { renderBattleControls(); return; }

    navEl.hidden = false;
    renderHeader();
    renderNav();
    window.IC.Security.clearEl(bodyEl);
    if (ui.tab === 'sortie') renderSortie();
    else if (ui.tab === 'party') renderParty();
    else if (ui.tab === 'equip') renderEquip();
    else if (ui.tab === 'base') renderBase();
    else if (ui.tab === 'record') renderRecord();
  }

  // ===========================================================================
  // タイトル画面
  // ===========================================================================
  function renderTitle() {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    window.IC.UIStage.clearOverlay();
    window.IC.Renderer.setMode('title');
    window.IC.Audio.setBgm('title');

    S.clearEl(hdrEl);
    hdrEl.appendChild(S.el('span', { class: 'hdr-title' }, [A.icon('nv_sortie', 15), '異界超越']));
    const au = window.IC.Audio.getState();
    hdrEl.appendChild(S.el('button', {
      type: 'button', class: 'ui-chip', 'aria-label': '消音切替',
      onclick: tap(function () {
        const st = window.IC.State.get();
        st.settings.muted = !st.settings.muted;
        window.IC.Audio.configure({ muted: st.settings.muted });
        window.IC.State.saveNow();
        renderTitle();
      })
    }, [A.icon(au.muted ? 'ut_sound_off' : 'ut_sound_on', 14), au.muted ? '消音' : '音声ON']));

    navEl.hidden = true;
    S.clearEl(bodyEl);

    const hasSave = window.IC.Storage.hasAnySave();
    bodyEl.appendChild(S.el('div', { class: 'title-ctrl' }, [
      S.el('div', { style: { textAlign: 'center', color: '#d8ceb8', fontSize: '12px', lineHeight: '1.65' }, text: '八つの異界が交差する境目へ。\n仲間・陣形・装備を組み上げ、強敵を超えよ。' }),
      S.el('div', { class: 'title-actions' }, [
        hasSave ? S.el('button', {
          type: 'button', class: 'btn-pri',
          onclick: tap(function () { enterGame(false); })
        }, [A.icon('md_story', 16), '続きから旅を続ける']) : null,
        S.el('button', {
          type: 'button', class: hasSave ? 'btn-sec' : 'btn-pri',
          onclick: tap(function () {
            if (!hasSave) { enterGame(true); return; }
            openModal('初めから始める確認', function (vp) {
              vp.appendChild(S.el('div', { style: { fontSize: '12.5px', lineHeight: '1.6', padding: '8px 4px' }, text: '現在の旅の記録を消去し、最初から新しく始めます。よろしいですか？' }));
            }, function (ftr) {
              ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec', text: 'いいえ', onclick: tap(closeModal) }));
              ftr.appendChild(S.el('button', { type: 'button', class: 'btn-dng', text: '新しく始める', onclick: tap(function () {
                window.IC.State.resetNewGame(); closeModal(); enterGame(true);
              }) }));
            });
          })
        }, [A.icon('ut_star', 15), hasSave ? '初めから新しく始める' : '旅を始める']),
        S.el('button', {
          type: 'button', class: 'btn-sec btn-compact',
          onclick: tap(function () {
            ui.screen = 'main'; ui.tab = 'record'; ui.recordSub = 'help';
            window.IC.Audio.setBgm('base'); render();
          })
        }, [A.icon('ut_info', 14), '戦術指南（ヘルプ）'])
      ])
    ]));
  }

  function enterGame(isNew) {
    const d = window.IC.State.get();
    clearToasts();
    ui.screen = 'main';
    ui.tab = 'sortie';
    window.IC.Audio.setBgm('base');
    window.IC.State.saveNow();
    render();
    if (!d.introSeen || isNew) {
      d.introSeen = true;
      window.IC.State.saveNow();
      const S = window.IC.Security;
      openModal('異界超越へようこそ', function (vp) {
        vp.appendChild(S.el('div', { class: 'list-stack', style: { fontSize: '12px', lineHeight: '1.6', padding: '4px' } }, [
          S.el('p', { style: { margin: 0 }, text: '・戦いはすべて自動で進行します。事前の「編成」「陣形」「装備（武器・防具・装飾）」と属性相性が勝利の鍵です。' }),
          S.el('p', { style: { margin: 0 }, text: '・通常エリア／闘技場／超越の尖塔（全30階）／巨獣レイド／総力戦（9人編成）は最初からすべて挑戦でき、推奨戦力も一目で分かります。' }),
          S.el('p', { style: { margin: 0 }, text: '・35名の仲間は討伐報酬・ショップ・交換所で全員が確実に仲間になります。' }),
          S.el('p', { style: { margin: 0, color: '#fff3b8' }, text: '・最高品質「★極」装備は金白の特別枠と王冠印が目印です。' })
        ]));
      }, function (ftr) {
        ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '出撃準備へ', onclick: tap(closeModal) }));
      });
    }
  }

  // ===========================================================================
  // 共通ヘッダー & 下部5大ナビ
  // ===========================================================================
  function renderHeader() {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const d = window.IC.State.get();
    S.clearEl(hdrEl);

    const titles = { sortie: '出撃', party: '編成', equip: '装備', base: '拠点', record: '記録' };
    const ico = { sortie: 'nv_sortie', party: 'nv_party', equip: 'nv_equip', base: 'nv_base', record: 'nv_record' };
    hdrEl.appendChild(S.el('span', { class: 'hdr-title' }, [A.icon(ico[ui.tab], 15), titles[ui.tab]]));

    hdrEl.appendChild(S.el('div', { class: 'hdr-currencies' }, [
      S.el('span', { class: 'cur-item', style: { color: '#f5cc58' } }, [A.icon('cu_gold', 13), '金貨 ' + d.cur.gold]),
      S.el('span', { class: 'cur-item', style: { color: '#b8c7de' } }, [A.icon('cu_iron', 13), '古鉄 ' + d.cur.iron]),
      ui.tab === 'equip' ? S.el('span', { class: 'cur-item', style: { color: '#c2b8a3' }, text: d.bag.length + '/' + window.IC.Const.MAX_EQUIP_BAG }) : null,
      S.el('button', {
        type: 'button', class: 'ui-chip', 'aria-label': '消音切替',
        onclick: tap(function () {
          d.settings.muted = !d.settings.muted;
          window.IC.Audio.configure({ muted: d.settings.muted });
          window.IC.State.saveNow();
          renderHeader();
        })
      }, [A.icon(d.settings.muted ? 'ut_sound_off' : 'ut_sound_on', 13)])
    ]));
  }

  function renderNav() {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const badges = window.IC.State.hasClaimableBadges();
    S.clearEl(navEl);
    [
      { id: 'sortie', label: '出撃', icon: 'nv_sortie', dot: badges.totalReady },
      { id: 'party',  label: '編成', icon: 'nv_party',  dot: false },
      { id: 'equip',  label: '装備', icon: 'nv_equip',  dot: false },
      { id: 'base',   label: '拠点', icon: 'nv_base',   dot: badges.expedReady },
      { id: 'record', label: '記録', icon: 'nv_record', dot: badges.codexReady }
    ].forEach((it) => {
      navEl.appendChild(S.el('button', {
        type: 'button',
        class: 'ui-nav-btn' + (ui.tab === it.id ? ' is-active' : ''),
        onclick: tap(function () {
          closeModal(); clearToasts(); ui.tab = it.id; render();
        })
      }, [
        A.icon(it.icon, 16),
        S.el('span', { text: it.label }),
        it.dot ? S.el('span', { class: 'nav-dot', 'aria-hidden': 'true' }) : null
      ]));
    });
  }

  // ===========================================================================
  // 1. 出撃（推奨戦力表示・コンパクト4×2エリア切替・クリア済み初回表示解消）
  // ===========================================================================
  function getSelectedStageObj() {
    const Sd = window.IC.Stages;
    if (ui.sortieMode === 'story') return Sd.STORY_STAGE_MAP.get(ui.selStageId) || Sd.STORY_STAGE_MAP.get('st_1_1');
    if (ui.sortieMode === 'arena') return Sd.ARENA_MATCHES.find((m) => m.id === ui.selArenaId) || Sd.ARENA_MATCHES[0];
    if (ui.sortieMode === 'tower') return Sd.TOWER_FLOORS.find((m) => m.id === ui.selTowerId) || Sd.TOWER_FLOORS[0];
    if (ui.sortieMode === 'raid')  return Sd.RAID_STAGES.find((m) => m.id === ui.selRaidId) || Sd.RAID_STAGES[0];
    if (ui.sortieMode === 'total') return Sd.TOTAL_BOSSES.find((m) => m.id === ui.selTotalId) || Sd.TOTAL_BOSSES[0];
    return null;
  }

  function recBadge(mode, stg, myPower) {
    const S = window.IC.Security;
    const rec = window.IC.Stages.getRecommendedPower(mode, stg);
    const col = myPower >= rec ? '#7ce8ad' : myPower >= rec * 0.8 ? '#f5dc82' : '#eb7a70';
    return S.el('span', { class: 'num', text: '推奨 ' + rec, style: { fontSize: '10px', color: col, fontWeight: '700' } });
  }

  function getNextGoalHint(d, Sd, St) {
    const badges = St.hasClaimableBadges();
    if (badges.codexReady) {
      return { label: '図鑑の達成報酬を受け取れます', cta: '受取へ ▶', action: function () { ui.tab = 'record'; ui.recordSub = 'codex'; render(); } };
    }
    if (badges.totalReady) {
      return { label: '総力戦の到達報酬を受け取れます', cta: '総力戦 ▶', action: function () { ui.sortieMode = 'total'; render(); } };
    }
    if (badges.expedReady) {
      return { label: '遠征隊の成果が届いています', cta: '拠点へ ▶', action: function () { ui.tab = 'base'; ui.baseSub = 'exped'; render(); } };
    }
    for (const ar of Sd.STORY_AREAS) {
      const bossSt = ar.stages[3];
      if (bossSt && bossSt.firstChar && !d.ownedChars.includes(bossSt.firstChar)) {
        const chName = window.IC.Characters.get(bossSt.firstChar)?.name || '';
        const nextSt = ar.stages.find((s) => !d.clearedStory.includes(s.id)) || bossSt;
        return {
          label: bossSt.code + '撃破で「' + chName + '」加入（次: ' + nextSt.code + '）',
          cta: '選択 ▶',
          action: function () { ui.storyArea = ar.area; ui.selStageId = nextSt.id; render(); }
        };
      }
    }
    const nextTw = Sd.TOWER_FLOORS.find((f) => !d.clearedTower.includes(f.id));
    if (nextTw) {
      return { label: '超越の尖塔 ' + nextTw.name + ' を踏破（' + d.clearedTower.length + '/30）', cta: '塔へ ▶', action: function () { ui.sortieMode = 'tower'; ui.selTowerId = nextTw.id; render(); } };
    }
    const kiwCount = new Set(d.bag.filter((b) => b.quality === 4).map((b) => b.defId)).size;
    return { label: '★極装備 収集 ' + kiwCount + ' / ' + window.IC.Equipment.LIST.length + '種', cta: '装備へ ▶', action: function () { ui.tab = 'equip'; render(); } };
  }

  function renderSortie() {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const Sd = window.IC.Stages;
    const St = window.IC.State;
    const d = St.get();

    bodyEl.appendChild(S.el('div', { class: 'tab-bar' }, C.MODES.map((m) => S.el('button', {
      type: 'button', class: 'ui-tab' + (ui.sortieMode === m.id ? ' is-active' : ''),
      onclick: tap(function () { ui.sortieMode = m.id; render(); })
    }, [A.icon(m.icon, 12), m.name]))));

    const selObj = getSelectedStageObj();
    window.IC.UIStage.renderStagePreview(ui.sortieMode, selObj);
    const myPow = St.calcPartyPower(ui.sortieMode === 'total', ui.sortieMode).total;

    if (ui.sortieMode === 'story') {
      // コンパクト 4x2 グリッド（iPhone SE でも縦スペースを圧迫せず一覧3行以上表示！）
      bodyEl.appendChild(S.el('div', { class: 'area-grid' }, Sd.STORY_AREAS.map((ar) => {
        const done = ar.stages.filter((s) => d.clearedStory.includes(s.id)).length;
        return S.el('button', {
          type: 'button',
          class: 'ui-chip' + (ui.storyArea === ar.area ? ' is-active' : ''),
          onclick: tap(function () { ui.storyArea = ar.area; ui.selStageId = ar.stages[0].id; render(); })
        }, [ar.area + '界 ' + done + '/4']);
      })));

      const curArea = Sd.STORY_AREAS.find((a) => a.area === ui.storyArea) || Sd.STORY_AREAS[0];
      const sc = window.IC.Scroll.create('sortie_story_' + curArea.area, function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        const guide = getNextGoalHint(d, Sd, St);
        if (guide) {
          stk.appendChild(S.el('button', {
            type: 'button', class: 'ui-card',
            style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px', padding: '4px 8px', width: '100%', textAlign: 'left', borderColor: '#c8a15a' },
            onclick: tap(guide.action)
          }, [
            S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '4px', fontSize: '10px', color: '#f5dc82', fontWeight: '700' } }, [A.icon('ut_star', 11), '目標: ' + guide.label]),
            S.el('span', { style: { fontSize: '9.5px', color: '#7ce8ad', fontWeight: '700', flex: '0 0 auto' }, text: guide.cta })
          ]));
        }
        stk.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700', padding: '0 2px' }, text: '第' + curArea.area + '界：' + curArea.name }));
        curArea.stages.forEach((st) => {
          const fullSt = Sd.STORY_STAGE_MAP.get(st.id);
          const cleared = d.clearedStory.includes(st.id);
          const needChar = st.firstChar && !d.ownedChars.includes(st.firstChar);
          stk.appendChild(S.el('button', {
            type: 'button',
            class: 'row-btn ' + (ui.selStageId === st.id ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () { ui.selStageId = st.id; render(); })
          }, [
            A.icon(st.isBoss ? 'md_raid' : 'md_story', 17),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                S.el('span', { class: 'row-name', text: st.code + ' ' + st.name }),
                st.isBoss ? S.el('span', { class: 'tag-pill', text: 'BOSS', style: { color: '#eb7a70', borderColor: '#eb7a70' } }) : null,
                cleared ? S.el('span', { class: 'tag-pill', text: '済', style: { color: '#7ce8ad', borderColor: '#7ce8ad' } }) : null
              ]),
              S.el('div', { class: 'row-sub' }, [
                S.el('span', { class: 'num', text: '金貨' + st.gold + ' / 古鉄' + st.iron }),
                needChar ? S.el('span', { text: '加入:' + window.IC.Characters.get(st.firstChar).name, style: { color: '#f5dc82', fontWeight: '700' } }) : null
              ])
            ]),
            S.el('div', { class: 'row-right' }, [recBadge('story', fullSt, myPow)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.sortieMode === 'arena') {
      const sc = window.IC.Scroll.create('sortie_arena', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        Sd.ARENA_MATCHES.forEach((m) => {
          const cleared = d.clearedArena.includes(m.id);
          const needChar = m.firstChar && !d.ownedChars.includes(m.firstChar);
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (ui.selArenaId === m.id ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () { ui.selArenaId = m.id; render(); })
          }, [
            A.icon('md_arena', 17),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                S.el('span', { class: 'row-name', text: '[' + m.rank + '] ' + m.name }),
                cleared ? S.el('span', { class: 'tag-pill', text: '済', style: { color: '#7ce8ad', borderColor: '#7ce8ad' } }) : null,
                needChar ? S.el('span', { class: 'tag-pill', text: '仲間加入', style: { color: '#f5dc82', borderColor: '#f5dc82' } }) : null
              ]),
              S.el('div', { class: 'row-sub' }, [S.el('span', { text: m.rule }), S.el('span', { class: 'num', text: '証' + m.token })])
            ]),
            S.el('div', { class: 'row-right' }, [recBadge('arena', m, myPow)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.sortieMode === 'tower') {
      const sc = window.IC.Scroll.create('sortie_tower', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        Sd.TOWER_FLOORS.forEach((tw) => {
          const cleared = d.clearedTower.includes(tw.id);
          const needChar = tw.firstChar && !d.ownedChars.includes(tw.firstChar);
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (ui.selTowerId === tw.id ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () { ui.selTowerId = tw.id; render(); })
          }, [
            A.icon(tw.isBoss ? 'ut_crown' : 'md_tower', 17),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                S.el('span', { class: 'row-name', text: tw.name }),
                cleared ? S.el('span', { class: 'tag-pill', text: '済', style: { color: '#7ce8ad', borderColor: '#7ce8ad' } }) : null,
                needChar ? S.el('span', { class: 'tag-pill', text: '仲間加入', style: { color: '#f5dc82', borderColor: '#f5dc82' } }) : null
              ]),
              S.el('div', { class: 'row-sub' }, [S.el('span', { text: tw.rule }), S.el('span', { class: 'num', text: '尖塔晶' + tw.token })])
            ]),
            S.el('div', { class: 'row-right' }, [recBadge('tower', tw, myPow)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.sortieMode === 'raid') {
      const sc = window.IC.Scroll.create('sortie_raid', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        Sd.RAID_STAGES.forEach((rd) => {
          const cleared = d.clearedRaid.includes(rd.id);
          const needChar = rd.firstChar && !d.ownedChars.includes(rd.firstChar);
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (ui.selRaidId === rd.id ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () { ui.selRaidId = rd.id; render(); })
          }, [
            A.enemyThumb(rd.bossId, 28, true, 0),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                S.el('span', { class: 'row-name', text: rd.name }),
                cleared ? S.el('span', { class: 'tag-pill', text: '済', style: { color: '#7ce8ad', borderColor: '#7ce8ad' } }) : null,
                needChar ? S.el('span', { class: 'tag-pill', text: '仲間加入', style: { color: '#f5dc82', borderColor: '#f5dc82' } }) : null
              ]),
              S.el('div', { class: 'row-sub' }, [S.el('span', { text: '有効:' + rd.weak }), S.el('span', { class: 'num', text: '討伐印' + rd.token })])
            ]),
            S.el('div', { class: 'row-right' }, [recBadge('raid', rd, myPow)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.sortieMode === 'total') {
      const sumScore = St.getTotalAssaultSum();
      const sc = window.IC.Scroll.create('sortie_total', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        stk.appendChild(S.el('div', { class: 'ui-card', style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '6px' } }, [
          S.el('div', {}, [
            S.el('div', { style: { fontSize: '10px', color: '#c8a15a', fontWeight: '700' }, text: '9人編成・3ボス合計ベスト' }),
            S.el('div', { class: 'num', style: { fontSize: '14px', fontWeight: '800', color: '#fff3b8' }, text: sumScore + ' 点' })
          ]),
          S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '到達報酬', onclick: tap(openTotalMilestonesModal) })
        ]));
        Sd.TOTAL_BOSSES.forEach((tb) => {
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (ui.selTotalId === tb.id ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () { ui.selTotalId = tb.id; render(); })
          }, [
            A.enemyThumb(tb.bossId, 30, true, 0),
            S.el('div', { class: 'row-main' }, [
              S.el('span', { class: 'row-name', text: tb.name }),
              S.el('div', { class: 'row-sub' }, [
                S.el('span', { text: '有効:' + tb.weak }),
                S.el('span', { class: 'num', text: '最高 ' + (d.totalBest[tb.id] || 0) + '点', style: { color: '#f5dc82' } })
              ])
            ]),
            S.el('div', { class: 'row-right' }, [recBadge('total', tb, myPow)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    }

    bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
      S.el('button', {
        type: 'button', class: 'btn-pri grow',
        onclick: tap(function () { if (selObj) window.IC.App.startBattle(ui.sortieMode, selObj, false); })
      }, [A.icon('nv_sortie', 15), ui.sortieMode === 'total' ? '9人で総力戦へ' : '出撃する']),
      S.el('button', {
        type: 'button', class: 'btn-sec',
        onclick: tap(function () { if (selObj) window.IC.App.startBattle(ui.sortieMode, selObj, true); })
      }, [A.icon('ut_auto', 14), '自動周回'])
    ]));
  }

  function openTotalMilestonesModal() {
    const S = window.IC.Security;
    const d = window.IC.State.get();
    const sum = window.IC.State.getTotalAssaultSum();
    openModal('総力戦 到達報酬（' + sum + '点）', function (vp) {
      const stk = S.el('div', { class: 'list-stack' });
      window.IC.Stages.TOTAL_MILESTONES.forEach((ms) => {
        const claimed = d.claimedTotalMs.includes(ms.id);
        const can = sum >= ms.score && !claimed;
        stk.appendChild(S.el('div', { class: 'row-btn ui-card' }, [
          S.el('div', { class: 'row-main' }, [
            S.el('span', { class: 'row-name num', text: ms.score + ' 点到達' }),
            S.el('span', { class: 'row-sub', text: ms.label })
          ]),
          S.el('button', {
            type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
            text: claimed ? '受取済' : can ? '受取' : '未到達',
            onclick: tap(function () {
              if (!can) return;
              d.claimedTotalMs.push(ms.id);
              if (ms.gold) d.cur.gold += ms.gold;
              if (ms.iron) d.cur.iron += ms.iron;
              if (ms.token) d.cur.total += ms.token;
              const joined = ms.charId && window.IC.State.unlockChar(ms.charId);
              window.IC.State.saveNow();
              renderHeader(); renderNav();
              if (joined) { showJoinCelebration(ms.charId); }
              else { window.IC.Audio.playSe('coin'); showToast('報酬受取：' + ms.label); openTotalMilestonesModal(); }
            })
          })
        ]));
      });
      vp.appendChild(stk);
    });
  }

  // ===========================================================================
  // 2. 編成（二重グリッド解消・1画面コンパクトフィルタ・5人8枠/9人6枠プリセット）
  // ===========================================================================
  function matchesCharFilter(ch, f, favList) {
    if (f.elem !== 'all' && ch.elem !== f.elem) return false;
    if (f.race !== 'all' && ch.race !== f.race) return false;
    if (f.cls !== 'all' && ch.cls !== f.cls) return false;
    if (f.aff !== 'all' && ch.affinity !== f.aff) return false;
    if (f.fav && !favList.includes(ch.id)) return false;
    if (f.dmg !== 'all' && !ch.skills.some((s) => s.dmgType === f.dmg)) return false;
    if (f.tgt !== 'all' && !ch.skills.some((s) => s.targetCat === f.tgt)) return false;
    if (f.cc !== 'all' && !ch.skills.some((s) => s.cc && s.cc.id === f.cc)) return false;
    return true;
  }

  function countActiveFilter(obj) {
    return Object.keys(obj).filter((k) => obj[k] !== 'all' && obj[k] !== false).length;
  }

  function renderParty() {
    const S = window.IC.Security;
    const A = window.IC.Assets;
    const C = window.IC.Const;
    const St = window.IC.State;
    const Sd = window.IC.Stages;
    const d = St.get();

    bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
      S.el('button', { type: 'button', class: 'ui-chip' + (!ui.partyNine ? ' is-active' : ''), text: '通常 5人', onclick: tap(function () { ui.partyNine = false; ui.selCell = null; render(); }) }),
      S.el('button', { type: 'button', class: 'ui-chip' + (ui.partyNine ? ' is-active' : ''), text: '総力戦 9人', onclick: tap(function () { ui.partyNine = true; ui.selCell = null; render(); }) }),
      S.el('span', { class: 'grow' }),
      S.el('button', { type: 'button', class: 'ui-chip', text: 'おまかせ', onclick: tap(function () { autoFillParty(ui.partyNine); showToast('自動配置しました'); render(); }) }),
      S.el('button', { type: 'button', class: 'ui-chip' + (countActiveFilter(ui.charFilter) > 0 ? ' is-active' : ''), onclick: tap(openCharFilterModal) },
        [A.icon('ut_filter', 12), '絞込' + (countActiveFilter(ui.charFilter) ? '(' + countActiveFilter(ui.charFilter) + ')' : '')])
    ]));

    bodyEl.appendChild(S.el('div', { class: 'tab-bar' }, [
      { id: 'grid', label: '配置' },
      { id: 'form', label: '陣形' },
      { id: 'preset', label: 'プリセット' },
      { id: 'roster', label: '仲間(' + d.ownedChars.length + ')' }
    ].map((t) => S.el('button', {
      type: 'button', class: 'ui-tab' + (ui.partySub === t.id ? ' is-active' : ''), text: t.label,
      onclick: tap(function () { ui.partySub = t.id; ui.selCell = null; render(); })
    }))));

    const party = ui.partyNine ? d.party9 : d.party5;
    const form = ui.partyNine ? Sd.FORM9_MAP.get(party.formId) : Sd.FORM5_MAP.get(party.formId);
    const openMap = new Map((form ? form.slots : []).map((s) => [s.cell, s]));

    // 配置タブで空きマス未選択なら上50%はライブ3×3実地ジオラマ、マス選択中（仲間入り）なら詳細カード！
    const showFocus = ui.partySub === 'roster' ? ui.focusCharId
      : (ui.partySub === 'grid' && ui.selCell !== null && party.cells[ui.selCell] ? party.cells[ui.selCell] : null);
    window.IC.UIStage.renderPartyStage(ui.partyNine, showFocus, ui.selCell);

    if (ui.partySub === 'grid') {
      // コンパクト配置スロットバー + 3×3操作パッド（縦スペースを抑え候補リストをしっかり表示！）
      bodyEl.appendChild(S.el('div', { style: { fontSize: '10px', color: '#c2b8a3', display: 'flex', justifyContent: 'space-between', alignItems: 'center', flex: '0 0 auto' } }, [
        S.el('span', { text: ui.selCell !== null ? '入れ替えるマス、または下の仲間を選択' : 'マスを選択して配置・入替（左=後衛 / 右=前衛）' }),
        ui.selCell !== null && party.cells[ui.selCell]
          ? S.el('button', { type: 'button', class: 'ui-chip', style: { minHeight: '22px', fontSize: '10px' }, text: '外す', onclick: tap(function () {
              if (party.cells.filter(Boolean).length <= 1) { showToast('最低1人は配置が必要です'); return; }
              party.cells[ui.selCell] = null; St.scheduleSave(); render();
            }) })
          : null
      ]));

      const grid = S.el('div', { class: 'form-grid', style: { flex: '0 0 auto', gap: '2px' } });
      for (let c = 0; c < 9; c++) {
        const sl = openMap.get(c);
        const cid = party.cells[c];
        const ch = cid ? window.IC.Characters.get(cid) : null;
        grid.appendChild(S.el('button', {
          type: 'button', disabled: !sl,
          class: 'ui-slot form-cell ' + (ui.selCell === c ? 'is-sel' : sl ? 'is-open' : 'is-locked'),
          style: { minHeight: '36px', flexDirection: 'row', gap: '3px', padding: '1px 3px' },
          onclick: tap(function () {
            if (!sl) return;
            if (ui.selCell === c) { ui.selCell = null; render(); return; }
            if (ui.selCell !== null && openMap.has(ui.selCell) && party.cells[ui.selCell] && cid) {
              const tmp = party.cells[ui.selCell]; party.cells[ui.selCell] = cid; party.cells[c] = tmp;
              ui.selCell = null; St.scheduleSave(); render(); return;
            }
            ui.selCell = c; if (cid) ui.focusCharId = cid; render();
          })
        }, ch ? [
          A.charThumb(cid, 20, 0),
          S.el('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'flex-start' } }, [
            S.el('span', { class: 'form-cell-name', text: ch.name }),
            S.el('span', { class: 'form-cell-bonus', text: sl.label })
          ])
        ] : [
          S.el('span', { class: 'form-cell-bonus', text: sl ? ('空 ' + sl.label) : '—', style: { color: sl ? '#8f96a8' : '#40485c' } })
        ]));
      }
      bodyEl.appendChild(grid);

      const sc = window.IC.Scroll.create('party_pick', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        const sorted = d.ownedChars.map((id) => window.IC.Characters.get(id)).filter((c) => c && matchesCharFilter(c, ui.charFilter, d.favChars)).sort(C.compareUnits);
        sorted.forEach((ch) => {
          const inIdx = party.cells.indexOf(ch.id);
          const elD = C.ELEM_MAP.get(ch.elem), rcD = C.RACE_MAP.get(ch.race), clD = C.CLASS_MAP.get(ch.cls);
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (inIdx >= 0 ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () {
              ui.focusCharId = ch.id;
              if (ui.selCell !== null && openMap.has(ui.selCell)) {
                if (inIdx >= 0 && inIdx !== ui.selCell) party.cells[inIdx] = party.cells[ui.selCell];
                party.cells[ui.selCell] = ch.id;
                St.scheduleSave(); render();
              } else {
                const emptySlot = form.slots.find((s) => !party.cells[s.cell]);
                if (inIdx < 0 && emptySlot) { party.cells[emptySlot.cell] = ch.id; St.scheduleSave(); render(); }
                else { window.IC.UIStage.renderPartyStage(ui.partyNine, ch.id, ui.selCell); }
              }
            })
          }, [
            A.charThumb(ch.id, 28, 0),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                A.icon(elD.icon, 12), S.el('span', { class: 'row-name', text: ch.name }),
                A.icon(rcD.icon, 11), A.icon(clD.icon, 11),
                S.el('span', { class: 'tag-pill', text: C.MODE_MAP.get(ch.affinity).name + '特攻', style: { color: C.MODE_MAP.get(ch.affinity).color } })
              ]),
              S.el('div', { class: 'row-sub num', text: '単体 ' + St.computeCharBuild(ch.id).power + ' / ' + ch.skills[0].name + '・' + ch.skills[1].name + '・' + ch.skills[2].name })
            ]),
            inIdx >= 0 ? S.el('span', { class: 'tag-pill', text: '配置中', style: { color: '#f5dc82', borderColor: '#f5dc82' } }) : null
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.partySub === 'form') {
      const fList = ui.partyNine ? Sd.FORMATIONS_9 : Sd.FORMATIONS_5;
      const owned = ui.partyNine ? d.ownedForms9 : d.ownedForms5;
      const sc = window.IC.Scroll.create('party_form_' + (ui.partyNine ? '9' : '5'), function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        fList.forEach((fm) => {
          const has = owned.includes(fm.id);
          const isAct = party.formId === fm.id;
          stk.appendChild(S.el('button', {
            type: 'button', class: 'row-btn ' + (isAct ? 'ui-card-sel' : 'ui-card'),
            onclick: tap(function () {
              if (!has) { showToast('未解放：' + fm.unlock + 'で入手できます'); return; }
              const members = party.cells.filter(Boolean);
              const nextCells = new Array(9).fill(null);
              fm.slots.forEach((sl, i) => { if (members[i]) nextCells[sl.cell] = members[i]; });
              party.formId = fm.id; party.cells = nextCells;
              St.scheduleSave(); render();
            })
          }, [
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                S.el('span', { class: 'row-name', text: fm.name }),
                isAct ? S.el('span', { class: 'tag-pill', text: '使用中', style: { color: '#7ce8ad', borderColor: '#7ce8ad' } })
                  : !has ? S.el('span', { class: 'tag-pill', text: fm.unlock, style: { color: '#a8b0c2' } }) : null
              ]),
              S.el('div', { class: 'row-sub', text: fm.desc })
            ])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.partySub === 'preset') {
      const list = ui.partyNine ? d.presets9 : d.presets5;
      const sc = window.IC.Scroll.create('party_preset_' + (ui.partyNine ? '9' : '5'), function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        list.forEach((pr, idx) => {
          const mems = pr.cells.filter(Boolean);
          stk.appendChild(S.el('div', { class: 'ui-card', style: { display: 'flex', flexDirection: 'column', gap: '4px', padding: '4px 6px' } }, [
            S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' } }, [
              S.el('span', { class: 'row-name', text: (idx + 1) + '. ' + pr.name }),
              S.el('span', { style: { fontSize: '10px', color: '#c2b8a3' }, text: pr.saved ? (mems.length + '人保存済') : '空き枠' })
            ]),
            pr.saved ? S.el('div', { style: { display: 'flex', gap: '3px', flexWrap: 'wrap' } }, mems.map((cid) => A.charThumb(cid, 22, 0))) : null,
            S.el('div', { class: 'tool-row' }, [
              S.el('button', { type: 'button', class: 'btn-pri btn-compact grow', disabled: !pr.saved, text: '呼出', onclick: tap(function () {
                const r = St.loadPreset(ui.partyNine, idx);
                if (r.ok) showToast('「' + pr.name + '」を呼出' + (r.swapped ? '（装備' + r.swapped + '点付替）' : ''));
                render();
              }) }),
              S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: '上書保存', onclick: tap(function () {
                St.savePreset(ui.partyNine, idx); showToast('「' + pr.name + '」へ保存しました'); render();
              }) }),
              S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '改名', onclick: tap(function () {
                let inp;
                openModal('プリセット名変更', function (mvp) {
                  inp = S.el('input', { class: 'ui-input', type: 'text', value: pr.name, maxlength: '14' });
                  mvp.appendChild(inp);
                }, function (ftr) {
                  ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec', text: '戻る', onclick: tap(closeModal) }));
                  ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '決定', onclick: tap(function () {
                    if (St.renamePreset(ui.partyNine, idx, inp.value)) showToast('名称を変更しました');
                    closeModal(); render();
                  }) }));
                });
              }) }),
              pr.saved ? S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '複製', onclick: tap(function () {
                const emptyIdx = list.findIndex((x, i) => i !== idx && !x.saved);
                const toIdx = emptyIdx >= 0 ? emptyIdx : ((idx + 1) % list.length);
                St.copyPreset(ui.partyNine, idx, toIdx); showToast('枠' + (toIdx + 1) + 'へ複製しました'); render();
              }) }) : null
            ])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else {
      const sc = window.IC.Scroll.create('party_roster', function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        const list = d.ownedChars.map((id) => window.IC.Characters.get(id)).filter((c) => c && matchesCharFilter(c, ui.charFilter, d.favChars)).sort(C.compareUnits);
        if (!list.length) { vp.appendChild(S.el('div', { class: 'empty-note', text: '条件に一致する仲間がいません。絞込を解除してください。' })); return; }
        list.forEach((ch) => {
          const isFav = d.favChars.includes(ch.id);
          const b = St.computeCharBuild(ch.id);
          const elD = C.ELEM_MAP.get(ch.elem), rcD = C.RACE_MAP.get(ch.race), clD = C.CLASS_MAP.get(ch.cls);
          stk.appendChild(S.el('div', { class: 'row-btn ' + (ui.focusCharId === ch.id ? 'ui-card-sel' : 'ui-card') }, [
            S.el('button', {
              type: 'button', style: { flex: '1 1 auto', display: 'flex', alignItems: 'center', gap: '7px', textAlign: 'left', minHeight: '42px' },
              onclick: tap(function () { ui.focusCharId = ch.id; render(); })
            }, [
              A.charThumb(ch.id, 30, 0),
              S.el('div', { class: 'row-main' }, [
                S.el('div', { class: 'row-top' }, [
                  A.icon(elD.icon, 12), S.el('span', { class: 'row-name', text: ch.name }),
                  S.el('span', { style: { fontSize: '10px', color: '#c2b8a3' }, text: rcD.name + '・' + clD.name })
                ]),
                S.el('div', { class: 'row-sub num', text: '単体戦力 ' + b.power + ' / ' + C.MODE_MAP.get(ch.affinity).name + '特攻' })
              ])
            ]),
            S.el('button', { type: 'button', class: 'ui-chip', 'aria-label': 'お気に入り', onclick: tap(function () { St.toggleCharFav(ch.id); render(); }) },
              [A.icon(isFav ? 'ut_star' : 'ut_star_off', 14)]),
            S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '装備', onclick: tap(function () { ui.equipCharId = ch.id; ui.tab = 'equip'; render(); }) })
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    }
  }

  function autoFillParty(isNine) {
    const St = window.IC.State, Sd = window.IC.Stages, d = St.get();
    const party = isNine ? d.party9 : d.party5;
    const form = isNine ? Sd.FORM9_MAP.get(party.formId) : Sd.FORM5_MAP.get(party.formId);
    const owned = d.ownedChars.map((id) => ({ id, b: St.computeCharBuild(id) })).sort((a, b) => b.b.power - a.b.power);
    const slots = form.slots.slice().sort((a, b) => (b.cell % 3) - (a.cell % 3));
    const tanks = owned.filter((x) => x.b.ch.cls === 'knight' || x.b.ch.cls === 'warrior');
    const healers = owned.filter((x) => x.b.ch.cls === 'priest');
    const picked = [];
    const take = (arr, maxN) => {
      for (let i = 0; i < arr.length && picked.length < slots.length && maxN > 0; i++) {
        if (!picked.includes(arr[i].id)) { picked.push(arr[i].id); maxN--; }
      }
    };
    take(tanks, isNine ? 3 : 2);
    take(owned, slots.length - (healers.length ? (isNine ? 2 : 1) : 0));
    take(healers, isNine ? 2 : 1);
    take(owned, slots.length);
    const next = new Array(9).fill(null);
    slots.forEach((sl, i) => { if (picked[i]) next[sl.cell] = picked[i]; });
    party.cells = next;
    St.scheduleSave();
  }

  function openCharFilterModal() {
    const S = window.IC.Security, C = window.IC.Const, f = ui.charFilter;
    function group(label, key, items) {
      return S.el('div', { style: { marginBottom: '3px' } }, [
        S.el('div', { class: 'flt-lbl', text: label }),
        S.el('div', { class: 'chip-wrap', style: { gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (f[key] === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { f[key] = 'all'; openCharFilterModal(); }) }),
          ...items.map((it) => S.el('button', {
            type: 'button', class: 'ui-chip' + (f[key] === it.id ? ' is-active' : ''), text: it.name,
            onclick: tap(function () { f[key] = it.id; openCharFilterModal(); })
          }))
        ])
      ]);
    }
    openModal('仲間フィルタ', function (vp) {
      vp.appendChild(group('属性', 'elem', C.ELEMENTS));
      vp.appendChild(group('種族', 'race', C.RACES));
      vp.appendChild(group('クラス', 'cls', C.CLASSES));
      vp.appendChild(S.el('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '4px' } }, [
        group('攻撃区分', 'dmg', C.DMG_TYPES),
        group('対象区分', 'tgt', C.TARGET_CATS)
      ]));
      vp.appendChild(group('状態異常', 'cc', C.CCS));
      vp.appendChild(group('特攻舞台', 'aff', C.MODES));
      vp.appendChild(S.el('button', {
        type: 'button', class: 'ui-chip' + (f.fav ? ' is-active' : ''), text: 'お気に入りのみ',
        onclick: tap(function () { f.fav = !f.fav; openCharFilterModal(); })
      }));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '全解除', onclick: tap(function () {
        ui.charFilter = { elem:'all', race:'all', cls:'all', dmg:'all', tgt:'all', cc:'all', aff:'all', fav:false };
        closeModal(); render();
      }) }));
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri btn-compact', text: '適用', onclick: tap(function () { closeModal(); render(); }) }));
    }, 'filter-compact');
  }

  // ===========================================================================
  // 3. 装備（表記統一・3箇所・箇所順→dropOrder昇順・自動売却・一括売却）
  // ===========================================================================
  function renderEquip() {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const, Eq = window.IC.Equipment, St = window.IC.State;
    const d = St.get();

    if (!d.ownedChars.includes(ui.equipCharId)) ui.equipCharId = d.ownedChars[0];
    const ch = window.IC.Characters.get(ui.equipCharId);
    const assign = d.equipAssign[ui.equipCharId] || { weapon: null, armor: null, acc: null };
    const selInst = ui.equipSelUid ? St.getEquipByUid(ui.equipSelUid) : null;
    window.IC.UIStage.renderEquipStage(ui.equipCharId, selInst);

    bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
      S.el('button', { type: 'button', class: 'btn-sec btn-compact', onclick: tap(openEquipCharPickModal) }, [A.charThumb(ch.id, 18, 0), ch.name + ' ▾']),
      ...C.EQUIP_SLOTS.map((sl) => {
        const uid = assign[sl.id];
        const inst = uid ? St.getEquipByUid(uid) : null;
        const isAct = ui.equipFilter.slot === sl.id;
        return S.el('button', {
          type: 'button',
          class: (inst && inst.quality === 4 ? 'ui-slot-kiwami' : 'ui-chip') + (isAct ? ' is-active' : ''),
          style: { minHeight: '32px', padding: '1px 5px', gap: '3px', display: 'inline-flex', alignItems: 'center' },
          onclick: tap(function () {
            ui.equipFilter.slot = isAct ? 'all' : sl.id;
            if (inst) ui.equipSelUid = inst.uid;
            render();
          })
        }, [
          inst ? A.equipIcon(inst.defId, 16) : A.icon(sl.icon, 13),
          S.el('span', { text: sl.name, style: { fontSize: '10.5px', color: inst ? C.QUALITIES[inst.quality].color : '#8f96a8' } })
        ]);
      }),
      S.el('button', { type: 'button', class: 'ui-chip', text: 'おまかせ', onclick: tap(function () {
        const n = St.autoEquipChar(ui.equipCharId);
        showToast(n > 0 ? (ch.name + 'の装備を' + n + '箇所更新') : '変更できる空き装備がありません');
        render();
      }) })
    ]));

    const ef = ui.equipFilter, efCnt = countActiveFilter(ef);
    bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
      S.el('button', { type: 'button', class: 'ui-chip' + (efCnt ? ' is-active' : ''), onclick: tap(openEquipFilterModal) },
        [A.icon('ut_filter', 12), '絞込' + (efCnt ? '(' + efCnt + ')' : '')]),
      S.el('button', { type: 'button', class: 'ui-chip' + (d.autoSell.enabled ? ' is-active' : ''), onclick: tap(openAutoSellModal) },
        [A.icon('ut_auto', 12), d.autoSell.enabled ? '自動売却ON' : '自動売却']),
      S.el('button', { type: 'button', class: 'ui-chip', onclick: tap(openBulkSellModal) },
        [A.icon('ut_sell', 12), '一括売却']),
      S.el('button', { type: 'button', class: 'ui-chip', onclick: tap(openSetListModal) },
        [A.icon('ut_info', 12), 'セット']),
      S.el('span', { class: 'grow' }),
      S.el('span', { style: { fontSize: '9px', color: '#8f96a8' }, text: '箇所→ドロップ順' })
    ]));

    const presetUids = St.getPresetProtectedUids();
    const list = d.bag.filter((it) => {
      const def = Eq.get(it.defId);
      if (!def) return false;
      if (ef.slot !== 'all' && def.slot !== ef.slot) return false;
      if (ef.quality !== 'all' && it.quality !== Number(ef.quality)) return false;
      if (ef.setId !== 'all') {
        if (ef.setId === 'unique' && !def.isUnique) return false;
        if (ef.setId !== 'unique' && def.setId !== ef.setId) return false;
      }
      if (ef.onlyFree && St.getEquipOwner(it.uid)) return false;
      if (ef.fav && !it.fav) return false;
      return true;
    }).sort((a, b) => C.compareEquipInstances(a, b, Eq.MAP));

    const sc = window.IC.Scroll.create('equip_bag', function (vp) {
      if (!list.length) { vp.appendChild(S.el('div', { class: 'empty-note', text: '該当する装備がありません。' })); return; }
      const stk = S.el('div', { class: 'list-stack' });
      list.forEach((it) => {
        const def = Eq.get(it.defId), q = C.QUALITIES[it.quality];
        const isKiwami = it.quality === 4, isSel = ui.equipSelUid === it.uid;
        const owner = St.getEquipOwner(it.uid), isMine = owner === ui.equipCharId;
        const stObj = Eq.calcStats(def, it.quality);
        const statTxt = Object.keys(stObj).slice(0, 3).map((k) => ({ hp:'HP',atk:'物攻',matk:'魔攻',def:'物防',mdef:'魔防',spd:'速度',crit:'会心' }[k] + '+' + stObj[k])).join(' ');

        stk.appendChild(S.el('div', { class: 'row-btn ' + (isSel ? 'ui-card-sel' : isKiwami ? 'ui-card-kiwami' : 'ui-card') }, [
          S.el('button', {
            type: 'button', style: { flex: '1 1 auto', display: 'flex', alignItems: 'center', gap: '6px', textAlign: 'left', minHeight: '42px', minWidth: 0 },
            onclick: tap(function () { ui.equipSelUid = it.uid; render(); })
          }, [
            S.el('div', { class: isKiwami ? 'ui-slot-kiwami' : 'ui-slot', style: { width: '34px', height: '34px', flex: '0 0 34px' } }, [A.equipIcon(def.id, 22)]),
            S.el('div', { class: 'row-main' }, [
              S.el('div', { class: 'row-top' }, [
                isKiwami ? A.icon('ut_crown', 12) : null,
                S.el('span', { class: 'tag-pill' + (isKiwami ? ' tag-kiwami' : ''), text: q.badge, style: { color: q.color, borderColor: q.color } }),
                S.el('span', { class: 'row-name', text: def.name, style: { color: isKiwami ? '#fff8d4' : '#efe6d4' } })
              ]),
              S.el('div', { class: 'row-sub' }, [
                S.el('span', { class: 'num', text: statTxt }),
                owner ? S.el('span', { text: isMine ? '装着中' : (window.IC.Characters.get(owner)?.name || ''), style: { color: isMine ? '#7ce8ad' : '#8ec8f5', fontWeight: '700' } }) : null,
                presetUids.has(it.uid) ? S.el('span', { text: '登録済', style: { color: '#d4ae66' } }) : null
              ])
            ])
          ]),
          S.el('button', { type: 'button', class: 'ui-chip', 'aria-label': '保護ロック', onclick: tap(function () { St.toggleEquipLock(it.uid); render(); }) },
            [A.icon(it.locked ? 'ut_lock' : 'ut_unlock', 13)])
        ]));
      });
      vp.appendChild(stk);
    });
    bodyEl.appendChild(sc.wrap);

    if (selInst) {
      const def = Eq.get(selInst.defId);
      const owner = St.getEquipOwner(selInst.uid), isMine = owner === ui.equipCharId;
      const canSell = !selInst.locked && !selInst.fav && !owner && !presetUids.has(selInst.uid);
      const val = St.getEquipSellValue(selInst);
      bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
        S.el('button', {
          type: 'button', class: isMine ? 'btn-sec btn-compact grow' : 'btn-pri btn-compact grow',
          text: isMine ? '外す' : (owner ? (ch.name + 'と入替装着') : (ch.name + 'に装着')),
          onclick: tap(function () {
            if (isMine) St.unequipSlot(ui.equipCharId, def.slot);
            else St.equipItem(ui.equipCharId, selInst.uid);
            window.IC.Audio.playSe('select'); render();
          })
        }),
        S.el('button', { type: 'button', class: 'ui-chip', 'aria-label': 'お気に入り', onclick: tap(function () { St.toggleEquipFav(selInst.uid); render(); }) },
          [A.icon(selInst.fav ? 'ut_star' : 'ut_star_off', 14)]),
        S.el('button', {
          type: 'button', class: 'btn-dng btn-compact', disabled: !canSell, text: '売却(金貨' + val.gold + ')',
          onclick: tap(function () {
            const r = St.sellItemsByUids([selInst.uid]);
            if (r.count > 0) { ui.equipSelUid = null; window.IC.Audio.playSe('coin'); showToast('売却：金貨+' + r.gold + ' 古鉄+' + r.iron); render(); }
          })
        })
      ]));
    }
  }

  function openEquipCharPickModal() {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const, d = window.IC.State.get();
    const sorted = d.ownedChars.map((id) => window.IC.Characters.get(id)).filter(Boolean).sort(C.compareUnits);
    openModal('装備対象キャラを選択', function (vp) {
      const stk = S.el('div', { class: 'list-stack' });
      sorted.forEach((ch) => {
        stk.appendChild(S.el('button', {
          type: 'button', class: 'row-btn ' + (ui.equipCharId === ch.id ? 'ui-card-sel' : 'ui-card'),
          onclick: tap(function () { ui.equipCharId = ch.id; closeModal(); render(); })
        }, [
          A.charThumb(ch.id, 28, 0), A.icon(C.ELEM_MAP.get(ch.elem).icon, 13),
          S.el('span', { class: 'row-name', text: ch.name }),
          S.el('span', { style: { fontSize: '10.5px', color: '#c2b8a3', marginLeft: 'auto' }, text: C.RACE_MAP.get(ch.race).name + '・' + C.CLASS_MAP.get(ch.cls).name })
        ]));
      });
      vp.appendChild(stk);
    });
  }

  function openEquipFilterModal() {
    const S = window.IC.Security, C = window.IC.Const, Eq = window.IC.Equipment, ef = ui.equipFilter;
    openModal('装備フィルタ', function (vp) {
      vp.appendChild(S.el('div', { class: 'flt-lbl', text: '箇所' }));
      vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.slot === 'all' ? ' is-active' : ''), text: '全て', onclick: tap(function () { ef.slot = 'all'; openEquipFilterModal(); }) }),
        ...C.EQUIP_SLOTS.map((sl) => S.el('button', { type: 'button', class: 'ui-chip' + (ef.slot === sl.id ? ' is-active' : ''), text: sl.name, onclick: tap(function () { ef.slot = sl.id; openEquipFilterModal(); }) }))
      ]));
      vp.appendChild(S.el('div', { class: 'flt-lbl', text: '品質' }));
      vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.quality === 'all' ? ' is-active' : ''), text: '全て', onclick: tap(function () { ef.quality = 'all'; openEquipFilterModal(); }) }),
        ...C.QUALITIES.map((q) => S.el('button', { type: 'button', class: 'ui-chip' + (String(ef.quality) === String(q.id) ? ' is-active' : ''), text: q.badge, style: { color: q.color }, onclick: tap(function () { ef.quality = String(q.id); openEquipFilterModal(); }) }))
      ]));
      vp.appendChild(S.el('div', { class: 'flt-lbl', text: 'セット / 固有' }));
      vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.setId === 'all' ? ' is-active' : ''), text: '全て', onclick: tap(function () { ef.setId = 'all'; openEquipFilterModal(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.setId === 'unique' ? ' is-active' : ''), text: '固有単体', onclick: tap(function () { ef.setId = 'unique'; openEquipFilterModal(); }) }),
        ...Eq.SETS.map((s) => S.el('button', { type: 'button', class: 'ui-chip' + (ef.setId === s.id ? ' is-active' : ''), text: s.name, onclick: tap(function () { ef.setId = s.id; openEquipFilterModal(); }) }))
      ]));
      vp.appendChild(S.el('div', { class: 'chip-wrap', style: { gap: '2px' } }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.onlyFree ? ' is-active' : ''), text: '未装着のみ', onclick: tap(function () { ef.onlyFree = !ef.onlyFree; openEquipFilterModal(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (ef.fav ? ' is-active' : ''), text: 'お気に入りのみ', onclick: tap(function () { ef.fav = !ef.fav; openEquipFilterModal(); }) })
      ]));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '全解除', onclick: tap(function () {
        ui.equipFilter = { slot:'all', quality:'all', setId:'all', onlyFree:false, fav:false };
        closeModal(); render();
      }) }));
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri btn-compact', text: '適用', onclick: tap(function () { closeModal(); render(); }) }));
    }, 'filter-compact');
  }

  function openAutoSellModal() {
    const S = window.IC.Security, C = window.IC.Const, as = window.IC.State.get().autoSell;
    openModal('自動売却設定（★極は常時保護）', function (vp) {
      vp.appendChild(S.el('div', { class: 'list-stack', style: { gap: '7px' } }, [
        S.el('button', {
          type: 'button', class: as.enabled ? 'btn-pri' : 'btn-sec',
          text: as.enabled ? '自動売却：有効（ON）' : '自動売却：無効（OFF）',
          onclick: tap(function () { as.enabled = !as.enabled; window.IC.State.saveNow(); openAutoSellModal(); })
        }),
        S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700' }, text: '上限品質' }),
        S.el('div', { class: 'chip-wrap' }, C.QUALITIES.slice(0, 4).map((q) => S.el('button', {
          type: 'button', class: 'ui-chip' + (as.maxQuality === q.id ? ' is-active' : ''),
          text: q.name + '以下', style: { color: q.color },
          onclick: tap(function () { as.maxQuality = q.id; window.IC.State.saveNow(); openAutoSellModal(); })
        }))),
        S.el('div', { class: 'chip-wrap' }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (as.onlyIfBetterOwned ? ' is-active' : ''), text: '同種の上位品質を所持済のみ',
            onclick: tap(function () { as.onlyIfBetterOwned = !as.onlyIfBetterOwned; window.IC.State.saveNow(); openAutoSellModal(); }) }),
          S.el('button', { type: 'button', class: 'ui-chip' + (as.keepUnique ? ' is-active' : ''), text: '固有単体名品を残す',
            onclick: tap(function () { as.keepUnique = !as.keepUnique; window.IC.State.saveNow(); openAutoSellModal(); }) })
        ]),
        S.el('div', { style: { fontSize: '10px', color: '#fff3b8' }, text: '※ 最高品質「★極」は自動で保護ロックされ、売却されません。' })
      ]));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '完了', onclick: tap(function () { closeModal(); render(); }) }));
    });
  }

  function openBulkSellModal() {
    const S = window.IC.Security, C = window.IC.Const, St = window.IC.State, bs = ui.bulkSell;
    const targets = St.getSellableItems(bs);
    let totG = 0, totI = 0;
    targets.forEach((it) => { const v = St.getEquipSellValue(it); totG += v.gold; totI += v.iron; });

    openModal('一括売却（装着・登録済・保護は除外）', function (vp) {
      vp.appendChild(S.el('div', { class: 'list-stack', style: { gap: '6px' } }, [
        S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700' }, text: '上限品質' }),
        S.el('div', { class: 'chip-wrap' }, C.QUALITIES.slice(0, 4).map((q) => S.el('button', {
          type: 'button', class: 'ui-chip' + (bs.maxQuality === q.id ? ' is-active' : ''),
          text: q.name + '以下', style: { color: q.color },
          onclick: tap(function () { bs.maxQuality = q.id; openBulkSellModal(); })
        }))),
        S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700' }, text: '箇所' }),
        S.el('div', { class: 'chip-wrap' }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (bs.slot === 'all' ? ' is-active' : ''), text: '全箇所', onclick: tap(function () { bs.slot = 'all'; openBulkSellModal(); }) }),
          ...C.EQUIP_SLOTS.map((sl) => S.el('button', { type: 'button', class: 'ui-chip' + (bs.slot === sl.id ? ' is-active' : ''), text: sl.name, onclick: tap(function () { bs.slot = sl.id; openBulkSellModal(); }) }))
        ]),
        S.el('div', { class: 'chip-wrap' }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (bs.onlyDup ? ' is-active' : ''), text: '同種の上位品質を所持済のみ', onclick: tap(function () { bs.onlyDup = !bs.onlyDup; openBulkSellModal(); }) }),
          S.el('button', { type: 'button', class: 'ui-chip' + (bs.keepUnique ? ' is-active' : ''), text: '固有単体名品を残す', onclick: tap(function () { bs.keepUnique = !bs.keepUnique; openBulkSellModal(); }) })
        ]),
        S.el('div', { class: 'ui-card', style: { padding: '5px 8px', fontSize: '12px' } }, [
          S.el('div', { class: 'num', text: '対象件数：' + targets.length + ' 個', style: { fontWeight: '700', color: '#f5dc82' } }),
          S.el('div', { class: 'num', text: '獲得予定：金貨 +' + totG + ' ／ 古鉄片 +' + totI })
        ])
      ]));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec', text: '戻る', onclick: tap(closeModal) }));
      ftr.appendChild(S.el('button', {
        type: 'button', class: 'btn-dng', disabled: targets.length === 0, text: targets.length + '個を一括売却',
        onclick: tap(function () {
          const r = St.sellItemsByUids(targets.map((x) => x.uid));
          window.IC.Audio.playSe('coin'); showToast(r.count + '個を売却：金貨+' + r.gold + ' 古鉄+' + r.iron);
          ui.equipSelUid = null; closeModal(); render();
        })
      }));
    });
  }

  // ===========================================================================
  // 4. 拠点（ショップ / 交換所 / 遠征報酬 — 控えと編成中を明確区別！）
  // ===========================================================================
  function renderBase() {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const, Sd = window.IC.Stages, Eq = window.IC.Equipment, St = window.IC.State;
    const d = St.get();

    bodyEl.appendChild(S.el('div', { class: 'tab-bar' }, [
      { id: 'shop', label: 'ショップ', icon: 'cu_gold' },
      { id: 'exchange', label: '交換所', icon: 'cu_arena' },
      { id: 'exped', label: '遠征報酬', icon: 'ut_exped' }
    ].map((t) => S.el('button', {
      type: 'button', class: 'ui-tab' + (ui.baseSub === t.id ? ' is-active' : ''),
      onclick: tap(function () { ui.baseSub = t.id; ui.basePreview = null; render(); })
    }, [A.icon(t.icon, 13), t.label]))));

    if (ui.baseSub === 'exped') {
      if (d.clearedStory.length && (!ui.expedPickStage || !d.clearedStory.includes(ui.expedPickStage))) {
        ui.expedPickStage = d.clearedStory[d.clearedStory.length - 1];
      }
      window.IC.UIStage.renderBaseStage('exped', { stageId: ui.expedPickStage, members: ui.expedPickMems });
    } else {
      window.IC.UIStage.renderBaseStage(ui.baseSub, ui.basePreview);
    }

    if (ui.baseSub === 'shop') {
      bodyEl.appendChild(S.el('div', { class: 'chip-wrap', style: { flex: '0 0 auto' } }, [
        { id: 'char', label: '仲間(8)' }, { id: 'equip', label: '装備' }, { id: 'form', label: '陣形' }, { id: 'relic', label: '遺物(12)' }
      ].map((c) => S.el('button', {
        type: 'button', class: 'ui-chip' + (ui.shopCat === c.id ? ' is-active' : ''), text: c.label,
        onclick: tap(function () { ui.shopCat = c.id; ui.basePreview = null; render(); })
      }))));

      const sc = window.IC.Scroll.create('base_shop_' + ui.shopCat, function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        if (ui.shopCat === 'char') {
          Sd.SHOP_CHARS.forEach((scItem) => {
            const ch = window.IC.Characters.get(scItem.charId);
            const owned = d.ownedChars.includes(ch.id);
            const can = !owned && d.cur.gold >= scItem.price;
            stk.appendChild(S.el('div', { class: 'row-btn ui-card' }, [
              S.el('button', {
                type: 'button', style: { flex:'1 1 auto', display:'flex', alignItems:'center', gap:'6px', textAlign:'left', minHeight:'42px' },
                onclick: tap(function () { ui.basePreview = { kind: 'char', charId: ch.id }; window.IC.UIStage.renderBaseStage('shop', ui.basePreview); })
              }, [
                A.charThumb(ch.id, 30, 0),
                S.el('div', { class: 'row-main' }, [
                  S.el('div', { class: 'row-top' }, [A.icon(C.ELEM_MAP.get(ch.elem).icon, 12), S.el('span', { class: 'row-name', text: ch.name })]),
                  S.el('span', { class: 'row-sub', text: C.RACE_MAP.get(ch.race).name + '・' + C.CLASS_MAP.get(ch.cls).name + ' / ' + C.MODE_MAP.get(ch.affinity).name + '特攻' })
                ])
              ]),
              S.el('button', {
                type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
                text: owned ? '加入済' : ('金貨' + scItem.price),
                onclick: tap(function () {
                  if (!can) return;
                  d.cur.gold -= scItem.price; St.unlockChar(ch.id); St.saveNow();
                  render(); showJoinCelebration(ch.id);
                })
              })
            ]));
          });
        } else if (ui.shopCat === 'equip') {
          Sd.SHOP_EQUIP.forEach((se) => {
            const def = Eq.get(se.defId), q = C.QUALITIES[se.quality];
            const can = d.cur.gold >= se.price && d.bag.length < C.MAX_EQUIP_BAG;
            stk.appendChild(S.el('div', { class: 'row-btn ui-card' }, [
              S.el('button', {
                type: 'button', style: { flex:'1 1 auto', display:'flex', alignItems:'center', gap:'6px', textAlign:'left', minHeight:'42px' },
                onclick: tap(function () { ui.basePreview = { kind:'equip', defId:se.defId, quality:se.quality }; window.IC.UIStage.renderBaseStage('shop', ui.basePreview); })
              }, [
                A.equipIcon(def.id, 26),
                S.el('div', { class: 'row-main' }, [
                  S.el('div', { class: 'row-top' }, [
                    S.el('span', { class: 'tag-pill', text: q.name, style: { color: q.color, borderColor: q.color } }),
                    S.el('span', { class: 'row-name', text: def.name })
                  ]),
                  S.el('span', { class: 'row-sub', text: C.SLOT_MAP.get(def.slot).name + (def.setId ? ' / ' + Eq.getSet(def.setId).name : '') })
                ])
              ]),
              S.el('button', {
                type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can, text: '金貨' + se.price,
                onclick: tap(function () {
                  if (!can) return;
                  d.cur.gold -= se.price; St.addEquipDrop(se.defId, se.quality, false); St.saveNow();
                  window.IC.Audio.playSe('coin'); showToast(q.name + '「' + def.name + '」を購入'); render();
                })
              })
            ]));
          });
        } else if (ui.shopCat === 'form') {
          [
            ...Sd.FORMATIONS_5.filter((f) => f.cur === 'gold' && f.cost > 0).map((f) => ({ f, nine: false })),
            ...Sd.FORMATIONS_9.filter((f) => f.cur === 'gold' && f.cost > 0).map((f) => ({ f, nine: true }))
          ].forEach(({ f, nine }) => {
            const owned = (nine ? d.ownedForms9 : d.ownedForms5).includes(f.id);
            const can = !owned && d.cur.gold >= f.cost;
            stk.appendChild(S.el('div', { class: 'row-btn ui-card' }, [
              S.el('div', { class: 'row-main' }, [
                S.el('span', { class: 'row-name', text: (nine ? '[9人] ' : '[5人] ') + f.name }),
                S.el('span', { class: 'row-sub', text: f.desc })
              ]),
              S.el('button', {
                type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
                text: owned ? '所持済' : ('金貨' + f.cost),
                onclick: tap(function () {
                  if (!can) return;
                  d.cur.gold -= f.cost; (nine ? d.ownedForms9 : d.ownedForms5).push(f.id); St.saveNow();
                  window.IC.Audio.playSe('coin'); showToast('陣形「' + f.name + '」を習得'); render();
                })
              })
            ]));
          });
        } else {
          Eq.RELICS.forEach((rl) => {
            const owned = d.ownedRelics.includes(rl.id), can = !owned && d.cur.gold >= rl.price;
            stk.appendChild(S.el('div', { class: 'row-btn ui-card' }, [
              A.relicIcon(rl.id, 26),
              S.el('div', { class: 'row-main' }, [S.el('span', { class: 'row-name', text: rl.name }), S.el('span', { class: 'row-sub', text: rl.desc })]),
              S.el('button', {
                type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
                text: owned ? '所持済' : ('金貨' + rl.price),
                onclick: tap(function () {
                  if (!can) return;
                  d.cur.gold -= rl.price; d.ownedRelics.push(rl.id); St.saveNow();
                  window.IC.Audio.playSe('coin'); showToast('遺物「' + rl.name + '」を獲得'); render();
                })
              })
            ]));
          });
        }
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.baseSub === 'exchange') {
      bodyEl.appendChild(S.el('div', { class: 'chip-wrap', style: { flex: '0 0 auto' } }, ['arena', 'tower', 'raid', 'total', 'iron'].map((cid) => {
        const cd = C.CUR_MAP.get(cid);
        return S.el('button', {
          type: 'button', class: 'ui-chip' + (ui.exCur === cid ? ' is-active' : ''),
          onclick: tap(function () { ui.exCur = cid; ui.basePreview = null; render(); })
        }, [A.icon(cd.icon, 12), cd.name + ' ' + (d.cur[cid] || 0)]);
      })));

      const items = Sd.EXCHANGE_ITEMS.filter((x) => x.cur === ui.exCur);
      const curD = C.CUR_MAP.get(ui.exCur);
      const sc = window.IC.Scroll.create('base_ex_' + ui.exCur, function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        items.forEach((it) => {
          let label = '', sub = '', thumb = null, owned = false, isKiwami = false;
          if (it.kind === 'char') {
            const ch = window.IC.Characters.get(it.charId);
            label = ch.name; sub = '仲間加入 / ' + C.MODE_MAP.get(ch.affinity).name + '特攻';
            thumb = A.charThumb(ch.id, 28, 0); owned = d.ownedChars.includes(ch.id);
          } else if (it.kind === 'form5' || it.kind === 'form9') {
            const fm = it.kind === 'form9' ? Sd.FORM9_MAP.get(it.formId) : Sd.FORM5_MAP.get(it.formId);
            label = (it.kind === 'form9' ? '[9人] ' : '[5人] ') + fm.name; sub = fm.desc;
            thumb = A.icon('ut_preset', 20); owned = (it.kind === 'form9' ? d.ownedForms9 : d.ownedForms5).includes(fm.id);
          } else if (it.kind === 'equip') {
            const def = Eq.get(it.defId), q = C.QUALITIES[it.quality];
            isKiwami = it.quality === 4; label = q.badge + ' ' + def.name;
            sub = def.passiveText || C.SLOT_MAP.get(def.slot).name; thumb = A.equipIcon(def.id, 26);
          } else {
            label = '金貨袋 (金貨' + it.amount + ')'; sub = '古鉄片を金貨へ交換'; thumb = A.icon('cu_gold', 22);
          }
          const can = !owned && (d.cur[it.cur] || 0) >= it.cost && (it.kind !== 'equip' || d.bag.length < C.MAX_EQUIP_BAG);
          stk.appendChild(S.el('div', { class: 'row-btn ' + (isKiwami ? 'ui-card-kiwami' : 'ui-card') }, [
            S.el('button', {
              type: 'button', style: { flex:'1 1 auto', display:'flex', alignItems:'center', gap:'6px', textAlign:'left', minHeight:'42px' },
              onclick: tap(function () {
                if (it.kind === 'char') ui.basePreview = { kind:'char', charId: it.charId };
                else if (it.kind === 'equip') ui.basePreview = { kind:'equip', defId: it.defId, quality: it.quality };
                else ui.basePreview = null;
                window.IC.UIStage.renderBaseStage('exchange', ui.basePreview);
              })
            }, [thumb, S.el('div', { class: 'row-main' }, [
              S.el('span', { class: 'row-name', text: label, style: isKiwami ? { color: '#fff3b8' } : undefined }),
              S.el('span', { class: 'row-sub', text: sub })
            ])]),
            S.el('button', {
              type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
              text: owned ? '交換済' : String(it.cost),
              onclick: tap(function () {
                if (!can) return;
                d.cur[it.cur] -= it.cost;
                if (it.kind === 'char') { St.unlockChar(it.charId); St.saveNow(); render(); showJoinCelebration(it.charId); return; }
                else if (it.kind === 'form5') { d.ownedForms5.push(it.formId); showToast('陣形を習得しました'); }
                else if (it.kind === 'form9') { d.ownedForms9.push(it.formId); showToast('総力戦陣形を習得しました'); }
                else if (it.kind === 'equip') { St.addEquipDrop(it.defId, it.quality, false); showToast(label + ' を交換しました！', isKiwami); }
                else if (it.kind === 'gold') { d.cur.gold += it.amount; showToast('金貨 +' + it.amount); }
                St.saveNow(); window.IC.Audio.playSe(isKiwami ? 'kiwami' : 'coin'); render();
              })
            }, owned ? [] : [A.icon(curD.icon, 12)])
          ]));
        });
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else {
      const pv = St.getExpeditionPreview();
      if (!d.clearedStory.length) {
        bodyEl.appendChild(S.el('div', { class: 'empty-note', text: '通常エリア「1-1」をクリアすると遠征隊を派遣できるようになります。' }));
        return;
      }
      if (pv.active) {
        bodyEl.appendChild(S.el('div', { class: 'list-stack', style: { gap: '8px', padding: '6px 2px' } }, [
          S.el('button', {
            type: 'button', class: 'btn-pri', disabled: !pv.ready,
            text: pv.ready ? ('成果受取（金貨+' + pv.gold + ' / 古鉄+' + pv.iron + ' / 装備' + pv.dropRolls + '）') : '受取は出発1分後から可能',
            onclick: tap(function () {
              const r = St.claimExpedition();
              if (!r.ok) return;
              window.IC.Audio.playSe(r.kiwami > 0 ? 'kiwami' : 'coin');
              showToast('遠征受取：金貨+' + r.gold + ' 古鉄+' + r.iron + ' 装備' + r.drops.length + '個' + (r.soldCount ? '（自動売却' + r.soldCount + '）' : ''), r.kiwami > 0);
              render();
            })
          }),
          S.el('button', { type: 'button', class: 'btn-sec', text: '呼び戻す（派遣先・仲間を変更）', onclick: tap(function () { St.stopExpedition(); showToast('遠征隊を呼び戻しました'); render(); }) })
        ]));
      } else {
        if (!ui.expedPickStage || !d.clearedStory.includes(ui.expedPickStage)) ui.expedPickStage = d.clearedStory[d.clearedStory.length - 1];
        const p5Set = new Set(d.party5.cells.filter(Boolean));
        const spare = d.ownedChars.filter((id) => !p5Set.has(id)).map((id) => window.IC.Characters.get(id)).sort(C.compareUnits);
        const mainMembers = d.ownedChars.filter((id) => p5Set.has(id)).map((id) => window.IC.Characters.get(id)).sort(C.compareUnits);

        const sc = window.IC.Scroll.create('base_exped_pick', function (vp) {
          const stk = S.el('div', { class: 'list-stack' });
          stk.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700' }, text: '1. 派遣先（踏破済み通常エリア）' }));
          stk.appendChild(S.el('div', { class: 'chip-wrap' }, d.clearedStory.map((sid) => {
            const st = Sd.STORY_STAGE_MAP.get(sid);
            return S.el('button', { type: 'button', class: 'ui-chip' + (ui.expedPickStage === sid ? ' is-active' : ''), text: st.code + ' ' + st.name,
              onclick: tap(function () { ui.expedPickStage = sid; render(); }) });
          })));
          const chipOf = (ch, tag) => {
            const picked = ui.expedPickMems.includes(ch.id);
            return S.el('button', {
              type: 'button', class: 'ui-chip' + (picked ? ' is-active' : ''),
              onclick: tap(function () {
                if (picked) ui.expedPickMems = ui.expedPickMems.filter((x) => x !== ch.id);
                else if (ui.expedPickMems.length < 5) ui.expedPickMems.push(ch.id);
                else showToast('最大5人まで選択できます');
                render();
              })
            }, [A.icon(C.ELEM_MAP.get(ch.elem).icon, 11), ch.name, S.el('span', { text: tag, style: { fontSize: '9px', color: tag === '控え' ? '#7ce8ad' : '#8f96a8' } })]);
          };
          stk.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700', marginTop: '4px' }, text: '2. 派遣仲間（最大5人 / 選択中 ' + ui.expedPickMems.length + '人・控え優先）' }));
          if (spare.length) {
            stk.appendChild(S.el('div', { class: 'chip-wrap' }, spare.map((ch) => chipOf(ch, '控え'))));
          } else {
            stk.appendChild(S.el('div', { style: { fontSize: '10px', color: '#a8b0c2' }, text: '控え仲間がまだいないため、編成中メンバーも兼任派遣できます。' }));
          }
          stk.appendChild(S.el('div', { style: { fontSize: '9.5px', color: '#8f96a8', marginTop: '2px' }, text: '通常編成中（兼任派遣可）' }));
          stk.appendChild(S.el('div', { class: 'chip-wrap' }, mainMembers.map((ch) => chipOf(ch, '編成中'))));
          vp.appendChild(stk);
        });
        bodyEl.appendChild(sc.wrap);
        bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
          S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '控え自動選択', onclick: tap(function () {
            ui.expedPickMems = (spare.length ? spare : mainMembers).slice(0, 5).map((c) => c.id);
            render();
          }) }),
          S.el('button', { type: 'button', class: 'btn-pri grow', disabled: ui.expedPickMems.length === 0, text: '遠征に出発させる', onclick: tap(function () {
            if (St.startExpedition(ui.expedPickStage, ui.expedPickMems)) { showToast('遠征隊を派遣しました！'); render(); }
          }) })
        ]));
      }
    }
  }

  // ===========================================================================
  // 5. 記録（図鑑 / ヘルプ / 設定 / 戦績）
  // ===========================================================================
  function renderRecord() {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const, St = window.IC.State, d = St.get();

    bodyEl.appendChild(S.el('div', { class: 'tab-bar' }, [
      { id: 'codex', label: '図鑑' }, { id: 'help', label: 'ヘルプ' }, { id: 'settings', label: '設定' }, { id: 'stats', label: '戦績' }
    ].map((t) => S.el('button', {
      type: 'button', class: 'ui-tab' + (ui.recordSub === t.id ? ' is-active' : ''), text: t.label,
      onclick: tap(function () { ui.recordSub = t.id; render(); })
    }))));

    if (ui.recordSub === 'codex') {
      const cnt = St.getCodexCounts(), cf = ui.codexFilter, cfN = countActiveFilter(cf);
      bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ui.codexCat === 'char' ? ' is-active' : ''), text: '仲間 ' + cnt.cOwned + '/' + cnt.cMax, onclick: tap(function () { ui.codexCat = 'char'; ui.codexSelId = window.IC.Characters.LIST[0].id; render(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (ui.codexCat === 'enemy' ? ' is-active' : ''), text: '敵 ' + cnt.eSeen + '/' + cnt.eMax, onclick: tap(function () { ui.codexCat = 'enemy'; ui.codexSelId = window.IC.Enemies.LIST[0].id; render(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (ui.codexCat === 'equip' ? ' is-active' : ''), text: '装備 ' + cnt.qSeen + '/' + cnt.qMax, onclick: tap(function () { ui.codexCat = 'equip'; ui.codexSelId = window.IC.Equipment.LIST[0].id; render(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (cfN ? ' is-active' : ''), onclick: tap(openCodexFilterModal) }, [A.icon('ut_filter', 11), cfN ? String(cfN) : '絞込']),
        S.el('button', { type: 'button', class: 'ui-chip', text: '報酬', onclick: tap(openCodexRewardsModal) })
      ]));

      window.IC.UIStage.renderCodexDetail(ui.codexCat, ui.codexSelId);

      const sc = window.IC.Scroll.create('codex_' + ui.codexCat, function (vp) {
        const stk = S.el('div', { class: 'list-stack' });
        if (ui.codexCat === 'char') {
          window.IC.Characters.LIST.filter((ch) => {
            if (cf.elem !== 'all' && ch.elem !== cf.elem) return false;
            if (cf.race !== 'all' && ch.race !== cf.race) return false;
            if (cf.cls !== 'all' && ch.cls !== cf.cls) return false;
            if (cf.aff !== 'all' && ch.affinity !== cf.aff) return false;
            if (cf.ownedOnly && !d.ownedChars.includes(ch.id)) return false;
            return true;
          }).sort(C.compareUnits).forEach((ch) => {
            const own = d.ownedChars.includes(ch.id);
            stk.appendChild(S.el('button', {
              type: 'button', class: 'row-btn ' + (ui.codexSelId === ch.id ? 'ui-card-sel' : 'ui-card'),
              style: own ? undefined : { opacity: '0.82' },
              onclick: tap(function () { ui.codexSelId = ch.id; render(); })
            }, [
              A.charThumb(ch.id, 28, 0),
              S.el('div', { class: 'row-main' }, [
                S.el('div', { class: 'row-top' }, [
                  A.icon(C.ELEM_MAP.get(ch.elem).icon, 12), S.el('span', { class: 'row-name', text: ch.name }),
                  S.el('span', { style: { fontSize: '10px', color: '#c2b8a3' }, text: C.RACE_MAP.get(ch.race).name + '・' + C.CLASS_MAP.get(ch.cls).name })
                ]),
                S.el('span', { class: 'row-sub', text: C.MODE_MAP.get(ch.affinity).name + '特攻 / ' + ch.join })
              ]),
              S.el('span', { class: 'tag-pill', text: own ? '済' : '未', style: { color: own ? '#7ce8ad' : '#8f96a8' } })
            ]));
          });
        } else if (ui.codexCat === 'enemy') {
          window.IC.Enemies.LIST.filter((en) => {
            if (cf.elem !== 'all' && en.elem !== cf.elem) return false;
            if (cf.race !== 'all' && en.race !== cf.race) return false;
            if (cf.cls !== 'all' && en.cls !== cf.cls) return false;
            if (cf.ownedOnly && !d.seenEnemies.includes(en.id)) return false;
            return true;
          }).sort(C.compareUnits).forEach((en) => {
            const seen = d.seenEnemies.includes(en.id);
            stk.appendChild(S.el('button', {
              type: 'button', class: 'row-btn ' + (ui.codexSelId === en.id ? 'ui-card-sel' : 'ui-card'),
              style: seen ? undefined : { opacity: '0.82' },
              onclick: tap(function () { ui.codexSelId = en.id; render(); })
            }, [
              A.enemyThumb(en.id, 28, en.isBoss, 0),
              S.el('div', { class: 'row-main' }, [
                S.el('div', { class: 'row-top' }, [
                  A.icon(C.ELEM_MAP.get(en.elem).icon, 12), S.el('span', { class: 'row-name', text: en.name }),
                  en.isBoss ? S.el('span', { class: 'tag-pill', text: 'BOSS', style: { color: '#eb7a70', borderColor: '#eb7a70' } }) : null
                ]),
                S.el('span', { class: 'row-sub', text: C.RACE_MAP.get(en.race).name + '・' + C.CLASS_MAP.get(en.cls).name + (en.breakMax ? ' / 防護' + en.breakMax : '') })
              ]),
              S.el('span', { class: 'tag-pill', text: seen ? '済' : '未', style: { color: seen ? '#f2dc9f' : '#8f96a8' } })
            ]));
          });
        } else {
          window.IC.Equipment.LIST.filter((eq) => {
            if (cf.slot !== 'all' && eq.slot !== cf.slot) return false;
            if (cf.aff !== 'all' && eq.affinity !== cf.aff) return false;
            if (cf.ownedOnly && !d.seenEquip.includes(eq.id)) return false;
            return true;
          }).sort(C.compareEquipDefs).forEach((eq) => {
            const seen = d.seenEquip.includes(eq.id);
            stk.appendChild(S.el('button', {
              type: 'button', class: 'row-btn ' + (ui.codexSelId === eq.id ? 'ui-card-sel' : 'ui-card'),
              style: seen ? undefined : { opacity: '0.82' },
              onclick: tap(function () { ui.codexSelId = eq.id; render(); })
            }, [
              A.equipIcon(eq.id, 24),
              S.el('div', { class: 'row-main' }, [
                S.el('div', { class: 'row-top' }, [S.el('span', { class: 'tag-pill', text: C.SLOT_MAP.get(eq.slot).name }), S.el('span', { class: 'row-name', text: eq.name })]),
                S.el('span', { class: 'row-sub', text: '#' + eq.dropOrder + ' ' + eq.source })
              ]),
              S.el('span', { class: 'tag-pill', text: seen ? '済' : '未', style: { color: seen ? '#7ce8ad' : '#8f96a8' } })
            ]));
          });
        }
        if (!stk.children.length) vp.appendChild(S.el('div', { class: 'empty-note', text: '該当する項目がありません。' }));
        else vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.recordSub === 'help') {
      const secs = window.IC.Help.SECTIONS;
      const activeSec = secs.find((s) => s.id === ui.helpSecId) || secs[0];
      window.IC.UIStage.renderRecordBanner('戦術指南 — ' + activeSec.title, [
        '属性相性・ダメージ式・状態異常・装備品質・並び替え規則など、すべての戦術情報を確認できます。'
      ]);
      bodyEl.appendChild(S.el('div', { class: 'chip-wrap', style: { flex: '0 0 auto' } }, secs.map((s) => S.el('button', {
        type: 'button', class: 'ui-chip' + (s.id === activeSec.id ? ' is-active' : ''), text: s.title,
        onclick: tap(function () { ui.helpSecId = s.id; render(); })
      }))));
      const sc = window.IC.Scroll.create('help_' + activeSec.id, function (vp) {
        vp.appendChild(S.el('div', { class: 'list-stack' }, activeSec.items.map((it) => S.el('div', { class: 'ui-card', style: { padding: '6px 8px' } }, [
          S.el('div', { style: { fontSize: '12px', fontWeight: '700', color: '#f2dc9f', marginBottom: '2px' }, text: it.h }),
          S.el('div', { style: { fontSize: '11.5px', color: '#e3dac7', lineHeight: '1.55' }, text: it.b })
        ]))));
      });
      bodyEl.appendChild(sc.wrap);
    } else if (ui.recordSub === 'settings') {
      window.IC.UIStage.renderRecordBanner('設定・旅の記録', [
        '戦闘速度・音量・演出の軽さ・旅の記録の保管をいつでも調整できます。',
        '旅の記録は自動で二重保管され、万一の際も前回の控えへ戻せます。'
      ]);
      const st = d.settings;
      const sc = window.IC.Scroll.create('settings_main', function (vp) {
        const stk = S.el('div', { class: 'list-stack', style: { gap: '6px' } });
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '6px 8px' } }, [
          S.el('div', { style: { fontSize: '11.5px', fontWeight: '700', color: '#f2dc9f', marginBottom: '4px' }, text: '戦闘速度' }),
          S.el('div', { class: 'chip-wrap' }, [1, 2, 3, 4].map((sp) => S.el('button', {
            type: 'button', class: 'ui-chip' + (st.speed === sp ? ' is-active' : ''), text: sp + '倍速',
            onclick: tap(function () { st.speed = sp; window.IC.Renderer.setOptions({ speed: sp }); St.saveNow(); render(); })
          })))
        ]));
        const seR = S.el('input', { type: 'range', class: 'ui-range', min: '0', max: '100', value: String(Math.round(st.seVol * 100)) });
        seR.addEventListener('input', function () { st.seVol = Number(seR.value) / 100; window.IC.Audio.configure({ seVol: st.seVol }); St.scheduleSave(); });
        const bgmR = S.el('input', { type: 'range', class: 'ui-range', min: '0', max: '100', value: String(Math.round(st.bgmVol * 100)) });
        bgmR.addEventListener('input', function () { st.bgmVol = Number(bgmR.value) / 100; window.IC.Audio.configure({ bgmVol: st.bgmVol }); St.scheduleSave(); });
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '6px 8px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, [
            S.el('span', { style: { fontSize: '11.5px', fontWeight: '700', color: '#f2dc9f' }, text: '効果音・BGM' }),
            S.el('button', { type: 'button', class: 'ui-chip' + (st.muted ? ' is-active' : ''), text: st.muted ? '消音ON' : '消音OFF',
              onclick: tap(function () { st.muted = !st.muted; window.IC.Audio.configure({ muted: st.muted }); St.saveNow(); render(); }) })
          ]),
          S.el('div', { style: { fontSize: '10.5px', color: '#c2b8a3' }, text: '効果音' }), seR,
          S.el('div', { style: { fontSize: '10.5px', color: '#c2b8a3' }, text: 'BGM' }), bgmR
        ]));
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '6px 8px', display: 'flex', gap: '6px', flexWrap: 'wrap' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (st.lightFx ? ' is-active' : ''), text: '演出を控えめにする: ' + (st.lightFx ? 'ON' : 'OFF'),
            onclick: tap(function () { st.lightFx = !st.lightFx; window.IC.Renderer.setOptions({ lightFx: st.lightFx }); St.saveNow(); render(); }) }),
          S.el('button', { type: 'button', class: 'ui-chip' + (st.showDmgNum ? ' is-active' : ''), text: 'ダメージ数値表示: ' + (st.showDmgNum ? 'ON' : 'OFF'),
            onclick: tap(function () { st.showDmgNum = !st.showDmgNum; window.IC.Renderer.setOptions({ showDmgNum: st.showDmgNum }); St.saveNow(); render(); }) })
        ]));
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '6px 8px', display: 'flex', flexDirection: 'column', gap: '5px' } }, [
          S.el('div', { style: { fontSize: '11.5px', fontWeight: '700', color: '#f2dc9f' }, text: '旅の記録の保管' }),
          S.el('div', { class: 'tool-row' }, [
            S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: '記録を書き写す', onclick: tap(openExportModal) }),
            S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: '記録を読み込む', onclick: tap(openImportModal) })
          ]),
          S.el('div', { class: 'tool-row' }, [
            S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: '前回の記録へ戻す', onclick: tap(function () {
              const r = St.restoreBackup();
              showToast(r.ok ? '前回の控え記録へ戻しました' : '戻せる控え記録がありません');
              if (r.ok) render();
            }) }),
            S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: 'タイトルへ戻る', onclick: tap(function () { St.saveNow(); clearToasts(); ui.screen = 'title'; render(); }) })
          ]),
          S.el('button', { type: 'button', class: 'btn-dng btn-compact', text: '記録を初期化する', onclick: tap(function () {
            openModal('記録初期化の確認', function (mvp) {
              mvp.appendChild(S.el('div', { style: { fontSize: '12px', lineHeight: '1.6', padding: '6px' }, text: 'すべての仲間・装備・攻略状況が消去されます。元には戻せません。' }));
            }, function (ftr) {
              ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec', text: 'やめる', onclick: tap(closeModal) }));
              ftr.appendChild(S.el('button', { type: 'button', class: 'btn-dng', text: '完全に初期化', onclick: tap(function () {
                St.resetNewGame(); closeModal(); ui.screen = 'title'; showToast('記録を初期化しました'); render();
              }) }));
            });
          }) })
        ]));
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);
    } else {
      const cnt = St.getCodexCounts(), s = d.stats;
      const rate = s.battles > 0 ? Math.round((s.wins / s.battles) * 100) : 0;
      window.IC.UIStage.renderRecordBanner('これまでの戦績', [
        '図鑑達成：' + cnt.total + ' / ' + cnt.max + '（' + Math.round((cnt.total / cnt.max) * 100) + '%）',
        '総力戦 合計ベスト：' + St.getTotalAssaultSum() + ' 点'
      ]);
      const sc = window.IC.Scroll.create('stats_main', function (vp) {
        const rows = [
          ['通常エリア踏破', d.clearedStory.length + ' / 32'],
          ['闘技場 勝利部隊', d.clearedArena.length + ' / 12'],
          ['超越の尖塔 踏破', d.clearedTower.length + ' / 30 階'],
          ['巨獣レイド 討伐', d.clearedRaid.length + ' / 12'],
          ['総力戦 合計最高点', St.getTotalAssaultSum() + ' 点'],
          ['仲間加入数', d.ownedChars.length + ' / 35'],
          ['陣形習得数', (d.ownedForms5.length + d.ownedForms9.length) + ' / 14'],
          ['遺物所持数', d.ownedRelics.length + ' / 12'],
          ['累計戦闘 / 勝敗', s.battles + '戦（' + s.wins + '勝 ' + s.losses + '敗 / ' + rate + '%）'],
          ['最高品質「★極」獲得', s.kiwamiFound + ' 個'],
          ['装備売却数', s.equipSold + ' 個'],
          ['累計獲得金貨', '金貨 ' + s.goldEarned]
        ];
        vp.appendChild(S.el('div', { class: 'list-stack' }, rows.map(([k, v]) => S.el('div', { class: 'ui-card', style: { display: 'flex', justifyContent: 'space-between', padding: '5px 8px', fontSize: '12px' } }, [
          S.el('span', { text: k, style: { color: '#c2b8a3' } }),
          S.el('span', { class: 'num', text: v, style: { fontWeight: '700', color: '#efe6d4' } })
        ]))));
      });
      bodyEl.appendChild(sc.wrap);
    }
  }

  function openCodexFilterModal() {
    const S = window.IC.Security, C = window.IC.Const, cf = ui.codexFilter;
    openModal('図鑑フィルタ', function (vp) {
      if (ui.codexCat !== 'equip') {
        vp.appendChild(S.el('div', { class: 'flt-lbl', text: '属性' }));
        vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (cf.elem === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { cf.elem = 'all'; openCodexFilterModal(); }) }),
          ...C.ELEMENTS.map((e) => S.el('button', { type: 'button', class: 'ui-chip' + (cf.elem === e.id ? ' is-active' : ''), text: e.name, onclick: tap(function () { cf.elem = e.id; openCodexFilterModal(); }) }))
        ]));
        vp.appendChild(S.el('div', { class: 'flt-lbl', text: '種族' }));
        vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (cf.race === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { cf.race = 'all'; openCodexFilterModal(); }) }),
          ...C.RACES.map((r) => S.el('button', { type: 'button', class: 'ui-chip' + (cf.race === r.id ? ' is-active' : ''), text: r.name, onclick: tap(function () { cf.race = r.id; openCodexFilterModal(); }) }))
        ]));
        vp.appendChild(S.el('div', { class: 'flt-lbl', text: 'クラス' }));
        vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (cf.cls === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { cf.cls = 'all'; openCodexFilterModal(); }) }),
          ...C.CLASSES.map((c) => S.el('button', { type: 'button', class: 'ui-chip' + (cf.cls === c.id ? ' is-active' : ''), text: c.name, onclick: tap(function () { cf.cls = c.id; openCodexFilterModal(); }) }))
        ]));
      } else {
        vp.appendChild(S.el('div', { class: 'flt-lbl', text: '装備箇所' }));
        vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (cf.slot === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { cf.slot = 'all'; openCodexFilterModal(); }) }),
          ...C.EQUIP_SLOTS.map((sl) => S.el('button', { type: 'button', class: 'ui-chip' + (cf.slot === sl.id ? ' is-active' : ''), text: sl.name, onclick: tap(function () { cf.slot = sl.id; openCodexFilterModal(); }) }))
        ]));
      }
      if (ui.codexCat !== 'enemy') {
        vp.appendChild(S.el('div', { class: 'flt-lbl', text: '特攻舞台' }));
        vp.appendChild(S.el('div', { class: 'chip-wrap', style: { marginBottom: '4px', gap: '2px' } }, [
          S.el('button', { type: 'button', class: 'ui-chip' + (cf.aff === 'all' ? ' is-active' : ''), text: '全', onclick: tap(function () { cf.aff = 'all'; openCodexFilterModal(); }) }),
          ...C.MODES.map((m) => S.el('button', { type: 'button', class: 'ui-chip' + (cf.aff === m.id ? ' is-active' : ''), text: m.name, onclick: tap(function () { cf.aff = m.id; openCodexFilterModal(); }) }))
        ]));
      }
      vp.appendChild(S.el('button', { type: 'button', class: 'ui-chip' + (cf.ownedOnly ? ' is-active' : ''), text: '登録済みのみ', onclick: tap(function () { cf.ownedOnly = !cf.ownedOnly; openCodexFilterModal(); }) }));
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '全解除', onclick: tap(function () {
        ui.codexFilter = { elem:'all', race:'all', cls:'all', slot:'all', aff:'all', ownedOnly:false };
        closeModal(); render();
      }) }));
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri btn-compact', text: '適用', onclick: tap(function () { closeModal(); render(); }) }));
    }, 'filter-compact');
  }

  function openCodexRewardsModal() {
    const S = window.IC.Security, d = window.IC.State.get(), cnt = window.IC.State.getCodexCounts().total;
    openModal('図鑑収集報酬（' + cnt + '件）', function (vp) {
      vp.appendChild(S.el('div', { class: 'list-stack' }, window.IC.Stages.CODEX_REWARDS.map((cr) => {
        const claimed = d.claimedCodexMs.includes(cr.id), can = cnt >= cr.count && !claimed;
        return S.el('div', { class: 'row-btn ui-card' }, [
          S.el('div', { class: 'row-main' }, [S.el('span', { class: 'row-name', text: cr.label })]),
          S.el('button', {
            type: 'button', class: can ? 'btn-pri btn-compact' : 'btn-sec btn-compact', disabled: !can,
            text: claimed ? '受取済' : can ? '受取' : '未達',
            onclick: tap(function () {
              if (!can) return;
              d.claimedCodexMs.push(cr.id);
              ['gold','iron','arena','tower','raid','total'].forEach((k) => { if (cr[k]) d.cur[k] += cr[k]; });
              window.IC.State.saveNow(); window.IC.Audio.playSe('coin');
              showToast('図鑑報酬を受け取りました！'); openCodexRewardsModal(); renderHeader(); renderNav();
            })
          })
        ]);
      })));
    });
  }

  function openExportModal() {
    const S = window.IC.Security, text = window.IC.Storage.exportRecordText(window.IC.State.get());
    let ta;
    openModal('旅の記録を書き写す', function (vp) {
      vp.appendChild(S.el('div', { style: { fontSize: '11px', color: '#c2b8a3', marginBottom: '4px' }, text: '下の文字列をそのまま控えへ保管してください。改変された文字列は読み込めません。' }));
      ta = S.el('textarea', { class: 'ui-textarea', readonly: true, value: text });
      vp.appendChild(ta);
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '控えをコピー', onclick: tap(function () {
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(text).then(function () { showToast('記録をコピーしました'); }).catch(function () { ta.select(); showToast('欄を選択しました'); });
        } else { ta.select(); showToast('欄を選択しました'); }
      }) }));
    });
  }

  function openImportModal() {
    const S = window.IC.Security;
    let ta;
    openModal('旅の記録を読み込む', function (vp) {
      vp.appendChild(S.el('div', { style: { fontSize: '11px', color: '#c2b8a3', marginBottom: '4px' }, text: '保管しておいた旅の記録を貼り付けてください。検証に通った記録のみ反映します。' }));
      ta = S.el('textarea', { class: 'ui-textarea', placeholder: 'ここに記録文を貼り付け' });
      vp.appendChild(ta);
    }, function (ftr) {
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-sec', text: '戻る', onclick: tap(closeModal) }));
      ftr.appendChild(S.el('button', { type: 'button', class: 'btn-pri', text: '検証して読み込む', onclick: tap(function () {
        const r = window.IC.State.importRaw(ta.value);
        if (r.ok) { showToast('旅の記録を読み込みました！'); closeModal(); render(); }
        else { showToast('記録が破損しているか形式が一致しません'); }
      }) }));
    });
  }

  // ===========================================================================
  // 戦闘中 ＆ 部隊戦果画面（ライブ部隊詳細／ログ切替・周回装備内訳・次へボタン！）
  // ===========================================================================
  function fillBattleLiveArea(container, sess, ar) {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const;
    S.clearEl(container);

    if (ar.active) {
      container.appendChild(S.el('div', { class: ar.kiwamiCount > 0 ? 'ui-card-kiwami' : 'ui-card-sel', style: { padding: '4px 7px' } }, [
        S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, [
          S.el('span', { style: { fontWeight: '700', color: ar.stopAfter ? '#f0be59' : '#7ce8ad', fontSize: '11px' },
            text: ar.stopAfter ? '終了予約中（この戦闘の終了後に停止）' : '自動周回中（敗北時も続行）' }),
          S.el('span', { class: 'num', text: ar.runs + '戦(' + ar.wins + '勝' + ar.losses + '敗)', style: { fontSize: '10px', color: '#efe6d4' } })
        ]),
        S.el('div', { class: 'num', style: { fontSize: '10px', color: '#d8ceb8', marginTop: '1px' },
          text: '金貨+' + ar.gold + ' 古鉄+' + ar.iron + ' 装備' + ar.keptDrops + '個 自動売却' + ar.soldCount + '個(金貨+' + ar.soldGold + ')' + (ar.kiwamiCount ? (' ★極×' + ar.kiwamiCount) : '') })
      ]));
    }

    if (ui.battleSub === 'log') {
      const logs = sess.logs.slice(-14).reverse();
      logs.forEach((ln, i) => {
        container.appendChild(S.el('div', {
          style: { fontSize: '11px', padding: '2px 6px', borderBottom: '1px solid #263044', color: i === 0 ? '#fff3cc' : '#c2b8a3' },
          text: ln
        }));
      });
      return;
    }

    // ライブ部隊状況（タップするとそのユニットの詳細バフ・待機・戦果をモーダルで閲覧可！）
    const allies = sess.units.filter((u) => u.side === 'ally');
    allies.forEach((u) => {
      const elD = C.ELEM_MAP.get(u.elem);
      const pct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
      const ccs = Object.keys(u.ccs).map((k) => (C.CC_MAP.get(k)?.name || k) + u.ccs[k]).join(' ');
      const ctTxt = 'S2:' + (u.cds[1] > 0 ? u.cds[1] : '可') + ' S3:' + (u.cds[2] > 0 ? u.cds[2] : '可');
      container.appendChild(S.el('button', {
        type: 'button',
        class: 'ui-card',
        style: {
          width: '100%', padding: '2px 6px', display: 'flex', flexDirection: 'column', gap: '2px',
          textAlign: 'left', opacity: u.alive ? '1' : '0.45'
        },
        onclick: tap(function () { openUnitInspectModal(u); })
      }, [
        S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10.5px', gap: '4px' } }, [
          S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '700' } }, [
            A.icon(elD.icon, 11),
            u.name + (u.affinityActive ? '★' : ''),
            u.guardTurns > 0 ? S.el('span', { text: '[庇う]', style: { color: '#f5dc82', fontSize: '9px' } }) : null,
            ccs ? S.el('span', { text: ccs, style: { color: '#e39eff', fontSize: '9px' } }) : null
          ]),
          S.el('span', { class: 'num', style: { fontSize: '9.5px', color: '#d8ceb8' },
            text: u.hp + '/' + u.maxHp + (u.shield > 0 ? (' 盾' + u.shield) : '') + '  ' + ctTxt })
        ]),
        S.el('div', { class: 'ui-gauge', style: { height: '5px' } }, [
          S.el('div', { class: 'ui-gauge-fill hp', style: { width: pct.toFixed(1) + '%' } })
        ])
      ]));
    });

    const enemies = sess.units.filter((u) => u.side === 'enemy');
    if (enemies.length > 0) {
      container.appendChild(S.el('div', { style: { fontSize: '9.5px', color: '#eb9a8e', fontWeight: '700', padding: '3px 2px 0' }, text: '敵部隊（タップで一時停止して耐性・状態を確認）' }));
      enemies.forEach((u) => {
        const elD = C.ELEM_MAP.get(u.elem);
        const pct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
        const ccs = Object.keys(u.ccs).map((k) => (C.CC_MAP.get(k)?.name || k) + u.ccs[k]).join(' ');
        const brkTxt = u.isBoss && u.breakMax > 0 ? (u.brokenTurns > 0 ? ' [ブレイク]' : (' 護' + u.breakCur + '/' + u.breakMax)) : '';
        container.appendChild(S.el('button', {
          type: 'button',
          class: 'ui-card',
          style: {
            width: '100%', padding: '2px 6px', display: 'flex', flexDirection: 'column', gap: '2px',
            textAlign: 'left', opacity: u.alive ? '1' : '0.42'
          },
          onclick: tap(function () { openUnitInspectModal(u); })
        }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '10px', gap: '4px' } }, [
            S.el('span', { style: { display: 'inline-flex', alignItems: 'center', gap: '3px', fontWeight: '700', color: u.isBoss ? '#f5dc82' : '#efe6d4' } }, [
              A.icon(elD.icon, 11),
              u.name,
              ccs ? S.el('span', { text: ccs, style: { color: '#e39eff', fontSize: '9px' } }) : null
            ]),
            S.el('span', { class: 'num', style: { fontSize: '9px', color: '#d8ceb8' }, text: u.hp + '/' + u.maxHp + brkTxt })
          ]),
          S.el('div', { class: 'ui-gauge', style: { height: '4px' } }, [
            S.el('div', { class: 'ui-gauge-fill ehp', style: { width: pct.toFixed(1) + '%' } })
          ])
        ]));
      });
    }
  }

  function openSetListModal() {
    const S = window.IC.Security, A = window.IC.Assets, Eq = window.IC.Equipment;
    const d = window.IC.State.get();
    openModal('全12セット効果一覧', function (vp) {
      const stk = S.el('div', { class: 'list-stack', style: { gap: '5px' } });
      Eq.SETS.forEach((sd) => {
        const defs = Eq.LIST.filter((e) => e.setId === sd.id);
        const ownedSlots = defs.filter((df) => d.bag.some((b) => b.defId === df.id)).length;
        const kiwSlots = defs.filter((df) => d.bag.some((b) => b.defId === df.id && b.quality === 4)).length;
        stk.appendChild(S.el('div', { class: kiwSlots === 3 ? 'ui-card-kiwami' : 'ui-card', style: { padding: '5px 8px', display: 'flex', flexDirection: 'column', gap: '2px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', fontSize: '11px' } }, [
            S.el('span', { style: { fontWeight: '700', color: '#f2dc9f' }, text: sd.name + 'セット' }),
            S.el('span', { class: 'num', style: { fontSize: '9.5px', color: ownedSlots === 3 ? '#7ce8ad' : '#c2b8a3' },
              text: '所持 ' + ownedSlots + '/3' + (kiwSlots > 0 ? ('（★極 ' + kiwSlots + '）') : '') })
          ]),
          S.el('div', { style: { fontSize: '10px', color: '#efe6d4' }, text: '【2点】' + sd.p2 + ' ／ 【3点】' + sd.p3 }),
          S.el('div', { style: { display: 'flex', gap: '4px', flexWrap: 'wrap', marginTop: '2px' } }, defs.map((df) => {
            const has = d.bag.some((b) => b.defId === df.id);
            const hasK = d.bag.some((b) => b.defId === df.id && b.quality === 4);
            return S.el('span', {
              style: { display: 'inline-flex', alignItems: 'center', gap: '2px', fontSize: '9px', padding: '1px 4px',
                background: '#111622', border: '1px solid ' + (hasK ? '#f2dc9f' : has ? '#5ec28d' : '#354159'),
                color: hasK ? '#fff3b8' : has ? '#efe6d4' : '#7a8296' }
            }, [A.equipIcon(df.id, 12), df.name + (hasK ? '★極' : '')]);
          })),
          S.el('div', { style: { fontSize: '9px', color: '#9aa4b8' }, text: '入手: ' + (defs[0]?.source || '') + '（★極はドロップ限定）' })
        ]));
      });
      vp.appendChild(stk);
    });
  }

  function openUnitInspectModal(u) {
    const S = window.IC.Security, C = window.IC.Const;
    const ccs = Object.keys(u.ccs);
    const resKeys = u.ccRes ? Object.keys(u.ccRes).filter((k) => u.ccRes[k] > 0) : [];
    const roleTxt = u.side === 'ally' ? '味方' : (u.isBoss ? 'ボス' : '敵');
    openModal(u.name + ' の戦況詳細', function (vp) {
      const items = [
        S.el('div', { class: 'ui-card num', style: { padding: '5px 8px' },
          text: '[' + roleTxt + '] HP ' + u.hp + ' / ' + u.maxHp + (u.shield ? '（障壁 ' + u.shield + '）' : '') + (u.affinityActive ? ' ／ 特攻発動中' : '') }),
        u.isBoss && u.breakMax > 0
          ? S.el('div', { class: 'ui-card num', style: { padding: '5px 8px', color: u.brokenTurns > 0 ? '#f5dc82' : '#8ec8f5' },
              text: u.brokenTurns > 0 ? ('防護 0/' + u.breakMax + '（ブレイク中・被ダメ1.55倍）') : ('防護値 ' + u.breakCur + ' / ' + u.breakMax) })
          : null,
        S.el('div', { class: 'ui-card num', style: { padding: '5px 8px' }, text: '与ダメ ' + u.rec.dmg + ' ／ 被ダメ ' + u.rec.taken + ' ／ 回復 ' + u.rec.heal + ' ／ 状態異常 ' + u.rec.ccCount + ' ／ ブレイク ' + u.rec.breakDmg }),
        S.el('div', { class: 'ui-card num', style: { padding: '5px 8px' }, text: 'スキル待機 — S2: ' + (u.cds[1] > 0 ? ('残り' + u.cds[1]) : '発動可能') + ' ／ S3: ' + (u.cds[2] > 0 ? ('残り' + u.cds[2]) : '発動可能') }),
        S.el('div', { class: 'ui-card', style: { padding: '5px 8px' }, text: '状態異常: ' + (ccs.length ? ccs.map((k) => (C.CC_MAP.get(k)?.name || k) + '(' + u.ccs[k] + 'T)').join('・') : 'なし') }),
        resKeys.length > 0
          ? S.el('div', { class: 'ui-card', style: { padding: '5px 8px', color: '#a8c2e0' }, text: '固有耐性: ' + resKeys.map((k) => (C.CC_MAP.get(k)?.name || k) + u.ccRes[k] + '%').join(' / ') })
          : null,
        S.el('div', { class: 'ui-card', style: { padding: '5px 8px' }, text: '特性「' + u.ability.name + '」: ' + u.ability.desc })
      ].filter(Boolean);
      vp.appendChild(S.el('div', { class: 'list-stack', style: { fontSize: '11.5px', gap: '5px' } }, items));
    });
  }

  function refreshBattleLive(sess) {
    if (!liveListEl || !sess || sess.finished) return;
    fillBattleLiveArea(liveListEl, sess, window.IC.App.getAutoRepeat());
  }

  function renderBattleControls() {
    const S = window.IC.Security, A = window.IC.Assets, C = window.IC.Const, Eq = window.IC.Equipment;
    const d = window.IC.State.get();
    const sess = window.IC.App.getBattleSession();
    const ar = window.IC.App.getAutoRepeat();

    navEl.hidden = true;
    S.clearEl(hdrEl);
    hdrEl.appendChild(S.el('span', { class: 'hdr-title' }, [
      A.icon(C.MODE_MAP.get(sess.mode).icon, 15),
      (sess.stage.code ? sess.stage.code + ' ' : '') + sess.stage.name
    ]));
    // 他画面と統一したアイコン消音ボタン
    hdrEl.appendChild(S.el('button', {
      type: 'button', class: 'ui-chip', 'aria-label': '消音切替',
      onclick: tap(function () {
        d.settings.muted = !d.settings.muted;
        window.IC.Audio.configure({ muted: d.settings.muted });
        window.IC.State.saveNow();
        renderBattleControls();
      })
    }, [A.icon(d.settings.muted ? 'ut_sound_off' : 'ut_sound_on', 13)]));

    S.clearEl(bodyEl);

    if (!sess.finished || (ar.active && !ar.stopAfter)) {
      bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
        ...[1, 2, 3, 4].map((sp) => S.el('button', {
          type: 'button', class: 'ui-chip grow' + (d.settings.speed === sp ? ' is-active' : ''),
          text: sp + '倍速',
          onclick: tap(function () {
            d.settings.speed = sp;
            window.IC.Renderer.setOptions({ speed: sp });
            window.IC.State.saveNow(); // 即時保存で周回・設定画面と完全同期！
            renderBattleControls();
          })
        })),
        S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: 'スキップ', onclick: tap(function () { window.IC.App.skipCurrentBattle(); }) })
      ]));

      bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
        S.el('button', { type: 'button', class: 'ui-chip' + (ui.battleSub === 'units' ? ' is-active' : ''), text: '部隊状況', onclick: tap(function () { ui.battleSub = 'units'; renderBattleControls(); }) }),
        S.el('button', { type: 'button', class: 'ui-chip' + (ui.battleSub === 'log' ? ' is-active' : ''), text: '戦闘ログ', onclick: tap(function () { ui.battleSub = 'log'; renderBattleControls(); }) }),
        S.el('span', { class: 'grow' }),
        S.el('button', { type: 'button', class: 'ui-chip' + (d.autoSell.enabled ? ' is-active' : ''), onclick: tap(openAutoSellModal) },
          [A.icon('ut_auto', 11), '自動売却:' + (d.autoSell.enabled ? C.QUALITIES[d.autoSell.maxQuality].name + '↓' : 'OFF')])
      ]));

      const sc = window.IC.Scroll.create('battle_live_' + ui.battleSub, function (vp) {
        const stk = S.el('div', { class: 'list-stack', style: { gap: '3px' } });
        liveListEl = stk;
        fillBattleLiveArea(stk, sess, ar);
        vp.appendChild(stk);
      });
      bodyEl.appendChild(sc.wrap);

      bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
        ar.active
          ? S.el('button', {
              type: 'button', class: ar.stopAfter ? 'btn-sec grow' : 'btn-pri grow',
              text: ar.stopAfter ? '終了予約を解除して続行' : 'この戦闘で自動周回を終了',
              onclick: tap(function () { window.IC.App.toggleAutoRepeatStop(); renderBattleControls(); })
            })
          : S.el('button', {
              type: 'button', class: 'btn-sec grow', text: '自動周回へ切替',
              onclick: tap(function () { window.IC.App.enableAutoRepeatMidBattle(); renderBattleControls(); })
            }),
        S.el('button', { type: 'button', class: 'btn-dng', text: '撤退', onclick: tap(function () { window.IC.App.exitBattle(); }) })
      ]));
      return;
    }

    // --- 決着後：部隊戦果（自動周回装備内訳＆次のステージへ導線付き！） ---
    const res = sess.result, rw = res.reward;
    const nextStg = res.victory ? window.IC.Stages.getNextStage(sess.mode, sess.stage) : null;

    const sc = window.IC.Scroll.create('battle_result', function (vp) {
      const stk = S.el('div', { class: 'list-stack', style: { gap: '5px' } });

      stk.appendChild(S.el('div', { class: rw.kiwamiDrops.length > 0 ? 'ui-card-kiwami' : 'ui-card-sel', style: { padding: '6px 8px' } }, [
        S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } }, [
          S.el('span', { class: 'stg-title', text: res.victory ? '勝利！' : '敗北', style: { color: res.victory ? '#7ce8ad' : '#eb7a70', fontSize: '16px' } }),
          S.el('span', { class: 'num', text: res.turns + '行動 / 生存' + res.aliveCount + '/' + res.totalAllies + ' / ブレイク' + res.breakCount, style: { fontSize: '10px', color: '#d8ceb8' } })
        ]),
        rw.firstClear ? S.el('div', { text: '初回クリア報酬を獲得！', style: { fontSize: '11px', color: '#f5dc82', fontWeight: '700' } }) : null,
        rw.joinedChar ? S.el('div', { text: '新たな仲間「' + window.IC.Characters.get(rw.joinedChar).name + '」が加入！', style: { fontSize: '12px', color: '#fff3b8', fontWeight: '800' } }) : null,
        res.hint ? S.el('div', { text: '攻略の手がかり：' + res.hint, style: { fontSize: '11px', color: '#f5cb96', marginTop: '2px' } }) : null
      ]));

      if (rw.score !== null) {
        const sd = rw.scoreDetail;
        stk.appendChild(S.el('div', { class: 'ui-card-sel', style: { padding: '6px 8px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' } }, [
            S.el('span', { text: '総力戦 総合スコア', style: { fontWeight: '700', color: '#c8a15a', fontSize: '11.5px' } }),
            S.el('span', { class: 'num', text: rw.score + ' 点' + (rw.isNewBest ? ' 【新記録！】' : ''), style: { fontSize: '15px', fontWeight: '800', color: '#fff3b8' } })
          ]),
          S.el('div', { class: 'num', style: { fontSize: '10px', color: '#d8ceb8', marginTop: '2px' },
            text: '討伐 ' + sd.subjugate + ' ＋ 速攻 ' + sd.speed + ' ＋ 堅守 ' + sd.guard + ' ＋ 戦術 ' + sd.tactic + ' ＋ 一撃 ' + sd.burst })
        ]));
      }

      // 自動周回 累計結果 ＋ 獲得装備の内訳！
      if (ar.summary) {
        const sm = ar.summary;
        const dropEntries = Object.values(sm.dropMap || {}).sort((a, b) => b.quality - a.quality || a.defId.localeCompare(b.defId));
        stk.appendChild(S.el('div', { class: sm.kiwamiCount > 0 ? 'ui-card-kiwami' : 'ui-card', style: { padding: '6px 8px', fontSize: '11px', display: 'flex', flexDirection: 'column', gap: '3px' } }, [
          S.el('div', { style: { fontWeight: '700', color: '#f2dc9f' }, text: '自動周回 累計結果（全' + sm.runs + '戦：' + sm.wins + '勝 ' + sm.losses + '敗）' }),
          S.el('div', { class: 'num', text: '金貨 +' + sm.gold + ' ／ 古鉄 +' + sm.iron + (sm.token ? (' ／ 証 +' + sm.token) : '') }),
          S.el('div', { class: 'num', text: '保管装備 ' + sm.keptDrops + '個 ／ 自動売却 ' + sm.soldCount + '個（金貨+' + sm.soldGold + ' / 古鉄+' + sm.soldIron + '）' }),
          dropEntries.length > 0 ? S.el('div', { class: 'chip-wrap', style: { marginTop: '2px' } }, dropEntries.map((de) => {
            const def = Eq.get(de.defId), q = C.QUALITIES[de.quality], isK = de.quality === 4;
            return S.el('span', { class: 'tag-pill' + (isK ? ' tag-kiwami' : ''), style: { color: q.color, borderColor: q.color } }, [
              isK ? A.icon('ut_crown', 10) : null,
              A.equipIcon(def.id, 13),
              q.badge + ' ' + def.name + (de.count > 1 ? ('×' + de.count) : '')
            ]);
          })) : null
        ]));
      }

      if (res.victory || rw.token > 0) {
        const dropKids = rw.drops.map((dr) => {
          const def = Eq.get(dr.defId), q = C.QUALITIES[dr.quality], isK = dr.quality === 4;
          return S.el('span', { class: 'tag-pill' + (isK ? ' tag-kiwami' : ''), style: { color: q.color, borderColor: q.color } }, [
            isK ? A.icon('ut_crown', 11) : null, A.equipIcon(def.id, 14),
            S.el('span', { text: q.badge + ' ' + def.name })
          ]);
        });
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '5px 8px', display: 'flex', flexDirection: 'column', gap: '3px' } }, [
          S.el('div', { style: { display: 'flex', gap: '10px', flexWrap: 'wrap', fontSize: '11.5px', fontWeight: '700' } }, [
            rw.gold ? S.el('span', { class: 'cur-item', style: { color: '#f5cc58' } }, [A.icon('cu_gold', 13), '金貨 +' + rw.gold]) : null,
            rw.iron ? S.el('span', { class: 'cur-item', style: { color: '#b8c7de' } }, [A.icon('cu_iron', 13), '古鉄 +' + rw.iron]) : null,
            rw.tokenType && rw.token ? S.el('span', { class: 'cur-item' }, [A.icon('cu_' + rw.tokenType, 13), (C.CUR_MAP.get(rw.tokenType)?.name || '証') + ' +' + rw.token]) : null
          ]),
          dropKids.length ? S.el('div', { class: 'chip-wrap' }, dropKids) : null,
          rw.soldCount > 0 ? S.el('div', { class: 'num', style: { fontSize: '10px', color: '#c2b8a3' }, text: '自動売却 ' + rw.soldCount + '個（金貨+' + rw.soldGold + ' / 古鉄+' + rw.soldIron + '）' }) : null
        ]));
      }

      const maxDmg = Math.max(1, ...res.alliesRec.map((a) => a.rec.dmg));
      stk.appendChild(S.el('div', { style: { fontSize: '10.5px', color: '#c8a15a', fontWeight: '700', paddingTop: '2px' }, text: '部隊戦果' }));
      res.alliesRec.forEach((a) => {
        const pct = Math.round((a.rec.dmg / maxDmg) * 100);
        stk.appendChild(S.el('div', { class: 'ui-card', style: { padding: '3px 6px', fontSize: '10.5px' } }, [
          S.el('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '4px' } }, [
            S.el('span', { style: { fontWeight: '700', color: a.alive ? '#efe6d4' : '#9c6e6a' }, text: a.name + (a.alive ? '' : '（倒）') }),
            S.el('span', { class: 'num', style: { color: '#d8ceb8', fontSize: '9.5px' },
              text: '与' + a.rec.dmg + ' 被' + a.rec.taken + (a.rec.heal ? ' 回復' + a.rec.heal : '') + (a.rec.ccCount ? ' 異常' + a.rec.ccCount : '') + (a.rec.breakDmg ? ' 削り' + a.rec.breakDmg : '') })
          ]),
          S.el('div', { class: 'ui-gauge', style: { height: '6px', marginTop: '2px' } }, [
            S.el('div', { class: 'ui-gauge-fill ' + (a.rec.heal > a.rec.dmg ? 'hp' : 'ct'), style: { width: pct + '%' } })
          ])
        ]));
      });
      vp.appendChild(stk);
    });
    bodyEl.appendChild(sc.wrap);

    bodyEl.appendChild(S.el('div', { class: 'tool-row' }, [
      S.el('button', { type: 'button', class: 'btn-sec btn-compact', text: '戻る', onclick: tap(function () { window.IC.App.exitBattle(); }) }),
      S.el('button', { type: 'button', class: 'btn-sec btn-compact grow', text: '再戦', onclick: tap(function () { window.IC.App.startBattle(sess.mode, sess.stage, false); }) }),
      S.el('button', { type: 'button', class: nextStg ? 'btn-sec btn-compact grow' : 'btn-pri btn-compact grow', text: '自動周回', onclick: tap(function () { window.IC.App.startBattle(sess.mode, sess.stage, true); }) }),
      nextStg ? S.el('button', {
        type: 'button', class: 'btn-pri btn-compact grow', text: '次へ',
        onclick: tap(function () {
          if (sess.mode === 'story') { ui.storyArea = nextStg.area; ui.selStageId = nextStg.id; }
          else if (sess.mode === 'arena') { ui.selArenaId = nextStg.id; }
          else if (sess.mode === 'tower') { ui.selTowerId = nextStg.id; }
          window.IC.App.startBattle(sess.mode, nextStg, false);
        })
      }) : null
    ]));
  }

  function setScreen(s) { ui.screen = s; }
  function getUi() { return ui; }

  return Object.freeze({
    init, render, setScreen, getUi, showToast, clearToasts,
    openModal, closeModal, showJoinCelebration, refreshBattleLive
  });
})();
