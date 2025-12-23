# 本番環境への移行ガイド

このドキュメントでは、櫻井鉄工所のコーポレートサイトを本番環境にデプロイする手順を説明します。

## クイックスタート

1. **ビルドの実行**
   ```bash
   npm install
   npm run build
   ```

2. **サーバーへのアップロード**
   - `dist`フォルダの中身をすべてサーバーのルートディレクトリにアップロード
   - `.htaccess.example`を`.htaccess`としてコピーしてアップロード（Apacheの場合）

3. **動作確認**
   - サイトが正常に表示されるか確認
   - お問い合わせフォームが動作するか確認

詳細は以下のセクションを参照してください。

## 前提条件

- Node.js（v18以上推奨）
- PHP（7.4以上、`mb_send_mail`関数が有効）
- Webサーバー（Apache または Nginx）
- メール送信機能が利用可能なサーバー環境

## デプロイ手順

### 1. プロジェクトのビルド

```bash
# 依存関係のインストール
npm install

# 本番用ビルドの実行
npm run build
```

ビルドが完了すると、`dist` フォルダに最適化されたファイルが生成されます。

### 2. サーバーへのファイルアップロード

**重要**: Viteは`public`フォルダ内のファイルを自動的に`dist`フォルダにコピーします。ビルド後、以下の構造になります：

```
dist/
├── index.html
├── assets/                  # ビルドされたJS/CSSファイル
├── api/
│   └── contact.php          # public/api/contact.php がコピーされる
├── logo.png                 # public/ 内の画像ファイル
└── ...                      # その他のpublic/内のファイル
```

サーバーのルートディレクトリ（例：/public_html/）に以下をアップロードします：

```
サーバーのルートディレクトリ
├── dist/ の中身をすべて        # distフォルダの中身を直接アップロード
│   ├── index.html
│   ├── assets/
│   ├── api/
│   │   └── contact.php
│   └── ...
└── .htaccess                # .htaccess.exampleを参考に作成
```

**注意**: `dist`フォルダ自体ではなく、`dist`フォルダの中身をアップロードしてください。

### 3. サーバー設定

#### Apache の場合

`.htaccess` ファイルを作成して、SPA（Single Page Application）のルーティングを設定します：

```apache
<IfModule mod_rewrite.c>
  RewriteEngine On
  RewriteBase /
  
  # 既存のファイルやディレクトリへのアクセスはそのまま
  RewriteCond %{REQUEST_FILENAME} !-f
  RewriteCond %{REQUEST_FILENAME} !-d
  
  # APIエンドポイントは除外
  RewriteCond %{REQUEST_URI} !^/api/
  
  # その他はすべてindex.htmlにリダイレクト
  RewriteRule ^ index.html [L]
</IfModule>

# PHPファイルの実行を許可
<FilesMatch "\.php$">
  SetHandler application/x-httpd-php
</FilesMatch>
```

#### Nginx の場合

`nginx.conf` に以下の設定を追加：

```nginx
server {
    listen 80;
    server_name your-domain.com;
    root /path/to/your/root;  # distの中身をアップロードしたディレクトリ
    index index.html;

    # PHPファイルの実行
    location ~ \.php$ {
        fastcgi_pass unix:/var/run/php/php7.4-fpm.sock;  # PHPバージョンに応じて変更
        fastcgi_index index.php;
        fastcgi_param SCRIPT_FILENAME $document_root$fastcgi_script_name;
        include fastcgi_params;
    }

    # 静的ファイル
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

### 4. PHP設定の確認

`dist/api/contact.php`（ビルド後は`dist`内にコピーされます）が正しく動作するように、以下を確認してください：

- PHPの `mb_send_mail` 関数が有効になっていること
- メール送信機能がサーバーで利用可能であること
- `contact.php` 内のメールアドレス設定が正しいこと（`public/api/contact.php`の20-21行目を確認）

**メールアドレスの確認箇所**:
```php
$to      = 'tetsumasakurai@sakurai-tekko.tech';  // 受信先
$from    = 'no-reply@sakurai-tekko.tech';        // 送信元（SPF/DMARC設定済みドメイン）
```

### 5. 環境変数の設定（オプション）

もし環境変数（`GEMINI_API_KEY`など）を使用している場合、サーバー環境に応じて設定してください。

**注意**: Viteのビルド時には環境変数がバンドルに含まれるため、本番環境では `.env` ファイルは不要です。開発時にのみ使用します。

### 6. パーミッションの設定

サーバー上で適切なパーミッションを設定：

```bash
# ファイルのパーミッション
chmod 644 dist/**/*.html
chmod 644 dist/**/*.js
chmod 644 dist/**/*.css

# PHPファイルのパーミッション
chmod 644 public/api/contact.php
```

### 7. 動作確認

以下の項目を確認してください：

- [ ] トップページが正しく表示される
- [ ] 各ページへの遷移が正常に動作する
- [ ] お問い合わせフォームが送信できる
- [ ] メールが正しく送信される
- [ ] 画像やアセットが正しく読み込まれる
- [ ] モバイル表示が正常に動作する

## トラブルシューティング

### 真っ白な画面が表示される場合

**最も一般的な原因と解決方法：**

1. **JavaScriptファイルが読み込まれていない**
   - ブラウザの開発者ツール（F12）を開き、Consoleタブでエラーを確認
   - Networkタブで、JSファイルが404エラーになっていないか確認
   - `dist/assets/` フォルダ内のJSファイルが正しくアップロードされているか確認

2. **HTMLの構造が正しくない**
   - `index.html` の `</head>` タグが正しく閉じられているか確認
   - ビルド後の `dist/index.html` を確認し、`<script>` タグが正しく生成されているか確認

3. **パスの問題**
   - サブディレクトリにデプロイしている場合、`vite.config.ts` の `base` 設定を変更する必要があります
   - 例：`/subdirectory/` にデプロイする場合、`base: '/subdirectory/'` に設定

4. **ビルドが正しく実行されていない**
   ```bash
   # 古いビルドを削除
   rm -rf dist
   # 再ビルド
   npm run build
   ```

5. **ブラウザのキャッシュ**
   - ハードリロード（Ctrl+Shift+R または Cmd+Shift+R）を実行
   - ブラウザのキャッシュをクリア

### お問い合わせフォームが動作しない場合

1. PHPのエラーログを確認
2. `contact.php` のパスが正しいか確認（`/api/contact.php`）
3. メール送信機能がサーバーで有効か確認
4. `mb_send_mail` 関数が有効か確認

### ページ遷移が404エラーになる場合

- `.htaccess`（Apache）または `nginx.conf`（Nginx）の設定を確認
- SPAのルーティング設定が正しく適用されているか確認

### 画像が表示されない場合

- `public` フォルダ内の画像ファイルが正しくアップロードされているか確認
- パスが正しいか確認（`/` で始まる絶対パスを使用）

### デバッグ方法

1. **ブラウザの開発者ツールを開く（F12）**
   - Consoleタブ：JavaScriptエラーを確認
   - Networkタブ：読み込まれていないファイルを確認
   - Elementsタブ：HTMLの構造を確認

2. **サーバーのエラーログを確認**
   - Apache: `/var/log/apache2/error.log` または `/var/log/httpd/error_log`
   - Nginx: `/var/log/nginx/error.log`

3. **ビルド後のファイルを確認**
   ```bash
   # distフォルダの構造を確認
   ls -la dist/
   ls -la dist/assets/
   ```

## 継続的なデプロイ

更新をデプロイする際は、以下の手順を繰り返します：

1. ローカルで変更をコミット
2. `npm run build` でビルド
3. `dist` フォルダの内容をサーバーにアップロード
4. 動作確認

## セキュリティチェックリスト

- [ ] `.env` ファイルがサーバーにアップロードされていない
- [ ] `node_modules` がサーバーにアップロードされていない
- [ ] ソースコード（`.tsx`, `.ts`）がサーバーにアップロードされていない
- [ ] PHPファイルのパーミッションが適切に設定されている
- [ ] お問い合わせフォームに適切なバリデーションが実装されている

## サポート

問題が発生した場合は、サーバーのエラーログを確認し、必要に応じてホスティングプロバイダーに問い合わせてください。








