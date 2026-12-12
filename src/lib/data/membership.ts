/**
 * Membership offer (categories, prices, payment methods) from the database.
 * Two versions:
 *  - getMembershipOffer(): cached, for the public page (refreshes when the admin saves)
 *  - loadMembershipOffer(client): straight from the database, for the server action / admin
 *    (the price billed is always the latest, never from cache)
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import { cacheLife, cacheTag } from "next/cache";
import type { MembershipCategory, MembershipOffer, PaymentMethod } from "@/lib/membership";
import { createPublicServerClient } from "@/lib/supabase/server";

export const MEMBERSHIP_CACHE_TAG = "membership";

type CategoryRow = {
  id: string;
  code: string;
  name: string;
  price: number;
  includes: string[];
  includes_jersey: boolean;
  is_renewal: boolean;
  active: boolean;
  sort_order: number;
};
type MethodRow = { code: string; label: string; fee_percent: number | string; fee_flat: number; active: boolean; sort_order: number };

export const toCategory = (row: CategoryRow): MembershipCategory => ({
  id: row.id,
  code: row.code,
  name: row.name,
  price: row.price,
  includes: row.includes ?? [],
  includesJersey: row.includes_jersey,
  isRenewal: row.is_renewal,
  active: row.active,
  sortOrder: row.sort_order,
});

export const toMethod = (row: MethodRow): PaymentMethod => ({
  code: row.code,
  label: row.label,
  feePercent: Number(row.fee_percent),
  feeFlat: row.fee_flat,
  active: row.active,
  sortOrder: row.sort_order,
});

const CATEGORY_SELECT = "id, code, name, price, includes, includes_jersey, is_renewal, active, sort_order";
const METHOD_SELECT = "code, label, fee_percent, fee_flat, active, sort_order";

/** Only active categories & methods (what the public sees), unless includeInactive (admin). */
export async function loadMembershipOffer(supabase: SupabaseClient, includeInactive = false): Promise<MembershipOffer | null> {
  let categoriesQuery = supabase.from("membership_categories").select(CATEGORY_SELECT).order("sort_order").order("name");
  let methodsQuery = supabase.from("payment_methods").select(METHOD_SELECT).order("sort_order");
  if (!includeInactive) {
    categoriesQuery = categoriesQuery.eq("active", true);
    methodsQuery = methodsQuery.eq("active", true);
  }
  const [settings, categories, methods] = await Promise.all([
    supabase.from("membership_settings").select("season, registration_open, terms").maybeSingle(),
    categoriesQuery,
    methodsQuery,
  ]);
  const error = settings.error ?? categories.error ?? methods.error;
  if (error || !settings.data) {
    console.error("[membership] load failed:", error?.message ?? "settings row missing");
    return null;
  }
  return {
    settings: { season: settings.data.season, registrationOpen: settings.data.registration_open, terms: settings.data.terms ?? [] },
    categories: ((categories.data ?? []) as CategoryRow[]).map(toCategory),
    methods: ((methods.data ?? []) as MethodRow[]).map(toMethod),
  };
}

export async function getMembershipOffer(): Promise<MembershipOffer | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(MEMBERSHIP_CACHE_TAG);
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  return loadMembershipOffer(supabase);
}
