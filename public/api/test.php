<?php
header('Content-Type: application/json; charset=UTF-8');
echo json_encode([
    'ok' => true,
    'message' => 'PHP is working!',
    'php_version' => phpversion(),
    'mb_send_mail_available' => function_exists('mb_send_mail'),
    'timestamp' => date('Y-m-d H:i:s')
]);





