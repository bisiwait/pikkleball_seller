#!/usr/bin/env node
/**
 * Seed external retailer master records.
 *
 * Usage:
 *   npm run seed:retailers
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { SupabaseClient } from "@supabase/supabase-js";
import { RETAILER_SEEDS } from "./data/retailers.seed";
import { DEPRECATED_JP_RETAILER_NAMES } from "../src/lib/market/retailers";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

/** Old names merged into canonical retailers.name values. */
const RETAILER_NAME_ALIASES: Record<string, string> = {
  "Six Zero Official": "Six Zero",
  "Vatic Pro Official": "Vatic Pro",
  "Honolulu Pickleball Co.": "Honolulu Pickleball Company",
  "Friday Pickleball": "Friday",
};

async function loadRetailerIdByName(
  supabase: SupabaseClient,
  name: string,
): Promise<string | null> {
  const { data, error } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", name)
    .maybeSingle();

  if (error) {
    throw new Error(`Lookup failed for ${name}: ${error.message}`);
  }

  return data?.id ?? null;
}

async function mergeRetailerNames(
  supabase: SupabaseClient,
  canonicalName: string,
  aliasName: string,
): Promise<"merged" | "renamed" | "skipped"> {
  const canonicalId = await loadRetailerIdByName(supabase, canonicalName);
  const aliasId = await loadRetailerIdByName(supabase, aliasName);

  if (!aliasId) return "skipped";

  if (!canonicalId) {
    const { error } = await supabase
      .from("retailers")
      .update({ name: canonicalName })
      .eq("id", aliasId);

    if (error) {
      throw new Error(`Rename failed ${aliasName} → ${canonicalName}: ${error.message}`);
    }
    return "renamed";
  }

  if (canonicalId === aliasId) return "skipped";

  const { data: aliasPrices, error: pricesError } = await supabase
    .from("gear_prices")
    .select("id, gear_id")
    .eq("retailer_id", aliasId);

  if (pricesError) {
    throw new Error(`Failed to load alias prices for ${aliasName}: ${pricesError.message}`);
  }

  for (const row of aliasPrices ?? []) {
    const { data: existing } = await supabase
      .from("gear_prices")
      .select("id")
      .eq("gear_id", row.gear_id)
      .eq("retailer_id", canonicalId)
      .maybeSingle();

    if (existing?.id) {
      await supabase.from("gear_prices").delete().eq("id", row.id);
      continue;
    }

    const { error } = await supabase
      .from("gear_prices")
      .update({ retailer_id: canonicalId })
      .eq("id", row.id);

    if (error) {
      throw new Error(`Price merge failed for ${aliasName}: ${error.message}`);
    }
  }

  const { data: aliasMappings, error: mappingsError } = await supabase
    .from("retailer_product_mappings")
    .select("id, external_url")
    .eq("retailer_id", aliasId);

  if (mappingsError) {
    throw new Error(`Failed to load alias mappings for ${aliasName}: ${mappingsError.message}`);
  }

  for (const row of aliasMappings ?? []) {
    const { data: existing } = await supabase
      .from("retailer_product_mappings")
      .select("id")
      .eq("retailer_id", canonicalId)
      .eq("external_url", row.external_url)
      .maybeSingle();

    if (existing?.id) {
      await supabase.from("retailer_product_mappings").delete().eq("id", row.id);
      continue;
    }

    const { error } = await supabase
      .from("retailer_product_mappings")
      .update({ retailer_id: canonicalId })
      .eq("id", row.id);

    if (error) {
      throw new Error(`Mapping merge failed for ${aliasName}: ${error.message}`);
    }
  }

  await supabase.from("price_history").update({ retailer_id: canonicalId }).eq("retailer_id", aliasId);

  const { error: deleteError } = await supabase
    .from("retailers")
    .delete()
    .eq("id", aliasId);

  if (deleteError) {
    throw new Error(`Delete failed for ${aliasName}: ${deleteError.message}`);
  }

  return "merged";
}

async function pruneDeprecatedJpRetailers(supabase: SupabaseClient): Promise<void> {
  console.log("\nPrune deprecated Japan retailers");
  for (const name of DEPRECATED_JP_RETAILER_NAMES) {
    const retailerId = await loadRetailerIdByName(supabase, name);
    if (!retailerId) continue;

    const { error: pricesError } = await supabase
      .from("gear_prices")
      .delete()
      .eq("retailer_id", retailerId);
    if (pricesError) {
      throw new Error(`Failed to delete prices for ${name}: ${pricesError.message}`);
    }

    const { error: mappingsError } = await supabase
      .from("retailer_product_mappings")
      .delete()
      .eq("retailer_id", retailerId);
    if (mappingsError) {
      throw new Error(
        `Failed to delete mappings for ${name}: ${mappingsError.message}`,
      );
    }

    await supabase
      .from("price_history")
      .delete()
      .eq("retailer_id", retailerId);

    const { error: deleteError } = await supabase
      .from("retailers")
      .delete()
      .eq("id", retailerId);
    if (deleteError) {
      throw new Error(`Failed to delete retailer ${name}: ${deleteError.message}`);
    }

    console.log(`  - removed ${name}`);
  }
}

async function retailerSupportsMarketColumn(
  supabase: SupabaseClient,
): Promise<boolean> {
  const { error } = await supabase.from("retailers").select("market").limit(1);
  return !error?.message.includes("market");
}

async function upsertRetailer(
  supabase: SupabaseClient,
  seed: (typeof RETAILER_SEEDS)[number],
  supportsMarket: boolean,
): Promise<"inserted" | "updated"> {
  const { data: existing, error: selectError } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", seed.name)
    .maybeSingle();

  if (selectError) {
    throw new Error(`Lookup failed for ${seed.name}: ${selectError.message}`);
  }

  const payload: Record<string, unknown> = {
    name: seed.name,
    base_url: seed.base_url.replace(/\/$/, ""),
    coupon_code: seed.coupon_code,
    discount_rate: seed.discount_rate,
    affiliate_param_template: seed.affiliate_param_template,
    shipping_policy: seed.shipping_policy,
  };

  if (supportsMarket) {
    payload.market = seed.market;
  }

  if (existing?.id) {
    const { error } = await supabase
      .from("retailers")
      .update(payload)
      .eq("id", existing.id);

    if (error) {
      throw new Error(`Update failed for ${seed.name}: ${error.message}`);
    }
    return "updated";
  }

  const { error } = await supabase.from("retailers").insert(payload);
  if (error) {
    throw new Error(`Insert failed for ${seed.name}: ${error.message}`);
  }
  return "inserted";
}

async function main() {
  console.log("Retailer master seed");
  console.log("====================");

  const supabase = createAdminClient();
  const supportsMarket = await retailerSupportsMarketColumn(supabase);
  if (!supportsMarket) {
    console.warn(
      "⚠ retailers.market column missing — run supabase/migrations/20260917000001_retailer_market.sql",
    );
  }

  console.log("\nMerge legacy retailer names");
  for (const [aliasName, canonicalName] of Object.entries(RETAILER_NAME_ALIASES)) {
    try {
      const result = await mergeRetailerNames(supabase, canonicalName, aliasName);
      if (result === "merged") {
        console.log(`  ↻ merged ${aliasName} → ${canonicalName}`);
      } else if (result === "renamed") {
        console.log(`  ↻ renamed ${aliasName} → ${canonicalName}`);
      }
    } catch (error) {
      console.error(
        `  ✗ ${aliasName}: ${error instanceof Error ? error.message : error}`,
      );
      process.exit(1);
    }
  }

  await pruneDeprecatedJpRetailers(supabase);

  let inserted = 0;
  let updated = 0;
  let errors = 0;

  console.log("\nUpsert retailer seeds");
  for (const seed of RETAILER_SEEDS) {
    try {
      const result = await upsertRetailer(supabase, seed, supportsMarket);
      if (result === "inserted") {
        inserted += 1;
        console.log(`  + ${seed.name}`);
      } else {
        updated += 1;
        console.log(`  ↻ ${seed.name}`);
      }
    } catch (error) {
      errors += 1;
      console.error(
        `  ✗ ${seed.name}: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  console.log("\nSummary");
  console.log(`  Inserted: ${inserted}`);
  console.log(`  Updated:  ${updated}`);
  console.log(`  Errors:   ${errors}`);

  if (errors > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("Fatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
