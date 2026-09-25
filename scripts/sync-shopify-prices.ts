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
import { parseShopifyPriceInDollars } from "./lib/paddle-catalog";
import {
  GEAR_IMAGE_MAP,
  GEAR_PRODUCT_MAP,
  SHOPIFY_STORES,
  type ShopifyStoreConfig,
} from "./shopify-stores.config";

const MIN_PADDLE_PRICE = 50;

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

function extractThicknessMm(gear: DbGear): number | null {
  const fromSpecs = gear.specs?.thickness_mm;
  if (typeof fromSpecs === "number") return fromSpecs;

  const match = gear.model.match(/(\d+(?:\.\d+)?)\s*mm/i);
  return match ? Number(match[1]) : null;
}

function getShopifyHandleFromGear(gear: DbGear): string | null {
  const handle = gear.specs?.shopify_handle;
  return typeof handle === "string" && handle.length > 0 ? handle : null;
}

function resolveHandleForGear(gear: DbGear, retailerName: string): string | null {
  const fromSpecs = getShopifyHandleFromGear(gear);
  if (fromSpecs) return fromSpecs;

  const mapping = GEAR_IMAGE_MAP[gear.slug];
  if (mapping && "handle" in mapping && mapping.retailerName === retailerName) {
    return mapping.handle;
  }

  const explicitHandle = Object.entries(GEAR_PRODUCT_MAP[retailerName] ?? {}).find(
    ([, slug]) => slug === gear.slug,
  )?.[0];
  return explicitHandle ?? null;
}

function resolveGearSlugFromExplicitMap(
  product: ShopifyProduct,
  gears: DbGear[],
  retailerName: string,
): DbGear | undefined {
  const explicitSlug = GEAR_PRODUCT_MAP[retailerName]?.[product.handle];
  if (explicitSlug) {
    return gears.find((gear) => gear.slug === explicitSlug);
  }

  for (const [slug, mapping] of Object.entries(GEAR_IMAGE_MAP)) {
    if (!("handle" in mapping)) continue;
    if (mapping.retailerName !== retailerName) continue;
    if (mapping.handle !== product.handle) continue;
    return gears.find((gear) => gear.slug === slug);
  }

  return undefined;
}

function isPlausibleOfficialPaddlePrice(
  product: ShopifyProduct,
  rawPrice: number,
): boolean {
  if (rawPrice >= MIN_PADDLE_PRICE) return true;
  return /\bpickleball\s+paddle\b/i.test(product.title) || /\bpaddle\b/i.test(product.title);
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

function selectVariantForGear(
  product: ShopifyProduct,
  gear: DbGear,
): ShopifyVariant | null {
  const variantId = gear.specs?.shopify_variant_id;
  if (typeof variantId === "number") {
    const exact = product.variants.find(
      (variant) =>
        variant.id === variantId &&
        parseShopifyPriceInDollars(variant.price) > 0,
    );
    if (exact) return exact;
  }

  const candidates = filterVariantsForGear(product.variants, gear).filter(
    (variant) => parseShopifyPriceInDollars(variant.price) > 0,
  );

  if (candidates.length === 0) return null;

  const inStock = candidates.filter((variant) => variant.available);
  const pool = inStock.length > 0 ? inStock : candidates;

  return pool.reduce((best, variant) =>
    parseShopifyPriceInDollars(variant.price) <
    parseShopifyPriceInDollars(best.price)
      ? variant
      : best,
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

async function upsertOfficialGearPrice(
  supabase: ReturnType<typeof createAdminClient>,
  retailer: DbRetailer,
  gear: DbGear,
  product: ShopifyProduct,
  variant: ShopifyVariant,
  storeUrl: string,
  result: SyncResult,
): Promise<void> {
  const rawPrice = parseShopifyPriceInDollars(variant.price);
  if (!isPlausibleOfficialPaddlePrice(product, rawPrice)) {
    result.skipped += 1;
    return;
  }

  const effectivePrice = calculateEffectivePrice(
    rawPrice,
    retailer.discount_rate,
  );
  const inStock = isInStock(product.variants, gear);
  const productUrl = buildProductUrl(storeUrl, product.handle);
  const now = new Date().toISOString();
  const imageUrl = product.images[0]?.src ?? null;

  if (imageUrl) {
    const { error: imageError } = await supabase
      .from("gears")
      .update({ image_url: imageUrl })
      .eq("id", gear.id);

    if (imageError) {
      console.warn(
        `${gear.slug}: image update skipped — ${imageError.message}`,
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
    result.errors.push(`${gear.slug}: upsert failed — ${upsertError.message}`);
    return;
  }

  const { error: historyError } = await supabase.from("price_history").insert({
    gear_id: gear.id,
    retailer_id: retailer.id,
    price: rawPrice,
    recorded_at: now,
  });

  if (historyError) {
    console.warn(
      `${gear.slug}: price_history skipped — ${historyError.message}`,
    );
  }

  result.upserted += 1;
  console.log(
    `  ✓ ${gear.model}: $${rawPrice.toFixed(2)} → effective $${effectivePrice.toFixed(2)} (${inStock ? "in stock" : "out of stock"}) [${upserted?.id ?? "ok"}]`,
  );
}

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

  const productsByHandle = new Map(products.map((product) => [product.handle, product]));
  const brandGears = gears.filter(
    (gear) => gear.brand.toLowerCase() === store.retailerName.toLowerCase(),
  );
  const syncedGearIds = new Set<string>();

  for (const gear of brandGears) {
    const handle = resolveHandleForGear(gear, store.retailerName);
    if (!handle) continue;

    const product = productsByHandle.get(handle);
    if (!product) {
      result.skipped += 1;
      continue;
    }

    const variant = selectVariantForGear(product, gear);
    if (!variant) {
      result.skipped += 1;
      continue;
    }

    result.matched += 1;
    syncedGearIds.add(gear.id);
    await upsertOfficialGearPrice(
      supabase,
      retailer,
      gear,
      product,
      variant,
      store.storeUrl,
      result,
    );
  }

  for (const product of products) {
    const gear = resolveGearSlugFromExplicitMap(product, gears, store.retailerName);
    if (!gear || syncedGearIds.has(gear.id)) continue;

    result.matched += 1;
    syncedGearIds.add(gear.id);

    const variant = selectVariantForGear(product, gear);
    if (!variant) {
      result.skipped += 1;
      continue;
    }

    await upsertOfficialGearPrice(
      supabase,
      retailer,
      gear,
      product,
      variant,
      store.storeUrl,
      result,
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

  const { revalidateSiteCache } = await import("./lib/revalidate-site");
  await revalidateSiteCache();
}

main().catch((error) => {
  console.error("\nFatal error:", error instanceof Error ? error.message : error);
  process.exit(1);
});
