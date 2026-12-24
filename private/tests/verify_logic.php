<?php
/**
 * DB不要の静的ロジック検証: php private/tests/verify_logic.php
 */
declare(strict_types=1);

require_once dirname(__DIR__) . '/lib/business_calendar.php';
require_once dirname(__DIR__) . '/lib/order_estimate.php';

$fail = 0;

function assert_true(bool $cond, string $label): void
{
    global $fail;
    if (!$cond) {
        echo "FAIL: {$label}\n";
        $fail++;
    } else {
        echo "OK: {$label}\n";
    }
}

// 寸法（向き自由）
assert_true(orders_dims_fit_box(1000, 500, 500, 1000, 500, 500), '寸法ちょうど');
assert_true(orders_dims_fit_box(500, 1000, 500, 1000, 500, 500), '向き変更で収まる');
assert_true(!orders_dims_fit_box(1001, 500, 500, 1000, 500, 500), '1辺オーバー');
assert_true(!orders_dims_fit_box(600, 600, 600, 1000, 500, 500), '体積内でも辺オーバー');

// 受渡別リード日数（サービス行モック）
$service = ['standard_lead_business_days' => 5];
assert_true(orders_min_lead_business_days($service, 'pickup') === 5, '持込は標準5営業日');
// shipping_inbound は DB 設定に依存するためデフォルト4を想定
$leadShip = orders_min_lead_business_days($service, 'shipping');
assert_true($leadShip === 9, "宅配は標準+到着想定 (got {$leadShip})");

// 重量のみ検証（寸法なし）
$svcRow = [
    'max_length_mm' => 1000,
    'max_width_mm' => 500,
    'max_height_mm' => 500,
    'max_weight_kg' => 20,
    'min_price_yen' => 3000,
    'price_per_kg_yen' => 300,
    'standard_lead_business_days' => 3,
];
try {
    orders_validate_optional_dims_and_weight(null, null, null, 5.0, $svcRow);
    echo "OK: 重量のみ入力\n";
} catch (InvalidArgumentException $e) {
    echo "FAIL: 重量のみ入力 ({$e->getMessage()})\n";
    $fail++;
}

// 概算見積
$est = orders_compute_weight_estimate($svcRow, 2.0, 10, false);
assert_true($est !== null && $est['totalYen'] === 6000, '概算 2kg×10×300=6000');
$estRush = orders_compute_weight_estimate($svcRow, 2.0, 10, true);
assert_true($estRush !== null && $estRush['totalYen'] === 9000, '短納期50%割増で9000');
$estMin = orders_compute_weight_estimate($svcRow, 0.1, 1, false);
assert_true($estMin !== null && $estMin['totalYen'] === 3000 && $estMin['minApplied'], '最低料金適用');
$breakEven = orders_kg_price_break_even_quantity(3000, 0.1, 300);
assert_true($breakEven === 100, 'kg単価ベースの目安個数 ceil(3000/(0.1×300))=100');
if ($estMin !== null) {
    $plain = orders_format_estimate_plain($estMin);
    assert_true(strpos($plain, '実質') !== false, 'メール見積に実効単価の説明');
    assert_true(strpos($plain, '100個以上') !== false, 'メール見積に目安個数');
}
$estNone = orders_compute_weight_estimate(['min_price_yen' => 3000, 'price_per_kg_yen' => 0], 1.0, 1, false);
assert_true($estNone === null, 'kg単価0はnull');

// 宅配短納期の最早日は持込より後（到着想定分）
$recv = new DateTimeImmutable('2026-06-01', orders_tz());
$pickupEarliest = orders_rush_earliest_delivery_date('pickup', $recv);
$shipEarliest = orders_rush_earliest_delivery_date('shipping', $recv);
assert_true($shipEarliest > $pickupEarliest, '宅配短納期最早は持込より後');

echo $fail === 0 ? "\nAll passed.\n" : "\n{$fail} failed.\n";
exit($fail === 0 ? 0 : 1);