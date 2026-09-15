#!/usr/bin/env node
/**
 * Seed Supabase with initial pickleball catalog data.
 * Usage: npm run db:seed
 *
 * For empty DB only. To expand or refresh catalog, use: npm run db:seed-catalog
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { flattenCatalogForSeed, RETAILERS } from "./data/pickleball-catalog";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function seedViaInserts() {
  const supabase = createAdminClient();
  const { gears, prices } = flattenCatalogForSeed();

  const { error: sportError } = await supabase
    .from("sports")
    .upsert({ id: "pickleball", name: "Pickleball" });
  if (sportError) throw new Error(`sports: ${sportError.message}`);

  const { error: retailerError } = await supabase.from("retailers").upsert(RETAILERS);
  if (retailerError) throw new Error(`retailers: ${retailerError.message}`);

  const { error: gearError } = await supabase.from("gears").upsert(gears);
  if (gearError) throw new Error(`gears: ${gearError.message}`);

  const { error: priceError } = await supabase
    .from("gear_prices")
    .upsert(prices, { onConflict: "gear_id,retailer_id" });
  if (priceError) throw new Error(`gear_prices: ${priceError.message}`);

  return gears.length;
}

async function main() {
  console.log("Seeding Supabase database...");
  const supabase = createAdminClient();

  const { count: gearCount, error: countError } = await supabase
    .from("gears")
    .select("*", { count: "exact", head: true });

  if (countError) {
    if (countError.message.includes("does not exist") || countError.code === "42P01") {
      console.error(
        "\nTables not found. Run these SQL files in Supabase SQL Editor first:\n" +
          "  1. supabase/migrations/20260914000001_initial_schema.sql\n" +
          "  2. supabase/migrations/20260914000003_public_read_rls.sql\n",
      );
      process.exit(1);
    }
    throw new Error(countError.message);
  }

  if ((gearCount ?? 0) > 0) {
    console.log(
      `Already seeded (${gearCount} gears). Run \`npm run db:seed-catalog\` to upsert the full catalog.`,
    );
    return;
  }

  const inserted = await seedViaInserts();
  console.log(`Done. ${inserted} gears inserted.`);
}

main().catch((error) => {
  console.error("\nSeed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
