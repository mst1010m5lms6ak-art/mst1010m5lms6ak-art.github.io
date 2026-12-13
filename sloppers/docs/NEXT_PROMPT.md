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
| 戦闘HiDPI Canvas HUD・FCTダメージ数値 | `js/renderer.js` (`DPR 2..3`, `UI_FONT`, `drawUiText`, `drawDamageFct`) | `8.5〜16.5px` | `600〜900` |
| 復元コード入力欄（iOS自動ズーム防止） | `css/ui.css` (`.text-area-box`) | `16px` | `600` |

---

## 4. UI・操作・モーション・描画・音響専門用語リファレンス（採用手法と実装箇所）
本プロジェクトで採用・実装済みのUI/UX・描画・音響手法と実装箇所は以下の通り。改修・追加時も同じ用語と設計品質を維持し、未採用手法の提案時はこれらと重複しない新規手法を提案すること：

| 専門用語・採用手法 | 本プロジェクトでの役割・仕様 | 主な実装箇所 |
|---|---|---|
| **厳格上下50/50画面分離 ＆ 同一項目再選択切替（Dual-Pane Tap-Cycle）** | 全画面で上半分 `#top-zone` は `pointer-events: none` の閲覧専用。下半分の選択中項目（闘技場候補タブ・相手カード見出し・出撃準備見出し含む）を再選択するたび上半分の詳細ページが方向性スライドで切替（「同枠タップで切替」等の準メタ文言は非表示） | `index.html`, `css/base.css`, `js/ui_top.js` (`buildPageBar`), `js/ui_screens_a/b/c.js` |
| **Sliding Pill Active Indicator & Tactile Spring Press（スライド・インジケータ帯＆触覚スプリング押下）** | 全セグメントタブ・5ボトムナビで選択中の金属光帯がスプリング物理で滑らかに横移動（リサイズ自動追従）。全ボタン・カード押下時の物理沈み込み＆通貨ロールアップ・詳細ページ方向性スライド | `js/input.js` (`enhanceSlidingBar`), `js/ui_top.js`, `js/app.js`, `css/ui.css` |
| **Thumb-Anchored Radial Quick Menu（親指アンカー型ラジアルクイックメニュー）** | 旧「長押し覗き見」を廃止し置換。キャラ・装備・ステージ・闘技場相手メンバー長押しで指元に円形クイックメニューを `#bottom-zone` 内限定展開（押したまま方向フリック即実行＆中央離しタップ両対応） | `js/input.js` (`openRadialMenu`, `bindRadialMenu`), `js/ui_screens_a.js`, `js/ui_screens_b.js`, `css/ui.css` |
| **Contextual Left/Right Swipe-to-Action Row（装備左右スワイプ・クイックアクション行）** | 装備一覧行を右スワイプで保護切替（青プレート露出）、左スワイプで即装着／解除（緑金プレート露出）。縦スクロールを阻害しない水平角度ロック＋スプリング復帰 | `js/input.js` (`bindSwipeRow`), `js/ui_screens_b.js`, `css/ui.css` |
| **Magnetic Drag-to-Reorder Party Slots（磁力ハイライト＆ゴースト追従ドラッグ並べ替え）** | 編成スロットを長押しドラッグすると軽量ゴーストが指に追従し、有効スロットが磁力拡大ハイライトして離すとスプリング入替 | `js/input.js` (`bindMagneticSwap`), `js/ui_screens_b.js`, `css/ui.css` |
| **Morphing 6-Axis Radar Chart & Animated Stat Delta Bars（6軸能力レーダーチャート＆装備比較差分バー）** | パーティー詳細（能力バランス・構成）とキャラ詳細（プロフィール）にHiDPI 6軸モーフィング多角形レーダーを描画。装備比較時は増減したパラメータ欄に伸び縮みする差分バーを表示 | `js/ui_top.js` (`mountRadarChart`, `buildAll8StatsGrid`), `css/ui.css` |
| **Smart Scroll-to-Top Pill & Smooth Accordion Filter Drawer（スマート先頭復帰ピル＆滑らかアコーディオン絞込）** | 長いリストを一定量スクロールすると右下に「▲先頭」金属ピルが浮上し1タップで滑らか復帰。装備 `[絞込]` は `grid-template-rows` アニメ展開＋件数バッジポップ | `js/input.js` (`enhanceScrollBox`), `js/ui_screens_b.js`, `css/ui.css` |
| **90-Unit Zero-Reuse Bespoke Skill-3 VFX & Fixed 4-Unit Formation AOE（全90体完全固有技3＆全体4体常時包含）** | 味方60体＋ボス30体の全90体すべてに流用ゼロの専用技3演出を実装。全体技3は敵味方の生存数やボス有無にかかわらず常に4体陣形全体（`FOE_ZONE`/`ALLY_ZONE`）を包含。踏み込み`±9px`＆ボス中心高を全VFXへ完全統一 | `js/vfx_ult.js`, `js/battle.js` (`unitAnchor`, `spawnUniqueUlt`), `js/renderer.js` |
| **Zero-Downgrade Thermal Optimization（演出無劣化・低発熱アーキテクチャ）** | 静的4層背景Offscreen合成キャッシュ、戦闘高キャッシュ（60Hzリフロー排除）、静的画面・戦闘一時停止時の `rAF` 完全停止、待機11.6fps間欠タイマー、タイムライン/Yソート/`ctx.font`キャッシュ、音声85ms先読み＆消音時自動サスペンド | `js/renderer.js`, `js/battle.js`, `js/audio.js` |
| **2-Op FM Synth + Stereo Echo Bus + 7 Full 64-Step Tracks（2オペレータFM音源＆ステレオエコー＆全7曲/43種SE）** | 2オペレータFM合成＋軽量デュアルタップ・ステレオエコー＋本格ドラムでホーム/通常戦/ボス/WB専用/闘技場/召喚/勝利の全7曲64ステップと技3系統別8種・UI触覚SE群を完全手順合成 | `js/audio.js` |
| **HiDPI Full-Bleed Battle Canvas & Zero-Scroll 4-Unit Grid（高DPI全面戦場＆スクロールなし4体表示＆一時停止ミニ詳細）** | 論理幅 `384` × 動的高さ `312..410` を `DPR(2..3)` 倍描画。8顔均等ATB・3連正方形CTピップ・敵大技予告「3」。下半分は通常4体・WB8体ともスクロールなし一望表示、一時停止中アイコン選択時のみ独立ミニ詳細表示 | `js/renderer.js`, `js/ui_screens_c.js`, `css/ui.css` |
| **Two-Layer Delayed Damage Bar & Forged Arcade FCT（2段白残像＆高視認ダメージフォント）** | HP即追従バーの下層に白/黄金ディレイ残像（`0.20s`待機→EaseOut減衰）を重ね、HP/ATB/BREAKすべて60fps滑らか補間。FCTは「計」廃止・金属グラデ＋極太縁取り＋`CRIT`/`WEAK`タグ | `js/battle.js`, `js/renderer.js` |
| **Flush-Inlaid Forged Metal UI & Enclosed Recessed-Rail Toggle（精密嵌め込み金属プレート24種＆溝収容トグル）** | 浮き・ドロップシャドウ・角欠けを排した24枚の `pxforge` 製嵌め込み金属枠・34〜36pxボタン・タブ・石盤展示台・360度閉じた溝収容トグルスイッチ | `assets/ui_*.png` (24種), `js/security.js`, `css/ui.css` |
| **True Multi-Slide Carousel Pager & Fixed-Height 74px Party Dock（本物横並びカルーセル＆WB固定高74px）** | 編成プリセット・出撃準備プリセット・闘技場3候補の全スライドを横並び1:1指追従スプリング着地。通常4人・WB8人とも74px厳密固定でズレ0px | `js/input.js` (`bindCarouselPager`), `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **Unified Unit Detail Header & Expanded Summoned Roster（全ページ同一サイズ上部帯＆全面拡大召喚済一覧）** | キャラ・敵詳細の `技` ページを含め全ページでドット絵96px＆8パラメータ枠サイズを完全統一。星門召喚中は注目枠を撤去し「召喚済一覧」を全面拡大表示 | `js/ui_top.js` (`renderHeroDetail`, `renderFoeDetail`), `js/ui_screens_c.js` (`renderSummon`), `css/ui.css` |
| **Aligned Fixed-Width Columns / Horizontal Strip Selectors / 84-Equip Codex（固定幅列揃え＆横統合帯＆84種装備図鑑）** | レア(`36px`)・属性(`42px`)・種別(`38px`)の縦ライン完全整列、装備/育成キャラ横帯・鍛錬場27種横統合、装備84種統合＋N〜MR7レア比較表 | `css/ui.css`, `js/ui_top.js`, `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **Repurposed Pull-Down Awakening Lever / Scrubber / Drag-to-Select / Index Pill Scrollbar** | 育成の覚醒突破プルレバー、交換所可変速スクラブバー＆長押し加速、一括売却なぞり連続選択＆N〜UR以下ワンタップ、点滅ゼロ極細ドラッグバー＋ライブインデックスピル | `js/input.js`, `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **Zero-Freeze Touch-to-Scroll 5-Layer Guard & Exact Viewport iOS PWA Shell & Signed Dual-Slot Persistence** | 単指`touchstart`非抑止による硬直0ms・5重誤拡大防御、`inset:0`実ビューポート完全密着、純JS SHA-256署名＋IDB/`localStorage`二重保存 | `css/base.css`, `js/input.js`, `js/security.js`, `js/storage.js` |

---

## 5. 厳守すべき改修・検証手順
1. **設計確認＆ウェブ検索＆Grill-me**:
   - `SPECIFICATION.md` の全必須ルール・禁止事項（メタ／準メタ発言禁止、総ファイル数100以内、`file://`＋厳格CSP準拠、`innerHTML`禁止、厳格ソート順維持、自動売却は出撃前画面のみ、ドットフォント再導入禁止、上半分タップ禁止、通貨1文字略称禁止等）に抵触しないことを確認する。
   - 設計判断や新UI手法の選定が必要な場合は、ウェブ検索による未採用手法調査および `/grill-me`（選択式確認）を行ってから着工する。
2. **実装＆素材／SW更新**:
   - 新規ドット素材が必要な場合は `pxforge` で生成し、`sw.js` の `PRECACHE_URLS` と `CACHE_NAME` を必ず更新する。
3. **メタ発言・準メタ発言の全件洗い出し＆監査（毎回必須！）**:
   - 変更箇所だけでなくゲーム内全表示テキスト（`js/*.js`・`index.html`）を毎回必ずスキャンし、メタ発言（`PWA` / `Canvas` / `60fps` / `Sloppers` / `オフライン` 等）および**不要な準メタ発言・制作側語彙・冗長な操作誘導文言**（例：`同枠タップで切替` / `演出再生中` / `召喚演出` / `技覗き見` / `枠をタップ` / `所持枠` / `赤金枠` / `詳細ミニ枠` / `片手完結` 等）が残存していないか洗い出して世界観に馴染む自然な表現へ改修・削除すること。
4. **実機検証（iPhone 14 `390×844` ＆ iPhone SE `375×667`）**:
   - 静的監査（JS構文エラー0・禁止コード0・メタ/準メタ発言0・総ファイル数100以内・`sw.js` プリキャッシュ完全一致）を確認する。
   - ブラウザで実操作＆スクリーンショット目視確認を実施し、コンソールエラー／CSP違反／ネットワーク失敗／横はみ出し／文字切れ／レイアウトズレがすべて **0件** であることを確認する。
5. **保守ドキュメントの最新化（完了必須条件）**:
   - すべての実装と実機検証が完了したら、**必ず以下の3ファイルを今回の変更内容・最新の行番号・最新ファイル数に合わせて更新してから作業を完了すること**：
     1. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`
     2. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`
     3. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\NEXT_PROMPT.md`
```
