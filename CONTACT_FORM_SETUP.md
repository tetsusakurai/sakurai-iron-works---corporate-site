# お問い合わせフォーム（添付・スパム対策）デプロイ手順

## 1. SMTP パスワード（必須）

過去のテスト用 PHP にパスワードが含まれていたため、**XServer でメールアカウントのパスワードを変更**してから本番設定を行ってください。

## 2. サーバー上のディレクトリ

```
（ドメイン直下）
├── private/
│   ├── config.php          ← config.sample.php をコピーして編集（Git に含めない）
│   ├── lib/                ← リポジトリからアップロード
│   └── data/               ← 書き込み可能（700 推奨）
└── public_html/
    └── api/
        ├── contact.php
        └── phpmailer/
```

`contact.php` は `public_html/api/` に配置し、`private/` は **`public_html` の外**（ドメイン直下）に置きます。

## 3. config.php

1. `private/config.sample.php` を `private/config.php` にコピー
2. SMTP パスワード・`hmac_secret`（32文字以上のランダム文字列）を設定
3. 本番では `allowed_origins` から localhost を削除

## 4. php.ini（XServer サーバーパネル）

- `upload_max_filesize` ≥ 12M
- `post_max_size` ≥ 16M
- `memory_limit` ≥ 256M

## 5. フロントのビルド

```bash
npm run build
```

`dist/` を `public_html` にアップロードし、`public/api/contact.php` と `public/api/phpmailer/` も同期してください。`private/` は別途 FTP でアップロードします。

## 6. 本番から削除するファイル（旧環境）

- `api/test*.php`, `check_mail_setting.php`, `view_*.php`
- `api/contact_log.txt`, `contact.php.backup`

## 7. 動作確認

- [ ] 図面なしの通常送信
- [ ] PDF 等を添付した送信（受信メールに添付があること）
- [ ] 合計 10MB を超えるとエラー表示
- [ ] テスト用 PHP の URL が 404 になること