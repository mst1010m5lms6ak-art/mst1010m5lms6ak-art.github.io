# 『異界超越』全ファイル行番号付きコード地図（トークン削減用インデックス）

> 最終更新: 2026-11-29 / 総ファイル数: 23（ソース・スタイル・アセット）
> 変更時は必要なファイルの該当行範囲だけを `read_file(StartLine, EndLine)` で読み、全ファイル通読を避けること。

---

## クイック逆引き（「〇〇を変えたい」→ すぐ飛ぶ場所）
| 変更したい内容 | 対象ファイルと正確な行番号 |
|---|---|
| 3テーマの配色・コントラスト | `styles/tokens.css` L1-L87(融合) / L88-L152(古文書) / L153-L194(漆黒朱印) |
| SafeArea境界線・上下50/50・スクロールバー | `styles/layout.css` L58-L112(SafeArea) / L113-L247(上半分) / L248-L345(下半分) / L346-L427(スクロール) / L428-L440(小型画面) |
| カード・盤面・状態帯・ボタン・トースト | `styles/components.css` L18-L59(上部帯) / L60-L235(タイトル) / L236-L349(5人状態帯) / L350-L703(上半分計器) / L704-L780(クイック＆ナビ) / L891-L970(3x3盤面＆ソケット) / L1111-L1120(小型画面) |
| セーブ暗号化・HMAC署名・時計検証・DOM安全生成 | `src/core/security.js` L8-L124(SHA/HMAC) / L126-L234(暗号/封筒/時計) / L236-L361(IDB/LS保存) / L363-L459(安全DOM/SVG) |
| 巨大数表記（K/M/B・万/億/兆・指数e） | `src/core/bignum.js` L6-L83 |
| 効果音シンセ・iOSオーディオ解除 | `src/core/audio.js` L10-L118 |
| 界域・シナジー・状態異常・AI条件・転生星盤・実績・変異 | `src/data/config.js` L6-L183 |
| 24体のキャラクター定義・スキル・奥義・パッシブ | `src/data/characters.js` L8(機工) / L58(古儀) / L108(幽玄) / L158(深淵) |
| 遺物レアリティ・セット効果・ランダム生成 | `src/data/relics.js` L5-L170 |
| 4界域＋無限深層・敵生成・辞典テキスト | `src/data/realms.js` L6-L157 |
| 独立乗算ステ計算・召喚・遺物装着/錬成・転生・放置精算 | `src/engine/state.js` L42(初期値) / L127(検証) / L386(シナジー) / L499(独立乗算) / L613-L1026(全アクション) |
| 完全フルオート戦闘・ガンビットAI・状態テキスト更新 | `src/engine/battle.js` L36(味方構築) / L97(敵生成) / L196(AI評価) / L242(ダメージ) / L331(味方行動) / L544(状態文言) / L618(メインtick) |
| Canvas 2D戦闘描画・スマート衝突回避・ティッカー帯 | `src/engine/canvasRenderer.js` L14(プール) / L71(数値衝突回避) / L165(ユニット描画) / L254(フレーム描画＆ティッカー) |
| プロシージャルSVG（キャラ紋章・遺物・6角レーダー・円弧ゲージ） | `src/ui/svgEmblem.js` L6(キャラ) / L65(遺物) / L93(レーダー) / L149(円弧) / L166(タイトル紋章) |
| 専用ガター極細カスタムスクロールバー＆位置保持 | `src/ui/scrollbar.js` L10(位置捕捉) / L19(生成＆スライド連動) |
| 高感度スワイプ（window捕捉）＆D&Dエンジン | `src/ui/gestures.js` L15(左右スワイプ) / L96(ドラッグ＆ドロップ) |
| 上半分テレメトリ・5人状態帯・6タブ連動計器ビュー | `src/ui/upperViewport.js` L43(5人HUD) / L89(テレメトリ) / L116(リアルタイム更新) / L163-L530(全タブ計器) |
| 下半分全7タブ・クイックバー・設定/手引/転生シート | `src/ui/lowerPanels.js` L51(複製防止リセット) / L98(クイック) / L224(戦況) / L353(編成) / L538(育成) / L686(遺物) / L935(召喚) / L1018(深層) / L1124(図鑑) / L1268-L1488(シート) |
| メイン60fpsループ・省電力停止・即時同期・PWA登録 | `src/ui/app.js` L15(SW登録) / L23(タイトル接続) / L69(ループ) / L126(起動＆イベント購読) |

---

## ファイル別・詳細行番号マップ

### ルート＆PWA基盤
- **`index.html`**（全173行）
  - `L1-L21`: SafeArea/PWAメタ・厳格CSP・タイトル（`異界超越`）・CSS読込
  - `L22-L34`: `#device-shell`・上部SafeArea帯＆境界線・左SafeArea
  - `L35-L83`: `#game-root.is-title-mode` / `#upper-stage`（上端テレメトリ・Canvas・連動オーバーレイ・タイトルオーバーレイ・5人HUD）
  - `L84-L90`: `#horizon-divider`（中央境界線・スワイプヒント）
  - `L91-L140`: `#lower-stage`（クイックバー・タイトル下半分パネル・タブ領域・下半分専用シート・下部7タブナビ・D&Dゴースト）
  - `L141-L173`: 右/下SafeArea境界線・全JSスクリプト順読込
- **`manifest.webmanifest`**（全18行）: PWA名・standalone・portrait・SVGアイコン設定
- **`sw.js`**（全60行）: `L1` `CACHE_NAME = 'ikai-chouetsu-v2.1.0'`、`L2-L26` プリキャッシュ対象、`L28-L40` install/activate旧キャッシュ破棄、`L44-L60` Network-First＋オフラインキャッシュ自動フォールバック
- **`assets/app-icon.svg`**（全22行）: 四界融合ベクターアプリアイコン

### スタイル層 (`styles/`)
- **`styles/tokens.css`**（全194行）
  - `L1-L87`: `:root` 共通タイポ・4界域色・レア色・`fusion`（境界融合）テーマ変数・`--sa-*`
  - `L88-L152`: `html[data-theme="parchment"]`（古文書計器・高コントラスト羊皮紙）
  - `L153-L194`: `html[data-theme="crimson"]`（漆黒朱印）
- **`styles/layout.css`**（全440行）
  - `L1-L57`: リセット・`100dvh`・`overflow: hidden`・デスクトップ縦フレーム調整(`L44`)
  - `L58-L112`: SafeArea専用帯＆境界線（上下左右余白ゼロ）
  - `L113-L247`: `#game-root` 上下50/50グリッド・`is-title-mode` 純化・`#upper-stage pointer-events: none`・中央境界線
  - `L248-L345`: `#lower-stage`・クイックバー・タブステージ・ナビ・`#lower-sheet` 下半分ドロワー
  - `L346-L427`: 専用ガター極細カスタム連動スクロールバー（透明ヒット20px・極細レール2px・ツマミ4px＋ひし形）
  - `L428-L440`: `@media (max-height: 700px)` 小型端末最適化
- **`styles/components.css`**（全1120行）
  - `L18-L59`: 上部テレメトリチップ
  - `L60-L235`: タイトル画面（上半分紋章・下半分カード＆ヒーローボタン）
  - `L236-L349`: 上半分5人リアルタイム状態HUD（縦3段・全幅ピル・HP/SPバー・状態ドット）
  - `L350-L703`: 上半分連動計器（3x3ミニマップ・6角レーダー・遺物比較差分・5x2召喚グリッド・深層ステップマップ・図鑑ラジアルゲージ・上端スリムトースト `L677`）
  - `L704-L780`: クイックバー＆7タブナビ
  - `L781-L890`: フィルター・アクションボタン（赤/青/金コントラスト）・アイテムカード
  - `L891-L1110`: 3×3拡大盤面・遺物ソケット・D&Dゴースト・グリップ・戦闘ログ・KPI・ガンビット行・設定＆書出入力欄
  - `L1111-L1120`: `@media (max-height: 700px)` 小型端末ボタン・ガンビット圧縮

### コア層 (`src/core/`)
- **`src/core/security.js`**（全459行）
  - `L10-L124`: 純JS `sha256Bytes`(L35) / `deriveAppSecret`(L89) / `hmacSha256Hex`(L96) / `timingSafeEqual`(L118)
  - `L128-L234`: `xorStream`(L128) / `stripDangerousKeys`(L153) / `safeJsonParse`(L168) / `sealSave`(L179) / `openSave`(L192) / `validateElapsedSeconds`(L217)
  - `L238-L361`: `openIdb`(L243) / `idbPut`(L265) / `idbGet`(L281) / `Storage`（Capacitor互換＋IDB＋LS二重保存＆書出/読込）(L297)
  - `L365-L459`: `clearEl`(L374) / `el`(L378) / `svgEl`(L418, ホワイトリスト) / `clampNum`(L440) / `NS.Security`(L446)
- **`src/core/bignum.js`**（全83行）
  - `L6-L7`: 英字単位・日本語単位テーブル、`L24` `format`、`L62` `formatPercent`、`L68` `formatMult`、`L75` `NS.BigNum`
- **`src/core/audio.js`**（全118行）
  - `L10` `ensureContext`、`L28` `unlock`（iOS Safari解除）、`L42` `tone`、`L67` `chord`、`L89` `Audio`（tap/swipe/drop/upgrade/hit/ult/summon/rebirth/error）

### データ層 (`src/data/`)
- **`src/data/config.js`**（全183行）
  - `L6` `REALMS` / `L29` `ROLES` / `L38` `REALM_SYNERGIES` / `L50` `HARMONY_SYNERGY` / `L60` `BOARD_COLUMNS` / `L67` `STATUSES`(10種) / `L81` `GAMBIT_CONDITIONS`(8種) / `L92` `GAMBIT_ACTIONS`(7種) / `L103` `REBIRTH_NODES`(12種) / `L119` `ACHIEVEMENTS`(20種) / `L143` `MUTATORS`(6種) / `L152` `TABS`(7種) / `L162` `THEMES`(3種)
- **`src/data/characters.js`**（全217行）
  - `L8-L57`: 機工6体（クロノス、シグマ、ゼロス、カノン、アーク、ヴェガ）
  - `L58-L107`: 古儀6体（セレス、ルミナ、エルピス、ソラリス、ベリル、オーロラ）
  - `L108-L157`: 幽玄6体（カグラ、ミカヅキ、オボロ、ハクヤ、リュウガ、シオン）
  - `L158-L208`: 深淵6体（ヴァルキア、アストラ、レヴィア、イグニス、ノクス、ネビュラ）
- **`src/data/relics.js`**（全170行）
  - `L5` `RARITIES`(6段階) / `L15` `SLOTS`(3枠) / `L21` `SETS`(6セット) / `L30` `BASES`(18種) / `L53` `PREFIXES` / `L66` `SUB_POOL` / `L90` `rollRelic` / `L149` `getEffectiveStats`
- **`src/data/realms.js`**（全157行）
  - `L6` `ZONES`(4界域＋無限深層) / `L39` `getZoneForFloor` / `L47` `getMutatorForFloor` / `L55` `buildWave` / `L107` `CODEX_GUIDES`(8項目)

### エンジン層 (`src/engine/`)
- **`src/engine/state.js`**（全1066行）
  - `L13` `createDefaultGambits` / `L42` `createInitialState` / `L127` `sanitizeLoadedState`
  - `L271` `subscribe` / `L276` `emit` / `L286` `saveNow` / `L319` `init`
  - `L357` `getRebirthBonus` / `L366` `getAchievementBonusMult` / `L375` `getPartyEntries` / `L386` `computePartySynergies` / `L464` `getAdjacentLinkCount` / `L499` `computeCharStats`（独立乗算中枢） / `L600` `getTotalPartyPower`
  - `L613` `getLevelUpCost` / `L623` `levelUpChar` / `L647` `ascendCharWithShard` / `L660` `placeCharOnBoard` / `L685` `removeCharFromBoard` / `L696` `autoOptimalFormation`
  - `L730` `equipRelic` / `L754` `unequipRelic` / `L764` `enhanceRelic` / `L778` `toggleRelicLock` / `L788` `addRelicToInventory` / `L821` `dismantleRelicsUpTo` / `L847` `craftRelicFromSlots`
  - `L872` `performSummon` / `L925` `previewRebirthGain` / `L932` `executeRebirth` / `L949` `getRebirthNodeCost` / `L956` `upgradeRebirthNode` / `L971` `getAchProgress` / `L977` `claimAchievement` / `L997` `applyOfflineProgress`
- **`src/engine/battle.js`**（全735行）
  - `L20` `pushLog` / `L27` `pushFx` / `L36` `buildAlliesFromState` / `L97` `startWave` / `L168` `syncPartyChanges`
  - `L172` `applyStatus` / `L196` `evaluateGambit` / `L226` `pickEnemyTarget` / `L242` `dealDamage` / `L331` `executeAllyAction` / `L489` `executeEnemyAction`
  - `L523` `tickUnitStatuses` / `L544` `updateUnitStatusText` / `L566` `handleWaveVictory` / `L608` `handleWaveDefeat` / `L618` `step`
- **`src/engine/canvasRenderer.js`**（全459行）
  - `L14-L17`: 固定長オブジェクトプール（particles/projs/texts/waves）
  - `L20` `init` / `L26` `resize`（`dpr<=2`） / `L39` `spawnParticle` / `L58` `spawnProj` / `L71` `spawnText`（スマート衝突回避） / `L102` `spawnWave` / `L116` `ingestBattleFx`
  - `L142` `getThemePalette` / `L153` `drawPolygon` / `L165` `drawUnit`（動的スケール＆幾何学紋章ユニット） / `L254` `render`（上端21px専用ティッカー帯含む）

### UI層 (`src/ui/`)
- **`src/ui/svgEmblem.js`**（全184行）
  - `L6` `buildCharEmblem` / `L65` `buildRelicEmblem` / `L93` `buildRadarChart` / `L149` `buildRadialGauge` / `L166` `buildTitleCrest`
- **`src/ui/scrollbar.js`**（全149行）
  - `L10` `captureVisibleScroll` / `L19` `createScrollContainer`（外ガター極細＋ツマミ直接ドラッグ＆位置保持） / `L135` `getSavedTop` / `L139` `setSavedTop`
- **`src/ui/gestures.js`**（全174行）
  - `L10` `init` / `L15` `attachHorizontalSwipe`（window捕捉＋追従演出） / `L96` `makeDraggable`（7px起動ゴースト吸着）
- **`src/ui/upperViewport.js`**（全540行）
  - `L11` `init` / `L43` `buildPartyHudSkeleton` / `L69` `showToast` / `L89` `updateTelemetry` / `L116` `updatePartyHud`
  - `L163` `updateContextView`（`L197` 編成 / `L256` 育成 / `L309` 遺物 / `L382` 召喚 / `L437` 深層 / `L484` 図鑑）
- **`src/ui/lowerPanels.js`**（全1501行）
  - `L18` `init` / `L51` `resetTabStage`（複製防止＆位置捕捉） / `L57` `openSheet` / `L66` `closeSheet` / `L72` `enterGame` / `L88` `switchTab`
  - `L98` `renderQuickbar` / `L167` `cycleTheme` / `L182` `renderNav` / `L207` `renderActiveTab`
  - `L224` `renderBattleTab` / `L324` `refreshBattleLiveWidgets`
  - `L353` `renderFormationTab` / `L538` `renderGrowthTab` / `L686` `renderRelicTab` / `L935` `renderSummonTab` / `L1018` `renderDepthsTab` / `L1124` `renderCodexTab`
  - `L1268` `openGuideSheet` / `L1288` `openSettingsSheet` / `L1418` `openRebirthConfirmSheet` / `L1448` `openResetConfirmSheet` / `L1469` `openOfflineSummarySheet`
- **`src/ui/app.js`**（全200行）
  - `L15` `registerServiceWorker` / `L23` `wireTitleControls` / `L69` `loop`（60fps/30fps省電力＋10Hz DOM更新） / `L126` `boot`（状態購読0ms即時同期・visibilitychange省電力停止・iOS Audio解除）
