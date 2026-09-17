import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { buildAffiliateProductUrl } from "@/lib/affiliate";

interface RedirectRouteProps {
  params: Promise<{ priceId: string }>;
}

export async function GET(_request: Request, { params }: RedirectRouteProps) {
  const { priceId } = await params;
  const supabase = createAdminClient();

  const { data: price, error } = await supabase
    .from("gear_prices")
    .select(
      `
      id,
      product_url,
      retailers (
        name,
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

  // Fire-and-forget click logging — do not block redirect
  void supabase
    .from("outbound_clicks")
    .insert({ gear_price_id: priceId })
    .then(({ error: clickError }) => {
      if (clickError) {
        console.error("Failed to log outbound click:", clickError.message);
      }
    });

  const retailerRaw = price.retailers as
    | {
        name: string;
        affiliate_param_template: string | null;
        coupon_code: string | null;
      }
    | {
        name: string;
        affiliate_param_template: string | null;
        coupon_code: string | null;
      }[]
    | null;

  const retailer = Array.isArray(retailerRaw) ? retailerRaw[0] : retailerRaw;

  const destination = buildAffiliateProductUrl(
    price.product_url,
    retailer?.name ?? "",
    retailer?.affiliate_param_template ?? null,
  );

  return NextResponse.redirect(destination, 302);
}
