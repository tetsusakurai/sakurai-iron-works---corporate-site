<?php

require_once __DIR__ . '/db.php';

function orders_issue_submit_token(PDO $pdo): string
{
    $token = bin2hex(random_bytes(16));
    $now = (new DateTimeImmutable('now', new DateTimeZone('Asia/Tokyo')))->format('Y-m-d H:i:s');
    $stmt = $pdo->prepare('INSERT INTO order_submit_tokens (token, created_at) VALUES (?, ?)');
    $stmt->execute([$token, $now]);
    return $token;
}

/** トークンを消費（二重送信防止）。失敗時は false */
function orders_consume_submit_token(PDO $pdo, string $token): bool
{
    $token = trim($token);
    if ($token === '' || strlen($token) > 64) {
        return false;
    }
    $stmt = $pdo->prepare('DELETE FROM order_submit_tokens WHERE token = ? LIMIT 1');
    $stmt->execute([$token]);
    return $stmt->rowCount() === 1;
}