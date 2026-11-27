import Link from "next/link";
import { JP_GUIDES } from "@/lib/seo/jp-guides";
import { JP_BUDGET_GUIDES } from "@/lib/seo/jp-budget-guides";

/** Server-rendered guide index links for brand / product pages. */
export function GuideHubLinks() {
  return (
    <nav
      className="mt-8 rounded-xl border border-zinc-200 bg-white p-5"
      aria-label="ガイド・予算別一覧"
    >
      <p className="text-sm font-semibold text-zinc-900">目的・予算から探す</p>
      <ul className="mt-3 flex flex-wrap gap-2 text-sm">
        <li>
          <Link
            href="/pickleball/guide"
            className="inline-flex rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 font-medium text-emerald-900 hover:bg-emerald-100"
          >
            ガイド一覧
          </Link>
        </li>
        {JP_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/${guide.slug}`}
              className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-medium text-zinc-800 hover:border-emerald-300 hover:bg-emerald-50"
            >
              {guide.h1}
            </Link>
          </li>
        ))}
        {JP_BUDGET_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/budget/${guide.slug}`}
              className="inline-flex rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1 font-medium text-zinc-800 hover:border-emerald-300 hover:bg-emerald-50"
            >
              {guide.h1}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}