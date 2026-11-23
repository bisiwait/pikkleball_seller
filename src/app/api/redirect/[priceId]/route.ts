import { NextResponse } from "next/server";
import {
  marketplaceFromRetailerName,
  sourcePathFromReferer,
} from "@/lib/analytics/click-event-fields";
import { schedulePurchaseClickLogs } from "@/lib/analytics/log-click-event";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildAffiliateProductUrl, isValidOutboundHttpUrl } from "@/lib/affiliate";

interface RedirectRouteProps {
  params: Promise<{ priceId: string }>;
}

export async function GET(request: Request, { params }: RedirectRouteProps) {
  const { priceId } = await params;
  const supabase = createAdminClient();
  const sourcePath = sourcePathFromReferer(request.headers.get("referer"));

  const { data: price, error } = await supabase
    .from("gear_prices")
    .select(
      `
      id,
      product_url,
      gears ( slug ),
      retailers (
        name,
        base_url,
        affiliate_param_template,
        coupon_code
      )
    `,
    )
    .eq("id", priceId)
    .maybeSingle();

  if (error || !price) {
    return NextResponse.json({ error: "Price not found" }, { status: 404 });
  }

  const retailerRaw = price.retailers as
    | {
        name: string;
        base_url: string | null;
        affiliate_param_template: string | null;
        coupon_code: string | null;
      }
    | {
        name: string;
        base_url: string | null;
        affiliate_param_template: string | null;
        coupon_code: string | null;
      }[]
    | null;

  const retailer = Array.isArray(retailerRaw) ? retailerRaw[0] : retailerRaw;

  const gearRaw = price.gears as { slug: string } | { slug: string }[] | null;
  const gearSlug = Array.isArray(gearRaw) ? gearRaw[0]?.slug : gearRaw?.slug;

  const marketplace = marketplaceFromRetailerName(retailer?.name ?? "");

  schedulePurchaseClickLogs({
    gear_price_id: priceId,
    gear_slug: gearSlug ?? null,
    marketplace,
    source_path: sourcePath,
  });

  const destination = buildAffiliateProductUrl(
    price.product_url,
    retailer?.name ?? "",
    retailer?.affiliate_param_template ?? null,
    retailer?.base_url ?? null,
  );

  if (!isValidOutboundHttpUrl(destination)) {
    console.error(
      "Invalid redirect destination:",
      destination,
      "priceId:",
      priceId,
    );
    return NextResponse.json(
      { error: "Invalid product URL for redirect" },
      { status: 502 },
    );
  }

  return NextResponse.redirect(destination, 302);
}
