-- 工場持込の短納期（枠空き時・割増）設定
INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('pickup_rush_enabled', '1'),
  ('pickup_rush_surcharge_percent', '50')
ON DUPLICATE KEY UPDATE setting_key = setting_key;