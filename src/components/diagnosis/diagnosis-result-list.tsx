"use client";

import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import { retailerPriceCheckLabel } from "@/lib/catalog/buy-label";
import { formatPrice } from "@/lib/format";
import { trackDiagnosisResultClick } from "@/lib/analytics/events";
import type { DiagnosisCandidate } from "@/lib/diagnosis/types";
import { TAP, TAP_CARD } from "@/lib/ui/touch-classes";

const PRICE_DISCLAIMER =
  "価格は変動します。購入前に販売店で最新価格をご確認ください。";

interface DiagnosisResultListProps {
  picks: DiagnosisCandidate[];
}

export function DiagnosisResultList({ picks }: DiagnosisResultListProps) {
  return (
    <ul className="mt-4 space-y-3">
      {picks.map((paddle, index) => {
        const productHref = `/pickleball/${paddle.slug}`;
        const ctaLabel = retailerPriceCheckLabel(paddle.offer.retailerName);

        return (
          <li
            key={paddle.slug}
            className="rounded-xl border border-zinc-200 bg-white p-3 shadow-sm"
          >
            <div className="flex gap-3">
              <Link
                href={productHref}
                className={`${TAP_CARD} w-24 shrink-0 overflow-hidden rounded-lg bg-zinc-50`}
                aria-label={`${paddle.displayName}の商品ページ`}
                onClick={() =>
                  trackDiagnosisResultClick({
                    gearSlug: paddle.slug,
                    action: "product",
                    rank: index + 1,
                  })
                }
              >
                <GearImage
                  imageUrl={paddle.imageUrl}
                  alt={paddle.displayName}
                  brand={paddle.brand}
                  className="aspect-square object-contain p-1.5"
                  sizes="96px"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <p className="text-[10px] font-semibold uppercase text-teal-700">
                  おすすめ {index + 1}
                </p>
                <Link
                  href={productHref}
                  className="tap-feedback mt-0.5 line-clamp-2 text-sm font-semibold leading-snug text-zinc-900"
                  onClick={() =>
                    trackDiagnosisResultClick({
                      gearSlug: paddle.slug,
                      action: "product",
                      rank: index + 1,
                    })
                  }
                >
                  {paddle.displayName}
                </Link>
                <p className="mt-1 text-sm font-bold text-teal-900">
                  最安値{" "}
                  {formatPrice(
                    paddle.offer.effectivePrice,
                    paddle.offer.currency,
                  )}
                </p>
                <p className="truncate text-[11px] text-zinc-500">
                  {paddle.offer.retailerName}
                </p>
                <AffiliateLink
                  priceId={paddle.offer.priceId}
                  gearSlug={paddle.slug}
                  retailerName={paddle.offer.retailerName}
                  pageType="diagnosis"
                  label={ctaLabel}
                  className={`${TAP} mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2.5 text-sm font-semibold text-white hover:bg-teal-800 active:bg-teal-900`}
                  onAfterClick={() =>
                    trackDiagnosisResultClick({
                      gearSlug: paddle.slug,
                      action: "buy",
                      rank: index + 1,
                    })
                  }
                >
                  {ctaLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </AffiliateLink>
                <p className="mt-1.5 text-[10px] leading-relaxed text-zinc-500">
                  {PRICE_DISCLAIMER}
                </p>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}