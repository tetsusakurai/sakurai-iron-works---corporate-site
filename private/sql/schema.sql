-- 櫻井鉄工所 加工受注（MySQL）
-- 実行前に DB を作成し、config.php の接続情報を設定してください。

SET NAMES utf8mb4;
SET time_zone = '+09:00';

CREATE TABLE IF NOT EXISTS services (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  code VARCHAR(16) NOT NULL COMMENT '受付番号用略号',
  slug VARCHAR(64) NOT NULL,
  name VARCHAR(128) NOT NULL,
  tagline VARCHAR(255) DEFAULT NULL,
  nav_label VARCHAR(64) DEFAULT NULL COMMENT 'サイトナビ用の短い名称',
  nav_en_label VARCHAR(64) DEFAULT NULL,
  intro_html MEDIUMTEXT DEFAULT NULL,
  materials_note TEXT,
  max_length_mm INT UNSIGNED NOT NULL DEFAULT 1000,
  max_width_mm INT UNSIGNED NOT NULL DEFAULT 500,
  max_height_mm INT UNSIGNED NOT NULL DEFAULT 500,
  max_weight_kg DECIMAL(8,2) NOT NULL DEFAULT 20.00,
  min_price_yen INT UNSIGNED NOT NULL DEFAULT 3000,
  price_per_kg_yen INT UNSIGNED NOT NULL DEFAULT 0 COMMENT '概算見積用kg単価（税別）、0=未設定',
  standard_lead_business_days INT UNSIGNED NOT NULL DEFAULT 5,
  daily_order_limit INT UNSIGNED NOT NULL DEFAULT 5,
  is_published TINYINT(1) NOT NULL DEFAULT 0,
  sort_order INT NOT NULL DEFAULT 0,
  extra_fields_json JSON DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_services_code (code),
  UNIQUE KEY uq_services_slug (slug)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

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

CREATE TABLE IF NOT EXISTS orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_number VARCHAR(32) NOT NULL,
  service_id INT UNSIGNED NOT NULL,
  member_id BIGINT UNSIGNED DEFAULT NULL COMMENT '会員申込の場合の会員ID',
  status VARCHAR(32) NOT NULL DEFAULT 'received',
  created_at DATETIME NOT NULL,
  company_name VARCHAR(255) DEFAULT NULL,
  contact_person VARCHAR(128) DEFAULT NULL COMMENT '担当者名（任意）',
  contact_name VARCHAR(128) NOT NULL,
  phone VARCHAR(64) NOT NULL,
  email VARCHAR(255) NOT NULL,
  shipping_address TEXT NOT NULL,
  part_name VARCHAR(255) NOT NULL,
  material VARCHAR(128) DEFAULT NULL,
  dim_length_mm INT UNSIGNED DEFAULT NULL,
  dim_width_mm INT UNSIGNED DEFAULT NULL,
  dim_height_mm INT UNSIGNED DEFAULT NULL,
  weight_kg DECIMAL(8,2) DEFAULT NULL,
  quantity INT UNSIGNED NOT NULL,
  service_extra_json JSON DEFAULT NULL,
  desired_delivery_date DATE NOT NULL,
  confirmed_delivery_date DATE DEFAULT NULL,
  delivery_method VARCHAR(32) NOT NULL,
  payment_method VARCHAR(32) NOT NULL DEFAULT 'bank_transfer' COMMENT 'invoice/card/bank_transfer/cash',
  payment_status VARCHAR(32) NOT NULL DEFAULT 'unpaid' COMMENT 'unpaid/invoiced/paid',
  stripe_checkout_session_id VARCHAR(255) DEFAULT NULL,
  stripe_payment_link_url TEXT DEFAULT NULL,
  stripe_payment_intent_id VARCHAR(255) DEFAULT NULL,
  paid_at DATETIME DEFAULT NULL,
  notes TEXT,
  quoted_amount_yen INT UNSIGNED DEFAULT NULL,
  confirmed_amount_yen INT UNSIGNED DEFAULT NULL,
  internal_memo TEXT,
  ip_key VARCHAR(64) DEFAULT NULL,
  mail_failed TINYINT(1) NOT NULL DEFAULT 0 COMMENT '通知メール送信失敗',
  submit_token VARCHAR(64) DEFAULT NULL COMMENT '二重送信防止',
  PRIMARY KEY (id),
  UNIQUE KEY uq_orders_number (order_number),
  UNIQUE KEY uq_orders_submit_token (submit_token),
  KEY idx_orders_service (service_id),
  KEY idx_orders_status (status),
  KEY idx_orders_desired_date (desired_delivery_date),
  KEY idx_orders_confirmed_date (confirmed_delivery_date),
  KEY idx_orders_member (member_id),
  KEY idx_orders_stripe_session (stripe_checkout_session_id),
  CONSTRAINT fk_orders_service FOREIGN KEY (service_id) REFERENCES services (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_submit_tokens (
  token CHAR(32) NOT NULL,
  created_at DATETIME NOT NULL,
  PRIMARY KEY (token),
  KEY idx_order_submit_tokens_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS order_files (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  order_id BIGINT UNSIGNED NOT NULL,
  stored_name VARCHAR(255) NOT NULL,
  original_name VARCHAR(255) NOT NULL,
  mime_type VARCHAR(128) NOT NULL,
  size_bytes INT UNSIGNED NOT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_order_files_order (order_id),
  CONSTRAINT fk_order_files_order FOREIGN KEY (order_id) REFERENCES orders (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS closure_dates (
  id INT UNSIGNED NOT NULL AUTO_INCREMENT,
  closure_date DATE NOT NULL,
  label VARCHAR(128) DEFAULT NULL,
  created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_closure_date (closure_date)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS app_settings (
  setting_key VARCHAR(64) NOT NULL,
  setting_value TEXT NOT NULL,
  updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (setting_key)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO services (
  code, slug, name, tagline, nav_label, nav_en_label, intro_html, materials_note,
  max_length_mm, max_width_mm, max_height_mm, max_weight_kg,
  min_price_yen, price_per_kg_yen, standard_lead_business_days, daily_order_limit,
  is_published, sort_order
) VALUES (
  'KZ', 'kurozome', '黒染め（四三酸化鉄被膜処理）',
  '鉄鋼部品の黒染め加工をWebからお申し込みいただけます。',
  'オンライン受注',
  'ONLINE ORDER',
  '<h2>黒染めとは</h2><p>鉄鋼部品の表面に四三酸化鉄の被膜を形成する処理です。耐食性の向上と黒色の仕上がりが得られます。機械部品・治具・金具など、量産部品から単品までご相談ください。</p><h2>向いている部品・向いていない部品</h2><p>対応材質・サイズ・重量の上限は、このページ上部の「対応条件」（サービス設定）に表示のとおりです。組立品・ねじ止め部品は事前にご相談ください。</p><h2>申込から納品まで</h2><ol><li>Webでお申し込み（希望納品日をご指定）</li><li>当社より確認・お見積りのご連絡（請求書払い可の会員は見積なしで部品をお送りください）</li><li>部品の送付または持込</li><li>黒染め加工</li><li>納品（返送または引取）・お支払い</li></ol><h2>注意事項</h2><ul><li>脱脂・防錆油塗布は料金に含みます。錆取り・マスキングは別料金・要相談です。</li><li>油分や塗装が厚い部品は事前相談が必要な場合があります。</li><li>色ムラが生じる場合があります。寸法はわずかに変化することがあります。</li></ul><h2>よくある質問</h2><dl><dt>希望納品日は確定しますか？</dt><dd>確定ではありません。確認・見積のご連絡時に調整いたします。部品到着が遅れた場合は納品日もずれます。</dd><dt>寸法が少し大きいのですが？</dt><dd>上限を超える場合はWeb申込をお断りし、お電話でのご相談をお願いしています。</dd></dl>',
  '鉄鋼のみ対応。ステンレス・アルミ・銅・亜鉛ダイカスト等はお受けできません。',
  850, 850, 1000, 5.00,
  3000, 800, 5, 5,
  1, 10
) ON DUPLICATE KEY UPDATE slug = slug;

INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('order_cutoff_time', '15:00'),
  ('shipping_inbound_business_days', '4'),
  ('order_notify_email', 'tetsumasakurai@sakurai-tekko.jp'),
  ('order_from_email', 'no-reply@sakurai-tekko.jp'),
  ('order_from_name', '櫻井鉄工所 受付'),
  ('status_change_email_enabled', '1'),
  ('pickup_rush_enabled', '1'),
  ('pickup_rush_surcharge_percent', '50')
ON DUPLICATE KEY UPDATE setting_key = setting_key;