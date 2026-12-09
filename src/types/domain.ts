/**
 * Core data types, matching the Supabase tables (see supabase/migrations).
 */

export type RegistrationStatus = "pending" | "approved" | "rejected";

export type MemberStatus = "approved" | "active" | "inactive";

export type MatchStatus = "upcoming" | "completed" | "cancelled";

export type RsvpStatus = "going" | "not_going" | "waiting_list";

export type AttendanceStatus = "present" | "absent";

export type FootballPosition = "GK" | "DEF" | "MID" | "FWD";

export type DominantFoot = "kanan" | "kiri" | "dua-duanya";

export type UserRole = "super_admin" | "admin" | "member";

/** An upcoming match, shown on the public site. */
export interface Match {
  id: string;
  opponentName: string;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  /** "HH:MM" (WIB), can be empty */
  startTime?: string;
  endTime?: string;
  venue: string;
  matchType: string;
  competition?: string;
  playerQuota?: number;
  notes?: string;
  status: MatchStatus;
}

/** Public player data only: no phone number or date of birth. */
export interface PublicPlayer {
  id: string;
  slug: string;
  displayName: string;
  position: FootballPosition;
  photoUrl?: string;
}

export interface LeaderboardRow {
  player: PublicPlayer;
  /** Total "present" attendance at completed matches in that year */
  total: number;
}

export type RankedRow = LeaderboardRow & { rank: number };

/** A match Arzyfa FC has finished, from Arzyfa's point of view. */
export interface MatchResult {
  id: string;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  opponentName: string;
  /** Leave empty if the match isn't part of a competition */
  competition?: string;
  matchType?: string;
  venue: string;
  /** true = Arzyfa is the home team (listed first) */
  isHome: boolean;
  goalsFor: number;
  goalsAgainst: number;
}

export type MatchOutcome = "win" | "draw" | "loss";

export interface PlayerSeason {
  year: number;
  total: number;
  rank: number | null;
  playedMatches: number;
}

export interface AttendedMatch {
  id: string;
  matchDate: string;
  opponentName: string;
  venue: string;
}
