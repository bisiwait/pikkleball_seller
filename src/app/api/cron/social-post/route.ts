import type { NextRequest } from "next/server";
import {
  parseAutoPostMarket,
  runAutoSocialPost,
} from "@/lib/share/auto-post";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorizeCron(request: NextRequest): boolean {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) return false;

  const auth = request.headers.get("authorization");
  return auth === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  if (!authorizeCron(request)) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }

  const market = parseAutoPostMarket(
    request.nextUrl.searchParams.get("market"),
  );
  const dryRun = request.nextUrl.searchParams.get("dry") === "1";

  try {
    const result = await runAutoSocialPost({ market, dryRun });
    return Response.json(result);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    console.error("[cron/social-post]", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
