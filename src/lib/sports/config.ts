import type { Sport } from "@/types/gear";

export type SportSlug = "pickleball" | "tennis" | "padel";

export interface SportConfig extends Sport {
  slug: SportSlug;
  /** Display label for gear category (e.g. "Paddle", "Racket") */
  gearLabel: string;
  enabled: boolean;
}

export const SPORTS: SportConfig[] = [
  {
    id: "pickleball",
    slug: "pickleball",
    name: "Pickleball",
    gearLabel: "Paddle",
    enabled: true,
  },
  {
    id: "tennis",
    slug: "tennis",
    name: "Tennis",
    gearLabel: "Racket",
    enabled: false,
  },
  {
    id: "padel",
    slug: "padel",
    name: "Padel",
    gearLabel: "Racket",
    enabled: false,
  },
];

export const SPORT_BY_SLUG = Object.fromEntries(
  SPORTS.map((sport) => [sport.slug, sport]),
) as Record<SportSlug, SportConfig>;

export const ENABLED_SPORTS = SPORTS.filter((sport) => sport.enabled);
