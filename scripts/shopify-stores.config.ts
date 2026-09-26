/**
 * Maps gear slugs to Shopify product handles or direct image URLs.
 */

export interface ShopifyImageMapping {
  retailerName: string;
  handle: string;
}

export interface DirectImageMapping {
  imageUrl: string;
}

export type GearImageMapping = ShopifyImageMapping | DirectImageMapping;

export function isDirectImageMapping(
  mapping: GearImageMapping,
): mapping is DirectImageMapping {
  return "imageUrl" in mapping;
}

export const GEAR_IMAGE_MAP: Record<string, GearImageMapping> = {
  "six-zero-double-black-diamond-16mm": {
    retailerName: "Six Zero",
    handle: "double-black-diamond",
  },
  "six-zero-ruby-16mm": { retailerName: "Six Zero", handle: "ruby" },
  "six-zero-infinity-16mm": {
    retailerName: "Six Zero",
    handle: "infinity-edgless-black-diamond-power",
  },
  "vatic-pro-prism-flash-16mm": { retailerName: "Vatic Pro", handle: "prism" },
  "vatic-pro-prism-v7-16mm": {
    retailerName: "Vatic Pro",
    handle: "v-sol-pro-16mm",
  },
  "honolulu-h-14-pro-16mm": {
    retailerName: "Honolulu",
    handle: "sword-shield-j2k-pro-copy",
  },
  "honolulu-h-12-14mm": {
    retailerName: "Honolulu",
    handle: "sword-shield-j2h-demo",
  },
  "bread-and-butter-the-artisan-16mm": {
    retailerName: "Bread & Butter",
    handle: "the-shogun-16mm-pickleball-paddle",
  },
  "bread-and-butter-the-original-16mm": {
    retailerName: "Bread & Butter",
    handle: "loco-16mm-pickleball-paddle-standard",
  },
  "11six24-alpha-hybrid-16mm": {
    retailerName: "11SIX24",
    handle: "pegasus-alpha-pro-power-blemished",
  },
  "11six24-alpha-power-14mm": {
    retailerName: "11SIX24",
    handle: "hurache-x-alpha-pro-power-blemish",
  },
  "friday-challenger-16mm": {
    retailerName: "Friday",
    handle: "friday-challenger-paddle",
  },
  "friday-original-16mm": {
    retailerName: "Friday",
    handle: "friday-paddle",
  },
  "joola-hyperion-3s-16mm": {
    retailerName: "JOOLA",
    handle: "joola-hyperion-3s-dual-16mm-pickleball-paddle",
  },
  "joola-perseus-pro-iv-16mm": {
    retailerName: "JOOLA",
    handle: "joola-ben-johns-perseus-pro-iv-16mm-pickleball-paddle-1",
  },
  "selkirk-luxx-control-air-invikta": {
    retailerName: "Selkirk",
    handle: "luxx-control-air-with-infinigrit",
  },
  "selkirk-amped-epic": {
    retailerName: "Selkirk",
    handle: "amped-control-epic",
  },
  "crbn-2x-power-series-16mm": {
    retailerName: "CRBN",
    handle: "crbn-2x-power-series-square-pickleball-paddle",
  },
  "crbn-1x-power-series-14mm": {
    retailerName: "CRBN",
    handle: "crbn-1x-power-series-pickleball-paddle",
  },
  "paddletek-bantam-tko-c-14-3": {
    retailerName: "Paddletek",
    handle: "bantam-tko-c",
  },
  "paddletek-tempest-wave-pro-c-14-3": {
    retailerName: "Paddletek",
    handle: "tempest-wave-pro-c",
  },
  "gearbox-pro-ultimate-elongated-16mm": {
    retailerName: "Gearbox",
    handle: "pro-ultimate-elongated",
  },
  "gearbox-gbx-power-elongated-summer-edition-gen-3-honeycomb": {
    retailerName: "Gearbox",
    handle: "gbx-power-elongated-summer-edition-gen-3-honeycomb",
  },
  "gearbox-cx14e-ultimate-power": {
    retailerName: "Gearbox",
    handle: "demo-cx14e-ultimate-power",
  },
  "diadem-warrior-edge-16mm": {
    retailerName: "Diadem",
    handle: "diadem-warrior-v2",
  },
  "diadem-icon-16mm": { retailerName: "Diadem", handle: "diadem-icon-paddle" },
  "head-radical-pro-16mm": {
    imageUrl:
      "https://cdn-mdb.head.com/CDN3/G/200024/1/683x911/radical-pro-2024.webp",
  },
  "head-extreme-tour-16mm": {
    imageUrl:
      "https://cdn-mdb.head.com/CDN3/G/200023/1/683x911/extreme-tour-2024.webp",
  },
  "wilson-vesper-control-16mm": {
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0262/6197/9188/files/WR181211U_0_VESPER_CONTROL_Black.jpg?v=1750645131",
  },
  "wilson-vesper-power-16mm": {
    imageUrl:
      "https://cdn.shopify.com/s/files/1/0262/6197/9188/files/WR197311U_0_VESPER_LITE_PICKLEBALL_PADDLE_BLACK_WHITE.jpg?v=1763582993",
  },
  "franklin-c45-dynasty-16mm": {
    imageUrl:
      "https://cdn11.bigcommerce.com/s-tl5mxjzfsl/images/stencil/1000x1000/products/7744/38413/59231C1-Phase1-Main__65044.1760547798.jpg?c=1",
  },
  "franklin-c12-signature-13mm": {
    imageUrl:
      "https://cdn11.bigcommerce.com/s-tl5mxjzfsl/images/stencil/1000x1000/products/7744/38413/59231C1-Phase1-Main__65044.1760547798.jpg?c=1",
  },
};

/** Used by price sync for Shopify handle → slug matching */
export const GEAR_PRODUCT_MAP: Record<string, Record<string, string>> = {
  "Six Zero": {
    "double-black-diamond": "six-zero-double-black-diamond-16mm",
    ruby: "six-zero-ruby-16mm",
    "infinity-edgless-black-diamond-power": "six-zero-infinity-16mm",
  },
  "Vatic Pro": {
    prism: "vatic-pro-prism-flash-16mm",
    "v-sol-pro-16mm": "vatic-pro-prism-v7-16mm",
  },
};

export const SHOPIFY_STORES = [
  { storeUrl: "https://www.sixzeropickleball.com", retailerName: "Six Zero" },
  { storeUrl: "https://vaticpro.com", retailerName: "Vatic Pro" },
  { storeUrl: "https://www.joola.com", retailerName: "JOOLA" },
  { storeUrl: "https://selkirk.com", retailerName: "Selkirk" },
  { storeUrl: "https://crbnpickleball.com", retailerName: "CRBN" },
  { storeUrl: "https://paddletek.com", retailerName: "Paddletek" },
  { storeUrl: "https://gearboxsports.com", retailerName: "Gearbox" },
  { storeUrl: "https://diademsports.com", retailerName: "Diadem" },
  { storeUrl: "https://11six24.com", retailerName: "11SIX24" },
  { storeUrl: "https://808pickle.com", retailerName: "Honolulu Pickleball Company" },
  { storeUrl: "https://www.bnbpickleball.com", retailerName: "Bread & Butter" },
  { storeUrl: "https://fridaypickle.com", retailerName: "Friday" },
] as const;

export interface ShopifyStoreConfig {
  storeUrl: string;
  retailerName: string;
}
