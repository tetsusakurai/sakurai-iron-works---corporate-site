<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/bootstrap.php';
require_once dirname(__DIR__, 3) . '/private/lib/policy.php';
require_once dirname(__DIR__, 3) . '/private/lib/spam.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';
require_once dirname(__DIR__, 3) . '/private/lib/business_calendar.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_uploads.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_estimate.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_mailer.php';
require_once dirname(__DIR__, 3) . '/private/lib/orders_rate_limit.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_submit_token.php';
require_once dirname(__DIR__, 3) . '/private/lib/logger.php';
require_once dirname(__DIR__, 3) . '/private/lib/members.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';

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

function orders_post_int_or_null(string $key): ?int
{
    if (!isset($_POST[$key]) || $_POST[$key] === '') {
        return null;
    }
    return (int) $_POST[$key];
}

function orders_post_float_or_null(string $key): ?float
{
    if (!isset($_POST[$key]) || $_POST[$key] === '') {
        return null;
    }
    return (float) $_POST[$key];
}

try {
    $service = orders_fetch_service_by_slug($slug, true);
    if (!$service) {
        orders_json_error(404, 'not_found', 'サービスが見つかりません。');
    }

    $submitToken = trim((string) ($_POST['submit_token'] ?? ''));
    if ($submitToken === '') {
        orders_json_error(400, 'missing_token', '送信トークンがありません。確認画面からやり直してください。');
    }

    $company = trim((string) ($_POST['company_name'] ?? ''));
    $contactPerson = trim((string) ($_POST['contact_person'] ?? ''));
    $contactName = trim((string) ($_POST['contact_name'] ?? ''));
    $phone = trim((string) ($_POST['phone'] ?? ''));
    $email = trim((string) ($_POST['email'] ?? ''));
    $address = trim((string) ($_POST['shipping_address'] ?? ''));
    $partName = trim((string) ($_POST['part_name'] ?? ''));
    $material = trim((string) ($_POST['material'] ?? ''));
    $dimL = orders_post_int_or_null('dim_length_mm');
    $dimW = orders_post_int_or_null('dim_width_mm');
    $dimH = orders_post_int_or_null('dim_height_mm');
    $weight = orders_post_float_or_null('weight_kg');
    $qty = (int) ($_POST['quantity'] ?? 0);
    $desired = trim((string) ($_POST['desired_delivery_date'] ?? ''));
    $deliveryMethod = trim((string) ($_POST['delivery_method'] ?? ''));
    $paymentMethod = trim((string) ($_POST['payment_method'] ?? 'bank_transfer'));
    if ($paymentMethod === '') {
        $paymentMethod = 'bank_transfer';
    }
    $notes = trim((string) ($_POST['notes'] ?? ''));
    $privacy = $_POST['privacy_agreed'] ?? '';

    if ($contactName === '' || $phone === '' || $email === '' || $partName === ''
        || $desired === '' || $deliveryMethod === '' || $privacy !== '1' || $qty <= 0) {
        orders_json_error(400, 'validation', '必須項目を入力してください。');
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        orders_json_error(400, 'validation', 'メールアドレスの形式が正しくありません。');
    }
    if (!in_array($deliveryMethod, ['pickup', 'shipping'], true)) {
        orders_json_error(400, 'validation', '受渡方法が正しくありません。');
    }
    if ($deliveryMethod === 'shipping' && $address === '') {
        orders_json_error(400, 'validation', '宅配便の場合は返送先住所を入力してください。');
    }
    if ($deliveryMethod === 'pickup' && $address === '') {
        $address = '（持込・引取のため未記入）';
    }
    if (!array_key_exists($paymentMethod, orders_payment_method_labels())) {
        orders_json_error(400, 'validation', '支払方法が正しくありません。');
    }
    $member = members_current();
    if ($paymentMethod === 'invoice' && (!$member || empty($member['invoice_payment_allowed']))) {
        orders_json_error(403, 'invoice_not_allowed', '請求書払いは、会員登録済みで当社が承認した会社のみご利用いただけます。');
    }
    if ($paymentMethod === 'card' && !stripe_is_configured($config)) {
        orders_json_error(400, 'card_not_ready', 'クレジットカード払いは準備中です。別の支払方法をお選びください。');
    }
    if ($paymentMethod === 'cash' && $deliveryMethod !== 'pickup') {
        orders_json_error(400, 'validation', '現金払いは工場持込の場合のみご利用いただけます。');
    }

    orders_validate_optional_dims_and_weight($dimL, $dimW, $dimH, $weight, $service);
    orders_validate_desired_date((int) $service['id'], $desired, $service, $deliveryMethod);
    $isRush = orders_is_rush_delivery_date($desired, $service, $deliveryMethod);

    orders_check_rate_limit($config, $email);

    $uploadPolicy = $config['orders_upload'] ?? ['max_files' => 5, 'max_file_bytes' => 5 * 1024 * 1024];
    $uploads = orders_normalize_uploads(
        (int) ($uploadPolicy['max_files'] ?? 5),
        (int) ($uploadPolicy['max_file_bytes'] ?? 5 * 1024 * 1024)
    );

    $pdo = orders_db();
    $pdo->beginTransaction();

    if (!orders_consume_submit_token($pdo, $submitToken)) {
        $pdo->rollBack();
        orders_json_error(409, 'duplicate_submit', '送信が重複した可能性があります。受付完了画面をご確認ください。');
    }

    $dailyLimit = (int) $service['daily_order_limit'];
    $countOnDate = orders_count_desired_date_for_update($pdo, (int) $service['id'], $desired);
    if ($countOnDate >= $dailyLimit) {
        $pdo->rollBack();
        orders_json_error(400, 'date_full', '選択した希望納品日は受付上限に達しました。別の日付をお選びください。');
    }

    $weightEstimate = orders_compute_weight_estimate($service, $weight, $qty, $isRush);
    $quotedAmountYen = $weightEstimate !== null ? $weightEstimate['totalYen'] : null;

    $orderNumber = orders_next_order_number($pdo, (string) $service['code']);
    $now = (new DateTimeImmutable('now', orders_tz()))->format('Y-m-d H:i:s');
    $configSecret = $config['hmac_secret'] ?? '';
    $ipKey = $configSecret !== '' ? contact_ip_key(contact_client_ip(), $configSecret) : null;

    $stmt = $pdo->prepare(
        'INSERT INTO orders (
            order_number, service_id, member_id, status, created_at,
            company_name, contact_person, contact_name, phone, email, shipping_address,
            part_name, material, dim_length_mm, dim_width_mm, dim_height_mm,
            weight_kg, quantity, desired_delivery_date, delivery_method,
            payment_method, payment_status, quoted_amount_yen, notes, ip_key,
            submit_token, mail_failed
        ) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)'
    );
    $stmt->execute([
        $orderNumber,
        (int) $service['id'],
        $member ? (int) $member['id'] : null,
        'received',
        $now,
        $company !== '' ? $company : null,
        $contactPerson !== '' ? $contactPerson : null,
        $contactName,
        $phone,
        $email,
        $address,
        $partName,
        $material !== '' ? $material : null,
        $dimL,
        $dimW,
        $dimH,
        $weight,
        $qty,
        $desired,
        $deliveryMethod,
        $paymentMethod,
        'unpaid',
        $quotedAmountYen,
        $isRush
            ? (($notes !== '' ? $notes . "\n\n" : '') . '【特急】標準納期より前の希望日（割増見積）')
            : ($notes !== '' ? $notes : null),
        $ipKey,
        $submitToken,
        0,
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
        'contact_person' => $contactPerson,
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
        'payment_method' => $paymentMethod,
        'notes' => $isRush
            ? (($notes !== '' ? $notes . "\n\n" : '') . '【特急】標準納期より前の希望日（割増見積）')
            : $notes,
        'pickup_rush' => $isRush,
        'rush' => $isRush,
    ];

    $mailFailed = false;
    try {
        orders_notify_new_order($config, $orderRow, $service);
    } catch (Throwable $mailErr) {
        $mailFailed = true;
        contact_write_log('order_mail_failed', $mailErr->getMessage(), 0, 0);
        try {
            $upd = orders_db()->prepare('UPDATE orders SET mail_failed = 1 WHERE id = ? LIMIT 1');
            $upd->execute([$orderId]);
        } catch (Throwable $ignore) {
        }
    }

    orders_json_ok(['orderNumber' => $orderNumber, 'mailFailed' => $mailFailed]);
} catch (InvalidArgumentException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    $code = $e->getMessage();
  $messages = [
        'date_not_selectable' => '希望納品日が選べない状態です。カレンダーで選び直してください。',
        'date_out_of_range' => '希望納品日が範囲外です。',
        'size_exceeded' => 'サイズまたは重量が上限を超えています。お電話（0289-62-0511）でご相談ください。',
        'validation_dims' => '寸法を入力する場合は長さ・幅・高さをすべて入力してください。',
        'validation_weight' => '重量の形式が正しくありません。',
        'validation_weight_required' => '見積のため、1個の重量（kg）を入力してください。',
        'validation_dims_weight' => '重量のみ入力してください（寸法の入力は不要です）。',
    ];
    orders_json_error(400, $code, $messages[$code] ?? '入力内容を確認してください。');
} catch (PDOException $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    if (str_contains($e->getMessage(), 'uq_orders_submit_token')) {
        orders_json_error(409, 'duplicate_submit', '送信が重複した可能性があります。受付完了画面をご確認ください。');
    }
    orders_json_error(500, 'server_error', '送信に失敗しました。しばらくしてから再度お試しください。');
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    orders_json_error(500, 'server_error', '送信に失敗しました。しばらくしてから再度お試しください。');
}