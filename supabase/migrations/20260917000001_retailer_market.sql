-- Split retailers by site market (international vs Japan domestic)

ALTER TABLE retailers
  ADD COLUMN IF NOT EXISTS market text NOT NULL DEFAULT 'intl';

ALTER TABLE retailers
  DROP CONSTRAINT IF EXISTS retailers_market_check;

ALTER TABLE retailers
  ADD CONSTRAINT retailers_market_check
  CHECK (market IN ('intl', 'jp'));

CREATE INDEX IF NOT EXISTS idx_retailers_market ON retailers (market);

COMMENT ON COLUMN retailers.market IS 'intl = US/international retailers; jp = Japan domestic retailers';

UPDATE retailers SET market = 'intl' WHERE market IS NULL OR market = 'intl';
