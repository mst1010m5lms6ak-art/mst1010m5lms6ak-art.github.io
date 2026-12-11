# コード地図（Code Map — 全49ファイル・行番号索引）

> 次回以降の改修時は全ファイルを読まず、本索引から該当ファイルと行範囲のみピンポイントで読み込むこと。
> 変更後は必ず本ファイルの行番号・新規ファイル一覧を最新化すること。

---

## 1. ルート＆PWA基盤（3ファイル）
| ファイル | 行数 | 役割・主な定義位置 |
|---|---:|---|
| `index.html` | 81 | L5 厳格CSP / L8 `apple-mobile-web-app-status-bar-style="black"` / L21 `#app-shell` 3行グリッド / L24 `#top-zone` / L31 `#bottom-zone` / L33 `#screen-viewport` / L34 `#screen-pinned`(固定操作ペイン) / L35 `#screen-scroll-wrap`・L36 `#screen-body` / L47 `#safe-probe` / L48 `#toast-layer` / L50-79 `<script defer>` 読込順 |
| `manifest.webmanifest` | 25 | PWA名・スタンドアロン設定・アイコン192/512 |
| `sw.js` | 114 | L2 `CACHE_NAME` (`slp-v7-0-0`) / L3 `PRECACHE_URLS` (45ファイル、`./`なし・`pxforge_ui.ttf`廃止) / L71 `isNetworkFirstPath()` / `install` (`cache:'reload'`)・Network-First制御 |

## 2. スタイルシート（3ファイル）
| ファイル | 行数 | 主な定義位置 |
|---|---:|---|
| `css/base.css` | 151 | L3 `--ui-font`(単一シンプル内部フォント・`font-weight: 500`) / L28-75 8世界動的テーマ(`academy/cyber/frost/dock/orbital/temple/arena/raid`) / L78 5重防御Layer1 / L89 入力欄16px例外(Layer2) / L115 厳格整数 `12px`/`16px` / L141 `.safe-probe` |
| `css/layout.css` | 245 | L3 `.app-shell` 3行グリッド / L18 `@media standalone` (基本規則の後に配置) / L42 `.ios-statusbar-fix` / L51 `.main-stage` / L72 `.top-zone { pointer-events: none }` / L115 `.bottom-zone` / L137 `.screen-viewport` / L148 `.screen-pinned`(固定操作部・`:empty`非表示) / L162 `.screen-scroll-wrap`・L170 `.screen-body` / L185 `.custom-scrollbar` / L223 `.bottom-nav` / L233 `.toast-layer` |
| `css/ui.css` | 969 | L4 `.px-icon` / L22 `.star-strip` / L32 省負荷モーション / L50 `.rpg-box` / L105 `.px-btn` / L157 `.nav-btn` / L215 `.card-grid-2` / L300 `.action-strip-box` / L355 `.battle-strip-1/4/8`・`.unit-mini`・`.mini-bar-delay` / L448 上半分専用HUD / L595 `.compact-prefs-bar` / L685 `.milestone-cell`・`.stage-tile` / L742 `.box-head-gap`・`.grid-6x1`・`.screen-pinned` 省余白制御 / L802 `.party-slots-4`(上部余白5pxで戦力バッジ干渉解消・`.is-slim`) / L920-969 49種静的 `.ico_*` 座標クラス |

## 3. データ層（`js/data/` — 6ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な定義位置 |
|---|---:|---|
| `js/data/atlas_meta.js` | 5 | `G.ATLAS_META`（全8アトラス［72キャラ・15ボス12f/8f・45種8f大サイズ技3 VFX・全9枚384×432背景含む］＆6色バトル太字数字座標の事前ベイク済みメタデータ、`bake_meta.mjs` で自動生成） |
| `js/data/constants.js` | 118 | `G.CONST` — L4 `RARITIES` / L14 `ELEMENTS` / L23 `RACES` / L33 `CLASSES` / L43 `GEAR_TIERS` / L51 `GEAR_SLOTS` / L58 `STATUS_DEFS` / L71 `WORLD_THEMES`(AI-slop検閲済み8世界) / L88 `elemMult()` |
| `js/data/characters.js` | 496 | `G.CHARACTERS`, `G.CHAR_MAP` — L7 `sk()` / L14 `ab()` / L22 初期6体(`rev` レヴ〜`sera` コノハ) / L118 召喚24体（全30体固有ドット絵割当・うちバイク6体［レヴ＋ユキト/キスケ/ハルカ/ロク号/カンナ9］・3アビリティ×3技×固有技3 VFX ID・内部ID維持） |
| `js/data/enemies_stages.js` | 489 | `G.ENEMIES`, `G.ENEMY_MAP`, `G.STAGES` — L21 全23敵（一般8＋領域ボス6＋災竜6＋WB3、AI-slop検閲済み・虫系ゼロ） / L356 `MAIN_AREAS` / L368 `EVENTS` / L407 `EVENT_SHOP` / L420 `ARENA_RANKS` / L436 `RAIDS` / L448 `WORLD_BOSSES` / L457 `TRAINING_GROUPS` |
| `js/data/equipment_synergy.js` | 255 | `G.GEAR_SETS`, `G.GEAR_SET_MAP`, `G.GEAR_TEMPLATES`, `G.GEAR_TEMPLATE_MAP`, `G.SYNERGIES` — L7 10セット効果 / L70 40装備テンプレート(5系統×4部位) / L133 8編成シナジー（AI-slop検閲済み） |
| `js/data/codex_data.js` | 58 | `G.CODEX` — L5 `CODEX_TABS`(10種) / L18 `GUIDE_ENTRIES`(8項目・成長上限＆Lv熟練仕様反映・メタ発言ゼロ) |

## 4. コア基盤層（`js/core/` — 7ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/core/safe_area.js` | 117 | `G.SafeArea` — L9 `syncSafeVars()` / L35 `initTouchDefense()`(5重防御Layer3-5) / L103 `init()` |
| `js/core/security_save.js` | 167 | `G.Security` — L41 `sha256Hex()`(FIPS 180-2純JS) / L89 `sanitize()`(プロトタイプ汚染除去) / L114 `clampInt()` / L120 `clampNum()` / L129 `signEnvelope()` / L137 `verifyEnvelope()` |
| `js/core/storage.js` | 150 | `G.Storage` — L9 `openDb()` / L28-62 IndexedDB操作 / L79-96 `localStorage`操作 / L100 `save()`(二重スロット) / L108 `load()`(署名検証＆最新正常スロット自動選択) / L135 `clearAll()` / L140 `exportCode()` / L144 `importCode()` |
| `js/core/audio.js` | 348 | `G.Audio` — L17 `TRACKS`(`home/battle/boss`) / L49 `setAmbientAudioSession()`(`ambient`維持) / L57 `bindContextListeners()` / L73 `recreateContext()` / L94 `ensureContext()`(ゾンビContext検知修復) / L113 `primeOutput()`(無音1サンプルプライマ) / L125 `tryResume()`(`suspended`＆`interrupted`両対応) / L191 `startBgmLoop()` / L219 `setVolumes()`(0%ノード生成ゼロ) / L231 `playSe()`(召喚段階SE含む) / L307 `handleForegroundReturn()` / L316 `init()`(常駐ジェスチャー復帰＋`visibilitychange`/`pageshow`/`focus`) |
| `js/core/gestures.js` | 224 | `G.Gestures` — L13 `syncScrollbar()` / L31 `preserveScroll()` / L40 `resetScroll()` / L45 `setSwipeHandler()` / L50 `bindLongPress()`(300ms) / L93 `bindHoldRepeat()` / L132 `init()`(`#screen-viewport` 横スワイプ対応) |
| `js/core/renderer.js` | 1190 | `G.Renderer` — L65 `getLayoutMetrics()` / L72 `getAllySlots()` / L99 `getEnemySlots()` / L134 `syncCanvasResolution()` / L163 `preloadAtlases()` / L211 `startSummonSequence()`・L247 `skipSummonSequence()`・L256 `getSummonState()` / L302 `drawWrappedBandRight()` / L314 `drawBackground(forcedBgKey)`(384×432フルサイズ無補完描画) / L371 `drawCharSprite()` / L395 `drawEnemySprite()` / L410 `drawMiniBar()` / L432 `measureSystemText()`・L440 `drawSystemText()`(単一内部フォント描画) / L467 `drawBattleBoldText()`・L493 `drawBattlePopup()`(バトルダメージ専用ドットフォント) / L539 `drawTurnOrderBar()`(9体全幅384px均等配置) / L658 `drawVfxItem()`(技3多重リング・火花オーラ) / L701 `drawS3Backdrop()`(暗転幕・スピードライン・魔方陣) / L747 `drawS3CutIn()`(技3ポートレート＆技名カットイン帯) / L823 `renderCamp()` / L846 `renderPreview()`(ボス12fps再生) / L887 `renderSummon()`(静止専用背景 `bg_summon_gate`・スクロール0) / L1084 `renderBattle()`(戦闘中スクロール0・ボス12fps再生・技3大演出) / L1161 `renderFrame()` |
| `js/core/loop.js` | 67 | `G.Loop` — L9 `setHighFps()` / L13 `tick()`(戦闘中60fps＋毎フレーム `syncGaugesFrame`、召喚中60fps＋`onAnimTick`、メニュー20fps省電力・非発熱) / L41 `start()` / L47 `stop()` / L54 `init()` |

## 5. ゲームロジック層（`js/game/` — 6ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/game/state.js` | 646 | `G.State` — L35 `createFreshState()` / L104 `hydrateState()`(全入力境界クランプ・旧 `battleSpeed` 安全無視) / L270 `setTheme()` / L282 `sortCharacters()` / L299 `sortEnemies()` / L315 `sortEquipment()` / L343 `togglePartyMember()` / L377 `equipGear()` / L398 `autoEquipBest()` / L440 `enhanceGear()` / L457 `awakenChar()` / L474 `expNeededForLv()` / L480 `addExpToChar()` / L499 `shouldAutoSell()` / L510 `addLootGear()` / L544 `bulkSellGear()` / L571 `unlockOrDupeChar()` / L600 `init()` / L609 `importPayload()` |
| `js/game/calc.js` | 243 | `G.Calc` — L6 `getActiveSynergies()` / L19 `getGearStats()` / L34 `getActiveGearSets()` / L70 `computeCharStats()`(Lvステ加算なし) / L174 `computePartyPower()` / L183 `computeDamage()` / L226 `computeHeal()` |
| `js/game/content_rules.js` | 411 | `G.Content` — L6 `getUnlocks()` / L19 `getStageGrowthCaps()`(ステージ別成長上限) / L30 `getRecommendedPower()`(推奨戦力) / L40 `scaleEnemy()` / L67 `scaleArenaHero()` / L93 `buildEncounter()` / L235 `rollGearRarity()` / L248 `grantVictoryRewards()`(HP+3〜7・他+1・上限接近減衰＆低確率成長) |
| `js/game/battle_ai.js` | 113 | `G.BattleAI` — L12 `pickTargets()` / L40 `chooseAction()`(回復・弱点・BREAK・対象数・WBルール・BP効率を考慮するフルオートAI) |
| `js/game/battle_engine.js` | 926 | `G.Battle` — L9 `makeUnit()` / L71 `summarizeTargets()` / L78 `setActionBanner()` / L83 `spawnWave()` / L113 `resyncUnitPositions()` / L149 `spawnVfx()` / L164 `start()` / L229 `stopToMenu()` / L237 `setAutoRepeat()` / L281 `buildOutcomeDetail()` / L302 `beginUnitTurn()` / L380 `triggerSkillVfx()` / L442 `applyHitTick()` / L565 `finishBattle()` / L624 `advanceAtbGauges()`(攻撃中も待機ATB継続加算) / L645 `pickNextReadyUnit()`(到達順キュー・同時攻撃ゼロ) / L663 `smoothUnitDisplays()` / L682 `getAnimFrameCount()`(ボス8f攻撃自動対応) / L695 `step()`(等速固定・`s3_charge` 技3演出フェーズ) / L826 `predictTurnOrder()`(最大9体) / L879 `getView()`(`s3Showcase` 含む) |
| `js/game/summon.js` | 61 | `G.Summon` — L4 `COST_1`(300) / L5 `COST_10`(2700) / L18 `pickRarity()` / L30 `rollOne()` / L39 `pull()`(10連SR以上確定・重複結晶変換・`summon_charge` SE起動) |

## 6. UI層＆エントリー（`js/ui/` + `js/main.js` — 11ファイル）
| ファイル | 行数 | 公開名前空間 ＆ 主な関数行番号 |
|---|---:|---|
| `js/ui/dom.js` | 129 | `G.Dom` — L7 `el()` / L14 `icon()` / L18 `rarityBadge()` / L22 `tagChip()` / L30 `starStrip()` / L45 `btn()` / L65 `clearToast()` / L75 `toast()` / L87 `currencyBar()` / L106 `optionSocketsRow()` |
| `js/ui/top_stage.js` | 410 | `G.TopStage` — L12 `buildTopCurrencyRow()` / L30 `renderCampHud()`(通貨4種＋全発動シナジー上半分集約) / L64 `renderResultHud()` / L87 `renderCharPreview()`(右側フル詳細シート) / L159 `renderEnemyPreview()` / L196 `renderEquipOverview()`(現在4部位＆選択装備比較差分) / L274 `renderGearPreview()` / L307 `renderSortieHud()`(ドロップ・ボス・成長上限) / L334 `renderBattleHud()`(2行リッチアクションティッカー) / L366 `renderSummonBanner()`(演出段階連動) |
| `js/ui/nav_home.js` | 224 | `G.UI` — L18 `renderNav()` / L43 `renderHeader()` / L72 `renderHome()`(戦力枠と4人目枠の余白分離・スクロール0px即出撃) / L161 `renderCurrent()`(`body, pinned` 2段コンテナ連携) / L196 `go()` / L210 `startBattle()` |
| `js/ui/screen_party.js` | 216 | `G.ScreenParty` — L17 `switchTab()` / L26 `render(body, pinned)`(タブ・スリム編成枠・選択中操作バーを `pinned` 固定、2列キャラグリッドを独立スクロール) |
| `js/ui/screen_equip.js` | 291 | `G.ScreenEquip` — L19 `switchTab()` / L27 `render(body, pinned)`(タブ・1行キャラ選択＆おまかせ・選択装備操作バー・部位フィルタを `pinned` 固定、装備一覧を独立スクロール) / L229 `renderBulkSell()` |
| `js/ui/screen_sortie.js` | 424 | `G.ScreenSortie` — L31 `renderPreBattlePrefs()` / L67 `renderMain(body, pin)`(6領域選択まで `pinned` 固定) / L129 `renderTraining()` / L181 `renderArena()` / L214 `renderEvent()` / L286 `renderRaid()` / L332 `renderWb()` / L369 `render(body, pinned)`(6大モード切替＆周回バー固定) |
| `js/ui/screen_battle.js` | 344 | `G.ScreenBattle` — L15 `isShowingResult()` / L19 `launch()` / L44 `buildUnitMini()` / L137 `syncUnitTile()` / L189 `syncGaugesFrame()` / L197 `renderLiveDom()`(倍速ボタン廃止・スクロール0px) / L262 `renderResult()` / L333 `render()` |
| `js/ui/screen_summon.js` | 104 | `G.ScreenSummon` — L10 `doPull()` / L23 `onAnimTick()` / L35 `render(body, pinned)`(召喚操作＆スキップボタンを `pinned` 固定、結果グリッドを独立スクロール) |
| `js/ui/screen_codex.js` | 304 | `G.ScreenCodex` — L10 `switchTab()` / L20 `renderChars()` / L57 `renderEnemies()` / L92 `renderGearCodex()` / L147 `renderSets()` / L163 `renderSkills()` / L179 `renderAbilities()` / L194 `renderStatuses()` / L214 `renderSynergy()` / L227 `renderElements()` / L251 `renderGuide()` / L263 `render(body, pinned)`(10カテゴリタブを `pinned` 固定) |
| `js/ui/screen_settings.js` | 143 | `G.ScreenSettings` — L7 `render()`(BGM/SE 0%無音・VFX ON/OFF・保存/書き出し自動コピー/署名検証復元/2段階初期化・倍速＆テーマ固定なし) |
| `js/main.js` | 49 | L4 `registerServiceWorker()`(`http:`/`https:`限定) / L23 `boot()`(タイトル画面なし即ホーム起動) |

## 7. ローカル生成バイナリアセット（`assets/` — 10ファイル）
`atlas_chars.png` (736.0KB・全72体：初期6＋汎用42＋召喚固有24［バイク6含む］) / `atlas_enemies.png` (474.1KB・一般8＋全15ボス12f待機/8f攻撃) / `atlas_vfx.png` (44.3KB) / `atlas_s3_chars.png` (523.0KB・全30キャラ8f大サイズ技3) / `atlas_s3_bosses.png` (318.2KB・全15ボス8f大サイズ技3) / `atlas_bg.png` (326.2KB・全9枚384×432フルサイズ［戦闘8＋召喚専用星界祭壇1］) / `atlas_ui.png` (5.6KB) / `atlas_font.png` (34.2KB・6色太字バトルダメージ数字＆タグ) / `icon-192.png` (0.9KB) / `icon-512.png` (2.0KB)

## 8. 引き継ぎドキュメント（`docs/` — 3ファイル）
`docs/SPECIFICATION.md` / `docs/CODE_MAP.md` / `docs/NEXT_PROMPT.md`

## 9. 外部素材ビルドレシピ参考位置（`sloppers/` 外・総ファイル数外）
`C:\Users\ABC\AppData\Local\Temp\newapp1\pxforge\sloppers_build\`：
`batch1_chars.mjs` / `batch1_summon24.mjs` / `batch2_enemies.mjs` / `batch3_vfx_bg.mjs` / `batch3_s3_vfx.mjs` / `batch4_ui_font.mjs` / `batch4_font_kana_ascii.mjs` / `batch4_font_kanji12.mjs` / `batch4_font_kanji12_ext.mjs` / `build_ttf.mjs` / `bake_meta.mjs`
