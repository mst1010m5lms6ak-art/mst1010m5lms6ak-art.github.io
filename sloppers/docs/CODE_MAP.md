# Sloppers コード地図（CODE_MAP）

> 次回以降の機能追加・改修時に全ファイルを読み込まず該当箇所へ直接アクセスするための精密索引です。変更後は必ず行番号とファイル数を最新化してください。
> - **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> - **総ファイル数**: **73ファイル**（上限100以内：ルート3 + CSS 2 + JS 17 + アセット48 + ドキュメント3）

---

## 1. エントリ・PWA・スタイル（5ファイル）

| ファイル | 行数 | 主な責務・主要箇所 |
|---|---|---|
| `index.html` | 56 | Strict CSPメタ(`L6`)、SafeArea `black`設定(`L8`)、3行シェル構造 `#safe-top`/`#top-zone`/`#toast-box`/`#bottom-zone`/`#nav-bar`/`#safe-bottom`(`L19-L36`)、classic `defer` スクリプト読込(`L38-L54`, `vfx_ult.js` 追加済) |
| `manifest.webmanifest` | 14 | PWAスタンドアロン設定、テーマ色、アイコン192/512定義 |
| `sw.js` | 142 | `CACHE_NAME` (`L3`, 現在 `sloppers-cache-v7`)、`PRECACHE_URLS` (`L6-L76`, 全69資産・`'./'`禁止)、`install` `cache:'reload'` (`L78-L90`)、`activate`旧キャッシュ削除(`L92-L102`)、`fetch` Network-Firstコア資産(`L108-L142`) |
| `css/base.css` | 202 | クォートなし内部OSサンセリフ `--font-ui`＆基準ウェイト600(`L14, L73`)、10種エリア適応テーマ `.theme-*`(`L32-L41`)、5重iOS防御(`L44-L60`)、`.safe-probe`(`L80`)、`.app-shell` `inset:0`実ビューポート完全密着(`L92-L119`, `@media standalone`基本規則の後)、`.app-main` 厳格50/50分離＆`.bottom-zone`/`.bottom-body` `position: relative`(`L142-L195`)、純ピクセル素材限定pixelated指定(`L198-L202`) |
| `css/ui.css` | 1725 | 精密嵌め込み金属プレート枠(`.px-box`/`.px-box-lg`/`.stage-matte`/`.px-divider`)、全ページ完全統一サイズの上部ドット絵＆8ステ帯(`.unit-top-band`)＆技カード専用コンパクト調整(`.top-card.is-skills-view`)、方向性ページ切替アニメ(`.page-anim-body`)・通貨パルス(`.cur-pill.is-pulse`)・6軸レーダーチャート枠(`.radar-split`/`.radar-box`)・装備比較差分バー(`.stat-delta-track`/`.stat-delta-fill`)、スライド・インジケータ帯(`.has-slide-pill`/`.slide-pill`)＆触覚スプリング押下、滑らかアコーディオン絞込(`.filter-drawer-wrap.is-open`/`.flt-badge`)、全面拡大召喚済一覧(`.summon-orbs-bar`/`.summon-revealed-grid`/`.summon-rev-chip.is-pop`)、磁力ドラッグ並べ替え(`.slot-card.is-drag-src`/`.is-drop-target`/`.drag-ghost-chip`)、スマート先頭復帰ピル(`.scroll-top-pill`)、左右スワイプ行(`.swipe-row-wrap`/`.swipe-row-bg`)、親指アンカー型ラジアルメニュー(`.radial-overlay`/`.radial-hub`/`.radial-node`)、5タブボトムナビ(`.nav-bar`) |

---

## 2. JavaScript モジュール（17ファイル・グローバル名前空間 `window.SL`）

### 基盤・セキュリティ・入出力・音声（4ファイル）
- **`js/security.js` (240行)** — `SL.Sec` / `SL.DOM` / `SL.Fmt`
  - `L4-L42`: プロトタイプ汚染再帰防御 `sanitizeObject()` ＆ 数値クランプ `clampInt()` / `clampNum()`
  - `L44-L116`: 純JS FIPS 180-2 準拠 `sha256()`
  - `L118-L180`: 安全DOMヘルパ `clear()` / `txt()` / `el()` / `icon()` / 溝収容機械式トグル `toggle()`（`toggle_on`/`toggle_off` SE連携）/ アイコン通貨スパン `curSpan()`（`innerHTML`ゼロ）
  - `L182-L240`: 日本語万進法インフレ耐性フォーマッタ `SL.Fmt.compact()`・`SL.Fmt.full()`・数値ロールアップ `SL.Fmt.rollUp()`
- **`js/storage.js` (195行)** — `SL.Storage`
  - `L4-L40`: SHA-256署名付きエンベロープ `signPayload()` / `packEnvelope()` / `unpackEnvelope()`
  - `L42-L105`: IndexedDB (`slp_vault_v1`) ＆ `localStorage` デュアルスロット（`file://`自動フォールバック）
  - `L108-L195`: `load()` / `save()` / `exportCode()` / `importCode()` / `wipe()`
- **`js/audio.js` (802行)** — `SL.Audio`
  - `L29-L36`: 拡張音階表 `N`
  - `L38-L268`: **全7曲64ステップ（A+B構成・主旋律/対旋律/FMベース/アルペジオ/ドラム）** `TRACKS`（`home`, `battle`, `boss`, `wb`, `arena`, `summon`, `victory`）
  - `L270-L366`: `ensureContext()`（`DynamicsCompressorNode` + 4.8kHzローパス + **軽量デュアルタップ・ステレオエコーバス** + `audioSession='ambient'`）＆ `unlock()`
  - `L368-L558`: **2オペレータFM合成** `scheduleFm()`・本格ドラム合成 `scheduleDrum()`・85ms低発熱先読みスケジューラ（0.22s先読み）・消音時自動サスペンド
  - `L560-L802`: **43種レイヤードSE群**（UI触覚SE・属性別攻撃SE・**技3系統別8種SE**・レア段階別召喚ファンファーレ・覚醒/鍛錬SE）＆復帰ハンドラ
- **`js/input.js` (915行)** — `SL.Input`（旧 `bindPeek` 完全廃止）
  - `L11-L43`: `ensureProbe()` / `syncSafeVars()`（`window.screen.height`上書き禁止）
  - `L45-L132`: `installTouchGuards()`（5重iOS誤拡大防御・タップ→スクロール硬直0ms）
  - `L134-L176`: **スライド・インジケータ帯（リサイズ自動追従）** `enhanceSlidingBar()` / `resyncAllSlidePills()`
  - `L178-L320`: **親指アンカー型ラジアルクイックメニュー** `openRadialMenu()` / `bindRadialMenu()` / `closeRadialMenu()`（`#bottom-zone`厳密収容・フリック即決定＆中央離しタップ両対応）
  - `L322-L384`: **装備行左右スワイプ・クイックアクション** `bindSwipeRow()`
  - `L386-L462`: **磁力ハイライト＆ゴースト追従ドラッグ並べ替え** `bindMagneticSwap()`
  - `L464-L569`: **本物横並びカルーセルスワイプ** `bindCarouselPager()`
  - `L571-L756`: 可変速長押し連続増減 `bindHoldRepeat()`・可変速スクラブバー `bindScrubBar()`・なぞり一括選択 `bindDragSelect()`・覚醒突破プルレバー `bindPullAction()`
  - `L758-L915`: **極細ドラッグスクロールバー＋ライブインデックスピル＋スマート「▲先頭」復帰ピル** `enhanceScrollBox()`

### ゲームデータ（3ファイル）
- **`js/data_core.js` (285行)** — `SL.DataCore`
  - `L4-L62`: 7レア・6属性・7種族・7クラス・5系統4部位装備・8パラメータ
  - `L64-L138`: 10種状態異常 `STATUS_LIST`（準メタ語彙整理済）＆ 全16種 `BUFF_DEFS`
  - `L140-L214`: 23種シナジー `SYNERGIES` ＆ `evalSynergies()`
  - `L216-L285`: 厳格ソート関数 `sortHeroes()` / `sortEnemies()` / `sortEquipDefs()` ＆ 10種テーマ `THEMES`
- **`js/data_units.js` (718行)** — `SL.Units`
  - 全60味方キャラ `HEROES`（`H01..H54`召喚＋`H55..H60`イベント交換限定バイク騎乗6体）・全60一般敵 `ENEMIES`・全30ボス `BOSSES`（144×144＆基礎8パラメータ付）・厳格ソート済配列
- **`js/data_world.js` (759行)** — `SL.World`
  - 全21装備セット＆248装備定義、84種統合装備図鑑 `EQUIP_CODEX_LIST`、メイン6エリア×10、イベント6エリア×10（各イベント交換所にバイクキャラ `H55..H60` 配置）、レイド6属性×10、WB3種、鍛錬場4軸27種×3（統合横リスト用 `TRAIN_FLAT_GROUPS` 付）、闘技場3候補、コンテンツ別交換所 `getExchangeShop()` (`L541`)、成長対象判定 `isGrowthStage()` (`L728`)、段階解放ロジック

### 状態管理・AI・戦闘・固有技3VFX・描画（5ファイル）
- **`js/state.js` (734行)** — `SL.State`
  - 定数（装備上限1000・技Rk99）・初期状態・境界クランプ検証・戦力計算・成長余地 `calcGrowthPotential()`・編成記憶・装備着脱/保護/一括売却・覚醒・鍛錬書・交換所購入・召喚（50回天井・`exchangeOnly`除外）
- **`js/ai.js` (95行)** — `SL.AI`
  - 味方・敵共通の賢いフルオート思考 `decideAction()`
- **`js/battle.js` (1377行)** — `SL.Battle`
  - `L14-L88`: 自動周回セッション累計トラッカー `createRepeatSession()` / `accumulateSession()` / `buildRepeatSummary()`
  - `L90-L360`: `makeCombatant()`・4/8体配置・`spawnWave()`・ウェーブ単位Yソートキャッシュ `rebuildWaveCaches()`・**精密見た目座標算出 `unitAnchor()`（`±9px`踏み込み＆ボス中心高`y-61`/発射`y-74`統一）**・**全90体固有技3発火＆全体4体常時包含ロック `spawnUniqueUlt()`**
  - `L362-L670`: ターゲット密着FCT `spawnFct()`・ダメージ計算・BREAK破砕・回復・`beginAction()`（技3系統別SE発火）
  - `L672-L1060`: 攻撃ヒット処理 `fireHit()`（全90体固有技3 `unique_ult`＋全座標統一）・勝利時処理 `finishBattle()`（勝利BGM `victory` 遷移・WB専用BGM `wb` 対応）
  - `L1062-L1377`: キャッシュ付行動順予測 `getTimeline()`・ゼロアロケーション60fps更新ループ `tick()`・一時停止時描画制御 `togglePause()`・安全離脱 `abortToMenu()`
- **`js/vfx_ult.js` (2448行)** — `SL.UltVfx` **[NEW]**
  - `L1-L148`: 固定4体陣形ゾーン定義 `FOE_ZONE` / `ALLY_ZONE`（`rx=78, ry=52, footY=274`）＆軽量幾何プリミティブ群
  - `L150-L2400`: **味方60体（`H01`..`H60`）＋ボス30体（`B01`..`B30`）＝全90体の流用ゼロ完全固有技3レンダラ群**（範囲全体は生存数によらず常に4体陣形全体を包含）
  - `L2402-L2448`: ユニット別技3 SE系統マッピング `AUDIO_MAP` ＆ 統一描画エントリ `draw()`
- **`js/renderer.js` (2160行)** — `SL.Renderer`
  - `L4-L235`: 論理幅384・HiDPI `DPR(2..3)`・全17ユニットアトラス読込・**発熱抑制コア（`bgCache` 静的4層背景Offscreen合成キャッシュ・`cachedBattleH` リフロー排除・`lastFont` キャッシュ・停止/休止時 `rAF` 完全停止＆待機11.6fps間欠タイマー）**
  - `L237-L445`: 独立4層シームレス背景・環境微粒子・3層ソフト楕円接地影付 `drawUnitSpriteOn()`・アイコン・ATB顔・暗色マットプレート
  - `L447-L940`: `unique_ult`（`SL.UltVfx.draw` 委譲）＆ `ult_cast`（足元・ボス完全整列）＆多層VFX `drawVfx()`・高視認アーケードFCT `drawDamageFct()`
  - `L942-L1320`: 頭上HP/白残像/BREAKバー・8顔均等ATB＆戦場HUD `drawBattleOverlays()`（`'一時停止中'`準メタ除去済）・`renderBattle()`（キャッシュ `b.sortedUnits` 使用＆精密ターゲット誘導線）・`renderPrep()`
  - `L1322-L1940`: 闘技場探索演出 `renderArenaSearch()`・星門召喚演出 `renderSummon()`（MR/LR・UR/SSR・SR/R・N 4段階SE）・覚醒演出 `renderAwaken()`・鍛錬演出 `renderTrain()`・頭上全成長リザルト `renderResult()`
  - `L1942-L2160`: ペデスタル展示台 `renderShowcase()`・イベント駆動ループ `loop()` / `scheduleNext()` / `requestFrame()`

### UI画面群＆アプリ統合（5ファイル）
- **`js/ui_top.js` (1147行)** — `SL.UITop`
  - `L7-L235`: 固定幅列バッジ・ページ切替バー `buildPageBar()`（`'同枠タップで切替'`完全削除）・**6軸モーフィングレーダーチャート `mountRadarChart()`**・通貨ロールアップ付30px統一5通貨バー `buildCurrencyStrip()`・**装備比較アニメ差分バー付8パラメータグリッド `buildAll8StatsGrid()`**
  - `L237-L680`: 戦闘全面化 `renderBattle()`・出撃3ページ切替 `renderStage()`・**全ページ同一枠サイズ（ドット絵96px＋8ステ統一＆`'技'`改称＆プロフィール6軸レーダー付）** `renderHeroDetail()` / `renderFoeDetail()`
  - `L682-L815`: パーティー詳細 `renderPartyDetail()`（Page 3 にチーム6軸レーダーチャート搭載）
  - `L817-L1147`: 所持装備カード・84種統合装備図鑑・状態異常詳細・進化ヘルプ図解 `renderHelpVisual()`（準メタ除去＆新操作ガイド反映）・リザルト上画面 `renderResultTop()`
- **`js/ui_screens_a.js` (827行)** — `SL.ScreensA`
  - `L60-L265`: 統合「出撃」ハブ `renderQuest()`（スライド・インジケータ帯・ステージ行親指ラジアルメニュー・鍛錬場27種横統合）
  - `L267-L470`: 闘技場 `renderArenaContent()`（**選択中候補タブ再タップ＆相手カード見出し/余白タップによるステージ概要3ページ切替対応**・スライド帯・相手メンバー親指ラジアルメニュー・準メタ除去）
  - `L472-L640`: 交換所 `renderExchange()`
  - `L642-L827`: 戦闘前出撃画面 `renderPrep()`（編成見出しタップでステージ概要3ページ切替・メンバー親指ラジアル・自動売却スライド帯）
- **`js/ui_screens_b.js` (884行)** — `SL.ScreensB`
  - `L84-L116`: キャラ均等3分割サブタブ（スライド・インジケータ帯付）
  - `L118-L390`: 編成 `renderPartySub()`（74px固定高スロット・**磁力ハイライト＋ゴースト追従ドラッグ並べ替え**・キャラ行親指ラジアルメニュー）
  - `L392-L735`: 横スクロール所持キャラ帯・装備 `renderEquipSub()`（**滑らかアコーディオン絞込＆件数バッジ・左右スワイプ保護/即装着・親指ラジアルメニュー**・なぞり一括売却）
  - `L737-L884`: 育成 `renderGrowSub()`（覚醒突破プルレバー・準メタ語彙除去済）
- **`js/ui_screens_c.js` (1029行)** — `SL.ScreensC`
  - `L56-L325`: 戦闘下画面 `renderStatusPopover()` / `renderBattleUI()` / `patchBattleUI()`（スライド帯・準メタ除去済）
  - `L327-L470`: リザルト下画面 `renderResult()`（スライド帯・準メタ除去済）
  - `L472-L705`: 召喚 `renderSummon()`（**「召喚結晶 共鳴中～」注目枠を削除し「召喚済一覧」を全面拡大**・星門召喚タイトル＆準メタ整理・スライド帯）
  - `L707-L1029`: 図鑑 `renderCodex()`・設定＆進化ヘルプ `renderSettings()`（スライド帯・操作ガイド刷新）
- **`js/app.js` (175行)** — `SL.App`
  - 統合5タブボトムナビ（スライド・インジケータ帯＆画面遷移時ラジアル自動クローズ）・戦闘中差分パッチ連携・SW登録

---

## 3. アセット構成（48ファイル・すべて `assets/`）
- **ユニットアトラス（17ファイル・全シート iOS 4096px GPU制限準拠・150体完全反映）**:
  - `atlas_h0.png`〜`atlas_h5.png`（6枚）: 味方60体（10体/枚、1536×1920、48×48、4行: idle/walk/attack/ultimate、`H55..H60`はバイク騎乗）
  - `atlas_e0.png`〜`atlas_e2.png`（3枚）: 一般敵60体（20体/枚、1152×1920、48×48、2行: idle/attack）
  - `atlas_b0.png`〜`atlas_b7.png`（8枚）: ボス30体（4体/枚、9×8ブロック配置 2592×2304・最終枚2592×1152、144×144、idle 16f / attack 24f / ult 32f）
- **エフェクト・アイコン・完全シームレス4層視差背景（5ファイル）**:
  - `vfx_common.png` (384×576): 8F×12行（技1〜2・状態/BREAK共通ピクセルVFX）
  - `vfx_ult_parts.png` (384×768): 8F×16行（汎用演出部品・全90体の固有技3は `js/vfx_ult.js` へ全面移行済）
  - `ui_icons.png` (**384×144**): 24×24立体ピクセルアイコン × (16列×6行 = 92種)
  - `bg_main.png` / `bg_special.png` (**各 384×2520**): 各6世界×420px（完全シームレス4層視差）
- **精密嵌め込み金属プレートUIパーツ（24ファイル・すべて `pxforge` 製・浮き/角欠けゼロ刷新済）**:
  - 標準24×24群(8): `ui_panel.png`, `ui_panel_gold.png`, `ui_btn.png`, `ui_btn_press.png`, `ui_btn_primary.png`, `ui_btn_danger.png`, `ui_tab.png`, `ui_tab_active.png`
  - 大枠・展示台・戦場透過群(4): `ui_panel_lg.png` (48×48), `ui_panel_gold_lg.png` (48×48), `ui_stage_matte.png` (48×48), `ui_hud_plate.png` (32×32α)
  - 大ボタン48×40群(5): `ui_btn_lg.png`, `ui_btn_lg_primary.png`, `ui_btn_lg_gold.png`, `ui_btn_lg_danger.png`, `ui_btn_lg_press.png`
  - 小ボタン・5ナビ選択群(3): `ui_btn_sm.png` (32×28), `ui_btn_sm_active.png` (32×28), `ui_nav_active.png` (36×36)
  - 非ボタン立体パーツ群(4): `ui_toggle_off.png` (44×24 溝収容), `ui_toggle_on.png` (44×24 溝収容), `ui_gauge_frame.png` (24×12), `ui_divider.png` (48×8)
- **PWAアイコン（2ファイル）**: `icon_192.png`, `icon_512.png`
