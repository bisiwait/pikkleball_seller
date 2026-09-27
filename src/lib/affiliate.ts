import { appendAffiliateParams } from "@/lib/format";
import { buildRetailerAffiliateEnvMap } from "@/lib/affiliate/env-registry";
import {
  isValidOutboundHttpUrl,
  normalizeProductUrlHost,
  resolveAbsoluteProductUrl,
} from "@/lib/affiliate/product-url";

/** Maps retailers.name → server env var holding the affiliate ID. */
export const RETAILER_AFFILIATE_ENV: Record<string, string> =
  buildRetailerAffiliateEnvMap();

const AFFILIATE_ID_PLACEHOLDER = "AFF_ID";

function readAffiliateId(retailerName: string): string | null {
  const envKey = RETAILER_AFFILIATE_ENV[retailerName];
  if (!envKey) return null;

  const value = process.env[envKey]?.trim();
  return value || null;
}

/** True when /api/redirect can attach affiliate tracking for this retailer. */
export function isRetailerAffiliateConfigured(
  retailerName: string,
  affiliateParamTemplate: string | null,
): boolean {
  if (retailerName === "楽天市場") {
    return Boolean(readAffiliateId(retailerName));
  }

  if (retailerName === "Yahoo!ショッピング") {
    const sid = (process.env.VALUECOMMERCE_SID ?? "").trim();
    const pid = (process.env.VALUECOMMERCE_YAHOO_PID ?? "").trim();
    return Boolean(sid && pid);
  }

  if (retailerName === "Amazon.co.jp") {
    return Boolean(readAffiliateId(retailerName));
  }

  if (affiliateParamTemplate?.includes(AFFILIATE_ID_PLACEHOLDER)) {
    return Boolean(readAffiliateId(retailerName));
  }

  const envKey = RETAILER_AFFILIATE_ENV[retailerName];
  if (!envKey) return false;

  return Boolean(readAffiliateId(retailerName));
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
  retailerBaseUrl?: string | null,
): string {
  const absoluteUrl = resolveAbsoluteProductUrl(productUrl, retailerBaseUrl);

  if (retailerName === "楽天市場") {
    const affiliateId = readAffiliateId(retailerName);
    if (affiliateId) {
      if (/hb\.afl\.rakuten\.co\.jp/i.test(absoluteUrl)) {
        return absoluteUrl;
      }
      return wrapRakutenAffiliateUrl(absoluteUrl, affiliateId);
    }
  }

  if (retailerName === "Yahoo!ショッピング") {
    const sid = readAffiliateId(retailerName);
    const pid = (process.env.VALUECOMMERCE_YAHOO_PID ?? "").trim();
    if (sid && pid) {
      return wrapValueCommerceUrl(absoluteUrl, sid, pid);
    }
  }

  const resolved = resolveAffiliateTemplate(retailerName, template);
  return appendAffiliateParams(absoluteUrl, resolved);
}

export { isValidOutboundHttpUrl, normalizeProductUrlHost, resolveAbsoluteProductUrl };
