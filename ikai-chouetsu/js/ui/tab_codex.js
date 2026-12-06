/* 異界超越 — Tab 4: 図鑑 (v3.3: ZERO lore, ZERO epithet/title, ZERO meta anim badges, ZERO scroll, multi-tab detail sheets!) */
(function (root) {
  'use strict';
  var IKAI = root.IKAI || (root.IKAI = {});
  var U = IKAI.UTIL;
  var C = IKAI.CONST;

  var subTab = 'heroes';
  var hElFilt = 'all';
  var hGenFilt = 'all';
  var foeKind = 'all';       // 'all' | 'general' | 'boss' (labeled 一般 / BOSS)
  var foeRace = 'all';
  var foeEl = 'all';
  var statusFilter = 'all';  // 'all' | 'cc' | 'dot' | 'debuff' | 'break' | 'buff'
  var focusSynId = null;
  var focusStatusId = null;

  function updateCodexUpper(st) {
    if (!IKAI.UPPER) return;
    var hTotal = IKAI.DATA_HEROES.LIST.length;
    var hOwn = Object.keys(st.codex.heroes).length;
    var fRegTotal = IKAI.DATA_ENEMIES.LIST.length;
    var fBossTotal = IKAI.DATA_BOSSES.LIST.length;
    var fRegSeen = IKAI.DATA_ENEMIES.LIST.filter(function (x) { return Boolean(st.codex.foes[x.id]); }).length;
    var fBossSeen = IKAI.DATA_BOSSES.LIST.filter(function (x) { return Boolean(st.codex.foes[x.id]); }).length;
    var fSeen = fRegSeen + fBossSeen;
    var fTotal = fRegTotal + fBossTotal;
    var eTotal = IKAI.DATA_EQUIP.LIST.length;
    var eSeen = Object.keys(st.codex.equips).length;
    var allDone = hOwn + fSeen + eSeen;
    var allTotal = hTotal + fTotal + eTotal;

    if (subTab === 'synergies' && focusSynId) {
      var sy = IKAI.DATA_SYNERGIES.LIST.filter(function (x) { return x.id === focusSynId; })[0];
      if (sy) {
        var actDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
        var isOn = IKAI.DATA_SYNERGIES.evaluate(actDefs).some(function (x) { return x.id === sy.id; });
        var aIds = IKAI.STATE.getAssaultTeamIds ? IKAI.STATE.getAssaultTeamIds() : [];
        var aDefs = aIds.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
        var aOn = IKAI.DATA_SYNERGIES.evaluate(aDefs).some(function (x) { return x.id === sy.id; });
        IKAI.UPPER.show('図鑑 — ' + sy.name, function (sh) {
          sh.appendChild(IKAI.UPPER.makeHead(sy.cat, sy.name, U.h('span', { cls: 'up-pow', style: { color: isOn ? '#7ef2ab' : '#9aa7bd' }, text: isOn ? '通常部隊で発動中' : '未発動' })));
          sh.appendChild(U.h('div', { cls: 'up-ability-box' }, [
            U.h('span', { cls: 'up-ab-lbl', text: '条件' }),
            U.h('span', { cls: 'txt-main', text: sy.condText })
          ]));
          sh.appendChild(U.h('div', { cls: 'up-ability-box', style: { borderLeftColor: '#54cf8a' } }, [
            U.h('span', { cls: 'up-ab-lbl', style: { background: '#54cf8a' }, text: '効果' }),
            U.h('span', { cls: 'txt-ok', text: sy.statDesc })
          ]));
          sh.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--2' }, [
            IKAI.UPPER.makeStatCell('通常 4人', isOn ? '発動中' : '未発動'),
            IKAI.UPPER.makeStatCell('総力戦 12人', aOn ? '発動中' : '未発動')
          ]));
          sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
            U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '全 ' + IKAI.DATA_SYNERGIES.LIST.length + ' 種のシナジーは重複して同時発動します' })
          ]));
        });
        return;
      }
    }

    if (subTab === 'statuses' && focusStatusId) {
      var sd = C.STATUS_CODEX_LIST.filter(function (x) { return x.id === focusStatusId; })[0];
      if (sd) {
        IKAI.UPPER.show('図鑑 — ' + sd.name, function (sh) {
          sh.appendChild(IKAI.UPPER.makeHead(C.STATUS_KIND_LABEL[sd.kind] || '絵印', sd.name, sd.hard ? U.h('span', { cls: 'up-pow txt-warn', text: 'BOSS耐性逓減' }) : null, sd.color));
          sh.appendChild(U.h('div', { cls: 'up-hero-split', style: { alignItems: 'center', padding: '6px 0' } }, [
            U.h('div', { cls: 'up-portrait-pedestal is-eq', style: { borderColor: sd.color } }, [
              U.statusIcoEl(sd.id, 32)
            ]),
            U.h('div', { cls: 'up-hero-meta', style: { gap: '4px' } }, [
              U.h('div', { cls: 'up-ability-box', style: { borderLeftColor: sd.color, fontSize: '10px' }, text: sd.desc }),
              sd.hard ? U.h('div', { cls: 'up-note-line txt-warn', text: 'BOSS は付与成功ごとに耐性が 100%→50%→25%→0% と変化（耐性中も盾削り+2＆遅延）' }) : null
            ])
          ]));
          sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
            U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: '戦場では文字なしの固有絵印と枠色のみで表示されます' })
          ]));
        }, { accent: sd.color });
        return;
      }
    }

    var lblMap = { heroes: '仲間図鑑', foes: '敵・BOSS図鑑', equips: '装備図鑑', synergies: 'シナジー図鑑', statuses: '状態異常・強化' };
    IKAI.UPPER.show('図鑑 — ' + (lblMap[subTab] || '一覧'), function (sh) {
      var pctAll = allTotal ? Math.round((allDone / allTotal) * 100) : 0;
      sh.appendChild(IKAI.UPPER.makeHead('記録', lblMap[subTab] || '図鑑', U.h('span', { cls: 'up-pow num-mono', text: '総合 ' + pctAll + '%' })));
      sh.appendChild(U.h('div', { cls: 'up-mini-panel' }, [
        U.h('div', { cls: 'row-between' }, [
          U.h('span', { cls: 'up-sec-lbl', text: '図鑑の記録進捗（能力上昇なし）' }),
          U.h('span', { cls: 'num-mono txt-gold', style: { fontSize: '9px' }, text: allDone + ' / ' + allTotal })
        ]),
        IKAI.UPPER.makeProgBar(allDone, allTotal)
      ]));
      sh.appendChild(U.h('div', { cls: 'up-stat-grid up-stat-grid--3' }, [
        IKAI.UPPER.makeStatCell('仲間', hOwn + '/' + hTotal),
        IKAI.UPPER.makeStatCell('一般敵', fRegSeen + '/' + fRegTotal),
        IKAI.UPPER.makeStatCell('BOSS', fBossSeen + '/' + fBossTotal),
        IKAI.UPPER.makeStatCell('装備', eSeen + '/' + eTotal),
        IKAI.UPPER.makeStatCell('シナジー', IKAI.DATA_SYNERGIES.LIST.length + '種'),
        IKAI.UPPER.makeStatCell('絵印', C.STATUS_CODEX_LIST.length + '種')
      ]));
      if (subTab === 'heroes') {
        var elRow = U.h('div', { cls: 'up-res-row' });
        C.ELEMENTS.forEach(function (el) {
          var tot = IKAI.DATA_HEROES.LIST.filter(function (x) { return x.el === el.id; }).length;
          var ow = IKAI.DATA_HEROES.LIST.filter(function (x) { return x.el === el.id && st.codex.heroes[x.id]; }).length;
          elRow.appendChild(U.h('div', { cls: 'up-res-pill' }, [
            U.elIcoEl(el.id, true),
            U.h('span', { cls: 'up-res-val num-mono', style: { color: ow === tot ? '#7ef2ab' : '#c6cfe0' }, text: ow + '/' + tot })
          ]));
        });
        sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
          U.h('div', { cls: 'up-sec-lbl', text: '属性別の加入状況' }),
          elRow
        ]));
      } else if (subTab === 'statuses') {
        sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
          U.h('div', { cls: 'up-ability-box', text: '紫＝行動妨害(5) ／ 橙＝継続被害(4) ／ 赤＝弱体(5) ／ 金＝BREAK(1) ／ 緑＝強化(12)' })
        ]));
      } else {
        sh.appendChild(U.h('div', { cls: 'up-foot-block' }, [
          U.h('div', { cls: 'up-ability-box', text: '一覧の項目をタップすると、大きな動きや詳しい能力・耐性・技を表示します。' })
        ]));
      }
    });
  }

  var SCOPE_LABEL = {
    single: '単体', range: '範囲', all: '全体', self: '自身',
    allySingle: '味方単体', allyAll: '味方全体'
  };
  var DMG_LABEL = { phys: '物理', mag: '魔法', heal: '回復', buff: '補助' };

  function collectFoeHabitats(def) {
    var W = IKAI.DATA_WORLD;
    if (!W) return [];
    var out = [];
    if (def.isBoss) {
      W.NORMAL_AREAS.forEach(function (a) { if (a.bossId === def.id) out.push('通常' + a.num + '章：' + a.name); });
      W.EVENTS.forEach(function (e) { if (e.bossId === def.id) out.push('記録棚：' + e.shortTitle); });
      W.TOWERS.forEach(function (t) { if (t.bossId === def.id) out.push(t.name); });
      W.RAIDS.forEach(function (r) { if (r.bossId === def.id) out.push('レイド：' + r.name); });
      W.ASSAULTS.forEach(function (as) { if (as.bossId === def.id) out.push('総力戦：' + as.rec); });
    } else {
      W.NORMAL_AREAS.forEach(function (a) { if (a.pool && a.pool.indexOf(def.id) >= 0) out.push('通常' + a.num + '章'); });
      W.EVENTS.forEach(function (e) { if (e.pool && e.pool.indexOf(def.id) >= 0) out.push(e.shortTitle); });
      if (def.id.indexOf('slime') >= 0) out.push('巨粘体レイド');
      if (def.id.indexOf('e_coffer_') === 0) out.push('レイド：鎖封の禁書守護者');
      if (def.id.indexOf('e_tinsoldier_') === 0) { out.push('レイド：機巧の大達磨王'); out.push('レイド：蒼穹の魔導飛空艦'); }
      if (def.id.indexOf('e_kintsugi_') === 0) out.push('レイド：星環の六翼熾天使');
      out.push('塔Ⅰ〜Ⅲ');
    }
    return out;
  }

  function makeStatBar(label, val, maxVal, color, maxCompare) {
    var pct = Math.min(100, Math.round((val / Math.max(1, maxVal)) * 100));
    var mPct = maxCompare ? Math.min(100, Math.round((maxCompare / Math.max(1, maxVal)) * 100)) : 0;
    return U.h('div', { cls: 'cx-stat-row' }, [
      U.h('span', { cls: 'txt-dim', text: label }),
      U.h('div', { cls: 'cx-bar-track' }, [
        maxCompare ? U.h('div', { cls: 'cx-bar-fill--max', style: { width: mPct + '%' } }) : null,
        U.h('div', { cls: 'cx-bar-fill', style: { width: pct + '%', background: color } })
      ]),
      U.h('span', { cls: 'num-mono', style: { textAlign: 'right', fontSize: '9.5px' }, text: U.fmtNum(val) })
    ]);
  }

  function formatFxText(fxList) {
    if (!fxList || !fxList.length) return [];
    return fxList.map(function (ef) {
      var sd = C.STATUSES[ef.id];
      var nm = sd ? sd.name : ef.id;
      var ch = Math.round((ef.ch || 1) * 100);
      return U.h('span', { cls: 'tag-chip', style: { fontSize: '8.5px', padding: '0 3px', gap: '2px' } }, [
        U.statusIcoEl(ef.id, 16),
        nm + (ch < 100 ? ch + '%' : '') + (ef.dur ? ' ' + ef.dur + 'T' : '')
      ]);
    });
  }

  // ZERO-SCROLL Hero Detail Sheet (MOVING animation, NO lore, detailed base vs ☆7 stats / skills / tree!)
  function openHeroCodexSheet(def) {
    var st = IKAI.STATE.get();
    var owned = Boolean(st.heroes[def.id]);
    var view = 'stats'; // 'stats' | 'traits' | 'skills' | 'tree'
    var showMax = false;
    function show() {
      IKAI.SHELL.openSheet('仲間図鑑：' + def.name, function (box) {
        var smInit = C.STAR_MULT[def.initStars] || 1;
        var smMax = C.STAR_MULT[7] || 3.64;
        var smCur = showMax ? smMax : smInit;
        var dispHp = Math.round(def.base.hp * smCur);
        var dispAtk = Math.round(def.base.atk * smCur);
        var dispMag = Math.round(def.base.mag * smCur);
        var dispDef = Math.round(def.base.def * smCur);
        var dispMdef = Math.round(def.base.mdef * smCur);
        var dispSpd = def.base.spd + ((showMax ? 7 : def.initStars) - 1) * 2;

        // 4-way detailed view switch: 能力 / 特徴 / 固有・技 / ツリー (large animated showcase is shown in upper stage!)
        box.appendChild(U.h('div', { cls: 'grid-4', style: { gap: '3px', flex: '0 0 auto' } }, [
          ['stats',  '能力'],
          ['traits', '特徴'],
          ['skills', '固有・技'],
          ['tree',   'ツリー']
        ].map(function (tp) {
          return U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs' + (view === tp[0] ? ' is-active' : ''),
            style: { padding: '2px 2px', fontSize: '9.5px' },
            text: tp[1],
            onClick: function () { IKAI.AUDIO.play('tap'); view = tp[0]; show(); }
          });
        })));

        if (view === 'stats') {
          box.appendChild(U.h('div', { cls: 'row-between', style: { flex: '0 0 auto' } }, [
            U.h('span', { cls: 'txt-sub', style: { fontSize: '9.5px' }, text: '表示基準：' + (showMax ? U.starsText(7) + '（最大基礎）' : U.starsText(def.initStars) + '（初期基礎）') }),
            U.h('button', {
              type: 'button', cls: 'btn-pill btn-xs' + (showMax ? ' is-gold' : ''),
              text: showMax ? '初期星へ' : '最高星比較',
              onClick: function () { IKAI.AUDIO.play('tap'); showMax = !showMax; show(); }
            })
          ]));

          box.appendChild(U.h('div', { cls: 'cx-panel', style: { display: 'flex', flexDirection: 'column', gap: '5px', padding: '7px 9px', flex: '1 1 0', justifyContent: 'center', minHeight: '0' } }, [
            makeStatBar('HP',   dispHp,   Math.round(1600 * smMax), 'linear-gradient(90deg,#2fa86a,#6ff2a8)', Math.round(def.base.hp * smMax)),
            makeStatBar('物攻', dispAtk,  Math.round(280 * smMax),  'linear-gradient(90deg,#d9523b,#ff9466)', Math.round(def.base.atk * smMax)),
            makeStatBar('魔攻', dispMag,  Math.round(280 * smMax),  'linear-gradient(90deg,#7c4dff,#c896ff)', Math.round(def.base.mag * smMax)),
            makeStatBar('物防', dispDef,  Math.round(180 * smMax),  'linear-gradient(90deg,#4884c4,#8cc8ff)', Math.round(def.base.def * smMax)),
            makeStatBar('魔防', dispMdef, Math.round(180 * smMax),  'linear-gradient(90deg,#3d9ca8,#8ef0f5)', Math.round(def.base.mdef * smMax)),
            makeStatBar('速度', dispSpd,  160,                      'linear-gradient(90deg,#c99c28,#ffe270)', def.base.spd + 12)
          ]));

          var clsDef = C.CLASS_MAP[def.cls];
          box.appendChild(U.h('div', { cls: 'stat-mini-grid', style: { flex: '0 0 auto', margin: '0', gap: '4px' } }, [
            ['会心率', U.fmtPct(def.base.crit)],
            ['会心倍', '150%'],
            ['盾削り', String(def.base.brk)],
            ['狙われ', String(clsDef ? clsDef.hate : 25)]
          ].map(function (kv) {
            return U.h('div', { cls: 'stat-mini-cell', style: { padding: '5px 4px', lineHeight: '1.2' } }, [
              U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px' }, text: kv[0] }),
              U.h('strong', { cls: 'num-mono', style: { fontSize: '11px' }, text: kv[1] })
            ]);
          })));
        } else if (view === 'traits') {
          var resChips = [];
          Object.keys(def.res || {}).forEach(function (ek) {
            var v = def.res[ek];
            if (!v || !C.EL_MAP[ek]) return;
            resChips.push(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-ok' : 'txt-bad'), style: { fontSize: '9px', padding: '1px 5px' } }, [
              U.elIcoEl(ek, true), C.EL_MAP[ek].name + (v > 0 ? '+' : '-') + Math.round(Math.abs(v) * 100) + '%'
            ]));
          });
          var recChips = (def.recModes || []).map(function (rm) {
            return U.h('span', { cls: 'tag-chip txt-gold', style: { fontSize: '9px', padding: '1px 5px' }, text: rm });
          });
          var weakMapH = { fire: '水', water: '風', wind: '炎', light: '闇', dark: '光', neutral: 'なし' };
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '7px 9px', fontSize: '10px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
            U.h('div', { cls: 'txt-gold', style: { fontWeight: '800', fontSize: '10.5px' }, text: '固有・' + def.ability.name }),
            U.h('div', { cls: 'txt-sub', style: { lineHeight: '1.35' }, text: def.ability.desc })
          ]));
          box.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '6px 9px', fontSize: '9.5px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
              U.h('span', { cls: 'txt-dim', text: '属性耐性：' }),
              U.h('span', { cls: 'tag-chip txt-warn', style: { fontSize: '8.5px', padding: '0 4px' }, text: '不利:' + (weakMapH[def.el] || 'なし') })
            ].concat(resChips.length ? resChips : [U.h('span', { cls: 'txt-sub', text: '標準' })]))
          ]));
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '6px 9px', fontSize: '9.5px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '3px' } }, [
            U.h('div', { cls: 'row-wrap', style: { gap: '4px', alignItems: 'center' } }, [
              U.h('strong', { cls: 'txt-gold', style: { fontSize: '9.5px' }, text: '活躍舞台：' })
            ].concat(recChips.length ? recChips : [U.h('span', { cls: 'txt-sub', text: '全般' })]))
          ]));
          box.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '7px 9px', fontSize: '9.5px', flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '5px' } }, [
            U.h('div', { cls: 'row-between', style: { gap: '6px' } }, [
              U.h('span', { cls: 'txt-dim', text: '初期加入先' }),
              U.h('strong', { cls: 'txt-main', style: { fontSize: '9.5px' }, text: def.obtain })
            ]),
            U.h('div', { cls: 'row-between', style: { gap: '6px' } }, [
              U.h('span', { cls: 'txt-dim', text: '欠片の入手先' }),
              U.h('strong', { cls: 'txt-main', style: { fontSize: '9.5px' }, text: def.shardSource || def.obtain })
            ]),
            U.h('div', { cls: 'row-between', style: { gap: '6px' } }, [
              U.h('span', { cls: 'txt-dim', text: '所持欠片' }),
              U.h('strong', { cls: 'num-mono txt-gold', text: U.fmtNum((st.shards && st.shards[def.id]) || 0) })
            ])
          ]));
        } else if (view === 'skills') {
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '5px 8px', fontSize: '9.5px', flex: '0 0 auto', lineHeight: '1.28' } }, [
            U.h('strong', { cls: 'txt-gold', text: '固有・' + def.ability.name + '：' }),
            U.h('span', { cls: 'txt-sub', text: def.ability.desc })
          ]));
          var skWrap = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(3, minmax(0, 1fr))', gap: '4px' } });
          def.skills.forEach(function (sk, si) {
            var skIco = sk.dmgType === 'mag' ? U.icoEl(11, 0, true) : sk.dmgType === 'heal' ? U.statusIcoEl('regen', 16) : sk.dmgType === 'buff' ? U.statusIcoEl('atkUp', 16) : U.icoEl(10, 0, true);
            var tags = [
              (DMG_LABEL[sk.dmgType] || '攻撃') + '・' + (SCOPE_LABEL[sk.scope] || sk.scope),
              (sk.mult > 0 ? U.fmtMult(sk.mult) : '補助') + (sk.hits > 1 ? '×' + sk.hits : ''),
              '待機' + sk.ct,
              '盾-' + (sk.brk || 0)
            ];
            if (sk.pen) tags.push('貫通' + Math.round(sk.pen * 100) + '%');
            if (sk.delay) tags.push('遅延' + Math.round(sk.delay * 100) + '%');
            var fxEls = formatFxText(sk.fx);
            skWrap.appendChild(U.h('div', { cls: 'cx-skill-card' + (si === 2 ? ' is-ult' : ''), style: { padding: '4px 7px', gap: '2px' } }, [
              U.h('div', { cls: 'row-between', style: { gap: '4px' } }, [
                U.h('strong', { cls: 'row-wrap' + (si === 2 ? ' txt-gold' : ''), style: { gap: '3px', fontSize: '10px' } }, [skIco, '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + ' ' + sk.name]),
                U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '8px', flexShrink: '0' }, text: tags.join(' / ') })
              ]),
              U.h('div', { cls: 'txt-sub', style: { fontSize: '9px', lineHeight: '1.24' }, text: sk.desc }),
              fxEls.length ? U.h('div', { cls: 'row-wrap', style: { gap: '2px' } }, fxEls) : null
            ]));
          });
          box.appendChild(skWrap);
        } else {
          var ownH = st.heroes[def.id];
          var brWrap = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(' + Math.max(1, (def.trees || []).length) + ', minmax(0, 1fr))', gap: '4px' } });
          (def.trees || []).forEach(function (br) {
            brWrap.appendChild(U.h('div', { cls: 'tree-branch', style: { marginBottom: '0', padding: '4px 6px', display: 'flex', flexDirection: 'column', minHeight: '0', overflow: 'hidden' } }, [
              U.h('strong', { cls: 'txt-gold', style: { fontSize: '9.5px', flex: '0 0 auto' }, text: br.name }),
              U.h('div', { cls: 'tree-nodes', style: { flex: '1 1 0', minHeight: '0', marginTop: '2px', gap: '3px' } }, br.nodes.map(function (nd, ni) {
                var active = ownH && ownH.tree && ownH.tree.indexOf(nd.id) >= 0;
                return U.h('div', {
                  cls: 'tree-node' + (active ? ' is-on' : '') + (ni === 3 ? ' is-cap' : ''),
                  style: { minHeight: '0', padding: '2px', fontSize: '8px', justifyContent: 'center', textAlign: 'center', display: 'flex', flexDirection: 'column' }
                }, [
                  U.h('strong', { style: { fontSize: '8.2px', lineHeight: '1.08' }, text: nd.name }),
                  U.h('span', { style: { fontSize: '7.4px', color: active ? '#ffe9a6' : '#c6d2e8', lineHeight: '1.1' }, text: nd.desc })
                ]);
              }))
            ]));
          });
          box.appendChild(U.h('div', { cls: 'txt-sub', style: { fontSize: '9.5px', flex: '0 0 auto' }, text: U.starsText(7) + ' 到達で解放（最大 ' + IKAI.CONFIG.TREE_MAX_POINTS + ' 箇所習得可能）' }));
          box.appendChild(brWrap);
        }
      }, null, {
        noScroll: true,
        upperInfo: {
          title: '仲間図鑑 — ' + def.name,
          accent: IKAI.UPPER.elColor(def.el),
          buildFn: function (sh) {
            IKAI.UPPER.buildHeroShowcase(sh, def, showMax ? null : st.heroes[def.id], {
              badge: owned ? '加入済' : '未加入',
              rawBase: true,
              previewMax: showMax,
              starNote: showMax ? '最大突破時' : '初期基準',
              dualAnim: true,
              showObtain: true
            });
          }
        }
      });
    }
    show();
  }

  // ZERO-SCROLL 2-Tab Foe / BOSS Detail Sheet (animated, NO lore, NO meta '待機' badge, SQUARE boss thumb!)
  function openFoeCodexSheet(def) {
    var bossCatName = def.isBoss ? ({ normal: '通常 BOSS', event: '記録棚 BOSS', tower: '塔 BOSS', raid: 'レイド BOSS', assault: '総力戦 BOSS' }[def.cat] || 'BOSS') : null;
    var habitats = collectFoeHabitats(def);
    var fView = 'stats'; // 'stats' | 'skills'
    function show() {
      IKAI.SHELL.openSheet((def.isBoss ? 'BOSS図鑑：' : '敵図鑑：') + def.name, function (box) {
        // 2-way switch: 能力・耐性 / 技 (large animated showcase is shown in upper stage!)
        box.appendChild(U.h('div', { cls: 'grid-2', style: { gap: '4px', flex: '0 0 auto' } }, [
          ['stats',  '能力・耐性'],
          ['skills', '技（' + def.skills.length + '）']
        ].map(function (tp) {
          return U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs' + (fView === tp[0] ? ' is-active' : ''),
            text: tp[1],
            onClick: function () { IKAI.AUDIO.play('tap'); fView = tp[0]; show(); }
          });
        })));

        if (fView === 'stats') {
          var isScoreBoss = (def.cat === 'assault');
          var hpCap = def.isBoss ? 14000 : 2600;
          var atkCap = def.isBoss ? 250 : 170;
          var defCap = def.isBoss ? 360 : 140;
          box.appendChild(U.h('div', { cls: 'cx-panel', style: { display: 'flex', flexDirection: 'column', gap: '5px', padding: '7px 9px', flex: '1 1 0', justifyContent: 'center', minHeight: '0' } }, [
            isScoreBoss
              ? U.h('div', { cls: 'cx-stat-row' }, [U.h('span', { cls: 'txt-dim', text: 'HP' }), U.h('div', { cls: 'cx-bar-track' }, U.h('div', { cls: 'cx-bar-fill', style: { width: '100%', background: 'linear-gradient(90deg,#7c38a8,#d878ff)' } })), U.h('span', { cls: 'num-mono txt-gold', style: { textAlign: 'right', fontSize: '9px' }, text: '総力計測' })])
              : makeStatBar('HP', def.base.hp, hpCap, 'linear-gradient(90deg,#2fa86a,#6ff2a8)'),
            makeStatBar('物攻', def.base.atk, atkCap, 'linear-gradient(90deg,#d9523b,#ff9466)'),
            makeStatBar('魔攻', def.base.mag, atkCap, 'linear-gradient(90deg,#7c4dff,#c896ff)'),
            makeStatBar('物防', def.base.def, defCap, 'linear-gradient(90deg,#4884c4,#8cc8ff)'),
            makeStatBar('魔防', def.base.mdef, defCap, 'linear-gradient(90deg,#3d9ca8,#8ef0f5)'),
            makeStatBar('速度', def.base.spd, 140, 'linear-gradient(90deg,#c99c28,#ffe270)')
          ]));

          var weakMap = { fire: '水', water: '風', wind: '炎', light: '闇', dark: '光', neutral: 'なし' };
          var affRow = U.h('div', { cls: 'row-wrap', style: { gap: '3px', alignItems: 'center' } }, [
            U.h('span', { cls: 'tag-chip txt-ok', style: { fontSize: '8.5px', padding: '1px 5px' }, text: '弱点:' + (weakMap[def.el] || 'なし') }),
            U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '8.5px', padding: '1px 5px' }, text: '会心 ' + U.fmtPct(def.base.crit || 0.08) })
          ]);
          if (def.res) {
            Object.keys(def.res).forEach(function (ek) {
              var v = def.res[ek];
              if (!v || !C.EL_MAP[ek]) return;
              affRow.appendChild(U.h('span', { cls: 'tag-chip ' + (v > 0 ? 'txt-sub' : 'txt-ok'), style: { fontSize: '8.5px', padding: '1px 5px' } }, [
                U.elIcoEl(ek, true), C.EL_MAP[ek].name + (v > 0 ? '+' : '-') + Math.round(Math.abs(v) * 100) + '%'
              ]));
            });
          }
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '6px 8px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
            affRow,
            U.h('div', { cls: 'txt-sub', style: { fontSize: '9px', lineHeight: '1.28', paddingTop: '3px', borderTop: '1px solid rgba(214,170,82,0.22)' }, text: '出現：' + (habitats.length ? habitats.slice(0, 5).join(' ／ ') : '各地') })
          ]));
        } else {
          var skWrap = U.h('div', { style: { display: 'grid', gridTemplateRows: 'repeat(' + Math.max(1, def.skills.length) + ', minmax(0, 1fr))', gap: '5px', flex: '1 1 0', minHeight: '0' } });
          def.skills.forEach(function (sk, si) {
            var fxEls = formatFxText(sk.fx);
            skWrap.appendChild(U.h('div', { cls: 'cx-skill-card' + (sk.isUlt ? ' is-ult' : ''), style: { padding: '6px 8px', gap: '3px' } }, [
              U.h('div', { cls: 'row-between', style: { gap: '4px', flexWrap: 'nowrap' } }, [
                U.h('strong', { cls: sk.isUlt ? 'txt-warn' : '', style: { fontSize: '10.5px', lineHeight: '1.2' }, text: '技' + ['Ⅰ', 'Ⅱ', 'Ⅲ'][si] + ' ' + sk.name + (sk.isUlt ? ' ★' : '') }),
                U.h('span', { cls: 'tag-chip num-mono', style: { fontSize: '8.5px', padding: '1px 5px', flexShrink: '0' }, text: (DMG_LABEL[sk.dmgType] || '補') + '・' + (SCOPE_LABEL[sk.scope] || sk.scope) + (sk.mult > 0 ? ' ' + U.fmtMult(sk.mult) : '') + (sk.hits > 1 ? '×' + sk.hits : '') + ' 待機' + sk.ct })
              ]),
              sk.desc ? U.h('div', { cls: 'txt-sub', style: { fontSize: '9.2px', lineHeight: '1.26' }, text: sk.desc }) : null,
              fxEls.length
                ? U.h('div', { cls: 'row-wrap', style: { gap: '3px', marginTop: '1px' } }, fxEls)
                : U.h('div', { cls: 'txt-dim', style: { fontSize: '8.5px', lineHeight: '1.2' }, text: '追加効果なし' })
            ]));
          });
          box.appendChild(skWrap);
        }
      }, null, {
        noScroll: true,
        upperInfo: {
          title: (def.isBoss ? 'BOSS図鑑 — ' : '敵図鑑 — ') + def.name,
          accent: def.isBoss ? '#ef6347' : IKAI.UPPER.elColor(def.el),
          buildFn: function (sh) {
            IKAI.UPPER.buildFoeShowcase(sh, def, {
              badge: bossCatName || (def.isBig ? '大型' : '一般'),
              shield: def.base && def.base.shield,
              habitats: habitats,
              extraChips: [
                def.cls && C.CLASS_MAP[def.cls] ? U.h('span', { cls: 'up-chip', text: C.CLASS_MAP[def.cls].name }) : null,
                def.recTag ? U.h('span', { cls: 'up-chip txt-gold', text: def.recTag }) : null
              ]
            });
          }
        }
      });
    }
    show();
  }

  // ZERO-SCROLL 2-Tab Equipment Detail Sheet (NO lore, NO meta 'つなぎ' label!)
  function openEquipCodexSheet(def) {
    var sDef = IKAI.DATA_EQUIP.SET_MAP[def.setId];
    var sl = C.SLOT_MAP[def.slot];
    var haveShards = (IKAI.STATE.get().equipShards && IKAI.STATE.get().equipShards[def.id]) || 0;
    var eView = 'qual'; // 'qual' | 'max'
    function fmtFlat(es) {
      var tx = [];
      if (es.flat.hp) tx.push('HP+' + U.fmtNum(es.flat.hp));
      if (es.flat.atk) tx.push('攻+' + U.fmtNum(es.flat.atk));
      if (es.flat.mag) tx.push('魔+' + U.fmtNum(es.flat.mag));
      if (es.flat.def) tx.push('防+' + U.fmtNum(es.flat.def));
      if (es.flat.mdef) tx.push('魔防+' + U.fmtNum(es.flat.mdef));
      if (es.flat.spd) tx.push('速+' + es.flat.spd);
      if (es.flat.crit) tx.push('会+' + Math.round(es.flat.crit * 100) + '%');
      if (es.flat.brk) tx.push('破+' + es.flat.brk);
      return tx.join(' ');
    }
    function show() {
      IKAI.SHELL.openSheet('装備図鑑：' + def.name, function (box) {
        // 2-way switch: 品質一覧 / 極・セット (full showcase rendered in upper stage!)
        box.appendChild(U.h('div', { cls: 'grid-2', style: { gap: '4px', flex: '0 0 auto' } }, [
          ['qual', '品質一覧'],
          ['max',  '極・セット効果']
        ].map(function (tp) {
          return U.h('button', {
            type: 'button', cls: 'btn-sec btn-xs' + (eView === tp[0] ? ' is-active' : ''),
            text: tp[1],
            onClick: function () { IKAI.AUDIO.play('tap'); eView = tp[0]; show(); }
          });
        })));

        if (eView === 'qual') {
          var qList = U.h('div', { style: { flex: '1 1 0', minHeight: '0', display: 'grid', gridTemplateRows: 'repeat(5, minmax(0, 1fr))', gap: '4px' } });
          C.QUALITIES.forEach(function (q) {
            var es = IKAI.FORMULAS.calcEquipStats({ id: def.id, quality: q.id, stars: 1 });
            qList.appendChild(U.h('div', { cls: 'cx-panel' + (q.id === 4 ? ' cx-panel--brass' : ''), style: { padding: '4px 8px', fontSize: '9.5px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '4px' } }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '5px', flexWrap: 'nowrap', alignItems: 'center' } }, [
                U.h('span', { cls: 'tag-chip tag-chip--q' + q.id, style: { fontSize: '9px' }, text: q.name + ' ×' + q.mult.toFixed(2) }),
                U.h('span', { cls: 'num-mono', style: { fontSize: '9.5px' }, text: fmtFlat(es) })
              ]),
              U.h('span', { cls: q.canBreak ? 'txt-gold' : 'txt-dim', style: { fontSize: '8.5px', flexShrink: '0' }, text: (q.canBreak ? '極突破対応 / ' : '') + '売欠片' + q.shard })
            ]));
          });
          box.appendChild(qList);
        } else {
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '7px 9px', fontSize: '10px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
            U.h('strong', { cls: 'txt-gold', text: sDef.name + '系列 セット効果' }),
            U.h('div', { cls: 'txt-main', style: { lineHeight: '1.3' }, text: '2箇所：' + sDef.s2.desc }),
            U.h('div', { cls: 'txt-ok', style: { lineHeight: '1.3' }, text: '4箇所：' + sDef.s4.desc })
          ]));
          var esMax = IKAI.FORMULAS.calcEquipStats({ id: def.id, quality: 4, stars: 7 });
          box.appendChild(U.h('div', { cls: 'cx-panel cx-panel--brass', style: { padding: '7px 9px', fontSize: '9.8px', flex: '0 0 auto', display: 'flex', flexDirection: 'column', gap: '4px' } }, [
            U.h('strong', { cls: 'txt-gold', text: '【極】固有強化（突破対象）' }),
            U.h('div', { cls: 'txt-sub', style: { lineHeight: '1.32' }, text: 'HP/物攻/魔攻+18%・物防/魔防+15%・速+8・会心+10%・破+2・異常命中+18%' }),
            U.h('div', { cls: 'num-mono txt-ok', style: { paddingTop: '3px', borderTop: '1px solid rgba(214,170,82,0.24)' }, text: '極 ' + U.starsText(7) + ' 時：' + fmtFlat(esMax) })
          ]));
          box.appendChild(U.h('div', { cls: 'cx-panel', style: { padding: '6px 9px', fontSize: '9.5px', flex: '1 1 0', minHeight: '0', display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '4px' } }, [
            U.h('div', { cls: 'row-between' }, [
              U.h('span', { cls: 'txt-dim', text: '主な入手先' }),
              U.h('strong', { cls: 'txt-main', text: sDef.source })
            ]),
            U.h('div', { cls: 'row-between' }, [
              U.h('span', { cls: 'txt-dim', text: '所持同名欠片' }),
              U.h('strong', { cls: 'num-mono txt-gold', text: U.fmtNum(haveShards) })
            ])
          ]));
        }
      }, null, {
        noScroll: true,
        upperInfo: {
          title: '装備図鑑 — ' + def.name,
          accent: '#ffd65c',
          buildFn: function (sh) {
            IKAI.UPPER.buildEquipShowcase(sh, def, null, null, {
              badge: sl.name,
              quality: 4,
              stars: eView === 'max' ? 7 : 1,
              ownerText: '主な入手先：' + sDef.source + (def.isEvent ? '（記録棚）' : '')
            });
          }
        }
      });
    }
    show();
  }

  function render(container) {
    var st = IKAI.STATE.get();
    U.clearEl(container);
    updateCodexUpper(st);

    var hTotal = IKAI.DATA_HEROES.LIST.length;
    var hOwn = Object.keys(st.codex.heroes).length;
    var fSeen = Object.keys(st.codex.foes).length;
    var eSeen = Object.keys(st.codex.equips).length;
    var fTotal = IKAI.DATA_ENEMIES.LIST.length + IKAI.DATA_BOSSES.LIST.length;

    var bar = U.h('div', { cls: 'sub-tab-bar sub-tab-bar--grid5' });
    [
      ['heroes',    '仲間',     hOwn + '/' + hTotal],
      ['foes',      '敵',       fSeen + '/' + fTotal],
      ['equips',    '装備',     eSeen + '/' + IKAI.DATA_EQUIP.LIST.length],
      ['synergies', 'シナジー', String(IKAI.DATA_SYNERGIES.LIST.length)],
      ['statuses',  '状態異常', String(C.STATUS_CODEX_LIST.length)]
    ].forEach(function (t) {
      bar.appendChild(U.h('button', {
        type: 'button',
        cls: 'sub-tab-btn' + (subTab === t[0] ? ' is-active' : ''),
        onClick: function () { IKAI.AUDIO.play('tab'); subTab = t[0]; focusSynId = null; focusStatusId = null; render(container); }
      }, [
        U.h('span', { text: t[1] }),
        U.h('span', { cls: 'sub-tab-cnt num-mono', text: t[2] })
      ]));
    });
    container.appendChild(bar);

    var sv = U.createScrollView('codex_' + subTab);
    var box = sv.body;

    if (subTab === 'heroes') {
      // Attribute & Gender filter chips
      var hf = U.h('div', { cls: 'cx-filter-bar' });
      [['all', '全属']].concat(C.ELEMENTS.map(function (e) { return [e.id, e.name]; })).forEach(function (p) {
        hf.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (hElFilt === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); hElFilt = p[0]; render(container); }
        }));
      });
      [['all', '全性'], ['m', '男'], ['f', '女'], ['u', '不明']].forEach(function (p) {
        hf.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (hGenFilt === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); hGenFilt = p[0]; render(container); }
        }));
      });
      box.appendChild(hf);

      U.sortHeroes(IKAI.DATA_HEROES.LIST).filter(function (d) {
        if (hElFilt !== 'all' && d.el !== hElFilt) return false;
        if (hGenFilt !== 'all' && (d.gender || 'u') !== hGenFilt) return false;
        return true;
      }).forEach(function (d) {
        var seen = Boolean(st.heroes[d.id]);
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openHeroCodexSheet(d); }
        }, [
          U.makeUnitThumb('hero', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              U.starsEl(d.initStars),
              U.genderChip(d.gender, true),
              d.isBike ? U.h('span', { cls: 'tag-chip txt-gold', text: '二輪' }) : null,
              d.isCar ? U.h('span', { cls: 'tag-chip txt-gold', text: '車両' }) : null,
              d.quadruped ? U.h('span', { cls: 'tag-chip txt-warn', text: '人外' }) : null,
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '加入済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name])
            ])
          ])
        ]));
      });
    } else if (subTab === 'foes') {
      // Rich filter bar — NEVER writes "通常敵"!
      var nEn = IKAI.DATA_ENEMIES.LIST.length;
      var nBs = IKAI.DATA_BOSSES.LIST.length;
      var fKindBar = U.h('div', { cls: 'cx-filter-bar' });
      [['all', '全て(' + (nEn + nBs) + ')'], ['general', '一般(' + nEn + ')'], ['boss', 'BOSS(' + nBs + ')']].forEach(function (p) {
        fKindBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (foeKind === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); foeKind = p[0]; render(container); }
        }));
      });
      [['all', '全属']].concat(C.ELEMENTS.map(function (e) { return [e.id, e.name]; })).forEach(function (p) {
        fKindBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (foeEl === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); foeEl = p[0]; render(container); }
        }));
      });
      box.appendChild(fKindBar);

      var fRaceBar = U.h('div', { cls: 'cx-filter-bar' });
      [['all', '全種族']].concat(C.RACES.map(function (r) { return [r.id, r.name]; })).forEach(function (p) {
        fRaceBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (foeRace === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); foeRace = p[0]; render(container); }
        }));
      });
      box.appendChild(fRaceBar);

      var allF = U.sortFoes(IKAI.DATA_ENEMIES.LIST.concat(IKAI.DATA_BOSSES.LIST)).filter(function (x) {
        if (foeKind === 'general' && x.isBoss) return false;
        if (foeKind === 'boss' && !x.isBoss) return false;
        if (foeRace !== 'all' && x.race !== foeRace) return false;
        if (foeEl !== 'all' && x.el !== foeEl) return false;
        return true;
      });
      allF.forEach(function (d) {
        var seen = Boolean(st.codex.foes[d.id]);
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (d.isBoss ? ' is-boss' : '') + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openFoeCodexSheet(d); }
        }, [
          U.makeUnitThumb(d.isBoss ? 'boss' : 'enemy', d.id),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              d.isBoss ? U.h('span', { cls: 'tag-chip tag-chip--boss', text: 'BOSS' }) : null,
              d.isBig ? U.h('span', { cls: 'tag-chip txt-warn', text: '大型' }) : null,
              U.h('span', { cls: 'card-name', text: d.name }),
              seen ? U.h('span', { cls: 'tag-chip txt-ok', text: '遭遇済' }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap el-' + d.el, style: { gap: '2px' } }, [U.elIcoEl(d.el, true), C.EL_MAP[d.el].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.raceIcoEl(d.race, true), C.RACE_MAP[d.race].name]),
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.clsIcoEl(d.cls, true), C.CLASS_MAP[d.cls].name]),
              U.h('span', { cls: 'num-mono', text: '盾 ' + d.base.shield })
            ])
          ])
        ]));
      });
      if (!allF.length) {
        box.appendChild(U.h('div', { cls: 'info-plate txt-dim', style: { textAlign: 'center', padding: '14px' }, text: '条件に一致する敵がいません' }));
      }
    } else if (subTab === 'equips') {
      U.sortEquipDefs(IKAI.DATA_EQUIP.LIST).forEach(function (d) {
        var seen = Boolean(st.codex.equips[d.id]);
        var sl = C.SLOT_MAP[d.slot];
        var sDef = IKAI.DATA_EQUIP.SET_MAP[d.setId];
        var sh = (st.equipShards && st.equipShards[d.id]) || 0;
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap' + (!seen ? ' is-locked-unit' : ''),
          onClick: function () { IKAI.AUDIO.play('tap'); openEquipCodexSheet(d); }
        }, [
          U.equipIconEl(sl.idx, d.ico, seen ? 2 : 0),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('span', { cls: 'card-name', text: d.name }),
              d.isEvent ? U.h('span', { cls: 'tag-chip txt-gold', text: '記録棚' }) : null,
              sh > 0 ? U.h('span', { cls: 'tag-chip num-mono', text: '欠片' + sh }) : null
            ]),
            U.h('div', { cls: 'card-meta' }, [
              U.h('span', { cls: 'row-wrap', style: { gap: '2px' } }, [U.icoEl(sl.ico[0], sl.ico[1], true), sl.name]),
              U.h('span', { text: sDef.name + '系列' }),
              U.h('span', { cls: 'txt-dim', text: sDef.source })
            ])
          ])
        ]));
      });
    } else if (subTab === 'synergies') {
      var activeDefs = st.party.map(function (id) { return IKAI.DATA_HEROES.MAP[id]; }).filter(Boolean);
      var activeIds = IKAI.DATA_SYNERGIES.evaluate(activeDefs).map(function (s) { return s.id; });
      IKAI.DATA_SYNERGIES.LIST.forEach(function (sy) {
        var on = activeIds.indexOf(sy.id) >= 0;
        var isSel = focusSynId === sy.id;
        box.appendChild(U.h('div', {
          cls: 'info-plate' + (on ? ' info-plate--brass' : ''),
          style: { padding: '6px 9px', cursor: 'pointer', borderColor: isSel ? 'var(--brass-hi)' : '' },
          onClick: function () { IKAI.AUDIO.play('tap'); focusSynId = sy.id; render(container); }
        }, [
          U.h('div', { cls: 'row-between' }, [
            U.h('strong', { cls: on ? 'txt-gold' : '', text: '[' + sy.cat + '] ' + sy.name }),
            on ? U.h('span', { cls: 'tag-chip txt-ok', text: '発動中' }) : null
          ]),
          U.h('div', { cls: 'txt-sub', style: { fontSize: '10.5px', marginTop: '2px' }, text: '条件：' + sy.condText }),
          U.h('div', { cls: 'txt-ok', style: { fontSize: '10.5px' }, text: '効果：' + sy.statDesc })
        ]));
      });
    } else {
      var sBar = U.h('div', { cls: 'cx-filter-bar' });
      [
        ['all', '全て(27)'],
        ['cc', '妨害(5)'],
        ['dot', '継続(4)'],
        ['debuff', '弱体(5)'],
        ['break', 'BREAK(1)'],
        ['buff', '強化(12)']
      ].forEach(function (p) {
        sBar.appendChild(U.h('button', {
          type: 'button', cls: 'btn-pill btn-xs' + (statusFilter === p[0] ? ' is-gold' : ''), text: p[1],
          onClick: function () { IKAI.AUDIO.play('tap'); statusFilter = p[0]; render(container); }
        }));
      });
      box.appendChild(sBar);

      C.STATUS_CODEX_LIST.filter(function (s) {
        return statusFilter === 'all' || s.kind === statusFilter;
      }).forEach(function (sd) {
        var isSelSt = focusStatusId === sd.id;
        box.appendChild(U.h('div', {
          cls: 'card-item card-item--tap',
          style: { alignItems: 'center', borderColor: isSelSt ? sd.color : '' },
          onClick: function () { IKAI.AUDIO.play('tap'); focusStatusId = sd.id; render(container); }
        }, [
          U.h('div', { cls: 'st-codex-box st-ico-btn--' + sd.kind }, U.statusIcoEl(sd.id, 32)),
          U.h('div', { cls: 'card-main' }, [
            U.h('div', { cls: 'card-title-row' }, [
              U.h('strong', { style: { color: sd.color, fontSize: '12.5px' }, text: sd.name }),
              U.h('span', { cls: 'tag-chip', text: C.STATUS_KIND_LABEL[sd.kind] || '' }),
              sd.hard ? U.h('span', { cls: 'tag-chip txt-warn', text: 'BOSS耐性逓減' }) : null
            ]),
            U.h('div', { style: { fontSize: '11px', color: 'var(--text-main)' }, text: sd.desc })
          ])
        ]));
      });
    }

    container.appendChild(sv.el);
    sv.restore();
  }

  IKAI.SHELL.registerTab('codex', render);
})(window);
