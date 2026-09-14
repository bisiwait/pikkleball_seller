#!/usr/bin/env node
/**
 * Sync paddle prices from Shopify brand stores into Supabase.
 *
 * Usage:
 *   npm run sync:prices
 *
 * Requires `.env.local` with:
 *   NEXT_PUBLIC_SUPABASE_URL
 *   SUPABASE_SERVICE_ROLE_KEY
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  GEAR_PRODUCT_MAP,
  SHOPIFY_STORES,
  type ShopifyStoreConfig,
} from "./shopify-stores.config";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

interface ShopifyVariant {
  id: number;
  title: string;
  price: string;
  available: boolean;
}

interface ShopifyImage {
  src: string;
}

interface ShopifyProduct {
  id: number;
  title: string;
  handle: string;
  vendor: string;
  product_type: string;
  variants: ShopifyVariant[];
  images: ShopifyImage[];
}

interface ShopifyProductsResponse {
  products: ShopifyProduct[];
}

interface DbRetailer {
  id: string;
  name: string;
  base_url: string;
  discount_rate: number | null;
}

interface DbGear {
  id: string;
  sport_id: string;
  brand: string;
  model: string;
  slug: string;
  specs: Record<string, unknown> | null;
}

interface SyncResult {
  store: string;
  matched: number;
  upserted: number;
  skipped: number;
  errors: string[];
}

// ---------------------------------------------------------------------------
// Supabase (service role — server/script only)
// ---------------------------------------------------------------------------

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in environment",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

// ---------------------------------------------------------------------------
// Shopify fetch
// ---------------------------------------------------------------------------

async function fetchShopifyProducts(
  storeUrl: string,
): Promise<ShopifyProduct[]> {
  const products: ShopifyProduct[] = [];
  const base = storeUrl.replace(/\/$/, "");
  let page = 1;

  while (true) {
    const url = `${base}/products.json?limit=250&page=${page}`;
    const response = await fetch(url, {
      headers: { Accept: "application/json" },
    });

    if (!response.ok) {
      throw new Error(
        `Shopify request failed (${response.status}) for ${url}`,
      );
    }

    const data = (await response.json()) as ShopifyProductsResponse;
    if (data.products.length === 0) break;

    products.push(...data.products);
    if (data.products.length < 250) break;
    page += 1;
  }

  return products;
}

// ---------------------------------------------------------------------------
// Gear mapping
// ---------------------------------------------------------------------------

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function extractThicknessMm(gear: DbGear): number | null {
  const fromSpecs = gear.specs?.thickness_mm;
  if (typeof fromSpecs === "number") return fromSpecs;

  const match = gear.model.match(/(\d+(?:\.\d+)?)\s*mm/i);
  return match ? Number(match[1]) : null;
}

function resolveGearSlug(
  product: ShopifyProduct,
  gears: DbGear[],
  retailerName: string,
): DbGear | undefined {
  const explicitSlug = GEAR_PRODUCT_MAP[retailerName]?.[product.handle];
  if (explicitSlug) {
    return gears.find((gear) => gear.slug === explicitSlug);
  }

  const brandGears = gears.filter(
    (gear) => gear.brand.toLowerCase() === retailerName.toLowerCase(),
  );

  const bySlugSuffix = brandGears.find(
    (gear) =>
      gear.slug === normalize(`${retailerName}-${product.handle}`) ||
      gear.slug.endsWith(`-${product.handle}`) ||
      gear.slug.includes(product.handle),
  );
  if (bySlugSuffix) return bySlugSuffix;

  const normalizedTitle = normalize(product.title);
  const byModel = brandGears.find((gear) => {
    const normalizedModel = normalize(gear.model);
    return (
      normalizedTitle.includes(normalizedModel) ||
      normalize(product.title).includes(normalize(gear.model.split(" ")[0]))
    );
  });
  if (byModel) return byModel;

  return undefined;
}

function extractModelKeywords(model: string): string[] {
  return model
    .toLowerCase()
    .replace(/\d+(?:\.\d+)?\s*mm/g, "")
    .split(/[\s/-]+/)
    .map((word) => word.trim())
    .filter((word) => word.length > 2);
}

function filterVariantsForGear(
  variants: ShopifyVariant[],
  gear: DbGear,
): ShopifyVariant[] {
  let candidates = variants;

  const thickness = extractThicknessMm(gear);
  if (thickness) {
    const byThickness = candidates.filter((variant) =>
      variant.title.toLowerCase().includes(`${thickness}mm`),
    );
    if (byThickness.length > 0) candidates = byThickness;
  }

  const keywords = extractModelKeywords(gear.model);
  if (keywords.length > 0 && candidates.length > 1) {
    const byKeyword = candidates.filter((variant) => {
      const title = variant.title.toLowerCase();
      return keywords.some((keyword) => title.includes(keyword));
    });
    if (byKeyword.length > 0) candidates = byKeyword;
  }

  return candidates;
}

function selectRepresentativeVariant(
  variants: ShopifyVariant[],
  gear: DbGear,
): ShopifyVariant | null {
  const candidates = filterVariantsForGear(variants, gear).filter(
    (variant) => parseFloat(variant.price) > 0,
  );

  if (candidates.length === 0) return null;

  const inStock = candidates.filter((variant) => variant.available);
  const pool = inStock.length > 0 ? inStock : candidates;

  return pool.reduce((best, variant) =>
    parseFloat(variant.price) < parseFloat(best.price) ? variant : best,
  );
}

function isInStock(variants: ShopifyVariant[], gear: DbGear): boolean {
  return filterVariantsForGear(variants, gear).some(
    (variant) => variant.available && parseFloat(variant.price) > 0,
  );
}

function calculateEffectivePrice(
  rawPrice: number,
  discountRate: number | null,
): number {
  const rate = discountRate ?? 0;
  return Math.round(rawPrice * (1 - rate) * 100) / 100;
}

function buildProductUrl(storeUrl: string, handle: string): string {
  return `${storeUrl.replace(/\/$/, "")}/products/${handle}`;
}

// ---------------------------------------------------------------------------
// Sync logic
// ---------------------------------------------------------------------------

async function syncStore(
  supabase: ReturnType<typeof createAdminClient>,
  store: ShopifyStoreConfig,
  retailer: DbRetailer,
  gears: DbGear[],
): Promise<SyncResult> {
  const result: SyncResult = {
    store: store.storeUrl,
    matched: 0,
    upserted: 0,
    skipped: 0,
    errors: [],
  };

  console.log(`\n→ Fetching ${store.storeUrl} ...`);
  const products = await fetchShopifyProducts(store.storeUrl);
  console.log(`  Found ${products.length} Shopify products`);

  for (const product of products) {
    const gear = resolveGearSlug(product, gears, store.retailerName);
    if (!gear) continue;

    result.matched += 1;

    const variant = selectRepresentativeVariant(product.variants, gear);
    if (!variant) {
      result.skipped += 1;
      result.errors.push(
        `${product.handle}: no valid variant with price > 0`,
      );
      continue;
    }

    const rawPrice = parseFloat(variant.price);
    const effectivePrice = calculateEffectivePrice(
      rawPrice,
      retailer.discount_rate,
    );
    const inStock = isInStock(product.variants, gear);
    const productUrl = buildProductUrl(store.storeUrl, product.handle);
    const now = new Date().toISOString();
    const imageUrl = product.images[0]?.src ?? null;

    if (imageUrl) {
      const { error: imageError } = await supabase
        .from("gears")
        .update({ image_url: imageUrl })
        .eq("id", gear.id);

      if (imageError) {
        result.errors.push(
          `${product.handle}: image update failed — ${imageError.message}`,
        );
      }
    }

    const { data: upserted, error: upsertError } = await supabase
      .from("gear_prices")
      .upsert(
        {
          gear_id: gear.id,
          retailer_id: retailer.id,
          raw_price: rawPrice,
          effective_price: effectivePrice,
          currency: "USD",
          in_stock: inStock,
          product_url: productUrl,
          last_checked_at: now,
        },
        { onConflict: "gear_id,retailer_id" },
      )
      .select("id")
      .single();

    if (upsertError) {
      result.errors.push(`${product.handle}: upsert failed — ${upsertError.message}`);
      continue;
    }

    const { error: historyError } = await supabase
      .from("price_history")
      .insert({
        gear_id: gear.id,
        retailer_id: retailer.id,
        price: rawPrice,
        recorded_at: now,
      });

    if (historyError) {
      result.errors.push(
        `${product.handle}: price_history failed — ${historyError.message}`,
      );
    }

    result.upserted += 1;
    console.log(
      `  ✓ ${gear.model}: $${rawPrice.toFixed(2)} → effective $${effectivePrice.toFixed(2)} (${inStock ? "in stock" : "out of stock"}) [${upserted?.id ?? "ok"}]`,
    );
  }

  return result;
}

// ---------------------------------------------------------------------------
// Main
// ---------------------------------------------------------------------------

async function main() {
  console.log("Shopify → Supabase price sync");
  console.log("==============================");

  const supabase = createAdminClient();

  const { data: retailers, error: retailersError } = await supabase
    .from("retailers")
    .select("id, name, base_url, discount_rate");

  if (retailersError || !retailers) {
    throw new Error(`Failed to load retailers: ${retailersError?.message}`);
  }

  const { data: gears, error: gearsError } = await supabase
    .from("gears")
    .select("id, sport_id, brand, model, slug, specs")
    .eq("sport_id", "pickleball");

  if (gearsError || !gears) {
    throw new Error(`Failed to load gears: ${gearsError?.message}`);
  }

  const allResults: SyncResult[] = [];

  for (const store of SHOPIFY_STORES) {
    const retailer = retailers.find((r) => r.name === store.retailerName);
    if (!retailer) {
      console.warn(`⚠ Retailer not found in DB: ${store.retailerName} — skipping`);
      continue;
    }

    try {
      const result = await syncStore(supabase, store, retailer as DbRetailer, gears as DbGear[]);
      allResults.push(result);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error(`✗ ${store.storeUrl}: ${message}`);
      allResults.push({
        store: store.storeUrl,
        matched: 0,
        upserted: 0,
        skipped: 0,
        errors: [message],
      });
    }
  }

  console.log("\n==============================");
  console.log("Summary");
  for (const result of allResults) {
    console.log(
      `${result.store}: matched=${result.matched}, upserted=${result.upserted}, skipped=${result.skipped}, errors=${result.errors.length}`,
    );
    for (const err of result.errors) {
      console.log(`  - ${err}`);
    }
  }

  const hasErrors = allResults.some((r) => r.errors.length > 0);
  const hasUpserts = allResults.some((r) => r.upserted > 0);

  if (hasErrors) {
    process.exit(1);
  }

  if (!hasUpserts) {
    console.warn("No prices were upserted.");
    process.exit(1);
  }
}

main().catch((error) => {
  console.error("\nFatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
