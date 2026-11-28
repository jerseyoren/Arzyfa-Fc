import { Crest } from "@/components/layout/logo";
import { Container, DemoTag, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { cn, getDateParts, getInitials } from "@/lib/utils";
import type { Match } from "@/types/domain";

export function Fixtures({ matches }: { matches: Match[] }) {
  return (
    <section id="jadwal" className="scroll-mt-20 border-t border-paper-line bg-paper-2 py-20 sm:py-28">
      <Container>
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <Kicker>Jadwal</Kicker>
            <DisplayHeading className="mt-6 text-5xl sm:text-6xl">Pertandingan mendatang</DisplayHeading>
          </div>
          <DemoTag />
        </div>

        {matches.length === 0 ? (
          <p className="mt-12 border-y border-paper-line py-12 text-center text-mute">
            Belum ada jadwal pertandingan. Cek lagi nanti.
          </p>
        ) : (
          <ol className="mt-12 border-t-2 border-night">
            {matches.map((match) => (
              <FixtureRow key={match.id} match={match} />
            ))}
          </ol>
        )}
      </Container>
    </section>
  );
}

function FixtureRow({ match }: { match: Match }) {
  const { day, month, weekday } = getDateParts(match.matchDate);
  const isFull = match.goingCount >= match.playerQuota;
  const percent = Math.min(100, Math.round((match.goingCount / match.playerQuota) * 100));

  return (
    <li className="grid grid-cols-[64px_1fr] gap-x-6 gap-y-5 border-b border-paper-line py-7 md:grid-cols-[88px_1fr_200px_170px] md:items-center md:gap-x-10">
      <div className="text-center md:text-left">
        <p className="font-display text-5xl leading-none">{day}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-mute">
          {weekday} · {month}
        </p>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">{match.matchType}</p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-2xl uppercase sm:text-3xl">
          <Crest size={30} />
          Arzyfa FC
          <span className="text-mute">vs</span>
          <span className="inline-flex size-[30px] items-center justify-center bg-night font-display text-xs text-paper" aria-hidden="true">
            {getInitials(match.opponentName)}
          </span>
          {match.opponentName}
        </p>
      </div>

      <div className="col-start-2 text-sm text-mute md:col-start-auto">
        <p className="font-semibold text-night">
          {match.startTime}–{match.endTime} WIB
        </p>
        <p className="mt-1">{match.venue}</p>
      </div>

      <div className="col-start-2 md:col-start-auto">
        <div className="flex items-baseline justify-between text-sm">
          <span className={cn("font-semibold", isFull ? "text-brand-text" : "text-night")}>
            {isFull ? "Penuh · waiting list" : "Konfirmasi hadir"}
          </span>
          <span className="tabular-nums text-mute">
            {match.goingCount}/{match.playerQuota}
          </span>
        </div>
        <div
          className="mt-2 h-[3px] bg-paper-line"
          role="progressbar"
          aria-label="Kuota pemain terisi"
          aria-valuemin={0}
          aria-valuemax={match.playerQuota}
          aria-valuenow={match.goingCount}
        >
          <div className={cn("h-full", isFull ? "bg-night" : "bg-brand")} style={{ width: `${percent}%` }} />
        </div>
      </div>
    </li>
  );
}
