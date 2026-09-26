#!/usr/bin/env node
/**
 * Rewrite dead honolulupickleballcompany.com links to 808pickle.com in gear_prices.
 *
 * Usage:
 *   npx tsx scripts/fix-honolulu-product-urls.ts
 *   npx tsx scripts/fix-honolulu-product-urls.ts --apply
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import { normalizeProductUrlHost } from "../src/lib/affiliate/product-url";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const RETAILER_NAME = "Honolulu Pickleball Company";
const LEGACY_HOST = "honolulupickleballcompany.com";

async function main() {
  const apply = process.argv.includes("--apply");
  const supabase = createAdminClient();

  const { data: retailer, error: retailerError } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", RETAILER_NAME)
    .maybeSingle();

  if (retailerError || !retailer) {
    throw new Error(
      retailerError?.message ?? `Retailer not found: ${RETAILER_NAME}`,
    );
  }

  const { data: rows, error } = await supabase
    .from("gear_prices")
    .select("id, product_url")
    .eq("retailer_id", retailer.id)
    .ilike("product_url", `%${LEGACY_HOST}%`);

  if (error) {
    throw new Error(error.message);
  }

  const updates = (rows ?? [])
    .map((row) => {
      const next = normalizeProductUrlHost(row.product_url);
      return next !== row.product_url ? { id: row.id, product_url: next } : null;
    })
    .filter((row): row is { id: string; product_url: string } => row != null);

  console.log(`Honolulu product_url fixes: ${updates.length} row(s)`);
  for (const row of updates.slice(0, 5)) {
    console.log(`  ${row.id} → ${row.product_url}`);
  }
  if (updates.length > 5) {
    console.log(`  … and ${updates.length - 5} more`);
  }

  if (!apply) {
    console.log("\nDry run. Pass --apply to write changes.");
    return;
  }

  for (const row of updates) {
    const { error: updateError } = await supabase
      .from("gear_prices")
      .update({ product_url: row.product_url })
      .eq("id", row.id);

    if (updateError) {
      throw new Error(`${row.id}: ${updateError.message}`);
    }
  }

  const { revalidateSiteCache } = await import("./lib/revalidate-site");
  await revalidateSiteCache();
  console.log("Done.");
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
