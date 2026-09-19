#!/usr/bin/env node
/**
 * Scrape external retailer paddle listings and match to gear master.
 *
 * Usage:
 *   npm run scrape:retailers
 *   npm run scrape:retailers -- --retailer "Pickleball Central"
 *   npm run scrape:retailers -- --retailer "Pickleball Superstore" --retailer "Pickleball Central"
 *   npm run scrape:retailers -- --retailer "Pickleball ONE" --reset
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../src/lib/matching/matcher";
import { getRetailerSeed, RETAILER_SEEDS } from "./data/retailers.seed";
import {
  createEmptyPipelineStats,
  printGrandSummary,
  printPipelineSummary,
  processRetailerListings,
  type DbRetailer,
  type RetailerPipelineStats,
} from "./lib/retailer-pipeline";
import { getScraperForSeed } from "./lib/retailer-scrapers/index";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

function parseRetailerFilters(): string[] {
  const names: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--retailer" && process.argv[i + 1]) {
      names.push(process.argv[i + 1]);
    }
  }
  return names;
}

function wantsReset(): boolean {
  return process.argv.includes("--reset");
}

async function resetRetailerListings(
  supabase: SupabaseClient,
  retailer: DbRetailer,
): Promise<void> {
  const { error: priceError } = await supabase
    .from("gear_prices")
    .delete()
    .eq("retailer_id", retailer.id);
  if (priceError) {
    throw new Error(`Failed to reset prices for ${retailer.name}: ${priceError.message}`);
  }

  const { error: mappingError } = await supabase
    .from("retailer_product_mappings")
    .delete()
    .eq("retailer_id", retailer.id);
  if (mappingError) {
    throw new Error(
      `Failed to reset mappings for ${retailer.name}: ${mappingError.message}`,
    );
  }

  console.log(`  reset existing prices and mappings for ${retailer.name}`);
}

async function loadGears(supabase: SupabaseClient): Promise<MasterGearRecord[]> {
  const { data, error } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", SPORT_ID);

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  return (data ?? []) as MasterGearRecord[];
}

async function loadRetailerByName(
  supabase: SupabaseClient,
  name: string,
): Promise<DbRetailer> {
  const { data, error } = await supabase
    .from("retailers")
    .select("id, name, discount_rate")
    .eq("name", name)
    .maybeSingle();

  if (error) {
    throw new Error(`Retailer lookup failed for ${name}: ${error.message}`);
  }

  if (!data) {
    throw new Error(`Retailer not found: "${name}". Run npm run seed:retailers first.`);
  }

  return data as DbRetailer;
}

async function main() {
  console.log("Scrape & match external retailers");
  console.log("=================================");

  const filters = parseRetailerFilters();
  const seeds =
    filters.length > 0
      ? filters.map((name) => {
          const seed = getRetailerSeed(name);
          if (!seed) {
            throw new Error(`Unknown retailer seed: "${name}"`);
          }
          return seed;
        })
      : RETAILER_SEEDS.filter((seed) => seed.scraper !== "none");

  const supabase = createAdminClient();
  const gears = await loadGears(supabase);
  console.log(`Loaded ${gears.length} master gears`);
  console.log(`Target retailers: ${seeds.map((s) => s.name).join(", ")}`);

  const allStats: RetailerPipelineStats[] = [];

  for (const seed of seeds) {
    const scraper = getScraperForSeed(seed);

    try {
      console.log(`\n[scrape] ${seed.name}`);
      const scrapeResult = await scraper.scrape(seed);
      console.log(`  source: ${scrapeResult.source}`);

      if (scrapeResult.skipped) {
        const stats = createEmptyPipelineStats(seed.name);
        stats.skippedScrape = 1;
        console.warn(`  skipped: ${scrapeResult.skipReason}`);
        allStats.push(stats);
        continue;
      }

      console.log(`  collected: ${scrapeResult.products.length} paddle listings`);

      const retailer = await loadRetailerByName(supabase, seed.name);
      if (wantsReset()) {
        await resetRetailerListings(supabase, retailer);
      }
      const stats = await processRetailerListings(
        supabase,
        retailer,
        scrapeResult.products,
        gears,
      );
      printPipelineSummary(stats);
      allStats.push(stats);
    } catch (error) {
      const stats = createEmptyPipelineStats(seed.name);
      const message = error instanceof Error ? error.message : String(error);
      stats.errors.push(message);
      console.error(`  ✗ ${seed.name}: ${message}`);
      allStats.push(stats);
    }
  }

  printGrandSummary(allStats);

  const totalErrors = allStats.reduce((sum, s) => sum + s.errors.length, 0);
  if (totalErrors > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\nFatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
