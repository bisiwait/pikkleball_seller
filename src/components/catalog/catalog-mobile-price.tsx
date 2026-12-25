import {
  catalogMobileLowestPriceLine,
} from "@/lib/catalog/catalog-mobile-display";
import type { LowestOffer } from "@/types/gear";

interface CatalogMobilePriceProps {
  offer: LowestOffer;
  siteMarket?: "jp" | "intl";
  className?: string;
}

/** Unified JP mobile price block (carousel + grid). */
export function CatalogMobilePrice({
  offer,
  siteMarket = "jp",
  className = "",
}: CatalogMobilePriceProps) {
  const { prefix, priceText, retailerName } = catalogMobileLowestPriceLine(
    offer,
    siteMarket,
  );

  return (
    <div className={className}>
      <p className="text-sm font-bold leading-tight text-teal-900">
        <span className="mr-1 text-[10px] font-semibold text-teal-800/90">
          {prefix}
        </span>
        {priceText}
      </p>
      <p className="mt-0.5 truncate text-[10px] text-teal-800/80">
        {retailerName}
      </p>
    </div>
  );
}