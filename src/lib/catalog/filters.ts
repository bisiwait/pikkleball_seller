import { isAmazonSearchUrl } from "@/lib/market/amazon-search";
import { hasActiveDeal } from "@/lib/catalog/deals";
import {
  gearMatchesQuery,
  getPaddleProfileTraits,
  type PlayStyle,
} from "@/lib/catalog/paddle-specs";
import type { DestinationCountry } from "@/lib/shipping";
import { calculateLandedPrice } from "@/lib/shipping";
import type {
  GearPriceWithRetailer,
  GearWithPrices,
  LowestOffer,
} from "@/types/gear";

export const PICKLEBALL_BRAND_OPTIONS = [
  "Six Zero",
  "Vatic Pro",
  "Honolulu",
  "Bread & Butter",
  "11SIX24",
  "Friday",
  "JOOLA",
  "Selkirk",
  "CRBN",
  "Paddletek",
  "Gearbox",
  "Franklin",
  "Diadem",
  "Head",
  "Wilson",
] as const;

export type PickleballBrand = (typeof PICKLEBALL_BRAND_OPTIONS)[number];

export const THICKNESS_OPTIONS = [14, 16] as const;
export const SHAPE_OPTIONS = [
  "hybrid",
  "elongated",
  "standard",
  "widebody",
] as const;
export const PRICE_PRESETS = [
  { label: "Any price", min: undefined, max: undefined },
  { label: "Under $150", min: undefined, max: 150 },
  { label: "$150 – $200", min: 150, max: 200 },
  { label: "$200+", min: 200, max: undefined },
] as const;

export const PRICE_PRESETS_JPY = [
  { label: "指定なし", min: undefined, max: undefined },
  { label: "3万円未満", min: undefined, max: 30000 },
  { label: "3〜4.5万円", min: 30000, max: 45000 },
  { label: "4.5万円以上", min: 45000, max: undefined },
] as const;

export type ThicknessFilter = (typeof THICKNESS_OPTIONS)[number];
export type ShapeFilter = (typeof SHAPE_OPTIONS)[number];

export interface CatalogFilters {
  brands: string[];
  thickness: ThicknessFilter[];
  shapes: ShapeFilter[];
  playStyles: PlayStyle[];
  generations: string[];
  surfaces: string[];
  cores: string[];
  query: string;
  minPrice?: number;
  maxPrice?: number;
  dealsOnly?: boolean;
}

export function parseCatalogFilters(
  searchParams: Record<string, string | string[] | undefined>,
): CatalogFilters {
  const brands = parseList(searchParams.brand);
  const thickness = parseList(searchParams.thickness)
    .map(Number)
    .filter((v): v is ThicknessFilter =>
      THICKNESS_OPTIONS.includes(v as ThicknessFilter),
    );
  const shapes = parseList(searchParams.shape).filter((v): v is ShapeFilter =>
    SHAPE_OPTIONS.includes(v as ShapeFilter),
  );

  const minPrice = parseNumber(searchParams.min);
  const maxPrice = parseNumber(searchParams.max);
  const playStyles = parseList(searchParams.style).filter(
    (value): value is PlayStyle =>
      ["power", "control", "all_court", "spin"].includes(value),
  );
  const generations = parseList(searchParams.gen);
  const surfaces = parseList(searchParams.surface);
  const cores = parseList(searchParams.core);
  const query = parseQuery(searchParams.q);
  const dealsOnly = parseBoolean(searchParams.deals);

  return {
    brands,
    thickness,
    shapes,
    playStyles,
    generations,
    surfaces,
    cores,
    query,
    minPrice,
    maxPrice,
    dealsOnly,
  };
}

function parseList(value: string | string[] | undefined): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value.join(",") : value;
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function parseNumber(value: string | string[] | undefined): number | undefined {
  if (!value || Array.isArray(value)) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function parseQuery(value: string | string[] | undefined): string {
  if (!value || Array.isArray(value)) return "";
  return value.trim();
}

function parseBoolean(value: string | string[] | undefined): boolean {
  if (!value || Array.isArray(value)) return false;
  return value === "1" || value.toLowerCase() === "true";
}

function buildLowestOffer(
  price: GearPriceWithRetailer,
  destination: DestinationCountry,
): LowestOffer {
  const landed = calculateLandedPrice(
    price.effective_price,
    price.retailers,
    destination,
    price.currency,
  );

  return {
    priceId: price.id,
    effectivePrice: price.effective_price,
    rawPrice: price.raw_price,
    retailerName: price.retailers.name,
    couponCode: price.retailers.coupon_code,
    currency: price.currency,
    shippingMin: landed.shipping.min,
    shippingMax: landed.shipping.max,
    landedMin: landed.landedMin,
    landedMax: landed.landedMax,
    shipsToDestination: landed.shipping.available,
    usesLandedPrice: landed.landedMin != null,
    priceCheckedAt: price.last_checked_at ?? null,
  };
}

function compareOffers(a: LowestOffer, b: LowestOffer): number {
  const aSort = a.usesLandedPrice ? a.landedMin! : a.effectivePrice;
  const bSort = b.usesLandedPrice ? b.landedMin! : b.effectivePrice;

  if (aSort !== bSort) return aSort - bSort;

  if (a.shipsToDestination !== b.shipsToDestination) {
    return a.shipsToDestination ? -1 : 1;
  }

  return a.effectivePrice - b.effectivePrice;
}

function hasComparablePrice(price: GearPriceWithRetailer): boolean {
  return !isAmazonSearchUrl(price.product_url);
}

export function getLowestOffer(
  gear: GearWithPrices,
  destination: DestinationCountry = "JP",
): LowestOffer | null {
  const comparable = gear.gear_prices.filter(hasComparablePrice);
  const inStock = comparable.filter((price) => price.in_stock);
  const pool = inStock.length > 0 ? inStock : comparable;
  if (pool.length === 0) return null;

  const offers = pool.map((price) => buildLowestOffer(price, destination));
  return offers.reduce((best, current) =>
    compareOffers(current, best) < 0 ? current : best,
  );
}

export function getEffectivePriceForFilter(
  gear: GearWithPrices,
  destination: DestinationCountry = "JP",
): number | null {
  const offer = getLowestOffer(gear, destination);
  if (!offer) return null;
  return offer.usesLandedPrice && offer.landedMin != null
    ? offer.landedMin
    : offer.effectivePrice;
}

export function filterGears(
  gears: GearWithPrices[],
  filters: CatalogFilters,
  destination: DestinationCountry = "JP",
): GearWithPrices[] {
  return gears.filter((gear) => {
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
        !filters.thickness.includes(thickness as ThicknessFilter))
    ) {
      return false;
    }

    const shape = String(gear.specs?.shape ?? "").toLowerCase();
    if (filters.shapes.length > 0 && !filters.shapes.includes(shape as ShapeFilter)) {
      return false;
    }

    const traits = getPaddleProfileTraits({
      brand: gear.brand,
      model: gear.model,
      specs: gear.specs,
    });

    if (
      filters.playStyles.length > 0 &&
      (!traits.playStyle || !filters.playStyles.includes(traits.playStyle))
    ) {
      return false;
    }

    if (
      filters.generations.length > 0 &&
      (!traits.generationKey || !filters.generations.includes(traits.generationKey))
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

    if (
      filters.query &&
      !gearMatchesQuery(
        { brand: gear.brand, model: gear.model, specs: gear.specs },
        filters.query,
      )
    ) {
      return false;
    }

    const effectivePrice = getEffectivePriceForFilter(gear, destination);
    if (effectivePrice == null) return false;

    if (filters.minPrice != null && effectivePrice < filters.minPrice) {
      return false;
    }
    if (filters.maxPrice != null && effectivePrice > filters.maxPrice) {
      return false;
    }

    if (filters.dealsOnly) {
      const offer = getLowestOffer(gear, destination);
      if (!hasActiveDeal(offer)) return false;
    }

    return true;
  });
}

export function getBrandFilterOptions(): string[] {
  return [...PICKLEBALL_BRAND_OPTIONS];
}

export function getAvailableBrands(_gears: GearWithPrices[]): string[] {
  return getBrandFilterOptions();
}

export function getBrandsWithInventory(gears: GearWithPrices[]): Set<string> {
  return new Set(gears.map((gear) => gear.brand.toLowerCase()));
}

export function brandHasInventory(
  brand: string,
  brandsWithInventory: Set<string>,
): boolean {
  return brandsWithInventory.has(brand.toLowerCase());
}

export function buildFilterSearchParams(filters: CatalogFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.brands.length > 0) params.set("brand", filters.brands.join(","));
  if (filters.thickness.length > 0) {
    params.set("thickness", filters.thickness.join(","));
  }
  if (filters.shapes.length > 0) params.set("shape", filters.shapes.join(","));
  if (filters.playStyles.length > 0) params.set("style", filters.playStyles.join(","));
  if (filters.generations.length > 0) params.set("gen", filters.generations.join(","));
  if (filters.surfaces.length > 0) params.set("surface", filters.surfaces.join(","));
  if (filters.cores.length > 0) params.set("core", filters.cores.join(","));
  if (filters.query) params.set("q", filters.query);
  if (filters.minPrice != null) params.set("min", String(filters.minPrice));
  if (filters.maxPrice != null) params.set("max", String(filters.maxPrice));
  if (filters.dealsOnly) params.set("deals", "1");
  return params;
}

export function getProfileFilterInventory(gears: GearWithPrices[]) {
  const playStyles = new Set<PlayStyle>();
  const generations = new Set<string>();
  const surfaces = new Set<string>();
  const cores = new Set<string>();

  for (const gear of gears) {
    const traits = getPaddleProfileTraits({
      brand: gear.brand,
      model: gear.model,
      specs: gear.specs,
    });
    if (traits.playStyle) playStyles.add(traits.playStyle);
    if (traits.generationKey) generations.add(traits.generationKey);
    if (traits.surfaceKey) surfaces.add(traits.surfaceKey);
    if (traits.coreKey) cores.add(traits.coreKey);
  }

  return { playStyles, generations, surfaces, cores };
}

export function filtersAreActive(filters: CatalogFilters): boolean {
  return (
    filters.brands.length > 0 ||
    filters.thickness.length > 0 ||
    filters.shapes.length > 0 ||
    filters.playStyles.length > 0 ||
    filters.generations.length > 0 ||
    filters.surfaces.length > 0 ||
    filters.cores.length > 0 ||
    filters.query.length > 0 ||
    filters.minPrice != null ||
    filters.maxPrice != null ||
    filters.dealsOnly === true
  );
}
