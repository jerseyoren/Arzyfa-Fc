import Link from "next/link";
import { notFound } from "next/navigation";
import { AdminPageHeader, Card } from "@/components/admin/ui";
import { buttonClasses } from "@/components/ui/button";
import { requireAdmin } from "@/lib/auth/admin";
import { MATCH_EVENT_SELECT, getLogoLibrary, toMatchEvent, type MatchEventRow } from "@/lib/data/match-mapper";
import { defaultTeamColor, matchFormats, matchTitle } from "@/lib/match-format";
import { MatchForm } from "../match-form";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Edit pertandingan" };

export default async function EditMatchPage({ params }: PageProps<"/admin/pertandingan/[id]">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data }, logoLibrary] = await Promise.all([
    supabase.from("matches").select(MATCH_EVENT_SELECT).eq("id", id).maybeSingle(),
    getLogoLibrary(supabase),
  ]);
  if (!data) notFound();
  const event = toMatchEvent(data as unknown as MatchEventRow);
  const info = matchFormats[event.format];

  // Form shape: external formats put "Arzyfa FC" first; the order is set by arzyfaPosition
  const arzyfaTeam = event.teams.find((team) => team.isArzyfa);
  const toDraft = (team: (typeof event.teams)[number]) => ({
    name: team.name,
    color: team.color ?? defaultTeamColor(team.name) ?? "#6B7280",
    logoUrl: team.logoUrl,
  });
  const teamDrafts = info.internal
    ? event.teams.map(toDraft)
    : [{ name: "Arzyfa FC", color: "#FF6600" }, ...event.teams.filter((team) => !team.isArzyfa).map(toDraft)];

  // Two-team formats: total score per team, in display order
  const scores: [string, string] = ["", ""];
  if (event.teams.length === 2 && event.games.length > 0) {
    event.teams.forEach((team, index) => {
      const total = event.games.reduce(
        (sum, game) => sum + (game.homeTeamId === team.id ? game.homeScore : game.awayTeamId === team.id ? game.awayScore : 0),
        0,
      );
      scores[index] = String(total);
    });
  }

  return (
    <>
      <AdminPageHeader
        title={matchTitle(event.format, event.teams.map((team) => team.name))}
        description={info.label}
        back={{ href: `/admin/pertandingan?status=${event.status}`, label: "Daftar pertandingan" }}
        action={
          <div className="flex flex-wrap gap-2">
            {event.teams.length > 2 && (
              <Link href={`/admin/pertandingan/${event.id}/skor`} className={buttonClasses("primary")}>
                Skor & klasemen
              </Link>
            )}
            <Link href={`/admin/pertandingan/${event.id}/absensi`} className={buttonClasses("dark")}>
              Absensi pemain
            </Link>
          </div>
        }
      />
      <Card>
        <MatchForm
          matchId={event.id}
          logoLibrary={logoLibrary}
          defaults={{
            format: event.format,
            teams: teamDrafts,
            arzyfaPosition: arzyfaTeam?.position === 2 ? 2 : 1,
            matchDate: event.matchDate,
            startTime: event.startTime ?? "",
            endTime: event.endTime ?? "",
            venue: event.venue,
            competition: event.competition ?? "",
            playerQuota: event.playerQuota?.toString() ?? "",
            notes: event.notes ?? "",
            status: event.status,
            scores,
            hasGames: event.games.length > 0,
          }}
        />
      </Card>
    </>
  );
}
