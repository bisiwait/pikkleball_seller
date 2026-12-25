import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import type { CatalogCardDTO } from "@/lib/catalog/catalog-card";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { formatPrice } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";

interface BuyNowCarouselProps {
  cards: CatalogCardDTO[];
}

export function BuyNowCarousel({ cards }: BuyNowCarouselProps) {
  const priced = cards
    .filter((card) => card.offer != null && hasShareableJpPrice(card.offer))
    .slice(0, 12);

  if (priced.length === 0) return null;

  return (
    <section className="mb-5 lg:hidden" aria-labelledby="buy-now-carousel-heading">
      <div className="mb-2 flex items-end justify-between gap-2">
        <h2
          id="buy-now-carousel-heading"
          className="text-base font-semibold text-zinc-900"
        >
          今すぐ買える
        </h2>
        <Link
          href="/pickleball/deals"
          className="text-xs font-medium text-teal-700 hover:underline"
        >
          セール一覧
        </Link>
      </div>
      <ul className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-2 [scroll-snap-type:x_mandatory] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {priced.map((card) => {
          const offer = card.offer!;
          const title = japanFacingName(card.brand, card.model);
          const styleChip = card.profileTags[0];
          return (
            <li
              key={card.id}
              className="w-[min(72vw,280px)] shrink-0 snap-start rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
            >
              <Link href={`/pickleball/${card.slug}`} className="block">
                <GearImage
                  imageUrl={card.imageUrl}
                  alt={title}
                  brand={card.brand}
                  className="aspect-square w-full rounded-lg bg-zinc-50 object-contain p-2"
                />
                <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900">
                  {title}
                </p>
                {styleChip ? (
                  <p className="mt-1">
                    <span className="inline-block rounded-md bg-teal-50 px-2 py-0.5 text-[10px] font-medium text-teal-900">
                      {styleChip}
                    </span>
                  </p>
                ) : null}
                <p className="mt-2 text-lg font-bold text-zinc-900">
                  {formatPrice(offer.effectivePrice, offer.currency)}
                </p>
                <p className="text-[11px] text-zinc-500">{offer.retailerName}</p>
              </Link>
              <AffiliateLink
                priceId={offer.priceId}
                gearSlug={card.slug}
                retailerName={offer.retailerName}
                pageType="catalog"
                label={buyCtaLabel(offer.retailerName, true)}
                className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-800"
              >
                {buyCtaLabel(offer.retailerName, true)}
                <ExternalLink className="h-3.5 w-3.5" />
              </AffiliateLink>
            </li>
          );
        })}
      </ul>
    </section>
  );
}