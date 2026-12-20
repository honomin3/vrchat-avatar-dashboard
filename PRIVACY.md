# プライバシー方針 / Privacy

更新日：2026年12月20日。対象：Version 1.1.0。

運用するブラウザ内ページは [privacy.html](privacy.html) です。拡張機能のポップアップとダッシュボードから開けます。

## ローカルで保存する情報

アバターのID・名前・説明・公開状態・対応プラットフォーム・Unityバージョン・作成更新日時・画像URL、お気に入り、現在のアバター、取得元ユーザーID、個人メモ、カスタムタグ、自動タグ付けルール、表示設定と検索条件を保存します。取得途中のデータと進捗、直前のJSON復元前スナップショットも保存します。

Chromeのローカル拡張ストレージを使います。Chrome Syncや開発者のサーバーには送信しません。取得途中データは取得完了時に削除し、復元前スナップショットは次回復元で置き換えます。

一覧やアバター詳細で確認したダウンロード容量は、一覧とプラットフォームにひも付けてローカルに保持します。確認時は現在のアカウントと作者IDを照合し、アップロード済みの版のファイルメタデータを取得します。

## 通信

ユーザーが開始した一覧取得・現在状態確認・着替え操作は、ログイン済みWebサイトと同じ `https://vrchat.com/api/1/` に通信します。`api.vrchat.cloud` への転送にも対応します。ログイン済みブラウザのセッションCookieはブラウザによって付与されます。拡張機能はパスワード・認証コード・Cookie値・認証トークンを要求、読み取り、保存しません。

背景の読み取り通信が401になる場合は、ログイン済みVRChatタブで必要なAPIを呼ぶスクリプトを実行します。ログイン中ユーザーの応答はIDと現在のアバターIDに絞って受け取ります。Cookieを別の場所にコピーする処理はありません。着替えはAPI上の作者IDと現在アカウントを確認し、自分のアップロード済みアバターに限って実行します。着替え要求は1回だけ送り、転送の追従、失敗後の別経路での再送、自動リトライは行いません。連打を防ぐための待機時刻だけを追加でローカル保存します。

画像表示はVRChatまたは取り込んだバックアップのHTTPS画像URLへ通信し、画像配信先はIPアドレスなど通常のアクセス情報を受け取ります。認証情報を含む画像URLは取り込めません。

開発者へのデータ送信、解析、広告、外部実行スクリプトはありません。ユーザーが開いた外部リンクにはリンク先の方針が適用されます。

## エクスポートと削除

JSONとCSVには非公開アバターや個人メモが含まれることがあります。共有前に内容を確認してください。PNGには集計グラフが含まれます。

ダッシュボード下部のローカルデータ削除操作で、設定・一覧・個人メタデータ・進捗・復元前データを削除できます。アクセス制限を守るためAPIと着替えの待機期限だけは保持します。アンインストールでも拡張ストレージは削除されます。端末に書き出したファイルは別途削除してください。

## 権限

`storage` はローカル保存、`alarms` は開始済み取得の継続・再開に使います。`scripting` はログイン済みVRChatタブからのAPI呼び出しに使います。`declarativeNetRequestWithHostAccess` は拡張IDまたはリクエスト識別子で限定したVRChat API通信にアプリ識別用User-Agentを設定します。`https://vrchat.com/*` と `https://api.vrchat.cloud/*` はAPI互換URLと正規APIホストにアクセスするための権限です。新規取得はユーザーの操作で開始します。

## English

This unofficial extension stores avatar metadata, account/current-avatar IDs, favorites, local notes/tags/rules, settings, fetch checkpoints and one pre-restore snapshot in Chrome's local extension storage. It has no analytics, advertising or developer-operated data server, and does not use Chrome Sync.

User-started operations communicate with `https://vrchat.com/api/1/` using the website's existing browser session. API redirects to api.vrchat.cloud are also permitted. The extension never asks for, reads or saves passwords, authentication codes, cookie values or tokens. Image rendering requests HTTPS URLs supplied by VRChat or an imported backup; hosts receive ordinary network information such as your IP address. Avatar switching changes the logged-in account's selected avatar after checking live ownership and the current account. A change sends one PUT without redirect following, transport fallback after a failed write or automatic retry. Only a cooldown timestamp is stored for this action.

When background reads return 401, the extension uses the scripting permission to call necessary APIs from an existing logged-in VRChat tab. The user endpoint returns only the ID and current avatar ID to the extension. These requests are specifically marked so the application identifier can be appended to their User-Agent.

When you check an avatar's download size, the extension verifies the current account and avatar owner, then reads file metadata for the uploaded version. It caches the sizes locally for the current avatar list.

Exports can contain private avatar information and personal notes. Local-data deletion removes saved content, checkpoints and snapshots, retaining only the API and avatar-change cooldown timestamps. Uninstalling clears extension storage. Exported files remain on your device until you delete them.

連絡先 / Contact: [honomin3 on GitHub](https://github.com/honomin3)
