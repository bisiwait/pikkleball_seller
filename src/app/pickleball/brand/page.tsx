import type { Metadata } from "next";
import Link from "next/link";
import { JP_BRAND_PAGES } from "@/lib/seo/jp-brand-pages";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { notFound } from "next/navigation";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { getHubEditorial } from "@/lib/seo/jp-hub-editorial";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  if (market !== "jp") return {};
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const title = "ブランド別パドル価格 — ヨーラ・セルカーク・シックスゼロ";
  const description =
    "日本で検索されるピックルボールパドルをブランド別に一覧。ヨーラ、セルカーク、シックスゼロ、ダイアデムなど、楽天市場・Amazon.co.jpで価格があるモデルへ進めます。";
  return {
    title,
    description,
    alternates: { canonical: `${origin}/pickleball/brand` },
    openGraph: {
      title,
      description,
      url: `${origin}/pickleball/brand`,
      type: "website",
    },
  };
}

export default async function JpBrandIndexPage() {
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const hubEditorial = getHubEditorial("brand");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        ブランド別のパドル価格
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        ヨーラ、セルカーク、シックスゼロ、ダイアデムなど、日本から検索されやすいブランドごとに、楽天市場・Amazon.co.jpで今買えるパドルをまとめています。
      </p>
      <ul className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {JP_BRAND_PAGES.map((page) => (
          <li key={page.slug}>
            <Link
              href={`/pickleball/brand/${page.slug}`}
              className="flex flex-col gap-1 px-5 py-4 hover:bg-emerald-50"
            >
              <span className="text-lg font-semibold text-zinc-900">
                {page.ja}
                <span className="ml-2 text-sm font-medium text-zinc-500">
                  {page.brand}
                </span>
              </span>
              <span className="text-sm text-zinc-600">{page.models}</span>
            </Link>
          </li>
        ))}
      </ul>
      {hubEditorial ? <GuideEditorialSections content={hubEditorial} /> : null}
    </div>
  );
}
