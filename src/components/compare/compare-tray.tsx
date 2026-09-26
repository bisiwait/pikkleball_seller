"use client";

import Link from "next/link";
import { GitCompareArrows, X } from "lucide-react";
import { useCompare } from "@/components/compare/compare-provider";
import type { SiteMarket } from "@/lib/market/types";

const COPY = {
  jp: {
    title: "比較リスト",
    compare: "比較する",
    clear: "クリア",
    needMore: "あと1本追加で比較できます",
    slot: "スロット",
    removeFromCompare: (model: string) => `${model} を比較から外す`,
  },
  intl: {
    title: "Compare list",
    compare: "Compare",
    clear: "Clear",
    needMore: "Add 1 more paddle to compare",
    slot: "slot",
    removeFromCompare: (model: string) => `Remove ${model} from compare`,
  },
} as const;

interface CompareTrayProps {
  siteMarket?: SiteMarket;
}

export function CompareTray({ siteMarket = "intl" }: CompareTrayProps) {
  const { items, count, maxItems, removeItem, clearAll, goToCompare } =
    useCompare();
  const copy = COPY[siteMarket];

  if (count === 0) return null;

  const canCompare = count >= 2;

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-zinc-200 bg-white/95 px-4 py-3 shadow-[0_-8px_30px_rgba(0,0,0,0.08)] backdrop-blur supports-[backdrop-filter]:bg-white/90">
      <div className="mx-auto flex max-w-6xl flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-zinc-500">
            {copy.title} ({count}/{maxItems})
          </p>
          <div className="mt-2 flex flex-wrap gap-2">
            {items.map((item) => (
              <span
                key={item.slug}
                className="inline-flex max-w-full items-center gap-1 rounded-full bg-zinc-100 py-1 pl-3 pr-1 text-xs font-medium text-zinc-800"
              >
                <span className="truncate">
                  {item.brand} {item.model}
                </span>
                <button
                  type="button"
                  aria-label={copy.removeFromCompare(item.model)}
                  onClick={() => removeItem(item.slug)}
                  className="rounded-full p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </span>
            ))}
            {Array.from({ length: maxItems - count }).map((_, index) => (
              <span
                key={`empty-${index}`}
                className="rounded-full border border-dashed border-zinc-300 px-3 py-1 text-xs text-zinc-400"
              >
                {copy.slot}
              </span>
            ))}
          </div>
          {!canCompare ? (
            <p className="mt-2 text-xs text-zinc-500">{copy.needMore}</p>
          ) : null}
        </div>

        <div className="flex shrink-0 items-center gap-2">
          <button
            type="button"
            onClick={clearAll}
            className="rounded-lg px-3 py-2 text-sm font-medium text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900"
          >
            {copy.clear}
          </button>
          {canCompare ? (
            <button
              type="button"
              onClick={goToCompare}
              className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-4 py-2 text-sm font-semibold text-white hover:bg-emerald-700"
            >
              <GitCompareArrows className="h-4 w-4" />
              {copy.compare}
            </button>
          ) : (
            <Link
              href="/pickleball"
              className="inline-flex items-center gap-1.5 rounded-lg bg-zinc-900 px-4 py-2 text-sm font-semibold text-white hover:bg-zinc-700"
            >
              {siteMarket === "jp" ? "パドルを追加" : "Add paddles"}
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}
