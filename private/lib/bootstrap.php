<?php

function contact_private_root(): string
{
    return dirname(__DIR__);
}

/** ドキュメントルート（本番: public_html / 開発: public または dist） */
function contact_site_root(): string
{
    $root = dirname(contact_private_root());
    foreach (['public_html', 'public', 'dist'] as $name) {
        $dir = $root . DIRECTORY_SEPARATOR . $name;
        if (is_dir($dir)) {
            return $dir;
        }
    }
    return $root . DIRECTORY_SEPARATOR . 'public_html';
}

function contact_phpmailer_src_dir(): string
{
    return contact_site_root() . '/api/phpmailer/src';
}

function contact_load_config(): array
{
    $path = contact_private_root() . '/config.php';
    if (!is_readable($path)) {
        throw new RuntimeException('config_missing');
    }
    $config = require $path;
    if (!is_array($config)) {
        throw new RuntimeException('config_invalid');
    }
    return $config;
}

function contact_data_dir(): string
{
    return contact_private_root() . '/data';
}

function contact_ensure_data_dir(): bool
{
    $dir = contact_data_dir();
    if (is_dir($dir)) {
        return is_writable($dir);
    }
    return @mkdir($dir, 0700, true) && is_writable($dir);
}

function contact_json_error(int $code, string $error, string $message): void
{
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $error, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function contact_json_ok(): void
{
    echo json_encode(['ok' => true], JSON_UNESCAPED_UNICODE);
    exit;
}

function contact_strip_newlines(string $s): string
{
    return str_replace(["\0", "\r", "\n"], '', $s);
}

function contact_client_ip(): string
{
    $ip = $_SERVER['REMOTE_ADDR'] ?? '';
    return is_string($ip) ? trim($ip) : '';
}

function contact_ip_key(string $ip, string $secret): string
{
    if ($ip === '') {
        return '';
    }
    if (filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6)) {
        $parts = explode(':', $ip);
        $prefix = array_slice($parts, 0, 4);
        $ip = implode(':', $prefix) . '::/64';
    }
    return hash_hmac('sha256', $ip, $secret);
}

function contact_email_key(string $email, string $secret): string
{
    return hash_hmac('sha256', mb_strtolower(trim($email)), $secret);
}