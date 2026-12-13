# Sloppers コード地図（CODE_MAP）

> 次回以降の機能追加・改修時に全ファイルを読み込まず該当箇所へ直接アクセスするための精密索引です。変更後は必ず行番号とファイル数を最新化してください。
> - **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> - **総ファイル数**: **51ファイル**（上限100以内：ルート3 + CSS 3 + JS 16 + アセット26 + ドキュメント3）

---

## 1. エントリ・PWA・スタイル（6ファイル）

| ファイル | 行数 | 主な責務・主要箇所 |
|---|---|---|
| `index.html` | 57 | Strict CSPメタ(`L6`)、SafeArea `black`設定(`L8`)、3行シェル構造 `#safe-top`/`#top-zone`/`#toast-box`/`#bottom-zone`/`#nav-bar`/`#safe-bottom`(`L20-L37`)、classic `defer` スクリプト読込(`L39-L54`) |
| `manifest.webmanifest` | 15 | PWAスタンドアロン設定、テーマ色、アイコン192/512定義 |
| `sw.js` | 123 | `CACHE_NAME` (`L3`, 現在 `sloppers-cache-v2`)、`PRECACHE_URLS` (`L6-L54`, `'./'`禁止)、`install` `cache:'reload'` (`L56-L68`)、`activate`旧キャッシュ削除(`L70-L80`)、`fetch` Network-Firstコア資産(`L86-L123`) |
| `css/font.css` | 16 | クリーンルーム12×12ドットフォント `"SloppersPx"` Base64 TTF埋込＋カーニング無効・縦読み列揃え規則(`L8-L15`) |
| `css/base.css` | 181 | 10種エリア適応カラーテーマ `.theme-*`(`L30-L39`)、5重iOS防御(`L42-L57`)、`.safe-probe`(`L76`)、`.app-shell`(`L89`)、`@media standalone`(`L108`, 基本規則の後)、`.app-main` 50/50分離(`L136`)、`.top-zone` `pointer-events:none`(`L143`)、pixelated描画指定(`L175`) |
| `css/ui.css` | 670 | 全UIネイティブ12px固定＆9スライス適用。キャンバス枠(`L18-L43`)、`.px-box` 9スライス(`L55-L70`)、通貨バー(`L102-L119`)、レア／属性／成長余地バッジ(`L149-L170`)、`.px-ico`座標(`L172-L201`)、ATB顔バー＆技3警告(`L203-L253`)、戦闘味方ミニカード＆CTピップ(`L270-L298`)、潜在4枠`.pot-grid`(`L347-L360`)、WB8人活躍2列`.contrib-grid-2`(`L361-L370`)、9スライスボタン`.px-btn`(`L390-L419`)、セグメント＆チップ(`L422-L478`)、編成スロット(`L482-L502`)、カスタム極細ドラッグスクロールバー(`L507-L553`)、設定スライダー＆入力欄(`L592-L605`)、ボトムナビ(`L619-L643`)、上画面下端非干渉トースト`.toast-box`(`L645-L669`) |

---

## 2. JavaScript モジュール（16ファイル・グローバル名前空間 `window.SL`）

### 基盤・セキュリティ・入出力・音声（4ファイル）
- **`js/security.js` (167行)** — `SL.Sec` / `SL.DOM`
  - `L4-L24`: `BAD_KEYS` / `sanitizeObject()`（プロトタイプ汚染再帰防御）
  - `L26-L42`: `clampInt()` / `clampNum()`（全数値境界検証）
  - `L44-L116`: 純JS FIPS 180-2 準拠 `sha256()`
  - `L118-L152`: 安全DOM生成ヘルパ `clear()` / `txt()` / `el()` / `icon()`（`innerHTML`ゼロ）
- **`js/storage.js` (196行)** — `SL.Storage`
  - `L4-L40`: `signPayload()` / `packEnvelope()` / `unpackEnvelope()`（SHA-256署名＋改ざん検証）
  - `L42-L105`: IndexedDB (`slp_vault_v1`) ＆ `localStorage` デュアルスロット（`file://`自動フォールバック）
  - `L108-L186`: `load()` / `save()` / `exportCode()` / `importCode()` / `wipe()`
- **`js/audio.js` (412行)** — `SL.Audio`
  - `L29-L89`: 音階表 `N` ＆ 5曲16bit FM/チップチューン定義 `TRACKS` (`home / battle / boss / arena / summon`)
  - `L91-L171`: `ensureContext()`（`DynamicsCompressorNode` + 4.2kHzローパス + `audioSession='ambient'`）＆ `unlock()`（iOS無音/中断復帰）
  - `L173-L255`: `scheduleTone()` / `scheduleNoise()` / `startScheduler()` / `playBgm()`
  - `L256-L402`: `setVolume()` / `playSe()`（同時6音上限・控えめな `growth` / `awaken` 含む全効果音）
- **`js/input.js` (274行)** — `SL.Input`
  - `L7-L40`: `ensureProbe()` / `syncSafeVars()`（SafeArea実測・`--app-h`補正・旧ステータスバー防御）
  - `L42-L114`: `installTouchGuards()`（440ms/40px 2回目touchstart遮断＋touchendクリック補償・gesture/dblclick遮断・focusoutスクロール戻し）
  - `L116-L186`: `bindLongPress()` / `bindSwipeX()` / `bindHoldRepeat()`
  - `L188-L255`: `enhanceScrollBox()`（フレーム内ガター配置・ドラッグ可能な極細カスタムスクロールバー）

### ゲームデータ（3ファイル）
- **`js/data_core.js` (245行)** — `SL.DataCore`
  - `L4-L62`: `RARITIES`(`MR..N`), `RARITY_META`, `ELEMENTS`＋`elemMatchup()`(`L31`), `RACES`, `CLASSES`, `EQUIP_SYSTEMS`, `EQUIP_SLOTS`, `STAT_KEYS`, `GROW_KEYS`
  - `L64-L98`: 10種状態異常 `STATUS_LIST` / `BUFF_DEFS`（最大3層％定義）
  - `L100-L173`: 23種シナジー `SYNERGIES` ＆ `evalSynergies()`（発動一覧＋あと1人予告算出）
  - `L175-L201`: 厳格ソート関数 `sortHeroes()` / `sortEnemies()` / `sortEquipDefs()`
  - `L203-L214`: 10種エリア適応テーマ `THEMES`
- **`js/data_units.js` (525行)** — `SL.Units`
  - `L5-L66`: ヘルパ `mkHero()` / `JOB_BASE` / `st()` / `sk()` / `ab()`
  - `L68-L356`: 全40味方キャラ `HEROES`（`H01`〜`H40`、3アビ・3技・3鍛錬効果・固有技3VFX・紹介文 `lore` 完備）
  - `L358-L419`: 全40一般敵 `ENEMY_SPECS` → `ENEMIES`（`E01`〜`E40`）
  - `L421-L499`: 全20ボス `BOSS_SPECS` → `BOSSES`（`B01`〜`B20`）
  - `L501-L524`: 索引マップ・厳格ソート済配列 `HEROES_SORTED` / `FOES_SORTED`・初期4体 `STARTER_HERO_IDS`
- **`js/data_world.js` (673行)** — `SL.World`
  - `L7-L105`: 全21種装備セット `EQUIP_SETS`（特別MR `境界星皇装` 含む）＆ 248装備生成 `EQUIP_DEFS`
  - `L111-L176`: メイン6エリア×10ステージ（4WAVE・推奨戦力 `recPower`・成長上限）
  - `L181-L235`: イベント6エリア×10ステージ（`shortLabel` ＆ 専用通貨6種・ピックアップID）
  - `L240-L286`: レイド6属性×Lv1〜10
  - `L291-L326`: ワールドボス3種（8人編成・物理/魔法/範囲全体有利）
  - `L331-L392`: 鍛錬場4軸27種×3難度（`レア/属性/種族/クラス`＋4種の鍛錬の書）
  - `L397-L472`: 闘技場3候補生成 `generateArenaCandidates()`（互角/強敵/難敵・4体フル装備・シナジー計算済）
  - `L477-L571`: コンテンツ別交換所 `getExchangeShop()`
  - `L580-L648`: 段階解放ロジック `isModeUnlocked()` / `getModeUnlockText()` / `isStageUnlocked()` / `getStageUnlockText()` / `getNewlyUnlockedLabels()`

### 状態管理・AI・戦闘・描画（4ファイル）
- **`js/state.js` (711行)** — `SL.State`
  - `L4-L99`: 定数（装備上限1000・技Rk99・覚醒コスト）＆ 初期状態 `createInitialState()`
  - `L101-L221`: 読込復元・クランプ検証 `validateAndHydrate()`
  - `L244-L374`: 戦力・セット・アビ・シナジー合算 `computeUnitBuild()` / `getPartyPower()` / `calcGrowthPotential()`
  - `L376-L426`: コンテンツ別編成記憶・条件検証 `getPartyForStage()` / `validatePartyForStage()`
  - `L428-L510`: 装備着脱・保護・一括売却・ドロップ＆自動売却判定 `equipItem()` / `bulkSellEquips()` / `addDroppedEquip()`
  - `L512-L572`: 覚醒 `doAwaken()` / 鍛錬書 `doTrainSkill()` / 交換所 `buyExchangeItem()`
  - `L574-L657`: 召喚 `rollOneSummon()` / `doSummon()`（50回天井・欠片変換）・ソート済取得・ホーム通知ヒント `getHomeHints()`
- **`js/ai.js` (96行)** — `SL.AI`
  - `L5-L90`: 味方・敵共通の賢いフルオート思考 `decideAction()`（緊急回復・異常解除・BREAK中への技3集中・挑発強制誘導・弱点/低HP狙い）
- **`js/battle.js` (1097行)** — `SL.Battle`
  - `L13-L108`: 戦闘ユニット生成 `makeCombatant()`・3層バフ管理 `addBuff()` / `getBuffPct()` / `effStat()`
  - `L110-L206`: 4人/8人/ボス陣形・WAVE生成 `spawnWave()`（ボス技3の初期CT設定 `L190-L193`）
  - `L208-L292`: 戦闘開始 `start()`・ログ・スタガー付き浮動数値 `spawnFct()`・VFXキュー
  - `L294-L463`: ダメージ計算 `applyDamage()`（属性・WB補正・BREAK1.5倍・連撃・会心・吸収・BREAK削り）・戦闘不能 `handleKO()`・状態異常・回復
  - `L465-L793`: 1体ずつ行動開始 `beginAction()`（等速キレ調整済）・連撃＆多層技3VFX発火 `fireHit()`（3〜4Fヒットストップ）・ターン終了＆WAVE右スクロール移行 `endUnitTurn()`
  - `L795-L958`: 敗因ヒント `buildDefeatTip()`・戦闘終了 `finishBattle()`（ランダム成長・技RkUP・新解放取得・MVP算出・自動周回継続／途中OFF時リザルト移行）
  - `L960-L1079`: 行動順予測＆敵技3警告 `getTimeline()`・60fps更新ループ `tick()`
- **`js/renderer.js` (851行)** — `SL.Renderer`
  - `L4-L89`: 論理幅384・4バンド視差ストリップ高さ280・アセット先読込・タブ非表示時ループ停止
  - `L107-L170`: 動的論理高さ切替 `setCanvasLogicalHeight()`（168ジオラマ／232戦闘でピラーボックス0）・4層独立視差描画 `drawBackground()`・バイオーム微粒子 `drawBiomeParticles()`
  - `L172-L343`: 2段楕円接地影＆ヒットフラッシュ＆KO粒子消滅 `drawUnitSprite()`・多層VFX描画 `drawVfx()`（`ground_ring / ult_cast / sparks`＋スプライトシート）
  - `L345-L509`: HP/BREAK最前面描画 `drawUnitMiniHud()`・厳格レイヤー順 `renderBattle()`
  - `L511-L753`: `renderHome()`（推し先頭星屑）・`renderPrep()`・`renderUnit()`・`renderArenaSearch()`・`renderSummon()`（下部ネームリボン・ネタバレなし）・`renderAwaken()`・`renderResult()`（MVP＆バネ成長ポップ）
  - `L755-L839`: 60fps／静的12fps自動スロットリング `loop()` ＆ カットシーン制御API

### UI画面群＆アプリ統合（5ファイル）
- **`js/ui_top.js` (548行)** — `SL.UITop`（`#top-zone` 完全閲覧専用描画）
  - `L6-L66`: バッジ・属性タグ・ATBミニ顔ドット・キャンバス高さ切替
  - `L68-L127`: ホーム上部（5種ドット通貨アイコン＋ラベル・選択キャラ能力・全発動シナジー）
  - `L129-L213`: 戦闘上部（ATB顔バー＋技3警告・技名バナー・味方ミニカード＋ライブ異常アイコン＋3連CTピップ）
  - `L215-L262`: ステージ情報（成長上限・推奨戦力＆判定・解放条件・主な報酬）
  - `L264-L481`: キャラ詳細（能力/アビ/紹介文・技3種＆鍛錬色分け・装備4部位＆リアルタイム差分＆潜在4枠）・敵詳細・装備カード・汎用情報カード
  - `L483-L532`: リザルト上部（成長結果・技RkUP他N件同期・4人/8人全対応の活躍内訳＋MVP）
- **`js/ui_screens_a.js` (638行)** — `SL.ScreensA`
  - `L49-L139`: ホーム画面（前回直行・編成切替・次回目標＆覚醒/召喚可能ヒント）
  - `L149-L341`: 出撃ハブ（6モード横スワイプ・段階解放ロック画面・4軸27鍛錬場・スクロール維持）
  - `L346-L447`: 闘技場（レーダー探索演出・3候補タブ・全相手キャラの詳細閲覧）
  - `L452-L512`: コンテンツ内交換所（長押し連続数量増減）
  - `L517-L628`: 戦闘前出撃画面（プリセット切替・シナジー＆あと1人予告・自動周回・**自動売却の唯一配置**）
- **`js/ui_screens_b.js` (587行)** — `SL.ScreensB`（統合タブ「キャラ」）
  - `L54-L103`: サブタブ（編成/装備/育成）・横スワイプ・`表示:` 厳密同期
  - `L108-L318`: 編成（通常4枠/WB8枠・フルクラス名・ドラッグ＆2タップ入替・WB8枠折りたたみシナジー・推しフィルタ）
  - `L323-L479`: 装備（部位フィルタ・リアルタイム差分比較・保護・部位外す・一括売却 `[売]/[保]/[装]/[□]`）
  - `L484-L580`: 育成（4種鍛錬書・覚醒演出・累計ランダム成長・技ランク＆鍛錬書解放）
- **`js/ui_screens_c.js` (683行)** — `SL.ScreensC`
  - `L41-L138`: 戦闘操作パネル（味方/敵バフ％＆異常詳細・行動履歴・一時停止・自動周回途中OFF・撤退）
  - `L143-L225`: リザルト画面（新解放祝賀枠・通貨/装備/自動売却内訳・技ランク上昇）
  - `L230-L396`: 召喚（通常＆イベント6テーマ3×2グリッド・天井ゲージ・タップで技確認できる注目キャラ一覧・ネタバレなし1体ずつ演出＆スキップ）
  - `L401-L555`: 図鑑5タブ（厳格ソート順：キャラ/敵/装備/シナジー/状態異常）
  - `L560-L673`: 設定（BGM/SEスライダー・ワンタップ消音/音復帰・4種ガイドタブ・ピクセルフォント復元コード枠・保存/記録書出/復元/初期化）
- **`js/app.js` (164行)** — `SL.App`
  - `L16-L111`: 6メインタブ管理・テーマ切替・上画面下端トースト `toast()`・戦闘起動 `launchBattle()`（戦闘中ボトムナビ自動ロック）
  - `L113-L150`: SW登録（`file://` / WKWebView自動除外＋`controllerchange`1回リロード）・起動 `boot()`（タイトル画面なし即ホーム）

---

## 3. アセット構成（26ファイル・すべて `assets/`）
- **ユニットアトラス（11ファイル・全シート iOS 4096px GPU制限準拠）**:
  - `atlas_h0.png`〜`atlas_h3.png`: 味方40体（10体/枚、48×48、4行: idle/walk/attack/ultimate）
  - `atlas_e0.png`〜`atlas_e1.png`: 一般敵40体（20体/枚、48×48、2行: idle/attack）
  - `atlas_b0.png`〜`atlas_b4.png`: ボス20体（4体/枚、144×144、9×8ブロック配置 2592×2304）
- **エフェクト・アイコン・4層視差背景（5ファイル）**:
  - `vfx_common.png` (384×576): 8F×12行（6属性・バフ・デバフ・回復・BREAK・召喚ゲート・覚醒星軌道）
  - `vfx_ult_parts.png` (384×768): 8F×16行（技3固有エフェクトモジュール群）
  - `ui_icons.png` (256×80): 16×16×(16列×5行)（行0:属性/物理/魔法/範囲/BREAK/星/鍵、行1:7種族/7クラス/推し/警告、行2:10状態異常/強化/弱体/障壁/再生/無敵/CT、行3:4装備部位/全11通貨＆書＆欠片）
  - `bg_main.png` / `bg_special.png` (各 384×1680): 各6世界×280px（Band0空104px + Band1遠景72pxα + Band2中景48pxα + Band3地面56px）
- **pxforge 9スライスUIパーツ（8ファイル・各 24×24 / 6px角スライス）**:
  - `ui_panel.png`, `ui_panel_gold.png`, `ui_btn.png`, `ui_btn_press.png`, `ui_btn_primary.png`, `ui_btn_danger.png`, `ui_tab.png`, `ui_tab_active.png`
- **PWAアイコン（2ファイル）**: `icon_192.png`, `icon_512.png`

---

## 4. 開発用ジェネレータ補助スクリプト（プロジェクト外 `scratch/` に保管）
> 本番100ファイル制限には含めず、フォントやドット素材の再生成時に利用します。
- `build_pxforge_assets.mjs`: VFX・アイコン・4層視差背景・9スライスUIパーツ8種・PWAアイコン再生成
- `font_kanji_part1.mjs` / `font_kanji_part2.mjs` / `font_glyphs_base.mjs` / `font_ttf_writer.mjs` / `build_pixel_font.mjs`: 12×12オリジナルドットフォント生成＆ゲーム内使用文字100%網羅監査
- `audit_font.mjs` / `audit.mjs`: 漢字欠損・禁止語・メタ発言・ファイル数・JS構文の自動監査
