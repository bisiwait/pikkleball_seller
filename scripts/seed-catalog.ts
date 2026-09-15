#!/usr/bin/env node
/**
 * Upsert full pickleball catalog into Supabase (safe to re-run).
 * Usage: npm run db:seed-catalog
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import {
  flattenCatalogForSeed,
  PICKLEBALL_CATALOG,
  RETAILERS,
} from "./data/pickleball-catalog";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function main() {
  console.log(`Upserting ${PICKLEBALL_CATALOG.length} paddles...`);
  const supabase = createAdminClient();

  const { error: sportError } = await supabase
    .from("sports")
    .upsert({ id: "pickleball", name: "Pickleball" });
  if (sportError) throw new Error(`sports: ${sportError.message}`);

  const { error: retailerError } = await supabase.from("retailers").upsert(RETAILERS);
  if (retailerError) throw new Error(`retailers: ${retailerError.message}`);

  const { gears, prices } = flattenCatalogForSeed();

  const { error: gearError } = await supabase.from("gears").upsert(gears, {
    onConflict: "id",
  });
  if (gearError) throw new Error(`gears: ${gearError.message}`);

  const { error: priceError } = await supabase.from("gear_prices").upsert(prices, {
    onConflict: "gear_id,retailer_id",
  });
  if (priceError) throw new Error(`gear_prices: ${priceError.message}`);

  const brands = [...new Set(PICKLEBALL_CATALOG.map((gear) => gear.brand))].sort();
  console.log(`Done. ${gears.length} gears, ${prices.length} prices.`);
  console.log(`Brands: ${brands.join(", ")}`);
}

main().catch((error) => {
  console.error("\nCatalog seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
