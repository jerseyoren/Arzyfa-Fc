/**
 * Core data types. They mirror the planned database tables
 * (Phase 4: Supabase), so the UI won't need to change later.
 */

export type RegistrationStatus = "pending" | "approved" | "active" | "rejected" | "inactive";

export type MatchStatus = "upcoming" | "completed" | "cancelled";

export type RsvpStatus = "going" | "not_going" | "waiting_list";

export type AttendanceStatus = "present" | "absent";

export type FootballPosition = "GK" | "DEF" | "MID" | "FWD";

export type DominantFoot = "kanan" | "kiri" | "dua-duanya";

export type UserRole = "super_admin" | "admin" | "member";

export interface Match {
  id: string;
  opponentName: string;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  /** "HH:MM" (WIB) */
  startTime: string;
  endTime: string;
  venue: string;
  matchType: string;
  playerQuota: number;
  notes?: string;
  status: MatchStatus;
  /** Number of "going" RSVPs (computed, not stored) */
  goingCount: number;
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

/** A match Arzyfa FC has finished, from Arzyfa's point of view. */
export interface MatchResult {
  id: string;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  opponentName: string;
  /** Leave empty if the match isn't part of a competition */
  competition?: string;
  venue: string;
  /** true = Arzyfa is the home team (listed first) */
  isHome: boolean;
  goalsFor: number;
  goalsAgainst: number;
}

export type MatchOutcome = "win" | "draw" | "loss";

/** A match row as stored (mirrors the future `matches` table). */
export interface MatchRecord {
  id: string;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  opponentName: string;
  venue: string;
  status: MatchStatus;
}

/** Actual attendance confirmed by an admin (mirrors `match_attendance`). */
export interface AttendanceRecord {
  matchId: string;
  playerId: string;
  status: AttendanceStatus;
}

export interface ClubData {
  players: PublicPlayer[];
  matches: MatchRecord[];
  attendance: AttendanceRecord[];
}
