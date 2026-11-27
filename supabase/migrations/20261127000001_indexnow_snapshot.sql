-- Persist last IndexNow URL set for sitemap delta (no PII)

CREATE TABLE indexnow_snapshot (
  id         smallint PRIMARY KEY DEFAULT 1 CHECK (id = 1),
  urls       text[] NOT NULL DEFAULT '{}',
  updated_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE indexnow_snapshot IS
  'Last submitted sitemap URL list for IndexNow delta pings';

INSERT INTO indexnow_snapshot (id, urls) VALUES (1, '{}')
  ON CONFLICT (id) DO NOTHING;