<?php

require_once __DIR__ . '/jp_holidays.php';
require_once __DIR__ . '/db.php';

function orders_tz(): DateTimeZone
{
    return new DateTimeZone('Asia/Tokyo');
}

function orders_parse_cutoff(string $cutoff): array
{
    if (!preg_match('/^(\d{1,2}):(\d{2})$/', trim($cutoff), $m)) {
        return [15, 0];
    }
    return [(int) $m[1], (int) $m[2]];
}

function orders_get_setting(string $key, ?string $default = null): ?string
{
    static $cache = [];
    if (array_key_exists($key, $cache)) {
        return $cache[$key];
    }
    try {
        $stmt = orders_db()->prepare('SELECT setting_value FROM app_settings WHERE setting_key = ? LIMIT 1');
        $stmt->execute([$key]);
        $row = $stmt->fetch();
        $cache[$key] = $row ? (string) $row['setting_value'] : $default;
    } catch (Throwable $e) {
        $cache[$key] = $default;
    }
    return $cache[$key];
}

/** @return array<string, true> */
function orders_closure_date_set(): array
{
    static $set = null;
    if ($set !== null) {
        return $set;
    }
    $set = [];
    try {
        $stmt = orders_db()->query('SELECT closure_date FROM closure_dates');
        while ($row = $stmt->fetch()) {
            $set[(string) $row['closure_date']] = true;
        }
    } catch (Throwable $e) {
        $set = [];
    }
    return $set;
}

function orders_is_weekend(DateTimeImmutable $date): bool
{
    $w = (int) $date->format('w');
    return $w === 0 || $w === 6;
}

function orders_is_closure(DateTimeImmutable $date): bool
{
    $key = $date->format('Y-m-d');
    if (isset(orders_closure_date_set()[$key])) {
        return true;
    }
    return orders_is_weekend($date) || jp_is_national_holiday($date);
}

function orders_is_business_day(DateTimeImmutable $date): bool
{
    return !orders_is_closure($date);
}

function orders_reception_business_date(?DateTimeImmutable $now = null): DateTimeImmutable
{
    $now = $now ?? new DateTimeImmutable('now', orders_tz());
    $cutoff = orders_get_setting('order_cutoff_time', '15:00') ?? '15:00';
    [$h, $mi] = orders_parse_cutoff($cutoff);
    $cutoffDt = $now->setTime($h, $mi, 0);
    $d = $now->setTime(0, 0, 0);
    if ($now > $cutoffDt) {
        $d = $d->modify('+1 day');
    }
    while (!orders_is_business_day($d)) {
        $d = $d->modify('+1 day');
    }
    return $d;
}

function orders_add_business_days(DateTimeImmutable $start, int $days): DateTimeImmutable
{
    $d = $start;
    $added = 0;
    while ($added < $days) {
        $d = $d->modify('+1 day');
        if (orders_is_business_day($d)) {
            $added++;
        }
    }
    return $d;
}

function orders_shipping_inbound_business_days(): int
{
    return (int) (orders_get_setting('shipping_inbound_business_days', '2') ?? '2');
}

/**
 * 受渡方法に応じた最短希望納品日までの営業日数
 * 持込・引取：標準納期のみ／宅配：到着想定日数＋標準納期
 */
function orders_min_lead_business_days(array $serviceRow, string $deliveryMethod): int
{
    $standard = (int) $serviceRow['standard_lead_business_days'];
    if ($deliveryMethod === 'shipping') {
        return $standard + orders_shipping_inbound_business_days();
    }
    if ($deliveryMethod === 'pickup') {
        return $standard;
    }
    throw new InvalidArgumentException('invalid_delivery_method');
}

function orders_normalize_delivery_method(string $method): string
{
    $method = trim($method);
    if (!in_array($method, ['pickup', 'shipping'], true)) {
        throw new InvalidArgumentException('invalid_delivery_method');
    }
    return $method;
}

function orders_min_delivery_date(array $serviceRow, string $deliveryMethod, ?DateTimeImmutable $now = null): DateTimeImmutable
{
    $lead = orders_min_lead_business_days($serviceRow, $deliveryMethod);
    $reception = orders_reception_business_date($now);
    return orders_add_business_days($reception, $lead);
}

/** 希望納品日の選択上限（本日から3か月先まで） */
function orders_max_delivery_date(?DateTimeImmutable $today = null): DateTimeImmutable
{
    $today = $today ?? (new DateTimeImmutable('now', orders_tz()));
    $today = $today->setTime(0, 0, 0);
    return $today->modify('+3 months');
}

/**
 * 任意寸法・重量（いずれか入力時のみ全項目と上限を検証）
 */
function orders_validate_optional_dims_and_weight(
    ?int $dimL,
    ?int $dimW,
    ?int $dimH,
    ?float $weight,
    array $serviceRow
): void {
    $hasDim = ($dimL !== null && $dimL > 0) || ($dimW !== null && $dimW > 0) || ($dimH !== null && $dimH > 0);
    $hasWeight = $weight !== null && $weight > 0;
    if (!$hasDim && !$hasWeight) {
        return;
    }
    if ($dimL === null || $dimW === null || $dimH === null || $dimL <= 0 || $dimW <= 0 || $dimH <= 0) {
        throw new InvalidArgumentException('validation_dims');
    }
    if ($weight === null || $weight <= 0) {
        throw new InvalidArgumentException('validation_dims');
    }
    $maxL = (int) $serviceRow['max_length_mm'];
    $maxW = (int) $serviceRow['max_width_mm'];
    $maxH = (int) $serviceRow['max_height_mm'];
    $maxWgt = (float) $serviceRow['max_weight_kg'];
    if (!orders_dims_fit_box($dimL, $dimW, $dimH, $maxL, $maxW, $maxH) || $weight > $maxWgt) {
        throw new InvalidArgumentException('size_exceeded');
    }
}

/**
 * トランザクション内で希望納品日の件数をロック付きで取得
 */
function orders_count_desired_date_for_update(PDO $pdo, int $serviceId, string $dateYmd): int
{
    $stmt = $pdo->prepare(
        'SELECT COUNT(*) AS c FROM orders
         WHERE service_id = ? AND desired_delivery_date = ? AND status NOT IN (\'cancelled\')
         FOR UPDATE'
    );
    $stmt->execute([$serviceId, $dateYmd]);
    $row = $stmt->fetch();
    return (int) ($row['c'] ?? 0);
}

/**
 * 外形寸法が上限箱に収まるか（向き自由）
 *
 * @param int $maxL,$maxW,$maxH 上限（降順でなくてよい）
 */
function orders_dims_fit_box(int $l, int $w, int $h, int $maxL, int $maxW, int $maxH): bool
{
    $a = [$l, $w, $h];
    $b = [$maxL, $maxW, $maxH];
    sort($a);
    sort($b);
    return $a[0] <= $b[0] && $a[1] <= $b[1] && $a[2] <= $b[2];
}

/**
 * @return array<int, int> Y-m-d => count（希望納品日ベース）
 */
function orders_count_by_desired_date(int $serviceId, DateTimeImmutable $from, DateTimeImmutable $to): array
{
    $stmt = orders_db()->prepare(
        'SELECT desired_delivery_date AS d, COUNT(*) AS c FROM orders
         WHERE service_id = ? AND status NOT IN (\'cancelled\')
         AND desired_delivery_date BETWEEN ? AND ?
         GROUP BY desired_delivery_date'
    );
    $stmt->execute([
        $serviceId,
        $from->format('Y-m-d'),
        $to->format('Y-m-d'),
    ]);
    $out = [];
    while ($row = $stmt->fetch()) {
        $out[(string) $row['d']] = (int) $row['c'];
    }
    return $out;
}

/**
 * @return list<array{date:string,selectable:bool,reason:?string}>
 */
function orders_calendar_month(int $serviceId, int $year, int $month, array $serviceRow, string $deliveryMethod): array
{
    $deliveryMethod = orders_normalize_delivery_method($deliveryMethod);
    $limit = (int) $serviceRow['daily_order_limit'];
    $minDelivery = orders_min_delivery_date($serviceRow, $deliveryMethod);
    $maxDelivery = orders_max_delivery_date();
    $start = new DateTimeImmutable(sprintf('%04d-%02d-01', $year, $month), orders_tz());
    $end = $start->modify('last day of this month');
    $counts = orders_count_by_desired_date($serviceId, $start, $end);
    $today = (new DateTimeImmutable('now', orders_tz()))->setTime(0, 0, 0);

    $days = [];
    for ($d = $start; $d <= $end; $d = $d->modify('+1 day')) {
        $key = $d->format('Y-m-d');
        $count = $counts[$key] ?? 0;
        $reason = null;
        $selectable = true;

        if ($d < $today) {
            $selectable = false;
            $reason = 'past';
        } elseif ($d > $maxDelivery) {
            $selectable = false;
            $reason = 'beyond_max';
        } elseif (orders_is_closure($d)) {
            $selectable = false;
            $reason = 'closed';
        } elseif ($d < $minDelivery) {
            $selectable = false;
            $reason = 'before_min';
        } elseif ($count >= $limit) {
            $selectable = false;
            $reason = 'full';
        }

        $days[] = [
            'date' => $key,
            'selectable' => $selectable,
            'reason' => $reason,
        ];
    }

    return $days;
}

function orders_validate_desired_date(int $serviceId, string $dateStr, array $serviceRow, string $deliveryMethod): void
{
    if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $dateStr)) {
        throw new InvalidArgumentException('invalid_date');
    }
    $deliveryMethod = orders_normalize_delivery_method($deliveryMethod);
    $d = new DateTimeImmutable($dateStr, orders_tz());
    $year = (int) $d->format('Y');
    $month = (int) $d->format('n');
    $days = orders_calendar_month($serviceId, $year, $month, $serviceRow, $deliveryMethod);
    foreach ($days as $day) {
        if ($day['date'] === $dateStr) {
            if (!$day['selectable']) {
                throw new InvalidArgumentException('date_not_selectable');
            }
            return;
        }
    }
    throw new InvalidArgumentException('date_out_of_range');
}