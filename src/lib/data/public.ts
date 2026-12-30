/**
 * Data for PUBLIC pages, straight from Supabase.
 *
 * Everything is cached ('use cache') so the site stays fast,
 * and tagged (cacheTag) so it refreshes as soon as an admin
 * saves a change (see updateTag in src/app/admin/actions.ts).
 */
import { cacheLife, cacheTag } from "next/cache";
import { createPublicServerClient, playerPhotoUrl } from "@/lib/supabase/server";
import type { AttendedMatch, FootballPosition, MatchEvent, PlayerSeason, PublicPlayer, RankedRow, RankedRowWithMatches } from "@/types/domain";
import type { TournamentGame, TournamentResults } from "@/lib/tournament";
import { MATCH_EVENT_SELECT, toMatchEvent, type MatchEventRow } from "./match-mapper";

export const CACHE_TAGS = {
  matches: "matches",
  players: "players",
  ranking: "ranking",
  tournaments: "tournaments",
} as const;

function logError(where: string, error: { message: string } | null) {
  if (error) console.error(`[data:${where}]`, error.message);
}

/** Today's date in WIB, "YYYY-MM-DD" */
function todayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

type PlayerRow = { id: string; slug: string; display_name: string; position: FootballPosition; photo_path: string | null; member_code?: string };

function toPublicPlayer(row: PlayerRow): PublicPlayer {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    position: row.position,
    photoUrl: playerPhotoUrl(row.photo_path),
    memberCode: row.member_code,
  };
}

/** Completed events that have scores, newest first (vs outside teams and internal). */
export async function getRecentResults(limit = 12): Promise<MatchEvent[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.matches);
  const supabase = createPublicServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_EVENT_SELECT)
    .eq("status", "completed")
    .order("match_date", { ascending: false })
    .limit(limit * 2);
  logError("results", error);

  return ((data ?? []) as unknown as MatchEventRow[])
    .map(toMatchEvent)
    .filter((event) => event.games.length > 0)
    .slice(0, limit);
}

export async function getUpcomingMatches(limit = 6): Promise<MatchEvent[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.matches);
  const supabase = createPublicServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("matches")
    .select(MATCH_EVENT_SELECT)
    .eq("status", "upcoming")
    .gte("match_date", todayInJakarta())
    .order("match_date", { ascending: true })
    .order("start_time", { ascending: true })
    .limit(limit);
  logError("upcoming", error);

  return ((data ?? []) as unknown as MatchEventRow[]).map(toMatchEvent);
}

export async function getRankingYears(): Promise<number[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.ranking);
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("ranking_years");
  logError("ranking_years", error);
  return ((data ?? []) as number[]).map(Number);
}

export async function getLeaderboard(year: number): Promise<RankedRow[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.ranking, CACHE_TAGS.players);
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("annual_leaderboard", { p_year: year });
  logError("leaderboard", error);
  return ((data ?? []) as Array<PlayerRow & { rank: number; profile_id: string; total: number }>).map((row) => ({
    rank: Number(row.rank),
    total: Number(row.total),
    player: toPublicPlayer({ ...row, id: row.profile_id }),
  }));
}

export async function getPublicPlayers(): Promise<PublicPlayer[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.players);
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase
    .from("profiles")
    .select("id, slug, display_name, position, photo_path, member_code")
    .order("display_name");
  logError("players", error);
  return (data ?? []).map(toPublicPlayer);
}

export async function getPlayerBySlug(slug: string): Promise<PublicPlayer | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.players);
  const supabase = createPublicServerClient();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("profiles")
    .select("id, slug, display_name, position, photo_path")
    .eq("slug", slug)
    .maybeSingle();
  logError("player", error);
  return data ? toPublicPlayer(data) : null;
}

type AttendedRow = { match_id: string; match_date: string; format: AttendedMatch["format"]; teams: string[]; venue: string };

const toAttendedMatch = (row: AttendedRow): AttendedMatch => ({
  id: row.match_id,
  matchDate: row.match_date,
  format: row.format,
  teams: row.teams ?? [],
  venue: row.venue,
});

/** Ranking for one year, each player with the matches they attended (newest first). */
export async function getRankingWithMatches(year: number): Promise<RankedRowWithMatches[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.ranking, CACHE_TAGS.players, CACHE_TAGS.matches);
  const rows = await getLeaderboard(year);
  const supabase = createPublicServerClient();
  if (!supabase || rows.length === 0) return [];

  // The API returns at most 1,000 rows per call, so read page by page
  const matches = new Map<string, AttendedMatch[]>();
  const pageSize = 1000;
  for (let from = 0; ; from += pageSize) {
    const { data, error } = await supabase.rpc("season_attendance", { p_year: year }).range(from, from + pageSize - 1);
    logError("season_attendance", error);
    const page = (data ?? []) as Array<AttendedRow & { profile_id: string }>;
    for (const row of page) matches.set(row.profile_id, [...(matches.get(row.profile_id) ?? []), toAttendedMatch(row)]);
    if (page.length < pageSize) break;
  }
  return rows.map((row) => ({ ...row, matches: matches.get(row.player.id) ?? [] }));
}

/** Attendance per year + recent matches attended. Computed from match_attendance in the database. */
export async function getPlayerHistory(playerId: string): Promise<{ seasons: PlayerSeason[]; recentMatches: AttendedMatch[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.ranking, CACHE_TAGS.matches, CACHE_TAGS.players);
  const supabase = createPublicServerClient();
  if (!supabase) return { seasons: [], recentMatches: [] };

  const years = await getRankingYears();
  const seasons: PlayerSeason[] = [];
  for (const year of years) {
    const row = (await getLeaderboard(year)).find((entry) => entry.player.id === playerId);
    if (!row) continue;
    const { count } = await supabase
      .from("matches")
      .select("id", { count: "exact", head: true })
      .eq("status", "completed")
      .gte("match_date", `${year}-01-01`)
      .lt("match_date", `${year + 1}-01-01`);
    seasons.push({ year, total: row.total, rank: row.rank, playedMatches: count ?? 0 });
  }

  const { data, error } = await supabase.rpc("player_recent_matches", { p_profile_id: playerId, p_limit: 6 });
  logError("player_recent_matches", error);
  const recentMatches = ((data ?? []) as AttendedRow[]).map(toAttendedMatch);

  return { seasons, recentMatches };
}

export interface PublicTournament {
  id: string;
  name: string;
  game: TournamentGame;
  /** Names in drawn order; members hidden from the site are already masked by the database */
  players: string[];
  results: TournamentResults;
  matchDate: string;
  venue: string;
}

/** eFootball / EA FC tournaments, newest first */
export async function getTournaments(): Promise<PublicTournament[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.tournaments, CACHE_TAGS.players);
  const supabase = createPublicServerClient();
  if (!supabase) return [];
  const { data, error } = await supabase.rpc("public_tournaments", { p_limit: 20 });
  logError("tournaments", error);
  return ((data ?? []) as Array<Omit<PublicTournament, "matchDate"> & { match_date: string }>).map(({ match_date, ...row }) => ({ ...row, matchDate: match_date }));
}
