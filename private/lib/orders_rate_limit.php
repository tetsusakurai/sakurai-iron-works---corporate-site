<?php

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/policy.php';
require_once __DIR__ . '/logger.php';
require_once __DIR__ . '/orders_http.php';

/**
 * 申込API用レート制限（IP・メール）。contact_check_rate_limit と同じ窓・上限を使用。
 */
function orders_check_rate_limit(array $config, string $email): void
{
    if (!contact_ensure_data_dir()) {
        orders_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }

    $secret = $config['hmac_secret'] ?? '';
    $ip = contact_client_ip();
    if ($ip === '') {
        contact_write_log('reject', 'forbidden', 0, 0, 'no_ip');
        orders_json_error(403, 'forbidden', '送信できませんでした。');
    }

    $keys = [
        'order_ip:' . contact_ip_key($ip, $secret),
        'order_email:' . contact_email_key($email, $secret),
    ];

    orders_rate_limit_keys(
        $keys,
        'too_many_requests',
        '送信回数の上限です。しばらくしてから、またはお電話（0289-62-0511）でご連絡ください。',
        CONTACT_RATE_LIMIT_WINDOW,
        CONTACT_RATE_LIMIT_MAX
    );
}

/**
 * 管理画面ログイン試行のレート制限
 */
function orders_check_admin_login_rate_limit(array $config): void
{
    if (!contact_ensure_data_dir()) {
        orders_json_error(503, 'server_misconfigured', 'ログインできません。');
    }
    $secret = $config['hmac_secret'] ?? '';
    $ip = contact_client_ip();
    if ($ip === '') {
        orders_json_error(403, 'forbidden', 'ログインできません。');
    }
    $keys = ['admin_login:' . contact_ip_key($ip, $secret)];
    orders_rate_limit_keys($keys, 'too_many_login_attempts', '試行回数が多すぎます。しばらくしてから再度お試しください。', 900, 10);
}

/**
 * @param list<string> $keys
 */
function orders_rate_limit_keys(array $keys, string $errorCode, string $message, int $window = 3600, int $max = 5): void
{
    $file = contact_data_dir() . '/ratelimit.json';
    $now = time();

    $fp = fopen($file, 'c+');
    if ($fp === false) {
        orders_json_error(503, 'server_misconfigured', '一時的に送信できません。');
    }

    try {
        if (!flock($fp, LOCK_EX)) {
            throw new RuntimeException('lock');
        }

        $raw = stream_get_contents($fp);
        $data = is_string($raw) && $raw !== '' ? json_decode($raw, true) : [];
        if (!is_array($data)) {
            $data = [];
        }

        foreach ($data as $k => $entries) {
            if (!is_array($entries)) {
                unset($data[$k]);
                continue;
            }
            $data[$k] = array_values(array_filter($entries, static fn ($ts) => is_int($ts) && $ts > $now - $window));
            if ($data[$k] === []) {
                unset($data[$k]);
            }
        }

        foreach ($keys as $key) {
            $entries = $data[$key] ?? [];
            if (count($entries) >= $max) {
                flock($fp, LOCK_UN);
                fclose($fp);
                contact_write_log('reject', $errorCode, 0, 0, 'rate_limit');
                orders_json_error(429, $errorCode, $message);
            }
        }

        foreach ($keys as $key) {
            if (!isset($data[$key])) {
                $data[$key] = [];
            }
            $data[$key][] = $now;
        }

        ftruncate($fp, 0);
        rewind($fp);
        fwrite($fp, json_encode($data));
        fflush($fp);
        flock($fp, LOCK_UN);
    } finally {
        fclose($fp);
    }
}