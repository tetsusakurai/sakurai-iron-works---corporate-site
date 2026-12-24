# 黒染め受注機能（申込・管理）

## 概要

| 用途 | URL |
|------|-----|
| サービス紹介 | `/{slug}` 例 `/kurozome` |
| 申込 | `/{slug}/order` |
| 管理画面 | `/admin`（noindex） |
| 公開API | `/api/orders/*` |
| 管理API | `/api/admin/*`（要ログイン・CSRF） |
| 会員登録 | `/register` |
| ログイン | `/login` |
| マイページ | `/mypage`（登録情報編集・申込履歴） |
| パスワード再設定 | `/password-reset` |
| 会員API | `/api/members.php?action=...` |
| Stripe Webhook | `/api/orders/stripe_webhook.php` |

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

### 黒染めの概算見積（kg単価）

| 項目 | 内容 |
|------|------|
| 計算 | **1個の重量（kg）× 数量 × kg単価（税別）**。最低料金を下回る場合は最低料金を適用。サイズは料金に影響しません |
| DB | `services.price_per_kg_yen`（0 のとき概算は表示されない） |
| 上限 | `max_length_mm` / `max_width_mm` / `max_height_mm`、 `max_weight_kg`（申込・バリデーションに使用） |
| 初期値反映 | 新規インストールは `schema.sql`。既存DBは `private/sql/migrate_kurozome_quote.sql` を実行（黒染め: 850×850×1000mm・5kg・800円/kg） |
| 管理画面 | サービス一覧で「kg単価」「寸法・重量上限」「最低料金」を編集可能 |

---

## 希望納品日・受付上限のルール

| 項目 | 内容 |
|------|------|
| カウント単位 | **希望納品日**（`desired_delivery_date`）ごと、サービス別 |
| キャンセル | `status=cancelled` は**上限に含めない** |
| 確定納品日 | 管理画面で `confirmed_delivery_date` を変更しても、**既存申込の希望日ベースの上限カウントは変わりません**（申込時点の希望日で枠を消費）。カレンダー表示は確定日優先 |
| 最短希望日（標準） | **持込・引取**: 受付営業日から `standard_lead_business_days` 営業日後以降 |
| | **宅配便**: 上記 + `shipping_inbound_business_days`（初期4）営業日 → 合計9営業日（5+4） |
| 持込・短納期 | `pickup_rush_enabled=1` のとき、**その希望日の枠に空きがあれば**標準最短より前（受付営業日＝当日持込想定）も選択可。見積で `pickup_rush_surcharge_percent`（初期50%）割増を案内 |
| 締切 | `order_cutoff_time`（初期 15:00）以降は翌営業日受付扱い |

`shipping_inbound_business_days`・持込短納期は管理画面「設定」または `app_settings` で変更可能です。既存DBには `private/sql/migrate_pickup_rush.sql` を実行してください。

---

## ローカル開発

```bash
npm install
```

**手元に MySQL が無い／起動できない場合（簡単）**

`.env.development` で本番 API を参照します。`npm run dev` のみで画面・カレンダーまで確認できます（申込・会員登録・ログインは本番 DB に届くので注意）。会員の POST は本番側の `allowed_origins` に localhost が無くても、Vite プロキシが Origin を差し替えます。

```bash
npm run dev    # http://localhost:3000
```

**ローカル PHP + MySQL で全部動かす場合**

`.env.development` の `DEV_API_TARGET` を `http://127.0.0.1:8080` にし、ターミナルを2つ使います。

```bash
npm run dev:api   # 127.0.0.1:8080（XAMPP の MySQL を起動し schema.sql を投入）
npm run dev
```

`Unexpected token '<'` → Vite 再起動。`一時的に取得できません` → DB 未接続（上記の本番参照 or ローカル MySQL）。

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
- `member.session_name`
- `stripe.secret_key`, `stripe.webhook_secret`（任意 `stripe.success_url`, `stripe.cancel_url`）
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

---

## 会員・支払方法（2026-12-21 追加）

### マイグレーション適用（既存本番DB）

デプロイと同時（できれば先）に、phpMyAdmin で対象DBを選択して
`private/sql/migrate_members_payment_1221.sql` をインポートしてください。
`members` / `member_password_resets` テーブル作成と `orders` への列追加
（`member_id`, `payment_method`, `payment_status`, Stripe関連列）を行います。
存在確認付きのため再実行しても壊れません。新規構築時は `schema.sql` に反映済みです。

### 会員

- 登録項目: メール、パスワード（8文字以上、`password_hash` 保存）、会社名（任意）、担当者名、電話、住所（返送先）。
- ログイン中は申込フォームに連絡先が自動入力されます。ゲスト申込も可能です。
- パスワード再設定はメールトークン方式（1時間有効、ハッシュ保存、1回のみ）。
- マイページで登録情報編集と申込履歴（受付番号・ステータス・希望納品日・金額・支払状況）が見られます。
- 管理画面「会員」タブで会員一覧と「請求書払い可」フラグを設定できます。

### 支払方法

| 方法 | 流れ |
|------|------|
| 請求書払い | 登録＋管理画面で「請求書払い可」の会員のみ選択可。見積連絡なしで部品を受け取り、そのまま加工して作業後に金額確定・請求書発行。確定額＝請求額として管理画面に記録し、支払状況を「請求済み」→「支払済み」に更新 |
| クレジットカード | 申込→見積連絡で金額確定→管理画面で確定額（税込の請求総額）を入れ「決済リンクを作成・送信」→ Stripe Checkout リンクをメール→ Webhook で支払済みに更新→作業・発送 |
| 銀行振込（前払い） | 見積確定後、振込確認してから作業 |
| 持込時現金 | 工場持込の場合のみ。見積確定後に持込・現金払い |

支払状況（未払い／請求済み／支払済み）は管理画面の申込詳細で変更できます。

### Stripe 設定（未設定でも壊れません）

Stripe アカウント作成・本人確認は本人が行います。完了したら
`private/config.php` に以下を追加してください（値は Git に入れない）。

```php
'stripe' => [
    'secret_key' => '（Stripeのシークレットキー）',
    'webhook_secret' => '（Webhookの署名シークレット）',
],
```

- 未設定の間: 申込フォームのクレカは「準備中」で選択不可、管理画面には「Stripe未設定」と表示。サイト・申込・管理画面は通常通り動きます。
- Stripe ダッシュボードで Webhook を追加: URL `https://sakurai-tekko.jp/api/orders/stripe_webhook.php`、イベント `checkout.session.completed`。署名検証と冪等処理（再送されても二重更新しない）を行います。
- カード情報は当社サーバーで扱いません（Stripe Checkout ホスト型）。
- 手数料で損しない運用: 管理画面の申込詳細に「手数料込み金額の目安（手数料3.6%＋消費税目安・実質3.96%、確定額÷0.9604／消費税なし計算 ÷0.964）」を表示します。クレカ払いの見積では、この分を含めた金額を提示するか判断してください（「決済手数料」として別途上乗せ請求する形にはしません）。決済リンクの金額は確定額（税込の請求総額）がそのまま使われます。
