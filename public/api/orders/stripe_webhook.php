<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';
require_once dirname(__DIR__, 3) . '/private/lib/logger.php';

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

try {
    $config = contact_load_config();
} catch (Throwable $e) {
    orders_json_error(503, 'server_misconfigured', 'not configured');
}
if (!stripe_webhook_configured($config)) {
    orders_json_error(503, 'stripe_not_configured', 'Stripe未設定です。');
}

$payload = file_get_contents('php://input');
if ($payload === false || $payload === '') {
    orders_json_error(400, 'invalid_payload', 'invalid payload');
}
$signature = (string) ($_SERVER['HTTP_STRIPE_SIGNATURE'] ?? '');
$secret = trim((string) (stripe_config($config)['webhook_secret'] ?? ''));
if (!stripe_verify_webhook($payload, $signature, $secret)) {
    orders_json_error(400, 'invalid_signature', 'invalid signature');
}

$event = json_decode($payload, true);
$type = is_array($event) ? (string) ($event['type'] ?? '') : '';
if (!in_array($type, ['checkout.session.completed', 'checkout.session.async_payment_succeeded'], true)) {
    orders_json_ok(['ignored' => true]);
}

$session = $event['data']['object'] ?? [];
$sessionId = is_array($session) ? (string) ($session['id'] ?? '') : '';
$paymentStatus = is_array($session) ? (string) ($session['payment_status'] ?? '') : '';
if ($sessionId === '' || $paymentStatus !== 'paid') {
    orders_json_ok(['ignored' => true]);
}
$paymentIntent = is_array($session) && is_string($session['payment_intent'] ?? null)
    ? $session['payment_intent']
    : null;

try {
    // 冪等: 既に支払済みなら更新しない。再送されても 200 を返す。
    $stmt = orders_db()->prepare(
        "UPDATE orders
         SET payment_status = 'paid', paid_at = COALESCE(paid_at, NOW()),
             stripe_payment_intent_id = COALESCE(?, stripe_payment_intent_id)
         WHERE stripe_checkout_session_id = ? AND payment_status <> 'paid'"
    );
    $stmt->execute([$paymentIntent, $sessionId]);
    if ($stmt->rowCount() === 0) {
        contact_write_log('stripe_webhook_no_update', $sessionId, 0, 0);
    }
} catch (Throwable $e) {
    contact_write_log('stripe_webhook_db_error', $e->getMessage(), 0, 0);
    // Stripe に再送させる
    orders_json_error(500, 'server_error', 'update failed');
}

orders_json_ok(['received' => true]);
