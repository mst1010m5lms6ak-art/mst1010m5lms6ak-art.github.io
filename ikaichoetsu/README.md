# 異界超越

交錯する八つの異界を巡り、35名の仲間・10種＋4種の陣形・51種の装備（品質5段階・12セット）を組み合わせて挑む、買い切り・完全ソロ・完全フルオート戦術編成RPG。

## 起動方法
1. **ローカル直開き**: `index.html` を Web ブラウザで直接開く（クラシック `defer` スクリプト構成のため `file://` でも動作）。
2. **ローカル HTTP サーバ / PWA 検証**:
   ```powershell
   npx --yes serve -l 8080 .
   ```
   または Python / Node.js 静的サーバで `http://127.0.0.1:8080/index.html` を開く。
3. **iPhone Safari / PWA**: HTTPS 配信先を iPhone Safari で開き、「共有 → ホーム画面に追加」でホーム画面アイコン付きスタンドアロン起動。

## 本番配信時の推奨 HTTP レスポンスヘッダー（セキュリティ）
```http
Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data:; font-src 'self'; connect-src 'none'; media-src 'none'; object-src 'none'; base-uri 'none'; form-action 'none'; frame-ancestors 'none';
X-Content-Type-Options: nosniff
Referrer-Policy: no-referrer
Permissions-Policy: camera=(), microphone=(), geolocation=(), payment=(), usb=()
Strict-Transport-Security: max-age=31536000; includeSubDomains
```

## 将来の iOS アプリ化（Capacitor）
- `capacitor.config.json`（本番設定：`cleartext: false`, `allowNavigation: []`, `limitsNavigationsToAppBoundDomains: true`, `webContentsDebuggingEnabled: false`）を同梱。
- `ios-release/PrivacyInfo.xcprivacy` および `ios-release/Info.plist.example`（ATS 厳格維持）を Xcode プロジェクトの `App/App/` へ配置して提出。
