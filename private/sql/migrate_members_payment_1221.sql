-- 会員登録・クレカ決済（Stripe）・請求書払い（2026-12-21）
-- 既存本番DBに後付け適用できる形。再実行しても壊れない（存在確認付き）。
-- 適用: phpMyAdmin で対象DBを選択し、このファイルをインポートする。

SET NAMES utf8mb4;
SET time_zone = '+09:00';

CREATE TABLE IF NOT EXISTS members (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  email VARCHAR(255) NOT NULL COMMENT 'ログイン用（小文字で保存）',
  password_hash VARCHAR(255) NOT NULL,
  company_name VARCHAR(255) DEFAULT NULL,
  contact_person VARCHAR(128) NOT NULL COMMENT '担当者名',
  phone VARCHAR(64) NOT NULL,
  shipping_address TEXT NOT NULL COMMENT '返送先住所',
  invoice_payment_allowed TINYINT(1) NOT NULL DEFAULT 0 COMMENT '請求書払い可（管理画面で設定）',
  last_login_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_members_email (email)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS member_password_resets (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  member_id BIGINT UNSIGNED NOT NULL,
  token_hash CHAR(64) NOT NULL COMMENT 'トークンのSHA-256（平文は保存しない）',
  expires_at DATETIME NOT NULL,
  used_at DATETIME DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_member_password_resets_token (token_hash),
  KEY idx_member_password_resets_member (member_id),
  CONSTRAINT fk_member_password_resets_member FOREIGN KEY (member_id) REFERENCES members (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- orders への列追加（存在確認付き。MySQL / MariaDB 両対応）
SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'member_id');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN member_id BIGINT UNSIGNED DEFAULT NULL COMMENT ''会員申込の場合の会員ID'' AFTER service_id',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'payment_method');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN payment_method VARCHAR(32) NOT NULL DEFAULT ''bank_transfer'' COMMENT ''invoice/card/bank_transfer/cash'' AFTER delivery_method',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'payment_status');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN payment_status VARCHAR(32) NOT NULL DEFAULT ''unpaid'' COMMENT ''unpaid/invoiced/paid'' AFTER payment_method',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'stripe_checkout_session_id');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN stripe_checkout_session_id VARCHAR(255) DEFAULT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'stripe_payment_link_url');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN stripe_payment_link_url TEXT DEFAULT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'stripe_payment_intent_id');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN stripe_payment_intent_id VARCHAR(255) DEFAULT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @col := (SELECT COUNT(*) FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND COLUMN_NAME = 'paid_at');
SET @sql := IF(@col = 0,
  'ALTER TABLE orders ADD COLUMN paid_at DATETIME DEFAULT NULL',
  'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'idx_orders_member');
SET @sql := IF(@idx = 0, 'ALTER TABLE orders ADD KEY idx_orders_member (member_id)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;

SET @idx := (SELECT COUNT(*) FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = DATABASE() AND TABLE_NAME = 'orders' AND INDEX_NAME = 'idx_orders_stripe_session');
SET @sql := IF(@idx = 0, 'ALTER TABLE orders ADD KEY idx_orders_stripe_session (stripe_checkout_session_id)', 'SELECT 1');
PREPARE stmt FROM @sql; EXECUTE stmt; DEALLOCATE PREPARE stmt;
