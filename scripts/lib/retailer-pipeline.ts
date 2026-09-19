/**
 * Shared external listing → mapping → gear_prices pipeline.
 */

import type { SupabaseClient } from "@supabase/supabase-js";
import { formatPrice } from "../../src/lib/format";
import {
  matchExternalProduct,
  MATCH_THRESHOLDS,
  type ExternalProductInput,
  type MasterGearRecord,
} from "../../src/lib/matching/matcher";

export interface DbRetailer {
  id: string;
  name: string;
  discount_rate: number | null;
}

export interface ExistingMapping {
  id: string;
  retailer_id: string;
  external_url: string;
  external_title: string;
  gear_id: string;
  match_score: number;
  is_verified: boolean;
}

export interface RetailerPipelineStats {
  retailer: string;
  scraped: number;
  skippedScrape: number;
  total: number;
  mappedExisting: number;
  autoMatched: number;
  candidates: number;
  unmatched: number;
  pricesUpdated: number;
  errors: string[];
}

export function calculateEffectivePrice(
  rawPrice: number,
  discountRate: number | null,
): number {
  const rate = discountRate ?? 0;
  return Math.round(rawPrice * (1 - rate) * 100) / 100;
}

export function createEmptyPipelineStats(retailer: string): RetailerPipelineStats {
  return {
    retailer,
    scraped: 0,
    skippedScrape: 0,
    total: 0,
    mappedExisting: 0,
    autoMatched: 0,
    candidates: 0,
    unmatched: 0,
    pricesUpdated: 0,
    errors: [],
  };
}

export function mergePipelineStats(
  target: RetailerPipelineStats,
  source: RetailerPipelineStats,
): void {
  target.scraped += source.scraped;
  target.skippedScrape += source.skippedScrape;
  target.total += source.total;
  target.mappedExisting += source.mappedExisting;
  target.autoMatched += source.autoMatched;
  target.candidates += source.candidates;
  target.unmatched += source.unmatched;
  target.pricesUpdated += source.pricesUpdated;
  target.errors.push(...source.errors);
}

async function loadMappings(
  supabase: SupabaseClient,
  retailerId: string,
): Promise<Map<string, ExistingMapping>> {
  const { data, error } = await supabase
    .from("retailer_product_mappings")
    .select("id, retailer_id, external_url, external_title, gear_id, match_score, is_verified")
    .eq("retailer_id", retailerId);

  if (error) {
    throw new Error(`Failed to load mappings: ${error.message}`);
  }

  const map = new Map<string, ExistingMapping>();
  for (const row of (data ?? []) as ExistingMapping[]) {
    map.set(row.external_url, row);
  }
  return map;
}

async function upsertMapping(
  supabase: SupabaseClient,
  input: {
    retailerId: string;
    external: ExternalProductInput;
    gearId: string;
    score: number;
    isVerified: boolean;
  },
): Promise<void> {
  const { error } = await supabase.from("retailer_product_mappings").upsert(
    {
      retailer_id: input.retailerId,
      external_url: input.external.url,
      external_title: input.external.title,
      gear_id: input.gearId,
      match_score: input.score,
      is_verified: input.isVerified,
    },
    { onConflict: "retailer_id,external_url" },
  );

  if (error) {
    throw new Error(`Mapping upsert failed for ${input.external.url}: ${error.message}`);
  }
}

async function upsertGearPrice(
  supabase: SupabaseClient,
  input: {
    gearId: string;
    retailerId: string;
    external: ExternalProductInput;
    effectivePrice: number;
  },
): Promise<void> {
  const now = new Date().toISOString();
  const { error } = await supabase.from("gear_prices").upsert(
    {
      gear_id: input.gearId,
      retailer_id: input.retailerId,
      raw_price: input.external.price,
      effective_price: input.effectivePrice,
      currency: input.external.currency ?? "USD",
      in_stock: input.external.inStock ?? true,
      product_url: input.external.url,
      last_checked_at: now,
    },
    { onConflict: "gear_id,retailer_id" },
  );

  if (error) {
    throw new Error(`Price upsert failed for ${input.external.url}: ${error.message}`);
  }
}

export interface JpGearSearchMatch {
  gear: MasterGearRecord;
  external: ExternalProductInput;
  score: number;
}

export async function processJpGearSearchMatches(
  supabase: SupabaseClient,
  retailer: DbRetailer,
  matches: JpGearSearchMatch[],
): Promise<RetailerPipelineStats> {
  const stats = createEmptyPipelineStats(retailer.name);
  stats.scraped = matches.length;
  stats.total = matches.length;

  console.log(`\n→ ${retailer.name} (${matches.length} gear matches)`);

  for (const match of matches) {
    try {
      const effectivePrice = calculateEffectivePrice(
        match.external.price,
        retailer.discount_rate,
      );

      await upsertMapping(supabase, {
        retailerId: retailer.id,
        external: match.external,
        gearId: match.gear.id,
        score: match.score,
        isVerified: true,
      });
      await upsertGearPrice(supabase, {
        gearId: match.gear.id,
        retailerId: retailer.id,
        external: match.external,
        effectivePrice,
      });

      stats.autoMatched += 1;
      stats.pricesUpdated += 1;
      console.log(
        `  ✓ ${match.gear.brand} ${match.gear.model} (${match.score}) — ${formatListingPrice(match.external)}`,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      stats.errors.push(`${match.external.url}: ${message}`);
      console.error(
        `  ✗ ${truncate(match.gear.model, 48)}: ${message}`,
      );
    }
  }

  return stats;
}

export async function processRetailerListings(
  supabase: SupabaseClient,
  retailer: DbRetailer,
  listings: ExternalProductInput[],
  gears: MasterGearRecord[],
): Promise<RetailerPipelineStats> {
  const stats = createEmptyPipelineStats(retailer.name);
  stats.scraped = listings.length;
  stats.total = listings.length;

  const mappings = await loadMappings(supabase, retailer.id);

  console.log(`\n→ ${retailer.name} (${listings.length} listings)`);

  for (const external of listings) {
    try {
      const existing = mappings.get(external.url);
      const effectivePrice = calculateEffectivePrice(
        external.price,
        retailer.discount_rate,
      );

      if (existing) {
        const freshMatch = matchExternalProduct(external, gears);
        let gearId = existing.gear_id;
        let verified = existing.is_verified;

        if (
          freshMatch.gear &&
          freshMatch.gear.id !== existing.gear_id &&
          freshMatch.tier === "auto" &&
          freshMatch.score >= existing.match_score
        ) {
          await upsertMapping(supabase, {
            retailerId: retailer.id,
            external,
            gearId: freshMatch.gear.id,
            score: freshMatch.score,
            isVerified: true,
          });
          gearId = freshMatch.gear.id;
          verified = true;
          stats.autoMatched += 1;
          console.log(
            `  ↺ remapped ${truncate(external.title, 48)} → ${freshMatch.gear.model} (${freshMatch.score})`,
          );
        } else {
          stats.mappedExisting += 1;
        }

        const shouldPublishPrice =
          verified || freshMatch.tier === "auto";
        if (!shouldPublishPrice) {
          continue;
        }

        await upsertGearPrice(supabase, {
          gearId,
          retailerId: retailer.id,
          external,
          effectivePrice,
        });
        stats.pricesUpdated += 1;
        console.log(
          `  ↻ mapped ${truncate(external.title, 58)} — ${formatListingPrice(external)}` +
            (retailer.discount_rate
              ? ` → ${formatPrice(effectivePrice, external.currency ?? "USD")}`
              : ""),
        );
        continue;
      }

      const match = matchExternalProduct(external, gears);

      if (match.tier === "auto" && match.gear) {
        await upsertMapping(supabase, {
          retailerId: retailer.id,
          external,
          gearId: match.gear.id,
          score: match.score,
          isVerified: true,
        });
        await upsertGearPrice(supabase, {
          gearId: match.gear.id,
          retailerId: retailer.id,
          external,
          effectivePrice,
        });
        stats.autoMatched += 1;
        stats.pricesUpdated += 1;
        console.log(
          `  ✓ auto ${match.gear.model} (${match.score}) — ${formatListingPrice(external)}` +
            (retailer.discount_rate
              ? ` → ${formatPrice(effectivePrice, external.currency ?? "USD")}`
              : ""),
        );
        continue;
      }

      if (match.tier === "candidate" && match.gear) {
        await upsertMapping(supabase, {
          retailerId: retailer.id,
          external,
          gearId: match.gear.id,
          score: match.score,
          isVerified: false,
        });

        const shouldPublishPrice = match.score >= MATCH_THRESHOLDS.auto;
        if (shouldPublishPrice) {
          await upsertGearPrice(supabase, {
            gearId: match.gear.id,
            retailerId: retailer.id,
            external,
            effectivePrice,
          });
          stats.pricesUpdated += 1;
        }

        stats.candidates += 1;
        console.warn(
          `  ? candidate ${truncate(external.title, 48)} → ${match.gear.model} (${match.score})` +
            (shouldPublishPrice ? " — price published" : " — review required"),
        );
        continue;
      }

      stats.unmatched += 1;
      console.warn(`  ✗ unmatched ${truncate(external.title, 58)}`);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      stats.errors.push(`${external.url}: ${message}`);
      console.error(`  ✗ ${truncate(external.title, 48)}: ${message}`);
    }
  }

  return stats;
}

export function printPipelineSummary(stats: RetailerPipelineStats): void {
  console.log(`\n  ${stats.retailer}`);
  console.log(`    Scraped / processed: ${stats.total}`);
  console.log(`    Existing mappings:   ${stats.mappedExisting}`);
  console.log(`    Auto-matched:        ${stats.autoMatched}`);
  console.log(`    Candidates:          ${stats.candidates}`);
  console.log(`    Unmatched:           ${stats.unmatched}`);
  console.log(`    Prices updated:      ${stats.pricesUpdated}`);
  console.log(`    Errors:              ${stats.errors.length}`);
  for (const err of stats.errors) {
    console.log(`      - ${err}`);
  }
}

export function printGrandSummary(all: RetailerPipelineStats[]): void {
  const totals = all.reduce(
    (acc, stats) => {
      acc.scraped += stats.scraped;
      acc.total += stats.total;
      acc.mappedExisting += stats.mappedExisting;
      acc.autoMatched += stats.autoMatched;
      acc.candidates += stats.candidates;
      acc.unmatched += stats.unmatched;
      acc.pricesUpdated += stats.pricesUpdated;
      acc.errors += stats.errors.length;
      acc.skippedScrape += stats.skippedScrape;
      return acc;
    },
    {
      scraped: 0,
      total: 0,
      mappedExisting: 0,
      autoMatched: 0,
      candidates: 0,
      unmatched: 0,
      pricesUpdated: 0,
      errors: 0,
      skippedScrape: 0,
    },
  );

  console.log("\n====================================");
  console.log("Grand Summary");
  console.log(`  Retailers processed:   ${all.length}`);
  console.log(`  Listings scraped:      ${totals.scraped}`);
  console.log(`  Listings processed:    ${totals.total}`);
  console.log(`  Existing mappings:     ${totals.mappedExisting}`);
  console.log(`  Auto-matched:          ${totals.autoMatched}`);
  console.log(`  Candidates:            ${totals.candidates}`);
  console.log(`  Unmatched:             ${totals.unmatched}`);
  console.log(`  Prices updated:        ${totals.pricesUpdated}`);
  console.log(`  Retailers skipped:     ${totals.skippedScrape}`);
  console.log(`  Errors:                ${totals.errors}`);
}

function formatListingPrice(external: ExternalProductInput): string {
  return formatPrice(external.price, external.currency ?? "USD");
}

function truncate(text: string, max: number): string {
  if (text.length <= max) return text;
  return `${text.slice(0, max - 1)}…`;
}
