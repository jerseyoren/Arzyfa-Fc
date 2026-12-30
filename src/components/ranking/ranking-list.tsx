import Link from "next/link";
import { positionLabels } from "@/lib/labels";
import { matchFormats, matchTitle } from "@/lib/match-format";
import type { RankedRowWithMatches } from "@/types/domain";
import { cn, formatLongDate } from "@/lib/utils";

/**
 * Attendance list for dark backgrounds: bold name, big number on the right.
 * Clicking a name opens the matches that player attended (one open at a time).
 */
export function RankingList({ rows, className }: { rows: RankedRowWithMatches[]; className?: string }) {
  return (
    <ol className={cn("border-t border-night-line", className)}>
      {rows.map(({ player, total, rank, matches }) => (
        <li key={player.id} className="border-b border-night-line">
          <details name="ranking" className="group">
            <summary className="flex cursor-pointer list-none items-center gap-4 py-5 [&::-webkit-details-marker]:hidden">
              <span className="min-w-0 flex-1">
                <span className="sr-only">Peringkat {rank}: </span>
                <span className="block break-words text-xl font-bold leading-tight text-paper sm:text-2xl">{player.displayName}</span>
                <span className="mt-1 block text-sm text-mute-dark">{positionLabels[player.position]}</span>
              </span>
              <span className="text-4xl font-bold tabular-nums text-paper transition-colors group-open:text-brand sm:text-5xl">
                {total}
                <span className="sr-only"> kehadiran</span>
              </span>
              <svg
                viewBox="0 0 16 16"
                className="size-4 shrink-0 text-mute-dark transition-transform group-open:rotate-180"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                aria-hidden="true"
              >
                <path d="M3 6l5 5 5-5" />
              </svg>
            </summary>
            <div className="pb-6">
              <ul>
                {matches.map((match) => (
                  <li key={match.id} className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1 border-t border-night-line py-3 text-sm">
                    <span className="font-semibold text-paper">
                      {matchTitle(match.format, match.teams)}
                      <span className="ml-2 font-normal text-mute-dark">{matchFormats[match.format].label}</span>
                    </span>
                    <span className="text-mute-dark">
                      {formatLongDate(match.matchDate)} · {match.venue}
                    </span>
                  </li>
                ))}
              </ul>
              <Link href={`/pemain/${player.slug}`} className="mt-3 inline-block text-sm font-semibold text-brand underline-offset-4 hover:underline">
                Lihat profil {player.displayName}
              </Link>
            </div>
          </details>
        </li>
      ))}
    </ol>
  );
}
