import { SPORT_BY_SLUG, type SportSlug } from "./config";

export {
  ENABLED_SPORTS,
  SPORT_BY_SLUG,
  SPORTS,
  type SportConfig,
  type SportSlug,
} from "./config";

export function isValidSportSlug(slug: string): slug is SportSlug {
  return slug in SPORT_BY_SLUG;
}

export function getSportBySlug(slug: string) {
  return isValidSportSlug(slug) ? SPORT_BY_SLUG[slug] : undefined;
}
