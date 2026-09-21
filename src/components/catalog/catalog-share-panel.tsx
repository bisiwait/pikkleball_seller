"use client";

import { useMemo } from "react";
import type { CatalogFilters } from "@/lib/catalog/filters";
import type { SiteMarket } from "@/lib/market/types";
import { buildCatalogShareContent } from "@/lib/share/gear-share";
import { SharePanel } from "@/components/shared/share-panel";

interface CatalogSharePanelProps {
  filters: CatalogFilters;
  resultCount: number;
  siteMarket: SiteMarket;
}

export function CatalogSharePanel({
  filters,
  resultCount,
  siteMarket,
}: CatalogSharePanelProps) {
  const content = useMemo(() => {
    const pageUrl =
      typeof window !== "undefined"
        ? window.location.href
        : "/pickleball";

    return buildCatalogShareContent({
      pageUrl,
      market: siteMarket,
      filters,
      resultCount,
    });
  }, [filters, resultCount, siteMarket]);

  return (
    <div className="mt-6 border-t border-zinc-200 pt-5">
      <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-zinc-500">
        {siteMarket === "jp" ? "この一覧をシェア" : "Share this list"}
      </p>
      <SharePanel
        content={content}
        siteMarket={siteMarket}
        pageType="catalog"
        variant="compact"
      />
    </div>
  );
}
