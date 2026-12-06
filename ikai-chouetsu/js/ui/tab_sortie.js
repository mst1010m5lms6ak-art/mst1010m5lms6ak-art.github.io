/* 異界超越 — Tab 1: 出撃
 * - While fighting / looping: mounts REAL-TIME zero-scroll battle console (IKAI.BATTLE_BAR.mountLiveView)
 * - Standalone shop abolished: each mode header embeds its own Exchange sheet button (IKAI.SHOP_UI.open)
 * - Events: stacked infinite-loop booklet shelf (NO bottom jump grid!) -> 10-tier stages (Ⅰ〜Ⅹ)
 * - Raids: finite Lv.1..Lv.10 selectable (replayable, NO first-clear bonus, rewards scale with Lv)
 * - STRICT: ZERO lore, ZERO innerHTML, ZERO ellipsis, ZERO digit-stars, ZERO meta text! */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;
  var W = IKAI.DATA_WORLD;
  var F = IKAI.FORMULAS;

  var subTab = 'normal';
  var openNormalAreaId = null; // null = smooth horizontal scroll shelf; area.id = 5-stage detail
  var normalShelfIdx = 0;
  var selTower = 'tower_1';
  var selRaidLv = {};          // { [raidId]: 1..10 }
  var openEventId = null;      // null = smooth horizontal scroll shelf; ev.id = 10-tier detail
  var shelfFocusIdx = 0;
  var arenaSearching = false;
  var arenaTimer = 0;
  var arenaPane = 'match';     // 'match' | 'rec' (ZERO-SCROLL 2-tab Arena!)

  var SUBS = [
    { id: 'normal',  label: '通常' },
    { id: 'event',   label: 'イベント' },
    { id: 'arena',   label: '闘技場' },
    { id: 'tower',   label: '塔' },
    { id: 'raid',    label: 'レイド' },
    { id: 'assault', label: '総力戦' }
  ];

  function recBadge(myPow, recPow) {
    var m = F.powerCompareMeta(myPow, recPow);
    return U.h('span', { cls: 'tag-chip num-mono ' + m.cls, text: '推奨 ' + U.fmtNum(recPow) + '（' + m.label + '）' });
  }

  function makeExchangeBtn(mode, label, curId, evId) {
    return U.h('button', {
      type: 'button',
      cls: 'btn-pri btn-xs',
      onClick: function () {
        IKAI.AUDIO.play('tab');
        if (IKAI.SHOP_UI) IKAI.SHOP_UI.open(mode, evId);
      }
    }, [curId ? U.curIcoEl(curId, true) : null, label || '交換']);
  }

  function clearArenaTimer() {
    if (arenaTimer) {
      root.clearTimeout(arenaTimer);
      arenaTimer = 0;
    }
    arenaSearching = false;
  }

  function startArenaSearch(container) {
    clearArenaTimer();
    arenaSearching = true;
    IKAI.AUDIO.play('matchPing');
    render(container);
    var elapsedMs = 900 + Math.floor(Math.random() * 400);
    arenaTimer = root.setTimeout(function () {
      arenaTimer = 0;
      arenaSearching = false;
      IKAI.STATE.rerollArenaMatch();
      IKAI.AUDIO.play('matchFound');
      if (container.isConnected && IKAI.SHELL.getActiveTab() === 'sortie' && !IKAI.ENGINE.isBattleLocked()) {
        render(container);
      }
    }, elapsedMs);
  }

  // Revamped Arena Opponent Detail Sheet — shows full equipped gear (4 slots), active sets, ☆7 tree, gender, 8 stats & skills!
  // ZERO-SCROLL Tabbed Opponent Detail Sheet: [部隊 / 1 / 2 / 3 / 4] + per-member [能力・装備 / 固有・技]
  function openArenaDetailSheet(match) {
    var defs = match.members.map(function (m) { return IKAI.DATA_HEROES.MAP[m.id]; });
    var syns = IKAI.DATA_SYNERGIES.evaluate(defs);
    var tabIdx = 'team'; // 'team' | 0 | 1 | 2 | 3
    var memPane = 'eq';  // 'eq' | 'sk'
    function show() {
      IKAI.SHELL.openSheet('相手部隊：' + match.title, function (box) {
        // 5-way tab strip: 部隊 + 4 opponent members
        var tabs = [['team', '部隊']].concat(match.members.map(function (mm, i) {
          var d = IKAI.DATA_HEROES.MAP[mm.id];
          return [i, d ? d.name : String(i + 1)];
        }));
        box.appendChild(U.h('div', { cls: 'arena-mem-tabs', style: { flex: '0 0 auto' } }, tabs.map(function (tb) {
          return U.h('button', {
            type: 'button',
            cls: 'btn-sec btn-xs' + (tabIdx === tb[0] ? ' is-active' : ''),
            style: { padding: '2px 2px', fontSize: '9px', minHeight: '24px' },
            text: tb[1],
            onClick: function () { IKAI.AUDIO.play('tap'); tabIdx = tb[0]; show(); }
          });
        })));

        var body = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '5px', overflow: 'hidden' } });

        if (tabIdx === 'team') {
          body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '6px 8px', flex: '0 0 auto' } }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('strong', { cls: 'txt-gold', style: { fontSize: '10.5px' }, text: match.emblem + ' ・ ' + match.callSign }),
              U.h('span', { cls: 'num-mono txt-warn', style: { fontSize: '10.5px', fontWeight: '800' }, text: '推定戦力 ' + U.fmtNum(match.power) })
            ]),
            U.h('div', { cls: 'row-wrap', style: { marginTop: '4px', gap: '3px' } },
              syns.length ? syns.slice(0, 4).map(function (s) { return U.h('span', { cls: 'tag-chip', style: { fontSize: '8px', padding: '0 4px' }, text: s.name + '（' + s.statDesc + '）' }); })
                          : [U.h('span', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '発動シナジーなし' })]
            )
          ]));

          var mGrid = U.h('div', { cls: 'grid-2', style: { flex: '1 1 0', minHeight: '0', gap: '5px', gridTemplateRows: 'repeat(2, minmax(0, 1fr))' } });
          match.members.forEach(function (mm, mi) {
            var d = IKAI.DATA_HEROES.MAP[mm.id];
            var mEq = mm.equip || {};
            var mTree = mm.tree || [];
            var cs = F.calcHeroStats(null, mm.id, mi, syns, { stars: mm.stars, equip: mEq, tree: mTree });
            var setTxt = cs.activeSets.length ? cs.activeSets.map(function (as) { return as.name + '(' + as.pieces + ')'; }).join(' ') : 'セットなし';
            mGrid.appendChild(U.h('button', {
              type: 'button',
              cls: 'cx-panel arena-sum-card',
              onClick: function () { IKAI.AUDIO.play('tap'); tabIdx = mi; show(); }
            }, [
              U.makeUnitThumb('hero', d.id, 'unit-thumb--sm', 0, { skinId: 'default' }),
              U.h('div', { style: { flex: '1 1 0', minWidth: '0', textAlign: 'left' } }, [
                U.h('div', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
                  U.h('strong', { style: { fontSize: '11px', color: 'var(--text-main)' }, text: d.name }),
                  U.genderChip(d.gender, true)
                ]),
                U.h('div', { style: { marginTop: '1px' } }, U.starsEl(mm.stars)),
                U.h('div', { cls: 'row-wrap', style: { gap: '2px', marginTop: '2px', fontSize: '8px', alignItems: 'center' } }, [
                  U.elIcoEl(d.el, true),
                  U.h('span', { cls: 'txt-sub', text: C.CLASS_MAP[d.cls].name }),
                  U.h('span', { cls: 'num-mono ' + (mTree.length ? 'txt-ok' : 'txt-dim'), text: '木' + mTree.length + '/7' })
                ]),
                U.h('div', { cls: 'txt-ok', style: { fontSize: '7.8px', marginTop: '1px', lineHeight: '1.15' }, text: setTxt })
              ])
            ]));
          });
          body.appendChild(mGrid);
        } else {
          var mm = match.members[tabIdx] || match.members[0];
          var d = IKAI.DATA_HEROES.MAP[mm.id];
          var mEq = mm.equip || {};
          var mTree = mm.tree || [];
          var cs = F.calcHeroStats(null, mm.id, tabIdx, syns, { stars: mm.stars, equip: mEq, tree: mTree });
          var sc = match.scale;

          body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '5px 7px', flex: '0 0 auto' } }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '7px', alignItems: 'center', flexWrap: 'nowrap' } }, [
              U.makeUnitThumb('hero', d.id, 'unit-thumb--sm', 0, { skinId: 'default' }),
              U.h('div', { style: { flex: '1 1 0', minWidth: '0' } }, [
                U.h('div', { cls: 'row-between', style: { gap: '3px' } }, [
                  U.h('span', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
                    U.h('strong', { style: { fontSize: '12.5px' }, text: d.name }),
                    U.starsEl(mm.stars),
                    U.genderChip(d.gender, true)
                  ]),
                  U.h('span', { cls: 'tag-chip num-mono ' + (mTree.length > 0 ? 'txt-ok' : 'txt-dim'), style: { fontSize: '8.5px' }, text: 'ツリー ' + mTree.length + '/' + IKAI.CONFIG.TREE_MAX_POINTS })
                ]),
                U.h('div', { cls: 'row-wrap', style: { gap: '2.5px', marginTop: '2px' } }, [
                  U.h('span', { cls: 'tag-chip tag-chip--el el-' + d.el, style: { fontSize: '8px', padding: '0 4px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
                  U.h('span', { cls: 'tag-chip', style: { fontSize: '8px', padding: '0 4px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
                  U.h('span', { cls: 'tag-chip', style: { fontSize: '8px', padding: '0 4px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name]),
                  d.isBike ? U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '8px', padding: '0 3px' }, text: '二輪' }) : null,
                  d.isCar ? U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '8px', padding: '0 3px' }, text: '車両' }) : null
                ])
              ])
            ])
          ]));

          body.appendChild(U.h('div', { cls: 'grid-2', style: { gap: '4px', flex: '0 0 auto' } }, [
            ['eq', '能力・装備'],
            ['sk', '固有・技']
          ].map(function (mp) {
            return U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (memPane === mp[0] ? ' is-gold' : ''),
              style: { minHeight: '22px', fontSize: '9.5px' },
              text: mp[1],
              onClick: function () { IKAI.AUDIO.play('tap'); memPane = mp[0]; show(); }
            });
          })));

          if (memPane === 'eq') {
            body.appendChild(U.h('div', { cls: 'stat-mini-grid num-mono', style: { margin: '0', flex: '0 0 auto', gap: '2.5px' } }, [
              U.h('div', { cls: 'stat-mini-cell', text: 'HP ' + U.fmtNum(cs.hp * sc * 1.05) }),
              U.h('div', { cls: 'stat-mini-cell', text: '攻 ' + U.fmtNum(cs.atk * sc * 0.92) }),
              U.h('div', { cls: 'stat-mini-cell', text: '魔 ' + U.fmtNum(cs.mag * sc * 0.92) }),
              U.h('div', { cls: 'stat-mini-cell', text: '速 ' + cs.spd }),
              U.h('div', { cls: 'stat-mini-cell', text: '防 ' + U.fmtNum(cs.def * sc * 0.92) }),
              U.h('div', { cls: 'stat-mini-cell', text: '魔防 ' + U.fmtNum(cs.mdef * sc * 0.92) }),
              U.h('div', { cls: 'stat-mini-cell', text: '会 ' + U.fmtPct(cs.crit) }),
              U.h('div', { cls: 'stat-mini-cell', text: '破 ' + cs.brk })
            ]));

            var eqCells = C.EQUIP_SLOTS.map(function (sl) {
              var inst = mEq[sl.id];
              var ed = inst && IKAI.DATA_EQUIP.MAP[inst.id];
              var q = inst && C.QUALITIES[inst.quality];
              if (!inst || !ed || !q) {
                return U.h('div', { cls: 'arena-eq-item txt-dim' }, [
                  U.icoEl(sl.ico[0], sl.ico[1], true),
                  U.h('span', { text: sl.name + '：なし' })
                ]);
              }
              return U.h('div', { cls: 'arena-eq-item', style: { borderColor: q.id === 4 ? 'var(--brass)' : '#354769' } }, [
                U.equipIconEl(sl.idx, ed.ico, inst.quality),
                U.h('div', { style: { flex: '1 1 0', minWidth: '0', lineHeight: '1.18' } }, [
                  U.h('div', { style: { color: q.color, fontSize: '9.5px', fontWeight: '700' }, text: ed.name }),
                  U.h('div', { style: { fontSize: '8px', color: '#cfd8eb' }, text: '[' + q.name + '] ' + (q.canBreak ? U.starsText(inst.stars) : '突破不可') })
                ])
              ]);
            });
            body.appendChild(U.h('div', { cls: 'arena-eq-grid', style: { flex: '1 1 0', minHeight: '0', marginTop: '0', gridTemplateRows: 'repeat(2, minmax(0, 1fr))', gap: '4px' } }, eqCells));
            body.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '3px 7px', fontSize: '9px', flex: '0 0 auto' } }, [
              cs.activeSets.length
                ? U.h('span', { cls: 'txt-ok', text: '発動セット：' + cs.activeSets.map(function (as) { return as.name + '(' + as.pieces + ')'; }).join(' ／ ') })
                : U.h('span', { cls: 'txt-dim', text: '発動セットなし' })
            ]));
          } else {
            body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '4px 7px', fontSize: '9.2px', flex: '0 0 auto', lineHeight: '1.25' } }, [
              U.h('strong', { cls: 'txt-gold', text: '固有・' + d.ability.name + '：' }),
              U.h('span', { cls: 'txt-sub', text: d.ability.desc })
            ]));
            var skW = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(3, minmax(0, 1fr))', gap: '3px' } });
            d.skills.forEach(function (sk, si) {
              skW.appendChild(U.h('div', { cls: 'cx-skill-card' + (si === 2 ? ' is-ult' : ''), style: { padding: '3px 7px', gap: '1px' } }, [
                U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
                  U.h('strong', { cls: si === 2 ? 'txt-gold' : '', style: { fontSize: '9.5px' }, text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + ' ' + sk.name }),
                  U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '8px', flexShrink: '0' }, text: (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : '') + ' 待機' + sk.ct })
                ]),
                U.h('div', { cls: 'txt-sub', style: { fontSize: '8.5px', lineHeight: '1.2' }, text: sk.desc })
              ]));
            });
            body.appendChild(skW);
          }
        }

        box.appendChild(body);
        box.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', style: { width: '100%', flex: '0 0 auto' }, text: '挑戦する',
          onClick: function () {
            IKAI.AUDIO.play('tap');
            IKAI.SHELL.closeSheet();
            IKAI.ENGINE.startArena(match);
          }
        }));
      }, null, { noScroll: true });
    }
    show();
  }

  // Overlapping Rich Cover-Flow Horizontal Shelf — silky continuous rAF interpolation, NO clickable diamond dots!
  function mountSmoothShelf(container, opts) {
    var items = opts.items;
    var len = items.length;
    var focusIdx = Math.max(0, Math.min(len - 1, opts.initialIdx || 0));

    var wrap = U.h('div', { cls: 'ev-deck-wrap' });
    var hdTitle = U.h('strong', { cls: 'txt-gold', style: { fontSize: '12px' } });
    var exBtnHolder = U.h('div', {});
    var railThumb = U.h('div', { cls: 'shelf-rail-thumb', style: { width: (100 / Math.max(1, len)).toFixed(2) + '%' } });

    function syncHeader(idx) {
      focusIdx = Math.max(0, Math.min(len - 1, idx));
      if (opts.onFocusChange) opts.onFocusChange(focusIdx);
      hdTitle.textContent = opts.titlePrefix + '（' + (focusIdx + 1) + ' / ' + len + '）';
      U.clearEl(exBtnHolder);
      var btn = opts.renderHeaderBtn(items[focusIdx], focusIdx);
      if (btn) exBtnHolder.appendChild(btn);
      for (var c = 0; c < cardEls.length; c++) {
        cardEls[c].classList.toggle('is-center', c === focusIdx);
        cardEls[c].classList.toggle('is-side', c !== focusIdx);
      }
      railThumb.style.left = ((focusIdx / Math.max(1, len)) * 100).toFixed(2) + '%';
    }

    wrap.appendChild(U.h('div', { cls: 'row-between', style: { width: '100%', flex: '0 0 auto' } }, [
      hdTitle,
      exBtnHolder
    ]));

    var track = U.h('div', { cls: 'shelf-track', role: 'list', 'aria-label': opts.titlePrefix });
    var leadSpacer = U.h('div', { cls: 'shelf-spacer', 'aria-hidden': 'true' });
    var tailSpacer = U.h('div', { cls: 'shelf-spacer', 'aria-hidden': 'true' });
    track.appendChild(leadSpacer);

    var cardEls = [];
    var veilEls = [];
    var suppressClick = false;
    var inertiaRaf = 0;
    var scrollRaf = 0;

    function scrollToCard(idx, smooth) {
      var el = cardEls[idx];
      if (!el) return;
      var target = el.offsetLeft - Math.round((track.clientWidth - el.offsetWidth) * 0.5);
      if (smooth) track.scrollTo({ left: Math.max(0, target), behavior: 'smooth' });
      else track.scrollLeft = Math.max(0, target);
    }

    function updateCoverFlow() {
      scrollRaf = 0;
      if (!cardEls.length) return;
      var vw = Math.max(1, track.clientWidth);
      var mid = track.scrollLeft + vw * 0.5;
      var stepSpan = Math.max(120, (cardEls[0].offsetWidth || 220) - 42);
      var best = focusIdx;
      var bestDist = Infinity;
      for (var i = 0; i < cardEls.length; i++) {
        var el = cardEls[i];
        var cm = el.offsetLeft + el.offsetWidth * 0.5;
        var delta = cm - mid;
        var ad = Math.abs(delta);
        if (ad < bestDist) { bestDist = ad; best = i; }
        var norm = Math.max(-2.2, Math.min(2.2, delta / stepSpan));
        var an = Math.abs(norm);
        var sc = Math.max(0.78, 1.0 - an * 0.14);
        var ty = Math.round(an * 10);
        var rotY = Math.max(-22, Math.min(22, -norm * 16));
        var zIdx = Math.round(100 - an * 30);
        var op = Math.max(0.56, 1.0 - an * 0.24);
        el.style.zIndex = String(zIdx);
        el.style.opacity = op.toFixed(3);
        el.style.transform = 'translate3d(0,' + ty + 'px,0) rotateY(' + rotY.toFixed(1) + 'deg) scale(' + sc.toFixed(3) + ')';
        if (veilEls[i]) veilEls[i].style.opacity = Math.min(0.62, an * 0.44).toFixed(3);
      }
      if (best !== focusIdx) syncHeader(best);
      var maxScroll = Math.max(1, track.scrollWidth - track.clientWidth);
      var prog = Math.max(0, Math.min(1, track.scrollLeft / maxScroll));
      var thumbW = 100 / Math.max(1, len);
      railThumb.style.left = (prog * (100 - thumbW)).toFixed(2) + '%';
    }

    items.forEach(function (it, idx) {
      var card = opts.buildCard(it, idx, function () {
        if (suppressClick) { suppressClick = false; return; }
        if (idx !== focusIdx) {
          IKAI.AUDIO.play('tap');
          scrollToCard(idx, true);
          syncHeader(idx);
          return;
        }
        opts.onOpen(it, idx);
      });
      var veil = U.h('span', { cls: 'shelf-card-veil', 'aria-hidden': 'true' });
      var accent = (it && it.accent) ? it.accent : '#d8b468';
      card.appendChild(U.h('span', { cls: 'shelf-card-spine', style: { background: 'linear-gradient(180deg,' + accent + ',rgba(14,10,6,0.72) 55%,' + accent + ')' }, 'aria-hidden': 'true' }));
      card.appendChild(U.h('span', { cls: 'shelf-card-foil', 'aria-hidden': 'true' }));
      card.appendChild(veil);
      card.setAttribute('role', 'listitem');
      cardEls.push(card);
      veilEls.push(veil);
      track.appendChild(card);
    });
    track.appendChild(tailSpacer);

    track.addEventListener('scroll', function () {
      if (!scrollRaf) scrollRaf = root.requestAnimationFrame(updateCoverFlow);
    }, { passive: true });

    track.addEventListener('wheel', function (e) {
      if (Math.abs(e.deltaY) > Math.abs(e.deltaX) && e.deltaY !== 0) {
        e.preventDefault();
        track.scrollLeft += e.deltaY * 0.85;
        if (!scrollRaf) scrollRaf = root.requestAnimationFrame(updateCoverFlow);
      }
    }, { passive: false });

    var dragging = false, capturedId = null, startX = 0, startScroll = 0, lastX = 0, lastT = 0, vel = 0, movedDist = 0;
    function stopInertia() { if (inertiaRaf) { root.cancelAnimationFrame(inertiaRaf); inertiaRaf = 0; } }

    track.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') { stopInertia(); return; }
      if (e.button && e.button !== 0) return;
      stopInertia();
      dragging = true; capturedId = null; movedDist = 0;
      startX = lastX = e.clientX;
      startScroll = track.scrollLeft;
      lastT = root.performance ? root.performance.now() : Date.now();
      vel = 0;
    });
    track.addEventListener('pointermove', function (e) {
      if (!dragging) return;
      var dx = e.clientX - startX;
      movedDist = Math.max(movedDist, Math.abs(dx));
      if (movedDist >= 6 && capturedId === null) {
        track.classList.add('is-dragging');
        if (track.setPointerCapture) { try { track.setPointerCapture(e.pointerId); capturedId = e.pointerId; } catch (err) {} }
      }
      if (movedDist < 6) return;
      track.scrollLeft = startScroll - dx;
      var now = root.performance ? root.performance.now() : Date.now();
      var dt = Math.max(1, now - lastT);
      vel = vel * 0.35 + ((lastX - e.clientX) / dt) * 0.65;
      lastX = e.clientX; lastT = now;
      if (!scrollRaf) scrollRaf = root.requestAnimationFrame(updateCoverFlow);
    });
    function endDrag() {
      if (!dragging) return;
      dragging = false;
      if (capturedId !== null && track.releasePointerCapture) { try { track.releasePointerCapture(capturedId); } catch (err) {} }
      capturedId = null;
      if (movedDist < 6) return;
      suppressClick = true;
      root.setTimeout(function () { suppressClick = false; }, 140);
      var v = vel * 16;
      if (Math.abs(v) > 0.6) {
        var tick = function () {
          track.scrollLeft += v;
          v *= 0.93;
          updateCoverFlow();
          if (Math.abs(v) > 0.35) inertiaRaf = root.requestAnimationFrame(tick);
          else {
            inertiaRaf = 0;
            track.classList.remove('is-dragging');
            updateCoverFlow();
            scrollToCard(focusIdx, true);
          }
        };
        inertiaRaf = root.requestAnimationFrame(tick);
      } else {
        track.classList.remove('is-dragging');
        updateCoverFlow();
        scrollToCard(focusIdx, true);
      }
    }
    track.addEventListener('pointerup', endDrag);
    track.addEventListener('pointercancel', endDrag);

    // Non-interactive sleek scroll position rail (clickable diamond dots REMOVED!)
    var railBar = U.h('div', { cls: 'shelf-rail-bar', 'aria-hidden': 'true' }, [railThumb]);
    wrap.appendChild(track);
    wrap.appendChild(railBar);
    container.appendChild(wrap);
    syncHeader(focusIdx);

    root.requestAnimationFrame(function () {
      var cardW = cardEls[0] ? cardEls[0].offsetWidth : 228;
      var pad = Math.max(36, Math.round((track.clientWidth - cardW) * 0.5) + 26);
      leadSpacer.style.flexBasis = pad + 'px';
      tailSpacer.style.flexBasis = pad + 'px';
      scrollToCard(focusIdx, false);
      updateCoverFlow();
    });
  }

  // Normal 6 Areas — Smooth Horizontal Scroll Shelf (unified with 異界の記録棚!)
  function renderNormalShelf(container, st) {
    mountSmoothShelf(container, {
      items: W.NORMAL_AREAS,
      initialIdx: normalShelfIdx,
      titlePrefix: '通常エリア',
      onFocusChange: function (idx) { normalShelfIdx = idx; },
      renderHeaderBtn: function () { return makeExchangeBtn('medal', 'メダル交換', 'medal'); },
      onOpen: function (ar) {
        var unlocked = IKAI.STATE.isStageUnlocked(ar.stages[0]);
        if (!unlocked) {
          IKAI.AUDIO.play('tap');
          IKAI.SHELL.toast('第' + (ar.num - 1) + '章のBOSSを制覇すると解放されます');
          return;
        }
        IKAI.AUDIO.play('tap');
        openNormalAreaId = ar.id;
        render(container);
      },
      buildCard: function (ar, idx, onTap) {
        var unlocked = IKAI.STATE.isStageUnlocked(ar.stages[0]);
        var bDef = IKAI.DATA_BOSSES.MAP[ar.bossId];
        var hDef = IKAI.DATA_HEROES.MAP[ar.rewardHero];
        var sDef = IKAI.DATA_EQUIP.SET_MAP[ar.setId];
        var clrCnt = ar.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;
        var ownedH = Boolean(st.heroes[ar.rewardHero]);
        return U.h('button', {
          type: 'button',
          cls: 'shelf-card' + (!unlocked ? ' is-locked-unit' : ''),
          style: { background: ar.coverBg },
          onClick: onTap
        }, [
          U.h('div', { style: { width: '100%' } }, [
            U.h('div', { cls: 'row-between', style: { marginBottom: '3px' } }, [
              U.h('span', { cls: 'tag-chip', style: { borderColor: ar.accent, color: '#fff8e8' }, text: '第' + ar.num + '章' }),
              U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= ar.stages.length ? 'txt-ok' : ''), text: unlocked ? (clrCnt + '/' + ar.stages.length) : '未解放' })
            ]),
            U.h('div', { style: { fontWeight: '800', fontSize: '13.5px', color: '#fffaf0', lineHeight: '1.22' }, text: ar.name }),
            U.h('div', { style: { fontSize: '9.5px', color: '#dce2f0', lineHeight: '1.25', marginTop: '2px' }, text: ar.tagline || '' })
          ]),
          U.h('div', { cls: 'shelf-hero-stage' }, [
            U.makeUnitThumb('boss', ar.bossId, 'unit-thumb--boss-lg'),
            U.h('div', { cls: 'shelf-reward-mini' }, [
              U.makeUnitThumb('hero', ar.rewardHero, 'unit-thumb--xs'),
              U.h('span', { cls: 'shelf-reward-name', style: { color: ownedH ? '#7ef2ab' : '#ffe082' }, text: hDef.name + (ownedH ? '済' : '') })
            ])
          ]),
          U.h('div', { cls: 'shelf-card-prog' }, [
            U.h('div', { cls: 'shelf-card-prog-fill', style: { width: Math.round((clrCnt / Math.max(1, ar.stages.length)) * 100) + '%' } })
          ]),
          U.h('div', { cls: 'row-between', style: { width: '100%', paddingTop: '4px', marginTop: '3px', borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: '10px' } }, [
            U.h('span', { style: { color: '#fff2cc' }, text: sDef ? sDef.name + '系列' : '' }),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px', alignItems: 'center' } }, [
              bDef ? U.elIcoEl(bDef.el, true) : null,
              U.h('span', { cls: 'shelf-open-cue', text: unlocked ? '開く' : '鍵' })
            ])
          ])
        ]);
      }
    });
  }

  // Opened Normal Area 5-Stage Detail
  function renderNormalDetail(box, st, myPow, container) {
    var area = W.NORMAL_AREAS[0];
    for (var i = 0; i < W.NORMAL_AREAS.length; i++) {
      if (W.NORMAL_AREAS[i].id === openNormalAreaId) { area = W.NORMAL_AREAS[i]; break; }
    }
    var setDef = IKAI.DATA_EQUIP.SET_MAP[area.setId];
    var rewardH = IKAI.DATA_HEROES.MAP[area.rewardHero];
    var bossDefH = IKAI.DATA_BOSSES.MAP[area.bossId];
    var bossCleared = Boolean(st.progress.clearedStages[area.id + '_5']);
    var clrCnt = area.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;

    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '◀ エリア一覧へ',
        onClick: function () { IKAI.AUDIO.play('tap'); openNormalAreaId = null; render(container); }
      }),
      makeExchangeBtn('medal', 'メダル交換', 'medal')
    ]));

    box.appendChild(U.h('div', {
      cls: 'ev-cover-hero',
      style: { background: area.coverBg }
    }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', area.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginBottom: '2px' } }, [
            U.h('span', { cls: 'tag-chip', style: { borderColor: area.accent, color: '#fff8eb' }, text: '第' + area.num + '章' }),
            U.starsEl(area.stars),
            U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= 5 ? 'txt-ok' : ''), text: clrCnt + '/5 制覇' })
          ]),
          U.h('strong', { style: { fontSize: '14px', color: '#fff9ec' }, text: area.name }),
          U.h('div', { style: { fontSize: '10px', color: '#dce2f0', marginTop: '1px' }, text: '装備：' + setDef.name + '系列 ／ BOSS：' + bossDefH.name })
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '5px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '10.5px' } }, [
        U.h('span', { cls: bossCleared ? 'txt-ok' : 'txt-gold', text: '初回加入：' + rewardH.name + (bossCleared ? '（済）' : '') }),
        U.h('span', { cls: 'txt-sub', style: { fontSize: '10px' }, text: '全5戦場' })
      ])
    ]));

    if (area.recHeroes) box.appendChild(U.makeRecStrip(area.recHeroes, area.recNote, true));

    area.stages.forEach(function (stage) {
      var unlocked = IKAI.STATE.isStageUnlocked(stage);
      var cleared = Boolean(st.progress.clearedStages[stage.id]);
      var recPow = F.calcStageRecPower(stage);
      var bossDef = stage.isBossStage ? IKAI.DATA_BOSSES.MAP[stage.bossId] : null;
      var foeLead = bossDef || IKAI.DATA_ENEMIES.MAP[stage.waves[2].foes[0]];
      box.appendChild(U.h('div', {
        cls: 'card-item' + (stage.isBossStage ? ' is-boss' : '') + (!unlocked ? ' is-locked-unit' : '')
      }, [
        stage.isBossStage
          ? U.makeUnitThumb('boss', stage.bossId, 'unit-thumb--boss')
          : U.makeUnitThumb('enemy', stage.waves[2].foes[0]),
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            foeLead ? U.elIcoEl(foeLead.el, true) : null,
            U.h('span', { cls: 'card-name', text: stage.shortName }),
            stage.isBossStage ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
            U.starsEl(stage.stars),
            cleared ? U.h('span', { cls: 'tag-chip txt-ok', text: '制覇' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            recBadge(myPow, recPow),
            U.h('span', { cls: 'num-mono', text: '金貨 ' + U.fmtNum(stage.gold) }),
            U.h('span', { cls: 'txt-ok num-mono', text: 'メダル +' + stage.medalAuto })
          ]),
          bossDef ? U.h('div', { cls: 'txt-warn', style: { fontSize: '10px' }, text: 'BOSS：' + bossDef.name }) : null
        ]),
        U.h('button', {
          type: 'button',
          cls: (stage.isBossStage ? 'btn-pri' : 'btn-sec') + ' btn-sm',
          disabled: !unlocked,
          text: unlocked ? '出撃' : '未解放',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); }
        })
      ]));
    });
  }

  // Event 8 Chapters — Smooth Horizontal Scroll Booklet Shelf (NO prev/next buttons, NO bottom jump grid!)
  function renderEventShelf(container, st) {
    mountSmoothShelf(container, {
      items: W.EVENTS,
      initialIdx: shelfFocusIdx,
      titlePrefix: '異界の記録棚',
      onFocusChange: function (idx) { shelfFocusIdx = idx; },
      renderHeaderBtn: function (ev) { return makeExchangeBtn('event', ev.curName + '交換', ev.curId, ev.id); },
      onOpen: function (ev) {
        IKAI.AUDIO.play('tap');
        openEventId = ev.id;
        render(container);
      },
      buildCard: function (ev, idx, onTap) {
        var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
        var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
        var bal = st.currencies[ev.curId] || 0;
        var clrCnt = ev.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;
        var ownedH = Boolean(st.heroes[ev.heroId]);
        return U.h('button', {
          type: 'button',
          cls: 'shelf-card',
          style: { background: ev.coverBg },
          onClick: onTap
        }, [
          U.h('div', { style: { width: '100%' } }, [
            U.h('div', { cls: 'row-between', style: { marginBottom: '3px' } }, [
              U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8e8' }, text: ev.kind }),
              U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= ev.stages.length ? 'txt-ok' : ''), text: clrCnt + '/' + ev.stages.length })
            ]),
            U.h('div', { style: { fontWeight: '800', fontSize: '13.5px', color: '#fffaf0', lineHeight: '1.22' }, text: ev.name }),
            U.h('div', { style: { fontSize: '9.5px', color: '#dce2f0', lineHeight: '1.25', marginTop: '2px' }, text: ev.tagline })
          ]),
          U.h('div', { cls: 'shelf-hero-stage' }, [
            U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss-lg'),
            U.h('div', { cls: 'shelf-reward-mini' }, [
              U.makeUnitThumb('hero', ev.heroId, 'unit-thumb--xs'),
              U.h('span', { cls: 'shelf-reward-name', style: { color: ownedH ? '#7ef2ab' : '#ffe082' }, text: hDef.name + (ownedH ? '済' : '') })
            ])
          ]),
          U.h('div', { cls: 'shelf-card-prog' }, [
            U.h('div', { cls: 'shelf-card-prog-fill', style: { width: Math.round((clrCnt / Math.max(1, ev.stages.length)) * 100) + '%' } })
          ]),
          U.h('div', { cls: 'row-between', style: { width: '100%', paddingTop: '4px', marginTop: '3px', borderTop: '1px solid rgba(255,255,255,0.2)', fontSize: '10px' } }, [
            U.h('span', { cls: 'row-wrap num-mono', style: { gap: '3px', color: '#fff2cc' } }, [
              U.curIcoEl(ev.curId, true),
              ev.curName + ' ' + U.fmtNum(bal)
            ]),
            U.h('span', { cls: 'row-wrap', style: { gap: '2px', alignItems: 'center' } }, [
              U.elIcoEl(bDef.el, true),
              U.h('span', { cls: 'shelf-open-cue', text: '開く' })
            ])
          ])
        ]);
      }
    });
  }

  // Opened Event 10-Tier Stage Detail (Ⅰ〜Ⅹ)
  function renderEventDetail(box, st, myPow, container) {
    var ev = W.EVENT_MAP[openEventId];
    var bDef = IKAI.DATA_BOSSES.MAP[ev.bossId];
    var hDef = IKAI.DATA_HEROES.MAP[ev.heroId];
    var sDef = IKAI.DATA_EQUIP.SET_MAP[ev.setId];
    var bal = st.currencies[ev.curId] || 0;
    var ownedH = Boolean(st.heroes[ev.heroId]);
    var clrCnt = ev.stages.filter(function (sg) { return Boolean(st.progress.clearedStages[sg.id]); }).length;

    box.appendChild(U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } }, [
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', text: '◀ 記録棚へ',
        onClick: function () { IKAI.AUDIO.play('tap'); openEventId = null; render(container); }
      }),
      makeExchangeBtn('event', ev.curName + '交換', ev.curId, ev.id)
    ]));

    box.appendChild(U.h('div', {
      cls: 'ev-cover-hero',
      style: { background: ev.coverBg }
    }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', ev.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
          U.h('div', { cls: 'row-wrap', style: { gap: '4px', marginBottom: '2px' } }, [
            U.h('span', { cls: 'tag-chip', style: { borderColor: ev.accent, color: '#fff8eb' }, text: ev.kind }),
            U.starsEl(ev.stars),
            U.h('span', { cls: 'tag-chip num-mono ' + (clrCnt >= ev.stages.length ? 'txt-ok' : ''), text: clrCnt + '/10 制覇' })
          ]),
          U.h('strong', { style: { fontSize: '14px', color: '#fff9ec' }, text: ev.name }),
          U.h('div', { style: { fontSize: '10px', color: '#dce2f0', marginTop: '1px' }, text: '装備：' + sDef.name + ' ／ BOSS：' + bDef.name })
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '5px', paddingTop: '4px', borderTop: '1px solid rgba(255,255,255,0.18)', fontSize: '10.5px' } }, [
        U.h('span', { cls: 'row-wrap num-mono', style: { gap: '3px' } }, [
          U.curIcoEl(ev.curId, true),
          ev.curName + ' ',
          U.h('strong', { cls: 'txt-gold', text: U.fmtNum(bal) })
        ]),
        U.h('span', { cls: ownedH ? 'txt-ok' : 'txt-gold', text: '仲間：' + hDef.name + (ownedH ? '（済）' : '') })
      ])
    ]));

    var grid = U.h('div', { cls: 'ev-tier-grid' });
    ev.stages.forEach(function (stage) {
      var unlocked = IKAI.STATE.isStageUnlocked(stage);
      var cleared = Boolean(st.progress.clearedStages[stage.id]);
      var recPow = F.calcStageRecPower(stage);
      var cmp = F.powerCompareMeta(myPow, recPow);
      var lbl = '段階 ' + (stage.tierLabel || stage.tier);
      grid.appendChild(U.h('button', {
        type: 'button',
        cls: 'ev-tier-btn' + (stage.isBossStage ? ' is-boss' : '') + (!unlocked ? ' is-locked' : ''),
        disabled: !unlocked,
        onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(stage); }
      }, [
        U.h('div', { cls: 'row-between', style: { width: '100%', gap: '2px' } }, [
          U.h('span', { cls: 'row-wrap', style: { gap: '3px', fontWeight: '800', fontSize: '11.5px', color: '#fff6e0' } }, [
            !unlocked ? U.icoEl(10, 1, true) : U.elIcoEl(bDef.el, true),
            lbl
          ]),
          stage.isBossStage
            ? U.h('span', { cls: 'tag-chip tag-chip--boss', style: { padding: '0 4px', fontSize: '8.5px' }, text: stage.tier === 10 ? 'BOSSⅡ' : 'BOSS' })
            : (cleared ? U.h('span', { cls: 'txt-ok', style: { fontSize: '9.5px', fontWeight: '800' }, text: '済' }) : null)
        ]),
        U.h('div', { cls: 'row-between', style: { width: '100%', fontSize: '9.5px' } }, [
          U.h('span', { cls: 'num-mono ' + cmp.cls, text: '推奨 ' + U.fmtNum(recPow) }),
          stage.isBossStage && cleared ? U.h('span', { cls: 'txt-ok', style: { fontWeight: '800' }, text: '済' }) : U.starsEl(stage.stars)
        ]),
        U.h('div', { cls: 'row-between num-mono', style: { width: '100%', fontSize: '9.5px', color: '#dce4f5' } }, [
          U.h('span', { cls: 'row-wrap txt-gold', style: { gap: '2px' } }, [U.curIcoEl(ev.curId, true), '+' + stage.eventCur]),
          U.h('span', { cls: 'txt-dim', text: '金' + U.fmtNum(stage.gold) + ' 枚+' + stage.medalAuto })
        ])
      ]));
    });
    if (ev.recHeroes) box.appendChild(U.makeRecStrip(ev.recHeroes, ev.recNote, true));
    box.appendChild(grid);
  }

  // Solo Matchmaking Arena
  function renderArenaNoScroll(container, st, myPow) {
    var pane = U.h('div', { cls: 'ns-pane', style: { gap: '5px', padding: '5px 8px 6px' } });

    pane.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '5px 9px', marginBottom: '0', flex: '0 0 auto' } }, [
      U.h('span', { cls: 'row-wrap num-mono', style: { gap: '4px', fontWeight: '700', color: 'var(--text-gold)', fontSize: '11.5px' } }, [
        U.curIcoEl('arena', true),
        '勲章 ' + U.fmtNum(st.currencies.arena) + ' ／ ' + U.fmtNum(st.stats.arenaWins) + '勝'
      ]),
      makeExchangeBtn('arena', '闘技交換', 'arena')
    ]));

    // 2-way switch: 対戦 / おすすめ (eliminates vertical scroll completely on 375x812!)
    pane.appendChild(U.h('div', { cls: 'grid-2', style: { gap: '4px', flex: '0 0 auto' } }, [
      ['match', '対戦'],
      ['rec',   'おすすめ・自軍']
    ].map(function (ap) {
      return U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs' + (arenaPane === ap[0] ? ' is-active' : ''),
        text: ap[1],
        onClick: function () { IKAI.AUDIO.play('tap'); arenaPane = ap[0]; render(container); }
      });
    })));

    var body = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', gap: '4px', overflow: 'hidden' } });

    if (arenaPane === 'rec') {
      if (W.ARENA_REC) {
        var recEl = U.makeRecStrip(W.ARENA_REC.recHeroes, W.ARENA_REC.recNote, false);
        recEl.classList.add('rec-strip--arena');
        body.appendChild(recEl);
      }
      var myDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
      var mySyns = IKAI.DATA_SYNERGIES.evaluate(myDefs);
      body.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '4px 7px', flex: '0 0 auto' } }, [
        U.h('div', { cls: 'row-between', style: { marginBottom: '3px' } }, [
          U.h('strong', { cls: 'txt-gold', style: { fontSize: '9.5px' }, text: '現在の自軍シナジー（' + mySyns.length + '）' }),
          U.h('span', { cls: 'num-mono txt-ok', style: { fontSize: '9.5px', fontWeight: '700' }, text: '戦力 ' + U.fmtNum(myPow) })
        ]),
        mySyns.length
          ? U.h('div', { cls: 'arena-syn-grid' },
              mySyns.slice(0, 6).map(function (s) {
                return U.h('div', { cls: 'arena-syn-chip' }, [
                  U.h('strong', { text: s.name }),
                  U.h('span', { text: s.statDesc.replace(/全員の/g, '') })
                ]);
              })
            )
          : U.h('div', { cls: 'txt-dim', style: { fontSize: '9px' }, text: '発動シナジーなし（編成で属性・種族・クラスを揃えよう）' })
      ]));
      body.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '4px 8px', fontSize: '8.7px', lineHeight: '1.28', flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '2px' } }, [
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '9.2px' }, text: '闘技場の心得' }),
        U.h('div', { cls: 'txt-sub', text: '・自軍戦力に近い模擬部隊と腕試し（再検索は無料）。' }),
        U.h('div', { cls: 'txt-sub', text: '・「詳細」で相手4人の装備・セット・ツリー・技を確認。' }),
        U.h('div', { cls: 'txt-sub', text: '・勝利報酬の勲章は「闘技交換」で仲間や欠片と交換。' })
      ]));
      pane.appendChild(body);
      container.appendChild(pane);
      return;
    }

    if (arenaSearching) {
      body.appendChild(U.h('div', { cls: 'arena-lobby', style: { flex: '1 1 0', justifyContent: 'center', margin: '0' } }, [
        U.h('div', { cls: 'arena-radar' }, [
          U.h('div', { cls: 'arena-radar-ring' }),
          U.h('div', { cls: 'arena-radar-sweep' }),
          U.icoEl(7, 2, false)
        ]),
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '13.5px' }, text: '対戦相手を探しています' }),
        U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '11px' }, text: '戦力 ' + U.fmtNum(myPow) + ' 付近の好敵手を照合中' }),
        U.h('div', { cls: 'arena-skel-row' }, [
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' }),
          U.h('div', { cls: 'arena-skel-slot' })
        ])
      ]));
      pane.appendChild(body);
      container.appendChild(pane);
      return;
    }

    var match = IKAI.STATE.peekArenaMatch();
    if (!match) {
      body.appendChild(U.h('div', { cls: 'arena-lobby', style: { flex: '1 1 0', justifyContent: 'center', margin: '0' } }, [
        U.h('div', { cls: 'arena-radar' }, [
          U.h('div', { cls: 'arena-radar-ring' }),
          U.icoEl(7, 2, false)
        ]),
        U.h('strong', { cls: 'txt-gold', style: { fontSize: '14px' }, text: '異界の好敵手と腕試し' }),
        U.h('div', { cls: 'txt-sub num-mono', style: { fontSize: '11px' }, text: '現在戦力 ' + U.fmtNum(myPow) }),
        U.h('button', {
          type: 'button', cls: 'btn-pri', style: { width: '100%', maxWidth: '220px', minHeight: '38px', fontSize: '13px', marginTop: '4px' },
          text: '対戦相手を探す',
          onClick: function () { startArenaSearch(container); }
        })
      ]));
      pane.appendChild(body);
      container.appendChild(pane);
      return;
    }

    var ratio = myPow / Math.max(1, myPow + match.power);
    var myPct = Math.max(18, Math.min(82, Math.round(ratio * 100)));
    var cmp = F.powerCompareMeta(myPow, match.power);
    body.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '8px 10px', marginBottom: '0', flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } }, [
      U.h('div', {}, [
        U.h('div', { cls: 'row-between', style: { marginBottom: '3px' } }, [
          U.h('span', { cls: 'tag-chip txt-ok', text: match.emblem + ' ・ ' + match.callSign }),
          U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '推奨 ' + U.fmtNum(match.power) + '（' + cmp.label + '）' })
        ]),
        U.h('strong', { style: { fontSize: '14px', color: '#fff8e0', display: 'block', marginBottom: '4px' }, text: match.title }),
        U.h('div', { cls: 'row-between num-mono', style: { fontSize: '10.5px' } }, [
          U.h('span', { cls: 'txt-ok', text: '自軍 ' + U.fmtNum(myPow) }),
          U.h('span', { cls: 'arena-vs-badge', text: 'VS' }),
          U.h('span', { cls: 'txt-bad', text: '相手 ' + U.fmtNum(match.power) })
        ]),
        U.h('div', { cls: 'arena-pow-compare' }, [
          U.h('div', { style: { width: myPct + '%', background: 'linear-gradient(90deg, #2fb06b, #56d99a)' } }),
          U.h('div', { style: { width: (100 - myPct) + '%', background: 'linear-gradient(90deg, #e05348, #9e262e)' } })
        ])
      ]),
      U.h('div', { cls: 'party-slot-grid', style: { margin: '4px 0' } },
        match.members.map(function (mm) {
          var d = IKAI.DATA_HEROES.MAP[mm.id];
          return U.h('div', { cls: 'party-slot' }, [
            U.makeUnitThumb('hero', d.id, 'unit-thumb--xs', 0, { skinId: 'default' }),
            U.h('div', { cls: 'row-wrap', style: { gap: '2px', justifyContent: 'center' } }, [
              U.elIcoEl(d.el, true),
              U.h('span', { cls: 'party-slot-name', text: d.name })
            ]),
            U.starsEl(mm.stars)
          ]);
        })
      ),
      U.h('div', {}, [
        U.h('div', { cls: 'row-wrap num-mono txt-gold', style: { fontSize: '10.5px', gap: '4px', marginBottom: '6px' } }, [
          '報酬：', U.curIcoEl('arena', true), '+' + match.arenaCur, ' ／ 金貨 +' + U.fmtNum(match.gold)
        ]),
        U.h('div', { cls: 'row-wrap', style: { gap: '5px' } }, [
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-sm', text: '再検索',
            onClick: function () { startArenaSearch(container); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-sec btn-sm', text: '詳細',
            onClick: function () { IKAI.AUDIO.play('tap'); openArenaDetailSheet(match); }
          }),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm', style: { flex: '1 1 90px' }, text: '挑戦する',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startArena(match); }
          })
        ])
      ])
    ]));

    pane.appendChild(body);
    container.appendChild(pane);
  }

  function renderTower(box, st, myPow) {
    var tRow = U.h('div', { cls: 'row-between', style: { marginBottom: '5px' } });
    var pills = U.h('div', { cls: 'row-wrap', style: { gap: '3px' } });
    W.TOWERS.forEach(function (tw) {
      pills.appendChild(U.h('button', {
        type: 'button',
        cls: 'btn-pill btn-xs' + (selTower === tw.id ? ' is-gold' : ''),
        text: tw.name.replace('の塔', ''),
        onClick: function () { IKAI.AUDIO.play('tap'); selTower = tw.id; IKAI.SHELL.renderActiveTab(); }
      }));
    });
    tRow.appendChild(pills);
    tRow.appendChild(makeExchangeBtn('tower', '証交換', 'tower'));
    box.appendChild(tRow);

    var twDef = W.TOWERS.filter(function (x) { return x.id === selTower; })[0];
    if (twDef && twDef.recHeroes) box.appendChild(U.makeRecStrip(twDef.recHeroes, twDef.recNote, true));
    var cleared = st.progress.towers[selTower] || 0;
    var nextFloor = Math.min(100, cleared + 1);
    var nextSt = W.buildTowerStage(selTower, nextFloor);
    var nextRec = F.calcStageRecPower(nextSt);
    var bossDef = IKAI.DATA_BOSSES.MAP[twDef.bossId];

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass' }, [
      U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
        U.makeUnitThumb('boss', twDef.bossId, 'unit-thumb--boss'),
        U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: 'txt-gold', text: twDef.name + ' ' + cleared + '/100F' }),
            U.h('span', { cls: 'row-wrap num-mono', style: { gap: '2px', fontSize: '10.5px' } }, [U.curIcoEl('tower', true), U.fmtNum(st.currencies.tower)])
          ]),
          U.h('div', { cls: 'meter-bar', style: { margin: '4px 0' } },
            U.h('div', { cls: 'meter-fill meter-fill--gold', style: { width: cleared + '%' } })
          ),
          U.h('div', { cls: 'row-between', style: { fontSize: '10px' } }, [
            U.h('span', { cls: 'txt-sub', text: '50・100F：' + bossDef.shortName }),
            U.h('button', {
              type: 'button',
              cls: 'btn-pill btn-xs' + (st.settings.towerAutoClimb ? ' is-on' : ''),
              onClick: function () {
                IKAI.AUDIO.play('tap');
                st.settings.towerAutoClimb = !st.settings.towerAutoClimb;
                IKAI.STATE.save();
                IKAI.SHELL.renderActiveTab();
              }
            }, [U.h('span', { cls: 'toggle-ico' + (st.settings.towerAutoClimb ? ' is-on' : '') }), '自動登頂'])
          ])
        ])
      ]),
      U.h('div', { cls: 'row-between', style: { marginTop: '5px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '4px' } }, [
          recBadge(myPow, nextRec),
          U.h('span', { cls: 'txt-ok num-mono', style: { fontSize: '10px' }, text: '初回 証+' + nextSt.firstTowerCur + (nextSt.firstCore ? ' 核+' + nextSt.firstCore : '') })
        ]),
        U.h('button', {
          type: 'button', cls: 'btn-pri btn-sm', text: nextFloor + 'F 挑戦',
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(nextSt); }
        })
      ])
    ]));

    var showFrom = Math.max(1, nextFloor - 8);
    var showTo = Math.min(100, Math.max(nextFloor + 12, 20));
    box.appendChild(U.h('div', { cls: 'sec-heading', text: '階層一覧（' + showFrom + 'F〜' + showTo + 'F）' }));
    var floors = [];
    for (var fl = showTo; fl >= showFrom; fl--) floors.push(fl);
    [50, 100].forEach(function (mf) { if (floors.indexOf(mf) < 0) floors.unshift(mf); });
    floors.sort(function (a, b) { return b - a; });

    floors.forEach(function (f) {
      var fst = W.buildTowerStage(selTower, f);
      var isClr = f <= cleared;
      var canGo = f <= cleared + 1;
      var isMaj = (f === 50 || f === 100);
      var isBossF = fst.isBossStage;
      var fRec = F.calcStageRecPower(fst);
      box.appendChild(U.h('div', { cls: 'card-item' + (isBossF ? ' is-boss' : '') + (!canGo ? ' is-locked-unit' : '') }, [
        U.h('div', { cls: 'card-main' }, [
          U.h('div', { cls: 'card-title-row' }, [
            U.h('strong', { cls: 'num-mono', text: f + 'F' }),
            isBossF ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: isMaj ? ('BOSS ' + bossDef.shortName) : 'BOSS' }) : null,
            U.starsEl(fst.stars),
            isClr ? U.h('span', { cls: 'tag-chip txt-ok', text: '済' }) : null
          ]),
          U.h('div', { cls: 'card-meta' }, [
            recBadge(myPow, fRec),
            U.h('span', { text: isClr ? ('金貨 ' + U.fmtNum(fst.gold)) : ('初回 証+' + fst.firstTowerCur + ' 金+' + U.fmtNum(fst.firstGold) + (fst.firstCore ? ' 核+' + fst.firstCore : '')) })
          ])
        ]),
        U.h('button', {
          type: 'button', cls: (isClr ? 'btn-sec' : 'btn-pri') + ' btn-sm', disabled: !canGo,
          text: !canGo ? '未解放' : (isClr ? '再戦' : '挑戦'),
          onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(fst); }
        })
      ]));
    });
  }

  // Finite Lv.1..Lv.10 Raids (replayable past Lv, NO first-clear reward, scaled drops!)
  function renderRaids(box, st, myPow, container) {
    box.appendChild(U.h('div', { cls: 'row-between info-plate info-plate--brass', style: { padding: '6px 9px' } }, [
      U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '4px', fontWeight: '700' } }, [
        U.curIcoEl('raid', true),
        '討伐の印 ' + U.fmtNum(st.currencies.raid)
      ]),
      makeExchangeBtn('raid', '討伐交換', 'raid')
    ]));

    W.RAIDS.forEach(function (rd) {
      var elInfo = C.EL_MAP[rd.el];
      var sDef = IKAI.DATA_EQUIP.SET_MAP[rd.setId];
      var maxLv = IKAI.STATE.getRaidMaxLv(rd.id);
      var pickedLv = selRaidLv[rd.id] ? Math.min(maxLv, Math.max(1, selRaidLv[rd.id])) : maxLv;
      selRaidLv[rd.id] = pickedLv;
      var rst = W.buildRaidStage(rd.id, pickedLv);
      var rRec = F.calcStageRecPower(rst);

      var lvGrid = U.h('div', { cls: 'raid-lv-grid' });
      W.RAID_LEVELS.forEach(function (td) {
        var unlocked = td.lv <= maxLv;
        lvGrid.appendChild(U.h('button', {
          type: 'button',
          cls: 'raid-lv-btn num-mono' + (td.lv === pickedLv ? ' is-picked' : ''),
          disabled: !unlocked,
          onClick: function () {
            IKAI.AUDIO.play('tap');
            selRaidLv[rd.id] = td.lv;
            render(container);
          }
        }, unlocked ? ['Lv.' + td.lv] : ['Lv.' + td.lv]));
      });

      box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss', style: { padding: '7px 9px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', rd.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'tag-chip tag-chip--el el-' + rd.el }, [U.elIcoEl(rd.el, true), elInfo.name]),
              U.h('strong', { text: rd.name }),
              U.h('span', { cls: 'tag-chip num-mono txt-gold', text: '解放 Lv.' + maxLv })
            ]),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { text: '装備：' + sDef.name }),
              rd.isSlimeRaid ? U.h('span', { cls: 'tag-chip txt-ok', text: '粘体3連戦' }) : null,
              U.starsEl(rst.stars)
            ])
          ])
        ]),
        rd.recHeroes ? U.makeRecStrip(rd.recHeroes, rd.recNote, true) : null,
        lvGrid,
        U.h('div', { cls: 'row-between', style: { marginTop: '6px', gap: '4px' } }, [
          U.h('div', { cls: 'row-wrap num-mono', style: { gap: '4px', fontSize: '10px' } }, [
            recBadge(myPow, rRec),
            U.h('span', { cls: 'txt-gold', text: '印+' + rst.raidCur }),
            U.h('span', { text: '金' + U.fmtNum(rst.gold) }),
            U.h('span', { cls: 'txt-ok', text: '装備×' + (rst.eqRolls || 1) })
          ]),
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-xs',
            text: 'Lv.' + pickedLv + ' 出撃',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(rst); }
          })
        ])
      ]));
    });
  }

  function renderAssault(box, st) {
    var validTeams = IKAI.STATE.getValidAssaultTeams();
    var totalPow = F.calcAssaultTotalPower(st);

    box.appendChild(U.h('div', { cls: 'info-plate info-plate--brass', style: { padding: '7px 9px' } }, [
      U.h('div', { cls: 'row-between', style: { marginBottom: '4px' } }, [
        U.h('span', { cls: 'row-wrap num-mono txt-gold', style: { gap: '4px', fontWeight: '700' } }, [
          U.curIcoEl('assault', true),
          '戦功章 ' + U.fmtNum(st.currencies.assault) + ' ／ 合計 ' + U.fmtNum(totalPow)
        ]),
        makeExchangeBtn('assault', '戦功交換', 'assault')
      ]),
      U.h('div', { cls: 'grid-3', style: { marginBottom: '5px' } },
        [0, 1, 2].map(function (ti) {
          var row = (st.assaultTeams && st.assaultTeams[ti]) || [];
          var ids = row.filter(Boolean);
          var tp = F.calcTeamPower(st, ids);
          return U.h('div', { cls: 'info-plate', style: { padding: '3px', marginBottom: '0', textAlign: 'center' } }, [
            U.h('div', { style: { fontSize: '9.5px', fontWeight: '700', color: ids.length ? 'var(--text-gold)' : 'var(--text-dim)' }, text: '第' + (ti + 1) + '隊(' + ids.length + ')' }),
            U.h('div', { cls: 'row-wrap', style: { justifyContent: 'center', gap: '2px', margin: '2px 0' } },
              ids.length ? ids.map(function (id) { return U.makeUnitThumb('hero', id, 'unit-thumb--xxs'); })
                         : [U.h('span', { cls: 'txt-dim', style: { fontSize: '9px', lineHeight: '24px' }, text: '未編成' })]
            ),
            U.h('div', { cls: 'num-mono txt-dim', style: { fontSize: '9px' }, text: ids.length ? U.fmtNum(tp) : '—' })
          ]);
        })
      ),
      U.h('button', {
        type: 'button', cls: 'btn-sec btn-xs', style: { width: '100%' }, text: '最大12人・一斉出撃部隊を編成する',
        onClick: function () { IKAI.AUDIO.play('tab'); if (IKAI.CHARA_UI) IKAI.CHARA_UI.openAssault(); }
      })
    ]));

    W.ASSAULTS.forEach(function (as) {
      var best = st.progress.assaultBest[as.id] || 0;
      var claimed = st.progress.assaultClaimed[as.id] || [];
      var bDef = IKAI.DATA_BOSSES.MAP[as.bossId];
      var ast = W.buildAssaultStage(as.id);
      var recP = F.calcStageRecPower(ast);
      var cmp = F.powerCompareMeta(totalPow, recP);
      var msRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '4px' } });
      as.milestones.forEach(function (ms, mi) {
        var done = claimed.indexOf(mi) >= 0;
        msRow.appendChild(U.h('span', {
          cls: 'tag-chip num-mono ' + (done ? 'txt-ok' : 'txt-dim'),
          text: (done ? '✓' : '') + (ms.score / 1000) + 'k(章' + ms.cur + (ms.core ? '・核' + ms.core : '') + ')'
        }));
      });
      box.appendChild(U.h('div', { cls: 'info-plate info-plate--boss', style: { padding: '7px 9px' } }, [
        U.h('div', { cls: 'row-wrap', style: { gap: '8px', alignItems: 'center' } }, [
          U.makeUnitThumb('boss', as.bossId, 'unit-thumb--boss'),
          U.h('div', { style: { flex: '1 1 150px', minWidth: '0' } }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.elIcoEl(bDef.el, true),
              U.h('strong', { text: as.name }),
              U.h('span', { cls: 'tag-chip txt-gold', text: as.rec })
            ]),
            U.h('div', { cls: 'txt-sub', style: { fontSize: '10px', marginTop: '2px' }, text: as.tip }),
            U.h('div', { cls: 'card-meta', style: { marginTop: '2px' } }, [
              U.h('span', { cls: 'tag-chip num-mono ' + cmp.cls, text: '目安 ' + U.fmtNum(recP) }),
              U.h('span', { cls: 'num-mono txt-gold', text: '最高 ' + U.fmtNum(best) })
            ])
          ])
        ]),
        as.recHeroes ? U.makeRecStrip(as.recHeroes, '', true) : null,
        msRow,
        U.h('div', { style: { marginTop: '5px', textAlign: 'right' } },
          U.h('button', {
            type: 'button', cls: 'btn-pri btn-sm',
            disabled: validTeams.length === 0,
            text: validTeams.length ? ('全員で一斉出撃（' + validTeams.reduce(function (acc, t) { return acc + t.ids.length; }, 0) + '人）') : '1人以上編成',
            onClick: function () { IKAI.AUDIO.play('tap'); IKAI.ENGINE.startStage(ast); }
          })
        )
      ]));
    });
  }

  function render(container) {
    if (IKAI.ENGINE && IKAI.ENGINE.isBattleLocked && IKAI.ENGINE.isBattleLocked()) {
      clearArenaTimer();
      IKAI.BATTLE_BAR.mountLiveView(container);
      return;
    }

    if (IKAI.BATTLE_BAR && IKAI.BATTLE_BAR.stopLiveLoop) IKAI.BATTLE_BAR.stopLiveLoop();
    var st = IKAI.STATE.get();
    var myPow = F.calcPartyPower(st);
    U.clearEl(container);

    var bar = U.h('div', { cls: 'sub-tab-bar' });
    SUBS.forEach(function (sb) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === sb.id ? ' is-active' : ''),
        text: sb.label,
        onClick: function () {
          IKAI.AUDIO.play('tab');
          clearArenaTimer();
          if (sb.id !== 'event') openEventId = null;
          if (sb.id !== 'normal') openNormalAreaId = null;
          subTab = sb.id;
          render(container);
        }
      }));
    });
    container.appendChild(bar);

    // Both 通常エリア & 異界の記録棚 share the silky-smooth horizontal scroll booklet shelf!
    if (subTab === 'normal' && !openNormalAreaId) {
      renderNormalShelf(container, st);
      return;
    }
    if (subTab === 'event' && (!openEventId || !W.EVENT_MAP[openEventId])) {
      renderEventShelf(container, st);
      return;
    }

    if (subTab === 'arena') {
      renderArenaNoScroll(container, st, myPow);
      return;
    }

    var svKey = 'sortie_' + subTab
      + (subTab === 'normal' && openNormalAreaId ? '_' + openNormalAreaId : '')
      + (subTab === 'event' && openEventId ? '_' + openEventId : '');
    var sv = U.createScrollView(svKey);
    var box = sv.body;
    if (subTab === 'normal') renderNormalDetail(box, st, myPow, container);
    else if (subTab === 'event') renderEventDetail(box, st, myPow, container);
    else if (subTab === 'tower') renderTower(box, st, myPow);
    else if (subTab === 'raid') renderRaids(box, st, myPow, container);
    else if (subTab === 'assault') renderAssault(box, st);

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('sortie', render);
})(window);
