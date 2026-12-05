# 異界超越 — コード＆アセット地図（`CODE_MAP.md`）

> 改修時に全ファイルを読まず、該当ファイル・該当行へ直接アクセスしてトークンを節約するための索引地図です。
> **総ファイル数**: コード/設定 37 ＋ アセットPNG 21 ＋ docs 3 ＝ **61 / 100**（最終更新: 2026-12-05 / SW `ikai-chouetsu-v1-2-1`）

---

## 1. 目的別クイック逆引き

| やりたいこと | 最初に見るファイル |
|---|---|
| キャラ追加・スキル倍率・☆7ツリー調整 | `js/data/characters.js` / `js/data/assets_meta.js` |
| 通常敵・頭目追加・火力/HP/耐性調整 | `js/data/enemies.js` / `js/data/bosses.js` |
| 装備・セット効果・品質倍率・OP拡張（`opts: []`） | `js/data/equipment.js` / `js/data/constants.js` / `js/battle/formulas.js` / `js/core/state.js` |
| 将来システム「超越」の追加 | `js/data/constants.js` / `js/core/state.js` / `js/battle/formulas.js` / `js/ui/tab_party.js` |
| 陣形・シナジー追加 | `js/data/formations.js` / `js/data/synergies.js` |
| エリア・イベント・塔・レイド・総力戦・交換所調整 | `js/data/areas_events.js` |
| 戦闘バランス・ダメージ式・BREAK・総力戦加速 | `js/battle/formulas.js` / `js/battle/engine.js` |
| 背景パノラマ（480px）・環境粒子・テーマ追加 | `js/battle/background.js` |
| 戦闘HUD・ボスバー・状態バッジ・ポップアップ表示 | `js/battle/renderer.js` / `js/battle/engine.js` |
| SafeArea・上下分割・カットイン・トースト・SW更新バー | `css/reset_safearea.css` / `css/layout.css` / `index.html` |
| 装備枠・スクロールバー・異形ボタン・絞込ドロワー | `css/components.css` / `js/core/util.js` |
| セーブ/署名/改ざん検知/旅の記録/オフライン帰還 | `js/core/security.js` / `js/core/storage.js` / `js/core/state.js` |
| 効果音（SEシンセ・音量・リミッター） | `js/core/audio.js` / `js/ui/tab_settings.js` |
| キャッシュ更新（PWA/オフライン） | `sw.js`（`CACHE_NAME` バンプ必須） |

---

## 2. コード＆設定ファイル詳細（全 37 ファイル・実測行番号）

| ファイル | 行数 | 役割 |
|---|---:|---|
| `PrivacyInfo.xcprivacy` | 30 | iOS App Store 提出用プライバシーマニフェスト（トラッキング・収集なし） |
| `css/components.css` | 705 | 素材ベースUI部品（`32×32`/`20×20` 厳密整数倍装備枠 / ドラッグ可能極細スクロールバー / 用途別異形ボタン / 絞込ドロワー / 詳細チップ） |
| `css/layout.css` | 350 | 上下2分割グリッド（上44% `pointer-events: none` / 真鍮仕切り / 下56% 操作盤 / スリムカットイン / ピルトースト / SW更新バー） |
| `css/reset_safearea.css` | 141 | リセット CSS・`--app-vh`・上下 SafeArea 境界・iOS 26/27 ぼかし防止帯 |
| `css/theme.css` | 102 | カラー・品質色・属性色・文字サイズ3段階（`font-sm/md/lg`）・ピクセルフォント指定 |
| `index.html` | 121 | アプリ本体エントリー（Strict CSP / SafeArea 枠 / 上半分閲覧専用 Canvas / 下半分操作盤 / defer スクリプト読込） |
| `js/battle/background.js` | 624 | HD-2D 4層シームレス視差背景（16帯空・2層山脈＋霞・`480px` 非反復パノラマ・凹凸樹冠・軽量環境粒子・全27テーマ） |
| `js/battle/engine.js` | 1390 | 完全フルオート純CT戦闘エンジン（同時攻撃禁止・千鳥配置・BREAK・CC逓減・奥義カットイン分離・連撃アンカーポップアップ・周回累計・MVP活躍度・次戦反映スナップショット） |
| `js/battle/formulas.js` | 338 | 能力計算・装備/セット/陣形/シナジー/☆7ツリー補正・AV計算・ダメージ計算（`Number.isFinite` ガード）・敵/ボス成長曲線 |
| `js/battle/renderer.js` | 534 | 60fps 2層 Canvas 描画（行動順・ボスグランドバー＆強撃予兆・種別アイコン付きスキル帯・丸盾/逆三角/六角状態バッジ・省電力モード） |
| `js/core/audio.js` | 237 | Web Audio 自作シンセ効果音（SE専用・BGMなし・大きめ基準音量＋リミッター・0〜150%） |
| `js/core/config.js` | 29 | 定数設定（バージョン・スキーマ版・最大星・装備袋上限600・プリセット16・帰還報酬24h・DPR上限） |
| `js/core/security.js` | 194 | 純JS SHA-256・プロトタイプ汚染/深さ制限付き安全 JSON パーサ・署名付き封筒（旅の記録） |
| `js/core/state.js` | 1137 | 全ゲーム状態管理・検証/ハイドレート・装備ドロップ/自動売却/合成/プレビュー/おまかせ装備・突破・☆7ツリー・16プリセット・闘技場生成・帰還報酬・ナビ通知ドット |
| `js/core/storage.js` | 185 | IndexedDB + localStorage 二重スロット原子的保存・破損ロールバック・未来スキーマ保護 |
| `js/core/util.js` | 420 | 安全 DOM ビルダー（`innerHTML` ゼロ）・数字なし星表示・5×7ビットマップフォント・Q6厳格並び替え・極細 `ScrollView`（`scrollTop`保持） |
| `js/data/areas_events.js` | 368 | 通常6エリア30戦場・常設8イベント24戦場（学園含む）・塔Ⅰ〜Ⅲ(各100F)・レイド6属性(3段階)・総力戦3部門・6通貨交換所 |
| `js/data/assets_meta.js` | 147 | 全21 PNG プリロード・スプライト矩形計算・VFX行マップ |
| `js/data/bosses.js` | 317 | 全26完全新規ボス定義（通常6・イベ8・塔3・レイド6・総力戦3・図鑑専用 `lore`） |
| `js/data/characters.js` | 493 | 全28キャラ定義（バイク乗り `renji` 含む・7種族×4・7クラス×4・3技・固有アビリティ・☆7ツリー3枝・図鑑専用 `lore`） |
| `js/data/constants.js` | 145 | 属性6/種族7/クラス7/品質5/装備箇所4/通貨8/状態異常/突破コスト/相性表 |
| `js/data/enemies.js` | 173 | 全24通常敵定義（虫系0・図鑑専用 `lore`） |
| `js/data/equipment.js` | 206 | 全14セット56装備定義（通常24・イベ32・2/4セット効果・固定品質個性・図鑑専用 `lore`） |
| `js/data/formations.js` | 74 | 全6陣形定義（前衛/後衛・ヘイト配分・能力補正） |
| `js/data/help_tutorial.js` | 105 | 見返せるチュートリアル（旅の案内）＆詳細な手引き（ヘルプ）本文 |
| `js/data/synergies.js` | 108 | 全22編成シナジー定義・発動判定 `evaluate()` |
| `js/main.js` | 38 | 起動ブートストラップ（状態読込・アセット並列読込・Canvas/Shell 初期化・タイトル画面なしで即戦闘開始・帰還報酬/初回案内表示） |
| `js/ui/battle_bar.js` | 193 | 下半分クイック操作バー（速度×1/2/3・自動周回ON/OFF・勝利数・戦況シート［周回累計＋MVP活躍度バー＋履歴］・再戦・次戦反映予約・帰還報酬） |
| `js/ui/shell.js` | 302 | アプリ外枠（尖塔6タブ・SafeArea ビューポート同期・下半分シート・下端ピルトースト・ナビ通知ドット・SW更新導線） |
| `js/ui/tab_codex.js` | 307 | 図鑑タブ（仲間28/敵24+頭目26/装備56/シナジー22・`lore` 紹介文の唯一の表示場所・能力UPゼロ・`詳細 ▶` チップ） |
| `js/ui/tab_equip.js` | 462 | 装備タブ（個別表示・60点段階描画・折りたたみ絞込・一括合成プレビュー確認・自動売却・一括売却プレビュー・保護/付替） |
| `js/ui/tab_party.js` | 578 | 編成タブ（コンパクト4枠＆折りたたみシナジー＆折りたたみ絞込・陣形6種・育成/突破/おまかせ装備/☆7ツリー・プリセット16枠） |
| `js/ui/tab_settings.js` | 212 | 設定タブ（手引き・旅の案内・SE音量0〜150%・カットイン・文字サイズ・なめらかさ・旅の記録控え/復元・足跡・所持品・2段階初期化） |
| `js/ui/tab_shop.js` | 118 | 交換タブ（6通貨確定交換・ガチャ0・仲間/欠片/星核/確定品質装備/金貨） |
| `js/ui/tab_sortie.js` | 464 | 出撃タブ（通常6エリア・常設8イベ・闘技場ランダムマッチ＆戦前詳細・塔Ⅰ〜Ⅲ＆自動登頂・レイド6属性・総力戦3部門） |
| `manifest.webmanifest` | 45 | PWA マニフェスト（`standalone` / `portrait` / アイコン定義） |
| `sw.js` | 121 | Service Worker（Cache-First `ikai-chouetsu-v1-2-1` / リダイレクト拒否 / ユーザー承認更新） |

### `css/components.css`（705行）
- 役割: 素材ベースUI部品（`32×32`/`20×20` 厳密整数倍装備枠 / ドラッグ可能極細スクロールバー / 用途別異形ボタン / 絞込ドロワー / 詳細チップ）
- L3: === 1. Pixel Icon Sprite Helpers (ui_icons.png 192x80 = 12x5 of 16x16) ===
- L4: `.px-ico`
- L16: `.px-ico--sm`
- L24: `.eq-ico-frame`
- L38: `.eq-ico-frame--q0`
- L39: `.eq-ico-frame--q1`
- L40: `.eq-ico-frame--q2`
- L41: `.eq-ico-frame--q3`
- L42: `.eq-ico-frame--q4`
- L44: `.eq-ico`
- L54: Unit portrait canvas
- L55: `.unit-thumb`
- L64: `.unit-thumb--xs`
- L70: `.unit-thumb--lg`
- L77: `.unit-thumb--boss`
- L85: === 2. Custom Slim Draggable ScrollView (Works on iPhone Safari/PWA, NEVER touches borders!) ===
- L86: `.sv-wrap`
- L95: `.sv-viewport`
- L114: `.sv-rail`
- L133: `.sv-track`
- L142: `.sv-thumb`
- L160: === 3. Purpose-Differentiated Buttons (Octagonal Primary / Stepped Secondary / Danger / Pill Toggle) ===
- L161: `.btn-pri`
- L162: `.btn-sec`
- L163: `.btn-danger`
- L164: `.btn-pill`
- L165: `.sub-tab-btn`
- L181: `.btn-pri`
- L191: `.btn-sec`
- L201: `.btn-danger`
- L219: `.btn-sm`
- L225: `.btn-xs`
- L232: `.btn-pill`
- L256: `.nav-btn`
- L281: `.nav-btn-label`
- L288: `.nav-badge-dot`
- L328: === 4. Distinct Surface Panels & Cards ===
- L329: Read-only info plate (flat stepped slate)
- L357: Interactive selection card (chamfered corners)
- L424: === 5. Distinct Non-Square Badges & Tags (zero monotony!) ===
- L425: Diamond tag for rarity / elements
- L467: Stars-only rarity display (NEVER digits like ☆1!)
- L488: === 6. Grid Layouts & Filter Rows ===
- L529: Smooth Progress Gauge
- L553: Formation 2x4 visual slot grid
- L595: Ability Tree (☆7+) 3-branch connector layout
- L638: Textarea for travel record backup/restore
- L691: Crisp tappable indicator chip for Codex & detail cards

### `css/layout.css`（350行）
- 役割: 上下2分割グリッド（上44% `pointer-events: none` / 真鍮仕切り / 下56% 操作盤 / スリムカットイン / ピルトースト / SW更新バー）
- L2: `.safe-top-inner`
- L11: `.brand-crest`
- L21: `.hdr-stage-title`
- L32: `.hdr-currency-bar`
- L42: `.hdr-cur-item`
- L53: `.game-main`
- L61: UPPER HALF — STRICTLY WATCH-ONLY
- L62: `.battle-stage`
- L73: `.battle-canvas`
- L81: `.battle-canvas--bg`
- L82: `.battle-canvas--fg`
- L85: `.cutin-banner`
- L124: `.cutin-inner`
- L137: `.cutin-portrait`
- L145: `.cutin-text`
- L151: `.cutin-actor`
- L159: `.cutin-skill`
- L168: `.stage-banner`
- L193: `.stage-divider`
- L203: `.stage-divider-gem`
- L214: LOWER HALF — ALL INTERACTIVE UI
- L215: `.console-area`
- L224: `.battle-quickbar`
- L235: `.tab-stage`
- L246: `.main-nav`
- L255: `.sheet-backdrop`
- L266: `.sheet-dialog`
- L278: `.sheet-header`
- L288: `.sheet-title`
- L296: `.sheet-body`
- L306: `.lower-toast`
- L334: `.sw-update-bar`

### `css/reset_safearea.css`（141行）
- 役割: リセット CSS・`--app-vh`・上下 SafeArea 境界・iOS 26/27 ぼかし防止帯
- L11: `:root`
- L27: `body`
- L41: Re-enable selection inside export/import textarea only
- L75: `.ios-pwa-status-strip`
- L89: `.app-shell`
- L103: `.safe-band`
- L112: `.safe-band--top`
- L121: `.safe-band--bottom`

### `css/theme.css`（102行）
- 役割: カラー・品質色・属性色・文字サイズ3段階（`font-sm/md/lg`）・ピクセルフォント指定
- L2: `:root`
- L68: `body`
- L77: Attribute utility tint tokens
- L78: `.el-fire`
- L79: `.el-water`
- L80: `.el-wind`
- L81: `.el-light`
- L82: `.el-dark`
- L83: `.el-neutral`
- L85: `.q-0`
- L86: `.q-1`
- L87: `.q-2`
- L88: `.q-3`
- L89: `.q-4`
- L91: `.txt-gold`
- L92: `.txt-sub`
- L93: `.txt-dim`
- L94: `.txt-ok`
- L95: `.txt-warn`
- L96: `.txt-bad`
- L97: `.num-mono`
- L99: `.is-hidden`

### `index.html`（121行）
- 役割: アプリ本体エントリー（Strict CSP / SafeArea 枠 / 上半分閲覧専用 Canvas / 下半分操作盤 / defer スクリプト読込）
- L5: Viewport & SafeArea meta
- L6: CSP meta
- L28: `<div#app-shell>`
- L30: `<header#safe-top>`
- L39: `<main#game-main>`
- L41: `<section#battle-stage>`
- L42: `<canvas#canvas-bg>`
- L43: `<canvas#canvas-fg>`
- L44: `<div#cutin-banner>`
- L46: `<canvas#cutin-portrait>`
- L48: `<div#cutin-actor>`
- L49: `<div#cutin-skill>`
- L53: `<div#stage-toast-watch>`
- L62: `<section#console-area>`
- L63: `<div#battle-quickbar>`
- L64: `<div#tab-stage>`
- L65: `<div#lower-toast>`
- L66: `<div#sheet-backdrop>`
- L67: `<div#sheet-dialog>`
- L72: `<div#sheet-body>`
- L75: `<div#sw-update-bar>`
- L84: `<footer#safe-bottom>`
- L85: `<nav#main-nav>`
- L90..L119: Classic `<script defer>` 読込順

### `js/battle/background.js`（624行）
- 役割: HD-2D 4層シームレス視差背景（16帯空・2層山脈＋霞・`480px` 非反復パノラマ・凹凸樹冠・軽量環境粒子・全27テーマ）
- L6: `var IKAI`
- L8: `var PALETTES`
- L38: `var TILE_W`
- L39: `var MID_W`
- L42: `function hexRgb(hex)`
- L46: `function mixHex(a, b, t)`
- L53: `function fillEll(ctx, cx, cy, rx, ry, col)`
- L62: `function wrapEll(ctx, cx, cy, rx, ry, col, span)`
- L68: `function paintCanopy(ctx, cx, cy, rx, ry, dk, mid, hi, span)`
- L91: `function buildThemeCache(theme, h)`
- L226: `function drawMidProps(mc, p, hy)`
- L549: `function render(ctx, w, h, theme, scrollX)`
- L574: `function renderAmbient(ctx, w, h, theme, ts, isEco)`
- L622: **export** `IKAI.BG`

### `js/battle/engine.js`（1390行）
- 役割: 完全フルオート純CT戦闘エンジン（同時攻撃禁止・千鳥配置・BREAK・CC逓減・奥義カットイン分離・連撃アンカーポップアップ・周回累計・MVP活躍度・次戦反映スナップショット）
- L7: `var IKAI`
- L11: `var BOSS_DR_TABLE`
- L50: `function makeUnit(cfg)`
- L134: `function pushLog(msg, cls)`
- L139: `function spawnPopup(u, text, color, scale, dy, anchor)`
- L171: `function spawnVfx(key, x, y, scale)`
- L181: `function spawnParticle(x, y, vx, vy, color, size, life)`
- L186: `function triggerShake(amp, dur)`
- L191: `function addStatus(target, statusId, dur, chance, attacker)`
- L248: `function upsertStatus(u, id, dur)`
- L258: `function removeStatus(u, id)`
- L262: `function cleanseNegative(u, maxCount)`
- L274: `function dispelPositive(u, maxCount)`
- L286: `function hasAliveHero(list, id)`
- L291: `function chipBreak(target, amount, attacker)`
- L318: `function snapshotAllies()`
- L349: `function spawnWave(waveIdx)`
- L425: `function assignPositions()`
- L460: `function showStageBanner(text)`
- L470: `function hideStageBanner()`
- L475: `function showCutin(unit, skill)`
- L508: `function startStage(stageObj)`
- L539: `function startArena(matchObj)`
- L554: `function aliveOf(arr)`
- L559: `function getTurnOrder(limit)`
- L581: `function chooseSkill(u)`
- L609: `function pickTargets(actor, skill)`
- L657: `function applyStartOfTurnTicks(u)`
- L723: `function tickStatusDurations(u)`
- L736: `function healUnit(target, amount, healer, silent)`
- L758: `function dealRawDamage(target, dmg, color, isCrit, attacker, tag)`
- L824: `function startNextTurn()`
- L868: `function beginAction(actor, skill, skillIdx, targets, isCounter, counterStun)`
- L913: `function executeHit()`
- L1047: `function checkWaveOrBattleEnd()`
- L1067: `function finishBattle(won)`
- L1222: `function step(rawDt)`
- L1363: `function isInAutoLoopBattle()`
- L1367: **export** `IKAI.ENGINE`

### `js/battle/formulas.js`（338行）
- 役割: 能力計算・装備/セット/陣形/シナジー/☆7ツリー補正・AV計算・ダメージ計算（`Number.isFinite` ガード）・敵/ボス成長曲線
- L4: `var IKAI`
- L7: `function addMods(dst, src)`
- L23: `function calcEquipStats(inst)`
- L54: `function calcHeroStats(st, heroId, slotIdx, formationId, activeSynergies, override)`
- L171: `function findBag(bag, uid)`
- L176: `function calcUnitPower(stat)`
- L188: `function calcPartyPower(st)`
- L198: `function calcRawArenaPower(members, formId)`
- L209: `function calcFoeStats(def, stageStars, scaleMult)`
- L234: `function getEffSpd(u)`
- L243: `function baseAV(spd)`
- L248: `function computeDamage(attacker, target, skill, opts)`
- L326: **export** `IKAI.FORMULAS`

### `js/battle/renderer.js`（534行）
- 役割: 60fps 2層 Canvas 描画（行動順・ボスグランドバー＆強撃予兆・種別アイコン付きスキル帯・丸盾/逆三角/六角状態バッジ・省電力モード）
- L6: `var IKAI`
- L10: `var LOG_W`
- L11: `var LOG_H`
- L17: `function init()`
- L34: `function resize()`
- L47: `function startLoop()`
- L53: `function stopLoop()`
- L60: `function tick(ts)`
- L76: `function drawFrame(ts)`
- L192: `function drawUnit(ctx, u, isActive, ts)`
- L249: `function drawTargetingLines(ctx, actor, skill, targets, ts)`
- L271: `function drawReticles(ctx, skill, targets, ts)`
- L291: `function drawUnitHud(ctx, u)`
- L346: `function drawStatusBadges(ctx, u, cx, y)`
- L384: `function drawTurnOrderBar(ctx, b)`
- L420: `function drawWaveAndScore(ctx, b)`
- L437: `function drawBossBar(ctx, boss, b)`
- L502: `function drawActionBanner(ctx, ab)`
- L527: **export** `IKAI.RENDERER`

### `js/core/audio.js`（237行）
- 役割: Web Audio 自作シンセ効果音（SE専用・BGMなし・大きめ基準音量＋リミッター・0〜150%）
- L4: `var IKAI`
- L14: `function setAudioSessionAmbient()`
- L22: `function ensureCtx()`
- L62: `function applyVolume()`
- L69: `function unlock()`
- L85: `function bindUnlockEvents()`
- L97: `function tone(c, type, f0, f1, dur, amp, delay)`
- L113: `function noise(c, dur, amp, freq, q, delay)`
- L132: `function play(name)`
- L223: `function setVolume(pct)`
- L230: **export** `IKAI.AUDIO`

### `js/core/config.js`（29行）
- 役割: 定数設定（バージョン・スキーマ版・最大星・装備袋上限600・プリセット16・帰還報酬24h・DPR上限）
- L4: `var IKAI`
- L6: **export** `IKAI.CONFIG`

### `js/core/security.js`（194行）
- 役割: 純JS SHA-256・プロトタイプ汚染/深さ制限付き安全 JSON パーサ・署名付き封筒（旅の記録）
- L4: `var IKAI`
- L5: `var CFG`
- L7: `var FORBIDDEN_KEYS`
- L25: `function utf8Bytes(str)`
- L44: `function sha256(str)`
- L89: `function sanitizeTree(val, depth)`
- L112: `function safeParse(raw, maxBytes)`
- L125: `function clampInt(v, min, max, fallback)`
- L133: `function safeStr(v, maxLen, fallback)`
- L139: `function sealEnvelope(schemaVersion, revision, payload)`
- L152: `function openEnvelope(raw)`
- L172: `function pickAllowed(src, allowedList)`
- L184: **export** `IKAI.SEC`

### `js/core/state.js`（1137行）
- 役割: 全ゲーム状態管理・検証/ハイドレート・装備ドロップ/自動売却/合成/プレビュー/おまかせ装備・突破・☆7ツリー・16プリセット・闘技場生成・帰還報酬・ナビ通知ドット
- L5: `var IKAI`
- L6: `var CFG`
- L7: `var SEC`
- L18: `function makeUid()`
- L23: `function createFreshState()`
- L114: `function validateAndHydrate(raw)`
- L336: `function sanitizeTreeNodes(arr)`
- L351: `function findInArr(bag, uid)`
- L356: `function scheduleSave()`
- L366: `function emit(reason)`
- L372: `function markPartyChanged()`
- L380: `function consumePendingPartyUpdate()`
- L388: `function rollDropQuality(stageStars)`
- L402: `function addEquipDrop(eqId, quality, allowAutoSell)`
- L418: `function getEquipOwner(uid)`
- L427: `function equipItem(heroId, uid)`
- L441: `function unequipSlot(heroId, slot)`
- L449: `function toggleLockEquip(uid)`
- L459: `function mergeEquipPair(baseUid, matUid)`
- L480: `function batchMergeAll()`
- L524: `function previewBatchMerge()`
- L596: `function autoEquipHero(heroId, mode)`
- L606: `function scoreItem(inst)`
- L649: `function getNavNotices()`
- L676: `function sellValue(inst)`
- L681: `function sellEquipOne(uid)`
- L692: `function previewBulkSell(maxQuality, includeEvent, maxStars)`
- L708: `function executeBulkSell(uids)`
- L730: `function grantHero(heroId)`
- L748: `function addShards(heroId, qty)`
- L753: `function breakthroughHero(heroId)`
- L772: `function canToggleTreeNode(heroId, nodeId)`
- L788: `function toggleTreeNode(heroId, nodeId)`
- L799: `function resetTree(heroId)`
- L809: `function savePreset(slotIdx, label)`
- L831: `function loadPreset(slotIdx)`
- L866: `function deletePreset(slotIdx)`
- L874: `function buyShopItem(item)`
- L909: `function computeOfflineReward()`
- L941: `function claimOfflineReward()`
- L968: `var CHALLENGER_TITLES`
- L974: `function generateArenaMatch()`
- L1014: `function getArenaMatch()`
- L1019: `function isStageUnlocked(stage)`
- L1028: `function load()`
- L1042: `function applyFontClass()`
- L1048: `function importRecord(rawText)`
- L1064: `function resetAll()`
- L1091: **export** `IKAI.STATE`

### `js/core/storage.js`（185行）
- 役割: IndexedDB + localStorage 二重スロット原子的保存・破損ロールバック・未来スキーマ保護
- L4: `var IKAI`
- L5: `var CFG`
- L6: `var SEC`
- L13: `function openIDB()`
- L35: `function idbGet(key)`
- L51: `function idbPut(key, val)`
- L67: `function idbClear()`
- L81: `function lsGet(key)`
- L85: `function lsPut(key, val)`
- L90: `function lsDel(key)`
- L94: `function requestPersist()`
- L102: `function loadBest()`
- L142: `function saveAtomic(payload)`
- L154: `function saveSync(payload)`
- L163: `function exportRecord(payload)`
- L167: `function wipeAll()`
- L176: **export** `IKAI.STORAGE`

### `js/core/util.js`（420行）
- 役割: 安全 DOM ビルダー（`innerHTML` ゼロ）・数字なし星表示・5×7ビットマップフォント・Q6厳格並び替え・極細 `ScrollView`（`scrollTop`保持）
- L4: `var IKAI`
- L7: `function h(tag, props, children)`
- L35: `function appendChildSafe(parent, child)`
- L46: `function clearEl(el)`
- L51: `function starsText(n)`
- L58: `function starsEl(n, lg)`
- L67: `function fmtNum(n)`
- L72: `function fmtPct(v)`
- L76: `function fmtMult(v)`
- L80: `function fmtDuration(sec)`
- L91: `function icoEl(col, row, sm)`
- L100: `function equipIconEl(slotIdx, iconIdx, quality)`
- L111: `function makeUnitThumb(kind, id, extraCls, frame)`
- L115: `function paint()`
- L136: `function cmpKana(a, b)`
- L145: `function sortHeroes(list)`
- L156: `function sortFoes(list)`
- L170: `function sortEquipDefs(list)`
- L183: `function sortEquipInsts(list, defMap)`
- L199: `var GLYPHS`
- L217: `function drawPixelText(ctx, text, x, y, scale, color, outlineColor, align)`
- L264: `function rememberScroll(key, val)`
- L268: `function getSavedScroll(key)`
- L272: `function createScrollView(memKey)`
- L288: `function syncThumb()`
- L306: `function scheduleSync()`
- L364: `function endDrag(e)`
- L375: `function restore()`
- L398: **export** `IKAI.UTIL`

### `js/data/areas_events.js`（368行）
- 役割: 通常6エリア30戦場・常設8イベント24戦場（学園含む）・塔Ⅰ〜Ⅲ(各100F)・レイド6属性(3段階)・総力戦3部門・6通貨交換所
- L5: `var IKAI`
- L8: `var NORMAL_AREAS`
- L48: `var NORMAL_STAGES`
- L49: `var STAGE_MAP`
- L90: `var EVENTS`
- L133: `var EV_TIERS`
- L164: `var TOWERS`
- L170: `var ALL_REG_ENEMIES`
- L171: `var SUB_BOSS_POOL`
- L173: `function buildTowerStage(towerId, floor)`
- L211: `var RAIDS`
- L220: `var RAID_TIERS`
- L226: `function buildRaidStage(raidId, tier)`
- L242: `var ASSAULTS`
- L278: `function buildAssaultStage(asId)`
- L292: `var SHOP_TABS`
- L301: `function buildShopItems()`
- L303: `function addHero(tab, heroId, unlockCost, shardCost)`
- L352: **export** `IKAI.DATA_WORLD`

### `js/data/assets_meta.js`（147行）
- 役割: 全21 PNG プリロード・スプライト矩形計算・VFX行マップ
- L4: `var IKAI`
- L6: `var FILES`
- L26: `var HERO_ROW`
- L35: `var ENEMY_ROW`
- L45: `var BOSS_ATLAS`
- L75: `var VFX_ROW`
- L85: `function preload()`
- L112: `function getSpriteRect(kind, id, frame)`
- L131: `function onReady(fn)`
- L135: **export** `IKAI.ASSETS`

### `js/data/bosses.js`（317行）
- 役割: 全26完全新規ボス定義（通常6・イベ8・塔3・レイド6・総力戦3・図鑑専用 `lore`）
- L5: `var IKAI`
- L7: `function bsk(name, dmgType, scope, mult, hits, ct, vfx, fx, isUlt)`
- L11: `var LIST`
- L312: `var MAP`
- L315: **export** `IKAI.DATA_BOSSES`

### `js/data/characters.js`（493行）
- 役割: 全28キャラ定義（バイク乗り `renji` 含む・7種族×4・7クラス×4・3技・固有アビリティ・☆7ツリー3枝・図鑑専用 `lore`）
- L6: `var IKAI`
- L8: `function sk(name, dmgType, scope, mult, hits, ct, brk, vfx, fx, desc, extra)`
- L21: `function attachTrees(list)`
- L73: `var RAW`
- L483: `var LIST`
- L484: `var MAP`
- L487: **export** `IKAI.DATA_HEROES`

### `js/data/constants.js`（145行）
- 役割: 属性6/種族7/クラス7/品質5/装備箇所4/通貨8/状態異常/突破コスト/相性表
- L4: `var IKAI`
- L6: `var ELEMENTS`
- L16: `function elemMult(atkEl, defEl)`
- L28: `var RACES`
- L38: `var CLASSES`
- L48: `var EQUIP_SLOTS`
- L56: `var QUALITIES`
- L65: `var STAR_MULT`
- L68: `var BREAKTHROUGH_COST`
- L77: `var CURRENCIES`
- L88: `var STATUSES`
- L121: `function indexBy(arr)`
- L127: **export** `IKAI.CONST`

### `js/data/enemies.js`（173行）
- 役割: 全24通常敵定義（虫系0・図鑑専用 `lore`）
- L4: `var IKAI`
- L6: `function esk(name, dmgType, scope, mult, hits, ct, vfx, fx)`
- L10: `var LIST`
- L168: `var MAP`
- L171: **export** `IKAI.DATA_ENEMIES`

### `js/data/equipment.js`（206行）
- 役割: 全14セット56装備定義（通常24・イベ32・2/4セット効果・固定品質個性・図鑑専用 `lore`）
- L8: `var IKAI`
- L10: `var SETS`
- L170: `var LIST`
- L171: `var MAP`
- L172: `var SET_MAP`
- L199: **export** `IKAI.DATA_EQUIP`

### `js/data/formations.js`（74行）
- 役割: 全6陣形定義（前衛/後衛・ヘイト配分・能力補正）
- L4: `var IKAI`
- L6: `var LIST`
- L69: `var MAP`
- L72: **export** `IKAI.DATA_FORMATIONS`

### `js/data/help_tutorial.js`（105行）
- 役割: 見返せるチュートリアル（旅の案内）＆詳細な手引き（ヘルプ）本文
- L4: `var IKAI`
- L6: `var TUTORIAL_STEPS`
- L39: `var HELP_SECTIONS`
- L100: **export** `IKAI.DATA_HELP`

### `js/data/synergies.js`（108行）
- 役割: 全22編成シナジー定義・発動判定 `evaluate()`
- L4: `var IKAI`
- L6: `var LIST`
- L60: `function countOf(hs, key, val)`
- L65: `function maxCount(hs, key)`
- L75: `function uniqueCount(hs, key)`
- L84: `function hasAll(hs, ids)`
- L92: `function countIds(hs, ids)`
- L98: `function evaluate(heroDefs)`
- L106: **export** `IKAI.DATA_SYNERGIES`

### `js/main.js`（38行）
- 役割: 起動ブートストラップ（状態読込・アセット並列読込・Canvas/Shell 初期化・タイトル画面なしで即戦闘開始・帰還報酬/初回案内表示）
- L4: `var IKAI`
- L6: `function boot()`

### `js/ui/battle_bar.js`（193行）
- 役割: 下半分クイック操作バー（速度×1/2/3・自動周回ON/OFF・勝利数・戦況シート［周回累計＋MVP活躍度バー＋履歴］・再戦・次戦反映予約・帰還報酬）
- L4: `var IKAI`
- L8: `function openBattleStatusDrawer()`
- L128: `function render()`
- L191: **export** `IKAI.BATTLE_BAR`

### `js/ui/shell.js`（302行）
- 役割: アプリ外枠（尖塔6タブ・SafeArea ビューポート同期・下半分シート・下端ピルトースト・ナビ通知ドット・SW更新導線）
- L4: `var IKAI`
- L8: `var TABS`
- L25: `function registerTab(id, fn)`
- L30: `function syncSafeAreaViewport()`
- L38: `function buildNav()`
- L64: `function updateNavBadges()`
- L71: `function renderHeaderCurrencies()`
- L92: `function switchTab(id)`
- L103: `function renderActiveTab()`
- L110: `function openSheet(title, buildFn, memKey)`
- L126: `function closeSheet()`
- L134: `function toast(msg, ms)`
- L146: `function openTutorialSheet(startStep)`
- L149: `function show()`
- L188: `function openOfflineRewardSheet()`
- L221: `function registerSW()`
- L251: `function init()`
- L286: **export** `IKAI.SHELL`

### `js/ui/tab_codex.js`（307行）
- 役割: 図鑑タブ（仲間28/敵24+頭目26/装備56/シナジー22・`lore` 紹介文の唯一の表示場所・能力UPゼロ・`詳細 ▶` チップ）
- L5: `var IKAI`
- L14: `function openHeroCodexSheet(def)`
- L62: `function openFoeCodexSheet(def)`
- L115: `function openEquipCodexSheet(def)`
- L159: `function render(container)`
- L305: **tab** `'codex'`

### `js/ui/tab_equip.js`（462行）
- 役割: 装備タブ（個別表示・60点段階描画・折りたたみ絞込・一括合成プレビュー確認・自動売却・一括売却プレビュー・保護/付替）
- L5: `var IKAI`
- L14: `var PAGE_STEP`
- L17: `function formatStatList(inst)`
- L37: `function openEquipDetailSheet(uid)`
- L165: `function openAutoSellSheet()`
- L167: `function show()`
- L203: `function openBulkSellSheet()`
- L207: `function show()`
- L257: `function openBatchMergeSheet(onDone)`
- L302: `function render(container)`
- L460: **tab** `'equip'`

### `js/ui/tab_party.js`（578行）
- 役割: 編成タブ（コンパクト4枠＆折りたたみシナジー＆折りたたみ絞込・陣形6種・育成/突破/おまかせ装備/☆7ツリー・プリセット16枠）
- L5: `var IKAI`
- L19: `function openEquipPickerSheet(heroId, slotId)`
- L93: `function countActiveFilters()`
- L97: `function renderFilterRow(box, rerender)`
- L140: `function renderPartySub(box, st, rerender)`
- L275: `function renderFormationSub(box, st, rerender)`
- L308: `function renderGrowSub(box, st, rerender)`
- L503: `function renderPresetsSub(box, st, rerender)`
- L548: `function render(container)`
- L576: **tab** `'party'`

### `js/ui/tab_settings.js`（212行）
- 役割: 設定タブ（手引き・旅の案内・SE音量0〜150%・カットイン・文字サイズ・なめらかさ・旅の記録控え/復元・足跡・所持品・2段階初期化）
- L5: `var IKAI`
- L10: `function openHelpSheet()`
- L24: `function openRecordSheet()`
- L72: `function render(container)`
- L119: `function pillGroup(title, opts, cur, onPick)`
- L210: **tab** `'settings'`

### `js/ui/tab_shop.js`（118行）
- 役割: 交換タブ（6通貨確定交換・ガチャ0・仲間/欠片/星核/確定品質装備/金貨）
- L4: `var IKAI`
- L11: `function render(container)`
- L116: **tab** `'shop'`

### `js/ui/tab_sortie.js`（464行）
- 役割: 出撃タブ（通常6エリア・常設8イベ・闘技場ランダムマッチ＆戦前詳細・塔Ⅰ〜Ⅲ＆自動登頂・レイド6属性・総力戦3部門）
- L4: `var IKAI`
- L13: `var SUBS`
- L22: `function openArenaDetailSheet(match)`
- L83: `function renderNormal(box, st)`
- L158: `function renderEvents(box, st)`
- L205: `function renderArena(box, st)`
- L262: `function renderTower(box, st)`
- L356: `function renderRaids(box, st)`
- L396: `function renderAssault(box, st)`
- L435: `function render(container)`
- L462: **tab** `'sortie'`

---

## 3. 自作アセット PNG 一覧（全 21 ファイル・外部素材0）

| ファイル | 解像度 | サイズ | 備考 |
|---|---|---:|---|
| `assets/icons/icon-1024.png` | 1024×1024 | 28.2 KB | ホーム画面/PWA/iOS用不透明正方形アイコン |
| `assets/icons/icon-180.png` | 180×180 | 4.2 KB | ホーム画面/PWA/iOS用不透明正方形アイコン |
| `assets/icons/icon-192.png` | 192×192 | 4.2 KB | ホーム画面/PWA/iOS用不透明正方形アイコン |
| `assets/icons/icon-512.png` | 512×512 | 10.6 KB | ホーム画面/PWA/iOS用不透明正方形アイコン |
| `assets/icons/icon-64.png` | 64×64 | 2.0 KB | ホーム画面/PWA/iOS用不透明正方形アイコン |
| `assets/sprites/bosses_assault_atlas.png` | 384×240 | 24.3 KB | 総力戦専用頭目3体（96×80 × 4F） |
| `assets/sprites/bosses_event_atlas.png` | 320×576 | 45.8 KB | イベント頭目8体（80×72 × 4F） |
| `assets/sprites/bosses_normal_atlas.png` | 320×432 | 39.5 KB | 通常頭目6体（80×72 × 4F・v2.1） |
| `assets/sprites/bosses_raid_atlas.png` | 384×480 | 59.3 KB | レイド専用頭目6体（96×80 × 4F） |
| `assets/sprites/bosses_tower_atlas.png` | 384×240 | 30.1 KB | 塔専用頭目3体（96×80 × 4F） |
| `assets/sprites/enemies_atlas.png` | 240×960 | 64.0 KB | 通常敵24体（40×40 × 6F・v2） |
| `assets/sprites/hero_bike_renji.png` | 640×48 | 10.5 KB | バイク乗り `renji`（64×48 × 10F） |
| `assets/sprites/heroes_atlas.png` | 400×1296 | 136.2 KB | 他27キャラ（40×48 × 10F） |
| `assets/ui/equip_icons.png` | 160×80 | 4.7 KB | 8×4 の 20×20 装備アイコン（4部位×8種） |
| `assets/ui/ui_buttons.png` | 384×96 | 4.5 KB | 用途別ボタン素材 |
| `assets/ui/ui_gauges.png` | 160×64 | 0.7 KB | ゲージフレーム |
| `assets/ui/ui_icons.png` | 192×80 | 7.1 KB | 12×5 の 16×16 UIアイコン |
| `assets/ui/ui_nav_controls.png` | 256×64 | 1.8 KB | 下部尖塔ナビ・コントロール枠 |
| `assets/ui/ui_panels.png` | 192×48 | 1.4 KB | 9-slice パネル枠 |
| `assets/ui/ui_slots_badges.png` | 256×64 | 2.0 KB | 厳密32×32セル×8×2（Row0: 並/良/優/匠/極ノッチ枠, Row1: 丸盾/逆三角/CC六角/BREAK破砕六角 16×16 @ +8,+8） |
| `assets/vfx/vfx_combat.png` | 200×560 | 23.4 KB | 戦闘エフェクト14種（40×40 × 5F） |

- **アセット合計容量**: **504.4 KB**

---

## 4. ドキュメント（`docs/` — 3 ファイル）

- `docs/SPEC_RULES.md`: 全必須ルール・全禁止ルール・確定仕様（Q1〜Q20）・将来予約仕様・セキュリティ/SafeArea 鉄則
- `docs/CODE_MAP.md`: 本ファイル（全ファイル・関数・実測行番号の索引地図）
- `docs/NEXT_PROMPT.md`: 次回改修用コピペプロンプト（必須実装手順＆ドキュメント更新指示付き）

---

## 5. 再生成メモ

- コード・行番号を変更した際は、必ず本ファイル（`docs/CODE_MAP.md`）の該当行番号・新規関数・ファイル数を最新化すること。
- 既存自作素材作成ツール: `c:\Users\ABC\AppData\Local\Temp\newapp1\asset-studio\index.html`（素材再出力時は `sw.js` の `CACHE_NAME` もバンプ）。