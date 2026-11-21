-- Audit trail for scripts/sync-jp-retailers.ts (batch price sync only).

CREATE TABLE sync_audit (
  id              uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  run_id          uuid NOT NULL,
  gear_id         uuid NOT NULL REFERENCES gears (id) ON DELETE CASCADE,
  slug            text NOT NULL,
  retailer        text NOT NULL,
  keywords_tried  text[] NOT NULL DEFAULT '{}',
  api_status      text NOT NULL,
  api_error_code  text,
  candidates_count integer,
  best_score      numeric(6, 4),
  best_title      text,
  reject_reason   text,
  outcome         text NOT NULL,
  created_at      timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT sync_audit_api_status_check
    CHECK (api_status IN ('ok', 'error', 'skipped')),
  CONSTRAINT sync_audit_outcome_check
    CHECK (
      outcome IN (
        'written',
        'written_placeholder',
        'rejected',
        'no_search',
        'skipped'
      )
    )
);

COMMENT ON TABLE sync_audit IS
  'Per gear × retailer outcome from JP batch sync (npm run sync:jp). Not used at page request time.';

COMMENT ON COLUMN sync_audit.run_id IS 'Single UUID for one sync-jp-retailers execution';
COMMENT ON COLUMN sync_audit.reject_reason IS
  'no_results, brand, thickness, token_coverage, score_below_0.8, accessory, price_below_10000, api_error, missing_env, existing_price_row, etc.';
COMMENT ON COLUMN sync_audit.outcome IS
  'written=real JPY price row; written_placeholder=Amazon /s link at ¥1; rejected=API ok but match failed; no_search=zero candidates; skipped=retailer/env/missing-only';

CREATE INDEX idx_sync_audit_run_id ON sync_audit (run_id);
CREATE INDEX idx_sync_audit_gear_retailer ON sync_audit (gear_id, retailer);
CREATE INDEX idx_sync_audit_slug ON sync_audit (slug);
CREATE INDEX idx_sync_audit_created_at ON sync_audit (created_at DESC);

ALTER TABLE sync_audit ENABLE ROW LEVEL SECURITY;

-- No public policies: service role (batch scripts) only.