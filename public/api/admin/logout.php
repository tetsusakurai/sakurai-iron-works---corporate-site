<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/csrf.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

orders_admin_require_login();
orders_csrf_validate(orders_csrf_from_request());
orders_admin_logout();
orders_json_ok();