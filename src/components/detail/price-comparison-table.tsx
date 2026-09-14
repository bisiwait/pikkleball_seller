import Link from "next/link";
import { ExternalLink } from "lucide-react";
import { CopyCouponButton } from "@/components/detail/copy-coupon-button";
import { formatPrice } from "@/lib/format";
import type { GearPriceWithRetailer } from "@/types/gear";

interface PriceComparisonTableProps {
  prices: GearPriceWithRetailer[];
  bestPriceId?: string;
}

export function PriceComparisonTable({
  prices,
  bestPriceId,
}: PriceComparisonTableProps) {
  const sorted = [...prices].sort(
    (a, b) => a.effective_price - b.effective_price,
  );

  if (sorted.length === 0) {
    return (
      <p className="rounded-xl border border-zinc-200 bg-white px-4 py-8 text-center text-sm text-zinc-500">
        価格情報がありません。
      </p>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-zinc-200 bg-white">
      <div className="hidden md:grid md:grid-cols-[1.4fr_1fr_1fr_0.8fr_0.8fr_0.8fr] md:gap-4 md:border-b md:border-zinc-200 md:bg-zinc-50 md:px-4 md:py-3 md:text-xs md:font-semibold md:uppercase md:tracking-wide md:text-zinc-500">
        <span>ショップ</span>
        <span>定価</span>
        <span>実質価格</span>
        <span>クーポン</span>
        <span>在庫</span>
        <span />
      </div>

      <div className="divide-y divide-zinc-100">
        {sorted.map((price) => {
          const discount = price.raw_price - price.effective_price;
          const isBest = price.id === bestPriceId && price.in_stock;

          return (
            <div
              key={price.id}
              className={`px-4 py-4 ${isBest ? "bg-emerald-50/70" : ""}`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3 md:grid md:grid-cols-[1.4fr_1fr_1fr_0.8fr_0.8fr_0.8fr] md:items-center md:gap-4">
                <div>
                  <div className="flex items-center gap-2">
                    <p className="font-medium text-zinc-900">
                      {price.retailers.name}
                    </p>
                    {isBest && (
                      <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-white">
                        最安値
                      </span>
                    )}
                  </div>
                  <p className="mt-1 text-xs text-zinc-500 md:hidden">
                    定価 {formatPrice(price.raw_price, price.currency)}
                  </p>
                </div>

                <p className="hidden text-sm text-zinc-500 line-through md:block">
                  {formatPrice(price.raw_price, price.currency)}
                </p>

                <div>
                  <p className="text-lg font-bold text-emerald-700">
                    {formatPrice(price.effective_price, price.currency)}
                  </p>
                  {discount > 0 && (
                    <p className="text-xs font-medium text-emerald-600">
                      −{formatPrice(discount, price.currency)} OFF
                    </p>
                  )}
                </div>

                <div>
                  {price.retailers.coupon_code ? (
                    <CopyCouponButton code={price.retailers.coupon_code} />
                  ) : (
                    <span className="text-xs text-zinc-400">—</span>
                  )}
                </div>

                <div>
                  <StockBadge inStock={price.in_stock} />
                </div>

                <div className="w-full md:w-auto">
                  <Link
                    href={`/api/redirect/${price.id}`}
                    className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-zinc-900 px-3 py-2 text-sm font-medium text-white transition-colors hover:bg-zinc-700 md:w-auto"
                  >
                    ショップへ
                    <ExternalLink className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function StockBadge({ inStock }: { inStock: boolean }) {
  return (
    <span
      className={`inline-flex rounded-full px-2 py-0.5 text-xs font-medium ${
        inStock
          ? "bg-emerald-100 text-emerald-800"
          : "bg-zinc-100 text-zinc-500"
      }`}
    >
      {inStock ? "In Stock" : "Out of Stock"}
    </span>
  );
}
