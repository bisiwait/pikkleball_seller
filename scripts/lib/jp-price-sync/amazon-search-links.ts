import type { SupabaseClient } from "@supabase/supabase-js";
import type { MasterGearRecord } from "../../../src/lib/matching/matcher";
import { buildAmazonJpSearchUrl } from "../../../src/lib/market/amazon-jp";
import { buildJpSearchKeyword } from "./gear-search";

export const AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN = 1;

export async function loadAmazonJpRetailerId(
  supabase: SupabaseClient,
): Promise<string> {
  const { data, error } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", "Amazon.co.jp")
    .single();

  if (error || !data) {
    throw new Error("Amazon.co.jp retailer not found. Run npm run seed:retailers.");
  }

  return data.id;
}

/** Gears that already have a non-Amazon JP retailer price (e.g. 楽天). */
export async function loadGearsWithOtherJpPrices(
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
          price.retailers?.market === "jp" &&
          price.retailers?.name &&
          price.retailers.name !== "Amazon.co.jp",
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

export async function upsertAmazonJpSearchLinks(
  supabase: SupabaseClient,
  gears: MasterGearRecord[],
  amazonRetailerId: string,
  hooks?: { onPlaceholder?: (gear: MasterGearRecord) => void },
): Promise<number> {
  const now = new Date().toISOString();
  let upserted = 0;

  for (const gear of gears) {
    const keyword = buildJpSearchKeyword(gear);
    const productUrl = buildAmazonJpSearchUrl(keyword);

    const { error } = await supabase.from("gear_prices").upsert(
      {
        gear_id: gear.id,
        retailer_id: amazonRetailerId,
        raw_price: AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN,
        effective_price: AMAZON_JP_SEARCH_PLACEHOLDER_PRICE_YEN,
        currency: "JPY",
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

    hooks?.onPlaceholder?.(gear);
    upserted += 1;
    console.log(`  ✓ ${gear.brand} ${gear.model} — Amazon search link`);
  }

  return upserted;
}
