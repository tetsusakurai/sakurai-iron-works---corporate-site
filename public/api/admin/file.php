<?php

require_once dirname(__DIR__, 3) . '/private/lib/admin_auth.php';
require_once dirname(__DIR__, 3) . '/private/lib/db.php';
require_once dirname(__DIR__, 3) . '/private/lib/order_uploads.php';

orders_admin_require_login();

$id = isset($_GET['id']) ? (int) $_GET['id'] : 0;
if ($id <= 0) {
    http_response_code(400);
    exit;
}

$stmt = orders_db()->prepare('SELECT order_id, stored_name, original_name, mime_type FROM order_files WHERE id = ? LIMIT 1');
$stmt->execute([$id]);
$file = $stmt->fetch();
if (!$file) {
    http_response_code(404);
    exit;
}

$path = orders_upload_dir() . '/' . (int) $file['order_id'] . '/' . $file['stored_name'];
if (!is_readable($path)) {
    http_response_code(404);
    exit;
}

header('X-Content-Type-Options: nosniff');
$mime = (string) $file['mime_type'];
header('Content-Type: ' . $mime);
$disposition = stripos($mime, 'application/pdf') === 0 ? 'attachment' : 'inline';
header('Content-Disposition: ' . $disposition . '; filename="' . rawurlencode($file['original_name']) . '"');
header('Content-Length: ' . (string) filesize($path));
readfile($path);
exit;