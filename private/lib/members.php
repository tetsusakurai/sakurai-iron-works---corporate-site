<?php

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/orders_http.php';
require_once __DIR__ . '/db.php';

function members_session_start(): void
{
    if (session_status() === PHP_SESSION_ACTIVE) {
        // 管理画面セッションが先に始まっている場合はそのまま使う
        return;
    }
    try {
        $config = contact_load_config();
    } catch (Throwable $e) {
        $config = [];
    }
    $name = $config['member']['session_name'] ?? 'sakurai_member_session';
    session_name(is_string($name) && $name !== '' ? $name : 'sakurai_member_session');
    session_set_cookie_params([
        'lifetime' => 0,
        'path' => '/',
        'secure' => !empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off',
        'httponly' => true,
        'samesite' => 'Lax',
    ]);
    session_start();
}

function members_csrf_token(): string
{
    members_session_start();
    if (empty($_SESSION['member_csrf_token'])) {
        $_SESSION['member_csrf_token'] = bin2hex(random_bytes(32));
    }
    return (string) $_SESSION['member_csrf_token'];
}

function members_csrf_validate(): void
{
    members_session_start();
    $token = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? null;
    $expected = $_SESSION['member_csrf_token'] ?? '';
    if ($expected === '' || !is_string($token) || !hash_equals($expected, $token)) {
        orders_json_error(403, 'csrf_invalid', '操作の有効期限が切れました。ページを再読み込みしてください。');
    }
}

function members_normalize_email(string $email): string
{
    return mb_strtolower(trim($email));
}

/** ログイン中会員（未ログイン・テーブル未適用時は null） */
function members_current(): ?array
{
    members_session_start();
    $id = (int) ($_SESSION['member_id'] ?? 0);
    if ($id <= 0) {
        return null;
    }
    try {
        $stmt = orders_db()->prepare(
            'SELECT id, email, company_name, contact_person, phone, shipping_address,
                    invoice_payment_allowed, created_at
             FROM members WHERE id = ? LIMIT 1'
        );
        $stmt->execute([$id]);
        $row = $stmt->fetch();
    } catch (Throwable $e) {
        return null;
    }
    if (!$row) {
        unset($_SESSION['member_id']);
        return null;
    }
    return $row;
}

function members_public(array $row): array
{
    return [
        'id' => (int) $row['id'],
        'email' => (string) $row['email'],
        'companyName' => $row['company_name'] ?? '',
        'contactPerson' => (string) ($row['contact_person'] ?? ''),
        'phone' => (string) ($row['phone'] ?? ''),
        'shippingAddress' => (string) ($row['shipping_address'] ?? ''),
        'invoicePaymentAllowed' => !empty($row['invoice_payment_allowed']),
    ];
}

function members_login_session(int $memberId): void
{
    members_session_start();
    session_regenerate_id(true);
    $_SESSION['member_id'] = $memberId;
    $_SESSION['member_csrf_token'] = bin2hex(random_bytes(32));
}

function members_logout(): void
{
    members_session_start();
    $_SESSION = [];
    if (ini_get('session.use_cookies')) {
        $p = session_get_cookie_params();
        setcookie(session_name(), '', time() - 42000, $p['path'], $p['domain'] ?? '', $p['secure'], $p['httponly']);
    }
    session_destroy();
}

function members_site_origin(array $config): string
{
    $origins = $config['allowed_origins'] ?? [];
    if (is_array($origins) && !empty($origins[0]) && is_string($origins[0])) {
        return rtrim($origins[0], '/');
    }
    return 'https://sakurai-tekko.jp';
}
