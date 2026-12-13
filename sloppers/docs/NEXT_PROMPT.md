# Sloppers 次回指示用プロンプト（機能追加・改修テンプレート）

> 今後の機能追加・バランス調整・キャラ／装備／イベント追加・UI改修を行う際は、以下のプロンプトの `【今回やりたいこと】` を埋めてそのまま投入してください。

---

```markdown
# Sloppers 機能追加・改修指示プロンプト

対象プロジェクト：`c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`

## 1. 事前必読（トークン節約・ルール逸脱防止）
作業を開始する前に、まず以下の2ドキュメントを読み込み、**全必須ルール・全禁止事項・コード構造**を把握すること（不要な全ファイル読込は行わず、`CODE_MAP.md` の該当行レンジのみを参照すること）：
1. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`
2. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`

---

## 2. 今回の依頼内容（★ここに追記して実行★）
- 【今回やりたいこと】：
  - （例：キャラの欠片の使い道を追加する／ランダムオプション4枠の抽選・再付与を実装する／新イベントエリアと新キャラを追加する 等）

---

## 3. 採用フォント ＆ 適用場所リファレンス（ドットフォント廃止・内部OSフォント統一）
外部CDN不使用・`file://`＆厳格CSP完全準拠のシンプルかつ視認性の高いOS内部サンセリフを全画面・Canvasで統一使用（数値は `font-variant-numeric: tabular-nums` 徹底）：
- **フォントスタック**: `"-apple-system", "BlinkMacSystemFont", "Segoe UI", "Hiragino Sans", "Yu Gothic UI", "Meiryo", "Noto Sans JP", sans-serif`
  - iOS/macOS：`SF Pro`（英数）＋ `Hiragino Sans`（日本語）
  - Windows：`Segoe UI`（英数）＋ `Yu Gothic UI`（日本語、標準 `Yu Gothic` の細すぎ問題を回避）
  - Android/他：`Roboto`（英数）＋ `Noto Sans JP`（日本語）

| 適用場所 | CSS / JS 指定箇所 | サイズ | ウェイト |
|---|---|---|---|
| タイトル帯・パネル見出し・主要ボタン | `css/ui.css` (`.txt-title`, `.box-ttl`, `.px-btn`) | `12〜13px` | `700` |
| 本文・リスト項目・サブボタン・タブ | `css/ui.css` (`.txt-bright`, `.txt-mini`, `.seg-btn`, `.chip-btn`) | `11.5〜12px` | `500〜700` |
| 補足ラベル・通貨ピル・バフ％チップ | `css/ui.css` (`.txt-sub`, `.cur-pill`, `.st-chip`, `.stat-k`) | `10.5〜11.5px` | `500〜700` |
| 戦闘Canvas HUD・FCTダメージ数値 | `js/renderer.js` (`UI_FONT`, `drawUiText`) | `9.5〜14px` | `600〜800` |
| 復元コード入力欄（iOS自動ズーム防止） | `css/ui.css` (`.text-area-box`) | `16px` | `500` |

---

## 4. UI・操作・モーション専門用語リファレンス（採用手法と実装箇所）
本プロジェクトで採用・実装済みのUI/UX手法と実装箇所は以下の通り。改修・追加時も同じ用語と設計品質を維持すること：

| 専門用語・採用手法 | 本プロジェクトでの役割・仕様 | 主な実装箇所 |
|---|---|---|
| **上下50/50画面分離（Dual-Pane Split）** | 上半分 `#top-zone` は `pointer-events: none` の閲覧専用、下半分 `#bottom-zone` で操作完結（図鑑のキャラ/敵/装備詳細のみ `#fullscreen-sheet` で全画面表示） | `index.html`, `css/base.css` (`.app-main`, `.top-zone`, `.fs-sheet`) |
| **Responsive Full-Bleed Battle Canvas（動的論理高さ全面戦場）** | 戦闘時は `#top-zone.is-battle` 全面へ論理幅 `384` × 実機比率同期高さ `312..410` で描画し、全iPhone世代で黒帯0＆見切れ0。行動順・固定高行動内容・4体/8体枠を暗色マット透過プレートで背景共存 | `js/renderer.js` (`syncBattleCanvasHeight`, `drawBattleOverlays`), `css/ui.css` |
| **Status Layer Separation（上下状態役割分離）** | 上半分は技CT（正方形3連ピップ）＆敵技3予告のみ（バフ/異常非表示）。下半分は技CT非表示で全バフ/デバフ/10状態異常を個別24×24立体アイコン＋％＋残T表示 | `js/renderer.js` (`drawUnitMiniHud`, `drawBattleOverlays`), `js/ui_screens_c.js` (`buildStatusTags`) |
| **Two-Layer Delayed Damage Bar & 60fps Gauge Lerp（2段白残像＆ぬるぬるゲージ）** | HP即追従バーの下層に白/黄金ディレイ残像（`0.20s`待機→EaseOut減衰）を重ね、HP/ATB/BREAKすべて60fps滑らか補間 | `js/battle.js` (`dispHp`, `trailHp`, `dispAtb`, `dispBreak`), `js/renderer.js` |
| **Multi-Size Forged-Metal 9-Slice UI（複数サイズ鍛造金属立体パーツ）** | 引き延ばし劣化を防ぐ24枚の複数サイズ `pxforge` 製ベベル枠・大小ボタン・石盤展示台・区切り線（押下2px沈み＋微小スプリング復帰） | `assets/ui_*.png` (24種), `css/ui.css` |
| **Mechanical Toggle Switch（機械式立体トグルスイッチ）** | 自動周回・LR/MR自動保護・消音などのON/OFF設定をボタン乱用せずラベル込ヒット領域の立体スライドトグルへ統一 | `assets/ui_toggle_*.png`, `js/security.js` (`SL.DOM.toggle`), `css/ui.css` |
| **Independent 4-Layer Seamless Parallax（独立4層完全シームレス無限横スクロール）** | 空(0.06×)・遠景(0.28×)・中景(0.58×)・地面(1.00×)を各層独立 `% 384` で管理しワープ0。**歩行時（WAVE間移動）のみ稼働**、待機時は風景静止＋微粒子のみ | `assets/bg_main.png`, `assets/bg_special.png`, `js/battle.js` (`scrollLayers`), `js/renderer.js` (`drawBackground`) |
| **Clean Matte Sprite Showcase（背景排除・静穏石盤展示台）** | 図鑑フル画面シートやキャラ詳細から無限横スクロール背景を撤去し、濃色石盤展示台でドット絵とモーション切替（待機/歩行/攻撃/技3）を鮮明表示 | `js/renderer.js` (`mountShowcase`), `js/ui_top.js` (`createMatteStage`), `js/ui_screens_c.js` (`openCodexSheet`) |
| **Arrow-less Physics Swipe Pager（矢印なし指追従スプリングスワイプ）** | 強制タブスワイプを全廃し、図鑑詳細前後送り・編成枠1〜5・闘技場3候補にのみ1:1指追従＋端Peek＋動的カプセルドット＋ラバーバンド端抵抗＋速度フリックを実装 | `js/input.js` (`bindSwipePager`), `js/ui_screens_a.js`, `js/ui_screens_b.js`, `js/ui_screens_c.js` |
| **Long-Press Peek（長押し覗き見）** | 編成・装備・闘技場候補・召喚結果を300ms長押しすると画面遷移なしで詳細/技を一時表示し、離すと自動復帰 | `js/input.js` (`bindPeek`), `js/ui_screens_a.js`, `js/ui_screens_b.js`, `js/ui_screens_c.js` |
| **Variable-Speed Scrubber & Accelerating Hold（可変速スクラブバー＆加速長押し）** | 交換所の数量調整を横スライド（縦距離微調整付）＋長押し加速 `− / ＋`（1→2→5）＋`MAX`＋フル桁残高表示で実現 | `js/input.js` (`bindScrubBar`, `bindHoldRepeat`), `js/ui_screens_a.js` (`renderExchange`) |
| **Drag-to-Select & 1-Tap Bulk Sell（なぞり一括選択＆N〜UR以下一括マーク）** | 最大1000件装備の一括売却で左端なぞり連続マーク＋`N〜UR以下`ワンタップ選択＋所持数ゲージ＋LR/MR自動保護トグルを提供 | `js/input.js` (`bindDragSelect`), `js/ui_screens_b.js` (`renderEquipSub`) |
| **Pull-to-Refresh（引っ張り再探索）** | 闘技場リスト最上部から下へ引っ張って3候補を再探索する直感操作 | `js/input.js` (`bindPullRefresh`), `js/ui_screens_a.js` (`renderArenaContent`) |
| **Zero-Flicker Differential Patch & Index Scrubber（差分更新＆インデックスピル付極細バー）** | 戦闘下画面のDOM再利用パッチ更新でスクロールバー点滅を物理的に0化。長大リストのつまみドラッグ中は現在のレアリティ/系統ピルが浮上 | `js/ui_screens_c.js` (`patchBattleUI`), `js/input.js` (`enhanceScrollBox`) |
| **Japanese Myriad Number Formatting & Counter Roll-Up（万進法インフレ表記＆ロールアップ）** | 9,999まで通常・1万以上は `万/億/兆/京`（小数1桁・最大5〜6文字固定・詳細フル桁併用）＋リザルト獲得数のEase-Outロールアップ演出 | `js/security.js` (`SL.Fmt`), `js/ui_top.js`, `js/ui_screens_c.js` |
| **Hitstop / Grounded Shadow / Pixel Dissolve（手応え演出群）** | 画面揺れ・全体フラッシュ・死亡絵を使わず、3〜4Fヒットストップ・2段接地影・帯状粒子消滅で手応えを演出 | `js/battle.js`, `js/renderer.js` |
| **Demand-Throttled RAF & 5-Layer iOS PWA Guard & Signed Dual-Slot Persistence** | 動的60fps／静的15fps／非表示完全停止、iOS誤拡大5重防御、純JS SHA-256署名＋IDB/`localStorage`二重保存 | `js/renderer.js`, `js/input.js`, `js/security.js`, `js/storage.js` |

---

## 5. 厳守すべき改修・検証手順
1. **設計確認**: `SPECIFICATION.md` の全必須ルール・禁止事項（メタ発言禁止、総ファイル数100以内、`file://`＋厳格CSP準拠、`innerHTML`禁止、厳格ソート順維持、自動売却は出撃前画面のみ、ドットフォント再導入禁止等）に抵触しないことを確認し、設計に判断が必要な場合は `/grill-me` で確認する。
2. **実装＆素材／SW更新**:
   - 新規ドット素材が必要な場合は `pxforge` で生成し、`sw.js` の `PRECACHE_URLS` と `CACHE_NAME` を必ず更新する。
3. **実機検証（iPhone 14 `390×844` ＆ iPhone SE `375×667`）**:
   - 静的監査（JS構文・メタ発言・禁止コード・総ファイル数100以内）でエラー0を確認する。
   - ブラウザで実操作＆スクリーンショット目視確認を実施し、コンソールエラー／CSP違反／ネットワーク失敗／横はみ出し／文字切れ／レイアウトズレがすべて **0件** であることを確認する。
4. **保守ドキュメントの最新化（完了必須条件）**:
   - すべての実装と実機検証が完了したら、**必ず以下の3ファイルを今回の変更内容・最新の行番号・最新ファイル数に合わせて更新してから作業を完了すること**：
     1. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`
     2. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`
     3. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\NEXT_PROMPT.md`
```
