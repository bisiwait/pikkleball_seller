import {
  isPickleballPaddleGear,
  type PaddleListingInput,
} from "@/lib/catalog/paddle-listing";

/**
 * Whether `/pickleball/[slug]` returns 200 (not `notFound()`).
 * Must match `fetchGearBySlugForMarket` after a DB row is found.
 */
export function isIndexablePickleballProductPage(
  input: PaddleListingInput,
): boolean {
  return isPickleballPaddleGear(input);
}