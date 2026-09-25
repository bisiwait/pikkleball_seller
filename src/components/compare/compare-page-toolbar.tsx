"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { X } from "lucide-react";
import { useCompare } from "@/components/compare/compare-provider";
import {
  buildCompareUrl,
  readCompareItems,
  writeCompareItems,
  type CompareItem,
} from "@/lib/compare/compare-store";
import type { SiteMarket } from "@/lib/market/types";

const COPY = {
  jp: {
    title: "比較中のパドル",
    addMore: "パドルを追加",
    compareNow: "この組み合わせで比較",
    remove: "比較から外す",
    clearAll: "すべてクリア",
  },
  intl: {
    title: "Selected paddles",
    addMore: "Add paddles",
    compareNow: "Compare selection",
    remove: "Remove from compare",
    clearAll: "Clear all",
  },
} as const;

interface ComparePageToolbarProps {
  paddles: CompareItem[];
  siteMarket: SiteMarket;
}

export function ComparePageToolbar({
  paddles,
  siteMarket,
}: ComparePageToolbarProps) {
  const router = useRouter();
  const { items, removeItem, clearAll } = useCompare();
  const copy = COPY[siteMarket];

  useEffect(() => {
    if (paddles.length === 0) return;

    const current = readCompareItems();
    const bySlug = new Map(current.map((item) => [item.slug, item]));

    for (const paddle of paddles) {
      bySlug.set(paddle.slug, paddle);
    }

    writeCompareItems([...bySlug.values()].slice(0, 3));
  }, [paddles]);

  const visibleItems =
    items.length > 0
      ? items
      : paddles.length > 0
        ? paddles
        : [];

  function handleRemove(slug: string) {
    const next = visibleItems.filter((item) => item.slug !== slug);
    removeItem(slug);
    router.push(
      next.length >= 2
        ? buildCompareUrl(next.map((item) => item.slug))
        : "/pickleball/compare",
    );
  }

  function handleClearAll() {
    clearAll();
    router.push("/pickleball/compare");
  }

  if (visibleItems.length === 0) return null;

  return (
    <div className="mt-6 rounded-xl border border-zinc-200 bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm font-semibold text-zinc-900">{copy.title}</p>
        <div className="flex items-center gap-2">
          <Link
            href="/pickleball"
            className="text-sm font-medium text-emerald-700 hover:text-emerald-800"
          >
            {copy.addMore}
          </Link>
          <button
            type="button"
            onClick={handleClearAll}
            className="text-sm text-zinc-500 hover:text-zinc-900"
          >
            {copy.clearAll}
          </button>
        </div>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {visibleItems.map((item) => (
          <span
            key={item.slug}
            className="inline-flex items-center gap-1 rounded-full bg-zinc-100 py-1 pl-3 pr-1 text-xs font-medium text-zinc-800"
          >
            <Link
              href={`/pickleball/${item.slug}`}
              className="hover:text-emerald-700"
            >
              {item.brand} {item.model}
            </Link>
            <button
              type="button"
              aria-label={copy.remove}
              onClick={() => handleRemove(item.slug)}
              className="rounded-full p-1 text-zinc-500 hover:bg-zinc-200 hover:text-zinc-900"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </span>
        ))}
      </div>

      {visibleItems.length >= 2 ? (
        <Link
          href={buildCompareUrl(visibleItems.map((item) => item.slug))}
          className="mt-4 inline-flex rounded-lg bg-zinc-900 px-4 py-2 text-sm font-medium text-white hover:bg-zinc-700"
        >
          {copy.compareNow}
        </Link>
      ) : null}
    </div>
  );
}
