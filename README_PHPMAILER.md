# PHPMailer インストール手順

XServerでメール送信を確実に行うため、PHPMailerを使用したSMTP送信に切り替えます。

## インストール方法

### 方法1: Composerを使用（推奨）

XServerでComposerが使用可能な場合：

```bash
cd public/api
composer require phpmailer/phpmailer
```

### 方法2: 手動ダウンロード（XServerで推奨）

1. PHPMailerをダウンロード
   - 最新版: https://github.com/PHPMailer/PHPMailer/releases
   - または: https://github.com/PHPMailer/PHPMailer/archive/master.zip

2. 解凍して配置
   ```
   public/api/phpmailer/
     ├── src/
     │   ├── Exception.php
     │   ├── PHPMailer.php
     │   └── SMTP.php
     └── language/
   ```

3. ファイルのアップロード
   - ダウンロードしたPHPMailerを `public/api/phpmailer/` にアップロード

## XServerのSMTP設定確認

1. XServerサーバーパネルにログイン
2. 「サーバー」→「サーバー情報」を確認
3. 以下の情報を確認：
   - **ホスト名**: `sv16572.xserver.jp` など（サーバーによって異なります）
   - **メールアカウントのパスワード**

## 設定ファイルの編集

`contact_phpmailer.php` を編集して、以下の情報を設定してください：

```php
$smtp_host = 'sv16572.xserver.jp';  // ← XServerのホスト名
$smtp_port = 465;  // SSL/TLS: 465, STARTTLS: 587
$smtp_secure = 'ssl';  // SSL/TLS: 'ssl', STARTTLS: 'tls'
$smtp_username = 'tetsumasakurai@sakurai-tekko.tech';
$smtp_password = 'YOUR_MAIL_PASSWORD';  // ← メールアカウントのパスワード
```

## 使用方法

1. `contact.php` を `contact.php.backup` にリネーム（バックアップ）
2. `contact_phpmailer.php` を `contact.php` にリネーム
3. 設定情報を編集
4. テスト送信を実行

## トラブルシューティング

### エラー: PHPMailerが見つかりません

- PHPMailerが正しく配置されているか確認
- `public/api/phpmailer/src/PHPMailer.php` が存在するか確認

### エラー: SMTP接続に失敗しました

- SMTPサーバー名（ホスト名）が正しいか確認
- ポート番号（465 または 587）が正しいか確認
- メールアカウントのパスワードが正しいか確認
- XServerの国外アクセス制限を確認（必要に応じて解除）

### メールが届かない

- スパムフォルダを確認
- カスタムログ（contact_log.txt）でエラーを確認
- SMTPデバッグを有効化（`$mail->SMTPDebug = 2;`）して詳細を確認

## セキュリティ注意

- メールパスワードは絶対に公開リポジトリにコミットしないでください
- `.gitignore` に `contact.php` を追加することを検討してください
- 本番環境では、環境変数や設定ファイルから読み込むことを推奨します




