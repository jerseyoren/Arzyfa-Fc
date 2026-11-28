import type { ClubData, LeaderboardRow, MatchRecord, PublicPlayer } from "@/types/domain";
import { rankByTotal } from "./utils";

export type RankedRow = LeaderboardRow & { rank: number };

const yearOf = (match: MatchRecord) => Number(match.matchDate.slice(0, 4));

/**
 * Annual ranking of the most active players.
 * Rules:
 *  - only matches with status "completed"
 *  - only attendance with status "present" (confirmed by an admin; RSVPs never count)
 *  - only matches in that calendar year
 *  - equal totals share a rank (1-2-2-4)
 * Totals are always computed from the records, never stored.
 */
export function computeLeaderboard(year: number, data: ClubData): RankedRow[] {
  const eligibleMatchIds = new Set(
    data.matches.filter((match) => match.status === "completed" && yearOf(match) === year).map((match) => match.id),
  );

  const totals = new Map<string, number>();
  for (const record of data.attendance) {
    if (record.status !== "present" || !eligibleMatchIds.has(record.matchId)) continue;
    totals.set(record.playerId, (totals.get(record.playerId) ?? 0) + 1);
  }

  const rows: LeaderboardRow[] = data.players
    .filter((player) => (totals.get(player.id) ?? 0) > 0)
    .map((player) => ({ player, total: totals.get(player.id) ?? 0 }))
    // Tied players are listed alphabetically, so the order is stable
    .sort((a, b) => a.player.displayName.localeCompare(b.player.displayName, "id"));

  return rankByTotal(rows);
}

/** Years that have at least one completed match, newest first. */
export function getRankingYears(data: ClubData): number[] {
  const years = new Set(data.matches.filter((match) => match.status === "completed").map(yearOf));
  return [...years].sort((a, b) => b - a);
}

export function findPlayerBySlug(slug: string, data: ClubData): PublicPlayer | undefined {
  return data.players.find((player) => player.slug === slug);
}

/** A player's public attendance history: rank and total per year + recent matches attended. */
export function getPlayerHistory(playerId: string, data: ClubData) {
  const seasons = getRankingYears(data)
    .map((year) => {
      const row = computeLeaderboard(year, data).find((entry) => entry.player.id === playerId);
      const playedMatches = data.matches.filter((match) => match.status === "completed" && yearOf(match) === year).length;
      return { year, total: row?.total ?? 0, rank: row?.rank ?? null, playedMatches };
    })
    .filter((season) => season.total > 0);

  const matchesById = new Map(data.matches.map((match) => [match.id, match]));
  const recentMatches = data.attendance
    .filter((record) => record.playerId === playerId && record.status === "present")
    .map((record) => matchesById.get(record.matchId))
    .filter((match): match is MatchRecord => match?.status === "completed")
    .sort((a, b) => b.matchDate.localeCompare(a.matchDate))
    .slice(0, 6);

  return { seasons, recentMatches };
}
