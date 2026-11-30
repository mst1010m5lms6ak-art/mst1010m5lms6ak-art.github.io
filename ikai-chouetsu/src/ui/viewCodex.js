// Codex (図鑑) View (v2 Overhaul: Full 18-Status Dictionary + Synergy Guide Switch, Zero Awkward Wrapping, Scroll Retention)

import {
  RARITIES,
  ELEMENTS,
  ELEMENT_META,
  RACES,
  RACE_META,
  ROLES,
  ROLE_META,
  EQUIP_KIND_META,
  SCOPE_META,
  ACQUIRE_META,
  STATUS_META,
  QUALITIES
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { ENEMIES, ENEMY_MAP } from '../data/enemies.js';
import { PETS, PET_MAP } from '../data/pets.js';
import { EQUIP_SETS, EQUIPMENT_TEMPLATES, EQUIP_TEMPLATE_MAP } from '../data/equipment.js';
import { SYNERGIES } from '../data/progression.js';
import { store } from '../core/state.js';
import {
  compareCharacters,
  compareEnemies,
  comparePets,
  compareEquipTemplates,
  filterList
} from '../core/sort.js';
import { sound } from '../core/audio.js';
import {
  el,
  clearNode,
  createScrollList,
  openSplitOverlay,
  resetScrollPos
} from './dom.js';
import { makeIcon, makeCrestSigil } from './svg.js';

export class CodexView {
  constructor(app) {
    this.app = app;
    this.cat = 'char';
    this.guideSub = 'synergy'; // 'synergy' | 'status'
    this.selectedId = CHARACTERS[0].id;
    this.query = '';
    this.filter = { rarity: 'all', element: 'all', race: 'all', role: 'all', boss: 'all', kind: 'all' };
  }

  getSortedPool() {
    if (this.cat === 'char') return [...CHARACTERS].sort(compareCharacters);
    if (this.cat === 'enemy') return [...ENEMIES].sort(compareEnemies);
    if (this.cat === 'pet') return [...PETS].sort(comparePets);
    if (this.cat === 'equip') return [...EQUIPMENT_TEMPLATES].sort(compareEquipTemplates);
    return [];
  }

  render(upperHost, lowerHost) {
    this.renderUpper(upperHost);
    this.renderLower(lowerHost);
  }

  renderUpper(host) {
    clearNode(host);
    const st = store.state;
    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '4px' } });

    if (this.cat === 'guide') {
      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', style: { fontSize: '14px' }, text: '理の辞典' }),
        el('span', { class: 'tag-pill tag-rar-SSR', text: '相性・品質・戦闘規則' })
      ]));
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { gap: '3px' } }, [
        el('div', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: '属性相性（有利 +25% ／ 不利 -20%）' }),
        el('div', { style: { fontSize: '10.5px', color: '#efe6d5' }, text: '炎 ＞ 風 ＞ 水 ＞ 炎（三すくみ） ／ 光 ⇔ 闇（相互弱点） ／ 無（中立）' })
      ]));
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { gap: '4px' } }, [
        el('div', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: '装備品質6段階（倍率・基本排出率）' }),
        el('div', { class: 'grid-3 num', style: { gap: '3px' } },
          QUALITIES.map((q) =>
            el('div', { style: { background: '#13110f', border: '1px solid #2d2721', padding: '2px 4px', fontSize: '9.5px', display: 'flex', justifyContent: 'space-between' } }, [
              el('span', { class: `tag-qual-${q.id}`, style: { fontWeight: '700' }, text: q.label }),
              el('span', { style: { color: '#c2b6a0' }, text: `×${q.mult.toFixed(2)} (${(q.rate * 100).toFixed(q.rate < 0.05 ? 1 : 0)}%)` })
            ])
          )
        )
      ]));
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between', gap: '3px' } }, [
        el('div', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: '戦闘・状態命中・ボス波の基本規則' }),
        el('div', { style: { fontSize: '10px', color: '#eee8dc', lineHeight: '1.38' }, text: '・攻撃中も行動ゲージは進み続け、満ちた順に行動順へ並んで1体ずつ技を放ちます。状態異常は命中率と抵抗率の差で判定されます。' }),
        el('div', { style: { fontSize: '10px', color: '#c2b6a0', lineHeight: '1.38' }, text: '・首領ステージは通常波の後に最終ボス波が1波追加され、強大な首領1体が立ち塞がります。' }),
        el('div', { style: { fontSize: '10px', color: '#8c8170' }, text: this.guideSub === 'synergy' ? '下段表示中：全19種シナジーの発動条件と効果' : '下段表示中：強化8種・弱体7種・阻害3種の全18状態変化' })
      ]));
      host.appendChild(wrap);
      return;
    }

    if (this.cat === 'char') {
      const c = CHARACTER_MAP[this.selectedId] || this.getSortedPool()[0];
      const owned = Boolean(st.ownedChars[c.id]);
      const acqLabel = c.acquire === 'tower' ? `塔${['', 'Ⅰ', 'Ⅱ', 'Ⅲ', 'Ⅳ', 'Ⅴ'][c.towerId]} 100F制覇` : ACQUIRE_META[c.acquire].label;

      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('div', { class: 'row-gap' }, [
          makeCrestSigil(c, false),
          el('div', { class: 'col-gap', style: { gap: '2px' } }, [
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill tag-rar-${c.rarity}`, text: c.rarity }),
              el('span', { class: 'slab-title', style: { fontSize: '14px' }, text: c.name }),
              el('span', { class: `tag-pill ${owned ? 'tag-rar-R' : 'tag-rar-N'}`, text: owned ? '加入済' : '未加入' })
            ]),
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill tag-el-${c.element}`, text: ELEMENT_META[c.element].label }),
              el('span', { class: 'tag-pill', text: RACE_META[c.race].label }),
              el('span', { class: 'tag-pill', text: ROLE_META[c.role].label })
            ])
          ])
        ]),
        el('span', { class: 'tag-pill', text: acqLabel })
      ]));

      wrap.appendChild(el('div', { class: 'slab-panel', style: { padding: '4px 6px', fontSize: '10.5px', color: '#efe6d5', lineHeight: '1.35' }, text: c.lore }));

      const skList = el('div', { class: 'col-gap', style: { gap: '2px', flex: '1 1 auto', overflow: 'hidden' } });
      for (const sk of c.skills) {
        const sc = SCOPE_META[sk.scope] || SCOPE_META.single;
        skList.appendChild(el('div', { class: 'skill-card', style: { padding: '2px 5px' } }, [
          el('div', { class: 'skill-head' }, [
            el('span', { class: 'skill-title', style: { fontSize: '10.5px' }, text: `${sk.slot}.${sk.name}` }),
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill ${sc.cls}`, text: sc.label }),
              el('span', { class: 'tag-pill num', text: sk.kind === 'passive' ? 'パッシブ' : sk.mult > 0 ? `${Math.round(sk.mult * 100)}%` : '補助' })
            ])
          ]),
          el('div', { class: 'skill-desc', style: { fontSize: '9.5px' }, text: sk.desc })
        ]));
      }
      skList.appendChild(el('div', { class: 'skill-card', style: { padding: '2px 5px', borderColor: '#786037' } }, [
        el('div', { class: 'skill-desc', style: { fontSize: '9.5px', color: '#f2e2bc' }, text: `固有【${c.unique.name}】${c.unique.desc} ／ 愛用品【${c.relic.name}】${c.relic.desc}` })
      ]));
      wrap.appendChild(skList);
      host.appendChild(wrap);
      return;
    }

    if (this.cat === 'enemy') {
      const e = ENEMY_MAP[this.selectedId] || this.getSortedPool()[0];
      const seen = st.progress.seenEnemies.includes(e.id);
      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('div', { class: 'row-gap' }, [
          makeCrestSigil(e, true),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('div', { class: 'row-gap' }, [
              e.isBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : el('span', { class: 'tag-pill', text: '通常' }),
              el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: e.name }),
              el('span', { class: `tag-pill ${seen ? 'tag-rar-R' : 'tag-rar-N'}`, text: seen ? '遭遇済' : '未遭遇' })
            ]),
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill tag-el-${e.element}`, text: ELEMENT_META[e.element].label }),
              el('span', { class: 'tag-pill', text: RACE_META[e.race].label }),
              el('span', { class: 'tag-pill', text: ROLE_META[e.role].label })
            ])
          ])
        ])
      ]));
      wrap.appendChild(el('div', { class: 'slab-panel', style: { fontSize: '11px', color: '#efe6d5', lineHeight: '1.4' }, text: e.lore }));
      wrap.appendChild(el('div', { class: 'col-gap', style: { gap: '3px', flex: '1 1 auto' } },
        e.skills.map((sk, idx) => {
          const sc = SCOPE_META[sk.scope] || SCOPE_META.single;
          return el('div', { class: 'skill-card' }, [
            el('div', { class: 'skill-head' }, [
              el('span', { class: 'skill-title', text: `敵技${idx + 1}：${sk.name}` }),
              el('div', { class: 'row-gap' }, [
                el('span', { class: `tag-pill ${sc.cls}`, text: sc.label }),
                el('span', { class: 'tag-pill num', text: sk.mult > 0 ? `倍率 ${Math.round(sk.mult * 100)}%` : '補助' })
              ])
            ])
          ]);
        })
      ));
      host.appendChild(wrap);
      return;
    }

    if (this.cat === 'pet') {
      const p = PET_MAP[this.selectedId] || this.getSortedPool()[0];
      const owned = Boolean(st.ownedPets[p.id]);
      const sc = SCOPE_META[p.skill.scope] || SCOPE_META.single;
      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('div', { class: 'row-gap' }, [
          makeCrestSigil(p, true),
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill tag-rar-${p.rarity}`, text: p.rarity }),
              el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: p.name }),
              el('span', { class: `tag-pill ${owned ? 'tag-rar-R' : 'tag-rar-N'}`, text: owned ? '所持済' : '未所持' })
            ]),
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill tag-el-${p.element}`, text: ELEMENT_META[p.element].label }),
              el('span', { class: 'tag-pill', text: RACE_META[p.race].label }),
              el('span', { class: 'tag-pill', text: ACQUIRE_META[p.acquire].label })
            ])
          ])
        ])
      ]));
      wrap.appendChild(el('div', { class: 'slab-panel', style: { fontSize: '11px', color: '#efe6d5', lineHeight: '1.4' }, text: p.lore }));
      wrap.appendChild(el('div', { class: 'skill-card' }, [el('div', { class: 'skill-title', text: `常時加護：${p.auraDesc}` })]));
      wrap.appendChild(el('div', { class: 'skill-card', style: { flex: '1 1 auto' } }, [
        el('div', { class: 'skill-head' }, [
          el('span', { class: 'skill-title', text: `支援技：${p.skill.name}` }),
          el('span', { class: `tag-pill ${sc.cls}`, text: sc.label })
        ]),
        el('div', { class: 'skill-desc', text: p.skill.desc })
      ]));
      host.appendChild(wrap);
      return;
    }

    const eq = EQUIP_TEMPLATE_MAP[this.selectedId] || this.getSortedPool()[0];
    const setDef = EQUIP_SETS[eq.setId];
    const srcText = eq.source === 'drop' ? `第${eq.dropAreaOrder}章ドロップ` : eq.source === 'raid' ? 'レイド工房制作' : '闘技場交換';
    wrap.appendChild(el('div', { class: 'row-between' }, [
      el('div', { class: 'row-gap' }, [
        el('span', { class: 'tag-pill', text: EQUIP_KIND_META[eq.kind].label }),
        el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: eq.name })
      ]),
      el('span', { class: 'tag-pill tag-rar-SSR', text: srcText })
    ]));
    wrap.appendChild(el('div', { class: 'slab-panel', style: { fontSize: '11px', color: '#efe6d5', lineHeight: '1.4' }, text: eq.lore }));
    wrap.appendChild(el('div', { class: 'skill-card', style: { flex: '1 1 auto' } }, [
      el('div', { class: 'skill-title', text: `セット効果【${setDef.name}】` }),
      el('div', { class: 'skill-desc', text: `2部位：${setDef.bonus2Desc}` }),
      el('div', { class: 'skill-desc', text: `3部位：${setDef.bonus3Desc}` })
    ]));
    host.appendChild(wrap);
  }

  renderLower(host) {
    clearNode(host);
    const st = store.state;
    const root = el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } });

    const charOwn = Object.keys(st.ownedChars).length;
    const enemySeen = st.progress.seenEnemies.length;
    const petOwn = Object.keys(st.ownedPets).length;
    const eqSeen = st.progress.seenEquips.length;

    root.appendChild(el('div', { class: 'subtab-row' }, [
      { id: 'char', label: `キャラ(${charOwn}/${CHARACTERS.length})` },
      { id: 'enemy', label: `敵(${enemySeen}/${ENEMIES.length})` },
      { id: 'pet', label: `ペット(${petOwn}/${PETS.length})` },
      { id: 'equip', label: `装備(${eqSeen}/${EQUIPMENT_TEMPLATES.length})` },
      { id: 'guide', label: '辞典' }
    ].map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn num${this.cat === t.id ? ' is-active' : ''}`,
        style: { fontSize: '9.8px', padding: '2px' },
        text: t.label,
        onclick: () => {
          sound.play('tab');
          this.cat = t.id;
          this.query = '';
          this.filter = { rarity: 'all', element: 'all', race: 'all', role: 'all', boss: 'all', kind: 'all' };
          const pool = this.getSortedPool();
          if (pool.length > 0) this.selectedId = pool[0].id;
          this.app.renderCurrentTab();
        }
      })
    )));

    if (this.cat === 'guide') {
      root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } }, [
        el('button', {
          type: 'button', class: `subtab-btn${this.guideSub === 'synergy' ? ' is-active' : ''}`, style: { minHeight: '26px' },
          text: `シナジー一覧（全${SYNERGIES.length}種）`,
          onclick: () => { sound.play('tap'); this.guideSub = 'synergy'; this.app.renderCurrentTab(); }
        }),
        el('button', {
          type: 'button', class: `subtab-btn${this.guideSub === 'status' ? ' is-active' : ''}`, style: { minHeight: '26px' },
          text: `状態変化一覧（全${Object.keys(STATUS_META).length}種）`,
          onclick: () => { sound.play('tap'); this.guideSub = 'status'; this.app.renderCurrentTab(); }
        })
      ]));

      const list = this.guideSub === 'synergy'
        ? el('div', { class: 'entity-list' },
            SYNERGIES.map((s) =>
              el('div', { class: 'entity-row', style: { minHeight: '40px', padding: '4px 7px' } }, [
                el('div', { class: 'entity-info' }, [
                  el('span', { class: 'entity-name', text: s.name }),
                  el('span', { class: 'entity-meta-line', text: s.req4Desc ? `${s.desc} ／ ${s.req4Desc}` : s.desc })
                ])
              ])
            )
          )
        : el('div', { class: 'entity-list' },
            Object.values(STATUS_META).map((m) =>
              el('div', { class: 'entity-row', style: { minHeight: '36px', padding: '4px 7px' } }, [
                el('span', { class: `st-chip is-${m.kind} nowrap`, style: { fontSize: '10.5px', padding: '2px 6px' }, text: m.label }),
                el('div', { class: 'entity-info' }, [
                  el('span', { style: { fontSize: '11px', color: '#efe6d5' }, text: m.desc })
                ]),
                el('span', { class: 'tag-pill nowrap', text: m.kind === 'buff' ? '強化' : m.kind === 'cc' ? '阻害' : '弱体' })
              ])
            )
          );

      root.appendChild(createScrollList(`codex_guide_${this.guideSub}`, list).wrap);
      host.appendChild(root);
      return;
    }

    const filterActive = Object.values(this.filter).some((v) => v !== 'all');
    root.appendChild(el('div', { class: 'filter-bar' }, [
      el('input', {
        type: 'search', class: 'search-input', placeholder: '名前で検索（ひらがな可）',
        value: this.query,
        oninput: (ev) => { this.query = ev.target.value; this.refreshCodexList(); }
      }),
      el('button', {
        type: 'button', class: `btn-ceremonial btn-sm${filterActive ? ' btn-brass' : ''}`,
        onclick: () => { sound.play('tap'); this.openCodexFilterOverlay(); }
      }, [makeIcon('filter', 13), el('span', { text: filterActive ? '絞込中' : '絞込' })])
    ]));

    const hostWrap = el('div', { class: 'list-scroll-wrap' });
    this.listHost = hostWrap;
    this.refreshCodexList();
    root.appendChild(hostWrap);
    host.appendChild(root);
  }

  refreshCodexList() {
    if (!this.listHost) return;
    const st = store.state;
    const pool = this.getSortedPool();
    const filtered = filterList(pool, this.filter, this.query, (x) => x.name);

    const listInner = el('div', { class: 'entity-list' },
      filtered.length > 0
        ? filtered.map((item) => {
            const sel = item.id === this.selectedId;
            const known = this.cat === 'char'
              ? Boolean(st.ownedChars[item.id])
              : this.cat === 'enemy'
                ? st.progress.seenEnemies.includes(item.id)
                : this.cat === 'pet'
                  ? Boolean(st.ownedPets[item.id])
                  : st.progress.seenEquips.includes(item.id);

            return el('button', {
              type: 'button',
              class: `entity-row${sel ? ' is-selected' : ''}${!known ? ' is-unowned' : ''}`,
              style: { minHeight: '42px', padding: '4px 7px' },
              dataset: { eid: item.id },
              onclick: () => {
                sound.play('tap');
                this.selectedId = item.id;
                this.app.renderUpperOnly();
                for (const child of listInner.children) child.classList.toggle('is-selected', child.dataset.eid === item.id);
              }
            }, [
              this.cat !== 'equip' ? makeCrestSigil(item, false) : null,
              el('div', { class: 'entity-info' }, [
                el('div', { class: 'entity-head-line' }, [
                  item.rarity ? el('span', { class: `tag-pill tag-rar-${item.rarity}`, text: item.rarity }) : null,
                  item.isBoss ? el('span', { class: 'boss-seal', text: 'BOSS' }) : null,
                  this.cat === 'equip' ? el('span', { class: 'tag-pill', text: EQUIP_KIND_META[item.kind].label }) : null,
                  el('span', { class: 'entity-name', text: item.name })
                ]),
                el('div', { class: 'entity-meta-line' }, [
                  item.element ? el('span', { text: ELEMENT_META[item.element].label }) : null,
                  item.race ? el('span', { text: RACE_META[item.race].label }) : null,
                  item.role ? el('span', { text: ROLE_META[item.role].label }) : null,
                  this.cat === 'equip' ? el('span', { text: `${EQUIP_SETS[item.setId].name}セット / ${item.source === 'drop' ? `第${item.dropAreaOrder}章` : item.source === 'raid' ? 'レイド制作' : '闘技場'}` }) : null
                ])
              ]),
              el('span', { class: `tag-pill ${known ? 'tag-rar-R' : 'tag-rar-N'} nowrap`, text: known ? '記録済' : '未' })
            ]);
          })
        : [el('div', { class: 'empty-state', text: '該当する図鑑項目がありません' })]
    );

    clearNode(this.listHost);
    this.listHost.appendChild(createScrollList(`codex_${this.cat}`, listInner).wrap);
  }

  openCodexFilterOverlay() {
    const tmp = { ...this.filter };
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '図鑑絞り込み' }),
          el('div', { class: 'slab-panel text-muted', text: '各カテゴリ固有の基準順を維持したまま絞り込みます。' })
        ]));
      },
      (low, close) => {
        const makeRow = (title, key, entries) => el('div', { class: 'col-gap', style: { gap: '3px' } }, [
          el('span', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: title }),
          el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
            [{ id: 'all', label: '全て' }, ...entries].map((item) => {
              const btn = el('button', {
                type: 'button',
                class: `btn-ceremonial btn-xs${tmp[key] === item.id ? ' btn-brass' : ''}`,
                text: item.label,
                onclick: () => {
                  sound.play('tap');
                  tmp[key] = item.id;
                  for (const s of btn.parentElement.children) s.classList.toggle('btn-brass', s === btn);
                }
              });
              return btn;
            })
          )
        ]);

        const groups = [];
        if (this.cat === 'char' || this.cat === 'pet') groups.push(makeRow('レアリティ', 'rarity', RARITIES.map((r) => ({ id: r, label: r }))));
        if (this.cat !== 'equip') {
          groups.push(makeRow('属性', 'element', ELEMENTS.map((e) => ({ id: e, label: ELEMENT_META[e].label }))));
          groups.push(makeRow('種族', 'race', RACES.map((r) => ({ id: r, label: RACE_META[r].label }))));
        }
        if (this.cat === 'char' || this.cat === 'enemy') groups.push(makeRow('ロール', 'role', ROLES.map((r) => ({ id: r, label: ROLE_META[r].label }))));
        if (this.cat === 'enemy') groups.push(makeRow('区分', 'boss', [{ id: 'normal', label: '通常' }, { id: 'boss', label: 'ボス' }]));
        if (this.cat === 'equip') groups.push(makeRow('種類', 'kind', [{ id: 'weapon', label: '武器' }, { id: 'armor', label: '防具' }, { id: 'accessory', label: '装飾' }]));

        const sc = createScrollList('codex_filter_sheet', el('div', { class: 'col-gap', style: { gap: '8px' } }, groups));
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('div', { class: 'grid-3' }, [
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '解除', onclick: () => { sound.play('tap'); this.filter = { rarity: 'all', element: 'all', race: 'all', role: 'all', boss: 'all', kind: 'all' }; resetScrollPos(`codex_${this.cat}`); close(); this.app.renderCurrentTab(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary btn-sm', text: '適用', onclick: () => { sound.play('confirm'); this.filter = tmp; resetScrollPos(`codex_${this.cat}`); close(); this.app.renderCurrentTab(); } })
          ])
        ]));
      }
    );
  }
}
