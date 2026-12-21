<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';

orders_admin_require_login();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

try {
    if ($method === 'GET') {
        $rows = orders_db()->query(
            'SELECT m.id, m.email, m.company_name, m.contact_person, m.phone, m.shipping_address,
                    m.invoice_payment_allowed, m.created_at, m.last_login_at,
                    COUNT(o.id) AS order_count
             FROM members m LEFT JOIN orders o ON o.member_id = m.id
             GROUP BY m.id ORDER BY m.created_at DESC LIMIT 500'
        )->fetchAll();
        orders_json_ok(['members' => $rows]);
    }

    if ($method === 'PATCH' || $method === 'POST') {
        orders_csrf_validate(orders_csrf_from_request());
        $body = orders_read_json_body();
        $id = (int) ($body['id'] ?? 0);
        if ($id <= 0 || !array_key_exists('invoice_payment_allowed', $body)) {
            orders_json_error(400, 'validation', '会員IDと請求書払い可否が必要です。');
        }
        $stmt = orders_db()->prepare('UPDATE members SET invoice_payment_allowed = ? WHERE id = ?');
        $stmt->execute([$body['invoice_payment_allowed'] ? 1 : 0, $id]);
        orders_json_ok();
    }
} catch (PDOException $e) {
    orders_json_error(503, 'server_error', '会員情報を取得できません。マイグレーション適用を確認してください。');
}

orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
