import type { ReactNode } from "react";
import { buildBracket, championIndex, roundName, type BracketMatch, type TournamentResults } from "@/lib/tournament";
import { cn } from "@/lib/utils";

/**
 * Knockout bracket on a dark background. Scrolls sideways on small screens.
 * renderMatch lets the dashboard turn a game into a button.
 */
export function Bracket({
  players,
  results,
  label,
  renderMatch,
}: {
  players: string[];
  results: TournamentResults;
  label: string;
  renderMatch?: (match: BracketMatch, content: ReactNode) => ReactNode;
}) {
  const rounds = buildBracket(players.length, results);
  const champion = championIndex(rounds);

  return (
    <div className="overflow-x-auto overscroll-x-contain pb-3" role="region" aria-label={label} tabIndex={0}>
      <div className="flex min-w-max gap-4">
        {rounds.map((matches, round) => (
          <div key={round} className="flex w-44 flex-col">
            <h3 className="mb-2 text-sm font-bold text-mute-dark">{roundName(matches.length)}</h3>
            <ol className="flex flex-1 flex-col justify-around">
              {matches.map((match) => {
                const content = <MatchBox match={match} players={players} />;
                return (
                  <li key={match.key} className="py-1.5">
                    {renderMatch ? renderMatch(match, content) : content}
                  </li>
                );
              })}
            </ol>
          </div>
        ))}
        <div className="flex w-44 flex-col">
          <h3 className="mb-2 text-sm font-bold text-mute-dark">Juara</h3>
          <div className="flex flex-1 items-center">
            <p
              className={cn(
                "w-full break-words rounded-lg border px-3 py-3 font-display text-2xl uppercase leading-tight",
                champion === null ? "border-dashed border-night-line text-mute-dark" : "border-brand bg-brand text-night",
              )}
            >
              {champion === null ? "Belum ada" : players[champion]}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function MatchBox({ match, players }: { match: BracketMatch; players: string[] }) {
  const penalties = match.result !== null && match.result.a === match.result.b;
  return (
    <span className={cn("block w-full overflow-hidden rounded-lg border border-night-line bg-night-2 text-left text-sm", match.bye && "border-dashed")}>
      {match.slots.map((slot, side) => {
        const won = !match.bye && slot !== null && match.winner === slot;
        const score = match.result ? (side === 0 ? match.result.a : match.result.b) : null;
        return (
          <span
            key={side}
            className={cn("flex h-9 items-center justify-between gap-2 px-3", side === 1 && "border-t border-night-line", won ? "font-bold text-paper" : "text-mute-dark")}
          >
            <span className={cn("truncate", !won && slot !== null && !match.result && "text-paper")}>
              {slot !== null ? players[slot] : match.bye ? "Langsung lolos" : "Menunggu"}
            </span>
            {score !== null && (
              <span className={cn("shrink-0 tabular-nums", won && "text-brand")}>
                {score}
                {won && penalties && <span className="ml-1 text-xs font-normal">pen</span>}
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
