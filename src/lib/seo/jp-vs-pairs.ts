import "server-only";

import { unstable_cache } from "next/cache";
import type { CatalogGearIndexEntry } from "@/lib/catalog/catalog-index";
import { demandBrandRank, isSecondaryListing } from "@/lib/catalog/demand-brands";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getJpCatalogListingIndex } from "@/lib/catalog/jp-catalog-listing-index";
import type { PlayStyle } from "@/lib/catalog/paddle-specs";
import { CACHE_TAGS } from "@/lib/cache/tags";

const PAIR_DELIMITER = "-vs-";
const MAX_PAIRS = 50;
const TARGET_MIN_PAIRS = 30;
const PRICE_RATIO_TOLERANCES = [0.35, 0.5] as const;

export interface JpVsPair {
  /** URL segment: `slugA-vs-slugB` (lexicographic order). */
  pairSlug: string;
  slugA: string;
  slugB: string;
  playStyle: PlayStyle;
  priceA: number;
  priceB: number;
}

export function canonicalVsPairSlug(slugA: string, slugB: string): string {
  const [a, b] = [slugA, slugB].sort();
  return `${a}${PAIR_DELIMITER}${b}`;
}

export function parseVsPairSlug(
  pairSlug: string,
): { slugA: string; slugB: string } | null {
  const idx = pairSlug.indexOf(PAIR_DELIMITER);
  if (idx <= 0) return null;
  const slugA = pairSlug.slice(0, idx);
  const slugB = pairSlug.slice(idx + PAIR_DELIMITER.length);
  if (!slugA || !slugB || slugA === slugB) return null;
  const canonical = canonicalVsPairSlug(slugA, slugB);
  if (canonical !== pairSlug) return null;
  return { slugA, slugB };
}

interface VsCandidate {
  slug: string;
  brand: string;
  playStyle: PlayStyle;
  price: number;
  demandRank: number;
}

function toCandidate(entry: CatalogGearIndexEntry): VsCandidate | null {
  const { gear, traits, offer, effectivePrice } = entry;
  if (
    isSecondaryListing(gear.model) ||
    !hasShareableJpPrice(offer) ||
    effectivePrice == null ||
    traits.playStyle == null
  ) {
    return null;
  }
  const style = traits.playStyle;
  if (style !== "power" && style !== "control" && style !== "all_court" && style !== "spin") {
    return null;
  }
  return {
    slug: gear.slug,
    brand: gear.brand,
    playStyle: style,
    price: effectivePrice,
    demandRank: demandBrandRank(gear.brand),
  };
}

function withinPriceBand(
  priceA: number,
  priceB: number,
  maxRatio: number,
): boolean {
  const hi = Math.max(priceA, priceB);
  const lo = Math.min(priceA, priceB);
  if (hi <= 0) return false;
  return (hi - lo) / hi <= maxRatio;
}

export function selectJpVsPairs(index: CatalogGearIndexEntry[]): JpVsPair[] {
  const candidates = index
    .map(toCandidate)
    .filter((c): c is VsCandidate => c != null);

  const byStyle = new Map<PlayStyle, VsCandidate[]>();
  for (const c of candidates) {
    const list = byStyle.get(c.playStyle) ?? [];
    list.push(c);
    byStyle.set(c.playStyle, list);
  }

  for (const list of byStyle.values()) {
    list.sort((a, b) => {
      const rank = a.demandRank - b.demandRank;
      if (rank !== 0) return rank;
      return a.price - b.price;
    });
  }

  const pairs: JpVsPair[] = [];
  const usedSlugs = new Set<string>();

  for (const tolerance of PRICE_RATIO_TOLERANCES) {
    if (pairs.length >= MAX_PAIRS) break;

    for (const style of ["power", "control", "all_court", "spin"] as const) {
      const pool = byStyle.get(style) ?? [];
      for (let i = 0; i < pool.length && pairs.length < MAX_PAIRS; i++) {
        const a = pool[i];
        if (usedSlugs.has(a.slug)) continue;

        let best: VsCandidate | null = null;
        let bestGap = Infinity;

        for (let j = i + 1; j < pool.length; j++) {
          const b = pool[j];
          if (usedSlugs.has(b.slug)) continue;
          if (!withinPriceBand(a.price, b.price, tolerance)) continue;
          if (a.brand.toLowerCase() === b.brand.toLowerCase()) continue;

          const gap = Math.abs(a.price - b.price);
          if (gap < bestGap) {
            bestGap = gap;
            best = b;
          }
        }

        if (!best) continue;

        pairs.push({
          pairSlug: canonicalVsPairSlug(a.slug, best.slug),
          slugA: a.slug,
          slugB: best.slug,
          playStyle: style,
          priceA: a.price,
          priceB: best.price,
        });
        usedSlugs.add(a.slug);
        usedSlugs.add(best.slug);
      }
    }
  }

  if (pairs.length < TARGET_MIN_PAIRS) {
    for (const tolerance of PRICE_RATIO_TOLERANCES) {
      if (pairs.length >= TARGET_MIN_PAIRS) break;
      for (const style of ["power", "control", "all_court", "spin"] as const) {
        const pool = byStyle.get(style) ?? [];
        for (let i = 0; i < pool.length && pairs.length < MAX_PAIRS; i++) {
          const a = pool[i];
          if (usedSlugs.has(a.slug)) continue;
          for (let j = i + 1; j < pool.length && pairs.length < MAX_PAIRS; j++) {
            const b = pool[j];
            if (usedSlugs.has(b.slug)) continue;
            if (!withinPriceBand(a.price, b.price, tolerance)) continue;
            pairs.push({
              pairSlug: canonicalVsPairSlug(a.slug, b.slug),
              slugA: a.slug,
              slugB: b.slug,
              playStyle: style,
              priceA: a.price,
              priceB: b.price,
            });
            usedSlugs.add(a.slug);
            usedSlugs.add(b.slug);
            break;
          }
        }
      }
    }
  }

  return pairs.sort((x, y) => x.pairSlug.localeCompare(y.pairSlug));
}

const getCachedJpVsPairs = unstable_cache(
  async (): Promise<JpVsPair[]> => {
    const index = await getJpCatalogListingIndex();
    return selectJpVsPairs(index);
  },
  ["pickleball-jp-vs-pairs-v1"],
  { revalidate: 300, tags: [CACHE_TAGS.gears] },
);

export async function getJpVsPairs(): Promise<JpVsPair[]> {
  return getCachedJpVsPairs();
}

export async function findJpVsPair(
  pairSlug: string,
): Promise<JpVsPair | undefined> {
  const pairs = await getJpVsPairs();
  return pairs.find((p) => p.pairSlug === pairSlug);
}