import { priceFreshnessLabel } from "@/lib/catalog/price-freshness";
import type { SiteMarket } from "@/lib/market/types";

interface PriceFreshnessNoteProps {
  checkedAt: string | null | undefined;
  siteMarket?: SiteMarket;
  className?: string;
}

export function PriceFreshnessNote({
  checkedAt,
  siteMarket = "jp",
  className = "",
}: PriceFreshnessNoteProps) {
  const label = priceFreshnessLabel(checkedAt, siteMarket);
  if (!label) return null;

  return (
    <p className={className ? `text-xs ${className}` : "text-xs text-zinc-500"}>
      {label}
    </p>
  );
}