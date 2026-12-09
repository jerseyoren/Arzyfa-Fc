import { createClient, type SupabaseClient } from "@supabase/supabase-js";

/**
 * Supabase connection for the server.
 * Uses the PUBLIC key (publishable/anon): its permissions are limited by the
 * database's Row Level Security, so it can only do what visitors are allowed to do
 * (e.g. submit a registration), never read member data.
 */
export function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** null if Supabase isn't configured yet (the site runs in trial mode). */
export function createPublicServerClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
