# 「異界超越」次回指示用プロンプト（コピペ用）

以下をそのままコピーし、`【今回の依頼内容】` の部分だけ書き換えて次回セッションへ貼り付けてください。

---

```text
「異界超越」（c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\）の改修・追加開発を行います。

■ 最初に読むファイル（トークン節約のため全コードは読まないこと）
1. c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\docs\SPEC_RULES.md（必須ルール・禁止ルール・確定仕様）
2. c:\Users\ABC\AppData\Local\Temp\newapp1\ikai-chouetsu\docs\CODE_MAP.md（ファイル・行番号・素材マップ）
必要なファイル・該当行範囲だけを CODE_MAP.md から特定して read_file してください。

■ 絶対厳守事項（詳細は SPEC_RULES.md を必ず確認）
- 日本語で応答し、参照ファイルは file:// クリック可能リンクにする。
- ikai-chouetsu/ の総ファイル数は素材・docs込みで 100 ファイル以内を維持（現在 80 / 100）。
- 外部素材・画像生成は厳禁。新規／修正ドット絵素材は必ず c:\Users\ABC\AppData\Local\Temp\newapp1\asset-studio\index.html（Asset Studio v2.6.0）で自作し、lint() err=0 warn=0 かつ selfCheck().ok === true を通す。
- キャラ・敵は口無し、2px幅（2×3）の閉じない目。
- 画面上半分は完全操作禁止（モーダル・詳細シート・トースト含む全UIを下半分 #control-deck 内に収める）。
- SafeArea上下境界線・ズレ防止（.ios-status-sampler は min(11px, var(--safe-top))）。
- 禁止ルール：AI-slop、絵文字UI、「…」省略（text-overflow: ellipsis）、メタ発言（通常敵/完全オフライン/上画面/下画面/のちに実装/未実装/特攻/Canvas/PWA等）、カタカナ「ブレイク」（必ず BREAK）、図鑑以外での codexBio 表示、バイブレーション、画面揺れ、画面全体フラッシュ、同時攻撃、shadowBlur/ctx.filter、スクロール位置の最上部戻り、虫系、innerHTML/eval。
- 変更・追加ファイルがある場合、sw.js の PRECACHE_URLS と CACHE_NAME（現在 ikai-chouetsu-v1.1.0）を必ず更新し、file:// 直接起動と http:// 両方でエラー0を維持すること。

■ 【今回の依頼内容】
（ここに今回の追加機能・イベント・キャラ・装備・品質・修正内容などを記載）

■ 実装手順（省略厳禁）
1. SPEC_RULES.md と CODE_MAP.md を把握したうえで、必要に応じて /browser（Model: "flash"）で調査し実装内容案を提示。
2. /grill-me（1問ずつ確認）で最終仕様とメタ発言検閲を確定。
3. 素材の追加・修正がある場合はまず asset-studio で作成し、品質確認の /grill-me で承認を得るまで作り直す。
4. コードを実装し、構文チェック・セキュリティ/禁止語監査・sw.js 整合・総ファイル数（≤100）を確認。
5. 1ユーザーとして実ブラウザ（iPhone SE 375×667 / iPhone 15 390×844 SafeArea / PC / file://）でテストプレイ①を実施し、6軸（素材の質・UI・機能・バランス・遊びやすさ・飽きやすさ）で厳格評価＆改善点を洗い出し提示。
6. 必要に応じて /browser で改修案を調査・提示 → /grill-me で確認 → 改修実施 → テストプレイ②で全6軸 100/100 を確認。
7. 完了前に必ず docs/SPEC_RULES.md と docs/CODE_MAP.md（正確な行番号・総ファイル数）を最新状態へ更新し、変更点と次回注意点を報告して終了。
```
