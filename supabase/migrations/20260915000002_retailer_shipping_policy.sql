-- Estimated shipping metadata per retailer (manual curation, destination-aware comparison)

ALTER TABLE retailers
  ADD COLUMN IF NOT EXISTS shipping_policy jsonb NOT NULL DEFAULT '{}'::jsonb;

COMMENT ON COLUMN retailers.shipping_policy IS
  'Shipping destinations and estimate ranges, e.g. {"ships_to":["US","JP"],"estimates":{"JP":{"min":35,"max":55,"currency":"USD"}}}';
