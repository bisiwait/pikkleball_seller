import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { GearImage } from "@/components/gear/gear-image";
import { retailerPriceCheckLabel } from "@/lib/catalog/buy-label";
import type { GuidePaddle } from "@/lib/seo/jp-guide-paddles";

const PRICE_DISCLAIMER =
  "価格は変動します。購入前に販売店で最新価格をご確認ください。";

interface GuidePaddleListProps {
  paddles: GuidePaddle[];
}

export function GuidePaddleList({ paddles }: GuidePaddleListProps) {
  return (
    <ul className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
      {paddles.map((paddle) => {
        const productHref = `/pickleball/${paddle.slug}`;
        const ctaLabel = retailerPriceCheckLabel(paddle.retailerName);
        const title = paddle.jaName ?? `${paddle.brand} ${paddle.model}`;

        return (
          <li key={paddle.slug} className="px-5 py-4">
            <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
              <div className="flex min-w-0 gap-4">
                <Link
                  href={productHref}
                  className="block w-28 shrink-0 sm:w-32"
                  aria-hidden={false}
                >
                  <GearImage
                    imageUrl={paddle.imageUrl}
                    alt={title}
                    brand={paddle.brand}
                    className="aspect-[4/3] rounded-lg border border-zinc-100"
                    sizes="128px"
                  />
                </Link>
                <div className="min-w-0">
                  <Link
                    href={productHref}
                    className="font-semibold text-zinc-900 hover:text-emerald-800 hover:underline"
                  >
                    {title}
                  </Link>
                  <p className="mt-1 text-sm text-zinc-500">
                    {paddle.brand} · {paddle.retailerName}
                    {paddle.thickness != null ? ` · ${paddle.thickness}mm` : ""}
                  </p>
                  <Link
                    href={productHref}
                    className="mt-2 inline-block text-xs font-medium text-emerald-700 hover:underline"
                  >
                    商品ページでスペック・価格を見る
                  </Link>
                </div>
              </div>
              <div className="shrink-0 sm:max-w-xs sm:text-right">
                <p className="text-base font-semibold text-emerald-700">
                  最安値 {paddle.priceLabel}〜
                </p>
                <p className="mt-1 text-xs leading-relaxed text-zinc-500">
                  {PRICE_DISCLAIMER}
                </p>
                <AffiliateLink
                  priceId={paddle.priceId}
                  gearSlug={paddle.slug}
                  retailerName={paddle.retailerName}
                  pageType="guide"
                  label={ctaLabel}
                  className="mt-3 inline-flex items-center gap-1.5 rounded-lg border border-emerald-600 bg-white px-3 py-2 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
                >
                  {ctaLabel}
                  <ExternalLink className="h-3.5 w-3.5" aria-hidden />
                </AffiliateLink>
              </div>
            </div>
          </li>
        );
      })}
    </ul>
  );
}