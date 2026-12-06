# 異界超越 — コード＆アセット地図（`CODE_MAP.md`）

> トークン節約のため、改修時は**この地図で該当ファイルと行番号を特定し、必要範囲だけ** `read_file` してください。
> 実測基準: **v3.6.0 / Schema `v7` / SW `ikai-chouetsu-v3-6-1` / 総ファイル数 `73 / 100`**（コード・設定 37 + PNG 33 + docs 3）

---

## 1. ディレクトリ＆ファイル一覧（実測値）

### 1-A. ルート / CSS / HTML（8 ファイル）

| ファイル | 行数 | サイズ | 役割・主なセクション |
|---|---:|---:|---|
| `index.html` | 131 | 7,000B | Strict CSP (`font-src 'none'`), classic `defer` 読込（`upper_stage.js` 追加）, 2層 Canvas `.battle-stage` ＋ `#upper-info-stage`, 操作盤, 下部5タブ |
| `manifest.webmanifest` | 45 | 1,044B | PWA マニフェスト（`standalone`・縦画面固定・6属性不透明アイコン群） |
| `PrivacyInfo.xcprivacy` | 30 | 961B | 将来の iOS App Store 用プライバシ宣言 |
| `sw.js` | 133 | 4,013B | Cache-First SW（`CACHE_NAME = 'ikai-chouetsu-v3-6-1'`・69 URL precache［旧4 PNG削除・`upper_stage.js` 追加］・リダイレクト拒否・`SKIP_WAITING` 承認更新） |
| `css/reset_safearea.css` | 188 | 4,920B | リセット・SafeArea 境界線・`--app-vh`・iOS PWA 拡大防止 |
| `css/theme.css` | 92 | 2,689B | カラー変数・非極細ゴシック統一（`Yu Gothic UI` 除外、`body font-weight: 600`、`.num-mono font-weight: 700`）・**ローカル明朝体 `--font-rec`（`MS PMincho` フォールバック含む）** |
| `css/layout.css` | 490 | 11,701B | 上画面閲覧専用レイアウト・**`body.is-upper-info`（`#battle-quickbar` 非表示＆上半分 `minmax(248px, 47.5%)` 拡張）**・**戦闘中タブ固定 `.nav-btn.is-locked` / `.nav-lock-tag`**・操作盤・シート（`8 / 8px` 厳密1:1真鍮枠・`noScroll` / `compact`）・鍛造3px角ベベル `.lower-toast`・下部5タブ |
| `css/components.css` | 2,664 | 60,367B | 厳密1:1 9-slice 枠/ボタン・鍛造ベベル `.btn-pill`＆宝石LED `.toggle-ico`・重なりカバーフロー棚・`.rec-strip`（L1609~）・闘技場6名3×2 `.rec-strip--arena`（L1625~）・2列シナジー `.arena-syn-grid`（L1644~）・**明朝金箔ベベル `.rec-badge`（L1673~）**・育成4タブ `.grow-head-card`（L1722~）・図鑑 `.cx-panel`（L1828~）・総力戦12人 `.live-assault-grid`（L1877~）・`.live-card-name--boss`（L1928~）・`.arena-eq-grid`（L1940~）・全幅属性耐性 `.grow-res-box`（L1957~）・棚中央BOSS `.shelf-hero-stage`（L1968~）・滑らかDPS `.dps-slot-tray`（L2002~）・**総力戦1部隊12枠 `.party-slot-grid--12`（L2030~）**・**上半分万能情報ステージ `.up-shell`（L2076~） / `.up-skill-list`（L2550~） / `.up-sel-card`（L2612~） / `.up-dr-steps`（L2631~） / `.up-tut-map`（L2645~）** |

> ※ルート/設定/HTML/CSS は合計 **8** ファイル（`js/` 配下 29 ファイルと合算でコード・設定 **37** ファイル。`sw.js` 含めた全 JS は 30 ファイル）。

### 1-B. コア JS（`js/core/` + `js/main.js` — 7 ファイル）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/main.js` | 38 | 1,332B | `boot:L6` |
| `js/core/config.js` | 34 | 1,009B | `APP_BUILD:'3.6.0'`, `SCHEMA_VERSION:7`, `ASSAULT_MAX_SIZE:12`, `MAX_STARS:7`, `TREE_MAX_POINTS:7`, `MAX_EQUIP_BAG:600`, `MAX_BATTLE_TURNS:240` |
| `js/core/security.js` | 194 | 7,902B | `utf8Bytes:L25`, `sha256:L44`, `sanitizeTree:L89`, `safeParse:L112`, `clampInt:L125`, `safeStr:L133`, `sealEnvelope:L139`（3引数: `sv, rev, data`）, `openEnvelope:L152`, `pickAllowed:L172` |
| `js/core/storage.js` | 185 | 5,660B | `openIDB:L13`, `idbGet:L35`, `idbPut:L51`, `idbClear:L67`, `lsGet:L81`, `lsPut:L85`, `lsDel:L90`, `requestPersist:L94`, `loadBest:L102`, `saveAtomic:L142`, `saveSync:L154`, `exportRecord:L163`, `wipeAll:L167`, `isFutureProtected:L182` |
| `js/core/audio.js` | 404 | 14,465B | `setAudioSessionAmbient:L22`, `makeTanhCurve:L30`, `ensureCtx:L41`, `applyVolume:L102`, `unlock:L113`, `bindUnlockEvents:L129`, `trackVoice:L141`, `voiceScale:L149`, `tone:L153`, `noise:L181`, `play:L204`, `setVolume:L390`, `getVolume:L401` |
| `js/core/util.js` | 571 | 21,205B | `appendChildSafe:L35`, `clearEl:L46`, `starsText:L51`, `starsEl:L58`, `fmtNum:L67`, `fmtPct:L72`, `fmtMult:L76`, `icoEl:L91`, `statusIcoEl:L130`, `equipIconEl:L143`, `stopThumbLoops:L157`（スコープ指定停止対応）, `makeUnitThumb:L167`（`--xxl` `92×92` 対応・`getAnimBounds` ユニオン境界＋厳密クランプ・BOSS待機 `[0,1,3,1]`・見切れ0）, `genderChip:L244`, `makeRecStrip:L254`, `sortHeroes:L284`, `sortFoes:L295`, `sortEquipDefs:L309`, `sortEquipInsts:L322`, `drawPixelText:L356`, `createScrollView:L411` |
| `js/core/state.js` | 1,244 | 49,616B | `pendingPartyUpdate` 削除・`assaultTeam[12]` 単一配列化 / `createFreshState:L23`（5レイド初期化・`assaultTeam` 長さ12）, `validateAndHydrate:L123`（v1〜v6→**v7移行**: `assaultTeams`→`assaultTeam` フラット化・削除仲間除去＆装備保護・初期4騎再補完・5レイド＆図鑑整理・未来版 `>7` 拒否）, `rollDropQuality:L473`, `addEquipDrop:L501`, `equipItem:L528`, `canBreakEquip:L560`（`quality===4` 限定）, `breakthroughEquip:L567`, `autoEquipHero:L586`, `getNavNotices:L639`, `sellEquipOne:L665`, `executeBulkSell:L696`, `grantHero:L721`, `breakthroughHero:L744`, `toggleTreeNode:L779`, `findAssaultOwner:L800`, `setAssaultSlot:L808`, `autoFillAssaultTeam:L831`, `getAssaultTeamIds:L849`, `savePreset:L859`, `buyShopItem:L921`, `computeOfflineReward:L956`, `generateArenaMatch:L1028`, `getRaidMaxLv:L1116`, `unlockNextRaidLv:L1120`, `load:L1130`, `importRecord:L1143`, `resetAll:L1160`, `consumeMigrationNote:L1185` |

### 1-C. データ JS（`js/data/` — 9 ファイル）

| ファイル | 行数 | サイズ | 内容・主な関数 |
|---|---:|---:|---|
| `js/data/constants.js` | 214 | 16,043B | 6属性・7種族・7クラス・`GENDERS`(`m/f/u`)・`QUALITIES`（並〜匠 `canBreak:false, bonus:null`・**「突破不可」文言削除済** / 極 `canBreak:true, mult:1.38`）・全26状態異常+BREAK・突破コスト / `elemMult:L16`, `indexBy:L183` |
| `js/data/assets_meta.js` | 227 | 15,540B | 全 **7** スプライトアトラス＋`vfx_ult_1` 統合定義・20 `HERO_ROW`・8 `BIKE_ROW`・8 `CAR_ROW`・24 `ENEMY_ROW`・6 `BIG_ENEMY_ROW`・5 `BOSS_ATLAS`・36 `ULT_VFX`・**112 `SPRITE_BOUNDS`**・**147 `ANIM_BOUNDS`**（BOSS `_all` 含む） / `preload:L118`, `isBikeHero:L145`, `isCarHero:L146`, `isVehicleHero:L147`, `isBigEnemy:L148`, `getSpriteRect:L150`, `getSpriteBounds:L176`, `getAnimBounds:L185`, `getUltVfxRect:L192`, `onReady:L200`, `isReady:L220` |
| `js/data/characters.js` | 55 | 102,968B | 仲間 **36体**（男12/女16/不明8、`STARTER_IDS:['odette','renji','murasame','kagura']`、`sumire.race:'dragon'`、`lore`＆`title` 全削除・人型14・相棒6 `quadruped:true`・二輪/浮遊8 `isBike:true`・車両/大型8 `isCar:true`・全36体確定入手 `obtain`/`shardSource` 更新済） / `LIST:L7` |
| `js/data/enemies.js` | 44 | 18,248B | 一般敵 **30体**（4種×6属性＝24［`slime`/`coffer`/`tinsoldier`/`kintsugi`］＋大型スライム6色、`lore` 全削除） / `LIST:L6` |
| `js/data/bosses.js` | 20 | 5,193B | BOSS **5体**（**全名カタカナ0**: `b_raid_grangel`/`b_new_seraph`/`b_new_daruma`/`b_new_airship`/`b_new_grimoire`、`lore` 全削除） / `LIST:L7` |
| `js/data/equipment.js` | 205 | 14,311B | 14セット **56装備**（`lore` 全削除） |
| `js/data/synergies.js` | 120 | 9,372B | シナジー **25種**（絆6種を残存36名へ刷新・**全25種発動可能**） / `countFlag:L66`, `countOf:L72`, `maxCount:L77`, `uniqueCount:L87`, `hasAll:L96`, `countIds:L104`, `evaluate:L110` |
| `js/data/areas_events.js` | 494 | 28,316B | 通常6章・記録棚8章・塔3・**レイド5**（カタカナ0）・総力戦3（カタカナ0）・`bossPhasesOverride`・`ARENA_REC`・全モード `recHeroes`/`recNote`・**98交換商品**（イベント40/塔10/闘技10/討伐9/戦功11/メダル18） / `buildTowerStage:L236`, `buildRaidStage:L307`, `buildAssaultStage:L379`, `buildShopItems:L403` |
| `js/data/help_tutorial.js` | 121 | 11,811B | 旅の案内7ステップ＆詳細な手引き6章（v3.6準拠・5レイド・12人1部隊・戦闘中タブ固定・`突破不可`/`次戦反映`/メタ発言 0） |

### 1-D. 戦闘 JS（`js/battle/` — 4 ファイル）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/battle/formulas.js` | 421 | 18,338B | `calcAssaultTotalPower:L201`（12人1部隊シナジー統合評価）・**`calcFoeStats:L259`（`mode, assaultId` 引数で5 BOSS を通常/イベント/塔/レイド/総力戦へ正規化）** / `addMods:L7`, `calcEquipStats:L23`, `calcHeroStats:L54`（戻り値 `.hp`）, `calcUnitPower:L173`, `calcTeamPower:L185`, `calcPartyPower:L197`, `calcRawArenaPower:L206`, `calcStageRecPower:L218`, `powerCompareMeta:L250`, `getEffSpd:L311`, `baseAV:L320`, `computeDamage:L325` |
| `js/battle/background.js` | 972 | 52,266B | `GROUND_IDX`（27テーマ→16地面帯）・通常 `horizon=0.48h/roadTop=0.52h`・総力戦3部門専用2.5D奥行きアリーナ（`horizon=0.34h/arenaTop=0.37h`） / `hexRgb:L52`, `mixHex:L64`, `buildThemeCache:L109`, `drawMidProps:L235`, `isAssaultTheme:L559`, `drawAssaultMid:L563`, `buildAssaultCache:L689`, `render:L882`, `renderAmbient:L922` |
| `js/battle/engine.js` | 2,007 | 83,891B | **`ultFxList`（最大8同時・毎ヒット発火＆生存対象スナップショット）**・`getAssaultTeamIds()` 12人1部隊出撃・`consumePendingPartyUpdate` 削除・**`setIdleStage:L1971`（通常/イベント帰還時の行軍背景リセット）** / `isBikeDef:L68`, `isCarDef:L73`, `spawnExhaust:L78`, `makeUnit:L86`, `chipBreak:L353`, `snapshotTeam:L386`, `spawnWave:L427`, `assignPositions:L505`, `startIdleMarch:L803`, `startStage:L849`, `startArena:L913`, `getTurnOrderEntries:L933`, `chooseSkill:L957`, `pickTargets:L985`, `applyStartOfTurnTicks:L1033`, `dealRawDamage:L1134`, `startNextTurn:L1207`, `beginAction:L1271`, `executeHit:L1329`, `checkWaveOrBattleEnd:L1535`, `finishBattle:L1555`, `step:L1727` |
| `js/battle/renderer.js` | 1,022 | 43,944B | **`body.is-upper-info` 中の `march_idle` 再描画スキップ**・`BOSS_ULT_FALLBACK:L667`（残存キャラ統一）・**`drawUltEffect:L849`（`single` / `range` 時間差0同時 / `all` 陣形規模全体＋同時着弾 / `support` / 多段ジッター＆反転＆最終段強調）**・`drawUltGroundLayer:L724`（中間ヒット地面塗り抑止） / `init:L35`, `resize:L51`, `tick:L79`, `drawNinePanel:L96`, `drawGaugeFill:L126`, `drawFrame:L138`, `drawUnit:L317`, `drawUnitHud:L435`, `drawTurnOrderBar:L505`, `drawActionBanner:L638`, `getUltTargets:L681`, `getUltBounds:L694`, `classifyUlt:L714`, `drawClampedUltSprite:L827` |

### 1-E. UI JS（`js/ui/` — 9 ファイル、`upper_stage.js` 新設）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/ui/upper_stage.js` | 734 | 36,500B | **`[v3.6新設]` 上半分閲覧専用万能情報ステージ `IKAI.UPPER`（2層 `baseSpec`/`sheetSpec` スタック・`pointer-events:none`・`#hdr-stage-title` 同期）** / `applyStage:L20`, `show:L59`, `clearBase:L65`, `showSheet:L70`, `clearSheet:L76`, `clearAll:L82`, `makeHead:L94`, `makeStatCell:L104`, `makeResRow:L117`, `makeProgBar:L131`, `formatEquipLines:L138`, `makeSkillList:L157`, `buildHeroShowcase:L180`（シナジー自動反映・`opts.stats` 同期）, `buildFoeShowcase:L305`, `buildEquipShowcase:L366`, `buildTeamShowcase:L463`（`.up-sel-card` 連動）, `buildTutorialShowcase:L581`（`.up-tut-map`）, `buildHelpShowcase:L616`（`.up-dr-steps`） |
| `js/ui/shell.js` | 466 | 19,138B | **`syncNavLock:L73`（戦闘中他タブ移動ロック＋トースト）**・`openSheet`/`closeSheet` 2層 `upperInfo` 連動・案内/帰還報酬の上画面連動 / `registerTab:L25`, `syncSafeAreaViewport:L30`, `buildNav:L38`, `updateNavBadges:L96`, `renderHeaderCurrencies:L102`, `switchTab:L131`, `openSheet:L160`, `closeSheet:L197`, `toast:L208`, `openTutorialSheet:L220`, `openOfflineRewardSheet:L283`, `registerSW:L336`, `init:L377` |
| `js/ui/battle_bar.js` | 735 | 33,947B | 「次戦反映」チップ削除・総力戦 DPS を `assaultAllUnits` 4名スライス（`1〜4`/`5〜8`/`9〜12`）へ変更 / `statusSig:L21`, `fillStatusStrip:L28`, `stopLiveLoop:L54`, `fitLogText:L67`, `mountLiveView:L81`, `buildUnitCard:L136`, `syncUnitCard:L185`, `updateSessionStrip:L233`, `getDpsPool:L306`, `ensureDpsDom:L331`, `stepDpsSmooth:L387`, `runDpsRaf:L539`, `tickUpdate:L550`, `render:L655` |
| `js/ui/tab_sortie.js` | 1,445 | 75,177B | 通常/イベントのみ行軍＋`setIdleStage` 同期・闘技場/塔/レイド5種/総力戦（`1段階 / 盾 14`＋耐性＋節目）＆相手詳細メンバー技一覧の上画面連動 / `recBadge:L37`, `makeExchangeBtn:L42`, `startArenaSearch:L61`, `openArenaDetailSheet:L80`, `mountSmoothShelf:L339`, `updateCoverFlow:L387`, `renderNormalShelf:L534`, `renderNormalDetail:L596`, `renderEventShelf:L678`, `renderEventDetail:L736`, `renderArenaNoScroll:L816`, `renderTower:L1016`, `renderRaids:L1136`, `renderAssault:L1244`, `render:L1364` |
| `js/ui/tab_chara.js` | 1,462 | 79,758B | `selHeroId='odette'`・**総力戦1部隊12人編成（`.party-slot-grid--12`）**・全サブタブ/全シート上画面連動・`renderGrowNoScroll` 上下 `stats: cs` 完全一致・`突破不可` UI全削除 / `openSynergySheet:L85`, `openHeroFilterSheet:L133`, `openEquipPickerSheet:L206`, `openEquipDetailSheet:L343`, `openAutoSellSheet:L504`, `openBulkSellSheet:L554`, `renderTeamNoScroll:L624`, `renderGrowNoScroll:L850`, `renderBagSub:L1181`, `renderPresetsSub:L1350`, `render:L1408` |
| `js/ui/tab_items.js` | 347 | 17,033B | 通貨・装備欠片・仲間欠片の上画面詳細プレビュー（`updateUpper:L70`） / `hasBreakableEquip:L44`, `countKiwamiOf:L52`, `canBreakHeroById:L60`, `renderCurrencies:L179`, `renderEquipShards:L214`, `renderHeroShards:L259`, `render:L318` |
| `js/ui/tab_shop.js` | 175 | 7,825B | 交換シート商品タップで上画面プレビュー切替（`buildShopUpper:L29`） / `openExchange:L9`, `show:L71` |
| `js/ui/tab_codex.js` | 767 | 45,465B | 図鑑一覧＆詳細3種（仲間4タブ/敵・BOSS 2タブ/装備2タブ）の上画面連動（`updateCodexUpper:L18`） / `collectFoeHabitats:L136`, `makeStatBar:L158`, `formatFxText:L171`, `openHeroCodexSheet:L185`, `openFoeCodexSheet:L360`, `openEquipCodexSheet:L452`, `render:L538` |
| `js/ui/tab_settings.js` | 283 | 14,384B | 設定サマリ・手引き6章早見表・旅の記録シートの上画面連動（`updateSettingsUpper:L11`） / `openHelpSheet:L57`, `openRecordSheet:L92`, `render:L172` |

### 1-F. ドキュメント（`docs/` — 3 ファイル）

- `docs/SPEC_RULES.md`（単一正本：必須/禁止ルール・人型基本型＆眉毛表情・完成前メタ発言検閲・確定仕様・予約設計）
- `docs/CODE_MAP.md`（本ファイル：全73ファイル実測地図）
- `docs/NEXT_PROMPT.md`（次回改修用テンプレートプロンプト）

---

## 2. 画像アセット一覧（全 33 PNG・実測解像度＆バイト数・全PNG `<= 4096px`）

### 背景（1）
- `assets/bg/ground_tiles_atlas.png` — **`240×1536`**（309,036B）学園トラック基準の自然2.5D奥行きシームレス地面帯 16種（`240×96`×16）

### スプライト（7 — 全セル端見切れ 0、旧 `bosses_normal`/`bosses_tower`/`bosses_assault` は v3.6 で削除）
- `assets/sprites/heroes_atlas.png` — **`480×1120`**（70,120B）`[v3.6再パック＆眉毛表情]` **20体**×10F ＠`48×56`（人型14＋相棒6、§2-19基本型＋眉毛6性格、`vectra`/`seraphina` バイザー例外・端接触0）
- `assets/sprites/heroes_bike_atlas.png` — **`720×448`**（30,146B）`[v3.6眉毛表情]` **8体**×10F ＠`72×56`（バイク6＋`mira_broom`・`cipher_hover`、マフラー=`renji`/`gears` のみ・端接触0）
- `assets/sprites/heroes_car_atlas.png` — **`800×448`**（29,980B）`[v3.6眉毛表情]` **8体**×10F ＠`80×56`（車両6＋`vulcan_loco`・`valkia_mech`、マフラーなし・端接触0）
- `assets/sprites/enemies_atlas.png` — **`288×1152`**（44,371B）`[v3.6再パック]` **24体**×6F ＠`48×48`（`slime`/`coffer`/`tinsoldier`/`kintsugi` ×6属性、スライム結晶なし・端接触0）
- `assets/sprites/enemies_big_atlas.png` — **`384×384`**（29,553B）6体×6F ＠`64×64`（大型スライム6色・結晶なし）
- `assets/sprites/bosses_event_atlas.png` — **`384×96`**（6,997B）`[v3.6再パック]` **1体**×4F ＠`96×96`（`b_new_grimoire` `鎖封の禁書守護者`・端接触0）
- `assets/sprites/bosses_raid_atlas.png` — **`448×448`**（29,884B）`[v3.6再パック]` **4体**×4F ＠`112×112`（`b_raid_grangel`・`b_new_seraph`・`b_new_daruma`・`b_new_airship`・端接触0）

### VFX（2 — `vfx_ult_2.png` は v3.6 で削除・1枚統合）
- `assets/vfx/vfx_combat.png` — **`200×560`**（24,001B）通常戦闘エフェクト
- `assets/vfx/vfx_ult_1.png` — **`576×3456`**（158,161B）`[v3.6統合]` 技3個別固有ドット絵 **全36体**×6F ＠`96×96`（SHA-256 36/36 100%固有・クローン0・最小安全マージン `8px`）

### UI / 9-Slice（18）
- `assets/ui/frame_brass.png` (`48×48`, 305B), `frame_steel.png` (`48×48`, 273B), `frame_codex.png` (`48×48`, 314B), `frame_boss.png` (`48×48`, 304B)
- `assets/ui/btn_pri_9.png` (`36×36`, 219B), `btn_sec_9.png` (`36×36`, 219B), `btn_dan_9.png` (`36×36`, 219B)
- `assets/ui/tab_off_9.png` (`48×36`, 205B), `tab_on_9.png` (`48×36`, 207B)
- `assets/ui/ui_panels.png` (`192×48`, 998B), `ui_buttons.png` (`384×96`, 1,746B), `ui_nav_controls.png` (`256×64`, 943B), `ui_gauges.png` (`160×64`, 425B), `ui_slots_badges.png` (`256×64`, 2,251B)
- `assets/ui/ui_icons.png` (`192×80`, 3,393B), `status_icons.png` (`144×48`, 4,714B), `event_tokens.png` (`128×16`, 1,524B), `equip_icons.png` (`160×80`, 2,235B)

### アプリアイコン（5 — 6属性ヘキサゴン宝玉・100%不透明正方形）
- `assets/icons/icon-64.png` (`64×64`, 1,360B), `icon-180.png` (`180×180`, 2,213B), `icon-192.png` (`192×192`, 2,233B), `icon-512.png` (`512×512`, 6,631B), `icon-1024.png` (`1024×1024`, 21,520B)

---

## 3. 関連ツール（プロジェクト外・100ファイル枠外）

- `c:\Users\ABC\AppData\Local\Temp\newapp1\asset-studio\index.html`（**v2.3.0** — シームレス・タイルマップエディタ `#modal-map`［3カラム／3レイヤー／ペン・消し・線分・矩形・塗潰・スポイト／Undo・Redo 50／初期タイル空／1pxタイル編集／50%トーラス横シフト／2×反復／無限横スクロール／4-bit直交接続 `fillRect` 描画／`asset-studio.map.v1` JSON & PNG 入出力］、`window.AssetStudioAPI.map.*`、`MAP_EDITOR_ZERO_RISK` 監査含む全10項目 PASS）
