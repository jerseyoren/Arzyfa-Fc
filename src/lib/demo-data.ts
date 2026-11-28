/**
 * ⚠️ DEMO DATA: FICTIONAL ⚠️
 *
 * All names, matches, and numbers below are made up and only
 * show how the layout looks. They are not real Arzyfa FC members.
 * This file gets replaced by Supabase queries in Phase 4.
 */
import type { LeaderboardRow, Match, PublicPlayer } from "@/types/domain";

export const IS_DEMO_DATA = true;

const demoPlayers: PublicPlayer[] = [
  { id: "demo-1", slug: "demo-raka-pratama", displayName: "Raka Pratama (Demo)", position: "MID" },
  { id: "demo-2", slug: "demo-bima-saputra", displayName: "Bima Saputra (Demo)", position: "FWD" },
  { id: "demo-3", slug: "demo-dimas-ananta", displayName: "Dimas Ananta (Demo)", position: "DEF" },
  { id: "demo-4", slug: "demo-fajar-nugroho", displayName: "Fajar Nugroho (Demo)", position: "GK" },
  { id: "demo-5", slug: "demo-yoga-permana", displayName: "Yoga Permana (Demo)", position: "MID" },
  { id: "demo-6", slug: "demo-arif-hidayat", displayName: "Arif Hidayat (Demo)", position: "DEF" },
  { id: "demo-7", slug: "demo-galih-ramadhan", displayName: "Galih Ramadhan (Demo)", position: "FWD" },
];

/** Demo totals. In production these are computed from match_attendance, never stored. */
const demoTotals: Record<string, number> = {
  "demo-1": 38,
  "demo-2": 35,
  "demo-3": 35,
  "demo-4": 31,
  "demo-5": 29,
  "demo-6": 27,
  "demo-7": 24,
};

export function getDemoLeaderboard(): LeaderboardRow[] {
  return demoPlayers.map((player) => ({ player, total: demoTotals[player.id] ?? 0 }));
}

export function getDemoUpcomingMatches(): Match[] {
  return [
    {
      id: "demo-match-1",
      opponentName: "Tim Demo Selatan",
      matchDate: "2026-12-05",
      startTime: "19:00",
      endTime: "21:00",
      venue: "Lapangan Demo A",
      matchType: "Sparring",
      playerQuota: 22,
      goingCount: 17,
      status: "upcoming",
    },
    {
      id: "demo-match-2",
      opponentName: "Internal Game",
      matchDate: "2026-12-12",
      startTime: "16:00",
      endTime: "18:00",
      venue: "Lapangan Demo B",
      matchType: "Fun Match",
      playerQuota: 24,
      goingCount: 24,
      status: "upcoming",
    },
    {
      id: "demo-match-3",
      opponentName: "Tim Demo Utara",
      matchDate: "2026-12-19",
      startTime: "19:30",
      endTime: "21:30",
      venue: "Lapangan Demo A",
      matchType: "Sparring",
      playerQuota: 22,
      goingCount: 6,
      status: "upcoming",
    },
  ];
}

