/**
 * ⚠️ DEMO DATA: FICTIONAL ⚠️
 *
 * All names, matches, and attendance below are made up and only
 * show how the pages look. They are not real Arzyfa FC members.
 * This file gets replaced by Supabase queries in Phase 4.
 *
 * Note: no attendance TOTALS are stored here. Only per-match attendance
 * records, the same shape as the future `match_attendance` table.
 * The ranking is computed from those records (see leaderboard.ts).
 */
import type { AttendanceRecord, ClubData, Match, MatchRecord, PublicPlayer } from "@/types/domain";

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

/** "YYYY-MM-DD" + n days */
function addDays(isoDate: string, days: number): string {
  const date = new Date(`${isoDate}T00:00:00Z`);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

interface DemoSeason {
  year: number;
  firstMatch: string;
  matchCount: number;
  gapDays: number;
  /** How often each player attends (used only to GENERATE demo records) */
  attendancePattern: Record<string, number>;
}

const seasons: DemoSeason[] = [
  {
    year: 2025,
    firstMatch: "2025-01-11",
    matchCount: 20,
    gapDays: 17,
    // demo-7 hasn't joined yet in 2025
    attendancePattern: { "demo-1": 15, "demo-2": 18, "demo-3": 12, "demo-4": 18, "demo-5": 9, "demo-6": 14 },
  },
  {
    year: 2026,
    firstMatch: "2026-01-10",
    matchCount: 24,
    gapDays: 13,
    attendancePattern: { "demo-1": 21, "demo-2": 19, "demo-3": 19, "demo-4": 17, "demo-5": 16, "demo-6": 14, "demo-7": 12 },
  },
];

function buildDemoClubData(): ClubData {
  const matches: MatchRecord[] = [];
  const attendance: AttendanceRecord[] = [];

  for (const season of seasons) {
    for (let index = 0; index < season.matchCount; index++) {
      const match: MatchRecord = {
        id: `demo-${season.year}-${index + 1}`,
        matchDate: addDays(season.firstMatch, index * season.gapDays),
        opponentName: `Tim Demo ${String.fromCharCode(65 + (index % 26))}`,
        venue: index % 2 === 0 ? "Lapangan Demo A" : "Lapangan Demo B",
        status: "completed",
      };
      matches.push(match);

      demoPlayers.forEach((player, playerIndex) => {
        const target = season.attendancePattern[player.id];
        if (target === undefined) return; // not a member yet that year
        // Spreads attendance across the season: exactly `target` Present per player
        const present = (index + playerIndex * 3) % season.matchCount < target;
        attendance.push({ matchId: match.id, playerId: player.id, status: present ? "present" : "absent" });
      });
    }

    // Cancelled match where everyone is marked Present. It must NOT count toward the ranking.
    const cancelled: MatchRecord = {
      id: `demo-${season.year}-cancelled`,
      matchDate: addDays(season.firstMatch, 3),
      opponentName: "Tim Demo Batal",
      venue: "Lapangan Demo A",
      status: "cancelled",
    };
    matches.push(cancelled);
    for (const player of demoPlayers) {
      attendance.push({ matchId: cancelled.id, playerId: player.id, status: "present" });
    }
  }

  return { players: demoPlayers, matches, attendance };
}

const demoClubData = buildDemoClubData();

export function getDemoClubData(): ClubData {
  return demoClubData;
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
