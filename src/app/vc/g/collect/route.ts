import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

const COLLECT_URL = "https://www.google-analytics.com/g/collect";

function isPublicIp(ip: string): boolean {
  if (/^(\d{1,3}\.){3}\d{1,3}$/.test(ip)) {
    const parts = ip.split(".").map(Number);
    if (parts.some((part) => part > 255)) return false;
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return false;
    if (a === 172 && b >= 16 && b <= 31) return false;
    if (a === 192 && b === 168) return false;
    if (a === 169 && b === 254) return false;
    if (a === 100 && b >= 64 && b <= 127) return false;
    return true;
  }

  if (ip.includes(":") && /^[0-9a-fA-F:]+$/.test(ip)) {
    const lower = ip.toLowerCase();
    if (lower === "::1" || lower.startsWith("fe80:")) return false;
    if (lower.startsWith("fc") || lower.startsWith("fd")) return false;
    return true;
  }

  return false;
}

function clientIp(request: NextRequest): string | null {
  const candidates = [
    request.headers.get("x-real-ip"),
    request.headers.get("x-vercel-forwarded-for"),
    request.headers.get("x-forwarded-for")?.split(",")[0],
  ];

  for (const candidate of candidates) {
    let value = candidate?.trim() ?? "";
    if (value.startsWith("[") && value.includes("]")) {
      value = value.slice(1, value.indexOf("]"));
    }
    if (value && isPublicIp(value)) return value;
  }

  return null;
}

async function forwardCollect(request: NextRequest) {
  const target = new URL(COLLECT_URL);
  request.nextUrl.searchParams.forEach((value, key) => {
    target.searchParams.append(key, value);
  });

  const ip = clientIp(request);
  if (ip && !target.searchParams.has("_uip")) {
    target.searchParams.set("_uip", ip);
  }

  const headers = new Headers();
  const userAgent = request.headers.get("user-agent");
  if (userAgent) headers.set("user-agent", userAgent);
  const language = request.headers.get("accept-language");
  if (language) headers.set("accept-language", language);
  const contentType = request.headers.get("content-type");
  if (contentType && request.method === "POST") {
    headers.set("content-type", contentType);
  }

  const upstream = await fetch(target, {
    method: request.method,
    headers,
    body: request.method === "POST" ? await request.arrayBuffer() : undefined,
    redirect: "manual",
  });

  return new NextResponse(null, {
    status: upstream.status,
    headers: { "Cache-Control": "no-store" },
  });
}

export function GET(request: NextRequest) {
  return forwardCollect(request);
}

export function POST(request: NextRequest) {
  return forwardCollect(request);
}
