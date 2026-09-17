import Link from "next/link";
import {
  getMarketPublicUrl,
  MARKET_LABELS,
  type SiteMarket,
} from "@/lib/market";

interface MarketSwitcherProps {
  currentMarket: SiteMarket;
  className?: string;
}

export function MarketSwitcher({
  currentMarket,
  className = "",
}: MarketSwitcherProps) {
  const otherMarket: SiteMarket = currentMarket === "jp" ? "intl" : "jp";
  const href = getMarketPublicUrl(otherMarket);

  return (
    <Link
      href={href}
      className={`rounded-lg border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-700 transition-colors hover:border-zinc-300 hover:bg-white ${className}`}
    >
      {currentMarket === "jp"
        ? "海外版（US輸入比較）"
        : `${MARKET_LABELS.jp}へ`}
    </Link>
  );
}
