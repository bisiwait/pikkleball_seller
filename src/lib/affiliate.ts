import { appendAffiliateParams } from "@/lib/format";

/** Maps retailers.name → server env var holding the affiliate ID. */
export const RETAILER_AFFILIATE_ENV: Record<string, string> = {
  Amazon: "AFFILIATE_AMAZON_TAG",
  "Amazon.co.jp": "AFFILIATE_AMAZON_JP_TAG",
  "楽天市場": "AFFILIATE_RAKUTEN_ID",
  "Yahoo!ショッピング": "VALUECOMMERCE_SID",
  "Pickleball Central": "AFFILIATE_PICKLEBALL_CENTRAL",
  "Pickleball Warehouse": "AFFILIATE_PICKLEBALL_WAREHOUSE",
  JustPaddles: "AFFILIATE_JUSTPADDLES",
  "Pickleball Superstore": "AFFILIATE_PICKLEBALL_SUPERSTORE",
  "Six Zero": "AFFILIATE_SIX_ZERO",
};

const AFFILIATE_ID_PLACEHOLDER = "AFF_ID";

function readAffiliateId(retailerName: string): string | null {
  const envKey = RETAILER_AFFILIATE_ENV[retailerName];
  if (!envKey) return null;

  const value = process.env[envKey]?.trim();
  return value || null;
}

function wrapRakutenAffiliateUrl(productUrl: string, affiliateId: string): string {
  const params = new URLSearchParams({ pc: productUrl });
  return `https://hb.afl.rakuten.co.jp/hgc/${affiliateId}/?${params.toString()}`;
}

function wrapValueCommerceUrl(
  productUrl: string,
  sid: string,
  pid: string,
): string {
  const params = new URLSearchParams({
    sid,
    pid,
    vc_url: productUrl,
  });
  return `https://ck.jp.ap.valuecommerce.com/sclick?${params.toString()}`;
}

/**
 * Resolve DB template into query string params.
 * Templates with AFF_ID require a configured env var; otherwise returns null.
 * Static templates (e.g. UTM-only) pass through unchanged.
 */
export function resolveAffiliateTemplate(
  retailerName: string,
  template: string | null,
): string | null {
  if (!template) return null;

  if (!template.includes(AFFILIATE_ID_PLACEHOLDER)) {
    return template;
  }

  const affiliateId = readAffiliateId(retailerName);
  if (!affiliateId) return null;

  return template.replaceAll(
    AFFILIATE_ID_PLACEHOLDER,
    encodeURIComponent(affiliateId),
  );
}

/** Build the final outbound product URL with affiliate params when configured. */
export function buildAffiliateProductUrl(
  productUrl: string,
  retailerName: string,
  template: string | null,
): string {
  if (retailerName === "楽天市場") {
    const affiliateId = readAffiliateId(retailerName);
    if (affiliateId) {
      if (/hb\.afl\.rakuten\.co\.jp/i.test(productUrl)) {
        return productUrl;
      }
      return wrapRakutenAffiliateUrl(productUrl, affiliateId);
    }
  }

  if (retailerName === "Yahoo!ショッピング") {
    const sid = readAffiliateId(retailerName);
    const pid = (process.env.VALUECOMMERCE_YAHOO_PID ?? "").trim();
    if (sid && pid) {
      return wrapValueCommerceUrl(productUrl, sid, pid);
    }
  }

  const resolved = resolveAffiliateTemplate(retailerName, template);
  return appendAffiliateParams(productUrl, resolved);
}
