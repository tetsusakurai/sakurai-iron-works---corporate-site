<?php

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/business_calendar.php';
require_once __DIR__ . '/order_estimate.php';
require_once __DIR__ . '/payments.php';

function orders_send_phpmailer(array $config, string $to, string $subject, string $bodyHtml, string $bodyPlain, ?string $replyTo = null): void
{
    $phpmailerDir = contact_phpmailer_src_dir();
    require_once $phpmailerDir . '/Exception.php';
    require_once $phpmailerDir . '/PHPMailer.php';
    require_once $phpmailerDir . '/SMTP.php';

    $smtp = $config['smtp'] ?? [];
    $from = orders_get_setting('order_from_email', $config['mail']['from'] ?? '') ?? '';
    $fromName = orders_get_setting('order_from_name', '櫻井鉄工所 受付') ?? '櫻井鉄工所 受付';

    $mail = new PHPMailer\PHPMailer\PHPMailer(true);
    $mail->CharSet = 'UTF-8';
    $mail->isSMTP();
    $mail->Host = $smtp['host'] ?? '';
    $mail->SMTPAuth = true;
    $mail->Username = $smtp['username'] ?? '';
    $mail->Password = $smtp['password'] ?? '';
    $secure = $smtp['secure'] ?? 'tls';
    if ($secure === 'tls') {
        $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_STARTTLS;
    } elseif ($secure === 'ssl') {
        $mail->SMTPSecure = PHPMailer\PHPMailer\PHPMailer::ENCRYPTION_SMTPS;
    }
    $mail->Port = (int) ($smtp['port'] ?? 587);

    $mail->setFrom($from, $fromName);
    $mail->addAddress($to);
    if ($replyTo) {
        $mail->addReplyTo($replyTo);
    }
    $mail->Subject = $subject;
    $mail->isHTML(true);
    $mail->Body = $bodyHtml;
    $mail->AltBody = $bodyPlain;
    $mail->send();
}

function orders_format_order_plain(array $order, array $service): string
{
    $lines = [
        "受付番号: {$order['order_number']}",
        "サービス: {$service['name']}",
        "申込日時: {$order['created_at']}",
        "希望納品日: {$order['desired_delivery_date']}",
        '',
        "お名前／会社名: " . ($order['company_name'] ?: '（個人）'),
        ...(isset($order['contact_person']) && $order['contact_person'] !== '' ? ["担当者: {$order['contact_person']}"] : []),
        "お名前: {$order['contact_name']}",
        "電話: {$order['phone']}",
        "メール: {$order['email']}",
        "返送先住所: {$order['shipping_address']}",
        '',
        "部品名: {$order['part_name']}",
        '材質: ' . (($order['material'] ?? '') !== '' ? $order['material'] : '（未記入）'),
        ...(isset($order['dim_length_mm']) && $order['dim_length_mm'] !== null
            ? ["寸法(mm): {$order['dim_length_mm']}×{$order['dim_width_mm']}×{$order['dim_height_mm']}"]
            : []),
        ...(isset($order['weight_kg']) && $order['weight_kg'] !== null ? ["重量(kg/個): {$order['weight_kg']}"] : []),
        "個数: {$order['quantity']}",
        "受渡方法: {$order['delivery_method']}",
        '支払方法: ' . (orders_payment_method_labels()[$order['payment_method'] ?? 'bank_transfer'] ?? ($order['payment_method'] ?? 'bank_transfer')),
    ];
    $isRush = !empty($order['pickup_rush']) || !empty($order['rush']);
    if ($isRush) {
        $lines[] = '特急（枠空き）: 見積時に割増を見込んでください。';
    }
    if (!empty($order['notes'])) {
        $lines[] = "備考:\n{$order['notes']}";
    }
    $estimate = orders_compute_weight_estimate(
        $service,
        isset($order['weight_kg']) && $order['weight_kg'] !== null && $order['weight_kg'] !== ''
            ? (float) $order['weight_kg']
            : null,
        (int) ($order['quantity'] ?? 0),
        $isRush
    );
    $lines[] = '';
    $lines[] = orders_format_estimate_plain($estimate);
    $lines[] = '';
    if (($order['payment_method'] ?? '') === 'invoice') {
        $lines[] = '※請求書払いのため、申込時の見積は参考です。作業後に金額を確定し請求書をお送りします。';
    } else {
        $lines[] = '※申込時の見積がお支払いの目安です。';
    }
    return implode("\n", $lines);
}

function orders_notify_new_order(array $config, array $order, array $service): void
{
    $notify = orders_get_setting('order_notify_email', 'tetsumasakurai@sakurai-tekko.jp') ?? '';
    $plain = orders_format_order_plain($order, $service);
    $html = '<pre style="font-family:Meiryo,sans-serif;white-space:pre-wrap;">' . htmlspecialchars($plain, ENT_QUOTES, 'UTF-8') . '</pre>';
    orders_send_phpmailer(
        $config,
        $notify,
        '【黒染め受付】新規申込 ' . $order['order_number'],
        $html,
        $plain,
        $order['email']
    );

    if (($order['payment_method'] ?? '') === 'invoice') {
        $customerPlain = $plain . "\n\n請求書払いのため、部品をお送り／お持ちください。部品到着後の標準納期は{$service['standard_lead_business_days']}営業日です。作業後に金額を確定し、請求書をお送りします。希望納品日は確定ではありません。";
    } elseif (($order['payment_method'] ?? '') === 'card') {
        $customerPlain = $plain . "\n\n申込内容の見積額でクレジットカード決済リンクをお送りします。お支払い確認後に部品をお送りください。部品到着後の標準納期は{$service['standard_lead_business_days']}営業日です。希望納品日は確定ではありません。\n\n【重要】お支払い確認前に部品を送らないでください。";
    } elseif (($order['payment_method'] ?? '') === 'cash') {
        $customerPlain = $plain . "\n\n申込内容の見積額を、部品お持ち込み時に現金でお支払いください。部品到着後の標準納期は{$service['standard_lead_business_days']}営業日です。希望納品日は確定ではありません。";
    } else {
        $customerPlain = $plain . "\n\n申込内容の見積額の振込案内をお送りします。入金確認後に部品をお送りください。部品到着後の標準納期は{$service['standard_lead_business_days']}営業日です。希望納品日は確定ではありません。\n\n【重要】入金確認前に部品を送らないでください。";
    }
    $customerHtml = '<pre style="font-family:Meiryo,sans-serif;white-space:pre-wrap;">' . htmlspecialchars($customerPlain, ENT_QUOTES, 'UTF-8') . '</pre>';
    orders_send_phpmailer(
        $config,
        $order['email'],
        '【櫻井鉄工所】黒染めのお申し込みを受け付けました（' . $order['order_number'] . '）',
        $customerHtml,
        $customerPlain,
        $notify
    );
}

function orders_notify_status_change(array $config, array $order, array $service, string $newStatus): void
{
    if ((orders_get_setting('status_change_email_enabled', '1') ?? '1') !== '1') {
        return;
    }
    $labels = orders_status_labels();
    $label = $labels[$newStatus] ?? $newStatus;
    $plain = "受付番号: {$order['order_number']}\nステータスが「{$label}」に更新されました。\n\n櫻井鉄工所\n0289-62-0511（平日8:00〜17:00）";
    $html = '<p style="font-family:Meiryo,sans-serif;">' . nl2br(htmlspecialchars($plain, ENT_QUOTES, 'UTF-8')) . '</p>';
    orders_send_phpmailer(
        $config,
        $order['email'],
        '【櫻井鉄工所】申込状況の更新（' . $order['order_number'] . '）',
        $html,
        $plain,
        orders_get_setting('order_notify_email', '') ?? ''
    );
}

function orders_status_labels(): array
{
    return [
        'received' => '受付',
        'reviewing' => '確認中（見積中）',
        'confirmed' => '確定',
        'in_progress' => '作業中',
        'completed' => '完了',
        'delivered' => '発送済・引渡済',
        'cancelled' => 'キャンセル',
    ];
}