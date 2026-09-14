import type { Metadata } from "next";
import Link from "next/link";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { ExternalLink } from "lucide-react";
import { GearImage } from "@/components/gear/gear-image";
import { SpecTags } from "@/components/catalog/spec-tags";
import { PriceComparisonTable } from "@/components/detail/price-comparison-table";
import { ShareOffer } from "@/components/detail/share-offer";
import { SpecTable } from "@/components/detail/spec-table";
import { getLowestOffer } from "@/lib/catalog/filters";
import { getGearBySlug } from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { buildPageUrl, buildShareText } from "@/lib/share/gear-share";

interface PaddleDetailPageProps {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({
  params,
}: PaddleDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  const gear = await getGearBySlug(slug);

  if (!gear) {
    return { title: "Not Found — GearCompare" };
  }

  const bestOffer = getLowestOffer(gear);
  const priceText = bestOffer
    ? formatPrice(bestOffer.effectivePrice, bestOffer.currency)
    : null;

  const description = priceText
    ? `${gear.brand} ${gear.model} — 最安値 ${priceText}。複数ショップの価格・クーポンを比較。`
    : `Compare prices for ${gear.brand} ${gear.model} across retailers.`;

  return {
    title: `${gear.brand} ${gear.model} — GearCompare`,
    description,
    openGraph: {
      title: `${gear.brand} ${gear.model}`,
      description,
      type: "website",
    },
    twitter: {
      card: "summary_large_image",
      title: `${gear.brand} ${gear.model}`,
      description,
    },
  };
}

export default async function PaddleDetailPage({ params }: PaddleDetailPageProps) {
  const { slug } = await params;
  const gear = await getGearBySlug(slug);

  if (!gear) {
    notFound();
  }

  const bestOffer = getLowestOffer(gear);
  const requestHeaders = await headers();
  const pageUrl = buildPageUrl(slug, requestHeaders.get("host"));
  const shareText =
    bestOffer != null
      ? buildShareText({
          brand: gear.brand,
          model: gear.model,
          effectivePrice: bestOffer.effectivePrice,
          currency: bestOffer.currency,
          couponCode: bestOffer.couponCode,
          pageUrl,
        })
      : null;

  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-8">
      <Link
        href="/pickleball"
        className="text-sm text-zinc-500 transition-colors hover:text-zinc-900"
      >
        ← カタログに戻る
      </Link>

      <div className="mt-6 grid gap-8 lg:grid-cols-2">
        <GearImage
          imageUrl={gear.image_url}
          alt={`${gear.brand} ${gear.model}`}
          brand={gear.brand}
          className="aspect-square rounded-2xl border border-zinc-200"
          sizes="(max-width: 1024px) 100vw, 50vw"
          priority
        />

        <div>
          <p className="text-sm font-semibold uppercase tracking-wide text-zinc-500">
            {gear.brand}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
            {gear.model}
          </h1>
          <div className="mt-4">
            <SpecTags specs={gear.specs} />
          </div>

          {bestOffer && (
            <div className="mt-6 rounded-xl bg-emerald-600 p-5 text-white">
              <p className="text-sm font-medium text-emerald-100">最安値</p>
              <p className="mt-1 text-3xl font-bold">
                {formatPrice(bestOffer.effectivePrice, bestOffer.currency)}
              </p>
              <p className="mt-1 text-sm text-emerald-100">
                {bestOffer.retailerName}
                {bestOffer.couponCode ? ` · クーポン ${bestOffer.couponCode}` : ""}
              </p>
              <Link
                href={`/api/redirect/${bestOffer.priceId}`}
                className="mt-4 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-emerald-700 transition-colors hover:bg-emerald-50"
              >
                ショップへ行く（最安値）
                <ExternalLink className="h-4 w-4" />
              </Link>
            </div>
          )}

          {shareText && (
            <ShareOffer shareText={shareText} pageUrl={pageUrl} />
          )}
        </div>
      </div>

      <div className="mt-10">
        <SpecTable specs={gear.specs} />
      </div>

      <div className="mt-10">
        <h2 className="mb-4 text-xl font-semibold text-zinc-900">
          価格比較
        </h2>
        <PriceComparisonTable
          prices={gear.gear_prices}
          bestPriceId={bestOffer?.priceId}
        />
      </div>
    </div>
  );
}
