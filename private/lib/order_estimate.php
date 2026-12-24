<?php

require_once __DIR__ . '/business_calendar.php';

function orders_price_per_kg_yen(array $serviceRow): int
{
    $v = max(0, (int) ($serviceRow['price_per_kg_yen'] ?? 0));
    if ($v > 0) {
        return $v;
    }
    if (($serviceRow['slug'] ?? '') === 'kurozome') {
        return 800;
    }

    return 0;
}

/**
 * 重量×数量から概算（税別）。kg単価未設定・重量なしのとき null
 *
 * @return array{baseYen:int,totalYen:int,isRush:bool,surchargePercent:int,pricePerKgYen:int,minApplied:bool,rawYen:int,weightKg:float,quantity:int,minPriceYen:int}|null
 */
function orders_compute_weight_estimate(
    array $serviceRow,
    ?float $weightKg,
    int $quantity,
    bool $isRush
): ?array {
    $pricePerKg = orders_price_per_kg_yen($serviceRow);
    if ($pricePerKg <= 0 || $weightKg === null || $weightKg <= 0 || $quantity <= 0) {
        return null;
    }
    $min = (int) $serviceRow['min_price_yen'];
    $raw = $weightKg * $quantity * $pricePerKg;
    $base = (int) round(max($min, $raw));
    $pct = orders_pickup_rush_surcharge_percent();
    $total = $isRush ? (int) round($base * (1 + $pct / 100)) : $base;

    return [
        'baseYen' => $base,
        'totalYen' => $total,
        'isRush' => $isRush,
        'surchargePercent' => $isRush ? $pct : 0,
        'pricePerKgYen' => $pricePerKg,
        'minApplied' => $base === $min && $raw < $min,
        'rawYen' => (int) round($raw),
        'weightKg' => (float) $weightKg,
        'quantity' => $quantity,
        'minPriceYen' => $min,
    ];
}

function orders_kg_price_break_even_quantity(int $minPriceYen, float $weightKg, int $pricePerKgYen): ?int
{
    if ($minPriceYen <= 0 || $pricePerKgYen <= 0 || $weightKg <= 0) {
        return null;
    }
    $perUnit = $weightKg * $pricePerKgYen;

    return (int) ceil($minPriceYen / $perUnit);
}

function orders_effective_price_per_kg_yen(array $estimate): ?int
{
    if (empty($estimate['minApplied'])) {
        return null;
    }
    $totalKg = (float) $estimate['weightKg'] * (int) $estimate['quantity'];
    if ($totalKg <= 0) {
        return null;
    }

    return (int) round($estimate['baseYen'] / $totalKg);
}

/**
 * @return list<string>
 */
function orders_estimate_min_lot_hint_lines(array $estimate): array
{
    if (empty($estimate['minApplied'])) {
        return [];
    }
    $lines = [];
    $effective = orders_effective_price_per_kg_yen($estimate);
    if ($effective !== null) {
        $lines[] = '  → 実質 ' . number_format($effective) . '円/kg（総重量に対する単価・最低料金適用）';
    }
    $breakEven = orders_kg_price_break_even_quantity(
        (int) $estimate['minPriceYen'],
        (float) $estimate['weightKg'],
        (int) $estimate['pricePerKgYen']
    );
    if ($breakEven !== null && $breakEven > (int) $estimate['quantity']) {
        $lines[] = '  → 目安: ' . $breakEven . '個以上でkg単価（' . number_format($estimate['pricePerKgYen']) . '円/kg）ベース';
    }

    return $lines;
}

function orders_format_kg_display(float $weightKg): string
{
    $n = round($weightKg, 3);
    if (abs($n - round($n)) < 1e-9) {
        return (string) (int) round($n);
    }
    $s = rtrim(rtrim(sprintf('%.3f', $n), '0'), '.');

    return $s;
}

function orders_format_estimate_plain(?array $estimate): string
{
    if ($estimate === null) {
        return '見積: 重量またはkg単価が未設定のため算出できませんでした';
    }
    $w = orders_format_kg_display($estimate['weightKg']);
    $lines = [
        '見積（税別・送料別）: ' . number_format($estimate['totalYen']) . ' 円',
        '  ' . $w . ' kg × ' . $estimate['quantity'] . '個 × ' . number_format($estimate['pricePerKgYen']) . '円/kg ＝ ' . number_format($estimate['rawYen']) . '円',
    ];
    if ($estimate['minApplied']) {
        $lines[] = '  → 最低料金 ' . number_format($estimate['minPriceYen']) . '円を適用（基本額 ' . number_format($estimate['baseYen']) . '円）';
        foreach (orders_estimate_min_lot_hint_lines($estimate) as $hint) {
            $lines[] = $hint;
        }
    }
    if ($estimate['isRush'] && $estimate['surchargePercent'] > 0 && $estimate['totalYen'] !== $estimate['baseYen']) {
        $lines[] = '  → 特急割増を適用（基本額 ' . number_format($estimate['baseYen']) . '円）＝ ' . number_format($estimate['totalYen']) . '円';
    }
    $lines[] = '  ※申込時の見積がお支払いの目安です（実測重量が大きく異なる場合のみご連絡します）';

    return implode("\n", $lines);
}