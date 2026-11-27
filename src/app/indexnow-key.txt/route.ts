import { getIndexNowKey } from "@/lib/seo/indexnow";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function keyFileBody(): Response | null {
  const key = getIndexNowKey();
  if (!key) return null;
  return new Response(key, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
      "Cache-Control": "public, max-age=86400",
    },
  });
}

/** Backward-compatible alias for `/{INDEXNOW_KEY}.txt`. */
export async function GET() {
  const body = keyFileBody();
  return body ?? new Response("Not configured", { status: 404 });
}
