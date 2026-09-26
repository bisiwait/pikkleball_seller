"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense } from "react";
import {
  getMarketPublicUrl,
} from "@/lib/market/config";
import type { SiteMarket } from "@/lib/market/types";

interface MarketSwitcherProps {
  currentMarket: SiteMarket;
  className?: string;
}

function MarketSwitcherLink({
  currentMarket,
  className = "",
}: MarketSwitcherProps) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const otherMarket: SiteMarket = currentMarket === "jp" ? "intl" : "jp";
  const query = searchParams.toString();
  const href = `${getMarketPublicUrl(otherMarket)}${pathname}${query ? `?${query}` : ""}`;

  return (
    <Link
      href={href}
      className={`inline-flex max-w-full items-center rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-white ${className}`}
    >
      {currentMarket === "jp" ? (
        <>
          <span className="sm:hidden">International</span>
          <span className="hidden sm:inline">International (US import compare)</span>
        </>
      ) : (
        "Japan edition"
      )}
    </Link>
  );
}

export function MarketSwitcher(props: MarketSwitcherProps) {
  return (
    <Suspense
      fallback={
        <span
          className={`inline-flex rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-400 ${props.className ?? ""}`}
        >
          …
        </span>
      }
    >
      <MarketSwitcherLink {...props} />
    </Suspense>
  );
}
