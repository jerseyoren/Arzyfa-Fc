import { TeamMark, teamDisplayName } from "@/components/matches/team-mark";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { matchFormats } from "@/lib/match-format";
import { getDateParts } from "@/lib/utils";
import type { MatchEvent } from "@/types/domain";

export function Fixtures({ matches }: { matches: MatchEvent[] }) {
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

function FixtureRow({ match }: { match: MatchEvent }) {
  const { day, month, weekday } = getDateParts(match.matchDate);
  const format = matchFormats[match.format];
  const time = match.startTime ? `${match.startTime}${match.endTime ? `–${match.endTime}` : ""} WIB` : "Waktu menyusul";
  const separator = match.teams.length === 2 ? "vs" : "·";

  return (
    <li className="grid grid-cols-[64px_1fr] gap-x-6 gap-y-5 border-b border-paper-line py-7 md:grid-cols-[88px_1fr_220px_160px] md:items-center md:gap-x-10">
      <div className="text-center md:text-left">
        <p className="font-display text-5xl leading-none">{day}</p>
        <p className="mt-1 text-xs font-bold uppercase tracking-[0.16em] text-mute">
          {weekday} · {month}
        </p>
      </div>

      <div>
        <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.18em] text-brand-text">
          {format.label}
          {match.competition && <span className="text-mute">· {match.competition}</span>}
          {format.internal && <span className="rounded-full bg-night px-2 py-0.5 text-[10px] tracking-[0.14em] text-paper">Internal</span>}
        </p>
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-2 font-display text-2xl uppercase sm:text-3xl">
          {match.teams.map((team, index) => (
            <span key={team.id} className="inline-flex items-center gap-2.5">
              {index > 0 && <span className="mr-0.5 text-mute">{separator}</span>}
              <TeamMark team={team} internal={format.internal} />
              {teamDisplayName(team, format.internal)}
            </span>
          ))}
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
