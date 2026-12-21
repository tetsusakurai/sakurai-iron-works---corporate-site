<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_mailer.php';
require_once dirname(__DIR__, 3) . '/private/lib/logger.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';

orders_admin_require_login();

$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
    if ($id > 0) {
        $stmt = orders_db()->prepare(
            'SELECT o.*, s.name AS service_name, s.slug AS service_slug FROM orders o
             INNER JOIN services s ON s.id = o.service_id WHERE o.id = ? LIMIT 1'
        );
        $stmt->execute([$id]);
        $order = $stmt->fetch();
        if (!$order) {
            orders_json_error(404, 'not_found', '申込が見つかりません。');
        }
        $fstmt = orders_db()->prepare('SELECT id, original_name, mime_type, size_bytes, created_at FROM order_files WHERE order_id = ?');
        $fstmt->execute([$id]);
        $files = $fstmt->fetchAll();
        orders_json_ok(['order' => $order, 'files' => $files]);
    }

    $serviceId = isset($_GET['service_id']) ? (int) $_GET['service_id'] : 0;
    $status = isset($_GET['status']) ? trim((string) $_GET['status']) : '';
    $deliveryFrom = isset($_GET['delivery_from']) ? trim((string) $_GET['delivery_from']) : '';
    $deliveryTo = isset($_GET['delivery_to']) ? trim((string) $_GET['delivery_to']) : '';
    $q = isset($_GET['q']) ? trim((string) $_GET['q']) : '';

    $sql = 'SELECT o.id, o.order_number, o.created_at, o.company_name, o.contact_name, o.part_name,
            o.quantity, o.desired_delivery_date, o.confirmed_delivery_date, o.status, o.mail_failed,
            o.member_id, o.payment_method, o.payment_status, o.confirmed_amount_yen,
            s.name AS service_name, s.slug AS service_slug
            FROM orders o INNER JOIN services s ON s.id = o.service_id WHERE 1=1';
    $params = [];
    if ($serviceId > 0) {
        $sql .= ' AND o.service_id = ?';
        $params[] = $serviceId;
    }
    if ($status !== '') {
        $sql .= ' AND o.status = ?';
        $params[] = $status;
    }
    if ($deliveryFrom !== '') {
        $sql .= ' AND COALESCE(o.confirmed_delivery_date, o.desired_delivery_date) >= ?';
        $params[] = $deliveryFrom;
    }
    if ($deliveryTo !== '') {
        $sql .= ' AND COALESCE(o.confirmed_delivery_date, o.desired_delivery_date) <= ?';
        $params[] = $deliveryTo;
    }
    if ($q !== '') {
        $sql .= ' AND (o.order_number LIKE ? OR o.company_name LIKE ? OR o.contact_name LIKE ? OR o.part_name LIKE ? OR o.email LIKE ?)';
        $like = '%' . $q . '%';
        array_push($params, $like, $like, $like, $like, $like);
    }
    $sql .= ' ORDER BY o.created_at DESC LIMIT 500';
    $stmt = orders_db()->prepare($sql);
    $stmt->execute($params);
    orders_json_ok(['orders' => $stmt->fetchAll()]);
}

if ($method === 'PATCH' || $method === 'POST') {
    orders_csrf_validate(orders_csrf_from_request());
    $body = orders_read_json_body();
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        orders_json_error(400, 'validation', 'IDが必要です。');
    }

    $stmt = orders_db()->prepare('SELECT o.*, s.name AS service_name FROM orders o INNER JOIN services s ON s.id = o.service_id WHERE o.id = ? LIMIT 1');
    $stmt->execute([$id]);
    $existing = $stmt->fetch();
    if (!$existing) {
        orders_json_error(404, 'not_found', '申込が見つかりません。');
    }

    $fields = [];
    $params = [];
    $allowedStatus = array_keys(orders_status_labels());

    if (isset($body['status']) && is_string($body['status'])) {
        if (!in_array($body['status'], $allowedStatus, true)) {
            orders_json_error(400, 'validation', 'ステータスが不正です。');
        }
        $fields[] = 'status = ?';
        $params[] = $body['status'];
    }
    if (array_key_exists('confirmed_delivery_date', $body)) {
        $v = $body['confirmed_delivery_date'];
        if ($v === null || $v === '') {
            $fields[] = 'confirmed_delivery_date = NULL';
        } elseif (is_string($v) && preg_match('/^\d{4}-\d{2}-\d{2}$/', $v)) {
            $fields[] = 'confirmed_delivery_date = ?';
            $params[] = $v;
        }
    }
    if (array_key_exists('quoted_amount_yen', $body)) {
        $fields[] = 'quoted_amount_yen = ?';
        $params[] = $body['quoted_amount_yen'] !== null && $body['quoted_amount_yen'] !== '' ? (int) $body['quoted_amount_yen'] : null;
    }
    if (array_key_exists('confirmed_amount_yen', $body)) {
        $fields[] = 'confirmed_amount_yen = ?';
        $params[] = $body['confirmed_amount_yen'] !== null && $body['confirmed_amount_yen'] !== '' ? (int) $body['confirmed_amount_yen'] : null;
    }
    if (isset($body['payment_method']) && is_string($body['payment_method'])) {
        if (!array_key_exists($body['payment_method'], orders_payment_method_labels())) {
            orders_json_error(400, 'validation', '支払方法が不正です。');
        }
        $fields[] = 'payment_method = ?';
        $params[] = $body['payment_method'];
    }
    if (isset($body['payment_status']) && is_string($body['payment_status'])) {
        if (!array_key_exists($body['payment_status'], orders_payment_status_labels())) {
            orders_json_error(400, 'validation', '支払状況が不正です。');
        }
        $fields[] = 'payment_status = ?';
        $params[] = $body['payment_status'];
        if ($body['payment_status'] === 'paid') {
            $fields[] = 'paid_at = COALESCE(paid_at, NOW())';
        }
    }
    if (isset($body['internal_memo']) && is_string($body['internal_memo'])) {
        $fields[] = 'internal_memo = ?';
        $params[] = $body['internal_memo'];
    }

    if ($fields === []) {
        orders_json_error(400, 'validation', '更新項目がありません。');
    }

    $params[] = $id;
    $sql = 'UPDATE orders SET ' . implode(', ', $fields) . ' WHERE id = ?';
    orders_db()->prepare($sql)->execute($params);

    $stmt->execute([$id]);
    $updated = $stmt->fetch();

    if (isset($body['status']) && $body['status'] !== $existing['status']) {
        try {
            $config = contact_load_config();
            $service = orders_fetch_service_by_id((int) $existing['service_id']);
            if ($service) {
                orders_notify_status_change($config, $updated, $service, (string) $body['status']);
            }
        } catch (Throwable $e) {
            contact_write_log('status_mail_failed', $e->getMessage(), 0, 0);
        }
    }

    orders_json_ok(['order' => $updated]);
}

orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');