<?php

mb_language('Japanese');
mb_internal_encoding('UTF-8');
header('Content-Type: application/json; charset=UTF-8');

$lib = dirname(__DIR__, 2) . '/private/lib';

require_once $lib . '/policy.php';
require_once $lib . '/bootstrap.php';
require_once $lib . '/logger.php';
require_once $lib . '/spam.php';
require_once $lib . '/attachments.php';
require_once $lib . '/mailer.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['ok' => false, 'error' => 'method_not_allowed'], JSON_UNESCAPED_UNICODE);
    exit;
}

try {
    $config = contact_load_config();
} catch (RuntimeException $e) {
    contact_json_error(503, 'server_misconfigured', '一時的に送信できません。お電話にてご連絡ください。');
}

@set_time_limit(60);

contact_check_payload_size();
contact_check_origin($config);
$fields = contact_parse_and_validate_fields();
contact_check_honeypot();
contact_check_form_time();
contact_check_rate_limit($config, $fields['email']);
contact_check_content_rules($fields);

$attachments = contact_normalize_and_validate_files();
$totalBytes = array_sum(array_column($attachments, 'size'));

contact_send_mail($config, $fields, $attachments);
contact_write_log('success', null, count($attachments), $totalBytes);
contact_json_ok();