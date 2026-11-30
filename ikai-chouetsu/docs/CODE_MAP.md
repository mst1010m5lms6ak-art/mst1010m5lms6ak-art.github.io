# コード地図（CODE_MAP）— どのファイルの何行目に何が書かれているか

> 改修時に全ファイルを読む必要をなくし、トークン消費を最小化するための実測行番号マップです。
> ルートパス：`c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\`
> **※コードを編集した場合は、変更箇所の行番号を本書へ必ず反映してください。**

---

## クイック索引（目的別：まず見るべき場所）
| やりたいこと | 対象ファイルと行番号 |
|---|---|
| SafeArea・高さ・4層境界・スクロールバー修正 | `src/boot.js` (L1-72), `styles/layout.css` (L1-62, L335-407) |
| 配色・属性/レア/品質色・フォント変更 | `styles/tokens.css` (L1-130) |
| 紋章・台座・カットイン・ボスHP・固定5行ログの見た目 | `styles/components.css` (L294-750), `src/ui/svg.js` (L64-423) |
| キャラ・敵・ペット・装備・ステージのデータ追加/調整 | `src/data/characters.js`, `enemies.js`, `pets.js`, `equipment.js`, `stages.js` |
| 刻印/紋章/聖脈/刺青/扉/汎用アビ/シナジー調整 | `src/data/progression.js` (L4-155) |
| 属性相性・確率・戦術方針・バランス定数変更 | `src/config/constants.js` (L3-157) |
| 4種基準並び順・検索・絞り込みロジック | `src/core/sort.js` (L13-108) |
| ステータス計算・戦力式・シナジー・闘技場3隊・召喚・自動売却 | `src/core/state.js` (L35-887) |
| セキュリティ（HMAC署名・プロトタイプ汚染・スキーマ検証） | `src/core/security.js` (L9-114), `src/core/storage.js` (L55-120) |
| フルオートAI判断・戦術方針重み | `src/battle/ai.js` (L30-198) |
| 戦闘エンジン（ATB・状態異常・固有/パッシブ・DPS・リプレイ） | `src/battle/engine.js` (L30-1230) |
| 出撃前ダメージ予測・戦況見立て | `src/battle/forecast.js` (L6-96) |
| フローティングダメージ数値・斬撃/召喚FX（低発熱Canvas） | `src/ui/fxCanvas.js` (L13-276) |
| 戦闘タブ全6モード・自動周回・撤退・リザルト・リプレイUI | `src/ui/viewBattle.js` (L72-1611) |
| キャラタブ（編成・7系統育成・3部位装備台座・一括売却・ペット） | `src/ui/viewRoster.js` (L70-1170) |
| 召喚・レイド工房・闘技場交換UI | `src/ui/viewSummon.js` (L34-467) |
| 図鑑・辞典（全18状態変化・19シナジー・紹介文表示） | `src/ui/viewCodex.js` (L40-441) |
| 設定・SE試聴・自動売却UI・ヘルプ・署名付きバックアップ | `src/ui/viewSettings.js` (L55-408) |

---

## ファイル別 詳細行番号マップ

### ルート・PWA・起動基盤
- **`index.html`（85行）**
  - `L1-21`: 厳格CSPメタ、iOS PWAメタ（`viewport-fit=cover` 等）、`icon-180/192`、`src/boot.js` 読込
  - `L24-81`: `#app` 4層構造（`safe-zone-top` / `title-screen` L30 / `game-shell` L53 / `upper-stage` L54 / `mid-anchor` L59 / `lower-console` L61 / `overlay-layer` L67 / `toast-host` L74 / `safe-zone-bottom`）
- **`manifest.webmanifest`（25行）**: PWA standalone 設定・アイコン参照
- **`sw.js`（72行）**: `CACHE_NAME`（現在 `ikai-chouetsu-v5.0.0`）、全コア資産キャッシュ＆オフライン応答
- **`start_server.js`（47行）**: ローカル／LAN 起動用ゼロ依存 Node.js サーバー
- **`src/boot.js`（72行）**: CSS読込前 Standalone PWA `--app-height: 100vh` / Safari `100dvh` 切替＆キーボード復帰スクロールリセット

### スタイルシート（`styles/`）
- **`styles/tokens.css`（130行）**: 黒曜石・真鍮・属性・レアリティ・品質カラー変数、OS内蔵日本語フォント、基本リセット
- **`styles/layout.css`（407行）**
  - `L1-62`: `#app` 固定枠・上下 SafeArea 専用帯＆真鍮境界線
  - `L63-155`: `upper-stage`（46% 非操作）・`mid-anchor`・`lower-console`（54% 操作）・`tab-bar`
  - `L156-220`: スプリットオーバーレイ（上プレビュー／下シート）・`toast-host`
  - `L221-334`: タイトル画面上下分割レイアウト
  - `L335-407`: リスト専用スクロール枠＆極細スライド可能真鍮トラック（`.slim-track` / `.slim-thumb`）
- **`styles/components.css`（938行）**
  - `L3-61`: 上画面コーナー装飾・天球儀透かし・`orn-divider`・CSP安全SVG原点クラス
  - `L62-293`: 指標チップ・ボトムタブ・彫金ボタン・サブタブ・スラブ・属性/レア/品質バッジ
  - `L294-391`: 紋章プレート（`.sigil-badge`）・3部位装備台座（`.pedestal-grid` / `.equip-pedestal`）・戦力差分
  - `L392-546`: 戦闘上段・槍先型カットイン帯（`.skill-cutin-banner` L427）・ボス専用HPプレート（`.boss-banner` L468）
  - `L547-750`: ユニット状態プレート・固定5行固定幅ログ（`.fixed-log-box` L689）・DPSメーター（`.dps-row` L725）
  - `L751-938`: リスト行・検索欄・4+1編成帯・ステータス表・スキル行・予測枠・進捗バー
- **`styles/animations.css`（80行）**: GPU合成（`transform` / `opacity` のみ）によるヒット振動・行動脈動・魔法陣回転・トースト

### 設定・マスターデータ（`src/config/`, `src/data/`）
- **`src/config/constants.js`（157行）**
  - `L3-26`: `RARITIES` / `RARITY_META` / `ELEMENTS` / `ELEMENT_META`
  - `L27-44`: `getElementMultiplier()`（属性相性）
  - `L45-105`: `RACES`, `ROLES`, `EQUIP_KINDS`, `QUALITIES`（6段階倍率・確率・売却額）, `SCOPE_META`, `ACQUIRE_META`
  - `L106-157`: `STATUS_META`（全18状態変化）, `BALANCE`, `TACTICAL_DOCTRINES`（4戦術方針）, `TABS`
- **`src/data/characters.js`（458行）**: `CHARACTERS` L5（36体：初期5・召喚21・塔5・総力戦2・闘技場3、2〜6文字カタカナ、全技・固有・愛用品・図鑑紹介文）, `CHARACTER_MAP` L457
- **`src/data/enemies.js`（322行）**: `ENEMIES` L4（通常20種＋ボス14種＝34種、レアリティ無し、2技・図鑑紹介文）, `ENEMY_MAP` L321
- **`src/data/pets.js`（178行）**: `PETS` L4（14種：常時加護・支援技・図鑑紹介文）, `PET_MAP` L177
- **`src/data/equipment.js`（126行）**: `EQUIP_SETS` L5（12セットの2/3セット効果）, `EQUIPMENT_TEMPLATES` L93（36種）, `EQUIP_TEMPLATE_MAP` L125
- **`src/data/progression.js`（155行）**: `GENERIC_ABILITIES` L4, `ENGRAVINGS` L24, `CRESTS` L46, `SACRED_VEINS` L62, `TATTOOS` L104, `GATES` L118, `SYNERGIES` L129
- **`src/data/stages.js`（198行）**: `NORMAL_CHAPTERS` L8（6章30戦）, `TOWERS` L74 & `buildTowerStage()` L112, `RAIDS` L141 & `buildRaidStage()` L148, `TRAININGS` L173（12種）, `TOTAL_WAR_REWARDS` L189

### コア・セキュリティ・戦闘エンジン（`src/core/`, `src/battle/`）
- **`src/core/rng.js`（22行）**: `createRng()` L3（Mulberry32 決定論乱数）, `makeRandomSeed()` L14
- **`src/core/sort.js`（108行）**: `compareGojuon` L13, `normalizeSearch` L18, `compareCharacters` L26, `compareEnemies` L37, `comparePets` L48, `compareEquipTemplates` L58, `compareEquipInstances` L66, `filterList` L78
- **`src/core/security.js`（114行）**: `safeJsonParse` L9, `sanitizeString` L19, `signPayload` L54, `verifyPayload` L69（HMAC-SHA256）, `validateSaveData` L97
- **`src/core/storage.js`（120行）**: `saveGameState` L55, `loadGameState` L81（2重バックアップ復旧）, `clearGameState` L95, `exportSignedBackup` L100, `importSignedBackup` L107
- **`src/core/audio.js`（157行）**: `SoundEngine`（`unlock` L12, `setConfig` L24, `tone` L38, `noise` L59, `play` L82）, `sound` L156
- **`src/core/state.js`（887行）**
  - `L35-140`: `createInitialState`, `makeCharProgress`, `getRankExpNeeded`, `getMaxAutoRuns`, `getGenericSlotCount`
  - `L141-436`: `evaluateSynergies`, `computeCharacterBuild`, `computePartyPower`
  - `L437-580`: `rollEquipmentQuality`, `describeAutoSellRule`, `shouldAutoSell`, `generateArenaOpponents`, `checkTrainingRule`
  - `L581-885`: `GameStore`（`init` L588, `migrateState` L599, `addRankExp` L654, `grantCharacter/Pet/Equipment` L668-694, `performSummon` L720, `craftRaidEquip` L772, `exchangeArena` L792, `previewBulkSell/executeBulkSell` L831-846, `claimTotalWarRewards` L866）
- **`src/battle/ai.js`（198行）**: `chooseBestAction()` L30（戦術方針4種連動ユーティリティAI）
- **`src/battle/engine.js`（1230行）**
  - `L30-190`: `buildAllyUnitSnapshot`, `buildEnemyUnitSnapshot`, `buildArenaOpponentWave`, `buildStageWavesSnapshot`（ボスWAVE+1・1体生成）
  - `L191-451`: `BattleEngine` 初期化・ログ・状態管理・`addStatus` L266・`applyHeal` L311・`spawnWave` L389
  - `L452-807`: `dealDamage` L452・`applyHpDamage` L665・`onUnitDamaged` L733（全固有/パッシブ/紋章/刺青/セット効果発火）
  - `L808-1230`: `executeUnitTurn` L808（カットイン発火）・`triggerPetAction` L1012・`step` L1068・`runToCompletion` L1174・`getSummary` L1183・`makeReplayRecord` L1213
- **`src/battle/forecast.js`（96行）**: `computeBattleForecast()` L6（5回高速決定論予測＆戦況見立て算出）

### UI 層・メインコントローラ（`src/ui/`, `src/main.js`）
- **`src/ui/dom.js`（209行）**: `el` L6（XSS防御）, `fmtNum/fmtCompact` L52-57, `createScrollList` L78（スクロール位置3重保持＆スライドトラック）, `showToast` L163, `openSplitOverlay/closeSplitOverlay` L177-192
- **`src/ui/svg.js`（423行）**: `makeIcon` L64, `makeElementGlyph` L81, `raceFrameShapes` + `uniqueEntityAccent` + `makeCrestSigil` L234, `makeTitleCrest` L267, `makeSummonCircle` L284, `makeVeinsDiagram` L304, `makeGatesDiagram` L346, `makeTutorialDiagram` L376
- **`src/ui/fxCanvas.js`（276行）**: `FxCanvas`（`pushFloatSafe` L39 アンチコリジョン, `spawnHit` L56 ボス安全帯対応, `spawnHeal` L106, `spawnSummonBurst` L140, `spawnPowerDelta` L160, `updateAndDraw` L189）
- **`src/ui/viewBattle.js`（1611行）**: 戦闘6モード構築（L356-727）、出撃/自動周回/撤退/リプレイ（L802-908）、60fps同期描画＆カットイン（L909-1228）、報酬＆総力戦＆リザルト直行ショートカット（L1299-1611）
- **`src/ui/viewRoster.js`（1170行）**: 編成＆3部位装備台座上段（L136-351）、編成リスト＆絞込（L378-553）、7系統育成盤（L554-891）、装備着脱・付替・一括売却（L892-1139）、ペット（L1140-1170）
- **`src/ui/viewSummon.js`（467行）**: 召喚祭壇・天井バー・段階昇格演出・リザルト（L61-346）、レイド工房（L347-382）、闘技場交換所（L383-467）
- **`src/ui/viewCodex.js`（441行）**: 図鑑5カテゴリ上段（紹介文表示・辞典品質排出率表 L63-237）、下段リスト＆全18状態変化/19シナジー＆絞込（L238-441）
- **`src/ui/viewSettings.js`（408行）**: 踏破記録＆保護状態上段（L67-141）、SE試聴・自動売却・ヘルプ6項目・戦記符号書き出し/復元/初期化（L142-408）
- **`src/main.js`（318行）**: `AppController`（`boot` L48, `buildTabBar` L133, `updateTabLock` L151, `switchTab` L165, `renderMidAnchor` L182, `openTutorial` L223, `startLoop` L294, `registerServiceWorker` L309）
