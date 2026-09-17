import type { Gear, GearPrice, Retailer } from "@/types/gear";

export const MOCK_RETAILERS: Retailer[] = [
  {
    id: "amazon",
    name: "Amazon",
    market: "intl",
    base_url: "https://www.amazon.com",
    affiliate_param_template: null,
    coupon_code: null,
    discount_rate: null,
    shipping_policy: null,
  },
  {
    id: "pickleballcentral",
    name: "Pickleball Central",
    market: "intl",
    base_url: "https://www.pickleballcentral.com",
    affiliate_param_template: "?utm_campaign=gearcompare",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
    shipping_policy: null,
  },
  {
    id: "fromuth",
    name: "Fromuth Pickleball",
    market: "intl",
    base_url: "https://www.fromuthpickleball.com",
    affiliate_param_template: null,
    coupon_code: null,
    discount_rate: null,
    shipping_policy: null,
  },
];

export const MOCK_PICKLEBALL_GEARS: Gear[] = [
  {
    id: "1",
    sport_id: "pickleball",
    brand: "JOOLA",
    model: "Hyperion 3S 16mm",
    slug: "joola-hyperion-3s-16mm",
    image_url: null,
    specs: { weight: "8.0 oz", shape: "Widebody", core: "16mm" },
  },
  {
    id: "2",
    sport_id: "pickleball",
    brand: "Selkirk",
    model: "LUXX Control Air Invikta",
    slug: "selkirk-luxx-control-air-invikta",
    image_url: null,
    specs: { weight: "8.0 oz", shape: "Elongated", core: "16mm" },
  },
  {
    id: "3",
    sport_id: "pickleball",
    brand: "CRBN",
    model: "CRBN 2X Power Series 16mm",
    slug: "crbn-2x-power-series-16mm",
    image_url: null,
    specs: { weight: "8.0 oz", shape: "Elongated", core: "16mm" },
  },
  {
    id: "4",
    sport_id: "pickleball",
    brand: "Paddletek",
    model: "Bantam TKO-C 14.3",
    slug: "paddletek-bantam-tko-c-14-3",
    image_url: null,
    specs: { weight: "7.8 oz", shape: "Standard", core: "14.3mm" },
  },
  {
    id: "5",
    sport_id: "pickleball",
    brand: "Diadem",
    model: "Warrior Edge",
    slug: "diadem-warrior-edge",
    image_url: null,
    specs: { weight: "8.0 oz", shape: "Hybrid", core: "16mm" },
  },
  {
    id: "6",
    sport_id: "pickleball",
    brand: "HEAD",
    model: "Radical Pro",
    slug: "head-radical-pro",
    image_url: null,
    specs: { weight: "8.1 oz", shape: "Hybrid", core: "16mm" },
  },
];

export const MOCK_GEAR_PRICES: GearPrice[] = [
  {
    id: "p1",
    gear_id: "1",
    retailer_id: "amazon",
    raw_price: 219.99,
    effective_price: 219.99,
    currency: "USD",
    in_stock: true,
    product_url: "https://www.amazon.com",
    last_checked_at: "2026-09-14T00:00:00Z",
  },
  {
    id: "p2",
    gear_id: "1",
    retailer_id: "pickleballcentral",
    raw_price: 219.99,
    effective_price: 197.99,
    currency: "USD",
    in_stock: true,
    product_url: "https://www.pickleballcentral.com",
    last_checked_at: "2026-09-14T00:00:00Z",
  },
  {
    id: "p3",
    gear_id: "2",
    retailer_id: "amazon",
    raw_price: 249.99,
    effective_price: 249.99,
    currency: "USD",
    in_stock: true,
    product_url: "https://www.amazon.com",
    last_checked_at: "2026-09-14T00:00:00Z",
  },
  {
    id: "p4",
    gear_id: "2",
    retailer_id: "fromuth",
    raw_price: 249.99,
    effective_price: 249.99,
    currency: "USD",
    in_stock: false,
    product_url: "https://www.fromuthpickleball.com",
    last_checked_at: "2026-09-14T00:00:00Z",
  },
];

export function getMockGearsBySport(sportId: string): Gear[] {
  if (sportId === "pickleball") {
    return MOCK_PICKLEBALL_GEARS;
  }
  return [];
}

export function getMockGearBySlug(slug: string): Gear | undefined {
  return MOCK_PICKLEBALL_GEARS.find((gear) => gear.slug === slug);
}

export function getMockPricesByGearId(gearId: string): GearPrice[] {
  return MOCK_GEAR_PRICES.filter((price) => price.gear_id === gearId);
}

export function getMockRetailerById(id: string): Retailer | undefined {
  return MOCK_RETAILERS.find((retailer) => retailer.id === id);
}

export function getLowestPrice(prices: GearPrice[]): number | null {
  const inStock = prices.filter((price) => price.in_stock);
  if (inStock.length === 0) return null;
  return Math.min(...inStock.map((price) => price.effective_price));
}
