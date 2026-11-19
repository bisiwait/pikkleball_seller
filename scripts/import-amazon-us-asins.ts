#!/usr/bin/env node
/**
 * Upsert Amazon.com /dp/ links from a curated CSV (manual ASIN mapping).
 *
 * Does not call Amazon APIs or scrape Amazon pages — you supply ASINs you verified
 * on amazon.com (browser, SiteStripe, etc.).
 *
 * Usage:
 *   npm run import:amazon-us-asins -- --file scripts/data/amazon-us-asins.csv
 *   npm run import:amazon-us-asins -- --file path/to.csv --apply
 *   npm run import:amazon-us-asins -- --file path/to.csv --apply --revalidate
 *
 * CSV columns (header required):
 *   slug,asin
 * Optional: price_usd, in_stock
 *
 * Example: scripts/data/amazon-us-asins.example.csv
 */

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import {
  buildAmazonUsDpUrl,
  normalizeAmazonUsAsin,
} from "./lib/intl-price-sync/amazon-asin-url";
import { AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD } from "../src/lib/market/amazon-us";
import { loadAmazonUsRetailerId } from "./lib/intl-price-sync/amazon-search-links";
import { createAdminClient } from "./lib/supabase-admin";
import { revalidateSiteCache } from "./lib/revalidate-site";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

interface CsvRow {
  slug: string;
  asin: string;
  priceUsd: number | null;
  inStock: boolean | null;
  lineNumber: number;
}

function parseArgs(): { filePath: string; apply: boolean; revalidate: boolean } {
  let filePath = "";
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--file" && process.argv[i + 1]) {
      filePath = process.argv[i + 1];
      break;
    }
  }
  if (!filePath) {
    throw new Error(
      "Missing --file. Example: npm run import:amazon-us-asins -- --file scripts/data/amazon-us-asins.csv --apply",
    );
  }
  return {
    filePath: resolve(process.cwd(), filePath),
    apply: process.argv.includes("--apply"),
    revalidate: process.argv.includes("--revalidate"),
  };
}

/** Minimal CSV parser (quoted fields, commas). */
function parseCsvLine(line: string): string[] {
  const fields: string[] = [];
  let current = "";
  let inQuotes = false;

  for (let i = 0; i < line.length; i += 1) {
    const char = line[i];
    if (char === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i += 1;
      } else {
        inQuotes = !inQuotes;
      }
      continue;
    }
    if (char === "," && !inQuotes) {
      fields.push(current.trim());
      current = "";
      continue;
    }
    current += char;
  }
  fields.push(current.trim());
  return fields;
}

function parseCsv(content: string): { rows: CsvRow[]; skippedEmptyAsin: number } {
  const lines = content.split(/\r?\n/);
  let header: string[] | null = null;
  const rows: CsvRow[] = [];
  let skippedEmptyAsin = 0;

  for (let index = 0; index < lines.length; index += 1) {
    const lineNumber = index + 1;
    const raw = lines[index].trim();
    if (!raw || raw.startsWith("#")) continue;

    const fields = parseCsvLine(raw);
    if (!header) {
      header = fields.map((h) => h.toLowerCase().replace(/^\uFEFF/, ""));
      continue;
    }

    const slugIdx = header.indexOf("slug");
    const asinIdx = header.indexOf("asin");
    if (slugIdx < 0 || asinIdx < 0) {
      throw new Error("CSV header must include slug and asin columns");
    }

    const slug = fields[slugIdx]?.trim() ?? "";
    const asinRaw = fields[asinIdx]?.trim() ?? "";
    if (!slug) {
      console.warn(`  skip line ${lineNumber}: empty slug`);
      continue;
    }
    if (!asinRaw) {
      skippedEmptyAsin += 1;
      continue;
    }

    let priceUsd: number | null = null;
    const priceIdx = header.indexOf("price_usd");
    if (priceIdx >= 0 && fields[priceIdx]?.trim()) {
      const parsed = Number(fields[priceIdx].replace(/,/g, ""));
      if (!Number.isFinite(parsed) || parsed <= 0) {
        throw new Error(`Invalid price_usd on line ${lineNumber}: ${fields[priceIdx]}`);
      }
      priceUsd = Math.round(parsed * 100) / 100;
    }

    let inStock: boolean | null = null;
    const stockIdx = header.indexOf("in_stock");
    if (stockIdx >= 0 && fields[stockIdx]?.trim()) {
      const token = fields[stockIdx].trim().toLowerCase();
      if (["true", "1", "yes", "y"].includes(token)) inStock = true;
      else if (["false", "0", "no", "n"].includes(token)) inStock = false;
      else {
        throw new Error(`Invalid in_stock on line ${lineNumber}: ${fields[stockIdx]}`);
      }
    }

    rows.push({ slug, asin: asinRaw, priceUsd, inStock, lineNumber });
  }

  if (!header) {
    throw new Error("CSV is empty or has no header row");
  }

  return { rows, skippedEmptyAsin };
}

function parseInStock(value: boolean | null, fallback: boolean): boolean {
  return value === null ? fallback : value;
}

async function main() {
  const { filePath, apply, revalidate } = parseArgs();
  const csvText = readFileSync(filePath, "utf8");
  const { rows, skippedEmptyAsin } = parseCsv(csvText);

  if (skippedEmptyAsin > 0) {
    console.log(`Skipped ${skippedEmptyAsin} row(s) with empty asin (fill CSV incrementally).`);
  }

  if (rows.length === 0) {
    console.log("No rows with asin filled in CSV.");
    return;
  }

  const supabase = createAdminClient();
  const amazonRetailerId = await loadAmazonUsRetailerId(supabase);

  const slugs = [...new Set(rows.map((row) => row.slug))];
  const { data: gears, error: gearError } = await supabase
    .from("gears")
    .select("id, slug, brand, model")
    .eq("sport_id", "pickleball")
    .in("slug", slugs);

  if (gearError) {
    throw new Error(`Failed to load gears: ${gearError.message}`);
  }

  const gearBySlug = new Map(
    (gears ?? []).map((gear) => [gear.slug as string, gear]),
  );

  let ok = 0;
  let failed = 0;

  console.log(
    `${apply ? "Apply" : "Dry run"} — ${rows.length} row(s) from ${filePath}\n`,
  );

  for (const row of rows) {
    const gear = gearBySlug.get(row.slug);
    if (!gear) {
      console.error(`  ✗ line ${row.lineNumber}: unknown slug "${row.slug}"`);
      failed += 1;
      continue;
    }

    const asin = normalizeAmazonUsAsin(row.asin);
    if (!asin) {
      console.error(
        `  ✗ line ${row.lineNumber}: invalid ASIN "${row.asin}" (${gear.brand} ${gear.model})`,
      );
      failed += 1;
      continue;
    }

    const productUrl = buildAmazonUsDpUrl(asin);

    const { data: existing } = await supabase
      .from("gear_prices")
      .select("raw_price, effective_price, in_stock")
      .eq("gear_id", gear.id)
      .eq("retailer_id", amazonRetailerId)
      .maybeSingle();

    const rawPrice =
      row.priceUsd ??
      existing?.raw_price ??
      AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD;
    const effectivePrice =
      row.priceUsd ??
      existing?.effective_price ??
      AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD;
    const inStock = parseInStock(row.inStock, existing?.in_stock ?? true);

    const priceNote =
      row.priceUsd === null && !existing
        ? " (placeholder price — set price_usd in CSV or update later)"
        : "";

    console.log(
      `  ${apply ? "→" : "·"} ${gear.brand} ${gear.model} — ${asin} ${productUrl}${priceNote}`,
    );

    if (!apply) {
      ok += 1;
      continue;
    }

    const now = new Date().toISOString();
    const { error: upsertError } = await supabase.from("gear_prices").upsert(
      {
        gear_id: gear.id,
        retailer_id: amazonRetailerId,
        raw_price: rawPrice,
        effective_price: effectivePrice,
        currency: "USD",
        in_stock: inStock,
        product_url: productUrl,
        last_checked_at: now,
      },
      { onConflict: "gear_id,retailer_id" },
    );

    if (upsertError) {
      console.error(`  ✗ upsert failed: ${upsertError.message}`);
      failed += 1;
      continue;
    }

    ok += 1;
  }

  console.log(`\nSummary: ${ok} ok, ${failed} failed`);
  if (!apply) {
    console.log("Dry run only. Re-run with --apply to write to Supabase.");
  } else if (revalidate && ok > 0) {
    await revalidateSiteCache();
    console.log("Triggered site revalidation.");
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
