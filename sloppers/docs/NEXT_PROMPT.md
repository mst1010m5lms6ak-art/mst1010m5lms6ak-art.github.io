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

## 3. UI・操作・モーション専門用語リファレンス（指示の共通言語）
本プロジェクトで採用・実装済みのUI/UX専門用語と使用箇所は以下の通り。改修・追加時も同じ用語と設計品質を維持すること：

| 専門用語 | 本プロジェクトでの役割・仕様 | 主な実装箇所 |
|---|---|---|
| **上下50/50画面分離（Dual-Pane Split）** | 上半分 `#top-zone` は `pointer-events: none` の完全閲覧専用、下半分 `#bottom-zone` で全操作完結 | `index.html`, `css/base.css` (`.app-main`, `.top-zone`, `.bottom-zone`) |
| **9-Slice Scaling（9スライス枠）** | 角の装飾を歪ませず任意サイズへ伸縮する `pxforge` 製 `24×24` 枠・ボタン・タブ | `assets/ui_*.png` (8種), `css/ui.css` (`border-image-slice: 6 fill`) |
| **Integer Bitmap Scaling（整数ネイティブフォント）** | `12×12` 自作ドットフォント `"SloppersPx"` を全UI `12px` 固定で描画（漢字潰れ・縦読みズレゼロ） | `css/font.css`, `css/ui.css`（`.text-area-box` のみiOS対策で `16px`） |
| **4-Layer Infinite Parallax（4層無限横スクロール）** | 空(0.06×)・遠景(0.28×)・中景(0.58×)・地面(1.00×)＋バイオーム微粒子が左向きキャラに対し右流れで循環 | `assets/bg_main.png`, `assets/bg_special.png`, `js/renderer.js` (`drawBackground`) |
| **Hitstop（ヒットストップ）** | 画面揺れを使わず重い打撃・技3・BREAK着弾時に3〜4F（0.032〜0.055s）の微小停止で手応えを演出 | `js/battle.js` (`active.hitStop`, `tick`) |
| **Grounded Shadow（2段楕円接地影）** | 全キャラ・敵・ボスの足元へ2段ピクセル影を描画し地面への接地感を確保 | `js/renderer.js` (`drawUnitSprite`) |
| **Floating Combat Text（FCT・スタガー付浮動数値）** | ダメージ・会心・回復・BREAK・連撃合計を重複回避スタガー付き12pxドットで浮上表示 | `js/battle.js` (`spawnFct`), `js/renderer.js` (`renderBattle`) |
| **Pixel Dissolve（粒子消滅演出）** | 死亡ドット絵を禁止しつつ撃破時に帯状ピクセル分解で自然に退場させる | `js/battle.js` (`koDissolve`), `js/renderer.js` (`drawUnitSprite`) |
| **ATB Timeline & Telegraph（行動順バー＆技3予告）** | 8手先までのドット顔行動順＋敵技3準備完了時の赤金枠・`3`警告バッジ | `js/battle.js` (`getTimeline`), `js/ui_top.js` (`renderBattle`), `css/ui.css` (`.is-warn-ult`) |
| **Segmented Control & Horizontal Swipe（セグメント＆横スワイプ）** | 出撃6モード・キャラ3サブタブをボタンおよび左右スワイプで高速切替 | `js/input.js` (`bindSwipeX`), `js/ui_screens_a.js`, `js/ui_screens_b.js` |
| **Drag & Swap / Two-Tap Swap（ドラッグ＆2タップ入替）** | 編成スロットのポインタードラッグ入替および2タップ入替・解除 | `js/ui_screens_b.js` (`renderPartySub`) |
| **Hold-to-Repeat（長押し連続増減）** | 交換所の `− / ＋` ボタン長押しで連続的に数量を増減 | `js/input.js` (`bindHoldRepeat`), `js/ui_screens_a.js` (`renderExchange`) |
| **Scroll Position Preservation（スクロール位置維持）** | リスト項目選択・お気に入り切替時に `scrollTop` を絶対に最上部へ戻さない | `js/ui_screens_a.js`, `js/ui_screens_b.js`, `js/ui_screens_c.js` (`scrollCache`) |
| **Custom Inset Draggable Scrollbar（枠内極細ドラッグバー）** | 9スライス枠と干渉しない内側ガター上の極細5pxドラッグ可能スクロールバー | `js/input.js` (`enhanceScrollBox`), `css/ui.css` (`.px-scroll-track / .px-scroll-thumb`) |
| **Non-Blocking Top-Edge Toast（非干渉トースト）** | `#top-zone` 下端へ浮上表示し `#bottom-zone` のタブ・ボタン操作を一切妨げない通知 | `index.html`, `css/ui.css` (`.toast-box`), `js/app.js` (`toast`) |
| **Diff Comparison Highlight（リアルタイム差分比較）** | 装備比較時の上昇（緑 `+`）／下降（橙 `-`）を即座に明示 | `js/ui_top.js` (`renderHeroDetail`), `css/ui.css` (`.diff-up`, `.diff-dn`) |
| **Demand-Throttled RAF（低発熱スロットリング）** | 動的画面60fps・静的メニュー12fps・タブ非表示時完全停止による省電力・発熱抑止 | `js/renderer.js` (`loop`, `visibilitychange`) |
| **5-Layer iOS PWA Touch Guard（iOS誤拡大5重防御）** | `touch-action: manipulation`・`gesture*`遮断・440ms/40px二重タップ遮断＋クリック補償・`focusout`戻し | `css/base.css`, `js/input.js` (`installTouchGuards`) |
| **Signed Dual-Slot Persistence（署名付き二重保存）** | 純JS SHA-256改ざん検知エンベロープ＋IndexedDB / `localStorage` 二重保存 | `js/security.js`, `js/storage.js` |

---

## 4. 厳守すべき改修・検証手順
1. **設計確認**: `SPECIFICATION.md` の全必須ルール・禁止事項（メタ発言禁止、総ファイル数100以内、`file://`＋厳格CSP準拠、`innerHTML`禁止、`12px`整数フォント維持、厳格ソート順維持、自動売却は出撃前画面のみ等）に抵触しないことを確認し、設計に判断が必要な場合は `/grill-me` で確認する。
2. **実装＆素材／フォント更新**:
   - 新規ドット素材が必要な場合は `pxforge` で生成し、`sw.js` の `PRECACHE_URLS` と `CACHE_NAME` を必ず更新する。
   - ゲーム内表示テキスト（日本語・漢字）を追加／変更した場合は、必ずフォント再生成を実行し **`Missing characters: 0`** および欠損グリフ0を確認する。
3. **実機検証（iPhone 14 `390×844` ＆ iPhone SE `375×667`）**:
   - 静的監査（JS構文・メタ発言・禁止コード・総ファイル数100以内）でエラー0を確認する。
   - ブラウザで実操作＆スクリーンショット目視確認を実施し、コンソールエラー／CSP違反／ネットワーク失敗／横はみ出し／文字切れ／レイアウトズレがすべて **0件** であることを確認する。
4. **保守ドキュメントの最新化（完了必須条件）**:
   - すべての実装と実機検証が完了したら、**必ず以下の2ファイルを今回の変更内容・最新の行番号・最新ファイル数に合わせて更新してから作業を完了すること**：
     1. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`
     2. `c:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`
   - 新たなUI操作・モーション専門用語を導入した場合は `NEXT_PROMPT.md` の用語リファレンス表にも追記すること。
```
