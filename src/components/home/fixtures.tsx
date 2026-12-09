import { Crest } from "@/components/layout/logo";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getDateParts, getInitials } from "@/lib/utils";
import type { Match } from "@/types/domain";

export function Fixtures({ matches }: { matches: Match[] }) {
  return (
    <section id="jadwal" className="scroll-mt-20 border-t border-paper-line bg-paper-2 py-20 sm:py-28">
      <Container>
        <Kicker>Jadwal</Kicker>
        <DisplayHeading className="mt-6 text-5xl sm:text-6xl">Pertandingan mendatang</DisplayHeading>

        {matches.length === 0 ? (
          <p className="mt-12 border-y border-paper-line py-12 text-center text-mute">
            Belum ada jadwal pertandingan. Pantau terus halaman ini.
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
  const time = match.startTime ? `${match.startTime}${match.endTime ? `–${match.endTime}` : ""} WIB` : "Waktu menyusul";

  return (
    <li className="grid grid-cols-[64px_1fr] gap-x-6 gap-y-5 border-b border-paper-line py-7 md:grid-cols-[88px_1fr_220px_160px] md:items-center md:gap-x-10">
      <div className="text-center md:text-left">
        <p className="font-display text-5xl leading-none">{day}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-mute">
          {weekday} · {month}
        </p>
      </div>

      <div>
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
          {match.competition ?? match.matchType}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-display text-2xl uppercase sm:text-3xl">
          <Crest size={30} />
          Arzyfa FC
          <span className="text-mute">vs</span>
          <span className="inline-flex size-[30px] items-center justify-center rounded-full bg-night font-display text-xs text-paper" aria-hidden="true">
            {getInitials(match.opponentName)}
          </span>
          {match.opponentName}
        </p>
        {match.notes && <p className="mt-2 text-sm text-mute">{match.notes}</p>}
      </div>

      <div className="col-start-2 text-sm text-mute md:col-start-auto">
        <p className="font-semibold text-night">{time}</p>
        <p className="mt-1">{match.venue}</p>
      </div>

      <div className="col-start-2 text-sm md:col-start-auto md:text-right">
        {match.playerQuota ? (
          <p>
            <span className="font-semibold">{match.playerQuota}</span> <span className="text-mute">pemain</span>
          </p>
        ) : null}
      </div>
    </li>
  );
}
