<?php

function contact_parse_post_max_bytes(): int
{
    $val = ini_get('post_max_size');
    if ($val === false || $val === '') {
        return 8 * 1024 * 1024;
    }
    $val = trim((string) $val);
    $unit = strtolower(substr($val, -1));
    $num = (int) $val;
    return match ($unit) {
        'g' => $num * 1024 * 1024 * 1024,
        'm' => $num * 1024 * 1024,
        'k' => $num * 1024,
        default => $num,
    };
}

function contact_check_payload_size(): void
{
  $length = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
  if ($length <= 0) {
      return;
  }
  $maxPost = contact_parse_post_max_bytes();
  if ($length > $maxPost) {
      contact_write_log('reject', 'payload_too_large', 0, 0, 'payload_size');
      contact_json_error(413, 'payload_too_large', 'ファイルの合計サイズが大きすぎます（10MB以内）。');
  }
  if ($length > CONTACT_MAX_TOTAL_BYTES + 65536 && empty($_POST) && empty($_FILES)) {
      contact_write_log('reject', 'payload_too_large', 0, 0, 'empty_post');
      contact_json_error(413, 'payload_too_large', 'ファイルの合計サイズが大きすぎます（10MB以内）。');
  }
}

function contact_check_origin(array $config): void
{
    $allowed = $config['allowed_origins'] ?? [];
    if (!is_array($allowed) || $allowed === []) {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }

    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin !== '') {
        if (!in_array($origin, $allowed, true)) {
            contact_write_log('reject', 'forbidden', 0, 0, 'origin');
            contact_json_error(403, 'forbidden', '送信できませんでした。ページを再読み込みしてお試しください。');
        }
        return;
    }

    $referer = $_SERVER['HTTP_REFERER'] ?? '';
    if ($referer === '') {
        return;
    }
    $refHost = parse_url($referer, PHP_URL_SCHEME) . '://' . parse_url($referer, PHP_URL_HOST);
    $refPort = parse_url($referer, PHP_URL_PORT);
    if ($refPort) {
        $refHost .= ':' . $refPort;
    }
    if (!in_array($refHost, $allowed, true)) {
        contact_write_log('reject', 'forbidden', 0, 0, 'referer');
        contact_json_error(403, 'forbidden', '送信できませんでした。ページを再読み込みしてお試しください。');
    }
}

/** @return array{company:string,name:string,email:string,message:string} */
function contact_parse_and_validate_fields(): array
{
    $company = contact_strip_newlines(trim((string) filter_input(INPUT_POST, 'company', FILTER_UNSAFE_RAW) ?? ''));
    $name = contact_strip_newlines(trim((string) filter_input(INPUT_POST, 'name', FILTER_UNSAFE_RAW) ?? ''));
    $emailRaw = trim((string) filter_input(INPUT_POST, 'email', FILTER_UNSAFE_RAW) ?? '');
    $email = filter_var($emailRaw, FILTER_VALIDATE_EMAIL);
    $message = trim((string) filter_input(INPUT_POST, 'message', FILTER_UNSAFE_RAW) ?? '');

    if ($name === '' || !$email || $message === '') {
        contact_json_error(400, 'invalid_params', '必須項目を入力してください。');
    }

    if (mb_strlen($company) > CONTACT_MAX_COMPANY_LEN) {
        contact_json_error(400, 'invalid_params', '会社名が長すぎます。');
    }
    if (mb_strlen($name) > CONTACT_MAX_NAME_LEN) {
        contact_json_error(400, 'invalid_params', 'お名前が長すぎます。');
    }
    if (strlen($email) > CONTACT_MAX_EMAIL_LEN) {
        contact_json_error(400, 'invalid_params', 'メールアドレスが長すぎます。');
    }
    if (mb_strlen($message) > CONTACT_MAX_MESSAGE_LEN) {
        contact_json_error(400, 'invalid_params', 'お問い合わせ内容が長すぎます。');
    }

    return [
        'company' => $company,
        'name' => $name,
        'email' => (string) $email,
        'message' => $message,
    ];
}

function contact_check_honeypot(): void
{
    $trap = trim((string) filter_input(INPUT_POST, 'fax_ext', FILTER_UNSAFE_RAW) ?? '');
    if ($trap !== '') {
        contact_write_log('reject', 'spam', 0, 0, 'honeypot');
        contact_json_error(400, 'send_failed', '送信できませんでした。お電話（0289-62-0511）にてご連絡ください。');
    }
}

function contact_check_form_time(): void
{
    $formTime = filter_input(INPUT_POST, 'form_time', FILTER_VALIDATE_INT);
    if ($formTime === false || $formTime === null) {
        contact_json_error(400, 'invalid_params', '送信できませんでした。ページを再読み込みしてお試しください。');
    }
    $formTime = (int) $formTime;
    $now = (int) floor(microtime(true) * 1000);
    $elapsedSec = ($now - $formTime) / 1000;

    if ($elapsedSec < CONTACT_FORM_TIME_MIN_SEC) {
        contact_write_log('reject', 'spam', 0, 0, 'form_time_fast');
        contact_json_error(400, 'send_failed', '送信できませんでした。しばらくしてから再度お試しください。');
    }
    if ($elapsedSec > CONTACT_FORM_TIME_MAX_SEC) {
        contact_write_log('reject', 'form_expired', 0, 0, 'form_time_expired');
        contact_json_error(400, 'form_expired', '時間が経過しました。ページを再読み込みしてから送信してください。');
    }
}

function contact_count_urls(string $text): int
{
    $count = preg_match_all('/https?:\/\/|www\./i', $text);
    return $count === false ? 0 : $count;
}

function contact_check_content_rules(array $fields): void
{
    $combined = $fields['company'] . $fields['name'] . $fields['message'];
    if (contact_count_urls($combined) > CONTACT_MAX_URLS) {
        contact_write_log('reject', 'spam', 0, 0, 'too_many_urls');
        contact_json_error(400, 'send_failed', '送信できませんでした。お電話にてご連絡ください。');
    }

    if (CONTACT_REQUIRE_JAPANESE) {
        if (!preg_match('/[\x{3040}-\x{309F}\x{30A0}-\x{30FF}\x{4E00}-\x{9FFF}]/u', $fields['message'])) {
            contact_write_log('reject', 'spam', 0, 0, 'no_japanese');
            contact_json_error(400, 'send_failed', '送信できませんでした。お電話にてご連絡ください。');
        }
    }
}

function contact_check_rate_limit(array $config, string $email): void
{
    if (!contact_ensure_data_dir()) {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
    }

    $secret = $config['hmac_secret'] ?? '';
    $ip = contact_client_ip();
    if ($ip === '') {
        contact_write_log('reject', 'forbidden', 0, 0, 'no_ip');
        contact_json_error(403, 'forbidden', '送信できませんでした。');
    }

    $keys = [
        'ip:' . contact_ip_key($ip, $secret),
        'email:' . contact_email_key($email, $secret),
    ];

    $file = contact_data_dir() . '/ratelimit.json';
    $now = time();
    $window = CONTACT_RATE_LIMIT_WINDOW;
    $max = CONTACT_RATE_LIMIT_MAX;

    $fp = fopen($file, 'c+');
    if ($fp === false) {
        contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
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

        if (count($data) > 5000) {
            uasort($data, static fn ($a, $b) => max($a ?: [0]) <=> max($b ?: [0]));
            $data = array_slice($data, -4000, null, true);
        }

        foreach ($keys as $key) {
            $entries = $data[$key] ?? [];
            if (count($entries) >= $max) {
                flock($fp, LOCK_UN);
                fclose($fp);
                contact_write_log('reject', 'too_many_requests', 0, 0, 'rate_limit');
                contact_json_error(429, 'too_many_requests', '送信回数の上限です。しばらくしてから、またはお電話（0289-62-0511）でご連絡ください。');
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