/**
 * Arzyfa FC match formats + standings calculation.
 * Standings are ALWAYS computed from game scores, never stored.
 */
import type { MatchFormat, MatchGame, MatchTeam } from "@/types/domain";

export interface FormatInfo {
  label: string;
  /** Short label for badges */
  short: string;
  /** Internal = all teams are Arzyfa internal teams */
  internal: boolean;
  minTeams: number;
  maxTeams: number;
  description: string;
}

export const matchFormats: Record<MatchFormat, FormatInfo> = {
  sparring: { label: "Sparring", short: "Sparring", internal: false, minTeams: 2, maxTeams: 2, description: "Arzyfa FC vs 1 tim lawan" },
  trofeo: { label: "Trofeo", short: "Trofeo", internal: false, minTeams: 3, maxTeams: 3, description: "Arzyfa FC + 2 tim lawan" },
  fourfeo: { label: "Fourfeo", short: "Fourfeo", internal: false, minTeams: 4, maxTeams: 4, description: "Arzyfa FC + 3 tim lawan" },
  internal_sparring: { label: "Internal Sparring", short: "Internal", internal: true, minTeams: 2, maxTeams: 2, description: "2 tim internal Arzyfa" },
  internal_trofeo: { label: "Internal Trofeo", short: "Internal", internal: true, minTeams: 3, maxTeams: 3, description: "3 tim internal Arzyfa" },
  internal_fourfeo: { label: "Internal Fourfeo", short: "Internal", internal: true, minTeams: 4, maxTeams: 4, description: "4 tim internal Arzyfa" },
  internal_cup: { label: "Arzyfa Internal Cup", short: "Internal Cup", internal: true, minTeams: 3, maxTeams: 8, description: "Turnamen internal, biasanya 4 tim" },
};

export const formatOrder: MatchFormat[] = [
  "sparring",
  "trofeo",
  "fourfeo",
  "internal_sparring",
  "internal_trofeo",
  "internal_fourfeo",
  "internal_cup",
];

export const internalTeamSuggestions = ["Orange", "Biru", "Putih", "Hitam"];

export const gameStages = ["Grup", "Semifinal", "Perebutan juara 3", "Final"] as const;

export const isTwoTeamFormat = (format: MatchFormat) => matchFormats[format].maxTeams === 2;

/** Short event title, e.g. "Arzyfa FC vs Sohib FC" or "Orange · Biru · Putih" */
export function matchTitle(format: MatchFormat, teamNames: string[]): string {
  if (teamNames.length === 0) return matchFormats[format].label;
  if (teamNames.length === 2) return `${teamNames[0]} vs ${teamNames[1]}`;
  return teamNames.join(" · ");
}

/** For lists: name of the opponent(s) only (without Arzyfa FC) */
export function opponentsLabel(teams: Pick<MatchTeam, "name" | "isArzyfa">[]): string {
  return teams
    .filter((team) => !team.isArzyfa)
    .map((team) => team.name)
    .join(", ");
}

export interface StandingRow {
  team: MatchTeam;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
  position: number;
}

/**
 * Standings (3 points win, 1 draw, 0 loss).
 * Order: points → goal difference → goals scored → name.
 * If there's a Final game with a winner: the final's winner is 1st and the loser 2nd;
 * if there's a 3rd-place game: its winner is 3rd and the loser 4th.
 */
export function computeStandings(teams: MatchTeam[], games: MatchGame[]): StandingRow[] {
  const rows = new Map<string, StandingRow>(
    teams.map((team) => [team.id, { team, played: 0, won: 0, drawn: 0, lost: 0, goalsFor: 0, goalsAgainst: 0, points: 0, position: 0 }]),
  );

  for (const game of games) {
    const home = rows.get(game.homeTeamId);
    const away = rows.get(game.awayTeamId);
    if (!home || !away) continue;
    home.played += 1;
    away.played += 1;
    home.goalsFor += game.homeScore;
    home.goalsAgainst += game.awayScore;
    away.goalsFor += game.awayScore;
    away.goalsAgainst += game.homeScore;
    if (game.homeScore > game.awayScore) {
      home.won += 1;
      home.points += 3;
      away.lost += 1;
    } else if (game.homeScore < game.awayScore) {
      away.won += 1;
      away.points += 3;
      home.lost += 1;
    } else {
      home.drawn += 1;
      away.drawn += 1;
      home.points += 1;
      away.points += 1;
    }
  }

  const sorted = [...rows.values()].sort(
    (a, b) =>
      b.points - a.points ||
      b.goalsFor - b.goalsAgainst - (a.goalsFor - a.goalsAgainst) ||
      b.goalsFor - a.goalsFor ||
      a.team.position - b.team.position,
  );

  // Final & 3rd-place game decide the top places
  const decided: string[] = [];
  const placeFrom = (stage: string) => {
    const game = games.find((item) => item.stage === stage && item.homeScore !== item.awayScore);
    if (!game) return;
    const winner = game.homeScore > game.awayScore ? game.homeTeamId : game.awayTeamId;
    const loser = winner === game.homeTeamId ? game.awayTeamId : game.homeTeamId;
    decided.push(winner, loser);
  };
  placeFrom("Final");
  if (decided.length === 2) placeFrom("Perebutan juara 3");

  const ordered = [
    ...decided.map((id) => sorted.find((row) => row.team.id === id)!).filter(Boolean),
    ...sorted.filter((row) => !decided.includes(row.team.id)),
  ];
  return ordered.map((row, index) => ({ ...row, position: index + 1 }));
}

/** The champion, if any games have been played */
export function championOf(teams: MatchTeam[], games: MatchGame[]): MatchTeam | null {
  if (games.length === 0) return null;
  return computeStandings(teams, games)[0]?.team ?? null;
}

/** Quick color picks for internal teams */
export const teamColorPresets: Array<{ name: string; hex: string }> = [
  { name: "Orange", hex: "#FF6600" },
  { name: "Biru", hex: "#1E5BD7" },
  { name: "Putih", hex: "#FAFAF7" },
  { name: "Hitam", hex: "#0B0C0E" },
  { name: "Merah", hex: "#D7263D" },
  { name: "Hijau", hex: "#1F9D55" },
  { name: "Kuning", hex: "#F5C400" },
  { name: "Ungu", hex: "#7B3FE4" },
];

/** Default color from the team name (Orange → orange, etc.), or null */
export function defaultTeamColor(name: string): string | null {
  const key = name.trim().toLowerCase().replace(/^tim\s+/, "");
  const aliases: Record<string, string> = { oranye: "orange" };
  const match = teamColorPresets.find((preset) => preset.name.toLowerCase() === (aliases[key] ?? key));
  return match?.hex ?? null;
}
