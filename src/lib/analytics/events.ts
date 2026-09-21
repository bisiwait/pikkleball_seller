declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function isGaEnabled(): boolean {
  return Boolean(process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim());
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
