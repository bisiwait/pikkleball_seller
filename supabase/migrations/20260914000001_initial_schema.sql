-- Initial schema for multi-sport gear meta-search platform
-- Run in Supabase SQL Editor or via `supabase db push`

-- ---------------------------------------------------------------------------
-- sports
-- ---------------------------------------------------------------------------
CREATE TABLE sports (
  id   text PRIMARY KEY,
  name text NOT NULL
);

COMMENT ON TABLE sports IS 'Supported sports (pickleball, tennis, padel, etc.)';

-- ---------------------------------------------------------------------------
-- gears
-- ---------------------------------------------------------------------------
CREATE TABLE gears (
  id         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  sport_id   text NOT NULL REFERENCES sports (id) ON DELETE RESTRICT,
  brand      text NOT NULL,
  model      text NOT NULL,
  slug       text NOT NULL UNIQUE,
  image_url  text,
  specs      jsonb NOT NULL DEFAULT '{}'::jsonb,
  created_at timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE gears IS 'Gear catalog items scoped to a sport';
COMMENT ON COLUMN gears.specs IS 'Flexible JSON specs (thickness_mm, shape, weight_avg_oz, raw_carbon, etc.)';

-- ---------------------------------------------------------------------------
-- retailers
-- ---------------------------------------------------------------------------
CREATE TABLE retailers (
  id                         uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name                       text NOT NULL,
  base_url                   text NOT NULL,
  affiliate_param_template   text,
  coupon_code                text,
  discount_rate              numeric(4, 2)
);

COMMENT ON TABLE retailers IS 'D2C brands and third-party retailers/malls';
COMMENT ON COLUMN retailers.affiliate_param_template IS 'URL query template appended to product links, e.g. ?ref={affiliate_id}';

-- ---------------------------------------------------------------------------
-- gear_prices
-- ---------------------------------------------------------------------------
CREATE TABLE gear_prices (
  id               uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  gear_id          uuid NOT NULL REFERENCES gears (id) ON DELETE CASCADE,
  retailer_id      uuid NOT NULL REFERENCES retailers (id) ON DELETE CASCADE,
  raw_price        numeric(10, 2) NOT NULL,
  effective_price  numeric(10, 2) NOT NULL,
  currency         text NOT NULL DEFAULT 'USD',
  in_stock         boolean NOT NULL DEFAULT true,
  product_url      text NOT NULL,
  last_checked_at  timestamptz NOT NULL DEFAULT now(),
  UNIQUE (gear_id, retailer_id)
);

COMMENT ON TABLE gear_prices IS 'Current price snapshot per gear × retailer';

-- ---------------------------------------------------------------------------
-- price_history
-- ---------------------------------------------------------------------------
CREATE TABLE price_history (
  id           bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gear_id      uuid NOT NULL REFERENCES gears (id) ON DELETE CASCADE,
  retailer_id  uuid NOT NULL REFERENCES retailers (id) ON DELETE CASCADE,
  price        numeric(10, 2) NOT NULL,
  recorded_at  timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE price_history IS 'Historical price records for trend charts and alerts';

-- ---------------------------------------------------------------------------
-- outbound_clicks
-- ---------------------------------------------------------------------------
CREATE TABLE outbound_clicks (
  id             bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  gear_price_id  uuid NOT NULL REFERENCES gear_prices (id) ON DELETE CASCADE,
  created_at     timestamptz NOT NULL DEFAULT now()
);

COMMENT ON TABLE outbound_clicks IS 'Affiliate/outbound click tracking';

-- ---------------------------------------------------------------------------
-- indexes
-- ---------------------------------------------------------------------------

-- gears: text search / filter
CREATE INDEX idx_gears_sport_id ON gears (sport_id);
CREATE INDEX idx_gears_brand ON gears (brand);
CREATE INDEX idx_gears_model ON gears (model);
CREATE INDEX idx_gears_brand_model ON gears (brand, model);

-- gears: JSONB spec queries (@>, ?, ?|, etc.)
CREATE INDEX idx_gears_specs ON gears USING GIN (specs);

-- gear_prices: listing and price comparison
CREATE INDEX idx_gear_prices_gear_id ON gear_prices (gear_id);
CREATE INDEX idx_gear_prices_effective_price ON gear_prices (effective_price);
CREATE INDEX idx_gear_prices_gear_effective ON gear_prices (gear_id, effective_price);

-- price_history: time-series lookups
CREATE INDEX idx_price_history_gear_retailer ON price_history (gear_id, retailer_id, recorded_at DESC);

-- outbound_clicks: analytics
CREATE INDEX idx_outbound_clicks_gear_price_id ON outbound_clicks (gear_price_id);
CREATE INDEX idx_outbound_clicks_created_at ON outbound_clicks (created_at DESC);
