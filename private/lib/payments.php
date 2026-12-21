<?php

require_once __DIR__ . '/bootstrap.php';
require_once __DIR__ . '/db.php';

function orders_payment_method_labels(): array
{
    return [
        'invoice' => '請求書払い（後払い・見積なし）',
        'card' => 'クレジットカード',
        'bank_transfer' => '銀行振込（前払い）',
        'cash' => '持込時現金',
    ];
}

function orders_payment_status_labels(): array
{
    return [
        'unpaid' => '未払い',
        'invoiced' => '請求済み',
        'paid' => '支払済み',
    ];
}

function stripe_config(array $config): array
{
    $stripe = $config['stripe'] ?? [];
    return is_array($stripe) ? $stripe : [];
}

/** secret_key が実キーらしく設定されているか（未設定・プレースホルダは false） */
function stripe_is_configured(array $config): bool
{
    $key = trim((string) (stripe_config($config)['secret_key'] ?? ''));
    return $key !== '' && !str_contains($key, 'REPLACE') && !str_contains($key, 'YOUR_');
}

function stripe_webhook_configured(array $config): bool
{
    $secret = trim((string) (stripe_config($config)['webhook_secret'] ?? ''));
    return $secret !== '' && !str_contains($secret, 'REPLACE') && !str_contains($secret, 'YOUR_');
}

/**
 * Stripe Checkout Session を作成する（ホスト型。カード情報は当社で扱わない）。
 * 金額は orders.confirmed_amount_yen（税込の請求総額）をそのまま使う。
 * @return array{id:string,url:string}
 */
function stripe_create_checkout_session(array $config, array $order): array
{
    if (!stripe_is_configured($config)) {
        throw new RuntimeException('stripe_not_configured');
    }
    $amount = (int) ($order['confirmed_amount_yen'] ?? 0);
    if ($amount <= 0) {
        throw new RuntimeException('amount_missing');
    }
    $stripe = stripe_config($config);
    $origin = 'https://sakurai-tekko.jp';
    $origins = $config['allowed_origins'] ?? [];
    if (is_array($origins) && !empty($origins[0]) && is_string($origins[0])) {
        $origin = rtrim($origins[0], '/');
    }
    $successUrl = trim((string) ($stripe['success_url'] ?? '')) ?: $origin . '/kurozome?payment=success';
    $cancelUrl = trim((string) ($stripe['cancel_url'] ?? '')) ?: $origin . '/kurozome?payment=cancel';

    $params = [
        'mode' => 'payment',
        'payment_method_types' => ['card'],
        'success_url' => $successUrl,
        'cancel_url' => $cancelUrl,
        'client_reference_id' => (string) $order['order_number'],
        'customer_email' => (string) $order['email'],
        'line_items' => [[
            'quantity' => 1,
            'price_data' => [
                'currency' => 'jpy',
                'unit_amount' => $amount,
                'product_data' => [
                    'name' => '黒染め加工（受付番号 ' . $order['order_number'] . '）',
                ],
            ],
        ]],
        'metadata' => [
            'order_id' => (string) $order['id'],
            'order_number' => (string) $order['order_number'],
        ],
    ];

    $body = http_build_query($params);
    $context = stream_context_create([
        'http' => [
            'method' => 'POST',
            'header' => implode("\r\n", [
                'Authorization: Bearer ' . trim((string) $stripe['secret_key']),
                'Content-Type: application/x-www-form-urlencoded',
                // 同じ申込・金額での二重作成を Stripe 側でも抑える
                'Idempotency-Key: order-' . $order['id'] . '-' . $amount . '-' . date('Ymd'),
            ]),
            'content' => $body,
            'timeout' => 20,
            'ignore_errors' => true,
        ],
    ]);
    $raw = @file_get_contents('https://api.stripe.com/v1/checkout/sessions', false, $context);
    if ($raw === false) {
        throw new RuntimeException('stripe_request_failed');
    }
    $data = json_decode($raw, true);
    if (!is_array($data) || empty($data['id']) || empty($data['url'])) {
        $msg = is_array($data) ? (string) ($data['error']['message'] ?? 'stripe_error') : 'stripe_error';
        throw new RuntimeException('stripe_api_error: ' . $msg);
    }
    return ['id' => (string) $data['id'], 'url' => (string) $data['url']];
}

/** Stripe Webhook 署名検証（t=...,v1=... 形式、許容ずれ300秒） */
function stripe_verify_webhook(string $payload, string $signatureHeader, string $secret): bool
{
    $timestamp = null;
    $signatures = [];
    foreach (explode(',', $signatureHeader) as $part) {
        $kv = explode('=', trim($part), 2);
        if (count($kv) !== 2) {
            continue;
        }
        if ($kv[0] === 't') {
            $timestamp = (int) $kv[1];
        } elseif ($kv[0] === 'v1') {
            $signatures[] = $kv[1];
        }
    }
    if ($timestamp === null || $signatures === [] || abs(time() - $timestamp) > 300) {
        return false;
    }
    $expected = hash_hmac('sha256', $timestamp . '.' . $payload, $secret);
    foreach ($signatures as $sig) {
        if (hash_equals($expected, $sig)) {
            return true;
        }
    }
    return false;
}
