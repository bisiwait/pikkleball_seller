import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getMarketPublicUrl } from "@/lib/market/config";
import { getSiteMarket } from "@/lib/market/server";
import { GuideBudgetLinks } from "@/components/guide/guide-budget-links";
import { GuideEditorialSections } from "@/components/guide/guide-editorial-sections";
import { getHubEditorial } from "@/lib/seo/jp-hub-editorial";
import { JP_GUIDES } from "@/lib/seo/jp-guides";
import { TAP_CARD } from "@/lib/ui/touch-classes";

export const revalidate = 300;

export async function generateMetadata(): Promise<Metadata> {
  const market = await getSiteMarket();
  if (market !== "jp") return {};
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");
  const title = "ピックルボールパドルの選び方 — おすすめ・初心者・安い";
  const description =
    "おすすめ、初心者向け、安いモデル、16mm、パワー、コントロール。国内ショップに価格があるピックルボールパドルを目的別に分けたページです。";
  return {
    title,
    description,
    alternates: { canonical: `${origin}/pickleball/guide` },
    openGraph: {
      title,
      description,
      url: `${origin}/pickleball/guide`,
      type: "website",
    },
  };
}

export default async function JpGuideIndexPage() {
  const market = await getSiteMarket();
  if (market !== "jp") notFound();

  const hubEditorial = getHubEditorial("guide");

  return (
    <div className="mx-auto w-full max-w-3xl px-4 py-8">
      <p className="text-sm font-medium text-emerald-700">
        <Link href="/pickleball" className="hover:underline">
          パドル一覧
        </Link>
      </p>
      <h1 className="mt-1 text-3xl font-semibold tracking-tight text-zinc-900">
        目的からパドルを探す
      </h1>
      <p className="mt-3 leading-relaxed text-zinc-600">
        日本でよく検索される切り口ごとに、楽天市場・Amazon.co.jpで今買えるモデルだけを分けています。
      </p>
      <Link
        href="/pickleball/diagnosis"
        className={`${TAP_CARD} mt-6 flex flex-col border border-teal-200 bg-gradient-to-br from-teal-50 to-white px-5 py-4 hover:border-teal-300 hover:shadow-sm`}
      >
        <span className="text-xs font-semibold uppercase tracking-wide text-teal-700">
          6問クイズ
        </span>
        <span className="mt-1 text-lg font-semibold text-zinc-900">
          パドル診断で3本提案
        </span>
        <span className="mt-1 text-sm text-zinc-600">
          レベル・プレー傾向・予算から、価格があるモデルを自動で厳選します。
        </span>
      </Link>
      <ul className="mt-8 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {JP_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/${guide.slug}`}
              className="block px-5 py-4 hover:bg-emerald-50"
            >
              <span className="block font-semibold text-zinc-900">{guide.h1}</span>
              <span className="mt-1 block text-sm text-zinc-500">{guide.description}</span>
            </Link>
          </li>
        ))}
      </ul>
      <GuideBudgetLinks />
      {hubEditorial ? <GuideEditorialSections content={hubEditorial} /> : null}
    </div>
  );
}
