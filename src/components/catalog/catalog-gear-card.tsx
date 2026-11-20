import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { CompareToggleButton } from "@/components/compare/compare-toggle-button";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import type { CatalogCardDTO } from "@/lib/catalog/catalog-card";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { getDiscountPercent, hasActiveDeal } from "@/lib/catalog/deals";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { formatPrice, formatPriceRange } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import { PriceFreshnessNote } from "@/components/shared/price-freshness-note";
import { TAP, TAP_CARD, TAP_FILLED } from "@/lib/ui/touch-classes";

interface CatalogGearCardProps {
  card: CatalogCardDTO;
  siteMarket?: SiteMarket;
}

const CARD_COPY = {
  jp: {
    coupon: "クーポン",
    estTotal: "概算総額:",
    item: "商品",
    itemPrice: "商品価格:",
    couponApplied: " · クーポン適用済",
    shippingCheck: " · 送料要確認",
    noPrice: "価格情報なし",
  },
  intl: {
    coupon: "Coupon",
    estTotal: "Est. total:",
    item: "Item",
    itemPrice: "Price:",
    couponApplied: " · coupon applied",
    shippingCheck: " · check shipping",
    noPrice: "No price data",
  },
} as const;

export function CatalogGearCard({
  card,
  siteMarket = "intl",
}: CatalogGearCardProps) {
  const copy = CARD_COPY[siteMarket];
  const title =
    siteMarket === "jp"
      ? japanFacingName(card.brand, card.model)
      : card.model;
  const offer = card.offer;
  const discountPercent = offer ? getDiscountPercent(offer) : null;
  const showDealBadge = hasActiveDeal(offer);
  const specs = {
    thickness_mm: card.thicknessMm ?? undefined,
    shape: card.shape ?? undefined,
    raw_carbon: card.rawCarbon ?? undefined,
    weight_avg_oz: card.weightAvgOz ?? undefined,
  };

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-4 transition-all hover:border-emerald-300 hover:shadow-md">
      <Link
        href={`/pickleball/${card.slug}`}
        className={`${TAP_CARD} flex flex-1 flex-col active:opacity-95`}
      >
        <div className="relative">
          <GearImage
            imageUrl={card.imageUrl}
            alt={title}
            brand={card.brand}
            className="mb-4 aspect-[4/3] rounded-lg"
          />
          {showDealBadge && (
            <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {discountPercent != null ? `${discountPercent}% OFF` : copy.coupon}
            </span>
          )}
        </div>

        <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
          {card.brand}
        </p>
        <h2 className="mt-1 text-base font-semibold text-zinc-900 group-hover:text-emerald-700">
          {title}
        </h2>

        <div className="mt-3">
          <SpecTags
            brand={card.brand}
            model={card.model}
            specs={specs}
            siteMarket={siteMarket}
            profileTags={card.profileTags}
          />
        </div>

        {offer ? (
          <div className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 ring-1 ring-emerald-100">
            {offer.usesLandedPrice &&
            offer.landedMin != null &&
            offer.landedMax != null ? (
              <>
                <p className="text-xs font-medium text-emerald-800">
                  {copy.estTotal}{" "}
                  {formatPriceRange(
                    offer.landedMin,
                    offer.landedMax,
                    offer.currency,
                  )}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700/80">
                  {copy.item} {formatPrice(offer.effectivePrice, offer.currency)} ·{" "}
                  {offer.retailerName}
                </p>
              </>
            ) : (
              <>
                <p className="text-xs font-medium text-emerald-800">
                  {copy.itemPrice}{" "}
                  {formatPrice(offer.effectivePrice, offer.currency)}
                </p>
                <p className="mt-0.5 text-xs text-emerald-700/80">
                  {offer.retailerName}
                  {offer.couponCode ? copy.couponApplied : ""}
                  {!offer.shipsToDestination ? copy.shippingCheck : ""}
                </p>
              </>
            )}
            <PriceFreshnessNote
              checkedAt={offer.priceCheckedAt}
              siteMarket={siteMarket}
              className="mt-1.5 text-emerald-800/70"
            />
          </div>
        ) : (
          <p className="mt-4 text-xs text-zinc-400">{copy.noPrice}</p>
        )}
      </Link>

      {offer ? (
        <AffiliateLink
          priceId={offer.priceId}
          gearSlug={card.slug}
          retailerName={offer.retailerName}
          pageType="catalog"
          label={buyCtaLabel(offer.retailerName, siteMarket === "jp")}
          className={`${TAP_FILLED} ${TAP} mt-3 w-full bg-emerald-600 text-sm font-semibold text-white hover:bg-emerald-700 active:bg-emerald-800`}
        >
          {buyCtaLabel(offer.retailerName, siteMarket === "jp")}
          <ExternalLink className="h-3.5 w-3.5" />
        </AffiliateLink>
      ) : null}

      <CompareToggleButton
        slug={card.slug}
        brand={card.brand}
        model={card.model}
        siteMarket={siteMarket}
        variant="card"
        className="mt-2"
      />
    </article>
  );
}
