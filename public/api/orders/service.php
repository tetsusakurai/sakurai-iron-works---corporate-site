<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';
require_once dirname(__DIR__, 3) . '/private/lib/policy.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

$slug = isset($_GET['slug']) ? trim((string) $_GET['slug']) : '';
if ($slug === '') {
    orders_json_error(400, 'invalid_slug', 'サービスが指定されていません。');
}

try {
    $row = orders_fetch_service_by_slug($slug, true);
} catch (Throwable $e) {
    orders_json_error(503, 'server_error', '一時的に取得できません。');
}

if (!$row) {
    orders_json_error(404, 'not_found', 'サービスが見つかりません。');
}

$cutoff = orders_get_setting('order_cutoff_time', '15:00');
$inbound = orders_shipping_inbound_business_days();

orders_json_ok([
    'service' => orders_service_row_to_public($row),
    'cutoffTime' => $cutoff,
    'shippingInboundBusinessDays' => $inbound,
    'minDeliveryDateByMethod' => [
        'pickup' => orders_min_delivery_date($row, 'pickup')->format('Y-m-d'),
        'shipping' => orders_min_delivery_date($row, 'shipping')->format('Y-m-d'),
    ],
    'receptionDate' => orders_reception_business_date()->format('Y-m-d'),
    'pickupRush' => [
        'enabled' => orders_pickup_rush_enabled(),
        'earliestDate' => orders_pickup_earliest_delivery_date()->format('Y-m-d'),
        'sameDayTel' => orders_pickup_same_day_tel((int) $row['id'], $row),
        'earliestWebDate' => (static function () use ($row): ?string {
            $d = orders_pickup_earliest_web_rush_date((int) $row['id'], $row);
            return $d?->format('Y-m-d');
        })(),
        'shippingEarliestWebDate' => (static function () use ($row): ?string {
            $d = orders_earliest_web_rush_date((int) $row['id'], $row, 'shipping');
            return $d?->format('Y-m-d');
        })(),
        'shippingInboundBusinessDays' => orders_shipping_inbound_business_days(),
        'surchargePercent' => orders_pickup_rush_surcharge_percent(),
    ],
    'stripeConfigured' => (static function (): bool {
        try {
            return stripe_is_configured(contact_load_config());
        } catch (Throwable $e) {
            return false;
        }
    })(),
]);