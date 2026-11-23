import Link from "next/link";
import { JP_BUDGET_GUIDES } from "@/lib/seo/jp-budget-guides";

export function GuideBudgetLinks() {
  return (
    <nav
      className="mt-10 rounded-xl border border-zinc-200 bg-zinc-50/80 p-5"
      aria-label="予算別のパドル一覧"
    >
      <p className="text-sm font-semibold text-zinc-900">予算別に探す</p>
      <ul className="mt-3 space-y-2 text-sm">
        {JP_BUDGET_GUIDES.map((guide) => (
          <li key={guide.slug}>
            <Link
              href={`/pickleball/guide/budget/${guide.slug}`}
              className="font-medium text-emerald-800 hover:underline"
            >
              {guide.h1}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}