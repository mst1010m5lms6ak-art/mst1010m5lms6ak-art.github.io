// Integrated Character Tab ("キャラ") v2 Overhaul:
// - 3 Engraved Relic Equipment Pedestals (Zero Empty Void!)
// - Instant Cross-Character Equipment Transfer + Power Delta FX + Clear Toast!
// - Compact Growth Navigation Header (50% more vertical list room!)
// - Zero 360px Wrapping (.nowrap on all gate pills!)
// - Strict Scroll Position Retention!

import {
  RARITIES,
  ELEMENTS,
  ELEMENT_META,
  RACES,
  RACE_META,
  ROLES,
  ROLE_META,
  EQUIP_KINDS,
  EQUIP_KIND_META,
  QUALITIES,
  SCOPE_META
} from '../config/constants.js';
import { CHARACTERS, CHARACTER_MAP } from '../data/characters.js';
import { PETS, PET_MAP } from '../data/pets.js';
import { EQUIP_SETS, EQUIP_TEMPLATE_MAP } from '../data/equipment.js';
import {
  GENERIC_ABILITIES,
  ENGRAVINGS,
  CRESTS,
  SACRED_VEINS,
  TATTOOS,
  GATES
} from '../data/progression.js';
import {
  store,
  computeCharacterBuild,
  computePartyPower,
  evaluateSynergies,
  getGenericSlotCount,
  generateArenaOpponents,
  ENGRAVING_MAP,
  GENERIC_MAP
} from '../core/state.js';
import {
  compareCharacters,
  comparePets,
  compareEquipInstances,
  filterList
} from '../core/sort.js';
import { sound } from '../core/audio.js';
import {
  el,
  clearNode,
  fmtNum,
  createScrollList,
  createHorizontalScrollStrip,
  showToast,
  openSplitOverlay,
  resetScrollPos
} from './dom.js';
import {
  makeIcon,
  makeElementGlyph,
  makeCrestSigil,
  makeVeinsDiagram,
  makeGatesDiagram
} from './svg.js';

const STAT_LABEL = {
  hp: 'HP', atk: '攻撃', def: '防御', spd: '速度',
  crit: '会心', critDmg: '会心倍', effHit: '命中', effRes: '抵抗', healPower: '回復'
};

export class RosterView {
  constructor(app) {
    this.app = app;
    this.subTab = 'party';
    this.growthTab = 'gate';
    this.partyContext = 'main';
    this.selectedCharId = 'ch_ren';
    this.selectedEquipSlot = 'weapon';
    this.selectedEngravingSlot = 0;
    this.selectedGenericSlot = 0;

    this.charQuery = '';
    this.charFilter = { rarity: 'all', element: 'all', race: 'all', role: 'all' };
    this.equipQuery = '';
    this.equipFilter = { kind: 'all', quality: 'all', setId: 'all' };
  }

  getActivePartyRef() {
    const st = store.state;
    if (this.partyContext === 'arena') return { chars: st.arenaRegParty, petKey: 'arenaRegPet', label: '闘技場登録' };
    if (this.partyContext === 'tw0') return { chars: st.totalWarTeams[0].chars, teamObj: st.totalWarTeams[0], label: '総力戦1' };
    if (this.partyContext === 'tw1') return { chars: st.totalWarTeams[1].chars, teamObj: st.totalWarTeams[1], label: '総力戦2' };
    if (this.partyContext === 'tw2') return { chars: st.totalWarTeams[2].chars, teamObj: st.totalWarTeams[2], label: '総力戦3' };
    return { chars: st.party, petKey: 'partyPet', label: '主部隊' };
  }

  getActivePetId() {
    const st = store.state;
    const ref = this.getActivePartyRef();
    return ref.teamObj ? ref.teamObj.pet : st[ref.petKey];
  }

  setActivePetId(petId) {
    const st = store.state;
    const ref = this.getActivePartyRef();
    if (ref.teamObj) {
      if (petId) {
        st.totalWarTeams.forEach((t) => { if (t !== ref.teamObj && t.pet === petId) t.pet = null; });
      }
      ref.teamObj.pet = petId;
    } else {
      st[ref.petKey] = petId;
    }
    store.scheduleSave();
  }

  getOtherTotalWarCharSet() {
    if (!this.partyContext.startsWith('tw')) return new Set();
    const curIdx = Number(this.partyContext.slice(2));
    const set = new Set();
    store.state.totalWarTeams.forEach((t, idx) => {
      if (idx !== curIdx) t.chars.forEach((id) => { if (id) set.add(id); });
    });
    return set;
  }

  render(upperHost, lowerHost) {
    const st = store.state;
    if (!st.ownedChars[this.selectedCharId]) {
      this.selectedCharId = Object.keys(st.ownedChars)[0] || 'ch_ren';
    }
    this.renderUpper(upperHost);
    this.renderLower(lowerHost);
  }

  // ==================== UPPER HALF: RICH NON-INTERACTIVE PREVIEW ====================
  renderUpper(host) {
    clearNode(host);
    const st = store.state;
    const ref = this.getActivePartyRef();
    const petId = this.getActivePetId();

    if (this.subTab === 'party') {
      const pw = computePartyPower(st, ref.chars, petId);
      const syns = evaluateSynergies(ref.chars);
      const petDef = petId ? PET_MAP[petId] : null;
      const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '4px' } });

      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: `${ref.label} 編成状況` }),
        el('span', { class: 'tag-pill tag-rar-SSR num', text: `総戦力 ${fmtNum(pw)}` })
      ]));

      const strip = el('div', { class: 'party-strip' });
      for (let i = 0; i < 4; i++) {
        const cid = ref.chars[i];
        const c = cid ? CHARACTER_MAP[cid] : null;
        strip.appendChild(el('div', { class: `party-slot${cid === this.selectedCharId ? ' is-active-slot' : ''}` },
          c
            ? [
                makeCrestSigil(c, false),
                el('span', { class: 'party-slot-name', text: c.name }),
                el('span', { class: `tag-pill tag-rar-${c.rarity}`, style: { fontSize: '9px' }, text: ROLE_META[c.role].short })
              ]
            : [el('span', { class: 'text-muted', text: `枠${i + 1}` }), el('span', { class: 'text-muted', text: '空' })]
        ));
      }
      strip.appendChild(el('div', { class: 'party-slot is-pet' },
        petDef
          ? [
              makeCrestSigil(petDef, false),
              el('span', { class: 'party-slot-name', text: petDef.name }),
              el('span', { class: 'tag-pill', style: { fontSize: '9px' }, text: 'ペット' })
            ]
          : [el('span', { class: 'text-muted', text: 'ペット' }), el('span', { class: 'text-muted', text: '未同行' })]
      ));
      wrap.appendChild(strip);

      const synBox = el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', minHeight: '0', gap: '3px', overflow: 'hidden' } });
      synBox.appendChild(el('div', { class: 'row-between' }, [
        el('span', { style: { fontSize: '11px', fontWeight: '700', color: '#dfc082' }, text: `発動シナジー（${syns.length}件）` }),
        petDef ? el('span', { style: { fontSize: '10px', color: '#c2b6a0' }, text: `加護：${petDef.auraDesc}` }) : null
      ]));
      if (syns.length === 0) {
        synBox.appendChild(el('div', { class: 'text-muted', text: '同属性2体・同種族2体・4属性混成・ロール連携で強力なシナジーが発動します。' }));
      } else {
        for (const s of syns.slice(0, 4)) {
          synBox.appendChild(el('div', { style: { fontSize: '10px', color: '#efe6d5', lineHeight: '1.28' } }, [
            el('strong', { style: { color: '#dfc082', marginRight: '4px' }, text: `[${s.name}]` }),
            el('span', { text: s.tier === 2 && s.req4Desc ? s.req4Desc : s.desc })
          ]));
        }
      }
      wrap.appendChild(synBox);
      host.appendChild(wrap);
      return;
    }

    if (this.subTab === 'pet') {
      const petDef = petId ? PET_MAP[petId] : PETS[0];
      host.appendChild(el('div', { class: 'col-gap anim-enter', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('div', { class: 'row-between' }, [
          el('div', { class: 'row-gap' }, [
            makeCrestSigil(petDef, true),
            el('div', { class: 'col-gap', style: { gap: '3px' } }, [
              el('div', { class: 'row-gap' }, [
                el('span', { class: `tag-pill tag-rar-${petDef.rarity}`, text: petDef.rarity }),
                el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: petDef.name })
              ]),
              el('div', { class: 'row-gap' }, [
                el('span', { class: `tag-pill tag-el-${petDef.element}`, text: ELEMENT_META[petDef.element].label }),
                el('span', { class: 'tag-pill', text: RACE_META[petDef.race].label })
              ])
            ])
          ]),
          el('span', { class: 'tag-pill tag-rar-SSR', text: `${ref.label}同行中` })
        ]),
        el('div', { class: 'orn-divider' }, [el('span', { class: 'orn-divider-gem' })]),
        el('div', { class: 'slab-panel col-gap' }, [
          el('span', { class: 'slab-title', text: '常時加護（パーティー全員へ適用）' }),
          el('div', { style: { fontSize: '12px', color: '#efe6d5' }, text: petDef.auraDesc })
        ]),
        el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'center' } }, [
          el('div', { class: 'row-between' }, [
            el('span', { class: 'slab-title', text: `支援技：${petDef.skill.name}` }),
            el('span', { class: `tag-pill ${SCOPE_META[petDef.skill.scope].cls}`, text: SCOPE_META[petDef.skill.scope].label })
          ]),
          el('div', { style: { fontSize: '11.5px', color: '#c2b6a0' }, text: petDef.skill.desc })
        ])
      ]));
      return;
    }

    // Character Detailed Preview (NO lore here — lore is Codex-only!)
    const b = computeCharacterBuild(st, this.selectedCharId, ref.chars, petId);
    const c = b.def;
    const prog = b.prog;
    const shards = st.shards[c.id] || 0;

    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', gap: '4px' } });
    wrap.appendChild(el('div', { class: 'row-between' }, [
      el('div', { class: 'row-gap' }, [
        makeCrestSigil(c, false),
        el('div', { class: 'col-gap', style: { gap: '2px' } }, [
          el('div', { class: 'row-gap' }, [
            el('span', { class: `tag-pill tag-rar-${c.rarity}`, text: c.rarity }),
            el('span', { class: 'slab-title', style: { fontSize: '14px' }, text: c.name }),
            el('span', { class: 'tag-pill', text: `扉${prog.gate > 0 ? GATES[prog.gate - 1].roman : '0'}` })
          ]),
          el('div', { class: 'row-gap' }, [
            el('span', { class: `tag-pill tag-el-${c.element}`, text: ELEMENT_META[c.element].label }),
            el('span', { class: 'tag-pill', text: RACE_META[c.race].label }),
            el('span', { class: 'tag-pill', text: ROLE_META[c.role].label })
          ])
        ])
      ]),
      el('div', { class: 'entity-right num' }, [
        el('span', { style: { fontSize: '12.5px', fontWeight: '700', color: '#f2e2bc' }, text: `戦力 ${fmtNum(b.power)}` }),
        el('span', { style: { fontSize: '10px', color: '#dfc082' }, text: `欠片 ${shards}個` })
      ])
    ]));

    wrap.appendChild(el('div', { class: 'stat-grid-3 num' }, [
      el('div', { class: 'stat-cell' }, [el('span', { text: 'HP' }), el('strong', { text: fmtNum(b.stats.hp) })]),
      el('div', { class: 'stat-cell' }, [el('span', { text: '攻撃' }), el('strong', { text: fmtNum(b.stats.atk) })]),
      el('div', { class: 'stat-cell' }, [el('span', { text: '防御' }), el('strong', { text: fmtNum(b.stats.def) })]),
      el('div', { class: 'stat-cell' }, [el('span', { text: '速度' }), el('strong', { text: fmtNum(b.stats.spd) })]),
      el('div', { class: 'stat-cell' }, [el('span', { text: '会心' }), el('strong', { text: `${b.stats.crit}%/${Math.round(b.stats.critDmg * 100)}%` })]),
      el('div', { class: 'stat-cell' }, [el('span', { text: '命中/抗' }), el('strong', { text: `${b.stats.effHit}/${b.stats.effRes}` })])
    ]));

    if (this.subTab === 'growth' && this.growthTab === 'vein') {
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between', padding: '5px 6px' } }, [
        el('div', { class: 'row-between' }, [
          el('span', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: `聖脈開通図（${prog.veins.length}/15 開通）` }),
          el('span', { class: 'num text-muted', text: `聖脈晶 ${fmtNum(st.resources.veinMat)}` })
        ]),
        makeVeinsDiagram(prog.veins),
        el('div', { style: { fontSize: '9.5px', color: '#8c8170', textAlign: 'center' }, text: '円＝脈点 ／ 菱形＝要石（リセットで消費聖脈晶を全額還元）' })
      ]));
    } else if (this.subTab === 'growth' && this.growthTab === 'gate') {
      const nextGate = GATES[prog.gate];
      const unlockedGates = GATES.slice(0, prog.gate);
      const cumSummary = unlockedGates.length > 0
        ? unlockedGates.map((g) => `扉${g.roman}:${g.summary}`).slice(-2).join(' ／ ')
        : '扉を開放すると基礎能力・汎用枠・愛用品真価・固有覚醒が段階解放されます';
      wrap.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between', padding: '5px 7px' } }, [
        el('div', { class: 'row-between' }, [
          el('span', { style: { fontSize: '10.5px', color: '#e2c484', fontWeight: '700' }, text: `七つの扉（現在 ${prog.gate}/7）` }),
          el('span', { class: 'num text-muted', text: `鍵石 ${fmtNum(st.resources.gateStone)} ／ 欠片 ${shards}` })
        ]),
        makeGatesDiagram(prog.gate),
        el('div', { class: 'col-gap', style: { gap: '2px', borderTop: '1px solid #2b303c', paddingTop: '4px' } }, [
          el('div', { style: { fontSize: '10.5px', color: '#f3e4c0', fontWeight: '700' }, text: nextGate ? `次：${nextGate.name}（${nextGate.summary}）` : '全七扉を開放済（固有アビリティ覚醒中）' }),
          nextGate
            ? el('div', { class: 'num', style: { fontSize: '9.8px', color: '#adc4de' }, text: `必要素材：欠片 ${shards}/${nextGate.shards} ・ 鍵石 ${st.resources.gateStone}/${nextGate.gateStones} ・ 金貨 ${fmtNum(st.resources.gold)}/${fmtNum(nextGate.gold)}` })
            : null,
          el('div', { style: { fontSize: '9.5px', color: '#8a867d' }, text: cumSummary })
        ])
      ]));
    } else if (this.subTab === 'equip') {
      // 3 Engraved Relic Pedestals Side-by-Side (Zero Empty Void!)
      const pedGrid = el('div', { class: 'pedestal-grid' },
        EQUIP_KINDS.map((k) => {
          const entry = b.equippedInstances[k];
          const q = entry ? QUALITIES[entry.inst.quality] : null;
          const isSlot = this.selectedEquipSlot === k;
          const statLine = entry
            ? Object.entries(entry.tmpl.stats).slice(0, 2)
                .map(([sk, sv]) => `${STAT_LABEL[sk] || sk}+${sv < 1 ? `${Math.round(sv * q.mult * 100)}%` : Math.round(sv * q.mult)}`)
                .join(' ')
            : '未装備';
          return el('div', { class: `equip-pedestal${isSlot ? ' is-active-slot' : ''}` }, [
            el('span', { class: 'equip-pedestal-kind', text: EQUIP_KIND_META[k].label }),
            el('div', { style: { color: entry ? '#dfc082' : '#4f483e', opacity: entry ? '1' : '0.55' } }, [makeIcon(k, 22, 1.5)]),
            entry
              ? el('span', { class: `tag-pill tag-qual-${q.id}`, style: { fontSize: '9px' }, text: `${q.label}・${EQUIP_SETS[entry.tmpl.setId].name}` })
              : el('span', { class: 'tag-pill tag-rar-N', style: { fontSize: '9px' }, text: '空き台座' }),
            el('div', { class: 'equip-pedestal-name', text: entry ? entry.tmpl.name : '—' }),
            el('div', { class: 'equip-pedestal-stat num', text: statLine })
          ]);
        })
      );
      wrap.appendChild(pedGrid);

      const setPanel = el('div', { class: 'slab-panel', style: { padding: '4px 7px', fontSize: '10px' } });
      if (b.activeSets.length) {
        setPanel.appendChild(el('div', { style: { color: '#f2e2bc', fontWeight: '700' }, text: b.activeSets.map((s) => `【${s.name} ${s.pieces}揃】${EQUIP_SETS[s.setId].bonus2Desc}${s.bonus3 ? ` ／ ${EQUIP_SETS[s.setId].bonus3Desc}` : ''}`).join(' ') }));
      } else {
        setPanel.appendChild(el('div', { class: 'text-muted', text: '同じ銘の装備を2部位・3部位揃えると強力なセット効果が発動します。' }));
      }
      wrap.appendChild(setPanel);
    } else {
      const skBox = el('div', { class: 'col-gap', style: { flex: '1 1 auto', gap: '2.5px', overflow: 'hidden' } });
      for (const sk of c.skills) {
        const sc = SCOPE_META[sk.scope] || SCOPE_META.single;
        const multTxt = sk.kind === 'passive' ? 'パッシブ' : sk.mult > 0 ? `倍率 ${Math.round(sk.mult * 100)}%` : '補助';
        skBox.appendChild(el('div', { class: 'skill-card' }, [
          el('div', { class: 'skill-head' }, [
            el('span', { class: 'skill-title', text: `${sk.slot}.${sk.name}` }),
            el('div', { class: 'row-gap' }, [
              el('span', { class: `tag-pill ${sc.cls}`, text: sc.label }),
              el('span', { class: 'tag-pill num', text: multTxt })
            ])
          ]),
          el('div', { class: 'skill-desc', text: sk.desc })
        ]));
      }
      skBox.appendChild(el('div', { class: 'skill-card', style: { borderColor: '#786037' } }, [
        el('div', { class: 'skill-head' }, [
          el('span', { class: 'skill-title', text: `固有：${c.unique.name}${prog.gate >= 7 ? ' [覚醒]' : ''}` }),
          el('span', { class: 'tag-pill', text: `愛用品:${prog.relicUnlocked ? c.relic.name : '未解放'}` })
        ]),
        el('div', { class: 'skill-desc', text: prog.gate >= 7 ? c.unique.awakenDesc : c.unique.desc })
      ]));
      wrap.appendChild(skBox);
    }

    host.appendChild(wrap);
  }

  // ==================== LOWER HALF: CONTROLS ====================
  renderLower(host) {
    clearNode(host);
    const root = el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } });

    root.appendChild(el('div', { class: 'subtab-row' }, [
      { id: 'party', label: '編成' },
      { id: 'growth', label: '育成' },
      { id: 'equip', label: '装備' },
      { id: 'pet', label: 'ペット' }
    ].map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.subTab === t.id ? ' is-active' : ''}`,
        text: t.label,
        onclick: () => { sound.play('tab'); this.subTab = t.id; this.app.renderCurrentTab(); }
      })
    )));

    if (this.subTab === 'party') this.buildPartyLower(root);
    else if (this.subTab === 'growth') this.buildGrowthLower(root);
    else if (this.subTab === 'equip') this.buildEquipLower(root);
    else this.buildPetLower(root);

    host.appendChild(root);
  }

  buildPartyLower(root) {
    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } }, [
      { id: 'main', label: '主部隊' },
      { id: 'arena', label: '闘技登録' },
      { id: 'tw0', label: '総力1' },
      { id: 'tw1', label: '総力2' },
      { id: 'tw2', label: '総力3' }
    ].map((c) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.partyContext === c.id ? ' is-active' : ''}`,
        style: { minHeight: '25px', fontSize: '10.5px' },
        text: c.label,
        onclick: () => { sound.play('tap'); this.partyContext = c.id; this.app.renderCurrentTab(); }
      })
    )));

    const filterActive = Object.values(this.charFilter).some((v) => v !== 'all');
    root.appendChild(el('div', { class: 'filter-bar' }, [
      el('input', {
        type: 'search', class: 'search-input', placeholder: 'キャラ名で検索（ひらがな可）',
        value: this.charQuery,
        oninput: (ev) => { this.charQuery = ev.target.value; this.refreshCharListDom(); }
      }),
      el('button', {
        type: 'button', class: `btn-ceremonial btn-sm${filterActive ? ' btn-brass' : ''}`,
        onclick: () => { sound.play('tap'); this.openCharFilterOverlay(); }
      }, [makeIcon('filter', 13), el('span', { text: filterActive ? '絞込中' : '絞込' })])
    ]));

    const listWrapHost = el('div', { class: 'list-scroll-wrap' });
    this.charListHost = listWrapHost;
    this.refreshCharListDom();
    root.appendChild(listWrapHost);
  }

  refreshCharListDom() {
    if (!this.charListHost) return;
    const st = store.state;
    const ref = this.getActivePartyRef();
    const otherTwSet = this.getOtherTotalWarCharSet();

    const owned = CHARACTERS.filter((c) => Boolean(st.ownedChars[c.id])).sort(compareCharacters);
    const filtered = filterList(owned, this.charFilter, this.charQuery, (c) => c.name);

    const listInner = el('div', { class: 'entity-list' },
      filtered.length > 0
        ? filtered.map((c) => {
            const deployedIdx = ref.chars.indexOf(c.id);
            const inOtherTw = otherTwSet.has(c.id);
            const b = computeCharacterBuild(st, c.id, ref.chars, this.getActivePetId());
            return el('div', {
              class: `entity-row${c.id === this.selectedCharId ? ' is-selected' : ''}${deployedIdx >= 0 ? ' is-deployed' : ''}`,
              style: { opacity: inOtherTw ? '0.52' : '1' },
              dataset: { cid: c.id },
              onclick: () => {
                sound.play('tap');
                this.selectedCharId = c.id;
                this.app.renderUpperOnly();
                for (const child of listInner.children) child.classList.toggle('is-selected', child.dataset.cid === c.id);
              }
            }, [
              makeCrestSigil(c, false),
              el('div', { class: 'entity-info' }, [
                el('div', { class: 'entity-head-line' }, [
                  el('span', { class: `tag-pill tag-rar-${c.rarity}`, text: c.rarity }),
                  el('span', { class: 'entity-name', text: c.name }),
                  el('span', { class: `tag-pill tag-el-${c.element}`, text: ELEMENT_META[c.element].label }),
                  el('span', { class: 'tag-pill', text: ROLE_META[c.role].label })
                ]),
                el('div', { class: 'entity-meta-line num' }, [
                  el('span', { text: RACE_META[c.race].label }),
                  el('span', { text: `戦力${fmtNum(b.power)}` }),
                  el('span', { text: `扉${b.prog.gate}` })
                ])
              ]),
              el('button', {
                type: 'button',
                class: `btn-ceremonial btn-xs${deployedIdx >= 0 ? ' btn-danger' : ' btn-brass'}`,
                disabled: inOtherTw,
                text: inOtherTw ? '他部隊' : deployedIdx >= 0 ? '外す' : '編成',
                onclick: (ev) => {
                  ev.stopPropagation();
                  if (inOtherTw) return;
                  const beforePw = computePartyPower(st, ref.chars, this.getActivePetId());
                  if (deployedIdx >= 0) {
                    const count = ref.chars.filter(Boolean).length;
                    if (this.partyContext === 'main' && count <= 1) {
                      sound.play('error');
                      showToast('主部隊は最低1体必要です');
                      return;
                    }
                    ref.chars[deployedIdx] = null;
                    sound.play('tap');
                  } else {
                    const emptyIdx = ref.chars.indexOf(null);
                    if (emptyIdx === -1) {
                      sound.play('error');
                      showToast('編成枠(4体)が満員です');
                      return;
                    }
                    ref.chars[emptyIdx] = c.id;
                    sound.play('confirm');
                  }
                  if (this.partyContext === 'arena') {
                    st.arenaOpponents = generateArenaOpponents(st);
                  }
                  const afterPw = computePartyPower(st, ref.chars, this.getActivePetId());
                  this.app.fx.spawnPowerDelta(afterPw - beforePw);
                  this.selectedCharId = c.id;
                  store.scheduleSave();
                  this.app.renderMidAnchor();
                  this.app.renderUpperOnly();
                  this.refreshCharListDom();
                }
              })
            ]);
          })
        : [el('div', { class: 'empty-state', text: '条件に一致するキャラがいません' })]
    );

    clearNode(this.charListHost);
    const sc = createScrollList(`roster_chars_${this.partyContext}`, listInner);
    this.charListHost.appendChild(sc.wrap);
  }

  openCharFilterOverlay() {
    const tmp = { ...this.charFilter };
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: 'キャラ絞り込み条件' }),
          el('div', { class: 'slab-panel text-muted', text: '並び順は常に「レアリティ → 属性 → 種族 → ロール → 五十音」の基準順で維持されます。条件を選択して適用してください。' })
        ]));
      },
      (low, close) => {
        const makeGroup = (title, key, entries) =>
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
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
                    for (const sibling of btn.parentElement.children) sibling.classList.toggle('btn-brass', sibling === btn);
                  }
                });
                return btn;
              })
            )
          ]);

        const body = el('div', { class: 'col-gap', style: { gap: '8px' } }, [
          makeGroup('レアリティ', 'rarity', RARITIES.map((r) => ({ id: r, label: r }))),
          makeGroup('属性', 'element', ELEMENTS.map((e) => ({ id: e, label: ELEMENT_META[e].label }))),
          makeGroup('種族', 'race', RACES.map((r) => ({ id: r, label: RACE_META[r].label }))),
          makeGroup('ロール', 'role', ROLES.map((r) => ({ id: r, label: ROLE_META[r].label })))
        ]);
        const sc = createScrollList('char_filter_sheet', body);
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('div', { class: 'grid-3' }, [
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '解除', onclick: () => { sound.play('tap'); this.charFilter = { rarity: 'all', element: 'all', race: 'all', role: 'all' }; resetScrollPos(`roster_chars_${this.partyContext}`); close(); this.app.renderCurrentTab(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary btn-sm', text: '適用', onclick: () => { sound.play('confirm'); this.charFilter = tmp; resetScrollPos(`roster_chars_${this.partyContext}`); close(); this.app.renderCurrentTab(); } })
          ])
        ]));
      }
    );
  }

  // Shared Horizontal Scroll Character Selector (Used by both Growth & Equipment subtabs; preserves scrollLeft!)
  buildHorizontalCharStrip(scrollKey) {
    const st = store.state;
    const ownedSorted = CHARACTERS.filter((x) => Boolean(st.ownedChars[x.id])).sort(compareCharacters);
    const partySet = new Set(st.party.filter(Boolean));
    const chips = ownedSorted.map((ch) => {
      const sel = ch.id === this.selectedCharId;
      const dep = partySet.has(ch.id);
      return el('button', {
        type: 'button',
        class: `char-hchip${sel ? ' is-selected' : ''}${dep ? ' is-deployed' : ''}`,
        onclick: () => {
          if (this.selectedCharId === ch.id) return;
          sound.play('tap');
          this.selectedCharId = ch.id;
          this.app.renderCurrentTab();
        }
      }, [
        el('span', { class: `char-hchip-rar rar-${ch.rarity}` }),
        makeElementGlyph(ch.element, 11),
        el('span', { text: ch.name })
      ]);
    });
    return createHorizontalScrollStrip(scrollKey, chips).wrap;
  }

  // ---- Compact Growth Subtab (Horizontal Scroll Character Selector + Maximum List Room) ----
  buildGrowthLower(root) {
    const st = store.state;
    const prog = st.ownedChars[this.selectedCharId];
    const c = CHARACTER_MAP[this.selectedCharId];
    const ref = this.getActivePartyRef();

    const measureDelta = (mutator) => {
      const before = computeCharacterBuild(st, c.id, ref.chars, this.getActivePetId()).power;
      mutator();
      const after = computeCharacterBuild(st, c.id, ref.chars, this.getActivePetId()).power;
      this.app.fx.spawnPowerDelta(after - before);
    };

    root.appendChild(this.buildHorizontalCharStrip('roster_char_hstrip'));

    root.appendChild(el('div', { class: 'subtab-row', style: { marginBottom: '1px' } }, [
      { id: 'gate', label: '扉' },
      { id: 'engraving', label: '刻印' },
      { id: 'crest', label: '紋章' },
      { id: 'vein', label: '聖脈' },
      { id: 'tattoo', label: '刺青' },
      { id: 'relic', label: '愛用品' },
      { id: 'generic', label: '汎用' }
    ].map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.growthTab === t.id ? ' is-active' : ''}`,
        style: { minHeight: '25px', fontSize: '10px', padding: '2px' },
        text: t.label,
        onclick: () => { sound.play('tap'); this.growthTab = t.id; this.app.renderCurrentTab(); }
      })
    )));

    if (this.growthTab === 'gate') {
      const shards = st.shards[c.id] || 0;
      const listInner = el('div', { class: 'entity-list' },
        GATES.map((g) => {
          const open = prog.gate >= g.gate;
          const isNext = prog.gate + 1 === g.gate;
          const canOpen = isNext && shards >= g.shards && st.resources.gateStone >= g.gateStones && st.resources.gold >= g.gold;
          return el('div', { class: `entity-row${isNext ? ' is-selected' : ''}`, style: { minHeight: '40px', padding: '4px 7px' } }, [
            el('div', { class: 'entity-info' }, [
              el('div', { class: 'entity-head-line' }, [
                el('span', { class: `tag-pill ${open ? 'tag-rar-SSR' : isNext ? 'tag-rar-UR' : 'tag-rar-N'}`, text: `扉${g.roman}` }),
                el('span', { class: 'entity-name', text: g.title || g.name })
              ]),
              el('div', { class: 'entity-meta-line num', text: `${g.summary}（欠${g.shards}/鍵${g.gateStones}/金${g.gold}）` })
            ]),
            open
              ? el('span', { class: 'tag-pill tag-rar-R nowrap', text: '開放済' })
              : isNext
                ? el('button', {
                    type: 'button', class: 'btn-ceremonial btn-xs btn-primary nowrap', disabled: !canOpen, text: '開門',
                    onclick: () => {
                      if (!canOpen) return;
                      measureDelta(() => {
                        st.shards[c.id] -= g.shards;
                        st.resources.gateStone -= g.gateStones;
                        st.resources.gold -= g.gold;
                        prog.gate += 1;
                      });
                      sound.play('gateOpen');
                      this.app.fx.spawnSummonBurst('#dfc082', 2);
                      store.scheduleSave();
                      showToast(`${c.name}の${g.name}を開放しました！`);
                      this.app.renderCurrentTab();
                    }
                  })
                : el('span', { class: 'tag-pill tag-rar-N nowrap', text: '未到達' })
          ]);
        })
      );
      root.appendChild(createScrollList('growth_gate_list', listInner).wrap);
      return;
    }

    if (this.growthTab === 'engraving') {
      root.appendChild(el('div', { class: 'grid-3', style: { flex: '0 0 auto' } },
        [0, 1, 2].map((idx) => {
          const eid = prog.engravings[idx];
          const ed = eid ? ENGRAVING_MAP[eid] : null;
          return el('button', {
            type: 'button',
            class: `subtab-btn${this.selectedEngravingSlot === idx ? ' is-active' : ''}`,
            style: { minHeight: '26px', fontSize: '10px' },
            text: `枠${idx + 1}:${ed ? ed.text : '空'}`,
            onclick: () => { sound.play('tap'); this.selectedEngravingSlot = idx; this.app.renderCurrentTab(); }
          });
        })
      ));
      const listInner = el('div', { class: 'entity-list' },
        ENGRAVINGS.map((e) => {
          const unlocked = st.unlockedEngravings.includes(e.id);
          const equippedHere = prog.engravings[this.selectedEngravingSlot] === e.id;
          const canUnlock = !unlocked && st.resources.gold >= (e.costGold || 0) && st.resources.veinMat >= (e.costMat || 0);
          return el('div', { class: `entity-row${equippedHere ? ' is-selected' : ''}`, style: { minHeight: '36px', padding: '4px 7px' } }, [
            el('div', { class: 'entity-info' }, [
              el('span', { class: 'entity-name', text: `${e.name}（${e.text}）` }),
              !unlocked ? el('span', { class: 'entity-meta-line num', text: `解放：金貨${e.costGold} / 聖脈晶${e.costMat}` }) : null
            ]),
            unlocked
              ? el('button', {
                  type: 'button', class: `btn-ceremonial btn-xs${equippedHere ? ' btn-danger' : ' btn-brass'}`,
                  text: equippedHere ? '外す' : '刻む',
                  onclick: () => {
                    sound.play('confirm');
                    measureDelta(() => { prog.engravings[this.selectedEngravingSlot] = equippedHere ? null : e.id; });
                    store.scheduleSave();
                    this.app.renderCurrentTab();
                  }
                })
              : el('button', {
                  type: 'button', class: 'btn-ceremonial btn-xs btn-primary', disabled: !canUnlock, text: '解放',
                  onclick: () => {
                    if (!canUnlock) return;
                    measureDelta(() => {
                      st.resources.gold -= e.costGold;
                      st.resources.veinMat -= e.costMat;
                      st.unlockedEngravings.push(e.id);
                      prog.engravings[this.selectedEngravingSlot] = e.id;
                    });
                    sound.play('gateOpen');
                    store.scheduleSave();
                    this.app.renderCurrentTab();
                  }
                })
          ]);
        })
      );
      root.appendChild(createScrollList('growth_engraving_list', listInner).wrap);
      return;
    }

    if (this.growthTab === 'crest') {
      const listInner = el('div', { class: 'entity-list' },
        CRESTS.map((cr) => {
          const unlocked = st.unlockedCrests.includes(cr.id);
          const equipped = prog.crest === cr.id;
          const canUnlock = !unlocked && st.resources.gold >= (cr.costGold || 0) && st.resources.veinMat >= (cr.costMat || 0);
          return el('div', { class: `entity-row${equipped ? ' is-selected' : ''}`, style: { minHeight: '40px', padding: '4px 7px' } }, [
            el('div', { class: 'entity-info' }, [
              el('span', { class: 'entity-name', text: cr.name }),
              el('span', { class: 'entity-meta-line', text: unlocked ? cr.desc : `${cr.desc}（金貨${cr.costGold}/聖脈晶${cr.costMat}）` })
            ]),
            unlocked
              ? el('button', {
                  type: 'button', class: `btn-ceremonial btn-xs${equipped ? ' btn-brass' : ''}`,
                  text: equipped ? '装備中' : '装着', disabled: equipped,
                  onclick: () => { sound.play('confirm'); prog.crest = cr.id; store.scheduleSave(); showToast(`紋章「${cr.name}」を装着しました`); this.app.renderCurrentTab(); }
                })
              : el('button', {
                  type: 'button', class: 'btn-ceremonial btn-xs btn-primary', disabled: !canUnlock, text: '解放',
                  onclick: () => {
                    if (!canUnlock) return;
                    st.resources.gold -= cr.costGold;
                    st.resources.veinMat -= cr.costMat;
                    st.unlockedCrests.push(cr.id);
                    prog.crest = cr.id;
                    sound.play('gateOpen');
                    store.scheduleSave();
                    this.app.renderCurrentTab();
                  }
                })
          ]);
        })
      );
      root.appendChild(createScrollList('growth_crest_list', listInner).wrap);
      return;
    }

    if (this.growthTab === 'vein') {
      const listInner = el('div', { class: 'entity-list' });
      for (const branch of SACRED_VEINS.branches) {
        for (let i = 0; i < branch.nodes.length; i++) {
          const node = branch.nodes[i];
          const open = prog.veins.includes(node.id);
          const prevOpen = i === 0 || prog.veins.includes(branch.nodes[i - 1].id);
          const canOpen = !open && prevOpen && st.resources.veinMat >= node.cost;
          listInner.appendChild(el('div', { class: `entity-row${open ? ' is-selected' : ''}`, style: { minHeight: '36px', padding: '4px 7px' } }, [
            el('div', { class: 'entity-info' }, [
              el('div', { class: 'entity-head-line' }, [
                el('span', { class: 'tag-pill', style: { borderColor: branch.color, color: branch.color }, text: branch.name }),
                el('span', { class: 'entity-name', text: `${node.name}（${node.desc}）` })
              ])
            ]),
            open
              ? el('span', { class: 'tag-pill tag-rar-R nowrap', text: '開通済' })
              : el('button', {
                  type: 'button', class: 'btn-ceremonial btn-xs btn-primary nowrap', disabled: !canOpen,
                  text: prevOpen ? `開通(${node.cost})` : '前段未開',
                  onclick: () => {
                    if (!canOpen) return;
                    measureDelta(() => { st.resources.veinMat -= node.cost; prog.veins.push(node.id); });
                    sound.play('confirm');
                    store.scheduleSave();
                    this.app.renderCurrentTab();
                  }
                })
          ]));
        }
      }
      root.appendChild(createScrollList('growth_vein_list', listInner).wrap);
      root.appendChild(el('div', { class: 'row-between', style: { flex: '0 0 auto' } }, [
        el('span', { class: 'num text-muted', text: `所持聖脈晶：${fmtNum(st.resources.veinMat)}` }),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-xs', disabled: prog.veins.length === 0,
          text: '聖脈を無料リセット（全還元）',
          onclick: () => {
            const refund = SACRED_VEINS.branches.flatMap((b) => b.nodes).filter((n) => prog.veins.includes(n.id)).reduce((s, n) => s + n.cost, 0);
            measureDelta(() => { st.resources.veinMat += refund; prog.veins = []; });
            sound.play('confirm');
            store.scheduleSave();
            showToast(`聖脈晶 ${refund}個を全額還元しました`);
            this.app.renderCurrentTab();
          }
        })
      ]));
      return;
    }

    if (this.growthTab === 'tattoo') {
      const listInner = el('div', { class: 'entity-list' },
        TATTOOS.map((t) => {
          const active = (prog.tattoo || 'tat_none') === t.id;
          return el('div', { class: `entity-row${active ? ' is-selected' : ''}`, style: { minHeight: '40px', padding: '4px 7px' } }, [
            el('div', { class: 'entity-info' }, [
              el('span', { class: 'entity-name', text: t.name }),
              el('div', { class: 'entity-meta-line' }, [
                el('span', { style: { color: '#60ba8e' }, text: `利:${t.merit}` }),
                el('span', { style: { color: '#e06154' }, text: `代償:${t.demerit}` })
              ])
            ]),
            el('button', {
              type: 'button', class: `btn-ceremonial btn-xs${active ? ' btn-brass' : ''}`, disabled: active,
              text: active ? '刻印中' : '彫る',
              onclick: () => {
                sound.play('confirm');
                measureDelta(() => { prog.tattoo = t.id; });
                store.scheduleSave();
                showToast(`刺青「${t.name}」へ彫り替えました`);
                this.app.renderCurrentTab();
              }
            })
          ]);
        })
      );
      root.appendChild(createScrollList('growth_tattoo_list', listInner).wrap);
      return;
    }

    if (this.growthTab === 'relic') {
      const shards = st.shards[c.id] || 0;
      const canUnlock = !prog.relicUnlocked && shards >= c.relic.shardCost;
      root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
        el('div', { class: 'col-gap' }, [
          el('div', { class: 'row-between' }, [
            el('span', { class: 'slab-title', text: `愛用品：${c.relic.name}` }),
            el('span', { class: `tag-pill ${prog.relicUnlocked ? 'tag-rar-SSR' : 'tag-rar-N'}`, text: prog.relicUnlocked ? (prog.gate >= 4 ? '真価開放(1.5倍)' : '解放済') : '未解放' })
          ]),
          el('div', { style: { fontSize: '12px', color: '#efe6d5' }, text: c.relic.desc }),
          el('div', { class: 'text-muted', text: '扉Ⅳを開放すると愛用品の効果が1.5倍へ引き上がります。欠片は召喚重複・通常周回・交換所で集まります。' })
        ]),
        !prog.relicUnlocked
          ? el('button', {
              type: 'button', class: 'btn-ceremonial btn-primary', disabled: !canUnlock,
              text: `欠片 ${c.relic.shardCost}個で解放（所持 ${shards}個）`,
              onclick: () => {
                if (!canUnlock) return;
                measureDelta(() => { st.shards[c.id] -= c.relic.shardCost; prog.relicUnlocked = true; });
                sound.play('gateOpen');
                store.scheduleSave();
                showToast(`${c.name}の愛用品「${c.relic.name}」を解放！`);
                this.app.renderCurrentTab();
              }
            })
          : el('div', { class: 'empty-state', text: '愛用品は解放済みです（常時効果発揮中）' })
      ]));
      return;
    }

    const maxSlots = getGenericSlotCount(prog.gate);
    if (this.selectedGenericSlot >= maxSlots) this.selectedGenericSlot = 0;
    root.appendChild(el('div', { class: 'grid-3', style: { flex: '0 0 auto' } },
      [0, 1, 2].map((idx) => {
        const locked = idx >= maxSlots;
        const gid = prog.genericAbilities[idx];
        const gd = gid ? GENERIC_MAP[gid] : null;
        return el('button', {
          type: 'button',
          class: `subtab-btn${!locked && this.selectedGenericSlot === idx ? ' is-active' : ''}`,
          disabled: locked,
          style: { minHeight: '26px', fontSize: '10px', opacity: locked ? '0.4' : '1' },
          text: locked ? `枠${idx + 1}(扉${idx === 1 ? 'Ⅲ' : 'Ⅵ'})` : `枠${idx + 1}:${gd ? gd.name : '空'}`,
          onclick: () => { sound.play('tap'); this.selectedGenericSlot = idx; this.app.renderCurrentTab(); }
        });
      })
    ));

    const listInner = el('div', { class: 'entity-list' },
      GENERIC_ABILITIES.map((g) => {
        const inThisSlot = prog.genericAbilities[this.selectedGenericSlot] === g.id;
        const inOtherSlot = !inThisSlot && prog.genericAbilities.slice(0, maxSlots).includes(g.id);
        return el('div', { class: `entity-row${inThisSlot ? ' is-selected' : ''}`, style: { minHeight: '38px', padding: '4px 7px' } }, [
          el('div', { class: 'entity-info' }, [
            el('span', { class: 'entity-name', text: g.name }),
            el('span', { class: 'entity-meta-line', text: g.desc })
          ]),
          el('button', {
            type: 'button', class: `btn-ceremonial btn-xs${inThisSlot ? ' btn-danger' : ' btn-brass'}`,
            disabled: inOtherSlot,
            text: inThisSlot ? '外す' : inOtherSlot ? '他枠中' : '装着',
            onclick: () => {
              sound.play('confirm');
              measureDelta(() => { prog.genericAbilities[this.selectedGenericSlot] = inThisSlot ? null : g.id; });
              store.scheduleSave();
              this.app.renderCurrentTab();
            }
          })
        ]);
      })
    );
    root.appendChild(createScrollList('growth_generic_list', listInner).wrap);
  }

  // ---- Subtab 3: Equipment Management + Horizontal Character Selector + Instant Transfer + Bulk Sell ----
  buildEquipLower(root) {
    root.appendChild(this.buildHorizontalCharStrip('roster_char_hstrip'));

    root.appendChild(el('div', { class: 'row-gap', style: { flex: '0 0 auto', marginBottom: '1px' } }, [
      el('div', { class: 'subtab-row', style: { flex: '1 1 auto', marginBottom: '0' } },
        EQUIP_KINDS.map((k) =>
          el('button', {
            type: 'button',
            class: `subtab-btn${this.selectedEquipSlot === k ? ' is-active' : ''}`,
            style: { minHeight: '26px' },
            text: EQUIP_KIND_META[k].label,
            onclick: () => { sound.play('tap'); this.selectedEquipSlot = k; this.app.renderCurrentTab(); }
          })
        )
      ),
      el('button', { type: 'button', class: 'btn-ceremonial btn-xs btn-danger', text: '一括売却', onclick: () => { sound.play('tap'); this.openBulkSellOverlay(); } })
    ]));

    root.appendChild(el('div', { class: 'filter-bar' }, [
      el('input', {
        type: 'search', class: 'search-input', placeholder: '装備名・セット名で検索',
        value: this.equipQuery,
        oninput: (ev) => { this.equipQuery = ev.target.value; this.refreshEquipListDom(); }
      }),
      el('button', {
        type: 'button',
        class: `btn-ceremonial btn-sm${this.equipFilter.quality !== 'all' || this.equipFilter.setId !== 'all' ? ' btn-brass' : ''}`,
        onclick: () => { sound.play('tap'); this.openEquipFilterOverlay(); }
      }, [makeIcon('filter', 13), el('span', { text: '絞込' })])
    ]));

    const host = el('div', { class: 'list-scroll-wrap' });
    this.equipListHost = host;
    this.refreshEquipListDom();
    root.appendChild(host);
  }

  refreshEquipListDom() {
    if (!this.equipListHost) return;
    const st = store.state;
    const ref = this.getActivePartyRef();
    const prog = st.ownedChars[this.selectedCharId];
    const curUid = prog.equip[this.selectedEquipSlot];

    const equippedBy = new Map();
    for (const [cid, p] of Object.entries(st.ownedChars)) {
      for (const k of EQUIP_KINDS) {
        if (p.equip[k]) equippedBy.set(p.equip[k], { cid, name: CHARACTER_MAP[cid].name });
      }
    }

    const items = [...st.inventory]
      .filter((inst) => {
        const t = EQUIP_TEMPLATE_MAP[inst.templateId];
        return t && t.kind === this.selectedEquipSlot;
      })
      .sort(compareEquipInstances);

    const filtered = filterList(items, this.equipFilter, this.equipQuery, (inst) => {
      const t = EQUIP_TEMPLATE_MAP[inst.templateId];
      return `${t.name} ${EQUIP_SETS[t.setId].name}`;
    });

    const listInner = el('div', { class: 'entity-list' },
      filtered.length > 0
        ? filtered.map((inst) => {
            const t = EQUIP_TEMPLATE_MAP[inst.templateId];
            const q = QUALITIES[inst.quality];
            const isEquippedHere = inst.uid === curUid;
            const holder = equippedBy.get(inst.uid);
            const isOtherOwner = Boolean(holder && holder.cid !== this.selectedCharId);
            const statSummary = Object.entries(t.stats)
              .map(([k, v]) => `${STAT_LABEL[k] || k}+${v < 1 ? `${Math.round(v * q.mult * 100)}%` : Math.round(v * q.mult)}`)
              .join(' ');

            const doToggleEquip = () => {
              const beforePw = computeCharacterBuild(st, this.selectedCharId, ref.chars, this.getActivePetId()).power;
              if (isEquippedHere) {
                prog.equip[this.selectedEquipSlot] = null;
                sound.play('tap');
                const afterPw = computeCharacterBuild(st, this.selectedCharId, ref.chars, this.getActivePetId()).power;
                this.app.fx.spawnPowerDelta(afterPw - beforePw);
                showToast(`${t.name}を外しました`);
              } else {
                let prevName = '';
                for (const [oid, p] of Object.entries(st.ownedChars)) {
                  if (p.equip[this.selectedEquipSlot] === inst.uid) {
                    p.equip[this.selectedEquipSlot] = null;
                    if (oid !== this.selectedCharId) prevName = CHARACTER_MAP[oid].name;
                  }
                }
                prog.equip[this.selectedEquipSlot] = inst.uid;
                sound.play('confirm');
                const afterPw = computeCharacterBuild(st, this.selectedCharId, ref.chars, this.getActivePetId()).power;
                this.app.fx.spawnPowerDelta(afterPw - beforePw);
                showToast(prevName ? `${prevName}から「${t.name}」を付け替えました` : `「${t.name}」を装備しました`);
              }
              store.scheduleSave();
              this.app.renderMidAnchor();
              this.app.renderUpperOnly();
              this.refreshEquipListDom();
            };

            return el('div', { class: `entity-row${isEquippedHere ? ' is-selected' : ''}`, style: { minHeight: '42px', padding: '4px 7px' } }, [
              el('div', { class: 'entity-info' }, [
                el('div', { class: 'entity-head-line' }, [
                  el('span', { class: `tag-pill tag-qual-${q.id}`, text: q.label }),
                  el('span', { class: 'entity-name', text: t.name }),
                  el('span', { class: 'tag-pill', text: EQUIP_SETS[t.setId].name }),
                  isOtherOwner ? el('span', { class: 'tag-pill tag-rar-SSR', text: `${holder.name}装備` }) : null
                ]),
                el('div', { class: 'entity-meta-line num', text: statSummary })
              ]),
              el('button', {
                type: 'button',
                class: `btn-ceremonial btn-xs${isEquippedHere ? ' btn-danger' : ' btn-brass'}`,
                text: isEquippedHere ? '外す' : isOtherOwner ? '付替' : '装備',
                onclick: doToggleEquip
              })
            ]);
          })
        : [el('div', { class: 'empty-state', text: '該当する装備がありません（通常周回・レイド工房・闘技場交換で入手）' })]
    );

    clearNode(this.equipListHost);
    const sc = createScrollList(`roster_equip_${this.selectedEquipSlot}`, listInner);
    this.equipListHost.appendChild(sc.wrap);
  }

  openEquipFilterOverlay() {
    const tmp = { ...this.equipFilter };
    openSplitOverlay(
      (up) => {
        up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
          el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '装備絞り込み' }),
          el('div', { class: 'slab-panel text-muted', text: '並び順は「種類 → ドロップエリアが早い順 → 品質高順」で維持されます。' })
        ]));
      },
      (low, close) => {
        const makeRow = (title, key, entries) => el('div', { class: 'col-gap', style: { gap: '3px' } }, [
          el('span', { style: { fontSize: '10.5px', color: '#dfc082', fontWeight: '700' }, text: title }),
          el('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '4px' } },
            [{ id: 'all', label: '全て' }, ...entries].map((item) => {
              const btn = el('button', {
                type: 'button',
                class: `btn-ceremonial btn-xs${String(tmp[key]) === String(item.id) ? ' btn-brass' : ''}`,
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

        const body = el('div', { class: 'col-gap', style: { gap: '8px' } }, [
          makeRow('品質', 'quality', QUALITIES.map((q) => ({ id: String(q.id), label: q.label }))),
          makeRow('セット', 'setId', Object.values(EQUIP_SETS).map((s) => ({ id: s.id, label: s.name })))
        ]);
        const sc = createScrollList('equip_filter_sheet', body);
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('div', { class: 'grid-3' }, [
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '解除', onclick: () => { sound.play('tap'); this.equipFilter = { kind: 'all', quality: 'all', setId: 'all' }; close(); this.app.renderCurrentTab(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-sm', text: '閉じる', onclick: () => { sound.play('tap'); close(); } }),
            el('button', { type: 'button', class: 'btn-ceremonial btn-primary btn-sm', text: '適用', onclick: () => { sound.play('confirm'); this.equipFilter = tmp; close(); this.app.renderCurrentTab(); } })
          ])
        ]));
      }
    );
  }

  openBulkSellOverlay() {
    let maxQ = 1;
    let protectSpecial = true;

    const renderBoth = (up, low, close) => {
      const pv = store.previewBulkSell(maxQ, 'all', protectSpecial);
      clearNode(up);
      up.appendChild(el('div', { class: 'col-gap', style: { justifyContent: 'center', height: '100%' } }, [
        el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '装備一括売却 事前確認' }),
        el('div', { class: 'slab-panel col-gap' }, [
          el('div', { style: { fontSize: '12px', color: '#efe6d5' }, text: `品質「${QUALITIES[maxQ].label}」以下の未装備アイテムを売却します` }),
          el('div', { class: 'row-between num' }, [
            el('span', { text: `売却対象：${pv.count}個` }),
            el('strong', { style: { color: '#dfc082', fontSize: '15px' }, text: `獲得金貨 +${fmtNum(pv.totalGold)}` })
          ]),
          el('div', { class: 'text-muted', text: '装備中のアイテムと最高品質「神話」は安全のため保護されます。' })
        ])
      ]));

      clearNode(low);
      low.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('div', { class: 'col-gap', style: { gap: '8px' } }, [
          el('div', { class: 'col-gap', style: { gap: '3px' } }, [
            el('span', { style: { fontSize: '11px', color: '#dfc082', fontWeight: '700' }, text: '売却する上限品質（神話は常時保護）' }),
            el('div', { class: 'grid-3' },
              QUALITIES.slice(0, 5).map((q) =>
                el('button', {
                  type: 'button', class: `btn-ceremonial btn-xs${maxQ === q.id ? ' btn-brass' : ''}`, text: `${q.label}以下`,
                  onclick: () => { sound.play('tap'); maxQ = q.id; renderBoth(up, low, close); }
                })
              )
            )
          ]),
          el('div', { class: 'row-between' }, [
            el('span', { style: { fontSize: '11px' }, text: 'レイド・闘技場限定装備を保護' }),
            el('button', {
              type: 'button', class: `btn-ceremonial btn-xs${protectSpecial ? ' btn-brass' : ''}`, text: protectSpecial ? '保護 ON' : '保護 OFF',
              onclick: () => { sound.play('tap'); protectSpecial = !protectSpecial; renderBoth(up, low, close); }
            })
          ])
        ]),
        el('div', { class: 'grid-2' }, [
          el('button', { type: 'button', class: 'btn-ceremonial', text: 'キャンセル', onclick: () => { sound.play('tap'); close(); } }),
          el('button', {
            type: 'button', class: 'btn-ceremonial btn-danger', disabled: pv.count === 0,
            text: `${pv.count}個を売却する`,
            onclick: () => {
              const res = store.executeBulkSell(maxQ, 'all', protectSpecial);
              sound.play('confirm');
              showToast(`${res.count}個を売却し、金貨+${fmtNum(res.totalGold)}を獲得しました`);
              close();
              this.app.renderCurrentTab();
            }
          })
        ])
      ]));
    };

    openSplitOverlay(
      (up) => { this._bulkUp = up; },
      (low, close) => { renderBoth(this._bulkUp, low, close); }
    );
  }

  buildPetLower(root) {
    const st = store.state;
    const curPet = this.getActivePetId();
    const ownedPets = PETS.filter((p) => Boolean(st.ownedPets[p.id])).sort(comparePets);

    const listInner = el('div', { class: 'entity-list' },
      ownedPets.map((p) => {
        const active = curPet === p.id;
        return el('div', { class: `entity-row${active ? ' is-selected is-deployed' : ''}` }, [
          makeCrestSigil(p, false),
          el('div', { class: 'entity-info' }, [
            el('div', { class: 'entity-head-line' }, [
              el('span', { class: `tag-pill tag-rar-${p.rarity}`, text: p.rarity }),
              el('span', { class: 'entity-name', text: p.name }),
              el('span', { class: `tag-pill tag-el-${p.element}`, text: ELEMENT_META[p.element].label }),
              el('span', { class: 'tag-pill', text: RACE_META[p.race].label })
            ]),
            el('div', { class: 'entity-meta-line', text: `${p.auraDesc} / 技:${p.skill.name}` })
          ]),
          el('button', {
            type: 'button', class: `btn-ceremonial btn-xs${active ? ' btn-danger' : ' btn-brass'}`,
            text: active ? '外す' : '同行',
            onclick: () => { sound.play('confirm'); this.setActivePetId(active ? null : p.id); this.app.renderCurrentTab(); }
          })
        ]);
      })
    );
    root.appendChild(createScrollList('roster_pet_list', listInner).wrap);
  }
}
