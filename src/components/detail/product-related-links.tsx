import Link from "next/link";
import type { RelatedPaddleLink } from "@/lib/catalog/related-paddles";
import type { SiteMarket } from "@/lib/market/types";

interface ProductRelatedLinksProps {
  brandName: string;
  sameBrand: RelatedPaddleLink[];
  similarPrice: RelatedPaddleLink[];
  siteMarket?: SiteMarket;
}

export function ProductRelatedLinks({
  brandName,
  sameBrand,
  similarPrice,
  siteMarket = "jp",
}: ProductRelatedLinksProps) {
  const isJapan = siteMarket === "jp";
  const totalLinks = sameBrand.length + similarPrice.length;
  if (totalLinks === 0) return null;

  return (
    <div className="mt-10 space-y-8">
      {sameBrand.length > 0 ? (
        <RelatedBlock
          title={
            isJapan
              ? `${brandName}の他のモデル`
              : `More from ${brandName}`
          }
          subtitle={
            isJapan
              ? "同じブランドで国内価格があるパドル"
              : "Other paddles from this brand with list prices"
          }
          links={sameBrand}
        />
      ) : null}

      {similarPrice.length > 0 ? (
        <RelatedBlock
          title={isJapan ? "近い価格帯のモデル" : "Similar price range"}
          subtitle={
            isJapan
              ? "表示中の最安値の前後20%（最低3,000円）以内"
              : "Within ~20% of this page's best price"
          }
          links={similarPrice}
        />
      ) : null}
    </div>
  );
}

function RelatedBlock({
  title,
  subtitle,
  links,
}: {
  title: string;
  subtitle: string;
  links: RelatedPaddleLink[];
}) {
  return (
    <section>
      <h2 className="text-xl font-semibold text-zinc-900">{title}</h2>
      <p className="mt-1 text-sm text-zinc-500">{subtitle}</p>
      <ul className="mt-4 divide-y divide-zinc-200 rounded-xl border border-zinc-200 bg-white">
        {links.map((link) => (
          <li key={link.slug}>
            <Link
              href={`/pickleball/${link.slug}`}
              className="flex items-center justify-between gap-4 px-4 py-3 hover:bg-emerald-50"
            >
              <span>
                <span className="block text-sm font-semibold text-zinc-900">
                  {link.displayName}
                </span>
                <span className="mt-0.5 block text-xs text-zinc-500">
                  {link.brand} · {link.model}
                </span>
              </span>
              {link.priceLabel ? (
                <span className="shrink-0 text-sm font-semibold text-emerald-700">
                  {link.priceLabel}
                </span>
              ) : null}
            </Link>
          </li>
        ))}
      </ul>
    </section>
  );
}