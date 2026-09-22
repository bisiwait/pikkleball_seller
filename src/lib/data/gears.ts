import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import { isPickleballPaddleGear } from "@/lib/catalog/paddle-listing";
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

const getCachedPickleballGears = unstable_cache(
  async () => fetchPickleballGears(),
  ["pickleball-gears"],
  { revalidate: 300 },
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

export async function getGearBySlug(slug: string): Promise<GearWithPrices | null> {
  const market = await getSiteMarket();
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
  if (!isPickleballPaddleGear(gear)) return null;

  return gear;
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
