# 開発・検証・配布ZIP

日本語 | [English](DEVELOPMENT.en.md) | [READMEに戻る](../README.md)

この文書は、ソースの変更、テスト、配布ZIPの作成を行う方向けの手順です。拡張機能の導入・利用だけであれば、[README](../README.md)を参照してください。

## 基本の確認とZIP生成

Node.js 22以降を使用します。ユニットテスト・構文チェック・ZIP生成に追加パッケージは不要です。

```sh
npm ci --ignore-scripts
npm test
npm run check
npm run package
```

`dist/vrchat-avatar-dashboard-<version>.zip` と `dist/SHA256SUMS.txt` が生成されます。ZIPのファイル名にはマニフェストのバージョンを使います。ZIPは実行ファイルと利用者向け文書の許可リストから生成し、テストプロファイルやバックアップを含めません。開発用スクリーンショットはソース内の `docs/images/` にあります。

## ブラウザでの検証

ブラウザの回帰テストは隔離したブラウザと架空データを使います。実際のアカウントやVRChat APIへは通信しません。

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

新しいChrome/ChromiumのDevTools拡張読み込みに対応した環境では `npm run test:extension` で、隔離プロファイルへ実際に拡張を読み込む確認もできます。このテストも通信の応答だけを架空データに置き換え、実アカウントやVRChat APIは使いません。

`npm run test:wire` はローカルHTTPSサーバーで最終的なUser-Agentを受信し、拡張通信だけに識別子が付くことと、着替え要求が1回だけ送られることを確認します。名前解決と一時証明書の指定は隔離Chromeに限定し、VRChatには接続しません。

既存のブラウザを使う場合は `BROWSER_EXECUTABLE`、既存のPlaywrightモジュールを使う場合は `PLAYWRIGHT_MODULE` を指定できます。検証内容と結果は[検証記録](TESTING.md)を参照してください。アイコンの再生成は `node scripts/generate-icons.cjs` です。

## GitHubでの配布

GitHubで公開する際は、`manifest.json` がリポジトリのルートに来るようにこのフォルダーの内容を登録してください。Releasesに配布ZIPとSHA256SUMSを添付できます。

GitHub Actionsでテスト・検証・ZIP生成を実行し、実行結果のSummaryにチェックサムを表示します。ZIPをActionsのアーティファクトとして保存するには、手動のRun workflowで `upload_artifact` を有効にします。アカウントのアーティファクト容量が上限に達している場合も、自動検証は実行できます。

一般向けの導入と自動更新にはChromeウェブストアでの配布も検討してください。
