<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';
require_once dirname(__DIR__, 3) . '/private/lib/payments.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

if (!orders_admin_is_logged_in()) {
    orders_json_ok(['authenticated' => false]);
}

try {
    $stripeConfigured = stripe_is_configured(contact_load_config());
} catch (Throwable $e) {
    $stripeConfigured = false;
}
orders_json_ok([
    'authenticated' => true,
    'csrfToken' => orders_csrf_token(),
    'stripeConfigured' => $stripeConfigured,
]);