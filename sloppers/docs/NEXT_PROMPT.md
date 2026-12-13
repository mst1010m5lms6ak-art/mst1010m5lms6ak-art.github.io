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

## 3. 採用フォント ＆ 適用場所リファレンス（ドットフォント廃止・極細/ガビガビ撲滅済）
外部CDN不使用・`file://`＆厳格CSP完全準拠。システムキーワードをクォートせず、iOSでの極細(W3)落ちと低解像度ガビガビ化を完全解消したOS内部サンセリフを全画面・HiDPI Canvasで統一使用（数値は `font-variant-numeric: tabular-nums` 徹底）：
- **フォントスタック**: `-apple-system, BlinkMacSystemFont, "Hiragino Kaku Gothic ProN", "Hiragino Sans", "Segoe UI", "Yu Gothic UI", "Meiryo", "Noto Sans JP", sans-serif`
  - iOS/macOS：`SF Pro`（英数）＋ `Hiragino Kaku Gothic ProN / Hiragino Sans`（日本語・基準weight 600以上で極細防止）
  - Windows：`Segoe UI`（英数）＋ `Yu Gothic UI`（日本語）
  - Android/他：`Roboto`（英数）＋ `Noto Sans JP`（日本語）

| 適用場所 | CSS / JS 指定箇所 | サイズ | ウェイト |
|---|---|---|---|
| タイトル帯・パネル見出し・主要ボタン | `css/ui.css` (`.txt-title`, `.box-ttl`, `.px-btn`) | `12〜13px` | `700` |
| 本文・リスト項目・サブボタン・タブ | `css/ui.css` (`.txt-bright`, `.txt-mini`, `.seg-btn`, `.chip-btn`) | `11.5〜12px` | `600〜700` |
| 補足ラベル・通貨数値・ステータス値 | `css/ui.css` (`.txt-sub`, `.cur-val`, `.stat-k`, `.stat-v`) | `10.5〜11.5px` | `600〜700` |
| 戦闘HiDPI Canvas HUD・FCTダメージ数値 | `js/renderer.js` (`DPR 2..3`, `UI_FONT`, `drawUiText`) | `9.5〜14px` | `600〜800` |
| 復元コード入力欄（iOS自動ズーム防止） | `css/ui.css` (`.text-area-box`) | `16px` | `600` |

---

## 4. UI・操作・モーション専門用語リファレンス（採用手法と実装箇所）
本プロジェクトで採用・実装済みのUI/UX手法と実装箇所は以下の通り。改修・追加時も同じ用語と設計品質を維持すること：

| 専門用語・採用手法 | 本プロジェクトでの役割・仕様 | 主な実装箇所 |
|---|---|---|
| **厳格上下50/50画面分離 ＆ 同枠再タップ切替（Dual-Pane Tap-Cycle）** | 全画面で上半分 `#top-zone` は `pointer-events: none` の閲覧専用（上下ぶち抜き廃止）。下半分の選択中項目（同じ枠）を再タップするたびに上半分の詳細ページが何度でも切り替わる | `index.html`, `css/base.css`, `js/ui_top.js` (`buildPageBar`), `js/ui_screens_a/b/c.js` |
| **HiDPI Full-Bleed Battle Canvas（高DPI全面戦場）** | 戦闘時は `#top-zone.is-battle` 全面へ論理幅 `384` × 動的高さ `312..410` を `DPR(2..3)` 倍で描画。ドット絵は `imageSmoothingEnabled = false` でシャープ、HUD/FCT文字はネイティブ高DPIで滑らか描画 | `js/renderer.js` (`DPR`, `syncBattleCanvasHeight`, `drawBattleOverlays`) |
| **Status Layer Separation & Fixed Inspector（上下状態分離＆固定枠アイコン詳細）** | 上半分は技CT（3連四角ピップ）＆敵技3予告のみ。下半分は行動履歴＆撤退を廃止し `[味方状態\|敵状態]`＋固定1行詳細インスペクタ帯（30px）＋60px固定ユニット枠（アイコン＋残Tのみ）で枠ズレ0px | `js/renderer.js` (`drawBattleOverlays`), `js/ui_screens_c.js` (`renderBattleUI`, `patchBattleUI`) |
| **Two-Layer Delayed Damage Bar & 60fps Gauge Lerp（2段白残像＆ぬるぬるゲージ）** | HP即追従バーの下層に白/黄金ディレイ残像（`0.20s`待機→EaseOut減衰）を重ね、HP/ATB/BREAKすべて60fps滑らか補間 | `js/battle.js`, `js/renderer.js` |
| **Flush-Inlaid Forged Metal UI（精密嵌め込み金属プレート24種）** | 浮き・ドロップシャドウ・角欠けを排した24枚の `pxforge` 製嵌め込み金属枠・34〜36pxボタン・タブ・石盤展示台・溝収容トグルスイッチ | `assets/ui_*.png` (24種), `css/ui.css` |
| **Enclosed Recessed-Rail Toggle Switch（溝収容機械式トグル）** | 360度閉じた凹み金属レール内にスライドノブを収容し、外れそう感を根絶したON/OFFスイッチ | `assets/ui_toggle_*.png`, `js/security.js` (`SL.DOM.toggle`), `css/ui.css` |
| **True Multi-Slide Carousel Pager（本物横並びカルーセルスワイプ）** | 編成プリセット・出撃準備プリセット・闘技場3候補の全スライドを横並び配置し、指を動かした瞬間から隣ページが1:1追従してスプリング着地（急飛びゼロ） | `js/input.js` (`bindCarouselPager`), `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **Fixed-Height Party Dock & Top Party Detail（WB固定高74px＆上パーティー詳細）** | 通常4人・WB8人ともスロット領域を74px厳密固定でズレ0px。シナジーを上半分「パーティー詳細」へ移設し下リストを広々確保 | `js/ui_top.js` (`renderPartyDetail`), `js/ui_screens_b.js` (`renderPartySub`), `css/ui.css` |
| **Aligned Fixed-Width List Columns（固定幅中央寄せリスト列）** | レアリティ(`36px`)・属性(`42px`)・種別(`38px`)を固定幅中央寄せし、MR〜Nの全行で縦ラインを1px狂いなく整列 | `css/ui.css` (`.col-rar`, `.col-elem`, `.col-kind`), `js/ui_top.js` |
| **Unified 84-Equip Codex & N..MR Matrix（装備84種統合＆全レア比較表）** | 図鑑の装備をレアリティ分裂させず84種統合＋潜在枠非表示。同枠再タップで全8パラメータ(上がらない箇所は`—`)＆N〜MR7段階比較表を切替 | `js/data_world.js` (`EQUIP_CODEX_LIST`), `js/ui_top.js` (`renderEquipCodexCard`), `js/ui_screens_c.js` |
| **Pull-Down Summon Gate Lever（下引っ張り召喚ゲート）** | 召喚画面にゲージ付きの下引っ張りゲート開放レバー（1回/10回切替＋従来ボタン併用）を配置 | `js/input.js` (`bindPullAction`), `js/ui_screens_c.js` (`renderSummon`) |
| **Grand Awakening & Skill Training Cutscenes（豪華覚醒＆鍛錬演出）** | 回転魔法陣・収束粒子・衝撃波リング・新☆嵌め込み・戦術書展開＆シアン光輪による覚醒/鍛錬の専用演出（画面揺れ/白フラッシュなし・スキップ可） | `js/renderer.js` (`renderAwaken`, `renderTrain`), `js/audio.js`, `js/ui_screens_b.js` |
| **Repeat Session Summary Result（周回まとめリザルト）** | 2戦以上の自動周回終了時に累計周回数・勝敗・累計通貨/装備/自動売却/成長/技RkUPを集計表示（最終戦詳細とタブ切替可、左「もう一度挑む」・右端「出撃一覧へ戻る」） | `js/battle.js` (`repeatSession`), `js/ui_top.js` (`renderResultTop`), `js/ui_screens_c.js` (`renderResult`) |
| **Evolved Visual Help（7カテゴリ完全図解ヘルプ）** | 設定タブ内の `[設定\|ヘルプ]` から属性三すくみ図・BREAK3ステップ図・状態異常3分類・育成・装備・操作・攻略をアイコン＆図表で解説 | `js/ui_top.js` (`renderHelpVisual`), `js/ui_screens_c.js` (`renderSettings`) |
| **Long-Press Peek / Scrubber / Drag-to-Select / Index Pill Scrollbar** | 長押し覗き見、交換所可変速スクラブバー＆長押し加速、一括売却なぞり選択＆N〜UR以下ワンタップ、点滅ゼロ極細ドラッグバー＋ライブインデックスピル | `js/input.js`, `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **3-Tier Soft Elliptical Shadow / Independent 4-Layer Parallax / Hitstop / Dissolve** | 滑らかな3層楕円接地影、歩行時のみ稼働の独立4層視差、ヒットストップ、帯状粒子消滅 | `js/battle.js`, `js/renderer.js` |
| **Exact Viewport iOS PWA Shell & 5-Layer Guard & Signed Dual-Slot Persistence** | `inset:0` 実ビューポート完全密着（下部ぶち抜き0）、iOS誤拡大5重防御、純JS SHA-256署名＋IDB/`localStorage`二重保存 | `css/base.css`, `js/input.js`, `js/security.js`, `js/storage.js` |

---

## 5. 厳守すべき改修・検証手順
1. **設計確認**: `SPECIFICATION.md` の全必須ルール・禁止事項（メタ発言禁止、総ファイル数100以内、`file://`＋厳格CSP準拠、`innerHTML`禁止、厳格ソート順維持、自動売却は出撃前画面のみ、ドットフォント再導入禁止、上半分タップ禁止、通貨1文字略称禁止等）に抵触しないことを確認し、設計に判断が必要な場合は `/grill-me` で確認する。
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
