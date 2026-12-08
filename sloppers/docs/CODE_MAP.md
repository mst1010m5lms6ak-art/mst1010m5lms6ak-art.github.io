# Sloppers コード地図（CODE_MAP）

> **目的**: 必要なファイル・行番号へ即座にアクセスし、全コード読み込みによるトークン消費を抑えるための詳細マップ。コード変更時は該当行範囲を必ず更新すること。
> **総ファイル数**: **82ファイル**（上限100以内：アプリ/PWA 15 ＋ アセット 64 ＋ ドキュメント 3）

---

## 1. ディレクトリ構成とファイル一覧
- ルート (`sloppers/`): `index.html`, `manifest.webmanifest`, `sw.js` (3)
- スタイル (`css/`): `style.css` (1)
- ロジック (`js/`): `config.js`, `data_units.js`, `data_world.js`, `security.js`, `audio.js`, `assets.js`, `battle_engine.js`, `battle_renderer.js`, `ui_widgets.js`, `ui_screens.js`, `main.js` (11)
- アセット (`assets/`):
  - `sprites/` (14): `hero_{cedric,aria,shizuku,haruka,claris,ren}.png`, `slime_{fire,water,wind,light,dark,none}.png`, `boss_big_slime.png`, `sprites_meta.json`
  - `vfx/` (15): `vfx_elem_{fire,water,wind,light,dark,none}.png`, `vfx_ult_cedric_{1,2}.png`, `vfx_ult_shizuku_{1,2,3}.png`, `vfx_ult_{ren,aria,haruka,claris}.png`
  - `ui/` (25): `ui_panel_{lg,md,sm,strip,log,parchment,slate,crimson}.png`, `ui_card_item{,_sel}.png`, `ui_btn_{primary,secondary,emerald,cobalt,sm,pill,nav}.png`, `ui_tab_sub.png`, `ui_gauge_{hp,break,boss}.png`, `ui_slot_icon.png`, `ui_badge{,_variants}.png`, `ui_scroll_parts.png`
  - `icons/` (4): `game_icons.png` (28個×16px横並び), `icon-{180,192,512}.png`
  - `bg/` (6): `bg_area{1..6}.png` (各256×256 4層シームレス)
- ドキュメント (`docs/`): `SPEC_RULES.md`, `CODE_MAP.md`, `NEXT_PROMPT.md` (3)

---

## 2. ファイル別・行番号マップ（全15ソースファイル）

### `index.html` (44行)
- `L5`: 厳格CSP（`default-src 'none'`, `script-src 'self'`, `style-src 'self'`）
- `L6-L15`: iOS Safari / PWA メタタグ・`manifest.webmanifest`・ホームアイコン
- `L19-L30`: `#app-shell`（`#safe-top` / `#game-stage` [`#top-zone`, `.stage-divider`, `#bottom-zone`] / `#safe-bottom`）＆ `#toast-layer`
- `L32-L42`: 依存順 `<script defer>` 読み込み（`file://` & HTTP共通）

### `manifest.webmanifest` (33行) / `sw.js` (116行)
- `sw.js L3-L83`: `CACHE_NAME`・全アプリ＆アセット `PRECACHE_URLS`（新規アセット追加時はここも追記）
- `sw.js L85-L115`: `install` / `activate`（旧キャッシュ削除）/ `fetch`（同一オリジンキャッシュ優先＋オフラインフォールバック）

### `css/style.css` (1117行)
- `L1-L78`: `:root` SafeArea変数＆鍛鉄・生成り・真鍮カラー変数、基本リセット
- `L79-L137`: `.app-shell`, `.safe-bar-top/bottom`（2px真鍮境界線）, `.game-stage`（430pxポートレート枠）
- `L138-L193`: `.top-zone`（`pointer-events: none`）, `.stage-divider`, `.bottom-zone`, `.bottom-nav`
- `L194-L268`: 9スライス `border-image` パネル群（`.panel-lg/md/sm/strip/log/parchment/slate/crimson`）
- `L269-L507`: 横4状態スプライトボタン（`.btn-sprite`, `.btn-primary/secondary/emerald/cobalt/sm/tab/nav`, `.pill-btn`, `.area-grid`）、リストカード（`.list-card`）、横11種バッジ（`.badge-var`）、標準バッジ（`.badge-std`）、アイコン（`.g-icon`）
- `L508-L593`: 枠被りゼロ・ドラッグ可能カスタム細スクロールバー（`.sbox-outer/grid/viewport/track/rail/thumb`、`ui_scroll_parts.png`）
- `L594-L627`: 共通ユーティリティ（`.tnum`, `.row`, `.col`, `.sub-tabs`, `.filter-bar`）
- `L628-L769`: 上半分閲覧UI部品（`.top-header`, `.preview-canvas-wrap`, `.sprite-stage-box`, `.stat-grid`, `.res-grid`, `.intro-box`, `.enemy-preview-chip`, `.progress-bar-bg`）
- `L770-L1117`: 戦闘UI（`.turn-order-bar`, `.boss-hud`, 横4状態ゲージ `.gauge-frame-*`, `.top-inspect-overlay`, `.bunit-card`, 見切れゼロ固定幅ログ `.log-row`, `.dps-row`, `.battle-ctrl-bar`）、編成スロット、スライダー、中央トースト `.toast-layer`

### `js/config.js` (253行) — `window.SLOPPERS.CONFIG`
- `L7-L55`: マスター順序配列 `ELEMENTS`, `RACES`, `CLASSES`, `EQUIP_SLOTS`, `QUALITIES`, `STAT_KEYS`, `STAT_LABELS`
- `L57-L104`: 状態異常8種 `STATUS_DEFS` ＆ バフ/デバフ表記 `BUFF_LABELS`
- `L107-L116`: `getElementMultiplier(atkElem, defElem)` 属性相性倍率
- `L119-L124`: 各種 `Map` ルックアップ表
- `L128-L143`: `compareUnitOrder(a, b)`（一般/BOSS→属性→種族→クラス→五十音）
- `L146-L158`: `compareEquipOrder(a, b)`（一般/EVENT→部位→入手最速順→品質降順）
- `L162-L186`: `getStageQuestBase`, `getHeroStageCaps`, `getStatUpChance`（ステージ成長上限＆漸減確率）
- `L189-L198`: `calcUnitPower(stats)` 戦闘力計算
- `L201-L234`: `SPRITE_META`（スプライト＆VFXフレーム定義・`file://`互換埋め込み）

### `js/data_units.js` (456行) — `window.SLOPPERS.UNITS`
- `L11-L272`: `HEROES`（初期6体：基礎値・成長傾向・耐性・図鑑専用`intro`・3スキル）
  - `L12`: セドリック / `L57`: シズク / `L97`: ハルカ / `L144`: アリア / `L184`: クラリス / `L230`: レン
- `L277-L377`: `ENEMIES`（6属性一般スライム 2スキル ＋ `L363` BOSS `でかスライム` 3スキル）
- `L382-L443`: `SYNERGIES`（編成シナジー10種）

### `js/data_world.js` (266行) — `window.SLOPPERS.WORLD`
- `L10-L59`: `AREAS`（6エリア定義：背景キー・出現スライム・セットID・ドロップ品質帯）
- `L65-L115`: `EQUIP_SETS`（7セット：エリア6種＋交換所UR `set_exchange_ur` の2箇所/4箇所効果）
- `L121-L163`: `EQUIP_TEMPLATES`（全28種：エリア装備24種＋交換所UR4種、図鑑専用`intro`含む）
- `L170-L179`: `getEquipStats(tplId, qualityId)` 品質倍率固定性能計算
- `L183-L240`: 全60ステージ（`1-1`〜`6-10`）決定論的生成、敵スケール＆`recPower`算出
- `L244-L251`: `EXCHANGE_ITEMS` 交換所ラインナップ

### `js/security.js` (508行) — `window.SLOPPERS.SECURITY`
- `L17-L79`: 純JS FIPS 180-2 `sha256Hex(str)`（`file://`完全対応）
- `L83-L137`: `sanitizePlain`（プロトタイプ汚染防御）, `safeParseJson`, 数値クランプ
- `L142-L212`: `createDefaultSave()` 初期セーブ生成
- `L214-L364`: `validateAndRepairSave(raw)` 全スキーマ・整合性・範囲検証
- `L369-L494`: `wrapEnvelope`/`unwrapEnvelope`（SHA-256署名）、IndexedDB＋localStorage二重スロット `saveGame`/`loadGame`、`exportSaveString`/`importSaveString`/`resetSave`

### `js/audio.js` (356行) — `window.SLOPPERS.AUDIO`
- `L25-L94`: `ensureContext`（`DynamicsCompressorNode`・共通ノイズバッファ・`audioSession='playback'`）, `applyVolumes`, `unlock`
- `L99-L238`: 3曲ループBGM（`hub`/`battle`/`boss`）25ms先読みスケジューラ `playBgm`
- `L243-L323`: 純生成SE 16種 `playSe`
- `L325-L347`: `visibilitychange` / `pagehide` / `pageshow` / iOS `interrupted` 復帰処理

### `js/assets.js` (164行) — `window.SLOPPERS.ASSETS`
- `L13-L57`: `ensureScratch`, `loadAll`（全PNGを`new Image()`で`file://`互換一括読込）
- `L64-L100`: `drawSpriteFrame`（局所`source-atop`ティント対応・被弾ドット不使用）
- `L102-L143`: `drawDissolveFrame`（Bayer 4×4ディゾルブ撃破演出・死亡ドット不使用）
- `L145-L153`: `drawVfxFrame`

### `js/battle_engine.js` (1159行) — `window.SLOPPERS.BATTLE`
- `L9-L105`: 共通ステータス計算 `getActiveSynergies`, `getHeroSetCounts`, `computeHeroBuild`, `computePartyPower`
- `L109-L214`: 戦闘ユニット生成 `makeAllyUnit`, `makeEnemyUnit`（敵HP・攻防スケール）
- `L219-L260`: バフ・状態異常・実効速度ユーティリティ
- `L265-L318`: ログ記録 `pushLog`、イベント発行 `pushEvent`、行動順予測 `forecastTurnOrder`
- `L323-L397`: `createBattle`, `spawnWave`（WAVE間移動→遭遇、WAVE4ボス単独出現）
- `L402-L480`: フルオートAI `chooseSkill`, `chooseTargets`（回復/解除/挑発/BREAK優先）
- `L485-L710`: `resolveHit`（双曲線防御・属性相性・耐性・BREAK・ボスCC→BREAK変換）, `applyBreakDamage`, `resolveSupportEffects`
- `L715-L723`: `resolveSkillVfxKey`（範囲対象数1〜3体に応じた技3VFX動的選択）
- `L728-L1038`: `stepBattle`（60fps更新・移動中スクロール／戦闘中停止・1体ずつ逐次行動）, `beginUnitTurn`, `stepActiveAction`（カットイン→タメ→多段ヒット→終了）, `checkWaveResolution`
- `L1043-L1145`: `applyBattleVictoryRewards`（ランダム能力成長・異界メダル・ドロップ＆安全自動売却）, `getStageGrowthHeadroom`

### `js/battle_renderer.js` (663行) — `window.SLOPPERS.RENDERER`
- `L16-L70`: オフスクリーン文字キャッシュ `getCachedTextCanvas`, `getCutInBanner`（フレーム内`fillText`ゼロ）
- `L76-L109`: `AREA_HORIZON`, `BG_BANDS`, `drawParallaxBg`（4層シームレス・空継ぎ目ゼロ）
- `L114-L257`: `createBattleRenderer`（パーティクルプール・リサイズ・隊列配置 `layoutUnits`・重なり防止ポップアップ `consumeEvents`）
- `L259-L420`: `drawUnit`（接地影・ボス足元リング・弾性スライム物理・滑らかHP/BREAKバー・状態アイコン）, `drawActionLink`（誰が誰を狙うか破線アーク）
- `L424-L513`: `drawCutIn`（斜めスリット `Path2D`・スピード線・拡大キャラ攻撃ポーズ・筆致技名バナー・非フラッシュ非揺れ）
- `L515-L655`: `render`, `renderStagePreview`（拠点ジオラマ）, `renderSpriteShowcase`（編成/図鑑アニメ表示）

### `js/ui_widgets.js` (315行) — `window.SLOPPERS.UI`
- `L9-L82`: 安全DOM生成 `el`（`innerHTML`ゼロ）, `clearNode`, `makeIcon`, `makeElemBadge`, `makeQualityBadge`, `makeStdBadge`
- `L87-L101`: `showToast`, `clearToasts`
- `L106-L227`: カスタム細ドラッグスクロールバー `createScrollBox`, スクロール位置維持選択 `patchSelectionInPlace`
- `L232-L298`: `initSafeAreaAndTouchGuards`（iOS SafeAreaプローブ・PWAコールドスタート補正・ダブルタップ/ピンチ防止）, `formatDelta`

### `js/ui_screens.js` (2455行) — `window.SLOPPERS.SCREENS`
- `L8-L74`: `NAV_ITEMS`（6タブ）, `HELP_TOPICS`（メタ表現ゼロの詳細ヘルプ7項目）
- `L79-L207`: UI状態管理、`init`, `setSave`, `switchScreen`（戦闘中ロック）, `renderNav`, `renderScreen`
- `L212-L371`: **出撃（ホーム）** `renderHome`, `renderHomeTop`（6エリア全称3×2、出現敵チップ、成長余地、ジオラマ）
- `L376-L981`: **戦闘画面** `startBattle`, `renderBattleScreen`, `rebuildBattleTabs/Controls/TabBody`, `buildBattleUnitCard`, `updateBattleUnitCards`, `renderBattleInspectOverlay`, `syncBattleLogs`, `renderBattleDps`, `syncBattleHud`
- `L986-L1328`: **編成＆プリセット6枠** `renderParty`, `renderPartyTop`（能力/技/シナジー切替、ステージ上限比較）
- `L1333-L1766`: **装備・一括売却・自動売却** `renderEquip`, `renderEquipTop`（装備前後戦闘力差分、セット進捗）
- `L1771-L1910`: **交換所** `renderExchange`, `renderExchangeTop`（4部位収集状況＆進捗ゲージ）
- `L1915-L2166`: **図鑑（5タブ）** `renderEncyclopedia`, `renderEncyclopediaTop`（羊皮紙カード・紹介文`intro`唯一の表示場所・技一覧）
- `L2171-L2397`: **ヘルプ＆設定・データ管理** `renderMenu`, `renderMenuTop`（音量・速度・演出・保存/復元/削除）
- `L2402-L2447`: `tick(dt, clockSec)`（60fps戦闘・プレビュー更新＆勝利/自動周回遷移）

### `js/main.js` (82行) — `window.SLOPPERS.APP`
- `L11-L65`: `boot`（SafeArea初期化・音声アンロック・セーブ＆アセット並列読込・起動即ホーム・SW条件付き登録・60fps `rAF`ループ）
- `L67-L74`: `G.APP`（`getSave`, `replaceSave`）
