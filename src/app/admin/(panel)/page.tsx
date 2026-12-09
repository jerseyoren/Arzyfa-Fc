import Link from "next/link";
import { AdminPageHeader, Card, formatDate } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { matchTitle } from "@/lib/match-format";
import type { MatchFormat } from "@/types/domain";

const eventTitle = (match: { format: string; match_teams: unknown }) =>
  matchTitle(
    match.format as MatchFormat,
    ((match.match_teams ?? []) as Array<{ name: string; position: number }>).sort((a, b) => a.position - b.position).map((team) => team.name),
  );

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export default async function AdminOverviewPage() {
  const { supabase } = await requireAdmin();
  const today = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());

  const [pending, members, activeMembers, upcoming, nextMatches, needAttendance] = await Promise.all([
    supabase.from("registrations").select("id", { count: "exact", head: true }).eq("status", "pending"),
    supabase.from("profiles").select("id", { count: "exact", head: true }),
    supabase.from("profiles").select("id", { count: "exact", head: true }).in("status", ["approved", "active"]),
    supabase.from("matches").select("id", { count: "exact", head: true }).eq("status", "upcoming").gte("match_date", today),
    supabase.from("matches").select("id, format, match_date, venue, match_teams(name, position)").eq("status", "upcoming").gte("match_date", today).order("match_date").limit(3),
    // Completed matches without any attendance yet
    supabase.from("matches").select("id, format, match_date, match_teams(name, position), match_attendance(count)").eq("status", "completed").order("match_date", { ascending: false }).limit(20),
  ]);

  const missingAttendance = (needAttendance.data ?? []).filter(
    (match) => ((match.match_attendance as unknown as Array<{ count: number }>)?.[0]?.count ?? 0) === 0,
  );

  const stats = [
    { label: "Pendaftar menunggu", value: pending.count ?? 0, href: "/admin/pendaftaran", highlight: (pending.count ?? 0) > 0 },
    { label: "Member aktif", value: activeMembers.count ?? 0, href: "/admin/member" },
    { label: "Total member", value: members.count ?? 0, href: "/admin/member?status=semua" },
    { label: "Laga mendatang", value: upcoming.count ?? 0, href: "/admin/pertandingan" },
  ];

  return (
    <>
      <AdminPageHeader
        title="Ringkasan"
        description="Kelola pendaftaran, member, pertandingan, dan absensi Arzyfa FC."
        action={
          <Link href="/admin/pertandingan/baru" className={buttonClasses("primary")}>
            + Tambah pertandingan
          </Link>
        }
      />

      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            href={stat.href}
            className={`rounded-2xl border p-5 transition-colors hover:border-night/40 ${stat.highlight ? "border-brand bg-brand/10" : "border-paper-line bg-white"}`}
          >
            <p className="font-display text-5xl leading-none">{stat.value}</p>
            <p className="mt-2 text-sm text-mute">{stat.label}</p>
          </Link>
        ))}
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <Card title="Laga berikutnya">
          {(nextMatches.data ?? []).length === 0 ? (
            <p className="text-sm text-mute">Belum ada jadwal. Tambahkan pertandingan supaya tampil di situs.</p>
          ) : (
            <ul className="divide-y divide-paper-line">
              {(nextMatches.data ?? []).map((match) => (
                <li key={match.id}>
                  <Link href={`/admin/pertandingan/${match.id}`} className="flex justify-between gap-4 py-3 hover:text-brand-text">
                    <span className="font-semibold">{eventTitle(match)}</span>
                    <span className="text-sm text-mute">{formatDate(match.match_date)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card title="Absensi belum diisi">
          {missingAttendance.length === 0 ? (
            <p className="text-sm text-mute">Semua laga yang selesai sudah punya data absensi.</p>
          ) : (
            <>
              <p className="mb-2 text-sm text-mute">Ranking hanya menghitung kehadiran yang dikonfirmasi di sini.</p>
              <ul className="divide-y divide-paper-line">
                {missingAttendance.slice(0, 5).map((match) => (
                  <li key={match.id}>
                    <Link href={`/admin/pertandingan/${match.id}/absensi`} className="flex justify-between gap-4 py-3 hover:text-brand-text">
                      <span className="font-semibold">{eventTitle(match)}</span>
                      <span className="text-sm text-mute">{formatDate(match.match_date)}</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </Card>
      </div>
    </>
  );
}
