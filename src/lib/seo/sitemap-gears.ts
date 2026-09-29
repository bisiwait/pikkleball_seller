import "server-only";
import { createAdminClient } from "@/lib/supabase/admin";

export type SitemapGearRow = {
  slug: string;
  created_at: string | null;
};

export async function fetchPickleballSitemapGears(): Promise<SitemapGearRow[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("gears")
    .select("slug, created_at")
    .eq("sport_id", "pickleball")
    .order("brand")
    .order("model");

  return data ?? [];
}
