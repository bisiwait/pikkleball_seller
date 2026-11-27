import Link from "next/link";
import { getMarketPublicUrl } from "@/lib/market/config";
import { JP_BUDGET_GUIDES } from "@/lib/seo/jp-budget-guides";
import { JP_BRAND_PAGES } from "@/lib/seo/jp-brand-pages";
import { JP_GUIDES } from "@/lib/seo/jp-guides";

export function CatalogDiscoverySection() {
  const origin = getMarketPublicUrl("jp").replace(/\/$/, "");

  return (
    <section
      className="mb-8 rounded-xl border border-zinc-200 bg-white px-5 py-5 text-sm text-zinc-700"
      aria-labelledby="catalog-discovery-heading"
    >
      <h2
        id="catalog-discovery-heading"
        className="text-base font-semibold text-zinc-900"
      >
        国内ショップのパドル価格を比較
      </h2>
      <p className="mt-2 leading-relaxed">
        Amazon.co.jp・楽天市場の価格を横並びで確認できます。プレースタイル・厚み・形状で絞り込み、
        <Link href="/pickleball/compare" className="font-medium text-emerald-700 hover:underline">
          2本比較
        </Link>
        や
        <Link href="/pickleball/deals" className="font-medium text-emerald-700 hover:underline">
          セール一覧
        </Link>
        もご利用ください。価格があるモデルは
        <Link href="/pickleball/list" className="font-medium text-emerald-700 hover:underline">
          全モデル一覧
        </Link>
        にまとまっています。
      </p>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
        ガイド・予算
      </p>
      <p className="mt-2">
        <Link
          href="/pickleball/guide"
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          選び方ガイド一覧
        </Link>
        {" · "}
        <Link
          href="/pickleball/brand"
          className="text-xs font-medium text-emerald-700 hover:underline"
        >
          ブランド別一覧
        </Link>
      </p>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
        目的から探す
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {JP_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/${guide.slug}`}
              className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-medium text-emerald-900 transition-colors hover:border-emerald-300 hover:bg-emerald-100"
            >
              {guide.h1}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
        予算別
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {JP_BUDGET_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/budget/${guide.slug}`}
              className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50"
            >
              {guide.h1}
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-zinc-500">
        人気ブランド
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {JP_BRAND_PAGES.map((page) => (
          <li key={page.slug}>
            <Link
              href={`/pickleball/brand/${page.slug}`}
              className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 text-xs font-medium text-zinc-800 transition-colors hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-900"
            >
              {page.ja}（{page.brand}）
            </Link>
          </li>
        ))}
      </ul>
      <p className="mt-4 text-xs text-zinc-500">
        更新情報:{" "}
        <a
          href={`${origin}/feed/deals.xml`}
          className="text-emerald-700 hover:underline"
        >
          RSS（deals.xml）
        </a>
      </p>
    </section>
  );
}
