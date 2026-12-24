import "server-only";

import { gearHasShareableJpPrice } from "@/lib/catalog/jp-shareable-price";
import { getCachedPickleballGears } from "@/lib/data/gears";
import { isIndexablePickleballProductPage } from "@/lib/seo/indexable-product";

export type SitemapGearRow = {
  slug: string;
  created_at: string | null;
};

/** JP product URLs in sitemap: indexable paddles with a real shareable yen price (DB-driven). */
export async function fetchPickleballSitemapGears(): Promise<SitemapGearRow[]> {
  const gears = await getCachedPickleballGears();

  return gears
    .filter(
      (gear) =>
        isIndexablePickleballProductPage({
          brand: gear.brand,
          model: gear.model,
          slug: gear.slug,
          specs: gear.specs,
        }) && gearHasShareableJpPrice(gear, "jp"),
    )
    .map((gear) => ({
      slug: gear.slug,
      created_at: null,
    }));
}