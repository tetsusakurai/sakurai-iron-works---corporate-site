# 黒染め受注機能（申込・管理）

## 概要

| 用途 | URL |
|------|-----|
| サービス紹介 | `/{slug}` 例 `/kurozome` |
| 申込 | `/{slug}/order` |
| 管理画面 | `/admin`（noindex） |
| 公開API | `/api/orders/*` |
| 管理API | `/api/admin/*`（要ログイン・CSRF） |

数値・紹介文の多くは **MySQL の `services` テーブル** と **`app_settings`** にあります。管理画面で変更すると公開ページにも反映されます（紹介の長文は `intro_html`）。

---

## private の安全な配置（必読）

**推奨（本命）**: エックスサーバーで `public_html`（またはサイトルート）の**外**に `private/` を置き、`private/config.php` と `private/data/uploads/` をそこに置く。PHP API は `dirname` から `private` を参照するため、パスが変わる場合はサーバー側のシンボリックリンクまたは `config.php` の配置を調整してください。

**public_html と同階層に置けない場合**: `private/` をドキュメントルート配下に置く場合でも、**`private/.htaccess` で全拒否**しています。アップロード後に以下を必ず確認してください。

1. ブラウザで `https://あなたのドメイン/private/config.php` にアクセス → **403/404 で本文が返らない**
2. `https://あなたのドメイン/private/data/uploads/` → **同様に拒否**

添付ファイルは推測困難なファイル名で `private/data/uploads/orders/{id}/` に保存し、**`/api/admin/file.php`（要ログイン）以外からは配信しません**。

### server/.env と秘密情報のローテーション

`server/.env` は Git の**現在の追跡からは外しました**が、**過去のコミット履歴に残っている可能性**があります。履歴の書き換えだけでは不十分です。当該ファイルに DB パスワード・API キー等が含まれていた場合は、**必ず値をローテーション（再発行・パスワード変更）**してください。中身をチャットや README に書かないでください。

---

## 櫻井さん向け：エックスサーバー本番セットアップ（画面操作）

### 1. MySQL データベース作成

1. エックスサーバーのサーバーパネルにログイン
2. **MySQL設定** を開く
3. **MySQL追加** でデータベースを作成（DB名・ユーザー・パスワードをメモ）
4. 同一画面または **phpMyAdmin** を開く
5. 作成した DB を選択 → **インポート** → `private/sql/schema.sql` を実行
6. 既に旧版を入れている場合は追加で `private/sql/migrate_service_intro.sql` を実行

### 2. private/config.php の用意

1. ローカルで `private/config.sample.php` を `private/config.php` にコピー
2. **SMTP**（お問い合わせと同様）、**db** 配列、**admin.password_hash** を設定
3. **管理者パスワードハッシュ**（平文は保存しない）:

```bash
php private/scripts/gen_password_hash.php 'ここに強力なパスワード'
```

表示された1行を `admin.password_hash` に貼り付け。**`gen_password_hash.php` は本番サーバーに置かない／使い終わったら削除**してください。

4. `allowed_origins` に `https://sakurai-tekko.jp` と `https://www.sakurai-tekko.jp` があることを確認

### 3. ファイルアップロード（FTP / ファイルマネージャ）

1. ローカルで `npm install` → `npm run build`
2. **`dist/` の中身**をサイトルート（例: `public_html/`）へアップロード
3. **`private/` フォルダ一式**を、上記「private の安全な配置」に従って配置
4. `.htaccess.example` を参考にサイトルートの `.htaccess` を配置（`public/.htaccess` の内容をマージ可）
5. サイトルートに `admin.html` と `api/` が存在することを確認

### 4. 動作確認

- `https://sakurai-tekko.jp/kurozome` が開く
- `https://sakurai-tekko.jp/admin` でログイン
- テスト申込（下記）

### 5. メール（SPF / DKIM）

送信元は `app_settings` の `order_from_email`（初期: `no-reply@sakurai-tekko.jp`）です。エックスサーバーで当該ドメインの **SPF** を設定し、可能なら **DKIM** も有効にしてください。未設定だと迷惑フォルダ入りや到達失敗の原因になります。サーバーパネルの「ドメイン」→「DNS設定」「メール」関連の案内に従ってください。

---

## 加工サービスの追加・ダミー確認手順

### 新規サービスをマスタだけで公開する

1. **DB に行を追加**（phpMyAdmin または SQL）。例は `private/sql/seed_test_service.sql`
2. 必須列: `code`（受付番号用・一意）、`slug`（URL）、`name`、`is_published=1`、寸法・料金・納期・上限
3. 任意: `nav_label`（ヘッダー日本語・例: オンライン受注）、`nav_en_label`（ヘッダー英表記）、`intro_html`（紹介本文・HTML可）
4. フロントのナビは **`GET /api/orders/published.php`** から自動反映（`constants.ts` の `PUBLIC_SERVICE_LINKS` は API 失敗時のフォールバックのみ）
5. ブラウザで `https://ドメイン/{slug}` と `/{slug}/order` を開く
6. 管理画面の一覧・絞り込み・CSV にサービス名が出ることを確認

### ダミー `test-machining` の確認と戻し

```sql
-- 追加（未実行なら seed ファイルをインポート）
-- 公開して確認
UPDATE services SET is_published = 1 WHERE slug = 'test-machining';
```

確認後:

```sql
UPDATE services SET is_published = 0 WHERE slug = 'test-machining';
```

黒染めの `intro_html` 更新は `services.slug='kurozome'` の `intro_html` を編集します。数値は管理画面のサービス設定で変更し、紹介ページの「対応条件」ブロックに自動反映されます。

---

## 希望納品日・受付上限のルール

| 項目 | 内容 |
|------|------|
| カウント単位 | **希望納品日**（`desired_delivery_date`）ごと、サービス別 |
| キャンセル | `status=cancelled` は**上限に含めない** |
| 確定納品日 | 管理画面で `confirmed_delivery_date` を変更しても、**既存申込の希望日ベースの上限カウントは変わりません**（申込時点の希望日で枠を消費）。カレンダー表示は確定日優先 |
| 最短希望日 | **持込・引取**: 申込受付日から `standard_lead_business_days` 営業日後以降 |
| | **宅配便**: 上記 + `shipping_inbound_business_days`（初期2）営業日 → 合計5営業日（3+2） |
| 締切 | `order_cutoff_time`（初期 15:00）以降は翌営業日受付扱い |

`shipping_inbound_business_days` は管理画面「設定」または `app_settings` で変更可能です。

---

## ローカル開発

```bash
npm install
npm run dev
```

PHP + MySQL がある場合:

```bash
php private/tests/verify_logic.php
```

全 PHP 構文チェック（PowerShell）:

```powershell
Get-ChildItem -Path public,private -Filter *.php -Recurse | ForEach-Object { php -l $_.FullName }
```

メール送信は `private/config.php` の SMTP が無いと失敗します。届かない場合は DB の `orders` 行と管理画面での表示で申込を確認してください。

---

## 環境変数・config 一覧

`private/config.php`（Git に含めない）:

- `smtp`, `mail`, `allowed_origins`, `hmac_secret`
- `db.host`, `db.database`, `db.username`, `db.password`
- `admin.password_hash`, `admin.session_name`
- `orders_upload.max_files`, `orders_upload.max_file_bytes`

`app_settings`（DB）:

- `order_cutoff_time`, `shipping_inbound_business_days`
- `order_notify_email`, `order_from_email`, `order_from_name`
- `status_change_email_enabled`

---

## スパム・セキュリティ

- 申込: ハニーポット（`fax_ext`）、IP・メールごとのレート制限（1時間あたり5件）
- 管理ログイン: IP あたり15分で10回まで
- 管理 API: PHP セッション + CSRF（`X-CSRF-Token`）

テスト申込の手順は本番と同じく `/kurozome/order` から。完了後、管理画面でステータスを `cancelled` にすれば上限カウントから除外されます。