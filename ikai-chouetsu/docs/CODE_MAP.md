# 「異界超越」コード地図（CODE_MAP）

どのファイルの何行目に何が実装されているかを一目で把握するための索引です。改修時はファイル全体を闇雲に読まず、本書から対象ファイルと該当行範囲だけをピンポイントで参照し、**変更後に必ず本書の行番号・項目を更新してください**。

プロジェクトルート：`c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\`

---

## 1. エントリー・PWA・キャッシュ
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `index.html` | 239 | L1–L21 | メタ設定（`viewport-fit=cover`、厳格CSP、iOS PWAタグ、`<title>異界超越</title>`、CSS読込） |
| `index.html` | 239 | L23–L29 | `#device-stage` / `#app-shell` / `#safe-top` / `#game-viewport` |
| `index.html` | 239 | L31–L50 | `#upper-stage` 内タイトル上半分ビジュアル（`.title-logo`） |
| `index.html` | 239 | L52–L110 | `#battle-upper`（上端HUD、共鳴＆行動順タイムライン、戦場＋VFX Canvas＋奥義バナー、戦況ティッカー） |
| `index.html` | 239 | L113–L143 | `#lower-deck`（中央境界6ドット `#horizon-dots`、タイトル下半分操作ボタン） |
| `index.html` | 239 | L146–L204 | `#play-lower`（クイック戦術バー5ボタン、横スワイプ領域、最下部6タブナビ＋未受取ドット） |
| `index.html` | 239 | L207–L238 | 下半分ボトムシート `#bottom-sheet-backdrop`、トースト、`#safe-bottom`、`#drag-ghost`、`main.js` 読込 |
| `manifest.json` | 27 | L1–L27 | PWAマニフェスト（`standalone`、`portrait`、アイコン192/512） |
| `sw.js` | 81 | L1–L81 | オフライン完全キャッシュService Worker（`CACHE_NAME='ikai-chouetsu-v1.0.1'`、同一オリジン限定） |

---

## 2. スタイルシート（CSS）
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `css/reset-safearea.css` | 217 | L1–L70 | `@font-face`（`DotGothic16`）、`:root` SafeArea変数・4位相＆レアリティカラー変数 |
| `css/reset-safearea.css` | 217 | L72–L159 | リセット、`html/body` 固定、`#device-stage` / `#app-shell`（サブピクセル超過防止） |
| `css/reset-safearea.css` | 217 | L161–L217 | `.safe-zone-top/bottom`、`.game-viewport` 上下50:50＆SafeArea境界線（余白ゼロ） |
| `css/layout.css` | 343 | L1–L25 | `.upper-stage`（`pointer-events: none`）、`.lower-deck` |
| `css/layout.css` | 343 | L27–L90 | `.horizon-divider`（面取りクレスト・左右シェブロン・6ページドット） |
| `css/layout.css` | 343 | L92–L143 | `.play-lower` / `.deck-swipe-area` / スワイプ遷移＆強化フラッシュアニメ |
| `css/layout.css` | 343 | L145–L209 | `.scroll-host` / `.scroll-inner`（右12pxガター） / `.custom-scrollbar`（極細4pxサム） |
| `css/layout.css` | 343 | L211–L343 | 下半分ボトムシート＆38pxハンドルバー、トースト（`.over-sheet` 位置調整含む） |
| `css/stage.css` | 586 | L1–L37 | 層別環境背景テーマ（`.theme-layer-1`〜`.theme-layer-5`） |
| `css/stage.css` | 586 | L38–L119 | タイトル上半分回転クレスト・ロゴスタイル |
| `css/stage.css` | 586 | L121–L272 | 上端HUD、資源チップ、共鳴バッジ、菱形行動順タイムラインバー（`.turn-order-bar` / `.to-node`） |
| `css/stage.css` | 586 | L274–L505 | 戦場グリッド、4位相別幾何学モノリスフレーム、ボス専用枠、リアルタイム状態バッジ、ゲージ、パルス波形、フローティング数値 |
| `css/stage.css` | 586 | L507–L586 | 奥義カットイン＆ボス警告バナー（`.stage-banner` / `.banner-hazard`）、戦況ティッカー |
| `css/deck.css` | 451 | L1–L62 | タイトル下半分カード・ボタン（高さ40px+） |
| `css/deck.css` | 451 | L64–L144 | クイック戦術バー（`.qbtn`）、最下部6タブバー＆未受取ドット |
| `css/deck.css` | 451 | L146–L235 | パネル共通、2段ツールバー、`.mini-btn`、戦術タブカード＆強化ボタングリッド |
| `css/deck.css` | 451 | L237–L328 | 編成4陣形スロット（`.form-slot`）、リストカード、ドラッググリップ（`.drag-grip`） |
| `css/deck.css` | 451 | L330–L451 | 遺物・刻印ドロップチップ＆3回路スロット、探索カード、ドラッグゴースト、シート汎用ブロック |

---

## 3. コア基盤・セキュリティ・アイコン（`js/`）
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `js/main.js` | 295 | L17–L83 | `App` 初期化（Store/Vfx/Battle/StageView/SheetView/DeckView/GestureManager生成） |
| `js/main.js` | 295 | L84–L167 | `_bindEvents()`（タイトル・クイックバー・横スワイプ・Store購読[ドラッグ中再描画抑止]・`visibilitychange`省電力停止） |
| `js/main.js` | 295 | L168–L234 | `_updateTitleInfo()`、`enterGame()`、`_syncQuickBar()`（共鳴表記・未受取ドット同期） |
| `js/main.js` | 295 | L235–L295 | 60fps `_startLoop()` / `_stopLoop()`、`showToast()`、SW登録、ローカル限定 `?simSafe` 読込 |
| `js/security.js` | 267 | L27–L112 | 純JS `sha256Bytes` / `hmacSha256Hex` / 定数時間比較 `constantTimeEqual` |
| `js/security.js` | 267 | L114–L171 | `sanitizeObject`（Prototype Pollution防御）、`safeJsonParse`、`clampNum`、`StorageAdapter` |
| `js/security.js` | 267 | L188–L267 | `saveSecureData` / `loadSecureData` / `exportTransferCode` / `importTransferCode` / `computeSafeOfflineSeconds`（時刻改ざん検知） |
| `js/format.js` | 91 | L8–L91 | `formatNum`（枠溢れ防止単位省略）、`formatPct`、`formatDuration`、`clearNode`、安全DOM生成 `el()`、`seededRandom`、`getLocalDaySeed` |
| `js/icons.js` | 105 | L1–L105 | 統一16×16幾何学SVG定義 `ICON_SHAPES`＆`createIcon()`（`createElementNS` のみ・`innerHTML`ゼロ） |

---

## 4. ゲームデータ層（`js/data/`）
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `js/data/aspects.js` | 187 | L7–L42 | `ASPECTS`（4位相カラー・アイコン・説明）、`ASPECT_LIST` |
| `js/data/aspects.js` | 187 | L44–L187 | `SYNERGIES`（全13種・`cond`発動条件明記）、`evaluateSynergies()` |
| `js/data/units.js` | 219 | L8–L21 | `STANCES`（方針4種）、`AI_MODES`（個別AI4種） |
| `js/data/units.js` | 219 | L22–L219 | `UNIT_DEFS`（全12名カタカナキャラ：初期8名＋契約4名）、`UNIT_MAP` |
| `js/data/enemies.js` | 138 | L9–L70 | `REALM_DEFS`（固有5層定義） |
| `js/data/enemies.js` | 138 | L72–L104 | `ENEMY_DEFS`（全24種：層・ステータス・技・奥義・特徴）、`ENEMY_LIST` |
| `js/data/enemies.js` | 138 | L106–L138 | `DAILY_MUTATORS`、`getTodayMutator()`、`getRealmInfo()`（第6層以降無限深淵回廊生成） |
| `js/data/relics.js` | 113 | L8–L46 | `RELIC_SLOTS`（3部位）、`RELIC_RARITIES`（5レア）、`RELIC_SETS`（4組）、ベース名＆サブ特性プール |
| `js/data/relics.js` | 113 | L48–L113 | `generateRelic()`、`getRelicMainValue()`、`getRelicUpgradeCost()`、`getRelicDustValue()`、`getRelicSlotName()`、`getRelicSet()` |
| `js/data/circuits.js` | 39 | L8–L39 | `CIRCUIT_DEFS`（戦術回路チップ全24種）、`CIRCUIT_MAP` |
| `js/data/guide-meta.js` | 86 | L7–L48 | `STAR_MAP_NODES`（星図盤12ノード）、`ACHIEVEMENTS`（実績24項目） |
| `js/data/guide-meta.js` | 86 | L50–L86 | `GUIDE_SECTIONS`（自然な世界観の操作・共鳴・昇華ガイド辞典） |

---

## 5. ゲームエンジン層（`js/engine/`）
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `js/engine/state.js` | 897 | L29–L113 | `createInitialState()`（初期8名・初期遺物8個・初期回路10種・初期資源） |
| `js/engine/state.js` | 897 | L115–L279 | `GameStore` 購読・ディスク読込・`_hydrateAndValidate()`・署名保存 |
| `js/engine/state.js` | 897 | L281–L472 | `getStarBonuses()`、`getActiveSynergyInfo()`、`computeUnitStats()`（全補正合算） |
| `js/engine/state.js` | 897 | L474–L563 | キャラLv強化・星ランク限界突破・契約解放・AI変更・陣形編成 `assignPartySlot()` |
| `js/engine/state.js` | 897 | L565–L730 | 遺物装着/解除/保護/強化/分解/一括分解/精製、回路装着/生成 |
| `js/engine/state.js` | 897 | L732–L897 | 層選択・位相昇華・星図盤・プリセット3枠・実績個別/一括受取・放置報酬・引継ぎ・初期化 |
| `js/engine/battle.js` | 905 | L16–L155 | `LIVE_STATES`（12種のリアルタイム状態定義）、`initWave()`（ボス警告発火含む）、`getTurnOrder()` |
| `js/engine/battle.js` | 905 | L156–L345 | 味方構築・同期、`triggerOverdriveNow()`、メインティック `step()`、標的AI選択 |
| `js/engine/battle.js` | 905 | L347–L675 | `_executeAllyTurn()`、`_executeAllyUltimate()`（全12名固有奥義＆カットイン）、`_strike()`（共鳴＆回路計算） |
| `js/engine/battle.js` | 905 | L677–L905 | 敵行動・被弾＆反撃＆障壁吸収・撃破報酬＆遺物ドロップ・ウェーブ進行/自動リトライ |
| `js/engine/vfx-canvas.js` | 179 | L13–L179 | 省電力2D Canvas VFX（DPR上限2・粒子上限42・無演出時スキップ） |

---

## 6. UIビュー＆インタラクション層（`js/ui/`）
| ファイル | 総行数 | 行範囲 | 内容 |
|---|---:|---|---|
| `js/ui/stage-view.js` | 289 | L17–L137 | `StageView` 初期化・モノリスDOM生成（位相アイコン＆フレーム） |
| `js/ui/stage-view.js` | 289 | L139–L247 | `syncHudMeta()`（層テーマ切替含む）、`syncTurnOrder()`（菱形ノード）、`syncUnits()`（ゲージ＆状態差分更新） |
| `js/ui/stage-view.js` | 289 | L248–L289 | `setTicker()`、`showBanner()`（奥義・ボス警告）、`spawnFloat()`（中央レーン分散） |
| `js/ui/deck-view.js` | 1068 | L25–L181 | `DeckView` 6タブ切替、中央6ドット連動、スクロール記憶＆復元、フラッシュ演出 |
| `js/ui/deck-view.js` | 1068 | L183–L324 | `_renderTactics()`（法則変異・プリセット・主力4名強化・発動中共鳴） |
| `js/ui/deck-view.js` | 1068 | L326–L467 | `_renderParty()`（前衛/後衛4ドロップ枠・全12名一覧＆攻守速比較・D&D登録） |
| `js/ui/deck-view.js` | 1068 | L469–L626 | `_renderRelics()`（4キャラドロップ先・2段ツールバー・遺物一覧＆D&D登録） |
| `js/ui/deck-view.js` | 1068 | L628–L770 | `_renderCircuits()`（4キャラ切替・3回路ドロップ枠・24チップ一覧＆D&D登録） |
| `js/ui/deck-view.js` | 1068 | L772–L883 | `_renderExplore()`（境界領域選択・位相昇華・星図盤12ノード） |
| `js/ui/deck-view.js` | 1068 | L885–L1068 | `_renderArchive()`（実績＆一括受取・共鳴表・敵図鑑・戦績）、`_handleDrop()` |
| `js/ui/sheet-view.js` | 501 | L22–L65 | `SheetView` 下半分ボトムシート開閉＆下スワイプ連携 |
| `js/ui/sheet-view.js` | 501 | L66–L245 | `openUnitDetail()`（詳細・限界突破・AI切替）、`openRelicDetail()`（強化・保護・分解） |
| `js/ui/sheet-view.js` | 501 | L246–L501 | `openGuideAndMenu()`（辞典・記録コード出力復元・設定・初期化確認）、プリセット管理、昇華確認、放置報酬 |
| `js/ui/gestures.js` | 258 | L11–L79 | `GestureManager`、クリック誤爆抑止、`bindHorizontalSwipe()`（下半分全域対応） |
| `js/ui/gestures.js` | 258 | L81–L128 | `bindSheetSwipeClose()`（window追跡＋リアルタイム指追従閉じ） |
| `js/ui/gestures.js` | 258 | L130–L258 | `makeDraggable()`（グリップ即4px開始＆親バブリング防止）、`_findDropZone()`（±10px吸着）、グローバル追跡 |
| `js/ui/scrollbar.js` | 122 | L12–L122 | `bindCustomScrollbar()`（極細4px・枠非重複・Pointerドラッグスライド＆同期）、`refreshAllScrollbars()` |

---

## 7. ローカル資産（`assets/`）
- `assets/fonts/DotGothic16-Regular.ttf`：ローカル同梱ドットフォント
- `assets/fonts/OFL.txt`：SIL Open Font License 1.1 ライセンス文書
- `assets/icons/apple-touch-icon.png`（180×180）、`icon-192.png`、`icon-512.png`：幾何学PWAアイコン
