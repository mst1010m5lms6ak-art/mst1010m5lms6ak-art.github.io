# 異界超越 — コード＆アセット地図（`CODE_MAP.md`）

> 改修時に全ファイルを読まず、該当ファイル・該当行へ直接アクセスしてトークンを節約するための索引地図です。
> **総ファイル数**: コード/設定 35 ＋ アセットPNG 32 ＋ docs 3 ＝ **70 / 100**（最終更新: 2026-12-06 / Build `3.0.0` / Schema `v3` / SW `ikai-chouetsu-v3-0-1`）
> **v3.0 アセット差分（-1 / +10 = +9）**:
> - 削除: `assets/sprites/hero_bike_renji.png`
> - 追加: `assets/sprites/heroes_bike_atlas.png`（6属性バイク統合）, `assets/ui/frame_brass.png`, `frame_steel.png`, `frame_codex.png`, `frame_boss.png`, `btn_pri_9.png`, `btn_sec_9.png`, `btn_dan_9.png`, `tab_off_9.png`, `tab_on_9.png`

---

## 1. 目的別クイック逆引き

| やりたいこと | 最初に見るファイル |
|---|---|
| キャラ追加（34体）・バイク6体・人外狼・スキル倍率 | `js/data/characters.js` / `js/data/assets_meta.js` |
| 通常敵（24体）・BOSS（26体）・耐性調整 | `js/data/enemies.js` / `js/data/bosses.js` |
| 装備・品質・欠片突破コスト・OP予約（`opts: []`） | `js/data/equipment.js` / `js/data/constants.js` / `js/core/state.js` |
| 将来システム「超越」の追加 | `js/data/constants.js` / `js/core/state.js` / `js/battle/formulas.js` / `js/ui/tab_chara.js` |
| 編成（無スクロール）・育成装備（無スクロール）・装備袋・控え16 | `js/ui/tab_chara.js` / `js/core/state.js` |
| 出撃・重ね無限ループ記録棚・イベント10段階・レイドLv.1〜10 | `js/data/areas_events.js` / `js/ui/tab_sortie.js` |
| 各戦場内共通交換シート（`IKAI.SHOP_UI.open`） | `js/ui/tab_shop.js` / `js/data/areas_events.js` |
| 戦闘バランス・推奨戦力・ダメージ式・BREAK・総力戦4×3 | `js/battle/formulas.js` / `js/battle/engine.js` |
| リアルタイム戦況・DPS・11行固定見切れゼロログ | `js/ui/battle_bar.js` / `js/battle/engine.js` |
| 攻撃中ゲージ進行・戦闘外等速・新カットイン・行動上限240 | `js/battle/engine.js` / `css/layout.css` / `index.html` |
| BOSS足元バー・ぬるぬる行動順バー・全34キャラ固有技3演出 | `js/battle/renderer.js` (`drawUltEffect:L715`) |
| 背景パノラマ（480px）・環境粒子・テーマ27種 | `js/battle/background.js` |
| SafeArea境界線・上下分割・PWA拡大防止・4タブナビ | `css/reset_safearea.css` / `css/layout.css` / `js/ui/shell.js` |
| 立体 9-slice UI・無スクロール `.ns-pane`・記録棚 `.ev-deck-*` | `css/components.css` / `js/core/util.js` |
| 図鑑（詳細3種無スクロール・`lore` 専用・状態異常27） | `js/ui/tab_codex.js` / `js/data/constants.js` |
| 手引き（ヘルプ）・旅の案内・SE設定・旅の記録 | `js/data/help_tutorial.js` / `js/ui/tab_settings.js` |
| セーブ・v1/v2→v3移行・SHA-256署名・未来版二重防御 | `js/core/security.js` / `js/core/storage.js` / `js/core/state.js` |
| 効果音（斬/打/貫・6属性魔法・バイク・狼・奥義・break） | `js/core/audio.js` |
| キャッシュ更新（PWA/オフライン） | `sw.js`（現在 `ikai-chouetsu-v3-0-1`） |

---

## 2. コード＆設定ファイル一覧（全 35 ファイル・実測行数）

| ファイル | 行数 | バイト | 役割 |
|---|---:|---:|---|
| `PrivacyInfo.xcprivacy` | 30 | 961 | iOS App Store 提出用プライバシーマニフェスト |
| `manifest.webmanifest` | 45 | 1,044 | PWA マニフェスト（`standalone` / `portrait`） |
| `index.html` | 128 | 6,796 | エントリー（Strict CSP / SafeArea / 閲覧専用2層Canvas / 新カットインDOM / 4タブナビ / defer読込） |
| `sw.js` | 130 | 3,938 | Service Worker（`ikai-chouetsu-v3-0-1` / 64 URL プリキャッシュ / リダイレクト拒否 / ユーザー承認更新） |
| `css/reset_safearea.css` | 188 | 4,920 | リセット・`touch-action: manipulation`・`input 16px`・SafeArea真鍮リベット境界・iOSぼかし防止帯 |
| `css/theme.css` | 88 | 2,405 | カラー・品質色・属性色・文字サイズトークン |
| `css/layout.css` | 417 | 9,654 | 上下2分割・4列 `.main-nav`・9-slice `.sheet-dialog`（`fill`なし）・新属性カットイン・ピルトースト |
| `css/components.css` | 1,481 | 33,238 | 独立9-slice全UI・`clip-path`/引き伸ばし全廃・BOSS正方形枠・`.ev-deck-*`・`.ev-tier-grid`・`.raid-lv-grid`・`.ns-pane`・`.live-log-11`・`.roster-tile-grid`・`.grow-eq-grid`・`.codex-ns-box` |
| `js/core/config.js` | 34 | 1,005 | 定数（`APP_BUILD: '3.0.0'`, `SCHEMA_VERSION: 3`, `MAX_EVENT_TIER: 10`, `MAX_RAID_LV: 10`, `MAX_BATTLE_TURNS: 240`） |
| `js/core/security.js` | 194 | 7,902 | 純JS SHA-256・プロトタイプ汚染拒否・深さ制限パーサ・署名付き封筒 |
| `js/core/storage.js` | 185 | 5,660 | IndexedDB + localStorage 二重スロット原子的保存・破損ロールバック・未来スキーマ保護 |
| `js/core/audio.js` | 404 | 14,465 | SE専用シンセ（0〜100%・`tanh`ソフトクリッパー・ポリ18・斬/打/貫・6属性魔法・`bike`/`bikeUlt`/`wolf`/`ult`/`cutin`/`break`） |
| `js/core/util.js` | 494 | 17,991 | 安全DOMビルダー（`h`）・厳密整数16/32pxアイコン・BOSS正方形統一 `makeUnitThumb`・数字なし星・Q6並び替え・`ScrollView` |
| `js/core/state.js` | 1,192 | 46,878 | 状態管理・v1/v2→v3移行・`equipShards`・合成廃止＆`breakthroughEquip`/`canBreakEquip`/`sellShardValue`・`raidMaxLv`・`importRecord`未来版二重防御 |
| `js/data/constants.js` | 205 | 15,722 | 属性6/種族7/クラス7/品質5（`shard`付）/`EQUIP_BREAKTHROUGH_COST`/8イベ素材/状態異常26+BREAK |
| `js/data/assets_meta.js` | 208 | 10,740 | 全32 PNG プリロード・`heroes_bike`・`BIKE_ROW`・`isBikeHero()`・実測144件 `SPRITE_BOUNDS` |
| `js/data/characters.js` | 579 | 51,997 | 全34キャラ定義（バイク6体 `isBike: true`・四足蒼炎狼 `souga`・3技・固有・星7ツリー・図鑑専用 `lore`） |
| `js/data/enemies.js` | 173 | 16,083 | 全24通常敵定義（虫系0・`e_shadow_mage`＝月影仮面の星術士・図鑑専用 `lore`） |
| `js/data/bosses.js` | 317 | 25,317 | 全26 BOSS 定義（通常6・イベ8・塔3・レイド6・総力戦3・図鑑専用 `lore`） |
| `js/data/equipment.js` | 206 | 19,055 | 全14セット56装備定義（2/4セット効果・固定品質個性・図鑑専用 `lore`） |
| `js/data/synergies.js` | 108 | 8,216 | 全22編成シナジー定義・`evaluate()` |
| `js/data/areas_events.js` | 426 | 21,496 | 通常6×5・常設8イベ×10段階(`Ⅰ〜Ⅹ`)・塔3×100F・レイド6×有限Lv.1〜10・総力戦3・各交換カタログ（新6キャラ追加） |
| `js/data/help_tutorial.js` | 106 | 9,172 | 旅の案内6ステップ（`heroId`付）＆手引き本文（全ルール集約・メタ発言0） |
| `js/battle/formulas.js` | 396 | 17,145 | 能力計算・新6キャラアビリティ補正・AV/ダメージ式・推奨戦力・レイド/塔BOSSバランス係数 |
| `js/battle/background.js` | 624 | 37,071 | 4層シームレス視差背景（`480px` 非反復パノラマ・環境粒子・全27テーマ） |
| `js/battle/engine.js` | 1,883 | 76,754 | フルオート純CT戦闘エンジン（攻撃中ゲージ進行＆同時攻撃0・戦闘外1×等速・6属性バイク＆`souga`・連撃合算ログ・`getTurnOrderEntries`累積AV・`ultFx`・新カットイン・レイドLv解放・行動上限240） |
| `js/battle/renderer.js` | 1,165 | 50,362 | 60fps 2層Canvas描画（BOSSグランドバー＆WAVE廃止・統一足元HUD・全幅ぬるぬる `lerp` 行動順バー・全34キャラ固有 `drawUltEffect`） |
| `js/ui/shell.js` | 354 | 14,606 | 4タブ外枠・`openSheet(..., opts.noScroll)`・iOSダブルタップ/ピンチ拡大ガード・帰還報酬欠片通知・SW更新バナー |
| `js/ui/battle_bar.js` | 548 | 25,902 | クイックバー（自動周回一本化）＋無スクロールリアルタイム戦況（`戦況`/`DPS`/11行固定見切れゼロ`行動履歴`、周回中/撤退ボタン廃止） |
| `js/ui/tab_sortie.js` | 837 | 39,703 | 出撃タブ（各モード内交換ボタン・重ね無限ループ記録棚・イベ10段階2×5・闘技場・塔・レイドLv.1〜10・総力戦4×3） |
| `js/ui/tab_chara.js` | 1,188 | 61,777 | キャラタブ（合成廃止＆欠片突破・`編成`無スクロール4×3タイル＋頁・`育成・装備`無スクロール3切替・`装備袋`・`控え16`） |
| `js/ui/tab_shop.js` | 107 | 4,760 | 共通交換シートヘルパー `IKAI.SHOP_UI.open(mode, evId)`（独立タブ廃止） |
| `js/ui/tab_codex.js` | 374 | 22,437 | 図鑑タブ（5等分・詳細3種すべて `noScroll: true`・BOSS正方形枠・メタプレート/冗長チップ撤去・`lore`唯一表示） |
| `js/ui/tab_settings.js` | 203 | 9,876 | 設定タブ（手引き・旅の案内・SE音量・カットイン・なめらかさ・旅の記録・足跡 `equipBreaksDone`・重複速度行削除） |
| `js/main.js` | 38 | 1,332 | 起動ブートストラップ |

---

## 3. 主要 JS 関数・実測行番号索引

- **`js/battle/engine.js` (1883L)**: `isBikeDef:L70`, `spawnExhaust:L75`, `makeUnit:L88`, `pushLog:L181`, `spawnPopup:L186`, `spawnVfx:L218`, `spawnParticle:L228`, `spawnSmear:L233`, `spawnRing:L238`, `triggerHitstop:L243`, `applyHitImpact:L247`, `addStatus:L256`, `chipBreak:L356`, `snapshotTeam:L389`, `spawnWave:L430`, `assignPositions:L507`, `setStageHeight:L584`, `clearCutin:L595`, `showCutin:L620`, `startIdleMarch:L667`, `syncIdleAllies:L707`, `startStage:L716`, `startArena:L789`, `getTurnOrderEntries:L809`, `getTurnOrder:L832`, `chooseSkill:L837`, `pickTargets:L865`, `applyStartOfTurnTicks:L913`, `tickStatusDurations:L979`, `healUnit:L992`, `dealRawDamage:L1014`, `startNextTurn:L1087`, `beginAction:L1146`, `playHitSe:L1193`, `executeHit:L1205`, `checkWaveOrBattleEnd:L1388`, `finishBattle:L1429`, `step:L1601`, `isBattleLocked:L1845`, `isInAutoLoopBattle:L1849`
- **`js/battle/formulas.js` (396L)**: `addMods:L7`, `calcEquipStats:L23`, `calcHeroStats:L54`, `calcUnitPower:L173`, `calcTeamPower:L185`, `calcPartyPower:L197`, `calcAssaultTotalPower:L201`, `calcRawArenaPower:L208`, `calcStageRecPower:L220`, `powerCompareMeta:L252`, `calcFoeStats:L261`, `getEffSpd:L286`, `baseAV:L295`, `computeDamage:L300`
- **`js/battle/renderer.js` (1165L)**: `getFlashBuf:L25`, `init:L35`, `resize:L51`, `startLoop:L66`, `stopLoop:L72`, `tick:L79`, `drawNinePanel:L96`, `drawGaugeFill:L126`, `drawFrame:L138`, `drawIdleMarchRibbon:L277`, `drawMarchPill:L287`, `drawUnit:L301`, `drawTargetingLines:L384`, `drawReticles:L406`, `drawUnitHud:L427`, `drawTurnOrderBar:L500`, `drawActionBanner:L619`, `hexPoly:L648`, `starBurst:L658`, `drawGear:L669`, `drawSlashLine:L692`, `drawUltEffect:L715`
- **`js/battle/background.js` (624L)**: `hexRgb:L42`, `mixHex:L46`, `buildThemeCache:L91`, `drawMidProps:L226`, `render:L549`, `renderAmbient:L574`
- **`js/core/audio.js` (404L)**: `makeTanhCurve:L30`, `ensureCtx:L41`, `applyVolume:L102`, `unlock:L113`, `tone:L153`, `noise:L181`, `play:L204`, `setVolume:L390`
- **`js/core/security.js` (194L)**: `sha256:L44`, `sanitizeTree:L89`, `safeParse:L112`, `sealEnvelope:L139`, `openEnvelope:L152`
- **`js/core/storage.js` (185L)**: `openIDB:L13`, `loadBest:L102`, `saveAtomic:L142`, `saveSync:L154`, `exportRecord:L163`, `wipeAll:L167`
- **`js/core/state.js` (1192L)**: `createFreshState:L23`, `validateAndHydrate:L121`, `rollDropQuality:L449`, `addEquipShards:L463`, `sellShardValue:L468`, `addEquipDrop:L475`, `getEquipOwner:L493`, `equipItem:L502`, `unequipSlot:L516`, `toggleLockEquip:L524`, `canBreakEquip:L534`, `breakthroughEquip:L541`, `autoEquipHero:L559`, `getNavNotices:L612`, `sellValue:L633`, `sellEquipOne:L638`, `previewBulkSell:L651`, `executeBulkSell:L669`, `grantHero:L694`, `addShards:L712`, `breakthroughHero:L717`, `canToggleTreeNode:L736`, `toggleTreeNode:L752`, `resetTree:L763`, `setAssaultSlot:L783`, `autoFillAssaultTeams:L801`, `savePreset:L830`, `loadPreset:L851`, `buyShopItem:L892`, `computeOfflineReward:L927`, `claimOfflineReward:L963`, `generateArenaMatch:L999`, `isStageUnlocked:L1049`, `getRaidMaxLv:L1067`, `unlockNextRaidLv:L1071`, `load:L1081`, `importRecord:L1094`, `resetAll:L1112`
- **`js/core/util.js` (494L)**: `h:L7`, `clearEl:L46`, `starsText:L51`, `starsEl:L58`, `icoEl:L91`, `tokenIcoEl:L99`, `curIcoEl:L107`, `elIcoEl:L114`, `raceIcoEl:L119`, `clsIcoEl:L124`, `statusIcoEl:L130`, `equipIconEl:L143`, `makeUnitThumb:L155`, `sortHeroes:L210`, `sortFoes:L221`, `sortEquipInsts:L248`, `drawPixelText:L282`, `createScrollView:L337`
- **`js/data/areas_events.js` (426L)**: `buildTowerStage:L203`, `buildRaidStage:L267`, `buildAssaultStage:L320`, `buildShopItems:L343`
- **`js/data/assets_meta.js` (208L)**: `preload:L129`, `isBikeHero:L156`, `getSpriteRect:L160`, `getSpriteBounds:L180`, `onReady:L189`
- **`js/ui/shell.js` (354L)**: `registerTab:L23`, `syncSafeAreaViewport:L28`, `buildNav:L36`, `renderHeaderCurrencies:L68`, `switchTab:L97`, `openSheet:L120`, `closeSheet:L148`, `toast:L156`, `openTutorialSheet:L168`, `openOfflineRewardSheet:L210`, `registerSW:L243`, `init:L273`
- **`js/ui/battle_bar.js` (548L)**: `openStatusIconInfo:L20`, `fillStatusStrip:L46`, `stopLiveLoop:L76`, `fitLogText:L85`, `mountLiveView:L99`, `buildUnitCard:L151`, `syncUnitCard:L200`, `updateSessionStrip:L246`, `tickUpdate:L312`, `render:L459`
- **`js/ui/tab_sortie.js` (837L)**: `makeExchangeBtn:L38`, `startArenaSearch:L57`, `openArenaDetailSheet:L74`, `renderNormal:L133`, `renderEventShelf:L205`, `renderEventDetail:L370`, `renderArena:L449`, `renderTower:L546`, `renderRaids:L644`, `renderAssault:L710`, `render:L787`
- **`js/ui/tab_chara.js` (1188L)**: `previewEquipDiff:L61`, `openSynergySheet:L86`, `openHeroFilterSheet:L103`, `openEquipPickerSheet:L140`, `openEquipDetailSheet:L245`, `openAutoSellSheet:L390`, `openBulkSellSheet:L425`, `renderTeamNoScroll:L474`, `renderGrowNoScroll:L704`, `renderBagSub:L981`, `renderPresetsSub:L1101`, `render:L1133`
- **`js/ui/tab_shop.js` (107L)**: `openExchange:L9` (`IKAI.SHOP_UI.open` / `openEventShop`)
- **`js/ui/tab_codex.js` (374L)**: `openHeroCodexSheet:L15`, `openFoeCodexSheet:L95`, `openEquipCodexSheet:L154`, `render:L204`
- **`js/ui/tab_settings.js` (203L)**: `openHelpSheet:L10`, `openRecordSheet:L24`, `render:L72`

---

## 4. アセット PNG 一覧（全 32 ファイル・実測解像度＆容量）

### スプライト（8枚 — `asset-studio` v2.1 自作・全84体）
| ファイル | 解像度 | 容量 | 構成 |
|---|---:|---:|---|
| `assets/sprites/heroes_atlas.png` | `480×1568` | 114.6 KB | 味方27体＋蒼炎狼 `souga`（row 27）＝28体×10F（`48×56`/F） |
| `assets/sprites/heroes_bike_atlas.png` | `720×336` | 33.2 KB | 6属性バイク6体（`renji, kaito, sorato, lumina, chloe, gears`）×10F（`72×56`/F） |
| `assets/sprites/enemies_atlas.png` | `288×1152` | 35.6 KB | 通常敵24体×6F（`48×48`/F、`e_shadow_mage`＝月影仮面の星術士） |
| `assets/sprites/bosses_normal_atlas.png` | `384×576` | 91.8 KB | 通常BOSS 6体×4F（正方形 `96×96`/F） |
| `assets/sprites/bosses_event_atlas.png` | `384×768` | 84.7 KB | イベントBOSS 8体×4F（正方形 `96×96`/F） |
| `assets/sprites/bosses_tower_atlas.png` | `448×336` | 78.1 KB | 塔BOSS 3体×4F（正方形 `112×112`/F） |
| `assets/sprites/bosses_raid_atlas.png` | `448×672` | 149.0 KB | レイドBOSS 6体×4F（正方形 `112×112`/F） |
| `assets/sprites/bosses_assault_atlas.png` | `448×336` | 52.5 KB | 総力戦BOSS 3体×4F（正方形 `112×112`/F） |

### UI パーツ＆9-Slice（18枚）
| ファイル | 解像度 | 容量 | 用途 |
|---|---:|---:|---|
| `assets/ui/frame_brass.png` | `48×48` | 0.3 KB | 立体真鍮 9-slice 枠（強調パネル・記録棚・シート） |
| `assets/ui/frame_steel.png` | `48×48` | 0.3 KB | 立体鋼鉄 9-slice 枠（標準カード・ログ・タイル） |
| `assets/ui/frame_codex.png` | `48×48` | 0.4 KB | 立体羊皮紙調 9-slice 枠（図鑑詳細） |
| `assets/ui/frame_boss.png` | `48×48` | 0.3 KB | 立体深紅 9-slice 枠（BOSS・レイド・総力戦） |
| `assets/ui/btn_pri_9.png` | `36×36` | 0.3 KB | 主要ボタン 9-slice |
| `assets/ui/btn_sec_9.png` | `36×36` | 0.2 KB | 補助ボタン 9-slice |
| `assets/ui/btn_dan_9.png` | `36×36` | 0.3 KB | 危険/売却ボタン 9-slice |
| `assets/ui/tab_off_9.png` | `48×36` | 0.2 KB | 下部尖塔タブ非選択 9-slice |
| `assets/ui/tab_on_9.png` | `48×36` | 0.2 KB | 下部尖塔タブ選択 9-slice |
| `assets/ui/ui_panels.png` | `192×48` | 1.0 KB | Canvas 描画用 48×48×4 9-slice パネル集 |
| `assets/ui/ui_buttons.png` | `384×96` | 1.7 KB | 立体鍛造ボタンシート |
| `assets/ui/ui_nav_controls.png` | `256×64` | 0.9 KB | 1:1 トグル（28×14 at `x=4/38, y=42`）＆スクロールつまみ |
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
- `docs/CODE_MAP.md` — 本ファイル（全ファイル・関数・実測行番号・アセット解像度）
- `docs/NEXT_PROMPT.md` — 次回改修・拡張用テンプレートプロンプト
