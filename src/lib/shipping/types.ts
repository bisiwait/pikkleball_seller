export type DestinationCountry = "JP" | "US";

export interface ShippingEstimate {
  min: number;
  max: number;
  currency: string;
  note?: string;
  free_over?: number;
}

export interface ShippingPolicy {
  ships_to: DestinationCountry[];
  estimates: Partial<Record<DestinationCountry, ShippingEstimate>>;
}

export interface ShippingEstimateResult {
  available: boolean;
  min: number | null;
  max: number | null;
  currency: string;
  note?: string;
  freeShippingApplied: boolean;
}

export interface LandedPriceBreakdown {
  effectivePrice: number;
  currency: string;
  shipping: ShippingEstimateResult;
  landedMin: number | null;
  landedMax: number | null;
}
