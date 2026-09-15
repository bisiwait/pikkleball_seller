#!/usr/bin/env node
/**
 * Fetch product images from Shopify / direct URLs and update gears.image_url.
 * Usage: npm run sync:images
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { createAdminClient } from "./lib/supabase-admin";
import {
  GEAR_IMAGE_MAP,
  SHOPIFY_STORES,
} from "./shopify-stores.config";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

async function fetchStoreProducts(storeUrl: string) {
  const base = storeUrl.replace(/\/$/, "");
  const res = await fetch(`${base}/products.json?limit=250`);
  if (!res.ok) {
    throw new Error(`Failed to fetch ${base}/products.json (${res.status})`);
  }

  const { products } = (await res.json()) as {
    products: { handle: string; images: { src: string }[] }[];
  };

  return new Map(
    products.map((product) => [product.handle, product.images[0]?.src ?? null]),
  );
}

async function main() {
  const supabase = createAdminClient();
  const storeUrls = Object.fromEntries(
    SHOPIFY_STORES.map((store) => [store.retailerName, store.storeUrl]),
  );

  const productCache = new Map<string, Map<string, string | null>>();

  for (const store of SHOPIFY_STORES) {
    try {
      productCache.set(store.retailerName, await fetchStoreProducts(store.storeUrl));
      console.log(`Loaded ${store.retailerName} products`);
    } catch (error) {
      console.warn(
        `Skipped ${store.retailerName}: ${error instanceof Error ? error.message : error}`,
      );
    }
  }

  let updated = 0;
  let skipped = 0;

  for (const [slug, mapping] of Object.entries(GEAR_IMAGE_MAP)) {
    let imageUrl: string | null = null;

    if ("imageUrl" in mapping && mapping.imageUrl) {
      imageUrl = mapping.imageUrl;
    } else if ("handle" in mapping && mapping.handle) {
      const products = productCache.get(mapping.retailerName);
      imageUrl = products?.get(mapping.handle) ?? null;
    }

    if (!imageUrl) {
      skipped += 1;
      console.warn(`✗ ${slug}: no image found`);
      continue;
    }

    const { error } = await supabase
      .from("gears")
      .update({ image_url: imageUrl })
      .eq("slug", slug);

    if (error) {
      console.error(`✗ ${slug}: ${error.message}`);
      continue;
    }

    updated += 1;
    console.log(`✓ ${slug}`);
  }

  console.log(`\nUpdated ${updated} image(s). Skipped ${skipped}.`);
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
});
