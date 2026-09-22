declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

import { getGaMeasurementId } from "@/lib/analytics/ga-id";

export function isGaEnabled(): boolean {
  return getGaMeasurementId() != null;
}

export function trackGaEvent(
  action: string,
  params?: Record<string, string | number | boolean | undefined>,
) {
  if (typeof window === "undefined" || typeof window.gtag !== "function") {
    return;
  }

  const cleaned = Object.fromEntries(
    Object.entries(params ?? {}).filter(([, value]) => value !== undefined),
  );

  window.gtag(
    "event",
    action,
    Object.keys(cleaned).length > 0 ? cleaned : undefined,
  );
}

export function trackShare(params: {
  medium: "native" | "x" | "line" | "copy";
  pageType: "product" | "compare" | "catalog";
}) {
  trackGaEvent("share", {
    event_category: "engagement",
    event_label: params.medium,
    page_type: params.pageType,
    share_medium: params.medium,
  });
}

export function trackOutboundClick(params: {
  priceId: string;
  gearSlug?: string;
  retailerName?: string;
  pageType: string;
  label?: string;
}) {
  trackGaEvent("outbound_click", {
    event_category: "affiliate",
    gear_price_id: params.priceId,
    gear_slug: params.gearSlug,
    retailer: params.retailerName,
    page_type: params.pageType,
    link_label: params.label,
  });
}

export function trackCouponCopy(params: {
  code: string;
  gearSlug?: string;
  retailerName?: string;
}) {
  trackGaEvent("coupon_copy", {
    event_category: "affiliate",
    coupon_code: params.code,
    gear_slug: params.gearSlug,
    retailer: params.retailerName,
  });
}
