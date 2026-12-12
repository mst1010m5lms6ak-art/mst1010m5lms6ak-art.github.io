# コード地図（CODEMAP）— Sloppers

> **目的**: 次回以降の保守・機能追加時に全ファイルを読み込まず、対象ファイルの必要な行範囲だけをピンポイントで参照してトークン消費を最小化するための索引ドキュメント。
> **総ファイル数**: **43ファイル**（上限100ファイル以内：ルート3 + CSS 3 + アセット13 + JS 21 + ドキュメント3）

---

## 1. ディレクトリ構成とファイル一覧

```text
sloppers/
├── index.html                  (65行)  アプリ殻・厳格CSP・メタタグ・script読込順
├── manifest.json               (24行)  PWAマニフェスト（standalone / portrait）
├── sw.js                       (92行)  Service Worker（sloppers-cache-v2 / Network-First）
├── css/
│   ├── base.css               (317行)  テーマ変数・5重タッチ防御・SafeArea 3行グリッド・50/50分割
│   ├── ui.css                 (408行)  共通UI部品・5固定ナビ・スクロールバー・バッジ・モーダル
│   └── screens.css            (594行)  上部オーバーレイ・各画面専用レイアウト・刻印空枠
├── assets/                     (13枚)  pxforge生成の静的PNGアトラス＆PWAアイコン
│   ├── icon-192.png / icon-512.png
│   ├── atlas_heroes_a.png / atlas_heroes_b.png
│   ├── atlas_enemies.png
│   ├── atlas_bosses_a.png / atlas_bosses_b.png
│   ├── atlas_vfx_common.png / atlas_vfx_skill3.png
│   ├── atlas_ui_icons.png
│   └── bg_layers_a.png / bg_layers_b.png / bg_layers_c.png
├── js/
│   ├── core/
│   │   ├── guard.js           (248行)  SafeArea計測・5重タッチ防御・SW登録・スワイプ/長押し・テーマ
│   │   ├── dom.js             (181行)  安全DOM生成・スクロール保持再描画・ドットサムネ・トースト/モーダル
│   │   ├── crypto_save.js     (249行)  純JS SHA-256署名・プロトタイプ汚染防御・IDB/LS二重保存
│   │   └── audio.js           (274行)  純Web Audioシンセ・iOS interrupted/サイレント対策
│   ├── data/
│   │   ├── atlas_meta.js       (19行)  アトラス座標メタ（UNITS/VFX/ICON/BG）
│   │   ├── constants.js       (178行)  レアリティ・属性・種族・クラス・状態異常・シナジー・厳格ソート
│   │   ├── roster_data.js     (561行)  全44体（味方24・一般敵12・ボス8）の技・アビ・lore定義
│   │   ├── gear_data.js       (161行)  5種別18セット72装備テンプレート・4刻印空枠生成
│   │   └── stages_data.js     (290行)  6モード全戦場定義（メイン/祭事/闘技/レイド/WB/鍛錬）
│   ├── engine/
│   │   ├── state.js           (719行)  セーブ状態管理・ステ計算・3軸成長・ドロップ・おまかせ・売却・召喚
│   │   ├── ai.js              (127行)  フルオート賢いAI（味方・敵共通の戦術スコア判断）
│   │   ├── battle.js          (823行)  ATB戦闘エンジン・1体ずつ行動解決・連撃・BREAK・自動周回
│   │   └── renderer.js        (556行)  264x240 Canvas描画・3層右スクロール背景・VFX/ポップ/召喚演出
│   ├── ui/
│   │   ├── ui_home.js         (163行)  ホーム画面・隊員タップ詳細オーバーレイ
│   │   ├── ui_quest.js        (507行)  出撃画面（6モード）・出撃前確認（Prep・自動周回・自動売却）
│   │   ├── ui_battle.js       (326行)  戦闘中HUD/下操作盤・リザルト画面（次の戦場へ対応）
│   │   ├── ui_chara.js        (509行)  キャラ統合画面（編成・育成・装備・一括売却・おまかせ）
│   │   ├── ui_summon.js       (185行)  召喚画面・演出連動・天井交換モーダル
│   │   ├── ui_codex.js        (267行)  図鑑（スティッキータブ5種・プレビュー連動）
│   │   └── ui_settings.js     (181行)  設定（音量・省電力・表示・引継ぎコード入出力・初期化）
│   └── main.js                (171行)  ルーター・5固定ナビ・その他画面・アプリ起動ブート
└── docs/
    ├── SPEC.md                        次回指示用仕様書（必須・禁止・システム仕様）
    ├── CODEMAP.md                     本ファイル（コード地図）
    └── NEXT_PROMPT.md                 次回指示用プロンプトテンプレート
```

---

## 2. 目的別クイック早見表（編集箇所の即特定）

| やりたいこと | 参照・編集すべきファイルと行番号 |
|---|---|
| テーマ色・SafeArea・50/50分割・タッチ防御CSS調整 | `css/base.css` L6–155（テーマ）, L156–176（タッチ）, L205–258（SafeArea）, L259–317（50/50） |
| ボタン・ナビ・スクロールバー・ゲージ・モーダル見た目 | `css/ui.css` L6–126（パネル/ボタン/タブ）, L185–251（スクロール/ナビ）, L261–373（バッジ/ゲージ/モーダル） |
| 上部45%詳細オーバーレイ・各画面の崩れ調整 | `css/screens.css` L6–161（上部HUD/行動順/詳細）, L297–413（戦闘固定行）, L507–539（装備刻印4枠） |
| iOS PWA SafeArea・連打補償・スワイプ・SW登録 | `js/core/guard.js` L33（SafeArea）, L61（5重防御）, L132（SW）, L163–229（スワイプ/長押し） |
| セーブ改ざん検証・暗号署名・保存スロット変更 | `js/core/crypto_save.js` L45（SHA-256）, L89（汚染防御）, L122–145（署名/検証）, L197–237（保存/読込/コード） |
| BGM/SE調整・iOS無音復帰不具合修正 | `js/core/audio.js` L18–73（復帰/アンロック）, L120（SE）, L222–265（BGM/音量） |
| レアリティ倍率・属性相性・シナジー・並び順変更 | `js/data/constants.js` L6–28（レア）, L75（属性相性）, L92（シナジー）, L110–148（3種厳格ソート） |
| キャラ/敵/ボスの技・アビリティ・フレーバー調整 | `js/data/roster_data.js` L35–375（味方24）, L378–393（一般敵12）, L396–551（ボス8） |
| 装備セット効果・ドロップ順・刻印枠データ | `js/data/gear_data.js` L10–74（5種別18セット）, L112（装備生成・`options:[null,null,null,null]`） |
| ステージ難易度・報酬・次戦場遷移ロジック | `js/data/stages_data.js` L9–52（メイン）, L55–90（イベント）, L93–124（闘技）, L127–165（レイド）, L168–197（WB）, L201–255（鍛錬）, L256（次戦場） |
| ステ算出・戦闘後成長・覚醒・おまかせ装備・売却・召喚 | `js/engine/state.js` L58（クランプ）, L226（ステ算出）, L325–409（覚醒/成長/熟練）, L410（ドロップ/自動売却）, L470（おまかせ）, L539（一括売却）, L562（召喚） |
| フルオートAIの回復・バフ・技選択判断 | `js/engine/ai.js` L8（`chooseAction`）, L96（ターゲット選定） |
| 戦闘計算・連撃・BREAK・状態異常・自動周回停止 | `js/engine/battle.js` L54（配置座標）, L139（開始）, L274（行動順）, L347（1ヒット解決）, L502（次行動開始）, L581（決着）, L663（毎フレーム進行） |
| 264×240描画・3層背景スクロール・VFX・ポップ・召喚演出 | `js/engine/renderer.js` L146（3層背景）, L172（キャラ描画）, L240（プール/ポップ/コンボ）, L309（戦闘描画）, L355（ホーム）, L370（プレビュー）, L404（召喚演出）, L468（60/30fpsループ） |
| ホーム・出撃・Prep自動売却・戦闘UI・キャラ統合・召喚・図鑑・設定 | `js/ui/ui_home.js`, `ui_quest.js`, `ui_battle.js`, `ui_chara.js`, `ui_summon.js`, `ui_codex.js`, `ui_settings.js` |
| ルーティング・下部5タブ制御・起動順 | `js/main.js` L20（ナビ）, L43（その他）, L97（遷移）, L105（Prep）, L112（戦闘開始）, L129（起動） |
| キャッシュ更新（改修時必須） | `sw.js` L3（`CACHE_NAME`）, L5–45（`PRECACHE_URLS`） |

---

## 3. ファイル別 詳細行番号インデックス

### ルート構成
- **`index.html` (65行)**
  - L4–10: `viewport-fit=cover`, `apple-mobile-web-app-status-bar-style="black"`, 厳格CSP `<meta>`
  - L12–17: `manifest.json`, アイコン, CSS3本読込
  - L20–40: `#app-shell` > `#safe-top` / `#main-split` (`#top-zone` [`#stage-canvas 264x240`, `#top-hud`, `#top-detail-overlay`, `#top-order-bar`] + `#bottom-zone` [`#bottom-header`, `#bottom-content`, `#bottom-nav`]) / `#safe-bottom` + `#toast-layer` / `#modal-layer`
  - L43–63: クラシック `defer` スクリプト21本（依存順）
- **`manifest.json` (24行)**: `start_url: "./index.html"`, `display: "standalone"`, `orientation: "portrait"`, `icon-192/512`
- **`sw.js` (92行)**
  - L3: `CACHE_NAME = 'sloppers-cache-v2'`
  - L5–45: `PRECACHE_URLS`（全39ファイル、`'./'` 除外）
  - L47–60: `install`（`cache: 'reload'` 取得＋`skipWaiting`）
  - L62–68: `activate`（旧キャッシュ削除＋`clients.claim`）
  - L70–92: `fetch`（全同一オリジン Network-First ＋ オフラインフォールバック）

### スタイルシート (`css/`)
- **`css/base.css` (317行)**
  - L6–34: `:root` 基本変数（`--safe-top`, `--safe-bottom`, `--app-h`, デフォルトテーマ色）
  - L35–155: 世界観・属性別動的テーマ（`shrine/fire`, `sea/water`, `wind/train`, `cyber`, `orbital/null`, `sky/light/arena`, `dark/wb`, `event/raid`）
  - L156–176: 5重タッチ防御 Layer 1（全体）& Layer 2（入力欄16px例外）
  - L177–204: `html, body`（`position: fixed` 不使用）＋ `.safe-probe`
  - L205–258: `#app-shell` 3行グリッド、standalone/fullscreen上書き（L226）、`.ios-statusbar-fix`（L248）
  - L259–317: 50/50上下分割（`#top-zone` `pointer-events: none` L269、`#bottom-zone` L303）
- **`css/ui.css` (408行)**
  - L6–31: ピクセルベベルパネル / L32–93: ボタン系統 / L94–126: サブタブ帯
  - L127–184: 下部ヘッダー＆各種行レイアウト / L185–212: 細身ドラッグ可能スクロールバー
  - L213–251: 5固定ボトムナビ（親指ゾーン） / L252–260: ドットアイコンcanvas枠
  - L261–297: 7段階レアリティバッジ・タグピル（省略禁止） / L298–319: HP/ATB/BREAKゲージ
  - L320–373: トースト・モーダル / L374–399: スライダー・引継ぎテキスト入力欄 / L400–408: 画面遷移アニメ
- **`css/screens.css` (594行)**
  - L6–38: 上部HUD / L39–82: 行動順ドット絵バー / L83–161: 上部45%詳細オーバーレイ（非暗転）
  - L162–209: ホーム / L210–296: 出撃・Prep（自動周回＆自動売却）
  - L297–413: 戦闘下操作盤（固定高行＋固定2行ログ L390） / L414–437: リザルト
  - L438–539: キャラ統合（編成/育成/装備）＋装備刻印4空枠（L507）
  - L540–564: 召喚 / L565–594: 図鑑・設定

### コア層 (`js/core/`)
- **`js/core/guard.js` (248行)** → `G.Guard` (L241)
  - L14–32: 入力判定・iOS/Standalone判定 / L33–60: `syncSafeVars`（`.safe-probe`計測＆`--app-h`補正）
  - L61–131: `initTouchDefense`（`gesture*`/`dblclick`/`selectstart`/`contextmenu`遮断＋440ms/40px連打遮断＆`touchend`クリック補償＋`focusout`スクロールリセット）
  - L132–153: `initServiceWorker`（HTTP/S限定、`updateViaCache:'none'`、`controllerchange`1回リロード）
  - L154–229: `setTheme`, `bindSwipe`, `bindLongPress` / L230–240: `init`
- **`js/core/dom.js` (181行)** → `G.DOM` (L167)
  - L10–30: `el`（安全生成、`textContent`のみ）, `clear` / L31–39: `renderPreserveScroll`
  - L40–125: `makeIcon`, `makeUnitThumb`, `flushPendingCanvases`（アトラス読込完了後の遅延ドット描画）
  - L126–166: `makeRarityBadge`, `makeMeter`, `showToast`, `showModal`, `closeModal`
- **`js/core/crypto_save.js` (249行)** → `G.CryptoSave` (L238)
  - L25–88: `utf8Bytes`, `rotr`, `sha256Hex`（純JS FIPS 180-2）
  - L89–121: `sanitizeObject`（プロトタイプ汚染除外）, `clampInt`, `clampNum`
  - L122–145: `signPayload`, `verifyEnvelope` / L146–196: IndexedDBヘルパー
  - L197–237: `save`, `load`（IDB/LS二重スロット）, `clearAll`, `exportCode`, `importCode`
- **`js/core/audio.js` (274行)** → `G.Audio` (L266)
  - L18–73: `ensureContext`, `bindUnlockEvents`（`suspended`/`interrupted`両方から同期復帰＋無音バッファ）
  - L74–119: `tone`, `noiseBurst` / L120–221: `playSe`（tap/hit/crit/skill3/heal/buff/debuff/break/win/lose/summon等）
  - L222–265: `stopBgmLoop`, `startBgmLoop`, `setBgm`, `setVolumes`, `getVolumes`

### データ層 (`js/data/`)
- **`js/data/atlas_meta.js` (19行)**: `ATLAS_FILES`(L3), `UNITS_META`(L16, 44体), `VFX_META`(L17, 43種), `ICON_META`(L18), `BG_META`(L19, 11種各`256x344`)
- **`js/data/constants.js` (178行)** → `G.Const` (L150)
  - L6–28: `RARITIES` 7段階・倍率・売却金貨・召喚確率 / L30–53: 属性6・種族7・クラス7・装備5種別・4部位
  - L54–72: `STATUS_DEFS`(6種) / `BUFF_DEFS`(8種) / L75–89: `elementFactor`
  - L92–106: `SYNERGIES`(13種) / L110–148: `compareHeroes`, `compareEnemies`, `compareGear`
- **`js/data/roster_data.js` (561行)** → `G.Roster` (L552)
  - L7–30: `sk`, `ab` ビルダー / L35–288: `H01–H18` / L289–375: 新規 `H19–H24`
  - L378–393: 一般敵 `E01–E12` / L396–551: ボス `B01–B08`（`B08`含む）
- **`js/data/gear_data.js` (161行)** → `G.GearData` (L153)
  - L10–74: `SET_DEFS`（一般6・イベント3・レイド6・闘技場2・WB1＝全18セット）
  - L83–109: 72テンプレート展開 / L112–142: `createGearInstance`（`options:[null,null,null,null]`）
- **`js/data/stages_data.js` (290行)** → `G.Stages` (L275)
  - L9–52: メイン6エリア×10戦場×4WAVE / L55–90: 常設3イベント×5戦場
  - L93–124: 闘技場6相手 / L127–165: 6属性レイドLv1–10 / L168–197: ワールドボス8人戦
  - L201–255: 鍛錬場20種×3難易度 / L256–274: `getNextStage`

### エンジン層 (`js/engine/`)
- **`js/engine/state.js` (719行)** → `G.State` (L691)
  - L9–57: `makeEmptyHero`, `createFreshState` / L58–185: `sanitizeAndClamp`（全項目検証）
  - L186–225: `scheduleSave`, `init`, `get`, `getGearByUid`, `getEquippedOwner`, `getActiveSynergies`
  - L226–324: `computeHeroStats`（基礎＋戦闘成長＋覚醒＋装備＋セット＋シナジー＋鍛錬特効）
  - L325–409: `canAwaken`, `doAwaken`, `applyPostBattleGrowth`, `recordSkillUse`
  - L410–450: `rollStageDrops`（自動売却判定込み） / L451–561: `equipGear`, `autoEquipHero`, `toggleGearLock`, `sellSingleGear`, `bulkSellGear`
  - L562–664: `doSummon`, `exchangePity`, `exchangeEventReward` / L665–690: `markSeen`, `markCleared`, `replaceState`, `resetState`
- **`js/engine/ai.js` (127行)** → `G.AI` (L124)
  - L8–95: `chooseAction`（瀕死回復・異常解除・BREAK狙い・バフ/デバフ・最適技選択）
  - L96–123: `selectOffensiveTargets`（属性有利・BREAK中・低HP優先）
- **`js/engine/battle.js` (823行)** → `G.Battle` (L811)
  - L10–94: `makeCombatant`, `layoutPositions`（264×240最適配置：4v4・巨大ボス・WB8人）
  - L95–138: `buildWaveEnemies` / L139–222: `start`（セッション周回引き継ぎ対応）
  - L223–273: `pushLog`, `setSpeed`, `toggleAutoRepeatOff`, `setWbPage`, `retreat`, `getEffStat`
  - L274–346: `getActionOrder`（行動順シミュレーション）, `applyEndOfTurnTicks`（火傷/裂傷/継続回復）
  - L347–501: `executeSingleHit`（連撃1ヒット毎の計算・全体バフ集約ポップ・BREAK・撃破粒子）
  - L502–580: `startNextQueuedAction`（1体ずつ行動解決・同時攻撃禁止）
  - L581–662: `finalizeBattle`（報酬・成長・自動周回継続 or リザルト遷移）
  - L663–806: `step`（WAVE進行右スクロール・ATB蓄積・攻撃/帰還モーション進行）
- **`js/engine/renderer.js` (556行)** → `G.Renderer` (L544)
  - L45–72: `loadAtlases`, `getAtlas` / L73–145: ヒットストップ・コンボ・VFX/ポップ/消滅粒子プール
  - L146–171: `drawParallaxBg`（264×240全面ベース＋3層オーバーラップ右流しスクロール）
  - L172–239: `drawUnitSprite`（残像/白ハイライト/影対応）, `drawMiniUnitBars`（敵HP/BREAK/異常アイコン）
  - L240–308: `updateAndDrawPools`（放物線ポップ・コンボ表示・VFX・粒子）
  - L309–385: `drawBattleScene`, `drawHomeScene`, `drawPreviewScene`（下55%配置 `footY=228`）
  - L386–467: `startSummonCinema`, `drawSummonScene`（魔法陣・光柱・レアリティ別演出）
  - L468–543: `tick`（60fps/30fps省電力・非表示自動停止）, `renderFrame`, `init`, `setMode`

### UI層 (`js/ui/`) ＆ エントリー (`js/main.js`)
- **`js/ui/ui_home.js` (163行)** → `G.UIHome` (L158)
  - L8–69: `renderTopOverlay`, `renderHeroTopDetail`（上部45%詳細、再タップ開閉）
  - L70–155: `render`（編成隊員カード・即出撃ショートカット・戦力サマリ）
- **`js/ui/ui_quest.js` (507行)** → `G.UIQuest` (L500)
  - L19–75: `resolveStageFromLast`, `syncTopForQuest` / L76–118: `renderQuest`（6モード切替）
  - L119–378: `buildMainList`, `buildEventList`（交換所含む）, `buildArenaList`, `buildRaidList`（Lvスライダー）, `buildWbList`, `buildTrainList`
  - L383–491: `renderPrep`（出撃前確認・自動周回ON/OFF・**自動売却設定の唯一配置**） / L492: `swipeMode`
- **`js/ui/ui_battle.js` (326行)** → `G.UIBattle` (L321)
  - L8–85: `renderBattle`（速度切替・自動周回途中OFF・WB前後衛切替・撤退・固定2行ログ）
  - L86–204: `syncLiveBars`（行動順ドットバー＋味方HP/ATB/CT/バフ状態更新）
  - L208–320: `renderResult`（成長結果・ドロップ・自動売却結果・再戦・**次の戦場へ**）
- **`js/ui/ui_chara.js` (509行)** → `G.UIChara` (L505)
  - L18–109: `getOwnedSortedHeroes`, `syncTopPreview`, `renderGearTopDetail`（刻印枠1〜4表示）
  - L110–156: `render`（`編成 / 育成 / 装備` サブタブ統合）
  - L157–237: `buildPartyView`（通常4人＆WB8人編成・シナジー表示）
  - L238–296: `buildGrowthView`（覚醒・技熟練・成長ステ、`scrollIntoView`対応）
  - L297–497: `buildGearView`（おまかせ装備・個別着脱・ロック・一括売却チップ全種/一般/祭事/レイド/闘技/WB）
- **`js/ui/ui_summon.js` (185行)** → `G.UISummon` (L182): バナー選択・単発/10連・演出連動・天井交換モーダル(L148)
- **`js/ui/ui_codex.js` (267行)** → `G.UICodex` (L263): スティッキー5タブ(L105)・仲間/敵/装備/シナジー/戦術規則(L140–262)
- **`js/ui/ui_settings.js` (181行)** → `G.UISettings` (L178): BGM/SE音量・省電力表示・速度初期値・引継ぎコード入出力・データ初期化
- **`js/main.js` (171行)** → `G.Main` (L159): `renderNav`(L20), `renderOther`(L43), `refreshCurrent`(L85), `navigate`(L97), `openPrep`(L105), `startBattle`(L112), `boot`(L129)

---

## 4. グローバル名前空間（`window.GAME`）契約

`index.html` の読込順に以下が登録される（循環参照禁止）：
`Guard` → `DOM` → `CryptoSave` → `Audio` → `ATLAS_FILES / UNITS_META / VFX_META / ICON_META / BG_META` → `Const` → `Roster` → `GearData` → `Stages` → `State` → `AI` → `Battle` → `Renderer` → `UIHome / UIQuest / UIBattle / UIChara / UISummon / UICodex / UISettings` → `Main`
