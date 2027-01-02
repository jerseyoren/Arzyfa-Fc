import "server-only";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { getSupabaseConfig } from "@/lib/supabase/server";

/**
 * Supabase with the SECRET key. Bypasses RLS, so it is used only to read one registration and
 * record its payment. The database limits this key to the payment columns (see the migration).
 * null if the key is not set.
 */
export function createPaymentClient(): SupabaseClient | null {
  const config = getSupabaseConfig();
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim();
  if (!config || !key) return null;
  return createClient(config.url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: {
      // React reuses identical GET requests within one page render, which would show the status from
      // before it was updated. A request with its own signal is always sent.
      fetch: (input, init) => fetch(input, { ...init, cache: "no-store", signal: init?.signal ?? new AbortController().signal }),
    },
  });
}
