# Sloppers コード地図（CODE_MAP）

> **目的**: 必要なファイル・行番号へ即座にアクセスし、全コード読み込みによるトークン消費を抑えるための詳細マップ。コード変更時は該当行範囲を必ず更新すること。
> **総ファイル数**: **76ファイル**（上限100以内：アプリ/PWA 15 ＋ アセット 58 ＋ ドキュメント 3）

---

## 1. ディレクトリ構成とファイル一覧
- ルート (`sloppers/`): `index.html`, `manifest.webmanifest`, `sw.js` (3)
- スタイル (`css/`): `style.css` (1)
- ロジック (`js/`): `config.js`, `data_units.js`, `data_world.js`, `security.js`, `audio.js`, `assets.js`, `battle_engine.js`, `battle_renderer.js`, `ui_widgets.js`, `ui_screens.js`, `main.js` (11)
- アセット (`assets/`):
  - `sprites/` (12): `heroes_foot_atlas.png` (8体×48×48×13F), `heroes_bike_atlas.png` (6体×72×56×13F), `heroes_mount_atlas.png` (6体×72×56×13F), `enemy_slime_atlas.png` (6属性×32×32×8F), `enemy_{human,dragon,god,fairy,beast,machine}_atlas.png` (各6属性×48×48×8F), `boss_big_slime.png` (80×72×8F), `bosses_new_atlas.png` (5ボス×112×96×8F)
  - `vfx/` (5): `vfx_elem_atlas.png` (6属性×48×48×6F), `vfx_ult_core64_atlas.png` (2種×64×64×8F), `vfx_ult_core112_atlas.png` (3種×112×64×8F), `vfx_ult_core128_atlas.png` (4種×128×72×8F), `vfx_ult_new_atlas.png` (新キャラ14種×128×72×8F)
  - `ui/` (31): `ui_panel_{lg,md,sm,strip,log,parchment,slate,crimson,victory,ability,synergy,filter}.png`, `ui_card_item{,_sel}.png`, `ui_btn_{primary,secondary,emerald,cobalt,sm,pill,pill_act,nav}.png`, `ui_tab_sub{,_act}.png`, `ui_gauge_{hp,break,act,boss}.png`, `ui_slot_icon.png`, `ui_badge{,_variants}.png`
  - `icons/` (4): `game_icons.png` (56個×16px横並び・896×16px), `icon-{180,192,512}.png`
  - `bg/` (6): `bg_area{1..6}.png` (各256×256 4層シームレス)
- ドキュメント (`docs/`): `SPEC_RULES.md`, `CODE_MAP.md`, `NEXT_PROMPT.md` (3)

---

## 2. ファイル別・行番号マップ（全15ソースファイル）

### `index.html` (46行)
- `L5`: 厳格CSP（`default-src 'none'`, `script-src 'self'`, `style-src 'self'`）
- `L6-L15`: iOS Safari / PWA メタタグ（`apple-mobile-web-app-status-bar-style="black"`）・`manifest.webmanifest`・ホームアイコン
- `L19`: `.ios-statusbar-fix`（旧キャッシュPWA時の上部ぼやけ抑止固定レイヤー）
- `L20-L31`: `#app-shell`（`#safe-top` / `#game-stage` [`#top-zone`, `.stage-divider`, `#bottom-zone`] / `#safe-bottom`）＆ `#toast-layer`
- `L33-L43`: 依存順 `<script defer>` 読み込み（`file://` & HTTP共通）

### `manifest.webmanifest` (33行) / `sw.js` (135行)
- `sw.js L3-L77`: `CACHE_NAME`（現在 `sloppers-shell-v12`）・全72アプリ＆統合アトラスアセット `PRECACHE_URLS`（`'./'` なし）
- `sw.js L79-L135`: `install`（`fetch(new Request(u, { cache: 'reload' }))`＋`Promise.allSettled` でHTTPキャッシュ汚染ゼロ）/ `activate`（旧キャッシュ削除＋`clients.claim()`）/ `fetch`（HTML・CSS・JS・マニフェスト＝Network-First、画像＝現在 `CACHE_NAME` 限定 Cache-First）

### `css/style.css` (1953行)
- `L1-L97`: `:root` SafeArea変数＆カラー変数・フォント統一（`--font-ui` BIZ UDPGothic/Meiryo優先・基本 `font-weight: 600`）、全要素 `touch-action: manipulation` リセット、`.ios-statusbar-fix`、`.safe-probe`
- `L98-L188`: `.app-shell`、後置 `@media (display-mode: standalone)`（`var(--app-h, 100vh)` ＆ `#safe-top` 固定化）、`.safe-bar-top/bottom`、`.game-stage`（430px枠）
- `L189-L244`: `.top-zone`（`pointer-events: none`）, `.stage-divider`, `.bottom-zone`, `.bottom-nav`
- `L245-L352`: 四辺均一9スライス `border-image` パネル12種（`.panel-lg/md/sm/strip/log/parchment/slate/crimson/victory/ability/synergy/filter`）
- `L353-L745`: 真9スライス・コンパクトボタン体系（`.btn-sprite`, `.btn-primary/secondary/emerald/cobalt/tab[29px]/pill[28px]/filter-bar-btn[29px]`, `.btn-h-cta[36px]/ctrl[34px]/row[30px]`, `.roster-assign-btn[78×30px]`）、4状態 `.btn-nav`、リストカード、横11種/4種バッジ、性別タグ `.gender-tag`、56枠アイコン `.g-icon` (`5600% 100%`)
- `L746-L812`: 右寄せ10pxレーン＋4px真鍮つまみ独立Canvasスクロールバー（`.sbox-outer/grid/viewport/lane/canvas`）
- `L813-L919`: 共通ユーティリティ（`.tnum`, `.txt-xs/sm/md/lg`、装飾見出し `.sec-hdr`、等幅 `.sub-tabs`、均等フィルタグリッド `.filter-grid-2..7`）
- `L920-L1108`: 上半分閲覧UI部品（`.top-header`, `.preview-canvas-wrap`, `.sprite-stage-box`, `.stat-grid`, `.res-grid`, `.intro-box`, `.home-drop-grid`, `.progress-bar-bg`）
- `L1109-L1953`: 戦闘UI（`.turn-order-wrap`, `.battle-action-ticker`, `.boss-hud`, **統一9スライスゲージ** `.gauge-frame-boss/hp/brk/act`, 不透明 `.top-inspect-overlay`, 王金 `.top-result-overlay` ＆ `.result-drops-grid`, `.repeat-live-banner`, 2列ラップ `.status-icon-row`, `.battle-ctrl-bar`）、縦積み4枠デッキ `.party-bar`/`.party-slot-btn`、`.growth-grid`、`.ability-card`、`.synergy-grid`、**20体対応装備セレクタ＆4×5ドロワー** `.equip-hero-nav`/`.equip-hero-drawer`/`.party-slot-pip`/`.mini-face-cv`/`.list-face-cv` (`L1627-L1733`)、省スペース音量 `.vol-compact-row` (`L1735`)、16px入力欄、iPhone SE 短画面保護 `@media (max-height: 680px)` (`L1833`・BOSS2行チップ完全収容対応)、中央トースト `.toast-layer` (`L1922`)

### `js/config.js` (365行) — `window.SLOPPERS.CONFIG`
- `L7-L62`: マスター順序配列 `ELEMENTS`, `RACES`, `CLASSES`, `GENDERS`, `EQUIP_SLOTS`, `QUALITIES`, `STAT_KEYS`, `STAT_LABELS`
- `L63-L148`: 状態異常8種 `STATUS_DEFS`, `BUFF_LABELS`, `ICON_COUNT = 56`, `BUFF_ICON_MAP`（28〜39）, `UI_ICONS`（40〜55）
- `L149-L170`: `getElementMultiplier`, 各種 `Map` ルックアップ表（`GENDER_MAP` 含む）
- `L171-L204`: `compareUnitOrder`, `compareEquipOrder`
- `L205-L254`: `getStageQuestBase`, `getHeroStageCaps`, `getHighestClearedStage`, `getStatUpChance`, `calcUnitPower`
- `L255-L365`: 多段統合アトラス対応 `SPRITE_META`（`SPRITES_META` 全68種：`row`・精密 `faceRect` 付、および `VFX_META` 全29種）＆ エクスポート

### `js/data_units.js` (1566行) — `window.SLOPPERS.UNITS`
- `L11-L1140`: `HEROES`（全20体：初期6体 `L13-L342` ＋ バイク新5体 `L344-L630` ＋ 馬乗り新5体 `L631-L914` ＋ 徒歩新4体 `L915-L1140`；全キャラ `tendency` 合計+10・固有アビリティ2種・3スキル・専用技3 VFX）
- `L1142-L1448`: `ENEMIES`（全48体・全敵性別 `unknown`：`RACE_ENEMY_SPECS` 6種族×6属性自動生成 `L1152-L1231` ＋ 6属性スライム `L1233-L1318` ＋ エリア固有BOSS全6体 `L1320-L1447` [`boss_big_slime`, `boss_crimson_dragon`, `boss_mist_spirit`, `boss_masked_sage`, `boss_steam_colossus`, `boss_astral_god`]）
- `L1450-L1566`: `SYNERGIES`（編成シナジー全17種：既存10種＋性別3種＋種族4種）＆ エクスポート

### `js/data_world.js` (307行) — `window.SLOPPERS.WORLD`
- `L10-L71`: `ALL_QUALITIES`, `AREAS`（6エリア定義：各 `bossId` ＋ 7〜8種一般敵 `pool`）
- `L73-L134`: `EQUIP_SETS`（8セット：エリア6種＋交換所限定UR2セット）
- `L136-L189`: `EQUIP_TEMPLATES`（全32種）
- `L191-L215`: `getEquipStats`, `getStageQualityWeights`
- `L216-L281`: 全60ステージ生成（ステージ別3体サブプール＋X-10 WAVE4 各エリア固有BOSS単独出現）
- `L283-L307`: `EXCHANGE_ITEMS` ＆ エクスポート

### `js/security.js` (509行) — `window.SLOPPERS.SECURITY`
- `L17-L84`: 純JS FIPS 180-2 `sha256Hex`
- `L85-L141`: `sanitizePlain`, `safeParseJson`, 数値クランプ
- `L142-L214`: `createDefaultSave`（全20体初期化）
- `L215-L369`: `validateAndRepairSave`（旧6体セーブ→20体自動移行互換）
- `L370-L509`: SHA-256署名エンベロープ、IndexedDB＋localStorage二重スロット保存、`export/import/reset`

### `js/audio.js` (358行) — `window.SLOPPERS.AUDIO`
- `L25-L98`: `ensureContext`（`navigator.audioSession.type = 'ambient'`）, `applyVolumes`（0%無音）, `unlock`
- `L99-L358`: 3曲ループBGM `playBgm`, 16種SE `playSe`, iOS復帰処理

### `js/assets.js` (176行) — `window.SLOPPERS.ASSETS`
- `L13-L176`: URL重複読込排除 `loadAll`、多段アトラス `row` 対応（`sy = (meta.row || 0) * fh`）の `drawSpriteFrame`（局所ティント）・`drawDissolveFrame`（Bayer 4×4ディゾルブ）・`drawVfxFrame`

### `js/battle_engine.js` (1522行) — `window.SLOPPERS.BATTLE`
- `L9-L112`: `getActiveSynergies`, `getHeroSetCounts`, `computeHeroBuild`（常時パッシブアビリティ反映含む）, `computePartyPower`
- `L113-L230`: `makeAllyUnit`, `makeEnemyUnit`
- `L231-L331`: バフ/状態異常ヘルパー、`setActionFeed`, `pushEvent`, `forecastTurnOrder`
- `L332-L438`: `createBattle`（開幕アビリティ：セドリック/ルシアン/ヴェール）, `spawnWave`（WAVE開始：シズク/ソラ）
- `L439-L535`: フルオートAI `chooseSkill`（プリースト2名/挑発ナイト3名/ルシアン対応）, `chooseTargets`（`self`・`allyAll`・`all`・`area`・`single`）
- `L536-L936`: `resolveHit`（全20キャラ固有アビリティ＆全6ボスHP50%未満固有フェーズ発動）, `applyBreakDamage`, `resolveSupportEffects`（ハルカ解除加速・セリナ回復連動障壁）
- `L937-L1085`: `resolveSkillVfxKey`, `stepBattle`（60fpsゲージ＆進行制御）
- `L1086-L1379`: `beginUnitTurn`（ハルカ弱者回復・ガロン毎行動回復＆弱体解除）, `stepActiveAction`, `checkWaveResolution`
- `L1380-L1522`: `applyBattleVictoryRewards`, `getStageGrowthHeadroom` (`L1490`)

### `js/battle_renderer.js` (1169行) — `window.SLOPPERS.RENDERER`
- `L16-L180`: 5×7ピクセルフォント＆HiDPI 2xゴシックキャッシュ
- `L181-L253`: HiDPI 2xカットインバナーキャッシュ
- `L254-L275`: `drawParallaxBg`（4層シームレス）
- `L276-L876`: `createBattleRenderer`（バイク/騎乗4体対応縦間隔 `0.71/0.78/0.87/0.96`・スライム限定弾性スプリング・112×96ボス適正スケール・技名タグ最大2件整理・カットイン・パーティクル・シームレスフェード）
- `L877-L1057`: `createTurnOrderRenderer`（多段アトラス `row` 対応顔チップ60fps行動順タイムライン）
- `L1058-L1169`: `renderStagePreview`（エリア別実ボス描画対応）, `renderSpriteShowcase`（112×96ボス収容対応）, `renderFacePortrait`（多段アトラス `row` 対応）

### `js/ui_widgets.js` (410行) — `window.SLOPPERS.UI`
- `L9-L94`: 安全DOM生成 `el`, `clearNode`, `makeIcon`, `makeElemBadge`, `makeQualityBadge`, `makeStdBadge`, `makeGenderTag`
- `L95-L113`: `showToast`, `clearToasts`
- `L114-L275`: 右寄せ10pxレーン＋4px真鍮つまみCanvasスクロールバー `createScrollBox`
- `L276-L410`: `patchSelectionInPlace`, `initSafeAreaAndTouchGuards`, `formatDelta`

### `js/ui_screens.js` (3508行) — `window.SLOPPERS.SCREENS`
- `L8-L105`: `makeSecHdr`, `NAV_ITEMS`, `HELP_TOPICS`（全8項目・全6ボス＆アビリティ対応・メタ発言ゼロ）
- `L106-L250`: UI状態、`init` (`L169`), `setSave`, `switchScreen`, `renderNav`, `renderScreen`
- `L251-L481`: **出撃（ホーム）** `renderHome`, `renderHomeTop`（エリア踏破 `X/10`・最大4チップ出現敵・実ボスプレビュー・36px統一CTA）
- `L482-L1280`: **戦闘画面** `startBattle`, `renderBattleScreen`, `rebuildBattleTabs`, `rebuildBattleControls`, `renderBattleResultOverlay`, `rebuildBattleTabBody`, `buildBattleUnitCard`, `updateBattleUnitCards`, `syncBattleGauges60fps`, `renderBattleInspectOverlay`, `syncBattleActionTicker`, `syncBattleHud`
- `L1281-L1851`: **編成＆プリセット6枠** `renderParty`, `renderPartyTop`（縦積み4枠顔デッキ、20体リスト顔アイコン＋折りたたみ種族/属性絞込、5等分上表示切替、制覇済最高成長上限常時表示、全17シナジー自動ページ送り）
- `L1852-L2511`: **装備・一括売却・自動売却** `renderEquip`, `renderEquipTop`（**20体セレクタバー＋4×5折りたたみドロワー＆編成枠番号 `1..4` バッジ**、9スライス絞込バー排他開閉、自動売却サマリー連動）
- `L2512-L2715`: **交換所** `getExchangeList`, `renderExchange`, `renderExchangeTop`
- `L2716-L3140`: **図鑑（5タブ）** `getEncyclopediaItems`, `renderEncyclopedia`, `renderEncyclopediaTop`（全20キャラ/42一般敵/6ボス顔アイコン、種族・属性折りたたみ絞込、敵の主な出現エリア自動表示、1行長名BOSS見出し）
- `L3141-L3435`: **設定・データ＆ヘルプ** `renderMenu`, `renderMenuTop`
- `L3436-L3508`: `tick(dt, clockSec)`

### `js/main.js` (93行) — `window.SLOPPERS.APP`
- `L11-L75`: `boot`（SafeArea・音声・並列ロード・起動即ホーム・SW `{ updateViaCache: 'none' }`＋`reg.update()`＋`controllerchange` 1回自動リロード・60fps `rAF`ループ）
- `L77-L85`: `G.APP`（`getSave`, `replaceSave`）
