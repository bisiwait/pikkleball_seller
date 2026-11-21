import Link from "next/link";
import { ExternalLink } from "lucide-react";

interface JpMarketplaceSearchFallbackProps {
  gearSlug: string;
  showAmazon: boolean;
}

const OUTBOUND_REL = "noopener noreferrer nofollow sponsored";

export function JpMarketplaceSearchFallback({
  gearSlug,
  showAmazon,
}: JpMarketplaceSearchFallbackProps) {
  const rakutenHref = `/api/redirect/jp-search?marketplace=rakuten&slug=${encodeURIComponent(gearSlug)}`;
  const amazonHref = `/api/redirect/jp-search?marketplace=amazon&slug=${encodeURIComponent(gearSlug)}`;

  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-4 text-sm text-sky-950">
      <p>
        この商品の日本価格は現在集計中です。各モールの検索結果から価格・在庫を確認できます。
      </p>
      <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
        <Link
          href={rakutenHref}
          target="_blank"
          rel={OUTBOUND_REL}
          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 sm:w-auto"
        >
          楽天市場で探す
          <ExternalLink className="h-3.5 w-3.5" />
        </Link>
        {showAmazon ? (
          <Link
            href={amazonHref}
            target="_blank"
            rel={OUTBOUND_REL}
            className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 sm:w-auto"
          >
            Amazonで探す
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        ) : null}
      </div>
    </div>
  );
}