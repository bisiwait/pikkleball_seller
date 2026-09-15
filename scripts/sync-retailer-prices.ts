#!/usr/bin/env node
/**
 * Sync external retailer listings to gear_prices via entity resolution.
 *
 * Usage:
 *   npm run sync:retailer
 *   npm run sync:retailer -- --file scripts/data/retailer-products.mock.json
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { ExternalProductInput } from "../src/lib/matching/matcher";
import {
  printGrandSummary,
  printPipelineSummary,
  processRetailerListings,
  type DbRetailer,
} from "./lib/retailer-pipeline";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";
const DEFAULT_DATA_FILE = "scripts/data/retailer-products.mock.json";

interface RetailerProductFile {
  retailerName: string;
  products: ExternalProductInput[];
}

function parseDataFileArg(): string {
  const idx = process.argv.indexOf("--file");
  if (idx === -1 || !process.argv[idx + 1]) {
    return DEFAULT_DATA_FILE;
  }
  return process.argv[idx + 1];
}

function loadRetailerProducts(filePath: string): RetailerProductFile {
  const absolute = resolve(process.cwd(), filePath);
  const raw = readFileSync(absolute, "utf8");
  return JSON.parse(raw) as RetailerProductFile;
}

async function main() {
  console.log("External retailer → gear master sync");
  console.log("====================================");

  const filePath = parseDataFileArg();
  const payload = loadRetailerProducts(filePath);
  const supabase = createAdminClient();

  const { data: gears, error: gearError } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", SPORT_ID);

  if (gearError) {
    throw new Error(`Failed to load gears: ${gearError.message}`);
  }

  const { data: retailer, error: retailerError } = await supabase
    .from("retailers")
    .select("id, name, discount_rate")
    .eq("name", payload.retailerName)
    .maybeSingle();

  if (retailerError || !retailer) {
    throw new Error(
      `Retailer not found: "${payload.retailerName}". Run npm run seed:retailers first.`,
    );
  }

  console.log(`Loaded ${gears?.length ?? 0} master gears`);
  console.log(`Input file: ${filePath}`);

  const stats = await processRetailerListings(
    supabase,
    retailer as DbRetailer,
    payload.products,
    gears ?? [],
  );

  printPipelineSummary(stats);
  printGrandSummary([stats]);

  if (stats.errors.length > 0) {
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\nFatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
