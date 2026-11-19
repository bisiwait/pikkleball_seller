import Link from "next/link";
import { SharePanel } from "@/components/shared/share-panel";
import { formatPrice } from "@/lib/format";
import { japanFacingName } from "@/lib/seo/jp-search-name";
import {
  buildCompareHref,
  JP_COMPARE_PRESETS,
} from "@/lib/seo/jp-compare-presets";
import { buildAutoPostContent } from "@/lib/share/social-templates";
import type { DealPick } from "@/lib/share/deal-picks";

interface WeeklySharePicksProps {
  picks: DealPick[];
  validCompareSlugs: Set<string>;
  weekLabel: string;
}

export function WeeklySharePicks({
  picks,
  validCompareSlugs,
  weekLabel,
}: WeeklySharePicksProps) {
  if (picks.length === 0) return null;

  const comparePreset = JP_COMPARE_PRESETS.find((preset) =>
    preset.slugs.every((slug) => validCompareSlugs.has(slug)),
  );

  return (
    <section
      className="mt-6 rounded-xl border border-amber-200 bg-amber-50/80 px-5 py-5"
      aria-labelledby="weekly-share-heading"
    >
      <h2
        id="weekly-share-heading"
        className="text-base font-semibold text-zinc-900"
      >
        今週シェアする3本（無料集客）
      </h2>
      <p className="mt-1 text-sm text-zinc-600">
        {weekLabel} — ブランドが被らないよう自動で入れ替わります。週2〜3回、X または
        LINE で1本ずつ出すとクリックの「尖り」が出やすいです。
      </p>
      <ol className="mt-4 space-y-4">
        {picks.map((pick, index) => {
          const displayName = japanFacingName(pick.gear.brand, pick.gear.model);
          const shareContent = buildAutoPostContent({
            brand: pick.gear.brand,
            model: pick.gear.model,
            effectivePrice: pick.offer.effectivePrice,
            currency: pick.offer.currency,
            couponCode: pick.offer.couponCode,
            discountPercent: pick.discountPercent,
            pageUrl: pick.pageUrl,
            market: "jp",
            displayName,
            retailerName: pick.offer.retailerName,
          });

          return (
            <li
              key={pick.gear.slug}
              className="rounded-lg border border-amber-100 bg-white p-4"
            >
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <p className="text-sm font-semibold text-zinc-900">
                  {index + 1}. {displayName}
                </p>
                <p className="text-sm text-zinc-600">
                  {formatPrice(pick.offer.effectivePrice, pick.offer.currency)} ·{" "}
                  {pick.offer.retailerName}
                </p>
              </div>
              <SharePanel
                content={shareContent}
                siteMarket="jp"
                pageType="catalog"
                variant="compact"
              />
              <Link
                href={`/pickleball/${pick.gear.slug}`}
                className="mt-2 inline-block text-xs font-medium text-emerald-700 hover:underline"
              >
                商品ページを確認 →
              </Link>
            </li>
          );
        })}
      </ol>
      {comparePreset ? (
        <p className="mt-4 text-sm text-zinc-600">
          今週のおまけ:
          <Link
            href={buildCompareHref(comparePreset.slugs)}
            className="ml-1 font-medium text-emerald-700 hover:underline"
          >
            {comparePreset.label}を比較ページでシェア
          </Link>
        </p>
      ) : null}
    </section>
  );
}