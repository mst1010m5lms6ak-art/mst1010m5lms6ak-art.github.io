# 「異界超越」コード＆素材マップ（トークン削減用インデックス）

> [!TIP]
> 修正時はコードを丸読みせず、本マップの該当ファイル・行範囲だけを `read_file` してください。
> **改修後は必ず行番号とファイル総数を更新してください。**

- **プロジェクトルート**: `c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\`
- **総ファイル数**: **80 / 100**（ルート8［設定/HTML/アイコン］ + `js/` 21 + `assets/` 48 + `docs/` 3）

---

## 1. ルートファイル（8件）

| ファイル | 行数 | 主な役割・変更ポイント |
|---|---:|---|
| [index.html](../index.html) | 98 | CSP(L9-12), viewport(L5-8), `<script defer>`読込順(L26-46), `.ios-status-sampler`(L50), SafeAreaキャップ&境界線(L54-55, L93-94), 上半分`#stage-view`(L60-66), 中央線`.mid-divider`(L69-71), 下半分`#control-deck`/`#deck-header`/`#deck-body`/`#bottom-nav`/`#modal-root`/`#toast-root`(L74-89) |
| [styles.css](../styles.css) | 1135 | CSS変数・色・SafeArea(L11-58), `100dvh`/`standalone 100vh`(L67-100), `.ios-status-sampler min(11px, var(--safe-top))`(L103-112), SafeAreaキャップ&境界線(L129-160), 50:50グリッド(L162-175), 上半分読取専用(L177-246), 下半分デッキ(L274-342), 9スライス/3スライスUI部品(L344-514), 下部6タブナビ(L516-572), アイコンヘルパ(L573-601), 極細カスタムスクロールバー(L602-680), チップ/レイアウト/カード/スロット(L682-890), `.deck-cta-bar`/`.contrib-row`/`.diff-pos`/`.diff-neg`/`.stage-btn`(L936-995), `16px`入力欄(L996-1020), 下半分限定モーダル&上部トースト(L1034-1095), 図鑑`.lore-box`&ヘルプ(L1096-1135) |
| [manifest.webmanifest](../manifest.webmanifest) | 27 | PWAマニフェスト（`standalone`, `portrait`, アイコン参照） |
| [sw.js](../sw.js) | 133 | `CACHE_NAME = 'ikai-chouetsu-v1.1.0'`(L4), `PRECACHE_URLS`(L6-90: 静的76パス), install/activate/fetch ホワイトリストキャッシュ |
| [PrivacyInfo.xcprivacy](../PrivacyInfo.xcprivacy) | 15 | 将来のiOSアプリ申請用プライバシ宣言（収集・トラッキングなし） |
| `apple-touch-icon.png` / `icon-192.png` / `icon-512.png` | - | v3承認済みホームアイコン（六属性ステンド真鍮リング＋白銀剣、180/192/512px） |

---

## 2. JavaScript（`js/` 全21ファイル — `window.IKAI` 共有）

### コア・セキュリティ・永続化・状態
| ファイル | 行数 | 関数・主要行番号 |
|---|---:|---|
| [js/security.js](../js/security.js) | 239 | `utf8Bytes`(L27), `sha256HexSync`(L48), `timingSafeEqual`(L90), `scrubNode`(L98), `safeJsonParse`(L124), `clampInt`(L141), `clampNum`(L148), `sanitizeLabel`(L154: 制御文字&`<>\`"'\\`除去), `hasOwn`(L165), `el`(L171: ゼロ`innerHTML` DOMビルダー), `clearNode`(L222) |
| [js/sort_filter.js](../js/sort_filter.js) | 121 | `cmpJa`(L12), `compareCharacters`(L18: 属性→種族→職→五十音), `compareEnemies`(L29: 区分→同上), `compareEquipDefs`(L36: 一般/イベント→部位→dropOrder), `sortChars/Enemies/EquipDefs/Inventory`(L47-70), `filterChars`(L72: `target3:'whole'`対応), `filterInventory`(L93) |
| [js/storage.js](../js/storage.js) | 383 | `SCHEMA_VERSION=1`(L13), `computeIntegrityTag`(L19), `makeDefaultRecord`(L23), `validateAndNormalize`(L68), `serializeEnvelope`(L263), `parseAndVerifyEnvelope`(L269), `loadRecord`(L295: primary+backup復元), `saveRecord`(L318), `exportCode`(L334: `IKAI1:`), `importCode`(L342: 失敗時非上書き), `resetStorage`(L365) |
| [js/state.js](../js/state.js) | 551 | `ui`揮発状態(L17-44), `init`(L46), `scheduleSave`(L59), `replaceAll`(L73), 解放判定`isStageCleared/isAreaUnlocked/isStageUnlocked/isAreaCleared`(L80-97), `recordCodex`(L107), 装備計算`getEquippedUidSet`(L116), `findEquipOwner`(L130), `getItemByUid`(L143), `getCharSetBonuses`(L151), `computeCharStats`(L187), `addEquipOrAutoSell`(L245), `equipItem`(L266), `unequipSlot`(L280), `equipSetBatch`(L289: 一括装備), `convertCoinBulk`(L322: 最大両替), `toggleLock`(L335), `sellItems`(L344), `setPartySlot`(L374), `savePreset/loadPreset/renamePreset`(L399-451), 交換`buyBikeChar/buyMedalEquip/buyCoinEquip/convertCoin`(L453-507), `addHistory`(L508) |

### データ定義（`data_*.js` 全7ファイル）
| ファイル | 行数 | 定数・主要行番号 |
|---|---:|---|
| [js/data_constants.js](../js/data_constants.js) | 171 | `ATTRS`(L15), `RACES`(L24), `CLASSES`(L34), `EQUIP_SLOTS`(L44), `EQUIP_CATEGORIES`(L51), `ENEMY_TIERS`(L56), `CURRENCIES`(L77), `getAffinity`(L86), `STATUSES`(L100: 全20種), `IKAI.CONST`(L139) |
| [js/data_chars.js](../js/data_chars.js) | 424 | `CHARS`(L15: 初期4体＋バイク6体、各3スキル・倍率・`cutin`・`codexBio`), `CHAR_MAP`(L422) |
| [js/data_enemies.js](../js/data_enemies.js) | 247 | `ENEMIES`(L13: スライム6属性2スキル＋BOSS`でかスライム`L202 3スキル・`codexBio`), `ENEMY_MAP`(L245) |
| [js/data_equips.js](../js/data_equips.js) | 142 | `SETS`(L16: エリア6種＋メダル限定2種), `EQUIPS`(L61: 全32点・`dropOrder`・`codexBio`), `rollSellCoins`(L118: ランダム銅/銀/金貨) |
| [js/data_areas.js](../js/data_areas.js) | 160 | `AREAS`(L13: 6エリア倍率/BGM/環境粒子/ドロップセット), `getStageConfig`(L77: 60ステージ生成、stage10 W4はBOSS単独) |
| [js/data_synergy.js](../js/data_synergy.js) | 178 | `SYNERGIES`(L11: 全17種), `evaluateSynergies`(L140: 発動中＆あと1体候補) |
| [js/data_help.js](../js/data_help.js) | 116 | `HELP_SECTIONS`(L11: ゼロメタ発言の詳細ヘルプ全セクション) |

### エンジン・描画・演出・音声（5ファイル）
| ファイル | 行数 | 関数・主要行番号 |
|---|---:|---|
| [js/assets.js](../js/assets.js) | 161 | `MANIFEST`(L11: 39キー), `loadAll`(L69), `get`(L94), `isReady`(L98), `makeIcon`(L103: CSSスプライトアイコン), `drawIconCanvas`(L119), `makeThumb`(L126) |
| [js/audio.js](../js/audio.js) | 370 | `BGM_SCALES`(L28: 6エリア分), `ensureContext`(L41: Compressor+0.46ヘッドルーム), `unlock`(L93), `applyVolumes`(L105), `trackVoice`(L117: 上限7ボイス), `playTone`(L130), `playNoise`(L190), `playSe`(L233), `setBgmMood`(L306), `tickBgm`(L310), `setHidden`(L348) |
| [js/vfx.js](../js/vfx.js) | 780 | 固定プール(L21-31), `triggerHitstop/consumeHitstop`(L47-57), `spawnParticle`(L63), `spawnPopup`(L78: 空きレーン押し出し重なり防止), `spawnTravelDust`(L128: 移動砂塵/風筋), `spawnSpriteSheetFx`(L140), `spawnLink`(L152), `playNormalHit`(L165), `playBreakBurst`(L188), `playSkill3Vfx`(L202: 単体/範囲1,2,3+体/全体), `startCutin`(L289), 環境粒子`setEnvKind/initEnvSlot`(L315-355: 虫ゼロ), `update`(L357), `drawEnv`(L417), `drawForeground`(L437), `drawCutin`(L559: 10種キネティック演出＋二重エッジ線), `clearAll`(L748) |
| [js/battle.js](../js/battle.js) | 1503 | `bt`状態(L17-42), 貢献集計`ensureStat/finalizeRunStats`(L44-73), `resetSessionState`(L74), `makeAllyUnit`(L97), `makeEnemyUnit`(L149), CTB`effSpd/rescaleAV`(L210-224), 異常`applyStatus/removeStatus/getBuildupThreshold/addBuildup`(L225-288), `delayUnitAV/advanceUnitAV`(L289-306), `computeDamage`(L307: 減衰除算式), `layoutUnits`(L384: 非重複レーン配置), `startStage`(L428), `startPreviewIdle`(L468), 図鑑技3再生`previewSkill3/stopPreviewSkill3`(L490-563), `requestStopLoop/retreat`(L574-589), `beginWaveMove`(L590), AI`chooseAction/pickTargets`(L619-705), `getTimeline`(L707), `advanceToNextTurn`(L729), `applyDamageRaw`(L905: BOSS HP50%「高密度化」), `executeStrike`(L956), `endOfTurnTick`(L1178), `onWaveCleared`(L1197), `onStageVictory`(L1211: 周回限定メダル付与), `onStageDefeat`(L1282), `update`(L1315), `isEngaged`(L1481) |
| [js/renderer.js](../js/renderer.js) | 762 | `init/resize/getSize`(L27-58: DPR上限2.0/1.5), `drawSeamlessLayer`(L59), `SKY_ZENITH`(L71: 6エリア天頂色), `drawBackground`(L80: 均一比率パララックス＋4帯擬似3D地面), `pickSpriteFrame`(L131), `drawUnit`(L146: HP/残像/BREAK/蓄積/異常/BOSS高密度オーラ), `drawTargetLines`(L368), `drawTopHud`(L404: WAVE/CTB8手/BOSSバー/技バナー), `drawShowcasePreview`(L629), `render`(L710: 技3プレビュー対応) |

### UI・起動（5ファイル — 下半分 `#control-deck` 専用）
| ファイル | 行数 | 関数・主要行番号 |
|---|---:|---|
| [js/ui_core.js](../js/ui_core.js) | 697 | `NAV_ITEMS`(L19), `snapshotScrolls/cleanupObservers`(L50-66), `guardIosBounce`(L68), `createScrollShell`(L89: 極細ドラッグバー＆スクロール位置復元), `closeModal/clearToast/showModal`(L231-342), `toast`(L344), バッジ/整形(L356-432), `makeStatDiffNode`(L434: `+/-`差分), `makeContribCard`(L461: MVPバー), `renderHeader`(L498), `switchTab`(L535: 自動周回移動ロック), `syncCodexPreview`(L566), `renderNav`(L580), `updateStageOverlay`(L609), `renderBody/renderAll`(L638-667) |
| [js/ui_battle.js](../js/ui_battle.js) | 586 | `setSpeed/makeSpeedStrip`(L18-40), `getNextStageTarget`(L41), `openContribModal`(L51), `renderSubtabs`(L66), `confirmRetreat`(L85), `renderEngagedView`(L108: 全4体HP同時表示), `renderIdleStageSelect`(L220: 下部固定`.deck-cta-bar`1タップ出撃), `populateLogs/renderLogSubtab`(L431-465), `render`(L466), `tickLive`(L488: 10Hzインプレース更新) |
| [js/ui_party_equip.js](../js/ui_party_equip.js) | 958 | 編成`renderParty`(L22), `renderPartyMember`(L51), `openPartyCharSheet`(L265: `codexBio`非表示), `statCell/renderSkillBox`(L324-348), `renderPartySynergy`(L349), `renderPartyPresets`(L410), 装備`renderEquip`(L507), `renderEquipList`(L524: 差分表示・一括売却), `openBatchEquipModal`(L826: シリーズ一括装備), `renderAutoSell`(L885: シリーズ×部位マトリクス) |
| [js/ui_codex_sub.js](../js/ui_codex_sub.js) | 1132 | 交換`renderExchange`(L30), `renderMedalExchange`(L47), `renderCoinExchange`(L192: 最大両替付き), 図鑑`renderCodex`(L339), `renderCodexChars`(L359), `openCodexCharSheet`(L422: `codexBio`＋技3再生1/2/3体), `renderCodexEnemies/openCodexEnemySheet`(L475-574), `renderCodexEquips/openCodexEquipSheet`(L575-671), `renderCodexSynergy`(L672), `renderCodexStatus`(L698), 他`renderOther`(L730), `renderHelp`(L746), `renderSettings`(L777), `openExportModal/openImportModal/openResetModal`(L953-1073), `clearAppCaches`(L1074), `renderHistory`(L1095) |
| [js/main.js](../js/main.js) | 231 | `isStandaloneMode`(L22), `applyStandaloneViewportFix`(L34: `viewport-fit`切替), `refreshLayout/scheduleLayoutRefresh`(L53-62), `installTouchGuards`(L64: 端スワイプ防止&Audio初回解禁), `registerOfflineWorker`(L97), `tick`(L108: 60fpsスロットル), `startLoop/stopLoop`(L139-152), `boot`(L154) |

---

## 3. 自作ドット絵素材（`assets/` 全48PNG — すべて Asset Studio v2.6.0 製）

| カテゴリ | 件数 | ファイル名 | サイズ / フレーム仕様 |
|---|---:|---|---|
| ワイドUI 9/3スライス | 11 | `ui_panel_main.png` (96×48, s12), `ui_panel_sub.png` (80×36, s10), `ui_panel_dark.png` (80×36, s6), `ui_btn_normal/press/accent/disabled.png` (96×28, s`8 10 8 10`, v3縦伸縮対応), `ui_tab_normal/active.png` (56×32, s`8 8 6 8`), `ui_gauge_frame.png` (128×12, s`3 6 3 6`), `ui_banner.png` (128×20, s`4 10 4 10`) | 単体PNG（CSS `border-image`） |
| アイコンシート | 4 | `icons_attr_race.png`(13), `icons_class_slot.png`(15), `icons_status.png`(20), `icons_ui.png`(16) | `16×16` 横連結タイル |
| 初期キャラ | 4 | `char_suzune/lina/garou/baldo.png` | `48×48 × 11F` (`528×48`: 0-3待機, 4-7歩行, 8溜め, 9攻撃, 10技3) |
| バイクキャラ | 6 | `char_enji/marin/fio/claire/nero/milly.png` | `64×48 × 11F` (`704×48`: 同上) |
| 一般敵スライム | 6 | `slime_fire/water/wind/light/dark/none.png` | `32×32 × 6F` (`192×32`: 0-3待機, 4溜め, 5攻撃) |
| BOSS | 1 | `boss_slime.png` | `80×80 × 6F` (`480×80`: 同上) |
| 6エリア背景 | 6 | `bg_area1.png` 〜 `bg_area6.png` | `256×256`（縦4帯×64px: L0空 / L1遠景 / L2中景 / L3地面） |
| 技3専用VFX | 10 | `vfx_suzune/fio/nero/garou/baldo/enji/milly.png` (`64×64×8F`), `vfx_lina/marin/claire.png` (`96×64×8F`) | 8フレーム横連結 |

## 4. ドキュメント（`docs/` 3件）
- [docs/SPEC_RULES.md](./SPEC_RULES.md) — 確定仕様・必須ルール・禁止ルール
- [docs/CODE_MAP.md](./CODE_MAP.md) — 本ファイル（行番号・素材マップ）
- [docs/NEXT_PROMPT.md](./NEXT_PROMPT.md) — 次回セッション用コピペプロンプト
