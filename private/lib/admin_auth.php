<?php

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/orders_http.php';

function orders_admin_session_start(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        return;
    }
    $config = contact_load_config();
    $name = $config['admin']['session_name'] ?? 'sakurai_admin';
    session_name($name);
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Strict',
    ]);
    session_start();
}

function orders_admin_is_logged_in(): bool
{
    orders_admin_session_start();
    return !empty($_SESSION['admin_logged_in']);
}

function orders_admin_require_login(): void
{
    if (!orders_admin_is_logged_in()) {
        orders_json_error(401, 'unauthorized', 'ログインが必要です。');
    }
}

function orders_admin_login(string $password): bool
{
    orders_admin_session_start();
    $config = contact_load_config();
    $hash = $config['admin']['password_hash'] ?? '';
    if ($hash === '' || !password_verify($password, $hash)) {
        return false;
    }
    session_regenerate_id(true);
    $_SESSION['admin_logged_in'] = true;
    $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    return true;
}

function orders_admin_logout(): void
{
    orders_admin_session_start();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']);
    }
    session_destroy();
}