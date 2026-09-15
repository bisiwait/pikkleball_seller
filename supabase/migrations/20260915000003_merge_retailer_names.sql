-- Merge duplicate retailer names into canonical display names.
-- Six Zero Official → Six Zero
-- Vatic Pro Official → Vatic Pro
-- Honolulu Pickleball Co. → Honolulu Pickleball Company
-- Friday Pickleball → Friday

DO $$
DECLARE
  pair RECORD;
BEGIN
  FOR pair IN
    SELECT *
    FROM (
      VALUES
        ('Six Zero', 'Six Zero Official'),
        ('Vatic Pro', 'Vatic Pro Official'),
        ('Honolulu Pickleball Company', 'Honolulu Pickleball Co.'),
        ('Friday', 'Friday Pickleball')
    ) AS t(canonical_name, alias_name)
  LOOP
    DECLARE
      canonical_id uuid;
      alias_id uuid;
    BEGIN
      SELECT id INTO canonical_id FROM retailers WHERE name = pair.canonical_name;
      SELECT id INTO alias_id FROM retailers WHERE name = pair.alias_name;

      IF alias_id IS NULL THEN
        CONTINUE;
      END IF;

      IF canonical_id IS NULL THEN
        UPDATE retailers SET name = pair.canonical_name WHERE id = alias_id;
        CONTINUE;
      END IF;

      UPDATE retailer_product_mappings rpm
      SET retailer_id = canonical_id
      WHERE rpm.retailer_id = alias_id
        AND NOT EXISTS (
          SELECT 1
          FROM retailer_product_mappings existing
          WHERE existing.retailer_id = canonical_id
            AND existing.external_url = rpm.external_url
        );

      DELETE FROM retailer_product_mappings WHERE retailer_id = alias_id;

      UPDATE gear_prices gp
      SET retailer_id = canonical_id
      WHERE gp.retailer_id = alias_id
        AND NOT EXISTS (
          SELECT 1
          FROM gear_prices existing
          WHERE existing.gear_id = gp.gear_id
            AND existing.retailer_id = canonical_id
        );

      DELETE FROM gear_prices WHERE retailer_id = alias_id;

      UPDATE price_history ph
      SET retailer_id = canonical_id
      WHERE ph.retailer_id = alias_id;

      DELETE FROM retailers WHERE id = alias_id;
    END;
  END LOOP;
END $$;
