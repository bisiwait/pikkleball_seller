import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";
import { isIndexablePickleballProductPage } from "@/lib/seo/indexable-product";

export type SitemapGearRow = {
  slug: string;
  created_at: string | null;
};

export async function fetchPickleballSitemapGears(): Promise<SitemapGearRow[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("gears")
    .select("slug, created_at, brand, model, specs")
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  if (error) {
    console.error("Failed to fetch sitemap gears:", error.message);
    return [];
  }

  return (data ?? [])
    .filter((row) =>
      isIndexablePickleballProductPage({
        brand: String(row.brand ?? ""),
        model: String(row.model ?? ""),
        slug: String(row.slug ?? ""),
        specs: (row.specs as Record<string, unknown> | null) ?? null,
      }),
    )
    .map((row) => ({
      slug: String(row.slug),
      created_at: row.created_at ?? null,
    }));
}