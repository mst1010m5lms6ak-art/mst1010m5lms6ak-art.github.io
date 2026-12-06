# 異界超越 — コード＆アセット地図（`CODE_MAP.md`）

> トークン節約のため、改修時は**この地図で該当ファイルと行番号を特定し、必要範囲だけ** `read_file` してください。
> 実測基準: **v3.4.0 / Schema `v5` / SW `ikai-chouetsu-v3-4-2` / 総ファイル数 `77 / 100`**（コード・設定 36 + PNG 38 + docs 3）

---

## 1. ディレクトリ＆ファイル一覧（実測値）

### 1-A. ルート / CSS / HTML（8 ファイル）

| ファイル | 行数 | サイズ | 役割・主なセクション |
|---|---:|---:|---|
| `index.html` | 129 | 6,849B | Strict CSP (`font-src 'none'`), classic `defer` 読込, 2層 Canvas `.battle-stage`, 操作盤, 下部5タブ |
| `manifest.webmanifest` | 45 | 1,044B | PWA マニフェスト（`standalone`・縦画面固定・6属性不透明アイコン群） |
| `PrivacyInfo.xcprivacy` | 30 | 961B | 将来の iOS App Store 用プライバシ宣言 |
| `sw.js` | 137 | 4,200B | Cache-First SW（`CACHE_NAME = 'ikai-chouetsu-v3-4-2'`・73 URL precache・リダイレクト拒否・`SKIP_WAITING` 承認更新） |
| `css/reset_safearea.css` | 188 | 4,920B | リセット・SafeArea 境界線・`--app-vh`・iOS PWA 拡大防止 |
| `css/theme.css` | 90 | 2,422B | カラー変数・非極細ゴシック統一（`Yu Gothic UI` 除外、`body font-weight: 600`、`.num-mono font-weight: 700`） |
| `css/layout.css` | 432 | 10,109B | 上画面閲覧専用レイアウト・操作盤・シート（`8 / 8px` 厳密1:1真鍮枠・`noScroll` / `compact`）・鍛造3px角ベベル `.lower-toast`・下部5タブ |
| `css/components.css` | 2,054 | 47,427B | 厳密1:1 9-slice 枠/ボタン・鍛造ベベル `.btn-pill`＆宝石LED `.toggle-ico`・視認性強化 `disabled`・重なりカバーフロー棚・unused廃止CSS `-176行` 削除済・`.rec-strip`（L1609~）・闘技場6名3×2 `.rec-strip--arena`（L1625~）・2列シナジー `.arena-syn-grid`（L1644~）・育成4タブ `.grow-head-card`（L1712~）・図鑑 `.cx-panel`（L1818~）・総力戦12人 `.live-assault-grid`（L1867~）・`.live-card-name--boss`（L1918~）・`.arena-eq-grid`（L1930~）・`.skin-card`（L1946~）・耐性8:衣装2 `.grow-res-skin-row`（L1960~）・棚中央BOSS `.shelf-hero-stage`（L1994~）・滑らかDPS `.dps-slot-tray`（L2028~） |

> ※ルート/設定/HTML/CSS は合計 **8** ファイル（JS 28 ファイルと合算でコード・設定 **36** ファイル）。

### 1-B. コア JS（`js/core/` + `js/main.js` — 7 ファイル）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/main.js` | 38 | 1,332B | `boot:L6` |
| `js/core/config.js` | 34 | 1,005B | `APP_BUILD:'3.4.0'`, `SCHEMA_VERSION:5`, `MAX_STARS:7`, `TREE_MAX_POINTS:7`, `MAX_EQUIP_BAG:600`, `MAX_BATTLE_TURNS:240` |
| `js/core/security.js` | 194 | 7,902B | `utf8Bytes:L25`, `sha256:L44`, `sanitizeTree:L89`, `safeParse:L112`, `clampInt:L125`, `safeStr:L133`, `sealEnvelope:L139`（3引数: `sv, rev, data`）, `openEnvelope:L152`, `pickAllowed:L172` |
| `js/core/storage.js` | 185 | 5,660B | `openIDB:L13`, `idbGet:L35`, `idbPut:L51`, `idbClear:L67`, `lsGet:L81`, `lsPut:L85`, `lsDel:L90`, `requestPersist:L94`, `loadBest:L102`, `saveAtomic:L142`, `saveSync:L154`, `exportRecord:L163`, `wipeAll:L167` |
| `js/core/audio.js` | 404 | 14,465B | `setAudioSessionAmbient:L22`, `makeTanhCurve:L30`, `ensureCtx:L41`, `applyVolume:L102`, `unlock:L113`, `bindUnlockEvents:L129`, `trackVoice:L141`, `voiceScale:L149`, `tone:L153`, `noise:L181`, `play:L204`, `setVolume:L390` |
| `js/core/util.js` | 567 | 21,025B | `h:L7`, `clearEl:L46`, `starsText:L51`, `starsEl:L58`, `fmtNum:L67`, `fmtPct:L72`, `fmtMult:L76`, `icoEl:L91`, `statusIcoEl:L130`, `equipIconEl:L143`, `stopThumbLoops:L157`, `makeUnitThumb:L163`（`getAnimBounds` ユニオン境界＋厳密クランプ・BOSS待機 `[0,1,3,1]`・見切れ0）, `genderChip:L240`, `makeRecStrip:L250`（`compact?4:6`）, `sortHeroes:L280`, `sortFoes:L291`, `sortEquipDefs:L305`, `sortEquipInsts:L318`, `drawPixelText:L352`, `createScrollView:L407` |
| `js/core/state.js` | 1,300 | 51,833B | `createFreshState:L24`, `validateAndHydrate:L126`（v4→v5 並〜匠突破返還 & `skins` 初期化 & 未来版拒否）, `rollDropQuality:L497`（極 `0.3%〜1.5%`）, `addEquipDrop:L525`, `equipItem:L552`, `canBreakEquip:L584`（`quality===4` 限定）, `breakthroughEquip:L591`, `autoEquipHero:L610`, `getNavNotices:L663`, `sellEquipOne:L689`, `executeBulkSell:L720`, `grantHero:L745`, `breakthroughHero:L768`, `toggleTreeNode:L803`, `setAssaultSlot:L834`, `getValidAssaultTeams:L870`, `savePreset:L881`, `buyShopItem:L943`, `computeOfflineReward:L978`, `generateArenaMatch:L1050`（4スロット装備＆ツリー生成）, `load:L1152`, `importRecord:L1165`, `resetAll:L1183`, `getHeroSkins:L1209`, `isSkinUnlocked:L1212`, `getHeroSkin:L1216`, `setHeroSkin:L1221`, `consumeMigrationNote:L1235` |

### 1-C. データ JS（`js/data/` — 9 ファイル）

| ファイル | 行数 | サイズ | 内容・主な関数 |
|---|---:|---:|---|
| `js/data/constants.js` | 223 | 16,488B | 6属性・7種族・7クラス・`GENDERS`(`m/f/u`)・`SKINS`(`baldo_spring`)・`QUALITIES`（並〜匠 `canBreak:false, bonus:null`・「つなぎ」撤去→突破不可表記 / 極 `canBreak:true, mult:1.38`）・全26状態異常+BREAK・突破コスト / `elemMult:L16`, `indexBy:L191` |
| `js/data/assets_meta.js` | 291 | 21,833B | 全アトラス定義・`CAR_ROW`・`SKIN_ROW`・42 `ENEMY_ROW`・45 `ULT_VFX`・**194 `SPRITE_BOUNDS`**・**194 `ANIM_BOUNDS`（v3.4で4重重複 `-156行` 削除・バイク6体＆春バルド再計測済）** / `preload:L157`, `isBikeHero:L184`, `isCarHero:L185`, `isVehicleHero:L186`, `isBigEnemy:L187`, `resolveSkinId:L189`, `getSpriteRect:L199`, `getSpriteBounds:L229`, `getAnimBounds:L243`, `getUltVfxRect:L255`, `onReady:L263` |
| `js/data/characters.js` | 646 | 59,697B | 仲間 **45体**（`lore`＆**二つ名 `title` 全削除**・`gender`/`recModes`・人外6 `quadruped:true`・二輪6 `isBike:true`・車両6 `isCar:true`） / `sk:L8`, `attachTrees:L21` |
| `js/data/enemies.js` | 209 | 10,203B | 一般敵 **48体**（7種族×6属性＋大型スライム6色、`lore` 全削除） / `esk:L6`, `makeRaceSix:L28` |
| `js/data/bosses.js` | 301 | 20,937B | BOSS **27体**（**全名カタカナ0**、`b_raid_grangel`=`原初の巨粘体`、`lore` 全削除） / `bsk:L7` |
| `js/data/equipment.js` | 205 | 14,311B | 14セット **56装備**（`lore` 全削除） |
| `js/data/synergies.js` | 120 | 9,212B | シナジー **25種**（`二輪疾走団`・`四輪車列隊`・`異界の巨影`、`>=4` 対応） / `countFlag:L66`, `countOf:L72`, `maxCount:L77`, `uniqueCount:L87`, `hasAll:L96`, `countIds:L104`, `evaluate:L110` |
| `js/data/areas_events.js` | 491 | 27,718B | 通常6章・記録棚8章・塔3・レイド7（カタカナ0）・総力戦3（カタカナ0）・`ARENA_REC`・全モード `recHeroes`/`recNote`・116交換商品 / `buildTowerStage:L235`, `buildRaidStage:L303`, `buildAssaultStage:L368`, `buildShopItems:L391` |
| `js/data/help_tutorial.js` | 122 | 12,046B | 旅の案内7ステップ＆詳細な手引き（v3.3仕様準拠・メタ発言0） |

### 1-D. 戦闘 JS（`js/battle/` — 4 ファイル）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/battle/formulas.js` | 396 | 17,303B | `addMods:L7`, `calcEquipStats:L23`, `calcHeroStats:L54`, `calcUnitPower:L173`, `calcTeamPower:L185`, `calcPartyPower:L197`, `calcAssaultTotalPower:L201`, `calcRawArenaPower:L208`, `calcStageRecPower:L220`, `powerCompareMeta:L252`, `calcFoeStats:L261`, `getEffSpd:L286`, `baseAV:L295`, `computeDamage:L300` |
| `js/battle/background.js` | 972 | 52,266B | `GROUND_IDX`（27テーマ→16地面帯）・通常 `horizon=0.48h/roadTop=0.52h`・**総力戦3部門専用2.5D奥行きアリーナ（`horizon=0.34h/arenaTop=0.37h`・一点透視床・BOSS魔方陣）** / `hexRgb:L52`, `mixHex:L64`, `buildThemeCache:L109`, `drawMidProps:L235`, `isAssaultTheme:L559`, `drawAssaultMid:L563`, `buildAssaultCache:L689`, `render:L882`, `renderAmbient:L922` |
| `js/battle/engine.js` | 1,974 | 82,440B | 旧 `team_swap`＆`getTurnOrder` 削除済 / `isBikeDef:L70`, `isCarDef:L75`, `spawnExhaust:L80`, `makeUnit:L94`, `chipBreak:L363`, `snapshotTeam:L396`, `spawnWave:L437`, `assignPositions:L515`（通常舗装路内 `minGap>=68px` 非接触 / 総力戦12人 3×4 遠近収束整列＆`depthScale:0.88/0.94/1.00`）, `startIdleMarch:L775`, `startStage:L824`, `startArena:L905`, `getTurnOrderEntries:L925`, `chooseSkill:L949`, `pickTargets:L977`, `applyStartOfTurnTicks:L1025`, `dealRawDamage:L1126`, `startNextTurn:L1199`, `beginAction:L1263`, `executeHit:L1322`（`ultFx` に `scope`/`dmgType`/`alive`/`depthScale` 付与）, `checkWaveOrBattleEnd:L1513`, `finishBattle:L1533`, `step:L1705` |
| `js/battle/renderer.js` | 992 | 42,030B | `init:L35`, `resize:L51`, `tick:L79`, `drawNinePanel:L96`, `drawGaugeFill:L126`, `drawFrame:L138`（背面 `drawUltGroundLayer` 呼出）, `drawUnit:L310`（`depthScale` 反映）, `drawUnitHud:L429`（スリム `hpH:3/subH:2`・総力戦全非表示）, `drawTurnOrderBar:L499`（右端隙間 `0px` 動的均等幅配分）, `drawActionBanner:L633`, `getUltTargets:L676`, `getUltBounds:L689`, `classifyUlt:L709`, `drawUltGroundLayer:L719`, `drawClampedUltSprite:L819`, `drawUltEffect:L828`（`single/range/all/support` 4分類巻き込み演出） |

### 1-E. UI JS（`js/ui/` — 8 ファイル）

| ファイル | 行数 | サイズ | 主な関数と実測行番号 |
|---|---:|---:|---|
| `js/ui/shell.js` | 395 | 16,191B | `registerTab:L24`, `syncSafeAreaViewport:L29`, `buildNav:L37`, `updateNavBadges:L63`, `renderHeaderCurrencies:L69`, `switchTab:L98`, `openSheet:L121`, `closeSheet:L149`（`stopThumbLoops` 呼出）, `toast:L158`, `openTutorialSheet:L170`, `openOfflineRewardSheet:L233`, `registerSW:L266`（`controllerchange` 待機＋600msフォールバック更新）, `init:L307` |
| `js/ui/battle_bar.js` | 735 | 33,895B | `statusSig:L21`, `fillStatusStrip:L28`, `stopLiveLoop:L54`（`dpsRafId` 停止含む）, `fitLogText:L67`, `mountLiveView:L81`, `buildUnitCard:L136`, `syncUnitCard:L185`, `updateSessionStrip:L233`, `getDpsPool:L306`, `ensureDpsDom:L327`（永続DOM＋`.dps-slot-tray`×4）, `stepDpsSmooth:L383`（数値/バー/順位指数平滑）, `runDpsRaf:L535`, `tickUpdate:L546`, `render:L651` |
| `js/ui/tab_sortie.js` | 1,199 | 61,379B | `recBadge:L35`, `makeExchangeBtn:L40`, `startArenaSearch:L59`, `openArenaDetailSheet:L78`（無スクロール5タブ）, `mountSmoothShelf:L256`, `updateCoverFlow:L304`, `renderNormalShelf:L451`（中央68×68 BOSS枠＋右下報酬ミニ）, `renderNormalDetail:L513`, `renderEventShelf:L595`（中央68×68 BOSS枠＋右下報酬ミニ）, `renderEventDetail:L653`, `renderArenaNoScroll:L733`, `renderTower:L892`, `renderRaids:L991`, `renderAssault:L1059`, `render:L1137` |
| `js/ui/tab_chara.js` | 1,295 | 69,557B | 旧 `openTreeSheet` 削除済 / `openSynergySheet:L85`, `openHeroFilterSheet:L102`, `openEquipPickerSheet:L144`, `openEquipDetailSheet:L251`, `openAutoSellSheet:L401`, `openBulkSellSheet:L436`, `renderTeamNoScroll:L485`, `openSkinSheet:L697`, `renderGrowNoScroll:L746`（無スクロール4タブ・右下 `属性耐性8:衣装2` 常時分割・活躍舞台削除）, `renderBagSub:L1088`, `renderPresetsSub:L1208`, `render:L1240` |
| `js/ui/tab_items.js` | 202 | 8,337B | `hasBreakableEquip:L25`, `canBreakHeroById:L33`, `renderCurrencies:L43`, `renderEquipShards:L79`, `renderHeroShards:L118`, `render:L175` |
| `js/ui/tab_shop.js` | 106 | 4,691B | `openExchange:L9`, `show:L23`（旧エイリアス `openEventShop` 削除済） |
| `js/ui/tab_codex.js` | 666 | 41,767B | `collectFoeHabitats:L22`, `makeStatBar:L41`, `formatFxText:L54`, `openHeroCodexSheet:L68`（無スクロール4タブ・`特徴` に `活躍舞台` 真鍮パネル配置）, `openFoeCodexSheet:L259`, `openEquipCodexSheet:L358`, `render:L448`（`全て/一般/BOSS`） |
| `js/ui/tab_settings.js` | 181 | 8,538B | `openHelpSheet:L10`, `openRecordSheet:L24`（SHA-256旅の記録作成/復元）, `render:L72` |

### 1-F. ドキュメント（`docs/` — 3 ファイル）

- `docs/SPEC_RULES.md`（単一正本：必須/禁止ルール・人型基本型・完成前メタ発言検閲・確定仕様・予約設計）
- `docs/CODE_MAP.md`（本ファイル：全77ファイル実測地図）
- `docs/NEXT_PROMPT.md`（次回改修用テンプレートプロンプト）

---

## 2. 画像アセット一覧（全 38 PNG・実測解像度＆バイト数）

### 背景（1）
- `assets/bg/ground_tiles_atlas.png` — **`240×1536`**（309,036B）`[v3.3刷新]` 学園トラック基準の自然2.5D奥行きシームレス地面帯 16種（`240×96`×16）

### スプライト（11 — 全セル端見切れ 0）
- `assets/sprites/heroes_atlas.png` — **`480×1848`**（117,256B）`[v3.3改修]` 33体×10F ＠`48×56`（44セル端修正、`arte`/`volt` 目無しフルフェイス仮面、`ryuuga` 目調整）
- `assets/sprites/heroes_bike_atlas.png` — **`720×336`**（24,219B）`[v3.4全面刷新]` 6体×10F ＠`72×56`（頭/髪/兜＆バイク6台全員新規造形・元の目忠実復元・`gears` 顔サイズを `renji` と統一・マフラー=`renji`/`gears` のみ・端接触0）
- `assets/sprites/heroes_car_atlas.png` — **`800×336`**（23,732B）`[v3.3改修]` 車両6体×10F ＠`80×56`（全6名の目を標準基本型へ統一・端修正）
- `assets/sprites/heroes_skins_atlas.png` — **`480×56`**（3,996B）`[v3.4全面刷新]` row 0 `baldo_spring`×10F ＠`48×56`（元 `baldo` と顔・目・シルエット100%一致、白5弁桜紋盾＆桜花マント、端接触0）
- `assets/sprites/enemies_atlas.png` — **`288×2016`**（86,944B）`[v3.3改修]` 42体×6F ＠`48×48`（`e_blade_*` 6色の目を標準基本型の左右反転へ統一・30セル端修正・スライム結晶なし）
- `assets/sprites/enemies_big_atlas.png` — **`384×384`**（29,553B）6体×6F ＠`64×64`（大型スライム6色・結晶なし）
- `assets/sprites/bosses_normal_atlas.png` — **`384×576`**（47,191B）`[v3.3改修]` 6体×4F ＠`96×96`（端修正）
- `assets/sprites/bosses_event_atlas.png` — **`384×768`**（49,534B）`[v3.3改修]` 8体×4F ＠`96×96`（`b_daigo` 標準目左右反転・`b_masca` 原作紅紫瞳維持・端修正）
- `assets/sprites/bosses_tower_atlas.png` — **`448×336`**（34,660B）`[v3.3改修]` 3体×4F ＠`112×112`（端修正）
- `assets/sprites/bosses_raid_atlas.png` — **`448×784`**（77,483B）`[v3.3改修]` 7体×4F ＠`112×112`（端修正・row 6 `原初の巨粘体` 結晶なし）
- `assets/sprites/bosses_assault_atlas.png` — **`448×336`**（30,460B）`[v3.3改修]` 3体×4F ＠`112×112`（端修正）

### VFX（3）
- `assets/vfx/vfx_combat.png` — **`200×560`**（24,001B）通常戦闘エフェクト
- `assets/vfx/vfx_ult_1.png` — **`576×2208`**（140,291B）`[v3.3刷新]` 技3個別固有ドット絵 23体×6F ＠`96×96`（クローン0・安全マージン `8px`）
- `assets/vfx/vfx_ult_2.png` — **`576×2112`**（144,941B）`[v3.3刷新]` 技3個別固有ドット絵 22体×6F ＠`96×96`（クローン0・安全マージン `8px`）

### UI / 9-Slice（18）
- `assets/ui/frame_brass.png` (`48×48`, 305B), `frame_steel.png` (`48×48`, 273B), `frame_codex.png` (`48×48`, 314B `[v3.3刷新]`), `frame_boss.png` (`48×48`, 304B)
- `assets/ui/btn_pri_9.png` (`36×36`, 219B `[v3.3刷新]`), `btn_sec_9.png` (`36×36`, 219B `[v3.3刷新]`), `btn_dan_9.png` (`36×36`, 219B `[v3.3刷新]`)
- `assets/ui/tab_off_9.png` (`48×36`, 205B `[v3.3刷新]`), `tab_on_9.png` (`48×36`, 207B `[v3.3刷新]`)
- `assets/ui/ui_panels.png` (`192×48`, 998B), `ui_buttons.png` (`384×96`, 1,746B), `ui_nav_controls.png` (`256×64`, 943B), `ui_gauges.png` (`160×64`, 425B), `ui_slots_badges.png` (`256×64`, 2,251B)
- `assets/ui/ui_icons.png` (`192×80`, 3,393B), `status_icons.png` (`144×48`, 4,714B), `event_tokens.png` (`128×16`, 1,524B), `equip_icons.png` (`160×80`, 2,235B)

### アプリアイコン（5 — `[v3.3刷新]` 6属性ヘキサゴン宝玉・100%不透明正方形）
- `assets/icons/icon-64.png` (`64×64`, 1,360B), `icon-180.png` (`180×180`, 2,213B), `icon-192.png` (`192×192`, 2,233B), `icon-512.png` (`512×512`, 6,631B), `icon-1024.png` (`1024×1024`, 21,520B)

---

## 3. 関連ツール（プロジェクト外・100ファイル枠外）

- `c:\Users\ABC\AppData\Local\Temp\newapp1\asset-studio\index.html`（**v2.3.0** — シームレス・タイルマップエディタ `#modal-map`［3カラム／3レイヤー／ペン・消し・線分・矩形・塗潰・スポイト／Undo・Redo 50／初期タイル空／1pxタイル編集／50%トーラス横シフト／2×反復／無限横スクロール／4-bit直交接続 `fillRect` 描画／`asset-studio.map.v1` JSON & PNG 入出力］、`window.AssetStudioAPI.map.*`、`MAP_EDITOR_ZERO_RISK` 監査含む全10項目 PASS）
