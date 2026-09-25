import Image from "next/image";
import Link from "next/link";
import type { SiteMarket } from "@/lib/market/types";

interface SiteLogoProps {
  market: SiteMarket;
  className?: string;
}

export function SiteLogo({ market, className = "" }: SiteLogoProps) {
  const isJapan = market === "jp";

  return (
    <Link
      href="/"
      className={`inline-flex min-w-0 items-center gap-2.5 ${className}`}
      aria-label={isJapan ? "PBprice JP ホーム" : "PBprice home"}
    >
      <Image
        src="/brand/pbprice-mark.svg"
        alt=""
        width={32}
        height={32}
        priority
        className="h-8 w-8 shrink-0"
      />
      <span className="truncate text-sm font-semibold tracking-tight text-zinc-900">
        PBprice
        {isJapan ? (
          <span className="ml-1.5 rounded-md bg-emerald-700 px-1.5 py-0.5 text-[11px] font-bold uppercase tracking-wide text-white">
            JP
          </span>
        ) : null}
      </span>
    </Link>
  );
}
