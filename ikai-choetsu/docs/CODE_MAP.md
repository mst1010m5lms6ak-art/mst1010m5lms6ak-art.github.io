# 異界超越 — コード地図（ファイル＆正確な行番号インデックス）

コード全体を読み込まずに該当箇所だけピンポイント編集し、トークン消費を最小化するための設計地図です。**コード変更後は必ず該当行番号を更新してください。**

プロジェクトルート: `c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-choetsu\`

---

## 1. エントリー・PWA・スタイル
| ファイル | 総行数 | 役割・セクション別行番号 |
|---|---:|---|
| `index.html` | 39 | L1–L17: PWA/iOSメタ＆厳格CSP / L19–L34: SafeArea枠(`#safe-top/bottom/left/right`)・上下50%(`#upper-stage`, `#lower-console`)・中央20pxティッカー(`#horizon-divider`) / L36: `src/main.js` 読込 |
| `manifest.webmanifest` | 27 | PWA設定（`standalone`, `portrait`, SVGアイコン） |
| `sw.js` | 76 | L1–L32: オフラインキャッシュ対象アセット一覧 / L34–L53: install/activate / L55–L75: ネットワーク優先＋オフラインキャッシュフォールバック（フォント/SVGはキャッシュ優先） |
| `styles/main.css` | 1174 | L1–L44: `@font-face(DotGothic16)`＆デザイントークン / L68–L143: SafeArea直結外殻 / L145–L217: 50/50分離＆20px独立戦術ティッカー帯 / L219–L524: 上半分カード・タグ・陣形・図鑑 / L526–L651: 戦闘ヘッダ・ボスフェーズ・行動順・Canvas・固定4行ログ / L653–L762: 下半分ボタン・チップ・サブタブ / L764–L810: 極細4px枠内ドラッグ可能スクロールバー / L812–L1031: リスト・D&D編成盤・DPSメーター・下部5タブ固定バー / L1033–L1174: 敵プレビュー・5軸SVGレーダー・品質表・進捗バー・召喚NEW/UR演出 |
| `assets/fonts/DotGothic16-Regular.ttf` | — | 同梱日本語ドットフォント（SIL OFL 1.1、`OFL.txt` 同梱） |
| `assets/icons/icon-192.svg` / `icon-512.svg` | — | プロシージャル幾何学PWAアイコン |

---

## 2. アプリ制御・定数・ソート・状態・セキュリティ
| ファイル | 総行数 | 関数・セクション別行番号 |
|---|---:|---|
| `src/main.js` | 357 | L20–L85: `IkaiApp` 初期化・UI状態 / L87–L116: ライフサイクル（非表示タブ時停止・SW登録） / L122–L165: `toast`＆`_syncIdleTicker`（20pxティッカー帯制御） / L167–L181: `getCodexList`/`ensureCodexSelection`（図鑑上下完全同期） / L207–L266: 5コンテンツ出撃ランチャー / L268–L319: 戦闘終了報酬・自動連続登塔・召喚演出起動 / L321–L352: 60fps省電力メインループ（DPS 4Hz更新） |
| `src/config/constants.js` | 183 | L7–L15: `RARITIES` / L18–L41: `ELEMENTS`・属性相性表 `ELEMENT_MATCHUP` / L44–L66: `RACES`(7種)・`ROLES`(6種) / L69–L88: 入手経路・技範囲定義 / L90–L106: 装備品質5段階(`EQUIP_QUALITIES`)＆3部位 / L108–L126: `STATUS_DEFS` / L128: `BATTLE_SPEEDS([1,2,3])` / L131–L163: 戦闘・召喚・扉定数 / L166–L183: `formatNum`/`formatRank`/`clamp` |
| `src/core/sort.js` | 68 | L14–L25: `compareCharacters`(5段) / L30–L42: `compareEnemies`(5段) / L47–L55: `comparePets`(4段) / L57–L68: `sortCharacters`/`sortEnemies`/`sortPets` |
| `src/core/state.js` | 600 | L21–L133: `createDefaultCharState`・`createInitialState` / L136–L296: `sanitizeLoadedState`(厳格スキーマ検証・クランプ) / L298–L355: `loadState`/`saveState`(自動バックアップ復元)・署名入出力・初期化 / L358–L412: 上限Lv・装備数値・`evaluateSynergies` / L422–L560: `computeCharacterStats`(全育成・装備・セット・陣形・シナジー合算) / L562–L600: `computePartySummary` |
| `src/security/integrity.js` | 257 | L21–L107: 純JS同期 SHA-256 & `hmacSha256Hex` / L109–L140: `constantTimeEqual`・プロトタイプ汚染除去 `safeClonePlain`/`safeJsonParse` / L142–L164: `signSavePayload`/`verifySavePayload` / L166–L199: `encodeExportCode`/`decodeExportCode`(IKC1形式) / L201–L257: `sanitizePlainText`・XSS遮断DOMビルダー `el()`/`clearNode()` |

---

## 3. マスターデータ（すべて図鑑限定紹介文 `codexLore` 分離済み）
| ファイル | 総行数 | 収録内容＆行番号 |
|---|---:|---|
| `src/data/characters.js` | 470 | L4–L468: キャラ30体（初期5・召喚限定13・塔報酬4・総力戦報酬4・闘技場限定4、3技型20体＆2技+個性パッシブ型10体） / L469: `CHARACTER_MAP` |
| `src/data/enemies.js` | 262 | L4–L232: 敵24種（通常16・ボス8、レアリティなし、技2種、ボスブレイク＆フェーズ閾値） / L234–L261: 行動順用自然短縮名 `ENEMY_SHORT_MAP` & `ENEMY_MAP` |
| `src/data/pets.js` | 92 | L4–L90: ペット12体（R〜UR・6属性・7種族・常時オーラ＆定期支援スキル） / L91: `PET_MAP` |
| `src/data/equipment.js` | 73 | L4–L35: セット装備6種 `EQUIP_SETS` / L37–L72: 装備24種（通常セット12・レイド限定6・闘技場限定6） |
| `src/data/growth.js` | 161 | L5–L19: 汎用アビリティ12種 / L22–L66: 陣形6種 / L69–L91: シナジー16種 / L94–L102: 刻印5系統 / L105–L116: 紋章8種 / L119–L138: 聖脈12ノード分岐ツリー / L141–L151: 刺青8種 / L154–L161: 扉5段階 |
| `src/data/contents.js` | 373 | L17–L103: 塔Ⅰ〜Ⅲ(各100F完結)＆`buildTowerEncounter` / L106–L152: レイド4種×5難度＆`buildRaidEncounter` / L155–L237: 闘技場(1,000,000位〜1位PvE)・報酬・交換所 / L240–L291: 特殊訓練場5試練＋DPS測定木人 / L294–L373: 総力戦3作戦(複数部隊リレー)＆戦線交換所 |

---

## 4. 音声・戦闘・育成ロジック
| ファイル | 総行数 | 関数・セクション別行番号 |
|---|---:|---|
| `src/audio/sfx.js` | 142 | L3–L141: Web Audio API プロシージャル軽量SE合成（19種効果音・音量・ミュート・自動再生規制解除） |
| `src/battle/engine.js` | 1017 | L15–L20: 固定幅ログ整形 `makeFixedLog` / L21–L240: `BattleEngine` 初期化・WAVE生成・開幕パッシブ / L242–L350: リアルタイム状態・状態異常・ボスブレイク・フェンリ追撃 / L385–L575: ダメージ式・属性相性・全固有パッシブ・ボス形態遷移・DPS集計 / L600–L800: フルオート技選択・行動実行・ペット定期支援 / L893–L1017: `step(rawDt)`・勝敗確定（木人勝利数非加算）・`getDpsReport()` |
| `src/battle/renderer.js` | 521 | L8–L120: `StageCanvasRenderer`（粒子40/斬撃12/フロート16固定プール・ダメージ分散 `floatSeq`） / L121–L300: 陣形座標・背景グリッド・幾何学ユニット/HP/ATB/リアルタイム状態描画 / L302–L419: `renderBattle` / L421–L521: `renderSummon`（2段階昇格リング演出） |
| `src/systems/progression.js` | 561 | L38–L100: 装備品質抽選・付与(`discoveredEquip`記録)・キャラ/欠片・ペット付与 / L102–L157: 星環召喚(天井40)・欠片解放 / L160–L313: Lv強化・刻印・紋章・聖脈(無料リセット)・刺青・扉開放・愛用品・汎用アビ / L315–L413: 装備装着/強化/保護/一括分解/自動最適化 / L415–L561: 戦闘報酬反映（塔・レイド・闘技場昇格・総力戦・木人DPS）＆交換所購入 |

---

## 5. UI コンポーネント
| ファイル | 総行数 | 関数・セクション別行番号 |
|---|---:|---|
| `src/ui/emblem.js` | 185 | L78–L123: `createUnitEmblem`（属性×種族×ロール×レアリティ幾何学SVG） / L125–L145: `createEquipEmblem` / L147–L185: `createStatRadarSvg`（5軸SVGステータスレーダー） |
| `src/ui/scrollbar.js` | 110 | L6–L110: `createScrollArea`（極細4px枠内オフセット・つまみドラッグ/トラッククリック対応・スクロール位置記憶＆自動復元） |
| `src/ui/gestures.js` | 162 | L9–L121: `attachDraggable`（高感度ポインターD&D編成配置・入替・解除） / L126–L162: `attachHorizontalSwipe`（高感度横スワイプ検出） |
| `src/ui/upperView.js` | 1037 | L92–L126: 敵プレビュー＆属性相性帯 / L129–L147: タイトルロゴ / L150–L278: 戦闘上半分（ボス・短縮名タイムライン・Canvas・固定4行ログ） / L281–L395: 出撃ブリーフィング / L398–L666: キャラ上半分（陣形図・5軸レーダー＆副能力・装備全ステ＆実差分・ペット比較） / L669–L717: 召喚結果（NEWリボン・UR強調） / L720–L906: 図鑑（紹介文・敵レーダー・装備5品質表） / L909–L974: 設定（5戦線制覇ダッシュボード） / L977–L1037: チュートリアル＆ディスパッチ |
| `src/ui/lowerView.js` | 1492 | L67–L125: タイトル＆チュートリアル操作 / L128–L296: 戦闘操作（1x〜3x・DPSスキル展開・状態・履歴・2タップ撤退） / L299–L512: 出撃5モード＆交換所 / L515–L760: キャラ編成（陣形・プリセットP1〜P5・D&D盤・ソート控え） / L762–L991: 育成6カテゴリ（全面スワイプ対応） / L993–L1139: 装備（保護中/未保護・最適・一括分解）＆ペット / L1142–L1192: 召喚 / L1195–L1278: 図鑑（遭遇済/入手済表記・全面スワイプ） / L1281–L1432: 設定・ヘルプ・データ保護（非スクロール単行暗色コード欄） / L1435–L1492: 下部5タブ固定バー（戦闘中完全ロック） |
