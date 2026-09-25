export const MAX_COMPARE_ITEMS = 3;
const STORAGE_KEY = "pbprice-compare-v1";

export interface CompareItem {
  slug: string;
  brand: string;
  model: string;
}

export function buildCompareUrl(slugs: string[]): string {
  const unique = [...new Set(slugs.filter(Boolean))].slice(0, MAX_COMPARE_ITEMS);
  if (unique.length < 2) return "/pickleball/compare";
  return `/pickleball/compare?slugs=${unique.join(",")}`;
}

function isCompareItem(value: unknown): value is CompareItem {
  if (!value || typeof value !== "object") return false;
  const item = value as Record<string, unknown>;
  return (
    typeof item.slug === "string" &&
    item.slug.length > 0 &&
    typeof item.brand === "string" &&
    typeof item.model === "string"
  );
}

export function readCompareItems(): CompareItem[] {
  if (typeof window === "undefined") return [];

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];

    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];

    const items: CompareItem[] = [];
    const seen = new Set<string>();

    for (const value of parsed) {
      if (!isCompareItem(value) || seen.has(value.slug)) continue;
      seen.add(value.slug);
      items.push(value);
      if (items.length >= MAX_COMPARE_ITEMS) break;
    }

    return items;
  } catch {
    return [];
  }
}

export function writeCompareItems(items: CompareItem[]): CompareItem[] {
  const normalized = items.slice(0, MAX_COMPARE_ITEMS);

  if (typeof window !== "undefined") {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(normalized));
    window.dispatchEvent(new CustomEvent("pbprice-compare-change"));
  }

  return normalized;
}

export function addCompareItem(item: CompareItem, current: CompareItem[]): {
  items: CompareItem[];
  added: boolean;
  reason?: "duplicate" | "full";
} {
  if (current.some((existing) => existing.slug === item.slug)) {
    return { items: current, added: false, reason: "duplicate" };
  }

  if (current.length >= MAX_COMPARE_ITEMS) {
    return { items: current, added: false, reason: "full" };
  }

  return {
    items: writeCompareItems([...current, item]),
    added: true,
  };
}

export function removeCompareItem(
  slug: string,
  current: CompareItem[],
): CompareItem[] {
  return writeCompareItems(current.filter((item) => item.slug !== slug));
}

export function clearCompareItems(): CompareItem[] {
  return writeCompareItems([]);
}
