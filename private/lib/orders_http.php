<?php

function orders_json_headers(): void
{
    header('Content-Type: application/json; charset=UTF-8');
}

function orders_json_error(int $code, string $error, string $message): void
{
    orders_json_headers();
    http_response_code($code);
    echo json_encode(['ok' => false, 'error' => $error, 'message' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function orders_json_ok(array $payload = []): void
{
    orders_json_headers();
    echo json_encode(array_merge(['ok' => true], $payload), JSON_UNESCAPED_UNICODE);
    exit;
}

function orders_read_json_body(): array
{
    $raw = file_get_contents('php://input');
    if ($raw === false || trim($raw) === '') {
        return [];
    }
    $data = json_decode($raw, true);
    return is_array($data) ? $data : [];
}