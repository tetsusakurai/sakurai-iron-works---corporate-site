<?php

require_once __DIR__ . '/orders_http.php';
require_once __DIR__ . '/admin_auth.php';

function orders_csrf_ensure_token(): string
{
    orders_admin_session_start();
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['csrf_token'];
}

function orders_csrf_token(): string
{
    return orders_csrf_ensure_token();
}

function orders_csrf_validate(?string $token): void
{
    orders_admin_session_start();
    $expected = $_SESSION['csrf_token'] ?? '';
    if ($expected === '' || $token === null || !hash_equals($expected, $token)) {
        orders_json_error(403, 'csrf_invalid', '操作の有効期限が切れました。ページを再読み込みしてください。');
    }
}

function orders_csrf_from_request(): ?string
{
    $h = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    if (is_string($h) && $h !== '') {
        return $h;
    }
    $body = orders_read_json_body();
    if (!empty($body['csrf_token']) && is_string($body['csrf_token'])) {
        return $body['csrf_token'];
    }
    return null;
}