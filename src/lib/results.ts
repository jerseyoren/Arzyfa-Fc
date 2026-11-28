import type { MatchOutcome, MatchResult } from "@/types/domain";

export function getOutcome(result: Pick<MatchResult, "goalsFor" | "goalsAgainst">): MatchOutcome {
  if (result.goalsFor > result.goalsAgainst) return "win";
  if (result.goalsFor < result.goalsAgainst) return "loss";
  return "draw";
}

export const outcomeLabels: Record<MatchOutcome, { short: string; long: string }> = {
  win: { short: "M", long: "Menang" },
  draw: { short: "S", long: "Seri" },
  loss: { short: "K", long: "Kalah" },
};

/** Season recap: wins, draws, losses, and goals. Always computed from results, never stored. */
export function summarizeResults(results: MatchResult[]) {
  const summary = { played: results.length, win: 0, draw: 0, loss: 0, goalsFor: 0, goalsAgainst: 0 };
  for (const result of results) {
    summary[getOutcome(result)] += 1;
    summary.goalsFor += result.goalsFor;
    summary.goalsAgainst += result.goalsAgainst;
  }
  return summary;
}
