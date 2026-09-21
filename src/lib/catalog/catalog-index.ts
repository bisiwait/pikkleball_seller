import { formatShapeJa } from "@/lib/format";
import { getLowestOffer } from "@/lib/catalog/filters";
import {
  getPaddleProfileTraits,
  getProfileTagLabels,
  type PaddleProfileInput,
  type PaddleProfileTraits,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import type { DestinationCountry } from "@/lib/shipping";
import type { GearWithPrices } from "@/types/gear";
import type { CatalogFilters } from "./filters";

export interface CatalogGearIndexEntry {
  gear: GearWithPrices;
  traits: PaddleProfileTraits;
  searchText: string;
  effectivePrice: number | null;
  profileTags: string[];
  offer: ReturnType<typeof getLowestOffer>;
}

function asString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function buildSearchText(
  input: PaddleProfileInput,
  traits: PaddleProfileTraits,
): string {
  const playStyleLabel = traits.playStyle
    ? {
        power: "パワー 攻撃型",
        control: "コントロール 守備 精密型",
        all_court: "オールラウンド",
        spin: "スピン",
      }[traits.playStyle]
    : null;

  return [
    input.brand,
    input.model,
    playStyleLabel,
    traits.generationLabel,
    traits.surfaceLabel,
    traits.coreLabel,
    input.specs.thickness_mm != null ? `${input.specs.thickness_mm}mm` : null,
    input.specs.shape ? formatShapeJa(String(input.specs.shape)) : null,
    asString(input.specs.description_ja),
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();
}

export function buildCatalogIndex(
  gears: GearWithPrices[],
  destination: DestinationCountry,
): CatalogGearIndexEntry[] {
  return gears.map((gear) => {
    const input: PaddleProfileInput = {
      brand: gear.brand,
      model: gear.model,
      specs: gear.specs,
    };
    const traits = getPaddleProfileTraits(input);
    const offer = getLowestOffer(gear, destination);

    return {
      gear,
      traits,
      searchText: buildSearchText(input, traits),
      offer,
      effectivePrice:
        offer == null
          ? null
          : offer.usesLandedPrice && offer.landedMin != null
            ? offer.landedMin
            : offer.effectivePrice,
      profileTags: getProfileTagLabels(input),
    };
  });
}

function matchesQuery(searchText: string, query: string): boolean {
  const normalized = query.trim().toLowerCase();
  if (!normalized) return true;

  return normalized
    .split(/\s+/)
    .every((token) => searchText.includes(token));
}

export function filterCatalogIndex(
  entries: CatalogGearIndexEntry[],
  filters: CatalogFilters,
): GearWithPrices[] {
  return entries
    .filter((entry) => {
      const { gear, traits, effectivePrice, searchText } = entry;

      if (
        filters.brands.length > 0 &&
        !filters.brands.some(
          (brand) => brand.toLowerCase() === gear.brand.toLowerCase(),
        )
      ) {
        return false;
      }

      const thickness = gear.specs?.thickness_mm;
      if (
        filters.thickness.length > 0 &&
        (typeof thickness !== "number" ||
          !filters.thickness.includes(thickness as CatalogFilters["thickness"][number]))
      ) {
        return false;
      }

      const shape = String(gear.specs?.shape ?? "").toLowerCase();
      if (
        filters.shapes.length > 0 &&
        !filters.shapes.includes(shape as CatalogFilters["shapes"][number])
      ) {
        return false;
      }

      if (
        filters.playStyles.length > 0 &&
        (!traits.playStyle || !filters.playStyles.includes(traits.playStyle))
      ) {
        return false;
      }

      if (
        filters.generations.length > 0 &&
        (!traits.generationKey ||
          !filters.generations.includes(traits.generationKey))
      ) {
        return false;
      }

      if (
        filters.surfaces.length > 0 &&
        (!traits.surfaceKey || !filters.surfaces.includes(traits.surfaceKey))
      ) {
        return false;
      }

      if (
        filters.cores.length > 0 &&
        (!traits.coreKey || !filters.cores.includes(traits.coreKey))
      ) {
        return false;
      }

      if (filters.query && !matchesQuery(searchText, filters.query)) {
        return false;
      }

      if (effectivePrice == null) return false;

      if (filters.minPrice != null && effectivePrice < filters.minPrice) {
        return false;
      }
      if (filters.maxPrice != null && effectivePrice > filters.maxPrice) {
        return false;
      }

      return true;
    })
    .map((entry) => entry.gear);
}

export function getProfileFilterInventoryFromIndex(
  entries: CatalogGearIndexEntry[],
) {
  const playStyles = new Set<PlayStyle>();
  const generations = new Set<string>();
  const surfaces = new Set<string>();
  const cores = new Set<string>();

  for (const entry of entries) {
    if (entry.traits.playStyle) playStyles.add(entry.traits.playStyle);
    if (entry.traits.generationKey) generations.add(entry.traits.generationKey);
    if (entry.traits.surfaceKey) surfaces.add(entry.traits.surfaceKey);
    if (entry.traits.coreKey) cores.add(entry.traits.coreKey);
  }

  return { playStyles, generations, surfaces, cores };
}

export function buildIndexLookup(entries: CatalogGearIndexEntry[]) {
  return new Map(entries.map((entry) => [entry.gear.id, entry]));
}
