<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_mailer.php';
require_once dirname(__DIR__, 3) . '/private/lib/logger.php';

orders_admin_require_login();
if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}
orders_csrf_validate(orders_csrf_from_request());
$body = orders_read_json_body();
$id = (int) ($body['id'] ?? 0);
if ($id <= 0) {
    orders_json_error(400, 'validation', '申込IDが必要です。');
}

try {
    $config = contact_load_config();
} catch (Throwable $e) {
    orders_json_error(503, 'server_misconfigured', '設定を読み込めません。');
}
if (!stripe_is_configured($config)) {
    orders_json_error(400, 'stripe_not_configured', 'Stripe未設定です。private/config.php の stripe.secret_key を設定してください。');
}

$stmt = orders_db()->prepare('SELECT * FROM orders WHERE id = ? LIMIT 1');
$stmt->execute([$id]);
$order = $stmt->fetch();
if (!$order) {
    orders_json_error(404, 'not_found', '申込が見つかりません。');
}
if (($order['payment_method'] ?? '') !== 'card') {
    orders_json_error(400, 'validation', 'クレジットカード払いの申込ではありません。');
}
if (($order['payment_status'] ?? '') === 'paid') {
    orders_json_error(400, 'validation', '既に支払済みです。');
}
$amount = (int) ($order['confirmed_amount_yen'] ?? 0);
if ($amount <= 0) {
    orders_json_error(400, 'validation', '先に確定額（税込の請求総額）を入力してください。');
}

try {
    $session = stripe_create_checkout_session($config, $order);
} catch (Throwable $e) {
    contact_write_log('stripe_link_failed', $e->getMessage(), 0, 0);
    orders_json_error(502, 'stripe_error', '決済リンクを作成できませんでした。Stripe設定と金額を確認してください。');
}

orders_db()->prepare(
    "UPDATE orders SET stripe_checkout_session_id = ?, stripe_payment_link_url = ?,
            payment_status = 'invoiced'
     WHERE id = ?"
)->execute([$session['id'], $session['url'], $id]);

$plain = "黒染め加工のクレジットカード決済のご案内です。\n\n"
    . "受付番号: {$order['order_number']}\n"
    . '金額: ' . number_format($amount) . "円（税込）\n\n"
    . "以下のリンクからお支払いください。\n{$session['url']}\n\n"
    . "お支払い確認後に作業・発送いたします。\n\n櫻井鉄工所\n0289-62-0511（平日8:00〜17:00）";
$mailFailed = false;
try {
    orders_send_phpmailer(
        $config,
        (string) $order['email'],
        '【櫻井鉄工所】クレジットカード決済のご案内（' . $order['order_number'] . '）',
        '<pre style="font-family:Meiryo,sans-serif;white-space:pre-wrap;">' . htmlspecialchars($plain, ENT_QUOTES, 'UTF-8') . '</pre>',
        $plain,
        orders_get_setting('order_notify_email', '') ?? ''
    );
} catch (Throwable $e) {
    $mailFailed = true;
    contact_write_log('stripe_link_mail_failed', $e->getMessage(), 0, 0);
}

orders_json_ok(['url' => $session['url'], 'mailFailed' => $mailFailed]);
