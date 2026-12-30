import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { MATCH_SUMMARY_SELECT, MatchTabs, matchSummary } from "../../match-tabs";
import { Doorprize } from "./doorprize";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Doorprize" };

export default async function DoorprizePage({ params }: PageProps<"/admin/pertandingan/[id]/doorprize">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: match }, { data: attendance }, { data: draws }] = await Promise.all([
    supabase.from("matches").select(MATCH_SUMMARY_SELECT).eq("id", id).maybeSingle(),
    supabase.from("match_attendance").select("profile_id, profiles(display_name)").eq("match_id", id).eq("status", "present"),
    supabase.from("doorprize_draws").select("id, profile_id, prize, profiles(display_name)").eq("match_id", id).order("drawn_at"),
  ]);
  if (!match) notFound();

  const winners = ((draws ?? []) as unknown as Array<{ id: string; profile_id: string; prize: string | null; profiles: { display_name: string } }>).map((row) => ({
    id: row.id,
    profileId: row.profile_id,
    name: row.profiles.display_name,
    prize: row.prize ?? "",
  }));
  const present = ((attendance ?? []) as unknown as Array<{ profile_id: string; profiles: { display_name: string } }>)
    .map((row) => ({ id: row.profile_id, name: row.profiles.display_name }))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));

  return (
    <>
      <AdminPageHeader title="Doorprize" description={matchSummary(match)} back={{ href: "/admin/pertandingan", label: "Daftar pertandingan" }} />
      <MatchTabs matchId={match.id} active="doorprize" />
      {present.length === 0 && (
        <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Belum ada yang ditandai hadir.{" "}
          <Link href={`/admin/pertandingan/${match.id}/absensi`} className="font-semibold underline">
            Isi absensi dulu
          </Link>
          , nama yang hadir otomatis masuk ke roda.
        </p>
      )}
      <Doorprize matchId={match.id} present={present} savedWinners={winners} />
    </>
  );
}
