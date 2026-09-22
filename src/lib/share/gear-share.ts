import type { CatalogFilters } from "@/lib/catalog/filters";
import {
  getCoreFilterOptions,
  getGenerationOptions,
  getPlayStyleOptions,
  getSurfaceFilterOptions,
} from "@/lib/catalog/paddle-specs";
import { formatPrice } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import { socialHashtags } from "@/lib/share/social-templates";
import type { GearWithPrices, LowestOffer } from "@/types/gear";

export interface ShareContent {
  headline: string;
  body: string;
  url: string;
}

export function getMaxDiscountPercent(
  bestOffer: LowestOffer | null,
): number | null {
  if (!bestOffer || bestOffer.rawPrice <= 0) return null;

  const saved = bestOffer.rawPrice - bestOffer.effectivePrice;
  if (saved <= 0) return null;

  return Math.round((saved / bestOffer.rawPrice) * 100);
}

export function buildAbsoluteUrl(path: string, host: string | null): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;

  if (host) {
    const protocol =
      host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
    return `${protocol}://${host}${normalizedPath}`;
  }

  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";

  return `${base}${normalizedPath}`;
}

export function buildPageUrl(slug: string, host: string | null): string {
  return buildAbsoluteUrl(`/pickleball/${slug}`, host);
}

export function getThicknessLabel(gear: GearWithPrices): string | null {
  const thickness = gear.specs?.thickness_mm;
  if (typeof thickness === "number") return `${thickness}mm`;
  return null;
}

/** @deprecated Use buildGearShareContent instead */
export function buildShareText(options: {
  brand: string;
  model: string;
  effectivePrice: number;
  currency?: string;
  couponCode: string | null;
  pageUrl: string;
}): string {
  return buildGearShareContent({ ...options, market: "jp" }).body;
}

export function buildGearShareContent(options: {
  brand: string;
  model: string;
  effectivePrice: number;
  currency?: string;
  couponCode: string | null;
  pageUrl: string;
  market: SiteMarket;
}): ShareContent {
  const price = formatPrice(options.effectivePrice, options.currency ?? "USD");
  const isJapan = options.market === "jp";

  const headline = isJapan
    ? `【最安値】${options.brand} ${options.model} が ${price}`
    : `Best price: ${options.brand} ${options.model} at ${price}`;

  const lines = [headline];

  if (options.couponCode) {
    lines.push(
      isJapan
        ? `クーポン: ${options.couponCode}`
        : `Coupon: ${options.couponCode}`,
    );
  }

  lines.push(
    isJapan
      ? `価格比較はこちら ↓`
      : `Compare prices ↓`,
  );

  const bodyLines = [...lines, options.pageUrl, socialHashtags(options.market)];

  return {
    headline,
    body: bodyLines.join("\n"),
    url: options.pageUrl,
  };
}

export function buildCompareShareContent(options: {
  gears: Array<{ brand: string; model: string }>;
  pageUrl: string;
  market: SiteMarket;
}): ShareContent {
  const names = options.gears
    .map((gear) => `${gear.brand} ${gear.model}`)
    .join(" vs ");
  const isJapan = options.market === "jp";

  const headline = isJapan
    ? `【パドル比較】${names}`
    : `Paddle comparison: ${names}`;

  const body = isJapan
    ? `${headline}\nスペック・素材・最安価格を並べて比較\n${options.pageUrl}`
    : `${headline}\nCompare specs, materials, and best prices\n${options.pageUrl}`;

  return { headline, body, url: options.pageUrl };
}

export function parseCompareSlugs(
  value: string | string[] | undefined | null,
): string[] {
  if (!value) return [];
  const raw = Array.isArray(value) ? value.join(",") : value;
  return [...new Set(raw.split(",").map((slug) => slug.trim()).filter(Boolean))].slice(
    0,
    3,
  );
}

export function buildCompareOgImagePath(slugs: string[]): string {
  const unique = parseCompareSlugs(slugs.join(","));
  if (unique.length < 2) return "/pickleball/compare/opengraph-image";
  return `/pickleball/compare/opengraph-image?slugs=${encodeURIComponent(unique.join(","))}`;
}

export function summarizeCatalogFilters(
  filters: CatalogFilters,
  market: SiteMarket,
): string | null {
  const parts: string[] = [];

  if (filters.query.trim()) {
    parts.push(filters.query.trim());
  }

  if (filters.playStyles.length > 0) {
    const labels = getPlayStyleOptions(market);
    const names = filters.playStyles
      .map((style) => labels.find((option) => option.value === style)?.label)
      .filter(Boolean);
    if (names.length > 0) parts.push(names.join("・"));
  }

  if (filters.generations.length > 0) {
    const labels = getGenerationOptions(market);
    const names = filters.generations
      .map((gen) => labels.find((option) => option.value === gen)?.label)
      .filter(Boolean);
    if (names.length > 0) parts.push(names.join("・"));
  }

  if (filters.brands.length > 0) {
    parts.push(filters.brands.join("・"));
  }

  if (filters.surfaces.length > 0) {
    const labels = getSurfaceFilterOptions(market);
    const names = filters.surfaces
      .map((surface) => labels.find((option) => option.value === surface)?.label)
      .filter(Boolean);
    if (names.length > 0) parts.push(names.join("・"));
  }

  if (filters.cores.length > 0) {
    const labels = getCoreFilterOptions(market);
    const names = filters.cores
      .map((core) => labels.find((option) => option.value === core)?.label)
      .filter(Boolean);
    if (names.length > 0) parts.push(names.join("・"));
  }

  return parts.length > 0 ? parts.join(" / ") : null;
}

export function buildCatalogShareContent(options: {
  pageUrl: string;
  market: SiteMarket;
  filters: CatalogFilters;
  resultCount: number;
}): ShareContent {
  const isJapan = options.market === "jp";
  const summary = summarizeCatalogFilters(options.filters, options.market);

  const headline = summary
    ? isJapan
      ? `【パドル一覧】${summary}（${options.resultCount}本）`
      : `Pickleball paddles: ${summary} (${options.resultCount})`
    : isJapan
      ? `【パドル価格比較】${options.resultCount}本の最安値をチェック`
      : `Pickleball price comparison — ${options.resultCount} paddles`;

  const body = isJapan
    ? `${headline}\n${options.pageUrl}`
    : `${headline}\n${options.pageUrl}`;

  return { headline, body, url: options.pageUrl };
}
