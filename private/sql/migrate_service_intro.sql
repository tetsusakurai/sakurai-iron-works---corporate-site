-- 既存DB向け（schema.sql 適用済み環境）
-- 列が無い場合のみ実行（既にあるとエラーになるので phpMyAdmin で1回ずつ確認可）
ALTER TABLE services ADD COLUMN nav_en_label VARCHAR(64) DEFAULT NULL AFTER tagline;
ALTER TABLE services ADD COLUMN intro_html MEDIUMTEXT DEFAULT NULL AFTER nav_en_label;

INSERT INTO app_settings (setting_key, setting_value) VALUES
  ('shipping_inbound_business_days', '2')
ON DUPLICATE KEY UPDATE setting_key = setting_key;

-- 黒染めの紹介文（数値はページ側でサービス設定から表示）
UPDATE services SET
  nav_label = 'オンライン受注',
  nav_en_label = 'ONLINE ORDER',
  intro_html = '<h2>黒染めとは</h2><p>鉄鋼部品の表面に四三酸化鉄の被膜を形成する処理です。耐食性の向上と黒色の仕上がりが得られます。</p><h2>申込から納品まで</h2><ol><li>Webでお申し込み</li><li>確認・お見積り</li><li>部品送付または持込</li><li>加工</li><li>納品・お支払い</li></ol>'
WHERE slug = 'kurozome';