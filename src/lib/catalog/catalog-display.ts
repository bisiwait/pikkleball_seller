/** Initial SSR cards on /pickleball to keep first-view HTML smaller. */
export const CATALOG_INITIAL_VISIBLE = 12;

export function isCatalogViewAll(
  params: Record<string, string | string[] | undefined>,
): boolean {
  const raw = params.view;
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "all";
}

export function catalogHasActiveFilters(
  params: Record<string, string | string[] | undefined>,
): boolean {
  const keys = Object.keys(params).filter(
    (key) => key !== "view" && key !== "sort",
  );
  return keys.length > 0;
}