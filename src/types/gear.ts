export interface Sport {
  id: string;
  name: string;
}

export interface Gear {
  id: string;
  sport_id: string;
  brand: string;
  model: string;
  slug: string;
  image_url: string | null;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  specs: Record<string, any>;
}

import type { ShippingPolicy } from "@/lib/shipping/types";
import type { RetailerMarket } from "@/lib/market/types";

export interface Retailer {
  id: string;
  name: string;
  market: RetailerMarket;
  base_url: string;
  affiliate_param_template: string | null;
  coupon_code: string | null;
  discount_rate: number | null;
  shipping_policy: ShippingPolicy | null;
}

export interface GearPrice {
  id: string;
  gear_id: string;
  retailer_id: string;
  raw_price: number;
  effective_price: number;
  currency: string;
  in_stock: boolean;
  product_url: string;
  last_checked_at: string;
}

export interface GearPriceWithRetailer extends GearPrice {
  retailers: Retailer;
}

export interface GearWithPrices extends Gear {
  gear_prices: GearPriceWithRetailer[];
}

export interface LowestOffer {
  priceId: string;
  effectivePrice: number;
  rawPrice: number;
  retailerName: string;
  couponCode: string | null;
  currency: string;
  shippingMin: number | null;
  shippingMax: number | null;
  landedMin: number | null;
  landedMax: number | null;
  shipsToDestination: boolean;
  usesLandedPrice: boolean;
  /** ISO timestamp from gear_prices.last_checked_at for the listed offer. */
  priceCheckedAt: string | null;
}
