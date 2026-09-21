"use client";

import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, useEffect } from "react";
import { GA_TRANSPORT_PATH } from "@/lib/analytics/ga-id";

function PageViewTracker({ gaId }: { gaId: string }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();

  useEffect(() => {
    if (typeof window.gtag !== "function") return;

    const query = searchParams.toString();
    const pagePath = query ? `${pathname}?${query}` : pathname;

    window.gtag("config", gaId, {
      page_path: pagePath,
      transport_url: `${window.location.origin}${GA_TRANSPORT_PATH}`,
    });
  }, [pathname, searchParams, gaId]);

  return null;
}

export function GoogleAnalyticsPageView({ gaId }: { gaId: string }) {
  return (
    <Suspense fallback={null}>
      <PageViewTracker gaId={gaId} />
    </Suspense>
  );
}
