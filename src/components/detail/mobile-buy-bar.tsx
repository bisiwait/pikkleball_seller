"use client";

import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { formatPrice, formatPriceRange } from "@/lib/format";
import type { LowestOffer } from "@/types/gear";

interface MobileBuyBarProps {
  offer: LowestOffer;
  gearSlug: string;
  isJapanSite?: boolean;
}

export function MobileBuyBar({
  offer,
  gearSlug,
  isJapanSite = false,
}: MobileBuyBarProps) {
  const priceLabel =
    offer.usesLandedPrice &&
    offer.landedMin != null &&
    offer.landedMax != null
      ? formatPriceRange(offer.landedMin, offer.landedMax, offer.currency)
      : formatPrice(offer.effectivePrice, offer.currency);

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 py-3 shadow-lg backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-6xl items-center gap-3">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-semibold uppercase tracking-wide text-emerald-700">
            {isJapanSite ? "概算最安" : "Best price"}
          </p>
          <p className="truncate text-base font-bold text-zinc-900">{priceLabel}</p>
          <p className="truncate text-xs text-zinc-500">{offer.retailerName}</p>
        </div>
        <AffiliateLink
          priceId={offer.priceId}
          gearSlug={gearSlug}
          retailerName={offer.retailerName}
          pageType="mobile_bar"
          label={buyCtaLabel(offer.retailerName, isJapanSite)}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-emerald-700"
        >
          {buyCtaLabel(offer.retailerName, isJapanSite)}
          <ExternalLink className="h-4 w-4" />
        </AffiliateLink>
      </div>
    </div>
  );
}
