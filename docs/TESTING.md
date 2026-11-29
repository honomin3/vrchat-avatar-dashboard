# Verification — 1.0.0

確認日：2026年11月30日（日本時間）。Node.js 26.13.0、Windowsの隔離Chromeを使用。

## 実行した確認

| 確認 | 結果 |
| --- | --- |
| Node組み込みテストランナーによる31件のユニットテスト | 通過 |
| JavaScript構文、Manifest V3、ローカルスクリプト参照、アイコン寸法、公開文書 | 通過 |
| Chromeでメモ入力と同時に次のアバターへ移動 | 元のアバターへ正しく保存 |
| 保存容量エラー、未保存データのJSON出力、再試行 | 通過 |
| 不正JSON拒否、正常な復元、復元前データへのロールバック | 通過 |
| 日本語・English、ライト・ダーク表示 | 確認 |
| 架空データによるスクリーンショット生成 | 完了 |
| Chromeへの実際の拡張読み込み | 成功 |
| 拡張ID・VRChat APIのURLに限定したUser-Agentルール登録 | 確認 |
| 実ChromeのCSP下での正規APIホストへのfetchと、vrchat.comからの転送 | 通過 |
| vrchat.comだけにある架空のログインCookieを使った、接続ドメインの模擬認証 | 通過 |
| 背景通信を401にした実Chromeで、VRChatタブ経由へ切り替えて全件取得 | 通過 |
| 実拡張のポップアップを閉じた後のバックグラウンド取得完了 | 確認 |

APIのテストでは、認証エラー、429とRetry-After、500系エラー、不正な応答、ページ途中のサービスワーカー再生成、保存容量エラー後のオフセット維持、アカウント変更を含めています。

## 検証範囲

ブラウザテストと実拡張の取得テストは、実際のアカウントを使わず、通信の応答を架空データに置き換えています。CSPの回帰テストではブラウザのfetchを置き換えず、通信先への接続と転送をChrome自身に評価させ、応答だけをブラウザのネットワーク経路で差し替えます。認証の模擬サーバーは隔離ブラウザのCookie保存先をURL単位で確認します。実サーバーへのCookie送信、実際のVRChat API、ログイン済みCookie、CDNの認証画像、VRChatクライアントへの着替え反映は未確認です。User-Agentのルール登録を確認しており、実サーバーで受信したヘッダーの測定はしていません。

GitHub Actionsの設定は同梱していますが、GitHubへのpushやホストされたCI実行はこのローカル検証に含みません。

## 再実行

```sh
npm ci --ignore-scripts
npm test
npm run check
npm run package
```

Playwrightとブラウザを用意した環境では `npm run test:browser` を実行できます。DevTools経由の拡張読み込みに対応したChrome/Chromiumでは `npm run test:extension` も実行できます。各スクリプトは利用者の通常のChromeプロファイルを使用しません。
