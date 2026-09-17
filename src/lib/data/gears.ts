import { createAdminClient } from "@/lib/supabase/admin";
import { isPickleballPaddleGear } from "@/lib/catalog/paddle-listing";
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

export async function getPickleballCatalog(): Promise<GearWithPrices[]> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("gears")
    .select(GEAR_SELECT)
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (error) {
    console.error("Failed to fetch catalog:", error.message);
    return [];
  }

  return (data ?? [])
    .map((row) => normalizeGear(row as Record<string, unknown>))
    .filter((gear) => isPickleballPaddleGear(gear));
}

export async function getGearBySlug(slug: string): Promise<GearWithPrices | null> {
  const supabase = createAdminClient();

  const { data, error } = await supabase
    .from("gears")
    .select(GEAR_SELECT)
    .eq("sport_id", "pickleball")
    .eq("slug", slug)
    .maybeSingle();

  if (error) {
    console.error("Failed to fetch gear:", error.message);
    return null;
  }

  if (!data) return null;

  const gear = normalizeGear(data as Record<string, unknown>);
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
