#!/usr/bin/env node
/**
 * Sync international affiliate retailer prices (Amazon.com via PA-API).
 *
 * Usage:
 *   npm run sync:intl
 *   npm run sync:intl -- --limit 20
 *   npm run sync:intl -- --missing-only
 *   npm run sync:intl -- --upgrade-search
 *   npm run sync:intl -- --force
 *
 * Requires for PA-API product links:
 *   AMAZON_PA_API_ACCESS_KEY, AMAZON_PA_API_SECRET_KEY, AFFILIATE_AMAZON_TAG
 *
 * Without PA-API keys, falls back to npm run bootstrap:amazon-us search links.
 */

import { resolve } from "node:path";
import { config as loadEnv } from "dotenv";
import type { SupabaseClient } from "@supabase/supabase-js";
import { isAmazonUsSearchUrl } from "../src/lib/market/amazon-us";
import type { MasterGearRecord } from "../src/lib/matching/matcher";
import {
  resolveAmazonUsPaApiConfig,
  searchAmazonUsProducts,
} from "./lib/intl-price-sync/amazon-paapi";
import {
  loadAmazonUsRetailerId,
  loadGearsWithOtherIntlPrices,
  upsertAmazonUsSearchLinks,
} from "./lib/intl-price-sync/amazon-search-links";
import {
  AMAZON_US_API_DELAY_MS,
  INTL_AMAZON_RETAILER_NAME,
  US_SEARCH_KEYWORD_MAX,
} from "./lib/intl-price-sync/constants";
import {
  buildUsSearchKeywords,
  pickBestUsListingMatch,
  sleep,
} from "./lib/intl-price-sync/gear-search";
import {
  loadPickleballGears,
  syncMarketplaceByGearSearch,
} from "./lib/marketplace-gear-sync";
import {
  createEmptyPipelineStats,
  printGrandSummary,
  printPipelineSummary,
  type RetailerPipelineStats,
} from "./lib/retailer-pipeline";
import { createAdminClient } from "./lib/supabase-admin";
import { revalidateSiteCache } from "./lib/revalidate-site";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

interface SyncOptions {
  limit: number | null;
  missingOnly: boolean;
  upgradeSearch: boolean;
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

function resolveSyncOptions(): SyncOptions {
  const force = process.argv.includes("--force");
  return {
    limit: parseLimit(),
    missingOnly: force ? false : process.argv.includes("--missing-only"),
    upgradeSearch: process.argv.includes("--upgrade-search"),
  };
}

async function loadGearIdsWithAmazonSearchLinks(
  supabase: SupabaseClient,
  amazonRetailerId: string,
): Promise<Set<string>> {
  const { data, error } = await supabase
    .from("gear_prices")
    .select("gear_id, product_url")
    .eq("retailer_id", amazonRetailerId);

  if (error) {
    throw new Error(`Failed to load Amazon prices: ${error.message}`);
  }

  return new Set(
    (data ?? [])
      .filter((row) => isAmazonUsSearchUrl(String(row.product_url ?? "")))
      .map((row) => row.gear_id as string),
  );
}

function filterTargetGears(
  gears: MasterGearRecord[],
  options: SyncOptions,
  searchLinkGearIds: Set<string>,
): MasterGearRecord[] {
  if (options.upgradeSearch) {
    return gears.filter((gear) => searchLinkGearIds.has(gear.id));
  }
  return gears;
}

async function syncAmazonUs(
  supabase: SupabaseClient,
  allGears: MasterGearRecord[],
  options: SyncOptions,
): Promise<RetailerPipelineStats> {
  const config = resolveAmazonUsPaApiConfig();
  const amazonRetailerId = await loadAmazonUsRetailerId(supabase);
  const searchLinkGearIds = await loadGearIdsWithAmazonSearchLinks(
    supabase,
    amazonRetailerId,
  );

  if (!config) {
    const affiliateTag = (process.env.AFFILIATE_AMAZON_TAG ?? "").trim();
    if (!affiliateTag) {
      const stats = createEmptyPipelineStats(INTL_AMAZON_RETAILER_NAME);
      stats.skippedScrape = 1;
      console.log(
        "\n⚠ Amazon.com skipped — set AFFILIATE_AMAZON_TAG (PA-API keys optional until configured)",
      );
      return stats;
    }

    console.log(
      "\nAmazon.com — PA-API unavailable, bootstrapping search affiliate links",
    );

    const candidates = await loadGearsWithOtherIntlPrices(supabase);
    let targetGears = filterTargetGears(candidates, options, searchLinkGearIds);
    if (options.limit) {
      targetGears = targetGears.slice(0, options.limit);
    }

    const upserted = await upsertAmazonUsSearchLinks(
      supabase,
      targetGears,
      amazonRetailerId,
    );

    const stats = createEmptyPipelineStats(INTL_AMAZON_RETAILER_NAME);
    stats.total = targetGears.length;
    stats.pricesUpdated = upserted;
    stats.autoMatched = upserted;
    printPipelineSummary(stats);
    return stats;
  }

  let gears = filterTargetGears(allGears, options, searchLinkGearIds);

  if (options.upgradeSearch) {
    console.log(
      `Upgrade-search mode: ${gears.length} gears with Amazon search placeholder links`,
    );
  }

  return syncMarketplaceByGearSearch(supabase, gears, {
    retailerName: INTL_AMAZON_RETAILER_NAME,
    stepLabel: "Amazon.com",
    search: (keyword) => searchAmazonUsProducts(keyword, config),
    buildKeywords: buildUsSearchKeywords,
    pickMatch: pickBestUsListingMatch,
    delayMs: AMAZON_US_API_DELAY_MS,
    keywordMax: US_SEARCH_KEYWORD_MAX,
    limit: options.limit,
    missingOnly: options.missingOnly,
    sleep,
    formatMatchLine: (gear, external) =>
      `${gear.brand} ${gear.model} — $${external.price.toFixed(2)}`,
  });
}

async function main() {
  console.log("Sync international affiliate retailers");
  console.log("Amazon.com (PA-API → direct product URLs when matched)");
  console.log("=======================================================");

  const options = resolveSyncOptions();
  const supabase = createAdminClient();
  const gears = await loadPickleballGears(supabase);

  console.log(`Loaded ${gears.length} paddle gears`);
  if (options.limit) {
    console.log(`API search limit: ${options.limit} gears`);
  }
  if (options.missingOnly) {
    console.log("Missing-only: skipping gears with existing Amazon.com prices");
  }
  if (options.upgradeSearch) {
    console.log("Upgrade-search: only gears with /s?k= placeholder links");
  }

  const stats = await syncAmazonUs(supabase, gears, options);
  printGrandSummary([stats]);
  await revalidateSiteCache();
}

main().catch((error) => {
  console.error(error);
  process.exit(1);
});
