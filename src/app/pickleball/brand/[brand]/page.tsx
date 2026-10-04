import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { isSecondaryListing } from "@/lib/catalog/demand-brands";
import { hasShareableJpPrice } from "@/lib/catalog/deals";
import { getMarketLowestOffer } from "@/lib/catalog/market-offer";
import { getPickleballCatalog } from "@/lib/data/gears";
import { formatPrice } from "@/lib/format";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import {
  brandNameMatches,
  findJpBrandPage,
  JP_BRAND_PAGES,
} from "@/lib/seo/jp-brand-pages";
import { japaneseSearchName } from "@/lib/seo/jp-search-name";

export const revalidate = 300;

interface BrandPageProps {
  params: Promise<{ brand: string }>;
}

export function generateStaticParams() {
  return JP_BRAND_PAGES.map((page) => ({ brand: page.slug }));
}

export async function generateMetadata({
  params,
}: BrandPageProps): Promise<Metadata> {
  const { brand: slug } = await params;
  const page = findJpBrandPage(slug);
  const market = await getSiteMarket();
  if (!page || market !== "jp") return {};

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/brand/${page.slug}`;
  const title = `${page.ja}（${page.brand}）パドルの楽天・Amazon価格`;
  const description = `${page.ja}のピックルボールパドルで、楽天市場・Amazon.co.jpに価格があるモデルです。${page.models}。`;

  return {
    title,
    description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title,
      description,
      url: pageUrl,
      type: "website",
    },
  };
}

export default async function JpBrandPage({ params }: BrandPageProps) {
  const { brand: slug } = await params;
  const page = findJpBrandPage(slug);
  const market = await getSiteMarket();
  if (!page || market !== "jp") notFound();

  const gears = await getPickleballCatalog();
  const paddles = gears
    .filter((gear) => brandNameMatches(gear.brand, page.brand))
    .map((gear) => {
      const offer = getMarketLowestOffer(gear, "JP", "jp");
      if (!hasShareableJpPrice(offer) || !offer) return null;
      return {
        slug: gear.slug,
        model: gear.model,
        jaName: japaneseSearchName(gear.brand, gear.model),
        priceLabel: formatPrice(offer.effectivePrice, offer.currency),
        retailerName: offer.retailerName,
        secondary: isSecondaryListing(gear.model),
      };
    })
    .filter((paddle) => paddle != null)
    .sort((a, b) => {
      if (a.secondary !== b.secondary) return a.secondary ? 1 : -1;
      return a.model.localeCompare(b.model, "en");
    });

  if (paddles.length === 0) notFound();

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/brand/${page.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: `${page.ja}（${page.brand}）パドルの価格`,
    url: pageUrl,
    inLanguage: "ja-JP",
    mainEntity: {
      "@type": "ItemList",
      itemListElement: paddles.map((paddle, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: paddle.jaName ?? `${page.brand} ${paddle.model}`,
        url: `${origin}/pickleball/${paddle.slug}`,
      })),
    },
  };

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball/brand" className="hover:underline">
          ブランド別
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        {page.ja}（{page.brand}）のパドル価格
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        楽天市場・Amazon.co.jpで今買える{page.ja}のピックルボールパドルです。
        {page.models}など、価格が付いているモデルから各ページの購入ボタンで店舗へ進めます。
      </p>
      <p className="mt-2 text-sm text-zinc-500">
        掲載は{paddles.length}モデル。金額と在庫は店舗側で変わります。
      </p>
      <ul className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {paddles.map((paddle) => (
          <li key={paddle.slug}>
            <Link
              href={`/pickleball/${paddle.slug}`}
              className="flex items-start justify-between gap-4 px-5 py-4 hover:bg-emerald-50"
            >
              <span>
                <span className="block font-semibold text-zinc-900">
                  {paddle.jaName ?? paddle.model}
                </span>
                <span className="mt-1 block text-sm text-zinc-500">
                  {paddle.model} · {paddle.retailerName}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-semibold text-emerald-700">
                  {paddle.priceLabel}
                </span>
                <span className="mt-1 block text-xs font-medium text-emerald-700">
                  価格を見る
                </span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
