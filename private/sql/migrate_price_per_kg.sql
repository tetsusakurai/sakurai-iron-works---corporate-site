-- services に kg 単価（概算見積用・税別）
ALTER TABLE services
  ADD COLUMN price_per_kg_yen INT UNSIGNED NOT NULL DEFAULT 0
  COMMENT '概算見積用kg単価（税別）、0=未設定'
  AFTER min_price_yen;