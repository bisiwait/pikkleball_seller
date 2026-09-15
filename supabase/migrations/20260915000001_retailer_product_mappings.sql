-- External retailer product → gear master mappings (entity resolution)

CREATE TABLE retailer_product_mappings (
  id             uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  retailer_id    uuid NOT NULL REFERENCES retailers (id) ON DELETE CASCADE,
  external_url   text NOT NULL,
  external_title text NOT NULL,
  gear_id        uuid NOT NULL REFERENCES gears (id) ON DELETE CASCADE,
  match_score    numeric(3, 2) NOT NULL,
  is_verified    boolean NOT NULL DEFAULT false,
  created_at     timestamptz NOT NULL DEFAULT now(),
  UNIQUE (retailer_id, external_url)
);

COMMENT ON TABLE retailer_product_mappings IS
  'Maps external retailer product URLs to internal gear master records';
COMMENT ON COLUMN retailer_product_mappings.match_score IS
  'Similarity score from automated matching (0.00–1.00)';
COMMENT ON COLUMN retailer_product_mappings.is_verified IS
  'True when a human confirmed the mapping; auto-match sets true at score >= 0.85';

CREATE INDEX idx_retailer_product_mappings_retailer_id
  ON retailer_product_mappings (retailer_id);

CREATE INDEX idx_retailer_product_mappings_gear_id
  ON retailer_product_mappings (gear_id);

CREATE INDEX idx_retailer_product_mappings_verified
  ON retailer_product_mappings (retailer_id, is_verified);
