(function (global) {
  'use strict';
  const NS = global.IKAI || (global.IKAI = Object.create(null));

  // 画面上半分（完全非操作・観賞＆リアルタイム監視＆空白ゼロのコンテキスト計器ビュー）
  let dom = null;
  let hudSlots = [];
  let lastContextKey = '';
  let latestSummonResults = [];

  function init() {
    dom = {
      realmBadge: document.getElementById('tele-realm-badge'),
      stageLabel: document.getElementById('tele-stage-label'),
      gold: document.getElementById('tele-gold'),
      gem: document.getElementById('tele-gem'),
      shard: document.getElementById('tele-shard'),
      speedBadge: document.getElementById('tele-speed-badge'),
      modeBadge: document.getElementById('tele-mode-badge'),
      fpsBadge: document.getElementById('tele-fps-badge'),
      contextOverlay: document.getElementById('upper-context-overlay'),
      partyHud: document.getElementById('upper-party-hud'),
      toastLayer: document.getElementById('upper-toast-layer'),
      horizonLabel: document.getElementById('horizon-tab-label'),
      horizonHint: document.getElementById('horizon-swipe-hint'),
      titleCrestSlot: document.getElementById('title-crest-slot'),
      titleSaveSummary: document.getElementById('title-save-summary')
    };

    if (dom.titleCrestSlot) {
      NS.Security.clearEl(dom.titleCrestSlot);
      dom.titleCrestSlot.appendChild(NS.SvgEmblem.buildTitleCrest());
    }
    buildPartyHudSkeleton();
  }

  function setLatestSummonResults(list) {
    latestSummonResults = Array.isArray(list) ? list : [];
    lastContextKey = '';
  }

  // 味方5枠のリアルタイム状態HUD（縦3段構造：360px幅でも全文字見切れ・省略ゼロ！）
  function buildPartyHudSkeleton() {
    const el = NS.Security.el;
    NS.Security.clearEl(dom.partyHud);
    hudSlots = [];
    for (let i = 0; i < 5; i++) {
      const nameEl = el('span', { className: 'ph-name', text: '空枠' });
      const spEl = el('span', { className: 'ph-sp-mini', text: '' });
      const stateEl = el('div', { className: 'ph-state-pill', text: '待機' });
      const hpFill = el('div', { className: 'bar-fill-hp', style: { width: '0%' } });
      const spFill = el('div', { className: 'bar-fill-sp', style: { width: '0%' } });
      const pipRow = el('div', { className: 'pip-dot-row' });
      const colEl = el('span', { text: '' });
      const slot = el('div', { className: 'party-hud-slot is-empty' }, [
        el('div', { className: 'ph-row-name' }, [nameEl, spEl]),
        stateEl,
        el('div', { className: 'ph-bars' }, [
          el('div', { className: 'bar-track' }, hpFill),
          el('div', { className: 'bar-track bar-track-sm' }, spFill)
        ]),
        el('div', { className: 'ph-pips' }, [colEl, pipRow])
      ]);
      dom.partyHud.appendChild(slot);
      hudSlots.push({ slot, nameEl, spEl, stateEl, hpFill, spFill, pipRow, colEl });
    }
  }

  function showToast(msg) {
    if (!dom || !dom.toastLayer) return;
    const node = NS.Security.el('div', { className: 'toast-msg chamfer-sm', text: msg });
    dom.toastLayer.appendChild(node);
    while (dom.toastLayer.children.length > 3) {
      dom.toastLayer.removeChild(dom.toastLayer.firstChild);
    }
    setTimeout(function () {
      if (node.parentNode) node.parentNode.removeChild(node);
    }, 1800);
  }

  function updateTitleSummary(S) {
    if (!dom.titleSaveSummary || !S) return;
    const owned = Object.keys(S.roster).length;
    dom.titleSaveSummary.textContent = S.stats.totalKills > 0
      ? ('到達最高 第' + S.maxFloor + '層 ／ 収集 ' + owned + '/24体 ／ 転生 ' + S.stats.rebirthCount + '回')
      : '新規観測準備完了 ／ 初期部隊4体＋星晶1,500付与済';
  }

  function updateTelemetry(S, fps) {
    if (!dom || !S) return;
    if (!S.started) {
      dom.horizonLabel.textContent = '00 / 観測待機 ・ STANDBY';
      if (dom.horizonHint) dom.horizonHint.textContent = '下部から観測開始';
      return;
    }
    const zone = NS.Realms.getZoneForFloor(S.floor);
    const realm = NS.Config.REALMS[zone.realm] || NS.Config.REALMS.tech;
    dom.realmBadge.textContent = realm.name;
    dom.realmBadge.style.color = realm.color;
    dom.realmBadge.style.borderColor = realm.color;
    dom.realmBadge.style.backgroundColor = realm.soft;
    dom.stageLabel.textContent = '第' + (zone.idx + 1) + '界 ' + S.floor + '層';

    dom.gold.textContent = NS.BigNum.format(S.gold);
    dom.gem.textContent = NS.BigNum.format(S.gem);
    dom.shard.textContent = NS.BigNum.format(S.shard);

    dom.speedBadge.textContent = S.speed + 'x';
    dom.modeBadge.textContent = S.paused ? '停止' : (S.autoAdvance ? '進行' : '周回');
    dom.fpsBadge.textContent = Math.round(fps || 60) + 'fps';

    const tabObj = NS.Config.TABS.find((t) => t.id === S.ui.activeTab) || NS.Config.TABS[0];
    dom.horizonLabel.textContent = tabObj.num + ' / ' + tabObj.label + ' ・ ' + tabObj.en;
  }

  function updatePartyHud() {
    const snap = NS.Battle.getSnapshot();
    const allies = snap.allies || [];
    const el = NS.Security.el;
    for (let i = 0; i < 5; i++) {
      const h = hudSlots[i];
      const u = allies[i];
      if (!u) {
        h.slot.className = 'party-hud-slot is-empty';
        h.nameEl.textContent = '空枠';
        h.spEl.textContent = '';
        h.stateEl.textContent = '—';
        h.stateEl.className = 'ph-state-pill';
        h.hpFill.style.width = '0%';
        h.spFill.style.width = '0%';
        h.colEl.textContent = '';
        NS.Security.clearEl(h.pipRow);
        continue;
      }
      const realmCol = NS.Config.REALMS[u.realm].color;
      const hpPct = Math.max(0, Math.min(100, (u.hp / Math.max(1, u.maxHp)) * 100));
      const spPct = Math.max(0, Math.min(100, u.sp));
      h.slot.className = 'party-hud-slot' + (!u.alive ? ' is-dead' : '') + (u.stateType === 'ult' ? ' is-ult' : '');
      h.slot.style.setProperty('--slot-realm', realmCol);
      h.nameEl.textContent = u.name;
      h.spEl.textContent = 'SP' + Math.floor(u.sp);
      h.stateEl.textContent = u.stateText;
      h.stateEl.className = 'ph-state-pill st-' + (u.stateType || 'idle');
      h.hpFill.style.width = hpPct.toFixed(1) + '%';
      h.hpFill.className = 'bar-fill-hp' + (hpPct < 35 ? ' is-low' : '');
      h.spFill.style.width = spPct.toFixed(1) + '%';
      h.colEl.textContent = u.stats.colName;

      const activeSt = Object.keys(u.statuses);
      const sig = activeSt.join(',');
      if (h.pipRow.dataset.sig !== sig) {
        h.pipRow.dataset.sig = sig;
        NS.Security.clearEl(h.pipRow);
        for (let k = 0; k < Math.min(4, activeSt.length); k++) {
          const sd = NS.Config.STATUSES[activeSt[k]];
          if (sd) h.pipRow.appendChild(el('span', { className: 'pip-dot', style: { background: sd.color } }));
        }
      }
    }
  }

  // 非戦況6タブの空白ゼロ・高密度コンテキスト計器プレビュー
  function updateContextView(S, force) {
    if (!dom || !S || !S.started) return;
    const tab = S.ui.activeTab;
    if (tab === 'battle') {
      dom.contextOverlay.classList.add('is-hidden');
      lastContextKey = 'battle';
      return;
    }
    dom.contextOverlay.classList.remove('is-hidden');

    const snap = NS.Battle.getSnapshot();
    const aliveE = snap.enemies ? snap.enemies.filter((e) => e.alive).length : 0;
    const ownedC = S.roster[S.ui.selectedCharId];
    const selR = NS.State.findRelicById(S.ui.selectedRelicId);
    const key = [
      tab, S.floor, aliveE, S.ui.selectedCharId,
      ownedC ? ownedC.level + ':' + ownedC.ascend + ':' + ownedC.equip.join(',') : '',
      S.ui.selectedRelicId, selR ? selR.enhance : '',
      S.board.join(','), S.pickupRealm, S.pityCount,
      latestSummonResults.length, S.core, Object.keys(S.roster).length,
      Object.keys(S.claimedAch).length, S.ui.codexSub, S.settings.theme, S.settings.notation
    ].join('|');

    if (!force && key === lastContextKey) return;
    lastContextKey = key;

    const el = NS.Security.el;
    NS.Security.clearEl(dom.contextOverlay);

    const liveStrip = el('span', {
      className: 'ctx-live-strip',
      text: '裏戦闘:第' + S.floor + '層(残' + aliveE + ')'
    });

    // ==================== 02 編成：ライブ3×3ミニ盤面＋シナジー計器 ====================
    if (tab === 'formation') {
      const syn = NS.State.computePartySynergies();
      const totalPow = NS.State.getTotalPartyPower();
      const entries = NS.State.getPartyEntries();
      dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
        el('div', { className: 'ctx-title-group' }, [
          el('span', { className: 'ctx-title', text: '陣形・共鳴解析' }),
          el('span', { className: 'ctx-sub', text: '総戦力 ' + NS.BigNum.format(totalPow) })
        ]),
        liveStrip
      ]));

      const miniBoard = el('div', { className: 'ctx-mini-board chamfer-sm' });
      for (let i = 0; i < 9; i++) {
        const cid = S.board[i];
        const def = cid ? NS.Characters.get(cid) : null;
        const links = def ? NS.State.getAdjacentLinkCount(i) : 0;
        const rmCol = def ? NS.Config.REALMS[def.realm].color : '';
        miniBoard.appendChild(el('div', {
          className: 'ctx-mini-cell' + (def ? ' is-on' : ''),
          style: def ? { '--mini-col': rmCol } : null
        }, def ? [
          el('span', { text: def.name }),
          el('span', { className: 'num', style: { color: 'var(--accent-gold)', 'font-size': '8px' }, text: links > 0 ? ('共鳴+' + links) : (i % 3 === 2 ? '前列' : i % 3 === 1 ? '中列' : '後列') })
        ] : [
          el('span', { text: i % 3 === 2 ? '前' : i % 3 === 1 ? '中' : '後' })
        ]));
      }

      const rightCol = el('div', { className: 'ctx-synergy-panel' }, [
        el('div', { className: 'ctx-stat-grid' }, [
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '界域火力' }), el('span', { className: 'ctx-stat-v num', text: NS.BigNum.formatMult(syn.atkMult) })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '速度乗算' }), el('span', { className: 'ctx-stat-v num', text: NS.BigNum.formatMult(syn.spdMult) })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '出撃枠' }), el('span', { className: 'ctx-stat-v num', text: entries.length + ' / 5体' })])
        ])
      ]);

      const synList = el('div', { className: 'list-stack' });
      if (syn.active.length === 0) {
        synList.appendChild(el('div', { className: 'syn-chip', text: '同界域2体以上、または4界域混成で共鳴発動' }));
      } else {
        for (let i = 0; i < Math.min(3, syn.active.length); i++) {
          const a = syn.active[i];
          synList.appendChild(el('div', { className: 'syn-chip is-active' }, [
            el('span', { className: 'syn-chip-name', text: a.label }),
            el('span', { className: 'syn-chip-desc num', text: a.desc })
          ]));
        }
      }
      rightCol.appendChild(synList);
      rightCol.appendChild(el('div', { className: 'ctx-skill-box' }, [
        el('div', { text: '前列:HP×1.38 ／ 中列:速度×1.16 ／ 後列:攻×1.28 ／ 隣接1辺+8%' })
      ]));

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-form-layout' }, [miniBoard, rightCol]));
      return;
    }

    // ==================== 03 育成：紋章＋6角レーダーチャート＋能力＆乗算 ====================
    if (tab === 'growth') {
      const def = NS.Characters.get(S.ui.selectedCharId) || NS.Characters.LIST[0];
      const owned = S.roster[def.id];
      const st = owned ? NS.State.computeCharStats(def.id) : null;
      const realm = NS.Config.REALMS[def.realm];
      const role = NS.Config.ROLES[def.role];

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
        el('div', { className: 'ctx-title-group' }, [
          el('span', { className: 'ctx-title', text: def.name }),
          el('span', { className: 'ctx-sub', text: realm.name + '・' + role.name + ' Lv.' + (owned ? owned.level : 0) + ' 超越+' + (owned ? owned.ascend : 0) })
        ]),
        liveStrip
      ]));

      const radarVals = st ? [
        Math.min(1, def.baseAtk / 225),
        Math.min(1, def.baseHp / 1850),
        Math.min(1, st.spd / 2.2),
        Math.min(1, st.crit / 0.65),
        Math.min(1, st.cdmg / 3.2),
        Math.min(1, def.ult.mult / 5.4)
      ] : [0.5, 0.5, 0.5, 0.5, 0.5, 0.5];

      const midGrid = el('div', { className: 'ctx-growth-grid' }, [
        el('div', { className: 'ctx-emblem-box chamfer-sm' }, [
          NS.SvgEmblem.buildCharEmblem(def, 'ctx-emblem-svg'),
          el('div', { className: 'card-badge', style: { color: realm.color }, text: def.title })
        ]),
        el('div', { className: 'ctx-radar-box' }, [
          NS.SvgEmblem.buildRadarChart(radarVals, realm.color)
        ]),
        el('div', { className: 'ctx-stat-grid-2' }, [
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '攻撃力' }), el('span', { className: 'ctx-stat-v num', text: st ? NS.BigNum.format(st.atk) : '-' })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '最大HP' }), el('span', { className: 'ctx-stat-v num', text: st ? NS.BigNum.format(st.hp) : '-' })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '行動速度' }), el('span', { className: 'ctx-stat-v num', text: st ? st.spd.toFixed(2) : '-' })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '会心率/倍' }), el('span', { className: 'ctx-stat-v num', text: st ? (Math.round(st.crit * 100) + '%/' + st.cdmg.toFixed(1) + 'x') : '-' })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '遺物倍率' }), el('span', { className: 'ctx-stat-v num', text: st ? NS.BigNum.formatMult(st.breakdown.relicMult) : '-' })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '総合乗算' }), el('span', { className: 'ctx-stat-v num', text: st ? NS.BigNum.formatMult(st.breakdown.lvMult * st.breakdown.ascMult * st.breakdown.rbMult) : '-' })])
        ])
      ]);

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-main-fill' }, [
        midGrid,
        el('div', { className: 'ctx-skill-box' }, [
          el('div', { className: 'ctx-skill-name', text: '奥義【' + def.ult.name + '】' + def.ult.desc }),
          el('div', { text: '固有【' + def.passive.name + '】' + def.passive.desc })
        ])
      ]));
      return;
    }

    // ==================== 04 遺物：遺物紋章SVG＋装着前後差分比較＋セット進捗 ====================
    if (tab === 'relic') {
      const rel = NS.State.findRelicById(S.ui.selectedRelicId);
      const charDef = NS.Characters.get(S.ui.selectedCharId) || NS.Characters.LIST[0];
      const owned = S.roster[charDef.id];
      const curSt = NS.State.computeCharStats(charDef.id);

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
        el('div', { className: 'ctx-title-group' }, [
          el('span', { className: 'ctx-title', text: rel ? rel.name : '遺物鑑定・比較' }),
          el('span', { className: 'ctx-sub', text: '比較対象:' + charDef.name })
        ]),
        liveStrip
      ]));

      if (rel && owned && curSt) {
        const rar = NS.Relics.RARITIES[rel.tier - 1];
        const setDef = NS.Relics.SETS[rel.set];
        const eff = NS.Relics.getEffectiveStats(rel);
        const statText = Object.keys(eff).map((k) => NS.Relics.statLabel(k) + NS.Relics.formatStatValue(k, eff[k])).join(' / ');

        // 仮想装着による装着前後差分シミュレーション
        const backupId = owned.equip[rel.slot];
        owned.equip[rel.slot] = rel.id;
        const nextSt = NS.State.computeCharStats(charDef.id);
        owned.equip[rel.slot] = backupId;

        function makeDiffRow(label, before, after, fmtFn) {
          const delta = after - before;
          const cls = Math.abs(delta) < 0.001 ? 'diff-same' : (delta > 0 ? 'diff-up' : 'diff-down');
          const arrow = Math.abs(delta) < 0.001 ? '＝' : (delta > 0 ? '▲+' : '▼');
          return el('div', { className: 'diff-row' }, [
            el('span', { text: label }),
            el('span', { className: 'num ' + cls, text: fmtFn(before) + ' → ' + fmtFn(after) + ' (' + arrow + (Math.abs(delta) < 0.001 ? '0' : fmtFn(Math.abs(delta))) + ')' })
          ]);
        }

        // セット進捗カウント
        let setHave = 0;
        for (let s = 0; s < 3; s++) {
          const er = NS.State.findRelicById(owned.equip[s]);
          if (er && er.set === rel.set) setHave++;
        }

        const mid = el('div', { className: 'ctx-relic-layout' }, [
          el('div', { className: 'ctx-emblem-box chamfer-sm' }, [
            NS.SvgEmblem.buildRelicEmblem(rel),
            el('span', { className: 'card-badge', style: { color: rar.color }, text: rar.name + ' Lv.' + rel.ilvl })
          ]),
          el('div', { className: 'list-stack' }, [
            makeDiffRow('戦力', curSt.power, nextSt.power, (v) => NS.BigNum.format(v)),
            makeDiffRow('攻撃', curSt.atk, nextSt.atk, (v) => NS.BigNum.format(v)),
            makeDiffRow('耐久', curSt.hp, nextSt.hp, (v) => NS.BigNum.format(v)),
            makeDiffRow('速度', curSt.spd, nextSt.spd, (v) => v.toFixed(2))
          ])
        ]);

        dom.contextOverlay.appendChild(el('div', { className: 'ctx-main-fill' }, [
          mid,
          el('div', { className: 'ctx-skill-box' }, [
            el('div', { className: 'ctx-skill-name', style: { color: rar.color }, text: '性能：' + statText }),
            el('div', { text: 'セット【' + setDef.name + '】(' + setHave + '/' + setDef.need + '点) ' + setDef.desc })
          ])
        ]));
      } else {
        dom.contextOverlay.appendChild(el('div', { className: 'ctx-skill-box' }, [
          el('div', { className: 'ctx-skill-name', text: '遺物を選択して比較・D&D装着' }),
          el('div', { text: '下の遺物リストからグリップを3枠ソケットへドラッグするか、タップで装着できます。' })
        ]));
      }
      return;
    }

    // ==================== 05 召喚：提供割合＋天井バー＋5×2全10枠強調グリッド ====================
    if (tab === 'summon') {
      const pickName = S.pickupRealm === 'all' ? '全4界域均等' : NS.Config.REALMS[S.pickupRealm].fullName + '集中';
      const pityPct = Math.min(100, Math.round((S.pityCount / 30) * 100));
      dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
        el('div', { className: 'ctx-title-group' }, [
          el('span', { className: 'ctx-title', text: '星盤観測召喚' }),
          el('span', { className: 'ctx-sub', text: '★5:14% / ★4:42% / ★3:44%' })
        ]),
        liveStrip
      ]));

      const body = el('div', { className: 'ctx-main-fill' });
      // 天井プログレス帯
      body.appendChild(el('div', { className: 'prog-item' }, [
        el('div', { className: 'prog-head' }, [
          el('span', { text: '対象：' + pickName + '（収集 ' + Object.keys(S.roster).length + '/24体）' }),
          el('span', { className: 'num', style: { color: 'var(--accent-gold)' }, text: '★5確定天井 ' + S.pityCount + '/30' })
        ]),
        el('div', { className: 'prog-track' }, el('div', { className: 'prog-fill', style: { width: pityPct + '%' } }))
      ]));

      if (latestSummonResults.length > 0) {
        const show = latestSummonResults.slice(0, 10);
        const grid = el('div', { className: 'summon-grid-10' });
        for (let i = 0; i < 10; i++) {
          const it = show[i];
          if (!it) {
            grid.appendChild(el('div', { className: 'summon-tile', style: { opacity: '0.28' } }, [
              el('span', { className: 'summon-tile-meta', text: '—' })
            ]));
            continue;
          }
          const rc = NS.Config.REALMS[it.def.realm].color;
          const cls = 'summon-tile' + (it.def.rarity === 5 ? ' is-r5' : it.def.rarity === 4 ? ' is-r4' : '');
          grid.appendChild(el('div', { className: cls }, [
            el('span', { className: 'summon-tile-meta', style: { color: it.def.rarity === 5 ? 'var(--accent-gold)' : rc }, text: '★' + it.def.rarity + (it.isNew ? ' NEW' : ' +' + it.ascend) }),
            el('span', { className: 'summon-tile-name', text: it.def.name })
          ]));
        }
        body.appendChild(grid);
      } else {
        body.appendChild(el('div', { className: 'ctx-form-layout' }, [
          el('div', { className: 'ctx-emblem-box chamfer-sm' }, [NS.SvgEmblem.buildTitleCrest()]),
          el('div', { className: 'ctx-skill-box', style: { 'justify-content': 'center' } }, [
            el('div', { className: 'ctx-skill-name', text: '星晶を使って無制限に観測召喚' }),
            el('div', { text: '・重複キャラは自動で「超越覚醒+1」へ変換され火力が×1.38倍に乗算強化！' }),
            el('div', { text: '・さらに遺物強化や覚醒に使える結晶片も同時還元されます。' })
          ])
        ]));
      }
      dom.contextOverlay.appendChild(body);
      return;
    }

    // ==================== 06 深層：5界域ステップマップ＋法則＋輪廻転生計器 ====================
    if (tab === 'depths') {
      const zone = NS.Realms.getZoneForFloor(S.floor);
      const mut = NS.Realms.getMutatorForFloor(S.floor);
      const gain = NS.State.previewRebirthGain();
      const rbAtk = NS.State.getRebirthBonus('rb_atk');

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
        el('div', { className: 'ctx-title-group' }, [
          el('span', { className: 'ctx-title', text: zone.name }),
          el('span', { className: 'ctx-sub', text: '最高第' + S.maxFloor + '層' })
        ]),
        liveStrip
      ]));

      const mapRow = el('div', { className: 'depth-map-row' });
      const zones = NS.Realms.ZONES;
      for (let i = 0; i < zones.length; i++) {
        const z = zones[i];
        const rm = NS.Config.REALMS[z.realm];
        const unlocked = S.maxFloor >= z.startFloor;
        const isCur = S.floor >= z.startFloor && S.floor <= z.endFloor;
        mapRow.appendChild(el('div', {
          className: 'depth-node' + (isCur ? ' is-current' : '') + (!unlocked ? ' is-locked' : ''),
          style: { '--dn-col': rm.color }
        }, [
          el('span', { style: { 'font-size': '9.5px', 'font-weight': '800', color: rm.color }, text: z.idx === 4 ? '無限' : ('第' + (i + 1) + '界') }),
          el('span', { className: 'num', style: { 'font-size': '8.5px', color: 'var(--text-secondary)' }, text: z.idx === 4 ? '101〜' : (z.startFloor + '-' + z.endFloor) }),
          el('span', { style: { 'font-size': '8.5px', 'font-weight': '800', color: isCur ? 'var(--accent-gold)' : (unlocked ? 'var(--ok)' : 'var(--text-secondary)') }, text: isCur ? '観測中' : (unlocked ? '開放済' : '封印') })
        ]));
      }

      dom.contextOverlay.appendChild(el('div', { className: 'ctx-main-fill' }, [
        mapRow,
        el('div', { className: 'ctx-stat-grid' }, [
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '所持超越核' }), el('span', { className: 'ctx-stat-v num', text: NS.BigNum.format(S.core) })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '次回転生核' }), el('span', { className: 'ctx-stat-v num', text: '+' + NS.BigNum.format(gain) })]),
          el('div', { className: 'ctx-stat-cell' }, [el('span', { className: 'ctx-stat-k', text: '星盤火力倍' }), el('span', { className: 'ctx-stat-v num', text: NS.BigNum.formatMult(rbAtk) })])
        ]),
        el('div', { className: 'ctx-skill-box' }, [
          el('div', { className: 'ctx-skill-name', text: '現在層の環境法則：' + mut.name }),
          el('div', { text: mut.desc })
        ])
      ]));
      return;
    }

    // ==================== 07 図鑑：二重円弧ラジアルゲージ＋4カテゴリバー直結 ====================
    const charCnt = Object.keys(S.roster).length;
    const relCnt = Object.keys(S.discoveredRelics).length;
    const eneCnt = Object.keys(S.discoveredEnemies).length;
    const achCnt = Object.keys(S.claimedAch).length;
    const achTotal = NS.Config.ACHIEVEMENTS.length;
    const overall = (charCnt / 24 + relCnt / 18 + Math.min(1, eneCnt / 25) + achCnt / achTotal) / 4;
    const achMult = NS.State.getAchievementBonusMult();

    dom.contextOverlay.appendChild(el('div', { className: 'ctx-head' }, [
      el('div', { className: 'ctx-title-group' }, [
        el('span', { className: 'ctx-title', text: '観測アーカイブ' }),
        el('span', { className: 'ctx-sub', text: '実績火力 ' + NS.BigNum.formatMult(achMult) })
      ]),
      liveStrip
    ]));

    function makeProg(label, cur, max) {
      const p = Math.min(100, Math.round((cur / Math.max(1, max)) * 100));
      return el('div', { className: 'prog-item' }, [
        el('div', { className: 'prog-head' }, [
          el('span', { text: label }),
          el('span', { className: 'num', text: cur + ' / ' + max + ' (' + p + '%)' })
        ]),
        el('div', { className: 'prog-track' }, el('div', { className: 'prog-fill', style: { width: p + '%' } }))
      ]);
    }

    dom.contextOverlay.appendChild(el('div', { className: 'ctx-main-fill' }, [
      el('div', { className: 'codex-dash-grid' }, [
        el('div', { className: 'radial-wrap chamfer-sm' }, [
          NS.SvgEmblem.buildRadialGauge(overall, 'var(--accent-gold)'),
          el('span', { className: 'num', style: { 'font-size': '12px', 'font-weight': '900', color: 'var(--accent-gold)', 'margin-top': '-4px' }, text: Math.round(overall * 100) + '% 踏破' })
        ]),
        el('div', { className: 'prog-bar-list' }, [
          makeProg('キャラクター', charCnt, 24),
          makeProg('遺物ベース種', relCnt, 18),
          makeProg('遭遇敵種別', eneCnt, 25),
          makeProg('達成済実績', achCnt, achTotal)
        ])
      ]),
      el('div', { className: 'ctx-skill-box' }, [
        el('div', { className: 'num', text: '累計撃破:' + NS.BigNum.format(S.stats.totalKills) + ' ／ 最大単発:' + NS.BigNum.format(S.stats.maxHit) + ' ／ 転生:' + S.stats.rebirthCount + '回' })
      ])
    ]));
  }

  NS.UpperViewport = Object.freeze({
    init,
    showToast,
    updateTitleSummary,
    updateTelemetry,
    updatePartyHud,
    updateContextView,
    setLatestSummonResults
  });
})(window);
