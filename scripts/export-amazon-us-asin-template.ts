#!/usr/bin/env node
/**
 * Write a CSV template for manual Amazon.com ASIN entry (all pickleball gears).
 *
 * Usage:
 *   npm run export:amazon-us-asin-template
 *   npm run export:amazon-us-asin-template -- --out scripts/data/amazon-us-asins.csv
 */

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { MasterGearRecord } from "../src/lib/matching/matcher";
import { buildAmazonUsSearchUrl } from "../src/lib/market/amazon-us";
import { buildUsAmazonSearchKeyword } from "../src/lib/market/amazon-us-search-keyword";
import { normalizeAmazonUsAsin } from "./lib/intl-price-sync/amazon-asin-url";
import { isAmazonUsSearchUrl } from "../src/lib/market/amazon-us";
import { loadAmazonUsRetailerId } from "./lib/intl-price-sync/amazon-search-links";
import { createAdminClient } from "./lib/supabase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

/** Amazon US で ASIN が見つかりやすい順（DTC 専売・Blemish は後ろ）。 */
const EXPORT_BRAND_PRIORITY: readonly string[] = [
  "JOOLA",
  "Selkirk",
  "CRBN",
  "Paddletek",
  "Gearbox",
  "Wilson",
  "Head",
  "Franklin",
  "Diadem",
  "Six Zero",
  "Vatic Pro",
  "Honolulu Pickleball Company",
  "Bread & Butter",
  "Friday",
  "Pickleball Central",
  "Pickleball Warehouse",
  "JustPaddles",
  "Pickleball Superstore",
  "11SIX24",
];

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

function parseOutPath(): string {
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--out" && process.argv[i + 1]) {
      return resolve(process.cwd(), process.argv[i + 1]);
    }
  }
  return resolve(process.cwd(), "scripts/data/amazon-us-asins.csv");
}

function sortGearsForAmazonWork(a: MasterGearRecord, b: MasterGearRecord): number {
  const pa = EXPORT_BRAND_PRIORITY.indexOf(a.brand);
  const pb = EXPORT_BRAND_PRIORITY.indexOf(b.brand);
  const sa = pa === -1 ? 500 : pa;
  const sb = pb === -1 ? 500 : pb;
  if (sa !== sb) return sa - sb;
  return a.model.localeCompare(b.model);
}

function extractAsinFromProductUrl(productUrl: string): string {
  if (isAmazonUsSearchUrl(productUrl)) return "";
  return normalizeAmazonUsAsin(productUrl) ?? "";
}

async function main() {
  const outPath = parseOutPath();
  const supabase = createAdminClient();
  const amazonRetailerId = await loadAmazonUsRetailerId(supabase);

  const { data: gears, error: gearError } = await supabase
    .from("gears")
    .select("id, slug, brand, model")
    .eq("sport_id", "pickleball");

  if (gearError) {
    throw new Error(`Failed to load gears: ${gearError.message}`);
  }

  const gearList = [...((gears ?? []) as MasterGearRecord[])].sort(sortGearsForAmazonWork);
  const gearIds = new Set(gearList.map((g) => g.id as string));

  const { data: prices, error: priceError } = await supabase
    .from("gear_prices")
    .select("gear_id, product_url, raw_price, in_stock")
    .eq("retailer_id", amazonRetailerId);

  if (priceError) {
    throw new Error(`Failed to load Amazon prices: ${priceError.message}`);
  }

  const priceByGearId = new Map(
    (prices ?? [])
      .filter((row) => gearIds.has(row.gear_id as string))
      .map((row) => [row.gear_id as string, row]),
  );

  const lines: string[] = [
    "# Work top-to-bottom: JOOLA/Selkirk first. Skip if no Amazon listing.",
    "slug,brand,model,asin,price_usd,in_stock,amazon_search_url",
  ];

  let withAsin = 0;
  let searchOnly = 0;

  for (const gear of gearList) {
    const price = priceByGearId.get(gear.id as string);
    const productUrl = String(price?.product_url ?? "");
    const asin = productUrl ? extractAsinFromProductUrl(productUrl) : "";
    const isSearch = productUrl ? isAmazonUsSearchUrl(productUrl) : false;

    if (asin) withAsin += 1;
    else if (isSearch) searchOnly += 1;

    const searchUrl = buildAmazonUsSearchUrl(
      buildUsAmazonSearchKeyword(gear as MasterGearRecord),
    );

    lines.push(
      [
        csvEscape(gear.slug as string),
        csvEscape(gear.brand as string),
        csvEscape(gear.model as string),
        asin,
        "",
        "true",
        csvEscape(searchUrl),
      ].join(","),
    );
  }

  writeFileSync(outPath, `${lines.join("\n")}\n`, "utf8");

  console.log(`Wrote ${gearList.length} rows → ${outPath}`);
  console.log(`  First row: ${gearList[0]?.brand} ${gearList[0]?.model}`);
  console.log(`  /dp/ ASIN: ${withAsin} | search placeholders: ${searchOnly}`);
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
