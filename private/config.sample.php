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
];