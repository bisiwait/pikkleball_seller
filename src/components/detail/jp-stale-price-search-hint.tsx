import { JpMarketplaceSearchButtons } from "@/components/detail/jp-marketplace-search-buttons";

interface JpStalePriceSearchHintProps {
  gearSlug: string;
  showAmazon: boolean;
}

export function JpStalePriceSearchHint({
  gearSlug,
  showAmazon,
}: JpStalePriceSearchHintProps) {
  return (
    <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 px-4 py-4 text-sm text-amber-950">
      <p>
        価格情報の更新が止まっているため、販売ページで在庫切れの場合があります。現在の価格・在庫は各モールの検索結果でも確認できます。
      </p>
      <JpMarketplaceSearchButtons
        gearSlug={gearSlug}
        showAmazon={showAmazon}
        className="mt-4"
      />
    </div>
  );
}