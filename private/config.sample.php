<?php
/**
 * 本番: このファイルを config.php にコピーし、値を入力してください。
 * config.php は Git に含めません。
 */
return [
    'smtp' => [
        'host' => 'sv16572.xserver.jp',
        'port' => 587,
        'secure' => 'tls',
        'username' => 'your-mailbox@sakurai-tekko.jp',
        'password' => 'YOUR_SMTP_PASSWORD',
    ],
    'mail' => [
        'to' => 'your-mailbox@sakurai-tekko.jp',
        'from' => 'your-mailbox@sakurai-tekko.jp',
        'from_name' => '櫻井鉄工所 お問い合わせ窓口',
        'subject' => '【HP】お問い合わせ',
    ],
    /** Origin 完全一致（ローカル開発時のみ http://localhost:5173 を追加可） */
    'allowed_origins' => [
        'https://sakurai-tekko.jp',
        'https://www.sakurai-tekko.jp',
    ],
    /** ログ・回数制限用 HMAC（32文字以上のランダム文字列に変更） */
    'hmac_secret' => 'CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_STRING',

  /** MySQL（エックスサーバー） */
    'db' => [
        'host' => 'mysqlXXXX.xserver.jp',
        'database' => 'your_db_name',
        'username' => 'your_db_user',
        'password' => 'YOUR_DB_PASSWORD',
        'charset' => 'utf8mb4',
    ],

    /** 管理画面（password_hash で生成した値を設定。平文は保存しない） */
    'admin' => [
        'session_name' => 'sakurai_admin_session',
        'password_hash' => '$2y$10$REPLACE_WITH_password_hash_OUTPUT',
    ],

    /** 会員（マイページ）セッション */
    'member' => [
        'session_name' => 'sakurai_member_session',
    ],

    /**
     * Stripe（クレジットカード決済）。未設定（空）の間はクレカ選択肢が「準備中」になり、
     * サイト・申込・管理画面はそのまま動きます。キーを入れると有効化されます。
     * Webhook URL: https://sakurai-tekko.jp/api/orders/stripe_webhook.php
     * イベント: checkout.session.completed
     */
    'stripe' => [
        'secret_key' => '',
        'webhook_secret' => '',
        // 'success_url' => 'https://sakurai-tekko.jp/kurozome?payment=success',
        // 'cancel_url' => 'https://sakurai-tekko.jp/kurozome?payment=cancel',
    ],

    /** 受注フォームの添付ファイル */
    'orders_upload' => [
        'max_files' => 5,
        'max_file_bytes' => 5 * 1024 * 1024,
    ],
];