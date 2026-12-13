# Sloppers コード地図（CODE_MAP）

> 次回以降の機能追加・改修時に全ファイルを読み込まず該当箇所へ直接アクセスするための精密索引です。変更後は必ず行番号とファイル数を最新化してください。
> - **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> - **総ファイル数**: **66ファイル**（上限100以内：ルート3 + CSS 2 + JS 16 + アセット42 + ドキュメント3）

---

## 1. エントリ・PWA・スタイル（5ファイル）

| ファイル | 行数 | 主な責務・主要箇所 |
|---|---|---|
| `index.html` | 56 | Strict CSPメタ(`L6`)、SafeArea `black`設定(`L8`)、3行シェル構造 `#safe-top`/`#top-zone`/`#toast-box`/`#bottom-zone`/`#nav-bar`/`#safe-bottom`(`L19-L36`, フル画面シート廃止)、classic `defer` スクリプト読込(`L38-L53`) |
| `manifest.webmanifest` | 15 | PWAスタンドアロン設定、テーマ色、アイコン192/512定義 |
| `sw.js` | 136 | `CACHE_NAME` (`L3`, 現在 `sloppers-cache-v5`)、`PRECACHE_URLS` (`L6-L69`, 全62資産・`'./'`禁止)、`install` `cache:'reload'` (`L71-L83`)、`activate`旧キャッシュ削除(`L85-L95`)、`fetch` Network-Firstコア資産(`L101-L136`) |
| `css/base.css` | 202 | クォートなし内部OSサンセリフ `--font-ui`＆基準ウェイト600(`L14, L73`)、10種エリア適応テーマ `.theme-*`(`L32-L41`)、5重iOS防御(`L44-L60`)、`.safe-probe`(`L80`)、`.app-shell` `inset:0`実ビューポート完全密着(`L92-L118`, `@media standalone`基本規則の後)、`.app-main` 厳格50/50分離(`L141-L195`)、純ピクセル素材限定pixelated指定(`L197-L202`) |
| `css/ui.css` | 1246 | 精密嵌め込み金属プレート枠(`.px-box` / `.px-box-lg` / `.px-box.row-between` / `.stage-matte` / `.px-divider`)、ドット絵＆8ステ同一縦幅(`.unit-top-band`)、再タップページ切替バー(`.page-pill-bar`)、統一整形カード(`.info-item-card` / `.lore-card`)、アイコンのみ5通貨バー(`.cur-strip`)、固定幅中央寄せ列バッジ(`.col-rar` / `.col-elem` / `.col-kind`)、戦闘固定1行インスペクタ帯(`.battle-insp-bar`)＆60px固定ユニット枠＆アイコン専用レーン(`.status-icon-lane` / `.st-ico-btn`)、装備8ステ全表記＆N〜MR比較表(`.cmp-table`)、均等タブ＆34〜36px金属ボタン(`.px-btn` / `.seg-btn` / `.chip-btn`)、溝収容トグル(`.px-toggle-row`)、折りたたみ絞込パネル(`.filter-drawer`)、本物横並びカルーセル(`.carousel-viewport` / `.carousel-track` / `.carousel-slide`)、74px固定パーティ枠(`.party-slot-dock`)、召喚下引っ張りゲート(`.pull-gate-zone`)、図解ヘルプパーツ(`.help-diagram` / `.elem-cycle-row` / `.help-step-grid`)、5タブボトムナビ(`.nav-bar`) |

---

## 2. JavaScript モジュール（16ファイル・グローバル名前空間 `window.SL`）

### 基盤・セキュリティ・入出力・音声（4ファイル）
- **`js/security.js` (241行)** — `SL.Sec` / `SL.DOM` / `SL.Fmt`
  - `L4-L42`: プロトタイプ汚染再帰防御 `sanitizeObject()` ＆ 数値クランプ `clampInt()` / `clampNum()`
  - `L44-L116`: 純JS FIPS 180-2 準拠 `sha256()`
  - `L118-L180`: 安全DOMヘルパ `clear()` / `txt()` / `el()` / `icon()` / 溝収容機械式トグル `toggle()` / アイコン通貨スパン `curSpan()`（`innerHTML`ゼロ）
  - `L182-L220`: 日本語万進法インフレ耐性フォーマッタ `SL.Fmt.compact()`・`SL.Fmt.full()`・数値ロールアップ `SL.Fmt.rollUp()`
- **`js/storage.js` (196行)** — `SL.Storage`
  - `L4-L40`: SHA-256署名付きエンベロープ `signPayload()` / `packEnvelope()` / `unpackEnvelope()`
  - `L42-L105`: IndexedDB (`slp_vault_v1`) ＆ `localStorage` デュアルスロット（`file://`自動フォールバック）
  - `L108-L186`: `load()` / `save()` / `exportCode()` / `importCode()` / `wipe()`
- **`js/audio.js` (432行)** — `SL.Audio`
  - `L29-L89`: 音階表 `N` ＆ 5曲16bit FM/チップチューン定義 `TRACKS`
  - `L91-L171`: `ensureContext()`（`DynamicsCompressorNode` + 4.2kHzローパス + `audioSession='ambient'`）＆ `unlock()`
  - `L173-L422`: スケジューラ・BGM・効果音（同時6音上限・`awaken` / `awaken_burst` / `train_open` / `train_learn` 追加）
- **`js/input.js` (565行)** — `SL.Input`
  - `L10-L43`: `ensureProbe()` / `syncSafeVars()`（`window.screen.height`上書き完全削除、ソフトキーボード時のみ安全補正）
  - `L46-L109`: `installTouchGuards()`（5重iOS誤拡大防御）
  - `L111-L151`: **長押し覗き見** `bindPeek()`
  - `L153-L253`: **本物の多スライド横並びカルーセルスワイプ** `bindCarouselPager()`（隣スライド常時追従＋ラバーバンド端抵抗＋速度フリック＋スプリング着地）
  - `L255-L278`: **可変速長押し連続増減** `bindHoldRepeat()`
  - `L280-L337`: **可変速スクラブバー** `bindScrubBar()`
  - `L339-L378`: **なぞり一括選択** `bindDragSelect()`
  - `L380-L441`: **召喚用下引っ張りゲート開放** `bindPullAction()`（ゲージ＆離し判定付）
  - `L443-L545`: **点滅ゼロ極細ドラッグスクロールバー＋ライブインデックスピル** `enhanceScrollBox()`

### ゲームデータ（3ファイル）
- **`js/data_core.js` (286行)** — `SL.DataCore`
  - `L4-L62`: 7レア・6属性・7種族・7クラス・5系統4部位装備・8パラメータ
  - `L64-L138`: 10種状態異常 `STATUS_LIST`（`category` / `short` / `desc` / `gimmick` / `tip` 構造化解説）＆ 全16種 `BUFF_DEFS`（個別24×24アイコン座標＋`name`＋`desc`）
  - `L140-L214`: 23種シナジー `SYNERGIES` ＆ `evalSynergies()`
  - `L216-L285`: 厳格ソート関数 `sortHeroes()` / `sortEnemies()` / `sortEquipDefs()` ＆ 10種テーマ `THEMES`
- **`js/data_units.js` (525行)** — `SL.Units`
  - 全40味方キャラ `HEROES`・全40一般敵 `ENEMIES`（基礎8パラメータ付）・全20ボス `BOSSES`（144×144＆基礎8パラメータ付）・厳格ソート済配列
- **`js/data_world.js` (727行)** — `SL.World`
  - 全21装備セット＆248装備定義、**84種統合装備図鑑 `EQUIP_CODEX_LIST`**（`N..MR`全7レア比較用 `statsByRarity`・入手先付）、メイン6エリア×10、イベント6エリア×10、レイド6属性×10、WB3種、鍛錬場4軸27種×3、闘技場3候補、コンテンツ別交換所、段階解放ロジック

### 状態管理・AI・戦闘・描画（4ファイル）
- **`js/state.js` (717行)** — `SL.State`
  - 定数（装備上限1000・技Rk99）・初期状態（`autoProtectHigh: true`）・境界クランプ検証・戦力計算・編成記憶・装備着脱/保護/一括売却/自動保護付ドロップ・覚醒・鍛錬書・交換所購入・召喚（50回天井）
- **`js/ai.js` (96行)** — `SL.AI`
  - 味方・敵共通の賢いフルオート思考 `decideAction()`
- **`js/battle.js` (1236行)** — `SL.Battle`
  - `L13-L108`: **自動周回セッション累計トラッカー** `createRepeatSession()` / `accumulateSession()` / `buildRepeatSummary()`（2戦以上終了時に累計周回数・勝敗・累計通貨/装備/自動売却/成長/技RkUP/MVPを集計）
  - `L110-L265`: `makeCombatant()`・4人/8人/敵/ボス/闘技場配置・`spawnWave()`
  - `L330-L565`: 独立4層スクロール・万進法FCT・ダメージ計算（`trailDelay = 0.20s`）・BREAK・状態異常・回復
  - `L1055-L1235`: 行動順予測 `getTimeline()`・60fps更新ループ `tick()`・安全離脱 `abortToMenu()`
- **`js/renderer.js` (1312行)** — `SL.Renderer`
  - `L4-L135`: 論理幅384・**HiDPI解像度スケール `DPR(2..3)`**・クォートなしOSサンセリフ `drawUiText()`（ネイティブ高DPI滑らか描画）・動的論理高さ同期 `syncBattleCanvasHeight()`
  - `L137-L215`: 独立4層シームレス背景 `drawBackground()`・環境微粒子 `drawBiomeParticles()`
  - `L217-L405`: **滑らか3層ソフト楕円接地影**（`ctx.ellipse`）付 `drawUnitSpriteOn()`・24×24アイコン描画・ATB顔・暗色マット透過プレート
  - `L470-L635`: 頭上ぬるぬるHP＋白残像＋BREAKバー・戦場共存HUD `drawBattleOverlays()`（行動順7顔＋固定高23px行動バナー＋地面手前4/8体枠・3連正方形CTピップのみ）
  - `L637-L850`: `renderBattle()` / `renderPrep()` / `renderArenaSearch()` / `renderSummon()`
  - `L852-L1065`: **豪華覚醒演出** `renderAwaken()`（二重回転魔法陣＋星軌道収束＋衝撃波リング＋新☆嵌め込み＋技3ポーズ）＆ **新規鍛錬書習得演出** `renderTrain()`（古書＆魔導陣＋4色ルーン収束＋シアン光輪＋技3ポーズ）
  - `L1067-L1165`: 単戦＆周回まとめ対応 `renderResult()`・楕円ペデスタル展示台 `renderShowcase()`
  - `L1167-L1312`: 60fps/15fps自動スロットリング `loop()` ＆ カットシーン制御（`startAwakenAnim`, `startTrainAnim`, `skipCutsceneAnim`）

### UI画面群＆アプリ統合（5ファイル）
- **`js/ui_top.js` (986行)** — `SL.UITop`
  - `L7-L135`: 固定幅列バッジ `rarityBadge()` / `elemTag()` / `kindTag()`・同枠再タップ切替バー `buildPageBar()`・アイコンのみ5通貨バー `buildCurrencyStrip()`・全8パラメータ共通グリッド `buildAll8StatsGrid()`（上がらない箇所も `—` 表記）
  - `L144-L280`: 戦闘全面化 `renderBattle()`・**出撃3ページ切替全幅カード** `renderStage()`（概要／出現敵・WAVE／ドロップ・報酬）
  - `L282-L492`: **ドット絵＝8パラメータ同一縦幅＋下段全幅整形カード** `renderHeroDetail()`（アビリティ／技3種／装備・セット／独立紹介文）＆ `renderFoeDetail()`（敵・ボス8パラメータ＋BREAK＋アビ/技/紹介）
  - `L494-L600`: **編成用パーティー詳細新構造** `renderPartyDetail()`（発動シナジー／メンバー戦力／属性・構成バランス）
  - `L602-L725`: 所持装備8ステ全表記 `renderEquipCard()`・**84種統合装備図鑑＆N〜MR 7レア比較表** `renderEquipCodexCard()`（潜在枠非表示）
  - `L727-L905`: 状態異常構造化詳細 `renderStatusDetail()`・汎用情報カード `renderInfoCard()`・**進化ヘルプ図解ビュー** `renderHelpVisual()`（7カテゴリ×2ページ、属性三すくみ図＆BREAK3ステップ図付）
  - `L907-L985`: 単戦＆周回まとめ対応リザルト上画面 `renderResultTop()`
- **`js/ui_screens_a.js` (746行)** — `SL.ScreensA`
  - `L54-L275`: 統合「出撃」ハブ `renderQuest()`（スリム1行クイック帯・6モード・鍛錬場1行圧縮エリアバー・同ステージ再タップ3ページ切替）
  - `L277-L445`: 闘技場 `renderArenaContent()`（引っ張り再探索廃止・本物3スライドカルーセル・相手カード再タップ詳細切替）
  - `L447-L575`: 交換所 `renderExchange()`（固定幅レアバッジ・可変速スクラブバー・長押し加速・`MAX`）
  - `L577-L745`: 戦闘前出撃画面 `renderPrep()`（本物プリセットカルーセル・74px固定スロット・自動周回1行トグル・**自動売却の唯一配置**）
- **`js/ui_screens_b.js` (777行)** — `SL.ScreensB`
  - `L81-L108`: キャラ均等3分割サブタブ（`編成|装備|育成`、右ボタン撤去で位置ズレ0px）
  - `L110-L370`: 編成 `renderPartySub()`（`通常`/`WB`表記・74px固定高スロット＆本物カルーセル・下シナジー枠撤去＆上パーティー詳細連携・固定幅レア/属性＋同枠タップ詳細切替）
  - `L372-L645`: 装備 `renderEquipSub()`（2行固定ヘッダ＋折りたたみ `[絞込]` パネル・LR/MR自動保護・なぞり一括売却・アイコン通貨表示・同枠再タップ比較切替）
  - `L647-L775`: 育成 `renderGrowSub()`（豪華覚醒演出＆新規鍛錬演出連携・1行横並び演出閉じるバー）
- **`js/ui_screens_c.js` (986行)** — `SL.ScreensC`
  - `L60-L280`: 戦闘下画面 `renderBattleUI()` / `patchBattleUI()`（行動履歴＆撤退削除・`[味方状態|敵状態]`2タブ・1行固定30px詳細インスペクタ帯・60px固定ユニット枠＆アイコン＋残Tのみレーン・一時停止中のみ2段階確認「出撃一覧へ」）
  - `L282-L420`: リザルト `renderResult()`（通常リザルト＆2戦以上終了時の**周回まとめリザルト**タブ切替・アイコン通貨ロールアップ・左「もう一度挑む」＆右端「出撃一覧へ戻る」）
  - `L422-L635`: 召喚 `renderSummon()`（**下に引っ張ってゲート開放レバー**＋従来ボタン併用・固定幅バッジ・同枠再タップ詳細切替）
  - `L637-L810`: 図鑑 `renderCodex()`（完全50/50維持・ぶち抜き＆モーションチェック＆「詳細」タグ全廃・84種統合装備N〜MR比較・固定幅列揃え・同枠再タップ切替）
  - `L812-L985`: 設定＆進化ヘルプ `renderSettings()`（`[設定|ヘルプ]`2サブタブ・7カテゴリ完全図解ヘルプ・音量＆溝収容消音トグル・記録管理）
- **`js/app.js` (174行)** — `SL.App`
  - 統合5タブボトムナビ・戦闘中差分パッチ連携・一時停止時安全離脱 `leaveBattleToQuest()`・SW登録

---

## 3. アセット構成（42ファイル・すべて `assets/`）
- **ユニットアトラス（11ファイル・全シート iOS 4096px GPU制限準拠）**:
  - `atlas_h0.png`〜`atlas_h3.png`: 味方40体（10体/枚、48×48、4行: idle/walk/attack/ultimate）
  - `atlas_e0.png`〜`atlas_e1.png`: 一般敵40体（20体/枚、48×48、2行: idle/attack）
  - `atlas_b0.png`〜`atlas_b4.png`: ボス20体（4体/枚、144×144、9×8ブロック配置 2592×2304、idle 16f / attack 24f / ult 32f）
- **エフェクト・アイコン・完全シームレス4層視差背景（5ファイル）**:
  - `vfx_common.png` (384×576): 8F×12行
  - `vfx_ult_parts.png` (384×768): 8F×16行
  - `ui_icons.png` (**384×144**): 24×24立体ピクセルアイコン × (16列×6行 = 92種)
  - `bg_main.png` / `bg_special.png` (**各 384×2520**): 各6世界×420px（完全シームレス4層視差）
- **精密嵌め込み金属プレートUIパーツ（24ファイル・すべて `pxforge` 製・浮き/角欠けゼロ刷新済）**:
  - 標準24×24群(8): `ui_panel.png`, `ui_panel_gold.png`, `ui_btn.png`, `ui_btn_press.png`, `ui_btn_primary.png`, `ui_btn_danger.png`, `ui_tab.png`, `ui_tab_active.png`
  - 大枠・展示台・戦場透過群(4): `ui_panel_lg.png` (48×48), `ui_panel_gold_lg.png` (48×48), `ui_stage_matte.png` (48×48), `ui_hud_plate.png` (32×32α)
  - 大ボタン48×40群(5): `ui_btn_lg.png`, `ui_btn_lg_primary.png`, `ui_btn_lg_gold.png`, `ui_btn_lg_danger.png`, `ui_btn_lg_press.png`
  - 小ボタン・5ナビ選択群(3): `ui_btn_sm.png` (32×28), `ui_btn_sm_active.png` (32×28), `ui_nav_active.png` (36×36)
  - 非ボタン立体パーツ群(4): `ui_toggle_off.png` (44×24 溝収容), `ui_toggle_on.png` (44×24 溝収容), `ui_gauge_frame.png` (24×12), `ui_divider.png` (48×8)
- **PWAアイコン（2ファイル）**: `icon_192.png`, `icon_512.png`
