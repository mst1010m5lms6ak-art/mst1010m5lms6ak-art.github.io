# 異界超越 — コード＆アセット地図（`CODE_MAP.md`）

> 改修時に全ファイルを読まず、該当ファイル・該当行へ直接アクセスしてトークンを節約するための索引地図です。
> **総ファイル数**: コード/設定 **36** ＋ アセットPNG **33** ＋ docs **3** ＝ **72 / 100**（最終更新: 2026-12-06 / Build `3.1.0` / Schema `v4` / SW `ikai-chouetsu-v3-1-1`）
> **v3.1 差分（+2 ファイル）**:
> - 追加: `js/ui/tab_items.js`（独立「所持品」5タブ目）, `assets/sprites/enemies_big_atlas.png`（6属性少しでかいスライム `64×64`×6F）
> - 拡張/刷新: `heroes_atlas.png`（全28体 4F待機/4F歩行/2F攻撃統一・武器手元密着・`tetsujin`/`yakumo`/`souga` 刷新）, `heroes_bike_atlas.png`（6車種完全差別化）, `enemies_atlas.png`（24→29行・人外目刷新・5属性通常スライム追加）, `bosses_*_atlas.png` 全5枚（全26体刷新＋`bosses_raid_atlas.png` 行6に王冠なし巨大粘体 `b_raid_grangel` 追加＝全27体）

---

## 1. 目的別クイック逆引き

| やりたいこと | 最初に見るファイル |
|---|---|
| キャラ追加（34体）・差別化バイク6体・蒼炎狼・スキル倍率 | `js/data/characters.js` / `js/data/assets_meta.js` |
| 通常敵（35体・大小スライム12種含む）・BOSS（27体・`b_raid_grangel`含む） | `js/data/enemies.js` / `js/data/bosses.js` |
| 装備・品質・欠片突破コスト・OP予約（`opts: []`） | `js/data/equipment.js` / `js/data/constants.js` / `js/core/state.js` |
| 将来システム「超越」の追加 | `js/data/constants.js` / `js/core/state.js` / `js/battle/formulas.js` / `js/ui/tab_chara.js` |
| 編成（縦スクロール）・育成装備（無スクロール）・装備袋・控え16 | `js/ui/tab_chara.js` / `js/core/state.js` |
| 独立「所持品」タブ（通貨・証・イベ素材8種・装備/仲間欠片） | `js/ui/tab_items.js` / `js/core/state.js` |
| 出撃・横スムーズスクロール棚（通常6章＆記録棚8章）・レイド7種 Lv.1〜10 | `js/data/areas_events.js` / `js/ui/tab_sortie.js` |
| 各戦場内共通交換シート（`IKAI.SHOP_UI.open`） | `js/ui/tab_shop.js` / `js/data/areas_events.js` |
| 戦闘バランス・推奨戦力・ダメージ式・BREAK・総力戦4×3 | `js/battle/formulas.js` / `js/battle/engine.js` |
| リアルタイム戦況（非操作絵印）・DPS・11行固定見切れゼロログ | `js/ui/battle_bar.js` / `js/battle/engine.js` |
| 待機等速1×・戦闘中移動倍速・上下非接触配置・行動上限240 | `js/battle/engine.js` / `css/layout.css` / `index.html` |
| BOSS/大型敵足元バー・シールド楕円廃止・行動順バー・全34固有技3演出 | `js/battle/renderer.js` (`drawUltEffect:L706`) |
| 背景パノラマ（480px）・環境粒子・テーマ27種 | `js/battle/background.js` |
| SafeArea境界線・上下分割・PWA拡大防止・5タブナビ・コンパクトシート | `css/reset_safearea.css` / `css/layout.css` / `js/ui/shell.js` |
| 統一ゴシックフォント・厳密1:1 9-slice UI・`.shelf-*`・`.roster-scroll-host` | `css/theme.css` / `css/components.css` / `js/core/util.js` |
| 図鑑（詳細3種無スクロール・動的件数 `62/35/27`・`lore` 専用・状態異常27） | `js/ui/tab_codex.js` / `js/data/constants.js` |
| 手引き（ヘルプ）・旅の案内7ステップ・SE設定・旅の記録 | `js/data/help_tutorial.js` / `js/ui/tab_settings.js` / `js/ui/shell.js` |
| セーブ・v1/v2/v3→v4移行・SHA-256署名・未来版二重防御 | `js/core/security.js` / `js/core/storage.js` / `js/core/state.js` |
| 効果音（斬/打/貫・6属性魔法・バイク・狼・奥義・break） | `js/core/audio.js` |
| キャッシュ更新（PWA/オフライン） | `sw.js`（現在 `ikai-chouetsu-v3-1-1`） |

---

## 2. コード＆設定ファイル一覧（全 36 ファイル・実測行数）

| ファイル | 行数 | バイト | 役割 |
|---|---:|---:|---|
| `PrivacyInfo.xcprivacy` | 30 | 961 | iOS App Store 提出用プライバシーマニフェスト |
| `manifest.webmanifest` | 45 | 1,044 | PWA マニフェスト（`standalone` / `portrait`） |
| `index.html` | 129 | 6,849 | エントリー（Strict CSP / SafeArea / 閲覧専用2層Canvas / カットインDOM / 5タブナビ / `tab_items.js` 読込） |
| `sw.js` | 132 | 4,008 | Service Worker（`ikai-chouetsu-v3-1-1` / 68 URL プリキャッシュ / リダイレクト拒否 / ユーザー承認更新） |
| `css/reset_safearea.css` | 188 | 4,920 | リセット・`touch-action: manipulation`・`input 16px`・SafeArea真鍮リベット境界・iOSぼかし防止帯 |
| `css/theme.css` | 89 | 2,373 | カラー・品質色・属性色・統一ゴシックフォント（`--font-num: var(--font-ui)`） |
| `css/layout.css` | 433 | 10,069 | 上下2分割・5列 `.main-nav`・1:1 9-slice `.sheet-dialog`・`.is-compact` 固有高・属性カットイン・ピルトースト |
| `css/components.css` | 1,642 | 37,265 | 厳密1:1 9-slice全UI・小型要素立体ベベル・BOSS正方形枠・`.shelf-*`・`.roster-scroll-host`・`.st-ico-chip`・`.item-*`・`.tut-*` |
| `js/core/config.js` | 34 | 1,005 | 定数（`APP_BUILD: '3.1.0'`, `SCHEMA_VERSION: 4`, `MAX_EVENT_TIER: 10`, `MAX_RAID_LV: 10`, `MAX_BATTLE_TURNS: 240`） |
| `js/core/security.js` | 194 | 7,902 | 純JS SHA-256・プロトタイプ汚染拒否・深さ制限パーサ・署名付き封筒 |
| `js/core/storage.js` | 185 | 5,660 | IndexedDB + localStorage 二重スロット原子的保存・破損ロールバック・未来スキーマ保護 |
| `js/core/audio.js` | 404 | 14,465 | SE専用シンセ（0〜100%・`tanh`ソフトクリッパー・ポリ18） |
| `js/core/util.js` | 494 | 17,991 | 安全DOMビルダー（`h`）・厳密整数16/32pxアイコン・BOSS正方形統一 `makeUnitThumb`・数字なし星・`ScrollView` |
| `js/core/state.js` | 1,192 | 46,907 | 状態管理・v1/v2/v3→v4移行・`equipShards`・`raidMaxLv`（`raid_slime` 追加）・未来版二重防御 |
| `js/data/constants.js` | 205 | 15,722 | 属性6/種族7/クラス7/品質5（`shard`付）/`EQUIP_BREAKTHROUGH_COST`/8イベ素材/状態異常26+BREAK |
| `js/data/assets_meta.js` | 230 | 12,000 | 全33 PNG プリロード・`enemies_big`・`BIG_ENEMY_ROW`・`isBigEnemy()`・実測 **157件** `SPRITE_BOUNDS` |
| `js/data/characters.js` | 579 | 51,997 | 全34キャラ定義（バイク6体 `isBike: true`・四足蒼炎狼 `souga`・3技・固有・星7ツリー・図鑑専用 `lore`） |
| `js/data/enemies.js` | 243 | 23,680 | 全 **35** 通常敵定義（虫系0・全6属性通常スライム＋6属性大スライム含む・図鑑専用 `lore`） |
| `js/data/bosses.js` | 328 | 26,445 | 全 **27** BOSS 定義（通常6・イベ8・塔3・レイド**7**［`b_raid_grangel` 追加］・総力戦3・図鑑専用 `lore`） |
| `js/data/equipment.js` | 206 | 19,055 | 全14セット56装備定義（2/4セット効果・固定品質個性・図鑑専用 `lore`） |
| `js/data/synergies.js` | 108 | 8,216 | 全22編成シナジー定義・`evaluate()` |
| `js/data/areas_events.js` | 457 | 23,511 | 通常6×5（表紙グラデ＆大小スライム配置）・常設8イベ×10段階・塔3×100F・レイド7×Lv.1〜10（`raid_slime` 3連戦）・総力戦3・交換 |
| `js/data/help_tutorial.js` | 120 | 10,898 | 旅の案内 **7ステップ**（`heroId`/`tag`/`point` 付）＆手引き本文（v3.1全仕様反映・メタ発言0） |
| `js/battle/formulas.js` | 396 | 17,145 | 能力計算・AV/ダメージ式・推奨戦力・レイド/塔BOSSバランス係数 |
| `js/battle/background.js` | 624 | 37,071 | 4層シームレス視差背景（`480px` 非反復パノラマ・環境粒子・全27テーマ） |
| `js/battle/engine.js` | 1,890 | 77,234 | フルオート純CT戦闘エンジン（待機等速1×・戦闘中移動倍速・上下非接触 `gapY>=70`・同時攻撃0・行動上限240） |
| `js/battle/renderer.js` | 1,156 | 50,137 | 60fps 2層Canvas描画（シールド楕円廃止・大型敵44pxバー・全幅ぬるぬる行動順バー・全34固有 `drawUltEffect`） |
| `js/ui/shell.js` | 376 | 15,643 | 5タブ外枠（`所持品` 追加）・`openSheet(..., opts)`・旅の案内7ステップ（進捗ダイヤドット＋ポイント帯）・SW更新バナー |
| `js/ui/battle_bar.js` | 520 | 24,409 | クイックバー（戦力隣 `〇勝` 削除）・無スクロール戦況（状態異常非操作 `<span>` 化・`DPS`・11行固定ログ） |
| `js/ui/tab_sortie.js` | 1,015 | 48,006 | 出撃タブ（`mountSmoothShelf` 共通横スクロール棚：通常6章＆記録棚8章・前後章ボタン削除・6px遅延ドラッグ・レイド7種） |
| `js/ui/tab_chara.js` | 1,167 | 60,464 | キャラタブ（`編成` 上部4枠固定＋縦スクロール一覧・`育成 ▶`＆ページャー削除・`育成・装備`・`装備袋`・`控え16`） |
| `js/ui/tab_items.js` | 202 | 8,337 | **NEW** 独立「所持品」タブ（`すべて / 通貨・素材 / 装備欠片 / 仲間欠片`、`突破可` 表示＆タップ遷移） |
| `js/ui/tab_shop.js` | 107 | 4,760 | 共通交換シートヘルパー `IKAI.SHOP_UI.open(mode, evId)` |
| `js/ui/tab_codex.js` | 376 | 22,579 | 図鑑タブ（5等分・動的敵件数 `62/35/27`・`isBike` 二輪タグ・詳細3種無スクロール・`lore` 唯一表示） |
| `js/ui/tab_settings.js` | 181 | 8,538 | 設定タブ（手引き・旅の案内・SE音量・カットイン・なめらかさ・旅の記録・初期化；足跡＆所持品一覧を削除） |
| `js/main.js` | 38 | 1,332 | 起動ブートストラップ |

---

## 3. 主要 JS 関数・実測行番号索引

- **`js/battle/engine.js` (1890L)**: `isBikeDef:L70`, `spawnExhaust:L75`, `makeUnit:L88`, `pushLog:L181`, `spawnPopup:L186`, `spawnVfx:L218`, `spawnParticle:L228`, `spawnSmear:L233`, `spawnRing:L238`, `triggerHitstop:L243`, `applyHitImpact:L247`, `addStatus:L256`, `chipBreak:L356`, `snapshotTeam:L389`, `spawnWave:L430`, `assignPositions:L507`, `setStageHeight:L585`, `clearCutin:L596`, `showCutin:L621`, `startIdleMarch:L668`, `syncIdleAllies:L708`, `startStage:L717`, `retreat:L781`, `startArena:L790`, `getTurnOrderEntries:L810`, `getTurnOrder:L833`, `chooseSkill:L838`, `pickTargets:L866`, `applyStartOfTurnTicks:L914`, `tickStatusDurations:L980`, `healUnit:L993`, `dealRawDamage:L1015`, `startNextTurn:L1088`, `beginAction:L1147`, `playHitSe:L1194`, `executeHit:L1206`, `checkWaveOrBattleEnd:L1389`, `finishBattle:L1430`, `step:L1602`, `isBattleLocked:L1852`, `isInAutoLoopBattle:L1856`
- **`js/battle/formulas.js` (396L)**: `addMods:L7`, `calcEquipStats:L23`, `calcHeroStats:L54`, `calcUnitPower:L173`, `calcTeamPower:L185`, `calcPartyPower:L197`, `calcAssaultTotalPower:L201`, `calcRawArenaPower:L208`, `calcStageRecPower:L220`, `powerCompareMeta:L252`, `calcFoeStats:L261`, `getEffSpd:L286`, `baseAV:L295`, `computeDamage:L300`
- **`js/battle/renderer.js` (1156L)**: `getFlashBuf:L25`, `init:L35`, `resize:L51`, `startLoop:L66`, `stopLoop:L72`, `tick:L79`, `drawNinePanel:L96`, `drawGaugeFill:L126`, `drawFrame:L138`, `drawIdleMarchRibbon:L277`, `drawMarchPill:L287`, `drawUnit:L301`, `drawTargetingLines:L374`, `drawReticles:L396`, `drawUnitHud:L417`, `drawTurnOrderBar:L491`, `drawActionBanner:L610`, `hexPoly:L639`, `starBurst:L649`, `drawGear:L660`, `drawSlashLine:L683`, `drawUltEffect:L706`
- **`js/battle/background.js` (624L)**: `hexRgb:L42`, `mixHex:L46`, `buildThemeCache:L91`, `drawMidProps:L226`, `render:L549`, `renderAmbient:L574`
- **`js/core/audio.js` (404L)**: `makeTanhCurve:L30`, `ensureCtx:L41`, `applyVolume:L102`, `unlock:L113`, `tone:L153`, `noise:L181`, `play:L204`, `setVolume:L390`
- **`js/core/security.js` (194L)**: `sha256:L44`, `sanitizeTree:L89`, `safeParse:L112`, `sealEnvelope:L139`, `openEnvelope:L152`
- **`js/core/storage.js` (185L)**: `openIDB:L13`, `loadBest:L102`, `saveAtomic:L142`, `saveSync:L154`, `exportRecord:L163`, `wipeAll:L167`
- **`js/core/state.js` (1192L)**: `createFreshState:L23`, `validateAndHydrate:L121`, `rollDropQuality:L449`, `addEquipShards:L463`, `sellShardValue:L468`, `addEquipDrop:L475`, `getEquipOwner:L493`, `equipItem:L502`, `unequipSlot:L516`, `toggleLockEquip:L524`, `canBreakEquip:L534`, `breakthroughEquip:L541`, `autoEquipHero:L559`, `getNavNotices:L612`, `sellValue:L633`, `sellEquipOne:L638`, `previewBulkSell:L651`, `executeBulkSell:L669`, `grantHero:L694`, `addShards:L712`, `breakthroughHero:L717`, `canToggleTreeNode:L736`, `toggleTreeNode:L752`, `resetTree:L763`, `setAssaultSlot:L783`, `autoFillAssaultTeams:L801`, `savePreset:L830`, `loadPreset:L851`, `buyShopItem:L892`, `computeOfflineReward:L927`, `claimOfflineReward:L963`, `generateArenaMatch:L999`, `isStageUnlocked:L1049`, `getRaidMaxLv:L1067`, `unlockNextRaidLv:L1071`, `load:L1081`, `importRecord:L1094`, `resetAll:L1112`
- **`js/core/util.js` (494L)**: `h:L7`, `clearEl:L46`, `starsText:L51`, `starsEl:L58`, `icoEl:L91`, `tokenIcoEl:L99`, `curIcoEl:L107`, `elIcoEl:L114`, `raceIcoEl:L119`, `clsIcoEl:L124`, `statusIcoEl:L130`, `equipIconEl:L143`, `makeUnitThumb:L155`, `sortHeroes:L210`, `sortFoes:L221`, `sortEquipInsts:L248`, `drawPixelText:L282`, `createScrollView:L337`
- **`js/data/areas_events.js` (457L)**: `buildTowerStage:L221`, `buildRaidStage:L289`, `buildAssaultStage:L351`, `buildShopItems:L374`
- **`js/data/assets_meta.js` (230L)**: `preload:L142`, `isBikeHero:L169`, `isBigEnemy:L173`, `getSpriteRect:L177`, `getSpriteBounds:L200`, `onReady:L209`
- **`js/ui/shell.js` (376L)**: `registerTab:L24`, `syncSafeAreaViewport:L29`, `buildNav:L37`, `updateNavBadges:L63`, `renderHeaderCurrencies:L69`, `switchTab:L98`, `renderActiveTab:L111`, `openSheet:L121`, `closeSheet:L149`, `toast:L157`, `openTutorialSheet:L169`, `openOfflineRewardSheet:L232`, `registerSW:L265`, `init:L295`
- **`js/ui/battle_bar.js` (520L)**: `statusSig:L20`, `fillStatusStrip:L27`, `stopLiveLoop:L53`, `fitLogText:L62`, `mountLiveView:L76`, `render:L436`
- **`js/ui/tab_sortie.js` (1015L)**: `recBadge:L34`, `makeExchangeBtn:L39`, `clearArenaTimer:L50`, `startArenaSearch:L58`, `openArenaDetailSheet:L75`, `mountSmoothShelf:L136`, `renderNormalShelf:L341`, `renderNormalDetail:L402`, `renderEventShelf:L482`, `renderEventDetail:L539`, `renderArena:L618`, `renderTower:L715`, `renderRaids:L813`, `renderAssault:L880`, `render:L957`
- **`js/ui/tab_chara.js` (1167L)**: `canBreakHero:L25`, `formatEquipStats:L32`, `diffChip:L51`, `previewEquipDiff:L59`, `countHeroFilters:L80`, `openSynergySheet:L84`, `openHeroFilterSheet:L101`, `openEquipPickerSheet:L138`, `openEquipDetailSheet:L243`, `openAutoSellSheet:L388`, `openBulkSellSheet:L423`, `renderTeamNoScroll:L472`, `renderGrowNoScroll:L683`, `renderBagSub:L960`, `renderPresetsSub:L1080`, `render:L1112`
- **`js/ui/tab_items.js` (202L)**: `slotIdxOf:L18`, `hasBreakableEquip:L25`, `canBreakHeroById:L33`, `renderCurrencies:L43`, `renderEquipShards:L79`, `renderHeroShards:L118`, `render:L175`
- **`js/ui/tab_shop.js` (107L)**: `openExchange:L9` (`IKAI.SHOP_UI.open` / `openEventShop`)
- **`js/ui/tab_codex.js` (376L)**: `openHeroCodexSheet:L15`, `openFoeCodexSheet:L95`, `openEquipCodexSheet:L154`, `render:L204`
- **`js/ui/tab_settings.js` (181L)**: `openHelpSheet:L10`, `openRecordSheet:L24`, `render:L72`

---

## 4. アセット PNG 一覧（全 33 ファイル・実測解像度＆容量）

### スプライト（9枚 — `asset-studio` v2.2.0 準拠自作・全96体）
| ファイル | 解像度 | 容量 | 構成 |
|---|---:|---:|---|
| `assets/sprites/heroes_atlas.png` | `480×1568` | 137.7 KB | 味方27体＋蒼炎狼 `souga`（row 27）＝28体×10F（`48×56`/F、`f0..3`待機/`f4..7`歩行/`f8..9`攻撃、武器密着） |
| `assets/sprites/heroes_bike_atlas.png` | `720×336` | 32.7 KB | 6属性差別化バイク6体（`renji, kaito, sorato, lumina, chloe, gears`）×10F（`72×56`/F） |
| `assets/sprites/enemies_atlas.png` | `288×1392` | 61.5 KB | 通常敵24体（人外目刷新）＋5属性通常スライム＝**29体**×6F（`48×48`/F） |
| `assets/sprites/enemies_big_atlas.png` | `384×384` | 21.9 KB | **NEW** 6属性少しでかいスライム＝**6体**×6F（`64×64`/F） |
| `assets/sprites/bosses_normal_atlas.png` | `384×576` | 72.8 KB | 通常BOSS 6体×4F（正方形 `96×96`/F・全面刷新） |
| `assets/sprites/bosses_event_atlas.png` | `384×768` | 72.3 KB | イベントBOSS 8体×4F（正方形 `96×96`/F・全面刷新） |
| `assets/sprites/bosses_tower_atlas.png` | `448×336` | 59.8 KB | 塔BOSS 3体×4F（正方形 `112×112`/F・全面刷新） |
| `assets/sprites/bosses_raid_atlas.png` | `448×784` | 124.6 KB | レイドBOSS **7体**×4F（正方形 `112×112`/F・6属性刷新＋row 6 王冠なし `b_raid_grangel`） |
| `assets/sprites/bosses_assault_atlas.png` | `448×336` | 37.0 KB | 総力戦BOSS 3体×4F（正方形 `112×112`/F・全面刷新） |

### UI パーツ＆9-Slice（18枚）
| ファイル | 解像度 | 容量 | 用途 |
|---|---:|---:|---|
| `assets/ui/frame_brass.png` | `48×48` | 0.3 KB | 立体真鍮 9-slice 枠（厳密 1:1 `8 / 8px`） |
| `assets/ui/frame_steel.png` | `48×48` | 0.3 KB | 立体鋼鉄 9-slice 枠（厳密 1:1 `8 / 8px`） |
| `assets/ui/frame_codex.png` | `48×48` | 0.4 KB | 立体羊皮紙調 9-slice 枠（厳密 1:1 `8 / 8px`） |
| `assets/ui/frame_boss.png` | `48×48` | 0.3 KB | 立体深紅 9-slice 枠（厳密 1:1 `8 / 8px`） |
| `assets/ui/btn_pri_9.png` | `36×36` | 0.3 KB | 主要ボタン 9-slice（厳密 1:1 `7 / 7px`） |
| `assets/ui/btn_sec_9.png` | `36×36` | 0.2 KB | 補助ボタン 9-slice（厳密 1:1 `7 / 7px`） |
| `assets/ui/btn_dan_9.png` | `36×36` | 0.3 KB | 危険/売却ボタン 9-slice（厳密 1:1 `7 / 7px`） |
| `assets/ui/tab_off_9.png` | `48×36` | 0.2 KB | 尖塔タブ非選択 9-slice（厳密 1:1 `8 8 4 8 / 8px 8px 4px 8px`） |
| `assets/ui/tab_on_9.png` | `48×36` | 0.2 KB | 尖塔タブ選択 9-slice（厳密 1:1 `8 8 4 8 / 8px 8px 4px 8px`） |
| `assets/ui/ui_panels.png` | `192×48` | 1.0 KB | Canvas 描画用 48×48×4 9-slice パネル集 |
| `assets/ui/ui_buttons.png` | `384×96` | 1.7 KB | 立体鍛造ボタンシート |
| `assets/ui/ui_nav_controls.png` | `256×64` | 0.9 KB | 1:1 トグル＆スクロールつまみ |
| `assets/ui/ui_gauges.png` | `160×64` | 0.4 KB | 1:1 ゲージ帯（緑y16/赤y26/金y36/青y46/白y56） |
| `assets/ui/ui_slots_badges.png` | `256×64` | 2.2 KB | 5品質装備枠（32×32）＆3正方形ユニット枠 |
| `assets/ui/ui_icons.png` | `192×80` | 3.3 KB | 16×16 各種UI/属性/種族/職業アイコン |
| `assets/ui/status_icons.png` | `144×48` | 4.6 KB | 16×16×27 文字なし状態異常・強化・BREAK絵印 |
| `assets/ui/event_tokens.png` | `128×16` | 1.5 KB | 16×16×8 イベント固有素材アイコン |
| `assets/ui/equip_icons.png` | `160×80` | 2.2 KB | 20×20 装備アイコン（1px安全域付） |

### VFX ＆ アプリアイコン（6枚）
| ファイル | 解像度 | 容量 | 用途 |
|---|---:|---:|---|
| `assets/vfx/vfx_combat.png` | `200×560` | 23.4 KB | 40×40×5F 戦闘エフェクト |
| `assets/icons/icon-64.png` | `64×64` | 2.0 KB | ファビコン |
| `assets/icons/icon-180.png` | `180×180` | 4.2 KB | iOS Apple Touch Icon |
| `assets/icons/icon-192.png` | `192×192` | 4.2 KB | PWA アイコン |
| `assets/icons/icon-512.png` | `512×512` | 10.6 KB | PWA アイコン |
| `assets/icons/icon-1024.png` | `1024×1024` | 28.2 KB | App Store 用（SW対象外） |

---

## 5. ドキュメント（3ファイル）
- `docs/SPEC_RULES.md` — 必須・禁止ルール、確定仕様、予約設計
- `docs/CODE_MAP.md` — 本ファイル（全ファイル・新規/変更関数・実測行番号・アセット解像度）
- `docs/NEXT_PROMPT.md` — 次回改修・拡張用テンプレートプロンプト
