-- Seed data: pickleball sport, retailers, paddles, and prices
-- Uses fixed UUIDs so gear_prices can reference rows deterministically.

-- ---------------------------------------------------------------------------
-- sports
-- ---------------------------------------------------------------------------
INSERT INTO sports (id, name)
VALUES ('pickleball', 'Pickleball')
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- retailers (2 D2C + 1 mall)
-- ---------------------------------------------------------------------------
INSERT INTO retailers (
  id,
  name,
  base_url,
  affiliate_param_template,
  coupon_code,
  discount_rate
)
VALUES
  (
    '11111111-1111-4111-8111-111111111101',
    'Six Zero',
    'https://sixzero.com',
    '?ref=gearcompare',
    NULL,
    NULL
  ),
  (
    '11111111-1111-4111-8111-111111111102',
    'Vatic Pro',
    'https://vaticpro.com',
    '?utm_source=gearcompare&utm_medium=affiliate',
    NULL,
    NULL
  ),
  (
    '11111111-1111-4111-8111-111111111103',
    'Pickleball Central',
    'https://www.pickleballcentral.com',
    '?utm_campaign=gearcompare',
    'SAVE10',
    0.10
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- gears (pickleball paddles)
-- ---------------------------------------------------------------------------
INSERT INTO gears (
  id,
  sport_id,
  brand,
  model,
  slug,
  image_url,
  specs
)
VALUES
  (
    '22222222-2222-4222-8222-222222222201',
    'pickleball',
    'Six Zero',
    'Double Black Diamond 16mm',
    'six-zero-double-black-diamond-16mm',
    NULL,
    '{
      "thickness_mm": 16,
      "shape": "hybrid",
      "weight_avg_oz": 8.1,
      "raw_carbon": true,
      "surface": "toray_t700",
      "core": "polymer_honeycomb"
    }'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    'pickleball',
    'Vatic Pro',
    'Prism Flash 16mm',
    'vatic-pro-prism-flash-16mm',
    NULL,
    '{
      "thickness_mm": 16,
      "shape": "widebody",
      "weight_avg_oz": 8.0,
      "raw_carbon": true,
      "surface": "raw_carbon",
      "core": "polymer_honeycomb"
    }'::jsonb
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    'pickleball',
    'Six Zero',
    'Ruby 16mm',
    'six-zero-ruby-16mm',
    NULL,
    '{
      "thickness_mm": 16,
      "shape": "elongated",
      "weight_avg_oz": 8.0,
      "raw_carbon": false,
      "surface": "fiberglass",
      "core": "polymer_honeycomb"
    }'::jsonb
  )
ON CONFLICT (id) DO NOTHING;

-- ---------------------------------------------------------------------------
-- gear_prices
-- effective_price reflects coupon discounts where applicable
-- ---------------------------------------------------------------------------
INSERT INTO gear_prices (
  gear_id,
  retailer_id,
  raw_price,
  effective_price,
  currency,
  in_stock,
  product_url,
  last_checked_at
)
VALUES
  -- Six Zero Double Black Diamond 16mm
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111101',
    199.00,
    199.00,
    'USD',
    true,
    'https://sixzero.com/products/double-black-diamond-16mm',
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222201',
    '11111111-1111-4111-8111-111111111103',
    199.00,
    179.10,
    'USD',
    true,
    'https://www.pickleballcentral.com/SixZeroDoubleBlackDiamond16mm/',
    now()
  ),

  -- Vatic Pro Prism Flash 16mm
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111102',
    139.99,
    139.99,
    'USD',
    true,
    'https://vaticpro.com/products/prism-flash-16mm',
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222202',
    '11111111-1111-4111-8111-111111111103',
    149.99,
    134.99,
    'USD',
    true,
    'https://www.pickleballcentral.com/VaticProPrismFlash16mm/',
    now()
  ),

  -- Six Zero Ruby 16mm
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111101',
    149.00,
    149.00,
    'USD',
    true,
    'https://sixzero.com/products/ruby-16mm',
    now()
  ),
  (
    '22222222-2222-4222-8222-222222222203',
    '11111111-1111-4111-8111-111111111103',
    159.00,
    143.10,
    'USD',
    false,
    'https://www.pickleballcentral.com/SixZeroRuby16mm/',
    now()
  )
ON CONFLICT (gear_id, retailer_id) DO UPDATE SET
  raw_price       = EXCLUDED.raw_price,
  effective_price = EXCLUDED.effective_price,
  in_stock        = EXCLUDED.in_stock,
  product_url     = EXCLUDED.product_url,
  last_checked_at = EXCLUDED.last_checked_at;
