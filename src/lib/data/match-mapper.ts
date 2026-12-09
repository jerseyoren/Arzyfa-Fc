import type { SupabaseClient } from "@supabase/supabase-js";
import { teamLogoUrl } from "@/lib/supabase/server";
import type { MatchEvent, MatchFormat, MatchStatus } from "@/types/domain";

/** Columns fetched for one event, including its teams and games */
export const MATCH_EVENT_SELECT =
  "id, format, match_date, start_time, end_time, venue, competition, player_quota, notes, status, match_teams(id, name, is_arzyfa, position, logo_path, color), match_games(id, home_team_id, away_team_id, home_score, away_score, stage, game_order)";

export interface MatchEventRow {
  id: string;
  format: MatchFormat;
  match_date: string;
  start_time: string | null;
  end_time: string | null;
  venue: string;
  competition: string | null;
  player_quota: number | null;
  notes: string | null;
  status: MatchStatus;
  match_teams: Array<{ id: string; name: string; is_arzyfa: boolean; position: number; logo_path: string | null; color: string | null }> | null;
  match_games: Array<{
    id: string;
    home_team_id: string;
    away_team_id: string;
    home_score: number;
    away_score: number;
    stage: string | null;
    game_order: number;
  }> | null;
}

/** Logo library (all opponents that already have a logo) for the admin form */
export async function getLogoLibrary(supabase: SupabaseClient): Promise<Array<{ name: string; url: string }>> {
  const { data } = await supabase.from("team_logos").select("name, logo_path").order("name");
  return ((data ?? []) as Array<{ name: string; logo_path: string }>).map((row) => ({ name: row.name, url: teamLogoUrl(row.logo_path)! }));
}

export function toMatchEvent(row: MatchEventRow): MatchEvent {
  return {
    id: row.id,
    format: row.format,
    matchDate: row.match_date,
    startTime: row.start_time?.slice(0, 5) ?? undefined,
    endTime: row.end_time?.slice(0, 5) ?? undefined,
    venue: row.venue,
    competition: row.competition ?? undefined,
    playerQuota: row.player_quota ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status,
    teams: (row.match_teams ?? [])
      .map((team) => ({
        id: team.id,
        name: team.name,
        isArzyfa: team.is_arzyfa,
        position: team.position,
        logoUrl: teamLogoUrl(team.logo_path),
        color: team.color ?? undefined,
      }))
      .sort((a, b) => a.position - b.position),
    games: (row.match_games ?? [])
      .map((game) => ({
        id: game.id,
        homeTeamId: game.home_team_id,
        awayTeamId: game.away_team_id,
        homeScore: game.home_score,
        awayScore: game.away_score,
        stage: game.stage ?? undefined,
        order: game.game_order,
      }))
      .sort((a, b) => a.order - b.order),
  };
}
