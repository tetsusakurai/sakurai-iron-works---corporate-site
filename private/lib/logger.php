<?php

function contact_write_log(string $result, ?string $errorCode = null, int $attachmentCount = 0, int $totalBytes = 0, ?string $spamReason = null): void
{
    if (!contact_ensure_data_dir()) {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }

    $config = contact_load_config();
    $secret = $config['hmac_secret'] ?? '';
    if ($secret === '' || $secret === 'CHANGE_THIS_TO_A_LONG_RANDOM_SECRET_STRING') {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }

    $ip = contact_client_ip();
    $ipHmac = $ip !== '' ? contact_ip_key($ip, $secret) : 'no-ip';

    $parts = [
        date('Y-m-d H:i:s'),
        'result=' . $result,
    ];
    if ($errorCode !== null) {
        $parts[] = 'error=' . $errorCode;
    }
    if ($spamReason !== null) {
        $parts[] = 'spam=' . $spamReason;
    }
    $parts[] = 'attachments=' . $attachmentCount;
    $parts[] = 'bytes=' . $totalBytes;
    $parts[] = 'ip_hmac=' . substr($ipHmac, 0, 16);

    $line = implode(' | ', $parts) . "\n";
    $file = contact_data_dir() . '/contact_log.txt';

    if (is_file($file) && filesize($file) > 1024 * 1024) {
        @rename($file, $file . '.' . date('Ymd-His') . '.old');
    }

    if (@file_put_contents($file, $line, FILE_APPEND | LOCK_EX) === false) {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }
}