# Sloppers コード地図（CODE_MAP）

> **目的**: 必要なファイル・行番号へ即座にアクセスし、全コード読み込みによるトークン消費を抑えるための詳細マップ。コード変更時は該当行範囲を必ず更新すること。
> **総ファイル数**: **81ファイル**（上限100以内：アプリ/PWA 15 ＋ アセット 63 ＋ ドキュメント 3）

---

## 1. ディレクトリ構成とファイル一覧
- ルート (`sloppers/`): `index.html`, `manifest.webmanifest`, `sw.js` (3)
- スタイル (`css/`): `style.css` (1)
- ロジック (`js/`): `config.js`, `data_units.js`, `data_world.js`, `security.js`, `audio.js`, `assets.js`, `battle_engine.js`, `battle_renderer.js`, `ui_widgets.js`, `ui_screens.js`, `main.js` (11)
- アセット (`assets/`):
  - `sprites/` (14): `hero_{cedric,aria,shizuku,haruka,claris,ren}.png`, `slime_{fire,water,wind,light,dark,none}.png`, `boss_big_slime.png`, `sprites_meta.json`
  - `vfx/` (15): `vfx_elem_{fire,water,wind,light,dark,none}.png`, `vfx_ult_cedric_{1,2}.png`, `vfx_ult_shizuku_{1,2,3}.png`, `vfx_ult_{ren,aria,haruka,claris}.png`
  - `ui/` (24): `ui_panel_{lg,md,sm,strip,log,parchment,slate,crimson}.png`, `ui_card_item{,_sel}.png`, `ui_btn_{primary,secondary,emerald,cobalt,sm,pill,nav}.png`, `ui_tab_sub.png`, `ui_gauge_{hp,break,boss}.png`, `ui_slot_icon.png`, `ui_badge{,_variants}.png`（※`ui_scroll_parts.png` は廃止しCanvas細スクロールバーへ移行）
  - `icons/` (4): `game_icons.png` (40個×16px横並び・640×16px), `icon-{180,192,512}.png`
  - `bg/` (6): `bg_area{1..6}.png` (各256×256 4層シームレス)
- ドキュメント (`docs/`): `SPEC_RULES.md`, `CODE_MAP.md`, `NEXT_PROMPT.md` (3)

---

## 2. ファイル別・行番号マップ（全15ソースファイル）

### `index.html` (45行)
- `L5`: 厳格CSP（`default-src 'none'`, `script-src 'self'`, `style-src 'self'`）
- `L6-L15`: iOS Safari / PWA メタタグ・`manifest.webmanifest`・ホームアイコン
- `L19`: `.ios-statusbar-fix`（iOS 26 PWA上部ステータスバーぼやけ抑止固定レイヤー）
- `L20-L31`: `#app-shell`（`#safe-top` / `#game-stage` [`#top-zone`, `.stage-divider`, `#bottom-zone`] / `#safe-bottom`）＆ `#toast-layer`
- `L33-L43`: 依存順 `<script defer>` 読み込み（`file://` & HTTP共通）

### `manifest.webmanifest` (32行) / `sw.js` (132行)
- `sw.js L3-L81`: `CACHE_NAME`（現在 `sloppers-shell-v6`）・全アプリ＆アセット `PRECACHE_URLS`（`'./'` なし、新規追加・削除時は同期、既存画像差し替え時は `CACHE_NAME` 更新）
- `sw.js L83-L132`: `install`（`Promise.allSettled`耐障害プリキャッシュ）/ `activate`（旧キャッシュ削除）/ `fetch`（HTML・CSS・JS・マニフェストはNetwork-First、画像はCache-First）

### `css/style.css` (1419行)
- `L1-L113`: `:root` SafeArea変数＆鍛鉄・燻し羊皮紙・真鍮カラー変数・フォント変数（`--font-ui`, `--font-serif`）、リセット、standalone `100vh`、`.ios-statusbar-fix`、`.safe-probe`
- `L114-L172`: `.app-shell`, `.safe-bar-top/bottom`（2px真鍮境界線）, `.game-stage`（430pxポートレート枠）
- `L173-L228`: `.top-zone`（`pointer-events: none`）, `.stage-divider`, `.bottom-zone`, `.bottom-nav`
- `L229-L303`: 四辺均一9スライス `border-image` パネル群（`.panel-lg/md/sm/strip/log/parchment[燻し暗調]/slate/crimson`）
- `L304-L543`: 横4状態スプライトボタン（`.btn-sprite`, `.btn-primary/secondary/emerald/cobalt/sm/tab/nav`, `.pill-btn`, `.area-grid`）、リストカード（`.list-card` ＆ 非ネスト `.list-card-split/.list-card-hit`）、横11種バッジ（`.badge-var`）、標準バッジ（`.badge-std`）、40枠アイコン（`.g-icon`）
- `L544-L608`: 枠被りゼロ・6px独立Canvas細スクロールバー（`.sbox-outer/grid/viewport/lane/canvas`）
- `L609-L642`: 共通ユーティリティ（`.tnum`, `.row`, `.col`, `.sub-tabs`, `.filter-bar`）
- `L643-L828`: 上半分閲覧UI部品（`.top-header`, 146px `.preview-canvas-wrap`, `.sprite-stage-box`, `.stat-grid`, `.res-grid`, `--font-ui`採用 `.intro-box`, `.skill-chip`, `.enemy-preview-chip`, `.home-drop-grid`, `.progress-bar-bg`）
- `L829-L1419`: 戦闘UI（`.turn-order-wrap`, `.boss-hud`, GPU `scaleX` 60fpsゲージ `.gauge-fill-*`/`.gauge-ghost-hp`/`.gauge-fill-act`, `.top-inspect-overlay`, スクロール無し `.battle-allies-grid`/`.battle-enemies-stack`/`.dps-stack`, BOSS単独詳細 `.bunit-card.is-boss-solo`/`.boss-tactics-box`, アイコン状態表示 `.status-icon-row`/`.status-chip`, 25px固定1行ログ `.log-row`, `.battle-ctrl-bar`）、装備1行キャラバー `.equip-hero-bar` ＆ 開閉ドロワー `.equip-filter-drawer`、枠貫通ゼロ音量スライダー `.vol-ctrl-row`/`.vol-slider-wrap`、16px入力欄 `.text-area-box`/`.text-input-box`、中央トースト `.toast-layer`

### `js/config.js` (270行) — `window.SLOPPERS.CONFIG`
- `L7-L56`: マスター順序配列 `ELEMENTS`, `RACES`, `CLASSES`, `EQUIP_SLOTS`, `QUALITIES`, `STAT_KEYS`, `STAT_LABELS`
- `L57-L123`: 状態異常8種 `STATUS_DEFS`、バフ/デバフ表記 `BUFF_LABELS`、`ICON_COUNT = 40`、`BUFF_ICON_MAP`（28〜39）
- `L124-L135`: `getElementMultiplier(atkElem, defElem)` 属性相性倍率
- `L136-L144`: 各種 `Map` ルックアップ表
- `L145-L162`: `compareUnitOrder(a, b)`（一般/BOSS→属性→種族→クラス→五十音）
- `L163-L178`: `compareEquipOrder(a, b)`（一般/EVENT→部位→入手最速順→品質降順）
- `L179-L205`: `getStageQuestBase`, `getHeroStageCaps`, `getStatUpChance`（ステージ成長上限＆漸減確率）
- `L206-L217`: `calcUnitPower(stats)` 戦闘力計算
- `L218-L270`: `SPRITE_META`（顔切り抜き `faceRect` 付きスプライト＆VFXフレーム定義・`file://`互換埋め込み）＆ エクスポート

### `js/data_units.js` (455行) — `window.SLOPPERS.UNITS`
- `L11-L272`: `HEROES`（初期6体：基礎値・成長傾向・耐性・図鑑専用`intro`・3スキル）
  - `L12`: セドリック / `L57`: シズク / `L97`: ハルカ / `L144`: アリア / `L184`: クラリス / `L230`: レン
- `L277-L377`: `ENEMIES`（6属性一般スライム 2スキル ＋ `L363` BOSS `でかスライム` 3スキル）
- `L382-L455`: `SYNERGIES`（編成シナジー10種）＆ エクスポート

### `js/data_world.js` (278行) — `window.SLOPPERS.WORLD`
- `L10-L65`: `ALL_QUALITIES`（全5品質 `N〜UR`）、`AREAS`（6エリア定義：背景キー・出現スライム・セットID）
- `L67-L120`: `EQUIP_SETS`（7セット：エリア6種＋交換所UR `set_exchange_ur` の2箇所/4箇所効果）
- `L123-L169`: `EQUIP_TEMPLATES`（全28種：エリア装備24種＋交換所UR4種、図鑑専用`intro`含む）
- `L172-L184`: `getEquipStats(tplId, qualityId)` 品質倍率固定性能計算
- `L185-L196`: `getStageQualityWeights(areaId, stageNum, isBossStage)`（全ステージN〜UR重み算出、`1-1` UR `0.3%`〜`6-10` 約`12%`）
- `L197-L254`: 全60ステージ（`1-1`〜`6-10`）決定論的生成（全ステージで該当エリア4部位すべてドロップ）、敵スケール＆`recPower`算出
- `L256-L278`: `EXCHANGE_ITEMS` 交換所ラインナップ（異界メダル専用）＆ エクスポート

### `js/security.js` (508行) — `window.SLOPPERS.SECURITY`
- `L17-L84`: 純JS FIPS 180-2 `sha256Hex(str)`（`file://`完全対応）
- `L85-L141`: `sanitizePlain`（プロトタイプ汚染防御）, `safeParseJson`, 数値クランプ
- `L142-L214`: `createDefaultSave()` 初期セーブ生成（`cutInMode: 'on'`, `autoRepeatDefault`）
- `L215-L369`: `validateAndRepairSave(raw)` 全スキーマ・整合性・範囲検証（旧 `cutInMode` 値の `on/off` 自動正規化含む）
- `L370-L508`: `wrapEnvelope`/`unwrapEnvelope`（SHA-256署名）、IndexedDB＋localStorage二重スロット `saveGame`/`loadGame`、`exportSaveString`/`importSaveString`/`resetSave`

### `js/audio.js` (357行) — `window.SLOPPERS.AUDIO`
- `L25-L98`: `ensureContext`（`DynamicsCompressorNode`・共通ノイズバッファ・`navigator.audioSession.type = 'ambient'` でiOSマナーモード尊重）, `applyVolumes`（0%完全無音）, `unlock`
- `L99-L244`: 3曲ループBGM（`hub`/`battle`/`boss`）25ms先読みスケジューラ `playBgm`（0%時は再生スキップ）
- `L245-L329`: 純生成SE 16種 `playSe`（0%時は再生スキップ）
- `L330-L357`: `visibilitychange` / `pagehide` / `pageshow` / iOS `interrupted` 復帰処理

### `js/assets.js` (163行) — `window.SLOPPERS.ASSETS`
- `L13-L63`: `ensureScratch`, `loadAll`（全PNGを`new Image()`で`file://`互換一括読込）
- `L64-L108`: `drawSpriteFrame`（局所`source-atop`ティント対応・被弾ドット不使用）
- `L109-L144`: `drawDissolveFrame`（Bayer 4×4ディゾルブ撃破演出・死亡ドット不使用）
- `L145-L163`: `drawVfxFrame`

### `js/battle_engine.js` (1285行) — `window.SLOPPERS.BATTLE`
- `L9-L108`: 共通ステータス計算 `getActiveSynergies`, `getHeroSetCounts`, `computeHeroBuild`, `computePartyPower`
- `L109-L214`: 戦闘ユニット生成 `makeAllyUnit`, `makeEnemyUnit`（`displayGauge`含む敵HP・攻防スケール）
- `L215-L273`: バフ・状態異常・実効速度ユーティリティ
- `L274-L325`: 構造化1行ログ記録 `pushLog`, イベント発行 `pushEvent`, 行動順予測 `forecastTurnOrder`
- `L326-L407`: `createBattle`, `spawnWave`（WAVE間移動1.60s/2.40s→遭遇、WAVE4ボス単独出現）
- `L408-L490`: フルオートAI `chooseSkill`, `chooseTargets`（回復/解除/挑発/BREAK優先）
- `L491-L768`: `resolveHit`（双曲線防御・属性相性・耐性・BREAK・ボスCC→BREAK変換）, `applyBreakDamage`, `resolveSupportEffects`
- `L769-L781`: `resolveSkillVfxKey`（範囲対象数1〜3体に応じた技3VFX動的選択）
- `L782-L1158`: `stepBattle`（60fps更新・他ユニット通常行動中も行動ゲージ継続蓄積・滑らか `displayGauge`・減速カーブ付き移動同期）, `beginUnitTurn` (`L913`, 0.50sカットイン ON/OFF), `stepActiveAction` (`L1012`, 1行動1行集約ログ), `checkWaveResolution` (`L1128`)
- `L1159-L1285`: `applyBattleVictoryRewards`（重み付きN〜UR抽選・2.6s自動周回カウントダウン・ランダム成長＆安全自動売却）, `getStageGrowthHeadroom` (`L1254`)

### `js/battle_renderer.js` (1051行) — `window.SLOPPERS.RENDERER`
- `L16-L180`: 内蔵5×7ピクセルビットマップフォント（`PX_GLYPHS`, `drawPixelGlyphs`）＆ オフスクリーン文字キャッシュ `getCachedTextEntry`（`L121`：数字・英字タグはピクセルフォント、日本語状態異常はHiDPI 2xゴシック）
- `L181-L253`: HiDPI 2x カットインバナーキャッシュ `getCutInBanner`（肩書ゴシック＋極太明朝技名）
- `L254-L275`: `AREA_HORIZON`, `BG_BANDS`, `drawParallaxBg`（4層シームレス・空継ぎ目ゼロ）
- `L276-L790`: `createBattleRenderer`（パーティクルプール・リサイズ・隊列配置・2Dバウンディングボックス衝突回避ポップアップ・`drawUnit`・`drawActionLink`・`drawCutIn`・シームレス周回用 `fadeInAlpha`）
- `L792-L970`: `createTurnOrderRenderer`（60fpsリアルタイム行動順Canvas・左端 `NOW` ゲート・`spreadLane` 非重複顔チップ配置）
- `L972-L1051`: `renderStagePreview`（拠点静止ジオラマ）, `renderSpriteShowcase`（編成/図鑑アニメ表示）

### `js/ui_widgets.js` (368行) — `window.SLOPPERS.UI`
- `L9-L86`: 安全DOM生成 `el`（`innerHTML`ゼロ）, `clearNode`, `makeIcon`, `makeElemBadge`, `makeQualityBadge`, `makeStdBadge`
- `L87-L105`: `showToast`, `clearToasts`
- `L106-L265`: 独立Canvas細6px非重複ドラッグスクロールバー `createScrollBox`
- `L266-L277`: スクロール位置維持選択 `patchSelectionInPlace`
- `L278-L347`: CSP準拠 `.safe-probe` 計測＆ `initSafeAreaAndTouchGuards`（`touchend` preventDefault撤去、`focusout`/`visualViewport` `scrollTo(0,0)` 座標ズレ防止）
- `L348-L368`: `formatDelta`

### `js/ui_screens.js` (2888行) — `window.SLOPPERS.SCREENS`
- `L8-L74`: `NAV_ITEMS`（6タブ）, `HELP_TOPICS`（メタ表現ゼロの詳細ヘルプ7項目）
- `L79-L219`: UI状態管理、`init` (`L138`), `setSave`, `switchScreen`（戦闘中ロック＆`clearToasts()`）, `renderNav`, `renderScreen`
- `L220-L399`: **出撃（ホーム）** `renderHome`, `renderHomeTop`（自動周回ON/OFFトグル、WAVE/品質/メダル/シナジー削除済みの明快トップパネル＆獲得装備4種グリッド、146pxジオラマ）
- `L400-L1255`: **戦闘画面** `startBattle` (`L400`, 点滅ゼロシームレス再利用), `renderBattleScreen` (`L437`), `rebuildBattleTabs` (`L515`, `tablist`/`tab`), `rebuildBattleControls` (`L544`, 演出ON/OFF), `rebuildBattleTabBody` (`L628`), `buildBattleUnitCard` (`L840`, BOSS単独戦術カード＆アイコン状態), `updateBattleUnitCards` (`L915`), `syncBattleGauges60fps` (`L999`), `renderBattleInspectOverlay` (`L1040`, 勝敗遷移時自動クローズ), `buildSingleLineLogRow` (`L1089`), `syncBattleLogs` (`L1173`), `updateBattleDpsDom` (`L1197`), `syncBattleHud` (`L1221`)
- `L1256-L1653`: **編成＆プリセット6枠** `renderParty`, `renderPartyTop`（スクロール維持、非ネストボタン、装備サマリーストリップ、能力/技/シナジー切替）
- `L1654-L2124`: **装備・一括売却・自動売却** `renderEquip`, `renderEquipTop`（1行6キャラ切替バー、開閉式 `絞込` ドロワー、現在装備比較＆6能力差分）
- `L2125-L2291`: **交換所** `renderExchange`, `renderExchangeTop`（スクロール維持、4部位収集進捗、異界メダル専用）
- `L2292-L2532`: **図鑑（5タブ）** `renderEncyclopedia`, `renderEncyclopediaTop`（燻し暗羊皮紙カード、紹介文`intro`唯一の表示場所、`white-space: nowrap` 技チップ）
- `L2533-L2831`: **ヘルプ＆設定・データ管理** `renderMenu`, `renderMenuTop`（スクロール完全維持インプレース更新、`%`＋`-5%/+5%`＋枠内スライダー＋`音ON/消音中`、進行度バー、保存/復元/削除）
- `L2832-L2888`: `tick(dt, clockSec)`（60fps戦闘・行動順タイムライン・ゲージ同期・プレビュー更新＆勝利/シームレス自動周回遷移）

### `js/main.js` (81行) — `window.SLOPPERS.APP`
- `L11-L65`: `boot`（SafeArea初期化・音声アンロック・セーブ＆アセット並列読込・起動即ホーム・SW条件付き登録・60fps `rAF`ループ）
- `L67-L74`: `G.APP`（`getSave`, `replaceSave`）
