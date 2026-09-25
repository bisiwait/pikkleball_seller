"use client";

import Link from "next/link";
import { useCompareOptional } from "@/components/compare/compare-provider";
import type { SiteMarket } from "@/lib/market/types";

interface CompareNavLinkProps {
  siteMarket: SiteMarket;
  className?: string;
}

export function CompareNavLink({ siteMarket, className = "" }: CompareNavLinkProps) {
  const compare = useCompareOptional();
  const count = compare?.count ?? 0;
  const label = siteMarket === "jp" ? "比較" : "Compare";

  return (
    <Link
      href="/pickleball/compare"
      className={`relative inline-flex items-center gap-1 text-sm transition-colors hover:text-zinc-900 ${className}`}
    >
      {label}
      {count > 0 ? (
        <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-600 px-1.5 text-[10px] font-bold text-white">
          {count}
        </span>
      ) : null}
    </Link>
  );
}
