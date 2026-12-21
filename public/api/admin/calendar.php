<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';

orders_admin_require_login();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

$year = isset($_GET['year']) ? (int) $_GET['year'] : (int) date('Y');
$month = isset($_GET['month']) ? (int) $_GET['month'] : (int) date('n');
$serviceId = isset($_GET['service_id']) ? (int) $_GET['service_id'] : 0;

$start = sprintf('%04d-%02d-01', $year, $month);
$end = date('Y-m-t', strtotime($start));

$sql = 'SELECT o.id, o.order_number, o.company_name, o.contact_name, o.part_name, o.quantity, o.status,
        o.desired_delivery_date, o.confirmed_delivery_date, s.name AS service_name
        FROM orders o INNER JOIN services s ON s.id = o.service_id
        WHERE o.status NOT IN (\'cancelled\')
        AND COALESCE(o.confirmed_delivery_date, o.desired_delivery_date) BETWEEN ? AND ?';
$params = [$start, $end];
if ($serviceId > 0) {
    $sql .= ' AND o.service_id = ?';
    $params[] = $serviceId;
}
$sql .= ' ORDER BY COALESCE(o.confirmed_delivery_date, o.desired_delivery_date), o.id';

$stmt = orders_db()->prepare($sql);
$stmt->execute($params);
$rows = $stmt->fetchAll();

$byDate = [];
foreach ($rows as $row) {
    $d = $row['confirmed_delivery_date'] ?: $row['desired_delivery_date'];
    $byDate[$d][] = $row;
}

orders_json_ok(['year' => $year, 'month' => $month, 'byDate' => $byDate]);