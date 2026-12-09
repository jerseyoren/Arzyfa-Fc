/**
 * Data for PUBLIC pages, straight from Supabase.
 *
 * Everything is cached ('use cache') so the site stays fast,
 * and tagged (cacheTag) so it refreshes as soon as an admin
 * saves a change (see updateTag in src/app/admin/actions.ts).
 */
import { cacheLife, cacheTag } from "next/cache";
import { createPublicServerClient, playerPhotoUrl } from "@/lib/supabase/server";
import type { AttendedMatch, FootballPosition, MatchEvent, PlayerSeason, PublicPlayer, RankedRow } from "@/types/domain";
import { MATCH_EVENT_SELECT, toMatchEvent, type MatchEventRow } from "./match-mapper";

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
  const recentMatches: AttendedMatch[] = (
    (data ?? []) as Array<{ match_id: string; match_date: string; format: AttendedMatch["format"]; teams: string[]; venue: string }>
  ).map((row) => ({ id: row.match_id, matchDate: row.match_date, format: row.format, teams: row.teams ?? [], venue: row.venue }));

  return { seasons, recentMatches };
}
