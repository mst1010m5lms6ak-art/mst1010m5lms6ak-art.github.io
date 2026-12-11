# 次回指示用仕様書（厳守・ルール逸脱防止用）

> **プロジェクト配置**: `C:\Users\ABC\AppData\Local\Temp\newapp1\sloppers`
> **素材生成ソース**: `C:\Users\ABC\AppData\Local\Temp\newapp1\pxforge\sloppers_build\`
> **総ファイル数**: 現在 **50ファイル**（コード・素材47＋ドキュメント3。**上限100ファイル厳守**）

---

## 1. コンセプト・基本方針
- **ジャンル**: 2D／完全ドット＆ピクセル／ソシャゲ風買い切り／完全ソロ／完全フルオート（初めから賢いAI・敵味方とも）／世界観混在（学園・サイバー・氷晶・機甲ドック・星間軌道・境界神殿・闘技場・災厄火山）／周回＆全員活躍RPG（ロマサガRS＆キングスレイド感）。
- **タイトル `Sloppers` の扱い**: `<title>` および `manifest.webmanifest` のみで使用。**ゲーム内の画面・UI・ロゴ・図鑑・文言には一切記載しない**。
- **対象環境**:
  1. PC Webブラウザ（`index.html` の直接 `file://` 起動 ＆ HTTP/HTTPS 配信）
  2. スマートフォンブラウザ（iPhone 14 `390×844` 基準、全iPhone解像度対応）
  3. iOS Safari PWA（スタンドアロン起動）
  4. 将来的な iOS ネイティブアプリ化（Capacitor / WKWebView）
- **外部リソース完全不使用**: 外部CDN・外部画像・外部フォント・外部音源・AI画像生成ツール一切禁止。全ドット絵・全UI・全フォントは `pxforge` でローカル生成、全BGM/SEは Web Audio API によるプロシージャル生成。

---

## 2. ゲーム固有仕様（確定済み）
- **キャラクター（全30体）**:
  - 初期加入6体（バイク乗り `rev` レヴ／`aegis7` イージス7／`zephyra` ゼフィラ／`lumina` ルミナ／`fen` フェン／`sera` セラ）＋召喚24体（6属性×4体、7種族・7クラス全網羅）。
  - 全キャラ左向き4モーション（`idle` / `move` / `attack` / `skill3`）。**被弾ドット絵・死亡ドット絵禁止**。
  - **レアリティ**: 7段階 `N < R < SR < SSR < UR < LR < MR`（レアリティ昇格なし）。
  - **属性**: 6種（炎・水・風・光・闇・無）。三すくみ（炎→風→水→炎）＋光↔闇相互弱点（有利×1.35／不利×0.78）。
  - **種族**: 7種（人間・竜・神・魔物・妖精・獣・機械）。**虫系完全禁止**。
  - **クラス**: 7種（ナイト・ウォリアー・アサシン・アーチャー・メカニック・ウィザード・プリースト）。
  - **育成**: Lv上限100（経験値のみ・手動ステ振りなし）、戦闘後サガ風直接能力成長（**「ピコン!」演出禁止**）、覚醒10段階（`☆×5` 固定幅：1〜5金星→6〜10蒼銀星へ色変化でUIズレゼロ）。
  - **技＆アビリティ**: 全キャラ3アビリティ・3技（威力 `技1＜技2＜技3`、BP上限7、技3が技2より軽BPな個性キャラあり）。一般敵は0アビリティ・2技、ボスは1〜3アビリティ・3技。
- **エフェクト（VFX）規約**:
  - 汎用単体・範囲（攻撃・回復・バフ・デバフ）は **1体用汎用VFX（`atlas_vfx.png`）を対象位置・対象数に応じて動的配置**。
  - 全体攻撃・全体回復・全体バフ/デバフ（`176×112`）は **4体枠を見せない単一の全体巻き込み演出** とし、敵数1〜3体やボス単体時でも位置を変えず固定座標へ描画。
  - **技3専用エフェクト**: 全30キャラ（`atlas_s3_chars.png`）および技3持ち全15ボス（`atlas_s3_bosses.png`）に **1対1の固有VFX** を割当。連撃（`×N HIT`）にも対応。
- **戦闘システム**:
  - ATB＋行動順表示（**名前途中切り捨て禁止**）、BP、バフ・デバフ・状態異常、BREAK（被ダメ×1.5）、**同時攻撃禁止（1体ずつ順番に攻撃）**、戦闘速度 `1x/2x/3x`、**戦闘スキップ禁止**、**戦闘中の編成・装備変更禁止**。
  - **自動周回**: 出撃前画面でON/OFF。戦闘中にOFFにすると進行中の戦闘が終了したタイミングでリザルト画面へ移行（WAVE4終了直後の競合防止済み）。
- **装備システム**:
  - 5系統（一般／イベント／レイド／闘技場／ワールドボス）×4部位（武器／主防具／副防具／装飾品）、セット効果（2部位・4部位）、強化（+0〜+15・長押し連続強化対応）、保護ロック、おまかせ装備、自動売却（出撃前設定）、一括売却。
  - **オプション4枠**: データ構造 `options: [null, null, null, null]` と1行固定の空き枠 `—` のみ実装（機能未実装・**「準備中」表記禁止**）。
- **6大コンテンツ（スタミナなし・段階解放）**:
  1. メイン領域（6領域×10ステージ×4WAVE、領域テーマ自動切替）
  2. 鍛錬場（属性6＋種族7＋クラス7＝20カテゴリ×3難易度：第1領域踏破で解放）
  3. 大闘技場（ソロNPC10階級模擬戦・**PvP禁止**：第1領域踏破で解放）
  4. イベント領域（3種常設切替＋交換所：第2領域踏破で解放）
  5. レイド（6属性災竜×Lv.1〜10：第3領域踏破で解放）
  6. ワールドボス（8人編成［前衛4＋後衛4の2列互い違い配置＋4×2均一HUD］・3種［物理有利／魔法有利／範囲全体有利］：第4領域踏破で解放）
- **固定ソート順（厳守）**:
  - **キャラ**: レアリティ(`MR..N`) → 属性(`炎→水→風→光→闇→無`) → 種族(`人間→竜→神→魔物→妖精→獣→機械`) → クラス(`ナイト→ウォリアー→アサシン→アーチャー→メカニック→ウィザード→プリースト`)
  - **敵**: 一般敵→ボス → レアリティ → 属性 → 種族 → クラス
  - **装備**: 系統(`一般→イベント→レイド→闘技場→ワールドボス`) → レアリティ → 部位(`武器→主防具→副防具→装飾品`) → ドロップエリアが早い順
- **UI・操作・設定**:
  - 8世界動的UIテーマ（エリア・コンテンツ切替で自動追従・**設定画面にUIテーマ固定オプションを設けない**）。
  - 詳細な図鑑（10カテゴリ：キャラ／敵・ボス／装備／セット効果／技／アビリティ／状態変化／シナジー／属性相性／冒険ガイド）。
  - 非タップ操作4種：左右スワイプによるサブタブ切替、300ms長押しプレビュー、強化/覚醒ボタン長押し連打、ドラッグ可能極細スクロールバー。

---

## 3. 技術・描画・セキュリティ必須規約（1件も違反不可）
1. **SafeArea ＆ iOS PWA 5重防御**:
   - `apple-mobile-web-app-status-bar-style="black"`、`#app-shell` 3行グリッド、`@media (display-mode: standalone), (display-mode: fullscreen)` を基本規則より後に記述、`#safe-probe` は `.safe-probe` クラス使用（インラインスタイル禁止）。
   - 全要素 `user-select: none; touch-action: manipulation`、入力欄（`.text-input-box`/`.text-area-box`）のみ `font-size: 16px; user-select: text` 例外許可、`gesture*`/`dblclick`/`selectstart`/`contextmenu` 遮断、440ms・40px以内の2回目 `touchstart` 遮断＋`touchend` `click()` 補償、`focusout` 後 `window.scrollTo(0, 0)`。
2. **厳格50/50画面分離**: `#top-zone` は `pointer-events: none` 完全閲覧専用。全操作は `#bottom-zone` 内で完結。
3. **1:1正方形ピクセル描画 ＆ 非発熱制御**:
   - `renderer.js` が `#stage-frame` の実アスペクト比から `384 × stageH` を動的算出し縦伸びゼロ描画。`imageSmoothingEnabled = false`、`shadowBlur`・ランタイム `filter`・`getImageData()` 全面禁止。
   - 非戦闘メニュー画面は 20fps 省電力ループ、`document.hidden` で完全停止。
4. **厳格CSP ＆ DOM安全性 ＆ セーブ保護**:
   - `unsafe-inline` / `unsafe-eval` 全面禁止。`innerHTML` / `outerHTML` / `style.cssText` / `setAttribute('style', ...)` 全面禁止（`js/ui/dom.js` の安全なDOM生成API＋`textContent` のみ）。
   - `file://` 起動互換のため全JSは `<script defer>`＋IIFE（`window.G` 名前空間）、JSON実行時 `fetch()` 不使用（`atlas_meta.js` へ事前ベイク）。
   - セーブデータはプロトタイプ汚染除去＋境界クランプ＋純JS FIPS 180-2 SHA-256 署名エンベロープ＋IndexedDB / `localStorage` 二重スロット保存。
5. **Service Worker 運用**: `http:`/`https:` のみ登録（`file://`/WKWebView除外）、`updateViaCache: 'none'`＋`reg.update()`＋1回限り `controllerchange` リロード、`install` 時 `cache: 'reload'`、HTML/CSS/JS/Manifestは **Network-First**、`PRECACHE_URLS` に `'./'` を含めない。
6. **音声**: Web Audio API 完全プロシージャル、`navigator.audioSession.type = 'ambient'`、音量 `0%` 時はノード生成ゼロの完全無音。

---

## 4. 禁止ルールチェックリスト（変更時は毎回自動検閲必須）
- **ゲーム内容禁止**: ゲーム内 `"Sloppers"` 表記、PvP、虫系、放置系コンテンツ、AI行動設定、デイリー／ウィークリー／マンスリー、戦闘スキップ、同時攻撃、実績、戦績、被弾／死亡ドット絵、ピコン演出、レアリティ昇格、手動ステ振り、UIテーマ固定設定。
- **演出・UI禁止**: バイブレーション（`navigator.vibrate`）、画面揺れ、画面全体フラッシュ、タイトル画面、「詳細を閉じる」ボタン（再タップで開閉）、未実装「準備中」表記、同一画面内の同一目的ボタン重複、`text-overflow: ellipsis` や文字途中切り捨て、スクロール後タップによる最上部リセット、行増えによるUIズレ、AI-slop（紫藍グラデ・`backdrop-filter`・絵文字アイコン流用）、保護標章（淡色地/透過背景上の赤十字・赤新月・赤水晶）。
- **メタ発言禁止（表示文言内）**: `完全オフライン` / `上画面` / `下画面` / `制限なし` / `AI作成` / `PWA` / `Canvas` / `60fps` / `セーフエリア` / `自動保存` / `ローカル` / `ブラウザ` / `アプリ` / `準備中` / `ピコン` / `実績` / `戦績` / `詳細を閉じる`。

---

## 5. フォント・素材再ビルド手順（新漢字や新素材を追加した場合）
ゲーム内文字列へ新しい漢字を追加した場合は、必ず以下を実行して `pxforge_ui.ttf` の不足文字を **0件** に保つこと：
1. `C:\Users\ABC\AppData\Local\Temp\newapp1\pxforge\sloppers_build\batch4_font_kanji12_ext.mjs` に12×12ドット字形（列0..10・行0..10内、右端列11は空）を追記。
2. `pxforge` ディレクトリで以下を順次実行：
   - `node px.mjs build sloppers_build\batch4_ui_font.mjs -o sloppers_build\out_b4`
   - `node px.mjs audit sloppers_build\out_b4`（`passed: true`, `semiAlphaPx: 0` 必須）
   - `node sloppers_build\build_ttf.mjs sloppers_build\out_b4\font_bitmaps.json ..\sloppers\assets\pxforge_ui.ttf`
   - `Copy-Item sloppers_build\out_b4\atlas_font.png ..\sloppers\assets\atlas_font.png -Force`
   - `node sloppers_build\bake_meta.mjs`
3. `sw.js` の `CACHE_NAME` を更新し、`PRECACHE_URLS` に新規ファイル漏れがないか確認。
