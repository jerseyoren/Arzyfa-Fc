import type { MatchResult } from "@/types/domain";

/**
 * REAL Arzyfa FC match results (not demo data).
 * Newest first. In Phase 3/4 these move to the database, entered by an admin.
 */
export const matchResults: MatchResult[] = [
  {
    id: "2026-11-15-sohib-fc",
    matchDate: "2026-11-15",
    opponentName: "Sohib FC",
    venue: "Lapangan Annisa Pratama",
    isHome: false,
    goalsFor: 8,
    goalsAgainst: 9,
  },
];
