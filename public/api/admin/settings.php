<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';

orders_admin_require_login();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

$keys = [
    'order_cutoff_time',
    'shipping_inbound_business_days',
    'order_notify_email',
    'status_change_email_enabled',
    'pickup_rush_enabled',
    'pickup_rush_surcharge_percent',
];

if ($method === 'GET') {
    $out = [];
    foreach ($keys as $k) {
        $out[$k] = orders_get_setting($k, '');
    }
    orders_json_ok(['settings' => $out]);
}

if ($method === 'PATCH' || $method === 'POST') {
    orders_csrf_validate(orders_csrf_from_request());
    $body = orders_read_json_body();
    $pdo = orders_db();
    $stmt = $pdo->prepare(
        'INSERT INTO app_settings (setting_key, setting_value) VALUES (?,?)
         ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)'
    );
    foreach ($keys as $k) {
        if (!array_key_exists($k, $body)) {
            continue;
        }
        $v = (string) $body[$k];
        if ($k === 'order_cutoff_time' && !preg_match('/^\d{1,2}:\d{2}$/', $v)) {
            orders_json_error(400, 'validation', '締切時刻の形式が正しくありません。');
        }
        if ($k === 'shipping_inbound_business_days' && (!ctype_digit($v) || (int) $v < 0 || (int) $v > 30)) {
            orders_json_error(400, 'validation', '宅配到着想定日数が正しくありません。');
        }
        if ($k === 'status_change_email_enabled' && !in_array($v, ['0', '1'], true)) {
            orders_json_error(400, 'validation', 'メール通知設定が正しくありません。');
        }
        if ($k === 'pickup_rush_enabled' && !in_array($v, ['0', '1'], true)) {
            orders_json_error(400, 'validation', '持込短納期の設定が正しくありません。');
        }
        if ($k === 'pickup_rush_surcharge_percent' && (!ctype_digit($v) || (int) $v < 0 || (int) $v > 500)) {
            orders_json_error(400, 'validation', '短納期割増率が正しくありません（0〜500）。');
        }
        $stmt->execute([$k, $v]);
    }
    orders_json_ok();
}

orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');