-- Unified affiliate / search redirect click log (no PII, no IP)

CREATE TABLE click_events (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  created_at     timestamptz NOT NULL DEFAULT now(),
  kind           text NOT NULL CHECK (kind IN ('purchase', 'jp_search')),
  gear_slug      text,
  gear_price_id  uuid REFERENCES gear_prices (id) ON DELETE SET NULL,
  marketplace    text,
  source_path    text NOT NULL DEFAULT ''
);

COMMENT ON TABLE click_events IS
  'Server-side logs for /api/redirect purchase and jp-search clicks';

CREATE INDEX idx_click_events_created_at ON click_events (created_at DESC);
CREATE INDEX idx_click_events_kind_created_at ON click_events (kind, created_at DESC);
CREATE INDEX idx_click_events_gear_slug ON click_events (gear_slug)
  WHERE gear_slug IS NOT NULL;