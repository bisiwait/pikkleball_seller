import type { GearWithPrices, LowestOffer } from "@/types/gear";
import { formatPrice } from "@/lib/format";

export function getMaxDiscountPercent(
  bestOffer: LowestOffer | null,
): number | null {
  if (!bestOffer || bestOffer.rawPrice <= 0) return null;

  const saved = bestOffer.rawPrice - bestOffer.effectivePrice;
  if (saved <= 0) return null;

  return Math.round((saved / bestOffer.rawPrice) * 100);
}

export function buildShareText(options: {
  brand: string;
  model: string;
  effectivePrice: number;
  currency?: string;
  couponCode: string | null;
  pageUrl: string;
}): string {
  const price = formatPrice(options.effectivePrice, options.currency ?? "USD");
  const lines = [
    `【最安値情報】${options.brand} ${options.model} が現在クーポン適用で ${price}！`,
  ];

  if (options.couponCode) {
    lines.push(`クーポンコード: ${options.couponCode}`);
  }

  lines.push(`詳細・比較はこちら: ${options.pageUrl}`);

  return lines.join("\n");
}

export function buildPageUrl(slug: string, host: string | null): string {
  if (host) {
    const protocol =
      host.includes("localhost") || host.startsWith("127.0.0.1") ? "http" : "https";
    return `${protocol}://${host}/pickleball/${slug}`;
  }

  const base =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ??
    "http://localhost:3000";

  return `${base}/pickleball/${slug}`;
}

export function getThicknessLabel(gear: GearWithPrices): string | null {
  const thickness = gear.specs?.thickness_mm;
  if (typeof thickness === "number") return `${thickness}mm`;
  return null;
}
