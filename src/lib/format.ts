import type { SiteMarket } from "@/lib/market/types";

const SHIPPING_ESTIMATE_COPY = {
  jp: { free: "送料無料", tbd: "要確認" },
  intl: { free: "Free shipping", tbd: "TBD" },
} as const;

export function formatPrice(amount: number, currency = "USD") {
  const locale = currency === "JPY" ? "ja-JP" : "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    ...(currency === "JPY" ? { maximumFractionDigits: 0 } : {}),
  }).format(amount);
}

export function formatPriceRange(
  min: number,
  max: number,
  currency = "USD",
): string {
  if (min === max) return formatPrice(min, currency);
  return `${formatPrice(min, currency)} – ${formatPrice(max, currency)}`;
}

export function formatShippingEstimate(
  min: number | null,
  max: number | null,
  currency = "USD",
  market: SiteMarket = "intl",
): string {
  const copy = SHIPPING_ESTIMATE_COPY[market];
  if (min == null || max == null) return copy.tbd;
  if (min === 0 && max === 0) return copy.free;
  return formatPriceRange(min, max, currency);
}

const SHAPE_LABELS_JA: Record<string, string> = {
  hybrid: "ハイブリッド",
  elongated: "エロンゲイテッド",
  standard: "スタンダード",
  widebody: "ワイドボディ",
};

export function formatShapeJa(shape: string): string {
  const key = shape.toLowerCase().replace(/[\s_-]+/g, "");
  return SHAPE_LABELS_JA[key] ?? formatShape(shape);
}

export function formatShape(shape: string) {
  return shape
    .split(/[\s_-]+/)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(" ");
}

export function appendAffiliateParams(
  productUrl: string,
  template: string | null,
): string {
  if (!template) return productUrl;

  const param = template.startsWith("?") ? template.slice(1) : template;
  const separator = productUrl.includes("?") ? "&" : "?";
  return `${productUrl}${separator}${param}`;
}
