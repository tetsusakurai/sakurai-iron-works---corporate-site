<?php

require_once __DIR__ . '/bootstrap.php';

function orders_db(): PDO
{
    static $pdo = null;
    if ($pdo instanceof PDO) {
        return $pdo;
    }

    $config = contact_load_config();
    $db = $config['db'] ?? null;
    if (!is_array($db)) {
        throw new RuntimeException('db_config_missing');
    }

    $host = $db['host'] ?? 'localhost';
    $name = $db['database'] ?? '';
    $user = $db['username'] ?? '';
    $pass = $db['password'] ?? '';
    $charset = $db['charset'] ?? 'utf8mb4';

    if ($name === '' || $user === '') {
        throw new RuntimeException('db_config_invalid');
    }

    $dsn = "mysql:host={$host};dbname={$name};charset={$charset}";
    $pdo = new PDO($dsn, $user, $pass, [
        PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
        PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
        PDO::ATTR_EMULATE_PREPARES => false,
    ]);

    return $pdo;
}