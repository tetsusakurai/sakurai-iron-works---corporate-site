<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';

orders_admin_require_login();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $stmt = orders_db()->query('SELECT id, closure_date, label FROM closure_dates ORDER BY closure_date ASC');
    orders_json_ok(['closures' => $stmt->fetchAll()]);
}

if ($method === 'POST') {
    orders_csrf_validate(orders_csrf_from_request());
    $body = orders_read_json_body();
    $date = trim((string) ($body['closure_date'] ?? ''));
    $label = trim((string) ($body['label'] ?? ''));
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $date)) {
        orders_json_error(400, 'validation', '日付が正しくありません。');
    }
    $stmt = orders_db()->prepare('INSERT INTO closure_dates (closure_date, label) VALUES (?,?)');
    try {
        $stmt->execute([$date, $label !== '' ? $label : null]);
    } catch (PDOException $e) {
        orders_json_error(409, 'duplicate', '同じ日付が登録済みです。');
    }
    orders_json_ok(['id' => (int) orders_db()->lastInsertId()]);
}

if ($method === 'DELETE') {
    orders_csrf_validate(orders_csrf_from_request());
    $body = orders_read_json_body();
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        orders_json_error(400, 'validation', 'IDが必要です。');
    }
    orders_db()->prepare('DELETE FROM closure_dates WHERE id = ?')->execute([$id]);
    orders_json_ok();
}

orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');