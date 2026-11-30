# VRChat Avatar Dashboard

アップロード済みのVRChatアバターを、検索・タグ・メモ・グラフで整理するChrome拡張機能です。

**VRChat社とは関係のない非公式ツールで、公式の承認・公認は受けていません。** 自分のブラウザでログイン中のVRChatアカウントを使います。パスワードや認証トークンの入力は不要です。

![ダッシュボードの画面例。架空のデモデータを使用](docs/images/dashboard-dark.png)

## できること

- アップロード済み総数、公開状態、PC・Android/Quest・iOS対応の確認
- 名前・説明・ID・タグ・メモ・お気に入りによる検索と絞り込み
- ローカルのカスタムタグ、個人メモ、一括編集、自動タグ付け、Undo
- キーワード別集計と作成日による推移グラフ、PNG保存・画像コピー
- 現在のアバターの確認、アップロード済みアバターへの着替え
- CSV出力、JSONバックアップ・復元、復元前データへのロールバック
- ポップアップを閉じても続くバックグラウンド取得、一時停止・再開
- 日本語・English、ライト・ダーク・システムテーマ

メモ・タグはこの拡張機能内だけの情報です。VRChat上の説明や公開状態は変更しません。「着替える」はVRChatアカウントの選択アバターを変更します。

### 着替え操作

着替えはボタンを押したときだけ実行します。一覧への登録に加え、実行前にAPI上の作者IDと現在のアカウントを確認し、自分のアップロード済みアバターだけを選択します。実行中の重複操作を止め、着替え要求の間隔は20秒以上空けます。待機時刻はブラウザ再起動やローカルデータ削除後も保持します。

着替え要求は1回だけ送り、転送先への自動追従、失敗後の別経路での再送、自動リトライは行いません。成功後は現在のアバターを読み直します。通信結果や反映を確認できなかった場合は、その旨を表示します。再操作する前に「現在状態を確認」または公式サイトで確認してください。読み取り処理には従来の待機・再試行があります。

## 導入

Chrome 120以降を対象としています。実行時の外部ライブラリやビルド作業は不要です。

1. 配布ZIPをダウンロードして、保存しておくフォルダーへ展開します。ソースを取得した場合も同じです。
2. Chromeで `chrome://extensions` を開き、右上の「デベロッパーモード」を有効にします。
3. 「パッケージ化されていない拡張機能を読み込む」を選び、**manifest.jsonがあるフォルダー**を指定します。
4. 拡張機能メニューからピン留めします。
5. 同じChromeプロファイルで [vrchat.com](https://vrchat.com/home) にログインします。
6. 拡張機能の「最新をカウント」、またはダッシュボードの「最新を取得」を押します。

GitHubのソースZIPから導入する場合、配下にもう一段フォルダーがあることに注意してください。ブラウザのログイン情報やCookieをコピーする必要はありません。

## 更新

手動導入版は自動更新されません。先に「JSON保存」でバックアップを作り、**同じフォルダー**の拡張機能ファイルを新しいものに入れ替えてから、`chrome://extensions` の更新ボタンを押してください。ダッシュボードのタブも再読み込みします。拡張機能を削除するとローカルのメモなどが消えるため、通常の更新では削除しないでください。

## 保存・復元

- メモは入力時に対象アバターのIDと一緒に保存を開始します。保存に失敗すると警告と「保存を再試行」が表示されます。
- 容量超過などで保存できない場合も、「JSON保存」は画面内の未保存データを含めて出力します。
- JSON復元は対応バージョン（1・2・3）と各レコードを検証してから実行します。ファイル上限は10MiBです。含まれる項目を置き換え、含まれない項目は保持します。
- 復元前のデータを1世代ローカルに保存します。「復元前のデータに戻す」で戻せます。スナップショット用の空き容量がない場合は復元を中止します。
- ローカル保存の既定上限は10MiBで、取得中データと復元前データも含みます。下部に使用量を表示します。
- JSON・CSVには非公開アバター情報や個人メモも含まれます。公開リポジトリやIssueにそのまま添付しないでください。
- CSVは表計算ソフトでの閲覧用です。数式として扱われる可能性があるセルの先頭にタブを付けるため、再取り込み時には元データと完全一致しない場合があります。完全なバックアップにはJSONを使ってください。

## API取得と権限

取得はユーザーの操作で開始します。成功したキャッシュを、新しい取得が完了するまで保持します。各ページの進捗を保存するため、サービスワーカーの終了やブラウザの再起動後にも続行できます。APIエラー時は回数を制限して待機・再試行し、HTTP 429の `Retry-After` を尊重します。ログイン切れや形式変更では停止し、理由を表示します。

お気に入り情報の権限エラーでは、同じアカウントの既存データを保持して警告します。取得途中にログイン先のアカウントが変わった場合は結果を確定しません。別アカウントに切り替えたときは新しく「最新を取得」を実行してください。

| 権限 | 用途 |
| --- | --- |
| `storage` | アバター一覧、設定、メモ、取得進捗の保存 |
| `scripting` | 背景通信で認証できない環境で、ログイン済みVRChatタブからAPIを呼ぶ |
| `alarms` | 開始済み取得の継続と、待機後の再開。新規取得の定期実行はしません |
| `declarativeNetRequestWithHostAccess` | この拡張自身のAPI通信だけに識別用User-Agentを設定 |
| `https://vrchat.com/*` | 公式サイト側のAPI互換URLと転送への対応 |
| `https://api.vrchat.cloud/*` | ログイン済みセッションによるVRChat APIアクセス |

APIはログイン済みWebサイトと同じ `https://vrchat.com/api/1/` に接続し、既存のブラウザセッションを使います。`api.vrchat.cloud` へ転送される場合も通信先を許可しています。Webサイトで使うCookieを別ドメインへコピーする処理はありません。

バックグラウンドの読み取り通信が401になる環境では、ログイン済みVRChatサイトのタブからAPIを呼ぶ経路に自動で切り替えます。その場合はVRChatサイトのタブを開いたまま取得してください。タブが閉じられた場合は停止し、サイトを開いてから「再開」で続行できます。

User-Agentのアプリ識別子は `VRChatAvatarDashboard/バージョン https://github.com/honomin3` です。背景通信は拡張ID、サイト経由の通信は拡張が付けたリクエスト識別子で限定します。サイト経由ではブラウザのUser-Agentにアプリ識別子を追加します。スクリプト実行はログイン済みVRChatタブで必要なAPIを呼ぶときに行います。Cookieの値を読み取ったり保存したりしません。

拡張からの一覧取得・着替えの両方で、識別用User-Agentが実際に送信されることをローカルHTTPSサーバーと隔離Chromeで検証しています。詳細は [検証記録](docs/TESTING.md) を参照してください。既存セッションの利用方法とUser-Agentへの追記形式について、個別の公式承認は確認できていません。操作範囲や通信量を制限していますが、規約適合やアカウント処分がないことを保証するものではありません。

開発者へのデータ送信、アクセス解析、広告はありません。画像表示時にはAPIやバックアップに記載されたHTTPS画像URLへ通信します。詳細は [プライバシー方針](PRIVACY.md) と拡張機能内のプライバシーページを参照してください。

## 困ったとき

| 状況 | 対応 |
| --- | --- |
| 未ログイン・401 | 同じChromeプロファイルのvrchat.comでログインし直し、取得を再開 |
| サイトではログイン済みなのに401 | VRChatサイトのタブを開いたまま取得。更新後は拡張機能とサイトのタブを再読み込み |
| アクセス制限・429 | 表示された待機時刻まで待つ。連打しても制限は解除されません |
| CSPによる接続ブロック | 新版のファイルへ上書きして `chrome://extensions` の更新ボタンを押し、開いているダッシュボードも再読み込み |
| 取得が止まった | 「再開」。回復しない場合は「最新を取得」で新規取得 |
| 保存エラー | 「保存を再試行」。閉じる前にJSONへ退避し、保存容量を確認 |
| サムネイルが表示されない | CDN側の認証・URL変更・削除などが考えられます。最新を取得し直す |
| 着替えの結果が不明 | 連打せず「現在状態を確認」か公式サイトで確認。クライアントへの反映はクライアント側の挙動にも依存します |
| 着替えの待機中 | 表示された残り時間を待つ。着替え要求の間隔は20秒以上です |

VRChatのAPIは公開仕様が保証されておらず、予告なく変わる場合があります。[VRChat Creator Guidelines](https://hello.vrchat.com/creator-guidelines#api-usage-bots) に従って利用してください。この拡張についてVRChat公式サポートへ問い合わせるのは避け、配布元のIssueを利用してください。

## 開発・検証・配布ZIP

Node.js 22以降を使用します。ユニットテスト・構文チェック・ZIP生成に追加パッケージは不要です。

```sh
npm ci --ignore-scripts
npm test
npm run check
npm run package
```

`dist/vrchat-avatar-dashboard-1.0.0.zip` と `dist/SHA256SUMS.txt` が生成されます。ZIPは実行ファイルと利用者向け文書の許可リストから生成し、テストプロファイルやバックアップを含めません。開発用スクリーンショットはソース内の `docs/images/` にあります。

ブラウザの回帰テストは隔離したブラウザと架空データを使います。実際のアカウントやVRChat APIへは通信しません。

```sh
npm install --no-save playwright
npx playwright install chromium
npm run test:browser
```

新しいChrome/ChromiumのDevTools拡張読み込みに対応した環境では `npm run test:extension` で、隔離プロファイルへ実際に拡張を読み込む確認もできます。このテストも通信の応答だけを架空データに置き換え、実アカウントやVRChat APIは使いません。

`npm run test:wire` はローカルHTTPSサーバーで最終的なUser-Agentを受信し、拡張通信だけに識別子が付くことと、着替え要求が1回だけ送られることを確認します。名前解決と一時証明書の指定は隔離Chromeに限定し、VRChatには接続しません。

既存のブラウザを使う場合は `BROWSER_EXECUTABLE`、既存のPlaywrightモジュールを使う場合は `PLAYWRIGHT_MODULE` を指定できます。アイコンの再生成は `node scripts/generate-icons.cjs` です。

GitHubで公開する際は、`manifest.json` がリポジトリのルートに来るようにこのフォルダーの内容を登録してください。Releasesに配布ZIPとSHA256SUMSを添付できます。GitHub Actionsでテスト・検証・ZIP生成を実行し、実行結果のSummaryにチェックサムを表示します。ZIPをActionsのアーティファクトとして保存するには、手動のRun workflowで `upload_artifact` を有効にします。アカウントのアーティファクト容量が上限に達している場合も、自動検証は実行できます。一般向けの導入と自動更新にはChromeウェブストアでの配布も検討してください。

## English

An unofficial Chrome extension to organize your uploaded VRChat avatars with search, local tags and notes, bulk editing, charts and backups. Chrome 120+ is targeted. Extract the release ZIP, open `chrome://extensions`, enable Developer mode and use **Load unpacked** on the directory containing `manifest.json`. Log in at vrchat.com using the same browser profile, then fetch your avatars.

Fetching runs in a checkpointed background job and continues when the popup closes. Personal metadata stays local. Avatar switching changes your VRChat account's selected avatar after checking live ownership and the current account. Overlapping changes are blocked and requests are spaced at least 20 seconds apart. Each change sends one PUT without redirect following, fallback after a failed write or automatic retry. Readback confirms the selected avatar; uncertain outcomes are shown without repeating the write. JSON/CSV exports may contain private information. Manual installations do not auto-update; export a JSON backup before replacing files in the same folder and reloading the extension.

This project has no VRChat endorsement. Specific approval for reusing the website session and appending identification to the browser User-Agent has not been confirmed; safeguards do not guarantee policy compliance or freedom from account moderation.

## ライセンス・連絡先

[MIT License](LICENSE) / Copyright © 2026 [honomin3](https://github.com/honomin3)

画面例は架空のデモデータと、このプロジェクトで作成した図形画像です。VRChatの公式ロゴや第三者のアバター画像は同梱していません。
