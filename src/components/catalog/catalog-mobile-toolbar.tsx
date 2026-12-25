"use client";

import Link from "next/link";
import type { SiteMarket } from "@/lib/market/types";
import { TAP } from "@/lib/ui/touch-classes";

interface CatalogMobileToolbarProps {
  siteMarket: SiteMarket;
  activeFilterCount: number;
  onOpenFilters: () => void;
  onOpenSort: () => void;
}

export function CatalogMobileToolbar({
  siteMarket,
  activeFilterCount,
  onOpenFilters,
  onOpenSort,
}: CatalogMobileToolbarProps) {
  const isJapan = siteMarket === "jp";

  return (
    <div className="fixed inset-x-0 bottom-0 z-40 border-t border-teal-900/10 bg-white/95 px-3 py-2 shadow-lg backdrop-blur lg:hidden">
      <div className="mx-auto flex max-w-6xl gap-2">
        <button
          type="button"
          onClick={onOpenFilters}
          className={`${TAP} relative flex flex-1 items-center justify-center rounded-lg border border-zinc-200 bg-white py-2.5 text-sm font-semibold text-zinc-900`}
        >
          {isJapan ? "絞り込み" : "Filters"}
          {activeFilterCount > 0 ? (
            <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-amber-400 px-1 text-[10px] font-bold text-amber-950">
              {activeFilterCount}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={onOpenSort}
          className={`${TAP} flex flex-1 items-center justify-center rounded-lg border border-zinc-200 bg-white py-2.5 text-sm font-semibold text-zinc-900`}
        >
          {isJapan ? "並び替え" : "Sort"}
        </button>
        <Link
          href="/pickleball/compare"
          className={`${TAP} flex flex-1 items-center justify-center rounded-lg bg-teal-700 py-2.5 text-sm font-semibold text-white hover:bg-teal-800`}
        >
          {isJapan ? "比較" : "Compare"}
        </Link>
      </div>
    </div>
  );
}