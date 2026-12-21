<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';

orders_admin_require_login();

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    http_response_code(405);
    exit;
}

$serviceId = isset($_GET['service_id']) ? (int) $_GET['service_id'] : 0;
$sql = 'SELECT o.order_number, s.name AS service_name, o.created_at, o.company_name, o.contact_name,
        o.phone, o.email, o.part_name, o.material, o.dim_length_mm, o.dim_width_mm, o.dim_height_mm,
        o.weight_kg, o.quantity, o.desired_delivery_date, o.confirmed_delivery_date,
        o.delivery_method, o.status, o.quoted_amount_yen, o.confirmed_amount_yen, o.payment_method, o.payment_status, o.notes
        FROM orders o INNER JOIN services s ON s.id = o.service_id WHERE 1=1';
$params = [];
if ($serviceId > 0) {
    $sql .= ' AND o.service_id = ?';
    $params[] = $serviceId;
}
$sql .= ' ORDER BY o.created_at DESC';
$stmt = orders_db()->prepare($sql);
$stmt->execute($params);

header('Content-Type: text/csv; charset=UTF-8');
header('Content-Disposition: attachment; filename="orders_' . date('Ymd_His') . '.csv"');
echo "\xEF\xBB\xBF";
$out = fopen('php://output', 'w');
fputcsv($out, [
    '受付番号', 'サービス', '申込日時', '会社名', '担当者', '電話', 'メール', '部品名', '材質',
    '長さmm', '幅mm', '高さmm', '重量kg', '数量', '希望納品日', '確定納品日', '受渡', 'ステータス',
    '見積額', '確定額', '支払方法', '支払状況', '備考',
]);
while ($row = $stmt->fetch()) {
    fputcsv($out, array_values($row));
}
fclose($out);
exit;