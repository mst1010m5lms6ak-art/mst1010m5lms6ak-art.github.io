# コード地図（Code Map — 全50ファイル・行番号索引）

> 次回以降の改修時は全ファイルを読まず、本索引から該当ファイルと行範囲のみピンポイントで読み込むこと。
> 変更後は必ず本ファイルの行番号・新規ファイル一覧を最新化すること。

---

## 1. ルート＆PWA基盤（3ファイル）
| ファイル | 行数 | 役割・主な定義位置 |
|---|---:|---|
| `index.html` | 79 | L5 厳格CSP / L8 `apple-mobile-web-app-status-bar-style="black"` / L21 `#app-shell` 3行グリッド / L24 `#top-zone` / L31 `#bottom-zone` / L44 `#safe-probe` / L45 `#toast-layer` / L47-76 `<script defer>` 読込順 |
| `manifest.webmanifest` | 25 | PWA名・スタンドアロン設定・アイコン192/512 |
| `sw.js` | 115 | L2 `CACHE_NAME` (`slp-v5-0-0`) / L3 `PRECACHE_URLS` (46ファイル、`./`なし) / L72 `isNetworkFirstPath()` / `install` (`cache:'reload'`)・Network-First制御 |

## 2. スタイルシート（3ファイル）
| ファイル | 行数 | 主な定義位置 |
|---|---:|---|
| `css/base.css` | 158 | L2 `@font-face PxForgeUI` / L35-82 8世界動的テーマ(`academy/cyber/frost/dock/orbital/temple/arena/raid`) / L85 5重防御Layer1 / L96 入力欄16px例外(Layer2) / L147 `.safe-probe` |
| `css/layout.css` | 221 | L3 `.app-shell` 3行グリッド / L18 `@media standalone` (基本規則の後に配置) / L42 `.ios-statusbar-fix` / L51 `.main-stage` / L72 `.top-zone { pointer-events: none }` / L116 `.bottom-zone` / L161 `.custom-scrollbar` / L199 `.bottom-nav` / L209 `.toast-layer` (上部非干渉配置) |
| `css/ui.css` | 756 | L4 `.px-icon` / L22 `.star-strip` (1:1 16px固定幅) / L38 `.rpg-box` / L67 `.currency-bar` / L87 `.px-btn` / L140 `.nav-btn` / L172 `.sub-tabs` / L210 `.item-card` / L252 `.rar-badge` / L289 `.detail-drawer` / L320 `.opt-sockets` / L331 `.battle-strip-1/4/8`・`.unit-mini` / L417 `.top-hud-bar`・`.turn-order-bar`・`.skill-banner` / L474 `.grid-3x2`・`.grid-5x2`・`.exp-bar-wrap`・`.filter-row`・`.compact-select` / L571 `.range-slider` / L578 `.toast-msg` / L706-756 49種静的 `.ico_*` 座標クラス |

## 3. データ層（`js/data/` — 6ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な定義位置 |
|---|---:|---|
| `js/data/atlas_meta.js` | 5 | `G.ATLAS_META`（全8アトラス＆1,076グリフ座標の事前ベイク済みメタデータ、`bake_meta.mjs` で自動生成） |
| `js/data/constants.js` | 118 | `G.CONST` — L4 `RARITIES` / L14 `ELEMENTS` / L23 `RACES` / L33 `CLASSES` / L43 `GEAR_TIERS` / L51 `GEAR_SLOTS` / L58 `STATUS_DEFS` / L71 `WORLD_THEMES` / L88 `elemMult()` |
| `js/data/characters.js` | 498 | `G.CHARACTERS`, `G.CHAR_MAP` — L9 `sk()` / L16 `ab()` / L20-113 初期6体(`rev`〜`sera`) / L118-489 召喚24体（全30体×3アビリティ×3技×固有技3 VFX ID） |
| `js/data/enemies_stages.js` | 491 | `G.ENEMIES`, `G.ENEMY_MAP`, `G.STAGES` — L21-349 全23敵（一般8＋領域ボス6＋レイド竜6＋WB3） / L357 `MAIN_AREAS` / L369 `EVENTS` / L408 `EVENT_SHOP` / L421 `ARENA_RANKS` / L437 `RAIDS` / L449 `WORLD_BOSSES` / L458 `TRAINING_GROUPS` |
| `js/data/equipment_synergy.js` | 255 | `G.GEAR_SETS`, `G.GEAR_SET_MAP`, `G.GEAR_TEMPLATES`, `G.GEAR_TEMPLATE_MAP`, `G.SYNERGIES` — L7 10セット効果 / L70 40装備テンプレート(5系統×4部位) / L133 8編成シナジー |
| `js/data/codex_data.js` | 58 | `G.CODEX` — L5 `CODEX_TABS`(10種) / L18 `GUIDE_ENTRIES`(8項目・メタ発言ゼロ) |

## 4. コア基盤層（`js/core/` — 7ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/core/safe_area.js` | 117 | `G.SafeArea` — L9 `syncSafeVars()` / L35 `initTouchDefense()`(5重防御Layer3-5) / L103 `init()` |
| `js/core/security_save.js` | 167 | `G.Security` — L41 `sha256Hex()`(FIPS 180-2純JS) / L89 `sanitize()`(プロトタイプ汚染除去) / L114 `clampInt()` / L120 `clampNum()` / L129 `signEnvelope()` / L137 `verifyEnvelope()` |
| `js/core/storage.js` | 150 | `G.Storage` — L9 `openDb()` / L28-62 IndexedDB操作 / L79-96 `localStorage`操作 / L100 `save()`(二重スロット) / L108 `load()`(署名検証＆最新正常スロット自動選択) / L135 `clearAll()` / L140 `exportCode()` / L144 `importCode()` |
| `js/core/audio.js` | 200 | `G.Audio` — L13 `TRACKS`(`home/battle/boss`) / L41 `ensureContext()`(`audioSession.type='ambient'`) / L69 `playTone()` / L93 `startBgmLoop()` / L117 `setVolumes()`(0%完全無音) / L128 `playSe()` / L181 `init()`(`visibilitychange`停止) |
| `js/core/gestures.js` | 223 | `G.Gestures` — L13 `syncScrollbar()` / L31 `preserveScroll()` / L40 `resetScroll()` / L45 `setSwipeHandler()` / L50 `bindLongPress()`(300ms) / L93 `bindHoldRepeat()` / L132 `init()`(ドラッグ極細スクロールバー＆左右スワイプ) |
| `js/core/renderer.js` | 645 | `G.Renderer` — L19 `BG_EXT`(8世界シームレス空/地面定義) / L30 `RARITY_BEAM` / L53 `getLayoutMetrics()` / L60 `getAllySlots()`(4人/8人WB) / L89 `getEnemySlots()` / L119 `getFieldCenter()` / L125 `syncCanvasResolution()`(1:1正方形ピクセル動的拡張) / L151 `preloadAtlases()` / L218 `drawBackground()` / L312 `drawTurnCursor()` / L326 `drawCharSprite()` / L350 `drawEnemySprite()` / L391 `drawBitmapText()` / L417 `drawVfxItem()` / L440 `renderCamp()` / L462 `renderPreview()` / L484 `renderSummon()` / L556 `renderBattle()` / L619 `renderFrame()` |
| `js/core/loop.js` | 65 | `G.Loop` — L9 `setHighFps()` / L13 `tick()`(戦闘/召喚60fps、メニュー20fps省電力・非発熱) / L39 `start()` / L45 `stop()` / L52 `init()`(`visibilitychange`自動停止) |

## 5. ゲームロジック層（`js/game/` — 6ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/game/state.js` | 647 | `G.State` — L35 `createFreshState()` / L105 `hydrateState()`(全入力境界クランプ) / L273 `setTheme()` / L285 `sortCharacters()` / L302 `sortEnemies()` / L318 `sortEquipment()` / L346 `togglePartyMember()` / L380 `equipGear()` / L401 `autoEquipBest()` / L435 `toggleGearLock()` / L443 `enhanceGear()` / L460 `awakenChar()` / L481 `addExpToChar()` / L500 `shouldAutoSell()` / L511 `addLootGear()` / L531 `sellSingleGear()` / L545 `bulkSellGear()` / L572 `unlockOrDupeChar()` / L594 `resetAll()` / L601 `init()` / L610 `importPayload()` |
| `js/game/calc.js` | 244 | `G.Calc` — L6 `getActiveSynergies()` / L19 `getGearStats()` / L34 `getActiveGearSets()` / L70 `computeCharStats()` / L175 `computePartyPower()` / L184 `computeDamage()`(物理/魔法・属性・BREAK・WBルール・会心) / L227 `computeHeal()` |
| `js/game/content_rules.js` | 363 | `G.Content` — L6 `getUnlocks()` / L18 `scaleEnemy()` / L45 `scaleArenaHero()` / L71 `buildEncounter()`(全6モード構築) / L213 `rollGearRarity()` / L226 `grantVictoryRewards()`(報酬・サガ風能力成長・自動売却判定) |
| `js/game/battle_ai.js` | 113 | `G.BattleAI` — L12 `pickTargets()` / L40 `chooseAction()`(回復・弱点・BREAK・対象数・WBルール・BP効率を考慮するフルオートAI) |
| `js/game/battle_engine.js` | 695 | `G.Battle` — L9 `makeUnit()` / L67 `spawnWave()` / L90 `resyncUnitPositions()` / L128 `start()` / L193 `stopToMenu()` / L201 `setAutoRepeat()`(WAVE4境界競合対策済み) / L217 `tickStartOfTurnStatuses()` / L246 `beginUnitTurn()`(1体ずつ実行・同時攻撃なし) / L299 `triggerSkillVfx()`(単体/範囲動的配置・全体固定・固有技3) / L366 `applyHitTick()`(連撃段差ポップアップ・BREAK) / L464 `finishBattle()` / L510 `step()` / L626 `predictTurnOrder()` / L656 `getView()` |
| `js/game/summon.js` | 61 | `G.Summon` — L4 `COST_1`(300) / L5 `COST_10`(2700) / L8 `WEIGHTS` / L18 `pickRarity()` / L30 `rollOne()` / L39 `pull()`(10連SR以上確定・重複覚醒結晶変換) |

## 6. UI層＆エントリー（`js/ui/` + `js/main.js` — 11ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/ui/dom.js` | 129 | `G.Dom` — L7 `el()` / L14 `icon()` / L18 `rarityBadge()` / L22 `tagChip()` / L30 `starStrip()` / L45 `btn()` / L65 `clearToast()` / L75 `toast()` / L87 `currencyBar()` / L106 `optionSocketsRow()` |
| `js/ui/top_stage.js` | 212 | `G.TopStage` — L12 `renderCampHud()` / L32 `renderResultHud()` / L47 `renderCharPreview()` / L80 `renderEnemyPreview()` / L110 `renderGearPreview()` / L142 `renderBattleHud()`(技名・技3バナー・非省略行動順バー) / L190 `renderSummonBanner()` |
| `js/ui/nav_home.js` | 235 | `G.UI` — L18 `renderNav()` / L43 `renderHeader()`(図鑑/設定非重複) / L72 `renderHome()`(1画面即出撃) / L174 `renderCurrent()` / L207 `go()` / L221 `startBattle()` |
| `js/ui/screen_party.js` | 289 | `G.ScreenParty` — L17 `switchTab()` / L26 `render()`(4人/8人WB編成・育成覚醒・属性フィルタ・EXPバー・装備サマリ・長押し連続覚醒) |
| `js/ui/screen_equip.js` | 335 | `G.ScreenEquip` — L19 `switchTab()` / L27 `render()`(残高バー・コンパクトキャラ選択・おまかせ装備・部位フィルタ・4オプション枠・長押し連続強化) / L273 `renderBulkSell()` |
| `js/ui/screen_sortie.js` | 415 | `G.ScreenSortie` — L32 `renderPreBattlePrefs()`(自動周回・自動売却) / L74 `renderMain()`(3×2領域・ドロップ予告) / L131 `renderTraining()` / L182 `renderArena()` / L212 `renderEvent()`(3種切替＆交換所) / L283 `renderRaid()` / L326 `renderWb()` / L361 `render()`(3×2モードタブ・未解放進捗) |
| `js/ui/screen_battle.js` | 250 | `G.ScreenBattle` — L11 `isShowingResult()` / L15 `launch()` / L36 `buildUnitMini()`(属性アイコン・BREAK強調・WB均一高さ) / L101 `renderLiveDom()` / L161 `getNextMainReq()` / L168 `renderResult()`(次のステージへ＆もう一度出撃・重複なし) |
| `js/ui/screen_summon.js` | 71 | `G.ScreenSummon` — L9 `doPull()` / L19 `render()`(星結晶・加入率・1回/10連召喚・結果プレビュー) |
| `js/ui/screen_codex.js` | 341 | `G.ScreenCodex` — L10 `switchTab()` / L20 `renderChars()` / L74 `renderEnemies()` / L130 `renderGearCodex()`(展開詳細付) / L185 `renderSets()` / L201 `renderSkills()` / L217 `renderAbilities()` / L232 `renderStatuses()` / L252 `renderSynergy()` / L265 `renderElements()` / L289 `renderGuide()` / L301 `render()`(5×2 10タブ) |
| `js/ui/screen_settings.js` | 156 | `G.ScreenSettings` — L7 `render()`(BGM/SE 0%無音・速度・VFX ON/OFF・保存/書き出し自動コピー/署名検証復元/2段階初期化・テーマ固定なし) |
| `js/main.js` | 49 | L4 `registerServiceWorker()`(`http:`/`https:`限定) / L23 `boot()`(タイトル画面なし即ホーム起動) |

## 7. ローカル生成バイナリアセット（`assets/` — 11ファイル）
`atlas_chars.png` (492KB) / `atlas_enemies.png` (237KB) / `atlas_vfx.png` (45KB) / `atlas_s3_chars.png` (149KB) / `atlas_s3_bosses.png` (97KB) / `atlas_bg.png` (117KB) / `atlas_ui.png` (5.7KB) / `atlas_font.png` (29.6KB) / `pxforge_ui.ttf` (275KB・1,077グリフ) / `icon-192.png` / `icon-512.png`

## 8. 引き継ぎドキュメント（`docs/` — 3ファイル）
`docs/SPECIFICATION.md` / `docs/CODE_MAP.md` / `docs/NEXT_PROMPT.md`

## 9. 外部素材ビルドレシピ参考位置（`sloppers/` 外・総ファイル数外）
`C:\Users\ABC\AppData\Local\Temp\newapp1\pxforge\sloppers_build\`：
`batch1_chars.mjs` / `batch2_enemies.mjs` / `batch3_vfx_bg.mjs` / `batch3_s3_vfx.mjs` / `batch4_ui_font.mjs` / `batch4_font_kana_ascii.mjs` / `batch4_font_kanji12.mjs` / `batch4_font_kanji12_ext.mjs` / `build_ttf.mjs` / `bake_meta.mjs`
