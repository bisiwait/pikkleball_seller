"use client";

import type { SiteMarket } from "@/lib/market/types";
import {
  DEFAULT_CATALOG_SORT,
  getCatalogSortOptions,
  type CatalogSortKey,
} from "@/lib/catalog/sort";
import { TAP } from "@/lib/ui/touch-classes";

interface CatalogSortBarProps {
  sort: CatalogSortKey;
  siteMarket: SiteMarket;
  onChange: (sort: CatalogSortKey) => void;
}

export function CatalogSortBar({
  sort,
  siteMarket,
  onChange,
}: CatalogSortBarProps) {
  const options = getCatalogSortOptions(siteMarket);
  const label = siteMarket === "jp" ? "並び替え" : "Sort by";

  return (
    <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
      <label className="flex items-center gap-2 text-sm text-zinc-600">
        <span className="font-medium text-zinc-700">{label}</span>
        <select
          value={sort}
          onChange={(event) =>
            onChange(event.target.value as CatalogSortKey)
          }
          className={`${TAP} min-h-11 rounded-lg border border-zinc-300 bg-white px-3 py-2.5 text-sm text-zinc-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-100`}
        >
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      {sort !== DEFAULT_CATALOG_SORT ? (
        <button
          type="button"
          onClick={() => onChange(DEFAULT_CATALOG_SORT)}
          className={`${TAP} rounded-md px-2 py-1.5 text-xs text-zinc-500 hover:bg-zinc-100 hover:text-zinc-900 active:bg-zinc-200`}
        >
          {siteMarket === "jp" ? "並び替えをリセット" : "Reset sort"}
        </button>
      ) : null}
    </div>
  );
}
