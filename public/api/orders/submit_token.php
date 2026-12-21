<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_submit_token.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

try {
    $pdo = orders_db();
    $token = orders_issue_submit_token($pdo);
    orders_json_ok(['submitToken' => $token]);
} catch (Throwable $e) {
    orders_json_error(503, 'server_error', 'トークンを発行できません。');
}