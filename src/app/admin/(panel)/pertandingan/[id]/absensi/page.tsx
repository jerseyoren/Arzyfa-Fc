import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Card, EmptyState } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import { playerPhotoUrl } from "@/lib/supabase/server";
import type { FootballPosition } from "@/types/domain";
import { MATCH_SUMMARY_SELECT, MatchTabs, matchSummary } from "../../match-tabs";
import { AttendanceForm } from "./attendance-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Absensi" };

export default async function AttendancePage({ params }: PageProps<"/admin/pertandingan/[id]/absensi">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();

  const [{ data: match }, { data: members }, { data: attendance }] = await Promise.all([
    supabase.from("matches").select(MATCH_SUMMARY_SELECT).eq("id", id).maybeSingle(),
    supabase.from("profiles").select("id, display_name, member_code, position, photo_path, status").order("display_name"),
    supabase.from("match_attendance").select("profile_id, status").eq("match_id", id),
  ]);
  if (!match) notFound();

  const current = new Map((attendance ?? []).map((row) => [row.profile_id, row.status === "present"]));
  // Active members + anyone marked present (even if now inactive)
  const rows = (members ?? [])
    .filter((member) => member.status !== "inactive" || current.get(member.id))
    .map((member) => ({
      id: member.id,
      name: member.display_name,
      code: member.member_code,
      position: member.position as FootballPosition,
      photoUrl: playerPhotoUrl(member.photo_path),
      present: current.get(member.id) ?? false,
    }));

  return (
    <>
      <AdminPageHeader
        title="Absensi"
        description={matchSummary(match)}
        back={{ href: "/admin/pertandingan", label: "Daftar pertandingan" }}
      />
      <MatchTabs matchId={match.id} active="absensi" />

      {match.status !== "completed" && (
        <p className="mb-6 rounded-xl border border-amber-300 bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Pertandingan ini belum berstatus <strong>Selesai</strong>. Absensi boleh diisi sekarang, tapi baru dihitung ke ranking
          setelah status diubah ke Selesai.{" "}
          <Link href={`/admin/pertandingan/${match.id}`} className="font-semibold underline">
            Ubah status
          </Link>
        </p>
      )}

      {rows.length === 0 ? (
        <EmptyState>Belum ada member. <Link href="/admin/member/tambah" className="font-semibold text-night underline">Tambah member</Link> atau setujui pendaftaran dulu.</EmptyState>
      ) : (
        <Card>
          <AttendanceForm matchId={match.id} rows={rows} />
        </Card>
      )}
    </>
  );
}
