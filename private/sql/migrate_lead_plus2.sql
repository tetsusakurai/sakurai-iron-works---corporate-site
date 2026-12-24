-- 標準納期・宅配到着想定をそれぞれ +2 営業日（既存本番向け・一度だけ実行推奨）
UPDATE services SET standard_lead_business_days = standard_lead_business_days + 2;

UPDATE app_settings
SET setting_value = CAST(CAST(setting_value AS UNSIGNED) + 2 AS CHAR)
WHERE setting_key = 'shipping_inbound_business_days';