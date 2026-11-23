import Link from "next/link";

interface JpMarketplaceSearchButtonsProps {
  gearSlug: string;
  showAmazon: boolean;
  /** Inline row for cards; stacked for narrow layouts. */
  layout?: "inline" | "stacked";
  className?: string;
}

const OUTBOUND_REL = "noopener noreferrer nofollow sponsored";

const BTN_CLASS =
  "inline-flex items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700";

export function JpMarketplaceSearchButtons({
  gearSlug,
  showAmazon,
  layout = "inline",
  className = "",
}: JpMarketplaceSearchButtonsProps) {
  const rakutenHref = `/api/redirect/jp-search?marketplace=rakuten&slug=${encodeURIComponent(gearSlug)}`;
  const amazonHref = `/api/redirect/jp-search?marketplace=amazon&slug=${encodeURIComponent(gearSlug)}`;

  return (
    <div
      className={`flex gap-2 ${
        layout === "stacked" ? "flex-col" : "flex-col sm:flex-row sm:flex-wrap"
      } ${className}`}
    >
      <Link
        href={rakutenHref}
        target="_blank"
        rel={OUTBOUND_REL}
        className={`${BTN_CLASS} w-full sm:w-auto`}
      >
        楽天市場で探す
        <span className="text-[10px] opacity-80" aria-hidden>
          ↗
        </span>
      </Link>
      {showAmazon ? (
        <Link
          href={amazonHref}
          target="_blank"
          rel={OUTBOUND_REL}
          className={`${BTN_CLASS} w-full sm:w-auto`}
        >
          Amazonで探す
          <span className="text-[10px] opacity-80" aria-hidden>
            ↗
          </span>
        </Link>
      ) : null}
    </div>
  );
}