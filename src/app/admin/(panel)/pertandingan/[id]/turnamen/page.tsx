import { notFound } from "next/navigation";
import { AdminPageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth/admin";
import type { TournamentGame, TournamentPlayer, TournamentResults } from "@/lib/tournament";
import { MATCH_SUMMARY_SELECT, MatchTabs, matchSummary } from "../../match-tabs";
import { NewTournament } from "./new-tournament";
import { TournamentEditor } from "./tournament-editor";

// Admin pages check the login on every request: allowed to wait (not instant).
export const instant = false;

export const metadata = { title: "Turnamen" };

export default async function MatchTournamentsPage({ params }: PageProps<"/admin/pertandingan/[id]/turnamen">) {
  const { id } = await params;
  const { supabase } = await requireAdmin();
  const [{ data: match }, { data: attendance }, { data: tournaments }] = await Promise.all([
    supabase.from("matches").select(MATCH_SUMMARY_SELECT).eq("id", id).maybeSingle(),
    supabase.from("match_attendance").select("profile_id, profiles(display_name)").eq("match_id", id).eq("status", "present"),
    supabase.from("esports_tournaments").select("id, name, game, players, results").eq("match_id", id).order("created_at", { ascending: false }),
  ]);
  if (!match) notFound();

  const present = ((attendance ?? []) as unknown as Array<{ profile_id: string; profiles: { display_name: string } }>)
    .map((row) => ({ id: row.profile_id, name: row.profiles.display_name }))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
  const rows = (tournaments ?? []) as Array<{ id: string; name: string; game: TournamentGame; players: TournamentPlayer[]; results: TournamentResults }>;

  return (
    <>
      <AdminPageHeader title="Turnamen" description={matchSummary(match)} back={{ href: "/admin/pertandingan", label: "Daftar pertandingan" }} />
      <MatchTabs matchId={match.id} active="turnamen" />
      <div className="grid grid-cols-1 gap-6">
        {rows.map((row) => (
          <TournamentEditor key={row.id} id={row.id} name={row.name} game={row.game} players={row.players.map((player) => player.name)} results={row.results} />
        ))}
        <NewTournament key={rows.length} matchId={match.id} present={present} startOpen={rows.length === 0} />
      </div>
    </>
  );
}
