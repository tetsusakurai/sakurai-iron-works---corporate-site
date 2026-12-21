-- 既存 DB：サイトナビ用ラベル（「オンライン受注」等）
ALTER TABLE services ADD COLUMN nav_label VARCHAR(64) DEFAULT NULL COMMENT 'サイトナビ用の短い名称' AFTER tagline;

UPDATE services
SET nav_label = 'オンライン受注',
    nav_en_label = 'ONLINE ORDER'
WHERE slug = 'kurozome';