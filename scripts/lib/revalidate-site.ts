const DEFAULT_JP_ORIGIN = "https://jp.pbprice.com";

export async function revalidateSiteCache(): Promise<boolean> {
  const secret =
    process.env.REVALIDATE_SECRET?.trim() ??
    process.env.CRON_SECRET?.trim() ??
    "";

  if (!secret) {
    console.warn("Skip cache revalidation: REVALIDATE_SECRET / CRON_SECRET not set");
    return false;
  }

  const origins = new Set<string>();
  const intlOrigin = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const jpOrigin = process.env.JP_SITE_URL?.trim() ?? DEFAULT_JP_ORIGIN;

  if (intlOrigin) origins.add(intlOrigin.replace(/\/$/, ""));
  origins.add(jpOrigin.replace(/\/$/, ""));

  let ok = true;

  for (const origin of origins) {
    const url = `${origin}/api/revalidate`;

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: {
          Authorization: `Bearer ${secret}`,
        },
      });

      if (!response.ok) {
        ok = false;
        console.warn(`Cache revalidation failed (${response.status}): ${url}`);
        continue;
      }

      console.log(`Cache revalidated: ${url}`);
    } catch (error) {
      ok = false;
      const message = error instanceof Error ? error.message : String(error);
      console.warn(`Cache revalidation error for ${url}: ${message}`);
    }
  }

  return ok;
}
