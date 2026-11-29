# 「異界超越」全コード精密地図（CODE MAP）

> [!TIP]
> 次回改修時は全ファイルを読まず、まずこの地図から該当ファイルと行番号だけをピンポイントで開くことでトークン消費を大幅に削減できます。コード変更時は必ずこの地図の行番号・項目も更新してください。

---

## 1. ルート・PWA・アセット
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `index.html` | 89 | L3〜19: 厳格CSP・`viewport-fit=cover`・PWAメタ / L21〜34: SafeArea外周帯＋1.5px真鍮境界フレーム / L36〜40: 上半分閲覧専用 `#upper-viewport` / L42〜46: 測量境界線 / L49〜52: 下半分操作域 `#lower-console` / L55〜57: 下半分モーダル・トースト・D&Dゴースト / L60〜85: タイトル画面 |
| `manifest.webmanifest` | 21 | スタンドアロン縦画面PWA設定・手組みSVGアイコン参照 |
| `sw.js` | 71 | L2: `CACHE_NAME='ikai-choetsu-v2-0-0'` / L3〜31: 事前キャッシュ対象一覧 / L33〜47: install・activate / L49〜70: **Network-First + Cache Fallback** |
| `assets/icon.svg` | 13 | 手組み幾何学アストロラーベPWAアイコン（画像生成不使用） |

---

## 2. スタイルシート (`styles/`)
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `styles/base.css` | 276 | CSS変数（黒鉄/象牙/真鍮/朱印/銅緑青・SafeArea `env()`）・リセット・`.game-viewport`密着境界線・上下50%分離・`.lower-modal-host`(L234〜249: 不透明&`bottom:44px`)・`.lower-toast-host`(L251〜261: 上半分最下縁非干渉) |
| `styles/theme.css` | 343 | 面取りフレーム(`.frame-brass`)・象牙反転(`.selected-ivory`)・朱印ボタン(`.btn-primary-seal` L56〜)・ボトムナビ(`.nav-tab-btn` & `.notify-dot` L134〜)・タイトル画面・省電力/利き手切替 |
| `styles/components.css` | 913 | L3〜100: 枠外専用ガター細身5pxドラッグスクロールバー＆フィルターチップ / L101〜337: 上半分HUD・非干渉スリムバナー・2段バフ/デバフ分離プレート・基礎/補正2列ステ / L338〜388: サブタブ・通貨帯 / L389〜593: 戦闘制御バー・固定行高ログ(`.log-row`・`.log-cat-決`)・見切れゼロ等分グリッド(`.grid-eq-3`〜`7`)・DPS色ドット凡例・コスト表記・図解枠 / L594〜913: キャラ4枠D&D・2列一覧・星脈二択・モーダル・召喚結果・引継テキストエリア |

---

## 3. セキュリティ層 (`src/security/`)
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `src/security/sanitize.js` | 166 | L18: `deepFreeze` / L33: `safeJsonParse` / L44: `stripDangerousKeys`（プロトタイプ汚染除去）/ L60〜66: `clampInt`/`clampNum` / L75: `el`（安全DOM生成）/ L123: `svgEl`（ホワイトリストSVG生成）/ L142: `clearNode` / L151〜161: `formatCompact`/`formatExact` |
| `src/security/cryptoStorage.js` | 292 | L43〜121: 非セキュア環境用SHA-256＆PBKDF2鍵導出 / L123: `sealPayload`（AES-GCM＋HMAC-SHA256）/ L143: `unsealPayload`（署名検証・改ざん検知）/ L176〜220: IndexedDBラッパー / L223〜291: `SecureStorageAdapter`（`saveState` L234, `loadState` L247, `clearAll` L272, `exportTransferCode` L280, `importTransferCode` L285） |

---

## 4. マスターデータ (`src/config/`)
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `src/config/constants.js` | 315 | L4: `ELEMENTS`(6属性) / L17: `RACES`(7種族) / L31: `ROLES`(6ロール) / L44: `RARITIES`(5段階) / L60: `getElementRelation`（相性計算）/ L93: **`compareCharacters`（厳密4段ソート）** / L110: `FORMATIONS`(結界陣6種) / L154: `BONDS`(宿縁10種) / L248: `AI_STRATEGIES`(作戦AI5種) / L261: `SHACKLES`(枷8種) / L273: `STATUS_DEFS`(状態異常・バフ定義) / L298: `GAME_LIMITS` |
| `src/config/characters.js` | 573 | L4〜569: 全24キャラ定義（技・奥義・固有アビ・専用愛用品・星脈3段二択・魂環進化・図鑑用lore）/ L570: `CHARACTER_MAP` |
| `src/config/items.js` | 446 | L4: `EQUIP_SLOTS` / L11: `EQUIP_PREFIXES` / L22: `EQUIP_BASE_TYPES` / L41: `SUBSTAT_POOL` / L54: `UNIQUE_EQUIPS`(16種) / L174: `PETS`(12種) / L278: `GENERIC_ABILITIES`(18種) / L304: `ENGRAVE_TYPES`(刻印6種) / L314: `CREST_SETS`(紋章6セット) / L370: `TATTOOS`(刺青10種) |
| `src/config/enemies.js` | 450 | L4: `ENEMIES`(敵40種：領域敵・覇者8体HP50%第二形態・五柱5体・模擬機3体) / L333: `REALMS`(6領域30戦) / L397: `OVERLORD_TIERS`(3難度) / L403: `OVERLORDS`(8覇者) / L415: `TRIALS`(制約試練12種) / L431: `FIVE_PILLARS`(固定5連戦) / L445: `SIMULATIONS`(30秒計測3種) |
| `src/config/guide.js` | 42 | L4: `GUIDE_SECTIONS`（メタ発言ゼロの戦術ガイド4章） |

---

## 5. コアエンジン (`src/engine/`)
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `src/engine/audio.js` | 148 | L15: `unlockSync`（iOS PWA初回同期アンロック）/ L38: `setConfig` / L72〜144: 各種プロシージャル合成SE（Tap/Swipe/Drop/Upgrade/Hit/Heal/Break/Ult/Summon/Victory/Defeat） |
| `src/engine/progression.js` | 441 | L10: `getSoulRank` / L27: `computeBattleAdaptation`（戦歴適応4軸＋進捗）/ L61: `evaluateCrestSets` / L83: **`computeCharacterStats`（基礎値/補正値分離・全育成統合）** / L315: `evaluatePartySynergies`（属性/種族/宿縁/陣形）/ L407: `validateBattleRules`（試練＆枷検証） |
| `src/engine/state.js` | 1265 | L30: `createOwnedChar` / L51〜198: ドロップ生成（`generateEquipment`, `generateUniqueEquip`, `generateEngraving`, `generateCrest` 重複排除済）/ L199: `createInitialState` / L327: `sanitizeLoadedState` / L462: `CODEX_MILESTONES`(12種) / L480: `GameStore`（L533: 4段ソート取得, L556: `assignPartySlot`, L594〜612: プリセット保存＆改名, L614〜650: 事前コスト＆実績数＆`resetAllData`, L666〜859: 育成＆おすすめ一括装備, L862〜950: 工房強化/再鍛造/ロック/分解, L965〜1031: 無料召喚＆★4/★5確定スカウト, L1033〜1208: 戦闘報酬＆自動分解, L1209〜1262: オフライン探索＆実績受取） |
| `src/engine/combat.js` | 1520 | L40: `startBattle` / L100: `_buildAllies` / L218: `_spawnWave` / L284: `_triggerStartEffects` / L337: `step`（60fps deltaTime駆動・ATB・詠唱・CT）/ L491〜585: 状態異常/継続ダメ/周期効果 / L587〜885: 作戦AIターゲット＆味方/敵行動 / L887: `_dealDamage`（相性・防御・会心・吸血・砕氷・反撃・フェーズ移行判定）/ L1129: `_enterPhase2` / L1142: `_triggerBreak` / L1181: `_detonateStatus` / L1201: `_triggerPet` / L1264: `_applyStatus` / L1316: `_healUnit`（過剰回復→盾変換）/ L1417: `_checkEndCondition` / L1447: `_finish` / L1458: `_addLog`（固定行ログ）/ L1482: `getSummary`（詳細DPS集計） |

---

## 6. 描画＆UIモジュール (`src/renderer/`, `src/ui/`, `src/main.js`)
| ファイル | 総行数 | 主な責務・行番号マップ |
| :--- | :---: | :--- |
| `src/renderer/icons.js` | 141 | L5: `createElementIcon` / L55: `createRoleIcon` / L102: `createNavIcon`（全手組み幾何SVG） |
| `src/renderer/stageCanvas.js` | 904 | L43: `triggerSummonRitual` / L61: `triggerForgeSpark` / L65: `_getBakedRing`（オフスクリーンキャッシュ）/ L144: `ingestCombatEvents` / L226: `render` / L294: `_renderBattleScene`（二相タイムライン＋凡例＋配置）/ L426: `_drawGeometricUnit`（3重逆回転＋ペット衛星）/ L525: `_renderEffects`（6属性・奥義・ペット・ブレイク）/ L625: `_renderCharPreview`（6角レーダーチャート）/ L695: `_renderSummonScene`（3段階召喚儀式）/ L799: `_renderForgeCircle` / L828: `_renderIdleBattlePreview` / L845: `_renderCodexPreview` |
| `src/ui/gestures.js` | 259 | L7〜15: スクロール位置記憶 / L18: `createScrollableArea`（枠外細身5pxドラッグバー＆位置復元）/ L115: `attachHorizontalSwipe`（マウス＆タッチ両対応6px角度ロック）/ L174: `attachDragSource`（高感度D&Dゴースト追従） |
| `src/ui/upperView.js` | 429 | L19〜194: 戦闘上半分HUD（非干渉スリムバナー・勝利スタンプ・2段バフ/デバフ分離プレート）/ L196: `renderStatic`（全関連値同期キャッシュキー）/ L251: キャラ上半分（命中/耐性独立2行分離）/ L324〜428: 待機/召喚/工房/図鑑全9種上半分HUD |
| `src/ui/battleTab.js` | 619 | L43: `render`（倍速/停止/自動周回/即再戦）/ L172: `_buildResultBanner`（出撃・ログ・DPS共通結果表示）/ L223: `_renderSortie`（6領域等分・3難度等分・試練・五柱・計測）/ L401: `_renderLog`（固定行高・決着カテゴリ）/ L433: `_renderDps`（色ドット日本語凡例・4モード）/ L453: `_renderShackles` / L486: `refreshLiveData` |
| `src/ui/characterTab.js` | 848 | L46: `_renderRosterAndParty`（所持/全24体切替・前衛/後衛4枠D&D・2段7等分フィルター・4段ソート一覧）/ L262: `_renderGrowthDock`（5タブ横スワイプ）/ L318〜579: 基礎・装備＆愛用品・アビ＆星脈・刻印＆紋章進捗・刺青＆魂環＆戦歴適応ゲージ / L594〜847: 陣形・プリセット改名・装備/ペット/アビ/刻印/紋章/刺青選択モーダル（戦力＋ステ差分表示） |
| `src/ui/forgeTab.js` | 219 | L24: `render` / L61: `_renderInventoryManager`（2行非重複ツールバー・保護中/未保護・事前コスト・再鍛造2タップ確認）/ L185: `_renderExplore`（オフライン探索回収） |
| `src/ui/summonTab.js` | 199 | L23: `render` / L52: `_renderGacha`（7等分属性・提供割合・重複星屑・天井リセット表示・3段階儀式連動）/ L133: `_renderScout`（★4印8/★5印12差別化・所持済2タップ確認） |
| `src/ui/codexTab.js` | 417 | L48: `render`（実績通知ドット）/ L82〜200: 2段9カテゴリ図鑑＆紹介文のみ配置＆上半分完全連動 / L202: 実績報酬 / L231〜275: 手組みSVG属性相性図＆戦術案内 / L277〜416: 設定保全（省電力・利き手・SE・暗号化引継・2タップ初期化） |
| `src/main.js` | 355 | L63: `_setMainInert`（タイトル背面遮蔽）/ L76: `boot`（同期Audioアンロック・SW登録・セーブ読込）/ L157: `renderNav`（通知ドット）/ L202: `launchBattle` / L216〜239: インポート復元＆データ初期化 / L241〜273: 下半分モーダル＆最新1件非干渉トースト / L275: `startLoop`（60fps rAF＋バックグラウンド停止）/ L324: `_handleBattleFinished` |
