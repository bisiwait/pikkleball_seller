/**
 * Pickleball catalog seed data — 15 launch brands, ~2 paddles each.
 * Used by db:seed and db:seed-catalog.
 */

export const RETAILER_IDS = {
  sixZero: "11111111-1111-4111-8111-111111111101",
  vaticPro: "11111111-1111-4111-8111-111111111102",
  pickleballCentral: "11111111-1111-4111-8111-111111111103",
} as const;

export const RETAILERS = [
  {
    id: RETAILER_IDS.sixZero,
    name: "Six Zero",
    base_url: "https://sixzero.com",
    affiliate_param_template: "?ref=gearcompare",
    coupon_code: null,
    discount_rate: null,
  },
  {
    id: RETAILER_IDS.vaticPro,
    name: "Vatic Pro",
    base_url: "https://vaticpro.com",
    affiliate_param_template: "?utm_source=gearcompare&utm_medium=affiliate",
    coupon_code: null,
    discount_rate: null,
  },
  {
    id: RETAILER_IDS.pickleballCentral,
    name: "Pickleball Central",
    base_url: "https://www.pickleballcentral.com",
    affiliate_param_template: "?utm_campaign=gearcompare",
    coupon_code: "SAVE10",
    discount_rate: 0.1,
  },
] as const;

type GearShape = "hybrid" | "elongated" | "standard" | "widebody";

interface CatalogGearSpec {
  thickness_mm: number;
  shape: GearShape;
  weight_avg_oz: number;
  raw_carbon: boolean;
  surface: string;
  core: string;
}

export interface CatalogPriceSeed {
  retailer_id: string;
  raw_price: number;
  effective_price: number;
  in_stock: boolean;
  product_url: string;
}

export interface CatalogGearSeed {
  id: string;
  brand: string;
  model: string;
  slug: string;
  specs: CatalogGearSpec;
  prices: CatalogPriceSeed[];
}

function pc(raw: number, path: string, inStock = true): CatalogPriceSeed {
  return {
    retailer_id: RETAILER_IDS.pickleballCentral,
    raw_price: raw,
    effective_price: Math.round(raw * 0.9 * 100) / 100,
    in_stock: inStock,
    product_url: `https://www.pickleballcentral.com/${path}`,
  };
}

function d2c(
  retailerId: string,
  raw: number,
  url: string,
  inStock = true,
): CatalogPriceSeed {
  return {
    retailer_id: retailerId,
    raw_price: raw,
    effective_price: raw,
    in_stock: inStock,
    product_url: url,
  };
}

export const PICKLEBALL_CATALOG: CatalogGearSeed[] = [
  {
    id: "22222222-2222-4222-8222-222222222201",
    brand: "Six Zero",
    model: "Double Black Diamond 16mm",
    slug: "six-zero-double-black-diamond-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.1,
      raw_carbon: true,
      surface: "toray_t700",
      core: "polymer_honeycomb",
    },
    prices: [
      d2c(
        RETAILER_IDS.sixZero,
        199,
        "https://sixzero.com/products/double-black-diamond-16mm",
      ),
      pc(199, "SixZeroDoubleBlackDiamond16mm/"),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222202",
    brand: "Vatic Pro",
    model: "Prism Flash 16mm",
    slug: "vatic-pro-prism-flash-16mm",
    specs: {
      thickness_mm: 16,
      shape: "widebody",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [
      d2c(
        RETAILER_IDS.vaticPro,
        139.99,
        "https://vaticpro.com/products/prism-flash-16mm",
      ),
      pc(149.99, "VaticProPrismFlash16mm/"),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222203",
    brand: "Six Zero",
    model: "Ruby 16mm",
    slug: "six-zero-ruby-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [
      d2c(RETAILER_IDS.sixZero, 149, "https://sixzero.com/products/ruby-16mm"),
      pc(159, "SixZeroRuby16mm/", false),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222204",
    brand: "Six Zero",
    model: "Infinity 16mm",
    slug: "six-zero-infinity-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "toray_t700",
      core: "polymer_honeycomb",
    },
    prices: [
      d2c(RETAILER_IDS.sixZero, 179, "https://sixzero.com/products/infinity-16mm"),
      pc(189, "SixZeroInfinity16mm/"),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222205",
    brand: "Vatic Pro",
    model: "Prism V7 16mm",
    slug: "vatic-pro-prism-v7-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [
      d2c(
        RETAILER_IDS.vaticPro,
        159.99,
        "https://vaticpro.com/products/prism-v7-16mm",
      ),
      pc(169.99, "VaticProPrismV716mm/"),
    ],
  },
  {
    id: "22222222-2222-4222-8222-222222222206",
    brand: "Honolulu",
    model: "H-14 Pro 16mm",
    slug: "honolulu-h-14-pro-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.1,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(179.99, "HonoluluH14Pro16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222207",
    brand: "Honolulu",
    model: "H-12 14mm",
    slug: "honolulu-h-12-14mm",
    specs: {
      thickness_mm: 14,
      shape: "standard",
      weight_avg_oz: 7.9,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(129.99, "HonoluluH1214mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222208",
    brand: "Bread & Butter",
    model: "The Artisan 16mm",
    slug: "bread-and-butter-the-artisan-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(189.99, "BreadButterArtisan16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222209",
    brand: "Bread & Butter",
    model: "The Original 16mm",
    slug: "bread-and-butter-the-original-16mm",
    specs: {
      thickness_mm: 16,
      shape: "widebody",
      weight_avg_oz: 8.1,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(149.99, "BreadButterOriginal16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222210",
    brand: "11SIX24",
    model: "Alpha Hybrid 16mm",
    slug: "11six24-alpha-hybrid-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(199.99, "11SIX24AlphaHybrid16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222211",
    brand: "11SIX24",
    model: "Alpha Power 14mm",
    slug: "11six24-alpha-power-14mm",
    specs: {
      thickness_mm: 14,
      shape: "elongated",
      weight_avg_oz: 7.8,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(179.99, "11SIX24AlphaPower14mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222212",
    brand: "Friday",
    model: "Challenger 16mm",
    slug: "friday-challenger-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(169.99, "FridayChallenger16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222213",
    brand: "Friday",
    model: "Original 16mm",
    slug: "friday-original-16mm",
    specs: {
      thickness_mm: 16,
      shape: "standard",
      weight_avg_oz: 8.1,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(129.99, "FridayOriginal16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222214",
    brand: "JOOLA",
    model: "Hyperion 3S 16mm",
    slug: "joola-hyperion-3s-16mm",
    specs: {
      thickness_mm: 16,
      shape: "widebody",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(219.99, "JOOLAHyperion3S16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222215",
    brand: "JOOLA",
    model: "Perseus Pro IV 16mm",
    slug: "joola-perseus-pro-iv-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(249.99, "JOOLAPerseusProIV16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222216",
    brand: "Selkirk",
    model: "LUXX Control Air Invikta",
    slug: "selkirk-luxx-control-air-invikta",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(249.99, "SelkirkLUXXControlAirInvikta/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222217",
    brand: "Selkirk",
    model: "Amped Epic",
    slug: "selkirk-amped-epic",
    specs: {
      thickness_mm: 16,
      shape: "widebody",
      weight_avg_oz: 8.1,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(149.99, "SelkirkAmpedEpic/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222218",
    brand: "CRBN",
    model: "CRBN 2X Power Series 16mm",
    slug: "crbn-2x-power-series-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(229.99, "CRBN2XPowerSeries16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222219",
    brand: "CRBN",
    model: "CRBN 1X Power Series 14mm",
    slug: "crbn-1x-power-series-14mm",
    specs: {
      thickness_mm: 14,
      shape: "elongated",
      weight_avg_oz: 7.8,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(199.99, "CRBN1XPowerSeries14mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222220",
    brand: "Paddletek",
    model: "Bantam TKO-C 14.3",
    slug: "paddletek-bantam-tko-c-14-3",
    specs: {
      thickness_mm: 14,
      shape: "standard",
      weight_avg_oz: 7.8,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(199.99, "PaddletekBantamTKOC143/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222221",
    brand: "Paddletek",
    model: "Tempest Wave Pro-C 14.3",
    slug: "paddletek-tempest-wave-pro-c-14-3",
    specs: {
      thickness_mm: 14,
      shape: "widebody",
      weight_avg_oz: 7.9,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(179.99, "PaddletekTempestWaveProC143/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    brand: "Gearbox",
    model: "Pro Ultimate Elongated 16mm",
    slug: "gearbox-pro-ultimate-elongated-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(199.99, "GearboxProUltimateElongated16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222223",
    brand: "Gearbox",
    model: "CX14E Ultimate Power",
    slug: "gearbox-cx14e-ultimate-power",
    specs: {
      thickness_mm: 14,
      shape: "elongated",
      weight_avg_oz: 7.8,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(179.99, "GearboxCX14EUltimatePower/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222224",
    brand: "Franklin",
    model: "C45 Dynasty 16mm",
    slug: "franklin-c45-dynasty-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.0,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(89.99, "FranklinC45Dynasty16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222225",
    brand: "Franklin",
    model: "C12 Signature 13mm",
    slug: "franklin-c12-signature-13mm",
    specs: {
      thickness_mm: 14,
      shape: "standard",
      weight_avg_oz: 7.7,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(69.99, "FranklinC12Signature13mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222226",
    brand: "Diadem",
    model: "Warrior Edge 16mm",
    slug: "diadem-warrior-edge-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(189.99, "DiademWarriorEdge16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222227",
    brand: "Diadem",
    model: "Icon 16mm",
    slug: "diadem-icon-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "raw_carbon",
      core: "polymer_honeycomb",
    },
    prices: [pc(169.99, "DiademIcon16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222228",
    brand: "Head",
    model: "Radical Pro 16mm",
    slug: "head-radical-pro-16mm",
    specs: {
      thickness_mm: 16,
      shape: "hybrid",
      weight_avg_oz: 8.1,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(179.99, "HeadRadicalPro16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222229",
    brand: "Head",
    model: "Extreme Tour 16mm",
    slug: "head-extreme-tour-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(199.99, "HeadExtremeTour16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222230",
    brand: "Wilson",
    model: "Vesper Control 16mm",
    slug: "wilson-vesper-control-16mm",
    specs: {
      thickness_mm: 16,
      shape: "widebody",
      weight_avg_oz: 8.0,
      raw_carbon: false,
      surface: "fiberglass",
      core: "polymer_honeycomb",
    },
    prices: [pc(129.99, "WilsonVesperControl16mm/")],
  },
  {
    id: "22222222-2222-4222-8222-222222222231",
    brand: "Wilson",
    model: "Vesper Power 16mm",
    slug: "wilson-vesper-power-16mm",
    specs: {
      thickness_mm: 16,
      shape: "elongated",
      weight_avg_oz: 8.0,
      raw_carbon: true,
      surface: "carbon_fiber",
      core: "polymer_honeycomb",
    },
    prices: [pc(149.99, "WilsonVesperPower16mm/")],
  },
];

export function flattenCatalogForSeed() {
  const gears = PICKLEBALL_CATALOG.map(({ prices: _prices, ...gear }) => ({
    ...gear,
    sport_id: "pickleball" as const,
    image_url: null,
  }));

  const prices = PICKLEBALL_CATALOG.flatMap((gear) =>
    gear.prices.map((price) => ({
      gear_id: gear.id,
      ...price,
      currency: "USD" as const,
    })),
  );

  return { gears, prices };
}
