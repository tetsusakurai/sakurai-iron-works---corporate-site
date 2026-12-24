<?php

require_once __DIR__ . '/db.php';
require_once __DIR__ . '/business_calendar.php';

function orders_service_row_to_public(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'slug' => $row['slug'],
        'name' => $row['name'],
        'tagline' => $row['tagline'],
        'navEnLabel' => $row['nav_en_label'] ?? null,
        'introHtml' => $row['intro_html'] ?? null,
        'materialsNote' => $row['materials_note'],
        'maxLengthMm' => (int) $row['max_length_mm'],
        'maxWidthMm' => (int) $row['max_width_mm'],
        'maxHeightMm' => (int) $row['max_height_mm'],
        'maxWeightKg' => (float) $row['max_weight_kg'],
        'minPriceYen' => (int) $row['min_price_yen'],
        'pricePerKgYen' => (int) ($row['price_per_kg_yen'] ?? 0),
        'standardLeadBusinessDays' => (int) $row['standard_lead_business_days'],
        'dailyOrderLimit' => (int) $row['daily_order_limit'],
        'isPublished' => (bool) $row['is_published'],
    ];
}

function orders_fetch_service_by_slug(string $slug, bool $publicOnly = true): ?array
{
    $sql = 'SELECT * FROM services WHERE slug = ?';
    if ($publicOnly) {
        $sql .= ' AND is_published = 1';
    }
    $sql .= ' LIMIT 1';
    $stmt = orders_db()->prepare($sql);
    $stmt->execute([$slug]);
    $row = $stmt->fetch();
    return $row ?: null;
}

function orders_fetch_service_by_id(int $id): ?array
{
    $stmt = orders_db()->prepare('SELECT * FROM services WHERE id = ? LIMIT 1');
    $stmt->execute([$id]);
    $row = $stmt->fetch();
    return $row ?: null;
}

/** @return list<array> */
function orders_list_services(bool $admin = false): array
{
    $sql = 'SELECT * FROM services';
    if (!$admin) {
        $sql .= ' WHERE is_published = 1';
    }
    $sql .= ' ORDER BY sort_order ASC, id ASC';
    return orders_db()->query($sql)->fetchAll();
}

function orders_next_order_number(PDO $pdo, string $serviceCode): string
{
    $today = (new DateTimeImmutable('now', orders_tz()))->format('Ymd');
    $prefix = strtoupper($serviceCode) . '-' . $today . '-';

    $stmt = $pdo->prepare(
        'SELECT order_number FROM orders WHERE order_number LIKE ? ORDER BY order_number DESC LIMIT 1 FOR UPDATE'
    );
    $stmt->execute([$prefix . '%']);
    $row = $stmt->fetch();
    $seq = 1;
    if ($row) {
        $parts = explode('-', (string) $row['order_number']);
        $last = (int) end($parts);
        $seq = $last + 1;
    }
    return $prefix . str_pad((string) $seq, 5, '0', STR_PAD_LEFT);
}