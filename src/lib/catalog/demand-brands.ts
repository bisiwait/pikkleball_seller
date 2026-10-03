/** Brands Japanese shoppers search for first. Lower rank is shown earlier. */
const DEMAND_BRANDS = [
  "joola",
  "selkirk",
  "six zero",
  "diadem",
  "head",
  "wilson",
  "paddletek",
  "gearbox",
] as const;

const SECONDARY_LISTING =
  /tropical|edition|limited|monopoly|summer|mellow|seafoam|ultraviolet|badger|\bvice\b/i;

export function demandBrandRank(brand: string): number {
  const key = brand.trim().toLowerCase();
  const index = DEMAND_BRANDS.findIndex(
    (name) => key === name || key.startsWith(`${name} `),
  );
  return index === -1 ? DEMAND_BRANDS.length : index;
}

/** Colorways and special editions sit behind the main model of the same brand. */
export function isSecondaryListing(model: string): boolean {
  return SECONDARY_LISTING.test(model);
}
