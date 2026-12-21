-- ダミー確認用（確認後は is_published=0 に戻す）
INSERT INTO services (
  code, slug, name, tagline, nav_en_label, intro_html, materials_note,
  max_length_mm, max_width_mm, max_height_mm, max_weight_kg,
  min_price_yen, standard_lead_business_days, daily_order_limit,
  is_published, sort_order
) VALUES (
  'TS', 'test-machining', 'テスト用加工（ダミー）',
  'サービス追加の動作確認用です。本番公開しないでください。',
  'TEST SVC',
  '<p>これはダミーサービスです。マスタ追加のみで紹介・申込が表示されることを確認します。</p>',
  'テスト用の材質説明です。',
  500, 400, 300, 10.00,
  5000, 5, 3,
  0, 99
) ON DUPLICATE KEY UPDATE name = VALUES(name);