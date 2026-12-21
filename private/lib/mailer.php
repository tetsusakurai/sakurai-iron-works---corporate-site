<?php

/**
 * @param list<array{tmp_name:string,safe_name:string,mime:string,size:int}> $attachments
 */
function contact_send_mail(array $config, array $fields, array $attachments): void
{
    $phpmailerDir = dirname(__DIR__, 2) . '/public/api/phpmailer/src';
    if (!is_file($phpmailerDir . '/PHPMailer.php')) {
        contact_json_error(500, 'phpmailer_not_found', 'メール送信の準備ができていません。お電話にてご連絡ください。');
    }
    require_once $phpmailerDir . '/Exception.php';
    require_once $phpmailerDir . '/PHPMailer.php';
    require_once $phpmailerDir . '/SMTP.php';

    $smtp = $config['smtp'] ?? [];
    $mailCfg = $config['mail'] ?? [];

    $to = $mailCfg['to'] ?? '';
    $from = $mailCfg['from'] ?? '';
    $fromName = $mailCfg['from_name'] ?? '櫻井鉄工所';
    $subject = $mailCfg['subject'] ?? '【HP】お問い合わせ';

    $company = $fields['company'];
    $name = $fields['name'];
    $email = $fields['email'];
    $message = $fields['message'];

    $now = date('Y-m-d H:i:s');
    $ip = contact_client_ip();

    $attachmentLines = '';
    $attachmentHtml = '';
    if ($attachments !== []) {
        $attachmentLines = "\n添付ファイル:\n";
        $attachmentHtml = '<h3 style="color:#1a1a1a;font-size:16px;margin:20px 0 10px;">添付ファイル</h3><ul style="margin:0;padding-left:20px;">';
        foreach ($attachments as $a) {
            $sizeKb = round($a['size'] / 1024, 1);
            $safe = htmlspecialchars($a['safe_name'], ENT_QUOTES, 'UTF-8');
            $attachmentLines .= "- {$a['safe_name']} ({$sizeKb} KB)\n";
            $attachmentHtml .= "<li>{$safe} ({$sizeKb} KB)</li>";
        }
        $attachmentHtml .= '</ul>';
    }

    $bodyPlain = '';
    if ($company !== '') {
        $bodyPlain .= "会社名: {$company}\n";
    }
    $bodyPlain .= <<<EOT
お名前: {$name}
メールアドレス: {$email}

お問い合わせ内容:
{$message}
{$attachmentLines}
------------------------------
受付ID: homepage-contact
受付日時: {$now}
送信IP: {$ip}
EOT;

    $companyHtml = $company !== '' ? htmlspecialchars($company, ENT_QUOTES, 'UTF-8') : '（未入力）';
    $nameHtml = htmlspecialchars($name, ENT_QUOTES, 'UTF-8');
    $emailHtml = htmlspecialchars($email, ENT_QUOTES, 'UTF-8');
    $messageHtml = nl2br(htmlspecialchars($message, ENT_QUOTES, 'UTF-8'));
    $nowHtml = htmlspecialchars($now, ENT_QUOTES, 'UTF-8');
    $ipHtml = htmlspecialchars($ip, ENT_QUOTES, 'UTF-8');

    $bodyHtml = <<<EOT
<!DOCTYPE html>
<html lang="ja">
<head><meta charset="UTF-8"></head>
<body style="font-family:Meiryo,sans-serif;line-height:1.6;color:#333;background:#f5f5f5;padding:20px;">
<div style="max-width:600px;margin:0 auto;background:#fff;border-radius:8px;overflow:hidden;">
<div style="background:#1a1a1a;color:#fff;padding:24px;text-align:center;">
<h1 style="margin:0;font-size:22px;">櫻井鉄工所</h1>
<p style="margin:8px 0 0;font-size:13px;opacity:.9;">お問い合わせフォーム</p>
</div>
<div style="padding:24px;">
<table style="width:100%;border-collapse:collapse;margin-bottom:16px;">
<tr><td style="padding:10px;background:#f8f9fa;border:1px solid #e0e0e0;font-weight:bold;width:110px;">会社名</td><td style="padding:10px;border:1px solid #e0e0e0;">{$companyHtml}</td></tr>
<tr><td style="padding:10px;background:#f8f9fa;border:1px solid #e0e0e0;font-weight:bold;">お名前</td><td style="padding:10px;border:1px solid #e0e0e0;">{$nameHtml}</td></tr>
<tr><td style="padding:10px;background:#f8f9fa;border:1px solid #e0e0e0;font-weight:bold;">メール</td><td style="padding:10px;border:1px solid #e0e0e0;"><a href="mailto:{$emailHtml}">{$emailHtml}</a></td></tr>
</table>
<h3 style="font-size:16px;border-bottom:1px solid #e0e0e0;padding-bottom:6px;">お問い合わせ内容</h3>
<div style="padding:12px;background:#f8f9fa;border-left:4px solid #1a1a1a;">{$messageHtml}</div>
{$attachmentHtml}
<p style="margin-top:24px;font-size:12px;color:#666;">受付日時: {$nowHtml}<br>送信IP: {$ipHtml}</p>
</div>
</div>
</body>
</html>
EOT;

    $mail = new \PHPMailer\PHPMailer\PHPMailer(true);

    try {
        $mail->isSMTP();
        $mail->Host = $smtp['host'] ?? '';
        $mail->SMTPAuth = true;
        $mail->Username = $smtp['username'] ?? '';
        $mail->Password = $smtp['password'] ?? '';
        $mail->SMTPSecure = $smtp['secure'] ?? 'tls';
        $mail->Port = (int) ($smtp['port'] ?? 587);
        $mail->CharSet = 'UTF-8';
        $mail->Encoding = 'base64';
        $mail->SMTPDebug = 0;

        $mail->setFrom($from, $fromName);
        $mail->addAddress($to);
        $mail->addReplyTo($email, $name);

        foreach ($attachments as $a) {
            $mail->addAttachment($a['tmp_name'], $a['safe_name'], 'base64', $a['mime']);
        }

        $mail->Subject = $subject;
        $mail->isHTML(true);
        $mail->Body = $bodyHtml;
        $mail->AltBody = $bodyPlain;

        $mail->send();
    } catch (\PHPMailer\PHPMailer\Exception $e) {
        contact_write_log('fail', 'send_failed', count($attachments), array_sum(array_column($attachments, 'size')));
        contact_json_error(500, 'send_failed', 'メール送信に失敗しました。しばらくしてから再度お試しください。');
    }
}