#!/usr/bin/env node
/**
 * Import paddle master catalog from official brand Shopify stores.
 *
 * Fetches products, filters paddles, parses specs, and upserts:
 *   retailers → gears → gear_prices
 *
 * Usage:
 *   npm run sync:catalog
 *   npm run sync:catalog -- --brand "Six Zero"
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  BRAND_CATALOG_STORES,
  type BrandCatalogConfig,
} from "./brand-catalog.config";
import { createAdminClient } from "./lib/supabase-admin";
import {
  calculateEffectivePrice,
  expandProductToImportRows,
  isExcludedAccessory,
  isPaddleProduct,
  parseShopifyPriceInDollars,
  type ShopifyProduct,
} from "./lib/paddle-catalog";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

const SPORT_ID = "pickleball";

interface ShopifyProductsResponse {
  products: ShopifyProduct[];
}

interface BrandSyncStats {
  brand: string;
  storeUrl: string;
  productsFetched: number;
  paddlesImported: number;
  accessoriesSkipped: number;
  errors: string[];
}

function parseBrandFilter(): string | null {
  const idx = process.argv.indexOf("--brand");
  if (idx === -1 || !process.argv[idx + 1]) return null;
  return process.argv[idx + 1];
}

async function fetchShopifyProducts(storeUrl: string): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  const base = storeUrl.replace(/\/$/, "");
  let page = 1;

  while (true) {
    const url = `${base}/products.json?limit=250&page=${page}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "GearCompare/1.0" },
    });

    const contentType = response.headers.get("content-type") ?? "";
    if (!response.ok) {
      throw new Error(`Shopify request failed (${response.status}) for ${url}`);
    }

    if (!contentType.includes("application/json")) {
      throw new Error(`Non-JSON response from ${url} (likely blocked or redirected)`);
    }

    const data = (await response.json()) as ShopifyProductsResponse;
    if (data.products.length === 0) break;

    products.push(...data.products);
    if (data.products.length < 250) break;
    page += 1;
  }

  return products;
}

async function ensureSport(supabase: SupabaseClient): Promise<void> {
  const { error } = await supabase
    .from("sports")
    .upsert({ id: SPORT_ID, name: "Pickleball" });

  if (error) {
    throw new Error(`Failed to ensure sport: ${error.message}`);
  }
}

async function upsertRetailer(
  supabase: SupabaseClient,
  config: BrandCatalogConfig,
): Promise<string> {
  const retailerName = config.retailerName ?? config.brandName;
  const baseUrl = config.shopifyBaseUrl.replace(/\/$/, "");

  const { data: existing, error: selectError } = await supabase
    .from("retailers")
    .select("id")
    .eq("name", retailerName)
    .maybeSingle();

  if (selectError) {
    throw new Error(`Failed to lookup retailer ${retailerName}: ${selectError.message}`);
  }

  if (existing?.id) {
    const { error: updateError } = await supabase
      .from("retailers")
      .update({
        base_url: baseUrl,
        coupon_code: config.couponCode,
        discount_rate: config.discountRate,
        affiliate_param_template: config.affiliateParamTemplate ?? null,
      })
      .eq("id", existing.id);

    if (updateError) {
      throw new Error(`Failed to update retailer ${retailerName}: ${updateError.message}`);
    }

    return existing.id;
  }

  const { data: inserted, error: insertError } = await supabase
    .from("retailers")
    .insert({
      name: retailerName,
      base_url: baseUrl,
      coupon_code: config.couponCode,
      discount_rate: config.discountRate,
      affiliate_param_template: config.affiliateParamTemplate ?? null,
    })
    .select("id")
    .single();

  if (insertError || !inserted) {
    throw new Error(
      `Failed to create retailer ${retailerName}: ${insertError?.message ?? "unknown"}`,
    );
  }

  return inserted.id;
}

async function syncBrand(
  supabase: SupabaseClient,
  config: BrandCatalogConfig,
): Promise<BrandSyncStats> {
  const stats: BrandSyncStats = {
    brand: config.brandName,
    storeUrl: config.shopifyBaseUrl,
    productsFetched: 0,
    paddlesImported: 0,
    accessoriesSkipped: 0,
    errors: [],
  };

  console.log(`\n→ ${config.brandName} (${config.shopifyBaseUrl})`);

  const products = await fetchShopifyProducts(config.shopifyBaseUrl);
  stats.productsFetched = products.length;
  console.log(`  Fetched ${products.length} Shopify products`);

  const retailerId = await upsertRetailer(supabase, config);
  const now = new Date().toISOString();

  for (const product of products) {
    if (!isPaddleProduct(product)) {
      if (isExcludedAccessory(product) || minPrice(product) > 0) {
        stats.accessoriesSkipped += 1;
      }
      continue;
    }

    const rows = expandProductToImportRows(
      product,
      config.brandName,
      config.shopifyBaseUrl,
    );

    if (rows.length === 0) {
      stats.accessoriesSkipped += 1;
      continue;
    }

    for (const row of rows) {
      const { data: gear, error: gearError } = await supabase
        .from("gears")
        .upsert(
          {
            sport_id: SPORT_ID,
            brand: row.brand,
            model: row.model,
            slug: row.slug,
            image_url: row.imageUrl,
            specs: {
              ...row.specs,
              shopify_handle: row.shopifyHandle,
              shopify_product_id: row.shopifyProductId,
              shopify_variant_id: row.shopifyVariantId,
            },
          },
          { onConflict: "slug" },
        )
        .select("id")
        .single();

      if (gearError || !gear) {
        stats.errors.push(`${row.slug}: gear upsert — ${gearError?.message ?? "unknown"}`);
        continue;
      }

      const effectivePrice = calculateEffectivePrice(
        row.rawPrice,
        config.discountRate,
      );

      const { error: priceError } = await supabase.from("gear_prices").upsert(
        {
          gear_id: gear.id,
          retailer_id: retailerId,
          raw_price: row.rawPrice,
          effective_price: effectivePrice,
          currency: "USD",
          in_stock: row.inStock,
          product_url: row.productUrl,
          last_checked_at: now,
        },
        { onConflict: "gear_id,retailer_id" },
      );

      if (priceError) {
        stats.errors.push(`${row.slug}: price upsert — ${priceError.message}`);
        continue;
      }

      stats.paddlesImported += 1;
      console.log(
        `  ✓ ${row.model} — $${row.rawPrice.toFixed(2)}` +
          (config.discountRate > 0
            ? ` → $${effectivePrice.toFixed(2)} (${config.couponCode ?? "coupon"})`
            : "") +
          ` [${row.inStock ? "in stock" : "out of stock"}]`,
      );
    }
  }

  return stats;
}

function minPrice(product: ShopifyProduct): number {
  const prices = product.variants
    .map((v) => parseShopifyPriceInDollars(v.price))
    .filter((p) => p > 0);
  return prices.length > 0 ? Math.min(...prices) : 0;
}

async function removeExistingDemoGears(supabase: SupabaseClient): Promise<number> {
  const { data: gears, error } = await supabase.from("gears").select("id, model, slug");

  if (error) {
    throw new Error(`Failed to lookup demo gears: ${error.message}`);
  }

  const demoIds = (gears ?? [])
    .filter((gear) => /\bdemo\b/i.test(gear.model) || /\bdemo\b/i.test(gear.slug))
    .map((gear) => gear.id);

  if (demoIds.length === 0) {
    return 0;
  }

  const { error: deleteError } = await supabase.from("gears").delete().in("id", demoIds);

  if (deleteError) {
    throw new Error(`Failed to delete demo gears: ${deleteError.message}`);
  }

  return demoIds.length;
}

async function main() {
  console.log("Shopify brand catalog → Supabase");
  console.log("================================");

  const brandFilter = parseBrandFilter();
  const stores = brandFilter
    ? BRAND_CATALOG_STORES.filter(
        (s) =>
          s.brandName.toLowerCase() === brandFilter.toLowerCase() ||
          (s.retailerName?.toLowerCase() ?? "") === brandFilter.toLowerCase(),
      )
    : BRAND_CATALOG_STORES;

  if (stores.length === 0) {
    throw new Error(`No brand config matched filter: "${brandFilter}"`);
  }

  const supabase = createAdminClient();
  await ensureSport(supabase);

  const demoRemoved = await removeExistingDemoGears(supabase);
  if (demoRemoved > 0) {
    console.log(`Removed ${demoRemoved} existing demo gear(s) from catalog`);
  }

  const allStats: BrandSyncStats[] = [];

  for (const config of stores) {
    try {
      const stats = await syncBrand(supabase, config);
      allStats.push(stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`✗ ${config.brandName}: ${message}`);
      allStats.push({
        brand: config.brandName,
        storeUrl: config.shopifyBaseUrl,
        productsFetched: 0,
        paddlesImported: 0,
        accessoriesSkipped: 0,
        errors: [message],
      });
    }
  }

  const totalImported = allStats.reduce((sum, s) => sum + s.paddlesImported, 0);
  const totalSkipped = allStats.reduce((sum, s) => sum + s.accessoriesSkipped, 0);
  const totalErrors = allStats.reduce((sum, s) => sum + s.errors.length, 0);

  console.log("\n================================");
  console.log("Summary");
  console.log(`  Paddles imported:       ${totalImported}`);
  console.log(`  Accessories skipped:    ${totalSkipped}`);
  console.log(`  Errors:                 ${totalErrors}`);

  for (const stats of allStats) {
    console.log(
      `\n  ${stats.brand}: imported=${stats.paddlesImported}, skipped=${stats.accessoriesSkipped}, fetched=${stats.productsFetched}`,
    );
    for (const err of stats.errors) {
      console.log(`    - ${err}`);
    }
  }

  if (totalErrors > 0) {
    process.exit(1);
  }

  if (totalImported === 0) {
    console.warn("\nNo paddles were imported.");
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\nFatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
