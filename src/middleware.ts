import { NextResponse, type NextRequest } from "next/server";
import {
  detectMarketFromHost,
  MARKET_COOKIE,
  parseSiteMarket,
} from "@/lib/market/config";

const ONE_YEAR_SECONDS = 60 * 60 * 24 * 365;

export function middleware(request: NextRequest) {
  const hostMarket = detectMarketFromHost(request.headers.get("host"));
  const envMarket = parseSiteMarket(
    process.env.NEXT_PUBLIC_SITE_MARKET?.trim() ?? null,
  );
  const market = hostMarket ?? envMarket;

  const response = NextResponse.next();
  response.cookies.set(MARKET_COOKIE, market, {
    path: "/",
    maxAge: ONE_YEAR_SECONDS,
    sameSite: "lax",
  });

  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|analytics|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
