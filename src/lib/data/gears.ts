/**
 * Runtime catalog reads only — prices come from Supabase `gear_prices` (batch-synced).
 * See docs/PRICE_SYNC_ARCHITECTURE.md — no live retailer APIs or matching here.
 */
import { unstable_cache } from "next/cache";
import { cache } from "react";
import { createAdminClient } from "@/lib/supabase/admin";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { isPickleballPaddleGear } from "@/lib/catalog/paddle-listing";
import { isIndexablePickleballProductPage } from "@/lib/seo/indexable-product";
import { getSiteMarket } from "@/lib/market/server";
import {
  inferRetailerMarket,
  isJpAffiliateRetailer,
} from "@/lib/market/retailers";
import type { SiteMarket } from "@/lib/market/types";
import type { ShippingPolicy } from "@/lib/shipping/types";
import type {
  GearPriceWithRetailer,
  GearWithPrices,
  Retailer,
} from "@/types/gear";

const GEAR_SELECT = `
  id,
  sport_id,
  brand,
  model,
  slug,
  image_url,
  specs,
  gear_prices (
    id,
    gear_id,
    retailer_id,
    raw_price,
    effective_price,
    currency,
    in_stock,
    product_url,
    last_checked_at,
    retailers (
      id,
      name,
      base_url,
      affiliate_param_template,
      coupon_code,
      discount_rate,
      shipping_policy
    )
  )
`;

const GEAR_SELECT_WITH_MARKET = GEAR_SELECT.replace(
  "name,",
  "name,\n      market,",
);

const SIMILARITY_INDEX_SELECT = `
  id,
  brand,
  model,
  slug,
  specs
`;

export type GearSimilarityEntry = Pick<
  GearWithPrices,
  "id" | "brand" | "model" | "slug" | "specs"
>;

function normalizeShippingPolicy(value: unknown): ShippingPolicy | null {
  if (!value || typeof value !== "object") return null;

  const policy = value as ShippingPolicy;
  if (!Array.isArray(policy.ships_to) || policy.ships_to.length === 0) {
    return null;
  }

  return policy;
}

function normalizeRetailer(
  retailer: Retailer | Retailer[] | null | undefined,
): Retailer | null {
  if (!retailer) return null;
  const row = Array.isArray(retailer) ? (retailer[0] ?? null) : retailer;
  if (!row) return null;

  return {
    ...row,
    market: inferRetailerMarket(row.name, row.market),
    shipping_policy: normalizeShippingPolicy(row.shipping_policy),
  };
}

function normalizeGear(row: Record<string, unknown>): GearWithPrices {
  const prices = (row.gear_prices as Record<string, unknown>[] | null) ?? [];

  return {
    ...(row as unknown as GearWithPrices),
    gear_prices: prices
      .map((price) => {
        const retailer = normalizeRetailer(
          price.retailers as Retailer | Retailer[] | null,
        );
        if (!retailer) return null;

        return {
          ...(price as unknown as GearPriceWithRetailer),
          retailers: retailer,
        };
      })
      .filter((price): price is GearPriceWithRetailer => price !== null),
  };
}

export function filterGearPricesForMarket(
  gear: GearWithPrices,
  market: SiteMarket,
): GearWithPrices {
  return {
    ...gear,
    gear_prices: gear.gear_prices.filter((price) => {
      if (price.retailers.market !== market) return false;
      if (market === "jp" && !isJpAffiliateRetailer(price.retailers.name)) {
        return false;
      }
      return true;
    }),
  };
}

function applyMarketFilter(
  gears: GearWithPrices[],
  market: SiteMarket,
): GearWithPrices[] {
  const filtered = gears.map((gear) => filterGearPricesForMarket(gear, market));
  if (market === "jp") {
    return filtered.filter((gear) => gear.gear_prices.length > 0);
  }
  return filtered;
}

async function fetchPickleballGears(): Promise<GearWithPrices[]> {
  const supabase = createAdminClient();

  const primary = await supabase
    .from("gears")
    .select(GEAR_SELECT_WITH_MARKET)
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (!primary.error?.message.includes("market")) {
    if (primary.error) {
      console.error("Failed to fetch catalog:", primary.error.message);
      return [];
    }
    return (primary.data ?? []).map((row) =>
      normalizeGear(row as unknown as Record<string, unknown>),
    );
  }

  const fallback = await supabase
    .from("gears")
    .select(GEAR_SELECT)
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (fallback.error) {
    console.error("Failed to fetch catalog:", fallback.error.message);
    return [];
  }

  return (fallback.data ?? []).map((row) =>
    normalizeGear(row as unknown as Record<string, unknown>),
  );
}

export const getCachedPickleballGears = unstable_cache(
  async () => fetchPickleballGears(),
  ["pickleball-gears"],
  { revalidate: 300, tags: [CACHE_TAGS.gears] },
);

async function fetchSimilarityIndex(): Promise<GearSimilarityEntry[]> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("gears")
    .select(SIMILARITY_INDEX_SELECT)
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (error) {
    console.error("Failed to fetch similarity index:", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) => row as unknown as GearSimilarityEntry)
    .filter((gear) => isPickleballPaddleGear(gear));
}

const getCachedSimilarityIndex = unstable_cache(
  async () => fetchSimilarityIndex(),
  ["pickleball-similarity-index"],
  { revalidate: 300, tags: [CACHE_TAGS.gears, CACHE_TAGS.similarity] },
);

async function fetchPickleballSlugs(): Promise<string[]> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("gears")
    .select("slug, brand, model, specs")
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (error) {
    console.error("Failed to fetch paddle slugs:", error.message);
    return [];
  }

  return (data ?? [])
    .filter((row) =>
      isIndexablePickleballProductPage({
        brand: String(row.brand ?? ""),
        model: String(row.model ?? ""),
        slug: String(row.slug ?? ""),
        specs: (row.specs as Record<string, unknown> | null) ?? null,
      }),
    )
    .map((row) => String(row.slug ?? "").trim())
    .filter(Boolean);
}

const getCachedPickleballSlugs = unstable_cache(
  async () => fetchPickleballSlugs(),
  ["pickleball-slugs-v2"],
  { revalidate: 300, tags: [CACHE_TAGS.gears, CACHE_TAGS.slugs] },
);

export async function getPickleballCatalog(): Promise<GearWithPrices[]> {
  const market = await getSiteMarket();
  return getPickleballCatalogForMarket(market);
}

export async function getPickleballCatalogForMarket(
  market: SiteMarket,
): Promise<GearWithPrices[]> {
  const gears = await getCachedPickleballGears();

  return applyMarketFilter(
    gears.filter((gear) => isPickleballPaddleGear(gear)),
    market,
  );
}

async function fetchGearBySlugForMarket(
  slug: string,
  market: SiteMarket,
): Promise<GearWithPrices | null> {
  const supabase = createAdminClient();

  let primary = await supabase
    .from("gears")
    .select(GEAR_SELECT_WITH_MARKET)
    .eq("sport_id", "pickleball")
    .eq("slug", slug)
    .maybeSingle();

  if (primary.error?.message.includes("market")) {
    primary = await supabase
      .from("gears")
      .select(GEAR_SELECT)
      .eq("sport_id", "pickleball")
      .eq("slug", slug)
      .maybeSingle();
  }

  const { data, error } = primary;

  if (error) {
    console.error("Failed to fetch gear:", error.message);
    return null;
  }

  if (!data) return null;

  const gear = filterGearPricesForMarket(
    normalizeGear(data as unknown as Record<string, unknown>),
    market,
  );
  if (!isIndexablePickleballProductPage(gear)) return null;

  return gear;
}

async function fetchGearsBySlugsForMarket(
  slugs: string[],
  market: SiteMarket,
): Promise<GearWithPrices[]> {
  const unique = [...new Set(slugs.filter(Boolean))];
  if (unique.length === 0) return [];

  const supabase = createAdminClient();

  const primary = await supabase
    .from("gears")
    .select(GEAR_SELECT_WITH_MARKET)
    .eq("sport_id", "pickleball")
    .in("slug", unique);

  const result = primary.error?.message.includes("market")
    ? await supabase
        .from("gears")
        .select(GEAR_SELECT)
        .eq("sport_id", "pickleball")
        .in("slug", unique)
    : primary;

  const { data, error } = result;

  if (error) {
    console.error("Failed to fetch gears by slug:", error.message);
    return [];
  }

  const bySlug = new Map<string, GearWithPrices>();

  for (const row of data ?? []) {
    const gear = filterGearPricesForMarket(
      normalizeGear(row as unknown as Record<string, unknown>),
      market,
    );
    if (!isIndexablePickleballProductPage(gear)) continue;
    if (market === "jp" && gear.gear_prices.length === 0) continue;
    bySlug.set(gear.slug, gear);
  }

  return unique
    .map((slug) => bySlug.get(slug))
    .filter((gear): gear is GearWithPrices => gear != null);
}

export async function fetchGearsByBrandForMarket(
  brand: string,
  excludeSlug: string,
  market: SiteMarket,
  limit = 32,
): Promise<GearWithPrices[]> {
  const supabase = createAdminClient();

  const primary = await supabase
    .from("gears")
    .select(GEAR_SELECT_WITH_MARKET)
    .eq("sport_id", "pickleball")
    .eq("brand", brand)
    .neq("slug", excludeSlug)
    .limit(limit);

  const result = primary.error?.message.includes("market")
    ? await supabase
        .from("gears")
        .select(GEAR_SELECT)
        .eq("sport_id", "pickleball")
        .eq("brand", brand)
        .neq("slug", excludeSlug)
        .limit(limit)
    : primary;

  const { data, error } = result;

  if (error) {
    console.error("Failed to fetch gears by brand:", error.message);
    return [];
  }

  const gears: GearWithPrices[] = [];
  for (const row of data ?? []) {
    const gear = filterGearPricesForMarket(
      normalizeGear(row as unknown as Record<string, unknown>),
      market,
    );
    if (!isIndexablePickleballProductPage(gear)) continue;
    if (market === "jp" && gear.gear_prices.length === 0) continue;
    gears.push(gear);
  }

  return gears;
}

export const getGearBySlug = cache(async (slug: string): Promise<GearWithPrices | null> => {
  const market = await getSiteMarket();
  return fetchGearBySlugForMarket(slug, market);
});

export const getGearsBySlugs = cache(
  async (slugs: string[]): Promise<GearWithPrices[]> => {
    const market = await getSiteMarket();
    return fetchGearsBySlugsForMarket(slugs, market);
  },
);

export async function getPickleballSimilarityIndex(): Promise<GearSimilarityEntry[]> {
  return getCachedSimilarityIndex();
}

export async function getPickleballSlugs(): Promise<string[]> {
  return getCachedPickleballSlugs();
}

export async function getGearPriceById(priceId: string) {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("gear_prices")
    .select(
      `
      id,
      product_url,
      retailers (
        name,
        market,
        affiliate_param_template,
        coupon_code
      )
    `,
    )
    .eq("id", priceId)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch gear price:", error.message);
    return null;
  }

  return data;
}
