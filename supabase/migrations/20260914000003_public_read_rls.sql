-- Allow public read access for catalog pages (anon / publishable key)

ALTER TABLE sports ENABLE ROW LEVEL SECURITY;
ALTER TABLE gears ENABLE ROW LEVEL SECURITY;
ALTER TABLE retailers ENABLE ROW LEVEL SECURITY;
ALTER TABLE gear_prices ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public read sports" ON sports;
CREATE POLICY "Public read sports" ON sports
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read gears" ON gears;
CREATE POLICY "Public read gears" ON gears
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read retailers" ON retailers;
CREATE POLICY "Public read retailers" ON retailers
  FOR SELECT USING (true);

DROP POLICY IF EXISTS "Public read gear_prices" ON gear_prices;
CREATE POLICY "Public read gear_prices" ON gear_prices
  FOR SELECT USING (true);
