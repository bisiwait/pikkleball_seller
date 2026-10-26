import { cookies } from "next/headers";
import { getSiteMarket } from "@/lib/market/server";
import {
  hasOpsAccessCookie,
  isOpsPublicAccessEnabled,
  OPS_COOKIE_NAME,
} from "@/lib/ops/auth";
import { recordManualSocialPost } from "@/lib/share/auto-post";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const cookieStore = await cookies();
  const allowed =
    isOpsPublicAccessEnabled() ||
    (await hasOpsAccessCookie(cookieStore.get(OPS_COOKIE_NAME)?.value));
  if (!allowed) {
    return Response.json({ ok: false }, { status: 401 });
  }

  const body = (await request.json().catch(() => null)) as {
    gearSlug?: unknown;
  } | null;
  const gearSlug = typeof body?.gearSlug === "string" ? body.gearSlug : "";
  if (!gearSlug) {
    return Response.json({ ok: false }, { status: 400 });
  }

  const market = await getSiteMarket();
  const recorded = await recordManualSocialPost(market, gearSlug);
  return Response.json({ ok: recorded }, { status: recorded ? 200 : 409 });
}
