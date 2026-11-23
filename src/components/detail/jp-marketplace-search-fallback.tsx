import { JpMarketplaceSearchButtons } from "@/components/detail/jp-marketplace-search-buttons";

interface JpMarketplaceSearchFallbackProps {
  gearSlug: string;
  showAmazon: boolean;
}

export function JpMarketplaceSearchFallback({
  gearSlug,
  showAmazon,
}: JpMarketplaceSearchFallbackProps) {
  return (
    <div className="rounded-xl border border-sky-200 bg-sky-50 px-4 py-4 text-sm text-sky-950">
      <p>
        この商品の日本価格は現在集計中です。各モールの検索結果から価格・在庫を確認できます。
      </p>
      <JpMarketplaceSearchButtons
        gearSlug={gearSlug}
        showAmazon={showAmazon}
        className="mt-4"
      />
    </div>
  );
}