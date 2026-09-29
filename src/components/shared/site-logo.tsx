import Image from "next/image";
import Link from "next/link";
import type { SiteMarket } from "@/lib/market/types";

interface SiteLogoProps {
  market: SiteMarket;
  className?: string;
}

const LOGO = {
  src: "/brand/pbprice-logo-header.png",
  width: 188,
  height: 72,
} as const;

export function SiteLogo({ market, className = "" }: SiteLogoProps) {
  const isJapan = market === "jp";

  return (
    <Link
      href={isJapan ? "/pickleball" : "/"}
      className={`inline-flex min-w-0 items-center gap-2 ${className}`}
      aria-label={isJapan ? "PBprice JP ホーム" : "PBprice home"}
    >
      <Image
        src={LOGO.src}
        alt={isJapan ? "PBprice JP" : "PBprice"}
        width={LOGO.width}
        height={LOGO.height}
        priority
        className="h-9 w-auto max-w-[min(100%,10.5rem)] sm:max-w-none"
      />
      {isJapan ? (
        <span className="rounded-md border border-emerald-200/90 bg-emerald-50/80 px-1.5 py-0.5 text-[9px] font-semibold uppercase leading-none tracking-[0.18em] text-emerald-800">
          JP
        </span>
      ) : null}
    </Link>
  );
}
