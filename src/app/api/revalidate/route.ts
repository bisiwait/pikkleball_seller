import { revalidateTag } from "next/cache";
import { CACHE_TAGS } from "@/lib/cache/tags";

export const runtime = "nodejs";

function isAuthorized(request: Request): boolean {
  const secret =
    process.env.REVALIDATE_SECRET?.trim() ??
    process.env.CRON_SECRET?.trim() ??
    "";
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function POST(request: Request) {
  if (!isAuthorized(request)) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  revalidateTag(CACHE_TAGS.gears, "max");
  revalidateTag(CACHE_TAGS.similarity, "max");
  revalidateTag(CACHE_TAGS.slugs, "max");
  revalidateTag(CACHE_TAGS.sitemap, "max");

  return Response.json({
    revalidated: true,
    tags: Object.values(CACHE_TAGS),
  });
}
