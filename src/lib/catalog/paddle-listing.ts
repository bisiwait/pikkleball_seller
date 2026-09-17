/**
 * Catalog visibility rules — hide apparel, bags, and accessories; keep paddles.
 */

export interface PaddleListingInput {
  brand: string;
  model: string;
  slug: string;
  specs?: Record<string, unknown> | null;
}

/** Products that should never appear on the paddle comparison catalog. */
const NON_PADDLE_PATTERNS: RegExp[] = [
  /\btable\s*tennis\b/i,
  /\bping\s*pong\b/i,
  /\b(t[- ]?shirt|sport\s+shirt|shirt\b|tee\b|hoodie|shorts|jacket|sock|apparel|clothing|turtleneck|quarter-zip|long\s+sleeve)\b/i,
  /\b(backpack|duffel|tote\s+bag|gear\s+bag|pro\s+tour\s+bag)\b/i,
  /\bpickleball\s+bag\b/i,
  /\b(grip\s+tape|overgrip|edge\s+guard\s+tape|weight\s+tape)\b/i,
  /\b(pickleball\s+balls?\b|ball\s+(pack|tube|set|bucket|case))\b/i,
  /\bball\s*case\b/i,
  /\bteam\s+ball\b/i,
  /\b(sticker|keychain|key\s+chain|plushie|ornament|membership)\b/i,
  /\b(net|court\s+line|ball\s+machine)\b/i,
  /\b(shoe|sneaker|hat\b|cap\b)\b/i,
  /\b(gift\s+card|package\s+protection|onward)\b/i,
  /\b(starter\s+kit|teacher\s+bundle|monopoly\s+board)\b/i,
  /\bpickleball\s+pack\b/i,
  /\bpickleball\s+bundle\b/i,
  /\bpeople\s+of\s+pickleball\b/i,
  /\blimited\s+edition\s+bundle\b/i,
  /\bhero\s+starter\s+kit\b/i,
  /\bcleaning\s+block\b/i,
  /\boptimization\s+kit\b/i,
  /\bcomplete\s+set\s*\(\s*2\s+paddles\s*\)/i,
  /\bwarranty\s+paddle\b/i,
];

function listingText(input: PaddleListingInput): string {
  return `${input.brand} ${input.model} ${input.slug}`.toLowerCase();
}

function isPaddleSoldWithCover(model: string): boolean {
  return (
    /\bincludes?\s+paddle\s+cover\b/i.test(model) &&
    /\d+(?:\.\d+)?\s*mm/i.test(model)
  );
}

function matchesNonPaddlePattern(text: string, model: string): boolean {
  for (const pattern of NON_PADDLE_PATTERNS) {
    if (!pattern.test(text)) continue;
    if (isPaddleSoldWithCover(model)) continue;
    return true;
  }
  return false;
}

function specThickness(specs: Record<string, unknown> | null | undefined): number | null {
  const value = specs?.thickness_mm;
  return typeof value === "number" && Number.isFinite(value) ? value : null;
}

function thicknessFromText(text: string): number | null {
  const match = text.match(/(\d+(?:\.\d+)?)\s*mm\b/i);
  if (!match) return null;
  const value = Number(match[1]);
  return Number.isFinite(value) ? value : null;
}

export function isPickleballPaddleGear(input: PaddleListingInput): boolean {
  const text = listingText(input);

  if (matchesNonPaddlePattern(text, input.model)) {
    return false;
  }

  const thickness = specThickness(input.specs) ?? thicknessFromText(input.model);
  if (thickness != null && thickness < 10) {
    return false;
  }

  return true;
}
