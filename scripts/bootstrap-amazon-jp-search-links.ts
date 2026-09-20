#!/usr/bin/env node
/**
 * Bootstrap Amazon.co.jp affiliate search links for gears that already have
 * another JP retailer price (typically 楽天市場).
 *
 * Use when PA-API keys are unavailable during provisional Associates approval.
 * Links go to Amazon search results with the affiliate tag applied at redirect.
 *
 * Usage:
 *   npm run bootstrap:amazon-jp
 *   npm run bootstrap:amazon-jp -- --all
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  loadAmazonJpRetailerId,
  loadGearsWithOtherJpPrices,
  upsertAmazonJpSearchLinks,
} from "./lib/jp-price-sync/amazon-search-links";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

async function main() {
  const bootstrapAll = process.argv.includes("--all");
  const supabase = createAdminClient();
  const amazonRetailerId = await loadAmazonJpRetailerId(supabase);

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
    gears = await loadGearsWithOtherJpPrices(supabase);
  }

  console.log(`Bootstrapping Amazon.co.jp search links for ${gears.length} gears`);

  const upserted = await upsertAmazonJpSearchLinks(
    supabase,
    gears,
    amazonRetailerId,
  );

  console.log(`\nDone. Upserted ${upserted} Amazon.co.jp search links.`);
  console.log(
    "Note: PA-API is unavailable until Associates full approval. Prices show as 要確認 until then.",
  );
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
