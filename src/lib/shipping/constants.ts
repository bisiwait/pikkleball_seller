import type { DestinationCountry } from "./types";

export const DESTINATION_COOKIE = "gearcompare_destination";

export const DESTINATION_OPTIONS: {
  value: DestinationCountry;
  label: string;
}[] = [
  { value: "JP", label: "日本" },
  { value: "US", label: "アメリカ" },
];

export const DEFAULT_DESTINATION: DestinationCountry = "JP";

export function parseDestinationCountry(
  value: string | undefined | null,
): DestinationCountry {
  if (value === "US" || value === "JP") return value;
  return DEFAULT_DESTINATION;
}
