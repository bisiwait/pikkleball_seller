#!/usr/bin/env node
/**
 * Bootstrap Amazon.com affiliate search links for intl gears.
 *
 * Use when Amazon PA-API (US) is unavailable or not yet configured.
 * Links go to Amazon search results with the affiliate tag applied at redirect.
 *
 * Usage:
 *   npm run bootstrap:amazon-us
 *   npm run bootstrap:amazon-us -- --all
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  loadAmazonUsRetailerId,
  loadGearsWithOtherIntlPrices,
  upsertAmazonUsSearchLinks,
} from "./lib/intl-price-sync/amazon-search-links";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

async function main() {
  const bootstrapAll = process.argv.includes("--all");
  const supabase = createAdminClient();
  const amazonRetailerId = await loadAmazonUsRetailerId(supabase);

  let gears;
  if (bootstrapAll) {
    const { data, error } = await supabase
      .from("gears")
      .select("id, brand, model, slug, specs")
      .eq("sport_id", SPORT_ID);

    if (error) {
      throw new Error(`Failed to load gears: ${error.message}`);
    }

    gears = data ?? [];
  } else {
    gears = await loadGearsWithOtherIntlPrices(supabase);
  }

  console.log(`Bootstrapping Amazon.com search links for ${gears.length} gears`);

  const upserted = await upsertAmazonUsSearchLinks(
    supabase,
    gears,
    amazonRetailerId,
  );

  console.log(`\nDone. Upserted ${upserted} Amazon.com search links.`);
  console.log(
    "Note: Prices show as 要確認 until Amazon PA-API sync is available.",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
