import { TeamMark, teamDisplayName } from "@/components/matches/team-mark";
import { HorizontalScroll } from "@/components/motion/horizontal-scroll";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { computeStandings, matchFormats } from "@/lib/match-format";
import { arzyfaOutcome, arzyfaPlacement, outcomeLabels, summarizeResults } from "@/lib/results";
import { cn, formatLongDate } from "@/lib/utils";
import type { MatchEvent, MatchOutcome } from "@/types/domain";

const MIN_CARDS_FOR_HORIZONTAL_SCROLL = 3;

const outcomeStyles: Record<MatchOutcome, string> = {
  win: "bg-brand text-night",
  draw: "bg-paper/15 text-paper",
  loss: "bg-red-700 text-white",
};

export function Results({ results }: { results: MatchEvent[] }) {
  const summary = summarizeResults(results);

  const header = (
    <Container>
      <div className="flex flex-wrap items-end justify-between gap-6">
        <div>
          <Kicker onDark>Hasil pertandingan</Kicker>
          <DisplayHeading className="mt-5 text-5xl sm:text-6xl">Laga terakhir</DisplayHeading>
        </div>
        {summary.played > 0 && (
          <dl className="flex flex-wrap gap-6 text-center" aria-label="Rekap sparring melawan tim luar">
            <Stat label="Sparring" value={summary.played} />
            <Stat label="Menang" value={summary.win} />
            <Stat label="Seri" value={summary.draw} />
            <Stat label="Kalah" value={summary.loss} />
          </dl>
        )}
      </div>
    </Container>
  );

  const cards = results.map((event) => <ResultCard key={event.id} event={event} />);

  if (results.length < MIN_CARDS_FOR_HORIZONTAL_SCROLL) {
    return (
      <section id="hasil" aria-label="Hasil pertandingan Arzyfa FC" className="scroll-mt-20 bg-night py-20 text-paper sm:py-28">
        {header}
        <Container className="mt-12">
          {results.length === 0 ? (
            <p className="border-y border-night-line py-12 text-center text-mute-dark">Belum ada hasil pertandingan.</p>
          ) : (
            <div className="flex flex-wrap gap-4">{cards}</div>
          )}
        </Container>
      </section>
    );
  }

  return (
    <div id="hasil" className="scroll-mt-20 bg-night text-paper">
      <HorizontalScroll label="Hasil pertandingan Arzyfa FC" header={header}>
        {cards}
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

const cardClasses =
  "flex w-[82vw] max-w-[400px] shrink-0 snap-start flex-col justify-between rounded-2xl border border-night-line bg-night-2 p-6 sm:w-[400px]";

function CardHeader({ event, badge }: { event: MatchEvent; badge?: React.ReactNode }) {
  const format = matchFormats[event.format];
  return (
    <div className="flex items-center justify-between gap-3 text-sm text-mute-dark">
      <span className="flex flex-wrap items-center gap-2">
        {event.competition ?? format.label}
        {format.internal && <span className="rounded-full bg-paper/10 px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-paper">Internal</span>}
      </span>
      {badge}
    </div>
  );
}

function CardFooter({ event }: { event: MatchEvent }) {
  return (
    <div className="border-t border-night-line pt-4 text-sm text-mute-dark">
      <p className="text-paper">{formatLongDate(event.matchDate)}</p>
      <p className="mt-1">{event.venue}</p>
    </div>
  );
}

function ResultCard({ event }: { event: MatchEvent }) {
  return event.teams.length === 2 ? <ScoreCard event={event} /> : <StandingsCard event={event} />;
}

/** Two-team match: big scoreboard */
function ScoreCard({ event }: { event: MatchEvent }) {
  const format = matchFormats[event.format];
  const [left, right] = event.teams;
  if (!left || !right) return null;
  let leftGoals = 0;
  let rightGoals = 0;
  for (const game of event.games) {
    leftGoals += game.homeTeamId === left.id ? game.homeScore : game.awayScore;
    rightGoals += game.homeTeamId === right.id ? game.homeScore : game.awayScore;
  }
  const outcome = arzyfaOutcome(event);

  return (
    <article className={cardClasses}>
      <CardHeader
        event={event}
        badge={
          outcome && (
            <span className={cn("inline-flex h-7 items-center rounded-full px-3 text-xs font-bold uppercase tracking-[0.12em]", outcomeStyles[outcome])}>
              {outcomeLabels[outcome].long}
            </span>
          )
        }
      />
      <div className="my-10 grid grid-cols-[1fr_auto_1fr] items-center gap-4 text-center">
        <TeamBlock name={teamDisplayName(left, format.internal)} team={left} internal={format.internal} />
        <p className="font-display text-6xl leading-none tabular-nums">
          {leftGoals}
          <span className="mx-2 text-mute-dark">–</span>
          {rightGoals}
        </p>
        <TeamBlock name={teamDisplayName(right, format.internal)} team={right} internal={format.internal} />
      </div>
      <CardFooter event={event} />
    </article>
  );
}

function TeamBlock({ name, team, internal }: { name: string; team: MatchEvent["teams"][number]; internal: boolean }) {
  return (
    <div className="flex flex-col items-center gap-3">
      <TeamMark team={team} internal={internal} size={52} onDark />
      <span className="font-display text-lg uppercase leading-tight">{name}</span>
    </div>
  );
}

/** 3+ teams (Trofeo, Fourfeo, Internal Cup): champion + standings */
function StandingsCard({ event }: { event: MatchEvent }) {
  const format = matchFormats[event.format];
  const standings = computeStandings(event.teams, event.games);
  const placement = arzyfaPlacement(event);
  const champion = standings[0];

  return (
    <article className={cardClasses}>
      <CardHeader
        event={event}
        badge={
          placement && (
            <span
              className={cn(
                "inline-flex h-7 items-center rounded-full px-3 text-xs font-bold uppercase tracking-[0.12em]",
                placement === 1 ? "bg-brand text-night" : "bg-paper/15 text-paper",
              )}
            >
              {placement === 1 ? "Juara" : `Posisi ${placement}`}
            </span>
          )
        }
      />
      {champion && (
        <div className="mt-6 flex items-center gap-3">
          <TeamMark team={champion.team} internal={format.internal} size={40} onDark />
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.18em] text-brand">Juara</p>
            <p className="font-display text-2xl uppercase leading-none">{teamDisplayName(champion.team, format.internal)}</p>
          </div>
        </div>
      )}
      <table className="my-6 w-full text-sm">
        <thead>
          <tr className="text-[11px] uppercase tracking-[0.14em] text-mute-dark">
            <th scope="col" className="pb-2 text-left font-semibold">#</th>
            <th scope="col" className="pb-2 text-left font-semibold">Tim</th>
            <th scope="col" className="pb-2 text-right font-semibold">M</th>
            <th scope="col" className="pb-2 text-right font-semibold">SG</th>
            <th scope="col" className="pb-2 text-right font-semibold">Poin</th>
          </tr>
        </thead>
        <tbody>
          {standings.map((row) => (
            <tr key={row.team.id} className={cn("border-t border-night-line", row.team.isArzyfa && !format.internal && "text-brand")}>
              <td className="py-2 tabular-nums">{row.position}</td>
              <td className="py-2">{teamDisplayName(row.team, format.internal)}</td>
              <td className="py-2 text-right tabular-nums">{row.won}</td>
              <td className="py-2 text-right tabular-nums">{row.goalsFor - row.goalsAgainst > 0 ? "+" : ""}{row.goalsFor - row.goalsAgainst}</td>
              <td className="py-2 text-right font-display text-lg tabular-nums">{row.points}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <CardFooter event={event} />
    </article>
  );
}
