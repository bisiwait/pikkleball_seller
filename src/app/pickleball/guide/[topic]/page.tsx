import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getPickleballCatalog } from "@/lib/data/gears";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { selectGuidePaddles } from "@/lib/seo/jp-guide-paddles";
import { findJpGuide, JP_GUIDES } from "@/lib/seo/jp-guides";

export const revalidate = 300;

interface GuidePageProps {
  params: Promise<{ topic: string }>;
}

export function generateStaticParams() {
  return JP_GUIDES.map((guide) => ({ topic: guide.slug }));
}

export async function generateMetadata({
  params,
}: GuidePageProps): Promise<Metadata> {
  const { topic } = await params;
  const guide = findJpGuide(topic);
  const market = await getSiteMarket();
  if (!guide || market !== "jp") return {};

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/guide/${guide.slug}`;
  return {
    title: guide.title,
    description: guide.description,
    alternates: { canonical: pageUrl },
    openGraph: {
      title: guide.title,
      description: guide.description,
      url: pageUrl,
      type: "website",
    },
  };
}

export default async function JpGuidePage({ params }: GuidePageProps) {
  const { topic } = await params;
  const guide = findJpGuide(topic);
  const market = await getSiteMarket();
  if (!guide || market !== "jp") notFound();

  const gears = await getPickleballCatalog();
  const paddles = selectGuidePaddles(guide.slug, gears);
  if (paddles.length < 4) notFound();

  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const pageUrl = `${origin}/pickleball/guide/${guide.slug}`;
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name: guide.h1,
    url: pageUrl,
    inLanguage: "ja-JP",
    description: guide.description,
    mainEntity: {
      "@type": "ItemList",
      itemListElement: paddles.map((paddle, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: paddle.jaName ?? `${paddle.brand} ${paddle.model}`,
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
        <Link href="/pickleball/guide" className="hover:underline">
          目的から探す
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        {guide.h1}
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">{guide.lead}</p>
      <p className="mt-2 text-sm text-zinc-500">
        掲載は{paddles.length}モデル。{guide.note}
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
                  {paddle.jaName ?? `${paddle.brand} ${paddle.model}`}
                </span>
                <span className="mt-1 block text-sm text-zinc-500">
                  {paddle.brand} · {paddle.retailerName}
                  {paddle.thickness != null ? ` · ${paddle.thickness}mm` : ""}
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
      <p className="mt-8 text-sm text-zinc-600">
        <Link href="/pickleball/brand" className="font-medium text-emerald-700 hover:underline">
          ブランド別の価格
        </Link>
        と
        <Link href="/pickleball/deals" className="font-medium text-emerald-700 hover:underline">
          セール中のパドル
        </Link>
        もあわせて見てください。
      </p>
    </div>
  );
}
