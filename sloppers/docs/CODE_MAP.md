# Sloppers コード地図（CODE_MAP）

> 次回以降の機能追加・改修時に全ファイルを読み込まず該当箇所へ直接アクセスするための精密索引です。変更後は必ず行番号とファイル数を最新化してください。
> - **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> - **総ファイル数**: **66ファイル**（上限100以内：ルート3 + CSS 2 + JS 16 + アセット42 + ドキュメント3）

---

## 1. エントリ・PWA・スタイル（5ファイル）

| ファイル | 行数 | 主な責務・主要箇所 |
|---|---|---|
| `index.html` | 57 | Strict CSPメタ(`L6`)、SafeArea `black`設定(`L8`)、3行シェル構造 `#safe-top`/`#top-zone`/`#toast-box`/`#bottom-zone`/`#nav-bar`/`#fullscreen-sheet`/`#safe-bottom`(`L19-L37`)、classic `defer` スクリプト読込(`L39-L54`) |
| `manifest.webmanifest` | 15 | PWAスタンドアロン設定、テーマ色、アイコン192/512定義 |
| `sw.js` | 136 | `CACHE_NAME` (`L3`, 現在 `sloppers-cache-v4`)、`PRECACHE_URLS` (`L6-L69`, 全62資産・`'./'`禁止)、`install` `cache:'reload'` (`L71-L83`)、`activate`旧キャッシュ削除(`L85-L95`)、`fetch` Network-Firstコア資産(`L101-L136`) |
| `css/base.css` | 225 | 内部OSサンセリフ `--font-ui`(`L14`)、10種エリア適応テーマ `.theme-*`(`L33-L42`)、5重iOS防御(`L45-L60`)、`.safe-probe`(`L80`)、`.app-shell`(`L93`)、`@media standalone`(`L112`, 基本規則の後)、`.app-main` 50/50分離(`L140`)、`.top-zone.is-battle` / `.is-clean`(`L160-L171`)、`.fs-sheet` 図鑑フル画面詳細(`L195-L215`)、ドット絵専用pixelated指定(`L218-L225`) |
| `css/ui.css` | 1101 | 複数サイズ鍛造金属立体9スライス枠(`.px-box` / `.px-box-lg` / `.stage-matte` / `.px-divider`)、クリーン詳細分割(`.detail-split`)、万進法通貨バー(`.cur-strip`)、内部フォント階層＆`tabular-nums`、24×24新調アイコン座標(`.px-ico` 14/16/18/20px × 16列6行)、立体ボタン(`.px-btn` 32〜40px・2px沈みスプリング復帰)、機械式トグルスイッチ(`.px-toggle-row`)、可変速スクラブバー(`.scrub-*`)、クイック直行帯(`.quick-ribbon`)、矢印なし指追従スワイプ＆動的ドット(`.swipe-pager` / `.swipe-dot`)、点滅ゼロ極細ドラッグバー＋ライブインデックスピル(`.px-scroll-*`)、引っ張り再探索(`.pull-hint`)、図鑑フル画面詳細(`.fs-*`)、5タブ立体ボトムナビ(`.nav-bar`) |

---

## 2. JavaScript モジュール（16ファイル・グローバル名前空間 `window.SL`）

### 基盤・セキュリティ・入出力・音声（4ファイル）
- **`js/security.js` (232行)** — `SL.Sec` / `SL.DOM` / `SL.Fmt`
  - `L4-L42`: プロトタイプ汚染再帰防御 `sanitizeObject()` ＆ 数値クランプ `clampInt()` / `clampNum()`
  - `L44-L116`: 純JS FIPS 180-2 準拠 `sha256()`
  - `L118-L170`: 安全DOMヘルパ `clear()` / `txt()` / `el()` / `icon()` / 立体機械式トグル `toggle()`（`innerHTML`ゼロ）
  - `L172-L212`: 日本語万進法インフレ耐性フォーマッタ `SL.Fmt.compact()`（`万/億/兆/京`）・`SL.Fmt.full()`・数値ロールアップ `SL.Fmt.rollUp()`
- **`js/storage.js` (196行)** — `SL.Storage`
  - `L4-L40`: SHA-256署名付きエンベロープ `signPayload()` / `packEnvelope()` / `unpackEnvelope()`
  - `L42-L105`: IndexedDB (`slp_vault_v1`) ＆ `localStorage` デュアルスロット（`file://`自動フォールバック）
  - `L108-L186`: `load()` / `save()` / `exportCode()` / `importCode()` / `wipe()`
- **`js/audio.js` (412行)** — `SL.Audio`
  - `L29-L89`: 音階表 `N` ＆ 5曲16bit FM/チップチューン定義 `TRACKS`
  - `L91-L171`: `ensureContext()`（`DynamicsCompressorNode` + 4.2kHzローパス + `audioSession='ambient'`）＆ `unlock()`
  - `L173-L402`: スケジューラ・BGM・効果音（同時6音上限・控えめ成長/覚醒音）
- **`js/input.js` (518行)** — `SL.Input`
  - `L10-L43`: `ensureProbe()` / `syncSafeVars()`（SafeArea実測・`--app-h`補正）
  - `L46-L118`: `installTouchGuards()`（5重iOS誤拡大防御）
  - `L120-L157`: **長押しピーク** `bindPeek()`（300ms押下で上画面一時詳細表示、離すと復帰）
  - `L159-L240`: **矢印なし指追従スプリングスワイプ** `bindSwipePager()`（1:1追従・ラバーバンド端抵抗・速度フリック判定）
  - `L242-L265`: **可変速長押し連続増減** `bindHoldRepeat()`（1→2→5加速ステップ）
  - `L267-L320`: **可変速スクラブバー** `bindScrubBar()`（横スライド＋縦距離微調整）
  - `L322-L361`: **なぞり一括選択** `bindDragSelect()`（装備一括売却の連続マーク）
  - `L363-L397`: **引っ張り再探索** `bindPullRefresh()`（闘技場のPull-to-Refresh）
  - `L399-L497`: **点滅ゼロ極細ドラッグスクロールバー＋ライブインデックスピル** `enhanceScrollBox()`

### ゲームデータ（3ファイル）
- **`js/data_core.js` (246行)** — `SL.DataCore`
  - `L4-L62`: 7レア・6属性・7種族・7クラス・5系統4部位装備・8パラメータ
  - `L64-L98`: 10種状態異常 `STATUS_LIST` ＆ 個別24×24アイコン座標付き全16種 `BUFF_DEFS`
  - `L100-L174`: 23種シナジー `SYNERGIES` ＆ `evalSynergies()`
  - `L176-L215`: 厳格ソート関数 `sortHeroes()` / `sortEnemies()` / `sortEquipDefs()` ＆ 10種テーマ `THEMES`
- **`js/data_units.js` (525行)** — `SL.Units`
  - 全40味方キャラ `HEROES`・全40一般敵 `ENEMIES`・全20ボス `BOSSES`（新144×144対応）・厳格ソート済配列
- **`js/data_world.js` (673行)** — `SL.World`
  - 全21装備セット＆248装備、メイン6エリア×10、イベント6エリア×10、レイド6属性×10、WB3種、鍛錬場4軸27種×3、闘技場3候補、コンテンツ別交換所、段階解放ロジック

### 状態管理・AI・戦闘・描画（4ファイル）
- **`js/state.js` (717行)** — `SL.State`
  - `L4-L100`: 定数（装備上限1000・技Rk99）・初期状態（`autoProtectHigh: true` LR/MR自動保護含む）
  - `L102-L226`: `validateAndHydrate()`（通貨上限1兆近くクランプ＋全境界検証）
  - `L249-L578`: 戦力計算・編成記憶・装備着脱/保護/一括売却/自動保護付ドロップ・覚醒・鍛錬書・交換所購入
  - `L580-L664`: 召喚（50回天井・欠片変換）・ソート取得・ホーム統合通知ヒント
- **`js/ai.js` (96行)** — `SL.AI`
  - 味方・敵共通の賢いフルオート思考 `decideAction()`
- **`js/battle.js` (1137行)** — `SL.Battle`
  - `L13-L75`: `makeCombatant()`（60fps補間用 `dispHp / trailHp / trailDelay / dispAtb / dispBreak` 完備）
  - `L111-L165`: 拡大戦場（`baseH=360` 座標系）の4人/8人/一般敵/新ボス/闘技場配置
  - `L240-L296`: 独立4層スクロールオフセット `scrollLayers[0..3]`・万進法FCTスタガー `spawnFct()`
  - `L298-L470`: ダメージ計算（`trailDelay = 0.20s` 付与）・BREAK・状態異常・回復
  - `L968-L1135`: 行動順予測 `getTimeline()`・60fps更新ループ `tick()`（ぬるぬるゲージ補間＋WAVE歩行時のみ独立4層無限横スクロール）
- **`js/renderer.js` (1029行)** — `SL.Renderer`
  - `L4-L125`: 論理幅384・4層背景ストリップ高420・内部サンセリフ描画 `drawUiText()`・機種別動的論理高さ同期 `syncBattleCanvasHeight()`（`312..410` で黒帯0＆見切れ0）
  - `L127-L195`: 独立4層シームレス背景 `drawBackground()`（待機時は静止＋環境微粒子のみ）・`drawBiomeParticles()`
  - `L197-L384`: 接地影/粒子消滅/ヒットフラッシュ付 `drawUnitSpriteOn()`・24×24アイコン描画・ATB顔ポートレート・暗色マット透過プレート `drawHudPlate()`
  - `L454-L605`: 頭上ぬるぬるHP＋白残像＋BREAKバー `drawUnitMiniHud()`（バフアイコン非表示）・戦場共存HUD `drawBattleOverlays()`（行動順7顔＋固定高23px行動内容バナー＋地面手前4体/8体枠・3連正方形CTピップのみ）
  - `L607-L870`: `renderBattle()` / `renderPrep()`（静止背景対面） / `renderArenaSearch()` / `renderSummon()` / `renderAwaken()` / `renderResult()`
  - `L872-L926`: 無限背景なしクリーン展示台レンダラー `mountShowcase()` / `setShowcaseAnim()` / `clearShowcase()`（キャラ詳細＆図鑑フル画面用）
  - `L928-L1028`: 60fps/15fps自動スロットリング `loop()` ＆ カットシーンAPI

### UI画面群＆アプリ統合（5ファイル）
- **`js/ui_top.js` (480行)** — `SL.UITop`
  - `L25-L64`: `setTopMode()`（`battle / stage / cutscene / result / clean` 切替）・万進法5通貨バー `buildCurrencyStrip()`
  - `L66-L145`: 戦闘全面化 `renderBattle()`・統合出撃/準備上部 `renderStage()`（成長上限・推奨戦力・自軍戦力・編成タグ・シナジー・報酬）
  - `L147-L388`: 無限背景なしのクリーン詳細群 `createMatteStage()` / `renderHeroDetail()` / `renderFoeDetail()` / `renderEquipCard()` / `renderInfoCard()`
  - `L390-L462`: リザルト上部 `renderResultTop()`（万進法活躍バー＆MVP）
- **`js/ui_screens_a.js` (686行)** — `SL.ScreensA`
  - `L46-L246`: 統合「出撃」ハブ `renderQuest()`（1行クイック直行帯・6モードタップ切替・段階解放・エリア＆交換所・インデックスピル付リスト）
  - `L248-L398`: 闘技場 `renderArenaContent()`（引っ張り再探索・3候補指追従スワイプ＋動的ドット・相手長押しピーク）
  - `L400-L535`: 交換所 `renderExchange()`（`D.clear`徹底・可変速スクラブバー・長押し加速・`MAX`・フル桁残高表示）
  - `L537-L678`: 戦闘前出撃画面 `renderPrep()`（編成枠指追従スワイプ・長押しピーク・自動周回機械式トグル・**自動売却の唯一配置**）
- **`js/ui_screens_b.js` (678行)** — `SL.ScreensB`
  - `L54-L90`: キャラ3サブタブ（編成/装備/育成、タップ専用）・表示切替
  - `L92-L296`: 編成 `renderPartySub()`（プリセット枠指追従スワイプ＋動的ドット・ドラッグ＆2タップ入替・キャラ長押し技ピーク・インデックスピル）
  - `L298-L548`: 装備 `renderEquipSub()`（1000件所持ゲージ・部位＆レア2段フィルタ・LR/MR自動保護トグル・一括売却のなぞり選択＆`N〜UR以下`ワンタップマーク・インデックスピル）
  - `L550-L671`: 育成 `renderGrowSub()`（覚醒星軌道カットシーン連携・累計成長・技ランク＆4種鍛錬書）
- **`js/ui_screens_c.js` (1039行)** — `SL.ScreensC`
  - `L48-L240`: 戦闘下画面 `renderBattleUI()` / `patchBattleUI()`（**DOM差分更新でスクロールバー点滅0**・技CT記載排除・全バフ/デバフ/10異常を新調24×24アイコン＋％＋残Tで表示・自動周回トグル）
  - `L242-L334`: リザルト `renderResult()`（獲得貨カウントロールアップ演出・自動売却・新解放）
  - `L336-L505`: 召喚 `renderSummon()`（通常＆イベント6テーマ・天井・長押しピーク・ネタバレなし1体ずつ演出）
  - `L507-L876`: 図鑑 `renderCodex()` ＆ 上下ぶち抜きフル画面詳細シート `openCodexSheet()`（キャラ/敵/装備の大型石盤展示台＋モーション切替＋矢印なし指追従スワイプ送り、シナジー/状態異常はクリーン50/50）
  - `L878-L1028`: 設定 `renderSettings()`（消音機械式トグル・音量スライダー・最新操作ガイド・保存/書出/復元/初期化）
- **`js/app.js` (171行)** — `SL.App`
  - 統合5タブボトムナビ（`出撃/キャラ/召喚/図鑑/設定`・24×24専用アイコン付）・タブ切替時の交換所/フル画面シート自動リセット・戦闘中差分パッチ連携・初回起動即「出撃」タブ・SW登録

---

## 3. アセット構成（42ファイル・すべて `assets/`）
- **ユニットアトラス（11ファイル・全シート iOS 4096px GPU制限準拠）**:
  - `atlas_h0.png`〜`atlas_h3.png`: 味方40体（10体/枚、48×48、4行: idle/walk/attack/ultimate）
  - `atlas_e0.png`〜`atlas_e1.png`: 一般敵40体（20体/枚、48×48、2行: idle/attack）
  - `atlas_b0.png`〜`atlas_b4.png`: **改修版ボス20体**（4体/枚、144×144、9×8ブロック配置 2592×2304、idle 16f / attack 24f / ult 32f）
- **エフェクト・新調アイコン・完全シームレス4層視差背景（5ファイル）**:
  - `vfx_common.png` (384×576): 8F×12行
  - `vfx_ult_parts.png` (384×768): 8F×16行
  - `ui_icons.png` (**384×144**): **24×24高精細立体ピクセルアイコン × (16列×6行 = 92種)**（行0:属性/攻撃/BREAK/星/鍵、行1:7種族/7クラス/推し/警告、行2:10状態異常/汎用強化弱体/障壁/再生/無敵/CT、行3:4装備部位/全通貨＆書＆欠片＆保護錠、**行4:個別バフ/デバフ12種＋一時停止/再生/戻る/周回**、**行5:5タブナビ専用アイコン＋交換所/音量/フィルタ/売却/チェック**）
  - `bg_main.png` / `bg_special.png` (**各 384×2520**): 拡大戦場対応・数学的周期384完全シームレス 各6世界×420px（Band0空144px + Band1遠景96pxα + Band2中景76pxα + Band3遠近地面104px）
- **複数サイズ鍛造金属立体UIパーツ（24ファイル・すべて `pxforge` 製）**:
  - 標準24×24群(8): `ui_panel.png`, `ui_panel_gold.png`, `ui_btn.png`, `ui_btn_press.png`, `ui_btn_primary.png`, `ui_btn_danger.png`, `ui_tab.png`, `ui_tab_active.png`
  - 大枠・展示台・戦場透過群(4): `ui_panel_lg.png` (48×48), `ui_panel_gold_lg.png` (48×48), `ui_stage_matte.png` (48×48), `ui_hud_plate.png` (32×32α)
  - 大ボタン48×40群(5): `ui_btn_lg.png`, `ui_btn_lg_primary.png`, `ui_btn_lg_gold.png`, `ui_btn_lg_danger.png`, `ui_btn_lg_press.png`
  - 小ボタン・5ナビ選択群(3): `ui_btn_sm.png` (32×28), `ui_btn_sm_active.png` (32×28), `ui_nav_active.png` (36×36)
  - 非ボタン立体パーツ群(4): `ui_toggle_off.png` (44×24), `ui_toggle_on.png` (44×24), `ui_gauge_frame.png` (24×12), `ui_divider.png` (48×8)
- **PWAアイコン（2ファイル）**: `icon_192.png`, `icon_512.png`
