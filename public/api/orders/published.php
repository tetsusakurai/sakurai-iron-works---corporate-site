<?php

mb_internal_encoding('UTF-8');
require_once dirname(__DIR__, 3) . '/private/lib/orders_http.php';
require_once dirname(__DIR__, 3) . '/private/lib/services_repo.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    orders_json_error(405, 'method_not_allowed', '許可されていないメソッドです。');
}

try {
    $rows = orders_list_services(true);
    $published = array_map(function ($row) {
        return [
            'slug' => $row['slug'],
            'name' => $row['name'],
            'navLabel' => $row['nav_label'] ?: 'オンライン受注',
            'navEnLabel' => $row['nav_en_label'] ?: 'ONLINE ORDER',
        ];
    }, $rows);
    orders_json_ok(['services' => $published]);
} catch (Throwable $e) {
    orders_json_error(503, 'server_error', '一覧を取得できません。');
}