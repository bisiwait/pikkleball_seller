export const OPS_COOKIE_NAME = "pbprice_ops_auth";
const OPS_COOKIE_VERSION = "pbprice-ops-v1:";

export function getOpsSecret(): string | null {
  return (
    process.env.OPS_SECRET?.trim() ||
    process.env.CRON_SECRET?.trim() ||
    null
  );
}

/** When true, /pickleball/deals/ops is reachable without ?key= (still noindex). */
export function isOpsPublicAccessEnabled(): boolean {
  return process.env.OPS_PUBLIC_ACCESS?.trim().toLowerCase() === "true";
}

export function safeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let mismatch = 0;
  for (let index = 0; index < a.length; index += 1) {
    mismatch |= a.charCodeAt(index) ^ b.charCodeAt(index);
  }
  return mismatch === 0;
}

export async function computeOpsCookieValue(secret: string): Promise<string> {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(`${OPS_COOKIE_VERSION}${secret}`),
  );
  return [...new Uint8Array(hash)]
    .map((byte) => byte.toString(16).padStart(2, "0"))
    .join("")
    .slice(0, 32);
}

export function isValidOpsKey(
  key: string | null | undefined,
  secret: string,
): boolean {
  if (!key) return false;
  return safeEqual(key, secret);
}

export async function verifyOpsCookieValue(
  cookieValue: string | undefined,
  secret: string,
): Promise<boolean> {
  if (!cookieValue) return false;
  const expected = await computeOpsCookieValue(secret);
  return safeEqual(cookieValue, expected);
}

export async function hasOpsAccessCookie(
  cookieValue: string | undefined,
): Promise<boolean> {
  const secret = getOpsSecret();
  if (!secret) return false;
  return verifyOpsCookieValue(cookieValue, secret);
}
