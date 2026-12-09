import { redirect } from "next/navigation";
import { connection } from "next/server";
import { cache } from "react";
import { createSessionClient } from "@/lib/supabase/server";
import type { UserRole } from "@/types/domain";

/**
 * Admin access check (on the server, for every admin page and action).
 * Not logged in, or not an admin → back to the login page.
 * The database ALSO checks permissions (RLS), so this isn't the only line of defense.
 *
 * cache(): within one request, the check runs only once even if called from several places.
 */
export const requireAdmin = cache(async () => {
  // Admin pages always render fresh per request (never prerendered), so the current time etc. is safe to use
  await connection();
  const supabase = await createSessionClient();
  const { data: userData } = await supabase.auth.getUser();
  const user = userData.user;
  if (!user) redirect("/admin/masuk");

  const { data: roleRows } = await supabase.from("user_roles").select("role").eq("user_id", user.id);
  const roles = (roleRows ?? []).map((row) => row.role as UserRole);
  if (!roles.includes("admin") && !roles.includes("super_admin")) redirect("/admin/masuk");

  return { supabase, user: { id: user.id, email: user.email ?? "" }, roles };
});
