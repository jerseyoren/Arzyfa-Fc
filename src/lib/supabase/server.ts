import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

/**
 * Supabase connections for the server.
 * All use the PUBLIC key (publishable). What can be read or changed is decided by
 * Row Level Security in the database: as a visitor (no login) or as the logged-in admin.
 * There is no "secret key" here at all.
 */
export function getSupabaseConfig(): { url: string; key: string } | null {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  const key = (process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY)?.trim();
  return url && key ? { url, key } : null;
}

export function isSupabaseConfigured(): boolean {
  return getSupabaseConfig() !== null;
}

/** As a public visitor (no cookies). Safe inside 'use cache'. null if not configured yet. */
export function createPublicServerClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  if (!config) return null;
  return createClient(config.url, config.key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}

/** As the logged-in user (reads the session cookie). Only for the admin area and its actions. */
export async function createSessionClient(): Promise<SupabaseClient> {
  const config = getSupabaseConfig();
  if (!config) throw new Error("Supabase belum dikonfigurasi (NEXT_PUBLIC_SUPABASE_URL / PUBLISHABLE_KEY).");
  const cookieStore = await cookies();
  return createServerClient(config.url, config.key, {
    cookies: {
      getAll: () => cookieStore.getAll(),
      setAll: (cookiesToSet) => {
        try {
          for (const { name, value, options } of cookiesToSet) cookieStore.set(name, value, options);
        } catch {
          // Called from a Server Component (cookies can't be written): the session is refreshed in the proxy.
        }
      },
    },
  });
}

/** Public URL of a player photo (public player-photos bucket). */
export function playerPhotoUrl(path: string | null | undefined): string | undefined {
  const config = getSupabaseConfig();
  if (!config || !path) return undefined;
  return `${config.url}/storage/v1/object/public/player-photos/${path}`;
}

/** Public URL of an opponent logo (public team-logos bucket). */
export function teamLogoUrl(path: string | null | undefined): string | undefined {
  const config = getSupabaseConfig();
  if (!config || !path) return undefined;
  return `${config.url}/storage/v1/object/public/team-logos/${path}`;
}
