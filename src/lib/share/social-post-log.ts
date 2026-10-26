import { createClient } from "@supabase/supabase-js";
import type { SiteMarket } from "@/lib/market/types";

export type SocialPlatform = "x" | "rss";

function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

  if (!url || !serviceRoleKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY",
    );
  }

  return createClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

export async function getPostedSlugs(
  market: SiteMarket,
  platform: SocialPlatform,
): Promise<Set<string>> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("social_posts")
      .select("gear_slug")
      .eq("market", market)
      .eq("platform", platform);

    if (error) {
      console.warn("[social_posts] read failed:", error.message);
      return new Set();
    }

    return new Set((data ?? []).map((row) => row.gear_slug));
  } catch {
    return new Set();
  }
}

export async function getLatestSocialPostSince(
  market: SiteMarket,
  platform: SocialPlatform,
  sinceIso: string,
): Promise<{ gearSlug: string; postText: string; postUrl: string } | null> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase
      .from("social_posts")
      .select("gear_slug, post_text, post_url")
      .eq("market", market)
      .eq("platform", platform)
      .gte("posted_at", sinceIso)
      .order("posted_at", { ascending: false })
      .limit(1)
      .maybeSingle();

    if (error || !data?.gear_slug || !data.post_text) return null;
    return {
      gearSlug: data.gear_slug,
      postText: data.post_text,
      postUrl: data.post_url ?? "",
    };
  } catch {
    return null;
  }
}

export async function logSocialPost(options: {
  gearSlug: string;
  market: SiteMarket;
  platform: SocialPlatform;
  postText: string;
  postUrl: string;
  externalPostId?: string | null;
}): Promise<void> {
  const supabase = createAdminClient();
  const { error } = await supabase.from("social_posts").upsert(
    {
      gear_slug: options.gearSlug,
      market: options.market,
      platform: options.platform,
      post_text: options.postText,
      post_url: options.postUrl,
      external_post_id: options.externalPostId ?? null,
      posted_at: new Date().toISOString(),
    },
    { onConflict: "gear_slug,market,platform" },
  );

  if (error) {
    throw new Error(`Failed to log social post: ${error.message}`);
  }
}

export async function clearOldestPostsIfNeeded(
  market: SiteMarket,
  platform: SocialPlatform,
  maxEntries = 200,
): Promise<void> {
  const supabase = createAdminClient();
  const { count, error: countError } = await supabase
    .from("social_posts")
    .select("*", { count: "exact", head: true })
    .eq("market", market)
    .eq("platform", platform);

  if (countError || count == null || count <= maxEntries) return;

  const { data: oldest } = await supabase
    .from("social_posts")
    .select("id")
    .eq("market", market)
    .eq("platform", platform)
    .order("posted_at", { ascending: true })
    .limit(count - maxEntries);

  if (!oldest?.length) return;

  await supabase
    .from("social_posts")
    .delete()
    .in(
      "id",
      oldest.map((row) => row.id),
    );
}
