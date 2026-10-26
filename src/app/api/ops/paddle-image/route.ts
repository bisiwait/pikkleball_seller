import { cookies } from "next/headers";
import { getGearBySlug } from "@/lib/data/gears";
import {
  hasOpsAccessCookie,
  isOpsPublicAccessEnabled,
  OPS_COOKIE_NAME,
} from "@/lib/ops/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BYTES = 8 * 1024 * 1024;

async function canReadOpsImage(): Promise<boolean> {
  if (isOpsPublicAccessEnabled()) return true;
  const cookieStore = await cookies();
  return hasOpsAccessCookie(cookieStore.get(OPS_COOKIE_NAME)?.value);
}

export async function GET(request: Request) {
  if (!(await canReadOpsImage())) {
    return new Response("unauthorized", { status: 401 });
  }

  const slug = new URL(request.url).searchParams.get("slug")?.trim() ?? "";
  if (!slug) return new Response("missing slug", { status: 400 });

  const gear = await getGearBySlug(slug);
  const imageUrl = gear?.image_url?.trim();
  if (!imageUrl) return new Response("no image", { status: 404 });

  let parsed: URL;
  try {
    parsed = new URL(imageUrl);
  } catch {
    return new Response("bad image", { status: 404 });
  }
  if (parsed.protocol !== "https:") {
    return new Response("bad image", { status: 404 });
  }

  const upstream = await fetch(parsed, {
    headers: { Accept: "image/*" },
    redirect: "follow",
  });
  if (!upstream.ok) return new Response("image unavailable", { status: 502 });

  const type = upstream.headers.get("content-type") ?? "";
  if (!type.startsWith("image/")) {
    return new Response("not an image", { status: 502 });
  }

  const bytes = await upstream.arrayBuffer();
  if (bytes.byteLength === 0 || bytes.byteLength > MAX_BYTES) {
    return new Response("image too large", { status: 502 });
  }

  return new Response(bytes, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "private, max-age=3600",
    },
  });
}
