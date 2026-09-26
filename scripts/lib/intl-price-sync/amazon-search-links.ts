import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../../../src/lib/matching/matcher";
import {
  AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD,
  buildAmazonUsSearchUrl,
} from "../../../src/lib/market/amazon-us";
import { buildUsAmazonSearchKeyword } from "../../../src/lib/market/amazon-us-search-keyword";

export async function loadAmazonUsRetailerId(
  supabase: SupabaseClient,
): Promise<string> {
  const { data, error } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", "Amazon")
    .single();

  if (error || !data) {
    throw new Error('Amazon retailer not found. Run npm run seed:retailers.');
  }

  return data.id;
}

/** Gears that already have a non-Amazon intl retailer price. */
export async function loadGearsWithOtherIntlPrices(
  supabase: SupabaseClient,
): Promise<MasterGearRecord[]> {
  const { data: gears, error } = await supabase
    .from("gears")
    .select(
      `
      id,
      brand,
      model,
      slug,
      specs,
      gear_prices (
        retailers ( name, market )
      )
    `,
    )
    .eq("sport_id", "pickleball");

  if (error) {
    throw new Error(`Failed to load gears: ${error.message}`);
  }

  return (gears ?? [])
    .filter((gear) => {
      const prices = (gear.gear_prices ?? []) as Array<{
        retailers?: { name?: string; market?: string } | null;
      }>;
      return prices.some(
        (price) =>
          price.retailers?.market === "intl" &&
          price.retailers?.name &&
          price.retailers.name !== "Amazon",
      );
    })
    .map(({ id, brand, model, slug, specs }) => ({
      id,
      brand,
      model,
      slug,
      specs,
    }));
}

export async function upsertAmazonUsSearchLinks(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  amazonRetailerId: string,
): Promise<number> {
  const now = new Date().toISOString();
  let upserted = 0;

  for (const gear of gears) {
    const keyword = buildUsAmazonSearchKeyword(gear);
    const productUrl = buildAmazonUsSearchUrl(keyword);

    const { error } = await supabase.from("gear_prices").upsert(
      {
        gear_id: gear.id,
        retailer_id: amazonRetailerId,
        raw_price: AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD,
        effective_price: AMAZON_US_SEARCH_PLACEHOLDER_PRICE_USD,
        currency: "USD",
        in_stock: true,
        product_url: productUrl,
        last_checked_at: now,
      },
      { onConflict: "gear_id,retailer_id" },
    );

    if (error) {
      console.error(`  ✗ ${gear.brand} ${gear.model}: ${error.message}`);
      continue;
    }

    upserted += 1;
    console.log(`  ✓ ${gear.brand} ${gear.model} — Amazon search link`);
  }

  return upserted;
}
