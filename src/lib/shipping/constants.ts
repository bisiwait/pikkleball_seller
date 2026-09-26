import type { SiteMarket } from "@/lib/market/types";
import type { DestinationCountry } from "./types";

export const DESTINATION_COOKIE = "gearcompare_destination";

export const DESTINATION_OPTIONS_JP: {
  value: DestinationCountry;
  label: string;
}[] = [
  { value: "JP", label: "日本" },
  { value: "US", label: "アメリカ" },
];

export const DESTINATION_OPTIONS_INTL: {
  value: DestinationCountry;
  label: string;
}[] = [
  { value: "US", label: "United States" },
  { value: "JP", label: "Japan" },
];

/** @deprecated Use getDestinationOptions(siteMarket) */
export const DESTINATION_OPTIONS = DESTINATION_OPTIONS_JP;

export function getDestinationOptions(market: SiteMarket) {
  return market === "jp" ? DESTINATION_OPTIONS_JP : DESTINATION_OPTIONS_INTL;
}

export const DEFAULT_DESTINATION: DestinationCountry = "JP";

export function parseDestinationCountry(
  value: string | undefined | null,
): DestinationCountry {
  if (value === "US" || value === "JP") return value;
  return DEFAULT_DESTINATION;
}
