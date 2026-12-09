import Link from "next/link";
import { AdminPageHeader, Badge, EmptyState, FilterTabs, formatDate } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { getOutcome, outcomeLabels } from "@/lib/results";
import type { MatchStatus } from "@/types/domain";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Pertandingan" };

const statuses: Array<{ value: MatchStatus; label: string }> = [
  { value: "upcoming", label: "Akan datang" },
  { value: "completed", label: "Selesai" },
  { value: "cancelled", label: "Dibatalkan" },
];

export default async function MatchesPage({ searchParams }: PageProps<"/admin/pertandingan">) {
  const { supabase } = await requireAdmin();
  const params = await searchParams;
  const status = statuses.find((item) => item.value === params.status)?.value ?? "upcoming";

  const { data } = await supabase
    .from("matches")
    .select("id, opponent_name, match_date, start_time, venue, match_type, competition, status, is_home, goals_for, goals_against, match_attendance(count)")
    .eq("status", status)
    .order("match_date", { ascending: status === "upcoming" })
    .limit(300);
  const matches = data ?? [];

  return (
    <>
      <AdminPageHeader
        title="Pertandingan"
        description="Jadwal, hasil, dan absensi. Perubahan langsung tampil di situs."
        action={
          <Link href="/admin/pertandingan/baru" className={buttonClasses("primary")}>
            + Tambah pertandingan
          </Link>
        }
      />
      <FilterTabs active={status} items={statuses.map((item) => ({ value: item.value, label: item.label, href: `/admin/pertandingan?status=${item.value}` }))} />

      {matches.length === 0 ? (
        <EmptyState>Belum ada pertandingan berstatus “{statuses.find((item) => item.value === status)?.label}”.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {matches.map((match) => {
            const attendanceCount = (match.match_attendance as unknown as Array<{ count: number }>)?.[0]?.count ?? 0;
            const hasScore = match.goals_for !== null && match.goals_against !== null;
            const outcome = hasScore ? getOutcome({ goalsFor: match.goals_for!, goalsAgainst: match.goals_against! }) : null;
            const score = hasScore ? (match.is_home ? `${match.goals_for}–${match.goals_against}` : `${match.goals_against}–${match.goals_for}`) : null;
            return (
              <li key={match.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-paper-line bg-white p-4">
                <Link href={`/admin/pertandingan/${match.id}`} className="min-w-0 flex-1 hover:text-brand-text">
                  <p className="font-semibold">
                    {match.is_home ? `Arzyfa FC vs ${match.opponent_name}` : `${match.opponent_name} vs Arzyfa FC`}
                    {score && <span className="ml-2 font-display text-xl">{score}</span>}
                  </p>
                  <p className="text-sm text-mute">
                    {formatDate(match.match_date)}
                    {match.start_time ? ` · ${match.start_time.slice(0, 5)}` : ""} · {match.venue} · {match.competition ?? match.match_type}
                  </p>
                </Link>
                {outcome && <Badge tone={outcome === "win" ? "brand" : outcome === "loss" ? "danger" : "neutral"}>{outcomeLabels[outcome].long}</Badge>}
                {status === "completed" && (
                  <Link
                    href={`/admin/pertandingan/${match.id}/absensi`}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${attendanceCount > 0 ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-800"}`}
                  >
                    {attendanceCount > 0 ? `Absensi: ${attendanceCount}` : "Isi absensi"}
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </>
  );
}
