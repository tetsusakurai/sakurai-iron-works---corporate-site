-- レビュー反映（2026-12-21）: 既存DBへの後付け用
-- 未適用の列のみ追加する場合は public/api/orders-migrate-once.php（トークン保護）を推奨

SET NAMES utf8mb4;

CREATE TABLE IF NOT EXISTS order_submit_tokens (
  token CHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (token),
  KEY idx_order_submit_tokens_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

ALTER TABLE orders
  ADD COLUMN mail_failed TINYINT(1) NOT NULL DEFAULT 0 COMMENT '通知メール送信失敗' AFTER ip_key;

ALTER TABLE orders
  ADD COLUMN submit_token VARCHAR(64) DEFAULT NULL COMMENT '二重送信防止' AFTER mail_failed;

ALTER TABLE orders
  ADD COLUMN contact_person VARCHAR(128) DEFAULT NULL COMMENT '担当者名（任意）' AFTER company_name;

ALTER TABLE orders
  MODIFY COLUMN material VARCHAR(128) DEFAULT NULL,
  MODIFY COLUMN dim_length_mm INT UNSIGNED DEFAULT NULL,
  MODIFY COLUMN dim_width_mm INT UNSIGNED DEFAULT NULL,
  MODIFY COLUMN dim_height_mm INT UNSIGNED DEFAULT NULL,
  MODIFY COLUMN weight_kg DECIMAL(8,2) DEFAULT NULL;

ALTER TABLE orders
  ADD UNIQUE KEY uq_orders_submit_token (submit_token);