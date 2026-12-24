<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

$slug = isset($_GET['slug']) ? trim((string) $_GET['slug']) : '';
$year = isset($_GET['year']) ? (int) $_GET['year'] : 0;
$month = isset($_GET['month']) ? (int) $_GET['month'] : 0;
$deliveryMethod = isset($_GET['delivery_method']) ? trim((string) $_GET['delivery_method']) : 'pickup';

if ($slug === '' || $year < 2000 || $month < 1 || $month > 12) {
    orders_json_error(400, 'invalid_params', 'パラメータが正しくありません。');
}

try {
    $row = orders_fetch_service_by_slug($slug, true);
    if (!$row) {
        orders_json_error(404, 'not_found', 'サービスが見つかりません。');
    }
    $deliveryMethod = orders_normalize_delivery_method($deliveryMethod);
    $days = orders_calendar_month((int) $row['id'], $year, $month, $row, $deliveryMethod);
    $payload = [
        'year' => $year,
        'month' => $month,
        'deliveryMethod' => $deliveryMethod,
        'days' => $days,
        'minDeliveryDate' => orders_min_delivery_date($row, $deliveryMethod)->format('Y-m-d'),
    ];
    if (orders_pickup_rush_enabled()) {
        $payload['pickupSameDayTel'] = $deliveryMethod === 'pickup' && orders_pickup_same_day_tel((int) $row['id'], $row);
        $webRush = orders_earliest_web_rush_date((int) $row['id'], $row, $deliveryMethod);
        if ($webRush !== null) {
            $payload['minPickupRushDate'] = $webRush->format('Y-m-d');
        }
        $payload['pickupRushSurchargePercent'] = orders_pickup_rush_surcharge_percent();
    }
    orders_json_ok($payload);
} catch (Throwable $e) {
    orders_json_error(503, 'server_error', 'カレンダーを取得できません。');
}