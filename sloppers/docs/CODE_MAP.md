# Sloppers コード地図（CODE_MAP）

> 次回以降の機能追加・改修時に全ファイルを読み込まず該当箇所へ直接アクセスするための精密索引です。変更後は必ず行番号とファイル数を最新化してください。
> - **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> - **総ファイル数**: **72ファイル**（上限100以内：ルート3 + CSS 2 + JS 16 + アセット48 + ドキュメント3）

---

## 1. エントリ・PWA・スタイル（5ファイル）

| ファイル | 行数 | 主な責務・主要箇所 |
|---|---|---|
| `index.html` | 56 | Strict CSPメタ(`L6`)、SafeArea `black`設定(`L8`)、3行シェル構造 `#safe-top`/`#top-zone`/`#toast-box`/`#bottom-zone`/`#nav-bar`/`#safe-bottom`(`L19-L36`, フル画面シート廃止)、classic `defer` スクリプト読込(`L38-L53`) |
| `manifest.webmanifest` | 15 | PWAスタンドアロン設定、テーマ色、アイコン192/512定義 |
| `sw.js` | 142 | `CACHE_NAME` (`L3`, 現在 `sloppers-cache-v6`)、`PRECACHE_URLS` (`L6-L75`, 全69資産・`'./'`禁止)、`install` `cache:'reload'` (`L77-L89`)、`activate`旧キャッシュ削除(`L91-L101`)、`fetch` Network-Firstコア資産(`L107-L142`) |
| `css/base.css` | 203 | クォートなし内部OSサンセリフ `--font-ui`＆基準ウェイト600(`L14, L73`)、10種エリア適応テーマ `.theme-*`(`L32-L41`)、5重iOS防御(`L44-L60`)、`.safe-probe`(`L80`)、`.app-shell` `inset:0`実ビューポート完全密着(`L92-L119`, `@media standalone`基本規則の後)、`.app-main` 厳格50/50分離＆`.bottom-body` `position: relative`(`L142-L196`)、純ピクセル素材限定pixelated指定(`L198-L203`) |
| `css/ui.css` | 1456 | 精密嵌め込み金属プレート枠(`.px-box` / `.px-box-lg` / `.stage-matte` / `.px-divider`)、ドット絵＆8ステ同一縦幅(`.unit-top-band`)＆技一覧コンパクト調整(`.top-card.is-skills-view`)、厳密30px統一ヘッダ(`.top-title-row` / `.cur-strip` で0pxズレ)、再タップページ切替バー(`.page-pill-bar`)、統一整形カード(`.info-item-card` / `.lore-card`)、固定幅中央寄せ列バッジ(`.col-rar` / `.col-elem` / `.col-kind`)、スクロールなし4体/WB8体戦闘グリッド(`.battle-unit-grid`)＆一時停止専用ミニ詳細枠(`.battle-mini-popover`)、装備8ステ全表記＆N〜MR比較表(`.cmp-table`)、横スクロールキャラ帯(`.hero-hscroll`)＆鍛錬場軸区切り(`.train-axis-sep`)、召喚演出コンソール(`.summon-orbs-bar` / `.summon-console-body` / `.summon-revealed-grid`)、フレックス闘技場カルーセル(`.carousel-viewport.is-flex` / `.arena-card`)、74px固定パーティ枠(`.party-slot-dock`)、覚醒突破プルレバー(`.pull-gate-zone`)、リザルト技Rkグリッド(`.result-rk-grid`)、図解ヘルプパーツ、5タブボトムナビ(`.nav-bar`) |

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
- **`js/input.js` (585行)** — `SL.Input`
  - `L11-L43`: `ensureProbe()` / `syncSafeVars()`（`window.screen.height`上書き完全削除、ソフトキーボード時のみ安全補正）
  - `L52-L133`: `installTouchGuards()`（5重iOS誤拡大防御・単指`touchstart`の`preventDefault()`撤去によりタップ→スクロール硬直0ms化、静止2連タップのみ`touchend`で抑止＆補償）
  - `L135-L174`: **長押し覗き見** `bindPeek()`（8px移動で即解除）
  - `L176-L281`: **本物の多スライド横並びカルーセルスワイプ** `bindCarouselPager()`
  - `L283-L307`: **可変速長押し連続増減** `bindHoldRepeat()`
  - `L309-L367`: **可変速スクラブバー** `bindScrubBar()`
  - `L369-L405`: **なぞり一括選択** `bindDragSelect()`
  - `L407-L468`: **覚醒突破プルレバー** `bindPullAction()`（召喚から育成・覚醒限界突破へ移設転用）
  - `L470-L566`: **点滅ゼロ極細ドラッグスクロールバー＋ライブインデックスピル** `enhanceScrollBox()`

### ゲームデータ（3ファイル）
- **`js/data_core.js` (286行)** — `SL.DataCore`
  - `L4-L62`: 7レア・6属性・7種族・7クラス・5系統4部位装備・8パラメータ
  - `L64-L138`: 10種状態異常 `STATUS_LIST`（`category` / `short` / `desc` / `gimmick` / `tip` 構造化解説）＆ 全16種 `BUFF_DEFS`（個別24×24アイコン座標＋`name`＋`desc`）
  - `L140-L214`: 23種シナジー `SYNERGIES` ＆ `evalSynergies()`
  - `L216-L285`: 厳格ソート関数 `sortHeroes()` / `sortEnemies()` / `sortEquipDefs()` ＆ 10種テーマ `THEMES`
- **`js/data_units.js` (719行)** — `SL.Units`
  - 全60味方キャラ `HEROES`（`H01..H54`召喚＋`H55..H60`イベント交換限定バイク騎乗6体）・全60一般敵 `ENEMIES`・全30ボス `BOSSES`（144×144＆基礎8パラメータ付）・厳格ソート済配列
- **`js/data_world.js` (760行)** — `SL.World`
  - 全21装備セット＆248装備定義、**84種統合装備図鑑 `EQUIP_CODEX_LIST`**、メイン6エリア×10、イベント6エリア×10（各イベント交換所にバイクキャラ `H55..H60` 配置）、レイド6属性×10、WB3種、鍛錬場4軸27種×3（統合横リスト用 `TRAIN_FLAT_GROUPS` 付）、闘技場3候補、コンテンツ別交換所 `getExchangeShop()` (`L541`)、成長対象判定 `isGrowthStage()` (`L728`, メイン/イベントのみ `true`)、段階解放ロジック

### 状態管理・AI・戦闘・描画（4ファイル）
- **`js/state.js` (735行)** — `SL.State`
  - 定数（装備上限1000・技Rk99）・初期状態・境界クランプ検証・戦力計算・成長余地 `calcGrowthPotential()`（非成長モードは `-` 返却）・編成記憶・装備着脱/保護/一括売却・覚醒・鍛錬書・交換所購入（`kind:'hero'`限定キャラ加入＆重複欠片変換対応）・召喚（50回天井・`exchangeOnly`除外）
- **`js/ai.js` (96行)** — `SL.AI`
  - 味方・敵共通の賢いフルオート思考 `decideAction()`
- **`js/battle.js` (1289行)** — `SL.Battle`
  - `L14-L88`: **自動周回セッション累計トラッカー** `createRepeatSession()` / `accumulateSession()` / `buildRepeatSummary()`（今回の活躍・MVP削除、`oldRank→newRank`技RkUP集計）
  - `L90-L290`: `makeCombatant()`・4人/8人/敵/ボス/闘技場配置・`spawnWave()`
  - `L366-L565`: ターゲット密着FCT `spawnFct()`（合計「計」削除・`crit/weak/resist/dmg/heal/break`種別付）・ダメージ計算・BREAK破砕VFX・状態異常・回復（全体奥義回復は `grand_sanctuary`）
  - `L664-L905`: 攻撃ヒット処理 `fireHit()`（**全体技3は1つの大型戦場エフェクト `grand_aoe` へ統合**＋全スキル射線/衝撃波/粒子強化）
  - `L972-L1119`: 勝利時処理 `finishBattle()`（`SL.World.isGrowthStage(stage)` 時のみランダム成長実行・闘技場/レイド/WB/鍛錬場では非発生）
  - `L1121-L1288`: 行動順予測 `getTimeline()`・60fps更新ループ `tick()`・安全離脱 `abortToMenu()`
- **`js/renderer.js` (2050行)** — `SL.Renderer`
  - `L4-L140`: 論理幅384・HiDPI `DPR(2..3)`・全17ユニットアトラスプリロード（`h0..5`, `e0..2`, `b0..7`）・`drawUiText()`・`syncBattleCanvasHeight()`
  - `L142-L214`: 独立4層シームレス背景 `drawBackground()`・環境微粒子 `drawBiomeParticles()`
  - `L216-L372`: 滑らか3層ソフト楕円接地影付 `drawUnitSpriteOn()`・アイコン・ATB顔・暗色マットプレート
  - `L374-L851`: **大型全体技3専用レンダラ `drawGrandAoeVfx()`**（隕石/大津波/大竜巻/軌道砲/竜炎/天雷審判/重力崩壊/乱舞斬撃の8系譜）＆多層VFX `drawVfx()`（大聖域・射線・衝撃波・結晶破砕・昇華オーラ）
  - `L853-L935`: **高視認アーケードダメージ数値 `drawDamageFct()`**（ポップ拡大・金属グラデ・極太縁取り・`CRIT`/`WEAK`タグ）
  - `L937-L1139`: 頭上ぬるぬるHP＋白残像＋BREAKバー・戦場共存HUD `drawBattleOverlays()`（**8顔均等配置ATBバー**＋固定高23px行動バナー＋地面手前4/8体枠・3連正方形CTピップ）
  - `L1141-L1244`: `renderBattle()` / `renderPrep()`
  - `L1246-L1385`: **中央厳密整列＆強化版闘技場探索演出 `renderArenaSearch()`**（回転レーダー＋走査光＋4隅ロックオン照準＋進行バー）
  - `L1387-L1559`: **豪華星門召喚演出 `renderSummon()`**（星海粒子＋回転二重魔方陣＋螺旋光柱＋昇格衝撃波＋高レア光輪）
  - `L1561-L1818`: 豪華覚醒演出 `renderAwaken()` ＆ 鍛錬書習得演出 `renderTrain()`
  - `L1820-L1870`: **MVP削除＆頭上全成長多段表示リザルト `renderResult()`**（164px高・`VICTORY`上部切れゼロ・全6ステ成長をキャラ頭上へ完全表示）
  - `L1872-L2049`: 楕円ペデスタル展示台 `renderShowcase()`・60fps/15fps自動スロットリング `loop()`・カットシーン制御

### UI画面群＆アプリ統合（5ファイル）
- **`js/ui_top.js` (979行)** — `SL.UITop`
  - `L7-L136`: 固定幅列バッジ・再タップ切替バー・30px統一5通貨バー `buildCurrencyStrip()`・全8パラメータグリッド
  - `L138-L280`: 戦闘全面化 `renderBattle()`・**出撃3ページ切替全幅カード** `renderStage()`（非成長モードは `上限 HP- / 能力-`・`成長:-` 表記、準備前/準備時の30px厳密高さ一致でズレ0px）
  - `L282-L485`: **全ページドット絵＆8パラメータ表示（技一覧含む）** `renderHeroDetail()`（プロフィールから「成長累計」削除）＆ `renderFoeDetail()`
  - `L487-L598`: パーティー詳細 `renderPartyDetail()`
  - `L600-L714`: 所持装備カード `renderEquipCard()`・**84種統合装備図鑑** `renderEquipCodexCard()`（「代表値」「全8パラメータ」文言削除）
  - `L716-L898`: 状態異常構造化詳細・汎用情報カード・進化ヘルプ図解ビュー `renderHelpVisual()`
  - `L900-L978`: **リザルト上画面 `renderResultTop()`**（今回の活躍・MVP廃止、技ランク上昇／累計技ランク上昇を上半分へ移設表示）
- **`js/ui_screens_a.js` (762行)** — `SL.ScreensA`
  - `L60-L247`: 統合「出撃」ハブ `renderQuest()`（前回/次目標/召喚可/覚醒可クイック帯削除・6モード・**鍛錬場27種統合横スクロールリスト**・非成長モード `成長:-`）
  - `L249-L421`: 闘技場 `renderArenaContent()`（`.carousel-viewport.is-flex`＋コンパクト2行相手カードでiPhone SE含め「相手シナジー」「出撃準備へ」完全表示）
  - `L423-L591`: 交換所 `renderExchange()`（`kind:'hero'`バイク限定キャラ対応・ドット絵詳細同枠再タップ切替・スクラブバー）
  - `L593-L761`: 戦闘前出撃画面 `renderPrep()`（本物プリセットカルーセル・自動周回・**自動売却の唯一配置**）
- **`js/ui_screens_b.js` (821行)** — `SL.ScreensB`
  - `L84-L113`: キャラ均等3分割サブタブ（`編成|装備|育成`）
  - `L115-L356`: 編成 `renderPartySub()`（74px固定高スロット＆本物カルーセル＆上パーティー詳細連携）
  - `L358-L391`: **横スクロール所持キャラ帯 `buildHeroHorizontalStrip()`**（装備・育成の旧「切替」ボタンを完全置換）
  - `L393-L672`: 装備 `renderEquipSub()`（横スクロールキャラ帯＋所持ゲージ＋折りたたみ `[絞込]`＋なぞり一括売却）
  - `L674-L820`: 育成 `renderGrowSub()`（横スクロールキャラ帯＋**覚醒突破プルレバー**＋豪華覚醒／鍛錬演出）
- **`js/ui_screens_c.js` (1050行)** — `SL.ScreensC`
  - `L56-L323`: 戦闘下画面 `renderStatusPopover()` / `renderBattleUI()` / `patchBattleUI()`（常設インスペクタ帯廃止・**スクロールなし4体/WB8体グリッド**・**一時停止時のみアイコンタップで独立ミニ詳細枠表示**）
  - `L325-L469`: リザルト下画面 `renderResult()`（技RkUPは上半分へ移設、下半分に獲得通貨・詳細ステ付き装備ドロップ＆自動売却内訳、周回まとめ/最終戦詳細切替）
  - `L471-L723`: 召喚 `renderSummon()`（待機画面の下引っ張りレバー廃止・**全面コンソール型召喚演出中UI**［10連進行オーブ＋注目詳細＋開示済み一覧＋下端固定フッター］・全54体対応）
  - `L725-L910`: 図鑑 `renderCodex()`（60キャラ・60一般敵＋30ボス・84統合装備・シナジー・状態異常）
  - `L912-L1049`: 設定＆進化ヘルプ `renderSettings()`
- **`js/app.js` (174行)** — `SL.App`
  - 統合5タブボトムナビ・戦闘中差分パッチ連携・一時停止時安全離脱 `leaveBattleToQuest()`・SW登録

---

## 3. アセット構成（48ファイル・すべて `assets/`）
- **ユニットアトラス（17ファイル・全シート iOS 4096px GPU制限準拠・`outputs/sloppers` 150体完全反映）**:
  - `atlas_h0.png`〜`atlas_h5.png`（6枚）: 味方60体（10体/枚、1536×1920、48×48、4行: idle/walk/attack/ultimate、`H55..H60`はバイク騎乗）
  - `atlas_e0.png`〜`atlas_e2.png`（3枚）: 一般敵60体（20体/枚、1152×1920、48×48、2行: idle/attack）
  - `atlas_b0.png`〜`atlas_b7.png`（8枚）: ボス30体（4体/枚、9×8ブロック配置 2592×2304・最終枚2592×1152、144×144、idle 16f / attack 24f / ult 32f）
- **エフェクト・アイコン・完全シームレス4層視差背景（5ファイル）**:
  - `vfx_common.png` (384×576): 8F×12行（`pxforge`刷新・多階調シェーディング＋輪郭強化済）
  - `vfx_ult_parts.png` (384×768): 8F×16行（`pxforge`刷新・斬撃/槍/隕石/渦潮/竜巻/軌道砲/電脳/竜炎/爪/雷/魔方陣/重力/光輪/砲撃/花嵐）
  - `ui_icons.png` (**384×144**): 24×24立体ピクセルアイコン × (16列×6行 = 92種)
  - `bg_main.png` / `bg_special.png` (**各 384×2520**): 各6世界×420px（完全シームレス4層視差）
- **精密嵌め込み金属プレートUIパーツ（24ファイル・すべて `pxforge` 製・浮き/角欠けゼロ刷新済）**:
  - 標準24×24群(8): `ui_panel.png`, `ui_panel_gold.png`, `ui_btn.png`, `ui_btn_press.png`, `ui_btn_primary.png`, `ui_btn_danger.png`, `ui_tab.png`, `ui_tab_active.png`
  - 大枠・展示台・戦場透過群(4): `ui_panel_lg.png` (48×48), `ui_panel_gold_lg.png` (48×48), `ui_stage_matte.png` (48×48), `ui_hud_plate.png` (32×32α)
  - 大ボタン48×40群(5): `ui_btn_lg.png`, `ui_btn_lg_primary.png`, `ui_btn_lg_gold.png`, `ui_btn_lg_danger.png`, `ui_btn_lg_press.png`
  - 小ボタン・5ナビ選択群(3): `ui_btn_sm.png` (32×28), `ui_btn_sm_active.png` (32×28), `ui_nav_active.png` (36×36)
  - 非ボタン立体パーツ群(4): `ui_toggle_off.png` (44×24 溝収容), `ui_toggle_on.png` (44×24 溝収容), `ui_gauge_frame.png` (24×12), `ui_divider.png` (48×8)
- **PWAアイコン（2ファイル）**: `icon_192.png`, `icon_512.png`
