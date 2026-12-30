/**
 * Knockout bracket for the small eFootball / EA FC tournaments.
 * Only the drawn player order and the scores are stored; the bracket is always computed.
 */
export const tournamentSizes = [14, 16, 21, 28, 32] as const;
export const tournamentGames = { efootball: "eFootball", eafc: "EA FC" } as const;
export type TournamentGame = keyof typeof tournamentGames;

export interface TournamentPlayer {
  name: string;
  /** null = typed by hand (guest) */
  profileId: string | null;
}

/** Scores of both players; w = winning side (0 = top, 1 = bottom), needed when a draw goes to penalties */
export interface TournamentResult {
  a: number;
  b: number;
  w: 0 | 1;
}
export type TournamentResults = Record<string, TournamentResult>;

export interface BracketMatch {
  /** "round-index", counted from 0 */
  key: string;
  /** Index in the player list, or null while still unknown (or empty for a bye) */
  slots: [number | null, number | null];
  bye: boolean;
  result: TournamentResult | null;
  winner: number | null;
}

/** Order that spreads byes evenly: 1 meets the last seed, 2 the one before it, and so on. */
function seedOrder(size: number): number[] {
  let order = [1];
  while (order.length < size) {
    const sum = order.length * 2 + 1;
    order = order.flatMap((seed) => [seed, sum - seed]);
  }
  return order;
}

export function bracketSlots(playerCount: number): number {
  let size = 2;
  while (size < playerCount) size *= 2;
  return size;
}

export function buildBracket(playerCount: number, results: TournamentResults): BracketMatch[][] {
  let entrants: Array<number | null> = seedOrder(bracketSlots(playerCount)).map((seed) => (seed <= playerCount ? seed - 1 : null));
  const rounds: BracketMatch[][] = [];
  while (entrants.length > 1) {
    const round = rounds.length;
    const matches: BracketMatch[] = [];
    for (let index = 0; index < entrants.length / 2; index += 1) {
      const slots: BracketMatch["slots"] = [entrants[index * 2]!, entrants[index * 2 + 1]!];
      const key = `${round}-${index}`;
      const bye = round === 0 && slots.includes(null);
      const ready = slots[0] !== null && slots[1] !== null;
      const result = ready ? (results[key] ?? null) : null;
      matches.push({ key, slots, bye, result, winner: bye ? (slots[0] ?? slots[1]) : result ? slots[result.w] : null });
    }
    rounds.push(matches);
    entrants = matches.map((match) => match.winner);
  }
  return rounds;
}

export function championIndex(rounds: BracketMatch[][]): number | null {
  return rounds.at(-1)?.[0]?.winner ?? null;
}

export function roundName(matchCount: number): string {
  return matchCount === 1 ? "Final" : matchCount === 2 ? "Semifinal" : `${matchCount * 2} besar`;
}

/** Later matches on the same path to the final */
function laterKeys(key: string, roundCount: number): string[] {
  let [round, index] = key.split("-").map(Number) as [number, number];
  const keys: string[] = [];
  while (++round < roundCount) {
    index = Math.floor(index / 2);
    keys.push(`${round}-${index}`);
  }
  return keys;
}

export function hasLaterResults(playerCount: number, results: TournamentResults, key: string): boolean {
  return laterKeys(key, buildBracket(playerCount, results).length).some((later) => later in results);
}

/**
 * Save (or clear, with null) one score. If the winner changes, later results on that path
 * no longer make sense and are removed. Returns null if that match can't be played yet.
 */
export function withResult(playerCount: number, results: TournamentResults, key: string, result: TournamentResult | null): TournamentResults | null {
  const rounds = buildBracket(playerCount, results);
  const match = rounds.flat().find((item) => item.key === key);
  if (!match || match.bye || match.slots.includes(null)) return null;
  const next = { ...results };
  if (result) next[key] = result;
  else delete next[key];
  if (match.result?.w !== result?.w) for (const later of laterKeys(key, rounds.length)) delete next[later];
  return next;
}

/** Checks a score from the browser. A draw needs the penalty winner. */
export function parseResult(a: unknown, b: unknown, penaltyWinner: unknown): TournamentResult | null {
  const valid = (value: unknown): value is number => Number.isInteger(value) && (value as number) >= 0 && (value as number) <= 99;
  if (!valid(a) || !valid(b)) return null;
  if (a !== b) return { a, b, w: a > b ? 0 : 1 };
  return penaltyWinner === 0 || penaltyWinner === 1 ? { a, b, w: penaltyWinner } : null;
}
