import { Crest } from "@/components/layout/logo";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getOutcome, outcomeLabels, summarizeResults } from "@/lib/results";
import { cn, formatLongDate, getInitials } from "@/lib/utils";
import type { MatchOutcome, MatchResult } from "@/types/domain";

const MIN_CARDS_FOR_HORIZONTAL_SCROLL = 3;

const outcomeStyles: Record<MatchOutcome, string> = {
  win: "bg-brand text-night",
  draw: "bg-paper/15 text-paper",
  loss: "bg-red-700 text-white",
};

export function Results({ results }: { results: MatchResult[] }) {
  const summary = summarizeResults(results);

  const header = (
    <Container>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Kicker onDark>Hasil pertandingan</Kicker>
          <DisplayHeading className="mt-5 text-5xl sm:text-6xl">Laga terakhir</DisplayHeading>
        </div>
        {results.length > 0 && (
          <dl className="flex flex-wrap gap-6 text-center">
            <Stat label="Main" value={summary.played} />
            <Stat label="Menang" value={summary.win} />
            <Stat label="Seri" value={summary.draw} />
            <Stat label="Kalah" value={summary.loss} />
            <Stat label="Gol" value={`${summary.goalsFor}–${summary.goalsAgainst}`} />
          </dl>
        )}
      </div>
    </Container>
  );

  // Horizontal scroll only makes sense once there are enough cards.
  if (results.length < MIN_CARDS_FOR_HORIZONTAL_SCROLL) {
    return (
      <section id="hasil" aria-label="Hasil pertandingan Arzyfa FC" className="scroll-mt-20 bg-night py-20 text-paper sm:py-28">
        {header}
        <Container className="mt-12">
          {results.length === 0 ? (
            <p className="border-y border-night-line py-12 text-center text-mute-dark">Belum ada hasil pertandingan.</p>
          ) : (
            <div className="flex flex-wrap gap-4">
              {results.map((result) => (
                <ResultCard key={result.id} result={result} />
              ))}
            </div>
          )}
        </Container>
      </section>
    );
  }

  return (
    <div id="hasil" className="scroll-mt-20 bg-night text-paper">
      <HorizontalScroll label="Hasil pertandingan Arzyfa FC" header={header}>
        {results.map((result) => (
          <ResultCard key={result.id} result={result} />
        ))}
      </HorizontalScroll>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dd className="font-display text-3xl tabular-nums">{value}</dd>
      <dt className="text-[11px] uppercase tracking-[0.16em] text-mute-dark">{label}</dt>
    </div>
  );
}

function ResultCard({ result }: { result: MatchResult }) {
  const outcome = getOutcome(result);
  // Home team on the left, the way scores are usually written
  const arzyfa = { name: "Arzyfa FC", goals: result.goalsFor, crest: true };
  const opponent = { name: result.opponentName, goals: result.goalsAgainst, crest: false };
  const [left, right] = result.isHome ? [arzyfa, opponent] : [opponent, arzyfa];

  return (
    <article className="flex w-[82vw] max-w-[400px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-night-line bg-night-2 p-6 sm:w-[400px]">
      <div className="flex items-center justify-between gap-3 text-sm text-mute-dark">
        <span>{result.competition ?? result.matchType ?? ""}</span>
        <span
          className={cn("inline-flex h-7 items-center rounded-full px-3 text-xs font-bold uppercase tracking-[0.12em]", outcomeStyles[outcome])}
        >
          {outcomeLabels[outcome].long}
        </span>
      </div>

      <div className="my-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
        <TeamMark name={left.name} crest={left.crest} />
        <p className="font-display text-6xl leading-none tabular-nums">
          {left.goals}
          <span className="mx-2 text-mute-dark">–</span>
          {right.goals}
        </p>
        <TeamMark name={right.name} crest={right.crest} />
      </div>

      <div className="border-t border-night-line pt-4 text-sm text-mute-dark">
        <p className="text-paper">{formatLongDate(result.matchDate)}</p>
        <p className="mt-1">{result.venue}</p>
      </div>
    </article>
  );
}

function TeamMark({ name, crest = false }: { name: string; crest?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3">
      {crest ? (
        <Crest size={52} />
      ) : (
        <span className="inline-flex size-[52px] items-center justify-center rounded-full bg-night-line font-display text-lg" aria-hidden="true">
          {getInitials(name)}
        </span>
      )}
      <span className="font-display text-lg uppercase leading-tight">{name}</span>
    </div>
  );
}
