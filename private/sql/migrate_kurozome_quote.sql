-- 黒染め：kg単価・サイズ/重量上限（概算見積用）
-- 本番・検証DBで一度実行してください（phpMyAdmin 等）。

UPDATE services SET
  max_length_mm = 850,
  max_width_mm = 850,
  max_height_mm = 1000,
  max_weight_kg = 5.00,
  price_per_kg_yen = 800
WHERE slug = 'kurozome';