import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { CompareToggleButton } from "@/components/compare/compare-toggle-button";
import { GearImage } from "@/components/gear/gear-image";
import { CatalogMobilePrice } from "@/components/catalog/catalog-mobile-price";
import { SpecTags } from "@/components/catalog/spec-tags";
import { mobileProfileTagShort } from "@/lib/catalog/catalog-mobile-display";
import type { CatalogCardDTO } from "@/lib/catalog/catalog-card";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import {
  getDiscountPercent,
  hasActiveDeal,
  hasShareableJpPrice,
} from "@/lib/catalog/deals";
import { JpMarketplaceSearchButtons } from "@/components/detail/jp-marketplace-search-buttons";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { formatPrice, formatPriceRange } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import { PriceFreshnessNote } from "@/components/shared/price-freshness-note";
import { TAP, TAP_CARD, TAP_FILLED } from "@/lib/ui/touch-classes";

interface CatalogGearCardProps {
  card: CatalogCardDTO;
  siteMarket?: SiteMarket;
  /** Show Rakuten/Amazon search buttons when JP price is not shareable yet. */
  jpShowAmazonSearch?: boolean;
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
  jpShowAmazonSearch = false,
}: CatalogGearCardProps) {
  const copy = CARD_COPY[siteMarket];
  const title =
    siteMarket === "jp"
      ? japanFacingName(card.brand, card.model)
      : card.model;
  const offer = card.offer;
  const shareableOffer =
    offer != null && hasShareableJpPrice(offer) ? offer : null;
  const discountPercent = shareableOffer ? getDiscountPercent(shareableOffer) : null;
  const showDealBadge = hasActiveDeal(shareableOffer);
  const showJpSearchFallback = siteMarket === "jp" && shareableOffer == null;
  const specs = {
    thickness_mm: card.thicknessMm ?? undefined,
    shape: card.shape ?? undefined,
    raw_carbon: card.rawCarbon ?? undefined,
    weight_avg_oz: card.weightAvgOz ?? undefined,
  };

  return (
    <article className="group flex flex-col rounded-xl border border-zinc-200 bg-white p-3 transition-all hover:border-teal-300 hover:shadow-md sm:p-4">
      <Link
        href={`/pickleball/${card.slug}`}
        className={`${TAP_CARD} flex flex-1 flex-col active:opacity-95`}
      >
        <div className="relative">
          <GearImage
            imageUrl={card.imageUrl}
            alt={title}
            brand={card.brand}
            className="mb-2 aspect-square rounded-lg sm:mb-4 sm:aspect-[4/3]"
          />
          {showDealBadge && (
            <span className="absolute left-2 top-2 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
              {discountPercent != null ? `${discountPercent}% OFF` : copy.coupon}
            </span>
          )}
        </div>

        <p className="hidden text-xs font-semibold uppercase tracking-wide text-zinc-500 sm:block">
          {card.brand}
        </p>
        <h2 className="mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900 group-hover:text-teal-800 sm:mt-1 sm:text-base sm:leading-normal">
          {title}
        </h2>

        <div className="mt-2 hidden sm:mt-3 sm:block">
          <SpecTags
            brand={card.brand}
            model={card.model}
            specs={specs}
            siteMarket={siteMarket}
            profileTags={card.profileTags}
          />
        </div>
        {card.profileTags[0] ? (
          <p className="mt-1.5 sm:hidden">
            <span className="inline-block max-w-full whitespace-nowrap rounded-md bg-teal-50 px-1.5 py-0.5 text-[10px] font-medium text-teal-900">
              {mobileProfileTagShort(card.profileTags[0])}
            </span>
          </p>
        ) : null}

        {shareableOffer ? (
          <div className="mt-2 rounded-lg bg-teal-50 px-2 py-1.5 ring-1 ring-teal-100 sm:mt-4 sm:px-3 sm:py-2">
            <div className="sm:hidden">
              <CatalogMobilePrice offer={shareableOffer} siteMarket={siteMarket === "jp" ? "jp" : "intl"} />
            </div>
            <div className="hidden sm:block">
              {shareableOffer.usesLandedPrice &&
              shareableOffer.landedMin != null &&
              shareableOffer.landedMax != null ? (
                <>
                  <p className="text-xs font-medium text-teal-900">
                    {copy.estTotal}{" "}
                    {formatPriceRange(
                      shareableOffer.landedMin,
                      shareableOffer.landedMax,
                      shareableOffer.currency,
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-teal-800/80">
                    {copy.item}{" "}
                    {formatPrice(
                      shareableOffer.effectivePrice,
                      shareableOffer.currency,
                    )}{" "}
                    · {shareableOffer.retailerName}
                  </p>
                </>
              ) : (
                <>
                  <p className="text-xs font-medium text-teal-900">
                    {copy.itemPrice}{" "}
                    {formatPrice(
                      shareableOffer.effectivePrice,
                      shareableOffer.currency,
                    )}
                  </p>
                  <p className="mt-0.5 text-xs text-teal-800/80">
                    {shareableOffer.retailerName}
                    {shareableOffer.couponCode ? copy.couponApplied : ""}
                    {!shareableOffer.shipsToDestination ? copy.shippingCheck : ""}
                  </p>
                </>
              )}
              <PriceFreshnessNote
                checkedAt={shareableOffer.priceCheckedAt}
                siteMarket={siteMarket}
                className="mt-1.5 text-teal-800/70"
              />
            </div>
          </div>
        ) : showJpSearchFallback ? (
          <p className="mt-4 text-xs text-zinc-500">
            国内価格は順次追加中です
          </p>
        ) : (
          <p className="mt-4 text-xs text-zinc-400">{copy.noPrice}</p>
        )}
      </Link>

      {shareableOffer ? (
        <AffiliateLink
          priceId={shareableOffer.priceId}
          gearSlug={card.slug}
          retailerName={shareableOffer.retailerName}
          pageType="catalog"
          label={buyCtaLabel(shareableOffer.retailerName, siteMarket === "jp")}
          className={`${TAP_FILLED} ${TAP} mt-2 w-full bg-teal-700 py-2 text-xs font-semibold text-white hover:bg-teal-800 active:bg-teal-900 sm:mt-3 sm:text-sm`}
        >
          {buyCtaLabel(shareableOffer.retailerName, siteMarket === "jp")}
          <ExternalLink className="h-3.5 w-3.5" />
        </AffiliateLink>
      ) : showJpSearchFallback ? (
        <JpMarketplaceSearchButtons
          gearSlug={card.slug}
          showAmazon={jpShowAmazonSearch}
          layout="stacked"
          className="mt-3 w-full"
        />
      ) : null}

      <CompareToggleButton
        slug={card.slug}
        brand={card.brand}
        model={card.model}
        siteMarket={siteMarket}
        variant="card"
        className="mt-2 hidden sm:flex"
      />
    </article>
  );
}
