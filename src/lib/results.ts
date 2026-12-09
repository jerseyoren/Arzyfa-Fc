import { computeStandings, matchFormats } from "@/lib/match-format";
import type { MatchEvent, MatchOutcome } from "@/types/domain";

export function getOutcome(result: { goalsFor: number; goalsAgainst: number }): MatchOutcome {
  if (result.goalsFor > result.goalsAgainst) return "win";
  if (result.goalsFor < result.goalsAgainst) return "loss";
  return "draw";
}

export const outcomeLabels: Record<MatchOutcome, { short: string; long: string }> = {
  win: { short: "M", long: "Menang" },
  draw: { short: "S", long: "Seri" },
  loss: { short: "K", long: "Kalah" },
};

/** Arzyfa's result in a match vs an outside team (sparring: 1 game). null for other formats / no score. */
export function arzyfaOutcome(event: MatchEvent): MatchOutcome | null {
  if (matchFormats[event.format].internal || event.teams.length !== 2 || event.games.length === 0) return null;
  const arzyfa = event.teams.find((team) => team.isArzyfa);
  if (!arzyfa) return null;
  let goalsFor = 0;
  let goalsAgainst = 0;
  for (const game of event.games) {
    const isHome = game.homeTeamId === arzyfa.id;
    goalsFor += isHome ? game.homeScore : game.awayScore;
    goalsAgainst += isHome ? game.awayScore : game.homeScore;
  }
  return getOutcome({ goalsFor, goalsAgainst });
}

/** Arzyfa's final position in a Trofeo/Fourfeo vs outside teams (1 = champion). */
export function arzyfaPlacement(event: MatchEvent): number | null {
  if (matchFormats[event.format].internal || event.teams.length < 3 || event.games.length === 0) return null;
  const row = computeStandings(event.teams, event.games).find((standing) => standing.team.isArzyfa);
  return row?.position ?? null;
}

/** Season recap for matches vs outside teams (sparring only). Always computed from games, never stored. */
export function summarizeResults(events: MatchEvent[]) {
  const summary = { played: 0, win: 0, draw: 0, loss: 0 };
  for (const event of events) {
    const outcome = arzyfaOutcome(event);
    if (!outcome) continue;
    summary.played += 1;
    summary[outcome] += 1;
  }
  return summary;
}
