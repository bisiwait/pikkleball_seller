import { demandBrandRank, isSecondaryListing } from "@/lib/catalog/demand-brands";
import { getDiscountPercent } from "@/lib/catalog/deals";
import type { SiteMarket } from "@/lib/market/types";
import type { GearWithPrices } from "@/types/gear";
import type { CatalogGearIndexEntry } from "./catalog-index";

export type CatalogSortKey =
  | "featured"
  | "price_asc"
  | "price_desc"
  | "discount"
  | "newest"
  | "name";

export const DEFAULT_CATALOG_SORT: CatalogSortKey = "featured";

const VALID_SORT_KEYS: CatalogSortKey[] = [
  "featured",
  "price_asc",
  "price_desc",
  "discount",
  "newest",
  "name",
];

const GENERATION_RANK: Record<string, number> = {
  gen5: 5,
  gen4: 4,
  gen3: 3,
  gen2: 2,
  gen1: 1,
};

export function parseCatalogSort(
  value: string | string[] | undefined,
): CatalogSortKey {
  const raw = Array.isArray(value) ? value[0] : value;
  if (raw && VALID_SORT_KEYS.includes(raw as CatalogSortKey)) {
    return raw as CatalogSortKey;
  }
  return DEFAULT_CATALOG_SORT;
}

export function getCatalogSortOptions(market: SiteMarket) {
  if (market === "jp") {
    return [
      { value: "featured" as const, label: "おすすめ順" },
      { value: "price_asc" as const, label: "価格（安い順）" },
      { value: "price_desc" as const, label: "価格（高い順）" },
      { value: "discount" as const, label: "割引率（高い順）" },
      { value: "newest" as const, label: "新しい順" },
      { value: "name" as const, label: "名前順" },
    ];
  }

  return [
    { value: "featured" as const, label: "Featured" },
    { value: "price_asc" as const, label: "Price: low to high" },
    { value: "price_desc" as const, label: "Price: high to low" },
    { value: "discount" as const, label: "Biggest discount" },
    { value: "newest" as const, label: "Newest" },
    { value: "name" as const, label: "Name A–Z" },
  ];
}

function isBuyableEntry(entry: CatalogGearIndexEntry): boolean {
  return entry.effectivePrice != null && entry.effectivePrice > 1;
}

function compareByBrandModel(a: GearWithPrices, b: GearWithPrices): number {
  const brandCompare = a.brand
    .toLowerCase()
    .localeCompare(b.brand.toLowerCase());
  if (brandCompare !== 0) return brandCompare;
  return a.model.toLowerCase().localeCompare(b.model.toLowerCase());
}

function compareEntries(
  a: CatalogGearIndexEntry,
  b: CatalogGearIndexEntry,
  sort: CatalogSortKey,
): number {
  switch (sort) {
    case "price_asc": {
      const priceA = a.effectivePrice ?? Number.POSITIVE_INFINITY;
      const priceB = b.effectivePrice ?? Number.POSITIVE_INFINITY;
      if (priceA !== priceB) return priceA - priceB;
      break;
    }
    case "price_desc": {
      const priceA = a.effectivePrice ?? Number.NEGATIVE_INFINITY;
      const priceB = b.effectivePrice ?? Number.NEGATIVE_INFINITY;
      if (priceA !== priceB) return priceB - priceA;
      break;
    }
    case "discount": {
      const discountA = a.offer ? (getDiscountPercent(a.offer) ?? -1) : -1;
      const discountB = b.offer ? (getDiscountPercent(b.offer) ?? -1) : -1;
      if (discountA !== discountB) return discountB - discountA;
      break;
    }
    case "newest": {
      const genA = GENERATION_RANK[a.traits.generationKey ?? ""] ?? 0;
      const genB = GENERATION_RANK[b.traits.generationKey ?? ""] ?? 0;
      if (genA !== genB) return genB - genA;
      break;
    }
    case "name": {
      const nameA = `${a.gear.brand} ${a.gear.model}`.toLowerCase();
      const nameB = `${b.gear.brand} ${b.gear.model}`.toLowerCase();
      const nameCompare = nameA.localeCompare(nameB);
      if (nameCompare !== 0) return nameCompare;
      return 0;
    }
    case "featured":
    default: {
      const buyableA = isBuyableEntry(a) ? 0 : 1;
      const buyableB = isBuyableEntry(b) ? 0 : 1;
      if (buyableA !== buyableB) return buyableA - buyableB;
      const rankA = demandBrandRank(a.gear.brand);
      const rankB = demandBrandRank(b.gear.brand);
      if (rankA !== rankB) return rankA - rankB;
      const secondaryA = isSecondaryListing(a.gear.model) ? 1 : 0;
      const secondaryB = isSecondaryListing(b.gear.model) ? 1 : 0;
      if (secondaryA !== secondaryB) return secondaryA - secondaryB;
      break;
    }
  }

  return compareByBrandModel(a.gear, b.gear);
}

export function sortCatalogEntries(
  entries: CatalogGearIndexEntry[],
  sort: CatalogSortKey,
): CatalogGearIndexEntry[] {
  return [...entries].sort((entryA, entryB) =>
    compareEntries(entryA, entryB, sort),
  );
}

export function sortCatalogGears(
  entries: CatalogGearIndexEntry[],
  gears: GearWithPrices[],
  sort: CatalogSortKey,
): GearWithPrices[] {
  const entryById = new Map(entries.map((entry) => [entry.gear.id, entry]));

  return [...gears].sort((gearA, gearB) => {
    const entryA = entryById.get(gearA.id);
    const entryB = entryById.get(gearB.id);
    if (!entryA || !entryB) return compareByBrandModel(gearA, gearB);
    return compareEntries(entryA, entryB, sort);
  });
}
