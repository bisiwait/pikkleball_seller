import type { NextRequest } from "next/server";
import { runDistributionPing } from "@/lib/seo/distribution-ping";
import { runAutoSocialPost } from "@/lib/share/auto-post";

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

  try {
    const [distribution, jpSocial] = await Promise.all([
      runDistributionPing(),
      runAutoSocialPost({ market: "jp" }).catch((error: unknown) => ({
        ok: false,
        dryRun: false,
        market: "jp" as const,
        posted: false,
        reason: error instanceof Error ? error.message : "social_post_failed",
      })),
    ]);

    return Response.json({ ...distribution, jpSocial });
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    console.error("[cron/distribution]", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
