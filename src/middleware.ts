import { NextResponse, type NextRequest } from "next/server";
import {
  buildJpEditionRedirectUrl,
  detectMarketFromHost,
  MARKET_COOKIE,
  parseSiteMarket,
} from "@/lib/market/config";
import {
  computeOpsCookieValue,
  getOpsSecret,
  isOpsPublicAccessEnabled,
  isValidOpsKey,
  OPS_COOKIE_NAME,
  verifyOpsCookieValue,
} from "@/lib/ops/auth";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;
const OPS_SESSION_SECONDS = 60 * 60 * 24 * 30;
const OPS_PATH = "/pickleball/deals/ops";

export async function middleware(request: NextRequest) {
  const pathname = request.nextUrl.pathname;
  const search = request.nextUrl.search;

  const indexNowKey = process.env.INDEXNOW_KEY?.trim();
  if (indexNowKey && pathname === `/${indexNowKey}.txt`) {
    return new NextResponse(indexNowKey, {
      headers: {
        "Content-Type": "text/plain; charset=utf-8",
        "Cache-Control": "public, max-age=86400",
      },
    });
  }
  const redirectTarget = buildJpEditionRedirectUrl(
    request.headers.get("host"),
    pathname,
    search,
  );
  if (redirectTarget) {
    return NextResponse.redirect(redirectTarget, 308);
  }

  const hostMarket = detectMarketFromHost(request.headers.get("host"));
  const envMarket = parseSiteMarket(
    process.env.NEXT_PUBLIC_SITE_MARKET?.trim() ?? null,
  );
  const market = hostMarket ?? envMarket;

  const isOpsRoute =
    pathname === OPS_PATH || pathname.startsWith(`${OPS_PATH}/`);

  if (isOpsRoute && !isOpsPublicAccessEnabled()) {
    const secret = getOpsSecret();
    if (!secret) {
      return NextResponse.rewrite(new URL("/404", request.url));
    }

    const key = request.nextUrl.searchParams.get("key");
    const cookieValue = request.cookies.get(OPS_COOKIE_NAME)?.value;

    if (key && isValidOpsKey(key, secret)) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.searchParams.delete("key");
      const response = NextResponse.redirect(redirectUrl);
      response.cookies.set(OPS_COOKIE_NAME, await computeOpsCookieValue(secret), {
        path: "/",
        maxAge: OPS_SESSION_SECONDS,
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "lax",
      });
      response.cookies.set(MARKET_COOKIE, market, {
        path: "/",
        maxAge: ONE_YEAR_SECONDS,
        sameSite: "lax",
      });
      return response;
    }

    if (!(await verifyOpsCookieValue(cookieValue, secret))) {
      return NextResponse.rewrite(new URL("/404", request.url));
    }
  }

  const response = NextResponse.next();
  response.headers.set("x-pathname", pathname);
  response.cookies.set(MARKET_COOKIE, market, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
  });

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|vc/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
