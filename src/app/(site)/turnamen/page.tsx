import type { Metadata } from "next";
import { Bracket } from "@/components/tournament/bracket";
import { Container, DisplayHeading, Kicker } from "@/components/ui/primitives";
import { getTournaments } from "@/lib/data/public";
import { buildBracket, championIndex, tournamentGames } from "@/lib/tournament";
import { formatLongDate } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Turnamen eFootball & EA FC",
  description: "Bagan turnamen eFootball dan EA FC antar member di sela pertandingan Arzyfa FC.",
};

export default async function TournamentsPage() {
  const tournaments = await getTournaments();
  return (
    <section className="flex-1 bg-night pb-20 pt-16 text-paper sm:pb-28 sm:pt-20">
      <Container>
        <Kicker onDark>eFootball & EA FC</Kicker>
        <DisplayHeading as="h1" className="mt-5 text-6xl sm:text-7xl lg:text-8xl">
          Turnamen
        </DisplayHeading>
        <p className="mt-6 max-w-2xl text-mute-dark">Turnamen kecil antar pemain di sela pertandingan Arzyfa FC. Sistem gugur, lawan diacak.</p>

        {tournaments.length === 0 ? (
          <p className="mt-12 border-y border-night-line py-16 text-center text-mute-dark">Belum ada turnamen.</p>
        ) : (
          <div className="mt-12 border-t border-night-line">
            {tournaments.map((tournament, index) => {
              const champion = championIndex(buildBracket(tournament.players.length, tournament.results));
              return (
                <details key={tournament.id} open={index === 0} className="group border-b border-night-line">
                  <summary className="flex cursor-pointer list-none items-center gap-4 py-6 [&::-webkit-details-marker]:hidden">
                    <span className="min-w-0 flex-1">
                      <span className="block break-words font-display text-3xl uppercase leading-tight sm:text-4xl">{tournament.name}</span>
                      <span className="mt-1 block text-sm text-mute-dark">
                        {tournamentGames[tournament.game]} · {tournament.players.length} pemain · {formatLongDate(tournament.matchDate)}
                      </span>
                      <span className="mt-2 block text-sm font-semibold text-brand">
                        {champion === null ? "Sedang berjalan" : `Juara: ${tournament.players[champion]}`}
                      </span>
                    </span>
                    <svg viewBox="0 0 16 16" className="size-5 shrink-0 text-mute-dark transition-transform group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
                      <path d="M3 6l5 5 5-5" />
                    </svg>
                  </summary>
                  <div className="pb-8">
                    <Bracket players={tournament.players} results={tournament.results} label={`Bagan ${tournament.name}`} />
                  </div>
                </details>
              );
            })}
          </div>
        )}
      </Container>
    </section>
  );
}
