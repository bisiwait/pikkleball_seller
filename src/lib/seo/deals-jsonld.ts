import type { SiteMarket } from "@/lib/market/types";

interface DealsItemListEntry {
  name: string;
  url: string;
}

export function buildDealsItemListJsonLd(input: {
  pageUrl: string;
  market: SiteMarket;
  deals: DealsItemListEntry[];
}): object {
  return {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name:
      input.market === "jp"
        ? "セール・お得パドル一覧"
        : "Pickleball paddle deals",
    url: input.pageUrl,
    numberOfItems: input.deals.length,
    itemListElement: input.deals.map((deal, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: deal.name,
      url: deal.url,
    })),
  };
}
