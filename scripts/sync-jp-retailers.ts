#!/usr/bin/env node
/**
 * Sync Japan affiliate retailer prices in order:
 *   Amazon.co.jp → 楽天市場 → Yahoo!ショッピング
 *
 * Usage:
 *   npm run sync:jp
 *   npm run sync:jp -- --limit 20
 *   npm run sync:jp -- --retailer "Amazon.co.jp"
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../src/lib/matching/matcher";
import {
  AMAZON_API_DELAY_MS,
  JP_SYNC_RETAILER_ORDER,
  RAKUTEN_API_DELAY_MS,
  YAHOO_API_DELAY_MS,
} from "./lib/jp-price-sync/constants";
import {
  resolveAmazonPaApiConfig,
  searchAmazonJpProducts,
} from "./lib/jp-price-sync/amazon-paapi";
import {
  loadAmazonJpRetailerId,
  loadGearsWithOtherJpPrices,
  upsertAmazonJpSearchLinks,
} from "./lib/jp-price-sync/amazon-search-links";
import {
  buildJpSearchKeyword,
  buildJpSearchKeywordFallback,
  pickBestListingMatch,
  sleep,
} from "./lib/jp-price-sync/gear-search";
import {
  resolveRakutenApiConfig,
  searchRakutenProducts,
} from "./lib/jp-price-sync/rakuten-search";
import {
  resolveYahooShoppingAppId,
  searchYahooShoppingProducts,
} from "./lib/jp-price-sync/yahoo-search";
import {
  createEmptyPipelineStats,
  printGrandSummary,
  printPipelineSummary,
  processJpGearSearchMatches,
  type DbRetailer,
  type JpGearSearchMatch,
  type RetailerPipelineStats,
} from "./lib/retailer-pipeline";
import { createAdminClient } from "./lib/supabase-admin";
import { revalidateSiteCache } from "./lib/revalidate-site";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

interface SyncOptions {
  limit: number | null;
  retailers: string[];
}

function parseLimit(): number | null {
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--limit" && process.argv[i + 1]) {
      const parsed = Number(process.argv[i + 1]);
      if (Number.isFinite(parsed) && parsed > 0) return parsed;
    }
  }
  return null;
}

function parseRetailerFilters(): string[] {
  const names: string[] = [];
  for (let i = 0; i < process.argv.length; i += 1) {
    if (process.argv[i] === "--retailer" && process.argv[i + 1]) {
      names.push(process.argv[i + 1]);
    }
  }
  return names;
}

function resolveSyncOptions(): SyncOptions {
  const filters = parseRetailerFilters();
  const retailers =
    filters.length > 0
      ? JP_SYNC_RETAILER_ORDER.filter((name) => filters.includes(name))
      : [...JP_SYNC_RETAILER_ORDER];

  if (filters.length > 0 && retailers.length === 0) {
    throw new Error(
      `Unknown --retailer filter. Allowed: ${JP_SYNC_RETAILER_ORDER.join(", ")}`,
    );
  }

  return { limit: parseLimit(), retailers };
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

async function syncMarketplaceByGearSearch(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  input: {
    retailerName: string;
    stepLabel: string;
    search: (keyword: string) => Promise<import("../src/lib/matching/matcher").ExternalProductInput[]>;
    delayMs: number;
    limit: number | null;
  },
): Promise<RetailerPipelineStats> {
  const retailer = await loadRetailerByName(supabase, input.retailerName);
  const targetGears = input.limit ? gears.slice(0, input.limit) : gears;
  const matches: JpGearSearchMatch[] = [];

  console.log(
    `\n${input.stepLabel} ${input.retailerName} — searching ${targetGears.length} gears`,
  );

  for (let index = 0; index < targetGears.length; index += 1) {
    const gear = targetGears[index];

    try {
      let candidates = await input.search(buildJpSearchKeyword(gear));
      let picked = pickBestListingMatch(candidates, gear, gears);

      if (!picked) {
        const fallbackKeyword = buildJpSearchKeywordFallback(gear);
        const primaryKeyword = buildJpSearchKeyword(gear);
        if (fallbackKeyword !== primaryKeyword) {
          await sleep(input.delayMs);
          candidates = await input.search(fallbackKeyword);
          picked = pickBestListingMatch(candidates, gear, gears);
        }
      }

      if (picked) {
        matches.push({ gear, external: picked.external, score: picked.score });
        console.log(
          `  ✓ ${gear.brand} ${gear.model} — ¥${picked.external.price.toLocaleString("ja-JP")}`,
        );
      } else {
        console.warn(`  ✗ ${gear.brand} ${gear.model} — no match`);
      }
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`  ✗ ${gear.brand} ${gear.model}: ${message}`);
    }

    if (index < targetGears.length - 1) {
      await sleep(input.delayMs);
    }
  }

  const stats = await processJpGearSearchMatches(supabase, retailer, matches);
  printPipelineSummary(stats);
  return stats;
}

async function syncAmazonJp(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  limit: number | null,
): Promise<RetailerPipelineStats> {
  const config = resolveAmazonPaApiConfig();
  if (!config) {
    const affiliateTag = (process.env.AFFILIATE_AMAZON_JP_TAG ?? "").trim();
    if (!affiliateTag) {
      const stats = createEmptyPipelineStats("Amazon.co.jp");
      stats.skippedScrape = 1;
      console.log(
        "\n⚠ Amazon.co.jp skipped — set AFFILIATE_AMAZON_JP_TAG (PA-API keys optional until full approval)",
      );
      return stats;
    }

    console.log(
      "\n[1/3] Amazon.co.jp — PA-API unavailable, bootstrapping search affiliate links",
    );

    const amazonRetailerId = await loadAmazonJpRetailerId(supabase);
    const candidates = await loadGearsWithOtherJpPrices(supabase);
    const targetGears = limit ? candidates.slice(0, limit) : candidates;

    const upserted = await upsertAmazonJpSearchLinks(
      supabase,
      targetGears,
      amazonRetailerId,
    );

    const stats = createEmptyPipelineStats("Amazon.co.jp");
    stats.total = targetGears.length;
    stats.pricesUpdated = upserted;
    stats.autoMatched = upserted;
    printPipelineSummary(stats);
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, {
    retailerName: "Amazon.co.jp",
    stepLabel: "[1/3]",
    search: (keyword) => searchAmazonJpProducts(keyword, config),
    delayMs: AMAZON_API_DELAY_MS,
    limit,
  });
}

async function syncRakuten(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  limit: number | null,
): Promise<RetailerPipelineStats> {
  const rakutenConfig = resolveRakutenApiConfig();
  if (!rakutenConfig) {
    const stats = createEmptyPipelineStats("楽天市場");
    stats.skippedScrape = 1;
    console.log(
      "\n⚠ 楽天市場 skipped — set RAKUTEN_APPLICATION_ID and RAKUTEN_ACCESS_KEY",
    );
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, {
    retailerName: "楽天市場",
    stepLabel: "[2/3]",
    search: (keyword) => searchRakutenProducts(keyword, rakutenConfig),
    delayMs: RAKUTEN_API_DELAY_MS,
    limit,
  });
}

async function syncYahooShopping(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  limit: number | null,
): Promise<RetailerPipelineStats> {
  const appId = resolveYahooShoppingAppId();
  if (!appId) {
    const stats = createEmptyPipelineStats("Yahoo!ショッピング");
    stats.skippedScrape = 1;
    console.log("\n⚠ Yahoo!ショッピング skipped — set YAHOO_SHOPPING_APP_ID");
    return stats;
  }

  return syncMarketplaceByGearSearch(supabase, gears, {
    retailerName: "Yahoo!ショッピング",
    stepLabel: "[3/3]",
    search: (keyword) => searchYahooShoppingProducts(keyword, appId),
    delayMs: YAHOO_API_DELAY_MS,
    limit,
  });
}

async function main() {
  console.log("Sync Japan affiliate retailers");
  console.log("Order: Amazon.co.jp → 楽天市場 → Yahoo!ショッピング");
  console.log("===============================================");

  const options = resolveSyncOptions();
  const supabase = createAdminClient();
  const gears = await loadGears(supabase);

  console.log(`Loaded ${gears.length} paddle gears`);
  if (options.limit) {
    console.log(`API search limit: ${options.limit} gears per marketplace`);
  }

  const allStats: RetailerPipelineStats[] = [];

  for (const retailerName of options.retailers) {
    if (retailerName === "Amazon.co.jp") {
      allStats.push(await syncAmazonJp(supabase, gears, options.limit));
      continue;
    }
    if (retailerName === "楽天市場") {
      allStats.push(await syncRakuten(supabase, gears, options.limit));
      continue;
    }
    if (retailerName === "Yahoo!ショッピング") {
      allStats.push(await syncYahooShopping(supabase, gears, options.limit));
    }
  }

  printGrandSummary(allStats);
  await revalidateSiteCache();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
