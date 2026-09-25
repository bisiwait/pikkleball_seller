export type ShareMedium = "native" | "x" | "line" | "copy";

export function appendShareUtm(url: string, medium: ShareMedium): string {
  try {
    const parsed = new URL(url);
    parsed.searchParams.set("utm_source", "gearcompare");
    parsed.searchParams.set("utm_medium", "share");
    parsed.searchParams.set("utm_campaign", medium);
    return parsed.toString();
  } catch {
    return url;
  }
}

export function buildXShareUrl(text: string, url?: string): string {
  const params = new URLSearchParams({ text });
  if (url) params.set("url", url);
  return `https://twitter.com/intent/tweet?${params.toString()}`;
}

export function buildLineShareUrl(text: string, url: string): string {
  const params = new URLSearchParams({
    url,
    text,
  });
  return `https://social-plugins.line.me/lineit/share?${params.toString()}`;
}

export function canUseNativeShare(): boolean {
  return typeof navigator !== "undefined" && typeof navigator.share === "function";
}
