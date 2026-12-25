"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, useEffect, useState, useTransition } from "react";
import { GearImage } from "@/components/gear/gear-image";
import {
  buildFilterSearchParams,
  parseCatalogFilters,
  type CatalogFilters,
} from "@/lib/catalog/filters";
import { DEFAULT_CATALOG_SORT, parseCatalogSort } from "@/lib/catalog/sort";
import { TAP_CHIP } from "@/lib/ui/touch-classes";

const GUIDE_CHIPS = [
  { href: "/pickleball/guide/beginner", label: "初心者" },
  { href: "/pickleball/guide/budget/under-15000", label: "1.5万円以下" },
  { href: "/pickleball/guide/power", label: "パワー" },
  { href: "/pickleball/guide/control", label: "コントロール" },
  { href: "/pickleball/guide/16mm", label: "16mm" },
] as const;

interface CatalogMobileHeroProps {
  heroImageUrl: string | null;
  heroImageAlt: string;
  heroBrand?: string;
}

export function CatalogMobileHero({
  heroImageUrl,
  heroImageAlt,
  heroBrand,
}: CatalogMobileHeroProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [isPending, startTransition] = useTransition();
  const [query, setQuery] = useState("");

  useEffect(() => {
    const params = Object.fromEntries(searchParams.entries());
    const filters = parseCatalogFilters(params);
    setQuery(filters.query);
  }, [searchParams]);

  function submitSearch(event: FormEvent) {
    event.preventDefault();
    const params = Object.fromEntries(searchParams.entries());
    const filters = parseCatalogFilters(params);
    const sort = parseCatalogSort(params.sort);
    const next: CatalogFilters = { ...filters, query: query.trim() };
    const built = buildFilterSearchParams(next);
    if (sort !== DEFAULT_CATALOG_SORT) {
      built.set("sort", sort);
    }
    if (params.view === "all") {
      built.set("view", "all");
    }
    const qs = built.toString();
    startTransition(() => {
      router.replace(qs ? `/pickleball?${qs}` : "/pickleball", { scroll: false });
    });
  }

  return (
    <header className="mb-3 lg:hidden">
      <p className="text-[11px] font-semibold uppercase tracking-wide text-teal-700">
        ピックルボール
      </p>
      <h1 className="mt-0.5 text-lg font-semibold tracking-tight text-zinc-900">
        パドルの最安値
      </h1>
      <p className="mt-0.5 text-xs text-zinc-600">
        楽天・Amazonの価格を比較して購入
      </p>

      {heroImageUrl ? (
        <div className="relative mt-2 overflow-hidden rounded-lg border border-teal-100/80 bg-gradient-to-br from-teal-50/90 to-white px-1 py-0.5">
          <div className="pointer-events-none absolute -right-4 -top-4 h-12 w-12 rounded-full bg-amber-300/35 blur-lg" />
          <GearImage
            imageUrl={heroImageUrl}
            alt={heroImageAlt}
            brand={heroBrand ?? ""}
            className="mx-auto aspect-[6/5] w-full max-h-[min(48vw,210px)] rounded-md bg-white/80 object-contain object-center"
          />
        </div>
      ) : null}

      <form onSubmit={submitSearch} className="mt-2 flex gap-2">
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="ブランド・モデル名"
          className="min-h-11 flex-1 rounded-lg border border-zinc-300 bg-white px-3 py-2 text-sm text-zinc-900 placeholder:text-zinc-400 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-100"
          aria-label="パドルを検索"
        />
        <button
          type="submit"
          disabled={isPending}
          className="tap-feedback shrink-0 rounded-lg bg-teal-700 px-4 py-2 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-60"
        >
          検索
        </button>
      </form>

      <div className="-mx-4 mt-2 flex gap-2 overflow-x-auto px-4 pb-0.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {GUIDE_CHIPS.map((chip) => (
          <Link
            key={chip.href}
            href={chip.href}
            className={`${TAP_CHIP} shrink-0 border border-teal-200/80 bg-teal-50/90 text-teal-900 hover:bg-teal-100`}
          >
            {chip.label}
          </Link>
        ))}
        <Link
          href="/pickleball/deals"
          className={`${TAP_CHIP} shrink-0 border border-amber-200 bg-amber-50 text-amber-950 hover:bg-amber-100`}
        >
          セール
        </Link>
        <Link
          href="/pickleball/compare"
          className={`${TAP_CHIP} shrink-0 border border-zinc-200 bg-white text-zinc-800 hover:bg-zinc-50`}
        >
          比較
        </Link>
      </div>
    </header>
  );
}