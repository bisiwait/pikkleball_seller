import { renderCompareOgImage } from "@/lib/share/compare-og";

export const runtime = "edge";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  return renderCompareOgImage(searchParams.get("slugs"));
}
