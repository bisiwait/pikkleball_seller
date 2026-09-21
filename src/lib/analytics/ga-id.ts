const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

/** Same-origin proxy base; keep path short/neutral to avoid filter-list matches. */
export const GA_TRANSPORT_PATH = "/vc";
export const GA_LOADER_PATH = "/vc/a.js";

export function getGaMeasurementId(): string | null {
  const value = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
  return GA_ID_PATTERN.test(value) ? value : null;
}

export function isGaDebugEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GA_DEBUG === "true";
}
