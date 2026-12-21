<?php
/**
 * DB不要の静的ロジック検証: php private/tests/verify_logic.php
 */
declare(strict_types=1);

require_once dirname(__DIR__) . '/lib/business_calendar.php';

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
$service = ['standard_lead_business_days' => 3];
assert_true(orders_min_lead_business_days($service, 'pickup') === 3, '持込は標準3営業日');
// shipping_inbound は DB 設定に依存するためデフォルト2を想定
$leadShip = orders_min_lead_business_days($service, 'shipping');
assert_true($leadShip === 5, "宅配は標準+到着想定 (got {$leadShip})");

echo $fail === 0 ? "\nAll passed.\n" : "\n{$fail} failed.\n";
exit($fail === 0 ? 0 : 1);