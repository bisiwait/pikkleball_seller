import { ExternalLink } from "lucide-react";
import { AffiliateLink } from "@/components/detail/affiliate-link";
import { CopyCouponButton } from "@/components/detail/copy-coupon-button";
import {
  formatPrice,
  formatPriceRange,
  formatShippingEstimate,
} from "@/lib/format";
import { isAmazonSearchUrl } from "@/lib/market/amazon-search";
import { calculateLandedPrice } from "@/lib/shipping";
import type { DestinationCountry } from "@/lib/shipping";
import type { SiteMarket } from "@/lib/market/types";
import { JpMarketplaceSearchFallback } from "@/components/detail/jp-marketplace-search-fallback";
import type { GearPriceWithRetailer } from "@/types/gear";

interface PriceComparisonTableProps {
  prices: GearPriceWithRetailer[];
  bestPriceId?: string;
  destination: DestinationCountry;
  siteMarket?: SiteMarket;
  gearSlug?: string;
  jpMarketplaceSearchFallback?: boolean;
  jpShowAmazonSearchButton?: boolean;
}

interface RankedPrice {
  price: GearPriceWithRetailer;
  landedMin: number | null;
  landedMax: number | null;
  shippingMin: number | null;
  shippingMax: number | null;
  shipsToDestination: boolean;
  sortKey: number;
}

const TABLE_COPY = {
  jp: {
    empty: "国内ショップの価格データは順次追加中です。",
    singleStore:
      "現在この商品は 1 店舗分の国内価格のみです。Amazon.co.jp・楽天市場・Yahoo!ショッピングの他店価格は順次追加予定です。",
    footnote:
      "概算送料・総額は各国内ショップの目安です。ポイント還元は含みません。",
    shop: "ショップ",
    msrp: "定価",
    effective: "実質価格",
    shipping: "概算送料",
    total: "概算総額",
    coupon: "クーポン",
    stock: "在庫",
    best: "最安",
    shippingCheck: "配送要確認",
    priceTbdMobile: "価格 要確認",
    effectiveMobile: (price: string) => `実質 ${price}`,
    tbd: "要確認",
    discountSuffix: " 値引き",
    searchAmazon: "Amazonで探す",
    shopNow: "ショップへ",
  },
  intl: {
    empty: "No retailer prices listed yet.",
    singleStore:
      "Only one retailer price is available so far. More shops (Pickleball Central, Warehouse, etc.) will be added over time.",
    footnote:
      "Shipping and totals are estimates per retailer. Duties, FX, and checkout totals are not included.",
    shop: "Retailer",
    msrp: "MSRP",
    effective: "Price",
    shipping: "Est. shipping",
    total: "Est. total",
    coupon: "Coupon",
    stock: "Stock",
    best: "Best",
    shippingCheck: "Check shipping",
    priceTbdMobile: "Price TBD",
    effectiveMobile: (price: string) => price,
    tbd: "TBD",
    discountSuffix: " OFF",
    searchAmazon: "Search on Amazon",
    shopNow: "Shop now",
  },
} as const;

function rankPrices(
  prices: GearPriceWithRetailer[],
  destination: DestinationCountry,
): RankedPrice[] {
  return prices
    .map((price) => {
      const isSearchLink = isAmazonSearchUrl(price.product_url);
      const landed = calculateLandedPrice(
        price.effective_price,
        price.retailers,
        destination,
        price.currency,
      );
      const sortKey = isSearchLink
        ? Number.POSITIVE_INFINITY
        : landed.landedMin != null
          ? landed.landedMin
          : price.effective_price;

      return {
        price,
        landedMin: landed.landedMin,
        landedMax: landed.landedMax,
        shippingMin: landed.shipping.min,
        shippingMax: landed.shipping.max,
        shipsToDestination: landed.shipping.available,
        sortKey,
      };
    })
    .sort((a, b) => {
      if (a.sortKey !== b.sortKey) return a.sortKey - b.sortKey;
      if (a.shipsToDestination !== b.shipsToDestination) {
        return a.shipsToDestination ? -1 : 1;
      }
      return a.price.effective_price - b.price.effective_price;
    });
}

function jpSearchFallbackPanel(
  enabled: boolean | undefined,
  gearSlug: string | undefined,
  showAmazon: boolean | undefined,
) {
  if (!enabled || !gearSlug) return null;
  return (
    <JpMarketplaceSearchFallback
      gearSlug={gearSlug}
      showAmazon={showAmazon ?? false}
    />
  );
}

export function PriceComparisonTable({
  prices,
  bestPriceId,
  destination,
  siteMarket = "intl",
  gearSlug,
  jpMarketplaceSearchFallback = false,
  jpShowAmazonSearchButton = false,
}: PriceComparisonTableProps) {
  const ranked = rankPrices(prices, destination);
  const isJapanSite = siteMarket === "jp";
  const copy = TABLE_COPY[isJapanSite ? "jp" : "intl"];
  const fallback = jpSearchFallbackPanel(
    jpMarketplaceSearchFallback,
    gearSlug,
    jpShowAmazonSearchButton,
  );

  if (ranked.length === 0) {
    return (
      <div className="space-y-3">
        {fallback}
        <p className="rounded-xl border border-zinc-200 bg-white px-4 py-8 text-center text-sm text-zinc-500">
          {copy.empty}
        </p>
      </div>
    );
  }

  if (ranked.length === 1) {
    return (
      <div className="space-y-3">
        {fallback}
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          {copy.singleStore}
        </div>
        {comparisonTable(ranked, bestPriceId, copy, isJapanSite, gearSlug)}
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {fallback}
      <p className="text-xs text-zinc-500">{copy.footnote}</p>
      {comparisonTable(ranked, bestPriceId, copy, isJapanSite, gearSlug)}
    </div>
  );
}

function comparisonTable(
  ranked: RankedPrice[],
  bestPriceId: string | undefined,
  copy: (typeof TABLE_COPY)["jp"] | (typeof TABLE_COPY)["intl"],
  isJapanSite: boolean,
  gearSlug?: string,
) {
  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
        <div className="hidden lg:grid lg:grid-cols-[1.3fr_0.9fr_0.9fr_0.9fr_0.9fr_0.7fr_0.7fr_0.7fr] lg:gap-3 lg:border-b lg:border-zinc-200 lg:bg-zinc-50 lg:px-4 lg:py-3 lg:text-xs lg:font-semibold lg:uppercase lg:tracking-wide lg:text-zinc-500">
          <span>{copy.shop}</span>
          <span>{copy.msrp}</span>
          <span>{copy.effective}</span>
          <span>{copy.shipping}</span>
          <span>{copy.total}</span>
          <span>{copy.coupon}</span>
          <span>{copy.stock}</span>
          <span />
        </div>

        <div className="divide-y divide-zinc-100">
          {ranked.map((row) => {
            const { price } = row;
            const isSearchLink = isAmazonSearchUrl(price.product_url);
            const discount =
              isSearchLink ? 0 : price.raw_price - price.effective_price;
            const isBest =
              !isSearchLink && price.id === bestPriceId && price.in_stock;
            const unavailable = !row.shipsToDestination;

            return (
              <div
                key={price.id}
                className={`px-4 py-4 ${isBest ? "bg-emerald-50/70" : unavailable ? "bg-zinc-50/80" : ""}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3 lg:grid lg:grid-cols-[1.3fr_0.9fr_0.9fr_0.9fr_0.9fr_0.7fr_0.7fr_0.7fr] lg:items-center lg:gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p
                        className={`font-medium ${unavailable ? "text-zinc-500" : "text-zinc-900"}`}
                      >
                        {price.retailers.name}
                      </p>
                      {isBest && (
                        <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                          {copy.best}
                        </span>
                      )}
                      {unavailable && (
                        <span className="rounded-full bg-zinc-200 px-2 py-0.5 text-[10px] font-medium text-zinc-600">
                          {copy.shippingCheck}
                        </span>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-zinc-500 lg:hidden">
                      {isSearchLink
                        ? copy.priceTbdMobile
                        : copy.effectiveMobile(
                            formatPrice(price.effective_price, price.currency),
                          )}
                    </p>
                  </div>

                  <p className="hidden text-sm text-zinc-500 line-through lg:block">
                    {isSearchLink
                      ? "—"
                      : formatPrice(price.raw_price, price.currency)}
                  </p>

                  <div>
                    {isSearchLink ? (
                      <p className="text-sm font-medium text-zinc-500">{copy.tbd}</p>
                    ) : (
                      <>
                        <p className="text-base font-semibold text-emerald-700 lg:text-sm">
                          {formatPrice(price.effective_price, price.currency)}
                        </p>
                        {discount > 0 && (
                          <p className="text-xs font-medium text-emerald-600">
                            −{formatPrice(discount, price.currency)}
                            {copy.discountSuffix}
                          </p>
                        )}
                      </>
                    )}
                  </div>

                  <div>
                    <p
                      className={`text-sm ${unavailable ? "text-zinc-400" : "text-zinc-700"}`}
                    >
                      {formatShippingEstimate(
                        row.shippingMin,
                        row.shippingMax,
                        price.currency,
                        isJapanSite ? "jp" : "intl",
                      )}
                    </p>
                  </div>

                  <div>
                    {isSearchLink ? (
                      <p className="text-sm text-zinc-400">—</p>
                    ) : row.landedMin != null && row.landedMax != null ? (
                      <p className="text-base font-bold text-zinc-900 lg:text-sm">
                        {formatPriceRange(
                          row.landedMin,
                          row.landedMax,
                          price.currency,
                        )}
                      </p>
                    ) : (
                      <p className="text-sm text-zinc-400">—</p>
                    )}
                  </div>

                  <div>
                    {price.retailers.coupon_code ? (
                      <CopyCouponButton
                        code={price.retailers.coupon_code}
                        gearSlug={gearSlug}
                        retailerName={price.retailers.name}
                      />
                    ) : (
                      <span className="text-xs text-zinc-400">—</span>
                    )}
                  </div>

                  <div>
                    <StockBadge inStock={price.in_stock} isJapanSite={isJapanSite} />
                  </div>

                  <div className="w-full lg:w-auto">
                    <AffiliateLink
                      priceId={price.id}
                      gearSlug={gearSlug}
                      retailerName={price.retailers.name}
                      pageType="price_table"
                      label={
                        isSearchLink
                          ? copy.searchAmazon
                          : isJapanSite
                            ? `${price.retailers.name}で購入`
                            : copy.shopNow
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 lg:w-auto"
                    >
                      {isSearchLink
                        ? copy.searchAmazon
                        : isJapanSite
                          ? `${price.retailers.name}で購入`
                          : copy.shopNow}
                      <ExternalLink className="h-3.5 w-3.5" />
                    </AffiliateLink>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
  );
}

function StockBadge({
  inStock,
  isJapanSite = false,
}: {
  inStock: boolean;
  isJapanSite?: boolean;
}) {
  const label = isJapanSite
    ? inStock
      ? "在庫あり"
      : "在庫なし"
    : inStock
      ? "In Stock"
      : "Out of Stock";

  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        inStock
          ? "bg-emerald-100 text-emerald-800"
          : "bg-zinc-100 text-zinc-500"
      }`}
    >
      {label}
    </span>
  );
}
