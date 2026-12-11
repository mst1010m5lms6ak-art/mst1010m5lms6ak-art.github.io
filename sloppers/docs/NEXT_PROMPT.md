# 次回指示用プロンプト（機能追加・改修・保守テンプレート）

> 今後の機能追加・バランス調整・新規コンテンツ実装時は、以下のプロンプトの `【今回の依頼内容】` に要件を記入してそのまま投入してください。

---

```markdown
# Sloppers（プロジェクトフォルダ: C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers）追加開発・改修指示

## 0. 最初に必ず読むこと（トークン節約＆ルール厳守）
全ファイルを無差別に読み込まず、**最初に以下の2ファイルのみ**を読み込んで仕様・禁止事項・該当箇所の行番号を把握すること：
1. `C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`（必須ルール・禁止ルール・固有規約）
2. `C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`（全ファイル行番号索引）

その後、`CODE_MAP.md` を参照して今回の変更に関係するファイル・行範囲のみを読み込んで作業すること。

---

## 1. 今回の依頼内容
【ここに今回の機能追加・改修・調整内容を記入】

---

## 2. 厳守すべき絶対制約（SPECIFICATION.md 要約・1件でも違反不可）
- 総ファイル数は `sloppers/` 配下全体で **100ファイル以内** を維持すること（現在50ファイル）。
- **外部リソース・外部フォント・外部音源・外部CDN・画像生成ツール完全禁止**。新規ドット絵／UI／フォント文字は `C:\Users\ABC\AppData\Local\Temp\newapp1\pxforge\sloppers_build\` でローカル生成し、`node px.mjs audit` 合格（`passed: true`, `semiAlphaPx: 0`）を必須とすること。
- **ゲーム内に `"Sloppers"` 表記およびメタ発言**（完全オフライン／上画面／下画面／制限なし／AI作成／PWA／Canvas／60fps／セーフエリア／自動保存／ローカル／ブラウザ／アプリ／準備中／ピコン／実績／戦績／詳細を閉じる）を一切混入させないこと。
- **禁止要素ゼロ厳守**: PvP、虫系、放置系、AI行動設定、デイリー/ウィークリー/マンスリー、戦闘スキップ、同時攻撃、バイブレーション、画面揺れ、画面全体フラッシュ、同一画面内の同一目的ボタン重複、戦闘中の編成/装備変更、被弾/死亡ドット絵、`text-overflow: ellipsis`・文字途中切り捨て、タイトル画面、UIテーマ固定設定、保護標章（赤十字等）、AI-slop（`backdrop-filter`・紫藍グラデ・絵文字UI）。
- **技術・セキュリティ厳守**: `file://` 直接起動互換（`<script defer>`＋IIFE、`fetch()`不使用、`getImageData()`不使用）、厳格CSP（インラインスタイル/スクリプト禁止）、`innerHTML`/`outerHTML` 禁止、`#top-zone` の `pointer-events: none` 厳守、1:1正方形ピクセル描画、スクロール位置保持、FIPS 180-2 SHA-256 署名セーブ互換、非発熱省電力ループ維持。

---

## 3. 必須の実装・検証・完了手順（スキップ禁止）
1. **設計＆確認**: 変更箇所を `CODE_MAP.md` から特定し、仕様の判断事項がある場合は実装前に `/grill-me` で確認する。
2. **実装**: 最小限かつ拡張性の高い構成で実装する。新しいJS/CSS/アセットを追加した場合は `index.html` と `sw.js`（`CACHE_NAME` のバージョンアップ＋`PRECACHE_URLS` 同期）を必ず更新する。
3. **フォント＆自動監査**:
   - 全 `.js` 構文チェック（`node --check`）。
   - ゲーム内全表示文字列の漢字を `out_b4/atlas_font_meta.json` と照合し、不足文字が1文字でもあれば `batch4_font_kanji12_ext.mjs` へ追記して `pxforge_ui.ttf`・`atlas_font.png`・`atlas_meta.js` を再生成し、**不足文字0件＆右端余白衝突0件**を確認する。
   - メタ発言・禁止API・`"Sloppers"` 混入・総ファイル数（≤100）を全件自動スキャンする。
4. **実機ブラウザ検証**: ローカルHTTPサーバを起動し、ブラウザにて iPhone 14（`390×844`）および PC（`1280×800`）で変更箇所と関連フローを実操作＆目視確認し、コンソールエラー・CSP違反・描画崩れ・UIズレが0件であることを確認する。
5. **【完了必須条件】引き継ぎドキュメントの最新化**:
   - 作業完了時、必ず以下の2ファイルを最新の実装・行番号・ファイル数に同期更新してから終了すること：
     1. `C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\SPECIFICATION.md`（追加・変更された仕様やルールを反映）
     2. `C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers\docs\CODE_MAP.md`（変更・追加されたファイル名・総行数・主要関数の行番号を最新化）
```
