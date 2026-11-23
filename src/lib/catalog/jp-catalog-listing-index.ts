import "server-only";

import { unstable_cache } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";
import { buildCatalogIndex, type CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import { getCachedPickleballGears } from "@/lib/data/gears";

const getIndex = unstable_cache(
  async (): Promise<CatalogGearIndexEntry[]> => {
    const gears = await getCachedPickleballGears();
    return buildCatalogIndex(gears, "JP", "jp");
  },
  ["pickleball-jp-catalog-listing-index-v1"],
  { revalidate: 300, tags: [CACHE_TAGS.gears] },
);

/** JP catalog rows with precomputed lowest offers (single cached bulk read). */
export async function getJpCatalogListingIndex(): Promise<
  CatalogGearIndexEntry[]
> {
  return getIndex();
}