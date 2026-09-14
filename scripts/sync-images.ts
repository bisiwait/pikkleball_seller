#!/usr/bin/env node
/**
 * Fetch product images from Shopify and update gears.image_url.
 * Usage: npm run sync:images
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "node:path";
import { createClient } from "@supabase/supabase-js";
import {
  GEAR_PRODUCT_MAP,
  SHOPIFY_STORES,
} from "./shopify-stores.config";

loadEnv({ path: resolve(process.cwd(), ".env.local") });
loadEnv({ path: resolve(process.cwd(), ".env") });

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRoleKey) {
    throw new Error("Missing Supabase credentials in .env.local");
  }
  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

function normalize(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function resolveGearSlug(
  handle: string,
  retailerName: string,
  gears: { id: string; slug: string; brand: string; model: string }[],
) {
  const explicitSlug = GEAR_PRODUCT_MAP[retailerName]?.[handle];
  if (explicitSlug) return gears.find((g) => g.slug === explicitSlug);

  return gears.find(
    (g) =>
      g.brand.toLowerCase() === retailerName.toLowerCase() &&
      (g.slug.endsWith(`-${handle}`) || g.slug.includes(handle)),
  );
}

async function main() {
  const supabase = createAdminClient();
  const { data: gears, error } = await supabase
    .from("gears")
    .select("id, slug, brand, model")
    .eq("sport_id", "pickleball");

  if (error || !gears) throw new Error(error?.message ?? "No gears found");

  let updated = 0;

  for (const store of SHOPIFY_STORES) {
    const base = store.storeUrl.replace(/\/$/, "");
    const res = await fetch(`${base}/products.json?limit=250`);
    if (!res.ok) throw new Error(`Failed to fetch ${base}/products.json`);

    const { products } = (await res.json()) as {
      products: { handle: string; title: string; images: { src: string }[] }[];
    };

    for (const product of products) {
      const gear = resolveGearSlug(product.handle, store.retailerName, gears);
      const imageUrl = product.images[0]?.src;
      if (!gear || !imageUrl) continue;

      const { error: updateError } = await supabase
        .from("gears")
        .update({ image_url: imageUrl })
        .eq("id", gear.id);

      if (updateError) {
        console.error(`${gear.slug}: ${updateError.message}`);
        continue;
      }

      updated += 1;
      console.log(`✓ ${gear.model}`);
    }
  }

  console.log(`\nUpdated ${updated} image(s).`);
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
