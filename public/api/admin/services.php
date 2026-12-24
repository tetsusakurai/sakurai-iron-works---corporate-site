<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';

orders_admin_require_login();
$method = $_SERVER['REQUEST_METHOD'] ?? 'GET';

if ($method === 'GET') {
    $rows = orders_list_services(true);
    $all = orders_list_services(false);
    orders_json_ok([
        'published' => array_map('orders_service_row_to_public', $rows),
        'all' => array_map(function ($r) {
            $p = orders_service_row_to_public($r);
            $p['code'] = $r['code'];
            $p['sortOrder'] = (int) $r['sort_order'];
            return $p;
        }, $all),
    ]);
}

if ($method === 'PATCH' || $method === 'POST') {
    orders_csrf_validate(orders_csrf_from_request());
    $body = orders_read_json_body();
    $id = (int) ($body['id'] ?? 0);
    if ($id <= 0) {
        orders_json_error(400, 'validation', 'サービスIDが必要です。');
    }

    $fields = [];
    $params = [];
    $intFields = ['max_length_mm', 'max_width_mm', 'max_height_mm', 'min_price_yen', 'price_per_kg_yen', 'standard_lead_business_days', 'daily_order_limit', 'sort_order'];
    $floatFields = ['max_weight_kg'];

    foreach ($intFields as $f) {
        if (array_key_exists($f, $body)) {
            $fields[] = "$f = ?";
            $params[] = (int) $body[$f];
        }
    }
    foreach ($floatFields as $f) {
        if (array_key_exists($f, $body)) {
            $fields[] = "$f = ?";
            $params[] = (float) $body[$f];
        }
    }
    if (array_key_exists('is_published', $body)) {
        $fields[] = 'is_published = ?';
        $params[] = !empty($body['is_published']) ? 1 : 0;
    }
    if (isset($body['materials_note']) && is_string($body['materials_note'])) {
        $fields[] = 'materials_note = ?';
        $params[] = $body['materials_note'];
    }
    if (isset($body['tagline']) && is_string($body['tagline'])) {
        $fields[] = 'tagline = ?';
        $params[] = $body['tagline'];
    }

    if ($fields === []) {
        orders_json_error(400, 'validation', '更新項目がありません。');
    }

    $params[] = $id;
    orders_db()->prepare('UPDATE services SET ' . implode(', ', $fields) . ' WHERE id = ?')->execute($params);
    $row = orders_fetch_service_by_id($id);
    orders_json_ok(['service' => $row ? orders_service_row_to_public($row) : null]);
}

orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');