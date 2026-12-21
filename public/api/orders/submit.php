<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/policy.php';
require_once dirname(__DIR__, 3) . '/private/lib/spam.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_uploads.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_mailer.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_rate_limit.php';
require_once dirname(__DIR__, 3) . '/private/lib/logger.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

try {
    $config = contact_load_config();
} catch (RuntimeException $e) {
    orders_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
}

contact_check_origin($config);
contact_check_honeypot();

$slug = trim((string) ($_POST['service_slug'] ?? ''));
if ($slug === '') {
    orders_json_error(400, 'invalid_service', 'サービスが正しくありません。');
}

try {
    $service = orders_fetch_service_by_slug($slug, true);
    if (!$service) {
        orders_json_error(404, 'not_found', 'サービスが見つかりません。');
    }

    $company = trim((string) ($_POST['company_name'] ?? ''));
    $contactName = trim((string) ($_POST['contact_name'] ?? ''));
    $phone = trim((string) ($_POST['phone'] ?? ''));
    $email = trim((string) ($_POST['email'] ?? ''));
    $address = trim((string) ($_POST['shipping_address'] ?? ''));
    $partName = trim((string) ($_POST['part_name'] ?? ''));
    $material = trim((string) ($_POST['material'] ?? ''));
    $dimL = (int) ($_POST['dim_length_mm'] ?? 0);
    $dimW = (int) ($_POST['dim_width_mm'] ?? 0);
    $dimH = (int) ($_POST['dim_height_mm'] ?? 0);
    $weight = (float) ($_POST['weight_kg'] ?? 0);
    $qty = (int) ($_POST['quantity'] ?? 0);
    $desired = trim((string) ($_POST['desired_delivery_date'] ?? ''));
    $deliveryMethod = trim((string) ($_POST['delivery_method'] ?? ''));
    $notes = trim((string) ($_POST['notes'] ?? ''));
    $privacy = $_POST['privacy_agreed'] ?? '';

    if ($contactName === '' || $phone === '' || $email === '' || $address === ''
        || $partName === '' || $material === '' || $desired === ''
        || $deliveryMethod === '' || $privacy !== '1') {
        orders_json_error(400, 'validation', '必須項目を入力してください。');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        orders_json_error(400, 'validation', 'メールアドレスの形式が正しくありません。');
    }
    if ($dimL <= 0 || $dimW <= 0 || $dimH <= 0 || $weight <= 0 || $qty <= 0) {
        orders_json_error(400, 'validation', '寸法・重量・数量は正の数で入力してください。');
    }
    if (!in_array($deliveryMethod, ['pickup', 'shipping'], true)) {
        orders_json_error(400, 'validation', '受渡方法が正しくありません。');
    }

    $maxL = (int) $service['max_length_mm'];
    $maxW = (int) $service['max_width_mm'];
    $maxH = (int) $service['max_height_mm'];
    $maxWgt = (float) $service['max_weight_kg'];

    if (!orders_dims_fit_box($dimL, $dimW, $dimH, $maxL, $maxW, $maxH) || $weight > $maxWgt) {
        orders_json_error(400, 'size_exceeded', 'サイズまたは重量が上限を超えています。お電話（0289-62-0511）でご相談ください。');
    }

    orders_validate_desired_date((int) $service['id'], $desired, $service, $deliveryMethod);

    orders_check_rate_limit($config, $email);

    $uploadPolicy = $config['orders_upload'] ?? ['max_files' => 5, 'max_file_bytes' => 5 * 1024 * 1024];
    $uploads = orders_normalize_uploads(
        (int) ($uploadPolicy['max_files'] ?? 5),
        (int) ($uploadPolicy['max_file_bytes'] ?? 5 * 1024 * 1024)
    );

    $pdo = orders_db();
    $pdo->beginTransaction();

    $orderNumber = orders_next_order_number($pdo, (string) $service['code']);
    $now = (new DateTimeImmutable('now', orders_tz()))->format('Y-m-d H:i:s');
    $configSecret = $config['hmac_secret'] ?? '';
    $ipKey = $configSecret !== '' ? contact_ip_key(contact_client_ip(), $configSecret) : null;

    $stmt = $pdo->prepare(
        'INSERT INTO orders (
            order_number, service_id, status, created_at,
            company_name, contact_name, phone, email, shipping_address,
            part_name, material, dim_length_mm, dim_width_mm, dim_height_mm,
            weight_kg, quantity, desired_delivery_date, delivery_method, notes, ip_key
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $orderNumber,
        (int) $service['id'],
        'received',
        $now,
        $company !== '' ? $company : null,
        $contactName,
        $phone,
        $email,
        $address,
        $partName,
        $material,
        $dimL,
        $dimW,
        $dimH,
        $weight,
        $qty,
        $desired,
        $deliveryMethod,
        $notes !== '' ? $notes : null,
        $ipKey,
    ]);
    $orderId = (int) $pdo->lastInsertId();

    if ($uploads !== []) {
        orders_move_uploads_for_order($orderId, $uploads);
        $fstmt = $pdo->prepare(
            'INSERT INTO order_files (order_id, stored_name, original_name, mime_type, size_bytes) VALUES (?,?,?,?,?)'
        );
        foreach ($uploads as $u) {
            $fstmt->execute([$orderId, $u['stored_name'], $u['original_name'], $u['mime'], $u['size']]);
        }
    }

    $pdo->commit();

    $orderRow = [
        'order_number' => $orderNumber,
        'created_at' => $now,
        'desired_delivery_date' => $desired,
        'company_name' => $company,
        'contact_name' => $contactName,
        'phone' => $phone,
        'email' => $email,
        'shipping_address' => $address,
        'part_name' => $partName,
        'material' => $material,
        'dim_length_mm' => $dimL,
        'dim_width_mm' => $dimW,
        'dim_height_mm' => $dimH,
        'weight_kg' => $weight,
        'quantity' => $qty,
        'delivery_method' => $deliveryMethod === 'pickup' ? '持込・引取' : '宅配便',
        'notes' => $notes,
    ];

    try {
        orders_notify_new_order($config, $orderRow, $service);
    } catch (Throwable $mailErr) {
        // 申込は登録済み。メール失敗はログのみ。
        contact_write_log('order_mail_failed', $mailErr->getMessage(), 0, 0);
    }

    orders_json_ok(['orderNumber' => $orderNumber]);
} catch (InvalidArgumentException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    orders_json_error(400, $e->getMessage(), '入力内容を確認してください。');
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    orders_json_error(500, 'server_error', '送信に失敗しました。しばらくしてから再度お試しください。');
}