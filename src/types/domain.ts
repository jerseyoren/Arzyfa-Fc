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

export type MatchFormat =
  | "sparring"
  | "trofeo"
  | "fourfeo"
  | "internal_sparring"
  | "internal_trofeo"
  | "internal_fourfeo"
  | "internal_cup";

export interface MatchTeam {
  id: string;
  name: string;
  /** true = the Arzyfa FC team in a match against outside teams */
  isArzyfa: boolean;
  /** Display order (1 = written first / home team) */
  position: number;
  /** Opponent logo (public URL) */
  logoUrl?: string;
  /** Internal team color, #RRGGBB */
  color?: string;
}

export interface MatchGame {
  id: string;
  homeTeamId: string;
  awayTeamId: string;
  homeScore: number;
  awayScore: number;
  stage?: string;
  order: number;
}

/** One match day/event: format, teams, and the games inside it. */
export interface MatchEvent {
  id: string;
  format: MatchFormat;
  /** "YYYY-MM-DD" (WIB) */
  matchDate: string;
  /** "HH:MM" (WIB), can be empty */
  startTime?: string;
  endTime?: string;
  venue: string;
  competition?: string;
  playerQuota?: number;
  notes?: string;
  status: MatchStatus;
  teams: MatchTeam[];
  games: MatchGame[];
}

/** Public player data only: no phone number or date of birth. */
export interface PublicPlayer {
  id: string;
  slug: string;
  displayName: string;
  position: FootballPosition;
  photoUrl?: string;
  memberCode?: string;
}

export interface LeaderboardRow {
  player: PublicPlayer;
  /** Total "present" attendance at completed matches in that year */
  total: number;
}

export type RankedRow = LeaderboardRow & { rank: number };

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
  format: MatchFormat;
  teams: string[];
  venue: string;
}

export type RankedRowWithMatches = RankedRow & { matches: AttendedMatch[] };
