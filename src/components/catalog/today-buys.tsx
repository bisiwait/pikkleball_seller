import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { buyCtaLabel } from "@/lib/catalog/buy-label";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import { formatPrice } from "@/lib/format";
import type { DealPick } from "@/lib/share/deal-picks";
import Link from "next/link";
import { PriceFreshnessNote } from "@/components/shared/price-freshness-note";

export function TodayBuys({ picks }: { picks: DealPick[] }) {
  const shown = picks.slice(0, 4);
  if (shown.length === 0) return null;

  return (
    <section className="mb-8" aria-labelledby="today-buys-heading">
      <div className="mb-3 flex items-end justify-between gap-3">
        <h2 id="today-buys-heading" className="text-lg font-semibold text-zinc-900">
          今すぐ買える
        </h2>
        <Link
          href="/pickleball/deals"
          className="text-sm font-medium text-emerald-700 hover:text-emerald-800"
        >
          セール一覧
        </Link>
      </div>
      <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {shown.map((deal) => (
          <li
            key={deal.gear.id}
            className="flex flex-col rounded-xl border border-zinc-200 bg-white p-4"
          >
            <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
              {deal.gear.brand}
            </p>
            <p className="mt-1 line-clamp-2 text-sm font-semibold text-zinc-900">
              {japanFacingName(deal.gear.brand, deal.gear.model)}
            </p>
            <p className="mt-3 text-xl font-bold text-zinc-900">
              {formatPrice(deal.offer.effectivePrice, deal.offer.currency)}
            </p>
            <p className="mt-0.5 text-xs text-zinc-500">{deal.offer.retailerName}</p>
            <PriceFreshnessNote
              checkedAt={deal.offer.priceCheckedAt}
              siteMarket="jp"
              className="mt-1"
            />
            <AffiliateLink
              priceId={deal.offer.priceId}
              gearSlug={deal.gear.slug}
              retailerName={deal.offer.retailerName}
              pageType="catalog"
              label={buyCtaLabel(deal.offer.retailerName, true)}
              className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              {buyCtaLabel(deal.offer.retailerName, true)}
              <ExternalLink className="h-3.5 w-3.5" />
            </AffiliateLink>
          </li>
        ))}
      </ul>
    </section>
  );
}
