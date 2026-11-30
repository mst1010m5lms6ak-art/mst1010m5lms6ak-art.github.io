// Summon / Raid Craft Forge / Arena Exchange View (v2 Overhaul)
// - Rich Featured UR Showcase + Visual Pity Progress Bar (Zero Empty Void!)
// - Clean Ritual Reset (Zero Stale Text!) + Unifying 「新規」 Terminology + Non-Redundant Rich Result Overlay!

import {
  BALANCE,
  RARITY_META,
  ELEMENT_META,
  RACE_META,
  ROLE_META,
  EQUIP_KIND_META,
  QUALITIES,
  SCOPE_META
} from '../config/constants.js';
import { CHARACTERS } from '../data/characters.js';
import { PETS } from '../data/pets.js';
import { EQUIP_SETS, EQUIPMENT_TEMPLATES } from '../data/equipment.js';
import { RAIDS } from '../data/stages.js';
import { store } from '../core/state.js';
import { sound } from '../core/audio.js';
import {
  el,
  clearNode,
  fmtNum,
  createScrollList,
  showToast,
  openSplitOverlay
} from './dom.js';
import { makeSummonCircle, makeCrestSigil } from './svg.js';

const RARITY_COLOR = { N: '#8f897e', R: '#589e82', SR: '#5a8ec9', SSR: '#d6a449', UR: '#d95d4a' };
const RARITY_RANK = { N: 0, R: 1, SR: 2, SSR: 3, UR: 4 };

export class SummonView {
  constructor(app) {
    this.app = app;
    this.subTab = 'char';
    this.ritualRunning = false;
    this.ritualColor = '#dfc082';
    this.ritualActive = false;
    this.ritualLabel = '';
    this.skipRitualCb = null;
  }

  resetRitualVisual() {
    this.ritualRunning = false;
    this.ritualActive = false;
    this.ritualColor = '#e2c484';
    this.ritualLabel = this.subTab === 'pet'
      ? '星晶へ召喚素材を注ぎ、異なる理の相棒を呼び寄せる'
      : '星晶へ召喚素材を注ぎ、異なる理の仲間を呼び寄せる';
    this.skipRitualCb = null;
  }

  render(upperHost, lowerHost) {
    if (!this.ritualRunning && !this.ritualLabel) this.resetRitualVisual();
    this.renderUpper(upperHost);
    this.renderLower(lowerHost);
  }

  renderUpper(host) {
    clearNode(host);
    const st = store.state;
    const wrap = el('div', { class: 'col-gap anim-enter', style: { height: '100%', justifyContent: 'space-between', gap: '4px' } });

    if (this.subTab === 'char' || this.subTab === 'pet') {
      const isChar = this.subTab === 'char';
      const pityCur = st.summonPity[this.subTab] || 0;
      const pityRem = BALANCE.PITY_UR_COUNT - pityCur;
      const pityPct = Math.min(100, Math.round((pityCur / BALANCE.PITY_UR_COUNT) * 100));
      const featured = isChar
        ? CHARACTERS.filter((c) => c.acquire === 'summon' && c.rarity === 'UR')
        : PETS.filter((p) => p.acquire === 'summon' && p.rarity === 'UR');

      wrap.appendChild(el('div', { class: 'row-between' }, [
        el('span', { class: 'slab-title', text: isChar ? '境界召喚・仲間' : '境界召喚・ペット' }),
        el('span', { class: 'tag-pill tag-rar-UR num', text: `UR確定まで あと${pityRem}回` })
      ]));

      wrap.appendChild(el('div', { class: 'progress-track' }, [
        el('div', { class: 'progress-fill', style: { width: `${pityPct}%` } })
      ]));

      wrap.appendChild(el('div', {
        style: { flex: '1 1 auto', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '4px' }
      }, [
        makeSummonCircle(this.ritualColor, this.ritualActive),
        el('div', {
          style: { fontSize: '11.5px', fontWeight: '700', color: this.ritualActive ? '#f2e2bc' : '#c2b6a0', textAlign: 'center' },
          text: this.ritualLabel
        })
      ]));

      // Featured UR Showcase Strip (eliminates empty void!)
      wrap.appendChild(el('div', { class: 'slab-panel row-between', style: { padding: '4px 6px' } }, [
        el('span', { style: { fontSize: '10px', color: '#dfc082', fontWeight: '700' }, text: '主なUR対象' }),
        el('div', { class: 'row-gap' },
          featured.map((f) => el('span', { class: `tag-pill tag-el-${f.element}`, text: `${f.name}` }))
        )
      ]));
    } else if (this.subTab === 'craft') {
      wrap.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '討伐工房（精錬・機巧）' }),
        el('div', { class: 'slab-panel text-muted', text: 'レイド討伐で集めた希少素材と金貨220から専用セット装備を制作します。各レイドの到達LVが高いほど名品・逸品・神話の生成率が上昇します。' }),
        el('div', { class: 'grid-2', style: { flex: '1 1 auto', alignContent: 'center' } },
          RAIDS.map((r) =>
            el('div', { class: 'slab-panel col-gap', style: { padding: '5px 7px', gap: '2px' } }, [
              el('div', { class: 'row-between' }, [
                el('span', { style: { fontSize: '10.5px', fontWeight: '700', color: '#f2e2bc' }, text: r.matName }),
                el('strong', { class: 'num text-accent', text: fmtNum(st.resources.raidMats[r.id] || 0) })
              ]),
              el('span', { class: 'text-muted', style: { fontSize: '9.5px' }, text: `到達 LV${st.progress.raidMaxLv[r.id] || 1} ／ ${EQUIP_SETS[r.setId].name}セット` })
            ])
          )
        )
      ]));
    } else {
      wrap.appendChild(el('div', { class: 'col-gap', style: { height: '100%', justifyContent: 'space-between' } }, [
        el('span', { class: 'slab-title', style: { fontSize: '15px' }, text: '闘技場 栄誉交換所' }),
        el('div', { class: 'slab-panel text-muted', text: '闘技場の勝利報酬メダルで限定仲間・欠片・ペット・専用セット装備を交換できます。登録パーティーの戦力を上げると1勝あたりのメダル獲得量も増加します。' }),
        el('div', { class: 'slab-panel row-between' }, [
          el('span', { style: { fontWeight: '700' }, text: '所持闘技場メダル' }),
          el('strong', { class: 'num text-accent', style: { fontSize: '18px' }, text: fmtNum(st.resources.arenaMedal) })
        ]),
        el('div', { class: 'slab-panel text-muted', style: { fontSize: '10px' }, text: '限定セット：覇者（攻防HP+12%＆開幕双バフ）／ 決闘（速度+12・会心倍+22%＆反撃）' })
      ]));
    }

    host.appendChild(wrap);
  }

  renderLower(host) {
    clearNode(host);
    const root = el('div', { class: 'col-gap', style: { height: '100%', gap: '5px' } });

    root.appendChild(el('div', { class: 'subtab-row' }, [
      { id: 'char', label: 'キャラ召喚' },
      { id: 'pet', label: 'ペット召喚' },
      { id: 'craft', label: 'レイド工房' },
      { id: 'arena', label: '闘技場交換' }
    ].map((t) =>
      el('button', {
        type: 'button',
        class: `subtab-btn${this.subTab === t.id ? ' is-active' : ''}`,
        disabled: this.ritualRunning,
        text: t.label,
        onclick: () => {
          sound.play('tab');
          this.subTab = t.id;
          this.resetRitualVisual();
          this.app.renderCurrentTab();
        }
      })
    )));

    if (this.subTab === 'char' || this.subTab === 'pet') this.buildSummonLower(root);
    else if (this.subTab === 'craft') this.buildCraftLower(root);
    else this.buildArenaExchangeLower(root);

    host.appendChild(root);
  }

  buildSummonLower(root) {
    const st = store.state;
    const mat = st.resources.summonMat;

    if (this.ritualRunning) {
      root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
        el('div', { style: { textAlign: 'center', paddingTop: '14px', fontSize: '13px', fontWeight: '700', color: '#f2e2bc' }, text: '召喚の儀を執り行っています…' }),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-brass', text: '演出をスキップして結果を見る',
          onclick: () => { if (this.skipRitualCb) this.skipRitualCb(); }
        })
      ]));
      return;
    }

    root.appendChild(el('div', { class: 'slab-panel col-gap', style: { flex: '1 1 auto', justifyContent: 'space-between' } }, [
      el('div', { class: 'col-gap', style: { gap: '6px' } }, [
        el('div', { class: 'row-between' }, [
          el('span', { style: { fontSize: '12px', color: '#c2b6a0' }, text: '所持召喚素材（戦闘勝利で確定獲得）' }),
          el('strong', { class: 'num text-accent', style: { fontSize: '16px' }, text: fmtNum(mat) })
        ]),
        el('div', { class: 'num', style: { fontSize: '10.5px', color: '#dfc082', background: '#13110f', padding: '5px 7px', border: '1px solid #2e2822' }, text: '提供割合：UR 3% ／ SSR 9% ／ SR 22% ／ R 34% ／ N 32%（10連SR以上1体確定・50回でUR確定）' }),
        el('div', { class: 'text-muted', text: this.subTab === 'char'
          ? '重複した仲間は自動で「キャラの欠片」へ変換され、扉Ⅰ〜Ⅶや愛用品の解放に使用できます。'
          : '重複したペットは金貨と聖脈晶へ自動還元されます。'
        })
      ]),
      el('div', { class: 'grid-2', style: { gap: '8px' } }, [
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-brass', style: { minHeight: '46px' },
          disabled: mat < BALANCE.SUMMON_COST_1,
          text: `1回召喚（素材 ${BALANCE.SUMMON_COST_1}）`,
          onclick: () => this.runSummonRitual(this.subTab, 1)
        }),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-primary', style: { minHeight: '46px' },
          disabled: mat < BALANCE.SUMMON_COST_10,
          text: `10連召喚（素材 ${BALANCE.SUMMON_COST_10}）`,
          onclick: () => this.runSummonRitual(this.subTab, 10)
        })
      ])
    ]));
  }

  runSummonRitual(kind, count) {
    const res = store.performSummon(kind, count);
    if (!res.ok) {
      sound.play('error');
      showToast(res.reason);
      return;
    }

    let topRar = 'N';
    for (const r of res.results) {
      if (RARITY_RANK[r.item.rarity] > RARITY_RANK[topRar]) topRar = r.item.rarity;
    }
    const maxStep = RARITY_RANK[topRar];
    const stepOrder = ['N', 'R', 'SR', 'SSR', 'UR'].slice(0, maxStep + 1);
    const stepLabels = { N: '星晶共鳴…', R: '翡翠光昇格！', SR: '蒼鋼共鳴！！', SSR: '黄金昇華！！！', UR: '極稀・紅玉開門！！！！' };

    this.ritualRunning = true;
    this.ritualActive = true;
    let idx = 0;
    let done = false;
    let timer = null;

    const finish = () => {
      if (done) return;
      done = true;
      if (timer) clearTimeout(timer);
      this.ritualRunning = false;
      this.skipRitualCb = null;
      this.app.renderMidAnchor();
      this.openSummonResultOverlay(res.results, kind, count);
    };
    this.skipRitualCb = finish;
    this.app.renderCurrentTab();

    const tickStep = () => {
      if (done) return;
      const rKey = stepOrder[idx];
      this.ritualColor = RARITY_COLOR[rKey];
      this.ritualLabel = stepLabels[rKey];
      sound.play('summonStep', idx);
      this.app.fx.spawnSummonBurst(RARITY_COLOR[rKey], idx + 1);
      this.app.renderUpperOnly();
      idx += 1;
      if (idx < stepOrder.length) {
        timer = setTimeout(tickStep, 300);
      } else {
        timer = setTimeout(finish, 360);
      }
    };
    tickStep();
  }

  openSummonResultOverlay(results, kind, count) {
    const top = results.reduce((best, r) => (RARITY_RANK[r.item.rarity] > RARITY_RANK[best.item.rarity] ? r : best), results[0]);
    const item = top.item;

    openSplitOverlay(
      (up) => {
        // Non-redundant Upper Showcase: Full tactical preview of top pulled character/pet!
        const children = [
          el('div', { class: 'row-between' }, [
            el('div', { class: 'row-gap' }, [
              makeCrestSigil(item, true),
              el('div', { class: 'col-gap', style: { gap: '2px' } }, [
                el('div', { class: 'row-gap' }, [
                  el('span', { class: `tag-pill tag-rar-${item.rarity}`, text: item.rarity }),
                  el('span', { class: 'slab-title', style: { fontSize: '16px' }, text: item.name }),
                  top.isNew ? el('span', { class: 'tag-pill tag-rar-UR', text: '新規' }) : null
                ]),
                el('div', { class: 'row-gap' }, [
                  el('span', { class: `tag-pill tag-el-${item.element}`, text: ELEMENT_META[item.element].label }),
                  el('span', { class: 'tag-pill', text: RACE_META[item.race].label }),
                  item.role ? el('span', { class: 'tag-pill', text: ROLE_META[item.role].label }) : null
                ])
              ])
            ]),
            el('span', { class: 'tag-pill tag-rar-SSR', text: count === 10 ? '10連最高希少' : '召喚結果' })
          ])
        ];
        if (kind === 'char' && item.skills) {
          children.push(el('div', { class: 'col-gap', style: { gap: '2px', flex: '1 1 auto' } }, [
            ...item.skills.map((sk) => {
              const sc = SCOPE_META[sk.scope] || SCOPE_META.single;
              return el('div', { class: 'skill-card', style: { padding: '3px 6px' } }, [
                el('div', { class: 'skill-head' }, [
                  el('span', { class: 'skill-title', text: `${sk.slot}.${sk.name}` }),
                  el('span', { class: `tag-pill ${sc.cls}`, text: sc.label })
                ]),
                el('div', { class: 'skill-desc', text: sk.desc })
              ]);
            }),
            el('div', { class: 'skill-card', style: { borderColor: '#786037' } }, [
              el('div', { class: 'skill-desc', style: { color: '#f2e2bc' }, text: `固有【${item.unique.name}】${item.unique.desc}` })
            ])
          ]));
        } else if (kind === 'pet') {
          children.push(el('div', { class: 'slab-panel col-gap' }, [
            el('div', { style: { fontSize: '11.5px', color: '#f2e2bc' }, text: `常時加護：${item.auraDesc}` }),
            el('div', { style: { fontSize: '11px', color: '#c2b6a0' }, text: `支援技【${item.skill.name}】：${item.skill.desc}` })
          ]));
        }
        up.appendChild(el('div', { class: 'col-gap', style: { height: '100%', gap: '4px' } }, children));
      },
      (low, close) => {
        const list = el('div', { class: 'entity-list' },
          results.map((r) =>
            el('div', { class: `entity-row${r.item.rarity === 'UR' || r.item.rarity === 'SSR' ? ' is-selected' : ''}`, style: { minHeight: '38px', padding: '4px 7px' } }, [
              makeCrestSigil(r.item, false),
              el('div', { class: 'entity-info' }, [
                el('div', { class: 'entity-head-line' }, [
                  el('span', { class: `tag-pill tag-rar-${r.item.rarity}`, text: r.item.rarity }),
                  el('span', { class: 'entity-name', text: r.item.name }),
                  r.isNew ? el('span', { class: 'tag-pill tag-rar-UR', text: '新規' }) : null
                ]),
                el('div', { class: 'entity-meta-line', text: r.isNew ? '新たに仲間入りしました' : r.kind === 'char' ? `重複変換：欠片 +${r.shards}個` : `重複還元：金貨 +${r.goldBonus}・聖脈晶 +2` })
              ])
            ])
          )
        );
        const sc = createScrollList('summon_result_list', list);
        low.appendChild(el('div', { class: 'col-gap', style: { height: '100%' } }, [
          sc.wrap,
          el('div', { class: 'grid-2' }, [
            el('button', {
              type: 'button', class: 'btn-ceremonial', text: '閉じる',
              onclick: () => { sound.play('tap'); this.resetRitualVisual(); close(); this.app.renderCurrentTab(); }
            }),
            el('button', {
              type: 'button', class: 'btn-ceremonial btn-primary',
              disabled: store.state.resources.summonMat < (count === 10 ? BALANCE.SUMMON_COST_10 : BALANCE.SUMMON_COST_1),
              text: `もう一度${count === 10 ? '10連' : '1回'}召喚`,
              onclick: () => { this.resetRitualVisual(); close(); this.runSummonRitual(kind, count); }
            })
          ])
        ]));
      },
      () => { this.resetRitualVisual(); }
    );
  }

  buildCraftLower(root) {
    const st = store.state;
    const raidEquips = EQUIPMENT_TEMPLATES.filter((t) => t.source === 'raid');
    const listInner = el('div', { class: 'entity-list' },
      raidEquips.map((t) => {
        const raid = RAIDS.find((r) => r.id === t.raidId);
        const have = st.resources.raidMats[t.raidId] || 0;
        const canCraft = have >= t.craftCost && st.resources.gold >= 220;
        const setDef = EQUIP_SETS[t.setId];
        return el('div', { class: 'entity-row', style: { minHeight: '42px', padding: '4px 7px' } }, [
          el('div', { class: 'entity-info' }, [
            el('div', { class: 'entity-head-line' }, [
              el('span', { class: 'tag-pill', text: EQUIP_KIND_META[t.kind].label }),
              el('span', { class: 'entity-name', text: t.name }),
              el('span', { class: 'tag-pill tag-rar-SSR', text: `${setDef.name}セット` })
            ]),
            el('div', { class: 'entity-meta-line num', text: `${raid.matName} ${have}/${t.craftCost}・金貨220` })
          ]),
          el('button', {
            type: 'button', class: 'btn-ceremonial btn-xs btn-primary', disabled: !canCraft, text: '制作',
            onclick: () => {
              const res = store.craftRaidEquip(t.id);
              if (!res.ok) { sound.play('error'); showToast(res.reason); return; }
              const q = QUALITIES[res.granted.inst.quality];
              sound.play('gateOpen');
              this.app.fx.spawnSummonBurst('#dfc082', q.id >= 4 ? 3 : 1);
              showToast(`${t.name}［品質：${q.label}］を鍛造しました！`);
              this.app.renderCurrentTab();
            }
          })
        ]);
      })
    );
    root.appendChild(createScrollList('summon_craft_list', listInner).wrap);
  }

  buildArenaExchangeLower(root) {
    const st = store.state;
    const medal = st.resources.arenaMedal;
    const arenaChars = CHARACTERS.filter((c) => c.acquire === 'arena');
    const arenaPets = PETS.filter((p) => p.acquire === 'arena');
    const arenaEquips = EQUIPMENT_TEMPLATES.filter((e) => e.source === 'arena');

    const rows = [];
    for (const c of arenaChars) {
      const owned = Boolean(st.ownedChars[c.id]);
      const cost = owned ? Math.round(c.arenaCost * 0.4) : c.arenaCost;
      rows.push(el('div', { class: 'entity-row', style: { minHeight: '42px', padding: '4px 7px' } }, [
        makeCrestSigil(c, false),
        el('div', { class: 'entity-info' }, [
          el('div', { class: 'entity-head-line' }, [
            el('span', { class: `tag-pill tag-rar-${c.rarity}`, text: c.rarity }),
            el('span', { class: 'entity-name', text: owned ? `${c.name}の欠片` : c.name }),
            el('span', { class: 'tag-pill', text: ROLE_META[c.role].label })
          ]),
          el('div', { class: 'entity-meta-line num', text: owned ? `欠片+${RARITY_META[c.rarity].shardDup}個（メダル ${cost}）` : `闘技場限定加入（メダル ${cost}）` })
        ]),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-xs btn-primary', disabled: medal < cost, text: '交換',
          onclick: () => {
            const res = store.exchangeArena('char', c.id);
            if (!res.ok) { sound.play('error'); showToast(res.reason); return; }
            sound.play('gateOpen');
            showToast(res.res.isNew ? `${c.name}が仲間になりました！` : `${c.name}の欠片+${res.res.shards}個を獲得！`);
            this.app.renderCurrentTab();
          }
        })
      ]));
    }
    for (const p of arenaPets) {
      const owned = Boolean(st.ownedPets[p.id]);
      rows.push(el('div', { class: 'entity-row', style: { minHeight: '42px', padding: '4px 7px' } }, [
        makeCrestSigil(p, false),
        el('div', { class: 'entity-info' }, [
          el('div', { class: 'entity-head-line' }, [
            el('span', { class: `tag-pill tag-rar-${p.rarity}`, text: p.rarity }),
            el('span', { class: 'entity-name', text: p.name }),
            el('span', { class: 'tag-pill', text: 'ペット' })
          ]),
          el('div', { class: 'entity-meta-line num', text: `${p.auraDesc}（メダル ${p.arenaCost}）` })
        ]),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-xs btn-primary', disabled: medal < p.arenaCost || owned, text: owned ? '所持済' : '交換',
          onclick: () => {
            const res = store.exchangeArena('pet', p.id);
            if (!res.ok) { sound.play('error'); showToast(res.reason); return; }
            sound.play('gateOpen');
            showToast(`ペット【${p.name}】を獲得しました！`);
            this.app.renderCurrentTab();
          }
        })
      ]));
    }
    for (const t of arenaEquips) {
      rows.push(el('div', { class: 'entity-row', style: { minHeight: '40px', padding: '4px 7px' } }, [
        el('div', { class: 'entity-info' }, [
          el('div', { class: 'entity-head-line' }, [
            el('span', { class: 'tag-pill', text: EQUIP_KIND_META[t.kind].label }),
            el('span', { class: 'entity-name', text: t.name }),
            el('span', { class: 'tag-pill tag-rar-SSR', text: `${EQUIP_SETS[t.setId].name}セット` })
          ]),
          el('div', { class: 'entity-meta-line num', text: `闘技場限定装備（メダル ${t.arenaCost}）` })
        ]),
        el('button', {
          type: 'button', class: 'btn-ceremonial btn-xs btn-brass', disabled: medal < t.arenaCost, text: '交換',
          onclick: () => {
            const res = store.exchangeArena('equip', t.id);
            if (!res.ok) { sound.play('error'); showToast(res.reason); return; }
            const q = QUALITIES[res.granted.inst.quality];
            sound.play('confirm');
            showToast(`${t.name}［品質：${q.label}］を獲得しました！`);
            this.app.renderCurrentTab();
          }
        })
      ]));
    }

    root.appendChild(createScrollList('summon_arena_exchange', el('div', { class: 'entity-list' }, rows)).wrap);
  }
}
