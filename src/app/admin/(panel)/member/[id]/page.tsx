import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Badge, Card, formatDate } from "@/components/admin/ui";
import { Avatar } from "@/components/ui/primitives";
import { requireAdmin } from "@/lib/auth/admin";
import { memberStatusLabels } from "@/lib/labels";
import { playerPhotoUrl } from "@/lib/supabase/server";
import { matchTitle } from "@/lib/match-format";
import type { MatchFormat, MemberStatus } from "@/types/domain";
import { MemberForm } from "./member-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Detail member" };

export default async function MemberDetailPage({ params, searchParams }: PageProps<"/admin/member/[id]">) {
  const { id } = await params;
  const { baru } = await searchParams;
  const { supabase } = await requireAdmin();

  const [{ data: profile }, { data: contact }, { data: attendance }] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", id).maybeSingle(),
    supabase.from("member_contacts").select("*").eq("profile_id", id).maybeSingle(),
    supabase
      .from("match_attendance")
      .select("status, matches(id, format, match_date, status, match_teams(name, position))")
      .eq("profile_id", id)
      .order("confirmed_at", { ascending: false })
      .limit(100),
  ]);
  if (!profile) notFound();

  type AttendanceRow = { status: "present" | "absent"; matches: { id: string; format: MatchFormat; match_date: string; status: string; match_teams: Array<{ name: string; position: number }> } | null };
  const history = ((attendance ?? []) as unknown as AttendanceRow[])
    .filter((row) => row.matches)
    .sort((a, b) => b.matches!.match_date.localeCompare(a.matches!.match_date));
  const presentCount = history.filter((row) => row.status === "present" && row.matches?.status === "completed").length;

  return (
    <>
      <AdminPageHeader
        title={profile.display_name}
        back={{ href: "/admin/member", label: "Daftar member" }}
        action={
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm">{profile.member_code}</span>
            <Badge tone={profile.status === "inactive" ? "neutral" : "success"}>{memberStatusLabels[profile.status as MemberStatus]}</Badge>
          </div>
        }
      />

      {baru && (
        <p role="status" className="mb-6 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800">
          Member ditambahkan dengan nomor {profile.member_code}.
          {baru === "foto-gagal" && " Fotonya belum berhasil disimpan, coba unggah lagi di bawah."}{" "}
          <Link href="/admin/member/tambah" className="font-semibold underline">
            Tambah lagi
          </Link>
        </p>
      )}

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <Card title="Data member">
          <div className="mb-6 flex items-center gap-4">
            <Avatar name={profile.display_name} photoUrl={playerPhotoUrl(profile.photo_path)} size="lg" className="rounded-2xl" />
            <div className="text-sm text-mute">
              <p>Profil publik:</p>
              {profile.is_public && profile.status !== "inactive" ? (
                <Link href={`/pemain/${profile.slug}`} target="_blank" className="font-semibold text-night underline underline-offset-4">
                  /pemain/{profile.slug} ↗
                </Link>
              ) : (
                <p className="font-semibold text-night">Disembunyikan</p>
              )}
            </div>
          </div>
          <MemberForm
            profileId={profile.id}
            defaults={{
              displayName: profile.display_name,
              position: profile.position,
              dominantFoot: profile.dominant_foot,
              status: profile.status,
              isPublic: profile.is_public,
              fullName: contact?.full_name ?? "",
              whatsapp: contact?.whatsapp ? `0${contact.whatsapp.slice(2)}` : "",
              birthDate: contact?.birth_date ?? "",
              city: contact?.city ?? "",
            }}
          />
        </Card>

        <Card title="Riwayat kehadiran">
          <p className="mb-3 text-sm text-mute">
            Total hadir di laga selesai: <strong className="text-night">{presentCount}</strong>
          </p>
          {history.length === 0 ? (
            <p className="text-sm text-mute">Belum ada catatan kehadiran.</p>
          ) : (
            <ul className="divide-y divide-paper-line">
              {history.map((row) => (
                <li key={row.matches!.id} className="flex items-center justify-between gap-3 py-2.5 text-sm">
                  <Link href={`/admin/pertandingan/${row.matches!.id}/absensi`} className="min-w-0 hover:text-brand-text">
                    <span className="block truncate font-semibold">{matchTitle(row.matches!.format, [...(row.matches!.match_teams ?? [])].sort((a, b) => a.position - b.position).map((team) => team.name))}</span>
                    <span className="text-mute">{formatDate(row.matches!.match_date)}</span>
                  </Link>
                  <Badge tone={row.status === "present" ? "success" : "neutral"}>{row.status === "present" ? "Hadir" : "Tidak hadir"}</Badge>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
