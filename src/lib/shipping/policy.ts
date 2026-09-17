import type { Retailer } from "@/types/gear";
import type {
  DestinationCountry,
  LandedPriceBreakdown,
  ShippingEstimateResult,
  ShippingPolicy,
} from "./types";

const US_DOMESTIC_FALLBACK: ShippingPolicy = {
  ships_to: ["US"],
  estimates: {
    US: { min: 0, max: 12, currency: "USD", free_over: 75 },
  },
};

const LEGACY_RETAILER_POLICIES: Record<string, ShippingPolicy> = {
  "Six Zero": {
    ships_to: ["US", "JP"],
    estimates: {
      US: { min: 0, max: 10, currency: "USD", free_over: 100 },
      JP: {
        min: 35,
        max: 55,
        currency: "USD",
        note: "国際便・目安（関税別）",
      },
    },
  },
  "Vatic Pro": {
    ships_to: ["US", "JP"],
    estimates: {
      US: { min: 0, max: 10, currency: "USD", free_over: 99 },
      JP: {
        min: 35,
        max: 50,
        currency: "USD",
        note: "国際便・目安（関税別）",
      },
    },
  },
  "Pickleball Central": {
    ships_to: ["US", "JP"],
    estimates: {
      US: { min: 0, max: 8, currency: "USD", free_over: 69 },
      JP: {
        min: 25,
        max: 45,
        currency: "USD",
        note: "国際便・目安（関税別）",
      },
    },
  },
  "Honolulu Pickleball Company": {
    ships_to: ["US", "JP"],
    estimates: {
      US: { min: 0, max: 12, currency: "USD", free_over: 150 },
      JP: {
        min: 40,
        max: 60,
        currency: "USD",
        note: "ハワイ発・国際便目安（関税別）",
      },
    },
  },
  Friday: {
    ships_to: ["US", "JP"],
    estimates: {
      US: { min: 0, max: 10, currency: "USD", free_over: 100 },
      JP: {
        min: 35,
        max: 55,
        currency: "USD",
        note: "国際便・目安（関税別）",
      },
    },
  },
};

export function resolveShippingPolicy(retailer: Retailer): ShippingPolicy {
  if (retailer.shipping_policy && retailer.shipping_policy.ships_to.length > 0) {
    return retailer.shipping_policy;
  }

  return LEGACY_RETAILER_POLICIES[retailer.name] ?? US_DOMESTIC_FALLBACK;
}

export function estimateShipping(
  effectivePrice: number,
  policy: ShippingPolicy,
  destination: DestinationCountry,
  currency = "USD",
): ShippingEstimateResult {
  if (!policy.ships_to.includes(destination)) {
    return {
      available: false,
      min: null,
      max: null,
      currency,
      note: "この配送先への発送は未対応の可能性があります",
      freeShippingApplied: false,
    };
  }

  const estimate = policy.estimates[destination];
  if (!estimate) {
    return {
      available: false,
      min: null,
      max: null,
      currency,
      note: "送料情報なし",
      freeShippingApplied: false,
    };
  }

  const freeShippingApplied =
    estimate.free_over != null && effectivePrice >= estimate.free_over;

  if (freeShippingApplied) {
    const threshold =
      estimate.currency === "JPY"
        ? `${estimate.free_over?.toLocaleString("ja-JP")}円`
        : `$${estimate.free_over}`;
    return {
      available: true,
      min: 0,
      max: 0,
      currency: estimate.currency,
      note: estimate.note ?? `${threshold} 以上で送料無料`,
      freeShippingApplied: true,
    };
  }

  return {
    available: true,
    min: estimate.min,
    max: estimate.max,
    currency: estimate.currency,
    note: estimate.note,
    freeShippingApplied: false,
  };
}

export function calculateLandedPrice(
  effectivePrice: number,
  retailer: Retailer,
  destination: DestinationCountry,
  currency = "USD",
): LandedPriceBreakdown {
  const policy = resolveShippingPolicy(retailer);
  const shipping = estimateShipping(
    effectivePrice,
    policy,
    destination,
    currency,
  );

  if (!shipping.available || shipping.min == null || shipping.max == null) {
    return {
      effectivePrice,
      currency,
      shipping,
      landedMin: null,
      landedMax: null,
    };
  }

  return {
    effectivePrice,
    currency,
    shipping,
    landedMin: effectivePrice + shipping.min,
    landedMax: effectivePrice + shipping.max,
  };
}

export function shipsToDestination(
  retailer: Retailer,
  destination: DestinationCountry,
): boolean {
  return resolveShippingPolicy(retailer).ships_to.includes(destination);
}
