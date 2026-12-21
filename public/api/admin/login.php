<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_rate_limit.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

$body = orders_read_json_body();
$password = (string) ($body['password'] ?? '');
if ($password === '') {
    orders_json_error(400, 'validation', 'パスワードを入力してください。');
}

try {
    $config = contact_load_config();
    orders_check_admin_login_rate_limit($config);
    if (!orders_admin_login($password)) {
        orders_json_error(401, 'invalid_credentials', 'パスワードが正しくありません。');
    }
    orders_json_ok(['csrfToken' => orders_csrf_token()]);
} catch (Throwable $e) {
    orders_json_error(503, 'server_error', 'ログインできません。');
}