<?php

declare(strict_types=1);

mb_internal_encoding('UTF-8');
header('Content-Type: text/plain; charset=UTF-8');

$EXPECTED = '__MIGRATE_TOKEN__';

if (($_GET['token'] ?? '') !== $EXPECTED) {
    http_response_code(404);
    exit('Not found');
}

$lib = dirname(__DIR__, 2) . '/private/lib';
require_once $lib . '/bootstrap.php';
require_once $lib . '/db.php';

function migrate_try(PDO $pdo, string $sql): void
{
    try {
        $pdo->exec($sql);
        echo "OK: " . strtok($sql, "\n") . "\n";
    } catch (PDOException $e) {
        $msg = $e->getMessage();
        if (str_contains($msg, 'Duplicate column') || str_contains($msg, 'Duplicate key name') || str_contains($msg, 'already exists')) {
            echo "SKIP (already applied): " . strtok($sql, "\n") . "\n";
            return;
        }
        throw $e;
    }
}

try {
    $pdo = orders_db();
    migrate_try($pdo, <<<'SQL'
CREATE TABLE IF NOT EXISTS order_submit_tokens (
  token CHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (token),
  KEY idx_order_submit_tokens_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
SQL);

    migrate_try($pdo, "ALTER TABLE orders ADD COLUMN mail_failed TINYINT(1) NOT NULL DEFAULT 0 COMMENT '通知メール送信失敗' AFTER ip_key");
    migrate_try($pdo, "ALTER TABLE orders ADD COLUMN submit_token VARCHAR(64) DEFAULT NULL COMMENT '二重送信防止' AFTER mail_failed");
    migrate_try($pdo, "ALTER TABLE orders ADD COLUMN contact_person VARCHAR(128) DEFAULT NULL COMMENT '担当者名（任意）' AFTER company_name");
    migrate_try($pdo, 'ALTER TABLE orders
      MODIFY COLUMN material VARCHAR(128) DEFAULT NULL,
      MODIFY COLUMN dim_length_mm INT UNSIGNED DEFAULT NULL,
      MODIFY COLUMN dim_width_mm INT UNSIGNED DEFAULT NULL,
      MODIFY COLUMN dim_height_mm INT UNSIGNED DEFAULT NULL,
      MODIFY COLUMN weight_kg DECIMAL(8,2) DEFAULT NULL');
    migrate_try($pdo, 'ALTER TABLE orders ADD UNIQUE KEY uq_orders_submit_token (submit_token)');

    migrate_try($pdo, <<<'SQL'
ALTER TABLE services
  ADD COLUMN price_per_kg_yen INT UNSIGNED NOT NULL DEFAULT 0
  COMMENT 'Web見積用kg単価（税別）、0=未設定'
  AFTER min_price_yen
SQL);
    migrate_try($pdo, <<<'SQL'
UPDATE services SET
  max_length_mm = 850,
  max_width_mm = 850,
  max_height_mm = 1000,
  max_weight_kg = 5.00,
  price_per_kg_yen = 800
WHERE slug = 'kurozome'
SQL);

    migrate_try($pdo, <<<'SQL'
INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('pickup_rush_enabled', '1'),
  ('pickup_rush_surcharge_percent', '50')
ON DUPLICATE KEY UPDATE setting_key = setting_key
SQL);

    $leadPlus2 = $pdo->query(
        "SELECT setting_value FROM app_settings WHERE setting_key = 'lead_business_days_plus2_applied' LIMIT 1"
    )->fetch();
    if (!$leadPlus2) {
        migrate_try($pdo, 'UPDATE services SET standard_lead_business_days = standard_lead_business_days + 2');
        migrate_try($pdo, <<<'SQL'
UPDATE app_settings
SET setting_value = CAST(CAST(setting_value AS UNSIGNED) + 2 AS CHAR)
WHERE setting_key = 'shipping_inbound_business_days'
SQL);
        migrate_try($pdo, <<<'SQL'
INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('lead_business_days_plus2_applied', '1')
ON DUPLICATE KEY UPDATE setting_value = '1'
SQL);
        echo "OK: standard_lead +2 / shipping_inbound +2\n";
    } else {
        echo "SKIP (already applied): lead_business_days_plus2\n";
    }

    echo "\nMigration finished.\n";
} catch (Throwable $e) {
    http_response_code(500);
    echo 'Migration failed: ' . $e->getMessage() . "\n";
    exit(1);
}