/**
 * Shared Supabase admin client setup for server-side scripts and API routes.
 * Uses the Secret key (sb_secret_...) or Legacy service_role JWT — never Publishable key.
 */

import { createClient, type SupabaseClient } from "@supabase/supabase-js";

function resolveSupabaseUrl(): string {
  return (
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() ||
    process.env.SUPABASE_URL?.trim() ||
    ""
  );
}

export function resolveServiceRoleKey(): string {
  return (process.env.SUPABASE_SERVICE_ROLE_KEY || "").trim();
}

export function validateServiceRoleKey(key: string): void {
  if (!key) {
    throw new Error(
      "Missing SUPABASE_SERVICE_ROLE_KEY. Set the Secret key (sb_secret_...) or Legacy service_role JWT.",
    );
  }

  if (key.startsWith("sb_publishable_")) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is a Publishable key (sb_publishable_...). " +
        "Use the Secret key from Supabase Dashboard → API Keys → Secret keys, " +
        "or the Legacy service_role JWT from the Legacy tab.",
    );
  }

  const validPrefix =
    key.startsWith("sb_secret_") || key.startsWith("eyJ");

  if (!validPrefix) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY format is unrecognized. " +
        "Use sb_secret_... or Legacy service_role JWT (eyJ...).",
    );
  }
}

export function createAdminClient(): SupabaseClient {
  const url = resolveSupabaseUrl();
  const serviceRoleKey = resolveServiceRoleKey();

  if (!url) {
    throw new Error(
      "Missing Supabase URL. Set NEXT_PUBLIC_SUPABASE_URL or SUPABASE_URL.",
    );
  }

  if (!/^https?:\/\/.+/i.test(url)) {
    throw new Error(
      `Invalid Supabase URL: "${url}". Expected https://xxxx.supabase.co`,
    );
  }

  validateServiceRoleKey(serviceRoleKey);

  return createClient(url, serviceRoleKey, {
    auth: {
      autoRefreshToken: false,
      persistSession: false,
    },
  });
}
