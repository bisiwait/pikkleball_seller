#!/usr/bin/env node
/**
 * Suggest Amazon.com ASINs via DuckDuckGo (finds public amazon.com /dp/ links).
 * Does NOT scrape amazon.com directly. Matches titles with existing gear matcher.
 *
 * Usage:
 *   npm run suggest:amazon-us-asins -- --limit 20
 *   npm run suggest:amazon-us-asins -- --apply --write-csv
 *   npm run suggest:amazon-us-asins -- --apply --write-csv --revalidate
 *
 * Then review scripts/data/amazon-us-asins.csv (asin_source=auto) before full trust.
 */

import { writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { ExternalProductInput, MasterGearRecord } from "../src/lib/matching/matcher";
import { buildAmazonUsDpUrl } from "./lib/intl-price-sync/amazon-asin-url";
import {
  fetchDdgHtml,
  parseDdgAmazonHits,
  sleep,
} from "./lib/intl-price-sync/ddg-amazon-search";
import {
  buildUsSearchKeywords,
  pickBestUsListingMatch,
} from "./lib/intl-price-sync/gear-search";
import { US_LISTING_AUTO_MIN_SCORE } from "./lib/intl-price-sync/constants";
import { loadAmazonUsRetailerId } from "./lib/intl-price-sync/amazon-search-links";
import { createAdminClient } from "./lib/supabase-admin";
import { revalidateSiteCache } from "./lib/revalidate-site";
import { isAmazonUsSearchUrl } from "../src/lib/market/amazon-us";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const DDG_DELAY_MS = 2200;
const CSV_PATH = resolve(process.cwd(), "scripts/data/amazon-us-asins.csv");
const PLACEHOLDER_PRICE = 99;

function parseLimit(): number | null {
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--limit" && process.argv[i + 1]) {
      const n = Number(process.argv[i + 1]);
      if (Number.isFinite(n) && n > 0) return n;
    }
  }
  return null;
}

function hitsToCandidates(hits: ReturnType<typeof parseDdgAmazonHits>): ExternalProductInput[] {
  return hits.map((hit) => ({
    title: hit.title || hit.amazonUrl,
    price: PLACEHOLDER_PRICE,
    url: hit.asin ? buildAmazonUsDpUrl(hit.asin) : hit.amazonUrl,
    inStock: true,
    currency: "USD",
  }));
}

async function findAsinForGear(
  gear: MasterGearRecord,
  allGears: MasterGearRecord[],
): Promise<{ asin: string; score: number; title: string } | null> {
  const keywords = buildUsSearchKeywords(gear).slice(0, 3);

  for (const keyword of keywords) {
    const query = `site:amazon.com ${keyword}`;
    const html = await fetchDdgHtml(query);
    const hits = parseDdgAmazonHits(html);
    const candidates = hitsToCandidates(hits);
    const best = pickBestUsListingMatch(candidates, gear, allGears);
    if (best && best.score >= US_LISTING_AUTO_MIN_SCORE) {
      const asinMatch = best.external.url.match(/\/dp\/([A-Z0-9]{10})/i);
      const asin = asinMatch?.[1]?.toUpperCase();
      if (asin) {
        return { asin, score: best.score, title: best.external.title };
      }
    }
    await sleep(DDG_DELAY_MS);
  }

  return null;
}

function csvEscape(value: string): string {
  if (/[",\n\r]/.test(value)) {
    return `"${value.replace(/"/g, '""')}"`;
  }
  return value;
}

async function main() {
  const limit = parseLimit();
  const apply = process.argv.includes("--apply");
  const writeCsv = process.argv.includes("--write-csv");
  const revalidate = process.argv.includes("--revalidate");
  const skipFilled = !process.argv.includes("--force");

  const supabase = createAdminClient();
  const amazonRetailerId = await loadAmazonUsRetailerId(supabase);

  const { data: gears, error: gearError } = await supabase
    .from("gears")
    .select("id, brand, model, slug, specs")
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (gearError) {
    throw new Error(`Failed to load gears: ${gearError.message}`);
  }

  const allGears = (gears ?? []) as MasterGearRecord[];

  const { data: prices } = await supabase
    .from("gear_prices")
    .select("gear_id, product_url")
    .eq("retailer_id", amazonRetailerId);

  const urlByGearId = new Map(
    (prices ?? []).map((row) => [row.gear_id as string, String(row.product_url ?? "")]),
  );

  let targets = allGears.filter((gear) => {
    const url = urlByGearId.get(gear.id) ?? "";
    if (!url) return true;
    if (skipFilled && url && !isAmazonUsSearchUrl(url)) return false;
    return isAmazonUsSearchUrl(url) || !url;
  });

  if (limit) {
    targets = targets.slice(0, limit);
  }

  console.log(
    `Suggest Amazon ASINs for ${targets.length} gear(s) (apply=${apply}, DDG delay ${DDG_DELAY_MS}ms)\n`,
  );

  const resolved = new Map<
    string,
    { asin: string; score: number; title: string }
  >();
  let matched = 0;
  let missed = 0;

  for (let i = 0; i < targets.length; i += 1) {
    const gear = targets[i];
    process.stdout.write(
      `[${i + 1}/${targets.length}] ${gear.brand} ${gear.model} … `,
    );

    try {
      const result = await findAsinForGear(gear, allGears);
      if (result) {
        matched += 1;
        resolved.set(gear.slug, result);
        console.log(`✓ ${result.asin} (score ${result.score.toFixed(2)})`);
      } else {
        missed += 1;
        console.log("— no match");
      }
    } catch (error) {
      missed += 1;
      console.log(`✗ ${error instanceof Error ? error.message : error}`);
    }

    if (i < targets.length - 1) {
      await sleep(DDG_DELAY_MS);
    }
  }

  console.log(`\nMatched ${matched}, missed ${missed}`);

  if (apply && resolved.size > 0) {
    const now = new Date().toISOString();
    for (const gear of allGears) {
      const hit = resolved.get(gear.slug);
      if (!hit) continue;

      const { error } = await supabase.from("gear_prices").upsert(
        {
          gear_id: gear.id,
          retailer_id: amazonRetailerId,
          raw_price: PLACEHOLDER_PRICE,
          effective_price: PLACEHOLDER_PRICE,
          currency: "USD",
          in_stock: true,
          product_url: buildAmazonUsDpUrl(hit.asin),
          last_checked_at: now,
        },
        { onConflict: "gear_id,retailer_id" },
      );

      if (error) {
        console.error(`Upsert failed ${gear.slug}: ${error.message}`);
      }
    }
    console.log(`Upserted ${resolved.size} Amazon /dp/ rows (price placeholder $${PLACEHOLDER_PRICE}).`);
    if (revalidate) {
      await revalidateSiteCache();
      console.log("Revalidated site cache.");
    }
  }

  if (writeCsv && resolved.size > 0) {
    const lines: string[] = [
      "# asin filled by suggest:amazon-us-asins — verify high-traffic rows on amazon.com",
      "slug,brand,model,asin,price_usd,in_stock,amazon_search_url,match_score",
    ];

    for (const gear of allGears) {
      const hit = resolved.get(gear.slug);
      const asin = hit?.asin ?? "";
      const score = hit ? hit.score.toFixed(2) : "";
      const productUrl = urlByGearId.get(gear.id) ?? "";
      lines.push(
        [
          csvEscape(gear.slug),
          csvEscape(gear.brand),
          csvEscape(gear.model),
          asin,
          hit ? String(PLACEHOLDER_PRICE) : "",
          "true",
          csvEscape(productUrl),
          score,
        ].join(","),
      );
    }

    writeFileSync(CSV_PATH, `${lines.join("\n")}\n`, "utf8");
    console.log(`Wrote ${CSV_PATH}`);
  }
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
