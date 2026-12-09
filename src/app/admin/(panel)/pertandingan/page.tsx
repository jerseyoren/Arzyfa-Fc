import Link from "next/link";
import { AdminPageHeader, Badge, EmptyState, FilterTabs, formatDate } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { MATCH_EVENT_SELECT, toMatchEvent, type MatchEventRow } from "@/lib/data/match-mapper";
import { championOf, matchFormats, matchTitle } from "@/lib/match-format";
import { arzyfaOutcome, arzyfaPlacement, outcomeLabels } from "@/lib/results";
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
    .select(`${MATCH_EVENT_SELECT}, match_attendance(count)`)
    .eq("status", status)
    .order("match_date", { ascending: status === "upcoming" })
    .limit(300);
  const rows = (data ?? []) as unknown as Array<MatchEventRow & { match_attendance: Array<{ count: number }> }>;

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

      {rows.length === 0 ? (
        <EmptyState>Belum ada pertandingan berstatus “{statuses.find((item) => item.value === status)?.label}”.</EmptyState>
      ) : (
        <ul className="grid gap-3">
          {rows.map((row) => {
            const event = toMatchEvent(row);
            const format = matchFormats[event.format];
            const attendanceCount = row.match_attendance?.[0]?.count ?? 0;
            const outcome = arzyfaOutcome(event);
            const placement = arzyfaPlacement(event);
            const champion = event.teams.length > 2 ? championOf(event.teams, event.games) : null;
            const twoTeamScore =
              event.teams.length === 2 && event.games.length > 0
                ? event.teams
                    .map((team) => event.games.reduce((sum, game) => sum + (game.homeTeamId === team.id ? game.homeScore : game.awayTeamId === team.id ? game.awayScore : 0), 0))
                    .join("–")
                : null;

            return (
              <li key={event.id} className="flex flex-wrap items-center gap-4 rounded-2xl border border-paper-line bg-white p-4">
                <Link href={`/admin/pertandingan/${event.id}`} className="min-w-0 flex-1 hover:text-brand-text">
                  <p className="text-xs font-bold uppercase tracking-[0.14em] text-brand-text">
                    {format.label}
                    {event.competition ? ` · ${event.competition}` : ""}
                  </p>
                  <p className="font-semibold">
                    {matchTitle(event.format, event.teams.map((team) => team.name))}
                    {twoTeamScore && <span className="ml-2 font-display text-xl">{twoTeamScore}</span>}
                  </p>
                  <p className="text-sm text-mute">
                    {formatDate(event.matchDate)}
                    {event.startTime ? ` · ${event.startTime}` : ""} · {event.venue}
                    {champion ? ` · Juara: ${champion.name}` : ""}
                  </p>
                </Link>
                {outcome && <Badge tone={outcome === "win" ? "brand" : outcome === "loss" ? "danger" : "neutral"}>{outcomeLabels[outcome].long}</Badge>}
                {placement && <Badge tone={placement === 1 ? "brand" : "neutral"}>{placement === 1 ? "Juara" : `Posisi ${placement}`}</Badge>}
                {event.teams.length > 2 && (
                  <Link
                    href={`/admin/pertandingan/${event.id}/skor`}
                    className={`rounded-full px-3 py-1.5 text-xs font-bold ${event.games.length > 0 ? "bg-paper-2 text-night/70" : "bg-amber-50 text-amber-800"}`}
                  >
                    {event.games.length > 0 ? `Skor: ${event.games.length} laga` : "Isi skor"}
                  </Link>
                )}
                {status === "completed" && (
                  <Link
                    href={`/admin/pertandingan/${event.id}/absensi`}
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
