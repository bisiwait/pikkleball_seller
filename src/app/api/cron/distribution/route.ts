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
    const distribution = await runDistributionPing();
    const after = request.nextUrl.searchParams.get("after");

    if (after === "intl-social") {
      const social = await runAutoSocialPost({ market: "intl" });
      return Response.json({
        ...distribution,
        intlSocial: social,
      });
    }

    return Response.json(distribution);
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown_error";
    console.error("[cron/distribution]", message);
    return Response.json({ ok: false, error: message }, { status: 500 });
  }
}
