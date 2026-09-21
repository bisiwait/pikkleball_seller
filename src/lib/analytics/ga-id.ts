const GA_ID_PATTERN = /^G-[A-Z0-9]+$/;

/** Same-origin proxy path so ad blockers do not block google-analytics.com. */
export const GA_TRANSPORT_PATH = "/analytics";

export function getGaMeasurementId(): string | null {
  const value = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";
  return GA_ID_PATTERN.test(value) ? value : null;
}

export function isGaDebugEnabled(): boolean {
  return process.env.NEXT_PUBLIC_GA_DEBUG === "true";
}
