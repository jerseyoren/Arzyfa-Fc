/**
 * Data for PUBLIC pages, straight from Supabase.
 *
 * Everything is cached ('use cache') so the site stays fast,
 * and tagged (cacheTag) so it refreshes as soon as an admin
 * saves a change (see updateTag in src/app/admin/actions.ts).
 */
import { cacheLife, cacheTag } from "next/cache";
import { createPublicServerClient, playerPhotoUrl } from "@/lib/supabase/server";
import type {
  AttendedMatch,
  FootballPosition,
  Match,
  MatchResult,
  PlayerSeason,
  PublicPlayer,
  RankedRow,
} from "@/types/domain";

export const CACHE_TAGS = {
  matches: "matches",
  players: "players",
  ranking: "ranking",
} as const;

function logError(where: string, error: { message: string } | null) {
  if (error) console.error(`[data:${where}]`, error.message);
}

/** Today's date in WIB, "YYYY-MM-DD" */
function todayInJakarta(): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Jakarta" }).format(new Date());
}

type PlayerRow = { id: string; slug: string; display_name: string; position: FootballPosition; photo_path: string | null };

function toPublicPlayer(row: PlayerRow): PublicPlayer {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    position: row.position,
    photoUrl: playerPhotoUrl(row.photo_path),
  };
}

export async function getRecentResults(limit = 12): Promise<MatchResult[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.matches);
  const supabase = createPublicServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("matches")
    .select("id, match_date, opponent_name, venue, competition, match_type, is_home, goals_for, goals_against")
    .eq("status", "completed")
    .not("goals_for", "is", null)
    .order("match_date", { ascending: false })
    .limit(limit);
  logError("results", error);

  return (data ?? []).map((row) => ({
    id: row.id,
    matchDate: row.match_date,
    opponentName: row.opponent_name,
    venue: row.venue,
    competition: row.competition ?? undefined,
    matchType: row.match_type ?? undefined,
    isHome: row.is_home,
    goalsFor: row.goals_for,
    goalsAgainst: row.goals_against,
  }));
}

export async function getUpcomingMatches(limit = 6): Promise<Match[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(CACHE_TAGS.matches);
  const supabase = createPublicServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("matches")
    .select("id, opponent_name, match_date, start_time, end_time, venue, match_type, competition, player_quota, notes, status")
    .eq("status", "upcoming")
    .gte("match_date", todayInJakarta())
    .order("match_date", { ascending: true })
    .order("start_time", { ascending: true })
    .limit(limit);
  logError("upcoming", error);

  return (data ?? []).map((row) => ({
    id: row.id,
    opponentName: row.opponent_name,
    matchDate: row.match_date,
    startTime: row.start_time?.slice(0, 5) ?? undefined,
    endTime: row.end_time?.slice(0, 5) ?? undefined,
    venue: row.venue,
    matchType: row.match_type,
    competition: row.competition ?? undefined,
    playerQuota: row.player_quota ?? undefined,
    notes: row.notes ?? undefined,
    status: row.status,
  }));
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
    .select("id, slug, display_name, position, photo_path")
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
  const recentMatches = ((data ?? []) as Array<{ match_id: string; match_date: string; opponent_name: string; venue: string }>).map(
    (row) => ({ id: row.match_id, matchDate: row.match_date, opponentName: row.opponent_name, venue: row.venue }),
  );

  return { seasons, recentMatches };
}
