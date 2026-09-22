import { formatPrice } from "@/lib/format";
import type { SiteMarket } from "@/lib/market/types";
import type { ShareContent } from "@/lib/share/gear-share";

const HASHTAGS: Record<SiteMarket, string> = {
  jp: "#ピックルボール #パドル #最安値 #セール #pbprice",
  intl: "#pickleball #paddle #deals #gearcompare #pbprice",
};

export function socialHashtags(market: SiteMarket): string {
  return HASHTAGS[market];
}

export function buildAutoPostContent(options: {
  brand: string;
  model: string;
  effectivePrice: number;
  currency?: string;
  couponCode: string | null;
  discountPercent: number | null;
  pageUrl: string;
  market: SiteMarket;
}): ShareContent {
  const price = formatPrice(options.effectivePrice, options.currency ?? "USD");
  const isJapan = options.market === "jp";
  const tags = socialHashtags(options.market);

  let headline: string;
  if (options.discountPercent != null && options.discountPercent > 0) {
    headline = isJapan
      ? `【${options.discountPercent}%OFF】${options.brand} ${options.model} が ${price}`
      : `${options.discountPercent}% OFF — ${options.brand} ${options.model} at ${price}`;
  } else if (options.couponCode) {
    headline = isJapan
      ? `【クーポン】${options.brand} ${options.model} ${price}`
      : `Coupon deal: ${options.brand} ${options.model} at ${price}`;
  } else {
    headline = isJapan
      ? `【最安値】${options.brand} ${options.model} ${price}`
      : `Best price: ${options.brand} ${options.model} at ${price}`;
  }

  const lines = [headline];

  if (options.couponCode) {
    lines.push(
      isJapan
        ? `コード: ${options.couponCode}`
        : `Code: ${options.couponCode}`,
    );
  }

  lines.push(
    isJapan ? "価格比較 ↓" : "Compare prices ↓",
    options.pageUrl,
    tags,
  );

  return {
    headline,
    body: lines.join("\n"),
    url: options.pageUrl,
  };
}

export function buildDealsDigestShareContent(options: {
  pageUrl: string;
  market: SiteMarket;
  dealCount: number;
  mode?: "coupon_deals" | "best_price";
}): ShareContent {
  const isJapan = options.market === "jp";
  const tags = socialHashtags(options.market);
  const useBestPriceCopy =
    isJapan && options.mode === "best_price" && options.dealCount > 0;

  const headline = useBestPriceCopy
    ? `【本日の注目】国内最安値パドル ${options.dealCount}本`
    : isJapan
      ? `【本日のセール】クーポン・割引パドル ${options.dealCount}本`
      : `Today's paddle deals — ${options.dealCount} coupons & discounts`;

  const body = useBestPriceCopy
    ? `${headline}\nAmazon.co.jp・楽天の価格比較 ↓\n${options.pageUrl}\n${tags}`
    : isJapan
      ? `${headline}\n最安値・クーポン付きパドル一覧 ↓\n${options.pageUrl}\n${tags}`
      : `${headline}\nBrowse the deal list ↓\n${options.pageUrl}\n${tags}`;

  return { headline, body, url: options.pageUrl };
}

/** Trim post text to X's character limit (URL counts as 23 chars). */
export function trimForX(text: string, maxLength = 280): string {
  if (text.length <= maxLength) return text;

  const lines = text.split("\n");
  const tags = lines.pop() ?? "";
  const url = lines.pop() ?? "";
  const body = lines.join("\n");

  const reserved = `\n${url}\n${tags}`.length;
  const urlCost = 23;
  const budget = maxLength - reserved - urlCost + url.length;

  if (budget < 20) return text.slice(0, maxLength - 3) + "...";

  const trimmedBody =
    body.length > budget ? `${body.slice(0, budget - 1)}…` : body;
  return `${trimmedBody}\n${url}\n${tags}`;
}
